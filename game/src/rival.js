// rival.js — Kapten Kunyit, the AI skip. She reads the house like a real
// skip: draw when it is open, guard her shot stone, freeze to the button,
// and peel the player's shot stone out when it sits pretty.
import { HOUSE, HACK, inHouse, stonesByCloseness, distToButton } from './rink.js';
import { weightForDistance, MAX_WEIGHT } from './physics.js';

// Choose a shot for `team`. Returns {angle, weight, spin, call} where
// `call` is the skip's shouted plan, shown on screen while she throws.
export function chooseShot(stones, team, stonesLeft, rng) {
  const live = stones.filter((s) => !s.out);
  const ranked = stonesByCloseness(live).filter((r) => inHouse(r.stone));
  const shot = ranked[0]?.stone || null;
  const mine = ranked.filter((r) => r.stone.team === team);
  const theirs = ranked.filter((r) => r.stone.team !== team);
  const lastStone = stonesLeft <= 1;

  let target, weight, call;
  if (shot && shot.team !== team && distToButton(shot) < 120 && (lastStone || rng() < 0.72)) {
    // Take-out: hit the shot stone square and roll a little.
    target = { x: shot.x, y: shot.y };
    weight = weightForDistance(HOUSE.x - HACK.x + 330);
    call = 'TAKE-OUT! Buang batu merah itu!';
  } else if (shot && shot.team === team && !lastStone && rng() < 0.6) {
    // Guard: park one in front of the house to protect shot stone.
    target = { x: HOUSE.x - 235, y: HOUSE.y + (shot.y - HOUSE.y) * 0.55 };
    weight = weightForDistance(target.x - HACK.x);
    call = 'Guard dulu, jaga batu kita.';
  } else if (theirs.length && mine.length === 0 && rng() < 0.45) {
    // Freeze: snuggle up against their stone and steal shot.
    const t = theirs[0].stone;
    target = { x: t.x - 44, y: t.y + (t.y > HOUSE.y ? -8 : 8) };
    weight = weightForDistance(target.x - HACK.x + 26);
    call = 'Freeze… nempel pelan-pelan.';
  } else {
    // Draw to the button, shaded to the open side of the house.
    const shade = mine.length ? (rng() < 0.5 ? -46 : 46) : (rng() - 0.5) * 40;
    target = { x: HOUSE.x + (rng() - 0.5) * 30, y: HOUSE.y + shade };
    weight = weightForDistance(target.x - HACK.x);
    call = lastStone ? 'Draw terakhir, ke button!' : 'Draw ke tengah house.';
  }

  // Aim a touch wide of the target: the chosen spin curls it back in.
  const spin = target.y >= HOUSE.y ? -1 : 1;
  const aimY = target.y + spin * -72;
  const angle = Math.atan2(aimY - HACK.y, target.x - HACK.x);
  // Human hands: small honest errors in line and weight.
  const lineError = (rng() - 0.5) * 0.011;
  const weightError = 1 + (rng() - 0.5) * 0.045;
  return {
    angle: angle + lineError,
    weight: Math.min(MAX_WEIGHT, weight * weightError),
    spin,
    call,
    target,
  };
}

// The player's caddie hint: one honest sentence about the house right now.
export function skipHint(stones, hammer, team) {
  const ranked = stonesByCloseness(stones).filter((r) => inHouse(r.stone));
  if (!ranked.length) return 'House kosong — draw pertama ke button, jangan kegedean.';
  const shot = ranked[0].stone;
  if (shot.team === team) return 'Batu kita pegang shot. Guard di depan, atau tambah satu lagi.';
  return hammer === team
    ? 'Merah kalah shot, tapi hammer di kita. Take-out atau freeze?'
    : 'Kuning pegang shot. Peel keluar, atau curi dengan freeze.';
}
