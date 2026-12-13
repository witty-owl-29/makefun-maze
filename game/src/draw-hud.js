// Heads-up display, v4: giant unclipped timer and counters across
// the top, one bold rule banner under them, a roomy side panel with
// the filling minimap, and a footer that counts the whole game.
// Every numeral is sized to survive a 300px thumbnail.
import { PANEL, drawMinimap } from './draw-maze.js';
import { drawBear, drawHazard, drawStar, drawToolBadge, roundRect } from './draw-actors.js';
import { TOOLS, HAZARDS, QUESTS } from './tools-quests.js';
import { WORLDS, DIFFICULTIES, TOTAL_LEVELS } from './worlds-data.js';

export function clockText(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(whole / 60), s = whole % 60;
  return m + ':' + String(s).padStart(2, '0');
}

function hudChip(ctx, x, label, value, colour) {
  roundRect(ctx, x, 12, 186, 76, 18);
  ctx.fillStyle = 'rgba(10,28,18,0.95)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8'; ctx.font = '900 18px Verdana, sans-serif';
  ctx.fillText(label, x + 93, 33);
  ctx.fillStyle = colour || '#ffffff'; ctx.font = '900 46px Verdana, sans-serif';
  ctx.fillText(value, x + 93, 68);
}

function ruleBanner(ctx) {
  roundRect(ctx, 14, 98, 1252, 44, 14);
  ctx.fillStyle = '#ffd23e'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#8a5a00'; ctx.stroke();
  ctx.fillStyle = '#3d2806'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 27px Verdana, sans-serif';
  ctx.fillText('THE RULE: reach the Glow Gate before the chasers tax your clock', 640, 121);
}

function countFooter(ctx) {
  roundRect(ctx, 14, 752, 1252, 42, 14);
  ctx.fillStyle = 'rgba(10,28,18,0.95)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,210,62,0.8)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 27px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('48 MAZES   ·   6 WORLDS   ·   8 CHASERS   ·   10 TOOLS   ·   12 QUESTS', 640, 774);
}

export function drawHud(ctx, run, view) {
  roundRect(ctx, 14, 6, 1252, 88, 22);
  ctx.fillStyle = 'rgba(10,28,18,0.92)'; ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 40px Verdana, sans-serif';
  ctx.fillText('BRAM', 36, 36);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px Verdana, sans-serif';
  ctx.fillText('& THE GLOW GATE', 36, 72);
  const urgent = run.timeLeft <= 30;
  hudChip(ctx, 296, 'TIME LEFT', clockText(run.timeLeft), urgent ? '#ff5a4e' : '#ffffff');
  hudChip(ctx, 490, 'LEVEL', run.level + ' / ' + TOTAL_LEVELS);
  hudChip(ctx, 684, 'STEPS', String(run.steps));
  hudChip(ctx, 878, 'BERRIES', run.berriesGot + ' / ' + run.berries.length, '#ff9db0');
  hudChip(ctx, 1072, 'HITS  -' + run.diff.hitCost + 's', String(run.hits),
    run.hits ? '#ff5a4e' : '#8fe388');
  ruleBanner(ctx);
  drawSidePanel(ctx, run, view);
  countFooter(ctx);
}

function drawSidePanel(ctx, run, view) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 24);
  ctx.fillStyle = 'rgba(10,28,18,0.96)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 32px Verdana, sans-serif';
  ctx.fillText(run.world.name.toUpperCase(), PANEL.x + 20, PANEL.y + 36);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 20px Verdana, sans-serif';
  ctx.fillText(run.world.tagline, PANEL.x + 20, PANEL.y + 70);
  drawMinimap(ctx, run, PANEL.x + 16, PANEL.y + 90, PANEL.w - 32, 226);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8'; ctx.font = '900 22px Verdana, sans-serif';
  ctx.fillText('10 TOOLS · SPACE = USE', PANEL.x + 20, PANEL.y + 342);
  const shown = TOOLS.filter((tool) =>
    run.bag.includes(tool.id) || (view.litTools || []).includes(tool.id));
  const row = (shown.length >= 5 ? shown : TOOLS).slice(0, 5);
  row.forEach((tool, i) => {
    drawToolBadge(ctx, tool, PANEL.x + 44 + i * 58, PANEL.y + 388, 54, true);
  });
  const questIndex = Math.min(QUESTS.length - 1, Math.floor((run.level - 1) / 4));
  const quest = QUESTS[questIndex];
  roundRect(ctx, PANEL.x + 16, PANEL.y + 428, PANEL.w - 32, 82, 16);
  ctx.fillStyle = '#fff7e0'; ctx.fill();
  ctx.fillStyle = '#17351f'; ctx.font = '900 22px Verdana, sans-serif';
  ctx.fillText('QUEST ' + (questIndex + 1) + ' / 12', PANEL.x + 34, PANEL.y + 454);
  let questSize = 24;
  ctx.font = '900 ' + questSize + 'px Verdana, sans-serif';
  while (ctx.measureText(quest.label).width > PANEL.w - 68 && questSize > 15) {
    questSize -= 1;
    ctx.font = '900 ' + questSize + 'px Verdana, sans-serif';
  }
  ctx.fillText(quest.label, PANEL.x + 34, PANEL.y + 486);
  DIFFICULTIES.forEach((diff, i) => {
    const x = PANEL.x + 16 + i * 98;
    const active = i === run.difficultyIndex;
    roundRect(ctx, x, PANEL.y + 522, 92, 54, 14);
    ctx.fillStyle = active ? '#ffd23e' : 'rgba(255,255,255,0.14)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.4)'; ctx.stroke();
    ctx.fillStyle = active ? '#17351f' : '#ffffff';
    ctx.font = '900 21px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(diff.label, x + 46, PANEL.y + 550);
    ctx.textAlign = 'left';
  });
}

