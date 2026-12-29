#!/usr/bin/env python3
"""Build the T1 Colab notebook that runs the repository's original code.

The notebook does not embed or duplicate `src/`. It sparse-clones the GitHub
repository, then runs the lab's original modules through `scripts/colab_job.py`.
This keeps the repository as the single source of truth for sharing.
"""

from __future__ import annotations

import argparse
import json
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any


LAB_DIR = Path(__file__).resolve().parents[1]
DEFAULT_OUT = LAB_DIR / "notebooks" / "T1-filtered-sft.ipynb"
DEFAULT_REPO_URL = "https://github.com/DSXiangLi/LLM_RL_Book"
DEFAULT_REPO_REF = "main"
NOTEBOOK_PATH = "labs/ch01-filtered-sft/notebooks/T1-filtered-sft.ipynb"


def _cell(cell_type: str, source: str) -> dict[str, Any]:
    cell: dict[str, Any] = {
        "cell_type": cell_type,
        "id": uuid.uuid4().hex[:8],
        "metadata": {},
        "source": source.strip() + "\n",
    }
    if cell_type == "code":
        cell["execution_count"] = None
        cell["outputs"] = []
    return cell


def _repo_slug(repo_url: str) -> str:
    slug = repo_url.rstrip("/").removesuffix(".git")
    if "github.com/" in slug:
        slug = slug.split("github.com/", 1)[1]
    return slug.strip("/")


