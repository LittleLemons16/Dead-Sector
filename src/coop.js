// Playing together. The host's phone runs the infected and the mission. Every player's own phone runs their own
// soldier: moving, aiming, shooting and taking damage never wait for the network. Everybody else is replayed.
import { Game } from './game.js';
import * as Link from './link.js';
import { ZED, BOSSR, CLASSES, NADES, TURRETS, wavePay } from './data.js';
import { save, man, eqItems, soldierStats, gunStats } from './items.js';
import { TAU, clamp, damp, rng, lerp, angDiff, turnTo, dist2 } from './util.js';
const { Room, send, fast } = Link, P = Game.prototype, VER = 13, KN = ['bullet', 'blast', 'fire', 'poison', 'shock', 'cold', 'self'], KZ = Object.keys(ZED), HOLD = .11;
const r2 = (v) => Math.round(v * 100) / 100, r0 = (v) => Math.round(v), at = (g, pid) => g.actors.find((a) => a.pid === pid);
const pack = (o) => { const q = {}; for (const k in o) { const v = o[k]; if (v === undefined || v === null || typeof v === 'function' || k === 'sent' || k === 'tgt') continue; q[k] = typeof v === 'number' ? r2(v) : Array.isArray(v) ? v.map((x) => typeof x === 'number' ? r2(x) : x) : v; } return q; };
// ---------------------------------------------------------------- the room
export const Co = { crew: new Map(), on: false, app: null };
const me = () => { const m = man(), E = eqItems(m); return { v: VER, m: { cls: m.cls, lvl: m.lvl, sk: m.sk, nade: m.nade, tur: m.tur, ab: m.ab, ammo: m.ammo, eq: {}, kit: Object.fromEntries(Object.entries(E).filter(([, v]) => v)) } }; };
export const active = () => !!Room.role && Room.state === 'on';
export const names = () => { const L = [[Room.me, man().cls], ...[...Co.crew].map(([p, c]) => [p, c.m.cls])].sort((a, b) => a[0] - b[0]), n = {}; return L.map(([p, c]) => { const w = CLASSES[c].who.split(' ')[0]; n[w] = (n[w] || 0) + 1; return { pid: p, cls: c, me: p === Room.me, n: w + (n[w] > 1 ? ' ' + n[w] : '') }; }); };
const nameOf = (p) => (names().find((q) => q.pid === p) || { n: 'Player' }).n;
// Only let in a soldier this version of the game can actually build
const okMan = (h) => { try { const m = h.m, S = soldierStats(m); if (!CLASSES[m.cls] || !(S.maxHp > 0) || !NADES[m.nade] || !TURRETS[m.tur]) return false; for (const k of ['a', 'b', 'side']) if (m.kit[k]) gunStats(m.kit[k], S); return true; } catch (e) { return false; } };
export function setup(app) {
  Co.app = app; const ui = () => app.ui && app.ui.coInfo && app.ui.coInfo(); Room.on.change = () => { if (!Room.role) { Co.crew.clear(); } ui(); };
  Room.on.join = () => { if (Room.role === 'guest') { Co.sent = JSON.stringify(me()); send(0, ['hello', me()]); } ui(); };
  Room.on.left = (p) => { const n = nameOf(p); Co.crew.delete(p); if (Co.on) gone(app.g, p, n); roster(); ui(); if (!Co.on && app.ui) app.ui.toast(n + ' left the room'); };
  Room.on.lost = () => { Co.crew.clear(); if (Co.on && !app.g.over) P.finish.call(app.g, false, 'Lost the connection to the host'); else if (app.ui && app.state !== 'play') app.ui.toast('The room was closed'); ui(); };
  Room.on.msg = (p, m) => { const f = Array.isArray(m) && LOBBY[m[0]]; if (f) f(p, ...m.slice(1)); else if (Co.on) app.g.netMsg(p, m); };
  addEventListener('pagehide', () => { if (Room.role) close(); });
  Room.on.fast = (p, d) => { if (Co.on) app.g.netFast(p, d); };
}
const roster = () => { if (Room.role === 'host') for (const p of Room.peers.keys()) send(p, ['crew', p, [[0, me()], ...Co.crew].filter(([q]) => q !== p)]); };
// Tell the others when your gear, class or level changed
export const fresh = () => { if (!active()) return; const j = JSON.stringify(me()); if (j === Co.sent) return; Co.sent = j; if (Room.role === 'host') roster(); else send(0, ['hello', me()]); };
const LOBBY = {
  hello(p, h) { if (Room.role !== 'host') return; if (!okMan(h)) return; if (h.v !== VER) { send(p, ['old']); setTimeout(() => Link.kick(p), 400); return; } const nw = !Co.crew.has(p); Co.crew.set(p, h); roster(); Co.app.ui.coInfo(); if (nw) Co.app.ui.toast(nameOf(p) + ' joined'); },
  crew(p, mine, L) { Room.me = mine; Co.crew = new Map(L.filter(([, h]) => okMan(h))); Co.app.ui.coInfo(); },
  old() { Co.app.ui.toast('Your games are different versions. Both of you reload the page.'); },
  start(p, cfg, seed) { if (Room.role === 'guest' && ['menu', 'results'].includes(Co.app.state)) begin(cfg, seed); },
  loaded(p) { if (Co.need) { Co.need.delete(p); } },
  bye(p) { if (Room.role === 'host') { gone(Co.app.g, p, nameOf(p)); } },
};
function gone(g, p, n) { const a = at(g, p); if (Co.need) Co.need.delete(p); if (!a) return; g.actors.splice(g.actors.indexOf(a), 1); g.tur = g.tur.filter((t) => t.a !== a); if (g.over) return; g.say(n + ' left', 'bad'); if (Room.role === 'host') { send(null, ['gone', p]); g.coDown(); } }
export const launch = (cfg) => { if (Co.app.going) return; const seed = 1 + (Math.random() * 1e6 | 0), c = JSON.parse(JSON.stringify(cfg)); roster(); send(null, ['start', c, seed]); Co.need = new Set(Co.crew.keys()); Co.until = performance.now() + 30000; return begin(c, seed); };
function begin(cfg, seed) { off(); const g = Co.app.g; Co.on = true; Co.seed = seed; Co.last = performance.now(); Co.held = false; Co.box = []; g.co = Room.role; Object.assign(g, BOTH, Room.role === 'host' ? HOST : GUEST); g.netInit(); const a = Co.app; a.ui.close && a.ui.close(); document.querySelector('#hq').hidden = true; document.querySelector('#title').hidden = true; return a.start(cfg).then(() => { if (Room.role === 'guest') send(0, ['loaded']); }); }
// Take everything co-op back out of the game
export function off() { const g = Co.app && Co.app.g; if (!g || !g.co) return; for (const k of new Set([...Object.keys(BOTH), ...Object.keys(HOST), ...Object.keys(GUEST)])) delete g[k]; g.co = null; for (const k of FXN) delete g.fx[k]; Co.on = false; Co.need = null; if (g.actors) g.actors = g.actors.filter((a) => !a.net); }
export const quit = () => { if (Room.role === 'guest') send(0, ['bye']); else if (Room.role === 'host' && Co.on && !Co.app.g.over) send(null, ['over', false, 'The host left the mission', 1]); };
export const close = () => { quit(); off(); Link.leave(); };
const FXN = ['blood', 'pool', 'gibs', 'dust', 'sparks', 'chips', 'add'];

