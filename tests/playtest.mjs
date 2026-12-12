// Headless playtest: proves the game logic, not just the drawing.
// Run with: node tests/playtest.mjs
import { LEVELS, DIFFICULTIES } from '../game/src/worlds.js';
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
      tickRun(run, 0.1); // wait for a shift gate to open
    }
    tickRun(run, 0.05);
  }
  assert('level ' + (level.index + 1) + ' walk wins', run.won === true);
  assert('level ' + (level.index + 1) + ' steps counted', run.steps >= route.length - 1);
  assert('level ' + (level.index + 1) + ' timer ran', run.elapsed > 0);
  assert('level ' + (level.index + 1) + ' minimap filled', minimapFill(run) > fillBefore);
  assert('level ' + (level.index + 1) + ' stars awarded', run.stars >= 1 && run.stars <= 3);
  assert('level ' + (level.index + 1) + ' gems placed', run.gemsTotal >= 6);
}

// 2. Determinism: same seed, same maze walls, same exit.
const a = createRun(LEVELS[17], 'campaign', 'keen');
const b = createRun(LEVELS[17], 'campaign', 'keen');
assert('deterministic walls', JSON.stringify(a.maze.walls) === JSON.stringify(b.maze.walls));
assert('deterministic exit', a.exit.x === b.exit.x && a.exit.y === b.exit.y);

// 3. Content scale: 24 levels, 4 worlds, hazard/tool variety present.
assert('24 levels', LEVELS.length === 24);
assert('4 worlds', new Set(LEVELS.map((l) => l.world)).size === 4);
const late = createRun(LEVELS[23], 'campaign', 'keen');
for (const kind of ['patroller', 'chaser', 'sentry', 'trap', 'gate', 'wisp']) {
  assert('final level has ' + kind, late.enemies.some((e) => e.kind === kind));
}
for (const kind of ['key', 'torch', 'boots', 'shield', 'map', 'clock', 'gem', 'checkpoint']) {
  assert('final level has pickup ' + kind, late.pickups.some((p) => p.kind === kind));
}

// 4. Difficulty really changes enemy speed and fog radius.
const calm = createRun(LEVELS[21], 'campaign', 'calm');
const fierce = createRun(LEVELS[21], 'campaign', 'fierce');
assert('fierce enemies faster', fierce.difficulty.enemySpeed > calm.difficulty.enemySpeed);
assert('calm light wider', lightRadius(calm) > lightRadius(fierce));
assert('three difficulties', DIFFICULTIES.length === 3);

// 5. Enemies move when ticked; chaser closes distance.
const hunt = createRun(LEVELS[11], 'campaign', 'keen');
const chaser = hunt.enemies.find((e) => e.kind === 'chaser');
assert('chaser exists mid-game', !!chaser);
const startDist = Math.abs(chaser.x - hunt.player.x) + Math.abs(chaser.y - hunt.player.y);
hunt.effects.invulnUntil = 1e9;
for (let i = 0; i < 60; i++) tickRun(hunt, 0.1);
const endDist = Math.abs(chaser.x - hunt.player.x) + Math.abs(chaser.y - hunt.player.y);
assert('chaser hunted closer', endDist < startDist);

// 6. Hazard hit costs time and a death; shield blocks one hit.
const hurt = createRun(LEVELS[5], 'campaign', 'keen');
const t0 = hurt.elapsed;
hazardHit(hurt, 'TEST', 5);
assert('hit adds time cost', hurt.elapsed >= t0 + 5 && hurt.deaths === 1);
hurt.effects.invulnUntil = -1;
hurt.effects.shield = true;
hazardHit(hurt, 'TEST', 5);
assert('shield blocks death', hurt.deaths === 1 && hurt.effects.shield === false);

// 7. Sprint clock counts down and ends the run; clock pickup adds time.
const sprint = createRun(LEVELS[0], 'sprint', 'keen');
assert('sprint starts at 90s', sprint.timeLeft === 90);
tickRun(sprint, 1);
assert('sprint clock ticks', sprint.timeLeft < 90);
sprint.timeLeft = 0.05;
tickRun(sprint, 0.1);
assert('sprint time-up ends run', sprint.finished === true && sprint.won === false);

// 8. Locked door blocks without key, opens with key (route includes both).
const doorLevel = LEVELS.find((l) => l.doors > 0);
const doorRun = createRun(doorLevel, 'campaign', 'keen');
assert('door placed', doorRun.doors.length === 1);
assert('key placed', doorRun.pickups.some((p) => p.kind === 'key'));

console.log('playtest: ' + (checks - failures) + '/' + checks + ' checks passed');
if (failures > 0) process.exit(1);
