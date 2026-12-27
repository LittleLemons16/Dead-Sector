// The premium guns: their own models, and how their shots look. Stats and prices are in arsenal.js.
import { M4, METAL, PLAIN, BARE, shade } from './mesh.js';
import { GUN3D, K } from './guns3d.js';
import { pi, sm, ri, he } from './guns3d2.js';
import { rand, TAU } from './util.js';
const GOLD = 0xd9a63a, DK = 0x121317, BONE = 0xe4dcc4, H = Math.PI / 2;
const VK = [, 'R_', 'B_', 'L_'];
const camoed = (it) => { const k = it.cm && it.v !== 4 && `C${it.cm}~${it.v ? VK[it.v] : ''}${it.g}`; return k && GUN3D[k] ? k : ''; }; // see camo.js
export const lookOf = (it) => camoed(it) || (it.v === 4 && GUN3D['P_' + it.g] ? 'P_' + it.g : it.v ? VK[it.v] + it.g : it.g);

// ---------------------------------------------------------------- models
const lamp = (m, x, y, z, l, w, h, c) => { K.glow(m).box(x, y, z, l, w, h, c, 0); }, both = (f) => { f(-1); f(1); };
const spike = (m, a, b, r, c, gloss = .8) => m.style(METAL, gloss).cyl(a, b, r, .08, c, 7);
// a flat blade lying sideways, so it shows from above. pts are x, y
const wing = (m, z, pts, c, th = .5, mat = METAL) => both((s) => { m.push(M4.t(0, 0, z), M4.rx(H)); m.style(mat, .7).prof(pts.map(([x, y]) => [x, y * s]), -th / 2, th / 2, c); m.pop().pop(); });
const hoop = (m, x, z, r, c, w = .8, n = 14) => { K.met(m); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; m.cyl([x, Math.cos(a) * r, z + Math.sin(a) * r], [x, Math.cos(b) * r, z + Math.sin(b) * r], w, w, c, 6); } };
const dress = (k, f) => { const G = GUN3D['P_' + k], base = G.f; G.f = (m, a) => { base(m, a); f(m); }; };

const fade2 = (n, f) => { for (let i = 0; i < n; i++) f(i / (n - 1), i); };
// an ice crystal: six sides and a point, brighter in the middle
const ice = (m, x, y, z, dx, dy, dz, l, r) => { const q = l / Math.hypot(dx, dy, dz), a = [x, y, z], b = [x + dx * q * .72, y + dy * q * .72, z + dz * q * .72], e = [x + dx * q, y + dy * q, z + dz * q]; m.style(PLAIN, .95).cyl(a, b, r * .8, r, 0x79c4e8, 6); m.cyl(b, e, r, .05, 0xcaf1ff, 6); m.cyl([a[0], a[1], a[2]], [b[0], b[1], b[2]], r * .35, r * 1.03, 0xa9e2fa, 3); };

