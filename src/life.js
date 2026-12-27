// Small living things that are only there to look at: crows that take off when you come near, rats that run for it, leaves in the wind.
// Each player sees their own; nothing here touches the fight.
import { Mesh, shade } from './mesh.js';
import { rand, clamp, TAU } from './util.js';
const { sin, cos, PI, hypot, atan2, max, min } = Math, BLK = 0x23252d;

function bird(w, sit) { // w: how far up the wings are, -1 to 1
  const m = new Mesh(); m.style(64, .3); m.sweep([[-9, 0, 4, .5], [-6, 0, 4.2, 1.9], [0, 0, 4.6, 2.9], [4.4, 0, 5.6, 1.9], [6.6, 0, 6.6, 1.7], [8, 0, 6.6, .8]], BLK, { seg: 7, sub: 1 }); m.sweep([[7.6, 0, 6.6, .8], [10.4, 0, 6.1, .15]], 0x3a3834, { seg: 5, sub: 1 }); for (const s of [-1, 1]) m.ell(6.9, s * 1.3, 7.2, .5, .4, .5, 0xb9b4a0, 5);
  for (const s of [-1, 0, 1]) m.tri([-7, s * 1.2, 4.3], [-14, s * 3.4 - 1.4, 3.8], [-14, s * 3.4 + 1.4, 3.8], shade(BLK, .9));
  for (const s of [-1, 1]) { if (sit) { m.tri([3.4, s * 2.2, 6], [-3, s * 3.5, 5.6], [-10.6, s * 1, 4.8], shade(BLK, 1.35)); m.tri([3.4, s * 2.2, 6], [-10.6, s * 1, 4.8], [-1, s * .4, 7.2], shade(BLK, 1.6)); continue; }
    const a = [3.6, s * 1.6, 5.6], b = [-3.6, s * 1.6, 5.2], c = [2.4, s * 9, 5.4 + w * 5], d = [-5, s * 8.4, 5 + w * 5]; m.tri(a, c, b, shade(BLK, 1.5)); m.tri(b, c, d, shade(BLK, 1.2)); for (let i = 0; i < 5; i++) { const x = -1 - i * 2.2, y = s * (17 - i * 1.7), z = 5 + w * (9 - i * .6); m.tri(i ? [c[0] - i * 1.4, c[1] - s * i * .1, c[2]] : c, [x + 1.4, y, z], [x - .9, y - s * .8, z], shade(BLK, 1.45 - i * .1)); m.tri(c, [x - .9, y - s * .8, z], d, shade(BLK, 1.1)); } }
  return m;
}
function rat(k) { const m = new Mesh(), c = 0x4a4038, b = sin(k * PI) * .8; m.style(64, .1); m.sweep([[-6, 0, 1.8, .8], [-4, 0, 2.4, 2.1], [0, b, 2.7, 2.3], [3.4, b * .5, 2.4, 1.6], [6.6, 0, 1.8, .4]], c, { seg: 7, sub: 1 }); for (const s of [-1, 1]) { m.ell(3.2, s * 1.3, 3.7, .8, .8, .5, 0x8a6a60, 5); for (const x of [-3, 2]) m.box(x + (k ? s : -s) * 1.4, s * 2.3, .6, 2.2, .8, .8, 0x8a6a60, 0); } m.sweep([[-6, 0, 1.6, .5], [-9, b * 2.4, 1, .4], [-12, -b * 1.6, .9, .3], [-15, b * 1.8, .8, .15]], 0x8a6a60, { seg: 4, sub: 1 }); return m; }

