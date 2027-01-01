/* Temari · ball.js
   The screen: a 61 x 61 dot matrix showing a hand-wound ball. The same drawing is used for the
   live screen, the shelf, the video clip and the app icon. */
(function () {
'use strict';
const TAU = Math.PI * 2, N = 61, C = 30, BR = 26, ROWS = 12, LO = -.66, HI = 1.12;
const COL = { touch: [1, .965, .88], sound: [1, .24, .15], photo: [1, .76, .16], air: [.34, .55, 1], ink: [1, .98, .94] };
/* the ball leans a little, like one resting in a hand */
const TX = .66, TZ = -.24, cx = Math.cos(TX), sx = Math.sin(TX), cz = Math.cos(TZ), sz = Math.sin(TZ);
const toWorld = (X, Y, Z) => { const y1 = Y * cx - Z * sx, z1 = Y * sx + Z * cx; return [X * cz - y1 * sz, X * sz + y1 * cz, z1]; };
const toBall = (x, y, z) => { const X = x * cz + y * sz, y1 = -x * sz + y * cz; return [X, y1 * cx + z * sx, -y1 * sx + z * cx]; };
const G = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (x - C) / BR, dy = (C - y) / BR, q = dx * dx + dy * dy, rr = Math.hypot(x - C, y - C); let o = { i: (y * N + x) * 3, d: rr, on: rr < 30.4, b: 0 }; if (q < 1) { const z = Math.sqrt(1 - q), b = toBall(dx, dy, z), l = Math.max(0, -.42 * dx + .58 * dy + .7 * z); o.b = 1; o.lat = Math.asin(Math.max(-1, Math.min(1, b[1]))); o.lon = Math.atan2(b[0], b[2]); o.sh = .3 + .7 * Math.pow(l, 1.15); o.edge = Math.min(1, (1 - q) * 5); } G.push(o); }
const rowLat = r => LO + (Math.max(-.3, Math.min(11.3, r)) + .5) * (HI - LO) / ROWS;
const tri = u => { u = u - Math.floor(u); return u < .5 ? 4 * u - 1 : 3 - 4 * u; };

/* one round of chrysanthemum stitching: n petals between two heights, m parallel threads */
function kiku(g, rot, n, hi, lo, m, gap) { const t = tri((g.lon + rot) * n / TAU), c = Math.max(.18, Math.cos(g.lat)), sl = (hi - lo) * n / Math.PI / c, w = BR / Math.sqrt(1 + sl * sl * .8); let v = 0; for (let j = 0; j < m; j++) { const L = (hi + lo) / 2 + (hi - lo) / 2 * t - j * gap, d = Math.abs(g.lat - L) * w; v = Math.max(v, (1 - j * .2) * Math.max(0, 1.15 - d * .85)); } return Math.min(1, v) * .8; }

/* 5 x 7 dot letters */
const F7 = { A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543', 0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E', ':': '0036360000', '+': '08083E0808', '-': '0808080808', '.': '0060600000', '#': '143E143E14', '♭': '7F28281000', '?': '0201510906', ' ': '00' };
const glyph = {}; for (const k in F7) glyph[k] = F7[k].match(/../g).map(h => parseInt(h, 16));
const KJ = [['0', '0', '70', '7ff8', '7ff80', '40c00', 'c00', 'c00', '7fffc', 'ffffc', 'c00', 'c00', 'c00', '1ffffe', '1ffffe', 'c00', 'c00', 'c00', 'c00', 'c00', 'c00', 'fc00'], ['0', '0', '60d8', '1e0dc', '1f80c6', '1f0ffe', '31ffe', '300c0', '3fcc6', '1feeec', '1f06ec', '302f8', '300f0', '3f3f8', '1fe7d8', '1f1cce', '318c6', '300c0', '303c6', '38006', '1fffe', 'fffc']];
const kanji = []; KJ.forEach((g, i) => g.forEach((h, y) => { const v = parseInt(h, 16); for (let x = 0; x < 22; x++) if (v >> (21 - x) & 1) kanji.push({ x: 7 + i * 24 + x, y: 19 + y, d: Math.random() * 900 }); }));

const make = () => new Float32Array(N * N * 3);
function put(o, x, y, c, v) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= N || y >= N || v <= 0) return; const i = (y * N + x) * 3; for (let k = 0; k < 3; k++) { const q = c[k] * v; if (q > o[i + k]) o[i + k] = q; } }
function text(o, s, y, c, v) { s = s.toUpperCase(); let w = -1; for (const ch of s) w += (ch === ' ' ? 3 : 6); let x = Math.round(C - (w - 1) / 2); for (const ch of s) { const g = glyph[ch]; if (g && ch !== ' ') g.forEach((b, i) => { for (let r = 0; r < 7; r++) if (b >> r & 1) put(o, x + i, y + r, c, v); }); x += ch === ' ' ? 3 : 6; } }
/* one letter, twice the size, with its sharp or flat */
function big(o, s, x, y, c, v) { const g = glyph[s[0]]; if (!g) return; g.forEach((b, i) => { for (let r = 0; r < 7; r++) if (b >> r & 1) for (let p = 0; p < 4; p++) put(o, x + i * 2 + (p & 1), y + r * 2 + (p >> 1), c, v); }); if (s[1]) glyph[s[1] === 'b' ? '♭' : '#'].forEach((b, i) => { for (let r = 0; r < 7; r++) if (b >> r & 1) put(o, x + 11 + i, y - 1 + r, c, v); }); }
/* what you play, drawn the way sand settles on a ringing plate: only the places that stay still.
   L: { s: how many petals, k: how far apart the rings of each note are, ph, rot, a: light, z: size }. wv: the real wave, bending it */
