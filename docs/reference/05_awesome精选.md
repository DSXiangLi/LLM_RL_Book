# 05 · Awesome 精选：极简最优价值的 8 个仓库

> 版本 v1.0 ｜ 2026-12-15 ｜ 配套 `02_论文选型.md`（论文层）与 `INDEX.md`（大纲）  
> **本文不是又一个收藏夹。** 它回答两个问题：哪些 awesome 值得留（**8 个，其余全部不收**）、留下它**独有的价值**是什么。  
> 所有仓库的 stars / 最近推送 / 许可证均由 GitHub API 当日核实（2026-12-15），非印象值。



---

## 0. 结论先行

| #      | 仓库                                                  | 独有的一句话                                      | 服务的缺口                  |
| ------ | --------------------------------------------------- | ------------------------------------------- | ---------------------- |
| **A1** | **rdi-berkeley/awesome-RLVR-boundary**              | 把「RL 能不能扩展推理边界」的**正反双方**装进同一张表，每条都标了证据等级    | 不同的观点（现有素材里只有正方）       |
| **A2** | **xxzcc/Awesome-Credit-Assignment-in-LLM-RL**       | 信用分配的 **方法决策树 + 失败诊断 + CSV/JSON 数据**，不是论文列表 | 多轮信用分配（M7）             |
| **A3** | **chrisliu298/awesome-on-policy-distillation**      | **工业配方 + 失效模式**两节，且每条有一句话机制                 | 蒸馏层 0 → 1（INDEX §7 缺口） |
| **A4** | **xhwang22/Awesome-Reward-Hacking**                 | reward hacking → 涌现性错位的**独立专题**（含一篇综述）      | 安全与可监控性（INDEX §7 缺口）   |
| **A5** | **RenBing-Sumeru/Awesome-LLM-Reasoning-Data**       | **bilingual 卡片图集**：每篇论文的数据产物与验证器，不是论文索引     | 数据层 0 → 1（M2 只有论文没有数据） |
| **A6** | **opendilab/awesome-RLHF**                          | RLHF 的**完整谱系底图**（含偏好数据、评测、RLAIF）            | 只用来**补漏**，不是教程         |
| **A7** | **TsinghuaC3I/Awesome-RL-for-LRMs**                 | 综述 `2509.08827` 的**官方配套仓库 + Recipes 分仓**    | 主索引的活版本                |
| **A8** | **thinkingmachines.ai/blog/on-policy-distillation** | 一篇**立场明确的一手博客**：什么时候该用 OPD、什么时候会崩           | 一手经验（不是仓库，但价值并列）       |

**存放到哪里**（写入 `docs/reference/` 的落点）：

| 落点                     | 内容                               | 文件                            |
| ---------------------- | -------------------------------- | ----------------------------- |
| 本文件（`05_awesome精选.md`） | 8 个精选的索引、筛选标准、不收名单、重叠检查、使用规则     | —                             |
| `awesome精选/` 子目录（新）    | 每个精选的**摘录卡**（怎么用、摘哪几条、引用边界）      | `awesome精选/A1-…md` … `A8-…md` |
| `INDEX.md`             | 在各模块给对应的精选挂引用行 + §7 缺口表补「已有对应精选」 | 见 `INDEX.md` §3 各模块及 §7       |

**一句话的取舍原则**：**只留「补现有素材的洞」和「提供现有素材没有的观点」的；只罗列论文的一律不收。**

---

## 1. 为什么只留 8 个：筛选标准（先固定，再执行）

awesome 质量参差不齐，问题不在数量，在**价值结构**。按「加进去能多给你什么」拆成六档，只有前三档值得留：**① 新增结构性视角（论战 / 决策 / 诊断）② 新增一手经验（配方 / 失效模式）③ 新增数据载体（CSV/JSON/卡片）**；④ 纯论文清单、⑤ 自动更新的论文流、⑥ 课程大纲型，一律不收。

「优秀」的六个判据，**满足 ≥2 条才进**（与 `02_论文选型.md` §0 的四条准入线同构）：

| #  | 判据            | 为什么                              | 反例（真实）                                                   |
| -- | ------------- | -------------------------------- | -------------------------------------------------------- |
| C1 | **有判断，不只是罗列** | 列表里每一条都写「它修了谁的问题」                | `smiles724/Awesome-LLM-RLVR`：自动更新的论文堆积                   |
| C2 | **有结构化数据**    | 有 CSV/JSON/决策树 → 可以直接喂给场景与自测     | 多数 awesome 只有 Markdown 链接                                |
| C3 | **来自团队或一手作者** | 一手作者才知道坑在哪                       | 个人 fork，0 star，停更半年                                      |
| C4 | **明确活跃**      | 最近 3 个月内有推送                      | `glgh/awesome-llm-human-preference-datasets`：2023-10 后停更 |
| C5 | **许可明确**      | 公开仓库分发要能追溯                       | `thinkwee/AgentsMeetRL`：无 LICENSE → 只引链接，不整表搬            |
| C6 | **填补真实缺口**    | 对得上 `INDEX.md` §7 与论文选型 §5 的缺口清单 | 与既有 54 篇高度重复 = 零收益                                       |

