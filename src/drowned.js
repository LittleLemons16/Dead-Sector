// What came out of the harbour: the Reeler's hook and line, and the Dredger's tide and dives.
import { G } from './data.js';
import { MOVE, WALL } from './map.js';
import { TAU, clamp, rand, angDiff, turnTo, dist2 } from './util.js';
import { save, store } from './items.js';

const LINE = 340, SEG = 72, GAPS = 9;
export const Drowned = {
  // ---- the Reeler: winds up, throws, drags
  reel(z, D, dt, dx, dy) {
    z.stT -= dt; if (z.st === 'cast') {
      z.atkM = 1; z.atkT = .99 - .5 * clamp(1 - z.stT / .85, 0, 1); if (z.stT > .22) z.ta = Math.atan2(dy, dx); z.face = turnTo(z.face, z.ta, dt * 9); if (z.stT > 0) return; z.st = 'throw'; z.hq = 14; z.atkT = .3; this.sfx('thump', z, .5, 1.7); return;
    }
    if (z.st === 'throw') {
      z.hq += 880 * dt; z.atkM = 1; z.atkT = .3; z.hx = z.x + Math.cos(z.ta) * z.hq; z.hy = z.y + Math.sin(z.ta) * z.hq; const hit = [...this.actors, ...this.civ].find((a) => (a.guns ? !a.down && a.inv <= 0 && !(a.stam > 0) : a.st === 'follow') && !(a.hkT > this.t) && dist2(a.x, a.y, z.hx, z.hy) < 23 * 23);
      if (hit) { z.st = 'reel'; z.hk = hit; z.hp0 = z.hp; z.stT = 2.7; hit.hkT = this.t + .3; this.harm(hit, z.dmg * .5, z); this.sfx('clang', hit, .6, .7); if (hit.human) { this.shake(4); if (!save.seen.reel) { save.seen.reel = 1; store(); this.radio('Ines', 'It has you on a line. Shoot it until it lets go.'); } else this.say('Hooked. Shoot it to break free', 'bad'); } }
      else if (z.hq > LINE || this.m.flag(z.hx, z.hy) & WALL) { if (z.hq < LINE) this.fx.sparks(z.hx, z.hy, z.ta + 3.14, 3); z.st = 'chase'; z.atkT = 0; z.cd = rand(2.4, 3.8); } return;
    }
    const a = z.hk; if (!a) { z.st = 'chase'; z.atkT = 0; return; } const ax = z.x - a.x, ay = z.y - a.y, d = Math.hypot(ax, ay) || 1; z.face = turnTo(z.face, Math.atan2(-ay, -ax), dt * 9); z.atkM = 1; z.atkT = .55 + .25 * Math.sin(this.t * 13); a.hkT = this.t + .3;
    if (z.hp < z.hp0 - z.max * .28) { this.unhook(z); z.stun = Math.max(z.stun, .7); this.sfx('snarl1', z, .8, 1.3); return; } if ((a.guns ? a.down || a.stam > 0 : a.st !== 'follow') || z.stT <= 0 || d > LINE + 90 || !this.m.los(z.x, z.y, a.x, a.y)) return this.unhook(z);
    if (d < z.r + a.r + 12) { this.harm(a, z.dmg * 1.5, z); this.fx.add('claw', a.x, a.y, 34, 0, 0, 0, .16, 34, 46, 1, .85, .8, .9, 0, 0, 0, Math.atan2(-ay, -ax)); this.sfx('hit', z, .7, .8); return this.unhook(z); } const v = a.human ? 150 : 170; a.x += ax / d * v * dt; a.y += ay / d * v * dt; this.m.collide(a, a.r);
  },
  unhook(z) { if (z.hk) z.hk.hkT = 0; z.hk = null; z.cd = rand(4.6, 7); z.atkT = 0; if (z.st !== 'chase') z.st = 'chase'; },

  // ---- the Dredger
  dredge(z, an, d, ph, act, q) {
    if (d < 165 && q < .62) { this.sfx('growl', z, 1, .7); const a = z.face + clamp(angDiff(z.face, an), -.6, .6), x = z.x + Math.cos(a) * 78, y = z.y + Math.sin(a) * 78; this.warnAt(x, y, 112, 1.25, (w) => this.explode(w.x, w.y, 108, 20 * G(this.lvl), { hurt: z.dmg * 1.3, col: [.7, .85, 1], nofx: 1 })); act(1.25, () => { for (const o of this.actors) if (dist2(o.x, o.y, x, y) < 108 * 108) this.fling(o, z, 520); }); return; }
    if (q < .36) { this.sfx('roar', z, .9, .7); act(.9, () => { this.tide(z); if (ph) this.later(1.15, () => z.hp > 0 && !z.dv && this.tide(z)); if (ph > 1) this.later(2.3, () => z.hp > 0 && !z.dv && this.tide(z)); }); }
    else if (q < .74) this.sink(z); else act(.7, () => { for (let i = 0; i < 3 + ph * 2; i++) this.rockAt(z, this.p.x + this.p.vx * .4 + (i ? rand(-150, 150) : 0), this.p.y + this.p.vy * .4 + (i ? rand(-150, 150) : 0), 1.15 + i * .14); this.sfx('smash', z, .8, .7); });
  },
  // A ring of water rolling outward. It is cut into short pieces, so a gap is never more than a step or two away. Walls stop it.
  tide(z) { const o = Math.atan2(this.p.y - z.y, this.p.x - z.x) + TAU / GAPS * rand(.38, .5) * (Math.random() < .5 ? -1 : 1), gaps = Array.from({ length: GAPS }, (_, i) => o + i * TAU / GAPS), len = Array.from({ length: SEG }, (_, i) => this.m.ray(z.x, z.y, Math.cos(i / SEG * TAU), Math.sin(i / SEG * TAU), 560, WALL)); this.shots.push({ k: 'wave', x: z.x, y: z.y, R: 34, v: 148, gaps, len, dmg: z.dmg * .85, hit: [], t: 0 }); this.sfx('boom2', z, .8, .6); this.shake(5); },
  inGap(s, a) { return s.gaps.some((g) => Math.abs(angDiff(g, a)) < TAU / GAPS * .3); },
  upTide(s, dt) {
    s.R += s.v * dt; s.t += dt; for (const a of [...this.actors, ...this.civ]) { if (a.guns ? a.down : a.st !== 'follow') continue; const d = Math.hypot(a.x - s.x, a.y - s.y), an = Math.atan2(a.y - s.y, a.x - s.x); if (Math.abs(d - s.R) > 13 || s.hit.includes(a) || this.inGap(s, an) || s.len[Math.round((an + TAU) / TAU * SEG) % SEG] < d - 14) continue; s.hit.push(a); if (a.guns) { this.hurt(a, s.dmg, s.x, s.y); this.fling(a, s, 420); a.slowT = Math.max(a.slowT || 0, 1.2); } else this.hurtCiv(a, s.dmg * .6); this.sfx('splat', a, .6, 1.4); } return s.R > 540;
  },
  sink(z) { z.st = 'chase'; z.atkT = 0; z.vx = z.vy = 0; z.dv = { p: 0, t: .55 }; this.sfx('splat', z, 1, .5); this.fx.dust(z.x, z.y, 10, [.4, .5, .55]); this.fx.add('ring', z.x, z.y, 6, 0, 0, 0, .6, 40, 240, .5, .8, .95, .6, 1); if (!this.dvS) { this.dvS = 1; this.say('It went under. Keep moving', 'bad'); } },
  // Under the ground it cannot be hit. It follows, stops, and comes up where the ring is.
  dive(z, dt) {
    if (z.k === 'undertow') return this.relocate(z, dt);
    const D = z.dv, p = this.p; D.t -= dt; if (D.p === 0) { z.rise = clamp(1 - D.t / .55, 0, 1); if (D.t <= 0) { D.p = 1; D.t = 1.9 - z.ph * .25; z.rise = 1; } return; }
    if (D.p === 1) { const dx = p.x + p.vx * .25 - z.x, dy = p.y + p.vy * .25 - z.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d / Math.max(dt, .001), 235 + z.ph * 25); z.x += dx / d * v * dt; z.y += dy / d * v * dt; if (Math.random() < dt * 16) this.fx.dust(z.x + rand(-34, 34), z.y + rand(-34, 34), 1, [.45, .55, .6]); if ((D.r = (D.r || 0) - dt) <= 0) { D.r = .3; this.fx.add('ring', z.x, z.y, 4, 0, 0, 0, .6, 40, 150, .4, .7, .85, .45, 1); this.sfx('step', z, .5, .5); } if (D.t <= 0) { D.p = 2; D.t = 1.35; [z.x, z.y] = this.m.nearFree(z.x, z.y, 19); this.warnAt(z.x, z.y, 118, 1.35, () => { }); this.sfx('growl', z, 1, .6); } return; }
    if (D.t > 0) return; z.dv = null; z.rise = 0; z.st = 'dazed'; z.stT = 1.7; z.vul = this.t + 1.7; z.cd = Math.max(z.cd, 2.1); z.face = Math.atan2(p.y - z.y, p.x - z.x); this.explode(z.x, z.y, 114, 30 * G(this.lvl), { hurt: z.dmg * 1.35, col: [.6, .8, 1], nofx: 1 }); for (const a of this.actors) if (dist2(a.x, a.y, z.x, z.y) < 114 * 114) this.fling(a, z, 560); this.sfx('roar', z, 1.1, .9); this.shake(9); this.fx.add('ring', z.x, z.y, 10, 0, 0, 0, .6, 60, 420, .6, 1, 1.3, .8, 1); if (z.ph) for (let i = 0; i < 2 + z.ph; i++) this.spawn('crawler', z.x + Math.cos(i * 2.1) * 90, z.y + Math.sin(i * 2.1) * 90, { awake: 1, rise: 1 });
  },

  // ---- drawing
  markDrowned(ad) {
    const t = this.t; for (const z of this.zeds) {
      if (z.k === 'reeler' && z.st !== 'chase') {
        const hx = z.x + Math.cos(z.face - .35) * 20, hy = z.y + Math.sin(z.face - .35) * 20; if (z.st === 'cast') { const k = clamp(1 - z.stT / .85, 0, 1), L = this.m.ray(z.x, z.y, Math.cos(z.ta), Math.sin(z.ta), LINE, WALL); ad('solid', z.x + Math.cos(z.ta) * L / 2, z.y + Math.sin(z.ta) * L / 2, 6, z.ta, L, 3 + 5 * k, [1.9, .25, .15], .22 + .4 * k); const w = t * 15, q = 16 + 5 * k; ad('dot', hx + Math.cos(w) * q, hy + Math.sin(w) * q, 46, 0, 8, 8, [.9, .85, .75], 1, 0); continue; }
        const e = z.st === 'reel' && z.hk ? z.hk : { x: z.hx || z.x, y: z.hy || z.y }, dx = e.x - hx, dy = e.y - hy, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (L < 4) continue; ad('solid', hx + dx / 2, hy + dy / 2, 28, a, L, 5, [.03, .03, .03], .75, 0); ad('solid', hx + dx / 2, hy + dy / 2, 29, a, L, 2.4, [1.15, 1.02, .72], 1, 0); ad('dot', e.x, e.y, 30, 0, 9, 9, [1, .95, .85], 1, 0); if (z.st === 'reel') ad('halo', z.x, z.y, 3, 0, 64, 64, [1.9, .3, .18], .6 + .3 * Math.sin(t * 12));
      } else if (z.dv && z.dv.p) { const w = 128 + 8 * Math.sin(t * 7); ad('blob', z.x, z.y, 1, 0, w * 1.35, w * 1.35, [.01, .02, .03], .85, 0); ad('ring', z.x, z.y, 2, 0, w, w, [.35, .7, .85], .4); }
      else if (z.k === 'dredger' && z.st === 'dazed' && z.vul > t) ad('halo', z.x, z.y, 3, 0, 176, 176, [1.5, 1.2, .4], .4 + .2 * Math.sin(t * 9));
    }
    for (const s of this.shots) if (s.k === 'wave') { const n = Math.min(150, 30 + s.R * .3 | 0), w = s.R * TAU / n, f = clamp((540 - s.R) / 110, 0, 1); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), h = Math.sin(i * 12.9) * .5 + .5; if (s.len[Math.round(a / TAU * SEG) % SEG] < s.R || this.inGap(s, a)) continue; const R = s.R + Math.sin(i * 1.9 + t * 7) * 2.4; ad('blob', s.x + c * (R - 17), s.y + q * (R - 17), 7, a, 46, w * 2.6, [.05, .17, .23], .8 * f, 0); ad('blob', s.x + c * (R - 4), s.y + q * (R - 4), 9, a, 15 + 7 * h, w * 2.1, [.62, .86, .92], .75 * f, 0); ad('blob', s.x + c * (R + 1 + 3 * h), s.y + q * (R + 1 + 3 * h), 12, a, 5 + 4 * h, w * (1.2 + h), [.95, 1.12, 1.16], (.35 + .4 * h) * f, 0); if (h > .62) ad('dot', s.x + c * (R + 9 * h), s.y + q * (R + 9 * h), 14, 0, 2.6 + 2 * h, 2.6 + 2 * h, [1, 1.2, 1.25], .6 * f, 0); if (h > .8) ad('dot', s.x + c * (R - 22 - 12 * h), s.y + q * (R - 22 - 12 * h), 8, 0, 6, 6, [.6, .8, .85], .5 * f, 0); } }
  },
};
void MOVE;
