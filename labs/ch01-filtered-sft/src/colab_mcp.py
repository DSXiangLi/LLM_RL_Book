"""Google Colab hosted MCP and runtime file client.

This module is the transport layer for the T1 Colab workbench. It uses the
hosted MCP endpoint for runtime/session/code control and the runtime HTTP file
proxy for code, logs and result files.

Official reference:
    https://developers.google.com/colab/api/reference/mcp
    https://developers.google.com/colab/api/reference/mcp/tools_list/get_runtime
"""

from __future__ import annotations

import base64
import json
import os
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import quote

import requests


DEFAULT_MCP_URL = "https://colaboratory.googleapis.com/mcp"
COLAB_SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/cloud-platform",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/colaboratory",
]
QUOTA_ENV_NAMES = (
    "COLAB_QUOTA_PROJECT",
    "GOOGLE_CLOUD_QUOTA_PROJECT",
    "GOOGLE_CLOUD_PROJECT",
    "GCLOUD_PROJECT",
)
TRANSIENT_HTTP = {429, 502, 503, 504}
PROXY_FILE_CHUNK = 30 * 1024 * 1024


class ColabError(RuntimeError):
    """Base error raised by the Colab transport."""


class ColabAuthError(ColabError):
    """Google credentials are missing or cannot be refreshed."""


class ColabMCPError(ColabError):
    """The MCP endpoint returned a JSON-RPC or tool error."""


class ColabFileNotFound(ColabError):
    """A remote runtime file does not exist."""


class ColabFileError(ColabError):
    """The runtime file proxy returned an unexpected response."""


def _env_value(names: Iterable[str]) -> str | None:
    for name in names:
        value = (os.environ.get(name) or "").strip()
        if value:
            return value
    return None


def _friendly_auth_error(exc: Exception) -> str:
    text = str(exc).strip() or exc.__class__.__name__
    return (
        f"没有可用的 Google Colab 凭据：{text}\n"
        "在本机运行：\n"
        "  gcloud auth application-default login "
        "--scopes=openid,https://www.googleapis.com/auth/cloud-platform,"
        "https://www.googleapis.com/auth/userinfo.email,"
        "https://www.googleapis.com/auth/colaboratory\n"
        "  gcloud auth application-default set-quota-project <PROJECT_ID>\n"
        "并确认该项目的 Colab API 已启用。"
    )


