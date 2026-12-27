// Builds triangle meshes out of simple solids. Guns, zombies, cars and walls are all made with this.
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
const mul = (a, b) => { const o = new Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0); return o; };
export const M4 = {
  t: (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z],
  rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; },
  ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]; },
  rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; },
  s: (x, y = x, z = x) => [x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0],
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const CLOTH = 1, CAMO = 1.25, HAIR = 1.4, WOOD = 1.7, SKIN = 2, METAL = 3, BARE = 3.3, PLAIN = 5; // METAL is painted or coated, BARE is polished steel

const balls = {}, ball = (seg, st) => balls[seg] || (balls[seg] = Float64Array.from(Array.from({ length: (st + 1) * (seg + 1) }, (_, k) => { const u = k % (seg + 1) / seg * Math.PI * 2, v = (k / (seg + 1) | 0) / st * Math.PI, s = Math.sin(v); return [Math.cos(u) * s, Math.sin(u) * s, Math.cos(v)]; }).flat()));

const spare = []; // big lists handed back after drawing, so the next model need not ask for memory again
export const detail = { k: 1 }; // 1 for pictures; less for the small figures seen from above
const few = (n, lo) => detail.k === 1 ? n : Math.max(Math.min(n, lo), Math.round(n * detail.k));
export class Mesh {
  constructor() { this.b = spare.pop() || new Float32Array(9216); this.n = 0; this.st = [I]; this.mat = CLOTH; this.gloss = .1; }
  // All corners in one growing list, nine numbers each: place, facing, colour, gloss, material. v is a window on it, so ask again after adding
  get v() { return this.b ? this.b.subarray(0, this.n) : null; }
  set v(a) { this.b = !a || a instanceof Float32Array ? a : Float32Array.from(a); this.n = a ? a.length : 0; }
  room(k) { const q = this.n + k; if (q > this.b.length) { const b = new Float32Array(Math.max(q, this.b.length * 2)); b.set(this.b.subarray(0, this.n)); this.b = b; } return this.b; }
  free() { if (this.b && this.b.length > 9e4 && spare.length < 2) spare.push(this.b); this.b = null; this.n = 0; } // drawn, not needed again
  fit() { if (this.b.length > this.n * 1.3) { const b = this.b; this.b = b.slice(0, this.n); if (b.length > 9e4 && spare.length < 2) spare.push(b); } return this; } // kept for later: hold no more than needed
  get m() { return this.st[this.st.length - 1]; }
  push(...ms) { for (const k of ms) this.st.push(mul(this.m, k)); return this; } // one pop per matrix
  pop() { this.st.pop(); return this; }
  style(mat, gloss = .1) { this.mat = mat; this.gloss = gloss; return this; }
  vert(p, n, c) {
    const m = this.m, x = m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], y = m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], z = m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11];
    let a = m[0] * n[0] + m[3] * n[1] + m[6] * n[2], b = m[1] * n[0] + m[4] * n[1] + m[7] * n[2], d = m[2] * n[0] + m[5] * n[1] + m[8] * n[2]; const l = Math.sqrt(a * a + b * b + d * d) || 1;
    const V = this.room(9); let k = this.n; V[k++] = x; V[k++] = y; V[k++] = z; V[k++] = a / l; V[k++] = b / l; V[k++] = d / l; V[k++] = c; V[k++] = this.gloss; V[k++] = this.mat; this.n = k;
  }
  tri(a, b, c, col, na, nb, nc) { if (!na) na = nb = nc = norm(cross(sub(b, a), sub(c, a))); this.vert(a, na, col); this.vert(b, nb, col); this.vert(c, nc, col); }
  quad(a, b, c, d, col, n) { if (!n) n = norm(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, col, n, n, n); this.tri(a, c, d, col, n, n, n); }
  // ellipsoid
  ell(x, y, z, rx, ry = rx, rz = rx, col, seg = 12) {
    seg = few(seg, 6); const st = Math.max(4, seg >> 1), B = ball(seg, st), n = B.length / 3, ix = 1 / rx, iy = 1 / ry, iz = 1 / rz, m = this.m, V = this.room(seg * (st - 1) * 54), g = this.gloss, mt = this.mat, Q = new Float64Array(n * 6);
    for (let i = 0; i < n; i++) { const a = B[i * 3], b = B[i * 3 + 1], c = B[i * 3 + 2], p = x + a * rx, q = y + b * ry, r = z + c * rz, d = a * ix, e = b * iy, f = c * iz, o = i * 6; Q[o] = m[0] * p + m[3] * q + m[6] * r + m[9]; Q[o + 1] = m[1] * p + m[4] * q + m[7] * r + m[10]; Q[o + 2] = m[2] * p + m[5] * q + m[8] * r + m[11]; const u = m[0] * d + m[3] * e + m[6] * f, v = m[1] * d + m[4] * e + m[7] * f, w = m[2] * d + m[5] * e + m[8] * f, l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); Q[o + 3] = u * l; Q[o + 4] = v * l; Q[o + 5] = w * l; }
    let e = this.n; const put = (k) => { const o = k * 6; V[e++] = Q[o]; V[e++] = Q[o + 1]; V[e++] = Q[o + 2]; V[e++] = Q[o + 3]; V[e++] = Q[o + 4]; V[e++] = Q[o + 5]; V[e++] = col; V[e++] = g; V[e++] = mt; }, W = seg + 1;
    for (let j = 0; j < st; j++) for (let i = 0; i < seg; i++) { const a = j * W + i, b = a + 1, c = b + W, d = a + W; if (j) { put(a); put(b); put(c); } if (j < st - 1) { put(a); put(c); put(d); } } this.n = e; // the poles need one triangle, not two
    return this;
  }
  // tapered cylinder between two points; round = capsule ends
  cyl(a, b, r0, r1 = r0, col, seg = 10, round = false, caps = true) {
    const d = norm(sub(b, a)), u = norm(cross(Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], d)), w = cross(d, u), N = [], P = [], Q = []; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t), n = [u[0] * cs + w[0] * sn, u[1] * cs + w[1] * sn, u[2] * cs + w[2] * sn]; N.push(n); P.push([a[0] + n[0] * r0, a[1] + n[1] * r0, a[2] + n[2] * r0]); Q.push([b[0] + n[0] * r1, b[1] + n[1] * r1, b[2] + n[2] * r1]); }
    for (let i = 0; i < seg; i++) { const k = i + 1; this.tri(P[i], P[k], Q[k], col, N[i], N[k], N[k]); this.tri(P[i], Q[k], Q[i], col, N[i], N[k], N[i]); if (caps && !round) { const e = [-d[0], -d[1], -d[2]]; this.tri(a, P[i], P[k], col, e, e, e); this.tri(b, Q[k], Q[i], col, d, d, d); } }
    if (round) { this.ell(...a, r0, r0, r0, col, seg); this.ell(...b, r1, r1, r1, col, seg); }
    return this;
  }
  cap(a, b, r0, r1, col, seg = 9) { return this.cyl(a, b, r0, r1, col, seg, true); }
  // box with bevelled edges, centred at x,y,z
  box(x, y, z, sx, sy, sz, col, bv = Math.min(sx, sy, sz) * .14) {
    const h = [sx / 2, sy / 2, sz / 2], P = (a, b, c, ax) => { const s = [a, b, c].map((v, i) => v * (i === ax ? h[i] : h[i] - bv)); return [x + s[0], y + s[1], z + s[2]]; };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const o = [(ax + 1) % 3, (ax + 2) % 3], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const v = [0, 0, 0]; v[ax] = s; v[o[0]] = p; v[o[1]] = q; return P(...v, ax); }), n = [0, 0, 0]; n[ax] = s; this.quad(...c, col, n); }
    if (bv > 0) {
      for (let ax = 0; ax < 3; ax++) { const i = (ax + 1) % 3, j = (ax + 2) % 3; for (const p of [-1, 1]) for (const q of [-1, 1]) { const V = (e, f) => { const v = [0, 0, 0]; v[ax] = e; v[i] = p; v[j] = q; return P(...v, f); }, n = [0, 0, 0]; n[i] = p * .707; n[j] = q * .707; this.quad(V(-1, i), V(1, i), V(1, j), V(-1, j), col, n); } }
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) this.tri(P(a, b, c, 0), P(a, b, c, 1), P(a, b, c, 2), col, ...Array(3).fill([a * .577, b * .577, c * .577]));
    }
    return this;
  }
  // extruded side profile: points in x,z; thickness along y
  prof(pts, y0, y1, col, bv = 0) {
    const N = pts.length; let area = 0; for (let i = 0; i < N; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % N]; area += a * d - c * b; } if (area < 0) pts = pts.slice().reverse();
    for (let i = 0; i < N; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % N], n = norm([d - b, 0, -(c - a)]); this.quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], col, n); }
    for (let i = 1; i < N - 1; i++) for (const [y, s] of [[y0, -1], [y1, 1]]) this.tri([pts[0][0], y, pts[0][1]], [pts[i][0], y, pts[i][1]], [pts[i + 1][0], y, pts[i + 1][1]], col, ...Array(3).fill([0, s, 0]));
    return this;
  }
  // Extruded side profile with chamfered edges, any outline: points in x,z, thickness along y
  slab(pts, y0, y1, col, bv = .3) {
    const N = pts.length; let area = 0; for (let i = 0; i < N; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % N]; area += a * d - c * b; } if (area < 0) pts = pts.slice().reverse(); bv = Math.min(bv, (y1 - y0) * .45);
    const nr = pts.map(([a, b], i) => { const [c, d] = pts[(i + 1) % N], l = Math.hypot(c - a, d - b) || 1; return [(d - b) / l, -(c - a) / l]; }), ins = pts.map(([a, b], i) => { const p = nr[(i + N - 1) % N], q = nr[i], k = bv / Math.max(.45, 1 + p[0] * q[0] + p[1] * q[1]); return [a - (p[0] + q[0]) * k, b - (p[1] + q[1]) * k]; });
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, [a, b] = pts[i], [c, d] = pts[j], [e, f] = ins[i], [g, h] = ins[j], n = nr[i], r = .707; this.quad([a, y0 + bv, b], [c, y0 + bv, d], [c, y1 - bv, d], [a, y1 - bv, b], col, [n[0], 0, n[1]]); this.quad([a, y1 - bv, b], [c, y1 - bv, d], [g, y1, h], [e, y1, f], col, [n[0] * r, r, n[1] * r]); this.quad([a, y0 + bv, b], [c, y0 + bv, d], [g, y0, h], [e, y0, f], col, [n[0] * r, -r, n[1] * r]); }
    const id = ins.map((_, i) => i), X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 200; const T = []; // clip ears off the outline
    while (id.length > 3 && guard--) { let ok = false; for (let i = 0; i < id.length; i++) { const a = ins[id[(i + id.length - 1) % id.length]], b = ins[id[i]], c = ins[id[(i + 1) % id.length]]; if (X(a, b, c) <= 1e-6) continue; if (id.some((k) => { const p = ins[k]; return p !== a && p !== b && p !== c && X(a, b, p) > 1e-9 && X(b, c, p) > 1e-9 && X(c, a, p) > 1e-9; })) continue; T.push([a, b, c]); id.splice(i, 1); ok = true; break; } if (!ok) break; } if (id.length >= 3) for (let i = 1; i < id.length - 1; i++) T.push([ins[id[0]], ins[id[i]], ins[id[i + 1]]]);
    for (const t of T) for (const [y, s] of [[y0, -1], [y1, 1]]) this.tri(...t.map(([a, b]) => [a, y, b]), col, ...Array(3).fill([0, s, 0])); return this;
  }
  // Smooth skin over a grid of points: P[j][i], rings j, i goes around. C gives a colour per point, or one for all
  skin(P, C) {
    const J = P.length, n = P[0].length, one = typeof C === 'number', N = P.map((r, j) => r.map((p, i) => { const a = P[Math.max(0, j - 1)][i], b = P[Math.min(J - 1, j + 1)][i], c = r[(i + n - 1) % n], d = r[(i + 1) % n]; return cross(sub(d, c), sub(b, a)); }));
    for (let j = 0; j < J; j++) if (!N[j].some((v) => v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 1e-9)) { const q = P[j][0], o = P[j ? j - 1 : 1][0], c = P[j ? j - 1 : 1].reduce((s, v) => [s[0] + v[0] / n, s[1] + v[1] / n, s[2] + v[2] / n], [0, 0, 0]); void o; const d = sub(q, c); for (let i = 0; i < n; i++) N[j][i] = d; } // the closed ends
    const m = this.m, V = this.room((J - 1) * n * 54), g = this.gloss, mt = this.mat, Q = new Float64Array(J * n * 6); let o = 0, e = this.n; // place every point once, then use it for all its triangles
    for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const p = P[j][i], q = N[j][i], x = p[0], y = p[1], z = p[2], u = q[0], v = q[1], w = q[2], a = m[0] * u + m[3] * v + m[6] * w, b = m[1] * u + m[4] * v + m[7] * w, d = m[2] * u + m[5] * v + m[8] * w, l = Math.sqrt(a * a + b * b + d * d) || 1; Q[o] = m[0] * x + m[3] * y + m[6] * z + m[9]; Q[o + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; Q[o + 2] = m[2] * x + m[5] * y + m[8] * z + m[11]; Q[o + 3] = a / l; Q[o + 4] = b / l; Q[o + 5] = d / l; o += 6; }
    const put = (j, i) => { const o = (j * n + i) * 6; V[e++] = Q[o]; V[e++] = Q[o + 1]; V[e++] = Q[o + 2]; V[e++] = Q[o + 3]; V[e++] = Q[o + 4]; V[e++] = Q[o + 5]; V[e++] = one ? C : C[j][i]; V[e++] = g; V[e++] = mt; };
    for (let j = 0; j < J - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; put(j, i); put(j, k); put(j + 1, k); put(j, i); put(j + 1, k); put(j + 1, i); } this.n = e; return this;
  }
  // A limb: a smooth tube through points, each [x, y, z, half width, half height]. o.fn(t, a, p) returns [push out, colour] for folds, torn ends and paint
  sweep(pts, col, o = {}) {
    const seg = few(o.seg || 10, 6), st = few(o.sub || 4, 2), K = pts.length, R = [], cr = (i, u, q) => { const a = pts[Math.max(0, i - 1)][q], b = pts[i][q], c = pts[i + 1][q], d = pts[Math.min(K - 1, i + 2)][q]; return q > 2 || o.sharp ? b + (c - b) * (u * u * (3 - 2 * u)) : .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); };
    for (const p of pts) if (p[4] === undefined) p[4] = p[3]; for (let i = 0; i < K - 1; i++) for (let s = 0; s < st; s++) R.push([0, 1, 2, 3, 4].map((q) => cr(i, s / st, q))); R.push(pts[K - 1].slice()); const M = R.length, P = [], C = o.fn ? [] : col; let up = o.up || [0, 0, 1];
    for (let j = 0; j < M; j++) {
      const c = R[j], d = norm(sub(R[Math.min(M - 1, j + 1)], R[Math.max(0, j - 1)])); let u = norm(cross(up, d)); if (Math.abs(up[0] * d[0] + up[1] * d[1] + up[2] * d[2]) > .985) u = o.side || [0, 1, 0]; const w = cross(d, u), ring = [], cs = []; if (!o.up && !o.fix) up = w;
      for (let i = 0; i < seg; i++) { const a = i / seg * 6.28318, ca = Math.cos(a), sa = Math.sin(a), p = [c[0] + u[0] * ca * c[3] + w[0] * sa * c[4], c[1] + u[1] * ca * c[3] + w[1] * sa * c[4], c[2] + u[2] * ca * c[3] + w[2] * sa * c[4]]; if (o.fn) { const [h = 0, k = col, l = 0] = o.fn(j / (M - 1), a, p) || []; const g = 1 + h; for (let q = 0; q < 3; q++) p[q] = c[q] + (p[q] - c[q]) * g + d[q] * l; cs.push(k); } ring.push(p); } P.push(ring); if (o.fn) C.push(cs);
    }
    const tiny = detail.k < 1 && !pts.some((p) => p[3] > 1.2); for (const [e, on] of [[0, o.cap0 !== 0], [M - 1, o.cap1 !== 0]]) { if (!on) continue; const c = R[e], d = norm(sub(R[e], R[e ? e - 1 : 1])), r = Math.min(c[3], c[4]), src = P[e ? P.length - 1 : 0], cl = o.fn ? C[e ? C.length - 1 : 0] : 0, add = (tiny ? [[0, .7]] : [[.72, .62], [0, .92]]).map(([k, l]) => src.map((p) => p.map((v, q) => c[q] + (v - c[q]) * k + d[q] * r * l * (o.blunt === undefined ? 1 : o.blunt)))); if (e) { P.push(...add); if (o.fn) C.push(...add.map(() => cl)); } else { P.unshift(...add.reverse()); if (o.fn) C.unshift(...add.map(() => cl)); } }
    return this.skin(P, C);
  }
  // A sculpted ball. bumps: [direction x, y, z, height, sharpness, colour, how much colour]; o.fn(d, r) can push further
  blob(x, y, z, rx, ry, rz, col, bumps = [], o = {}) {
    const s0 = o.seg || 20, seg = few(s0, 7), st = few(o.st || (s0 * .7 | 0), 5), P = [], C = [], B = bumps.map((b) => { const l = Math.hypot(b[0], b[1], b[2]); return [b[0] / l, b[1] / l, b[2] / l, b[3], b[4], b[5], b[6] === undefined ? 1 : b[6]]; }), c0 = [col >> 16 & 255, col >> 8 & 255, col & 255];
    for (let j = 0; j <= st; j++) { const v = j / st * Math.PI, sv = Math.sin(v), cv = -Math.cos(v), ring = [], cs = []; for (let i = 0; i < seg; i++) { const u = i / seg * 6.28318, d = [Math.cos(u) * sv, Math.sin(u) * sv, cv]; let r = 1, a = c0[0], b = c0[1], c = c0[2]; for (const q of B) { const e = Math.exp((d[0] * q[0] + d[1] * q[1] + d[2] * q[2] - 1) * q[4]); if (e < .004) continue; r += q[3] * e; if (q[5] !== undefined) { const k = Math.min(1, e * q[6]); a += ((q[5] >> 16 & 255) - a) * k; b += ((q[5] >> 8 & 255) - b) * k; c += ((q[5] & 255) - c) * k; } } if (o.fn) { const g = o.fn(d, r); r = g[0]; if (g[1]) { a *= g[1]; b *= g[1]; c *= g[1]; } } ring.push([x + d[0] * rx * r, y + d[1] * ry * r, z + d[2] * rz * r]); cs.push(Math.min(255, a) << 16 | Math.min(255, b) << 8 | Math.min(255, c)); } P.push(ring); C.push(cs); }
    return this.skin(P, C);
  }
  // Copy a finished mesh in at the current place
  put(o) {
    let U = o.uq; if (!U || U.n !== o.n) { const v = o.v, seen = new Map(), I = new Uint32Array(v.length / 9), L = []; for (let i = 0; i < v.length; i += 9) { const k = v[i] + ',' + v[i + 1] + ',' + v[i + 2] + ',' + v[i + 3] + ',' + v[i + 4] + ',' + v[i + 5] + ',' + v[i + 6] + ',' + v[i + 8]; let q = seen.get(k); if (q === undefined) { q = L.length / 9; seen.set(k, q); for (let e = 0; e < 9; e++) L.push(v[i + e]); } I[i / 9] = q; } U = o.uq = { n: v.length, I, L: Float64Array.from(L) }; }
    const { I, L } = U, m = this.m, V = this.room(I.length * 9), Q = new Float64Array(L.length); for (let i = 0; i < L.length; i += 9) { const x = L[i], y = L[i + 1], z = L[i + 2], a = L[i + 3], b = L[i + 4], c = L[i + 5], p = m[0] * a + m[3] * b + m[6] * c, q = m[1] * a + m[4] * b + m[7] * c, r = m[2] * a + m[5] * b + m[8] * c, l = Math.sqrt(p * p + q * q + r * r) || 1; Q[i] = m[0] * x + m[3] * y + m[6] * z + m[9]; Q[i + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; Q[i + 2] = m[2] * x + m[5] * y + m[8] * z + m[11]; Q[i + 3] = p / l; Q[i + 4] = q / l; Q[i + 5] = r / l; }
    let e = this.n; for (let k = 0; k < I.length; k++) { const i = I[k] * 9; V[e++] = Q[i]; V[e++] = Q[i + 1]; V[e++] = Q[i + 2]; V[e++] = Q[i + 3]; V[e++] = Q[i + 4]; V[e++] = Q[i + 5]; V[e++] = L[i + 6]; V[e++] = L[i + 7]; V[e++] = L[i + 8]; } this.n = e; return this;
  }
  add(o) { return this.put(o); }
  // Sort triangles into square map chunks so off-screen ones can be skipped.
  chunk(size, w, h) {
    const nx = Math.ceil(w / size), ny = Math.ceil(h / size), bins = Array.from({ length: nx * ny }, () => []), v = this.v; for (let i = 0; i < v.length; i += 27) { const x = (v[i] + v[i + 9] + v[i + 18]) / 3, y = (v[i + 1] + v[i + 10] + v[i + 19]) / 3; bins[Math.min(ny - 1, Math.max(0, (y / size) | 0)) * nx + Math.min(nx - 1, Math.max(0, (x / size) | 0))].push(i); }
    const out = new Float32Array(v.length), ch = []; let o = 0; bins.forEach((b, k) => { const st = o / 9; for (const i of b) for (let q = 0; q < 27; q++) out[o++] = v[i + q]; ch.push([(k % nx) * size, ((k / nx) | 0) * size, st, b.length * 3]); }); this.v = out; this.chunks = ch; this.cs = size; return this;
  }
  pack(from = 0, n = this.n / 9 - from, ab = new ArrayBuffer(n * 24)) {
    const f = new Float32Array(ab), b = new Int8Array(ab), u = new Uint8Array(ab), v = this.b;
    for (let i = 0; i < n; i++) { const o = (from + i) * 9, c = v[o + 6], k = i * 6, q = i * 24; f[k] = v[o]; f[k + 1] = v[o + 1]; f[k + 2] = v[o + 2]; b[q + 12] = v[o + 3] * 127; b[q + 13] = v[o + 4] * 127; b[q + 14] = v[o + 5] * 127; u[q + 16] = c >> 16; u[q + 17] = c >> 8; u[q + 18] = c; u[q + 19] = Math.min(255, v[o + 7] * 255); f[k + 5] = v[o + 8]; }
    return { buf: ab, n };
  }
}
export const shade = (c, k) => (Math.min(255, (c >> 16 & 255) * k) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k);
export const mixc = (a, b, k) => { const f = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k); return f(16) << 16 | f(8) << 8 | f(0); };
// Same input, same number: 0 to 1
export const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
