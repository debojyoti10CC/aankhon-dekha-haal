/** Paints the picture that is shown, recorded and shared: a pixelated player over the count. */
import { DIM, INK, PAPER, PINK, SUN, WHITE, athlete, dissolve, idleBend, line, pixelText, scene, small } from './pixel.js';
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
const TEXT = 'Inter, "Nirmala UI", "Noto Sans", sans-serif', MONO = '"Geist Mono", ui-monospace, monospace', DOT = 5;

export function wrap(ctx, text, width, maxLines) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines.slice(0, maxLines);
}
const cut = new Map();
/** Pixel type on a big canvas. top is the top of the letters. @returns its width */
function px(x, text, size, colour, left, top, { align = 'left', max = 1e9 } = {}) {
  const cell = Math.max(2, Math.round(size / 27)), em = Math.round(size / cell), key = `${text}|${em}|${colour}`; let c = cut.get(key);
  if (!c) { if (cut.size > 300) cut.clear(); cut.set(key, c = pixelText(String(text), em, colour)); }
  const k = Math.min(cell, max / c.width), w = c.width * k; x.imageSmoothingEnabled = false; x.drawImage(c, align === 'center' ? left - w / 2 : align === 'right' ? left - w : left - 2 * k, top - em * 0.3 * k, w, c.height * k); return w;
}
/** A panel with stepped corners and a thick base. */
function card(x, l, t, w, h, fill, n = 8) { const step = (l, t, w, h, c) => { x.fillStyle = c; x.fillRect(l + n * 2, t, w - n * 4, h); x.fillRect(l + n, t + n, w - n * 2, h - n * 2); x.fillRect(l, t + n * 2, w, h - n * 4); }; step(l, t, w, h + n, INK); step(l + 5, t + 5, w - 10, h - 10, fill); }
/** One block per push-up. The dark marker is where the other person was at this moment. */
function blocks(x, m, rivalAt, l, t, w, h) {
  const n = Math.max(m.target, m.runs), gap = n > 40 ? 1 : 5, one = (w - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) { x.fillStyle = i < m.runs ? (i >= m.target ? SUN : PINK) : DIM; x.fillRect(l + i * (one + gap), t, one, h); }
  if (rivalAt > 0) { const fx = l + Math.min(rivalAt, n) * (one + gap) - gap; x.fillStyle = INK; x.fillRect(fx - 2, t - 14, 6, h + 14); x.fillRect(fx + 4, t - 14, 16, 12); }
}

