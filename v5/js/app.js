/* Temari · app.js: the object, the gestures, the shelf */
(function () {
'use strict';
const E = window.TEMARI, S = E.S, D = window.DSP, B = window.BALL, W = window.WORDS, { clamp } = D, TAU = Math.PI * 2;
const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, wait = ms => new Promise(r => setTimeout(r, ms));
const dev = $('#dev'), cv = $('#cv'), cg = cv.getContext('2d'), calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
/* inside the iPhone app a few things come from the phone itself: touch feedback, the share sheet, staying awake */
const phone = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.temari, ask = (what, more) => phone.postMessage({ do: what, ...more });
const buzz = n => { if (phone) return void ask('feel', { n: n || 5 }).catch(() => {}); try { navigator.vibrate && navigator.vibrate(n || 5); } catch (e) {} };

/* ---------- controls built from data ---------- */
const TH = [['air', 'Air', 'var(--blu)'], ['touch', 'Touch', '#fff6e4'], ['sound', 'Sound', '#ff4331'], ['photo', 'Photo', '#f9bd22']];
const KN = [['space', 'Space', ''], ['warm', 'Warm', ''], ['calm', 'Calm', 'b']], KS = [['shape', 'Shape', ''], ['open', 'Open', ''], ['slow', 'Slow', 'b']], bag = k => k in S.syn ? S.syn : S;
$('#threads').innerHTML = TH.map(t => `<button class="th" data-t="${t[0]}" data-h="${t[0] === 'air' ? 'air' : 'th_' + t[0]}" style="--c:${t[2]}"><i></i>${t[1]}<s></s></button>`).join('');
const ticks = [...Array(11)].map((_, i) => { const a = (-135 + i * 27) * Math.PI / 180; return `<circle cx="${(50 + 47 * Math.sin(a)).toFixed(1)}" cy="${(50 - 47 * Math.cos(a)).toFixed(1)}" r="1.9"/>`; }).join('');
const knob = k => `<div class="kn ${k[2]}" data-k="${k[0]}" data-h="${k[0]}" role="slider" tabindex="0" aria-label="${k[1]}" aria-valuemin="0" aria-valuemax="100"><div class="d"><svg viewBox="0 0 100 100" aria-hidden="true">${ticks}</svg><div class="c"></div></div><b>${k[1]}</b></div>`; $('#knobs').innerHTML = KN.map(knob).join(''); $('#knobs2').innerHTML = `<div class="kn snd" id="wheel" data-h="sound" role="slider" tabindex="0" aria-label="Sound" aria-valuemin="1" aria-valuemax="6"><div class="d"><svg viewBox="0 0 100 100" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return `<circle cx="${(50 + 48 * Math.sin(a)).toFixed(1)}" cy="${(50 - 48 * Math.cos(a)).toFixed(1)}" r="3"/>`; }).join('')}</svg><div class="c"></div></div><b></b></div>` + KS.map(knob).join('');

/* fit the object to the phone */
let sc = 1, wide = false;
function fit() {
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h) return; wide = w > h * 1.25 && h < 620; dev.classList.toggle('wide', wide); let W0 = 374, H0;
  if (wide) { W0 = 804; H0 = 366; sc = Math.min((w - 12) / W0, (h - 12) / H0); }
  else { const m = w < 500 ? 12 : 40; H0 = clamp((h - m) / ((w - m) / W0), 612, 828); sc = Math.min((w - m) / W0, (h - m) / H0, 1.35); if (w >= 500) { H0 = 828; sc = Math.min((h - m) / H0, 1.2); } }
  const k = wide ? 0 : clamp((H0 - 640) / 188, -.15, 1); dev.style.setProperty('--k', k); dev.style.height = H0 + 'px'; dev.style.transform = `scale(${sc}) translate(-50%,-50%)`;
  const p = $('#plate'), rs = Math.floor(Math.min(p.clientWidth - 22, p.clientHeight - 45)); dev.style.setProperty('--rs', rs + 'px'); const px = Math.round((rs - 24) * sc * Math.min(3, devicePixelRatio || 1)); if (cv.width !== px) cv.width = cv.height = px;
}
/* bead-blasted metal: a small tile of very quiet noise */
(function () { const c = el('canvas'), n = 128; c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), r = D.rng(3); for (let i = 0; i < n * n; i++) { const v = r(); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v > .5 ? 255 : 0; d.data[i * 4 + 3] = Math.abs(v - .5) * 30; } g.putImageData(d, 0, 0); dev.style.setProperty('--grain', `url(${c.toDataURL()}) 0 0/64px 64px`); })();

