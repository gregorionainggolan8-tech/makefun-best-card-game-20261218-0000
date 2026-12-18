// Tiny synthesized sound effects with WebAudio — no audio files, nothing
// loaded. The context is created on the first user gesture, as browsers
// require, and every call is safe before that.

let context = null;

export function initAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    context = null;
  }
}

function tone(freq, start, duration, type = 'sine', gain = 0.12) {
  if (!context) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  const t0 = context.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(context.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playSound(name) {
  if (!context) return;
  if (name === 'select') tone(660, 0, 0.08, 'triangle', 0.055);
  else if (name === 'play') { tone(392, 0, 0.12, 'triangle', 0.1); tone(587, 0.07, 0.14, 'triangle', 0.1); }
  else if (name === 'strike') { tone(880, 0, 0.1, 'square', 0.05); tone(1175, 0.06, 0.16, 'triangle', 0.1); }
  else if (name === 'clash') { tone(196, 0, 0.22, 'sawtooth', 0.09); tone(147, 0.05, 0.26, 'sawtooth', 0.07); }
  else if (name === 'combo') { tone(523, 0, 0.1, 'triangle', 0.1); tone(659, 0.08, 0.1, 'triangle', 0.1); tone(784, 0.16, 0.18, 'triangle', 0.12); }
  else if (name === 'hurt') tone(233, 0, 0.2, 'sine', 0.12);
  else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.12));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.32, 'sine', 0.11));
  else if (name === 'turn') tone(494, 0, 0.09, 'triangle', 0.07);
}
