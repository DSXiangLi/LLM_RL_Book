import base64
import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote

from src.colab_mcp import (
    ColabMCPClient,
    ColabMCPError,
    ColabRuntimeFiles,
    default_runtime_spec,
    select_reusable_runtime,
)


class FakeAuth:
    project = "demo-project"
    send_quota_header = True

    def token(self, force_refresh=False):
        return "test-token"

    def status(self):
        return {"ok": True, "source": "test"}


class FakeResponse:
    def __init__(self, status_code=200, payload=None, content_type="application/json", text=None, content=None):
        self.status_code = status_code
        self.headers = {"content-type": content_type}
        self.text = text if text is not None else json.dumps(payload)
        self.content = content if content is not None else self.text.encode("utf-8")


class FakeSession:
    def __init__(self, response):
        self.response = response
        self.calls = []

    def post(self, url, **kwargs):
        self.calls.append((url, kwargs))
        return self.response


class MCPClientTests(unittest.TestCase):
    def test_json_response_is_unwrapped_and_headers_are_set(self):
        session = FakeSession(
            FakeResponse(
                payload={
                    "jsonrpc": "2.0",
                    "id": 0,
                    "result": {
                        "content": [{"type": "text", "text": '{"stdout": "hi"}'}]
                    },
                }
            )
        )
        client = ColabMCPClient(auth=FakeAuth(), session=session, max_attempts=1)
        result = client.call_tool("list_runtimes")
        self.assertEqual(result, {"stdout": "hi"})
        _, kwargs = session.calls[0]
        self.assertEqual(kwargs["headers"]["authorization"], "Bearer test-token")
        self.assertEqual(kwargs["headers"]["x-goog-user-project"], "demo-project")
        body = json.loads(kwargs["data"])
        self.assertEqual(body["method"], "tools/call")
        self.assertEqual(body["params"]["name"], "list_runtimes")

    def test_sse_response_is_parsed(self):
        text = (
            'data: {"jsonrpc": "2.0", "method": "notifications/progress", "params": {}}\n\n'
            'data: {"jsonrpc": "2.0", "id": 0, "result": '
            '{"structuredContent": {"name": "runtimes/demo"}}}\n\n'
        )
        session = FakeSession(
            FakeResponse(content_type="text/event-stream", text=text)
        )
        client = ColabMCPClient(auth=FakeAuth(), session=session, max_attempts=1)
        self.assertEqual(client.call_tool("get_runtime"), {"name": "runtimes/demo"})

    def test_tool_error_is_visible(self):
        session = FakeSession(
            FakeResponse(
                payload={
                    "jsonrpc": "2.0",
                    "id": 0,
                    "result": {
                        "isError": True,
                        "content": [{"type": "text", "text": "quota exhausted"}],
                    },
                }
            )
        )
        client = ColabMCPClient(auth=FakeAuth(), session=session, max_attempts=1)
        with self.assertRaisesRegex(ColabMCPError, "quota exhausted"):
            client.call_tool("create_runtime")

    def test_execute_code_requires_exactly_one_target(self):
        session = FakeSession(
            FakeResponse(
                payload={
                    "jsonrpc": "2.0",
                    "id": 0,
                    "result": {"structuredContent": {"stdout": "ok"}},
                }
            )
        )
        client = ColabMCPClient(auth=FakeAuth(), session=session, max_attempts=1)
        with self.assertRaisesRegex(Exception, "session 或 runtime"):
            client.execute_code("print(1)")
        with self.assertRaisesRegex(Exception, "session 或 runtime"):
            client.execute_code(
                "print(1)",
                session="runtimes/a/sessions/s",
                runtime="runtimes/a",
            )
        result = client.execute_code("print(1)", runtime="runtimes/a")
        self.assertEqual(result, {"stdout": "ok"})

    def test_runtime_spec_selection(self):
        specs = {
            "runtimeSpecs": [
                {
                    "key": {
                        "variant": "VARIANT_GPU",
                        "accelerator": "L4",
                        "shape": "SHAPE_STANDARD",
                    },
                    "eligible": False,
                },
                {
                    "key": {
                        "variant": "VARIANT_GPU",
                        "accelerator": "T4",
                        "shape": "SHAPE_STANDARD",
                    },
                    "eligible": True,
                },
            ]
        }
        self.assertEqual(
            default_runtime_spec(specs, "T4"),
            {"variant": "VARIANT_GPU", "accelerator": "T4", "shape": "SHAPE_STANDARD"},
        )
        self.assertIsNone(default_runtime_spec(specs, "A100"))
        runtimes = {
            "runtimes": [
                {"name": "runtimes/a", "runtimeSpec": {"accelerator": "L4"}},
                {"name": "runtimes/b", "runtimeSpec": {"accelerator": "T4"}},
            ]
        }
        self.assertEqual(select_reusable_runtime(runtimes, "T4")["name"], "runtimes/b")


class _RuntimeHandler(BaseHTTPRequestHandler):
    files: dict[str, bytes] = {}
    dirs: set[str] = set()
    tokens: list[str] = []

    def log_message(self, format, *args):  # noqa: A002 - quiet test server
        return

    def _check_token(self) -> bool:
        token = self.headers.get("X-Colab-Runtime-Proxy-Token")
        type(self).tokens.append(token or "")
        if token != "proxy-token":
            self.send_response(404)
            self.end_headers()
            return False
        return True

    def do_PUT(self):  # noqa: N802 - BaseHTTPRequestHandler API
        if not self._check_token():
            return
        path = unquote(self.path.split("/api/contents/", 1)[-1])
        length = int(self.headers.get("content-length", "0"))
        payload = json.loads(self.rfile.read(length) or b"{}")
        if payload.get("type") == "directory":
            type(self).dirs.add(path)
            self.send_response(201)
        else:
            type(self).files[path] = base64.b64decode(payload["content"])
            self.send_response(200)
        self.end_headers()

    def do_GET(self):  # noqa: N802 - BaseHTTPRequestHandler API
        if not self._check_token():
            return
        if not self.path.startswith("/files/"):
            self.send_response(404)
            self.end_headers()
            return
        path = unquote(self.path.split("/files/", 1)[-1])
        data = type(self).files.get(path)
        if data is None:
            self.send_response(404)
            self.end_headers()
            return
        start = 0
        range_header = self.headers.get("Range")
        if range_header and range_header.startswith("bytes="):
            start = int(range_header.split("=", 1)[1].split("-", 1)[0] or "0")
        body = data[start:]
        self.send_response(206 if start else 200)
        self.send_header("content-type", "application/octet-stream")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class RuntimeFileTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), _RuntimeHandler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=2)

    def setUp(self):
        _RuntimeHandler.files = {}
        _RuntimeHandler.dirs = set()
        _RuntimeHandler.tokens = []

    def test_upload_download_and_range(self):
        info = {
            "url": f"http://127.0.0.1:{self.server.server_port}",
            "token": "proxy-token",
        }
        files = ColabRuntimeFiles(object(), "runtimes/demo", info)
        files.ensure_dir("content/t1/run")
        files.upload("content/t1/run/a.txt", b"hello world")
        self.assertEqual(files.download("content/t1/run/a.txt"), b"hello world")
        self.assertEqual(
            files.download("content/t1/run/a.txt", offset=6),
            b"world",
        )
        self.assertIn("content/t1/run", _RuntimeHandler.dirs)
        self.assertTrue(all(token == "proxy-token" for token in _RuntimeHandler.tokens))


if __name__ == "__main__":
    unittest.main()