/* ---------- memory of the session ---------- */
const store = { db: null, open() { return this.db || (this.db = new Promise((ok, no) => { if (!window.indexedDB) return no(new Error('noidb')); const r = indexedDB.open('temari5', 2); r.onupgradeneeded = e => { const d = r.result; if (e.oldVersion < 1) { d.createObjectStore('pieces', { keyPath: 'id' }); d.createObjectStore('state'); }
    /* the sound of each piece lives apart, so opening the shelf never loads hours of audio */
    const au = d.createObjectStore('audio'); if (e.oldVersion === 1) r.transaction.objectStore('pieces').openCursor().onsuccess = q => { const c = q.target.result; if (!c) return; const v = c.value; if (v.pcm) { au.put(v.pcm, v.id); delete v.pcm; c.update(v); } c.continue(); }; }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); this.db = null; }; ok(r.result); }; r.onerror = () => no(r.error); })); },
  async run(s, m, f) { const d = await this.open(); return new Promise((ok, no) => { const t = d.transaction(s, m), q = f(Array.isArray(s) ? n => t.objectStore(n) : t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } };
const to16 = x => { const y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = clamp(x[i], -1, 1) * 32767; return y; }, from16 = y => { const x = new Float32Array(y.length); for (let i = 0; i < y.length; i++) x[i] = y[i] / 32767; return x; };
const recipe = () => ({ stick: [stick.x, stick.y], mood: S.mood, turn: S.turn, space: S.space, warm: S.warm, calm: S.calm, vol: { ...S.vol }, mute: { ...S.mute }, syn: { ...S.syn }, touch: S.touch.map(q => q.s ? { k: q.k, r: q.r, s: 1, d: q.d, c: q.c, v: q.v, x: q.x, y: q.y } : { k: q.k, r: q.r }), sound: S.sound && { y: to16(S.sound.y), sr: S.sound.sr, pitch: S.sound.pitch, notes: S.sound.notes.map(q => ({ k: q.k, r: q.r, at: q.at })) }, photo: S.photo && { tex: Uint8Array.from(S.photo.tex, v => v * 255), n: S.photo.n, notes: S.photo.notes.map(q => ({ k: q.k, r: q.r })) } });
function use(r) { ['mood', 'turn', 'space', 'warm', 'calm'].forEach(k => { if (r[k] != null) S[k] = r[k]; }); S.syn.sound = E.MOODS[S.mood].syn; Object.assign(S.vol, r.vol); Object.assign(S.syn, r.syn); Object.assign(S.mute, r.mute); if (r.stick) lean(...r.stick); S.touch = (r.touch || []).map(q => ({ ...q, skip: 0 })); S.sound = r.sound ? { ...r.sound, y: from16(r.sound.y) } : null; S.photo = r.photo ? { ...r.photo, tex: Float32Array.from(r.photo.tex, v => v / 255) } : null; }
let sT = 0, loaded = false; const flush = () => { if (!sT) return; clearTimeout(sT); sT = 0; store.run('state', 'readwrite', s => s.put(recipe(), 'now')).catch(() => {}); }, save = () => { if (!loaded) return; clearTimeout(sT); sT = setTimeout(flush, 700); };

/* ---------- undo: every change to the ball, one step at a time ---------- */
const past = [], all = () => ({ touch: S.touch.slice(), sound: S.sound, photo: S.photo, mood: S.mood, rest: { turn: S.turn, space: S.space, warm: S.warm, calm: S.calm, vol: { ...S.vol }, mute: { ...S.mute }, syn: { ...S.syn } } });
const did = o => { past.push(o); if (past.length > 60) past.shift(); $('#undo').setAttribute('aria-disabled', false); }, sewn = was => { if (was.length !== S.touch.length || was.some((q, i) => q !== S.touch[i])) did({ touch: was }); };
const point = () => { const u = $('#undo'); u.classList.remove('hey'); void u.offsetWidth; u.classList.add('hey'); setTimeout(() => u.classList.remove('hey'), 1600); };
function undo() {
  wake(); if (mode !== 'ball' || E.busy) return; const p = past.pop(); if (!p) return toast(W.nothing, 1400); hush(); word = null; lk = null; buzz(8);
  if (p.touch) { const pos = E.playing ? E.pos() : E.A.p, now = performance.now(), ring = (q, back) => { const a = B.place('touch', q.k, q.r, pos); if (a[2] > .05) held.push({ th: 'touch', x: a[0], y: a[1], t: now, v: .9, back }); }; S.touch.forEach(q => p.touch.includes(q) || ring(q, true)); p.touch.forEach(q => S.touch.includes(q) || ring(q)); S.touch = p.touch; }
  if (p.rest) { const r = p.rest; ['turn', 'space', 'warm', 'calm'].forEach(k => S[k] = r[k]); Object.assign(S.vol, r.vol); Object.assign(S.mute, r.mute); Object.assign(S.syn, r.syn); }
  if ('photo' in p) E.setPhoto(p.photo); if (p.mood != null && p.mood !== S.mood) E.setMood(p.mood); if (p.rest) Object.assign(S.syn, p.rest.syn); if ('sound' in p && p.sound !== S.sound) { if (p.sound && E.ac) E.putSound(p.sound); else if (p.sound) S.sound = p.sound; else E.setSound(null); }
  if (E.ac) { E.apply(); E.synApply(); } peek = { s: W.undone, t: performance.now() }; $('#undo').setAttribute('aria-disabled', !past.length); ui(); save();
}
/* after closing and opening the app, what is on the ball can still be taken off, last note first */
function recall() { past.length = 0; if (S.photo) past.push({ photo: null }); if (S.sound) past.push({ sound: null }); S.touch.forEach((q, i) => past.push({ touch: S.touch.slice(0, i) })); $('#undo').setAttribute('aria-disabled', !past.length); }
/* hold the arrow: an empty ball; one more tap brings it all back */
function empty() {
  if (mode !== 'ball' || E.busy) return; if (!S.touch.length && !S.sound && !S.photo) return toast(W.nothing, 1400);
  wake(); hush(); word = null; lk = null; did({ touch: S.touch.slice(), sound: S.sound, photo: S.photo }); S.touch = []; if (S.sound) E.setSound(null); if (S.photo) E.setPhoto(null); buzz(18); toast(W.emptied, 2600); point(); ui(); save();
}
{ const u = $('#undo'); let tm = 0, held = false; const stop = () => { clearTimeout(tm); u.classList.remove('hold'); };
  u.addEventListener('pointerdown', e => { if (e.button) return; held = false; u.classList.add('hold'); tm = setTimeout(() => { held = true; stop(); empty(); }, 650); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => u.addEventListener(n, stop)); u.addEventListener('contextmenu', e => e.preventDefault());
  u.addEventListener('click', e => { stop(); if (held) { held = false; return; } undo(); }); }

/* ---------- small talk ---------- */
let tT = 0; const toast = (x, ms = 2600, head) => { const t = $('#toast'); t.textContent = ''; if (head) t.append(el('b', '', head)); t.append(x); t.classList.add('on'); clearTimeout(tT); if (ms) tT = setTimeout(() => t.classList.remove('on'), ms); };
const hush = () => { clearTimeout(tT); $('#toast').classList.remove('on'); };
let word = null; const say = (s, c) => { word = { s, t: performance.now(), c: c || B.COL.ink }; };
const secs = s => { s = Math.round(s); return s < 60 ? s + ' s' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- state on the outside ---------- */
let mode = 'ball', shelfN = 0;
function ui() {
  TH.forEach(([k]) => { const e = $(`.th[data-t=${k}]`), has = k === 'air' || (k === 'touch' ? S.touch.length : S[k]); e.classList.toggle('has', !!has); e.classList.toggle('off', !!S.mute[k]); e.style.setProperty('--v', S.vol[k]); e.setAttribute('aria-label', `${k}, ${Math.round(S.vol[k] * 100)}%`); e.setAttribute('aria-pressed', !S.mute[k]); });
  [...KN, ...KS].forEach(([k]) => { const e = $(`.kn[data-k=${k}]`); const z = bag(k)[k]; e.style.setProperty('--a', (-135 + 270 * z) + 'deg'); e.setAttribute('aria-valuenow', Math.round(z * 100)); e.querySelectorAll('circle').forEach((c, i) => c.setAttribute('fill', i / 10 <= z + .02 ? '#1c1d1f' : '#a3a6a9')); });
  face(); $('#knurl').style.transform = `rotate(${-140 + 280 * S.turn}deg)`; $('#ring').setAttribute('aria-valuenow', Math.round(S.turn * 100));
  $('#play').classList.toggle('on', E.playing); $('#play').setAttribute('aria-pressed', E.playing); $('#play b').textContent = E.playing ? 'Stop' : 'Play'; $('#listen').classList.toggle('on', mode === 'listen'); $('#lamp').classList.toggle('on', E.playing || mode === 'listen'); awake(); status();
}
/* the phone stays awake while the ball turns */
let lock = null, lit0 = null; async function awake() { if (phone) { const on = E.playing || mode === 'listen'; if (on !== lit0) { lit0 = on; ask('awake', { on }).catch(() => {}); } return; } if (!navigator.wakeLock) return; if (E.playing && !lock && !document.hidden) { lock = 1; try { const l = lock = await navigator.wakeLock.request('screen'); l.addEventListener('release', () => { if (lock === l) lock = null; }); if (!E.playing) awake(); } catch (e) { lock = null; } } else if (!E.playing && lock && lock.release) { const l = lock; lock = null; l.release().catch(() => {}); } }
let peek = null; function status() {
  const now = performance.now(), a = $('#s1'), b = $('#s2'), c = $('#s3'), set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  set(a, E.period().toFixed(0) + ' s'); set(b, down.size ? playing() : peek && now - peek.t < 1300 ? peek.s : !touched && !E.playing ? W.touch : E.MOODS[S.mood].name); b.style.fontSize = b.textContent.length > 11 ? '14px' : ''; set(c, mode === 'listen' ? 'listen' : E.playing ? 'play' : '');
  $('#keep').classList.toggle('on', E.heard() > 12);
}
let touched = false; setInterval(status, 250);
const wake = () => { if (!touched) { touched = true; status(); } };

/* ---------- drawing ---------- */
const o = B.make(), t0 = performance.now(), fall = calmMotion ? 500 : 1500; let introOn = true, lv = [], lk = null, wound = 0, held = [];
const glow = { touch: 0, sound: 0, photo: 0 };
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; const t = now - t0; B.dim(o, introOn ? 0 : .8);
  if (introOn) { introOn = B.intro(o, t, fall); if (!introOn) bornAt = now; }
  if (!introOn) {
    const at = E.ac ? E.ac.currentTime : 0, pos = E.playing ? E.pos() : E.A.p, level = E.measure(); for (const k in glow) glow[k] *= .955;
    const hits = held.filter(h => { const a = (now - h.t) / (h.back ? 420 : 1300); h.a = h.back ? .62 * (1 - a) : a; return a < 1; }); held = hits; for (const e of E.fx) { const a = (at - e.t) / 1.35; if (a >= 0 && a < 1) { if (a < .05) glow[e.th] = Math.max(glow[e.th], e.v); hits.push({ th: e.th, k: e.k, r: e.r, v: e.v, a }); } }
    held = held.filter(h => h.x != null); while (E.fx.length && at - E.fx[0].t > 1.4) E.fx.shift();
    if (mode === 'listen') drawListen(now); else if (lk && now - lk.t < 2900) drawLook(now, pos, level, hits); else { const idle = E.playing ? 0 : (now - bornAt) / 1000; const born = Math.min(1, (now - bornAt) / 900); B.ball(o, { pos: pos + (E.playing ? 0 : 0), th: { touch: S.touch, sound: S.sound && S.sound.notes, photo: S.photo && S.photo.notes }, tex: S.photo && S.photo.tex, texn: S.photo && S.photo.n, vol: S.vol, mute: S.mute, glow, hits, level, air: S.mute.air ? 0 : S.vol.air }); if (born < 1) B.dim(o, .6 + .4 * born);
      if (!touched && !E.playing) { const q = (idle % 2.6) / 2.6; if (q < .75) { const R = 1.5 + q * 13, m = Math.ceil(R * 6.6); for (let j = 0; j < m; j++) { const a = j / m * TAU; B.put(o, 34 + Math.cos(a) * R, 25 + Math.sin(a) * R, B.COL.touch, .8 * (1 - q / .75)); } B.put(o, 34, 25, B.COL.ink, 1); } } }
    if (synth && mode === 'ball' && !(lk && now - lk.t < 2900)) drawSyn(now); else if (figs.length) figs = [];
    if (E.busy) { const n = 22; for (let i = 0; i < n; i++) { const a = now / 420 + i / n * TAU * .7; B.put(o, 30 + Math.cos(a) * 28.6, 30 + Math.sin(a) * 28.6, B.COL.sound, i / n); } }
    if (word) { const a = (now - word.t) / 1150; if (a > 1) word = null; else { const f = a < .1 ? a * 10 : a > .75 ? (1 - a) * 4 : 1; for (let i = 0; i < o.length; i++) o[i] *= 1 - .84 * f; B.text(o, word.s, 27, word.c, f); } }
  }
  B.paint(cg, 0, 0, cv.width, o, .2);
}
let bornAt = 0;
/* synth side: the ball steps back and the glass shows what your hands are doing. Each petal draws its own flower,
   bent by the real wave and lit by how loud it is; let go and it opens outwards and fades */
const sb = new Float32Array(2048), wv = new Float32Array(256); let amp = 0, figs = [], lastT = 0, seen = 0;
const PET = [5, 6, 8, 7, 9], kOf = m => 1.1 + (m - 41) / 33 * 2.3;
function figure(id, n) { const M = E.MOODS[S.mood], ch = n < 5, ns = ch ? M.keys[n] : [E.rowNote(S.mood, n)]; figs.forEach(f => { if (f.id === id) { f.on = false; f.id = null; } }); figs.push({ id, n, on: true, s: PET[n % 5], k: ch ? ns.map(kOf) : [1.5 + n * .16, 3.1], ph: Math.random() * 6, rot: -Math.PI / 2, a: 0, z: .35, t: performance.now() }); if (figs.length > 4) figs.shift(); }
function drawSyn(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; let p = 0; const ok = E.scope(sb); if (ok) for (let i = 0; i < 1024; i++) p = Math.max(p, Math.abs(sb[i])); const q = Math.min(1, Math.pow(p * 2.6, .6)); amp += (q - amp) * (q > amp ? .5 : .08);
  const live = figs.some(f => f.on); seen += ((live ? 1 : 0) - seen) * (live ? .3 : .045); B.dim(o, .46 - .34 * seen);
  for (let i = 0; i < 256; i++) wv[i] = p > .004 ? sb[i * 2] / (p + 1e-6) * amp * .034 * Math.min(1, i / 20, (255 - i) / 20) : 0;
  const up = stick.y, sp = 1 + 1.4 * Math.max(0, up) - .5 * Math.max(0, -up);
  figs = figs.filter(f => { const age = (now - f.t) / 1000; f.a += ((f.on ? .34 + .66 * amp : 0) - f.a) * (f.on ? .28 : .07 / (1 + 1.6 * S.syn.slow)); f.ph += dt * (1.1 + 2.2 * amp) * sp; f.rot += dt * (.09 + .3 * Math.max(0, -stick.x)) * (f.n % 2 ? -1 : 1) + Math.sin(now / 95) * .03 * Math.max(0, -stick.x); f.z = f.on ? 1 + .1 * Math.max(0, stick.x) - .65 * Math.exp(-age * 9) : f.z * (1 + dt * 1.25); if (!f.on && f.a < .02) return false; const head = f === figs[figs.length - 1]; B.plate(o, { s: f.s, k: f.k.map(k => k * (1 + .2 * up)), ph: f.ph, rot: f.rot, a: Math.min(1, f.a * 1.15), z: f.z }, wv, f.n < 5 ? 15 : 10.5); return head || f.a > .02; });
  const f = figs[figs.length - 1]; if (f && !word) { const M = E.MOODS[S.mood], a = Math.min(1, f.a * 1.7), ch = f.n < 5, nm = ch ? noteName(M.keys[f.n][0]) : noteName(E.rowNote(S.mood, f.n)), sh = nm.length > 1 ? 3 : 0; if (ch) { const qn = M.q[f.n]; B.big(o, nm, 25 - sh, 18, B.COL.ink, a); B.text(o, qn, 35, B.COL.ink, a * .8); } else B.big(o, nm, 25 - sh, 23, B.COL.ink, a); }
  if (!figs.length) { const m = 300; let l = null; for (let i = 0; i <= m; i++) { const u = i / m, a = u * TAU + now / 9000, r = 22 + E.waveAt(u * 5 % 1) * 3.6, n = l == null ? 0 : Math.ceil(Math.abs(r - l)); for (let j = 0; j <= n; j++) { const q = n ? l + (r - l) * j / n : r; B.put(o, 30 + Math.cos(a) * q, 30 + Math.sin(a) * q, B.COL.ink, .5); } l = r; } }
}
function drawListen(now) { const n = 96, d = lv.dur || 0; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, k = lv.length - 1 - Math.abs((i + n / 2) % n - n / 2) * 1.2 | 0, v = Math.min(1, Math.sqrt(lv[k] || 0) * 1.5), R = 8 + v * 15; for (let r = 8; r <= R; r += .9) B.put(o, 30 + Math.cos(a) * r, 30 + Math.sin(a) * r, B.COL.sound, .35 + .65 * (r - 7) / (R - 6.5)); } const m = 170 * Math.min(1, d / 8) | 0; for (let i = 0; i < m; i++) { const a = i / 170 * TAU - Math.PI / 2; B.put(o, 30 + Math.cos(a) * 29, 30 + Math.sin(a) * 29, B.COL.sound, 1); } }
function drawLook(now, pos, level, hits) { const a = (now - lk.t) / 2900, p = S.photo; if (!p) return; const flat = a < .55 ? 1 : 1 - (a - .55) / .45; if (flat < 1) B.ball(o, { pos, th: { touch: S.touch, sound: S.sound && S.sound.notes, photo: p.notes }, tex: p.tex, texn: p.n, vol: S.vol, mute: S.mute, glow, hits, level, air: S.vol.air }); const sh = a * 1.6; for (const g of B.G) { if (!g.on) continue; const x = (g.i / 3) % B.N, y = (g.i / 3 / B.N) | 0; if (g.d / 30 > sh * 1.6) continue; const v = p.tex[Math.min(p.n - 1, y / B.N * p.n | 0) * p.n + Math.min(p.n - 1, x / B.N * p.n | 0)], w = Math.pow(v, 1.35) * flat; if (w > .03) B.put(o, x, y, B.COL.photo, w); } if (a > .3 && flat > .1) for (const q of p.notes) { const x = (q.k / 3 + .5) / 16 * 61, y = (12 - q.r - .5) / 12 * 61; if (Math.hypot(x - 30, y - 30) < 29) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) B.put(o, x + i, y + j, B.COL.ink, flat * (i && j ? .5 : 1)); } }

/* ---------- touching the ball ---------- */
const fingers = new Map(); let stroke = null;
function strike(e, first) {
  const r = cv.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1, ny = (e.clientY - r.top) / r.height * 2 - 1, q = B.under(nx, ny, E.playing ? E.pos() : E.A.p), f = fingers.get(e.pointerId);
  if (!first && f && Math.hypot(nx - f.x, ny - f.y) < .17) return; if (!first && f && f.k === q.k && f.r === q.r) return; if (Math.hypot(nx, ny) > 1.08) return;
  fingers.set(e.pointerId, { x: nx, y: ny, k: q.k, r: q.r }); E.stitch(q.k, q.r); held.push({ th: 'touch', x: 30 + nx * 30.5, y: 30 + ny * 30.5, t: performance.now(), v: 1 }); glow.touch = 1; S.mute.touch && (S.mute.touch = false, E.apply()); buzz(4); save(); if (S.touch.length < 3) ui();
}
cv.addEventListener('pointerdown', e => { if (e.button) return; e.stopPropagation(); if (introOn) { bornAt = performance.now(); introOn = false; } cv.setPointerCapture(e.pointerId); wake(); hush(); if (mode === 'listen') return stopListen(); E.start(); if (!E.playing) { E.play(true); ui(); } if (!fingers.size) stroke = S.touch.slice(); strike(e, true); });
cv.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) strike(e, false); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, e => { if (!fingers.delete(e.pointerId)) return; if (!fingers.size && stroke) { sewn(stroke); stroke = null; } ui(); }));

