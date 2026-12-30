// Items, loot rolls, saving, and working out a soldier's final stats.
import { REDLVL, THREAT, GUNS, special, SPECW, FX, AFX, AUG, AUGA, AUGR, AUGPAY, AUGMORE, MAXSL, SLOTN, SLOTC, AMMOT, AMMOB, AMMOP, AMMOR, MAXGR, MAXCO, CORE, CORELVL, ARMOR, GSTAT, RAR, TREES, VAR, SETS, AMMO, GCLS, NADES, TURRETS, G, HG, CLASSES, CRATES, AMMOC, MISSIONS, xpFor, RANKS, RANKB, RANKUP, rankXp, MAXLVL, PREMIUM, PREMLVL } from './data.js';
import { pick, rand, weighted, clamp } from './util.js';

const KEY = 'dead-sector-save-1';
let uid = Date.now();
export const newId = () => 'i' + (uid++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
const round1 = (v) => Math.round(v * 10) / 10;

export function rollRarity(luck = 0, min = 0) { const w = RAR.map((r, i) => i < min ? 0 : r.w * Math.pow(1 + Math.min(luck, 4) * .25, i)); return weighted([0, 1, 2, 3, 4, 5], (i) => w[i]); }
export const fxCount = (r) => r < 2 ? 0 : r < 4 ? 1 : r === 4 ? 2 : 3;
export function rollFx(n, tab, ban = []) { const k = Object.keys(tab).filter((x) => !ban.includes(x)), out = []; while (out.length < n && k.length) { const id = k.splice((Math.random() * k.length) | 0, 1)[0]; out.push([id, round1(rand(.85, 1.2))]); } return out; }
// ---- upgrades for guns and armour: sl slots, gr the highest level a slot takes, au what is fitted as [kind, level, credits paid], co cores spent on damage
const rollSlots = (r) => ({ sl: SLOTN, gr: Math.round(rand(AUGR[r].g[0] - .49, AUGR[r].g[1] + .49)), au: [] });
export const augs = (it) => it.t === 'gun' ? AUG : AUGA;
export const augOk = (it, k) => { const q = augs(it)[k]; return !!q && (!q.ok || q.ok(GUNS[it.g], it)) && (!q.on || q.on.includes(it.t)); }, augFree = (it) => Object.keys(augs(it)).filter((k) => augOk(it, k) && !(it.au || []).some((u) => u[0] === k));
// Now and then a gun is found with something already fitted
function prefit(it) { for (let i = weighted([0, 1, 2, 3], (n) => AUGR[it.r].n[n]); i > 0; i--) if (Math.random() < .35) it.au.push([pick(augFree(it)), 1 + (Math.random() * Math.ceil(it.gr * .4) | 0), 0]); return it; }
// Price of going to a level: it climbs with the level, the gun and how strong the upgrade is
export const augCost = (it, k, lv) => Math.max(10, Math.round((25 + 7 * it.l) * (1 + it.r * .2) * augs(it)[k].k / 3.2 * Math.pow(lv, 1.8) / 5) * 5);
export const augVal = (it, k, lv) => Math.round(augs(it)[k].v(lv) * 100) / 100, augTxt = (it, k, lv) => augs(it)[k].d.replace('{v}', String(augVal(it, k, lv))), augNext = (it, i) => { const u = (it.au || [])[i]; return u && u[1] < it.gr ? augCost(it, u[0], u[1] + 1) : 0; };
export function augFit(id, k) { const it = item(id); if (!it || !(it.au.length < it.sl) || !augFree(it).includes(k)) return null; const c = augCost(it, k, 1); if (save.cr < c) return null; it.au.push([k, 1, c]); return augSpent(c); }
export function augUp(id, i) { const it = item(id), c = it && augNext(it, i); if (!c || save.cr < c) return null; const u = it.au[i]; u[1]++; if (u[2] >= 0) u[2] += c; return augSpent(c); }
// Taking one upgrade out gives back half of what was paid for it. Upgrades from before that was written down count at full price, but never
// as more than was really spent. What comes back has to be spent again before it counts towards rewards
export function augBack(it, i) { const u = it.au[i]; let p = u[2]; if (!(p >= 0)) { p = 0; for (let l = 1; l <= u[1]; l++) p += augCost(it, u[0], l); p = Math.min(p, Math.max(0, save.aug - 2 * save.owe)); } return Math.floor(p / 2); }
// Scrapping gives the same half back for everything fitted. Weak: what the scrap-all button takes, never anything you put money or cores into
export const invested = (it) => (it.co || 0) > 0 || it.sl > SLOTN || (it.au || []).some((_, i) => augBack(it, i) > 0), weak = () => save.bag.filter((i) => i.r < 2 && !i.lk && !equipped(i.id) && !invested(i));
export function scrapIt(it) { const at = save.bag.indexOf(it); if (at < 0) return; let c = 0; it.au.forEach((_, i) => { c += augBack(it, i); }); save.sc += scrapFor(it); save.cr += c; save.owe += c; save.bag.splice(at, 1); }
export function augReset(id, i) { const it = item(id); if (!it || !it.au[i]) return false; const c = augBack(it, i); it.au.splice(i, 1); save.cr += c; save.owe += c; return true; }
// Credits spent on upgrades add up to rewards. Returns the ones just reached
export const augStep = (n) => AUGPAY[n] || [AUGPAY[AUGPAY.length - 1][0] + AUGMORE * (n - AUGPAY.length + 1), { core: 1 }], augAt = (v) => { let n = 0; while (v >= augStep(n)[0]) n++; return n; };
function augSpent(c) { const a = augAt(save.aug), out = [], old = Math.min(save.owe, c); save.cr -= c; save.owe -= old; save.aug += c - old; for (let n = a; n < augAt(save.aug); n++) { const w = augStep(n)[1]; out.push(w); save.sc += w.sc || 0; save.core += w.core || 0; if (w.sp) man().sp = (man().sp || 0) + w.sp; if (w.am) for (const k of KINDS) { const q = kindW(k); save.am[k] = Math.max(ammoOf(k), Math.min(AMAX * q, ammoOf(k) + w.am * q)); } } return out; }
// What cores can do: the fifth slot, one more grade, or 5% more damage (health and armour on armour)
export const coreUse = { slot: { n: SLOTC, ok: (i) => i.sl < MAXSL, f: (i) => { i.sl++; } }, grade: { n: 1, ok: (i) => i.gr < MAXGR, f: (i) => { i.gr++; } }, dmg: { n: 1, ok: (i) => (i.co || 0) < MAXCO, f: (i) => { i.co = (i.co || 0) + 1; } } };
export function spendCore(id, k) { const i = item(id), u = coreUse[k]; if (!i || !u || !u.ok(i) || save.core < u.n) return false; save.core -= u.n; u.f(i); return true; }
export const canCore = () => man().lvl >= CORELVL && save.sc >= CORE.sc && save.cr >= CORE.cr; export function makeCore() { if (!canCore()) return false; save.sc -= CORE.sc; save.cr -= CORE.cr; save.core++; return true; }
// Guns from before slots: what was put into them becomes fitted upgrades, and none of them ends up weaker
function slotted(i) {
  if (i.t !== 'gun' || i.sl !== undefined) return i; const was = dps(i), up = i.up || 0, s = i.s || {}; i.up = 0; if (i.v === 4) Object.assign(i, { sl: SLOTN, gr: 10, au: [] }); else { i.s = {}; Object.assign(i, rollSlots(i.r)); i.gr = Math.max(i.gr, Math.min(10, up)); }
  const put = (k, l) => { if (l >= 1 && i.au.length < i.sl && augFree(i).includes(k)) i.au.push([k, clamp(Math.round(l), 1, i.gr)]); }; if (up) put('dmg', up); if (i.v !== 4) for (const [k, d] of [['rof', 4], ['crit', 2.5], ['pierce', .2], ['rel', 5], ['mag', 10]]) if (s[k]) put(k, s[k] / d);
  for (let n = 0; n < 60 && dps(i) < was; n++) { const u = i.au.find((q) => ['dmg', 'rof', 'crit'].includes(q[0]) && q[1] < i.gr); if (u) u[1]++; else if (i.au.length < i.sl) i.au.push([augFree(i)[0], 1]); else if (i.gr < 10) i.gr++; else if ((i.co || 0) < 5) i.co = (i.co || 0) + 1; else break; } return i;
}
// Armour from before slots keeps the bonuses it rolled. Its upgrades become fitted ones, and no piece ends up weaker
function plated(i) {
  if (i.t === 'gun' || i.sl !== undefined) return false; const was = armorStats(i), up = i.up || 0; Object.assign(i, rollSlots(i.r)); i.up = 0; i.gr = Math.max(i.gr, Math.min(10, up)); if (!up) return true;
  for (const k of ['hp', 'arm']) i.au.push([k, clamp(up, 1, i.gr)]); for (let n = 0; n < 60; n++) { const q = armorStats(i), low = i.au.filter(([k]) => q[k] < was[k]); if (!low.length) break; const u = low.find((w) => w[1] < i.gr); if (u) u[1]++; else if (i.gr < 10) i.gr++; else i.co = (i.co || 0) + 1; } return true;
}
// Which guns can be found at an item level, and how often each one is
const findable = (k, l) => GUNS[k].lvl < Math.max(l, 2), gunW = (k) => (GUNS[k].side ? .35 : special(k) ? SPECW : 1) * (1 + Math.min(GUNS[k].lvl, 30) * .05);
export function makeGun(lvl, rar, id, v) { const pool = Object.keys(GUNS).filter((k) => findable(k, lvl)); id = id || weighted(pool, gunW); return prefit({ id: newId(), t: 'gun', g: id, l: lvl, r: rar, s: {}, fx: rollFx(fxCount(rar) + (v > 1 ? 1 : 0), FX, Object.keys(GUNS[id].in || {})), up: 0, ...rollSlots(rar), ...(v ? { v } : {}) }); }
export function makePremium(k, lvl) { const P = PREMIUM[k], s = {}; for (const q of P.s) { const [, a, b] = GSTAT[q], v = a + (b - a) * .9; s[q] = b - a < 1 ? b : Math.round(v); } return { id: newId(), t: 'gun', g: k, l: lvl, r: 4, s, fx: P.fx.map((f) => [f, 1.15]), up: 0, sl: SLOTN, gr: 10, au: [], v: 4 }; }
// The stash is shared, so gear made for a higher level waits until this soldier gets there
export const needLvl = (i) => i.v === 4 ? PREMLVL : Math.max(1, i.l - 2), canUse = (m, i) => m.lvl >= needLvl(i);
export const ownsPremium = (k) => save.bag.some((i) => i.v === 4 && i.g === k);
// Premium guns keep up with the soldier who carries them
export function growPremium(m) { for (const sl of ['a', 'b', 'side']) { const i = item(m.eq[sl]); if (i && i.v === 4 && i.l < m.lvl) i.l = m.lvl; } }
// Pieces of a set you already wear turn up more often, so sets can be finished.
export function makeArmor(lvl, rar, slot, k, hard = 0, v = 0) { slot = slot || pick(Object.keys(ARMOR)); if (k === undefined) { const m = man(), on = {}; if (m) for (const s of PARTS) { const i = item(m.eq[s]); if (i) on[setOf(i)] = 1; } k = weighted(SETS.map((_, i) => i).filter((i) => SETS[i].lvl <= lvl + 1 && (!SETS[i].hard || hard) && (!SETS[i].deep || rar >= 3)), (i) => (SETS[i].hard ? 4 : SETS[i].deep ? 1.6 : 1) * (1 + SETS[i].lvl * .06) * (on[i] ? 3 : 1)); } return prefit({ id: newId(), t: slot, k, l: lvl, r: rar, s: {}, fx: rollFx(Math.max(0, rar - 2) + (v ? 1 : 0), AFX), up: 0, ...rollSlots(rar), ...(v ? { v } : {}) }); }
export const makeItem = (lvl, luck = 0, min = 0, hard = 0) => itemOf(lvl, rollRarity(luck, min), hard);
// One item has to count: what you wear that is levels behind, or an empty slot, is more likely to be replaced. A main gun that has fallen
// four levels behind is always next, so nobody is stuck with an old one
const newest = (k) => { const m = man(), e = m && item(m.eq[k]); let l = e ? e.l : 0; for (const i of save.bag) if (i.l > l && m && canUse(m, i) && (k === 'a' ? i.t === 'gun' && !GUNS[i.g].side : i.t === k)) l = i.l; return l; }; // counts what is in the stash too
function slotFor(lvl) { const gap = (k) => { const l = newest(k); return Math.min(8, l ? Math.max(0, lvl - l) : 6); }; if (gap('a') > 3) return 'gun'; return weighted(['gun', ...PARTS], (k) => k === 'gun' ? .5 * (1 + gap('a') * .4) : .12 * (1 + gap(k) * .5)); }
function itemOf(lvl, r, hard = 0) { const l = clamp(lvl + ((Math.random() * 3) | 0) - 1, 1, MAXLVL); const t = slotFor(lvl); if (t !== 'gun') return makeArmor(l, r, t, undefined, hard); const need = lvl - newest('a') > 3; const v = hard && r >= 3 && Math.random() < .1 * hard ? 3 : r >= 2 && lvl >= REDLVL && Math.random() < .12 ? 1 : 0; return makeGun(l, r, need ? mainGun(l) : undefined, v); }
// Rarities a level has not reached yet count as the one below
export const capR = (r, l) => { while (l < RAR[r].lv) r--; return r; };
export const oddsAt = (w, l) => { const o = [0, 0, 0, 0, 0, 0]; w.forEach((v, r) => { o[capR(r, l)] += v; }); return o; };
const mainGun = (l) => { const k = Object.keys(GUNS).filter((q) => !GUNS[q].side && findable(q, l)); return weighted(k, gunW); };
const blackItem = (l, r) => { const t = slotFor(l); return t === 'gun' ? makeGun(l, r, undefined, 2) : makeArmor(l, r, t, undefined, 0, 2); };
// One strongbox, one item
export function openCrate(kind, lvl) { const w = oddsAt(CRATES[kind].f, lvl), r = weighted([0, 1, 2, 3, 4, 5], (q) => w[q]); return kind === 'black' ? blackItem(clamp(lvl, 1, MAXLVL), r) : itemOf(lvl, r); }
// Which kind a boss drops. luck: chance out of 100 that it is one kind better
// up: over 1 when a rare boss drops it, which makes every better kind likelier
export function rollBox(luck = 0, black = false, up = 1) { if (black && Math.random() * 100 < CRATES.black.w * up) return 'black'; const K = Object.keys(CRATES).filter((k) => k !== 'black'), i = K.indexOf(weighted(K, (k) => CRATES[k].w * up ** K.indexOf(k))); return K[Math.min(K.length - 1, i + (Math.random() * 100 < luck ? 1 : 0))]; }

export const PARTS = ['helmet', 'vest', 'gloves', 'pants', 'boots'], setOf = (it) => it.k === undefined ? clamp(it.l / 12 | 0, 0, 3) : it.k;
export const itemName = (it) => it.t === 'gun' ? it.v === 4 ? PREMIUM[it.g].n : (it.v ? VAR[it.v].n + ' ' : '') + GUNS[it.g].n : (it.v ? VAR[it.v].n + ' ' : '') + SETS[setOf(it)].n + ' ' + ARMOR[it.t].n;
// Every kill with a kind of gun counts towards mastering it: +3% damage per rank.
export const MAST = [50, 200, 600, 1500, 4000, 10000], mastRank = (c) => MAST.filter((n) => ((save.mast || {})[c] || 0) >= n).length;
// A gun gets a little better the further it is above the level it first turns up at, so early favourites stay worth keeping
export const grown = (it) => 1 + .007 * Math.min(60, Math.max(0, it.l - Math.max(1, GUNS[it.g].lvl)));
export const upMul = (it) => 1 + it.up * .07;
export function gunStats(it, S = {}) { // the numbers a gun really fires with
  const g = GUNS[it.g], s = it.s || {}, p = (k) => (s[k] || 0) + (S[k] || 0), V = VAR[it.v || 0] || { dmg: 1, rof: 1, mag: 1 }, U = {}, fx = { ...(g.in || {}) }; for (const [k, m] of it.fx) fx[k] = (fx[k] || 0) + FX[k].v * m; for (const k in S.afxGun || {}) fx[k] = (fx[k] || 0) + S.afxGun[k]; for (const [k, l] of it.au || []) if (AUG[k]) U[k] = AUG[k].v(l);
  return { g, id: it.g, item: it, dmg: g.dmg * grown(it) * G(it.l) * RAR[it.r].m * upMul(it) * V.dmg * (it.v === 4 ? PREMIUM[it.g].k : 1) * (1 + (s.dmg || 0) / 100) * (1 + (U.dmg || 0) / 100) * (1 + (it.co || 0) * .05) * (1 + (S.dmg || 0) / 100) * (1 + ((S.mast || {})[g.cls] || 0) / 100), rof: g.rof * V.rof * (1 + (p('rof') + (U.rof || 0)) / 100), mag: Math.max(1, Math.round(g.mag * V.mag * (1 + (p('mag') + (U.mag || 0)) / 100))), rel: g.rel / (1 + (p('rel') + (U.rel || 0)) / 100), crit: (g.crit || 0) + (V.crit || 0) + .05 + (p('crit') + (U.crit || 0)) / 100, critd: 1.8 + p('critd') / 100, rng: g.rng * (1 + (s.rng || 0) / 100), pierce: (g.pierce || 0) + p('pierce') + (U.pierce || 0), blast: (g.blast || 0) * (1 + (U.blast || 0) / 100), dot: 1 + (U.dot || 0) / 100, ap: (U.ap || 0) / 100, heal: U.heal || 0, slow: (g.slow || 0) * (1 - (U.light || 0) / 100), spr: g.spr / (1 + (s.acc || 0) / 100), fx };
}
// Spare rounds a gun goes out with: always enough for well over a minute of holding the trigger, in whole magazines
export const reserve = (g, S = {}) => { const old = g.mag * (g.mag < 3 ? 14 : g.mag < 12 ? 9 : 5); return Math.round(Math.ceil(Math.max(old * 1.3, g.g.rof * (g.g.burst || 1) * 85) / g.mag) * g.mag * (1 + ((S.afx || {}).pouch || 0) / 100)); };
export const dps = (it, S) => { const w = gunStats(it, S), g = w.g, shots = (g.burst || 1) * (g.pel || 1), cyc = w.mag / (w.rof * (g.burst || 1)) + w.rel; return w.dmg * shots * (g.tn ? g.tn[0] : 1) * (w.mag / (g.burst || 1)) / cyc * (1 + w.crit * (w.critd - 1)) * (1 + Math.min(w.pierce, 3) * .12) * (g.blast ? 1 + .4 * w.blast / g.blast : 1) * (1 + (w.dot - 1) * .3) * (1 + (it.fx.length + Object.keys(g.in || {}).length) * .12); };
export const armorStats = (it) => { const A = ARMOR[it.t], M = SETS[setOf(it)].m, k = RAR[it.r].m * upMul(it) * (it.v ? VAR[it.v].arm : 1) * (1 + (it.co || 0) * .05), U = (q) => { const u = (it.au || []).find((w) => w[0] === q); return u ? 1 + AUGA[q].v(u[1]) / 100 : 1; }; return { hp: A.hp * 100 * HG(it.l) * k * M[0] * U('hp'), arm: A.arm * k * M[1] * U('arm') + (it.s.arm || 0) }; };
export const power = (it) => Math.round(it.t === 'gun' ? dps(it) : (armorStats(it).hp * 1.5 + armorStats(it).arm * 4 * HG(it.l)) * (1 + Object.keys(it.s).length * .08 + (it.au || []).reduce((n, [k, l]) => n + (k === 'hp' || k === 'arm' ? 0 : l * .012), 0) + it.fx.length * .12));
// The strongest gear you own for these slots, or null when you already wear it. Finished armour sets count for more.
export function bestSet(m, slots) {
  const out = {}; if (slots.includes('a')) { const G9 = save.bag.filter((i) => i.t === 'gun' && canUse(m, i)).sort((a, b) => power(b) - power(a)), main = G9.filter((i) => !GUNS[i.g].side), side = G9.find((i) => GUNS[i.g].side); if (main[0]) out.a = main[0].id; const two = main.find((i) => i !== main[0] && GUNS[i.g].cls !== GUNS[main[0].g].cls) || main[1]; if (two) out.b = two.id; if (side) out.side = side.id; if (out.b === m.eq.a && out.a === m.eq.b) return null; } else if (slots.includes('helmet')) {
    const top = {}, by = {}; for (const i of save.bag) if (i.t !== 'gun' && canUse(m, i)) { if (!top[i.t] || power(i) > power(top[i.t])) top[i.t] = i; const s = by[setOf(i)] = by[setOf(i)] || {}; if (!s[i.t] || power(i) > power(s[i.t])) s[i.t] = i; }
    const score = (w) => { const n = {}; let t = 0; for (const s in w) { t += power(w[s]); n[setOf(w[s])] = (n[setOf(w[s])] || 0) + 1; } for (const k in n) t *= n[k] > 4 ? 1.25 : n[k] > 2 ? 1.1 : 1; return t; }; let best = top, bs = score(top); for (const k in by) { const ps = PARTS.filter((s) => by[k][s]).sort((a, b) => (power(top[a]) - power(by[k][a])) - (power(top[b]) - power(by[k][b]))); for (const n of [3, 5]) if (ps.length >= n) { const w = { ...top }; for (const s of ps.slice(0, n)) w[s] = by[k][s]; const v = score(w); if (v > bs) { bs = v; best = w; } } }
    const on = {}; for (const s of PARTS) { const i = item(m.eq[s]); if (i) on[s] = i; } if (score(on) >= bs) return null; for (const s in best) out[s] = best[s].id;
  } for (const s in out) if (m.eq[s] !== out[s]) return out; return null;
}
export const scrapFor = (it) => Math.round((4 + it.l * 1.4) * [1, 1.8, 3.4, 7, 15, 32][it.r] * (1 + it.up * .55 + (it.au || []).reduce((n, u) => n + u[1] * .12, 0))), sellFor = (it) => Math.round((18 + it.l * 9) * [1, 1.7, 3, 6, 13, 28][it.r]);
// ---- ammunition: bought with credits, one stock for each kind of gun. Sidearms never run out.
// The stock is counted in plain loads. A full load for a gun takes ammoW of them: less for fast guns, more for slow and rare ones, so
// ammo bought with a cheap gun does not go as far in an expensive one
export const AMAX = 10, KINDS = [...new Set(Object.values(GUNS).filter((g) => !g.side).map((g) => g.cls))], allAmmo = (n) => Object.fromEntries(KINDS.map((c) => [c, n]));
export const ammoW = (it) => AMMOR(GUNS[it.g]) * (it.v === 4 ? AMMOP : AMMOT[it.r] * (it.v === 2 ? AMMOB : 1));
// Two equipped guns of one kind share its stock: what a full load for both of them takes
export const ammoBoth = (m, c) => ['a', 'b'].map((k) => item(m.eq[k])).filter((i) => i && i.t === 'gun' && GUNS[i.g].cls === c).reduce((t, i) => t + ammoW(i), 0);
const kindW = (c) => Math.max(0, ...['a', 'b'].map((k) => item(man().eq[k])).filter((i) => i && GUNS[i.g].cls === c).map(ammoW)) || 1;
export const ammoCost = (n = 1) => Math.max(5, Math.round((AMMOC[0] + AMMOC[1] * man().lvl) * n / 5) * 5), ammoOf = (c) => save.am[c] || 0;
export function buyAmmo(c, n = 1, max = AMAX) { n = Math.min(n, max - ammoOf(c)); const p = ammoCost(n); if (n < .01 || save.cr < p) return false; save.cr -= p; save.am[c] = ammoOf(c) + n; return true; }
export const useAmmo = (s, am) => { for (const c in am || {}) s.am[c] = Math.max(0, (s.am[c] || 0) - am[c]); };
// What the two main guns are short of, up to one full load each: [[kind, plain loads]]
export function ammoShort(m) { const need = {}, E = eqItems(m); for (const k of ['a', 'b']) if (E[k] && !GUNS[E[k].g].side) { const c = GUNS[E[k].g].cls; need[c] = (need[c] || 0) + ammoW(E[k]); } return Object.entries(need).map(([c, n]) => [c, n - ammoOf(c)]).filter(([, n]) => n > .02); }
// Losing the same mission on Normal more than once, playing solo, makes its infected weaker for the next try
export const mercyOf = (m, id) => 1 - .08 * Math.min(4, Math.max(0, ((m.lost || {})[id] || 0) - 1));
export const crateCost = (k) => CRATES[k].c && Math.round((CRATES[k].c[0] + CRATES[k].c[1] * man().lvl) / 50) * 50;
// ---------------------------------------------------------------- the save
export const SLOTS = ['a', 'b', 'side', 'helmet', 'vest', 'gloves', 'pants', 'boots'];
function newSoldier(cls) { const mk = (g) => { return Object.assign(makeGun(1, 0, g), { sl: SLOTN, gr: 4, au: [] }); }; const a = mk(CLASSES[cls].start), side = mk('stub'); return { cls, lvl: 1, xp: 0, sk: {}, eq: { a: a.id, b: null, side: side.id, helmet: null, vest: null, gloves: null, pants: null, boots: null }, nade: 'frag', tur: 'sentry', ammo: 'ball', ab: [0, 1], _new: [a, side] }; }
export function newSave() {
  const s = { v: 1, sep: 1, gv: 2, t: 0, cr: 400, sc: 30, core: 0, aug: 0, owe: 0, cls: null, men: {}, bag: [], mods: [], con: [], done: {}, daily: null, best: {}, mast: {}, gk: {}, col: {}, bx: {}, am: allAmmo(2), cv: 3, crates: Object.fromEntries(Object.keys(CRATES).map((k) => [k, 0])), shop: null, seen: {}, goal: {}, got: {}, st: { kills: 0, runs: 0, time: 0, boss: 0, wins: 0, mark: 0, combo: 0, daily: 0, z: {} }, set: { vol: .8, mus: .5, q: 'auto', bright: 1, shake: 1, gore: 1, nums: 1, aim: 1, line: 1, solo: 1, full: 1, fps: 0, left: 0, btn: 1, vib: 1 } };
  for (const c of Object.keys(CLASSES)) { const m = newSoldier(c); s.bag.push(...m._new); delete m._new; s.men[c] = m; } return s;
}
export let save = newSave(); export const setSave = (s) => { save = s; };
const valid = (s) => s && s.v === 1 && s.men && Array.isArray(s.bag);
// Crates from older versions held two or three items. Trade them for as many strongboxes. Before version 2, Black Crates held no Black gear and Nightmare Crates did
function swapBoxes(s) { const { field: f = 0, military: m = 0, nightmare: n = 0, ...C } = s.crates || {}; if (s.cv === 3) return C; let b = C.black || 0, ml = m; if (s.cv !== 2) { ml += 2 * b; b = n; } const add = (k, q) => { C[k] = (C[k] || 0) + q; }; C.black = b; add('titanium', 2 * f + 2 * ml); add('neodymium', ml + b); return C; }
// Every soldier starts at level 1 with their own credits, scrap, ammo and missions. save.cr, .sc, .am and .done belong to the one being played;
// the others keep theirs in men[c].own until it is their turn
const fresh = () => ({ cr: 400, sc: 30, core: 0, aug: 0, owe: 0, am: allAmmo(2), done: {} });
const OWN = Object.keys(fresh()), stow = (s, c) => { const o = s.men[c].own = {}; for (const k of OWN) o[k] = s[k]; }, draw = (s, c) => { Object.assign(s, fresh(), s.men[c].own); delete s.men[c].own; };
export function playAs(c) { if (save.cls === c) return; if (save.cls) { stow(save, save.cls); draw(save, c); } save.cls = c; }
// Older saves shared all of it and gave the others part of the experience. Take that back from soldiers who were never played (starting gun,
// no armour, no skills). What was earned stays with the soldier who is furthest along
function apart(s) {
  if (s.sep) return s; s.sep = 1; if (!s.cls) return s; const L = Object.values(s.men), top = L.reduce((a, b) => b.lvl > a.lvl ? b : a, s.men[s.cls]);
  for (const m of L) if (m !== top && m.cls !== s.cls && !Object.keys(m.sk).length && !m.eq.b && !PARTS.some((k) => m.eq[k]) && (s.bag.find((i) => i.id === m.eq.a) || {}).l === 1) { m.lvl = 1; m.xp = 0; }
  if (top.cls !== s.cls) { stow(s, top.cls); Object.assign(s, fresh()); } return s;
}
export const doneBy = (s = save) => [s.done, ...Object.values(s.men).map((m) => m.own && m.own.done).filter(Boolean)], cleared = (id, d = 0, s = save) => doneBy(s).some((D) => (D[id] || [])[d] > 0);
// Guns had none to three slots, and cores could open a fourth. Now all have four: whoever paid for one gets those two cores back.
// Ammo stocks grow by what the hungriest gun of each kind takes, so nobody has fewer loads than before
function four(s, paid) {
  if (s.gv === 2) return; s.gv = 2; s.core += 2 * paid; if (s.t) s.slt = s.slt || 1; const W = {}; for (const i of s.bag) if (i.t === 'gun') { i.sl = SLOTN; const c = GUNS[i.g].cls; W[c] = Math.max(W[c] || 1, ammoW(i)); }
  for (const am of [s.am, ...Object.values(s.men).map((m) => m.own && m.own.am)]) for (const c in am || {}) am[c] *= W[c] || 1;
}
const heal = (s) => { const d = newSave(); s.set = { ...d.set, ...s.set }; s.st = { ...d.st, ...s.st }; s.am = s.am && typeof s.am === 'object' ? s.am : allAmmo(3); for (const c in s.am) if (!(s.am[c] >= 0)) s.am[c] = 0; s.crates = { ...d.crates, ...swapBoxes(s) }; s.cv = 3; for (const k of ['done', 'best', 'seen', 'mast', 'gk', 'goal', 'got', 'col', 'bx']) s[k] = s[k] || {}; let paid = 0; s.bag = s.bag.filter((i) => i && (i.t === 'gun' ? GUNS[i.g] : ARMOR[i.t] && (i.k === undefined || SETS[i.k]))); if (s.gv !== 2) for (const i of s.bag) if (i.t === 'gun' && i.sl === 4) paid++; for (const i of s.bag) { i.s = i.s || {}; i.fx = (i.fx || []).filter(([k]) => FX[k] || AFX[k]); slotted(i); if (plated(i) && s.t) s.slt = 2; i.au = (Array.isArray(i.au) ? i.au : []).filter((u) => augs(i)[u[0]] && u[1] > 0); } s.core = s.core || 0; s.aug = s.aug || 0; s.owe = s.owe || 0; four(s, paid); if (Array.isArray(s.mods)) s.sc += s.mods.length * 80; /* loose effects from older versions, paid out as scrap */ s.mods = []; const have = new Set(s.bag.map((i) => i.id)); for (const c of Object.keys(CLASSES)) { const m = s.men[c] || (s.men[c] = newSoldier(c)); if (m._new) { s.bag.push(...m._new); m._new.forEach((i) => have.add(i.id)); delete m._new; } if (!NADES[m.nade]) m.nade = 'frag'; if (!TURRETS[m.tur]) m.tur = 'sentry'; if (!AMMO[m.ammo]) m.ammo = 'ball'; if (Array.isArray(m.ab)) m.ab = m.ab.map((q, n) => CLASSES[c].ab[q] ? q : [0, 1, 2].find((x) => x !== m.ab[1 - n])); if (!Array.isArray(m.ab) || m.ab.length !== 2 || m.ab[0] === m.ab[1] || m.ab.some((i) => !CLASSES[c].ab[i])) m.ab = [0, 1]; for (const k of SLOTS) if (m.eq[k] && !have.has(m.eq[k])) m.eq[k] = null; for (const [k, g] of [['a', CLASSES[c].start], ['side', 'stub']]) if (!m.eq[k]) { const i = makeGun(1, 0, g); s.bag.push(i); m.eq[k] = i.id; } } return apart(s); };
// A mission that was cut short (tab closed, phone died) left its loot in save.run: pay it out, the same as leaving
function rescue(s) { const r = s.run; delete s.run; if (!r || !s.men[r.cls]) return s; s.cr += r.cr; s.sc += r.sc; if (s.am) useAmmo(s, r.am); for (const i of r.items) { i.nw = 1; s.bag.push(i); } s.crates = s.crates || {}; for (const k in r.crates || {}) s.crates[k] = (s.crates[k] || 0) + r.crates[k]; addXp(s.men[r.cls], r.xp, s); s.st.kills += r.kills; s.st.runs++; s.st.time += r.time; if (r.wave > (s.best[r.cls] || 0)) s.best[r.cls] = r.wave; s.back = r.cut ? 2 : 1; return s; }
export const parseSave = (txt) => { try { const s = JSON.parse(txt); return valid(s) ? heal(rescue(s)) : null; } catch (e) { return null; } };
// ---------------------------------------------------------------- goals: long-term targets with a reward at every step
const best3 = (d) => MISSIONS.reduce((n, m) => n + (cleared(m.id, d) ? 1 : 0), 0);
export const GOALS = [
  ['kills', 'Infected killed', [250, 1500, 6000, 20000, 60000], () => save.st.kills], ['clear', 'Missions cleared on Normal', [2, 5, 8, 12, 17, 22], () => best3(0)], ['star', 'Stars earned', [8, 20, 36, 72, 108, 144], () => MISSIONS.reduce((n, m) => n + [0, 1, 2, 3, 4].reduce((a, d) => a + Math.max(0, ...doneBy().map((D) => (D[m.id] || [])[d] || 0)), 0), 0)],
  ['hard', 'Missions cleared on Hard', [3, 7, 12, 17], () => best3(1)], ['night', 'Missions cleared on Nightmare', [3, 7, 12, 17], () => best3(2)], ['ext', 'Missions cleared on Extinction', [1, 6, 11, 17], () => best3(3)], ['zero', 'Missions cleared on Zero Hour', [1, 6, 11, 17], () => best3(4)], ['con', 'Contracts finished', [3, 15, 50, 150], () => save.st.con || 0], ['boss', 'Bosses killed', [1, 5, 20, 60], () => save.st.boss], ['wave', 'Best endless wave', [5, 10, 15, 25, 40], () => Math.max(0, ...Object.values(save.best))],
  ['mark', 'Marked infected killed', [5, 30, 120, 400], () => save.st.mark], ['combo', 'Kills in a row', [25, 75, 150, 300], () => save.st.combo], ['lvl', 'Highest soldier level', [5, 12, 22, 35, 50, 75, 100], () => Math.max(...Object.values(save.men).map((m) => m.lvl))], ['guns', 'Different guns found', [10, 25, 50, Object.keys(GUNS).length], () => Object.keys(save.got).filter((k) => GUNS[k]).length], ['blk', 'Black guns found', [1, 10, 30, Object.keys(GUNS).length], () => Object.keys(save.col).filter((k) => GUNS[k] && save.col[k] & 128).length],
  ['mast', 'Mastery ranks', [3, 10, 25, 45], () => GCLS.reduce((n, c) => n + mastRank(c), 0)], ['up', 'Upgrade one item to', [3, 6, 10], () => save.bag.reduce((n, i) => Math.max(n, i.up || 0, ...(i.au || []).map((u) => u[1])), 0)], ['daily', 'Daily missions cleared', [1, 7, 30], () => save.st.daily], ['sup', 'Supply drops opened', [3, 15, 50, 150], () => save.st.sup || 0], ['civ', 'Survivors brought out', [3, 15, 45, 120], () => save.st.civ || 0],
].map(([id, n, at, f]) => ({ id, n, at, f }));
// Credits and scrap only: gear comes from bosses
const PAY = [{ cr: 400, sc: 20 }, { cr: 1000, sc: 50 }, { cr: 2500, sc: 120 }, { cr: 6000, sc: 260 }, { cr: 15000, sc: 600 }];
// Short goals pay as well at their last step as long ones do
export const goalAt = (g) => { const i = save.goal[g.id] || 0, v = g.f(), end = i >= g.at.length; return { i, v, end, need: g.at[Math.min(i, g.at.length - 1)], pay: PAY[clamp(i + 5 - Math.max(4, g.at.length), 0, 4)], ok: !end && v >= g.at[i] }; };
export const goalsReady = () => GOALS.reduce((n, g) => { const v = g.f(); for (let i = save.goal[g.id] || 0; i < g.at.length && v >= g.at[i]; i++) n++; return n; }, 0);
export function claim(id) { const g = GOALS.find((q) => q.id === id), a = g && goalAt(g); if (!a || !a.ok) return null; save.goal[id] = a.i + 1; save.cr += a.pay.cr; save.sc += a.pay.sc; return a.pay; }
let cloud = null, timer = 0; export let cloudState = 'off'; export const onCloud = { f: null }, onStore = { f: null };
export function store() { save.t = Date.now(); for (const i of save.bag) if (i.t === 'gun') { save.got[i.g] = 1; save.col[i.g] |= 1 << (i.v ? 5 + i.v : i.r); } const txt = JSON.stringify(save); try { localStorage.setItem(KEY, txt); } catch (e) { /* storage can be blocked */ } if (cloud) { clearTimeout(timer); timer = setTimeout(pushCloud, 1500); } if (onStore.f) onStore.f(); }
// Take over a save that came from the online copy, keeping its time so it counts as already saved
export function adopt(s, t) { save = s; if (s.back) return store(); save.t = t; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage can be blocked */ } }
async function pushCloud() { try { await cloud.set({ t: save.t, s: JSON.stringify(save) }); cloudState = 'on'; } catch (e) { cloudState = 'error'; } onCloud.f && onCloud.f(); }
export function load() { let s = null; try { s = parseSave(localStorage.getItem(KEY)); } catch (e) { /* storage can be blocked */ } if (s) save = s; return !!s; }
// When the page is hosted on claude.ai, keep a private copy of the save online so phone and PC share it.
export async function linkCloud(onNewer) {
  try { const c = globalThis.claude; if (!c || !c.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const ref = db.doc('data/users/' + id + '/save'), snap = await ref.get();
    if (snap.metadata && snap.metadata.fromCache && !snap.exists) return; cloud = ref; cloudState = 'on'; if (snap.exists) { const d = snap.data(), s = d && parseSave(d.s); if (s && (d.t > (save.t || 0) || (!save.st.runs && s.st.runs))) { save = s; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage can be blocked */ } onNewer(); } else if ((save.t || 0) > (d ? d.t : 0)) store(); } else if (save.t) store(); onCloud.f && onCloud.f(); } catch (e) { cloudState = 'off'; }
}
export const man = () => save.men[save.cls || 'assault'], item = (id) => id && save.bag.find((i) => i.id === id) || null;
export const equipped = (id) => Object.values(save.men).some((m) => Object.values(m.eq).includes(id));
export const eqItems = (m) => { if (m.kit) return m.kit; const o = {}; for (const k of SLOTS) o[k] = item(m.eq[k]); return o; };
export const points = (m) => m.lvl - 1 + Math.floor(m.lvl / 5) + (m.sp || 0) - Object.values(m.sk).reduce((a, b) => a + b, 0);
export const branchPts = (m, b) => TREES[m.cls][b][1].reduce((a, n) => a + (m.sk[n[0]] || 0), 0);
export const nodeReq = (n) => n[5];
// Once every skill is learned, each point left over makes the soldier a little stronger
export const treeFull = (m) => TREES[m.cls].every(([, L]) => L.every((n) => (m.sk[n[0]] || 0) >= n[3])), VET = 1.5, veteran = (m) => treeFull(m) ? points(m) : 0;
export const maxPts = () => MAXLVL - 1 + Math.floor(MAXLVL / 5);
// Level and progress towards the next one, if n more XP were added
export function lvAt(m, n) { let l = m.lvl, x = m.xp + n; while (l < MAXLVL && x >= xpFor(l)) x -= xpFor(l++); return [l, l >= MAXLVL ? (m.rk || 0) < RANKS.length ? Math.min(1, x / rankXp()) : 1 : x / xpFor(l)]; }
// What the bar needs to fill up: the next level, or the next rank
export const xpNeed = (m) => m.lvl < MAXLVL ? xpFor(m.lvl) : (m.rk || 0) < RANKS.length ? rankXp() : 0, rankOf = (m) => m.rk ? RANKS[m.rk - 1] : '';
export function addXp(m, n, s = save) { let ups = 0; m.xp += Math.round(n); while (m.lvl < MAXLVL && m.xp >= xpFor(m.lvl)) { m.xp -= xpFor(m.lvl); m.lvl++; ups++; } if (m.lvl >= MAXLVL) { m.rk = m.rk || 0; while (m.rk < RANKS.length && m.xp >= rankXp()) { m.xp -= rankXp(); m.rk++; const b = RANKB(m.rk); s.crates[b] = (s.crates[b] || 0) + 1; } if (m.rk >= RANKS.length) m.xp = 0; } return ups; }

