# 课程讲义完整索引

> 最后更新：2026-12-11
> **本文件回答一个问题：每门课的每一讲，本地有没有、在哪、缺什么。**

---

## 总览

| 课程 | 学期 | 总讲次 | 本地有 | 缺口 |
|---|---|---|---|---|
| **Stanford CS336** | Spring 2025 | 17 讲（+2 guest 无课件） | **17** | 0 |
| **Stanford CS224R** | Spring 2026 | 17 讲 | **17** | 0 |
| **UC Berkeley CS285** | Spring 2026 | 25 讲 | **25** | 0 |
| **MIT 6.S191** | 2025/2026 | 9 讲 | **9** | 0 |
| **RLHF Book** | 2026 版 | 14 章 | **14** | 0 |
| **作业** | — | 9 份 | **9** | 0 |
| 合计 | | | **91 份 PDF + 9 讲源码** | |

> 2026-12-11 之前的版本只收了「RL 相关」的片段（27 份），已全部补齐为完整课程。补的内容见本文件各节。

---

## 一、Stanford CS336 · Language Models From Scratch

课程主页：https://stanford-cs336.github.io/spring2025/

**重点**：L15 / L16 / L17 是 RL 三部曲，其余是理解系统层（并行、rollout、推理）的背景。

| 讲次 | 主题 | 文件 | 形态 |
|---|---|---|---|
| L1 | Overview, Tokenization | `Stanford/CS336_executable_slides/lecture_01.py` | 源码 |
| L2 | PyTorch, Resource Accounting | `Stanford/CS336_executable_slides/lecture_02.py` | 源码 |
| L3 | Architectures, Hyperparameters | `Stanford/CS336_L03_Architectures.pdf` | PDF 51 页 |
| L4 | Mixture of Experts | `Stanford/CS336_L04_Mixture_of_Experts.pdf` | PDF |
| L5 | GPUs, TPUs | `Stanford/CS336_L05_GPUs_TPUs.pdf` | PDF |
| L6 | Kernels, Triton | `Stanford/CS336_executable_slides/lecture_06.py` | 源码 |
| L7 | Parallelism Basics | `Stanford/CS336_L07_Parallelism_Basics.pdf` | PDF |
| L8 | Parallelism | `Stanford/CS336_executable_slides/lecture_08.py` | 源码 |
| L9 | Scaling Laws Basics | `Stanford/CS336_L09_Scaling_Laws_Basics.pdf` | PDF |
| L10 | Inference | `Stanford/CS336_executable_slides/lecture_10.py` | 源码 |
| L11 | Scaling Details | `Stanford/CS336_L11_Scaling_Details.pdf` | PDF |
| L12 | Evaluation | `Stanford/CS336_executable_slides/lecture_12.py` | 源码 |
| L13 | Data (Sources, Datasets) | `Stanford/CS336_executable_slides/lecture_13.py` | 源码 |
| L14 | Data | `Stanford/CS336_executable_slides/lecture_14.py` | 源码 |
| **L15** | **Alignment – SFT/RLHF** | `Stanford/CS336_L15_Alignment_SFT_RLHF.pdf` | PDF 65 页 |
| **L16** | **Alignment – RL / RLVR** | `Stanford/CS336_L16_Alignment_RL_RLVR.pdf` | PDF 61 页 |
| **L17** | **Alignment – RL（Percy Liang）** | `Stanford/CS336_executable_slides/lecture_17.py` | 源码 19 页 |
| L18 | Guest: Junyang Lin (Qwen) | — | **无课件** |
| L19 | Guest: Mike Lewis (Meta) | — | **无课件** |

**9 讲执行式讲义怎么读**：见 `Stanford/CS336_executable_slides/README.md`。在线渲染地址：

```
https://stanford-cs336.github.io/spring2025-lectures/?trace=var/traces/lecture_17.json
```

> L17 是 2026-12-11 补的关键一讲：和 L15/L16 同属对齐线，但讲的是 RL 的理论动机与失败模式，是 M2/M4 关卡的直接素材。

**作业**：`作业/CS336_A5_Alignment_RL.pdf`

---

## 二、Stanford CS224R · Deep Reinforcement Learning

课程主页：https://cs224r.stanford.edu/

**重点**：L03–L10 是 RL 基础到 LLM 应用的完整链路，M2/M4/M5 的主线。

