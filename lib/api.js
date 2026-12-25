import { VOICES } from '../public/js/lines.js';
import { moveOf } from '../public/js/moves.js';
import { cleanName } from '../public/js/rival.js';
import { OverBudget } from './budget.js';
import { LIVE_EVENTS, livePrompt, rightScript, tidy, truthful, verdictPrompt } from './script.js';

/** One API for both homes: the Node server on your computer and the Cloudflare Worker behind the public site. */
class Refuse extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const langOf = (l) => { if (!Object.hasOwn(VOICES, l)) throw new Refuse(400, 'Unknown language'); return l; };
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || 0));
const quote = (s) => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 240) : '';

async function read(request, limit) {
  if (Number(request.headers.get('content-length')) > limit) throw new Refuse(413, 'Too large');
  const buf = Buffer.from(await request.arrayBuffer());
  if (buf.length > limit) throw new Refuse(413, 'Too large');
  return buf;
}
async function readWav(request, seconds) {
  const wav = await read(request, 44 + 32000 * seconds);
  if (wav.length < 8000 || wav.toString('latin1', 0, 4) !== 'RIFF') throw new Refuse(400, 'Expected a short WAV');
  return wav;
}
const facts = (b) => ({
  move: moveOf(b.move),
  name: cleanName(b.name) || 'Champion', target: num(b.target, 1, 200), last: num(b.last, 0, 200), streak: num(b.streak, 0, 999), said: quote(b.said),
  runs: num(b.runs, 0, 200), seconds: num(b.seconds, 0, 7200), bestRun: num(b.bestRun, 0, 200), halves: num(b.halves, 0, 500),
  rival: b.rival ? { name: cleanName(b.rival.name) || 'A friend', runs: num(b.rival.runs, 1, 200) } : null,
});

const routes = {
  /** Interview: Saaras hears any Indian language, Prism checks whether this person should be exercising at all. */
  async interview(request, { sarvam }) {
    const said = quote(await sarvam.hear(await readWav(request, 12), 'unknown'));
    if (!said) return { said: '', hurt: 0 };
    return { said, hurt: (await sarvam.judge(said, 'before')).hurt };
  },
  /** Personal lines: written by 105B, voiced by Bulbul, ready before the first rep. */
  async match(request, { sarvam, voice }) {
    const b = JSON.parse(await read(request, 6000)), lang = langOf(b.lang), p = livePrompt(lang, facts(b));
    const script = await sarvam.write(p.system, p.user, p.schema);
    const lines = await Promise.all(LIVE_EVENTS.map(async ({ id, voice: who }) => {
      const text = tidy(script[id], 170);
      if (!text || !rightScript(lang, text)) return null; // the recorded line plays instead
      try { return { id, voice: who, text, audio: (await voice(lang, who, text)).toString('base64') }; }
      catch (e) { console.warn('live line failed:', e.message); return null; }
    }));
    return { lines: lines.filter(Boolean) };
  },
  async hear(request, { sarvam }, url) {
    const lang = langOf(url.searchParams.get('lang'));
    return { said: quote(await sarvam.hear(await readWav(request, 6), VOICES[lang].A.code)) };
  },
  async referee(request, { sarvam }) {
    const said = quote(JSON.parse(await read(request, 2000)).said);
    if (!said) throw new Refuse(400, 'Nothing said');
    return sarvam.judge(said, 'during');
  },
  async verdict(request, { sarvam, voice }) {
    const b = JSON.parse(await read(request, 6000)), lang = langOf(b.lang), f = facts(b), p = verdictPrompt(lang, f);
    let text = '';
    for (let i = 0; i < 3 && !text; i++) { text = tidy((await sarvam.write(p.system, p.user, p.schema)).verdict, 420); if (!rightScript(lang, text) || !truthful(text, f)) text = ''; }
    if (!text) throw new Error('No usable verdict');
    return { text, audio: (await voice(lang, 'A', text)).toString('base64') };
  },
};

/** @param env {sarvam, hasKey, status(), voice(lang, who, text), allow?(kind)} */
export async function handle(request, env) {
  const url = new URL(request.url), name = url.pathname.split('/api/')[1];
  try {
    if (request.method === 'GET' && name === 'status') return json(200, { live: env.hasKey, ...await env.status() });
    if (request.method !== 'POST' || !Object.hasOwn(routes, name)) return json(404, { error: 'Not found' });
    // Only our own page may spend credits, not another site open in the same browser.
    const origin = request.headers.get('origin');
    if (!URL.canParse(origin) || new URL(origin).host !== url.host) return json(403, { error: 'Wrong origin' });
    if (!env.hasKey) return json(503, { error: 'No Sarvam key set' });
    if (env.allow && !await env.allow(name)) return json(429, { error: 'Enough for today from this connection' });
    return json(200, await routes[name](request, env, url));
  } catch (e) {
    if (e instanceof Refuse) return json(e.status, { error: e.message });
    if (e instanceof OverBudget) return json(402, { error: e.message });
    if (e instanceof SyntaxError) return json(400, { error: 'Bad data' });
    console.error(name, e.message);
    return json(502, { error: 'Sarvam call failed' });
  }
}
