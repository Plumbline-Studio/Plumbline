"""Branded PDF of a Resources essay, made from its Markdown (the page and the PDF never drift).

usage (from the plumbline-pdf-toolkit repo root, its requirements installed):
  python ../plumbline/scripts/essay-pdf.py <slug> [<slug> ...]

Reads storefront/content/resources/<slug>.md and writes the file its `pdf:` front matter names
(e.g. storefront/resources/<slug>/<slug>.pdf), with the `art:` photo after the cover. Then run
`node scripts/build-resources.mjs`. A contact sheet lands in /tmp for review.
"""
import re
import sys
from pathlib import Path

from plumbline_pdf import BrandedDocument, Cover
from reportlab.lib.units import inch
from reportlab.platypus import Image, KeepTogether, Spacer

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "storefront"
CONTENT = SITE / "content/resources"


def front_matter(md):
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", md, re.S)
    fm = {}
    for line in m.group(1).splitlines():
        k, _, v = line.partition(":")
        fm[k.strip()] = v.strip()
    return fm, m.group(2)


def inline(s):
    s = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    s = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    return re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)


def build(slug):
    fm, body = front_matter((CONTENT / f"{slug}.md").read_text())
    out = SITE / fm["pdf"].lstrip("/")
    out.parent.mkdir(parents=True, exist_ok=True)
    kind = fm.get("kind", "Essay")
    doc = BrandedDocument(out, brand="plumbline", title=fm["title"], author="Kyle Knight",
                          subject=fm.get("meta", fm["summary"]), running_head=f"{kind} · Plumbline Studio")
    doc.cover(Cover(kicker=kind.upper(), title=fm["title"], subtitle=fm.get("deck", ""),
                    byline=fm.get("byline", "").replace("|", "·"),
                    footer_right="plumblinestudio.dev"))
    if fm.get("art"):
        # A 16:9 JPEG copy keeps the file small (an embedded WebP is stored uncompressed).
        from PIL import Image as PILImage
        src = PILImage.open(SITE / f"img/context/{fm['art']}-1200.webp").convert("RGB")
        h = int(src.width * 9 / 16); y = (src.height - h) // 2
        jpg = Path(f"/tmp/{slug}-cover.jpg"); src.crop((0, y, src.width, y + h)).save(jpg, quality=82)
        pic = Image(str(jpg))
        w = 6.8 * inch; pic.drawWidth, pic.drawHeight = w, w * 9 / 16
        doc.flowable(KeepTogether([pic, Spacer(1, 14)]))
    doc.p(f"<i>{inline(fm['summary'])}</i>")
    para = []
    lines = body.splitlines()
    last = max(i for i, l in enumerate(lines) if l.strip())

    def flush():
        nonlocal para
        if para:
            doc.p(inline(" ".join(para))); para = []

    for i, line in enumerate(lines):
        t = line.strip()
        if not t:
            flush(); continue
        if t.startswith("## "):
            flush(); doc.h2(inline(t[3:])); continue
        if i == last:  # the sign-off
            flush(); doc.spacer(6); doc.callout(inline(t)); continue
        para.append(t)
    flush()
    doc.spacer(10)
    doc.p(f"Read it online and share it: plumblinestudio.dev/resources/{slug}/", small=True)
    report = doc.build(contact_sheet=f"/tmp/{slug}-sheet.png")
    print(slug, report.pages, "pages;", report.warnings or "no warnings", "->", out.relative_to(ROOT))


if __name__ == "__main__":
    for s in sys.argv[1:]:
        build(s)
