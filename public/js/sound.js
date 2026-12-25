import { LINES, linesFor } from './lines.js';

/** Bigger moments may cut into smaller ones, never the other way round. */
const RANK = { care: 9, win: 8, lose: 7, wrap: 7, notout: 6, need1: 5, need3: 5, halfway: 4, fifty: 4, start: 4, slow: 3, ahead: 3, behind: 3, story: 3, half: 2, extra: 1, rep: 1, seeNobody: 1, seeFar: 5, seeSide: 1, seeArms: 1 };
const CROWD = { bed: 0.5, clap: 0.5, cheer: 0.6, roar: 0.85, aww: 0.8 }; // real recordings, see sfx/CREDITS.md
let files; // raw bytes, fetched once and decoded per match

export class Sound {
  constructor(onLine) {
    this.onLine = onLine; this.ctx = new AudioContext(); const c = this.ctx;
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 5; this.out.attack.value = 0.004; this.out.release.value = 0.2;
    const master = c.createGain(); master.gain.value = 0.68; this.out.connect(master); this.tape = c.createMediaStreamDestination(); master.connect(c.destination); master.connect(this.tape); // keeps peaks below clipping
    const bus = (v) => { const g = c.createGain(); g.gain.value = v; g.connect(this.out); return g; };
    this.voice = bus(1.25); this.crowd = bus(1); this.chip = bus(0.5); this.bed = c.createGain(); this.bed.gain.value = 0; this.bed.connect(this.crowd);
    this.fx = new Map(); this.stock = new Map(); this.live = new Map(); this.recent = []; this.last = {}; this.now = null; this.next = null; this.level = 0.12;
    if ('speechSynthesis' in window) speechSynthesis.getVoices(); // browsers load the list on first ask
  }
  resume() { return this.ctx.resume(); }

  async load(lang, move = 'pushups') {
    this.lang = lang; const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r; };
    files ??= Promise.all(Object.keys(CROWD).map(async (n) => [n, await (await get(`sfx/${n}.mp3`)).arrayBuffer()])).catch((e) => { files = null; console.warn('Crowd missing:', e.message); return []; });
    const pack = await get('audio/pack.json').then((r) => r.json()).catch(() => ({}));
    this.lines = linesFor(lang, LINES[lang] ?? await get(`audio/lines-${lang}.json`).then((r) => r.json()), move);
    await Promise.all([
      files.then((all) => Promise.all(all.map(async ([n, b]) => this.fx.set(n, await this.ctx.decodeAudioData(b.slice(0)))))),
      ...Object.values(this.lines).flat().map((l) => l.id).filter((id) => pack[id]).map(async (id) => { try { this.stock.set(id, await this.ctx.decodeAudioData(await (await get(`audio/${id}.mp3`)).arrayBuffer())); } catch { /* caption only */ } }),
    ]);
    if (this.fx.has('bed')) { const s = this.ctx.createBufferSource(); s.buffer = this.fx.get('bed'); s.loop = true; s.connect(this.bed); s.start(); }
  }
  decode(b64) { return this.ctx.decodeAudioData(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer); }
  async addLive(lines) { for (const l of lines) { try { this.live.set(l.id, { voice: l.voice, text: l.text, buffer: await this.decode(l.audio) }); } catch { /* skip */ } } }
  get talking() { return !!this.now; }

  say(event) {
    const rank = RANK[event] ?? 1;
    if (this.now && !(rank >= 4 && rank > this.now.rank)) {
      if (rank >= 2 && (!this.next || rank >= this.next.rank)) this.next = { event, rank, until: performance.now() + (rank >= 4 ? 5000 : 1500) };
      return false;
    }
    this.hush(); this.#play(this.#pick(event), rank); return true;
  }
  /** Speak something that is not one of the match events, such as the closing verdict. */
  async tell(text, audio) { const buffer = await this.decode(audio); this.next = null; this.hush(); this.#play({ voice: 'A', text, buffer }, 10); }
  hush() { const n = this.now; this.now = null; if (n) { clearTimeout(n.timer); try { n.src?.stop(); } catch { /* ended */ } if (n.spoken) speechSynthesis.cancel(); } }
  stopAll() { this.next = null; this.hush(); this.level = 0; this.#duck(0, 0.4); }
  #duck(to, speed) { this.bed.gain.setTargetAtTime(to, this.ctx.currentTime, speed); }

  /** A browser voice that really speaks this language. Without one, captions alone beat garbled speech. */
  #standIn() {
    if (!('speechSynthesis' in window)) return null;
    const fits = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(this.lang));
    return fits.find((v) => /[-_]IN$/i.test(v.lang)) || fits[0] || null;
  }
  #pick(event) {
    const live = this.live.get(event); if (live) { this.live.delete(event); return live; }
    const list = this.lines[event]; let i;
    do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === this.last[event]);
    this.last[event] = i; return { ...list[i], buffer: this.stock.get(list[i].id) };
  }
  #play(line, rank) {
    const me = { rank }; this.now = me; this.recent = [line.text, ...this.recent].slice(0, 4); this.onLine(line); this.#duck(this.level * 0.45, 0.08);
    const done = () => {
      if (this.now !== me) return; clearTimeout(me.timer); this.now = null; this.#duck(this.level, 0.25);
      const n = this.next; this.next = null; if (n && performance.now() < n.until) this.#play(this.#pick(n.event), n.rank);
    };
    const v = !line.buffer && this.#standIn();
    if (line.buffer) { me.src = this.ctx.createBufferSource(); me.src.buffer = line.buffer; me.src.connect(this.voice); me.src.onended = done; me.src.start(); }
    else if (v) { const u = new SpeechSynthesisUtterance(line.text); u.voice = v; u.lang = v.lang; u.rate = 1.15; me.spoken = true; u.onend = u.onerror = done; speechSynthesis.speak(u); me.timer = setTimeout(done, 900 + line.text.length * 85); }
    else me.timer = setTimeout(done, 700 + line.text.length * 60);
  }

  /** closeness 0..1 lifts the whole room as the target gets near */
  setTension(x) { this.level = 0.12 + 0.4 * x; this.#duck(this.level * (this.now ? 0.45 : 1), 0.6); }
  crowdDoes(name, gain = 1) {
    const b = this.fx.get(name); if (!b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = CROWD[name] * gain; s.connect(g).connect(this.crowd); s.start();
  }
  /** The scoreboard's own voice: short square-wave notes, climbing as you get closer. */
  notes(list, step = 0.07, type = 'square') {
    list.forEach((f, i) => { const t = this.ctx.currentTime + i * step, o = this.ctx.createOscillator(), g = this.ctx.createGain(), end = t + (i === list.length - 1 ? step * 2.6 : step); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.004); g.gain.setValueAtTime(0.16, end - 0.03); g.gain.linearRampToValueAtTime(0, end); o.connect(g).connect(this.chip); o.start(t); o.stop(end + 0.01); });
  }
  count(progress) { const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], f = 330 * 2 ** (scale[Math.min(10, Math.floor(progress * 10))] / 12); this.notes([f, f * 1.5], 0.06); }
}
