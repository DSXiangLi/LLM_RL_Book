# T1 · Google Colab 远端训练

本页说明 T1 工作台如何连接 Google Colab、启动过滤式 SFT、取回结果和日志。
工作台的 API 依据见 [`docs/reference/Colab-API与MCP.md`](../../docs/reference/Colab-API与MCP.md)，设计见 [`docs/design/25-Colab-远端训练工作台.md`](../../docs/design/25-Colab-远端训练工作台.md)。

## 它做什么

```
本机浏览器（训练视窗）
  → 本机 lab_server.py（只做控制面）
      → Google Colab 托管 MCP：runtime + session + execute_code
          → 远端 lab_server.py → run_full_flow.py → 采样 / 验证 / 过滤 / SFT / 评估
      ← runtime 文件接口：status.json / 日志 / state.json / report.md / notebook
```

本机不再执行训练。训练代码、当前参数和生成的 `.ipynb` 会作为小文件上传到 Colab；GSM8K 和模型由远端脚本自己下载。训练结束后只回传状态、报告、notebook 和日志，模型权重留在 Colab。

## GitHub 版 notebook（推荐给分享 / 不用本机工作台）

仓库里的 [T1-filtered-sft.ipynb](./notebooks/T1-filtered-sft.ipynb) 是给 Colab 的入口：

- 不内嵌、不复制 `src/`；它 sparse clone GitHub 原仓库，直接运行原始 `src/` 与 `scripts/`；
- 在 GitHub 打开 notebook 后点 **Open in Colab**，选择 T4 GPU，从上到下运行；
- 会自动 clone、安装依赖、跑完整多轮流程，显示报告，最后打包结果供下载；
- 每次训练使用独立的 `/content/t1-manual/run-...` 目录，可用 `CONFIG_NAME` / `OVERRIDES` 做小规模冒烟；
- 别人使用或分享时，分享 GitHub 链接 / Colab badge 即可；修改训练代码只改仓库。
 - **仓库是私有的**：Colab 的 git 没有浏览器登录态，需要在 Colab Secrets 里添加 `GITHUB_TOKEN`（能读取该仓库），或把仓库公开。给他人使用的版本应当使用公开仓库，不应要求每个人配 token。

它和工作台里的“运行 notebook”不同：工作台版由本机根据当前参数生成，并随源码一起上传到 runtime；这份是仓库里的长期入口。改过 notebook 入口逻辑后可运行 `python scripts/build_colab_notebook.py` 重新生成。

## 前置条件

- Python 3.10+
- Google Cloud CLI（`gcloud`）
- 一个你可以在其中启用 API 的 Google Cloud 项目
- 有 Colab 访问权限的 Google 账号
- 本机可以运行 `gcloud auth application-default login`

T1 默认目标是一张 T4（免费路线）；如果账户没有 T4 资格，可以在 `list_runtime_specs` 返回的规格里换目标。工作台目前通过 `COLAB_ACCELERATOR` 指定目标，默认 `T4`。

## 一次性设置

```bash
gcloud services enable colaboratory.googleapis.com --project <YOUR_GCP_PROJECT_ID>

gcloud auth application-default login \
  --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory

gcloud auth application-default set-quota-project <YOUR_GCP_PROJECT_ID>
```

使用用户 ADC 调用 Colab API 时必须带 quota project；也可以显式设置：

```bash
export COLAB_QUOTA_PROJECT=<YOUR_GCP_PROJECT_ID>
```

如果连接时报 `403`，先检查：

1. Colab API 已在 quota project 里启用（刚启用时等一两分钟）；
2. `gcloud auth application-default set-quota-project` 设置的是同一个项目；
3. 登录 scope 包含 `https://www.googleapis.com/auth/colaboratory`。

## 启动工作台

```bash
cd labs/ch01-filtered-sft
python -m pip install -r requirements.txt
python lab_server.py --port 8765
```

打开 <http://127.0.0.1:8765>。阅读页的 T1 入口会自动启动这个本机服务；在视窗里：

1. `连接 Colab`：检查凭据，复用已有的 T4 runtime，没有时新建，并创建 session。
2. `开始远端训练`：生成 notebook、打包源码、上传、启动远端后台 job。
3. 等待：工作台轮询 `status.json`，显示 install / server / train 阶段和日志。
4. 完成后下载报告、notebook、状态和日志；也可以点「再次运行」重新做一次。

也可以在未连接时直接点「开始远端训练」：工作台会先自动连接。

## 产物与路径

远端作业根目录是 `/content/t1/<run_id>/`，关键文件：

