// Keyboard and mouse input, polled by the flight model each frame. The
// mouse steers by its offset from screen centre while held down, which
// turns out to be the natural way to fight a crosswind gust: lean into it.

export function createInput(canvas) {
  const keys = new Set();
  const input = { keys, mouseSteer: 0, mousePitch: 0, mouseHeld: false, pressed: new Set() };

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) input.pressed.add(k);
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => { input.mouseHeld = true; steer(e); });
  addEventListener('pointerup', () => { input.mouseHeld = false; input.mouseSteer = 0; input.mousePitch = 0; });
  canvas.addEventListener('pointermove', (e) => { if (input.mouseHeld) steer(e); });

  function steer(e) {
    input.mouseSteer = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.4));
    input.mousePitch = Math.max(-1, Math.min(1, (0.5 - e.clientY / innerHeight) * 2.4));
  }
  return input;
}

export function axis(input, negative, positive) {
  let v = 0;
  for (const k of negative) if (input.keys.has(k)) v -= 1;
  for (const k of positive) if (input.keys.has(k)) v += 1;
  return Math.max(-1, Math.min(1, v));
}

export function consumePress(input, key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key);
  return true;
}
