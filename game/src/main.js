// Browser shell: input (keyboard + mouse), screen routing, progression
// saving, mode specs (campaign / sprint chain / daily endless) and the
// deterministic screenshot staging used for the entry's four shots.

import { LEVELS, MODES, WORLDS, difficultyById } from './worlds.js';
import { solvePath, cellIndex } from './maze-gen.js';
import { createRun, movePlayer, tickRun, planRoute, directionBetween } from './state.js';
import { drawBackdrop, drawHeader, drawMazeScene, drawSidebar, MAZE_RECT, VIEW } from './render.js';
import { drawLevelSelect, drawBestiary, drawWinOverlay } from './screens.js';
import { playEventSound } from './audio.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').style.display = 'none';

const SAVE_KEY = 'berry-bear-progress-v2';

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) { /* storage may be unavailable; play unsaved */ }
  return { unlocked: 1, levels: {}, totalGems: 0 };
}

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state.progress));
  } catch (err) { /* see loadProgress */ }
}

const state = {
  screen: 'play',
  mode: 'campaign',
  difficulty: 'keen',
  levelIndex: 0,
  chain: 0,
  depth: 1,
  run: null,
  lastRun: null,
  progress: loadProgress(),
  regions: [],
  heldDir: null,
  moveCooldown: 0,
  shot: null,
  clock: 0,
};

function dailySpec(depth) {
  const today = new Date();
  const stamp = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
  const cols = Math.min(29, 17 + depth * 2);
  return {
    name: 'Daily Depth ' + depth, world: (depth - 1) % 6, depth,
    cols, rows: Math.min(19, 12 + depth), par: 50 + depth * 13,
    braid: 3 + depth, fog: depth >= 2 ? 5 : 0, seed: 'berry-daily-' + stamp + '-' + depth,
    gems: 9 + depth, patrollers: 1 + depth, chasers: depth >= 2 ? depth - 1 : 0,
    sentries: depth, traps: 3 + depth * 2, gates: depth >= 3 ? 1 : 0,
    wisps: depth >= 2 ? 1 : 0, boulders: depth >= 2 ? 1 : 0, bees: depth >= 2 ? 1 : 0,
    doors: depth >= 2 ? 1 : 0, torches: 2, clocks: 2,
  };
}

function sprintSpec(chain) {
  const base = LEVELS[chain % LEVELS.length];
  return Object.assign({}, base, {
    name: base.name + ' · Chain ' + (chain + 1),
    seed: 'berry-sprint-' + chain,
  });
}

function currentSpec() {
  if (state.mode === 'daily') return dailySpec(state.depth);
  if (state.mode === 'sprint') return sprintSpec(state.chain);
  return LEVELS[state.levelIndex];
}

function startRun(keepTimeLeft) {
  state.run = createRun(currentSpec(), state.mode, state.difficulty);
  if (keepTimeLeft) state.run.timeLeft = keepTimeLeft;
  state.screen = 'play';
}

function recordWin(run) {
  state.lastRun = run;
  state.progress.wins = (state.progress.wins || 0) + 1;
  if (run.deaths === 0) state.progress.noDeathWins = (state.progress.noDeathWins || 0) + 1;
  if (state.mode === 'sprint') {
    state.progress.sprintChain = Math.max(state.progress.sprintChain || 0, state.chain + 1);
  }
  if (state.mode === 'daily') {
    state.progress.dailyDepth = Math.max(state.progress.dailyDepth || 0, state.depth);
  }
  saveProgress();
  if (state.mode !== 'campaign' || run.spec.index === undefined) return;
  const saved = state.progress.levels[run.spec.index] || {};
  saved.stars = Math.max(saved.stars || 0, run.stars);
  saved.best = saved.best ? Math.min(saved.best, run.elapsed) : run.elapsed;
  state.progress.levels[run.spec.index] = saved;
  state.progress.unlocked = Math.max(state.progress.unlocked || 1, Math.min(48, run.spec.index + 2));
  state.progress.totalGems = (state.progress.totalGems || 0) + run.gems;
  saveProgress();
}

function advanceAfterWin() {
  const run = state.run;
  if (state.mode === 'campaign') {
    if (run.spec.index < 47) {
      state.levelIndex = run.spec.index + 1;
      startRun();
    } else {
      state.screen = 'levels';
    }
  } else if (state.mode === 'sprint') {
    const carried = run.timeLeft + 20;
    state.chain++;
    startRun(carried);
    state.run.popups.push({ text: '+20s CHAIN BONUS', x: state.run.player.x, y: state.run.player.y, colour: '#f0abfc', born: 0, until: 2 });
  } else {
    state.depth++;
    startRun();
  }
}

function tryMove(dirName) {
  const run = state.run;
  if (!run || run.finished) return;
  movePlayer(run, dirName);
  drainEvents(run);
  if (run.won) recordWin(run);
}

