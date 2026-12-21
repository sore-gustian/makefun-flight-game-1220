// Lit cockpit instruments over the chase view: compass tape, mission card,
// valley minimap, big altitude/speed/heading readouts, throttle-fuel-hearts,
// artificial horizon — and the wind gauge, a fat arrow that warns which way
// the next gust front will shove you before it arrives.

import { RINGS, RUNWAY, bearingTo, distanceTo } from './world.js';
import { targetOf, MISSIONS, gustForecast, formatSplit } from './flight.js';

const PANEL = 'rgba(10,24,38,.86)';
const EDGE = 'rgba(125,211,252,.55)';
const AMBER = '#ffb020';
const CYAN = '#7dd3fc';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL; ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5; ctx.stroke();
}

function label(ctx, text, x, y, colour = CYAN, size = 13, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, W, H, game) {
  const p = game.plane;
  const headingDeg = ((Math.round(p.heading * 180 / Math.PI) % 360) + 360) % 360;
  const knots = Math.round(p.speed * 0.92);
  const feet = Math.round(p.y * 3.28);
  const target = targetOf(game);
  const targetDist = Math.round(distanceTo(p, target));
  const targetBearing = Math.round(bearingTo(p, target));

  drawCompass(ctx, W, headingDeg, targetBearing);
  drawMissionCard(ctx, game, target, targetDist);
  drawMinimap(ctx, W, game);
  drawPrimaryInstruments(ctx, H, feet, knots, headingDeg, p);
  drawBars(ctx, W, H, p);
  drawHorizon(ctx, W, H, p);
  drawWindGauge(ctx, W, H, game);

  if (game.message && game.messageT > 0 && game.phase === 'flying') {
    ctx.font = '800 25px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(game.message).width + 44;
    panel(ctx, W / 2 - w / 2, 112, w, 44, 22);
    label(ctx, game.message, W / 2, 141, '#ffffff', 25, 'center', 800);
  }
  label(ctx, '← → / A D bank · ↑ ↓ / W S pitch · R/F throttle · SPACE boost · P pause · M mute · H help',
    W / 2, H - 22, 'rgba(255,255,255,.92)', 16, 'center', 700);
}

function drawWindGauge(ctx, W, H, game) {
  const gust = game.gust;
  const w = 340, x = W / 2 - w / 2, y = H - 212;
  const hot = gust.phase === 'gusting';
  const warn = gust.phase === 'warning';
  ctx.save();
  if (hot || warn) {
    ctx.beginPath(); ctx.roundRect(x, y, w, 88, 14);
    ctx.fillStyle = hot ? 'rgba(120,40,10,.88)' : 'rgba(90,60,8,.88)'; ctx.fill();
    ctx.strokeStyle = hot ? '#ff6b5e' : AMBER; ctx.lineWidth = 2.5; ctx.stroke();
  } else {
    panel(ctx, x, y, w, 88, 14);
  }
  const dir = gust.dir;
  const arrow = dir > 0 ? '➔➔➔' : dir < 0 ? '⬅⬅⬅' : '·';
  const text = hot ? `GUST ${arrow} ${Math.abs(Math.round(gust.force))} kt crosswind`
    : warn ? `GUST IN ${gust.nextIn.toFixed(1)}s ${arrow} lean ${dir > 0 ? 'west' : 'east'}`
    : `WIND CALM · next gust ${Math.max(0, Math.round(gust.nextIn))}s`;
  label(ctx, text, W / 2, y + 32, hot ? '#ffd9d4' : warn ? '#ffe9b3' : CYAN, 19, 'center', 900);
  drawGustForecast(ctx, x, y + 48, w, game);
  ctx.restore();
}

