// Chase-view renderer at first light: peach horizon under a blue dome, sun
// low off the port bow, layered ridges, the patchwork valley projected from
// the plane's own heading, and — when a gust front is shoving — white wind
// streaks tearing sideways across the frame so you can see the push coming.

import { RINGS, RUNWAY, TOWERS, BALLOONS, THUNDERCLOUDS, tileKind, TILE_COLOURS } from './world.js';
import { targetOf, fastestSplit, formatSplit } from './flight.js';
import { drawAircraft } from './aircraft.js';
import { drawHud } from './hud.js';
import { drawWeather } from './weather.js';

export function makeProjector(W, H, plane) {
  const focal = H * 1.18;
  const horizon = H * 0.40 + plane.pitch * H * 0.34;
  const sinH = Math.sin(plane.heading), cosH = Math.cos(plane.heading);
  return function project(x, y, z) {
    const dx = x - plane.x, dz = z - plane.z;
    const fwd = dx * sinH - dz * cosH;
    const right = dx * cosH + dz * sinH;
    if (fwd < 24) return null;
    return {
      x: W / 2 + (right / fwd) * focal - plane.bank * 60,
      y: horizon + ((plane.y - y) / fwd) * focal,
      scale: focal / fwd, fwd,
    };
  };
}

export function drawScene(ctx, W, H, game, time, helpOpen = false) {
  const p = game.plane;
  ctx.save();
  if (game.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * game.shake, (Math.random() - 0.5) * 10 * game.shake);
  drawSky(ctx, W, H, p, time);
  const project = makeProjector(W, H, p);
  drawTerrain(ctx, W, H, p, project);
  drawRunway(ctx, project, time);
  drawTowers(ctx, project, time);
  drawStars(ctx, game, project, time);
  drawBalloons(ctx, project, time);
  drawThunderclouds(ctx, project, time);
  drawRings(ctx, game, project, time);
  drawPlaneShadow(ctx, W, H, p, project);
  drawAircraft(ctx, W / 2, H * 0.64, Math.min(W, H) / 620, p.bank, p.pitch, time, p.throttle, game.gust.force);
  drawWeather(ctx, W, H, game, time);
  drawTargetMarker(ctx, W, H, game, project);
  ctx.restore();
  drawHud(ctx, W, H, game);
  if (game.phase === 'title') drawTitle(ctx, W, H);
  if (game.phase === 'landed' || game.phase === 'crashed') drawEndCard(ctx, W, H, game);
  if (helpOpen) drawHelpCard(ctx, W, H);
}

// The H card: every control and every scoring rule on one panel, so a new
// pilot never has to guess why a gust just paid them a bonus.
function drawHelpCard(ctx, W, H) {
  const w = 620, h = 430, x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.fillStyle = 'rgba(6,16,30,.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20);
  ctx.fillStyle = 'rgba(8,20,36,.94)'; ctx.fill();
  ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 34px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('EMBER POST — PILOT NOTES', W / 2, y + 52);
  const rows = [
    ['Bank', '← → or A / D, or hold the mouse and steer'],
    ['Pitch', '↑ ↓ or W / S — climb trades speed, dive buys it back'],
    ['Throttle', 'R / F or Shift / Ctrl · hold SPACE to boost'],
    ['Gusts', 'A front shoves you sideways every 13 seconds'],
    ['Warning', 'Amber ribbons lean the way the shove will go'],
    ['Forecast', 'The strip under the wind gauge shows 3 fronts'],
    ['Gust bonus', 'Thread a ring mid-gust for +175 and glory'],
    ['Combo', 'Clean rings in a row multiply the ring score'],
    ['Cargo stars', '+150 points and +9 fuel each'],
    ['Hearts', 'Five knocks end the run — storms collect'],
    ['Landing', 'Aligned, slow and soft on the lit strip'],
    ['Keys', 'P pause · M mute · H this card · ENTER fly'],
  ];
  ctx.font = '700 19px system-ui, sans-serif';
  rows.forEach(([name, text], i) => {
    const ry = y + 96 + i * 27;
    ctx.textAlign = 'right'; ctx.fillStyle = '#7dd3fc';
    ctx.fillText(name, x + 168, ry);
    ctx.textAlign = 'left'; ctx.fillStyle = '#e2e8f0';
    ctx.fillText(text, x + 186, ry);
  });
}

