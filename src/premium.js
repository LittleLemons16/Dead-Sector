// The premium guns: their own models, and how their shots look. Stats and prices are in arsenal.js.
import { M4, METAL, PLAIN } from './mesh.js';
import { GUN3D, K } from './guns3d.js';
import { pi, sm, ri, he } from './guns3d2.js';
import { rand, TAU } from './util.js';
const GOLD = 0xd9a63a, DK = 0x121317, BONE = 0xe4dcc4, H = Math.PI / 2;
const VK = [, 'R_', 'B_', 'L_'];
export const lookOf = (it) => it.v === 4 && GUN3D['P_' + it.g] ? 'P_' + it.g : it.v ? VK[it.v] + it.g : it.g;

// ---------------------------------------------------------------- models
const lamp = (m, x, y, z, l, w, h, c) => { K.glow(m).box(x, y, z, l, w, h, c, 0); }, both = (f) => { f(-1); f(1); };
const spike = (m, a, b, r, c, gloss = .8) => m.style(METAL, gloss).cyl(a, b, r, .08, c, 7);
// a flat blade lying sideways, so it shows from above. pts are x, y
const wing = (m, z, pts, c, th = .5, mat = METAL) => both((s) => { m.push(M4.t(0, 0, z), M4.rx(H)); m.style(mat, .7).prof(pts.map(([x, y]) => [x, y * s]), -th / 2, th / 2, c); m.pop().pop(); });
const hoop = (m, x, z, r, c, w = .8, n = 14) => { K.met(m); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; m.cyl([x, Math.cos(a) * r, z + Math.sin(a) * r], [x, Math.cos(b) * r, z + Math.sin(b) * r], w, w, c, 6); } };
const dress = (k, f) => { const G = GUN3D['P_' + k], base = G.f; G.f = (m, a) => { base(m, a); f(m); }; };

pi('P_mortal', { c: DK, f: 0x6a1016, L: 20, H: 6.4, B: 5, r: 1.5, si: 0, mz: 1, ac: 0 });
dress('mortal', (m) => { // black slide, red hourglass, eight legs folded along the barrel
  lamp(m, 5, 0, 5.55, 13, .9, .5, 0xff2a22); for (const s of [-1, 1]) { K.glow(m); m.prof([[2, 5.2], [7, 5.2], [4.5, 3.4]], s * 1.45 - .12, s * 1.45 + .12, 0xff2a22); m.prof([[2, 1.6], [7, 1.6], [4.5, 3.4]], s * 1.45 - .12, s * 1.45 + .12, 0xff2a22); }
  both((s) => { for (let i = 0; i < 4; i++) { const x = 1 + i * 3.4, y = s * (4.6 + i * .5); m.style(METAL, .9).cyl([x, s * 1.3, 4], [x + 2.2, y, 6.2], .55, .5, 0x2a2b31, 6); m.cyl([x + 2.2, y, 6.2], [x + 8, s * (3 + i * .3), 2.4], .5, .1, 0x2a2b31, 6); m.ell(x + 2.2, y, 6.2, .75, .75, .75, 0xb3201c, 6); } });
  both((s) => spike(m, [17, s * 1, 1.6], [22, s * .5, -2.4], .8, BONE)); });
sm('P_razorback', { c: 0xe2a412, f: DK, L: 21, H: 5, g: 4, B: 5, slab: 1, mag: ['top', 9, 0x1b1c1f], mz: 1, si: 0, ac: 0 });
dress('razorback', (m) => { // striped body, a stinger, two pairs of wings
  K.met(m); for (let i = 0; i < 4; i++) m.box(-4 + i * 4.6, 0, 2.6, 1.9, 3.5, 5.4, DK, .2); m.style(METAL, .8).ell(-10, 0, 2.6, 6, 3.1, 3.4, 0xe2a412, 14); for (let i = 0; i < 3; i++) m.cyl([-8 - i * 2.6, 0, 2.6], [-9.2 - i * 2.6, 0, 2.6], 3.25 - i * .5, 3.05 - i * .55, DK, 14); spike(m, [-15, 0, 2.6], [-21, 0, 1], 1.1, DK);
  wing(m, 6.2, [[7, 1.4], [3, 2], [-9, 9.5], [-12, 8.6], [-9, 5], [1, 1]], 0xf3e7bd, .35, PLAIN); wing(m, 5, [[12, 1.4], [9, 2], [2, 8], [-1, 8], [3, 3.6], [7, 1]], 0xd9c88f, .35, PLAIN); m.style(PLAIN, .2).prof([[2, 5.6], [-8, 12.5], [-12, 12], [-7, 6]], -.2, .2, 0xf3e7bd);
  both((s) => { K.glow(m).ell(17.4, s * 1.8, 4, 1.7, 1, 1.3, 0x9dff3a, 8); }); });
