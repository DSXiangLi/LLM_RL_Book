"""Local orchestration for the Google Colab T1 workbench.

The local FastAPI server remains the browser-facing control plane. This module
starts a Colab runtime/session through the hosted MCP endpoint, uploads the lab
and configuration, launches a background training job, polls its status and
logs through the runtime file proxy, and downloads the final artifacts.
"""

from __future__ import annotations

import copy
import json
import os
import tarfile
import threading
import time
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Callable

from .colab_mcp import (
    ColabAuth,
    ColabError,
    ColabFileNotFound,
    ColabMCPClient,
    ColabRuntimeFiles,
    default_runtime_spec,
    select_reusable_runtime,
)
from .colab_notebook import notebook_json


LAB_DIR = Path(__file__).resolve().parents[1]
RUNS_DIR = LAB_DIR / "runs"
STATE_DIR = RUNS_DIR / "colab"
DEFAULT_CONFIG_PATH = LAB_DIR / "configs" / "colab-t4.json"
REMOTE_BASE = "/content/t1"
POLL_INTERVAL = float(os.environ.get("COLAB_POLL_INTERVAL", "4"))
STATUS_TIMEOUT = float(os.environ.get("COLAB_STATUS_TIMEOUT", "600"))
LOG_LIMIT = 800


class ColabWorkbenchConflict(ColabError):
    """An action conflicts with the current workbench state."""


