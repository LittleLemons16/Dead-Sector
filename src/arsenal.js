// The rest of the armoury. Each line: [name, class, level, power, shots per second, magazine, reload, spread, range, sound, extras].
// Damage is worked out from the power number, so every gun sits on the same strength curve for its level.
const N = {
  // sidearms
  sidewinder: ['Sidewinder', 'Pistol', 3, 1, 12, 22, 1.3, .1, 380, 'smg', { side: 1, noise: 340, pit: 1.2 }],
  hushpin: ['Hushpin', 'Pistol', 7, .95, 4.6, 14, 1.2, .025, 480, 'pistol', { side: 1, noise: 80, crit: .18, pit: 1.6, t: 'Very quiet, and lands more critical hits.' }],
  nailer: ['Nailbox', 'Pistol', 9, 1, 7, 40, 1.9, .06, 420, 'rel0', { side: 1, noise: 150, pierce: 2, in: { ram: 6 }, t: 'Nails go through bodies and can stun.' }],
  twinstub: ['Stub Twins', 'Pistol', 12, 1.1, 9, 30, 1.9, .075, 430, 'pistol', { side: 1, noise: 380, hold: 0, t: 'Two pistols, one in each hand.' }],
  verdict: ['Old Verdict', 'Pistol', 15, 1.1, 1.9, 5, 1.8, .16, 300, 'shotgun', { side: 1, pel: 6, noise: 500, kb: 90, rec: 5, shell: 1, pit: 1.3, t: 'A revolver that fires shotgun shells.' }],
  flaregun: ['Red Flare', 'Pistol', 18, .95, 1.6, 4, 1.7, .02, 520, 'thump', { side: 1, noise: 350, in: { burn: 260 }, rec: 4, pit: 1.5, t: 'Sets whatever it hits on fire.' }],
  mortal: ['Mortal .50', 'Pistol', 24, 1.15, 1.9, 7, 1.9, .02, 620, 'magnum', { side: 1, noise: 560, pierce: 2, kb: 110, rec: 7, pit: .85 }],
  sparkpin: ['Spark Pin', 'Pistol', 30, 1.05, 4, 26, 1.7, .1, 270, 'arc', { side: 1, noise: 240, kind: 'arc', pit: 1.3, t: 'Pocket lightning. Jumps between bodies.' }],
  ember: ['Ember', 'Pistol', 38, 1, 3.2, 16, 1.8, .02, 560, 'plasma', { side: 1, noise: 320, kind: 'plasma', blast: 34, pit: 1.3, t: 'Small plasma shots that burst.' }],
  // submachine guns
  hornet: ['Hornet', 'SMG', 4, 1, 15.5, 42, 1.25, .095, 380, 'smg', { noise: 350, pit: 1.25 }],
  mosquito: ['Mosquito', 'SMG', 9, .95, 14, 48, 1.4, .07, 420, 'smg', { noise: 95, pit: 1.6, crit: .06, t: 'Built-in suppressor. Sleeping infected stay asleep.' }],
  tallow: ['Tallow .45', 'SMG', 11, 1.05, 8.5, 36, 1.6, .06, 430, 'pistol', { noise: 400, kb: 60, pit: .8, t: 'Slow, heavy rounds that shove.' }],
  buzzcut: ['Buzzcut', 'SMG', 16, 1.05, 22, 66, 1.7, .13, 340, 'smg', { noise: 430, pit: 1.4 }],
  switchblade: ['Switchblade', 'SMG', 21, 1.18, 4, 54, 1.5, .035, 480, 'smg', { noise: 410, burst: 4, pit: 1.1, t: 'Four-round bursts, tight and fast.' }],
  locust: ['Locust', 'SMG', 27, 0.86, 13, 45, 1.8, .09, 410, 'smg', { noise: 370, in: { venom: 55 }, pit: .9, t: 'Poison rounds. The rot spreads when they die.' }],
  razorback: ['Razorback', 'SMG', 33, 1, 14, 48, 1.7, .06, 500, 'rifle', { noise: 440, pierce: 2, pit: 1.35 }],
  cicada: ['Cicada', 'SMG', 41, 1.05, 18, 90, 2.3, .09, 430, 'smg', { noise: 420, in: { frenzy: 4 }, pit: 1.1, t: 'Speeds up with every kill.' }],
  // rifles
  patrolman: ['Patrolman', 'Rifle', 3, 1.05, 5.2, 20, 1.6, .02, 640, 'rifle', { noise: 480, crit: .06, pit: .9 }],
  sparrow: ['Sparrow', 'Rifle', 5, 1, 10.5, 36, 1.45, .06, 500, 'rifle', { noise: 440, pit: 1.2 }],
  corsair: ['Corsair', 'Rifle', 10, 1.05, 8, 40, 2, .055, 560, 'rifle', { noise: 500, rec: 2, pit: .85 }],
  longmarch: ['Longmarch', 'Rifle', 15, 1.1, 3.3, 12, 1.9, .01, 780, 'heavy', { noise: 540, pierce: 2, crit: .1, rec: 4 }],
  tusk: ['Tusk .50', 'Rifle', 19, 1.05, 5, 18, 2.2, .04, 600, 'heavy', { noise: 580, kb: 120, rec: 4, pit: .8, t: 'Hits hard enough to knock infected back.' }],
  cloudburst: ['Cloudburst', 'Rifle', 23, 1.22, 1.9, 60, 2, .05, 580, 'rifle', { noise: 500, burst: 8, pit: 1.15, t: 'Eight-round bursts.' }],
  coldsnap: ['Coldsnap', 'Rifle', 28, .92, 8.5, 34, 1.9, .045, 580, 'rifle', { noise: 420, in: { frost: 12 }, pit: 1.3, t: 'Chills, then freezes solid.' }],
  palisade: ['Palisade', 'Rifle', 32, 1, 9, 75, 2.8, .055, 600, 'rifle', { noise: 500, pierce: 1, slow: .05, pit: .9 }],
  redoubt: ['Redoubt', 'Rifle', 37, 1.05, 7.4, 30, 1.8, .03, 640, 'heavy', { noise: 520, in: { exec: 55 }, pit: 1.1, t: 'Finishes off the badly wounded.' }],
  meridian: ['Meridian', 'Rifle', 43, 1.1, 10, 42, 1.9, .03, 700, 'rifle', { noise: 500, pierce: 3, crit: .08 }],
  // shotguns
  coach: ['Coach Gun', 'Shotgun', 4, 1, 1.8, 2, 1.35, .15, 320, 'shotgun', { pel: 10, noise: 560, kb: 150, rec: 8, shell: 1, pit: .95 }],
  sawtooth: ['Sawtooth', 'Shotgun', 6, 1, 1.6, 5, 1.9, .28, 230, 'shotgun', { pel: 12, noise: 560, kb: 130, rec: 7, shell: 1, pit: 1.1, t: 'Cut short. Very wide spread.' }],
  livewire: ['Live Wire', 'Shotgun', 20, 1, 2.4, 8, 1.7, .13, 380, 'shotgun', { pel: 8, noise: 500, kb: 110, rec: 6, in: { chain: 90 }, pit: 1.35, t: 'A lever-action that fires electricity. It leaps from body to body.' }],
  hayloft: ['Hayloft', 'Shotgun', 10, 1.05, 1.7, 8, 2.2, .13, 360, 'shotgun', { pel: 9, noise: 550, kb: 110, rec: 6, shell: 1 }],
  furnace: ['Furnace 12', 'Shotgun', 14, .95, 1.5, 7, 2.2, .17, 300, 'shotgun', { pel: 9, noise: 560, kb: 90, rec: 6, shell: 1, in: { burn: 60 }, pit: .85, t: 'Incendiary shells.' }],
  slugger: ['Slugger', 'Shotgun', 19, 1.1, 1.5, 6, 2.1, .015, 560, 'shotgun', { noise: 600, pierce: 3, kb: 220, rec: 9, shell: 1, crit: .1, pit: .75, t: 'One heavy slug instead of a spread.' }],
  mauler: ['Mauler', 'Shotgun', 25, 1, 4.2, 20, 2.6, .2, 280, 'shotgun', { pel: 8, noise: 580, kb: 60, rec: 4, shell: 1, pit: 1.2 }],
  frostbite: ['Frostbite', 'Shotgun', 31, 0.86, 2, 9, 2.1, .18, 300, 'shotgun', { pel: 9, noise: 500, kb: 70, rec: 5, shell: 1, in: { frost: 22 }, pit: 1.35, t: 'Freezes a whole crowd at close range.' }],
  quadjack: ['Quadjack', 'Shotgun', 36, 1.1, 3, 4, 1.7, .22, 270, 'shotgun', { pel: 14, noise: 640, kb: 190, rec: 10, shell: 1, pit: .8, t: 'Four barrels, four trigger pulls.' }],
  thunderhead: ['Thunderhead', 'Shotgun', 44, 1, 2.6, 12, 2.3, .16, 340, 'shotgun', { pel: 10, noise: 620, kb: 100, rec: 6, shell: 1, in: { chain: 22 }, t: 'Every blast can throw lightning.' }],
  // snipers
  deerfield: ['Deerfield', 'Sniper', 5, 1, 1.1, 5, 2.1, .006, 900, 'sniper', { noise: 640, pierce: 3, kb: 70, rec: 7, crit: .12, pit: 1.1 }],
  whisper: ['Whisper', 'Sniper', 13, .95, 1.3, 7, 2, .004, 880, 'sniper', { noise: 110, pierce: 3, rec: 6, crit: .2, pit: 1.6, t: 'Suppressed. Kills without waking the rest.' }],
  needle: ['Needle', 'Sniper', 17, 1, 2.6, 12, 2.2, .008, 860, 'heavy', { noise: 580, pierce: 4, rec: 5, crit: .12, pit: 1.25 }],
  broadside: ['Broadside', 'Sniper', 26, 1.1, .95, 5, 2.7, .003, 1000, 'sniper', { noise: 760, pierce: 9, kb: 200, rec: 12, crit: .15, pit: .75, slow: .06 }],
  vigil: ['Vigil', 'Sniper', 29, 1.05, 1.1, 10, 2.2, .008, 920, 'sniper', { noise: 640, burst: 2, pierce: 4, rec: 6, crit: .15, pit: 1.2, t: 'Fires two rounds at a time.' }],
  overpass: ['Overpass', 'Sniper', 35, 1, 1, 6, 2.4, .003, 1000, 'sniper', { noise: 660, pierce: 6, rec: 8, crit: .15, in: { giant: 35 }, pit: .9, t: 'Made for Brutes and bosses.' }],
  lance: ['Lance', 'Sniper', 40, 1.15, 1, 7, 2.5, 0, 1000, 'rail', { noise: 540, pierce: 99, kb: 100, rec: 8, kind: 'rail', pit: 1.2, t: 'A rail bolt that passes through everything.' }],
  lastword: ['Last Word', 'Sniper', 46, 1.1, .85, 5, 2.4, .002, 1000, 'sniper', { noise: 700, pierce: 8, kb: 130, rec: 10, crit: .22, in: { boom: 60 }, pit: .85, t: 'Bodies it drops tend to explode.' }],
  // machine guns
  ploughman: ['Ploughman', 'Machine gun', 8, 1, 8.5, 90, 3.3, .06, 600, 'lmg', { noise: 560, slow: .1, pierce: 1, pit: .85 }],
  choker: ['Choker', 'Machine gun', 12, 1, 12.5, 100, 3.1, .08, 540, 'lmg', { noise: 560, slow: .08, pierce: 1, pit: 1.2 }],
  haymaker: ['Haymaker', 'Machine gun', 20, 1.05, 9, 130, 3.8, .06, 640, 'lmg', { noise: 600, slow: .13, pierce: 2, rec: 2 }],
  anvil: ['Anvil', 'Machine gun', 24, 1.05, 6, 70, 3.6, .04, 680, 'heavy', { noise: 640, slow: .16, pierce: 3, kb: 90, rec: 3.5, pit: .75, t: 'Slow and brutal. Shoves the horde back.' }],
  tempest: ['Tempest', 'Machine gun', 30, 1.05, 24, 300, 4.6, .11, 540, 'mini', { noise: 640, slow: .24, spin: .8, pierce: 1, pit: 1.15 }],
  warhorse: ['Warhorse', 'Machine gun', 34, .95, 9.5, 140, 3.7, .06, 620, 'lmg', { noise: 600, slow: .13, pierce: 1, in: { burn: 45 }, pit: .9, t: 'Belt-fed incendiary rounds.' }],
  undertaker: ['Undertaker', 'Machine gun', 39, 1.05, 11, 180, 4, .06, 640, 'lmg', { noise: 620, slow: .15, pierce: 2, in: { leech: .8 }, pit: 1.05, t: 'Heals you a little with each kill.' }],
  landslide: ['Landslide', 'Machine gun', 45, 1.1, 27, 400, 5, .1, 580, 'mini', { noise: 680, slow: .26, spin: .9, pierce: 2, pit: .9 }],
  // launchers
  backhand: ['Backhand', 'Launcher', 11, 1.05, .9, 1, 1.15, .01, 700, 'thump', { noise: 660, kind: 'rocket', blast: 100, rec: 8, pit: .8, t: 'One rocket at a time.' }],
  hailstone: ['Hailstone', 'Launcher', 17, .92, 1.5, 6, 2.8, .03, 520, 'thump', { noise: 520, kind: 'nade', blast: 92, rec: 5, in: { frost: 45 }, pit: 1.3, t: 'Grenades that freeze.' }],
  swarmer: ['Swarmer', 'Launcher', 25, 1.1, .8, 16, 2.9, .3, 720, 'thump', { noise: 600, kind: 'rocket', burst: 4, home: 1, blast: 62, rec: 3, pit: 1.4, t: 'Four small missiles that chase their targets.' }],
  sledge: ['Sledge', 'Launcher', 31, 1.1, .85, 4, 3.2, .01, 760, 'thump', { noise: 720, kind: 'rocket', blast: 125, rec: 10, slow: .1, pit: .65 }],
  popcorn: ['Popcorn', 'Launcher', 36, 1.18, 4.6, 24, 3, .11, 480, 'thump', { noise: 620, kind: 'nade', blast: 58, rec: 3, pit: 1.6, t: 'Full-auto baby grenades.' }],
  doorbell: ['Doorbell', 'Launcher', 42, 1.05, 1.5, 8, 3.1, .02, 760, 'thump', { noise: 700, kind: 'rocket', blast: 100, rec: 7, in: { ram: 40 }, slow: .1, pit: .75, t: 'Rockets that stun whatever survives.' }],
  // special weapons
  prism: ['Prism', 'Special', 15, .95, 14, 80, 2.2, .01, 560, 'zap', { noise: 220, kind: 'beam', pierce: 2, bc: [2, .35, .3], pit: 1.5, t: 'A cutting beam. No travel time.' }],
  permafrost: ['Permafrost', 'Special', 19, .85, 16, 130, 2.8, .13, 245, 'flame', { noise: 260, kind: 'cryo', pierce: 99, in: { frost: 16 }, pit: 1.5, t: 'A freezing spray that stops crowds cold.' }],
  bilegun: ['Bile Gun', 'Special', 22, .62, 15, 120, 2.8, .13, 250, 'flame', { noise: 260, kind: 'acid', pierce: 99, in: { venom: 80 }, pit: .7, t: 'Sprays poison that spreads from body to body.' }],
  ripper: ['Ripper', 'Special', 24, 1, 2.4, 14, 2.5, .02, 1150, 'rel1', { noise: 360, kind: 'saw', pierce: 7, bnc: 3, kb: 50, rec: 4, pit: .8, t: 'Saw blades that bounce off walls.' }],
  coilgun: ['Coilgun', 'Special', 27, 1, 2.6, 12, 2.4, .005, 900, 'rail', { noise: 440, kind: 'rail', pierce: 99, kb: 60, rec: 5, pit: 1.7, t: 'A fast, light rail gun.' }],
  stormcaller: ['Stormcaller', 'Special', 33, 0.78, 6, 60, 2.6, .1, 380, 'arc', { noise: 320, kind: 'arc', jump: 6, pit: .75, t: 'Lightning that jumps six times.' }],
  heatray: ['Heat Ray', 'Special', 35, .92, 16, 110, 2.6, .01, 600, 'zap', { noise: 260, kind: 'beam', pierce: 3, bc: [2.2, 1.1, .3], in: { burn: 45 }, pit: 1, t: 'A beam that sets things alight.' }],
  buzzsaw: ['Buzzsaw', 'Special', 38, 1.05, 4.4, 24, 2.8, .05, 1200, 'rel1', { noise: 420, kind: 'saw', pierce: 9, bnc: 4, kb: 40, rec: 3, pit: 1.2, t: 'More blades, more bounces.' }],
  inferno: ['Inferno', 'Special', 40, 1.05, 20, 200, 3.2, .16, 270, 'flame', { noise: 340, kind: 'flame', pierce: 99, slow: .08, pit: .85 }],
  starfall: ['Starfall', 'Special', 46, 1.24, 5, 36, 2.6, .03, 660, 'plasma', { noise: 420, kind: 'plasma', blast: 52, pit: .9 }],
  undertow: ['Undertow', 'Special', 48, 1.18, 1.5, 9, 2.7, .01, 620, 'plasma', { noise: 460, kind: 'plasma', blast: 84, in: { pull: 100 }, rec: 6, pit: .55, t: 'Drags the crowd in, then bursts.' }],
};
export const curve = (l) => 94 + 6.6 * Math.min(l, 20) + 1.6 * Math.max(0, l - 20);
export const MORE = {};
for (const id in N) {
  const [n, cls, lvl, p, rof, mag, rel, spr, rng, snd, x] = N[id], g = MORE[id] = { n, cls, lvl, rof, mag, rel, spr, rng, snd, ...x }, b = g.burst || 1, cr = (g.crit || 0) + .05;
  const wide = /flame|cryo|acid|nade|rocket|plasma|rail|arc|saw/.test(g.kind || '') ? .8 : 1, T = curve(lvl) * p * wide * (g.side ? .55 : 1), cyc = mag / (rof * b) + rel;
  g.dmg = +(T * cyc / ((g.pel || 1) * mag) / (1 + cr * .8) / (1 + Math.min(g.pierce || 0, 3) * .12) / (g.blast ? 1.4 : 1)).toPrecision(3);
  if (cls === 'Sniper') { g.rof = +(rof * 1.35).toFixed(2); g.mag = Math.round(mag * 1.35); } // much of a big round is wasted on a small body, so they get more of them
}
// Rare builds of any gun, found at higher levels
export const VAR = [null, { n: 'Redline', d: 'Tuned past its limits. +14% damage and +10% fire rate. Its shots are red.', dmg: 1.14, rof: 1.1, mag: 1, c: '#e2352a' }, { n: 'Black', d: 'The best there is. +65% damage, +10% fire rate, +20% magazine, +5% critical chance and one more effect. It shoots white light through black smoke.', da: 'The best there is. +35% health and armour, and one more effect.', dmg: 1.65, rof: 1.1, mag: 1.2, crit: .05, arm: 1.35, c: '#b9bdc4' }, { n: 'Last Light', d: 'Only found on Extinction and Zero Hour. +30% damage, +8% fire rate, +20% magazine and one more effect. Its shots flash green, like the last second of a sunset.', dmg: 1.3, rof: 1.08, mag: 1.2, crit: .05, c: '#f2ead2' }, { n: 'Premium', d: 'Built to order. +25% damage, +10% fire rate and +25% magazine. It levels up with the soldier who carries it.', dmg: 1.25, rof: 1.1, mag: 1.25, crit: .05, c: '#e3b34c' }];
// Guns only the shop sells, for credits. k: damage times this, so the dearer ones are the stronger ones, fx: built-in effects, s: which stats it comes with, always near the top of their range
export const PREMLVL = 35, PREMIUM = {
  mortal: { n: 'Widowmaker', c: 2000000, k: 1.30, fx: ['exec', 'boom'], s: ['dmg', 'crit', 'critd'] },
  razorback: { n: 'Hornet Queen', c: 2500000, k: 0.96, fx: ['venom', 'frenzy'], s: ['dmg', 'rof', 'mag'] },
  redoubt: { n: 'Kingsguard', c: 3000000, k: 1.06, fx: ['chain', 'shred'], s: ['dmg', 'crit', 'rel'] },
  overpass: { n: 'Long Goodbye', c: 3500000, k: 1.35, fx: ['rico', 'boom'], s: ['dmg', 'critd', 'pierce'] },
  quadjack: { n: 'Four Winds', c: 4000000, k: 1.65, fx: ['frost', 'ram'], s: ['dmg', 'rel', 'mag'] },
  warhorse: { n: 'Iron Choir', c: 5000000, k: 1.70, fx: ['leech', 'lucky'], s: ['dmg', 'mag', 'acc'] },
  popcorn: { n: 'New Year', c: 6000000, k: 0.89, fx: ['burn', 'twin'], s: ['dmg', 'rof', 'mag'] },
  coilgun: { n: 'Skyline', c: 7500000, k: 1.35, fx: ['chain', 'echo'], s: ['dmg', 'crit', 'pierce'] },
};

