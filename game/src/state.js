// Pure game logic: run creation, movement, hazards, pickups, timers and
// scoring. No canvas, no DOM — the headless playtest drives this module
// directly, and the browser shell only renders what it produces.

import { makeRng } from './rng.js';
import {
  DIR, cellIndex, generateMaze, farthestCell, solvePath, bfsDistances,
  deadEndCells, scatterCells, openNeighbours,
} from './maze-gen.js';
import { difficultyById } from './worlds.js';

export const HIT_TIME_COST = 5;
export const TRAP_TIME_COST = 4;

export function emptyInventory() {
  return { key: 0, torch: 0, boots: 0, shield: 0, map: 0, clock: 0, gem: 0, checkpoint: 0, magnet: 0, hammer: 0 };
}

/** Light radius in cells: level fog, difficulty, torches and wisps. */
export function lightRadius(run) {
  let radius = run.spec.fog > 0 ? run.spec.fog : 99;
  radius += run.difficulty.fogBonus;
  if (run.elapsed < run.effects.torchUntil) radius += 3;
  for (const e of run.enemies) {
    if (e.kind === 'wisp' && Math.hypot(e.x - run.player.x, e.y - run.player.y) <= 4) radius -= 2;
  }
  return Math.max(2, radius);
}

function revealAround(run) {
  const radius = Math.min(lightRadius(run), 5);
  const { x, y } = run.player;
  for (let cy = Math.max(0, y - radius); cy <= Math.min(run.maze.rows - 1, y + radius); cy++) {
    for (let cx = Math.max(0, x - radius); cx <= Math.min(run.maze.cols - 1, x + radius); cx++) {
      if (Math.hypot(cx - x, cy - y) <= radius + 0.4) run.explored.add(cellIndex(run.maze, cx, cy));
    }
  }
  if (run.explored.has(cellIndex(run.maze, run.exit.x, run.exit.y))) run.seenExit = true;
}

function placeDoorAndKey(run, rng, solution) {
  if (!run.spec.doors) return;
  const maze = run.maze;
  const candidates = solution.slice(Math.floor(solution.length * 0.35), Math.floor(solution.length * 0.8));
  let door = null;
  for (const cell of candidates) {
    const blocked = new Set([cellIndex(maze, cell.x, cell.y)]);
    if (!solvePath(maze, run.start.x, run.start.y, run.exit.x, run.exit.y, blocked)) {
      door = cell;
      break;
    }
  }
  if (!door && candidates.length) door = candidates[Math.floor(candidates.length / 2)];
  if (!door) return;
  run.doors.push({ x: door.x, y: door.y, open: false });
  run.occupied.add(cellIndex(maze, door.x, door.y));
  const blocked = new Set([cellIndex(maze, door.x, door.y)]);
  const dist = bfsDistances(maze, run.start.x, run.start.y, blocked);
  const ends = deadEndCells(maze, run.occupied)
    .filter((c) => dist[cellIndex(maze, c.x, c.y)] > 3)
    .sort((a, b) => dist[cellIndex(maze, b.x, b.y)] - dist[cellIndex(maze, a.x, a.y)]);
  const keyCell = ends[0] || scatterCells(maze, rng, 1, run.start.x, run.start.y, 4, run.occupied)[0];
  if (keyCell) {
    run.pickups.push({ kind: 'key', x: keyCell.x, y: keyCell.y, taken: false });
    run.occupied.add(cellIndex(maze, keyCell.x, keyCell.y));
  }
}

function scatterPickups(run, rng, kind, count, minDist) {
  const cells = scatterCells(run.maze, rng, count, run.start.x, run.start.y, minDist, run.occupied);
  for (const cell of cells) {
    run.pickups.push({ kind, x: cell.x, y: cell.y, taken: false });
    run.occupied.add(cellIndex(run.maze, cell.x, cell.y));
  }
}

