/**
 * The set you are racing: your own last one, or a friend's from a link.
 * A rival is { name, runs, times }, where times are the seconds at which each run came.
 */
import { moveOf } from './moves.js';
const MAX = 200;
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\p{M} .'-]/gu, '').trim().slice(0, 24);

/** Runs the rival had made this many seconds into their set. */
export const runsAt = (rival, seconds) => { let n = 0; while (n < rival.times.length && rival.times[n] <= seconds) n++; return n; };

/** The whole challenge lives after the # in the link, so it is never sent to any server. */
export function toLink(base, { name, runs, times, move = 'pushups' }) {
  let last = 0;
  const gaps = times.slice(0, MAX).map((t) => { const now = Math.round(t * 10), g = Math.max(0, now - last); last = now; return g.toString(36); });
  return `${base}#${new URLSearchParams({ chase: runs, from: cleanName(name), pace: gaps.join('.'), ...(move !== 'pushups' && { move }) })}`;
}
export function fromLink(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, '')), runs = Number(q.get('chase'));
  if (!Number.isInteger(runs) || runs < 1 || runs >= MAX) return null;
  let sum = 0;
  const gaps = (q.get('pace') || '').split('.').map((g) => /^[0-9a-z]{1,4}$/.test(g) ? parseInt(g, 36) : NaN);
  const times = gaps.length === runs && gaps.every(Number.isFinite) ? gaps.map((g) => (sum += g) / 10) : [];
  return { name: cleanName(q.get('from')) || 'A friend', runs, times, move: moveOf(q.get('move')), friend: true };
}
