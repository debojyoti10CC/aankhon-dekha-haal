/**
 * The athlete doing squats, lunges, sit-ups and jumping jacks.
 *
 * Timing and key poses follow body tracking of real people doing each exercise: where the hips and feet are, how the arms trail.
 * Feet are placed first and the knees worked out from them, so nothing slides. Units: standing is about 60 tall, the floor is y = 0.
 */
export const INK = '#2A0A20', SKIN = '#A5603A', SHADE = '#7F4528', SUN = '#FFB81C', FOLD = '#D9920A', PINK = '#D4145A', DEEP = '#97093E', WHITE = '#FFFFFF';
const RAD = Math.PI / 180, BONE = 12.2;
export const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const go = (p, deg, r) => [p[0] + Math.sin(deg * RAD) * r, p[1] - Math.cos(deg * RAD) * r]; // 0 is up, 90 is right
/** A limb: two circles and everything between them. */
export function limb(x, p, q, r1, r2, colour) { const a = Math.atan2(q[1] - p[1], q[0] - p[0]); x.fillStyle = colour; x.beginPath(); x.arc(...p, r1, a + Math.PI / 2, a - Math.PI / 2); x.arc(...q, r2, a - Math.PI / 2, a + Math.PI / 2); x.fill(); }
/** The knee between hip and ankle. side 1 bends it to the left. */
function knee(h, f, side) { const dx = f[0] - h[0], dy = f[1] - h[1], d = Math.hypot(dx, dy) || 1, o = Math.sqrt(Math.max(0, BONE * BONE - d * d / 4)) * side; return [(h[0] + f[0]) / 2 - dy / d * o, (h[1] + f[1]) / 2 + dx / d * o]; }

/* One cycle each: [when, pose]. Side views: hip, low and high back (degrees), near foot, far foot (x, y, heel lift), near arm, far arm (upper, fore). */
const SIDE = {
  squats: { ms: 2700, keys: [
    [0, [34.6, -26.1, 0, 2, 32.5, -2, 0, 36, -2, 0, 188, 200, 186, 198]],
    [0.12, [36.5, -24.6, -9, -6, 32.5, -2, 0, 36, -2, 0, 212, 226, 208, 222]], // hips go back first
    [0.4, [42, -12.2, -34, -30, 32.5, -2, 0, 36, -2, 0, 262, 272, 258, 268]],
    [0.49, [42.2, -11.4, -36, -29, 32.5, -2, 0, 36, -2, 0, 266, 275, 262, 271]],
    [0.62, [39, -18.5, -25, -18, 32.5, -2, 0, 36, -2, 0, 236, 250, 232, 246]],
    [0.75, [34.6, -26.2, 2, 5, 32.5, -2, 0, 36, -2, 0, 184, 192, 182, 190]], // stands up a touch too tall
    [0.86, [34.6, -26.1, 0, 2, 32.5, -2, 0, 36, -2, 0, 188, 200, 186, 198]]] },
  lunges: { ms: 3000, keys: [
    [0, [42, -26.1, 0, 2, 40.5, -2, 0, 43, -2, 0, 190, 215, 180, 210]],
    [0.11, [41.6, -26.2, 0, 1, 33.5, -9, 8, 43, -2, 0, 168, 225, 208, 262]],
    [0.22, [36, -24, -3, -1, 22.5, -3.4, -14, 43.6, -2.4, 12, 150, 225, 222, 285]],
    [0.29, [33.6, -21, -3, 0, 21, -2, 0, 44.4, -3.2, 34, 146, 226, 226, 292]],
    [0.43, [32.6, -13.9, -2, 1, 21, -2, 0, 45, -4.8, 58, 146, 232, 228, 298]],
    [0.52, [32.6, -13.5, -2, 1, 21, -2, 0, 45, -4.8, 60, 147, 232, 227, 297]],
    [0.65, [34, -21.5, -5, -2, 21, -2, 2, 44.4, -3.2, 34, 156, 226, 216, 282]],
    [0.75, [38.5, -24.8, -2, 1, 28, -6, 14, 43.4, -2.2, 8, 172, 222, 200, 256]],
    [0.86, [42, -26.2, 1, 3, 40.5, -2, 0, 43, -2, 0, 190, 212, 180, 206]]] },
  situps: { ms: 2800, keys: [
    [0, [42, -4.2, 84, 80, 25.5, -2, 0, 28, -2, 0]],
    [0.1, [42, -4.2, 80, 64, 25.5, -2, 0, 28, -2, 0]], // the head and shoulders peel off first
    [0.24, [42, -4, 56, 34, 25.5, -2, 0, 28, -2, 0]],
    [0.4, [42, -4.2, 14, -8, 25.5, -2, 0, 28, -2, 0]],
    [0.49, [42, -4.2, 9, -14, 25.5, -2, 0, 28, -2, 0]],
    [0.64, [42, -4, 42, 30, 25.5, -2, 0, 28, -2, 0]],
    [0.8, [42, -4.2, 74, 68, 25.5, -2, 0, 28, -2, 0]],
    [0.88, [42, -4.2, 84, 80, 25.5, -2, 0, 28, -2, 0]]] },
};
/* Jumping jack: hip height, feet apart, hop, upper arm, forearm (degrees from up). Two small hops a cycle, with soft knees on each landing. */
const JACK = { ms: 1120, keys: [
  [0, [-25.2, 2.6, 0, 166, 170]], [0.1, [-26.3, 2.8, 0.4, 156, 142]], [0.22, [-26, 5.5, 3.6, 126, 84]], [0.34, [-25.2, 9, 2.6, 84, 34]],
  [0.45, [-24, 11, 0, 44, -12]], [0.52, [-23, 11.2, 0, 32, -26]], [0.6, [-24.2, 10.8, 0.4, 44, -8]],
  [0.71, [-25.4, 7.6, 3.6, 92, 48]], [0.82, [-26, 4.4, 2.6, 134, 108]], [0.92, [-26.1, 2.7, 0, 160, 156]]] };

