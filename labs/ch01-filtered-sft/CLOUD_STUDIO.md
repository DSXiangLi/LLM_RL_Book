# 在 Cloud Studio 免费 T4 上跑 T1

> **2026-12-24 起为历史备选**：T1 工作台已改为 Google Colab 远端执行，入口见 [COLAB.md](./COLAB.md) 与 `docs/design/25-Colab-远端训练工作台.md`。本页的命令和脚本仍可手动使用，但工作台右上角的 Cloud Studio 按钮与 README 徽标已移除。

> 这是 T1 的免费云 GPU 路线：用腾讯云 Cloud Studio 的免费 GPU 机时，在 T4 上跑**非常小**的模型。
> 默认预设是 `Qwen/Qwen2.5-0.5B-Instruct`，一次完整流程为 **2 轮**过滤式 SFT。
> 机时规则可能变化，以 Cloud Studio 页面为准；本文按 2026-12 的官方文档整理。

## 一键入口

当时的训练台右上角有 **Cloud Studio** 按钮；README 顶部也有徽标（两者现已移除）：

[![Run on Cloud Studio](https://cs-res.codehub.cn/common/assets/icon-badge.svg)](https://cloudstudio.net#https://github.com/DSXiangLi/LLM_RL_Book)

Cloud Studio 的官方徽标格式是 `https://cloudstudio.net#<仓库地址>`。点开后用腾讯云/微信登录，选择 **T4 高性能工作空间**，导入仓库即可。
仓库里必须包含本目录（`labs/ch01-filtered-sft`）和根目录 `.vscode/preview.yml`；如果它们还没提交到 GitHub，先提交并推送，或使用下面的“不上传仓库”方法。

## 打开后发生什么

`.vscode/preview.yml` 会执行 `scripts/cloudstudio_start.sh`：

1. 检查 `fastapi/uvicorn`，缺则安装 `requirements.txt`；
2. 检查 `torch/transformers/datasets/peft`，缺则安装 `requirements-train.txt`；
3. 用 `LAB_CONFIG=configs/cloudstudio-t4.json` 启动训练台，监听 `0.0.0.0:8765`；
4. Cloud Studio 打开 8765 端口的预览。

预览里的界面和本地训练台完全一样。右上角「真实训练」进入 live 模式；然后可以逐轮点「自动跑完本轮」，评估后点「开始下一轮」。

## 一次完整流程

在 Cloud Studio 终端里：

```bash
cd labs/ch01-filtered-sft
bash scripts/cloudstudio_run.sh
```

这条命令会：

1. 如果 8765 还没启动，自己拉起服务器；已经启动则复用；
2. 切到 `live`，应用 `configs/cloudstudio-t4.json`；
3. 重置实验；
4. 跑完第 1 轮的探针 → 采样（推理）→ 验证过滤 → SFT → 评估；
5. 开始下一轮，用第 1 轮模型重新采样、过滤、继续 SFT、评估；
6. 把报告保存到 `reports/cloudstudio-<run_id>.md`。

脚本默认跑 2 轮、live 模式。要快速验证脚本本身，可跑 demo：

```bash
python scripts/run_full_flow.py --mode demo --config configs/cloudstudio-t4.json
```

## 两个预设

| 预设 | 模型 | 规模 |
|---|---|---|
| `configs/cloudstudio-t4.json`（默认） | `Qwen/Qwen2.5-0.5B-Instruct` | 100 训练 / 50 测试 / 50 探针；K=4；2 轮；max_new_tokens=256；max_length=512；LoRA r=8 |
| `configs/cloudstudio-t4-1.5b.json` | `Qwen/Qwen2.5-Math-1.5B` | 同一套缩小配置；信号更好，但更慢 |

0.5B 是最小可用档：它 5-shot GSM8K 约 26.8%，pass@1 会很低，但 K=4 时“至少一条正确”的题仍可能接近七成，足够验证过滤→训练→再采样。
1.5B-Math 更适合看正向信号；免费 T4 的 16GB 显存可以跑 LoRA，但默认 2 轮需要更久，建议先确认机时。

要换预设，先停掉已启动的服务器，然后：

```bash
LAB_CONFIG=configs/cloudstudio-t4-1.5b.json bash scripts/cloudstudio_start.sh
# 另开终端：
LAB_CONFIG=configs/cloudstudio-t4-1.5b.json bash scripts/cloudstudio_run.sh
```

## 不上传 GitHub 的做法

如果暂时不想把仓库推到 GitHub：

1. 登录 Cloud Studio，新建一个 **T4 高性能工作空间**（Python 环境即可）；
2. 把本地 `labs/ch01-filtered-sft` 整个文件夹拖进工作空间根目录；
3. 终端执行 `cd ch01-filtered-sft && bash scripts/cloudstudio_start.sh`；
4. 用端口插件打开 8765 预览。

本目录里的 `.vscode/preview.yml` 会在“把本目录当成工作空间根目录”时自动启动；如果放进了其他目录，就手动执行上面的命令。

## 免费机时与注意

- 当前官方规则：首次绑定腾讯云账号赠送 **20 机时**，每日签到 **2 机时**（7 天内有效）。
- GPU T4 的抵扣因子是 **1.2 机时/小时**；T4 规格为 8核 / 32G 内存 / 16G 显存。
- 20 机时约等于 **16.7 小时 T4**；每日 2 机时约等于 **1.67 小时 T4**。
- 机时用完后不会自动停止，会转按量付费；关闭标签页后约 10 分钟释放。离开前请手动停止应用。
- Cloud Studio 是会话式云端 IDE，不是 24/7 服务器；它不是永久在线环境。
- 免费额度与活动规则可能变化；以 [Cloud Studio 机时购买](https://cloud.tencent.com/document/product/1039/131894)、[机时常见问题](https://cloud.tencent.com/document/product/1039/131928)、[每日机时](https://cloud.tencent.com/document/product/1039/131775) 为准。
- 免费 route 是个人学习路径；课堂若要求真实训练结果，建议用共享付费 GPU，不要依赖个人免费额度。

## 相关

- 本地训练台说明：[README.md](./README.md)
- 实验设计：[docs/design/22](../../docs/design/22-每章动手训练-Lab规范与第1章过滤式SFT.md)
- 第 1 章 §11：[01-第1章](../../docs/curriculum/01-第1章-好是一个区域而SFT只学到了一组点.md)
