/* Temari · engine.js
   A ball that turns. Notes are stitches on it; each one sounds when it passes the front.
   Three threads of different lengths (32, 40 and 48 stitches) share one pulse, so they take
   480 steps, several minutes, to line up again. */
(function () {
'use strict';
const D = window.DSP, { clamp } = D;
const MOODS = [
  { name: 'Dawn',  root: 62, scale: [0, 2, 4, 7, 9],  inst: 'bell',    eye: 'breath',  tex: 'wind',  tg: .22, chords: [[50, 57, 61, 64, 66], [43, 50, 57, 59, 66], [47, 54, 57, 62, 66], [45, 52, 59, 61, 64]],
    syn: 0, acc: '#', keys: [[50, 57, 61, 64, 66], [52, 59, 62, 67, 69], [54, 57, 61, 64, 69], [45, 52, 59, 61, 64], [47, 54, 57, 62, 66]], q: ['maj9', 'min7', 'min7', 'add9', 'min7'] },
  { name: 'Kyoto', root: 62, scale: [0, 1, 5, 7, 8],  inst: 'koto',    eye: 'breath',  tex: 'drops', tg: .3,  chords: [[50, 57, 62, 67], [43, 50, 55, 58, 62], [51, 58, 62, 67], [45, 50, 57, 62, 67]],
    syn: 3, acc: 'b', keys: [[50, 57, 62, 67, 69], [51, 58, 62, 67, 70], [43, 50, 58, 62, 69], [45, 55, 62, 67, 70], [46, 53, 57, 62, 67]], q: ['sus4', 'maj7', 'min9', 'sus4', 'maj7'] },
  { name: 'Rain',  root: 57, scale: [0, 3, 5, 7, 10], inst: 'tine',    eye: 'glass',   tex: 'rain',  tg: .3,  chords: [[45, 52, 55, 60, 64], [41, 48, 57, 60, 64], [48, 55, 62, 64, 67], [40, 47, 55, 62, 67]],
    syn: 1, acc: '#', keys: [[45, 52, 60, 67, 71], [48, 55, 62, 64, 71], [50, 57, 60, 65, 69], [52, 59, 62, 67, 69], [43, 55, 59, 62, 69]], q: ['min9', 'maj9', 'min7', 'min7', 'add9'] },
  { name: 'Dusk',  root: 53, scale: [0, 2, 4, 7, 9],  inst: 'kalimba', eye: 'tine',    tex: 'wind',  tg: .16, chords: [[41, 48, 57, 64, 67], [50, 53, 57, 60, 64], [46, 53, 57, 60, 62], [48, 53, 58, 62, 67]],
    syn: 0, acc: 'b', keys: [[41, 48, 57, 64, 67], [43, 50, 58, 65, 69], [45, 52, 60, 64, 67], [48, 55, 58, 62, 65], [50, 57, 60, 64, 65]], q: ['maj9', 'min9', 'min7', 'sus9', 'min9'] },
  { name: 'Snow',  root: 64, scale: [0, 2, 5, 7, 9],  inst: 'glass',   eye: 'bell',    tex: 'wind',  tg: .3,  chords: [[52, 59, 64, 66, 71], [45, 52, 59, 61, 68], [42, 54, 57, 61, 64], [47, 54, 59, 61, 64]],
    syn: 2, acc: '#', keys: [[52, 59, 64, 66, 71], [54, 57, 61, 64, 68], [45, 52, 59, 61, 68], [47, 54, 61, 64, 69], [49, 56, 59, 64, 66]], q: ['add9', 'min9', 'maj9', 'sus9', 'min7'] },
  { name: 'Sea',   root: 60, scale: [0, 3, 5, 7, 10], inst: 'mallet',  eye: 'breath',  tex: 'sea',   tg: .42, chords: [[48, 55, 58, 63, 67], [44, 51, 60, 63, 67], [39, 51, 55, 62, 65], [46, 53, 58, 60, 65]],
    syn: 0, acc: 'b', keys: [[48, 58, 63, 67, 74], [51, 58, 62, 65, 67], [41, 51, 56, 60, 67], [43, 50, 58, 62, 65], [46, 53, 60, 62, 67]], q: ['min9', 'maj9', 'min9', 'min7', 'add9'] }
];
const ROWS = 12, LEN = { touch: 32, sound: 40, photo: 48 }, KEEP = 180;
const rowNote = (mood, r) => { const M = MOODS[mood]; return M.root + 12 * Math.floor(r / 5) + M.scale[(r % 5 + 5) % 5]; };
const chordSteps = T => 32 * Math.max(1, Math.round(16 / T)); // a chord lasts about one slow turn

const S = {
  mood: 0, turn: .55, space: .5, warm: .35, calm: .3,
  vol: { air: .7, touch: .8, sound: .75, photo: .7 }, mute: { air: false, touch: false, sound: false, photo: false },
  syn: { sound: 0, shape: .42, open: .5, slow: .3 }, touch: [], sound: null, photo: null
};
const E = {
  S, MOODS, ROWS, LEN, KEEP, rowNote, ac: null, playing: false, fx: [], log: [], poslog: [], level: 0, chord: 0,
  A: { t: 0, p: 0, v: 1.6 }, next: 1, nextChord: 0, onstop: null, busy: false
};
const N = {}; let cache = new Map(), air = [], bed = null, texSrc = null, beds = [], hits = [], job = 0, ring = null, timer = 0;

const period = () => 48 * Math.pow(.2, S.turn);
E.period = period;
E.pos = () => { if (!E.ac) return E.A.p; if (!E.playing) return E.A.p; return E.A.p + Math.max(0, E.ac.currentTime - E.A.t) * E.A.v; };

function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} }
function stereo(L, R) { const b = E.ac.createBuffer(2, L.length, E.ac.sampleRate); b.getChannelData(0).set(L); b.getChannelData(1).set(R); return b; }
function mono(x, sr) { const b = E.ac.createBuffer(1, x.length, sr || E.ac.sampleRate); b.getChannelData(0).set(x); return b; }

