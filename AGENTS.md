# AGENTS.md

本文件是这个仓库的「工作约定」，给未来的 AI 协作者和人看。**动手前先读完。**

---

## 1. 项目是什么

一个**大模型 RL 训练的个人学习工作台**：把 12 章课程做成可读、可批注、可提问、可长出个人 Wiki 的阅读工作台；AI 根据阅读历史整理知识树与 Wiki，并在打开时基于历史出回顾题。

- 学科内容：LLM 的强化学习训练（对齐 → RLVR → 系统 → 环境 → 智能体）
- 形态：DSH 插件（独立 main 面板 + 侧栏入口），本地优先
- 当前阶段：**V1 全链路已接入 DSH**（`app/learning-core`：总览 / 章节 HTML+MathML 阅读 / 块级增删与公式编辑 / block_id 划词边注与提问 / 推荐阅读与页内抽屉 / 小梯按阅读进度提问 / 知识树 / Wiki 搜索 / 章末 ingest / 文件版 Wiki / 复习调度 + main 面板），已做端到端测试；自由图、交互沙盒待做
- 3D 场景保留为章节内的可选实验，不再承担工作台骨架（见 `docs/design/06` §1.3）

**目标不是「做一个好看的课程页」，而是做一种新的学习模式**：纸面阅读 + 页边批注 + 可追溯的个人 Wiki + 基于历史的提取练习。

---

## 2. 目录结构

```
/
├── AGENTS.md                  ← 本文件
├── docs/
│   ├── curriculum/            章节教案（Markdown，内容侧）
│   ├── design/                设计文档
│   │   ├── 00-项目约束.md
│   │   ├── 01-学习链路与关卡模型.md
│   │   ├── 02-竞品调研.md
│   │   ├── 03-视觉与体验策略.md
│   │   ├── 05-交互审查与论文卡片.md
│   │   ├── 06-学习工作台-完整方案.md
│   │   ├── 07-LLM-Wiki-实现原理.md
│   │   ├── 08-LLM-Wiki-V1轻量实现.md
│   │   ├── 09-V1-端到端测试报告.md
│   │   ├── 10-学习界面重构-课程地图与页边批注.md
│   │   └── 11-阅读页优化-块编辑-推荐阅读-小梯进度提问.md
│   └── reference/             原始素材（只读）
│       ├── 00_课程讲义/
│       ├── 00_课程视频/
│       ├── 01_必读论文_课程指定/
│       ├── 02_开源模型技术报告/
│       ├── 03_综述与延伸/
│       ├── 04_补充论文/
│       ├── INDEX.md
│       ├── 02_论文选型.md
│       ├── 不可分发清单.md
│       └── 版权与合规说明.md
├── app/
│   ├── README.md
│   └── learning-core/         V1：DSH 插件 + 核心（文件版 Wiki / 复习 / ingest）
│       ├── index.js           Host API + LLM ingest
│       ├── client.js          main 面板：阅读 / Wiki / 回顾
│       ├── src/wiki-store.mjs
│       ├── src/review-store.mjs
│       ├── src/learning-service.mjs
│       ├── content/chapters/  章节正文（构建时打包）
│       ├── bin/learning-wiki.mjs
│       └── test/
├── design/rl-workbench/       视觉原型（home / reader / tree / wiki）
└── prototype/                 早期翻页原型（参考用，不再扩展）
```

---

## 3. 硬性约定

### 3.1 内容与个人数据分离
- 章节的**知识内容**写在 `docs/curriculum/*.md` 与 `docs/reference/INDEX.md`（Markdown，内容侧）。
- 构建产物（块 JSON、block_id、材料清单）写在 `content/chapters/*.json`，由构建器生成。
- **用户的编辑、边注、问题、Wiki 覆盖层**存本机 SQLite / `~/.dsh/learning/wiki/`，按 `block_id` 贴回内容；不写回 Markdown。
- 不要把知识内容硬编码进组件；改教材不应改代码。

### 3.2 素材只读
- `docs/reference/**` 下的 PDF、视频、笔记**不得修改、不得重命名**。
- 建议阅读的论文在 `docs/reference/05_推荐阅读论文/` 有一份本地汇总副本（`INDEX.md` / `index.json`）；它是 01–04 里推荐论文的镜像，不替代原始目录。
- 需要引用时用相对路径 + 页码（如 `../reference/00_课程讲义/Stanford/CS336_L16_RLVR.pdf#page=18`）。
- 这些素材的再分发受 `版权与合规说明.md` 约束，**不要把 PDF/视频提交到公开仓库**。

### 3.3 大文件不入库
- `*.mp4`、`*.mp3`、`*.wav`、`*.srt` 一律 git 忽略。
- 单文件 >50MB 的二进制，先问，再加。
- 视频的获取方式写在 `docs/reference/00_课程视频/视频下载链接.md`，**不要改成提交视频文件**。

### 3.4 文档先行
- 任何结构性改动（加章节、改关卡模型、改交互流程），先改 `docs/design/`，再改代码。
- 设计文档里写「决定」与「理由」，不写「讨论过程」。

