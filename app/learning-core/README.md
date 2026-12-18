# @local/learning-core

V1 轻量核心：文件版 Wiki 存储 + 复习调度。无 DSH / 无第三方依赖，先把地基跑通。

对应设计：`docs/design/08-LLM-Wiki-V1轻量实现.md`

## 包含

- `WikiStore`：`AGENTS.md` / `index.md` / `log.md` / `pages/*.md` / `.history/`
  - 写入前快照，最多保留 20 份
  - AI 写入时保留 `## 我的理解` 用户区
  - 生成 index，追加 append-only log
  - 撤销、lint、链接/孤儿检查
- `ReviewStore`：`review_item` / `review_attempt` 两张表
  - 到期排序（lapses → due → created）
  - SM-2 三档评分（0 / 3 / 5）
  - 暂停、统计

## 论文页内阅读器

`viewer/` 是阅读页抽屉里打开本地论文的自带阅读器：按 `data-page` 跳页，按 `data-highlight` 在 PDF 文本层高亮原文。它使用随插件分发的 PDF.js（Apache-2.0，许可证见 `viewer/pdfjs/LICENSE`），不需要联网；接口见 `docs/design/17-正文素材关联-候选阅读.md` §2.7。

## 测试

```bash
cd app/learning-core
npm test
```

## CLI（手动验收）

```bash
node bin/learning-wiki.mjs init --root /tmp/wiki --topic "LLM RL"
node bin/learning-wiki.mjs write --root /tmp/wiki --slug policy-gradient --file page.md
node bin/learning-wiki.mjs index --root /tmp/wiki
node bin/learning-wiki.mjs lint --root /tmp/wiki
node bin/learning-wiki.mjs due --db /tmp/review.db
node bin/learning-wiki.mjs grade --db /tmp/review.db --id r_x --grade 5 --answer "说清了"
```

## 下一步（不在本包）

- DSH Host 把 `WikiStore` / `ReviewStore` 包成 `learning_*` 工具；
- Client 的 Wiki 文章 / 首页回顾接入；
- 章末 ingest 的 agent 会话；
- 事件流、patch 表、多空间、FSRS 等按 `07` 的目标形态后置。
