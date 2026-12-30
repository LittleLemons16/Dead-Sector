# Dead Sector

A top-down zombie shooter that runs in the browser on phone, PC and controller. All art is drawn in code, and the sounds are real recordings kept inside one code file, so there is no build step, and the only picture files are the app icons.

## What is in it

- Three soldiers (assault, medic, heavy) who level up in the middle of the fight, each with 21 skills and four abilities. You carry two abilities at a time. Play solo, bring the other two as AI squadmates, or play with up to three friends online.
- 22 missions, each with its own fixed layout and one clear main road, over five places (a city, a snowed-in forest, a lab, a flooded harbour and an army field hospital): hold out, escort, purge nests, escape, rescue survivors and seven boss fights, one of them against something the size of a house. Every mission ends with a boss. Plus a daily mission and endless waves with perks.
- Supply drops to fight over in the middle of a mission, and power-ups that big infected drop.
- Ammo is bought with credits, one stock for each kind of gun: tap an equipped gun in Loadout to buy more. All of it comes with you, and buying more in a mission costs the same. Sidearms never run out.
- 88 guns in eight kinds and six rarity tiers, plus Redline versions (they and Relic gear start at level 35, on any difficulty) and a Black version of every gun and armour set, the best gear in the game, that only comes from Black Strongboxes, with 21 special effects that can roll on them. Kills with a kind of gun raise your mastery of it.
- A Collection with every gun in every rarity and version, its numbers and where to get it. Strongboxes show their odds.
- Weapons and armour come only from strongboxes, one item in each. There are nine kinds, from Steel to Black. The boss at the end of a mission drops them, and the shop sells only Molybdenum and Iridium, at a high price that grows with your level. Harder missions drop more.
- Eight premium guns in the shop, for credits only, from level 35. They cost millions, level up with you, and each has its own model, sound and shots.
- 105 pieces of armour in 21 sets, with bonuses for wearing three or five of a set. Six sets start at level 50 and change how you play: fire that spreads, a turret that walks with you, lightning, frost, a blast when you reload, and one that hits harder the closer you are to going down. There are also 16 armour effects.
- 10 grenades, 9 turrets and 9 kinds of ammunition, all unlocked by playing.
- Each class is its own soldier, starting at level 1 with their own missions, credits, scrap and ammo. Only the stash of gear is shared.
- Sixteen kinds of infected, some of which grab you, play dead, shield the others or throw them at you. Groups of them wait in the rooms until they see you, hear you or get shot. Med packs are rare. Some are marked with a trait: swift, thick, mending or volatile.
- Endless waves that get harder every time, with surprises: lights out, only runners, double credits and more. A boss comes every ten waves, and every five waves you pick a small upgrade. After each boss you leave with everything, or stay for more and risk half of it.
- Six boss rarities, from Standard to Relic. Rarer bosses start to turn up at higher levels, are tougher and drop better strongboxes.
- Boss rush: all seven bosses, one after another. The strongbox gets better the further you get.
- A leaderboard for people who are logged in: best endless wave, fastest boss rush and fastest kill of each boss.
- Goals and contracts that pay credits and scrap, a guide to every infected, and your records.
- Five difficulties, from Normal to Zero Hour. Nightmare and up open at level 35 and are the only place Black Strongboxes drop. There, some infected have changed: flayed, ashen, spined or thorned, with more health and harder hits. The harder ones add random twists such as blackout or frenzy, and the top two have gear found nowhere else. Soldiers go to level 100.
- Ammo has its own price for every gun: cheap for guns that fire fast, more for slow guns and for rarer ones.
- Special guns (fire, lightning, beams, saws, plasma) only turn up from level 36, and rarely. The better any gun is, the later it turns up: the very best ones not before level 60 to 73.
- Upgrades: every gun and every piece of armour has four slots and a grade from 1 to 10. Pay credits to fit an upgrade in a slot (11 kinds for guns, 11 for armour) and level it up as far as the grade allows. Any upgrade can be reset for half its price, so the slot can take another. Rare cores open a fifth slot, raise the grade to 12 or add damage. Spending on upgrades earns rewards.
- Three contracts at a time, and a weekly event with its own rule.
- Three daily jobs that pay a strongbox together, with a much better one every seventh day you finish. Days off cost nothing.
- Twenty ranks after level 100, each with a strongbox and a little more damage and health.
- Eight gun camos, earned by kills with that gun, from 500 up to 25,000.
- A short training for new players, also under Settings, Controls.
- Music played by real instruments: quiet while you explore, heavy when a horde closes in, and its own piece for bosses.
- No real-money purchases, no timers. Strongboxes open instantly.

## Controls

