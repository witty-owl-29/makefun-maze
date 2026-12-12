// Maze generation and pathfinding. A maze is a grid of cells; each cell
// stores a wall bitmask (N=1, E=2, S=4, W=8). Generation is a seeded
// recursive-backtracker plus "braiding" that knocks out a few extra
// walls, so later vaults offer looped shortcuts instead of one true path.

import { makeRng, randInt, shuffleWith } from './rng.js';

export const DIR = {
  north: { dx: 0, dy: -1, bit: 1, opposite: 4 },
  east: { dx: 1, dy: 0, bit: 2, opposite: 8 },
  south: { dx: 0, dy: 1, bit: 4, opposite: 1 },
  west: { dx: -1, dy: 0, bit: 8, opposite: 2 },
};
export const DIR_LIST = [DIR.north, DIR.east, DIR.south, DIR.west];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

/** Neighbours reachable from (x,y) without crossing a wall. */
export function openNeighbours(maze, x, y) {
  const walls = maze.walls[cellIndex(maze, x, y)];
  const out = [];
  for (const d of DIR_LIST) {
    if (walls & d.bit) continue;
    const nx = x + d.dx;
    const ny = y + d.dy;
    if (inBounds(maze, nx, ny)) out.push({ x: nx, y: ny, dir: d });
  }
  return out;
}

export function generateMaze(cols, rows, seed, braid) {
  const rng = makeRng(seed);
  const walls = new Array(cols * rows).fill(15);
  const seen = new Array(cols * rows).fill(false);
  const stack = [{ x: 0, y: 0 }];
  seen[0] = true;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of DIR_LIST) {
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!seen[ny * cols + nx]) options.push({ nx, ny, d });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const step = options[randInt(rng, options.length)];
    walls[cur.y * cols + cur.x] &= ~step.d.bit;
    walls[step.ny * cols + step.nx] &= ~step.d.opposite;
    seen[step.ny * cols + step.nx] = true;
    stack.push({ x: step.nx, y: step.ny });
  }
  const maze = { cols, rows, walls, seed };
  braidMaze(maze, rng, braid || 0);
  return maze;
}

/** Knock out `count` dead-end walls so the maze gains looped routes. */
export function braidMaze(maze, rng, count) {
  let removed = 0;
  let guard = 0;
  while (removed < count && guard < count * 40 + 40) {
    guard++;
    const x = randInt(rng, maze.cols);
    const y = randInt(rng, maze.rows);
    const i = cellIndex(maze, x, y);
    const closed = DIR_LIST.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      return (maze.walls[i] & d.bit) !== 0 && inBounds(maze, nx, ny);
    });
    if (closed.length === 0) continue;
    const d = closed[randInt(rng, closed.length)];
    maze.walls[i] &= ~d.bit;
    maze.walls[cellIndex(maze, x + d.dx, y + d.dy)] &= ~d.opposite;
    removed++;
  }
  return removed;
}

/**
 * Breadth-first distances from (sx,sy). `blocked` is an optional Set of
 * cell indexes treated as solid (locked doors, closed gates).
 */
export function bfsDistances(maze, sx, sy, blocked) {
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: sx, y: sy }];
  dist[cellIndex(maze, sx, sy)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d0 = dist[cellIndex(maze, cur.x, cur.y)];
    for (const n of openNeighbours(maze, cur.x, cur.y)) {
      const ni = cellIndex(maze, n.x, n.y);
      if (dist[ni] !== -1) continue;
      if (blocked && blocked.has(ni)) continue;
      dist[ni] = d0 + 1;
      queue.push({ x: n.x, y: n.y });
    }
  }
  return dist;
}

/** Shortest open path from start to goal as a list of cells, or null. */
export function solvePath(maze, sx, sy, gx, gy, blocked) {
  const prev = new Array(maze.cols * maze.rows).fill(-2);
  const queue = [{ x: sx, y: sy }];
  prev[cellIndex(maze, sx, sy)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === gx && cur.y === gy) break;
    for (const n of openNeighbours(maze, cur.x, cur.y)) {
      const ni = cellIndex(maze, n.x, n.y);
      if (prev[ni] !== -2) continue;
      if (blocked && blocked.has(ni) && !(n.x === gx && n.y === gy)) continue;
      prev[ni] = cellIndex(maze, cur.x, cur.y);
      queue.push({ x: n.x, y: n.y });
    }
  }
  const goal = cellIndex(maze, gx, gy);
  if (prev[goal] === -2) return null;
  const path = [];
  let at = goal;
  while (at !== -1) {
    path.push({ x: at % maze.cols, y: Math.floor(at / maze.cols) });
    at = prev[at];
  }
  return path.reverse();
}

/** The farthest reachable cell from (sx,sy): where the exit portal goes. */
export function farthestCell(maze, sx, sy) {
  const dist = bfsDistances(maze, sx, sy, null);
  let best = { x: sx, y: sy, dist: 0 };
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const d = dist[cellIndex(maze, x, y)];
      if (d > best.dist) best = { x, y, dist: d };
    }
  }
  return best;
}

/** Dead-end cells (three walls) away from start/exit: gem hiding spots. */
export function deadEndCells(maze, avoid) {
  const out = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const i = cellIndex(maze, x, y);
      if (avoid && avoid.has(i)) continue;
      const open = 4 - [1, 2, 4, 8].filter((b) => maze.walls[i] & b).length;
      if (open === 1) out.push({ x, y });
    }
  }
  return out;
}

/** Scatter `count` free cells at least `minDist` from start, rng-shuffled. */
export function scatterCells(maze, rng, count, sx, sy, minDist, avoid) {
  const dist = bfsDistances(maze, sx, sy, null);
  const pool = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const i = cellIndex(maze, x, y);
      if (dist[i] >= minDist && !(avoid && avoid.has(i))) pool.push({ x, y, dist: dist[i] });
    }
  }
  shuffleWith(rng, pool);
  return pool.slice(0, count);
}
