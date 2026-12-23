"""Verifier helpers for the T1 lab.

The workbench's real-mode scripts use `extract_answer` + `is_correct` from
`common.py`; this module gives the lab a single obvious place to swap in a
different task's verifier.
"""

from __future__ import annotations

from typing import Any

from .common import extract_answer, is_correct, normalize_answer


def verify_response(response: str, reference: str) -> tuple[str | None, bool]:
    predicted = extract_answer(response)
    return predicted, bool(is_correct(predicted, reference))


def verify_row(row: dict[str, Any]) -> dict[str, Any]:
    """Return a shallow copy with `predicted` / `correct` filled from the response."""
    out = dict(row)
    predicted = extract_answer(out.get("response"))
    out["predicted"] = predicted
    out["correct"] = bool(is_correct(predicted, out.get("reference")))
    return out


__all__ = ["extract_answer", "is_correct", "normalize_answer", "verify_response", "verify_row"]
