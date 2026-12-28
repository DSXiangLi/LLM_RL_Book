#!/usr/bin/env python3
"""Render key code / README excerpts as card screenshots.

Companion to extract-ref-shots.py for code candidates. The source file is
fetched from GitHub, the selected line range is rendered with line numbers,
and the key lines / phrase get the same blue highlight.

Usage:
  python3 bin/extract-code-shots.py --chapter ch02 [--force]
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import tempfile
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FIGURES = ROOT / "content" / "figures"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
FONT_SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
TODAY = dt.date.today().isoformat()

SPECS = [
    {
        "file": "trl/trainer/reward_trainer.py",
        "href": "https://github.com/huggingface/trl/blob/main/trl/trainer/reward_trainer.py",
        "raw": "https://raw.githubusercontent.com/huggingface/trl/main/trl/trainer/reward_trainer.py",
        "label": "代码 · TRL RewardTrainer",
        "title": "TRL RewardTrainer · compute_loss（成对偏好奖励的 logsigmoid loss）",
        "start": 839, "end": 853, "highlight": [[847, 847], [851, 853]],
        "image": "ref-code-trl-reward-trainer.png",
        "caption": "关键代码：compute_loss（reward_trainer.py，lines 839–853）",
    },
    {
        "file": "trl/trainer/sft_trainer.py",
        "href": "https://github.com/huggingface/trl/blob/main/trl/trainer/sft_trainer.py",
        "raw": "https://raw.githubusercontent.com/huggingface/trl/main/trl/trainer/sft_trainer.py",
        "label": "代码 · TRL SFTTrainer",
        "title": "TRL SFTTrainer · compute_loss（逐 token NLL）",
        "start": 1776, "end": 1784, "highlight": [[1778, 1784]],
        "image": "ref-code-trl-sft-trainer.png",
        "caption": "关键代码：compute_loss（sft_trainer.py，lines 1776–1784）",
    },
    {
        "file": "trl/trainer/dpo_trainer.py",
        "href": "https://github.com/huggingface/trl/blob/main/trl/trainer/dpo_trainer.py",
        "raw": "https://raw.githubusercontent.com/huggingface/trl/main/trl/trainer/dpo_trainer.py",
        "label": "代码 · TRL DPOTrainer",
        "title": "TRL DPOTrainer · _compute_loss（DPO sigmoid loss）",
        "start": 1525, "end": 1544, "highlight": [[1536, 1541]],
        "image": "ref-code-trl-dpo-trainer.png",
        "caption": "关键代码：_compute_loss（dpo_trainer.py，lines 1525–1544）",
    },
    {
        "file": "trl/trainer/grpo_trainer.py",
        "href": "https://github.com/huggingface/trl/blob/main/trl/trainer/grpo_trainer.py",
        "raw": "https://raw.githubusercontent.com/huggingface/trl/main/trl/trainer/grpo_trainer.py",
        "label": "代码 · TRL GRPOTrainer",
        "title": "TRL GRPOTrainer · group-relative advantage",
        "start": 3098, "end": 3114, "highlight": [[3110, 3112]],
        "image": "ref-code-trl-grpo-trainer.png",
        "caption": "关键代码：组内 advantage 归一化（grpo_trainer.py，lines 3098–3114）",
    },
    {
        "file": "cleanrl/ppo.py",
        "href": "https://github.com/vwxyzjn/cleanrl/blob/master/cleanrl/ppo.py",
        "raw": "https://raw.githubusercontent.com/vwxyzjn/cleanrl/master/cleanrl/ppo.py",
        "label": "代码 · CleanRL PPO",
        "title": "CleanRL PPO · clipped policy loss",
        "start": 254, "end": 270, "highlight": [[264, 267]],
        "image": "ref-code-cleanrl-ppo.png",
        "caption": "关键代码：clipped policy loss（ppo.py，lines 254–270）",
    },
]

README_SPEC = {
    "file": "README.md",
    "href": "https://github.com/OpenRLHF/OpenRLHF",
    "raw": "https://raw.githubusercontent.com/OpenRLHF/OpenRLHF/main/README.md",
    "label": "代码 · OpenRLHF",
    "title": "OpenRLHF · production-ready RLHF framework",
    "image": "ref-code-openrlhf-readme.png",
    "caption": "README 摘要：production-ready open-source RLHF framework",
    "phrase": "production-ready open-source RLHF framework",
}


def fetch(url: str) -> str:
    cache = Path(tempfile.gettempdir()) / "llm-rl-code-cache" / url.split("/")[-1]
    cache.parent.mkdir(parents=True, exist_ok=True)
    if not cache.exists():
        with urllib.request.urlopen(url, timeout=30) as response:
            cache.write_bytes(response.read())
    return cache.read_text("utf-8", errors="ignore")


def highlight_ranges(spec):
    return [tuple(x) for x in spec["highlight"]]


def render_code(spec):
    text = fetch(spec["raw"]).splitlines()
    chosen = text[spec["start"] - 1:spec["end"]]
    font = ImageFont.truetype(FONT_MONO, 20)
    header_font = ImageFont.truetype(FONT_MONO, 13)
    header = f'{spec["file"]}  ·  lines {spec["start"]}–{spec["end"]}  ·  main @ {TODAY}'
    max_chars = 120
    rendered = []
    for offset, raw in enumerate(chosen):
        line_no = spec["start"] + offset
        line = raw.expandtabs(4)
        chunks = [line[i:i + max_chars] for i in range(0, len(line), max_chars)] or [""]
        for index, chunk in enumerate(chunks):
            display = chunk if index == 0 else "    " + chunk
            rendered.append((line_no, display, index == 0, line_no))
    char_w = font.getlength("0")
    num_w = int(char_w * (len(str(spec["end"])) + 2))
    code_w = max((font.getlength(display) for _, display, _, _ in rendered), default=0)
    header_w = header_font.getlength(header)
    pad = 18
    width = int(max(code_w + num_w + pad * 2, header_w + pad * 2, 720))
    line_h = 28
    header_h = 38
    height = header_h + len(rendered) * line_h + pad
    image = Image.new("RGB", (width, height), "#0f1115")
    draw = ImageDraw.Draw(image)
    draw.rectangle([0, 0, width, header_h], fill="#151a23")
    draw.line([0, header_h, width, header_h], fill="#2a3447", width=1)
    draw.text((pad, 11), header, font=header_font, fill="#a9c2ff")
    ranges = highlight_ranges(spec)
    for row, (line_no, display, first, original_line) in enumerate(rendered):
        y = header_h + row * line_h
        highlighted = any(a <= original_line <= b for a, b in ranges)
        if highlighted:
            draw.rectangle([pad, y, width - pad, y + line_h - 1], fill="#1b2f5a")
        if first:
            label = str(line_no)
            draw.text((pad + num_w - 10 - font.getlength(label), y + 2), label, font=font, fill="#6c737f")
        draw.text((pad + num_w, y + 2), display, font=font, fill="#e8eef8")
    out = FIGURES / spec["image"]
    image.save(out, optimize=True)
    print(f"[code] {spec['file']} -> {out.name} ({width}x{height})")
    return {
        "kind": "code",
        "href": spec["href"],
        "label": spec["label"],
        "title": spec["title"],
        "image": f"figures/{spec['image']}",
        "caption": spec["caption"] + f"（main @ {TODAY}）",
        "alt": f"{spec['label']} 的关键代码截图，蓝色高亮了 {spec['caption'].split('：', 1)[-1]}。",
        "source": spec["raw"],
    }


def wrap_words(text, font, max_width):
    words = []
    for match in re.finditer(r"\S+", text):
        word = match.group(0)
        words.append({"text": word, "start": match.start(), "end": match.end(), "width": font.getlength(word)})
    lines = []
    current = []
    x = 0.0
    space = font.getlength(" ")
    for word in words:
        if current and x + space + word["width"] > max_width:
            lines.append(current)
            current = []
            x = 0.0
        if current:
            x += space
        word = {**word, "x": x}
        current.append(word)
        x += word["width"]
    if current:
        lines.append(current)
    return lines


def render_readme(spec):
    text = fetch(spec["raw"])
    match = re.search(r"OpenRLHF is\s+\*\*the first\*\*.+?human feedback\.", text, re.S)
    if not match:
        raise RuntimeError("OpenRLHF intro paragraph not found")
    paragraph = re.sub(r"\*\*(.+?)\*\*", r"\1", match.group(0)).replace("\n", " ").strip()
    paragraph = re.sub(r"\s+", " ", paragraph)
    font = ImageFont.truetype(FONT_SANS, 20)
    header_font = ImageFont.truetype(FONT_MONO, 13)
    header = f"OpenRLHF/README.md  ·  main @ {TODAY}"
    max_width = 900
    lines = wrap_words(paragraph, font, max_width)
    line_h = 32
    pad = 24
    header_h = 36
    width = max_width + pad * 2
    height = header_h + len(lines) * line_h + pad
    image = Image.new("RGB", (width, height), "#ffffff")
    draw = ImageDraw.Draw(image)
    draw.rectangle([0, 0, width, header_h], fill="#f5f7fb")
    draw.line([0, header_h, width, header_h], fill="#dbe0ea", width=1)
    draw.text((pad, 11), header, font=header_font, fill="#5f6673")
    target = spec["phrase"]
    target_start = paragraph.lower().find(target.lower())
    target_end = target_start + len(target) if target_start >= 0 else -1
    for row, words in enumerate(lines):
        y = header_h + row * line_h
        i = 0
        while i < len(words):
            if target_start >= 0 and words[i]["end"] > target_start and words[i]["start"] < target_end:
                j = i
                while j + 1 < len(words) and words[j + 1]["end"] > target_start and words[j + 1]["start"] < target_end:
                    j += 1
                x0 = pad + words[i]["x"] - 2
                x1 = pad + words[j]["x"] + words[j]["width"] + 2
                draw.rectangle([x0, y + 3, x1, y + line_h - 2], fill="#dbe7ff")
                i = j + 1
            else:
                i += 1
        for word in words:
            draw.text((pad + word["x"], y + 2), word["text"], font=font, fill="#0f1115")
    out = FIGURES / spec["image"]
    image.save(out, optimize=True)
    print(f"[code] README -> {out.name} ({width}x{height})")
    return {
        "kind": "code",
        "href": spec["href"],
        "label": spec["label"],
        "title": spec["title"],
        "image": f"figures/{spec['image']}",
        "caption": spec["caption"] + f"（main @ {TODAY}）",
        "alt": "OpenRLHF README 的关键句截图，蓝色高亮了 production-ready open-source RLHF framework。",
        "source": spec["raw"],
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--chapter", required=True)
    args = parser.parse_args()
    entries = [render_code(spec) for spec in SPECS]
    entries.append(render_readme(README_SPEC))
    manifest = {"chapter": args.chapter, "entries": entries}
    (FIGURES / f"ref-code-shots-{args.chapter}.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", "utf-8"
    )
    print(f"[code] wrote {len(entries)} code card images -> {FIGURES}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
