# A2 · xxzcc/Awesome-Credit-Assignment-in-LLM-RL

> 定位：**决策树** ｜ 服务：M7 多轮信用分配（INDEX §7 缺口）
> 核实：238 star ｜ **2026-12-13 更新**（最活跃） ｜ MIT
> 地址：https://github.com/xxzcc/Awesome-Credit-Assignment-in-LLM-RL
> 配套综述：《From Reasoning to Agentic: Credit Assignment in RL for LLMs》arXiv:2604.09459

---

## 它为什么值得留

别的仓库列「信用分配论文」，它给的是**导航**：

- **方法分类**：token-level / segment-level / step-level → agentic 的 turn-level PRM / hindsight·counterfactual / critic-free step-level / hierarchical / information-theoretic / implicit(DPO-based)
- **`method_decision_tree.md`**：该问什么问题 → 选哪类方法
- **失败诊断 + 6 个诊断 + 42 篇全文子集**
- **数据文件**：`data/papers.csv`、`data/papers.json`、`CA-ID Card` 模板

---

## 该保留什么

**1. 一张决策树（三级）**

```
任务形态？
├── 单轮（reasoning）→ token / segment / step 级
│     ├── 有 critic → 值函数/PRM
│     └── 无 critic → 组相对 / token 级优势
└── 多轮（agentic）→ turn 级
      ├── 能回溯状态 → hindsight / counterfactual
      └── 不能回溯 → 结果奖励 + 过程信号拼接
```

**2. 一个核心问题的提法**（仓库首页第一句）：

> 「哪个 token、哪次工具调用、哪次记忆操作或哪个 agent 改变了结果？」

这句话本身可以当 M7 的**开场钩子**。

**3. 「诊断」这一层**：不是方法列表，而是「怎么知道你的信用分配做错了」。

---

## 怎么用

| 用途 | 做法 |
|---|---|
| **M7 骨架** | 用决策树组织 7.4 信用分配内容，替代现有 `R11` 的只到任务层 |
| 自测题 | 「给一个多轮任务：有 turn-level PRM 吗？能回溯状态吗？→ 该用哪类方法」 |
| 脑图标准图 | 节点 = 方法类别；边 = 「能回溯 / 不能回溯」「有 critic / 无 critic」 |

## 引用边界

- MIT 许可：结构化数据可引用，但**摘要/题录仍是论文作者版权**，不整段复制
- 引用其**分类法与决策树逻辑**，自己重画

## 同族

`xxzcc/awesome-llm-mas-rl`（多智能体配套）、`RyanLiu112/Awesome-Process-Reward-Models`（PRM 专项，与本节重叠，不收）