def now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def _atomic_write(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    temp.replace(path)


def _load_config(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError(f"invalid config: {path}")
    return data


def _fresh_job() -> dict[str, Any]:
    return {
        "id": None,
        "status": "idle",
        "phase": None,
        "message": "",
        "error": None,
        "started_at": None,
        "finished_at": None,
        "remote_root": None,
        "launched": False,
        "remote_pid": None,
        "logs": [],
        "log_offsets": {},
        "artifacts": {},
        "result": None,
    }


def _fresh_state(config: dict[str, Any]) -> dict[str, Any]:
    return {
        "config": config,
        "auth": {"ok": False, "message": "正在检查 Google 凭据…"},
        "connection": {
            "status": "idle",
            "error": None,
            "runtime": None,
            "session": None,
            "owned": False,
            "updated_at": None,
        },
        "owned_runtimes": [],
        "job": _fresh_job(),
    }


def _merge_state(base: dict[str, Any], loaded: dict[str, Any]) -> dict[str, Any]:
    state = copy.deepcopy(base)
    if not isinstance(loaded, dict):
        return state
    for key in ("config", "auth", "connection", "job"):
        value = loaded.get(key)
        if isinstance(value, dict):
            if key == "job":
                job = copy.deepcopy(base["job"])
                job.update(value)
                state[key] = job
            elif key == "connection":
                connection = copy.deepcopy(base["connection"])
                connection.update(value)
                state[key] = connection
            else:
                merged = copy.deepcopy(base[key])
                merged.update(value)
                state[key] = merged
    owned = loaded.get("owned_runtimes")
    if isinstance(owned, list):
        state["owned_runtimes"] = [str(item) for item in owned if item]
    return state


def _summarize_state(payload: dict[str, Any]) -> dict[str, Any]:
    rounds = []
    for item in payload.get("rounds", []) or []:
        if not isinstance(item, dict):
            continue
        rounds.append(
            {
                "round": item.get("round"),
                "metrics": item.get("metrics", {}),
                "data": item.get("data", {}),
                "loss": item.get("loss", []),
                "loss_control": item.get("loss_control", []),
            }
        )
    return {
        "run_id": payload.get("run_id"),
        "mode": payload.get("mode"),
        "config": payload.get("config", {}),
        "base": payload.get("base", {}),
        "round": payload.get("round"),
        "max_rounds": payload.get("max_rounds"),
        "rounds": rounds,
    }


def build_lab_tar(lab_dir: Path, destination: Path) -> None:
    """Pack the T1 lab while excluding local run output and caches."""
    destination.parent.mkdir(parents=True, exist_ok=True)

    def selector(info: tarfile.TarInfo) -> tarfile.TarInfo | None:
        parts = Path(info.name).parts
        if "__pycache__" in parts or ".git" in parts or "runs" in parts:
            return None
        if info.name.endswith((".pyc", ".pyo", ".DS_Store")):
            return None
        return info

    with tarfile.open(destination, "w:gz") as archive:
        archive.add(str(lab_dir), arcname="lab", filter=selector)


def build_start_code(remote_root: str) -> str:
    """Python executed by MCP to unpack and detach the remote job."""
    return f"""
import json, os, pathlib, subprocess, sys, tarfile

root = pathlib.Path({remote_root!r})
root.mkdir(parents=True, exist_ok=True)
lab = root / "lab"
lab.mkdir(parents=True, exist_ok=True)
with tarfile.open(root / "lab.tar.gz") as archive:
    archive.extractall(root)

job_script = lab / "scripts" / "colab_job.py"
if not job_script.exists():
    raise RuntimeError("remote lab archive is missing scripts/colab_job.py")

log = open(root / "job.log", "ab", buffering=0)
env = os.environ.copy()
env["PYTHONUNBUFFERED"] = "1"
command = [
    sys.executable,
    str(job_script),
    "--root", str(root),
    "--lab", str(lab),
    "--config", str(root / "config.json"),
]
process = subprocess.Popen(
    command,
    cwd=str(lab),
    env=env,
    stdout=log,
    stderr=subprocess.STDOUT,
    start_new_session=True,
)
print(json.dumps({{"ok": True, "pid": process.pid, "root": str(root)}}))
""".strip()


def build_stop_code(remote_root: str) -> str:
    """Python executed by MCP to stop the remote job process group."""
    return f"""
import json, os, pathlib, signal, time

root = pathlib.Path({remote_root!r})
status_path = root / "status.json"
status = {{}}
try:
    status = json.loads(status_path.read_text(encoding="utf-8"))
except Exception:
    status = {{}}
pid = status.get("pid")
stopped = False
if pid:
    try:
        os.killpg(int(pid), signal.SIGTERM)
        stopped = True
    except ProcessLookupError:
        stopped = True
    except Exception as exc:
        print(json.dumps({{"stopped": False, "pid": pid, "error": str(exc)}}))
        raise
time.sleep(1.0)
status.update({{
    "status": "stopped",
    "phase": "stopped",
    "message": "stopped by user",
}})
status_path.write_text(json.dumps(status, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps({{"stopped": stopped, "pid": pid}}))
""".strip()


class ColabWorkbench:
    def __init__(
        self,
        *,
        lab_dir: Path | None = None,
        state_dir: Path | None = None,
        config_path: Path | None = None,
        client_factory: Callable[[], Any] | None = None,
        files_factory: Callable[[Any, str, dict[str, Any]], Any] | None = None,
        auto_resume: bool = True,
    ) -> None:
        self.lab_dir = Path(lab_dir or LAB_DIR)
        self.state_dir = Path(state_dir or STATE_DIR)
        self.config_path = Path(config_path or DEFAULT_CONFIG_PATH)
        self.state_path = self.state_dir / "state.json"
        self._client_factory = client_factory or (lambda: ColabMCPClient())
        self._files_factory = files_factory or (
            lambda client, runtime, info: ColabRuntimeFiles(client, runtime, info)
        )
        self._lock = threading.RLock()
        self._thread: threading.Thread | None = None
        self._thread_kind: str | None = None
        self._cancel = threading.Event()
        self._client: Any = None
        self._files: Any = None
        self._state = self._load_state()
        self._refresh_auth_safely()
        if auto_resume:
            self._resume_if_needed()

    # -- persistence -----------------------------------------------------
    @property
    def state(self) -> dict[str, Any]:
        return self._state

    def _load_state(self) -> dict[str, Any]:
        config = _load_config(self.config_path)
        state = _fresh_state(config)
        if self.state_path.exists():
            try:
                loaded = json.loads(self.state_path.read_text(encoding="utf-8"))
                state = _merge_state(state, loaded)
            except Exception:
                state = _fresh_state(config)
        self.state_dir.mkdir(parents=True, exist_ok=True)
        return state

    def _persist(self) -> None:
        with self._lock:
            _atomic_write(self.state_path, self._state)

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            state = copy.deepcopy(self._state)
            state["worker"] = (
                self._thread_kind
                if self._thread is not None and self._thread.is_alive()
                else None
            )
        state["accelerator"] = self._accelerator()
        state["auth_setup"] = {
            "login": (
                "gcloud auth application-default login "
                "--scopes=openid,https://www.googleapis.com/auth/cloud-platform,"
                "https://www.googleapis.com/auth/userinfo.email,"
                "https://www.googleapis.com/auth/colaboratory"
            ),
            "quota": "gcloud auth application-default set-quota-project <PROJECT_ID>",
            "enable": "gcloud services enable colaboratory.googleapis.com --project <PROJECT_ID>",
        }
        return state

    # -- client / auth ---------------------------------------------------
    def _get_client(self) -> Any:
        with self._lock:
            if self._client is None:
                self._client = self._client_factory()
            return self._client

    def _auth_status(self) -> dict[str, Any]:
        try:
            return self._get_client().auth_status()
        except Exception as exc:  # noqa: BLE001 - show the failure in the UI
            return {"ok": False, "message": str(exc)}

    def _refresh_auth_safely(self) -> None:
        status = self._auth_status()
        with self._lock:
            self._state["auth"] = status
        self._persist()

    def _accelerator(self) -> str:
        return (os.environ.get("COLAB_ACCELERATOR") or "T4").strip().upper()

    def _files_for_current_runtime(self) -> Any:
        with self._lock:
            files = self._files
            runtime_name = (self._state["connection"].get("runtime") or {}).get("name")
        if files is not None and getattr(files, "runtime_name", None) == runtime_name:
            return files
        if not runtime_name:
            raise ColabWorkbenchConflict("尚未连接 Colab runtime。")
        with self._lock:
            if self._files is not None and getattr(self._files, "runtime_name", None) == runtime_name:
                return self._files
        runtime = self._get_client().get_runtime(runtime_name)
        info = runtime.get("connectionInfo") or runtime.get("connection_info")
        if not isinstance(info, dict):
            raise ColabError("runtime 返回里没有 connectionInfo")
        files = self._files_factory(self._get_client(), runtime_name, info)
        with self._lock:
            self._files = files
        return files

    # -- connection ------------------------------------------------------
    def connect(self) -> dict[str, Any]:
        with self._lock:
            if self._job_active():
                raise ColabWorkbenchConflict("训练作业运行中，先停止再重新连接。")
            if self._thread is not None and self._thread.is_alive():
                raise ColabWorkbenchConflict("已有连接或训练动作正在进行。")
            self._cancel.clear()
            self._state["connection"]["status"] = "connecting"
            self._state["connection"]["error"] = None
            self._state["connection"]["updated_at"] = now()
            self._thread_kind = "connect"
            self._persist()
            self._thread = threading.Thread(target=self._connect_worker, daemon=True)
            self._thread.start()
        return self.snapshot()

    def _connect_worker(self) -> None:
        try:
            self._connect_sync()
        except Exception as exc:  # noqa: BLE001 - surface via state
            with self._lock:
                self._state["connection"]["status"] = "error"
                self._state["connection"]["error"] = str(exc)
                self._state["connection"]["updated_at"] = now()
            self._persist()
        finally:
            with self._lock:
                self._thread_kind = None

    def _connect_sync(self) -> None:
        client = self._get_client()
        auth = client.auth_status()
        with self._lock:
            self._state["auth"] = auth
        self._persist()
        if not auth.get("ok"):
            raise ColabError(auth.get("message") or "Google Colab 认证不可用")

        accelerator = self._accelerator()
        specs = client.list_runtime_specs()
        runtimes = client.list_runtimes()
        runtime = select_reusable_runtime(runtimes, accelerator)
        owned = False
        target_spec = None
        if runtime is None:
            target_spec = default_runtime_spec(specs, accelerator)
            if not target_spec:
                raise ColabError(
                    f"当前账户没有可用的 {accelerator} runtime 规格。"
                    "请确认 Colab API 已启用、quota project 正确，且账户有可用额度。"
                )
            created = client.create_runtime(target_spec)
            if isinstance(created.get("response"), dict):
                created = created["response"]
            runtime = created
            owned = True
        if not isinstance(runtime, dict) or not runtime.get("name"):
            raise ColabError("create_runtime 未返回 runtime name")
        runtime_name = str(runtime["name"])
        if not (runtime.get("connectionInfo") or runtime.get("connection_info")):
            runtime = client.get_runtime(runtime_name)
        if not runtime.get("name"):
            runtime["name"] = runtime_name

        session_id = f"t1-{uuid.uuid4().hex[:8]}"
        session_payload = client.create_session(runtime_name, session_id=session_id)
        session_name = session_payload.get("name") or session_payload.get("session")
        if not session_name:
            raise ColabError("create_session 未返回 session name")
        session_name = str(session_name)

        spec = (
            runtime.get("runtimeSpec")
            or runtime.get("runtime_spec")
            or target_spec
            or {"accelerator": accelerator}
        )
        with self._lock:
            if owned and runtime_name not in self._state["owned_runtimes"]:
                self._state["owned_runtimes"].append(runtime_name)
            self._state["connection"] = {
                "status": "connected",
                "error": None,
                "runtime": {
                    "name": runtime_name,
                    "spec": spec,
                    "version": runtime.get("version"),
                },
                "session": session_name,
                "owned": runtime_name in self._state["owned_runtimes"],
                "updated_at": now(),
            }
            self._files = self._files_factory(
                client,
                runtime_name,
                runtime.get("connectionInfo") or runtime.get("connection_info"),
            )
        self._persist()

    def _ensure_connection_sync(self) -> None:
        with self._lock:
            connection = copy.deepcopy(self._state["connection"])
        if (
            connection.get("status") == "connected"
            and connection.get("runtime")
            and connection.get("session")
        ):
            return
        self._connect_sync()

    def disconnect(self) -> dict[str, Any]:
        with self._lock:
            if self._job_active():
                raise ColabWorkbenchConflict("训练作业运行中，先停止再断开。")
            if self._worker_active():
                raise ColabWorkbenchConflict("连接或训练动作还在进行，先等待完成。")
            session = self._state["connection"].get("session")
        if session:
            try:
                self._get_client().delete_session(str(session))
            except Exception as exc:  # noqa: BLE001 - the remote session may already be gone
                with self._lock:
                    self._state["connection"]["error"] = str(exc)
        with self._lock:
            self._state["connection"].update(
                {
                    "status": "idle",
                    "runtime": None,
                    "session": None,
                    "owned": False,
                    "error": None,
                    "updated_at": now(),
                }
            )
            self._files = None
        self._persist()
        return self.snapshot()

    def release_runtime(self) -> dict[str, Any]:
        with self._lock:
            if self._job_active():
                raise ColabWorkbenchConflict("训练作业运行中，先停止再释放。")
            if self._worker_active():
                raise ColabWorkbenchConflict("连接或训练动作还在进行，先等待完成。")
            runtime = (self._state["connection"].get("runtime") or {}).get("name")
            owned = runtime in self._state.get("owned_runtimes", []) if runtime else False
        if not runtime:
            raise ColabWorkbenchConflict("没有可释放的 runtime。")
        if not owned:
            raise ColabWorkbenchConflict(
                "这个 runtime 不是本次工作台创建的，不自动删除；请在 Colab 中自行释放。"
            )
        self._get_client().delete_runtime(runtime, allow_missing=True)
        with self._lock:
            self._state["owned_runtimes"] = [
                item for item in self._state.get("owned_runtimes", []) if item != runtime
            ]
            self._state["connection"].update(
                {
                    "status": "idle",
                    "runtime": None,
                    "session": None,
                    "owned": False,
                    "error": None,
                    "updated_at": now(),
                }
            )
            self._files = None
        self._persist()
        return self.snapshot()

    # -- configuration ---------------------------------------------------
    def configure(self, patch: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            if self._job_active():
                raise ColabWorkbenchConflict("训练作业运行中，先停止再改参数。")
            if self._worker_active():
                raise ColabWorkbenchConflict("连接或训练动作还在进行，先等待完成。")
            current = copy.deepcopy(self._state["config"])
            allowed = set(current)
            changed = False
            for key, value in patch.items():
                if key not in allowed:
                    continue
                if current.get(key) != value:
                    current[key] = value
                    changed = True
            if changed:
                self._state["config"] = current
                self._state["job"] = _fresh_job()
                self._persist()
            state = self.snapshot()
            state["changed"] = changed
            return state

    # -- job lifecycle ---------------------------------------------------
    def _job_active(self) -> bool:
        return self._state.get("job", {}).get("status") in {"preparing", "running"}

    def _worker_active(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    def start_run(self) -> dict[str, Any]:
        with self._lock:
            if self._job_active():
                raise ColabWorkbenchConflict("已有训练作业在进行。")
            if self._thread is not None and self._thread.is_alive():
                raise ColabWorkbenchConflict("连接动作还在进行，等待完成后再开始训练。")
            self._cancel.clear()
            run_id = datetime.now().strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
            remote_root = f"{REMOTE_BASE}/{run_id}"
            job = _fresh_job()
            job.update(
                {
                    "id": run_id,
                    "status": "preparing",
                    "phase": "ensure_connection",
                    "message": "preparing remote run",
                    "started_at": now(),
                    "remote_root": remote_root,
                }
            )
            self._state["job"] = job
            self._thread_kind = "run"
            self._persist()
            self._thread = threading.Thread(target=self._run_worker, daemon=True)
            self._thread.start()
        return self.snapshot()

    def _update_job(self, **fields: Any) -> None:
        with self._lock:
            self._state["job"].update(fields)
        self._persist()

    def _append_logs(self, lines: list[str]) -> None:
        if not lines:
            return
        with self._lock:
            logs = self._state["job"].setdefault("logs", [])
            logs.extend(lines)
            if len(logs) > LOG_LIMIT:
                self._state["job"]["logs"] = logs[-LOG_LIMIT:]
        self._persist()

    def _run_worker(self) -> None:
        try:
            self._ensure_connection_sync()
            if self._cancel.is_set():
                self._finish_job("stopped", "stopped before upload")
                return
            self._prepare_and_launch()
            if self._cancel.is_set():
                self._stop_remote_if_launched()
                self._finish_job("stopped", "stopped before remote job start")
                return
            self._monitor_job()
        except Exception as exc:  # noqa: BLE001 - surface via state
            self._finish_job("error", error=str(exc))
        finally:
            with self._lock:
                self._thread_kind = None

    def _prepare_and_launch(self) -> None:
        with self._lock:
            job = copy.deepcopy(self._state["job"])
            config = copy.deepcopy(self._state["config"])
        run_id = job["id"]
        remote_root = job["remote_root"]
        assert run_id and remote_root
        local_dir = self.state_dir / run_id
        local_dir.mkdir(parents=True, exist_ok=True)
        (local_dir / "config.json").write_text(
            json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        (local_dir / "notebook.ipynb").write_text(
            notebook_json(config, remote_root), encoding="utf-8"
        )

        self._update_job(phase="upload", message="packing and uploading lab code")
        tar_path = local_dir / "lab.tar.gz"
        build_lab_tar(self.lab_dir, tar_path)
        files = self._files_for_current_runtime()
        files.ensure_dir(remote_root)
        files.upload_text(f"{remote_root}/config.json", json.dumps(config, ensure_ascii=False, indent=2))
        files.upload(f"{remote_root}/lab.tar.gz", tar_path.read_bytes())
        files.upload(f"{remote_root}/notebook.ipynb", (local_dir / "notebook.ipynb").read_bytes())

        if self._cancel.is_set():
            return
        self._update_job(phase="launch", message="starting remote job")
        with self._lock:
            session = self._state["connection"]["session"]
        result = self._get_client().execute_code(
            build_start_code(remote_root),
            session=str(session),
            timeout=90,
        )
        error = result.get("executionError")
        if error:
            raise ColabError(f"启动远端作业失败：{error}")
        stderr = str(result.get("stderr") or "").strip()
        if stderr:
            self._append_logs(stderr.splitlines())
        self._update_job(
            status="running",
            phase="starting",
            message="remote job launched",
            launched=True,
        )

    def _poll_logs(self, files: Any) -> None:
        with self._lock:
            offsets = dict(self._state["job"].get("log_offsets", {}))
            root = self._state["job"].get("remote_root")
        if not root:
            return
        # job.log contains job phases, pip output and a tee of the flow output.
        # Poll only that one; flow.log and server.log are retrieved for download.
        path = f"{root}/job.log"
        offset = int(offsets.get(path) or 0)
        try:
            data = files.download(path, offset=offset)
        except ColabFileNotFound:
            data = b""
        except Exception:
            data = b""
        if data:
            offsets[path] = offset + len(data)
            lines = data.decode("utf-8", errors="replace").splitlines()
            self._append_logs(lines)
        with self._lock:
            self._state["job"]["log_offsets"] = offsets
        self._persist()

    def _read_status(self, files: Any) -> dict[str, Any] | None:
        with self._lock:
            root = self._state["job"].get("remote_root")
        if not root:
            return None
        try:
            payload = json.loads(files.download_text(f"{root}/status.json"))
        except ColabFileNotFound:
            return None
        except Exception:
            return None
        return payload if isinstance(payload, dict) else None

    def _monitor_job(self) -> None:
        files = self._files_for_current_runtime()
        started = time.monotonic()
        while not self._cancel.is_set():
            status = self._read_status(files)
            self._poll_logs(files)
            if status:
                phase = str(status.get("phase") or "running")
                message = str(status.get("message") or phase)
                remote_status = str(status.get("status") or "running")
                self._update_job(
                    phase=phase,
                    message=message,
                    remote_pid=status.get("pid"),
                )
                if remote_status in {"done", "error", "stopped"}:
                    self._finish_from_remote(remote_status, status)
                    return
            elif time.monotonic() - started > STATUS_TIMEOUT:
                self._finish_job(
                    "error",
                    error="远端作业没有在预期时间内写入 status.json；请检查 job.log / server.log。",
                )
                return
            self._cancel.wait(POLL_INTERVAL)

    def _finish_from_remote(self, remote_status: str, payload: dict[str, Any]) -> None:
        self._update_job(phase="retrieve", message="downloading remote artifacts")
        try:
            self._download_artifacts()
        except Exception as exc:  # noqa: BLE001 - keep the remote state visible
            self._append_logs([f"[retrieve] {exc}"])
        if remote_status == "done":
            self._finish_job("done", message="远端训练完成，结果和日志已取回")
        elif remote_status == "stopped":
            self._finish_job("stopped", message="远端训练已停止")
        else:
            self._finish_job(
                "error",
                error=str(payload.get("error") or "remote job failed"),
            )

    def _download_artifacts(self) -> None:
        with self._lock:
            root = self._state["job"].get("remote_root")
            run_id = self._state["job"].get("id")
        if not root or not run_id:
            return
        files = self._files_for_current_runtime()
        local_dir = self.state_dir / run_id
        local_dir.mkdir(parents=True, exist_ok=True)
        mapping = {
            "state": ("state.json", "state.json"),
            "report": ("report.md", "report.md"),
            "notebook": ("notebook.ipynb", "t1-filtered-sft.ipynb"),
            "log": ("job.log", "job.log"),
            "flow_log": ("flow.log", "flow.log"),
            "server_log": ("server.log", "server.log"),
        }
        artifacts: dict[str, Any] = {}
        for key, (remote_name, local_name) in mapping.items():
            try:
                data = files.download(f"{root}/{remote_name}")
            except ColabFileNotFound:
                continue
            except Exception:
                continue
            target = local_dir / local_name
            target.write_bytes(data)
            artifacts[key] = {
                "file": local_name,
                "size": len(data),
            }
        state_payload = None
        state_path = local_dir / "state.json"
        if state_path.exists():
            try:
                state_payload = json.loads(state_path.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                state_payload = None
        result = _summarize_state(state_payload) if isinstance(state_payload, dict) else None
        log_path = local_dir / "job.log"
        logs = None
        if log_path.exists():
            logs = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
        with self._lock:
            self._state["job"]["artifacts"] = artifacts
            if result is not None:
                self._state["job"]["result"] = result
            if logs:
                self._state["job"]["logs"] = logs[-LOG_LIMIT:]
        self._persist()

    def _finish_job(
        self,
        status: str,
        *,
        message: str | None = None,
        error: str | None = None,
    ) -> None:
        with self._lock:
            job = self._state["job"]
            job["status"] = status
            job["phase"] = status if status != "done" else job.get("phase", "done")
            if message:
                job["message"] = message
            if error:
                job["error"] = error
                job["message"] = error
            job["finished_at"] = now()
        self._persist()

    def stop_run(self) -> dict[str, Any]:
        with self._lock:
            if not self._job_active():
                raise ColabWorkbenchConflict("当前没有运行中的训练作业。")
            job = copy.deepcopy(self._state["job"])
            session = self._state["connection"].get("session")
        if job.get("launched") and session and job.get("remote_root"):
            self._get_client().execute_code(
                build_stop_code(str(job["remote_root"])),
                session=str(session),
                timeout=60,
            )
        self._cancel.set()
        self._finish_job("stopped", message="已停止远端训练")
        return self.snapshot()

    def _stop_remote_if_launched(self) -> None:
        with self._lock:
            job = copy.deepcopy(self._state["job"])
            session = self._state["connection"].get("session")
        if not job.get("launched") or not session or not job.get("remote_root"):
            return
        try:
            self._get_client().execute_code(
                build_stop_code(str(job["remote_root"])),
                session=str(session),
                timeout=60,
            )
        except Exception as exc:  # noqa: BLE001 - best-effort cleanup after a local stop
            self._append_logs([f"[stop] {exc}"])

    def _resume_if_needed(self) -> None:
        with self._lock:
            status = self._state["job"].get("status")
            connection = self._state["connection"]
            can_resume = bool(
                status == "running"
                and connection.get("status") == "connected"
                and connection.get("runtime")
                and connection.get("session")
            )
        if status == "preparing":
            self._finish_job(
                "error",
                error="本机服务在准备阶段重启；远端作业是否启动未知，请重新开始。",
            )
        elif status == "running" and can_resume:
            self._thread_kind = "monitor"
            self._thread = threading.Thread(target=self._resume_monitor, daemon=True)
            self._thread.start()

    def _resume_monitor(self) -> None:
        try:
            self._monitor_job()
        except Exception as exc:  # noqa: BLE001 - surface via state
            self._finish_job("error", error=str(exc))
        finally:
            with self._lock:
                self._thread_kind = None

    # -- artifacts -------------------------------------------------------
    def artifact(self, name: str) -> Path:
        mapping = {
            "report": "report.md",
            "notebook": "t1-filtered-sft.ipynb",
            "state": "state.json",
            "log": "job.log",
            "flow_log": "flow.log",
            "server_log": "server.log",
        }
        filename = mapping.get(name)
        if not filename:
            raise ColabWorkbenchConflict(f"未知产物：{name}")
        with self._lock:
            run_id = self._state["job"].get("id")
            has_artifact = name in (self._state["job"].get("artifacts") or {})
        if not run_id or not has_artifact:
            raise ColabWorkbenchConflict("产物尚未取回。")
        path = self.state_dir / run_id / filename
        if not path.exists():
            raise ColabWorkbenchConflict("产物文件不存在。")
        return path


def default_auth_status() -> dict[str, Any]:
    return ColabAuth().status()