async function makeTap(ch, cb) {
  const ac = E.ac;
  if (N.worklet === undefined) { try { await ac.audioWorklet.addModule(new URL('js/tap.js', document.baseURI).href); N.worklet = true; } catch (e) { N.worklet = false; } }
  let n; if (N.worklet) { n = new AudioWorkletNode(ac, 'tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }); n.port.onmessage = e => cb(e.data[0], e.data[1]); }
  else { n = ac.createScriptProcessor(4096, 2, 2); n.onaudioprocess = e => cb(e.inputBuffer.getChannelData(0), e.inputBuffer.getChannelData(1)); }
  const z = ac.createGain(); z.gain.value = 0; n.connect(z); z.connect(ac.destination); return n;
}

/* the slow sums are done before the first touch, so the first note answers at once */
const early = new Map(); let ESR = 48000; try { ESR = +localStorage.getItem('temari5rate') || ESR; } catch (e) {} /* the rate of this device, learnt the first time */
E.ready = async function () { if (E.ac) return; early.set('room', D.room(ESR, 6.5, 1.15)); for (const r of [5, 6, 7, 4, 8, 3, 9, 2, 10, 1, 11, 0]) { await rest(); if (E.ac) return; const k = MOODS[S.mood].inst, m = rowNote(S.mood, r); early.set(k + m, D.note(k, m, ESR)); } };
const soon = (k, sr) => sr === ESR && early.get(k);

/* what is remembered is only what was heard: a clock that stops when the recording does */
let cuts = [], offAt = 0;
const rolling = on => { const t = E.ac.currentTime; if (on) { if (offAt != null) { cuts.push([offAt, t - offAt]); offAt = null; } } else if (offAt == null) offAt = t; };
const rolled = t => { let s = t; for (const [a, l] of cuts) if (t > a) s -= Math.min(l, t - a); return offAt != null && t > offAt ? s - (t - offAt) : s; };

/* ---------- start: must be called from a touch ---------- */
E.start = function () {
  if (E.ac) { if (E.ac.state !== 'running') E.ac.resume(); return; }
  session('playback');
  const ac = E.ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }), G = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  ac.resume(); const sr = ac.sampleRate; try { localStorage.setItem('temari5rate', sr); } catch (e) {}
  N.mix = G(1); N.rin = G(1); N.ein = G(1);
  /* room */
  N.rv = ac.createConvolver(); N.rv.normalize = false; N.rout = G(.5); N.rin.connect(N.rv); N.rv.connect(N.rout);
  { const r = soon('room', sr) || D.room(sr, 6.5, 1.15); early.delete('room'); N.rv.buffer = stereo(r[0], r[1]); }
  /* echo: two sides, each repeat darker */
  const dl = ac.createDelay(3), dr = ac.createDelay(3), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), fb = G(.44), pl = ac.createStereoPanner(), pr = ac.createStereoPanner(); f1.frequency.value = 2300; f2.type = 'highpass'; f2.frequency.value = 260; pl.pan.value = -.7; pr.pan.value = .7;
  N.ein.connect(dl); dl.connect(f1); f1.connect(f2); f2.connect(pl); f2.connect(dr); dr.connect(pr); dr.connect(fb); fb.connect(dl); N.dl = dl; N.dr = dr; N.eout = G(.2); pl.connect(N.eout); pr.connect(N.eout); { const s = G(.35); N.eout.connect(s); s.connect(N.rin); }
  /* tape: slow wow, a touch of flutter, soft saturation, fewer highs, a little breath */
  N.wow = ac.createDelay(.1); N.wow.delayTime.value = .012; N.wowG = G(0); N.flG = G(0); [[.43, N.wowG], [5.7, N.flG]].forEach(([f, g]) => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(g); g.connect(N.wow.delayTime); o.start(); });
  N.sat = ac.createWaveShaper(); { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; c[i] = Math.tanh(1.25 * x) / Math.tanh(1.25); } N.sat.curve = c; }
  N.drive = G(1); N.undrive = G(1); N.lp = ac.createBiquadFilter(); N.lp.Q.value = .4; N.low = ac.createBiquadFilter(); N.low.type = 'lowshelf'; N.low.frequency.value = 240;
  N.mix.connect(N.wow); N.rout.connect(N.wow); N.eout.connect(N.wow); N.wow.connect(N.drive); N.drive.connect(N.sat); N.sat.connect(N.undrive); N.undrive.connect(N.lp); N.lp.connect(N.low);
  { const h = new Float32Array(sr * 3), r = D.rng(5); for (let i = 0; i < h.length; i++) h[i] = r() * 2 - 1; D.filt(h, 'bp', 3600, .4, sr); const s = ac.createBufferSource(); s.buffer = mono(h); s.loop = true; N.hiss = G(0); s.connect(N.hiss); N.hiss.connect(N.low); s.start(); }
  /* glue + safety */
  const c = ac.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 2; c.attack.value = .03; c.release.value = .4; c.knee.value = 12;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .15; lim.knee.value = 2;
  N.fade = G(0); N.low.connect(c); c.connect(N.fade); N.pre = G(.88); N.fade.connect(N.pre); N.pre.connect(lim); N.out = G(.92); lim.connect(N.out); N.out.connect(ac.destination);
  N.an = ac.createAnalyser(); N.an.fftSize = 1024; N.out.connect(N.an); N.anb = new Float32Array(1024);
  /* threads */
  [['air', .55, 0], ['touch', .5, .5], ['sound', .6, .35], ['photo', .7, .25]].forEach(([k, r, e]) => { const b = G(0), rs = G(r), es = G(e); b.connect(N.mix); b.connect(rs); rs.connect(N.rin); b.connect(es); es.connect(N.ein); N[k] = b; });
  N.syn = G(.9); N.synb = G(0); { const q = (t, f, g) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.gain.value = g || 0; b.Q.value = .6; return b; }, c = [q('highpass', 22), q('lowshelf', 210, -1), q('highshelf', 2600, 2)]; N.syn.connect(c[0]); c[0].connect(c[1]); c[1].connect(c[2]); c[2].connect(N.synb); } /* room for a phone's small speaker */ N.synb.connect(N.mix); { const a = G(.62), b = G(.2); N.synb.connect(a); a.connect(N.rin); N.synb.connect(b); b.connect(N.ein); }
  N.chin = G(1); [[.0105, .53, .0026, -.85], [.0152, .71, -.0031, .85], [.0207, .37, .0034, 0]].forEach(([d, f, a, p]) => { const q = ac.createDelay(.06), o = ac.createOscillator(), m = G(a), pn = ac.createStereoPanner(); q.delayTime.value = d; o.frequency.value = f; o.connect(m); m.connect(q.delayTime); o.start(); pn.pan.value = p; N.chin.connect(q); q.connect(pn); pn.connect(N.syn); });
  { const h = new Float32Array(sr), r = D.rng(9); for (let i = 0; i < sr; i++) h[i] = r() * 2 - 1; N.noise = mono(h); }
  N.sa = ac.createAnalyser(); N.sa.fftSize = 2048; N.syn.connect(N.sa); N.vib = ac.createOscillator(); N.vib.frequency.value = 5.1; N.vib.start();
  N.airlp = ac.createBiquadFilter(); N.airlp.frequency.value = 900; N.airlp.Q.value = .3; { const g = N.pad = G(.3); N.airlp.connect(g); g.connect(N.air); } N.texG = G(0); N.texG.connect(N.air);
  /* the last three minutes are always remembered */
  ring = { L: new Int16Array(KEEP * sr), R: new Int16Array(KEEP * sr), w: 0, n: 0 };
  makeTap(2, (l, r) => { if (!E.playing || E.hush) return; const { L, R } = ring, m = L.length; let w = ring.w; for (let i = 0; i < l.length; i++) { L[w] = clamp(l[i], -1, 1) * 32767; R[w] = clamp(r[i], -1, 1) * 32767; if (++w === m) w = 0; } ring.w = w; ring.n = Math.min(m, ring.n + l.length); }).then(n => { N.tap = n; N.out.connect(n); });
  E.apply(true); prepare(); timer = setInterval(tick, 30);
};