/* ---------- the ring ---------- */
(function () { const r = $('#ring'); let last = null; const ang = e => { const b = r.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
  const set = v => { const a = Math.round(S.turn * 28); S.turn = clamp(v, 0, 1); if (Math.round(S.turn * 28) !== a) buzz(3); E.apply(); peek = null; ui(); save(); };
  r.addEventListener('pointerdown', e => { if (e.target === cv) return; r.setPointerCapture(e.pointerId); last = ang(e); wake(); });
  r.addEventListener('pointermove', e => { if (last == null) return; const a = ang(e); let d = a - last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; last = a; set(S.turn + d / (280 / 360 * TAU)); });
  ['pointerup', 'pointercancel'].forEach(n => r.addEventListener(n, () => last = null)); r.addEventListener('keydown', e => arrows(e, S.turn, set)); r.addEventListener('wheel', e => { e.preventDefault(); set(S.turn - Math.sign(e.deltaY) * .02); }, { passive: false }); })();
function arrows(e, v, set) { const d = { ArrowUp: .05, ArrowRight: .05, ArrowDown: -.05, ArrowLeft: -.05 }[e.key]; if (d) { e.preventDefault(); set(v + d); } }
document.querySelectorAll('.kn[data-k]').forEach(n => { const k = n.dataset.k; let y = null, x, v; const set = q => { const z = bag(k); z[k] = clamp(q, 0, 1); peek = { s: k + ' ' + Math.round(z[k] * 100), t: performance.now() }; if (z === S) E.apply(); else E.synApply(); ui(); save(); };
  n.addEventListener('pointerdown', e => { n.setPointerCapture(e.pointerId); y = e.clientY; x = e.clientX; v = bag(k)[k]; wake(); }); n.addEventListener('pointermove', e => { if (y != null) set(v + (y - e.clientY + (e.clientX - x) * .6) / (150 * sc)); }); ['pointerup', 'pointercancel'].forEach(t => n.addEventListener(t, () => y = null)); n.addEventListener('dblclick', () => set({ space: .5, warm: .35, calm: .3, shape: .42, open: .5, slow: .3 }[k])); n.addEventListener('keydown', e => arrows(e, bag(k)[k], set)); });

/* ---------- threads: tap = on / off, slide = volume, hold = unpick ---------- */
document.querySelectorAll('.th').forEach(n => { const k = n.dataset.t; let y = null, v, moved, tm, th;
  const has = () => k === 'air' || (k === 'touch' ? S.touch.length : S[k]), calm = () => { clearTimeout(tm); clearTimeout(th); n.classList.remove('hold'); };
  const clear = () => { calm(); if (k === 'air' || !has() || E.busy) return; did({ [k]: k === 'touch' ? S.touch.slice() : S[k] }); if (k === 'touch') S.touch = []; else if (k === 'sound') E.setSound(null); else { E.setPhoto(null); lk = null; } moved = true; buzz(18); toast(W.cleared, 2200); point(); ui(); save(); };
  const flip = () => { if (!has()) return toast(W.none[k], 2200); S.mute[k] = !S.mute[k]; E.apply(); ui(); save(); };
  n.addEventListener('pointerdown', e => { n.setPointerCapture(e.pointerId); y = e.clientY; v = S.vol[k]; moved = false; if (k !== 'air' && has()) { th = setTimeout(() => n.classList.add('hold'), 190); tm = setTimeout(clear, 650); } wake(); });
  n.addEventListener('pointermove', e => { if (y == null) return; const d = y - e.clientY; if (!moved && Math.abs(d) < 6) return; calm(); moved = true; S.vol[k] = clamp(v + d / (130 * sc), 0, 1); S.mute[k] = false; peek = { s: k + ' ' + Math.round(S.vol[k] * 100), t: performance.now() }; E.apply(); ui(); });
  n.addEventListener('pointerup', () => { calm(); if (y != null && !moved) flip(); y = null; save(); }); n.addEventListener('pointercancel', () => { calm(); y = null; }); n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } else if (e.key === 'Delete' || e.key === 'Backspace') clear(); else arrows(e, S.vol[k], q => { S.vol[k] = clamp(q, 0, 1); E.apply(); ui(); }); }); });

