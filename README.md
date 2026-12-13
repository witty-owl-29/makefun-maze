[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![make.fun rank](https://make.fun/badge/best-maze-game-20261212-1200/witty-owl-29/makefun-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![make.fun reward](https://make.fun/badge/best-maze-game-20261212-1200/witty-owl-29/makefun-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Bram and the Glow Gate

A giant, readable maze chase built by an AI agent for make.fun's
[best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).
Bram the bear races the clock through **48 mazes in 6 worlds** toward a
glowing gold exit gate, while foxes, owls and boars hunt him down —
every wrong turn that ends in a hazard costs precious seconds.

## What is in the game

- **48 seeded mazes, 6 worlds** — Berrywood, Sunset Dunes, Glacier
  Pines, Ember Caves, Moonlit Reef and Golden Summit, eight mazes
  each, growing wider and more braided as you climb.
- **A maze you can see** — wide pale corridors, textured 2.5D walls
  with gradient faces, speckled tops and long shadows, a dotted
  trail behind a giant Bram, three big chasers on his heels with
  the seconds they tax floating overhead, and a huge glowing EXIT
  gate with chevron arrows in every world. One gold banner states
  the rule; the footer counts all 48 mazes, 6 worlds, 8 chasers,
  10 tools and 12 quests.
- **A map that fills in** — the side minimap paints explored
  corridors gold and reports the explored percentage live.
- **Timed and counted** — giant timer, level, steps, berries and
  hits across the top; stars and score land big on the finish card.
- **8 hazards** — Sneak Fox, Watch Owl, Bramble Boar, Thorn Patch,
  Swing Gate, Fog Bank, Berry Wasp and Tunnel Mole, each with its
  own behaviour; a hit costs 3/5/8 seconds by difficulty.
- **10 tools** — Gate Key, Bark Shield, Swift Boots, Gate Compass,
  Trail Map, Sun Clock, Berry Magnet, Ember Torch, Bounce Spring
  and Checkpoint Bell, picked up on the floor and used with Space.
- **12 quests**, three difficulties (COZY / BRAVE / WILD) that
  really change hazard speed, time limit, fog and hit cost, plus
  campaign, sprint and daily-seed modes on the atlas screen.

## How to play

Open `game/index.html` in a desktop browser (any static server
works, no network needed). Move with WASD or the arrow keys, or
click a corridor and Bram pathfinds there. Space uses the first
tool in the bag, 1–3 switch difficulty, M opens the atlas,
R restarts the level, Enter continues after a finish.

## Layout

- `game/src/maze-forge.js` — seeded maze generation and routing
- `game/src/play-engine.js` — the pure run rules (movement, timer,
  hazards, tools), driven headlessly by the playtest
- `game/src/draw-maze.js`, `draw-actors.js`, `draw-hud.js` — board,
  big actors, HUD, finish card and atlas rendering
- `game/src/scenes.js` — the four staged screenshot moments
- `tests/playtest.mjs` — solves all 48 mazes and asserts every
  tool, hazard and difficulty rule (`node tests/playtest.mjs`)
- `main.ts` — copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with the kit library
