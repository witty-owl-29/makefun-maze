// Non-play screens: the 24-vault level atlas, and the bestiary / tools /
// results / mode-select board. Both return clickable regions so mouse and
// keyboard players get the same game.

import { formatClock } from './rng.js';
import { ENEMY_KINDS, PICKUP_KINDS } from './entities.js';
import { WORLDS, LEVELS, MODES, DIFFICULTIES } from './worlds.js';
import { VIEW, panel, label, drawBackdrop, drawEnemyIcon, drawPickupIcon } from './render.js';

export function starText(stars) {
  return '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
}

export function progressTotals(progress) {
  let stars = 0;
  let cleared = 0;
  for (const entry of Object.values(progress.levels || {})) {
    stars += entry.stars || 0;
    if (entry.best) cleared++;
  }
  return { stars, cleared, gems: progress.totalGems || 0 };
}

function screenTitle(ctx, title, subtitle) {
  label(ctx, '◆ PRISM DEPTHS', 24, 36, 32, '#ffffff', 'left', 900);
  label(ctx, title, VIEW.w - 24, 34, 30, '#fde047', 'right', 900);
  label(ctx, subtitle, VIEW.w - 24, 64, 16, '#a5b4fc', 'right', 800);
}

export function drawLevelSelect(ctx, progress, mode, difficulty, t) {
  drawBackdrop(ctx, WORLDS[2], t);
  screenTitle(ctx, 'VAULT ATLAS — 24 LEVELS', 'Click a vault to race it · L or Esc returns to the maze');
  const totals = progressTotals(progress);
  const unlocked = progress.unlocked || 1;
  const chips = [
    '★ ' + totals.stars + ' / 72 STARS',
    '◆ ' + totals.gems + ' GEMS BANKED',
    totals.cleared + ' / 24 VAULTS CLEARED',
    'MODE: ' + mode.toUpperCase(),
    'PACE: ' + difficulty.toUpperCase(),
  ];
  let cx = 24;
  ctx.font = '900 16px "Trebuchet MS", Verdana, sans-serif';
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 28;
    panel(ctx, cx, 82, w, 38, 'rgba(255,255,255,0.07)', '#38bdf8');
    label(ctx, chip, cx + w / 2, 102, 16, '#ffffff', 'center', 900);
    cx += w + 10;
  }
  const regions = [];
  WORLDS.forEach((world, wi) => {
    const bandY = 134 + wi * 162;
    panel(ctx, 24, bandY, VIEW.w - 48, 150, world.panel, world.wallEdge);
    label(ctx, (wi + 1) + ' · ' + world.name, 44, bandY + 26, 24, world.glow, 'left', 900);
    label(ctx, world.tagline, 44, bandY + 52, 15, '#c7d2fe', 'left', 700);
    const hazards = wi === 0 ? 'Patrollers · sentries · spikes · shift gates'
      : wi === 1 ? '+ Chasers hunt you · first fog'
        : wi === 2 ? '+ Gloom wisps dim your light'
          : 'Every hazard · deepest fog';
    label(ctx, hazards, 44, bandY + 78, 14, world.accent, 'left', 800);
    label(ctx, 'WORLD ' + (wi + 1) + ' / 4', 44, bandY + 118, 14, '#8f88c9', 'left', 900);
    for (let step = 0; step < 6; step++) {
      const level = LEVELS[wi * 6 + step];
      const x = 330 + step * 152;
      const y = bandY + 14;
      const w = 140;
      const h = 122;
      const locked = level.index >= unlocked;
      const saved = (progress.levels || {})[level.index] || {};
      panel(ctx, x, y, w, h, locked ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.08)', locked ? 'rgba(255,255,255,0.18)' : world.accent);
      label(ctx, String(level.index + 1), x + 16, y + 24, 30, locked ? '#64748b' : '#ffffff', 'left', 900);
      label(ctx, level.cols + '×' + level.rows, x + w - 12, y + 22, 15, '#a5b4fc', 'right', 900);
      if (locked) {
        label(ctx, '🔒', x + w / 2, y + 50, 28, '#94a3b8', 'center', 900);
        label(ctx, 'LOCKED', x + w / 2, y + 76, 14, '#64748b', 'center', 900);
      } else {
        label(ctx, starText(saved.stars || 0), x + w / 2, y + 56, 24, '#fde047', 'center', 900);
        label(ctx, saved.best ? 'BEST ' + formatClock(saved.best) : 'PAR ' + formatClock(level.par), x + w / 2, y + 84, 15, saved.best ? '#4ade80' : '#c7d2fe', 'center', 900);
      }
      const words = level.name.split(' ');
      const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
      const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
      label(ctx, line1.toUpperCase(), x + w / 2, y + h - 24, 12.5, locked ? '#64748b' : world.glow, 'center', 900);
      if (line2) label(ctx, line2.toUpperCase(), x + w / 2, y + h - 9, 12.5, locked ? '#64748b' : world.glow, 'center', 900);
      if (!locked) regions.push({ x, y, w, h, action: 'level', data: level.index });
    }
  });
  return regions;
}

