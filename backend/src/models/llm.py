from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from math import prod
from typing import Any


@dataclass
class LlmModelSummary:
    model_id: str
    total_params: int
    trainable_params: int

    @classmethod
    def from_onnx_model(
        cls,
        onnx_model: Any,
        *,
        model_id: str,
        model_class: str,
        tokenizer_class: str,
    ) -> LlmModelSummary:
        graph = onnx_model.graph if hasattr(onnx_model, "graph") else onnx_model
        total_params = sum(prod(init.dims) if init.dims else 0 for init in graph.initializer)
        return cls(
            model_id=model_id,
            total_params=total_params,
            trainable_params=total_params,
        )


@dataclass
class LlmModelState:
    model_id: str | None = None
    use_4bit: bool = False

    onnx_model: Any | None = None
    onnx_model_graph: Any | None = None
    tokenizer: Any | None = None

    summary: LlmModelSummary | None = None
    network: Any | None = None
    loaded_at: datetime | None = None

    @classmethod
    def from_onnx_model(
        cls,
        onnx_model: Any,
        tokenizer: Any,
        use_4bit: bool = False,
        *,
        network: Any | None = None,
        loaded_at: datetime | None = None,
    ) -> LlmModelState:
        return cls(
            onnx_model=onnx_model,
            onnx_model_graph=onnx_model.graph if hasattr(onnx_model, "graph") else onnx_model,
            tokenizer=tokenizer,
            use_4bit=use_4bit,
            loaded_at=loaded_at if loaded_at is not None else datetime.now(timezone.utc),
            network=network,
        )

    def to_api_dict(self) -> dict[str, Any]:
        summary: dict[str, Any] | None = None
        if self.summary is not None:
            summary = asdict(self.summary)

        return {
            "model_id": self.model_id,
            "use_4bit": self.use_4bit,
            "onnx_model_graph": self.onnx_model_graph is not None,
            "tokenizer": self.tokenizer is not None,
            "summary": summary,
            "network": self.network if isinstance(self.network, dict) else None,
            "loaded_at": self.loaded_at.isoformat() if self.loaded_at is not None else None,
        }
