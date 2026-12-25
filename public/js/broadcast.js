/** Paints the picture that is shown, recorded and shared: a pixelated player over a blocky scoreboard. */
import { DARKSKY, GRASS, INK, PAPER, RED, SKY, SUN, athlete, idleBend, line, pixelText, scene, small } from './pixel.js';
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
const BIG = '"Jersey 10"', TEXT = 'Khand, "Nirmala UI", "Noto Sans", sans-serif', DOT = 5;

export function wrap(ctx, text, width, maxLines) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines.slice(0, maxLines);
}
function box(x, l, t, w, h, fill, edge = 6) { x.fillStyle = INK; x.fillRect(l, t, w, h); x.fillStyle = fill; x.fillRect(l + edge, t + edge, w - edge * 2, h - edge * 2); }
/** One block per push-up. A flag marks where the other person was at this moment. */
function blocks(x, m, rivalAt, l, t, w, h) {
  const n = Math.max(m.target, m.runs), gap = n > 40 ? 1 : 5, one = Math.min(h * 3, (w - gap * (n - 1)) / n);
  for (let i = 0; i < n; i++) { x.fillStyle = i < m.runs ? (i >= m.target ? SKY : SUN) : '#4A4058'; x.fillRect(l + i * (one + gap), t, one, h); }
  if (rivalAt > 0) { const fx = l + Math.min(rivalAt, n) * (one + gap) - gap; x.fillStyle = RED; x.fillRect(fx - 2, t - 14, 6, h + 14); x.fillRect(fx + 4, t - 14, 16, 12); }
}

export class Broadcast {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.pop = -1e9; this.flash = null; this.caption = null; }
  fit(video) { // the board sits below the picture, so it never hides the player
    const tall = video.videoHeight > video.videoWidth, a = video.videoWidth / video.videoHeight, even = (n) => Math.round(n / 10) * 10;
    this.tall = tall; this.pic = even(tall ? Math.min(1280, 720 / a) : 720); this.c.width = tall ? 720 : even(Math.max(900, 720 * a)); this.c.height = this.pic + (tall ? 260 : 170);
    this.low = small(this.c.width / DOT, this.pic / DOT);
  }
  stamp(text, colour, t, ms = 1500) { this.flash = { text, colour, t, ms }; }
  bump(t) { this.pop = t; }

  /** Shrink, reduce the colours, draw the body in blocks, scale up. Faces do not survive this, on purpose. */
  #picture(video, lm) {
    const l = this.low, w = l.canvas.width, h = l.canvas.height, k = Math.max(w / video.videoWidth, h / video.videoHeight), vw = video.videoWidth * k, vh = video.videoHeight * k, ox = (w - vw) / 2, oy = (h - vh) / 2;
    l.drawImage(video, ox, oy, vw, vh);
    const d = l.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = Math.round(p[i] / 36) * 36; p[i + 1] = Math.round(p[i + 1] / 36) * 36; p[i + 2] = Math.round(p[i + 2] / 36) * 36; } l.putImageData(d, 0, 0);
    if (lm) {
      const at = (i) => [ox + lm[i].x * vw, oy + lm[i].y * vh], see = (i) => (lm[i].visibility ?? 1) > 0.5;
      for (const [size, colour] of [[4, INK], [2, SUN]]) { l.fillStyle = colour; for (const [a, b] of BONES) if (see(a) && see(b)) line(l, ...at(a), ...at(b), size); }
      l.fillStyle = RED; for (const i of [13, 14, 15, 16]) if (see(i)) { const [a, b] = at(i); l.fillRect(Math.round(a) - 2, Math.round(b) - 2, 4, 4); }
    }
    this.x.imageSmoothingEnabled = false; this.x.drawImage(l.canvas, 0, 0, this.c.width, this.pic);
  }
  draw(video, lm, m, t, { talking, credit, outro }) {
    const { x, c, tall } = this, W = c.width, P = this.pic, B = c.height - P;
    if (outro) { const l = this.low, { width: w, height: h } = l.canvas; scene(l, w, h, h - 30, t); athlete(l, Math.round(w / 2 - 26), h - 24, idleBend(t)); x.imageSmoothingEnabled = false; x.drawImage(l.canvas, 0, 0, W, P); } else this.#picture(video, lm);
    x.fillStyle = INK; x.fillRect(0, P, W, B); x.textBaseline = 'alphabetic';
    const up = t - this.pop < 130 ? 20 : 0, cw = 210;
    box(x, 0, P - 30 - up, cw, 200 + up, m.won ? SUN : PAPER, 10);
    x.fillStyle = INK; x.textAlign = 'center'; x.font = `400 ${m.runs > 99 ? 120 : 160}px ${BIG}`; x.fillText(m.runs, cw / 2, P + 86); x.font = `400 31px ${BIG}`; x.fillText(m.runs === 1 ? 'push-up' : 'push-ups', cw / 2, P + 128);
    const l = cw + 28, w = W - l - 28, left = m.countdown(t), lead = m.over ? null : m.lead(t); x.textAlign = 'left';
    x.fillStyle = left !== null ? RED : SUN; x.font = `400 52px ${BIG}`;
    x.fillText(m.over ? 'That is the set' : left !== null ? `Next one in ${left}!` : m.won ? `Target of ${m.target} done!` : `${m.need} more to go`, l, P + 48, w);
    blocks(x, m, m.over || lead === null ? 0 : m.runs - lead, l, P + 78, w, 32);
    x.fillStyle = PAPER; x.font = `400 34px ${BIG}`; x.fillText(lead === null ? `Target ${m.target}` : !lead ? `Level with ${m.rival.name}` : `${Math.abs(lead)} ${lead > 0 ? 'ahead of' : 'behind'} ${m.rival.name}`, l, P + 148, w * 0.62);
    x.textAlign = 'right'; x.globalAlpha = 0.8; x.font = `400 30px ${BIG}`; x.fillText('aankhon.djyo.tech', W - 28, P + (tall ? 215 : 148)); x.globalAlpha = 1;
    if (this.caption && (talking || t - this.caption.t < 1800)) {
      x.textAlign = 'left'; x.font = `600 40px ${TEXT}`; const lines = wrap(x, this.caption.text, W - 110, 3), bw = Math.max(...lines.map((q) => x.measureText(q).width)) + 48, top = credit ? 44 : 20;
      box(x, 20, top, bw, lines.length * 48 + 26, this.caption.voice === 'A' ? PAPER : SUN); x.fillStyle = INK; lines.forEach((q, i) => x.fillText(q, 44, top + 50 + i * 48));
    }
    if (this.flash && t - this.flash.t < this.flash.ms) {
      const age = t - this.flash.t, size = (tall ? 78 : 112) + (age < 90 ? 30 : age < 170 ? 14 : 0); x.font = `400 ${Math.round(size * 1.2)}px ${BIG}`; x.textAlign = 'center';
      const bw = Math.min(W - 40, x.measureText(this.flash.text).width + 80), top = P * 0.4; box(x, (W - bw) / 2, top, bw, size + 50, this.flash.colour, 10); x.fillStyle = this.flash.colour === RED ? PAPER : INK; x.fillText(this.flash.text, W / 2, top + size * 0.86 + 12, bw - 50);
    }
    if (credit) { x.fillStyle = INK; x.font = `500 18px ${TEXT}`; x.textAlign = 'right'; x.fillRect(W - x.measureText(credit).width - 24, 0, W, 30); x.fillStyle = PAPER; x.fillText(credit, W - 12, 21); }
  }
}

