from __future__ import annotations

import os
from typing import Any

import onnx
from onnx import ModelProto
from optimum.onnxruntime import ORTModelForCausalLM
from transformers import AutoTokenizer

from src.models import LlmModelState


def load_llm_model(model_id: str, use_4bit: bool = False) -> LlmModelState:
    model_path = make_model_path(model_id)
    if not os.path.exists(make_model_path(model_id)):
        model, tokenizer = export_to_onnx(model_id)
        save_onnx_model(model, model_path)
    
    model = load_onnx_model(model_path + "/model.onnx")
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    network = load_network(model)
    return LlmModelState.from_onnx_model(
        model, tokenizer, use_4bit=use_4bit, network=network
    )


def export_to_onnx(
    model_id: str,
) -> ModelProto:
    model = ORTModelForCausalLM.from_pretrained(model_id, export=True)
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    return model, tokenizer


def make_model_path(model_id: str) -> str:
    return f"models/{model_id}"


def save_onnx_model(model: ORTModelForCausalLM, model_path: str) -> None:
    model.save_pretrained(model_path)


def load_onnx_model(model_path: str) -> ModelProto:
    return onnx.load(model_path)
    

def load_network(model) -> dict:
    network = {}

    for node in model.graph.node:
        if not node.name.startswith("/"):
            continue

        parts = [p for p in node.name.strip("/").split("/") if p]

        current_level = network
        for part in parts[:-1]:
            if part not in current_level:
                current_level[part] = {}

            current_level = current_level[part]

    return network