pi('P_mortal', { c: 0x8c121a, f: 0x1c1d22, L: 20, H: 5.8, B: 4, r: 1.35, si: 9, mz: 0, bc: 0x2a2c32, ac: 0 });
dress('mortal', (m) => { // a crimson slide with a black widow sitting on it, fangs under the barrel
  const t = 6.6, bl = 0x141519; m.style(METAL, .95).blob(-1.4, 0, t + 1.7, 3.7, 2.6, 2.5, bl, [[-1, 0, .2, .12, 3]], { seg: 22 }); m.blob(3.2, 0, t + .9, 2.1, 1.6, 1.4, bl, [], { seg: 16 }); m.blob(5.1, 0, t + .7, 1, .9, .8, bl, [], { seg: 12 });
  K.glow(m); both((s) => { const y = s * 2.42; m.slab([[-3, t + 3.2], [.2, t + 3.2], [-1.1, t + 1.7], [.2, t + .3], [-3, t + .3], [-1.8, t + 1.7]], y - .32, y + .32, 0xff2a22, 0); m.ell(5.8, s * .45, t + 1.2, .24, .24, .24, 0xff5a40, 6); }); m.slab([[-2.6, t + 4.02], [.3, t + 4.02], [.3, t + 4.24], [-2.6, t + 4.24]], -.5, .5, 0xff2a22, 0);
  both((s) => { [[4.4, 10.2, 13], [3.6, 7, 8.6], [2.6, 1, 1.4], [1.8, -3.4, -5.2]].forEach(([a, k, f], i) => { m.style(METAL, .9).sweep([[a, s * .9, t + .9, .5], [(a + k) / 2, s * 2.4, t + 2.9 - i * .15, .46], [k, s * 2.8, t + 1.9, .42], [(k + f) / 2, s * 2.3, 3.7, .32], [f, s * 1.75, 1.7, .12]], bl, { seg: 7, sub: 3 }); m.style(METAL, .9).ell(k, s * 2.8, t + 1.95, .55, .55, .55, 0xc22a22, 7); }); });
  both((s) => m.style(METAL, .6).sweep([[13, s * .8, 1.4, 1], [16.5, s * 1.5, 1.6, .95], [19.6, s * 1.5, .2, .6], [20.8, s * 1, -2.4, .08]], BONE, { seg: 10, sub: 4 })); K.met(m).cyl([13.6, 0, 4.8], [15.4, 0, 4.8], 1.9, 1.9, 0x23252a, 16); });
sm('P_razorback', { c: 0xeab01c, f: 0x202227, L: 21, H: 5, W: 3.4, g: 5, B: 5, k: 'shell', mag: ['curve', 10, 0x202227], mz: 0, si: 9, ac: 0, bc: 0x33363c, st: 0 });
dress('razorback', (m) => { // the body of a hornet, sting and all
  for (let i = 0; i < 4; i++) { const x = -3 + i * 4.4; m.style(METAL, .3); K.plate(m, [[x, 0], [x + 1.8, 0], [x + 3, 6], [x + 1.2, 6]], 1.72, .1, 0x1b1c20, .05); } const band = (t) => t < .08 || t % .25 < .125 ? 0x1b1c20 : 0xeab01c; m.style(METAL, .75).sweep([[-5, 0, 3, 1.5, 1.7], [-8, 0, 3.4, 2.7, 3.2], [-13, 0, 2.6, 2.8, 3.3], [-18, 0, 1.2, 1.7, 2], [-21, 0, -.2, .7, .8]], 0, { seg: 20, sub: 6, fn: (t) => [Math.abs(Math.sin(t * Math.PI * 8)) * .06, band(t)] }); m.style(METAL, .8).sweep([[-20.4, 0, 0, .8], [-23, 0, -1.4, .5], [-26, 0, -4, .04]], 0x15161a, { seg: 9 });
  both((s) => { for (const [x, l, k, a] of [[4, 17, 1, .62], [2, 12, .8, .28]]) { m.push(M4.t(x, s * 1.2, 6.4), M4.rx(s * a), M4.rz(s * -.24)); m.push(M4.rx(H)); m.style(PLAIN, .9).slab([[1, 0], [.4, s * 1.8], [-l * .4, s * 5.4 * k], [-l * .8, s * 6 * k], [-l, s * 4.4 * k], [-l * .9, s * 2.4 * k], [-l * .4, s * .6]].map(([p, q]) => [p, q]), -.12, .12, 0xe9dcae, .05); m.style(METAL, .3); for (const [p, q] of [[-l * .8, 5.4 * k], [-l * .95, 4 * k], [-l * .7, 2 * k]]) m.cyl([.6, 0, s * .6], [p, 0, s * q], .2, .1, 0x6b5a2a, 5); m.pop().pop().pop().pop(); } });
  m.style(METAL, .8).blob(17.4, 0, 3.4, 2.8, 2.6, 2.6, 0x1b1c20, [[1, 0, .4, .1, 6, 0xeab01c, .9]], { seg: 18 }); both((s) => { m.style(PLAIN, .95).blob(17.9, s * 1.6, 4.1, 1.7, 1.25, 1.5, 0x4fae1e, [[.6, s, .6, 0, 5, 0xd8ff7a, 1]], { seg: 14 }); m.style(METAL, .7).sweep([[18.6, s * .8, 5.6, .32], [21, s * 1.8, 8, .26], [25, s * 3, 8.4, .1]], 0x1b1c20, { seg: 6 }); m.sweep([[19, s * 1.3, 1.6, .55], [21.6, s * 1.9, .8, .45], [23.4, s * .7, .6, .08]], 0x1b1c20, { seg: 7 }); }); });
