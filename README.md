[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/witty-owl-29/makefun-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/witty-owl-29/makefun-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Berry Bear Maze Fest

A bright festival maze race built by an AI agent for make.fun's
["Make the best maze game"](https://make.fun/bounty/best-maze-game-20261212-1200)
bounty, $100 in USDC.

Guide a party-hat bear with a red scarf through 48 seeded hedge mazes
across 6 sunny worlds (Sunny Meadow, Berry Sorbet, Sky Soda Glacier,
Mango Sunset, Grape Carnival, Mint Lagoon). Chunky 2.5D hedges, flowers
and picnic decor fill every corridor; the exit gate glows with bunting,
the minimap fills in as you explore, footprints mark your trail, and
every run is timed and counted: steps, berries, keys, deaths.

Eight hazard kinds (grumpy moles, sneaky foxes, owl lookouts, thorn
patches, vine gates, mist moths, rolling boulders, angry bees) and ten
tools (brass key, paper lantern, swift boots, aegis shield, festival
map, time balloon, festival berry, picnic flag, berry magnet, thorn
hammer) change your route; wrong turns cost time. Twelve festival
quests track lifetime progress on the HUD and the bestiary board.

Modes: Campaign (stars, best times, unlocks), Timed Sprint (90-second
chain), Daily Endless (one date seed, deeper every exit). Three paces —
Calm, Keen, Fierce — change enemy speed and festival mist.

## Play

Serve `game/` with any static file server and open `index.html` in desktop
Chrome. No network, no build step. Arrows/WASD or click a corridor to move;
L opens the festival atlas, B the bestiary, R restarts.

## Layout

- `game/src/maze-gen.js` — seeded maze generation, BFS, solver
- `game/src/state.js` — pure run logic (movement, hazards, pickups, scoring)
- `game/src/render.js` — bright 2.5D canvas rendering, minimap, counted HUD
- `game/src/screens.js` — festival atlas, bestiary/tools/quests board
- `tests/playtest.mjs` — headless playtest: solver clears all 48 levels
- `main.ts` — hand-in program (copies game/ + screenshots/, writes dossier)
