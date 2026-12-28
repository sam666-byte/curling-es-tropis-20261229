// render-sheet.js — the tropical rink seen from above: pebbled ice, the
// house rings, palm shade and string lights around the boards, granite
// stones with team handles, sweepers and their polished brush trail.
import { VIEW, SHEET, HOUSE, HACK, RINGS, STONE_R, HOG_X, BACK_X, TEAMS, seededRandom } from './rink.js';

const pebble = [];
{
  const rng = seededRandom(20261229);
  for (let i = 0; i < 900; i++) {
    pebble.push({ x: SHEET.x + rng() * SHEET.w, y: SHEET.y + rng() * SHEET.h, r: 0.8 + rng() * 1.7, a: 0.05 + rng() * 0.13 });
  }
}
const scratches = [];
{
  const rng = seededRandom(777);
  for (let i = 0; i < 46; i++) {
    const x = SHEET.x + 60 + rng() * (SHEET.w - 160);
    const y = SHEET.y + 30 + rng() * (SHEET.h - 60);
    scratches.push({ x, y, len: 40 + rng() * 150, tilt: (rng() - 0.5) * 0.12 });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#0a3d36');
  sky.addColorStop(0.55, '#072a2c');
  sky.addColorStop(1, '#051e22');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Warm deck boards around the sheet.
  ctx.fillStyle = '#5d3b22';
  roundRect(ctx, SHEET.x - 26, SHEET.y - 26, SHEET.w + 52, SHEET.h + 52, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.lineWidth = 2;
  for (let x = SHEET.x - 26; x < SHEET.x + SHEET.w + 26; x += 58) {
    ctx.beginPath(); ctx.moveTo(x, SHEET.y - 26); ctx.lineTo(x, SHEET.y - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + SHEET.h + 8); ctx.lineTo(x, SHEET.y + SHEET.h + 26); ctx.stroke();
  }
  drawStringLights(ctx, time);
  drawPalm(ctx, 26, 92, 1, time);
  drawPalm(ctx, VIEW.w - 20, 96, -1, time + 2);
  drawPalm(ctx, 18, VIEW.h - 40, 1, time + 4);
  drawPalm(ctx, VIEW.w - 14, VIEW.h - 36, -1, time + 1);
}

function drawStringLights(ctx, time) {
  for (const [y0, sag] of [[26, 34], [VIEW.h - 58, 30]]) {
    ctx.strokeStyle = 'rgba(10,20,18,.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, y0);
    ctx.quadraticCurveTo(VIEW.w / 2, y0 + sag * 2, VIEW.w + 10, y0);
    ctx.stroke();
    const colors = ['#ffd166', '#ff7b54', '#7bf1c8', '#ffb3d9', '#aee7ff'];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = -10 + t * (VIEW.w + 20);
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
      const glow = 0.72 + 0.28 * Math.sin(time * 2.4 + i * 1.7);
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = colors[i % colors.length];
      ctx.shadowColor = colors[i % colors.length];
      ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(x, y + 7, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

function drawPalm(ctx, x, y, flip, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.strokeStyle = 'rgba(16,92,62,.92)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -0.4 + i * 0.34 + Math.sin(time * 0.7 + i) * 0.02;
    const len = 92 + (i % 3) * 22;
    ctx.lineWidth = 7 - Math.abs(i - 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a) * len * 0.6, Math.sin(a) * len * 0.6 - 26,
      Math.cos(a) * len, Math.sin(a) * len + 34);
    ctx.stroke();
  }
  ctx.fillStyle = '#0f6b46';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawIce(ctx) {
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#dff4f7');
  ice.addColorStop(0.45, '#c4e9f2');
  ice.addColorStop(1, '#a9dcec');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  ctx.clip();
  // Centre line and tee line, the sheet's own grammar.
  ctx.strokeStyle = 'rgba(31,111,164,.4)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.x, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w, HOUSE.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h); ctx.stroke();
  // Hog line and back line in red.
  ctx.strokeStyle = 'rgba(214,48,49,.75)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y + 6); ctx.lineTo(HOG_X, SHEET.y + SHEET.h - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(BACK_X, SHEET.y + 6); ctx.lineTo(BACK_X, SHEET.y + SHEET.h - 6); ctx.stroke();
  ctx.fillStyle = 'rgba(140,30,30,.85)';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', HOG_X, SHEET.y + 24);
  ctx.fillText('BACK', BACK_X, SHEET.y + 24);
  // Faint rink lettering frozen into the ice, like a sponsor under glass.
  ctx.save();
  ctx.translate(428, HOUSE.y + 92);
  ctx.rotate(-0.045);
  ctx.font = '900 54px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(29,111,184,.13)';
  ctx.fillText('ES TROPIS', 0, 0);
  ctx.font = '800 19px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(214,48,49,.16)';
  ctx.fillText('C A B A I   ×   K U N Y I T', 0, 30);
  ctx.restore();
  drawHouse(ctx);
  // Pebbled ice texture and skate scratches.
  ctx.fillStyle = '#ffffff';
  for (const p of pebble) {
    ctx.globalAlpha = p.a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 1.4;
  for (const s of scratches) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.len, s.y + s.len * s.tilt);
    ctx.stroke();
  }
  // The hack: rubber footholds the thrower pushes from.
  ctx.fillStyle = '#264653';
  roundRect(ctx, HACK.x - 34, HACK.y - 30, 16, 60, 6); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.font = '800 12px "Trebuchet MS", sans-serif';
  ctx.fillText('HACK', HACK.x - 26, HACK.y + 48);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.65)';
  ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  ctx.stroke();
}

function drawHouse(ctx) {
  const ringColors = ['#1d6fb8', '#f4fbff', '#e63946', '#f4fbff'];
  for (let i = 0; i < RINGS.length; i++) {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, RINGS[i], 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,90,.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#123c5e';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '800 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.fillText('HOUSE', HOUSE.x, HOUSE.y - RINGS[0] + 20);
  ctx.fillStyle = 'rgba(18,60,94,.9)';
  ctx.fillText('BUTTON', HOUSE.x, HOUSE.y + RINGS[2] + 18);
}