ri('P_redoubt', { c: 0x1f46a8, f: 0xe8dfc6, H: 5.6, W: 3.7, k: 'ar', mag: ['curve', 10, GOLD], st: 1, g: 13, B: 9, r: 1.3, bc: GOLD, si: 2, ss: 11, mz: 1, ac: 0 });
dress('redoubt', (m) => { // royal blue and gold, with the crown around the barrel
  const g = (c = GOLD) => m.style(BARE, .8); g(); K.plate(m, [[-4.6, 4.5], [11.6, 4.5], [11.6, 5], [-4.6, 5]], 1.72, .12, GOLD, .05); K.plate(m, [[-4.4, 2.1], [11.8, 2.1], [11.8, 2.5], [-4.4, 2.5]], 1.72, .12, GOLD, .05); K.plate(m, [[-3.6, 4.4], [-1, 4.4], [1, 2.6], [-1, 2.6], [-2.2, 3.6]], 1.72, .1, GOLD, .05);
  both((s) => { m.style(BARE, .8).sweep(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [-.6 + Math.cos(a) * 1.5, s * 1.72, .4 + Math.sin(a) * 1.3, .24]; }), GOLD, { seg: 6, sub: 1 }); m.style(PLAIN, .95).blob(-.6, s * 1.62, .4, 1.1, .5, .95, 0xc0221c, [[-.4, s, .7, 0, 9, 0xffb0a0, 1]], { seg: 12 }); lamp(m, 18, s * 1.92, 3.2, 10, .12, .3, 0x6fd0ff); });
  g().cyl([24.4, 0, 3.1], [26.6, 0, 3.1], 3, 3.3, GOLD, 24); m.cyl([26.6, 0, 3.1], [27, 0, 3.1], 3.5, 3.5, shade(GOLD, 1.15), 24); m.style(PLAIN, .2).cyl([27, 0, 3.1], [27.02, 0, 3.1], 2.9, 2.9, 0x6a1420, 20); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39, c = Math.cos(a), s = Math.sin(a), tall = i & 1; g().cyl([26.4, c * 3.3, 3.1 + s * 3.3], [tall ? 30 : 32.4, c * 4.3, 3.1 + s * 4.3], 1.1, .14, GOLD, 9); m.ell(tall ? 30.1 : 32.5, c * 4.35, 3.1 + s * 4.35, .5, .5, .5, tall ? 0xf4ead0 : GOLD, 8); m.style(PLAIN, .95).ell(25.6, c * 3.25, 3.1 + s * 3.25, .75, .6, .6, i & 1 ? 0xd02a24 : 0x3aa6e8, 9); } });
