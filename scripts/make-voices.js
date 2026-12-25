// Records every stock line once with Bulbul v4 Flash. Safe to re-run: it only records what is missing or changed.
// Hindi and English are hand-written. For the other languages, Sarvam 105B adapts the English lines first.
//   npm run voices                 all languages        npm run voices -- hi en        only these
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../lib/env.js';
import { Budget, PRICE } from '../lib/budget.js';
import { Sarvam } from '../lib/sarvam.js';
import { adaptPrompt, rightScript, tidy } from '../lib/script.js';
import { LINES, VOICES, stockOf } from '../public/js/lines.js';

const env = loadEnv();
if (!env.key) { console.error('No key yet. Paste your Sarvam key into the .env file first.'); process.exit(1); }
const dir = new URL('../public/audio/', import.meta.url), at = (f) => new URL(f, dir);
await mkdir(dir, { recursive: true });
const load = async (f, d) => { try { return JSON.parse(await readFile(at(f), 'utf8')); } catch { return d; } };
const pack = await load('pack.json', {}), langs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VOICES);
const budget = new Budget(fileURLToPath(new URL('../data/credits.json', import.meta.url)), env.cap), sarvam = new Sarvam(env.key, budget);

async function linesFor(lang) {
  if (LINES[lang]) return LINES[lang];
  const out = await load(`lines-${lang}.json`, {}), source = [...stockOf('en', LINES.en)].filter((l) => !out[l.event]); if (!source.length) return out;
  for (let i = 0; i < source.length; i += 14) {
    const part = source.slice(i, i + 14).map((l) => ({ ...l, id: `${l.event}_${l.id.split('-').pop()}` }));
    const p = adaptPrompt(lang, part), got = await sarvam.write(p.system, p.user, p.schema, 5000);
    for (const l of part) { const text = tidy(got[l.id], 160); if (!rightScript(lang, text)) throw new Error(`105B gave no usable ${l.id}: ${text}`); (out[l.event] ??= []).push([l.voice, text]); }
  }
  await writeFile(at(`lines-${lang}.json`), JSON.stringify(out, null, 1));
  return out;
}

let failed = 0;
for (const lang of langs) {
  if (!VOICES[lang]) { console.error('Unknown language', lang); failed++; continue; }
  let lines; try { lines = await linesFor(lang); } catch (e) { console.error('failed to write', lang, e.message); failed++; if (e.status === 401 || e.status === 403) break; continue; }
  const todo = [];
  for (const l of stockOf(lang, lines)) {
    const v = VOICES[lang][l.voice], sig = [v.speaker, v.pace, l.text].join('|');
    if (pack[l.id] !== sig || !await access(at(l.id + '.mp3')).then(() => true, () => false)) todo.push({ ...l, v, sig });
  }
  console.log(`${VOICES[lang].english}: ${todo.length} lines, about ${todo.reduce((n, l) => n + [...l.text].length * PRICE.ttsPerChar, 0).toFixed(2)} credits`);
  const work = async () => {
    for (let l; (l = todo.shift());) {
      try { await writeFile(at(l.id + '.mp3'), await sarvam.speak({ text: l.text, lang: l.v.code, speaker: l.v.speaker, pace: l.v.pace })); pack[l.id] = l.sig; }
      catch (e) {
        if (e.status === 429 && (l.tries = (l.tries || 0) + 1) < 5) { todo.push(l); await new Promise((r) => setTimeout(r, 15000)); continue; } // over the per-minute limit: wait, then try again
        failed++; console.error('failed', l.id, e.message); if ([401, 402, 403].includes(e.status)) todo.length = 0;
      }
    }
  };
  await Promise.all([work(), work(), work()]);
  await writeFile(at('pack.json'), JSON.stringify(pack, null, 1));
}
console.log(`Done. ${failed} failed. ${budget.spent.toFixed(2)} of ${env.cap} credits used in total.`);
process.exitCode = failed ? 1 : 0;
