/** Paints the picture that is shown, recorded and shared: the player, with the count below. */
import { MOVES } from './moves.js';
import { DIM, INK, PAPER, PINK, SUN, WHITE, athlete, pixelText, poseAt, scene, small, stillPose } from './pixel.js';
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
const TEXT = 'Inter, "Nirmala UI", "Noto Sans", sans-serif', MONO = '"Geist Mono", ui-monospace, monospace', DOT = 3;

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
/** A rounded panel on a solid base. */
function card(x, l, t, w, h, fill, r = 22) { x.fillStyle = INK; x.beginPath(); x.roundRect(l, t, w, h + 8, r); x.fill(); x.fillStyle = fill; x.beginPath(); x.roundRect(l + 4, t + 4, w - 8, h - 8, r - 4); x.fill(); }
/** One block per rep. The dark marker is where the other person was at this moment. */
function blocks(x, m, rivalAt, l, t, w, h) {
  const n = Math.max(m.target, m.runs), gap = n > 40 ? 1 : 5, one = (w - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) { x.fillStyle = i < m.runs ? (i >= m.target ? SUN : PINK) : DIM; x.beginPath(); x.roundRect(l + i * (one + gap), t, one, h, Math.min(6, one / 3)); x.fill(); }
  if (rivalAt > 0) { const fx = l + Math.min(rivalAt, n) * (one + gap) - gap; x.fillStyle = INK; x.fillRect(fx - 2, t - 14, 6, h + 14); x.fillRect(fx + 4, t - 14, 16, 12); }
}

export class Broadcast {
  constructor(canvas, move = 'pushups') { this.move = move; this.info = MOVES[move]; this.c = canvas; this.x = canvas.getContext('2d'); this.pop = -1e9; this.energy = 0; this.flash = null; this.caption = null; }
  /** close: fill an upright phone with part of a wide video, around this point (0 left, 1 right). */
  fit(video, close) { // the board sits below the picture, so it never hides the player
    const tall = !!close || video.videoHeight > video.videoWidth, a = close ? 720 / 820 : video.videoWidth / video.videoHeight; this.focus = close || 0.5; const even = (n) => Math.round(n / 10) * 10;
    this.tall = tall; this.pic = even(tall ? Math.min(1280, 720 / a) : 720); this.c.width = tall ? 720 : even(Math.max(900, 720 * a)); this.c.height = this.pic + (tall ? 270 : 190);
    this.low = small(this.c.width / DOT, this.pic / DOT);
  }
  /** Something to look at while the camera and the body tracker start. */
  wait(t) {
    const { x, c } = this, W = innerWidth < 700 ? 720 : 1280, H = innerWidth < 700 ? 1200 : 910; if (c.width !== W || c.height !== H || !this.low) { c.width = W; c.height = H; this.low = small(W / 5, H / 5); }
    const l = this.low, w = l.canvas.width, h = l.canvas.height, floor = Math.round(h * 0.62); scene(l, w, h, floor, t, 0.2); athlete(l, w / 2 - 54, floor, poseAt(this.move, t), 1.5, this.move); x.imageSmoothingEnabled = false; x.drawImage(l.canvas, 0, 0, W, H);
  }
  stamp(text, colour, t, ms = 1500) { this.flash = { text, colour, t, ms }; }
  bump(t, energy = 0.45) { this.pop = t; this.energy = energy; }

