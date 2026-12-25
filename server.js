import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './lib/env.js';
import { Budget, OverBudget } from './lib/budget.js';
import { Sarvam } from './lib/sarvam.js';
import { LIVE_EVENTS, livePrompt } from './lib/script.js';
import { VOICES } from './public/js/lines.js';
import { cleanName } from './public/js/rival.js';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const DATA = fileURLToPath(new URL('./data/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4' };

async function body(req, limit) {
  const parts = []; let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw Object.assign(new Error('Too large'), { http: 413 });
    parts.push(c);
  }
  return Buffer.concat(parts);
}
const bad = (msg) => Object.assign(new Error(msg), { http: 400 });
const langOf = (l) => { if (!VOICES[l]) throw bad('Unknown language'); return l; };

export function createApp({ sarvam, budget, hasKey, cache = join(DATA, 'voice-cache') }) {
  const routes = {
    'GET /api/status': async () => ({ live: hasKey, spent: +budget.spent.toFixed(2), cap: budget.cap, by: budget.state.by }),

    // Personal lines for this match: written by 105B, voiced by Bulbul, ready before the first rep.
    'POST /api/match': async (req) => {
      const { lang, name, target, last, streak, rival } = JSON.parse(await body(req, 4000));
      const l = langOf(lang);
      const facts = {
        name: cleanName(name) || 'Player',
        rival: rival ? { name: cleanName(rival.name) || 'A friend', runs: Math.min(200, Math.max(1, rival.runs | 0)) } : null,
        target: Math.min(200, Math.max(1, target | 0)), last: Math.max(0, last | 0), streak: Math.max(0, streak | 0),
      };
      const { system, user, schema } = livePrompt(l, facts);
      const script = await sarvam.write(system, user, schema);
      const lines = await Promise.all(LIVE_EVENTS.map(async ({ id, voice }) => {
        const text = String(script[id] || '').trim().slice(0, 170);
        if (!text) return null;
        try { return { id, voice, text, audio: (await voiceLine(l, voice, text)).toString('base64') }; }
        catch (e) { console.warn('live line failed:', e.message); return null; }
      }));
      return { lines: lines.filter(Boolean) };
    },

    'POST /api/hear': async (req, url) => {
      const l = langOf(url.searchParams.get('lang'));
      const wav = await body(req, 44 + 32000 * 6);
      if (wav.length < 8000 || wav.toString('latin1', 0, 4) !== 'RIFF') throw bad('Expected a short WAV');
      const said = await sarvam.hear(wav, l === 'hi' ? 'hi-IN' : 'en-IN');
      return { said };
    },
    'POST /api/umpire': async (req) => {
      const { said } = JSON.parse(await body(req, 2000));
      if (typeof said !== 'string' || !said.trim()) throw bad('Nothing said');
      return sarvam.judge(said.slice(0, 300));
    },
  };

  async function voiceLine(lang, voice, text) {
    const v = VOICES[lang][voice];
    const id = createHash('sha256').update(JSON.stringify([v, text])).digest('hex').slice(0, 24);
    const file = join(cache, id + '.mp3');
    try { return await readFile(file); } catch { /* not cached */ }
    const mp3 = await sarvam.speak({ text, lang: v.code, speaker: v.speaker, pace: v.pace });
    await mkdir(cache, { recursive: true });
    await writeFile(file, mp3);
    return mp3;
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
    try {
      if (url.pathname.startsWith('/api/')) {
        const route = routes[`${req.method} ${url.pathname}`];
        if (!route) return send(404, { error: 'Not found' });
        if (req.method === 'POST') {
          // Only our own page may spend credits, not another site open in the same browser.
          const origin = req.headers.origin;
          if (!URL.canParse(origin) || new URL(origin).host !== req.headers.host) return send(403, { error: 'Wrong origin' });
          if (!hasKey) return send(503, { error: 'No Sarvam key set' });
        }
        return send(200, await route(req, url));
      }
      const path = normalize(join(ROOT, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
      if (!path.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) return send(403, { error: 'Forbidden' });
      const data = await readFile(path);
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    } catch (e) {
      if (e.code === 'ENOENT' || e.code === 'EISDIR') return send(404, { error: 'Not found' });
      if (e instanceof OverBudget) return send(402, { error: e.message });
      if (e instanceof SyntaxError) return send(400, { error: 'Bad data' });
      if (!e.http) console.error(e.message);
      send(e.http || 502, { error: e.http ? e.message : 'Sarvam call failed' });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = loadEnv();
  const budget = new Budget(join(DATA, 'credits.json'), env.cap);
  const sarvam = new Sarvam(env.key, budget);
  createApp({ sarvam, budget, hasKey: !!env.key }).listen(env.port, '127.0.0.1', () => {
    console.log(`Aankhon Dekha Haal: http://localhost:${env.port}`);
    console.log(env.key ? `Sarvam key found. ${budget.spent.toFixed(2)} of ${env.cap} credits used.` : 'No Sarvam key yet: paste it into .env and restart.');
  });
}