E.apply = function (now) {
  if (!E.ac) return; const t = E.ac.currentTime, set = (p, v, k = .08) => now ? p.setValueAtTime(v, t) : p.setTargetAtTime(v, t, k);
  const s = S.space, w = S.warm;
  set(N.rout.gain, .1 + 1.15 * s * s + .25 * s); set(N.eout.gain, .5 * s * s + .08 * s); set(N.mix.gain, 1 - .22 * s);
  const st = period() / 32; set(N.dl.delayTime, clamp(st * 1.5, .25, 1.6), .4); set(N.dr.delayTime, clamp(st, .2, 1.2), .4);
  set(N.wowG.gain, .00085 * w * w); set(N.flG.gain, .000028 * w); const dr = 1 + 1.5 * w * w; set(N.drive.gain, dr); set(N.undrive.gain, 1 / (1 + (dr - 1) * .72)); set(N.lp.frequency, 17500 * Math.pow(.21, w), .1); set(N.low.gain, 1.5 + 2.6 * w); set(N.hiss.gain, .0042 * w * w);
  ['air', 'touch', 'sound', 'photo'].forEach(k => set(N[k].gain, S.mute[k] ? 0 : Math.pow(S.vol[k], 1.6) * 1.25, .12)); set(N.synb.gain, S.mute.touch ? 0 : Math.pow(S.vol.touch, 1.6) * 1.25, .12);
};

/* ---------- preparing sounds, a little at a time so nothing stutters ---------- */
const rest = () => new Promise(r => setTimeout(r, 0));
function buf(kind, m) { const k = kind + m; let b = cache.get(k); if (!b) { b = mono(soon(k, E.ac.sampleRate) || D.note(kind, m, E.ac.sampleRate)); early.delete(k); cache.set(k, b); } return b; }
async function prepare() { E.prep = true; try { await prepareAll(); } finally { E.prep = false; } }
async function prepareAll() {
  const id = ++job, M = MOODS[S.mood], sr = E.ac.sampleRate; cache = new Map([...cache].filter(([k]) => k.startsWith(M.inst) || k.startsWith(M.eye)));
  for (const r of [5, 6, 7, 4, 3, 8, 2, 9, 1, 10, 0, 11]) { buf(M.inst, rowNote(S.mood, r)); await rest(); if (id !== job) return; }
  if (S.photo) for (const n of S.photo.notes) { buf(M.eye, rowNote(S.mood, n.r)); await rest(); if (id !== job) return; }
  const tx = D.texture(M.tex, sr); await rest(); if (id !== job) return;
  { const s = E.ac.createBufferSource(), g = E.ac.createGain(), t = E.ac.currentTime; s.buffer = stereo(tx[0], tx[1]); s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(M.tg, t + 4); s.connect(g); g.connect(N.air); s.start(); if (texSrc) { texSrc.g.gain.setTargetAtTime(0, t, 1.2); texSrc.s.stop(t + 7); } texSrc = { s, g }; }
  if (S.sound && !(tunedTo && tunedTo[0] === S.sound && tunedTo[1] === S.mood)) await tune(id);
}
/* put the recording in tune with this mood: one ringing bed per chord, one struck note per event */
let tunedTo = null;
async function tune(id) {
  const q = S.sound, M = MOODS[S.mood], sr = E.ac.sampleRate, nb = [], nh = []; let y = q.y; if (q.sr !== sr) y = resample(y, q.sr, sr);
  for (const n of q.notes) { nh.push(mono(D.struck(y, sr, Math.min(y.length - 64, n.at * sr / q.sr | 0), rowNote(S.mood, n.r), q.pitch))); await rest(); if (id !== job) return; }
  for (const c of M.chords) { const up = c.slice(-4).map(m => m < 55 ? m + 12 : m), b = D.tuned(y, sr, up, 9); nb.push(stereo(b[0], b[1])); await rest(); if (id !== job) return; }
  hits = nh; beds = nb; tunedTo = [q, S.mood]; if (E.playing) startBed(E.ac.currentTime + .05);
}
function resample(x, a, b) { const n = x.length * b / a | 0, y = new Float32Array(n), k = a / b; for (let i = 0; i < n; i++) { const p = i * k, j = p | 0, u = p - j; y[i] = x[j] * (1 - u) + (x[j + 1] || 0) * u; } return y; }

