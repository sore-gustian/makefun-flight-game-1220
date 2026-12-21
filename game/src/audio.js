// Oscillator-only sound: engine hum, ring chimes, a gust whoosh that sweeps
// down as the crosswind hits. No audio files ship with the game, and
// everything stays silent until the first key or click, as browsers demand.

export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 430;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    setEngine(throttle, flying) {
      if (!ctx || !engine) return;
      engine.frequency.value = 54 + throttle * 98;
      engineGain.gain.value = muted || !flying ? 0 : 0.015 + throttle * 0.03;
    },
    ring(combo) { tone(620 + combo * 55, 0.22); tone(930 + combo * 55, 0.3, 'sine', 0.1, 0.07); },
    gustBonus() { tone(880, 0.18, 'triangle', 0.12); tone(1320, 0.28, 'triangle', 0.12, 0.09); },
    star() { tone(1320, 0.16, 'triangle', 0.1); },
    gust() { tone(520, 0.7, 'sine', 0.07, 0, 190); },
    thud() { tone(88, 0.35, 'square', 0.16); },
    warn() { tone(440, 0.14, 'square', 0.06); },
    fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, i * 0.13)); },
  };
}