export class Life {
  constructor(r) { this.k = { sit: r.mesh(bird(0, 1)), peck: r.mesh(bird(0, 1)), f: [1, .35, -.5, .2].map((w) => r.mesh(bird(w))), rat: [0, 1].map((k) => r.mesh(rat(k))) }; this.b = []; this.r = []; }
  // Pick places for this map: birds outdoors, rats inside, flies over rubbish
  start(m, start) {
    this.b.length = this.r.length = 0; this.m = m; this.th = m.theme; this.quiet = 0; if (!m.freeC || !m.freeC.length) return; const spot = (far) => { for (let i = 0; i < 40; i++) { const c = m.freeC[Math.random() * m.freeC.length | 0], x = (c % m.cw + .5) * 20, y = ((c / m.cw | 0) + .5) * 20; if (hypot(x - start.x, y - start.y) > far && (far < 300 || !m.rooms.some((R) => x > R.x * 40 && y > R.y * 40 && x < (R.x + R.w) * 40 && y < (R.y + R.h) * 40))) return [x, y]; } return null; };
    const under = m.theme === 'lab' || m.amb === 'lab';
    if (!under) for (let i = 0; i < 7; i++) { const p = spot(330); if (!p) break; const n = 2 + Math.random() * 4 | 0; for (let k = 0; k < n; k++) { const x = p[0] + rand(-44, 44), y = p[1] + rand(-44, 44); if (m.free(x, y, 7)) this.b.push({ x, y, z: 0, a: rand(0, TAU), st: 0, t: rand(0, 3), s: rand(1, 1.2), g: i }); } }
    for (let i = 0; i < (under ? 16 : m.theme === 'pines' ? 3 : 8); i++) { const p = spot(200); if (p) this.r.push({ x: p[0], y: p[1], a: rand(0, TAU), t: rand(0, 3), run: 0, an: 0, s: rand(1, 1.25) }); }
  }
  scare(x, y, R) { for (const b of this.b) if (!b.st && hypot(b.x - x, b.y - y) < R) { b.st = 1; b.w = rand(0, .28); b.ang = atan2(b.y - y, b.x - x) + rand(-.6, .6); } }
  update(dt, g) {
    if (this.m !== g.m) return; const V = g.vb, m = this.m; if (!V) return; const seen = (o, p = 80) => o.x > V[0] - p && o.x < V[2] + p && o.y > V[1] - p && o.y < V[3] + p, near = (o, R) => { for (const a of g.actors) if (Math.abs(a.x - o.x) < R && Math.abs(a.y - o.y) < R) return a; for (const z of g.zeds) if (z.awake && Math.abs(z.x - o.x) < R * .55 && Math.abs(z.y - o.y) < R * .55) return z; return null; };
    let caw = 0; for (const a of g.actors) if (a.kick > 1) this.scare(a.x, a.y, 400); /* a shot sends them all up */
    for (let i = this.b.length; i--;) { const b = this.b[i]; if (!b.st) { if (!seen(b)) continue; b.t -= dt; if (b.t < 0) { b.t = rand(.6, 3.2); if (Math.random() < .5) { b.a += rand(-1, 1); const x = b.x + cos(b.a) * 7, y = b.y + sin(b.a) * 7; if (m.free(x, y, 6)) { b.x = x; b.y = y; } } b.pk = Math.random() < .6 ? .5 : 0; } if (b.pk > 0) b.pk -= dt; const a = near(b, 105); if (a) { for (const q of this.b) if (q.g === b.g && !q.st) { q.st = 1; q.w = rand(0, .3); q.ang = atan2(q.y - a.y, q.x - a.x) + rand(-.5, .5); } caw = b; } continue; }
      if (b.w > 0) { b.w -= dt; if (b.w <= 0 && seen(b)) caw = b; continue; } b.f = (b.f || 0) + dt; b.v = min(330, (b.v || 60) + dt * 420); b.a += clamp(atan2(sin(b.ang - b.a), cos(b.ang - b.a)), -7 * dt, 7 * dt); b.x += cos(b.a) * b.v * dt; b.y += sin(b.a) * b.v * dt; b.z = min(118, b.z + dt * 74); if (b.f > 6 || b.f > 1.4 && !seen(b)) this.b.splice(i, 1); }
    if (caw && this.quiet <= 0) { this.quiet = 2; g.snd.play('wings', .5, clamp((caw.x - g.p.x) / 420, -1, 1), 0, rand(.9, 1.1)); } this.quiet -= dt;
    for (const q of this.r) { if (!seen(q)) continue; if (q.run > 0) { q.run -= dt; q.an += dt * 15; const x = q.x + cos(q.a) * 135 * dt, y = q.y + sin(q.a) * 135 * dt; if (m.free(x, y, 6)) { q.x = x; q.y = y; q.st = 0; } else { q.a += (q.tn || (q.tn = Math.random() < .5 ? -1 : 1)) * dt * 14; if ((q.st = (q.st || 0) + dt) > .6) q.run = 0; } } else { q.t -= dt; const a = near(q, 88); if (a) { q.a = atan2(q.y - a.y, q.x - a.x) + rand(-.4, .4); q.run = rand(.7, 1.5); q.tn = 0; } else if (q.t < 0) { q.t = rand(1.5, 5); if (Math.random() < .5) { q.a += rand(-1.4, 1.4); q.run = rand(.15, .5); } } } }
    // leaves and scraps carried by the wind, embers in the hollow
    const f = g.fx, W = V[2] - V[0], H = V[3] - V[1], th = m.th; if (!th.snow && this.th !== 'lab' && m.amb !== 'lab' && Math.random() < dt * 2.6 * f.dens) { const x = V[0] + rand(0, W), y = V[1] + rand(0, H), c = Math.random() < .3 ? [.62, .6, .52] : [rand(.4, .55), rand(.24, .32), .1]; f.add('chip', x, y, rand(8, 40), rand(40, 100), rand(-24, 34), 0, rand(1.6, 3), rand(5, 8), rand(4, 7), ...c, .85, 0, 0, .15, undefined, rand(-6, 6)); }
    if (this.th === 'pines' && !th.snow && Math.random() < dt * 7 * f.dens) f.add('glow', V[0] + rand(0, W), V[1] + rand(0, H), rand(10, 50), rand(-9, 9), rand(-9, 9), rand(-3, 4), rand(1.6, 3), 7, 4, .75, 1.1, .3, .7, 1);
  }
  draw(r, V) { const O = r.objs, on = (o) => o.x > V[0] && o.x < V[2] && o.y > V[1] && o.y < V[3]; for (const q of this.r) if (on(q)) O.push({ m: this.k.rat[q.run > 0 ? q.an & 1 : 0], x: q.x, y: q.y, r: q.a, s: q.s, z: 0, c: [1, 1, 1] }); for (const b of this.b) { if (!on(b)) continue; if (!b.st || b.w > 0) O.push({ m: this.k.sit, x: b.x + (b.pk > 0 ? cos(b.a) * 1.6 : 0), y: b.y + (b.pk > 0 ? sin(b.a) * 1.6 : 0), r: b.a, s: b.s, z: b.pk > 0 ? -1.4 : 0, c: [1, 1, 1] }); else O.push({ m: this.k.f[(b.f * 13 | 0) & 3], x: b.x, y: b.y, r: b.a, s: b.s, z: b.z, c: [1, 1, 1] }); } }
}
