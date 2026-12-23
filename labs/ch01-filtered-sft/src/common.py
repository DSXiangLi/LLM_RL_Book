"""Shared helpers for the T1 filtered-SFT lab.

The functions here are deliberately small and dependency-free so that the
demo mode, unit tests, and the live training scripts agree on what "correct"
means.
"""

from __future__ import annotations

import json
import math
import re
from fractions import Fraction
from pathlib import Path
from typing import Any, Iterable


# ---------------------------------------------------------------------------
# answer extraction / verification
# ---------------------------------------------------------------------------

_NUMBER_RE = re.compile(r"[-+]?\d[\d,]*(?:\.\d+)?")
_FRACTION_RE = re.compile(r"[-+]?\d[\d,]*(?:\.\d+)?/[-+]?\d[\d,]*(?:\.\d+)?")


def _extract_boxed(text: str) -> str | None:
    marker = "\\boxed{"
    start = text.rfind(marker)
    if start == -1:
        return None
    i = start + len(marker)
    depth = 1
    buf: list[str] = []
    while i < len(text) and depth:
        ch = text[i]
        if ch == "{":
            depth += 1
            buf.append(ch)
        elif ch == "}":
            depth -= 1
            if depth:
                buf.append(ch)
        else:
            buf.append(ch)
        i += 1
    return "".join(buf) if depth == 0 else None


def extract_answer(text: str | None) -> str | None:
    """Extract the final answer from a model response or a GSM8K solution.

    Priority: `#### ...` > `\boxed{...}` > the last number in the text.
    """
    if text is None:
        return None
    text = str(text).strip()
    if not text:
        return None

    if "####" in text:
        tail = text.rsplit("####", 1)[-1].strip()
        first_line = tail.splitlines()[0] if tail else ""
        match = _FRACTION_RE.search(first_line) or _NUMBER_RE.search(first_line)
        if match:
            return normalize_answer(match.group(0))
        return normalize_answer(first_line)

    boxed = _extract_boxed(text)
    if boxed is not None:
        return normalize_answer(boxed)

    numbers = _NUMBER_RE.findall(text)
    if numbers:
        return normalize_answer(numbers[-1])
    return None


def normalize_answer(value: Any) -> str | None:
    if value is None:
        return None
    s = str(value).strip()
    if not s:
        return None
    s = s.replace("$", "").replace(",", "")
    s = re.sub(r"\\text\{([^{}]*)\}", r"\1", s)
    s = s.replace("\\!", "").replace("\\,", "").replace("\\;", "")
    s = s.replace("\\left", "").replace("\\right", "")
    s = re.sub(r"\s+", "", s)
    s = s.strip(" .;:")
    return s or None


def _as_number(value: str) -> Fraction | None:
    value = value.strip()
    if _FRACTION_RE.fullmatch(value):
        try:
            return Fraction(value)
        except (ValueError, ZeroDivisionError):
            return None
    if re.fullmatch(r"[-+]?\d+(?:\.\d+)?", value):
        try:
            return Fraction(value)
        except (ValueError, ZeroDivisionError):
            return None
    return None


def is_correct(prediction: Any, reference: Any) -> bool:
    pred = normalize_answer(prediction)
    ref = normalize_answer(reference)
    if pred is None or ref is None:
        return False
    a = _as_number(pred)
    b = _as_number(ref)
    if a is not None and b is not None:
        return a == b
    return pred.casefold() == ref.casefold()


# ---------------------------------------------------------------------------
# small file helpers
# ---------------------------------------------------------------------------


def read_jsonl(path: str | Path) -> list[dict[str, Any]]:
    path = Path(path)
    if not path.exists():
        return []
    rows: list[dict[str, Any]] = []
    with path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            rows.append(json.loads(line))
    return rows


def write_jsonl(path: str | Path, rows: Iterable[dict[str, Any]]) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")


def load_json(path: str | Path, default: Any = None) -> Any:
    path = Path(path)
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_json(path: str | Path, data: Any) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def safe_float(value: Any, default: float = 0.0) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def safe_int(value: Any, default: int = 0) -> int:
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def finite_or_none(value: Any) -> float | None:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if math.isnan(number) or math.isinf(number):
        return None
    return number


def derive_response_len(response: Any) -> int:
    """Rough token-ish length when no tokenizer is available (demo mode)."""
    if response is None:
        return 0
    return len(str(response).split())