/** A smooth path through the key poses that joins up with itself. */
function at(keys, u) {
  const n = keys.length; let i = n - 1; while (i > 0 && keys[i][0] > u) i--;
  const k = (j) => { const w = Math.floor(j / n); return [keys[j - w * n][0] + w, keys[j - w * n][1]]; }, [a, b, c, d] = [k(i - 1), k(i), k(i + 1), k(i + 2)], s = c[0] - b[0], t = (u - b[0]) / s;
  return b[1].map((v, j) => { const lo = Math.min(v, c[1][j]), hi = Math.max(v, c[1][j]), slack = (hi - lo) * 0.06, m1 = (c[1][j] - a[1][j]) / (c[0] - a[0]) * s, m2 = (d[1][j] - v) / (d[0] - b[0]) * s, q = t * t, w = q * t;
    return Math.min(hi + slack, Math.max(lo - slack, (2 * w - 3 * q + 1) * v + (w - 2 * q + t) * m1 + (3 * q - 2 * w) * c[1][j] + (w - q) * m2)); });
}
export const cycleMs = (move) => move === 'jacks' ? JACK.ms : SIDE[move].ms;
/** How far off the floor the feet are, for the shadow. */
export const hopAt = (move, u) => move === 'jacks' ? at(JACK.keys, u)[2] : 0;

const outlined = (b, list) => { for (const o of [1, 0]) for (const [p, q, r1, r2, colour] of list) limb(b, p, q, r1 + o, r2 + o, o ? INK : colour); };
/** Two loose ends of the headband, trailing the way the head came from. */
const tails = (b, p, deg, sway) => outlined(b, [[p, go(p, deg + sway, 5), 0.9, 0.7, PINK], [p, go(p, deg + 32 + sway * 0.6, 4), 0.9, 0.6, PINK]]);

