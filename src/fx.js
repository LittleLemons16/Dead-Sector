// Particles, floating numbers, gore that flies then stays, and short-lived lights.
import { P } from './assets.js';
import { rand, TAU, clamp } from './util.js';
const MAX = 1500, K = 20; // x y z vx vy vz life max s0 s1 r g b a rot vr kind add lit drag
const NUM = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9'];
const KINDS = Object.keys(P);
export class Fx {
  constructor(r, at) { this.r = r; this.at = at; this.d = new Float32Array(MAX * K); this.k = Object.fromEntries(Object.keys(P).map((n, i) => [n, i])); this.names = Object.keys(P); this.reset(); this.gore = 1; this.dens = 1; }
  reset() { this.n = 0; this.nums = []; this.bits = []; this.lights = []; this.bolts = []; this.d.fill(0); }
  add(kind, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, add = 0, lit = 0, drag = 0, rot = rand(0, TAU), vr = 0) {
    let i = this.n; if (i >= MAX) { i = (Math.random() * MAX) | 0; } else this.n++; const d = this.d, o = i * K; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = life; d[o + 7] = life; d[o + 8] = s0; d[o + 9] = s1; d[o + 10] = r; d[o + 11] = g; d[o + 12] = b; d[o + 13] = a; d[o + 14] = rot; d[o + 15] = vr; d[o + 16] = this.k[kind]; d[o + 17] = add; d[o + 18] = lit; d[o + 19] = drag;
  }
  light(x, y, z, r, c, t, sh = 0) { if (this.lights.length < 26) this.lights.push({ x, y, z, r, c, t, max: t, sh }); }
  stamp(n, x, y, w, h, rot, r, g, b, a = 1) { this.r.stamps.add(x, y, 0, rot, ...P[n], r, g, b, a, w, h, 0, 0); }
  blood(x, y, dir, pow = 1, goo = 0) {
    if (!this.gore) return this.add('smoke0', x, y, 24, 0, 0, 20, .3, 8, 20, .4, .38, .34, .4, 0, 1); const n = Math.ceil(3 * pow * this.dens), c = goo ? [.35, .6, .12] : [.42, .02, .02];
    for (let i = 0; i < n; i++) { const a = dir + rand(-.5, .5), v = rand(60, 260) * (.6 + pow * .4); this.add('flake', x, y, rand(18, 30), Math.cos(a) * v, Math.sin(a) * v, rand(20, 120), rand(.25, .5), rand(2.5, 5), 1.5, ...c, .95, 0, 1, 2); }
    this.add('blood' + (Math.random() * 4 | 0), x + Math.cos(dir) * 14, y + Math.sin(dir) * 14, 26, Math.cos(dir) * 70, Math.sin(dir) * 70, 0, .16, 14 + pow * 8, 34 + pow * 14, ...c, .85, 0, 1, 0, dir);
    if (Math.random() < .55 * pow) { const d = rand(18, 46); this.stamp('blood' + (Math.random() * 4 | 0), x + Math.cos(dir) * d, y + Math.sin(dir) * d, rand(24, 44) * (.7 + pow * .3), rand(16, 28) * (.7 + pow * .3), dir + rand(-.3, .3), goo ? 0 : rand(.3, .6), 0, goo ? .5 : 0); }
  }
  pool(x, y, s = 1, goo = 0) { if (!this.gore) return; const q = rand(44, 62) * s; this.stamp('splat' + (Math.random() * 4 | 0), x, y, q, q, rand(0, TAU), goo ? .1 : rand(.5, .8), 0, goo ? .7 : 0); }
  gibs(x, y, n, pow = 1) { if (!this.gore) return; const T = ['head', 'arm', 'leg', 'meat', 'meat2', 'rib', 'meat', 'arm']; for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(80, 260) * pow; this.bit('gib_' + T[(Math.random() * T.length) | 0], x, y, Math.cos(a) * v, Math.sin(a) * v, rand(80, 190), 1, 1); } }
  bit(s, x, y, vx, vy, vz, scale = 1, wet = 0) { if (this.bits.length > 170) this.bits.shift(); this.bits.push({ s, x, y, z: 18, vx, vy, vz, rot: rand(0, TAU), vr: rand(-12, 12), k: scale, wet, rest: 0, t: 0 }); }
  sparks(x, y, dir, n = 5, c = [1.6, 1.1, .5]) { for (let i = 0; i < n * this.dens; i++) { const a = dir + rand(-.9, .9), v = rand(80, 360); this.add('spark', x, y, rand(10, 30), Math.cos(a) * v, Math.sin(a) * v, rand(0, 90), rand(.1, .3), rand(7, 14), 2, ...c, 1, 1, 0, 3, a); } }
  dust(x, y, n = 4, c = [.5, .48, .44], s = 1) { for (let i = 0; i < n * this.dens; i++) { const a = rand(0, TAU), v = rand(8, 50) * s; this.add('smoke' + (i & 1), x + rand(-8, 8) * s, y + rand(-8, 8) * s, 14, Math.cos(a) * v, Math.sin(a) * v, rand(4, 20), rand(.5, 1.2), rand(12, 22) * s, rand(34, 56) * s, ...c, .34, 0, 1, 1.4, undefined, rand(-.7, .7)); } }
  chips(x, y, c, n = 8) { for (let i = 0; i < n * this.dens; i++) { const a = rand(0, TAU), v = rand(50, 230); this.add('chip', x, y, rand(8, 40), Math.cos(a) * v, Math.sin(a) * v, rand(40, 170), rand(.5, .9), rand(5, 11), rand(4, 8), ...c, 1, 0, 1, 1.5, undefined, rand(-12, 12)); } }
  boom(x, y, R, c = [1.7, .95, .4]) {
    this.light(x, y, 50, R * 4.4, [c[0] * 2.6, c[1] * 2.6, c[2] * 2.6], .42, 1); this.add('glow', x, y, 24, 0, 0, 0, .2, R * 3.4, R * 2, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, 1, 1); this.add('ring', x, y, 10, 0, 0, 0, .32, R * .5, R * 3, c[0], c[1], c[2], .55, 1); const n = 15 * this.dens;
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(.3, 1.9) * R; this.add('flame' + (i % 3), x + Math.cos(a) * R * .15, y + Math.sin(a) * R * .15, rand(12, 40), Math.cos(a) * v, Math.sin(a) * v, rand(10, 70), rand(.22, .5), R * .7, R * .95, c[0] * 1.5, c[1] * 1.2, c[2], .85, .8, 0, 3, undefined, rand(-3, 3)); }
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(.1, 1) * R; this.add('smoke' + (i & 1), x, y, rand(20, 60), Math.cos(a) * v, Math.sin(a) * v, rand(10, 50), rand(.9, 2.1), R * .5, R * 1.3, .16, .15, .15, .6, 0, .8, 1.6, undefined, rand(-.6, .6)); } this.sparks(x, y, 0, 16, c); for (let i = 0; i < 8; i++) this.sparks(x, y, i * .8, 2, c); this.stamp('splat' + (Math.random() * 4 | 0), x, y, R * 1.9, R * 1.9, rand(0, TAU), 0, .75, 0);
  }
  bolt(ax, ay, bx, by, c = [.6, 1.4, 1.9], t = .12) { this.bolts.push({ ax, ay, bx, by, c, t, max: t, s: Math.random() }); }
  num(x, y, v, crit = 0, c) { if (this.nums.length > 60) this.nums.shift(); this.nums.push({ x: x + rand(-6, 6), y: y - 14, v: Math.max(1, Math.round(v)), t: 0, crit, c: c || (crit ? [1.9, .8, .3] : [1.15, 1.1, .98]) }); return this.nums[this.nums.length - 1]; }
  update(dt) {
    const d = this.d; for (let i = 0; i < this.n;) { const o = i * K; d[o + 6] -= dt; if (d[o + 6] <= 0) { this.n--; if (i < this.n) d.copyWithin(o, this.n * K, this.n * K + K); continue; } const q = 1 - d[o + 19] * dt; d[o + 3] *= q; d[o + 4] *= q; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; if (d[o + 18] && d[o + 16] !== this.k.smoke0 && d[o + 16] !== this.k.smoke1) { d[o + 5] -= 420 * dt; if (d[o + 2] < 1) { d[o + 2] = 1; d[o + 3] *= .4; d[o + 4] *= .4; d[o + 5] = 0; } } d[o + 14] += d[o + 15] * dt; i++; }
    for (const b of this.bits) { b.t += dt; if (b.rest) continue; b.vz -= 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.vr * dt; if (this.map && this.map.flag(b.x, b.y) & 2) { b.x -= b.vx * dt * 1.4; b.y -= b.vy * dt * 1.4; b.vx *= -.4; b.vy *= -.4; } if (b.z < 2) { b.z = 2; if (b.wet) this.stamp('blood' + (Math.random() * 4 | 0), b.x, b.y, 24, 17, Math.atan2(b.vy, b.vx), .5, 0, 0); if (Math.abs(b.vz) < 70) b.rest = 1; b.vz *= -.34; b.vx *= .5; b.vy *= .5; b.vr *= .5; } }
    for (let i = this.nums.length; i--;) { const n = this.nums[i]; n.t += dt; if (n.t > .7) this.nums.splice(i, 1); } for (let i = this.lights.length; i--;) if ((this.lights[i].t -= dt) <= 0) this.lights.splice(i, 1); for (let i = this.bolts.length; i--;) if ((this.bolts[i].t -= dt) <= 0) this.bolts.splice(i, 1);
  }
  drawBits(low, x0, y0, x1, y1) { const s = this.at.s; for (const b of this.bits) { if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue; const c = s[b.s]; low.add(b.x, b.y, b.z, b.rot, c.u, c.v, c.s, c.l, 1, 1, 1, clamp(26 - b.t, 0, 1) || 1, c.w * b.k, 0, 0, 0); } }
  draw(p, x0, y0, x1, y1) {
    const d = this.d, nm = this.names; for (let i = 0; i < this.n; i++) { const o = i * K, x = d[o], y = d[o + 1]; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const t = d[o + 6] / d[o + 7], s = d[o + 9] + (d[o + 8] - d[o + 9]) * t, u = P[KINDS[d[o + 16]]], al = d[o + 13] * (d[o + 17] ? t : Math.min(1, t * 1.8)); let h = s; if (d[o + 16] === this.k.spark) h = Math.max(1.6, s * .5); void nm; p.add(x, y, d[o + 2], d[o + 14], u[0], u[1], u[2], u[3], d[o + 10], d[o + 11], d[o + 12], al, s, h, d[o + 17], d[o + 18]); }
    for (const b of this.bolts) { const dx = b.bx - b.ax, dy = b.by - b.ay, l = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.round(l / 70)), a = Math.atan2(dy, dx), t = b.t / b.max, u = P.bolt; for (let k = 0; k < n; k++) { const q = (k + .5) / n, f = (k + (b.s * 7 | 0)) & 1; p.add(b.ax + dx * q, b.ay + dy * q, 26, a, u[0], f ? u[1] + u[3] : u[1], u[2], f ? -u[3] : u[3], b.c[0] * 1.5, b.c[1] * 1.5, b.c[2] * 1.5, t, l / n * 1.05, 34 * (.6 + t * .6), 1, 0); } }
    if (this.showNums) for (const n of this.nums) { const k = n.t < .08 ? n.t / .08 : 1, s = (n.crit ? 21 : 14) * (.6 + .4 * k) * (n.crit ? 1 + Math.max(0, .12 - n.t) * 4 : 1) * this.numK, a = clamp((.7 - n.t) * 4, 0, 1), txt = n.v >= 1e4 ? Math.round(n.v / 1e3) + 'k' : '' + n.v, w = s * .5; let x = n.x - (txt.length - 1) * w / 2; const y = n.y - 34 * Math.sqrt(n.t); for (const ch of txt) { const u = P[ch === 'k' ? 'dk' : NUM[+ch]]; p.add(x, y, 40, 0, u[0], u[1], u[2], u[3], n.c[0], n.c[1], n.c[2], a, s, s, 0, 0); x += w; } }
  }
}
