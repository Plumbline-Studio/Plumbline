#!/usr/bin/env python3
"""The home page's share picture (1200x630): storefront/og/plumbline-studio.png.

    python3 scripts/og-home.py

Needs Pillow. Fonts (Playfair Display, Inter, JetBrains Mono, the site's own) are fetched once
from Google Fonts into ~/.cache/plumbline-fonts, the same cache scripts/resources-og.py uses.
The photo is storefront/kyle.jpg. Plum ground on the left with "Build it true." and one line on
who the site is for; a paper band on the right with Kyle's photo on a card. Change LINE_ONE and
LINE_TWO below when the site's line changes, then run it again and look at the picture.
"""

from __future__ import annotations

import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "storefront"
OUT = SITE / "og" / "plumbline-studio.png"
PHOTO = SITE / "kyle.jpg"
CACHE = Path.home() / ".cache" / "plumbline-fonts"
CSS = (
    "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;1,500"
    "&family=JetBrains+Mono:wght@400&family=Inter:wght@400;500"
)

# The words. The last part of line two is drawn in the muted colour.
LINE_ONE = "Kyle Knight is a build partner for leadership"
LINE_TWO = ("teams and their advisors.", " Roanoke, Virginia.")

PLUM, INK, MUTED, BRASS, LINE, PAPER = "#2c1f33", "#f2ece2", "#9ba5b4", "#c8a878", "#54435d", "#f4e3da"
CARD, CARD_EDGE, CARD_INK = "#fff6ef", "#e0cbbf", "#7d6334"
W, H = 1200, 630


def fonts() -> dict[str, Path]:
    CACHE.mkdir(parents=True, exist_ok=True)
    # name -> (folder in the Google Fonts URL, style, weight)
    want = {"display": ("playfairdisplay", "normal", "500"), "italic": ("playfairdisplay", "italic", "500"),
            "body": ("inter", "normal", "400"), "body500": ("inter", "normal", "500"),
            "mono": ("jetbrainsmono", "normal", "400")}
    found = {k: CACHE / f"{k}.ttf" for k in want}
    if all(p.exists() for p in found.values()):
        return found
    css = urllib.request.urlopen(CSS).read().decode()
    for block in re.findall(r"@font-face\s*{([^}]*)}", css):
        url = re.search(r"url\((https://fonts\.gstatic\.com/s/(\w+)/[^)]+\.ttf)\)", block)
        style = re.search(r"font-style:\s*(\w+)", block)
        weight = re.search(r"font-weight:\s*(\d+)", block)
        if not (url and style and weight):
            continue
        got = (url.group(2), style.group(1), weight.group(1))
        for name, spec in want.items():
            if spec == got and not found[name].exists():
                found[name].write_bytes(urllib.request.urlopen(url.group(1)).read())
    missing = [k for k, p in found.items() if not p.exists()]
    if missing:
        sys.exit(f"og-home: could not fetch fonts: {', '.join(missing)}")
    return found


def spaced(d: ImageDraw.ImageDraw, xy: tuple[float, int], text: str, font, fill: str, track: float,
           anchor: str = "la") -> int:
    """Letter-spaced text (track may be negative). Returns the x where it ends."""
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill, anchor=anchor)
        x += d.textlength(ch, font=font) + track
    return int(x)


def main() -> None:
    f = fonts()
    img = Image.new("RGB", (W, H), PLUM)
    d = ImageDraw.Draw(img)

    # ---- left: the studio, the plumb line, the slogan ----
    brand = ImageFont.truetype(str(f["body500"]), 18)
    end = spaced(d, (81, 57), "PLUMBLINE", brand, INK, 4.2)
    spaced(d, (end + 8, 57), "STUDIO", brand, BRASS, 4.2)
    d.line([80, 100, 730, 100], fill=LINE, width=1)

    # the line fades from the rule's colour into brass, then the bob with a soft glow
    top, bottom = 101, 296
    a, b = Image.new("RGB", (1, 1), LINE).getpixel((0, 0)), Image.new("RGB", (1, 1), BRASS).getpixel((0, 0))
    for y in range(top, bottom):
        t = (y - top) / (bottom - top)
        c = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
        d.line([86, y, 87, y], fill=c)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([87 - 24, 305 - 24, 87 + 24, 305 + 24], fill=(200, 168, 120, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(10))
    img.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(img)
    d.polygon([(87, 294), (98, 305), (87, 316), (76, 305)], fill=BRASS)

    big = ImageFont.truetype(str(f["display"]), 104)
    big_i = ImageFont.truetype(str(f["italic"]), 104)
    # tracked in a little, like the site's headings (letter-spacing -.02em)
    end = spaced(d, (126, 358), "Build it ", big, INK, -2.1, "ls")
    spaced(d, (end, 358), "true.", big_i, BRASS, -2.1, "ls")

    sub = ImageFont.truetype(str(f["body"]), 24)
    d.text((126, 448), LINE_ONE, font=sub, fill=INK, anchor="ls")
    d.text((126, 481), LINE_TWO[0], font=sub, fill=INK, anchor="ls")
    d.text((126 + d.textlength(LINE_TWO[0], font=sub), 481), LINE_TWO[1], font=sub, fill=MUTED, anchor="ls")

    d.text((81, 558), "plumblinestudio.dev", font=ImageFont.truetype(str(f["mono"]), 16), fill=MUTED, anchor="ls")

    # ---- right: the paper band, and Kyle's photo on a card with a flat shadow ----
    d.rectangle([730, 0, W, H], fill=PAPER)
    d.rectangle([808, 84, 1133, 497], fill=CARD_EDGE)          # shadow
    d.rectangle([794, 70, 1119, 483], fill=CARD, outline=CARD_EDGE, width=1)
    photo = ImageOps.fit(Image.open(PHOTO).convert("L"), (300, 361), centering=(0.5, 0.4)).convert("RGB")
    img.paste(photo, (807, 83))
    spaced(d, (808, 452), "KYLE KNIGHT · FOUNDER", ImageFont.truetype(str(f["mono"]), 13), CARD_INK, 0.8)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT, optimize=True)
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