function shoe(b, f, lift) { const c = Math.cos(lift * RAD), s = Math.sin(lift * RAD), r = (x, y) => [f[0] + x * c + y * s, f[1] - x * s + y * c]; outlined(b, [[r(1.1, 0.3), r(-3.6, 0.9), 1.7, 1.15, WHITE]]); }
function sideLeg(b, hip, foot, lift, skin, shorts) {
  foot = [foot[0], Math.min(foot[1], -1.4 - 3.6 * Math.max(0, Math.sin(lift * RAD)) - 0.9 * Math.cos(lift * RAD))]; // a tipped foot stands on its toes, not through the floor
  const k = knee(hip, foot, 1), calf = mix(k, foot, 0.32);
  shoe(b, foot, lift); outlined(b, [[k, [calf[0] + 0.5, calf[1]], 2.5, 2.7, skin], [[calf[0] + 0.5, calf[1]], [foot[0], foot[1] - 0.6], 2.7, 1.5, skin], [hip, k, 4, 2.6, skin]]);
  limb(b, hip, mix(hip, k, 0.58), 4, 3.7, shorts); return k;
}
function arm(b, s, e, w, skin, sleeve) { outlined(b, [[e, w, 1.8, 1.3, skin], [w, mix(e, w, 1.16), 1.5, 1.4, skin], [s, e, 2.4, 1.8, skin]]); limb(b, s, mix(s, e, 0.45), 2.7, 2.4, sleeve); }
function sideHead(b, c, turn, effort) {
  b.fillStyle = INK; b.beginPath(); b.arc(...c, 5.3, 0, 7); b.fill(); b.save(); b.translate(...c); b.rotate(turn * RAD);
  b.fillStyle = INK; b.fillRect(-5.8, -0.2, 2, 2.6); b.fillStyle = SKIN; b.fillRect(-4.9, 0.3, 1.6, 1.3); // nose
  b.beginPath(); b.arc(0, 0, 4.3, 0, 7); b.clip(); b.fillRect(-5, -5, 10, 10); b.fillStyle = INK; b.fillRect(-5, -5, 10, 3.2); b.fillRect(1.9, -5, 5, 7.4); b.fillStyle = PINK; b.fillRect(-5, -2.2, 10, 1.6);
  b.fillStyle = INK; b.fillRect(-3, 0, 1.1, effort ? 0.8 : 1.5); b.fillStyle = effort ? WHITE : INK; b.fillRect(-3.6, 2.5, effort ? 1.9 : 1.6, effort ? 1 : 0.7); b.fillStyle = SHADE; b.fillRect(0.6, 0.4, 1.3, 1.6); b.restore();
}
function side(b, move, u) {
  const [hx, hy, low, high, nx, ny, nl, fx, fy, fl, nu, nf, fu, ff] = at(SIDE[move].keys, u), H = [hx, hy], M = go(H, low, 7.5), S = go(M, high, 8.5), far = [hx + 1.4, hy], lie = move === 'situps';
  const speed = at(SIDE[move].keys, u)[1] - at(SIDE[move].keys, (u + 0.95) % 1)[1], tuck = lie ? high - 6 * Math.sin(u * Math.PI) : high * 0.35, C = go(S, lie ? tuck : high * 0.7 - 5, 8.2), effort = u > 0.3 && u < 0.68;
  const hands = lie ? (dx) => { const s = [S[0] + dx, S[1] + 0.5], e = go(s, high - 148, 7.4); return [s, e, go(e, high - 38, 6)]; } : null;
  const reach = (dx, up, fore) => { const s = [S[0] + dx, S[1] + 1], e = go(s, up, 8.2); return [s, e, go(e, fore, 7.4)]; };
  arm(b, ...(lie ? hands(1.4) : reach(1.6, fu, ff)), SHADE, FOLD); sideLeg(b, far, [fx, fy], fl, SHADE, DEEP);
  tails(b, go(C, tuck + 80, 4.2), lie ? 100 + tuck * 0.4 : 128, Math.max(-40, Math.min(40, speed * 9)));
  outlined(b, [[go(S, high, 1), C, 2, 2, SKIN], [H, M, 3.7, 3.6, SUN], [M, S, 3.6, 4.2, SUN]]);
  const back = (p, deg, r) => go(p, deg + 90, r); limb(b, back(M, low, 2), back(S, high, 2.4), 1.4, 1.7, FOLD); limb(b, H, H, 3.7, 3.7, PINK);
  sideLeg(b, H, [nx, ny], nl, SKIN, PINK); limb(b, H, go(H, low, 1.4), 3.6, 3.6, PINK);
  sideHead(b, C, tuck, effort); arm(b, ...(lie ? hands(0) : reach(0, nu, nf)), SKIN, SUN);
}
function jack(b, u) {
  const X = 36, [hy, apart, hop, up, fore] = at(JACK.keys, u), fall = at(JACK.keys, (u + 0.93) % 1), rise = (fall[0] - fall[2]) - (hy - hop), Y = hy - hop, top = Y - 14.6, C = [X, top - 7.4], open = up < 60;
  for (const d of [-1, 1]) tails(b, [X + 3.6, C[1] - 1.2], d < 0 ? 118 : 96, Math.max(-45, Math.min(45, rise * 14)));
  outlined(b, [[[X, C[1] + 3], [X, top], 2.1, 2.3, SKIN]]);
  outlined(b, [-1, 1].map((d) => [[X + 3.1 * d, top + 1.4], [X + 1.5 * d, Y - 3], 3.3, 3.2, SUN])); limb(b, [X + 4.3, top + 3], [X + 2.9, Y - 4], 1.4, 1.5, FOLD);
  for (const d of [-1, 1]) {
    const hip = [X + 2.5 * d, Y], foot = [X + apart * d, -2.2 - hop], k = knee(hip, foot, -d), calf = mix(k, foot, 0.3);
    outlined(b, [[[foot[0] - 0.3 * d, foot[1] + 0.4], [foot[0] + 1.5 * d, foot[1] + 0.7], 1.8, 1.5, WHITE]]);
    outlined(b, [[k, calf, 2.2, 2.4, SKIN], [calf, [foot[0], foot[1] - 0.8], 2.4, 1.4, SKIN], [hip, k, 3.2, 2.3, SKIN]]); limb(b, hip, mix(hip, k, 0.62), 3.2, 3, PINK);
  }
  limb(b, [X - 2, Y - 0.6], [X + 2, Y - 0.6], 3.2, 3.2, PINK); b.fillStyle = INK; b.fillRect(X - 0.4, Y + 1.6, 0.8, 3);
  // head: ears, hair, headband, and a face that enjoys this
  b.fillStyle = INK; b.beginPath(); b.arc(...C, 5.4, 0, 7); b.fill(); for (const d of [-1, 1]) limb(b, [C[0] + 4.5 * d, C[1] + 0.8], [C[0] + 4.5 * d, C[1] + 0.8], 1.9, 1.9, INK); for (const d of [-1, 1]) limb(b, [C[0] + 4.4 * d, C[1] + 0.8], [C[0] + 4.4 * d, C[1] + 0.8], 1, 1, SHADE);
  b.save(); b.translate(...C); b.beginPath(); b.arc(0, 0, 4.4, 0, 7); b.clip(); b.fillStyle = SKIN; b.fillRect(-5, -5, 10, 10); b.fillStyle = INK; b.fillRect(-5, -5, 10, 3.1); b.fillStyle = PINK; b.fillRect(-5, -2.2, 10, 1.6);
  b.fillStyle = INK; for (const e of [-2.4, 1.4]) b.fillRect(e, 0, 1.1, 1.5); if (open) { b.fillRect(-1.6, 2, 3.2, 1.8); b.fillStyle = WHITE; b.fillRect(-1.1, 2, 2.2, 0.7); } else { b.fillRect(-1.1, 2.6, 2.2, 0.7); b.fillRect(-1.7, 2, 0.7, 0.7); b.fillRect(1, 2, 0.7, 0.7); } b.restore();
  for (const d of [-1, 1]) { const s = [X + 4.9 * d, top + 0.6], e = go(s, up * d, 8); arm(b, s, e, go(e, fore * d, 7.4), SKIN, d > 0 ? FOLD : SUN); }
}
/** u runs from 0 to 1 over one rep; 0 is standing (or lying) at rest and 0.5 is the middle. */
export function figure(b, move, u) { u = ((u % 1) + 1) % 1; if (move === 'jacks') jack(b, u); else side(b, move, u); }
