// Canvas rendering for the play screen: raised 2.5D vault walls with long
// shadows, glowing exit portal, part-filled minimap and a sidebar of big
// counted numerals. Everything is vector-drawn; no image assets.

import { formatClock } from './rng.js';
import { cellIndex } from './maze-gen.js';
import { ENEMY_KINDS, PICKUP_KINDS, enemyKind, pickupKind } from './entities.js';
import { lightRadius, minimapFill, trapRaised, gateClosed } from './state.js';
import { WORLDS, levelLabel } from './worlds.js';

export const VIEW = { w: 1280, h: 800 };
export const MAZE_RECT = { x: 16, y: 82, w: 856, h: 702 };
export const SIDE_RECT = { x: 888, y: 82, w: 376, h: 702 };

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
  ctx.strokeStyle = stroke || 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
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
  grad.addColorStop(0, '#0b0820');
  grad.addColorStop(0.55, world.panel);
  grad.addColorStop(1, '#05040d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let i = 0; i < 90; i++) {
    const x = hashDot(i, 1) * VIEW.w;
    const y = hashDot(i, 2) * VIEW.h;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillStyle = 'rgba(255,255,255,' + (0.14 * tw).toFixed(3) + ')';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let i = 0; i < 9; i++) {
    const bx = 60 + i * 145 + hashDot(i, 3) * 50;
    const bh = 90 + hashDot(i, 4) * 170;
    ctx.beginPath();
    ctx.moveTo(bx, VIEW.h);
    ctx.lineTo(bx + 26, VIEW.h - bh);
    ctx.lineTo(bx + 54, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
}

export function cellGeometry(maze, rect) {
  return { cw: rect.w / maze.cols, ch: rect.h / maze.rows, x0: rect.x, y0: rect.y };
}

export function cellCenter(geo, x, y) {
  return { x: geo.x0 + (x + 0.5) * geo.cw, y: geo.y0 + (y + 0.5) * geo.ch };
}

function drawFloor(ctx, run, geo, world) {
  const { maze } = run;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? world.floorA : world.floorB;
      ctx.fillRect(geo.x0 + x * geo.cw, geo.y0 + y * geo.ch, geo.cw + 1, geo.ch + 1);
      if (run.trail && run.trail.has(cellIndex(maze, x, y))) {
        const c = cellCenter(geo, x, y);
        ctx.fillStyle = 'rgba(253,224,71,0.15)';
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.min(geo.cw, geo.ch) * 0.17, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function wallSegment(ctx, x1, y1, x2, y2, thick, world) {
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = thick;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(x1 + thick * 0.35, y1 + thick * 0.55);
  ctx.lineTo(x2 + thick * 0.35, y2 + thick * 0.55);
  ctx.stroke();
  ctx.strokeStyle = world.wallSide;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + thick * 0.28);
  ctx.lineTo(x2, y2 + thick * 0.28);
  ctx.stroke();
  ctx.strokeStyle = world.wallTop;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = world.wallEdge;
  ctx.lineWidth = Math.max(2, thick * 0.16);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - thick * 0.30);
  ctx.lineTo(x2, y2 - thick * 0.30);
  ctx.stroke();
}

function drawWalls(ctx, run, geo, world) {
  const { maze } = run;
  const thick = Math.max(7, Math.min(geo.cw, geo.ch) * 0.36);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const walls = maze.walls[cellIndex(maze, x, y)];
      const left = geo.x0 + x * geo.cw;
      const top = geo.y0 + y * geo.ch;
      if (walls & 1) wallSegment(ctx, left, top, left + geo.cw, top, thick, world);
      if (walls & 8) wallSegment(ctx, left, top, left, top + geo.ch, thick, world);
      if (y === maze.rows - 1 && (walls & 4)) wallSegment(ctx, left, top + geo.ch, left + geo.cw, top + geo.ch, thick, world);
      if (x === maze.cols - 1 && (walls & 2)) wallSegment(ctx, left + geo.cw, top, left + geo.cw, top + geo.ch, thick, world);
    }
  }
}

