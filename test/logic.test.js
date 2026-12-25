import test from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { RepCounter } from '../public/js/counter.js';
import { Match, addResult, nextTarget, streak, ALL_OUT_MS, SLOW_MS } from '../public/js/match.js';
import { LINES, allStock } from '../public/js/lines.js';
import { Budget, OverBudget } from '../lib/budget.js';
import { Sarvam } from '../lib/sarvam.js';
import { createApp } from '../server.js';

/** feed a list of [angle, holdMs] at 30 fps with noise */
function run(counter, path, { flat = true, noise = 4 } = {}) {
  const out = []; let t = counter.t || 0, e = path[0][0], seed = 1;
  const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647 - 0.5) * 2 * noise;
  for (const [to, ms] of path) {
    const n = Math.round(ms / 33), from = e;
    for (let i = 1; i <= n; i++) { t += 33; e = from + (to - from) * i / n; const ev = counter.update({ elbow: e + rnd(), flat }, t); if (ev) out.push(ev.type); }
  }
  return out;
}
const rep = [[80, 500], [80, 200], [168, 500], [168, 200]];

test('counts clean push-ups exactly', () => { const c = new RepCounter(); run(c, [[168, 500], ...Array(12).fill(rep).flat()]); assert.equal(c.reps, 12); });
test('holding a plank or hovering near a threshold adds nothing', () => { const c = new RepCounter(); run(c, [[168, 500], [145, 300], [145, 4000], [168, 500]], { noise: 12 }); assert.equal(c.reps, 0); });
test('a shallow dip is a half, not a rep', () => { const c = new RepCounter(); const ev = run(c, [[168, 500], [118, 400], [168, 400], [168, 200]]); assert.equal(c.reps, 0); assert.equal(ev.filter((x) => x === 'half').length, 1); });
test('bending arms while standing is ignored', () => { const c = new RepCounter(); run(c, [[168, 500], ...rep, ...rep], { flat: false }); assert.equal(c.reps, 0); });
test('starting at the bottom does not count as a rep', () => { const c = new RepCounter(); run(c, [[80, 500], [168, 500], [168, 300]]); assert.equal(c.reps, 0); });

test('a chase calls the right moments in order', () => {
  const m = new Match(10); let t = 0; assert.deepEqual(m.ready(t), ['start']);
  const first = Array.from({ length: 11 }, () => m.rep(t += 1500)[0]);
  assert.deepEqual(first, ['rep', 'rep', 'story', 'rep', 'halfway', 'rep', 'need3', 'rep', 'need1', 'win', 'extra']);
});
test('slowing down is called once, then all out', () => {
  const m = new Match(10); m.ready(0); m.rep(1000);
  assert.deepEqual(m.tick(1000 + SLOW_MS + 1), ['slow']); assert.deepEqual(m.tick(1000 + SLOW_MS + 500), []);
  assert.deepEqual(m.tick(1000 + ALL_OUT_MS + 1), ['lose']); assert.deepEqual(m.rep(99999), []); assert.equal(m.runs, 1);
});
test('pain always ends kindly, even when winning', () => { const m = new Match(1); m.ready(0); m.rep(900); assert.deepEqual(m.end('hurt', 1000), ['care']); });

test('targets and streaks follow the calendar', () => {
  const d = (n) => new Date(2026, 11, n, 9);
  let h = addResult([], { runs: 12, target: 10 }, d(30)); assert.equal(nextTarget(h, new Date(2026, 11, 31)), 13);
  h = addResult(h, { runs: 5, target: 13 }, new Date(2026, 11, 31)); h = addResult(h, { runs: 14, target: 13 }, new Date(2026, 11, 31)); h = addResult(h, { runs: 2, target: 13 }, new Date(2026, 11, 31));
  assert.equal(h.at(-1).runs, 14); assert.equal(streak(h, new Date(2027, 0, 1)), 2); assert.equal(streak(h, new Date(2027, 0, 3)), 0);
  assert.equal(nextTarget([], d(1)), 10);
});

test('both languages have every event, and no line contains a word that ends the match', () => {
  assert.deepEqual(Object.keys(LINES.hi), Object.keys(LINES.en));
  for (const l of allStock()) assert.ok(l.text.length < 120, l.id);
});

