# 07 · LLM-Wiki：把学习过程整理成个人百科

> 版本 v1.0 ｜ 2026-12-14
> 前置：`06-学习工作台-完整方案.md`。本文只回答一件事：**AI 怎么把你的学习过程整理成 Wiki，并在每次打开时基于历史提问。**
> 三个已定决策：独立 DSH main 面板 / 文本块编辑 / 章末触发知识树。
> **先落地看 `08-LLM-Wiki-V1轻量实现.md`；本文是目标形态，不要一次全做。**

---

## 1. 一句话

**Wiki 不是 AI 替你写的课程总结，是「你的学习事件」和「课程证据」共同长出来的一本个人百科。**

- 课程证据决定「什么是对的」；
- 你的边注、问题、回答、修改决定「你是怎么理解的」；
- AI 只做**编辑**：提议合并、补链、改写、出题；不做**作者**：不覆盖你的话，不无证据地下结论。

知识树是**索引**（概念 + 关系），Wiki 是**文章**（一页一页的解释），回顾是**提取练习**。三者共用 `block_id` 和 `learning_event`。

---

## 2. 为什么需要 Wiki，而不是只有知识树

知识树能回答「这个概念和谁相连」，但回答不了：

- 这个概念**我自己的话**是怎么说的？
- 我上次为什么没答上来？当时记了哪条边注？
- 这一页最近改了什么？哪句话还没有证据？
- 换个问法我还会不会？

Wiki 把「概念」变成「一页可读、可改、可追溯的文章」：

| 层 | 作用 | 形态 |
|---|---|---|
| 材料 | 原始出处 | PDF / 视频 / 链接 |
| 阅读页 | 读与批注 | 纸面 + 页边 |
| 知识树 | 结构与关系 | 节点 + 边 |
| **Wiki** | 可读的个人解释 | 页面 + 段落 + 证据 |
| 回顾 | 提取与巩固 | 问题 + 回答 + 调度 |

---

## 3. 三个不变量

1. **事件先行**：先记「发生了什么」，再谈「整理成什么」。没有事件流，AI 每次只能重新读一遍全文，既贵又失忆。
2. **证据可点**：Wiki 里每一条课程性断言都要能点回 `block_id`；没有出处的句子只能进「AI 草稿」或「我的想法」，不能进「已确认」。
3. **人的话不被覆盖**：`my_understanding` 段落只追加、不重写；AI 要改，走 patch 建议。

---

## 4. 数据流

```
用户动作（读 / 划线 / 边注 / 提问 / 回答 / 编辑 / 看材料 / 确认概念）
        │
        ▼
learning_event（append-only，带 block_id / chapter_id / payload）
        │
        ├── 章末 / 手动 / 每日 ──▶ Curator（AI）
        │                              │
        │                              ├── wiki_patch（页面增改建议）
        │                              ├── concept / concept_edge（树提议）
        │                              ├── review_item（问题卡 + 期望要点）
        │                              └── wiki_lint（缺口 / 重复 / 过时）
        │
        ▼
低风险自动应用（可撤销）/ 高风险用户确认（接受 / 改 / 忽略）
        │
        ▼
wiki_page + wiki_section + wiki_revision + knowledge_state
        │
        ▼
下次打开 ──▶ review_due（只查库，不调模型）──▶ 回顾问题
```

**关键**：打开时提问不调用 LLM。问题在整理阶段已经生成、落库、排期；打开只是「取到期的那几张」。只有池子空了、或用户点「出一个连接问题」时才现场生成。

---

## 5. 事件模型

### 5.1 表

```sql
learning_event(
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,          -- block_seen / highlight / note / question /
                               -- answer / edit / material_open / tree_confirm /
                               -- review_answer / wiki_edit
  object_type TEXT,             -- block / note / question / concept / page / review
  object_id TEXT,
  chapter_id TEXT,
  block_id TEXT,
  payload_json TEXT,            -- 结构化细节，别把整章 HTML 塞进来
  created_at INTEGER NOT NULL
);
CREATE INDEX learning_event_cursor ON learning_event(created_at, id);
CREATE INDEX learning_event_block ON learning_event(block_id);
```

### 5.2 事件粒度

- `block_seen`：一次停留 ≥4s 记一条；同一块 30 分钟内合并。
- `note` / `question`：只记 id + 锚点，正文在业务表。
- `answer`：记录回答所属 review_item + 评分。
- `edit`：记录 block_id + before/after 的长度与 hash，不存全文（全文在 revision）。
- `material_open`：material_id + block_id + 页码/时间点。
- `tree_confirm` / `wiki_edit`：记录对象 id + 动作。