/* ---------- voices ---------- */
function hit(b, t, g, pan, bus, rate) { const s = E.ac.createBufferSource(), v = E.ac.createGain(), p = E.ac.createStereoPanner(); s.buffer = b; if (rate) s.playbackRate.value = rate; v.gain.value = g; p.pan.value = pan; s.connect(v); v.connect(p); p.connect(bus); s.start(t); s.onended = () => { p.disconnect(); }; }
function stopAir(t, r) { air.forEach(v => { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, r); v.o.forEach(o => o.stop(t + r * 6)); }); air = []; }
function startAir(t) {
  const c = MOODS[S.mood].chords[E.chord % 4]; stopAir(t, 1.7);
  c.forEach((m, j) => { const g = E.ac.createGain(), p = E.ac.createStereoPanner(), f = D.mtof(m), o = []; p.pan.value = j ? (j % 2 ? -1 : 1) * (.2 + .13 * j) : 0; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime((j ? .062 : .14) * Math.pow(200 / f, .22), t + .02 * j, 1.5 + .25 * j);
    [['triangle', 1, -5, 1], ['triangle', 1, 5, 1], ['sawtooth', 1, 2 + j, .17], ['sine', 2, 0, .22]].forEach(([ty, mu, d, l]) => { const x = E.ac.createOscillator(), a = E.ac.createGain(); x.type = ty; x.frequency.value = f * mu; x.detune.value = d; a.gain.value = l; x.connect(a); a.connect(g); x.start(t); o.push(x); });
    g.connect(p); p.connect(N.airlp); air.push({ g, o }); });
}
function startBed(t) {
  if (bed) { bed.g.gain.cancelScheduledValues(t); bed.g.gain.setTargetAtTime(0, t, 1.4); bed.s.stop(t + 8); bed = null; }
  if (!beds.length || !S.sound) return; const s = E.ac.createBufferSource(), g = E.ac.createGain(); s.buffer = beds[E.chord % 4]; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(.2, t, 1.3); s.connect(g); g.connect(N.sound); s.start(t, Math.random() * 6); bed = { s, g };
}

/* ---------- the turning ---------- */
function tick() {
  const ac = E.ac, now = ac.currentTime; if (!E.playing) return;
  const tv = 32 / period(); if (Math.abs(tv - E.A.v) > 1e-4) { const p = E.pos(); E.A = { t: now, p, v: E.A.v + (tv - E.A.v) * .12 }; }
  const ahead = document.hidden ? 1.6 : E.prep ? .5 : .13; N.airlp.frequency.setTargetAtTime(620 + (1 - S.calm * .6) * 900 * (.55 + .45 * Math.sin(now * .21)), now, .6);
  for (let g = 0; g < 200; g++) { const tn = E.A.t + (E.next - E.A.p) / E.A.v; if (tn > now + ahead) break; step(E.next, Math.max(tn, now + .004)); E.next++; }
  const old = rolled(now) - KEEP - 5; while (E.log.length && rolled(E.log[0].t) < old) E.log.shift(); if (!E.poslog.length || now - E.poslog[E.poslog.length - 1][0] > .4) { E.poslog.push([now, E.pos()]); if (E.poslog.length > KEEP * 3) E.poslog.shift(); }
}
function step(n, t) {
  if (n >= E.nextChord) { E.nextChord = n + chordSteps(period()); if (n > 0) E.chord = (E.chord + 1) % 4; startAir(t); startBed(t); }
  for (const th of ['touch', 'sound', 'photo']) {
    if (S.mute[th]) continue; const list = th === 'touch' ? S.touch : S[th] && S[th].notes; if (!list) continue; const k = n % LEN[th];
    for (let i = 0; i < list.length; i++) { const q = list[i]; if (q.k !== k || q.skip > n) continue; if (Math.random() > 1 - (th === 'touch' ? .5 * S.calm * S.calm : .62 * S.calm)) continue; /* your own notes nearly always come back */ sing(th, i, q, t + Math.random() * .022, .55 + Math.random() * .3); }
  }
}
function sing(th, i, q, t, v) {
  if (q.s) { const d = Math.max(.12, q.d / E.A.v); (q.c ? E.chordOn(q.r, t, v * .92, q.x, q.y, q.v) : E.synOn(q.r, t, v, q.x, q.y, q.v)).off(t + d); mark(th, q, t, v); return; }
  const M = MOODS[S.mood], pan = (Math.random() - .5) * .5; let b;
  if (th === 'sound') { b = hits[i]; if (!b) return; hit(b, t, v * .5, pan, N.sound); }
  else if (th === 'photo') hit(buf(M.eye, rowNote(S.mood, q.r)), t, v * .4, pan * 1.5, N.photo);
  else hit(buf(M.inst, rowNote(S.mood, q.r)), t, v * .62, pan, N.touch);
  mark(th, q, t, v);
}
E.mark = mark; function mark(th, q, t, v) { const e = { t, th, k: q.k, r: q.r, v }; E.fx.push(e); E.log.push(e); if (E.fx.length > 60) E.fx.shift();
}

/* ---------- the synth: six sounds, each made in its own way, all played and shaped alike ----------
   Deep: bright waves left almost bare, doubled left and right, over a very low floor. Keys and Bell: one tone bending another (FM). Harp: the overtones of a plucked string.
   Strings: a small section that never agrees exactly. Choir: a voice through the shape of a mouth. */
