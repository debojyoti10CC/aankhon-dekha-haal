// Calls each Sarvam product once and prints what came back. Costs well under 1 credit.
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../lib/env.js';
import { Budget } from '../lib/budget.js';
import { Sarvam } from '../lib/sarvam.js';
import { livePrompt } from '../lib/script.js';

const env = loadEnv();
if (!env.key) { console.error('No key yet. Paste your Sarvam key into the .env file first.'); process.exit(1); }
const budget = new Budget(fileURLToPath(new URL('../data/credits.json', import.meta.url)), env.cap);
const s = new Sarvam(env.key, budget);
const step = async (name, fn) => {
  const t = Date.now();
  try { const out = await fn(); console.log(`PASS ${name} (${Date.now() - t} ms):`, out); }
  catch (e) { console.log(`FAIL ${name}:`, e.message); process.exitCode = 1; }
};
await step('Bulbul v4 Flash', async () => `${(await s.speak({ text: 'शानदार!', lang: 'hi-IN', speaker: 'ratan_hi_sports' })).length} bytes`);
await step('Sarvam 105B', async () => { const p = livePrompt('hi', { name: 'Asha', target: 13, last: 12, streak: 3 }); return JSON.stringify(await s.write(p.system, p.user, p.schema)); });
for (const said of ['यार बहुत थक गया, कल करेंगे', 'मेरे कंधे में दर्द हो रहा है', 'bas, stop the match now'])
  await step(`Sarvam Prism "${said}"`, async () => JSON.stringify(await s.judge(said)));
await step('Saaras v4', async () => {
  // Speak a phrase as WAV, then see whether Saaras hears it.
  const r = await fetch('https://api.sarvam.ai/text-to-speech', { method: 'POST', headers: { 'api-subscription-key': env.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'बस, अब नहीं हो रहा', language_code: 'hi-IN', speaker: 'ratan_hi_social', model: 'bulbul:v4-flash', speech_sample_rate: 16000 }) });
  budget.reserve('Bulbul v4 Flash', 0.04);
  return s.hear(Buffer.from((await r.json()).audios.join(''), 'base64'), 'hi-IN');
});
console.log(`${budget.spent.toFixed(3)} of ${env.cap} credits used in total.`);
