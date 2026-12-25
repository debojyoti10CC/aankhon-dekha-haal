import { FilesetResolver, PoseLandmarker } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs';
import { RepCounter, readPose } from './counter.js';
import { Match, addResult, lastInnings, nextTarget, streak } from './match.js';
import { fromLink, toLink } from './rival.js';
import { Sound } from './sound.js';
import { Ears, isEcho, quickCall, recordAnswer } from './ears.js';
import { Broadcast, PAPER, RED, SUN, scorecard } from './broadcast.js';
import { INK, athlete, idleBend, pixelText, scene } from './pixel.js';
import { LINES, VOICES } from './lines.js';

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
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let friend = fromLink(location.hash), live = false, poseReady = null, game = null, sound = null, result = null, said = '';

/* ---------- the title screen ---------- */
let title = null;
async function hero() {
  await document.fonts.load('700 40px Khand', 'आ').catch(() => {});
  const c = $('hero'), x = c.getContext('2d'); let last = 0;
  const fit = () => {
    const w = c.clientWidth, h = c.clientHeight; if (!w) return; const s = Math.max(3, Math.floor(Math.min(w / 92, h / 100))); c.width = Math.ceil(w / s); c.height = Math.ceil(h / s);
    title = ['आँखों', 'देखा हाल'].map((t) => pixelText(t, `700 ${Math.min(34, Math.floor(c.width / 4.4), Math.floor((c.height - Math.ceil(110 / s) - 44) / 2.15))}px Khand`, INK)); c.floor = c.height - Math.ceil(110 / s) - 8; last = 0;
  };
  const paint = (t) => {
    requestAnimationFrame(paint); if ($('home').hidden || !title || (last && (still || t - last < 66))) return; last = t; // about 15 steps a second, like an old game
    scene(x, c.width, c.height, c.floor, still ? 0 : t); let y = Math.max(3, Math.round((c.floor - 34 - title[0].height - title[1].height) / 3)); for (const l of title) { x.drawImage(l, Math.round(c.width * 0.07), y); y += l.height - 3; }
    athlete(x, Math.round(c.width / 2 - 26), c.floor + 4, still ? 120 : idleBend(t));
  };
  new ResizeObserver(fit).observe(c); fit(); requestAnimationFrame(paint);
}

