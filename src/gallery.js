// Puts the pictures into the menus: each one is made when it is first seen, one at a time, and the Pictures page shows them all.
import { placeName } from './places.js';
import * as Art from './art.js';
import { CLASSES, TREES, NADES, TURRETS, AMMO, MISSIONS, CHAPTERS, TYPES } from './data.js';
import { pic, peek } from './icons.js';
import { esc } from './util.js';
const maps = new Map(), guns = new Map(), queue = []; let busy = 0, eye = null;
const show = (e, u) => { if (u) { e.src = u; e.classList.add('rdy'); } else e.classList.add('nop'); };
const DOT = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

export const Gallery = {
  // k: a scene's name. The picture is there at once if it was made before
  im(k, alt = '') { const u = Art.has(k); return `<img class="ph${u ? ' rdy' : ''}" alt="${alt}" ${u ? `src="${u}"` : `src="${DOT}" data-art="${k}"`}>`; },
  sky(c, cl = '') { const k = Art.mapKey(c), u = Art.has(k); maps.set(k, c); return `<img class="ph ${cl}${u ? ' rdy' : ''}" alt="" ${u ? `src="${u}"` : `src="${DOT}" data-art="${k}"`}>`; },
  gim(it) { const u = peek(it); if (u) return `<img alt="" src="${u}">`; const k = 'G' + it.g + it.r + (it.v || ''); guns.set(k, it); return `<img alt="" src="${DOT}" data-art="${k}">`; },
  // called after a page is drawn
  arts() {
    if (!eye) eye = new IntersectionObserver((L) => { for (const x of L) if (x.isIntersecting) { eye.unobserve(x.target); queue.push(x.target); } this.nextArt(); }, { rootMargin: '80px' });
    for (const e of document.querySelectorAll('[data-art]:not([data-eye])')) { e.dataset.eye = 1; eye.observe(e); }
  },
  async nextArt() {
    if (busy) return; busy = 1; while (queue.length) { const e = queue.shift(); if (!e.isConnected) continue; const k = e.dataset.art; let u = ''; try { u = maps.has(k) ? await Art.aerial(this.r, maps.get(k)) : guns.has(k) ? pic(this.r, guns.get(k)) : await Art.scene(this.r, k); } catch (x) { u = ''; } show(e, u); await new Promise((q) => setTimeout(q, 12)); } busy = 0;
  },
  // a mission's level from the air, as big as it goes
  lookMap() { const P = this.pl; this.bigPic(this.sky(P), P.n, `${placeName(P)}. ${TYPES[P.type].n}.`, Art.mapKey(P)); },
  bigPic(img, n, t, map, nav = '') {
    this.over(`<div class="big${map ? ' mp' : ''}"><div class="bp">${img}${map ? '<i class="mk me0"></i><i class="mk"></i>' : ''}</div><div class="bt"><h2 class="st">${esc(n)}</h2><p>${t}</p>${map ? '<p class="key"><i style="background:#6fc3ff"></i>Start<i style="background:#fff"></i>Pickup</p>' : ''}<div class="row">${nav}<button class="btn bone" data-do="close">Done</button></div></div></div>`, 'close');
    if (map) { const put = () => { const S = Art.spots(map), M = document.querySelectorAll('.big .mk'); if (S && M.length) S.forEach(([x, y], i) => { M[i].style.left = x * 100 + '%'; M[i].style.top = y * 100 + '%'; M[i].classList.add('rdy'); }); return !!S; }; if (!put()) { const e = document.querySelector('.big .ph'); e.addEventListener('load', put); } }
  },
  // everything there is a picture of: [title, [[name, text, scene or mission], ...]]
  shelf() {
    return this.shf = this.shf || [['Maps', MISSIONS.map((M) => [M.n, `${placeName(M)}. ${TYPES[M.type].n}.`, this.plan(M.id, 0)])], ['Abilities', Object.values(CLASSES).flatMap((c) => c.ab.map((a) => [a.n, `${c.n}. ${a.d}`, a.id]))], ['Grenades', Object.entries(NADES).map(([k, q]) => [q.n, q.d, k])], ['Turrets', Object.entries(TURRETS).map(([k, q]) => [q.n, q.d, k])], ['Ammo', Object.entries(AMMO).map(([k, q]) => [q.n, q.d, k])],
      ...Object.entries(TREES).map(([c, T]) => [CLASSES[c].n + ' skills', T.flatMap(([n, L]) => L.map((x) => [x[1], `${n}. ${x[2]}.`, Art.skillArt(c, x[0])]))])];
  },
  picsHtml() { return this.shelf().map(([t, L], s) => `<h3>${t}</h3><div class="pgr">${L.map(([n, , k], i) => `<button class="pg" data-do="seePic:${s}:${i}">${typeof k === 'string' ? this.im(k) : this.sky(k)}<span>${esc(n)}</span></button>`).join('')}</div>`).join(''); },
  seePic(s, i) {
    s = +s; i = +i; const L = this.shelf()[s][1], [n, t, k] = L[i], map = typeof k !== 'string', to = (d) => `data-do="seePic:${s}:${(i + d + L.length) % L.length}"`;
    this.bigPic(map ? this.sky(k) : this.im(k, n), n, t, map ? Art.mapKey(k) : null, `<button class="btn" ${to(-1)}>Back</button><button class="btn" ${to(1)}>Next</button>`);
  },
};