/** Push-ups against time: you as solid steps, the other person as red dots. */
function steps(x, m, l, t, w, h) {
  const r = m.rival, T = Math.max(1, m.times.at(-1) || 0, r?.times.at(-1) || 0), R = Math.max(m.runs, r?.runs || 0, 1), q = (n) => Math.round(n / 10) * 10;
  const at = (times, i) => [q(l + times[i] / T * (w - 20)), q(t + h - (i + 1) / R * h)];
  x.fillStyle = SUN; m.times.forEach((_, i) => { const [a, b] = at(m.times, i), next = i + 1 < m.times.length ? at(m.times, i + 1)[0] : a + 20; x.fillRect(a, b, Math.max(20, next - a), t + h - b); });
  x.fillStyle = RED; if (r) r.times.forEach((_, i) => { const [a, b] = at(r.times, i); x.fillRect(a, b, 20, 20); });
}
export function scorecard(m, { name, streakDays, date }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), s = small(135, 169);
  scene(s, 135, 169, 81, 26000); athlete(s, 70, 80, m.over === 'hurt' ? 170 : 100); x.imageSmoothingEnabled = false; x.drawImage(s.canvas, 0, 0, 1080, 1352);
  const title = pixelText('आँखों देखा हाल', '700 17px Khand', INK); x.drawImage(title, 60, 50, title.width * 5, title.height * 5);
  x.fillStyle = INK; x.font = `400 412px ${BIG}`; x.fillText(m.runs, 60, 500); x.font = `400 80px ${BIG}`; x.fillText(m.runs === 1 ? 'push-up' : 'push-ups', 64, 580);
  box(x, 0, 670, 1080, 150, m.won ? SUN : PAPER, 12); x.fillStyle = INK; x.font = `400 95px ${BIG}`; x.fillText(m.over === 'hurt' ? 'Stopped early. Smart.' : m.won ? (m.beat ? `Beat ${m.beat}!` : `Target of ${m.target} done!`) : `${m.need} short of ${m.target}`, 60, 770, 960);
  x.fillStyle = INK; x.fillRect(0, 820, 1080, 530); if (m.runs) steps(x, m, 60, 880, 960, 250);
  x.fillStyle = PAPER; x.font = `400 45px ${BIG}`; x.fillText([name, `${m.seconds} seconds`, streakDays > 1 ? `${streakDays} days in a row` : m.bestRun > 2 ? `${m.bestRun} without a break` : ''].filter(Boolean).join('  /  '), 60, 1200, 960);
  if (m.rival) { x.fillStyle = RED; x.fillRect(60, 1228, 20, 20); x.fillStyle = PAPER; x.font = `400 38px ${BIG}`; x.fillText(`${m.rival.name}: ${m.rival.runs}`, 94, 1250, 900); }
  x.fillStyle = SUN; x.font = `400 38px ${BIG}`; x.fillText('aankhon.djyo.tech', 60, 1310); x.textAlign = 'right'; x.fillStyle = PAPER; x.fillText(`Voices by Sarvam AI  /  ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`, 1020, 1310); return c;
}
export { DARKSKY, GRASS, INK, PAPER, RED, SKY, SUN };
