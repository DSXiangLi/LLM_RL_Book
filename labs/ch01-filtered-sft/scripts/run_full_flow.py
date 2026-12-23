#!/usr/bin/env python3
"""Drive one complete filtered-SFT run through the local lab API.

This is the Cloud Studio/headless counterpart of clicking through the workbench:
it switches to the requested mode, applies a preset, records predictions, runs
every step and every configured round, and saves the Markdown report.

Examples:
    python scripts/run_full_flow.py --mode live --config configs/cloudstudio-t4.json
    python scripts/run_full_flow.py --mode demo --config configs/cloudstudio-t4.json
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

LAB_DIR = Path(__file__).resolve().parents[1]
STEPS = ["probe", "generate", "verify", "train", "evaluate"]


def _request(
    url: str,
    method: str = "GET",
    payload: dict[str, Any] | None = None,
    timeout: float = 120,
) -> str:
    data = None
    headers: dict[str, str] = {}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"{method} {url} -> HTTP {exc.code}: {body[:800]}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"{method} {url} failed: {exc}") from exc


def api(base: str, path: str, method: str = "GET", payload: dict[str, Any] | None = None) -> Any:
    return json.loads(_request(base.rstrip("/") + path, method, payload))


def wait_idle(base: str, timeout: float) -> dict[str, Any]:
    deadline = time.time() + timeout
    while True:
        state = api(base, "/api/state")
        job = state.get("job") or {}
        if job.get("status") != "running":
            return state
        if time.time() >= deadline:
            raise RuntimeError("server is still busy")
        time.sleep(2)


def run_step(base: str, step: str, poll: float, timeout: float, round_no: int) -> dict[str, Any]:
    state = api(base, "/api/state")
    status = state.get("steps", {}).get(step, {}).get("status", "pending")
    if status == "done":
        return state
    if status == "error":
        raise RuntimeError(
            f"R{round_no} {step} is already in error: "
            f"{state['steps'][step].get('error')}"
        )
    if status == "running" or (state.get("job") or {}).get("status") == "running":
        state = wait_idle(base, timeout)
        if state.get("steps", {}).get(step, {}).get("status") == "done":
            return state

    print(f"[R{round_no}] {step}: start", flush=True)
    api(base, f"/api/step/{step}", "POST")
    started = time.time()
    deadline = started + timeout
    last_log = ""
    while True:
        state = api(base, "/api/state")
        status = state.get("steps", {}).get(step, {}).get("status", "pending")
        job = state.get("job") or {}
        logs = job.get("logs") or []
        if logs and logs[-1] != last_log:
            last_log = logs[-1]
            print(f"[R{round_no}] {step}: {last_log}", flush=True)
        if status == "done":
            print(f"[R{round_no}] {step}: done ({time.time() - started:.1f}s)", flush=True)
            return state
        if status == "error":
            raise RuntimeError(
                f"R{round_no} {step} failed: "
                f"{state['steps'][step].get('error') or job.get('error')}"
            )
        if time.time() >= deadline:
            raise RuntimeError(f"R{round_no} {step} timed out")
        time.sleep(poll)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8765")
    parser.add_argument(
        "--config",
        default="configs/cloudstudio-t4.json",
        help="preset JSON, relative to the lab directory",
    )
    parser.add_argument("--mode", choices=["live", "demo"], default="live")
    parser.add_argument("--rounds", type=int, default=None, help="override preset rounds (1-4)")
    parser.add_argument("--poll", type=float, default=2.0)
    parser.add_argument("--step-timeout", type=float, default=4 * 3600)
    parser.add_argument("--idle-timeout", type=float, default=30 * 60)
    parser.add_argument("--report-dir", default="reports")
    args = parser.parse_args()

    base = args.url.rstrip("/")
    config_path = Path(args.config)
    if not config_path.is_absolute():
        config_path = LAB_DIR / config_path
    if not config_path.exists():
        raise SystemExit(f"config not found: {config_path}")
    config = json.loads(config_path.read_text(encoding="utf-8"))
    if args.rounds is not None:
        if not 1 <= args.rounds <= 4:
            raise SystemExit("--rounds must be between 1 and 4")
        config["rounds"] = args.rounds

    wait_idle(base, args.idle_timeout)
    api(base, "/api/mode", "POST", {"mode": args.mode})
    api(base, "/api/config", "POST", config)
    api(base, "/api/reset", "POST")
    api(
        base,
        "/api/predictions",
        "POST",
        {"pass1": "up", "passk": "flat", "entropy": "down", "retention": 55},
    )
    state = api(base, "/api/state")
    target_rounds = int(state.get("max_rounds") or config.get("rounds") or 1)
    print(
        f"[flow] mode={args.mode} model={config.get('model')} "
        f"train/test/probe={config.get('train_size')}/{config.get('test_size')}/"
        f"{config.get('probe_size')} K={config.get('k')} rounds={target_rounds}",
        flush=True,
    )

    for round_no in range(1, target_rounds + 1):
        print(f"[flow] === round {round_no}/{target_rounds} ===", flush=True)
        for step in STEPS:
            state = run_step(base, step, args.poll, args.step_timeout, round_no)
        if round_no < target_rounds:
            state = api(base, "/api/next-round", "POST")
            print(f"[flow] next round -> {state.get('round')}", flush=True)

    state = api(base, "/api/state")
    report = _request(base + "/api/report")
    out_dir = Path(args.report_dir)
    if not out_dir.is_absolute():
        out_dir = LAB_DIR / out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    report_path = out_dir / f"cloudstudio-{state.get('run_id', 'run')}.md"
    report_path.write_text(report, encoding="utf-8")

    print(f"[flow] finished: {len(state.get('rounds', []))} rounds", flush=True)
    k = int(config.get("k", 8))
    for item in state.get("rounds", []):
        metrics = item.get("metrics", {}).get("filtered", {})
        print(
            f"[flow] R{item.get('round')}: accepted={item.get('data', {}).get('accepted')} "
            f"pass@1={metrics.get('pass@1')} pass@{k}={metrics.get(f'pass@{k}')}",
            flush=True,
        )
    print(f"[flow] report: {report_path}", flush=True)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:  # noqa: BLE001 - CLI explanation
        print(f"[flow] ERROR: {exc}", file=sys.stderr, flush=True)
        raise SystemExit(1)
