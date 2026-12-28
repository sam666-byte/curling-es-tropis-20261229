// play.js — Curling Es Tropis game loop: aim, charge, throw, sweep,
// watch Kapten Kunyit answer, score the end, take the hammer, repeat.
// Keyboard and mouse both play; ?demo=1&t=N stages a scene for screenshots.
import {
  VIEW, HOUSE, HACK, TEAMS, ENDS_TOTAL, STONES_PER_END,
  otherTeam, scoreEnd, throwOrder, nextHammer, seededRandom,
} from './rink.js';
import {
  makeStone, launch, stepStones, anyMoving, settleStones, predictPath,
  MIN_WEIGHT, MAX_WEIGHT,
} from './physics.js';
import { chooseShot, skipHint } from './rival.js';
import { drawBackdrop, drawIce } from './render-sheet.js';
import { drawBrushTrail, drawStone, drawSweepers, drawAimGuide, drawParticles } from './render-stones.js';
import { drawScoreboard, drawBottomBar, drawTitle, drawEndBanner, drawFinalBanner } from './render-hud.js';
import { unlockAudio, toggleMute, setRumble, clack, swish, scoreChime, blankThud, throwWhoosh } from './sound.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const demo = params.get('demo') === '1';
const demoT = Number(params.get('t') || 1);
const rng = seededRandom(demo ? 4242 : (Date.now() % 1000000000));

const g = {
  phase: 'title', // title | aim | aiAim | sliding | settle | endScore | gameOver
  stones: [], delivered: null, particles: [], events: [],
  end: 1, hammer: 'kuning', turnTeam: 'merah', order: [], throwIndex: 0,
  score: { merah: 0, kuning: 0 }, endHistory: [],
  stonesLeft: { merah: STONES_PER_END, kuning: STONES_PER_END },
  aimAngle: 0, weight: 405, spin: -1, charging: false, chargeDir: 1,
  sweeping: false, aiSweeping: false, aiShot: null, aiTimer: 0, settleTimer: 0,
  message: 'Selamat datang di Curling Es Tropis!',
  hint: 'Klik atau tekan SPASI untuk mulai. M untuk suara.',
  endResult: null, nextHammerTeam: 'kuning', countingIds: new Set(),
  time: 0, swishTimer: 0, trailTimer: 0, hideBanner: false,
};
const keys = new Set();
let mouseDown = false;

function resetMatch() {
  g.score = { merah: 0, kuning: 0 };
  g.endHistory = [];
  g.end = 1;
  g.hammer = 'kuning'; // Kunyit starts with hammer; Cabai throws first
  startEnd();
}

function startEnd() {
  g.stones = [];
  g.delivered = null;
  g.particles = [];
  g.countingIds = new Set();
  g.endResult = null;
  g.order = throwOrder(g.hammer);
  g.throwIndex = 0;
  g.stonesLeft = { merah: STONES_PER_END, kuning: STONES_PER_END };
  beginThrow();
}

function beginThrow() {
  g.turnTeam = g.order[g.throwIndex];
  g.delivered = null;
  g.sweeping = false;
  g.aiSweeping = false;
  g.charging = false;
  g.spin = -1;
  g.weight = 405;
  g.aimAngle = Math.atan2(HOUSE.y + 34 - HACK.y, HOUSE.x - HACK.x);
  if (g.turnTeam === 'merah') {
    g.phase = 'aim';
    g.message = g.throwIndex === g.order.length - 1 && g.hammer === 'merah'
      ? '🔨 Batu hammer terakhir, MERAH!' : 'Giliranmu, MERAH CABAI. Arahkan batunya.';
    g.hint = skipHint(g.stones, g.hammer, 'merah')
      + '  Mouse/panah arah • tahan SPASI tenaga • Q/E curl.';
  } else {
    g.phase = 'aiAim';
    g.aiTimer = 1.15;
    g.aiShot = chooseShot(g.stones, 'kuning', g.stonesLeft.kuning, rng);
    g.aimAngle = g.aiShot.angle;
    g.weight = g.aiShot.weight;
    g.spin = g.aiShot.spin;
    g.message = `Kapten Kunyit: “${g.aiShot.call}”`;
    g.hint = 'KUNING KUNYIT sedang mengincar… siap-siap menyapu batu berikutnya.';
  }
}

