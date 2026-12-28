#!/usr/bin/env python3
"""Inject generated reference-card screenshots into a chapter's .rlw-refs blocks.

The script is idempotent: extras it owns carry data-ref-shot="1" and are
replaced on the next run; hand-authored extras (such as Xiong's rich card) are
left untouched.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
CURRICULUM = ROOT.parent.parent / "docs" / "curriculum"
FIGURES = ROOT / "content" / "figures"


def page_of(attrs: dict[str, str]) -> int | None:
    if attrs.get("data-page", "").isdigit():
        return int(attrs["data-page"])
    for key in ("data-loc", "href"):
        value = attrs.get(key, "")
        found = re.search(r"p\.?\s*(\d+)", value, re.I) or re.search(r"#p(\d+)", value, re.I)
        if found:
            return int(found.group(1))
    return None


def material_of(attrs: dict[str, str]) -> str:
    material_id = attrs.get("data-local-material") or attrs.get("data-material") or ""
    if material_id:
        return material_id
    found = re.match(r"material:([^#]+)", attrs.get("href", ""), re.I)
    return found.group(1) if found else ""


def find_refs_blocks(source: str):
    starts = [m.start() for m in re.finditer(r'<div class="rlw-refs"', source)]
    blocks = []
    for start in starts:
        depth = 0
        i = start
        while i < len(source):
            if source.startswith("<div", i):
                depth += 1
            elif source.startswith("</div>", i):
                depth -= 1
                if depth == 0:
                    blocks.append(source[start:i + 6])
                    break
            i += 1
    return blocks


def make_extra(soup, entry):
    extra = soup.new_tag("div", attrs={"class": "rlw-paper-extra", "data-ref-shot": "1"})
    kind = entry.get("kind", "paper")
    page = entry.get("page")
    image = entry.get("image", "")
    if kind == "code":
        copy = soup.new_tag("div", attrs={"class": "rlw-paper-extra-copy"})
        copy.append(entry.get("caption", "关键代码（源码快照）。"))
        extra.append(copy)
        figure = soup.new_tag("div", attrs={"class": "rlw-figure"})
        img = soup.new_tag("img", attrs={
            "src": image,
            "alt": entry.get("alt", "关键代码截图。"),
            "loading": "lazy",
        })
        figure.append(img)
        note = soup.new_tag("div", attrs={"class": "rlw-figure-note"})
        note.append("源码快照；点击上方「打开代码」可查看当前文件。")
        figure.append(note)
        extra.append(figure)
        return extra
    if kind in ("paper", "slides"):
        label = "原文"
        caption = f"原文 p.{page}（蓝色高亮为本文所加）。"
        alt = f"论文 p.{page} 的原文节选，蓝色高亮了本文引用的句子。"
    else:
        label = "讲义"
        caption = f"讲义第 {page} 页（蓝色高亮为本文所加）。"
        alt = f"讲义第 {page} 页，蓝色高亮了本文引用的关键信息。"
    copy = soup.new_tag("div", attrs={"class": "rlw-paper-extra-copy"})
    copy.append(f"{label} p.{page}（蓝色高亮为本文所加）。")
    extra.append(copy)
    figure = soup.new_tag("div", attrs={"class": "rlw-figure"})
    img = soup.new_tag("img", attrs={"src": image, "alt": alt, "loading": "lazy"})
    figure.append(img)
    note = soup.new_tag("div", attrs={"class": "rlw-figure-note"})
    note.append(caption)
    figure.append(note)
    extra.append(figure)
    return extra


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--chapter", required=True)
    parser.add_argument("--manifest", default="")
    parser.add_argument("--code-manifest", default="")
    args = parser.parse_args()
    manifest_path = Path(args.manifest) if args.manifest else FIGURES / f"ref-shots-{args.chapter}.json"
    manifest = json.loads(manifest_path.read_text("utf-8"))
    by_key = {(e["materialId"], e["page"]): e for e in manifest.get("entries", [])}
    code_path = Path(args.code_manifest) if args.code_manifest else FIGURES / f"ref-code-shots-{args.chapter}.json"
    code_manifest = json.loads(code_path.read_text("utf-8")) if code_path.exists() else {"entries": []}
    by_href = {e["href"]: e for e in code_manifest.get("entries", []) if e.get("href")}
    source_path = next(CURRICULUM.glob(f"{args.chapter[2:]}*.md"))
    source = source_path.read_text("utf-8")
    changed = 0
    for block in find_refs_blocks(source):
        soup = BeautifulSoup(block, "html.parser")
        refs = soup.find("div", class_="rlw-refs")
        if refs is None:
            continue
        block_changed = False
        for item in list(refs.find_all(class_="rlw-ref-item")):
            link = item.find("a", class_="rlw-ref")
            if link is None:
                continue
            attrs = dict(link.attrs)
            material_id = material_of(attrs)
            page = page_of(attrs)
            entry = by_key.get((material_id, page)) or by_href.get(attrs.get("href", ""))
            if entry is None:
                continue
            if entry.get("kind") == "code" and entry.get("title"):
                link["data-ref-title"] = entry["title"]
            existing = item.find("div", class_="rlw-paper-extra")
            if existing is not None and existing.get("data-ref-shot") != "1":
                continue
            if existing is not None:
                existing.decompose()
            extra = make_extra(soup, entry)
            if extra is None:
                continue
            if item.name == "span":
                item.name = "div"
            item.append(extra)
            block_changed = True
            refs = soup.find("div", class_="rlw-refs")
        if not block_changed:
            continue
        new_block = " ".join(str(refs).split())
        source = source.replace(block, new_block, 1)
        changed += 1
    source_path.write_text(source, "utf-8")
    print(f"[refs] injected {changed} candidate blocks into {source_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
