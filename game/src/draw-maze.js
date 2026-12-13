// The board itself: wide pale corridors, chunky 2.5D hedge walls with
// a lit top face and a long soft shadow, a dotted trail behind Bram,
// and a giant glowing exit gate that cannot be missed at any size.
import { drawBear, drawHazard, drawBerry, drawToolBadge, roundRect } from './draw-actors.js';
import { TOOLS } from './tools-quests.js';
import { exploredPercent } from './play-engine.js';

export const BOARD = { x: 18, y: 152, w: 912, h: 590 };
export const PANEL = { x: 946, y: 152, w: 316, h: 590 };

export function cellGeometry(maze) {
  const sx = BOARD.w / maze.cols, sy = BOARD.h / maze.rows;
  return { sx, sy, size: Math.min(sx, sy), ox: BOARD.x, oy: BOARD.y };
}

export function cellCentre(geo, cell) {
  return { x: geo.ox + (cell.x + 0.5) * geo.sx, y: geo.oy + (cell.y + 0.5) * geo.sy };
}

function wallSegment(ctx, x1, y1, x2, y2, thick, world) {
  ctx.lineCap = 'round';
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  ctx.strokeStyle = 'rgba(8,22,14,0.45)'; ctx.lineWidth = thick * 1.04;
  ctx.beginPath(); ctx.moveTo(x1 + 9, y1 + 13); ctx.lineTo(x2 + 9, y2 + 13); ctx.stroke();
  ctx.strokeStyle = world.wallShade; ctx.lineWidth = thick;
  ctx.beginPath(); ctx.moveTo(x1, y1 + thick * 0.38); ctx.lineTo(x2, y2 + thick * 0.38); ctx.stroke();
  ctx.strokeStyle = world.wallSide; ctx.lineWidth = thick;
  ctx.beginPath(); ctx.moveTo(x1, y1 + thick * 0.18); ctx.lineTo(x2, y2 + thick * 0.18); ctx.stroke();
  const face = ctx.createLinearGradient(
    x1 - nx * thick * 0.5, y1 - ny * thick * 0.5,
    x1 + nx * thick * 0.5, y1 + ny * thick * 0.5);
  face.addColorStop(0, world.wallGlow || world.wallTop);
  face.addColorStop(0.45, world.wallTop);
  face.addColorStop(1, world.wallSide);
  ctx.strokeStyle = face; ctx.lineWidth = thick * 0.94;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const seed = Math.abs(Math.round(x1 * 3 + y1 * 7 + x2 + y2 * 5));
  const speckles = Math.max(2, Math.floor(len / 17));
  for (let i = 0; i < speckles; i++) {
    const t = (i + 0.5) / speckles;
    const wobble = (((seed >> (i % 9)) + i * 37) % 11) / 11 - 0.5;
    const px = x1 + dx * t + nx * wobble * thick * 0.55;
    const py = y1 + dy * t + ny * wobble * thick * 0.55;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.30)' : 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.arc(px, py, thick * (0.09 + (i % 3) * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(3, thick * 0.2);
  ctx.beginPath();
  ctx.moveTo(x1 - nx * thick * 0.26, y1 - ny * thick * 0.26);
  ctx.lineTo(x2 - nx * thick * 0.26, y2 - ny * thick * 0.26);
  ctx.stroke();
}

