// Tiny WebAudio synth: no audio files, everything is oscillators and noise.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  move: () => { tone(220, 0.09, 'triangle', 0.07, 60); tone(180, 0.09, 'triangle', 0.06, 40, 0.09); },
  shoot: () => tone(900, 0.16, 'sawtooth', 0.05, -650),
  sword: () => { tone(1400, 0.1, 'square', 0.04, -900); tone(320, 0.14, 'triangle', 0.1, -140, 0.05); },
  fire: () => { tone(160, 0.4, 'sawtooth', 0.09, 240); tone(90, 0.45, 'triangle', 0.12, -30, 0.05); },
  hit: () => tone(140, 0.18, 'square', 0.1, -70),
  miss: () => tone(500, 0.14, 'sine', 0.06, 300),
  heal: () => { tone(523, 0.16, 'sine', 0.09); tone(784, 0.22, 'sine', 0.09, 0, 0.12); },
  die: () => tone(300, 0.5, 'triangle', 0.11, -230),
  turn: () => { tone(392, 0.14, 'triangle', 0.09); tone(587, 0.18, 'triangle', 0.09, 0, 0.13); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, 0, i * 0.16)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, 0, i * 0.2)),
};
