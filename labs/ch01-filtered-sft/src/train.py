#!/usr/bin/env python3
"""LoRA/full SFT on accepted (or control) samples."""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

from .common import load_json, read_jsonl, save_json
from .model_utils import load_tokenizer, resolve_device, trainable_parameters
from .prompts import build_prompt


LAB_ROOT = Path(__file__).resolve().parents[1]

LORA_TARGETS = [
    "q_proj",
    "k_proj",
    "v_proj",
    "o_proj",
    "gate_proj",
    "up_proj",
    "down_proj",
]


def build_dataset(rows, tokenizer, model_name: str, max_length: int):
    from torch.utils.data import Dataset

    class SFTDataset(Dataset):
        def __init__(self):
            self.items = []
            for row in rows:
                prompt_text = row.get("prompt_text") or build_prompt(
                    row.get("question", ""), model_name, tokenizer
                )
                response = row.get("response", "") or ""
                prompt_ids = tokenizer(prompt_text, add_special_tokens=False).input_ids
                response_ids = tokenizer(response, add_special_tokens=False).input_ids
                if tokenizer.eos_token_id is not None:
                    response_ids = response_ids + [tokenizer.eos_token_id]
                input_ids = (prompt_ids + response_ids)[:max_length]
                labels = ([-100] * len(prompt_ids) + response_ids)[:max_length]
                if len(input_ids) < 2 or all(label == -100 for label in labels):
                    continue
                self.items.append(
                    {
                        "input_ids": input_ids,
                        "attention_mask": [1] * len(input_ids),
                        "labels": labels,
                    }
                )

        def __len__(self):
            return len(self.items)

        def __getitem__(self, index):
            return self.items[index]

    return SFTDataset()


