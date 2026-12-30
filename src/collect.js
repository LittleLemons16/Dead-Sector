// The Collection: every gun in the game, in every rarity and every version, with its numbers and where it comes from.
import { BLACK1, REDLVL, GUNS, special, AUGR, RAR, VAR, GCLS, SETS, ARMOR, CRATES, PREMIUM, PREMLVL, NIGHTLVL, FX } from './data.js';
import * as It from './items.js';
import { save, man } from './items.js';
import { fmt } from './util.js';
import * as Co from './coop.js';
const f1 = (v) => String(Math.round(v * 10) / 10), VN = ['Normal', 'Redline', 'Black', 'Last Light'], LOW = [0, 2, 3, 3, 4], bit = (r, v) => 1 << (v ? 5 + v : r);
const pct = (v) => (v >= 10 ? Math.round(v) : v >= 1 ? f1(v) : v.toFixed(2)) + '%', shares = (w) => { const t = w.reduce((a, b) => a + b, 0); return w.map((v) => v / t * 100); };
const show = (k, r, v, l) => v === 4 ? It.makePremium(k, l) : { t: 'gun', g: k, l, r, s: {}, fx: [], up: 0, ...(v ? { v } : {}) };

// The kind that holds this rarity most often
const bestBox = (r) => { const l = man().lvl, c = Object.entries(CRATES).filter(([k]) => k !== 'black').map(([, c]) => [c.n, shares(It.oddsAt(c.f, l))[r]]).sort((a, b) => b[1] - a[1])[0]; return `${c[0]}, ${pct(c[1])}`; };