export class Broadcast {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.pop = -1e9; this.energy = 0; this.flash = null; this.caption = null; }
  fit(video) { // the board sits below the picture, so it never hides the player
    const tall = video.videoHeight > video.videoWidth, a = video.videoWidth / video.videoHeight, even = (n) => Math.round(n / 10) * 10;
    this.tall = tall; this.pic = even(tall ? Math.min(1280, 720 / a) : 720); this.c.width = tall ? 720 : even(Math.max(900, 720 * a)); this.c.height = this.pic + (tall ? 270 : 190);
    this.low = small(this.c.width / DOT, this.pic / DOT);
  }
  stamp(text, colour, t, ms = 1500) { this.flash = { text, colour, t, ms }; }
  bump(t, energy = 0.45) { this.pop = t; this.energy = energy; }

  /** Shrink, reduce the colours, draw the body in blocks, scale up. Faces do not survive this, on purpose. */
  #picture(video, lm) {
    const l = this.low, w = l.canvas.width, h = l.canvas.height, k = Math.max(w / video.videoWidth, h / video.videoHeight), vw = video.videoWidth * k, vh = video.videoHeight * k, ox = (w - vw) / 2, oy = (h - vh) / 2;
    l.drawImage(video, ox, oy, vw, vh);
    // Print it in two inks: dark goes plum, mid tones pink, light goes to paper.
    const d = l.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const n = i / 4, g = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255 + (BAYER[(Math.floor(n / w) % 4) * 4 + n % w % 4] - 0.5) * 0.16, c = g < 0.2 ? TONES[0] : g < 0.36 ? TONES[1] : g < 0.54 ? TONES[2] : g < 0.74 ? TONES[3] : TONES[4]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
    l.putImageData(d, 0, 0);
    if (lm) {
      const at = (i) => [ox + lm[i].x * vw, oy + lm[i].y * vh], see = (i) => (lm[i].visibility ?? 1) > 0.5;
      for (const [size, colour] of [[5, INK], [2, WHITE]]) { l.fillStyle = colour; for (const [a, b] of BONES) if (see(a) && see(b)) line(l, ...at(a), ...at(b), size); }
      l.fillStyle = SUN; for (const i of [13, 14, 15, 16]) if (see(i)) { const [a, b] = at(i); l.fillRect(Math.round(a) - 2, Math.round(b) - 2, 4, 4); }
    }
  }
  draw(video, lm, m, t, { talking, credit, outro }) {
    const { x, c, tall, low } = this, W = c.width, P = this.pic, lw = low.canvas.width, lh = low.canvas.height, e = this.energy * Math.max(0, 1 - (t - this.pop) / 900);
    if (outro) { scene(low, lw, lh, lh - 34, t, e, PAPER); athlete(low, Math.round(lw / 2 - 26), lh - 34, idleBend(t)); }
    else { this.#picture(video, lm); const rows = Math.round(4 + e * 16) * 2; dissolve(low, 0, lh - rows, lw, rows, { cell: 2, to: PAPER, time: t, energy: e * 0.3 }); }
    x.imageSmoothingEnabled = false; x.drawImage(low.canvas, 0, 0, W, P); x.fillStyle = PAPER; x.fillRect(0, P, W, c.height - P); x.textBaseline = 'alphabetic';
    const up = t - this.pop < 130 ? 16 : 0, cw = 220, top = P - 46 - up;
    card(x, 24, top, cw, 200, m.won ? SUN : WHITE); px(x, m.runs, m.runs > 99 ? 108 : 135, INK, 24 + cw / 2, top + 20, { align: 'center' });
    x.fillStyle = INK; x.textAlign = 'center'; x.font = `600 22px ${TEXT}`; x.fillText(m.runs === 1 ? 'push-up' : 'push-ups', 24 + cw / 2, top + 172);
    const l = cw + 64, w = W - l - 32, left = m.countdown(t), lead = m.over ? null : m.lead(t);
    px(x, m.over ? 'That is the set.' : left !== null ? `Next one in ${left}.` : m.won ? 'Target done.' : `${m.need} more to go.`, 54, left !== null ? PINK : INK, l, P + 14, { max: w });
    blocks(x, m, m.over || lead === null ? 0 : m.runs - lead, l, P + 92, w, 28);
    x.fillStyle = '#7A4A62'; x.textAlign = 'left'; x.font = `500 24px ${TEXT}`; x.fillText(lead === null ? `Target ${m.target}` : !lead ? `Level with ${m.rival.name}` : `${Math.abs(lead)} ${lead > 0 ? 'ahead of' : 'behind'} ${m.rival.name}`, l, P + 158, w * 0.62);
    x.textAlign = 'right'; x.font = `500 20px ${MONO}`; x.fillText('aankhon.djyo.tech', W - 32, P + (tall ? 226 : 158));
    if (this.caption && (talking || t - this.caption.t < 1800)) {
      x.textAlign = 'left'; x.font = `600 34px ${TEXT}`; const lines = wrap(x, this.caption.text, W - 130, 4), bw = Math.max(...lines.map((q) => x.measureText(q).width)) + 56, y = credit ? 46 : 24, b = this.caption.voice !== 'A';
      card(x, 24, y, bw, lines.length * 46 + 34, b ? SUN : WHITE); x.fillStyle = INK; x.font = `600 34px ${TEXT}`; x.textAlign = 'left'; lines.forEach((q, i) => x.fillText(q, 52, y + 52 + i * 46));
    }
    if (this.flash && t - this.flash.t < this.flash.ms) {
      const age = t - this.flash.t, size = (tall ? 81 : 108) + (age < 90 ? 27 : 0), cell = Math.round(size / 27), bw = Math.min(W - 60, pixelWidth(this.flash.text, size) + 70), y = P * 0.42, dark = this.flash.colour === PINK;
      card(x, (W - bw) / 2, y, bw, size * 1.28, this.flash.colour, 10); px(x, this.flash.text, size, dark ? WHITE : INK, W / 2, y + cell * 4, { align: 'center', max: bw - 50 });
    }
    if (credit) { x.font = `500 16px ${TEXT}`; x.textAlign = 'right'; x.fillStyle = PAPER; x.fillRect(W - x.measureText(credit).width - 24, 0, W, 28); x.fillStyle = INK; x.fillText(credit, W - 12, 19); }
  }
}
const pixelWidth = (text, size) => { const cell = Math.max(2, Math.round(size / 27)); return pixelText(text, Math.round(size / cell), INK).width * cell; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16), TONES = [[42, 10, 32], [122, 14, 62], [212, 20, 90], [246, 150, 182], [252, 231, 238]];