const waves = new Map(); let voices = [];
function table(key, f) { let w = waves.get(key); if (w) return w; const n = 64, im = new Float32Array(n), re = new Float32Array(n); for (let h = 1; h < n; h++) im[h] = f(h); w = E.ac.createPeriodicWave(re, im); waves.set(key, w); return w; }
const MORPH = [h => h === 1 ? 1 : 0, h => h % 2 ? (h % 4 === 1 ? 1 : -1) * .81 / (h * h) : 0, h => (h % 2 ? 1 : -1) * .64 / h, h => h % 2 ? 1.1 / h : 0];
const morph = x => { const q = Math.round(clamp(x, 0, 1) * 24), u = q / 8, i = Math.min(2, u | 0), f = u - i; return table('m' + q, h => MORPH[i](h) * (1 - f) + MORPH[i + 1](h) * f); };
const pluckAt = x => .5 - .41 * clamp(x, 0, 1), pluck = x => { const q = Math.round(clamp(x, 0, 1) * 12); return table('p' + q, h => Math.sin(h * Math.PI * pluckAt(q / 12)) / Math.pow(h, 1.15)); };
const MOUTH = [[330, 1, 760, .34, 2500, .05], [690, 1, 1120, .62, 2650, .2], [310, .9, 2150, .42, 2950, .3]]; /* oo, ah, ee */
const mouth = x => { const u = clamp(x, 0, 1) * 2, i = Math.min(1, u | 0), f = u - i; return MOUTH[i].map((a, j) => a * Math.pow(MOUTH[i + 1][j] / a, f)); };
const lowTo = (f, k) => Math.pow(261 / f, k);
/* at: attack, rl: release (shortest, how much Slow adds). tau: how long it rings by itself. cut, env: how open, and how much more at the start */
const SND = [
  { name: 'Deep', g: 1.15, ch: .16, cut: 2.9, env: 1, et: .3, at: [.014, 1.4], rl: [.62, 1.5], vib: 22, strum: .004, deep: true,
    make(c) { const a = c.osc(morph(.667), 1, -3.5, .5, -.7), b = c.osc(morph(.667), 1, 3.5, .5, .7), top = c.osc(morph(.667), 2, 5, 0, 0); let w = -1;
      return { set() { const z = clamp(.667 + (S.syn.shape - .42) * (S.syn.shape < .42 ? 1.3 : .55), 0, 1); if (z !== w) { w = z; [a, b].forEach(o => o.setPeriodicWave(morph(z))); } const T = c.now(); a.detune.setTargetAtTime(-3.5 - 11 * c.wide(), T, .06); b.detune.setTargetAtTime(3.5 + 11 * c.wide(), T, .06); top.a.setTargetAtTime(.22 * c.wide(), T, .06); } }; } },
  { name: 'Keys', g: 1.45, ch: .3, cut: 3.4, env: 1, et: .2, at: [.0025, .5], rl: [.1, .9], tau: [1.5, .35], vib: 9, trem: .42, strum: .009, perc: true,
    make(c) { const sh = S.syn.shape, hi = c.f > 900 ? 7 : 14, a = c.osc('sine', 1, -2, .78, -.12), b = c.osc('sine', 1, 3, .3, .25); c.osc('sine', 2, 0, .07, 0); c.fm(a, 1, (.95 + 1.7 * sh) * lowTo(c.f, .3), (.26 + .5 * sh) * lowTo(c.f, .3), .55); c.fm(b, hi, (.32 + .5 * sh) * lowTo(c.f, .3), 0, .07); const top = c.osc('sine', 3, 5, 0, -.3); return { set() { top.a.setTargetAtTime(.1 * c.wide(), c.now(), .06); } }; } },
  { name: 'Bell', g: 1.2, ch: .34, cut: 6, env: 1, et: .3, at: [.002, .6], rl: [.5, 1.5], tau: [2.3, .35], vib: 7, trem: .25, strum: .018, perc: true,
    make(c) { const sh = S.syn.shape, a = c.osc('sine', 1, 0, .66, -.15), b = c.osc('sine', 2.004, 0, .2, .4), d = c.osc('sine', 5.41, 0, 0, -.4); c.osc('sine', .5, 0, .09, 0); c.fm(a, 3.5, (.3 + .95 * sh) * lowTo(c.f, .25), .03, .7); c.fm(b, 1.41, .2 + .8 * sh, .04, .4); d.a.setValueAtTime(.1 + .08 * sh, c.t); d.a.setTargetAtTime(0, c.t, .13); const top = c.osc('sine', 4.02, 6, 0, .5); return { set() { top.a.setTargetAtTime(.07 * c.wide(), c.now(), .06); } }; } },
  { name: 'Harp', g: 2.2, ch: .2, cut: 1.9, env: 5.5, et: .13, at: [.0015, .5], rl: [.3, 1.1], tau: [.95, .5], vib: 11, strum: .034, perc: true,
    make(c) { const a = c.osc(pluck(S.syn.shape), 1, -2.5, .6, -.3), b = c.osc(pluck(S.syn.shape), 1, 2.5, .6, .3), top = c.osc(pluck(.5), 2, 3, 0, 0); c.air(.16, clamp(c.f * 5, 900, 5200), 1.1, .006, .012); let w = S.syn.shape; return { set() { if (S.syn.shape !== w) { w = S.syn.shape; [a, b].forEach(o => o.setPeriodicWave(pluck(w))); } top.a.setTargetAtTime(.3 * c.wide(), c.now(), .06); } }; } },
  { name: 'Strings', g: 1.15, ch: .55, cut: 2.5, env: 1, et: .3, at: [.075, 1.5], rl: [.42, 1.3], vib: 24, own: 6, strum: .012,
    make(c) { const hp = c.ac.createBiquadFilter(), p1 = c.ac.createBiquadFilter(), p2 = c.ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 150; p1.type = p2.type = 'peaking'; p1.frequency.value = 520; p1.gain.value = 4; p2.frequency.value = 2400; p2.gain.value = 3.5; hp.connect(p1); p1.connect(p2); p2.connect(c.in);
      const o = [[-12, -.75], [-4, .3], [5, -.3], [13, .75]].map(([d, p]) => c.osc('sawtooth', 1, d + (Math.random() - .5) * 4, .24, p, hp)), hi = [[-8, .5], [9, -.5]].map(([d, p]) => c.osc('sawtooth', 2, d, 0, p, hp)), low = c.osc('triangle', .5, 0, 0, 0, hp);
      return { set() { const T = c.now(), sh = S.syn.shape; hi.forEach(x => x.a.setTargetAtTime(.02 + .17 * clamp(sh - .3, 0, 1) + .1 * c.wide(), T, .06)); low.a.setTargetAtTime(.34 * clamp(.5 - sh, 0, .5) * 2, T, .06); [-12, -4, 5, 13].forEach((d, i) => o[i].detune.setTargetAtTime(d * (1 + .9 * c.wide()), T, .08)); } }; } },
  { name: 'Choir', g: 3.3, ch: .5, cut: 4.2, env: 1, et: .3, at: [.1, 1.4], rl: [.42, 1.3], vib: 26, own: 11, strum: .016,
    make(c) { const inn = c.gain(1), m = mouth(.5), b = [0, 1, 2].map(i => { const q = c.ac.createBiquadFilter(), a = c.gain(m[i * 2 + 1]); q.type = 'bandpass'; q.Q.value = [5, 8, 9][i]; q.frequency.value = m[i * 2]; inn.connect(q); q.connect(a); a.connect(c.in); return [q.frequency, a.gain]; }), body = c.ac.createBiquadFilter(), ba = c.gain(.3); body.frequency.value = 420; inn.connect(body); body.connect(ba); ba.connect(c.in);
      [[-9, .34], [0, .34], [10, .34]].forEach(([d, a]) => c.osc(morph(.72), 1, d + (Math.random() - .5) * 5, a, 0, inn)); const top = c.osc(morph(.6), 2, 6, 0, 0, inn); c.air(.05, 1900, .7, .08, 0);
      return { set() { const z = mouth(S.syn.shape * 1.1 + .42 * c.y()), T = c.now(); b.forEach(([f, a], i) => { f.setTargetAtTime(z[i * 2], T, .07); a.setTargetAtTime(z[i * 2 + 1], T, .07); }); top.a.setTargetAtTime(.2 * c.wide(), T, .06); } }; } }
];
E.SND = SND;
const cut = (f, y, k) => clamp(190 * Math.pow(48, S.syn.open) * Math.pow(Math.max(f, 196) / 261, .4) * Math.pow(2, y * 2.1) * k, 90, 16000);
/* one voice. The stick: x left = waver, right = wide; y up = bright, down = dark. It shapes the tone, never the notes */
function voice(f, t, v, x0, y0, s, pan) {
  const ac = E.ac, K = SND[s] || SND[0], sl = S.syn.slow, lp = ac.createBiquadFilter(), G = a => { const g = ac.createGain(); g.gain.value = a; return g; }, g = G(0), tr = G(1), pn = ac.createStereoPanner(), cs = G(0), vb = G(0), tb = G(0), own = G(0), os = [], fr = [], ix = [];
  let mx = clamp(x0 || 0, -1, 1), my = clamp(y0 || 0, -1, 1); const wave = () => Math.max(0, -mx), wide = () => Math.max(0, mx), now = () => Math.max(ac.currentTime, t);
  const c = { ac, f, t, in: lp, y: () => my, wide, now, gain: G,
    osc(w, r, d, a, p, to) { const o = ac.createOscillator(), h = G(a); if (typeof w === 'string') o.type = w; else o.setPeriodicWave(w); o.frequency.setValueAtTime(f * r, t); o.detune.value = d; vb.connect(o.detune); own.connect(o.detune); fr.push([o.frequency, r]); o.connect(h); if (p) { const q = ac.createStereoPanner(); q.pan.value = p; h.connect(q); q.connect(to || lp); } else h.connect(to || lp); o.a = h.gain; o.start(t); os.push(o); return o; },
    fm(car, r, i0, i1, tau) { const o = ac.createOscillator(), d = G(0), e = G(1); o.frequency.setValueAtTime(f * r, t); d.gain.setValueAtTime(i0 * f * r, t); d.gain.setTargetAtTime(i1 * f * r, t, tau); o.connect(d); d.connect(e); e.connect(car.frequency); ix.push(e.gain); o.start(t); os.push(o); },
    air(a, fq, q, at, hold) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), h = G(0); n.buffer = N.noise; n.loop = true; b.type = 'bandpass'; b.frequency.value = fq; b.Q.value = q; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(a, t + at); if (hold) h.gain.setTargetAtTime(0, t + at, hold); n.connect(b); b.connect(h); h.connect(lp); n.start(t, Math.random() * .9); os.push(n); } };
  const M = K.make(c), at = K.at[0] + K.at[1] * (K.perc ? Math.pow(Math.max(0, sl - .32), 2) : sl * sl), rl = K.rl[0] + K.rl[1] * sl * (K.perc ? 1 : sl * .6 + .4), level = .2 * v * K.g * Math.pow(clamp(300 / f, .35, 1.5), .22);
  const press = T => { vb.gain.setTargetAtTime(K.vib * wave(), T, .06); tb.gain.setTargetAtTime((K.trem || .16) * wave(), T, .06); cs.gain.setTargetAtTime(K.ch * (1 + 1.1 * wide()), T, .08); ix.forEach(p => p.setTargetAtTime(my > 0 ? 1 + 1.5 * my : 1 + .72 * my, T, .05)); M.set(); };
  const C = () => cut(q.f, my, K.cut); N.vib.connect(vb); N.vib.connect(tb); tb.connect(tr.gain); if (K.own) { N.vib.connect(own); own.gain.setValueAtTime(0, t); own.gain.setTargetAtTime(K.own, t + .28, .4); }
  lp.connect(g); g.connect(tr); tr.connect(pn); pn.connect(N.syn); pn.connect(cs); cs.connect(N.chin); pn.pan.value = pan || 0;
  const q = { f, s, perc: !!K.perc, done: false,
    move(z) { const T = ac.currentTime; q.f = z; fr.forEach(([p, r]) => p.setTargetAtTime(z * r, T, .045)); q.tone(); },
    tone() { const T = ac.currentTime; if (T > t) lp.frequency.cancelScheduledValues(T); lp.frequency.setTargetAtTime(C(), now(), .05); }, shape() { M.set(); },
    mod(a, b) { mx = a; my = b; press(ac.currentTime); q.tone(); },
    quick(T) { q.done = true; g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0, T, .05); os.forEach(x => x.stop(T + .4)); voices = voices.filter(z => z !== q); },
    off(T) { if (q.done) return; q.done = true; if (T <= t + at) T = t + at + .01; if (T > ac.currentTime + .02) g.gain.setTargetAtTime(0, T, rl); else { if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(T); else { const z = g.gain.value; g.gain.cancelScheduledValues(T); g.gain.setValueAtTime(z, T); } g.gain.setTargetAtTime(0, T, rl); } os.forEach(x => x.stop(T + rl * 7)); } };
  os[0].onended = () => { g.disconnect(); pn.disconnect(); cs.disconnect(); N.vib.disconnect(vb); N.vib.disconnect(tb); if (K.own) N.vib.disconnect(own); voices = voices.filter(z => z !== q); };
  press(t); { const z = C(); lp.Q.value = .6; lp.frequency.setValueAtTime(clamp(z * (1 + (K.env - 1) * (K.perc ? 1 : 1 - sl)), 90, 17000), t); lp.frequency.setTargetAtTime(z, t + at * .5, K.et); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + at); if (K.tau) g.gain.setTargetAtTime(0, t + at, K.tau[0] * lowTo(f, K.tau[1]) * (.65 + 1.3 * sl)); else g.gain.setTargetAtTime(level * .78, t + at, .6);
  if (voices.length > 24) { const z = voices.find(z => !z.hand); if (z) z.quick(ac.currentTime); }
  voices.push(q); const live = voices.filter(z => !z.done); if (live.length > 18) live[0].off(t); return q;
}
const snd = s => s == null ? S.syn.sound : s;
/* one note of the scale */
E.synOn = function (r, t, v, x, y, s) { const q = voice(D.mtof(rowNote(S.mood, r)), t, v, x, y, snd(s), 0); return { perc: q.perc, move(n) { q.move(D.mtof(rowNote(S.mood, n))); }, mod: q.mod, off: q.off, set hand(h) { q.hand = h; } }; };
/* the floor under a chord: its lowest note far down, where you feel it more than hear it. Deep doubles it left and right, a hair
   apart, so it breathes; its overtones carry it on a small speaker */
