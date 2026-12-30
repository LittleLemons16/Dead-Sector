// The upgrade screen for guns and armour: slots, what goes into them, cores, and rewards for credits spent.
import { RAR, MAXSL, SLOTC, MAXGR, MAXCO, CORE, CORELVL } from './data.js';
import * as It from './items.js';
import { save, man, item, store as keep } from './items.js';
import { I } from './icons.js';
import { fmt } from './util.js';
import { CAMO, camoOf } from './camo.js';
const S = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, f1 = (v) => String(Math.round(v * 10) / 10), cash = (n) => `<small>${I.cash}${fmt(n)}</small>`;
const PIC = {
  dmg: S('M12 2.5l2 5.700 5.500-2.700-2.700 5.500 5.200 2-5.600 1.600 1.600 5.900-5-3.500-3.500 4.500-.500-6-6-.300 4.500-3.700L4 6.500l5.500 1.700z'), rof: S('M4 5.500l6.500 6.500L4 18.500M12 5.500l6.500 6.500-6.500 6.500'), pierce: S('M2.500 12h18M16 7.500l4.500 4.500-4.500 4.500M9.500 4v4.500M9.500 15.500V20'),
  blast: S('M12 8.500a3.500 3.500 0 1 0 0 7a3.500 3.500 0 1 0 0-7M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2.100 2.100M16.900 16.900L19 19M19 5l-2.100 2.100M7.100 16.900L5 19'), crit: S('M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 2v6M12 16v6M2 12h6M16 12h6'), mag: S('M8 3h9l-1.500 18H6.500zM8 8h8.500M7.500 12.500h8.500M7 17h9'), rel: I.reload,
  dot: S('M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-8z'), heal: S('M12 20.500S4.500 16 4.500 9.800A4 4 0 0 1 12 7.500a4 4 0 0 1 7.500 2.300C19.500 16 12 20.500 12 20.500zM12 10v6M9 13h6'), light: S('M4 20L15 9M6.500 17.500C5 9 11 4 20 4c0 9-5 15-13.500 13.500zM10 14h5'), ap: S('M12 2.500l8 3v6.500c0 5-4 8-8 9.500-4-1.500-8-4.500-8-9.500V5.500zM13 7l-3.500 5h5L11 17'),
  hp: S('M4 8l3-4 5 2 5-2 3 4-2 4v8H6v-8zM12 10v6M9 13h6'), arm: S('M12 2.500l8 3v6.500c0 5-4 8-8 9.500-4-1.500-8-4.500-8-9.500V5.500zM12 6v12M7.500 10h9'), regen: S('M2.500 12h4.500l2.500-6 4 12 2.500-6h5.500'), spd: S('M7 3v9l-3 3v3h16v-2.500c0-2-5-2-6-4.500V3zM4 21h16'), cd: S('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.500 2.500'), nade: S('M12 9a6 6 0 1 0 0 12a6 6 0 1 0 0-12M10 9V5h4v4M14 5l4 1.500V11'), tur: S('M6 10h9v5H6zM15 12h6M10.500 15v2M5 21l5.500-4 5.500 4'), luck: S('M12 3l2.700 5.800 6.300.800-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.800z'),
}, PLUS = S('M12 5v14M5 12h14'), NEXT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 7l5 5-5 5"/></svg>';
const slots = (n) => n === 1 ? '1 slot' : (n || 'no') + ' slots', prize = (w) => [w.core && (w.core > 1 ? w.core + ' cores' : '1 core'), w.sp && (w.sp > 1 ? w.sp + ' skill points' : '1 skill point'), w.am && `${w.am} loads of every ammo`, w.sc && fmt(w.sc) + ' scrap'].filter(Boolean).join(' and ');
// What one upgrade does: its first level, and what it grows to on this item
const grow = (it, k) => { const t = It.augTxt(it, k, 1); return it.gr > 1 ? `${t}, up to ${It.augVal(it, k, it.gr)}${It.augs(it)[k].d.includes('{v}%') ? '%' : ''}` : t; };

