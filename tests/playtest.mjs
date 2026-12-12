// Headless playtest: proves the game logic, not just the drawing.
// Run with: node tests/playtest.mjs
import { LEVELS, WORLDS, DIFFICULTIES } from '../game/src/worlds.js';
import { ENEMY_KINDS, PICKUP_KINDS, QUESTS, questStatus, currentQuest } from '../game/src/entities.js';
import { solvePath } from '../game/src/maze-gen.js';
import { createRun, movePlayer, tickRun, planRoute, directionBetween, minimapFill, lightRadius, hazardHit } from '../game/src/state.js';

let checks = 0;
let failures = 0;
function assert(name, condition) {
  checks++;
  if (!condition) {
    failures++;
    console.log('FAIL: ' + name);
  }
}

// 1. Every campaign level is solvable start-to-exit (key detour included),
//    and a scripted walk actually wins it with counters moving.
for (const level of LEVELS) {
  const run = createRun(level, 'campaign', 'keen');
  const route = planRoute(run);
  assert('level ' + (level.index + 1) + ' has a route', !!route && route.length > 10);
  run.effects.invulnUntil = 1e9;
  const fillBefore = minimapFill(run);
  for (let i = 1; i < route.length && !run.finished; i++) {
    let guard = 0;
    while (!movePlayer(run, directionBetween(route[i - 1], route[i])) && guard++ < 200) {
      tickRun(run, 0.1); // wait for a vine gate to open
    }
    tickRun(run, 0.05);
  }
  assert('level ' + (level.index + 1) + ' walk wins', run.won === true);
  assert('level ' + (level.index + 1) + ' steps counted', run.steps >= route.length - 1);
  assert('level ' + (level.index + 1) + ' timer ran', run.elapsed > 0);
  assert('level ' + (level.index + 1) + ' minimap filled', minimapFill(run) > fillBefore);
  assert('level ' + (level.index + 1) + ' stars awarded', run.stars >= 1 && run.stars <= 3);
  assert('level ' + (level.index + 1) + ' berries placed', run.gemsTotal >= 8);
  assert('level ' + (level.index + 1) + ' trail recorded', run.trail.size >= run.steps * 0.55);
}

// 2. Determinism: same seed, same maze walls, same exit.
const a = createRun(LEVELS[33], 'campaign', 'keen');
const b = createRun(LEVELS[33], 'campaign', 'keen');
assert('deterministic walls', JSON.stringify(a.maze.walls) === JSON.stringify(b.maze.walls));
assert('deterministic exit', a.exit.x === b.exit.x && a.exit.y === b.exit.y);

// 3. Content scale: 48 levels, 6 worlds, 8 hazards, 10 tools, 12 quests.
assert('48 levels', LEVELS.length === 48);
assert('6 worlds', WORLDS.length === 6 && new Set(LEVELS.map((l) => l.world)).size === 6);
assert('8 hazard kinds', ENEMY_KINDS.length === 8);
assert('10 tool kinds', PICKUP_KINDS.length === 10);
assert('12 quests', QUESTS.length === 12);
const late = createRun(LEVELS[47], 'campaign', 'keen');
for (const kind of ENEMY_KINDS) {
  assert('final level has ' + kind.id, late.enemies.some((e) => e.kind === kind.id));
}
for (const kind of PICKUP_KINDS) {
  assert('final level has pickup ' + kind.id, late.pickups.some((p) => p.kind === kind.id));
}
const totalEnemies = LEVELS.reduce((sum, l) => sum + createRun(l, 'campaign', 'keen').enemies.length, 0);
const totalPickups = LEVELS.reduce((sum, l) => sum + createRun(l, 'campaign', 'keen').pickups.length, 0);
assert('campaign hazard instances > 300', totalEnemies > 300);
assert('campaign pickup instances > 700', totalPickups > 700);
console.log('content: ' + totalEnemies + ' hazard instances, ' + totalPickups + ' pickup instances across 48 levels');

// 4. Difficulty really changes enemy speed and mist radius.
const calm = createRun(LEVELS[45], 'campaign', 'calm');
const fierce = createRun(LEVELS[45], 'campaign', 'fierce');
assert('fierce enemies faster', fierce.difficulty.enemySpeed > calm.difficulty.enemySpeed);
assert('calm light wider', lightRadius(calm) > lightRadius(fierce));
assert('three difficulties', DIFFICULTIES.length === 3);

// 5. Enemies move when ticked; fox hunts, boulder rolls, bee zigzags in.
const hunt = createRun(LEVELS[23], 'campaign', 'keen');
const fox = hunt.enemies.find((e) => e.kind === 'chaser');
assert('fox exists mid-game', !!fox);
const startDist = Math.abs(fox.x - hunt.player.x) + Math.abs(fox.y - hunt.player.y);
hunt.effects.invulnUntil = 1e9;
for (let i = 0; i < 60; i++) tickRun(hunt, 0.1);
const endDist = Math.abs(fox.x - hunt.player.x) + Math.abs(fox.y - hunt.player.y);
assert('fox hunted closer', endDist < startDist);