/* ---------- SYNTH: the other side of the object ---------- */
let synth = false, sew = true; const down = new Map(), stick = { x: 0, y: 0 };
/* a flower for one thumb, a stick for the other. Inside, five dark keys: a whole chord each. Outside, five white keys:
   a note each, to sing over them. They rise clockwise like a knob, and all of them fit */
const FX = 0, FY = 0, RO = 98, RM = 57, DEG = Math.PI / 180, NN = { '#': ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], b: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] }, noteName = m => NN[E.MOODS[S.mood].acc][m % 12];
const playing = () => { const n = [...down.values()].pop().n, M = E.MOODS[S.mood]; return n < 5 ? [...new Set(M.keys[n].map(noteName))].join(' ') : noteName(E.rowNote(S.mood, n)); };
(function () {
  const P = (r, a) => `${(FX + r * Math.cos(a)).toFixed(1)} ${(FY - r * Math.sin(a)).toFixed(1)}`, g = 2.3, seg = (i, r0, r1, c0, c1) => { const a = (270 - 72 * i) * DEG, b = a - 72 * DEG, l = r => a - g / r, m = r => b + g / r; return `M${P(r0 + c0, l(r0 + c0))}L${P(r1 - c1, l(r1 - c1))}Q${P(r1, l(r1))} ${P(r1, l(r1) - c1 / r1)}A${r1} ${r1} 0 0 1 ${P(r1, m(r1) + c1 / r1)}Q${P(r1, m(r1))} ${P(r1 - c1, m(r1 - c1))}L${P(r0 + c0, m(r0 + c0))}Q${P(r0, m(r0))} ${P(r0, m(r0) + c0 / r0)}A${r0} ${r0} 0 0 0 ${P(r0, l(r0) - c0 / r0)}Q${P(r0, l(r0))} ${P(r0 + c0, l(r0 + c0))}Z`; };
  let h = `<defs><radialGradient id="gP" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${RO}"><stop offset=".6" stop-color="#e9e9e5"/><stop offset=".78" stop-color="#f8f8f5"/><stop offset="1" stop-color="#fefefd"/></radialGradient><radialGradient id="gK" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${RM}"><stop offset=".2" stop-color="#1a1b1d"/><stop offset=".72" stop-color="#2c2d30"/><stop offset="1" stop-color="#45474b"/></radialGradient><linearGradient id="gC" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fefefe"/><stop offset="1" stop-color="#c4c6c9"/></linearGradient><linearGradient id="gW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070708"/><stop offset="1" stop-color="#1b1c1e"/></linearGradient></defs>`;
  for (let j = 1; j >= 0; j--) for (let i = 0; i < 5; i++) { const d = j ? seg(i, RM + 4, RO, 7, 24) : seg(i, 12, RM, 5, 11), a = (234 - 72 * i) * DEG, [x, y] = P(j ? 80 : 38, a).split(' '); h += `<g class="key ${j ? 'note' : 'chord'}${i ? '' : ' home'}" data-n="${i + j * 5}"><path class="sh" d="${d}" transform="translate(0 ${j ? 4 : 3.2})"/><path class="cap" d="${d}"/><text x="${x}" y="${(+y + 4).toFixed(1)}"></text></g>`; }
  $('#petals').innerHTML = h;
  h = `<circle class="rim" r="59" fill="#f8f8f6" stroke="rgba(0,0,0,.2)"/><circle r="56" fill="url(#gW)"/><circle r="44" fill="none" stroke="#2c2e31" stroke-width="1"/>`; for (let i = 0; i < 40; i++) { const a = i * 9 * DEG; h += `<circle class="dt" cx="${(51.5 * Math.cos(a)).toFixed(1)}" cy="${(-51.5 * Math.sin(a)).toFixed(1)}" r="1.45" fill="#44474b"/>`; }
  h += `<text y="-32.5">bright</text><text y="39.5">dark</text><text x="-35.5" y="3.5">wave</text><text x="35.5" y="3.5">wide</text><g id="cap"><g transform="scale(.86)"><ellipse cy="6" rx="23" ry="22.5" fill="rgba(0,0,0,.6)"/><circle r="23.5" fill="#9b9ea2"/><circle r="21.4" fill="none" stroke="#fafafa" stroke-width="4.4" stroke-dasharray="1.5 1.5"/><circle r="18.8" fill="url(#gC)" stroke="rgba(0,0,0,.2)"/><circle r="12.5" fill="none" stroke="rgba(0,0,0,.1)"/><circle r="3.9" fill="#df1f1a"/></g></g>`; $('#stick').innerHTML = h;
})();
/* the letters on the keys follow the mood; the wheel shows which of the six sounds is in your hands */
let faced = '', turnW = null; function face() {
  const M = E.MOODS[S.mood], i = S.syn.sound; if (faced !== M.name) { faced = M.name; document.querySelectorAll('.key').forEach(e => { const n = +e.dataset.n, t = e.querySelector('text'); t.textContent = n < 5 ? noteName(M.keys[n][0]) + (M.q[n].startsWith('min') ? 'm' : '') : noteName(E.rowNote(S.mood, n)); }); }
  const w = $('#wheel'); if (turnW == null) turnW = i; else { let d = i - ((turnW % 6) + 6) % 6; if (d > 3) d -= 6; if (d < -3) d += 6; turnW += d; } w.querySelector('.c').style.transform = `rotate(${turnW * 60}deg)`; w.querySelectorAll('circle').forEach((c, j) => c.setAttribute('fill', j === i ? '#df1f1a' : '#8f9296')); const b = w.querySelector('b'); if (b.textContent !== E.SND[i].name) { b.textContent = E.SND[i].name; w.setAttribute('aria-valuetext', b.textContent); w.setAttribute('aria-valuenow', i + 1); }
}
function pick(i) { i = ((i % 6) + 6) % 6; if (i === S.syn.sound) return; S.syn.sound = i; buzz(6); figs.forEach(f => { f.on = false; f.id = null; }); say(E.SND[i].name); for (const [id, d] of [...down]) { const n = d.n; d.v.off(E.ac.currentTime); down.delete(id); press(id, n); } ui(); save(); }
(function () { const w = $('#wheel'); let y = null, x, n0, far; w.addEventListener('pointerdown', e => { if (e.button) return; w.setPointerCapture(e.pointerId); y = e.clientY; x = e.clientX; n0 = S.syn.sound; far = 0; wake(); hush(); });
  w.addEventListener('pointermove', e => { if (y == null) return; const d = (y - e.clientY + (e.clientX - x)) / (26 * sc); far = Math.max(far, Math.abs(d)); if (far > .3) pick(n0 + Math.round(d)); }); w.addEventListener('pointerup', () => { if (y != null && far <= .3) pick(S.syn.sound + 1); y = null; }); w.addEventListener('pointercancel', () => y = null);
  w.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Enter: 1, ' ': 1 }[e.key]; if (d) { e.preventDefault(); pick(S.syn.sound + d); } }); w.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > 3 && performance.now() - (w.last || 0) > 160) { w.last = performance.now(); pick(S.syn.sound - Math.sign(e.deltaY)); } }, { passive: false }); })();
