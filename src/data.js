// All game content and numbers live here. More guns, ammo and armour sets are in arsenal.js.
import { MORE } from './arsenal.js'; import { TUNE } from './tune.js';
export { VAR, AMMO, SETS, PREMIUM, PREMLVL } from './arsenal.js';
export const VERSION = '1.0';
export const MAXLVL = 100;
export const G = (l) => Math.pow(1.10, l - 1);      // guns and infected health
export const HG = (l) => Math.pow(1.075, l - 1);    // player health and infected damage
// Good gear and skills stack up faster than levels do, so the infected gain extra health from level 7 on and extra bite from level 11 on
const late = (l) => Math.min(35, Math.max(0, l - 10)); export const HARDY = (l) => 1 + .55 * Math.min(1, Math.max(0, (l - 2) / 8)), FIERCE = (l) => 1 + .55 * Math.min(1, Math.max(0, (l - 2) / 9)); // ordinary infected only: extra health and extra bite, all of it from level 11 on
export const TOUGH = (l) => 1 + Math.min(40, Math.max(0, l - 6)) * .052 + Math.max(0, l - 46) * .01, BITE = (l) => 1 + late(l) * .036;
// A won match is worth about MATCH(l) experience. Early levels take
// about one match, level 10 about two and a half, level 20 four and a half, level 35 seven and a half, and it keeps growing
// The infected answer to how strong you are. m: your [gun damage, toughness] next to a plain soldier of your level. Only what is above
// ordinary gear counts, and only part of it, so better gear always helps. Returns [their health, their damage]
export const FAIR = [(l) => 1 + .075 * (l - 1), (l) => .85 + .0145 * l], CASH = .7; // CASH: share of what an infected is worth that is paid out
export const THREAT = (m, l) => { const [o, a] = m.map((v, i) => Math.min(4, Math.max(1, v / FAIR[i](l)))), k = 1 + Math.min(.1, l * .005); return [o ** .4 * k, a ** .45 * o ** .1 * k]; };
// Rare strongboxes: chance from an ordinary kill, and chance that one lies somewhere on the map
export const BOXKILL = .0004, BOXMAP = .08;
const MATCH = (l) => 420 + 630 * l; // Past the top level XP goes into ranks: the same soldier, a little stronger, and a strongbox for every one
export const RANKS = ['Corporal', 'Sergeant', 'Staff Sergeant', 'Master Sergeant', 'First Sergeant', 'Sergeant Major', 'Warrant Officer', 'Chief Warrant', 'Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier', 'Major General', 'Lieutenant General', 'General', 'Marshal', 'Last Marshal'], RANKB = (r) => r > 19 ? 'nantonium' : r > 15 ? 'thulium' : r > 10 ? 'promethium' : r > 5 ? 'neodymium' : 'iridium', RANKUP = .5;
export const rankXp = () => MATCH(MAXLVL) * 24;
export const xpFor = (l) => Math.round(MATCH(l) * (.5 + .2 * l) / 10) * 10, winXp = (l) => 120 + 180 * l;

// m: damage and health. With the bonuses and effects each one comes with, every step up is worth about a quarter more
// w: how often it drops on Normal, out of 100
// lv: the soldier level a rarity starts at
export const REDLVL = 35; // Relic gear and Redline guns start here, on every difficulty
export const RAR = [
  { n: 'Standard', c: '#cfcabb', m: 1, st: 0, lv: 1, w: 55 }, { n: 'Tuned', c: '#5fae57', m: 1.15, st: 1, lv: 1, w: 27 }, { n: 'Rare', c: '#4a8fd6', m: 1.21, st: 2, lv: 1, w: 12.5 },
  { n: 'Epic', c: '#a45fe0', m: 1.38, st: 3, lv: 10, w: 4.3 }, { n: 'Legendary', c: '#f0962e', m: 1.54, st: 3, lv: 20, w: 1 }, { n: 'Relic', c: '#e2352a', m: 1.7, st: 4, lv: REDLVL, w: .2 },
];
// dmg per bullet at level 1, rof shots per second
export const GUNS = {
  stub: { n: 'P9 Stub', cls: 'Pistol', lvl: 1, dmg: 15, rof: 4.4, mag: 15, rel: 1.15, spr: .035, rng: 460, noise: 330, snd: 'pistol', side: 1 },
  kestrel: { n: 'Kestrel .44', cls: 'Pistol', lvl: 5, dmg: 58, rof: 1.75, mag: 6, rel: 1.8, spr: .02, rng: 560, pierce: 1, noise: 470, snd: 'magnum', side: 1, kb: 60, rec: 5 },
  wasp: { n: 'Wasp SMG', cls: 'SMG', lvl: 1, dmg: 10, rof: 13, mag: 34, rel: 1.4, spr: .085, rng: 400, noise: 360, snd: 'smg' },
  rattler: { n: 'Rattler Drum', cls: 'SMG', lvl: 6, dmg: 14.5, rof: 11.5, mag: 64, rel: 2.2, spr: .1, rng: 410, noise: 390, snd: 'smg' },
  vanguard: { n: 'Vanguard AR', cls: 'Rifle', lvl: 1, dmg: 18, rof: 8.6, mag: 30, rel: 1.75, spr: .045, rng: 560, noise: 470, snd: 'rifle' },
  marrow: { n: 'Marrow Burst', cls: 'Rifle', lvl: 8, dmg: 23, rof: 2.7, burst: 3, mag: 36, rel: 1.85, spr: .028, rng: 600, noise: 470, snd: 'rifle' },
  halberd: { n: 'Halberd BR', cls: 'Rifle', lvl: 13, dmg: 48, rof: 4.5, mag: 20, rel: 2, spr: .025, rng: 680, pierce: 1, noise: 520, snd: 'heavy', rec: 3 },
  breacher: { n: 'Breacher 12', cls: 'Shotgun', lvl: 2, dmg: 13, pel: 9, rof: 1.3, mag: 7, rel: 2.1, spr: .17, rng: 300, noise: 540, snd: 'shotgun', kb: 120, rec: 6, shell: 1 },
  twinjack: { n: 'Twinjack', cls: 'Shotgun', lvl: 7, dmg: 14.5, pel: 13, rof: 2.4, mag: 2, rel: 1.25, spr: .24, rng: 250, noise: 580, snd: 'shotgun', kb: 170, rec: 9, shell: 1 },
  stormgate: { n: 'Stormgate', cls: 'Shotgun', lvl: 16, dmg: 11, pel: 7, rof: 3.5, mag: 22, rel: 2.7, spr: .19, rng: 290, noise: 560, snd: 'shotgun', kb: 60, rec: 4, shell: 1 },
  longlight: { n: 'Longlight', cls: 'Sniper', lvl: 9, dmg: 165, rof: 1.3, mag: 8, rel: 2.3, spr: .004, rng: 950, pierce: 5, noise: 700, snd: 'sniper', kb: 90, rec: 9, crit: .15 },
  ironrail: { n: 'Ironrail', cls: 'Sniper', lvl: 22, dmg: 330, rof: 1.2, mag: 5, rel: 2.8, spr: 0, rng: 1000, pierce: 99, noise: 560, snd: 'rail', kb: 120, rec: 10, kind: 'rail' },
  mule: { n: 'Mule MG', cls: 'Machine gun', lvl: 4, dmg: 16, rof: 10, mag: 110, rel: 3.5, spr: .065, rng: 600, noise: 560, snd: 'lmg', slow: .10, pierce: 1 },
  gravedigger: { n: 'Gravedigger', cls: 'Machine gun', lvl: 18, dmg: 12, rof: 21, mag: 260, rel: 4.4, spr: .09, rng: 560, noise: 620, snd: 'mini', slow: .22, spin: .7, pierce: 1 },
  cinder: { n: 'Cinder', cls: 'Special', lvl: 10, dmg: 10, rof: 17, mag: 130, rel: 2.8, spr: .14, rng: 235, noise: 300, snd: 'flame', kind: 'flame', pierce: 99 },
  arc: { n: 'Arc Lance', cls: 'Special', lvl: 14, dmg: 20, rof: 8, mag: 70, rel: 2.4, spr: .1, rng: 330, noise: 280, snd: 'arc', kind: 'arc' },
  thumper: { n: 'Thumper', cls: 'Special', lvl: 12, dmg: 120, rof: 1.35, mag: 6, rel: 2.9, spr: .03, rng: 520, noise: 640, snd: 'thump', kind: 'nade', blast: 88, rec: 6 },
  sunspike: { n: 'Sunspike', cls: 'Special', lvl: 20, dmg: 62, rof: 3.7, mag: 26, rel: 2.5, spr: .02, rng: 640, noise: 380, snd: 'plasma', kind: 'plasma', blast: 46 },
};
Object.assign(GUNS, MORE); GUNS.thumper.cls = 'Launcher';
// Every gun turns up at a level that fits how good it really is, and hits as hard as that level allows. tn: see tune.js
for (const k in TUNE) { const [l, m, a, b] = TUNE[k]; GUNS[k].lvl = l; GUNS[k].dmg = +(GUNS[k].dmg * m).toPrecision(3); GUNS[k].tn = [a / 1.2, b]; }
// Special guns are the strange, strong ones: none before level 36, and rare even then
export const SPECW = .2, special = (k) => GUNS[k].cls === 'Special';
 for (const [k, t] of [['thumper', 'Lobs grenades.'], ['ironrail', 'A rail bolt that passes through everything.'], ['cinder', 'A stream of burning fuel.'], ['arc', 'Lightning that jumps between bodies.'], ['sunspike', 'Plasma shots that burst.']]) GUNS[k].t = t;
