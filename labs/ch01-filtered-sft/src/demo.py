"""Deterministic demo data for the workbench.

This is intentionally NOT a model. It lets the frontend and the step flow be
tested without a GPU or the ML stack. Every sample is labelled with the
`demo` split/variant in the UI. The numbers are illustrative, not results of a
real run.
"""

from __future__ import annotations

import random
from typing import Any

from .common import derive_response_len, extract_answer, is_correct

DEMO_TRAIN_PROMPTS = [
    {
        "id": "train-0",
        "question": "Natalia sold clips to 48 of her friends in April, and then she sold half as many clips in May. How many clips did Natalia sell altogether in April and May?",
        "reference": "72",
        "base_c": 2,
        "filtered_c": 4,
        "random_c": 2,
        "base_entropy": 1.93,
        "filtered_entropy": 1.57,
        "r2_c": 5,
        "r2_entropy": 1.43,
        "random_entropy": 1.90,
    },
    {
        "id": "train-1",
        "question": "A robe takes 2 bolts of blue fiber and half that much white fiber. How many bolts in total does it take?",
        "reference": "3",
        "base_c": 3,
        "filtered_c": 5,
        "random_c": 3,
        "base_entropy": 1.88,
        "filtered_entropy": 1.51,
        "r2_c": 6,
        "r2_entropy": 1.4,
        "random_entropy": 1.86,
    },
    {
        "id": "train-2",
        "question": "A baker has 12 cookies and gives 5 to a friend. How many cookies remain?",
        "reference": "7",
        "base_c": 0,
        "filtered_c": 0,
        "random_c": 0,
        "base_entropy": 2.03,
        "filtered_entropy": 1.82,
        "r2_c": 0,
        "r2_entropy": 1.74,
        "random_entropy": 2.01,
    },
    {
        "id": "train-3",
        "question": "A train travels at 60 miles per hour for 3 hours. How far does it travel?",
        "reference": "180",
        "base_c": 1,
        "filtered_c": 2,
        "random_c": 1,
        "base_entropy": 1.96,
        "filtered_entropy": 1.60,
        "r2_c": 3,
        "r2_entropy": 1.48,
        "random_entropy": 1.95,
    },
    {
        "id": "train-4",
        "question": "A book has 120 pages. If you read 35 pages on Monday and 40 on Tuesday, how many pages are left?",
        "reference": "45",
        "base_c": 0,
        "filtered_c": 0,
        "random_c": 0,
        "base_entropy": 2.06,
        "filtered_entropy": 1.85,
        "r2_c": 0,
        "r2_entropy": 1.77,
        "random_entropy": 2.04,
    },
    {
        "id": "train-5",
        "question": "A bookstore sells 4 books for $20. How much do 8 books cost?",
        "reference": "40",
        "base_c": 2,
        "filtered_c": 4,
        "random_c": 2,
        "base_entropy": 1.90,
        "filtered_entropy": 1.53,
        "r2_c": 5,
        "r2_entropy": 1.42,
        "random_entropy": 1.89,
    },
    {
        "id": "train-6",
        "question": "A garden has 9 rows with 6 plants in each row. How many plants are there in total?",
        "reference": "54",
        "base_c": 1,
        "filtered_c": 2,
        "random_c": 1,
        "base_entropy": 1.85,
        "filtered_entropy": 1.49,
        "r2_c": 3,
        "r2_entropy": 1.4,
        "random_entropy": 1.84,
    },
    {
        "id": "train-7",
        "question": "A class has 24 students. If 8 are absent, how many are present?",
        "reference": "16",
        "base_c": 0,
        "filtered_c": 0,
        "random_c": 0,
        "base_entropy": 2.01,
        "filtered_entropy": 1.80,
        "r2_c": 0,
        "r2_entropy": 1.72,
        "random_entropy": 2.00,
    },
]

DEMO_TEST_PROMPTS = [
    {
        "id": "test-0",
        "question": "A shop sells 3 apples for $2. How much do 12 apples cost?",
        "reference": "8",
        "base_c": 1,
        "filtered_c": 4,
        "random_c": 1,
        "base_entropy": 1.90,
        "filtered_entropy": 1.54,
        "r2_c": 5,
        "r2_entropy": 1.42,
        "random_entropy": 1.89,
    },
    {
        "id": "test-1",
        "question": "A car travels 45 miles in one hour. How far does it travel in 4 hours?",
        "reference": "180",
        "base_c": 2,
        "filtered_c": 4,
        "random_c": 2,
        "base_entropy": 1.86,
        "filtered_entropy": 1.50,
        "r2_c": 5,
        "r2_entropy": 1.4,
        "random_entropy": 1.85,
    },
    {
        "id": "test-2",
        "question": "A pen costs $3 and a notebook costs $5. How much do 2 pens and 3 notebooks cost?",
        "reference": "21",
        "base_c": 0,
        "filtered_c": 0,
        "random_c": 0,
        "base_entropy": 2.02,
        "filtered_entropy": 1.83,
        "r2_c": 0,
        "r2_entropy": 1.74,
        "random_entropy": 2.01,
    },
    {
        "id": "test-3",
        "question": "A box contains 15 red balls and 10 blue balls. How many balls are in the box?",
        "reference": "25",
        "base_c": 1,
        "filtered_c": 2,
        "random_c": 1,
        "base_entropy": 1.94,
        "filtered_entropy": 1.58,
        "r2_c": 3,
        "r2_entropy": 1.47,
        "random_entropy": 1.93,
    },
]


