# 25 · Colab 远端训练工作台

> 2026-12-24｜状态：已实现（离线测试 / 页面通过；真实 Google 账号与 T4 待用户验收）｜前置：`docs/design/22`、`docs/design/24`
> 实现：`labs/ch01-filtered-sft/src/colab_mcp.py`、`src/colab_workbench.py`、`scripts/colab_job.py`、`web/`
> 参考：[`docs/reference/Colab-API与MCP.md`](../reference/Colab-API与MCP.md)

## 0. 决定

1. **T1 的训练执行从本机 / Cloud Studio 改为 Google Colab 远端。** 本机 `lab_server.py` 只保留页面、控制 API 和源码展示，不再在工作台里跑训练步骤；训练在 Colab runtime 上启动，结果和日志回传到本机。
2. **控制面采用 Colab 托管 MCP endpoint** `https://colaboratory.googleapis.com/mcp`，负责创建/复用 runtime、创建 session、执行代码。浏览器版 `colab-mcp` 依赖已打开的浏览器标签，只适合交互式改 notebook，不能承担无人值守训练。
3. **认证走 Google ADC / 用户 OAuth。** 本地一次性 `gcloud auth application-default login`，配额项目用 `COLAB_QUOTA_PROJECT` 或 ADC 的 quota project。不把 access token 写进工作台状态；短时 runtime proxy token 只放内存。
4. **notebook 由工作台生成并上传。** 托管 MCP 不提供 `create_notebook` 工具；工作台生成标准 `.ipynb`、与源码 tarball 一起放进 runtime，并从远端回传，用户可在 Colab 中继续打开、编辑或重跑。
5. **长训练在远端后台运行。** `execute_code` 单次 600 秒会被切断，所以启动代码只负责解包并拉起 `scripts/colab_job.py`，随后立即返回；本地通过 runtime 文件接口读取 `status.json`、日志并轮询。
6. **数据不经过工作台上传。** 远端在 Colab 内运行 `src/prepare_data.py` 下载 GSM8K；本机只上传源码、当前配置和 notebook（几百 KB）。
7. **runtime 能复用就复用；只对本次创建的资源提供释放。** 新建 runtime 才标记为 `owned=true`。默认不自动删除，训练结束后保留以便取结果；释放必须由用户显式点击。
8. **报告、状态、notebook、日志都落在 `runs/colab/<run_id>/`。** 训练结束自动取回；页面提供分别下载。
9. **默认预设是免费 T4 路线**：`configs/colab-t4.json`（Qwen2.5-0.5B-Instruct，K=4，2 轮）；`configs/colab-t4-1.5b.json` 是可选加大版。参数在启动前可改，改动只影响下一次运行。
10. **Cloud Studio 退出工作台 UI。** 脚本与文档保留为历史备选，但不再出现在 T1 的按钮、页脚和默认流程里。
11. **另提供 GitHub 单一源 Notebook。** `notebooks/T1-filtered-sft.ipynb` 不内嵌、不复制 `src/`；它从 GitHub sparse clone 原仓库后直接运行原始 `src/` / `scripts/`。这是给他人分享的主要入口：从 GitHub 或 Colab badge 打开，改代码只改仓库。直接上传单个 `.ipynb` 只作个人一次性备选。Colab 的 git 没有浏览器登录态：私有仓库要在 Colab Secrets 配 `GITHUB_TOKEN`，公开分享则必须使用公开仓库。

## 1. 为什么改

- 旧工作台在本机跑训练，需要用户自己准备 GPU、torch 和长驻进程；T1 的门槛卡在环境，不在实验机制。
- Google Colab 提供免费 T4；托管 MCP 把 runtime 的生命周期、session 和 Python 执行变成可编程接口。
- 用户想要的不是“在浏览器里手动点笔记本”，而是工作台里**连接一次、开始训练、稍后回来看结果和日志**。
- 浏览器版 Colab MCP 的名字容易误导：它连的是已打开的 Colab 笔记本，不能无头创建并持有云端计算。要达成上述目标必须走托管 MCP。

## 2. 结构

```
阅读页 T1 入口
  └─ 全屏训练视窗（客户端 iframe，自动拉起本机 8765）
       ├─ 左：源码（含 Colab MCP / 远端作业入口）
       └─ 右：Colab 远端控制台
            ├─ 连接：ADC → list specs → 复用/创建 T4 → create_session
            ├─ Notebook：生成 .ipynb → 上传
            ├─ 运行：上传源码 tar → execute_code 启动远端后台 job
            ├─ 轮询：runtime /files 读 status.json + 日志
            └─ 取回：state.json / report.md / notebook / logs
```

