// The width and height of a picture, read from the file itself (JPEG, PNG or WebP), and the lighter WebP
// copies a page can offer instead. A browser that knows the size keeps the room for a picture before it
// arrives, so the words under it never jump. The copies come from `python3 scripts/web-pictures.py`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'storefront');

export function sizeOf(src) {
  const file = path.join(SITE, src);
  if (!src.startsWith('/') || !fs.existsSync(file)) return null;
  const b = fs.readFileSync(file);
  if (b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  if (b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  }
  return null;
}

/** The src, sizes and dimensions of a picture on a page, with its WebP copies where they exist. */
export function picture(src, sizes = '(min-width: 820px) 760px, 100vw') {
  const base = src.replace(/\.(jpe?g|png)$/, ''), full = `${base}.webp`, small = `${base}-800.webp`;
  const has = (s) => s.startsWith('/') && s !== src && fs.existsSync(path.join(SITE, s));
  const use = has(full) ? full : src, size = sizeOf(use);
  const box = size ? ` width="${size[0]}" height="${size[1]}"` : '';
  return `src="${use}"${use === full && has(small) ? ` srcset="${small} 800w, ${full} ${size[0]}w" sizes="${sizes}"` : ''}${box}`;
}