> **反直觉的一条**：一个 **0 star 的仓库** 可以进——`rdi-berkeley/awesome-RLVR-boundary` 只有 94 star，但它的「证据分级」是任何热门仓库都没有的。**star 不是判据，结构才是。**

---

## 2. 逐个：独有价值和「怎么用」

### A1 · rdi-berkeley/awesome-RLVR-boundary —— 「论战表」

- **地址**：<https://github.com/rdi-berkeley/awesome-RLVR-boundary> ｜ 94 star ｜ 2025-12 ｜ 无显式许可（只引链接）
- 是一份**围绕一个争论**的列表：RLVR 能否让模型获得 base model 之外的推理能力。开篇就是 **Skeptical view** 与 **Optimistic view** 两条线并排陈述。
- **独有**：每个条目带标签，划分证据等级——`Pass@k (0→1)`（强证据）、`Pass@k (improved)`（弱证据）、`Controlled Dataset`、`Skepticism` / `Optimism`。**并写明「只看 pass@1 的方法论不再被收录」**。这是对「论文只会说自己有效」这个弊病的直接回应。
- **怎么用**：
  1. 它是第 5 关「熵之谷」**唯一的反方证据来源**（现有素材的 ProRL 只给出正方）；
  2. 可当「`INDEX.md` 7.5 评测」的必读清单；
  3. 可做「锐化还是扩展」的端到端对照实验设计（E4 扩展）。
- **强信号**：「一个 0 star 的仓库也可以进」的最佳样本。

### A2 · xxzcc/Awesome-Credit-Assignment-in-LLM-RL —— 「决策树」

- **地址**：<https://github.com/xxzcc/Awesome-Credit-Assignment-in-LLM-RL> ｜ 238 star ｜ **2026-12-13 更新** ｜ MIT
- 不是「信用分配的论文列表」，而是：**方法分类（token / segment / step / turn / hindsight / critic-free / hierarchical / information-theoretic / implicit）** + **方法决策树**（`method_decision_tree.md`）+ **失败诊断** + **CSV/JSON 数据** + 69 篇综述清单 + 42 篇全文诊断子集。
- **独有**：它是一整套「**该问什么问题 → 该用哪类方法 → 怎么知道诊断对了**」的导航。配 arXiv:2604.09459 的综述。
- **怎么用**：**直接是 M7 的骨架**。把「方法决策树」改写成场景交互（「给定一个任务：单轮？多轮？有 critic？→ 选方法」），把 CSV 做成脑图节点。
- ⚠️ 引用其结构即可，**不建议整张搬运**（题录+摘要都有版权）。

### A3 · chrisliu298/awesome-on-policy-distillation —— 「工业配方 + 失效模式」

- **地址**：<https://github.com/chrisliu298/awesome-on-policy-distillation> ｜ 937 star ｜ 2026-10-06 ｜ 800 entries
- 别人只列论文，它多了两节：**Technical Reports and Industrial Recipes**（工业配方）与 **Stability and Objective Design**（失效模式：不稳定、多样性塌陷、tokenizer 不匹配），并有 **Start Here 快路径**（survey → 基础 → 实践直觉 → 何时崩）。
- 标签体系是**二维**的：By Teacher Type × By Primary Goal。
- **独有**：把「**OPD 什么时候会崩**」这件事写成了目录结构。
- **怎么用**：补 `INDEX.md` §7「RL 后的能力固化」（现状：完全空白）。新增 M8.5「巩固」或并入 M3。
- 同类：`nick7nlp/Awesome-LLM-On-Policy-Distillation`（604 star，更晚更新）可作第二来源。

### A4 · xhwang22/Awesome-Reward-Hacking —— 「专题导航」

- **地址**：<https://github.com/xhwang22/Awesome-Reward-Hacking> ｜ 59 star ｜ 2026-04 ｜ MIT
- 配套综述：《Reward Hacking in the Era of Large Models — Mechanisms, Emergent Misalignment, Challenges》（arXiv:2604.13602）。
- **独有**：把 **reward hacking → 涌现性错位（emergent misalignment）** 单列为一条线，而不是散在 RLHF 的 related work 里。
- **怎么用**：补 `INDEX.md` §7「安全与可监控性」。**第 3 关「奖励工厂」**&#x7684;「作弊路径」素材可以直接从这里取（你已列了 5 条，这里可以找到第 6–10 条）。
- 注意：**它不是替代** `2511.18397`（Anthropic），而是它的**上游索引**。