### 3.5 版权边界
- 引用论文观点：用自己的话复述 + 标注 arXiv 编号，不整段翻译。
- 视觉资产（3D 模型、贴图、音效）必须自制或有明确可商用授权。
- 课程视频素材**不得**剪进产品对外发布。

---

## 4. 命令

```bash
# 当前已落地：V1 全链路（阅读 / 边注 / ingest / Wiki / 回顾）
cd app/learning-core && npm test   # 40 tests

# 手动验收
node app/learning-core/bin/learning-wiki.mjs init --root /tmp/wiki --topic "LLM RL"
node app/learning-core/bin/learning-wiki.mjs lint --root /tmp/wiki

# 重新编译章节 HTML（需要 pandoc）
cd app/learning-core && npm run content:build

# 预计技术栈（DSH 插件 Host + Client）
pnpm dev          # 本地开发（待实现）
pnpm build        # 构建（待实现）
pnpm lint
pnpm test
```

---

## 5. 分工边界

| 角色 | 负责 | 不负责 |
|---|---|---|
| 用户（作者） | 教材内容、讲解视频制作、知识准确性 | 场景视觉、交互机制、工程实现 |
| AI（协作者） | 视觉与体验设计、界面/交互实现、数据结构、工程 | 改写学科内容、判断知识对错 |

遇到内容层面的疑问（某篇论文该不该进某章），**提出来问，不要自行决定**。

---

## 6. 关键设计决定（不要轻易推翻）

1. **阅读优先**：阅读页是主界面；提问、边注、材料都在页边/抽屉里，不长期占正文版面。
2. **内容只读 + 用户覆盖层**：正文按块编辑，改的是本机覆盖层；原文可恢复、可合并。
3. **AI 是编辑，不是作者**：Wiki / 知识树的 AI 输出是提议或低风险自动应用；定义、合并、删除必须确认。
4. **一切可追溯**：边注、问题、Wiki 断言、回顾题都带 `block_id`；没有出处的内容不进「已确认」。
5. **知识树章末提议**：章末自动生成 `proposed` 节点，用户确认后才进树。
6. **Wiki 先文件版**：V1 用 Markdown 文件 + 生成 index + append-only log；事件流、patch、版本表、多空间后置。
7. **3D 场景可选**：章节内可作为实验；不承担工作台骨架。
8. **V1 不做重结构**：不建事件流、`wiki_patch`、`wiki_revision`、多 `wiki_space`、FSRS/embedding；出现具体不便再加。

---

## 7. 文档索引

| 想知道 | 看 |
|---|---|
| 这个项目为什么做、边界在哪 | `docs/design/00-项目约束.md` |
| 工作台的产品 / 页面 / 数据 / 插件方案 | `docs/design/06-学习工作台-完整方案.md` |
| LLM-Wiki 的目标形态 | `docs/design/07-LLM-Wiki-实现原理.md` |
| V1 先做什么、不做什么 | `docs/design/08-LLM-Wiki-V1轻量实现.md` |
| V1 端到端测试结果 / 已知限制 | `docs/design/09-V1-端到端测试报告.md` |
| 课程地图 / 页边批注 / 伙伴小梯 | `docs/design/10-学习界面重构-课程地图与页边批注.md` |
| 块级增删 / 推荐阅读 / 小梯按进度提问 | `docs/design/11-阅读页优化-块编辑-推荐阅读-小梯进度提问.md` |
| 小梯双向问答 / 出题判卷 / 交互动效 | `docs/design/12-小梯双向交互与出题动效.md` |
| 深空远征舱：工作台外壳、总览与左侧迷宫 | `docs/design/14-深空远征舱-科幻游戏化界面.md` |
| 章节阅读页：纸面编辑台 / 内容呈现规范（第 3 章起照此写） | `docs/design/16-章节阅读页-DesignArena编辑台规范.md` |
| 重点段落挂候选阅读（论文 / 讲义 / GitHub，带位置） | `docs/design/17-正文素材关联-候选阅读.md` |
| 边注句尾小标签 / 回顾只提问不记答案 | `docs/design/18-边注句尾标签与自测式回顾.md` |
| 迷宫漫游：左侧可玩的休息模式 | `docs/design/15-迷宫漫游-左侧休息模式.md` |
| 墨径：迷宫阅览室（历史尝试，已被取代） | `docs/design/13-墨径-迷宫阅览室视觉系统.md` |
| 视觉原型 | `design/rl-workbench/` |
| V1 核心代码 | `app/learning-core/README.md` |
| 学什么、按什么顺序 | `docs/reference/INDEX.md` |
| 推荐阅读论文的本地副本与索引 | `docs/reference/05_推荐阅读论文/INDEX.md` |
| 某一讲在哪、缺不缺 | `docs/reference/00_课程讲义/README.md` |
| 哪个论文该读、为什么 | `docs/reference/02_论文选型.md` |
| 哪份文件能不能给出去 | `docs/reference/不可分发清单.md` |
| 能不能对外分享（条款） | `docs/reference/版权与合规说明.md` |
