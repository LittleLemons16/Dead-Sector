// The big moments: a boss walking in, the results of a mission, and opening the strongboxes you won.
import { GUNS, RAR, CRATES, MISSIONS, FX, AFX, GSTAT, ASTAT, xpFor, RANKS, rankXp, MAXLVL } from './data.js';
import * as It from './items.js';
import * as Link from './link.js';
import * as Co from './coop.js';
import { save, man, item, store as keep } from './items.js';
import { I, pic, portrait, crate } from './icons.js';
import { esc, fmt, clamp, rand, clock } from './util.js';
import { lb } from './rush.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, slotOf = (i) => i.t !== 'gun' ? i.t : GUNS[i.g].side ? 'side' : 'a', stat = (T, k, v) => `+${v}${T[k][3]} ${T[k][0].toLowerCase()}`;
const mss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// Sparks and scraps flying out of a box
function burst(cv, col, n) {
  const g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), W = cv.width = cv.clientWidth * k, H = cv.height = cv.clientHeight * k, u = Math.min(W, H) / 100, C = [col, col, '#ece7da', '#ffd98a'];
  const L = Array.from({ length: n }, () => { const a = -Math.PI / 2 + rand(-1.25, 1.25), v = rand(40, 190) * u; return { x: W / 2 + rand(-9, 9) * u, y: H * .56, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(.5, 1.7) * u, r: rand(0, 6), w: rand(-9, 9), t: rand(.7, 1.5), c: C[Math.random() * 4 | 0], l: Math.random() < .5 }; });
  let t0 = performance.now(); const step = (t) => { if (!cv.isConnected) return; const dt = Math.min(.04, (t - t0) / 1000); t0 = t; g.clearRect(0, 0, W, H); let on = 0; for (const p of L) { if ((p.t -= dt) <= 0) continue; on = 1; p.vy += 230 * u * dt; p.vx *= 1 - dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; g.globalAlpha = Math.min(1, p.t * 2.5); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); if (p.l) { g.rotate(Math.atan2(p.vy, p.vx)); g.fillRect(-p.s * 2.6, -p.s * .28, p.s * 5.2, p.s * .56); } else { g.rotate(p.r); g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .7); } g.restore(); } if (on) requestAnimationFrame(step); }; requestAnimationFrame(step);
}