class ColabAuth:
    """Resolve a Google OAuth token for the hosted Colab MCP endpoint."""

    def __init__(self, scopes: Iterable[str] = COLAB_SCOPES) -> None:
        self.scopes = list(scopes)
        self._credentials: Any = None
        self._project: str | None = None
        self._source: str | None = None
        self._explicit: str | None = None
        self._send_quota_header = False

    # -- credential resolution ------------------------------------------
    def _env_token(self) -> str | None:
        return _env_value(("COLAB_API_TOKEN", "GOOGLE_OAUTH_TOKEN", "GCLOUD_AUTH_TOKEN"))

    def _resolve(self) -> None:
        if self._credentials is not None or self._explicit:
            return

        explicit = self._env_token()
        if explicit:
            self._explicit = explicit
            self._source = "env"
            self._project = _env_value(QUOTA_ENV_NAMES)
            self._send_quota_header = True
            return

        try:
            import google.auth
            from google.auth.transport.requests import Request as GoogleRequest
        except Exception as exc:  # pragma: no cover - dependency guard
            raise ColabAuthError(
                "缺少 google-auth。请先安装 requirements.txt（含 google-auth）。"
            ) from exc

        # Avoid a slow metadata-server probe on a normal local machine when
        # the user has never set up any Google credentials. `gcloud auth
        # application-default login` writes the ADC file checked here.
        env_file = (os.environ.get("GOOGLE_APPLICATION_CREDENTIALS") or "").strip()
        adc_candidates = [Path.home() / ".config" / "gcloud" / "application_default_credentials.json"]
        appdata = (os.environ.get("APPDATA") or "").strip()
        if appdata:
            adc_candidates.append(Path(appdata) / "gcloud" / "application_default_credentials.json")
        has_metadata_identity = bool(
            os.environ.get("GCE_METADATA_HOST")
            or os.environ.get("K_SERVICE")
            or os.environ.get("KUBERNETES_SERVICE_HOST")
        )
        has_local_adc = bool(env_file and Path(env_file).expanduser().exists()) or any(
            candidate.expanduser().exists() for candidate in adc_candidates
        )
        if not has_local_adc and not has_metadata_identity:
            raise ColabAuthError(_friendly_auth_error(RuntimeError("未找到 ADC 文件")))

        try:
            credentials, project = google.auth.default(scopes=self.scopes)
        except Exception as exc:
            raise ColabAuthError(_friendly_auth_error(exc)) from exc

        self._credentials = credentials
        self._source = credentials.__class__.__name__
        try:
            from google.auth.external_account import Credentials as ExternalCredentials
            from google.oauth2.credentials import Credentials as UserCredentials

            self._send_quota_header = isinstance(
                credentials, (UserCredentials, ExternalCredentials)
            )
        except Exception:  # pragma: no cover - dependency guard
            self._send_quota_header = False
        self._project = (
            _env_value(QUOTA_ENV_NAMES)
            or getattr(credentials, "quota_project_id", None)
            or project
        )
        # Make sure the first use refreshes an expired/empty token.
        if not credentials.valid or not getattr(credentials, "token", None):
            credentials.refresh(GoogleRequest())

    def token(self, force_refresh: bool = False) -> str:
        self._resolve()
        if self._explicit:
            return self._explicit
        if self._credentials is None:
            raise ColabAuthError("Google credentials were not initialized")
        if force_refresh or not self._credentials.valid or not self._credentials.token:
            try:
                from google.auth.transport.requests import Request as GoogleRequest

                self._credentials.refresh(GoogleRequest())
            except Exception as exc:
                raise ColabAuthError(_friendly_auth_error(exc)) from exc
        token = getattr(self._credentials, "token", None)
        if not token:
            raise ColabAuthError(_friendly_auth_error(RuntimeError("token is empty")))
        return str(token)

    def status(self) -> dict[str, Any]:
        try:
            self.token()
        except Exception as exc:
            return {
                "ok": False,
                "source": self._source,
                "quota_project": self._project,
                "message": str(exc),
            }
        warning = ""
        if self._project is None:
            warning = (
                "未发现 quota project。使用用户凭据调用 Colab API 时需要 "
                "COLAB_QUOTA_PROJECT 或 gcloud auth application-default set-quota-project。"
            )
        return {
            "ok": True,
            "source": self._source,
            "quota_project": self._project,
            "user_credentials": bool(self._send_quota_header),
            "warning": warning,
        }

    @property
    def project(self) -> str | None:
        return self._project

    @property
    def send_quota_header(self) -> bool:
        return bool(self._send_quota_header and self._project)


def _json_or_text(text: str) -> Any:
    stripped = text.strip()
    if not stripped:
        return {"text": ""}
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        return {"text": text}


def _sse_payloads(text: str) -> list[str]:
    """Return the data payloads from a Server-Sent Events body."""
    payloads: list[str] = []
    buffer: list[str] = []
    for line in text.splitlines():
        if line.startswith("data:"):
            buffer.append(line[5:].lstrip())
        elif line.strip() == "" and buffer:
            payloads.append("\n".join(buffer))
            buffer.clear()
    if buffer:
        payloads.append("\n".join(buffer))
    return payloads