const floors = new Set();
function floor(m, t, v, deep) {
  const ac = E.ac, z = m => { while (m > (deep ? 37 : 47)) m -= 12; return D.mtof(m); }, g = ac.createGain(), lp = ac.createBiquadFilter(), sl = S.syn.slow, at = (deep ? .03 : .05) + .5 * sl * sl; let done = false;
  lp.Q.value = .5; lp.frequency.value = deep ? 350 * Math.pow(9, S.syn.open) : 4000; lp.connect(g); g.connect(N.syn);
  const os = (deep ? [['sine', 1, 0.12, 0, 0], ['sine', 1, 0.05, 14, 0], ['sawtooth', 1, 0.5, -6, -1], ['sawtooth', 1, 0.5, 8, 1]] : [['sine', 1, .8, 0, 0], ['triangle', 2, .16, 0, 0]]).map(([w, r, a, d, p]) => { const o = ac.createOscillator(), h = ac.createGain(), q = ac.createStereoPanner(); o.type = w; o.r = r; o.detune.value = d; o.frequency.value = z(m) * r; h.gain.value = a; q.pan.value = p; o.connect(h); h.connect(q); q.connect(lp); o.start(t); return o; });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((deep ? .2 : .115) * v, t + at); os[0].onended = () => { g.disconnect(); floors.delete(me); };
  const me = { move(n) { os.forEach(o => o.frequency.setTargetAtTime(z(n) * o.r, ac.currentTime, .05)); }, tone() { if (deep) lp.frequency.setTargetAtTime(350 * Math.pow(9, S.syn.open), ac.currentTime, .05); }, off(T) { if (done) return; done = true; T = Math.max(T, t + at + .01); const k = deep ? .5 + .9 * sl : .22 + .5 * sl; g.gain.setTargetAtTime(0, T, k); os.forEach(o => o.stop(T + k * 7)); } }; floors.add(me); return me;
}
/* a whole chord, its notes spread from left to right and touched one just after the other, as a hand does */
E.chordOn = function (i, t, v, x, y, s) {
  const K = SND[snd(s)] || SND[0], of = j => MOODS[S.mood].keys[(j % 5 + 5) % 5], ns = of(i), vs = ns.map((m, j) => voice(D.mtof(m), t + j * K.strum, v * (j ? .45 : K.deep ? .8 : .34), x, y, snd(s), [0, -.5, .5, -.25, .3][j])), fl = floor(ns[0], t, v, K.deep);
  return { perc: !!K.perc, move(n) { of(n).forEach((m, j) => vs[j].move(D.mtof(m))); fl.move(of(n)[0]); }, mod(a, b) { vs.forEach(q => q.mod(a, b)); }, off(T) { vs.forEach(q => q.off(T)); fl.off(T); }, set hand(h) { vs.forEach(q => q.hand = h); } };
};
/* the pads step back while you hold a chord */
E.duck = on => { if (E.ac) N.pad.gain.setTargetAtTime(on ? .05 : .3, E.ac.currentTime, on ? .12 : .9); };
E.synApply = () => { if (!E.ac) return; voices.forEach(v => { v.shape(); v.tone(); }); floors.forEach(f => f.tone()); };
E.stitchSyn = function (k, r, d, x, y, c) { S.touch = S.touch.filter(q => !(q.k === k && q.r === r)); S.touch.push({ k, r, s: 1, d, x, y, c: c ? 1 : 0, v: S.syn.sound, skip: E.next + 3 }); if (S.touch.length > 28) S.touch.shift(); };
/* one turn of the wave each sound makes, for the screen */
E.waveAt = function (p) { const s = S.syn.sound, x = S.syn.shape, a = p * D.TAU; if (s === 1) return Math.sin(a + (.5 + 1.6 * x) * Math.sin(a)); if (s === 2) return .75 * Math.sin(a + (.4 + x) * Math.sin(3 * a)) + .25 * Math.sin(5 * a); let y = 0; const f = s === 3 ? h => Math.sin(h * Math.PI * pluckAt(x)) / Math.pow(h, 1.15) : s === 4 ? h => .6 / h * (h % 2 ? 1 : .6 + x * .6) : s === 5 ? h => { const m = mouth(x * 1.1), z = h * 220; return .6 / h + .5 * Math.exp(-Math.pow((z - m[0]) / 160, 2)) + .35 * Math.exp(-Math.pow((z - m[2]) / 200, 2)); } : h => { const u = clamp(.667 + (x - .42) * (x < .42 ? 1.3 : .55), 0, 1) * 3, i = Math.min(2, u | 0), k = u - i; return MORPH[i](h) * (1 - k) + MORPH[i + 1](h) * k; }; for (let h = 1; h < 13; h++) y += f(h) * Math.sin(h * a); return clamp(y * .8, -1, 1); };
E.scope = b => { if (!E.ac) return false; N.sa.getFloatTimeDomainData(b); return true; };

