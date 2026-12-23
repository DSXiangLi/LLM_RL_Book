# T1 · 过滤式 SFT 动手训练台

[![Run on Cloud Studio](https://cs-res.codehub.cn/common/assets/icon-badge.svg)](https://cloudstudio.net#https://github.com/DSXiangLi/LLM_RL_Book)

第 1 章「动手训练」环节：亲手跑完**多轮**过滤式 SFT：

```
第 1 轮（基座）：采样 K 条 → 验证 → 过滤（只留正确） → SFT → 评估
第 2 轮（用第 1 轮模型）：重新采样 → 验证 → 过滤 → 继续 SFT → 评估
第 3 轮（用第 2 轮模型）：……
```

默认 `rounds=2`，可配 1–4；探针只跑第 1 轮，随机对照只跑第 1 轮。

训练台只暴露**步骤和参数**。代码在这里，但你不需要先读代码才能开始；
真实训练时也只需要点步骤、调参数、看指标。

## 先跑起来（演示模式）

需要 Python 3.10+。建议用独立的 virtualenv/conda 环境；依赖装进共享环境时，pip 可能提示与其他包的版本冲突。

演示模式不依赖 GPU，也不需要 torch/transformers。它用预置样本模拟每一步，
用来熟悉流程、看板与推理对比；**数据明确标为“预置样本”，不是训练结果**。

```bash
cd labs/ch01-filtered-sft
python -m pip install -r requirements.txt
python lab_server.py --port 8765
```

打开 <http://127.0.0.1:8765>。

演示模式的流程：

1. 在「先猜」里写下 4 个预测（pass@1 / pass@K / 熵 / 保留率）。
2. 依次点「探针 → 采样（推理）→ 验证与过滤 → SFT 训练 → 评估」；也可以点「自动跑完本轮」。
3. 第 1 轮评估完成后点「开始下一轮」：第 2 轮会用第 1 轮的模型重新采样、过滤、继续训练；轮次条和轮次对比表会记录每一轮。
4. 在观测窗看当前轮指标、轮次对比表、训练损失、数据漏斗；在「样本与过滤」里看当前轮样本与判分。
5. 在「模型推理」里选一道题，勾选基座 / 第 1 轮 / 第 2 轮 …，看同一个 prompt 在各轮模型上的回答对比。
6. 点「下载报告」，把当前状态导成 Markdown；再补上三条判断、一个失败、一条边界。

## Cloud Studio 免费 T4（无 GPU 时）

训练台右上角有 **Cloud Studio** 按钮；仓库推送到 GitHub 后，点它会用 Cloud Studio 官方徽标链接打开仓库。
打开后 `.vscode/preview.yml` 会自动安装依赖并在 8765 端口启动训练台，默认用：

- `configs/cloudstudio-t4.json`：`Qwen/Qwen2.5-0.5B-Instruct`，100 训练 / 50 测试 / 50 探针，K=4，2 轮；
- `configs/cloudstudio-t4-1.5b.json`：`Qwen/Qwen2.5-Math-1.5B`，同规模缩小配置，信号更好但更慢。

一次完整流程（自动起服务 + 2 轮 + 报告）：

```bash
cd labs/ch01-filtered-sft
bash scripts/cloudstudio_run.sh
```

免费机时、端口和“不上传 GitHub”的替代做法见 [CLOUD_STUDIO.md](./CLOUD_STUDIO.md)。
Cloud Studio 是会话式云端 IDE，不是 24/7 服务器；机时用完后会自动转按量付费，离开前手动停止。

## 真实训练（1 卡 24GB 目标）

安装训练依赖，并在页面右上角切到「真实训练」：

```bash
python -m pip install -r requirements-train.txt
python lab_server.py --port 8765
```

它会：下载 `Qwen/Qwen2.5-Math-1.5B` 与 `openai/gsm8k`，在训练集上采样 K 条，
用最终答案 exact match 过滤，LoRA SFT，再在测试集上评估。默认参数见
`configs/default.json`：训练 300 题、测试 200 题、K=8、rounds=2、1 epoch、LoRA r=16。

- 首次运行会下载模型和数据，确认磁盘/显存。
- 真实模式每次推理会重新加载模型，第一次较慢；**训练中不要关闭服务器**。
- 如果默认配置没有信号（基座几乎全错 / 全对），先换 Instruct 模型或换 MATH 子集、
  增大 K；具体诊断见报告模板。
- 无 CUDA 时也能跑，但会非常慢。建议至少 1 张 24GB GPU。

## 每一轮在做什么

| 步骤 | 做什么 | 关键要看 |
|---|---|---|
| 先猜 | 运行前写方向预测 | 后面「命中 / 未命中」与差值 |
| 探针 | 抽一小部分题看基座分布 | 有没有“部分会、部分不会”的题 |
| 采样（推理） | 用当前模型对训练集每题采 K 条 | retention（有正确样本的题占比）、yield（正确样本占比） |
| 过滤 | 只留最终答案正确的样本 | 被留下的样本长什么样；parser failure |
| 训练 | 过滤式 SFT；第 1 轮另有随机对照 | 训练损失、样本数、随机对照是否也涨 |
| 评估 | 测试集 pass@1 / pass@K / cover@τ / hard-frontier | 是“更高效利用”还是“扩展边界”；熵是否下降 |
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

演示模式的数字由 `src/demo.py` 的预置样本计算；**不是模型结果**。

**已验证**：演示模式用 HTTP 与 Playwright 跑通多轮全流程（第 1 轮 → 开始下一轮 → 第 2 轮 → 多模型推理）；
`scripts/run_full_flow.py --mode demo` 也跑通了完整 2 轮 + 报告；真实模式的 `prepare_data` / `generate` /
LoRA `train` / `infer`（含 adapter，以及第 2 轮 `--resume-adapter`）用
`hf-internal-testing/tiny-random-LlamaForCausalLM` 在 CPU 上做过机制冒烟。
**未用 Qwen2.5-Math-1.5B 或 Qwen2.5-0.5B-Instruct 跑真实训练**；需要 GPU（本地 1×24GB 或 Cloud Studio T4）验收。

## 代码结构

```
labs/ch01-filtered-sft/
  lab_server.py          # FastAPI：步骤状态机、任务、推理、样本、报告
  src/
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
    cloudstudio-t4.json  # 免费 T4：Qwen2.5-0.5B-Instruct
    cloudstudio-t4-1.5b.json
  scripts/
    run_full_flow.py     # 无头驱动完整多轮流程
    cloudstudio_start.sh # Cloud Studio 起服务
    cloudstudio_run.sh   # 起服务 + 完整流程 + 报告
  CLOUD_STUDIO.md        # 免费 T4 路线
  tests/
```

真实模式调用 `src/*.py`；演示模式不加载模型。代码是参考实现，不是黑盒框架——
想改验证器、指标或提示模板，直接改 `src/` 后重启服务器。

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
