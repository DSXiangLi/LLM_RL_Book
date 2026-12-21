# A8 · Thinking Machines · on-policy-distillation 博客

> 定位：**立场明确的一手博客** ｜ 服务：M3 / M8 蒸馏；二手解读层
> 地址：https://thinkingmachines.ai/blog/on-policy-distillation/
> 不是仓库，但**价值与 A1–A3 并列**——A3 的 Start Here 把它列为「实践直觉」第一条。

---

## 它为什么值得留

它是**一手作者用自己的话**说「**什么时候该用 OPD、什么时候会崩**」。

`02_论文选型.md` 的「二手解读」现有 4 条链接（Lilian Weng、HF 博客、知乎、RLHF Book）——**没有一条是立场明确的深度工程博客**。这一篇补上。

---

## 该保留什么

**1. 一个判断框架**（用自己的话概括）

> OPD 不是「知识蒸馏的变体」，而是「**在 student 自己走出的轨迹上给 teacher 的监督**」——所以它解决的是 **exposure bias**：student 采样的分布与 teacher 的训练分布不一致。

**2. 什么时候有效 / 什么时候崩**（该用 A3 的「稳定性」节交叉验证）

- 有效：teacher 与 student **同源**或接近；teacher 提供 student 自己不会的新能力
- 崩：多样性塌陷、tokenizer/词表不匹配、teacher 能力高于 student 太多

**3. 与 RL 的关系**：OPD 可以看成 dense reward 的「隐式 RL」——与 M1 的 KL 正则是一对。

---

## 怎么用

| 用途 | 做法 |
|---|---|
| M3 / M8 的导览 | 读 OPD 论文前先看它（A3 Start Here 也是这样安排的） |
| 二手层补强 | 加进 `02_论文选型.md` §1「二手解读」清单 |
| 自测题 | 「OPD 为什么能缓解 exposure bias？和 KL 正则是什么关系？」 |

## 引用边界

- 博客为**一手作者**版权；引用观点用自己的话复述 + 给链接，**不整段翻译**

## 关联

- A3（awesome-on-policy-distillation）
- `02_论文选型.md` §1 二手解读
- 现有素材「蒸馏」为 0 → 本文是第一个一手来源
