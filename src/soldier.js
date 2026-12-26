// The player's soldiers: shaped armour plates over a dark undersuit. The same parts build the one you see from above in a mission and the one
// standing in the menus. Everything faces +x with z up.
import { Mesh, M4, CLOTH, METAL, PLAIN, shade } from './mesh.js';
import { GUN3D } from './guns3d.js';
import './guns3d2.js';
import { SETS } from './arsenal.js';
const { sin, cos, PI, abs, sign, pow, hypot } = Math, D = PI / 180;

export const CLASSLOOK = {
  assault: { cloth: 0x25282a, plate: 0x565f3e, helm: 0x5a6341, legs: 0x4b5336, trim: 0x2b2e29, acc: 0xc4431f, visor: 0xd98a34, pack: 0x474c38, w: 1 },
  medic: { cloth: 0x35414b, plate: 0xd2d0c6, helm: 0xd8d6cc, legs: 0xaeaea8, trim: 0x465058, acc: 0xb8321f, visor: 0x3f9aa3, pack: 0xc9c7bd, w: .96 },
  heavy: { cloth: 0x222529, plate: 0x545c65, helm: 0x4e565f, legs: 0x444b53, trim: 0x25292d, acc: 0xc99527, visor: 0xc9582a, pack: 0x3b4046, w: 1.14 },
};
const BASE = Object.fromEntries(Object.entries(CLASSLOOK).map(([k, v]) => [k, { ...v }]));
// Colour a soldier by the armour sets they wear.
export function dress(cls, E = {}) {
  const c = (it) => { if (!it) return null; const s = SETS[it.k === undefined ? Math.max(0, Math.min(3, it.l / 12 | 0)) : it.k]; return it.v ? { n: s.n + 'B', sh: s.sh, c: 0x2a2c31 } : s; }, L = CLASSLOOK[cls], B = BASE[cls], v = c(E.vest), h = c(E.helmet), p = c(E.pants); Object.assign(L, B); L.sp = v ? [.92, 1, 1.1, 1.2][v.sh] : 1;
  if (v) { L.plate = shade(v.c, 1.15); L.pack = shade(v.c, .75); L.trim = shade(v.c, .5); } if (h) L.helm = shade(h.c, 1.2); if (p) L.legs = shade(p.c, .95); return [v, h, p].map((s) => s ? s.n : '').join();
}

