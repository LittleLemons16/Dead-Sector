// The Collection: every gun in the game, in every rarity and every version, with its numbers and where it comes from.
import { GUNS, RAR, VAR, GCLS, SETS, ARMOR, CRATES, PREMIUM, PREMLVL, NIGHTLVL, FX, MAXLVL } from './data.js';
import * as It from './items.js';
import { save, man } from './items.js';
import { fmt } from './util.js';
const f1 = (v) => String(Math.round(v * 10) / 10), VN = ['Normal', 'Redline', 'Black', 'Last Light'], LOW = [0, 2, 3, 3, 4], bit = (r, v) => 1 << (v ? 5 + v : r);
const pct = (v) => (v >= 10 ? Math.round(v) : v >= 1 ? f1(v) : v.toFixed(2)) + '%', shares = (w) => { const t = w.reduce((a, b) => a + b, 0); return w.map((v) => v / t * 100); };
const show = (k, r, v, l) => v === 4 ? It.makePremium(k, l) : { t: 'gun', g: k, l, r, s: {}, fx: [], up: 0, ...(v ? { v } : {}) };

export const Collect = {
  arsenal() { this.gc = ['helmet', 'vest', 'gloves', 'pants', 'boots'].includes(this.slot) ? 'Armour' : this.gc === 'Armour' ? GCLS[0] : this.gc; this.hq('guns'); },
  t_guns() {
    const c = this.gc = this.gc || GCLS[0], m = man(), prem = c === 'Premium', K = prem ? Object.keys(PREMIUM) : Object.keys(GUNS).filter((k) => GUNS[k].cls === c).sort((a, b) => GUNS[a].lvl - GUNS[b].lvl), tabs = `<div class="atabs">${[...GCLS, 'Premium', 'Armour'].map((k) => `<button class="${k === c ? 'on' : ''}" data-do="gcls:${k}">${k}</button>`).join('')}</div>`;
    setTimeout(() => { const t = document.querySelector('#hq .atabs'), on = t && t.querySelector('.on'); if (on) t.scrollLeft = on.offsetLeft - 60; });
    if (c === 'Armour') return `<div class="body colx">${tabs}<div class="scr asets">${this.sets(m)}</div></div>`;
    if (!K.includes(this.gg)) this.gg = K[0]; const k = this.gg, v = prem ? 4 : this.gv = this.gv === undefined || this.gv > 3 ? 0 : this.gv, r = prem ? 4 : Math.max(this.gr || 0, LOW[v]), g = GUNS[k], L = this.lvl(k, m), it = show(k, r, v, L), a = It.gunStats(it), C = save.col, all = Object.keys(GUNS), found = prem ? K.filter((q) => (C[q] || 0) & bit(4, 4)).length : all.filter((q) => (C[q] || 0) & (v ? bit(0, v) : 63)).length;
    const n = (save.mast || {})[c] || 0, rk = It.mastRank(c), S = (t, x) => `<div><b>${x}</b><span>${t}</span></div>`, name = prem ? PREMIUM[k].n : g.n, has = (C[k] || 0) & bit(r, v), pel = g.pel || 1;
    const tile = (q) => { const b = C[q] || 0; return `<button class="cg${q === k ? ' on' : ''}" data-do="gun:${q}"><img alt="" src="${this.pic(show(q, v ? LOW[v] : 0, v, 1))}"><b>${prem ? PREMIUM[q].n : g && GUNS[q].n}</b><span class="fd" aria-label="${b ? 'Found' : 'Not found yet'}">${prem ? (b & bit(4, 4) ? 'Owned' : fmt(PREMIUM[q].c)) : v ? (b & bit(0, v) ? 'Found' : 'Not found') : RAR.map((x, i) => `<i style="${b & 1 << i ? 'background:' + x.c : ''}"></i>`).join('')}</span></button>`; };
    return `<div class="body colg"><div class="cl">${tabs}<div class="ci"><span>${prem ? `${found} of ${K.length} owned` : `${v ? VN[v] + ' guns' : 'Guns'} found: ${found} of ${all.length}`}</span>${prem ? '' : `<span>${c} mastery ${rk}, +${rk * 3}% damage${It.MAST[rk] ? `. Next at ${fmt(It.MAST[rk])} kills, you have ${fmt(n)}` : ''}</span>`}</div><div class="scr cgs">${K.map(tile).join('')}</div></div>
      <div class="det" style="--c:${RAR[r].c}"><div class="im"><img alt="" src="${this.pic(it)}"></div><div class="in scr"><h2 class="st">${v && !prem ? VN[v] + ' ' : ''}${name}</h2><div class="sub rr">${prem ? 'Premium' : RAR[r].n} ${g.cls.toLowerCase()}${has ? ', found' : ''}</div>
      ${prem ? '' : `<div class="seg vs">${VN.map((t, i) => `<button class="${i === v ? 'on' : ''}" data-do="gver:${i}">${t}</button>`).join('')}</div><div class="rs">${RAR.map((x, i) => `<button class="${i === r ? 'on' : ''}" style="--c:${x.c}" data-do="grar:${i}" ${i < LOW[v] ? 'disabled' : ''}><b>${x.n}</b><span>${i < LOW[v] ? 'None' : fmt(It.dps(show(k, i, v, L)))}</span></button>`).join('')}</div>`}
      <div class="sr">${S('damage a second', fmt(It.dps(it)))}${S('damage a shot', fmt(a.dmg) + (pel > 1 ? ' x ' + pel : ''))}${S('shots a second', f1(a.rof * (g.burst || 1)))}${S('magazine', a.mag)}${S('reload', f1(a.rel) + 's')}${S('spare ammo', g.side ? 'No limit' : fmt(It.reserve(a)))}${S('critical chance', Math.round(a.crit * 100) + '%')}${S('goes through', a.pierce > 20 ? 'Everything' : a.pierce ? a.pierce + (a.pierce > 1 ? ' bodies' : ' body') : 'Nothing')}</div>
      <div class="seg gls2">${this.lvls(k, m).map((l, i) => `<button class="${l === L ? 'on' : ''}" data-do="glvl:${i}">Level ${l}</button>`).join('')}</div>
      ${g.t ? `<div class="tr">${g.t}</div>` : ''}${v ? `<div class="tr"><b>${VAR[v].n}.</b> ${VAR[v].d}</div>` : ''}<div class="tr">${prem ? it.fx.map(([q]) => FX[q].n).join(' and ') + ' built in.' : this.extra(r, v)}</div><div class="tr"><b>Where to get it.</b> ${this.where(k, r, v)}</div></div></div></div>`;
  },
  lvls(k, m) { return [...new Set([Math.max(GUNS[k].lvl, m.lvl, this.gc === 'Premium' ? PREMLVL : 1), 50, MAXLVL])].sort((a, b) => a - b); },
  lvl(k, m) { const L = this.lvls(k, m), me = Math.max(GUNS[k].lvl, m.lvl, this.gc === 'Premium' ? PREMLVL : 1); return this.gl === undefined ? me : L[Math.min(this.gl, L.length - 1)]; },
  extra(r, v) { const s = RAR[r].st, e = It.fxCount(r) + (v > 1 ? 1 : 0), p = [s && `${s} random bonus${s > 1 ? 'es' : ''}`, e && `${e} special effect${e > 1 ? 's' : ''}`].filter(Boolean); return p.length ? `Each one you find also has ${p.join(' and ')}, on top of these numbers.` : 'Comes with no bonuses.'; },
  where(k, r, v) {
    const g = GUNS[k], from = Math.max(1, g.lvl - 1); if (v === 4) return `The shop, for ${fmt(PREMIUM[k].c)} credits, from level ${PREMLVL}.`;
    if (v === 2) return `Only in Black Crates, from bosses on Nightmare and harder. Those open at level ${NIGHTLVL}. ${pct(shares(CRATES.black.first)[r])} of Black gear is ${RAR[r].n}.`;
    if (v === 3) return 'Only on Extinction and Zero Hour, and only Epic or better.';
    const q = `Turns up from level ${v ? Math.max(12, from) : from}, in crates from bosses or the shop.`; return v ? `${q} About 1 in 8 guns that are Rare or better is a Redline.` : `${q} ${RAR[r].lv > man().lvl ? `${RAR[r].n} guns start at level ${RAR[r].lv}.` : `${pct(shares(It.oddsAt(CRATES.field.first, man().lvl))[r])} of what a Field Crate holds is ${RAR[r].n}.`}`;
  },
  gcls(c) { this.gc = c; this.hq(); }, gun(k) { this.gg = k; this.keepScroll(() => this.hq()); },
  gver(v) { this.gv = +v; this.keepScroll(() => this.hq()); }, grar(r) { this.gr = +r; this.keepScroll(() => this.hq()); }, glvl(i) { this.gl = +i; this.keepScroll(() => this.hq()); },
  sets(m) {
    const S = It.soldierStats(m); return `<p class="dim">Every set also comes in Black, with 35% more health and armour. Only in Black Crates, from bosses on Nightmare and harder.</p>` + SETS.map((s, k) => ({ s, k })).sort((a, b) => a.s.lvl - b.s.lvl).map(({ s, k }) => { const n = S.sets[k] || 0, own = It.PARTS.map((p) => save.bag.some((i) => i.t === p && It.setOf(i) === k)); return `<div class="aset"><h3>${s.n}<small>${s.hard && !own.some(Boolean) ? 'Extinction and Zero Hour only' : m.lvl + 2 < s.lvl ? 'Drops from level ' + Math.max(1, s.lvl - 1) : n ? `Wearing ${n} of 5` : `You own ${own.filter(Boolean).length} of 5`}</small></h3><div class="five">${It.PARTS.map((p, q) => `<img class="${own[q] ? '' : 'dim'}" alt="${s.n} ${ARMOR[p].n}${own[q] ? '' : ', not found yet'}" src="${this.pic({ t: p, k, r: 0 })}">`).join('')}</div><p class="${n >= 3 ? 'got' : ''}">3 pieces: ${s.d3}</p><p class="${n >= 5 ? 'got' : ''}">5 pieces: ${s.d5}</p></div>`; }).join('');
  },
  // What a crate can hold, in plain numbers
  odds(k) {
    const c = CRATES[k], l = man().lvl, A = shares(It.oddsAt(c.first, l)), B = shares(It.oddsAt(c.rest, l)), nx = RAR.filter((r) => l < r.lv), two = c.n2 > 1; this.over(`<div class="box sm od"><h2 class="st">${c.n}</h2><p class="dim">${c.d}</p><table><tr><th></th><th>${two ? k === 'black' ? 'Black gear' : 'First item' : 'Chance'}</th>${two ? `<th>${c.n2 > 2 ? 'The others' : 'Other item'}</th>` : ''}</tr>${RAR.map((r, i) => `<tr><td style="color:color-mix(in srgb,${r.c} 72%,#fff)">${r.n}</td><td>${A[i] ? pct(A[i]) : 'None'}</td>${two ? `<td>${B[i] ? pct(B[i]) : 'None'}</td>` : ''}</tr>`).join('')}</table>${nx.length ? `<p class="dim">Your level: ${l}. ${nx.map((r) => `${r.n} starts at ${r.lv}`).join(', ')}.</p>` : ''}<button class="btn bone" data-do="close">Done</button></div>`, 'close');
  },
};
