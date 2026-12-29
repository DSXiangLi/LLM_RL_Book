# AGENTS.md

本文件是这个仓库的「工作约定」，给未来的 AI 协作者和人看。**动手前先读完。**

---

## 1. 项目是什么

一个**大模型 RL 训练的个人学习工作台**：把 12 章课程做成可读、可批注、可提问、可长出个人知识树的阅读工作台；AI 随阅读小节整理概念—论文关系图，并在打开时基于历史出回顾题。

- 学科内容：LLM 的强化学习训练（对齐 → RLVR → 系统 → 环境 → 智能体）
- 形态：DSH 插件（独立 main 面板 + 侧栏入口），本地优先
- 当前阶段：**V1 全链路已接入 DSH**（`app/learning-core`：总览 / 章节 HTML+MathML 阅读 / 块级增删与公式编辑 / block_id 划词边注与提问 / 推荐阅读与页内抽屉 / 小梯按阅读进度提问 / 知识树 / 复习调度 + main 面板）；**Wiki 已按 `docs/design/20` 删除**，旧目录归档为 `~/.dsh/learning/wiki-archive/`；**T1 训练台已改为 Google Colab 远端执行**；自由图、交互沙盒待做
- 3D 场景保留为章节内的可选实验，不再承担工作台骨架（见 `docs/design/06` §1.3）

**目标不是「做一个好看的课程页」，而是做一种新的学习模式**：纸面阅读 + 页边批注 + 可追溯的概念—论文知识树 + 基于历史的提取练习。

---

## 2. 目录结构

```
/
├── AGENTS.md                  ← 本文件
├── DESIGN.md                  ← 章节阅读页视觉系统；所有新章节 HTML 必须遵循
├── docs/
│   ├── curriculum/            章节教案（Markdown，内容侧）
│   ├── design/                设计文档（编号 00–28；用途见 §7）
│   │   ├── 00-项目约束.md
│   │   ├── 01-学习链路与关卡模型.md
│   │   ├── 02-竞品调研.md
│   │   ├── 03-视觉与体验策略.md
│   │   ├── 04-系统性学习大纲.md
│   │   ├── 05-交互审查与论文卡片.md
│   │   ├── 06-工具生态调研-DSH插件与学习工作台.md
│   │   ├── 06-学习工作台-完整方案.md
│   │   ├── 07-LLM-Wiki-实现原理.md
│   │   ├── 08-LLM-Wiki-V1轻量实现.md
│   │   ├── 09-V1-端到端测试报告.md
│   │   ├── 10-学习界面重构-课程地图与页边批注.md
│   │   ├── 11-阅读页优化-块编辑-推荐阅读-小梯进度提问.md
│   │   ├── 12-小梯双向交互与出题动效.md
│   │   ├── 13-墨径-迷宫阅览室视觉系统.md
│   │   ├── 14-深空远征舱-科幻游戏化界面.md
│   │   ├── 15-迷宫漫游-左侧休息模式.md
│   │   ├── 16-章节阅读页-DesignArena编辑台规范.md
│   │   ├── 17-正文素材关联-候选阅读.md
│   │   ├── 18-边注句尾标签与自测式回顾.md
│   │   ├── 19-交互实验与验证.md
│   │   ├── 20-知识树-从阅读中长出的概念网络.md
│   │   ├── 21-章格-逐章页面演化.md
│   │   ├── 22-每章动手训练-Lab规范与第1章过滤式SFT.md
│   │   ├── 23-论文卡片-关键信息抽取标准.md
│   │   ├── 24-动手实验-T1-训练视窗.md
│   │   ├── 25-Colab-远端训练工作台.md
│   │   ├── 26-首页-远征航道-第一人称章节走廊.md
│   │   ├── 27-视觉统一-黑场电光蓝首页与航图.md
│   │   ├── 28-路线图-全程航迹.md
│   │   └── preview/           设计截图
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
│   └── learning-core/         V1：DSH 插件 + 核心（知识树 / 复习）
│       ├── index.js           Host API + 知识树抽取队列
│       ├── client.js          main 面板：阅读 / 知识树 / 回顾
│       ├── src/tree-store.mjs       tree.json / extraction.json / log / 快照
│       ├── src/tree-extractor.mjs   切片 / 提示词 / 校验 / 去重 / 合并
│       ├── src/tree-actions.mjs     确认 / 拒绝 / 合并 / 改定义 / 题目生效
│       ├── src/review-store.mjs     复习调度 + 节点/边目标 + 薄弱计算
│       ├── src/learning-service.mjs
│       ├── content/chapters/        章节正文与 chXX.blocks.json（构建时打包）
│       ├── bin/build-content.mjs
│       └── test/
├── labs/
│   └── ch01-filtered-sft/     # T1 过滤式 SFT 动手训练台（Colab 远端）
│       ├── lab_server.py      # FastAPI：Colab 控制 API、源码、报告与旧步骤兼容
│       ├── web/               # 训练台前端（无构建步骤）
│       ├── src/               # 答案校验 / 指标 / 采样 / SFT / 推理 + Colab 编排
│       ├── scripts/colab_job.py # 在 Colab 内安装依赖并跑完整 flow
│       ├── COLAB.md           # Google Colab 设置与运行
│       └── README.md
├── design/
│   ├── rl-workbench/          视觉原型（home / reader / tree / wiki）
│   └── reader-candidates/     章节阅读页 5 个视觉候选与定稿样张
└── prototype/                 早期翻页原型（参考用，不再扩展）
```

