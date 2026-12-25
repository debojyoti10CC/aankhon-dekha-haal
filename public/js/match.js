/** The rules of the match. One push-up is one run; you chase your own last score. Pure logic, no browser. */
export const SLOW_MS = 5000, ALL_OUT_MS = 15000, FIRST_REP_MS = 40000;
const MILESTONES = [10, 20, 30, 40, 50, 75, 100];

export class Match {
  constructor(target) { this.target = target; this.runs = 0; this.halves = 0; this.started = null; this.lastRep = null; this.over = null; this.slowCalled = false; this.gaps = []; this.bestRun = 0; this.run = 0; }
  get need() { return Math.max(0, this.target - this.runs); }
  get won() { return this.runs >= this.target; }

  ready(t) { if (this.started !== null) return []; this.started = t; this.lastRep = t; return ['start']; }

  /** @returns events, most important first */
  rep(t) {
    if (this.over) return [];
    const ev = [];
    if (this.runs > 0) { const g = t - this.lastRep; this.gaps.push(g); this.run = g < SLOW_MS ? this.run + 1 : 1; } else this.run = 1;
    this.bestRun = Math.max(this.bestRun, this.run);
    this.runs++; this.lastRep = t; this.slowCalled = false;
    if (this.runs === this.target) ev.push('win');
    else if (this.need === 1) ev.push('need1');
    else if (this.need === 3) ev.push('need3');
    else if (this.runs === Math.ceil(this.target / 2) && this.target >= 8) ev.push('halfway');
    if (MILESTONES.includes(this.runs) && this.runs !== this.target) ev.push('fifty');
    if (this.runs === 3) ev.push('story');
    ev.push(this.won && this.runs > this.target ? 'extra' : 'rep');
    return ev;
  }
  half() { if (this.over) return []; this.halves++; return ['half']; }

  tick(t) {
    if (this.over || this.lastRep === null) return [];
    const idle = t - this.lastRep;
    if (idle > (this.runs ? ALL_OUT_MS : FIRST_REP_MS)) return this.end('allout', t);
    if (idle > SLOW_MS && !this.slowCalled && this.runs > 0) { this.slowCalled = true; return ['slow']; }
    return [];
  }
  /** reason: allout | declared | hurt */
  end(reason, t) {
    if (this.over) return [];
    this.over = reason; this.ended = t;
    if (reason === 'hurt') return ['care'];
    return this.won ? ['wrap'] : ['lose'];
  }
  /** seconds from the first position to the last rep */
  get seconds() { return this.started === null ? 0 : Math.max(0, Math.round((this.lastRep - this.started) / 1000)); }
}

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** history: [{day:'2026-12-25', runs, target}] oldest first, one entry per day (the best of that day). */
export function addResult(history, result, date) {
  const day = dayKey(date), rest = history.filter((h) => h.day !== day), old = history.find((h) => h.day === day);
  return [...rest, old && old.runs >= result.runs ? old : { day, ...result }].slice(-60);
}
export function streak(history, date) {
  const days = new Set(history.filter((h) => h.runs > 0).map((h) => h.day)), d = new Date(date);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/** Chase the last day you played; beat it by one. */
export function nextTarget(history, date) {
  const past = history.filter((h) => h.day !== dayKey(date) && h.runs > 0);
  const last = past.at(-1) || history.at(-1);
  return last && last.runs > 0 ? last.runs + 1 : 10;
}