const ledger = () => join(mkdtempSync(join(tmpdir(), 'adh-')), 'credits.json');
test('the credit cap cannot be crossed, survives a restart, and a damaged ledger is not treated as zero', () => {
  const f = ledger(); const b = new Budget(f, 1); b.reserve('x', 0.7);
  assert.throws(() => b.reserve('x', 0.4), OverBudget); assert.equal(new Budget(f, 1).spent, 0.7);
  writeFileSync(f, '{oops'); assert.throws(() => new Budget(f, 1));
});
test('no request leaves once the cap is reached, and rejected calls are refunded', async () => {
  let calls = 0; const b = new Budget(ledger(), 0.03);
  const s = new Sarvam('k', b, async () => { calls++; return { ok: false, status: 400, text: async () => 'no' }; });
  await assert.rejects(s.speak({ text: 'x'.repeat(10), lang: 'en-IN', speaker: 'a' })); assert.equal(b.spent, 0);
  await assert.rejects(s.speak({ text: 'x'.repeat(20), lang: 'en-IN', speaker: 'a' }), OverBudget); assert.equal(calls, 1);
});
test('server: blocks other sites and path tricks, and works without a key', async () => {
  const b = new Budget(ledger(), 400), app = createApp({ sarvam: null, budget: b, hasKey: true }).listen(0, '127.0.0.1');
  await new Promise((r) => app.once('listening', r)); const u = `http://127.0.0.1:${app.address().port}`;
  try {
    assert.equal((await fetch(u + '/api/status')).status, 200);
    assert.equal((await fetch(u + '/api/match', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' })).status, 403);
    assert.equal((await fetch(u + '/..%2f.env')).status, 403);
    assert.equal((await fetch(u + '/js/lines.js')).status, 200);
  } finally { app.close(); }
});

import { isEcho, quickCall, toWav } from '../public/js/ears.js';
test('pain and stop words are caught at once; excuses go to the umpire', () => {
  for (const s of ['कंधे में दर्द हो रहा है', 'mujhe chot lagi', 'my wrist hurts', 'I feel dizzy']) assert.equal(quickCall(s), 'hurt', s);
  for (const s of ['बस।', 'बस करो यार', 'stop please', 'bas bas']) assert.equal(quickCall(s), 'stop', s);
  for (const s of ['बहुत थक गया यार', 'kal pakka karunga', 'chota sa break', 'painting']) assert.equal(quickCall(s), null, s);
});
test('our own commentators can never end the match through the mic', () => {
  for (const l of allStock()) { assert.equal(quickCall(l.text), null, l.id); assert.equal(isEcho(l.text, [l.text]), true); }
  assert.equal(isEcho('यार मैं थक गया', ['शानदार! एक और रन!']), false);
});
test('mic audio becomes a valid 16 kHz wav', () => { const w = Buffer.from(toWav(new Float32Array(48000).fill(0.5), 48000)); assert.equal(w.length, 44 + 32000); assert.equal(w.readUInt32LE(24), 16000); assert.equal(w.readInt16LE(100), 16383); });

test('a whole match over HTTP with a stand-in for Sarvam: script, voices, hearing, umpire, spend', async () => {
  const seen = [];
  const fake = async (url, o) => {
    const path = new URL(url).pathname; seen.push(path); assert.equal(o.headers['api-subscription-key'], 'k');
    const j = typeof o.body === 'string' ? JSON.parse(o.body) : null;
    const reply = {
      '/v1/chat/completions': () => ({ choices: [{ message: { content: JSON.stringify(Object.fromEntries(j.response_format.json_schema.schema.required.map((id) => [id, 'line ' + id]))) } }], usage: { prompt_tokens: 400, completion_tokens: 200 } }),
      '/text-to-speech': () => ({ audios: [Buffer.from('mp3:' + j.text).toString('base64')] }),
      '/speech-to-text': () => { assert.equal(o.body.get('model'), 'saaras:v4'); return { transcript: ' यार थक गया ' }; },
      '/v2/systemone': () => ({ answers: { hurt: { noul: 0.02 }, kind: { choice: 'excuse', confidence: 0.8, probabilities: { excuse: 0.9 } } }, usage: { input_tokens: 150 } }),
    }[path]();
    return { ok: true, json: async () => reply };
  };
  const budget = new Budget(ledger(), 400), app = createApp({ sarvam: new Sarvam('k', budget, fake), budget, hasKey: true, cache: mkdtempSync(join(tmpdir(), 'adh-')) }).listen(0, '127.0.0.1');
  await new Promise((r) => app.once('listening', r)); const u = `http://127.0.0.1:${app.address().port}`, headers = { origin: u };
  const post = (p, body) => fetch(u + p, { method: 'POST', headers, body });
  try {
    const m = await (await post('/api/match', JSON.stringify({ lang: 'en', name: 'Test-' + Date.now(), target: 10, last: 9, streak: 2 }))).json();
    assert.equal(m.lines.length, 7); assert.match(Buffer.from(m.lines[0].audio, 'base64').toString(), /^mp3:line /);
    const wav = Buffer.from(toWav(new Float32Array(32000), 16000));
    assert.deepEqual(await (await post('/api/hear?lang=hi', wav)).json(), { said: 'यार थक गया' });
    assert.equal((await post('/api/hear?lang=xx', wav)).status, 400); assert.equal((await post('/api/hear?lang=hi', Buffer.alloc(300000))).status, 413);
    assert.deepEqual(await (await post('/api/umpire', JSON.stringify({ said: 'यार थक गया' }))).json(), { hurt: 0.02, kind: 'excuse', confidence: 0.9 });
    assert.ok(budget.spent > 0 && budget.spent < 0.5, String(budget.spent));
  } finally { app.close(); }
});

test('two programs sharing one ledger cannot forget each other\'s spending', () => {
  const f = ledger(), a = new Budget(f, 1), b = new Budget(f, 1);
  a.reserve('x', 0.6); assert.throws(() => b.reserve('x', 0.6), OverBudget); b.reserve('x', 0.3); assert.throws(() => a.reserve('x', 0.2), OverBudget);
});
test('a resting player sees a countdown before being all out', () => {
  const m = new Match(9); m.ready(0); assert.equal(m.countdown(30000), null); m.rep(1000);
  assert.equal(m.countdown(5000), null); assert.equal(m.countdown(1000 + ALL_OUT_MS - 4500), 5); assert.equal(m.countdown(1000 + ALL_OUT_MS - 200), 1);
});

import { fromLink, runsAt, toLink } from '../public/js/rival.js';
test('a challenge link carries the whole innings and survives rubbish', () => {
  const times = [1.2, 2.9, 5, 60.4], link = toLink('https://x.test/play/', { name: 'आशा <b>', runs: 4, times });
  assert.deepEqual(fromLink(new URL(link).hash), { name: 'आशा b', runs: 4, times, friend: true }); assert.equal(new URL(link).search, '');
  for (const h of ['', '#', '#chase=0', '#chase=9999', '#chase=x', '#chase=1.5']) assert.equal(fromLink(h), null, h);
  assert.deepEqual(fromLink('#chase=3&pace=zz').times, []); assert.equal(fromLink('#chase=3').name, 'A friend');
  assert.equal(runsAt({ times }, 0), 0); assert.equal(runsAt({ times }, 5), 3);
});
test('the race is called when it turns, and never after the target is reached', () => {
  const m = new Match(6, { name: 'x', runs: 5, times: [4, 5, 6, 7, 8] }); m.ready(0);
  assert.equal(m.lead(4500), -1); assert.deepEqual(m.tick(5100), ['behind']); assert.deepEqual(m.tick(6500), []);
  let t = 8000; const ev = []; for (let i = 0; i < 7; i++) ev.push(...m.rep(t += 1500)); assert.ok(!ev.includes('ahead')); assert.ok(ev.includes('win'));
  const n = new Match(20, { name: 'x', runs: 19, times: Array.from({ length: 19 }, (_, i) => 10 + i * 5) }); n.ready(0); n.rep(1000); assert.deepEqual(n.rep(2000), ['ahead', 'rep']); assert.deepEqual(n.times, [1, 2]);
  assert.equal(new Match(5).lead(100), null);
});
