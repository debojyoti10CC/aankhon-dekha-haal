/** The pixel look: serif type cut into hard blocks, a small athlete, and a crowd made of loose pixels. */
export const INK = '#2A0A20', PAPER = '#FCE7EE', WHITE = '#FFFFFF', PINK = '#D4145A', SUN = '#FFB81C', DIM = '#F0C3D2';
export const SERIF = '"Tiro Devanagari Hindi"';
export const loadType = () => Promise.all([document.fonts.load(`26px ${SERIF}`, 'aआ'), document.fonts.load('600 30px "Inter"')]).catch(() => {});

export function small(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c.getContext('2d', { willReadFrequently: true }); }
const ruler = small(4, 4);
/** Text as hard pixels, one or more lines. em is the letter size in blocks. */
export function pixelText(lines, em, colour, align = 'left') {
  lines = [].concat(lines); const font = `${em}px ${SERIF}`, lead = Math.round(em * 1.1), up = Math.ceil(em * 0.98), pad = 2; ruler.font = font;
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
const SKIN = '#A5603A', SHADE = '#7F4528', FOLD = '#D9920A', SHADES = [INK, SKIN, SHADE, SUN, FOLD, PINK, WHITE].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const body = small(4, 4), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** A limb: two circles and everything between them. */
function limb(x, p, q, r1, r2, colour) { const a = Math.atan2(q[1] - p[1], q[0] - p[0]); x.fillStyle = colour; x.beginPath(); x.arc(...p, r1, a + Math.PI / 2, a - Math.PI / 2); x.arc(...q, r2, a - Math.PI / 2, a + Math.PI / 2); x.fill(); }
/** The athlete, side-on, about 70 by 32 units; k is how many pixels a unit gets. bend is the elbow angle: 170 is up, 70 is down. */
export function athlete(x, left, floor, bend, k = 2) {
  const w = 74 * k, h = 38 * k, b = body, L = 10, a = bend * Math.PI / 180, d = 2 * L * Math.sin(a / 2), off = L * Math.cos(a / 2); if (b.canvas.width !== w || b.canvas.height !== h) { b.canvas.width = w; b.canvas.height = h; }
  b.setTransform(k, 0, 0, k, 2 * k, 36 * k); b.clearRect(-2, -36, 74, 38); // the floor is y = 0
  const W = [16, -1.6], S = [16, -2 - d], E = [W[0] + off, (W[1] + S[1]) / 2], F = [64, -6.5], H = mix(S, F, 0.42), K = mix(S, F, 0.72), len = Math.hypot(F[0] - S[0], F[1] - S[1]), u = [(F[0] - S[0]) / len, (F[1] - S[1]) / len], C = [S[0] - u[0] * 9.5, S[1] - u[1] * 9.5 - 0.5];
  const arm = (dx, skin, sleeve) => { const s = [S[0] + dx, S[1] + 1], e = [E[0] + dx, E[1]], t = [W[0] + dx, W[1]]; for (const o of [1, 0]) { limb(b, e, t, 1.9 + o, 1.5 + o, o ? INK : skin); limb(b, [t[0] + 0.6, t[1] + 0.2], [t[0] - 3, t[1] + 0.4], 1.3 + o, 1.1 + o, o ? INK : skin); limb(b, s, e, 2.7 + o, 2 + o, o ? INK : skin); } limb(b, s, mix(s, e, 0.38), 3, 2.8, sleeve); };
  arm(3.5, SHADE, FOLD);
  for (const o of [1, 0]) { // outline first, then colour
    limb(b, [S[0], S[1]], C, 2.3 + o, 2.2 + o, o ? INK : SKIN); limb(b, K, F, 2.7 + o, 1.7 + o, o ? INK : SKIN); limb(b, [F[0] + 1.6, F[1] - 0.4], [F[0] - 1, -1.9], 1.9 + o, 1.7 + o, o ? INK : WHITE);
    limb(b, H, K, 4.1 + o, 2.8 + o, o ? INK : SKIN); limb(b, S, H, 4.7 + o, 3.9 + o, o ? INK : SUN); if (!o) { limb(b, H, mix(H, K, 0.62), 4.1, 3.6, PINK); }
    b.fillStyle = o ? INK : SKIN; b.beginPath(); b.arc(...C, 4.6 + o, 0, 7); b.fill();
  }
  b.save(); b.translate(...C); b.rotate(-0.95 + Math.atan2(u[1], u[0])); // the head's own up is towards the crown
  b.beginPath(); b.arc(0, 0, 4.7, 0, 7); b.clip(); b.fillStyle = INK; b.fillRect(-6, -6, 12, 4.6); b.fillRect(1.6, -6, 6, 8.6); b.fillStyle = PINK; b.fillRect(-6, -2.2, 12, 1.7); b.fillStyle = INK; b.fillRect(-3.4, 0.5, 1.1, 1.5); b.restore();
  arm(0, SKIN, SUN);
  b.setTransform(1, 0, 0, 1, 0, 0); const img = b.getImageData(0, 0, w, h), p = img.data; // snap every pixel to one flat colour
  for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 128) { p[i + 3] = 0; continue; } let best = 1e9, c; for (const q of SHADES) { const e = (q[0] - p[i]) ** 2 + (q[1] - p[i + 1]) ** 2 + (q[2] - p[i + 2]) ** 2; if (e < best) { best = e; c = q; } } p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = 255; }
  b.putImageData(img, 0, 0); x.drawImage(b.canvas, Math.round(left) - 2 * k, floor - 36 * k);
}
/** Paper above, the crowd of pixels below, and the floor between them. */
export function scene(x, w, h, floor, time, energy = 0, to = INK, cell = 2) {
  x.fillStyle = PAPER; x.fillRect(0, 0, w, h); const leap = Math.round(energy * 26) * cell; if (leap > cell) dissolve(x, 0, floor - leap, w, leap * 3, { cell, time, energy: energy * 0.25, to: PINK });
  x.fillStyle = PAPER; x.fillRect(0, floor + cell, w, h - floor); dissolve(x, 0, floor + cell, w, h - floor - cell, { cell, time, energy: energy * 0.6, to }); x.fillStyle = INK; x.fillRect(0, floor, w, 1);
}
export const idleBend = (t) => { const p = t % 2600; return p < 700 ? 170 - p / 7 : p < 1000 ? 70 : p < 1600 ? 70 + (p - 1000) / 6 : 170; };