def build_notebook(
    repo_url: str = DEFAULT_REPO_URL,
    repo_ref: str = DEFAULT_REPO_REF,
) -> dict[str, Any]:
    slug = _repo_slug(repo_url)
    badge = (
        f"https://colab.research.google.com/github/{slug}/blob/{repo_ref}/{NOTEBOOK_PATH}"
    )
    repo = f"https://github.com/{slug}"
    blob = f"{repo}/blob/{repo_ref}"
    config = json.loads((LAB_DIR / "configs" / "colab-t4.json").read_text("utf-8"))

    intro = f"""# T1 · 过滤式 SFT（Colab / GitHub 版本）

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)]({badge})

本 notebook 不内嵌源码，也不复制一份 `src/`。它从 GitHub 原仓库读取当前代码，
然后直接运行原始 `labs/ch01-filtered-sft/src` 与 `scripts`：

- 分享给他人时，分享 GitHub 链接或上面的 Colab badge 即可；
- 修代码只改仓库，不在 notebook 里另存一份实现；
- 如果仓库暂时是私有的：在 Colab Secrets 里添加 `GITHUB_TOKEN`（能读取该仓库），或把仓库公开；面向他人分享时应使用公开仓库，不要让每个人自行配置 token；
- 需要运行 GPU 时，在 Colab 选择 **T4**；
- 默认配置：`{config.get('model')}`，训练 / 测试 / 探针 = {config.get('train_size')} / {config.get('test_size')} / {config.get('probe_size')}，K={config.get('k')}，{config.get('rounds')} 轮。

> 如果这是你自己的 fork，请在“获取原始代码”单元里修改 `REPO_URL` / `REPO_REF`。
"""

    check = """import torch

print("torch:", torch.__version__)
print("CUDA available:", torch.cuda.is_available())
if torch.cuda.is_available():
    print("GPU:", torch.cuda.get_device_name(0))
else:
    raise RuntimeError(
        "没有检测到 GPU。请在 Colab 菜单 Runtime → Change runtime type 选择 T4 GPU，然后重新运行。"
    )"""

    clone = f'''import base64
import os
import subprocess
from pathlib import Path

REPO_URL = "{repo_url}"
REPO_REF = "{repo_ref}"
# 需要强制使用最新仓库时设为 True；默认保留已有 checkout，避免覆盖本地改动。
FRESH_CLONE = False
REPO_DIR = Path("/content/LLM_RL_Book")
LAB = REPO_DIR / "labs" / "ch01-filtered-sft"

def github_token():
    try:
        from google.colab import userdata
        token = userdata.get("GITHUB_TOKEN")
        if token:
            return token
    except Exception:
        pass
    return os.environ.get("GITHUB_TOKEN")

def git_env():
    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"
    token = github_token()
    if token:
        auth = base64.b64encode(("x-access-token:" + token).encode()).decode()
        count = int(env.get("GIT_CONFIG_COUNT", "0"))
        env["GIT_CONFIG_COUNT"] = str(count + 1)
        env["GIT_CONFIG_KEY_" + str(count)] = "http.https://github.com/.extraheader"
        env["GIT_CONFIG_VALUE_" + str(count)] = "AUTHORIZATION: basic " + auth
    return env

def run_git(args, capture=False):
    result = subprocess.run(
        ["git", *args],
        env=git_env(),
        text=True,
        capture_output=capture,
    )
    if result.returncode != 0:
        if capture:
            print(result.stdout or "")
            print(result.stderr or "")
        raise RuntimeError(
            "git 操作失败。若仓库是私有的：\\n"
            "1) 在 Colab 左侧 Secrets（钥匙图标）添加 GITHUB_TOKEN，"
            "填入一个能读取该仓库的 GitHub token；\\n"
            "2) 或把仓库公开（面向他人分享时，推荐使用公开代码仓库）；\\n"
            "然后重新运行本单元。"
        )
    return result.stdout if capture else ""

if FRESH_CLONE and REPO_DIR.exists():
    import shutil
    shutil.rmtree(REPO_DIR)

if not REPO_DIR.exists():
    # 仓库体积较大；只拉 lab 目录，不下载其他章节的 PDF / 视频。
    run_git(
        [
            "clone", "--depth", "1", "--filter=blob:none", "--sparse",
            "--branch", REPO_REF, REPO_URL, str(REPO_DIR),
        ],
        capture=True,
    )
else:
    print("使用已有仓库：", REPO_DIR)

run_git(
    ["-C", str(REPO_DIR), "sparse-checkout", "set", "labs/ch01-filtered-sft"],
    capture=True,
)
commit = run_git(
    ["-C", str(REPO_DIR), "rev-parse", "--short", "HEAD"],
    capture=True,
).strip()
print("commit:", commit)
print("lab:", LAB)
if not (LAB / "scripts" / "colab_job.py").exists():
    raise RuntimeError(
        "当前 GitHub 分支还没有 scripts/colab_job.py；确认 Colab 工作台改动已经提交并推送到该分支。"
    )'''

    source_table = "\n".join(
        [
            "| 步骤 | 原始文件 |",
            "|---|---|",
            f"| 采样 | [src/generate.py]({blob}/labs/ch01-filtered-sft/src/generate.py) |",
            f"| 验证 | [src/verify.py]({blob}/labs/ch01-filtered-sft/src/verify.py) |",
            f"| 过滤 | [src/filter.py]({blob}/labs/ch01-filtered-sft/src/filter.py) |",
            f"| SFT | [src/train.py]({blob}/labs/ch01-filtered-sft/src/train.py) |",
            f"| 推理 | [src/infer.py]({blob}/labs/ch01-filtered-sft/src/infer.py) |",
            f"| 评估 | [src/metrics.py]({blob}/labs/ch01-filtered-sft/src/metrics.py) |",
            f"| Colab 远端入口 | [scripts/colab_job.py]({blob}/labs/ch01-filtered-sft/scripts/colab_job.py) |",
            f"| 完整流程 | [scripts/run_full_flow.py]({blob}/labs/ch01-filtered-sft/scripts/run_full_flow.py) |",
        ]
    )

    run = '''import json
import os
import subprocess
import sys
import time
import uuid
from pathlib import Path

WORK = Path("/content/t1-manual") if Path("/content").exists() else Path.cwd() / "t1-manual"
LAB = Path("/content/LLM_RL_Book/labs/ch01-filtered-sft")

# 想换 1.5B 模型时改成 "colab-t4-1.5b.json"。
CONFIG_NAME = "colab-t4.json"

# 可以先跑小规模冒烟，例如：
# OVERRIDES = {"rounds": 1, "train_size": 20, "test_size": 10, "probe_size": 10, "k": 2}
OVERRIDES = {}

RUN_ROOT = WORK / f"run-{time.strftime('%Y%m%d-%H%M%S')}-{uuid.uuid4().hex[:4]}"
RUN_ROOT.mkdir(parents=True, exist_ok=True)
(WORK / "latest_run.txt").write_text(str(RUN_ROOT), encoding="utf-8")

config = json.loads((LAB / "configs" / CONFIG_NAME).read_text(encoding="utf-8"))
config.update(OVERRIDES)
config_path = RUN_ROOT / "config.json"
config_path.write_text(
    json.dumps(config, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

print("run root:", RUN_ROOT)
print("model:", config.get("model"), "rounds:", config.get("rounds"), "K:", config.get("k"))
sys.stdout.flush()

# 这里是原仓库的入口脚本；它不会再安装另一份 lab，而是直接执行本 checkout 的代码。
env = os.environ.copy()
env["PYTHONUNBUFFERED"] = "1"
job_log = RUN_ROOT / "job.log"
process = subprocess.Popen(
    [
        sys.executable,
        str(LAB / "scripts" / "colab_job.py"),
        "--root",
        str(RUN_ROOT),
        "--lab",
        str(LAB),
        "--config",
        str(config_path),
    ],
    cwd=str(LAB),
    env=env,
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    bufsize=1,
)
print("live log:", job_log)
sys.stdout.flush()
with job_log.open("w", encoding="utf-8") as log:
    assert process.stdout is not None
    for line in process.stdout:
        log.write(line)
        log.flush()
        sys.stdout.write(line)
        sys.stdout.flush()
    returncode = process.wait()
print("colab_job exit code:", returncode)
if returncode != 0:
    print("训练没有完成；请查看", job_log)'''

    show = '''from pathlib import Path

from IPython.display import Markdown, display

WORK = Path("/content/t1-manual") if Path("/content").exists() else Path.cwd() / "t1-manual"
pointer = WORK / "latest_run.txt"
if not pointer.exists():
    print("还没有运行记录；先运行上面的训练单元。")
else:
    run_root = Path(pointer.read_text(encoding="utf-8").strip())
    report = run_root / "report.md"
    print("run root:", run_root)
    if report.exists():
        display(Markdown(report.read_text(encoding="utf-8")))
    else:
        print("没有 report.md；请先查看", run_root / "job.log")'''

    download = '''try:
    from google.colab import files
except ImportError:
    files = None

from pathlib import Path
import zipfile

WORK = Path("/content/t1-manual") if Path("/content").exists() else Path.cwd() / "t1-manual"
pointer = WORK / "latest_run.txt"
if not pointer.exists():
    print("还没有运行记录；先运行训练单元。")
else:
    run_root = Path(pointer.read_text(encoding="utf-8").strip())
    bundle = run_root / "t1-results.zip"
    names = [
        "report.md",
        "state.json",
        "job.log",
        "flow.log",
        "server.log",
        "config.json",
    ]
    with zipfile.ZipFile(bundle, "w", zipfile.ZIP_DEFLATED) as archive:
        for name in names:
            path = run_root / name
            if path.exists():
                archive.write(path, arcname=name)
    print("结果包:", bundle)
    if files is not None:
        files.download(str(bundle))
    else:
        print("当前不是 Colab，文件留在上面这个路径。")'''

    return {
        "nbformat": 4,
        "nbformat_minor": 5,
        "metadata": {
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3",
            },
            "language_info": {"name": "python"},
            "colab": {"provenance": []},
            "rlw": {
                "lab": "ch01-filtered-sft",
                "mode": "colab-github",
                "repo": slug,
                "ref": repo_ref,
                "notebook": NOTEBOOK_PATH,
            },
        },
        "cells": [
            _cell("markdown", intro),
            _cell(
                "markdown",
                "## 1. 检查 GPU\n\n需要 T4（或同等显存）。没有 GPU 时后面会直接失败。",
            ),
            _cell("code", check),
            _cell(
                "markdown",
                "## 2. 获取原始代码\n\n"
                "从 GitHub 取原仓库；`src/` 和 `scripts/` 直接来自仓库，不在这里另存一份。"
                "如果这是你的 fork，修改 `REPO_URL` / `REPO_REF`。",
            ),
            _cell("code", clone),
            _cell(
                "markdown",
                "## 源码在哪里\n\n"
                + source_table
                + "\n\n这些文件就是训练实际执行的代码；改训练逻辑请改仓库，然后重新运行本 notebook。",
            ),
            _cell(
                "markdown",
                "## 3. 运行完整流程\n\n"
                "运行前会安装依赖；用的是上面 clone 出来的原始 `src/` 和 `scripts/`。"
                "每个 `run-...` 目录相互独立。日志会逐行显示在本单元，并写入该 run 目录的 `job.log`。"
                "Github 仓库改动后，把 `FRESH_CLONE` 设为 `True` 可重新取干净代码。",
            ),
            _cell("code", run),
            _cell(
                "markdown",
                "## 4. 查看结果\n\n显示最新一次运行生成的报告。",
            ),
            _cell("code", show),
            _cell(
                "markdown",
                "## 5. 下载结果包\n\n把报告、状态和日志打包成一个 zip；在 Colab 中会触发下载。",
            ),
            _cell("code", download),
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    parser.add_argument("--repo-url", default=DEFAULT_REPO_URL)
    parser.add_argument("--repo-ref", default=DEFAULT_REPO_REF)
    args = parser.parse_args()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    notebook = build_notebook(repo_url=args.repo_url, repo_ref=args.repo_ref)
    out.write_text(
        json.dumps(notebook, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8",
    )
    print(f"wrote {out} ({out.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
