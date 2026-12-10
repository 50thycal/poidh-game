// Kenny PERFORMS the bounty: 12 unique pose/outfit/prop animations, all procedural.
// Units here are Kenny-sprite pixels, origin = bottom-centre of his feet. drawPerform() is called with the world transform
// already translated to his feet; it scales by hs (screen-px per sprite-px).
import { KENNY, KW, KH } from './sprites.js';
import { SP } from './props.js';

const TAU = Math.PI * 2, F = 'system-ui,-apple-system,sans-serif';
const body = (ctx, fr, ox = 0, oy = 0) => ctx.drawImage(fr, -22 + ox, -45 + oy, KW, KH);
const img = (ctx, im, x, y, w, h = w) => ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
const dot = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); };
const txt = (ctx, s, x, y, size, col) => { ctx.font = `900 ${size}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(10,10,20,.85)'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); };
const tick = (t, r) => ((t * r) | 0) % 2;
const ease = (u) => u * u * (3 - 2 * u);

const PF = {
  // 3 balls cascading over raised hands
  juggle(ctx, t) {
    body(ctx, KENNY.cheer[tick(t, 6)]);
    const cols = ['#ff5b5b', '#ffd23f', '#3fe0d5'];
    for (let i = 0; i < 3; i++) { const a = t * 4.6 + i * TAU / 3; dot(ctx, Math.cos(a) * 13, -30 - 24 * Math.max(0, Math.sin(a)) - 2 * i, 3.4, cols[i]); }
  },
  // full-body cartwheel, travelling side to side
  cartwheel(ctx, t) {
    const x = Math.sin(t * 1.7) * 16, dir = Math.cos(t * 1.7) >= 0 ? 1 : -1;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, 0, 14, 4, 0, 0, 7); ctx.fill();
    ctx.translate(x, -20); ctx.rotate(((t * 5.2) % TAU) * dir); ctx.translate(0, 20); body(ctx, KENNY.bareUp[0]);
  },
  // holds a rubber duck and squeaks it; duck sits on his head too
  duck(ctx, t) {
    const c = (t * 1.1) % 1, sq = c < 0.18 ? Math.sin(c / 0.18 * Math.PI) : 0;
    body(ctx, KENNY.bare[tick(t, 3)]);
    img(ctx, SP.duck, 0, -44 + Math.sin(t * 5) * 0.8, 15);
    ctx.save(); ctx.translate(13, -14); ctx.scale(1 + sq * 0.35, 1 - sq * 0.35); img(ctx, SP.duck, 0, 0, 14); ctx.restore();
    if (sq > 0) { txt(ctx, 'SQUEAK!', 14, -30 - c * 20, 6.5, '#ffe45a'); }
  },
  // swaps the santa hat for a red cap and tips it
  cap(ctx, t) {
    const c = (t * 0.7) % 1, tip = c > 0.55 && c < 0.85 ? Math.sin((c - 0.55) / 0.3 * Math.PI) : 0;
    body(ctx, KENNY[tip > 0 ? 'bareSelfie' : 'bare'][tick(t, 3)]);
    ctx.save(); ctx.translate(0, -37 - tip * 4); ctx.rotate(-tip * 0.35); img(ctx, SP.cap, 0, 0, 26); ctx.restore();
    if (tip > 0.5) { txt(ctx, '✦', 18, -50, 8, '#fff7a8'); txt(ctx, '✦', -17, -46, 6, '#fff7a8'); }
  },
  // walks a dog in a santa hat around himself on a leash
  dog(ctx, t) {
    const a = t * 1.9, dx = Math.cos(a) * 34, dy = Math.sin(a) * 8, face = -Math.sin(a) >= 0 ? 1 : -1;
    const drawDog = () => { ctx.save(); ctx.translate(dx, -9 + dy); ctx.scale(face, 1); ctx.translate(0, Math.abs(Math.sin(t * 12)) * -1.5); img(ctx, SP.dog, 0, -2, 28);
      ctx.fillStyle = '#d8352f'; ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(5, -9); ctx.lineTo(8, -17); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-7, -10, 13, 2.5); ctx.beginPath(); ctx.arc(8, -17, 2, 0, 7); ctx.fill(); ctx.restore(); };
    if (dy < 0) drawDog();
    body(ctx, KENNY.hat[tick(t, 4)]);
    ctx.strokeStyle = '#ff5b5b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(11, -14); ctx.lineTo(dx, -12 + dy); ctx.stroke();
    if (dy >= 0) drawDog();
  },
  // sunset selfie: sunset behind him, phone flash
  sunset(ctx, t) {
    const x0 = -27, y0 = -66, w = 54, h = 34; ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 5); ctx.clip();
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#3b2a6b'); g.addColorStop(0.55, '#ff6f4a'); g.addColorStop(1, '#ffd36b'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(0, y0 + h - 5 - (0.5 + 0.5 * Math.sin(t * 0.9)) * 14, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#27204f'; ctx.fillRect(x0, y0 + h - 7, w, 7); ctx.restore();
    ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 5); ctx.stroke();
    ctx.save(); ctx.rotate(Math.sin(t * 1.6) * 0.06); body(ctx, KENNY.selfie[tick(t, 2)]);
    ctx.fillStyle = '#14110f'; ctx.fillRect(10, -33, 8, 12); ctx.fillStyle = '#7fd2ff'; ctx.fillRect(11, -32, 6, 9); ctx.restore();
    const f = (t * 0.8) % 1; if (f < 0.1) { ctx.fillStyle = `rgba(255,255,255,${1 - f * 9})`; ctx.beginPath(); ctx.arc(14, -36, 9, 0, 7); ctx.fill(); txt(ctx, '✦', 22, -42, 9, '#fff'); }
  },
  // kickflip: board spins under a hopping Kenny
  skate(ctx, t) {
    const c = (t * 0.95) % 1, hop = c < 0.6 ? Math.sin(c / 0.6 * Math.PI) : 0, spin = c < 0.6 ? ease(c / 0.6) * TAU : 0;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 2, 15 - hop * 4, 4, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(0, -2 - hop * 12); ctx.scale(1, Math.cos(spin)); ctx.fillStyle = '#2b2f3a'; ctx.beginPath(); ctx.roundRect(-17, -2, 34, 4, 2); ctx.fill(); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(-12, -1, 24, 2);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-12, 2, 4, 3); ctx.fillRect(8, 2, 4, 3); ctx.restore();
    ctx.save(); ctx.translate(0, -hop * 16 - 4); ctx.scale(1 + hop * 0.04, 1 - hop * 0.04); body(ctx, KENNY.bareUp[hop > 0.3 ? 0 : 1], 0, 0); ctx.restore();
    ctx.fillStyle = '#e8394a'; ctx.beginPath(); ctx.moveTo(-9, -38 - hop * 16); ctx.lineTo(9, -38 - hop * 16); ctx.lineTo(0, -52 - hop * 16); ctx.fill(); // party-ish helmet cone
  },
  // dance: arms pump, hips sway, disco hat, music notes
  dance(ctx, t) {
    const beat = (t * 4) % 1, bounce = Math.abs(Math.sin(t * 8)) * 3;
    ctx.save(); ctx.translate(0, -bounce); ctx.rotate(Math.sin(t * 4) * 0.13); body(ctx, KENNY[tick(t, 4) ? 'bareUp' : 'bare'][tick(t, 8)]);
    ctx.fillStyle = '#b06bff'; ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(8, -38); ctx.lineTo(0, -54); ctx.fill(); dot(ctx, 0, -54, 2.2, '#ffe45a'); ctx.restore();
    for (let i = 0; i < 3; i++) { const p = (t * 0.7 + i / 3) % 1; ctx.globalAlpha = 1 - p; txt(ctx, i % 2 ? '♪' : '♫', (i - 1) * 17 + Math.sin(p * 6 + i) * 4, -40 - p * 26, 11, ['#ff7ab8', '#7fd2ff', '#ffe45a'][i]); }
    ctx.globalAlpha = 1; void beat;
  },
  // sips from a big mug, leaning back; steam
  mug(ctx, t) {
    const c = (t * 0.55) % 1, sip = c > 0.5 ? Math.sin((c - 0.5) / 0.5 * Math.PI) : 0;
    ctx.save(); ctx.rotate(-sip * 0.1); body(ctx, KENNY[sip > 0.2 ? 'selfie' : 'hat'][tick(t, 3)]);
    ctx.save(); ctx.translate(12 - sip * 5, -13 - sip * 14); ctx.rotate(-sip * 0.5); img(ctx, SP.mug, 0, 0, 16); ctx.restore(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i / 3) % 1; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(8 + i * 4 + Math.sin(p * 9 + i) * 1.5 - sip * 5, -24 - sip * 14 - p * 12); ctx.lineTo(8 + i * 4 + Math.sin(p * 9 + i + 1) * 1.5 - sip * 5, -28 - sip * 14 - p * 12); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  },
  // holds a handmade sign overhead
  sign(ctx, t) {
    body(ctx, KENNY.cheer[tick(t, 2)]);
    ctx.save(); ctx.translate(0, -50); ctx.rotate(Math.sin(t * 3) * 0.09); ctx.fillStyle = '#7a5230'; ctx.fillRect(-1.2, 0, 2.4, 14);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(-17, -17, 34, 19, 2.5); ctx.fill(); ctx.stroke(); txt(ctx, 'HI!', 0, -7, 11, '#14110f'); ctx.restore();
  },
  // push-ups with a counter
  pushups(ctx, t) {
    const ph = Math.sin(t * 5), n = 1 + Math.floor(t * 5 / TAU) % 99;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(2, 1, 34, 4, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(-26, -5); ctx.rotate(1.28 + 0.1 * ph); ctx.scale(1, 1); body(ctx, KENNY.bare[tick(t, 2)], 0, 3); ctx.restore();
    txt(ctx, '×' + n, 0, -46, 10, '#7dffb0');
    if (ph > 0.6) { ctx.fillStyle = '#9fe3ff'; ctx.beginPath(); ctx.arc(22, -26 - (ph - 0.6) * 20, 1.6, 0, 7); ctx.fill(); }
  },
  // hero cape flaps behind him, hovering
  cape(ctx, t) {
    const hov = Math.sin(t * 3.5) * 2 + 4; ctx.imageSmoothingEnabled = false;
    for (let cx = 0; cx < 16; cx++) ctx.drawImage(SP.cape, cx, 0, 1, 16, -24 + cx * 3, -48 - hov + Math.sin(t * 7 + cx * 0.55) * (1 + cx * 0.12), 3.2, 40);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 1, 12 - hov, 3, 0, 0, 7); ctx.fill();
    body(ctx, KENNY.cheer[tick(t, 4)], 0, -hov);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { const p = (t * 2 + i / 3) % 1; ctx.beginPath(); ctx.moveTo(-26 - p * 10, -16 - i * 10); ctx.lineTo(-34 - p * 10, -16 - i * 10); ctx.stroke(); }
  },
};

export const PERF_KINDS = Object.keys(PF);
export function drawPerform(ctx, kind, t, hs) {
  const f = PF[kind]; if (!f) return false;
  ctx.save(); ctx.scale(hs, hs); ctx.imageSmoothingEnabled = false; f(ctx, t); ctx.restore(); return true;
}