function throwStone() {
  const stone = makeStone(g.turnTeam, HACK.x, HACK.y);
  stone.angle = g.spin * 0.7;
  g.stones.push(stone);
  g.stones.delivered = stone;
  g.delivered = stone;
  g.stonesLeft[g.turnTeam]--;
  launch(stone, g.aimAngle, g.weight, g.spin);
  g.phase = 'sliding';
  g.aiSweeping = g.turnTeam === 'kuning' && g.weight < 470;
  throwWhoosh();
  g.message = g.turnTeam === 'merah'
    ? 'Batu meluncur! Tahan S / SPASI untuk MENYAPU — es licin, batu jalan jauh!'
    : 'Batu kuning meluncur…';
  g.hint = 'Menyapu mengurangi gesekan dan meluruskan curl. Lepas untuk membiarkan batu curl.';
}

function finishThrow() {
  const removed = settleStones(g.stones, g.delivered);
  for (const r of removed) {
    burst(r.stone.x, r.stone.y, '#ffffff', 14);
    if (r.why === 'hog') g.message = 'Kena HOG LINE! Batu berhenti terlalu pendek, dikeluarkan.';
    if (r.why === 'back') g.message = 'Lewat BACK LINE! Batu keluar dari house.';
  }
  g.sweeping = false;
  g.aiSweeping = false;
  setRumble(0);
  g.phase = 'settle';
  g.settleTimer = removed.length ? 1.15 : 0.75;
}

function afterSettle() {
  g.throwIndex++;
  if (g.throwIndex < g.order.length) { beginThrow(); return; }
  const result = scoreEnd(g.stones);
  g.endResult = result;
  g.countingIds = new Set(result.counting.map((s) => s.id));
  if (result.team) {
    g.score[result.team] += result.points;
    g.endHistory.push(`${TEAMS[result.team].short} +${result.points}`);
    scoreChime(result.points);
  } else {
    g.endHistory.push('blank');
    blankThud();
  }
  g.nextHammerTeam = nextHammer(g.hammer, result.team);
  g.phase = g.end >= ENDS_TOTAL ? 'gameOver' : 'endScore';
  g.message = result.team
    ? `END ${g.end}: ${TEAMS[result.team].name} +${result.points} poin!`
    : `END ${g.end}: blank end, tidak ada poin.`;
  g.hint = 'Batu bercahaya adalah batu yang menghitung poin.';
}

function nextEnd() {
  g.hammer = g.nextHammerTeam;
  g.end++;
  startEnd();
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = 30 + rng() * 130;
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
      r: 1.6 + rng() * 3.2, life: 0.55 + rng() * 0.5, maxLife: 1.05, color,
    });
  }
}

// ---- input: mouse aims and charges, keyboard does everything too ----
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}

function confirm() {
  unlockAudio();
  if (g.phase === 'title' || g.phase === 'gameOver') resetMatch();
  else if (g.phase === 'endScore') nextEnd();
}

canvas.addEventListener('pointermove', (event) => {
  if (g.phase !== 'aim' || g.charging) return;
  const p = canvasPoint(event);
  const angle = Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x));
  g.aimAngle = Math.max(-0.24, Math.min(0.24, angle));
});
canvas.addEventListener('pointerdown', (event) => {
  unlockAudio();
  mouseDown = true;
  canvas.setPointerCapture?.(event.pointerId);
  if (g.phase === 'aim') startCharge();
  else confirm();
});
window.addEventListener('pointerup', () => {
  mouseDown = false;
  if (g.phase === 'aim' && g.charging) releaseThrow();
});

function startCharge() {
  g.charging = true;
  g.chargeDir = 1;
  g.weight = MIN_WEIGHT;
}
function releaseThrow() {
  g.charging = false;
  throwStone();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) { keys.add(key); return; }
  keys.add(key);
  unlockAudio();
  if (key === 'm') { g.hint = toggleMute() ? 'Suara mati. M untuk menyalakan.' : 'Suara menyala.'; return; }
  if (key === 'r' && g.phase !== 'sliding') { resetMatch(); return; }
  if (key === 'q' && g.phase === 'aim') g.spin = Math.max(-1, g.spin - 0.5);
  if (key === 'e' && g.phase === 'aim') g.spin = Math.min(1, g.spin + 0.5);
  if (key === ' ') {
    if (g.phase === 'aim' && !g.charging) startCharge();
    else confirm();
  }
  if (key === 'enter') confirm();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ' && g.phase === 'aim' && g.charging) releaseThrow();
});

