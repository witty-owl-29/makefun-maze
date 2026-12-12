// Non-play screens: the 48-maze festival atlas (6 worlds × 8), and the
// bestiary / tools / quests / results board. Both return clickable
// regions so mouse and keyboard players get the same game.

import { formatClock } from './rng.js';
import { ENEMY_KINDS, PICKUP_KINDS, questStatus } from './entities.js';
import { WORLDS, LEVELS, MODES, DIFFICULTIES } from './worlds.js';
import { VIEW, INK, panel, label, drawBackdrop, drawEnemyIcon, drawPickupIcon } from './render.js';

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
  label(ctx, '🐻 BERRY BEAR MAZE FEST', 24, 34, 30, INK, 'left', 900);
  label(ctx, title, VIEW.w - 118, 32, 29, '#b45309', 'right', 900);
  label(ctx, subtitle, VIEW.w - 118, 60, 15, '#57534e', 'right', 800);
}

export function drawLevelSelect(ctx, progress, mode, difficulty, t) {
  drawBackdrop(ctx, WORLDS[2], t);
  screenTitle(ctx, 'FESTIVAL ATLAS — 48 MAZES', 'Click a maze to race it · L or Esc returns to the maze');
  const totals = progressTotals(progress);
  const unlocked = progress.unlocked || 1;
  const questsDone = questStatus(progress).filter((q) => q.done).length;
  const chips = [
    '★ ' + totals.stars + ' / 144 STARS',
    '🍓 ' + totals.gems + ' BERRIES BANKED',
    totals.cleared + ' / 48 MAZES CLEARED',
    '★ ' + questsDone + ' / 12 QUESTS',
    'MODE: ' + mode.toUpperCase(),
    'PACE: ' + difficulty.toUpperCase(),
  ];
  let cx = 24;
  ctx.font = '900 15px "Trebuchet MS", Verdana, sans-serif';
  for (const chip of chips) {
    const w = ctx.measureText(chip).width + 26;
    panel(ctx, cx, 74, w, 34, 'rgba(255,255,255,0.92)', '#0284c7');
    label(ctx, chip, cx + w / 2, 92, 15, INK, 'center', 900);
    cx += w + 9;
  }
  const regions = [];
  WORLDS.forEach((world, wi) => {
    const bandY = 118 + wi * 110;
    panel(ctx, 24, bandY, VIEW.w - 48, 102, 'rgba(255,255,255,0.88)', world.wallTop);
    ctx.fillStyle = world.wallTop;
    roundBandStripe(ctx, 24, bandY, 14, 102);
    label(ctx, (wi + 1) + ' · ' + world.name, 50, bandY + 24, 21, world.glow, 'left', 900);
    label(ctx, world.tagline, 50, bandY + 47, 13.5, '#57534e', 'left', 700);
    const hazards = wi === 0 ? 'Moles · thorns · first fox'
      : wi === 1 ? '+ Bees zigzag · first mist'
        : wi === 2 ? '+ Boulders roll · vine gates'
          : wi === 3 ? 'Every hazard, faster beats'
            : wi === 4 ? 'Dense mazes · deep mist'
              : 'The full festival gauntlet';
    label(ctx, hazards, 50, bandY + 68, 13, world.wallSide, 'left', 800);
    label(ctx, 'WORLD ' + (wi + 1) + ' / 6', 50, bandY + 88, 12.5, '#78716c', 'left', 900);
    for (let step = 0; step < 8; step++) {
      const level = LEVELS[wi * 8 + step];
      const x = 292 + step * 118;
      const y = bandY + 8;
      const w = 110;
      const h = 86;
      const locked = level.index >= unlocked;
      const saved = (progress.levels || {})[level.index] || {};
      panel(ctx, x, y, w, h, locked ? 'rgba(231,229,228,0.9)' : world.floorA, locked ? '#d6d3d1' : world.wallTop);
      label(ctx, String(level.index + 1), x + 10, y + 18, 24, locked ? '#a8a29e' : INK, 'left', 900);
      label(ctx, level.cols + '×' + level.rows, x + w - 8, y + 16, 13, '#57534e', 'right', 900);
      if (locked) {
        label(ctx, '🔒', x + w / 2, y + 36, 20, '#a8a29e', 'center', 900);
        label(ctx, 'LOCKED', x + w / 2, y + 54, 11, '#a8a29e', 'center', 900);
      } else {
        label(ctx, starText(saved.stars || 0), x + w / 2, y + 40, 20, '#d97706', 'center', 900);
        label(ctx, saved.best ? 'BEST ' + formatClock(saved.best) : 'PAR ' + formatClock(level.par),
          x + w / 2, y + 60, 13, saved.best ? '#16a34a' : '#57534e', 'center', 900);
      }
      const words = level.name.split(' ');
      const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
      const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
      label(ctx, line1.toUpperCase(), x + w / 2, y + h - 16, 10.5, locked ? '#a8a29e' : world.glow, 'center', 900);
      if (line2) label(ctx, line2.toUpperCase(), x + w / 2, y + h - 5, 10.5, locked ? '#a8a29e' : world.glow, 'center', 900);
      if (!locked) regions.push({ x, y, w, h, action: 'level', data: level.index });
    }
  });
  return regions;
}