### 2.1 本机不再执行训练

- `lab_server.py` 的旧本地步骤 API 保留用于兼容 / 离线验收，但工作台不暴露入口。
- 工作台调用 `/api/colab/*`。它只做编排、文件上传下载和页面，不 import torch。
- 旧 `runs/current` 与新 `runs/colab` 分离，避免把本地演示数据和远端结果混在一起。

### 2.2 Colab 内的进程

`scripts/colab_job.py` 是远端唯一入口：

1. 安装控制与训练依赖（`fastapi` / `uvicorn` / `requests` + Transformers / PEFT 等；不重装 torch，Colab 镜像已有）；
2. 用随机空闲端口启动本目录的 `lab_server.py`；
3. 跑 `scripts/run_full_flow.py`，让现有五步状态机与多轮循环原样运行；
4. 把每轮的 `state.json`、`report.md` 和日志写到作业根目录；
5. 写 `status.json`，退出时清理自己启动的 lab_server。

这样 T1 的训练语义没有重写，远端只是换了执行环境。

### 2.3 文件清单

| 本地 | 远端 `root=/content/t1/<run_id>` | 说明 |
|---|---|---|
| 源码 tarball（不含 `.git` / `runs` / `__pycache__`） | `lab.tar.gz` → `lab/` | 当前 `labs/ch01-filtered-sft` |
| 当前配置副本 | `config.json` | 本次运行的完整参数 |
| 生成的 notebook | `notebook.ipynb` | 标题、配置、重跑入口 |
| — | `status.json` | 作业进程写的阶段 / 错误 / pid |
| — | `job.log` | 安装、阶段、flow 输出（供页面实时日志） |
| — | `flow.log` | `run_full_flow.py` 独立日志 |
| — | `server.log` | 远端 lab_server 日志 |
| — | `state.json` | 远端最终状态 |
| — | `report.md` | 远端生成的实验报告 |

## 3. 状态机

### 3.1 连接

| 状态 | 含义 |
|---|---|
| `idle` | 没有连接；显示一次性设置指引 |
| `connecting` | 正在认证、查规格、复用/创建 runtime、建 session |
| `connected` | runtime + session 可用；显示 GPU、runtime 名、是否本次创建 |
| `error` | 认证 / 配额 / 规格错误；保留错误文本与重试 |

### 3.2 作业

| 状态 | 阶段示例 | 含义 |
|---|---|---|
| `idle` | — | 尚未启动 |
| `preparing` | `ensure_connection` / `upload` / `launch` | 本机编排中 |
| `running` | `install` / `server` / `train` / `finalize` | 远端 job 已启动 |
| `done` | — | 状态、报告、日志和 notebook 已取回 |
| `error` | — | 远端阶段失败；能取到的日志仍回传 |
| `stopped` | — | 用户显式停止 |

`status.json` 由远端 job 原子替换；本地轮询看到 `done` / `error` / `stopped` 才结束。停止按钮向远端进程组发 `SIGTERM`，不删除 runtime。

## 4. 工作台 UI

右侧仍是“低代码工程台”，但内容从本地步骤改成远端控制台，使用 D 主题黑场（与左侧源码面板同一围窗，不再保留旧浅色工作台）。

### 4.1 连接卡

- 一行主状态：`未连接 / 连接中 / 已连接 / 失败`；
- 认证：来源（ADC / 环境变量）、配额项目、scope 是否满足；
- 运行时：accelerator / shape、runtime name、session、是否 `owned`；
- 操作：`连接 Colab`（主操作）、`断开会话`、`释放本次 runtime`（仅 owned 时可用）；
- 认证失败时直接显示两条命令：`gcloud auth application-default login ...` 与 `set-quota-project ...`，不把用户赶去 README。

### 4.2 Notebook 卡

- 文件名 `t1-filtered-sft.ipynb`；
- 状态：未生成 / 已上传 / 可下载；
- 说明：托管 MCP 不提供 notebook 创建工具，此文件由工作台生成并随源码上传；可在 Colab 中打开继续编辑；
- `下载 Notebook`。

### 4.3 运行卡

- 主按钮：`开始远端训练`；运行中改 `停止训练`；
- 当前阶段、run id、远端根目录、开始时间；
- 运行中轮询本地 `/api/colab/state` 并显示实时日志；
- 结束后显示 `下载报告`，以及状态 / 日志 / notebook 链接；
- 提示：训练 2–4 小时，关闭工作台或等待期间不会影响远端作业；本机服务器需要保持运行以继续轮询（重新打开可恢复）。

### 4.4 参数卡

