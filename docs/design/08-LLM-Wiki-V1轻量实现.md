# 08 · LLM-Wiki V1：先做一条能跑通的轻链路

> 版本 v1.0 ｜ 2026-12-14
> 参考：`~/Desktop/deepagents/examples/llm-wiki`（script-first 的 init / ingest / query / lint）。
> 定位：`07-LLM-Wiki-实现原理.md` 是**目标形态**；本文是**先做哪一块、暂时不做什么**。
> 原则：先把「读 → 整理 → 回顾」跑通，再随着使用加事件流、patch、版本、多空间。
>
> **实现状态（2026-12-14）**：V1 完整链路已跑通：**总览（章节/边注/Wiki/回顾）→ 阅读章节（Pandoc HTML + MathML + 内嵌 SVG 图）→ 阅读页文字编辑 / 块（含公式）上下移动 / 公式编辑器 / 划词边注与划词提问（block_id）→ 章末 ingest（真实 LLM）→ 生成 Wiki 页 + 回顾卡 → 知识树 / Wiki 搜索 / 回顾**。DSH Host/Client 已装进 web profile；25 个 Node 测试全过。阅读左目录默认收起，可用「目录」展开；正文里的 `S15` 等来源码可点开本地 PDF；章节打开会记「已读」。多空间、patch/版本表、交互沙盒仍未做。
>
> 开发注意：Client 有 HMR；Host 代码改动需要重启 DSH（或关闭/开启 bundle）才会重新加载。章末 ingest 已接真实 LLM，可在「阅读 → 整理本章」触发；页面里也保留「＋ 回顾卡」手动兜底。

---

## 1. 从参考实现借什么

参考实现最值钱的不是它的代码，是它的**四个约束**：

1. **raw / wiki / index / log 四层分开**
   - `raw/`：只读的原始材料；
   - `wiki/`：agent 维护的规范页面；
   - `wiki/index.md`：**生成**的目录，query 先读它；
   - `log.md`：**append-only** 的时间线，runner 写，agent 不许改。
2. **四个动作**：`init` / `ingest` / `query` / `lint`，每个动作有清晰的输入、输出、读写边界。
3. **query 的检索顺序**：先 `index.md`，再最近 `log.md` 了解近况，再 canonical pages 找证据；`query/*.md` 只当路由提示，不当证据。
4. **证据规则**：每条非平凡断言可追溯到来源；区分事实与推断；矛盾要显式保留，不许编。

我们把它映射到学习场景：

| 参考实现 | 学习工作台 |
|---|---|
| `raw/` | `docs/reference/**`（只读，不复制 PDF） |
| `wiki/` | `~/.dsh/learning/wiki/pages/*.md` |
| `wiki/index.md` | 自动生成的概念目录 |
| `log.md` | 学习/整理/回顾时间线 |
| `AGENTS.md` | Wiki 的 schema 与规则，用户可改 |
| `init` | 首次建目录 + 从已有阅读/边注 bootstrap |
| `ingest` | 章末「把本章整理成 Wiki」 |
| `query` | 划词提问时用 Wiki 页面做上下文 |
| `lint` | 每周/手动检查重复、孤儿、过时、矛盾 |
| `review` | 我们的新增：到期问题卡 |

**直接照搬的三条**：
- `index.md` 由脚本从页面重新生成，不靠 agent 手写；
- `log.md` 只由 Host 追加，agent 不能改；
- 页面优先扁平，不急着建目录树。

### 1.1 两份参考，V1 取轻的那份

桌面上还有一份 `openclaw/extensions/memory-wiki`，它更成熟也更重：`AGENTS.md + WIKI.md + index.md + inbox.md`、managed blocks / human blocks、claims frontmatter、backlinks、dashboards、autoCompile。

| 参考 | V1 借什么 | 后置什么 |
|---|---|---|
| `deepagents/examples/llm-wiki` | 文件版 Wiki、init/ingest/query/lint、index/log/AGENTS、query 检索顺序 | — |
| `openclaw/extensions/memory-wiki` | 「managed block / human block」的思路：AI 只改生成块，用户块不动 | claims、backlinks、dashboards、autoCompile、多 vault |

V1 只借第一种；第二种的 **managed block** 直接落成页面里固定的 `## 我的理解`（用户区）和其余生成区，不需要 frontmatter 与 claim 表。