// How hard a kind of gun lands: thrown bodies, staggers, screen kick and sound
export const FEEL = { Pistol: .5, SMG: .3, Rifle: .5, Shotgun: 1, Sniper: 1.25, 'Machine gun': .45, Launcher: 1.1, Special: .4 };
export const GCLS = ['Pistol', 'SMG', 'Rifle', 'Shotgun', 'Sniper', 'Machine gun', 'Launcher', 'Special'];
// Special effects that Rare and better guns roll. v = strength at normal roll.
export const FX = {
  chain: { n: 'Arcwire', d: 'Hits have a {v}% chance to arc lightning to 3 nearby infected', v: 18, c: '#8fe6ff' },
  boom: { n: 'Corpse Charge', d: 'Kills have a {v}% chance to explode the body', v: 38, c: '#ffb02e' },
  burn: { n: 'Hellfeed', d: 'Hits set infected on fire for {v}% of the damage', v: 55, c: '#ff7a2e' },
  frost: { n: 'Cold Bore', d: 'Hits chill. After enough hits the target freezes ({v}% per hit)', v: 14, c: '#9fd8ff' },
  leech: { n: 'Bloodline', d: 'Kills heal {v}% of your health', v: 1.6, c: '#ff5a5a' },
  rico: { n: 'Skipper', d: 'Bullets have a {v}% chance to bounce to another target', v: 42, c: '#ffe08a' },
  twin: { n: 'Double Tap', d: '{v}% chance to fire an extra round for free', v: 26, c: '#ffd27a' },
  exec: { n: 'Last Rites', d: '+{v}% damage to infected below a third of their health', v: 60, c: '#d64a4a' },
  venom: { n: 'Rot', d: 'Hits poison for {v}% damage over 4 seconds, and it spreads on death', v: 60, c: '#a4d84a' },
  frenzy: { n: 'Warm Barrel', d: 'Each kill adds {v}% fire rate for 4 seconds, up to 8 times', v: 5, c: '#ff9a4a' },
  lucky: { n: 'Free Round', d: '{v}% chance that a shot uses no ammo', v: 28, c: '#cfe08a' },
  ram: { n: 'Battering', d: 'Heavy knockback, and a {v}% chance to stun', v: 16, c: '#c9c4b0' },
  quiet: { n: 'Hushed', d: 'Makes far less noise. +{v}% damage to infected that have not noticed you', v: 90, c: '#8fa3b0' },
  echo: { n: 'Echo', d: 'Every 7th shot hits for +{v}% damage and pierces', v: 220, c: '#c79aff' },
  bounty: { n: 'Scavenger', d: 'Kills drop {v}% more credits and scrap', v: 45, c: '#e8d27a' },
  shred: { n: 'Cracker', d: 'Infected you hit take {v}% more damage for 3 seconds', v: 16, c: '#d8a878' },
  giant: { n: 'Big Game', d: '+{v}% damage to Brutes and bosses', v: 45, c: '#e07a5a' },
  first: { n: 'First Strike', d: '+{v}% damage to unhurt infected', v: 65, c: '#b0e0c0' },
  steady: { n: 'Planted', d: '+{v}% damage while you stand still', v: 28, c: '#9ab07a' },
  burst: { n: 'Popper', d: 'Hits have a {v}% chance to burst in a small blast', v: 14, c: '#ffb870' },
  pull: { n: 'Drag Line', d: 'Hits have a {v}% chance to pull nearby infected together', v: 22, c: '#a8b8ff' },
};
// Gun upgrades. Everything found has four slots and a grade, 1 to 10. Each slot takes one upgrade, and the grade is how far it can be levelled.
// v: the bonus at a level. k: how dear it is, 4 for the strongest. ok: which guns can take it
export const AUG = {
  dmg: { n: 'Hard Hitter', d: '+{v}% damage', v: (l) => 6 * l, k: 4 },
  rof: { n: 'Fast Cycle', d: '+{v}% fire rate', v: (l) => 5 * l, k: 3 },
  pierce: { n: 'Drill Tips', d: 'Shots go through {v} more bodies', v: (l) => Math.round(1.5 * l) / 10, k: 3, ok: (g) => !g.blast && g.kind !== 'arc' && (g.pierce || 0) < 20 },
  blast: { n: 'Wide Blast', d: '+{v}% blast size', v: (l) => 4 * l, k: 3, ok: (g) => !!g.blast },
  crit: { n: 'Marksman', d: '+{v}% critical chance', v: (l) => 2 + 1.5 * l, k: 2 },
  mag: { n: 'Deep Magazine', d: '+{v}% magazine', v: (l) => 10 * l, k: 2, ok: (g) => g.mag >= 5 },
  rel: { n: 'Quick Hands', d: '{v}% faster reload', v: (l) => 4 + 4 * l, k: 2 },
  dot: { n: 'Slow Burn', d: '+{v}% burn and poison damage', v: (l) => 10 * l, k: 2, ok: (g, it) => g.kind === 'flame' || ['burn', 'venom'].some((k) => (g.in || {})[k] || it.fx.some((f) => f[0] === k)) },
  heal: { n: 'Blood Price', d: 'Each kill heals {v}% of your health', v: (l) => .06 * l, k: 2 },
  light: { n: 'Light Frame', d: 'Slows you down {v}% less', v: (l) => l < 6 ? 10 * l : 25 + 5 * l, k: 2, ok: (g) => g.slow > 0 },
  ap: { n: 'Breaker Rounds', d: '+{v}% damage to Brutes, shields and bosses', v: (l) => 5 * l, k: 1 },
};
// Armour upgrades. on: the pieces that can take it; without it, all can. hp and arm make the piece itself better, the rest helps the soldier
export const AUGA = {
  hp: { n: 'Thick Padding', d: '+{v}% health from this piece', v: (l) => 8 * l, k: 1.2 },
  arm: { n: 'Hard Plates', d: '+{v}% armour from this piece', v: (l) => 8 * l, k: 1.2 },
  regen: { n: 'Slow Mend', d: 'Heals {v}% of your health a second', v: (l) => 2 * l / 100, k: 1 },
  dmg: { n: 'Steady Hands', d: '+{v}% gun damage', v: (l) => .6 * l, k: 1, on: ['helmet', 'vest', 'gloves'] },
  crit: { n: 'Keen Eye', d: '+{v}% critical chance', v: (l) => .4 * l, k: 1, on: ['helmet', 'gloves'] },
  spd: { n: 'Light Step', d: '+{v}% move speed', v: (l) => .5 * l, k: 1, on: ['pants', 'boots'] },
  rel: { n: 'Quick Pouch', d: '+{v}% reload speed', v: (l) => l, k: .6, on: ['vest', 'gloves'] },
  cd: { n: 'Fast Charge', d: '+{v}% ability recharge', v: (l) => .8 * l, k: .6, on: ['helmet', 'vest', 'boots'] },
  nade: { n: 'Bomb Belt', d: '+{v}% grenade damage', v: (l) => 2 * l, k: .6, on: ['vest', 'pants', 'boots'] },
  tur: { n: 'Turret Link', d: '+{v}% turret damage', v: (l) => 2 * l, k: .6, on: ['helmet', 'pants'] },
  luck: { n: 'Scavenger', d: '+{v}% better strongbox chance', v: (l) => 1.2 * l, k: .6, on: ['gloves', 'pants', 'boots'] },
};
// What a found item of each rarity comes with. n: chances of 0, 1, 2 or 3 tries at having something fitted already. g: lowest and highest grade
export const AUGR = [{ n: [15, 60, 25, 0], g: [1, 4] }, { n: [0, 60, 40, 0], g: [2, 5] }, { n: [0, 30, 55, 15], g: [3, 7] }, { n: [0, 0, 60, 40], g: [5, 9] }, { n: [0, 0, 30, 70], g: [7, 10] }, { n: [0, 0, 0, 100], g: [9, 10] }];
export const SLOTN = 4, SLOTC = 5, MAXSL = 5, MAXGR = 12, MAXCO = 10, CORELVL = 20, CORE = { sc: 2500, cr: 60000 }; // slots everything has, cores for the last one, most slots, grade and core boosts; making a core
// Rewards for credits spent on upgrades, one soldier at a time. [spent in all, what it gives]
export const AUGPAY = [[1000, { sc: 60 }], [3500, { am: 2 }], [9000, { sp: 1 }], [20000, { core: 1 }], [40000, { am: 3, sc: 250 }], [75000, { core: 1 }], [130000, { sp: 1 }], [210000, { core: 2 }], [330000, { am: 5, sc: 1200 }], [500000, { core: 2, sp: 1 }], [750000, { core: 3 }], [1100000, { core: 3, sp: 2 }]], AUGMORE = 400000; // after the last one: a core for every so many more
export const AFX = { // armour effects (Epic and better)
  thorns: { n: 'Barbed Plate', d: 'Infected that hit you take {v}% of your gun damage', v: 220 }, wind: { n: 'Second Wind', d: 'Once per mission, get back up by yourself with {v}% health', v: 45 }, shock: { n: 'Dead Man Coil', d: 'Being hit has a {v}% chance to shock everything near you', v: 22 }, haste: { n: 'Hot Boots', d: 'Kills give +{v}% speed for 2 seconds', v: 14 },
  medic: { n: 'Field Kit', d: 'Med packs heal {v}% more and drop more often', v: 60 }, cool: { n: 'Quick Cycle', d: 'Kills take {v} seconds off your abilities', v: .18 }, crew: { n: 'Command Link', d: 'Squadmates deal {v}% more damage. Solo, you deal a quarter of that instead', v: 30 }, iron: { n: 'Bone Deep', d: 'Below 35% health you take {v}% less damage', v: 32 },
  dodge: { n: 'Loose Weave', d: '{v}% chance to take no damage from a hit', v: 9 }, ablat: { n: 'Ablative Layer', d: 'After 8 seconds without a hit, the next one does {v}% less', v: 70 }, magnet: { n: 'Scrap Magnet', d: 'Pick things up from {v}% further away', v: 90 }, pouch: { n: 'Bandolier', d: '{v}% more rounds in every load of ammo', v: 40 },
  grit: { n: 'Grit', d: '+{v}% damage for 4 seconds after you are hit', v: 22 }, sealed: { n: 'Sealed Suit', d: 'Acid, gas and fire do {v}% less to you', v: 45 }, life: { n: 'Lifeline', d: 'All healing on you is {v}% stronger', v: 28 }, loader: { n: 'Auto Loader', d: 'Guns you are not holding reload {v}% of a magazine per second', v: 9 },
};
export const ARMOR = { // each set makes one of every piece
  helmet: { n: 'Helmet', hp: .10, arm: 3 }, vest: { n: 'Vest', hp: .18, arm: 5 }, gloves: { n: 'Gloves', hp: .05, arm: 2 }, pants: { n: 'Pants', hp: .08, arm: 2 }, boots: { n: 'Boots', hp: .05, arm: 2 } };