// ---- shapes
// A shell through a stack of rounded cross-sections [z, rx, ry, cx, cy, squareness]; from/to (degrees) leave part of it open
function loft(m, R, col, from = -180, to = 180, n = 22, caps = 1) {
  const A = from * D, S = (to - from) * D / n, J = R.length, P = [], N = []; const pt = ([z, rx, ry, cx = 0, cy = 0, p = 2.5], a) => { const e = 2 / p, c = cos(a), s = sin(a), nx = sign(c) * pow(abs(c), 2 - e) / rx, ny = sign(s) * pow(abs(s), 2 - e) / ry, l = hypot(nx, ny) || 1; return [cx + rx * sign(c) * pow(abs(c), e), cy + ry * sign(s) * pow(abs(s), e), z, nx / l, ny / l]; };
  for (let j = 0; j < J; j++) { P.push([]); for (let i = 0; i <= n; i++) P[j].push(pt(R[j], A + S * i)); }
  for (let j = 0; j < J - 1; j++) { N.push([]); for (let i = 0; i <= n; i++) { const a = P[j][i], b = P[j + 1][i], x = (a[3] + b[3]) / 2, y = (a[4] + b[4]) / 2, dz = b[2] - a[2], r = (b[0] - a[0]) * x + (b[1] - a[1]) * y, l = hypot(dz, r) || 1; N[j].push([x * dz / l, y * dz / l, -r / l]); } }
  const nv = (j, i, k) => { const a = N[j][i], b = N[k] && N[k][i]; if (!b || a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < .8) return a; return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
  for (let j = 0; j < J - 1; j++) for (let i = 0; i < n; i++) { const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i], na = nv(j, i, j - 1), nb = nv(j, i + 1, j - 1), nc = nv(j, i + 1, j + 1), nd = nv(j, i, j + 1); m.tri(a, b, c, col, na, nb, nc); m.tri(a, c, d, col, na, nc, nd); }
  if (caps) for (const [j, s] of [[0, -1], [J - 1, 1]]) { const o = [R[j][3] || 0, R[j][4] || 0, R[j][0]]; for (let i = 0; i < n; i++) m.tri(o, P[j][i], P[j][i + 1], col, [0, 0, s], [0, 0, s], [0, 0, s]); }
}
// Work along a bone: z runs from a to b, x points as near to `front` as it can
function bone(m, a, b, front, f) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, z = d.map((v) => v / l), k = front[0] * z[0] + front[1] * z[1] + front[2] * z[2]; let x = front.map((v, i) => v - z[i] * k); const q = hypot(...x) || 1; x = x.map((v) => v / q); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  m.push([...x, ...y, ...z, ...a]); f(l); m.pop();
}
const along = (l, R) => R.map(([t, r, r2 = r, cx = 0, p = 2.4]) => [t * l, r, r2, cx, 0, p]);
const suit = (m) => m.style(CLOTH, .12), armour = (m) => m.style(METAL, .3), rubber = (m) => m.style(CLOTH, .3), cross = (m, x, y, z, s, c, up) => { m.style(PLAIN, .3); if (up) { m.box(x, y, z, s * 3, s, .5, c, .08); m.box(x, y, z + .02, s, s * 3, .5, c, .08); } else { m.box(x, y, z, .6, s * 3, s, c, .08); m.box(x + .02, y, z, .6, s, s * 3, c, .08); } };

