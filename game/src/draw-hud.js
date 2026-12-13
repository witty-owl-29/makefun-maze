// Heads-up display: giant timer and counters across the top, and a
// side panel with the filling minimap, the ten tools, the live quest
// and the difficulty pills. Every number is sized to read at 300px.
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
  roundRect(ctx, x, 14, 168, 76, 18);
  ctx.fillStyle = 'rgba(16,37,26,0.92)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8'; ctx.font = '900 17px Verdana, sans-serif';
  ctx.fillText(label, x + 84, 34);
  ctx.fillStyle = colour || '#ffffff'; ctx.font = '900 40px Verdana, sans-serif';
  ctx.fillText(value, x + 84, 66);
}

export function drawHud(ctx, run, view) {
  roundRect(ctx, 14, 8, 1252, 92, 22);
  ctx.fillStyle = 'rgba(16,37,26,0.88)'; ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText('BRAM', 34, 38);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 21px Verdana, sans-serif';
  ctx.fillText('& THE GLOW GATE', 34, 70);
  const urgent = run.timeLeft <= 30;
  hudChip(ctx, 300, 'TIME LEFT', clockText(run.timeLeft), urgent ? '#ff5a4e' : '#ffffff');
  hudChip(ctx, 482, 'LEVEL', run.level + ' / ' + TOTAL_LEVELS);
  hudChip(ctx, 664, 'STEPS', String(run.steps));
  hudChip(ctx, 846, 'BERRIES', run.berriesGot + ' / ' + run.berries.length, '#ff9db0');
  hudChip(ctx, 1028, 'HITS  -' + run.diff.hitCost + 's', String(run.hits), run.hits ? '#ff5a4e' : '#8fe388');
  drawSidePanel(ctx, run, view);
}

function drawSidePanel(ctx, run, view) {
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 24);
  ctx.fillStyle = 'rgba(16,37,26,0.94)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText(run.world.name.toUpperCase(), PANEL.x + 20, PANEL.y + 34);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText(run.world.tagline, PANEL.x + 20, PANEL.y + 66);
  drawMinimap(ctx, run, PANEL.x + 18, PANEL.y + 88, PANEL.w - 36, 238);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8'; ctx.font = '900 21px Verdana, sans-serif';
  ctx.fillText('TOOLS  (Space = use)', PANEL.x + 20, PANEL.y + 356);
  TOOLS.forEach((tool, i) => {
    const lit = run.bag.includes(tool.id) || (view.litTools || []).includes(tool.id);
    drawToolBadge(ctx, tool, PANEL.x + 44 + (i % 5) * 62, PANEL.y + 402 + Math.floor(i / 5) * 62, 52, lit);
  });
  const questIndex = Math.min(QUESTS.length - 1, Math.floor((run.level - 1) / 4));
  const quest = QUESTS[questIndex];
  roundRect(ctx, PANEL.x + 18, PANEL.y + 492, PANEL.w - 36, 76, 16);
  ctx.fillStyle = '#fff7e0'; ctx.fill();
  ctx.fillStyle = '#17351f'; ctx.font = '900 18px Verdana, sans-serif';
  ctx.fillText('QUEST ' + (questIndex + 1) + ' / 12', PANEL.x + 34, PANEL.y + 516);
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText(quest.label, PANEL.x + 34, PANEL.y + 544);
  DIFFICULTIES.forEach((diff, i) => {
    const x = PANEL.x + 18 + i * 104;
    const active = i === run.difficultyIndex;
    roundRect(ctx, x, PANEL.y + 584, 96, 52, 14);
    ctx.fillStyle = active ? '#ffd23e' : 'rgba(255,255,255,0.14)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.4)'; ctx.stroke();
    ctx.fillStyle = active ? '#17351f' : '#ffffff';
    ctx.font = '900 20px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(diff.label, x + 48, PANEL.y + 611);
    ctx.textAlign = 'left';
  });
}

