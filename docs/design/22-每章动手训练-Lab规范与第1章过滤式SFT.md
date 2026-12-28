# 22 · 每章动手训练：Lab 规范与第 1 章过滤式 SFT

> 版本 v1.5 ｜ 2026-12-24 ｜ 状态：已实现训练台（多轮 + **Google Colab 远端 T4 路线**；离线测试通过，真实 T4 待验收）；T1 阅读页入口见 `docs/design/24`，远端工作台见 `docs/design/25`。
> 前置：`docs/design/05-交互审查与论文卡片.md`、`docs/design/19-交互实验与验证.md`、`docs/curriculum/01-第1章-好是一个区域而SFT只学到了一组点.md`
> 实现：`labs/ch01-filtered-sft/`（训练台 `lab_server.py` + `web/`）
> 代码来源检索日期：2026-12-22；完整来源与许可见 §3。
> 一句话：**I 系列负责“当场推翻一个信念”，T 系列负责“亲手把这一章的机制跑一遍，拿到自己的数字”。**

> **后续变更**：2026-12-24 起免费云 GPU 路线改为 Google Colab 托管 MCP，Cloud Studio 脚本退为历史备选；工作台不再本地执行训练。当前实现与 API 见 `docs/design/25-Colab-远端训练工作台.md` 与 `docs/reference/Colab-API与MCP.md`。

---

## 0. 决定

1. 新增 `T<n>`（Training Lab）模块，**每章 1 个**；第 1 章为 **T1 · 过滤式 SFT**。
2. T 不是章内交互：**不占每章 3 个 I 的上限**，但计入章节训练时间（第 1 章阅读 4h，T1 另计 2–4h）。
3. T 是真实训练：本地代码 + 报告；不是网页里的滑块演示，也不是“点一下出图”。
4. T1 主线：**1 张 24GB GPU、2–4h、Qwen2.5-Math-1.5B、GSM8K 子集、K=8、可验证评分器、LoRA**。8-GPU 完整复现作为加餐。
5. 首版不把训练运行器接进阅读器：章节只放“训练环节”卡片与说明，代码放 `labs/ch01-filtered-sft/`。**2026-12-23 按 `docs/design/24` 增加 T1 实验视窗**：阅读页只留入口，pipeline / 代码 / 低代码工作台在视窗内；训练运行器仍由 `lab_server.py` 提供，不在阅读器内执行。
6. T1 **不引入 RL / GRPO / PPO，也不训练奖励模型**；只用可验证评分器，保持“过滤式 SFT”的身份。
7. 每个 T 都必须写清「被推翻的信念」「先猜」「对照」「交付物」，不能把“跑通”当成“学会”。
8. **T1 是多轮循环，不是一次性流程**：默认 `rounds=2`；每轮用**上一轮模型**重新采样 K 条 → 验证/过滤 → 从上一轮继续 SFT → 评估；`rounds` 可配 1–4。探针只跑第 1 轮；随机对照只跑第 1 轮。

---

## 1. 与章内交互的分工

| | 章内交互 I | 动手训练 T |
|---|---|---|
| 位置 | 正文中 | 章末 / 独立 `labs/` 目录 |
| 数量 | 每章 ≤3 | 每章 1 |
| 形态 | 网页内模拟、滑块、先猜后看 | 本地代码、真实训练、真实评测 |
| 时长 | 1–5 分钟 | 2–4 小时 |
| 算力 | 不需要 | 1 张 GPU（目标） |
| 目的 | 推翻一个已有信念 | 把机制跑一遍，拿到自己的数字 |
| 交付 | 无 | 代码 + 报告 |
| 计数 | 占 3 个交互名额 | 不占；另计训练时间 |

**为什么分开**：第 1 章已有 I1–I3（[design/19](19-交互实验与验证.md) 的读者验证也还没结束）。“一章最多 3 个交互”这条规则不应该被“训练环节”绕开，也不应该把训练压成 5 分钟的滑块。T 是另一层：它既不是交互，也不是阅读，而是一份**可复现的训练作业**。

---

## 2. 每章一个 T 的通用模板

后续章节的 T 先行遵守这四条；T1 是第一个实例。

