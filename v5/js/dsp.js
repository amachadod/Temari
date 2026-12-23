/* Temari · dsp.js
   Everything you hear is computed here, sample by sample. Pure functions: no Web Audio, no DOM.
   (That also makes it easy to port to a native app.) */
(function () {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const ftom = f => 69 + 12 * Math.log2(f / 440);
const sin = Math.sin, exp = Math.exp;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function peakOf(x) { let p = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > p) p = a; } return p; }
function rmsOf(x) { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, x.length)); }
function gain(x, g) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
function normalise(x, p) { const k = peakOf(x); return k > 1e-6 ? gain(x, p / k) : x; }
/* even loudness: set by the strongest 60 ms, with the sharp edge of an attack gently rounded */
function level(x, sr, target) { const w = .06 * sr | 0; let m = 0; for (let o = 0; o + w <= x.length; o += w >> 1) { let s = 0; for (let i = 0; i < w; i++) s += x[o + i] * x[o + i]; if (s > m) m = s; } const g = target / (Math.sqrt(m / w) + 1e-7); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g / .9) * .9; return x; }
function fades(x, sr, a, r) { const n = x.length, A = Math.min(n >> 1, a * sr | 0), Z = Math.min(n >> 1, r * sr | 0); for (let i = 0; i < A; i++) x[i] *= i / A; for (let i = 0; i < Z; i++) x[n - 1 - i] *= i / Z; return x; }

