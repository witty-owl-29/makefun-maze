// Canvas rendering for the play screen: bright chunky 2.5D festival
// hedges with volume and long shadows, a big party-hat bear, glowing exit
// gate kept whole inside the frame, part-filled minimap and a cream
// sidebar of big counted numerals. Everything is vector-drawn; no assets.

import { formatClock } from './rng.js';
import { cellIndex } from './maze-gen.js';
import { ENEMY_KINDS, PICKUP_KINDS, enemyKind, pickupKind, currentQuest } from './entities.js';
import { lightRadius, minimapFill, trapRaised, gateClosed } from './state.js';
import { WORLDS, levelLabel } from './worlds.js';

export const VIEW = { w: 1280, h: 800 };
export const MAZE_RECT = { x: 16, y: 86, w: 856, h: 698 };
export const SIDE_RECT = { x: 888, y: 86, w: 376, h: 698 };
export const INK = '#3f2d20';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke || 'rgba(63,45,32,0.25)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function label(ctx, text, x, y, size, colour, align, weight) {
  ctx.font = (weight || 800) + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function hashDot(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawBackdrop(ctx, world, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, world.skyTop);
  grad.addColorStop(0.6, world.skyBottom);
  grad.addColorStop(1, world.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Sun with rays, top-right corner.
  const sx = 1218;
  const sy = 44;
  ctx.strokeStyle = 'rgba(245,158,11,0.55)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 34, sy + Math.sin(a) * 34);
    ctx.lineTo(sx + Math.cos(a) * 48, sy + Math.sin(a) * 48);
    ctx.stroke();
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(sx, sy, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Puffy clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 7; i++) {
    const cx = ((hashDot(i, 7) * 1400 + t * (4 + i)) % 1420) - 70;
    const cy = 18 + hashDot(i, 8) * 46;
    const s = 0.7 + hashDot(i, 9) * 0.7;
    ctx.beginPath();
    ctx.arc(cx, cy, 17 * s, 0, Math.PI * 2);
    ctx.arc(cx + 20 * s, cy + 3 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(cx - 20 * s, cy + 4 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills along the bottom edge.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 6; i++) {
    const hx = i * 250 - 60;
    ctx.beginPath();
    ctx.ellipse(hx, VIEW.h + 46, 190, 74, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Confetti sprinkles.
  const confetti = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'];
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.translate(hashDot(i, 11) * VIEW.w, hashDot(i, 12) * VIEW.h);
    ctx.rotate(hashDot(i, 13) * Math.PI);
    ctx.fillStyle = confetti[i % confetti.length];
    ctx.globalAlpha = 0.35;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function cellGeometry(maze, rect) {
  return { cw: rect.w / maze.cols, ch: rect.h / maze.rows, x0: rect.x, y0: rect.y };
}

export function cellCenter(geo, x, y) {
  return { x: geo.x0 + (x + 0.5) * geo.cw, y: geo.y0 + (y + 0.5) * geo.ch };
}

function drawFlower(ctx, cx, cy, r, petal) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawFloor(ctx, run, geo, world) {
  const { maze } = run;
  const cell = Math.min(geo.cw, geo.ch);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? world.floorA : world.floorB;
      ctx.fillRect(geo.x0 + x * geo.cw, geo.y0 + y * geo.ch, geo.cw + 1, geo.ch + 1);
      // Scattered ground decor, fixed per cell so frames never flicker.
      const idx = cellIndex(maze, x, y);
      const h = hashDot(idx, 21);
      const c = cellCenter(geo, x, y);
      const ox = (hashDot(idx, 22) - 0.5) * geo.cw * 0.5;
      const oy = (hashDot(idx, 23) - 0.5) * geo.ch * 0.5;
      if (h < 0.15) {
        drawFlower(ctx, c.x + ox, c.y + oy, cell * 0.16, world.decor);
      } else if (h < 0.30) {
        ctx.strokeStyle = world.wallTop;
        ctx.lineWidth = Math.max(2, cell * 0.07);
        ctx.lineCap = 'round';
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(c.x + ox + b * cell * 0.1, c.y + oy + cell * 0.14);
          ctx.quadraticCurveTo(c.x + ox + b * cell * 0.16, c.y + oy, c.x + ox + b * cell * 0.2, c.y + oy - cell * 0.18);
          ctx.stroke();
        }
      } else if (h < 0.38) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(c.x + ox, c.y + oy, cell * 0.17, cell * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(63,45,32,0.18)';
        ctx.beginPath();
        ctx.ellipse(c.x + ox, c.y + oy + cell * 0.05, cell * 0.17, cell * 0.07, 0, 0, Math.PI);
        ctx.fill();
      } else if (h < 0.44) {
        ctx.fillStyle = '#fff7ed';
        ctx.fillRect(c.x + ox - cell * 0.05, c.y + oy, cell * 0.1, cell * 0.14);
        ctx.fillStyle = world.accent;
        ctx.beginPath();
        ctx.arc(c.x + ox, c.y + oy, cell * 0.16, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(c.x + ox - cell * 0.06, c.y + oy - cell * 0.07, cell * 0.035, 0, Math.PI * 2);
        ctx.arc(c.x + ox + cell * 0.07, c.y + oy - cell * 0.04, cell * 0.03, 0, Math.PI * 2);
        ctx.fill();
      }
      if (run.trail && run.trail.has(idx)) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.strokeStyle = 'rgba(63,45,32,0.35)';
        ctx.lineWidth = 1.6;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(c.x + side * cell * 0.13, c.y + (side > 0 ? cell * 0.08 : -cell * 0.08),
            cell * 0.1, cell * 0.15, side * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
  }
}

function wallSegment(ctx, x1, y1, x2, y2, thick, world, seed) {
  ctx.lineCap = 'round';
  // Long soft shadow to the lower-right.
  ctx.strokeStyle = 'rgba(63,45,32,0.28)';
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(x1 + thick * 0.32, y1 + thick * 0.5);
  ctx.lineTo(x2 + thick * 0.32, y2 + thick * 0.5);
  ctx.stroke();
  // Dark side face.
  ctx.strokeStyle = world.wallSide;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + thick * 0.3);
  ctx.lineTo(x2, y2 + thick * 0.3);
  ctx.stroke();
  // Bright chunky top.
  ctx.strokeStyle = world.wallTop;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Sunlit rim along the top edge.
  ctx.strokeStyle = world.wallEdge;
  ctx.lineWidth = Math.max(2.5, thick * 0.18);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - thick * 0.34);
  ctx.lineTo(x2, y2 - thick * 0.34);
  ctx.stroke();
  // Occasional flower or berry sprinkled on the hedge top.
  if (hashDot(seed, 31) < 0.22) {
    const mx = (x1 + x2) / 2 + (hashDot(seed, 32) - 0.5) * thick;
    const my = (y1 + y2) / 2 - thick * 0.18;
    drawFlower(ctx, mx, my, thick * 0.3, world.decor);
  }
}

function drawWalls(ctx, run, geo, world) {
  const { maze } = run;
  const thick = Math.max(10, Math.min(geo.cw, geo.ch) * 0.54);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const walls = maze.walls[cellIndex(maze, x, y)];
      const left = geo.x0 + x * geo.cw;
      const top = geo.y0 + y * geo.ch;
      const seed = cellIndex(maze, x, y) * 4;
      if (walls & 1) wallSegment(ctx, left, top, left + geo.cw, top, thick, world, seed);
      if (walls & 8) wallSegment(ctx, left, top, left, top + geo.ch, thick, world, seed + 1);
      if (y === maze.rows - 1 && (walls & 4)) wallSegment(ctx, left, top + geo.ch, left + geo.cw, top + geo.ch, thick, world, seed + 2);
      if (x === maze.cols - 1 && (walls & 2)) wallSegment(ctx, left + geo.cw, top, left + geo.cw, top + geo.ch, thick, world, seed + 3);
    }
  }
  // Rounded hedge joints where walls meet.
  ctx.fillStyle = world.wallTop;
  for (let gy = 0; gy <= maze.rows; gy++) {
    for (let gx = 0; gx <= maze.cols; gx++) {
      let touches = false;
      for (const [cx, cy] of [[gx - 1, gy - 1], [gx, gy - 1], [gx - 1, gy], [gx, gy]]) {
        if (cx >= 0 && cy >= 0 && cx < maze.cols && cy < maze.rows
          && maze.walls[cellIndex(maze, cx, cy)] !== 0) touches = true;
      }
      if (!touches) continue;
      ctx.beginPath();
      ctx.arc(geo.x0 + gx * geo.cw, geo.y0 + gy * geo.ch, thick * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPickupIcon(ctx, kind, cx, cy, r) {
  const meta = pickupKind(kind);
  ctx.save();
  ctx.translate(cx, cy);
  // White halo so pickups pop off any floor colour.
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(63,45,32,0.3)';
  ctx.lineWidth = Math.max(1.6, r * 0.1);
  ctx.stroke();
  ctx.fillStyle = meta.colour;
  ctx.strokeStyle = meta.colour;
  ctx.lineWidth = Math.max(2.4, r * 0.26);
  ctx.lineCap = 'round';
  if (kind === 'gem') {
    for (const [bx, by, br] of [[-0.42, 0.28, 0.52], [0.42, 0.28, 0.52], [0, -0.18, 0.62], [0, 0.55, 0.5]]) {
      ctx.beginPath();
      ctx.arc(bx * r, by * r, br * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(-r * 0.2, -r * 0.38, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(r * 0.22, -r * 0.82, r * 0.42, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'key') {
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.3, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.05, 0);
    ctx.lineTo(r * 0.8, r * 0.85);
    ctx.moveTo(r * 0.45, r * 0.5);
    ctx.lineTo(r * 0.85, r * 0.25);
    ctx.moveTo(r * 0.68, r * 0.72);
    ctx.lineTo(r, r * 0.45);
    ctx.stroke();
  } else if (kind === 'torch') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.05);
    ctx.lineTo(0, -r * 0.72);
    ctx.stroke();
    ctx.fillStyle = meta.colour;
    roundRect(ctx, -r * 0.62, -r * 0.72, r * 1.24, r * 1.5, r * 0.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.8, r * 0.13);
    for (const fx of [-0.32, 0, 0.32]) {
      ctx.beginPath();
      ctx.moveTo(fx * r, -r * 0.68);
      ctx.quadraticCurveTo(fx * r * 1.5, 0, fx * r, r * 0.74);
      ctx.stroke();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'boots') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.8);
    ctx.lineTo(-r * 0.05, -r * 0.8);
    ctx.lineTo(-r * 0.05, r * 0.25);
    ctx.lineTo(r * 0.85, r * 0.55);
    ctx.lineTo(r * 0.85, r * 0.95);
    ctx.lineTo(-r * 0.7, r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.7, r * 0.72, r * 1.55, r * 0.2);
  } else if (kind === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.8, -r * 0.65);
    ctx.lineTo(r * 0.8, r * 0.2);
    ctx.quadraticCurveTo(r * 0.8, r * 0.8, 0, r);
    ctx.quadraticCurveTo(-r * 0.8, r * 0.8, -r * 0.8, r * 0.2);
    ctx.lineTo(-r * 0.8, -r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.arc(0, -r * 0.05, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'map') {
    ctx.fillStyle = '#fef3c7';
    roundRect(ctx, -r * 0.95, -r * 0.75, r * 1.9, r * 1.5, r * 0.18);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = Math.max(1.8, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, r * 0.45);
    ctx.lineTo(-r * 0.15, -r * 0.35);
    ctx.lineTo(r * 0.3, r * 0.2);
    ctx.lineTo(r * 0.62, -r * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(r * 0.62, -r * 0.45, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'clock') {
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.18, r * 0.82, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 0.55, r * 0.24, r * 0.36, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#701a75';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.74);
    ctx.quadraticCurveTo(r * 0.3, r * 0.95, 0, r * 1.12);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.18);
    ctx.lineTo(0, -r * 0.66);
    ctx.moveTo(0, -r * 0.18);
    ctx.lineTo(r * 0.38, -r * 0.02);
    ctx.stroke();
  } else if (kind === 'checkpoint') {
    ctx.fillStyle = '#78716c';
    ctx.fillRect(-r * 0.1, -r, r * 0.2, r * 2);
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, -r);
    ctx.lineTo(r * 1.05, -r * 0.6);
    ctx.lineTo(r * 0.1, -r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-r * 0.1, r * 0.92, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'magnet') {
    ctx.lineWidth = r * 0.52;
    ctx.strokeStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.58, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.58, -r * 0.1);
    ctx.lineTo(-r * 0.58, r * 0.55);
    ctx.moveTo(r * 0.58, -r * 0.1);
    ctx.lineTo(r * 0.58, r * 0.55);
    ctx.stroke();
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(-r * 0.84, r * 0.42, r * 0.52, r * 0.42);
    ctx.fillRect(r * 0.32, r * 0.42, r * 0.52, r * 0.42);
  } else if (kind === 'hammer') {
    ctx.save();
    ctx.rotate(-0.6);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-r * 0.14, -r * 0.2, r * 0.28, r * 1.25);
    ctx.fillStyle = '#78716c';
    roundRect(ctx, -r * 0.85, -r * 0.95, r * 1.7, r * 0.72, r * 0.18);
    ctx.fill();
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(-r * 0.85, -r * 0.95, r * 1.7, r * 0.24);
    ctx.restore();
  }
  ctx.restore();
}

export function drawEnemyIcon(ctx, kind, cx, cy, r, t, run, enemy) {
  const meta = enemyKind(kind);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(63,45,32,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.92, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'patroller') {
    ctx.fillStyle = meta.dark;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.25, r * 0.95, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.8, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.38, r * 0.42, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(0, r * 0.28, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0a00';
    ctx.beginPath();
    ctx.arc(-r * 0.34, -r * 0.18, r * 0.11, 0, Math.PI * 2);
    ctx.arc(r * 0.34, -r * 0.18, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff7ed';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let claw = 0; claw < 3; claw++) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.82, r * 0.55 + claw * r * 0.14);
        ctx.lineTo(side * r * 1.08, r * 0.48 + claw * r * 0.16);
        ctx.stroke();
      }
    }
  } else if (kind === 'chaser') {
    ctx.fillStyle = meta.colour;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.25, -r * 0.55);
      ctx.lineTo(side * r * 0.85, -r * 1.15);
      ctx.lineTo(side * r * 0.95, -r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(side * r * 0.48, -r * 0.58);
      ctx.lineTo(side * r * 0.78, -r * 0.95);
      ctx.lineTo(side * r * 0.82, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = meta.colour;
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.92, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.45, r * 0.55, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#431407';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.28, r * 0.18, r * 0.13, 0, 0, Math.PI * 2);
    ctx.arc(-r * 0.38, -r * 0.22, r * 0.13, 0, Math.PI * 2);
    ctx.arc(r * 0.38, -r * 0.22, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.68);
    ctx.lineTo(-r * 0.12, r * 0.52);
    ctx.lineTo(r * 0.06, r * 0.68);
    ctx.lineTo(r * 0.24, r * 0.52);
    ctx.stroke();
  } else if (kind === 'sentry') {
    ctx.fillStyle = meta.dark;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 0.85, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.05, r * 0.72, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(side * r * 0.34, -r * 0.28, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.arc(side * r * 0.34 + Math.sin(t * 1.7) * r * 0.08, -r * 0.28, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, r * 0.12);
    ctx.lineTo(r * 0.18, r * 0.12);
    ctx.lineTo(0, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ede9fe';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.62, r * 0.42, r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'trap') {
    const raised = run && enemy ? trapRaised(run, enemy) : true;
    ctx.fillStyle = meta.dark;
    roundRect(ctx, -r * 1.05, r * 0.35, r * 2.1, r * 0.6, r * 0.2);
    ctx.fill();
    ctx.fillStyle = raised ? meta.colour : '#a3b18a';
    const hgt = raised ? r * 1.3 : r * 0.45;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.42 - r * 0.19, r * 0.42);
      ctx.lineTo(i * r * 0.42 + (i % 2 ? r * 0.08 : -r * 0.08), r * 0.42 - hgt);
      ctx.lineTo(i * r * 0.42 + r * 0.19, r * 0.42);
      ctx.closePath();
      ctx.fill();
    }
    drawFlower(ctx, -r * 0.8, r * 0.62, r * 0.22, '#f472b6');
    drawFlower(ctx, r * 0.85, r * 0.66, r * 0.18, '#facc15');
  } else if (kind === 'gate') {
    const closed = run && enemy ? gateClosed(run, enemy) : true;
    ctx.fillStyle = meta.dark;
    roundRect(ctx, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2, r * 0.25);
    ctx.fill();
    ctx.fillStyle = closed ? meta.colour : 'rgba(134,239,172,0.45)';
    for (let i = 0; i < 4; i++) {
      const bx = -r * 0.85 + i * r * 0.55;
      roundRect(ctx, bx, -r * 0.95, r * 0.32, closed ? r * 1.9 : r * 0.7, r * 0.14);
      ctx.fill();
    }
    ctx.fillStyle = '#bbf7d0';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(-r * 0.9 + i * r * 0.45, -r * 1.02, r * 0.24, r * 0.13, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFlower(ctx, r * 0.75, -r * 0.85, r * 0.26, '#f472b6');
  } else if (kind === 'wisp') {
    const bob = Math.sin(t * 3.2) * r * 0.14;
    const flap = Math.sin(t * 14) * 0.35;
    ctx.fillStyle = 'rgba(165,243,252,0.85)';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.3, bob - r * 0.15);
      ctx.rotate(side * (0.6 + flap));
      ctx.beginPath();
      ctx.ellipse(side * r * 0.55, 0, r * 0.62, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.ellipse(0, bob, r * 0.52, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.ellipse(0, bob + r * 0.18, r * 0.3, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#083344';
    ctx.beginPath();
    ctx.arc(-r * 0.2, bob - r * 0.3, r * 0.11, 0, Math.PI * 2);
    ctx.arc(r * 0.2, bob - r * 0.3, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'boulder') {
    ctx.strokeStyle = 'rgba(63,45,32,0.4)';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 1.35, -r * 0.4 + i * r * 0.4);
      ctx.lineTo(-r * 0.95, -r * 0.4 + i * r * 0.4);
      ctx.stroke();
    }
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.2, 0, 0, r * 1.05);
    grad.addColorStop(0, '#d6d3d1');
    grad.addColorStop(0.6, meta.colour);
    grad.addColorStop(1, meta.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(68,64,60,0.7)';
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.55);
    ctx.lineTo(-r * 0.1, -r * 0.1);
    ctx.lineTo(-r * 0.45, r * 0.35);
    ctx.moveTo(r * 0.55, -r * 0.3);
    ctx.lineTo(r * 0.2, r * 0.25);
    ctx.lineTo(r * 0.6, r * 0.6);
    ctx.stroke();
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.12, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.12, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.42);
    ctx.quadraticCurveTo(0, r * 0.22, r * 0.3, r * 0.42);
    ctx.stroke();
  } else if (kind === 'bee') {
    const bob = Math.sin(t * 9) * r * 0.12;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.25, bob - r * 0.55);
      ctx.rotate(side * (0.7 + Math.sin(t * 22) * 0.3));
      ctx.beginPath();
      ctx.ellipse(side * r * 0.5, 0, r * 0.58, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.ellipse(0, bob, r * 0.95, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#292524';
    for (const sx of [-0.45, 0.05, 0.55]) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, bob, r * 0.95, r * 0.78, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillRect(sx * r - r * 0.14, bob - r * 0.85, r * 0.28, r * 1.7);
      ctx.restore();
    }
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(r * 0.92, bob);
    ctx.lineTo(r * 1.3, bob + r * 0.12);
    ctx.lineTo(r * 0.9, bob + r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.55, bob - r * 0.25, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.arc(-r * 0.6, bob - r * 0.25, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawExitGate(ctx, run, geo, t) {
  const cell = Math.min(geo.cw, geo.ch);
  const c = cellCenter(geo, run.exit.x, run.exit.y);
  // The whole gate + EXIT banner always sits inside the maze frame,
  // even when the exit cell hugs a corner.
  const gx = Math.max(MAZE_RECT.x + 52, Math.min(MAZE_RECT.x + MAZE_RECT.w - 52, c.x));
  const gy = Math.max(MAZE_RECT.y + 74, Math.min(MAZE_RECT.y + MAZE_RECT.h - 46, c.y));
  const w = Math.max(64, cell * 1.9);
  const h = Math.max(84, cell * 2.5);
  const pulse = 1 + Math.sin(t * 4) * 0.04;
  if (Math.abs(gx - c.x) > 4 || Math.abs(gy - c.y) > 4) {
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(c.x, c.y, cell * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(gx, gy, 8, gx, gy, w * 1.5);
  glow.addColorStop(0, 'rgba(187,247,208,0.9)');
  glow.addColorStop(0.5, 'rgba(74,222,128,0.4)');
  glow.addColorStop(1, 'rgba(74,222,128,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(gx, gy, w * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Portal swirl inside the arch.
  ctx.fillStyle = '#dcfce7';
  ctx.beginPath();
  ctx.ellipse(gx, gy + h * 0.08, w * 0.34 * pulse, h * 0.4 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = Math.max(3, cell * 0.12);
  ctx.beginPath();
  ctx.ellipse(gx, gy + h * 0.08, w * 0.24, h * 0.3, 0, t * 2.2, t * 2.2 + Math.PI * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(gx, gy + h * 0.08, w * 0.13, h * 0.18, 0, -t * 3, -t * 3 + Math.PI * 1.4);
  ctx.stroke();
  // Chunky posts and arch.
  ctx.fillStyle = '#92400e';
  roundRect(ctx, gx - w / 2, gy - h / 2 + 14, w * 0.2, h - 14, 7);
  ctx.fill();
  roundRect(ctx, gx + w / 2 - w * 0.2, gy - h / 2 + 14, w * 0.2, h - 14, 7);
  ctx.fill();
  ctx.fillStyle = '#b45309';
  roundRect(ctx, gx - w / 2 - 6, gy - h / 2, w + 12, 24, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(63,45,32,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, gx - w / 2 - 6, gy - h / 2, w + 12, 24, 10);
  ctx.stroke();
  // Bunting flags under the arch beam.
  const flagCols = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'];
  for (let i = 0; i < 5; i++) {
    const fx = gx - w / 2 + 8 + i * ((w - 16) / 4);
    ctx.fillStyle = flagCols[i];
    ctx.beginPath();
    ctx.moveTo(fx - 8, gy - h / 2 + 24);
    ctx.lineTo(fx + 8, gy - h / 2 + 24);
    ctx.lineTo(fx, gy - h / 2 + 40);
    ctx.closePath();
    ctx.fill();
  }
  drawFlower(ctx, gx - w / 2 + w * 0.1, gy + h / 2 - 8, 9, '#f472b6');
  drawFlower(ctx, gx + w / 2 - w * 0.1, gy + h / 2 - 8, 9, '#facc15');
  // EXIT banner, clamped fully inside the frame.
  const signW = 104;
  const signX = Math.max(MAZE_RECT.x + signW / 2 + 4, Math.min(MAZE_RECT.x + MAZE_RECT.w - signW / 2 - 4, gx));
  const signY = Math.max(MAZE_RECT.y + 20, gy - h / 2 - 20);
  panel(ctx, signX - signW / 2, signY - 17, signW, 34, '#16a34a', '#14532d');
  label(ctx, '★ EXIT ★', signX, signY + 1, 21, '#ffffff', 'center', 900);
}

function drawPlayer(ctx, run, geo, t) {
  const p = run.player;
  const c = cellCenter(geo, p.px, p.py);
  const r = Math.min(geo.cw, geo.ch) * 0.56;
  const bob = Math.abs(Math.sin(t * 9)) * r * 0.1;
  const cy = c.y - bob;
  const dirs = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };
  const d = dirs[p.facing] || [1, 0];
  ctx.fillStyle = 'rgba(63,45,32,0.32)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + r * 0.98, r * 0.85, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  // Red scarf streaming behind the bear.
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  const sx = c.x - d[0] * r * 0.5;
  const sy = cy + r * 0.35 - d[1] * r * 0.5;
  ctx.moveTo(sx - d[1] * r * 0.42, sy + d[0] * r * 0.42);
  ctx.lineTo(c.x - d[0] * r * 1.85, cy + r * 0.3 - d[1] * r * 1.85 + Math.sin(t * 11) * r * 0.16);
  ctx.lineTo(sx + d[1] * r * 0.42, sy - d[0] * r * 0.42);
  ctx.closePath();
  ctx.fill();
  // Feet.
  ctx.fillStyle = '#78350f';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c.x + side * r * 0.48, c.y + r * 0.88 - (side > 0 ? bob : 0), r * 0.3, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body and belly.
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(c.x, cy + r * 0.32, r * 0.78, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(c.x, cy + r * 0.45, r * 0.45, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  // Arms.
  ctx.fillStyle = '#92400e';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c.x + side * r * 0.82, cy + r * 0.3 + Math.sin(t * 9 + side) * r * 0.08, r * 0.24, r * 0.4, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ears.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(c.x + side * r * 0.58, cy - r * 0.78, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(c.x + side * r * 0.58, cy - r * 0.78, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head, muzzle, nose, eyes, cheeks.
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(c.x, cy - r * 0.32, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(c.x + d[0] * r * 0.14, cy - r * 0.08 + d[1] * r * 0.1, r * 0.4, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#431407';
  ctx.beginPath();
  ctx.ellipse(c.x + d[0] * r * 0.14, cy - r * 0.2 + d[1] * r * 0.1, r * 0.15, r * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#431407';
  ctx.lineWidth = Math.max(1.8, r * 0.07);
  ctx.beginPath();
  ctx.arc(c.x + d[0] * r * 0.14, cy - r * 0.02 + d[1] * r * 0.1, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#1c0a00';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(c.x + side * r * 0.32 + d[0] * r * 0.1, cy - r * 0.48 + d[1] * r * 0.08, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(c.x + side * r * 0.32 + d[0] * r * 0.1 - r * 0.03, cy - r * 0.52 + d[1] * r * 0.08, r * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0a00';
  }
  ctx.fillStyle = 'rgba(244,114,182,0.65)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c.x + side * r * 0.52, cy - r * 0.22, r * 0.15, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Party hat with stripes and a pompom.
  ctx.save();
  ctx.translate(c.x + r * 0.18, cy - r * 0.92);
  ctx.rotate(0.22);
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, 0);
  ctx.lineTo(0, -r * 0.95);
  ctx.lineTo(r * 0.42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-r * 0.45, -r * 0.34, r * 0.9, r * 0.17);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-r * 0.45, -r * 0.62, r * 0.9, r * 0.15);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -r * 0.98, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scarf knot at the neck.
  ctx.fillStyle = '#ef4444';
  roundRect(ctx, c.x - r * 0.52, cy + r * 0.18, r * 1.04, r * 0.3, r * 0.14);
  ctx.fill();
  if (run.effects.shield) {
    ctx.strokeStyle = 'rgba(59,130,246,0.95)';
    ctx.lineWidth = Math.max(3, r * 0.16);
    ctx.setLineDash([r * 0.5, r * 0.3]);
    ctx.beginPath();
    ctx.arc(c.x, cy, r * 1.5, t * 2, t * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawMist(ctx, run, geo) {
  if (run.spec.fog <= 0) return;
  const radius = lightRadius(run);
  const { maze, player } = run;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const dist = Math.hypot(x - player.x, y - player.y);
      if (dist <= radius) continue;
      const alpha = Math.min(0.3, 0.08 + (dist - radius) * 0.045);
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
      ctx.fillRect(geo.x0 + x * geo.cw, geo.y0 + y * geo.ch, geo.cw + 1, geo.ch + 1);
    }
  }
}

function drawDoors(ctx, run, geo) {
  for (const door of run.doors) {
    const c = cellCenter(geo, door.x, door.y);
    const w = geo.cw * 0.96;
    const h = geo.ch * 0.96;
    ctx.save();
    ctx.globalAlpha = door.open ? 0.35 : 1;
    panel(ctx, c.x - w / 2, c.y - h / 2, w, h, '#b45309', '#78350f');
    ctx.fillStyle = '#d97706';
    for (let i = 0; i < 3; i++) ctx.fillRect(c.x - w / 2 + 4 + i * (w / 3), c.y - h / 2 + 4, w / 3 - 8, h - 8);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(c.x, c.y - h * 0.08, Math.min(w, h) * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(c.x - 3, c.y - h * 0.05, 6, h * 0.3);
    ctx.restore();
  }
}

export function drawMazeScene(ctx, run, t) {
  const world = WORLDS[run.spec.world];
  const geo = cellGeometry(run.maze, MAZE_RECT);
  panel(ctx, MAZE_RECT.x - 5, MAZE_RECT.y - 5, MAZE_RECT.w + 10, MAZE_RECT.h + 10, '#ffffff', world.wallTop);
  ctx.save();
  roundRect(ctx, MAZE_RECT.x, MAZE_RECT.y, MAZE_RECT.w, MAZE_RECT.h, 10);
  ctx.clip();
  drawFloor(ctx, run, geo, world);
  const cell = Math.min(geo.cw, geo.ch);
  const iconR = cell * 0.42;
  for (const pickup of run.pickups) {
    if (pickup.taken) continue;
    const c = cellCenter(geo, pickup.x, pickup.y);
    const bob = Math.sin(t * 3 + pickup.x * 1.3 + pickup.y) * 2.5;
    drawPickupIcon(ctx, pickup.kind, c.x, c.y + bob, pickup.kind === 'gem' ? iconR * 0.92 : iconR);
  }
  drawDoors(ctx, run, geo);
  drawWalls(ctx, run, geo, world);
  const start = cellCenter(geo, run.start.x, run.start.y);
  const startCx = Math.max(MAZE_RECT.x + cell * 0.46, Math.min(MAZE_RECT.x + MAZE_RECT.w - cell * 0.46, start.x));
  const startCy = Math.max(MAZE_RECT.y + cell * 0.46, Math.min(MAZE_RECT.y + MAZE_RECT.h - cell * 0.46, start.y));
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(startCx, startCy, cell * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = world.accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  const startLabelX = Math.max(MAZE_RECT.x + 40, Math.min(MAZE_RECT.x + MAZE_RECT.w - 40, start.x));
  const startLabelY = Math.max(MAZE_RECT.y + 14, start.y - cell * 0.72);
  panel(ctx, startLabelX - 38, startLabelY - 12, 76, 24, '#ffffff', world.accent);
  label(ctx, 'START', startLabelX, startLabelY + 1, 14, INK, 'center', 900);
  for (const enemy of run.enemies) {
    const c = cellCenter(geo, enemy.px, enemy.py);
    drawEnemyIcon(ctx, enemy.kind, c.x, c.y, cell * 0.47, t, run, enemy);
  }
  drawMist(ctx, run, geo);
  drawExitGate(ctx, run, geo, t);
  drawPlayer(ctx, run, geo, t);
  for (const popup of run.popups) {
    const c = cellCenter(geo, popup.x, popup.y);
    const age = run.elapsed - popup.born;
    const y = Math.max(MAZE_RECT.y + 22, c.y - cell * 1.05 - age * 26);
    ctx.font = '900 19px "Trebuchet MS", Verdana, sans-serif';
    const w = ctx.measureText(popup.text).width + 24;
    const px = Math.max(MAZE_RECT.x + w / 2 + 4, Math.min(MAZE_RECT.x + MAZE_RECT.w - w / 2 - 4, c.x));
    panel(ctx, px - w / 2, y - 16, w, 32, '#ffffff', popup.colour);
    label(ctx, popup.text, px, y + 1, 19, INK, 'center', 900);
  }
  ctx.restore();
  return geo;
}

export function drawMinimap(ctx, run, x, y, w, h) {
  const world = WORLDS[run.spec.world];
  panel(ctx, x, y, w, h, '#ffffff', world.wallTop);
  label(ctx, 'MAP FILLS AS YOU GO', x + 14, y + 18, 15, INK, 'left', 900);
  const fill = Math.round(minimapFill(run) * 100);
  label(ctx, fill + '%', x + w - 14, y + 18, 23, '#16a34a', 'right', 900);
  const mx = x + 12;
  const my = y + 34;
  const mw = w - 24;
  const mh = h - 44;
  const cw = mw / run.maze.cols;
  const ch = mh / run.maze.rows;
  for (let cy = 0; cy < run.maze.rows; cy++) {
    for (let cx = 0; cx < run.maze.cols; cx++) {
      const seen = run.explored.has(cellIndex(run.maze, cx, cy));
      ctx.fillStyle = seen ? world.floorB : '#e2e8f0';
      ctx.fillRect(mx + cx * cw, my + cy * ch, cw + 0.5, ch + 0.5);
    }
  }
  ctx.strokeStyle = world.wallTop;
  ctx.lineWidth = Math.max(1.6, Math.min(cw, ch) * 0.26);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let cy = 0; cy < run.maze.rows; cy++) {
    for (let cx = 0; cx < run.maze.cols; cx++) {
      if (!run.explored.has(cellIndex(run.maze, cx, cy))) continue;
      const walls = run.maze.walls[cellIndex(run.maze, cx, cy)];
      const left = mx + cx * cw;
      const top = my + cy * ch;
      if (walls & 1) { ctx.moveTo(left, top); ctx.lineTo(left + cw, top); }
      if (walls & 8) { ctx.moveTo(left, top); ctx.lineTo(left, top + ch); }
      if (cy === run.maze.rows - 1 && (walls & 4)) { ctx.moveTo(left, top + ch); ctx.lineTo(left + cw, top + ch); }
      if (cx === run.maze.cols - 1 && (walls & 2)) { ctx.moveTo(left + cw, top); ctx.lineTo(left + cw, top + ch); }
    }
  }
  ctx.stroke();
  for (const pickup of run.pickups) {
    if (pickup.taken || pickup.kind !== 'gem') continue;
    if (!run.explored.has(cellIndex(run.maze, pickup.x, pickup.y))) continue;
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(mx + (pickup.x + 0.5) * cw, my + (pickup.y + 0.5) * ch, Math.max(2.4, cw * 0.24), 0, Math.PI * 2);
    ctx.fill();
  }
  if (run.seenExit) {
    const ex = mx + (run.exit.x + 0.5) * cw;
    const ey = my + (run.exit.y + 0.5) * ch;
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(6, cw * 0.52), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    const exitLabelY = ey - my < 26 ? ey + Math.max(14, ch) : ey - Math.max(12, ch * 0.85);
    label(ctx, 'EXIT', Math.max(mx + 20, Math.min(mx + mw - 20, ex)), exitLabelY, 13, '#14532d', 'center', 900);
  }
  const px = mx + (run.player.x + 0.5) * cw;
  const py = my + (run.player.y + 0.5) * ch;
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(5.5, cw * 0.46), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function counterBox(ctx, x, y, w, h, name, value, colour) {
  panel(ctx, x, y, w, h, '#ffffff', 'rgba(63,45,32,0.22)');
  label(ctx, name, x + w / 2, y + 15, 13, '#78716c', 'center', 900);
  label(ctx, value, x + w / 2, y + h - 22, 30, colour, 'center', 900);
}

export function drawSidebar(ctx, run, t, progress) {
  const world = WORLDS[run.spec.world];
  const x = SIDE_RECT.x;
  const w = SIDE_RECT.w;
  const top = SIDE_RECT.y;
  panel(ctx, x, top, w, SIDE_RECT.h, 'rgba(255,251,235,0.96)', world.wallTop);
  panel(ctx, x + 12, top + 10, w - 24, 46, '#16a34a', '#14532d');
  label(ctx, '➜ REACH THE EXIT GATE', x + w / 2, top + 33, 22, '#ffffff', 'center', 900);
  drawMinimap(ctx, run, x + 12, top + 64, w - 24, 168);
  const timeText = run.mode === 'sprint' ? formatClock(run.timeLeft) : formatClock(run.elapsed);
  const timeName = run.mode === 'sprint' ? 'TIME LEFT' : 'RUN TIME';
  const danger = run.mode === 'sprint' && run.timeLeft < 20;
  panel(ctx, x + 12, top + 240, w - 24, 86, '#ffffff', danger ? '#ef4444' : world.accent);
  label(ctx, '⏱ ' + timeName + '   ·   PAR ' + formatClock(run.spec.par), x + w / 2, top + 260, 15, '#78716c', 'center', 900);
  label(ctx, timeText, x + w / 2, top + 298, 54, danger ? '#dc2626' : INK, 'center', 900);
  const cw = (w - 36) / 3;
  const rows = [
    [['STEPS', String(run.steps), INK], ['BERRIES', run.gems + '/' + run.gemsTotal, '#e11d48'], ['KEYS', String(run.keys), '#d97706']],
    [['DEATHS', String(run.deaths), '#dc2626'], ['LEVEL', run.spec.index !== undefined ? (run.spec.index + 1) + '/48' : String(run.spec.depth || 1), INK], ['SHIELD', run.effects.shield ? 'ON' : '—', '#2563eb']],
  ];
  rows.forEach((row, ri) => {
    row.forEach((cell, ci) => {
      counterBox(ctx, x + 12 + ci * (cw + 6), top + 334 + ri * 66, cw, 60, cell[0], cell[1], cell[2]);
    });
  });
  label(ctx, '10 TOOLS COLLECTED', x + 14, top + 472, 14, INK, 'left', 900);
  PICKUP_KINDS.forEach((kind, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const bx = x + 12 + col * 71;
    const by = top + 484 + row * 48;
    panel(ctx, bx, by, 65, 44, run.inventory[kind.id] > 0 ? '#fef9c3' : 'rgba(255,255,255,0.55)', 'rgba(63,45,32,0.2)');
    drawPickupIcon(ctx, kind.id, bx + 20, by + 22, 13);
    label(ctx, '×' + run.inventory[kind.id], bx + 46, by + 23, 16, run.inventory[kind.id] > 0 ? INK : '#a8a29e', 'center', 900);
  });
  label(ctx, '8 HAZARDS IN THIS MAZE', x + 14, top + 590, 14, INK, 'left', 900);
  ENEMY_KINDS.forEach((kind, i) => {
    const count = run.enemies.filter((e) => e.kind === kind.id).length;
    const cx = x + 34 + i * 44;
    const cy = top + 622;
    ctx.globalAlpha = count > 0 ? 1 : 0.3;
    drawEnemyIcon(ctx, kind.id, cx, cy, 16, t, run, run.enemies.find((e) => e.kind === kind.id));
    label(ctx, '×' + count, cx, cy + 27, 14, INK, 'center', 900);
    ctx.globalAlpha = 1;
  });
  const quest = progress ? currentQuest(progress) : null;
  panel(ctx, x + 12, top + 660, w - 24, 30, '#fef9c3', '#f59e0b');
  label(ctx, quest ? '★ QUEST: ' + quest.name + '  ' + quest.have + '/' + quest.goal : '★ ALL 12 QUESTS DONE!',
    x + w / 2, top + 675, 16, '#92400e', 'center', 900);
}

export function drawHeader(ctx, run, modeName, difficultyName) {
  const world = WORLDS[run.spec.world];
  label(ctx, '🐻 BERRY BEAR MAZE FEST', 18, 32, 33, INK, 'left', 900);
  label(ctx, world.name + ' · ' + run.spec.name.toUpperCase(), 18, 62, 17, world.glow, 'left', 900);
  const chips = [
    run.spec.index !== undefined ? levelLabel(run.spec) : 'DEPTH ' + (run.spec.depth || 1),
    modeName,
    difficultyName,
    run.maze.cols + '×' + run.maze.rows + ' MAZE',
  ];
  let cx = 1168;
  ctx.font = '900 16px "Trebuchet MS", Verdana, sans-serif';
  for (let i = chips.length - 1; i >= 0; i--) {
    const w = ctx.measureText(chips[i]).width + 28;
    cx -= w;
    panel(ctx, cx, 14, w, 40, 'rgba(255,255,255,0.92)', world.wallTop);
    label(ctx, chips[i], cx + w / 2, 35, 16, INK, 'center', 900);
    cx -= 10;
  }
  label(ctx, 'Arrows / WASD move · click a corridor to step · L levels · B bestiary · R restart', 1168, 68, 14, '#57534e', 'right', 700);
}