| 讲次 | 主题 | 文件 |
|---|---|---|
| L01 | Intro + MDPs & Imitation | `Stanford/CS224R_01_Intro_MDPs.pdf` |
| L02 | Imitation Learning | `Stanford/CS224R_02_Imitation_Learning.pdf` |
| **L03** | **Policy Gradients** | `Stanford/CS224R_03_Policy_Gradients.pdf` 29 页 |
| **L04** | **Actor-Critic** | `Stanford/CS224R_04_Actor_Critic.pdf` 37 页 |
| L05 | Off-Policy Actor Critic | `Stanford/CS224R_05_OffPolicy_Actor_Critic.pdf` |
| L06 | Q-Learning | `Stanford/CS224R_06_Q_Learning.pdf` |
| L07 | Offline RL | `Stanford/CS224R_07_Offline_RL.pdf` |
| **L08** | **Reward Learning** | `Stanford/CS224R_08_Reward_Learning.pdf` 31 页 |
| **L09** | **RLHF / Preference Optimization** | `Stanford/CS224R_09_RLHF_Preference_Optimization.pdf` 61 页 |
| **L10** | **RL for LLMs: Reasoning**（Noam Brown） | `Stanford/CS224R_10_RL_for_LLMs_Reasoning.pdf` 42 页 |
| L11 | Model-Based RL | `Stanford/CS224R_11_Model_Based_RL.pdf` |
| L12 | Multi-Task & Goal-Conditioned RL | `Stanford/CS224R_12_MultiTask_GoalConditioned.pdf` |
| L13 | Meta-RL | `Stanford/CS224R_13_Meta_RL.pdf` |
| L15 | Hierarchical RL | `Stanford/CS224R_15_Hierarchical_RL.pdf` |
| L16 | RL for Robots: Sim-to-Real | `Stanford/CS224R_16_Sim2Real_Robot_Learning.pdf` |
| L17 | RL for VLAs | `Stanford/CS224R_17_RL_for_VLAs.pdf` |
| L18 | Frontiers / How to Research | `Stanford/CS224R_18_Frontiers.pdf` |

> L14 不存在（课表中无此编号，L13 后直接 L15）。

**作业**：`HW1` `HW2` `HW3` 全在 `作业/`。

---

## 三、UC Berkeley CS285 · Deep Reinforcement Learning

课程主页：https://rail.eecs.berkeley.edu/deeprlcourse-sp26/

**重点**：L14 是唯一的 LLM RL 专讲；L05/L06/L09/L10 是 PPO 的原始推导来源。

| 讲次 | 主题 | 文件 |
|---|---|---|
| L01 | Introduction | `Berkeley/CS285_L01_Introduction.pdf` |
| L02 | Behavioral Cloning | `Berkeley/CS285_L02_Behavioral_Cloning.pdf` |
| L03 | Behavioral Cloning Part 2 | `Berkeley/CS285_L03_Behavioral_Cloning_2.pdf` |
| L04 | RL Basics | `Berkeley/CS285_L04_RL_Basics.pdf` |
| **L05** | **Policy Gradients** | `Berkeley/CS285_L05_Policy_Gradients.pdf` |
| **L06** | **Actor Critic** | `Berkeley/CS285_L06_Actor_Critic.pdf` |
| L07 | Value-Based RL | `Berkeley/CS285_L07_Value_Based_RL.pdf` |
| L08 | Q-Learning in Practice | `Berkeley/CS285_L08_Q_Learning_in_Practice.pdf` |
| **L09** | **Advanced Policy Gradients 1**（TRPO/PPO） | `Berkeley/CS285_L09_Advanced_Policy_Gradients_1.pdf` |
| **L10** | **Advanced Policy Gradients 2** | `Berkeley/CS285_L10_Advanced_Policy_Gradients_2.pdf` |
| L11 | Variational Inference | `Berkeley/CS285_L11_Variational_Inference.pdf` |
| L12 | VI in RL | `Berkeley/CS285_L12_VI_in_RL.pdf` |
| L13 | Control as Inference | `Berkeley/CS285_L13_Control_as_Inference.pdf` |
| **L14** | **LLM RL** | `Berkeley/CS285_L14_LLM_RL.pdf` 51 页 |
| L15 | Model-Based RL 1 | `Berkeley/CS285_L15_Model_Based_RL_1.pdf` |
| L16 | Model-Based RL 2 | `Berkeley/CS285_L16_Model_Based_RL_2.pdf` |
| L17 | Offline RL 1 | `Berkeley/CS285_L17_Offline_RL_1.pdf` |
| L18 | Offline RL 2 | `Berkeley/CS285_L18_Offline_RL_2.pdf` |
| L19 | Exploration | `Berkeley/CS285_L19_Exploration.pdf` |
| L20 | RL Theory | `Berkeley/CS285_L20_RL_Theory.pdf` |
| L21 | Midterm Review 1 | `Berkeley/CS285_L21_Midterm_Review_1.pdf` |
| L22 | Midterm Review 2 | `Berkeley/CS285_L22_Midterm_Review_2.pdf` |
| L23 | Advanced Exploration | `Berkeley/CS285_L23_Advanced_Exploration.pdf` |
| L24 | Multi-task RL | `Berkeley/CS285_L24_Multi_task_RL.pdf` |
| L25 | Challenges and Open Problems | `Berkeley/CS285_L25_Challenges_Open_Problems.pdf` |

**作业**：`HW1`–`HW5` 全在 `作业/`。HW4 就是 LLM RL 相关的那份。

---

## 四、MIT 6.S191 · Introduction to Deep Learning

课程主页：https://introtodeeplearning.com/

**重点**：L5 是唯一的 RL 讲（入门级，适合 M1 预热）。

