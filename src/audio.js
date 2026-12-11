// Tiny WebAudio synth + procedural chiptune loop. No audio files. Entirely optional: every call is a no-op until unlocked or when muted.
import { getMute, setMute } from './store.js';
let ac = null, musicGain = null, silent = null;
export let muted = getMute();

// iOS: audio only starts from a user gesture, and by default the silent switch mutes WebAudio. We (1) resume on the first touch,
// (2) ask Safari for a "playback" audio session and (3) loop an inaudible <audio> clip, which moves the page to the media channel.
function silentClip() {
  const n = 800, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
export function unlock() {
  try {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext; if (C) { ac = new C(); musicGain = ac.createGain(); musicGain.gain.value = muted ? 0 : 0.55; musicGain.connect(ac.destination); }
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ }
    }
    if (ac && ac.state !== 'running') ac.resume();
    if (!silent) { silent = new Audio(silentClip()); silent.loop = true; silent.volume = 0.01; silent.setAttribute('playsinline', ''); }
    if (silent.paused) { const p = silent.play(); if (p && p.catch) p.catch(() => {}); }
  } catch (e) { /* audio is optional */ }
}
// the very first touch / click / key anywhere unlocks audio (the joystick counts); keep trying until the context is really running
for (const ev of ['pointerdown', 'touchstart', 'touchend', 'mousedown', 'keydown']) addEventListener(ev, () => { if (!ac || ac.state !== 'running') unlock(); }, { capture: true, passive: true });
addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume(); });
export function toggleMute() { muted = !muted; setMute(muted); if (musicGain) musicGain.gain.value = muted ? 0 : 0.55; return muted; }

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
function nbuf() {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  return noiseBuf;
}
function noise(d, vol = 0.12, delay = 0) {
  if (!ac || muted) return;
  const t = ac.currentTime + delay;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = nbuf(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + d + 0.02);
}
const seq = (fs, d, type, vol, gap, slide = 0) => fs.forEach((f, i) => tone(f, d, type, vol, slide, i * gap));

export const sfx = {
  // combat
  flash() { noise(0.05, 0.1); tone(1400, 0.06, 'square', 0.04, -900); },
  ball() { tone(260, 0.1, 'sine', 0.12, 200); },
  bonk() { tone(190, 0.08, 'square', 0.09, -90); },
  kill() { tone(420, 0.1, 'triangle', 0.12, 260); },
  rug() { tone(110, 0.3, 'sawtooth', 0.15, -60); noise(0.2, 0.1); },
  hurt() { tone(150, 0.3, 'sawtooth', 0.16, -90); noise(0.15, 0.1); },
  shieldHit() { tone(1200, 0.1, 'triangle', 0.1, -500); tone(700, 0.18, 'sine', 0.1, -300, 0.04); noise(0.06, 0.06); },
  dead() { tone(220, 0.5, 'sawtooth', 0.15, -170); noise(0.3, 0.1); },
  // bounty zones
  zoneIn() { seq([523, 784], 0.09, 'square', 0.07, 0.06); },
  prog(p) { tone(440 * Math.pow(1.5, p * 1.2), 0.06, 'square', 0.045); }, // claim ring ticks, rising as it fills
  claim() { noise(0.08, 0.14); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.14, 0, i * 0.07)); tone(1568, 0.3, 'square', 0.05, 0, 0.3); },
  slip() { seq([392, 330, 262], 0.14, 'triangle', 0.1, 0.1); noise(0.2, 0.06, 0.12); }, // bounty slipped away
  // pickups
  coin() { tone(988, 0.07, 'square', 0.07); tone(1319, 0.12, 'square', 0.07, 0, 0.06); },
  turbo() { tone(300, 0.22, 'sawtooth', 0.08, 700); tone(600, 0.2, 'square', 0.05, 800, 0.1); },
  magnet() { tone(900, 0.07, 'triangle', 0.09); tone(700, 0.07, 'triangle', 0.09, 0, 0.07); tone(900, 0.14, 'triangle', 0.1, 0, 0.14); },
  timeUp() { seq([784, 1047, 1319], 0.1, 'triangle', 0.11, 0.07); },
  shieldUp() { tone(440, 0.25, 'sine', 0.12, 440); tone(880, 0.2, 'triangle', 0.07, 0, 0.1); },
  pickup() { [660, 880].forEach((f, i) => tone(f, 0.12, 'square', 0.07, 0, i * 0.06)); },
  // upgrade cards
  cardIn() { seq([523, 659, 784, 1047], 0.08, 'square', 0.07, 0.05); },
  cardPick() { seq([784, 1047, 1568], 0.1, 'triangle', 0.12, 0.06); noise(0.05, 0.06); },
  // combo: pitch climbs with each level
  combo(l) { const b = 440 * Math.pow(1.122, l * 1.6); tone(b, 0.09, 'square', 0.07); tone(b * 1.5, 0.12, 'square', 0.06, 0, 0.07); if (l >= 5) { tone(b * 2, 0.25, 'triangle', 0.1, 0, 0.14); noise(0.12, 0.08); } },
  // clock
  tick(s) { const r = 10 - Math.min(10, s || 10); tone(740 + r * 60, 0.05, 'square', 0.05 + r * 0.004); },
  hurry() { for (let i = 0; i < 3; i++) { tone(988, 0.09, 'square', 0.07, 0, i * 0.2); tone(740, 0.09, 'square', 0.07, 0, i * 0.2 + 0.1); } },
  // random events
  event(k) { if (k === 'stampede') { tone(120, 0.35, 'sawtooth', 0.15, 60); noise(0.2, 0.1); } else if (k === 'happy') [784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.1, 'triangle', 0.09, 0, i * 0.06)); else if (k === 'pump') [523, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', 0.08, 0, i * 0.06)); else [880, 1175, 880, 1175].forEach((f, i) => tone(f, 0.08, 'triangle', 0.09, 0, i * 0.07)); },
  // UI + game flow
  tap() { tone(660, 0.04, 'square', 0.05); },
  start() { [392, 523].forEach((f, i) => tone(f, 0.12, 'square', 0.07, 0, i * 0.08)); },
  endRug() { [392, 330, 262, 196, 147].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.1, -20, i * 0.13)); noise(0.4, 0.08, 0.3); }, // got rugged: sad descent
  endTime() { [659, 587, 523, 392].forEach((f, i) => tone(f, 0.24, 'triangle', 0.12, 0, i * 0.15)); tone(262, 0.5, 'sine', 0.1, 0, 0.62); }, // clock ran out
};

