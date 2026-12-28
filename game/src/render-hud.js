// render-hud.js — scoreboard in the sport's own spirit: end, hammer and
// score always on screen, stones remaining as pips, weight and curl
// meters while aiming, and the title / end / final banners.
import { VIEW, TEAMS, ENDS_TOTAL, STONES_PER_END } from './rink.js';
import { roundRect } from './render-sheet.js';
import { MIN_WEIGHT, MAX_WEIGHT } from './physics.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function teamCard(ctx, x, team, score, hammer, stonesLeft, active) {
  const t = TEAMS[team];
  panel(ctx, x, 14, 330, 64, active ? 'rgba(8,48,44,.94)' : 'rgba(6,32,34,.82)');
  ctx.fillStyle = t.stone;
  ctx.beginPath(); ctx.arc(x + 34, 46, 19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8f4f8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = t.dark;
  ctx.beginPath(); ctx.roundRect(x + 22, 41, 24, 10, 5); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 21px ${FONT}`;
  ctx.fillText(t.name, x + 64, 42);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = hammer ? '#ffd166' : 'rgba(255,255,255,.55)';
  ctx.fillText(hammer ? '🔨 HAMMER' : 'tanpa hammer', x + 64, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 40px ${FONT}`;
  ctx.fillText(String(score), x + 318, 58);
  // Stones remaining this end, as little handles.
  for (let i = 0; i < STONES_PER_END; i++) {
    ctx.globalAlpha = i < stonesLeft ? 1 : 0.18;
    ctx.fillStyle = t.stone;
    ctx.beginPath(); ctx.arc(x + 196 + i * 17, 64, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScoreboard(ctx, g) {
  teamCard(ctx, 56, 'merah', g.score.merah, g.hammer === 'merah',
    g.stonesLeft.merah, g.turnTeam === 'merah' && g.phase !== 'title');
  teamCard(ctx, VIEW.w - 386, 'kuning', g.score.kuning, g.hammer === 'kuning',
    g.stonesLeft.kuning, g.turnTeam === 'kuning' && g.phase !== 'title');
  // Centre: end and total ends, big enough to read shrunk.
  panel(ctx, VIEW.w / 2 - 118, 12, 236, 68, 'rgba(10,58,66,.95)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(`END ${g.end} / ${ENDS_TOTAL}`, VIEW.w / 2, 46);
  ctx.fillStyle = '#c9f2e4';
  ctx.font = `700 13px ${FONT}`;
  const turn = g.phase === 'title' ? 'CURLING ES TROPIS'
    : g.phase === 'gameOver' ? 'PERTANDINGAN SELESAI'
    : g.phase === 'endScore' ? 'END SELESAI — hitung poin'
    : g.turnTeam === 'merah' ? 'Giliran MERAH melempar' : 'Giliran KUNING melempar';
  ctx.fillText(turn, VIEW.w / 2, 68);
}

export function drawBottomBar(ctx, g) {
  panel(ctx, 56, VIEW.h - 92, VIEW.w - 112, 78, 'rgba(6,34,36,.9)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(g.message, 80, VIEW.h - 58);
  ctx.fillStyle = 'rgba(220,245,238,.82)';
  ctx.font = `600 14.5px ${FONT}`;
  ctx.fillText(g.hint, 80, VIEW.h - 32);
  drawWeightMeter(ctx, g);
  drawCurlMeter(ctx, g);
  if (g.sweeping) {
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(6,40,38,.85)';
    ctx.lineWidth = 5;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.strokeText('🧹 SAPU! SAPU! SAPU!', 430, 146);
    ctx.fillText('🧹 SAPU! SAPU! SAPU!', 430, 146);
  }
}

function drawWeightMeter(ctx, g) {
  const x = 760, y = VIEW.h - 66, w = 250, h = 16;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = `800 12px ${FONT}`;
  ctx.fillText('TENAGA / WEIGHT', x, y - 6);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#2ec4b6');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#e63946');
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const frac = Math.max(0, Math.min(1, (g.weight - MIN_WEIGHT) / (MAX_WEIGHT - MIN_WEIGHT)));
  ctx.fillStyle = grad;
  if (frac > 0.01) { roundRect(ctx, x, y, w * frac, h, 8); ctx.fill(); }
  // Draw-weight marker: the weight that stops on the button.
  const drawFrac = (405 - MIN_WEIGHT) / (MAX_WEIGHT - MIN_WEIGHT);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * drawFrac - 1.5, y - 4, 3, h + 8);
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('draw', x + w * drawFrac, y + h + 14);
  ctx.fillText('take-out', x + w - 24, y + h + 14);
}

function drawCurlMeter(ctx, g) {
  const x = 1046, y = VIEW.h - 66, w = 150, h = 16;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.font = `800 12px ${FONT}`;
  ctx.fillText('PUTARAN / CURL', x, y - 6);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w / 2 - 1, y - 3, 2, h + 6);
  const cx = x + w / 2 + g.spin * (w / 2 - 10);
  ctx.fillStyle = TEAMS[g.turnTeam].stone;
  ctx.beginPath(); ctx.arc(cx, y + h / 2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('◀ Q', x + 16, y + h + 14);
  ctx.fillText('E ▶', x + w - 16, y + h + 14);
}

function banner(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3,22,24,.58)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 760, h = 336, x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2 - 10;
  panel(ctx, x, y, w, h, 'rgba(7,44,46,.96)');
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, w, 10, 5); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillText(title, VIEW.w / 2, y + 84);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = '#d9f6ec';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 132 + i * 34));
}

export function drawTitle(ctx, g) {
  banner(ctx, '🥌 CURLING ES TROPIS', [
    'MERAH CABAI lawan KUNING KUNYIT — 4 end, 6 batu tiap tim.',
    'Mouse / panah: arah  •  tahan SPASI: tenaga  •  lepas: lempar',
    'Q / E: putaran curl  •  tahan S saat meluncur: SAPU esnya!',
    'Batu terdekat button yang pegang shot. Hammer = lempar terakhir.',
    '',
    'Klik atau tekan SPASI untuk mulai',
  ], '#e63946');
}

export function drawEndBanner(ctx, g) {
  const r = g.endResult;
  if (!r) return;
  if (!r.team) {
    banner(ctx, `END ${g.end} — BLANK END`, [
      'Tidak ada batu di house. Skor tidak berubah.',
      `${TEAMS[g.hammer].name} tetap pegang 🔨 hammer.`,
      '',
      'Klik / SPASI untuk end berikutnya',
    ], '#2ec4b6');
    return;
  }
  banner(ctx, `END ${g.end} — ${TEAMS[r.team].short} +${r.points}`, [
    `${TEAMS[r.team].name} ambil ${r.points} poin dari house.`,
    `Skor: MERAH ${g.score.merah} — ${g.score.kuning} KUNING`,
    `${TEAMS[g.nextHammerTeam].name} pegang 🔨 hammer end berikutnya.`,
    '',
    'Klik / SPASI untuk lanjut',
  ], TEAMS[r.team].stone);
}

export function drawFinalBanner(ctx, g) {
  const { merah, kuning } = g.score;
  const title = merah === kuning ? '🤝 SERI! ESNYA CAIR'
    : merah > kuning ? '🏆 MERAH CABAI JUARA!' : '🏆 KUNING KUNYIT JUARA!';
  banner(ctx, title, [
    `Skor akhir: MERAH ${merah} — ${kuning} KUNING`,
    g.endHistory.map((e, i) => `End ${i + 1}: ${e}`).join('   •   '),
    '',
    'Klik / tekan R untuk main lagi',
  ], '#ffd166');
}