export const Collect = {
  arsenal() { this.gc = ['helmet', 'vest', 'gloves', 'pants', 'boots'].includes(this.slot) ? 'Armour' : this.gc === 'Armour' ? GCLS[0] : this.gc; this.hq('guns'); },
  t_guns() {
    const c = this.gc = this.gc || GCLS[0], m = man(), prem = c === 'Premium', K = prem ? Object.keys(PREMIUM) : Object.keys(GUNS).filter((k) => GUNS[k].cls === c).sort((a, b) => GUNS[a].lvl - GUNS[b].lvl), tabs = `<div class="ctop"><button class="bk" data-do="hq:loadout" aria-label="Back to loadout"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.500 6.500"/></svg></button><div class="atabs">${[...GCLS, 'Premium', 'Armour'].map((k) => `<button class="${k === c ? 'on' : ''}" data-do="gcls:${k}">${k}</button>`).join('')}</div></div>`;
    setTimeout(() => { const t = document.querySelector('#hq .atabs'), on = t && t.querySelector('.on'); if (on) t.scrollLeft = on.offsetLeft - 60; });
    if (c === 'Armour') return `<div class="body colx">${tabs}<div class="scr asets">${this.sets(m)}</div></div>`;
    if (!K.includes(this.gg)) this.gg = K[0]; const k = this.gg, v = prem ? 4 : this.gv = this.gv === undefined || this.gv > 3 ? 0 : this.gv, r = prem ? 4 : Math.max(this.gr || 0, LOW[v]), g = GUNS[k], L = this.lvl(k, m), it = show(k, r, v, L), a = It.gunStats(it), C = save.col, all = Object.keys(GUNS), found = prem ? K.filter((q) => (C[q] || 0) & bit(4, 4)).length : all.filter((q) => (C[q] || 0) & (v ? bit(0, v) : 63)).length;
    const n = (save.mast || {})[c] || 0, rk = It.mastRank(c), S = (t, x) => `<div><b>${x}</b><span>${t}</span></div>`, name = prem ? PREMIUM[k].n : g.n, has = (C[k] || 0) & bit(r, v), pel = g.pel || 1;
    const tile = (q) => { const b = C[q] || 0; return `<button class="cg${q === k ? ' on' : ''}" data-do="gun:${q}"><img alt="" src="${this.pic(show(q, v ? LOW[v] : 0, v, 1))}"><b>${prem ? PREMIUM[q].n : g && GUNS[q].n}</b><span class="fd" aria-label="${b ? 'Found' : 'Not found yet'}">${prem ? (b & bit(4, 4) ? 'Owned' : fmt(PREMIUM[q].c)) : v ? (b & bit(0, v) ? 'Found' : 'Not found') : RAR.map((x, i) => `<i style="${b & 1 << i ? 'background:' + x.c : ''}"></i>`).join('')}</span></button>`; };
    return `<div class="body colx">${tabs}<div class="colg"><div class="cl"><div class="ci"><span>${prem ? `${found} of ${K.length} owned` : `${found} of ${all.length} ${v ? VN[v] + ' ' : ''}guns found`}</span>${prem ? '' : `<span>Mastery: +${rk * 3}% damage${It.MAST[rk] ? `, next at ${fmt(It.MAST[rk])} kills (${fmt(n)})` : ''}</span>`}</div><div class="scr cgs">${K.map(tile).join('')}</div></div>
      <div class="det" style="--c:${RAR[r].c}${v === 2 ? ';--bk:1' : ''}"><div class="hd"${v === 2 ? ' style="--bk:1"' : ''}><div class="im"><img alt="" src="${this.pic(it)}"></div><div><h2>${v && !prem ? VN[v] + ' ' : ''}${name}</h2><div class="sub rr">${prem ? 'Premium' : RAR[r].n}${has ? ', found' : ''}</div></div>${Co.active() ? '' : '<button class="btn bone try" data-do="tryGun">Try it</button>'}</div><div class="in scr">
      ${prem ? '' : `<div class="seg vs">${VN.map((t, i) => `<button class="${i === v ? 'on' : ''}" data-do="gver:${i}">${this.gim(show(k, Math.max(r, LOW[i]), i, 1))}<span>${t}</span></button>`).join('')}</div><div class="rs">${RAR.map((x, i) => `<button class="${i === r ? 'on' : ''}" style="--c:${x.c}" data-do="grar:${i}" ${i < LOW[v] ? 'disabled' : ''}>${i < LOW[v] ? '' : this.gim(show(k, i, v, 1))}<b>${x.n}</b><span>${i < LOW[v] ? 'None' : fmt(It.dps(show(k, i, v, L)))}</span></button>`).join('')}</div>`}
      <div class="sr">${S('damage', fmt(It.dps(it)))}${S('per shot', fmt(a.dmg) + (pel > 1 ? ' x ' + pel : ''))}${S('shots/s', f1(a.rof * (g.burst || 1)))}${S('magazine', a.mag)}${S('reload', f1(a.rel) + 's')}${S('spare ammo', g.side ? 'Endless' : fmt(It.reserve(a)))}${S('critical', Math.round(a.crit * 100) + '%')}${S('pierces', a.pierce > 20 ? 'All' : a.pierce || 'None')}</div>
      ${g.t ? `<div class="tr">${g.t}</div>` : ''}${v ? `<div class="tr"><b>${VAR[v].n}.</b> ${VAR[v].d}</div>` : ''}${prem ? `<div class="tr">${it.fx.map(([q]) => FX[q].n).join(' and ')} built in.</div>` : ''}<div class="tr">${prem ? 'Four upgrade slots, grade 10.' : `Four upgrade slots, grade ${AUGR[r].g.join(' to ')}.`}</div><div class="tr dim">${this.where(k, r, v)}</div></div></div></div></div>`;
  },
  // To the firing range with the gun on show. The other versions, or your own guns, are one swap away
  tryGun() {
    const k = this.gg, v = this.gc === 'Premium' ? 4 : this.gv, m = man(), L = this.lvl(k, m); if (v === 4) return this.tryIt(It.makePremium(k, L)); const r = Math.max(this.gr || 0, LOW[v]);
    this.app.range([v, ...[0, 1, 2, 3].filter((q) => q !== v)].map((q) => show(k, Math.max(r, LOW[q]), q, L)), L, () => this.hq('guns'));
  },
  tryIt(it, back) { const E = It.eqItems(man()); this.close(); this.app.range([it, ...[E.a, E.b].filter((q) => q && q.g !== it.g)], it.l, back || (() => this.hq('guns'))); },
  lvl(k, m) { return Math.max(GUNS[k].lvl, m.lvl, this.gc === 'Premium' ? PREMLVL : 1); },
  where(k, r, v) {
    const g = GUNS[k], from = g.lvl; if (v === 4) return `The shop, for ${fmt(PREMIUM[k].c)} credits, from level ${PREMLVL}.`;
    if (v === 2) return `Only in Black Strongboxes, from bosses on Nightmare and harder. Those open at level ${NIGHTLVL}${from > NIGHTLVL ? `, and this gun turns up from level ${from}` : ''}. ${pct(shares(CRATES.black.f)[r])} of Black gear is ${RAR[r].n}.`;
    if (v === 3) return `Only on Extinction and Zero Hour, and only Epic or better${from > NIGHTLVL ? `, from level ${from}` : ''}.`;
    const q = `${special(k) ? 'Rare. ' : ''}Turns up from level ${v ? Math.max(REDLVL, from) : from}, in strongboxes from bosses or the shop, on any difficulty.`; return v ? `${q} About 1 in 8 guns that are Rare or better is a Redline.` : `${q} ${RAR[r].lv > man().lvl ? `${RAR[r].n} guns start at level ${RAR[r].lv}.` : `Best place to find ${RAR[r].n}: ${bestBox(r)}.`}`;
  },
  gcls(c) { this.gc = c; this.hq(); }, gun(k) { this.gg = k; this.keepScroll(() => this.hq()); },
  gver(v) { this.gv = +v; this.keepScroll(() => this.hq()); }, grar(r) { this.gr = +r; this.keepScroll(() => this.hq()); },
  sets(m) {
    const S = It.soldierStats(m); return `<p class="dim">Every set also comes in Black, with 35% more health and armour. Only in Black Strongboxes, from bosses on Nightmare and harder.</p>` + SETS.map((s, k) => ({ s, k })).sort((a, b) => a.s.lvl - b.s.lvl).map(({ s, k }) => { const n = S.sets[k] || 0, own = It.PARTS.map((p) => save.bag.some((i) => i.t === p && It.setOf(i) === k)); return `<div class="aset"><h3>${s.n}<small>${s.hard && !own.some(Boolean) ? 'Extinction and Zero Hour only' : s.deep && !own.some(Boolean) ? `Epic or better, from level ${s.lvl - 1}` : m.lvl + 2 < s.lvl ? 'Drops from level ' + Math.max(1, s.lvl - 1) : n ? `Wearing ${n} of 5` : `You own ${own.filter(Boolean).length} of 5`}</small></h3><div class="five">${It.PARTS.map((p, q) => `<img class="${own[q] ? '' : 'dim'}" alt="${s.n} ${ARMOR[p].n}${own[q] ? '' : ', not found yet'}" src="${this.pic({ t: p, k, r: 0 })}">`).join('')}</div><p class="${n >= 3 ? 'got' : ''}">3 pieces: ${s.d3}</p><p class="${n >= 5 ? 'got' : ''}">5 pieces: ${s.d5}</p></div>`; }).join('');
  },
  // What a strongbox can hold, in plain numbers
  odds(k) {
    const c = CRATES[k], l = man().lvl, A = shares(It.oddsAt(c.f, l)), nx = RAR.filter((r) => l < r.lv); this.over(`<div class="box sm od"><h2 class="st">${c.n}</h2><p class="dim">${k === 'black' ? 'One Black gun or piece of Black armour.' : 'One gun or piece of armour.'} ${k === 'black' ? `${c.w}% of boss drops on Nightmare and harder, and a ${BLACK1 * 100}% chance the first time you clear a mission there.` : `${c.w}% of boss drops.${c.c ? '' : ' Not sold in the shop.'}`}</p><table>${RAR.map((r, i) => A[i] ? `<tr><td style="color:color-mix(in srgb,${r.c} 72%,#fff)">${r.n}</td><td>${pct(A[i])}</td></tr>` : '').join('')}</table>${nx.length ? `<p class="dim">At level ${l}. ${nx.map((r) => `${r.n} starts at ${r.lv}`).join(', ')}.</p>` : ''}<button class="btn bone" data-do="close">Done</button></div>`, 'close');
  },
};