ri('P_redoubt', { c: 0x1d3f96, f: BONE, H: 6, W: 3.8, mag: ['box', 10, GOLD], mw: 3.8, st: 1, g: 13, B: 9, r: 1.3, bc: GOLD, si: 2, ss: 10, mz: 1, ac: 0 });
dress('redoubt', (m) => { // royal blue and gold, a crown around the barrel
  K.met(m).box(4, 0, 5.9, 17, 4.1, .8, GOLD, .2); m.box(4, 0, -.2, 17, 4.1, .8, GOLD, .2); hoop(m, 25.5, 3.1, 3.1, GOLD, .9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); spike(m, [25.6, c * 3.2, 3.1 + s * 3.2], [30.5, c * 4.6, 3.1 + s * 4.6], .9, GOLD); K.glow(m).ell(25.4, c * 3.9, 3.1 + s * 3.9, .8, .8, .8, i & 1 ? 0xff4a3a : 0x59c8ff, 6); }
  both((s) => { lamp(m, 18, s * 1.9, 3.4, 10, .4, .8, 0x59c8ff); m.style(METAL, .8).prof([[-3, 6.2], [6, 6.2], [1.5, .4]], s * 2 - .15, s * 2 + .15, GOLD); lamp(m, 1.5, s * 2.2, 4.2, 2.2, .2, 2.2, 0xff4a3a); }); wing(m, 5, [[-6, 1], [-8, 5], [-15, 6.5], [-12, 1]], GOLD); });
ri('P_overpass', { c: 0x2a2440, f: DK, L: 21, H: 6, W: 3.8, g: 15, B: 19, r: 1.2, bc: 0x8f8aa6, si: 2, ss: 18, mag: ['box', 7, 0x2a2440], mw: 4, st: 3, mz: 1, ex: ['bipod'], ac: 0 });
dress('overpass', (m) => { // a bone skull, a scythe under the barrel, glowing rails
  both((s) => { K.met(m).box(31, s * 2.5, 3.1, 24, .9, 1.6, 0x3b3458, .2); lamp(m, 31, s * 2.5, 4.05, 23, .7, .4, 0xb07aff); }); for (let i = 0; i < 4; i++) K.met(m).box(21 + i * 6.4, 0, 3.1, 1.2, 6.2, 2.6, 0x1b1828, .2);
  m.style(METAL, .15).ell(15.6, 0, 7.4, 3.2, 2.7, 2.6, BONE, 12); m.box(18, 0, 5.6, 2.6, 3, 1.6, BONE, .4); both((s) => K.glow(m).ell(17.7, s * 1.15, 7.7, .95, .85, .85, 0xb07aff, 7)); m.style(METAL, .9).prof([[17, 0], [38, .4], [33, -2.6], [26, -6.5], [15, -8.4], [22, -4.6]], -.3, .3, 0xc3c0d2); wing(m, 3, [[-6, 1], [-13, 6], [-19, 6.4], [-14, 1]], 0x3b3458); });
he('P_quadjack', { c: 0xcfe2ea, f: 0x27465a, L: 14, B: 21, g: 0, r: .3, st: 1, sl: 10, ex: ['quad'], lh: 15, ac: 0, H: 7, W: 5 });
dress('quadjack', (m) => { // four frozen barrels with ice growing out of them
  for (const [x, y, z, dx, dy, dz, r] of [[11, 2.4, 5, 5, 6, 5, 1.6], [11, -2.4, 5, 4, -7, 4, 1.7], [15, 2.6, 3, 7, 6.5, 0, 1.4], [16, -2.6, 3, 7, -5.6, 1, 1.4], [12, 0, 6, 5, 1, 7.5, 1.7], [17, 0, 6, 6, -.6, 5, 1.3], [7, 1, 6, 1, 2, 6, 1.3], [22, 2.4, 3, 6, 3.4, 1, 1], [23, -2.4, 3, 6, -3.4, 1, 1], [14, 0, 0, 5, 0, -6, 1.4]]) { m.style(PLAIN, .9).cyl([x, y, z], [x + dx, y + dy, z + dz], r, .1, 0x8fdcff, 5); m.cyl([x, y, z], [x + dx * .62, y + dy * .62, z + dz * .62], r * .55, .1, 0xf4fdff, 5); }
  for (const x of [20, 29]) K.met(m).box(x, 0, 3.1, 1.6, 6.8, 6.8, 0x27465a, .6); lamp(m, 1, 0, 6.5, 9, 1.4, .5, 0x6fe0ff); both((s) => lamp(m, 2, s * 2.6, 2.6, 8, .3, 2.4, 0x6fe0ff)); });
he('P_warhorse', { c: 0xa06a1e, f: 0x3a1410, L: 21, H: 6.6, W: 4.6, B: 22, r: 1.7, bc: 0xd9a63a, mag: ['belt', 12, 0x5a1a12], st: 1, mz: 3, ex: ['bipod'], si: 0, ac: 0 });
dress('warhorse', (m) => { // a pipe organ with a barrel
  const pipe = (a, b, r) => { m.style(METAL, .9).cyl(a, b, r, r * 1.12, GOLD, 10); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); K.glow(m).cyl(b, b.map((v, i) => v + d[i] / l * .15), r * .75, r * .75, 0xff7a20, 8); };
  both((s) => { for (let i = 0; i < 4; i++) pipe([1 + i * 1.2, s * (2.9 + i * 1.75), 5.4 - i * .7], [24 - i * 4.2, s * (2.9 + i * 1.75), 5.4 - i * .7], .95); K.met(m).box(4, s * 5.4, 3.6, 2, 7, 2.4, 0x3a1410, .4); }); for (let i = 0; i < 5; i++) pipe([-4 + i * 2.8, 0, 5.4], [-7 + i * 2.8, 0, 14.5 - Math.abs(i - 2) * 1.9], 1.15);
  hoop(m, 26, 3.1, 2.6, GOLD, .7); hoop(m, 31, 3.1, 2.4, GOLD, .7); lamp(m, 5, 0, 6.2, 14, 1, .5, 0xff7a20); });
