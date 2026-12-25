import { FilesetResolver, PoseLandmarker } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs';
import { RepCounter, readPose } from './counter.js';
import { Match, addResult, lastInnings, nextTarget, streak } from './match.js';
import { fromLink, toLink } from './rival.js';
import { Sound } from './sound.js';
import { Ears, isEcho, quickCall } from './ears.js';
import { Broadcast, scorecard, BALL, BRICK, CHALK } from './broadcast.js';

const $ = (id) => document.getElementById(id);
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task';
const DEMO = { url: 'demo.mp4', target: 6, credit: 'Video: Taco Fleur, CC BY-SA 4.0 (trimmed)', rival: { name: 'last time', runs: 5, times: [4, 11, 14, 17, 20] } };
const HOME = 'https://aankhon.djyo.tech/play/';

const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('adh:' + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('adh:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const DEBUG = new URLSearchParams(location.search).has('debug');
let friend = fromLink(location.hash), live = false, poseReady = null, game = null, sound = null, result = null;

/* ---------- home ---------- */
function home() {
  const h = store.get('history', []), now = new Date();
  $('target').value = friend ? friend.runs + 1 : nextTarget(h, now); $('name').value = store.get('name', '');
  document.querySelector(`[name=lang][value=${store.get('lang', 'hi')}]`).checked = true;
  const s = streak(h, now), last = h.at(-1);
  $('friend').hidden = !friend; if (friend) $('friendtext').textContent = `${friend.name} made ${friend.runs}. Your turn to bat.`;
  $('why').textContent = friend ? `One more than ${friend.name} wins it.` : last ? `Your last score was ${lastInnings(h, now).runs}. Beat it by one.` : 'First match: ten to win. After today, you chase your own score.';
  $('streak').textContent = s > 1 ? `${s} days in a row` : '';
  $('wall').replaceChildren(...h.slice(-6).map((r) => {
    const li = document.createElement('li'), d = document.createElement('span'), n = document.createElement('b'); li.innerHTML = tallySvg(r.runs);
    d.textContent = new Date(r.day + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); n.textContent = r.runs; li.prepend(d); li.append(n); return li;
  }));
  $('empty').hidden = h.length > 0; show('home');
}
function tallySvg(n) {
  const max = Math.min(n, 30); let p = '';
  for (let i = 0; i < max; i++) { const g = Math.floor(i / 5) * 46, k = i % 5; p += k < 4 ? `M${g + 6 + k * 9} 5l${(i * 7) % 3 - 1} 26` : `M${g + 1} 25L${g + 39} 11`; }
  return `<svg viewBox="0 0 280 36" aria-hidden="true"><path d="${p}"/></svg>`;
}
const show = (id) => { for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== id; window.scrollTo(0, 0); };
const note = (msg) => { $('note').textContent = msg; $('note').hidden = !msg; };

async function loadPose() {
  const files = await FilesetResolver.forVisionTasks(WASM);
  for (const delegate of ['GPU', 'CPU']) {
    try { return await PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 }); }
    catch (e) { if (delegate === 'CPU') throw e; }
  }
}
const api = async (path, body, type = 'application/json') => {
  const r = await fetch('api/' + path, { method: 'POST', headers: { 'Content-Type': type }, body: type === 'application/json' ? JSON.stringify(body) : body });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status); return r.json();
};

/** Keep a phone from dimming while nobody can touch it. */
async function stayAwake(g) {
  try { const lock = await navigator.wakeLock?.request('screen'); if (g.alive) g.awake = lock; else lock?.release(); } catch { /* not supported or low battery */ }
}