---

## 2. V1 的存储：文件为主，SQLite 只存学习记录

### 2.1 目录

```
~/.dsh/learning/
├── workbench.db            # 学习记录 + 复习调度
└── wiki/
    ├── AGENTS.md           # schema / 规则（可编辑）
    ├── index.md            # 自动生成，不手改
    ├── log.md              # append-only 时间线
    ├── pages/              # 概念页 / 章节页，扁平
    │   ├── policy-gradient.md
    │   └── qualified-region.md
    ├── .history/           # 写入前快照，最多保留 N 份
    │   └── policy-gradient/2026-12-14T1204.md
    └── raw/                # 只放指向 docs/reference 的清单/链接
```

- 页面是 Markdown，能用任意编辑器打开、能直接备份、出问题能手工修。
- **不把 Wiki 正文塞进 SQLite**。V1 不建 `wiki_page/wiki_section/wiki_revision/wiki_patch` 表。
- SQLite 只保留：`block_read`、`note`、`question`、`review_item`、`review_attempt`、`chapter_edit`（阅读页编辑覆盖层）。够跑通「读 → 改 → 整理 → 回顾」。
- V1 不建 `knowledge_state`：间隔 / ease / lapses 就放在 `review_item` 上；等复习量大了再拆。
- `learning_event`、`concept`、`concept_edge` 继续留在后续版本；V1 先从 `note/question/block_read` 推导。

### 2.2 页面格式

固定几节，AI 只能改前三节和「来源」；`## 我的理解` 只能用户写或用户确认后追加：

```md
# 策略梯度

> 一句话：把不可导的采样变成可导的 log 概率。

## 它解决什么问题
...

## 关键机制
...

## 我的理解
<!-- 只来自用户边注；AI 不能改这一节 -->

## 与其它概念
...

## 还没想通
...

## 来源
- ch04.4.2.p1 · §4.2 策略梯度定理
- ch04.4.3.p2 · §4.3 baseline
```

- 每个来源行带 `block_id`，UI 可点回阅读页。
- 没有来源的断言只能放在「我的理解」或「还没想通」，不能进「关键机制」。
- 页面状态先只分 `seed / growing / confirmed`；不做 `stale` 自动检测（lint 里简单提示）。

### 2.3 index 与 log

`index.md` 由 Host 生成：

```md
# LLM RL Wiki

## 概念
- [策略梯度](pages/policy-gradient.md) - 把不可导的采样变成可导的 log 概率 _(sources: 4)_
- [合格区域](pages/qualified-region.md) - 人类判为合格的所有回答构成的集合 _(sources: 3)_

## 章节
- [第 4 章 · 策略梯度](pages/ch04.md) - ...
```

`log.md` 由 Host 追加，格式固定：

```md
## [2026-12-14] ingest.apply | outcome=applied pages=2 sources=4
- timestamp: 2026-12-14T12:04:00Z
- summary: 从 §4.2 的 3 个块 + 2 条边注更新「策略梯度」

## [2026-12-14] review.apply | outcome=answered item=r_018 grade=3
- timestamp: 2026-12-14T12:11:00Z
- summary: 回顾「为什么 log 概率能接回梯度」
```

`AGENTS.md` 写规则：