/* ---------- home ---------- */
function home() {
  const h = store.get('history', []), now = new Date();
  $('target').value = friend ? friend.runs + 1 : nextTarget(h, now); $('name').value = store.get('name', '');
  said = '';
  const s = streak(h, now), last = h.at(-1);
  $('friend').hidden = !friend; if (friend) $('friendtext').textContent = `${friend.name} did ${friend.runs}. Your turn.`;
  $('why').textContent = friend ? `One more than ${friend.name} wins it.` : last ? `Your last score was ${lastInnings(h, now).runs}. Beat it by one.` : 'Ten is a good start. After today, you race your own last score.';
  $('streak').textContent = s > 1 ? `${s} days in a row` : '';
  $('wall').replaceChildren(...h.slice(-6).map((r) => {
    const li = document.createElement('li'), d = document.createElement('span'), n = document.createElement('b'); li.innerHTML = `<i aria-hidden="true">${'<em></em>'.repeat(Math.min(r.runs, 60))}</i>`;
    d.textContent = new Date(r.day + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); n.textContent = r.runs; li.prepend(d); li.append(n); return li;
  }));
  $('empty').hidden = h.length > 0; show('home');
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

/* ---------- the interview: Saaras hears it, Prism checks it, 105B uses it ---------- */
let answer = null;
function meter(level) { [...$('meter').children].forEach((b, i) => b.classList.toggle('on', i < level * 16)); }
function interview() {
  store.set('name', $('name').value.trim()); said = ''; $('said').hidden = true; $('meter').hidden = false; meter(0); $('talk').disabled = false; $('talk').textContent = 'Answer'; $('talk').onclick = listen; $('skip').textContent = 'Skip the interview'; $('skip').onclick = () => start(false);
  $('askq').textContent = 'How are you feeling about today?'; $('askhelp').textContent = 'Answer out loud in any Indian language. The commentators will use what you say.'; show('ask');
}
async function listen() {
  const again = (msg) => { $('askhelp').textContent = msg; $('talk').disabled = false; $('talk').textContent = 'Try again'; $('talk').onclick = listen; meter(0); };
  $('talk').disabled = true; let mic;
  try { mic = answer = await recordAnswer({ onLevel: (r) => meter(Math.min(1, r * 7)) }); }
  catch { return again('The microphone is blocked. Allow it for this page, or skip the interview.'); }
  if ($('ask').hidden) return mic.stop();
  $('askhelp').textContent = 'Listening. Take your time.'; $('talk').disabled = false; $('talk').textContent = 'That is my answer'; $('talk').onclick = mic.stop;
  try {
    const wav = await mic.wav; if ($('ask').hidden) return; $('talk').disabled = true; $('askhelp').textContent = 'Passing it to the commentators'; meter(0);
    const r = await api('interview', wav, 'audio/wav'); if ($('ask').hidden) return;
    if (!r.said) return again('Nothing came through. Speak a little closer, or skip the interview.');
    $('said').textContent = r.said; $('said').hidden = false; $('meter').hidden = true; $('talk').disabled = false;
    if (r.hurt >= 0.5) { $('askq').textContent = 'Rest today'; $('askhelp').textContent = 'It sounds like something hurts or you are unwell. Skip push-ups until it passes, and see a doctor if it does not.'; $('talk').textContent = 'Back to the start'; $('talk').onclick = home; $('skip').textContent = 'You heard me wrong, I am fine'; return; }
    said = r.said; $('askq').textContent = 'They will use that'; $('askhelp').textContent = 'You said:'; $('talk').textContent = 'Start the set'; $('talk').onclick = () => start(false); $('skip').textContent = 'Say it again'; $('skip').onclick = interview;
  } catch (e) { again(`${e.message}. Try again, or skip the interview.`); }
}

/* ---------- the set ---------- */
async function start(demo) {
  answer?.stop(); const lang = document.querySelector('[name=lang]:checked').value, name = $('name').value.trim(), history = store.get('history', []);
  const target = demo ? DEMO.target : Math.min(200, Math.max(1, Math.round(+$('target').value) || 10));
  const prev = lastInnings(history, new Date()), mine = prev?.times && { name: 'last time', runs: prev.runs, times: prev.times };
  store.set('lang', lang); if (!demo) store.set('name', name);
  note(''); game?.stop(); show('stage'); $('help').hidden = false; $('status').textContent = 'Getting the camera ready';
  sound?.ctx.close(); sound = new Sound((line) => { if (game) game.tv.caption = { ...line, t: performance.now() }; $('spoken').textContent = line.text; });
  sound.resume();
  const g = game = { demo, name, lang, match: new Match(target, demo ? DEMO.rival : friend || mine), counter: new RepCounter(), tv: new Broadcast($('screen')), said: demo ? '' : said, overruled: 0, slips: 0, alive: true, stop: () => stopGame(g) };
  if (!demo && friend && target > friend.runs) g.match.beat = friend.name;
  $('quote').hidden = !g.said; $('quote').textContent = `Interview: "${g.said}"`;
  const video = g.video = $('video');
  try {
    const stock = sound.load(lang);
    const opened = demo ? openDemo(video) : openCamera(video, g);
    if (live && !demo) api('match', { lang, name, said: g.said, target, last: prev?.runs || 0, streak: streak(history, new Date()), rival: friend && { name: friend.name, runs: friend.runs } }).then((r) => g.alive && sound.addLive(r.lines)).catch((e) => console.warn('Live lines unavailable:', e.message));
    const extra = demo && fetch(`audio/demo-${lang}.json`).then((r) => r.ok ? r.json() : null).then(async (d) => { if (!d || !g.alive) return; g.said = d.said; g.name = d.name; g.verdict = Promise.resolve(d.verdict); $('quote').textContent = `Interview: "${d.said}"`; $('quote').hidden = false; await sound.addLive(d.lines); }).catch(() => {});
    poseReady ??= loadPose().catch((e) => { poseReady = null; throw e; });
    const [pose] = await Promise.all([poseReady, opened, stock, extra, document.fonts.load('600 40px Khand', 'Aआ'), document.fonts.load('400 40px "Jersey 10"')]);
    if (!g.alive) return;
    g.tv.fit(video); record(g);
    g.stampMs = performance.now(); pose.detectForVideo(video, g.stampMs); // the first call is slow, so spend it before play begins
    if (demo) await video.play();
    if (live && !demo && $('mic').checked) {
      g.ears = new Ears(sound.ctx, { isTalking: () => sound.talking, onClip: (wav) => heard(g, wav) });
      g.ears.start().catch(() => { $('status').textContent = 'Microphone is off. The set still works.'; });
    }
    stayAwake(g); sound.setTension(0.1); requestAnimationFrame((t) => loop(g, pose, t));
  } catch (e) {
    if (!g.alive) return;
    g.stop(); home();
    note(e.name === 'NotAllowedError' ? 'Camera access is blocked. Allow the camera for this page, then start again.' : e.name === 'NotFoundError' ? 'No camera found. Connect one, or watch the demo set.' : 'The set could not start. Check your internet connection and try again.');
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
/** In a long set, start the clip again near the finish: small enough to send, and it is the part worth watching. */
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
    if (e?.type === 'ready' && m.started === null) { $('help').hidden = true; if (g.rec?.state === 'inactive') { g.rec.start(1000); g.recAt = t; } call(g, m.ready(t), t); sound.crowdDoes('cheer', 0.8); }
    if (e?.type === 'rep') { const ev = m.rep(t); if (ev[0] === 'need3') keepTheFinish(g, t); call(g, ev, t); g.tv.bump(t); }
    if (e?.type === 'half') call(g, m.half(), t);
    if (DEBUG) window.__last = { runs: m.runs, elbow: g.counter.elbow, phase: g.counter.phase };
  }
  call(g, m.tick(t), t);
  if (g.demo && v.ended && !m.over) finish(g, 'declared');
  g.tv.draw(v, g.lm, m, t, { talking: sound.talking, credit: g.demo && !m.over && DEMO.credit, outro: g.demo && m.over });
}

const STAMP = { win: ['TARGET DONE!', SUN, 2600], need1: ['LAST ONE!', PAPER, 1300], need3: ['3 TO GO', PAPER, 1300], halfway: ['HALFWAY', PAPER, 1200], half: ['TOO HIGH!', RED, 1000], notout: ['KEEP GOING!', SUN, 1800] };
function call(g, events, t) {
  if (!events.length) return;
  const e = events[0], m = g.match;
  if (STAMP[e]) g.tv.stamp(...STAMP[e].slice(0, 2), t, STAMP[e][2]);
  sound.setTension(m.won ? 0.6 : Math.min(1, m.runs / m.target)); 
  const rep = events.includes('rep') || events.includes('extra');
  if (rep || e === 'win') sound.count(m.runs / m.target);
  if (e === 'win') sound.crowdDoes('roar'); else if (rep) sound.crowdDoes(events.length > 1 ? 'cheer' : 'clap', events.length > 1 ? 0.9 : 0.6); else if (e === 'half') sound.crowdDoes('aww'); else if (e === 'notout') sound.crowdDoes('cheer'); else if (e === 'wrap') sound.crowdDoes('clap');
  sound.say(e);
  if (m.over && !g.closing) { g.closing = true; if (m.over === 'hurt' || !m.runs) g.verdict = null; else if (live && !g.demo) g.verdict = api('verdict', { lang: g.lang, name: g.name, said: g.said, runs: m.runs, target: m.target, seconds: m.seconds, bestRun: m.bestRun, halves: m.halves, rival: m.rival?.friend && { name: m.rival.name, runs: m.rival.runs } }).catch((err) => { console.warn('No verdict:', err.message); return null; }); waitThenResult(g); }
}
function finish(g, reason) { if (g?.alive && !g.match.over) call(g, g.match.end(reason, performance.now()), performance.now()); }

/** Mic clip -> words -> decision. Pain always wins, and nobody is overruled more than twice. */
async function heard(g, wav) {
  const { said } = await api(`hear?lang=${g.lang}`, wav, 'audio/wav');
  if (!g.alive || g.match.over || !said) return;
  let verdict = quickCall(said);
  if (!verdict) { if (isEcho(said, sound.recent) || g.match.started === null) return; const u = await api('referee', { said }); if (!g.alive || g.match.over) return; verdict = u.hurt >= 0.4 ? 'hurt' : u.kind; }
  if (verdict === 'hurt') return finish(g, 'hurt');
  if (verdict === 'stop' || (verdict === 'excuse' && g.overruled >= 2)) return finish(g, 'declared');
  if (verdict === 'excuse') { g.overruled++; g.match.lastRep = performance.now(); call(g, ['notout'], performance.now()); }
}

/* ---------- result ---------- */
function waitThenResult(g) {
  // The closing verdict is spoken before the recording stops, so it is part of the clip. If it is late, go on without it.
  const pause = (ms) => new Promise((r) => { setTimeout(r, ms); }), quiet = async (max) => { const t0 = performance.now(); while (g.alive && (sound.talking || sound.next) && performance.now() - t0 < max) await pause(120); };
  (async () => {
    await pause(500); await quiet(9000); const v = g.verdict && await Promise.race([g.verdict, pause(5000)]);
    if (v && g.alive) { g.heardVerdict = v; await sound.tell(v.text, v.audio).catch(() => {}); await quiet(25000); }
    await pause(700); if (g.alive) showResult(g);
  })();
}
async function showResult(g) {
  const m = g.match, now = new Date();
  let clip = null;
  if (g.rec?.state === 'recording') { await new Promise((r) => { g.rec.onstop = r; g.rec.stop(); }); clip = new File(g.chunks, `aankhon-dekha-haal-${m.runs}.${g.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: g.type }); }
  if (!g.alive) return;
  g.stop(); if (DEBUG) window.__clip = clip; let h = store.get('history', []);
  if (!g.demo && m.runs > 0) { h = addResult(h, { runs: m.runs, target: m.target, times: m.times }, now); store.set('history', h); }
  const card = scorecard(m, { name: g.demo ? 'Demo' : g.name, streakDays: g.demo ? 0 : streak(h, now), date: now });
  $('card').src = card.toDataURL('image/png'); $('card').alt = `Scorecard: ${m.runs} push-ups, target ${m.target}`;
  if (result?.url) URL.revokeObjectURL(result.url);
  result = { clip, url: clip && URL.createObjectURL(clip), card: await new Promise((r) => card.toBlob(r, 'image/png')), text: `${m.runs} push-ups${m.won ? `, target of ${m.target} done` : ''}, with two commentators shouting at me. Beat it: ${HOME}` };
  $('replay').hidden = !clip; if (clip) $('replay').src = result.url;
  $('verdict').textContent = m.over === 'hurt' ? 'Rest up' : m.won ? 'Target done!' : m.runs >= m.target * 0.7 ? 'So close' : m.runs ? 'Good set' : 'Nothing counted';
  $('detail').textContent = m.over === 'hurt' ? 'You stopped when something hurt. That is the right call. If it keeps hurting, see a doctor.' : g.demo ? 'That was the demo. Now do your own.' : m.runs ? `Tomorrow you go for ${nextTarget(h, new Date(now.getTime() + 864e5))}.` : 'Lie side-on to the camera with your whole body in view, then try again.';
  const v = g.heardVerdict; $('spokenverdict').hidden = !v; if (v) { $('verdicttext').textContent = v.text; $('verdicttext').lang = g.lang; $('hearagain').onclick = () => { $('replay').pause(); sound.tell(v.text, v.audio); }; }
  $('share').hidden = !clip; $('challenge').hidden = g.demo || !m.runs || m.runs >= 200; $('challenge').textContent = 'Challenge a friend'; result.set = { name: g.name, runs: m.runs, times: m.times }; show('result');
}
function save(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

$('play').onclick = () => live ? interview() : start(false); $('demo').onclick = () => start(true);
for (const [id, by] of [['less', -1], ['more', 1]]) $(id).onclick = () => { $('target').value = Math.min(200, Math.max(1, (Math.round(+$('target').value) || 10) + by)); };
$('end').onclick = () => { if (!game) return; if (game.match.started === null) { game.stop(); home(); } else finish(game, 'declared'); };
$('hurt').onclick = () => { if (game?.match.started === null) { game.stop(); home(); } else finish(game, 'hurt'); };
$('again').onclick = () => { sound?.hush(); home(); };
$('share').onclick = async () => {
  const d = { files: [result.clip], text: result.text };
  if (navigator.canShare?.(d)) { try { await navigator.share(d); } catch { /* closed */ } } else save(result.clip, result.clip.name);
};
$('challenge').onclick = async () => {
  const local = /^(localhost|127\.|\[)/.test(location.hostname), url = toLink(local ? HOME : location.origin + location.pathname, result.set);
  const text = `I did ${result.set.runs} push-ups with two commentators shouting at me. Can you beat it?`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $('challenge').textContent = 'Link copied. Paste it to a friend'; } catch { prompt('Copy this link:', url); }
};
$('unfriend').onclick = () => { friend = null; window.history.replaceState(null, '', location.pathname + location.search); home(); };
addEventListener('hashchange', () => { friend = fromLink(location.hash); if (!$('home').hidden) home(); });
$('savecard').onclick = () => save(result.card, 'scorecard.png');
// a hidden tab stops the camera loop, so do not count that time as resting
document.addEventListener('visibilitychange', () => { if (!document.hidden && game?.alive && game.match.lastRep !== null) game.match.lastRep = performance.now(); if (!document.hidden && game?.alive) stayAwake(game); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('stage').hidden) $('end').click(); });

/** Offer only languages whose voices are really recorded. */
async function languages() {
  const pack = await fetch('audio/pack.json').then((r) => r.json()).catch(() => ({})), ok = Object.keys(VOICES).filter((l) => LINES[l] || pack[`${l}-start-0`]), pick = ok.includes(store.get('lang', 'hi')) ? store.get('lang', 'hi') : 'hi';
  $('langs').innerHTML = ok.map((l) => `<label><input type="radio" name="lang" value="${l}"${l === pick ? ' checked' : ''}><span lang="${l}">${VOICES[l].name}</span></label>`).join('');
}
$('meter').innerHTML = '<i></i>'.repeat(16);
$('play').disabled = $('demo').disabled = true; languages().then(() => { $('play').disabled = $('demo').disabled = false; });
home(); hero();
fetch('api/status').then((r) => r.ok ? r.json() : null).then((s) => { live = !!s?.live; }).catch(() => {}).finally(() => { $('microw').hidden = !live; });