export function drawGlowGate(ctx, cx, cy, size, pulse) {
  const w = size * 1.34, h = size * 1.72;
  ctx.save(); ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, size * (2.1 + pulse * 0.25));
  glow.addColorStop(0, 'rgba(255,210,62,0.85)');
  glow.addColorStop(0.55, 'rgba(255,176,46,0.35)');
  glow.addColorStop(1, 'rgba(255,176,46,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, size * 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  roundRect(ctx, -w / 2, -h / 2, w, h, w * 0.42); ctx.fill();
  const inner = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  inner.addColorStop(0, '#ffe873'); inner.addColorStop(1, '#ff9d2e');
  ctx.fillStyle = inner;
  roundRect(ctx, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, w * 0.36); ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = '#8a5a00';
  roundRect(ctx, -w / 2, -h / 2, w, h, w * 0.42); ctx.stroke();
  ctx.fillStyle = '#7a4a00';
  ctx.font = '900 ' + Math.round(size * 0.52) + 'px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 0, -h * 0.2);
  ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = size * 0.16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) {
    const yy = h * 0.02 + i * size * 0.42;
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, yy); ctx.lineTo(0, yy + size * 0.3); ctx.lineTo(size * 0.34, yy);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBoard(ctx, run, view) {
  const world = run.world, maze = run.maze, geo = cellGeometry(maze);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 800);
  skyGrad.addColorStop(0, world.sky); skyGrad.addColorStop(1, world.floorAlt);
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 26; i++) {
    const px = (i * 173) % 1280, py = (i * 97) % 800;
    ctx.beginPath(); ctx.arc(px, py, 14 + (i % 4) * 7, 0, Math.PI * 2); ctx.fill();
  }
  roundRect(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.w + 20, BOARD.h + 20, 26);
  ctx.fillStyle = world.wallShade; ctx.fill();
  roundRect(ctx, geo.ox - 6, geo.oy - 6, geo.sx * maze.cols + 12, geo.sy * maze.rows + 12, 18);
  const floorGrad = ctx.createLinearGradient(0, geo.oy, 0, geo.oy + geo.sy * maze.rows);
  floorGrad.addColorStop(0, world.floor);
  floorGrad.addColorStop(1, world.floorDeep || world.floorAlt);
  ctx.fillStyle = floorGrad; ctx.fill();
  for (const cell of maze.cells) {
    if ((cell.x + cell.y) % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(geo.ox + cell.x * geo.sx, geo.oy + cell.y * geo.sy, geo.sx, geo.sy);
  }
  const pool = ctx.createRadialGradient(
    geo.ox + geo.sx * maze.cols * 0.72, geo.oy + geo.sy * maze.rows * 0.2, 30,
    geo.ox + geo.sx * maze.cols * 0.72, geo.oy + geo.sy * maze.rows * 0.2,
    geo.sx * maze.cols * 0.75);
  pool.addColorStop(0, 'rgba(255,255,255,0.28)');
  pool.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(geo.ox, geo.oy, geo.sx * maze.cols, geo.sy * maze.rows);
  for (const berry of run.berries) {
    if (!berry.got) { const c = cellCentre(geo, berry); drawBerry(ctx, c.x, c.y, geo.size * 0.26); }
  }
  for (const item of run.toolsOnFloor) {
    if (item.got) continue;
    const tool = TOOLS.find((t) => t.id === item.toolId);
    const c = cellCentre(geo, item);
    drawToolBadge(ctx, tool, c.x, c.y, geo.size * 0.72, true);
  }
  if (run.trail.length > 1) {
    ctx.fillStyle = 'rgba(216,31,38,0.75)';
    const step = Math.max(1, Math.floor(run.trail.length / 60));
    for (let i = 0; i < run.trail.length; i += step) {
      const c = cellCentre(geo, run.trail[i]);
      ctx.beginPath(); ctx.arc(c.x, c.y, geo.size * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  }
  const thick = Math.max(13, geo.size * 0.27);
  for (const cell of maze.cells) {
    const x0 = geo.ox + cell.x * geo.sx, y0 = geo.oy + cell.y * geo.sy;
    const x1 = x0 + geo.sx, y1 = y0 + geo.sy;
    if (cell.walls.n) wallSegment(ctx, x0, y0, x1, y0, thick, world);
    if (cell.walls.w) wallSegment(ctx, x0, y0, x0, y1, thick, world);
    if (cell.y === maze.rows - 1 && cell.walls.s) wallSegment(ctx, x0, y1, x1, y1, thick, world);
    if (cell.x === maze.cols - 1 && cell.walls.e) wallSegment(ctx, x1, y0, x1, y1, thick, world);
  }
  const startRaw = cellCentre(geo, maze.start);
  const startC = { x: startRaw.x + geo.size * 0.24, y: startRaw.y - geo.size * 0.24 };
  ctx.fillStyle = '#2e9e5b';
  ctx.beginPath(); ctx.arc(startC.x, startC.y, geo.size * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 ' + Math.round(geo.size * 0.3) + 'px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GO', startC.x, startC.y + 1);
  const exitC = cellCentre(geo, maze.exit);
  const gateSize = geo.size * 1.22;
  const gateX = Math.min(exitC.x - geo.size * 0.2,
    BOARD.x + BOARD.w - gateSize * 0.72);
  const gateY = Math.max(exitC.y + geo.size * 0.3,
    BOARD.y + gateSize * 0.92);
  drawGlowGate(ctx, gateX, gateY, gateSize, view.pulse || 0);
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const ax = gateX - geo.sx * (1.15 + i * 0.62);
    ctx.globalAlpha = 0.98 - i * 0.26;
    ctx.beginPath();
    ctx.moveTo(ax - geo.size * 0.26, gateY - geo.size * 0.42);
    ctx.lineTo(ax + geo.size * 0.3, gateY);
    ctx.lineTo(ax - geo.size * 0.26, gateY + geo.size * 0.42);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const hazard of run.hazards) {
    const raw = cellCentre(geo, hazard);
    const c = {
      x: Math.max(BOARD.x + geo.size * 0.55,
        Math.min(BOARD.x + BOARD.w - geo.size * 0.55, raw.x)),
      y: Math.max(BOARD.y + geo.size * 0.55,
        Math.min(BOARD.y + BOARD.h - geo.size * 0.55, raw.y)),
    };
    if (view.chaseLines) {
      ctx.strokeStyle = 'rgba(216,31,38,0.7)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(c.x - geo.size * 0.72, c.y + i * geo.size * 0.3);
        ctx.lineTo(c.x - geo.size * 1.45, c.y + i * geo.size * 0.38);
        ctx.stroke();
      }
    }
    drawHazard(ctx, hazard.kind, c.x, c.y, geo.size * 0.62);
  }
  const bearC = view.bearAt || cellCentre(geo, run.player);
  if (run.shieldUp || view.shieldRing) {
    ctx.strokeStyle = 'rgba(80,190,255,0.95)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(bearC.x, bearC.y, geo.size * 1.02, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(80,190,255,0.16)';
    ctx.beginPath(); ctx.arc(bearC.x, bearC.y, geo.size * 1.02, 0, Math.PI * 2); ctx.fill();
  }
  drawBear(ctx, bearC.x, bearC.y, geo.size * (view.bearScale || 0.58), view.mood || 'happy');
  for (const floater of run.floaters) {
    const c = cellCentre(geo, floater);
    ctx.font = '900 ' + Math.round(geo.size * 0.88) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 11; ctx.strokeStyle = '#ffffff';
    const fy = c.y - geo.size * 1.52;
    const fx = c.x + geo.size * 0.58;
    ctx.strokeText(floater.text, fx, fy);
    ctx.fillStyle = floater.colour; ctx.fillText(floater.text, fx, fy);
  }
  return geo;
}

export function drawMinimap(ctx, run, x, y, w, h) {
  const maze = run.maze;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = '#10251a'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
  const cw = (w - 24) / maze.cols, ch = (h - 58) / maze.rows;
  const size = Math.min(cw, ch);
  const ox = x + (w - size * maze.cols) / 2, oy = y + 44;
  for (const cell of maze.cells) {
    const known = run.mapRevealed || run.explored.has(cell.x + ',' + cell.y);
    ctx.fillStyle = known ? '#ffe9a8' : '#2c4a38';
    ctx.fillRect(ox + cell.x * size + 1, oy + cell.y * size + 1, size - 2, size - 2);
  }
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(ox + maze.exit.x * size - 2, oy + maze.exit.y * size - 2, size + 4, size + 4);
  ctx.fillStyle = '#e81f3c';
  ctx.beginPath();
  ctx.arc(ox + (run.player.x + 0.5) * size, oy + (run.player.y + 0.5) * size,
    Math.max(5, size * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px Verdana, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('MAP ' + exploredPercent(run) + '%', x + 16, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23e'; ctx.fillText('EXIT', x + w - 16, y + 24);
}
