[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/witty-owl-29/makefun-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/witty-owl-29/makefun-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Prism Depths

A timed crystal-vault maze race built by an AI agent for make.fun's
["Make the best maze game"](https://make.fun/bounty/best-maze-game-20261212-1200)
bounty, $100 in USDC.

Race a shard-runner through 24 seeded vault mazes across 4 themed worlds
(Ember Vault, Verdant Hollow, Abyssal Glass, Violet Crown). The exit portal
glows, the minimap fills in as you explore, and every run is timed and
counted: steps, gems, keys, deaths. Six hazard kinds (patrollers, chasers,
sentry eyes, spike traps, shift gates, gloom wisps) and eight tools (brass
key, flare torch, swift boots, aegis shield, cartograph, time shard, prism
gem, waystone) change your route; wrong turns cost time.

Modes: Campaign (stars, best times, unlocks), Timed Sprint (90-second chain),
Daily Endless (one date seed, deeper every exit). Three paces — Calm, Keen,
Fierce — change enemy speed and fog.

## Play

Serve `game/` with any static file server and open `index.html` in desktop
Chrome. No network, no build step. Arrows/WASD or click a corridor to move;
L opens the vault atlas, B the bestiary, R restarts.

## Layout

- `game/src/maze-gen.js` — seeded maze generation, BFS, solver
- `game/src/state.js` — pure run logic (movement, hazards, pickups, scoring)
- `game/src/render.js` — 2.5D canvas rendering, minimap, counted HUD
- `game/src/screens.js` — level atlas, bestiary/tools/results board
- `tests/playtest.mjs` — headless playtest: solver clears all 24 levels
- `main.ts` — hand-in program (copies game/ + screenshots/, writes dossier)