// ---------------------------------------------------------------- both sides
const BOTH = {
  netInit() { this.ids = new Map(); this.quiet = 0; this.pub = 0; this.nt = 0; this.pt = 0; this.out = []; this.hits = []; this.st0 = {}; this.src = null; this.snaps = null; this.vt = undefined; this.inZ = this.inH = this.lt = this.nd = this.nh = 0; },
  crewIn() { const at0 = (pid) => this.m.nearFree(this.m.start[0] + [0, -44, 44, 0][pid], this.m.start[1] + [0, 34, 34, 60][pid]); this.actors = [this.p]; this.p.pid = Room.me; [this.p.x, this.p.y] = at0(Room.me); for (const [pid, h] of Co.crew) { const [x, y] = at0(pid), a = this.soldier(h.m, true, x, y, pid); Object.assign(a, { human: false, net: 1, pid, n: nameOf(pid), tx: x, ty: y, nx: x, ny: y, wind: 0, ap: [x, y], on: 0 }); this.actors.push(a); } this.solo = true; this.p.wind = 60; },
  // Both sides lay the mission out with the same dice, so crates, nests and switches are in the same places
  coSetup() { const R = Math.random; this.su = 1; try { Math.random = rng(Co.seed); P.setup.call(this); } finally { Math.random = R; this.su = 0; } this.coReady(); },
  // Somebody else's soldier: glide to where they last said they were and pull the trigger when they do
  upNet(a, dt) {
    const k = 1 - Math.exp(-14 * dt), ox = a.x, oy = a.y; if (dist2(a.x, a.y, a.tx, a.ty) > 220 * 220) { a.x = a.tx; a.y = a.ty; } a.tx += a.vx * dt; a.ty += a.vy * dt; a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k; this.m.collide(a, a.r); a.aim += angDiff(a.aim, a.ta || 0) * (1 - Math.exp(-20 * dt)); const v = Math.hypot(a.x - ox, a.y - oy) / Math.max(dt, .001);
    if (!a.down && v > 12) { let f = Math.atan2(a.y - oy, a.x - ox); const back = Math.abs(angDiff(a.aim, f)) > 1.75; if (back) f += Math.PI; a.face = turnTo(a.face, f, dt * 12); a.legs = (a.legs + (back ? -1 : 1) * v * dt / 62 + 10) % 1; } else { a.legs = 0; a.face = turnTo(a.face, a.aim, dt * 6); }
    const g = this.gun(a); if (!a.rl) { g.ammo = Math.max(g.ammo, g.mag); a.relT = 0; } else if (a.relT <= 0) a.relT = a.relM = g.rel; else a.relT -= dt; if (!a.down && !a.rl) this.trigger(a, a.on ? 1 : 0, dt); a.light = 1;
  },
  aimAt(a, d) { if (a.net) return a.ap; const q = a.ap0 || P.aimAt.call(this, a, d); return q; },
  // What you do is repeated on every other phone
  cast(k, i, f) { const p = this.p, q = P.aimAt.call(this, p, k === 'nade' ? undefined : i ? 220 : 300); p.ap0 = q; const done = f(); p.ap0 = null; if (done) this.tell(['cast', p.pid, k, i, r0(p.x), r0(p.y), r2(p.aim), r0(q[0]), r0(q[1])]); return done; },
  ability(a, k) { return a === this.p ? this.cast('ab', k, () => P.ability.call(this, a, k)) : P.ability.call(this, a, k); },
  throwNade(a) { const n = a.nades; if (a !== this.p) return P.throwNade.call(this, a); this.cast('nade', 0, () => { P.throwNade.call(this, a); return a.nades < n; }); },
  placeTurret(a) { const n = a.turs; if (a !== this.p) return P.placeTurret.call(this, a); this.cast('tur', 0, () => { P.placeTurret.call(this, a); return a.turs < n; }); },
  recast(m) { const [, pid, k, i, x, y, aim, ax, ay] = m, a = at(this, pid); if (!a || !a.net) return; a.x = a.tx = x; a.y = a.ty = y; a.aim = a.ta = aim; a.ap = [ax, ay]; if (k === 'nade') { a.nades = 9; a.thr = 0; P.throwNade.call(this, a); } else if (k === 'tur') { a.turs = 9; P.placeTurret.call(this, a); } else { const b = a.ab[i]; if (b) { b.t = 0; b.ok = true; P.ability.call(this, a, i); } } },
  // Shots of other players are only for show here. Their own phone decides what they hit.
  hurtNest(n, d, x, y) { if (this.src && this.src.net) return; this.nestHit(n, d, x, y); },
  heal(a, v) { if (!a.net) P.heal.call(this, a, v); },
  // Down means down until a friend comes, but the mission goes on while anyone stands
  finish(win, why) { if (this.over) return; if (!win && why === 'You bled out') { this.p.bleed = 1; return; } if (!win && /squad went down|You went down/.test(why)) { if (this.actors.some((a) => !a.down && !away(a, 12))) return; why = 'Everyone went down'; } this.coEnd(win, why); },
  coDown() { if (Room.role === 'host' && !this.over && this.actors.every((a) => a.down || away(a, 12))) this.coEnd(false, 'Everyone went down'); },
  mine() { const p = this.p; return [p.pid, r0(p.x * 4) / 4, r0(p.y * 4) / 4, r0(p.vx), r0(p.vy), r2(p.aim), r2(clamp(p.hp / p.max, 0, 1)), p.cur, (p.trig ? 1 : 0) | (p.down ? 2 : 0) | (p.relT > 0 ? 4 : 0) | (p.over > 0 ? 8 : 0) | (p.stam > 0 ? 16 : 0) | (p.inv > 0 ? 32 : 0) | (p.shd > 0 ? 64 : 0), r2(p.rev)]; },
  theirs(m) { const a = at(this, m[0]); if (!a || !a.net) return; const w = a.down; a.tx = m[1]; a.ty = m[2]; a.vx = m[3]; a.vy = m[4]; a.ta = m[5]; a.hp = m[6] * a.max; if (a.cur !== m[7] && a.guns[m[7]]) { a.cur = m[7]; a.burst = 0; a.spin = 0; } const f = m[8]; a.on = f & 1; a.down = f & 2 ? 1 : 0; a.rl = f & 4 ? 1 : 0; a.over = f & 8 ? .3 : 0; a.stam = f & 16 ? .3 : 0; a.inv = f & 32 ? .3 : 0; a.shd = f & 64 ? 1 : 0; a.rev = m[9]; a.heard = performance.now(); if (a.down && !w) { this.sfx('down', a, .9); this.fx.pool(a.x, a.y, 1.1); this.say(a.n + ' is down. Stand next to them', 'bad'); } else if (!a.down && w) { this.sfx('heal', a, .8); this.say(a.n + ' is up', 'good'); } if (a.down) this.coDown(); },
};

