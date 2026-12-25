/** Paints the TV picture: the player, a chalk skeleton and a hand-painted scoreboard. The clip records this canvas. */
export const INK = '#14262B', CHALK = '#F3EFE2', BALL = '#D3E84C', WALL = '#2C7E93', BRICK = '#B4472E';
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

export function wrap(ctx, text, width, maxLines) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > width && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines.slice(0, maxLines);
}
export function tally(ctx, n, x, y, h, gap, max) {
  for (let i = 0; i < Math.min(n, max); i++) {
    const g = Math.floor(i / 5), k = i % 5, gx = x + g * gap * 5.4;
    ctx.beginPath();
    if (k < 4) { const w = Math.sin(i * 12.9) * 2; ctx.moveTo(gx + k * gap + w, y); ctx.lineTo(gx + k * gap - w, y + h); }
    else { ctx.moveTo(gx - gap * 0.6, y + h * 0.78); ctx.lineTo(gx + gap * 3.6, y + h * 0.18); }
    ctx.stroke();
  }
}

export class Broadcast {
  constructor(canvas) { this.c = canvas; this.x = canvas.getContext('2d'); this.pop = 0; this.flash = null; this.caption = null; }
  fit(video) { // the board sits below the picture, so it never hides the player
    const tall = video.videoHeight > video.videoWidth, a = video.videoWidth / video.videoHeight, even = (n) => Math.round(n / 2) * 2;
    this.pic = even(tall ? Math.min(1280, 720 / a) : 720); this.c.width = tall ? 720 : even(Math.max(900, 720 * a)); this.c.height = this.pic + (tall ? 230 : 150);
  }
  stamp(text, colour, t, ms = 1500) { this.flash = { text, colour, t, ms }; }
  bump(t) { this.pop = t; }

  draw(video, lm, m, t, { talking, credit }) {
    const { x, c } = this, W = c.width, H = c.height, P = this.pic, s = 1, tall = P > W;
    const k = Math.max(W / video.videoWidth, P / video.videoHeight), vw = video.videoWidth * k, vh = video.videoHeight * k, ox = (W - vw) / 2, oy = (P - vh) / 2;
    x.drawImage(video, ox, oy, vw, vh);
    if (lm) {
      x.save(); x.lineCap = 'round'; x.strokeStyle = CHALK; x.lineWidth = 5 * s; x.globalAlpha = 0.85;
      for (const [a, b] of BONES) if ((lm[a].visibility ?? 1) > 0.5 && (lm[b].visibility ?? 1) > 0.5) { x.beginPath(); x.moveTo(ox + lm[a].x * vw, oy + lm[a].y * vh); x.lineTo(ox + lm[b].x * vw, oy + lm[b].y * vh); x.stroke(); }
      x.restore();
    }
    // the board
    const bh = H - P, by = P; x.fillStyle = INK; x.fillRect(0, by, W, bh);
    const boxW = 190 * s, pop = Math.max(0, 1 - (t - this.pop) / 260);
    x.fillStyle = m.won ? BALL : WALL; x.fillRect(0, by - 22 * s * (1 + pop * 0.6), boxW, bh + 22 * s * (1 + pop * 0.6));
    x.fillStyle = m.won ? INK : CHALK; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `700 ${(128 + pop * 26) * s}px Khand`; x.fillText(m.runs, boxW / 2, by + 98 * s);
    x.font = `600 ${24 * s}px Khand`; x.fillText(m.runs === 1 ? 'PUSH-UP' : 'PUSH-UPS', boxW / 2, by + 130 * s);
    x.textAlign = 'left'; const lx = boxW + 28 * s, rw = W - lx - 24 * s;
    x.fillStyle = BALL; x.font = `600 ${40 * s}px Khand`;
    const left = m.countdown(t); if (left !== null) x.fillStyle = CHALK;
    x.fillText(m.over ? 'Innings over' : left !== null ? `Next push-up in ${left}, or innings over` : m.won ? `Target of ${m.target} chased` : `Need ${m.need} more to win`, lx, by + 46 * s);
    x.strokeStyle = CHALK; x.lineWidth = 4 * s; x.lineCap = 'round'; const per = 11 * s, fits = Math.floor((rw - (tall ? 0 : 210 * s)) / (per * 5.4)) * 5; tally(x, m.runs, lx + 6 * s, by + 66 * s, 34 * s, per, fits);
    x.fillStyle = CHALK; x.globalAlpha = 0.75; x.font = `500 ${22 * s}px Khand`; const lead = m.over ? null : m.lead(t); x.fillText(`Target ${m.target}${lead ? `   ${Math.abs(lead)} ${lead > 0 ? 'ahead of' : 'behind'} ${m.rival.name}` : ''}`, lx, by + 132 * s);
    x.textAlign = 'right'; x.fillText('Aankhon Dekha Haal', W - 24 * s, by + (tall ? 200 : 132) * s); x.globalAlpha = 1;
    // caption
    if (this.caption && (talking || t - this.caption.t < 1800)) {
      x.font = `700 ${36 * s}px Kalam`; const lines = wrap(x, this.caption.text, W - 100 * s, 3), lh = 46 * s, h = lines.length * lh + 22 * s, w = Math.max(...lines.map((l) => x.measureText(l).width)) + 44 * s, cy = 44 * s, cx = 24 * s;
      x.fillStyle = this.caption.voice === 'A' ? CHALK : BALL; x.fillRect(cx, cy, w, h); x.fillStyle = INK; x.textAlign = 'left'; lines.forEach((l, i) => x.fillText(l, cx + 22 * s, cy + 42 * s + i * lh));
    }
    if (this.flash && t - this.flash.t < this.flash.ms) {
      const p = (t - this.flash.t) / this.flash.ms, big = 1 + 0.5 * Math.exp(-p * 14); x.save(); x.globalAlpha = Math.min(1, (1 - p) * 4); x.translate(W / 2, P * 0.5); x.scale(big, big); x.rotate(-0.045);
      x.font = `700 ${(tall ? 92 : 120) * s}px Khand`; x.textAlign = 'center'; const w = x.measureText(this.flash.text).width + 60 * s; x.fillStyle = this.flash.colour; x.fillRect(-w / 2, -98 * s, w, 130 * s); x.fillStyle = this.flash.colour === BRICK ? CHALK : INK; x.fillText(this.flash.text, 0, 4 * s); x.restore();
    }
    if (credit) { x.fillStyle = CHALK; x.textAlign = 'right'; x.font = `500 ${18 * s}px Khand`; x.shadowColor = INK; x.shadowBlur = 6; x.fillText(credit, W - 16 * s, 28 * s); x.shadowBlur = 0; }
  }
}

