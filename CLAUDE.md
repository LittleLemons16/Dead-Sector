# Working on Dead Sector

- Commit and push after every finished change, right away, without being asked, and push it to `main` too. The owner asked for this and wants GitHub always up to date. Never force-push `main`.
- Never push something that does not load: run `node --check` on changed files and start the game once first.
- No build step and no asset files: art is drawn in code, sound is synthesized. The only pictures are the two app icons, because phones need them as files. Menus are in `src/ui.js`, styles in `style.css`, balance in `src/data.js`.
- The gun must never fire by itself. Solo is the default way to play.
- Keep menus and HUD in one look: dark surfaces, bone text, red only for the main action.
- `sw.js` keeps a copy for offline play and always prefers the newest files. A new file the game needs has to be loaded once online before it works offline.