// Somebody who has gone quiet, for example to answer a call, does not hold up the others
const away = (a, s) => a.net && a.heard && performance.now() - a.heard > s * 1000;
// ---------------------------------------------------------------- the host
const wrapFx = (g) => { for (const k of FXN) { const f = Object.getPrototypeOf(g.fx)[k]; g.fx[k] = function (...a) { if (g.pub && !g.quiet && (k !== 'add' || a[0] === 'ring' || a[0] === 'claw') && g.out.length < 90) g.out.push(['fx', k, a.map((v) => typeof v === 'number' ? r2(v) : v)]); return f.apply(this, a); }; } };
const open = (g, f) => { g.pub++; try { f(); } finally { g.pub--; } };
const HOST = {
  crew() { return this.actors.filter((a) => !a.down && !away(a, 4)); },
  tell(m) { send(null, m); }, nestHit(n, d, x, y) { P.hurtNest.call(this, n, d, x, y); },
  coReady() { for (const z of this.zeds) this.ids.set(z.id, z); wrapFx(this); },
  coEnd(win, why) { P.finish.call(this, win, why); send(null, ['over', this.over.win, this.over.why]); },
  spawn(k, x, y, o = {}) { const n = this.actors.length - 1, z = P.spawn.call(this, k, x, y, { ...o, hp: (o.hp || 1) * (1 + .6 * n) }); this.ids.set(z.id, z); return z; },
  spot(lo, hi) { let s; for (let i = 0; i < 9; i++) { s = P.spot.call(this, lo, hi); if (s[2] || !this.actors.some((a) => a.net && Math.abs(a.x - s[0]) < 440 && Math.abs(a.y - s[1]) < 270)) break; } return s; },
  director(dt) { const n = this.actors.length - 1; P.director.call(this, dt * (1 + .2 * n)); },
  hit(z, dmg, o) { if (o.a && o.a.net && !(o.dot && this.inZ)) { if (o.kind === 'bullet' && z.hp > 0) { z.fl = 1; if (Math.random() < .5) this.fx.blood(o.hx || z.x, o.hy || z.y, Math.atan2(o.dy || 0, o.dx || 1), .7, ZED[z.k].goo); } return false; } return P.hit.call(this, z, dmg, o); },
  dot(z, k, t, a, g) { if (!a || !a.net || this.nh) P.dot.call(this, z, k, t, a, g); },
  hitThing(t, d, s) { if (this.src && this.src.net || !t || t.dead) return; P.hitThing.call(this, t, d, s); if (t.dead) this.out.push(['smash', t.id]); },
  hurt(a, d, x, y, dot) { if (!a.net) return P.hurt.call(this, a, d, x, y, dot); if (this.quiet || a.down || this.over || a.inv > 0) return; send(a.pid, ['hurt', r2(d), r0(x), r0(y), dot ? 1 : 0]); a.hitT = 0; a.flash = 1; },
  up(a, f) { if (a.net) send(a.pid, ['up', f || .4]); else P.up.call(this, a, f); },
  // Things the infected and the mission do are sent out. What follows from a shot is worked out on each phone.
  upZeds(dt) { const N = this.actors.filter((a) => a.net), w = N.map((a) => [a.x, a.y, a.vx, a.vy, a.slowT || 0]); this.src = null; this.inZ = 1; open(this, () => P.upZeds.call(this, dt)); this.inZ = 0; N.forEach((a, i) => { const q = w[i], d = a.dl || (a.dl = [0, 0, 0, 0, 0]); d[0] += a.x - q[0]; d[1] += a.y - q[1]; d[2] += a.vx - q[2]; d[3] += a.vy - q[3]; if ((a.slowT || 0) > q[4]) d[4] = a.slowT; a.tx += a.x - q[0]; a.ty += a.y - q[1]; a.vx = q[2]; a.vy = q[3]; }); },
  upMission(dt) { this.src = null; open(this, () => P.upMission.call(this, dt)); }, upEvents(dt) { open(this, () => P.upEvents.call(this, dt)); }, upWarns(dt) { this.src = null; open(this, () => P.upWarns.call(this, dt)); },
  upShots(dt) { this.scan(); this.quiet++; P.upShots.call(this, dt); this.quiet--; for (const h of this.haz) if (!h.a && h.k === 'acid') h.sent = 1; }, upHaz(dt) { this.quiet++; P.upHaz.call(this, dt); this.quiet--; },
  scan() { for (const s of this.shots) if (!s.sent) { s.sent = 1; if (!s.a) this.out.push(['shot', pack(s)]); } for (const h of this.haz) if (!h.sent) { h.sent = 1; if (!h.a) this.out.push(['haz', pack(h)]); else if (h.a === this.p && h.k === 'fire' && h.r === 60) this.out.push(['haz', { ...pack({ ...h, a: null }), own: 1 }]); } for (const s of this.spikes) if (!s.sent) { s.sent = 1; this.out.push(['spike', r0(s.x), r0(s.y), s.t]); } },
  upTurrets(dt) { const L = this.tur.slice(); P.upTurrets.call(this, dt); for (const t of L) if (t.t > .1 && !this.tur.includes(t)) this.out.push(['turx', t.a.pid, r0(t.x), r0(t.y)]); },
  warnAt(x, y, r, t, f) { P.warnAt.call(this, x, y, r, t, f); this.out.push(['warn', r0(x), r0(y), r, r2(t)]); },
  explode(x, y, R, d, o = {}) { if (o.hurt && !this.quiet) this.out.push(['boom', r0(x), r0(y), R, o.small ? 1 : 0, o.col || 0]); const s = this.pub; this.pub = 0; P.explode.call(this, x, y, R, d, o); this.pub = s; },
  drop(k, x, y, o) { P.drop.call(this, k, x, y, o); if (!this.lt) this.out.push(['drop', k, r0(x), r0(y), o ? pack(o) : 0]); },
  spoils(x, y, br = 0) { this.lt = 1; P.spoils.call(this, x, y, br); this.lt = 0; this.out.push(['spoils', r0(x), r0(y), br]); },
  kill(z, o) { const g = o.g && o.a && o.a.guns ? o.a.guns.indexOf(o.g) : -1; this.out.push(['kill', z.id, o.a && o.a.guns ? o.a.pid : -1, KN.indexOf(o.kind), r2(o.dx || 0), r2(o.dy || 0), o.crit ? 1 : 0, r2(clamp(o.over || 0, 0, 9)), g, o.tur ? 1 : 0]); this.ids.delete(z.id); this.quiet++; const p = this.pub; this.pub = 0; P.kill.call(this, z, o); this.pub = p; this.quiet--; },
  say(t, k) { P.say.call(this, t, k); if (this.pub && !this.quiet) this.out.push(['say', t, k || '']); }, radio(w, t) { P.radio.call(this, w, t); this.out.push(['radio', w, t]); },
  sfx(n, o, v, r, g) { P.sfx.call(this, n, o, v, r, g); if (this.pub && !this.quiet && this.out.length < 60) this.out.push(['sfx', n, r0(o.x), r0(o.y), r2(v === undefined ? 1 : v), r2(r || 1), g || 0]); },
  update(dt) {
    this.stop = 0; if (Co.need && (Co.need.size && performance.now() < Co.until)) { Co.held = true; return; } if (Co.held) { Co.held = false; } Co.need = null; P.update.call(this, dt); this.stop = 0; this.scan();
    for (const e of this.ev) if (!e.sent) { e.sent = 1; if (e.k === 'wave' || e.k === 'rush' || e.k === 'phase' || e.k === 'perk' || e.k === 'clear') this.out.push(['ev', e]); } this.nt -= dt; if (this.nt > 0) return; this.nt = 1 / 15; const nw = []; for (const z of this.zeds) if (!z.sent) { z.sent = 1; nw.push([z.id, KZ.indexOf(z.k), z.v, r2(z.s), r0(z.max), r2(z.r), z.mk || 0, r2(z.dmg), r0(z.x), r0(z.y), z.cantor ? 1 : 0, z.base ? z.base.id : 0, z.br || 0]); } if (nw.length) send(null, ['new', nw]); if (this.out.length) { for (let i = 0; i < this.out.length; i += 60) send(null, ['ev+', this.out.slice(i, i + 60)]); this.out = []; }
    for (const a of this.actors) if (a.net && a.dl) { const d = a.dl; if (Math.abs(d[0]) + Math.abs(d[1]) > .5 || Math.abs(d[2]) + Math.abs(d[3]) > 4 || d[4]) { send(a.pid, ['push', ...d.map(r2)]); a.dl = null; } }
    fast(null, this.snap()); if ((this.pt = (this.pt || 0) - 1) <= 0) { for (const a of this.actors) if (away(a, 30)) Link.kick(a.pid); if (this.p.down) this.coDown(); this.pt = 3; this.share(); }
  },
  // Where every infected is, twelve bytes each
  snap() {
    const L = this.zeds, X = []; const b = new ArrayBuffer(8 + L.length * 12), v = new DataView(b); v.setUint8(0, 1); v.setUint16(2, L.length); v.setFloat32(4, this.t); let o = 8; for (const z of L) {
      v.setUint16(o, z.id & 65535); v.setUint16(o + 2, clamp(z.x * 8, 0, 65535)); v.setUint16(o + 4, clamp(z.y * 8, 0, 65535)); v.setUint8(o + 6, ((z.face % TAU + TAU) % TAU) / TAU * 255); v.setUint8(o + 7, Math.ceil(clamp(z.hp / z.max, 0, 1) * 255)); v.setUint8(o + 8, (z.awake ? 1 : 0) | (z.frozen > 0 ? 2 : 0) | (z.burn > 0 ? 4 : 0) | (z.dotT > 0 ? 8 : 0) | (z.stun > 0 ? 16 : 0) | (z.chill > .3 ? 32 : 0) | (z.atkT > 0 ? 64 : 0) | (z.rage > 0 ? 128 : 0)); v.setUint8(o + 9, z.atkT > 0 ? clamp(z.atkT / z.atkM, 0, 1) * 255 : 0); v.setUint8(o + 10, clamp(z.rise, 0, 2) * 127); v.setUint8(o + 11, ZED[z.k].sh ? z.sh > 0 ? 255 : 254 : clamp(z.al, 0, 1) * 255); o += 12;
      const D = ZED[z.k]; if (z.st !== 'chase' || D.boss || z === this.bossZ || z.hop || z.dv || z.atkT > 0 && z.k === 'limb') X.push([z.id, z.st, r2(z.stT), r2(z.ta || 0), r0(z.hop || 0), r2(z.puff || 1), r0(z.hx || 0), r0(z.hy || 0), r2(Math.max(0, (z.vul || 0) - this.t)), z.ph, z.dv ? 1 + (z.dv.p || 0) : 0, z.guard ? z.guard.filter((q) => q.hp > 0).map((q) => q.id) : 0, z.hk ? z.hk.guns ? z.hk.pid : -1 : -9, r2(z.atkM), r2(z.hp / z.max), z === this.bossZ ? 1 : 0]); else if (z.vul > this.t) X.push([z.id, 'chase', 0, 0, 0, 1, 0, 0, r2(z.vul - this.t), 0, 0, 0, -9, r2(z.atkM), r2(z.hp / z.max), 0]);
    }
    const s = new TextEncoder().encode(JSON.stringify({ x: X, p: this.actors.map((a) => a === this.p ? this.mine() : a.pm).filter(Boolean) })), all = new Uint8Array(b.byteLength + s.length); all.set(new Uint8Array(b)); all.set(s, b.byteLength); return all.buffer;
  },
  // The slower things, only when they change
  share() {
    const c = this.core, s = this.sup, S = {
      a: this.acts.map((q) => [r2(q.t), q.done ? 1 : 0]), h: this.caches.map((q) => [r2(q.t), q.open]), n: this.nests.map((q) => [r0(q.x), r0(q.y), r2(q.hp / q.max)]), c: c ? [c.k, r0(c.x), r0(c.y), r2(c.a || 0), r0(c.hp), r0(c.max), r2(c.stop || 0), c.hold ? 1 : 0, c.i || 0, c.r] : 0, s: s ? [r0(s.x), r0(s.y), s.st, r2(s.t), r2(s.k), r2(s.r)] : 0,
      v: this.civ.map((q) => [r0(q.x), r0(q.y), q.st, r2(q.face), r2(q.hp / q.max), r2(q.rev), r0(q.bleed), r2(q.t), q.mv ? 1 : 0]), e: [this.exitOn ? 1 : 0, r2(this.exT || 0)], k: [r2(this.clock), this.stage, this.wave, r0(this.rest || 0), this.wleft || 0, this.we || 0, r0(this.storm), this.lvl, this.bossZ ? 0 : 1, this.dkL ? 1 : 0, r0(this.slowT > 0 ? this.slowT : 0)],
    }; const o = {}; let n = 0; for (const k in S) { const j = JSON.stringify(S[k]); if (this.st0[k] !== j) { this.st0[k] = j; o[k] = S[k]; n++; } } if (n) send(null, ['st', o]);
  },
  netFast(pid, d) { let m; try { m = JSON.parse(d); } catch (e) { return; } if (m[0] !== pid) return; const a = at(this, pid); if (a) { a.pm = m; this.theirs(m); } },
  netMsg(pid, m) {
    const a = at(this, pid); if (!a) return; if (m[0] === 'cast' && m[1] === pid) { this.recast(m); for (const p of Room.peers.keys()) if (p !== pid) send(p, m); } else if (m[0] === 'hits') { if (!this.over) for (const h of m[1]) this.netHit(a, h); } else if (m[0] === 'cold') { for (const z of this.near(m[1], m[2], 560)) if (z.hp > 0 && z.rise <= .5) z.frozen = Math.max(z.frozen, ZED[z.k].boss ? 1.6 : ZED[z.k].elite ? 3 : 5); } else if (m[0] === 'thing') { this.src = null; const t = this.m.things[m[1]]; if (t) this.hitThing(t, m[2]); } else if (m[0] === 'nest') { this.src = null; const n = this.nests.find((q) => dist2(q.x, q.y, m[1], m[2]) < 60 * 60); if (n) P.hurtNest.call(this, n, m[3], m[4], m[5]); }
  },
  netHit(a, h) {
    const [id, d, k, dx, dy, gi, kx, ky, stun, frz, chill, shv, pin, crit, burn, dot, tur] = h, z = this.ids.get(id); if (!z || z.hp <= 0 || z.guard || !(d >= 0)) return; if (!z.awake) this.wake(z); if (!tur) this.anger(z, a); z.hp -= d; z.last = this.t; z.by = a; z.fl = 1; z.kx += kx; z.ky += ky; if (stun) z.stun = Math.max(z.stun, stun); if (frz) z.frozen = Math.max(z.frozen, frz); z.chill = Math.max(z.chill, chill); if (shv) { z.shT = this.t + 3; z.shV = shv; } if (pin) { z.pin = 1; z.pinV = pin; }
    this.nh = 1; const g = a.guns[gi] || null, dg = tur ? null : g; if (burn) this.dot(z, 'burn', burn, a, dg); if (dot) this.dot(z, 'venom', dot, a, dg); this.nh = 0; if (g && k === 0 && !ZED[z.k].elite && !ZED[z.k].boss) z.stg = this.t + .12; if (z.hp <= 0) this.kill(z, { a, g, dx, dy, kind: KN[k] || 'bullet', crit, over: -z.hp / z.max, tur });
  },
};