### 5.3 游标

```sql
ingest_cursor(job TEXT PRIMARY KEY, last_event_id TEXT, last_at INTEGER)
```

Curator 只读 `last_event_id` 之后的事件；一次整理最多处理 500 条，超出分批。

---

## 6. Curator：自动整理的流水线

### 6.1 触发

| 触发 | 时机 | 限制 |
|---|---|---|
| Bootstrap | 首次安装 / 首次打开 Wiki | 按章节分批，先建 seed 页，不一次刷满 |
| 章末 | 覆盖率 ≥ 60% 或读完章末 | 每章最多 1 次自动 |
| 手动 | Wiki 页 / 知识树「让 AI 整理」 | 用户主动，可重跑 |
| 每日 | 凌晨 04:00（可关） | 只做跨章连接与 lint，不重写页面 |
| 提问后 | 回答里的「生成 Wiki 段落」 | 单条，不批量 |

首次启用时不要等章末：扫描已有的 `learning_event`（读过的块、边注、问题、已确认概念），按章节分批建 `seed` 页；每章最多 6 页，先让 Wiki 有一个能点开的骨架。没有历史就显示空状态「先去读一章」，不要编。

### 6.2 输入

- 新事件（游标之后）+ 涉及的 `block` 正文（≤ 8k 字/次）
- 已有 Wiki 页（标题 / 摘要 / 别名 / 证据）
- 已确认概念 + 边
- 未解决的边注 / 问题
- 用户最近的复述与回顾结果

### 6.3 输出（只写建议）

```json
{
  "patches": [
    {
      "page": "c.policy-gradient",
      "op": "append_section",
      "section": "my_understanding",
      "content_md": "……",
      "evidence": [{"block_id": "ch04.4.2.p3", "quote": "……"}],
      "reason": "你在 §4.2 的边注解释了方差来源"
    }
  ],
  "concepts": [],
  "review_items": [
    {
      "concept": "c.policy-gradient",
      "question": "为什么策略梯度可以直接对 log 概率求导，而不需要对采样过程求导？",
      "expected_points": ["log 技巧", "采样与参数解耦", "期望下的梯度"],
      "source_blocks": ["ch04.4.1.p2", "ch04.4.2.p1"],
      "type": "why",
      "reason": "你在这个概念上还没有回顾记录"
    }
  ],
  "lint": []
}
```

### 6.4 风险分级：什么自动应用，什么必须确认

为了让它真的「自动长大」，不是每次改一句都弹确认：

| 变更 | 默认 | 理由 |
|---|---|---|
| 证据增补 / backlink / 学习轨迹 | **自动应用**，24h 可撤销 | 只是把已有事实连起来 |
| 「我的理解」追加一条边注 | **自动应用**，标来源，可撤销 | 是你自己写过的话，不是 AI 编的 |
| `summary` / `mechanism` / `relations` 改写 | **patch 建议**，需确认 | 会影响你对概念的理解 |
| 合并页面 / 删除 / 改 confirmed 定义 | **必须确认** | 不可逆或会断链 |

「自动应用」也不是不可见：页面顶部一条「今天整理了 3 处」的细提示，点开看 diff、可一键回滚。

### 6.5 硬约束

- 每个 patch 至少一条 evidence；否则丢弃。
- 不修改 `confirmed` 页面的 `definition`；只能追加建议。
- 不删除页面；合并只标 `merged` + 重定向。
- 一次最多 6 个 patch、8 个问题、8 个概念提议；超出分批。
- 不把整章 HTML 塞进 prompt；只取相关块。
- 用户拒绝过的 patch 类型要降权（记住 `wiki_patch` 的 rejected 原因）。

### 6.6 去重

- 页面：标题 + 别名 + 证据块重叠率 > 60% → 建议合并。
- 问题：同一 concept + 同一 type + 期望要点重叠 > 70% → 不重复生成；改为换措辞或换角度。
- 概念：与已确认节点相似 → 建议挂到已有节点，不新建。

---

## 7. Wiki 页面模型

### 7.1 层级

```
wiki_space（领域：LLM RL）
  └─ wiki_page（概念页 / 章节页 / 索引页）
       └─ wiki_section（固定几节）
            └─ wiki_evidence（block_id + quote）
```

