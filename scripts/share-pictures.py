#!/usr/bin/env python3
"""The pictures shown when a page of the site is shared (1200x630).

    python3 scripts/share-pictures.py

Needs Pillow. Playfair Display and Inter, the site's own fonts, are fetched once from Google Fonts
into ~/.cache/plumbline-share. Writes:
  storefront/og/plumbline-studio.jpg       the home page, and every page without a picture of its own
  storefront/og/resources.jpg              the Resources list
  storefront/og/resources/<slug>.jpg       one per article in storefront/content/resources; a founder essay
                                           (`kind:` and `art:`) wears its own art
  storefront/og/answers/<slug>.jpg         one per answer page that asks for it in its og:image
The ground is scripts/share-ground.jpg, a still of the home page's sphere (js/sphere.js).
For a new article, set `og: /og/resources/<slug>.jpg` in its front matter and run
`node scripts/build-resources.mjs`. Run by hand; CI does not run it. Look at what it wrote.
"""

from __future__ import annotations

import html
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "storefront"
GROUND = ROOT / "scripts" / "share-ground.jpg"
CACHE = Path.home() / ".cache" / "plumbline-share"
FONTS = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;1,500&family=Inter:wght@400;500"
WANT = {"say": ("playfairdisplay", "normal", "500"), "stress": ("playfairdisplay", "italic", "500"),
        "do": ("inter", "normal", "400"), "do500": ("inter", "normal", "500")}

# The colors of css/look.css.
PLUM, TILE, INK, SOFT, DIM, GOLD, MARK = "#1d1325", "#35263f", "#f9f3f0", "#cdc0d2", "#ab9cb3", "#e7c58c", "#c8a878"
W, H, LEFT = 1200, 630, 80


def fetch_fonts() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    if all((CACHE / f"{k}.ttf").exists() for k in WANT):
        return
    for block in re.findall(r"@font-face\s*{([^}]*)}", urllib.request.urlopen(FONTS).read().decode()):
        url = re.search(r"url\((https://fonts\.gstatic\.com/s/(\w+)/[^)]+\.ttf)\)", block)
        style, weight = re.search(r"font-style:\s*(\w+)", block), re.search(r"font-weight:\s*(\d+)", block)
        for name, spec in WANT.items():
            if url and style and weight and spec == (url.group(2), style.group(1), weight.group(1)):
                (CACHE / f"{name}.ttf").write_bytes(urllib.request.urlopen(url.group(1)).read())
    missing = [k for k in WANT if not (CACHE / f"{k}.ttf").exists()]
    if missing:
        sys.exit(f"share-pictures: could not fetch fonts: {', '.join(missing)}")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(CACHE / f"{name}.ttf"), size)


def wrap(d: ImageDraw.ImageDraw, text: str, f: ImageFont.FreeTypeFont, width: int) -> list[str]:
    lines: list[str] = []
    for word in text.split():
        if lines and d.textlength(f"{lines[-1]} {word}", font=f) <= width:
            lines[-1] = f"{lines[-1]} {word}"
        else:
            lines.append(word)
    return lines


def clip(d: ImageDraw.ImageDraw, text: str, f: ImageFont.FreeTypeFont, width: int, most: int) -> list[str]:
    """At most `most` lines, ending on a whole word with an ellipsis when cut."""
    lines = wrap(d, text, f, width)
    if len(lines) <= most:
        return lines
    last = lines[most - 1].split()
    while last and d.textlength(" ".join(last) + "…", font=f) > width:
        last.pop()
    return [*lines[: most - 1], " ".join(last).rstrip(",;:") + "…"]


def rounded(img: Image.Image, r: int) -> Image.Image:
    """An alpha mask with smooth round corners."""
    m = Image.new("L", (img.width * 4, img.height * 4))
    ImageDraw.Draw(m).rounded_rectangle([0, 0, m.width - 1, m.height - 1], radius=r * 4, fill=255)
    return m.resize(img.size, Image.LANCZOS)


def name_line(img: Image.Image, x: int, y: int) -> None:
    """The bar's mark: the bob on its tile, then the studio's name."""
    s = 44
    tile = Image.new("RGB", (s * 4, s * 4), TILE)
    c, w, h = s * 2, s * 1.0, s * 1.24
    ImageDraw.Draw(tile).polygon([(c, c - h), (c + w, c), (c, c + h), (c - w, c)], fill=MARK)
    tile = tile.resize((s, s), Image.LANCZOS)
    img.paste(tile, (x, y), rounded(tile, 9))
    ImageDraw.Draw(img).text((x + s + 16, y + s / 2), "Plumbline Studio", font=font("say", 29), fill=INK, anchor="lm")


def save(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=90, subsampling=0, optimize=True, progressive=True)
    print(f"wrote {path.relative_to(ROOT)}  {path.stat().st_size // 1024} KB")


def home() -> None:
    img = Image.open(GROUND).convert("RGB")
    name_line(img, LEFT, 64)
    d = ImageDraw.Draw(img)
    d.text((LEFT - 4, 332), "Build it ", font=font("say", 118), fill=INK, anchor="ls")
    d.text((LEFT - 4 + d.textlength("Build it ", font=font("say", 118)), 332), "true.", font=font("stress", 118), fill=GOLD, anchor="ls")
    photo = ImageOps.fit(Image.open(SITE / "kyle.jpg").convert("L"), (112, 112), centering=(0.5, 0.18)).convert("RGB")
    img.paste(photo, (LEFT, 420), rounded(photo, 16))
    d.text((LEFT + 138, 448), "Kyle Knight is a build partner for", font=font("do", 27), fill=INK, anchor="lm")
    d.text((LEFT + 138, 484), "leadership teams and their advisors.", font=font("do", 27), fill=INK, anchor="lm")
    d.text((LEFT + 138, 520), "Roanoke, Virginia", font=font("do", 22), fill=DIM, anchor="lm")
    save(img, SITE / "og" / "plumbline-studio.jpg")


