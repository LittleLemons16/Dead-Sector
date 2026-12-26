// Rescue missions: people hiding on the map. You get them on their feet, they follow you out.
import { HG } from './data.js';
import { MOVE, WALL } from './map.js';
import { TAU, clamp, rand, turnTo, damp, dist2 } from './util.js';
import { save, store } from './items.js';

const NAMES = ['Tove', 'Marek', 'Osei', 'Lindqvist', 'Brandt'], FREE = 1.8, BLEED = 28, LIFE = 210;
export const Rescue = {
  setRescue(S) {
    const n = this.cfg.num || 3, at = [.2, .6, .95, .4, .8]; for (let i = 0; i < n && S.length; i++) {
      const s = S.splice(Math.min(S.length - 1, Math.floor(S.length * at[i % 5])), 1)[0], [x, y] = this.m.nearFree(s[0], s[1], 16), max = LIFE * HG(this.lvl), lamp = { x, y, z: 40, r: 210, c: [.5, 1.05, .75], fl: 'pulse' }; this.m.lights.push(lamp);
      this.civ.push({ civ: 1, i, v: i % 3, n: NAMES[i % 5], x, y, vx: 0, vy: 0, r: 12, hp: max, max, st: 'hide', t: 0, rev: 0, bleed: 0, face: rand(0, TAU), an: 0, fl: 0, hitT: 9, lamp }); this.pack(3, { at: [x + rand(-70, 70), y + rand(-70, 70)], awake: 0 });
    }
  },
  rescueGoal(set, near) {
    const L = this.civ, dn = L.filter((c) => c.st === 'down').sort((a, b) => a.bleed - b.bleed)[0], hid = L.filter((c) => c.st === 'hide'), w = L.filter((c) => c.st === 'follow').length;
    if (dn) return set(`Help ${dn.n} up`, Math.ceil(dn.bleed) + 's left', [dn.x, dn.y], dn.bleed / BLEED); if (this.exitOn) return set('Get everyone to the pickup', `${w} with you`, this.m.exit); set('Find the survivors', `${L.length - hid.length} of ${L.length} found`, near(hid));
  },
  // Everyone is found or gone: time to leave
  civCheck() { const L = this.civ; if (L.every((c) => c.st === 'lost')) return this.finish(false, 'Nobody made it'); if (!this.exitOn && !L.some((c) => c.st === 'hide')) this.openExit(L.some((c) => c.st === 'lost') ? 'That is everyone we can still help. Get to the pickup.' : this.L[2] || 'That is everyone. Bring them to the pickup.'); },
  freeCiv(c) {
    c.st = 'follow'; c.lamp.off = true; this.say(`${c.n} is with you`, 'good'); this.sfx('good', c, .8); this.fx.add('ring', c.x, c.y, 8, 0, 0, 0, .4, 16, 120, .5, 1.4, .9, .8, 1); this.noise(c.x, c.y, 760); if (this.civ.filter((q) => q.st !== 'hide').length === 1) this.radio('Ines', this.L[1] || 'That is one. Keep them behind you.'); this.dr.on += .1; this.fight(1); this.goalT = 0; this.civCheck();
  },
  hurtCiv(c, v) {
    if (c.st !== 'follow' || this.over || c.inv > 0) return; c.hp -= v; c.fl = 1; c.hitT = 0; this.fx.blood(c.x, c.y, rand(0, TAU), .6); this.sfx('hurt', c, .35, 1.25, .2); if (c.hp > 0) { if (c.hp < c.max * .45 && this.t - (c.warn || -9) > 9) { c.warn = this.t; this.say(`${c.n} is getting hurt`, 'bad'); } return; }
    c.hp = 0; c.st = 'down'; c.bleed = BLEED; c.rev = 0; c.hkT = 0; this.sfx('down', c, .8); this.fx.pool(c.x, c.y, 1); this.say(`${c.n} is down. Get to them`, 'bad'); this.goalT = 0;
  },
  upCiv(dt) {
    const m = this.m, W = this.civ.filter((c) => c.st === 'follow'); for (const c of this.civ) {
      const p = c.ld && this.actors.includes(c.ld) ? c.ld : this.p, me = p === this.p;
      c.fl = Math.max(0, c.fl - dt * 6); c.hitT += dt; c.inv = (c.inv || 0) - dt; const by = (R) => this.actors.find((a) => !a.down && dist2(a.x, a.y, c.x, c.y) < R * R);
      if (c.st === 'hide') { const w = this.by(c.x, c.y, 54), on = !!w && !this.busy(c); if (w && !on && w.human) this.use = { x: c.x, y: c.y, k: c.t / FREE, l: 'Clear the area first' }; c.t = clamp(c.t + (on ? dt : -dt * .6), 0, FREE); if (on) { c.ld = w; c.face = turnTo(c.face, Math.atan2(w.y - c.y, w.x - c.x), dt * 4); if (w.human) this.use = { x: c.x, y: c.y, k: c.t / FREE, l: `Get ${c.n} moving` }; } if (c.t >= FREE) this.freeCiv(c); continue; }
      if (c.st === 'down') { const a = by(48); if (a) { c.rev += dt * (1 + (a.S.revive || 0) / 100) / 1.8; if (a.human) this.use = { x: c.x, y: c.y, k: c.rev, l: `Helping ${c.n} up` }; if (c.rev >= 1) { c.st = 'follow'; c.hp = c.max * .55; c.inv = 2; this.sfx('heal', c, .8); this.pulse(c.x, c.y, 100, 220, 0, a); this.say(`${c.n} is up`, 'good'); this.goalT = 0; } } else { c.rev = Math.max(0, c.rev - dt * .3); c.bleed -= dt; if (c.bleed <= 0) { c.st = 'lost'; this.sfx('bad', p, .7); this.say(`${c.n} is gone`, 'bad'); this.goalT = 0; this.civCheck(); if (this.over) return; } } continue; }
      if (c.st !== 'follow') continue;
      if (c.hitT > 4) c.hp = Math.min(c.max, c.hp + c.max * .05 * dt); const i = W.indexOf(c), dP = Math.hypot(p.x - c.x, p.y - c.y), an = (p.face0 || 0) + Math.PI + (i - (W.length - 1) / 2) * .75, tx = p.x + Math.cos(an) * 56, ty = p.y + Math.sin(an) * 56, d = Math.hypot(tx - c.x, ty - c.y); let gx = 0, gy = 0;
      if (dP > 120 || !m.los(c.x, c.y, p.x, p.y, MOVE | WALL)) { if (m.steer(me ? this.F.sq : this.F.dir, c.x, c.y)) { gx = m.vx; gy = m.vy; } } else if (d > 20) { const q = Math.min(1, d / 46); gx = (tx - c.x) / d * q; gy = (ty - c.y) / d * q; }
      for (const z of this.near(c.x, c.y, 60)) { if (z.hp <= 0 || !z.awake) continue; const q = Math.hypot(z.x - c.x, z.y - c.y) || 1; gx -= (z.x - c.x) / q * .7; gy -= (z.y - c.y) / q * .7; } for (const o of this.civ) if (o !== c && o.st === 'follow') { const q = Math.hypot(o.x - c.x, o.y - c.y) || 1; if (q < 27) { gx -= (o.x - c.x) / q * .8; gy -= (o.y - c.y) / q * .8; } } if (dP < 26 && dP > 0) { gx -= (p.x - c.x) / dP; gy -= (p.y - c.y) / dP; }
      const l = Math.hypot(gx, gy); if (l > 1) { gx /= l; gy /= l; } const sp = p.spd * (dP > 190 ? 1.25 : 1.04) * (p.stam > 0 || p.shot > 0 ? 1.2 : 1); c.vx = damp(c.vx, gx * sp, 12, dt); c.vy = damp(c.vy, gy * sp, 12, dt); c.x += c.vx * dt; c.y += c.vy * dt; m.collide(c, c.r); const v = Math.hypot(c.vx, c.vy); c.mv = v > 14; if (c.mv) { c.an = (c.an + v * dt / 60) % 1; c.face = turnTo(c.face, Math.atan2(c.vy, c.vx), dt * 9); } else { c.an = 0; c.face = turnTo(c.face, p.aim, dt * 3); }
      if (dP > 950) { const [x, y] = m.nearFree(p.x - Math.cos(p.aim) * 60, p.y - Math.sin(p.aim) * 60, 13); c.x = x; c.y = y; }
    }
  },
  countCiv() { const n = this.civ.filter((q) => q.st === 'follow').length; save.st.civ = (save.st.civ || 0) + n; store(); return n; },

  // ---- drawing
  drawCiv(low) { const S = this.at.s.civ; if (!S) return; for (const c of this.civ) { const A = S[c.v], q = c.st === 'hide' ? A.hide : c.st === 'follow' ? A.walk[(c.mv ? c.an : 0) * 8 | 0] : A.down; this.spr(low, q, c.x, c.y, c.face, 0, 1, 1, c.fl * .4, 0, 0, c.st === 'lost' ? .55 : 1); } },
  markCiv(ad) {
    const t = this.t, p = this.p; for (const c of this.civ) {
      if (c.st === 'hide') { const w = 86 + 6 * Math.sin(t * 4); ad('halo', c.x, c.y, 2, 0, w, w, [.45, 1.45, .85], .6); ad('beam', c.x, c.y - 44, 50, -1.57, 130, 14, [.35, 1.3, .75], .28); if (c.t > 0) ad('dot', c.x, c.y, 2, 0, 82 * c.t / FREE, 82 * c.t / FREE, [.2, .9, .5], .3); }
      else if (c.st === 'down') { const w = 74 + 6 * Math.sin(t * 8), a = Math.atan2(c.y - p.y, c.x - p.x); ad('halo', c.x, c.y, 2, 0, w, w, [1.8, .25, .16], .75); if (c.rev > 0) ad('dot', c.x, c.y, 3, 0, 66 * c.rev, 66 * c.rev, [.3, 1.3, .7], .5); if (dist2(c.x, c.y, p.x, p.y) > 110 * 110 && !p.down) ad('arrow', p.x + Math.cos(a) * 62, p.y + Math.sin(a) * 62, 4, a, 17, 17, [1.9, .3, .2], .9); }
      else if (c.st === 'follow') { ad('halo', c.x, c.y, 2, 0, 38, 38, [.35, .9, .6], .3); if (c.hp < c.max * .98) { const k = c.hp / c.max; ad('solid', c.x, c.y - 30, 44, 0, 34, 5, [.05, .05, .05], .8, 0); ad('solid', c.x - 16 * (1 - k), c.y - 30, 44, 0, 32 * k, 3.4, k > .4 ? [.5, 1.2, .7] : [1.6, .3, .2], 1, 0); } }
    }
  },
};
