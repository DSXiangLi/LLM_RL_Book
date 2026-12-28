#!/usr/bin/env python3
"""Extract highlighted screenshots for reference cards.

For every `.rlw-ref` link with a `data-highlight` and a local PDF, render the
cited page, search the highlight phrase in the PDF text layer, draw the same
blue highlight used by the Xiong card, and save a card-ready PNG.

Usage:
  python3 bin/extract-ref-shots.py --chapter ch02 [--force] [--skip 2504.11343]

Output:
  content/figures/ref-<material>-p<page>-<hash>.png
  content/figures/ref-shots-<chapter>.json   (data for card injection)
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import math
import re
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

from PIL import Image, ImageDraw
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
REFERENCE = ROOT.parent.parent / "docs" / "reference"
CHAPTERS = ROOT / "content" / "chapters"
FIGURES = ROOT / "content" / "figures"
DPI = 200


def norm(text: str) -> str:
    text = (text or "").replace("ﬁ", "fi").replace("ﬂ", "fl").replace("ﬀ", "ff").replace("ﬃ", "ffi").replace("ﬄ", "ffl")
    text = unicodedata.normalize("NFKD", text).lower()
    return "".join(ch for ch in text if ch.isalnum())


def parse_attrs(raw: str) -> dict[str, str]:
    out = {}
    for m in re.finditer(r'([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"', raw or ""):
        out[m.group(1).lower()] = html.unescape(m.group(2))
    return out


def page_number(attrs: dict[str, str]) -> int | None:
    if attrs.get("data-page", "").isdigit():
        return int(attrs["data-page"])
    for key in ("data-loc", "href"):
        value = attrs.get(key, "")
        found = re.search(r"p\.?\s*(\d+)", value, re.I)
        if found:
            return int(found.group(1))
        found = re.search(r"#p(\d+)", value, re.I)
        if found:
            return int(found.group(1))
    return None


def resolve_material(attrs: dict[str, str], materials: dict) -> tuple[str, dict] | tuple[None, None]:
    material_id = attrs.get("data-local-material") or attrs.get("data-material") or ""
    if not material_id:
        href = attrs.get("href", "")
        found = re.match(r"material:([^#]+)", href, re.I)
        if found:
            material_id = found.group(1)
    meta = materials.get(material_id)
    if not meta or not meta.get("file"):
        return None, None
    return material_id, meta


def words_with_boxes(pdf: Path, page: int):
    with tempfile.TemporaryDirectory() as tmp:
        xml_path = Path(tmp) / "page.xml"
        subprocess.run(
            ["pdftotext", "-f", str(page), "-l", str(page), "-bbox-layout", str(pdf), str(xml_path)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        xml = xml_path.read_text("utf-8", "ignore")
    width_m = re.search(r'<page\b[^>]*width="([^"]+)"[^>]*height="([^"]+)"', xml)
    width = float(width_m.group(1)) if width_m else 612.0
    height = float(width_m.group(2)) if width_m else 792.0
    words = []
    line_index = 0
    for line_m in re.finditer(r"<line\b([^>]*)>([\s\S]*?)</line>", xml):
        line_attrs = parse_attrs(line_m.group(1))
        for word_m in re.finditer(r"<word\b([^>]*)>(.*?)</word>", line_m.group(2)):
            wa = parse_attrs(word_m.group(1))
            try:
                box = (float(wa["xmin"]), float(wa["ymin"]), float(wa["xmax"]), float(wa["ymax"]))
            except (KeyError, ValueError):
                continue
            text = html.unescape(re.sub(r"<[^>]+>", "", word_m.group(2))).strip()
            if not text:
                continue
            words.append({"text": text, "box": box, "line": line_index})
        line_index += 1
    return words, width, height


def find_highlight(words, highlight: str):
    parts = []
    char_word: list[int] = []
    for index, word in enumerate(words):
        token = norm(word["text"])
        if not token:
            continue
        parts.append(token)
        char_word.extend([index] * len(token))
    page_text = "".join(parts)
    target = norm(highlight)
    if not target:
        return []
    start = page_text.find(target)
    if start < 0:
        # Fallback: the beginning of a long quote is usually enough to find the sentence.
        for size in (120, 80, 60, 40, 24):
            prefix = target[:size]
            if len(prefix) < 12:
                break
            start = page_text.find(prefix)
            if start >= 0:
                target = prefix
                break
    if start < 0:
        return []
    indexes = sorted(set(char_word[start:start + len(target)]))
    return [words[i] for i in indexes]


def render_page(pdf: Path, page: int) -> Image.Image:
    with tempfile.TemporaryDirectory() as tmp:
        prefix = Path(tmp) / "page"
        subprocess.run(
            ["pdftoppm", "-singlefile", "-png", "-r", str(DPI), "-f", str(page), "-l", str(page), str(pdf), str(prefix)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        return Image.open(str(prefix) + ".png").convert("RGB")


def crop_box(words, width: float, height: float, page: int):
    if not words:
        return (0, 0, width, height)
    ys = [w["box"][1] for w in words] + [w["box"][3] for w in words]
    y0 = min(w["box"][1] for w in words)
    y1 = max(w["box"][3] for w in words)
    line_height = max(6.0, (y1 - y0) / max(1, len(set(w["line"] for w in words))))
    pad = max(8.0, line_height * 3)
    x0 = width * 0.06
    x1 = width * 0.94
    return (x0, max(0.0, y0 - pad), x1, min(height, y1 + pad))


def draw_highlights(image: Image.Image, words, scale: float, page: int, crop):
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    by_line: dict[int, list[tuple[float, float, float, float]]] = {}
    for word in words:
        by_line.setdefault(word["line"], []).append(word["box"])
    for line, boxes in by_line.items():
        x0 = min(b[0] for b in boxes) - 2
        x1 = max(b[2] for b in boxes) + 2
        y0 = min(b[1] for b in boxes) - 1.5
        y1 = max(b[3] for b in boxes) + 1.5
        draw.rounded_rectangle(
            [x0 * scale, y0 * scale, x1 * scale, y1 * scale],
            radius=7,
            fill=(53, 98, 216, 46),
            outline=(53, 98, 216, 170),
            width=2,
        )
    image = Image.alpha_composite(image.convert("RGBA"), overlay)
    if crop:
        cx0, cy0, cx1, cy1 = [int(round(v * scale)) for v in crop]
        image = image.crop((cx0, cy0, cx1, cy1))
    return image.convert("RGB")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--chapter", required=True)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--skip", action="append", default=[])
    args = parser.parse_args()
    materials = json.loads((ROOT / "content" / "materials.json").read_text("utf-8"))
    html_path = CHAPTERS / f"{args.chapter}.html"
    source = html_path.read_text("utf-8")
    entries = []
    skipped = []
    seen = set()
    soup = BeautifulSoup(source, "html.parser")
    for anchor in soup.select("a.rlw-ref"):
        attrs = dict(anchor.attrs)
        highlight = str(attrs.get("data-highlight", "")).strip()
        if not highlight:
            continue
        item = anchor.find_parent(class_="rlw-ref-item")
        existing = item.find("div", class_="rlw-paper-extra") if item else None
        if existing is not None and existing.get("data-ref-shot") != "1":
            skipped.append({"materialId": str(attrs.get("data-local-material", "")), "reason": "hand-authored extra"})
            continue
        material_id, meta = resolve_material(attrs, materials)
        if not material_id or material_id in args.skip:
            continue
        page = page_number(attrs)
        if not page:
            skipped.append({"materialId": material_id, "reason": "no page"})
            continue
        key = (material_id, page, norm(highlight))
        if key in seen:
            continue
        seen.add(key)
        pdf = REFERENCE / meta["file"]
        if not pdf.exists():
            skipped.append({"materialId": material_id, "reason": "missing pdf"})
            continue
        words, width, height = words_with_boxes(pdf, page)
        hits = find_highlight(words, highlight)
        if not hits:
            skipped.append({"materialId": material_id, "page": page, "reason": "highlight not found"})
            continue
        digest = hashlib.sha1(highlight.encode("utf-8")).hexdigest()[:8]
        safe_id = re.sub(r"[^A-Za-z0-9._-]+", "-", material_id)
        name = f"ref-{safe_id}-p{page}-{digest}.png"
        out = FIGURES / name
        if args.force or not out.exists():
            image = render_page(pdf, page)
            scale = image.width / width
            landscape = width > height * 1.25
            crop = None if landscape else crop_box(hits, width, height, page)
            image = draw_highlights(image, hits, scale, page, crop)
            image.save(out, optimize=True)
        entries.append({
            "chapter": args.chapter,
            "materialId": material_id,
            "kind": meta.get("kind", "paper"),
            "title": meta.get("title", ""),
            "page": page,
            "image": f"figures/{name}",
            "highlight": highlight,
            "loc": attrs.get("data-loc", ""),
            "landscape": width > height * 1.25,
        })
        print(f"[refs] {material_id} p{page} -> {name} ({len(hits)} words)")
    manifest = {"chapter": args.chapter, "entries": entries, "skipped": skipped}
    (FIGURES / f"ref-shots-{args.chapter}.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"[refs] {len(entries)} images, {len(skipped)} skipped -> {FIGURES}")
    for item in skipped:
        print(f"[refs] skipped {item}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