| 文件 | 说明 |
|---|---|
| `lab.tar.gz` → `lab/` | 上传的源码（不含 `.git`、`runs/`、缓存） |
| `config.json` | 本次运行参数 |
| `notebook.ipynb` | 生成并上传的 notebook |
| `status.json` | 远端 job 阶段、错误、pid |
| `job.log` | 安装、阶段、flow 输出（经 tee） |
| `flow.log` | `run_full_flow.py` 独立日志 |
| `server.log` | 远端 `lab_server.py` 日志 |
| `state.json` | 最终实验状态 |
| `report.md` | 自动生成的实验报告 |

本机落盘目录是 `runs/colab/<run_id>/`，例如：

- `t1-filtered-sft.ipynb`
- `report.md`
- `state.json`
- `job.log` / `flow.log` / `server.log`

工作台状态文件是 `runs/colab/state.json`，只存连接元数据和作业进度，不存 access token、quota token 或 runtime proxy token。

## Notebook 与 MCP 的边界

2026-12-24 的 Colab 托管 MCP 工具表里没有“新建 notebook 文件”的工具：

- `list_runtime_specs` / `list_runtimes` / `create_runtime` / `get_runtime` / `delete_runtime`
- `create_session` / `list_sessions` / `delete_session`
- `execute_code`
- `get_subscription`

浏览器版 `colab-mcp` 的 notebook 工具要求用户已经打开 Colab 标签页，工具还是在连接后动态注册的；它不适合凌晨无人值守的训练。

因此工作台：

1. 在本地生成标准 `nbformat 4.5` 的 `.ipynb`（实验配置、远端重跑入口、结果读取单元）；
2. 与源码包一起通过 runtime 文件接口上传；
3. 用 `execute_code` 启动远端后台 job；
4. 完成后把 notebook 回传到本机。

这个 notebook 可以在 Colab 中打开并继续编辑/重跑；它不是由 MCP 的某个 `create_notebook` 工具创建的。

## 停止、断开与释放

- **停止训练**：向远端 job 进程组发 `SIGTERM`，保留 runtime 和已写出的日志。
- **断开连接**：只关闭 session，不删除 runtime；之后再连接会复用。
- **释放本次 runtime**：删除由本次工作台创建的 runtime 及其远端文件，不可恢复。只有 `owned=true` 的 runtime 才能从页面释放；复用的别人/已有 runtime 不会自动删除。

训练结束后不会自动释放 runtime。免费额度有限时，请在确认结果已下载后手动释放。

## 故障排查

| 现象 | 处理 |
|---|---|
| 页面显示“未找到可用 Google 凭据” | 运行上面的 `gcloud auth application-default login`，再点「连接 Colab」 |
| 连接报 `403` / quota | 检查 `colaboratory.googleapis.com` 已启用，检查 quota project |
| 没有 T4 规格 | 运行 `gcloud` 设置后重试；或设置 `COLAB_ACCELERATOR=L4` 等实际有资格的规格 |
| `FAILED_PRECONDITION` | 当前无容量/额度/并发 runtime 资格；稍后重试、复用或换规格 |
| `RESOURCE_EXHAUSTED` | 触发限流；等待后重试 |
| 远端作业没有 `status.json` | 打开或下载 `job.log` / `server.log`；工作台超时后会显示错误 |
| 训练中途连接状态断开 | 远端可能仍在跑；重新连接并刷新。若 runtime 被 Colab 回收，日志和产物可能取不回 |
| 训练时间超过 600 秒 | 正常；训练是远端后台 job，不依赖单次 `execute_code` 等待 |

Colab 免费 runtime 可能因长时间无活动、额度或平台策略被回收。启动后请让训练尽快进入实际计算；长训练期间不要以为浏览器关闭会停止它，但也不要关闭本机控制台进程。

## 本地验证

```bash
cd labs/ch01-filtered-sft
python -m unittest discover -s tests -v
```

离线测试覆盖 MCP JSON/SSE 解析、runtime 文件上传下载、runtime 复用/创建、notebook、源码打包、远端编排和停止。真实 Google 账号与 T4 训练不会自动跑；请按上面的步骤在本机验收。

## 已知限制

- 托管 MCP 不提供 notebook 文件创建工具；工作台生成并上传 `.ipynb`。
- 长训练依赖远端后台进程 + 文件轮询；如果 Colab 回收 runtime，本机无法取回其文件。
- 结果表依赖远端 `state.json`；如果远端流程失败但部分完成，页面显示错误并保留可下载日志。
- 旧本地 `/api/step/*` 接口和 Cloud Studio 脚本仍保留用于兼容，但工作台不再暴露。