function drainEvents(run) {
  if (state.shot) { run.events.length = 0; return; }
  for (const event of run.events) playEventSound(event);
  run.events.length = 0;
}

function stepTowardCell(cx, cy) {
  const run = state.run;
  if (!run || run.finished) return;
  const blocked = new Set(run.doors.filter((d) => !d.open && run.keys === 0)
    .map((d) => cellIndex(run.maze, d.x, d.y)));
  const path = solvePath(run.maze, run.player.x, run.player.y, cx, cy, blocked);
  if (path && path.length > 1) tryMove(directionBetween(path[0], path[1]));
}

const KEY_DIRS = {
  ArrowUp: 'north', KeyW: 'north', ArrowDown: 'south', KeyS: 'south',
  ArrowLeft: 'west', KeyA: 'west', ArrowRight: 'east', KeyD: 'east',
};

window.addEventListener('keydown', (event) => {
  if (KEY_DIRS[event.code]) {
    event.preventDefault();
    state.heldDir = KEY_DIRS[event.code];
    state.moveCooldown = 0;
    if (state.screen === 'play') tryMove(state.heldDir);
    return;
  }
  if (event.code === 'KeyL') state.screen = state.screen === 'levels' ? 'play' : 'levels';
  else if (event.code === 'KeyB') state.screen = state.screen === 'bestiary' ? 'play' : 'bestiary';
  else if (event.code === 'Escape') state.screen = 'play';
  else if (event.code === 'KeyR' && state.screen === 'play') startRun();
  else if (event.code === 'Enter' && state.run && state.run.won) advanceAfterWin();
});

window.addEventListener('keyup', (event) => {
  if (KEY_DIRS[event.code] === state.heldDir) state.heldDir = null;
});

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (VIEW.w / rect.width);
  const my = (event.clientY - rect.top) * (VIEW.h / rect.height);
  for (const region of state.regions) {
    if (mx >= region.x && mx <= region.x + region.w && my >= region.y && my <= region.y + region.h) {
      if (region.action === 'level') {
        state.mode = 'campaign';
        state.levelIndex = region.data;
        startRun();
      } else if (region.action === 'mode') {
        state.mode = region.data;
        state.chain = 0;
        state.depth = 1;
        startRun();
      } else if (region.action === 'difficulty') {
        state.difficulty = region.data;
        startRun();
      } else if (region.action === 'next') {
        advanceAfterWin();
      }
      return;
    }
  }
  if (state.screen === 'play' && state.run && !state.run.won
    && mx >= MAZE_RECT.x && mx <= MAZE_RECT.x + MAZE_RECT.w
    && my >= MAZE_RECT.y && my <= MAZE_RECT.y + MAZE_RECT.h) {
    const cx = Math.floor((mx - MAZE_RECT.x) / (MAZE_RECT.w / state.run.maze.cols));
    const cy = Math.floor((my - MAZE_RECT.y) / (MAZE_RECT.h / state.run.maze.rows));
    stepTowardCell(cx, cy);
  }
});

function walkRouteFraction(run, fraction) {
  run.effects.invulnUntil = 1e9;
  const route = planRoute(run) || [];
  const target = Math.floor(route.length * fraction);
  for (let i = 1; i < target && !run.finished; i++) {
    let guard = 0;
    while (!movePlayer(run, directionBetween(route[i - 1], route[i])) && guard++ < 200) {
      tickRun(run, 0.1);
    }
    tickRun(run, 0.16);
  }
  run.player.px = run.player.x;
  run.player.py = run.player.y;
  for (const enemy of run.enemies) { enemy.px = enemy.x; enemy.py = enemy.y; }
  run.events.length = 0;
  return route;
}

function stageCollect(run, kinds) {
  for (const kind of kinds) {
    const pickup = run.pickups.find((p) => !p.taken && p.kind === kind);
    if (!pickup) continue;
    pickup.taken = true;
    run.inventory[kind]++;
    if (kind === 'gem') run.gems++;
    if (kind === 'shield') run.effects.shield = true;
    if (kind === 'torch') run.effects.torchUntil = run.elapsed + 20;
    if (kind === 'key') run.keys++;
  }
}

function seededProgress() {
  const progress = { unlocked: 27, levels: {}, totalGems: 214, wins: 31, noDeathWins: 9, sprintChain: 4, dailyDepth: 3 };
  const stars = [3, 3, 3, 2, 3, 2, 3, 2, 2, 3, 1, 2, 3, 2, 2, 1, 3, 2, 1, 2, 2, 3, 1, 2, 2, 1];
  const bests = [24.6, 28.2, 33.9, 39.5, 44.1, 49.8, 52.4, 58.7, 39.4, 46.7, 51.3, 57.2, 61.5, 68.9, 74.4, 82.1, 51.4, 59.7, 64.3, 71.2, 78.5, 86.9, 92.4, 99.8, 63.6, 71.9];
  stars.forEach((s, i) => { progress.levels[i] = { stars: s, best: bests[i] }; });
  return progress;
}