class ColabMCPClient:
    """Minimal JSON-RPC client for the hosted Colab MCP server."""

    def __init__(
        self,
        endpoint: str | None = None,
        auth: ColabAuth | None = None,
        *,
        session: requests.Session | None = None,
        timeout: float = 120.0,
        max_attempts: int = 3,
        retry_sleep: float = 1.0,
    ) -> None:
        self.endpoint = (endpoint or os.environ.get("COLAB_MCP_URL") or DEFAULT_MCP_URL).strip()
        self.auth = auth or ColabAuth()
        self.session = session or requests.Session()
        self.timeout = timeout
        self.max_attempts = max_attempts
        self.retry_sleep = retry_sleep
        self._next_id = 0

    # -- low-level JSON-RPC --------------------------------------------
    def _headers(self) -> dict[str, str]:
        headers = {
            "content-type": "application/json",
            "accept": "application/json, text/event-stream",
            "authorization": f"Bearer {self.auth.token()}",
        }
        project = getattr(self.auth, "project", None)
        if project and getattr(self.auth, "send_quota_header", False):
            headers["x-goog-user-project"] = str(project)
        return headers

    def _decode(self, response: requests.Response) -> dict[str, Any]:
        content_type = response.headers.get("content-type", "")
        text = response.text
        if "text/event-stream" in content_type:
            candidates = _sse_payloads(text)
        else:
            candidates = [text]

        last_error: Exception | None = None
        for event in candidates:
            if not event.strip() or event.strip() == "[DONE]":
                continue
            try:
                messages = json.loads(event)
            except json.JSONDecodeError as exc:
                last_error = exc
                continue
            if isinstance(messages, dict):
                messages = [messages]
            for message in messages:
                if not isinstance(message, dict):
                    continue
                error = message.get("error")
                if error:
                    if isinstance(error, dict):
                        code = error.get("code")
                        detail = error.get("message") or json.dumps(error, ensure_ascii=False)
                        raise ColabMCPError(f"MCP error {code}: {detail}")
                    raise ColabMCPError(f"MCP error: {error}")
                result = message.get("result")
                if result is not None:
                    return self._normalize_result(result)
        if last_error is not None:
            raise ColabMCPError(f"MCP 响应不是有效 JSON: {last_error}")
        raise ColabMCPError("MCP 响应里没有 result/error")

    def _normalize_result(self, result: Any) -> dict[str, Any]:
        if not isinstance(result, dict):
            return {"value": result}

        is_error = bool(result.get("isError"))
        content = result.get("content")
        content_text = ""
        if isinstance(content, list):
            texts: list[str] = []
            for item in content:
                if isinstance(item, dict) and isinstance(item.get("text"), str):
                    texts.append(item["text"])
            content_text = "\n".join(texts)
        if is_error:
            raise ColabMCPError(content_text or "MCP tool returned isError=true")

        structured = result.get("structuredContent")
        if structured is None:
            structured = result.get("structured_content")
        if structured is not None:
            if isinstance(structured, dict):
                return structured
            if isinstance(structured, str):
                parsed = _json_or_text(structured)
                return parsed if isinstance(parsed, dict) else {"value": parsed}
            return {"value": structured}

        if content_text:
            parsed = _json_or_text(content_text)
            return parsed if isinstance(parsed, dict) else {"value": parsed}
        return result

    def _call(
        self,
        method: str,
        params: dict[str, Any],
        *,
        timeout: float | None = None,
    ) -> dict[str, Any]:
        body = {
            "jsonrpc": "2.0",
            "id": self._next_id,
            "method": method,
            "params": params,
        }
        self._next_id += 1
        payload = json.dumps(body, ensure_ascii=False)
        last_exc: Exception | None = None

        for attempt in range(self.max_attempts):
            try:
                response = self.session.post(
                    self.endpoint,
                    data=payload,
                    headers=self._headers(),
                    timeout=timeout or self.timeout,
                )
            except requests.RequestException as exc:
                last_exc = exc
                if attempt + 1 < self.max_attempts:
                    time.sleep(self.retry_sleep * (2**attempt))
                    continue
                break

            if response.status_code == 401 and attempt + 1 < self.max_attempts:
                self.auth.token(force_refresh=True)
                continue
            if response.status_code in TRANSIENT_HTTP and attempt + 1 < self.max_attempts:
                time.sleep(self.retry_sleep * (2**attempt))
                continue
            if response.status_code >= 400:
                raise ColabMCPError(
                    f"MCP HTTP {response.status_code}: {response.text[:1200]}"
                )
            return self._decode(response)

        if isinstance(last_exc, requests.Timeout):
            raise ColabMCPError(
                "MCP 调用超时；长任务应改为远端后台启动后轮询。"
            ) from last_exc
        raise ColabMCPError(f"MCP 请求失败: {last_exc}") from last_exc

    def call_tool(
        self,
        name: str,
        arguments: dict[str, Any] | None = None,
        *,
        timeout: float | None = None,
    ) -> dict[str, Any]:
        return self._call(
            "tools/call",
            {"name": name, "arguments": arguments or {}},
            timeout=timeout,
        )

    def tools_list(self) -> list[dict[str, Any]]:
        response = self._call("tools/list", {})
        tools = response.get("tools")
        return tools if isinstance(tools, list) else []

    def auth_status(self) -> dict[str, Any]:
        return self.auth.status()

    # -- Colab tools ----------------------------------------------------
    def list_runtime_specs(self) -> dict[str, Any]:
        return self.call_tool("list_runtime_specs")

    def list_runtimes(self) -> dict[str, Any]:
        return self.call_tool("list_runtimes")

    def get_runtime(self, name: str) -> dict[str, Any]:
        return self.call_tool("get_runtime", {"name": name})

    def create_runtime(
        self,
        runtime_spec: dict[str, Any],
        *,
        request_id: str | None = None,
        runtime_id: str | None = None,
        timeout: float = 900.0,
    ) -> dict[str, Any]:
        arguments: dict[str, Any] = {
            "runtime": {"runtimeSpec": runtime_spec},
            "requestId": request_id or str(uuid.uuid4()),
        }
        if runtime_id:
            arguments["runtimeId"] = runtime_id
        return self.call_tool("create_runtime", arguments, timeout=timeout)

    def delete_runtime(self, name: str, *, allow_missing: bool = True) -> dict[str, Any]:
        return self.call_tool(
            "delete_runtime",
            {"name": name, "allowMissing": bool(allow_missing)},
            timeout=300.0,
        )

    def create_session(
        self,
        parent: str,
        *,
        session_id: str | None = None,
    ) -> dict[str, Any]:
        arguments: dict[str, Any] = {"parent": parent}
        if session_id:
            arguments["sessionId"] = session_id
        return self.call_tool("create_session", arguments)

    def delete_session(self, name: str) -> dict[str, Any]:
        return self.call_tool("delete_session", {"name": name})

    def list_sessions(self, parent: str) -> dict[str, Any]:
        return self.call_tool("list_sessions", {"parent": parent})

    def execute_code(
        self,
        code: str,
        *,
        session: str | None = None,
        runtime: str | None = None,
        execution_id: str | None = None,
        timeout: float = 90.0,
    ) -> dict[str, Any]:
        if bool(session) + bool(runtime) != 1:
            raise ColabError("execute_code 必须且只能指定 session 或 runtime 之一")
        arguments: dict[str, Any] = {
            "code": code,
            "executionId": execution_id or str(uuid.uuid4()),
        }
        if session:
            arguments["session"] = session
        else:
            arguments["runtime"] = runtime
        return self.call_tool("execute_code", arguments, timeout=timeout)