function placeGems(run, rng) {
  const ends = deadEndCells(run.maze, run.occupied);
  const shuffled = ends.sort(() => rng() - 0.5);
  let placed = 0;
  for (const cell of shuffled) {
    if (placed >= run.spec.gems) break;
    run.pickups.push({ kind: 'gem', x: cell.x, y: cell.y, taken: false });
    run.occupied.add(cellIndex(run.maze, cell.x, cell.y));
    placed++;
  }
  if (placed < run.spec.gems) scatterPickups(run, rng, 'gem', run.spec.gems - placed, 5);
  run.gemsTotal = run.pickups.filter((p) => p.kind === 'gem').length;
}

function placeEnemies(run, rng, solution) {
  const spec = run.spec;
  const add = (kind, x, y, extra) => {
    run.enemies.push(Object.assign(
      { kind, x, y, px: x, py: y, timer: rng() * 0.4, phase: rng() * 3, path: null, pathI: 0, dirSign: 1, cooldown: 0 },
      extra || {},
    ));
    run.occupied.add(cellIndex(run.maze, x, y));
  };
  for (const cell of scatterCells(run.maze, rng, spec.patrollers, run.start.x, run.start.y, 7, run.occupied)) {
    const far = farthestCell(run.maze, cell.x, cell.y);
    const path = solvePath(run.maze, cell.x, cell.y, far.x, far.y, null) || [cell];
    add('patroller', cell.x, cell.y, { path: path.slice(0, 9) });
  }
  for (const cell of scatterCells(run.maze, rng, spec.chasers, run.start.x, run.start.y, 10, run.occupied)) {
    add('chaser', cell.x, cell.y);
  }
  for (const cell of scatterCells(run.maze, rng, spec.sentries, run.start.x, run.start.y, 8, run.occupied)) {
    add('sentry', cell.x, cell.y);
  }
  for (const cell of scatterCells(run.maze, rng, spec.wisps, run.start.x, run.start.y, 8, run.occupied)) {
    add('wisp', cell.x, cell.y);
  }
  // Boulders need a straight run to roll down: score candidate cells by
  // their longest open corridor and keep the best ones.
  const boulderWanted = spec.boulders || 0;
  if (boulderWanted > 0) {
    const straightRun = (cell, dirName) => {
      let length = 0;
      let { x, y } = cell;
      while (!(run.maze.walls[cellIndex(run.maze, x, y)] & DIR[dirName].bit)) {
        x += DIR[dirName].dx;
        y += DIR[dirName].dy;
        length++;
      }
      return length;
    };
    const candidates = scatterCells(run.maze, rng, boulderWanted * 6, run.start.x, run.start.y, 9, run.occupied)
      .map((cell) => {
        const dirs = ['east', 'west', 'north', 'south']
          .map((name) => ({ name, len: straightRun(cell, name) }))
          .sort((p, q) => q.len - p.len);
        return { cell, dir: dirs[0].name, len: dirs[0].len };
      })
      .sort((p, q) => q.len - p.len);
    for (const pick of candidates.slice(0, boulderWanted)) {
      add('boulder', pick.cell.x, pick.cell.y, { rollDir: pick.dir });
    }
  }
  for (const cell of scatterCells(run.maze, rng, spec.bees || 0, run.start.x, run.start.y, 9, run.occupied)) {
    add('bee', cell.x, cell.y, { axis: 0 });
  }
  const trapSpots = solution.filter((c, i) => i > 5 && i < solution.length - 3 && i % 6 === 0);
  for (let i = 0; i < Math.min(spec.traps, trapSpots.length); i++) {
    const cell = trapSpots[Math.floor((i + 0.5) * trapSpots.length / Math.max(1, Math.min(spec.traps, trapSpots.length)))];
    if (cell && !run.occupied.has(cellIndex(run.maze, cell.x, cell.y))) add('trap', cell.x, cell.y);
  }
  if (spec.gates > 0) {
    const gateSpots = solution.filter((c, i) => i > 8 && i < solution.length - 4 && i % 9 === 4);
    for (let i = 0; i < Math.min(spec.gates, gateSpots.length); i++) {
      const cell = gateSpots[i];
      if (!run.occupied.has(cellIndex(run.maze, cell.x, cell.y))) add('gate', cell.x, cell.y);
    }
  }
}

/**
 * Build a fresh run from a level spec (campaign row or a synthetic
 * sprint/daily spec). Deterministic for a given seed.
 */