// Special ammunition. Uses the same stock, each with a drawback.
export const AMMO = {
  ball: { n: 'Standard', d: 'No frills, no drawbacks.', lvl: 1, s: {} }, hollow: { n: 'Hollow Point', d: '+35% critical damage, +4% critical chance, -8% damage.', lvl: 4, s: { critd: 35, crit: 4, dmg: -8 } }, ap: { n: 'Armour Piercing', d: 'Goes through 2 more bodies. -6% damage.', lvl: 8, s: { pierce: 2, dmg: -6 } },
  hot: { n: 'Incendiary', d: 'Sets infected on fire. -10% magazine.', lvl: 12, s: { mag: -10 }, fx: { burn: 30 } }, cold: { n: 'Cryo Tip', d: 'Chills and can freeze. -10% damage.', lvl: 17, s: { dmg: -10 }, fx: { frost: 8 } }, tox: { n: 'Toxic', d: 'Poison that spreads on death. -8% fire rate.', lvl: 22, s: { rof: -8 }, fx: { venom: 35 } },
  shock: { n: 'Shock', d: 'Hits can arc to nearby infected. -10% reload speed.', lvl: 27, s: { rel: -10 }, fx: { chain: 9 } }, blast: { n: 'Explosive', d: 'Hits can burst in a small blast. -20% magazine.', lvl: 33, s: { mag: -20 }, fx: { burst: 10 } }, slayer: { n: 'Slayer', d: '+22% damage to specials and bosses. -6% damage to the rest.', lvl: 40, s: { spec: 30, dmg: -6 } },
};

