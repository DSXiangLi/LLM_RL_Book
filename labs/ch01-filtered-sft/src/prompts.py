"""Prompt construction shared by generation, training, and inference."""

from __future__ import annotations

import re
from typing import Any

SYSTEM_PROMPT = (
    "You are a careful math problem solver. Solve the problem step by step, "
    "show your calculations, and put the final answer in \\boxed{}."
)


def is_instruct(model_name: str) -> bool:
    return "instruct" in str(model_name).lower()


def build_prompt(question: str, model_name: str, tokenizer: Any = None) -> str:
    """Build the prompt text that the model sees.

    Instruct models get the chat template when one is available; base models
    get a plain completion prompt. The generated text is appended directly, so
    the caller must slice off the prompt tokens from `generate`.
    """
    if is_instruct(model_name) and tokenizer is not None and getattr(tokenizer, "chat_template", None):
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": question},
        ]
        return tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True,
        )
    return (
        "Question:\n"
        f"{question}\n\n"
        "Please reason step by step, and put the final answer within \\boxed{}.\n\n"
        "Answer:\n"
    )


def extract_reference(raw_answer: str) -> str:
    """GSM8K's answer field ends with `#### <number>`."""
    if "####" in raw_answer:
        return raw_answer.rsplit("####", 1)[-1].strip()
    return raw_answer.strip()


_NUMBER_RE = re.compile(r"[-+]?\d[\d,]*(?:\.\d+)?")
_FRACTION_RE = re.compile(r"[-+]?\d[\d,]*(?:\.\d+)?/[-+]?\d[\d,]*(?:\.\d+)?")


def looks_like_final_answer(text: str) -> bool:
    """Used only for diagnostics in the UI."""
    return bool(_NUMBER_RE.search(text) or _FRACTION_RE.search(text))