he('P_popcorn', { c: 0xb01c1a, f: DK, L: 18, H: 7, W: 5, g: 0, B: 15, r: 2.7, bc: 0xb01c1a, mag: ['drum', 15, 0xb01c1a], st: 1, sl: 9, si: 0, ac: 0 });
dress('popcorn', (m) => { // red lacquer, a gold mouth, rockets strapped to the sides
  m.style(METAL, .9).cyl([24, 0, 3.1], [30.5, 0, 3.1], 2.9, 5, GOLD, 16); m.cyl([30.5, 0, 3.1], [30.7, 0, 3.1], 4.2, 4.2, 0x1a0604, 16); hoop(m, 19, 3.1, 3, GOLD, .7); hoop(m, 14.5, 3.1, 3, GOLD, .7); K.met(m).box(4, 0, 6.5, 18, 5.3, .8, GOLD, .2);
  const FW = [0xffd34a, 0xff7a3a, 0x7dff6a, 0x4fd8ff], C = [0x4fd8ff, 0xffd34a, 0x7dff6a, 0xff6ad0]; both((s) => { for (let i = 0; i < 2; i++) { const y = s * (4.4 + i * 3), z = 4 - i * 1.4, x = 13 - i * 4, c = C[(s > 0 ? 2 : 0) + i]; m.style(PLAIN, .4).cyl([x - 12, y, z], [x, y, z], 1.35, 1.35, i ? BONE : 0xc93a2c, 10); K.glow(m).cyl([x, y, z], [x + 3.6, y, z], 1.7, .1, c, 10); m.style(METAL, .3).cyl([x - 18, y, z], [x - 11, y, z], .3, .3, 0x8a6a3a, 5); } });
  for (const s of [-1, 1]) { m.style(METAL, .8).cyl([7.9, s * 2.25, -4.9], [7.9, s * 2.34, -4.9], 6.2, 6.2, GOLD, 18); m.cyl([7.9, s * 2.34, -4.9], [7.9, s * 2.4, -4.9], 5.1, 5.1, 0x4a0d0c, 18); } for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = H + i / 8 * TAU, b = a + TAU / 16, c = a - TAU / 16, x = 7.9, z = -4.9; K.glow(m).prof([[x + Math.cos(a) * 4, z + Math.sin(a) * 4], [x + Math.cos(b) * 1.7, z + Math.sin(b) * 1.7], [x, z], [x + Math.cos(c) * 1.7, z + Math.sin(c) * 1.7]], s * 2.45 - .1, s * 2.45 + .1, FW[i % 4]); } });
he('P_coilgun', { c: 0xdfe5ea, f: 0x20242c, slab: 1, L: 22, H: 6.4, W: 4.4, g: 5, B: 2, r: 1, st: 1, sl: 10, si: 0, ac: 0 });
dress('coilgun', (m) => { // two long rails with light between them and rings around
  both((s) => { m.style(METAL, .9).prof([[16, 5.2], [43, 4.4], [46, 3.1], [43, 1.8], [16, .6]], s * 3 - .7, s * 3 + .7, 0xdfe5ea); lamp(m, 31, s * 2.2, 3.1, 26, .25, 1.5, s > 0 ? 0xff5aa8 : 0x4fe0ff); lamp(m, 30, s * 3, 5, 22, .8, .3, s > 0 ? 0xff5aa8 : 0x4fe0ff); lamp(m, 3, s * 2.3, 3.4, 13, .25, 1.2, s > 0 ? 0xff5aa8 : 0x4fe0ff); lamp(m, 30, s * 3.75, 3.1, 25, .2, .9, s > 0 ? 0xff5aa8 : 0x4fe0ff); m.style(METAL, .5).prof([[-6, -1.6], [15, 0], [21, -.6], [16, -2.8], [-4, -3.6]], s * 1.6 - .4, s * 1.6 + .4, 0x20242c); m.prof([[-6, 6.4], [-14, 9.4], [-17, 9.2], [-11, 5.4]], s * 1.4 - .3, s * 1.4 + .3, 0x4fe0ff); });
  for (const [x, c] of [[22, 0x20242c], [29, 0x4fe0ff], [36, 0xff5aa8]]) hoop(m, x, 3.1, 5.2 - (x - 22) * .06, c === 0x20242c ? c : 0x39404c, .85, 16); K.glow(m).ell(16.5, 0, 6, 2.3, 2.3, 1.7, 0xf2fbff, 12); wing(m, 4, [[2, 2], [-6, 7.5], [-16, 8.5], [-12, 2]], 0xdfe5ea, .8); });
GUN3D.P_popcorn.muz = [31, 3]; GUN3D.P_coilgun.muz = [46, 3];

