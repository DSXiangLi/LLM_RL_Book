# Google Colab API 与 MCP 参考

> 2026-12-24 整理，2026-12-25 复核｜来源：Google 官方文档与官方仓库，链接见文末。
> 用途：T1 远端训练工作台的实现依据。工作台设计见 [`docs/design/25-Colab-远端训练工作台.md`](../design/25-Colab-远端训练工作台.md)。

## 0. 先分清两个官方入口

### 0.1 浏览器版 Colab MCP Server

- 仓库：[googlecolab/colab-mcp](https://github.com/googlecolab/colab-mcp)，本地 stdio MCP server。
- 工作方式：本地 MCP server 通过 WebSocket 连接**浏览器里已经打开的 Colab 笔记本**；连接建立后才动态注册笔记本编辑工具。
- 官方博客称它可以操作 notebook，但 2026-12-24 查到的稳定实现是**连接现有笔记本并调用笔记本侧工具**（`get_cells` / `add_code_cell` / `add_text_cell` / `update_cell` / `move_cell` / `delete_cell` / `run_code_cell`），不是无头创建并占有远端 runtime。
- 限制：需要浏览器、需要保持标签页、工具动态注册；不适合本项目的“关掉浏览器也能训练、稍后回来取结果”。

### 0.2 托管 Colab API MCP endpoint

- 端点：`https://colaboratory.googleapis.com/mcp`
- 传输：Streamable HTTP（JSON 或 SSE）。
- 认证：Google OAuth / ADC，按 MCP 授权规范携带 `Authorization`；使用用户凭据时还要带 `x-goog-user-project`。
- 能力：创建/查询/删除 Colab runtime，在 runtime 上创建 Jupyter session，执行 Python，返回 stdout / stderr / 异常。
- **没有** `create_notebook` 一类的 notebook 文件工具。要产出 `.ipynb`，要么走官方 CLI，要么由调用方生成、再通过 runtime 文件接口放进远端。本项目的 T1 工作台采用后者。
- **`create_session` 不是创建 notebook**：它打开的是 runtime 上的 Jupyter kernel session（`runtimes/{runtime}/sessions/{session}`），用于复用变量 / 导入并执行代码；它不创建、读取或写回 `.ipynb` 文件。2026-12-25 对 `https://colaboratory.googleapis.com/mcp` 的实时 `tools/list` 仍只有 10 个工具，没有 `create_notebook`。

**本项目选择托管 MCP**：T1 训练需要小时级、无浏览器值守的执行；浏览器版 MCP 只适合“我在笔记本前，让代理帮我改当前 notebook”。

---

## 1. 认证

### 1.1 OAuth scope

Colab API 使用：

```text
https://www.googleapis.com/auth/colaboratory
```

本地用户 ADC 推荐同时包含：

```text
openid
https://www.googleapis.com/auth/cloud-platform
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/colaboratory
```

### 1.2 本地一次性设置

```bash
gcloud services enable colaboratory.googleapis.com --project <YOUR_GCP_PROJECT_ID>

gcloud auth application-default login \
  --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory

gcloud auth application-default set-quota-project <YOUR_GCP_PROJECT_ID>
```

设置额度项目后，工作台也可以用环境变量显式指定：

```bash
export COLAB_QUOTA_PROJECT=<YOUR_GCP_PROJECT_ID>
```

### 1.3 请求头

使用用户凭据或显式 quota project 时：

```http
Authorization: Bearer <ACCESS_TOKEN>
x-goog-user-project: <GCP_PROJECT_ID>
```

服务账号/Workload Identity 的 ADC 默认使用自己的项目作 quota project；官方说明不要无条件附加 `x-goog-user-project`。

### 1.4 注意

- 用户 ADC 生成的 access token 约 1 小时过期，需要刷新；工作台用 `google-auth` 刷新，不把 token 写入状态文件。
- 使用用户 OAuth/ADC 调用 `colaboratory.googleapis.com` 时，Colab API 必须在 quota project 里启用；否则即使在有效的 token 下也会返回 `403`。
- 托管 MCP 不支持 Dynamic Client Registration / OAuth Client ID Metadata Documents；走 OAuth Client ID 时需要预先注册应用。
- 官方原文：[Authenticate to Google and Google Cloud MCP servers](https://docs.cloud.google.com/mcp/authenticate-mcp)、[Set up authentication](https://docs.cloud.google.com/mcp/set-up-authentication-mcp-servers)。

---

## 2. MCP 调用方式

托管端点当前按 MCP 2026-07-28 的无状态形态工作：每个请求自描述，不依赖 `initialize` 握手或 `Mcp-Session-Id`。官方示例直接发 JSON-RPC：

```bash
curl --location 'https://colaboratory.googleapis.com/mcp' \
  --header 'content-type: application/json' \
  --header 'accept: application/json, text/event-stream' \
  --header 'authorization: Bearer TOKEN' \
  --header 'x-goog-user-project: PROJECT_ID' \
  --data '{
    "method": "tools/call",
    "params": {"name": "list_runtimes", "arguments": {}},
    "jsonrpc": "2.0",
    "id": 1
  }'
```

响应可能是 JSON，也可能是 SSE；SSE 要读取最终带 `result` 的事件。工具错误既可能表现为 JSON-RPC `error`，也可能表现为工具结果里的 `isError: true`，客户端必须两种都处理。

### 2.1 工具清单

| 工具 | 作用 | 关键输入 | 关键输出 |
|---|---|---|---|
| `list_runtime_specs` | 列出可申请的 runtime 规格与是否有资格 | 无 | `runtimeSpecs[]`：`key`（variant / accelerator / shape）、`eligible` |
| `list_runtimes` | 列出用户的 runtime | 无 | `runtimes[]`：`name`、`runtimeSpec`、`connectionInfo` |
| `create_runtime` | 创建并等待 runtime 就绪 | `runtime.runtimeSpec`、`requestId`（UUID4）、可选 `runtimeId` | Runtime |
| `get_runtime` | 查询 runtime 与文件代理凭据 | `name` | Runtime（含 `connectionInfo`） |
| `delete_runtime` | 删除 runtime 及文件/会话 | `name`、`allowMissing` | 空 |
| `create_session` | 在 runtime 上打开 Jupyter session | `parent`、可选 `sessionId` | Session `name` |
| `list_sessions` | 列 session | `parent` | session 名称列表 |
| `delete_session` | 关闭 session，中断其执行 | session `name` | 空 |
| `execute_code` | 在 session/runtime 内核执行 Python | `code`、`session` 或 `runtime` 二选一、`executionId` | stdout / stderr / result / executionError / session |
| `get_subscription` | 查询 free / Pro / Pro+ | 无 | subscription |

### 2.2 容易混淆：session、notebook、runtime

- **runtime**：被分配的 Colab 机器（CPU / GPU / TPU）和文件系统，例如 `runtimes/abc`。
- **session**：runtime 上的一个 Jupyter kernel，例如 `runtimes/abc/sessions/t1-1234`。可用 `create_session` 创建，用 `execute_code` 在其内核里运行代码；同一 session 的变量和导入会保留。
- **notebook（`.ipynb`）**：一个 JSON 文件，不是 runtime/session。托管 MCP 不提供创建或读取 notebook 文件的工具。`list_sessions` 会列出用户 notebook 的 kernel（文档原话包括 “such as the user's notebooks”），但这只是列出 session 名，不等于操作 notebook 文件。

因此“有 create_session”与“能创建 notebook”是两件事。T1 的 GitHub 版 notebook 放在仓库里，打开后 clone 原仓库并运行原始代码；工作台版由本地生成后通过 runtime 文件接口上传。

### 2.3 Runtime 规格

`runtimeSpec` 是 `list_runtime_specs` 返回的 `key`，形如：

```json
{
  "variant": "VARIANT_GPU",
  "accelerator": "T4",
  "shape": "SHAPE_STANDARD"
}
```

常见 accelerator：`NONE`、`T4`、`L4`、`A100`；不同账户资格不同。

创建 runtime 的官方建议：

1. 先 `list_runtimes` 找可复用的 runtime；
2. 需要隔离状态时用新 session，而不是新建 runtime；
3. 每次创建用新的 UUID4 `requestId`；超时后重复同一请求是等待而不是重复创建；
4. `FAILED_PRECONDITION` 表示当前无资格/配额/容量，换规格或稍后重试；
5. `RESOURCE_EXHAUSTED` 表示触发限流，指数退避重试。

---

## 3. `execute_code` 的关键约束

- 必须且只能指定 `session` 或 `runtime` 之一。
- 同一 session 的调用串行执行；并行任务应各自建 session，用完 `delete_session`。
- 每次新的执行传一个 UUID 作为 `executionId`。调用可能在 600 秒时被平台切断，但代码仍在运行；用**同一** session + executionId 重试可以重新附着并取回输出。
- 结果是文本：`stdout`、`stderr`、最后一个表达式的 `result`、`executionError`。图片/图表不会返回；输出超限会设置 `outputTruncated`。
- 长训练不要在一次 `execute_code` 里等完：在远端后台启动，把状态和日志写文件，工作台通过 runtime 文件接口轮询并下载。
- 文件不要转成 base64 塞进 `execute_code` 上下文；用下面的 runtime 文件接口。

---

## 4. Runtime 文件接口

`get_runtime` 返回：

```json
{
  "connectionInfo": {
    "url": "https://...",
    "token": "...",
    "expireTime": "2026-12-24T..."
  }
}
```

请求 runtime 时带：

```http
X-Colab-Runtime-Proxy-Token: <connectionInfo.token>
```

路径是**不带前导 slash** 的绝对路径，例如 `/content/data.csv` 写成 `content/data.csv`。

### 4.1 下载

```http
GET {url}/files/{path}
```

返回原始字节，支持 `Range`。

### 4.2 上传

```http
PUT {url}/api/contents/{path}
```

JSON 体：

```json
{"type": "file", "format": "base64", "content": "..."}
```

也支持 `format: "text"`。父目录必须先存在；用 `{"type": "directory"}` 一次建一级。单次请求文件数据控制在 50 MB 以下；更大的文件在同一路径分片，`chunk: 1`、`2`……最后一片 `chunk: -1`。

### 4.3 凭据有效期

`connectionInfo.token` 约 1 小时过期；过期或丢失时文件接口返回 `404`。重新调用 `get_runtime` 刷新。工作台不持久化 token，只在内存里缓存，并在需要时重新获取。

---

## 5. 与本项目的关系

### 5.1 已确定的实现

- 控制面：`labs/ch01-filtered-sft/src/colab_mcp.py`，负责 ADC、MCP JSON-RPC、SSE、runtime/session/execute 和文件上传下载。
- 编排面：`labs/ch01-filtered-sft/src/colab_workbench.py`，负责连接、生成并上传 notebook、启动/轮询/停止远端作业、回传结果。
- 远端入口：`labs/ch01-filtered-sft/scripts/colab_job.py`，在 Colab 内安装依赖、启动本 lab_server、调用 `scripts/run_full_flow.py`，写状态和日志。
- 工作台：`labs/ch01-filtered-sft/web/`，只显示远端连接、作业、参数、每轮结果和日志。

### 5.2 为什么不是“用 MCP 创建 notebook”

2026-12-24 的托管 MCP 工具表里没有 notebook 文件创建工具。浏览器版 MCP 的 notebook 工具又依赖已经打开的浏览器标签。T1 需要“无浏览器值守训练”，因此：

1. 工作台在本地生成标准 `.ipynb`（标题、实验配置、可重跑入口、结果读取单元）；
2. 把它和源码 tarball 一起上传到远端 runtime；
3. 训练由托管 MCP 的 `execute_code` 启动；
4. 结果和 notebook 通过 runtime 文件接口取回，浏览器里可以继续编辑或重跑。

官方 CLI 是一个可行的替代路线（`google-colab-cli` 的 `colab exec -f file.ipynb` / `colab log -o notebook`），但会把控制面从 MCP 换成 CLI；T1 暂不采用，保留为后续选项。

### 5.3 不能声称的事

- 不能用浏览器版 MCP 的 notebook 编辑工具承诺“本工作台会自动在 Colab 网页里打开一个新 notebook”；那需要浏览器连接。
- 不能把训练塞进一次 `execute_code` 调用里等 2–4 小时；600 秒会被平台切断。
- 不能把模型权重和整个数据目录通过 MCP 工具参数搬运；只回传状态、报告、日志、notebook 等小文件，权重留在 runtime。

---

## 6. 官方来源

- [MCP Reference: colaboratory.googleapis.com](https://developers.google.com/colab/api/reference/mcp)
- [execute_code](https://developers.google.com/colab/api/reference/mcp/tools_list/execute_code)
- [get_runtime](https://developers.google.com/colab/api/reference/mcp/tools_list/get_runtime)
- [create_runtime](https://developers.google.com/colab/api/reference/mcp/tools_list/create_runtime)
- [list_runtime_specs](https://developers.google.com/colab/api/reference/mcp/tools_list/list_runtime_specs)
- [REST: runtimes.create](https://developers.google.com/colab/api/reference/rest/v1beta/runtimes/create)
- [Authenticate to Google and Google Cloud MCP servers](https://docs.cloud.google.com/mcp/authenticate-mcp)
- [Set up authentication to MCP servers](https://docs.cloud.google.com/mcp/set-up-authentication-mcp-servers)
- [googlecolab/colab-mcp](https://github.com/googlecolab/colab-mcp)
- [Google Colab CLI](https://github.com/googlecolab/google-colab-cli)
- [Announcing the Colab MCP Server](https://developers.googleblog.com/announcing-the-colab-mcp-server-connect-any-ai-agent-to-google-colab/)