export function drawFinish(ctx, run) {
  ctx.fillStyle = 'rgba(10,24,15,0.78)'; ctx.fillRect(0, 0, 1280, 800);
  roundRect(ctx, 190, 64, 900, 672, 38);
  ctx.fillStyle = '#fff7e0'; ctx.fill();
  ctx.lineWidth = 9; ctx.strokeStyle = '#ffd23e'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#17351f'; ctx.font = '900 78px Verdana, sans-serif';
  ctx.fillText('GATE REACHED!', 640, 142);
  for (let i = 0; i < 3; i++) {
    drawStar(ctx, 490 + i * 150, 256, i === 1 ? 82 : 66, i < run.stars);
  }
  const confetti = ['#e8452c', '#ffd23e', '#2e9e5b', '#3d8fb8', '#c792ff'];
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.translate(252 + (i * 31) % 776, 362 + (i % 3) * 7);
    ctx.rotate(i * 0.7);
    ctx.fillStyle = confetti[i % confetti.length];
    ctx.fillRect(-10, -4, 20, 8);
    ctx.restore();
  }
  drawBear(ctx, 356, 478, 92, 'cheer');
  ctx.fillStyle = '#17351f'; ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText('TIME', 640, 412);
  ctx.font = '900 98px Verdana, sans-serif'; ctx.fillStyle = '#2c7438';
  ctx.fillText(clockText(run.elapsed), 640, 486);
  ctx.fillStyle = '#17351f'; ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText('SCORE', 922, 412);
  ctx.font = '900 82px Verdana, sans-serif'; ctx.fillStyle = '#c22e4a';
  ctx.fillText(run.score.toLocaleString('en-US'), 922, 486);
  ctx.fillStyle = '#17351f'; ctx.font = '900 38px Verdana, sans-serif';
  ctx.fillText('Berries ' + run.berriesGot + '/' + run.berries.length
    + '    Steps ' + run.steps + '    Hits ' + run.hits, 724, 598);
  roundRect(ctx, 450, 634, 380, 80, 20);
  ctx.fillStyle = '#2e9e5b'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#17351f'; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 38px Verdana, sans-serif';
  ctx.fillText('NEXT LEVEL >', 640, 676);
}

export function drawAtlas(ctx, progress) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#14301d'); grad.addColorStop(1, '#2c5c3a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 56px Verdana, sans-serif';
  ctx.fillText('48 MAZES · 6 WORLDS', 36, 54);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText('Stars ' + progress.stars + ' / 144     Berries ' + progress.berries
    + '     Quests ' + progress.quests + ' / 12', 36, 106);
  WORLDS.forEach((world, wi) => {
    const x = 36 + (wi % 3) * 282, y = 136 + Math.floor(wi / 3) * 256;
    roundRect(ctx, x, y, 262, 236, 22);
    ctx.fillStyle = world.sky; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = world.wallTop; ctx.stroke();
    const darkCard = world.id === 'ember-caves' || world.id === 'moonlit-reef';
    ctx.fillStyle = darkCard ? '#fff3d6' : world.ink;
    ctx.font = '900 28px Verdana, sans-serif';
    ctx.fillText(world.name.toUpperCase(), x + 18, y + 38);
    for (let li = 0; li < 8; li++) {
      const level = wi * 8 + li + 1;
      const cx = x + 42 + (li % 4) * 60, cy = y + 102 + Math.floor(li / 4) * 72;
      const done = level <= progress.cleared;
      ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#2e9e5b' : 'rgba(255,255,255,0.8)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = world.wallShade; ctx.stroke();
      ctx.fillStyle = done ? '#ffffff' : world.ink;
      ctx.font = '900 24px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(level), cx, cy + 1);
      ctx.textAlign = 'left';
      if (done) drawStar(ctx, cx + 21, cy - 21, 13, true);
    }
  });
  const px = 896;
  roundRect(ctx, px, 136, 348, 512, 24);
  ctx.fillStyle = 'rgba(255,247,224,0.98)'; ctx.fill();
  ctx.fillStyle = '#17351f'; ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText('8 CHASERS', px + 24, 176);
  HAZARDS.forEach((hazard, i) => {
    const hx = px + 24 + (i % 2) * 168, hy = 226 + Math.floor(i / 2) * 62;
    drawHazard(ctx, hazard.id, hx + 26, hy, 27);
    ctx.fillStyle = '#17351f'; ctx.font = '900 21px Verdana, sans-serif';
    ctx.fillText(hazard.label.split(' ').pop(), hx + 62, hy + 1);
  });
  ctx.fillStyle = '#17351f'; ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText('10 TOOLS', px + 24, 492);
  TOOLS.forEach((tool, i) => {
    drawToolBadge(ctx, tool, px + 50 + (i % 5) * 64, 548 + Math.floor(i / 5) * 66, 56, true);
  });
  roundRect(ctx, 36, 664, 1208, 108, 24);
  ctx.fillStyle = '#ffd23e'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#8a5a00'; ctx.stroke();
  ctx.fillStyle = '#17351f'; ctx.font = '900 42px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CAMPAIGN · SPRINT · DAILY SEED', 640, 706);
  ctx.font = '900 29px Verdana, sans-serif';
  ctx.fillText('Keyboard + mouse · wrong turns cost seconds · the gate is always gold', 640, 748);
}
