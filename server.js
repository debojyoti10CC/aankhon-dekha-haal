import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { handle } from './lib/api.js';
import { loadEnv } from './lib/env.js';
import { Budget } from './lib/budget.js';
import { Sarvam } from './lib/sarvam.js';
import { VOICES } from './public/js/lines.js';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const DATA = fileURLToPath(new URL('./data/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4' };

export function createApp({ sarvam, budget, hasKey, cache = join(DATA, 'voice-cache') }) {
  async function voice(lang, who, text) {
    const v = VOICES[lang][who], id = createHash('sha256').update(JSON.stringify([v, text])).digest('hex').slice(0, 24), file = join(cache, id + '.mp3');
    try { return await readFile(file); } catch { /* not cached */ }
    const mp3 = await sarvam.speak({ text, lang: v.code, speaker: v.speaker, pace: v.pace });
    await mkdir(cache, { recursive: true });
    await writeFile(file, mp3);
    return mp3;
  }
  const api = { sarvam, hasKey, voice, status: () => ({ spent: +budget.spent.toFixed(2), cap: budget.cap, by: budget.state.by }) };

  return createServer(async (req, res) => {
    const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname.startsWith('/api/')) {
        const post = req.method === 'POST';
        const out = await handle(new Request(url, { method: req.method, headers: req.headers, ...(post && { body: Readable.toWeb(req), duplex: 'half' }) }), api);
        res.writeHead(out.status, Object.fromEntries(out.headers));
        return res.end(Buffer.from(await out.arrayBuffer()));
      }
      const path = normalize(join(ROOT, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
      if (!path.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) return send(403, { error: 'Forbidden' });
      const data = await readFile(path);
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    } catch (e) {
      if (e.code === 'ENOENT' || e.code === 'EISDIR') return send(404, { error: 'Not found' });
      console.error(e.message); send(400, { error: 'Bad request' });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = loadEnv();
  const budget = new Budget(join(DATA, 'credits.json'), env.cap);
  const sarvam = new Sarvam(env.key, budget);
  createApp({ sarvam, budget, hasKey: !!env.key }).listen(env.port, '127.0.0.1', () => {
    console.log(`Haal: http://localhost:${env.port}`);
    console.log(env.key ? `Sarvam key found. ${budget.spent.toFixed(2)} of ${env.cap} credits used.` : 'No Sarvam key yet: paste it into .env and restart.');
  });
}