const PX = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) PX.push([Math.hypot(x - C, y - C) / 30, Math.atan2(y - C, x - C)]);
const field = new Float32Array(N * N);
function plate(o, L, wv, hole) {
  const n = L.k.length, z = Math.max(.05, L.z);
  for (let i = 0; i < N * N; i++) { let [r, th] = PX[i]; if (r > 1.09) { field[i] = 9; continue; } r = (r + (wv ? wv[((th + Math.PI) / TAU * 255) | 0] : 0)) / z; let v = 0; const c1 = Math.cos(L.s * (th + L.rot)), c2 = 2 * c1 * c1 - 1; for (let j = 0; j < n; j++) { const w = j % 3, q = Math.cos(Math.PI * L.k[j] * r - L.ph * (1 + j * .13)); v += (w === 1 ? .7 * q : q * (w ? c2 : c1)) * (w === 2 ? .55 : j ? .7 : 1) * Math.min(1, r * (w ? 2.6 : 1.8)); } field[i] = v; }
  for (const g of G) { if (!g.on) continue; const i = g.i / 3, x = i % N, y = i / N | 0; if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue; const e = Math.min(1, (30 - g.d) / 2.2) * (hole ? Math.max(0, Math.min(1, (g.d - hole) / 2.5)) : 1); if (e <= 0) continue;
    const v = field[i], gx = (field[i + 1] - field[i - 1]) / 2, gy = (field[i + N] - field[i - N]) / 2, gr = Math.hypot(gx, gy), d = Math.abs(v) / (gr + .03), a = (Math.max(0, Math.min(1, 1.22 - d)) * Math.min(1, .12 + gr * 8) + Math.max(0, v) * .05) * e * L.a; if (a > .015) { o[g.i] = Math.max(o[g.i], a * COL.ink[0]); o[g.i + 1] = Math.max(o[g.i + 1], a * COL.ink[1]); o[g.i + 2] = Math.max(o[g.i + 2], a * COL.ink[2]); } }
}
function dim(o, k) { for (let i = 0; i < o.length; i++) o[i] *= k; }