function stageShot(shot) {
  state.shot = shot;
  state.clock = 2.35;
  if (shot === 'cover') {
    state.mode = 'campaign';
    state.progress = seededProgress();
    state.levelIndex = 6;
    startRun();
    walkRouteFraction(state.run, 0.55);
    stageCollect(state.run, ['gem', 'gem', 'gem', 'gem', 'torch', 'shield', 'clock', 'magnet']);
    state.run.elapsed = 41.2;
    state.run.effects.invulnUntil = 1e9;
    state.run.popups = [{ text: 'BERRY ' + state.run.gems + '/' + state.run.gemsTotal, x: state.run.player.x, y: state.run.player.y, colour: '#e11d48', born: 46.8, until: 49 }];
  } else if (shot === 'hard') {
    state.mode = 'sprint';
    state.difficulty = 'fierce';
    state.progress = seededProgress();
    state.chain = 29;
    startRun();
    walkRouteFraction(state.run, 0.40);
    stageCollect(state.run, ['gem', 'gem', 'gem', 'gem', 'gem', 'torch', 'shield', 'hammer']);
    state.run.elapsed = 66.6;
    state.run.timeLeft = 23.4;
    state.run.effects.torchUntil = state.run.elapsed + 14;
    state.run.effects.invulnUntil = 1e9;
    const chaser = state.run.enemies.find((e) => e.kind === 'chaser');
    if (chaser) {
      const route = planRoute(state.run) || [];
      const spot = route[Math.min(3, route.length - 1)];
      if (spot) { chaser.x = spot.x; chaser.y = spot.y; chaser.px = spot.x; chaser.py = spot.y; }
    }
    state.run.popups = [
      { text: '+10s TIME', x: Math.min(state.run.maze.cols - 3, state.run.player.x + 6), y: Math.max(2, state.run.player.y - 2), colour: '#f0abfc', born: 66.2, until: 69 },
      { text: 'SHIELD ON', x: Math.max(2, state.run.player.x - 7), y: Math.max(2, state.run.player.y - 5), colour: '#60a5fa', born: 66.2, until: 69 },
    ];
  } else if (shot === 'levels') {
    state.progress = seededProgress();
    state.mode = 'campaign';
    startRun();
    state.screen = 'levels';
  } else if (shot === 'bestiary') {
    state.progress = seededProgress();
    state.mode = 'campaign';
    state.levelIndex = 17;
    startRun();
    walkRouteFraction(state.run, 1);
    stageCollect(state.run, ['gem', 'gem', 'gem', 'gem', 'gem', 'gem']);
    state.run.elapsed = 58.4;
    state.run.stars = 2;
    state.run.score = 2450;
    state.lastRun = state.run;
    state.screen = 'bestiary';
  }
}

function draw() {
  const t = state.clock;
  state.regions = [];
  if (state.screen === 'levels') {
    state.regions = drawLevelSelect(ctx, state.progress, state.mode, state.difficulty, t);
    return;
  }
  if (state.screen === 'bestiary') {
    state.regions = drawBestiary(ctx, state.progress, state.lastRun, state.mode, state.difficulty, t);
    return;
  }
  const run = state.run;
  drawBackdrop(ctx, WORLDS[run.spec.world], t);
  const modeName = (MODES.find((m) => m.id === state.mode) || MODES[0]).name;
  drawHeader(ctx, run, modeName, difficultyById(state.difficulty).name + ' PACE');
  drawMazeScene(ctx, run, t);
  drawSidebar(ctx, run, t, state.progress);
  if (run.won) {
    state.regions = drawWinOverlay(ctx, run, state.mode !== 'campaign' || run.spec.index < 47);
  }
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = state.shot ? 0 : Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!state.shot) state.clock += dt;
  if (state.screen === 'play' && state.run && !state.shot) {
    const run = state.run;
    if (state.heldDir && !run.finished) {
      state.moveCooldown -= dt;
      if (state.moveCooldown <= 0) {
        tryMove(state.heldDir);
        state.moveCooldown = run.elapsed < run.effects.bootsUntil ? 0.105 : 0.17;
      }
    }
    tickRun(run, dt);
    drainEvents(run);
    if (run.finished && !run.won && state.mode === 'sprint') {
      state.chain = 0;
      startRun();
    }
    run.player.px += (run.player.x - run.player.px) * Math.min(1, dt * 14);
    run.player.py += (run.player.y - run.player.py) * Math.min(1, dt * 14);
  }
  draw();
  requestAnimationFrame(frame);
}

const shotMatch = /shot=(cover|hard|levels|bestiary)/.exec(location.hash || '');
if (shotMatch) stageShot(shotMatch[1]);
else startRun();
draw();
requestAnimationFrame(frame);