/* ---------- what you can do ---------- */
E.play = function (on) {
  E.start(); const t = E.ac.currentTime; if (on === E.playing) return; N.fade.gain.cancelScheduledValues(t);
  if (on) { session('playback'); E.playing = true; if (!E.hush) rolling(true); E.A = { t, p: E.A.p, v: 32 / period() }; E.next = Math.floor(E.A.p) + 1; E.nextChord = E.next; N.fade.gain.setTargetAtTime(1, t, .25); }
  else { E.A = { t, p: E.pos(), v: E.A.v }; E.playing = false; rolling(false); N.fade.gain.setTargetAtTime(0, t, .35); stopAir(t, .5); if (bed) { bed.s.stop(t + 3); bed = null; } }
};
/* touch the ball: hear it now, and it stays */
E.stitch = function (k, r, quiet) {
  if (!quiet) { const e = { k, r }; sing('touch', -1, e, E.ac.currentTime + .003, .95); }
  const same = S.touch.find(q => q.k === k && q.r === r); if (same) { same.skip = E.next + 3; return; }
  S.touch.push({ k, r, skip: quiet ? 0 : E.next + 3 }); if (S.touch.length > 28) S.touch.shift();
};
E.motif = function () { const p = Math.floor(E.pos()), a = [2, 5, 8, 13, 18, 21, 24, 29], rows = [5, 7, 6, 8, 4, 6, 9, 3]; a.forEach((o, i) => S.touch.push({ k: (p + o) % 32, r: clamp(rows[i] + (Math.random() * 3 | 0) - 1, 0, 11), skip: 0 })); };
E.setMood = function (m) { S.mood = m; S.syn.sound = MOODS[m].syn; if (E.ac) { E.nextChord = E.next; hits = []; beds = []; tunedTo = null; prepare(); } };
E.setSound = function (h, sr) {
  if (!h) { S.sound = null; hits = []; beds = []; tunedTo = null; if (bed) { const t = E.ac.currentTime; bed.g.gain.setTargetAtTime(0, t, .4); bed.s.stop(t + 3); bed = null; } return; }
  const ev = h.events, order = ev.map((e, i) => [e.bright, i]).sort((a, b) => a[0] - b[0]), rank = []; order.forEach(([, i], j) => rank[i] = j); const used = new Set();
  const notes = ev.map((e, i) => { let k = Math.round(e.u * 37); while (used.has(k)) k++; used.add(k); return { k: k % 40, r: clamp(Math.round(1 + rank[i] * 9 / Math.max(1, ev.length - 1)), 0, 11), at: e.at }; });
  return E.putSound({ y: h.y, sr, pitch: h.pitch, notes });
};
E.putSound = function (q) { S.sound = q; hits = []; beds = []; tunedTo = null; S.mute.sound = false; const id = ++job; E.apply(); return tune(id).then(() => { if (id === job) prepare(); }); };
/* the moment of the trick: first the real sound, then the room closes around it */
E.reveal = function () { const q = S.sound; if (!q) return; const t = E.ac.currentTime, s = E.ac.createBufferSource(), g = E.ac.createGain(), f = E.ac.createBiquadFilter(), d = q.y.length / q.sr; s.buffer = mono(q.y, q.sr); f.frequency.setValueAtTime(14000, t); f.frequency.exponentialRampToValueAtTime(500, t + d + .3); g.gain.setValueAtTime(.55, t); g.gain.linearRampToValueAtTime(.12, t + d); s.connect(f); f.connect(g); g.connect(N.mix); const w = E.ac.createGain(); w.gain.setValueAtTime(.05, t); w.gain.linearRampToValueAtTime(1, t + d); g.connect(w); w.connect(N.rin); s.start(t); };
E.setPhoto = function (p) { S.photo = p; if (p) { S.mute.photo = false; E.apply(); } };
E.measure = function () { if (!E.ac || !E.playing) return E.level *= .92; N.an.getFloatTimeDomainData(N.anb); let s = 0; for (const v of N.anb) s += v * v; const l = Math.sqrt(s / 1024); return E.level += (l - E.level) * (l > E.level ? .4 : .06); };

