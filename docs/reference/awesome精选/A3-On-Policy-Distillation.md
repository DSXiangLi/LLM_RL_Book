# A3 · chrisliu298/awesome-on-policy-distillation

> 定位：**工业配方 + 失效模式** ｜ 服务：M3 / M8 蒸馏层 0→1（INDEX §7「RL 后的能力固化」）
> 核实：937 star ｜ 2026-10-06 ｜ ~800 entries
> 地址：https://github.com/chrisliu298/awesome-on-policy-distillation

---

## 它为什么值得留

别人只列论文，它多了两份现有素材完全没有的东西：

1. **Technical Reports and Industrial Recipes** —— 工业界的实际配方
2. **Stability and Objective Design** —— 失效模式（不稳定、多样性塌陷、tokenizer 不匹配）

外加一个 **Start Here 快路径**，把「OPD 什么时候会崩」写成了目录结构。

---

## 该保留什么

**1. 快路径（按顺序读）**

- Survey：OPD Survey（arXiv:2604.00626）
- Foundations：MiniLLM（2306.08543）、GKD（2306.13649）、ExOPD（2602.12125）—— 「student rollout + teacher 监督」的核心循环（含 dense KL-constrained RL 框架）
- **实践直觉**：Thinking Machines 博客（见 A8）
- **何时崩**：Revisiting OPD（2603.25562）、Entropy-Aware OPD（2603.07079）、Rethinking OPD（2604.13016）—— 失效模式
- 效率 / 系统 / 隐私变体

**2. 二维标签体系**

`By Teacher Type` × `By Primary Goal` —— 别的列表只有一维分类。

**3. 工业配方节**：技术报告的 OPD 实践，**每条有一句话机制**（如「Speculative KD：交错 teacher/student 采样来缓解 student rollout 差」）。

---

## 怎么用

| 用途 | 做法 |
|---|---|
| 填 INDEX §7「RL 后的能力固化」 | 新增一节/一段：**OPD = RL 后固化的主流路径** |
| 第 9 关「发射台」的收尾 | 训练完之后模型怎么上线：蒸馏 / 合并 / on-policy |
| 反方素材 | 「多样性塌陷」= 熵坍塌在蒸馏侧的镜像 |

## 引用边界

- 条目可引用，别整节抄
- `nick7nlp/Awesome-LLM-On-Policy-Distillation`（604 star，更新更晚）作第二来源，不单独收

## 关联

- 实战博客 → A8（Thinking Machines）
- 「蒸馏」在 `INDEX.md` §7 之前是**完全空白**，本卡是第一个落点