export function createRun(spec, mode, difficultyId) {
  const rng = makeRng(spec.seed + ':' + mode);
  const maze = generateMaze(spec.cols, spec.rows, spec.seed, spec.braid);
  const start = { x: 0, y: maze.rows - 1 };
  const exitCell = farthestCell(maze, start.x, start.y);
  const run = {
    spec, mode, maze, start,
    exit: { x: exitCell.x, y: exitCell.y },
    solutionLength: exitCell.dist,
    difficulty: difficultyById(difficultyId),
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: 'east' },
    respawn: { x: start.x, y: start.y },
    steps: 0, deaths: 0, gems: 0, gemsTotal: 0, keys: 0,
    elapsed: 0, timeLeft: mode === 'sprint' ? 90 : 0,
    explored: new Set(), seenExit: false, trail: new Set(),
    pickups: [], doors: [], enemies: [], occupied: new Set(),
    inventory: emptyInventory(),
    effects: { torchUntil: -1, bootsUntil: -1, shield: false, invulnUntil: -1 },
    popups: [], events: [],
    finished: false, won: false, score: 0, stars: 0,
  };
  run.occupied.add(cellIndex(maze, start.x, start.y));
  run.occupied.add(cellIndex(maze, run.exit.x, run.exit.y));
  const solution = solvePath(maze, start.x, start.y, run.exit.x, run.exit.y, null) || [];
  placeDoorAndKey(run, rng, solution);
  placeGems(run, rng);
  scatterPickups(run, rng, 'torch', spec.torches, 5);
  scatterPickups(run, rng, 'clock', spec.clocks, 6);
  scatterPickups(run, rng, 'boots', 1, 5);
  scatterPickups(run, rng, 'shield', 1, 6);
  scatterPickups(run, rng, 'map', 1, 7);
  scatterPickups(run, rng, 'checkpoint', 1, 8);
  scatterPickups(run, rng, 'magnet', 1, 6);
  scatterPickups(run, rng, 'hammer', 1, 7);
  placeEnemies(run, rng, solution);
  revealAround(run);
  return run;
}

function addPopup(run, text, x, y, colour) {
  run.popups.push({ text, x, y, colour, born: run.elapsed, until: run.elapsed + 1.6 });
}

function applyPickup(run, pickup) {
  pickup.taken = true;
  run.inventory[pickup.kind]++;
  const at = { x: pickup.x, y: pickup.y };
  if (pickup.kind === 'gem') {
    run.gems++;
    addPopup(run, 'BERRY ' + run.gems + '/' + run.gemsTotal, at.x, at.y, '#e11d48');
  } else if (pickup.kind === 'key') {
    run.keys++;
    addPopup(run, 'BRASS KEY!', at.x, at.y, '#fbbf24');
  } else if (pickup.kind === 'torch') {
    run.effects.torchUntil = run.elapsed + 20;
    addPopup(run, 'LIGHT +3 · 20s', at.x, at.y, '#fb7185');
  } else if (pickup.kind === 'boots') {
    run.effects.bootsUntil = run.elapsed + 12;
    addPopup(run, 'SWIFT BOOTS!', at.x, at.y, '#4ade80');
  } else if (pickup.kind === 'shield') {
    run.effects.shield = true;
    addPopup(run, 'SHIELD ON', at.x, at.y, '#60a5fa');
  } else if (pickup.kind === 'map') {
    for (let i = 0; i < run.maze.cols * run.maze.rows; i++) run.explored.add(i);
    run.seenExit = true;
    addPopup(run, 'MAP FILLED!', at.x, at.y, '#fde68a');
  } else if (pickup.kind === 'clock') {
    if (run.mode === 'sprint') run.timeLeft += 10;
    else run.elapsed = Math.max(0, run.elapsed - 5);
    addPopup(run, run.mode === 'sprint' ? '+10s TIME' : '-5s TIME', at.x, at.y, '#f0abfc');
  } else if (pickup.kind === 'checkpoint') {
    run.respawn = { x: at.x, y: at.y };
    addPopup(run, 'PICNIC FLAG SET', at.x, at.y, '#65a30d');
  } else if (pickup.kind === 'magnet') {
    let pulled = 0;
    for (const other of run.pickups) {
      if (other.kind === 'gem' && !other.taken
        && Math.abs(other.x - at.x) + Math.abs(other.y - at.y) <= 3) {
        other.taken = true;
        run.gems++;
        run.inventory.gem++;
        pulled++;
      }
    }
    addPopup(run, 'MAGNET +' + pulled + ' BERRIES', at.x, at.y, '#dc2626');
  } else if (pickup.kind === 'hammer') {
    const before = run.enemies.length;
    run.enemies = run.enemies.filter((e) => e.kind !== 'trap');
    addPopup(run, 'SMASHED ' + (before - run.enemies.length) + ' THORNS!', at.x, at.y, '#92400e');
  }
  run.events.push('pickup:' + pickup.kind);
}

