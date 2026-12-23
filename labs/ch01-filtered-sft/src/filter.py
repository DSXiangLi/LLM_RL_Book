"""Filtering and control data for the T1 lab."""

from __future__ import annotations

import random
from typing import Any


def accept(samples: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Keep only samples whose verifier marked them correct."""
    return [row for row in samples if row.get("correct")]


def random_control(
    samples: list[dict[str, Any]],
    count: int,
    seed: int = 42,
) -> list[dict[str, Any]]:
    """Keep `count` random samples (including wrong ones) as the control group."""
    if not samples or count <= 0:
        return []
    rng = random.Random(seed)
    return rng.sample(samples, k=min(count, len(samples)))


__all__ = ["accept", "random_control"]