// Every bonus added up: skills, armour rolls, and temporary perks.
export function soldierStats(m, extra = []) {
  const S = {}, add = (o, k = 1) => { for (const q in o) S[q] = (S[q] || 0) + o[q] * k; }; for (const [, nodes] of TREES[m.cls]) for (const n of nodes) if (m.sk[n[0]]) add(n[4], m.sk[n[0]]); const vt = veteran(m); if (vt) add({ dmg: VET, hp: VET }, vt); if (m.rk) add({ dmg: RANKUP, hp: RANKUP }, m.rk);
  let hpFlat = 0; const E = eqItems(m), on = {}; S.afx = {}; S.afxGun = {}; S.sets = on; S.mast = Object.fromEntries(GCLS.map((c) => [c, mastRank(c) * 3])); for (const k of PARTS) { const it = E[k], bare = ARMOR[k].hp * 55 * HG(m.lvl); /* an empty slot, or a very old piece, still counts for about half of a Standard one */ if (!it) { hpFlat += bare; continue; } const a = armorStats(it); hpFlat += Math.max(a.hp, bare); S.arm = (S.arm || 0) + a.arm; on[setOf(it)] = (on[setOf(it)] || 0) + 1; for (const q in it.s) if (q !== 'arm') S[q] = (S[q] || 0) + it.s[q]; for (const [q, l] of it.au || []) if (q !== 'hp' && q !== 'arm') S[q] = (S[q] || 0) + AUGA[q].v(l); for (const [f, v] of it.fx) S.afx[f] = (S.afx[f] || 0) + AFX[f].v * v; }
  for (const k in on) { if (on[k] >= 3) add(SETS[k].b3); if (on[k] >= 5) add(SETS[k].b5); } const A = AMMO[m.ammo]; if (A && m.lvl >= A.lvl) { add(A.s); Object.assign(S.afxGun, A.fx); } if (S.ammoBurn) S.afxGun.burn = (S.afxGun.burn || 0) + S.ammoBurn; for (const e of extra) add(e); if (S.afx.crew) S.squad = (S.squad || 0) + S.afx.crew; if (save.set.solo && S.squad) S.dmg = (S.dmg || 0) + S.squad / 4; const C = CLASSES[m.cls]; S.maxHp = (100 * HG(m.lvl) * C.hp + hpFlat) * (1 + (S.hp || 0) / 100); S.speed = 165 * C.spd * (1 + (S.spd || 0) / 100); S.dr = 1 - (S.arm || 0) / ((S.arm || 0) + 70); return S;
}
// The two abilities a soldier takes along, out of the four their class has.
export const abOk = (a, S) => !a.sk || !!S[a.sk];
// How strong a soldier is next to a plain one of the same level: [gun damage, how much they can take]
export function mightRaw(m) {
  const L = m.lvl, E = eqItems(m), S = soldierStats(m), k = (1 + (S.dmg || 0) / 100) * (1 + (S.rof || 0) / 100), own = (i) => i ? power(i) * k * (1 + ((S.mast || {})[GUNS[i.g].cls] || 0) / 100) : 0, plain = dps({ t: 'gun', g: 'vanguard', l: L, r: 0, up: 0, s: {}, fx: [], au: [] });
  return [Math.max(own(E.a), own(E.b), own(E.side)) / plain, S.maxHp / S.dr / (190 * HG(L))];
}
export const threat = (m) => THREAT(mightRaw(m), m.lvl);