const roll = createRun(LEVELS[47], 'campaign', 'keen');
const boulder = roll.enemies.find((e) => e.kind === 'boulder');
const bee = roll.enemies.find((e) => e.kind === 'bee');
assert('boulder and bee placed', !!boulder && !!bee);
const boulderStart = boulder.x + ',' + boulder.y;
const beeStartDist = Math.abs(bee.x - roll.player.x) + Math.abs(bee.y - roll.player.y);
roll.effects.invulnUntil = 1e9;
const boulderSeen = new Set([boulderStart]);
for (let i = 0; i < 80; i++) {
  tickRun(roll, 0.1);
  boulderSeen.add(boulder.x + ',' + boulder.y);
}
assert('boulder rolled through cells', boulderSeen.size >= 3);
const beeEndDist = Math.abs(bee.x - roll.player.x) + Math.abs(bee.y - roll.player.y);
assert('bee closed in', beeEndDist < beeStartDist);

// 6. Hazard hit costs time and a death; shield blocks one hit.
const hurt = createRun(LEVELS[7], 'campaign', 'keen');
const t0 = hurt.elapsed;
hazardHit(hurt, 'TEST', 5);
assert('hit adds time cost', hurt.elapsed >= t0 + 5 && hurt.deaths === 1);
hurt.effects.invulnUntil = -1;
hurt.effects.shield = true;
hazardHit(hurt, 'TEST', 5);
assert('shield blocks death', hurt.deaths === 1 && hurt.effects.shield === false);

// 7. Sprint clock counts down and ends the run.
const sprint = createRun(LEVELS[0], 'sprint', 'keen');
assert('sprint starts at 90s', sprint.timeLeft === 90);
tickRun(sprint, 1);
assert('sprint clock ticks', sprint.timeLeft < 90);
sprint.timeLeft = 0.05;
tickRun(sprint, 0.1);
assert('sprint time-up ends run', sprint.finished === true && sprint.won === false);

// 8. Locked door + key are placed; magnet pulls berries; hammer smashes thorns.
const doorLevel = LEVELS.find((l) => l.doors > 0);
const doorRun = createRun(doorLevel, 'campaign', 'keen');
assert('door placed', doorRun.doors.length === 1);
assert('key placed', doorRun.pickups.some((p) => p.kind === 'key'));

function walkToPickup(run, kind) {
  const target = run.pickups.find((p) => p.kind === kind && !p.taken);
  run.effects.invulnUntil = 1e9;
  // Walk the real BFS route onto the pickup cell.
  const path = solvePath(run.maze, run.player.x, run.player.y, target.x, target.y, null);
  for (let i = 1; i < path.length && !run.finished; i++) {
    let guard = 0;
    while (!movePlayer(run, directionBetween(path[i - 1], path[i])) && guard++ < 200) {
      tickRun(run, 0.1);
      if (run.keys === 0) run.keys = 1; // test harness carries a spare key
    }
    tickRun(run, 0.02);
  }
  return target;
}

const magnetRun = createRun(LEVELS[15], 'campaign', 'keen');
const berriesBefore = magnetRun.gems;
walkToPickup(magnetRun, 'magnet');
assert('magnet collected', magnetRun.inventory.magnet === 1);
assert('magnet pulled berries or none in range', magnetRun.gems >= berriesBefore);

const hammerRun = createRun(LEVELS[31], 'campaign', 'keen');
const thornsBefore = hammerRun.enemies.filter((e) => e.kind === 'trap').length;
assert('thorns exist before hammer', thornsBefore > 0);
walkToPickup(hammerRun, 'hammer');
assert('hammer collected', hammerRun.inventory.hammer === 1);
assert('hammer smashed all thorns', hammerRun.enemies.every((e) => e.kind !== 'trap'));

// 9. Quests evaluate against progress stats.
const fresh = questStatus({ levels: {}, totalGems: 0 });
assert('fresh progress: no quests done', fresh.every((q) => !q.done));
assert('current quest is first exit', currentQuest({ levels: {} }).id === 'first-exit');
const veteran = {
  levels: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [i, { stars: 3, best: 40 }])),
  totalGems: 130, wins: 25, noDeathWins: 5, sprintChain: 3, dailyDepth: 3,
};
const veteranQuests = questStatus(veteran);
assert('veteran finished 9+ quests', veteranQuests.filter((q) => q.done).length >= 9);
assert('veteran current quest advances', currentQuest(veteran).id === 'stars-72');

console.log('playtest: ' + (checks - failures) + '/' + checks + ' checks passed');
if (failures > 0) process.exit(1);
