# T1 · 过滤式 SFT 动手训练台

第 1 章「动手训练」环节：亲手跑完**多轮**过滤式 SFT：

```
第 1 轮（基座）：采样 K 条 → 验证 → 过滤（只留正确） → SFT → 评估
第 2 轮（用第 1 轮模型）：重新采样 → 验证 → 过滤 → 继续 SFT → 评估
第 3 轮（用第 2 轮模型）：……
```

默认 `rounds=2`，可配 1–4；探针只跑第 1 轮，随机对照只跑第 1 轮。

训练在 **Google Colab 远端**执行：本机工作台只做连接、编排和结果查看，训练由 Colab runtime 跑完，再回传状态、报告、notebook 和日志。

> 从阅读页的 T1 入口打开视窗时，宿主会自动启动本机 `lab_server.py`（8765）并等待健康检查；不需要先手动开终端。连接 Google Colab 的认证与 quota project 需要在本机一次性设置。

## 训练视窗（2026-12-24，Colab 远端版）

打开 `http://127.0.0.1:8765` 现在是 T1 的训练视窗：

- 顶部一行实验设计：采样 → 验证 → 过滤 → SFT → 评估，下一轮从本轮模型继续；
- 左侧 `CODE`：真实源码，tabs 对应 采样 / 验证 / 过滤 / SFT / 推理 / 评估，以及 Colab MCP / 远端 job / 编排；数据来自 `GET /api/code`；
- 右侧 `COLAB REMOTE`：连接状态、Notebook、远端运行、参数、每轮结果、日志；也可单独打开 `http://127.0.0.1:8765/workbench`；
- 阅读页第 1 章的 T1 入口卡会打开这个视窗；`?embed=1` 时隐藏视窗自己的大标题，供阅读器全屏视窗嵌入。

右侧不是本地步骤按钮，而是 Colab 远端控制台：先连接（或用「开始远端训练」自动连接），工作台会把源码、当前参数和生成的 `.ipynb` 上传到 Colab，通过托管 MCP 启动后台训练，再通过 runtime 文件接口轮询状态与日志。

## Colab Notebook（GitHub 单一源，推荐）

[notebooks/T1-filtered-sft.ipynb](./notebooks/T1-filtered-sft.ipynb) 是给 Colab 的入口。它**不内嵌也不复制源码**，而是从 GitHub 原仓库 sparse clone 后，直接运行原始 `src/` 与 `scripts/`：

1. 在 GitHub 打开该 notebook，点页面上的 **Open in Colab**（或直接上传到 Colab）；
2. `Runtime → Change runtime type` 选择 **T4 GPU**；
3. 从上到下运行：clone 原仓库 → 安装依赖 → 跑完整多轮流程 → 显示报告并打包下载。

分享给他人时，给 GitHub 链接或 notebook 里的 Colab badge 即可；别人不需要接收一个离线 `.ipynb` 附件。改训练代码只改仓库里的 `src/`，notebook 不需要同步第二份。生成器是 `scripts/build_colab_notebook.py`；改过 notebook 的入口逻辑后重新运行它。

> 直接上传 `.ipynb` 仍然可用，但只适合个人一次性使用；项目分享应以 GitHub 链接为主。
>
> **私有仓库注意**：Colab 的 `git` 进程没有你的 GitHub 登录态。仓库未公开时，在 Colab 左侧 Secrets 添加 `GITHUB_TOKEN`（能读取该仓库的 token）后重跑；或者在公开代码仓库里分享。后者才是给他人使用的推荐方式。

## 先跑起来（Google Colab）

需要 Python 3.10+、`gcloud`，以及一个启用了 Colab API 的 Google Cloud 项目。建议用独立的 virtualenv/conda 环境。

本机控制台的依赖很轻（FastAPI + google-auth + requests）：

```bash
cd labs/ch01-filtered-sft
python -m pip install -r requirements.txt
```

一次性设置 Google 认证和 quota project：

```bash
gcloud services enable colaboratory.googleapis.com --project <YOUR_GCP_PROJECT_ID>
gcloud auth application-default login \
  --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory
gcloud auth application-default set-quota-project <YOUR_GCP_PROJECT_ID>
```

然后启动本机控制台：

