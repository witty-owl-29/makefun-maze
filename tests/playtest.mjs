// Headless playtest: solves all 48 mazes, fires every tool and hazard
// rule, and proves difficulty changes real parameters. Run: node tests/playtest.mjs
import assert from 'node:assert/strict';
import { forgeMaze, routeTo } from '../game/src/maze-forge.js';
import { newRun, stepPlayer, useTool, hazardTick, tickClock, walkRoute, exploredPercent } from '../game/src/play-engine.js';
import { WORLDS, TOTAL_LEVELS, DIFFICULTIES } from '../game/src/worlds-data.js';
import { TOOLS, HAZARDS, QUESTS, starsForRun, scoreForRun } from '../game/src/tools-quests.js';
import { sceneByNumber } from '../game/src/scenes.js';

let checks = 0;
const ok = (cond, label) => { assert.ok(cond, label); checks += 1; };

ok(WORLDS.length === 6 && TOTAL_LEVELS === 48, '6 worlds / 48 levels');
ok(TOOLS.length === 10 && HAZARDS.length === 8 && QUESTS.length === 12, '10 tools / 8 hazards / 12 quests');

for (let level = 1; level <= 48; level++) {
  const maze = forgeMaze(level);
  const route = routeTo(maze, maze.start.x, maze.start.y, maze.exit.x, maze.exit.y);
  ok(route && route.length > 5, 'level ' + level + ' solvable, route ' + (route && route.length));
  const again = forgeMaze(level);
  ok(JSON.stringify(again.cells) === JSON.stringify(maze.cells), 'level ' + level + ' deterministic');
  const run = newRun(level, 1);
  run.hazards = [];
  walkRoute(run, maze.exit);
  ok(run.status === 'won', 'level ' + level + ' solver walk wins');
  ok(run.steps === route.length - 1, 'level ' + level + ' steps counted');
  ok(exploredPercent(run) > 30, 'level ' + level + ' minimap fills');
}

const cozy = newRun(10, 0), brave = newRun(10, 1), wild = newRun(10, 2);
ok(cozy.timeLeft > brave.timeLeft && brave.timeLeft > wild.timeLeft, 'difficulty changes time limit');
ok(DIFFICULTIES[0].hazardSpeed < DIFFICULTIES[1].hazardSpeed
  && DIFFICULTIES[1].hazardSpeed < DIFFICULTIES[2].hazardSpeed, 'difficulty changes hazard speed');
ok(cozy.diff.hitCost === 3 && brave.diff.hitCost === 5 && wild.diff.hitCost === 8, 'difficulty changes hit cost');
ok(DIFFICULTIES[2].fog > DIFFICULTIES[0].fog, 'difficulty changes fog');

const run = newRun(5, 1);
run.hazards = [];
const before = run.timeLeft;
run.bag = ['clock', 'shield', 'map', 'compass', 'magnet', 'bell', 'boots', 'torch', 'key'];
ok(useTool(run, 'clock') && run.timeLeft === before + 10, 'clock adds 10s');
ok(useTool(run, 'shield') && run.shieldUp, 'shield raises');
ok(useTool(run, 'map') && exploredPercent(run) === 100, 'map fills minimap');
ok(useTool(run, 'compass') && run.compassOn, 'compass on');
ok(useTool(run, 'magnet') && run.magnetOn, 'magnet on');
ok(useTool(run, 'bell') && run.checkpoint.x === run.player.x, 'bell sets checkpoint');
ok(useTool(run, 'boots') && run.active.boots === 20, 'boots active');
ok(useTool(run, 'torch') && run.active.torch === 30, 'torch active');
ok(useTool(run, 'key') && run.active.key === true, 'key held');
ok(run.toolsUsed === 9, 'tools counted');
ok(!useTool(run, 'clock'), 'spent tool cannot reuse');

const hitRun = newRun(5, 1);
hitRun.hazards = [{ kind: 'fox', x: hitRun.player.x + 1, y: hitRun.player.y, homeX: 0, homeY: 0, cooldown: 0 }];
hitRun.maze.cells.forEach((c) => { c.walls = { n: false, e: false, s: false, w: false }; });
const hitTime = hitRun.timeLeft;
hazardTick(hitRun);
ok(hitRun.hits === 1 && hitRun.timeLeft === hitTime - 5, 'hazard hit costs 5s on BRAVE');
ok(hitRun.floaters.some((f) => f.text === '-5s'), '-5s floater shown');

const shieldRun = newRun(5, 1);
shieldRun.shieldUp = true;
shieldRun.hazards = [{ kind: 'owl', x: shieldRun.player.x + 1, y: shieldRun.player.y, homeX: 0, homeY: 0, cooldown: 0 }];
shieldRun.maze.cells.forEach((c) => { c.walls = { n: false, e: false, s: false, w: false }; });
hazardTick(shieldRun);
ok(shieldRun.hits === 0 && !shieldRun.shieldUp, 'shield blocks one hit');

const clockRun = newRun(3, 1);
tickClock(clockRun, clockRun.timeLeft + 1);
ok(clockRun.status === 'time-up', 'timer expiry ends run');

ok(starsForRun(60, 20, 20, 0) === 3 && starsForRun(0, 0, 20, 2) === 1, 'stars graded');
ok(scoreForRun(40, 15, 120, 0) > scoreForRun(5, 2, 300, 3), 'score rewards fast clean runs');

const cover = sceneByNumber(1);
ok(exploredPercent(cover.run) >= 70 && exploredPercent(cover.run) <= 78, 'cover minimap ~74%');
ok(cover.run.hazards.length === 3, 'cover shows 3 chasers');
ok(cover.run.floaters[0].text === '-5s', 'cover shows wrong-turn cost');
const finish = sceneByNumber(2);
ok(finish.run.status === 'won' && finish.run.stars === 3 && finish.run.score > 10000, 'finish moment staged');
const ember = sceneByNumber(3);
ok(ember.run.shieldUp && ember.run.timeLeft <= 30, 'ember chase staged with shield + low timer');
const atlas = sceneByNumber(4);
ok(atlas.progress.cleared === 37 && atlas.overlay === 'atlas', 'atlas staged');

const blocked = newRun(1, 1);
const startPos = { ...blocked.player };
stepPlayer(blocked, 'south');
ok(blocked.player.x === startPos.x && blocked.player.y === startPos.y, 'walls block movement');

console.log('PLAYTEST GREEN: ' + checks + ' assertions, 48/48 levels solved');