### A5 · RenBing-Sumeru/Awesome-LLM-Reasoning-Data —— 「数据卡片图集」

- **地址**：<https://github.com/RenBing-Sumeru/Awesome-LLM-Reasoning-Data> ｜ 95 star ｜ 2026-08 ｜ 1285 cards
- **双语**（README_zh.md），每张卡片回答「**这篇论文发布了什么数据对象、由什么验证器判断**」。有 arXiv:2606.02113 配套论文。
- **独有**：把「**数据 + 验证器**」作为一级对象，而不是把论文当一级对象。这正好是 M2/M6 缺的那一层。
- **怎么用**：
  - M2 的「偏好数据 / 有理数数据 / 代码数据」来源清单；
  - M6 的「verifier 五级」可以对照这张卡集校准；
  - 它的「卡片 + 标签」形态可以直接借来当**笔记里的数据卡片**。
- 同类：`glgh/awesome-llm-human-preference-datasets`（396 star）只更新到 2023-10，**停更，不收**。

### A6 · opendilab/awesome-RLHF —— 「谱系底图」

- **地址**：<https://github.com/opendilab/awesome-RLHF> ｜ 4437 star ｜ 2026-05 ｜ Apache-2.0（代码部分可商用，**论文内容仍各自受 arXiv 许可约束**）
- 定位：RLHF 全谱系的**底图**（RLHF / 偏好数据 / 评测 / RLAIF）。
- **它不教你东西**——只做一件事：**当你要确认「我是不是漏了整整一个类别」时，它是检查表**。
- **怎么用**：**只在开新章前扫一遍**，对照 `02_论文选型.md` 的 14 个节点，找不到新类别就关掉。

### A7 · TsinghuaC3I/Awesome-RL-for-LRMs —— 「主索引的活版本」

- **地址**：<https://github.com/TsinghuaC3I/Awesome-RL-for-LRMs> ｜ 2505 star ｜ 2026-11 ｜ 综述 `2509.08827` 官方配套
- 另有独立分仓 `Awesome-RL-Reasoning-Recipes`（**Recipes**，配方），是现大纲里**没有**的一层。
- **怎么用**：`INDEX.md` 里那份 120 页综述是静态的，这个仓库是它的更新源。**但不要通读**——只改你已有节点对应的章节。
- ⚠️ 其中一个子仓 `Awesome-RL-Reasoning-Recipes` 要单独看，确认许可与维护状态后再引用。

### A8 · thinkingmachines.ai/blog/on-policy-distillation —— 「立场明确的一手博客」

- **地址**：<https://thinkingmachines.ai/blog/on-policy-distillation/>
- 它不是仓库，但**价值与 A1–A3 并列**：A3 的 Start Here 把它列为「实践直觉」第一条，称其为「对为什么、什么时候该用 OPD 最清楚的端到端解释」。
- **独有**：一手作者用**自己的话**说「什么时候会崩」。这正是 `02_论文选型.md` 里「二手解读」那一节太薄的部分。
- **怎么用**：作为 M3/M8 的**导览**，配合 A3 一起读。

---

## 3. 不收名单（写清理由，理由本身是教学素材）

| 仓库                                                            | stars          | 最近推送       | 不收的理由                                                      |
| ------------------------------------------------------------- | -------------- | ---------- | ---------------------------------------------------------- |
| `smiles724/Awesome-LLM-RLVR`                                  | 143            | 2026-12-14 | 自动更新的论文堆积，无判断层（C1 不满足）                                     |
| `opendilab/awesome-RLVR`                                      | 377            | 2026-06-01 | 已在 `02_论文选型.md` 收录；按年份+会议罗列，与 RLVR-boundary 重叠且无证据分级       |
| `PaParaZz1/awesome-RLVR`                                      | 0              | 2025-07-03 | 停更 + 0 star（C3/C4）                                         |
| `PKU-Fgx/RLVR-Survey`                                         | 0              | 2025-12-17 | 自述「期末作业小综述」，无维护承诺（C3）                                      |
| `thinkwee/AgentsMeetRL`                                       | 1918           | 2026-11-23 | **无 LICENSE**，不整表搬；只引链接（C5 降级使用）                           |
| `glgh/awesome-llm-human-preference-datasets`                  | 396            | 2023-10-04 | 停更 2 年（C4）                                                 |
| `mbzuai-oryx/Awesome-LLM-Post-training`                       | 2598           | 2026-09    | 综述配套，与 A7 重复（C6）                                           |
| `HHHHHejia/Awesome-AgenticLLM-RL-Papers`                      | 1934           | 2026-06-18 | 纯论文列表，无判断层（C1）                                             |
| `RyanLiu112/Awesome-Process-Reward-Models`                    | 185            | 2026-10    | 与 A2 的 process-reward 节重叠（C6）                              |
| `walkinglabs/hands-on-modern-rl`                              | 5067           | 2026-11    | **不是 awesome**：是 26 章课程 + 14 个 notebook。可作**代码层候选**，不占本文名额 |
| `verl-project/verl` / `OpenRLHF/OpenRLHF` / `huggingface/trl` | 2.4万 / 1万 / 2万 | 活跃         | **代码框架，不是 awesome**；各自已有 P0/P1 论文，属另一类（见 §5）               |