export function hazardHit(run, source, cost) {
  if (run.finished || run.elapsed < run.effects.invulnUntil) return false;
  if (run.effects.shield) {
    run.effects.shield = false;
    run.effects.invulnUntil = run.elapsed + 1.5;
    addPopup(run, 'SHIELD BLOCKED IT!', run.player.x, run.player.y, '#60a5fa');
    run.events.push('shield-block');
    return true;
  }
  run.deaths++;
  if (run.mode === 'sprint') run.timeLeft -= cost;
  else run.elapsed += cost;
  addPopup(run, source + ' -' + cost + 's', run.player.x, run.player.y, '#ef4444');
  run.player.x = run.respawn.x;
  run.player.y = run.respawn.y;
  run.effects.invulnUntil = run.elapsed + 1.5;
  revealAround(run);
  run.events.push('hit:' + source);
  return true;
}

function finishRun(run) {
  run.finished = true;
  run.won = true;
  const timeScore = Math.max(0, Math.round((run.spec.par * 1.6 - run.elapsed) * 10));
  run.score = (run.gems * 100 + timeScore + (run.deaths === 0 ? 250 : 0)) * run.difficulty.scoreMul;
  let stars = 1;
  if (run.elapsed <= run.spec.par && run.gems >= Math.ceil(run.gemsTotal * 0.5)) stars = 2;
  if (run.elapsed <= run.spec.par * 0.8 && run.gems >= Math.ceil(run.gemsTotal * 0.75) && run.deaths === 0) stars = 3;
  run.stars = stars;
  run.events.push('win');
}

/** Attempt one cell step. Returns true when the player actually moved. */
export function movePlayer(run, dirName) {
  if (run.finished) return false;
  const dir = DIR[dirName];
  run.player.facing = dirName;
  const walls = run.maze.walls[cellIndex(run.maze, run.player.x, run.player.y)];
  if (walls & dir.bit) {
    run.events.push('bump');
    return false;
  }
  const nx = run.player.x + dir.dx;
  const ny = run.player.y + dir.dy;
  const door = run.doors.find((d) => d.x === nx && d.y === ny && !d.open);
  if (door) {
    if (run.keys > 0) {
      run.keys--;
      door.open = true;
      addPopup(run, 'DOOR OPEN!', nx, ny, '#fbbf24');
      run.events.push('door-open');
    } else {
      addPopup(run, 'LOCKED — FIND THE KEY', nx, ny, '#fbbf24');
      run.events.push('door-locked');
      return false;
    }
  }
  const gate = run.enemies.find((e) => e.kind === 'gate' && e.x === nx && e.y === ny && gateClosed(run, e));
  if (gate) {
    addPopup(run, 'SHIFT GATE SHUT', nx, ny, '#94a3b8');
    run.events.push('gate-shut');
    return false;
  }
  run.player.x = nx;
  run.player.y = ny;
  run.steps++;
  run.trail.add(cellIndex(run.maze, nx, ny));
  revealAround(run);
  for (const pickup of run.pickups) {
    if (!pickup.taken && pickup.x === nx && pickup.y === ny) applyPickup(run, pickup);
  }
  checkContactHazards(run);
  if (nx === run.exit.x && ny === run.exit.y) finishRun(run);
  return true;
}

export function trapRaised(run, trap) {
  return ((run.elapsed + trap.phase) % 2.2) < 1.1;
}

