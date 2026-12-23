"""Metrics used by the lab and the workbench.

All functions are pure Python and work on rows shaped like:

    {
      "prompt_id": "train-0",
      "correct": true/false,
      "predicted": "...",
      "entropy": 1.9,          # optional
      "response_len": 123      # optional
    }
"""

from __future__ import annotations

from collections import defaultdict
from math import comb
from typing import Any, Iterable

from .common import derive_response_len


def pass_at_k(n: int, c: int, k: int) -> float:
    """Unbiased estimator of pass@k from n samples with c correct."""
    if n <= 0 or k <= 0:
        return 0.0
    if k > n:
        k = n
    if c <= 0:
        return 0.0
    if n - c < k:
        return 1.0
    return 1.0 - comb(n - c, k) / comb(n, k)


def group_by_prompt(samples: Iterable[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for row in samples:
        groups[str(row.get("prompt_id"))].append(row)
    return dict(groups)


def _mean(values: Iterable[float]) -> float | None:
    values = list(values)
    if not values:
        return None
    return sum(values) / len(values)


def summarize_samples(
    samples: Iterable[dict[str, Any]],
    k: int = 8,
    tau: float = 0.5,
) -> dict[str, Any]:
    """Summarize a generated sample set.

    `pass@1` here is the mean per-prompt success rate over n samples; it is
    the Monte-Carlo version of pass@1, not a greedy decode number.
    """
    samples = list(samples)
    groups = group_by_prompt(samples)
    if not groups:
        empty = {
            "prompts": 0,
            "samples": 0,
            "pass@1": None,
            f"pass@{k}": None,
            f"cover@{tau}": None,
            "retention": None,
            "yield": None,
            "parser_failure": None,
            "entropy": None,
            "length": None,
            "correct_samples": 0,
            "prompts_with_signal": 0,
        }
        return empty

    per_prompt = []
    total_n = 0
    total_c = 0
    prompt_with_signal = 0
    for rows in groups.values():
        n = len(rows)
        c = sum(1 for row in rows if row.get("correct"))
        total_n += n
        total_c += c
        if c >= 1:
            prompt_with_signal += 1
        per_prompt.append((n, c))

    parser_failure = _mean(
        1.0 if row.get("predicted") in (None, "", "null") else 0.0 for row in samples
    )
    entropy = _mean(
        float(row["entropy"])
        for row in samples
        if row.get("entropy") is not None
    )
    length = _mean(
        float(row["response_len"])
        if row.get("response_len") is not None
        else float(derive_response_len(row.get("response")))
        for row in samples
    )

    return {
        "prompts": len(groups),
        "samples": len(samples),
        "pass@1": _mean(c / n for n, c in per_prompt),
        f"pass@{k}": _mean(pass_at_k(n, c, k) for n, c in per_prompt),
        f"cover@{tau}": _mean(1.0 if c / n >= tau else 0.0 for n, c in per_prompt),
        "retention": prompt_with_signal / len(groups),
        "yield": total_c / total_n if total_n else None,
        "parser_failure": parser_failure,
        "entropy": entropy,
        "length": length,
        "correct_samples": total_c,
        "prompts_with_signal": prompt_with_signal,
        "tau": tau,
        "k": k,
    }


def compute_hard_frontier(
    base_samples: Iterable[dict[str, Any]],
    target_samples: Iterable[dict[str, Any]],
    k: int = 8,
) -> dict[str, Any]:
    """Metrics on prompts where the base model never succeeded (pass@k=0).

    This implements the `hard-frontier` slice described in
    `docs/reference/awesome精选/A1-RLVR-boundary.md`.
    """
    base_groups = group_by_prompt(base_samples)
    target_groups = group_by_prompt(target_samples)
    hard_ids = [
        prompt_id
        for prompt_id, rows in base_groups.items()
        if not any(row.get("correct") for row in rows)
    ]
    if not hard_ids:
        return {
            "prompts": 0,
            f"base_pass@{k}": 0.0,
            f"target_pass@{k}": None,
            "target_retention": None,
        }

    target_rates = []
    target_signal = 0
    for prompt_id in hard_ids:
        rows = target_groups.get(prompt_id, [])
        if not rows:
            continue
        n = len(rows)
        c = sum(1 for row in rows if row.get("correct"))
        target_rates.append(pass_at_k(n, c, k))
        if c >= 1:
            target_signal += 1

    return {
        "prompts": len(hard_ids),
        f"base_pass@{k}": 0.0,
        f"target_pass@{k}": _mean(target_rates),
        "target_retention": target_signal / len(hard_ids),
    }


def compare_direction(base: float | None, target: float | None, eps: float = 1e-9) -> str:
    if base is None or target is None:
        return "n/a"
    if target > base + eps:
        return "up"
    if target < base - eps:
        return "down"
    return "flat"