### 7.2 页面固定节

| section | 谁写 | 说明 |
|---|---|---|
| `summary` | AI 草稿 → 用户确认 | 一句话定义，≤ 60 字 |
| `problem` | AI（有证据） | 它解决什么问题 |
| `mechanism` | AI（有证据） | 关键机制 / 推导 |
| `formula` | 构建器 | 公式块，只读 |
| `my_understanding` | 用户 | 只追加；AI 只能建议引用哪条边注 |
| `relations` | AI 提议 → 用户确认 | 与其它页的关系 |
| `open_questions` | 用户 / AI 提议 | 还没想通的问题 |
| `history` | 系统 | 学习轨迹：首次读、边注、回顾、修改 |

### 7.3 页面状态

| 状态 | 含义 | 视觉 |
|---|---|---|
| `seed` | 只有 1 条证据，AI 刚建 | 灰色虚线 |
| `growing` | ≥2 条证据，未确认 | 蓝色描边 |
| `confirmed` | 用户确认过定义与关系 | 蓝色实心 |
| `stale` | 源块 hash 变了，或 90 天没回顾 | 金色描边 + 「待复核」 |
| `merged` | 合并到另一页 | 重定向 |

### 7.4 版本

- 每次接受 patch / 用户编辑写 `wiki_revision`（整页快照或 diff）。
- 页面顶部显示「v3 · 今天 12:04 · 来自 2 条边注」。
- 可回滚；回滚也留一版。

### 7.5 与知识树的关系

- 树的 `concept` 是页面索引；页面的 `relations` 是树的边。
- 树确认 → 页面 `confirmed`；页面 `open_questions` → 树 `weak`。
- 两边共享 `concept_id`，不各建一套。

---

## 8. 回顾：每次打开都要问，但不能是随机抽查

### 8.1 问题卡

```sql
review_item(
  id TEXT PRIMARY KEY,
  concept_id TEXT,
  page_id TEXT,
  question TEXT NOT NULL,
  expected_points_json TEXT NOT NULL,
  source_block_ids_json TEXT NOT NULL,
  type TEXT,                  -- recall / why / difference / apply / connection / falsify
  difficulty INTEGER,         -- 1–3
  reason TEXT,                -- 为什么问这个（给用户看）
  due_at INTEGER,
  interval_days REAL DEFAULT 0,
  ease REAL DEFAULT 2.5,
  lapses INTEGER DEFAULT 0,
  state TEXT DEFAULT 'new',   -- new / learning / review / suspended
  created_at INTEGER
);
```

### 8.2 调度

用轻量 SM-2，不引入完整 FSRS（后续可换）：

```
用户评分：0 没答上来 / 3 答了个大概 / 5 说清了

if grade < 3:
  interval = 1
  ease = max(1.3, ease - 0.2)
  lapses += 1
  state = 'learning'
else:
  interval = interval == 0 ? 1 : interval * ease
  ease = clamp(ease + (grade === 5 ? 0.1 : 0), 1.3, 3.0)
  state = 'review'

due_at = now + interval * 86400_000
```

- 到期卡优先级：`lapses` 高 → 逾期天数 → 概念在树里 `weak` → 新章。
- 每天最多 3–5 张；每次打开最多 3 张。
- 连续两次「说清了」且间隔 > 21 天 → 暂停（`suspended`），直到页面有大改。

### 8.3 问题类型

| 类型 | 例子 | 用途 |
|---|---|---|
| recall | 不看笔记，用一句话解释 X | 提取 |
| why | 为什么 X 必须这样？ | 机制 |
| difference | X 和 Y 的区别是什么？ | 辨析 |
| apply | 如果任务变成 Z，你会改哪一步？ | 迁移 |
| connection | 你在 A 页记的这句话，和 B 页的结论冲突吗？ | 跨页 |
| falsify | 什么观察能推翻你现在的理解？ | 判断力 |

每张卡都必须有 `source_block_ids` 和 `expected_points`；没有就不入库。

### 8.4 生成时机

- 章末 Curator 一次生成 5–8 张，覆盖本章 confirmed / growing 概念。
- 每日跨章任务生成 1–3 张 connection 卡。
- 用户点「再来一组」时现场生成 3 张，24h 内不重复。

### 8.5 回答评估