/* v: { pos, th: { touch: [..], sound: [..], photo: [..] }, tex, texn, vol, mute, glow: {touch,sound,photo}, hits: [{th,k,r,a}], level, air, flat } */
const LEN = { touch: 32, sound: 40, photo: 48 };
function ball(o, v) {
  const lv = Math.min(1, (v.level || 0) * 5), rot = k => (v.pos % LEN[k]) / LEN[k] * TAU, rt = rot('touch'), rs = rot('sound'), rp = rot('photo'), on = k => v.th[k] && v.th[k].length && !(v.mute && v.mute[k]);
  const T = on('touch') ? Math.min(4, 1 + (v.th.touch.length / 6 | 0)) : 0, Sn = on('sound') ? 3 : 0, P = v.tex && !(v.mute && v.mute.photo), vv = v.vol || {}, gl = v.glow || {}, air = v.air == null ? .6 : v.air;
  for (const g of G) {
    if (!g.b) continue; let r, gg, b; const e = g.edge;
    /* the wound core: fine blue thread, brighter as the pad swells */
    const la = g.lon + rt * .5, core = (.13 + .15 * Math.pow(Math.max(0, Math.sin(g.lat * 21 + Math.sin(la * 3) * 1.3)), 2)) * g.sh * (.8 + lv * .9) * e, ab = (.35 + .65 * air); r = core * (1 - .52 * ab); gg = core * (1 - .28 * ab); b = core * (1 + .75 * ab);
    if (P) { const n = v.texn, u = ((g.lon + rp) / Math.PI % 2 + 2) % 2, mu = u < 1 ? u : 2 - u, px = Math.min(n - 1, mu * n | 0), py = Math.min(n - 1, (.5 - g.lat / 2.4) * n | 0), q = py >= 0 ? v.tex[py * n + px] : 0, c = q * e * .92, w = q * q * g.sh * e * (.48 + .5 * (vv.photo == null ? .7 : vv.photo) + .4 * (gl.photo || 0)); r = r * (1 - c) + w; gg = gg * (1 - c) + w * .7; b = b * (1 - c) + w * .16; }
    /* embroidery: threads zig-zag between the poles, like a chrysanthemum temari */
    if (T) { const a = kiku(g, rt, 8, 1.2, .1, T, .15) * e, c = Math.min(1, a * 1.25), w = a * g.sh * (.45 + .68 * vv.touch + (gl.touch || 0) * .35); r = r * (1 - c) + w; gg = gg * (1 - c) + w * .95; b = b * (1 - c) + w * .82; }
    if (Sn) { const a = kiku(g, rs + .39, 5, .98, -.5, Sn, .13) * e, c = Math.min(1, a * 1.3), w = a * g.sh * (.62 + .75 * vv.sound + (gl.sound || 0) * .45); r = r * (1 - c) + w; gg = gg * (1 - c) + w * .15; b = b * (1 - c) + w * .07; }
    const i = g.i; o[i] = Math.max(o[i] * .55, Math.min(1, r)); o[i + 1] = Math.max(o[i + 1] * .55, Math.min(1, gg)); o[i + 2] = Math.max(o[i + 2] * .55, Math.min(1, b));
  }
  /* stitches */
  for (const th of ['photo', 'sound', 'touch']) { if (!on(th)) continue; for (const q of v.th[th]) { const p = place(th, q.k, q.r, v.pos); if (p[2] < .08) continue; const near = Math.max(0, 1 - Math.abs(p[3]) * 2.2), a = Math.min(1, .62 + .5 * p[2]), c = COL[th], X = Math.round(p[0]), Y = Math.round(p[1]); for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) if (Math.abs(x) + Math.abs(y) < 4) { const i = ((Y + y) * N + X + x) * 3; if (i >= 0 && i < o.length) for (let k = 0; k < 3; k++) o[i + k] *= .3; } put(o, X, Y, c, a); const s = a * (.6 + .4 * near); put(o, X + 1, Y, c, s); put(o, X - 1, Y, c, s); put(o, X, Y + 1, c, s); put(o, X, Y - 1, c, s); if (near > .55) for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(o, X + x, Y + y, c, (near - .55) * 1.6); } }
  /* every note opens a ring of light */
  for (const h of v.hits || []) { const p = h.x != null ? [h.x, h.y] : place(h.th, h.k, h.r, v.pos), R = 1.5 + h.a * 15, q = Math.pow(1 - h.a, 1.6) * (h.v || .7), c = COL[h.th]; if (h.a < .18) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) put(o, p[0] + x, p[1] + y, COL.ink, (1 - h.a / .2) * (x && y ? .6 : 1)); const m = Math.ceil(R * 6.6); for (let j = 0; j < m; j++) { const a = j / m * TAU, X = p[0] + Math.cos(a) * R, Y = p[1] + Math.sin(a) * R; if (Math.hypot(X - C, Y - C) < 29.8) put(o, X, Y, c, q * .85); } }
}
/* where a stitch is on the glass right now: x, y, depth, angle from the front */
function place(th, k, r, pos) { const L = LEN[th]; let a = ((k - pos % L) / L % 1 + 1) % 1; if (a > .5) a -= 1; a *= TAU; const la = rowLat(r), cl = Math.cos(la), w = toWorld(Math.sin(a) * cl, Math.sin(la), Math.cos(a) * cl); return [C + w[0] * BR, C - w[1] * BR, w[2], a]; }
/* and back: which stitch is under a finger */
function under(nx, ny, pos) { let x = nx * C / BR, y = -ny * C / BR; const q = Math.hypot(x, y); if (q > .97) { x *= .97 / q; y *= .97 / q; } const b = toBall(x, y, Math.sqrt(1 - x * x - y * y)), lat = Math.asin(b[1]), lon = Math.atan2(b[0], b[2]); return { k: ((Math.round(pos + lon / TAU * 32) % 32) + 32) % 32, r: Math.max(0, Math.min(ROWS - 1, Math.round((lat - LO) / (HI - LO) * ROWS - .5))) }; }

