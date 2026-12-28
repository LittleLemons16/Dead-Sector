// What wearing all five pieces of the high-level armour sets does. The sets themselves are in arsenal.js
import { G, ZED } from './data.js';
import { rand, dist2, damp, clamp } from './util.js';

const BOLTS = 10, NEAR = 100, THAW = 7;
export const Kits = {
  // ---- after a kill by someone wearing one
  kitKill(z, o, a) {
    const S = a.S; if (S.wild && z.burn > 0 && z.burnV > 0) { let n = 0; for (const q of this.near(z.x, z.y, 115)) if (q !== z && q.hp > 0 && n < 6) { n++; this.dot(q, 'burn', z.burnV * 3, a, o.g && o.g.g && !o.tur ? o.g : null); this.fx.add('flame0', (q.x + z.x) / 2, (q.y + z.y) / 2, 22, (q.x - z.x) * 1.6, (q.y - z.y) * 1.6, 8, .32, 26, 12, 2, .95, .3, .8, 1); } if (n) this.fx.light(z.x, z.y, 30, 200, [1.6, .7, .2], .2); }
    if (S.bolts && !o.sky && (a.kb = (a.kb || 0) + 1) >= BOLTS) { a.kb = 0; this.later(.12, () => this.skyfall(a)); }
  },
  skyfall(a) {
    const L = this.near(a.x, a.y, 380).filter((q) => q.hp > 0 && q.rise <= .5 && (q.awake ?? 1)).sort((u, v) => v.hp - u.hp).slice(0, 5); if (!L.length) { a.kb = BOLTS - 1; return; }
    for (const q of L) { this.fx.bolt(q.x + rand(-60, 60), q.y - 300, q.x, q.y, [.7, 1.2, 2], .2); this.fx.light(q.x, q.y, 40, 220, [.7, 1.1, 1.9], .18); this.fx.sparks(q.x, q.y, 0, 5, [.7, 1.2, 1.9]); this.hit(q, 100 * G(this.p.m.lvl), { a, kind: 'shock', sky: 1, dx: 0, dy: 0 }); } this.sfx('arc', a, .9, .7);
  },
  // ---- all the time
  upKits(dt) {
    for (const a of this.actors) { const S = a.S; if (!S) continue; if (S.pet) this.upPet(a, dt); a.kgT = (a.kgT || 0) - dt; if (S.ice && !a.down && this.co !== 'guest' && (a.icT = (a.icT || 0) - dt) <= 0) { a.icT = .2; this.chillNear(a); } }
  },
  // Not the same one again right away, and bosses only slow down
  chillNear(a) {
    for (const z of this.near(a.x, a.y, NEAR)) { if (z.hp <= 0 || z.rise > .5) continue; const D = ZED[z.k]; z.chill = Math.min(D.boss ? .6 : 1, z.chill + .25); if (D.boss || z.icT > this.t || z.chill < .99 || z.st === 'held' || z.st === 'thrown') continue; z.icT = this.t + THAW; z.frozen = Math.max(z.frozen, D.elite ? .8 : 2); this.fx.chips(z.x, z.y, [.6, .8, .95], 4); this.sfx('ready', z, .22, 1.7, .1); }
    if (Math.random() < .5) this.fx.add('flake', a.x + rand(-60, 60), a.y + rand(-60, 60), 20, rand(-10, 10), rand(-10, 10), -8, .8, 7, 2, .7, 1.1, 1.5, .7, 0, 0);
  },
  // Keeps to your heels, never runs out and cannot be broken
  upPet(a, dt) {
    let t = this.tur.find((q) => q.pet && q.a === a); if (a.down) return; if (!t || t.k !== a.turK) { if (t) this.tur.splice(this.tur.indexOf(t), 1); const [x, y] = this.m.nearFree(a.x - 30, a.y, 12); t = { k: a.turK, pet: 1, x, y, aim: a.aim, t: 1e9, max: 1e9, hp: 1e9, mhp: 1e9, fireT: 0, a, r: 12, scan: 0, tgt: null }; this.tur.push(t); this.fx.dust(x, y, 3); }
    const d = Math.hypot(a.x - t.x, a.y - t.y); t.hp = 1e9; if (d > 520) { [t.x, t.y] = this.m.nearFree(a.x - 30, a.y, 12); t.vx = t.vy = 0; return; } const v = d > 58 ? clamp((d - 50) * 4, 60, a.spd * 1.25) : 0; t.vx = damp(t.vx || 0, v ? (a.x - t.x) / d * v : 0, 9, dt); t.vy = damp(t.vy || 0, v ? (a.y - t.y) / d * v : 0, 9, dt);
    if (Math.abs(t.vx) + Math.abs(t.vy) < 2) return; const m = this.m; t.x += t.vx * dt; t.y += t.vy * dt; if (d < 260 && !m.los(a.x, a.y, t.x, t.y, 2) || d >= 260) { if (m.steer(this.F.dir, t.x, t.y)) { t.vx = m.vx * Math.max(v, 120); t.vy = m.vy * Math.max(v, 120); } } m.collide(t, 10);
  },
  // Called as a reload starts
  kegGo(a, g) { if (!a.S.keg || a.kgT > 0 || g.ammo > g.mag * .4) return; a.kgT = 3; const R = 175 * (1 + (a.S.blast || 0) / 100); this.explode(a.x, a.y, R, 480 * G(this.p.m.lvl) * (1 + (a.S.nade || 0) / 100), { a, small: 1, deep: 9 }); this.fx.add('ring', a.x, a.y, 10, 0, 0, 0, .35, 30, R * 2.2, 1.8, 1.1, .4, .8, 1); },
};