export function gateClosed(run, gate) {
  return ((run.elapsed + gate.phase) % 3.4) < 1.6;
}

function checkContactHazards(run) {
  for (const e of run.enemies) {
    if ((e.kind === 'patroller' || e.kind === 'chaser' || e.kind === 'wisp' || e.kind === 'boulder' || e.kind === 'bee')
      && e.x === run.player.x && e.y === run.player.y) {
      hazardHit(run, e.kind.toUpperCase(), HIT_TIME_COST);
      return;
    }
    if (e.kind === 'trap' && e.x === run.player.x && e.y === run.player.y && trapRaised(run, e)) {
      hazardHit(run, 'SPIKES', TRAP_TIME_COST);
      return;
    }
  }
}

function sentrySeesPlayer(run, sentry) {
  const p = run.player;
  if (sentry.x !== p.x && sentry.y !== p.y) return false;
  const dist = Math.abs(sentry.x - p.x) + Math.abs(sentry.y - p.y);
  if (dist === 0 || dist > 4) return false;
  let x = sentry.x;
  let y = sentry.y;
  const dx = Math.sign(p.x - sentry.x);
  const dy = Math.sign(p.y - sentry.y);
  const dirName = dx === 1 ? 'east' : dx === -1 ? 'west' : dy === 1 ? 'south' : 'north';
  while (x !== p.x || y !== p.y) {
    if (run.maze.walls[cellIndex(run.maze, x, y)] & DIR[dirName].bit) return false;
    x += dx;
    y += dy;
  }
  return true;
}

function stepEnemy(run, enemy) {
  if (enemy.kind === 'patroller' && enemy.path && enemy.path.length > 1) {
    enemy.pathI += enemy.dirSign;
    if (enemy.pathI >= enemy.path.length - 1 || enemy.pathI <= 0) enemy.dirSign *= -1;
    enemy.pathI = Math.max(0, Math.min(enemy.path.length - 1, enemy.pathI));
    enemy.x = enemy.path[enemy.pathI].x;
    enemy.y = enemy.path[enemy.pathI].y;
  } else if (enemy.kind === 'chaser') {
    const dist = bfsDistances(run.maze, run.player.x, run.player.y, null);
    const here = dist[cellIndex(run.maze, enemy.x, enemy.y)];
    if (here > 0) {
      const next = openNeighbours(run.maze, enemy.x, enemy.y)
        .sort((a, b) => dist[cellIndex(run.maze, a.x, a.y)] - dist[cellIndex(run.maze, b.x, b.y)])[0];
      if (next) { enemy.x = next.x; enemy.y = next.y; }
    }
  } else if (enemy.kind === 'wisp') {
    const dist = bfsDistances(run.maze, run.player.x, run.player.y, null);
    const options = openNeighbours(run.maze, enemy.x, enemy.y);
    if (options.length) {
      options.sort((a, b) => dist[cellIndex(run.maze, a.x, a.y)] - dist[cellIndex(run.maze, b.x, b.y)]);
      const pick = options[Math.min(1, options.length - 1)];
      enemy.x = pick.x;
      enemy.y = pick.y;
    }
  } else if (enemy.kind === 'boulder') {
    // Rolls straight until a wall, then bounces back the other way;
    // in a dead pocket it turns a corner instead of stalling.
    const walls = run.maze.walls[cellIndex(run.maze, enemy.x, enemy.y)];
    const opposite = { east: 'west', west: 'east', north: 'south', south: 'north' };
    const order = [enemy.rollDir, opposite[enemy.rollDir], 'north', 'south', 'east', 'west'];
    for (const name of order) {
      if (!(walls & DIR[name].bit)) {
        enemy.rollDir = name;
        enemy.x += DIR[name].dx;
        enemy.y += DIR[name].dy;
        break;
      }
    }
  } else if (enemy.kind === 'bee') {
    // Zigzag hunt: step toward the player, alternating a horizontal and
    // a vertical preference each move so the flight path weaves.
    enemy.axis = (enemy.axis || 0) + 1;
    const dist = bfsDistances(run.maze, run.player.x, run.player.y, null);
    const here = dist[cellIndex(run.maze, enemy.x, enemy.y)];
    if (here > 0) {
      const wantHorizontal = enemy.axis % 2 === 0;
      const options = openNeighbours(run.maze, enemy.x, enemy.y)
        .filter((n) => dist[cellIndex(run.maze, n.x, n.y)] < here)
        .sort((p, q) => {
          const pHoriz = p.y === enemy.y ? 0 : 1;
          const qHoriz = q.y === enemy.y ? 0 : 1;
          return wantHorizontal ? pHoriz - qHoriz : qHoriz - pHoriz;
        });
      if (options.length) {
        enemy.x = options[0].x;
        enemy.y = options[0].y;
      }
    }
  }
}