/* paint the matrix on a canvas: small picture, scaled up, seen through a mask of round holes, plus a soft glow */
const small = document.createElement('canvas'); small.width = small.height = N; const sg = small.getContext('2d'), im = sg.createImageData(N, N), masks = new Map();
function mask(px) { let m = masks.get(px); if (m) return m; m = document.createElement('canvas'); m.width = m.height = px; const g = m.getContext('2d'), s = px / N; g.fillStyle = '#070708'; g.fillRect(0, 0, px, px); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (const q of G) if (q.on) { const j = q.i / 3, x = j % N, y = j / N | 0; g.moveTo((x + .5) * s + s * .385, (y + .5) * s); g.arc((x + .5) * s, (y + .5) * s, s * .385, 0, TAU); } g.fill(); if (masks.size > 5) masks.clear(); masks.set(px, m); return m; }
function paint(g, x, y, px, o, glow) {
  const d = im.data, n = N * N; for (let i = 0; i < n; i++) { const a = o[i * 3], b = o[i * 3 + 1], c = o[i * 3 + 2], f = v => 255 * Math.min(1, .085 + .915 * Math.pow(v, .8)); d[i * 4] = f(a); d[i * 4 + 1] = f(b); d[i * 4 + 2] = f(c); d[i * 4 + 3] = 255; } sg.putImageData(im, 0, 0);
  px = Math.round(px); g.save(); g.beginPath(); g.arc(x + px / 2, y + px / 2, px / 2, 0, TAU); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(small, x, y, px, px); g.drawImage(mask(px), x, y);
  if (glow !== 0) { g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = glow || .2; g.drawImage(small, x, y, px, px); } g.restore();
}
/* 手毬 forms dot by dot, falls, bounces and is gone */
function intro(o, t, fall) { if (t > fall + 1450) return false; const ft = Math.max(0, t - fall); for (const p of kanji) { let a = Math.min(1, Math.max(0, (t - p.d) / 300)), y = p.y; if (ft > 0) { const u = Math.max(0, ft - p.d * .24) / 1000; y = p.y + 62 * u * u; if (y > 55) y = 55 - (y - 55) * .35; a *= Math.max(0, 1 - ft / 1300); } if (a > 0) put(o, p.x, y, COL.ink, a); } return true; }

window.BALL = { N, C, BR, G, COL, make, put, text, big, plate, dim, ball, place, under, paint, intro };
})();
