/** The pixel look: serif type cut into hard blocks, a small athlete, and a crowd made of loose pixels. */
export const INK = '#2A0A20', PAPER = '#FCE7EE', WHITE = '#FFFFFF', PINK = '#D4145A', SUN = '#FFB81C', DIM = '#F0C3D2';
export const SERIF = '"Tiro Devanagari Hindi"';
export const loadType = () => Promise.all([document.fonts.load(`26px ${SERIF}`, 'aआ'), document.fonts.load('600 30px "Inter"')]).catch(() => {});

export function small(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c.getContext('2d', { willReadFrequently: true }); }
const ruler = small(4, 4);
/** Text as hard pixels, one or more lines. em is the letter size in blocks. */
export function pixelText(lines, em, colour, align = 'left') {
  lines = [].concat(lines); const font = `${em}px ${SERIF}`, lead = Math.round(em * 1.02), up = Math.ceil(em * 0.98), pad = 2; ruler.font = font;
  const wide = lines.map((l) => Math.ceil(ruler.measureText(l).width)), w = Math.max(...wide) + pad * 2, h = up + lead * (lines.length - 1) + Math.ceil(em * 0.36), x = small(w, h);
  x.font = font; x.fillStyle = colour; lines.forEach((l, i) => x.fillText(l, align === 'center' ? Math.round((w - wide[i]) / 2) : pad, up + i * lead));
  const d = x.getImageData(0, 0, x.canvas.width, x.canvas.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 92 ? 255 : 0; x.putImageData(d, 0, 0); return x.canvas;
}
/** Turn a heading into pixel type. It keeps its real text for screen readers, and wraps to the space it has. */
export function setPx(el, text) {
  if (text !== undefined) el.dataset.px = text; el.dataset.px ??= el.innerHTML.replace(/<br\s*\/?>/g, '|');
  const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), cell = Math.max(2, Math.round(size / 27)), em = Math.round(size / cell), room = Math.max(40, Math.floor(el.clientWidth / cell) - 4); ruler.font = `${em}px ${SERIF}`;
  const lines = []; for (const part of el.dataset.px.split('|')) { let cur = ''; for (const w of part.split(' ')) { const t = cur ? `${cur} ${w}` : w; if (cur && ruler.measureText(t).width > room) { lines.push(cur); cur = w; } else cur = t; } lines.push(cur); }
  const c = pixelText(lines, em, cs.color, cs.textAlign), s = document.createElement('span'); s.className = 'sr'; s.textContent = el.dataset.px.replaceAll('|', ' ');
  c.style.cssText = `width:${c.width * cell}px;height:${c.height * cell}px;max-width:100%;object-fit:contain;object-position:left;image-rendering:pixelated;display:block;margin:${-Math.round(size * 0.12)}px ${cs.textAlign === 'center' ? 'auto' : '0'} ${-Math.round(size * 0.12)}px ${cs.textAlign === 'center' ? 'auto' : `${-2 * cell}px`}`;
  c.setAttribute('aria-hidden', 'true'); el.replaceChildren(s, c);
}
export async function pixelHeadings() { await loadType(); const all = () => document.querySelectorAll('.px').forEach((e) => { if (e.clientWidth) setPx(e); }); all(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; all(); } }); }

/** A solid blocky line. */
export function line(x, ax, ay, bx, by, size) { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let i = 0; i <= n; i++) x.fillRect(Math.round(ax + (bx - ax) * i / n - size / 2), Math.round(ay + (by - ay) * i / n - size / 2), size, size); }

const hash = (a, b, c = 0) => { let n = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** One colour crumbling into another through pink, with a few marigold flecks. energy 0..1 makes the loose pixels leap, like a crowd. */
export function dissolve(x, l, t, w, h, { cell = 1, to = INK, time = 0, energy = 0, flip = false }) {
  const cols = Math.ceil(w / cell), rows = Math.max(2, Math.ceil(h / cell));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const d = j / (rows - 1), beat = Math.floor(time / 620 + hash(i, j) * 9), lift = energy * (0.35 + hash(i, 1) * 0.5), p = Math.min(1, d + lift) ** (2.3 - energy);
    if (hash(i, j, beat % 5) > p && d < 0.98) continue;
    x.fillStyle = d > 0.62 && hash(i, j, 40) < (d - 0.62) / 0.3 ? to : hash(i, j, 77) < 0.12 ? SUN : PINK; x.fillRect(l + i * cell, t + (flip ? rows - 1 - j : j) * cell, cell, cell);
  }
}
/** The little athlete, side-on. bend is the elbow angle: 170 is up, 70 is down. */
export function athlete(x, left, floor, bend) {
  const L = 9, a = bend * Math.PI / 180, d = 2 * L * Math.sin(a / 2), off = L * Math.cos(a / 2), W = [left + 14, floor - 1], S = [left + 14, floor - 2 - d], E = [W[0] + off, (W[1] + S[1]) / 2], F = [left + 58, floor - 3], H = [S[0] + 21, S[1] + (F[1] - S[1]) * 0.4];
  x.fillStyle = INK; line(x, S[0], S[1], H[0], H[1], 9); line(x, H[0], H[1], F[0], F[1], 7); x.fillRect(Math.round(S[0] - 14), Math.round(S[1] - 8), 12, 12);
  x.fillStyle = '#8A4B2D'; line(x, H[0] + 10, H[1] + 2, F[0], F[1], 4); x.fillRect(Math.round(S[0] - 13), Math.round(S[1] - 7), 10, 10);
  x.fillStyle = SUN; line(x, S[0], S[1], H[0], H[1], 6); x.fillStyle = INK; line(x, H[0] - 1, H[1], H[0] + 9, H[1] + 2, 5);
  x.fillRect(Math.round(S[0] - 13), Math.round(S[1] - 7), 10, 3); x.fillRect(Math.round(S[0] - 11), Math.round(S[1] - 2), 2, 2); x.fillStyle = PINK; x.fillRect(Math.round(S[0] - 13), Math.round(S[1] - 5), 10, 2);
  x.fillStyle = INK; line(x, S[0], S[1], E[0], E[1], 6); line(x, E[0], E[1], W[0], W[1], 6); x.fillStyle = '#A85D38'; line(x, S[0], S[1], E[0], E[1], 4); line(x, E[0], E[1], W[0], W[1], 4);
  x.fillStyle = WHITE; x.fillRect(Math.round(F[0] - 1), Math.round(F[1] - 3), 5, 6);
}
/** Paper above, the crowd of pixels below, and the floor between them. */
export function scene(x, w, h, floor, time, energy = 0, to = INK) {
  x.fillStyle = PAPER; x.fillRect(0, 0, w, h); const leap = Math.round(energy * 26); if (leap > 1) dissolve(x, 0, floor - leap, w, leap * 3, { time, energy: energy * 0.25, to: PINK });
  x.fillStyle = PAPER; x.fillRect(0, floor + 1, w, h - floor); dissolve(x, 0, floor + 1, w, h - floor - 1, { time, energy: energy * 0.6, to }); x.fillStyle = INK; x.fillRect(0, floor, w, 1);
}
export const idleBend = (t) => { const p = t % 2600; return p < 700 ? 170 - p / 7 : p < 1000 ? 70 : p < 1600 ? 70 + (p - 1000) / 6 : 170; };