// ---------------------------------------------------------------- the guests
const NO = () => { };
const GUEST = {
  tell(m) { send(0, m); }, boost(k) { P.boost.call(this, k); if (k === 'cold') send(0, ['cold', r0(this.p.x), r0(this.p.y)]); }, coReady() { this.zeds = []; this.ids.clear(); this.bossZ = null; this.core = this.cfg.type === 'escort' ? this.core : null; this.snaps = []; this.q0 = null; },
  nestHit(n, d, x, y) { if (this.src === this.p) { n.fl = 1; if (this.fx.showNums) this.fx.num(n.x, n.y - 20, d); this.fx.blood(x, y, 0, .8); this.sfx('hit', n, .4, .6, .05); send(0, ['nest', r0(n.x), r0(n.y), r0(d), r0(x), r0(y)]); } },
  spawn(...a) { return this.su ? P.spawn.apply(this, a) : undefined; }, pack(n, o) { if (this.su) P.pack.call(this, n, o); },
  coEnd: NO, director: NO, elite: NO, onKill: NO, hurtCiv: NO, hurtCore: NO, wake: NO, upCiv: NO, noise: NO, callSupply: NO, warnAt: NO,
  drop(k, x, y, o) { if (this.nd) P.drop.call(this, k, x, y, o); }, spoils: NO,
  hurt(a, d, x, y, dot) { if (a === this.p) P.hurt.call(this, a, d, x, y, dot); }, up(a, f) { if (a === this.p) P.up.call(this, a, f); },
  hitThing(t, d, s) { if (this.src !== this.p || !t || t.dead) return; t.fl = 1; send(0, ['thing', t.id, r0(d)]); void s; },
  hit(z, dmg, o) {
    const mine = o.a === this.p; if (!mine) { if (o.a && o.kind === 'bullet' && z.hp > 0) { z.fl = 1; if (Math.random() < .5) this.fx.blood(o.hx || z.x, o.hy || z.y, Math.atan2(o.dy || 0, o.dx || 1), .7, ZED[z.k].goo); } return false; } if (z.hp <= 0) return false;
    const h = z.hp, w = [z.kx, z.ky], f0 = z.frozen; z.stun = Math.min(z.stun, 0); z.pin = 0; this.b1 = this.b2 = 0; this.inH = 1; const r = P.hit.call(this, z, dmg, o), d = h - z.hp; this.inH = 0; if (d <= 0) return r; const g = o.g ? this.p.guns.indexOf(o.g) : -1; this.hits.push([z.id, r2(d), KN.indexOf(o.kind), r2(o.dx || 0), r2(o.dy || 0), g, r0(z.kx - w[0]), r0(z.ky - w[1]), r2(Math.max(0, z.stun)), z.frozen > f0 ? r2(z.frozen) : 0, r2(z.chill), r2(z.shT > this.t ? z.shV || 0 : 0), z.pin ? r2(z.pinV || 0) : 0, z.pk ? 1 : 0, r2(this.b1), r2(this.b2), o.tur ? 1 : 0]); z.kx = w[0]; z.ky = w[1]; if (z.hp <= 0) { z.hp = 0; z.fell = this.t; } return r;
  },
  dot(z, k, t, a) { if (a !== this.p || z.hp <= 0) return; if (!this.inH) { this.hits.push([z.id, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, 0, k === 'burn' ? r2(t) : 0, k === 'burn' ? 0 : r2(t), 0]); if (k === 'burn') z.burn = 1; else z.dotT = 1; return; } if (k === 'burn') { this.b1 += t; z.burn = 1; } else { this.b2 += t; z.dotT = 1; } },
  kill(z, o) { z.pk = o.crit; }, // only a guess until the host says so
  fallen(m) {
    const [, id, pid, k, dx, dy, crit, over, gi, tur] = m, z = this.ids.get(id); if (!z) return; this.ids.delete(id); const a = at(this, pid), w = this.later, hz = this.haz.length; z.hp = 0; this.later = (t, f) => { if (!ZED[z.k].boss) w.call(this, t, f); }; if (z === this.bossZ) this.bossZ = null; P.kill.call(this, z, { a, g: a && a.guns[gi] || undefined, kind: KN[k], dx, dy, crit, over, tur }); delete this.later; for (let i = this.haz.length; i-- > hz;) if (!this.haz[i].a) this.haz.splice(i, 1); this.warn = this.warn.filter((q) => q.net || q.ok);
  },
  // The infected are shown a tenth of a second behind, gliding between the last two reports
  upZeds(dt) {
    if (this.slowT > 0) dt /= .3; const S = this.snaps, now = this.t; let near = 0; const Z = this.zeds; this.zeds = []; P.upZeds.call(this, dt); this.zeds = Z; if (S.length) { const want = S[S.length - 1].t - HOLD + (now - S[S.length - 1].at); this.vt = this.vt === undefined || Math.abs(this.vt - want) > .5 ? want : this.vt + dt + (want - this.vt) * .05; while (S.length > 2 && S[1].t <= this.vt) S.shift(); }
    const A = S[0], B = S[1] || A; if (!A) return; const k = B === A ? 1 : clamp((this.vt - A.t) / Math.max(.001, B.t - A.t), 0, 1.35), p = this.p; for (let i = Z.length; i--;) {
      const z = Z[i], b = B.m.get(z.id), a = A.m.get(z.id) || b; if (!this.ids.has(z.id)) { Z.splice(i, 1); continue; } if (!b) { z.miss = (z.miss || 0) + dt; if (z.miss > 1) { this.ids.delete(z.id); Z.splice(i, 1); } continue; } z.miss = 0; const ox = z.x, oy = z.y, far = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 160; z.x = far ? b[0] : lerp(a[0], b[0], k); z.y = far ? b[1] : lerp(a[1], b[1], k); z.vx = (z.x - ox) / Math.max(dt, .001); z.vy = (z.y - oy) / Math.max(dt, .001); z.face += angDiff(z.face, b[2]) * Math.min(1, dt * 12);
      if (z.seen !== B.t) { z.seen = B.t; if (z.hp > 0 || now - (z.fell || 0) > .7) z.hp = b[3] / 255 * z.max; const f = b[4]; z.awake = f & 1; z.frozen = f & 2 ? .3 : 0; z.burn = f & 4 ? .3 : 0; z.dotT = f & 8 ? .3 : 0; z.stun = f & 16 ? .2 : 0; z.chill = f & 32 ? .5 : 0; z.rage = f & 128 ? .3 : 0; z.al = b[7] / 255; if (ZED[z.k].sh) { const up = b[7] === 255 ? 1 : 0; if (z.sh > 0 && !up && z.awake) this.bare(z); z.sh = up; z.al = 1; } }
      z.rise = lerp(a[6], b[6], clamp(k, 0, 1)); z.atkT = b[5] ? lerp(a[5] || b[5], b[5], clamp(k, 0, 1)) * z.atkM : 0; z.fl = Math.max(0, z.fl - dt * 9); const D = ZED[z.k], v = Math.hypot(z.vx, z.vy); if (v > 6 && v < 900) z.an = (z.an + v * dt / (z.k === 'runner' || z.k === 'stalker' ? 70 : D.boss ? 118 : D.r > 25 ? 78 : 46)) % 1; if (!D.spd) z.an = (z.an + dt * .3) % 1; if (z.st !== 'chase') z.stT -= dt; if (Math.hypot(z.x - p.x, z.y - p.y) < 420) near++;
      for (const q of this.actors) if (q === p && !p.down && !this.over && z.rise <= 0 && z.hp > 0) { const dx = z.x - p.x, dy = z.y - p.y, r = z.r + p.r - 6, d = dx * dx + dy * dy; if (d < r * r && z.r > 25) { const l = Math.sqrt(d) || 1; p.x -= dx / l * (r - l) * .4; p.y -= dy / l * (r - l) * .4; } }
    } this.danger = clamp(near / 26 + (this.bossZ ? .6 : 0), 0, 1);
  },
  upEvents(dt) { for (const k in this.bst) { const b = this.bst[k]; if (b.t > 0 && (b.t -= dt) <= 0) this.sfx('down', this.p, .3, 1.6); } const s = this.sup; if (s) { s.t += dt; if (s.st === 0) s.z = clamp((4.6 - s.t) / 2.3, 0, 1); else s.z = 0; if (s.st < 2 && Math.random() < dt * 9 && Math.abs(s.x - this.cam.x) < 700 && Math.abs(s.y - this.cam.y) < 500) this.fx.add('smoke' + (Math.random() * 2 | 0), s.x + 26, s.y - 16, 16, 18, -40, 34, 1.7, 12, 62, .2, .45, .75, .3, 0, 1, 1); } },
  upMission(dt) {
    for (let i = this.lat.length; i--;) if ((this.lat[i].t -= dt) <= 0) { const f = this.lat.splice(i, 1)[0].f; f(); } for (let i = this.spikes.length; i--;) if ((this.spikes[i].t -= dt) <= 0) this.spikes.splice(i, 1); if (this.over) return; const p = this.p, e = this.r.env, near = (x, y, r) => !p.down && dist2(p.x, p.y, x, y) < r * r; this.storm = Math.max(0, this.storm - dt); if (this.storm > 0) e.fog[0] = damp(e.fog[0], .8, 1.5, dt); else if (e.fog[0] > this.fog0 + .002) e.fog[0] = damp(e.fog[0], this.fog0, 1, dt);
    this.use = null; for (const a of this.acts) if (!a.done && near(a.x, a.y, 62)) this.use = { x: a.x, y: a.y, k: a.t / a.dur, l: a.label }; for (const c of this.caches) if (!c.open && near(c.x, c.y, 46)) this.use = { x: c.x, y: c.y, k: c.t / c.dur, l: 'Open the cache' }; for (const c of this.civ) { c.fl = Math.max(0, c.fl - dt * 6); if (c.gx !== undefined) { const w = 1 - Math.exp(-9 * dt), dx = (c.gx - c.x) * w, dy = (c.gy - c.y) * w; c.x += dx; c.y += dy; if (c.mv) c.an = (c.an + Math.hypot(dx, dy) / 60) % 1; else c.an = 0; } if (c.st === 'hide' && near(c.x, c.y, 54)) this.use = { x: c.x, y: c.y, k: c.t / 1.8, l: `Get ${c.n} moving` }; if (c.st === 'down' && near(c.x, c.y, 48)) this.use = { x: c.x, y: c.y, k: c.rev, l: `Helping ${c.n} up` }; } const s = this.sup; if (s && s.st === 1 && near(s.x, s.y, 60)) this.use = { x: s.x, y: s.y, k: s.k / 3.4, l: 'Opening the supply drop' };
    if (this.exitOn && near(...this.m.exit, 170)) this.use = { x: this.m.exit[0], y: this.m.exit[1], k: this.exT / 2, l: this.crew().every((a) => dist2(a.x, a.y, ...this.m.exit) < 170 * 170) ? 'Leaving' : 'Waiting for the others' }; for (const n of this.nests) n.fl = Math.max(0, n.fl - dt * 6); const c = this.core; if (c && c.gx !== undefined) { const w = 1 - Math.exp(-6 * dt); c.x += (c.gx - c.x) * w; c.y += (c.gy - c.y) * w; c.a = turnTo(c.a, c.ga, dt * 2.4); c.fl = Math.max(0, (c.fl || 0) - dt * 5); } if (this.clock || this.cfg.type === 'hold' && c) this.clock += dt; if (c && c.stop > 0) c.stop -= dt; if (this.rest > 0) this.rest -= dt;
    if (this.cfg.week === 'arms' && p.nades < p.nadeM && (this.bigT = (this.bigT || 12) - dt) <= 0) { this.bigT = 12; p.nades++; }
    this.goalT = (this.goalT || 0) - dt; if (this.goalT <= 0) { this.goalT = .25; this.goalStep(); this.guide(); }
  },
  update(dt) {
    this.stop = 0; const q = performance.now() - Co.last; if (!this.snaps || !this.snaps.length) { Co.held = true; if (q > 45000 && !this.over) P.finish.call(this, false, 'The host never started'); if (!this.over) return; } else if (q > 2500 && !this.over) { Co.held = true; this.p.trig = 0; if (q > 20000) P.finish.call(this, false, 'Lost the connection to the host'); return; } Co.held = false; P.update.call(this, dt); this.stop = 0; this.pt -= dt; if (this.pt > 0) return; this.pt = 1 / 20; fast(0, JSON.stringify(this.mine())); if (this.hits.length) { const L = this.hits.splice(0); for (let i = 0; i < L.length; i += 120) send(0, ['hits', L.slice(i, i + 120)]); }
  },
  netFast(pid, d) {
    if (!(d instanceof ArrayBuffer) || d.byteLength < 8) return; const v = new DataView(d), n = v.getUint16(2), t = v.getFloat32(4), m = new Map(); if (8 + n * 12 > d.byteLength) return; Co.last = performance.now(); const S = this.snaps; if (!S) return; if (S.length && t <= S[S.length - 1].t) return; let o = 8; for (let i = 0; i < n; i++, o += 12) m.set(v.getUint16(o), [v.getUint16(o + 2) / 8, v.getUint16(o + 4) / 8, v.getUint8(o + 6) / 255 * TAU, v.getUint8(o + 7), v.getUint8(o + 8), v.getUint8(o + 9) / 255, v.getUint8(o + 10) / 127, v.getUint8(o + 11)]); S.push({ t, m, at: this.t }); if (S.length > 12) S.shift();
    let J; try { J = JSON.parse(new TextDecoder().decode(new Uint8Array(d, o))); } catch (e) { return; } for (const p of J.p) this.theirs(p); const sp = new Set(); for (const x of J.x) { const z = this.ids.get(x[0]); if (!z) continue; sp.add(z.id); [, z.st, z.stT, z.ta, z.hop, z.puff, z.hx, z.hy] = x; z.vul = x[8] ? this.t + x[8] : 0; z.ph = x[9]; z.dv = x[10] ? { p: x[10] - 1, t: 1 } : null; z.guard = x[11] ? x[11].map((i) => this.ids.get(i)).filter(Boolean) : null; z.hk = x[12] === -9 ? null : at(this, x[12]) || null; z.atkM = x[13]; if (z.hp > 0) z.hp = Math.max(1e-3, x[14] * z.max); if (x[15]) { this.bossZ = z; z.met = 1; if (!ZED[z.k].boss) z.end = 1; } } for (const z of this.zeds) if (!sp.has(z.id) && z.st !== 'chase') { z.st = 'chase'; z.hop = 0; z.puff = 1; z.hk = null; z.dv = null; z.vul = 0; }
  },
  netMsg(pid, m) {
    if (m[0] === 'ev+') { for (const e of m[1]) this.netEv(e); return; } if (m[0] === 'new') { for (const q of m[1]) { const k = KZ[q[1]]; if (!k || this.ids.has(q[0])) continue; const z = P.spawn.call(this, k, q[8], q[9], { set: { br: BOSSR[q[12]] ? q[12] : 0, id: q[0], v: q[2], s: q[3], max: q[4], hp: q[4], r: q[5], mk: q[6] || undefined, dmg: q[7], x: q[8], y: q[9], cantor: q[10] ? 1 : undefined, base: q[11] ? this.ids.get(q[11]) || { hp: 1 } : undefined } }); if (!q[6]) z.mk = undefined; this.ids.set(z.id, z); } return; }
    if (m[0] === 'hurt') { if (!this.over) P.hurt.call(this, this.p, m[1], m[2], m[3], m[4]); } else if (m[0] === 'push') { const p = this.p; if (!p.down) { p.x += clamp(m[1], -80, 80); p.y += clamp(m[2], -80, 80); p.vx += m[3]; p.vy += m[4]; if (m[5]) p.slowT = m[5]; this.m.collide(p, p.r); } } else if (m[0] === 'up') { if (this.p.down) P.up.call(this, this.p, m[1]); } else if (m[0] === 'cast') this.recast(m); else if (m[0] === 'over') { if (!this.over) { P.finish.call(this, m[1], m[2]); if (m[3]) this.over.safe = 1; } } else if (m[0] === 'gone') { const a = at(this, m[1]); if (a && a.net) { this.actors.splice(this.actors.indexOf(a), 1); this.tur = this.tur.filter((t) => t.a !== a); this.say(a.n + ' left', 'bad'); } } else if (m[0] === 'st') this.netState(m[1]);
  },
  netEv(e) {
    const p = this.p; switch (e[0]) {
      case 'kill': return this.fallen(e); case 'fx': if (FXN.includes(e[1])) this.fx[e[1]](...e[2]); return; case 'sfx': return P.sfx.call(this, e[1], { x: e[2], y: e[3] }, e[4], e[5], e[6]); case 'say': return P.say.call(this, e[1], e[2]); case 'radio': return P.radio.call(this, e[1], e[2]);
      case 'shot': { const s = e[1]; if (s.k === 'wave') s.hit = []; this.shots.push(s); return; } case 'haz': { const h = e[1]; if (h.own) { h.a = this.actors.find((a) => a.net) || p; } this.haz.push(h); return; } case 'spike': this.spikes.push({ x: e[1], y: e[2], t: e[3] }); return; case 'warn': this.warn.push({ x: e[1], y: e[2], r: e[3], t: e[4], max: e[4], f: NO, net: 1 }); return;
      case 'boom': this.src = null; if (e[4]) { this.fx.boom(e[1], e[2], e[3] * .55, e[5] || undefined); P.sfx.call(this, 'boom2', { x: e[1], y: e[2] }, .35, 1.5, .06); } else { this.fx.boom(e[1], e[2], e[3] * .72, e[5] || undefined); P.sfx.call(this, 'boom', { x: e[1], y: e[2] }, 1, 1, .04); this.shake(clamp(9 - Math.hypot(e[1] - this.cam.x, e[2] - this.cam.y) / 70, 0, 8)); } return;
      case 'drop': this.nd = 1; P.drop.call(this, e[1], e[2], e[3], e[4] || undefined); this.nd = 0; return; case 'spoils': this.nd = 1; P.spoils.call(this, e[1], e[2], BOSSR[e[3]] ? e[3] : 0); this.nd = 0; return;
      case 'turx': { const t = this.tur.find((q) => q.a.pid === e[1] && dist2(q.x, q.y, e[2], e[3]) < 900); if (t) t.hp = 0; return; }
      case 'smash': { const t = this.m.things[e[1]]; if (t && !t.dead) { this.m.smash(t); this.dirtyAO = 1; this.fx.chips(t.x, t.y, [.5, .38, .24], 16); this.fx.dust(t.x, t.y, 6, [.5, .45, .38], 1.3); P.sfx.call(this, 'smash', t, .8); } return; }
      case 'ev': { const v = e[1]; if (v.k === 'phase') return P.onPhase.call(this, { k: '' }, v.ph); if (v.k === 'wave') { this.wave = v.n; if (v.n > 1) this.haul.cr += wavePay(v.n - 1); } if (v.k === 'clear') { p.nades = Math.min(p.nadeM + 2, p.nades + 1); this.mile(this.wave); } if (v.k === 'rush') this.bossIn(v.b); this.ev.push(v); }
    }
  },
  netState(S) {
    if (S.a) S.a.forEach(([t, d], i) => { const a = this.acts[i]; if (!a) return; a.t = t; if (d && !a.done) { a.done = 1; a.lamp.c = this.cfg.type === 'hold' ? [1.3, 1.2, .95] : [.45, 1.3, .8]; a.lamp.fl = 0; if (this.cfg.type === 'hold') a.lamp.r = 420; } }); if (S.h) S.h.forEach(([t, o], i) => { const c = this.caches[i]; if (!c) return; if (o && !c.open) this.stats.caches++; c.t = t; c.open = o; });
    if (S.n) for (let i = this.nests.length; i--;) { const n = this.nests[i], q = S.n.find((k) => dist2(k[0], k[1], n.x, n.y) < 400); if (q) { n.hp = q[2] * n.max; continue; } this.nests.splice(i, 1); n.lamp.off = true; this.fx.gibs(n.x, n.y, 14, 1.5); for (let k = 0; k < 5; k++) this.fx.pool(n.x + (Math.random() - .5) * 120, n.y + (Math.random() - .5) * 120, 1.8); this.fx.boom(n.x, n.y, 100, [1.5, .5, .35]); this.shake(9); this.haul.xp += 60 * (1 + this.lvl * .12); }
    if (S.c !== undefined) { const c = S.c; if (!c) this.core = null; else { const o = this.core || (this.core = { k: c[0], x: c[1], y: c[2], a: c[3], on: 1 }); if (o.hp > c[4]) o.fl = 1; Object.assign(o, { gx: c[1], gy: c[2], ga: c[3], hp: c[4], max: c[5], stop: c[6], hold: !!c[7], i: c[8], r: c[9] }); } } if (S.s !== undefined) { const s = S.s; if (!s) { this.sup = null; } else { if (!this.sup || dist2(this.sup.x, this.sup.y, s[0], s[1]) > 900) { this.sup = { x: s[0], y: s[1], z: 1, lamp: { x: s[0], y: s[1], z: 46, r: 300, c: [.24, .62, 1], fl: 'soft' } }; this.m.lights.push(this.sup.lamp); } const o = this.sup; if (s[2] === 2 && o.st === 1) { save.st.sup = (save.st.sup || 0) + 1; this.conAdd('sup'); o.lamp.c = [.3, .36, .42]; o.lamp.r = 170; } if (s[2] === 3) o.lamp.off = true; o.st = s[2]; o.t = s[3]; o.k = s[4]; o.r = s[5]; } }
    if (S.v) S.v.forEach((q, i) => { const c = this.civ[i]; if (!c) return; if (c.st === 'hide' && q[2] !== 'hide') c.lamp.off = true; if (q[4] * c.max < c.hp - 1) c.fl = 1; c.gx = q[0]; c.gy = q[1]; c.st = q[2]; c.face = q[3]; c.hp = q[4] * c.max; c.rev = q[5]; c.bleed = q[6]; c.t = q[7]; c.mv = !!q[8]; }); if (S.e) { if (S.e[0] && !this.exitOn) this.m.lights.push({ x: this.m.exit[0], y: this.m.exit[1], z: 60, r: 380, c: [.4, 1.5, .8], fl: 'pulse', bulb: 1 }); this.exitOn = S.e[0]; this.exT = S.e[1]; }
    if (S.k) { const k = S.k; this.clock = k[0]; this.stage = k[1]; this.wave = k[2]; this.rest = k[3]; this.wleft = k[4]; this.we = k[5] || null; this.storm = k[6]; this.lvl = k[7]; if (k[8]) this.bossZ = null; this.lightsOut(k[9]); }
  },
};
