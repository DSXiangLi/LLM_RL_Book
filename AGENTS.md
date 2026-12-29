# AGENTS.md

仓库工作约定，动手前读完。

## 项目

大模型 RL 训练的个人学习工作台：DSH 插件、本地优先，做「课程阅读 + 页边批注 + 知识树 + 复习」。学科内容是 LLM 的强化学习训练（对齐 → RLVR → 系统 → 环境 → 智能体）。

- 顶层：`app/learning-core/`（V1 插件与核心）、`labs/ch01-filtered-sft/`（T1 训练台）、`docs/`、`design/`、`prototype/`
- 当前：V1 全链路已接入 DSH；旧 Wiki 已删除，知识树是唯一结构层；T1 训练走 Google Colab 远端
- `DESIGN.md` 是章节视觉系统；`docs/design/` 是设计文档（编号 00–28）

## 硬性约定

- **内容与个人数据分离**：教材在 `docs/curriculum/*.md` 与 `docs/reference/`；构建产物（块 JSON、block_id、材料清单）在 `app/learning-core/content/chapters/`，由构建器生成；用户编辑/边注/问题/覆盖层存本机 SQLite `~/.dsh/learning/workbench.db`，知识树存 `~/.dsh/learning/tree/`。都不写回 Markdown，知识内容不硬编码进组件。
- **素材只读**：`docs/reference/**` 下的 PDF、视频、笔记不得修改或重命名；引用用相对路径 + 页码；不要把 PDF/视频提交到公开仓库（见版权与合规说明）。
- **大文件不入库**：`*.mp4`、`*.mp3`、`*.wav`、`*.srt` 一律 git 忽略；单文件 >50MB 的二进制先问。
- **文档先行**：加章节、改关卡模型、改交互流程等结构性改动，先改 `docs/design/` 再改代码；只写「决定」与「理由」。
- **章节视觉统一**：所有章节 HTML 必须遵循根目录 `DESIGN.md`，不得另起配色、字体、圆角、阴影或布局；章节内容里不写 `<style>`、内联 `style=""`、页面级颜色/字体/间距；新增视觉组件先改 `DESIGN.md`。内容骨架与语义按 `docs/design/16`，交互实验按 `19`，论文卡片按 `17`/`23`，章格与专色按 `21`，章节 T 按 `22`/`24`，Colab 控制台按 `25`。
- **版权边界**：论文观点自己复述并标注 arXiv 编号，不整段翻译；视觉资产须自制或有明确可商用授权；课程视频不得剪进对外产品；参考代码许可要写明，无许可的只引链接与概念。
- **分工**：AI 负责设计、交互、数据结构和工程，不负责改写学科内容或判断知识对错；内容层面的疑问（如某篇论文该不该进某章）提出来问用户。

## 关键设计决定（不要轻易推翻）

1. **阅读优先**：阅读页是主界面，提问、边注、材料放在页边/抽屉。
2. **内容只读 + 用户覆盖层**：正文按块编辑改的是本机覆盖层，原文可恢复、可合并。
3. **AI 是编辑，不是作者**：知识树的新概念、定义、关系、合并、删除必须用户确认。
4. **一切可追溯**：边注、问题、知识树来源、回顾题都带 `block_id`；没有出处的不进「已确认」。
5. **知识树随小节增长**：新概念/新边进 `proposed`，用户确认后才生效。
6. **只留知识树**：不重建 Wiki；事件流、版本表、多空间、embedding、FSRS 等重结构不做，出现具体不便再加。
7. **3D 场景可选**：只做章节内的实验，不承担工作台骨架。
8. **T1 在 Colab 远端**：本机 `lab_server.py` 只是控制面，通过托管 MCP 管 runtime/session/执行，长作业后台跑，日志与结果用 runtime 文件接口回传；浏览器版 notebook MCP 只作交互式备选。

## 命令

```bash
# V1 测试
cd app/learning-core && npm test

# 重新编译章节 HTML 与块索引（需要 pandoc）
cd app/learning-core && npm run content:build

# T1 训练台测试
cd labs/ch01-filtered-sft && python -m unittest discover -s tests -v

# T1 本机控制台（训练在 Colab 远端）
cd labs/ch01-filtered-sft && python -m pip install -r requirements.txt && python lab_server.py --port 8765
```

T1 的 Colab 设置与认证见 `labs/ch01-filtered-sft/COLAB.md`；notebook 分享入口与重新生成方式见 `labs/ch01-filtered-sft/README.md`。

## 文档

设计文档在 `docs/design/`，按编号取名。常用入口：

- `00` 项目约束 / 边界，`06` 工作台完整方案
- `16` 章节内容规范，`20` 知识树，`22`/`24`/`25` 每章训练 T 与 Colab
- 学习内容看 `docs/reference/INDEX.md`，版权与对外分享看 `docs/reference/版权与合规说明.md` 与 `不可分发清单.md`