// Armour sets. m = [health, armour] compared with normal. Wearing 3 or 5 pieces of one set adds its bonuses.
const st = (n, lvl, m, c, sh, d3, b3, d5, b5) => ({ n, lvl, m, c, sh, d3, b3, d5, b5 });
export const SETS = [
  st('Scout', 1, [.9, .9], 0x6f7350, 0, '+5% move speed', { spd: 5 }, '+15% reload speed', { rel: 15 }), st('Patrol', 1, [1, 1], 0x5b6670, 1, '+6% health', { hp: 6 }, '+8% damage', { dmg: 8 }),
  st('Breach', 6, [1.05, 1.1], 0x6b5a3a, 2, '+15% grenade damage', { nade: 15 }, '+20% blast radius', { blast: 20 }), st('Warden', 10, [1.1, 1.25], 0x3e444c, 3, '+6 armour', { arm: 6 }, '+12% health', { hp: 12 }),
  st('Mercy', 8, [1.05, .9], 0xb9b5a6, 1, '+0.5% health per second', { regen: .5 }, '+40% healing', { heal: 40 }), st('Nightjar', 14, [.92, .95], 0x2b3036, 0, '+5% critical chance', { crit: 5 }, '+35% critical damage', { critd: 35 }),
  st('Foundry', 18, [1, 1.1], 0x8a5a2c, 2, '+20% turret damage', { tur: 20 }, '+1 turret', { turN: 1 }), st('Kiln', 22, [1, 1.05], 0x8a3626, 1, '+15% fire, poison and cold damage', { dot: 15 }, 'Hits also burn for 20%', { ammoBurn: 20 }),
  st('Quarantine', 26, [1.05, 1.1], 0xa8963c, 3, '+12% damage to specials and bosses', { spec: 12 }, '25% less damage from acid, gas and fire', { seal: 25 }), st('Gallows', 30, [.95, 1], 0x4a3f3a, 0, '+6% fire rate', { rof: 6 }, '+30% damage to nearly dead infected', { fin: 30 }),
  st('Static', 34, [1, 1], 0x3b6272, 2, '-10% ability recharge', { cd: 10 }, '+35% ability power', { abp: 35 }), st('Colossus', 39, [1.2, 1.35], 0x51575c, 3, '+10% health', { hp: 10 }, '+15 armour', { arm: 15 }), st('Revenant', 44, [1.05, 1.05], 0x5a2f3a, 3, '+10% damage', { dmg: 10 }, 'Get back up once per mission, and heal 1% per kill', { wind: 45, vamp: 1 }),
  // hard: only found on the two hardest difficulties
  { ...st('Ashen', 50, [1.2, 1.25], 0x8f8a80, 3, '+15% damage', { dmg: 15 }, '+12% fire rate and +10% critical chance', { rof: 12, crit: 10 }), hard: 1 }, { ...st('Halo', 50, [1.3, 1.45], 0xd8cfae, 2, '+18% health', { hp: 18 }, '+1% health per second and -20% ability recharge', { regen: 1, cd: 20 }), hard: 1 },
  // deep: something to hunt for at high levels. Only Epic or better pieces, from any strongbox, and five of them change how you play (src/kits.js)
  { ...st('Wildfire', 50, [1.1, 1.05], 0xa8431f, 1, '+25% fire, poison and cold damage', { dot: 25 }, 'Hits also burn for 35%. Anything that dies burning sets the ones around it on fire', { ammoBurn: 35, wild: 1 }), deep: 1 },
  { ...st('Handler', 54, [1.15, 1.1], 0x556b35, 2, '+25% turret damage', { tur: 25 }, 'A second turret of your kind walks along with you, all the time', { pet: 1 }), deep: 1 },
  { ...st('Thunderhead', 58, [1.1, 1.1], 0x2f5f86, 1, '+8% fire rate', { rof: 8 }, 'Every tenth kill calls lightning down on five more', { bolts: 1 }), deep: 1 },
  { ...st('Winterkill', 62, [1.25, 1.3], 0xa9c7cf, 3, '+15 armour', { arm: 15 }, 'Infected that get close to you freeze solid', { ice: 1 }), deep: 1 },
  { ...st('Powderkeg', 66, [1.15, 1.2], 0x8a6a1c, 2, '+15% reload speed', { rel: 15 }, 'Reloading a nearly empty gun sets off a blast around you', { keg: 1 }), deep: 1 },
  { ...st('Last Light', 70, [1.2, 1.15], 0x6b1d1d, 0, '+10% damage', { dmg: 10 }, 'The more health you are missing, the harder you hit, up to +75% damage', { last: 75 }), deep: 1 },
];
