// Tiny WebAudio synth. Entirely optional: every call is a no-op until unlocked or when muted.
import { getMute, setMute } from './store.js';
let ac = null;
export let muted = getMute();

export function unlock() {
  try {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
    if (ac && ac.state === 'suspended') ac.resume();
  } catch (e) { ac = null; }
}
export function toggleMute() { muted = !muted; setMute(muted); return muted; }

function tone(f, d, type = 'square', vol = 0.1, slide = 0, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
}
let noiseBuf = null;
function noise(d, vol = 0.12, delay = 0) {
  if (!ac || muted) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
    const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + d + 0.02);
}

export const sfx = {
  flash() { noise(0.05, 0.1); tone(1400, 0.06, 'square', 0.04, -900); },
  ball() { tone(260, 0.1, 'sine', 0.12, 200); },
  bonk() { tone(190, 0.08, 'square', 0.09, -90); },
  kill() { tone(420, 0.1, 'triangle', 0.12, 260); },
  hurt() { tone(150, 0.3, 'sawtooth', 0.16, -90); noise(0.15, 0.1); },
  claim() { noise(0.08, 0.14); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, 0, i * 0.07)); },
  pickup() { [660, 880].forEach((f, i) => tone(f, 0.12, 'square', 0.07, 0, i * 0.06)); },
  coin() { tone(988, 0.07, 'square', 0.07); tone(1319, 0.12, 'square', 0.07, 0, 0.06); },
  tick() { tone(880, 0.05, 'square', 0.05); },
  event(k) { if (k === 'stampede') { tone(120, 0.35, 'sawtooth', 0.15, 60); noise(0.2, 0.1); } else if (k === 'pump') [523, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.08, 0, i * 0.06)); else [880, 1175, 880, 1175].forEach((f, i) => tone(f, 0.08, 'triangle', 0.09, 0, i * 0.07)); },
  rug() { tone(110, 0.3, 'sawtooth', 0.15, -60); noise(0.2, 0.1); },
  start() { [392, 523].forEach((f, i) => tone(f, 0.12, 'square', 0.07, 0, i * 0.08)); },
  end() { [523, 440, 349, 262].forEach((f, i) => tone(f, 0.2, 'triangle', 0.12, 0, i * 0.12)); },
};
