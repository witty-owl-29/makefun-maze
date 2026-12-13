// Maze forging: a seeded recursive-backtracker carves the corridors,
// then a braid pass knocks extra loops open so a wrong turn can be
// escaped instead of always ending in a dead end.
import { makeRng, levelSeed } from './rng-seed.js';
import { levelShape } from './worlds-data.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east', dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { name: 'west', dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function forgeMaze(levelNumber) {
  const shape = levelShape(levelNumber);
  const rng = makeRng(levelSeed(levelNumber, 'maze'));
  const cells = [];
  for (let y = 0; y < shape.rows; y++) {
    for (let x = 0; x < shape.cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= shape.cols || y >= shape.rows)
    ? null : cells[y * shape.cols + x];
  const stack = [at(0, shape.rows - 1)];
  stack[0].seen = true;
  while (stack.length) {
    const here = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, cell: at(here.x + d.dx, here.y + d.dy) }))
      .filter((o) => o.cell && !o.cell.seen);
    if (!options.length) { stack.pop(); continue; }
    const chosen = options[rng.int(options.length)];
    here.walls[chosen.d.wall] = false;
    chosen.cell.walls[chosen.d.opposite] = false;
    chosen.cell.seen = true;
    stack.push(chosen.cell);
  }
  const braidCount = Math.floor(shape.cols * shape.rows * shape.braid);
  for (let i = 0; i < braidCount; i++) {
    const cell = cells[rng.int(cells.length)];
    const d = DIRS[rng.int(DIRS.length)];
    const next = at(cell.x + d.dx, cell.y + d.dy);
    if (next) { cell.walls[d.wall] = false; next.walls[d.opposite] = false; }
  }
  return { cols: shape.cols, rows: shape.rows, cells, shape,
    start: { x: 0, y: shape.rows - 1 }, exit: { x: shape.cols - 1, y: 0 } };
}

export function openNeighbours(maze, x, y) {
  const cell = maze.cells[y * maze.cols + x];
  const out = [];
  if (!cell) return out;
  for (const d of DIRS) {
    const nx = x + d.dx, ny = y + d.dy;
    const inside = nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows;
    if (inside && !cell.walls[d.wall]) out.push({ x: nx, y: ny, dir: d.name });
  }
  return out;
}

export function canStep(maze, x, y, dirName) {
  return openNeighbours(maze, x, y).some((n) => n.dir === dirName);
}

// Breadth-first route from any cell to the exit: powers the compass
// tool, hazard chasing, click-to-walk and the playtest solver alike.
export function routeTo(maze, fromX, fromY, toX, toY) {
  const key = (x, y) => y * maze.cols + x;
  const came = new Map([[key(fromX, fromY), null]]);
  const queue = [{ x: fromX, y: fromY }];
  while (queue.length) {
    const here = queue.shift();
    if (here.x === toX && here.y === toY) break;
    for (const n of openNeighbours(maze, here.x, here.y)) {
      if (!came.has(key(n.x, n.y))) {
        came.set(key(n.x, n.y), here);
        queue.push({ x: n.x, y: n.y });
      }
    }
  }
  if (!came.has(key(toX, toY))) return null;
  const path = [];
  let cursor = { x: toX, y: toY };
  while (cursor) { path.unshift(cursor); cursor = came.get(key(cursor.x, cursor.y)); }
  return path;
}

export function scatterCells(maze, count, seedSalt, keepClear) {
  const rng = makeRng(levelSeed(maze.shape.berries * 31 + maze.cols, seedSalt));
  const pool = maze.cells.filter((c) => !keepClear.some((k) => k.x === c.x && k.y === c.y));
  return rng.shuffle(pool).slice(0, Math.min(count, pool.length))
    .map((c) => ({ x: c.x, y: c.y }));
}