/** The worm: runs against time, you in ball yellow and the innings you chased as dashed chalk. */
function worm(x, m, left, top, w, h) {
  const r = m.rival, T = Math.max(1, m.times.at(-1) || 0, r?.times.at(-1) || 0), R = Math.max(m.runs, r?.runs || 0, 1);
  const px = (t) => left + t / T * w, py = (n) => top + h - n / R * h;
  const line = (times) => { x.beginPath(); x.moveTo(left, top + h); times.forEach((t, i) => { x.lineTo(px(t), py(i)); x.lineTo(px(t), py(i + 1)); }); x.stroke(); };
  x.lineJoin = 'round'; x.strokeStyle = CHALK; x.globalAlpha = 0.45; x.lineWidth = 4; x.beginPath(); x.moveTo(left, top + h); x.lineTo(left + w, top + h); x.stroke(); x.globalAlpha = 1;
  if (r) { x.lineWidth = 7; x.setLineDash([4, 16]); line(r.times); x.setLineDash([]); }
  x.strokeStyle = BALL; x.lineWidth = 12; line(m.times);
}

export function scorecard(m, { name, streakDays, date }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = WALL; x.fillRect(0, 0, 1080, 1350);
  x.lineCap = 'round';
  x.fillStyle = CHALK; x.font = '700 64px Khand'; x.fillText('आँखों देखा हाल', 80, 130);
  x.font = '400 40px Kalam'; x.fillText(date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), 80, 190);
  x.font = '700 440px Khand'; x.fillText(m.runs, 66, 560); const nw = x.measureText(m.runs).width; x.font = '600 72px Khand'; x.fillText(m.runs === 1 ? 'push-up' : 'push-ups', 100 + nw, 560);
  if (m.runs) worm(x, m, 86, 650, 900, 240);
  if (m.rival) { x.font = '400 34px Kalam'; x.fillText(`Dashed line: ${m.rival.name}, ${m.rival.runs}`, 86, 938, 900); }
  const line = m.over === 'hurt' ? 'Stopped early. Smart call.' : m.won ? (m.beat ? `Beat ${m.beat}!` : `Chased down ${m.target}!`) : `${m.need} short of ${m.target}`;
  x.fillStyle = m.won ? BALL : INK; x.fillRect(0, 960, 1080, 130); x.fillStyle = m.won ? INK : CHALK; x.font = '700 84px Khand'; x.fillText(line, 80, 1055, 920);
  x.fillStyle = CHALK; x.font = '400 42px Kalam'; x.fillText([name, `${m.seconds} seconds`, m.bestRun > 2 ? `${m.bestRun} without a break` : '', streakDays > 1 ? `${streakDays} days in a row` : ''].filter(Boolean).join('  ·  '), 80, 1170, 920);
  x.strokeStyle = CHALK; x.lineWidth = 8; tally(x, m.runs, 90, 1220, 70, 20, 40); return c;
}
