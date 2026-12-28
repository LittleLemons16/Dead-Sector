// The leaderboard page, under Goals. Only for people who are logged in, and only on the game's own website.
import * as Net from './cloud.js';
import { CLASSES, ZED, RUSH } from './data.js';
import { lb } from './rush.js';
import { save, store as keep } from './items.js';
import { esc, clock } from './util.js';
const $ = (s) => document.querySelector(s);
export const Board = {
  boardHtml() {
    const b = this.bd = this.bd || 'w', one = RUSH.includes(b); if (!Net.me) return `<div class="lbx"><p>Log in to see the best endless waves and the fastest boss kills, and to put yours up.</p><button class="btn red" data-do="account:in">Log in</button></div>`;
    const seg = (L, on) => L.map(([k, n]) => `<button class="${on(k) ? 'on' : ''}" data-do="bdPick:${k}">${n}</button>`).join(''); setTimeout(() => this.bdLoad());
    return `<div class="lb"><div class="seg">${seg([['w', 'Endless'], ['r', 'Boss rush'], [one ? b : RUSH[0], 'One boss']], (k) => k === b)}</div>${one ? `<div class="seg bos">${seg(RUSH.map((k) => [k, ZED[k].n.replace(/^The /, '')]), (k) => k === b)}</div>` : ''}${save.nick ? '' : '<div class="lbx"><p>Pick a name to join. Everyone can see it, so do not use your real one.</p><button class="btn bone" data-do="nick">Pick a name</button></div>'}<div id="bdl"><p class="dim">Loading.</p></div><p class="dim">${{ w: 'Highest wave reached.', r: 'Fighting time for all seven bosses.' }[b] || `Fastest kill of ${ZED[b].n} in a boss rush.`} Only runs played solo count.${save.nick ? ` You are ${esc(save.nick)}. <button class="lnk" data-do="nick">Change name</button> <button class="lnk" data-do="nickOff">Take me off</button>` : ''}</p></div>`;
  },
  bdPick(k) { this.bd = k; this.keepScroll(() => this.hq()); },
  async bdLoad() {
    const k = this.bd, n = this.bdN = (this.bdN || 0) + 1, val = (v) => k === 'w' ? 'Wave ' + v : clock(v), put = (h) => { const e = $('#bdl'); if (e && this.bdN === n) e.innerHTML = h; }; let L; try { await Net.sendScore(); L = await Net.board(k); } catch (e) { return put(`<p>${e.off ? 'The leaderboard is not switched on yet. Your best runs are saved and go up when it is.' : esc(e.message)}</p>`); }
    const row = (r, q, me) => `<li class="${me ? 'mine' : ''}"><i>${r}</i><b>${esc(q.n)}</b><small>${esc((CLASSES[q.c] || { n: '' }).n)} ${q.l}</small><span>${val(q.v)}</span></li>`, B = lb(), mine = k === 'w' ? B.w : k === 'r' ? B.r : B.b[k]; put((L.length ? `<ol>${L.map((q, i) => row(i + 1, q, q.me)).join('')}</ol>` : '<p>Nobody is up here yet. Be the first.</p>') + (mine && !L.some((q) => q.me) ? `<p>Your best: ${val(mine)}.</p>` : ''));
  },
  nick() {
    this.over(`<form class="box sm acc" novalidate><div class="ahead"><h2 class="st">Your name</h2><button type="button" class="lnk" data-do="close">Close</button></div><label for="nk">Name on the leaderboard</label><input id="nk" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(save.nick || '')}"><p id="acm" role="status">3 to 14 letters or numbers. Everyone can see it, so do not use your real name.</p><button type="submit" class="btn red">Save</button></form>`, 'close');
    $('.acc').onsubmit = (e) => { e.preventDefault(); const v = $('#nk').value.trim().replace(/ +/g, ' '); if (!Net.NAME.test(v)) return this.accSay('Use 3 to 14 plain letters, numbers, spaces, - or _.', 1); save.nick = v; keep(); document.activeElement.blur(); this.close(); this.hq(); };
  },
  async nickOff() { try { await Net.dropScore(); save.nick = ''; keep(); this.toast('You are off the leaderboard'); } catch (e) { this.toast(e.off ? 'The leaderboard is not switched on yet' : e.message); } this.keepScroll(() => this.hq()); },
};