// ---------------------------------------------------------------- shots
// c main light, d second light, glow: where the gun itself shines (x along the gun, size)
const FIRE = [[.4, 1.5, 2], [2, 1.5, .4], [.7, 2, .6], [2, .6, 1.5], [2, .45, .3]];
// Live Wire: not a premium gun, but it has a look and shots of its own too
ri('livewire', { c: 0x2b3a44, f: 0x6b3f22, wood: 1, L: 13, g: 8, B: 15, r: 1.5, st: 4, si: 0, ac: 0, lh: 15 });
{ const G = GUN3D.livewire, base = G.f; G.f = (m, a) => { base(m, a); K.met(m); for (let i = 0; i < 5; i++) m.cyl([18.5 + i * 3.3, 0, 3.1], [20 + i * 3.3, 0, 3.1], 2.9 - i * .16, 2.9 - i * .16, 0xc07a34, 14); // copper coils, a glass tube, the lever
  lamp(m, 24.5, 0, 6.1, 15, .8, .5, 0x7fe4ff); both((s) => lamp(m, 3, s * 1.75, 3.2, 8, .3, 2, 0x7fe4ff)); K.glow(m).cyl([-1, 0, 6.6], [8, 0, 6.6], 1.25, 1.25, 0x9feaff, 10); K.met(m); for (const x of [-1.6, 3, 8]) m.cyl([x, 0, 6.6], [x + 1, 0, 6.6], 1.6, 1.6, 0xc07a34, 12);
  for (let i = 0; i < 12; i++) { const p = i / 12 * TAU, q = (i + 1) / 12 * TAU; m.cyl([1 + Math.cos(p) * 5, 0, -3.4 + Math.sin(p) * 2.6], [1 + Math.cos(q) * 5, 0, -3.4 + Math.sin(q) * 2.6], .6, .6, 0xc07a34, 6); } both((s) => spike(m, [33, s * 1.6, 3.1], [39.5, s * 3, 3.1], .8, 0xc3ccd2)); }; }
// The better versions of every gun keep their shape and get their own paint. The part with the most surface takes the main colour,
// the next one the second, the rest is shaded by how bright it was. Lights take the colour of the shots
const mix = (c, k) => ((c >> 16) * k | 0) << 16 | ((c >> 8 & 255) * k | 0) << 8 | (c & 255) * k | 0;
const PAINT = { R_: { a: 0xa81c17, b: 0x202226, r: (l) => mix(0xb4b8c0, .1 + l * .42), l: 0xff4634, m: 0 }, B_: { a: 0, r: (l) => { const q = Math.round(9 + l * 30); return q << 16 | q + 1 << 8 | q + 4; }, l: 0xdfe6ff, m: 1 }, L_: { a: 0xe4d9bd, b: 0xc18f2f, r: (l) => mix(0xd8b98a, .16 + l * .45), l: 0x86ffae, m: 0 } };
for (const k of Object.keys(GUN3D)) if (k[1] !== '_') for (const v in PAINT) { const G = GUN3D[k], Q = PAINT[v]; GUN3D[v + k] = { ...G, f(m, a) {
  const V = m.v, n = V.length, A = {}; G.f(m, a); const lit = (i) => V[i + 8] === PLAIN && V[i + 7] === 0; if (Q.a) for (let i = n; i < V.length; i += 27) { if (lit(i) || V[i + 6] === a) continue; const p = (q, w) => V[i + q * 9 + w] - V[i + w], [x, y, z, s, t, u] = [p(1, 0), p(1, 1), p(1, 2), p(2, 0), p(2, 1), p(2, 2)]; A[V[i + 6]] = (A[V[i + 6]] || 0) + Math.hypot(y * u - z * t, z * s - x * u, x * t - y * s); }
  const [c0, c1] = Object.entries(A).sort((p, q) => q[1] - p[1]).map((q) => +q[0]); for (let i = n; i < V.length; i += 9) { const c = V[i + 6]; if (c === a) continue; if (lit(i)) { V[i + 6] = Q.l; continue; } const l = ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255; V[i + 6] = Q.a && c === c0 ? Q.a : Q.a && c === c1 ? Q.b : Q.r(l); V[i + 7] = Math.max(V[i + 7], Q.m ? .75 : c === c1 ? .7 : .45); if (Q.m || c === c1) V[i + 8] = METAL; } } }; }