// ---- body parts
function torso(m, L, cls) {
  const T = L.trim, C = L.plate, H = cls === 'heavy', g = H ? 1.07 : 1; suit(m); loft(m, [[-17, 6.4, 9], [-9, 6, 8.4], [-2, 7, 10.6], [6, 7, 11.4], [10.5, 5, 7.4], [14, 3.5, 3.9]], L.cloth);
  armour(m); for (const s of [-1, 1]) { const a = s > 0 ? 5 : -84, b = s > 0 ? 84 : -5; loft(m, [[-6, 7.4, 10, .5], [-5, 8.6 * g, 11.3, .5], [0, 10 * g, 12.4, .4], [4.5, 9.6 * g, 12.4, .2], [8.6, 6.8, 10, 0], [9.2, 5.6, 8.8, 0]], C, a, b, 12, 0); loft(m, [[-6.3, 8.2, 10.8, .5], [-5.6, 9.1 * g, 11.8, .5], [-4.4, 9.3 * g, 11.9, .5]], shade(C, .62), a, b, 12, 0); } // chest
  for (const s of [-1, 1]) { loft(m, [[1.5, 10 * g, 12.45, .42], [1.6, 10.15 * g, 12.6, .42], [2.1, 10.15 * g, 12.6, .42], [2.2, 9.9 * g, 12.4, .4]], shade(C, .5), s > 0 ? 34 : -84, s > 0 ? 84 : -34, 10, 0); m.style(METAL, .4); for (let i = 0; i < 3; i++) { m.push(M4.rz(s * 42 * D)); m.box(10.6 * g, 0, -1 - i * 1.4, .7, 4.4, .6, 0x17191b, .1); m.pop(); } armour(m); }
  for (let i = 0; i < 3; i++) { const z = -8.6 - i * 2.7, r = 7.6 - i * .15; for (const s of [-1, 1]) loft(m, [[z - 1.1, r - .5, 9 - i * .2, .2], [z - .7, r + .2, 9.5 - i * .2, .2], [z + .8, r + .3, 9.6 - i * .2, .2], [z + 1.2, r - .3, 9 - i * .2, .2]], T, s > 0 ? 4 : -56, s > 0 ? 56 : -4, 8, 0); }
  loft(m, [[-9, 7, 9.4, -.4], [-7, 8.4, 11, -.4], [4, 9, 12.2, -.4], [8.6, 6.8, 10.4, -.2], [9.4, 5.4, 8.8, 0]], shade(C, .9), 97, 263, 16, 0); // back
  loft(m, [[8.2, 6.8, 9.2, 0], [10.6, 6.7, 8, .2], [H ? 15.4 : 13, H ? 7 : 5.9, H ? 7.4 : 6.2, .5], [H ? 15.2 : 12.8, H ? 6.2 : 5.1, H ? 6.6 : 5.4, .5]], shade(T, 1.25), -180, 180, 22, 0); // collar
  rubber(m); loft(m, [[-18.6, 7.4, 9.9, 0, 0, 3], [-15.6, 7.4, 9.9, 0, 0, 3]], 0x1d1c1a, -180, 180, 20, 0); m.style(METAL, .7).box(7.7, 0, -17, 1, 4, 2.6, 0x8c8f90, .4); for (const [a, w] of [[40, 3.6], [-40, 3.6], [78, 4], [-78, 4], [125, 3.6], [-125, 3.6]]) { m.push(M4.rz(a * D)); suit(m).box(9, 0, -17.4, 2.8, w, 4.6, shade(T, 1.1), .7); m.box(9.6, 0, -15.9, 2.4, w + .3, 1.6, shade(T, .8), .4); m.pop(); }
  m.style(PLAIN, .4).box(9.6 * g, 6.2, 4.4, 1.4, 4.4, 1.1, L.acc, .3); if (cls === 'medic') cross(m, 10, -5.6, 3.6, 1.5, L.acc); else if (cls === 'assault') { suit(m); for (let i = 0; i < 3; i++) m.box(9.9, -8 + i * 2.5, -2.6, 2.6, 2.1, 4.6, shade(T, 1.15), .4); }
  if (H) { armour(m).box(9.6, 0, 1.2, 3.2, 11, 9, shade(C, 1.1), 1.4); m.style(METAL, .5).box(11.3, 0, 1.2, .6, 6.5, 1, L.acc, .1); m.box(11.3, 0, -1, .6, 6.5, 1, 0x1b1d20, .1); }
  // what they carry on their back
  armour(m); if (cls === 'medic') { m.box(-12, 0, -1, 7.6, 16, 17, L.pack, 2); m.box(-12, 0, -1, 8, 3, 17.3, shade(L.pack, .7), .4); cross(m, -12, 0, 7.8, 2, L.acc, 1); for (const s of [-1, 1]) { m.style(METAL, .6).cyl([-11.4, s * 9.6, -7], [-11.4, s * 9.6, 5], 2.2, 2.2, 0x3b8f86, 12); m.cyl([-11.4, s * 9.6, 5], [-11.4, s * 9.6, 6.6], 1.3, 1, 0xa9adae, 10); } }
  else if (H) { m.box(-12, 0, 0, 7.6, 14, 16, L.pack, 2); for (const s of [-1, 1]) { m.style(METAL, .5).cyl([-12.6, s * 7.4, -8], [-12.6, s * 7.4, 8], 4.2, 4.2, shade(L.plate, .85), 16); m.cyl([-12.6, s * 7.4, 8], [-12.6, s * 7.4, 9.2], 3, 2.6, 0x202327, 14); m.style(PLAIN, .4).cyl([-12.6, s * 7.4, 9.1], [-12.6, s * 7.4, 9.5], 1.5, 1.5, L.acc, 12); } m.style(METAL, .5); for (let i = 0; i < 3; i++) m.box(-11 + i * 2.1 - 2, 0, 8.2, 1.1, 5, .8, 0x15171a, .1); }
  else { suit(m).box(-11.6, 0, -2, 7, 14, 15, L.pack, 2.2); m.box(-15.4, 0, -3, 2.6, 9, 9, shade(L.pack, .82), 1); m.cyl([-11, -8.4, 7.4], [-11, 8.4, 7.4], 2.6, 2.6, shade(L.pack, 1.25), 12); for (const s of [-1, 1]) m.cyl([-11, s * 5, 7.4], [-11, s * 6.1, 7.4], 2.8, 2.8, 0x22241f, 12); armour(m).box(-11.4, 8.8, 0, 4.4, 3.4, 8.6, T, .7); m.style(METAL, .5).cyl([-11.4, 8.8, 4], [-13.4, 9.6, 17], .4, .22, 0x111111, 6); }
}
function pauldron(m, L, s, cls) {
  const k = (L.sp || 1) * (cls === 'heavy' ? 1 : .88); m.push(M4.rx(-s * .22), M4.s(k)); armour(m); loft(m, [[-9.4, 4.4, 3.9, 0, s * 1.6, 3], [-8.6, 5.2, 4.6, 0, s * 1.5, 3], [-4, 5.8, 5, 0, s * .9, 3]], L.trim, -180, 180, 20, 0);
  loft(m, [[-5.6, 6, 5.2, 0, s * .6, 3], [-4.8, 6.9, 6, 0, s * .6, 3], [-1, 7.2, 6.3, 0, s * .3, 3], [3, 6.3, 5.5, 0, 0, 2.9], [5.4, 4.3, 3.7, 0, -s * .4, 2.8], [5.9, 3.7, 3.1, 0, -s * .4, 2.8]], L.plate, -180, 180, 24); loft(m, [[-5.9, 6.7, 5.8, 0, s * .6, 3], [-5.5, 7.2, 6.3, 0, s * .6, 3], [-4.6, 7.25, 6.35, 0, s * .6, 3], [-4.3, 6.9, 6, 0, s * .6, 3]], shade(L.plate, .6), -180, 180, 24, 0);
  armour(m); loft(m, [[-2.2, 7.3, 6.4, 0, s * .4, 3], [-1.8, 7.7, 6.8, 0, s * .4, 3], [.4, 7.6, 6.7, 0, s * .3, 3], [.9, 7, 6.2, 0, s * .2, 3]], shade(L.plate, 1.16), s > 0 ? 25 : -155, s > 0 ? 155 : -25, 14, 0);
  m.style(PLAIN, .35); if (cls === 'medic' && s < 0) cross(m, 0, -s * .4, 6, 1.35, L.acc, 1); else m.box(0, -s * .4, 5.95, 1.5, 5.6, .5, s > 0 ? L.acc : shade(L.plate, .55), .1); m.pop().pop();
}
function glove(m, L, ha, dir, up) {
  bone(m, ha, [ha[0] + dir[0], ha[1] + dir[1], ha[2] + dir[2]], up, () => { rubber(m).box(0, 0, 1, 2.9, 4.6, 4.8, 0x24262a, .8); armour(m).box(1.5, 0, .6, .9, 3.8, 3.4, L.trim, .35); rubber(m); for (let i = 0; i < 4; i++) { const y = -1.7 + i * 1.13; m.cap([.7, y, 3], [.2, y, 5], .68, .62, 0x2b2d31, 6); m.cap([.2, y, 5], [-1.7, y, 5.2], .62, .5, 0x222428, 6); } m.cap([-.8, 2.2, .6], [-1.9, 2.3, 3.4], .8, .62, 0x2b2d31, 6); });
}
function limb(m, L, sh, el, ha, k, out) {
  bone(m, sh, el, out, (l) => { suit(m); loft(m, along(l, [[0, 3.5 * k], [.5, 3.6 * k], [1, 2.9 * k]]), L.cloth, -180, 180, 14, 0); armour(m); loft(m, along(l, [[.3, 3.9 * k, 3.7 * k, .2], [.36, 4.4 * k, 4.1 * k, .2], [.78, 4 * k, 3.8 * k, .2], [.84, 3.5 * k, 3.4 * k, .2]]), shade(L.plate, .92), -70, 70, 10, 0); });
  rubber(m).ell(...el, 3 * k, 3 * k, 3 * k, shade(L.cloth, .8), 12); bone(m, el, ha, out, (l) => {
    armour(m); loft(m, [[-2.6 * k, 1.4 * k, 1.6 * k, 1.6 * k], [-1.8 * k, 2.6 * k, 2.8 * k, 1.5 * k], [1.4 * k, 2.8 * k, 3 * k, 1.5 * k], [2.2 * k, 2 * k, 2.2 * k, 1.4 * k]], L.trim, -100, 100, 12, 0);
    suit(m); loft(m, along(l, [[0, 2.8 * k], [.9, 2.3 * k]]), L.cloth, -180, 180, 12, 0); armour(m); loft(m, along(l, [[.14, 3 * k, 3 * k, .1, 2.8], [.2, 3.9 * k, 3.8 * k, .2, 2.8], [.42, 4 * k, 3.8 * k, .2, 2.8], [.76, 3 * k, 3 * k, .1, 2.8], [.8, 2.6 * k, 2.6 * k, 0, 2.8]]), L.plate, -180, 180, 16, 0); loft(m, along(l, [[.74, 3 * k], [.77, 3.4 * k], [.86, 3.3 * k], [.88, 2.6 * k]]), L.trim, -180, 180, 14, 0); m.box(4 * k, 0, l * .44, .9, 1.5 * k, l * .3, shade(L.plate, .66), .2);
  }); const d = [ha[0] - el[0], ha[1] - el[1], ha[2] - el[2]], q = hypot(...d) || 1; glove(m, L, [ha[0] - d[0] / q * 1.6, ha[1] - d[1] / q * 1.6, ha[2] - d[2] / q * 1.6], d.map((v) => v / q), out);
}
function legOf(m, L, hip, kn, an, k, s, yaw = 0) {
  const F = [cos(yaw), sin(yaw), .15]; bone(m, hip, kn, F, (l) => { suit(m); loft(m, along(l, [[0, 5.4 * k, 5.2 * k], [.4, 5.3 * k, 5 * k], [1, 3.8 * k, 3.7 * k]]), L.cloth, -180, 180, 16, 0); armour(m); loft(m, along(l, [[.14, 5.2 * k, 5 * k, .4], [.2, 6 * k, 5.7 * k, .4], [.5, 5.9 * k, 5.6 * k, .4], [.8, 4.8 * k, 4.7 * k, .4], [.85, 4.2 * k, 4.2 * k, .3]]), L.legs, s > 0 ? -88 : -42, s > 0 ? 42 : 88, 14, 0); /* the bone points down, so left and right swap */ m.box(1, -s * 5.6 * k, l * .42, 5.4 * k, 2.6 * k, 7 * k, shade(L.trim, 1.1), .7); });
  rubber(m).ell(...kn, 3.9 * k, 3.8 * k, 3.9 * k, shade(L.cloth, .8), 12); bone(m, kn, an, F, (l) => {
    armour(m); loft(m, [[-4.6 * k, 1.6 * k, 2.2 * k, 2.4 * k, 0, 3], [-3.4 * k, 3 * k, 3.7 * k, 2.2 * k, 0, 3], [1.6 * k, 3.4 * k, 4 * k, 2.1 * k, 0, 3], [3.6 * k, 2 * k, 2.8 * k, 1.9 * k, 0, 3]], shade(L.legs, 1.15), -110, 110, 14, 0); m.box(5.4 * k, 0, -.8 * k, .8, 3.6 * k, 1.2 * k, L.trim, .2);
    suit(m); loft(m, along(l, [[0, 3.7 * k], [.35, 4.3 * k, 4.1 * k, -.5], [1, 3 * k]]), L.cloth, -180, 180, 14, 0); armour(m); loft(m, along(l, [[.2, 4 * k, 3.9 * k, .5, 2.7], [.25, 4.9 * k, 4.6 * k, .5, 2.7], [.5, 4.8 * k, 4.5 * k, .4, 2.7], [.9, 3.9 * k, 3.8 * k, .2, 2.7], [.94, 3.4 * k, 3.4 * k, .2, 2.7]]), L.legs, -100, 100, 16, 0); m.box(5.1 * k, 0, l * .55, 1, 1.4 * k, l * .5, shade(L.legs, .68), .25);
  });
  m.push(M4.t(an[0], an[1], an[2]), M4.rz(yaw), M4.s(k)); rubber(m); loft(m, [[-6.6, 7.2, 4, 2.4, 0, 3], [-5.2, 7.3, 4.1, 2.4, 0, 3]], 0x131312, -180, 180, 18); loft(m, [[-5.2, 6.9, 3.8, 2.3, 0, 2.8], [-3, 6.5, 3.7, 2, 0, 2.7], [-.6, 4.4, 3.6, 0, 0, 2.6], [3.4, 3.9, 3.8, -.2, 0, 2.5]], 0x27262a, -180, 180, 18); armour(m); loft(m, [[-5, 7.3, 4.1, 2.4, 0, 2.8], [-3.2, 7, 4, 2.3, 0, 2.8], [-1.8, 5.4, 3.6, 2, 0, 2.7]], L.trim, -62, 62, 12, 0); m.pop().pop().pop();
}
function helmet(m, L, cls) {
  const C = shade(L.helm, cls === 'medic' ? 1 : .8), T = L.trim, H = cls === 'heavy'; suit(m); loft(m, [[-9, 3.6, 3.8, -.8], [-4, 4.4, 4.6, -.4]], L.cloth, -180, 180, 14, 0); rubber(m); loft(m, [[-6, 4.8, 4.4, 0], [-3, 6.4, 5.6, 0], [2.6, 6.8, 5.8, 0]], 0x17191b, -180, 180, 18);
  armour(m); loft(m, [[-4.6, 5.6, 5.6, -.6], [-3.6, 6.6, 6.3, -.6]], T, 62, 298, 18, 0); loft(m, [[-4, 6.4, 6.1, -.5], [-1, 7.1, 6.5, -.4], [2.6, 7.2, 6.5, -.4]], C, 60, 300, 20, 0); loft(m, [[2.4, 7.2, 6.5, -.4], [4.6, 6.5, 5.8, -.6], [6.4, 4.9, 4.3, -.8], [7.3, 2.9, 2.5, -1]], C, -180, 180, 26);
  m.style(METAL, .95); loft(m, [[-1.9, 6.7, 6, .5, 0, 2.3], [-1.4, 7.8, 6.5, .7, 0, 2.3], [1, 8.4, 6.8, .8, 0, 2.3], [2.9, 7.6, 6.3, .6, 0, 2.3]], L.visor, -66, 66, 18, 0); // visor
  armour(m); loft(m, [[2.2, 7.4, 6.6, .5], [2.9, 7.6, 6.7, .3], [3.8, 7.3, 6.6, .2], [4.9, 6.4, 6, .1]], shade(C, 1.12), -74, 74, 18, 0); // brow
  loft(m, [[-6.8, 4.8, 4.2, .9], [-6, 6.2, 5.3, .9], [-3, 7.2, 6.2, .7], [-1.7, 7.1, 6.3, .5]], H ? C : T, -72, 72, 18, 0); // jaw
  m.style(METAL, .4); if (H) { m.box(7.6, 0, -4, 1.2, 5.4, .8, 0x111214, .1); m.box(7.4, 0, -5.4, 1.2, 4.6, .8, 0x111214, .1); } else for (const s of [-1, 1]) { m.cyl([6, s * 2.6, -4.4], [8.6, s * 3.5, -4.9], 1.7, 1.6, 0x212427, 12); m.cyl([8.5, s * 3.45, -4.9], [8.9, s * 3.6, -5], 1.1, 1.1, 0x4a4f52, 10); }
  for (const s of [-1, 1]) { m.style(METAL, .4).cyl([-.4, s * 5.6, -.6], [-.4, s * 7.3, -.6], 2.7, 2.4, T, 14); m.cyl([-.4, s * 7.2, -.6], [-.4, s * 7.6, -.6], 1.4, 1.4, L.acc, 10); }
  armour(m); if (H) { for (const s of [-1, 1]) m.box(-.6, s * 2.8, 6.7, 9.6, 1.5, 1.6, shade(C, .7), .4); m.style(PLAIN, .3).box(-.8, 0, 7.35, 5, 2.2, .5, L.acc, .1); }
  else if (cls === 'medic') { m.box(-6.4, 0, 3, 1.6, 4, 3.4, T, .4); cross(m, -1, 0, 7.4, 1.75, L.acc, 1); }
  else { m.box(-.8, 0, 7, 9.6, 2, 1.3, shade(C, .66), .4); m.style(PLAIN, .3).box(-4.6, 0, 7.4, 2.2, 2.4, 1.2, L.acc, .2); m.style(METAL, .5).box(5.4, 0, 5.4, 2.4, 3.2, 1.8, 0x1d2022, .4); m.box(.6, 6.7, 3.4, 5, 1.4, 1.6, 0x1d2022, .3); m.style(PLAIN, .8).box(3.2, 6.7, 3.4, .6, 1, 1.1, 0xe8e2c8, .1); }
}

