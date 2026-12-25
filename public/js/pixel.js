/** Small helpers for the blocky look: everything is drawn tiny, then scaled up without smoothing. */
export const INK = '#1A1423', PAPER = '#FFF4DC', SUN = '#FFC83D', RED = '#E5433A', SKY = '#58B7E8', GRASS = '#3F9A58', DARKSKY = '#2B7FB8';

export function small(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); }
/** Text as hard pixels, in any script the browser can draw. Returns a canvas to scale up. */
export function pixelText(text, font, colour, cut = 110) {
  const m = small(8, 8); m.font = font; const box = m.measureText(text), up = Math.ceil(box.actualBoundingBoxAscent) + 1, w = Math.ceil(box.width) + 4, h = up + Math.ceil(box.actualBoundingBoxDescent) + 2;
  const x = small(w, h); x.font = font; x.fillStyle = colour; x.fillText(text, 2, up);
  const d = x.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > cut ? 255 : 0; x.putImageData(d, 0, 0); return x.canvas;
}
/** A solid blocky line. */
export function line(x, ax, ay, bx, by, size) { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let i = 0; i <= n; i++) x.fillRect(Math.round(ax + (bx - ax) * i / n - size / 2), Math.round(ay + (by - ay) * i / n - size / 2), size, size); }

/** The little athlete, side-on. bend is the elbow angle: 170 is up, 70 is down. Feet at x + 58. */
export function athlete(x, left, floor, bend) {
  const L = 9, a = bend * Math.PI / 180, d = 2 * L * Math.sin(a / 2), off = L * Math.cos(a / 2), W = [left + 14, floor - 1], S = [left + 14, floor - 2 - d], E = [W[0] + off, (W[1] + S[1]) / 2], F = [left + 58, floor - 3], H = [S[0] + 21, S[1] + (F[1] - S[1]) * 0.4];
  x.fillStyle = INK; line(x, S[0], S[1], H[0], H[1], 9); line(x, H[0], H[1], F[0], F[1], 7); x.fillRect(Math.round(S[0] - 14), Math.round(S[1] - 8), 12, 12);
  x.fillStyle = '#8A4B2D'; line(x, H[0] + 10, H[1] + 2, F[0], F[1], 4); x.fillRect(Math.round(S[0] - 13), Math.round(S[1] - 7), 10, 10);
  x.fillStyle = RED; line(x, S[0], S[1], H[0], H[1], 6); x.fillStyle = INK; line(x, H[0] - 1, H[1], H[0] + 9, H[1] + 2, 5);
  x.fillRect(Math.round(S[0] - 13), Math.round(S[1] - 7), 10, 3); x.fillRect(Math.round(S[0] - 11), Math.round(S[1] - 2), 2, 2); x.fillStyle = SUN; x.fillRect(Math.round(S[0] - 13), Math.round(S[1] - 5), 10, 2);
  x.fillStyle = INK; line(x, S[0], S[1], E[0], E[1], 6); line(x, E[0], E[1], W[0], W[1], 6); x.fillStyle = '#A85D38'; line(x, S[0], S[1], E[0], E[1], 4); line(x, E[0], E[1], W[0], W[1], 4);
  x.fillStyle = PAPER; x.fillRect(Math.round(F[0] - 1), Math.round(F[1] - 3), 5, 6);
}
const CLOUD = ['..####....', '.#######..', '##########', '##########'];
export function scene(x, w, h, floor, t) {
  x.fillStyle = SKY; x.fillRect(0, 0, w, h); x.fillStyle = PAPER;
  for (const [cx, cy, s, v] of [[0.1, 0.12, 2, 1.4], [0.55, 0.07, 3, 0.9], [0.86, 0.3, 2, 1.9]]) { const ox = Math.round((cx * w + t / 1000 * v) % (w + 40)) - 30; CLOUD.forEach((r, j) => [...r].forEach((k, i) => { if (k === '#') x.fillRect(ox + i * s, Math.round(cy * h) + j * s, s, s); })); }
  x.fillStyle = DARKSKY; for (let i = 0; i < w; i += 14) { const b = 8 + (i * 37 % 23); x.fillRect(i, floor - b, 12, b); } x.fillStyle = SUN; for (let i = 0; i < w; i += 14) if (i % 4 === 0) x.fillRect(i + 3, floor - 7, 2, 2);
  x.fillStyle = GRASS; x.fillRect(0, floor, w, h - floor); x.fillStyle = '#2F7C45'; for (let i = 0; i < w; i += 6) x.fillRect(i + (i % 4), floor + 5 + (i * 7 % Math.max(1, h - floor - 7)), 2, 1);
}
/** idle loop used on the title screen: down, hold, up, hold */
export const idleBend = (t) => { const p = t % 2600; return p < 700 ? 170 - p / 7 : p < 1000 ? 70 : p < 1600 ? 70 + (p - 1000) / 6 : 170; };