function roundBandStripe(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + 12, y + h);
  ctx.arcTo(x, y + h, x, y + h - 12, 12);
  ctx.lineTo(x, y + 12);
  ctx.arcTo(x, y, x + 12, y, 12);
  ctx.closePath();
  ctx.fill();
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
  drawBackdrop(ctx, WORLDS[1], t);
  screenTitle(ctx, 'BESTIARY · TOOLS · QUESTS', 'Every hazard and tool below is live in the maze · B or Esc returns');
  const regions = [];
  label(ctx, '8 HAZARDS — KNOW THEIR SILHOUETTES', 24, 92, 18, '#be123c', 'left', 900);
  ENEMY_KINDS.forEach((kind, i) => {
    const x = 24 + (i % 4) * 206;
    const y = 104 + Math.floor(i / 4) * 120;
    panel(ctx, x, y, 198, 112, 'rgba(255,255,255,0.92)', kind.colour);
    drawEnemyIcon(ctx, kind.id, x + 38, y + 42, 27, t, null, null);
    label(ctx, kind.name, x + 76, y + 26, kind.name.length > 12 ? 13 : 15.5, INK, 'left', 900);
    label(ctx, 'DANGER ' + '●'.repeat(kind.danger) + '○'.repeat(5 - kind.danger), x + 76, y + 48, 12.5, kind.dark, 'left', 900);
    wrapRule(ctx, kind.rule, x + 12, y + 76, 176, 12.5, '#44403c');
  });
  label(ctx, '10 TOOLS — CHANGE YOUR ROUTE', 24, 356, 18, '#b45309', 'left', 900);
  PICKUP_KINDS.forEach((kind, i) => {
    const x = 24 + (i % 5) * 165;
    const y = 368 + Math.floor(i / 5) * 104;
    panel(ctx, x, y, 157, 96, 'rgba(255,255,255,0.92)', kind.colour);
    drawPickupIcon(ctx, kind.id, x + 28, y + 30, 17);
    label(ctx, kind.name, x + 52, y + 30, 12.5, INK, 'left', 900);
    wrapRule(ctx, kind.rule, x + 10, y + 58, 138, 11.5, '#44403c');
  });
  // Quest board: all 12, done ones ticked, progress counted.
  const quests = questStatus(progress);
  label(ctx, '12 FESTIVAL QUESTS — ' + quests.filter((q) => q.done).length + ' DONE', 24, 592, 18, '#15803d', 'left', 900);
  quests.forEach((quest, i) => {
    const x = 24 + (i % 3) * 275;
    const y = 604 + Math.floor(i / 3) * 42;
    panel(ctx, x, y, 267, 36, quest.done ? '#dcfce7' : 'rgba(255,255,255,0.85)', quest.done ? '#16a34a' : '#d6d3d1');
    label(ctx, (quest.done ? '✓ ' : '★ ') + quest.name, x + 12, y + 18, 14.5, INK, 'left', 900);
    label(ctx, quest.have + '/' + quest.goal, x + 255, y + 18, 14.5, quest.done ? '#16a34a' : '#78716c', 'right', 900);
  });
  const rx = 852;
  panel(ctx, rx, 84, 404, 244, 'rgba(255,255,255,0.94)', '#16a34a');
  label(ctx, 'LAST RUN RESULT', rx + 202, 108, 20, '#14532d', 'center', 900);
  if (lastRun) {
    label(ctx, starText(lastRun.stars), rx + 202, 142, 38, '#d97706', 'center', 900);
    const lines = [
      ['TIME', formatClock(lastRun.elapsed) + '  (par ' + formatClock(lastRun.spec.par) + ')'],
      ['STEPS', String(lastRun.steps)],
      ['BERRIES', lastRun.gems + ' / ' + lastRun.gemsTotal],
      ['DEATHS', String(lastRun.deaths)],
      ['SCORE', String(lastRun.score)],
      ['MAZE', lastRun.spec.name.toUpperCase()],
    ];
    lines.forEach((line, i) => {
      label(ctx, line[0], rx + 28, 180 + i * 26, 15, '#78716c', 'left', 900);
      label(ctx, line[1], rx + 376, 180 + i * 26, 18, INK, 'right', 900);
    });
  } else {
    label(ctx, 'Finish a maze to fill this board.', rx + 202, 190, 17, '#57534e', 'center', 800);
  }
  label(ctx, 'CHOOSE YOUR MODE', rx, 346, 18, '#1d4ed8', 'left', 900);
  MODES.forEach((m, i) => {
    const y = 358 + i * 60;
    const active = mode === m.id;
    panel(ctx, rx, y, 404, 54, active ? '#dbeafe' : 'rgba(255,255,255,0.85)', active ? '#2563eb' : '#d6d3d1');
    label(ctx, (active ? '▶ ' : '') + m.name, rx + 18, y + 19, 18, INK, 'left', 900);
    label(ctx, m.blurb, rx + 18, y + 40, 13, '#57534e', 'left', 700);
    regions.push({ x: rx, y, w: 404, h: 54, action: 'mode', data: m.id });
  });
  label(ctx, 'PACE — ENEMY SPEED + MIST', rx, 552, 16, '#a21caf', 'left', 900);
  DIFFICULTIES.forEach((d, i) => {
    const x = rx + i * 138;
    const active = difficulty === d.id;
    panel(ctx, x, 566, 128, 52, active ? '#fae8ff' : 'rgba(255,255,255,0.85)', active ? '#c026d3' : '#d6d3d1');
    label(ctx, d.name, x + 64, 583, 17, INK, 'center', 900);
    label(ctx, 'score ×' + d.scoreMul, x + 64, 604, 13, '#57534e', 'center', 800);
    regions.push({ x, y: 566, w: 128, h: 52, action: 'difficulty', data: d.id });
  });
  const totals = progressTotals(progress);
  panel(ctx, rx, 630, 404, 62, '#fef9c3', '#f59e0b');
  label(ctx, '★ ' + totals.stars + '/144 stars · 🍓 ' + totals.gems + ' berries', rx + 202, 650, 17, INK, 'center', 900);
  label(ctx, totals.cleared + '/48 mazes cleared · best times saved', rx + 202, 674, 15, '#57534e', 'center', 800);
  label(ctx, 'Arrows/WASD or click to move · wrong turns cost time', VIEW.w - 24, 772, 15, '#57534e', 'right', 800);
  return regions;
}

export function drawWinOverlay(ctx, run, hasNext) {
  ctx.fillStyle = 'rgba(63,45,32,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 390, 196, 500, 408, '#fffbeb', '#16a34a');
  label(ctx, '★ EXIT REACHED! ★', 640, 248, 38, '#15803d', 'center', 900);
  label(ctx, starText(run.stars), 640, 302, 52, '#d97706', 'center', 900);
  const lines = [
    ['TIME', formatClock(run.elapsed) + ' / par ' + formatClock(run.spec.par)],
    ['STEPS', String(run.steps)],
    ['BERRIES', run.gems + ' / ' + run.gemsTotal],
    ['DEATHS', String(run.deaths)],
    ['SCORE', String(run.score)],
  ];
  lines.forEach((line, i) => {
    label(ctx, line[0], 470, 356 + i * 36, 17, '#78716c', 'left', 900);
    label(ctx, line[1], 810, 356 + i * 36, 22, INK, 'right', 900);
  });
  label(ctx, hasNext ? 'Enter / click — next maze' : 'Enter / click — festival atlas', 640, 560, 19, INK, 'center', 900);
  return [{ x: 390, y: 196, w: 500, h: 408, action: 'next', data: null }];
}