/* ---------- the match ---------- */
async function start(demo) {
  const lang = document.querySelector('[name=lang]:checked').value, name = $('name').value.trim(), history = store.get('history', []);
  const target = demo ? DEMO.target : Math.min(200, Math.max(1, Math.round(+$('target').value) || 10));
  const prev = lastInnings(history, new Date()), mine = prev?.times && { name: 'last time', runs: prev.runs, times: prev.times };
  store.set('lang', lang); if (!demo) store.set('name', name);
  note(''); game?.stop(); show('stage'); $('help').hidden = false; $('status').textContent = 'Warming up the cameras';
  sound?.ctx.close(); sound = new Sound((line) => { if (game) game.tv.caption = { ...line, t: performance.now() }; $('spoken').textContent = line.text; });
  sound.resume();
  const g = game = { demo, name, lang, match: new Match(target, demo ? DEMO.rival : friend || mine), counter: new RepCounter(), tv: new Broadcast($('screen')), overruled: 0, slips: 0, alive: true, stop: () => stopGame(g) };
  if (!demo && friend && target > friend.runs) g.match.beat = friend.name;
  const video = g.video = $('video');
  try {
    const stock = sound.loadStock(lang);
    const opened = demo ? openDemo(video) : openCamera(video, g);
    if (live && !demo) api('match', { lang, name, target, last: prev?.runs || 0, streak: streak(history, new Date()), rival: friend && { name: friend.name, runs: friend.runs } }).then((r) => g.alive && sound.addLive(r.lines)).catch((e) => console.warn('Live lines unavailable:', e.message));
    poseReady ??= loadPose().catch((e) => { poseReady = null; throw e; });
    const [pose] = await Promise.all([poseReady, opened, stock, document.fonts.load('700 40px Khand'), document.fonts.load('700 40px Kalam', 'Aआ')]);
    if (!g.alive) return;
    g.tv.fit(video); record(g);
    g.stampMs = performance.now(); pose.detectForVideo(video, g.stampMs); // the first call is slow, so spend it before play begins
    if (demo) await video.play();
    if (live && !demo && $('mic').checked) {
      g.ears = new Ears(sound.ctx, { isTalking: () => sound.talking, onClip: (wav) => heard(g, wav) });
      g.ears.start().catch(() => { $('status').textContent = 'Microphone is off. The match still works.'; });
    }
    stayAwake(g); sound.setTension(0.1); requestAnimationFrame((t) => loop(g, pose, t));
  } catch (e) {
    if (!g.alive) return;
    g.stop(); home();
    note(e.name === 'NotAllowedError' ? 'Camera access is blocked. Allow the camera for this page, then start again.' : e.name === 'NotFoundError' ? 'No camera found. Connect one, or watch the demo match.' : 'The match could not start. Check your internet connection and try again.');
    console.error(e);
  }
}
async function openCamera(video, g) {
  const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false });
  if (!g.alive) return s.getTracks().forEach((t) => t.stop());
  g.camera = s; s.getVideoTracks()[0].onended = () => lost(g, 'The camera was disconnected.');
  video.removeAttribute('src'); video.srcObject = s; await video.play();
}
async function openDemo(video) {
  video.srcObject = null; video.muted = true; video.src = DEMO.url;
  await new Promise((ok, no) => { video.oncanplay = ok; video.onerror = () => no(new Error('Demo video did not load')); video.load(); });
}
function record(g) {
  if (!window.MediaRecorder || !g.tv.c.captureStream) return;
  const type = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)); if (!type) return;
  const s = new MediaStream([...g.tv.c.captureStream(30).getVideoTracks(), ...sound.tape.stream.getAudioTracks()]);
  const chunks = g.chunks = []; // each recorder keeps its own pieces
  g.type = type.split(';')[0]; g.rec = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 2.5e6 }); g.rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
}
/** In a long innings, start the clip again near the finish: small enough to send, and it is the part worth watching. */
function keepTheFinish(g, t) {
  if (g.rec?.state !== 'recording' || g.finishClip || t - g.recAt < 40000) return;
  g.finishClip = true; g.rec.stop(); record(g); g.rec.start(1000); g.recAt = t;
}
/** Something broke. Save the score if there is one, otherwise go back and say why. */
function lost(g, why) {
  if (!g.alive || g.match.over) return;
  if (g.match.runs > 0) return finish(g, 'declared');
  g.stop(); home(); note(why);
}
function stopGame(g) {
  g.alive = false; g.ears?.stop(); g.camera?.getTracks().forEach((t) => t.stop()); g.video.pause(); g.video.oncanplay = g.video.onerror = null;
  if (g.rec?.state === 'recording') g.rec.stop(); g.awake?.release(); sound?.stopAll();
}

