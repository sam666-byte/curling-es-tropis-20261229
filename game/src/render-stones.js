// render-stones.js — granite stones, the two sweepers working the brush,
// the polished trail they leave, ice spray, and the dotted aim guide.
import { STONE_R, TEAMS } from './rink.js';

export function drawBrushTrail(ctx, trail, sweeping) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    const fade = i / trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.1 + fade * (sweeping ? 0.5 : 0.3)})`;
    ctx.lineWidth = 10 + fade * 30;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(140,220,240,${fade * 0.35})`;
    ctx.lineWidth = 3 + fade * 7;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 8); ctx.lineTo(b.x, b.y - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a.x, a.y + 8); ctx.lineTo(b.x, b.y + 8); ctx.stroke();
  }
  ctx.restore();
}

export function drawStone(ctx, stone, opts = {}) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  // Contact shadow on the ice.
  ctx.fillStyle = 'rgba(18,58,84,.3)';
  ctx.beginPath(); ctx.ellipse(4, 7, STONE_R + 2, STONE_R - 3, 0, 0, Math.PI * 2); ctx.fill();
  if (opts.glow) {
    ctx.strokeStyle = opts.glow;
    ctx.lineWidth = 4;
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, 0, STONE_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Granite body with a polished running band.
  const body = ctx.createRadialGradient(-8, -9, 4, 0, 0, STONE_R);
  body.addColorStop(0, '#f2f5f7');
  body.addColorStop(0.55, '#c9d4da');
  body.addColorStop(1, '#7e939e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#546b76';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(84,107,118,.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 5, 0, Math.PI * 2); ctx.stroke();
  // Speckled granite.
  ctx.fillStyle = 'rgba(70,90,100,.5)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + stone.id;
    const r = 6 + (i % 4) * 4;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // Team handle: a coloured grip bar you can read across the sheet.
  ctx.rotate(stone.angle || 0);
  const handle = ctx.createLinearGradient(-14, 0, 14, 0);
  handle.addColorStop(0, team.dark);
  handle.addColorStop(0.5, team.stone);
  handle.addColorStop(1, team.dark);
  ctx.fillStyle = handle;
  ctx.beginPath();
  ctx.roundRect(-15, -6.5, 30, 13, 6.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = team.light;
  ctx.beginPath(); ctx.roundRect(-11, -4.5, 22, 3.4, 1.7); ctx.fill();
  ctx.fillStyle = '#3d4c54';
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.label) {
    ctx.save();
    ctx.font = '800 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = team.dark;
    ctx.fillText(opts.label, stone.x, stone.y - STONE_R - 8);
    ctx.restore();
  }
}

// A little sweeper: cap, jacket in team colours, broom working the ice.
function drawSweeper(ctx, x, y, team, phase, flip) {
  const t = TEAMS[team];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(18,58,84,.28)';
  ctx.beginPath(); ctx.ellipse(2, 16, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs mid-stride on the ice.
  ctx.strokeStyle = '#23343d';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const stride = Math.sin(phase) * 8;
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-6 + stride, 17); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(7 - stride, 17); ctx.stroke();
  // Jacket.
  ctx.fillStyle = t.stone;
  ctx.beginPath(); ctx.roundRect(-11, -16, 22, 24, 8); ctx.fill();
  ctx.fillStyle = t.dark;
  ctx.fillRect(-11, -2, 22, 5);
  // Head and cap.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(0, -24, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = t.dark;
  ctx.beginPath(); ctx.arc(0, -27, 9.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(2, -29, 13, 4);
  // Arms driving the broom, scrubbing side to side.
  const scrub = Math.sin(phase * 3.2) * 9;
  ctx.strokeStyle = t.dark;
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(6, -10); ctx.lineTo(24, 2 + scrub * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(15, 8 + scrub * 0.4); ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(38, 12 + scrub * 0.5); ctx.stroke();
  // Brush head flat on the ice.
  ctx.save();
  ctx.translate(42, 14 + scrub * 0.5);
  ctx.rotate(0.5);
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.roundRect(-6, -13, 12, 26, 4); ctx.fill();
  ctx.strokeStyle = '#b98a1e';
  ctx.lineWidth = 1.6;
  for (let i = -9; i <= 9; i += 4.5) {
    ctx.beginPath(); ctx.moveTo(-5, i); ctx.lineTo(5, i); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

// Both sweepers flank the moving stone, brushes down when sweeping.
export function drawSweepers(ctx, stone, sweeping, time) {
  if (!stone || stone.out) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 12 && !sweeping) return;
  const ahead = sweeping ? 34 : 16;
  const phase = time * (sweeping ? 11 : 6);
  drawSweeper(ctx, stone.x + ahead, stone.y - 52, stone.team, phase, 1);
  drawSweeper(ctx, stone.x + ahead - 6, stone.y + 54, stone.team, phase + 2.1, 1);
  if (sweeping) {
    // The brush working right in front of the stone.
    ctx.save();
    ctx.translate(stone.x + STONE_R + 20, stone.y + Math.sin(time * 22) * 13);
    ctx.rotate(Math.PI / 2 + Math.sin(time * 22) * 0.16);
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.roundRect(-7, -24, 14, 48, 6); ctx.fill();
    ctx.restore();
  }
}

export function drawAimGuide(ctx, points, team) {
  if (!points || points.length < 2) return;
  ctx.save();
  ctx.fillStyle = TEAMS[team].stone;
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const last = i === points.length - 1;
    ctx.globalAlpha = last ? 0.95 : 0.28 + (i / points.length) * 0.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, last ? 9 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (last) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