---

## 4. 与现有 54 篇 + 91 份讲义的重叠检查

**重叠不构成否定**——有价值的组合是「现有素材给出结论、awesome 给出**争论与反例**」。逐条对过：

| 精选 | 与现有素材的关系                                                                                   | 判定              |
| -- | ------------------------------------------------------------------------------------------ | --------------- |
| A1 | 现有只有 `2504.13837`（正方的 skeptics 之一）与 ProRL（正方）；**反对 ProRL 的条目、以及 pass@k 之外的指标（cover@τ）是新增** | **净新增**         |
| A2 | 现有 M7 只有 `R11 p.22–35`；信用分配作为一个有决策树的主题，**零覆盖**                                             | **净新增**         |
| A3 | 现有「蒸馏」为 0；`2504.13837` 里一句「distillation 可以引入新推理模式」是唯一线索                                    | **净新增**         |
| A4 | 现有的 `2511.18397` 是其中一篇，不是专题                                                                | **净新增**（新增上游索引） |
| A5 | 现有 M2 只有论文，**没有数据清单**                                                                      | **净新增**         |
| A6 | 与 `02_论文选型.md` 的 14 节点有大量重叠                                                                | **仅查漏**         |
| A7 | 与 `03_综述与延伸` 的 `2509.08827` 是同一件事的静态 vs 动态                                                 | **做 A7 的更新源**   |
| A8 | 现有「二手解读」只有 4 条链接，**没有立场明确的深度博客**                                                           | **净新增**         |

**结论：5 个净新增 + 1 个查漏 + 1 个更新源 + 1 篇博客。** 没有一个是纯重复。

---

## 5. 使用规则（和合规约束一致）

1. **只存链接，不存正文**：8 个条目在仓库里只保留「地址 + 一句话独有价值 + 一条取用指令」。不复制 README 正文，不搬表格、不打包。
2. **引用细则**：引用观点用自己的话复述 + 标 GitHub 路径（参照 `版权与合规说明.md` §四「公开发布」那一栏）。
3. **无许可仓库**（A1、`AgentsMeetRL`）：只在笔记里写「见该仓库的某节」，**不做整表搬运、不做截图**。
4. **分发边界**：这些仓库自己的 README 是它们作者的版权；**awesome 列表里的论文链接仍是 arXiv 链接，不因此获得再分发权**。
5. **维护机制**：每季度核一次 8 个仓库的 stars/推送/许可（本文 §0 的表就是模板）；**任一仓库停更 6 个月 → 移入不收名单**。
6. **新增准入**：想加第 9 个，必须回答两问——「它补了哪个洞（指到 `INDEX.md` §7 或 `02_论文选型.md` §5 的具体行）」「它有没有现有 8 个没有的结构（判断/数据/一手）」。答不出就不加。

---

## 6. 下一步（三件事）

1. **把 A1 的「证据分级」做成第 5 关的一个小交互**——「给三篇论文贴标签：强证据 / 弱证据 / 不算」。这是把「体感 = 已有信念被推翻」用到评测上的最快落地。
2. **把 A2 的决策树改写成 M7 的自测题**——「给定任务形态，选哪种信用分配方法」。
3. **代码层单独立一份清单**（本文不收 `verl`/`TRL`/`OpenRLHF`，因为它们是框架不是 awesome）：候选已核实为活跃的：`huggingface/trl`、`OpenRLHF/OpenRLHF`、`verl-project/verl`、`whitecircle/halo`、`walkinglabs/hands-on-modern-rl`（26 章含 notebook，可作「最小实现链」的来源）。

> **一句话总结**：awesome 的正确用法不是「多收」，而是「**只收那些能让你推翻一条现有结论的东西**」。8 个里，A1 推翻「RL 一定扩展能力」，A3 推翻「蒸馏只是压缩」，A4 推翻「reward hacking 只是小毛病」——**这三条，值得占三个场景。**
