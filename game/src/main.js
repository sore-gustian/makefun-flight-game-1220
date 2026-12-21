// Ember Post — boot, game loop and phase changes. Scene, instruments,
// flight model, input and audio each live in their own module; this file
// only wires them together and keeps time.

import { createGame, startSortie, updateFlight } from './flight.js';
import { createInput, consumePress } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const game = createGame();
const input = createInput(canvas);
const audio = createAudio();

const shotName = new URLSearchParams(location.search).get('shot');
const frozen = shotName ? applyShot(game, shotName) : false;

let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let paused = false;
let helpOpen = false;
let last = performance.now();
let statusT = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (consumePress(input, 'm')) audio.toggleMute();
  if (consumePress(input, 'p') && game.phase === 'flying') paused = !paused;
  if (consumePress(input, 'h')) helpOpen = !helpOpen;
  if ((consumePress(input, 'enter') || consumePress(input, ' ')) && game.phase !== 'flying') {
    audio.unlock(); startSortie(game); paused = false;
  }
  input.pressed.clear();

  if (!frozen && !paused && game.phase === 'flying') {
    updateFlight(game, input, dt, audio);
  } else if (!frozen && game.phase === 'title') {
    game.plane.z -= dt * 26;
    game.plane.bank = Math.sin(now / 2400) * 0.22;
    if (game.plane.z < 340) game.plane.z = 1020;
  }
  audio.setEngine(game.plane.throttle, game.phase === 'flying' && !paused);
  drawScene(ctx, W, H, game, frozen ? 2.4 : now / 1000, helpOpen);
  if (paused) {
    ctx.font = '900 42px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.fillText('PAUSED — P to resume', W / 2, H * 0.42);
  }

  statusT -= dt;
  if (statusT <= 0) {
    statusT = 1;
    const p = game.plane;
    status.textContent = `${game.phase}. Score ${game.score}. Ring ${Math.min(9, game.ringIndex + 1)} of 9. ` +
      `Altitude ${Math.round(p.y * 3.28)} feet, speed ${Math.round(p.speed * 0.92)} knots, ` +
      `fuel ${Math.round(p.fuel)} percent, hull ${Math.round(p.hull)} percent. ` +
      `Wind ${game.gust.phase}. ${game.message}`;
  }
}
requestAnimationFrame(frame);

canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (game.phase !== 'flying' && !frozen) { startSortie(game); paused = false; }
});
addEventListener('keydown', () => audio.unlock(), { once: true });