export const GSTAT = { dmg: ['Damage', 6, 14, '%'], rof: ['Fire rate', 5, 12, '%'], rel: ['Reload speed', 8, 20, '%'], mag: ['Magazine', 10, 30, '%'], crit: ['Critical chance', 3, 8, '%'], critd: ['Critical damage', 12, 34, '%'], rng: ['Range', 8, 20, '%'], pierce: ['Pierce', 1, 1, ''], acc: ['Accuracy', 12, 30, '%'] };
export const ASTAT = { hp: ['Health', 4, 10, '%'], arm: ['Armour', 2, 5, ''], spd: ['Move speed', 2, 5, '%'], regen: ['Regeneration', .1, .3, '%/s'], cd: ['Ability recharge', 4, 9, '%'], nade: ['Grenade damage', 8, 20, '%'], tur: ['Turret damage', 8, 20, '%'], luck: ['Better strongbox chance', 5, 14, '%'], rel: ['Reload speed', 4, 10, '%'], crit: ['Critical chance', 2, 4, '%'], dmg: ['Damage', 3, 7, '%'] };

// ---------------------------------------------------------------- classes
export const CLASSES = {
  assault: { n: 'Assault', who: 'Juno Vale', line: 'Fast, loud, first through the door.', hp: 1.14, spd: 1.06, start: 'vanguard',
    ab: [{ id: 'overdrive', n: 'Overdrive', cd: 26, d: 'For 7 seconds you fire 75% faster, move faster and never reload. Rounds come straight from your spare ammo.' }, { id: 'airstrike', n: 'Fire Mission', sk: 'ab2', cd: 48, d: 'Calls a line of shells down in front of you.' }, { id: 'hotzone', n: 'Hot Zone', cd: 34, sk: 'ab3', d: 'A ring of fire bursts out around you and burns for 7 seconds.' }, { id: 'slow', n: 'Dead Time', cd: 44, sk: 'ab4', d: 'Slows every infected to a crawl for 5 seconds.' }] },
  medic: { n: 'Medic', who: 'Pax Oduya', line: 'Keeps everyone standing.', hp: 1.02, spd: 1.02, start: 'wasp',
    ab: [{ id: 'field', n: 'Nano Field', cd: 28, d: 'Drops a healing field for 9 seconds. Infected inside it are slowed.' }, { id: 'purge', n: 'Purge Wave', sk: 'ab2', cd: 40, d: 'A shockwave that throws the horde back, poisons it and heals the squad.' }, { id: 'shot', n: 'Adrenaline Shot', cd: 34, sk: 'ab3', d: 'Heals you by half, then 7 seconds of +35% damage and faster feet.' }, { id: 'plague', n: 'Plague Cloud', cd: 38, sk: 'ab4', d: 'Launches a huge toxic cloud that lasts 8 seconds.' }] },
  heavy: { n: 'Heavy', who: 'Boone Karras', line: 'Slow to arrive. Slower to leave.', hp: 1.45, spd: .92, start: 'mule',
    ab: [{ id: 'bulwark', n: 'Bulwark', cd: 32, d: 'Plants a shield dome for 9 seconds. Nothing gets in, and shots go out.' }, { id: 'barrage', n: 'Barrage', sk: 'ab2', cd: 42, d: 'Fires 12 homing rockets at the biggest threats.' }, { id: 'stampede', n: 'Stampede', cd: 30, sk: 'ab3', d: 'Charge for 3 seconds. Nothing hurts you and everything in the way goes flying.' }, { id: 'mines', n: 'Minefield', cd: 36, sk: 'ab4', d: 'Scatters 9 mines around you.' }] },
};
// [id, name, what one rank does, max rank, stats per rank, points needed in the branch]
export const TREES = {
  assault: [
    ['Gunfighter', [['a1', 'Steady Hands', '+4% damage', 5, { dmg: 4 }, 0], ['a2', 'Quick Hands', '+6% reload speed', 5, { rel: 6 }, 2], ['a3', 'Rapid Drill', '+3% fire rate', 5, { rof: 3 }, 4], ['a4', 'Hollow Points', '+2% critical chance', 5, { crit: 2 }, 7], ['a6', 'Deadeye', '+10% critical damage', 5, { critd: 10 }, 9], ['a5', 'Adrenal Loop', 'Kills extend Overdrive by 0.4 seconds, up to 4 seconds each time', 1, { loop: 1 }, 12], ['a7', 'Killing Spree', 'Each kill adds 1.5% damage for 5 seconds, up to 30%', 1, { streak: 1 }, 18]]],
    ['Demolition', [['b1', 'Big Bang', '+10% grenade damage, and half that for explosive guns', 5, { nade: 10 }, 0], ['b2', 'Fire Mission', 'Unlocks the Fire Mission ability. More ranks: +25% power', 3, { ab2: 25 }, 2], ['b3', 'Deep Pockets', '+1 grenade', 3, { nadeN: 1 }, 4], ['b4', 'Shrapnel', '+7% blast radius', 5, { blast: 7 }, 7], ['b6', 'Hot Zone', 'Unlocks the Hot Zone ability. More ranks: +25% power', 3, { ab3: 25 }, 9], ['b5', 'Chain Reaction', 'Infected killed by explosions can explode too', 1, { react: 1 }, 12], ['b7', 'Hot Shrapnel', 'Your explosions set infected on fire', 1, { hotsh: 1 }, 18]]],
    ['Pointman', [['c1', 'Fitness', '+5% health', 5, { hp: 5 }, 0], ['c2', 'Light Step', '+2% move speed', 5, { spd: 2 }, 2], ['c3', 'Squad Leader', '+8% squad damage. Playing solo, +2% damage of your own instead', 5, { squad: 8 }, 4], ['c4', 'Scrounger', '+5% chance that a boss drops a better strongbox, and +10% ammo found', 5, { luck: 5, ammo: 10 }, 7], ['c6', 'Dead Time', 'Unlocks the Dead Time ability. More ranks: +1 second', 3, { ab4: 25 }, 9], ['c5', 'Refuse to Die', 'Once per mission, get back up by yourself', 1, { wind: 40 }, 12], ['c7', 'Run and Gun', 'Firing no longer slows you, and 10% of hits miss you', 1, { rungun: 1 }, 18]]],
  ],
  medic: [
    ['Field Surgeon', [['a1', 'Nanites', '+12% healing', 5, { heal: 12 }, 0], ['a2', 'Purge Wave', 'Unlocks the Purge Wave ability. More ranks: +25% power', 3, { ab2: 25 }, 2], ['a3', 'Vital Signs', '+0.25% health per second', 5, { regen: .25 }, 4], ['a4', 'Fast Hands', '+25% revive speed. Playing solo, your second wind comes back sooner', 3, { revive: 25 }, 7], ['a6', 'Adrenaline Shot', 'Unlocks the Adrenaline Shot ability. More ranks: +2 seconds', 3, { ab3: 25 }, 9], ['a5', 'War Medicine', 'Allies in Nano Field deal 30% more damage', 1, { fieldDmg: 1 }, 12], ['a7', 'Overheal', 'Healing past full becomes a shield, up to 30% of your health', 1, { overheal: 1 }, 18]]],
    ['Toxicology', [['b1', 'Toxin Rounds', 'Bullets poison for 6% of their damage', 5, { tox: 6 }, 0], ['b2', 'Weak Points', '+2% critical chance', 5, { crit: 2 }, 2], ['b3', 'Corrosion', '+7% damage to special infected and bosses', 5, { spec: 7 }, 4], ['b4', 'Potency', '+8% damage from poison, fire and cold', 5, { dot: 8 }, 7], ['b6', 'Plague Cloud', 'Unlocks the Plague Cloud ability. More ranks: +25% power', 3, { ab4: 25 }, 9], ['b5', 'Contagion', 'Poisoned infected burst when they die', 1, { conta: 1 }, 12], ['b7', 'Wasting', 'Poisoned infected take 20% more damage from everything', 1, { weak: 20 }, 18]]],
    ['Engineer', [['c1', 'Overclock', '+10% turret damage', 5, { tur: 10 }, 0], ['c2', 'Spare Parts', '+1 turret', 2, { turN: 1 }, 2], ['c3', 'Fast Recharge', '-4% ability recharge time', 5, { cd: 4 }, 4], ['c4', 'Padding', '+5% health', 5, { hp: 5 }, 7], ['c6', 'Field Repairs', '+40% turret health, and they fix themselves', 3, { turhp: 40 }, 9], ['c5', 'Twin Link', 'Turrets last twice as long and fire 30% faster', 1, { twin: 1 }, 12], ['c7', 'Remote Link', 'Every turret you have out gives you +12% damage', 1, { link: 12 }, 18]]],
  ],
  heavy: [
    ['Ironclad', [['a1', 'Thick Skin', '+7% health', 5, { hp: 7 }, 0], ['a2', 'Plating', '+3 armour', 5, { arm: 3 }, 2], ['a3', 'Bulwark Mk II', '+1.5 seconds on Bulwark', 3, { bul: 1.5 }, 4], ['a4', 'Sure Footed', 'Heavy guns slow you 20% less', 5, { foot: 20 }, 7], ['a6', 'Stampede', 'Unlocks the Stampede ability. More ranks: +25% power', 3, { ab3: 25 }, 9], ['a5', 'Dug In', 'Take 25% less damage while firing', 1, { dug: 1 }, 12], ['a7', 'Last Stand', '+35% damage while you are below 40% health', 1, { stand: 35 }, 18]]],
    ['Suppression', [['b1', 'Belt Fed', '+9% magazine', 5, { mag: 9 }, 0], ['b2', 'Lead Weather', '+4% damage', 5, { dmg: 4 }, 2], ['b3', 'Pinned', 'Hits slow infected by 5%', 5, { pin: 5 }, 4], ['b4', 'Greased', '+3% fire rate', 5, { rof: 3 }, 7], ['b6', 'Penetrator', 'Bullets go through 1 more body', 2, { pierce: 1 }, 9], ['b5', 'Meat Grinder', 'After 2 seconds of firing, +30% fire rate', 1, { grind: 1 }, 12], ['b7', 'Self-Feeding', 'Each kill loads 3% of a magazine from your spare ammo', 1, { feed: 3 }, 18]]],
    ['Ordnance', [['c1', 'Barrage', 'Unlocks the Barrage ability. More ranks: +25% power', 3, { ab2: 25 }, 0], ['c2', 'High Yield', '+9% grenade damage, and half that for explosive guns', 5, { nade: 9 }, 2], ['c3', 'Overclock', '+8% turret damage', 5, { tur: 8 }, 4], ['c4', 'Wide Blast', '+7% blast radius', 5, { blast: 7 }, 7], ['c6', 'Minefield', 'Unlocks the Minefield ability. More ranks: +25% power', 3, { ab4: 25 }, 9], ['c5', 'Rolling Thunder', 'Explosive kills take 0.5 seconds off abilities', 1, { roll: 1 }, 12], ['c7', 'Double Charge', 'Grenades go off twice', 1, { twice: 1 }, 18]]],
  ],
};
export const NADES = { frag: { n: 'Frag', d: 'Big blast. Breaks walls.', lvl: 1 }, fire: { n: 'Firebomb', d: 'Burns an area for 8 seconds.', lvl: 3 }, cryo: { n: 'Cryo', d: 'Freezes everything it hits.', lvl: 6 }, decoy: { n: 'Decoy', d: 'Screams for 7 seconds and pulls the horde in, then explodes.', lvl: 9 },
  cluster: { n: 'Cluster', d: 'Splits into six smaller blasts.', lvl: 13 }, gas: { n: 'Nerve Gas', d: 'A poison cloud that hangs for 9 seconds.', lvl: 17 }, shock: { n: 'Shock', d: 'Lightning that stuns everything near it.', lvl: 21 }, mine: { n: 'Mine', d: 'Lands and waits. Goes off when something steps on it.', lvl: 25 }, medcan: { n: 'Med Can', d: 'A small healing cloud for you and the squad.', lvl: 30 }, sink: { n: 'Sinkhole', d: 'Drags the crowd into one spot, then blows up.', lvl: 36 } };
