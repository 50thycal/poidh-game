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
  // ---- 12 more (round 2) ----
  // crouches and pats a lawn; a flower pops up
  grass(ctx, t) {
    const pat = Math.max(0, Math.sin(t * 6)), fl = (t * 0.6) % 1;
    ctx.save(); ctx.translate(-6, 0); ctx.scale(1, 0.84 + 0.03 * pat); ctx.rotate(0.1); body(ctx, KENNY.hat[tick(t, 3)], 0, 2); ctx.restore();
    ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.ellipse(18, 1, 17, 4, 0, 0, 7); ctx.fill(); ctx.lineCap = 'round'; ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const bx = 4 + i * 3.4, h = 9 + (i * 5 % 5) - pat * 3; ctx.strokeStyle = i % 2 ? '#3fae4e' : '#63d86d'; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx + Math.sin(t * 6 + i) * 2, -h / 2, bx + Math.sin(t * 6 + i * 1.3) * 3, -h); ctx.stroke(); }
    ctx.lineCap = 'butt'; dot(ctx, 20, -16 * Math.min(1, fl * 4) - 2, 2.4 * Math.min(1, fl * 4), '#fff'); dot(ctx, 20, -16 * Math.min(1, fl * 4) - 2, 1, '#ffd23f');
    txt(ctx, 'GRASS', 18, -22 - pat * 3, 7, '#9dff9d');
  },
  // big grin, V sign, head tilt, sparkles
  peace(ctx, t) {
    const tilt = Math.sin(t * 3) * 0.1;
    ctx.save(); ctx.rotate(tilt); body(ctx, KENNY.hat[tick(t, 3)]);
    ctx.strokeStyle = '#6b4229'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(17, -22); ctx.stroke();
    ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(17, -21); ctx.lineTo(14, -31); ctx.moveTo(17, -21); ctx.lineTo(21, -30); ctx.stroke(); ctx.lineCap = 'butt'; dot(ctx, 17, -19, 3.2, '#8a5a3c'); ctx.restore();
    const s = (t * 1.3) % 1; ctx.globalAlpha = 1 - s; txt(ctx, '✦', 24 + s * 6, -44 - s * 8, 9, '#fff7a8'); txt(ctx, '✌', -20, -48 - s * 10, 11, '#7dffb0'); ctx.globalAlpha = 1;
  },
  // two-handed burger: bite by bite it shrinks, crumbs fly
  burger(ctx, t) {
    const c = (t * 0.45) % 1, bite = (c * 3) % 1, stage = Math.floor(c * 3), lift = Math.sin(Math.min(1, bite / 0.5) * Math.PI);
    body(ctx, KENNY.bareUp[tick(t, 3)]);
    ctx.save(); ctx.translate(6 - lift * 0, -20 - lift * 12); ctx.rotate(-lift * 0.3); img(ctx, SP.burger, 0, 0, 20 - stage * 3.5 + (bite > 0.5 ? -2 : 0)); ctx.restore();
    if (bite > 0.45 && bite < 0.7) { for (let i = 0; i < 4; i++) dot(ctx, 8 + i * 3, -26 + (bite - 0.45) * 90 + i, 1, '#e8a24a'); txt(ctx, 'NOM', 20, -44, 8, '#ffe45a'); }
  },
  // pets a cat that couldn't care less; hearts
  cat(ctx, t) {
    const st = Math.sin(t * 4), arch = Math.max(0, st) * 0.12;
    ctx.save(); ctx.rotate(0.07); body(ctx, KENNY.bare[tick(t, 3)], -8, 0); ctx.restore();
    ctx.save(); ctx.translate(18, -8); ctx.scale(1 + arch, 1 - arch); img(ctx, SP.cat, 0, 0, 20);
    const bl = (t % 3) > 2.8; ctx.fillStyle = '#f2e04a'; if (!bl) { ctx.fillRect(-4.5, -4, 2, 2); ctx.fillRect(1.5, -4, 2, 2); } ctx.restore();
    ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(4, -17); ctx.lineTo(12 + st * 3, -16 + st * 1.2); ctx.stroke(); ctx.lineCap = 'butt';
    for (let i = 0; i < 2; i++) { const p = (t * 0.8 + i / 2) % 1; ctx.globalAlpha = 1 - p; txt(ctx, '♥', 14 + i * 9 + Math.sin(p * 7) * 3, -28 - p * 20, 9, '#ff6f9c'); } ctx.globalAlpha = 1;
  },
  // sunglasses slide down, thumbs up, shine sweeps across
  shades(ctx, t) {
    const c = (t * 0.7) % 1, drop = Math.min(1, c * 4), pop = c > 0.3 ? Math.abs(Math.sin(t * 7)) * 2 : 0;
    ctx.save(); ctx.translate(0, -pop); body(ctx, KENNY.hat[tick(t, 3)]);
    const gy = -36 + drop * 4; ctx.fillStyle = '#14110f'; ctx.fillRect(-10, gy, 8, 4.5); ctx.fillRect(2, gy, 8, 4.5); ctx.fillRect(-3, gy + 0.6, 5, 1.2); ctx.fillStyle = '#3a4a6a'; ctx.fillRect(-9, gy + 0.8, 3, 1.4); ctx.fillRect(3, gy + 0.8, 3, 1.4);
    const sw = ((t * 1.2) % 1) * 28 - 14; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(sw, gy, 2, 4.5);
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(14, -26, 5, 8); ctx.fillRect(15.5, -31, 2.4, 6); ctx.restore();
    if (c > 0.35) txt(ctx, 'COOL', 0, -58, 9, '#7fd2ff');
  },
  // handstand with wobble, dust and a hold counter
  handstand(ctx, t) {
    const w = Math.sin(t * 2.6) * 0.1, n = 1 + Math.floor(t * 1.5) % 9;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 1, 13, 3.5, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(Math.sin(t * 2.6) * 3, -22); ctx.rotate(Math.PI + w); ctx.translate(0, 22); body(ctx, KENNY.bareUp[tick(t, 5)]); ctx.restore();
    txt(ctx, n + 's', 0, -62, 10, '#ffe45a'); const p = (t * 1.4) % 1; ctx.globalAlpha = 1 - p; dot(ctx, -14 - p * 6, -2 - p * 4, 1.6, '#e8dcc0'); dot(ctx, 14 + p * 6, -2 - p * 4, 1.6, '#e8dcc0'); ctx.globalAlpha = 1;
  },
  // umbrella in the rain; puddle ripples
  umbrella(ctx, t) {
    ctx.save(); ctx.rotate(Math.sin(t * 1.4) * 0.04); body(ctx, KENNY.hat[tick(t, 3)]);
    ctx.save(); ctx.translate(4, -48); ctx.rotate(Math.sin(t * 2) * 0.08);
    ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.stroke();
    const cols = ['#ff5b5b', '#fff3e0', '#ff5b5b', '#fff3e0', '#ff5b5b']; for (let i = 0; i < 5; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(0, -2); ctx.arc(0, 0, 24, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 24, Math.PI, 0); ctx.closePath(); ctx.stroke(); ctx.restore(); ctx.restore();
    ctx.strokeStyle = 'rgba(150,215,255,.85)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) { const x = -34 + (i * 5.3) % 68, y = -80 + ((t * 90 + i * 37) % 82); if (Math.abs(x - 4) < 25 && y < -42) continue; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1.5, y + 5); ctx.stroke(); }
    const r = (t * 14) % 10; ctx.globalAlpha = 1 - r / 10; ctx.beginPath(); ctx.ellipse(-18, 1, r, r * 0.3, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  },
  // fistful of balloons bobbing overhead
  balloon(ctx, t) {
    body(ctx, KENNY.cheer[tick(t, 3)]);
    const cols = ['#ff5b5b', '#ffd23f', '#3fe0d5', '#b06bff'];
    for (let i = 0; i < 4; i++) { const bx = (i - 1.5) * 11 + Math.sin(t * 1.8 + i) * 3, by = -72 - (i % 2) * 7 + Math.sin(t * 2.2 + i * 1.7) * 3;
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -36); ctx.quadraticCurveTo(bx * 0.4, (by - 36) / 2, bx, by + 8); ctx.stroke();
      ctx.fillStyle = cols[i]; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(bx, by, 6.5, 8, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(bx - 3, by - 5, 2, 3); }
  },
  // builds a tiny snowman, stage by stage, then plops a santa hat on it
  snowman(ctx, t) {
    const c = (t * 0.28) % 1, stage = 1 + Math.floor(c * 3.2), roll = Math.sin(t * 7);
    ctx.save(); ctx.translate(-16, 0); ctx.rotate(0.12 + roll * 0.02); body(ctx, KENNY.bare[tick(t, 3)]); ctx.restore();
    ctx.fillStyle = '#f6fbff'; ctx.strokeStyle = '#8fb0c8'; ctx.lineWidth = 1.2;
    const balls = [[22, -7, 8], [22, -20, 6], [22, -30, 4.4]]; for (let i = 0; i < Math.min(3, stage); i++) { const [x, y, r] = balls[i]; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); }
    if (stage >= 3) { dot(ctx, 21, -31, 0.7, '#14110f'); dot(ctx, 24, -31, 0.7, '#14110f'); ctx.fillStyle = '#ff8a1f'; ctx.fillRect(23, -29.4, 5, 1.4);
      ctx.fillStyle = '#d8352f'; ctx.beginPath(); ctx.moveTo(18, -33); ctx.lineTo(26, -33); ctx.lineTo(25, -41 - Math.sin(t * 6) * 0.6); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(17.5, -34.2, 9.5, 2); dot(ctx, 25, -41, 1.5, '#fff'); }
    for (let i = 0; i < 6; i++) { const x = -30 + (i * 11.3) % 60, y = -64 + ((t * 25 + i * 17) % 62); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x, y, 1.6, 1.6); }
  },
  // guitar solo: rock lean, strumming arm, notes
  guitar(ctx, t) {
    const lean = Math.sin(t * 3) * 0.09 + 0.05, strum = Math.sin(t * 14);
    ctx.save(); ctx.rotate(lean); body(ctx, KENNY.hat[tick(t, 5)]);
    ctx.save(); ctx.translate(0, -14); ctx.rotate(-0.55); ctx.fillStyle = '#7a4420'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7.5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a2a14'; ctx.fillRect(8, -2, 24, 3.4); ctx.fillStyle = '#e0392e'; ctx.fillRect(30, -3.4, 6, 6); dot(ctx, 0, 0, 2.6, '#14110f');
    ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-2, 0 + strum * 3); ctx.stroke(); ctx.restore(); ctx.restore();
    for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i / 3) % 1; ctx.globalAlpha = 1 - p; txt(ctx, i % 2 ? '♪' : '♫', 18 + i * 8 + Math.sin(p * 6) * 3, -40 - p * 26, 11, ['#ff7ab8', '#7fd2ff', '#ffe45a'][i]); }
    ctx.globalAlpha = 1; if (strum > 0.97) txt(ctx, '⚡', -18, -48, 11, '#ffe45a');
  },
  // inflates a huge bubble, then POP
  bubble(ctx, t) {
    const c = (t * 0.5) % 1, r = c < 0.78 ? 2 + (c / 0.78) * 18 : 0, pop = c >= 0.78 ? (c - 0.78) / 0.22 : 0;
    body(ctx, KENNY.bareSelfie[tick(t, 3)]);
    if (r > 0) { ctx.fillStyle = 'rgba(255,140,190,.55)'; ctx.strokeStyle = '#ff5fa0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(8 + r * 0.55, -31, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(8 + r * 0.55 - r * 0.5, -31 - r * 0.55, 3, 2); }
    else { for (let i = 0; i < 8; i++) { const a = i * 0.785; dot(ctx, 22 + Math.cos(a) * pop * 24, -31 + Math.sin(a) * pop * 22, 1.8 * (1 - pop) + 0.5, '#ff8cbe'); } if (pop < 0.7) txt(ctx, 'POP!', 22, -58, 10, '#ff8cbe'); }
  },
  // stargazing through a telescope; moon + twinkles
  moon(ctx, t) {
    ctx.fillStyle = '#e9e4c9'; ctx.beginPath(); ctx.arc(26, -66, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#c8c2a0'; dot(ctx, 24, -68, 1.6, '#c8c2a0'); dot(ctx, 29, -63, 1.2, '#c8c2a0');
    ctx.save(); ctx.rotate(0.05); body(ctx, KENNY.hat[tick(t, 3)], -8, 0); ctx.restore();
    ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(14, -16); ctx.lineTo(8, 1); ctx.moveTo(14, -16); ctx.lineTo(20, 1); ctx.moveTo(14, -16); ctx.lineTo(14, 1); ctx.stroke();
    ctx.save(); ctx.translate(14, -18); ctx.rotate(-0.95 + Math.sin(t * 1.3) * 0.05); ctx.fillStyle = '#6b7a99'; ctx.fillRect(-2, -3, 24, 6); ctx.fillStyle = '#d9b44a'; ctx.fillRect(7, -3.6, 2.4, 7.2); ctx.fillRect(19, -4.4, 3, 8.8); ctx.restore();
    for (let i = 0; i < 4; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i * 1.9)); ctx.globalAlpha = a; txt(ctx, '✦', -24 + i * 14, -78 - (i % 2) * 6, 6, '#fff7a8'); } ctx.globalAlpha = 1;
  },
};

export const PERF_KINDS = Object.keys(PF);
export function drawPerform(ctx, kind, t, hs) {
  const f = PF[kind]; if (!f) return false;
  ctx.save(); ctx.scale(hs, hs); ctx.imageSmoothingEnabled = false; f(ctx, t); ctx.restore(); return true;
}
