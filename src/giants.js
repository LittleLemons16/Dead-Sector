// The big ones: the Bulwark and the Matron turn up in any mission, and the Undertow takes a whole one.
import { ZED } from './data.js';
import { save } from './items.js';
import { C, WALL } from './map.js';
import { TAU, clamp, rand, pick, dist2, angDiff, turnTo } from './util.js';

const OPEN = 11, REACH = 138, MINI = ['bulwark', 'matron'];
export const Giants = {
  // ---- one big infected somewhere in the mission
  // Rare the first time through a mission on Normal
  miniK() { const c = this.cfg; return c.diff || c.type === 'endless' ? .9 : c.week || c.daily || (save.done[c.id] || [])[0] ? .6 : .18; },
  miniBoss() {
    if (this.zeds.some((z) => ZED[z.k].mini)) return false; const k = pick(MINI), [x, y] = this.spot(300, 660), z = this.spawn(k, x, y, { awake: 1 }); this.sfx('roar', this.p, .8, k === 'matron' ? 1.4 : .7);
    this.say(k === 'matron' ? 'A Matron is coming. Her brood comes with her' : 'A Bulwark is coming. Make it charge into something', 'bad'); return z;
  },
  upMini(dt) { if (this.miniT > 0 && !this.exitOn && (this.miniT -= dt) <= 0) this.miniBoss(); },
  // Returns true when the plate took the bullet.
  plated(z, o) { return ZED[z.k].plate && o.kind === 'bullet' && !(z.vul > this.t) && !(z.frozen > 0) && o.dx * Math.cos(z.face) + o.dy * Math.sin(z.face) < -.25; },
  birth(z, dt) {
    z.atkM = 1.1; z.atkT = Math.max(.01, z.stT); if (Math.random() < dt * 14) this.fx.blood(z.x - Math.cos(z.face) * 22, z.y - Math.sin(z.face) * 22, z.face + Math.PI + rand(-.6, .6), .6); if (z.stT > 0) return; z.st = 'chase'; z.atkT = 0; z.cd = rand(5, 6.5); this.sfx('splat', z, .9, .7);
    const n = Math.min(3 + (this.lvl > 20), 9 - this.zeds.reduce((a, q) => a + (q.k === 'crawler'), 0)); for (let i = 0; i < n; i++) { const a = z.face + Math.PI + rand(-.9, .9); this.spawn('crawler', z.x + Math.cos(a) * 40, z.y + Math.sin(a) * 40, { awake: 1, set: { rise: .4 } }); }
  },

  // ---- the Undertow: rooted, guarded by its arms, and it moves house twice
  openSpot(lo, hi, r) { const m = this.m, F = this.F.dir; let b = null, bs = 1e9; for (let k = 0; k < 500; k++) { const i = m.freeC[Math.random() * m.freeC.length | 0], x = (i % m.cw + .5) * C, y = ((i / m.cw | 0) + .5) * C; if (F[i] === 65535) continue; let n = 0; for (let q = 0; q < 8; q++) n += !m.free(x + Math.cos(q * .785) * r, y + Math.sin(q * .785) * r, 10); const s = n * 90 + (m.free(x, y, 30) ? 0 : 400) + Math.max(0, lo - F[i], F[i] - hi) * .6; if (s < bs) { bs = s; b = [x, y]; if (!s) break; } } return b; },
  grow(z) {
    z.guard = []; const n = 3 + z.ph; for (let i = 0; i < n; i++) { const a = i / n * TAU + z.face, R = 128; let x = z.x + Math.cos(a) * R, y = z.y + Math.sin(a) * R; if (this.m.flag(x, y) & WALL) { x = z.x + Math.cos(a) * 80; y = z.y + Math.sin(a) * 80; } z.guard.push(this.spawn('limb', x, y, { awake: 1, set: { base: z, rise: 1 + i * .12, cd: rand(.6, 2), face: a } })); } this.sfx('smash', z, .8, .6); this.shake(5);
  },
  undertow(z, D, dt, dx, dy, d) {
    const an = Math.atan2(dy, dx), ph = z.hp > z.max * .66 ? 0 : z.hp > z.max * .33 ? 1 : 2, t = this.t; z.an = (z.an + dt * (z.guard ? .16 : .3)) % 1; z.vx = z.vy = 0; this.push(z, dt); z.cd -= dt;
    if (!z.met) { z.met = 1; this.bossZ = z; this.sfx('roar', z, 1.3, .55); this.shake(12); this.grow(z); this.say('Cut off its arms to open the core', 'bad'); z.cd = 2; }
    if (ph > z.ph) { z.ph = ph; z.guard = null; z.vul = 0; z.atkT = 0; z.dv = { p: 9, t: 1.1 }; this.sfx('roar', z, 1.2, .7); this.shake(12); this.say('It is going under', 'bad'); this.onPhase(z, ph); return; }
    if (z.guard && z.guard.every((g) => g.hp <= 0)) { z.guard = null; z.vul = t + OPEN; this.sfx('roar', z, 1, 1.1); this.shake(7); this.say('The core is open. Hit it now.', 'good'); } else if (!z.guard && t > z.vul) { this.grow(z); this.say('Its arms are growing back', 'bad'); }
    if (z.atkT > 0) { z.atkT -= dt; if (!z.did && z.atkT < z.atkM * .4) { z.did = 1; const f = z.then; z.then = null; f && f(); } return; } z.face = turnTo(z.face, an, dt * .7); if (z.cd > 0 || d > 620 || !z.see) return;
    z.cd = [3.6, 3.1, 2.6][ph] + rand(0, .8) + (z.guard ? 0 : 1); z.atkT = z.atkM = 1; z.did = 0; const q = Math.random(), p = this.p; this.sfx('growl', z, 1, .6);
    z.then = q < .35 ? () => { this.tide(z); if (ph > 1) this.later(.8, () => z.hp > 0 && !z.dv && this.tide(z)); } : q < .75 ? () => { for (let i = 0; i < 3 + ph; i++) this.rockAt(z, p.x + p.vx * .5 + (i ? rand(-130, 130) : 0), p.y + p.vy * .5 + (i ? rand(-130, 130) : 0), 1 + i * .12); } : () => { for (let k = 0; k < 1 + ph; k++) for (let i = -2; i <= 2; i++) this.orb(z, Math.atan2(p.y - z.y, p.x - z.x) + i * .2, 190 + k * 50); };
  },
  // Down here, up somewhere else
  relocate(z, dt) {
    const D = z.dv; D.t -= dt; if (D.p === 9) { z.rise = clamp(1 - D.t / 1.1, 0, 1); if (Math.random() < dt * 20) this.fx.dust(z.x + rand(-60, 60), z.y + rand(-60, 60), 2, [.4, .5, .5]); if (D.t > 0) return; const s = this.openSpot(620, 1500, 92); if (s) [z.x, z.y] = s; D.p = 10; D.t = 2.4; z.rise = 1; this.dr.on = .8; this.later(1.4, () => this.radio('Ines', z.ph > 1 ? this.L[3] || 'It surfaced again. Finish it.' : this.L[2] || 'It came up somewhere else. Follow the marker.')); return; }
    if (D.t > 1.1) return; z.rise = clamp(D.t / 1.1, 0, 1); if (D.t > 0) return; z.dv = null; z.rise = 0; z.cd = 2.5; this.dr.on = .32; this.fx.dust(z.x, z.y, 14); this.shake(clamp(12 - Math.hypot(z.x - this.p.x, z.y - this.p.y) / 90, 0, 10)); this.sfx('roar', z, 1.2, .6); this.grow(z);
  },
  limb(z, D, dt, dx, dy, d) {
    if (z.base && (z.base.hp <= 0 || z.base.dv)) return this.kill(z, { kind: 'self', dx: 0, dy: 0 }); z.an = (z.an + dt * .45) % 1; z.cd -= dt * (1 - .5 * z.chill); this.push(z, dt); const an = Math.atan2(dy, dx);
    if (z.atkT > 0) {
      z.atkT -= dt; if (z.atkT > z.atkM * .55) z.face = turnTo(z.face, an, dt * 2.2); if (z.did || z.atkT > z.atkM * .4) return; z.did = 1; const c = Math.cos(z.face), s = Math.sin(z.face); this.sfx('smash', z, .8, .8, .05); this.shake(4); for (let i = 1; i < 5; i++) this.fx.dust(z.x + c * i * 30, z.y + s * i * 30, 3);
      for (const a of this.actors) { const u = clamp((a.x - z.x) * c + (a.y - z.y) * s, 0, REACH); if (!a.down && dist2(z.x + c * u, z.y + s * u, a.x, a.y) < 27 * 27) { this.hurt(a, z.dmg, z.x, z.y); this.fling(a, z, 380); } } for (const o of this.tur) if (dist2(o.x, o.y, z.x, z.y) < 120 * 120) this.harm(o, z.dmg, z); return;
    }
    z.face = turnTo(z.face, an, dt * 2.6); if (z.cd <= 0 && d < REACH && Math.abs(angDiff(z.face, an)) < .5) { z.atkT = z.atkM = D.at; z.did = 0; z.cd = rand(1.6, 2.6); this.sfx('growl', z, .5, 1.4, .1); }
  },

  // ---- drawing
  markGiants(ad) {
    const t = this.t; for (const z of this.zeds) {
      const D = ZED[z.k]; if (D.mini && z.rise <= 0) { const w = 66, k = clamp(z.hp / z.max, 0, 1); ad('solid', z.x, z.y - z.r - 22, 60, 0, w + 4, 8, [.02, .02, .02], .75, 0); ad('solid', z.x - w * (1 - k) / 2, z.y - z.r - 22, 61, 0, w * k, 4.5, [1.2, .22, .16], 1, 0); if (z.vul > t) ad('halo', z.x, z.y, 3, 0, 112, 112, [1.5, 1.2, .4], .4 + .2 * Math.sin(t * 9)); }
      else if (z.k === 'limb') { if (z.atkT > z.atkM * .4) { const k = clamp((1 - z.atkT / z.atkM) / .6, 0, 1), c = Math.cos(z.face), s = Math.sin(z.face); ad('solid', z.x + c * REACH / 2, z.y + s * REACH / 2, 2, z.face, REACH, 46, [1.7, .22, .14], .1 + .22 * k, 0); } }
      else if (z.k === 'undertow' && z.rise < .3) { const o = !z.guard; ad('glow', z.x, z.y, 60, 0, o ? 190 : 90, o ? 190 : 90, [1.7, .8, .25], o ? .5 + .15 * Math.sin(t * 8) : .22); if (o) ad('halo', z.x, z.y, 3, 0, 250, 250, [1.5, 1.2, .4], .4 + .2 * Math.sin(t * 9)); }
    }
  },
};
