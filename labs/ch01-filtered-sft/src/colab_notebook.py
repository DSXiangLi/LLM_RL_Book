"""Build the T1 runbook notebook that is uploaded alongside the Colab job."""

from __future__ import annotations

import json
import uuid
from typing import Any


def _cell(cell_type: str, source: str, **extra: Any) -> dict[str, Any]:
    cell: dict[str, Any] = {
        "cell_type": cell_type,
        "id": uuid.uuid4().hex[:8],
        "metadata": {},
        "source": [line + "\n" for line in source.splitlines()],
    }
    if cell_type == "code":
        cell["execution_count"] = None
        cell["outputs"] = []
    cell.update(extra)
    return cell


def build_notebook(config: dict[str, Any], remote_root: str) -> dict[str, Any]:
    """Return a valid nbformat 4.5 notebook for one remote run."""
    config_text = json.dumps(config, ensure_ascii=False, indent=2)
    root = remote_root.rstrip("/")
    cells = [
        _cell(
            "markdown",
            "# T1 · 过滤式 SFT\n\n"
            "这份 notebook 由学习工作台在连接 Google Colab 时生成，"
            "与本次运行的源码和配置一起放在远端 runtime。\n\n"
            "流程：采样 K 条 → 验证 → 过滤 → SFT → 评估；下一轮从本轮模型继续。"
            "默认 2 轮，随机对照只第 1 轮。",
        ),
        _cell(
            "markdown",
            "## 本次配置\n\n```json\n" + config_text + "\n```",
        ),
        _cell(
            "code",
            "from pathlib import Path\n"
            "import json\n\n"
            f"ROOT = Path({root!r})\n"
            "LAB = ROOT / 'lab'\n"
            "print(json.dumps(json.loads((ROOT / 'config.json').read_text()), indent=2))",
        ),
        _cell(
            "markdown",
            "## 重跑完整流程\n\n"
            "工作台已经跑过时，以下单元会再次训练并覆盖本地日志；只想看结果可以直接跳到下一节。"
            "若远端没有 GPU，`colab_job.py` 会直接报错，不会默默跑 CPU。",
        ),
        _cell(
            "code",
            "import subprocess\n"
            "import sys\n\n"
            "subprocess.run(\n"
            "    [\n"
            "        sys.executable,\n"
            "        str(LAB / 'scripts' / 'colab_job.py'),\n"
            "        '--root', str(ROOT),\n"
            "        '--lab', str(LAB),\n"
            "        '--config', str(ROOT / 'config.json'),\n"
            "    ],\n"
            "    cwd=str(LAB),\n"
            "    check=True,\n"
            ")",
        ),
        _cell(
            "markdown",
            "## 读取结果\n\n报告由远端 `lab_server` 生成，包含每轮指标与最终状态。",
        ),
        _cell(
            "code",
            "from IPython.display import Markdown, display\n\n"
            "display(Markdown((ROOT / 'report.md').read_text()))",
        ),
    ]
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
                "mode": "colab-remote",
            },
        },
        "cells": cells,
    }


def notebook_json(config: dict[str, Any], remote_root: str) -> str:
    return json.dumps(
        build_notebook(config, remote_root),
        ensure_ascii=False,
        indent=2,
    )