  /** The camera picture as it is, with the body traced on top. */
  #picture(video, lm) {
    const { x } = this, W = this.c.width, P = this.pic, k = Math.max(W / video.videoWidth, P / video.videoHeight), vw = video.videoWidth * k, vh = video.videoHeight * k, ox = Math.min(0, Math.max(W - vw, W / 2 - this.focus * vw)), oy = (P - vh) / 2;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(video, ox, oy, vw, vh); if (!lm) return;
    const at = (i) => [ox + lm[i].x * vw, oy + lm[i].y * vh], see = (i) => (lm[i].visibility ?? 1) > 0.5; x.lineCap = x.lineJoin = 'round';
    for (const [size, colour] of [[9, INK], [4, WHITE]]) { x.lineWidth = size; x.strokeStyle = colour; x.beginPath(); for (const [a, b] of BONES) if (see(a) && see(b)) { x.moveTo(...at(a)); x.lineTo(...at(b)); } x.stroke(); }
    for (const i of this.info.dots) if (see(i)) { x.beginPath(); x.arc(...at(i), 9, 0, 7); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(...at(i), 6, 0, 7); x.fillStyle = SUN; x.fill(); }
  }
  draw(video, lm, m, t, { talking, credit, outro }) {
    const { x, c, tall, low } = this, W = c.width, P = this.pic, lw = low.canvas.width, lh = low.canvas.height, e = this.energy * Math.max(0, 1 - (t - this.pop) / 900);
    if (outro) { scene(low, lw, lh, lh - 56, t, e, PAPER); athlete(low, Math.round(lw / 2 - 70), lh - 56, poseAt(this.move, t), 2, this.move); x.imageSmoothingEnabled = false; x.drawImage(low.canvas, 0, 0, W, P); }
    else this.#picture(video, lm);
    x.fillStyle = PAPER; x.fillRect(0, P, W, c.height - P); x.textBaseline = 'alphabetic';
    const up = t - this.pop < 130 ? 16 : 0, cw = 220, top = P - 46 - up;
    card(x, 24, top, cw, 200, m.won ? SUN : WHITE); px(x, m.runs, m.runs > 99 ? 108 : 135, INK, 24 + cw / 2, top + 20, { align: 'center' });
    x.fillStyle = INK; x.textAlign = 'center'; x.font = `600 22px ${TEXT}`; x.fillText(m.runs === 1 ? this.info.one : this.info.many, 24 + cw / 2, top + 172);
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
      card(x, (W - bw) / 2, y, bw, size * 1.28, this.flash.colour, 28); px(x, this.flash.text, size, dark ? WHITE : INK, W / 2, y + cell * 4, { align: 'center', max: bw - 50 });
    }
    if (credit) { x.font = `500 16px ${TEXT}`; x.textAlign = 'right'; x.fillStyle = PAPER; x.fillRect(W - x.measureText(credit).width - 24, 0, W, 28); x.fillStyle = INK; x.fillText(credit, W - 12, 19); }
  }
}
const pixelWidth = (text, size) => { const cell = Math.max(2, Math.round(size / 27)); return pixelText(text, Math.round(size / cell), INK).width * cell; };

/** Reps against time: you as solid steps, the other person as white dots. */
function steps(x, m, l, t, w, h) {
  const r = m.rival, T = Math.max(1, m.times.at(-1) || 0, r?.times.at(-1) || 0), R = Math.max(m.runs, r?.runs || 0, 1), q = (n) => Math.round(n / 10) * 10, at = (times, i) => [q(l + times[i] / T * (w - 20)), q(t + h - (i + 1) / R * h)];
  x.fillStyle = PINK; m.times.forEach((_, i) => { const [a, b] = at(m.times, i), next = i + 1 < m.times.length ? at(m.times, i + 1)[0] : a + 20; x.fillRect(a, b, Math.max(20, next - a), t + h - b); });
  x.fillStyle = SUN; if (r) r.times.forEach((_, i) => { const [a, b] = at(r.times, i); x.fillRect(a, b, 20, 20); });
}
export function scorecard(m, { name, streakDays, date, move = 'pushups' }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), s = small(270, 200);
  scene(s, 270, 200, 148, 1, 0); athlete(s, 122, 148, stillPose(move, m.over === 'hurt'), 2, move); x.imageSmoothingEnabled = false; x.drawImage(s.canvas, 0, 0, 1080, 800); x.fillStyle = INK; x.fillRect(0, 800, 1080, 550);
  px(x, 'Haal', 81, INK, 64, 64); px(x, m.runs, m.runs > 99 ? 243 : 324, INK, 64, 180); px(x, `${m.runs === 1 ? MOVES[move].one : MOVES[move].many}.`, 108, INK, 64, 470);
  px(x, m.over === 'hurt' ? 'Stopped early. Smart.' : m.won ? (m.beat ? `Beat ${m.beat}.` : `Target of ${m.target}. Done.`) : `${m.need} short of ${m.target}.`, 81, WHITE, 64, 820, { max: 952 });
  if (m.runs) steps(x, m, 64, 950, 952, 190);
  x.textAlign = 'left'; x.fillStyle = WHITE; x.font = `600 34px ${TEXT}`; x.fillText([name, `${m.seconds} seconds`, streakDays > 1 ? `${streakDays} days in a row` : m.bestRun > 2 ? `${m.bestRun} without a break` : ''].filter(Boolean).join('   '), 64, 1205, 952);
  if (m.rival) { x.fillStyle = SUN; x.fillRect(64, 1228, 20, 20); x.fillStyle = WHITE; x.font = `500 28px ${TEXT}`; x.fillText(`${m.rival.name}: ${m.rival.runs}`, 98, 1248, 900); }
  x.fillStyle = '#E3A9BE'; x.font = `500 24px ${MONO}`; x.fillText('aankhon.djyo.tech', 64, 1306); x.textAlign = 'right'; x.fillText(`Voices by Sarvam AI   ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`, 1016, 1306); return c;
}
export { INK, PAPER, PINK, SUN, WHITE };
