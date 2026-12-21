// Flight model and sortie rules. The plane always moves forward; the pilot
// trades throttle, bank and pitch against speed, fuel and hull — and now
// against the dawn crosswind. Gust fronts roll down the valley on a rhythm
// you can learn: a warning arrow, a three-second shove sideways, then calm.
// Thread a ring while a gust is shoving and the run pays a gust bonus, so
// the brave line through the wind is worth more than waiting it out.

import { RINGS, RUNWAY, TOWERS, BALLOONS, THUNDERCLOUDS, STARS, distanceTo } from './world.js';
import { axis } from './input.js';

export const MISSIONS = [
  'Thread the nine brass rings in order',
  'Clean rings build the combo',
  'Gust coming? Lean into the arrow',
  'Ring mid-gust pays the gust bonus',
  'Line up on the strip lights, land soft',
];

// Gust rhythm: first front at t=9s, then every 13s, alternating direction,
// each shoving for 3.2s with a 1.6s warning before it lands.
export const GUST = { first: 9, period: 13, duration: 3.2, warn: 1.6, strength: 34 };

export function gustAt(time) {
  if (time < GUST.first - GUST.warn) return { phase: 'calm', dir: 0, force: 0, nextIn: GUST.first - time };
  const cycle = Math.floor((time - GUST.first) / GUST.period);
  const tIn = time - GUST.first - cycle * GUST.period;
  const dir = cycle % 2 === 0 ? 1 : -1; // +1 shoves east, -1 shoves west
  if (tIn < 0) return { phase: 'warning', dir, force: 0, nextIn: -tIn };
  if (tIn < GUST.duration) {
    const swell = Math.sin((tIn / GUST.duration) * Math.PI); // eases in and out
    return { phase: 'gusting', dir, force: dir * GUST.strength * swell, nextIn: 0 };
  }
  const nextIn = GUST.period - tIn;
  if (nextIn <= GUST.warn) return { phase: 'warning', dir: -dir, force: 0, nextIn };
  return { phase: 'calm', dir: 0, force: 0, nextIn };
}

export function createGame() {
  return {
    phase: 'title', // title | flying | landed | crashed
    time: 0, score: 0, combo: 0, bestCombo: 0,
    ringIndex: 0, starsGot: 0, gustBonuses: 0, message: '', messageT: 0,
    ringTimes: [], lastRingAt: 0, lastSplit: null,
    gust: gustAt(0), gustAnnounced: -1,
    plane: {
      x: 0, y: 255, z: 1020, heading: 0, pitch: 0, bank: 0,
      speed: 118, throttle: 0.62, fuel: 100, hull: 100, vy: 0,
    },
    stars: STARS.map((s) => ({ ...s, taken: false })),
    shake: 0, warnT: 0, hurtT: 0,
  };
}

export function startSortie(game) {
  Object.assign(game, createGame(), { phase: 'flying' });
  say(game, 'Ring 1 ahead — follow the amber marker');
}

function say(game, text) { game.message = text; game.messageT = 3.2; }

export function targetOf(game) {
  if (game.ringIndex < RINGS.length) return { ...RINGS[game.ringIndex], label: `RING ${game.ringIndex + 1}` };
  return { x: RUNWAY.x, y: 40, z: (RUNWAY.zNear + RUNWAY.zFar) / 2, label: 'RUNWAY' };
}

