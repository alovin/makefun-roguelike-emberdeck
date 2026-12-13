// Synthesized sound: short WebAudio oscillator envelopes, no audio files.
// Everything is created lazily on first user gesture; M toggles mute.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  card: () => tone(620, 0.12, 'triangle', 0.08, 980),
  hit: () => { tone(180, 0.16, 'square', 0.1, 70); tone(90, 0.2, 'sine', 0.16, 45); },
  bigHit: () => { tone(140, 0.3, 'sawtooth', 0.12, 50); tone(70, 0.35, 'sine', 0.2, 38); },
  block: () => tone(880, 0.14, 'triangle', 0.09, 660),
  burn: () => { tone(300, 0.25, 'sawtooth', 0.05, 900); tone(1200, 0.18, 'sine', 0.04, 500, 0.05); },
  hurt: () => tone(220, 0.22, 'square', 0.1, 110),
  heal: () => { tone(523, 0.2, 'sine', 0.09); tone(784, 0.28, 'sine', 0.09, null, 0.12); },
  gold: () => { tone(1320, 0.1, 'triangle', 0.08); tone(1760, 0.16, 'triangle', 0.08, null, 0.07); },
  die: () => tone(420, 0.45, 'sawtooth', 0.09, 60),
  turn: () => tone(440, 0.1, 'triangle', 0.06, 560),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.18)),
  click: () => tone(700, 0.06, 'triangle', 0.05),
};