```bash
python lab_server.py --port 8765
```

打开 <http://127.0.0.1:8765>，在右侧点「连接 Colab」，再点「开始远端训练」。也可以用环境变量覆盖目标加速器：

```bash
COLAB_ACCELERATOR=L4 python lab_server.py --port 8765
```

默认预设是 `configs/colab-t4.json`（免费 T4 路线）：`Qwen/Qwen2.5-0.5B-Instruct`，100 训练 / 50 测试 / 50 探针，K=4，2 轮；`configs/colab-t4-1.5b.json` 是信号更好但更慢的 1.5B 版本。参数可以在工作台里改，改动在下一次运行时生效。

完整设置、架构、故障排查和真实验收步骤见 [COLAB.md](./COLAB.md)，API 依据见 [`docs/reference/Colab-API与MCP.md`](../../docs/reference/Colab-API与MCP.md)。

## 远端训练做什么

- 工作台生成标准 `.ipynb` 和源码 tarball，上传到 runtime；不把本机数据或 GPU 依赖搬上云。
- 远端的 `scripts/colab_job.py` 安装控制与训练依赖（`fastapi` / `uvicorn` / `requests` + Transformers 等，跳过 torch）、启动远端 `lab_server.py`、调用现有的 `scripts/run_full_flow.py`。
- 训练在远端后台跑，本机轮询 `status.json` 和日志；完成后取回 `state.json`、`report.md`、notebook 和日志，落到 `runs/colab/<run_id>/`。
- MCP 单次 `execute_code` 只用于启动和停止等短操作；2–4 小时的训练不会被 600 秒上限截断。

## Cloud Studio（历史备选，已退出工作台）

旧的 Cloud Studio 脚本和 [CLOUD_STUDIO.md](./CLOUD_STUDIO.md) 仍保留，供已有工作空间或离线演示参考；T1 工作台不再提供 Cloud Studio 按钮，也不再默认走本地 GPU。

旧本地步骤 API（`/api/step/*`、`/api/mode` 等）保留用于离线开发和兼容，但工作台界面已经不再调用。

## 每一轮在做什么

| 步骤 | 做什么 | 关键要看 |
|---|---|---|
| 探针 | 抽一小部分题看基座分布 | 有没有“部分会、部分不会”的题 |
| 采样（推理） | 用当前模型对训练集每题采 K 条 | retention（有正确样本的题占比）、yield（正确样本占比） |
| 过滤 | 只留最终答案正确的样本 | 被留下的样本长什么样；parser failure |
| 训练 | 过滤式 SFT；第 1 轮另有随机对照 | 训练损失、样本数、随机对照是否也涨 |
| 评估 | 测试集 pass@1 / pass@K / cover@τ / hard-frontier | 每轮结果表里的 pass@1 / 熵 / 噪声 |
| 下一轮 | 用本轮模型重新采样 → 过滤 → 从本轮 checkpoint 继续训练 | 轮次对比：pass@1 / 熵 / hard-frontier 是否还在动 |

「随机对照」用与正确样本**同样数量**、但随机抽的样本训练。它控制“只是多训了模型
自己的数据”；如果它也涨，你测到的就不是过滤的正确性。

## 要看哪些数字

- `pass@1`：每题采样 n 条后的平均成功率（本实验的 Monte-Carlo 版本）。
- `pass@K`：无偏估计；大 K 看“覆盖”有没有变宽。
- `cover@τ`：至少 τ 比例采样正确的题占比；本实验默认 τ=0.5。
- `hard-frontier`：基座 `pass@K=0` 的题；训练后在这部分题上的 `pass@K`。
- `retention` / `yield`：数据侧保留率 / 正确样本占比。
- `熵`：生成长度上的平均 token 熵；真实模式只对子集计算，见 `entropy_subset`。
- `parser failure`：抽不出最终答案的比例；它会伪装成“模型不会”。
- `长度`：平均生成 token 数；注意长度膨胀。

离线开发仍可用 `src/demo.py` 的预置样本；**它们不是模型结果**。

