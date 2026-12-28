import json
import re
import tarfile
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from src import colab_workbench
from src.colab_mcp import ColabFileNotFound
from src.colab_notebook import build_notebook
from src.colab_workbench import (
    ColabWorkbench,
    ColabWorkbenchConflict,
    build_lab_tar,
)


LAB_DIR = Path(__file__).resolve().parents[1]


class FakeRuntimeFiles:
    def __init__(self, runtime_name="runtimes/demo"):
        self.runtime_name = runtime_name
        self.store: dict[str, bytes] = {}
        self.dirs: set[str] = set()

    @staticmethod
    def key(path):
        return str(path).lstrip("/")

    def ensure_dir(self, path):
        clean = self.key(path).rstrip("/")
        parts = clean.split("/")
        for index in range(1, len(parts) + 1):
            self.dirs.add("/".join(parts[:index]))

    def upload(self, path, data):
        self.store[self.key(path)] = bytes(data)

    def upload_text(self, path, text):
        self.upload(path, text.encode("utf-8"))

    def download(self, path, *, offset=0):
        key = self.key(path)
        if key not in self.store:
            raise ColabFileNotFound(key)
        return self.store[key][offset:]

    def download_text(self, path, *, offset=0):
        return self.download(path, offset=offset).decode("utf-8", errors="replace")


class FakeColabClient:
    def __init__(self, files, runtime_exists=True):
        self.files = files
        self.runtime_exists = runtime_exists
        self.created = False
        self.sessions = []
        self.executed = []
        self.runtime = {
            "name": "runtimes/demo",
            "runtimeSpec": {
                "variant": "VARIANT_GPU",
                "accelerator": "T4",
                "shape": "SHAPE_STANDARD",
            },
            "connectionInfo": {
                "url": "http://example.invalid",
                "token": "secret-token",
                "expireTime": "2099-01-01T00:00:00Z",
            },
            "version": "test",
        }
        self.finish_immediately = True

    def auth_status(self):
        return {"ok": True, "source": "test", "quota_project": "demo-project"}

    def list_runtime_specs(self):
        return {
            "runtimeSpecs": [
                {
                    "key": self.runtime["runtimeSpec"],
                    "eligible": True,
                }
            ]
        }

    def list_runtimes(self):
        return {"runtimes": [self.runtime] if self.runtime_exists else []}

    def create_runtime(self, spec, **_kwargs):
        self.created = True
        self.runtime_exists = True
        self.runtime["runtimeSpec"] = spec
        return self.runtime

    def get_runtime(self, name):
        return self.runtime

    def create_session(self, parent, *, session_id=None):
        name = f"{parent}/sessions/{session_id or 'demo'}"
        self.sessions.append(name)
        return {"name": name}

    def delete_session(self, name):
        return {}

    def delete_runtime(self, name, *, allow_missing=True):
        self.runtime_exists = False
        return {}

    def execute_code(self, code, *, session=None, runtime=None, execution_id=None, timeout=90):
        self.executed.append(code)
        if "subprocess.Popen" in code:
            match = re.search(r"/content/t1/[A-Za-z0-9_-]+", code)
            if not match:
                raise AssertionError("start code did not include a remote root")
            root = match.group(0)
            if self.finish_immediately:
                self._finish_remote(root)
            else:
                self._start_remote(root)
        return {"stdout": "ok"}

    def _start_remote(self, root):
        self.files.upload_text(
            f"{root}/status.json",
            json.dumps(
                {
                    "pid": 9999,
                    "status": "running",
                    "phase": "train",
                    "message": "training",
                }
            ),
        )

    def _finish_remote(self, root):
        self.files.upload_text(
            f"{root}/status.json",
            json.dumps(
                {
                    "pid": 9999,
                    "status": "done",
                    "phase": "done",
                    "message": "finished",
                }
            ),
        )
        self.files.upload_text(f"{root}/job.log", "job started\ntraining done\n")
        self.files.upload_text(f"{root}/flow.log", "flow done\n")
        self.files.upload_text(f"{root}/server.log", "server done\n")
        self.files.upload_text(f"{root}/report.md", "# T1 report\n")
        self.files.upload_text(
            f"{root}/state.json",
            json.dumps(
                {
                    "run_id": root.rsplit("/", 1)[-1],
                    "mode": "live",
                    "config": {"k": 4, "rounds": 2},
                    "base": {
                        "test": {"pass@1": 0.2, "pass@4": 0.5, "entropy": 1.1}
                    },
                    "rounds": [
                        {
                            "round": 1,
                            "metrics": {
                                "filtered": {
                                    "pass@1": 0.3,
                                    "pass@4": 0.6,
                                    "entropy": 0.9,
                                },
                                "random": {
                                    "pass@1": 0.25,
                                    "pass@4": 0.55,
                                    "entropy": 1.0,
                                },
                            },
                            "data": {
                                "samples": 400,
                                "accepted": 100,
                                "retention": 0.5,
                                "yield": 0.25,
                                "random_accepted": 100,
                            },
                            "loss": [{"loss": 0.8}],
                            "loss_control": [{"loss": 0.9}],
                        }
                    ],
                    "max_rounds": 2,
                }
            ),
        )


def build_workbench(client, files, state_dir):
    return ColabWorkbench(
        lab_dir=LAB_DIR,
        state_dir=state_dir,
        client_factory=lambda: client,
        files_factory=lambda _client, _runtime, _info: files,
        auto_resume=False,
    )


class WorkbenchTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.state_dir = Path(self.temp.name)
        self.files = FakeRuntimeFiles()
        self.client = FakeColabClient(self.files)
        self.wb = build_workbench(self.client, self.files, self.state_dir)

    def tearDown(self):
        self.temp.cleanup()

    def test_existing_t4_runtime_is_reused_and_token_is_not_persisted(self):
        self.wb._connect_sync()
        snapshot = self.wb.snapshot()
        self.assertEqual(snapshot["connection"]["status"], "connected")
        self.assertFalse(snapshot["connection"]["owned"])
        self.assertFalse(self.client.created)
        state_text = (self.state_dir / "state.json").read_text("utf-8")
        self.assertNotIn("secret-token", state_text)
        self.assertNotIn("http://example.invalid", state_text)
        self.assertIn("/sessions/t1-", snapshot["connection"]["session"])

    def test_missing_runtime_is_created_and_can_be_released(self):
        client = FakeColabClient(self.files, runtime_exists=False)
        wb = build_workbench(client, self.files, self.state_dir)
        wb._connect_sync()
        snapshot = wb.snapshot()
        self.assertTrue(client.created)
        self.assertTrue(snapshot["connection"]["owned"])
        self.assertEqual(snapshot["connection"]["runtime"]["spec"]["accelerator"], "T4")
        released = wb.release_runtime()
        self.assertEqual(released["connection"]["status"], "idle")
        self.assertFalse(client.runtime_exists)

    def test_configure_resets_idle_job_but_refuses_while_running(self):
        result = self.wb.configure({"k": 8})
        self.assertTrue(result["changed"])
        self.assertEqual(self.wb.snapshot()["config"]["k"], 8)
        self.assertEqual(self.wb.configure({"k": 8})["changed"], False)
        with self.wb._lock:
            self.wb._state["job"]["status"] = "running"
        with self.assertRaises(ColabWorkbenchConflict):
            self.wb.configure({"k": 2})

    def test_notebook_is_valid_and_points_to_remote_root(self):
        notebook = build_notebook(
            {"model": "Qwen/Qwen2.5-0.5B-Instruct", "k": 4, "rounds": 2},
            "/content/t1/demo-run",
        )
        self.assertEqual(notebook["nbformat"], 4)
        self.assertGreaterEqual(len(notebook["cells"]), 4)
        source = "\n".join(
            "".join(cell.get("source", [])) for cell in notebook["cells"]
        )
        self.assertIn("/content/t1/demo-run", source)
        self.assertIn("colab_job.py", source)
        self.assertIn("Qwen/Qwen2.5-0.5B-Instruct", source)

    def test_lab_tar_excludes_runs_and_caches(self):
        lab = self.state_dir / "fake-lab"
        (lab / "src").mkdir(parents=True)
        (lab / "runs" / "current").mkdir(parents=True)
        (lab / "__pycache__").mkdir()
        (lab / "src" / "a.py").write_text("print('a')", encoding="utf-8")
        (lab / "data").mkdir()
        (lab / "data" / "train.jsonl").write_text("{}", encoding="utf-8")
        (lab / "runs" / "current" / "state.json").write_text("{}", encoding="utf-8")
        (lab / "__pycache__" / "a.pyc").write_bytes(b"cache")
        destination = self.state_dir / "lab.tar.gz"
        build_lab_tar(lab, destination)
        with tarfile.open(destination) as archive:
            names = set(archive.getnames())
        self.assertIn("lab/src/a.py", names)
        self.assertIn("lab/data/train.jsonl", names)
        self.assertFalse(any("runs" in name.split("/") for name in names))
        self.assertFalse(any("__pycache__" in name for name in names))

    def test_full_local_orchestration_with_fake_colab(self):
        with patch.object(colab_workbench, "POLL_INTERVAL", 0.01):
            self.wb.start_run()
            deadline = time.time() + 8
            while time.time() < deadline:
                snapshot = self.wb.snapshot()
                if snapshot["job"]["status"] in {"done", "error"}:
                    break
                time.sleep(0.02)
        snapshot = self.wb.snapshot()
        self.assertEqual(snapshot["job"]["status"], "done", snapshot["job"])
        self.assertEqual(len(snapshot["job"]["result"]["rounds"]), 1)
        self.assertEqual(
            snapshot["job"]["result"]["rounds"][0]["metrics"]["filtered"]["pass@1"],
            0.3,
        )
        for key in ("state", "report", "notebook", "log", "flow_log", "server_log"):
            self.assertIn(key, snapshot["job"]["artifacts"])
        self.assertIn("training done", "\n".join(snapshot["job"]["logs"]))
        self.assertTrue(any("subprocess.Popen" in code for code in self.client.executed))
        self.assertTrue(
            (self.state_dir / snapshot["job"]["id"] / "notebook.ipynb").exists()
        )
        self.assertEqual(
            self.wb.artifact("report").read_text("utf-8"),
            "# T1 report\n",
        )
        self.assertTrue((self.state_dir / snapshot["job"]["id"] / "t1-filtered-sft.ipynb").exists())

    def test_stop_marks_job_stopped(self):
        self.client.finish_immediately = False
        with patch.object(colab_workbench, "POLL_INTERVAL", 0.01):
            self.wb.start_run()
            deadline = time.time() + 5
            while time.time() < deadline:
                snapshot = self.wb.snapshot()
                if snapshot["job"]["launched"] and snapshot["job"]["status"] == "running":
                    break
                time.sleep(0.02)
            self.wb.stop_run()
            time.sleep(0.1)
        snapshot = self.wb.snapshot()
        self.assertEqual(snapshot["job"]["status"], "stopped")
        self.assertTrue(any("killpg" in code for code in self.client.executed))


if __name__ == "__main__":
    unittest.main()