export const Moments = {
  // ---------------------------------------------------------------- a boss walks in
  meetBoss(e) { const M = $('#meet'), cut = !Co.active() && this.app.g.cine > 0; this.meetOff(); M.firstChild.textContent = e.n; M.firstChild.style.color = e.r ? RAR[e.r].c : ''; M.lastChild.textContent = e.t; M.className = cut ? 'cut' : ''; M.hidden = false; if (cut) { document.body.classList.add('cine'); this.mt1 = setTimeout(() => document.body.classList.remove('cine'), 1600); } this.mt2 = setTimeout(() => { M.hidden = true; }, 3100); this.app.inp.buzz(60); },
  meetOff() { clearTimeout(this.mt1); clearTimeout(this.mt2); $('#meet').hidden = true; document.body.classList.remove('cine'); },

  // ---------------------------------------------------------------- strongboxes
  unbox(k, pay) { if (pay) { const c = It.crateCost(k); if (!c || save.cr < c) return; save.cr -= c; } else { if (!save.crates[k]) return; save.crates[k]--; } this.won = null; this.reveal(k, this.take1(k)); },
  take1(k) { const it = It.openCrate(k, man().lvl); it.nw = 1; save.bag.push(it); keep(); return it; },
  // The ones from the mission that just ended, one after another
  openWon() { this.app.home(); this.won = Object.entries(this.res.crates).flatMap(([k, n]) => Array(n).fill(k)); this.nextWon(); },
  nextWon() { const k = this.won && this.won.shift(); if (!k || !save.crates[k]) return this.toHq('deploy'); save.crates[k]--; this.reveal(k, this.take1(k)); },
  reveal(k, it) {
    clearTimeout(this.bx1); const S = this.app.snd, ch = 620 + it.r * 130, id = this.bxn = (this.bxn || 0) + 1, at = (t, f) => setTimeout(() => this.bxn === id && $('.ubx') && f(), t); this.bxi = [k, it];
    this.over(`<div class="ubx" data-do="skipBox" style="--c:${RAR[it.r].c};--b:${hexs(CRATES[k].col[0])};--t:${ch}ms"><canvas></canvas><i class="rays"></i><i class="glw"></i><div class="bxp"><img class="u0" alt="${CRATES[k].n}" src="${crate(this.r, k)}"><img class="u1" alt="" src="${crate(this.r, k, 1)}"></div><i class="fls"></i><div class="open bxo"></div></div>`, 'skipBox');
    if (calm()) return this.pop(); S.play('smash', .22, 0, 0, .55); at(230, () => { $('.ubx').classList.add('go'); S.play('charge', .55, 0, 0, 1200 / ch); this.app.inp.buzz(20); }); this.bx1 = at(260 + ch, () => this.pop());
  },
  skipBox() { this.pop(); },
  pop() {
    clearTimeout(this.bx1); const U = $('.ubx'); if (!U || U.classList.contains('pop')) return; const [, it] = this.bxi, S = this.app.snd; U.classList.add('pop'); U.classList.toggle('hot', it.r > 2); U.removeAttribute('data-do'); S.play('smash', .5); S.play('rar' + it.r, .6); if (it.r > 3) S.play('boom', .35, 0, 0, .7); this.app.inp.buzz(30 + it.r * 25); if (!calm()) burst($('canvas', U), RAR[it.r].c, 40 + it.r * 26);
    const w = this.won, n = w ? w.length : sum(save.crates), nx = w ? 0 : save.crates[this.bxi[0]] ? this.bxi[0] : Object.keys(CRATES).find((q) => save.crates[q]), b = this.beats(it), G = Co.active() && Link.Room.role === 'guest', again = this.rc && !this.resNx;
    const eq = b ? `<button class="btn" data-do="wearNew:${it.id}">Equip</button>` : '', go = w ? n ? `<button class="btn red" data-do="nextWon">Next strongbox (${n})</button>` : `<button class="btn" data-do="toHq:loadout">See loadout</button><button class="btn red" data-do="${G ? 'toHq:loadout' : again ? 'again' : 'toHq:deploy'}">${G ? 'Wait for the host' : again ? 'Go again' : 'Next mission'}</button>` : `<button class="btn bone" data-do="keepAll">Keep</button>${nx ? `<button class="btn red" data-do="unbox:${nx}">Open next (${n})</button>` : ''}`;
    $('.bxo', U).innerHTML = `<div class="drops">${this.cardFor(it, 0, b)}</div><div class="row">${eq}${go}</div>`; this.back = w ? 'toHq' : 'keepAll'; this.focus();
  },
  // What a new item would replace, if it is better than that
  beats(it) { const m = man(); if (!It.canUse(m, it)) return null; let s = slotOf(it); if (s === 'a') { const a = item(m.eq.a), b = item(m.eq.b); if (!a) s = 'a'; else if (!b || It.power(b) < It.power(a)) s = It.power(it) > It.power(a) ? 'a' : 'b'; else s = It.power(it) > It.power(b) ? 'b' : 'a'; } const old = item(m.eq[s]); return !old || It.power(it) > It.power(old) ? { s, old } : null; },
  wearNew(id) { const it = item(id), b = it && this.beats(it), m = man(); if (!b) return; m.eq[b.s] = it.id; delete it.nw; keep(); this.app.snd.play('equip', .7); this.app.sceneSoon(); const e = $('[data-do^="wearNew"]'); if (e) { e.textContent = 'Equipped'; e.disabled = true; } const u = $('.card .up'); if (u) u.textContent = 'Equipped'; },
  unboxAll() { const got = []; for (const k in CRATES) while (save.crates[k] > 0 && got.length < 60) { save.crates[k]--; got.push(It.openCrate(k, man().lvl)); } if (!got.length) return; got.sort((a, b) => b.r - a.r || It.power(b) - It.power(a)); for (const i of got) { i.nw = 1; save.bag.push(i); } keep(); this.app.snd.play('smash', .5); this.app.snd.play('rar' + got[0].r, .55); this.over(`<div class="open many"><h2 class="st">${got.length} items</h2><div class="scr"><div class="found">${got.map((q) => this.tile({ ...q, nw: 0 }, null, { eq: {} }, 'noop')).join('')}</div></div><div class="row"><button class="btn bone" data-do="keepAll">Keep</button><button class="btn" data-do="toLoad">See loadout</button></div></div>`, 'keepAll'); }, toLoad() { this.close(); this.hq('loadout'); },
  cardFor(i, n = 0, b = null) { const gun = i.t === 'gun', T = gun ? FX : AFX; return `<div class="card" style="--c:${RAR[i.r].c}${i.v === 2 ? ';--bk:1' : ''};animation-delay:${n * .24}s"><span class="ra">${RAR[i.r].n}, level ${i.l}</span><img alt="" src="${pic(this.r, i)}"><b>${It.itemName(i)}</b>${b ? `<span class="up">${b.old ? `Better than your ${esc(It.itemName(b.old))}` : 'Fills an empty slot'}</span>` : ''}<small>${gun ? GUNS[i.g].cls + '. ' + fmt(It.dps(i)) + ' damage/s' : fmt(It.armorStats(i).hp) + ' health'}${i.sl !== undefined ? '. ' + this.gradeTxt(i) : ''}${Object.keys(i.s).length ? '. ' + Object.entries(i.s).slice(0, 3).map(([k, v]) => stat(gun ? GSTAT : ASTAT, k, v)).join(', ') : ''}</small>${(i.au || []).map(([k, l]) => `<small><strong>${It.augs(i)[k].n} ${l}.</strong> ${It.augTxt(i, k, l)}</small>`).join('')}${i.fx.map(([k, q]) => `<small><strong>${T[k].n}.</strong> ${this.effect(k, q, T)}</small>`).join('')}</div>`; },
  keepAll() { this.close(); this.hq(); },

  // ---------------------------------------------------------------- results
  results(R, cfg) {
    this.meetOff(); const E = cfg.type === 'endless', Q = cfg.type === 'rush', C = Object.entries(R.crates).filter(([, n]) => n), N = sum(R.crates), i = MISSIONS.findIndex((m) => m.id === cfg.id), nx = R.win && i >= 0 && MISSIONS[i + 1], m = man(), GU = Co.active() && Link.Room.role === 'guest'; this.rc = cfg; this.res = R; this.resNx = nx;
    const st = R.win && !E && !Q ? `<span class="stars">${[0, 1, 2].map((q) => I.star.replace('class="i"', `class="i${q < R.stars ? '' : ' no'}"`)).join('')}</span>` : '';
    const say = Q ? R.win ? `${R.rt ? `Fighting time ${clock(R.rt)}. ` : ''}${R.newR ? 'Your fastest yet.' : lb().r && R.rt ? `Your fastest: ${clock(lb().r)}.` : ''}` : `${esc(R.why)}. ${R.rush ? 'The strongbox you earned is yours.' : 'Beat one boss for a strongbox.'}` : R.lost ? `You lost half: ${fmt(R.lost.cr)} credits${R.lost.n ? ` and ${R.lost.n === 1 ? 'a strongbox' : R.lost.n + ' strongboxes'}` : ''}.${R.best ? ' A new best wave, though.' : ''}` : E ? `${R.safe ? 'You got out with everything. ' : ''}${R.best ? 'A new best.' : `Best wave ${save.best[save.cls] || 0}.`}` : R.win ? R.saved ? `${R.saved[0]} of ${R.saved[1]} survivors out.${R.stars > 2 ? ' Every cache opened.' : ' More stars: bring everyone out, open every cache.'}` : R.stars > 2 ? 'Nobody down, every cache opened.' : `More stars: ${save.set.solo ? 'do not go down' : 'nobody goes down'}, open every cache.` : esc(R.why) + '. You keep what you picked up.';
    const num = (v, n, f = '') => `<div><b data-n="${v}" data-f="${f}">${f === 't' ? mss(v) : f + fmt(v)}</b><span>${n}</span></div>`, go = GU ? ['toHq:loadout', 'Wait for the host'] : nx ? ['toHq:deploy', 'Next mission'] : ['again', 'Go again'];
    const btns = `${C.length ? `<button class="btn red" data-do="openWon">Open strongbox${N > 1 ? `es (${N})` : ''}</button>` : ''}<button class="btn${C.length ? '' : ' red'}" data-do="${go[0]}">${go[1]}</button>${R.ups ? '<button class="btn" data-do="toHq:skills">Skill points</button>' : C.length ? '' : '<button class="btn" data-do="toHq:deploy">Menu</button>'}`;
    const won = C.length || R.core ? `<div class="cw n${Math.min(3, C.length + (R.core ? 1 : 0))}">${C.map(([k, n]) => `<div><img alt="" src="${crate(this.r, k)}"><b>${n > 1 ? n + ' ' : ''}${CRATES[k].s}</b></div>`).join('')}${R.core ? `<div class="co1">${I.core}<b>Core</b></div>` : ''}</div>` : '', found = R.items.length ? `<div class="scr"><div class="found">${R.items.slice().sort((a, b) => b.r - a.r).map((q) => this.tile({ ...q, nw: 0 }, null, { eq: {} }, 'noop')).join('')}</div></div>` : '';
    this.over(`<div class="fin${R.win || E || R.rush ? '' : ' lost'}"><div class="fl"><div class="rh"><h2 class="st">${E ? 'Wave ' + R.wave : Q ? R.win ? 'All seven down' : `${R.rush} of 7 bosses` : R.win ? 'Mission clear' : 'Mission failed'}</h2>${st}<p>${say}</p></div><div class="nums">${num(R.kills, 'kills')}${num(Math.floor(R.time), 'time', 't')}${num(R.xp, 'XP', '+')}${num(R.cr, 'credits', '+')}${num(R.sc, 'scrap', '+')}</div><div class="lv"><strong>Level ${R.lvl0}</strong><div class="bar"><i></i></div></div>${found}<div class="row">${btns}</div></div><div class="fr"><img class="me2" alt="" src="${portrait(this.r, m.cls, item(m.eq.a) || item(m.eq.side), m)}">${won || (R.win || E || Q ? '' : '<p>The boss at the end carries the strongbox.</p>')}</div></div>`, 'toHq');
    this.tally(R); if (R.win) { this.touched = 0; this.diff = 0; if (nx && this.open(nx)) { this.sel = nx.id; this.ch = nx.ch; } }
  },
  // Stars pop in, numbers run up and the level bar fills
  tally(R) {
    const F = $('.fin'), S = this.app.snd, b = $('.lv .bar i', F), t = $('.lv strong', F), top = R.lvl1 >= MAXLVL, rk = man().rk || 0, up = R.ups || R.rk, pc = (x, l) => clamp(l < MAXLVL ? x / xpFor(l) * 100 : rk < RANKS.length ? x / rankXp() * 100 : 100, 1, 100) + '%', at = (ms, f) => setTimeout(() => F.isConnected && f(), ms), end = () => { t.textContent = R.rk ? `New rank: ${RANKS[rk - 1]}` : R.ups ? `Level up! Level ${R.lvl1}` : top && rk ? RANKS[rk - 1] : `Level ${R.lvl1}`; b.style.width = pc(man().xp, R.lvl1); };
    b.style.transition = 'none'; b.style.width = pc(R.xp0, R.lvl0); if (calm()) return end(); void b.offsetWidth; b.style.transition = '';
    for (let i = 0; i < (R.win ? R.stars : 0); i++) at(340 + i * 260, () => S.play('pick', .7, 0, 0, 1 + i * .16));
    const L = $$('.nums b', F), t0 = performance.now(), T = (e, k) => { const v = Math.round(+e.dataset.n * k), f = e.dataset.f; e.textContent = f === 't' ? mss(v) : f + fmt(v); }; let tk = 0; const step = (now) => { if (!F.isConnected) return; const q = (now - t0 - 260) / 850; for (const [i, e] of L.entries()) { const k = clamp(q - i * .12, 0, 1); T(e, 1 - (1 - k) ** 3); } if (q > 0 && q < 1.2 && now - tk > 75) { tk = now; S.play('beep', .07, 0, 0, .8 + q * .5); } if (q < 1.6) requestAnimationFrame(step); else for (const e of L) T(e, 1); }; for (const e of L) T(e, 0); requestAnimationFrame(step);
    if (!up) at(900, end); else { at(900, () => { b.style.width = '100%'; }); at(1750, () => { b.style.transition = 'none'; b.style.width = '0'; void b.offsetWidth; b.style.transition = ''; end(); t.classList.add('ding'); S.play('level', .6); }); }
  },
};
const hexs = (c) => '#' + c.toString(16).padStart(6, '0');