---

## 3. 硬性约定

### 3.1 内容与个人数据分离
- 章节的**知识内容**写在 `docs/curriculum/*.md` 与 `docs/reference/INDEX.md`（Markdown，内容侧）。
- 构建产物（块 JSON、block_id、材料清单）写在 `content/chapters/*.json`，由构建器生成。
- **用户的编辑、边注、问题、章节覆盖层**存本机 SQLite（`~/.dsh/learning/workbench.db`），按 `block_id` 贴回内容；**知识树**存 `~/.dsh/learning/tree/`；旧 Wiki 归档到 `~/.dsh/learning/wiki-archive/`，不再读写；都不写回 Markdown。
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

### 3.5 章节视觉统一（硬规则）
- **所有章节阅读页 / 章节 HTML 的视觉必须遵循根目录 `DESIGN.md`**（定稿：D · 黑场电光蓝）。第 3 章起、以及重做第 1–2 章时，不得另起配色、字体、圆角、阴影或布局。
- 新章节的内容骨架与语义仍按 `docs/design/16` §6；章节内容里不写 `<style>`、内联 `style=""`、页面级颜色 / 字体 / 间距。
- 新章节开工先过 `DESIGN.md` §9 验收清单与 §10.4 生产 SOP；章格 / 专色按 §11 与 `docs/design/21`。章节内交互实验按 `docs/design/19`（视觉见 `DESIGN.md` §5.9 / §5.12）；论文 / 讲义 / 代码卡片的关键信息图按 `docs/design/23`（位置与字段见 `docs/design/17`，视觉见 `DESIGN.md` §5.7）；章末动手训练 T 按 `docs/design/22`，入口卡与全屏视窗按 `docs/design/24`，当前 Colab 控制台按 `docs/design/25`（视觉见 `DESIGN.md` §5.15）。
- 需要新增视觉组件或改变视觉决定时，**先改 `DESIGN.md`** 并说明理由，再改实现；不能在某一章里临时发挥。
- 独立样张必须复用 `DESIGN.md` 指定的 tokens / 组件；生产阅读页由阅读器主题套用同一套 tokens。

### 3.6 版权边界
- 引用论文观点：用自己的话复述 + 标注 arXiv 编号，不整段翻译。
- 视觉资产（3D 模型、贴图、音效）必须自制或有明确可商用授权。
- 课程视频素材**不得**剪进产品对外发布。