/** Push-ups against time: you as solid steps, the other person as white dots. */
function steps(x, m, l, t, w, h) {
  const r = m.rival, T = Math.max(1, m.times.at(-1) || 0, r?.times.at(-1) || 0), R = Math.max(m.runs, r?.runs || 0, 1), q = (n) => Math.round(n / 10) * 10, at = (times, i) => [q(l + times[i] / T * (w - 20)), q(t + h - (i + 1) / R * h)];
  x.fillStyle = PINK; m.times.forEach((_, i) => { const [a, b] = at(m.times, i), next = i + 1 < m.times.length ? at(m.times, i + 1)[0] : a + 20; x.fillRect(a, b, Math.max(20, next - a), t + h - b); });
  x.fillStyle = SUN; if (r) r.times.forEach((_, i) => { const [a, b] = at(r.times, i); x.fillRect(a, b, 20, 20); });
}
export function scorecard(m, { name, streakDays, date }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), s = small(135, 100);
  scene(s, 135, 100, 74, 1, 0); athlete(s, 70, 74, m.over === 'hurt' ? 170 : 100); x.imageSmoothingEnabled = false; x.drawImage(s.canvas, 0, 0, 1080, 800); x.fillStyle = INK; x.fillRect(0, 800, 1080, 550);
  px(x, 'आँखों देखा हाल', 81, INK, 64, 64); px(x, m.runs, m.runs > 99 ? 243 : 324, INK, 64, 180); px(x, m.runs === 1 ? 'push-up.' : 'push-ups.', 108, INK, 64, 470);
  px(x, m.over === 'hurt' ? 'Stopped early. Smart.' : m.won ? (m.beat ? `Beat ${m.beat}.` : `Target of ${m.target}. Done.`) : `${m.need} short of ${m.target}.`, 81, WHITE, 64, 820, { max: 952 });
  if (m.runs) steps(x, m, 64, 950, 952, 190);
  x.textAlign = 'left'; x.fillStyle = WHITE; x.font = `600 34px ${TEXT}`; x.fillText([name, `${m.seconds} seconds`, streakDays > 1 ? `${streakDays} days in a row` : m.bestRun > 2 ? `${m.bestRun} without a break` : ''].filter(Boolean).join('   '), 64, 1205, 952);
  if (m.rival) { x.fillStyle = SUN; x.fillRect(64, 1228, 20, 20); x.fillStyle = WHITE; x.font = `500 28px ${TEXT}`; x.fillText(`${m.rival.name}: ${m.rival.runs}`, 98, 1248, 900); }
  x.fillStyle = '#E3A9BE'; x.font = `500 24px ${MONO}`; x.fillText('aankhon.djyo.tech', 64, 1306); x.textAlign = 'right'; x.fillText(`Voices by Sarvam AI   ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`, 1016, 1306); return c;
}
export { INK, PAPER, PINK, SUN, WHITE };
