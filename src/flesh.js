// Body parts for people and the infected: sculpted heads, limbs, torn clothes, wounds. Everything faces +x with z up.
import { Mesh, M4, CLOTH, HAIR, SKIN, METAL, PLAIN, BARE, shade, mixc, hash, detail } from './mesh.js';
const { sin, cos, PI, abs, min, max, hypot, floor, sqrt, exp, atan2 } = Math;
export const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const both = (f) => { f(-1); f(1); };
// Smooth noise, 0 to 1
export const grain = (x, y, s = 0) => { const i = floor(x), j = floor(y), h = (a, b) => hash(a * 1.7 + b * 57.3 + s * 13.1), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const kept = new Map(); // parts that look the same in every pose are built once
export const once = (k, f) => { k += detail.k; let m = kept.get(k); if (!m) { m = new Mesh(); f(m); kept.set(k, m.fit()); } return m; };
export const forget = () => kept.clear();
export const GORE = 0x4a0d0b, MEAT = 0x74201a, RAW = 0x97362a, BONE = 0xcdbf98, NAIL = 0x2a1f18;

export function wound(m, x, y, z, r, s = 0) {
  m.style(PLAIN, .7).blob(x, y, z - r * .22, r * 1.05, r * .86, r * .42, GORE, [], { seg: 14, st: 7, fn: (d) => [.8 + grain(atan2(d[1], d[0]) * 1.6 + 9, 2, s) * .5] }); for (let i = 0; i < 5; i++) { const a = i * 2.4 + s, q = r * .5 * sqrt((i + .6) / 5); m.style(PLAIN, .8).ell(x + cos(a) * q, y + sin(a) * q * .85, z + r * .1, r * .3, r * .24, r * .2, i % 2 ? MEAT : RAW, 7); } if (r > 2.4) m.style(SKIN, .3).cap([x - r * .4, y - r * .1, z + r * .18], [x + r * .35, y + r * .16, z + r * .2], r * .13, r * .1, BONE, 6);
}
// An open side with the ribs showing. l long, w wide, dir is which way the ribs bow
export function ribs(m, x, y, z, l = 7, w = 5, dir = 1, n = 4) {
  m.style(PLAIN, .6).blob(x, y, z - .9, l * .62, w * .66, 1.5, 0x2a0706, [], { seg: 16, st: 7, fn: (d) => [.85 + grain(atan2(d[1], d[0]) * 1.8 + 5, 1, x) * .4] }); m.style(SKIN, .35); for (let i = 0; i < n; i++) { const q = x + (i / (n - 1) - .5) * l * .86; m.sweep([[q, y - w * .52, z - .5, .5, .42], [q + dir * .5, y - w * .15, z + .5, .56, .5], [q + dir * .7, y + w * .22, z + .45, .52, .46], [q + dir * .3, y + w * .54, z - .6, .4, .3]], i === n - 2 ? shade(BONE, .8) : BONE, { seg: 6, sub: 2 }); }
}
export function spine(m, P, r = 1.1, c = BONE) { P.forEach(([x, y, z], i) => { const q = P[min(P.length - 1, i + 1)], p = P[max(0, i - 1)], a = atan2(q[1] - p[1], q[0] - p[0]), k = r * (1 - abs(i / (P.length - 1) - .5) * .5); m.push(M4.t(x, y, z), M4.rz(a)); m.style(SKIN, .35).blob(0, 0, 0, k * .8, k * 1.25, k * .8, c, [], { seg: 9, st: 5 }); m.cyl([0, 0, k * .3], [-k * .9, 0, k * 1.5], k * .42, k * .14, c, 5); m.pop().pop(); }); }
export function boil(m, x, y, z, r, c = 0xc2a546, s = 0) { m.style(SKIN, .5).ell(x, y, z - r * .3, r * 1.25, r * 1.2, r * .7, 0x8a4438, 10); m.style(PLAIN, .95).ell(x, y, z, r * .86, r * .84, r * .74, c, 10); m.ell(x + r * .1, y, z + r * .62, r * .3, r * .3, r * .22, mixc(c, 0xf6ecc0, .6), 6); void s; }

export function hand(m, x, y, z, dir, c, o = {}) { // clawed, or held as a fist
  const r = (o.r || 2.1) * .92, open = o.open !== 0, bl = o.blood === undefined ? .6 : o.blood, P = (f, s, u) => [x + cos(dir) * f * r - sin(dir) * s * r, y + sin(dir) * f * r + cos(dir) * s * r, z + u * r], t = y > 0 ? -1 : 1, tip = mixc(c, 0x5a1410, bl), S = (pts, col, w) => m.sweep(pts.map((p, i) => [...P(...p), w[i] * r]), col, { seg: 6, sub: 2, fn: bl ? (k) => [0, mixc(col, tip, max(0, k * 1.5 - .5))] : null });
  m.push(M4.t(x, y, z), M4.rz(dir)); m.style(SKIN, .2).blob(r * .45, 0, 0, r * 1.05, r * .86, r * .5, c, [[1, 0, .2, .08, 8]], { seg: 12, st: 7 }); m.pop().pop();
  if (!open) { m.style(SKIN, .2); for (let i = 0; i < 4; i++) S([[1.1, -.6 + i * .4, .15], [1.75, -.6 + i * .4, .05], [1.5, -.55 + i * .37, -.6]], shade(c, .95 - i % 2 * .08), [.26, .27, .2]); return; }
  m.style(SKIN, .2); for (let i = 0; i < 4; i++) { const s = -.66 + i * .44, l = [1.15, 1.5, 1.45, 1.1][i], f = 1 + s * .16; S([[.95, s, .1], [.95 + l * .55, s * 1.5 * f, .34], [.95 + l * 1.1, s * 1.75, -.04], [.95 + l * 1.42, s * 1.62, -.75]], c, [.29, .27, .22, .11]); } S([[.1, t * .7, 0], [.7, t * 1.35, .12], [1.35, t * 1.42, -.45]], c, [.34, .28, .12]);
}
export function fist(m, x, y, z, dir, c, o = {}) { // a heavy closed hand
  const r = o.r || 6, t = y > 0 ? -1 : 1; m.push(M4.t(x, y, z), M4.rz(dir)); m.style(SKIN, .25).blob(r * .55, 0, 0, r * 1.15, r * 1.05, r * .85, c, [[.6, .5, .7, .05, 14], [.6, -.5, .7, .05, 14]], { seg: 16, st: 10, fn: (d, q) => [q, .85 + grain(d[0] * 3 + 5, d[1] * 3, 2) * .3] }); for (let i = 0; i < 4; i++) { const s = (-.72 + i * .48) * r; m.sweep([[r * 1.1, s, r * .5, r * .32], [r * 1.72, s, r * .42, r * .31], [r * 1.95, s, -r * .15, r * .28], [r * 1.6, s * .95, -r * .55, r * .24]], shade(c, .82 + i % 2 * .1), { seg: 7, sub: 2 }); m.blob(r * 1.45, s, r * .62, r * .26, r * .26, r * .22, mixc(c, 0x5a1a14, .5), [], { seg: 8, st: 6 }); } m.sweep([[r * .3, t * r * .85, 0, r * .36], [r * 1.05, t * r * 1.2, r * .1, r * .33], [r * 1.65, t * r * .9, -r * .2, r * .26]], shade(c, .9), { seg: 7, sub: 2 }); m.pop().pop();
}
// Glowing or dark cracks: thin jagged lines
export function crack(m, P, w, c) { m.sweep(P.map(([x, y, z], i) => [x, y, z, w * (1 - i / P.length * .75), w * .5]), c, { seg: 5, sub: 1, sharp: 1 }); }
// Skin that is never one colour
export const mottle = (sc = 3, k = .4, sd = 0, dent = 0) => (d, r) => { const g = grain(d[0] * sc + 9, d[1] * sc + d[2] * sc * .7 + 5, sd), f = grain(d[1] * sc * 3 + 3, d[0] * sc * 3 + d[2] * 2 + 7, sd + 2); return [r * (1 + (g - .5) * dent), 1 - k * .5 + g * k + (f > .7 ? -.13 : 0)]; };
const FLESHY = (sk, sd, dk = 0x5a2a2a) => (t, a, c) => { const g = grain(t * 9, a * 2.2, sd), f = grain(t * 21, a * 5, sd + 3); return [mixc(shade(c, .84 + g * .34), dk, f > .72 ? .3 : 0)]; };
export { FLESHY as fleshy };
// Points along an arm or leg, with a joint that bends softly. r: shoulder, middle, joint, below, above the end, end
const limbPts = (a, b, c, R) => [[...a, R[0]], [...mix3(a, b, .52), R[1]], [...b, R[2]], [...mix3(b, c, .34), R[3]], [...mix3(b, c, .72), R[4]], [...c, R[5]]];
const cutPts = (P, k) => { const n = (P.length - 1) * k, i = min(P.length - 2, floor(n)), f = n - i, O = P.slice(0, i + 1).map((p) => p.slice()); if (f > .05) O.push(P[i].map((v, q) => v + (P[i + 1][q] - v) * f)); return O; };
// o: sleeve colour, cut 0..1 how far the sleeve reaches, skin, hand options, stripe down the sleeve
export function arm(m, sh, el, ha, r, skin, o = {}) {
  const R = (o.R || [1.42, 1.14, .82, 1.0, .7, .54]).map((v) => v * r), P = limbPts(sh, el, ha, R), cut = o.sleeve === undefined ? 0 : o.cut === undefined ? 1 : o.cut, sd = o.s || 0;
  if (cut < .97) { m.style(SKIN, .15).sweep(P, skin, { seg: 11, sub: 3, fn: (t, a) => { const v = grain(t * 7, a * 1.1, sd + 3); return [.05 * sin(a * 3 + t * 5) * (t < .5 ? 1 : .6), v > .66 ? mixc(skin, 0x5c3a36, .5) : t > .9 ? mixc(skin, GORE, .25) : skin]; } }); if (o.gnaw) { const p = mix3(el, ha, .28); m.style(PLAIN, .7).blob(p[0], p[1], p[2] + r * .35, r * 1.5, r * .8, r * .62, GORE, [], { seg: 12, st: 7 }); m.style(SKIN, .35).cap([...mix3(el, ha, .1).slice(0, 2), p[2] + r * .85], [...mix3(el, ha, .5).slice(0, 2), p[2] + r * .7], r * .24, r * .2, BONE, 7); } }
  if (cut > .05) { const c = o.sleeve, S = cutPts(P, cut).map((p) => [p[0], p[1], p[2], p[3] + r * .2 + .15]), torn = cut < .95; m.style(o.mat || CLOTH, o.gl === undefined ? .08 : o.gl).sweep(S, c, { seg: 13, sub: 4, cap1: 0, fn: (t, a) => { const f = sin(t * (18 * cut + 4) + sin(a * 2 + sd) * 1.4 + sd) * .055 + (grain(t * 9, a * 1.4, sd) - .5) * .12, e = t > .985, d = max(0, t - .72) * 1.1; let k = shade(c, 1 + f * 2.2 - d * .5); if (o.stripe && abs(cos(a - .9)) < .2 && sin(a) > 0) k = o.stripe; return [f + (torn && t > .9 ? .08 : 0), k, e && torn ? hash(a * 3 + sd) * r * 1.1 - r * .2 : 0]; } }); if (!torn) m.sweep([[...mix3(el, ha, .93), R[5] + r * .34], [...mix3(el, ha, 1.0), R[5] + r * .3]], shade(c, .7), { seg: 11, sub: 1 }); }
  (o.fist ? fist : hand)(m, ha[0], ha[1], ha[2], o.dir === undefined ? atan2(ha[1] - el[1], ha[0] - el[0]) : o.dir, skin, { r: o.hr || r * .7, ...o.hand });
}
export function leg(m, side, ph, hipY, len, r, pants, shoe, z0 = 17, spread = 0, o = {}) {
  const s = sin(ph), up = max(0, cos(ph)) * (z0 > 20 ? 5 : 4), hx = -2, y = side * hipY, fx = hx + s * len, fy = y + side * spread, K = [hx + s * len * .55 + 3.2, y + side * spread * .5, z0 * .54 + up], F = [fx, fy, 4 + up], sd = side * 3 + 1, bare = o.bare;
  m.style(bare ? SKIN : CLOTH, .08).sweep(limbPts([hx, y, z0], K, F, [1.2, 1.12, .96, .98, .84, .74].map((v) => v * r)), pants, { seg: 11, sub: 3, fn: (t, a) => { const f = (grain(t * 10, a * 1.3, sd) - .5) * .18 + sin(t * 24 + a) * .03 * (t > .4 ? 1 : .3); return [f, shade(pants, 1 + f * 1.8 - max(0, t - .7) * .6)]; } });
  if (o.foot === 0) return; if (bare) { hand(m, fx + 1, fy, 1.8 + up, side * .12, pants, { r: r * .62, blood: .3 }); return; }
  const f = o.fs || 1, X = (v) => fx + v * f; m.style(CLOTH, .4).sweep([[X(-2.4), fy, 2.4 * f + up, 1.7 * f, 1.7 * f], [X(.4), fy, 2.9 * f + up, 2 * f, 2.1 * f], [X(3.4), fy + side * .3, 2 * f + up, 2.1 * f, 1.35 * f], [X(5.6), fy + side * .4, 1.6 * f + up, 1.5 * f, .9 * f]], shoe, { seg: 10, sub: 2 }); m.style(CLOTH, .1).sweep([[X(-2.6), fy, .9 + up, 1.8 * f, .8], [X(.6), fy, .9 + up, 1.8 * f, .8], [X(3.6), fy + side * .3, .9 + up, 2.2 * f, .8], [X(5.8), fy + side * .4, 1 + up, 1.6 * f, .7]], shade(shoe, .45), { seg: 8, sub: 2 }); for (let q = 0; q < 3; q++) m.box(X(.8 + q * 1.1), fy, (4.6 - q * .55) * f + up, .4 * f, 2.6 * f, .35, shade(shoe, 2), 0);
}
// A body along any path, with a spine and shoulder blades. a = PI/2 is the back
export function torso(m, P, col, o = {}) {
  const sd = o.s || 0; m.style(o.mat || CLOTH, o.gl === undefined ? .08 : o.gl).sweep(P, col, { seg: o.seg || 26, sub: o.sub || 6, cap0: o.cap0, cap1: o.cap1 || 0, up: o.up || [0, 0, 1], fn: (t, a) => { const e = abs(a - PI / 2), b = exp(-e * e * 70), up = t > .35 ? 1 : max(0, t * 4 - .4), sh = exp(-((t - .67) ** 2) * 60) * exp(-((e - .58) ** 2) * 16), g = exp(-((t - .72) ** 2) * 300) * exp(-((e - .95) ** 2) * 9), n = grain(t * 11, a * 1.8 + (t * 4) * (a > PI / 2 ? 1 : -1), sd) - .5, f = o.skin ? sh * .10 - b * .07 * up + n * .03 : n * .15 + sin(t * 34 + cos(a) * 4 + sd) * .022 + sh * .09 - b * .06 * up - g * .05; let c = shade(col, 1 + f * 2.6 - (o.skin ? 0 : b * .2 * up)), h = f; if (o.paint) { const q = o.paint(t, a, c); if (q) { c = q[0]; h += q[1] || 0; } } return [h, c]; } });
}
// Back, shoulders and neck in one piece. w half width at the shoulders. paint(t, a, base) may recolour: t 0 hips to 1 neck, a = PI/2 is the middle of the back
export function trunk(m, lean, z, w, col, o = {}) {
  const hx = o.hx === undefined ? -3.6 : o.hx, hz = o.hz || 15.5, d = o.d || 1, H = o.hips || .62, P = [[hx, 0, hz, w * H, 4.9 * d], [hx - .5, 0, hz + 4.4, w * H * .94, 4.5 * d], [lean * .35 + hx * .85, 0, (hz + 4.4 + z) / 2 + .8, w * .74, 5.2 * d], [lean - 2.2, 0, z - 1.6, w, 5.9 * d], [lean + 1.2, 0, z + 2, w * .82, 4.7 * d], [lean + 3.4, 0, z + 4.4, w * .34, 3.3]];
  torso(m, P, col, { up: [-1, 0, 0], ...o });
  if (o.neck !== 0) m.style(SKIN, .12).sweep([[lean + 1.4, 0, z + 2.6, 3.6], [lean + 4, 0, z + 4.8, 3.1], [lean + 6.2, 0, z + 6.4, 3]], o.neck || shade(o.skinc || 0x8f9a78, .82), { seg: 12, sub: 2 });
}
export function collar(m, lean, z, c, w = 5, h = 1.5, open = .9) { m.style(CLOTH, .1); const P = []; for (let i = 0; i <= 8; i++) { const a = open + (2 * PI - open * 2) * i / 8; P.push([lean + 2 + cos(a) * w * .9, sin(a) * w, z + 4.2 - cos(a) * 1.1 - (i === 0 || i === 8 ? 1 : 0), .85, h]); } m.sweep(P, c, { seg: 7, sub: 2 }); }
// A strip of cloth over the shoulder, following the back
export const strap = (m, lean, z, y, w, c, r = .7) => m.sweep([[lean + 5, y * .95, z - 1.4, w, r], [lean + 2, y, z + 5.2 - y * y * .02, w, r], [lean - 3, y, z + 5.1 - y * y * .02, w, r], [lean - 7.6, y * .96, z - .5, w, r], [lean - 8.6, y * .9, z - 7, w, r]], c, { seg: 7, sub: 3 });

// ---------------------------------------------------------------- heads
// o: skin, eye, hair, long, bald (patchy scalp), maw 0..1.5, s size, gaunt, jaw 0 (torn off), human
export function skull(o) {
  const sk = o.skin, hu = o.human, dk = hu ? shade(sk, .55) : 0x1c0d0b, mw = o.maw === undefined ? 1 : +o.maw, gn = o.gaunt || (hu ? 0 : .6), k = JSON.stringify([sk, o.eye, o.hair, o.long, o.bald, mw, gn, o.human, o.glow]);
  return once('H' + k, (m) => {
    const B = [[-.85, 0, .35, .08, 5], [.84, .40, .40, .10, 30], [.84, -.40, .40, .10, 30], [.96, 0, .32, .05, 60], [1, 0, -.06, hu ? .16 : .06, 80], [.98, 0, .16, .07, 110], [.74, .66, -.10, .08 + gn * .04, 34], [.74, -.66, -.10, .08 + gn * .04, 34], [.4, .9, .15, -.07, 14], [.4, -.9, .15, -.07, 14], [.62, 0, -.80, .13, 14]];
    both((s) => B.push([.88, s * .39, .10, hu ? -.11 : -.19, hu ? 60 : 34, dk, hu ? .6 : 1.35], [.66, s * .60, -.50, hu ? -.04 : -.17, 20, shade(sk, .5), hu ? .2 : .9]));
    if (!hu) B.push([.98, .07, -.19, -.07, 170, dk, 1.3], [.98, -.07, -.19, -.07, 170, dk, 1.3]); if (mw) { if (!hu) for (const y of [-.3, 0, .3]) B.push([.72, y, -.72, .02, 22, GORE, .75]); for (const y of [-.3, -.12, .12, .3]) for (const q of [-.42, -.42 - .2 * mw]) B.push([.86, y, q, -.075 * min(mw, 1.2), 70, 0x120202, 1.6]); }
    m.style(SKIN, hu ? .2 : .3).blob(0, 0, 0, 5.5, hu ? 4.6 : 4.3, hu ? 5.7 : 5.9, sk, B, { seg: 32, st: 24, fn: (d, r) => { const g = grain(d[0] * 3 + 9, d[1] * 3 + d[2] * 2, 4), f = grain(d[1] * 9 + 4, d[2] * 9 + d[0] * 5, 7); return [r * (hu ? 1 : 1 + (f - .5) * .03), hu ? 1 : .74 + g * .36 + (f > .72 ? -.14 : 0)]; } });
    both((s) => { m.style(SKIN, .2).ell(-.3, s * (hu ? 4.7 : 4.3), -.2, 1.1, .5, 1.5, shade(sk, .7), 8); if (hu) { m.style(PLAIN, .9).ell(4.5, s * 1.78, .55, .85, .82, .6, 0xd8d0c4, 9); m.style(PLAIN, .8).ell(5.16, s * 1.78, .55, .3, .36, .36, 0x1c120c, 6); } else { m.style(PLAIN, .95).ell(3.62, s * 1.7, .52, .78, .74, .6, o.eye || 0xcfc47e, 9); } });
    if (mw) { const T = hu ? 0xe8e0cc : 0xb3a26c; m.style(PLAIN, .4); for (let i = -4; i <= 4; i++) { const a = i * .17, x = 4.74 - abs(i) * .17, y = sin(a) * 4, l = hu ? .55 : .35 + hash(i + 5) * .5, q = hash(i + 8) * .2 - .1; m.cyl([x, y, -1.75], [x + .1, y + q, -1.8 - l], .3, hu ? .26 : .1, shade(T, .75 + hash(i + 2) * .35), 5); if (abs(i) < 4) m.cyl([x - .75, y * .92, -3.7 - mw * .6], [x - .5, y * .92 + q, -3.35 - mw * .6 + l * .3], .28, hu ? .24 : .1, shade(T, .7), 5); } }
    const crown = (th, az, q) => [(-.7 + sin(th) * cos(az) * 5.6 * q), sin(th) * sin(az) * 4.8 * q, .2 + cos(th) * 5.75 * q];
    if (o.hair) { const h = o.hair, L = o.long ? 1 : 0; m.style(HAIR, .3).blob(-.75, 0, .55, 5.35, 4.8, 5.6, shade(h, .55), [[1, 0, .1, -.14, 4], [.8, 0, -.5, -.3, 2]], { seg: 20, st: 12 }); for (let i = 0; i < 64; i++) { const az = i * 2.39996, fr = max(0, cos(az)), th = .12 + 1.0 * sqrt((i + .5) / 64) * (1 - fr * .38), ln = (.62 + hash(i) * .3) * (1 - fr * .35), tw = (hash(i + 9) - .5) * .7, P = [0, .4, .75, 1].map((u) => { const c = crown(th + ln * u, az + tw * u, 1.04 + .05 * sin(u * 3) + u * u * .08 * (1 - fr)); return [...c, (.95 - u * .85) * (1 + hash(i + 4) * .35), .5 - u * .3]; }); m.sweep(P, shade(h, .55 + hash(i + 2) * .9), detail.k < 1 ? { seg: 4, sub: 1, cap0: 0, cap1: 0 } : { seg: 5, sub: 2 }); }
      if (L) for (let i = 0; i < 24; i++) { const q = (i - 11.5) / 11.5, az = PI - q * 1.75, a = crown(1.35, az, 1.03), dx = cos(az), dy = sin(az), l = 5.5 + hash(i) * 4.5; m.sweep([[...a, 1.05, .6], [a[0] + dx * l * .42, a[1] + dy * l * .34, a[2] - 1.6, .95, .5], [a[0] + dx * l * .82 - .6, a[1] + dy * l * .55 + (hash(i + 7) - .5) * 1.5, a[2] - 4.4, .6, .35], [a[0] + dx * l * 1.05 - 1, a[1] + dy * l * .62 + (hash(i + 5) - .5) * 2.4, a[2] - 6.5, .14, .1]], shade(h, .6 + hash(i + 1) * .7), { seg: 6, sub: 2 }); } }
    else if (o.bald) { m.style(HAIR, .2); for (let i = 0; i < 13; i++) { const az = 1.5 + i * .27 + hash(i) * .1, th = 1.0 + hash(i + 3) * .5; m.sweep([0, .5, 1].map((u) => [...crown(th + u * .55, az, 1.02 + u * .05), .55 - u * .45, .3 - u * .2]), shade(0x3a3128, .8 + hash(i + 5) * .5), { seg: 5, sub: 2 }); } wound(m, -1.4, 1.6, 5.35, 1.5, 3); }
  });
}
export function head(m, x, y, z, yaw, o) { const s = (o.human ? .92 : .86) * (o.s || 1); m.push(M4.t(x, y, z), M4.rz(yaw), M4.ry((o.human ? 0 : -.46) + (o.tilt || 0)), M4.s(s)); m.put(skull(o)); if (o.fn) o.fn(m); m.pop().pop().pop().pop(); }
export { Mesh, M4, CLOTH, HAIR, SKIN, METAL, PLAIN, BARE, shade, mixc, hash };