/* biquad coefficients, applied in place */
function biquad(type, f, q, sr) {
  const w = TAU * clamp(f, 10, sr * .47) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else { b0 = al; b1 = 0; b2 = -al; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function filt(x, type, f, q, sr, out) {
  const [b0, b1, b2, a1, a2] = biquad(type, f, q, sr), y = out || x; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
  return y;
}
/* turn a long take into a seamless loop: the tail melts into the start */
function loopify(x, sr, sec) { const f = Math.min(x.length >> 1, sec * sr | 0), n = x.length - f, y = x.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; y[i] = x[i] * Math.sin(k * Math.PI / 2) + x[n + i] * Math.cos(k * Math.PI / 2); } return y; }

/* ---------- instruments: one note each, mono ---------- */
const INST = {
  bell(f, sr) {
    const n = 3.8 * sr | 0, x = new Float32Array(n), w = TAU * f / sr;
    for (let i = 0; i < n; i++) { const t = i / sr, I = 1.15 * exp(-t / .28) + .12, m = sin(w * 2 * i);
      x[i] = (sin(w * i + I * m) + .5 * sin(w * 1.0017 * i + I * .6 * m)) * exp(-t / 1.15) + .1 * sin(w * 2.756 * i) * exp(-t / .22) + .05 * sin(w * 5.4 * i) * exp(-t / .07); }
    return fades(x, sr, .004, .3);
  },
  glass(f, sr) {
    const n = 4.4 * sr | 0, x = new Float32Array(n), w = TAU * f / sr;
    for (let i = 0; i < n; i++) { const t = i / sr, tr = 1 + .06 * sin(TAU * 4.1 * t);
      x[i] = (sin(w * i) * tr + .3 * sin(w * 2.003 * i) * exp(-t / .8) + .16 * sin(w * 3.01 * i + .5 * sin(w * i)) * exp(-t / .35)) * exp(-t / 1.5) + .05 * sin(w * 6.2 * i) * exp(-t / .05); }
    return fades(x, sr, .012, .4);
  },
  koto(f, sr) {
    /* plucked string: a burst of noise circling a short delay line that slowly swallows its highs */
    const n = 3.4 * sr | 0, x = new Float32Array(n), P = sr / f + .225, L = Math.floor(P), fr = P - L, buf = new Float32Array(L + 2), r = rng(f * 97 | 0);
    let lp = 0; for (let i = 0; i < L; i++) { lp += ((r() * 2 - 1) - lp) * .55; buf[i] = lp; }
    const c = Math.max(1, L * .16 | 0), src = buf.slice(); for (let i = 0; i < L; i++) buf[i] = src[i] - src[(i + L - c) % L] * .9;
    const g = Math.pow(10, -3 / (f * 3.1)), M = L + 2; let wp = L;
    for (let i = 0; i < n; i++) { const a = buf[(wp - L + M) % M], b = buf[(wp - L - 1 + 2 * M) % M], d = a + (b - a) * fr; const prev = buf[(wp - L + 1 + M) % M]; const y = g * (.5 * d + .5 * (d * .55 + prev * .45)); buf[wp] = y; wp = (wp + 1) % M; x[i] = d; }
    const body = filt(x, 'bp', 310, 1.4, sr, new Float32Array(n)); for (let i = 0; i < n; i++) x[i] = x[i] * .8 + body[i] * .9;
    filt(x, 'lp', 5200, .7, sr); return fades(x, sr, .0015, .4);
  },
  kalimba(f, sr) {
    const n = 2.6 * sr | 0, x = new Float32Array(n), w = TAU * f / sr, r = rng(7);
    for (let i = 0; i < n; i++) { const t = i / sr; x[i] = sin(w * i + .25 * sin(w * i) * exp(-t / .2)) * exp(-t / .75) + .14 * sin(w * 5.4 * i) * exp(-t / .055) + .1 * sin(w * 2 * i) * exp(-t / .3) + (r() - .5) * .16 * exp(-t / .006); }
    return fades(x, sr, .002, .3);
  },
  tine(f, sr) {
    const n = 3.8 * sr | 0, x = new Float32Array(n), w = TAU * f / sr;
    for (let i = 0; i < n; i++) { const t = i / sr, I = .95 * exp(-t / .5) + .2, tr = 1 + .1 * sin(TAU * 3.6 * t);
      x[i] = (sin(w * i + I * sin(w * i)) * .8 + .4 * sin(w * 1.002 * i)) * exp(-t / 1.35) * tr + .045 * sin(w * 13.98 * i) * exp(-t / .07); }
    return fades(x, sr, .005, .3);
  },
  mallet(f, sr) {
    const n = 2.4 * sr | 0, x = new Float32Array(n), w = TAU * f / sr, r = rng(11); let l = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; l += ((r() * 2 - 1) - l) * .12; x[i] = sin(w * i) * exp(-t / .62) + .2 * sin(w * 3.93 * i) * exp(-t / .09) + .04 * sin(w * 9.3 * i) * exp(-t / .03) + l * .5 * exp(-t / .018); }
    return fades(x, sr, .003, .3);
  },
  breath(f, sr) {
    const n = 3.1 * sr | 0, x = new Float32Array(n), ns = new Float32Array(n), r = rng(f | 0); for (let i = 0; i < n; i++) ns[i] = r() * 2 - 1;
    filt(ns, 'bp', f * 1.5, 1.2, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, vib = .0026 * sin(TAU * 4.7 * t) * clamp((t - .4) * 1.6, 0, 1); ph += TAU * f * (1 + vib) / sr; const e = (1 - exp(-t / .13)) * (t < .8 ? 1 : exp(-(t - .8) / .62)); x[i] = (sin(ph) + .16 * sin(2 * ph) + .05 * sin(3 * ph) + ns[i] * .5) * e; }
    return fades(x, sr, .02, .3);
  }
};
function note(kind, m, sr) { const f = mtof(m), x = INST[kind](f, sr); return level(x, sr, (kind === 'tine' ? .33 : kind === 'mallet' ? .43 : .4) * Math.pow(clamp(330 / f, .25, 1.2), .3)); }

