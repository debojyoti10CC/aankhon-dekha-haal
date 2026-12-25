/**
 * Push-up counter. Reads MediaPipe pose landmarks, returns events.
 *
 * Two ideas keep it honest:
 *  - the elbow angle comes from 3D world landmarks, so turning slightly does not fake a bend;
 *  - it needs two thresholds (go below DOWN, then above UP), so jitter near one line cannot count twice.
 * It also needs the body to be roughly horizontal, so bending an arm while standing is not a push-up.
 */
export const DOWN = 105, UP = 145, TRY = 128;
const MIN_REP_MS = 450, SMOOTH_MS = 70, LOST_MS = 1200;
const SIDES = [{ sh: 11, el: 13, wr: 15, hip: 23, knee: 25 }, { sh: 12, el: 14, wr: 16, hip: 24, knee: 26 }];

export function angle(a, b, c) {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
  const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const len = Math.hypot(...u) * Math.hypot(...v);
  return len ? Math.acos(Math.min(1, Math.max(-1, dot / len))) * 180 / Math.PI : 180;
}

/** One frame of landmarks -> { elbow, flat, side } or null when the arm cannot be seen. */
export function readPose(image, world, aspect = 16 / 9) {
  if (!image || !world) return null;
  const vis = (i) => image[i].visibility ?? 1;
  const score = (s) => Math.min(vis(s.sh), vis(s.el), vis(s.wr)) + 0.2 * vis(s.hip);
  const side = score(SIDES[0]) >= score(SIDES[1]) ? SIDES[0] : SIDES[1];
  if (Math.min(vis(side.sh), vis(side.el), vis(side.wr)) < 0.45 || vis(side.hip) < 0.3) return null;
  const dx = Math.abs(image[side.sh].x - image[side.hip].x) * aspect, dy = Math.abs(image[side.sh].y - image[side.hip].y);
  return { elbow: angle(world[side.sh], world[side.el], world[side.wr]), flat: dx > dy * 1.15, side };
}

export class RepCounter {
  constructor() { this.reps = 0; this.phase = 'wait'; this.elbow = null; this.t = 0; this.lastRep = -1e9; this.low = 180; this.lastSeen = -1e9; }

  /** @returns {{type:'ready'|'down'|'rep'|'half', depth?:number}|null} */
  update(pose, t) {
    if (!pose || !pose.flat) {
      if (t - this.lastSeen > LOST_MS && this.phase !== 'wait') { this.phase = 'wait'; this.elbow = null; }
      return null;
    }
    const gap = t - this.t;
    this.elbow = this.elbow === null || gap > 500 ? pose.elbow : this.elbow + (pose.elbow - this.elbow) * (1 - Math.exp(-gap / SMOOTH_MS));
    this.t = t; this.lastSeen = t;
    const e = this.elbow;
    if (this.phase === 'wait') {
      if (e > UP) { this.phase = 'up'; this.low = 180; return { type: 'ready' }; }
      return null;
    }
    this.low = Math.min(this.low, e);
    if (this.phase === 'up') {
      if (e < DOWN) { this.phase = 'down'; return { type: 'down' }; }
      if (e > UP) {
        const tried = this.low < TRY;
        this.low = 180;
        if (tried) return { type: 'half' };
      }
      return null;
    }
    if (e > UP) {
      const depth = this.low;
      this.phase = 'up'; this.low = 180;
      if (t - this.lastRep < MIN_REP_MS) return null;
      this.lastRep = t; this.reps++;
      return { type: 'rep', depth };
    }
    return null;
  }
}