// The next three fronts on one strip: a small timeline with an arrow and a
// countdown per front, the active one lit red. Planning two gusts ahead is
// how you arrive at a ring already leaning the right way.
function drawGustForecast(ctx, x, y, w, game) {
  const fronts = gustForecast(game, 3);
  label(ctx, 'FORECAST', x + 16, y + 16, 'rgba(226,232,240,.75)', 11, 'left', 800);
  fronts.forEach((front, i) => {
    const cx = x + 108 + i * 76;
    const arrow = front.dir > 0 ? '➔' : '⬅';
    const when = front.active ? 'NOW' : `${Math.ceil(front.inSeconds)}s`;
    ctx.beginPath();
    ctx.roundRect(cx - 34, y - 2, 68, 30, 9);
    ctx.fillStyle = front.active ? 'rgba(255,107,94,.35)' : 'rgba(255,255,255,.10)';
    ctx.fill();
    if (front.active) { ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 1.5; ctx.stroke(); }
    label(ctx, `${arrow} ${when}`, cx, y + 19, front.active ? '#ffd9d4' : '#e2e8f0', 15, 'center', 900);
  });
  void w;
}

function drawCompass(ctx, W, headingDeg, targetBearing) {
  const w = 430, x = W / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 52);
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, 44, 9); ctx.clip();
  for (let deg = 0; deg < 360; deg += 15) {
    const d = ((deg - headingDeg + 540) % 360) - 180;
    if (Math.abs(d) > 62) continue;
    const px = W / 2 + d * 3.4;
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, y + 36); ctx.lineTo(px, y + (deg % 45 === 0 ? 24 : 30)); ctx.stroke();
    if (names[deg]) label(ctx, names[deg], px, y + 21, deg === 0 ? AMBER : '#fff', 17, 'center', 800);
  }
  let off = ((targetBearing - headingDeg + 540) % 360) - 180;
  off = Math.max(-58, Math.min(58, off));
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(W / 2 + off * 3.4, y + 44); ctx.lineTo(W / 2 + off * 3.4 - 7, y + 55); ctx.lineTo(W / 2 + off * 3.4 + 7, y + 55);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(W / 2, y + 40); ctx.lineTo(W / 2 - 8, y + 54); ctx.lineTo(W / 2 + 8, y + 54); ctx.closePath(); ctx.fill();
  panel(ctx, W / 2 - 62, y + 60, 124, 34, 17);
  label(ctx, `HDG ${String(headingDeg).padStart(3, '0')}°`, W / 2, y + 84, '#fff', 19, 'center', 800);
}

function drawMissionCard(ctx, game, target, targetDist) {
  panel(ctx, 18, 16, 330, 148);
  label(ctx, 'EMBER POST', 36, 46, AMBER, 22, 'left', 900);
  label(ctx, MISSIONS[Math.min(MISSIONS.length - 1, Math.floor(game.ringIndex / 2))], 36, 70, '#e2e8f0', 14.5, 'left', 600);
  label(ctx, `SCORE ${game.score.toLocaleString()}`, 36, 100, '#fff', 24, 'left', 900);
  label(ctx, `RINGS ${game.ringIndex}/9 · STARS ${game.starsGot}/7 · COMBO x${game.combo}`, 36, 126, CYAN, 15, 'left', 800);
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.arc(240 + (i % 5) * 20, 92 + Math.floor(i / 5) * 22, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < game.ringIndex ? '#2ee66b' : i === game.ringIndex ? AMBER : 'rgba(255,255,255,.25)';
    ctx.fill();
  }
  label(ctx, `NEXT ${target.label} · ${targetDist} m`, 36, 152, AMBER, 17, 'left', 900);
  if (game.lastSplit !== null && game.lastSplit !== undefined) {
    label(ctx, `SPLIT ${formatSplit(game.lastSplit)}`, 330, 152, CYAN, 15, 'right', 900);
  }
}