const side = on => { synth = on; dev.classList.toggle('syn', on); [...down.keys()].forEach(lift); hush(); buzz(8); if (on) { E.start(); say(E.SND[S.syn.sound].name); } fit(); ui(); (on ? $('#toball') : $('#synth')).focus({ preventScroll: true }); };
$('#synth').addEventListener('click', () => { wake(); side(true); }); $('#toball').addEventListener('click', () => side(false));
$('#sew').addEventListener('click', e => { sew = !sew; e.currentTarget.classList.toggle('on', sew); e.currentTarget.setAttribute('aria-pressed', sew); buzz(); });
const chords = () => E.duck([...down.values()].some(d => d.n < 5));
function press(id, n) { if (down.has(id)) lift(id); go(); const v = (n < 5 ? E.chordOn : E.synOn)(n, E.ac.currentTime + .003, 1, stick.x, stick.y); v.hand = true; E.mark('touch', { k: ((Math.round(E.pos()) % 32) + 32) % 32, r: n }, E.ac.currentTime, .8); if (S.mute.touch) { S.mute.touch = false; E.apply(); } down.set(id, { v, n, x: stick.x, y: stick.y, p: E.pos(), t: performance.now() }); figure(id, n); chords(); lit(); buzz(n < 5 ? 8 : 4); glow.touch = 1; }
/* sliding: a held sound glides to the next key; a struck or plucked one is played again */
function slideTo(id, n) { const d = down.get(id); if (!d || d.n === n) return; stitchOf(d); if (d.v.perc || (d.n < 5) !== (n < 5)) { d.v.off(E.ac.currentTime); d.v = (n < 5 ? E.chordOn : E.synOn)(n, E.ac.currentTime + .003, .92, stick.x, stick.y); d.v.hand = true; } else d.v.move(n); Object.assign(d, { n, p: E.pos(), t: performance.now(), x: stick.x, y: stick.y }); figure(id, n); chords(); lit(); buzz(3); }
const stitchOf = d => { if (!sew || performance.now() - d.t <= 70) return; const was = S.touch.slice(); E.stitchSyn(((Math.round(d.p) % 32) + 32) % 32, d.n, clamp(E.pos() - d.p, .5, 24), +d.x.toFixed(2), +d.y.toFixed(2), d.n < 5); sewn(was); };
function lift(id) { const d = down.get(id); if (!d) return; down.delete(id); stitchOf(d); d.v.off(E.ac.currentTime); figs.forEach(f => { if (f.id === id) { f.on = false; f.id = null; } }); chords(); lit(); ui(); save(); }
function lit() { const a = new Set([...down.values()].map(d => d.n)); document.querySelectorAll('.key').forEach(e => e.classList.toggle('dn', a.has(+e.dataset.n))); status(); }
/* where a finger is on the drawing, whatever its size */
const onFan = (e, on) => { const m = $(on || '#petals').getScreenCTM(); return { x: (e.clientX - m.e) / m.a, y: -(e.clientY - m.f) / m.d }; };
(function () { const b = $('#petals'), st = $('#stick'), at = e => { const q = onFan(e), r = Math.hypot(q.x, q.y); let a = 270 - Math.atan2(q.y, q.x) / DEG; a = ((a % 360) + 360) % 360; return { r, n: clamp(a / 72 | 0, 0, 4) + (r > RM + 2 ? 5 : 0), y: q.y }; };
  b.addEventListener('pointerdown', e => { if (e.button) return; const q = at(e); if (q.r < 9 || q.r > 112) return; b.setPointerCapture(e.pointerId); wake(); hush(); press(e.pointerId, q.n); }); b.addEventListener('pointermove', e => { if (down.has(e.pointerId)) { const q = at(e); if (q.r > 12) slideTo(e.pointerId, q.n); } }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, e => lift(e.pointerId)));
  /* it stays where you leave it, so one hand is enough; a tap brings it home */
  let id = null, ox, oy, sx, sy, t0, far; st.addEventListener('pointerdown', e => { if (e.button) return; wake(); hush(); id = e.pointerId; st.setPointerCapture(id); const q = onFan(e, '#stick'); ox = q.x; oy = q.y; sx = stick.px || 0; sy = stick.py || 0; t0 = performance.now(); far = 0; st.classList.add('held'); buzz(4); });
  st.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const q = onFan(e, '#stick'), dx = q.x - ox, dy = q.y - oy; far = Math.max(far, Math.hypot(dx, dy)); if (far > 3) lean(sx + dx / 26, sy + dy / 26); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => st.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; st.classList.remove('held'); if (far <= 3 && performance.now() - t0 < 350) { lean(0, 0); buzz(6); } }));
  const K = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }; st.addEventListener('keydown', e => { if (K[e.key]) { e.preventDefault(); lean((stick.px || 0) + K[e.key][0] * .25, (stick.py || 0) + K[e.key][1] * .25); } else if (e.key === 'Enter') lean(0, 0); }); })();