function wrapRule(ctx, text, x, y, maxWidth, size, colour) {
  ctx.font = '700 ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  const words = text.split(' ');
  let line = '';
  let ly = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      label(ctx, line, x, ly, size, colour, 'left', 700);
      line = word;
      ly += size + 4;
    } else {
      line = trial;
    }
  }
  if (line) label(ctx, line, x, ly, size, colour, 'left', 700);
  return ly;
}

export function drawBestiary(ctx, progress, lastRun, mode, difficulty, t) {
  drawBackdrop(ctx, WORLDS[3], t);
  screenTitle(ctx, 'BESTIARY · TOOLS · RESULTS', 'Every hazard and tool below is live in the maze · B or Esc returns');
  const regions = [];
  label(ctx, '6 HAZARDS — KNOW THEIR SILHOUETTES', 24, 96, 19, '#fca5a5', 'left', 900);
  ENEMY_KINDS.forEach((kind, i) => {
    const x = 24 + (i % 3) * 272;
    const y = 112 + Math.floor(i / 3) * 148;
    panel(ctx, x, y, 260, 136, 'rgba(255,255,255,0.055)', kind.colour);
    drawEnemyIcon(ctx, kind.id, x + 46, y + 52, 30, t, null, null);
    label(ctx, kind.name, x + 92, y + 30, 19, '#ffffff', 'left', 900);
    label(ctx, 'DANGER ' + '●'.repeat(kind.danger) + '○'.repeat(5 - kind.danger), x + 92, y + 56, 14, kind.colour, 'left', 900);
    wrapRule(ctx, kind.rule, x + 16, y + 92, 228, 14.5, '#c7d2fe');
  });
  label(ctx, '8 TOOLS — CHANGE YOUR ROUTE', 24, 436, 19, '#fde68a', 'left', 900);
  PICKUP_KINDS.forEach((kind, i) => {
    const x = 24 + (i % 4) * 206;
    const y = 452 + Math.floor(i / 4) * 118;
    panel(ctx, x, y, 194, 106, 'rgba(255,255,255,0.055)', kind.colour);
    drawPickupIcon(ctx, kind.id, x + 34, y + 36, 20);
    label(ctx, kind.name, x + 64, y + 36, 15.5, '#ffffff', 'left', 900);
    wrapRule(ctx, kind.rule, x + 14, y + 68, 168, 13.5, '#c7d2fe');
  });
  const rx = 852;
  panel(ctx, rx, 88, 404, 322, 'rgba(255,255,255,0.055)', '#4ade80');
  label(ctx, 'LAST RUN RESULT', rx + 202, 114, 20, '#bbf7d0', 'center', 900);
  if (lastRun) {
    label(ctx, starText(lastRun.stars), rx + 202, 152, 40, '#fde047', 'center', 900);
    const lines = [
      ['TIME', formatClock(lastRun.elapsed) + '  (par ' + formatClock(lastRun.spec.par) + ')'],
      ['STEPS', String(lastRun.steps)],
      ['GEMS', lastRun.gems + ' / ' + lastRun.gemsTotal],
      ['DEATHS', String(lastRun.deaths)],
      ['SCORE', String(lastRun.score)],
      ['VAULT', lastRun.spec.name.toUpperCase()],
    ];
    lines.forEach((line, i) => {
      label(ctx, line[0], rx + 28, 196 + i * 34, 16, '#a5b4fc', 'left', 900);
      label(ctx, line[1], rx + 376, 196 + i * 34, 20, '#ffffff', 'right', 900);
    });
  } else {
    label(ctx, 'Finish a vault to fill this board.', rx + 202, 200, 17, '#c7d2fe', 'center', 800);
  }
  label(ctx, 'CHOOSE YOUR MODE', rx, 436, 19, '#93c5fd', 'left', 900);
  MODES.forEach((m, i) => {
    const y = 452 + i * 64;
    const active = mode === m.id;
    panel(ctx, rx, y, 404, 56, active ? 'rgba(59,130,246,0.30)' : 'rgba(255,255,255,0.05)', active ? '#60a5fa' : 'rgba(255,255,255,0.18)');
    label(ctx, (active ? '▶ ' : '') + m.name, rx + 18, y + 20, 19, '#ffffff', 'left', 900);
    label(ctx, m.blurb, rx + 18, y + 42, 13.5, '#c7d2fe', 'left', 700);
    regions.push({ x: rx, y, w: 404, h: 56, action: 'mode', data: m.id });
  });
  label(ctx, 'PACE — ENEMY SPEED + FOG', rx, 656, 17, '#f0abfc', 'left', 900);
  DIFFICULTIES.forEach((d, i) => {
    const x = rx + i * 138;
    const active = difficulty === d.id;
    panel(ctx, x, 672, 128, 52, active ? 'rgba(192,38,211,0.32)' : 'rgba(255,255,255,0.05)', active ? '#e879f9' : 'rgba(255,255,255,0.18)');
    label(ctx, d.name, x + 64, 690, 17, '#ffffff', 'center', 900);
    label(ctx, 'score ×' + d.scoreMul, x + 64, 712, 13, '#e9d5ff', 'center', 800);
    regions.push({ x, y: 672, w: 128, h: 52, action: 'difficulty', data: d.id });
  });
  const totals = progressTotals(progress);
  label(ctx, '★ ' + totals.stars + '/72 · ◆ ' + totals.gems + ' gems · ' + totals.cleared + '/24 cleared',
    24, 772, 18, '#e0e7ff', 'left', 900);
  label(ctx, 'Arrows/WASD or click to move · wrong turns cost time', VIEW.w - 24, 772, 15, '#8f88c9', 'right', 800);
  return regions;
}

export function drawWinOverlay(ctx, run, hasNext) {
  ctx.fillStyle = 'rgba(3,2,14,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 390, 196, 500, 408, '#0d0a26', '#4ade80');
  label(ctx, '★ EXIT REACHED! ★', 640, 248, 38, '#bbf7d0', 'center', 900);
  label(ctx, starText(run.stars), 640, 302, 52, '#fde047', 'center', 900);
  const lines = [
    ['TIME', formatClock(run.elapsed) + ' / par ' + formatClock(run.spec.par)],
    ['STEPS', String(run.steps)],
    ['GEMS', run.gems + ' / ' + run.gemsTotal],
    ['DEATHS', String(run.deaths)],
    ['SCORE', String(run.score)],
  ];
  lines.forEach((line, i) => {
    label(ctx, line[0], 470, 356 + i * 36, 17, '#a5b4fc', 'left', 900);
    label(ctx, line[1], 810, 356 + i * 36, 22, '#ffffff', 'right', 900);
  });
  label(ctx, hasNext ? 'Enter / click — next vault' : 'Enter / click — vault atlas', 640, 560, 19, '#ffffff', 'center', 900);
  return [{ x: 390, y: 196, w: 500, h: 408, action: 'next', data: null }];
}
