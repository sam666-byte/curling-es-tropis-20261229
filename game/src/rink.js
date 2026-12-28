// rink.js — sheet geometry, teams, and real curling scoring rules.
// The sheet runs left (hack) to right (house) so the whole end fits one
// wide screen: draw, guard, freeze and take-out all stay readable.

export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 56, y: 104, w: 1168, h: 500 };
export const HACK = { x: 158, y: 354 };
export const HOUSE = { x: 1016, y: 354 };
export const RINGS = [152, 104, 58, 24]; // 12ft, 8ft, 4ft, button
export const STONE_R = 23;
export const HOG_X = 716; // a stone stopping short of here (untouched) is out
export const BACK_X = HOUSE.x + RINGS[0] + 26; // fully past here is out
export const ENDS_TOTAL = 4;
export const STONES_PER_END = 6; // per team, alternating throws

export const TEAMS = {
  merah: {
    id: 'merah', name: 'MERAH CABAI', short: 'MERAH',
    stone: '#e63b2e', dark: '#8f1d14', light: '#ff8a70', ink: '#fff3ec',
  },
  kuning: {
    id: 'kuning', name: 'KUNING KUNYIT', short: 'KUNING',
    stone: '#f5b921', dark: '#9a6a05', light: '#ffe08a', ink: '#3a2a02',
  },
};
export const otherTeam = (id) => (id === 'merah' ? 'kuning' : 'merah');

// Small deterministic RNG so demo scenes and ice pebble look identical
// on every machine and every screenshot.
export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const distToButton = (stone) =>
  Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);

// A stone counts when any part of it touches the outer ring.
export const inHouse = (stone) => distToButton(stone) - STONE_R <= RINGS[0];

// Stones sorted by closeness to the button, closest first.
export function stonesByCloseness(stones) {
  return stones
    .filter((s) => !s.out)
    .map((s) => ({ stone: s, d: distToButton(s) }))
    .sort((a, b) => a.d - b.d);
}

// Real end scoring: only the team holding shot stone scores, one point
// for each of its stones closer than the opponent's best stone.
export function scoreEnd(stones) {
  const ranked = stonesByCloseness(stones).filter((r) => inHouse(r.stone));
  if (!ranked.length) return { team: null, points: 0, counting: [] };
  const winner = ranked[0].stone.team;
  const counting = [];
  for (const r of ranked) {
    if (r.stone.team !== winner) break;
    counting.push(r.stone);
  }
  return { team: winner, points: counting.length, counting };
}

// Who throws next in an end: the team without hammer throws first,
// then throws strictly alternate until both sides are out of stones.
export function throwOrder(hammer) {
  const first = otherTeam(hammer);
  const order = [];
  for (let i = 0; i < STONES_PER_END; i++) order.push(first, hammer);
  return order;
}

// Hammer for the next end: the team that did not score takes it;
// a blank end keeps the hammer where it was.
export function nextHammer(hammer, scoredTeam) {
  if (!scoredTeam) return hammer;
  return otherTeam(scoredTeam);
}