export function updateFlight(game, input, dt, audio) {
  const p = game.plane;
  game.time += dt;
  if (game.messageT > 0) game.messageT -= dt;
  game.shake = Math.max(0, game.shake - dt * 2.2);
  game.hurtT = Math.max(0, game.hurtT - dt);

  // The crosswind itself: announce each front once, then let it shove.
  game.gust = gustAt(game.time);
  const front = Math.floor((game.time - GUST.first) / GUST.period);
  if (game.gust.phase === 'gusting' && game.gustAnnounced !== front) {
    game.gustAnnounced = front;
    say(game, game.gust.dir > 0 ? 'Crosswind gust — shoving you east, lean west' : 'Crosswind gust — shoving you west, lean east');
    audio.gust();
  }

  const rollIn = axis(input, ['arrowleft', 'a'], ['arrowright', 'd']) + (input.mouseHeld ? input.mouseSteer : 0);
  const pitchIn = axis(input, ['arrowdown', 's'], ['arrowup', 'w']) + (input.mouseHeld ? input.mousePitch : 0);
  const boost = input.keys.has(' ') && p.fuel > 1;

  if (input.keys.has('r') || input.keys.has('shift')) p.throttle = Math.min(1, p.throttle + dt * 0.55);
  if (input.keys.has('f') || input.keys.has('control')) p.throttle = Math.max(0, p.throttle - dt * 0.55);

  // Bank is what turns her; pitch trades speed for climb. Both ease back
  // toward level so the camera never fights the pilot.
  const authority = Math.min(1, p.speed / 90);
  p.bank += ((Math.max(-1, Math.min(1, rollIn)) * 0.95) - p.bank) * Math.min(1, dt * 4.2);
  p.pitch += ((Math.max(-1, Math.min(1, pitchIn)) * 0.5) - p.pitch) * Math.min(1, dt * 3.4);
  p.heading = (p.heading + Math.sin(p.bank) * 0.62 * authority * dt + Math.PI * 2) % (Math.PI * 2);

  const targetSpeed = 42 + p.throttle * 128 + (boost ? 46 : 0) - Math.sin(p.pitch) * 58;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * (boost ? 0.9 : 0.45));
  p.vy = Math.sin(p.pitch) * p.speed * 0.62 - (p.speed < 58 ? (58 - p.speed) * 0.55 : 0);

  p.x += Math.sin(p.heading) * p.speed * dt + game.gust.force * dt;
  p.z -= Math.cos(p.heading) * p.speed * dt;
  p.y += p.vy * dt;
  p.y = Math.min(p.y, 980);

  p.fuel = Math.max(0, p.fuel - dt * (0.55 + p.throttle * 1.15 + (boost ? 2.4 : 0)));
  if (p.fuel <= 0) { p.throttle = 0; if (game.warnT <= 0) { say(game, 'Tanks dry — glide her home'); audio.warn(); game.warnT = 4; } }
  game.warnT -= dt;

  checkRing(game, audio);
  checkStars(game, audio);
  checkHazards(game, audio);
  checkGround(game, audio);
}

function checkRing(game, audio) {
  if (game.ringIndex >= RINGS.length) return;
  const p = game.plane, ring = RINGS[game.ringIndex];
  if (distanceTo(p, ring) < ring.r * 0.92) {
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    let gained = 250 + game.combo * 50 + Math.round(p.speed);
    // Threading the hoop while the wind is physically shoving the airframe
    // is the run's signature trick, and it pays like one.
    const gustBonus = game.gust.phase === 'gusting' ? 175 : 0;
    if (gustBonus) { gained += gustBonus; game.gustBonuses += 1; }
    game.score += gained;
    // Split timing: how long that leg took, kept for the HUD and the end
    // card, so a second run has something concrete to chase ring by ring.
    game.lastSplit = game.time - game.lastRingAt;
    game.ringTimes.push(game.lastSplit);
    game.lastRingAt = game.time;
    game.ringIndex += 1;
    audio.ring(game.combo);
    if (gustBonus) audio.gustBonus();
    if (game.ringIndex >= RINGS.length) say(game, `All nine rings threaded! +${gained} — now land on the strip`);
    else if (gustBonus) say(game, `Ring ${game.ringIndex} mid-gust! +${gained} with gust bonus · combo x${game.combo}`);
    else say(game, `Ring ${game.ringIndex} clean! +${gained} · combo x${game.combo}`);
  } else if (p.z < ring.z - 260 && Math.abs(p.x - ring.x) > ring.r) {
    if (game.combo > 0) { game.combo = 0; say(game, 'Missed the line — combo lost, circle back'); }
  }
}

function checkStars(game, audio) {
  const p = game.plane;
  for (const s of game.stars) {
    if (!s.taken && distanceTo(p, s) < 78) {
      s.taken = true; game.starsGot += 1; game.score += 150;
      p.fuel = Math.min(100, p.fuel + 9);
      say(game, 'Cargo star +150 · +9 fuel'); audio.star();
    }
  }
}