export function drawFinish(ctx, run) {
  ctx.fillStyle = 'rgba(13,32,20,0.72)'; ctx.fillRect(0, 0, 1280, 800);
  roundRect(ctx, 240, 86, 800, 628, 36);
  ctx.fillStyle = '#fff7e0'; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = '#ffd23e'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#17351f'; ctx.font = '900 64px Verdana, sans-serif';
  ctx.fillText('GATE REACHED!', 640, 158);
  for (let i = 0; i < 3; i++) {
    drawStar(ctx, 500 + i * 140, 268, i === 1 ? 74 : 60, i < run.stars);
  }
  drawBear(ctx, 392, 462, 80, 'cheer');
  ctx.fillStyle = '#17351f'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText('TIME', 640, 398);
  ctx.font = '900 84px Verdana, sans-serif'; ctx.fillStyle = '#2c7438';
  ctx.fillText(clockText(run.elapsed), 640, 462);
  ctx.fillStyle = '#17351f'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText('SCORE', 884, 398);
  ctx.font = '900 72px Verdana, sans-serif'; ctx.fillStyle = '#c22e4a';
  ctx.fillText(run.score.toLocaleString('en-US'), 884, 462);
  ctx.fillStyle = '#17351f'; ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText('Berries ' + run.berriesGot + '/' + run.berries.length
    + '   Steps ' + run.steps + '   Hits ' + run.hits, 716, 556);
  roundRect(ctx, 470, 604, 340, 76, 20);
  ctx.fillStyle = '#2e9e5b'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#17351f'; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText('NEXT LEVEL >', 640, 644);
  const confetti = ['#e8452c', '#ffd23e', '#2e9e5b', '#3d8fb8', '#c792ff'];
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.translate((i * 181) % 1280, (i * 113) % 760 + 16);
    ctx.rotate(i * 0.7);
    ctx.fillStyle = confetti[i % confetti.length];
    ctx.fillRect(-9, -4, 18, 8);
    ctx.restore();
  }
}

export function drawAtlas(ctx, progress) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#17351f'); grad.addColorStop(1, '#2c5c3a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e'; ctx.font = '900 52px Verdana, sans-serif';
  ctx.fillText('48 MAZES · 6 WORLDS', 36, 56);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 26px Verdana, sans-serif';
  ctx.fillText('Stars ' + progress.stars + ' / 144    Berries ' + progress.berries
    + '    Quests ' + progress.quests + ' / 12', 36, 104);
  WORLDS.forEach((world, wi) => {
    const x = 36 + (wi % 3) * 282, y = 140 + Math.floor(wi / 3) * 252;
    roundRect(ctx, x, y, 262, 228, 22);
    ctx.fillStyle = world.sky; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = world.wallTop; ctx.stroke();
    ctx.fillStyle = world.ink; ctx.font = '900 27px Verdana, sans-serif';
    ctx.fillText(world.name.toUpperCase(), x + 18, y + 36);
    for (let li = 0; li < 8; li++) {
      const level = wi * 8 + li + 1;
      const cx = x + 42 + (li % 4) * 60, cy = y + 96 + Math.floor(li / 4) * 66;
      const done = level <= progress.cleared;
      ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#2e9e5b' : 'rgba(255,255,255,0.75)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = world.wallShade; ctx.stroke();
      ctx.fillStyle = done ? '#ffffff' : world.ink;
      ctx.font = '900 22px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(level), cx, cy + 1);
      ctx.textAlign = 'left';
      if (done) drawStar(ctx, cx + 20, cy - 20, 13, true);
    }
  });
  const px = 896;
  roundRect(ctx, px, 140, 348, 480, 24);
  ctx.fillStyle = 'rgba(255,247,224,0.97)'; ctx.fill();
  ctx.fillStyle = '#17351f'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText('8 HAZARDS', px + 24, 182);
  HAZARDS.forEach((hazard, i) => {
    drawHazard(ctx, hazard.id, px + 50 + (i % 4) * 80, 242 + Math.floor(i / 4) * 92, 30);
  });
  ctx.fillStyle = '#17351f'; ctx.font = '900 30px Verdana, sans-serif';
  ctx.fillText('10 TOOLS', px + 24, 448);
  TOOLS.forEach((tool, i) => {
    drawToolBadge(ctx, tool, px + 48 + (i % 5) * 64, 506 + Math.floor(i / 5) * 66, 54, true);
  });
  roundRect(ctx, 36, 652, 1208, 112, 24);
  ctx.fillStyle = '#ffd23e'; ctx.fill();
  ctx.fillStyle = '#17351f'; ctx.font = '900 38px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CAMPAIGN · SPRINT · DAILY SEED — pick a maze and run!', 640, 696);
  ctx.font = '900 26px Verdana, sans-serif';
  ctx.fillText('Keyboard + mouse · wrong turns cost seconds · the gate is always gold', 640, 740);
}
