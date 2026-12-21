// Dawn weather you can read from the cockpit. Three layers, all driven by
// the same gust clock the flight model obeys, so what you see is exactly
// what is about to shove you:
//
//   1. Warning ribbons — during the countdown, thin amber streamers start
//      leaning the way the front will push, growing longer as it nears.
//   2. Gust streaks and leaves — while the front is on you, white streaks
//      and tumbling leaf flecks tear sideways at a speed tied to the force.
//   3. Cloud shadows — soft dark pools drifting over the valley floor,
//      hurrying when the wind is up and dawdling in the calm.
//
// Everything is a pure function of time and gust state: no particle pool to
// keep in sync, and a frozen screenshot scene shows the same weather the
// live game would at that second.

const LEAF_COLOURS = ['#d97706', '#b45309', '#65a30d', '#ca8a04', '#a16207'];

function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function drawWeather(ctx, W, H, game, time) {
  drawCloudShadows(ctx, W, H, game, time);
  if (game.gust.phase === 'warning') drawWarningRibbons(ctx, W, H, game, time);
  if (game.gust.phase === 'gusting') {
    drawGustStreaks(ctx, W, H, game, time);
    drawLeaves(ctx, W, H, game, time);
  }
  if (game.gust.phase === 'calm') drawDustMotes(ctx, W, H, time);
}