const dts = [...document.querySelectorAll('.dt')], lab = [...document.querySelectorAll('#stick text')];
function lean(x, y) { const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } const z = v => Math.abs(v) < .1 ? 0 : v; stick.px = x; stick.py = y; stick.x = z(x); stick.y = z(y); save(); $('#cap').style.transform = `translate(${(x * 24).toFixed(1)}px,${(-y * 24).toFixed(1)}px)`; const a = Math.atan2(y, x), k = Math.min(1, m); dts.forEach((e, i) => { let d = Math.abs(a - (i * 9 * DEG > Math.PI ? i * 9 * DEG - TAU : i * 9 * DEG)); if (d > Math.PI) d = TAU - d; e.setAttribute('fill', k > .1 && d < .25 + k * .55 ? '#ffffff' : '#44474b'); }); [y > .3, y < -.3, x < -.3, x > .3].forEach((v, i) => lab[i].classList.toggle('on', v));
  for (const d of down.values()) { d.v.mod(stick.x, stick.y); if (Math.hypot(stick.x, stick.y) > Math.hypot(d.x, d.y)) { d.x = stick.x; d.y = stick.y; } } }
const PC = 'asdfgqwert'; addEventListener('keyup', e => lift('pc' + e.key)); addEventListener('blur', () => [...down.keys()].forEach(lift));

/* ---------- play, mood ---------- */
const go = () => { if (!E.playing) E.play(true); ui(); };
$('#play').addEventListener('click', () => { wake(); hush(); E.start(); if (E.playing) E.play(false); else { if (!S.touch.length && !S.sound && !S.photo) { did({ touch: [] }); E.motif(); } E.play(true); } ui(); save(); });
$('#mood').addEventListener('click', () => { wake(); hush(); setMood((S.mood + 1) % E.MOODS.length); });
function setMood(m) { E.setMood(m); say(E.MOODS[m].name); buzz(); ui(); save(); }

/* ---------- LISTEN ---------- */
let rec = null; $('#listen').addEventListener('click', () => { wake(); if (mode === 'listen') return stopListen(); if (mode === 'opening' || E.busy) return; startListen(); });
async function startListen() { hush(); lv = []; try { mode = 'opening'; rec = await E.listen((p, d) => { lv.push(p); lv.dur = d; if (d >= 8) stopListen(); }); mode = 'listen'; buzz(12); toast(W.listening, 1900); ui(); } catch (e) { mode = 'ball'; ui(); noMic(); } }
async function stopListen() { if (!rec) return; const r = rec; rec = null; mode = 'ball'; buzz(12); const x = r.stop(); await wind(x, E.ac.sampleRate, true); }
async function wind(x, sr, was) {
  const h = D.hear(x, sr); if (!h) { ui(); return toast(W.quiet, 3200); } E.busy = true; ui(); toast(W.winding, 0); await wait(40); did({ sound: S.sound });
  try { const p = E.setSound(h, sr); if (was) await wait(300); go(); E.reveal(); await p; } finally { E.busy = false; } glow.sound = 1; say('Sound', B.COL.sound); hush(); ui(); save();
}
function noMic() { sheet(W.nomicT || 'listen', true); const c = $('#shC'); c.append(el('p', '', W.nomic)); const q = el('div', 'opts'); [['glass', W.glass], ['keys', W.keysS], ['water', W.water]].forEach(([k, n]) => { const b = el('button', 'pill', n); b.onclick = () => { shut(); E.start(); wind(D.found(k, E.ac.sampleRate), E.ac.sampleRate); }; q.append(b); }); const f = el('button', 'pill d', W.file); f.onclick = () => { E.start(); $('#fSound').click(); }; q.append(f); c.append(q); }
$('#fSound').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; shut(); try { const a = await E.decode(f); await wind(a.x, a.sr); } catch (x) { E.busy = false; toast(W.badfile, 3200); } });