/* ---------- places: soft textures behind each mood, stereo loops ---------- */
function texture(kind, sr) {
  const sec = kind === 'sea' ? 19 : 11, n = sec * sr | 0, out = [];
  for (let c = 0; c < 2; c++) {
    const r = rng(kind.length * 101 + c * 77), x = new Float32Array(n);
    if (kind === 'rain') {
      for (let i = 0; i < n; i++) x[i] = (r() * 2 - 1) * .16; filt(x, 'hp', 700, .7, sr); filt(x, 'lp', 6500, .6, sr);
      for (let d = 0; d < sec * 34; d++) { const at = r() * (n - sr * .1) | 0, f = 900 + r() * r() * 4200, a = .03 + .22 * r() * r() * r(), dec = .004 + r() * .016, w = TAU * f / sr; for (let i = 0; i < dec * 7 * sr; i++) x[at + i] += a * sin(w * i * (1 + i / sr * 6)) * exp(-i / sr / dec); }
    } else if (kind === 'sea') {
      let b = 0; for (let i = 0; i < n; i++) { b += ((r() * 2 - 1) - b) * .09; x[i] = b; } const hi = new Float32Array(n); for (let i = 0; i < n; i++) hi[i] = r() * 2 - 1; filt(hi, 'bp', 2600, .5, sr);
      for (let i = 0; i < n; i++) { const t = i / sr, s = Math.pow(.5 - .5 * Math.cos(TAU * (t / 8 + c * .04)), 2.2), s2 = Math.pow(.5 - .5 * Math.cos(TAU * (t / 8 - .07 + c * .03)), 5); x[i] = x[i] * (.35 + 1.5 * s) + hi[i] * .16 * s2; }
    } else if (kind === 'drops') {
      for (let d = 0; d < 13; d++) { const at = r() * (n - sr * .6) | 0, f = 620 + r() * 1500, a = .18 + .4 * r(), dec = .05 + r() * .11; let ph = 0; for (let i = 0; i < .55 * sr; i++) { const t = i / sr; ph += TAU * f * (1 + .5 * exp(-t / .012)) / sr; x[at + i] += a * sin(ph) * exp(-t / dec); } }
      for (let i = 0; i < n; i++) x[i] += (r() * 2 - 1) * .004;
    } else { /* wind */
      for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = 420 + 190 * sin(TAU * t / 5.5 + c) + 80 * sin(TAU * t / 2.3 + 2 * c), w = 2 * sin(Math.PI * f / sr), h = x[i] - y2 - .55 * y1; y1 += w * h; y2 += w * y1; x[i] = y1 * (.6 + .4 * sin(TAU * t / 11 * 2 + c * 1.3)); }
    }
    out.push(loopify(x, sr, 1.5));
  }
  const p = Math.max(peakOf(out[0]), peakOf(out[1])) || 1, rm = rmsOf(out[0]); const g = kind === 'drops' ? .5 / p : Math.min(.6 / p, .09 / rm); out.forEach(x => gain(x, g)); return out;
}

/* reverb: a bright start, a long dark tail, different in each ear */
function room(sr, sec, dark) {
  const n = sr * sec | 0, out = [];
  for (let c = 0; c < 2; c++) {
    const r = rng(31 + c * 1009), x = new Float32Array(n); let a = 0, b = 0; const pre = .012 * sr | 0;
    for (let i = pre; i < n; i++) { const t = (i - pre) / sr, k = t / sec, w = r() * 2 - 1, cf = .75 * exp(-t * dark) + .06; a += (w - a) * cf; b += (a - b) * Math.min(1, cf * 1.6); x[i] = b / Math.sqrt(cf) * exp(-6.2 * k) * Math.min(1, t / .035 + .15); }
    for (let e = 0; e < 9; e++) { const at = pre + (.006 + r() * .075) * sr | 0; x[at] += (r() < .5 ? -1 : 1) * (.9 - e * .07); }
    filt(x, 'hp', 170, .7, sr); out.push(x);
  }
  const g = .5 / Math.sqrt(rmsOf(out[0]) ** 2 * n) ; out.forEach(x => gain(x, g * 1.35)); return out;
}