def make_collator(tokenizer):
    pad_id = tokenizer.pad_token_id
    if pad_id is None:
        pad_id = tokenizer.eos_token_id

    def collate(batch):
        import torch

        max_len = max(len(item["input_ids"]) for item in batch)
        input_ids = []
        attention_mask = []
        labels = []
        for item in batch:
            padding = max_len - len(item["input_ids"])
            input_ids.append(item["input_ids"] + [pad_id] * padding)
            attention_mask.append(item["attention_mask"] + [0] * padding)
            labels.append(item["labels"] + [-100] * padding)
        return {
            "input_ids": torch.tensor(input_ids, dtype=torch.long),
            "attention_mask": torch.tensor(attention_mask, dtype=torch.long),
            "labels": torch.tensor(labels, dtype=torch.long),
        }

    return collate


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--samples", required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--resume-adapter", default=None)
    parser.add_argument("--full-finetune", action="store_true")
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()

    cfg = load_json(args.config)
    if not isinstance(cfg, dict):
        raise SystemExit(f"cannot read config: {args.config}")

    import torch
    from transformers import (
        AutoModelForCausalLM,
        Trainer,
        TrainerCallback,
        TrainingArguments,
    )
    from peft import LoraConfig, PeftModel, get_peft_model

    torch.manual_seed(int(cfg.get("seed", 42)))
    rows = read_jsonl(args.samples)
    if not rows:
        raise SystemExit(f"no accepted samples at {args.samples}; run filter first")
    if args.smoke:
        rows = rows[: min(32, len(rows))]

    device = resolve_device(cfg.get("device", "auto"))
    tokenizer = load_tokenizer(args.model)
    dtype = (
        torch.bfloat16
        if device.startswith("cuda") and torch.cuda.is_bf16_supported()
        else torch.float32
    )
    print(f"[train] loading {args.model} on {device}; rows={len(rows)}", flush=True)
    model = AutoModelForCausalLM.from_pretrained(
        args.model,
        torch_dtype=dtype,
        low_cpu_mem_usage=True,
    )

    if args.resume_adapter:
        print(f"[train] resuming adapter from {args.resume_adapter}", flush=True)
        model = PeftModel.from_pretrained(
            model,
            args.resume_adapter,
            is_trainable=True,
        )
    elif not args.full_finetune:
        lora = LoraConfig(
            r=int(cfg.get("lora_r", 16)),
            lora_alpha=int(cfg.get("lora_alpha", 32)),
            lora_dropout=float(cfg.get("lora_dropout", 0.05)),
            target_modules=LORA_TARGETS,
            bias="none",
            task_type="CAUSAL_LM",
        )
        model = get_peft_model(model, lora)

    model.config.use_cache = False
    if cfg.get("gradient_checkpointing", True):
        try:
            model.gradient_checkpointing_enable()
        except Exception:
            pass

    trainable, total = trainable_parameters(model)
    print(
        f"[train] trainable={trainable:,} / total={total:,} "
        f"({100.0 * trainable / max(total, 1):.2f}%)",
        flush=True,
    )

    max_length = int(cfg.get("max_length", 1024))
    dataset = build_dataset(rows, tokenizer, cfg.get("model", ""), max_length)
    if len(dataset) == 0:
        raise SystemExit("[train] no trainable rows after tokenization")
    print(f"[train] tokenized examples: {len(dataset)}", flush=True)

    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)
    log_path = output_dir / "train_log.jsonl"
    if log_path.exists():
        log_path.unlink()

    class JsonlLogger(TrainerCallback):
        def on_log(self, _args, state, _control, logs=None, **_kwargs):
            logs = logs or {}
            if "loss" not in logs:
                return
            row = {
                "step": int(state.global_step),
                "epoch": float(state.epoch) if state.epoch is not None else None,
                "loss": float(logs["loss"]),
                "learning_rate": logs.get("learning_rate"),
            }
            with log_path.open("a", encoding="utf-8") as f:
                f.write(json.dumps(row) + "\n")

    use_bf16 = device.startswith("cuda") and torch.cuda.is_bf16_supported()
    training_args = TrainingArguments(
        output_dir=str(output_dir),
        per_device_train_batch_size=int(cfg.get("batch_size", 2)),
        gradient_accumulation_steps=int(cfg.get("grad_accum", 8)),
        num_train_epochs=float(cfg.get("epochs", 1)),
        learning_rate=float(cfg.get("lr", 1e-4)),
        logging_steps=1,
        logging_first_step=True,
        save_strategy="epoch",
        save_total_limit=1,
        bf16=use_bf16,
        fp16=(device.startswith("cuda") and not use_bf16),
        report_to="none",
        remove_unused_columns=False,
        dataloader_num_workers=0,
        disable_tqdm=True,
        optim="adamw_torch",
        seed=int(cfg.get("seed", 42)),
        data_seed=int(cfg.get("seed", 42)),
        gradient_checkpointing=bool(cfg.get("gradient_checkpointing", True)),
    )

    start = time.time()
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=dataset,
        data_collator=make_collator(tokenizer),
        callbacks=[JsonlLogger()],
    )
    trainer.train()
    trainer.save_model(str(output_dir))
    tokenizer.save_pretrained(str(output_dir))

    losses = []
    if log_path.exists():
        for line in log_path.read_text(encoding="utf-8").splitlines():
            try:
                losses.append(json.loads(line)["loss"])
            except (json.JSONDecodeError, KeyError):
                pass
    metrics = {
        "samples": len(dataset),
        "steps": int(trainer.state.global_step),
        "epochs": float(cfg.get("epochs", 1)),
        "final_loss": losses[-1] if losses else None,
        "min_loss": min(losses) if losses else None,
        "seconds": time.time() - start,
        "trainable_parameters": trainable,
        "total_parameters": total,
        "full_finetune": bool(args.full_finetune),
    }
    save_json(output_dir / "train_metrics.json", metrics)
    print(f"[train] done: {json.dumps(metrics, ensure_ascii=False)}", flush=True)


if __name__ == "__main__":
    main()
