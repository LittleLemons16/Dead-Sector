// Boss rush: all seven bosses, one after another, on one map. And the choice after every tenth endless wave: leave, or stay for more.
import { ZED, RUSH, RUSHBOX, MILEBOX, MILE, BOSSW, PERKS, CRATES, winXp } from './data.js';
import { save } from './items.js';
import { weekNo } from './contracts.js';

const TIER = Object.keys(CRATES), SECS = { undertow: 26, choir: 26 }; // those two can only be hurt part of the time
// The strongbox for getting this far. A full run pays a better one once a week
export const rushBox = (n) => n >= RUSH.length && save.rw !== weekNo() ? 'promethium' : (RUSHBOX.filter(([k]) => n >= k).pop() || [])[1];
export const lb = () => save.lb || (save.lb = { w: 0, r: 0, b: {} });
export const Rush = {
  setRush() { this.wave = 0; this.rest = 6; this.rsum = 0; this.bk = null; this.dr.on = 0; },
  rushGoal(set) {
    const b = this.bossZ, p = this.p, G = b && b.guard ? b.guard.filter((q) => q.hp > 0) : [], n = `Boss ${Math.min(this.wave + 1, RUSH.length)} of ${RUSH.length}`; if (this.wave >= RUSH.length) return set('That was all of them', '', null); if (!b) return set('Get ready', n, null);
    if (G.length) { const o = G.reduce((a, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? q : a); return set(b.k === 'undertow' ? 'Cut off its arms' : 'Kill the cantors', G.length + ' left', [o.x, o.y]); }
    set('Kill ' + ZED[b.k].n, n, (!b.dv || b.dv.p === 10) && Math.hypot(b.x - p.x, b.y - p.y) > 420 ? [b.x, b.y] : null);
  },
  // There is only room for one boss at a time in the picture sheet, so the next one is drawn between two fights
  bossIn(k) { if (this.bk === k) return; this.bk = k; this.corp = this.corp.filter((c) => !c.b); this.at.boss(k); },
  upRush(dt) {
    this.wleft = this.zeds.length; if (this.rest <= 0 || this.wave >= RUSH.length) return; this.rest -= dt; const k = RUSH[this.wave]; if (this.rest < 3 && this.bk !== k) { this.bossIn(k); this.ev.push({ k: 'rush', b: k, n: this.wave + 1 }); this.sfx('alarm', this.p, .6); } if (this.rest > 0) return;
    this.lvl = this.cfg.lvl + (this.wave / 2 | 0); const [x, y] = k === 'undertow' ? this.openSpot(120, 420, 92) || this.spot(300, 560) : this.spot(300, 560), z = this.spawn(k, x, y, { awake: 1 }); if (!z) return; this.tough(z, SECS[k] || 32); this.bossZ = z; this.bt0 = this.t; this.dr.on = .3; this.dr.t = 7; this.goalT = 0;
  },
  // Runs for everyone in a room. Times only count alone, so they can be compared
  rushKill(z) {
    const n = this.co === 'guest' ? RUSH.indexOf(z.k) + 1 : ++this.wave, T = Math.round((this.t - (this.bt0 || 0)) * 10), H = this.haul, p = this.p; this.bossZ = null; this.goalT = 0; H.cr += 40 + 11 * this.lvl; H.xp += winXp(this.lvl) * .3; H.sc += 4 + this.lvl * .5;
    if (this.solo && !this.co) { this.rsum += T; const L = lb(); if (!L.b[z.k] || T < L.b[z.k]) L.b[z.k] = T; if (n >= RUSH.length && (!L.r || this.rsum < L.r)) { L.r = this.rsum; this.newR = 1; } } p.nades = Math.max(p.nades, Math.min(p.nadeM + 1, p.nades + 1)); const b = rushBox(n), was = rushBox(n - 1); if (b && b !== was) this.say(`${CRATES[b].n} earned`, 'good'); if (this.co === 'guest') return;
    if (n >= RUSH.length) { this.won = 'All seven are dead'; this.dr.on = 0; for (const a of this.actors) a.inv = 9; this.later(3, () => this.finish(true, 'All seven are dead')); return; }
    this.rest = 11; this.dr.on = 0; this.drop('med', z.x, z.y); for (let i = 0; i < 2; i++) this.drop('ammo', z.x, z.y); for (const a of this.actors) if (a.down) this.up(a, .6); for (const q of this.zeds.slice()) if (q.base === z || q.cantor) q.hp > 0 && this.kill(q, { kind: 'blast', dx: 0, dy: 0, a: p });
    this.later(1.8, () => !this.over && this.ev.push({ k: 'perk', list: this.perkList(), rush: n }));
  },
  perkList() { const L = PERKS.filter((q) => !this.solo || !q[3].squad), o = []; while (o.length < 3) o.push(L.splice(Math.random() * L.length | 0, 1)[0]); return o; },

  // ---- endless: leave or stay
  // A bonus for everyone who stayed and made it through ten more
  mile(w) { if (this.cfg.type !== 'endless' || w % BOSSW || w <= BOSSW) return; const H = this.haul, v = Math.round((H.cr + H.by) * MILE); H.cr += v; this.say(`+${v.toLocaleString('en-US')} credits for wave ${w}`, 'good'); },
  mileBox(w) { return w > BOSSW ? MILEBOX[Math.min(MILEBOX.length - 1, (w / BOSSW | 0) - 2)] : null; },
  // Never worse than this one
  atLeast(k, min) { return min && TIER.indexOf(k) < TIER.indexOf(min) ? min : k; },
  // Whoever stayed once and goes down, or walks out between two choices, loses half
  risk() { return this.cfg.type === 'endless' && this.stay > 0 && !this.safe && !(this.over && this.over.safe); },
  half(C) { const L = Object.entries(C).flatMap(([k, n]) => Array(n).fill(k)).sort((a, b) => TIER.indexOf(b) - TIER.indexOf(a)), o = {}; L.forEach((k, i) => { if ((i + this.coin) % 2) o[k] = (o[k] || 0) + 1; }); return o; },
};