function drawSky(ctx, W, H, plane, time) {
  const horizon = H * 0.40 + plane.pitch * H * 0.34;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  sky.addColorStop(0, '#274b8f'); sky.addColorStop(0.45, '#6fa8dc');
  sky.addColorStop(0.8, '#f2c48d'); sky.addColorStop(1, '#ffd9a8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const sunX = W * 0.80 - plane.heading * 90, sunY = horizon - H * 0.22;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 230);
  glow.addColorStop(0, 'rgba(255,240,190,.98)'); glow.addColorStop(0.25, 'rgba(255,190,100,.5)');
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 240, sunY - 240, 480, 480);
  ctx.beginPath(); ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6d8'; ctx.fill();
  drawRidge(ctx, W, horizon, plane.heading, 48, '#6b7fae', 0.0);
  drawRidge(ctx, W, horizon, plane.heading, 80, '#46597e', 2.1);
  drawClouds(ctx, W, horizon, plane, time);
}

function drawRidge(ctx, W, horizon, heading, height, colour, phase) {
  ctx.beginPath(); ctx.moveTo(0, horizon + 4);
  for (let x = 0; x <= W; x += 24) {
    const a = x / W * 5.2 + heading * 2.4 + phase;
    const y = horizon - Math.abs(Math.sin(a)) * height - Math.sin(a * 2.7) * height * 0.32;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, horizon + 4); ctx.closePath();
  ctx.fillStyle = colour; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
}