function drawMinimap(ctx, W, game) {
  const w = 150, h = 222, x = W - w - 18, y = 16;
  panel(ctx, x, y, w, h);
  label(ctx, 'VALLEY MAP', x + w / 2, y + 24, CYAN, 13, 'center', 800);
  const mx = (wx) => x + w / 2 + wx * 0.055;
  const mz = (wz) => y + 36 + (1100 - wz) * 0.027;
  ctx.strokeStyle = '#2f86b8'; ctx.lineWidth = 5; ctx.beginPath();
  for (let z = 1100; z >= -5450; z -= 300) {
    const rx = Math.sin((z / 200) * 0.5) * 360;
    z === 1100 ? ctx.moveTo(mx(rx), mz(z)) : ctx.lineTo(mx(rx), mz(z));
  }
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(mx(RUNWAY.x) - 5, mz(RUNWAY.zNear), 10, mz(RUNWAY.zFar) - mz(RUNWAY.zNear));
  RINGS.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(mx(r.x), mz(r.z), i === game.ringIndex ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = i < game.ringIndex ? '#2ee66b' : i === game.ringIndex ? AMBER : 'rgba(255,255,255,.55)';
    ctx.fill();
  });
  const p = game.plane;
  ctx.save(); ctx.translate(mx(p.x), mz(p.z)); ctx.rotate(p.heading);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
}

function drawPrimaryInstruments(ctx, H, feet, knots, headingDeg, p) {
  const y = H - 176;
  panel(ctx, 18, y, 300, 128);
  const rows = [
    ['ALT', `${feet.toLocaleString()} ft`, p.y < 90 ? '#ff6b5e' : '#fff'],
    ['SPD', `${knots} kt`, p.speed < 62 ? AMBER : '#fff'],
    ['HDG', `${String(headingDeg).padStart(3, '0')}°`, '#fff'],
  ];
  rows.forEach(([name, value, colour], i) => {
    label(ctx, name, 38, y + 38 + i * 40, CYAN, 17, 'left', 900);
    label(ctx, value, 292, y + 40 + i * 40, colour, 31, 'right', 900);
  });
  const vs = Math.round(p.vy * 60);
  label(ctx, `V/S ${vs >= 0 ? '+' : ''}${vs}`, 88, y + 38, 'rgba(226,232,240,.9)', 14, 'left', 800);
}

function drawBars(ctx, W, H, p) {
  const x = W - 318, y = H - 176;
  panel(ctx, x, y, 300, 128);
  const bars = [
    ['THROTTLE', p.throttle, '#2ee66b'],
    ['FUEL', p.fuel / 100, p.fuel < 22 ? '#ff6b5e' : AMBER],
  ];
  label(ctx, 'HEARTS', x + 20, y + 108, CYAN, 15, 'left', 900);
  for (let i = 0; i < 5; i++) {
    const alive = p.hull > i * 20;
    label(ctx, '♥', x + 128 + i * 30, y + 112, alive ? '#ff4d6d' : 'rgba(255,255,255,.22)', 27, 'center', 900);
  }
  bars.forEach(([name, frac, colour], i) => {
    const by = y + 26 + i * 38;
    label(ctx, name, x + 20, by + 6, CYAN, 15, 'left', 900);
    ctx.beginPath(); ctx.roundRect(x + 118, by - 9, 128, 17, 8);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 118, by - 9, Math.max(10, 128 * Math.max(0, Math.min(1, frac))), 17, 8);
    ctx.fillStyle = colour; ctx.fill();
    label(ctx, `${Math.round(frac * 100)}%`, x + 284, by + 6, '#fff', 16, 'right', 800);
  });
}

function drawHorizon(ctx, W, H, p) {
  const cx = W / 2, cy = H - 82, r = 40;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-p.bank); ctx.translate(0, p.pitch * 40);
  ctx.fillStyle = '#3a8fd9'; ctx.fillRect(-r, -r - 30, r * 2, r + 30);
  ctx.fillStyle = '#7a5a36'; ctx.fillRect(-r, 0, r * 2, r + 30);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 27, cy); ctx.lineTo(cx - 9, cy); ctx.lineTo(cx, cy + 6); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx + 27, cy);
  ctx.stroke();
}