export const TURRETS = { sentry: { n: 'Sentry', d: 'Fast twin machine gun.', lvl: 1 }, flame: { n: 'Flamer', d: 'Short range, burns crowds.', lvl: 5 }, tesla: { n: 'Tesla', d: 'Chains lightning through groups.', lvl: 11 },
  frost: { n: 'Freezer', d: 'Sprays cold that slows and freezes.', lvl: 15 }, marks: { n: 'Marksman', d: 'Slow, long range, hits the biggest target through others.', lvl: 19 }, mortar: { n: 'Mortar', d: 'Lobs shells into the thick of it.', lvl: 23 }, medic: { n: 'Med Post', d: 'Heals you and the squad nearby. Does not shoot.', lvl: 28 }, venom: { n: 'Sprayer', d: 'Coats crowds in poison.', lvl: 33 }, gatling: { n: 'Gatling', d: 'Twice the firepower of a Sentry, half the time on the field.', lvl: 40 } };

// ---------------------------------------------------------------- the infected
export const ZED = {
  shambler: { n: 'Shambler', hp: 46, dmg: 15, spd: 86, r: 13, xp: 6, cr: 3, w: 1, atk: 30, at: .62 },
  runner: { n: 'Runner', hp: 32, dmg: 12, spd: 150, r: 12, xp: 8, cr: 4, w: .8, atk: 28, at: .45, min: 4 },
  crawler: { n: 'Crawler', hp: 22, dmg: 9, spd: 116, r: 11, xp: 5, cr: 2, w: .7, atk: 27, at: .4, min: 3 },
  spitter: { n: 'Spitter', hp: 56, dmg: 18, spd: 72, r: 13, xp: 16, cr: 8, w: 1, atk: 330, at: .8, min: 5, sp: 1 },
  bloater: { n: 'Bloater', hp: 170, dmg: 26, spd: 50, r: 21, xp: 26, cr: 12, w: 2.6, atk: 40, at: .7, min: 6, sp: 1 },
  screamer: { n: 'Screamer', hp: 88, dmg: 6, spd: 84, r: 12, xp: 30, cr: 14, w: .9, atk: 270, at: 1.5, min: 7, sp: 1 },
  riot: { n: 'Riot', hp: 150, dmg: 22, spd: 78, r: 15, xp: 28, cr: 14, w: 2.2, atk: 34, at: .6, min: 8, sp: 1, sh: 14 },
  stalker: { n: 'Stalker', hp: 110, dmg: 24, spd: 164, r: 14, xp: 32, cr: 16, w: 1.2, atk: 36, at: .45, min: 9, sp: 1 },
  burner: { n: 'Burner', hp: 78, dmg: 15, spd: 108, r: 13, xp: 22, cr: 11, w: 1, atk: 30, at: .55, min: 9, sp: 1 },
  carrier: { n: 'Carrier', hp: 270, dmg: 22, spd: 60, r: 19, xp: 36, cr: 16, w: 2.6, atk: 38, at: .7, min: 12, sp: 1 },
  reeler: { n: 'Reeler', hp: 150, dmg: 17, spd: 82, r: 14, xp: 30, cr: 15, w: 1.6, atk: 32, at: .6, min: 8, sp: 1 },
  sleeper: { n: 'Sleeper', hp: 74, dmg: 21, spd: 118, r: 13, xp: 16, cr: 8, w: 1, atk: 32, at: .5, min: 5, sp: 1, odd: 1 },
  clinger: { n: 'Clinger', hp: 96, dmg: 14, spd: 112, r: 13, xp: 24, cr: 12, w: 1, atk: 28, at: .5, min: 6, sp: 1, odd: 1 },
  shepherd: { n: 'Shepherd', hp: 185, dmg: 14, spd: 70, r: 14, xp: 38, cr: 18, w: 1.4, atk: 32, at: .7, min: 10, sp: 1, odd: 1 },
  hurler: { n: 'Hurler', hp: 330, dmg: 28, spd: 68, r: 19, xp: 42, cr: 20, w: 3, atk: 44, at: .75, min: 11, sp: 1, odd: 1 },
  brute: { n: 'Brute', hp: 1100, dmg: 46, spd: 92, r: 30, xp: 150, cr: 80, w: 14, atk: 62, at: .75, min: 4, elite: 1, slam: 1 },
  bulwark: { n: 'Bulwark', hp: 1750, dmg: 44, spd: 74, r: 31, xp: 420, cr: 240, w: 30, atk: 64, at: .8, min: 7, elite: 1, slam: 1, plate: 1, mini: 1, sh: 60 },
  matron: { n: 'Matron', hp: 1650, dmg: 30, spd: 70, r: 28, xp: 420, cr: 240, w: 16, atk: 48, at: .8, min: 7, elite: 1, mini: 1 },
  limb: { n: 'Arm', hp: 540, dmg: 30, spd: 0, r: 22, xp: 60, cr: 30, w: 400, atk: 130, at: 1.3, min: 999, sp: 1 },
  foreman: { n: 'The Foreman', hp: 17500, dmg: 22, spd: 84, r: 46, xp: 450, cr: 700, w: 60, atk: 100, at: 1.05, boss: 1 },
  antler: { n: 'Old Antler', hp: 21000, dmg: 18, spd: 128, r: 42, xp: 550, cr: 850, w: 50, atk: 92, at: .85, boss: 1 },
  choir: { n: 'The Choir', hp: 19500, dmg: 26, spd: 40, r: 50, xp: 700, cr: 1100, w: 200, atk: 88, at: .9, boss: 1 },
  dredger: { n: 'The Dredger', hp: 25500, dmg: 26, spd: 74, r: 48, xp: 850, cr: 1350, w: 160, atk: 96, at: 1.05, boss: 1 },
  undertow: { n: 'The Undertow', hp: 18000, dmg: 28, spd: 0, r: 62, xp: 1300, cr: 2200, w: 900, atk: 96, at: 1, boss: 1 },
  surgeon: { n: 'The Surgeon', hp: 21500, dmg: 24, spd: 116, r: 38, xp: 950, cr: 1500, w: 60, atk: 94, at: .9, boss: 1 },
  ironclad: { n: 'The Ironclad', hp: 25500, dmg: 30, spd: 46, r: 52, xp: 1500, cr: 2500, w: 400, atk: 108, at: 1.2, boss: 1 },
};
// On Nightmare and harder some of the infected have changed: a look of their own, more health and more damage.
// of: which one it replaces, v: which of its looks, share: how many of them
export const NIGHT = { hp: 1.35, dmg: 1.2, of: { shambler: [2, 3], runner: [1], brute: [0] }, share: .4 };
export const NIGHTZ = { nightA: ['Flayed', 'A shambler with its skin gone and its bones grown out.'], nightB: ['Ashen', 'A shambler burnt hard, armoured in its own bone.'], nightC: ['Pale Runner', 'Fast, with a row of spines down its back.'], nightD: ['Thorned Brute', 'Every brute on Nightmare is one of these.'] };
export const BOSSOF = { streets: 'foreman', pines: 'antler', lab: 'choir', docks: 'dredger', camp: 'surgeon' };
// Marked infected: an ordinary one with a trait, a coloured ring and better loot
export const MARKS = {
  swift: { n: 'Swift', d: 'Runs half again as fast.', c: [.35, 1.5, 1.9], hp: 1.4, spd: 1.5 }, thick: { n: 'Thick', d: 'Takes three times as much to put down.', c: [1.8, 1.25, .35], hp: 3.2, spd: .94 },
  mending: { n: 'Mending', d: 'Heals itself and every infected near it.', c: [.45, 1.7, .6], hp: 2, spd: 1 }, volatile: { n: 'Volatile', d: 'Bursts a moment after it dies. Step back.', c: [1.9, .32, .2], hp: 1.6, spd: 1.08 },
};
// What each infected does and how to beat it, for the Infected page
// What a boss is called on screen: its rarity, unless it is a plain one, and its name
export const bossName = (z) => { const n = z.end ? z.k === 'brute' ? 'Huge Brute' : 'The ' + ZED[z.k].n : ZED[z.k].n; return z.br ? RAR[z.br].n + ' ' + n.replace(/^The /, '') : n; };
export const ABOUT = {
  shambler: 'Slow, but never alone. Do not let a crowd close around you.', runner: 'Fast and weak. Shoot these before the slow ones.', crawler: 'Low and quick, and comes in pairs.', spitter: 'Spits acid from far away. Keep moving, then go for it.', bloater: 'Bursts into gas when it dies. Pop it inside a crowd, far from you.',
  screamer: 'Calls runners and makes everything faster. Shoot it first.', riot: 'Its shield stops bullets from the front until it breaks. Keep shooting, or get around it or use a blast.', stalker: 'Almost invisible in the dark. Your light slows it down.', burner: 'Leaves fire where it walks. Fire does nothing to it, cold hits twice as hard.', carrier: 'Four crawlers climb out when it dies. Keep a full magazine.',
  reeler: 'Throws a hook on a line and drags you in. Shoot it hard to make it let go.',
  sleeper: 'Lies in a body bag and waits for you to walk past. Shoot the bag first, it hurts more lying down.', clinger: 'Jumps on you and holds on. Shake the stick, dash, or shoot it off.', shepherd: 'Infected near its lamp are faster and take about half damage. Shoot it first, and the rest are stunned.', hurler: 'Picks up smaller infected and throws them at you, over walls too. Move when the ring appears.',
  bulwark: 'Road plate covers its front until enough hits break it. Make it charge into a wall and shoot while it is dazed, or use a blast.', matron: 'Gives birth to crawlers and backs away from you. Chase her down before the floor is full.',
  undertow: 'Cut off all of its arms to open the core. It sinks twice and comes up somewhere else.',
  brute: 'Lines up, then charges. Step aside and it hits the wall and stops.', foreman: 'Charges, slams the ground and throws rubble. Walls daze it.', antler: 'Leaps at you and calls in a whiteout. Move when the ring appears.', choir: 'Its ward drops when the cantors die. Then hit it with everything.', dredger: 'Slams its claw, throws up waves and dives. Step through the gap in a wave, and run when the ground ring appears.',
  surgeon: 'Throws blades that bounce off walls and gets the dead back up. Make it rush into a wall, then hit it.', ironclad: 'Steel in front, an engine behind. Get around it, stay ahead of the machine gun, and hit it when it overheats.',
};
// Some endless waves are different: [id, name, how many come, compared with normal]
export const EVENTS = [['rush', 'Only runners', .8], ['tide', 'A crawler tide', .55], ['dark', 'The lights are out', 1], ['marks', 'Marked ones', .9], ['pay', 'Double credits', 1], ['heavy', 'Two brutes', .7]];
export const TWISTS = {
  blackout: { n: 'Blackout', d: 'Every light is dead. Flashlights only.', r: .25 }, bloodmoon: { n: 'Blood Moon', d: 'Far more special infected. The boss is more likely to drop a better strongbox.', r: .4 }, volatile: { n: 'Volatile', d: 'Infected explode when they die.', r: .3 },
  frenzy: { n: 'Frenzy', d: 'Infected are 30% faster but weaker.', r: .3 }, fog: { n: 'Dead Fog', d: 'You can barely see past your barrel.', r: .2 }, armored: { n: 'Hard Shell', d: 'Infected take 30% less damage and are worth more.', r: .35 },
  glass: { n: 'Glass', d: 'Everyone deals double damage. Everyone.', r: .3 }, regrow: { n: 'Regrowth', d: 'Wounded infected heal. Finish them.', r: .25 }, swarm: { n: 'Swarm', d: 'Half again as many infected, each a bit weaker.', r: .3 },
};
export const DIFFS = [{ n: 'Normal', lv: 0, k: 1, pay: 1 }, { n: 'Hard', lv: 3, k: 1.35, pay: 1.15 }, { n: 'Nightmare', lv: 7, k: 1.8, pay: 1.35 }, { n: 'Extinction', lv: 9, k: 2.2, pay: 1.55 }, { n: 'Zero Hour', lv: 11, k: 2.8, pay: 1.8 }];
export const CHAPTERS = [
  { n: 'Ashgrove', theme: 'streets', d: 'The city block that went quiet first.' }, { n: 'Blackpine', theme: 'pines', d: 'The infection followed the logging road up.' }, { n: 'Site Seven', theme: 'lab', d: 'Where it started, eleven floors down.' }, { n: 'Saltmouth', theme: 'docks', d: 'The last ship out is tied up here.', home: 'yard' },
  { n: 'Camp Mercy', theme: 'camp', d: 'The army hospital where the cure was meant to be made.', home: 'gate' },
];
export const MISSIONS = [
  { id: 'm1', place: 'square', ch: 0, n: 'First Light', type: 'hold', lvl: 1, len: 45, brief: 'Ashgrove has been dark for eleven days. Get the relay generator running and keep it alive until the signal is out.' },
  { id: 'm2', place: 'sewer', ch: 0, n: 'Dead Letter', type: 'nests', lvl: 2, num: 3, brief: 'The relay found three growths under the streets. They are breeding. Burn all three.' },
  { id: 'm3', place: 'highway', ch: 0, n: 'Long Haul', type: 'escort', lvl: 4, brief: 'A medical rover is stuck with the only blood samples that matter. It drives itself, slowly. Keep it moving.' },
  { id: 'm4', place: 'site', ch: 0, n: 'The Foreman', type: 'boss', boss: 'foreman', lvl: 5, brief: 'Demolition crew chief Aldo Marsh came in to help on day two. He never put the wrecking ball down.' },
  { id: 'm5', place: 'crash', ch: 1, n: 'Whiteout', type: 'escape', num: 3, lvl: 6, brief: 'The transport went down in Blackpine. Power up the three beacons, then run for the ridge.' },
  { id: 'm6', place: 'roots', ch: 1, n: 'Cut the Roots', type: 'nests', num: 4, lvl: 8, brief: 'The nests are bigger here, and the trees around them are moving. Four of them. Take fire.' },
  { id: 'm7', place: 'lodge', ch: 1, n: 'Signal Fire', type: 'hold', lvl: 9, len: 60, brief: 'Command can pull survivors out if the generator holds through the storm. It has to hold.' },
  { id: 'm8', place: 'lake', ch: 1, n: 'Old Antler', type: 'boss', boss: 'antler', lvl: 10, brief: 'Hunters left offerings for it before any of this. The infection only made it hungry.' },
  { id: 'm9', place: 'offices', ch: 2, n: 'Going Down', type: 'escape', num: 4, lvl: 11, brief: 'Four breakers stand between you and the lower floors of Site Seven. The lights are on. Nobody turned them on.' },
  { id: 'm10', place: 'tunnel', ch: 2, n: 'Chain of Custody', type: 'escort', lvl: 12, brief: 'The rover carries the original culture. If it dies in here, there is no cure. Walk it out.' },
  { id: 'm11', place: 'ward', ch: 2, n: 'Sterile Field', type: 'nests', num: 4, lvl: 13, brief: 'Four growths in the walls of the lower ward. They have started to sing.' },
  { id: 'm12', place: 'core', ch: 2, n: 'The Choir', type: 'boss', boss: 'choir', lvl: 14, brief: 'Eleven researchers locked themselves in on the first night. They are still in there. They are one thing now.' },
  { id: 'm13', place: 'yard', ch: 3, n: 'Stragglers', type: 'rescue', num: 3, lvl: 15, brief: 'The cure has to cross the water, and the last ship is tied up at Saltmouth. Three of its crew are hiding on the docks. Find them and walk them out.' },
  { id: 'm14', place: 'flats', ch: 3, n: 'Low Tide', type: 'nests', num: 3, lvl: 16, brief: 'The tide went out and left three growths along the quay. Nothing sails while they are breathing.' },
  { id: 'm15', place: 'piers', ch: 3, n: 'Harbour Lights', type: 'escape', num: 4, lvl: 17, brief: 'The channel is black. Light the four beacons so the ship can steer out, then get back to the pickup.' },
  { id: 'm16', ch: 3, n: 'The Dredger', type: 'boss', boss: 'dredger', lvl: 18, brief: 'Something on the harbour floor has been eating boats since the first week. It has started climbing out.' },
  { id: 'm17', place: 'basin', ch: 3, n: 'The Undertow', type: 'boss', boss: 'undertow', lvl: 19, brief: 'The Dredger was running from something. It is under the whole harbour, it has a mouth the size of a house, and the ship cannot leave until it is dead.' },
  { id: 'm18', place: 'gate', ch: 4, n: 'Landfall', type: 'rescue', num: 3, lvl: 20, brief: 'The ship made it across with the cure. Camp Mercy was meant to make more of it, but nobody met you at the gate. Three medics are still hiding inside. Bring them out.' },
  { id: 'm19', place: 'quarantine', ch: 4, n: 'Bad Blood', type: 'nests', num: 4, lvl: 21, brief: 'The medics say it started in the isolation wards. Four growths, wired into the drips. Burn them all or the camp is lost.' },
  { id: 'm20', place: 'theatre', ch: 4, n: 'The Surgeon', type: 'boss', boss: 'surgeon', lvl: 22, brief: 'Colonel Edith Vane operated for six days without sleep. On the seventh she started putting the dead back together. She has not stopped.' },
  { id: 'm21', place: 'strip', ch: 4, n: 'Clear Skies', type: 'hold', lvl: 23, len: 65, brief: 'The medics have the cure working. Planes are waiting to carry it, but they need the airfield radio. Start it, and keep it on the air until they answer.' },
  { id: 'm22', place: 'motor', ch: 4, n: 'Ironclad', type: 'boss', boss: 'ironclad', lvl: 24, brief: 'Something is shelling the runway from the tank yard. The crew never got out, and now they are part of the tank. Nothing lands until it is scrap.' },
];
// How fast the infected walk at a level: slow at first, full speed from level 14
export const PACE = (l) => Math.min(1, .74 + l * .019);
export const TYPES = { hold: { n: 'Hold out', d: 'Protect the generator' }, nests: { n: 'Purge', d: 'Destroy the nests' }, escort: { n: 'Escort', d: 'Keep the rover alive' }, escape: { n: 'Escape', d: 'Power up and get out' }, rescue: { n: 'Rescue', d: 'Bring them out alive' }, boss: { n: 'Boss', d: 'Kill it' }, endless: { n: 'Endless', d: 'Survive the waves' }, rush: { n: 'Boss rush', d: 'Kill them all' } };
// A won mission on Normal pays about 500 + 480 credits per level. Shop prices are set against that
export const AMMOC = [60, 70]; // price of a full load of ammo: a fixed part, and a part for each soldier level. Times the numbers below
export const AMMOT = [.8, .9, 1, 1.15, 1.35, 1.6], AMMOB = 1.15, AMMOP = 1.6; // by rarity, more for Black guns, and Premium guns
export const AMMOR = (g) => Math.min(1.7, Math.max(.65, Math.pow(7 / (g.rof * (g.burst || 1)), .3))); // slow guns cost more, fast guns less
// Strongboxes hold one item each. w: how often a boss drops that kind, out of 100. f: chances for the item inside, Standard, Tuned,
// Rare, Epic, Legendary, Relic. c: shop price at level 0, and what each level adds; the others only come from bosses
export const CRATES = {
  steel: { s: 'Steel', w: 45, f: [58, 33, 9, 0, 0, 0], col: [0x73787b, 0xd6dadb] },
  titanium: { s: 'Titanium', w: 20, f: [22, 46, 29, 3, 0, 0], col: [0x8fa6b3, 0x3fa9d8] },
  molybdenum: { s: 'Molybdenum', w: 15, f: [0, 40, 49, 11, 0, 0], c: [2500, 2500], col: [0x4c6a52, 0x7fd08a] },
  iridium: { s: 'Iridium', w: 10, f: [0, 18, 57, 22, 2, 1], c: [5000, 5000], col: [0x35598c, 0x7db8ff] },
  neodymium: { s: 'Neodymium', w: 5.5, f: [0, 0, 53, 37.5, 7.5, 2], col: [0x5f3f8c, 0xc79bff] },
  promethium: { s: 'Promethium', w: 3.1, f: [0, 0, 24, 56, 16.5, 3.5], col: [0x9c5424, 0xffb14d] },
  thulium: { s: 'Thulium', w: 1, f: [0, 0, 0, 56, 37, 7], col: [0x8c2a2a, 0xff8a7a] },
  nantonium: { s: 'Nantonium', w: .4, f: [0, 0, 0, 15, 62, 23], col: [0xc09a35, 0xfff0b0] },
  black: { s: 'Black', w: .35, f: [0, 0, 0, 62, 30, 8], col: [0x1c1e22, 0xd3301f] },
};
for (const k in CRATES) CRATES[k].n = CRATES[k].s + ' Strongbox';
export const CTIER = { steel: 0, titanium: 1, molybdenum: 1, iridium: 2, neodymium: 3, promethium: 3, thulium: 4, nantonium: 5, black: 5 }; // the colour each one glows in
// How many the boss at the end of a mission drops, by difficulty
export const SPOILS = [1, 2, 2, 3, 3];
export const NIGHTLVL = 35; // the soldier level Nightmare and harder open at
// The first difficulty with Black Strongboxes in the draw. The first clear of a mission there, and on each harder one, always has one
// Bosses come in the same six rarities as gear. lv: the soldier level it starts to turn up at, w: how often, hp and dmg: how much tougher,
// box: how far its strongboxes lean to the better kinds, pack: how many infected it brings along
export const BOSSR = [
  { lv: 1, w: 50, hp: 1, dmg: 1, box: 1, pack: 0 }, { lv: 8, w: 26, hp: 1.15, dmg: 1.08, box: 1.2, pack: 0 }, { lv: 18, w: 14, hp: 1.3, dmg: 1.18, box: 1.4, pack: 3 },
  { lv: 30, w: 6.5, hp: 1.6, dmg: 1.4, box: 1.65, pack: 5 }, { lv: 45, w: 2.5, hp: 2.1, dmg: 1.7, box: 1.95, pack: 7 }, { lv: 60, w: 1, hp: 2.7, dmg: 2.1, box: 2.3, pack: 9 },
];
export const bossOdds = (l) => { const W = BOSSR.map((q) => l >= q.lv ? q.w : 0), s = W.reduce((a, b) => a + b); return W.map((v) => v / s); };
export const BLACKD = 2, BLACK1 = .6; // BLACK1: the chance of one the first time a mission is cleared on Nightmare or harder
// Endless mode: choose one between waves
// Boss rush: the order, and the strongbox you leave with after beating this many
export const RUSH = ['foreman', 'antler', 'choir', 'dredger', 'undertow', 'surgeon', 'ironclad'], RUSHBOX = [[1, 'steel'], [3, 'titanium'], [5, 'molybdenum'], [7, 'iridium']];
// Endless: staying after wave 10, 20, 30... adds this share to the credits you carry at the next one, and its boss drops at least this box (wave 20 first)
export const MILE = .2, MILEBOX = ['molybdenum', 'iridium', 'neodymium', 'promethium', 'thulium'];
export const wavePay = (w) => 28 + w * 15; // credits for clearing an endless wave, the same for everyone in a room
export const BOSSW = 10, PERKW = 5; // endless: a boss every so many waves, and a pick of three small upgrades
export const PERKS = [
  ['p_dmg', 'Hot Loads', '+5% damage', { dmg: 5 }], ['p_rof', 'Trigger Job', '+5% fire rate', { rof: 5 }], ['p_hp', 'Transfusion', '+5% health, and heal fully', { hp: 5 }], ['p_spd', 'Stims', '+3% move speed', { spd: 3 }], ['p_crit', 'Red Dot', '+3% critical chance', { crit: 3 }], ['p_cd', 'Capacitor', '-5% ability recharge', { cd: 5 }], ['p_rel', 'Speed Loader', '+5% reload speed', { rel: 5 }], ['p_nade', 'Satchel', '+1 grenade now, +5% grenade damage', { nade: 5, nadeN: 1 }], ['p_tur', 'Field Engineer', '+1 turret now, +5% turret damage', { tur: 5, turN: 1 }], ['p_arm', 'Scrap Plate', '+3 armour', { arm: 3 }], ['p_regen', 'Clotting Agent', '+0.2% health per second', { regen: .2 }], ['p_squad', 'Drill Sergeant', '+5% squad damage', { squad: 5 }], ['p_blast', 'Bigger Boom', '+5% blast radius', { blast: 5 }], ['p_critd', 'Hollow Tips', '+10% critical damage', { critd: 10 }],
];
// Power-ups: found in supply drops and on the biggest infected. t = seconds
export const CHAIN = [25, 35]; // kills in a row for the first rush of adrenaline, and for each one after it
export const BOOSTS = {
  dmg: { n: 'Double damage', t: 12, c: [2, .45, .25] }, ammo: { n: 'Endless ammo', t: 11, c: [1.8, 1.25, .35] }, iron: { n: 'Iron skin', t: 11, c: [1.1, 1.3, 1.5] }, cold: { n: 'Deep freeze', t: 5, c: [.45, 1.2, 1.9] },
  adren: { n: 'Adrenaline', t: 7, c: [2, .8, .3], own: 1 }, // not a thing to pick up: it comes from killing many in a row
};
export const TIPS = ['Special guns, like the Cinder and the Arc Lance, start to turn up at level 36. They are rare.', 'The better a gun is, the later it turns up in strongboxes. The Collection shows the level for each one.', 'Ammo is cheap for guns that fire fast. Slow guns and rare guns cost more to feed.', 'Kill 25 without a break and adrenaline makes you move, shoot and reload faster.', 'Open a gun in the Collection and tap Try it to shoot it at the range for free.', 'Play with friends: Friends on the Deploy page makes a room for up to four.', 'Gunfire wakes the infected. A Hushed gun does not.', 'Weak walls have yellow stripes on top. Shoot them to make a door. The horde does the same.', 'Shoot the Screamer first. Everything it calls is faster.', 'Riot infected block shots from the front. Get around them, or use a blast.', 'Stalkers hide in the dark. Keep the light on them and they slow down.', 'Red barrels chain. So do tightly packed infected.', 'Some of the horde goes around. Check behind you.', 'A squadmate can pick you up. You can pick them up too.', 'Credits upgrade guns and armour. Save your scrap: from level 20 it makes cores.', 'A gun with a high grade is worth keeping, even if it looks weak at first.', 'Wear 3 or 5 pieces of one armour set for its bonuses.', 'Kills with one kind of gun make you better with all guns of that kind.', 'Tap your equipped gun in Loadout to buy more ammo. Sidearms never run out.', 'Special rounds use the ammo you already have. Pick them in Loadout.', 'You carry two abilities. Skills unlock two more to choose from.', 'Supply drops land in blue smoke. Stand by the crate until it opens.', 'Brutes and marked infected can drop a power-up. Grab it before it fades.', 'A Reeler winds up before it throws. Step sideways and the hook misses. If it lands, shoot the Reeler to get free.', 'Survivors follow you. Clear the road first, then bring them through.', 'A survivor who is down can still be helped up. Stand next to them.', 'While the Choir is warded it cannot move. Take the cantors one by one.', 'Sniper rounds that kill keep going. Line them up.'];