export function drawPickupIcon(ctx, kind, cx, cy, r) {
  const meta = pickupKind(kind);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.85, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = meta.colour;
  ctx.strokeStyle = meta.colour;
  ctx.lineWidth = Math.max(2, r * 0.22);
  if (kind === 'gem') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.75, -r * 0.1);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.75, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.4, -r * 0.1);
    ctx.lineTo(-r * 0.4, -r * 0.1);
    ctx.closePath();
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
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-r * 0.16, 0, r * 0.32, r);
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.quadraticCurveTo(r * 0.75, -r * 0.25, r * 0.4, r * 0.15);
    ctx.quadraticCurveTo(0, r * 0.45, -r * 0.4, r * 0.15);
    ctx.quadraticCurveTo(-r * 0.75, -r * 0.25, 0, -r * 1.15);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -r * 0.25, r * 0.3, 0, Math.PI * 2);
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
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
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
    ctx.lineWidth = Math.max(1.6, r * 0.14);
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
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#701a75';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fdf4ff';
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r * 0.52);
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.4, r * 0.22);
    ctx.stroke();
  } else if (kind === 'checkpoint') {
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(-r * 0.12, -r, r * 0.24, r * 2);
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r);
    ctx.lineTo(r * 1.05, -r * 0.62);
    ctx.lineTo(r * 0.12, -r * 0.24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawEnemyIcon(ctx, kind, cx, cy, r, t, run, enemy) {
  const meta = enemyKind(kind);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.9, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'patroller') {
    ctx.fillStyle = meta.dark;
    roundRect(ctx, -r * 0.8, -r * 0.35, r * 1.6, r * 1.05, r * 0.3);
    ctx.fill();
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.arc(0, -r * 0.55, r * 0.62, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.55, r * 0.17, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.55, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#431407';
    ctx.fillRect(-r * 0.5, r * 0.28, r, r * 0.2);
  } else if (kind === 'chaser') {
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + Math.sin(t * 6) * 0.08;
      const rad = i % 2 === 0 ? r * 1.05 : r * 0.62;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.15, r * 0.2, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.15, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.12, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.12, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, r * 0.42);
    ctx.lineTo(-r * 0.15, r * 0.22);
    ctx.lineTo(r * 0.1, r * 0.42);
    ctx.lineTo(r * 0.35, r * 0.22);
    ctx.stroke();
  } else if (kind === 'sentry') {
    ctx.fillStyle = meta.dark;
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, r * 0.95);
    ctx.lineTo(0, -r * 0.15);
    ctx.lineTo(r * 0.7, r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#faf5ff';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.45, r * 0.95, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = meta.colour;
    ctx.beginPath();
    ctx.arc(0, -r * 0.45, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e1065';
    ctx.beginPath();
    ctx.arc(Math.sin(t * 1.7) * r * 0.16, -r * 0.45, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'trap') {
    const raised = run && enemy ? trapRaised(run, enemy) : true;
    ctx.fillStyle = '#44403c';
    roundRect(ctx, -r * 1.05, r * 0.35, r * 2.1, r * 0.55, r * 0.15);
    ctx.fill();
    ctx.fillStyle = raised ? '#e7e5e4' : '#78716c';
    const hgt = raised ? r * 1.25 : r * 0.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.42 - r * 0.17, r * 0.4);
      ctx.lineTo(i * r * 0.42, r * 0.4 - hgt);
      ctx.lineTo(i * r * 0.42 + r * 0.17, r * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = meta.colour;
    ctx.fillRect(-r * 1.05, r * 0.72, r * 2.1, r * 0.14);
  } else if (kind === 'gate') {
    const closed = run && enemy ? gateClosed(run, enemy) : true;
    ctx.fillStyle = meta.dark;
    roundRect(ctx, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2, r * 0.2);
    ctx.fill();
    ctx.fillStyle = closed ? meta.colour : 'rgba(148,163,184,0.35)';
    const bars = 4;
    for (let i = 0; i < bars; i++) {
      const bx = -r * 0.85 + i * r * 0.55;
      ctx.fillRect(bx, -r * 0.95, r * 0.3, closed ? r * 1.9 : r * 0.7);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 0.22);
  } else if (kind === 'wisp') {
    const bob = Math.sin(t * 3.2) * r * 0.16;
    const grad = ctx.createRadialGradient(0, bob, r * 0.1, 0, bob, r * 1.25);
    grad.addColorStop(0, 'rgba(207,250,254,0.95)');
    grad.addColorStop(0.45, 'rgba(103,232,249,0.55)');
    grad.addColorStop(1, 'rgba(22,78,99,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, bob, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#083344';
    ctx.beginPath();
    ctx.arc(-r * 0.28, bob - r * 0.1, r * 0.13, 0, Math.PI * 2);
    ctx.arc(r * 0.28, bob - r * 0.1, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawExitPortal(ctx, run, geo, t) {
  const c = cellCenter(geo, run.exit.x, run.exit.y);
  const r = Math.min(geo.cw, geo.ch) * 0.52;
  const pulse = 1 + Math.sin(t * 4) * 0.07;
  const beam = ctx.createLinearGradient(0, c.y - r * 4.4, 0, c.y);
  beam.addColorStop(0, 'rgba(74,222,128,0)');
  beam.addColorStop(1, 'rgba(74,222,128,0.34)');
  ctx.fillStyle = beam;
  ctx.fillRect(c.x - r * 0.55, c.y - r * 4.4, r * 1.1, r * 4.4);
  const glow = ctx.createRadialGradient(c.x, c.y, r * 0.2, c.x, c.y, r * 2.5);
  glow.addColorStop(0, 'rgba(187,247,208,0.85)');
  glow.addColorStop(0.45, 'rgba(34,197,94,0.38)');
  glow.addColorStop(1, 'rgba(34,197,94,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = Math.max(4, r * 0.3);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r * 0.82 * pulse, r * 1.02 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#dcfce7';
  ctx.lineWidth = Math.max(2, r * 0.13);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r * 0.55, r * 0.74, 0, t * 2.4, t * 2.4 + Math.PI * 1.35);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,253,244,0.92)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r * 0.34, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const signW = Math.max(64, r * 2.3);
  const signX = Math.max(MAZE_RECT.x + signW / 2 + 4, Math.min(MAZE_RECT.x + MAZE_RECT.w - signW / 2 - 4, c.x));
  let signY = c.y - r * 2.1;
  if (signY < MAZE_RECT.y + 18) signY = c.y + r * 2.1;
  panel(ctx, signX - signW / 2, signY - 14, signW, 28, '#052e16', '#4ade80');
  label(ctx, '★ EXIT ★', signX, signY + 1, 17, '#bbf7d0', 'center', 900);
}

function drawPlayer(ctx, run, geo, t) {
  const p = run.player;
  const c = cellCenter(geo, p.px, p.py);
  const r = Math.min(geo.cw, geo.ch) * 0.42;
  const bob = Math.sin(t * 9) * r * 0.07;
  const glow = ctx.createRadialGradient(c.x, c.y + bob, r * 0.2, c.x, c.y + bob, r * 2.3);
  glow.addColorStop(0, 'rgba(253,224,71,0.65)');
  glow.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y + bob, r * 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + r * 0.95, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  const dirs = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1] };
  const d = dirs[p.facing] || [1, 0];
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(c.x - d[0] * r * 0.55 - d[1] * r * 0.55, c.y + bob - d[1] * r * 0.55 + d[0] * r * 0.55);
  ctx.lineTo(c.x - d[0] * r * 1.7, c.y + bob - d[1] * r * 1.7 + Math.sin(t * 11) * r * 0.14);
  ctx.lineTo(c.x - d[0] * r * 0.55 + d[1] * r * 0.55, c.y + bob - d[1] * r * 0.55 - d[0] * r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(c.x, c.y + bob, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff7cc';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#422006';
  ctx.beginPath();
  ctx.arc(c.x + d[0] * r * 0.34 - d[1] * r * 0.3, c.y + bob + d[1] * r * 0.34 + d[0] * r * 0.3, r * 0.13, 0, Math.PI * 2);
  ctx.arc(c.x + d[0] * r * 0.34 + d[1] * r * 0.3, c.y + bob + d[1] * r * 0.34 - d[0] * r * 0.3, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  if (run.effects.shield) {
    ctx.strokeStyle = 'rgba(96,165,250,0.95)';
    ctx.lineWidth = Math.max(3, r * 0.2);
    ctx.setLineDash([r * 0.5, r * 0.3]);
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, r * 1.45, t * 2, t * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawFog(ctx, run, geo) {
  if (run.spec.fog <= 0) return;
  const radius = lightRadius(run);
  const { maze, player } = run;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const dist = Math.hypot(x - player.x, y - player.y);
      if (dist <= radius) continue;
      const alpha = Math.min(0.60, 0.16 + (dist - radius) * 0.07);
      ctx.fillStyle = 'rgba(3,2,14,' + alpha.toFixed(3) + ')';
      ctx.fillRect(geo.x0 + x * geo.cw, geo.y0 + y * geo.ch, geo.cw + 1, geo.ch + 1);
    }
  }
  const c = cellCenter(geo, player.px, player.py);
  const light = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, radius * Math.min(geo.cw, geo.ch) * 1.25);
  light.addColorStop(0, 'rgba(253,224,71,0.20)');
  light.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = light;
  ctx.fillRect(MAZE_RECT.x, MAZE_RECT.y, MAZE_RECT.w, MAZE_RECT.h);
}

function drawDoors(ctx, run, geo) {
  for (const door of run.doors) {
    const c = cellCenter(geo, door.x, door.y);
    const w = geo.cw * 0.92;
    const h = geo.ch * 0.92;
    ctx.save();
    ctx.globalAlpha = door.open ? 0.35 : 1;
    panel(ctx, c.x - w / 2, c.y - h / 2, w, h, '#451a03', '#fbbf24');
    ctx.fillStyle = '#b45309';
    for (let i = 0; i < 3; i++) ctx.fillRect(c.x - w / 2 + 4 + i * (w / 3), c.y - h / 2 + 4, w / 3 - 8, h - 8);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(c.x, c.y - h * 0.08, Math.min(w, h) * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(c.x - 3, c.y - h * 0.05, 6, h * 0.3);
    ctx.restore();
  }
}

export function drawMazeScene(ctx, run, t) {
  const world = WORLDS[run.spec.world];
  const geo = cellGeometry(run.maze, MAZE_RECT);
  panel(ctx, MAZE_RECT.x - 4, MAZE_RECT.y - 4, MAZE_RECT.w + 8, MAZE_RECT.h + 8, world.panel, world.wallEdge);
  ctx.save();
  roundRect(ctx, MAZE_RECT.x, MAZE_RECT.y, MAZE_RECT.w, MAZE_RECT.h, 10);
  ctx.clip();
  drawFloor(ctx, run, geo, world);
  const start = cellCenter(geo, run.start.x, run.start.y);
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.arc(start.x, start.y, Math.min(geo.cw, geo.ch) * 0.42, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, 'START', Math.max(MAZE_RECT.x + 52, start.x), Math.max(MAZE_RECT.y + 12, start.y - Math.min(geo.cw, geo.ch) * 0.62), 12, '#e0e7ff', 'center', 900);
  const iconR = Math.min(geo.cw, geo.ch) * 0.34;
  for (const pickup of run.pickups) {
    if (pickup.taken) continue;
    const c = cellCenter(geo, pickup.x, pickup.y);
    const bob = Math.sin(t * 3 + pickup.x * 1.3 + pickup.y) * 2;
    drawPickupIcon(ctx, pickup.kind, c.x, c.y + bob, pickup.kind === 'gem' ? iconR * 0.8 : iconR);
  }
  drawDoors(ctx, run, geo);
  drawWalls(ctx, run, geo, world);
  for (const enemy of run.enemies) {
    const c = cellCenter(geo, enemy.px, enemy.py);
    drawEnemyIcon(ctx, enemy.kind, c.x, c.y, Math.min(geo.cw, geo.ch) * 0.40, t, run, enemy);
  }
  drawFog(ctx, run, geo);
  drawExitPortal(ctx, run, geo, t);
  drawPlayer(ctx, run, geo, t);
  for (const popup of run.popups) {
    const c = cellCenter(geo, popup.x, popup.y);
    const age = run.elapsed - popup.born;
    const y = Math.max(MAZE_RECT.y + 20, c.y - Math.min(geo.cw, geo.ch) * 0.9 - age * 26);
    ctx.font = '900 19px "Trebuchet MS", Verdana, sans-serif';
    const w = ctx.measureText(popup.text).width + 22;
    const px = Math.max(MAZE_RECT.x + w / 2 + 4, Math.min(MAZE_RECT.x + MAZE_RECT.w - w / 2 - 4, c.x));
    panel(ctx, px - w / 2, y - 15, w, 30, 'rgba(5,4,18,0.92)', popup.colour);
    label(ctx, popup.text, px, y + 1, 19, popup.colour, 'center', 900);
  }
  ctx.restore();
  return geo;
}

export function drawMinimap(ctx, run, x, y, w, h) {
  const world = WORLDS[run.spec.world];
  panel(ctx, x, y, w, h, '#070716', world.wallEdge);
  label(ctx, 'MAP FILLS AS YOU GO', x + 14, y + 19, 15, '#e0e7ff', 'left', 900);
  const fill = Math.round(minimapFill(run) * 100);
  label(ctx, fill + '%', x + w - 14, y + 19, 22, '#4ade80', 'right', 900);
  const mx = x + 12;
  const my = y + 36;
  const mw = w - 24;
  const mh = h - 48;
  const cw = mw / run.maze.cols;
  const ch = mh / run.maze.rows;
  for (let cy = 0; cy < run.maze.rows; cy++) {
    for (let cx = 0; cx < run.maze.cols; cx++) {
      const seen = run.explored.has(cellIndex(run.maze, cx, cy));
      ctx.fillStyle = seen ? '#312e5f' : '#101024';
      ctx.fillRect(mx + cx * cw, my + cy * ch, cw + 0.5, ch + 0.5);
      if (!seen) {
        ctx.fillStyle = 'rgba(148,163,216,0.20)';
        ctx.fillRect(mx + (cx + 0.45) * cw, my + (cy + 0.45) * ch, Math.max(1.4, cw * 0.12), Math.max(1.4, ch * 0.12));
      }
    }
  }
  ctx.strokeStyle = world.wallEdge;
  ctx.lineWidth = Math.max(1.4, Math.min(cw, ch) * 0.22);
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
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(mx + (pickup.x + 0.5) * cw, my + (pickup.y + 0.5) * ch, Math.max(2, cw * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
  if (run.seenExit) {
    const ex = mx + (run.exit.x + 0.5) * cw;
    const ey = my + (run.exit.y + 0.5) * ch;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(5, cw * 0.48), 0, Math.PI * 2);
    ctx.fill();
    label(ctx, 'EXIT', Math.max(mx + 18, Math.min(mx + mw - 18, ex)), Math.max(my + 9, ey - Math.max(11, ch * 0.8)), 12, '#bbf7d0', 'center', 900);
  }
  const px = mx + (run.player.x + 0.5) * cw;
  const py = my + (run.player.y + 0.5) * ch;
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(4.5, cw * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function counterBox(ctx, x, y, w, h, name, value, colour) {
  panel(ctx, x, y, w, h, 'rgba(255,255,255,0.055)', 'rgba(255,255,255,0.14)');
  label(ctx, name, x + w / 2, y + 16, 13, '#a5b4fc', 'center', 900);
  label(ctx, value, x + w / 2, y + h - 24, 32, colour, 'center', 900);
}

export function drawSidebar(ctx, run, t) {
  const world = WORLDS[run.spec.world];
  const x = SIDE_RECT.x;
  const w = SIDE_RECT.w;
  panel(ctx, x, SIDE_RECT.y, w, SIDE_RECT.h, 'rgba(10,8,28,0.94)', world.wallEdge);
  panel(ctx, x + 12, SIDE_RECT.y + 12, w - 24, 52, '#052e16', '#4ade80');
  label(ctx, '➜ REACH THE EXIT PORTAL', x + w / 2, SIDE_RECT.y + 38, 21, '#bbf7d0', 'center', 900);
  drawMinimap(ctx, run, x + 12, SIDE_RECT.y + 74, w - 24, 196);
  const timeText = run.mode === 'sprint' ? formatClock(run.timeLeft) : formatClock(run.elapsed);
  const timeName = run.mode === 'sprint' ? 'TIME LEFT' : 'RUN TIME';
  panel(ctx, x + 12, SIDE_RECT.y + 280, w - 24, 92, 'rgba(255,255,255,0.06)', run.mode === 'sprint' && run.timeLeft < 20 ? '#ef4444' : world.accent);
  label(ctx, '⏱ ' + timeName + '   ·   PAR ' + formatClock(run.spec.par), x + w / 2, SIDE_RECT.y + 302, 15, '#c7d2fe', 'center', 900);
  label(ctx, timeText, x + w / 2, SIDE_RECT.y + 340, 52, run.mode === 'sprint' && run.timeLeft < 20 ? '#fca5a5' : '#ffffff', 'center', 900);
  const cw = (w - 36) / 3;
  const rows = [
    [['STEPS', String(run.steps), '#ffffff'], ['GEMS', run.gems + '/' + run.gemsTotal, '#22d3ee'], ['KEYS', String(run.keys), '#fbbf24']],
    [['DEATHS', String(run.deaths), '#fca5a5'], ['LEVEL', run.spec.index !== undefined ? (run.spec.index + 1) + '/24' : String(run.spec.depth || 1), '#ffffff'], ['SHIELD', run.effects.shield ? 'ON' : '—', '#60a5fa']],
  ];
  rows.forEach((row, ri) => {
    row.forEach((cell, ci) => {
      counterBox(ctx, x + 12 + ci * (cw + 6), SIDE_RECT.y + 382 + ri * 76, cw, 68, cell[0], cell[1], cell[2]);
    });
  });
  label(ctx, 'TOOLS COLLECTED', x + 14, SIDE_RECT.y + 548, 14, '#a5b4fc', 'left', 900);
  PICKUP_KINDS.forEach((kind, i) => {
    const cx = x + 34 + i * 44;
    const cy = SIDE_RECT.y + 580;
    panel(ctx, cx - 20, cy - 24, 40, 52, run.inventory[kind.id] > 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.12)');
    drawPickupIcon(ctx, kind.id, cx, cy - 4, 12);
    label(ctx, '×' + run.inventory[kind.id], cx, cy + 17, 14, run.inventory[kind.id] > 0 ? '#ffffff' : '#64748b', 'center', 900);
  });
  label(ctx, 'HAZARDS IN THIS VAULT', x + 14, SIDE_RECT.y + 626, 14, '#a5b4fc', 'left', 900);
  ENEMY_KINDS.forEach((kind, i) => {
    const count = run.enemies.filter((e) => e.kind === kind.id).length;
    const cx = x + 34 + i * 60;
    const cy = SIDE_RECT.y + 656;
    ctx.globalAlpha = count > 0 ? 1 : 0.32;
    drawEnemyIcon(ctx, kind.id, cx, cy, 15, t, run, run.enemies.find((e) => e.kind === kind.id));
    label(ctx, '×' + count, cx, cy + 26, 14, '#ffffff', 'center', 900);
    ctx.globalAlpha = 1;
  });
}

export function drawHeader(ctx, run, modeName, difficultyName) {
  const world = WORLDS[run.spec.world];
  label(ctx, '◆ PRISM DEPTHS', 18, 34, 34, '#ffffff', 'left', 900);
  label(ctx, world.name + ' · ' + run.spec.name.toUpperCase(), 18, 62, 17, world.glow, 'left', 900);
  const chips = [
    run.spec.index !== undefined ? levelLabel(run.spec) : 'DEPTH ' + (run.spec.depth || 1),
    modeName,
    difficultyName,
    run.maze.cols + '×' + run.maze.rows + ' MAZE',
  ];
  let cx = VIEW.w - 18;
  ctx.font = '900 16px "Trebuchet MS", Verdana, sans-serif';
  for (let i = chips.length - 1; i >= 0; i--) {
    const w = ctx.measureText(chips[i]).width + 28;
    cx -= w;
    panel(ctx, cx, 16, w, 40, 'rgba(255,255,255,0.07)', world.accent);
    label(ctx, chips[i], cx + w / 2, 37, 16, '#ffffff', 'center', 900);
    cx -= 10;
  }
  label(ctx, 'Arrows / WASD move · click a corridor to step · L levels · B bestiary · R restart', VIEW.w - 18, 68, 14, '#8f88c9', 'right', 700);
}