export const STYLE = {
  livewire: { k: 'livewire', c: [.5, 1.5, 2.1], d: [1.5, 2, 2.1], glow: [[4, 18], [26, 22]], snd: [.4, .05] },
  mortal: { k: 'mortal', c: [2.1, .22, .18], d: [2, 1.4, 1.2], glow: [[5, 26], [18, 14]], snd: [.4, .04] },
  razorback: { k: 'razorback', c: [2, 1.35, .2], d: [.9, 1.9, .3], glow: [[17, 16], [-8, 14]], snd: [.2, .05] },
  redoubt: { k: 'redoubt', c: [.45, 1.15, 2.1], d: [2, 1.45, .5], glow: [[18, 18], [26, 22]], snd: [.3, .05] },
  overpass: { k: 'overpass', c: [1.25, .7, 2.1], d: [1.9, 1.7, 2.1], glow: [[17, 14], [28, 18], [38, 18]], snd: [.6, 0] },
  quadjack: { k: 'quadjack', c: [.6, 1.6, 2.1], d: [1.6, 2, 2.1], glow: [[4, 20], [18, 28]], snd: [.45, 0] },
  warhorse: { k: 'warhorse', c: [2.1, .95, .2], d: [2.1, 1.6, .7], glow: [[5, 24], [22, 20]], snd: [.24, .04] },
  popcorn: { k: 'popcorn', c: [2.1, 1.3, .4], d: [2, .5, .3], glow: [[8, 20], [29, 18]], snd: [.3, .04] },
  coilgun: { k: 'coilgun', c: [.45, 1.6, 2.1], d: [2.1, .6, 1.3], glow: [[17, 22], [28, 22], [40, 22]], snd: [.6, 0] },
};
// Redline shoots red, Black shoots white light through black smoke, Last Light shoots the green flash of a sunset
const VER = [, { k: 'red', ver: 1, c: [2.1, .16, .1], d: [2.1, .95, .6], glow: [[6, 18]] }, { k: 'black', ver: 2, c: [1.35, 1.45, 1.9], d: [2.1, 2.1, 2.1], glow: [[6, 16]] }, { k: 'dawn', ver: 3, c: [.4, 1.9, .85], d: [2.1, 1.7, .6], glow: [[6, 20]] }];
const VWIRE = VER.map((q) => ({ ...STYLE.livewire, c: q.c, d: q.d, ver: q.ver }));
export const styleOf = (it) => it.v === 4 ? STYLE[it.g] : it.g === 'livewire' ? it.v ? VWIRE[it.v] : STYLE.livewire : it.v ? VER[it.v] : null;
const SOFT = { flame: 1, cryo: 1, acid: 1, beam: 1 }, soot = (f, x, y, vx, vy, k = 1) => f.add('smoke' + (Math.random() * 2 | 0), x, y, 26, vx, vy, 8, .5 * k, 6 * k, 22 * k, .02, .02, .03, .62, 0, 1, 2);
const CHORD = [1, 1.189, 1.335, 1.498], n = (f, k) => { const v = k * f.dens; return (v | 0) + (Math.random() < v % 1 ? 1 : 0); }; // fewer pieces on weaker phones
const spray = (f, x, y, an, wide, k, v0, v1, life, size, c, kind = 'spark', drag = 3) => { for (let i = n(f, k); i--;) { const a = an + rand(-wide, wide), v = rand(v0, v1); f.add(kind, x, y, 28, Math.cos(a) * v, Math.sin(a) * v, rand(0, 40), life * rand(.6, 1.2), size * rand(.7, 1.3), 2, ...c, 1, 1, 0, drag, a); } };
const ring = (f, x, y, a, b, t, c, al = .8) => f.add('ring', x, y, 27, 0, 0, 0, t, a, b, ...c, al, 1);

// When it fires
export function fired(G, a, g, x, y) {
  const s = g.st, f = G.fx, an = a.aim, cs = Math.cos(an), sn = Math.sin(an), k = s.k; if (SOFT[g.g.kind]) return; const at = (d, kind, size, c, t = .07, r = an) => f.add(kind, x + cs * d, y + sn * d, 28, 0, 0, 0, t, size, size * .7, ...c, 1, 1, 0, 0, r); let rate = 1;
  at(6, 'glow', k === 'razorback' || k === 'warhorse' ? 40 : 60, s.c.map((v) => v * .5), .08);
  if (k === 'mortal') { for (const q of [-.7, -.35, .35, .7]) f.add('streak', x + Math.cos(an + q) * 16, y + Math.sin(an + q) * 16, 28, 0, 0, 0, .09, 34, 26, ...s.c, 1, 1, 0, 0, an + q); spray(f, x, y, an, .5, 6, 120, 380, .25, 11, s.c); }
  else if (k === 'razorback') { if (g.sh & 1) spray(f, x, y, an, .6, 2, 60, 220, .3, 9, s.d); }
  else if (k === 'redoubt') { ring(f, x + cs * 8, y + sn * 8, 8, 40, .14, s.d, .7); spray(f, x, y, an, .35, 3, 160, 380, .2, 11, s.d); }
  else if (k === 'overpass') { ring(f, x, y, 14, 120, .35, s.c); at(26, 'flash1', 90, s.c, .1); spray(f, x, y, an, .7, 14, 60, 420, .5, 14, s.c); for (const q of [-1, 1]) spray(f, x, y, an + q * 1.6, .3, 5, 80, 240, .35, 12, s.d); }
  else if (k === 'quadjack') { at(30, 'flash0', 84, s.c.map((v) => v * .6), .08); for (let i = n(f, 9); i--;) { const q = an + rand(-.32, .32), v = rand(120, 460); f.add('smoke' + (i & 1), x, y, 26, Math.cos(q) * v, Math.sin(q) * v, 6, rand(.35, .7), 14, rand(44, 70), .62, .9, 1.1, .34, 0, .6, 3); } spray(f, x, y, an, .4, 14, 160, 560, .5, 8, s.d, 'flake'); }
  else if (k === 'livewire') { at(28, 'flash1', 70, s.c.map((v) => v * .6), .07); for (let i = n(f, 3); i--;) { const q = an + rand(-.3, .3), d = rand(70, 150); f.bolt(x, y, x + Math.cos(q) * d, y + Math.sin(q) * d, s.c, .1); } spray(f, x, y, an, .5, 8, 140, 480, .25, 11, s.d); if (a.human) G.later(.16, () => a.guns && G.gun(a) === g && a.relT <= 0 && G.sfx('rel1', a, .3, 1.25)); }
  else if (k === 'warhorse') { rate = CHORD[(g.sh >> 2) & 3]; for (const q of [-1, 1]) f.add('flame' + (g.sh % 3), x - cs * 12, y - sn * 12, 28, Math.cos(an + q * 1.1) * 150, Math.sin(an + q * 1.1) * 150, 8, .14, 24, 8, 2, .9, .25, .85, .8, 0, 0, an + q * 1.1); if (g.sh % 4 === 0) ring(f, x + cs * 14, y + sn * 14, 10, 62, .26, s.d, .55); }
  else if (k === 'popcorn') { spray(f, x, y, an, .4, 7, 90, 330, .35, 9, FIRE[g.sh % 5]); rate = 1 + (g.sh % 5) * .08; }
  else if (k === 'coilgun') { ring(f, x, y, 12, 90, .22, s.c); ring(f, x, y, 6, 58, .3, s.d); spray(f, x, y, an, .25, 10, 200, 620, .25, 14, s.c); }
  else if (k === 'red') spray(f, x, y, an, .55, 4, 120, 400, .25, 11, s.c);
  else if (k === 'black') { for (let i = n(f, 1.6); i--;) soot(f, x, y, cs * rand(30, 90) + rand(-16, 16), sn * rand(30, 90) + rand(-16, 16)); spray(f, x, y, an, .3, 2, 200, 460, .18, 10, s.d); }
  else if (k === 'dawn') { if (!(g.sh % 3) || g.g.rof < 5) ring(f, x + cs * 8, y + sn * 8, 8, 46, .2, s.d, .6); spray(f, x, y, an, .5, 3, 90, 300, .3, 10, s.d); }
  if (s.snd) G.sfx('pm_' + k, a, s.snd[0] * (a.human ? 1 : .4), rate, s.snd[1]);
}