/* listen to the room. The music steps aside while it does */
E.listen = async function (onlevel) {
  E.start(); const md = navigator.mediaDevices; if (!md || !md.getUserMedia) throw new Error('nomic'); let st;
  session('play-and-record'); try { st = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { session('playback'); throw e; }
  E.hush = true; rolling(false); const t = E.ac.currentTime; N.fade.gain.cancelScheduledValues(t); N.fade.gain.setTargetAtTime(0, t, .06); await new Promise(r => setTimeout(r, E.playing ? 380 : 120)); if (E.ac.state !== 'running') await E.ac.resume();
  const src = E.ac.createMediaStreamSource(st), parts = []; let n = 0; const tap = await makeTap(1, l => { parts.push(Float32Array.from(l)); n += l.length; let p = 0; for (let i = 0; i < l.length; i += 4) p = Math.max(p, Math.abs(l[i])); onlevel(p, n / E.ac.sampleRate); }); src.connect(tap);
  return { stop() { src.disconnect(); tap.disconnect(); st.getTracks().forEach(x => x.stop()); session('playback'); E.hush = false; if (E.playing) rolling(true); if (E.playing) N.fade.gain.setTargetAtTime(1, E.ac.currentTime + .2, .5); const x = new Float32Array(n); let o = 0; for (const p of parts) { x.set(p, o); o += p.length; } return x; } };
};
E.decode = async function (file) { E.start(); const a = await file.arrayBuffer(), b = await new Promise((ok, no) => { const p = E.ac.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); const sr = b.sampleRate, n = Math.min(b.length, sr * 8 | 0); let o = 0;
  if (b.length > n) { const c = b.getChannelData(0), h = sr >> 1; let best = -1; for (let i = 0; i + n < b.length; i += h) { let s = 0; for (let j = i; j < i + n; j += 32) s += Math.abs(c[j]); if (s > best * 1.02) { best = s; o = i; } } }
  const x = new Float32Array(n); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[o + i] / b.numberOfChannels; } return { x, sr }; };

/* keep what you just heard */
E.keep = function () {
  if (!ring || ring.n < 5 * E.ac.sampleRate) return null; const sr = E.ac.sampleRate, n = ring.n, m = ring.L.length, st = (ring.w - n + m) % m, pcm = new Int16Array(n * 2), fi = 1.2 * sr, fo = 3.5 * sr;
  for (let i = 0; i < n; i++) { const g = Math.min(1, i / fi) * Math.min(1, (n - 1 - i) / fo), k = (st + i) % m; pcm[i * 2] = ring.L[k] * g; pcm[i * 2 + 1] = ring.R[k] * g; }
  const at = E.ac.currentTime, now = rolled(at), dur = n / sr, t0 = now - dur; const P = E.poslog.map(p => [rolled(p[0]), p[1]]).filter(p => p[0] >= t0 - 1).map(p => [+(p[0] - t0).toFixed(2), +p[1].toFixed(2)]); P.push([dur, +E.pos().toFixed(2)]);
  const ev = E.log.filter(e => e.t <= at && rolled(e.t) >= t0).map(e => [+(rolled(e.t) - t0).toFixed(3), e.th[0], e.k, e.r, +e.v.toFixed(2)]); ring.n = 0; ring.w = 0;
  return { pcm, sr, dur, ev, pos: P };
};
E.heard = () => ring ? ring.n / E.ac.sampleRate : 0;
E.nodes = N; window.TEMARI = E;
})();
