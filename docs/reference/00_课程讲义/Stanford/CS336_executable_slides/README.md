# CS336 执行式讲义（Executable Slides）

Stanford CS336 spring2025 的课件分**两种形态**，本目录两种都有，不要只用一个。

## 一、形态说明

| 形态 | 讲次 | 本目录文件 | 说明 |
|---|---|---|---|
| **PDF**（nonexecutable） | L3、L4、L5、L7、L9、L11、L15、L16 | `../CS336_LXX_*.pdf` | 直接可读，共 8 份 |
| **执行式**（executable） | L1、L2、L6、L8、L10、L12、L13、L14、L17 | `lecture_XX.py` | 需渲染才能看版式，共 9 讲 |

执行式讲义是 Percy Liang 的 vercel-slides 方案：`.py` 里用 `text()` / `image()` / `link()` 声明每一页内容，渲染成网页。

## 二、怎么读执行式讲义

### 在线看（推荐，零配置）

课程官方渲染站点，每讲一个地址：

```
https://stanford-cs336.github.io/spring2025-lectures/?trace=var/traces/lecture_01.json
```

讲次与地址对应：

| 讲次 | 主题 | 渲染地址 |
|---|---|---|
| L1 | Overview, tokenization | `?trace=var/traces/lecture_01.json` |
| L2 | PyTorch, resource accounting | `?trace=var/traces/lecture_02.json` |
| L6 | Kernels, Triton | `?trace=var/traces/lecture_06.json` |
| L8 | Parallelism | `?trace=var/traces/lecture_08.json` |
| L10 | Inference | `?trace=var/traces/lecture_10.json` |
| L12 | Evaluation | `?trace=var/traces/lecture_12.json` |
| L13 | Data (sources, datasets) | `?trace=var/traces/lecture_13.json` |
| L14 | Data | `?trace=var/traces/lecture_14.json` |
| L17 | **Alignment - RL（必看）** | `?trace=var/traces/lecture_17.json` |

前缀统一是 `https://stanford-cs336.github.io/spring2025-lectures/`。

### 本地看

```bash
# 1. 装依赖
pip install regex tiktoken

# 2. 在 _cs336 目录下执行（会生成 HTML 到 out/）
cd docs/reference/00_课程讲义/Stanford/_cs336
python execute.py lecture_17
# 产物：out/lecture_17.html
```

> 注意：部分讲义（L1、L2、L14）会调用 OpenAI API 或读取 Common Crawl 数据，可能跑不通。**跑不通就直接看 `.py` 源码或用在线版**——`.py` 里的 `text()` 已经包含了全部文字内容。

### 直接读源码

`.py` 文件是纯文本，`text("...")` 里的字符串就是幻灯片文字。例如：

```python
def alignment_rl():
    text("""
    # Reinforcement learning from verifiable rewards
    - ...
    """)
```

搜索 `def ` 就能列出所有页。

## 三、本目录文件清单

### 讲义源文件（9 讲）

| 文件 | 讲次 | 页数（def 数） |
|---|---|---|
| `lecture_01.py` | L1 Overview, Tokenization | 26 |
| `lecture_02.py` | L2 PyTorch, Resource Accounting | 35 |
| `lecture_06.py` | L6 Kernels, Triton | 32 |
| `lecture_08.py` | L8 Parallelism | 16 |
| `lecture_10.py` | L10 Inference | 15 |
| `lecture_12.py` | L12 Evaluation | 12 |
| `lecture_13.py` | L13 Data (Sources, Datasets) | 26 |
| `lecture_14.py` | L14 Data | 23 |
| `lecture_17.py` | **L17 Alignment - RL** | 19 |

### 依赖库（渲染必需）

`execute.py` `execute_util.py` `lecture_util.py` `model_util.py` `basic_util.py` `torch_util.py` `data.py` `file_util.py` `facts.py` `arxiv_util.py` `reference.py` `references.py` `sample.py`

`references.py` 是全部论文的 BibTeX 引用库（15KB），**写笔记时查引用可以直接用**。

## 四、来源与许可

- 仓库：https://github.com/stanford-cs336/spring2025-lectures
- **无 LICENSE 文件 → 默认保留所有权利**
- 仅可个人学习使用，不可再分发（详见 `../../../不可分发清单.md`）
- 课程主页：https://stanford-cs336.github.io/spring2025/

## 五、缺的两讲

| 讲次 | 主题 | 情况 |
|---|---|---|
| L18 | Guest Lecture by Junyang Lin（阿里 Qwen） | 课程未提供课件 |
| L19 | Guest Lecture by Mike Lewis（Meta） | 课程未提供课件 |

这两讲只有录像，无讲义。若需要，链接见 `../../00_课程视频/视频下载链接.md`。
