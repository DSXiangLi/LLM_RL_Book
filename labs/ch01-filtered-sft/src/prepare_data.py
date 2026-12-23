#!/usr/bin/env python3
"""Download and sample GSM8K for the T1 lab."""

from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

from .common import load_json, save_json, write_jsonl
from .prompts import extract_reference


LAB_ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()

    cfg = load_json(args.config)
    if not isinstance(cfg, dict):
        raise SystemExit(f"cannot read config: {args.config}")

    import datasets

    dataset_name = cfg.get("dataset", "openai/gsm8k")
    dataset_config = cfg.get("dataset_config", "main")
    print(f"[prepare] loading {dataset_name}/{dataset_config} ...", flush=True)
    ds = datasets.load_dataset(dataset_name, dataset_config)

    train_all = ds["train"]
    test_all = ds["test"]

    seed = int(cfg.get("seed", 42))
    train_size = int(cfg.get("train_size", 300))
    test_size = int(cfg.get("test_size", 200))
    probe_size = int(cfg.get("probe_size", 100))
    if args.smoke:
        train_size, test_size, probe_size = 8, 6, 4

    rng = random.Random(seed)

    def pick(ds_split, size: int):
        size = min(size, len(ds_split))
        indices = list(range(len(ds_split)))
        rng.shuffle(indices)
        indices = indices[:size]
        return [ds_split[i] for i in indices]

    train_rows = pick(train_all, train_size)
    test_rows = pick(test_all, test_size)
    probe_rows = train_rows[: min(probe_size, len(train_rows))]

    def convert(rows, split: str):
        out = []
        for idx, row in enumerate(rows):
            raw = str(row.get("answer", ""))
            out.append(
                {
                    "id": f"{split}-{idx}",
                    "split": split,
                    "question": str(row.get("question", "")),
                    "reference": extract_reference(raw),
                    "answer": raw,
                }
            )
        return out

    data_dir = LAB_ROOT / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    train_out = convert(train_rows, "train")
    test_out = convert(test_rows, "test")
    probe_out = convert(probe_rows, "probe")
    write_jsonl(data_dir / "train.jsonl", train_out)
    write_jsonl(data_dir / "test.jsonl", test_out)
    write_jsonl(data_dir / "probe.jsonl", probe_out)
    save_json(
        data_dir / "meta.json",
        {
            "dataset": dataset_name,
            "dataset_config": dataset_config,
            "seed": seed,
            "train": len(train_out),
            "test": len(test_out),
            "probe": len(probe_out),
            "smoke": bool(args.smoke),
        },
    )
    print(
        f"[prepare] wrote {len(train_out)} train / {len(test_out)} test / "
        f"{len(probe_out)} probe rows to {data_dir}",
        flush=True,
    )


if __name__ == "__main__":
    main()