const ENEMY_PERIOD = { patroller: 0.55, chaser: 0.62, wisp: 0.8, sentry: 0.9, boulder: 0.48, bee: 0.66 };

/** Advance timers and hazards by dt seconds. */
export function tickRun(run, dt) {
  if (run.finished) return;
  run.elapsed += dt;
  if (run.mode === 'sprint') {
    run.timeLeft -= dt;
    if (run.timeLeft <= 0) {
      run.timeLeft = 0;
      run.finished = true;
      run.won = false;
      run.events.push('time-up');
      return;
    }
  }
  const speed = run.difficulty.enemySpeed;
  for (const enemy of run.enemies) {
    enemy.px += (enemy.x - enemy.px) * Math.min(1, dt * 7);
    enemy.py += (enemy.y - enemy.py) * Math.min(1, dt * 7);
    const period = ENEMY_PERIOD[enemy.kind];
    if (!period) continue;
    enemy.timer -= dt * speed;
    if (enemy.timer <= 0) {
      enemy.timer = period;
      if (enemy.kind === 'sentry') {
        if (sentrySeesPlayer(run, enemy)) hazardHit(run, 'SENTRY ZAP', HIT_TIME_COST);
      } else {
        stepEnemy(run, enemy);
      }
    }
  }
  checkContactHazards(run);
  run.popups = run.popups.filter((p) => p.until > run.elapsed);
}

/** Cells the minimap shows as explored, as a 0..1 fill fraction. */
export function minimapFill(run) {
  return run.explored.size / (run.maze.cols * run.maze.rows);
}

/**
 * Route from the player to the exit that detours for the brass key when a
 * locked door blocks the way. BFS over (cell, hasKey) states.
 */
export function planRoute(run) {
  const maze = run.maze;
  const keyPickup = run.pickups.find((p) => p.kind === 'key' && !p.taken);
  const doorCells = new Set(run.doors.filter((d) => !d.open).map((d) => cellIndex(maze, d.x, d.y)));
  // Shift gates toggle open, so a route may pass through one by waiting.
  const startState = run.player.x + ',' + run.player.y + ',' + (run.keys > 0 ? 1 : 0);
  const prev = new Map([[startState, null]]);
  const queue = [{ x: run.player.x, y: run.player.y, key: run.keys > 0 }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === run.exit.x && cur.y === run.exit.y) {
      const cells = [];
      let state = cur.x + ',' + cur.y + ',' + (cur.key ? 1 : 0);
      while (state) {
        const [sx, sy] = state.split(',').map(Number);
        cells.push({ x: sx, y: sy });
        state = prev.get(state);
      }
      return cells.reverse();
    }
    for (const n of openNeighbours(maze, cur.x, cur.y)) {
      const ni = cellIndex(maze, n.x, n.y);
      if (doorCells.has(ni) && !cur.key) continue;
      let key = cur.key;
      if (keyPickup && n.x === keyPickup.x && n.y === keyPickup.y) key = true;
      if (doorCells.has(ni)) key = false;
      const state = n.x + ',' + n.y + ',' + (key ? 1 : 0);
      if (prev.has(state)) continue;
      prev.set(state, cur.x + ',' + cur.y + ',' + (cur.key ? 1 : 0));
      queue.push({ x: n.x, y: n.y, key });
    }
  }
  return null;
}

/** Direction name between two adjacent cells, for scripted walks. */
export function directionBetween(from, to) {
  if (to.x > from.x) return 'east';
  if (to.x < from.x) return 'west';
  if (to.y > from.y) return 'south';
  return 'north';
}
