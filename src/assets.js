// Bakes every character into the sprite atlas and draws the particle texture.
import { ZTYPES, zombie, civ, heroTorso, heroLegs, gib, GIBS, turret, thing } from './models.js';
import { Mesh } from './mesh.js';
import { GUN3D } from './guns3d.js';
import { BOOSTS } from './data.js';

export const WALKN = 10, ATKN = 5, LEGN = 10, RELN = 4;
const N = 2048;

// Shelf packer: cells are allocated in rows inside a layer.
class Shelf { constructor(l, y0 = 0, end = N) { this.l = l; this.y0 = y0; this.end = end; this.reset(); } reset() { this.x = this.h = 0; this.y = this.y0; } get(s) { if (this.x + s > N) { this.x = 0; this.y += this.h; this.h = 0; } if (this.y + s > this.end) return null; const p = [this.x, this.y]; this.x += s; this.h = Math.max(this.h, s); return p; } }

export class Atlas {
  constructor(r) { this.r = r; this.k = r.quality ? 1 : .5; r.initAtlas(3); this.base = new Shelf(0); this.hero = new Shelf(1, 0, 1200); this.more = new Shelf(1, 1200); this.big = new Shelf(2); this.z = {}; this.heroes = new Map(); this.s = {}; }
  cell(sh, size, ext, mesh, grime, cx = 0) { const p = sh.get(size); if (!p) { console.warn('atlas full'); return { u: 0, v: 0, s: 0, l: 0, w: 1, cx: 0 }; } this.r.bake(mesh, sh.l, p[0], p[1], size, ext, grime, cx); return { u: (p[0] + 1) / N, v: (p[1] + 1) / N, s: (size - 2) / N, l: sh.l, w: ext * 2 * (size - 2) / size, cx }; }
  // jobs are spread over frames so the loading bar moves
  *baseJobs() {
    for (const k of ['shambler', 'runner', 'crawler', 'spitter', 'screamer', 'riot', 'stalker', 'bloater']) { this.bakeZ(this.base, k); yield; }
    for (const g of GIBS) this.s['gib_' + g] = this.cell(this.base, 64, 18, gib(g), [.4, 1, 1, 0]); yield;
    for (const k of ['frag', 'cryo', 'fire', 'decoy', 'cluster', 'gas', 'shock', 'mine', 'medcan', 'sink', 'saw', 'med', 'ammo', 'scrap', 'cash', 'core', 'casing', 'shell']) this.s[k] = this.cell(this.base, 48, k === 'casing' || k === 'shell' ? 9 : 13, thing(k), [0, 1, 0, 0]);
    for (const [k, B] of Object.entries(BOOSTS)) this.s['boost_' + k] = this.cell(this.base, 48, 13, thing('boost', B.c.reduce((a, v) => a * 256 + Math.round(Math.min(1, v / Math.max(...B.c) * .95) * 255), 0)), [0, 1, 0, 0]);
    ['#cfcabb', '#5fae57', '#4a8fd6', '#a45fe0', '#f0962e', '#e2352a'].forEach((c, i) => { this.s['loot' + i] = this.cell(this.base, 64, 15, thing('loot', parseInt(c.slice(1), 16)), [0, 1, 0, 0]); }); yield;
    this.s.nest = this.cell(this.big, 224, 50, nest(), [.3, 1, 1, 2]); this.bakeZ(this.big, 'brute'); yield;
    for (const k of ['sentry', 'flame', 'tesla', 'frost', 'marks', 'mortar', 'medic', 'venom', 'gatling']) this.s['t_' + k] = this.cell(this.big, 96, 30, turret(k, 'top'), [0, 1, 0, 0]); this.s.t_base = this.cell(this.big, 96, 22, turret('sentry', 'base'), [0, 1, 0, 0]);
    this.s.rover = this.cell(this.big, 128, 40, thing('rover'), [0, 1, 0, 0]); this.s.dome = this.cell(this.big, 64, 15, thing('dome'), [0, 1, 0, 0]); this.s.rock = this.cell(this.big, 64, 20, thing('rock'), [0, 1, 0, 0]); this.s.spike = this.cell(this.big, 96, 26, thing('spike'), [0, 1, 0, 0]); yield; for (const k of ['burner', 'carrier']) { this.bakeZ(this.big, k); yield; } this.bigMark = [this.big.x, this.big.y, this.big.h];
    this.bakeZ(this.more, 'reeler'); yield; this.s.civ = [0, 1, 2].map((v) => { const c = (m, t) => this.cell(this.more, 96, 28, civ(v, m, t), [0, 1, 0, v]); return { walk: Array.from({ length: 8 }, (_, i) => c('walk', i / 8)), hide: c('hide', 0), down: c('down', 0) }; });
  }
  bakeZ(sh, k) {
    const Z = ZTYPES[k], o = this.z[k] = { walk: [], atk: [], dead: [] };
    for (let v = 0; v < Z.variants; v++) { const g = [.33, 1, 1, v * 1.7 + 1], w = [], a = [], d = []; for (let i = 0; i < WALKN; i++) w.push(this.cell(sh, Z.cell, Z.ext, zombie(k, v, 'walk', i / WALKN), g, Z.cx)); for (let i = 0; i < ATKN; i++) a.push(this.cell(sh, Z.cell, Z.ext, zombie(k, v, 'atk', (i + 1) / (ATKN + 1)), g, Z.cx)); const big = Z.ext > 50; for (const t of [.2, .8]) d.push(this.cell(sh, Z.cell, big ? Z.ext * 1.25 : 38, zombie(k, v, 'dead', t), [.42, 1, 1, v])); o.walk.push(w); o.atk.push(a); o.dead.push(d); }
  }
  boss(k) { [this.big.x, this.big.y, this.big.h] = this.bigMark; if (this.bossK === k) return; for (const b in ZTYPES) if (ZTYPES[b].ext > 60) delete this.z[b]; if (k) this.bakeZ(this.big, k); this.bossK = k; }
  // Everyone in the squad, with the guns they carry on this mission.
  resetHeroes() { this.hero.reset(); this.heroes.clear(); }
  actor(cls, gun, acc) {
    const key = cls + '|' + gun + '|' + acc; let h = this.heroes.get(key); if (h) return h; const C = 144, E = 41, X = 14, G = [0, 1, 0, 0]; h = { aim: this.cell(this.hero, C, E, heroTorso(cls, gun, acc), G, X), rel: [] };
    for (let i = 1; i <= RELN; i++) h.rel.push(this.cell(this.hero, C, E, heroTorso(cls, gun, acc, 'reload', i / (RELN + 1)), G, X)); this.heroes.set(key, h); return h;
  }
  body(cls) { let h = this.heroes.get(cls); if (h) return h; const G = [0, 1, 0, 0]; h = { legs: [], idle: this.cell(this.hero, 80, 24, heroLegs(cls, 0, true), G), throw: [], down: this.cell(this.hero, 144, 38, heroTorso(cls, null, 0, 'down'), G) }; for (let i = 0; i < LEGN; i++) h.legs.push(this.cell(this.hero, 80, 24, heroLegs(cls, i / LEGN), G)); this.heroes.set(cls, h); return h; }
  thr(cls, gun, acc) { const h = this.body(cls); if (!h.throw.length) for (const t of [.1, .6, 1]) h.throw.push(this.cell(this.hero, 144, 41, heroTorso(cls, gun, acc, 'throw', t), [0, 1, 0, 0], 14)); return h.throw; }
}
function nest() {
  const m = new Mesh(); m.style(5, .9); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 40 * Math.sqrt((i + 2) / 28), s = 11 - r * .12; m.ell(Math.cos(a) * r, Math.sin(a) * r, 16 - r * .3, s + 2, s, s * .8, [0x6b2a30, 0x8a4a48, 0x54202a][i % 3], 10); }
  m.ell(0, 0, 18, 20, 19, 14, 0x7a3038, 16); for (let i = 0; i < 7; i++) { const a = i * .9; m.ell(Math.cos(a) * 15, Math.sin(a) * 15, 25, 5.4, 5.4, 5, 0xc9a94a, 10); } m.ell(0, 0, 32, 8, 8, 4, 0x1a0406, 12); for (let i = 0; i < 10; i++) { const a = i * .628; m.cyl([Math.cos(a) * 8, Math.sin(a) * 8, 31], [Math.cos(a) * 4, Math.sin(a) * 4, 37], 1.5, .2, 0xcfc4a0, 5); }
  for (let i = 0; i < 11; i++) { const a = i * .571 + .2; m.cap([Math.cos(a) * 26, Math.sin(a) * 26, 7], [Math.cos(a + .25) * 46, Math.sin(a + .25) * 46, 2], 4, 1.2, 0x4a1a22, 7); } return m;
}
// ---------------------------------------------------------------- particle sheet: 8x8 cells of 128px
export const P = {}; const names = ['glow', 'smoke0', 'smoke1', 'spark', 'ring', 'flash0', 'flash1', 'streak', 'blood0', 'blood1', 'blood2', 'blood3', 'splat0', 'splat1', 'splat2', 'splat3', 'flame0', 'flame1', 'flame2', 'dot', 'cone', 'arrow', 'cross', 'skull', 'bolt', 'flake', 'chip', 'halo', 'beam', 'shield', 'blob', 'solid', 'd0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'dx', 'dk', 'bang', 'claw', 'drop', 'target'];
names.forEach((n, i) => { P[n] = [(i % 8 + .02) / 8, ((i / 8 | 0) + .02) / 8, .96 / 8, .96 / 8]; });
export function particleSheet() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const at = (n, f) => { const i = names.indexOf(n); g.save(); g.translate(i % 8 * 128 + 64, (i / 8 | 0) * 128 + 64); g.beginPath(); g.rect(-63, -63, 126, 126); g.clip(); f(); g.restore(); };
  const rad = (r, st) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([p, a]) => q.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); };
  const puff = (n, r, a) => { for (let i = 0; i < n; i++) { const t = rnd() * 6.28, d = rnd() * r, s = 12 + rnd() * 22, x = Math.cos(t) * d, y = Math.sin(t) * d, q = g.createRadialGradient(x, y, 0, x, y, s), v = 190 + rnd() * 65 | 0; q.addColorStop(0, `rgba(${v},${v},${v},${a})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); } };
  at('glow', () => rad(62, [[0, 1], [.12, .6], [.35, .2], [.7, .04], [1, 0]])); at('smoke0', () => puff(34, 32, .12)); at('smoke1', () => puff(26, 34, .15)); at('dot', () => rad(60, [[0, 1], [.75, 1], [.9, .4], [1, 0]])); at('halo', () => rad(62, [[0, 0], [.55, 0], [.8, .7], [.92, .5], [1, 0]])); at('ring', () => rad(62, [[0, 0], [.78, 0], [.88, 1], [.93, 1], [1, 0]])); at('blob', () => rad(62, [[0, .85], [.45, .6], [1, 0]])); at('solid', () => { g.fillStyle = '#fff'; g.fillRect(-64, -64, 128, 128); });
  at('spark', () => { g.scale(1, .16); rad(60, [[0, 1], [.3, .8], [1, 0]]); }); at('streak', () => { const q = g.createLinearGradient(-62, 0, 62, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.8, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; for (let y = -62; y < 62; y++) { g.globalAlpha = Math.exp(-((y / 18) ** 2)); g.fillRect(-62, y, 124, 1.2); } }); at('beam', () => { for (let y = -63; y < 63; y++) { g.globalAlpha = Math.exp(-((y / 20) ** 2)); g.fillStyle = '#fff'; g.fillRect(-64, y, 128, 1.2); } });
  for (const f of [0, 1]) at('flash' + f, () => { rad(34, [[0, 1], [.4, .7], [1, 0]]); g.fillStyle = 'rgba(255,255,255,.92)'; const n = f ? 5 : 7; for (let i = 0; i < n; i++) { const a = (f ? [-.5, -.18, 0, .22, .55][i] : [-1.3, -.7, -.3, 0, .28, .74, 1.25][i]), l = [40, 48, 58, 62, 52, 44, 36][i] - f * 6; g.save(); g.rotate(a); g.beginPath(); g.moveTo(-12, -6); g.quadraticCurveTo(l * .5, -7, l, 0); g.quadraticCurveTo(l * .5, 7, -12, 6); g.fill(); g.restore(); } });
  for (let k = 0; k < 4; k++) at('blood' + k, () => { g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = -50 + rnd() * 104, sp = (x + 54) / 104, y = (rnd() - .5) * 78 * sp, r = (1 - sp) * 9 + 1.5 + rnd() * 3.4; g.beginPath(); g.ellipse(x, y, r * (1.4 + sp * 1.6), r, Math.atan2(y, x + 60), 0, 7); g.fill(); } });
  for (let k = 0; k < 4; k++) at('splat' + k, () => { const soft = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.55, `rgba(255,255,255,${a * .75})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; soft(0, 0, 32, .9); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = 12 + rnd() * 20; soft(Math.cos(a) * d, Math.sin(a) * d, 10 + rnd() * 14, .8); } for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, d = 30 + rnd() * 30; soft(Math.cos(a) * d, Math.sin(a) * d, 3 + rnd() * 6, .85); } });
  for (let k = 0; k < 3; k++) at('flame' + k, () => { for (let i = 0; i < 16; i++) { const t = i / 16, x = -34 + t * 80 + (rnd() - .5) * 14, y = (rnd() - .5) * 44 * (1 - t), s = 22 * (1 - t * .7) + 4, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); } });
  at('cone', () => { const q = g.createLinearGradient(-62, 0, 62, 0); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-62, 0); g.lineTo(62, -52); g.lineTo(62, 52); g.fill(); }); at('arrow', () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(50, 0); g.lineTo(-26, -42); g.lineTo(-10, 0); g.lineTo(-26, 42); g.fill(); }); at('cross', () => { g.fillStyle = '#fff'; g.fillRect(-14, -44, 28, 88); g.fillRect(-44, -14, 88, 28); });
  at('bolt', () => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.shadowColor = '#fff'; g.shadowBlur = 14; g.beginPath(); g.moveTo(-64, 0); for (let x = -48; x < 60; x += 16) g.lineTo(x, (rnd() - .5) * 46); g.lineTo(64, 0); g.stroke(); }); at('flake', () => rad(56, [[0, 1], [.4, .75], [1, 0]])); at('chip', () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-40, -14); g.lineTo(10, -30); g.lineTo(42, 4); g.lineTo(-8, 28); g.fill(); }); at('drop', () => { g.scale(1, .1); rad(62, [[0, .9], [1, 0]]); });
  at('shield', () => { rad(63, [[0, .05], [.7, .1], [.92, .55], [.97, .9], [1, 0]]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const cx = x * 17 + (y & 1) * 8.5, cy = y * 15; if (cx * cx + cy * cy > 3000) continue; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * 1.047 + .52; g.lineTo(cx + Math.cos(a) * 9.6, cy + Math.sin(a) * 9.6); } g.stroke(); } });
  at('skull', () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -10, 36, 0, 7); g.fill(); g.fillRect(-20, 14, 40, 26); g.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 15, -6, 10, 0, 7); g.fill(); } g.fillRect(-9, 28, 4, 14); g.fillRect(5, 28, 4, 14); g.beginPath(); g.moveTo(0, 6); g.lineTo(-6, 18); g.lineTo(6, 18); g.fill(); }); at('claw', () => { g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = -1; i <= 1; i++) { g.lineWidth = 9 - Math.abs(i) * 2; g.beginPath(); g.moveTo(-40, i * 24 - 12); g.quadraticCurveTo(4, i * 24 - 22, 44, i * 22 + 16); g.stroke(); } });
  at('target', () => { g.strokeStyle = '#fff'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 50, i * 1.571 + .3, i * 1.571 + 1.27); g.stroke(); } });
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const num = (n, s) => at(n, () => { g.font = '700 116px "Saira Semi Condensed","Arial Narrow",Impact,sans-serif'; g.lineWidth = 16; g.strokeStyle = '#000'; g.strokeText(s, 0, 6); g.fillStyle = '#fff'; g.fillText(s, 0, 6); }); for (let i = 0; i < 10; i++) num('d' + i, '' + i); num('dx', '×'); num('dk', 'k'); num('bang', '!');
  return c;
}