/* ---------- LISTEN: the world, in tune ---------- */
/* find where the sound begins, its events, and whether it already has a pitch */
function hear(raw, sr) {
  const x = Float32Array.from(raw); filt(x, 'hp', 95, .7, sr); filt(x, 'hp', 95, .7, sr);
  const p = peakOf(x); if (p < .0025) return null;
  const hop = .01 * sr | 0, m = Math.floor(x.length / hop), env = new Float32Array(m); for (let i = 0; i < m; i++) { let s = 0; for (let j = 0; j < hop; j++) { const v = x[i * hop + j]; s += v * v; } env[i] = Math.sqrt(s / hop); }
  const srt = Float32Array.from(env).sort(), floor = srt[m * .12 | 0], top = srt[m * .985 | 0], gate = Math.max(floor * 1.6, top * .06);
  let a = 0, b = m - 1; while (a < b && env[a] < gate) a++; while (b > a && env[b] < gate) b--; a = Math.max(0, a - 3); b = Math.min(m, b + 25); if ((b - a) * hop < sr * .12) return null;
  const y = x.slice(a * hop, b * hop); normalise(y, .85); fades(y, sr, .004, .03);
  /* events: the places where the energy jumps */
  const M = Math.floor(y.length / hop), E = new Float32Array(M), Z = new Float32Array(M);
  for (let i = 0; i < M; i++) { let s = 0, z = 0; for (let j = 1; j < hop; j++) { const v = y[i * hop + j]; s += v * v; if (v * y[i * hop + j - 1] < 0) z++; } E[i] = Math.log(1e-4 + s / hop); Z[i] = z * sr / (2 * hop); }
  let ev = []; for (let i = 1; i < M - 1; i++) { let pv = 0; for (let j = 1; j <= 4; j++) pv += E[Math.max(0, i - j)] / 4; const fl = E[i] - pv; if (fl > .7) ev.push({ i, s: fl + E[i] * .25 }); }
  ev.sort((q, w) => w.s - q.s); const pick = []; for (const e of ev) { if (pick.every(o => Math.abs(o.i - e.i) > 14)) pick.push(e); if (pick.length >= 10) break; }
  for (let g = 0; pick.length < 6 && g < 12; g++) { const i = Math.min(M - 1, (g + .5) / 12 * M | 0); if (pick.every(o => Math.abs(o.i - i) > 9)) pick.push({ i, s: 0 }); }
  pick.sort((q, w) => q.i - w.i);
  const events = pick.map(e => { let z = 0, k = 0; for (let j = 0; j < 8 && e.i + j < M; j++) { z += Z[e.i + j]; k++; } return { at: Math.max(0, e.i - 1) * hop, u: e.i / M, bright: z / k }; });
  return { y, events, pitch: pitchOf(y, sr) };
}
function pitchOf(y, sr) {
  const W = 1400, found = []; const st = Math.max(1, (y.length - W * 2) / 14 | 0);
  for (let o = 0; o + W * 2 < y.length; o += st) {
    let e0 = 0; for (let i = 0; i < W; i += 2) e0 += y[o + i] * y[o + i]; if (e0 < W * .002) continue; let best = 0, bl = 0; const cs = []; const lo = sr / 2600 | 0, hi = Math.min(W, sr / 85 | 0);
    for (let l = lo; l < hi; l++) { let s = 0, e1 = 0; for (let i = 0; i < W; i += 2) { const q = y[o + i + l]; s += y[o + i] * q; e1 += q * q; } const c = s / Math.sqrt(e0 * e1 + 1e-9); cs[l] = c; if (c > best + .02) { best = c; bl = l; } }
    while (cs[bl + 1] > cs[bl]) bl++; best = cs[bl] || best; if (best > .88) { const a = cs[bl - 1] || 0, b = cs[bl + 1] || 0, dn = a - 2 * best + b; found.push(sr / (bl + (dn < 0 ? clamp(.5 * (a - b) / dn, -.5, .5) : 0))); }
  }
  if (found.length < 3) return 0; found.sort((a, b) => a - b); const md = found[found.length >> 1]; return found.filter(f => Math.abs(f / md - 1) < .06).length >= found.length * .5 ? md : 0;
}
/* ringing filters tuned to a chord. Traffic, a tap, a voice: whatever goes in comes out in harmony */
function tuned(y, sr, notes, sec) {
  const n = (sec + 1.6) * sr | 0, src = new Float32Array(n), f = Math.min(y.length >> 1, .12 * sr | 0), len = y.length - f;
  for (let o = 0; o < n; o += len) for (let i = 0; i < y.length && o + i < n; i++) { let g = 1; if (i < f) g = Math.sqrt(i / f); else if (i > len) g = Math.sqrt((y.length - i) / f); src[o + i] += y[i] * g; }
  let pv = 0; for (let i = 0; i < n; i++) { const v = src[i]; src[i] = v - pv * .82; pv = v; }
  const L = new Float32Array(n), R = new Float32Array(n), tmp = new Float32Array(n);
  notes.forEach((m, j) => { const pan = notes.length > 1 ? .5 + (j % 2 ? 1 : -1) * (.12 + .3 * j / notes.length) : .5, gl = Math.cos(pan * Math.PI / 2), gr = Math.sin(pan * Math.PI / 2);
    [1, 2, 3].forEach((h, hi) => { const fr = mtof(m) * h; if (fr > 5200) return; filt(src, 'bp', fr, fr * [.62, .45, .32][hi], sr, tmp); filt(tmp, 'bp', fr, fr * .12, sr); const k = rmsOf(tmp); if (k < 1e-7) return; const g = [1, .42, .2][hi] * .1 / Math.pow(k, .82) * Math.pow(.1, -.18) * .1; for (let i = 0; i < n; i++) { const v = tmp[i] * g; L[i] += v * gl; R[i] += v * gr; } }); });
  const a = loopify(L, sr, 1.6), b = loopify(R, sr, 1.6), k = Math.max(rmsOf(a), rmsOf(b)) || 1; let g = .13 / k; const pk = Math.max(peakOf(a), peakOf(b)) * g;
  for (const x of [a, b]) for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g / .55) * .55; return [a, b];
}
/* one event of the recording, struck like a bell on a note of the scale */
function struck(y, sr, at, m, pitch) {
  const f = mtof(m), n = 3 * sr | 0, x = new Float32Array(n), sl = Math.min(.32 * sr | 0, y.length - at), dry = new Float32Array(n);
  for (let i = 0; i < sl; i++) x[i] = y[at + i] * exp(-i / sr / .07);
  let rate = 1; if (pitch) { rate = f / pitch; while (rate > 1.5) rate /= 2; while (rate < .75) rate *= 2; }
  const dl = Math.min(n, Math.min(.5 * sr, (y.length - at - 2) / rate) | 0); for (let i = 0; i < dl; i++) { const q = at + i * rate, k = q | 0, u = q - k; dry[i] = (y[k] * (1 - u) + y[k + 1] * u) * exp(-i / sr / (pitch ? .2 : .06)); }
  const o = new Float32Array(n), tmp = new Float32Array(n); [[1, 1, 1.5], [2, .4, .9], [3.01, .2, .5], [4.2, .08, .25]].forEach(([h, g, t60]) => { if (f * h > 9000) return; filt(x, 'bp', f * h, Math.max(4, f * h * t60 * .46), sr, tmp); const p = peakOf(tmp); if (p > 1e-7) for (let i = 0; i < n; i++) o[i] += tmp[i] * g / p; });
  normalise(dry, pitch ? .5 : .26); normalise(o, .8); for (let i = 0; i < n; i++) o[i] += dry[i]; fades(o, sr, .001, .4); return level(o, sr, .36 * Math.pow(clamp(330 / f, .25, 1.2), .3));
}
/* little found sounds, for trying LISTEN where there is no microphone */
function found(kind, sr) {
  const n = 4.2 * sr | 0, x = new Float32Array(n), r = rng(kind.length * 13 + 5);
  if (kind === 'glass') [[.1, 1900], [.75, 2230], [1.25, 1900], [2.1, 2510], [2.5, 1700], [3.2, 2230]].forEach(([t, f], j) => { const o = t * sr | 0; for (let i = 0; i + o < n && i < sr; i++) { const s = i / sr; x[o + i] += (sin(TAU * f * s) * exp(-s / .16) + .5 * sin(TAU * f * 2.32 * s) * exp(-s / .07) + (r() - .5) * exp(-s / .002)) * (.5 + .5 * r()); } });
  else if (kind === 'keys') for (let k = 0; k < 26; k++) { const o = (k / 26 * 3.8 + r() * .1) * sr | 0, f = 3000 + r() * 4200, a = .2 + r() * .8; for (let i = 0; i + o < n && i < .3 * sr; i++) { const s = i / sr; x[o + i] += a * (sin(TAU * f * s) + .7 * sin(TAU * f * 1.41 * s)) * exp(-s / .035) + a * (r() - .5) * exp(-s / .004); } }
  else { let l = 0; for (let i = 0; i < n; i++) { l += ((r() * 2 - 1) - l) * .3; x[i] = l * .12; } for (let k = 0; k < 60; k++) { const o = r() * 3.9 * sr | 0, f = 350 + r() * 900, a = .15 + r() * .6; let ph = 0; for (let i = 0; i + o < n && i < .14 * sr; i++) { const s = i / sr; ph += TAU * f * (1 + s * 7) / sr; x[o + i] += a * sin(ph) * exp(-s / .03); } } }
  return normalise(x, .7);
}

