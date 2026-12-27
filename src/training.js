// The first few minutes: one thing at a time, on the firing range, where nothing can hurt you. Each step waits until you have done it.
import { dist2, rand } from './util.js';
import { NADES, TURRETS } from './data.js';
import { save } from './items.js';
const L = (t, m, p) => ({ touch: t, mouse: m, pad: p }), mv = () => save.set.left ? 'right' : 'left', am = () => save.set.left ? 'left' : 'right';
// [title, how, on start, done when, the button that glows]
const STEPS = [
  ['Move', () => L(`Put your ${mv()} thumb down anywhere and drag to walk. Go to the light.`, 'Walk with W, A, S and D. Go to the light.', 'Walk with the left stick. Go to the light.'), (g) => { g.goal.x = g.p.x + 230; g.goal.y = g.p.y; }, (g) => dist2(g.p.x, g.p.y, g.goal.x, g.goal.y) < 60 * 60],
  ['Aim and shoot', () => L(`Drag your ${am()} thumb to aim. Push it further out to fire. Drop these three.`, 'Aim with the mouse and hold the button to fire. Drop these three.', 'Aim with the right stick and fire with RT. Drop these three.'), (g) => { for (const y of [-110, 0, 110]) g.pupil('shambler', 0, y, 0); }, (g) => !g.zeds.length],
  ['Reload', () => L('Your magazine is running low. Tap the glowing round arrow to reload.', 'Your magazine is running low. Press R to reload.', 'Your magazine is running low. Press X to reload.'), (g) => { const q = g.gun(g.p); g.p.relT = 0; q.ammo = Math.max(1, Math.round(q.mag * .2)); }, (g, T) => { if (g.p.relT > 0) T.re = 1; return T.re && g.p.relT <= 0; }, 'rel'],
  ['Throw a grenade', (g) => { const n = NADES[g.p.nade].n; return L(`They are bunched up. Aim at them, then tap the glowing button to throw: ${n}.`, `They are bunched up. Aim at them and press G to throw: ${n}.`, `They are bunched up. Aim at them and press RB to throw: ${n}.`); }, (g, T) => { g.p.nades = Math.max(1, g.p.nades); T.n = g.p.nades; for (let i = 0; i < 8; i++) g.pupil('shambler', (i % 3) * 26, ((i / 3 | 0) - 1) * 26, 0); }, (g, T) => { if (g.p.nades < T.n) T.done = T.done || g.t; T.n = Math.max(T.n, g.p.nades); return T.done && g.t - T.done > 2.2; }, 2],
  ['Use your ability', (g) => { const n = g.p.ab[0].n; return L(`Tap the glowing button to use ${n}. It comes back after a while, so use it often.`, `Press Space to use ${n}. It comes back after a while, so use it often.`, `Press A to use ${n}. It comes back after a while, so use it often.`); }, (g) => { g.p.ab[0].t = 0; for (let i = 0; i < 5; i++) g.pupil('shambler', 20, (i - 2) * 60, 1); }, (g, T) => { if (g.p.ab[0].t > 0) T.done = T.done || g.t; return T.done && g.t - T.done > 1.8; }, 0],
  ['Put down a turret', (g) => { const n = TURRETS[g.p.turK].n; return L(`Tap the glowing button to put one down: ${n}. It fights next to you.`, `Press T to put one down: ${n}. It fights next to you.`, `Press LB to put one down: ${n}. It fights next to you.`); }, (g, T) => { g.p.turs = Math.max(1, g.p.turs); T.n = g.p.turs; }, (g, T) => g.p.turs < T.n, 3],
  ['Now all of it', () => { const t = 'Here they come. Walk backwards while you shoot, and never stop moving.'; return L(t, t, t); }, (g) => { for (let i = 0; i < 14; i++) g.pupil(i % 5 === 4 ? 'runner' : 'shambler', rand(0, 60), (i % 7 - 3) * 50, 1); }, (g) => !g.zeds.length],
];
export const Training = {
  pupil(k, x, y, awake) { const m = this.m, z = this.spawn(k, m.exit[0] + x - (awake ? 0 : 250), m.exit[1] + y, { awake }); return z; },
  markTrain(ad) { const g = this.goal; if (!this.tr || g.x === null) return; const k = .7 + .3 * Math.sin(this.t * 5); ad('halo', g.x, g.y, 2, 0, 110, 110, [1.6, 1.15, .4], .8 * k); ad('beam', g.x, g.y - 60, 40, -1.57, 200, 30, [1.6, 1.15, .4], .5 * k); },
  setTrain() { this.ease = 1; this.goal = { t: '', s: '', x: null, y: null, p: null }; this.tr = { i: -1, w: .8 }; },
  upTrain(dt) {
    const T = this.tr, p = this.p; p.inv = 1; p.hp = p.max; for (const g of p.guns) if (g.res <= 0) g.res = g.resMax; /* nobody gets stuck here without rounds */ if (T.end) return; if (T.w > 0) { if ((T.w -= dt) > 0) return; T.i++; const S = STEPS[T.i]; if (!S) { T.end = 1; this.ev.push({ k: 'trained' }); return; } for (const k of ['re', 'done', 'n']) delete T[k]; this.goal = { t: S[0], s: `${T.i + 1} of ${STEPS.length}`, x: null, y: null, p: T.i / STEPS.length }; S[2](this, T); T.how = S[1](this); T.btn = S[4]; this.gx = undefined; }
    this.goalT = (this.goalT || 0) - dt; if (this.goalT <= 0) { this.goalT = .25; this.guide(); } if (p.relT > 0 && T.i !== 2 || !STEPS[T.i][3](this, T)) return;
    T.w = T.i === STEPS.length - 1 ? 1.4 : .9; T.how = null; T.btn = undefined; this.goal = { t: T.i === STEPS.length - 1 ? 'You are ready' : 'Good', s: '', x: null, y: null, p: (T.i + 1) / STEPS.length }; this.guide(); this.sfx('good', p, .7);
  },
};
