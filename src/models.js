// Characters: people and the infected, posed in 3D and later baked to sprites.
import { Mesh, M4, CLOTH, SKIN, METAL, PLAIN, shade } from './mesh.js';
import { GUN3D } from './guns3d.js';
import './guns3d2.js';
import { SETS } from './arsenal.js';
const { sin, cos, PI } = Math;

function hand(m, x, y, z, dir, c, open = 1, r = 2.1) {
  m.style(SKIN, .15).ell(x, y, z, r * 1.15, r, r * .8, c, 8);
  if (open) for (let i = -1.5; i <= 1.5; i++) { const a = dir + i * .27; m.cap([x + cos(a) * r * .8, y + sin(a) * r * .8, z], [x + cos(a) * r * 2.4, y + sin(a) * r * 2.4, z - 1.2], .62, .42, c, 5); }
  const t = dir + (y > 0 ? -1.2 : 1.2); if (open) m.cap([x, y, z], [x + cos(t) * r * 1.8, y + sin(t) * r * 1.8, z - .6], .65, .45, c, 5);
}
function leg(m, side, ph, hipY, len, r, pants, shoe, z0 = 17, spread = 0) {
  const s = sin(ph), lift = Math.max(0, cos(ph)) * 4, hx = -2, y = side * hipY, fx = hx + s * len, kx = hx + s * len * .55 + 3.2, ky = y + side * spread * .5, fy = y + side * spread;
  m.style(CLOTH, .08).cap([hx, y, z0], [kx, ky, z0 * .52 + lift], r * 1.12, r * .92, pants, 8); m.cap([kx, ky, z0 * .52 + lift], [fx, fy, 3.5 + lift], r * .92, r * .72, pants, 8);
  m.style(CLOTH, .3).cap([fx - 1, fy, 1.9 + lift], [fx + 4.6, fy, 1.7 + lift], 2.3, 1.9, shoe, 7);
}
function arm(m, sh, el, ha, r, sleeve, skin, bare = .5, open = 1, hr = 2.1) {
  m.style(CLOTH, .08).cap(sh, el, r * 1.15, r * .95, sleeve, 8);
  const mid = [0, 1, 2].map((i) => el[i] + (ha[i] - el[i]) * (1 - bare)); if (bare < 1) m.cap(el, mid, r, r * .92, sleeve, 8); m.style(SKIN, .12).cap(mid, ha, r * .8, r * .6, skin, 8);
  hand(m, ha[0], ha[1], ha[2], Math.atan2(ha[1] - el[1], ha[0] - el[0]), skin, open, hr);
}
function head(m, x, y, z, yaw, o) {
  m.push(M4.t(x, y, z), M4.rz(yaw), M4.ry(o.tilt || 0)); const s = o.s || 1, sk = o.skin;
  m.style(SKIN, .18).ell(0, 0, 0, 6.4 * s, 5.5 * s, 6.2 * s, sk, 14); m.ell(3.6 * s, 0, -2.6 * s, 3.8 * s, 3.9 * s, 3.4 * s, shade(sk, .92), 10); // skull + jaw
  m.ell(6.3 * s, 0, .2 * s, 1.3 * s, .9 * s, 1.5 * s, shade(sk, .9), 7); for (const q of [-1, 1]) { m.ell(-.4 * s, q * 5.5 * s, -.4 * s, 1.5 * s, .8 * s, 1.9 * s, shade(sk, .85), 7); m.style(PLAIN).ell(4.9 * s, q * 2.3 * s, 1.4 * s, 1.3 * s, 1.2 * s, 1 * s, o.eye || 0x120807, 7); m.style(SKIN, .18); }
  if (o.maw) { m.style(PLAIN).ell(6 * s, 0, -2.6 * s, 2.4 * s, 2.7 * s, 1.8 * s, 0x2a0505, 9); for (let i = -2; i <= 2; i++) m.cyl([7.3 * s - Math.abs(i) * .5, i * .95 * s, -1.2 * s], [7.7 * s - Math.abs(i) * .5, i * .95 * s, -2.7 * s], .42 * s, .1, 0xcfc4a0, 5); }
  if (o.hair) { m.style(CLOTH, .25); const h = o.hair; if (o.long) { m.ell(-1.4 * s, 0, 1.2 * s, 6.5 * s, 6 * s, 6 * s, h, 12); m.ell(-6 * s, 0, -2.5 * s, 3.8 * s, 5 * s, 5 * s, h, 10); for (let i = -2; i <= 2; i++) m.cap([-5 * s, i * 1.9, 0], [-11 * s + Math.abs(i), i * 2.4, -5], 1.6, .7, h, 6); } else { m.ell(-1.2 * s, 0, 1.6 * s, 6 * s, 5.6 * s, 5.4 * s, h, 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 3.6 * Math.sqrt(i / 9) + .8; m.ell(-1.4 * s + cos(a) * r, sin(a) * r, 5.6 * s, 1.7, 1.2, 1.1, shade(h, .8 + (i % 3) * .2), 6); } } }
  else if (o.bald) { m.style(SKIN, .3); for (let i = 0; i < 4; i++) m.ell(-2 + sin(i * 2.7) * 3, cos(i * 1.9) * 3, 5 * s, 1.2, 1, .7, 0x6a2a24, 6); }
  if (o.fn) o.fn(m, s); m.pop().pop().pop();
}
const wound = (m, x, y, z, r) => { m.style(PLAIN, .8); m.ell(x, y, z, r, r * .8, r * .5, 0x4a0808, 8); m.ell(x + .3, y, z + r * .22, r * .55, r * .45, r * .35, 0x7c1512, 7); };
const ribs = (m, x, y, z, s) => { m.style(PLAIN, .5).ell(x, y, z, 4.4, 4, 2, 0x4a0808, 8); m.style(SKIN, .3); for (let i = -1; i <= 1; i++) m.cap([x + i * 2.1, y - 3.2, z + .6], [x + i * 2.1 + .5, y + 3.2, z + .6], .6, .6, 0xc7b990, 5); };

const PAL = [ // skin, shirt, pants, shoes, hair
  { skin: 0x8d9a7b, top: 0x5d6b78, pants: 0x35394a, shoe: 0x2a221d, hair: 0x2c2018 },
  { skin: 0x9a9b86, top: 0x9fb0ad, pants: 0x8fa09d, shoe: 0x74705f, hair: 0x5a3d22, gown: 1 },
  { skin: 0x7f8a6e, top: 0xb85e1c, pants: 0x4a4334, shoe: 0x2a221d, hat: 0xcf9a20, vest: 1 },
  { skin: 0x96917c, top: 0x2a2b31, pants: 0x25262c, shoe: 0x171515, hair: 0x82807a, tie: 0x7a1a1a },
];

