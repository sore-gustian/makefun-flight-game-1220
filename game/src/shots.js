// Deterministic screenshot scenes (?shot=cover|gust|valley|landing). Each
// freezes a real moment of the sortie — same state the flight model
// produces — so the cover carries the whole game at once: chase view, ring
// ahead, a gust front mid-shove with wind streaks, and every instrument lit.

import { gustAt } from './flight.js';

export function applyShot(game, name) {
  const p = game.plane;
  game.phase = 'flying';
  if (name === 'cover') {
    // Threading ring 2 at dawn while the first gust front shoves east:
    // brass hoop around the teal biplane, wind streaks tearing sideways,
    // GUST gauge hot, compass, altitude, speed and heading all readable.
    Object.assign(p, { x: -205, y: 322, z: 80, heading: -0.38, bank: -0.34, pitch: 0.06, speed: 141, throttle: 0.78, fuel: 87, hull: 100, vy: 9 });
    Object.assign(game, { score: 468, combo: 1, bestCombo: 1, ringIndex: 1, starsGot: 1, gustBonuses: 0, time: 10.6, ringTimes: [8.4], lastSplit: 8.4, lastRingAt: 8.4 });
    game.stars[0].taken = true;
    game.message = 'Gust shoving east — lean west through ring 2'; game.messageT = 99;
  } else if (name === 'gust') {
    // Hard bank into a westward front on the way to ring 5, combo alive.
    Object.assign(p, { x: 60, y: 338, z: -1520, heading: -0.55, bank: -0.72, pitch: 0.18, speed: 152, throttle: 0.85, fuel: 66, hull: 100, vy: 14 });
    Object.assign(game, { score: 3310, combo: 4, bestCombo: 4, ringIndex: 4, starsGot: 3, gustBonuses: 1, time: 23.6, ringTimes: [8.4, 6.1, 5.8, 3.3], lastSplit: 3.3, lastRingAt: 23.6 });
    game.stars.forEach((s, i) => { s.taken = i < 3; });
    game.message = 'Ring 4 mid-gust! Gust bonus banked · combo x4'; game.messageT = 99;
  } else if (name === 'valley') {
    // Low fuel over the patchwork, gust warning counting down.
    Object.assign(p, { x: -60, y: 432, z: -2720, heading: -0.52, bank: -0.5, pitch: -0.16, speed: 126, throttle: 0.56, fuel: 33, hull: 74, vy: -11 });
    Object.assign(game, { score: 4980, combo: 6, bestCombo: 6, ringIndex: 6, starsGot: 5, gustBonuses: 2, time: 47.2, ringTimes: [8.4, 6.1, 5.8, 6.4, 7.2, 6.9], lastSplit: 6.9, lastRingAt: 40.8 });
    game.stars.forEach((s, i) => { s.taken = i < 5; });
    game.message = 'Fuel 33% — glide to ring 7, gust in 0.8s'; game.messageT = 99;
  } else if (name === 'landing') {
    // All nine threaded, flaring onto the lit strip in calm air.
    Object.assign(p, { x: 14, y: 122, z: -4240, heading: 0.015, bank: 0.05, pitch: -0.2, speed: 86, throttle: 0.28, fuel: 39, hull: 88, vy: -8 });
    Object.assign(game, { score: 6015, combo: 9, bestCombo: 9, ringIndex: 9, starsGot: 6, gustBonuses: 3, time: 70, ringTimes: [8.4, 6.1, 5.8, 6.4, 7.2, 6.9, 6.6, 6.1, 5.5], lastSplit: 5.5, lastRingAt: 62 });
    game.stars.forEach((s, i) => { s.taken = i < 6; });
    game.message = 'All nine rings threaded — flare gently onto the strip'; game.messageT = 99;
  } else {
    return false;
  }
  game.gust = gustAt(game.time);
  return true;
}
