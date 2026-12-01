# Firekeeper Hollow

![competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![rank](https://make.fun/badge/best-survival-game-20261130-2200/srakart28/firekeeper-hollow/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/srakart28/firekeeper-hollow/reward.svg)

An original survival game in hand-written vanilla JavaScript and canvas — no libraries, no build step, no network. You are the firekeeper of a pine hollow: **gather by day, build before dusk, and keep the campfire alive through the night**, because the wolf pack circles the edge of the firelight and is counting on it going out.

This is an entry in the [make.fun "Make the best survival game" bounty](https://make.fun/bounty/best-survival-game-20261130-2200).

## How to play

Serve the `game/` folder with any static file server (for example `node serve.ts` in this repository, then open http://localhost:8080) and play in a desktop browser. Everything runs offline from the game's own files.

- **W A S D / arrows** — walk the hollow. **Mouse** — aim your axe.
- **Click / SPACE** — swing: chop pines, mine boulders, pick brambles, fight wolves.
- **E** — feed the campfire a log. **F** — eat the best food in your pack (or click a food slot).
- **1 – 4** (or click the build cards) — build a **campfire** (5 wood, 3 stone), a **shelter** (12 wood, 6 stone), a **fence** (4 wood), or **cook** meat / berries at a lit fire.

## The run

- **A real day/night cycle** (170 seconds): morning and midday for gathering, a dusk warning, a night when the light shrinks to your fire, and a dawn report that tallies the run so far.
- **Health and hunger** are always on screen. Hunger drains faster in the dark; an empty belly drains health; a fed survivor mends in the firelight or by the shelter.
- **The camp visibly grows**: a stone-ringed campfire whose fuel burns down and whose light radius follows it, a log shelter that rises row by row, and fences the wolves must stop and chew through.
- **Wolves** stalk at night — they circle the firelight's edge with red eyes showing, lunge at anyone caught outside it, flee at dawn, and drop meat you can roast over the fire they feared.
- A **quest line** walks you through the first two days (gather, build, survive), then it's free survival: how many nights can you keep the fire?
- The HUD is drawn in the world's own wood-and-ember style: health/hunger bars, a campfire fuel gauge, a sun-and-moon day dial, a live minimap (red dots are wolves), an inventory hotbar and build cards that price every recipe against your pack.
- Sound is synthesised live with WebAudio — axe, stone, fire-side cooking, a growl in the dark — with no audio files.

## Layout

- `main.ts` — the hand-in program: surveys the entry against the gate's caps, copies `game/` and `screenshots/` to the output, and writes the dossier and a manifest.
- `game/` — the playable game. `game/src/` splits it by job: `world.js` (the seeded hollow and its painted ground), `systems.js` (clock, gathering, building, fire, hunger, wolf AI), `render.js` (the 2.5D painter and the firelight), `hud.js` (bars, dial, minimap, build cards), `screens.js` (title, dawn report, game over), `shots.js` (the deterministic screenshot scenes), `input.js`, `audio.js`, `state.js`, `config.js`, `random.js`, `main.js`.
- `screenshots/` — four real renders of the game itself, staged by `shots.js`: a morning gather, a shelter half-raised, the first night's wolves, and the dawn report over the finished camp.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
