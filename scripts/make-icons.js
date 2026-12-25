// Draws the home-screen icons as PNG files. Run again only if the mark changes: node scripts/make-icons.js
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
const SUN = [255, 184, 28], INK = [42, 10, 32], PINK = [212, 20, 90];
const BARS = [[5, 6, 2, 8, INK], [13, 6, 2, 8, INK], [3, 8, 2, 4, INK], [15, 8, 2, 4, INK], [7, 9, 6, 2, PINK]]; // on a 20 by 20 grid, clear of the edge that phones cut off
function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * 20, v = y / size * 20, bar = BARS.find(([l, t, w, h]) => u >= l && u < l + w && v >= t && v < t + h); raw.set(bar ? bar[4] : SUN, y * (size * 3 + 1) + 1 + x * 3);
  }
  const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 2], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
for (const size of [180, 192, 512]) writeFileSync(new URL(`../public/icons/${size}.png`, import.meta.url), png(size));
