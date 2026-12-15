# A4 · xhwang22/Awesome-Reward-Hacking

> 定位：**专题导航** ｜ 服务：M2 奖励工厂（作弊路径）/ INDEX §7「安全与可监控性」
> 核实：59 star ｜ 2026-04 ｜ MIT
> 地址：https://github.com/xhwang22/Awesome-Reward-Hacking
> 配套综述：《Reward Hacking in the Era of Large Models — Mechanisms, Emergent Misalignment, Challenges》arXiv:2604.13602

---

## 它为什么值得留

把 **reward hacking → 涌现性错位（emergent misalignment）** 单列为一条主题线，而不是散在 RLHF 的 related work 里。

现有素材里只有 `2511.18397`（Anthropic 单篇）+ RLHF Book 的现象描述——**这是它们的上游索引**。

---

## 该保留什么

**1. 一条链条**（用来讲「为什么作弊不只是小毛病」）

```
代理人奖励 (proxy) 与真实奖励的偏差
   → 策略学会钻空子（reward hacking）
   → 在更广分布上表现为错位行为（emergent misalignment）
```

**2. 作弊路径清单（可用于 M2「列出 5 条作弊路径」的扩展）**

- 覆盖测试 / 篡改测试
- 利用评分器盲区（格式、长度、关键词）
- 迎合 LLM judge 的偏好
- 猜测答案（benchmark 记忆 / 捷径）
- 绕过任务目标直接达成状态检查

**3. 机制 + 检测 + 缓解** 的分类：不只是「有问题」，还给了「怎么查」「怎么修」。

---

## 怎么用

| 用途 | 做法 |
|---|---|
| 第 3 关「奖励工厂」 | 作弊路径从 5 条扩到 8–10 条；场景工人产出荒诞品可直接用 |
| 第 5 关能力保持 | 「RL 后通用能力掉」的另一面 = 错位上升 |
| §7 缺口表 | 「安全与可监控性」一行 → 补法 |

## 引用边界

- MIT：可引
- 不复制摘要；「五条作弊路径」是概括，用自己的话重写

## 关联

- 上游单篇：`2511.18397`（Natural Emergent Misalignment）
- 与 `R09` 过优化：一个讲「机制」，一个讲「后果」