**已验证**：本地 30 项测试通过，覆盖 MCP 的 JSON / SSE / 错误解析、runtime 文件上传下载与 Range、T4 spec 选择、runtime 复用 / 创建 / 释放、notebook 与源码 tarball、GitHub 版 notebook 的 sparse clone / 源码链接 / 不内嵌源码、用假 Colab 服务跑完整本地编排和停止流程；工作台页面用无头 Chromium 检查，无 JS 报错。

**待真实验收**：仓库内没有 Google 账号凭据，因此真实 ADC 登录、T4 runtime 创建、Colab 内 GPU 训练和真实结果回传仍需按 [COLAB.md](./COLAB.md) 在本机验收。旧的 Qwen2.5 真实训练也只做过 CPU tiny-model 机制冒烟，未在真实 T4 上跑过。

## 代码结构

```
labs/ch01-filtered-sft/
  lab_server.py          # FastAPI：Colab 控制 API、源码、报告与旧步骤兼容
  src/
    colab_mcp.py         # 托管 MCP、Google ADC、runtime 文件代理
    colab_workbench.py   # 本机编排：连接、上传、启动、轮询、取回
    colab_notebook.py    # 生成 .ipynb
    common.py            # 答案抽取 / 判分 / JSONL
    verify.py            # 答案校验的单一入口（可换任务）
    filter.py            # 只留正确样本 + 随机对照
    metrics.py           # pass@K / cover / retention / yield / hard-frontier
    demo.py              # 演示模式预置样本
    prepare_data.py      # 下载并抽样 GSM8K
    prompts.py           # 基座 / Instruct 的提示模板
    model_utils.py       # 基座 / LoRA adapter 加载
    generate.py          # 采样 K 条 + 抽答案 + 可选熵
    train.py             # Transformers Trainer + PEFT LoRA
    infer.py             # 单题推理
  web/                   # 训练台前端（无构建步骤）
  configs/
    default.json         # 1×24GB 主线
    colab-t4.json        # 默认 Colab T4：Qwen2.5-0.5B-Instruct
    colab-t4-1.5b.json   # 可选加大版
    cloudstudio-t4.json  # 历史 Cloud Studio 预设
    cloudstudio-t4-1.5b.json
  scripts/
    run_full_flow.py     # 无头驱动完整多轮流程（远端也用它）
    colab_job.py         # 在 Colab 内安装依赖、起 server、跑 flow
    build_colab_notebook.py # 生成 GitHub 单一源版 .ipynb
    cloudstudio_start.sh # Cloud Studio 起服务
    cloudstudio_run.sh   # 起服务 + 完整流程 + 报告
  COLAB.md               # Google Colab 设置与运行
  notebooks/
    T1-filtered-sft.ipynb # 手动上传到 Colab 的独立训练 notebook
  CLOUD_STUDIO.md        # 历史路线
  tests/
```

工作台调用 `/api/colab/*`；远端 job 调用的仍是 `scripts/run_full_flow.py` 与 `src/*.py`。代码是参考实现，不是黑盒框架——想改验证器、指标或提示模板，直接改 `src/` 后重新运行远端训练。

## 来源与许可

算法与流程参考：

- **RFT**（Yuan et al., 2023）官方代码：<https://github.com/OFA-Sys/gsm8k-ScRel>（无显式许可；只引用流程，不复制代码）
- **RAFT**（Dong et al., 2023）官方代码：<https://github.com/RLHFlow/RAFT>（无显式许可；只引用流程）
- **RAFT++**（Xiong et al., 2025）官方代码：<https://github.com/RLHFlow/Minimal-RL>（Apache-2.0；完整复现主参考）
- **STaR**（Zelikman et al., 2022）官方代码：<https://github.com/ezelikman/STaR>（Apache-2.0；概念参考）
- **ms-swift** 的 RFT 示例：<https://github.com/modelscope/ms-swift>（Apache-2.0；工业配方参考）
- **ReST-EM**（Singh et al., 2023）：未找到官方代码；概念来源。

模型 `Qwen/Qwen2.5-Math-1.5B` 为 Apache-2.0；数据 `openai/gsm8k` 为 MIT。
本目录的代码和训练台是为这本书写的最小实现，**不复制上面无许可仓库的代码**。
完整复现请使用 Minimal-RL 的 `scripts/run_raft.sh` / `scripts/run_raftpp.sh`（8 GPU）。