// Dark pools sliding over the fields. Their drift speed follows the wind:
// calm air lets them crawl, a gust front sends them racing, which gives the
// pilot a ground-level read on the same push the gauge is reporting.
function drawCloudShadows(ctx, W, H, game, time) {
  const wind = game.gust.force;
  const drift = 14 + Math.abs(wind) * 3.2;
  const dir = wind === 0 ? 1 : Math.sign(wind);
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const seed = i * 91.7 + 13;
    const span = W + 520;
    const travelled = (time * drift * (0.7 + hash01(seed) * 0.6) + seed * 47) % span;
    const x = dir > 0 ? travelled - 260 : W + 260 - travelled;
    const y = H * (0.52 + hash01(seed + 1) * 0.4);
    const rx = 130 + hash01(seed + 2) * 190;
    const ry = rx * (0.16 + hash01(seed + 3) * 0.1);
    const shade = ctx.createRadialGradient(x, y, 4, x, y, rx);
    shade.addColorStop(0, 'rgba(18,38,30,.30)');
    shade.addColorStop(0.65, 'rgba(18,38,30,.16)');
    shade.addColorStop(1, 'rgba(18,38,30,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.beginPath();
    ctx.arc(x, y, rx, 0, Math.PI * 2);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// The countdown made visible: amber streamers that lean further and stretch
// longer as the front closes in, all pointing the way you are about to be
// shoved, so your hands start leaning before your brain finishes reading.
function drawWarningRibbons(ctx, W, H, game, time) {
  const dir = game.gust.dir;
  const closeness = 1 - Math.min(1, game.gust.nextIn / 1.6); // 0 far, 1 imminent
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const seed = i * 57.3 + 5;
    const baseY = H * (0.14 + hash01(seed) * 0.62);
    const speed = 90 + closeness * 190;
    const span = W + 300;
    const travelled = (time * speed + seed * 83) % span;
    const x = dir > 0 ? travelled - 150 : W + 150 - travelled;
    const len = (26 + hash01(seed + 1) * 30) * (0.55 + closeness * 1.15);
    const wave = Math.sin(time * 5 + seed) * (3 + closeness * 5);
    ctx.strokeStyle = `rgba(255,176,32,${0.18 + closeness * 0.42})`;
    ctx.lineWidth = 2 + closeness * 2;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + dir * len * 0.5, baseY + wave, x + dir * len, baseY + wave * 0.4);
    ctx.stroke();
    // Arrowhead nub at the leading end once the front is close.
    if (closeness > 0.45) {
      ctx.fillStyle = `rgba(255,176,32,${0.3 + closeness * 0.4})`;
      ctx.beginPath();
      const tipX = x + dir * len;
      ctx.moveTo(tipX + dir * 9, baseY + wave * 0.4);
      ctx.lineTo(tipX, baseY + wave * 0.4 - 5);
      ctx.lineTo(tipX, baseY + wave * 0.4 + 5);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// The front itself: fast white streaks in three depth layers, the nearest
// long and bright, the far ones short and faint, so the push has parallax.
function drawGustStreaks(ctx, W, H, game, time) {
  const force = game.gust.force;
  const dir = Math.sign(force);
  const strength = Math.min(1, Math.abs(force) / 34);
  ctx.save();
  ctx.lineCap = 'round';
  const layers = [
    { count: 12, speed: 340, len: 52, alpha: 0.32, width: 2 },
    { count: 10, speed: 520, len: 84, alpha: 0.45, width: 3 },
    { count: 7, speed: 760, len: 128, alpha: 0.6, width: 4 },
  ];
  layers.forEach((layer, li) => {
    for (let i = 0; i < layer.count; i++) {
      const seed = li * 211.9 + i * 73.7 + 29;
      const y = H * (0.07 + hash01(seed) * 0.8);
      const span = W + 420;
      const travelled = (time * layer.speed * (0.55 + strength * 0.7) + seed * 61) % span;
      const x = dir > 0 ? travelled - 210 : W + 210 - travelled;
      const len = layer.len * (0.5 + strength * 0.9) * (0.75 + hash01(seed + 1) * 0.5);
      const dip = Math.sin(seed + time * 4) * 5;
      ctx.strokeStyle = `rgba(255,255,255,${layer.alpha * (0.35 + strength * 0.65)})`;
      ctx.lineWidth = layer.width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * len, y + dip);
      ctx.stroke();
    }
  });
  ctx.restore();
}

// Leaf flecks ripped off the orchards: small rotating diamonds in autumn
// colours, tumbling faster the harder the front is shoving.
function drawLeaves(ctx, W, H, game, time) {
  const force = game.gust.force;
  const dir = Math.sign(force);
  const strength = Math.min(1, Math.abs(force) / 34);
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const seed = i * 131.3 + 7;
    const span = W + 240;
    const speed = 300 + hash01(seed) * 320;
    const travelled = (time * speed * (0.5 + strength * 0.8) + seed * 97) % span;
    const x = dir > 0 ? travelled - 120 : W + 120 - travelled;
    const bob = Math.sin(time * (3 + hash01(seed + 1) * 3) + seed) * 26;
    const y = H * (0.3 + hash01(seed + 2) * 0.55) + bob;
    const size = 4 + hash01(seed + 3) * 6;
    const spin = time * (4 + strength * 7) * (hash01(seed + 4) > 0.5 ? 1 : -1) + seed;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.scale(1, 0.45 + Math.abs(Math.sin(spin * 1.7)) * 0.55);
    ctx.fillStyle = LEAF_COLOURS[i % LEAF_COLOURS.length];
    ctx.globalAlpha = 0.55 + strength * 0.4;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(0, -size * 0.8, size, 0);
    ctx.quadraticCurveTo(0, size * 0.8, -size, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Calm air is not empty air: dust motes and seed fluff hang in the dawn
// light, drifting almost nowhere, so the stillness reads as a held breath
// between fronts rather than a missing effect.
function drawDustMotes(ctx, W, H, time) {
  ctx.save();
  for (let i = 0; i < 30; i++) {
    const seed = i * 97.1 + 3;
    const x = ((hash01(seed) * W + Math.sin(time * 0.35 + seed) * 22) % W + W) % W;
    const y = H * (0.12 + hash01(seed + 1) * 0.7) + Math.cos(time * 0.28 + seed * 2) * 14;
    const r = 1.4 + hash01(seed + 2) * 2.4;
    const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.6 + seed * 5));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,236,190,${twinkle})`;
    ctx.fill();
  }
  ctx.restore();
}
