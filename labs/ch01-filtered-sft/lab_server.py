#!/usr/bin/env python3
"""T1 filtered-SFT workbench control plane.

The browser workbench is a Google Colab remote console by default. The old
local demo/live step APIs remain for offline development; live mode delegates
to the scripts in `src/` and needs torch/transformers/datasets/peft.

Run:
    python lab_server.py --port 8765
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import threading
import time
import traceback
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from src import demo
from src.colab_mcp import ColabError
from src.colab_workbench import ColabWorkbench, ColabWorkbenchConflict
from src.common import load_json, read_jsonl, save_json, write_jsonl
from src.filter import accept, random_control
from src.metrics import compute_hard_frontier, summarize_samples


LAB_DIR = Path(__file__).resolve().parent
WEB_DIR = LAB_DIR / "web"
RUNS_DIR = LAB_DIR / "runs"
RUN_DIR = RUNS_DIR / "current"
STATE_PATH = RUN_DIR / "state.json"
_CONFIG_ENV = os.environ.get("LAB_CONFIG")
CONFIG_PATH = Path(_CONFIG_ENV) if _CONFIG_ENV else LAB_DIR / "configs" / "default.json"
if not CONFIG_PATH.is_absolute():
    CONFIG_PATH = (LAB_DIR / CONFIG_PATH).resolve()
DATA_DIR = LAB_DIR / "data"

STEPS = ["probe", "generate", "verify", "train", "evaluate"]
STEP_LABELS = {
    "probe": "探针",
    "generate": "采样（推理）",
    "verify": "验证与过滤",
    "train": "SFT 训练",
    "evaluate": "评估",
}

# 训练视窗左侧代码面板：与 pipeline 一一对应的核心实现。
CODE_FILES = [
    ("generate", "采样", "src/generate.py", "每题采样 K 条，记录 logprob / 熵。"),
    ("verify", "验证", "src/verify.py", "提取最终答案，做 exact match。"),
    ("filter", "过滤", "src/filter.py", "只留正确样本；随机对照用随机子集。"),
    ("train", "SFT", "src/train.py", "在过滤样本上做 LoRA SFT。"),
    ("infer", "推理", "src/infer.py", "同一道题比较基座与各轮模型。"),
    ("metrics", "评估", "src/metrics.py", "pass@1 / pass@K / cover / hard-frontier / 熵。"),
    (
        "colab_mcp",
        "Colab · MCP",
        "src/colab_mcp.py",
        "托管 MCP 的 runtime / session / execute_code 与 runtime 文件代理。",
    ),
    (
        "colab_job",
        "Colab · Job",
        "scripts/colab_job.py",
        "在 Colab 内安装依赖、启动 lab_server、跑完多轮 flow 并写状态与日志。",
    ),
    (
        "colab_orchestrator",
        "Colab · 编排",
        "src/colab_workbench.py",
        "本机控制台：连接、上传、启动远端 job、轮询状态和取回产物。",
    ),
]
FILE_LABELS = {
    "probe_base": "探针 · 基座",
    "train_base": "训练 · 基座",
    "train_accepted": "训练 · 过滤保留",
    "train_random": "训练 · 随机对照",
    "test_base": "测试 · 基座",
    "test_filtered": "测试 · 过滤后",
    "test_random": "测试 · 随机对照",
}


def _file_label(state: dict[str, Any], key: str) -> str:
    round_no = int(state.get("round", 1))
    start = "基座" if round_no == 1 else f"R{round_no - 1}"
    labels = {
        "probe_base": "探针 · 基座",
        "train_base": f"第{round_no}轮 · 训练采样（{start}）",
        "train_accepted": f"第{round_no}轮 · 过滤保留",
        "train_random": "第1轮 · 随机对照训练",
        "test_base": "基座 · 测试",
        "test_filtered": f"第{round_no}轮 · 测试（训练后）",
        "test_random": "第1轮 · 随机对照测试",
    }
    return labels.get(key, FILE_LABELS.get(key, key))


_CLOUDSTUDIO: dict[str, Any] | None = None


def _github_url(url: str) -> str:
    url = url.strip()
    if url.startswith("git@") and ":" in url:
        host, path = url.split(":", 1)
        url = "https://" + host.split("@", 1)[-1] + "/" + path
    elif url.startswith("ssh://git@"):
        url = "https://" + url[len("ssh://git@") :]
    if url.endswith(".git"):
        url = url[:-4]
    return url


def cloudstudio_info() -> dict[str, Any]:
    """Return the current repo's Cloud Studio one-click link.

    Cloud Studio's official badge uses `https://cloudstudio.net#<repo-url>`.
    The repo must contain `labs/ch01-filtered-sft` (and `.vscode/preview.yml`)
    for the workspace to open the training workbench.
    """
    global _CLOUDSTUDIO
    if _CLOUDSTUDIO is not None:
        return _CLOUDSTUDIO
    repo = os.environ.get("CLOUD_STUDIO_REPO_URL", "").strip()
    if not repo:
        try:
            proc = subprocess.run(
                ["git", "-C", str(LAB_DIR.parents[1]), "remote", "get-url", "origin"],
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True,
                timeout=5,
            )
            if proc.returncode == 0:
                repo = proc.stdout.strip()
        except Exception:
            repo = ""
    repo = _github_url(repo) if repo else ""
    open_url = os.environ.get("CLOUD_STUDIO_URL", "").strip()
    if not open_url:
        open_url = f"https://cloudstudio.net#{repo}" if repo else "https://cloudstudio.net"
    _CLOUDSTUDIO = {
        "url": open_url,
        "repo": repo,
        "preset": _CONFIG_ENV or "configs/default.json",
        "guide": "CLOUD_STUDIO.md",
        "note": "需要仓库包含 labs/ch01-filtered-sft 并已推送到 GitHub。",
    }
    return _CLOUDSTUDIO


def now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def fmt_metric(value: Any) -> str:
    if value is None:
        return "—"
    return f"{float(value):.3f}"


def default_config() -> dict[str, Any]:
    cfg = load_json(CONFIG_PATH)
    if not isinstance(cfg, dict):
        raise RuntimeError(f"invalid config: {CONFIG_PATH}")
    return dict(cfg)


def fresh_state(mode: str = "demo", config: dict[str, Any] | None = None) -> dict[str, Any]:
    return {
        "run_id": datetime.now().strftime("%Y%m%d-%H%M%S"),
        "created_at": now(),
        "mode": mode,
        "config": config or default_config(),
        "predictions": None,
        "round": 1,
        "max_rounds": int((config or default_config()).get("rounds", 2)),
        "rounds": [],
        "base": {},
        "steps": {
            step: {"status": "pending", "error": None, "updated_at": None}
            for step in STEPS
        },
        "metrics": {},
        "data": {},
        "files": {},
        "checkpoints": {},
        "loss": [],
        "loss_control": [],
        "trained": False,
        "job": None,
    }


class Store:
    def __init__(self) -> None:
        self.lock = threading.RLock()
        RUN_DIR.mkdir(parents=True, exist_ok=True)
        if STATE_PATH.exists():
            try:
                state = load_json(STATE_PATH)
                if not isinstance(state, dict):
                    raise ValueError("not a dict")
                base = fresh_state(
                    state.get("mode", "demo"),
                    state.get("config", default_config()),
                )
                base.update(state)
                for step in STEPS:
                    base.setdefault("steps", {}).setdefault(
                        step, {"status": "pending", "error": None, "updated_at": None}
                    )
                if base.get("job") and base["job"].get("status") == "running":
                    base["job"]["status"] = "error"
                    base["job"]["error"] = "server restarted while the job was running"
                    for step in STEPS:
                        if base["steps"][step]["status"] == "running":
                            base["steps"][step]["status"] = "error"
                            base["steps"][step]["error"] = "server restarted"
                self.state = base
            except Exception:
                self.state = fresh_state()
        else:
            self.state = fresh_state()
        self.save()

    # -- persistence -----------------------------------------------------
    def save(self) -> None:
        RUN_DIR.mkdir(parents=True, exist_ok=True)
        save_json(STATE_PATH, self.state)

    def _clean_run_dir(self) -> None:
        RUN_DIR.mkdir(parents=True, exist_ok=True)
        resolved = RUN_DIR.resolve()
        runs_resolved = RUNS_DIR.resolve()
        if runs_resolved not in resolved.parents and resolved != runs_resolved:
            raise RuntimeError("refusing to clean a directory outside runs/")
        for entry in RUN_DIR.iterdir():
            if entry.name == "state.json":
                continue
            if entry.is_dir():
                shutil.rmtree(entry)
            else:
                entry.unlink()

    def reset(self, keep_predictions: bool = True) -> None:
        with self.lock:
            self._clean_run_dir()
            mode = self.state.get("mode", "demo")
            config = self.state.get("config", default_config())
            predictions = self.state.get("predictions") if keep_predictions else None
            self.state = fresh_state(mode, config)
            self.state["predictions"] = predictions
            self.save()

    # -- helpers ---------------------------------------------------------
    def require_idle(self) -> None:
        job = self.state.get("job")
        if job and job.get("status") == "running":
            raise HTTPException(status_code=409, detail="a job is already running")

    def snapshot(self) -> dict[str, Any]:
        with self.lock:
            state = json.loads(json.dumps(self.state, ensure_ascii=False))
        state["capabilities"] = capabilities()
        state["cloudstudio"] = cloudstudio_info()
        state["available_files"] = [
            {"key": key, "label": _file_label(state, key)}
            for key in state.get("files", {})
            if key in FILE_LABELS and Path(state["files"][key]).exists()
        ]
        return state

    def start_job(self, step: str, fn) -> dict[str, Any]:
        with self.lock:
            self.require_idle()
            self.state["job"] = {
                "id": uuid.uuid4().hex[:12],
                "step": step,
                "status": "running",
                "started_at": now(),
                "finished_at": None,
                "error": None,
                "logs": [],
            }
            self.state["steps"][step] = {
                "status": "running",
                "error": None,
                "updated_at": now(),
            }
            self.save()
        thread = threading.Thread(target=self._run_job, args=(step, fn), daemon=True)
        thread.start()
        return {"job_id": self.state["job"]["id"], "step": step}

    def _run_job(self, step: str, fn) -> None:
        try:
            fn()
            with self.lock:
                self.state["steps"][step] = {
                    "status": "done",
                    "error": None,
                    "updated_at": now(),
                }
                if self.state.get("job"):
                    self.state["job"]["status"] = "done"
                    self.state["job"]["finished_at"] = now()
                self.save()
        except Exception as exc:  # noqa: BLE001 - show the error in the workbench
            message = f"{exc}"
            with self.lock:
                self.state["steps"][step] = {
                    "status": "error",
                    "error": message,
                    "updated_at": now(),
                }
                if self.state.get("job"):
                    self.state["job"]["status"] = "error"
                    self.state["job"]["error"] = message
                    self.state["job"]["finished_at"] = now()
                    self.log("job", traceback.format_exc())
                self.save()

    def log(self, job_id: str | None, line: str) -> None:
        with self.lock:
            job = self.state.get("job")
            if not job:
                return
            logs = job.setdefault("logs", [])
            logs.append(line.rstrip())
            if len(logs) > 400:
                job["logs"] = logs[-400:]
            # Save periodically; most jobs are short.
            if len(logs) % 20 == 0:
                self.save()

    # -- config / mode / predictions -------------------------------------
    def update_config(self, patch: dict[str, Any]) -> bool:
        with self.lock:
            self.require_idle()
            current = self.state["config"]
            allowed = set(current.keys())
            changed = False
            for key, value in patch.items():
                if key not in allowed:
                    continue
                if current.get(key) != value:
                    current[key] = value
                    changed = True
            if changed:
                # Keep the same mode; reset all experiment artifacts so the
                # numbers always correspond to the current parameters.
                predictions = self.state.get("predictions")
                mode = self.state.get("mode", "demo")
                self._clean_run_dir()
                self.state = fresh_state(mode, current)
                self.state["predictions"] = predictions
                self.save()
            return changed

    def set_mode(self, mode: str) -> None:
        if mode not in {"demo", "live"}:
            raise HTTPException(status_code=400, detail="mode must be demo or live")
        with self.lock:
            self.require_idle()
            if mode == self.state.get("mode"):
                return
            predictions = self.state.get("predictions")
            config = self.state.get("config", default_config())
            self._clean_run_dir()
            self.state = fresh_state(mode, config)
            self.state["predictions"] = predictions
            self.save()

    def set_predictions(self, payload: dict[str, Any]) -> None:
        with self.lock:
            self.require_idle()
            self.state["predictions"] = payload
            self.save()

    def update_files(self, mapping: dict[str, str]) -> None:
        with self.lock:
            for key, value in mapping.items():
                self.state.setdefault("files", {})[key] = str(value)
            self.save()

    def next_round(self) -> None:
        with self.lock:
            self.require_idle()
            if self.state.get("steps", {}).get("evaluate", {}).get("status") != "done":
                raise HTTPException(
                    status_code=400,
                    detail="先跑完当前轮（评估）再开始下一轮。",
                )
            current = int(self.state.get("round", 1))
            maximum = int(self.state.get("max_rounds", self.state.get("config", {}).get("rounds", 2)))
            if current >= maximum:
                raise HTTPException(
                    status_code=400,
                    detail=f"已达到轮数上限（{maximum}）。要改轮数请先在参数里修改 rounds 并重置。",
                )
            self.state["round"] = current + 1
            self.state["steps"] = {
                step: {"status": "pending", "error": None, "updated_at": None}
                for step in STEPS
            }
            # The probe is a round-1 diagnostic; keep it done for later rounds.
            self.state["steps"]["probe"] = {
                "status": "done",
                "error": None,
                "updated_at": now(),
            }
            probe = self.state.get("metrics", {}).get("probe")
            self.state["metrics"] = {"probe": probe} if probe else {}
            self.state["data"] = {}
            self.state["files"] = {}
            self.state["loss"] = []
            self.state["loss_control"] = []
            self.state["trained"] = False
            self.state["job"] = None
            self.save()

    def live_dir(self) -> Path:
        path = RUN_DIR / "live"
        path.mkdir(parents=True, exist_ok=True)
        return path

    def live_config_path(self) -> Path:
        live = self.live_dir()
        cfg = dict(self.state["config"])
        save_json(live / "config.json", cfg)
        return live / "config.json"

    def read_loss(self, path: Path) -> list[dict[str, Any]]:
        rows = []
        if path.exists():
            for line in path.read_text(encoding="utf-8").splitlines():
                try:
                    row = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if "loss" in row:
                    rows.append(
                        {
                            "step": row.get("step", len(rows) + 1),
                            "loss": row.get("loss"),
                            "epoch": row.get("epoch"),
                        }
                    )
        return rows


store = Store()
_colab_workbench: ColabWorkbench | None = None
_colab_init_lock = threading.Lock()


def get_colab_workbench() -> ColabWorkbench:
    """Create the Colab controller on first use (keeps remote lab_server light)."""
    global _colab_workbench
    if _colab_workbench is None:
        with _colab_init_lock:
            if _colab_workbench is None:
                _colab_workbench = ColabWorkbench()
    return _colab_workbench


app = FastAPI(title="T1 filtered-SFT lab")
app.mount("/static", StaticFiles(directory=str(WEB_DIR)), name="static")


# ---------------------------------------------------------------------------
# capabilities
# ---------------------------------------------------------------------------

_CAPS: dict[str, Any] | None = None


def capabilities() -> dict[str, Any]:
    global _CAPS
    if _CAPS is not None:
        return _CAPS
    import importlib.util

    caps: dict[str, Any] = {
        name: bool(importlib.util.find_spec(name))
        for name in ("torch", "transformers", "datasets", "peft", "accelerate")
    }
    caps["cuda"] = False
    caps["gpu_count"] = 0
    if caps["torch"]:
        try:
            import torch

            caps["cuda"] = bool(torch.cuda.is_available())
            caps["gpu_count"] = int(torch.cuda.device_count())
        except Exception:
            pass
    caps["live_ready"] = all(
        caps[name] for name in ("torch", "transformers", "datasets", "peft")
    )
    _CAPS = caps
    return caps


# ---------------------------------------------------------------------------
# request models
# ---------------------------------------------------------------------------


class Predictions(BaseModel):
    pass1: str
    passk: str
    entropy: str
    retention: float = Field(ge=0, le=100)


class ModeRequest(BaseModel):
    mode: str


class InferRequest(BaseModel):
    prompt: str
    reference: str | None = None
    models: list[str] = ["base"]
    k: int = 2
    temperature: float = 0.8


# ---------------------------------------------------------------------------
# sample helpers
# ---------------------------------------------------------------------------


def summarize_into_state(key: str, rows: list[dict[str, Any]], k: int) -> dict[str, Any]:
    summary = summarize_samples(rows, k=k)
    with store.lock:
        store.state.setdefault("metrics", {})[key] = summary
    return summary


def _live_run(cmd: list[str]) -> None:
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"
    proc = subprocess.Popen(
        cmd,
        cwd=str(LAB_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
        env=env,
    )
    assert proc.stdout is not None
    for line in proc.stdout:
        store.log("job", line.rstrip())
    code = proc.wait()
    if code != 0:
        raise RuntimeError(f"command failed with exit code {code}: {' '.join(cmd)}")


def _write_config_for_live() -> str:
    return str(store.live_config_path())


def _live_probe() -> None:
    cfg_path = _write_config_for_live()
    cfg = store.state["config"]
    base_model = cfg["model"]
    k = int(cfg.get("k", 8))
    live = store.live_dir()
    probe_path = live / "probe_base.jsonl"
    store.log("job", "[probe] prepare GSM8K subset ...")
    _live_run([sys.executable, "-m", "src.prepare_data", "--config", cfg_path])
    store.log("job", "[probe] generate K samples on probe split ...")
    _live_run(
        [
            sys.executable,
            "-m",
            "src.generate",
            "--config",
            cfg_path,
            "--split",
            "probe",
            "--model-path",
            str(base_model),
            "--base-model",
            str(base_model),
            "--output",
            str(probe_path),
            "--k",
            str(k),
        ]
    )
    rows = read_jsonl(probe_path)
    summary = summarize_into_state("probe", rows, k)
    store.update_files({"probe_base": str(probe_path)})
    with store.lock:
        store.state["data"]["probe_prompts"] = summary.get("prompts", 0)
        store.save()


def _live_round_dir(round_no: int | None = None) -> Path:
    r = round_no or int(store.state.get("round", 1))
    path = store.live_dir() / f"round-{r}"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _live_before_model(round_no: int | None = None) -> str:
    r = round_no or int(store.state.get("round", 1))
    base = store.state["config"]["model"]
    if r == 1:
        return str(base)
    key = f"r{r - 1}"
    path = store.state.get("checkpoints", {}).get(key)
    if not path:
        raise RuntimeError(f"missing checkpoint for previous round ({key})")
    return str(path)


def _live_generate() -> None:
    cfg_path = _write_config_for_live()
    cfg = store.state["config"]
    base_model = cfg["model"]
    round_no = int(store.state.get("round", 1))
    k = int(cfg.get("k", 8))
    model_path = _live_before_model(round_no)
    path = _live_round_dir(round_no) / "train_base.jsonl"
    store.log("job", f"[R{round_no} generate] sampling model={model_path} on train split ...")
    _live_run(
        [
            sys.executable,
            "-m",
            "src.generate",
            "--config",
            cfg_path,
            "--split",
            "train",
            "--model-path",
            str(model_path),
            "--base-model",
            str(base_model),
            "--output",
            str(path),
            "--k",
            str(k),
        ]
    )
    rows = read_jsonl(path)
    summary = summarize_into_state("train_base_live", rows, k)
    store.update_files({"train_base": str(path)})
    with store.lock:
        store.state["data"]["train_prompts"] = summary.get("prompts", 0)
        store.save()


def _live_verify() -> None:
    cfg = store.state["config"]
    round_no = int(store.state.get("round", 1))
    k = int(cfg.get("k", 8))
    path = _live_round_dir(round_no) / "train_base.jsonl"
    rows = read_jsonl(path)
    if not rows:
        raise RuntimeError("no generated samples; run generate first")
    accepted = accept(rows)
    if not accepted:
        raise RuntimeError(
            "no correct samples were accepted; the base model may be too weak or the answer parser is failing"
        )
    random_rows: list[dict[str, Any]] = []
    if round_no == 1 and cfg.get("include_random_control", True):
        random_rows = random_control(rows, len(accepted), int(cfg.get("seed", 42)))
    accepted_path = _live_round_dir(round_no) / "train_accepted.jsonl"
    write_jsonl(accepted_path, accepted)
    files = {"train_accepted": str(accepted_path)}
    if random_rows:
        random_path = _live_round_dir(round_no) / "train_random.jsonl"
        write_jsonl(random_path, random_rows)
        files["train_random"] = str(random_path)
    base_summary = summarize_samples(rows, k=k)
    accepted_summary = summarize_samples(accepted, k=k)
    random_summary = summarize_samples(random_rows, k=k) if random_rows else None
    with store.lock:
        store.state["metrics"]["train_data"] = {
            "base": base_summary,
            "accepted": accepted_summary,
            "random": random_summary,
        }
        update = {
            "train_prompts": base_summary.get("prompts", 0),
            "samples": base_summary.get("samples", 0),
            "retention": base_summary.get("retention"),
            "yield": base_summary.get("yield"),
            "accepted": len(accepted),
        }
        if random_rows:
            update["random_accepted"] = len(random_rows)
        store.state["data"].update(update)
        store.save()
    store.update_files(files)
    store.log(
        "job",
        f"[R{round_no} verify] retained {len(accepted)} correct samples; "
        f"retention={fmt_metric(base_summary.get('retention'))} "
        f"yield={fmt_metric(base_summary.get('yield'))}",
    )


def _live_train() -> None:
    cfg_path = _write_config_for_live()
    cfg = store.state["config"]
    round_no = int(store.state.get("round", 1))
    round_dir = _live_round_dir(round_no)
    accepted_path = round_dir / "train_accepted.jsonl"
    base_model = cfg["model"]
    filtered_dir = round_dir / "model-filtered"
    cmd = [
        sys.executable,
        "-m",
        "src.train",
        "--config",
        cfg_path,
        "--samples",
        str(accepted_path),
        "--model",
        str(base_model),
        "--output",
        str(filtered_dir),
    ]
    if round_no > 1:
        cmd += ["--resume-adapter", _live_before_model(round_no)]
    store.log("job", f"[R{round_no} train] filtered SFT ...")
    _live_run(cmd)
    loss = store.read_loss(filtered_dir / "train_log.jsonl")
    with store.lock:
        store.state["loss"] = loss
        store.state["checkpoints"][f"r{round_no}"] = str(filtered_dir)
        store.save()
    if round_no == 1 and cfg.get("include_random_control", True):
        random_path = round_dir / "train_random.jsonl"
        random_dir = round_dir / "model-random"
        if random_path.exists():
            store.log("job", "[R1 train] random-filter control ...")
            _live_run(
                [
                    sys.executable,
                    "-m",
                    "src.train",
                    "--config",
                    cfg_path,
                    "--samples",
                    str(random_path),
                    "--model",
                    str(base_model),
                    "--output",
                    str(random_dir),
                ]
            )
            control_loss = store.read_loss(random_dir / "train_log.jsonl")
            with store.lock:
                store.state["loss_control"] = control_loss
                store.state["checkpoints"]["random"] = str(random_dir)
                store.save()
    with store.lock:
        store.state["trained"] = True
        store.save()


def _live_evaluate() -> None:
    cfg_path = _write_config_for_live()
    cfg = store.state["config"]
    round_no = int(store.state.get("round", 1))
    k = int(cfg.get("k", 8))
    live = store.live_dir()
    base_model = cfg["model"]
    filtered_dir = store.state.get("checkpoints", {}).get(f"r{round_no}")
    if not filtered_dir:
        raise RuntimeError("no filtered checkpoint; run train first")
    base_summary = store.state.get("base", {}).get("test")
    base_path = store.state.get("base", {}).get("file")
    if round_no == 1 or not base_summary or not base_path:
        base_path = live / "test_base.jsonl"
        store.log("job", "[R1 evaluate] base model on test split ...")
        _live_run(
            [
                sys.executable,
                "-m",
                "src.generate",
                "--config",
                cfg_path,
                "--split",
                "test",
                "--model-path",
                str(base_model),
                "--base-model",
                str(base_model),
                "--output",
                str(base_path),
                "--k",
                str(k),
            ]
        )
        base_summary = summarize_samples(read_jsonl(base_path), k=k)
        with store.lock:
            store.state["base"] = {"test": base_summary, "file": str(base_path)}
            store.save()
    base_rows = read_jsonl(base_path)
    filtered_path = _live_round_dir(round_no) / "test_filtered.jsonl"
    store.log("job", f"[R{round_no} evaluate] round model on test split ...")
    _live_run(
        [
            sys.executable,
            "-m",
            "src.generate",
            "--config",
            cfg_path,
            "--split",
            "test",
            "--model-path",
            str(filtered_dir),
            "--base-model",
            str(base_model),
            "--output",
            str(filtered_path),
            "--k",
            str(k),
        ]
    )
    files = {"test_base": str(base_path), "test_filtered": str(filtered_path)}
    metrics: dict[str, Any] = {
        "base": base_summary,
        "filtered": summarize_samples(read_jsonl(filtered_path), k=k),
    }
    if round_no == 1:
        random_dir = store.state.get("checkpoints", {}).get("random")
        if random_dir:
            random_path = live / "test_random.jsonl"
            store.log("job", "[R1 evaluate] random-filter control on test split ...")
            _live_run(
                [
                    sys.executable,
                    "-m",
                    "src.generate",
                    "--config",
                    cfg_path,
                    "--split",
                    "test",
                    "--model-path",
                    str(random_dir),
                    "--base-model",
                    str(base_model),
                    "--output",
                    str(random_path),
                    "--k",
                    str(k),
                ]
            )
            files["test_random"] = str(random_path)
            metrics["random"] = summarize_samples(read_jsonl(random_path), k=k)
    metrics["hard_frontier"] = compute_hard_frontier(
        base_rows,
        read_jsonl(filtered_path),
        k=k,
    )
    store.update_files(files)
    with store.lock:
        store.state["metrics"]["test"] = metrics
        store.state["data"]["test_prompts"] = len({r["prompt_id"] for r in base_rows})
        store.save()
    _record_round(
        round_no=round_no,
        metrics=metrics,
        hard=metrics["hard_frontier"],
        data=json.loads(json.dumps(store.state.get("data", {}), ensure_ascii=False)),
        files=files,
        loss=json.loads(json.dumps(store.state.get("loss", []), ensure_ascii=False)),
        loss_control=json.loads(
            json.dumps(store.state.get("loss_control", []), ensure_ascii=False)
        ),
        checkpoint=str(filtered_dir),
    )


def _live_infer(request: InferRequest) -> dict[str, Any]:
    cfg_path = _write_config_for_live()
    cfg = store.state["config"]
    base_model = cfg["model"]
    live = store.live_dir()
    results = []
    for raw_model_name in request.models:
        model_name = raw_model_name
        if model_name == "filtered":
            model_name = f"r{int(store.state.get('round', 1))}"
        if model_name == "base":
            model_path = base_model
        elif model_name == "random":
            model_path = store.state.get("checkpoints", {}).get("random")
            if not model_path:
                raise HTTPException(
                    status_code=400,
                    detail="model random is not trained yet",
                )
        else:
            model_path = store.state.get("checkpoints", {}).get(model_name)
            if not model_path:
                raise HTTPException(
                    status_code=400,
                    detail=f"model {model_name} is not trained yet",
                )
        out_path = live / f"infer-{model_name}-{uuid.uuid4().hex[:8]}.json"
        cmd = [
            sys.executable,
            "-m",
            "src.infer",
            "--config",
            cfg_path,
            "--prompt",
            request.prompt,
            "--model-path",
            str(model_path),
            "--base-model",
            str(base_model),
            "--output",
            str(out_path),
            "--k",
            str(max(1, request.k)),
            "--temperature",
            str(request.temperature),
        ]
        if request.reference is not None:
            cmd += ["--reference", request.reference]
        proc = subprocess.run(
            cmd,
            cwd=str(LAB_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            timeout=1800,
        )
        if proc.returncode != 0:
            raise HTTPException(
                status_code=500,
                detail=f"inference failed: {proc.stdout[-1500:]}",
            )
        payload = load_json(out_path, {})
        results.append(
            {
                "model": model_name,
                "model_path": str(model_path),
                "samples": payload.get("samples", []),
                "seconds": payload.get("seconds"),
            }
        )
    return {
        "prompt": request.prompt,
        "reference": request.reference,
        "results": results,
        "demo": False,
    }


# ---------------------------------------------------------------------------
# demo steps
# ---------------------------------------------------------------------------


def _demo_k() -> int:
    return int(store.state["config"].get("k", 8))


def _demo_probe() -> None:
    live = False
    path = RUN_DIR / "demo" / "probe_base.jsonl"
    run_dir = RUN_DIR / "demo"
    run_dir.mkdir(parents=True, exist_ok=True)
    rows = demo.build_samples("probe", "base", _demo_k())
    write_jsonl(path, rows)
    summary = summarize_into_state("probe", rows, _demo_k())
    store.update_files({"probe_base": str(path)})
    with store.lock:
        store.state["data"]["probe_prompts"] = summary.get("prompts", 0)
        store.save()
    store.log(
        "job",
        f"[demo probe] {summary.get('prompts')} prompts, "
        f"pass@1={fmt_metric(summary.get('pass@1'))} "
        f"retention={fmt_metric(summary.get('retention'))}",
    )
    time.sleep(0.25)


def _round_no() -> int:
    return int(store.state.get("round", 1))


def _demo_before_variant(round_no: int | None = None) -> str:
    r = round_no or _round_no()
    return "base" if r == 1 else f"r{r - 1}"


def _demo_after_variant(round_no: int | None = None) -> str:
    r = round_no or _round_no()
    return f"r{r}"


def _demo_round_dir(round_no: int | None = None) -> Path:
    r = round_no or _round_no()
    path = RUN_DIR / "demo" / f"round-{r}"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _record_round(
    *,
    round_no: int,
    metrics: dict[str, Any],
    hard: dict[str, Any],
    data: dict[str, Any],
    files: dict[str, str],
    loss: list[dict[str, Any]],
    loss_control: list[dict[str, Any]],
    checkpoint: str,
) -> None:
    with store.lock:
        rounds = [
            item
            for item in store.state.get("rounds", [])
            if int(item.get("round", 0)) != round_no
        ]
        rounds.append(
            {
                "round": round_no,
                "model_before": "base" if round_no == 1 else f"r{round_no - 1}",
                "checkpoint": checkpoint,
                "metrics": json.loads(json.dumps(metrics, ensure_ascii=False)),
                "hard_frontier": json.loads(json.dumps(hard, ensure_ascii=False)),
                "data": json.loads(json.dumps(data, ensure_ascii=False)),
                "files": dict(files),
                "loss": json.loads(json.dumps(loss, ensure_ascii=False)),
                "loss_control": json.loads(json.dumps(loss_control, ensure_ascii=False)),
            }
        )
        rounds.sort(key=lambda item: int(item.get("round", 0)))
        store.state["rounds"] = rounds
        store.save()


def _demo_generate() -> None:
    round_no = _round_no()
    variant = _demo_before_variant(round_no)
    path = _demo_round_dir(round_no) / "train_base.jsonl"
    rows = demo.build_samples("train", variant, _demo_k())
    write_jsonl(path, rows)
    summary = summarize_samples(rows, k=_demo_k())
    store.update_files({"train_base": str(path)})
    with store.lock:
        store.state["data"]["train_prompts"] = summary.get("prompts", 0)
        store.state["metrics"]["train_base_demo"] = summary
        store.save()
    store.log(
        "job",
        f"[demo R{round_no} generate] sampling model={variant}; "
        f"{summary.get('samples')} samples, "
        f"retention={fmt_metric(summary.get('retention'))} "
        f"yield={fmt_metric(summary.get('yield'))}",
    )
    time.sleep(0.35)


def _demo_verify() -> None:
    round_no = _round_no()
    path = _demo_round_dir(round_no) / "train_base.jsonl"
    rows = read_jsonl(path)
    accepted = accept(rows)
    random_rows: list[dict[str, Any]] = []
    if round_no == 1 and store.state["config"].get("include_random_control", True):
        random_rows = random_control(
            rows,
            len(accepted),
            int(store.state["config"].get("seed", 42)),
        )
    accepted_path = _demo_round_dir(round_no) / "train_accepted.jsonl"
    write_jsonl(accepted_path, accepted)
    files = {"train_accepted": str(accepted_path)}
    if random_rows:
        random_path = _demo_round_dir(round_no) / "train_random.jsonl"
        write_jsonl(random_path, random_rows)
        files["train_random"] = str(random_path)
    base_summary = summarize_samples(rows, k=_demo_k())
    accepted_summary = summarize_samples(accepted, k=_demo_k())
    random_summary = summarize_samples(random_rows, k=_demo_k()) if random_rows else None
    with store.lock:
        store.state["metrics"]["train_data"] = {
            "base": base_summary,
            "accepted": accepted_summary,
            "random": random_summary,
        }
        update = {
            "train_prompts": base_summary.get("prompts", 0),
            "samples": base_summary.get("samples", 0),
            "retention": base_summary.get("retention"),
            "yield": base_summary.get("yield"),
            "accepted": len(accepted),
        }
        if random_rows:
            update["random_accepted"] = len(random_rows)
        store.state["data"].update(update)
        store.save()
    store.update_files(files)
    store.log(
        "job",
        f"[demo R{round_no} verify] retained {len(accepted)} samples; "
        f"retention={fmt_metric(base_summary.get('retention'))} "
        f"yield={fmt_metric(base_summary.get('yield'))}",
    )
    time.sleep(0.3)


def _demo_train() -> None:
    cfg = store.state["config"]
    round_no = _round_no()
    steps = 30
    start_loss = max(0.6, 2.35 - 0.25 * (round_no - 1))
    end_loss = max(0.65, 1.18 - 0.20 * (round_no - 1))
    loss = []
    for i in range(steps):
        value = start_loss + (end_loss - start_loss) * (i / (steps - 1))
        value += 0.015 * ((i * 7) % 5 - 2)
        loss.append({"step": i + 1, "loss": round(value, 4), "epoch": 1.0})
    control = []
    if round_no == 1 and cfg.get("include_random_control", True):
        for i in range(steps):
            value = 2.35 + (1.25 - 2.35) * (i / (steps - 1))
            value += 0.02 * ((i * 5) % 4 - 1.5)
            control.append({"step": i + 1, "loss": round(value, 4), "epoch": 1.0})
    with store.lock:
        store.state["loss"] = loss
        store.state["loss_control"] = control
        store.state["trained"] = True
        store.state["checkpoints"][f"r{round_no}"] = f"demo://r{round_no}"
        if round_no == 1 and cfg.get("include_random_control", True):
            store.state["checkpoints"]["random"] = "demo://random"
        store.state["metrics"]["train"] = {
            "samples": store.state["data"].get("accepted"),
            "steps": steps,
            "final_loss": loss[-1]["loss"],
            "note": "demo mode: simulated loss",
        }
        store.save()
    store.log(
        "job",
        f"[demo R{round_no} train] simulated {steps} steps, final loss {loss[-1]['loss']}",
    )
    time.sleep(0.4)


def _demo_evaluate() -> None:
    k = _demo_k()
    round_no = _round_no()
    run_dir = RUN_DIR / "demo"
    run_dir.mkdir(parents=True, exist_ok=True)
    if round_no == 1 or not store.state.get("base", {}).get("test"):
        base_rows = demo.build_samples("test", "base", k)
        base_summary = summarize_samples(base_rows, k=k)
        base_path = run_dir / "test_base.jsonl"
        write_jsonl(base_path, base_rows)
        with store.lock:
            store.state["base"] = {"test": base_summary, "file": str(base_path)}
    else:
        base_summary = store.state["base"]["test"]
        base_path = Path(store.state["base"]["file"])
        base_rows = read_jsonl(base_path)

    after_variant = _demo_after_variant(round_no)
    filtered_rows = demo.build_samples("test", after_variant, k)
    filtered_path = _demo_round_dir(round_no) / "test_filtered.jsonl"
    write_jsonl(filtered_path, filtered_rows)
    filtered_summary = summarize_samples(filtered_rows, k=k)

    random_rows: list[dict[str, Any]] = []
    random_summary = None
    files = {"test_base": str(base_path), "test_filtered": str(filtered_path)}
    if round_no == 1 and store.state["config"].get("include_random_control", True):
        random_rows = demo.build_samples("test", "random", k)
        random_path = _demo_round_dir(round_no) / "test_random.jsonl"
        write_jsonl(random_path, random_rows)
        random_summary = summarize_samples(random_rows, k=k)
        files["test_random"] = str(random_path)

    metrics = {
        "base": base_summary,
        "filtered": filtered_summary,
        "random": random_summary,
        "hard_frontier": compute_hard_frontier(base_rows, filtered_rows, k=k),
    }
    store.update_files(files)
    with store.lock:
        store.state["metrics"]["test"] = metrics
        store.state["data"]["test_prompts"] = len({r["prompt_id"] for r in base_rows})
        store.save()
    _record_round(
        round_no=round_no,
        metrics=metrics,
        hard=metrics["hard_frontier"],
        data=json.loads(json.dumps(store.state.get("data", {}), ensure_ascii=False)),
        files=files,
        loss=json.loads(json.dumps(store.state.get("loss", []), ensure_ascii=False)),
        loss_control=json.loads(
            json.dumps(store.state.get("loss_control", []), ensure_ascii=False)
        ),
        checkpoint=f"r{round_no}",
    )
    store.log(
        "job",
        f"[demo R{round_no} evaluate] pass@1 base={fmt_metric(metrics['base'].get('pass@1'))} "
        f"filtered={fmt_metric(metrics['filtered'].get('pass@1'))}; "
        f"hard-frontier={metrics['hard_frontier']}",
    )
    time.sleep(0.35)


def _demo_infer(request: InferRequest) -> dict[str, Any]:
    k = max(1, int(request.k))
    prompt = request.prompt.strip()
    found = None
    split = None
    for candidate_split, pool in (
        ("test", demo.DEMO_TEST_PROMPTS),
        ("train", demo.DEMO_TRAIN_PROMPTS),
    ):
        for item in pool:
            if item["question"] == prompt:
                found = item
                split = candidate_split
                break
        if found:
            break
    if found is None:
        return {
            "prompt": request.prompt,
            "reference": request.reference,
            "results": [],
            "demo": True,
            "note": "演示模式只包含预置题目；切到真实模式后可输入任意题目。",
        }
    results = []
    for model_name in request.models:
        if model_name == "filtered":
            model_name = f"r{_round_no()}"
        if model_name == "base":
            variant = "base"
        elif model_name == "random":
            if not store.state.get("checkpoints", {}).get("random"):
                raise HTTPException(status_code=400, detail="random control is not trained yet")
            variant = "random"
        elif model_name.startswith("r") and model_name[1:].isdigit():
            if not store.state.get("checkpoints", {}).get(model_name):
                raise HTTPException(status_code=400, detail=f"model {model_name} is not trained yet")
            variant = model_name
        else:
            continue
        rows = [
            row
            for row in demo.build_samples(split, variant, k)
            if row["prompt_id"] == found["id"]
        ]
        samples = [
            {
                "response": row["response"],
                "predicted": row["predicted"],
                "correct": row["correct"],
                "response_len": row["response_len"],
                "entropy": row.get("entropy"),
            }
            for row in rows[:k]
        ]
        results.append(
            {
                "model": model_name,
                "model_path": "demo://" + model_name,
                "samples": samples,
                "seconds": 0,
            }
        )
    return {
        "prompt": prompt,
        "reference": found["reference"],
        "results": results,
        "demo": True,
    }


# ---------------------------------------------------------------------------
# endpoints
# ---------------------------------------------------------------------------


@app.get("/")
def index():
    return FileResponse(str(WEB_DIR / "index.html"))


@app.get("/workbench")
def workbench():
    return FileResponse(str(WEB_DIR / "workbench.html"))


@app.get("/api/code")
def api_code():
    files = []
    for code_id, step, rel, note in CODE_FILES:
        path = LAB_DIR / rel
        if not path.exists():
            continue
        files.append({
            "id": code_id,
            "step": step,
            "path": rel,
            "file": path.name,
            "note": note,
            "content": path.read_text(encoding="utf-8"),
        })
    return {"files": files}


@app.get("/api/state")
def api_state():
    return store.snapshot()


@app.post("/api/config")
def api_config(patch: dict[str, Any]):
    try:
        changed = store.update_config(patch)
    except HTTPException:
        raise
    return {"changed": changed, "state": store.snapshot()}


@app.post("/api/mode")
def api_mode(request: ModeRequest):
    store.set_mode(request.mode)
    return store.snapshot()


@app.post("/api/predictions")
def api_predictions(request: Predictions):
    if request.pass1 not in {"up", "flat", "down"}:
        raise HTTPException(status_code=400, detail="pass1 must be up/flat/down")
    if request.passk not in {"up", "flat", "down"}:
        raise HTTPException(status_code=400, detail="passk must be up/flat/down")
    if request.entropy not in {"up", "flat", "down"}:
        raise HTTPException(status_code=400, detail="entropy must be up/flat/down")
    store.set_predictions(request.model_dump())
    return {"ok": True, "state": store.snapshot()}


@app.post("/api/reset")
def api_reset():
    store.reset(keep_predictions=False)
    return store.snapshot()


@app.post("/api/next-round")
def api_next_round():
    store.next_round()
    return store.snapshot()


def _check_dependencies(step: str) -> None:
    with store.lock:
        steps = store.state.get("steps", {})
        if steps.get(step, {}).get("status") == "running":
            raise HTTPException(status_code=409, detail="step is already running")
        if steps.get(step, {}).get("status") == "done":
            raise HTTPException(
                status_code=409,
                detail="step already done; reset the experiment to rerun it",
            )
        order = STEPS
        index = order.index(step)
        for previous in order[:index]:
            if steps.get(previous, {}).get("status") != "done":
                raise HTTPException(
                    status_code=400,
                    detail=f"先完成 {STEP_LABELS[previous]} 再跑 {STEP_LABELS[step]}。",
                )


@app.post("/api/step/{step}")
def api_step(step: str):
    if step not in STEPS:
        raise HTTPException(status_code=404, detail="unknown step")
    _check_dependencies(step)
    with store.lock:
        store.require_idle()
        mode = store.state.get("mode", "demo")
    if mode == "demo":
        fn = {
            "probe": _demo_probe,
            "generate": _demo_generate,
            "verify": _demo_verify,
            "train": _demo_train,
            "evaluate": _demo_evaluate,
        }[step]
    else:
        caps = capabilities()
        if not caps.get("live_ready"):
            missing = [
                name
                for name in ("torch", "transformers", "datasets", "peft")
                if not caps.get(name)
            ]
            raise HTTPException(
                status_code=400,
                detail="真实训练缺少依赖："
                + ", ".join(missing)
                + "。请先安装 requirements-train.txt。",
            )
        fn = {
            "probe": _live_probe,
            "generate": _live_generate,
            "verify": _live_verify,
            "train": _live_train,
            "evaluate": _live_evaluate,
        }[step]
    return store.start_job(step, fn)


@app.get("/api/prompts")
def api_prompts():
    mode = store.state.get("mode", "demo")
    if mode == "demo":
        return {"source": "demo", "prompts": demo.prompts_payload()}
    for split in ("test", "probe", "train"):
        path = DATA_DIR / f"{split}.jsonl"
        rows = read_jsonl(path)
        if rows:
            return {
                "source": "live",
                "prompts": [
                    {
                        "id": row.get("id"),
                        "split": split,
                        "question": row.get("question"),
                        "reference": row.get("reference"),
                    }
                    for row in rows[:200]
                ],
            }
    return {"source": "demo", "prompts": demo.prompts_payload()}


@app.get("/api/samples")
def api_samples(
    key: str = Query(..., description="file key, e.g. train_base"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    filter: str = Query("all", pattern="^(all|correct|wrong)$"),
):
    with store.lock:
        path = store.state.get("files", {}).get(key)
        if not path:
            return {"key": key, "rows": [], "total": 0, "page": page, "pages": 0}
        rows = read_jsonl(path)
    if filter == "correct":
        rows = [row for row in rows if row.get("correct")]
    elif filter == "wrong":
        rows = [row for row in rows if not row.get("correct")]
    total = len(rows)
    pages = max(1, (total + limit - 1) // limit)
    page = min(page, pages)
    start = (page - 1) * limit
    return {
        "key": key,
        "rows": rows[start : start + limit],
        "total": total,
        "page": page,
        "pages": pages,
        "filter": filter,
    }


@app.post("/api/infer")
def api_infer(request: InferRequest):
    store.require_idle()
    mode = store.state.get("mode", "demo")
    if mode == "demo":
        return _demo_infer(request)
    caps = capabilities()
    if not caps.get("live_ready"):
        raise HTTPException(
            status_code=400,
            detail="真实推理缺少依赖：请安装 requirements-train.txt。",
        )
    return _live_infer(request)


@app.get("/api/report")
def api_report():
    with store.lock:
        state = json.loads(json.dumps(store.state, ensure_ascii=False))
    lines = [
        "# T1 过滤式 SFT 实验报告",
        "",
        f"- 运行：{state.get('run_id')}",
        f"- 模式：{state.get('mode')}",
        f"- 时间：{now()}",
        "",
        "## 配置",
        "",
        "```json",
        json.dumps(state.get("config", {}), ensure_ascii=False, indent=2),
        "```",
        "",
        "## 轮次对比",
        "",
    ]
    k = int(state.get("config", {}).get("k", 8))
    lines += [
        f"| 轮次 | 采样样本 | 保留样本 | retention | yield | pass@1 | pass@{k} | 熵 | final loss |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for item in state.get("rounds", []):
        metrics = item.get("metrics", {})
        test = metrics.get("filtered", {})
        data = item.get("data", {})
        loss = item.get("loss") or []
        final_loss = loss[-1].get("loss") if loss else None
        lines.append(
            "| R{round} | {samples} | {accepted} | {retention} | {yield_rate} | {p1} | {pk} | {entropy} | {loss} |".format(
                round=item.get("round"),
                samples=data.get("samples"),
                accepted=data.get("accepted"),
                retention=fmt_metric(data.get("retention")),
                yield_rate=fmt_metric(data.get("yield")),
                p1=fmt_metric(test.get("pass@1")),
                pk=fmt_metric(test.get(f"pass@{k}")),
                entropy=fmt_metric(test.get("entropy")),
                loss=fmt_metric(final_loss),
            )
        )
    lines += [
        "",
        "## 当前轮数据",
        "",
        json.dumps(state.get("data", {}), ensure_ascii=False, indent=2),
        "",
        "## 当前轮测试指标",
        "",
        json.dumps(state.get("metrics", {}).get("test"), ensure_ascii=False, indent=2),
        "",
        "## 当前轮训练损失",
        "",
        json.dumps(state.get("loss", [])[-5:], ensure_ascii=False, indent=2),
        "",
        "> 本报告由 lab_server 自动生成；请补上三条判断、一个失败和一条边界。",
    ]
    return PlainTextResponse("\n".join(lines), media_type="text/markdown; charset=utf-8")


@app.get("/api/colab/state")
def api_colab_state():
    return get_colab_workbench().snapshot()


@app.post("/api/colab/connect")
def api_colab_connect():
    try:
        return get_colab_workbench().connect()
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.post("/api/colab/disconnect")
def api_colab_disconnect():
    try:
        return get_colab_workbench().disconnect()
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.post("/api/colab/config")
def api_colab_config(patch: dict[str, Any]):
    try:
        return get_colab_workbench().configure(patch)
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.post("/api/colab/run")
def api_colab_run():
    try:
        return get_colab_workbench().start_run()
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ColabError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/colab/stop")
def api_colab_stop():
    try:
        return get_colab_workbench().stop_run()
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ColabError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/api/colab/release")
def api_colab_release():
    try:
        return get_colab_workbench().release_runtime()
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except ColabError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


_COLAB_ARTIFACTS = {
    "report": ("report.md", "text/markdown; charset=utf-8"),
    "notebook": ("t1-filtered-sft.ipynb", "application/x-ipynb+json"),
    "state": ("state.json", "application/json"),
    "log": ("job.log", "text/plain; charset=utf-8"),
    "flow_log": ("flow.log", "text/plain; charset=utf-8"),
    "server_log": ("server.log", "text/plain; charset=utf-8"),
}


@app.get("/api/colab/artifact/{name}")
def api_colab_artifact(name: str):
    try:
        path = get_colab_workbench().artifact(name)
    except ColabWorkbenchConflict as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    filename, media_type = _COLAB_ARTIFACTS[name]
    return FileResponse(
        str(path),
        media_type=media_type,
        filename=filename,
    )


@app.get("/api/health")
def api_health():
    return {"ok": True, "mode": store.state.get("mode"), "capabilities": capabilities()}


def main() -> None:
    import argparse

    import uvicorn

    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    uvicorn.run(app, host=args.host, port=args.port, log_level="info")


if __name__ == "__main__":
    main()
