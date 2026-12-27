// How the hospital's infected behave: the Clinger grabs, the Sleeper plays dead, the Shepherd shields the ones around it,
// the Hurler throws its friends. And two bosses, the Surgeon and the Ironclad.
import { G, ZED, BOSSOF } from './data.js';
import { MOVE, WALL } from './map.js';
import { TAU, clamp, rand, angDiff, turnTo, dist2 } from './util.js';
import { save, store } from './items.js';

export const WARD = 150, WARDK = .55, LIFT = 1.0;
const once = (g, k, t) => { if (save.seen[k]) return 0; save.seen[k] = 1; store(); g.radio('Ines', t); return 1; };
// Which boss turns up in an endless run. Everyone in a co-op game works it out from the same map number
export const endBoss = (cfg) => [BOSSOF[cfg.theme], 'surgeon', 'ironclad'][Math.abs(cfg.seed | 0) % 3] || 'surgeon';

export const Strange = {
  // ---- while walking. Returns 2 when a move has taken over, a direction to walk in, or nothing
  odd(z, D, T0, dx, dy, d) {
    if (z.k === 'clinger') { if (z.cd <= 0 && z.see && d > 55 && d < 165 && T0.guns && !(T0.hkT > this.t)) { z.st = 'crouch'; z.stT = .5; z.ta = Math.atan2(dy, dx); this.sfx('snarl1', z, .8, 1.4); return 2; } return; }
    if (z.k === 'sleeper') { if (z.fresh > this.t && z.see) z.rage = Math.max(z.rage, .2); return; }
    if (z.k === 'shepherd') { if (!z.see) return; if (!this.shpS && d < 420) { this.shpS = 1; if (!once(this, 'shepherd', 'The one with the lamp is covering the others. Take it out first.')) this.say('A Shepherd is shielding them', 'bad'); } return d < 210 ? -1 : d < 290 ? 0 : undefined; }
    if (z.k === 'hurler' && z.cd <= 0 && z.see && d > 120 && d < 420) { const o = this.near(z.x, z.y, 105).find((q) => q !== z && q.hp > 0 && q.awake && q.st === 'chase' && q.rise <= 0 && !q.end && /shambler|runner|crawler|sleeper|clinger/.test(q.k)); if (!o) { z.cd = .5; return; } z.st = 'lift'; z.stT = LIFT; z.o = o; o.st = 'held'; o.stT = LIFT + .3; o.atkT = 0; this.sfx('growl', z, .9, .9); return 2; }
  },
  oddly(z, D, dt, dx, dy, d) {
    z.stT -= dt; const an = Math.atan2(dy, dx), done = (cd) => { z.st = 'chase'; z.hop = 0; z.atkT = 0; if (cd) z.cd = cd; };
    if (z.st === 'crouch') { z.face = turnTo(z.face, an, dt * 9); z.ta = z.face; z.atkM = 1; z.atkT = .95; if (z.stT <= 0) { z.st = 'pounce'; z.stT = .46; } return; }
    if (z.st === 'pounce') {
      z.x += Math.cos(z.ta) * 440 * dt; z.y += Math.sin(z.ta) * 440 * dt; z.hop = Math.sin(clamp(1 - z.stT / .46, 0, 1) * Math.PI) * 14; z.atkM = 1; z.atkT = .5; this.m.collide(z, z.r); const a = this.actors.find((q) => !q.down && q.inv <= 0 && !(q.stam > 0) && !(q.hkT > this.t) && dist2(q.x, q.y, z.x, z.y) < 31 * 31);
      if (a) { z.st = 'cling'; z.stT = 2.3; z.hk = a; z.hp0 = z.hp; z.hop = 0; z.bt = .28; z.wg = 0; z.wa = null; z.off = Math.atan2(z.y - a.y, z.x - a.x); a.hkT = this.t + .3; this.sfx('snarl0', z, 1, 1.2); if (a.human) { this.shake(5); if (!once(this, 'cling', 'It has hold of you. Shake the stick, dash, or shoot it off.')) this.say('Shake it off', 'bad'); } } else if (z.stT <= 0) done(rand(2.6, 4.2)); return;
    }
    if (z.st === 'cling') {
      const a = z.hk; if (!a || a.down || a.stam > 0 || z.stT <= 0) return this.letGo(z, a); a.hkT = this.t + .3; a.slowT = Math.max(a.slowT || 0, .12); const v = Math.hypot(a.vx, a.vy), w = Math.atan2(a.vy, a.vx); if (v > 24) { if (z.wa === null) z.wa = w; else if (Math.abs(angDiff(z.wa, w)) > 1.1) { z.wa = w; z.wg++; } } if (z.wg >= 3 || z.hp < z.hp0 - z.max * .22) return this.letGo(z, a);
      z.off += clamp(angDiff(z.off, a.aim), -1, 1) * dt * 1.4; const r = z.r + a.r + 1 + 1.5 * Math.sin(this.t * 24); z.x = a.x + Math.cos(z.off) * r; z.y = a.y + Math.sin(z.off) * r; z.face = z.off + Math.PI; z.atkM = 1; z.atkT = .5 + .25 * Math.sin(this.t * 16); if ((z.bt -= dt) <= 0) { z.bt = .46; this.harm(a, z.dmg * .62, z); this.fx.add('claw', a.x, a.y, 34, 0, 0, 0, .16, 28, 40, 1, .85, .8, .9, 0, 0, 0, rand(0, 6)); this.sfx('hit', a, .5, 1.2, .1); } return;
    }
    if (z.st === 'getup') { z.face = turnTo(z.face, an, dt * 5); if (z.stT <= 0) { done(1); z.fresh = this.t + 3; } return; }
    if (z.st === 'lift') {
      const o = z.o; z.face = turnTo(z.face, an, dt * 4); if (!o || o.hp <= 0 || o.st !== 'held') { z.o = null; return done(1.5); } const k = clamp(1 - z.stT / LIFT, 0, 1), hx = z.x + Math.cos(z.face - .9 * k) * 26, hy = z.y + Math.sin(z.face - .9 * k) * 26, q = Math.min(1, dt * 11); z.atkM = 1; z.atkT = .98 - .62 * k; o.x += (hx - o.x) * q; o.y += (hy - o.y) * q; o.hop = 26 * k; o.stT = .3; if (z.stT > 0) return;
      const T0 = z.tgt || this.p, l = clamp(d / 420, .55, .95), [tx, ty] = this.m.nearFree(T0.x + (T0.vx || 0) * l * .6 + rand(-14, 14), T0.y + (T0.vy || 0) * l * .6 + rand(-14, 14), 14); o.st = 'thrown'; o.stT = o.T = l; o.sx = o.x; o.sy = o.y; o.tx = tx; o.ty = ty; o.by0 = z; this.warnAt(tx, ty, 46, l, () => { }); this.sfx('thump', z, .8, .7); z.o = null; z.st = 'chase'; z.atkT = z.atkM = .4; z.did = 1; z.cd = rand(4, 6.5); return;
    }
    if (z.st === 'held') { z.face += dt * 5; if (z.stT <= 0) done(); return; }
    if (z.st === 'thrown') { const q = clamp(1 - z.stT / z.T, 0, 1); z.x = z.sx + (z.tx - z.sx) * q; z.y = z.sy + (z.ty - z.sy) * q; z.hop = 26 * (1 - q) + Math.sin(q * Math.PI) * 62; z.face += dt * 9; if (z.stT > 0) return; done(.4); [z.x, z.y] = this.m.nearFree(z.x, z.y, 14); z.mode = 'dir'; z.stun = .55; this.fx.dust(z.x, z.y, 6); this.sfx('boom2', z, .35, 1.4); for (const a of this.actors) if (dist2(a.x, a.y, z.x, z.y) < 46 * 46) { this.hurt(a, (z.by0 || z).dmg * .9, z.x, z.y); this.fling(a, z, 300); } for (const c of this.civ) if (dist2(c.x, c.y, z.x, z.y) < 44 * 44) this.hurtCiv(c, z.dmg); z.by0 = null; return; }
    done(1);
  },
  letGo(z, a) { this.unhook(z); z.cd = rand(5, 7.5); z.stun = Math.max(z.stun, .85); if (a) { a.slowT = Math.min(a.slowT || 0, .1); const o = Math.atan2(z.y - a.y, z.x - a.x); z.kx += Math.cos(o) * 330; z.ky += Math.sin(o) * 330; } this.sfx('snarl1', z, .6, 1.5); },
  // The bag opens
  getUp(z) { z.awake = 1; z.st = 'getup'; z.stT = .55; z.hop = 0; this.sfx('snarl0', z, .9, .8); this.fx.dust(z.x, z.y, 3); if (!this.slpS) { this.slpS = 1; once(this, 'sleeper', 'That one was not dead. Shoot the body bags before you walk past.'); } },
  // Close enough to a Shepherd's lamp, an infected takes less damage. Worked out the same way on every phone
  lamps() { if (this.lmT !== this.t) { this.lmT = this.t; this.lm = this.zeds.filter((q) => q.k === 'shepherd' && q.hp > 0 && q.awake && q.rise <= .5 && !(q.frozen > 0) && !(q.stun > 0)); } return this.lm; },
  warded(z) { if (z.k === 'shepherd' || ZED[z.k].boss) return false; for (const s of this.lamps()) if (dist2(s.x, s.y, z.x, z.y) < WARD * WARD) return true; return false; },
  lampOut(z) { this.sfx('smash', z, .6, 1.6); this.fx.boom(z.x, z.y, 26, [1.8, 1.1, .35]); this.fx.add('ring', z.x, z.y, 10, 0, 0, 0, .5, 40, WARD * 2.2, 1.8, 1.1, .3, .8, 1); for (const o of this.near(z.x, z.y, WARD)) if (o !== z && !ZED[o.k].boss && !ZED[o.k].elite) o.stun = Math.max(o.stun, 1.5); },

  // ---- the Surgeon
  operate(z, an, d, ph, act, q) {
    const bodies = this.corp.filter((b) => b.t > -.5 && dist2(b.x, b.y, z.x, z.y) < 520 * 520).length, few = this.zeds.length < 26;
    if (few && (z.rv = (z.rv || 0) - 1) <= 0 && q < .5) { z.rv = 3; this.sfx('scream', z, .9, .8); act(1.1, () => this.raise(z, 3 + ph * 2, bodies)); return; }
    if (d > 120 && d < 460 && q < .42) { z.st = 'wind'; z.stT = .85; this.sfx('snarl1', z, 1, .7); return; }
    if (q < .74) { act(.55, () => { const n = 4 + ph * 2, o = Math.atan2(this.p.y - z.y, this.p.x - z.x); for (let i = 0; i < n; i++) this.blade(z, o + (i - (n - 1) / 2) * .32); this.sfx('casing', z, 1, .6); this.sfx('thump', z, .5, 1.8); if (ph > 1) this.later(.45, () => { if (z.hp > 0) for (let i = 0; i < 5; i++) this.blade(z, o + .13 + (i - 2) * .27); }); }); this.sfx('growl', z, .7, 1.5); return; }
    act(.6, () => { for (let i = 0; i < 2 + ph * 2; i++) { const T = 1 + i * .15, x = this.p.x + this.p.vx * .5 + (i ? rand(-120, 120) : 0), y = this.p.y + this.p.vy * .5 + (i ? rand(-120, 120) : 0); this.warnAt(x, y, 42, T, () => { }); this.shots.push({ k: 'spit', sx: z.x, sy: z.y, x: z.x, y: z.y, z: 40, tx: x, ty: y, t: 0, T, h: 90, dmg: z.dmg * .8 }); } this.sfx('splat', z, .6, 1.5); });
  },
  // Fallen ones nearby get back up. With none left, new ones are wheeled in
  raise(z, n, had) { const L = this.corp.filter((b) => b.t > -.5 && dist2(b.x, b.y, z.x, z.y) < 520 * 520).slice(0, n); this.fx.add('ring', z.x, z.y, 14, 0, 0, 0, .8, 60, 800, .5, 1.4, .5, .5, 1); this.say('Back on their feet', 'bad'); for (const b of L) { b.t = -9; this.fx.add('ring', b.x, b.y, 6, 0, 0, 0, .7, 10, 90, .6, 1.6, .5, .8, 1); this.spawn('shambler', b.x, b.y, { awake: 1, hp: .8, set: { rise: .9, mk: undefined } }); } for (let i = L.length; i < Math.min(n, 4); i++) { const [x, y] = this.spot(200, 460); this.spawn('sleeper', x, y, { awake: 1, rise: 1, hp: .8, set: { mk: undefined } }); } void had; },
  blade(z, an) { this.shots.push({ k: 'blade', x: z.x + Math.cos(an) * 42, y: z.y + Math.sin(an) * 42, an, v: 235, n: 2, t: 4, dmg: z.dmg * .55, hit: 0 }); },
  upBlade(s, dt) {
    s.t -= dt; const x = s.x + Math.cos(s.an) * s.v * dt, y = s.y + Math.sin(s.an) * s.v * dt, hx = this.m.flag(x, s.y) & WALL, hy = this.m.flag(s.x, y) & WALL; if (hx || hy) { if (s.n-- <= 0) { this.fx.sparks(s.x, s.y, s.an + 3.14, 5); return true; } s.an = Math.atan2(hy ? -Math.sin(s.an) : Math.sin(s.an), hx ? -Math.cos(s.an) : Math.cos(s.an)); this.fx.sparks(s.x, s.y, s.an, 4); this.sfx('clang', s, .35, 1.6, .06); } else { s.x = x; s.y = y; }
    for (const D of this.domes) if (dist2(s.x, s.y, D.x, D.y) < D.r * D.r) { this.fx.sparks(s.x, s.y, 0, 4, [.6, 1.3, 1.8]); return true; } for (const a of this.actors) if (!a.down && dist2(a.x, a.y, s.x, s.y) < 19 * 19) { this.hurt(a, s.dmg, s.x, s.y); this.sfx('hit', a, .5, 1.3); return true; } return s.t <= 0;
  },

  // ---- the Ironclad
  // Its front is armour. The engine on its back is not
  armour(z, dmg, o) { if (z.vul > this.t || o.dot) return dmg; const f = (o.dx || 0) * Math.cos(z.face) + (o.dy || 0) * Math.sin(z.face); if (o.kind === 'bullet' && f > .3) { if (Math.random() < .3) this.fx.sparks(o.hx || z.x, o.hy || z.y, z.face + 3.14, 5, [2, 1, .3]); return dmg * 1.5; } if (o.kind === 'bullet') { if (Math.random() < .5) this.fx.sparks(o.hx || z.x, o.hy || z.y, z.face, 2); this.sfx('clang', z, .22, .8, .06); if (!this.irnS && z.max - z.hp > z.max * .04) { this.irnS = 1; if (!once(this, 'iron', 'The front is solid steel. Get behind it and shoot the engine.')) this.say('Shoot the engine on its back', 'bad'); } return dmg * .5; } return dmg * .8; },
  shell(z, x, y, T) { this.warnAt(x, y, 90, T, () => { }); this.shots.push({ k: 'rock', sh: 1, R: 86, sx: z.x + Math.cos(z.face) * 100, sy: z.y + Math.sin(z.face) * 100, x: z.x, y: z.y, z: 60, tx: x, ty: y, t: 0, T, h: 60, dmg: z.dmg }); this.fx.boom(z.x + Math.cos(z.face) * 104, z.y + Math.sin(z.face) * 104, 30, [2, 1.3, .5]); this.sfx('boom2', z, .9, .9); this.shake(6); },
  tank(z, an, d, ph, act, q) {
    if (d < 165 && q < .6) { this.warnAt(z.x, z.y, 145, 1.2, (w) => { this.explode(w.x, w.y, 141, 20 * G(this.lvl), { hurt: z.dmg * 1.15, col: [1, .8, .5], nofx: 1 }); for (const a of this.actors) if (dist2(a.x, a.y, w.x, w.y) < 141 * 141) this.fling(a, z, 480); }); act(1.2); this.sfx('growl', z, 1, .6); return; }
    if (q < .4) { act(.8, () => { const n = 1 + ph; for (let i = 0; i < n; i++) this.later(i * .55, () => { if (z.hp > 0) this.shell(z, this.p.x + this.p.vx * .4 + rand(-24, 24), this.p.y + this.p.vy * .4 + rand(-24, 24), 1.15); }); }); this.sfx('rel0', z, 1, .5); return; }
    if (q < .78) { z.st = 'aim'; z.stT = .75; z.sd = Math.random() < .5 ? 1 : -1; z.ta = an - z.sd * .75; this.sfx('rel1', z, 1, .6); return; }
    z.st = 'wind'; z.stT = .95; this.sfx('roar', z, 1, .8);
  },
  // The machine gun beside the barrel sweeps across you. Walk ahead of it, or put a wall in the way
  sweep(z, dt) {
    z.stT -= dt; z.atkT = 0; if (z.st === 'aim') { z.face = turnTo(z.face, z.ta, dt * 5); if (z.stT <= 0) { z.st = 'sweep'; z.stT = 1.7 + z.ph * .25; z.face = z.ta; z.bt = 0; } return; }
    z.ta += z.sd * (.95 + z.ph * .12) * dt; z.face = z.ta; z.hq = this.m.ray(z.x, z.y, Math.cos(z.ta), Math.sin(z.ta), 640, WALL); if ((z.bt -= dt) <= 0) { z.bt = .09; const c = Math.cos(z.ta), s = Math.sin(z.ta), x = z.x + c * 62 - s * 9, y = z.y + s * 62 + c * 9; this.sfx('lmg', z, .5, .85, .04); this.fx.light(x, y, 30, 170, [1.8, 1.2, .5], .07); this.fx.add('flash0', x + c * 12, y + s * 12, 34, 0, 0, 0, .05, 34, 26, 2, 1.4, .6, 1, 1, 0, 0, z.ta); for (const a of this.actors) { const u = (a.x - z.x) * c + (a.y - z.y) * s; if (!a.down && u > 0 && u < z.hq + 10 && dist2(z.x + c * u, z.y + s * u, a.x, a.y) < 17 * 17) this.hurt(a, z.dmg * .3, z.x, z.y); } if (z.hq < 638) this.fx.sparks(z.x + c * z.hq, z.y + s * z.hq, z.ta + 3.14, 2); }
    if (z.stT > 0) return; z.st = 'dazed'; z.stT = 2.1; z.vul = this.t + 2.1; z.cd = Math.max(z.cd, .8); this.sfx('ready', z, .6, .5); if (!this.hotS) { this.hotS = 1; this.say('It overheated. Hit it now', 'good'); }
  },

  // ---- drawing
  markStrange(ad) {
    const t = this.t; for (const s of this.lamps()) { const w = WARD * 2; for (let i = 0; i < 40; i++) { const a = i * TAU / 40 + t * .12; ad('solid', s.x + Math.cos(a) * WARD, s.y + Math.sin(a) * WARD, 2, a + 1.571, 14, 2.4, [1.6, 1, .34], .5 + .15 * Math.sin(t * 3 + i)); } ad('dot', s.x, s.y, 1, 0, w, w, [.8, .45, .1], .06); const c = Math.cos(s.face), n = Math.sin(s.face); ad('glow', s.x + c * 29 * s.s - n * 15 * s.s, s.y + n * 29 * s.s + c * 15 * s.s, 56, 0, 58, 58, [1.8, 1.05, .32], .75 + .12 * Math.sin(t * 9 + s.id)); for (const o of this.near(s.x, s.y, WARD)) if (o !== s && o.hp > 0 && o.awake && !ZED[o.k].boss) ad('halo', o.x, o.y, 2, 0, o.r * 3.8, o.r * 3.8, [1.5, .95, .3], .26); }
    for (const z of this.zeds) {
      if (z.k === 'clinger' && z.st === 'crouch') ad('ring', z.x, z.y, 2, 0, 56, 56, [1.9, .3, .2], .5); else if (z.st === 'cling' && z.hk) ad('halo', z.hk.x, z.hk.y, 3, 0, 74, 74, [1.9, .3, .18], .6 + .3 * Math.sin(t * 14));
      else if (z.st === 'thrown' || z.st === 'held') ad('blob', z.x + 8, z.y + 14 + (z.hop || 0) * .3, 1, 0, 44, 30, [.02, .02, .02], .5, 0);
      else if (z.k === 'ironclad') { const c = Math.cos(z.face), s = Math.sin(z.face), hot = z.vul > t; ad('glow', z.x - c * 40, z.y - s * 40, 62, 0, hot ? 150 : 88, hot ? 150 : 88, [1.9, .7, .18], (hot ? .9 : .42) + .14 * Math.sin(t * (hot ? 16 : 6))); if (Math.random() < (hot ? .5 : .1)) this.fx.add('smoke1', z.x - c * 52, z.y - s * 52, 60, -c * 26, -s * 26, 40, 1.1, 16, 50, .2, .19, .18, .45, 0, .7); if (z.st === 'aim') { const L = this.m.ray(z.x, z.y, Math.cos(z.ta), Math.sin(z.ta), 640, WALL); ad('solid', z.x + Math.cos(z.ta) * L / 2, z.y + Math.sin(z.ta) * L / 2, 8, z.ta, L, 4, [1.9, .25, .15], .6); for (let i = 1; i < 6; i++) { const a = z.ta + (z.sd || 0) * i * .28, l = 200; if (z.sd) ad('solid', z.x + Math.cos(a) * l, z.y + Math.sin(a) * l, 8, a, 60, 3, [1.9, .25, .15], .5 - i * .07); } } else if (z.st === 'sweep') { const L = this.m.ray(z.x, z.y, c, s, 640, WALL), o = (t * 3900) % 130; for (let q = 70 + o; q < L; q += 130) ad('streak', z.x + c * q - s * 9, z.y + s * q + c * 9, 34, z.face, 74, 8, [2, 1.3, .5], .95); ad('solid', z.x + c * L / 2, z.y + s * L / 2, 6, z.face, L, 26, [1.6, .3, .12], .1); } }
      if (z.st === 'wind') { const L = Math.min(560, this.m.ray(z.x, z.y, Math.cos(z.face), Math.sin(z.face), 560, WALL)); ad('solid', z.x + Math.cos(z.face) * L / 2, z.y + Math.sin(z.face) * L / 2, 5, z.face, L, z.r * 2, [1.7, .2, .14], z.stT < .38 ? .24 : .13); }
      if (ZED[z.k].boss && /surgeon|ironclad/.test(z.k) && z.st === 'dazed' && z.vul > t) ad('halo', z.x, z.y, 3, 0, 176, 176, [1.5, 1.2, .4], .4 + .2 * Math.sin(t * 9));
    }
    for (const s of this.shots) if (s.k === 'blade') { ad('halo', s.x, s.y, 3, 0, 40, 40, [1.8, .3, .2], .5); ad('streak', s.x - Math.cos(s.an) * 20, s.y - Math.sin(s.an) * 20, 24, s.an, 46, 9, [1.1, 1.15, 1.2], .6); }
  },
};
void MOVE;
