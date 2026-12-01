// A pocket synthesiser: every sound is a few oscillators and shaped noise,
// made on the spot — no audio files, nothing borrowed. The context wakes on
// the first real key or click, as browsers require.

let ctx = null;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
}

function tone(freqFrom, freqTo, seconds, type, gain = 0.12, when = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noise(seconds, gain = 0.1, freq = 900, when = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  swing() {
    noise(0.12, 0.05, 2400);
  },
  chop() {
    noise(0.07, 0.16, 500);
    tone(140, 70, 0.08, 'square', 0.06);
  },
  pickup() {
    tone(520, 880, 0.1, 'sine', 0.09);
  },
  build() {
    noise(0.06, 0.14, 700);
    tone(220, 160, 0.07, 'triangle', 0.1, 0.02);
  },
  bite() {
    tone(180, 60, 0.18, 'sawtooth', 0.12);
    noise(0.1, 0.1, 800);
  },
  growl() {
    tone(82, 58, 0.5, 'sawtooth', 0.07);
    tone(87, 61, 0.5, 'sawtooth', 0.06, 0.06);
  },
  eat() {
    noise(0.06, 0.1, 600);
    noise(0.06, 0.09, 500, 0.1);
  },
  dawn() {
    tone(660, 660, 0.09, 'sine', 0.06);
    tone(880, 880, 0.09, 'sine', 0.06, 0.12);
    tone(990, 990, 0.14, 'sine', 0.06, 0.24);
  },
};