1. **一个中心机制**：一章只训练这一章最核心的机制，不把后面的章提前塞进来。第 1 章是过滤式 SFT，就不碰 PPO / GRPO。
2. **先猜再跑**：运行前写 3–5 条可检验预测（方向 + 理由），运行后逐条标注：被证实 / 被推翻 / 没测到。
3. **至少一个对照**：防止把“多训练了”误读成“方法有效”。常用对照：随机过滤、等量人类示范、等量数据、无过滤。
4. **一份报告**：配置、数字、图、一个失败、一条边界。**不按准确率高低打分**，按证据是否支持结论、失败是否被诊断打分。

T 的准入线：

- 不跑代码，只读文字能得到同一个结论吗？能 → 不叫 T，降为正文/静态图。
- 跑完只会得到“变好了”一个结论吗？是 → 缺对照或指标，重做。
- 能在 1 张消费级 / 单卡 GPU、4 小时内完成主线吗？不能 → 降级为“加餐”，主线另找最小版本。
- 数据、模型、参考代码的许可明确吗？不明确 → 只给链接，不复制。

---

## 3. 代码来源调查：过滤式 SFT 的完整实现

检索日期 2026-12-22。这里区分“论文官方代码”和“工程上完整可跑的流水线”。

| 论文 / 项目 | 仓库 | 许可 | 栈 / 规模 | 对 T1 的用途 |
|---|---|---|---|---|
| **RFT**（Yuan et al. 2023）`2308.01825` | [OFA-Sys/gsm8k-ScRel](https://github.com/OFA-Sys/gsm8k-ScRel) | **无显式许可** | PyTorch，LLaMA 7B–70B，8–32 GPU，旧 `transformers` | 官方 RFT 流程：生成 → 收集正确推理路径 → SFT；只作历史与流程参考，不复制代码 |
| **STaR**（Zelikman et al. 2022）`2203.14465` | [ezelikman/STaR](https://github.com/ezelikman/STaR) | Apache-2.0 | JAX / TPU，GPT-J 6B，2022 年代码 | 自举推理、rationale 过滤与 rationalization；不要求跑通，作概念参考 |
| **ReST-EM**（Singh et al. 2023）`2312.06585` | 未找到官方代码 | — | 论文 | “生成 → 过滤 → 微调 → 重复”的迭代式过滤 SFT；概念来源 |
| **RAFT**（Dong et al. 2023）`2304.06767` | [RLHFlow/RAFT](https://github.com/RLHFlow/RAFT) | **无显式许可** | vLLM + Axolotl + FastChat；奖励模型打分；8 GPU | 官方 RAFT：生成 → 奖励排序 → SFT；只作参考，不复制代码 |
| **RAFT++**（Xiong et al. 2025）`2504.11343` | [RLHFlow/Minimal-RL](https://github.com/RLHFlow/Minimal-RL) | **Apache-2.0** | 基于 verl；Qwen2.5-Math-1.5B；8 GPU；`run_raft.sh` / `run_raftpp.sh` | **完整复现的主参考**：同一篇论文、同一个算法，含 RAFT 与 RAFT++ 对照 |
| **ms-swift RFT** | [modelscope/ms-swift](https://github.com/modelscope/ms-swift)（示例：`examples/train/rft/rft.py`，检索到 commit `0b1ecca`） | **Apache-2.0** | 采样 + ORM math + Qwen2.5-Math-PRM-7B + SFT/DPO；8 GPU | **工业配方参考**：ORM/PRM 过滤、迭代、评估；不直接用于 T1 主线 |
| **SFT 组件** | [huggingface/trl](https://github.com/huggingface/trl) | Apache-2.0 | PyTorch / Transformers | T1 的 SFT 训练底座；过滤循环自己写 |

**结论**：

- **有完整代码，但没有一个是“1 卡教学版”**。RFT / RAFT / RAFT++ / ms-swift 都默认 8 卡、7B 级或更重的依赖；STaR 还停在 JAX/TPU 时代。
- **T1 不直接套框架**：直接跑 Minimal-RL 会变成“装环境 + 改配置”，看不到过滤循环本身。第 1 章要的是把 `生成 → 验证 → 过滤 → SFT → 评估` 这五步看明白，所以 T1 写一个最小实现，算法对齐 RFT / RAFT，**完整复现放到加餐**。
- **无许可的仓库只引链接与概念**：`gsm8k-ScRel`、`RLHFlow/RAFT` 不复制代码；`Minimal-RL`、`ms-swift`、`STaR` 是 Apache-2.0，可以在署名前提下参考。
- **模型 / 数据许可**：`Qwen2.5-Math-1.5B` 为 Apache-2.0（模型卡 2026-12-22 核实）；`openai/gsm8k` 为 MIT。实施前再复核一次。
- **完整复现的入口**：Minimal-RL 的 `scripts/run_raft.sh`（vanilla RAFT）与 `scripts/run_raftpp.sh`（RAFT++）；ms-swift 的 RFT 脚本。两者都放在“加餐 / 第 2 章对照”里，不塞进第 1 章主线。

> 检索说明：以上 stars / 许可 / 路径是 2026-12-22 的快照；仓库会迁移，实施前按仓库当前状态复核。`modelscope/ms-swift` 的示例在 `examples/` 下经历过多轮重构，引用时以当时的 commit 或当前路径为准。

---

## 4. T1 · 过滤式 SFT：目标与要推翻的信念

**目标**：亲手跑完多轮循环（默认 2 轮）

```
第 k 轮（k=1 从基座；k>1 从第 k-1 轮模型）：
采样（K 条） → 验证（可验证评分器） → 过滤（只留正确） → SFT → 评估
        ↑                                                      │
        └──────────────── 第 k+1 轮用这个模型重新采样 ←─────────┘
```

拿到自己的 `pass@1 / pass@K / cover@τ / 熵 / 数据保留率`，并用它回答第 1 章 §6 留下的问题：**“好区域”是被扩大了，还是被更高效地利用了？**（[第 1 章](../curriculum/01-第1章-好是一个区域而SFT只学到了一组点.md)）

**要推翻的信念（写进实验开头）**：

> “过滤式 SFT 只是把模型已经会的重复训练一遍；多过滤几轮，能力边界自然会扩开。”

实验真正要看的不是“有没有涨点”，而是：

- 过滤后，`pass@1` 与 `pass@K` 是否同向变化？
- **hard-frontier**（基座 `pass@K=0` 的题）有没有被拉进来？
- 生成多样性与熵是上升还是下降？
- 哪些题能贡献训练样本，哪些题永远贡献 0？

**先猜（运行前必须写，允许猜错）**：

1. `pass@1`：上升 / 持平 / 下降？
2. `pass@K`：上升 / 持平 / 下降？hard-frontier 上的 `pass@K` 会变吗？
3. 熵 / 多样性：上升还是下降？
4. 训练集里，有多大比例的题至少有一个正确样本？全错题占多少？

**与章节的挂接**：

- 第 1 章 §3.3 的第三个表格行（过滤式 SFT）→ 指向 T1。
- 第 1 章 §9 的 H2（多轮过滤后 `pass@k` 先升后平、熵下降）→ T1 直接测这条。
- 第 1 章 §6 的开放问题 → T1 给出第一份“自己的数字”。
- 第 2 章 §2.4 / §2.5 / §3.5 → 用 T1 的结果做对照；不再只是引论文。
- **A1 的方法论落地**：`pass@K`、hard-frontier（`pass@K=0` 子集）、`cover@τ`、证据分级——从“第 1 章要不要放”变成“T1 的评估协议”（见 [A1-RLVR-boundary.md](../reference/awesome精选/A1-RLVR-boundary.md)）。

---

## 5. T1 的实验设定

| 项 | 默认 | 理由 / 备注 |
|---|---|---|
| 模型 | `Qwen/Qwen2.5-Math-1.5B`（base） | Apache-2.0；Minimal-RL 同款起点；base 更适合观察 SFT 改变。格式不稳时换 `Qwen2.5-Math-1.5B-Instruct`；显存不够换 0.5B |
| 数据 | `openai/gsm8k` `main`；训练 300 题、测试 200 题 | MIT；比 MATH 容易、模型更容易有“部分会、部分不会”的信号；固定随机种子抽子集 |
| 采样 | 每 prompt `K=8`，`temperature=0.8`，`top_p=0.95`，`max_new_tokens=512` | 兼顾多样性与可验证；K=4 可降算力，K=16/64 做扩展 |
| 验证器 | 抽取最终数字，exact match | 测试集用 `####` 或 `\boxed{}`；抽取器要有单元测试；记录 parser failure |
| 训练 | LoRA：`r=16`、`alpha=32`、`lr=1e-4`、1–2 epoch、`max_len=1024`、`bf16`、gradient checkpointing | 1 卡可跑；0.5B 可试全参；prompt token 不计 loss |
| 迭代 | `rounds=2`；可配 1–4 | 每轮用上一轮模型重新采样；探针只第 1 轮；随机对照只第 1 轮 |
| 对照 | 基座 / 过滤式 SFT / 随机过滤（等量）必做；等量人类示范 SFT 选做 | 随机过滤控制“只是多训了”；人类示范控制“数据来源的变化” |
| 指标 | `pass@1`、`pass@K`、`cover@τ`、hard-frontier、retention、yield、平均 token 熵、平均长度、parser failure；`self-BLEU` 选做 | 见 §6 的定义；`pass@K` 用无偏估计量 |
| 种子 | 42；数据和采样固定 | 小样本有噪声；报告一个种子即可，注明未测方差 |
| 算力 | 1×24GB，约 2–4h（A100）；4090/A10 约 4–6h；0.5B 更快 | 以实测为准；主线不要求 8 卡 |
| 加餐 | Minimal-RL 的 8-GPU `run_raft.sh` / `run_raftpp.sh` | 完整复现 RAFT/RAFT++，留到第 2 章或有余力时 |

**不选什么**：

- 不训练奖励模型 → 这不是第 1 章的内容，会提前变成第 6 章。
- 不用 GRPO / PPO → 第 2 章才讲；T1 只做过滤。
- 不用奖励模型做过滤 → 用可验证评分器；否则实验问的是“RM 质量”，不是“过滤式 SFT 本身”。
- 不在测试集上挑题 → 训练集可以按 `pass@K` 诊断，测试集必须固定。

**如果默认配置没有信号**（常见）：先看 §8 的“没有提升怎么办”，再决定换模型、换数据难度、增大 K 或换 prompt 模板。

---

## 6. 学员要做的步骤

| # | 做什么 | 产出 | 必须亲手写的部分 |
|---|---|---|---|
| 0 | **先猜** | `report.md` 的「预测」一节 | 4 条预测 + 每条的理由 |
| 1 | **探针**：基座在 100 题上跑 `K=8`，看 `pass@K` 分布 | `probe.json` | 判断：有没有“部分会、部分不会”的题；没有就换模型/数据/K |
| 2 | **生成**：对训练集每题采 K 条 | `samples.jsonl` | 确认 prompt 模板、温度、截断、答案格式 |
| 3 | **验证与过滤**：抽取答案 → 判对错 → 只留正确 | `accepted.jsonl`、`retention/yield` | **`extract_answer`、`is_correct`**；至少 10 条人工抽查；记录 parser failure |
| 4 | **SFT**：在 accepted 上训练；做随机过滤对照 | `ckpt/`、训练日志 | 只在回答 token 上算 loss；固定随机种子 |
| 5 | **评估**：基座 vs 过滤式 vs 随机过滤；测试集 + hard-frontier | `metrics.json`、图 | **`compute_pass_at_k`、`cover_at_tau`、`entropy`** |
| 6 | **下一轮**：用上一轮模型重新生成、过滤、继续训练；默认到第 2 轮，可配到 4 | 每轮指标 | 对比“第 k-1 轮 vs 第 k 轮”；看 `pass@K` / 熵 / hard-frontier 是否还在动 |
| 7 | **报告** | `report.md` | 预测 vs 结果；3 条判断；1 个失败；1 条边界 |

**指标定义**（写进 `src/metrics.py`，先写单元测试）：

- `pass@k`：每题采样 n 条，c 条正确；`1 - C(n-c, k) / C(n, k)` 的无偏估计。报告 `k=1,4,8`。
- `cover@τ`：题目中“至少 τ 比例采样正确”的占比。默认 `τ=0.5`，可加 `τ=1.0`。
- `retention`：至少有一条正确样本的 prompt 占比。
- `yield`：正确样本数 / 总采样数。
- `hard-frontier`：基座 `pass@K=0` 的测试题子集；报告训练前后在这个子集上的 `pass@K`。
- `entropy`：用生成返回的 logits 计算每个生成 token 的熵，再在 token 上平均；固定一组测试题与采样参数。
- `self-BLEU`：选做；按题对 K 条样本算自 BLEU，再平均。
- `parser failure`：无法抽出最终答案的比例；它可能直接伪装成“模型不会”。
- `length`：平均回答 token 数；注意长度膨胀。

**对照的解释**：

- **随机过滤**：在上一步的所有样本中随机保留与正确样本同样数量；训练同样的步数。若它也能“涨”，说明你测到的是“多训练了模型自己生成的数据”，不是过滤的正确性。
- **等量人类示范 SFT（选做）**：用 GSM8K 的原始解答训练，再把样本数对齐。若过滤式超过它，才说明“模型自己的正确样本”有额外价值；否则可能只是数据量/格式差异。
- **无过滤（选做）**：把所有样本（含错误）都训；通常会把模型拉坏，作为反例。

---

## 7. 代码布局与命令

```
labs/ch01-filtered-sft/
  lab_server.py          # FastAPI：Colab 控制 API + 旧步骤状态机 / 报告
  README.md
  COLAB.md               # Google Colab 设置与运行
  requirements.txt       # 控制台（Web + Google ADC）
  requirements-train.txt # 真实训练（torch/transformers/datasets/peft）
  configs/default.json
  configs/colab-t4.json  # Colab 免费 T4 默认预设
  web/                   # 训练台前端（无构建步骤）
  src/
    colab_mcp.py         # 托管 MCP + runtime 文件代理
    colab_workbench.py   # 本机 Colab 编排
    colab_notebook.py    # 生成 .ipynb
    prepare_data.py      # 下载 GSM8K、抽子集、固定种子
    prompts.py           # 模板 / chat template
    model_utils.py       # 基座 / PEFT adapter 加载
    generate.py          # HF generate，返回文本；可选 token 熵
    verify.py            # 答案抽取 / 判分入口
    filter.py            # 只留正确样本 + 随机对照
    metrics.py           # pass@K / cover@τ / retention / yield / hard-frontier
    train.py             # Transformers Trainer + PEFT LoRA（默认）
    infer.py             # 单题推理
    demo.py              # 演示模式预置样本
  scripts/
    run_full_flow.py     # 远端 / 本地共用的多轮流程
    colab_job.py         # 在 Colab 内安装依赖、起 server、跑 flow
  tests/
    test_verify.py
    test_metrics.py
  report_template.md
```

- 主线只保留“最小实现”：① 生成 ② 验证 ③ 过滤 ④ SFT ⑤ 评估。读一遍 `src/` 应该能在一顿饭时间内看完。
- **本版是参考实现**：`verify.py`、`filter.py`、`metrics.py` 已实现并有单测；学员若想动手，可把这三个文件的核心函数挖空后自己补。
- 演示模式就是 smoke：不加载模型，用预置样本验证整个前端与状态机；真实模式有 `--smoke` 参数可缩小数据（脚本级）。
- Colab 结果写到本机 `runs/colab/`，远端文件在 `/content/t1/<run_id>/`；`models/`、`data/`、`runs/` 不入库。模型和数据只通过脚本下载。
- 参考实现：
  - Minimal-RL 的 `run_raft.sh` / `run_raftpp.sh`（完整复现，8 GPU）。
  - ms-swift 的 RFT 脚本（ORM + PRM，工业配方）。
  - TRL `SFTTrainer`（训练组件参考；本实验用 Transformers Trainer + PEFT，少一层版本耦合）。
  - 不复制无许可仓库的代码；如参考 Apache-2.0 代码，保留署名与许可说明。

**README 必须写清**：演示/真实模式、环境、显存、预计时长、如何下模型/数据、如何切换模式、如何交报告、没有 GPU 时能做什么。

---

## 8. 验收：什么算完成

**完成不是“准确率必须涨”。** 完成是：

- [ ] 端到端跑通：从下载数据到 `metrics.json`，固定种子，命令可复现。
- [ ] `verify.py` / `metrics.py` 的单元测试通过；parser failure 有记录。
- [ ] 至少有 **基座 / 过滤式 / 随机过滤** 三组结果。
- [ ] 报告里有运行前预测，并逐条标注“证实 / 推翻 / 没测到”。
- [ ] 至少测了 `pass@1`、`pass@K`、`cover@τ`、`entropy`、hard-frontier 中的四项。
- [ ] 至少有一个**失败或意外**，并给出诊断（不是“代码跑完了”）。
- [ ] 能回答下面五个问题。

**五个必答**：

1. 过滤后，训练题里有多少 prompt 真的贡献了样本？全错 / 全对题各占多少？
2. `pass@1` 和 `pass@K` 是否同向？hard-frontier 有没有移动？
3. 熵 / 多样性怎么变？训练 loss 和质量的走势是否一致？
4. 你看到的最大失败是什么：没有信号、parser、全对题、答案捷径、过拟合，还是数据泄漏？
5. 这对第 1 章的 F1–F4 和第 2 章的问题意味着什么？

**预期方向**（方向，不是保证；小模型 / K=8 可能不显著）：

- RFT 原报告：k=100 时 7B 在 GSM8K 上从 SFT 的 35.9 提到 41.7（`maj1@1`；见 RFT 官方 README 表）。你的 K=8、1.5B 不等价于这个设置，**不要拿它当验收线**。
- RAFT++：只训正样本会更快收敛，但会更早出现熵坍缩；差距主要在后期与探索上（[Minimal-RL](https://github.com/RLHFlow/Minimal-RL) README）。
- ReST-EM：迭代可以继续提升，但需要正确的过滤与足够的采样。
- **一个漂亮的结果**：`pass@1` 上升、`pass@K` 基本不动或下降、hard-frontier 没动、熵下降——这就是“更高效地利用已有区域”，不是“把区域扩大了”。这正好接第 2 章 §3.5 的争论。

**没有提升怎么办**（按顺序查）：

1. retention / yield 是否太低（基座几乎不会，或 parser 坏了）？
2. 是否大量全对题（没有学习信号）或大量全错题（没有正例）？
3. 训练样本数是否太少、epoch / lr 是否不合适？
4. 测试集是否被污染（模型预训练见过）？
5. 换 Instruct 模型 / 换更难的 MATH 子集 / 增大 K 后重做。
6. 以上都正常仍不涨 → 如实报告，并对照 RAFT++ 的熵坍缩解释。

---

## 9. 对现有文档的改动（批准后）

1. `docs/curriculum/01-第1章-好是一个区域而SFT只学到了一组点.md`
   - 头部课时：`4h` → `4h + 动手训练 2–4h`。
   - §3.3 第三行表 → 加“完整实验见章末 T1”。
   - §9 H2 → 加“测法见章末 T1”。
   - 新增章末节「动手训练 T1 · 过滤式 SFT」（当前为 §7），只放卡片：目标、被推翻的信念、先猜、必做步骤、交付物、链接到 `labs/ch01-filtered-sft/`。
2. `docs/curriculum/00-课程总纲.md`
   - 新增硬规则：**每章 1 个 T，不占 3 个 I**；总课时表加“训练 Lab”一列或脚注。
   - 后续章节模板加 T。
3. `docs/design/19-交互实验与验证.md` / `docs/design/05-交互审查与论文卡片.md`
   - 明确“I 与 T 分开”；T 不计入 3 个交互。
4. `AGENTS.md`
   - 目录结构加 `labs/`；命令加 `cd labs/ch01-filtered-sft`；分工边界补“T 的代码/许可”。
5. `docs/reference/05_awesome精选.md`
   - 在 A1 的「怎么用」中补一句：hard-frontier / cover@τ 已落入 T1 的评估协议（不改 A1 正文）。
6. 第 2 章
   - §2.4 / §2.5 / §3.5 引用 T1 的结果，不再只引论文。
7. 应用
   - 首版不改 `app/learning-core`；只改章节 Markdown 与 `labs/`。Lab 面板以后另做。

---

## 10. 已确认

- 第 1 章默认模型/数据：**Qwen2.5-Math-1.5B + GSM8K 300/200**（演示模式用 8/4 题预置样本）。
- T 为**必做**；第 1 章阅读 4h，T1 另计 2–4h（1×24GB GPU 目标）。
- T1 默认 `rounds=2`，可配 1–4；探针与随机对照只跑第 1 轮。
- 已实现 `labs/ch01-filtered-sft/` 训练台与第 1 章章末入口（当前 §7）。
- 主线模型仍是 `Qwen2.5-Math-1.5B + 300/200/K=8`；Colab 免费路线单独提供 `configs/colab-t4.json`（0.5B，100/50/50，K=4，2 轮）与 1.5B 版，不替换主线实验设定。

## 11. 训练台前端（v0.4，多轮 + Google Colab 远端）

> 2026-12-23 简化（以 `docs/design/24` 为准）：工作台去掉先猜、指标卡、训练曲线、数据漏斗、样本浏览、模型推理，只保留训练步骤、参数、每轮结果表、日志；下面表格里的旧工作台组件为历史描述。
> **2026-12-24 起**：训练执行迁到 Google Colab 托管 MCP，工作台不再在本地跑步骤；右侧改为连接 / Notebook / 远端运行 / 参数 / 结果 / 日志。当前结构以 `docs/design/25` 和 `docs/reference/Colab-API与MCP.md` 为准，下面的本地模式 / 旧组件表只作历史记录。

**位置**：`labs/ch01-filtered-sft/lab_server.py` + `web/`；不嵌入阅读器，章节章末给一个本地入口（当前 §7）。

**为什么是独立本地服务**：训练要调用 Python/PyTorch，阅读器不承担训练运行时；训练台与章节解耦，
可以先在演示模式把实验设计跑顺，再在 GPU 机器上切到真实训练。首版不把训练运行器塞进 DSH 插件。

**页面结构**（对应「只暴露训练步骤、参数」）：

| 区域 | 暴露什么 | 不暴露什么 |
|---|---|---|
| 训练步骤 | 先猜 / 探针 / 采样（推理）/ 验证过滤 / SFT / 评估，以及每步状态；第 k / N 轮与起点模型 | 代码、命令行、内部文件 |
| 轮次 | 「开始下一轮」；每轮采样 / 保留 / pass@1 / 熵 / loss 的轮次对比 | 代码 |
| 参数 | 模型、数据、K、温度、LoRA r / lr / epochs、seed、随机对照、设备 | 代码 |
| 观测窗 | pass@1 / pass@K / cover@τ / hard-frontier / retention / yield / 熵 / parser failure；轮次对比；训练损失；数据漏斗 | 原始日志以外的内部状态 |
| 样本与过滤 | 每条模型回答、抽取答案、判分；按训练/测试/过滤后/随机对照切换；分页 | 训练代码 |
| 模型推理 | 选题目或自定义题；基座 / 第 1 轮 / 第 2 轮 …；K 条；温度；逐条回答、抽取答案、判分 | 模型内部张量 |
| 实验记录 | 先猜、运行 ID、日志、报告下载 | 代码 |

**历史本地模式（工作台已不暴露）**：

- **演示模式**：不加载模型，用 `src/demo.py` 的预置样本演示步骤、指标和推理对比；
  页面明确标注「预置样本」，不会伪装成训练结果。
- **真实模式**：`src/prepare_data.py` 一次 → 每轮 `src/generate.py`（第 1 轮基座；第 k 轮用 R{k-1}）
  → 服务器调用 `src/verify.py` / `src/filter.py` 生成 accepted / random（random 只第 1 轮）
  → `src/train.py`（第 1 轮从基座；第 k 轮 `--resume-adapter R{k-1}`）→
  `src/generate.py`（测试集；第 1 轮另生成 base test）+ `src/metrics.py` 计算指标；
  单题推理由 `src/infer.py` 执行。训练与推理由服务器以子进程执行并收集日志/指标。
  需要 `requirements-train.txt`；无 GPU 也能跑但很慢。

**状态机与安全**：

- 步骤只按顺序运行；服务端检查依赖，不能跳过「先猜 → 探针」。
- 评估完成后才可「开始下一轮」；下一轮保留探针结果，重置生成/验证/训练/评估，并从上一轮 checkpoint 继续。
- 改参数或切换模式会清空实验进度（保留先猜），防止数字与配置不一致。
- 真实模式的模型加载/推理在子进程中；训练中不阻塞服务器状态查询。
- 训练台只写入 `runs/current/` 与 `data/`，两者都在 `.gitignore` 中。

**Google Colab 免费 T4 路线（v0.4，当前）**：

- 本机 `lab_server.py` 是控制面：生成 notebook、上传源码 / 参数、通过托管 MCP 启动远端后台 job、用 runtime 文件接口轮询并回传状态 / 报告 / 日志。
- 认证走 Google ADC / 用户 OAuth，一次性 `gcloud auth application-default login` 并设置 quota project；详细步骤见 `labs/ch01-filtered-sft/COLAB.md`。
- 两个预设：`configs/colab-t4.json`（`Qwen2.5-0.5B-Instruct`，默认免费 T4 档）和 `configs/colab-t4-1.5b.json`（`Qwen2.5-Math-1.5B`，更慢、信号更好）。
- 托管 MCP 没有 `create_notebook` 工具；工作台生成标准 `.ipynb` 并随源码上传。浏览器版 `colab-mcp` 需要已打开的标签页，不用于无人值守训练。
- `execute_code` 单次最长 600 秒；训练在远端后台跑，本机只为启动 / 停止等短操作调用它。
- 产物落本机 `runs/colab/<run_id>/`；模型权重留在 Colab。训练结束不会自动删除 runtime；释放需用户在页面显式操作。
- Cloud Studio 脚本与 `CLOUD_STUDIO.md` 保留为历史备选，退出工作台 UI。

**已验证**：

- 本机 30 项测试通过：MCP JSON / SSE / 工具错误、runtime 文件上传下载与 Range、T4 spec 选择、runtime 复用 / 创建 / 释放、notebook 与源码 tarball、手动上传版 notebook、用假 Colab 服务跑完整本地编排与停止。
- 工作台在无头 Chromium 下无 JS 报错；无 Google 凭据时显示认证设置，不伪装成已连接。
- 旧本地实现仍保留：`run_full_flow.py --mode demo`、演示状态机与 CPU tiny-model 机制冒烟曾通过。
- **真实 ADC 登录、T4 runtime 创建、Colab 内 GPU 训练和真实结果回传尚未验收**；需要 Google 账号在本机按 `COLAB.md` 验收。

**仍未做**（下一版）：

- 真实 Colab T4 的多轮端到端 GPU 验收（含 1.5B/0.5B 显存/时长实测、LoRA 合并、真实熵）。
- 真实 Colab 的训练日志 / 结果 / notebook 回传验收与掉线恢复测试。
- 章节阅读器里的 Lab 面板（现在只是章末的入口链接）。
- 以 Minimal-RL 为参照的第 2 章对照实验（T2 候选）。

## 12. 仍未做 / 验收清单

- [ ] 真实 Colab GPU 上跑通 T1（多轮）：默认 100/50/50、K=4、2 轮；记录耗时与显存。
- [ ] 真实模式下 `pass@K` / `hard-frontier` / 熵的数值与 RAFT++ 方向是否一致。
- [ ] 第 1 章章末 T1 入口与 `00-课程总纲` 的每章 T 规则接入后的页面验收。
- [ ] Colab T4 实际验收：连接 → 0.5B 两轮 → 下载报告 / 日志 / notebook → 记录报告与耗时。
- [ ] 第 2 章 T2：过滤式 SFT vs GRPO 的对照（Minimal-RL）。
