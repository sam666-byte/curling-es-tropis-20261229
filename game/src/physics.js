// physics.js — sliding stones: ice friction, curl from spin, sweeping
// that melts a path ahead of the stone, and stone-on-stone take-outs.
import { SHEET, STONE_R, HOG_X, BACK_X, HOUSE, RINGS } from './rink.js';

export const ICE_FRICTION = 96; // px/s^2 of deceleration on plain ice
export const SWEPT_FRICTION = 76; // sweeping polishes the path: ~25% farther
export const MIN_WEIGHT = 300; // gentlest throw, stops well short of house
export const MAX_WEIGHT = 545; // full take-out weight
export const STOP_SPEED = 4;

let nextStoneId = 1;
export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: 0, moving: false, out: false, touched: false,
    thrownBy: team, trail: [],
  };
}

export function launch(stone, angle, weight, spin) {
  stone.vx = Math.cos(angle) * weight;
  stone.vy = Math.sin(angle) * weight;
  stone.spin = spin; // -1 in-turn .. +1 out-turn
  stone.moving = true;
  stone.touched = false;
  stone.trail = [];
}

// Weight that would stop a stone after travelling `distance` on plain ice,
// so the AI (and the aim guide) can think in draw / guard / take-out terms.
export function weightForDistance(distance, friction = ICE_FRICTION) {
  return Math.sqrt(Math.max(0, 2 * friction * distance));
}
export function distanceForWeight(weight, friction = ICE_FRICTION) {
  return (weight * weight) / (2 * friction);
}

const speedOf = (s) => Math.hypot(s.vx, s.vy);

// One physics step. `sweeping` is true while the brush is working the ice
// directly ahead of the delivered stone: friction drops and the curl
// straightens, exactly the two gifts sweeping gives a real skip.
export function stepStones(stones, dt, sweeping, events) {
  const sub = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / sub;
  for (let i = 0; i < sub; i++) stepOnce(stones, h, sweeping, events);
}

function stepOnce(stones, dt, sweeping, events) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const speed = speedOf(s);
    if (speed <= STOP_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / speed, uy = s.vy / speed;
    const isDelivered = s === stones.delivered;
    const friction = sweeping && isDelivered ? SWEPT_FRICTION : ICE_FRICTION;
    // Curl: spin bends the path sideways, stronger as the stone slows.
    const curl = s.spin * 26 * Math.min(1, 190 / Math.max(speed, 60));
    const straighten = sweeping && isDelivered ? 0.35 : 1;
    s.vx += (-ux * friction - uy * curl * straighten) * dt;
    s.vy += (-uy * friction + ux * curl * straighten) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6 + speed * dt * 0.004;
    // Side boards: a stone kissing the edge stays in play, bouncing softly.
    const top = SHEET.y + STONE_R, bottom = SHEET.y + SHEET.h - STONE_R;
    if (s.y < top) { s.y = top; s.vy = Math.abs(s.vy) * 0.45; }
    if (s.y > bottom) { s.y = bottom; s.vy = -Math.abs(s.vy) * 0.45; }
    if (s.x < SHEET.x + STONE_R) { s.x = SHEET.x + STONE_R; s.vx = Math.abs(s.vx) * 0.4; }
  }
  collideStones(stones, events);
}

function collideStones(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal masses: swap the normal components, keep the tangents.
      // That is what makes a peel, a raise and a gentle freeze all work.
      const aN = a.vx * nx + a.vy * ny;
      const bN = b.vx * nx + b.vy * ny;
      const closing = aN - bN;
      if (closing <= 0) continue;
      const restitution = 0.94;
      const impulse = ((1 + restitution) / 2) * closing;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speedOf(a) > STOP_SPEED;
      b.moving = speedOf(b) > STOP_SPEED;
      a.touched = true; b.touched = true;
      if (events) events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: closing });
    }
  }
}

export const anyMoving = (stones) => stones.some((s) => !s.out && s.moving);

// After everything stops: hog-line and back-line removals, the two ways
// a stone leaves the end without being knocked out.
export function settleStones(stones, delivered) {
  const removed = [];
  for (const s of stones) {
    if (s.out) continue;
    const pastBack = s.x - STONE_R > BACK_X;
    const offSheet = s.x + STONE_R > SHEET.x + SHEET.w + 30;
    if (pastBack || offSheet) { s.out = true; removed.push({ stone: s, why: 'back' }); }
  }
  if (delivered && !delivered.out && !delivered.touched && delivered.x + STONE_R < HOG_X) {
    delivered.out = true;
    removed.push({ stone: delivered, why: 'hog' });
  }
  return removed;
}

// Predicted resting point of a plain draw, for the dotted aim guide:
// integrates the same friction and curl the real throw will feel.
export function predictPath(x, y, angle, weight, spin, sweeping = false) {
  const ghost = makeStone('merah', x, y);
  launch(ghost, angle, weight, spin);
  const bag = [ghost];
  bag.delivered = ghost;
  const points = [{ x, y }];
  for (let t = 0; t < 9 && ghost.moving; t += 1 / 30) {
    stepStones(bag, 1 / 30, sweeping, null);
    if (points.length === 0 || Math.hypot(ghost.x - points[points.length - 1].x, ghost.y - points[points.length - 1].y) > 26) {
      points.push({ x: ghost.x, y: ghost.y });
    }
  }
  points.push({ x: ghost.x, y: ghost.y });
  return points;
}

export const houseEdgeDistance = () => HOUSE.x - RINGS[0];
