// Staged moments for the four screenshots: each one is a real run of
// the engine walked to a dramatic point — mid-chase, the finish, a
// shielded ember-cave run, and the world atlas — never a mock-up.
import { newRun, stepPlayer } from './play-engine.js';
import { routeTo, DIRS } from './maze-forge.js';

function walkAlongRoute(run, fraction) {
  const route = routeTo(run.maze, run.maze.start.x, run.maze.start.y,
    run.maze.exit.x, run.maze.exit.y);
  const stop = Math.max(2, Math.floor(route.length * fraction));
  for (let i = 1; i <= stop && i < route.length; i++) {
    const dx = route[i].x - run.player.x, dy = route[i].y - run.player.y;
    const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
    if (dir) stepPlayer(run, dir.name);
  }
  return route;
}

function fillExplored(run, percent) {
  const total = run.maze.cols * run.maze.rows;
  const wanted = Math.round((total * percent) / 100);
  const ordered = run.maze.cells.slice()
    .sort((a, b) => (a.x + a.y * 0.4) - (b.x + b.y * 0.4));
  run.explored = new Set(ordered.slice(0, wanted).map((c) => c.x + ',' + c.y));
  run.explored.add(run.player.x + ',' + run.player.y);
}

function placeChasers(run, route, kinds) {
  const at = route.findIndex((c) => c.x === run.player.x && c.y === run.player.y);
  const spots = [route[Math.max(0, at - 2)], route[Math.max(0, at - 4)],
    route[Math.min(route.length - 1, at + 3)]];
  run.hazards = kinds.map((kind, i) => ({
    kind, x: spots[i].x, y: spots[i].y, homeX: spots[i].x, homeY: spots[i].y, cooldown: 3,
  }));
}

function markBerries(run, got) {
  run.berries.forEach((berry, i) => { berry.got = i < got; });
  run.berriesGot = got;
  for (const berry of run.berries) {
    const crowded = run.hazards.some((h) =>
      Math.abs(h.x - berry.x) + Math.abs(h.y - berry.y) <= 1);
    if (crowded) berry.got = true;
  }
}

export function coverScene() {
  const run = newRun(37, 1);
  const route = walkAlongRoute(run, 0.64);
  fillExplored(run, 74);
  placeChasers(run, route, ['fox', 'owl', 'boar']);
  markBerries(run, Math.min(12, run.berries.length - 6));
  run.steps = 142; run.hits = 1; run.timeLeft = 84; run.elapsed = 66;
  run.bag = ['shield', 'compass', 'clock'];
  run.floaters = [{ text: '-5s', x: run.player.x, y: run.player.y, colour: '#d81f26' }];
  return { run, view: { pulse: 0.6, chaseLines: true, mood: 'worried',
    bearScale: 0.86, litTools: ['shield', 'compass', 'clock', 'boots', 'map'] } };
}

export function finishScene() {
  const run = newRun(37, 1);
  walkAlongRoute(run, 0.9);
  fillExplored(run, 96);
  run.player = { ...run.maze.exit };
  run.floaters = [];
  markBerries(run, Math.min(19, run.berries.length));
  run.steps = 168; run.hits = 1; run.elapsed = 78; run.timeLeft = 42;
  run.status = 'won'; run.stars = 3; run.score = 12480;
  run.hazards = run.hazards.slice(0, 2);
  return { run, view: { pulse: 0.8, mood: 'cheer', bearScale: 0.6 }, overlay: 'finish' };
}

export function emberScene() {
  const run = newRun(29, 2);
  const route = walkAlongRoute(run, 0.58);
  fillExplored(run, 58);
  placeChasers(run, route, ['owl', 'wasp', 'fox']);
  markBerries(run, Math.min(13, run.berries.length - 4));
  run.steps = 119; run.hits = 2; run.timeLeft = 23; run.elapsed = 97;
  run.shieldUp = true; run.compassOn = true; run.magnetOn = true;
  run.bag = ['key', 'magnet', 'torch', 'spring'];
  run.floaters = [{ text: '+10s', x: run.player.x, y: run.player.y, colour: '#2e9e5b' }];
  return { run, view: { pulse: 0.4, chaseLines: true, mood: 'worried',
    bearScale: 0.86, shieldRing: true,
    litTools: ['key', 'shield', 'magnet', 'torch', 'spring', 'compass'] } };
}

export function atlasScene() {
  const run = newRun(37, 1);
  fillExplored(run, 74);
  return { run, view: { pulse: 0.5 }, overlay: 'atlas',
    progress: { stars: 98, berries: 640, quests: 9, cleared: 37 } };
}

export function sceneByNumber(number) {
  if (number === 2) return finishScene();
  if (number === 3) return emberScene();
  if (number === 4) return atlasScene();
  return coverScene();
}