| | Touch | Keyboard and mouse | Controller |
|---|---|---|---|
| Move | Left thumb | WASD | Left stick |
| Aim and fire | Right thumb, push further to fire | Mouse, left button | Right stick, right trigger |
| Abilities | The two buttons next to the right thumb | Space, Shift | A, B |
| Grenade | Grenade button | G or right button | RB |
| Turret | Turret button | T | LB |
| Swap, reload | Tap the gun, tap the ammo | Q, R | Y, X |
| Squad: hold or follow | Squad button | X | D-pad right |
| Pause | Pause button | Esc | Start |

## Running it

Serve the folder with any static file server and open `index.html`, for example `python3 -m http.server`. It needs a browser with WebGL 2.

## Playing together

Up to four players. One makes a room (Play together on the first screen, or Friends on the Deploy page) and sends the link or reads out the five-character code. The host picks the mission. Everyone keeps their own loot, XP and stars. If you go down, a friend stands next to you to bring you back; the mission only fails when everyone is down.

The players' devices connect straight to each other. PeerJS's free public service only introduces them, using random IDs, and public STUN servers help them find a path. Some mobile networks block direct connections; Wi-Fi usually fixes it. The addresses are in `src/config.js`. The host's device runs the infected, so the mission stops if the host leaves.

## Saving and accounts

Settings has a left-handed layout, button size, vibration, brightness and more. On the website, the browser can install the game to the home screen, and it then also works offline.

The game saves by itself after every change, and every few seconds during a mission. If a mission is cut short, the loot is kept. With an account, the save also goes online so it can be played on any device.

Accounts use the free tier of Firebase. They are switched on. To use a project of your own: make a Firebase project, turn on Email/Password under Authentication, create a Firestore database, paste `firestore.rules` into its Rules tab, and put the web app's `apiKey` and `projectId` in `src/config.js`. Both values are public by design; the rules keep each save private to its owner. With `src/config.js` left empty, the game saves on the device only and shows no login.

## Where things are

| File | Holds |
|---|---|
| `index.html`, `style.css` | Page, HUD markup and all styles |
| `src/main.js` | Boot, frame loop, automatic resolution |
| `src/data.js` | First guns, effects, gadgets, skills, infected, missions, perks: tune the game here |
| `src/arsenal.js` | More guns, gun builds, ammunition and armour sets |
| `src/game.js` | Soldiers, shooting, abilities, turrets, squad AI, drawing |
| `src/horde.js` | Infected behaviour, bosses, damage |
| `src/bench.js` | The upgrade screen for guns and armour |
| `src/ground.js` | Weeds, leaves, paper, tracks, cracks, drains and rugs on every floor |
| `src/life.js` | Crows, rats and things in the wind; only for looks |
| `src/recordings.js` | The recorded sounds, as text. Where they come from and their licences are at the top of the file |
| `src/drowned.js` | The Reeler and the Dredger |
| `src/mission.js` | Objectives, spawn pacing, endless waves, loot, rewards |
| `src/contracts.js` | Contracts, the daily jobs and the weekly event |
| `src/camo.js` | Gun camos |
| `src/tune.js` | Measured strength of every gun, and the level it turns up at |
| `src/training.js` | The training for new players, step by step |
| `src/score.js` | The music, as text, with its credits at the top |
| `src/giants.js` | The Bulwark, the Matron and the Undertow |
| `src/rescue.js`, `src/events.js` | Survivors; supply drops and power-ups |
| `src/art.js`, `src/aerial.js`, `src/gallery.js` | The pictures in the menus: scenes built from the game's 3D models, and each map seen from the air |
| `src/places.js`, `src/landmarks.js` | One hand-planned map per mission, and its big set pieces |
| `src/moments.js` | A boss walking in, the results screen, and opening strongboxes |
| `src/range.js` | The firing range: try any gun in any version, for free |
| `src/map.js`, `src/zones.js`, `src/docks.js`, `src/props.js` | Map generation, pathfinding, scenery |
| `src/gl.js`, `src/shaders.js` | Renderer, lighting and shadows |
| `src/mesh.js`, `src/models.js`, `src/guns3d.js`, `src/guns3d2.js`, `src/assets.js` | Models and the sprite atlas made from them |
| `src/soldier.js` | The three soldiers: armour, helmets, gloves, boots, poses |
| `src/items.js` | Loot rolls, stats, upgrades, saving |
| `src/link.js`, `src/coop.js` | Co-op: connecting the players; keeping their games in step |
| `src/rush.js`, `src/kits.js` | Boss rush and the endless choice, and what the level 50 and up sets do |
| `src/board.js` | The leaderboard page |
| `src/cloud.js`, `src/config.js`, `firestore.rules` | Accounts, the online save and the leaderboard |
| `src/ui.js`, `src/icons.js`, `src/input.js` | Menus, HUD, icons, controls |
| `src/audio.js`, `src/fx.js` | Sound, music, particles |
| `app.webmanifest`, `sw.js`, `icon-*.png` | Home screen install and offline play |