const SETUP = {
  seeNobody: 'Step into the picture', seeFar: 'Move back so your arms and hips are in view',
  seeSide: 'Get into push-up position, side-on to the camera', seeArms: 'Straighten your arms to begin',
};
/** The player is two metres away, so setup help is spoken too: once it has been true for a while, and not on repeat. */
function guide(g, step, t) {
  $('status').textContent = SETUP[step];
  if (step !== g.step) { g.step = step; g.stepAt = t; }
  if (t - g.stepAt > 2500 && t - (g.guidedAt ?? -1e9) > (step === g.guided ? 12000 : 4000) && !sound.talking) { g.guidedAt = t; g.guided = step; sound.say(step); }
}

function loop(g, pose, t) {
  if (!g.alive) return;
  try { frame(g, pose, t); g.slips = 0; }
  catch (e) { console.error(e); if (++g.slips > 30) { poseReady = null; return lost(g, 'Body tracking stopped working. Start again, or restart the browser if it keeps happening.'); } }
  if (g.alive) requestAnimationFrame((n) => loop(g, pose, n));
}
function frame(g, pose, t) {
  const v = g.video, m = g.match;
  if (v.readyState >= 2 && v.currentTime !== g.at) {
    g.at = v.currentTime;
    g.stampMs = Math.max(t, g.stampMs + 1); const r = pose.detectForVideo(v, g.stampMs);
    g.lm = r.landmarks[0]; const p = readPose(g.lm, r.worldLandmarks[0], v.videoWidth / v.videoHeight), e = g.counter.update(p, t);
    if (m.started === null) guide(g, !g.lm ? 'seeNobody' : !p ? 'seeFar' : !p.flat ? 'seeSide' : 'seeArms', t);
    if (e?.type === 'ready' && m.started === null) { $('help').hidden = true; if (g.rec?.state === 'inactive') { g.rec.start(1000); g.recAt = t; } call(g, m.ready(t), t); sound.roar(0.5); }
    if (e?.type === 'rep') { const ev = m.rep(t); if (ev[0] === 'need3') keepTheFinish(g, t); call(g, ev, t); g.tv.bump(t); }
    if (e?.type === 'half') call(g, m.half(), t);
    if (DEBUG) window.__last = { runs: m.runs, elbow: g.counter.elbow, phase: g.counter.phase };
  }
  call(g, m.tick(t), t);
  if (g.demo && v.ended && !m.over) finish(g, 'declared');
  g.tv.draw(v, g.lm, m, t, { talking: sound.talking, credit: g.demo && DEMO.credit });
}

const STAMP = { win: ['JEET GAYE!', BALL, 2600], need1: ['1 TO WIN', CHALK, 1300], need3: ['3 TO WIN', CHALK, 1300], halfway: ['HALFWAY', CHALK, 1200], half: ['NO RUN', BRICK, 1000], notout: ['NOT OUT!', BALL, 1800] };
function call(g, events, t) {
  if (!events.length) return;
  const e = events[0], m = g.match;
  if (STAMP[e]) g.tv.stamp(e === 'win' && g.lang === 'en' ? 'CHASED DOWN!' : STAMP[e][0], STAMP[e][1], t, STAMP[e][2]);
  sound.setTension(m.won ? 0.6 : Math.min(1, m.runs / m.target)); 
  if (e === 'win') sound.roar(1); else if (events.includes('rep') || events.includes('extra')) sound.roar(events.length > 1 ? 0.6 : 0.22); else if (e === 'notout') sound.roar(0.8);
  sound.say(e);
  if (m.over && !g.closing) { g.closing = true; waitThenResult(g); }
}
function finish(g, reason) { if (g?.alive && !g.match.over) call(g, g.match.end(reason, performance.now()), performance.now()); }

/** Mic clip -> words -> decision. Pain always wins, and nobody is overruled more than twice. */
async function heard(g, wav) {
  const { said } = await api(`hear?lang=${g.lang}`, wav, 'audio/wav');
  if (!g.alive || g.match.over || !said) return;
  let verdict = quickCall(said);
  if (!verdict) { if (isEcho(said, sound.recent) || g.match.started === null) return; const u = await api('umpire', { said }); if (!g.alive || g.match.over) return; verdict = u.hurt >= 0.4 ? 'hurt' : u.confidence < 0.6 ? null : u.kind; }
  if (verdict === 'hurt') return finish(g, 'hurt');
  if (verdict === 'stop' || (verdict === 'excuse' && g.overruled >= 2)) return finish(g, 'declared');
  if (verdict === 'excuse') { g.overruled++; g.match.lastRep = performance.now(); call(g, ['notout'], performance.now()); }
}

