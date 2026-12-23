"""Model loading helpers for live mode.

Imports of torch/transformers/peft live inside the functions so the demo
server can run without the ML dependencies installed.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def resolve_device(requested: str | None = None) -> str:
    import torch

    requested = (requested or "auto").lower()
    if requested == "cpu":
        return "cpu"
    if requested in {"cuda", "gpu"}:
        return "cuda" if torch.cuda.is_available() else "cpu"
    return "cuda" if torch.cuda.is_available() else "cpu"


def _torch_dtype(device: str):
    import torch

    if device.startswith("cuda"):
        return torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    return torch.float32


def _adapter_config(model_path: str | Path) -> dict[str, Any] | None:
    path = Path(model_path) / "adapter_config.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def load_tokenizer(model_path: str | Path):
    from transformers import AutoTokenizer

    tokenizer = AutoTokenizer.from_pretrained(str(model_path), use_fast=True)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
    return tokenizer


def load_model_and_tokenizer(
    model_path: str | Path,
    *,
    base_model: str | Path | None = None,
    device: str | None = None,
    merge_adapter: bool = False,
    for_training: bool = False,
):
    """Load a base model or a PEFT adapter directory.

    - If `model_path` contains `adapter_config.json`, the base model is taken
      from adapter metadata (or `base_model`) and the adapter is attached.
    - `merge_adapter=True` merges the adapter for faster inference.
    """
    import torch
    from transformers import AutoModelForCausalLM

    device = resolve_device(device)
    adapter = _adapter_config(model_path)
    if adapter is not None:
        base_path = str(base_model or adapter.get("base_model_name_or_path") or "")
        if not base_path:
            raise ValueError(
                f"adapter at {model_path} has no base_model_name_or_path; pass --base-model"
            )
        tokenizer = load_tokenizer(base_path)
        model = AutoModelForCausalLM.from_pretrained(
            base_path,
            torch_dtype=_torch_dtype(device),
            low_cpu_mem_usage=True,
        )
        from peft import PeftModel

        model = PeftModel.from_pretrained(
            model,
            str(model_path),
            is_trainable=for_training,
        )
        if merge_adapter and not for_training:
            model = model.merge_and_unload()
    else:
        tokenizer = load_tokenizer(model_path)
        model = AutoModelForCausalLM.from_pretrained(
            str(model_path),
            torch_dtype=_torch_dtype(device),
            low_cpu_mem_usage=True,
        )

    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
    model.to(device)
    if not for_training:
        model.eval()
    else:
        model.train()
    return model, tokenizer


def trainable_parameters(model) -> tuple[int, int]:
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total = sum(p.numel() for p in model.parameters())
    return trainable, total
