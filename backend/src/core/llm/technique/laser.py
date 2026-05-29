"""
LASER (LAyer-SElective Rank-Reduction): 선택한 트랜스포머 층의 가중치 행렬을
SVD 기반 저랭크 근사로 바꿉니다. Llama / Qwen2 등 HF CausalLM에서
`model.layers.{i}.(self_attn|mlp).*` 이름 규칙을 따릅니다.

rate ↔ 보존 비율: 내부적으로 k = (10 - rate) * 0.1 을 최대 랭크 대비 유지 비율로 씁니다.
"""

from __future__ import annotations

from copy import deepcopy
from typing import Any, List, Optional, Union

import torch
import torch.nn as nn
from sklearn.decomposition import TruncatedSVD

__all__ = ["apply_laser"]


def _do_low_rank(weight: torch.Tensor, k: float, *, niter: int = 2) -> torch.Tensor:
    """행렬 weight를 랭크 비율 k로 근사 (0 < k <= 1 권장)."""
    if weight.ndim != 2:
        raise ValueError(f"LASER expects 2D weight, got shape {tuple(weight.shape)}")

    device, dtype = weight.device, weight.dtype
    w = weight.detach().to(dtype=torch.float32)

    max_rank = min(w.shape[0], w.shape[1])
    if k <= 0:
        return torch.zeros_like(weight)

    desired_rank = int(max_rank * k)
    desired_rank = max(1, min(desired_rank, max_rank))
    if desired_rank >= max_rank:
        return weight.detach().clone()

    # scikit-learn TruncatedSVD는 CPU numpy 입력을 사용하므로 변환 후 복원한다.
    w_np = w.cpu().numpy()
    svd = TruncatedSVD(n_components=desired_rank, n_iter=niter, random_state=0)
    us = svd.fit_transform(w_np)
    approx_np = us @ svd.components_
    approx = torch.from_numpy(approx_np)
    return approx.to(device=device, dtype=dtype)


def _convert_lname(lname: str) -> Union[str, List[str]]:
    """공통 LASER 이름을 HF 파라미터 접미사로 변환 (Llama2 / Qwen2 호환)."""
    mapping = {
        "k_proj": "self_attn.k_proj.weight",
        "q_proj": "self_attn.q_proj.weight",
        "v_proj": "self_attn.v_proj.weight",
        "out_proj": "self_attn.o_proj.weight",
        "fc_in": "mlp.gate_proj.weight",
        "fc_up": "mlp.up_proj.weight",
        "fc_out": "mlp.down_proj.weight",
        "None": "None",
        "mlp": ["mlp.gate_proj.weight", "mlp.up_proj.weight", "mlp.down_proj.weight"],
        "attn": [
            "self_attn.k_proj.weight",
            "self_attn.q_proj.weight",
            "self_attn.v_proj.weight",
            "self_attn.o_proj.weight",
        ],
        "all": [
            "mlp.gate_proj.weight",
            "mlp.up_proj.weight",
            "mlp.down_proj.weight",
            "self_attn.k_proj.weight",
            "self_attn.q_proj.weight",
            "self_attn.v_proj.weight",
            "self_attn.o_proj.weight",
        ],
    }
    if lname not in mapping:
        raise ValueError(f"Unsupported lname={lname!r}")
    return mapping[lname]


def _should_modify(name: str, lnum: int, converted: Union[str, List[str]]) -> bool:
    if lnum != -1 and not name.startswith(f"model.layers.{lnum}."):
        return False
    if isinstance(converted, list):
        return any(name.endswith(suffix) for suffix in converted)
    return name.endswith(converted)


def _get_param(model: nn.Module, name: str) -> torch.Tensor:
    for n, p in model.named_parameters():
        if n == name:
            return p
    raise LookupError(name)


def _assign_weight(model: nn.Module, name: str, value: torch.Tensor) -> None:
    with torch.no_grad():
        p = _get_param(model, name)
        p.copy_(value)


def apply_laser(
    model: nn.Module,
    lname: str,
    lnum: int,
    rate: float,
    intervention: str = "rank-reduction",
    *,
    in_place: bool = True,
    logger: Optional[Any] = None,
) -> nn.Module:
    """
    로드된 CausalLM에 LASER 개입을 적용합니다.

    :param lname: ``k_proj``, ``q_proj``, ``v_proj``, ``out_proj``,
        ``fc_in`` / ``fc_up`` / ``fc_out`` (Qwen/Llama MLP),
        ``mlp``, ``attn``, ``all``, 또는 개입 없음 ``dont``
    :param lnum: 수정할 레이어 인덱스. ``-1``이면 ``lname``이 그룹일 때 전체 층에 적용
    :param rate: [0, 10] 스케일; 내부에서 ``k = (10 - rate) * 0.1`` 로 유지 랭크 비율로 변환
    :param intervention: ``rank-reduction`` (기본), ``dropout``, ``zero``
    """
    model_edit: nn.Module = model if in_place else deepcopy(model)

    if lname == "dont":
        return model_edit

    converted = _convert_lname(lname)
    num_update = 0

    def _log(msg: str) -> None:
        if logger is not None and hasattr(logger, "log"):
            logger.log(msg)

    k_frac = (10.0 - rate) * 0.1

    for name, param in model_edit.named_parameters():
        if not _should_modify(name, lnum, converted):
            continue

        _log(f"Updating Layer: {name}")

        if intervention == "dropout":
            # pratyushasharma/laser matrix_utils.prune + sorted_mat 와 동일
            mat_sort = torch.abs(param.detach()).float().flatten().sort().values
            to_prune = rate
            if to_prune != 0 and mat_sort.numel() > 0:
                ix = int(to_prune * 0.1 * len(mat_sort))
                ix = max(0, min(ix, len(mat_sort) - 1))
                alpha = float(mat_sort[ix].item())
                w = param.detach().clone()
                w[w.abs() <= alpha] = 0
                mat_analysis = w
            else:
                mat_analysis = param.detach().clone()

        elif intervention == "rank-reduction":
            mat_analysis = _do_low_rank(param.data, k_frac)

        elif intervention == "zero":
            mat_analysis = torch.zeros_like(param.data)

        else:
            raise ValueError(f"Unknown intervention: {intervention}")

        _assign_weight(model_edit, name, mat_analysis)
        num_update += 1

    if num_update == 0:
        raise RuntimeError(f"No parameter matched LASER spec: lnum={lnum}, lname={lname}")

    _log(f"Total number of parameters updated is {num_update}")

    if lnum != -1 and lname not in {"all", "mlp", "attn"}:
        if num_update != 1:
            raise RuntimeError(
                f"Expected exactly 1 weight update for single matrix edit, got {num_update}"
            )

    return model_edit
