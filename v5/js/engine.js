/* Temari · engine.js
   A ball that turns. Notes are stitches on it; each one sounds when it passes the front.
   Three threads of different lengths (32, 40 and 48 stitches) share one pulse, so they take
   480 steps, several minutes, to line up again. */
(function () {
'use strict';
const D = window.DSP, { clamp } = D;
const MOODS = [
  { name: 'Dawn',  root: 62, scale: [0, 2, 4, 7, 9],  inst: 'bell',    eye: 'breath',  tex: 'wind',  tg: .22, chords: [[50, 57, 61, 64, 66], [43, 50, 57, 59, 66], [47, 54, 57, 62, 66], [45, 52, 59, 61, 64]] },
  { name: 'Kyoto', root: 62, scale: [0, 1, 5, 7, 8],  inst: 'koto',    eye: 'breath',  tex: 'drops', tg: .3,  chords: [[50, 57, 62, 67], [43, 50, 55, 58, 62], [51, 58, 62, 67], [45, 50, 57, 62, 67]] },
  { name: 'Rain',  root: 57, scale: [0, 3, 5, 7, 10], inst: 'tine',    eye: 'glass',   tex: 'rain',  tg: .3,  chords: [[45, 52, 55, 60, 64], [41, 48, 57, 60, 64], [48, 55, 62, 64, 67], [40, 47, 55, 62, 67]] },
  { name: 'Dusk',  root: 53, scale: [0, 2, 4, 7, 9],  inst: 'kalimba', eye: 'tine',    tex: 'wind',  tg: .16, chords: [[41, 48, 57, 64, 67], [50, 53, 57, 60, 64], [46, 53, 57, 60, 62], [48, 53, 58, 62, 67]] },
  { name: 'Snow',  root: 64, scale: [0, 2, 5, 7, 9],  inst: 'glass',   eye: 'bell',    tex: 'wind',  tg: .3,  chords: [[52, 59, 64, 66, 71], [45, 52, 59, 61, 68], [42, 54, 57, 61, 64], [47, 54, 59, 61, 64]] },
  { name: 'Sea',   root: 60, scale: [0, 3, 5, 7, 10], inst: 'mallet',  eye: 'breath',  tex: 'sea',   tg: .42, chords: [[48, 55, 58, 63, 67], [44, 51, 60, 63, 67], [39, 51, 55, 62, 65], [46, 53, 58, 60, 65]] }
];
const ROWS = 12, LEN = { touch: 32, sound: 40, photo: 48 }, KEEP = 180;
const rowNote = (mood, r) => { const M = MOODS[mood]; return M.root + 12 * Math.floor(r / 5) + M.scale[(r % 5 + 5) % 5]; };
const chordSteps = T => 32 * Math.max(1, Math.round(16 / T)); // a chord lasts about one slow turn

const S = {
  mood: 0, turn: .55, space: .5, warm: .35, calm: .3,
  vol: { air: .7, touch: .8, sound: .75, photo: .7 }, mute: { air: false, touch: false, sound: false, photo: false },
  syn: { shape: .42, open: .5, slow: .3 }, touch: [], sound: null, photo: null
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
  N.syn = G(1); N.syn.connect(N.touch); N.sa = ac.createAnalyser(); N.sa.fftSize = 2048; N.syn.connect(N.sa); N.vib = ac.createOscillator(); N.vib.frequency.value = 5.1; N.vib.start();
  N.airlp = ac.createBiquadFilter(); N.airlp.frequency.value = 900; N.airlp.Q.value = .3; { const g = G(.3); N.airlp.connect(g); g.connect(N.air); } N.texG = G(0); N.texG.connect(N.air);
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
  ['air', 'touch', 'sound', 'photo'].forEach(k => set(N[k].gain, S.mute[k] ? 0 : Math.pow(S.vol[k], 1.6) * 1.25, .12));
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
  if (q.s) { const d = Math.max(.12, q.d / E.A.v); (q.c ? [0, 2, 4] : [0]).forEach(o => E.synOn(q.r + o, t, v * (q.c ? .62 : 1), q.x, q.y).off(t + d)); mark(th, q, t, v); return; }
  const M = MOODS[S.mood], pan = (Math.random() - .5) * .5; let b;
  if (th === 'sound') { b = hits[i]; if (!b) return; hit(b, t, v * .5, pan, N.sound); }
  else if (th === 'photo') hit(buf(M.eye, rowNote(S.mood, q.r)), t, v * .4, pan * 1.5, N.photo);
  else hit(buf(M.inst, rowNote(S.mood, q.r)), t, v * .62, pan, N.touch);
  mark(th, q, t, v);
}
E.mark = mark; function mark(th, q, t, v) { const e = { t, th, k: q.k, r: q.r, v }; E.fx.push(e); E.log.push(e); if (E.fx.length > 60) E.fx.shift();
}

/* ---------- the synth: two soft oscillators and a sub, one filter, one envelope ---------- */
const waves = new Map(); let voices = [];
function wave(x) { const q = Math.round(x * 24), c = waves.get(q); if (c) return c; const n = 48, im = new Float32Array(n), re = new Float32Array(n), u = q / 24 * 3, i = Math.min(2, u | 0), f = u - i;
  const H = [h => h === 1 ? 1 : 0, h => h % 2 ? (h % 4 === 1 ? 1 : -1) * .81 / (h * h) : 0, h => (h % 2 ? 1 : -1) * .64 / h, h => h % 2 ? 1.1 / h : 0]; for (let h = 1; h < n; h++) im[h] = H[i](h) * (1 - f) + H[i + 1](h) * f; const w = E.ac.createPeriodicWave(re, im); waves.set(q, w); return w; }
E.waveAt = p => { const u = S.syn.shape * 3, i = Math.min(2, u | 0), f = u - i, a = [Math.sin(p * D.TAU), 1 - 4 * Math.abs(((p + .75) % 1) - .5), 1 - 2 * ((p + .5) % 1), p < .5 ? .8 : -.8]; a[2] = -a[2]; return a[i] * (1 - f) + a[i + 1] * f; };
const cut = (f, y) => clamp(190 * Math.pow(48, S.syn.open) * Math.pow(f / 261, .4) * Math.pow(2, y * 2.1), 80, 14000);
/* x: left = waver, right = wide. y: up = bright, down = dark. The stick shapes the tone, never the notes */
E.synOn = function (r, t, v, x0, y0) {
  const ac = E.ac, y = S.syn, f = D.mtof(rowNote(S.mood, r)), lp = ac.createBiquadFilter(), g = ac.createGain(), o = [], vb = ac.createGain(), wb = ac.createGain(), top = ac.createGain(), at = .006 + 1.5 * y.slow * y.slow, level = .15 * v * (1 - .38 * y.shape) * Math.pow(clamp(300 / f, .4, 1.6), .25), MU = [1, 1, .5, 2]; let mx = clamp(x0 || 0, -1, 1), my = clamp(y0 || 0, -1, 1), w = null;
  const body = () => { const z = wave(clamp(y.shape + .45 * Math.max(0, my), 0, 1)); if (z !== w) { w = z; o.slice(0, 2).forEach(x => x.setPeriodicWave(w)); } }; /* pushing up adds edge as well as air */
  const wv = () => Math.max(0, -mx), wd = () => Math.max(0, mx); vb.gain.value = 34 * wv(); wb.gain.value = 1100 * wv(); top.gain.value = .5 * wd(); N.vib.connect(vb); N.vib.connect(wb); wb.connect(lp.detune);
  [[-6, -.45], [6, .45], [0, 0], [3, 0]].forEach(([d, p], i) => { const x = ac.createOscillator(), a = i === 3 ? top : ac.createGain(), pn = ac.createStereoPanner(); x.frequency.setValueAtTime(f * MU[i], t); x.detune.value = d * (1 + 3 * wd()); vb.connect(x.detune); if (i < 3) a.gain.value = i < 2 ? .62 : .42; pn.pan.value = p; x.connect(a); a.connect(pn); pn.connect(lp); x.start(t); o.push(x); });
  body(); const c = cut(f, my); lp.Q.value = 1.6; lp.frequency.setValueAtTime(clamp(c * (1 + 2.6 * (1 - y.slow)), 80, 15000), t); lp.frequency.setTargetAtTime(c, t + at * .5, .12 + .5 * y.slow);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + at); g.gain.setTargetAtTime(level * .72, t + at, .5); lp.connect(g); g.connect(N.syn);
  const q = { f, done: false, move(n) { const T = ac.currentTime; q.f = D.mtof(rowNote(S.mood, n)); o.forEach((x, i) => x.frequency.setTargetAtTime(q.f * MU[i], T, .035)); q.tone(); }, tone() { if (ac.currentTime > t) lp.frequency.cancelScheduledValues(ac.currentTime); lp.frequency.setTargetAtTime(cut(q.f, my), ac.currentTime, .05); }, shape: body,
    mod(a, b) { mx = a; my = b; const T = ac.currentTime; vb.gain.setTargetAtTime(34 * wv(), T, .06); wb.gain.setTargetAtTime(1100 * wv(), T, .06); top.gain.setTargetAtTime(.5 * wd(), T, .06); o[0].detune.setTargetAtTime(-6 - 18 * wd(), T, .06); o[1].detune.setTargetAtTime(6 + 18 * wd(), T, .06); body(); q.tone(); },
    quick(T) { q.done = true; g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0, T, .06); o.forEach(x => x.stop(T + .5)); voices = voices.filter(z => z !== q); },
    off(T) { if (q.done) return; q.done = true; const rl = .07 + 1.1 * S.syn.slow; if (T > ac.currentTime + .02) { g.gain.setTargetAtTime(0, T, rl); } else { if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(T); else { const z = g.gain.value; g.gain.cancelScheduledValues(T); g.gain.setValueAtTime(z, T); } g.gain.setTargetAtTime(0, T, rl); } o.forEach(x => x.stop(T + rl * 7)); o[0].onended = () => { g.disconnect(); N.vib.disconnect(vb); N.vib.disconnect(wb); voices = voices.filter(z => z !== q); }; } };
  if (voices.length > 15) { const z = voices.find(z => !z.hand); if (z) z.quick(ac.currentTime); }
  voices.push(q); const live = voices.filter(z => !z.done); if (live.length > 9) live[0].off(t); return q;
};
E.synApply = () => { if (!E.ac) return; voices.forEach(v => { v.shape(); v.tone(); }); };
E.stitchSyn = function (k, r, d, x, y) { S.touch = S.touch.filter(q => !(q.k === k && q.r === r)); S.touch.push({ k, r, s: 1, d, x, y, skip: E.next + 3 }); if (S.touch.length > 28) S.touch.shift(); };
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
E.setMood = function (m) { S.mood = m; if (E.ac) { E.nextChord = E.next; hits = []; beds = []; tunedTo = null; prepare(); } };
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
