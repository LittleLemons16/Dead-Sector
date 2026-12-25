# Dead Sector

A top-down zombie shooter that runs in the browser on phone, PC and controller. All art is drawn in code and all sound is synthesized, so there are no asset files and no build step.

## What is in it

- Three soldiers (assault, medic, heavy), each with their own skill tree and two abilities. Play solo, or bring the other two as AI squadmates.
- 12 missions over three maps: hold out, escort, purge nests, escape and three boss fights. Plus a daily mission and endless waves with perks.
- 18 guns in six rarity tiers, with 15 special effects that can roll on them, plus armour, grenades, turrets, upgrades and rerolls.
- Nine kinds of infected that flank, break walls and wake up to noise.
- Normal, Hard and Nightmare. The harder ones add random twists such as blackout or acid rain.
- No real-money purchases, no timers. Crates open instantly.

## Controls

| | Touch | Keyboard and mouse | Controller |
|---|---|---|---|
| Move | Left thumb | WASD | Left stick |
| Aim and fire | Right thumb, push further to fire | Mouse, left button | Right stick, right trigger |
| Ability | Red button | Space | A |
| Grenade | Grenade button | G or right button | RB |
| Turret | Turret button | T | LB |
| Swap, reload | Tap the gun, tap the ammo | Q, R | Y, X |
| Pause | Pause button | Esc | Start |

## Running it

Serve the folder with any static file server and open `index.html`, for example `python3 -m http.server`. It needs a browser with WebGL 2.

## Where things are

| File | Holds |
|---|---|
| `index.html`, `style.css` | Page, HUD markup and all styles |
| `src/main.js` | Boot, frame loop, automatic resolution |
| `src/data.js` | Guns, armour, skills, infected, missions, perks: tune the game here |
| `src/game.js` | Soldiers, shooting, abilities, turrets, squad AI, drawing |
| `src/horde.js` | Infected behaviour, bosses, damage |
| `src/mission.js` | Objectives, spawn pacing, endless waves, loot, rewards |
| `src/map.js`, `src/props.js` | Map generation, pathfinding, scenery |
| `src/gl.js`, `src/shaders.js` | Renderer, lighting and shadows |
| `src/mesh.js`, `src/models.js`, `src/guns3d.js`, `src/assets.js` | Models and the sprite atlas made from them |
| `src/items.js` | Loot rolls, stats, upgrades, saving |
| `src/ui.js`, `src/icons.js`, `src/input.js` | Menus, HUD, icons, controls |
| `src/audio.js`, `src/fx.js` | Sound, music, particles |