| 讲次 | 主题 | 文件 |
|---|---|---|
| L1 | Intro to Deep Learning | `MIT/MIT_6.S191_L01_Intro_to_Deep_Learning.pdf` |
| L2 | Deep Sequence Modeling | `MIT/MIT_6.S191_L02_Deep_Sequence_Modeling.pdf` |
| L3 | Deep Computer Vision | `MIT/MIT_6.S191_L03_Deep_Computer_Vision.pdf` |
| L4 | Deep Generative Modeling | `MIT/MIT_6.S191_L04_Deep_Generative_Modeling.pdf` |
| **L5** | **Deep Reinforcement Learning** | `MIT/MIT_6.S191_L05_Deep_Reinforcement_Learning.pdf` 58 页 |
| L6 | New Frontiers | `MIT/MIT_6.S191_L06_New_Frontiers.pdf` |
| L7 | Large Language Models (I) | `MIT/MIT_6.S191_L07_LLMs_I.pdf` |
| L8 | Large Language Models (II) | `MIT/MIT_6.S191_L08_LLMs_II.pdf` |
| L9 | AI for Biology | `MIT/MIT_6.S191_L09_AI_for_Biology.pdf` |

> 课表上还有一个「AI in the Wild」，但官网未提供 PDF（L9 实际对应 AI for Biology）。L7/L8 取自 2026 版目录（2025 版缺这两份）。

**增补**：`MIT/MIT_Bertsekas_RLTopics_2025_Lect1.pdf`（Bertsekas 教材第 1 章，非 6.S191 内容）

---

## 五、RLHF Book

仓库：https://github.com/natolambert/rlhf-book

14 章 PDF 全在 `RLHF-Book/`，文件名 `RLHFBook_L00`–`L13`。**这是唯一有明确开源许可（CC BY-NC-SA 4.0）的讲义**，可非商业转发。

| 章 | 主题 | 对应关卡 |
|---|---|---|
| L00 | ML Foundations | 前置 |
| L01 | Overview | M1 |
| L02 | IFT, Reward Model, Rejection | M3 |
| L03 | RL Motivation & Math | M2 |
| L04 | RL Implementation | M2/M6 |
| L05 | Rise of Reasoning Models | M4 |
| L06 | DPO | M2 |
| L07 | Synthetic Data | M3 |
| L08 | Preferences and Data | M3 |
| L09 | Overoptimization | M3 |
| L10 | Regularization | M5 |
| L11 | Tool Use & Agents | M7/M8 |
| L12 | Evaluation | M9 |
| L13 | Character Training | 选读 |

---

## 六、作业清单

| 文件 | 对应课程 | 内容 |
|---|---|---|
| `作业/CS336_A5_Alignment_RL.pdf` | CS336 | 对齐与推理 RL（实现 DPO + GRPO） |
| `作业/CS224R_HW1.pdf` | CS224R | 模仿学习与策略梯度 |
| `作业/CS224R_HW2.pdf` | CS224R | Actor-Critic |
| `作业/CS224R_HW3.pdf` | CS224R | RLHF / 偏好优化 |
| `作业/CS285_HW1.pdf` | CS285 | 模仿学习 |
| `作业/CS285_HW2.pdf` | CS285 | 策略梯度 |
| `作业/CS285_HW3.pdf` | CS285 | Q-Learning |
| `作业/CS285_HW4.pdf` | CS285 | **LLM RL**（本课最相关） |
| `作业/CS285_HW5.pdf` | CS285 | 探索与离线 RL |

---

## 七、按关卡查讲义（写内容时用这张表）

| 关卡 | 主讲义 | 辅助 |
|---|---|---|
| M1 控制塔 | CS336 L15 p.1–34 | MIT 6.S191 L5 |
| M2 雾中灯塔 | RLHF Book L03 p.20–35 | CS224R L03/L04 · CS285 L05/L06/L09 |
| M3 奖励工厂 | RLHF Book L02 p.28–57 | CS224R L08 · RLHF Book L09 |
| M4 拆解车间 | CS336 L16 p.17–24 | CS224R L10 · CS285 L14 |
| M5 熵之谷 | RLHF Book L04 p.56–65 | CS336 L17 |
| M6 吞吐之城 | RLHF Book L04 p.44–49 | CS336 L07/L08（并行） |
| M7 沙盒工坊 | RLHF Book L11 p.22–32 | — |
| M8 远征 | RLHF Book L11 p.22–35 | CS224R L17（VLA） |
| M9 发射台 | CS336 L16 p.49–60 | RLHF Book L12（评测） |

> 页码基于 PDF 实际页，补下载后的文件页码与原来一致（同一版 PDF）。

---

## 八、版权提醒

91 份 PDF 中：

- **可自由分发**：21 篇论文（见 `../不可分发清单.md`）
- **仅非商业可转发**：RLHF Book 14 章
- **不可分发**：其余全部（CS336 / CS224R / CS285 / MIT 讲义，28 篇 arXiv 自有许可论文，3 篇 NC-ND，2 篇 NC-SA）

转公开仓库前必须清除 PDF，详见 `../不可分发清单.md`。
