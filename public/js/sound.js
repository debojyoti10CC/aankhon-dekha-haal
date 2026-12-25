import { LINES, stockId } from './lines.js';

/** Bigger moments may cut into smaller ones, never the other way round. */
const RANK = { care: 9, win: 8, lose: 7, wrap: 7, notout: 6, need1: 5, need3: 5, halfway: 4, fifty: 4, start: 4, slow: 3, ahead: 3, behind: 3, story: 3, half: 2, extra: 1, rep: 1, seeNobody: 1, seeFar: 1, seeSide: 1, seeArms: 1 };

export class Sound {
  constructor(onLine) {
    this.onLine = onLine; this.ctx = new AudioContext(); this.out = this.ctx.createGain(); this.out.connect(this.ctx.destination);
    this.tape = this.ctx.createMediaStreamDestination(); this.out.connect(this.tape);
    this.voice = this.ctx.createGain(); this.voice.gain.value = 1.15; this.voice.connect(this.out);
    this.crowd = this.ctx.createGain(); this.crowd.gain.value = 0; this.crowd.connect(this.out);
    this.stock = new Map(); this.live = new Map(); this.recent = []; this.last = {}; this.now = null; this.next = null;
    this.#crowdBed();
    if ('speechSynthesis' in window) speechSynthesis.getVoices(); // browsers load the list on first ask
  }
  resume() { return this.ctx.resume(); }

  async loadStock(lang) {
    this.lang = lang;
    let pack = {}; try { const r = await fetch('audio/pack.json'); if (r.ok) pack = await r.json(); } catch { /* voices not recorded yet */ }
    await Promise.all(Object.keys(pack).filter((id) => id.startsWith(lang + '-') && !this.stock.has(id)).map(async (id) => {
      try { this.stock.set(id, await this.ctx.decodeAudioData(await (await fetch(`audio/${id}.mp3`)).arrayBuffer())); } catch { /* caption only */ }
    }));
    return this.stock.size;
  }
  async addLive(lines) {
    for (const l of lines) {
      const raw = Uint8Array.from(atob(l.audio), (c) => c.charCodeAt(0));
      try { this.live.set(l.id, { voice: l.voice, text: l.text, buffer: await this.ctx.decodeAudioData(raw.buffer) }); } catch { /* skip */ }
    }
  }
  get talking() { return !!this.now; }

  say(event) {
    const rank = RANK[event] ?? 1;
    if (this.now && !(rank >= 4 && rank > this.now.rank)) {
      if (rank >= 2 && (!this.next || rank >= this.next.rank)) this.next = { event, rank, until: performance.now() + (rank >= 4 ? 5000 : 1500) };
      return false;
    }
    this.hush(); this.#play(event, rank); return true;
  }
  hush() { const n = this.now; this.now = null; if (n) { clearTimeout(n.timer); try { n.src?.stop(); } catch { /* ended */ } if (n.spoken) speechSynthesis.cancel(); } }
  stopAll() { this.next = null; this.hush(); this.crowd.gain.cancelScheduledValues(this.ctx.currentTime); this.crowd.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); }

  /** A browser voice that really speaks this language. Without one, captions alone beat garbled speech. */
  #standIn() {
    if (!('speechSynthesis' in window)) return null;
    const fits = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(this.lang));
    return fits.find((v) => /[-_]IN$/i.test(v.lang)) || fits[0] || null;
  }
  #pick(event) {
    const live = this.live.get(event);
    if (live) { this.live.delete(event); return live; }
    const list = LINES[this.lang][event]; let i;
    do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === this.last[event]);
    this.last[event] = i;
    return { voice: list[i][0], text: list[i][1], buffer: this.stock.get(stockId(this.lang, event, i)) };
  }
  #play(event, rank) {
    const line = this.#pick(event), me = { rank }; this.now = me;
    this.recent = [line.text, ...this.recent].slice(0, 4); this.onLine(line);
    const t = this.ctx.currentTime; this.crowd.gain.setTargetAtTime(this.level * 0.55, t, 0.08);
    const done = () => {
      if (this.now !== me) return; clearTimeout(me.timer); this.now = null; this.crowd.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.25);
      const n = this.next; this.next = null; if (n && performance.now() < n.until) this.#play(n.event, n.rank);
    };
    if (line.buffer) {
      me.src = this.ctx.createBufferSource(); me.src.buffer = line.buffer; me.src.connect(this.voice); me.src.onended = done; me.src.start();
    } else if (this.#standIn()) { // until the real voices are recorded
      const u = new SpeechSynthesisUtterance(line.text), v = this.#standIn();
      u.voice = v; u.lang = v.lang; u.rate = 1.15;
      me.spoken = true; u.onend = u.onerror = done; speechSynthesis.speak(u); me.timer = setTimeout(done, 900 + line.text.length * 85);
    } else me.timer = setTimeout(done, 700 + line.text.length * 60);
  }

  /** The crowd is made in code: shaped noise that swells, plus scattered claps. */
  level = 0.05;
  #crowdBed() {
    const n = this.ctx.sampleRate * 4, b = this.ctx.createBuffer(2, n, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let p = 0; for (let i = 0; i < n; i++) { p = p * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = p * (1 + 0.35 * Math.sin(i / n * Math.PI * 2 * (3 + c))); } }
    const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 750; f.Q.value = 0.5;
    this.tone = f; s.connect(f).connect(this.crowd); s.start();
    const k = this.ctx.createBuffer(1, 1400, this.ctx.sampleRate), kd = k.getChannelData(0); for (let i = 0; i < 1400; i++) kd[i] = (Math.random() * 2 - 1) * Math.exp(-i / 170); this.clap = k;
  }
  /** tension 0..1 lifts the whole stadium as the target gets close */
  setTension(x) { this.level = 0.05 + 0.16 * x; this.crowd.gain.setTargetAtTime(this.level * (this.now ? 0.55 : 1), this.ctx.currentTime, 0.6); }
  roar(size = 0.4) {
    const t = this.ctx.currentTime, g = this.crowd.gain, up = this.level + 0.5 * size, len = 0.5 + size * 2.4;
    g.cancelScheduledValues(t); g.setTargetAtTime(up, t, 0.07); g.setTargetAtTime(this.level * (this.now ? 0.55 : 1), t + len * 0.5, len * 0.35);
    this.tone.frequency.cancelScheduledValues(t); this.tone.frequency.setTargetAtTime(750 + 700 * size, t, 0.1); this.tone.frequency.setTargetAtTime(750, t + len * 0.5, 0.5);
    for (let i = 0; i < size * 70; i++) {
      const s = this.ctx.createBufferSource(), v = this.ctx.createGain(), p = this.ctx.createStereoPanner(); s.buffer = this.clap; s.playbackRate.value = 0.7 + Math.random() * 0.6;
      v.gain.value = 0.04 + Math.random() * 0.09 * size; p.pan.value = Math.random() * 1.6 - 0.8; s.connect(v).connect(p).connect(this.out); s.start(t + 0.05 + Math.random() ** 1.5 * len);
    }
  }
}