### 3.7 章节动手训练（T）
- 每章 1 个 `T<n>` 动手训练；它不是章内交互，**不占** 3 个交互名额，另计 2–4h。规则见 `docs/design/22-每章动手训练-Lab规范与第1章过滤式SFT.md`。
- T 是本仓库代码 + 真实训练 + 报告，不做成页内滑块；必须先猜、有一个对照、有一份报告。
- 第 1 章 T1 = 过滤式 SFT（默认 2 轮：采样 → 过滤 → SFT → 再采样），训练台在 `labs/ch01-filtered-sft/`；章节只放入口，不写训练代码。
- 阅读页章末（当前第 1 章 §7）只放标题 + T1 入口卡，核心信息在独立训练视窗；入口卡与全屏视窗结构见 `docs/design/24`，视觉见 `DESIGN.md` §5.15。
- 免费云 GPU 路线：**Google Colab 托管 MCP**（默认 T4），本机工作台负责连接 / 上传 / 启动 / 回传，训练在 Colab 后台执行。设置见 `labs/ch01-filtered-sft/COLAB.md`，设计见 `docs/design/25-Colab-远端训练工作台.md`。
- 托管 MCP 没有 `create_notebook` 工具；工作台生成 `.ipynb` 并随源码上传。浏览器版 `colab-mcp` 依赖已打开的笔记本标签页，不能替代无人值守训练。
- 分享入口：`labs/ch01-filtered-sft/notebooks/T1-filtered-sft.ipynb` 通过 GitHub 直接 clone 原仓库并运行原始 `src/` / `scripts/`，不内嵌源码；他人从 GitHub 或 Colab badge 打开。改 notebook 入口逻辑后运行 `scripts/build_colab_notebook.py` 刷新。私有仓库需 Colab Secret `GITHUB_TOKEN`；公开分享必须使用公开代码仓库。
- 参考代码许可要写明；无显式许可的仓库只引链接与概念，不复制。模型与数据许可也要可追溯。

---

## 4. 命令