/* ---------- result ---------- */
function waitThenResult(g) {
  const t0 = performance.now(), wait = () => { if (!g.alive) return; if ((sound.talking || sound.next) && performance.now() - t0 < 9000) return setTimeout(wait, 150); setTimeout(() => g.alive && showResult(g), 900); }; setTimeout(wait, 600);
}
async function showResult(g) {
  const m = g.match, now = new Date();
  let clip = null;
  if (g.rec?.state === 'recording') { await new Promise((r) => { g.rec.onstop = r; g.rec.stop(); }); clip = new File(g.chunks, `aankhon-dekha-haal-${m.runs}.${g.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: g.type }); }
  if (!g.alive) return;
  g.stop(); if (DEBUG) window.__clip = clip; let h = store.get('history', []);
  if (!g.demo && m.runs > 0) { h = addResult(h, { runs: m.runs, target: m.target, times: m.times }, now); store.set('history', h); }
  const card = scorecard(m, { name: g.demo ? 'Demo match' : g.name, streakDays: g.demo ? 0 : streak(h, now), date: now });
  $('card').src = card.toDataURL('image/png'); $('card').alt = `Scorecard: ${m.runs} push-ups, target ${m.target}`;
  if (result?.url) URL.revokeObjectURL(result.url);
  result = { clip, url: clip && URL.createObjectURL(clip), card: await new Promise((r) => card.toBlob(r, 'image/png')), text: `${m.runs} push-ups${m.won ? `, target of ${m.target} chased down` : ''}. Called live by two cricket commentators. Try to beat it: ${HOME}` };
  $('replay').hidden = !clip; if (clip) $('replay').src = result.url;
  $('verdict').textContent = m.over === 'hurt' ? 'Rest up' : m.won ? 'Target chased!' : m.runs >= m.target * 0.7 ? 'So close' : m.runs ? 'Good innings' : 'No runs today';
  $('detail').textContent = m.over === 'hurt' ? 'You stopped when something hurt. That is the right call. If it keeps hurting, see a doctor.' : g.demo ? 'That was the demo. Now play your own match.' : m.runs ? `Tomorrow you chase ${nextTarget(h, new Date(now.getTime() + 864e5))}.` : 'Lie side-on to the camera with your whole body in view, then try again.';
  $('share').hidden = !clip; $('challenge').hidden = g.demo || !m.runs || m.runs >= 200; $('challenge').textContent = 'Challenge a friend'; result.innings = { name: g.name, runs: m.runs, times: m.times }; show('result');
}
function save(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

$('play').onclick = () => start(false); $('demo').onclick = () => start(true);
$('end').onclick = () => { if (!game) return; if (game.match.started === null) { game.stop(); home(); } else finish(game, 'declared'); };
$('hurt').onclick = () => { if (game?.match.started === null) { game.stop(); home(); } else finish(game, 'hurt'); };
$('again').onclick = home;
$('share').onclick = async () => {
  const d = { files: [result.clip], text: result.text };
  if (navigator.canShare?.(d)) { try { await navigator.share(d); } catch { /* closed */ } } else save(result.clip, result.clip.name);
};
$('challenge').onclick = async () => {
  const local = /^(localhost|127\.|\[)/.test(location.hostname), url = toLink(local ? HOME : location.origin + location.pathname, result.innings);
  const text = `I made ${result.innings.runs} push-ups with two cricket commentators shouting at me. Can you chase it?`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $('challenge').textContent = 'Link copied. Paste it to a friend'; } catch { prompt('Copy this link:', url); }
};
$('unfriend').onclick = () => { friend = null; window.history.replaceState(null, '', location.pathname + location.search); home(); };
addEventListener('hashchange', () => { friend = fromLink(location.hash); if (!$('home').hidden) home(); });
$('savecard').onclick = () => save(result.card, 'scorecard.png');
// a hidden tab stops the camera loop, so do not count that time as resting
document.addEventListener('visibilitychange', () => { if (!document.hidden && game?.alive && game.match.lastRep !== null) game.match.lastRep = performance.now(); if (!document.hidden && game?.alive) stayAwake(game); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('stage').hidden) $('end').click(); });

home();
fetch('api/status').then((r) => r.ok ? r.json() : null).then((s) => { live = !!s?.live; }).catch(() => {}).finally(() => { $('microw').hidden = !live; });