function drawClouds(ctx, W, horizon, plane, time) {
  for (let i = 0; i < 11; i++) {
    const seed = i * 197.3;
    const x = ((seed * 13 + time * (5 + i % 3) - plane.x * 0.05 - plane.heading * 160) % (W + 340) + W + 340) % (W + 340) - 170;
    const y = horizon - 84 - ((seed * 7) % Math.max(60, horizon - 150));
    const s = 0.55 + (i % 4) * 0.24;
    ctx.fillStyle = 'rgba(255,214,190,.8)';
    ctx.beginPath(); ctx.ellipse(x, y + 10 * s, 62 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,238,.95)';
    for (const [dx, dy, r] of [[-42, 4, 26], [-14, -8, 34], [18, -12, 38], [46, 2, 27], [4, 4, 32]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawThunderclouds(ctx, project, time) {
  const sorted = [...THUNDERCLOUDS].map((c) => ({ c, pt: project(c.x, c.y, c.z) })).filter((o) => o.pt)
    .sort((a, b) => b.pt.fwd - a.pt.fwd);
  for (const { c, pt } of sorted) {
    const r = Math.max(14, c.r * pt.scale);
    ctx.save(); ctx.translate(pt.x, pt.y);
    for (const [dx, dy, rr, shade] of [[-0.55, 0.08, 0.52, '#4a4358'], [0, -0.16, 0.68, '#5b5170'], [0.55, 0.06, 0.5, '#413a52'], [-0.2, 0.18, 0.55, '#3a3349'], [0.28, 0.2, 0.52, '#2f2a3f']]) {
      ctx.beginPath(); ctx.arc(dx * r, dy * r, rr * r, 0, Math.PI * 2);
      ctx.fillStyle = shade; ctx.fill();
    }
    if (Math.sin(time * 2.7 + c.z * 0.01) > 0.55) {
      ctx.beginPath();
      ctx.moveTo(r * 0.05, r * 0.42); ctx.lineTo(-r * 0.14, r * 0.86); ctx.lineTo(r * 0.02, r * 0.86);
      ctx.lineTo(-r * 0.2, r * 1.3); ctx.lineTo(r * 0.22, r * 0.78); ctx.lineTo(r * 0.06, r * 0.78);
      ctx.closePath();
      ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 22; ctx.fill(); ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
}

function drawTerrain(ctx, W, H, plane, project) {
  const TILE = 200;
  const ctxTile = Math.floor(plane.x / TILE), ctz = Math.floor(plane.z / TILE);
  const tiles = [];
  for (let tz = ctz - 17; tz <= ctz + 4; tz++) {
    for (let tx = ctxTile - 15; tx <= ctxTile + 15; tx++) {
      const corners = [
        project(tx * TILE, 0, tz * TILE), project((tx + 1) * TILE, 0, tz * TILE),
        project((tx + 1) * TILE, 0, (tz + 1) * TILE), project(tx * TILE, 0, (tz + 1) * TILE),
      ];
      if (corners.some((c) => !c)) continue;
      const fwd = corners.reduce((s, c) => s + c.fwd, 0) / 4;
      if (fwd > 3600) continue;
      tiles.push({ corners, fwd, kind: tileKind(tx, tz) });
    }
  }
  tiles.sort((a, b) => b.fwd - a.fwd);
  ctx.fillStyle = '#74a857'; ctx.fillRect(0, H * 0.40 + plane.pitch * H * 0.34, W, H);
  for (const t of tiles) {
    ctx.beginPath();
    t.corners.forEach((c, i) => i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y));
    ctx.closePath();
    ctx.fillStyle = TILE_COLOURS[t.kind];
    ctx.globalAlpha = Math.max(0.35, 1 - t.fwd / 4200);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (t.fwd < 1500) { ctx.strokeStyle = 'rgba(30,60,35,.18)'; ctx.lineWidth = 1; ctx.stroke(); }
  }
}

function quad(ctx, pts, fill) {
  if (pts.some((p) => !p)) return;
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

function drawRunway(ctx, project, time) {
  const { x, zNear, zFar, halfWidth } = RUNWAY;
  quad(ctx, [project(x - halfWidth, 1, zNear), project(x + halfWidth, 1, zNear),
             project(x + halfWidth, 1, zFar), project(x - halfWidth, 1, zFar)], '#333a42');
  for (let i = 0; i < 9; i++) {
    const z0 = zNear - 60 - i * 82;
    quad(ctx, [project(x - 4, 2, z0), project(x + 4, 2, z0), project(x + 4, 2, z0 - 42), project(x - 4, 2, z0 - 42)], '#f8fafc');
  }
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    quad(ctx, [project(x + i * 15 - 4, 2, zNear - 18), project(x + i * 15 + 4, 2, zNear - 18),
               project(x + i * 15 + 4, 2, zNear - 78), project(x + i * 15 - 4, 2, zNear - 78)], '#f8fafc');
  }
  for (let z = zNear; z >= zFar; z -= 100) {
    for (const side of [-1, 1]) {
      const pt = project(x + side * (halfWidth + 10), 6, z);
      if (!pt) continue;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(2, 5 * pt.scale), 0, Math.PI * 2);
      ctx.fillStyle = '#ffb020'; ctx.shadowColor = '#ffb020';
      ctx.shadowBlur = 10 + Math.sin(time * 3 + z) * 4; ctx.fill(); ctx.shadowBlur = 0;
    }
  }
}

function drawTowers(ctx, project, time) {
  const sorted = [...TOWERS].map((t) => ({ t, base: project(t.x, 0, t.z) })).filter((o) => o.base)
    .sort((a, b) => b.base.fwd - a.base.fwd);
  for (const { t } of sorted) {
    const w = 15;
    const bl = project(t.x - w, 0, t.z), br = project(t.x + w, 0, t.z);
    const tl = project(t.x - w * 0.45, t.h, t.z), tr = project(t.x + w * 0.45, t.h, t.z);
    quad(ctx, [bl, br, tr, tl], '#6b4a3a');
    if (tl && tr) {
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = Math.max(1, 3 * tl.scale);
      for (let i = 1; i <= 3; i++) {
        const y = t.h * i / 4;
        const a = project(t.x - w * (1 - i * 0.14), y, t.z), b = project(t.x + w * (1 - i * 0.14), y, t.z);
        if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      const tip = project(t.x, t.h + 42, t.z);
      if (tip) {
        ctx.strokeStyle = '#5b3428'; ctx.lineWidth = Math.max(1, 4 * tip.scale);
        ctx.beginPath(); ctx.moveTo((tl.x + tr.x) / 2, tl.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(tip.x, tip.y, Math.max(2.5, 7 * tip.scale), 0, Math.PI * 2);
        ctx.fillStyle = Math.sin(time * 4 + t.z) > 0 ? '#ff3b30' : '#7f1d1d';
        ctx.shadowColor = '#ff3b30'; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
      }
    }
  }
}

function drawStars(ctx, game, project, time) {
  for (const s of game.stars) {
    if (s.taken) continue;
    const pt = project(s.x, s.y + Math.sin(time * 2 + s.z) * 8, s.z);
    if (!pt) continue;
    const r = Math.max(5, 30 * pt.scale);
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(time * 1.4);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
      i === 0 ? ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = '#ffd94d'; ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 16;
    ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#b45309'; ctx.stroke(); ctx.restore();
  }
}

function drawBalloons(ctx, project, time) {
  const sorted = [...BALLOONS].map((b) => ({ b, pt: project(b.x, b.y, b.z) })).filter((o) => o.pt)
    .sort((a, b2) => b2.pt.fwd - a.pt.fwd);
  for (const { b, pt } of sorted) {
    const r = Math.max(6, 58 * pt.scale);
    const bob = Math.sin(time * 0.8 + b.z) * r * 0.08;
    ctx.save(); ctx.translate(pt.x, pt.y + bob);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2); ctx.clip();
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = `hsl(${b.hue + i * 24} 78% ${i % 2 ? 60 : 47}%)`;
      ctx.fillRect(i * r * 0.27 - r * 0.14, -r, r * 0.28, r * 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.38, r * 0.2, r * 0.42, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.save(); ctx.translate(pt.x, pt.y + bob);
    ctx.strokeStyle = 'rgba(60,40,20,.8)'; ctx.lineWidth = Math.max(1, r * 0.05);
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.82); ctx.lineTo(-r * 0.22, r * 1.28);
    ctx.moveTo(r * 0.4, r * 0.82); ctx.lineTo(r * 0.22, r * 1.28); ctx.stroke();
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r * 0.26, r * 1.28, r * 0.52, r * 0.36);
    ctx.restore();
  }
}

function drawRings(ctx, game, project, time) {
  const order = RINGS.map((r, i) => ({ r, i, pt: project(r.x, r.y, r.z) }))
    .filter((o) => o.pt && o.i >= game.ringIndex - 1 && o.i <= game.ringIndex + 2)
    .sort((a, b) => b.pt.fwd - a.pt.fwd);
  for (const { r, i, pt } of order) {
    const done = i < game.ringIndex, active = i === game.ringIndex;
    const radius = Math.max(8, r.r * pt.scale);
    const pulse = active ? 1 + Math.sin(time * 4) * 0.035 : 1;
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.scale(pulse, pulse * 0.94);
    if (!active) ctx.globalAlpha = done ? 0.4 : 0.62;
    const brass = ctx.createLinearGradient(-radius, -radius, radius, radius);
    brass.addColorStop(0, '#8a5a12'); brass.addColorStop(0.35, '#e8b64c');
    brass.addColorStop(0.55, '#fff0b3'); brass.addColorStop(0.75, '#c99327'); brass.addColorStop(1, '#7c4f0e');
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = done ? '#2ee66b' : brass;
    ctx.lineWidth = Math.max(4, radius * 0.11);
    ctx.shadowColor = active ? '#ffb020' : 'rgba(201,147,39,.7)'; ctx.shadowBlur = active ? 30 : 10;
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,248,220,.9)'; ctx.lineWidth = Math.max(1.5, radius * 0.03); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = active ? '#ffb020' : 'rgba(255,255,255,.7)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * radius * 1.06, -radius * 0.16); ctx.lineTo(side * radius * 1.24, 0);
      ctx.lineTo(side * radius * 1.06, radius * 0.16); ctx.closePath(); ctx.fill();
    }
    if (radius > 34) {
      ctx.font = `900 ${Math.min(44, radius * 0.42)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.fillText(done ? '✓' : String(i + 1), 0, radius * 0.16);
    }
    ctx.restore();
  }
}

function drawPlaneShadow(ctx, W, H, plane, project) {
  const pt = project(plane.x, 0, plane.z - 120);
  if (!pt) return;
  const s = Math.max(0.15, 1 - plane.y / 1100);
  ctx.save(); ctx.translate(W / 2, Math.min(H - 60, pt.y)); ctx.scale(s, s * 0.32);
  ctx.beginPath(); ctx.ellipse(0, 0, 150, 46, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,30,20,.30)'; ctx.fill(); ctx.restore();
}

function drawTargetMarker(ctx, W, H, game, project) {
  const target = targetOf(game);
  const pt = project(target.x, target.y, target.z);
  const dist = Math.round(Math.hypot(target.x - game.plane.x, target.z - game.plane.z));
  let x = pt ? pt.x : W / 2, y = pt ? pt.y : H * 0.3;
  const clampedX = Math.max(70, Math.min(W - 70, x));
  const clampedY = Math.max(120, Math.min(H - 210, y));
  const off = clampedX !== x || clampedY !== y || !pt;
  if (!off && game.ringIndex < RINGS.length) return;
  x = clampedX; y = clampedY;
  ctx.save(); ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3;
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb020';
  ctx.fillText(`${target.label} ${dist}m${off ? ' ›' : ''}`, x, y - 24);
}

function drawTitle(ctx, W, H) {
  ctx.textAlign = 'center';
  ctx.font = '900 62px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(70,35,60,.85)';
  ctx.strokeText('Ember Post', W / 2, 168);
  ctx.fillStyle = '#fdf6e3';
  ctx.fillText('Ember Post', W / 2, 168);
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,40,60,.8)';
  const sub = 'Thread 9 brass rings · lean into the dawn crosswind · land on the strip';
  ctx.strokeText(sub, W / 2, 198);
  ctx.fillStyle = '#ffd94d'; ctx.fillText(sub, W / 2, 198);
  const bw = 196, bh = 56, bx = W / 2 + 118, by = H - 168;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 28);
  ctx.fillStyle = '#0f766e'; ctx.fill();
  ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('▶ PLAY', bx + bw / 2, by + 39);
  ctx.font = '700 16px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.fillText('or press ENTER', bx + bw / 2, by + bh + 24);
}

function drawEndCard(ctx, W, H, game) {
  const landed = game.phase === 'landed';
  ctx.fillStyle = landed ? 'rgba(6,40,24,.45)' : 'rgba(50,10,8,.5)';
  ctx.fillRect(0, 0, W, H);
  const w = 580, h = 300, x = W / 2 - w / 2, y = H / 2 - h / 2 - 40;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20);
  ctx.fillStyle = 'rgba(8,20,36,.88)'; ctx.fill();
  ctx.strokeStyle = landed ? '#2ee66b' : '#ff6b5e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 46px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(landed ? 'DELIVERED' : 'SORTIE LOST', W / 2, y + 66);
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#e2e8f0';
  ctx.fillText(game.message, W / 2, y + 104);
  ctx.font = '900 34px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText(`SCORE ${game.score.toLocaleString()}`, W / 2, y + 158);
  ctx.font = '700 20px system-ui, sans-serif'; ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`Rings ${game.ringIndex}/9 · Stars ${game.starsGot}/7 · Gust bonuses ${game.gustBonuses} · Best combo x${game.bestCombo} · ${Math.round(game.time)}s`, W / 2, y + 196);
  ctx.font = '700 18px system-ui, sans-serif'; ctx.fillStyle = '#fde68a';
  const splits = game.ringTimes.length
    ? `Fastest leg ${formatSplit(fastestSplit(game))} · legs ${game.ringTimes.map((t) => formatSplit(t)).join('  ')}`
    : 'No rings threaded — the valley keeps its secrets';
  ctx.fillText(splits, W / 2, y + 228);
  ctx.font = '800 23px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('Press ENTER to fly again', W / 2, y + 262);
}
