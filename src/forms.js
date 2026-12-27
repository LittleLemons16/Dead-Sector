// Shapes for everything that stands around on the maps: curved bodies, turned parts, cushions, cloth and broken stone.
import { M4, shade, hash } from './mesh.js';
const { sin, cos, PI, abs, pow, max, min } = Math, TAU = PI * 2;
export const L_WALL = 4, L_TOP = 5, L_MET = 6, L_WOOD = 7, L_WALL2 = 8, L_FLAT = 64;
export const met = (m, g = .5) => m.style(L_MET, g), wood = (m, g = .15) => m.style(L_WOOD, g), flat = (m, g = .1) => m.style(L_FLAT, g), wall = (m, g = .1) => m.style(L_WALL, g), cast = (m, g = .1) => m.style(L_WALL2, g);
export const both = (f) => { f(-1); f(1); };
const bend = (v, e) => (v < 0 ? -1 : 1) * pow(abs(v), e), mix = (S, x) => { let i = 0; while (i < S.length - 2 && x > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], k = max(0, min(1, (x - a[0]) / ((b[0] - a[0]) || 1))); return a.map((v, j) => v + (b[j] - v) * k); };

// A curved body along x from cross-sections [x, half width, bottom, top]. Gives back how high its skin is at x, y
export function hull(m, S, c, o = {}) {
  const p = o.p || 5, e = 2 / p, n = o.n || 20, one = typeof c === 'number', P = [], C = [];
  for (const [x, w, a, b] of S) { const q = (a + b) / 2, h = (b - a) / 2, r = [], k = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, y = bend(cos(t), e) * w, z = q + bend(sin(t), e) * h; r.push([x, y, z]); if (!one) k.push(c(x, y, z)); } P.push(r); C.push(k); }
  for (const [k, f] of [[0, 'unshift'], [S.length - 1, 'push']]) { const [x, , a, b] = S[k], q = (a + b) / 2; P[f](Array(n).fill([x, 0, q])); C[f](Array(n).fill(one ? c : c(x, 0, q))); }
  m.skin(P, one ? c : C); return (x, y = 0) => { const [, w, a, b] = mix(S, x); return (a + b) / 2 + (b - a) / 2 * pow(max(0, 1 - pow(min(1, abs(y) / w), p)), 1 / p); };
}
// The same, standing up: rings [z, back, front, half width], closed on top
export function dome(m, Z, c, o = {}) {
  const e = 2 / (o.p || 5), n = o.n || 20, one = typeof c === 'number', P = Z.map(([z, a, b, w]) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU; return [(a + b) / 2 + bend(cos(t), e) * (b - a) / 2, bend(sin(t), e) * w, z]; }));
  if (o.cap !== 0) { const [z, a, b] = Z[Z.length - 1]; P.push(Array(n).fill([(a + b) / 2, 0, z + (o.cap || .4)])); } return m.skin(P, one ? c : P.map((r) => r.map((q) => c(...q))));
}
// Turned on a lathe around z: rings [z, radius, colour of the band above it]. Edges stay crisp
export function turn(m, R, c, n = 16) {
  let col = c; for (let j = 0; j < R.length - 1; j++) { const [a, r, k] = R[j], [b, s] = R[j + 1]; if (k !== undefined) col = k; const nr = b - a, nz = r - s; if (!nr && !nz) continue; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = (i + 1) / n * TAU, C = cos(t), S = sin(t), D = cos(u), E = sin(u), N = [nr * C, nr * S, nz], M = [nr * D, nr * E, nz], A = [C * r, S * r, a], B = [D * r, E * r, a], F = [D * s, E * s, b], G = [C * s, S * s, b]; if (r) m.tri(A, B, F, col, N, M, M); if (s) m.tri(A, F, G, col, N, M, N); } } return m;
}
// Thin round line through points: seams, cables, rails
export const tube = (m, P, r, c, seg = 5, end = 0) => m.sweep(P.map((p) => [p[0], p[1], p[2], p[3] || r]), c, { seg, sub: 1, cap0: end, cap1: end });
// Flat patch facing up: labels, stains, paint
export function tile(m, x, y, z, w, h, c, a = 0) { const C = cos(a), S = sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C, z]; return m.quad(P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), c, [0, 0, 1]); }
// A soft surface: f(u, v) gives the place, c a colour or c(u, v)
export function cloth(m, nx, ny, f, c, dn = 0) {
  const P = [], N = [], at = (i, j) => P[max(0, min(ny, j)) * (nx + 1) + max(0, min(nx, i))]; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(f(i / nx, j / ny));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = at(i - 1, j), b = at(i + 1, j), d = at(i, j - 1), e = at(i, j + 1), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], s = (q[2] < 0) !== !!dn ? -1 : 1; N.push([q[0] * s, q[1] * s, q[2] * s]); }
  const K = (i, j) => typeof c === 'number' ? c : c(i / nx, j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1, k = K(i + .5, j + .5); m.tri(P[a], P[b], P[e], k, N[a], N[b], N[e]); m.tri(P[a], P[e], P[d], k, N[a], N[e], N[d]); } return m;
}
// Broken stone: a rough lump with flat faces
export function stone(m, x, y, z, a, b, c, col, s = 1, n = 8) {
  const st = max(4, Math.round(n * .6)), P = []; for (let j = 0; j <= st; j++) { const r = [], v = j / st * PI; for (let i = 0; i < n; i++) { const u = (i + (j & 1) * .5) / n * TAU, k = j % st ? .8 + hash(s * 17 + j * 31 + i) * .36 : 1; r.push([x + cos(u) * sin(v) * a * k, y + sin(u) * sin(v) * b * k, z + cos(v) * c * (j % st ? k : .94)]); } P.push(r); }
  for (let j = 0; j < st; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, q = shade(col, .82 + hash(s * 7 + j * 13 + i * 3) * .34); if (j) m.tri(P[j][i], P[j + 1][i], P[j][k], q); if (j < st - 1) m.tri(P[j][k], P[j + 1][i], P[j + 1][k], q); } return m;
}
// A filled sack, tied at both ends
export function sack(m, x, y, z, l, w, h, c, a = 0) { m.push(M4.t(x, y, z), M4.rz(a)); hull(m, [[-l, w * .4, -h * .5, h * .35], [-l * .84, w * .92, -h, h * .82], [-l * .2, w, -h, h], [l * .5, w * .96, -h, h * .95], [l * .86, w * .9, -h, h * .78], [l, w * .4, -h * .5, h * .35]], c, { p: 2.8, n: 8 }); return m.pop().pop(); }
// One board, never quite straight and never the same shade
export function plank(m, x, y, z, l, w, h, c, s = 1, a = 0) { m.push(M4.t(x, y, z), M4.rz(a + (hash(s * 3.7) - .5) * .035)); m.box(0, 0, 0, l * (.97 + hash(s) * .04), w, h, shade(c, .78 + hash(s * 1.9) * .36), .3); return m.pop().pop(); }
// A wheel at x, y standing on the ground, s = which side it faces
export function wheel(m, x, y, s, r, w, rim = 0x7d8286, n = 14) { m.push(M4.t(x, y, r), M4.rx(-s * PI / 2)); flat(m, .12); turn(m, [[-w, r * .7], [-w, r - 1], [-w + 1, r], [-1, r], [0, r - 1.3], [-.2, r * .62]], 0x151617, n); flat(m, .6); turn(m, [[-.2, r * .62], [-1.3, r * .5, shade(rim, .5)], [-.6, r * .22, rim], [-.4, 0]], shade(rim, 1.15), n); return m.pop().pop(); }
// Paint that has been outside for a while: dust low down, faded patches on top; burnt = scorched and rusty
export const coat = (c, s = 1, burnt = 0) => (x, y, z) => { const g = hash(Math.round(x * .3) * 7.1 + Math.round(y * .36) * 3.3 + s), h = hash(Math.round(x * .5) * 1.7 + Math.round(y * .5) * 9.3 + s * 3), w = burnt ? [0x2b2623, h > .55 ? 0x74402a : 0x4c4946, g * .8] : [c, 0x5d5140, max(0, min(.62, (12 - z) * .075)) + (g > .88 ? .16 : 0)], f = (q) => Math.round((w[0] >> q & 255) + ((w[1] >> q & 255) - (w[0] >> q & 255)) * w[2]); return shade(f(16) << 16 | f(8) << 8 | f(0), .93 + g * .12); };