// One infected in one pose. t: walk phase 0..1 | attack 0..1. Returns a mesh facing +x.
export const ZTYPES = {
  burner: { variants: 1, cell: 128, ext: 33, cx: 6 }, carrier: { variants: 1, cell: 128, ext: 38, cx: 2 },
  shambler: { variants: 4, cell: 128, ext: 33, cx: 7 }, runner: { variants: 2, cell: 128, ext: 33, cx: 6 }, crawler: { variants: 1, cell: 128, ext: 30, cx: 5 }, spitter: { variants: 1, cell: 128, ext: 33, cx: 6 }, bloater: { variants: 1, cell: 160, ext: 38, cx: 4 },
  screamer: { variants: 1, cell: 128, ext: 33, cx: 6 }, riot: { variants: 1, cell: 128, ext: 33, cx: 7 }, stalker: { variants: 1, cell: 160, ext: 42, cx: 8 }, brute: { variants: 1, cell: 224, ext: 56, cx: 10 },
  foreman: { variants: 1, cell: 320, ext: 92, cx: 22 }, choir: { variants: 1, cell: 288, ext: 72, cx: 4 }, antler: { variants: 1, cell: 320, ext: 88, cx: 14 },
};
export function zombie(type, v, mode, t) {
  const m = new Mesh(), w = t * PI * 2, atk = mode === 'atk', A = atk ? sin(t * PI) : 0, p = PAL[v % 4];
  if (mode === 'dead') return corpse(type, v, t);
  const sw = atk ? 0 : sin(w), bob = atk ? 0 : Math.abs(cos(w)) * 1.2;
  if (type === 'shambler' || type === 'runner') {
    const run = type === 'runner', L = run ? 13 : 8.5, pal = run ? (v ? { skin: 0x9c8a78, top: 0x6b1f1c, pants: 0x2b2f38, shoe: 0xb4aea0, hair: 0x1d1613 } : { skin: 0x8f9382, top: 0x47513c, pants: 0x5a5340, shoe: 0x272320, hair: 0x6b4a28 }) : p, lean = run ? 6 : 2.5, z = 28 + bob;
    leg(m, 1, w, 5, L, 3.6, pal.pants, pal.shoe); leg(m, -1, w + PI, 5, L, 3.6, pal.pants, pal.shoe);
    m.style(CLOTH, .08); m.cap([-3, -4, 18], [-3, 4, 18], 5.4, 5.4, pal.pants, 9); m.push(M4.rz(sw * .12)); m.ell(lean - 2, 0, z - 4, 7.2, 10.5, 10, pal.top, 14); m.ell(lean, 0, z + .5, 6.4, 13.2, 6, shade(pal.top, 1.08), 14);
    if (pal.gown) { m.ell(-4, 0, 17, 7.5, 9.5, 8, pal.top, 12); m.style(PLAIN).box(lean - 5.6, 0, z + 3, .8, 7, 1, 0x4a0808, 0); }
    if (pal.vest) { m.style(CLOTH, .1); for (const s of [-1, 1]) m.cap([lean - 6, s * 6, z + 3.2], [lean + 5, s * 6, z + 3.4], 1.9, 1.9, 0xd8d2ae, 7); m.box(lean - 6, 0, z + 2, 2, 18, 3, 0xd8d2ae, .8); }
    if (pal.tie) { m.style(CLOTH, .1).cap([lean + 5, 0, z + 2.5], [lean + 7.5, 1.5, z - 8], 1.2, 1.8, pal.tie, 6); m.ell(lean + 4.6, 0, z + 2.8, 2.6, 4, 2, 0xb9b4a4, 8); }
    if (v % 2 === 0) wound(m, lean - 1, -7, z + 5, 3.2); else ribs(m, lean - 2, 6, z + 4.6); if (run) ribs(m, lean - 3, -4, z + 4.8);
    const rch = run ? 13 : 20; for (const s of [-1, 1]) { const k = s * sw * (run ? 8 : 3.5), g = atk ? A * 9 : 0, sh = [lean, s * 12.5, z + 1], el = run && !atk ? [lean - 4 + k * 1.4, s * 17, z - 6] : [lean + 9 + g * .4, s * (15.5 - A * 3), z - 1], ha = run && !atk ? [lean + 6 + k * 1.8, s * 14.5, z - 5] : [lean + rch + k + g + (s > 0 ? 2.5 : -1), s * (9.5 - A * 5), z - 2 + A * 4]; arm(m, sh, el, ha, 3.3, pal.top, pal.skin, s > 0 ? 1 : .55); if (s < 0 && v === 0) wound(m, el[0], el[1], el[2] + 2.8, 2); }
    m.pop(); head(m, lean + 7, sw * 1.2, z + 8, sw * .16 + (v % 2 ? .16 : -.12), { skin: pal.skin, hair: pal.hat ? 0 : pal.hair, maw: 1, long: v === 1, tilt: run ? .1 : -.05, fn: pal.hat ? (h) => { h.style(METAL, .4).ell(-.4, 0, 2.2, 7.2, 6.6, 5, pal.hat, 14); h.box(4.5, 0, 1.6, 5.5, 10, .9, pal.hat, .3); h.box(-.4, 0, 6.8, 11, 1.4, 1, shade(pal.hat, .85), .4); } : 0 });
  } else if (type === 'crawler') { // torso dragging itself, legs gone
    const k = sw * 7, sk = 0x8a7f72; m.style(PLAIN, .8).cap([-8, 0, 6], [-20, 3 + sw * 3, 2], 4, 1.2, 0x5c1210, 8); m.cap([-9, -3, 5], [-17, -6 - sw * 2, 2], 2.4, .8, 0x7c1c18, 7); m.style(SKIN, .3).cap([-8, 0, 7], [-13, 1, 4], 2, 1.4, 0xc7b990, 6);
    m.style(CLOTH, .1).ell(-1, 0, 8, 9.5, 8.5, 6, 0x4f4438, 12); m.style(SKIN, .15).ell(3, 0, 9.5, 6, 10.5, 5, sk, 12); ribs(m, -3, 0, 13); for (let i = 0; i < 5; i++) m.style(SKIN, .3).ell(-9 + i * 3, 0, 13.2 - Math.abs(i - 2.5) * .5, 1.2, 1.4, 1, 0xc7b990, 6);
    for (const s of [-1, 1]) { const q = s * k + A * 8; arm(m, [4, s * 10, 9], [10 + q * .4, s * 17, 10], [18 + q, s * (12 - A * 4), 2.5], 3, sk, shade(sk, .95), 1, 1, 2.4); } head(m, 12, 0, 11 + A * 3, -sw * .2, { skin: sk, bald: 1, maw: 1, tilt: -.25, s: .95 });
  } else if (type === 'spitter') {
    const sk = 0x7d9455; leg(m, 1, w, 5, 8, 3.2, 0x4d4a3a, 0x3a3a2a); leg(m, -1, w + PI, 5, 8, 3.2, 0x4d4a3a, 0x3a3a2a); m.style(CLOTH, .1).ell(-1, 0, 23, 7, 10, 10, 0x59583f, 12); m.style(SKIN, .4).ell(1, 0, 28, 7, 12, 6, sk, 12);
    m.style(PLAIN, .9); const sac = 0x9ac832; m.ell(11, 0, 30 + A * 2, 5.6 + A * 2.5, 6.6 + A * 2.5, 5.5 + A * 2, sac, 12); for (let i = 0; i < 7; i++) m.ell(-3 + sin(i * 2.1) * 6, cos(i * 2.4) * 9, 32, 2.6 - i % 3 * .5, 2.6 - i % 3 * .5, 2.4, i % 2 ? sac : 0xb8dd5a, 8);
    for (const s of [-1, 1]) arm(m, [0, s * 12, 28], [3, s * 18, 22], [10 + s * sw * 4, s * 16, 18], 2.7, sk, sk, 1); head(m, 8, 0, 37, sw * .12, { skin: sk, bald: 1, maw: 1, tilt: atk ? -.5 : .1 });
  } else if (type === 'bloater') {
    const sk = 0xa08f86; leg(m, 1, w, 8, 6, 5, 0x3d3a42, 0x2b2626, 15, 2); leg(m, -1, w + PI, 8, 6, 5, 0x3d3a42, 0x2b2626, 15, 2); m.style(SKIN, .5).ell(2, 0, 23, 19 + A, 20 + A, 16, sk, 20); m.style(CLOTH, .1).ell(-3, 0, 21, 17, 18.5, 14, 0x6b6656, 16);
    m.style(PLAIN, .9); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 4 + 12 * Math.sqrt(i / 13); m.ell(3 + cos(a) * r, sin(a) * r, 37 - r * r * .045, 2.4 + (i % 3) * .9, 2.4 + (i % 3) * .8, 2, i % 3 ? 0xc7b04a : 0x7c2a22, 9); } m.style(PLAIN, .7); for (let i = 0; i < 4; i++) m.cap([10, -9 + i * 6, 35], [17, -11 + i * 7, 27], .7, .4, 0x5a1a2a, 5);
    for (const s of [-1, 1]) arm(m, [3, s * 17, 29], [10, s * 24, 24], [20 + s * sw * 2 + A * 4, s * 18, 21], 4.6, sk, sk, 1, 1, 2.8); head(m, 13, 0, 38, sw * .1, { skin: sk, bald: 1, maw: 1, s: .95 });
  } else if (type === 'burner') { // burnt black, still glowing in the cracks
    const sk = 0x2b2321, hot = 0xff8424, z = 28 + bob; leg(m, 1, w, 5, 11, 3.2, 0x2d2826, 0x171313); leg(m, -1, w + PI, 5, 11, 3.2, 0x2d2826, 0x171313); m.style(CLOTH, .1).ell(0, 0, z - 4, 6.6, 9.6, 10, 0x3b2a20, 12); m.style(SKIN, .3).ell(3, 0, z + 1, 6.6, 12.6, 6, sk, 14);
    m.style(PLAIN, .95); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 9.5 * Math.sqrt((i + .5) / 11), x = 2 + cos(a) * r * .62, y = sin(a) * r * 1.1, q = z + 6.6 - r * r * .035; m.cap([x, y, q], [x + cos(a * 1.7) * 3.4, y + sin(a * 1.7) * 3.4, q - .3], .85, .4, i % 3 ? hot : 0xffc04a, 5); }
    for (let i = 0; i < 7; i++) { const y = -8 + i * 2.6, q = z - 9 + (i * 5) % 11; m.cap([8.6 - y * y * .05, y, q], [8.9 - y * y * .05, y + (i % 2 ? 2.6 : -2), q + 4], .8, .35, i % 3 ? hot : 0xffc04a, 5); }
    for (const s of [-1, 1]) { const k = s * sw * 6, g = A * 9, el = [10 + g * .4, s * 16, z - 2], ha = [19 + k + g, s * (11 - A * 5), z - 3 + A * 4]; arm(m, [3, s * 12, z + 1], el, ha, 2.9, sk, sk, 1); m.style(PLAIN, .95).cap([el[0] - 3, el[1], el[2] + 2.8], [el[0] + 4, el[1] - s * 2, el[2] + 2.6], .8, .4, hot, 5); } head(m, 10, sw * 1.1, z + 8, sw * .14, { skin: sk, bald: 1, maw: 1, eye: 0xffb040, tilt: .05 });
  } else if (type === 'carrier') { // bent under a sac with things moving in it
    const sk = 0x9c8f84, sac = 0xa8656a; leg(m, 1, w, 8, 6.5, 4.8, 0x4a463f, 0x2b2626, 16, 2); leg(m, -1, w + PI, 8, 6.5, 4.8, 0x4a463f, 0x2b2626, 16, 2); m.style(CLOTH, .1).ell(1, 0, 20, 10, 13, 11, 0x5c5748, 14); m.style(SKIN, .4).ell(6, 0, 24, 9, 14, 8, sk, 14);
    m.style(PLAIN, .8).ell(-9, 0, 28, 17, 18 + sin(w * 2) * .7, 13, sac, 20); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 14 * Math.sqrt((i + .5) / 9); m.cap([-9 + cos(a) * r, sin(a) * r, 41 - r * r * .04], [-9 + cos(a + .5) * r * 1.15, sin(a + .5) * r * 1.15, 39.5 - r * r * .045], .9, .5, 0x5e2230, 5); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1.2, r = 9; m.style(SKIN, .3).ell(-9 + cos(a) * r, sin(a) * r, 38 + sin(w + i * 2) * 1.4, 4.6, 4.2, 4, 0xb9968c, 10); m.style(PLAIN).ell(-9 + cos(a) * (r + 2.6), sin(a) * (r + 2.6), 40 + sin(w + i * 2) * 1.4, 1.5, 1.5, 1.2, 0x2a0a0c, 7); }
    for (const s of [-1, 1]) arm(m, [7, s * 13, 24], [14, s * 19, 19], [22 + s * sw * 4 + A * 8, s * (14 - A * 5), 14 + A * 6], 3.8, sk, sk, 1, 1, 2.6); head(m, 17, 0, 25, sw * .12, { skin: sk, bald: 1, maw: 1, tilt: -.1 });
  } else if (type === 'screamer') {
    const sk = 0xb9b2ab; leg(m, 1, w, 4, 9, 2.4, 0x8c877c, 0x9b958c); leg(m, -1, w + PI, 4, 9, 2.4, 0x8c877c, 0x9b958c); m.style(CLOTH, .1).ell(-2, 0, 22, 8, 10, 11, 0x9a9484, 12); for (let i = 0; i < 7; i++) m.cap([-3, -8 + i * 2.7, 20], [-9 - i % 3 * 3 - sw * 2, -10 + i * 3.4, 8], 2, .8, shade(0x9a9484, .8 + i % 2 * .2), 6);
    m.style(SKIN, .3).ell(1, 0, 29, 5.6, 10.5, 5, sk, 12); ribs(m, -1, 0, 33); for (const s of [-1, 1]) arm(m, [1, s * 10.5, 29], [4 - A * 5, s * (17 + A * 5), 24 + A * 8], [13 - A * 9, s * (13 + A * 14), 19 + A * 14], 2.2, sk, sk, 1, 1, 2.3);
    head(m, 8, 0, 37, sw * .1, { skin: sk, hair: 0xd4cfc4, long: 1, eye: 0x8a0f0f, tilt: atk ? -.6 : 0, fn: (h) => { h.style(PLAIN).ell(5.8, 0, -3, 2.8 + A * 2, 3 + A * 2, 3.4 + A * 2, 0x1f0304, 10); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, r = 2.6 + A * 1.7; h.cyl([7, cos(a) * r, -3 + sin(a) * r], [8, cos(a) * r * .55, -3 + sin(a) * r * .55], .5, .1, 0xd8cda8, 4); } } });
  } else if (type === 'riot') {
    const sk = 0x7e846c, U = 0x23272f; leg(m, 1, w, 6, 7.5, 4.2, 0x1d2027, 0x121214); leg(m, -1, w + PI, 6, 7.5, 4.2, 0x1d2027, 0x121214); m.style(CLOTH, .15).ell(-1, 0, 23, 9, 12, 10, U, 12); m.style(METAL, .4).box(1, 0, 27, 14, 20, 12, 0x2f343e, 3); m.box(-6.5, 0, 28, 1.2, 12, 5, 0xd0ccb8, .3);
    for (const s of [-1, 1]) m.ell(0, s * 13.5, 30, 6.4, 5.4, 5, 0x363c47, 12); arm(m, [1, 14, 28], [9, 19, 25], [19 + A * 9 + sw * 2, 12 - A * 5, 24], 3.8, U, sk, .3); arm(m, [1, -14, 28], [8, -17, 25], [14, -10, 24], 3.8, U, sk, .2, 0);
    m.style(METAL, .8); m.push(M4.t(18 + A * 3, -6, 24), M4.rz(.12)); m.box(0, 0, 0, 2, 26, 30, 0x4c5866, .8); m.box(1.2, 0, 6, .5, 18, 7, 0x8a9aa6, .1); m.box(1.2, 0, -4, .5, 20, 3.4, 0xc9c4b0, .1); m.pop().pop();
    head(m, 5, 0, 37, sw * .08, { skin: sk, maw: 1, fn: (h) => { h.style(METAL, .8).ell(-.6, 0, 1.4, 7.6, 7, 6.8, 0x1d2129, 14); h.style(METAL, .9).ell(3.2, 0, .4, 5, 5.8, 5, 0x4d6472, 12); h.box(-.6, 0, 8, 12, 2, 1, 0x32373f, .4); } });
  } else if (type === 'stalker') {
    const sk = 0x3a3542; for (const s of [-1, 1]) { const q = s * sw * 9; m.style(SKIN, .5).cap([-10, s * 6, 13], [-16 + q, s * 16, 15], 3, 2.4, sk, 8); m.cap([-16 + q, s * 16, 15], [-22 + q, s * 12, 2], 2.4, 1.4, sk, 8); hand(m, -20 + q, s * 12, 2, s * .4, sk, 1, 1.8); const f = -s * sw * 9 + A * 14; m.cap([8, s * 9, 15], [15 + f * .4, s * 20, 17], 3.2, 2.6, sk, 8); m.cap([15 + f * .4, s * 20, 17], [26 + f, s * (15 - A * 7), 4 + A * 10], 2.6, 1.6, sk, 8); m.style(SKIN, .8); for (let i = -1; i <= 1; i++) m.cap([26 + f, s * (15 - A * 7) + i * 1.8, 4 + A * 10], [35 + f, s * (14 - A * 7) + i * 2.6, 2 + A * 8], .95, .2, 0xb9ad92, 5); }
    m.style(SKIN, .6).ell(-4, 0, 15, 14, 7, 6.5, sk, 14); m.ell(6, 0, 16.5, 8, 10, 6, shade(sk, 1.15), 12); m.style(SKIN, .5); for (let i = 0; i < 8; i++) m.cyl([-15 + i * 3.4, 0, 20], [-18 + i * 3.4, 0, 25.5 - Math.abs(i - 4) * .6], 1.4, .2, 0x8b7f73, 6); head(m, 16, 0, 19, sw * .12, { skin: 0x4d4552, bald: 1, maw: 1, eye: 0xd8c33a, tilt: .1, s: .98 });
  } else if (type === 'brute') {
    const sk = 0x8f7a6d; leg(m, 1, w, 10, 10, 7, 0x34353b, 0x241f1c, 20, 3); leg(m, -1, w + PI, 10, 10, 7, 0x34353b, 0x241f1c, 20, 3); m.push(M4.rz(sw * .09)); m.style(CLOTH, .1).ell(-4, 0, 30, 16, 20, 16, 0x3f4240, 16); m.style(SKIN, .3).ell(2, 0, 38, 15, 26, 13, sk, 18);
    for (const s of [-1, 1]) { m.ell(1, s * 22, 42, 12, 11.5, 11, shade(sk, 1.06), 14); m.ell(-7, s * 9, 47, 8, 9, 5, shade(sk, .95), 12); const g = A * 18, el = [13 + s * sw * 4 + g * .5, s * (33 - A * 8), 34 + A * 8], ha = [29 + s * sw * 7 + g, s * (27 - A * 14), 20 + A * 14]; m.cap([1, s * 24, 40], el, 9.4, 7.6, sk, 12); m.cap(el, ha, 8.4, 7.4, shade(sk, .95), 12); m.ell(ha[0] + 3, ha[1], ha[2], 9, 9, 8, shade(sk, .88), 12); for (let i = -1; i <= 1; i++) m.cap([ha[0] + 8, ha[1] + i * 5, ha[2]], [ha[0] + 13, ha[1] + i * 5, ha[2] - 4], 2.8, 2.2, shade(sk, .85), 7); }
    wound(m, -6, -10, 52, 5); wound(m, 5, 16, 52, 4); m.style(PLAIN, .8); for (let i = 0; i < 5; i++) m.cap([-10 + i * 4, 4 - i, 51], [-6 + i * 4, 10 - i * 3, 50], .9, .7, 0x5b2030, 5); m.style(SKIN, .4); for (let i = 0; i < 6; i++) m.cyl([-14 + i * 4, 0, 49], [-17 + i * 4, 0, 55], 2, .3, 0xc7b990, 6); m.pop(); head(m, 16, 0, 47, sw * .1, { skin: sk, bald: 1, maw: 1, s: 1.12, tilt: .1 });
  } else if (type === 'foreman') {
    const sk = 0x7d6a60, S = 1.55; m.push(M4.s(S)); leg(m, 1, w, 11, 11, 8, 0x3a3830, 0x201b18, 20, 3); leg(m, -1, w + PI, 11, 11, 8, 0x3a3830, 0x201b18, 20, 3); m.push(M4.rz(sw * .08)); m.style(CLOTH, .12).ell(-4, 0, 30, 18, 22, 17, 0xa85a18, 18); for (const s of [-1, 1]) m.box(0, s * 10, 47, 26, 4, 3, 0xd8d2ae, 1); m.box(-10, 0, 45, 4, 34, 3, 0xd8d2ae, 1); m.style(SKIN, .3).ell(4, 0, 38, 14, 25, 12, sk, 18); m.style(CLOTH, .12).ell(0, 0, 41, 13, 24, 10, 0xb8651f, 18);
    { const g = A * 16, el = [14 - sw * 4 + g * .4, 32, 36], ha = [30 - sw * 6 + g, 24 - A * 8, 22 + A * 8]; m.style(SKIN, .3).ell(1, 23, 42, 12, 12, 11, sk, 14); m.cap([1, 25, 40], el, 9.6, 8, sk, 12); m.cap(el, ha, 8.4, 7.6, sk, 12); m.ell(ha[0] + 3, ha[1], ha[2], 9, 9, 8, shade(sk, .88), 12); for (let i = -1; i <= 1; i++) m.cap([ha[0] + 8, ha[1] + i * 5, ha[2]], [ha[0] + 13, ha[1] + i * 5, ha[2] - 4], 2.8, 2.2, sk, 7); }
    { const g = A * 14, x = 20 + sw * 5 + g; m.style(METAL, .5).ell(1, -24, 42, 13, 12, 12, 0x4a4f55, 14); m.cyl([1, -26, 40], [x, -34 + A * 8, 32], 8, 7, 0x3f444a, 12); for (let i = 0; i < 4; i++) m.cyl([4 + i * 4 + g * .2, -27.5 - i * 1.6 + A * i * 1.4, 39 - i * 1.6], [5.4 + i * 4 + g * .2, -28 - i * 1.6 + A * i * 1.4, 38.6 - i * 1.6], 9.2, 9.2, 0x8a6a22, 12); m.push(M4.t(x + 13, -30 + A * 14, 28)); m.ell(0, 0, 0, 15, 15, 14, 0x32363b, 18); for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 14 * Math.sqrt((i + .5) / 10), h = Math.sqrt(Math.max(0, 200 - r * r)); m.cyl([cos(a) * r, sin(a) * r, h * .9], [cos(a) * r * 1.35, sin(a) * r * 1.35, h * 1.25 + 1], 2.4, .5, 0x6d747b, 7); } m.pop(); }
    wound(m, -8, 6, 51, 5); m.pop(); head(m, 18, 0, 48, sw * .08, { skin: sk, maw: 1, s: 1.15, fn: (h) => { h.style(METAL, .5).ell(-.4, 0, 2.4, 7.8, 7.2, 5.6, 0xd8d2be, 14); h.box(5, 0, 1.8, 6, 11, 1, 0xd8d2be, .3); h.box(-.4, 0, 7.8, 12, 1.6, 1.2, 0xa9271c, .4); } }); m.pop();
  } else if (type === 'choir') { // several people grown into one mass
    const sk = 0xa89c98; m.style(SKIN, .6).ell(0, 0, 14, 42, 42, 14, 0x7a5a5c, 26); m.ell(0, 0, 26, 28, 28, 18, 0x967478, 24); m.style(PLAIN, .9); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 40 * Math.sqrt((i + 3) / 21); m.ell(cos(a) * r, sin(a) * r, 24 - r * .28, 3 + i % 4, 3 + i % 3, 3, i % 3 ? 0x5c1a22 : 0xb58a5a, 9); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, q = sin(w + i * 1.7) * 5; m.style(SKIN, .4).cap([cos(a) * 30, sin(a) * 30, 14], [cos(a + .16) * (45 + q), sin(a + .16) * (45 + q), 12], 5, 3.6, sk, 9); m.cap([cos(a + .16) * (45 + q), sin(a + .16) * (45 + q), 12], [cos(a + .05) * (58 + q + A * 6), sin(a + .05) * (58 + q + A * 6), 3], 3.6, 2.4, sk, 8); hand(m, cos(a + .05) * (58 + q + A * 6), sin(a + .05) * (58 + q + A * 6), 3, a, sk, 1, 2.8); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .3, r = 19; m.style(SKIN, .3).cap([cos(a) * 10, sin(a) * 10, 36], [cos(a) * r, sin(a) * r, 44], 5, 4, sk, 8); head(m, cos(a) * (r + 3), sin(a) * (r + 3), 49 + sin(w + i) * 1.5, a + sin(w + i) * .15, { skin: i % 2 ? sk : 0x9a8f7f, hair: i % 3 === 0 ? 0x4a3a30 : 0, bald: i % 3 !== 0, long: i === 3, s: .92, eye: 0xe8e4da, tilt: -.35 - A * .3, maw: 1 }); }
    head(m, 2, 0, 58 + sin(w) * 1.5, 0, { skin: 0xc7bcb4, bald: 1, s: 1.35, eye: 0xf2eee0, maw: 1, tilt: -.5 - A * .3 });
  } else if (type === 'antler') {
    const fur = 0x4a3c33, bone = 0xc9bd9f; m.push(M4.s(1.35)); for (const s of [-1, 1]) { const q = s * sw * 9; m.style(CLOTH, .1).cap([-16, s * 8, 24], [-22 + q, s * 15, 22], 7, 5, fur, 10); m.cap([-22 + q, s * 15, 22], [-27 + q, s * 13, 3], 4.6, 3, fur, 9); m.style(METAL, .4).ell(-25 + q, s * 13, 2.5, 4, 3, 2.4, 0x1c1714, 8); const f = -s * sw * 9 + A * 16; m.style(CLOTH, .1).cap([8, s * 14, 32], [18 + f * .4, s * 25, 30], 7.6, 5.6, fur, 10); m.cap([18 + f * .4, s * 25, 30], [32 + f, s * (19 - A * 8), 12 + A * 8], 5.4, 4, shade(fur, .8), 9); m.style(SKIN, .7); for (let i = -1; i <= 1; i++) m.cap([33 + f, s * (19 - A * 8) + i * 3.2, 12 + A * 8], [47 + f, s * (17 - A * 8) + i * 4.4, 6 + A * 6], 1.7, .3, 0x2a2320, 6); }
    m.style(CLOTH, .1).ell(-6, 0, 30, 24, 15, 14, fur, 18); m.ell(7, 0, 36, 14, 18, 13, shade(fur, 1.15), 16); for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 15 * Math.sqrt(i / 40); m.cap([-2 + cos(a) * r * 1.5, sin(a) * r, 47 - r * .5], [-9 + cos(a) * r * 1.6, sin(a) * r * 1.15, 46 - r * .6], 1.7, .5, shade(fur, .7 + (i % 4) * .22), 5); } m.style(SKIN, .3); for (let i = 0; i < 4; i++) m.cap([-12 + i * 5, 5, 45], [-11 + i * 5, 13, 39], 1.2, .9, bone, 6);
    m.push(M4.t(24, 0, 44), M4.rz(sw * .1), M4.ry(.25)); m.style(SKIN, .4).ell(0, 0, 0, 8.6, 6.4, 6.6, bone, 14); m.cap([5, 0, -2], [17, 0, -5], 4.6, 2.8, bone, 11); m.style(PLAIN); for (const s of [-1, 1]) { m.ell(3.4, s * 4.4, 2.4, 2.6, 2, 2, 0x140b08, 8); m.ell(16.6, s * 1.6, -3.4, 1.4, .8, 1, 0x140b08, 6); }
    m.style(SKIN, .35); for (const s of [-1, 1]) { const P = [[-2, 4, 5], [-10, 13, 11], [-8, 25, 16], [2, 33, 19], [13, 36, 18]].map(([x, y, z]) => [x, s * y, z]); for (let i = 0; i < 4; i++) m.cap(P[i], P[i + 1], 2.5 - i * .4, 2.1 - i * .4, 0x8f7f63, 7); for (const [i, dx, dy] of [[1, 12, 4], [2, 15, 3], [3, -9, 9], [2, -13, 5]]) m.cap(P[i], [P[i][0] + dx, P[i][1] + s * dy, P[i][2] + 5], 1.6, .3, 0xa8977a, 6); } m.pop().pop().pop(); m.pop();
  }
  return m;
}
// Fallen bodies, limbs spread flat.
function corpse(type, v, t) {
  const m = new Mesh(), alt = t > .5, big = { carrier: 1.3, brute: 1.7, foreman: 2.7, antler: 2.2, bloater: 1.25 }[type] || 1, P = PAL[v % 4], C = { runner: v ? [0x9c8a78, 0x6b1f1c, 0x2b2f38] : [0x8f9382, 0x47513c, 0x5a5340], spitter: [0x7d9455, 0x59583f, 0x4d4a3a], bloater: [0xa08f86, 0x6b6656, 0x3d3a42], burner: [0x2b2321, 0x3b2a20, 0x2d2826], carrier: [0x9c8f84, 0xa8656a, 0x4a463f], screamer: [0xb9b2ab, 0x9a9484, 0x8c877c], riot: [0x7e846c, 0x23272f, 0x1d2027], stalker: [0x3a3542, 0x3a3542, 0x3a3542], brute: [0x8f7a6d, 0x3f4240, 0x34353b], foreman: [0x7d6a60, 0xa85a18, 0x3a3830], antler: [0x4a3c33, 0x4a3c33, 0x3a2e27], crawler: [0x8a7f72, 0x4f4438, 0x4f4438] }[type] || [P.skin, P.top, P.pants];
  const [sk, top, pt] = C, a = alt ? -.5 : .4; m.push(M4.s(big));
  if (type === 'choir') { m.pop(); m.style(PLAIN, .9); for (let i = 0; i < 22; i++) { const q = i * 2.4, r = 46 * Math.sqrt(i / 22); m.ell(cos(q) * r, sin(q) * r, 3, 9 - r * .1, 8 - r * .08, 5, i % 3 ? 0x5c1a22 : 0x967478, 10); } return m; }
  m.style(PLAIN, .9).ell(-1, 0, 1.2, 12, 11, 1.6, 0x3a0505, 12);
  if (type !== 'crawler') { m.style(CLOTH, .1).cap([-6, 4, 4], [-15, 8 + a * 6, 3.4], 3.8, 3.2, pt, 8); m.cap([-15, 8 + a * 6, 3.4], [-25, 5 - a * 8, 2.6], 3.2, 2.6, pt, 8); m.cap([-6, -4, 4], [-16, -7, 3.6], 3.8, 3.2, pt, 8); m.cap([-16, -7, 3.6], [-26, -11 + a * 5, 2.6], 3.2, 2.6, pt, 8); m.cap([-25, 5 - a * 8, 2.6], [-28, 6 - a * 8, 2.4], 2.2, 1.9, 0x241f1c, 7); m.cap([-26, -11 + a * 5, 2.6], [-29, -13 + a * 5, 2.4], 2.2, 1.9, 0x241f1c, 7); }
  m.style(CLOTH, .1).ell(0, 0, 4.5, 10, 9.5, 5, top, 12); m.ell(5, 0, 5, 6, 11.5, 4.6, shade(top, 1.08), 12); ribs(m, 0, alt ? 3 : -3, 9); wound(m, 5, alt ? -5 : 5, 9, 3.4);
  arm(m, [6, 11, 4.5], [10 + a * 8, 19, 3.4], [19 - a * 4, 22 + a * 7, 2.4], 3.1, top, sk, .6); arm(m, [6, -11, 4.5], [1 - a * 5, -19, 3.4], [-6 + a * 12, -23, 2.4], 3.1, top, sk, .6);
  if (alt || type === 'riot') head(m, 15, a * 5, 5.5, a, { skin: sk, hair: type === 'shambler' && !P.hat ? P.hair : 0, bald: 1, maw: 1, long: v === 1 && type === 'shambler' }); else { m.style(PLAIN, .95); for (let i = 0; i < 9; i++) m.ell(12 + sin(i * 2.4) * 5 * (i / 9) + i * .7, cos(i * 2.4) * 6 * (i / 9), 2, 2.8 - i * .16, 2.4 - i * .14, 1.6, i % 3 ? 0x6b1210 : 0xc0a890, 7); }
  return m.pop();
}
export const GIBS = ['head', 'arm', 'leg', 'meat', 'meat2', 'rib'];
export function gib(k) {
  const m = new Mesh(), s = 0x8b8b76; if (k === 'head') head(m, 0, 0, 7, 0, { skin: s, hair: 0x33261d, maw: 1 }); else if (k === 'arm') { arm(m, [-9, 0, 4], [-1, 3, 4], [8, 0, 3], 3, 0x56606a, s, .8); m.style(PLAIN, .9).ell(-11, 0, 4, 3.4, 3, 2.6, 0x6b1210, 8); m.style(SKIN, .3).cap([-11, 0, 4], [-14, 0, 4], 1.2, 1.2, 0xc7b990, 6); }
  else if (k === 'leg') { m.style(CLOTH, .1).cap([-10, 0, 4], [0, 2, 4], 3.8, 3.2, 0x35394a, 8); m.cap([0, 2, 4], [9, 0, 3], 3.2, 2.4, 0x35394a, 8); m.cap([10, 0, 3], [13, 3, 3], 2.4, 2, 0x2a221d, 7); m.style(PLAIN, .9).ell(-12, 0, 4, 3.4, 3.2, 2.8, 0x6b1210, 8); }
  else if (k === 'rib') { ribs(m, 0, 0, 3); m.style(PLAIN, .9).ell(-4, 1, 2, 4, 3, 2, 0x6b1210, 8); } else { m.style(PLAIN, .95); for (let i = 0; i < 6; i++) m.ell(sin(i * 2.4) * 3.4, cos(i * (k === 'meat' ? 2.4 : 1.7)) * 3, 2.4, 2.8 - i * .2, 2.4, 2, i % 3 ? 0x7c1512 : 0xb98f77, 8); }
  return m;
}

