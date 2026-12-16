# app/ · RL 学习工作台

当前 V1 的 **Host + Client 已接入 DSH**，并在本机 `web` profile 做过端到端测试。

```
app/
└── learning-core/          # 无 DSH 依赖，可单测
    ├── src/wiki-store.mjs  # 文件版 Wiki：pages / index / log / .history / 用户区保护
    ├── src/review-store.mjs# review_item / review_attempt + SM-2 调度
    ├── bin/learning-wiki.mjs
    ├── test/
    └── README.md
```

## 已实现

- `WikiStore`
  - `init()`：`AGENTS.md` / `index.md` / `log.md` / `pages/` / `.history/`
  - `writePage()`：写入前快照；AI 写入时保留 `## 我的理解`；刷新 index；追加 log
  - `restorePage()`：从快照撤销
  - `lint()`：缺标题 / 缺来源 / 缺用户区 / 重复标题 / 孤儿页
- `ReviewStore`
  - `addItems()`：校验 `expected_points >= 2`、`source_block_ids >= 1`
  - `due()`：`lapses → due_at → created_at`
  - `grade(0/3/5)`：SM-2，写 attempt，更新 interval/ease/lapses/due
  - `setSuspended()`、`stats()`
- 25 个 Node 单测，全部通过。

## 跑

```bash
cd app/learning-core
npm test

node bin/learning-wiki.mjs init --root /tmp/wiki --topic "LLM RL"
node bin/learning-wiki.mjs write --root /tmp/wiki --slug policy-gradient --file page.md
node bin/learning-wiki.mjs lint --root /tmp/wiki

# 重新编译章节 HTML（需要 pandoc）
npm run content:build
```

## 已接入 DSH（2026-12-14）

- 包名：`@local/rl-learning-workbench`，已安装到 `~/.dsh/profiles/web`。
- Host：`/learning/api/*`（status / chapters / chapter / chapter edit / note / notes / answers / ingest / tree / material / formula / wiki pages / page / write / restore / lint / review due / grade / add）。
- Client：DSH 左侧栏「学习」→ main 面板；「总览 / 阅读 / 知识树 / Wiki」四个 tab；左侧常驻**闯关课程地图**（章节关卡 + 金币 + 宝箱，窄面板变抽屉）；章节正文是 **Pandoc HTML + MathML + 内嵌 SVG 图**；编辑模式支持块级文字编辑、上下移动、新增（段落 / 小标题 / 引用 / 代码）与删除，公式可改 TeX 重新渲染，覆盖层保存/恢复；选中正文**直接出现批注浮窗**，保存后高亮选区并在右侧页边对齐显示；正文里的素材与外部链接收进独立的**推荐阅读**块，点击在**页内抽屉**里打开（不跳走）；AI「整理本章」、Wiki 搜索/编辑/撤销/删除、知识树、回顾弹层；右下角伙伴「小梯」会**按阅读进度**（每跨过 `pet.everyPercent`%，默认 10%）拿已读上文提问，固定 context 在 `~/.dsh/learning/pet-context.md`，点击轮换 6 种动作。
- 数据：`~/.dsh/learning/wiki/`（Markdown + index + log）、`~/.dsh/learning/workbench.db`（复习 + 边注 + 阅读页覆盖层 `chapter_edit`）与 `~/.dsh/learning/pet-context.md`（小梯提问的固定 context，可直接编辑）。
- 测试报告：`docs/design/09-V1-端到端测试报告.md`。

### 已做的端到端测试

- 未登录请求 → 401；带 DSH cookie → 200。
- 通过 API 写入页面 → 文件落盘、index/log 更新、面板可见。
- 面板里新建页面、编辑保存、撤销上一版。
- 添加到期问题卡 → 面板「回顾」弹层 → 三档自评 → `review_attempt` + 下次 due 更新。
- 阅读第 1 章 → 记边注 → 「整理本章」（真实 LLM）→ 生成 2 个 Wiki 页 + 4 张回顾卡 → 回顾弹层。
- lint / 单元测试 25 个全过。

### 注意

- 源码在 `app/learning-core/`，`~/.dsh/profiles/web/node_modules/@local/rl-learning-workbench/` 是安装拷贝；改完 `client.js` 要同步到 profile 并重载插件（或在有 dev watcher 时由 HMR 重建），Host 代码改动需要重启 DSH。
- 章末 ingest 已接真实 LLM，但只在「阅读 → 整理本章」手动触发；不做后台自动。
- 页边批注按 `block_id + quote` 定位；窄面板下页边栏会收成正文后的批注区，不再悬浮对齐。
- V1 不做多空间、事件流、patch 表、FSRS、embedding。

## 内容编译

`content/chapters/*.html` 由 `docs/curriculum/*.md` 经 Pandoc `--mathml` 生成：

```bash
cd app/learning-core
npm run content:build
```

要求本机有 `pandoc`。生成后重新安装/同步到 profile（或直接复制 `content/chapters`）。

## 下一步

1. 块级阅读：把章节切成 block_id，选中文字加边注 / 提问 / 材料跳转。
2. 首页与知识树面板：章节进度、依赖图、概念树。
3. query：用 `index.md` → 页面 → 块做划词提问上下文。
4. 多空间 / patch / 版本 / FSRS 等按使用情况再加。