const kills = (it) => (save.gk || {})[it.g] || 0;

export const Bench = {
  // ---- camos: earned by kills with that kind of gun, free to put on and take off
  camoRow(it) { if (it.v === 4) return ''; const n = kills(it), K = Object.values(CAMO), nx = K.find((c) => c[1] > n), k = camoOf(it); return `<button class="cmr" data-do="camos:${it.id}"><span><b>Camo: ${k ? CAMO[k][0] : 'none'}</b><small>${nx ? `${fmt(n)} of ${fmt(nx[1])} kills to ${nx[0]}` : 'All of them earned'}</small></span><em>Change</em></button>`; },
  camos(id) {
    const it = item(id), n = kills(it), on = camoOf(it), one = (k, t, need) => { const ok = n >= need; return `<button class="cmo${on === k ? ' on' : ''}" data-do="camo:${id}:${k}" ${ok ? '' : 'disabled'} aria-pressed="${on === k}"><img alt="" src="${this.pic({ ...it, cm: k })}"><b>${t}</b><small>${on === k ? 'In use' : ok ? 'Earned' : `${fmt(n)} of ${fmt(need)} kills`}</small></button>`; };
    this.over(`<div class="box cmb"><div class="ahead"><div><h2>Camos</h2><div class="sub">${It.itemName(it)}. Earned by kills with this gun, and only for looks.</div></div><button class="btn bone" data-do="close">Done</button></div><div class="scr cms">${one('', 'No camo', 0)}${Object.entries(CAMO).map(([k, c]) => one(k, c[0], c[1])).join('')}</div></div>`, 'close');
  },
  camo(id, k) { const it = item(id); if (!it || k && !(CAMO[k] && kills(it) >= CAMO[k][1])) return; if (k) it.cm = k; else delete it.cm; keep(); this.app.snd.play('equip', .7); this.app.sceneSoon(); const y = document.querySelector('.cms').scrollTop; this.keepScroll(() => this.hq()); this.camos(id); document.querySelector('.cms').scrollTop = y; },
  gradeTxt: (it) => `Grade ${it.gr}, ${slots(it.sl)}`,
  // The small marks on a gun in a list: its grade, and a dot for every slot
  gradeDots: (it) => it.sl !== undefined ? `<span class="gd">${it.gr}${Array.from({ length: it.sl }, (_, i) => `<i class="${it.au[i] ? 'on' : ''}"></i>`).join('')}</span>` : '',
  // Slots as a row of buttons
  slotRow(it, on) { const tile = (i) => { const u = it.au[i], full = u && u[1] >= it.gr; return `<button class="ug${u ? '' : ' no'}${on === i ? ' on' : ''}" data-do="bench:${it.id}:${i}" aria-label="${u ? `${It.augs(it)[u[0]].n}, level ${u[1]} of ${it.gr}` : 'Empty slot'}">${u ? PIC[u[0]] : PLUS}<span>${u ? full ? 'Max' : `${u[1]} of ${it.gr}` : 'Empty'}</span>${u ? `<i style="width:${u[1] / it.gr * 100}%"></i>` : ''}</button>`; }; return `<div class="ugs">${Array.from({ length: it.sl }, (_, i) => tile(i)).join('')}${it.sl < MAXSL ? `<button class="ug no" data-do="bench:${it.id}:c" aria-label="Fifth slot, opens with ${SLOTC} cores">${I.lock}<span>Locked</span></button>` : ''}${on === undefined ? '' : `<button class="ug core${on === 'c' ? ' on' : ''}" data-do="bench:${it.id}:c" aria-label="Cores. You have ${save.core}">${I.core}<span>${save.core === 1 ? '1 core' : save.core > 9 ? save.core : save.core + ' cores'}</span></button>`}</div>`; },
  bench(id, s) {
    const it = item(id); if (!it || it.sl === undefined) return this.close(); if (s === undefined) s = it.au.length < it.sl ? it.au.length : it.sl ? 0 : 'c'; if (s !== 'c') s = Math.min(+s, it.au.length); if (s !== 'c' && s >= it.sl) s = it.sl ? it.sl - 1 : 'c'; if (this.bid !== id || this.bs !== s) this.sureR = 0; this.bid = id; this.bs = s;
    const u = s === 'c' ? null : it.au[s], c = u && It.augNext(it, s), nx = c ? { ...it, au: it.au.map((q, i) => i === s ? [q[0], q[1] + 1] : q) } : null, G = it.t === 'gun', a = G ? It.gunStats(it) : It.armorStats(it), b = nx && (G ? It.gunStats(nx) : It.armorStats(nx)), n = It.augAt(save.aug), step = It.augStep(n), from = n ? It.augStep(n - 1)[0] : 0;
    const R = (t, v, w, f = fmt) => `<div><b>${f(v)}${b && f(w) !== f(v) ? `<em class="up">${NEXT}${f(w)}</em>` : ''}</b><span>${t}</span></div>`, sec = (v) => f1(v) + 's', pc = (v) => Math.round(v * 100) + '%', thru = (v) => v > 20 ? 'All' : f1(v);
    const all = !G ? `<div class="sr">${R('health', a.hp, b && b.hp)}${R('armour', a.arm, b && b.arm, f1)}</div>` : `<div class="sr">${R('damage', It.dps(it), nx && It.dps(nx))}${R('shots/s', a.rof * (a.g.burst || 1), b && b.rof * (a.g.burst || 1), f1)}${R('magazine', a.mag, b && b.mag)}${R('reload', a.rel, b && b.rel, sec)}${R('critical', a.crit, b && b.crit, pc)}${a.g.blast ? R('blast', a.blast, b && b.blast) : R('pierces', a.pierce, b && b.pierce, thru)}</div>`;
    const old = document.querySelector('#ov .foc'), key = old && old.dataset.do, top = document.querySelector('#ov .br'), y = top && this.bk === id + s ? top.scrollTop : 0; this.bk = id + s;
    this.over(`<div class="box bench" style="--c:${RAR[it.r].c}${it.v === 2 ? ';--bk:1' : ''}"><div class="ahead"><div><h2>${It.itemName(it)}</h2><div class="sub rr">${it.v === 4 ? 'Premium' : RAR[it.r].n}, level ${it.l}, grade ${it.gr}</div></div><span class="wal"><span>${I.cash}${fmt(save.cr)}</span></span><button class="btn bone" data-do="close">Done</button></div>
      <div class="bn scr"><div class="bl"><div class="im"><img alt="" src="${this.pic(it)}"></div>${this.slotRow(it, s)}${all}</div><div class="br scr">${s === 'c' ? this.cores(it) : u ? this.fitted(it, s, u, c) : this.pickAug(it)}</div></div>
      <div class="rwd"><span>Next reward: <b>${prize(step[1])}</b></span><div class="bar"><i style="width:${Math.max(1, (save.aug - from) / (step[0] - from) * 100)}%"></i></div><span class="dim">Spend ${fmt(step[0] - save.aug + save.owe)} more on upgrades</span></div></div>`, 'close');
    const r = document.querySelector('#ov .br'); if (r) r.scrollTop = y; if (key) { const e = [...document.querySelectorAll('#ov [data-do]')].find((q) => q.dataset.do === key && !q.disabled); if (e) this.foc(e); }
  },
  fitted(it, i, [k, l], c) {
    const A = It.augs(it)[k], bk = It.augBack(it, i); return `<h3>${A.n}</h3><p class="dim">Level ${l} of ${it.gr}</p><p>${It.augTxt(it, k, l)}</p>${c ? `<p class="up">Level ${l + 1}: ${It.augTxt(it, k, l + 1)}</p><button class="btn red" data-do="augUp:${it.id}:${i}" ${save.cr < c ? 'disabled' : ''}>Upgrade${cash(c)}</button>` : `<p class="dim">${it.gr < MAXGR ? 'This is as far as this grade goes. A core can raise it.' : 'As good as it gets.'}</p>`}<button class="btn rst" data-do="augReset:${it.id}:${i}">${this.sureR ? 'Tap again to reset' : 'Reset'}${bk ? `<small>${I.cash}+${fmt(bk)}</small>` : ''}</button><p class="dim">${bk ? 'Empties this slot and gives back half of what you paid.' : 'Empties this slot. You paid nothing for this one, so no credits come back.'}</p>`;
  },
  pickAug(it) { return `<h3>Pick an upgrade for this slot</h3><p class="dim">You can reset it later and get half the credits back.</p>${It.augFree(it).map((k) => { const c = It.augCost(it, k, 1); return `<div class="ef">${PIC[k]}<span><b>${It.augs(it)[k].n}</b>${grow(it, k)}</span><button class="btn" data-do="augFit:${it.id}:${k}" ${save.cr < c ? 'disabled' : ''} aria-label="Fit ${It.augs(it)[k].n} for ${fmt(c)} credits">Fit${cash(c)}</button></div>`; }).join('')}`; },
  cores(it) {
    const row = (k, t, d, max) => { const u = It.coreUse[k], can = u.ok(it) && save.core >= u.n; return `<div class="ef"><span><b>${t}</b>${u.ok(it) ? d : max}</span><button class="btn" data-do="core:${it.id}:${k}" ${can ? '' : 'disabled'}>${u.n} core${u.n > 1 ? 's' : ''}</button></div>`; }, low = man().lvl < CORELVL;
    return `<h3>Cores</h3><p class="dim">Rare parts for gear you want to keep. They come from upgrade rewards and from bosses on Nightmare and harder.</p>${row('slot', 'Open the fifth slot', 'One more upgrade on this item', `All ${MAXSL} slots are open`)}${row('grade', 'Raise the grade', `${it.gr} now, ${MAXGR} at most. Every upgrade can go one level higher`, `Grade ${MAXGR} is the highest`)}${row('dmg', it.t === 'gun' ? '+5% damage' : '+5% health and armour', `${(it.co || 0) * 5}% now, ${MAXCO * 5}% at most`, `${MAXCO * 5}% is the most`)}
      <div class="ef"><span><b>Make a core</b>${low ? `From level ${CORELVL}` : `You have ${fmt(save.sc)} scrap`}</span><button class="btn" data-do="mkCore" ${It.canCore() ? '' : 'disabled'}>Make<small>${I.scrap}${fmt(CORE.sc)} ${I.cash}${fmt(CORE.cr)}</small></button></div>`;
  },
  upgraded(w, i) { keep(); const P = this.app.snd; P.play('rel1', .8, 0, 0, .8); P.play('ready', .5); if (w && w.length) { P.play('level', .5); this.toast('Reward: ' + w.map(prize).join(', ')); } this.keepScroll(() => this.hq()); this.bench(this.bid, i); const e = document.querySelector('#ov .ug.on'); if (e) e.classList.add('hit'); },
  augFit(id, k) { const w = It.augFit(id, k); if (w) this.upgraded(w, item(id).au.length - 1); },
  augUp(id, i) { const w = It.augUp(id, +i); if (w) this.upgraded(w, +i); },
  // Two taps, because half the credits are gone
  augReset(id, i) { if (!this.sureR) { this.sureR = 1; return this.bench(id, i); } this.sureR = 0; if (!It.augReset(id, +i)) return; keep(); this.app.snd.play('smash', .4); this.keepScroll(() => this.hq()); this.bench(id, item(id).au.length); },
  core(id, k) { if (It.spendCore(id, k)) this.upgraded(null, 'c'); },
  mkCore() { if (It.makeCore()) this.upgraded(null, 'c'); },
};