_TRAIN_OPENERS = [
    "Let's work through it step by step.",
    "We can break this into a few simple steps.",
    "I'll compute the quantities one by one.",
    "Let's reason carefully about the totals.",
]
_TRAIN_CLOSERS = [
    "So the final answer is {answer}.",
    "Therefore, the result is {answer}.",
    "That gives {answer} as the final answer.",
]


def _prompt_text(question: str) -> str:
    return (
        "Question:\n"
        f"{question}\n\n"
        "Please reason step by step, and put the final answer within \\boxed{}.\n\n"
        "Answer:\n"
    )


def _response(question: str, reference: str, correct: bool, index: int) -> str:
    answer = reference if correct else _wrong_answer(reference, index)
    opener = _TRAIN_OPENERS[index % len(_TRAIN_OPENERS)]
    closer = _TRAIN_CLOSERS[index % len(_TRAIN_CLOSERS)].format(answer=answer)
    reasoning = (
        f"The problem asks: {question}\n"
        "Write down the given quantities, combine them, and check the final result."
    )
    return f"{opener}\n\n{reasoning}\n\n{closer}\n\n\\boxed{{{answer}}}"


def _wrong_answer(reference: str, index: int) -> str:
    try:
        value = int(reference)
    except ValueError:
        return f"{reference}+1"
    delta = 1 if index % 2 == 0 else -1
    wrong = value + delta
    if wrong == value:
        wrong = value + 1
    return str(wrong)


def _prompt_pool(split: str) -> list[dict[str, Any]]:
    if split == "train":
        return DEMO_TRAIN_PROMPTS
    if split == "test":
        return DEMO_TEST_PROMPTS
    if split == "probe":
        return DEMO_TRAIN_PROMPTS[:4]
    raise ValueError(f"unknown split: {split}")


def build_samples(split: str, variant: str, k: int = 8) -> list[dict[str, Any]]:
    if variant == "filtered":
        variant = "r1"
    if variant not in {"base", "filtered", "random", "r1", "r2", "r3", "r4"}:
        raise ValueError(f"unknown variant: {variant}")
    rng = random.Random(42)
    rows: list[dict[str, Any]] = []
    for prompt in _prompt_pool(split):
        if variant == "r1":
            correct_count = int(prompt.get("r1_c", prompt.get("filtered_c", 0)))
            entropy = float(prompt.get("r1_entropy", prompt.get("filtered_entropy", 1.9)))
        elif variant in {"r3", "r4"}:
            # The demo plateaus after round 2; these variants keep the r2
            # distribution so the workbench can show a third/fourth round.
            correct_count = int(prompt.get("r2_c", 0))
            entropy = float(prompt.get("r2_entropy", 1.9))
        else:
            correct_count = int(prompt.get(f"{variant}_c", 0))
            entropy = float(prompt.get(f"{variant}_entropy", 1.9))
        for index in range(k):
            correct = index < correct_count
            response = _response(prompt["question"], prompt["reference"], correct, index)
            predicted = extract_answer(response)
            rows.append(
                {
                    "id": f"{split}-{variant}-{prompt['id']}-{index}",
                    "split": split,
                    "variant": variant,
                    "prompt_id": prompt["id"],
                    "question": prompt["question"],
                    "reference": prompt["reference"],
                    "prompt_text": _prompt_text(prompt["question"]),
                    "sample_id": index,
                    "response": response,
                    "predicted": predicted,
                    "correct": bool(is_correct(predicted, prompt["reference"])),
                    "response_len": derive_response_len(response),
                    "entropy": round(entropy + rng.uniform(-0.02, 0.02), 4),
                    "demo": True,
                }
            )
    # The data above is generated from the declared correct counts; the
    # `correct` flag is recomputed from the response so the verifier is
    # actually exercised.
    return rows


def build_accepted(k: int = 8) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    base = build_samples("train", "base", k)
    accepted = [row for row in base if row.get("correct")]
    rng = random.Random(7)
    random_rows = rng.sample(base, k=min(len(accepted), len(base)))
    return accepted, random_rows


def prompts_payload() -> list[dict[str, Any]]:
    return [
        {
            "id": p["id"],
            "split": split,
            "question": p["question"],
            "reference": p["reference"],
        }
        for split, pool in (("train", DEMO_TRAIN_PROMPTS), ("test", DEMO_TEST_PROMPTS))
        for p in pool
    ]