// ---- simulation ----
function update(dt) {
  g.time += dt;
  for (const p of g.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
  }
  g.particles = g.particles.filter((p) => p.life > 0);
  if (demo) return; // staged scene: lights and sweepers move, stones hold

  if (g.phase === 'aim') {
    const turn = (keys.has('arrowleft') || keys.has('a') ? -1 : 0)
      + (keys.has('arrowright') || keys.has('d') ? 1 : 0);
    g.aimAngle = Math.max(-0.24, Math.min(0.24, g.aimAngle + turn * dt * 0.14));
    if (!g.charging) {
      if (keys.has('arrowup') || keys.has('w')) g.weight = Math.min(MAX_WEIGHT, g.weight + dt * 130);
      if (keys.has('arrowdown')) g.weight = Math.max(MIN_WEIGHT, g.weight - dt * 130);
    } else {
      g.weight += g.chargeDir * dt * 210;
      if (g.weight >= MAX_WEIGHT) { g.weight = MAX_WEIGHT; g.chargeDir = -1; }
      if (g.weight <= MIN_WEIGHT) { g.weight = MIN_WEIGHT; g.chargeDir = 1; }
    }
  } else if (g.phase === 'aiAim') {
    g.aiTimer -= dt;
    if (g.aiTimer <= 0) throwStone();
  } else if (g.phase === 'sliding') {
    const playerSweep = g.turnTeam === 'merah'
      && (keys.has('s') || keys.has(' ') || mouseDown);
    g.sweeping = playerSweep || (g.aiSweeping && g.delivered.x < HOUSE.x - 60);
    g.events.length = 0;
    stepStones(g.stones, dt, g.sweeping, g.events);
    for (const ev of g.events) {
      clack(ev.force);
      burst(ev.x, ev.y, '#eaf7ff', Math.min(16, 4 + ev.force / 22));
    }
    const stone = g.delivered;
    const speed = Math.hypot(stone.vx, stone.vy);
    setRumble(speed / 2600);
    g.trailTimer -= dt;
    if (speed > 24 && g.trailTimer <= 0) {
      g.trailTimer = 0.035;
      stone.trail.push({ x: stone.x, y: stone.y });
      if (stone.trail.length > 110) stone.trail.shift();
    }
    if (g.sweeping && speed > 30) {
      g.swishTimer -= dt;
      if (g.swishTimer <= 0) { g.swishTimer = 0.24; swish(); }
      if (rng() < 0.75) {
        g.particles.push({
          x: stone.x + 34 + rng() * 22, y: stone.y + (rng() - 0.5) * 44,
          vx: 40 + rng() * 90, vy: (rng() - 0.5) * 130,
          r: 1.4 + rng() * 2.6, life: 0.4, maxLife: 0.4, color: '#ffffff',
        });
      }
    }
    if (!anyMoving(g.stones)) finishThrow();
  } else if (g.phase === 'settle') {
    g.settleTimer -= dt;
    if (g.settleTimer <= 0) afterSettle();
  }
}

