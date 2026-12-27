// Contracts (three small jobs at a time) and the weekly event.
import { ZED, GCLS, GUNS, TYPES } from './data.js';
import { save, man } from './items.js';
import { pick, clamp } from './util.js';

const top = () => man().lvl, r5 = (v) => Math.max(1, Math.round(v / 5) * 5);
// Each kind of job: [chance, make it, its text]. d is how much work it is and sets the pay.
const JOBS = {
  win: [0, () => ({ n: 3, d: 1.2 }), (j) => `Clear ${j.n} missions`],
  kill: [3, () => { const k = pick(Object.keys(ZED).filter((q) => !ZED[q].boss && !ZED[q].elite && (ZED[q].min || 1) <= top())), n = r5({ shambler: 220, runner: 130, crawler: 110 }[k] || 25); return { k, n, d: 1 }; }, (j) => `Kill ${j.n} ${ZED[j.k].n}s`],
  cls: [3, () => { const own = [...new Set(save.bag.filter((i) => i.t === 'gun').map((i) => GUNS[i.g].cls))]; return { k: pick(own.length ? own : GCLS), n: 150, d: 1.1 }; }, (j) => `Get ${j.n} kills with a ${{ SMG: 'submachine gun', Special: 'special weapon', Rifle: 'rifle', Sniper: 'sniper rifle' }[j.k] || j.k.toLowerCase()}`],
  crit: [1.5, () => ({ n: 100, d: 1 }), (j) => `Get ${j.n} critical kills`],
  boom: [1.5, () => ({ n: 80, d: 1 }), (j) => `Get ${j.n} kills with explosions`],
  type: [2, () => ({ k: pick(['hold', 'nests', 'escort', 'escape', 'rescue'].filter((t) => TYPES[t] && (t !== 'rescue' || (save.done.m12 || [])[0]))), n: 2, d: 1.3 }), (j) => `Clear ${j.n} missions: ${TYPES[j.k].n.toLowerCase()}`],
  clean: [2, () => ({ n: 2, d: 1.4 }), (j) => `Clear ${j.n} missions without going down`],
  side: [1, () => ({ n: 1, d: 1.7 }), () => 'Clear a mission firing only your sidearm'],
  sup: [1.5, () => ({ n: 3, d: 1.2 }), (j) => `Open ${j.n} supply drops`],
  boss: [1.5, () => ({ n: 2, d: 1.5 }), (j) => `Kill ${j.n} bosses`],
  big: [1.5, () => ({ n: 10, d: 1.2 }), (j) => `Kill ${j.n} Brutes or bigger`],
};
export const conText = (j) => JOBS[j.t][2](j);
function make(ban, day) {
  const K = Object.keys(JOBS).filter((k) => !ban.includes(k)); let v = Math.random() * K.reduce((a, k) => a + JOBS[k][0], 0), t = K[0]; for (const k of K) if ((v -= JOBS[k][0]) <= 0) { t = k; break; }
  const j = { t, h: 0, ...JOBS[t][1]() }, l = top(); if (day) { if (j.n > 9) j.n = r5(j.n * .6); return j; } j.pay = { cr: Math.round((400 + l * 85) * j.d / 10) * 10, sc: Math.round((30 + l * 6) * j.d) }; return j;
}
export function contracts() { const L = save.con = (Array.isArray(save.con) ? save.con : []).filter((j) => j && JOBS[j.t] && j.pay && (j.t !== 'kill' || ZED[j.k])); for (const { pay } of L) for (const [k, v] of [['field', 350], ['military', 1400]]) if (pay[k]) { pay.cr += v; delete pay[k]; } while (L.length < 3) L.push(make(L.map((j) => j.t))); return L; }
export const conReady = () => contracts().filter((j) => j.h >= j.n).length;
export function conSwap(i) { const L = contracts(); if (L[i].h < L[i].n) L[i] = make(L.map((j) => j.t)); }
export function conClaim(i) { const L = contracts(), j = L[i]; if (!j || j.h < j.n) return null; save.cr += j.pay.cr; save.sc += j.pay.sc; save.st.con = (save.st.con || 0) + 1; L[i] = make(L.map((q) => q.t)); return j.pay; }

