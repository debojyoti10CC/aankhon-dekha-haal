/** Listens for speech in the browser, cuts it into short clips, and decides what the player meant. */
const HURT = /दर्द|चोट|चक्कर|मोच|(?<![a-z])(dard|chot|chakkar|pain|painful|hurts?|hurting|injur\w*|dizzy|ouch|cramps?)(?![a-z])/i;
const STOP = /बस करो|बस कर|रोको|रोक दो|(?<![a-z])(stop|bas karo|roko|declare|end the match|match over)(?![a-z])/i;
const ONLY_BAS = /^\s*(बस|bas)([\s,।.!]+(बस|bas))*[\s,।.!]*$/i;

export function quickCall(said) {
  if (HURT.test(said)) return 'hurt';
  if (STOP.test(said) || ONLY_BAS.test(said)) return 'stop';
  return null;
}
const words = (s) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
/** True when the mic mostly heard our own commentators through the speaker. */
export function isEcho(said, recentLines) {
  const w = words(said); if (!w.length) return true;
  return recentLines.some((line) => { const l = new Set(words(line)); return w.filter((x) => l.has(x)).length / w.length >= 0.6; });
}

export function toWav(samples, rate) {
  const step = rate / 16000, n = Math.floor(samples.length / step), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    let sum = 0, k = 0;
    for (let j = Math.floor(i * step); j < Math.min(samples.length, Math.floor((i + 1) * step)); j++) { sum += samples[j]; k++; }
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, k ? sum / k : 0)) * 32767, true);
  }
  return buf;
}

const WORKLET = `registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor(){super();this.b=new Float32Array(2048);this.n=0}
  process(i){const c=i[0][0];if(c)for(const x of c){this.b[this.n++]=x;if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})`;
const MAX_CLIPS = 25; // per match, so a noisy room cannot burn credits

export class Ears {
  constructor(ctx, { isTalking, onClip }) { this.ctx = ctx; this.isTalking = isTalking; this.onClip = onClip; this.floor = 0.008; this.clips = 0; this.pre = []; this.cur = null; this.quiet = 0; this.busy = false; }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (this.stopped) return this.stop();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    await this.ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
    if (this.stopped) return this.stop();
    this.src = this.ctx.createMediaStreamSource(this.stream); this.node = new AudioWorkletNode(this.ctx, 'tap', { numberOfOutputs: 0 });
    this.node.port.onmessage = (e) => this.#chunk(e.data); this.src.connect(this.node);
  }
  stop() { this.stopped = true; this.src?.disconnect(); this.node?.port.close(); this.stream?.getTracks().forEach((t) => t.stop()); }
  #chunk(b) {
    const ms = b.length / this.ctx.sampleRate * 1000, rms = Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length);
    const loud = rms > Math.max(0.015, this.floor * 3) * (this.isTalking() ? 1.7 : 1);
    if (!loud) this.floor += (rms - this.floor) * 0.03;
    if (!this.cur) {
      if (loud) { this.cur = [...this.pre, b]; this.quiet = 0; } else { this.pre.push(b); if (this.pre.length > 5) this.pre.shift(); }
      return;
    }
    this.cur.push(b); this.quiet = loud ? 0 : this.quiet + ms;
    const total = this.cur.length * ms;
    if (this.quiet < 450 && total < 4500) return;
    const cut = this.cur; this.cur = null; this.pre = [];
    if (total - this.quiet < 450 || this.busy || this.clips >= MAX_CLIPS) return;
    const all = new Float32Array(cut.length * b.length); cut.forEach((c, i) => all.set(c, i * b.length));
    this.clips++; this.busy = true;
    Promise.resolve(this.onClip(toWav(all, this.ctx.sampleRate))).catch(() => {}).finally(() => { this.busy = false; });
  }
}

/** Record one answer: stops by itself after a pause, at the limit, or when stop() is called. */
export async function recordAnswer({ limit = 9000, onLevel }) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), ctx = new AudioContext();
  const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })), parts = [];
  try { await ctx.audioWorklet.addModule(url); } catch (e) { stream.getTracks().forEach((t) => t.stop()); throw e; } finally { URL.revokeObjectURL(url); }
  const node = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 }), src = ctx.createMediaStreamSource(stream); src.connect(node);
  let finish, spoke = false, quiet = 0, total = 0; const ended = new Promise((r) => { finish = r; });
  node.port.onmessage = ({ data }) => {
    const ms = data.length / ctx.sampleRate * 1000, rms = Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length); parts.push(data); total += ms; onLevel?.(rms);
    if (rms > 0.02) { spoke = true; quiet = 0; } else quiet += ms;
    if (total > limit || (spoke && quiet > 1600 && total > 1500)) finish();
  };
  const wav = ended.then(async () => { node.port.onmessage = null; src.disconnect(); stream.getTracks().forEach((t) => t.stop()); const all = new Float32Array(parts.length * 2048); parts.forEach((p, i) => all.set(p, i * 2048)); const out = toWav(all, ctx.sampleRate); await ctx.close(); return out; });
  return { stop: () => finish(), wav };
}