/* ---------- LOOK: a photo becomes a skin, notes and a mood ---------- */
function see(px, n) {
  const L = new Float32Array(n * n); let R = 0, G = 0, B = 0; for (let i = 0; i < n * n; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; L[i] = (.2126 * r + .7152 * g + .0722 * b) / 255; R += r; G += g; B += b; }
  const k = n * n * 255; R /= k; G /= k; B /= k; const s = Float32Array.from(L).sort(), lo = s[n * n * .03 | 0], hi = s[n * n * .97 | 0], sp = Math.max(.08, hi - lo), T = new Float32Array(n * n); for (let i = 0; i < n * n; i++) T[i] = clamp((L[i] - lo) / sp, 0, 1);
  /* one glance per column: the most striking height (bright, and different from its surroundings) */
  const C = 16, H = 12, notes = [], w = n / C, h = n / H; const pr = [];
  for (let c = 0; c < C; c++) { let best = -1, br = 0; for (let q = 0; q < H; q++) { let v = 0, d = 0, m = 0; for (let y = q * h | 0; y < (q + 1) * h - .5; y++) for (let x = c * w | 0; x < (c + 1) * w; x++) { const t = T[y * n + x]; v += t; d += Math.abs(t - T[Math.min(n - 1, y + 3) * n + x]) + Math.abs(t - T[y * n + Math.min(n - 1, x + 3)]); m++; } const sc = v / m * .55 + d / m * 1.4; if (sc > best) { best = sc; br = q; } } pr.push({ c, row: H - 1 - br, s: best }); }
  pr.slice().sort((a, b) => b.s - a.s).slice(0, 10).forEach(p => notes.push({ k: p.c * 3, r: p.row })); notes.sort((a, b) => a.k - b.k);
  const mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, sat = mx - mn; let hue = 0; if (sat > .001) { hue = mx === R ? ((G - B) / sat) % 6 : mx === G ? (B - R) / sat + 2 : (R - G) / sat + 4; hue = (hue * 60 + 360) % 360; }
  const mood = sat < .055 ? (l > .55 ? 4 : 2) : l < .2 ? 2 : (hue < 50 || hue > 325) ? (l > .52 ? 0 : 3) : hue < 80 ? 0 : hue < 170 ? 1 : hue < 258 ? 5 : 3;
  return { tex: T, n, notes, mood };
}

window.DSP = { TAU, clamp, mtof, ftom, rng, peakOf, rmsOf, gain, normalise, fades, filt, note, texture, room, hear, tuned, struck, found, see, INST };
})();