// The shot in flight, every frame. ad(sprite, x, y, z, rot, w, h, colour, alpha)
export function drawShot(ad, b, t) {
  const s = b.st, k = s.k, dx = b.x - b.px, dy = b.y - b.py, l = Math.hypot(dx, dy); if (l < 1) return; const an = Math.atan2(b.dy, b.dx), L = Math.min(l * 2, 100), go = (w, h, c, o = 0, al = 1, back = 0) => ad('streak', b.x - b.dx * (L * w / 2 + back) - b.dy * o, b.y - b.dy * (L * w / 2 + back) + b.dx * o, 27, an, L * w, h, c, al), ph = b.left * .07;
  if (k === 'mortal') { go(1, 8, s.d); go(1.3, 24, s.c, 0, .7); go(1, 7, s.c, Math.sin(ph) * 8); go(1, 7, s.c, -Math.sin(ph) * 8); }
  else if (k === 'razorback') { const o = Math.sin(ph * 2.2 + b.id) * 6, x = b.x - b.dy * o, y = b.y + b.dx * o, w = Math.sin(t * 90 + b.id) * .5; go(.8, 10, s.c, o); ad('dot', x, y, 28, an, 8, 8, [2.1, 1.8, .9], 1); for (const q of [-1, 1]) ad('drop', x - b.dy * q * 6 - b.dx * 3, y + b.dx * q * 6 - b.dy * 3, 28, an + q * (1.9 + w), 14, 7, [1.4, 1.4, 1.1], .7); }
  else if (k === 'redoubt') { go(1.2, 26, s.c, 0, .8); go(1, 9, [2, 2, 2]); go(.7, 6, s.d, 6); go(.7, 6, s.d, -6); ad('glow', b.x, b.y, 28, 0, 34, 34, s.c, .9); }
  else if (k === 'overpass') { go(1.6, 34, s.c, 0, .8); go(1.4, 12, [2.1, 2, 2.1]); ad('glow', b.x, b.y, 28, 0, 70, 70, s.c, 1); }
  else if (k === 'quadjack') { go(.8, 9, s.c); ad('chip', b.x, b.y, 28, an + ph, 13, 13, s.d, 1); }
  else if (k === 'livewire') { go(1, 14, s.c, Math.sin(ph * 3 + b.x) * 4, .9); go(.8, 5, s.d, Math.sin(ph * 3 + b.x) * 4); }
  else if (k === 'warhorse') { go(1.2, 20, b.id & 1 ? s.c : [2.1, .5, .12], 0, .9); go(.8, 7, s.d); }
  else if (s.ver) { const w = b.o.g.g.pel ? .65 : 1; if (k === 'black') { go(1.1, 24 * w, [.34, .4, .62], 0, .75); go(1.2, 7 * w, s.d); } else { go(1.15, 21 * w, s.c, 0, .8); go(.9, 7 * w, s.d); if (k === 'dawn') ad('dot', b.x, b.y, 28, 0, 7 * w, 7 * w, [2.1, 2, 1.5], 1); } }
  else if (k === 'popcorn') { const c = FIRE[b.id % 5]; ad('glow', b.x, b.y, 28, 0, 46, 46, c, 1); ad('dot', b.x, b.y, 28, 0, 10, 10, [2, 2, 1.9], 1); go(1.6, 13, c, 0, .8); }
}
// What it leaves behind on the way (L = how far it just flew)
export function trail(G, b, L) {
  const s = b.st, f = G.fx, k = s.k, u = Math.random() * L, x = b.x - b.dx * u, y = b.y - b.dy * u;
  if (k === 'overpass') { const an = Math.atan2(b.dy, b.dx); for (let q = 0; q < L; q += 52) f.add('beam', b.x - b.dx * (q + 26), b.y - b.dy * (q + 26), 26, 0, 0, 0, .5, 54, 54, 1, .5, 1.8, .7, 1, 0, 0, an); if (Math.random() < .8) ring(f, x, y, 8, 46, .55, s.c, .6); }
  else if (k === 'razorback') { if (Math.random() < .4 * f.dens) f.add('glow', x, y, 26, rand(-14, 14), rand(-14, 14), 0, .4, 14, 3, .7, 1.6, .25, .8, 1); }
  else if (k === 'red') { if (Math.random() < .3 * f.dens) f.add('glow', x, y, 26, rand(-16, 16), rand(-16, 16), -10, .4, 11, 2, ...s.c, .8, 1); }
  else if (k === 'black') { if (Math.random() < .6 * f.dens) soot(f, x, y, rand(-8, 8), rand(-8, 8), .8); }
  else if (k === 'dawn') { if (Math.random() < .3 * f.dens) f.add('glow', x, y, 26, rand(-10, 10), rand(-24, -4), 20, .5, 11, 2, ...(Math.random() < .5 ? s.c : s.d), .8, 1); }
  else if (k === 'warhorse') { if (Math.random() < .35 * f.dens) f.add('flame' + (Math.random() * 3 | 0), x, y, 26, b.dx * 40, b.dy * 40, 16, .24, 14, 5, 2, .8, .2, .6, .85); }
  else if (k === 'mortal' || k === 'redoubt') { if (Math.random() < .7 * f.dens) f.add('glow', x, y, 26, rand(-20, 20), rand(-20, 20), 0, .3, 18, 3, ...(k === 'redoubt' ? s.d : s.c), .7, 1); }
  else if (k === 'quadjack') { if (Math.random() < .16 * f.dens) f.add('flake', x, y, 26, rand(-20, 20), rand(-20, 20), 0, .4, 6, 2, ...s.c, .9, 1); }
  else if (k === 'popcorn') { const c = FIRE[b.id % 5]; for (let i = n(f, 1.6); i--;) f.add('glow', b.x - b.dx * rand(0, L), b.y - b.dy * rand(0, L), 26, rand(-34, 34), rand(-34, 34), 0, .45, 12, 2, ...c, .9, 1); }
}
// Hitting a body or a wall
export function struck(G, s, x, y, an) {
  const f = G.fx, k = s.k, back = an + Math.PI; if (k === 'quadjack') { if (Math.random() < .5 * f.dens) spray(f, x, y, back, .9, 3, 60, 240, .35, 9, s.d, 'chip'); return; }
  f.add('glow', x, y, 28, 0, 0, 0, .1, k === 'overpass' ? 110 : 52, 16, ...s.c, 1, 1);
  if (k === 'mortal') { const r = rand(0, 1); for (let i = 0; i < 6; i++) { const a = r + i * TAU / 6; f.add('streak', x + Math.cos(a) * 15, y + Math.sin(a) * 15, 27, Math.cos(a) * 40, Math.sin(a) * 40, 0, .22, 32, 30, ...s.c, .9, 1, 0, 0, a); } ring(f, x, y, 22, 40, .22, s.c); }
  else if (k === 'livewire') { if (Math.random() < .5) { const a = rand(0, TAU), d = rand(24, 48); f.bolt(x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, s.c, .1); } spray(f, x, y, back, .9, 1.5, 80, 260, .22, 9, s.d); }
  else if (k === 'redoubt') { for (let i = n(f, 1.4); i--;) { const a = rand(0, TAU), d = rand(26, 52); f.bolt(x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, [.4, 1.1, 2], .1); } spray(f, x, y, back, .9, 2, 80, 260, .25, 10, s.d); }
  else if (k === 'overpass') { ring(f, x, y, 10, 74, .3, s.d); spray(f, x, y, an, .6, 8, 120, 420, .35, 13, s.c); }
  else if (k === 'black') { soot(f, x, y, rand(-20, 20), rand(-20, 20)); spray(f, x, y, back, .8, 2, 100, 320, .2, 10, s.d); }
  else spray(f, x, y, back, .8, 2, 80, 300, .25, 10, k === 'razorback' ? s.d : s.c);
}
// A kill
export function slain(G, s, x, y) {
  const f = G.fx, k = s.k, now = G.t; if (now - (s.at || -1) < .05 && now >= s.at) return; s.at = now; // a crowd dying at once needs only one
  if (k === 'overpass' || k === 'mortal') { f.add('skull', x, y, 40, rand(-8, 8), -46, 20, k === 'overpass' ? 1 : .6, 24, 44, ...s.c, .9, 1, 0, 0, 0); spray(f, x, y, -H, 1.2, 6, 20, 120, .8, 18, s.c, 'glow', 1); ring(f, x, y, 14, 96, .35, s.c); }
  else if (k === 'razorback') { for (let i = n(f, 5); i--;) { const a = rand(0, TAU), v = rand(60, 150); f.add('flake', x, y, 34, Math.cos(a) * v, Math.sin(a) * v, rand(10, 40), rand(.4, .8), 6, 4, ...(i & 1 ? s.c : s.d), 1, 1, 0, 1, a, 14); } ring(f, x, y, 10, 56, .25, s.d, .6); }
  else if (k === 'livewire') { ring(f, x, y, 10, 70, .25, s.c, .7); for (let i = n(f, 3); i--;) { const a = rand(0, TAU), d = rand(26, 54); f.bolt(x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, s.c, .16); } }
  else if (k === 'redoubt') { ring(f, x, y, 12, 90, .3, s.d); spray(f, x, y, 0, Math.PI, 8, 90, 260, .4, 12, s.d); f.light(x, y, 40, 190, [.3, .8, 1.4], .14); }
  else if (k === 'quadjack') { ring(f, x, y, 16, 110, .32, s.c); spray(f, x, y, 0, Math.PI, 12, 90, 320, .6, 11, s.d, 'chip', 2); }
  else if (k === 'red') { ring(f, x, y, 10, 66, .24, s.c, .7); spray(f, x, y, -H, 1.3, 6, 60, 220, .5, 11, s.c); }
  else if (k === 'black') { ring(f, x, y, 10, 72, .28, s.c, .7); for (let i = n(f, 4); i--;) soot(f, x + rand(-10, 10), y + rand(-10, 10), rand(-26, 26), rand(-40, -6), 1.6); }
  else if (k === 'dawn') { ring(f, x, y, 10, 78, .32, s.c, .7); spray(f, x, y, -H, .9, 6, 20, 110, .8, 15, s.d, 'glow', 1); }
  else if (k === 'warhorse') { for (let i = n(f, 5); i--;) f.add('flame' + (i % 3), x + rand(-10, 10), y + rand(-10, 10), 30, rand(-20, 20), rand(-90, -30), 50, rand(.3, .6), 34, 10, 2, .9, .25, .8, .85, 0, 0, -H); spray(f, x, y, -H, .8, 5, 60, 220, .6, 9, s.d); }
  else if (k === 'coilgun') { for (const [c, r] of [[s.c, 100], [s.d, 66]]) ring(f, x, y, 10, r, .32, c); spray(f, x, y, 0, Math.PI, 8, 120, 360, .3, 14, s.d); }
}
// New Year: every shell goes off as a firework
export function firework(G, b, x, y) {
  const f = G.fx, c = FIRE[b.id % 5], d = FIRE[(b.id + 2) % 5], k = n(f, 20), r = rand(0, 1); for (let i = 0; i < k; i++) { const a = r + i / k * TAU, v = i & 1 ? 330 : 210, q = i & 1 ? c : d; f.add('spark', x, y, 34, Math.cos(a) * v, Math.sin(a) * v, 0, rand(.45, .65), 20, 5, ...q, 1, 1, 0, 3.2, a); } ring(f, x, y, 20, 130, .3, c); f.light(x, y, 46, 240, c.map((v) => v * .7), .2);
  if (f.dens > .6) G.later(.24, () => { for (let i = 0; i < 6; i++) { const a = rand(0, TAU), q = rand(40, 76); f.add('glow', x + Math.cos(a) * q, y + Math.sin(a) * q, 34, 0, 0, 0, rand(.12, .3), 26, 6, ...(i & 1 ? c : d), 1, 1); } });
}
// Skyline: a white core with two strands of light wound around it
export function helix(G, s, x, y, dx, dy, L) {
  const f = G.fx, a = Math.atan2(dy, dx), m = Math.ceil(L / 60), st = f.dens > .6 ? 11 : 18; for (let i = 0; i < m; i++) { const q = (i + .5) / m * L; f.add('beam', x + dx * q, y + dy * q, 27, 0, 0, 0, .3, 64, 62, ...s.c, .8, 1, 0, 0, a); if (i % 2 === 0) ring(f, x + dx * q, y + dy * q, 10, 54, .42, i % 4 ? s.c : s.d, .6); }
  for (let q = 0; q < L; q += st) for (const w of [-1, 1]) { const o = Math.sin(q * .05) * 13 * w; f.add('glow', x + dx * q - dy * o, y + dy * q + dx * o, 28, -dy * w * 14, dx * w * 14, 0, .42 + q / L * .15, 17, 5, ...(w > 0 ? s.c : s.d), 1, 1); }
  for (let q = 0; q < L; q += 260) f.light(x + dx * q, y + dy * q, 34, 230, [.35, .9, 1.2], .12); f.add('glow', x + dx * L, y + dy * L, 28, 0, 0, 0, .25, 120, 30, ...s.d, 1, 1); spray(f, x + dx * L, y + dy * L, a + Math.PI, 1, 14, 120, 460, .4, 14, s.c);
}
// The gun shines in your hands, brighter while it fires
export function shine(ad, a, g, t) {
  const s = g.st, c = Math.cos(a.aim), n0 = Math.sin(a.aim), gx = g.hold === 'pistol' ? 19 : g.hold === 'smg' ? 13 : 12, gy = g.hold === 'pistol' ? 1.5 : 5.5, hot = a.trig ? 1 : .55; if (a.relT > 0 || a.thr > 0) return;
  s.glow.forEach(([x, w], i) => { const q = gx + x * .86 - a.kick, z = w * (1.15 + .15 * Math.sin(t * 5 + i * 1.7)); ad('glow', a.x + c * q - n0 * gy, a.y + n0 * q + c * gy, 30, 0, z, z, i & 1 ? s.d : s.c, hot * .3); });
}