// ---------------- music: procedural chiptune loop (Am-F-C-G), intensifies with combo and low time ----------------
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const ROOT = [45, 41, 48, 43], CH = [[69, 72, 76], [65, 69, 72], [72, 76, 79], [67, 71, 74]], MEL = [[81, 0, 79, 0, 76, 0, 79, 0], [77, 0, 76, 0, 72, 0, 76, 0], [79, 0, 84, 0, 79, 0, 76, 0], [74, 0, 79, 0, 83, 0, 79, 0]];
const M = { on: false, step: 0, next: 0, lvl: 0, timer: null, duck: 1 };
function mTone(t, f, d, type, vol, slide = 0) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol * M.duck, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + d + 0.02);
}
function mNoise(t, d, vol) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = nbuf(); g.gain.setValueAtTime(vol * M.duck, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(musicGain); s.start(t); s.stop(t + d + 0.02); }
function playStep(t, st) {
  const bar = (st >> 4) & 3, s = st & 15, l = M.lvl;
  if (s % 2 === 0) mTone(t, mf(ROOT[bar] + (s % 4 === 2 ? 12 : 0)), 0.13, 'triangle', 0.15); // bouncing bass
  if (s === 0 || s === 8) mTone(t, 130, 0.12, 'sine', 0.22, -90); // kick
  if (l >= 1 && (s === 4 || s === 12)) mNoise(t, 0.09, 0.07); // snare
  if (s % 2 === 1 || l >= 2) mNoise(t, 0.025, 0.03); // hats
  if (l >= 1 && s % 2 === 0) mTone(t, mf(CH[bar][(s >> 1) % 3]), 0.1, 'square', 0.035); // arpeggio
  if (l >= 2 && s % 2 === 0) { const n = MEL[bar][s >> 1]; if (n) mTone(t, mf(n), 0.18, 'square', 0.045); } // lead line joins on high intensity
  if (l === 0 && s === 0) mTone(t, mf(CH[bar][0] + 12), 0.5, 'sine', 0.05); // calm pad
}
function pump() {
  if (!M.on || !ac) return;
  const spb = 60 / (M.lvl >= 2 ? 150 : M.lvl === 1 ? 138 : 126) / 4;
  if (M.next < ac.currentTime - 0.4) M.next = ac.currentTime + 0.05; // resumed after the tab slept: do not replay the backlog
  while (M.next < ac.currentTime + 0.14) { if (!muted && ac.state === 'running') playStep(M.next, M.step); M.step = (M.step + 1) & 63; M.next += spb; }
}
export const music = {
  start() { if (M.on || !ac) return; M.on = true; M.step = 0; M.next = ac.currentTime + 0.08; M.timer = setInterval(pump, 25); },
  stop() { M.on = false; clearInterval(M.timer); M.timer = null; },
  // 0 calm, 1 groove (combo 3+), 2 hype (combo 5+ or the clock is low); duck lowers the volume while upgrade cards are up
  level(l, duck = 1) { M.lvl = l; M.duck = duck; },
};
// per-frame hook from the main loop
export function audioFrame(state, combo, timeLeft, picking) {
  if (state === 'play') { if (!M.on) music.start(); music.level(combo >= 5 || timeLeft < 15 ? 2 : combo >= 3 ? 1 : 0, picking ? 0.4 : 1); }
  else if (M.on) music.stop();
}