def _connection_info(runtime: dict[str, Any]) -> dict[str, Any]:
    info = runtime.get("connectionInfo") or runtime.get("connection_info")
    if not isinstance(info, dict):
        raise ColabError(
            "runtime 没有 connectionInfo；请调用 get_runtime 后重试。"
        )
    return info


class ColabRuntimeFiles:
    """Upload/download files through the runtime Jupyter proxy."""

    def __init__(
        self,
        client: ColabMCPClient,
        runtime_name: str,
        connection_info: dict[str, Any] | None = None,
        *,
        session: requests.Session | None = None,
    ) -> None:
        self.client = client
        self.runtime_name = runtime_name
        self.connection_info = connection_info
        self.session = session or requests.Session()
        self._refreshes = 0

    def _base(self) -> str:
        if not self.connection_info:
            self.refresh()
        info = self.connection_info or {}
        url = str(info.get("url") or "").rstrip("/")
        if not url:
            raise ColabFileError("connectionInfo 没有文件代理 URL")
        return url

    def _expired(self) -> bool:
        info = self.connection_info or {}
        raw = info.get("expireTime") or info.get("expire_time")
        if not raw:
            return False
        try:
            text = str(raw).replace("Z", "+00:00")
            expiry = datetime.fromisoformat(text)
            if expiry.tzinfo is None:
                expiry = expiry.replace(tzinfo=timezone.utc)
            return datetime.now(timezone.utc) >= expiry
        except ValueError:
            return False

    def refresh(self) -> None:
        runtime = self.client.get_runtime(self.runtime_name)
        self.connection_info = _connection_info(runtime)
        self._refreshes += 1

    def _headers(self, *, range_start: int | None = None) -> dict[str, str]:
        if self._expired():
            self.refresh()
        token = (self.connection_info or {}).get("token")
        if not token:
            raise ColabFileError("connectionInfo 没有 proxy token")
        headers = {"X-Colab-Runtime-Proxy-Token": str(token)}
        if range_start is not None:
            headers["Range"] = f"bytes={range_start}-"
        return headers

    @staticmethod
    def _clean(path: str) -> str:
        clean = str(path).strip().lstrip("/")
        if not clean:
            raise ColabFileError("远端路径不能为空")
        return clean

    def ensure_dir(self, path: str) -> None:
        clean = self._clean(path).rstrip("/")
        parts = clean.split("/")
        for index in range(1, len(parts) + 1):
            target = "/".join(parts[:index])
            response = self.session.put(
                f"{self._base()}/api/contents/{quote(target, safe='/')}",
                headers=self._headers(),
                json={"type": "directory"},
                timeout=60,
            )
            if response.status_code in (200, 201, 204, 409):
                continue
            raise ColabFileError(
                f"创建远端目录失败 [{response.status_code}]: {response.text[:400]}"
            )

    def upload(self, path: str, data: bytes) -> None:
        clean = self._clean(path)
        assert self.connection_info is not None
        base = self._base()
        chunks = [
            data[index : index + PROXY_FILE_CHUNK]
            for index in range(0, len(data), PROXY_FILE_CHUNK)
        ] or [b""]
        for index, chunk in enumerate(chunks, start=1):
            payload: dict[str, Any] = {
                "type": "file",
                "format": "base64",
                "content": base64.b64encode(chunk).decode("ascii"),
            }
            if len(chunks) > 1:
                payload["chunk"] = -1 if index == len(chunks) else index
            response = self.session.put(
                f"{base}/api/contents/{quote(clean, safe='/')}",
                headers=self._headers(),
                json=payload,
                timeout=180,
            )
            if response.status_code in (200, 201):
                continue
            raise ColabFileError(
                f"上传远端文件失败 [{response.status_code}]: {response.text[:400]}"
            )

    def upload_text(self, path: str, text: str) -> None:
        self.upload(path, text.encode("utf-8"))

    def download(self, path: str, *, offset: int = 0) -> bytes:
        clean = self._clean(path)
        for attempt in range(2):
            response = self.session.get(
                f"{self._base()}/files/{quote(clean, safe='/')}",
                headers=self._headers(range_start=offset if offset > 0 else None),
                timeout=180,
            )
            if response.status_code == 404 and attempt == 0:
                self.refresh()
                continue
            if response.status_code == 416:
                return b""
            if response.status_code >= 400:
                if response.status_code == 404:
                    raise ColabFileNotFound(clean)
                raise ColabFileError(
                    f"下载远端文件失败 [{response.status_code}]: {response.text[:400]}"
                )
            data = response.content
            if offset > 0 and response.status_code == 200:
                # The proxy ignored Range; trim the already-seen prefix.
                data = data[offset:]
            return data
        raise ColabFileNotFound(clean)

    def download_text(self, path: str, *, offset: int = 0) -> str:
        return self.download(path, offset=offset).decode("utf-8", errors="replace")

    def export_state(self) -> dict[str, Any]:
        """Return non-secret connection metadata for diagnostics."""
        info = self.connection_info or {}
        return {
            "runtime": self.runtime_name,
            "url": info.get("url"),
            "expireTime": info.get("expireTime") or info.get("expire_time"),
        }