// Three jobs for today. Doing all of them pays a strongbox, and every seventh day done pays a much better one. A missed day costs nothing
export const DAYBOX = (n) => n % 7 ? 'titanium' : 'neodymium', dayDone = (d) => d.L.every((j) => j.h >= j.n), dayPay = () => { const l = top(); return { cr: 500 + l * 90, sc: 40 + l * 7, box: DAYBOX((save.dn || 0) + 1) }; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function dayClaim(d = save.day) { if (!d || d.got || !dayDone(d)) return null; const y = dayPay(); d.got = 1; save.dn = (save.dn || 0) + 1; save.cr += y.cr; save.sc += y.sc; save.crates[y.box] = (save.crates[y.box] || 0) + 1; return y; }
export function dayJobs() {
  const t = today(); let d = save.day; if (d && d.d === t && Array.isArray(d.L) && d.L.length === 3 && d.L.every((j) => j && JOBS[j.t] && (j.t !== 'kill' || ZED[j.k]))) return d;
  if (d && d.d !== t && Array.isArray(d.L) && d.L.length) dayClaim(d); /* finished yesterday, never collected */ const L = [{ t: 'win', h: 0, ...JOBS.win[1]() }], no = ['win', 'side', 'boss', 'type']; while (L.length < 3) L.push(make([...no, ...L.map((j) => j.t)], 1)); return save.day = { d: t, L, got: 0 };
}
export const dayReady = () => { const d = dayJobs(); return !d.got && dayDone(d) ? 1 : 0; };

export const Contracts = {
  conAdd(t, k, n = 1) { if (this.cfg.attract) return; const D = save.day && save.day.L || []; for (const j of [...save.con || [], ...D]) if (j.t === t && (j.k === undefined || j.k === k) && j.h < j.n) { j.h = Math.min(j.n, j.h + n); if (j.h >= j.n) { this.say((D.includes(j) ? D.every((q) => q.h >= q.n) ? 'All daily jobs done: ' : 'Daily job done: ' : 'Contract done: ') + conText(j), 'good'); this.sfx('good', this.p, .6); } } },
  conKill(z, o) {
    const D = ZED[z.k]; this.conAdd('kill', z.k); if (D.boss || z.end) this.conAdd('boss'); if (D.boss || D.elite) this.conAdd('big'); if (!o.a || !o.a.human) return;
    if (o.kind === 'blast') this.conAdd('boom'); if (o.crit) this.conAdd('crit'); if (o.g && o.g.g && !o.tur) this.conAdd('cls', o.g.g.cls);
  },
  conEnd() { const c = this.cfg; if (c.type === 'endless') return; this.conAdd('win'); this.conAdd('type', c.type); if (!this.stats.downs) this.conAdd('clean'); if (this.stats.main === undefined && c.week !== 'arms') this.conAdd('side'); },
};

// ---- the weekly event: one special mission with its own rule, new every Monday
export const WEEK = {
  heavy: { n: 'Big Game', d: 'Brutes never stop coming. Bring something heavy.', type: 'hold' },
  arms: { n: 'Small Arms', d: 'Sidearm only. It hits four times as hard and grenades come back.', type: 'nests' },
  tide: { n: 'Low Crawl', d: 'Nothing but crawlers, and far too many of them.', type: 'escort' },
  dark: { n: 'Dead Lights', d: 'No power anywhere, and Stalkers in the dark.', type: 'escape', tw: ['blackout'] },
  glass: { n: 'Eggshell', d: 'Everyone hits twice as hard, them included, and they are fast.', type: 'nests', tw: ['glass', 'frenzy'] },
  boom: { n: 'Chain Letter', d: 'Everything that dies explodes. Keep your distance.', type: 'hold', tw: ['volatile', 'swarm'] },
  marks: { n: 'Marked Men', d: 'Marked infected everywhere. They pay four times as much.', type: 'escape' },
};
export const weekNo = (t = Date.now()) => Math.floor((t / 864e5 + 3) / 7), weekLeft = (t = Date.now()) => 7 - Math.floor((t / 864e5 + 3) % 7);
export const weekRule = (w = weekNo()) => Object.keys(WEEK)[w % 7];
export const weekLvl = (l, max) => clamp(l + 1, 3, max);
