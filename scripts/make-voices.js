// Records every stock line once with Bulbul v4 Flash. Safe to re-run: it only records what is missing or changed.
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../lib/env.js';
import { Budget, PRICE } from '../lib/budget.js';
import { Sarvam } from '../lib/sarvam.js';
import { VOICES, allStock } from '../public/js/lines.js';

const env = loadEnv();
if (!env.key) { console.error('No key yet. Paste your Sarvam key into the .env file first.'); process.exit(1); }
const dir = new URL('../public/audio/', import.meta.url);
await mkdir(dir, { recursive: true });
const packFile = new URL('pack.json', dir);
let pack = {};
try { pack = JSON.parse(await readFile(packFile, 'utf8')); } catch { /* first run */ }

const todo = [];
for (const line of allStock()) {
  const v = VOICES[line.lang][line.voice], sig = [v.speaker, v.pace, line.text].join('|');
  const there = await access(new URL(line.id + '.mp3', dir)).then(() => true, () => false);
  if (!there || pack[line.id] !== sig) todo.push({ ...line, v, sig });
}
const cost = todo.reduce((n, l) => n + [...l.text].length * PRICE.ttsPerChar, 0);
console.log(`${todo.length} lines to record, about ${cost.toFixed(2)} credits.`);
const budget = new Budget(fileURLToPath(new URL('../data/credits.json', import.meta.url)), env.cap);
const sarvam = new Sarvam(env.key, budget);
let failed = 0;
for (const l of todo) {
  try {
    await writeFile(new URL(l.id + '.mp3', dir), await sarvam.speak({ text: l.text, lang: l.v.code, speaker: l.v.speaker, pace: l.v.pace }));
    pack[l.id] = l.sig;
    await writeFile(packFile, JSON.stringify(pack, null, 1));
    console.log('recorded', l.id);
  } catch (e) { failed++; console.error('failed', l.id, e.message); if ([401, 402, 403].includes(e.status)) break; }
}
console.log(`Done. ${failed} failed. ${budget.spent.toFixed(2)} of ${env.cap} credits used in total.`);
process.exitCode = failed ? 1 : 0;