def default_runtime_spec(
    specs: dict[str, Any],
    accelerator: str = "T4",
) -> dict[str, Any] | None:
    """Pick the first eligible runtime spec for the requested accelerator."""
    rows = specs.get("runtimeSpecs")
    if not isinstance(rows, list):
        return None
    target = accelerator.strip().upper()
    for row in rows:
        if not isinstance(row, dict) or not row.get("eligible"):
            continue
        key = row.get("key")
        if not isinstance(key, dict):
            continue
        if str(key.get("accelerator", "")).upper() != target:
            continue
        return key
    return None


def select_reusable_runtime(
    runtimes: dict[str, Any],
    accelerator: str = "T4",
) -> dict[str, Any] | None:
    """Find an existing runtime matching the requested accelerator."""
    rows = runtimes.get("runtimes")
    if not isinstance(rows, list):
        return None
    target = accelerator.strip().upper()
    for runtime in rows:
        if not isinstance(runtime, dict):
            continue
        spec = runtime.get("runtimeSpec") or runtime.get("runtime_spec") or {}
        if str(spec.get("accelerator", "")).upper() == target:
            return runtime
    return None


def read_text_if_exists(path: str | Path) -> str | None:
    candidate = Path(path)
    if not candidate.exists():
        return None
    return candidate.read_text(encoding="utf-8", errors="replace")
