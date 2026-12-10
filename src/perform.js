// Kenny PERFORMS the bounty: 24 unique pose/outfit/prop animations, all procedural.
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
  // ---- round 2: themes from real poidh bounties ----
  // run a mile (Strava-style): in-place sprint, speed lines, distance counter
  run(ctx, t) {
    const f = Math.floor(t * 9) % 4, bob = Math.abs(Math.sin(t * 9)) * 2;
    ctx.save(); ctx.translate(0, -bob); ctx.rotate(0.14); body(ctx, KENNY.walk[f]); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.3; for (let i = 0; i < 4; i++) { const p = (t * 3 + i / 4) % 1; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(-18 - p * 14, -8 - i * 9); ctx.lineTo(-30 - p * 14, -8 - i * 9); ctx.stroke(); } ctx.globalAlpha = 1;
    txt(ctx, (((t * 0.22) % 1) * 1).toFixed(2) + ' mi', 0, -56, 8, '#7dffb0'); const s = (t * 2) % 1; ctx.fillStyle = '#9fe3ff'; ctx.beginPath(); ctx.arc(14, -40 + s * 8, 1.4, 0, 7); ctx.fill();
  },
  // keepy-uppy: soccer ball bounces off foot and head, with a counter
  keepy(ctx, t) {
    const c = (t * 1.5) % 1, h = Math.sin(c * Math.PI), n = 1 + Math.floor(t * 1.5) % 99;
    ctx.save(); ctx.translate(0, -Math.max(0, h - 0.8) * 8); body(ctx, KENNY.hat[tick(t, 5)]); ctx.restore();
    const by = -5 - h * 40, bx = 12 - h * 8; dot(ctx, bx, by, 4.2, '#fff'); ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(bx, by, 1.6, 0, 7); ctx.fill(); ctx.fillRect(bx - 4, by - 1, 1.6, 2);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(12, 1, 4, 1.4, 0, 0, 7); ctx.fill(); txt(ctx, '×' + n, 22, -48, 9, '#ffe45a');
  },
  // costume contest: wears a giant sprinkled donut like a tube, twirls
  donut(ctx, t) {
    const sw = Math.sin(t * 3) * 0.1; ctx.save(); ctx.rotate(sw); body(ctx, KENNY.cheer[tick(t, 3)]);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 9.5; ctx.beginPath(); ctx.ellipse(0, -12, 16, 6, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d9a05b'; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.ellipse(0, -12, 16, 6, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ff7eb6'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(0, -13, 16, 6, 0, 0, 7); ctx.stroke(); ctx.lineCap = 'butt';
    const cols = ['#ffe45a', '#7fd2ff', '#fff', '#8cffa8']; for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 0.4; ctx.fillStyle = cols[i % 4]; ctx.fillRect(Math.cos(a) * 16 - 1, -13 + Math.sin(a) * 6 - 0.5, 2.4, 1.2); } ctx.restore();
    const p = (t * 0.9) % 1; ctx.globalAlpha = 1 - p; txt(ctx, '✦', 24, -34 - p * 14, 8, '#fff7a8'); ctx.globalAlpha = 1;
  },
  // pizza day: slice goes up, bite, stringy cheese, slice shrinks
  pizza(ctx, t) {
    const c = (t * 0.45) % 1, bite = (c * 3) % 1, stage = Math.floor(c * 3), lift = Math.sin(Math.min(1, bite / 0.5) * Math.PI);
    body(ctx, KENNY.bareUp[tick(t, 3)]);
    ctx.save(); ctx.translate(9, -20 - lift * 12); ctx.rotate(-0.5 - lift * 0.4); const s = 1 - stage * 0.22;
    ctx.fillStyle = '#ffd04a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8 * s, -16 * s); ctx.lineTo(8 * s, -16 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8803a'; ctx.fillRect(-8 * s, -18 * s, 16 * s, 3 * s); dot(ctx, -2 * s, -11 * s, 2 * s, '#d8352f'); dot(ctx, 3 * s, -7 * s, 1.8 * s, '#d8352f'); ctx.restore();
    if (bite > 0.45 && bite < 0.8) { ctx.strokeStyle = '#ffd04a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(8, -30); ctx.quadraticCurveTo(10, -22, 7, -16); ctx.stroke(); txt(ctx, 'NOM', 22, -44, 8, '#ffe45a'); }
  },
  // santa hat on a toy dino (twice a real poidh bounty): hat hops over and lands on its head
  dino(ctx, t) {
    const c = (t * 0.6) % 1, k = c < 0.5 ? c / 0.5 : 1, hx = 10 + k * 16, hy = -24 - Math.sin(k * Math.PI) * 18 - k * 4, wag = Math.sin(t * 8) * 2;
    ctx.save(); ctx.rotate(0.05); body(ctx, KENNY.bare[tick(t, 3)], -10, 0); ctx.restore();
    ctx.fillStyle = '#5cc455'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(26, -9, 9, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -9); ctx.quadraticCurveTo(42 + wag, -8, 44 + wag, -4); ctx.lineTo(33, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(20, -20, 6, 5.5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillRect(20, -2, 4, 3); ctx.fillRect(28, -2, 4, 3); dot(ctx, 18, -21, 1, '#14110f');
    ctx.fillStyle = '#3a8f3a'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(22 + i * 4, -15); ctx.lineTo(24 + i * 4, -19); ctx.lineTo(26 + i * 4, -15); ctx.fill(); }
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.4 + k * 0.4); ctx.fillStyle = '#d8352f'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(3, -11); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-7, -1, 14, 3); dot(ctx, 3, -11, 2, '#fff'); ctx.restore();
    if (c > 0.5 && c < 0.7) txt(ctx, 'HO HO', 24, -40, 7, '#ff7a7a');
  },
  // pets a cat that couldn't care less (the "picture that made you smile" bounty); hearts
  cat(ctx, t) {
    const st = Math.sin(t * 4), arch = Math.max(0, st) * 0.12;
    ctx.save(); ctx.rotate(0.07); body(ctx, KENNY.bare[tick(t, 3)], -8, 0); ctx.restore();
    ctx.save(); ctx.translate(18, -8); ctx.scale(1 + arch, 1 - arch); img(ctx, SP.cat, 0, 0, 20);
    const bl = (t % 3) > 2.8; ctx.fillStyle = '#f2e04a'; if (!bl) { ctx.fillRect(-4.5, -4, 2, 2); ctx.fillRect(1.5, -4, 2, 2); } ctx.restore();
    ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(4, -17); ctx.lineTo(12 + st * 3, -16 + st * 1.2); ctx.stroke(); ctx.lineCap = 'butt';
    for (let i = 0; i < 2; i++) { const p = (t * 0.8 + i / 2) % 1; ctx.globalAlpha = 1 - p; txt(ctx, '♥', 14 + i * 9 + Math.sin(p * 7) * 3, -28 - p * 20, 9, '#ff6f9c'); } ctx.globalAlpha = 1;
  },
  // DJ set: headphones, two spinning decks, scratching hand, equalizer
  dj(ctx, t) {
    ctx.save(); ctx.translate(0, -Math.abs(Math.sin(t * 5)) * 1.5); body(ctx, KENNY.hat[tick(t, 5)]);
    ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -33, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.fillStyle = '#7b5bd6'; ctx.fillRect(-14, -34, 4, 7); ctx.fillRect(10, -34, 4, 7); ctx.restore();
    ctx.fillStyle = '#2b2f3a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-22, -13, 44, 14, 2); ctx.fill(); ctx.stroke();
    for (const dx of [-10, 10]) { dot(ctx, dx, -6, 5.2, '#14110f'); ctx.strokeStyle = '#ff7ab8'; ctx.lineWidth = 1; const a = t * 6 * (dx < 0 ? 1 : -1); ctx.beginPath(); ctx.moveTo(dx, -6); ctx.lineTo(dx + Math.cos(a) * 5, -6 + Math.sin(a) * 5); ctx.stroke(); }
    for (let i = 0; i < 5; i++) { const h = 3 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 9; ctx.fillStyle = ['#ff7ab8', '#7fd2ff', '#ffe45a', '#8cffa8', '#b06bff'][i]; ctx.fillRect(-12 + i * 6, -56 - h, 4, h); }
  },
  // draw by hand: easel, a llama doodle appears stroke by stroke
  draw(ctx, t) {
    const c = (t * 0.35) % 1, rev = Math.min(1, c / 0.8);
    ctx.save(); ctx.rotate(-0.04); body(ctx, KENNY.hat[tick(t, 3)], -12, 0); ctx.restore();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(24, -2); ctx.lineTo(18, 1); ctx.moveTo(24, -2); ctx.lineTo(30, 1); ctx.moveTo(24, -26); ctx.lineTo(24, -2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.fillRect(9, -48, 30, 26); ctx.strokeRect(9, -48, 30, 26);
    ctx.save(); ctx.beginPath(); ctx.rect(9, -22 - rev * 26, 30, rev * 26); ctx.clip(); ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.ellipse(22, -30, 7, 5, 0, 0, 7); ctx.moveTo(27, -33); ctx.lineTo(29, -43); ctx.lineTo(32, -43); ctx.moveTo(18, -26); ctx.lineTo(18, -23); ctx.moveTo(26, -26); ctx.lineTo(26, -23); ctx.moveTo(30, -43); ctx.lineTo(29, -46); ctx.stroke(); ctx.restore(); ctx.lineCap = 'butt';
    const py = -22 - rev * 26; ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-2, -16); ctx.lineTo(22 + Math.sin(t * 9) * 4, py + 4); ctx.stroke(); ctx.lineCap = 'butt';
  },
  // poster up in your city: poster unrolls onto a wall, taped corners
  poster(ctx, t) {
    const c = (t * 0.45) % 1, u = Math.min(1, c / 0.5);
    ctx.fillStyle = '#9c5b45'; ctx.fillRect(-26, -62, 52, 56); ctx.fillStyle = '#7c4332'; for (let r = 0; r < 5; r++) ctx.fillRect(-26, -62 + r * 12, 52, 1);
    ctx.save(); ctx.translate(0, -58); ctx.fillStyle = '#fff6c9'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.fillRect(-12, 0, 24, 34 * u); ctx.strokeRect(-12, 0, 24, 34 * u);
    if (u > 0.9) { txt(ctx, 'POIDH', 0, 8, 7, '#d8352f'); ctx.fillStyle = '#7fd2ff'; ctx.fillRect(-8, 14, 16, 10); ctx.fillStyle = '#14110f'; ctx.fillRect(-8, 27, 16, 1.6); ctx.fillRect(-8, 30, 11, 1.6); ctx.fillStyle = '#e7d28a'; ctx.fillRect(-14, -2, 6, 3); ctx.fillRect(8, -2, 6, 3); } ctx.restore();
    ctx.save(); ctx.translate(14, 0); body(ctx, KENNY.cheer[tick(t, 4)], 0, 0); ctx.restore();
  },
  // handwritten note with today's date: writes, then holds it up
  note(ctx, t) {
    const c = (t * 0.4) % 1, hold = c > 0.55;
    if (!hold) { body(ctx, KENNY.hat[tick(t, 6)]); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.fillRect(4, -26, 14, 18); ctx.strokeRect(4, -26, 14, 18); ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(6, -22 + i * 4); ctx.lineTo(6 + Math.min(10, c / 0.5 * 10 - i * 3), -22 + i * 4); } ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14 + Math.sin(t * 10) * 2, -19); ctx.lineTo(20, -25); ctx.stroke(); }
    else { body(ctx, KENNY.cheer[tick(t, 3)]); ctx.save(); ctx.translate(0, -58 - Math.sin(t * 3) * 1); ctx.rotate(Math.sin(t * 2) * 0.05); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.4; ctx.fillRect(-18, -16, 36, 20); ctx.strokeRect(-18, -16, 36, 20); txt(ctx, 'DEC 12', 0, -6, 9, '#14110f'); ctx.restore(); }
  },
  // video call with a friend: phone out, friend's face waves on screen
  call(ctx, t) {
    ctx.save(); ctx.rotate(Math.sin(t * 1.6) * 0.04); body(ctx, KENNY.selfie[tick(t, 3)]);
    ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.roundRect(8, -42, 15, 24, 2.5); ctx.fill(); ctx.fillStyle = '#2f9e6a'; ctx.fillRect(9.5, -40, 12, 19);
    dot(ctx, 15.5, -32, 3.6, '#ffd9a0'); ctx.fillStyle = '#14110f'; ctx.fillRect(14, -33, 1, 1.4); ctx.fillRect(16.5, -33, 1, 1.4); ctx.restore();
    const w = Math.sin(t * 9) * 3; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(18, -27); ctx.lineTo(20 + w, -23); ctx.stroke();
    for (let i = 0; i < 2; i++) { const p = (t * 1.2 + i / 2) % 1; ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#8cffa8'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(15.5, -30, 12 + p * 9, -0.9, 0.9); ctx.stroke(); } ctx.globalAlpha = 1;
    if (((t * 0.8) % 1) > 0.5) txt(ctx, 'HI!', 28, -50, 8, '#8cffa8');
  },
  // the best poidh meme: framed meme held overhead, top/bottom captions, shakes with laughter
  meme(ctx, t) {
    body(ctx, KENNY.cheer[tick(t, 5)]);
    ctx.save(); ctx.translate(0, -58); ctx.rotate(Math.sin(t * 8) * 0.05); ctx.fillStyle = '#3b4a8a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(-21, -22, 42, 28, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -8, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#14110f'; ctx.fillRect(-3, -10, 1.6, 2); ctx.fillRect(2, -10, 1.6, 2); ctx.fillRect(-3, -5, 6, 1.2);
    txt(ctx, 'PICS OR', 0, -17, 6, '#fff'); txt(ctx, 'NO PICS', 0, 1, 6, '#fff'); ctx.restore();
    const p = (t * 1.5) % 1; ctx.globalAlpha = 1 - p; txt(ctx, 'HA', 26, -30 - p * 12, 8, '#ffe45a'); ctx.globalAlpha = 1;
  },
};

export const PERF_KINDS = Object.keys(PF);
export function drawPerform(ctx, kind, t, hs) {
  const f = PF[kind]; if (!f) return false;
  ctx.save(); ctx.scale(hs, hs); ctx.imageSmoothingEnabled = false; f(ctx, t); ctx.restore(); return true;
}
