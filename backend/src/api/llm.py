from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Query
from starlette.concurrency import run_in_threadpool

from src.core.llm.engine import load_llm_model

router = APIRouter(prefix="/llm", tags=["llm"])


@router.get("/load")
async def load_llm_model_api(
    model_id: str = Query(...,),
    use_4bit: bool = Query(False,),
) -> dict[str, Any]:
    llm_model_state = await run_in_threadpool(
        load_llm_model,
        model_id,
        use_4bit,
    )
    return {
        "ok": True,
        "model_id": model_id,
        "llm_model_state": llm_model_state.to_api_dict(),
    }
