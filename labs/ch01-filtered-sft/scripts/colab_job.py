#!/usr/bin/env python3
"""Run one T1 filtered-SFT experiment inside a Google Colab runtime.

The local workbench starts this script in the background with nohup-like
detachment. It installs the control and training dependency set (leaving
Colab's torch in place), starts the existing lab_server, drives the full
multi-round flow, and writes status/log/report files next to the uploaded lab
code.
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import shutil
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from typing import Any


def now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def atomic_write(path: pathlib.Path, payload: dict[str, Any]) -> None:
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(path)


def free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class ColabJob:
    def __init__(self, args: argparse.Namespace) -> None:
        self.root = pathlib.Path(args.root).resolve()
        self.lab = pathlib.Path(args.lab).resolve()
        self.config = pathlib.Path(args.config).resolve()
        self.status_path = self.root / "status.json"
        self.server: subprocess.Popen[bytes] | None = None
        self.flow: subprocess.Popen[str] | None = None
        self.stopped = False
        self.data: dict[str, Any] = {
            "pid": os.getpid(),
            "run_id": self.root.name,
            "status": "running",
            "phase": "bootstrap",
            "message": "starting remote job",
            "error": None,
            "started_at": now(),
            "finished_at": None,
            "port": None,
            "device": None,
        }
        signal.signal(signal.SIGTERM, self._handle_signal)
        signal.signal(signal.SIGINT, self._handle_signal)

    def _handle_signal(self, signum: int, _frame: Any) -> None:
        self.stopped = True
        self._terminate_children()

    def _terminate_children(self) -> None:
        for proc in (self.flow, self.server):
            if proc is None or proc.poll() is not None:
                continue
            try:
                proc.terminate()
            except OSError:
                pass

    def update(
        self,
        phase: str,
        *,
        status: str = "running",
        message: str = "",
        error: str | None = None,
        **extra: Any,
    ) -> None:
        self.data.update(
            {
                "status": status,
                "phase": phase,
                "message": message,
                "error": error,
                "updated_at": now(),
            }
        )
        if status in {"done", "error", "stopped"}:
            self.data["finished_at"] = now()
        self.data.update(extra)
        atomic_write(self.status_path, self.data)
        print(f"[colab-job] {phase}: {message}", flush=True)

    # -- phases ---------------------------------------------------------
    def install(self) -> None:
        self.update("install", message="installing training dependencies")
        requirements = [
            "fastapi>=0.110",
            "uvicorn>=0.27",
            "requests>=2.31",
            "transformers>=4.37",
            "datasets>=2.18",
            "peft>=0.10",
            "accelerate>=0.27",
            "safetensors>=0.4",
        ]
        command = [
            sys.executable,
            "-m",
            "pip",
            "install",
            "-q",
            "--upgrade-strategy",
            "only-if-needed",
            *requirements,
        ]
        env = os.environ.copy()
        env["PYTHONUNBUFFERED"] = "1"
        completed = subprocess.run(command, cwd=str(self.lab), env=env)
        if completed.returncode != 0:
            raise RuntimeError(
                f"pip install failed with exit code {completed.returncode}"
            )
        self.check_device()

    def check_device(self) -> None:
        code = (
            "import json, torch\n"
            "available = bool(torch.cuda.is_available())\n"
            "name = torch.cuda.get_device_name(0) if available else 'CPU'\n"
            "print(json.dumps({'cuda': available, 'device': name}))\n"
        )
        completed = subprocess.run(
            [sys.executable, "-c", code],
            cwd=str(self.lab),
            capture_output=True,
            text=True,
        )
        if completed.returncode != 0:
            raise RuntimeError(
                "cannot import torch in the Colab runtime: "
                + (completed.stderr or completed.stdout)[-1200:]
            )
        line = (completed.stdout.strip().splitlines() or ["{}"])[-1]
        try:
            result = json.loads(line)
        except json.JSONDecodeError:
            result = {}
        self.data["device"] = result.get("device")
        self.data["cuda"] = bool(result.get("cuda"))
        if not result.get("cuda") and os.environ.get("COLAB_ALLOW_CPU") != "1":
            raise RuntimeError(
                "Colab runtime has no CUDA GPU. T1 needs a T4/L4/A100 runtime; "
                "create a GPU runtime or set COLAB_ALLOW_CPU=1 for a CPU smoke run."
            )

    def start_server(self) -> None:
        port = free_port()
        self.data["port"] = port
        self.update("server", message=f"starting remote lab_server on port {port}")
        server_log = (self.root / "server.log").open("ab", buffering=0)
        env = os.environ.copy()
        env["PYTHONUNBUFFERED"] = "1"
        env["LAB_CONFIG"] = str(self.config)
        self.server = subprocess.Popen(
            [sys.executable, "lab_server.py", "--port", str(port)],
            cwd=str(self.lab),
            env=env,
            stdout=server_log,
            stderr=subprocess.STDOUT,
        )
        healthy = False
        deadline = time.time() + 120
        url = f"http://127.0.0.1:{port}/api/health"
        while time.time() < deadline and not self.stopped:
            if self.server.poll() is not None:
                raise RuntimeError(
                    "remote lab_server exited early; see server.log"
                )
            try:
                with urllib.request.urlopen(url, timeout=2) as response:
                    if response.status == 200:
                        healthy = True
                        break
            except (urllib.error.URLError, TimeoutError, OSError):
                time.sleep(1)
        if not healthy:
            raise RuntimeError("remote lab_server did not become healthy within 120s")

    def run_flow(self) -> None:
        if self.stopped:
            return
        port = int(self.data["port"])
        self.update("train", message="running the multi-round filtered-SFT flow")
        command = [
            sys.executable,
            "scripts/run_full_flow.py",
            "--url",
            f"http://127.0.0.1:{port}",
            "--config",
            str(self.config),
            "--report-dir",
            str(self.root / "out"),
            "--step-timeout",
            str(4 * 3600),
            "--idle-timeout",
            str(30 * 60),
        ]
        env = os.environ.copy()
        env["PYTHONUNBUFFERED"] = "1"
        flow_log = (self.root / "flow.log").open("a", encoding="utf-8", buffering=1)
        self.flow = subprocess.Popen(
            command,
            cwd=str(self.lab),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
        assert self.flow.stdout is not None
        for line in self.flow.stdout:
            flow_log.write(line)
            flow_log.flush()
            sys.stdout.write(line)
            sys.stdout.flush()
        code = self.flow.wait()
        if self.stopped:
            return
        if code != 0:
            raise RuntimeError(f"full flow failed with exit code {code}")

    def finalize(self) -> None:
        self.update("finalize", message="collecting report and state")
        output_dir = self.root / "out"
        reports = sorted(output_dir.glob("cloudstudio-*.md"), key=lambda item: item.stat().st_mtime)
        if not reports:
            raise RuntimeError("full flow finished but no report was written")
        shutil.copy2(reports[-1], self.root / "report.md")
        state_path = self.lab / "runs" / "current" / "state.json"
        if state_path.exists():
            shutil.copy2(state_path, self.root / "state.json")
        else:
            raise RuntimeError("full flow finished but remote state.json is missing")

    def run(self) -> int:
        try:
            self.update("bootstrap", message="remote job bootstrapped")
            self.install()
            if self.stopped:
                raise InterruptedError
            self.start_server()
            self.run_flow()
            if self.stopped:
                self.update("stopped", status="stopped", message="stopped by user")
                return 130
            self.finalize()
            self.update(
                "done",
                status="done",
                message="training finished; artifacts ready",
                report="report.md",
                state="state.json",
            )
            return 0
        except InterruptedError:
            self.update("stopped", status="stopped", message="stopped by user")
            return 130
        except Exception as exc:  # noqa: BLE001 - write the failure to status.json
            if self.stopped:
                self.update("stopped", status="stopped", message="stopped by user")
                return 130
            self.update(
                "error",
                status="error",
                message="remote job failed",
                error=str(exc),
            )
            return 1
        finally:
            self._terminate_children()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True)
    parser.add_argument("--lab", required=True)
    parser.add_argument("--config", required=True)
    args = parser.parse_args()
    return ColabJob(args).run()


if __name__ == "__main__":
    raise SystemExit(main())