- 用户先自评：「没答上来 / 大概 / 说清了」。
- AI 可选给反馈：对照 `expected_points`，指出漏了哪一点、对应哪条证据；**不打分、不排名**。
- 答错 → 写 `misconception` + 在 Wiki 页 `open_questions` 追加一条；下次更早问。
- 答对 → 可把回答存成 `my_understanding` 的一句话（用户点一下才存）。

### 8.6 打开即回顾

| 时机 | 行为 |
|---|---|
| 打开工作台 | 查 `review_due`（只查库）；有到期 → 首页顶部一张「今日回顾 3」卡 |
| 距上次提示 > 4h 且有到期 | 居中弹出一张 620px 回顾卡（背景压暗，一次一题，可「稍后」；也可配置成右侧便签） |
| 用户点「开始」 | 进入 3 题模式，一题一屏，答完显示证据与调度 |
| 没有到期 | 首页卡显示「今天没有到期的回顾」；可「让 AI 出一个连接问题」 |
| 用户点「稍后」 | 24h 内不再自动弹，只留卡片 |

**配置项**（写在插件 Config，用户可改）：

| 键 | 默认 | 说明 |
|---|---|---|
| `review.autoOpen` | `always` | 每次打开都检查；有到期就弹，没有就只留首页卡。`due-4h` 更安静；`daily` 每天第一次打开才弹 |
| `review.maxPerOpen` | `3` | 一次弹层最多几题 |
| `review.maxPerDay` | `5` | 每天最多几题，避免疲劳 |
| `review.dismissHours` | `24` | 点「稍后」后多久不再自动弹 |
| `curation.auto` | `chapter-end` | 章末自动生成提议；可关 |

**不做**：每天强制清空、连续打卡、分数、排行榜。回顾是提取练习，不是考试。

---

## 9. 提问生成的 Prompt 约束

Curator 和现场出题共用一个「出题人」提示：

```
你是这门课的出题人，不是聊天助手。
输入：一个概念页、它的证据块、用户自己的边注、过去的回答记录。
输出：1–3 道问题，JSON。
规则：
- 问题必须能从给定证据回答；引用 block_id。
- 一题只问一个概念；不要问定义背诵，问 why / difference / apply / connection。
- 给 expected_points（3–5 条），不要给完整答案。
- reason 写清「为什么问这个人」：哪条边注、哪次没答上、哪个缺口。
- 不给选择题；不给 yes/no。
- 如果证据不足，返回空数组，不要编。
```

质量闸门：

- 没有 `source_block_ids` → 丢弃；
- `expected_points` < 2 → 丢弃；
- 问题里出现证据中不存在的术语 → 丢弃；
- 用户连续两次「这题问得不好」→ 该模板降权。

---

## 10. 数据表（在 06 的基础上追加）

> **V1 不建这些表。** V1 的 Wiki 是 `~/.dsh/learning/wiki/pages/*.md`，`index.md` 自动生成，`log.md` append-only；SQLite 只存 `block_read / note / question / review_item / review_attempt`。本节的 `wiki_*` 表是 Wiki 页超过 30 页、需要版本/合并/多空间时再加。见 `08-LLM-Wiki-V1轻量实现.md`。

```sql
-- Wiki
wiki_space(id PK, name, description, created_at)
wiki_page(id PK, space_id, concept_id, slug, title, aliases_json,
          status, summary, created_at, updated_at, deleted_at)
wiki_section(id PK, page_id, kind, ordinal, content_md,
             source_json, author, updated_at)
wiki_revision(id PK, page_id, ordinal, content_json, reason, created_at)
wiki_patch(id PK, page_id, op, section, content_md, evidence_json,
           reason, status, created_at, decided_at)
wiki_link(id PK, from_page, to_page, relation, evidence_json,
          status, created_at)
wiki_evidence(id PK, page_id, section_id, chapter_id, block_id,
              quote, weight, created_at)

-- 复习
review_item(...)          -- 见 §8.1
review_attempt(id PK, item_id, answer_md, self_grade, ai_feedback,
               created_at)
knowledge_state(concept_id PK, mastery, last_reviewed_at, next_review_at,
                lapses, suspended, updated_at)
misconception(id PK, concept_id, note_id, description, created_at,
              resolved_at)

-- 整理任务
curation_job(id PK, trigger, scope_json, status, started_at, finished_at,
             stats_json, error)
```

索引：
`review_item(due_at, state)`、`wiki_page(space_id, status)`、`wiki_evidence(block_id)`、`wiki_patch(status, page_id)`。