```bash
# 当前已落地：V1 全链路（阅读 / 边注 / 知识树 / 回顾）
cd app/learning-core && npm test

# 重新编译章节 HTML 与块索引（需要 pandoc）
cd app/learning-core && npm run content:build

# 第 1 章 T1 动手训练台（本机控制台 + Google Colab 远端）
cd labs/ch01-filtered-sft && python -m pip install -r requirements.txt && python lab_server.py --port 8765

# T1 一次性 Google 认证（详见 COLAB.md）
# gcloud services enable colaboratory.googleapis.com --project <PROJECT_ID>
# gcloud auth application-default login --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory
# gcloud auth application-default set-quota-project <PROJECT_ID>

# T1 测试：MCP / runtime 文件 / 编排 / 页面
cd labs/ch01-filtered-sft && python -m unittest discover -s tests -v

# 旧 Cloud Studio 路线（历史备选，不在工作台 UI）
cd labs/ch01-filtered-sft && bash scripts/cloudstudio_run.sh

# 手动验收知识树：阅读页越过小节标题自动整理；树页可确认/拒绝/合并/重试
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
3. **AI 是编辑，不是作者**：知识树的 AI 输出是提议或低风险自动应用；新概念、定义、关系、合并、删除必须确认。
4. **一切可追溯**：边注、问题、知识树来源、回顾题都带 `block_id`；没有出处的内容不进「已确认」。
5. **知识树随小节增长**：读完一节自动抽取，新概念 / 新边进入 `proposed`；已有确认概念追加来源，用户确认后才生效。
6. **删除 Wiki，只留知识树**：树是唯一结构层，存 `~/.dsh/learning/tree/`（tree.json + extraction.json + log.jsonl + 快照）；不生成章节摘要或 Wiki 长文；事件流、版本表、多空间、embedding 后置。
7. **3D 场景可选**：章节内可作为实验；不承担工作台骨架。
8. **V1 不做重结构**：不建事件流、`wiki_patch`、`wiki_revision`、多 `wiki_space`、FSRS/embedding；出现具体不便再加。
9. **T1 训练在 Colab 远端**：本机 `lab_server.py` 是控制面，不承担 GPU 训练；只通过托管 MCP 管 runtime/session/执行，长作业后台跑，日志和结果用 runtime 文件接口回传。浏览器版 notebook MCP 只作交互式备选，不替代无人值守路线。

---

## 7. 文档索引

| 想知道 | 看 |
|---|---|
| 这个项目为什么做、边界在哪 | `docs/design/00-项目约束.md` |
| 工作台的产品 / 页面 / 数据 / 插件方案 | `docs/design/06-学习工作台-完整方案.md` |
| LLM-Wiki 的历史目标形态（已被 `20` 取代） | `docs/design/07-LLM-Wiki-实现原理.md` |
| V1 Wiki 轻量实现（已被 `20` 取代） | `docs/design/08-LLM-Wiki-V1轻量实现.md` |
| V1 端到端测试结果 / 已知限制 | `docs/design/09-V1-端到端测试报告.md` |
| 课程地图 / 页边批注 / 伙伴小梯 | `docs/design/10-学习界面重构-课程地图与页边批注.md` |
| 块级增删 / 推荐阅读 / 小梯按进度提问 | `docs/design/11-阅读页优化-块编辑-推荐阅读-小梯进度提问.md` |
| 小梯双向问答 / 出题判卷 / 交互动效 | `docs/design/12-小梯双向交互与出题动效.md` |
| 深空远征舱：工作台外壳、总览与左侧迷宫 | `docs/design/14-深空远征舱-科幻游戏化界面.md` |
| 交互准入 / 论文卡片三层信息（早期模型，已由 `19` / `23` 细化） | `docs/design/05-交互审查与论文卡片.md` |
| **章节阅读页视觉系统（定稿：D · 黑场电光蓝；所有新章节 HTML 必须遵循；§9 验收 / §10.4 SOP / §11 章格与专色）** | **`DESIGN.md`** |
| 章节内容呈现规范：骨架 / 问题 / 实验 / 图表 / 自测的语义契约 | `docs/design/16-章节阅读页-DesignArena编辑台规范.md`（§6；视觉部分已被 `DESIGN.md` 取代） |
| 重点段落挂候选阅读（论文 / 讲义 / GitHub，带位置） | `docs/design/17-正文素材关联-候选阅读.md` |
| 边注句尾小标签 / 回顾只提问不记答案 | `docs/design/18-边注句尾标签与自测式回顾.md` |
| 章节交互实验的准入、挂载与验证 | `docs/design/19-交互实验与验证.md` |
| **知识树：从阅读中长出的概念网络（当前结构层，Wiki 已删除）** | **`docs/design/20-知识树-从阅读中长出的概念网络.md`** |
| 逐章页面演化：四种「章格」与第 2–12 章排期（已并入 DESIGN.md §11） | `docs/design/21-章格-逐章页面演化.md` |
| **每章动手训练 T：通用规范与第 1 章过滤式 SFT 实验设计** | `docs/design/22-每章动手训练-Lab规范与第1章过滤式SFT.md` |
| **论文卡片的关键信息（截图 / 图表）：抽取与注入标准** | `docs/design/23-论文卡片-关键信息抽取标准.md` |
| **动手实验 T1：训练视窗结构（入口卡 / 全屏视窗 / 左代码；右侧工作台以 25 为准）** | `docs/design/24-动手实验-T1-训练视窗.md` |
| **T1 Colab 远端训练工作台（当前）** | **`docs/design/25-Colab-远端训练工作台.md`** |
| **首页「远征航道」：第一人称 3D 章节走廊（当前）** | **`docs/design/26-首页-远征航道-第一人称章节走廊.md`** |
| **视觉统一：黑场电光蓝首页与航图（当前）** | **`docs/design/27-视觉统一-黑场电光蓝首页与航图.md`** |
| **路线图：全屏「全程航迹」（首页 / 阅读页）** | **`docs/design/28-路线图-全程航迹.md`** |
| **Google Colab API / 托管 MCP / runtime 文件接口参考** | **`docs/reference/Colab-API与MCP.md`** |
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