ri('P_overpass', { c: 0x2b2542, f: 0x17161f, L: 21, H: 6, W: 3.8, k: 'hvy', g: 0, B: 34, r: 1.2, bc: 0x4a455e, si: 2, ss: 17, mag: ['box', 8, 0x1d1b28], mw: 4, st: 3, mz: 1, ex: ['bipod'], ac: 0 });
dress('overpass', (m) => { // a spine along the barrel, a skull at its end, a scythe below
  for (let i = 0; i < 8; i++) { const x = 17 + i * 2.7, k = 1 - i * .045; m.style(METAL, .25).blob(x, 0, 4.9, 1.15, 1.35 * k, 1.05 * k, BONE, [[0, 0, -1, .1, 3]], { seg: 12 }); m.cyl([x - .3, 0, 5.3], [x - 1.2, 0, 7.5 * k + .6], .55, .16, shade(BONE, .92), 6); both((s) => m.cyl([x, s * .8, 4.8], [x - .8, s * 2.7 * k, 5.1], .42, .16, shade(BONE, .92), 6)); } both((s) => { for (let i = 0; i < 5; i++) m.style(METAL, .25).sweep([[18 + i * 3, s * 1.2, 4.5, .34], [18.4 + i * 3, s * 2.7, 3.2, .32], [19.2 + i * 3, s * 2, 1, .24], [19.8 + i * 3, s * .7, .5, .1]], shade(BONE, .95), { seg: 6 }); lamp(m, 26, s * 1.3, 3.1, 18, .2, .5, 0xb07aff); });
  m.push(M4.t(39.4, 0, 6), M4.ry(.12)); m.style(METAL, .3).blob(0, 0, 0, 3.5, 2.7, 2.7, BONE, [[1, .52, -.1, -.34, 14, 0x140d1c, 1.3], [1, -.52, -.1, -.34, 14, 0x140d1c, 1.3], [1, 0, -.75, -.14, 30, 0x140d1c, 1.2], [1, 0, .5, .05, 6], [.6, 1, -.4, .06, 8], [.6, -1, -.4, .06, 8]], { seg: 26 }); m.slab([[1, -3.1], [3.3, -2.8], [3.4, -1.7], [1, -1.6]], -1.4, 1.4, shade(BONE, .9), .4); for (let i = -2; i <= 2; i++) m.box(3.4, i * .55, -2.1, .2, .42, 1.1, 0xf6f0dc, .1); both((s) => K.glow(m).ell(2.5, s * 1.25, -.1, .5, .55, .55, 0xc79aff, 8)); m.pop().pop();
  K.bare(m).slab([[14, .4], [22, .9], [31, .1], [38.5, -3], [42, -7.6], [36, -5.4], [28, -4.6], [20, -3.4], [14.6, -1.6]], -.34, .34, 0xb9b6c8, .3); m.style(PLAIN, 0); K.plate(m, [[20, -2.9], [28, -4.1], [36, -4.9], [28, -3.8]], .2, .16, 0xb07aff, 0); K.met(m).slab([[12.6, 1], [17, 1], [16.4, -2.4], [13, -2]], -.9, .9, 0x17161f, .3); });
he('P_quadjack', { c: 0xb8dcec, f: 0x27465a, k: 'hvy', L: 14, B: 21, g: 0, r: .3, st: 1, sl: 10, ex: ['quad'], lh: 15, ac: 0, H: 7, W: 5 });
dress('quadjack', (m) => { // four frozen barrels with ice growing out of them
  both((s) => { for (const [x, z, dx, dy, dz, l, r] of [[9, 5.6, .5, .5, 1, 7, 1.15], [11.4, 5.4, .8, .3, 1, 9.4, 1.3], [13.6, 5, 1, .7, .8, 6.6, 1.05], [10.4, 3, .5, 1, .3, 5.4, 1.1], [12.8, 1.8, 1, .9, -.1, 6.4, 1.05], [11, -.2, .6, .4, -1, 6, 1.1], [14, 0, 1, .3, -.8, 5, .9], [19.8, 5.2, .9, .3, .8, 4, .75], [21, 1, .8, .8, -.3, 3.6, .7]]) ice(m, x, s * 1.9, z, dx, dy * s, dz, l, r); }); ice(m, 7.6, 0, 6, .1, 0, 1, 6.4, 1.2); ice(m, 16, 0, 5.8, 1, 0, .9, 6, 1);
  for (const x of [20, 29]) { K.met(m).box(x, 0, 3.1, 1.8, 7, 6.8, 0x27465a, .9); lamp(m, x, 0, 6.52, .7, 4, .2, 0x9fecff); } for (let i = 0; i < 9; i++) m.style(PLAIN, .95).cyl([9 + i * 2.6, (i % 3 - 1) * 2, .2], [9.2 + i * 2.6, (i % 3 - 1) * 2, -1.6 - i % 4 * .8], .42, .04, 0xc9f1ff, 6); both((s) => { K.glow(m); K.plate(m, [[-1.4, 3.6], [4, 3.6], [3.2, 4.6], [-.6, 4.6]], 2.76, .1, 0x7fe6ff, 0); void s; }); });
