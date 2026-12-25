/**
 * Rep counter. Reads MediaPipe pose landmarks, returns events.
 *
 * Every exercise is turned into one angle that is high at rest and low in the middle of a rep. Two ideas keep it honest:
 *  - angles come from 3D world landmarks, so turning slightly does not fake a bend;
 *  - it needs two thresholds (go below down, then above up), so jitter near one line cannot count twice.
 * Each exercise also checks that the body is posed for it, so bending an arm while standing is not a push-up.
 */
const SMOOTH_MS = 70, LOST_MS = 1200;
const LEFT = { sh: 11, el: 13, wr: 15, hip: 23, knee: 25, foot: 27 }, RIGHT = { sh: 12, el: 14, wr: 16, hip: 24, knee: 26, foot: 28 }, SIDES = [LEFT, RIGHT];

export function angle(a, b, c) {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
  const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const len = Math.hypot(...u) * Math.hypot(...v);
  return len ? Math.acos(Math.min(1, Math.max(-1, dot / len))) * 180 / Math.PI : 180;
}
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** down: deep enough. up: back at rest. tried: went this low but no further, so it is a half. hold: how long to stand still before the set begins. */
export const RULES = {
  pushups: { down: 105, up: 145, tried: 128, gap: 450, hold: 0 },
  squats: { down: 115, up: 155, tried: 135, gap: 500, hold: 1000 },
  lunges: { down: 115, up: 150, tried: 132, gap: 1000, hold: 1000 },
  situps: { down: 125, up: 142, tried: 134, gap: 600, hold: 0 },
  jacks: { down: 60, up: 135, tried: 95, gap: 280, hold: 1000 },
};

/** One frame of landmarks -> { angle, posed } or null when the joints that matter cannot be seen. */
export function readPose(image, world, aspect = 16 / 9, move = 'pushups') {
  if (!image || !world) return null;
  const vis = (...ids) => Math.min(...ids.map((i) => image[i].visibility ?? 1)), best = (f) => f(LEFT) >= f(RIGHT) ? LEFT : RIGHT;
  const wide = (a, b) => Math.abs(image[a].x - image[b].x) * aspect, tall = (a, b) => image[b].y - image[a].y;
  const knee = (s) => angle(world[s.hip], world[s.knee], world[s.foot]);
  if (move === 'pushups') {
    const s = best((q) => vis(q.sh, q.el, q.wr) + 0.2 * vis(q.hip)); if (vis(s.sh, s.el, s.wr) < 0.45 || vis(s.hip) < 0.3) return null;
    return { angle: angle(world[s.sh], world[s.el], world[s.wr]), posed: wide(s.sh, s.hip) > Math.abs(tall(s.sh, s.hip)) * 1.15 };
  }
  if (move === 'situps') { // how far the back has come off the floor
    const s = best((q) => vis(q.sh, q.hip, q.knee)); if (vis(s.sh, s.hip, s.knee) < 0.45) return null;
    const a = world[s.sh], h = world[s.hip], rise = Math.atan2(h.y - a.y, Math.hypot(a.x - h.x, a.z - h.z)) * 180 / Math.PI, seen = vis(s.foot) >= 0.45;
    return { angle: 180 - Math.max(0, rise), posed: world[s.knee].y - h.y < 0.2 && (!seen || world[s.foot].y - h.y < 0.35) }; // knees and feet stay up near the hips, unlike standing
  }
  const s = best((q) => vis(q.sh, q.hip, q.knee, q.foot)); if (vis(s.sh, s.hip, s.knee, s.foot) < 0.45) return null;
  const upright = tall(s.sh, s.hip) > wide(s.sh, s.hip) * 0.7 && tall(s.sh, s.foot) > 0;
  if (move === 'jacks') { // both arms right up, and both feet out
    if (vis(11, 12, 13, 14, 23, 24, 27, 28) < 0.35) return null;
    const arms = SIDES.map((q) => angle(world[q.hip], world[q.sh], world[q.el])), raised = 180 - Math.min(...arms), apart = far(world[27], world[28]) > far(world[11], world[12]) * 1.25;
    return { angle: apart ? raised : Math.max(raised, 80), posed: upright };
  }
  const seen = SIDES.filter((q) => vis(q.hip, q.knee, q.foot) >= 0.4), knees = (seen.length ? seen : [s]).map(knee);
  if (move === 'squats') return { angle: Math.max((Math.min(...knees) + Math.max(...knees)) / 2, Math.max(...knees) - 25), posed: upright }; // the average, but one bent knee is not a squat
  const leg = far(world[s.hip], world[s.knee]) + far(world[s.knee], world[s.foot]), stride = far(world[27], world[28]) > leg * 0.45; // a lunge needs one foot well ahead of the other
  return { angle: Math.max(Math.min(...knees), stride ? 0 : RULES.lunges.tried + 2), posed: upright }; // so a squat or a lifted foot is never a lunge, nor half of one
}

/** The tracker guesses joints it cannot see. True when one that matters is really outside the picture. */
export function cutOff(lm, move) {
  const need = move === 'pushups' || move === 'situps' ? [11, 12, 23, 24] : [11, 12, 27, 28];
  return need.some((i) => lm[i].x < -0.02 || lm[i].x > 1.02 || lm[i].y < -0.02 || lm[i].y > 1.02);
}

export class RepCounter {
  constructor(move = 'pushups') { this.rule = RULES[move]; this.reps = 0; this.phase = 'wait'; this.angle = null; this.t = 0; this.lastRep = -1e9; this.low = 180; this.lastSeen = -1e9; this.still = null; this.rested = this.moved = false; }

  /** @returns {{type:'ready'|'down'|'rep'|'half', depth?:number}|null} */
  update(pose, t) {
    const { down, up, tried, gap: least, hold } = this.rule;
    if (!pose || !pose.posed) {
      this.still = null; if (t - this.lastSeen > LOST_MS && this.phase !== 'wait') { this.phase = 'wait'; this.angle = null; this.rested = this.moved = false; }
      return null;
    }
    const gap = t - this.t;
    this.angle = this.angle === null || gap > 500 ? pose.angle : this.angle + (pose.angle - this.angle) * (1 - Math.exp(-gap / SMOOTH_MS));
    this.t = t; this.lastSeen = t;
    const a = this.angle;
    if (this.phase === 'wait') {
      if (a <= up) { this.moved ||= this.rested && a < down; this.still = null; return null; }
      this.still ??= t; this.rested = true; if (t - this.still < hold && !this.moved) return null; // no pause first? then the opening rep is the warm-up
      this.phase = 'up'; this.low = 180; return { type: 'ready' };
    }
    this.low = Math.min(this.low, a);
    if (this.phase === 'up') {
      if (a < down) { this.phase = 'down'; return { type: 'down' }; }
      if (a > up) {
        const half = this.low < tried;
        this.low = 180;
        if (half) return { type: 'half' };
      }
      return null;
    }
    if (a > up) {
      const depth = this.low;
      this.phase = 'up'; this.low = 180;
      if (t - this.lastRep < least) return null;
      this.lastRep = t; this.reps++;
      return { type: 'rep', depth };
    }
    return null;
  }
}