function checkHazards(game, audio) {
  const p = game.plane;
  if (game.hurtT > 0) return; // brief grace so one knock is one heart
  const hit = (label) => {
    p.hull -= 26; game.combo = 0; game.shake = 1; game.hurtT = 1.4;
    say(game, `${label} Hearts left: ${'♥'.repeat(Math.max(0, Math.ceil(p.hull / 20)))}`);
    audio.thud();
    p.y += 55; p.speed *= 0.72;
    if (p.hull <= 0) endRun(game, false, 'The airframe gave up over the valley');
  };
  for (const t of TOWERS) {
    if (Math.hypot(p.x - t.x, p.z - t.z) < 46 && p.y < t.h) { hit('Clipped a radio tower'); return; }
  }
  for (const b of BALLOONS) {
    if (distanceTo(p, b) < 62) { hit('Bumped a festival balloon'); return; }
  }
  for (const c of THUNDERCLOUDS) {
    if (distanceTo(p, c) < c.r * 0.72) { hit('Thundercloud! Lightning shakes a heart loose'); return; }
  }
}

function checkGround(game, audio) {
  const p = game.plane;
  if (p.y > 14) return;
  const onRunway = Math.abs(p.x - RUNWAY.x) < RUNWAY.halfWidth && p.z < RUNWAY.zNear + 60 && p.z > RUNWAY.zFar - 60;
  const headingDeg = p.heading * 180 / Math.PI;
  const aligned = headingDeg < 24 || headingDeg > 336;
  if (onRunway && game.ringIndex >= RINGS.length && aligned && p.speed < 118 && p.vy > -26) {
    const softness = Math.max(0, 600 - Math.round(Math.abs(p.vy) * 14) - Math.round(Math.max(0, p.speed - 70) * 3));
    game.score += 800 + softness + Math.round(p.fuel) * 4 + Math.round(p.hull) * 3 + game.gustBonuses * 25;
    endRun(game, true, softness > 420 ? 'A greaser of a landing — the coast applauds' : 'Down safe on the Ember Coast strip');
    audio.fanfare();
  } else if (onRunway && game.ringIndex < RINGS.length) {
    endRun(game, false, 'Landed early — the rings were the job');
  } else if (onRunway && !aligned) {
    endRun(game, false, 'Sideways onto the strip — that ends badly');
  } else if (onRunway) {
    endRun(game, false, 'Too hot and too steep for the strip');
  } else {
    endRun(game, false, Math.abs(p.x) > 1500 ? 'Down in the sea off Ember Coast' : 'Into the valley floor');
  }
}

function endRun(game, landed, text) {
  game.phase = landed ? 'landed' : 'crashed';
  game.message = text; game.messageT = 999;
  game.plane.y = Math.max(game.plane.y, 12);
}

// The quickest single leg of the run, or null before the first ring. The
// opening leg counts from takeoff, so it is usually the one to beat.
export function fastestSplit(game) {
  if (!game.ringTimes.length) return null;
  return Math.min(...game.ringTimes);
}

export function formatSplit(seconds) {
  if (seconds === null || seconds === undefined) return '--.-s';
  return `${seconds.toFixed(1)}s`;
}

// Where the next three gust fronts sit on the clock, for the forecast
// strip: each entry is seconds from now, direction, and whether it is the
// front already shoving or still on its way down the valley.
export function gustForecast(game, count = 3) {
  const out = [];
  const now = game.time;
  let front = Math.max(0, Math.floor((now - GUST.first) / GUST.period));
  while (out.length < count) {
    const startsAt = GUST.first + front * GUST.period;
    const endsAt = startsAt + GUST.duration;
    if (endsAt > now) {
      out.push({
        inSeconds: Math.max(0, startsAt - now),
        dir: front % 2 === 0 ? 1 : -1,
        active: now >= startsAt,
        endsIn: Math.max(0, endsAt - now),
      });
    }
    front += 1;
  }
  return out;
}

export function gradeFor(game) {
  if (game.phase !== 'landed') return '—';
  if (game.score >= 5800) return 'S · Dawn Courier Ace';
  if (game.score >= 4900) return 'A · Coast Regular';
  if (game.score >= 4000) return 'B · Steady Hand';
  return 'C · Delivered, somehow';
}
