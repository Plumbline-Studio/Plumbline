#!/usr/bin/env python3
"""Lighter copies of the pictures inside case studies, articles and guides.

For every .jpg or .png in those folders it writes <name>.webp (the same size) and, when the picture is
wider than 900 pixels, <name>-800.webp for a phone. The pages offer the copies and still link to the
original. A copy that would not save at least a tenth is not kept. Needs Pillow.

    python3 scripts/web-pictures.py
"""
import glob, os
from PIL import Image

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'storefront')
KINDS = ('case-studies/*/img', 'img/resources/*', 'orchestrator-guide/img', 'research-report/img')

for kind in KINDS:
    for src in sorted(glob.glob(os.path.join(SITE, kind, '*.jpg')) + glob.glob(os.path.join(SITE, kind, '*.png'))):
        base, name = os.path.splitext(src)[0], os.path.basename(src)
        if name.startswith('og'):
            continue  # shared links want a JPEG
        im = Image.open(src).convert('RGB')
        full = base + '.webp'
        im.save(full, 'WEBP', quality=82, method=6)
        if os.path.getsize(full) > .9 * os.path.getsize(src):
            os.remove(full)
            continue
        if im.width > 900:
            im.resize((800, round(im.height * 800 / im.width)), Image.LANCZOS).save(base + '-800.webp', 'WEBP', quality=80, method=6)
