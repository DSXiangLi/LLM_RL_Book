# @local/rl-learning-workbench

DSH 插件核心：**从阅读中长出的知识树** + 复习调度。对应 `docs/design/20-知识树-从阅读中长出的概念网络.md`。

Wiki 已删除；旧目录 `~/.dsh/learning/wiki/` 在首次启动时归档为 `wiki-archive/`，不再读写。

## 包含

- `src/tree-store.mjs`：知识树文件存储
  - `tree.json`（节点 / 边 / 问题 / revision）
  - `extraction.json`（每章水位、内容 hash、最近错误、最近一批摘要）
  - `log.jsonl`（追加式操作记录）
  - `.history/`（最近 20 份 `tree.json` 快照，写入前自动留）
  - 单写者队列 + 临时文件原子替换
- `src/tree-extractor.mjs`
  - 按 `block_id` 水位切片；提示词只带本片段、论文 refs、已有概念索引、用户边注（仅作线索）
  - 解析 / 校验：定义 ≤ 60 字、边白名单、claim ≤ 60 字、证据必须在本片段、`prerequisite` 不成环、`contrast` 对称、每批上限
  - 复用已有概念只追加来源，不覆盖已确认定义；拒绝的标题 / 别名 / 边进入抑制
  - 论文节点由服务端按 `refs` 确定性创建；问题先 pending，目标确认后生效
- `src/tree-actions.mjs`：确认 / 拒绝 / 合并 / 改定义 / 题目生效与撤销
- `src/review-store.mjs`：SM-2 复习调度
  - 旧卡继续用 `page_slug`；新卡用 `target_kind` + `target_id`（概念 / 边）
  - `targetMastery()` / `weakTargets()`：最近一次答错或累计 ≥ 2 次 lapse 为薄弱，连续两次答好回到稳定
- `src/learning-service.mjs`：阅读 / 边注 / 复习 / 知识树服务；Host 注入 LLM
  - 每章后台队列：同一章同时只跑一个抽取任务，运行中只记住更远的边界
  - 非章末且正文块不足 2 块时先不调用模型
- `index.js`：Host 路由 `/learning/api/*`
- `bin/build-content.mjs`：章节 Markdown → HTML + `chXX.blocks.json`
- `viewer/`：阅读抽屉里的本地论文阅读器（PDF.js，Apache-2.0）

## 数据位置

```
~/.dsh/learning/
├── tree/tree.json          # 概念 / 论文 / 关系 / 问题
├── tree/extraction.json    # 每章抽取水位
├── tree/log.jsonl
├── tree/.history/
├── workbench.db            # 边注、章节覆盖层、阅读进度、复习
├── pet-context.md          # 小梯出题 context（可直接改）
└── wiki-archive/           # 旧 Wiki 归档，不参与新流程
```

## 内容构建

```bash
cd app/learning-core
npm run content:build   # 需要 pandoc；同时输出 chXX.blocks.json 与论文 refs
```

`blocks.json` 的 `blockId` 与阅读页 HTML 的 `data-block-id` 一一对应，内容测试会核对；论文 refs 只保留能落到 `content/materials.json` 的本地论文。

发现 / 讲义 / 代码卡片的关键信息截图可用 `npm run refs:refresh -- ch02` 重新生成并注入（脚本与标准见 `docs/design/23-论文卡片-关键信息抽取标准.md`）。

章节 Markdown 里的 `<img src="figures/<name>">` 会在构建时改写成 `/learning/api/figure?name=<name>`；图片由 Host 从 `content/figures/` 提供并缓存，不再把几十张卡片图塞进同一份章节 HTML。

论文链接会按 `content/materials.json` 补上完整题名、作者和年份；阅读页把「延伸阅读」里的论文行折成可展开的论文卡片，展开看关键信息并跳到原文。论文专属的截图 / 表格放在该论文的 `.rlw-refs` 项里（`.rlw-paper-extra`，只用 div / img，避免新增 `data-block-id`）。

## 测试

```bash
cd app/learning-core
npm test
```

覆盖：块索引与 HTML 对齐、树存储快照 / 串行写、抽取校验 / 幂等 / 水位、按小节增长、跨章边、拒绝抑制、合并、内容更新后的来源失效与重新整理、复习目标与薄弱、旧复习卡兼容、Wiki 目录归档。

## Host 接口

- `GET  /tree`：完整树 + 抽取状态 + 薄弱目标 + 边注 + 来源失效标记
- `GET  /tree/state`：轻量状态（轮询用）
- `POST /tree/ingest`：报告阅读边界（后台队列）
- `POST /tree/retry`：手动整理 / 失败重试 / 原稿更新后重新整理（`force`）
- `POST /tree/confirm` / `reject` / `merge` / `definition`
- `POST /lab/t1/start`：检测 8765，未运行则按 `labDir` 后台启动 T1 训练台（`lab_server.py`），健康后返回；阅读视窗打开时调用
- 阅读、边注、章节覆盖层、复习与 `/pet/*` 路由保持不变；Wiki 路由已删除

T1 的默认目录由插件配置 `labDir` 指定（默认本仓库 `labs/ch01-filtered-sft`）。如果只安装插件包而不携带 lab，需要显式配置 `labDir`。
