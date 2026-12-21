# app/ · RL 学习工作台

当前 V1 的 **Host + Client 已接入 DSH**，并在本机 `web` profile 做过端到端测试。结构层已按 `docs/design/20` 从 Wiki 换成**知识树**。

```
app/
└── learning-core/               # 无 DSH 依赖，可单测
    ├── src/tree-store.mjs       # tree.json / extraction.json / log / 快照
    ├── src/tree-extractor.mjs   # 切片 / 提示词 / 校验 / 去重 / 合并
    ├── src/tree-actions.mjs     # 确认 / 拒绝 / 合并 / 改定义
    ├── src/review-store.mjs     # 复习调度 + 节点/边目标 + 薄弱计算
    ├── bin/build-content.mjs    # 章节 HTML + 块索引
    ├── test/
    └── README.md
```

## 已实现

- **阅读与笔记**：章节 HTML + MathML、块级编辑、block_id 边注、推荐阅读抽屉、交互实验、小梯按进度提问/出题/双向问答。
- **知识树**：
  - `build-content.mjs` 输出 `chXX.blocks.json`（块 id / 文本 / hash / 论文 refs）。
  - 阅读页越过小节标题或到章末，向 Host 报告边界；Host 后台按水位切片、调用 LLM 抽取，不阻塞阅读。
  - 新概念 / 新边 / 新问题进入 `proposed` 批次；树页可整批或逐条确认、拒绝、合并到已有概念、改定义。
  - 已有确认概念自动追加来源；论文节点从 `materials.json` 确定性创建；跨章关系通过已有概念索引建立。
  - 树页是“焦点 + 展开”图 + 检查卡 + 待确认 + 章节整理；筛选章节 / 关系类型 / 论文 / 待确认 / 薄弱。
  - 复习卡绑定到节点或边；答不好在树里显示薄弱，连续两次答好恢复。
  - 原稿更新后来源标 stale；可重新整理整章，保留已确认结构。
- **Wiki 已删除**：界面、接口、`WikiStore`、Wiki CLI 和章末 ingest 都已移除；旧目录归档为 `~/.dsh/learning/wiki-archive/`。
- 旧复习卡（`page_slug`）继续可用。

## 跑

```bash
cd app/learning-core
npm test

# 重新编译章节 HTML 与块索引（需要 pandoc）
npm run content:build
```

## 已接入 DSH

- 包名：`@local/rl-learning-workbench`，安装到 `~/.dsh/profiles/web`。
- Host：`/learning/api/*`：status / chapters / chapter / chapter edit / note / notes / ask / formula / pet / tree（ingest / retry / confirm / reject / merge / definition / state）/ material / review due / grade / add。
- Client：DSH 左侧栏「学习」→ main 面板；「总览 / 阅读 / 知识树」三个 tab；知识树页在桌面是索引 + 焦点图 + 检查卡三栏，窄面板叠放。
- 数据：`~/.dsh/learning/tree/`（知识树）、`~/.dsh/learning/workbench.db`（复习 + 边注 + 章节覆盖层 + 阅读进度）、`~/.dsh/learning/pet-context.md`（小梯固定 context）、`~/.dsh/learning/wiki-archive/`（旧 Wiki 归档）。

### 注意

- 源码在 `app/learning-core/`，`~/.dsh/profiles/web/node_modules/@local/rl-learning-workbench/` 是安装拷贝；改完 `client.js` / Host / 数据文件要同步到 profile。Host 代码改动后重载插件（如通过插件管理禁用再启用）。
- 抽取由阅读边界自动触发；失败保留水位，在树页或章节入口重试。
- 知识树抽取最多输出新概念 ≤3、新边 ≤8、问题 ≤4；宁少勿多。

## 内容编译

`content/chapters/*.html` 与 `*.blocks.json` 由 `docs/curriculum/*.md` 经 Pandoc `--mathml` 生成：

```bash
cd app/learning-core
npm run content:build
```

要求本机有 `pandoc`。生成后同步 `content/chapters` 到 profile。
