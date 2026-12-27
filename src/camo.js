// Gun camos: earned by using a gun, and only for the look of it. The pattern is worked out point by point over the finished model, so it fits every gun.
import { PLAIN, METAL } from './mesh.js';
import { GUN3D } from './guns3d.js';
import './premium.js';
// [name, kills needed, colours, kind of pattern, size of the patches]
export const CAMO = {
  wood: ['Woodland', 500, [0x2f3a1e, 0x4a3a22, 0x59653a, 0x15170f], 'blot', 5.2], sand: ['Dune', 1250, [0xa08254, 0x7a5c36, 0xbfa678], 'blot', 6], snow: ['Whiteout', 2500, [0xc2c9cc, 0x8b969c, 0xd9dedf, 0x5b666d], 'blot', 5.4],
  digi: ['Static', 4500, [0x4d5358, 0x7b8286, 0x24282b, 0x9aa09f], 'cube', 1.7], tide: ['Undertow', 7500, [0x12333f, 0x1f5a63, 0x0a1a24, 0x3f8a8a], 'band', 5], tiger: ['Tiger', 12000, [0xb0611a, 0x17120e, 0xb0611a, 0x17120e], 'band', 3.4],
  rust: ['Bloodrust', 18000, [0x5e1712, 0x2a1210, 0x8a3318, 0x140c0b], 'blot', 3.6], gold: ['Gilded', 25000, [0xc8942c, 0xe0b650, 0x9c6d1c], 'blot', 7],
};
export const camoOf = (it) => it.cm && it.v !== 4 && CAMO[it.cm] ? it.cm : '';
// Smooth noise in space, 0..1
const hs = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, z) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), L = (p, q, t) => p + (q - p) * t, e = (j, k) => L(hs(a, j, k), hs(a + 1, j, k), u); return L(L(e(b, c), e(b + 1, c), v), L(e(b, c + 1), e(b + 1, c + 1), v), w); };
const shadeAt = ([, , C, kind, s], x, y, z) => { let t; if (kind === 'cube') t = hs(Math.floor(x / s), Math.floor(y / s), Math.floor(z / s)); else if (kind === 'band') t = (x / s * .8 + z / s * .45 + noise(x / s + 9, y / s, z / s) * 2.2) % 1; else t = noise(x / s + 40, y / s + 7, z / s + 3) * .62 + noise(x / s * 2.3, y / s * 2.3 + 50, z / s * 2.3) * .38; if (t < 0) t += 1; if (kind === 'blot') t = Math.min(.999, Math.max(0, (t - .22) / .56)); return C[t * C.length | 0]; };
const dim = (c, k) => Math.min(255, (c >> 16) * k) << 16 | Math.min(255, (c >> 8 & 255) * k) << 8 | Math.min(255, (c & 255) * k);
const SECOND = { '': 0, R_: 0xa81c17, B_: 0x0d0e10, L_: 0xc18f2f }; // the second colour still shows which version it is
function paint(G, ver, Q, m, a) {
  const n = m.n; G.f(m, a); const V = m.v, out = [], A = {}, big = Q[3] === 'cube' ? 1.7 : 2.1; let cut = big; const lit = (i) => V[i + 8] === PLAIN && V[i + 7] === 0, area = (i) => { const p = (q, w) => V[i + q * 9 + w] - V[i + w], x = p(1, 0), y = p(1, 1), z = p(1, 2), s = p(2, 0), t = p(2, 1), u = p(2, 2); return Math.hypot(y * u - z * t, z * s - x * u, x * t - y * s); };
  for (let i = n; i < V.length; i += 27) if (!lit(i) && V[i + 6] !== a) A[V[i + 6]] = (A[V[i + 6]] || 0) + area(i); const all = Object.values(A).reduce((p, q) => p + q, 0), S = Object.entries(A).sort((p, q) => q[1] - p[1]).filter((q) => q[1] > all * .035).map((q) => +q[0]), c1 = SECOND[ver] ? S[1] : -1, on = new Set(S.filter((c) => c !== c1)); // every big part gets the pattern, small parts stay bare metal
  cut = Math.max(big, Math.sqrt(all / 2600)); // bigger patches on a very big gun, so it does not get slow to draw
  const tri = (P, f, g, k, d) => { // cut big faces up until the patches fit
    let e = 0, L = 0; for (let j = 0; j < 3; j++) { const p = P[j], q = P[(j + 1) % 3], l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (l > L) { L = l; e = j; } }
    if (L > cut && d < 12) { const p = P[e], q = P[(e + 1) % 3], r = P[(e + 2) % 3], h = p.map((v, i) => (v + q[i]) / 2); tri([p, h, r], f, g, k, d + 1); tri([h, q, r], f, g, k, d + 1); return; }
    const c = dim(shadeAt(Q, (P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3, (P[0][2] + P[1][2] + P[2][2]) / 3), k); for (const p of P) out.push(...p, c, f, g);
  };
  const gold = Q[0] === 'Gilded';
  for (let i = n; i < V.length; i += 27) { const c = V[i + 6]; if (c === a || lit(i) || !on.has(c)) { const l = ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255; for (let j = i; j < i + 27; j += 9) { for (let q = 0; q < 9; q++) out.push(V[j + q]); const o = out.length; if (c === a || lit(i)) continue; if (c === c1) { out[o - 3] = SECOND[ver]; out[o - 2] = Math.max(out[o - 2], .6); if (ver !== 'R_') out[o - 1] = METAL; } else out[o - 3] = dim(0x8e9094, .12 + l * .5); } continue; }
    const P = [0, 9, 18].map((o) => Array.from(V.subarray(i + o, i + o + 6))); const l = ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) / 255; tri(P, gold ? .8 : Math.min(V[i + 7], .3), gold ? METAL : V[i + 8], .72 + Math.min(.4, l * 1.1), 0); }
  m.n = n; m.room(out.length).set(out, n); m.n = n + out.length;
}
export const camoKey = (k, g, v = '') => `C${k}~${v}${g}`;
for (const g of Object.keys(GUN3D)) if (g[1] !== '_') for (const v in SECOND) { if (!GUN3D[v + g]) continue; for (const k in CAMO) GUN3D[camoKey(k, g, v)] = { ...GUN3D[g], f: (m, a) => paint(GUN3D[g], v, CAMO[k], m, a) }; }