// ---- drawing ----
function draw() {
  drawBackdrop(ctx, g.time);
  drawIce(ctx);
  if (g.delivered) drawBrushTrail(ctx, g.delivered.trail, g.sweeping);
  for (const stone of g.stones) {
    if (stone.out) continue;
    const counting = g.countingIds.has(stone.id);
    drawStone(ctx, stone, counting ? { glow: '#ffd166' } : {});
  }
  if (g.phase === 'aim' || g.phase === 'aiAim') {
    const preview = makeStone(g.turnTeam, HACK.x, HACK.y);
    preview.angle = g.spin * 0.7;
    drawAimGuide(ctx, predictPath(HACK.x, HACK.y, g.aimAngle, g.weight, g.spin), g.turnTeam);
    drawStone(ctx, preview, { glow: TEAMS[g.turnTeam].stone, label: 'SIAP' });
  }
  if (g.phase === 'sliding' && g.delivered) {
    drawSweepers(ctx, g.delivered, g.sweeping, g.time);
  }
  drawParticles(ctx, g.particles);
  drawScoreboard(ctx, g);
  drawBottomBar(ctx, g);
  if (g.phase === 'title') drawTitle(ctx, g);
  else if (g.phase === 'endScore' && !g.hideBanner) drawEndBanner(ctx, g);
  else if (g.phase === 'gameOver' && !g.hideBanner) drawFinalBanner(ctx, g);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- demo staging for screenshots: ?demo=1&t=1..4, same draw code ----
function stagedStone(team, x, y, angle = 0.6) {
  const stone = makeStone(team, x, y);
  stone.angle = angle;
  stone.touched = true;
  g.stones.push(stone);
  return stone;
}

function stageDemo(scene) {
  g.score = { merah: 4, kuning: 3 };
  g.end = 3;
  g.hammer = 'merah';
  g.turnTeam = 'merah';
  g.stonesLeft = { merah: 2, kuning: 3 };
  // A lived-in house: shot stone red, yellow counting second, guards out front.
  stagedStone('merah', HOUSE.x - 18, HOUSE.y - 26, 0.8);
  stagedStone('kuning', HOUSE.x + 78, HOUSE.y + 86, -0.5);
  stagedStone('merah', HOUSE.x - 86, HOUSE.y + 66, 1.9);
  stagedStone('kuning', HOUSE.x + 96, HOUSE.y - 74, 0.2);
  stagedStone('kuning', HOUSE.x - 248, HOUSE.y - 58, 1.2); // guard
  stagedStone('merah', HOUSE.x - 292, HOUSE.y + 96, -1.1); // guard

  if (scene === 2) {
    g.phase = 'aim';
    g.weight = 416;
    g.spin = -1;
    g.aimAngle = Math.atan2(HOUSE.y + 40 - HACK.y, HOUSE.x - HACK.x);
    g.charging = true;
    g.message = 'MERAH mengincar freeze di samping batu kuning…';
    g.hint = 'Titik-titik = jalur + curl. Tahan SPASI atur tenaga, Q/E putaran, lepas untuk lempar.';
  } else if (scene === 3) {
    g.phase = 'endScore';
    g.hideBanner = true;
    g.endResult = scoreEnd(g.stones);
    g.countingIds = new Set(g.endResult.counting.map((s) => s.id));
    g.score = { merah: 6, kuning: 3 };
    g.message = `END 3 SELESAI — MERAH CABAI +${g.endResult.points} poin dari house!`;
    g.hint = 'Batu bercahaya emas menghitung poin. KUNING pegang 🔨 hammer di END 4.';
    g.hammer = 'kuning';
    g.stonesLeft = { merah: 0, kuning: 0 };
  } else if (scene === 4) {
    g.phase = 'title';
    g.score = { merah: 0, kuning: 0 };
    g.end = 1;
    g.hammer = 'kuning';
    g.stonesLeft = { merah: STONES_PER_END, kuning: STONES_PER_END };
    g.message = 'Curling Es Tropis — Cabai lawan Kunyit di atas es!';
    g.hint = '4 end • 6 batu tiap tim • hammer lempar terakhir • sapu untuk jalan jauh.';
  } else {
    // Cover scene: red stone sliding in with both sweepers on the brush.
    g.phase = 'sliding';
    const stone = stagedStone('merah', 684, HOUSE.y - 30, 0.9);
    stone.vx = 240; stone.vy = 26; stone.moving = true; stone.spin = -1;
    g.delivered = stone;
    g.stones.delivered = stone;
    g.sweeping = true;
    stone.trail = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      stone.trail.push({
        x: 356 + t * (stone.x - 356),
        y: HOUSE.y + 66 - t * 110 + Math.sin(t * 5.2) * 9,
      });
    }
    for (let i = 0; i < 34; i++) {
      g.particles.push({
        x: stone.x + 26 + rng() * 90, y: stone.y + (rng() - 0.5) * 86,
        vx: 60, vy: 0, r: 1.6 + rng() * 3, life: 0.4 + rng() * 0.5,
        maxLife: 0.9, color: '#ffffff',
      });
    }
    g.message = '🧹 SAPU! Batu MERAH meluncur ke house — END 3, hammer di MERAH!';
    g.hint = 'Menyapu = gesekan turun, batu jalan jauh dan curl lurus. Skor MERAH 4 — 3 KUNING.';
  }
}

if (demo) stageDemo(demoT);
requestAnimationFrame(frame);