he('P_warhorse', { c: 0x5a1a14, f: 0x2a1210, k: 'hvy', L: 21, H: 6.6, W: 4.6, B: 22, r: 1.6, bc: GOLD, mag: ['belt', 12, 0x4a1510], st: 1, mz: 3, ex: ['bipod'], si: 9, ac: 0 });
dress('warhorse', (m) => { // a pipe organ with a barrel: graded brass pipes, keys along the side
  const pipe = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), at = (t) => a.map((v, i) => v + d[i] * t); m.style(BARE, .85).cyl(a, at(.12), r * .5, r, GOLD, 14); m.cyl(at(.12), b, r, r, GOLD, 14); m.cyl(at(1 - .5 / l), at(1 + .3 / l), r * 1.16, r * 1.16, shade(GOLD, 1.1), 14); m.cyl(at(.2), at(.2 + .5 / l), r * 1.12, r * 1.12, shade(GOLD, .7), 14); K.glow(m).cyl(at(1 + .3 / l), at(1 + .34 / l), r * .82, r * .82, 0xff8a2a, 10); };
  fade2(6, (t, i) => pipe([-5 + i * 2.7, 0, 5.6], [-5.4 + i * 2.6, 0, 9 + Math.sin((t * .8 + .1) * Math.PI) * 6.6], .95 + (i & 1) * .15)); both((s) => { fade2(4, (t, i) => pipe([12.6 - i * 1.4, s * (2.6 + i * 1.55), 5.6 - i * 1.25], [29 - i * 4.4, s * (2.4 + i * 1.5), 5.5 - i * 1.25], 1.02 - i * .06)); K.met(m).slab([[7, -.4], [12, -.4], [12, 6.2], [7, 6.2]], s * 4 - 2.4, s * 4 + 2.4, 0x3a1310, .8); });
  m.style(PLAIN, .6); for (let i = 0; i < 9; i++) K.plate(m, [[-4.6 + i * 1.02, .7], [-3.68 + i * 1.02, .7], [-3.68 + i * 1.02, 2.9], [-4.6 + i * 1.02, 2.9]], 2.6, .22, 0xf0e8d2, .06); for (const i of [0, 1, 3, 4, 5, 7]) K.plate(m, [[-3.9 + i * 1.02, 1.7], [-3.4 + i * 1.02, 1.7], [-3.4 + i * 1.02, 2.95], [-3.9 + i * 1.02, 2.95]], 2.7, .3, 0x17120f, .05); m.style(BARE, .85); for (const x of [21, 27.4]) { m.cyl([x, 0, 3.1], [x + 1.2, 0, 3.1], 2.5, 2.5, GOLD, 20); } K.plate(m, [[-5, 4.6], [5.6, 4.6], [5.6, 5], [-5, 5]], 2.5, .2, GOLD, .06); });
