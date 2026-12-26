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
export const CLOTH = 1, CAMO = 1.25, SKIN = 2, METAL = 3, PLAIN = 5;

const balls = {}, ball = (seg, st) => balls[seg] || (balls[seg] = Float64Array.from(Array.from({ length: (st + 1) * (seg + 1) }, (_, k) => { const u = k % (seg + 1) / seg * Math.PI * 2, v = (k / (seg + 1) | 0) / st * Math.PI, s = Math.sin(v); return [Math.cos(u) * s, Math.sin(u) * s, Math.cos(v)]; }).flat()));

export class Mesh {
  constructor() { this.v = []; this.st = [I]; this.mat = CLOTH; this.gloss = .1; }
  get m() { return this.st[this.st.length - 1]; }
  push(...ms) { for (const k of ms) this.st.push(mul(this.m, k)); return this; } // one pop per matrix
  pop() { this.st.pop(); return this; }
  style(mat, gloss = .1) { this.mat = mat; this.gloss = gloss; return this; }
  vert(p, n, c) {
    const m = this.m, x = m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], y = m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], z = m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11];
    let a = m[0] * n[0] + m[3] * n[1] + m[6] * n[2], b = m[1] * n[0] + m[4] * n[1] + m[7] * n[2], d = m[2] * n[0] + m[5] * n[1] + m[8] * n[2]; const l = Math.sqrt(a * a + b * b + d * d) || 1;
    this.v.push(x, y, z, a / l, b / l, d / l, c, this.gloss, this.mat);
  }
  tri(a, b, c, col, na, nb, nc) { if (!na) na = nb = nc = norm(cross(sub(b, a), sub(c, a))); this.vert(a, na, col); this.vert(b, nb, col); this.vert(c, nc, col); }
  quad(a, b, c, d, col, n) { if (!n) n = norm(cross(sub(b, a), sub(c, a))); this.tri(a, b, c, col, n, n, n); this.tri(a, c, d, col, n, n, n); }
  // ellipsoid
  ell(x, y, z, rx, ry = rx, rz = rx, col, seg = 12) {
    const st = Math.max(4, seg >> 1), B = ball(seg, st), n = B.length / 3, ix = 1 / rx, iy = 1 / ry, iz = 1 / rz, m = this.m, V = this.v, g = this.gloss, mt = this.mat, Q = new Float64Array(n * 6);
    for (let i = 0; i < n; i++) { const a = B[i * 3], b = B[i * 3 + 1], c = B[i * 3 + 2], p = x + a * rx, q = y + b * ry, r = z + c * rz, d = a * ix, e = b * iy, f = c * iz, o = i * 6; Q[o] = m[0] * p + m[3] * q + m[6] * r + m[9]; Q[o + 1] = m[1] * p + m[4] * q + m[7] * r + m[10]; Q[o + 2] = m[2] * p + m[5] * q + m[8] * r + m[11]; const u = m[0] * d + m[3] * e + m[6] * f, v = m[1] * d + m[4] * e + m[7] * f, w = m[2] * d + m[5] * e + m[8] * f, l = 1 / (Math.sqrt(u * u + v * v + w * w) || 1); Q[o + 3] = u * l; Q[o + 4] = v * l; Q[o + 5] = w * l; }
    const put = (k) => { const o = k * 6; V.push(Q[o], Q[o + 1], Q[o + 2], Q[o + 3], Q[o + 4], Q[o + 5], col, g, mt); }, W = seg + 1;
    for (let j = 0; j < st; j++) for (let i = 0; i < seg; i++) { const a = j * W + i, b = a + 1, c = b + W, d = a + W; if (j) { put(a); put(b); put(c); } if (j < st - 1) { put(a); put(c); put(d); } } // the poles need one triangle, not two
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
  add(o) { for (let i = 0; i < o.v.length; i += 9) { const s = [this.gloss, this.mat]; this.gloss = o.v[i + 7]; this.mat = o.v[i + 8]; this.vert([o.v[i], o.v[i + 1], o.v[i + 2]], [o.v[i + 3], o.v[i + 4], o.v[i + 5]], o.v[i + 6]); [this.gloss, this.mat] = s; } return this; }
  // Sort triangles into square map chunks so off-screen ones can be skipped.
  chunk(size, w, h) {
    const nx = Math.ceil(w / size), ny = Math.ceil(h / size), bins = Array.from({ length: nx * ny }, () => []), v = this.v; for (let i = 0; i < v.length; i += 27) { const x = (v[i] + v[i + 9] + v[i + 18]) / 3, y = (v[i + 1] + v[i + 10] + v[i + 19]) / 3; bins[Math.min(ny - 1, Math.max(0, (y / size) | 0)) * nx + Math.min(nx - 1, Math.max(0, (x / size) | 0))].push(i); }
    const out = new Array(v.length), ch = []; let o = 0; bins.forEach((b, k) => { const st = o / 9; for (const i of b) for (let q = 0; q < 27; q++) out[o++] = v[i + q]; ch.push([(k % nx) * size, ((k / nx) | 0) * size, st, b.length * 3]); }); this.v = out; this.chunks = ch; this.cs = size; return this;
  }
  pack() {
    const n = this.v.length / 9, ab = new ArrayBuffer(n * 24), f = new Float32Array(ab), b = new Int8Array(ab), u = new Uint8Array(ab), v = this.v;
    for (let i = 0; i < n; i++) { const o = i * 9, c = v[o + 6]; f[i * 6] = v[o]; f[i * 6 + 1] = v[o + 1]; f[i * 6 + 2] = v[o + 2]; b[i * 24 + 12] = v[o + 3] * 127; b[i * 24 + 13] = v[o + 4] * 127; b[i * 24 + 14] = v[o + 5] * 127; u[i * 24 + 16] = c >> 16; u[i * 24 + 17] = c >> 8; u[i * 24 + 18] = c; u[i * 24 + 19] = Math.min(255, v[o + 7] * 255); f[i * 6 + 5] = v[o + 8]; }
    return { buf: ab, n };
  }
}
export const shade = (c, k) => (Math.min(255, (c >> 16 & 255) * k) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k);