def article(path: Path, title: str, sub: str, where: str = "resources") -> None:
    img = Image.open(GROUND).convert("RGB")
    name_line(img, LEFT, 64)
    d = ImageDraw.Draw(img)
    size = 66 if len(title) <= 40 else 56
    while len(wrap(d, title, font("say", size), 690)) > 3:
        size -= 2
    lines, step = wrap(d, title, font("say", size), 690), round(size * 1.18)
    subs = clip(d, sub, font("do", 27), 620, 2)
    y = 342 - (len(lines) * step + 22 + len(subs) * 40) // 2 + size
    for ln in lines:
        d.text((LEFT - 2, y), ln, font=font("say", size), fill=INK, anchor="ls")
        y += step
    y += 8
    for ln in subs:
        d.text((LEFT, y), ln, font=font("do", 27), fill=SOFT, anchor="ls")
        y += 40
    d.text((LEFT, 566), f"plumblinestudio.dev/{where}", font=font("do500", 21), fill=GOLD, anchor="ls")
    save(img, path)


def essay(path: Path, title: str, sub: str, byline: str, art: Path) -> None:
    """A founder essay wears its own art: beside the title, or across the top when it is a panorama."""
    img, photo = Image.new("RGB", (W, H), PLUM), Image.open(art).convert("RGB")
    d = ImageDraw.Draw(img)
    if photo.width / photo.height >= 1.9:
        tall = 440
        photo = photo.resize((W, photo.height * W // photo.width), Image.LANCZOS)
        top = int((photo.height - tall) * 0.45)
        img.paste(photo.crop((0, top, W, top + tall)), (0, 0))
        size = 64
        while d.textlength(title, font=font("say", size)) > 1040:
            size -= 2
        d.text((LEFT - 2, tall + 78), title, font=font("say", size), fill=INK, anchor="lm")
        d.text((LEFT, tall + 144), byline, font=font("do500", 22), fill=SOFT, anchor="lm")
        d.text((W - LEFT, tall + 144), "plumblinestudio.dev", font=font("do500", 21), fill=GOLD, anchor="rm")
        return save(img, path)
    wide = 520
    photo = photo.resize((photo.width * H // photo.height, H), Image.LANCZOS)
    left = max(0, min(int(photo.width * 0.62) - wide // 2, photo.width - wide))  # keeps the bob in view
    img.paste(photo.crop((left, 0, left + wide, H)), (W - wide, 0))
    fade = Image.linear_gradient("L").rotate(90).resize((160, H))
    img.paste(Image.new("RGB", (160, H), PLUM), (W - wide, 0), ImageOps.invert(fade) if fade.getpixel((0, 0)) < 128 else fade)
    name_line(img, LEFT, 64)
    y = 204
    for ln in wrap(d, title, font("say", 58), 560)[:3]:
        d.text((LEFT - 2, y), ln, font=font("say", 58), fill=INK, anchor="ls")
        y += 68
    y += 4
    for ln in clip(d, sub, font("do", 27), 540, 2):
        d.text((LEFT, y), ln, font=font("do", 27), fill=SOFT, anchor="ls")
        y += 40
    d.text((LEFT, 530), byline, font=font("do500", 22), fill=SOFT, anchor="ls")
    d.text((LEFT, 566), "plumblinestudio.dev", font=font("do500", 21), fill=GOLD, anchor="ls")
    save(img, path)


def front_matter(text: str) -> dict[str, str]:
    m = re.match(r"^---\n(.*?)\n---", text, re.S)
    pairs = (re.match(r"^([a-z_]+):\s*(.*)$", ln) for ln in (m.group(1).splitlines() if m else []))
    return {p.group(1): p.group(2).strip().strip("'\"") for p in pairs if p}


def answers() -> None:
    for page in sorted((SITE / "answers").glob("*/index.html")):
        text, slug = page.read_text(), page.parent.name
        if f"/og/answers/{slug}.jpg" not in text:
            continue
        title, sub = (html.unescape(re.search(rf'property="og:{k}" content="([^"]*)"', text).group(1)) for k in ("title", "description"))
        article(SITE / "og" / "answers" / f"{slug}.jpg", title, sub, "answers")


def main() -> None:
    fetch_fonts()
    home()
    article(SITE / "og" / "resources.jpg", "How we build it true", "Short, plain articles on how we build, and the tools teams use.")
    for md in sorted((SITE / "content" / "resources").glob("*.md")):
        fm = front_matter(md.read_text())
        out, title = SITE / "og" / "resources" / f"{md.stem}.jpg", fm.get("title", md.stem)
        if fm.get("art") and fm.get("kind"):
            byline = fm.get("byline", "").replace("By ", "").replace(" | ", " · ")
            essay(out, title, fm.get("deck") or fm.get("summary", ""), byline, SITE / "img" / "context" / f"{fm['art']}-1200.webp")
        else:
            article(out, title, fm.get("summary", ""))
    answers()


if __name__ == "__main__":
    main()
