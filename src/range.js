// The firing range: try any gun in any version before you find or buy it. Nothing here costs ammo, pays, counts or is saved.
import { rand, fmt } from './util.js';
const SETS = [['shambler', 6, 'wide'], ['shambler', 7, 'line'], ['runner', 5, 'wide'], ['shambler', 9, 'knot'], ['brute', 1, 'line']];

export const Range = {
  setRange() { this.rg = { n: 0, t: 1, log: [], v: 0, best: 0 }; this.ease = 1; this.goal = { t: 'Firing range', s: 'Swap guns to compare them', x: null, p: null }; this.guide(); },
  upRange(dt) {
    const p = this.p, R = this.rg, m = this.m; for (const a of this.actors) a.inv = 1; p.hp = p.max; if (p.nades < p.nadeM && (R.nt = (R.nt || 6) - dt) <= 0) { R.nt = 6; p.nades++; }
    // the last few seconds of damage, as the number on top of the screen
    const L = R.log, d = this.stats.dmg; L.push([this.t, d]); while (L.length > 2 && this.t - L[0][0] > 3) L.shift(); const s = (d - L[0][1]) / Math.max(1, this.t - L[0][0]); if ((R.ht = (R.ht || 0) - dt) <= 0) { R.ht = .25; R.v = s; if (d > 0) this.goal.s = s > 1 ? fmt(Math.round(s)) + ' damage a second' : 'Best so far: ' + fmt(Math.round(R.best)); if (this.t - L[0][0] > 2) R.best = Math.max(R.best, s); }
    // a new group walks in from the pens when the last one is nearly gone
    if (this.zeds.length < 3 && (R.t -= dt) <= 0) { const [k, n, how] = SETS[R.n++ % SETS.length], x = m.exit[0], y = m.exit[1]; R.t = .9; for (let i = 0; i < n; i++) { const [a, b] = how === 'line' ? [i * 34, 0] : how === 'knot' ? [(i % 3) * 26, ((i / 3 | 0) - 1) * 26] : [rand(0, 50), (i - (n - 1) / 2) * 62]; this.spawn(k, x + a, y + b, { awake: 1 }); } }
  },
};