// ---- seen from above, in a mission
export function heroLegs(cls, t, idle) {
  const m = new Mesh(), L = CLASSLOOK[cls], W = L.w, w = t * PI * 2, len = idle ? 1.5 : 10.5; for (const s of [-1, 1]) { const ph = w + (s < 0 ? PI : 0), q = sin(ph), up = Math.max(0, cos(ph)) * (idle ? 0 : 4), y = s * 5.6 * W; legOf(m, L, [-2, y, 18], [-2 + q * len * .55 + 3.4, y + s * .8, 11 + up], [-2 + q * len - 1, y + s, 5 + up], .8 * W, s, s * .12); }
  suit(m); loft(m, [[13, 5, 8 * W, -2], [19, 6, 8.6 * W, -2]], L.cloth); return m;
}
// mode: aim | reload | throw | down
export function heroTorso(cls, gun, acc, mode = 'aim', t = 0) {
  const m = new Mesh(), L = CLASSLOOK[cls], W = L.w, G = gun && GUN3D[gun], h = G ? G.hold : 'rifle', k = .84;
  if (mode === 'down') { // flat on their back
    m.push(M4.t(6, 0, 0), M4.s(.84));
    for (const s of [-1, 1]) { legOf(m, L, [-13, s * 5 * W, 6], [-26, s * (8 + (s > 0 ? 3 : 0)), s > 0 ? 9 : 6], [-37, s * (s > 0 ? 7 : 10), 5], .8 * W, s, 0); } m.push(M4.t(0, 0, 8), M4.rz(PI), M4.ry(-PI / 2), M4.s(k * W)); torso(m, L, cls); m.pop().pop().pop().pop(); for (const s of [-1, 1]) { m.push(M4.t(6, s * 12.4 * W, 7), M4.s(k * W)); pauldron(m, L, s, cls); m.pop().pop(); }
    limb(m, L, [6, 12.4 * W, 6], [11, 21 * W, 4], [20, 19, 3], .86 * W, [0, 0, 1]); limb(m, L, [6, -12.4 * W, 6], [-2, -20 * W, 4], [-10, -22, 3], .86 * W, [0, 0, 1]); m.push(M4.t(19, 1, 8), M4.rz(PI + .3), M4.ry(-PI / 2), M4.s(.92)); helmet(m, L, cls); m.pop().pop().pop().pop(); m.pop().pop(); return m;
  }
  const z = 29; m.push(M4.t(-.6, 0, z - 4), M4.rz(h === 'pistol' ? .05 : .16), M4.s(k * W)); torso(m, L, cls); for (const s of [-1, 1]) { m.push(M4.t(-.2, s * 14, 7.6)); pauldron(m, L, s, cls); m.pop(); } m.pop().pop().pop();
  const gx = h === 'pistol' ? 19 : h === 'smg' ? 13 : 12, gy = h === 'pistol' ? 1.5 : 5.5, gz = h === 'heavy' ? 24 : 27; let R = [gx, gy, gz - 1.5], Lh = G && G.left ? [gx + G.left[0] * .78, gy + G.left[1] * .5 - .4, gz - 1] : [gx - 1.5, gy - 3, gz - 1], ga = 0, dx = 0;
  if (mode === 'reload') { const q0 = sin(t * PI); ga = -.35 * q0; dx = -1.5 * q0; const mg = [gx + 5, gy - 2 - q0 * 2, gz - 3], bl = [3, -13, 20], q = t < .5 ? t * 2 : 2 - t * 2; Lh = [0, 1, 2].map((i) => mg[i] + (bl[i] - mg[i]) * q); }
  if (mode === 'throw') { Lh = [-9 + t * 34, -17 + t * 5, 34]; ga = .5; }
  if (G) { m.push(M4.t(gx + dx, gy, gz), M4.rz(ga), M4.s(h === 'pistol' ? .82 : .86)); G.f(m, acc); m.pop().pop().pop(); }
  limb(m, L, [1, 12.4 * W, z], [6 * W, 17 * W, z - 4], [R[0] - 1, R[1] + 1.6, R[2]], .86 * W, [0, .5, 1]); limb(m, L, [2, -12.4 * W, z], h === 'pistol' ? [9, -13 * W, z - 4] : [11 * W, -13.6 * W, z - 4], [Lh[0], Lh[1] - 1.6, Lh[2]], .86 * W, [0, -.5, 1]);
  m.push(M4.t(3, 0, z + 11), M4.ry(.08), M4.s(.94)); helmet(m, L, cls); m.pop().pop().pop(); return m;
}
// ---- standing, seen from the front, for the menus. Faces +y (towards the viewer).
export function heroStand(cls, gun, acc) {
  const m = new Mesh(), L = CLASSLOOK[cls], W = L.w; m.push(M4.rz(PI / 2 - .38));
  legOf(m, L, [0, 5.4 * W, 46], [4.5, 8.4 * W, 27], [1, 9.6 * W, 6.6], W, 1, .3); legOf(m, L, [0, -5.4 * W, 46], [1.5, -7.4 * W, 27], [-3, -8.4 * W, 6.6], W, -1, -.2); suit(m); loft(m, [[42.4, 5, 7.4 * W], [44.5, 6.6 * W, 9.4 * W], [48, 6.4 * W, 9 * W]], L.cloth); armour(m); for (const s of [-1, 1]) { m.push(M4.t(1, s * 9.6 * W, 41.5), M4.rx(s * .16)); m.box(0, 0, 0, 8, 1.8, 8.4, L.plate, .7); m.box(0, s * .9, -2.6, 6, .7, 1, shade(L.plate, .55), .1); m.pop().pop(); }
  m.push(M4.t(0, 0, 63), M4.s(W, W, 1)); torso(m, L, cls); m.pop().pop(); for (const s of [-1, 1]) { m.push(M4.t(0, s * 14.4 * W, 70.5), M4.s(W)); pauldron(m, L, s, cls); m.pop().pop(); }
  const gx = 14.5 * W, gz = 53; limb(m, L, [0, -14 * W, 69], [2, -18.5 * W, 55], [gx, -6.4, gz - 1], W, [.2, -1, .1]); limb(m, L, [0, 14 * W, 69], [5, 19 * W, 56], [gx + 2, 10, gz + .5], W, [.2, 1, .1]);
  if (gun) { m.push(M4.t(gx + 2, -7, gz + 2), M4.rz(1.35), M4.ry(.12), M4.s(.98)); GUN3D[gun].f(m, acc); m.pop().pop().pop().pop(); }
  m.push(M4.t(.8, 0, 84.5), M4.rz(.2), M4.s(.98)); helmet(m, L, cls); m.pop().pop().pop(); return m.pop();
}
