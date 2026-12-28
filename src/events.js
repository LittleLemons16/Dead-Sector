// Things that turn up during a mission: supply drops you have to fight for, and short power-ups.
import { ZED, G, BOOSTS, CHAIN } from './data.js';
import { PROPS } from './props.js';
import { Mesh } from './mesh.js';
import { C } from './map.js';
import { save, store } from './items.js';
import { TAU, clamp, rand, pick, dist2, rng } from './util.js';

const FALL = 2.3, INBOUND = 4.6, OPEN = 3.4, STAY = 55;
export const Events = {
  newEvents() { this.civ = []; this.bst = {}; this.bstL = -99; this.sup = null; this.supN = 0; this.supT = /endless|rush/.test(this.cfg.type) || this.cfg.attract ? 1e9 : rand(50, 72); },

  // ---- power-ups
  boosted(k) { const b = this.bst[k]; return !!b && b.t > 0; },
  dropBoost(x, y, k) { this.bstL = this.t; this.drop('boost', x, y, { b: k || pick(Object.keys(BOOSTS).filter((q) => !BOOSTS[q].own)) }); },
  // Killing many without a break makes you faster for a while
  chained() { const n = this.combo - CHAIN[0]; if (n >= 0 && n % CHAIN[1] === 0 && !this.fun && !this.over && !this.p.down) this.boost('adren'); },
  boost(k) {
    const B = BOOSTS[k], p = this.p; this.say(B.n, 'big'); this.sfx('level', p, .5, 1.25); this.fx.add('ring', p.x, p.y, 10, 0, 0, 0, .5, 20, 190, ...B.c, .5, 1); this.fx.light(p.x, p.y, 40, 300, B.c.map((v) => v * .5), .4);
    if (k === 'cold') { this.fx.add('ring', p.x, p.y, 10, 0, 0, 0, .8, 40, 1100, ...B.c, .8, 1); this.sfx('rel0', p, 1, 1.8); for (const z of this.near(p.x, p.y, 560)) if (z.hp > 0 && z.rise <= .5) { z.frozen = Math.max(z.frozen, ZED[z.k].boss ? 1.6 : ZED[z.k].elite ? 3 : B.t); if (!ZED[z.k].boss && z.st !== 'chase') { if (z.hop) { z.hop = 0; [z.x, z.y] = this.m.nearFree(z.x, z.y, 14); } z.st = 'chase'; } } return; }
    this.bst[k] = { t: B.t, max: B.t }; if (k === 'ammo') { p.relT = 0; for (const g of p.guns) g.ammo = g.mag; }
  },

  // ---- supply drops
  // A clear spot a short walk away, outdoors where there is an outdoors
  supSpot() { const m = this.m, F = this.F.dir, near = /hold|escort/.test(this.cfg.type), lo = near ? 85 : 120, hi = near ? 175 : 260, R = m.th.dust ? 26 : 34; for (let k = 0; k < 260; k++) { const i = m.freeC[Math.random() * m.freeC.length | 0], x = (i % m.cw + .5) * C, y = ((i / m.cw | 0) + .5) * C; if (F[i] < lo || F[i] > hi + k * .5 || !m.free(x, y, R) || (!m.th.dust && m.g[m.ti(x / 40 | 0, y / 40 | 0)] === 2) || dist2(x, y, ...m.exit) < 160 * 160 || this.caches.some((q) => dist2(q.x, q.y, x, y) < 110 * 110)) continue; return [x, y]; } return null; },
  callSupply() {
    const s = this.supSpot(); if (!s) { this.supT = 8; return; } this.supN++; const lamp = { x: s[0], y: s[1], z: 46, r: 300, c: [.24, .62, 1], fl: 'soft' }; this.m.lights.push(lamp); this.sup = { x: s[0], y: s[1], st: 0, t: 0, k: 0, z: 1, r: rand(0, TAU), lamp }; this.sfx('beep', this.p, .8, .8); this.sfx('thump', this.p, .5, .5);
    if (!save.seen.sup) { save.seen.sup = 1; store(); this.radio('Ines', 'Supply drop coming to you. Look for blue smoke, and stand by the crate until it opens.'); } else this.say('Supply drop coming in');
  },
  upSupply(dt) {
    if (!this.sup && (this.supT -= dt) <= 0 && !this.exitOn && !this.p.down) { this.supT = 1e9; this.callSupply(); } const s = this.sup; if (!s) return; s.t += dt; const p = this.p, near = Math.abs(s.x - this.cam.x) < 700 && Math.abs(s.y - this.cam.y) < 500;
    if (near && s.st < 2 && Math.random() < dt * 9) this.fx.add('smoke' + (Math.random() * 2 | 0), s.x + rand(-6, 6) + 26, s.y + rand(-6, 6) - 16, 16, rand(4, 30), rand(-60, -26), 34, rand(1.2, 2.2), 12, 62, .2, .45, .75, .3, 0, 1, 1);
    if (s.st === 0) { s.z = clamp((INBOUND - s.t) / FALL, 0, 1); if (s.t >= INBOUND) { s.st = 1; s.t = 0; s.z = 0; this.sfx('boom2', s, 1, .7); this.shake(clamp(8 - Math.hypot(s.x - this.cam.x, s.y - this.cam.y) / 90, 0, 7)); this.fx.dust(s.x, s.y, 12); for (const z of this.near(s.x, s.y, 60)) this.hit(z, 260 * G(this.lvl), { a: p, kind: 'blast', dx: 0, dy: 0 }); this.noise(s.x, s.y, 760); this.pack(4 + (this.lvl / 8 | 0)); this.later(2.5, () => !this.over && this.pack(4 + (this.lvl / 8 | 0), { k: this.lvl > 1 ? 'runner' : undefined })); } }
    else if (s.st === 1) { const on = !!this.by(s.x, s.y, 60); s.k = clamp(s.k + (on ? dt : -dt * .4), 0, OPEN); if (on && dist2(p.x, p.y, s.x, s.y) < 60 * 60) this.use = { x: s.x, y: s.y, k: s.k / OPEN, l: 'Opening the supply drop' }; if (s.k >= OPEN) this.openSupply(s); else if (s.t > STAY && !on) { s.st = 3; s.t = 0; s.lamp.off = true; this.sfx('smash', s, .9); this.fx.dust(s.x, s.y, 8); this.say('They got to the supply drop first', 'bad'); } }
    else if (s.t > 3 && s.st > 1 && !s.fin) { s.fin = 1; this.supT = /endless|rush/.test(this.cfg.type) || this.supN > 1 ? 1e9 : rand(80, 115); } /* one more in a long mission */ else if (s.fin && (this.supT -= dt) <= 0) { this.sup = null; this.supT = 0; }
  },
  openSupply(s) {
    s.st = 2; s.t = 0; s.lamp.c = [.3, .36, .42]; s.lamp.r = 170; save.st.sup = (save.st.sup || 0) + 1; this.conAdd('sup'); this.sfx('equip', s, 1, .6); this.sfx('good', s, .7); this.fx.add('ring', s.x, s.y, 10, 0, 0, 0, .5, 20, 170, .4, 1, 1.7, .8, 1);
    this.dropBoost(s.x, s.y); for (let i = 0; i < 2; i++) this.drop('ammo', s.x, s.y); this.drop('med', s.x, s.y); for (let i = 0; i < 3; i++) this.drop('cash', s.x, s.y); this.drop('scrap', s.x, s.y, { v: Math.round(8 + this.lvl) }); const p = this.p; p.nades = Math.max(p.nades, Math.min(p.nadeM + 1, p.nades + 2)); this.haul.xp += 40 * (1 + this.lvl * .12);
  },
  upEvents(dt) { for (const k in this.bst) { const b = this.bst[k]; if (b.t > 0 && (b.t -= dt) <= 0) this.sfx('down', this.p, .3, 1.6); } this.upSupply(dt); },

  // ---- drawing
  evMesh(k) { const id = 'e_' + k; if (this.dyn[id]) return this.dyn[id]; const m = new Mesh(); PROPS[k].f(m, rng(5), {}); return this.dyn[id] = this.r.mesh(m); },
  drawEvents() {
    const s = this.sup, O = this.r.objs; if (!s || s.st === 0 && s.z >= 1) return; const h = s.z * 96; O.push({ m: this.evMesh(s.st > 1 ? 'supplyO' : 'supply'), x: s.x, y: s.y, r: s.r + s.z * .5, s: 1, z: h, c: s.st === 3 ? [.45, .42, .4] : [1, 1, 1] }); if (s.st === 0) O.push({ m: this.evMesh('chute'), x: s.x + Math.sin(s.t * 3) * 4 * s.z, y: s.y - 6, r: s.r + s.z * .5, s: 1, z: h, c: [1, 1, 1] }); else if (s.st === 1 || s.t < 4) O.push({ m: this.evMesh('chuteF'), x: s.x - 34, y: s.y + 22, r: s.r, s: 1, z: 0, c: [1, 1, 1] });
  },
  markEvents(ad) {
    const s = this.sup, t = this.t, p = this.p; for (const [k, z] of [['dmg', 66], ['iron', 58], ['ammo', 74], ['adren', 82]]) if (this.boosted(k) && !p.down) { const b = this.bst[k], q = b.t < 2.5 ? .5 + .5 * Math.sin(t * 16) : 1; ad('halo', p.x, p.y, 3, t, z, z, BOOSTS[k].c, .3 * q); }
    if (!s || s.st > 1) return; const w = 5 * Math.sin(t * 5); if (s.st === 0) { const k = 1 - s.z; ad('ring', s.x, s.y, 2, 0, 150 - 70 * k + w, 150 - 70 * k + w, [.4, 1, 1.7], .5); ad('dot', s.x, s.y, 1, 0, 70 * k, 70 * k, [0, 0, 0], .5 * k, 0); } else { ad('halo', s.x, s.y, 2, 0, 126 + w, 126 + w, [.35, .9, 1.5], .36); if (s.k > 0) ad('dot', s.x, s.y, 2, 0, 120 * s.k / OPEN, 120 * s.k / OPEN, [.12, .4, .7], .22); } ad('beam', s.x, s.y - 100, 60, -1.57, 240, 18, [.3, .9, 1.6], .22);
    const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy); if (d > 130 && !p.down) { const a = Math.atan2(dy, dx), q = 62 + 4 * Math.sin(t * 6); ad('arrow', p.x + Math.cos(a) * q, p.y + Math.sin(a) * q, 4, a, 15, 15, [.5, 1.1, 1.8], .75); }
  },
};
