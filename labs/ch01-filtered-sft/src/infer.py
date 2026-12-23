#!/usr/bin/env python3
"""Generate a few responses for one prompt (live inference panel)."""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

from .common import extract_answer, is_correct, load_json, save_json
from .model_utils import load_model_and_tokenizer, resolve_device
from .prompts import build_prompt


LAB_ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--reference", default=None)
    parser.add_argument("--model-path", default=None)
    parser.add_argument("--base-model", default=None)
    parser.add_argument("--output", required=True)
    parser.add_argument("--k", type=int, default=2)
    parser.add_argument("--temperature", type=float, default=None)
    parser.add_argument("--seed", type=int, default=None)
    args = parser.parse_args()

    cfg = load_json(args.config)
    if not isinstance(cfg, dict):
        raise SystemExit(f"cannot read config: {args.config}")

    import torch

    torch.manual_seed(int(args.seed if args.seed is not None else cfg.get("seed", 42)))
    device = resolve_device(cfg.get("device", "auto"))
    model_path = args.model_path or cfg.get("model")
    base_model = args.base_model or cfg.get("model")
    model, tokenizer = load_model_and_tokenizer(
        model_path,
        base_model=base_model,
        device=device,
        merge_adapter=True,
    )
    tokenizer.padding_side = "left"
    prompt_text = build_prompt(args.prompt, cfg.get("model", ""), tokenizer)
    max_new_tokens = int(cfg.get("max_new_tokens", 512))
    max_length = int(cfg.get("max_length", 1024))
    max_prompt_len = max(32, max_length - max_new_tokens)
    inputs = tokenizer(
        prompt_text,
        return_tensors="pt",
        truncation=True,
        max_length=max_prompt_len,
        add_special_tokens=False,
    )
    input_len = inputs["input_ids"].shape[1]
    inputs = {name: value.to(device) for name, value in inputs.items()}
    temperature = (
        float(args.temperature)
        if args.temperature is not None
        else float(cfg.get("temperature", 0.8))
    )
    start = time.time()
    with torch.inference_mode():
        outputs = model.generate(
            **inputs,
            do_sample=True,
            temperature=temperature,
            top_p=float(cfg.get("top_p", 0.95)),
            num_return_sequences=max(1, int(args.k)),
            max_new_tokens=max_new_tokens,
            pad_token_id=tokenizer.pad_token_id,
            eos_token_id=tokenizer.eos_token_id,
        )
    samples = []
    for sequence in outputs:
        response = tokenizer.decode(sequence[input_len:], skip_special_tokens=True)
        predicted = extract_answer(response)
        samples.append(
            {
                "response": response,
                "predicted": predicted,
                "correct": (
                    bool(is_correct(predicted, args.reference))
                    if args.reference is not None
                    else None
                ),
                "response_len": len(tokenizer.encode(response, add_special_tokens=False)),
            }
        )
    save_json(
        args.output,
        {
            "prompt": args.prompt,
            "reference": args.reference,
            "prompt_text": prompt_text,
            "model_path": str(model_path),
            "device": device,
            "temperature": temperature,
            "seconds": time.time() - start,
            "samples": samples,
        },
    )
    print(
        f"[infer] done: {len(samples)} samples in {time.time() - start:.1f}s -> {args.output}",
        flush=True,
    )


if __name__ == "__main__":
    main()
