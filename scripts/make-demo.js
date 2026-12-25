// Records the personal lines and the closing verdict for the demo set, one file per language, so visitors can hear
// what Sarvam 105B and Bulbul do for a real player without spending credits on every view.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadEnv } from '../lib/env.js';
import { Budget } from '../lib/budget.js';
import { Sarvam } from '../lib/sarvam.js';
import { LIVE_EVENTS, livePrompt, rightScript, tidy, truthful, verdictPrompt } from '../lib/script.js';
import { VOICES } from '../public/js/lines.js';
const SAID = { hi: 'कल शादी में चार plate बिरयानी खा ली थी, आज हिसाब बराबर करना है', en: 'I ate four plates of biryani at a wedding, so today I have to settle the score', ta: 'நேத்து கல்யாணத்துல நாலு plate பிரியாணி சாப்பிட்டேன், இன்னைக்கு கணக்கு தீர்க்கணும்', te: 'నిన్న పెళ్లిలో నాలుగు plates బిర్యానీ తిన్నాను, ఈరోజు లెక్క సరిచేయాలి', bn: 'কাল বিয়েবাড়িতে চার plate বিরিয়ানি খেয়েছি, আজ হিসেব মেটাতে হবে', mr: 'काल लग्नात चार plate बिर्याणी खाल्ली, आज हिशोब चुकता करायचा आहे' };
const env = loadEnv(), sarvam = new Sarvam(env.key, new Budget(fileURLToPath(new URL('../data/credits.json', import.meta.url)), env.cap));
const say = (lang, who, text) => { const v = VOICES[lang][who]; return sarvam.speak({ text, lang: v.code, speaker: v.speaker, pace: v.pace }); };
for (const lang of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VOICES)) {
  const f = { name: 'Raju', said: SAID[lang], target: 6, last: 5, streak: 3, runs: 6, seconds: 34, bestRun: 2, halves: 0, rival: null };
  const a = livePrompt(lang, f), b = verdictPrompt(lang, f), [lines, end] = await Promise.all([a, b].map(async (p) => {
    for (let i = 0; i < 6; i++) { const got = Object.fromEntries(Object.entries(await sarvam.write(p.system, p.user, p.schema)).map(([k, t]) => [k, tidy(t, 420)])); if (Object.values(got).every((t) => rightScript(lang, t)) && (!got.verdict || truthful(got.verdict, f)) && (!got.start || got.start.includes(f.name))) return got; }
    throw new Error(`${lang}: 105B gave nothing usable`);
  }));
  const out = { name: f.name, said: f.said, lines: [], verdict: { text: end.verdict, audio: (await say(lang, 'A', end.verdict)).toString('base64') } };
  for (const e of LIVE_EVENTS.filter((e) => ['start', 'story', 'need3', 'win'].includes(e.id))) out.lines.push({ id: e.id, voice: e.voice, text: lines[e.id], audio: (await say(lang, e.voice, lines[e.id])).toString('base64') });
  await writeFile(new URL(`../public/audio/demo-${lang}.json`, import.meta.url), JSON.stringify(out)); console.log(lang, out.lines.map((l) => `${l.id}: ${l.text}`).join(' | '), '| VERDICT:', out.verdict.text);
}
