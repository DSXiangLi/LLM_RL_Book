#!/usr/bin/env python3
"""Generate K samples per prompt for the T1 lab (live mode)."""

from __future__ import annotations

import argparse
import json
import random
import time
from pathlib import Path

from .common import extract_answer, is_correct, load_json, read_jsonl
from .model_utils import load_model_and_tokenizer, resolve_device
from .prompts import build_prompt


LAB_ROOT = Path(__file__).resolve().parents[1]


def mean_token_entropy(model, tokenizer, prompt_text, response, device, max_length: int):
    """Mean token-level entropy of the response under the model.

    This is the lab's cheap version of the chapter-1 `entropy` metric: one
    forward pass on prompt+response, average over response positions.
    """
    import torch

    prompt_ids = tokenizer(prompt_text, add_special_tokens=False).input_ids
    response_ids = tokenizer(response, add_special_tokens=False).input_ids
    if not response_ids:
        return None
    if tokenizer.eos_token_id is not None:
        response_ids = response_ids + [tokenizer.eos_token_id]
    input_ids = prompt_ids + response_ids
    if len(input_ids) > max_length:
        input_ids = input_ids[:max_length]
        if len(input_ids) <= len(prompt_ids):
            return None
    tensor = torch.tensor([input_ids], device=device)
    with torch.inference_mode():
        logits = model(input_ids=tensor).logits[0]
    start = min(len(prompt_ids), len(input_ids) - 1)
    low = max(0, start - 1)
    high = len(input_ids) - 1
    if high <= low:
        return None
    logits_response = logits[low:high].float()
    probs = torch.softmax(logits_response, dim=-1)
    entropy = -(probs * torch.log(probs.clamp_min(1e-9))).sum(-1)
    return float(entropy.mean().item())


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--split", default="train", choices=["probe", "train", "test"])
    parser.add_argument("--model-path", default=None)
    parser.add_argument("--base-model", default=None)
    parser.add_argument("--output", required=True)
    parser.add_argument("--k", type=int, default=None)
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--seed", type=int, default=None)
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()

    cfg = load_json(args.config)
    if not isinstance(cfg, dict):
        raise SystemExit(f"cannot read config: {args.config}")

    import torch

    torch.manual_seed(int(args.seed if args.seed is not None else cfg.get("seed", 42)))
    random.seed(int(args.seed if args.seed is not None else cfg.get("seed", 42)))

    data_path = LAB_ROOT / "data" / f"{args.split}.jsonl"
    rows = read_jsonl(data_path)
    if not rows:
        raise SystemExit(
            f"no data at {data_path}; run `python -m src.prepare_data --config {args.config}` first"
        )
    limit = args.limit
    if args.smoke:
        limit = min(limit or 2, 2)
    if limit:
        rows = rows[:limit]

    model_path = args.model_path or cfg.get("model")
    base_model = args.base_model or cfg.get("model")
    device = resolve_device(cfg.get("device", "auto"))
    print(f"[generate] split={args.split} limit={len(rows)} model={model_path} device={device}", flush=True)
    model, tokenizer = load_model_and_tokenizer(
        model_path,
        base_model=base_model,
        device=device,
        merge_adapter=True,
    )
    tokenizer.padding_side = "left"

    k = int(args.k if args.k is not None else cfg.get("k", 8))
    temperature = float(cfg.get("temperature", 0.8))
    top_p = float(cfg.get("top_p", 0.95))
    max_new_tokens = int(cfg.get("max_new_tokens", 512))
    max_length = int(cfg.get("max_length", 1024))
    max_prompt_len = max(32, max_length - max_new_tokens)
    entropy_subset = int(cfg.get("entropy_subset", 20))
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)

    started = time.time()
    written = 0
    entropy_done = 0
    with output.open("w", encoding="utf-8") as f:
        for row_index, item in enumerate(rows, start=1):
            question = item["question"]
            reference = item["reference"]
            prompt_text = build_prompt(question, cfg.get("model", ""), tokenizer)
            inputs = tokenizer(
                prompt_text,
                return_tensors="pt",
                truncation=True,
                max_length=max_prompt_len,
                add_special_tokens=False,
            )
            input_len = inputs["input_ids"].shape[1]
            inputs = {name: value.to(device) for name, value in inputs.items()}
            with torch.inference_mode():
                outputs = model.generate(
                    **inputs,
                    do_sample=True,
                    temperature=temperature,
                    top_p=top_p,
                    num_return_sequences=k,
                    max_new_tokens=max_new_tokens,
                    pad_token_id=tokenizer.pad_token_id,
                    eos_token_id=tokenizer.eos_token_id,
                )
            for sample_id, sequence in enumerate(outputs):
                response = tokenizer.decode(sequence[input_len:], skip_special_tokens=True)
                predicted = extract_answer(response)
                entropy = None
                if entropy_done < entropy_subset:
                    entropy = mean_token_entropy(
                        model,
                        tokenizer,
                        prompt_text,
                        response,
                        device,
                        max_length,
                    )
                    entropy_done += 1
                sample = {
                    "id": f"{args.split}-{item.get('id')}-{sample_id}",
                    "split": args.split,
                    "variant": "generated",
                    "prompt_id": item.get("id"),
                    "question": question,
                    "reference": reference,
                    "prompt_text": prompt_text,
                    "sample_id": sample_id,
                    "response": response,
                    "predicted": predicted,
                    "correct": bool(is_correct(predicted, reference)),
                    "response_len": len(tokenizer.encode(response, add_special_tokens=False)),
                    "entropy": entropy,
                    "demo": False,
                    "model_path": str(model_path),
                }
                f.write(json.dumps(sample, ensure_ascii=False) + "\n")
                written += 1
            f.flush()
            if row_index == 1 or row_index % 10 == 0 or row_index == len(rows):
                print(
                    f"[generate] {row_index}/{len(rows)} prompts, {written} samples, "
                    f"{time.time() - started:.1f}s",
                    flush=True,
                )

    print(
        f"[generate] done: {written} samples -> {output} "
        f"({time.time() - started:.1f}s)",
        flush=True,
    )


if __name__ == "__main__":
    main()