`wiki_page.summary` 只是列表 / 搜索用的缓存；页面的 canonical 内容在 `wiki_section`。

---

## 11. Agent 工具

| 工具 | 作用 | 约束 |
|---|---|---|
| `learning_events_since(cursor)` | 取新事件 | 只读，≤500 条 |
| `wiki_search(q)` | 搜页面 / 段落 | 限 20 条 |
| `wiki_get_page(pageId)` | 读页 + 证据 | 只读 |
| `wiki_propose_patch(...)` | 写建议 | 必须有 evidence |
| `wiki_apply_patch(patchId)` | 应用 | 仅用户确认后 |
| `wiki_lint(spaceId)` | 缺口 / 重复 / 过时 | 只读 |
| `review_due(limit)` | 取到期 | 只读，不调模型 |
| `review_generate(conceptId, count)` | 现场出题 | 必须落库前校验 |
| `review_submit(itemId, answer, grade)` | 写回答 + 调度 | 用户动作 |

工具返回结构化的短结果；不要把整页 Wiki 塞回模型上下文。

---

## 12. UI

### 12.1 Wiki 页

- 左：空间 / 页面树（概念、章节、索引；待整理 12）
- 中：文章（summary → problem → mechanism → formula → 我的理解 → 关系 → 还没想通 → 学习轨迹）
- 右：证据（可点回原文）、整理建议、版本
- 顶部：AI patch 横幅（「想把你 12/12 的边注并进『我的理解』」→ 查看差异 / 接受 / 忽略）

### 12.2 回顾

- 首页顶部「今日回顾 3」卡；
- 打开时的便签式弹层（一次一题）；
- 答完显示：对照要点、证据、下次时间；
- 「这题问得不好」反馈入口。

### 12.3 视觉

- Wiki 文章用纸面底色、无卡片阴影；引用角标用蓝色 `[§4.2]`；
- 「我的理解」用金色左边线；「还没想通」用珊瑚色；
- 复习弹层用白底 + 一条进度线，不做得分动画。

---

## 13. 失败模式与对策

| 失败 | 表现 | 对策 |
|---|---|---|
| AI 编造 | 页面出现没有出处的句子 | 每句必须 evidence；lint 标红；不能 confirmed |
| 重复页 | 同一概念 3 页 | 别名 + 证据重叠去重；合并重定向 |
| 复习噪声 | 每次打开都被问，问题重复 | 只取到期；每次 ≤3；24h 不重复；可暂停 |
| 问题太简单 | 背定义 | 题型权重；禁止 yes/no；expected_points ≥2 |
| 问题太难 | 答不上来，挫败 | 难度 1–3；从 recall 开始；可「看提示」 |
| Token 成本 | 每次打开都生成 | 打开只查库；生成批量在章末；现场生成限 3 张 |
| 遗忘曲线失真 | 自评虚高 | 三档自评 + AI 对照要点；lapses 记录；不追求完美 |
| 页面过时 | 教材更新后页面还是旧的 | 源块 hash 变化 → `stale`；重新整理 |

---

## 14. 实施顺序

| 阶段 | 内容 | 验收 |
|---|---|---|
| W0 | `learning_event` + 游标 + 事件采集 | 读一章能回放事件 |
| W1 | Wiki 页 CRUD + 版本 + 证据 | 一页能从 2 条边注生成 |
| W2 | Curator（章末）→ patch 建议 + 确认 | 3 个 patch 可接受/拒绝 |
| W3 | 问题卡 + 调度 + 打开回顾 | 打开有 3 题，答完下次变 |
| W4 | Wiki lint + 跨章 connection | 能找到 1 个重复 / 1 个缺口 |
| W5 | 反馈与降权 | 「这题不好」生效 |

---

## 15. 验收清单

- [ ] 事件流能重建「什么时候读了什么、记了什么、问了什么」。
- [ ] Wiki 每一条课程性断言都能点回 `block_id`。
- [ ] AI 不能覆盖 `my_understanding`；只能建议。
- [ ] 页面合并后旧链接不 404。
- [ ] 打开工作台时，问题来自库里的到期卡，不调用 LLM。
- [ ] 每次最多 3 题；「稍后」24h 内不再自动弹。
- [ ] 答错会提前下次复习，并在页面「还没想通」留一条。
- [ ] 连续答对且间隔 >21 天会暂停，不无限追问。
- [ ] 没有证据的问题不入库；用户可以标记「这题问得不好」。