he('P_popcorn', { c: 0xb4201c, f: 0x26110f, k: 'hvy', L: 18, H: 6.6, W: 4.8, g: 0, B: 12, r: 2.6, bc: 0xb4201c, mag: ['drum', 14, 0xb4201c], st: 1, sl: 9, si: 9, ac: 0, mz: 0 });
dress('popcorn', (m) => { // red lacquer, and the shots leave through a golden dragon
  const JD = 0x2f8a5a, rd = 0xd8301f; m.push(M4.t(23, 0, 3.1)); m.style(BARE, .8); m.slab([[-2, .6], [-2.6, 3.4], [.4, 4.9], [3.4, 4.4], [6, 3], [9.4, 3.2], [10.6, 2.4], [10.2, 1.1], [6, 1.2], [2, .4]], -2.7, 2.7, GOLD, 1); m.slab([[-2, -.4], [1.6, -1.6], [6, -2.4], [9, -2], [9.2, -2.9], [6.6, -4], [1.4, -4], [-2.2, -2.8]], -2.4, 2.4, GOLD, .8); m.style(PLAIN, .2).cyl([.6, 0, -.4], [.7, 0, -.4], 2.2, 2.2, 0x180402, 18); K.glow(m).cyl([.8, 0, -.4], [.9, 0, -.4], 1.4, 1.4, 0xff7a20, 14); m.style(METAL, .4).sweep([[1.6, 0, -1.9, 1.3, .4], [6, 0, -2, 1.2, .35], [9.6, 0, -1.2, .8, .3], [11.4, 0, -.2, .1]], rd, { seg: 10 });
  both((s) => { m.style(METAL, .5); for (const [x, l] of [[9.4, 2.2], [7.6, 1.3], [6, 1.1], [4.4, 1.1]]) m.cyl([x, s * 2, 1.3], [x + .2, s * 1.9, 1.3 - l], .45, .05, 0xf4ecd4, 7); for (const [x, l] of [[8.4, 1.8], [6.6, 1.1], [5, 1.1]]) m.cyl([x, s * 1.8, -2.2], [x + .2, s * 1.8, -2.2 + l], .42, .05, 0xf4ecd4, 7); m.style(METAL, .7).blob(3.6, s * 2.3, 3.9, 1.3, .9, 1.1, shade(GOLD, 1.1), [], { seg: 12 }); K.glow(m).ell(4.1, s * 2.9, 4, .62, .4, .62, 0xff4a20, 9); m.style(METAL, .6).sweep([[1, s * 1.6, 4.8, .8], [-2.4, s * 2.2, 7.6, .6], [-5.4, s * 2.6, 8.2, .42], [-8, s * 2.6, 10.2, .08]], 0xf0e2ba, { seg: 9 }); m.sweep([[9, s * 2.4, 1.8, .34], [12, s * 3.8, 1, .26], [11, s * 5.4, -1.6, .2], [13.6, s * 6, -3.4, .05]], shade(GOLD, 1.1), { seg: 6 }); for (let i = 0; i < 4; i++) m.style(METAL, .4).sweep([[-1 - i * .3, s * 2.4, 3.4 - i * 1.7, .9, .5], [-4.6, s * 3.6, 4 - i * 2, .7, .45], [-8 - i % 2 * 1.6, s * 3, 4.4 - i * 2.3, .06]], i & 1 ? 0xf08a24 : rd, { seg: 8 }); }); m.pop();
  m.style(BARE, .8); K.plate(m, [[-4.6, 4.4], [11.6, 4.4], [11.6, 4.9], [-4.6, 4.9]], 2.5, .3, GOLD, .08); K.plate(m, [[-4.6, .1], [11.6, .1], [11.6, .6], [-4.6, .6]], 2.5, .3, GOLD, .08); both((s) => { for (let i = 0; i < 2; i++) { const y = s * (3.6 + i * 2.5), z = 5.6 - i * 1.6, x = 14 - i * 3, c = [[0xf08a24, 0x4fd8ff], [JD, 0xffd34a]][i]; m.style(PLAIN, .4).cyl([x - 12, y, z], [x, y, z], 1.2, 1.2, c[0], 14); m.style(BARE, .7); for (const q of [-11, -6, -.8]) m.cyl([x + q, y, z], [x + q + .7, y, z], 1.28, 1.28, GOLD, 14); m.style(PLAIN, .4).cyl([x, y, z], [x + 3.4, y, z], 1.5, .08, c[1], 14); m.style(METAL, .3).cyl([x - 17, y, z], [x - 11, y, z], .22, .22, 0x9a7a4a, 6); } });
  const cx = .72 * 18 - 5, cz = 2.6 - 3.3 - .1 - 14 * .54 - .6; m.push(M4.t(cx, 0, cz), M4.rz(Math.PI / 2)); /* the drum looks down the barrel */ both((s) => { m.style(BARE, .8).cyl([0, s * 4.3, 0], [0, s * 4.95, 0], 6.5, 6.5, GOLD, 26); K.met(m).cyl([0, s * 4.95, 0], [0, s * 5.02, 0], 5.8, 5.8, 0x5a100e, 26); }); for (let i = 0; i < 8; i++) { const a = H + i / 8 * TAU, p = a + TAU / 16, q = a - TAU / 16; K.glow(m); K.plate(m, [[Math.cos(a) * 5, Math.sin(a) * 5], [Math.cos(p) * 2, Math.sin(p) * 2], [0, 0], [Math.cos(q) * 2, Math.sin(q) * 2]], 4.98, .1, [0xffd34a, 0xff7a3a, 0x7dff6a, 0x4fd8ff][i % 4], 0); } m.pop().pop(); });