```md
# LLM RL Wiki
- `raw/` 只读；`index.md` / `log.md` 由 Host 维护，不要改。
- 页面优先扁平；一个概念一页；先更新已有页，再新建。
- 每条课程断言必须有 block_id；区分事实与推断。
- `## 我的理解` 只从用户边注追加，不重写。
- 矛盾保留，标「未解决」。
```

---

## 3. V1 的五个动作

### 3.1 init：建骨架 + 从已有历史 bootstrap

- 首次打开 Wiki：建目录、`AGENTS.md`、空 `index.md`、`log.md`。
- 如果已有 `block_read / note / question`：跑一次 **bootstrap ingest**，按章节分批建 `seed` 页；每章最多 5 页，先让 Wiki 有骨架。
- 没有历史：显示空状态「先去读一章」；不生成假页面。

### 3.2 ingest：章末整理

- 触发：阅读页右上「整理本章」；V1 手动点，不做后台自动。
- 输入：本章的 `block_read` + `note` + `question` + 已有 Wiki 页面。
- 输出：更新/新建 `pages/*.md`；更新 `## 我的理解`（只追加用户边注）；刷新 `index.md`；追加 `log.md`。
- 写之前：把旧页面复制到 `.history/`；UI 显示「今天整理了 3 处 / 撤销」。
- V1 **不建 patch 表**：默认直接写页面，但只在 `## 我的理解` 之外改动；`## 我的理解` 不被覆盖。高风险操作（合并、删除）**V1 直接不做**。
- 一次最多改 6 页、建 4 页；超出分批。
- 参考实现的 `--review` 可以做成开关；V1 默认「直接写 + 快照 + 撤销」，少一步。想更稳就勾「先看计划」。

### 3.3 query：提问时用 Wiki 做上下文

- 划词提问时，Host 先读 `index.md` 找候选页，再读最近 `log.md` 了解近况，再读 canonical 页面，最后拼选中块与相邻块。
- `query/*.md`（如果有）只当路由提示，不当证据。
- 回答必须带页面路径 + `block_id`；没有证据就说没有。
- V1 不自动把回答存成 Wiki 页；用户点「存为边注 / 追加到我的理解」才写。

### 3.4 lint：手动检查

- 入口：Wiki 页顶部「检查一下」；建议每周一次。
- 检查：孤儿页（没有入链）、重复页（标题/别名相近）、断链、没有来源的段落、`## 还没想通` 里超过 30 天没动的问题。
- V1 只输出报告 + 最多 3 个建议，不自动合并/删除。
- 修复由用户点「修一下」或下一次 ingest 处理。

### 3.5 review：每章 3–5 张问题卡

- ingest 时顺便生成 3–5 张 `review_item`；V1 只出 `recall / why / difference` 三种。
- 每张必须有 `source_blocks` + `expected_points` + `reason`；不合格直接丢。
- 打开工作台：查 `review_due`；每次最多 3 张；答完自评三档，更新 `due_at`。
- 「＋ 回顾卡」保留为手动兜底；章末 ingest 已接真实 LLM，会在阅读页「整理本章」时自动生成 3–4 张。
- V1 不做 AI 评分、不做 FSRS、不做每日凌晨任务；SM-2 足够。

最小表结构（只两张）：

```sql
review_item(
  id TEXT PRIMARY KEY,
  page_slug TEXT NOT NULL,
  question TEXT NOT NULL,
  expected_points_json TEXT NOT NULL,
  source_block_ids_json TEXT NOT NULL,
  reason TEXT,
  due_at INTEGER,
  interval_days REAL DEFAULT 0,
  ease REAL DEFAULT 2.5,
  lapses INTEGER DEFAULT 0,
  state TEXT DEFAULT 'new',
  created_at INTEGER
);
review_attempt(
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  answer_md TEXT,
  grade INTEGER,              -- 0 / 3 / 5
  created_at INTEGER
);
```

`page_slug` 指向 `wiki/pages/<slug>.md`；`source_block_ids_json` 指向阅读页的块，点一下能回去。

---

## 4. V1 的界面：只做三块

| 界面 | V1 做 | V1 不做 |
|---|---|---|
| Wiki 首页 | 目录（按概念/章节）+ 搜索 + 待整理数 | 多空间、图谱、复杂筛选 |
| Wiki 页 | Markdown 文章 + 来源列表 + 「整理 / 检查」 | 版本侧栏、inline patch diff、证据悬浮卡 |
| 回顾 | 首页卡 + 3 题弹层 + 三档自评 | 分数、排行、连续打卡、AI 评分 |

阅读页只加两个入口：
- 选中文字 →「记边注」已有；再加「存进 Wiki」到 note 的后续动作（V1 可以先只存边注，由 ingest 汇总）。
- 章末横幅「整理本章」。

**先不做**：`wiki.html` 里那套完整右栏（版本 / 证据 / 整理建议）是目标形态；V1 只做中间的文章 + 底部的来源 + 一个「整理」按钮。右栏等 Wiki 页超过 30 页再上。

---

## 5. V1 的数据流

```text
读 / 边注 / 问题
      │
      ▼
block_read + note + question（SQLite）
      │
      ├── 章末点「整理本章」──▶ ingest（一次 agent 会话）
      │        ├── 读 pages/*.md + 本章块 + 边注
      │        ├── 写 pages/*.md（快照到 .history）
      │        ├── 生成 3–5 张 review_item
      │        └── Host 刷新 index.md、追加 log.md
      │
      ▼
打开工作台 ──▶ review_due（只查库）──▶ 3 题 ──▶ review_attempt
      │                                              │
      └────────────── 下次 due_at ◀──────────────────┘
```

---

## 6. V1 明确不做

- 不做每块 `learning_event` 的全量事件流（先用 `block_read/note/question` 推导）。
- 不做 `wiki_patch` / `wiki_revision` / `wiki_section` 表。
- 不做多 `wiki_space`；先只有「LLM RL」。
- 不做自动合并 / 删除 / 改 `confirmed` 定义。
- 不做 FSRS / 向量检索 / embedding 去重。
- 不做每日后台 LLM 任务；ingest / lint 都是用户点一下。
- 不做完整的三栏 Wiki UI；先做目录 + 文章 + 回顾。
- 不做「每次打开都自动出新题」；先做到期卡，池子空了再现场生成。

---

## 7. 当前实现对照

| 计划 | 状态 |
|---|---|
| D1–D2 目录 / AGENTS / index / log / Markdown 页 | ✅ |
| 章节阅读 HTML（Pandoc + MathML）/ 左目录自动收起 | ✅ |
| 阅读页文字可编辑 / 块（含公式）上下移动 / 覆盖层保存 / 恢复原文 | ✅ |
| 公式编辑器（TeX → Pandoc MathML）/ 内嵌 SVG 图 | ✅ |
| 总览首页 / 划词边注（block_id）/ 来源码跳 PDF | ✅ |
| 知识树（章节 → 概念页）/ 划词问 AI / Wiki 搜索 | ✅ |
| 页面删除 / 边注删除 / 章节已读进度 | ✅ |
| D3–D5 章末 ingest（真实 LLM）+ 页面写入 + 快照 | ✅（阅读页「整理本章」） |
| D6–D7 review 表 + 首页/面板回顾弹层 | ✅（手动「＋ 回顾卡」也保留） |
| D8 query 用 index → 页面 → 块 | ⏳ 阅读页已可读章节；提问上下文还没接 |
| D9 lint 报告 | ✅ |
| 块级阅读编辑 / 首页 / 知识树面板 | ⏳ 下一步 |

## 8. 实施顺序（约 1.5–2 周）

| 天 | 做什么 | 验收 |
|---|---|---|
| D1–D2 | 目录/`AGENTS.md`/`index.md`/`log.md` 生成；Markdown 页渲染 | 能打开一个手写的 Wiki 页 |
| D3–D5 | 章末 ingest（一次会话）+ 页面写入 + `.history` 快照 + index/log | 第 1 章能生成 2 页 Wiki |
| D6–D7 | `review_item` / `review_attempt` + 首页回顾卡 + 3 题弹层 | 答完 3 题，下次 due 变化 |
| D8–D9 | query 用 index → 页面 → 块；lint 报告 | 提问能引用 Wiki 页；lint 能报 1 个问题 |
| D10 | 空状态、撤销、错误处理、窄屏 | 断开 AI 也能读 Wiki |

单人做，约 1.5–2 周；不包含 06 的阅读器/边注/知识树（那些是并行的 P0–P2）。

---

## 9. 什么时候升级到 07 的目标形态

| 触发 | 加什么 |
|---|---|
| 想回答「我上周到底怎么学的」 | `learning_event` 全量事件流 |
| Wiki 页 > 30，改动开始冲突 | `wiki_revision` + `.history` 升级为版本表 |
| 想让 AI 自动改定义但怕改坏 | `wiki_patch` + 风险分级 |
| 第二个知识领域 | `wiki_space` + 页面空间切换 |
| 复习量 > 100 张，SM-2 不够 | FSRS + 难度/稳定性参数 |
| 跨页连接找不准 | 轻量 embedding + FTS 混合检索 |

**原则**：只有出现具体的不便，才加那一层；不要因为「以后可能需要」先建表。

---

## 10. 与 07 / 06 的关系

- `06`：产品、页面、阅读器、知识树、插件架构。V1 复用其中的 main 面板、阅读器、边注、SQLite。
- `07`：目标形态的完整 Wiki/复习机制。V1 只实现其中的「文件版 Wiki + 章末 ingest + 3 题回顾」。
- 本文：先落地的轻量实现；不改变 06/07 的长期方向，只推迟重的那部分。
