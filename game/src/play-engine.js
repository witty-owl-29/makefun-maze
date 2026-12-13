// The playable run: movement, timer, berries, hazards, tools and the
// explored-map fill. Pure state with no DOM, so the playtest can drive
// every level headlessly and assert the rules actually fire.
import { forgeMaze, routeTo, canStep, scatterCells, DIRS } from './maze-forge.js';
import { DIFFICULTIES, worldOfLevel } from './worlds-data.js';
import { TOOLS, HAZARDS, starsForRun, scoreForRun } from './tools-quests.js';
import { makeRng, levelSeed } from './rng-seed.js';

export function newRun(levelNumber, difficultyIndex) {
  const maze = forgeMaze(levelNumber);
  const diff = DIFFICULTIES[difficultyIndex] || DIFFICULTIES[1];
  const clear = [maze.start, maze.exit];
  const berries = scatterCells(maze, maze.shape.berries, 'berry', clear)
    .map((c) => ({ ...c, got: false }));
  const toolCells = scatterCells(maze, 4, 'tool', clear.concat(berries.slice(0, 4)));
  const toolsOnFloor = toolCells.map((c, i) => ({
    ...c, toolId: TOOLS[(levelNumber + i * 3) % TOOLS.length].id, got: false,
  }));
  const rng = makeRng(levelSeed(levelNumber, 'hazard'));
  const farCells = maze.cells.filter((c) =>
    Math.abs(c.x - maze.start.x) + Math.abs(c.y - maze.start.y) > 6);
  const hazards = [];
  for (let i = 0; i < maze.shape.hazards; i++) {
    const home = farCells[rng.int(farCells.length)];
    hazards.push({ kind: HAZARDS[(levelNumber + i * 2) % HAZARDS.length].id,
      x: home.x, y: home.y, homeX: home.x, homeY: home.y, cooldown: 0 });
  }
  return {
    level: levelNumber, world: worldOfLevel(levelNumber), maze, diff,
    difficultyIndex, player: { ...maze.start }, facing: 'east',
    trail: [{ ...maze.start }], explored: new Set([maze.start.x + ',' + maze.start.y]),
    berries, toolsOnFloor, hazards, bag: [], active: {},
    steps: 0, hits: 0, berriesGot: 0, toolsUsed: 0,
    timeLeft: Math.round(maze.shape.timeLimit * diff.timeScale),
    elapsed: 0, status: 'playing', floaters: [], checkpoint: { ...maze.start },
    compassOn: false, mapRevealed: false, shieldUp: false, magnetOn: false,
  };
}

export function exploredPercent(run) {
  if (run.mapRevealed) return 100;
  const total = run.maze.cols * run.maze.rows;
  return Math.round((run.explored.size / total) * 100);
}

function revealAround(run) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const x = run.player.x + dx, y = run.player.y + dy;
      if (x >= 0 && y >= 0 && x < run.maze.cols && y < run.maze.rows) {
        run.explored.add(x + ',' + y);
      }
    }
  }
}

export function stepPlayer(run, dirName) {
  if (run.status !== 'playing') return false;
  const dir = DIRS.find((d) => d.name === dirName);
  if (!dir || !canStep(run.maze, run.player.x, run.player.y, dirName)) return false;
  run.player = { x: run.player.x + dir.dx, y: run.player.y + dir.dy };
  run.facing = dirName;
  run.steps += 1;
  run.trail.push({ ...run.player });
  revealAround(run);
  collectAt(run);
  checkExit(run);
  return true;
}

function collectAt(run) {
  for (const berry of run.berries) {
    const near = run.magnetOn
      && Math.abs(berry.x - run.player.x) + Math.abs(berry.y - run.player.y) <= 1;
    if (!berry.got && (near || (berry.x === run.player.x && berry.y === run.player.y))) {
      berry.got = true; run.berriesGot += 1;
      run.floaters.push({ text: '+1 berry', x: berry.x, y: berry.y, colour: '#e8452c' });
    }
  }
  for (const item of run.toolsOnFloor) {
    if (!item.got && item.x === run.player.x && item.y === run.player.y) {
      item.got = true; run.bag.push(item.toolId);
      run.floaters.push({ text: item.toolId.toUpperCase() + '!', x: item.x, y: item.y, colour: '#7b2d8b' });
    }
  }
}

export function useTool(run, toolId) {
  const slot = run.bag.indexOf(toolId);
  if (slot < 0 || run.status !== 'playing') return false;
  run.bag.splice(slot, 1);
  run.toolsUsed += 1;
  if (toolId === 'clock') run.timeLeft += 10;
  if (toolId === 'shield') run.shieldUp = true;
  if (toolId === 'map') run.mapRevealed = true;
  if (toolId === 'compass') run.compassOn = true;
  if (toolId === 'magnet') { run.magnetOn = true; collectAt(run); }
  if (toolId === 'bell') run.checkpoint = { ...run.player };
  if (toolId === 'boots') run.active.boots = 20;
  if (toolId === 'torch') run.active.torch = 30;
  if (toolId === 'key') run.active.key = true;
  if (toolId === 'spring') {
    const dir = DIRS.find((d) => d.name === run.facing);
    const nx = run.player.x + dir.dx, ny = run.player.y + dir.dy;
    if (nx >= 0 && ny >= 0 && nx < run.maze.cols && ny < run.maze.rows) {
      run.player = { x: nx, y: ny }; run.steps += 1; revealAround(run); collectAt(run); checkExit(run);
    }
  }
  return true;
}

export function hazardTick(run) {
  if (run.status !== 'playing') return;
  for (const hazard of run.hazards) {
    const route = routeTo(run.maze, hazard.x, hazard.y, run.player.x, run.player.y);
    if (route && route.length > 1) { hazard.x = route[1].x; hazard.y = route[1].y; }
    if (hazard.x === run.player.x && hazard.y === run.player.y && hazard.cooldown <= 0) {
      hazard.cooldown = 6;
      if (run.shieldUp) {
        run.shieldUp = false;
        run.floaters.push({ text: 'SHIELD!', x: run.player.x, y: run.player.y, colour: '#2a6b8c' });
      } else {
        run.hits += 1;
        run.timeLeft = Math.max(0, run.timeLeft - run.diff.hitCost);
        run.floaters.push({ text: '-' + run.diff.hitCost + 's', x: run.player.x, y: run.player.y, colour: '#d81f26' });
        run.player = { ...run.checkpoint };
        revealAround(run);
      }
    }
    if (hazard.cooldown > 0) hazard.cooldown -= 1;
  }
}

export function tickClock(run, seconds) {
  if (run.status !== 'playing') return;
  run.elapsed += seconds;
  run.timeLeft = Math.max(0, run.timeLeft - seconds);
  if (run.timeLeft <= 0) run.status = 'time-up';
}

function checkExit(run) {
  if (run.player.x === run.maze.exit.x && run.player.y === run.maze.exit.y) {
    run.status = 'won';
    run.stars = starsForRun(run.timeLeft, run.berriesGot, run.berries.length, run.hits);
    run.score = scoreForRun(run.timeLeft, run.berriesGot, run.steps, run.hits);
  }
}

export function walkRoute(run, target) {
  const route = routeTo(run.maze, run.player.x, run.player.y, target.x, target.y);
  if (!route) return 0;
  let moved = 0;
  for (let i = 1; i < route.length; i++) {
    const dx = route[i].x - run.player.x, dy = route[i].y - run.player.y;
    const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
    if (dir && stepPlayer(run, dir.name)) moved += 1;
  }
  return moved;
}