// ---------------------------------------------------------------- the squad
export const CLASSLOOK = {
  assault: { cloth: 0x4b5138, plate: 0x3a4030, helm: 0x454b36, acc: 0xb8321f, skin: 0xb98a68, pack: 0x3b3d2d, w: 1 },
  medic: { cloth: 0x5b6468, plate: 0xc4c1b4, helm: 0xcfccbf, acc: 0xb8321f, skin: 0x8a5a3c, pack: 0xc4c1b4, w: .95 },
  heavy: { cloth: 0x2f3136, plate: 0x4d5257, helm: 0x3f4449, acc: 0xc79a22, skin: 0xc49a7a, pack: 0x2a2c30, w: 1.17 },
};
const BASE = Object.fromEntries(Object.entries(CLASSLOOK).map(([k, v]) => [k, { ...v }]));
// Colour a soldier by the armour sets they wear.
export function dress(cls, E = {}) {
  const c = (it) => it ? SETS[it.k === undefined ? Math.max(0, Math.min(3, it.l / 12 | 0)) : it.k] : null, L = CLASSLOOK[cls], B = BASE[cls], v = c(E.vest), h = c(E.helmet), p = c(E.pants); Object.assign(L, B); L.sp = v ? [.9, 1, 1.12, 1.26][v.sh] : 1;
  if (v) { L.plate = v.c; L.pack = shade(v.c, .62); } if (h) L.helm = shade(h.c, 1.08); if (p) L.cloth = shade(p.c, .72); return [v, h, p].map((s) => s ? s.n : '').join();
}
const helmet = (h, L, cls) => {
  h.style(METAL, .45); h.ell(-.6, 0, 1.6, 7.7, 7.1, 6.8, L.helm, 16); h.box(-.4, 0, 8, 11, 2.4, 1.2, shade(L.helm, .82), .5); for (const s of [-1, 1]) { h.ell(-.6, s * 6.8, -.4, 3, 1.6, 3.2, shade(L.helm, .7), 9); h.box(1.6, s * 6.6, 3.4, 4, 1.4, 1.8, 0x1c1e21, .3); }
  if (cls === 'heavy') { h.ell(2.8, 0, 0, 5.6, 6.6, 6, 0x33373c, 13); h.style(PLAIN, .9).box(7.6, 0, 1.8, 1.4, 8, 1.6, 0xd8a53a, .3); } else if (cls === 'medic') { h.style(PLAIN, .6).box(-1.4, 0, 8.3, 5.4, 1.7, 1, L.acc, .1); h.box(-1.4, 0, 8.32, 1.7, 5.4, 1, L.acc, .1); h.style(METAL, .9).ell(4.4, 0, .6, 3.6, 5.6, 2.6, 0x27414a, 11); } else { h.style(METAL, .9); for (const s of [-1, 1]) h.cyl([5, s * 2, 6], [8.6, s * 2, 5.6], 1.5, 1.7, 0x1b1d20, 9); h.box(4, 0, 6.4, 3, 6, 1.8, 0x1b1d20, .4); h.style(PLAIN).box(-5, 0, 6.2, 2.4, 4, 1, L.acc, .1); }
};
export function heroLegs(cls, t, idle) { const m = new Mesh(), L = CLASSLOOK[cls], w = t * PI * 2, k = idle ? 0 : 10; leg(m, 1, w, 5.6 * L.w, k, 4 * L.w, L.cloth, 0x1d1b19); leg(m, -1, w + PI, 5.6 * L.w, k, 4 * L.w, L.cloth, 0x1d1b19); m.style(CLOTH, .1).cap([-2, -4.6, 18], [-2, 4.6, 18], 5.8 * L.w, 5.8 * L.w, L.cloth, 9); return m; }
// mode: aim | reload | throw | down
export function heroTorso(cls, gun, acc, mode = 'aim', t = 0) {
  const m = new Mesh(), L = CLASSLOOK[cls], W = L.w, G = gun && GUN3D[gun], h = G ? G.hold : 'rifle';
  if (mode === 'down') { m.style(CLOTH, .1).cap([-6, 4, 4], [-24, 9, 3], 4, 2.8, L.cloth, 8); m.cap([-6, -4, 4], [-25, -7, 3], 4, 2.8, L.cloth, 8); m.style(METAL, .3).box(1, 0, 6, 17, 19 * W, 9, L.plate, 3); arm(m, [6, 11, 5], [13, 19, 4], [20, 14, 3], 3.4, L.cloth, L.skin, .3); arm(m, [6, -11, 5], [0, -19, 4], [-7, -21, 3], 3.4, L.cloth, L.skin, .3); m.style(CLOTH, .1).box(-3, 0, 12, 10, 13, 5, L.pack, 2); head(m, 14, 2, 7, .3, { skin: L.skin, fn: (q) => helmet(q, L, cls) }); return m; }
  const z = 29; m.push(M4.rz(h === 'pistol' ? .05 : .16)); m.style(CLOTH, .1).ell(-1, 0, 24, 8.4 * W, 11 * W, 9, L.cloth, 14); m.style(METAL, .32).box(.4, 0, z - 1, 13.5 * W, 19 * W, 11, L.plate, 3.4);
  for (const s of [-1, 1]) { m.style(CLOTH, .12).cap([-6 * W, s * 6 * W, z + 5], [6 * W, s * 6 * W, z + 4.6], 1.7, 1.7, shade(L.plate, .72), 7); m.box(7.6 * W, s * 5.4 * W, z - 3, 3, 4.4, 5.4, shade(L.plate, .7), .8); m.box(7.8 * W, s * .9, z - 3.4, 2.6, 3.6, 4.6, shade(L.plate, .62), .8); }
  m.style(CLOTH, .12).box(-10 * W, 0, z - 1, 8, 14 * W, 13, L.pack, 2.6); m.box(-13.6 * W, 0, z - 2, 3, 8, 8, shade(L.pack, .8), 1.2);
  if (cls === 'medic') { m.style(PLAIN, .2).box(-10, 0, z + 5.6, 5, 1.7, .6, L.acc, .1); m.box(-10, 0, z + 5.62, 1.7, 5, .6, L.acc, .1); m.style(METAL, .6).cap([-9, 8.6, z - 4], [-9, 8.6, z + 4], 1.9, 1.9, 0x3b8f86, 8); } else if (cls === 'assault') { m.style(CLOTH, .1).cyl([-10, -7.5, z + 6.5], [-10, 7.5, z + 6.5], 2.1, 2.1, 0x5c5640, 10); m.style(METAL, .5).cyl([-12, -6, z + 3], [-15, -8, z + 13], .35, .2, 0x111111, 5); } else { m.style(METAL, .5).cyl([-10, -5, z - 3], [-10, -5, z + 8], 3, 3, 0x6b5a2a, 12); m.cyl([-10, 4.6, z - 3], [-10, 4.6, z + 7], 3, 3, 0x33363b, 12); }
  for (const s of [-1, 1]) { m.style(METAL, .4).ell(-.4, s * 12.4 * W, z + 2, 6 * W * (L.sp || 1), 5 * W * (L.sp || 1), 4.6 * W * (L.sp || 1), cls === 'medic' ? L.plate : shade(L.plate, 1.15), 12); m.style(PLAIN, .2).box(-.4, s * 13.4 * W, z + 6.2 * W, 4.4, 2, .6, s > 0 ? L.acc : shade(L.plate, .6), .1); }
  m.pop();
  // weapon and arms
  const kick = 0, gx = h === 'pistol' ? 19 : h === 'smg' ? 13 : 12, gy = h === 'pistol' ? 1.5 : 5.5, gz = h === 'heavy' ? 24 : 27; let R = [gx, gy, gz - 1.5], Lh = G && G.left ? [gx + G.left[0] * .78, gy + G.left[1] * .5 - .4, gz - 1] : [gx - 1.5, gy - 3, gz - 1], ga = 0, dx = 0;
  if (mode === 'reload') { const k = sin(t * PI); ga = -.35 * k; dx = -1.5 * k; const mg = [gx + 5, gy - 2 - k * 2, gz - 3], bl = [3, -13, 20], q = t < .5 ? t * 2 : 2 - t * 2; Lh = [0, 1, 2].map((i) => mg[i] + (bl[i] - mg[i]) * q); }
  if (mode === 'throw') { const k = t; Lh = [-9 + k * 34, -17 + k * 5, 34]; ga = .5; }
  if (G) { m.push(M4.t(gx + kick + dx, gy, gz), M4.rz(ga), M4.s(h === 'pistol' ? .82 : .86)); G.f(m, acc); m.pop().pop().pop(); }
  arm(m, [1, 12.4 * W, z], [6 * W, 17.5 * W, z - 4], [R[0] - 1, R[1] + 1.6, R[2]], 3.5 * W, L.cloth, L.skin, .16, 0, 2.6); m.style(CLOTH, .1).ell(R[0] - .6, R[1] + 1.5, R[2] + .3, 2.8, 2.6, 2.4, 0x25272a, 9); m.style(METAL, .4).ell(6 * W, 17.5 * W, z - 3, 3.4, 3.1, 3, shade(L.plate, .7), 9);
  arm(m, [2, -12.4 * W, z], h === 'pistol' ? [9, -13 * W, z - 4] : [11 * W, -13.6 * W, z - 4], [Lh[0], Lh[1] - 1.6, Lh[2]], 3.5 * W, L.cloth, L.skin, .16, 0, 2.6); m.style(CLOTH, .1).ell(Lh[0] + .4, Lh[1] - 1.4, Lh[2] + .3, 2.8, 2.6, 2.4, 0x25272a, 9); m.style(METAL, .4).ell(h === 'pistol' ? 9 : 11 * W, -13.4 * W, z - 3, 3.4, 3.1, 3, shade(L.plate, .7), 9);
  head(m, 3.4, 0, z + 10, 0, { skin: L.skin, fn: (q) => helmet(q, L, cls), tilt: .08 }); return m;
}
// Standing soldier seen from the front, for menus. Faces +y (towards the viewer).
export function heroStand(cls, gun, acc) {
  const m = new Mesh(), L = CLASSLOOK[cls], W = L.w, dk = (c, k) => shade(c, k); m.push(M4.rz(PI / 2 - .32));
  for (const s of [-1, 1]) { m.style(CLOTH, .1).cap([0, s * 5.4 * W, 44], [2 + (s > 0 ? 3 : 0), s * 7.4 * W, 25], 6.2 * W, 4.7 * W, L.cloth, 12); m.cap([2 + (s > 0 ? 3 : 0), s * 7.4 * W, 25], [(s > 0 ? 2 : -2), s * 8.4 * W, 7], 4.5 * W, 3.8 * W, L.cloth, 12); m.style(METAL, .4).ell(5.4 + (s > 0 ? 3 : 0), s * 7.4 * W, 25, 2.6, 4 * W, 4.6, dk(L.plate, .8), 10); m.style(CLOTH, .3).cap([(s > 0 ? 1 : -3), s * 8.4 * W, 3.2], [(s > 0 ? 8 : 4), s * 9 * W, 2.8], 3.8 * W, 3.3 * W, 0x1f1c1a, 10); m.cyl([(s > 0 ? 1.4 : -2.4), s * 8.4 * W, 3], [(s > 0 ? 1.6 : -2.2), s * 8.4 * W, 11], 4.4 * W, 4.4 * W, 0x26221f, 12); m.box(3, s * 9.6 * W, 38, 6, 4, 8, dk(L.plate, .65), 1); }
  m.style(CLOTH, .1).ell(0, 0, 50, 7.8 * W, 10.5 * W, 9, L.cloth, 16); m.box(0, 0, 47, 14 * W, 20 * W, 3.4, 0x2a2724, .8); m.style(CLOTH, .1).ell(0, 0, 62, 8 * W, 12 * W, 12, L.cloth, 16); m.style(METAL, .4).box(1.4, 0, 62, 14.5 * W, 20 * W, 18, L.plate, 3.6);
  for (let i = -1; i <= 1; i++) m.style(CLOTH, .15).box(9.4 * W, i * 6 * W, 55, 3.6, 5 * W, 7, dk(L.plate, .68), 1); for (const s of [-1, 1]) m.cap([6 * W, s * 6.6 * W, 72], [8.6 * W, s * 6 * W, 60], 1.7, 1.7, dk(L.plate, .6), 7); m.style(PLAIN, .2).box(9 * W, -4.6 * W, 66, 1.2, 4, 3, L.acc, .2);
  if (cls === 'medic') { m.box(9 * W, 4.6 * W, 66.5, 1.2, 4.6, 1.5, L.acc, .1); m.box(9 * W, 4.6 * W, 66.5, 1.2, 1.5, 4.6, L.acc, .1); } if (cls === 'heavy') { m.style(METAL, .5).box(4, 0, 73, 12, 17, 5, dk(L.plate, .9), 2); }
  for (const s of [-1, 1]) m.style(METAL, .4).ell(0, s * 14.4 * W, 70, 7 * W * (L.sp || 1), 5.6 * W * (L.sp || 1), 6 * W * (L.sp || 1), dk(L.plate, 1.1), 14);
  const gx = 13 * W, gz = 54; arm(m, [0, -14.4 * W, 68], [3, -18 * W, 55], [gx, -7, gz], 4 * W, L.cloth, L.skin, .12, 0, 3); arm(m, [0, 14.4 * W, 68], [6, 19 * W, 57], [gx + 3, 10, gz + 1], 4 * W, L.cloth, L.skin, .12, 0, 3); m.style(CLOTH, .15).ell(gx, -7, gz, 3.4, 3.4, 3.4, 0x25272a, 10); m.ell(gx + 3, 10, gz + 1, 3.4, 3.4, 3.4, 0x25272a, 10);
  if (gun) { m.push(M4.t(gx + 2, -7, gz + 2), M4.rz(1.35), M4.ry(.12), M4.s(.98)); GUN3D[gun].f(m, acc); m.pop().pop().pop().pop(); }
  m.style(SKIN, .2).cyl([0, 0, 72], [0, 0, 80], 3.6, 3.4, L.skin, 10); m.push(M4.t(1, 0, 84), M4.rz(.1)); m.style(SKIN, .25).ell(0, 0, 0, 6.4, 5.6, 7, L.skin, 16); m.ell(2.8, 0, -3.4, 3.8, 4, 3.8, L.skin, 12); m.ell(6.4, 0, -.6, 1.2, 1, 1.6, dk(L.skin, .95), 8); for (const s of [-1, 1]) m.style(PLAIN, .5).ell(5.6, s * 2.3, .8, .9, 1.1, .6, 0x1a1210, 8); helmet(m, L, cls); m.pop().pop(); return m.pop();
}
// ---------------------------------------------------------------- machines and small things drawn as sprites
export function turret(kind, part) {
  const m = new Mesh(); if (part === 'base') { m.style(METAL, .4); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + .5; m.cyl([0, 0, 12], [cos(a) * 16, sin(a) * 16, 2], 2.2, 1.7, 0x3f4449, 8); m.ell(cos(a) * 16, sin(a) * 16, 2, 3.2, 3.2, 1.6, 0x22252a, 10); } m.cyl([0, 0, 8], [0, 0, 17], 6.4, 5.2, 0x555b61, 14); return m; }
  m.style(METAL, .45); if (kind === 'sentry') { m.box(-2, 0, 24, 17, 13, 10, 0x59604f, 2.4); m.box(-3, 9, 23, 10, 5, 9, 0x3c4236, 1); for (const s of [-1, 1]) { m.cyl([6, s * 3.2, 24], [24, s * 3.2, 24], 1.5, 1.4, 0x33373c, 10); m.cyl([22, s * 3.2, 24], [26, s * 3.2, 24], 2.1, 2.1, 0x1b1d20, 10); } m.style(PLAIN).ell(6.6, 0, 27, 1.6, 1.8, 1.6, 0xff4030, 8); m.box(-5, 0, 29.3, 8, 3, .6, 0xc79a22, 0); }
  else if (kind === 'flame') { m.box(-3, 0, 23, 13, 12, 9, 0x6d2a1c, 2.4); for (const s of [-1, 1]) m.cap([-10, s * 4, 26], [0, s * 4, 26], 3.4, 3.4, 0x8a3320, 12); m.cyl([4, 0, 23], [18, 0, 23], 2, 2, 0x33373c, 10); m.cyl([16, 0, 23], [23, 0, 23], 2.6, 3.6, 0x201a18, 12); m.style(PLAIN).ell(21, 0, 26, 1.2, 1.2, 1, 0xffa030, 7); }
  else if (kind === 'frost' || kind === 'venom') { const c = kind === 'frost' ? 0x8fb0c0 : 0x5f7a34, d = kind === 'frost' ? 0x5f93b0 : 0x86a83a; m.box(-3, 0, 23, 13, 12, 9, c, 2.4); m.ell(-8, 0, 27, 7, 7, 6, d, 16); m.cyl([4, 0, 23], [18, 0, 23], 2, 2, 0x33373c, 10); m.cyl([16, 0, 23], [23, 0, 23], 2.6, 4.2, 0x1b2226, 12); m.style(PLAIN).ell(2, 0, 28.6, 1.8, 1.8, 1.2, kind === 'frost' ? 0x8fe6ff : 0xb4ff4a, 8); }
  else if (kind === 'marks') { m.box(-6, 0, 24, 18, 9, 9, 0x4a5238, 2); m.cyl([2, 0, 24], [30, 0, 24], 1.6, 1.3, 0x33373c, 10); m.cyl([27, 0, 24], [32, 0, 24], 2.6, 2.6, 0x17191c, 10); m.cyl([-8, 0, 31], [4, 0, 31], 2, 2.4, 0x17191c, 12); m.style(PLAIN).ell(4.4, 0, 31, .6, 2, 2, 0x5fb0ff, 10); }
  else if (kind === 'mortar') { m.box(-4, 0, 21, 16, 15, 7, 0x6b5a3a, 2); m.cyl([-6, 0, 22], [12, 0, 34], 5.4, 5.8, 0x35393d, 16); m.cyl([12, 0, 34], [12.2, 0, 34.2], 4.4, 4.4, 0x050505, 14); for (const s of [-1, 1]) m.cap([-10, s * 6, 26], [-2, s * 6, 26], 2.2, 2.2, 0x4a5238, 10); }
  else if (kind === 'medic') { m.cyl([0, 0, 17], [0, 0, 27], 9, 8, 0xc4c1b4, 18); m.style(PLAIN, .2).box(0, 0, 27.6, 10, 3, 1, 0xb8321f, .1); m.box(0, 0, 27.6, 3, 10, 1, 0xb8321f, .1); for (let i = 0; i < 4; i++) m.ell(cos(i * 1.57 + .78) * 8.6, sin(i * 1.57 + .78) * 8.6, 24, 1.6, 1.6, 1.6, 0x7dffb8, 8); }
  else if (kind === 'gatling') { m.box(-4, 0, 24, 18, 17, 11, 0x5a5d60, 2.4); m.box(-4, 12, 23, 13, 7, 11, 0x4b3f2a, 1); for (let i = 0; i < 6; i++) m.cyl([5, cos(i * 1.047) * 4, 24 + sin(i * 1.047) * 4], [27, cos(i * 1.047) * 4, 24 + sin(i * 1.047) * 4], 1.3, 1.3, 0x33373c, 8); m.cyl([20, 0, 24], [22, 0, 24], 6, 6, 0x23262a, 16); m.cyl([8, 0, 24], [10, 0, 24], 6, 6, 0x23262a, 16); }
  else { m.cyl([0, 0, 17], [0, 0, 25], 7, 6, 0x3b4a55, 16); for (let i = 0; i < 4; i++) m.cyl([0, 0, 25 + i * 3], [0, 0, 26.4 + i * 3], 6.4 - i, 6.4 - i, 0xb0713a, 16); m.ell(0, 0, 41, 6, 6, 6, 0xb8c2c9, 16); m.style(PLAIN); for (let i = 0; i < 3; i++) m.ell(cos(i * 2.09) * 6.6, sin(i * 2.09) * 6.6, 22, 1.4, 1.4, 1.4, 0x8fe6ff, 7); }
  return m;
}
export function thing(k, c = 0xffffff) {
  const m = new Mesh(); m.style(METAL, .5);
  if (k === 'frag') { m.ell(0, 0, 4, 3.8, 3.2, 3.2, 0x4a5238, 10); m.cyl([3, 0, 4], [6, 0, 4], 1.4, 1.2, 0x8a8f94, 8); m.box(4, 1.8, 4.6, 6, .8, .8, 0x8a8f94, .1); } else if (k === 'cryo') { m.cyl([-4, 0, 4], [4, 0, 4], 3, 3, 0x9fc4d8, 12); m.cyl([4, 0, 4], [6, 0, 4], 1.6, 1.4, 0x55606a, 8); m.box(0, 0, 4, 2, 6.3, 6.3, 0x3a7fa8, .1); }
  else if (k === 'fire') { m.style(PLAIN, .9).cyl([-5, 0, 4], [2, 0, 4], 2.9, 2.9, 0x9a5a1c, 12); m.cyl([2, 0, 4], [6, 0, 4], 2.6, 1.1, 0x9a5a1c, 10); m.style(CLOTH).cap([6, 0, 4], [9, 1, 4], 1.5, 1, 0xd8d0b8, 6); } else if (k === 'decoy') { m.box(0, 0, 4, 9, 6, 5, 0x2f343e, 1); m.style(PLAIN).ell(0, 0, 7, 1.7, 1.7, 1.2, 0xff4030, 8); m.style(METAL).cyl([-3, 2, 6], [-6, 3, 13], .4, .3, 0x9aa0a6, 5); for (let i = 0; i < 3; i++) m.box(3, -1.6 + i * 1.6, 6.6, 2.4, .6, .4, 0x0a0a0a, 0); }
  else if (k === 'cluster') { m.ell(0, 0, 4, 4.4, 3.8, 3.6, 0x6b5a3a, 12); for (let i = 0; i < 6; i++) m.ell(cos(i * 1.05) * 3.4, sin(i * 1.05) * 3.4, 6, 1.6, 1.6, 1.6, 0x3a3a34, 7); } else if (k === 'gas' || k === 'medcan') { const c = k === 'gas' ? 0x86a83a : 0xd4d0c2; m.cyl([-5, 0, 4], [5, 0, 4], 3.1, 3.1, c, 12); m.cyl([5, 0, 4], [6.6, 0, 4], 1.8, 1.2, 0x55606a, 8); m.box(0, 0, 4, 2.6, 6.5, 6.5, k === 'gas' ? 0x2b2d22 : 0xb8321f, .1); }
  else if (k === 'shock') { m.ell(0, 0, 4, 3.6, 3.6, 3.6, 0x3b4a55, 12); m.cyl([-1, 0, 4], [1, 0, 4], 4.4, 4.4, 0xb0713a, 14); m.style(PLAIN).ell(0, 0, 8, 1.6, 1.6, 1.2, 0x8fe6ff, 8); } else if (k === 'mine') { m.cyl([0, 0, 1], [0, 0, 4], 7.6, 6.6, 0x4a5238, 16); m.cyl([0, 0, 4], [0, 0, 5], 3.4, 3, 0x2a2d24, 12); m.style(PLAIN).ell(0, 0, 5.6, 1.7, 1.7, 1.2, 0xff4030, 8); } else if (k === 'sink') { m.ell(0, 0, 4, 4, 4, 4, 0x1b1d2a, 14); m.cyl([-.8, 0, 4], [.8, 0, 4], 5, 5, 0x565c63, 16); m.style(PLAIN).ell(0, 0, 7.4, 1.8, 1.8, 1.4, 0x9ab0ff, 8); }
  else if (k === 'saw') { m.style(METAL, .8).cyl([0, 0, 2], [0, 0, 3], 8, 8, 0xb4babf, 20); m.cyl([0, 0, 3], [0, 0, 3.6], 2.4, 2.4, 0x33373c, 10); for (let i = 0; i < 12; i++) m.cyl([cos(i * .5236) * 7.4, sin(i * .5236) * 7.4, 2.5], [cos(i * .5236 + .22) * 10.4, sin(i * .5236 + .22) * 10.4, 2.5], 1.3, .1, 0xd4dadf, 4); }
  else if (k === 'med') { m.box(0, 0, 4, 14, 10, 7, 0xd4d0c2, 1.4); m.style(PLAIN).box(0, 0, 7.6, 6, 2, .5, 0xb8321f, 0); m.box(0, 0, 7.6, 2, 6, .5, 0xb8321f, 0); } else if (k === 'ammo') { m.box(0, 0, 4, 14, 9, 7, 0x4a5238, 1); m.style(PLAIN).box(0, 0, 7.6, 9, 2, .4, 0xd8c878, 0); m.style(METAL).box(0, 0, 8.4, 5, 1, 1, 0x22252a, .2); }
  else if (k === 'scrap') { m.cyl([0, 0, 1], [0, 0, 4], 5, 5, 0x8a8f94, 6); m.cyl([0, 0, 4], [0, 0, 4.2], 2.2, 2.2, 0x1a1c1f, 10); m.push(M4.t(5, 4, 1), M4.rz(.7)); m.box(0, 0, 1.6, 9, 2.4, 2, 0x9a6a34, .4); m.pop().pop(); } else if (k === 'cash') { m.style(CLOTH, .1); m.push(M4.rz(.3)); m.box(0, 0, 2, 11, 6, 3, 0xb9b48c, .5); m.box(0, 0, 2, 3, 6.3, 3.3, 0x8a3320, .2); m.pop(); }
  else if (k === 'core') { m.cyl([0, 0, 1], [0, 0, 12], 5, 5, 0x3a3f44, 14); m.style(PLAIN).cyl([0, 0, 12], [0, 0, 13], 3.4, 3.4, 0xffc45c, 12); } else if (k === 'loot') { m.box(0, 0, 6, 18, 13, 11, 0x33373b, 1.6); m.box(0, 0, 11.6, 18.6, 13.6, 1.6, 0x22252a, .5); m.style(PLAIN).box(0, 0, 12.6, 18, 2, .5, c, 0); m.box(0, 0, 12.6, 2, 13, .5, c, 0); m.style(METAL, .7).box(9.6, 0, 8, 1.4, 4, 4, 0x9aa0a6, .4); }
  else if (k === 'boost') { m.cyl([0, 0, 0], [0, 0, 3], 8.4, 8, 0x1d2023, 18); m.style(PLAIN, .9).cyl([0, 0, 3], [0, 0, 11], 6, 6, c, 18); m.style(METAL, .6); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; m.cyl([cos(a) * 6.6, sin(a) * 6.6, 2], [cos(a) * 6.6, sin(a) * 6.6, 13], 1.1, 1.1, 0x9aa0a6, 6); } m.cyl([0, 0, 11], [0, 0, 13.4], 7.4, 6.4, 0x6d737a, 18); m.style(PLAIN).cyl([0, 0, 13.4], [0, 0, 14.4], 4, 4, c, 16); }
  else if (k === 'dome') { m.style(METAL, .5).cyl([0, 0, 0], [0, 0, 7], 9, 7, 0x4d5257, 14); m.style(PLAIN).cyl([0, 0, 7], [0, 0, 8], 4, 4, 0xffc45c, 12); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; m.style(METAL, .5).box(cos(a) * 9, sin(a) * 9, 2, 5, 5, 4, 0x2a2d31, 1); } }
  else if (k === 'casing') { m.style(METAL, .9).cyl([-3, 0, 2], [3, 0, 2], 1.3, 1.3, 0xc79a3c, 8); } else if (k === 'shell') { m.style(PLAIN, .3).cyl([-3.4, 0, 2], [2, 0, 2], 1.7, 1.7, 0xa33122, 8); m.style(METAL, .9).cyl([2, 0, 2], [3.6, 0, 2], 1.8, 1.8, 0xc79a3c, 8); }
  else if (k === 'rock') { m.style(CLOTH, .1); for (let i = 0; i < 5; i++) m.ell(sin(i * 2.4) * 6, cos(i * 2.4) * 6, 8 + i, 9 - i, 8.4 - i, 8 - i, shade(0x7a756c, .8 + i * .08), 7); } else if (k === 'spike') { m.style(SKIN, .4); for (let i = 0; i < 6; i++) { const a = i * 1.05; m.cyl([cos(a) * 5, sin(a) * 5, 0], [cos(a) * 12, sin(a) * 12, 22 + i * 2], 3.4, .3, shade(0x8f7f63, .7 + i % 3 * .2), 7); } }
  else if (k === 'rover') { m.style(METAL, .4); for (const s of [-1, 1]) { m.box(0, s * 17, 8, 56, 8, 14, 0x1d1f22, 3); for (let i = 0; i < 9; i++) m.box(-24 + i * 6, s * 17, 15, 2.4, 8.6, 1, 0x34383c, .2); } m.box(0, 0, 17, 50, 28, 14, 0xc4c1b4, 3); m.box(12, 0, 25, 16, 22, 5, 0x8f8c80, 2); m.style(PLAIN, .9).box(20.4, 0, 24, 1.4, 17, 4.6, 0x27414a, .4); m.style(METAL, .4).box(-12, 0, 26, 20, 18, 5, 0x5b6468, 1.4); m.style(PLAIN, .2).box(-12, 0, 28.8, 11, 3.2, .5, 0xb8321f, 0); m.box(-12, 0, 28.8, 3.2, 11, .5, 0xb8321f, 0); for (const s of [-1, 1]) { m.style(PLAIN).ell(26, s * 9, 18, 1.6, 2.6, 2, 0xfff2c8, 8); m.style(METAL).cyl([-22, s * 9, 24], [-25, s * 9, 40], .5, .3, 0x111111, 5); } m.style(PLAIN).cyl([2, 0, 27], [2, 0, 30], 2.4, 2, 0xffa030, 10); }
  return m;
}
