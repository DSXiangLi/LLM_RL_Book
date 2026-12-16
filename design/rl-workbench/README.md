# RL 学习工作台 · 视觉方案

> 状态说明：这组 HTML 是早期的视觉原型，保留作设计参考。实际已接入 DSH 的界面在 2026-12-15 做过一次重构（左侧闯关课程地图 / Medium 式页边批注 / 伙伴小梯），实现见 `app/learning-core/client.js`，决定与验收点见 `docs/design/10-学习界面重构-课程地图与页边批注.md`。

四屏 + 阅读/回顾状态，都是 1280×800 的桌面工作台：

| 文件 | 是什么 |
|---|---|
| `home.html` | 总览：目录 / 依赖 / 进度 / 今日回顾 / 今天的输入 |
| `reader.html` | 阅读：纸面 + 页边批注；含 5 个状态 |
| `tree.html` | 知识树：概念、证据、AI 提议 |
| `wiki.html` | 个人 Wiki：文章 + 证据 + 整理建议 + 版本 |

状态（直接加查询参数）：

- `home.html?state=review`：打开时的「今日回顾」弹层（基于历史出题）
- `reader.html`：默认阅读，页边有批注刻度
- `reader.html?state=ask`：划词提问，右侧上下文抽屉 + 选区浮条
- `reader.html?state=note`：边注抽屉与 composer
- `reader.html?state=edit`：块级编辑，自动保存 / 查看原文
- `reader.html?state=material`：材料抽屉，PDF 页码与视频时间点

配套文档：

- `docs/design/06-学习工作台-完整方案.md`：产品、页面、数据、插件架构、路线。
- `docs/design/07-LLM-Wiki-实现原理.md`：目标形态：事件流、Curator、Wiki 页面模型、复习调度、打开即回顾。
- `docs/design/08-LLM-Wiki-V1轻量实现.md`：先落地：文件版 Wiki + 章末 ingest + 3 题回顾；明确 V1 不做什么。

注意：这是设计稿，不是生产实现。`wiki.html` 是目标形态；V1 先做「目录 + 文章 + 来源 + 回顾」，右栏版本/证据/整理建议后置（见 08）。页面里的保存、发送、接受提议等按钮是视觉状态；
真实写库、上下文打包、AI 工具在方案文档 §6–§8 与 Wiki 文档 §5–§11 里定义。
