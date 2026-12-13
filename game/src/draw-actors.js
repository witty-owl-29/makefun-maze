// Big readable actors: Bram the bear, the eight hazards and the tool
// badges are drawn as bold silhouettes with thick outlines so they
// stay recognisable when the whole screen shrinks to a thumbnail.
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function disc(ctx, x, y, r, fill, stroke, width) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = width || 3; ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function drawBear(ctx, x, y, r, mood) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,30,20,0.28)';
  ctx.beginPath(); ctx.ellipse(0, r * 0.92, r * 0.95, r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  disc(ctx, -r * 0.62, -r * 0.72, r * 0.34, '#8a5a33', '#4a2c14', 4);
  disc(ctx, r * 0.62, -r * 0.72, r * 0.34, '#8a5a33', '#4a2c14', 4);
  disc(ctx, -r * 0.62, -r * 0.72, r * 0.16, '#e8b98a');
  disc(ctx, r * 0.62, -r * 0.72, r * 0.16, '#e8b98a');
  disc(ctx, 0, 0, r, '#a06a3b', '#4a2c14', 5);
  ctx.beginPath(); ctx.ellipse(0, r * 0.34, r * 0.52, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f2d3a0'; ctx.fill();
  disc(ctx, -r * 0.36, -r * 0.22, r * 0.13, '#20140a');
  disc(ctx, r * 0.36, -r * 0.22, r * 0.13, '#20140a');
  disc(ctx, -r * 0.32, -r * 0.27, r * 0.045, '#ffffff');
  disc(ctx, r * 0.4, -r * 0.27, r * 0.045, '#ffffff');
  ctx.beginPath(); ctx.ellipse(0, r * 0.18, r * 0.2, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#33200f'; ctx.fill();
  ctx.strokeStyle = '#33200f'; ctx.lineWidth = Math.max(3, r * 0.07); ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'cheer') ctx.arc(0, r * 0.34, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'worried') ctx.arc(0, r * 0.62, r * 0.22, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(0, r * 0.3, r * 0.24, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#d81f26';
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.98); ctx.lineTo(r * 0.55, -r * 0.98);
  ctx.lineTo(r * 0.38, -r * 0.66); ctx.lineTo(-r * 0.38, -r * 0.66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a0f16'; ctx.lineWidth = 3; ctx.stroke();
  disc(ctx, 0, -r * 0.82, r * 0.13, '#ffd23e', '#7a0f16', 2);
  ctx.restore();
}

export function drawHazard(ctx, kind, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20,30,20,0.28)';
  ctx.beginPath(); ctx.ellipse(0, r * 0.9, r * 0.9, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  const body = { fox: '#e8641e', owl: '#7b4a9e', boar: '#8c5a3d', thorn: '#2c7438',
    gate: '#5c6b7a', fog: '#9fb6c9', wasp: '#e8b81e', mole: '#6b4a3a' }[kind] || '#888888';
  if (kind === 'fox') {
    ctx.fillStyle = body; ctx.strokeStyle = '#5c2408'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, -r * 0.9); ctx.lineTo(-r * 0.25, -r * 0.35);
    ctx.lineTo(r * 0.25, -r * 0.35); ctx.lineTo(r * 0.8, -r * 0.9);
    ctx.lineTo(r * 0.85, r * 0.25); ctx.lineTo(0, r * 0.95); ctx.lineTo(-r * 0.85, r * 0.25);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.3); ctx.lineTo(r * 0.45, r * 0.3);
    ctx.lineTo(0, r * 0.95); ctx.closePath(); ctx.fill();
  } else if (kind === 'owl') {
    disc(ctx, 0, 0, r * 0.92, body, '#33184d', 4);
    disc(ctx, -r * 0.36, -r * 0.2, r * 0.3, '#ffffff', '#33184d', 3);
    disc(ctx, r * 0.36, -r * 0.2, r * 0.3, '#ffffff', '#33184d', 3);
    disc(ctx, -r * 0.36, -r * 0.2, r * 0.13, '#20140a');
    disc(ctx, r * 0.36, -r * 0.2, r * 0.13, '#20140a');
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath(); ctx.moveTo(-r * 0.18, r * 0.12); ctx.lineTo(r * 0.18, r * 0.12);
    ctx.lineTo(0, r * 0.42); ctx.closePath(); ctx.fill();
  } else if (kind === 'wasp') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-r * 0.55, -r * 0.55, r * 0.55, r * 0.26, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.55, -r * 0.55, r * 0.55, r * 0.26, 0.6, 0, Math.PI * 2); ctx.fill();
    disc(ctx, 0, 0, r * 0.85, body, '#5c4408', 4);
    ctx.strokeStyle = '#33270a'; ctx.lineWidth = r * 0.22;
    ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.1); ctx.lineTo(r * 0.7, -r * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.45); ctx.lineTo(r * 0.6, r * 0.45); ctx.stroke();
    disc(ctx, -r * 0.3, -r * 0.45, r * 0.12, '#20140a');
    disc(ctx, r * 0.3, -r * 0.45, r * 0.12, '#20140a');
  } else if (kind === 'thorn') {
    ctx.fillStyle = body; ctx.strokeStyle = '#143d1c'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25);
      ctx.lineTo(Math.cos(a + 0.32) * r * 0.45, Math.sin(a + 0.32) * r * 0.45);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    disc(ctx, 0, 0, r * 0.34, '#e8452c', '#143d1c', 3);
  } else {
    disc(ctx, 0, 0, r * 0.92, body, 'rgba(0,0,0,0.45)', 4);
    disc(ctx, -r * 0.34, -r * 0.18, r * 0.15, '#ffffff');
    disc(ctx, r * 0.34, -r * 0.18, r * 0.15, '#ffffff');
    disc(ctx, -r * 0.34, -r * 0.18, r * 0.07, '#20140a');
    disc(ctx, r * 0.34, -r * 0.18, r * 0.07, '#20140a');
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = Math.max(3, r * 0.09); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, r * 0.62, r * 0.3, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    if (kind === 'boar') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.35); ctx.lineTo(-r * 0.28, r * 0.35);
      ctx.lineTo(-r * 0.42, r * 0.02); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.5, r * 0.35); ctx.lineTo(r * 0.28, r * 0.35);
      ctx.lineTo(r * 0.42, r * 0.02); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBerry(ctx, x, y, r) {
  disc(ctx, x, y + r * 0.15, r, '#e81f3c', '#7a0f16', 3);
  disc(ctx, x - r * 0.32, y - r * 0.2, r * 0.3, 'rgba(255,255,255,0.85)');
  ctx.strokeStyle = '#2c7438'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - r * 0.8); ctx.quadraticCurveTo(x + r * 0.3, y - r * 1.25, x + r * 0.7, y - r * 1.1); ctx.stroke();
}

export function drawToolBadge(ctx, tool, x, y, size, lit) {
  ctx.save(); ctx.translate(x, y);
  roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.24);
  ctx.fillStyle = lit ? tool.colour : '#fff7e0'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = lit ? '#ffffff' : '#17351f'; ctx.stroke();
  ctx.fillStyle = lit ? '#17351f' : '#8a7a55';
  ctx.font = '900 ' + Math.round(size * 0.58) + 'px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(tool.glyph, 0, size * 0.04);
  ctx.restore();
}

export function drawStar(ctx, x, y, r, filled) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffd23e' : 'rgba(255,255,255,0.25)'; ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.09); ctx.strokeStyle = filled ? '#8a5a00' : 'rgba(0,0,0,0.35)';
  ctx.stroke(); ctx.restore();
}
