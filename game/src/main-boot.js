// Boot and input: keyboard arrows/WASD, click-to-walk pathfinding,
// Space to use the first bagged tool, 1-3 difficulty, M atlas, R
// restart. A ?shot=1..4 parameter stages a screenshot moment instead.
import { newRun, stepPlayer, useTool, hazardTick, tickClock, walkRoute } from './play-engine.js';
import { drawBoard, cellGeometry } from './draw-maze.js';
import { drawHud, drawFinish, drawAtlas } from './draw-hud.js';
import { sceneByNumber } from './scenes.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);

let run = newRun(1, 1);
let view = { pulse: 0, mood: 'happy', bearScale: 0.8, litTools: [] };
let showAtlas = false;
let lastStamp = performance.now();
let hazardClock = 0;

function render() {
  ctx.clearRect(0, 0, 1280, 800);
  if (showAtlas) {
    drawAtlas(ctx, { stars: 0, berries: run.berriesGot, quests: 0, cleared: run.level - 1 });
    return;
  }
  drawBoard(ctx, run, view);
  drawHud(ctx, run, view);
  if (run.status === 'won') drawFinish(ctx, run);
  if (run.status === 'time-up') {
    ctx.fillStyle = 'rgba(13,32,20,0.72)'; ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 72px Verdana, sans-serif';
    ctx.fillText('TIME UP!', 640, 360);
    ctx.font = '900 34px Verdana, sans-serif';
    ctx.fillText('Press R to run level ' + run.level + ' again', 640, 440);
  }
}

function frame(stamp) {
  const dt = Math.min(0.1, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  view.pulse = 0.5 + Math.sin(stamp / 280) * 0.5;
  if (run.status === 'playing' && !showAtlas) {
    tickClock(run, dt);
    hazardClock += dt * run.diff.hazardSpeed * (run.active.boots ? 0.7 : 1);
    if (hazardClock >= 0.85) { hazardClock = 0; hazardTick(run); }
    if (run.floaters.length && Math.random() < dt * 0.7) run.floaters.shift();
  }
  render();
  requestAnimationFrame(frame);
}

const KEY_DIRS = { ArrowUp: 'north', KeyW: 'north', ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south', ArrowLeft: 'west', KeyA: 'west' };

window.addEventListener('keydown', (event) => {
  if (KEY_DIRS[event.code]) {
    event.preventDefault();
    stepPlayer(run, KEY_DIRS[event.code]);
  } else if (event.code === 'Space') {
    event.preventDefault();
    if (run.bag.length) useTool(run, run.bag[0]);
  } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
    run = newRun(run.level, Number(event.code.slice(-1)) - 1);
  } else if (event.code === 'KeyM') {
    showAtlas = !showAtlas;
  } else if (event.code === 'KeyR') {
    run = newRun(run.level, run.difficultyIndex);
  } else if (event.code === 'Enter' && run.status === 'won') {
    run = newRun(Math.min(48, run.level + 1), run.difficultyIndex);
  }
  render();
});

canvas.addEventListener('click', (event) => {
  if (showAtlas) { showAtlas = false; render(); return; }
  if (run.status === 'won') {
    run = newRun(Math.min(48, run.level + 1), run.difficultyIndex);
    render(); return;
  }
  const rect = canvas.getBoundingClientRect();
  const mx = ((event.clientX - rect.left) / rect.width) * 1280;
  const my = ((event.clientY - rect.top) / rect.height) * 800;
  const geo = cellGeometry(run.maze);
  const cell = { x: Math.floor((mx - geo.ox) / geo.sx),
    y: Math.floor((my - geo.oy) / geo.sy) };
  if (cell.x >= 0 && cell.y >= 0 && cell.x < run.maze.cols && cell.y < run.maze.rows) {
    walkRoute(run, cell);
  }
  render();
});

if (shot >= 1 && shot <= 4) {
  const staged = sceneByNumber(shot);
  run = staged.run; view = staged.view;
  if (staged.overlay === 'atlas') drawAtlas(ctx, staged.progress);
  else {
    drawBoard(ctx, run, view);
    drawHud(ctx, run, view);
    if (staged.overlay === 'finish') drawFinish(ctx, run);
  }
  document.title = 'shot-' + shot + '-ready';
} else {
  render();
  requestAnimationFrame(frame);
}