- 暴露模型、数据集、train/test/probe、K、rounds、温度、LoRA、lr、epochs、seed；
- 高级参数（top_p、max tokens、max length、batch、grad accum、熵子集、随机对照、device、dataset config）；
- `应用参数` 仅在作业不在运行时可用；保存后清空当前结果，因为数字对应的是旧配置；
- 明确显示“下一次运行生效”。

### 4.5 结果与日志

- 每轮结果表：轮次、采样、保留、retention、yield、pass@1、pass@K、熵、final loss；基座行和 R1 随机对照行；
- 日志面板：显示远端 `job.log`（含阶段、pip 与 flow 的 tee 输出），自动滚动；`flow.log` / `server.log` 单独下载；
- 下载：报告、notebook、状态、完整日志（job / flow / server）分别给出。

### 4.6 代码面板

在原有 6 个 pipeline 文件 tabs 后补：

- `Colab · MCP`：`src/colab_mcp.py`；
- `Colab · Job`：`scripts/colab_job.py`；
- `Colab · 编排`：`src/colab_workbench.py`。

仍然只读、带行号、与右侧控制台独立滚动。

## 5. 本机 API

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/api/colab/state` | 连接、作业、结果摘要、认证状态 |
| POST | `/api/colab/connect` | 启动认证 + runtime + session |
| POST | `/api/colab/disconnect` | 关闭 session，保留 runtime |
| POST | `/api/colab/config` | 更新下一次运行参数 |
| POST | `/api/colab/run` | 生成 notebook、上传源码、启动远端 job |
| POST | `/api/colab/stop` | 中断远端作业进程组 |
| POST | `/api/colab/release` | 仅释放本次创建的 runtime |
| GET | `/api/colab/artifact/{name}` | 下载 report / notebook / state / log / flow_log / server_log |

所有接口只绑定 `127.0.0.1`。状态保存在 `runs/colab/state.json`，供本机服务器重启后恢复轮询。

## 6. 安全与失败边界

- **凭据**：access token 只在内存在请求时获取；runtime proxy token 只在内存在 `connectionInfo` 里；不写入状态、日志或页面。
- **删除**：`delete_runtime` 会删掉远端全部文件；只有 `owned=true` 的 runtime 才允许从 UI 释放，且需要二次确认。断开会话不删除 runtime。
- **代码执行**：上传的是本地仓库源码；远端执行前用户已在 T1 视窗看过左栏。工作台不做任意 URL 代码拉取。
- **配额**：T4 创建可能因免费额度、并发 runtime 或容量失败；页面显示 `FAILED_PRECONDITION` / 限流文本，不自动无限重试。
- **超时**：创建 runtime 慢、训练数小时；`execute_code` 启动调用必须立即返回，不能阻塞等待训练。轮询失败不丢远端文件；重新连接后可继续。
- **重启**：本机服务重启时，若作业已是 `running`，用保存的 runtime/session 恢复轮询；若处于 `preparing`（尚未确认远端启动），标记错误，避免假装还在运行。
- **输出**：`execute_code` 只返回文本；大文件一律走 runtime 文件接口。模型权重和 checkpoint 不回传本机。

## 7. 验收

### 7.1 离线可验证

- [x] MCP JSON / SSE 两种响应解析，`isError` / JSON-RPC error 都能抛出可读错误；
- [x] runtime 复用与创建、spec 选择（T4）、session 创建；
- [x] runtime 文件上传 / 下载、Range 下载、父目录创建；token 过期刷新逻辑已实现；
- [x] 远端 job 启动代码、状态轮询、日志增量、结果解析（用假 Colab 服务验证）；
- [x] notebook 生成器输出合法 ipynb；
- [x] 停止 / 断开 / 释放的权限和清理行为；
- [x] 工作台页面包含连接、Notebook、运行、参数、结果、日志，不残留 Cloud Studio / 本地步骤按钮；
- [x] 旧 `scripts/run_full_flow.py` 与新 `tests` 通过（30 项）。

### 7.2 真实 Colab 待验收

需要用户本机有可用的 Google ADC 和启用 Colab API 的 GCP quota project：

- `gcloud auth application-default login` 后，`连接 Colab` 能列出 eligible spec 并创建/复用 T4；
- 页面显示 GPU，`开始远端训练` 后远端 `status.json` 进入 `install` → `train`；
- 训练结束后 `report.md`、`state.json`、`job.log` 可下载，结果表与远端一致；
- notebook 在 Colab 中能打开，能看到配置和重跑入口。

真实账号交互与 T4 训练无法在仓库内自动验证；实现完成后须由用户按上述步骤验收。