he('P_coilgun', { c: 0xe4e9ee, f: 0x20242c, k: 'sci', gl: 0xff5aa8, L: 22, H: 6.4, W: 4.4, g: 5, B: 2, r: 1, st: 1, sl: 10, si: 9, ac: 0, bc: 0x20242c, mz: 0 });
dress('coilgun', (m) => { // two long rails with light between them and rings around
  const PK = 0xff5aa8, CY = 0x4fe0ff; both((s) => { const y = s * 2.9; m.style(METAL, .7).slab([[13, 5.4], [30, 5.8], [44, 4.6], [48.4, 3.1], [44, 1.8], [30, .6], [13, .8]], y - .75, y + .75, 0xe4e9ee, .45); K.glow(m); const c = s > 0 ? PK : CY; m.slab([[17, 2.9], [43, 2.9], [44.4, 3.1], [43, 3.3], [17, 3.3]], y - .82, y + .82, c, 0); K.met(m); m.slab([[18, 4], [29, 4.3], [29.6, 5], [18.6, 4.9]], y - .8, y + .8, 0x20242c, 0); m.slab([[18, 2.2], [29, 1.9], [29.6, 1.3], [18.6, 1.4]], y - .8, y + .8, 0x20242c, 0); for (let i = 0; i < 9; i++) K.glow(m).box(17 + i * 3, s * 1.9, 3.1, 1.7, .5, 2.2, c, 0); K.met(m).slab([[-2, 6.2], [-8, 6.6], [-17, 11.4], [-20, 11.2], [-13, 5.6]], s * 1.8 - .3, s * 1.8 + .3, 0xe4e9ee, .2); K.glow(m).slab([[-9.4, 7], [-17, 11], [-18.4, 10.9], [-12, 6.8]], s * 1.8 - .36, s * 1.8 + .36, c, 0); });
  for (const [x, c, q] of [[21, CY, 5], [28.6, PK, 4.7], [36, CY, 4.3]]) { K.met(m); m.sweep(Array.from({ length: 25 }, (_, i) => [x, Math.cos(i / 24 * TAU) * q, 3.1 + Math.sin(i / 24 * TAU) * q, .62, .8]), 0x2a2f38, { seg: 8, sub: 1, cap0: 0, cap1: 0 }); K.glow(m); m.sweep(Array.from({ length: 25 }, (_, i) => [x + .55, Math.cos(i / 24 * TAU) * (q + .1), 3.1 + Math.sin(i / 24 * TAU) * (q + .1), .3, .3]), c, { seg: 6, sub: 1, cap0: 0, cap1: 0 }); } m.style(PLAIN, 0).ell(14, 0, 6.2, 2.2, 1.9, 1.5, 0xf2fbff, 14); K.met(m).cyl([11.4, 0, 6], [12.6, 0, 6], 2.1, 2.1, 0x20242c, 16); });
GUN3D.P_popcorn.muz = [33, 3]; GUN3D.P_coilgun.muz = [46, 3];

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
  const n = m.n, A = {}; G.f(m, a); const V = m.v; const lit = (i) => V[i + 8] === PLAIN && V[i + 7] === 0; if (Q.a) for (let i = n; i < V.length; i += 27) { if (lit(i) || V[i + 6] === a) continue; const p = (q, w) => V[i + q * 9 + w] - V[i + w], [x, y, z, s, t, u] = [p(1, 0), p(1, 1), p(1, 2), p(2, 0), p(2, 1), p(2, 2)]; A[V[i + 6]] = (A[V[i + 6]] || 0) + Math.hypot(y * u - z * t, z * s - x * u, x * t - y * s); }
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