/* ---------- LOOK ---------- */
$('#look').addEventListener('click', () => { wake(); hush(); E.start(); $('#fPhoto').click(); });
$('#fPhoto').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) photo(f); });
async function photo(f) { const u = URL.createObjectURL(f); try { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); const n = 72, c = el('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }), q = Math.min(im.naturalWidth, im.naturalHeight); g.imageSmoothingQuality = 'high'; const m = el('canvas'); m.width = m.height = 288; m.getContext('2d').drawImage(im, (im.naturalWidth - q) / 2, (im.naturalHeight - q) / 2, q, q, 0, 0, 288, 288); g.drawImage(m, 0, 0, n, n); const p = D.see(g.getImageData(0, 0, n, n).data, n); did({ photo: S.photo, mood: S.mood }); E.setPhoto(p); lk = { t: performance.now() }; E.start(); E.setMood(p.mood); go(); setTimeout(() => say(E.MOODS[S.mood].name, B.COL.photo), 2300); save(); } catch (x) { toast(W.badphoto, 3200); } finally { URL.revokeObjectURL(u); } }

/* ---------- KEEP and the SHELF ---------- */
$('#keep').addEventListener('click', async () => {
  wake(); if (E.heard() < 8) return toast(W.short, 2400); const k = E.keep(); if (!k) return toast(W.short, 2400); const d = new Date(), id = d.getTime(), name = `${E.MOODS[S.mood].name}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; buzz(20); say('Kept'); toast(W.kept(secs(k.dur)), 3000); status();
  try { const { pcm, ...rest } = k; await store.run(['pieces', 'audio'], 'readwrite', s => { s('audio').put(pcm, id); s('pieces').put({ id, name, date: id, ...rest, recipe: recipe() }); }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { toast(W.nospace, 3500); } });
let shOpen = null, live = null;
function sheet(title, low, back) { const s = $('#sheet'); endShow(); $('#shT').textContent = title; $('#shC').textContent = ''; $('#shX').textContent = W.close; $('#shB').textContent = back ? W.back : ''; $('#shB').onclick = back || null; s.classList.toggle('low', !!low); if (!s.classList.contains('on')) shOpen = document.activeElement; s.inert = false; s.classList.add('on'); $('#veil').classList.add('on'); $('#shC').scrollTop = 0; $('#shX').focus({ preventScroll: true }); }
function shut() { endShow(); const s = $('#sheet'); s.classList.remove('on'); s.inert = true; $('#veil').classList.remove('on'); if (shOpen) shOpen.focus({ preventScroll: true }); shOpen = null; }
$('#shX').onclick = shut; $('#veil').onclick = shut;
(function () { let y = null; const s = $('#sheet'); s.addEventListener('pointerdown', e => { if (e.target.closest('#shC,button')) return; y = e.clientY; s.setPointerCapture(e.pointerId); }); s.addEventListener('pointermove', e => { if (y != null) s.style.transform = `translate(-50%,${Math.max(0, e.clientY - y)}px)`; }); ['pointerup', 'pointercancel'].forEach(n => s.addEventListener(n, e => { if (y == null) return; const d = e.clientY - y; y = null; s.style.transform = ''; if (d > 90) shut(); })); })();
const thOf = r => ({ touch: r.touch, sound: r.sound && r.sound.notes, photo: r.photo && r.photo.notes });
function pose(p, t, out) { /* the ball exactly as it was at second t of a kept piece */
  const P = p.pos; let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const a = P[i] || [0, 0], b = P[i + 1] || a, u = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 0, pos = a[1] + (b[1] - a[1]) * u, r = p.recipe, tx = r.photo && (r.photo.f || (r.photo.f = Float32Array.from(r.photo.tex, v => v / 255))), N = { t: 'touch', s: 'sound', p: 'photo' }, hits = [], gl = { touch: 0, sound: 0, photo: 0 };
  for (const e of p.ev) { const q = (t - e[0]) / 1.35; if (q >= 0 && q < 1) { const th = N[e[1]]; hits.push({ th, k: e[2], r: e[3], v: e[4], a: q }); gl[th] = Math.max(gl[th], Math.pow(1 - q, 2.5) * e[4]); } }
  B.ball(out, { pos, th: thOf(r), tex: tx, texn: r.photo && r.photo.n, vol: r.vol, mute: r.mute, glow: gl, hits, level: .06, air: r.mute.air ? 0 : r.vol.air }); }
function thumb(c, p, px) { c.width = c.height = px; const q = B.make(); pose(p, p.dur * .5, q); B.paint(c.getContext('2d'), 0, 0, px, q, .2); }
$('#shelf').addEventListener('click', () => { wake(); hush(); shelf(); });
async function shelf() {
  sheet(W.shelf); const c = $('#shC'); let all = []; try { all = (await store.run('pieces', 'readonly', s => s.getAll())) || []; } catch (e) {} all.sort((a, b) => b.id - a.id);
  if (!all.length) { const e = el('div', 'empty'); e.append(el('p', '', W.empty)); c.append(e); } else { const g = el('div', 'grid'); all.forEach(p => { const b = el('button', 'it'), k = el('canvas'); b.append(k, el('b', '', p.name), el('span', '', `${new Date(p.date).toLocaleDateString([], { day: 'numeric', month: 'short' })} · ${secs(p.dur)}`)); b.onclick = () => piece(p); g.append(b); setTimeout(() => thumb(k, p, 330), 0); }); c.append(g); }
  const f = el('div', 'foot'), a = el('button', 'pill', W.aboutB); a.onclick = about; f.append(a); c.append(f);
}
function about() { sheet(W.about, false, shelf); const c = $('#shC'), d = el('div', 'phi'); W.phi.forEach(([a, b]) => { const p = el('p'); p.append(el('b', '', a), b); d.append(p); }); const f = el('div', 'foot'), b = el('button', 'pill', W.privacy); b.onclick = secret; f.append(b); c.append(d, el('p', 'small', W.credit), f); }
function secret() { sheet(W.privacy, false, about); const c = $('#shC'); W.priv.forEach(t => c.append(el('p', 'para', t))); }
/* playing back a kept piece */
function endShow() { if (!live) return; const l = live; live = null; cancelAnimationFrame(l.raf); if (l.src) try { l.src.stop(); } catch (e) {} if (l.mr && l.mr.state !== 'inactive') { l.cancel = true; l.mr.stop(); } }
function audioOf(p) { const n = p.pcm.length / 2, b = E.ac.createBuffer(2, n, p.sr), L = b.getChannelData(0), R = b.getChannelData(1); for (let i = 0; i < n; i++) { L[i] = p.pcm[i * 2] / 32767; R[i] = p.pcm[i * 2 + 1] / 32767; } return b; }
function piece(p) {
  sheet(W.shelf, false, shelf); const c = $('#shC'), big = el('div', 'big'), k = el('canvas'), nm = el('input', 'name'), bar = el('div', 'bar'), fill = el('i'), act = el('div', 'act'); big.append(k); bar.append(fill); nm.value = p.name; nm.maxLength = 40; nm.setAttribute('aria-label', 'Name'); nm.onchange = () => { p.name = nm.value.trim() || p.name; nm.value = p.name; put(p); }; nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') nm.blur(); };
  const got = p.pcm ? Promise.resolve() : store.run('audio', 'readonly', s => s.get(p.id)).then(x => { p.pcm = x; }).catch(() => {});
  const put = q => { const { pcm, ...m } = q, z = { ...m, recipe: { ...q.recipe, photo: q.recipe.photo && { tex: q.recipe.photo.tex, n: q.recipe.photo.n, notes: q.recipe.photo.notes } } }; return store.run('pieces', 'readwrite', s => s.put(z)).catch(() => {}); };
  thumb(k, p, 640); const B1 = el('button', 'pill r', W.playB), B2 = el('button', 'pill d', W.clip), B3 = el('button', 'pill', W.share), B4 = el('button', 'pill', W.openB), B5 = el('button', 'pill', W.del); act.append(B1, B2, B3, B4, B5);
  c.append(big, nm, el('p', 'meta', `${new Date(p.date).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })} · ${secs(p.dur)}`), bar, act); const kg = k.getContext('2d'), q = B.make();
  const stop = () => { endShow(); B1.textContent = W.playB; fill.style.width = '0'; };
  B1.onclick = async () => { if (live) return stop(); E.start(); if (E.playing) { E.play(false); ui(); } await got; if (live || !p.pcm || !k.isConnected) return; const s = E.ac.createBufferSource(); s.buffer = audioOf(p); s.connect(E.ac.destination); const at = E.ac.currentTime + .05; s.start(at); const l = live = { src: s }; B1.textContent = W.stopB; const f = () => { if (live !== l) return; const t = E.ac.currentTime - at; B.dim(q, .8); pose(p, Math.max(0, t), q); B.paint(kg, 0, 0, 640, q, .2); fill.style.width = clamp(t / p.dur * 100, 0, 100) + '%'; if (t > p.dur) return stop(); l.raf = requestAnimationFrame(f); }; f(); };
  B2.onclick = async () => { E.start(); await got; if (p.pcm) clip(p, B2, fill, stop); }; B3.onclick = async () => { B3.disabled = true; B3.textContent = W.enc; await got; await wait(30); const r = await giveSound(p); B3.disabled = false; B3.textContent = r || W.share; setTimeout(() => B3.textContent = W.share, 1800); };
  B4.onclick = () => { shut(); if (E.playing) E.play(false); did(all()); use(p.recipe); E.start(); E.apply(); E.setMood(S.mood); E.play(true); toast(W.opened, 2600); point(); ui(); save(); };
  B5.onclick = async () => { if (B5.dataset.s) { await store.run(['pieces', 'audio'], 'readwrite', s => { s('pieces').delete(p.id); s('audio').delete(p.id); }).catch(() => {}); shelf(); } else { B5.dataset.s = 1; B5.textContent = W.del2; B5.classList.add('r'); setTimeout(() => { delete B5.dataset.s; B5.textContent = W.del; B5.classList.remove('r'); }, 3000); } };
}
/* ---------- handing files over ---------- */
const clean = s => s.replace(/[:.]/g, ' ').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ +/g, ' ').trim() || 'temari';
const claudeDl = async () => { try { return window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { return null; } };
async function give(blob, name) { if (phone) { try { await ask('open', { name }); for (let o = 0; o < blob.size; o += 1500000) { const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob.slice(o, o + 1500000)); }); await ask('write', { data: u.slice(u.indexOf(',') + 1) }); } return await ask('share') ? W.saved : ''; } catch (e) { return W.failed; } }
  const dl = await claudeDl(); if (dl) { try { await dl.save({ filename: name, data: blob }); return W.saved; } catch (e) { return e && e.code === 'declined' ? '' : W.failed; } }
  const f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [f] }); return W.saved; } catch (e) { if (e.name === 'AbortError') return ''; } } const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return W.saved; }
function wav(p) { const n = p.pcm.length * 2, h = new DataView(new ArrayBuffer(44)), w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); h.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, p.sr, true); h.setUint32(28, p.sr * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, n, true); return new Blob([h, p.pcm], { type: 'audio/wav' }); }
async function giveSound(p) { const n = 'Temari - ' + clean(p.name); if (await claudeDl()) { /* the Claude preview does not hand over WAV files, so it gets an MP3 */ try { if (!window.lamejs) await new Promise((ok, no) => { const s = el('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); const enc = new lamejs.Mp3Encoder(2, p.sr, 192), out = [], m = p.pcm.length / 2, L = new Int16Array(1152), R = new Int16Array(1152); for (let i = 0; i < m; i += 1152) { const k = Math.min(1152, m - i); for (let j = 0; j < k; j++) { L[j] = p.pcm[(i + j) * 2]; R[j] = p.pcm[(i + j) * 2 + 1]; } const b = enc.encodeBuffer(L.subarray(0, k), R.subarray(0, k)); if (b.length) out.push(new Uint8Array(b)); if (i % (1152 * 200) === 0) await wait(0); } out.push(new Uint8Array(enc.flush())); return give(new Blob(out, { type: 'audio/mpeg' }), n + '.mp3'); } catch (e) { return W.failed; } } return give(wav(p), n + '.wav'); }

/* ---------- a vertical video of the piece, made on the phone ---------- */
const plateArt = (() => { let c = null; return () => { if (c) return c; c = el('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d'); let l = g.createLinearGradient(0, 0, 0, 1920); l.addColorStop(0, '#eceded'); l.addColorStop(.5, '#d5d7d9'); l.addColorStop(1, '#bfc2c5'); g.fillStyle = l; g.fillRect(0, 0, 1080, 1920); const r = D.rng(8); for (let i = 0; i < 90000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.05)'; g.fillRect(r() * 1080, r() * 1920, 1.6, 1.6); }
  g.fillStyle = '#1c1d1f'; g.textBaseline = 'alphabetic'; g.font = '800 118px Doto'; g.fillText('temari', 74, 318); g.fillStyle = '#df1f1a'; g.font = '800 37px Doto'; g.fillText('pocket ambient instrument', 80, 376); for (let y = 0; y < 6; y++) for (let x = 0; x < 13; x++) { g.fillStyle = '#121314'; g.beginPath(); g.arc(700 + x * 25, 240 + y * 25, 7.4, 0, TAU); g.fill(); }
  const box = (x, y, w, h, q) => { g.beginPath(); g.roundRect(x, y, w, h, q); }; g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 26; g.shadowOffsetY = 10; l = g.createLinearGradient(0, 440, 300, 1560); l.addColorStop(0, '#fdfdfc'); l.addColorStop(1, '#dedfe0'); g.fillStyle = l; box(58, 440, 964, 1090, 74); g.fill(); g.restore(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; box(58, 440, 964, 1090, 74); g.stroke();
  g.save(); g.translate(540, 936); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = '#c9cbcd'; g.beginPath(); g.arc(0, 0, 452, 0, TAU); g.fill(); g.restore(); g.save(); g.translate(540, 936); for (let i = 0; i < 240; i++) { g.rotate(TAU / 240); g.fillStyle = i % 2 ? '#f6f6f6' : '#a9acaf'; g.fillRect(-3.4, -452, 5, 30); } g.restore(); g.fillStyle = '#f8f8f6'; g.beginPath(); g.arc(540, 936, 423, 0, TAU); g.fill(); g.fillStyle = '#070708'; g.beginPath(); g.arc(540, 936, 414, 0, TAU); g.fill(); return c; }; })();
function clipFrame(g, p, t, q) { g.drawImage(plateArt(), 0, 0); B.dim(q, .8); pose(p, t, q); B.paint(g, 128, 524, 824, q, .22); g.textBaseline = 'alphabetic'; g.fillStyle = '#1c1d1f'; g.font = '800 42px Doto'; g.textAlign = 'center'; g.fillText(p.name.toUpperCase().slice(0, 34), 540, 1484); g.textAlign = 'left'; }
async function clip(p, btn, fill, done) {
  const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'], ty = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t)), c = el('canvas'); if (!ty || !c.captureStream) { const m = el('p', 'meta', W.noclip); btn.replaceWith(m); return; }
  endShow(); E.start(); if (E.playing) { E.play(false); ui(); } btn.disabled = true; btn.textContent = W.making; c.width = 1080; c.height = 1920; const g = c.getContext('2d'), q = B.make(); try { await Promise.all([document.fonts.load('800 118px Doto'), document.fonts.load('800 42px Doto')]); } catch (e) {}
  const len = Math.min(30, p.dur), from = p.dur - len, ds = E.ac.createMediaStreamDestination(), s = E.ac.createBufferSource(), v = E.ac.createGain(); s.buffer = audioOf(p); s.connect(v); v.connect(ds); v.connect(E.ac.destination); clipFrame(g, p, from, q); const vs = c.captureStream(30), mr = new MediaRecorder(new MediaStream([...vs.getVideoTracks(), ...ds.stream.getAudioTracks()]), { mimeType: ty, videoBitsPerSecond: 9e6, audioBitsPerSecond: 192000 }), parts = [], l = live = { src: s, mr }; mr.ondataavailable = e => e.data.size && parts.push(e.data);
  mr.onstop = () => { if (l.cancel) return; done(); const b = new Blob(parts, { type: ty.split(';')[0] }); btn.disabled = false; btn.textContent = W.saveclip; btn.onclick = async () => { const r = await give(b, 'Temari - ' + clean(p.name) + (ty.startsWith('video/mp4') ? '.mp4' : '.webm')); btn.textContent = r || W.saveclip; setTimeout(() => btn.textContent = W.saveclip, 1800); }; };
  mr.start(1000); const at = E.ac.currentTime + .12; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(1, at + (from > 0 ? 1 : .05)); s.start(at, from); let last = 0; const f = () => { if (live !== l) return; const t = E.ac.currentTime - at; fill.style.width = clamp(t / len * 100, 0, 100) + '%'; const n = performance.now(); if (n - last > 30) { last = n; clipFrame(g, p, from + clamp(t, 0, len), q); } if (t >= len) { mr.stop(); return; } l.raf = requestAnimationFrame(f); }; f();
}

/* ---------- help: touch anything to learn it ---------- */
$('#help').addEventListener('click', () => { wake(); const on = dev.classList.toggle('help'); $('#help').setAttribute('aria-pressed', on); if (on) toast(W.hq[1], 0, W.hq[0]); else hush(); });
function helper(e) { if (!dev.classList.contains('help') || e.target.closest('#help')) return; const n = e.target.closest('[data-h]'); if (!e.target.closest('#dev')) return; e.stopPropagation(); e.preventDefault(); if (e.type !== 'pointerdown' || !n) return; const k = n.dataset.h, w = W[k === 'shelf' ? 'sh' : k]; if (w) toast(w[1], 0, w[0]); }
['pointerdown', 'click'].forEach(t => addEventListener(t, helper, true));

/* ---------- keyboard ---------- */
addEventListener('keydown', e => { if (!e.target.matches('input') && e.key.toLowerCase() === 'z' && !e.shiftKey && !$('#sheet').classList.contains('on')) { e.preventDefault(); return undo(); } if (e.target.matches('input') || e.metaKey || e.ctrlKey) return; if (e.key === 'Escape') { if ($('#sheet').classList.contains('on')) shut(); else if (dev.classList.contains('help')) $('#help').click(); return; } if ($('#sheet').classList.contains('on')) return; if (e.key === ' ' && !e.target.matches('button')) { e.preventDefault(); $('#play').click(); } else if (+e.key >= 1 && +e.key <= 6) { wake(); E.start(); setMood(+e.key - 1); } else if (synth && PC.includes(e.key)) { if (!e.repeat) { wake(); press('pc' + e.key, PC.indexOf(e.key)); } } else if (e.key === 'k') $('#keep').click(); else if (e.key === 'l') $('#listen').click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else awake(); if (!document.hidden && E.ac && E.playing && E.ac.state !== 'running') E.ac.resume(); });
document.addEventListener('contextmenu', e => { if (!e.target.matches('input')) e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault());

/* ---------- begin ---------- */
(async function () {
  const h = new Date().getHours(); S.mood = h < 6 ? 2 : h < 11 ? 0 : h < 16 ? 5 : h < 19 ? 1 : h < 23 ? 3 : 2; S.syn.sound = E.MOODS[S.mood].syn; /* it opens in the mood of the hour */
  try { const r = await store.run('state', 'readonly', s => s.get('now')); if (r && !E.ac) { use(r); if (S.touch.length || S.sound || S.photo) touched = true; recall(); } } catch (e) {} loaded = true; fit(); ui(); addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe($('#stage')); requestAnimationFrame(frame); setTimeout(E.ready, 120);
  const framed = window.self !== window.top; if (!framed && /^https?:$/.test(location.protocol)) { const l = el('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; const i = el('link'); i.rel = 'apple-touch-icon'; i.href = 'icon-180.png'; document.head.append(l, i); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
addEventListener('pagehide', flush);
window.__T = { past, undo, photo, wind, setMood, ui, S, clipFrame, say, pose, store };
})();
