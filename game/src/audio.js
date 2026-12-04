// Starlight Surveyor — synthesised sound.
// One job: every sound the game makes, built from WebAudio oscillators.
// No audio files, no network. In a headless run (no window, no
// AudioContext) every call is a safe no-op.

let ctx = null;
let muted = false;
let thrustNodes = null;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur + 0.02);
}

export function setMuted(m) {
  muted = !!m;
  if (muted) setThrust(false);
}

export function isMuted() {
  return muted;
}

// A soft filtered-noise rumble while the engine burns.
export function setThrust(on) {
  const ac = audio();
  if (!ac) return;
  if (on && !muted && !thrustNodes) {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ac.createGain();
    gain.gain.value = 0.045;
    osc.connect(filter).connect(gain).connect(ac.destination);
    osc.start();
    thrustNodes = { osc, gain };
  } else if ((!on || muted) && thrustNodes) {
    try { thrustNodes.osc.stop(); } catch { /* already stopped */ }
    thrustNodes = null;
  }
}

export function playClick() {
  tone(660, 0.06, 'square', 0.05);
}

export function playScanTick(progress) {
  tone(440 + progress * 520, 0.05, 'sine', 0.045);
}

export function playSurvey() {
  tone(523, 0.16, 'sine', 0.12);
  setTimeout(() => tone(784, 0.22, 'sine', 0.12), 110);
  setTimeout(() => tone(1046, 0.3, 'sine', 0.1), 240);
}

export function playCrystal() {
  tone(1180, 0.09, 'triangle', 0.09, 1760);
}

export function playComplete() {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => tone(f, 0.35, 'sine', 0.11), i * 140);
  });
}

export function playAlarm() {
  tone(220, 0.25, 'square', 0.06, 160);
}
