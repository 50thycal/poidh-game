// Little animated props shown inside each bounty zone, one per flavor title.
// Pixel sprites are pre-rendered once; motion is cheap sin() transforms.
export const BOUNTIES = [ // every title maps to exactly one of the 24 performances in perform.js
  ['juggle anything', 'juggle'], ['a cartwheel, mid-run', 'cartwheel'], ['a rubber duck. any duck.', 'duck'], ['wear a cap (and tip it)', 'cap'],
  ['walk a dog in a hat', 'dog'], ['a sunset selfie, unedited', 'sunset'], ['a skateboard trick', 'skate'], ['dance like nobody is posting', 'dance'],
  ['your best mug, mid-sip', 'mug'], ['a handmade sign', 'sign'], ['five push-ups, no cap', 'pushups'], ['a cape. wear it.', 'cape'],
  ['run a mile, prove it', 'run'], ['keepy-uppy, no hands', 'keepy'], ['best costume: donut edition', 'donut'], ['a slice, mid-bite', 'pizza'],
  ['a santa hat on a dino', 'dino'], ['pet a cat that ignores you', 'cat'], ['spin a DJ set', 'dj'], ['draw it by hand', 'draw'],
  ['put a poster up in town', 'poster'], ["a note with today's date", 'note'], ['a friend on a video call', 'call'], ['the best poidh meme', 'meme'],
];

function sprite(rows, pal) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; const x = c.getContext('2d');
  rows.forEach((row, y) => { for (let i = 0; i < row.length; i++) { const col = pal[row[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
  return c;
}
export const SP = {
  duck: sprite([
    '................', '.....yyyy.......', '....yyyyyy......', '....yykyyy......', '....yyyyyyoo....', '....yyyyyoooo...', '.....yyyyyy.....', '...yyyyyyyyy....',
    '..yyyywwyyyyy...', '.yyyyywwwyyyyy..', '.yyyyyyyyyyyyy..', '.yyyyyyyyyyyyy..', '..yyyyyyyyyyy...', '...yyyyyyyyy....', '................', '................'],
    { y: '#ffd23f', o: '#ff8a1f', k: '#14110f', w: '#fff3b0' }),
  cap: sprite([
    '................', '................', '......rr........', '....rrrrrrr.....', '...rrrrrrrrrr...', '..rrrhrrrrrrr...', '..rrhrrrrrrrrr..', '..rrrrrrrrrrrr..',
    '..rrrrrrrrrrrrr.', '.dddddddddddddd.', '..dddddddddddd..', '................', '................', '................', '................', '................'],
    { r: '#e0392e', d: '#9c2420', h: '#ff9a8a' }),
  dog: sprite([
    '................', '................', '..EE........EE..', '.EEEE.TTTT.EEEE.', '.EEEETTTTTTEEEE.', '.EEETTTTTTTTEEE.', '..EETkTTTTkTEE..', '...TTTTTTTTTT...',
    '....TTSSSSTT....', '....TSSkkSST....', '.....SSSSSS.....', '......SppS......', '.......pp.......', '................', '................', '................'],
    { E: '#7b4a26', T: '#c9955a', S: '#ead2a8', k: '#14110f', p: '#ff7a8a' }),
  burger: sprite([
    '................', '................', '....bbbbbbbb....', '..bbbbbbbbbbbb..', '.bbbsbbbbsbbbbb.', '.bbbbbbbbbbbbbb.', '..gggggggggggg..', '.gg.gg.gg.gg.gg.',
    '..cccccccccccc..', '..mmmmmmmmmmmm..', '.mmmmmmmmmmmmmm.', '..bbbbbbbbbbbb..', '...bbbbbbbbbb...', '................', '................', '................'],
    { b: '#e8a24a', s: '#fff1c9', g: '#5cc455', c: '#ffd23f', m: '#6b3a1f' }),
  mug: sprite([
    '................', '................', '................', '..wwwwwwwwww....', '..wccccccccw....', '..wccccccccwwww.', '..wccccccccw..w.', '..wccccccccw..w.',
    '..wccccccccwwww.', '..wwwccccwww....', '...wwwwwwww.....', '................', '................', '................', '................', '................'],
    { w: '#f4f1ea', c: '#7a4a2b' }),
  cape: sprite([
    '................', '.....gg..gg.....', '....rrrggrrr....', '...rrrrrrrrrr...', '..rrrrrrrrrrrr..', '..rrrrrrrrrrrr..', '.rrrrdrrrrdrrrr.', '.rrrrdrrrrdrrrr.',
    '.rrrrrrdrrrrrrr.', '.rrrrrrdrrrrrrr.', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', '................', '................', '................', '................'],
    { r: '#d8352f', d: '#a82824', g: '#ffd23f' }),
  cat: sprite([
    '................', '..k........k....', '.kgk......kgk...', '.kggk....kggk...', '.kgggkkkkgggk...', '.kgggggggggggk..', '.kgggggggggggk..', '.kgggggggggggk..',
    '.kgggggpgggggk..', '.kggggpppggggk..', '..kgggggggggk...', '...kkkkkkkkk....', '................', '................', '................', '................'],
    { k: '#2b2b33', g: '#9ca0ad', p: '#ff8a9a' }),
};

const S = 44;
function img(ctx, im, x, y, w = S, h = S) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); }
function shadow(ctx, x, y, w = 15) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 20, w, 5, 0, 0, 7); ctx.fill(); }

const DRAW = {
  duck(ctx, x, y, t) {
    ctx.strokeStyle = 'rgba(160,220,255,.7)'; ctx.lineWidth = 2; const r = 14 + (t * 10 % 8); ctx.globalAlpha = 1 - (r - 14) / 8; ctx.beginPath(); ctx.ellipse(x, y + 19, r, r * 0.3, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 3); ctx.rotate(Math.sin(t * 2.2) * 0.1); img(ctx, SP.duck, 0, 0); ctx.restore();
  },
  cap(ctx, x, y, t) {
    const b = Math.abs(Math.sin(t * 3)); shadow(ctx, x, y, 12 - b * 3);
    ctx.save(); ctx.translate(x, y + 6 - b * 16); ctx.scale(Math.cos(t * 5), 1); img(ctx, SP.cap, 0, 0); ctx.restore();
  },
  dog(ctx, x, y, t) {
    shadow(ctx, x, y);
    ctx.save(); ctx.translate(x, y + 6); ctx.rotate(Math.sin(t * 7) * 0.12); img(ctx, SP.dog, 0, -4);
    const hy = -24 - Math.abs(Math.sin(t * 7)) * 2; // santa hat, bouncing
    ctx.fillStyle = '#d8352f'; ctx.beginPath(); ctx.moveTo(-10, hy + 6); ctx.lineTo(8, hy + 4); ctx.lineTo(13, hy - 6 + Math.sin(t * 7) * 2); ctx.lineTo(-6, hy - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-11, hy + 4, 22, 5); ctx.beginPath(); ctx.arc(13, hy - 6 + Math.sin(t * 7) * 2, 3.4, 0, 7); ctx.fill(); ctx.restore();
  },
  burger(ctx, x, y, t) {
    const b = Math.abs(Math.sin(t * 3.4)), sq = 1 + (1 - b) * 0.12; shadow(ctx, x, y, 14 - b * 3);
    ctx.save(); ctx.translate(x, y + 4 - b * 12); ctx.scale(1 / sq, sq); img(ctx, SP.burger, 0, 0); ctx.restore();
  },
  mug(ctx, x, y, t) {
    shadow(ctx, x, y); img(ctx, SP.mug, x, y + 3);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i / 3) % 1; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(x - 8 + i * 7 + Math.sin(p * 9 + i) * 3, y - 6 - p * 18); ctx.lineTo(x - 8 + i * 7 + Math.sin(p * 9 + i + 1) * 3, y - 11 - p * 18); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  },
  cape(ctx, x, y, t) {
    shadow(ctx, x, y); ctx.imageSmoothingEnabled = false; const w = S / 16;
    for (let c = 0; c < 16; c++) ctx.drawImage(SP.cape, c, 0, 1, 16, x - S / 2 + c * w, y - S / 2 + Math.sin(t * 5 + c * 0.55) * (1 + c * 0.12), w + 0.6, S);
  },
  cat(ctx, x, y, t) {
    shadow(ctx, x, y); ctx.save(); ctx.translate(x, y + 3); ctx.rotate(Math.sin(t * 1.3) * 0.05); img(ctx, SP.cat, 0, 0);
    const blink = (t % 3) > 2.85; // unimpressed half-lidded eyes
    for (const sx of [-7.5, 6]) { ctx.fillStyle = '#f2e04a'; ctx.fillRect(sx - 3.4, -4, 8, blink ? 1.5 : 6); if (!blink) { ctx.fillStyle = '#14110f'; ctx.fillRect(sx + 0.2, -3, 1.8, 5); ctx.fillStyle = '#9ca0ad'; ctx.fillRect(sx - 3.8, -4.5, 9, 3); } }
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); for (const d of [-1, 1]) for (const o of [4, 7]) { ctx.moveTo(d * 8, 6); ctx.lineTo(d * 19, o + Math.sin(t * 2) * 0.8); } ctx.stroke(); ctx.restore();
  },
  cartwheel(ctx, x, y, t) {
    const px = Math.sin(t * 1.6) * 14; shadow(ctx, x + px, y);
    ctx.save(); ctx.translate(x + px, y + 2); ctx.rotate((t * 4.2) % 6.2832); ctx.lineCap = 'round';
    ctx.strokeStyle = '#3fa7ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 7); ctx.moveTo(0, 7); ctx.lineTo(-9, 16); ctx.moveTo(0, 7); ctx.lineTo(9, 16); ctx.stroke();
    ctx.strokeStyle = '#ffd9a0'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(-11, -9); ctx.moveTo(0, -3); ctx.lineTo(11, -9); ctx.stroke();
    ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.arc(0, -12, 5, 0, 7); ctx.fill(); ctx.restore();
  },
  sunset(ctx, x, y, t) {
    const w = 46, h = 30, x0 = x - w / 2, y0 = y - 12, rise = (Math.sin(t * 0.9) * 0.5 + 0.5);
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 6); ctx.clip();
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#3b2a6b'); g.addColorStop(0.55, '#ff6f4a'); g.addColorStop(1, '#ffd36b'); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    const sy = y0 + h - 4 - rise * 18; ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(x, sy, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#27204f'; ctx.fillRect(x0, y0 + h - 8, w, 8); ctx.fillStyle = 'rgba(255,200,120,.6)'; for (let i = 0; i < 3; i++) ctx.fillRect(x - 6 + i * 2, y0 + h - 7 + i * 2, 12 - i * 4, 1.5);
    ctx.restore(); ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 6); ctx.stroke();
  },
  grass(ctx, x, y, t) {
    ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.ellipse(x, y + 15, 20, 6, 0, 0, 7); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const bx = x - 16 + i * 4, hgt = 15 + (i * 7 % 6); ctx.strokeStyle = i % 2 ? '#3fae4e' : '#5ccf66'; ctx.beginPath(); ctx.moveTo(bx, y + 14); ctx.quadraticCurveTo(bx + Math.sin(t * 2 + i) * 2, y + 14 - hgt * 0.5, bx + Math.sin(t * 2.2 + i) * 5, y + 14 - hgt); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 12, y - 3 + Math.sin(t * 2.4) * 1.5, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x + 12, y - 3 + Math.sin(t * 2.4) * 1.5, 1.4, 0, 7); ctx.fill();
  },
  sign(ctx, x, y, t) {
    ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 2, y - 4, 4, 24);
    ctx.save(); ctx.translate(x, y - 4); ctx.rotate(Math.sin(t * 3) * 0.13); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-19, -17, 38, 22, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14110f'; ctx.font = '900 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HI!', 0, -5); ctx.restore();
  },
  skate(ctx, x, y, t) {
    shadow(ctx, x, y); ctx.save(); ctx.translate(x, y + 6); ctx.rotate(Math.sin(t * 3) * 0.1); ctx.fillStyle = '#2b2f3a'; ctx.beginPath(); ctx.roundRect(-18, -3, 36, 6, 3); ctx.fill(); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(-13, -1.5, 26, 3);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(-11, 6, 3, 0, 7); ctx.arc(11, 6, 3, 0, 7); ctx.fill(); ctx.restore();
  },
  dance(ctx, x, y, t) {
    const g = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a93b8'); ctx.fillStyle = g; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 2, 13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const a = t * 3 + i * 1.05; ctx.fillRect(x + Math.cos(a) * 24 - 2, y + Math.sin(a * 1.3) * 12 - 2, 4, 4); }
  },
  pushups(ctx, x, y, t) {
    shadow(ctx, x, y); ctx.save(); ctx.translate(x, y + 6 + Math.sin(t * 5) * 1.5); ctx.fillStyle = '#3a3f4a'; ctx.fillRect(-17, -2, 34, 4); ctx.fillStyle = '#ff5b5b'; ctx.fillRect(-22, -8, 7, 16); ctx.fillRect(15, -8, 7, 16); ctx.restore();
  },
  juggle(ctx, x, y, t) {
    const cols = ['#ff5b5b', '#ffd23f', '#3fe0d5'];
    for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.094, bx = x + Math.cos(a) * 15, by = y + 14 - Math.abs(Math.sin(a)) * 30; ctx.fillStyle = cols[i]; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, 5.5, 0, 7); ctx.fill(); ctx.stroke(); }
  },
  run(ctx, x, y, t) {
    shadow(ctx, x, y, 12); ctx.save(); ctx.translate(x, y + 2); ctx.fillStyle = '#e8e8f0'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14110f'; ctx.fillRect(-3, -18, 6, 4); ctx.strokeStyle = '#d8352f'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(t * 5) * 9, -Math.cos(t * 5) * 9); ctx.stroke(); ctx.restore();
  },
  keepy(ctx, x, y, t) {
    const h = Math.abs(Math.sin(t * 4)); shadow(ctx, x, y, 10 - h * 3); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 8 - h * 22, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(x, y + 8 - h * 22, 4, 0, 7); ctx.fill();
  },
  donut(ctx, x, y, t) {
    shadow(ctx, x, y, 14); ctx.save(); ctx.translate(x, y + 2); ctx.rotate(Math.sin(t * 2) * 0.15); ctx.fillStyle = '#d9a05b'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7eb6'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#394a39'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); ctx.stroke();
    const cols = ['#ffe45a', '#7fd2ff', '#fff', '#8cffa8']; for (let i = 0; i < 8; i++) { const a = i * 0.8; ctx.fillStyle = cols[i % 4]; ctx.fillRect(Math.cos(a) * 8.5 - 1.5, Math.sin(a) * 8.5 - 0.7, 3, 1.5); } ctx.restore();
  },
  pizza(ctx, x, y, t) {
    shadow(ctx, x, y, 12); ctx.save(); ctx.translate(x, y + 2 - Math.abs(Math.sin(t * 3)) * 5); ctx.rotate(Math.sin(t * 2) * 0.12); ctx.fillStyle = '#ffd04a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(-15, -12); ctx.lineTo(15, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8803a'; ctx.fillRect(-15, -15, 30, 5); ctx.fillStyle = '#d8352f'; ctx.beginPath(); ctx.arc(-3, -3, 3.4, 0, 7); ctx.arc(5, 4, 3, 0, 7); ctx.arc(-1, 9, 2.4, 0, 7); ctx.fill(); ctx.restore();
  },
  dino(ctx, x, y, t) {
    shadow(ctx, x, y, 15); ctx.save(); ctx.translate(x, y + 2); ctx.rotate(Math.sin(t * 5) * 0.06); ctx.fillStyle = '#5cc455'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 10, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-12, -8, 8, 7, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#14110f'; ctx.fillRect(-14, -10, 2, 2);
    ctx.fillStyle = '#d8352f'; ctx.beginPath(); ctx.moveTo(-18, -13); ctx.lineTo(-6, -13); ctx.lineTo(-9, -24); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-19, -14, 14, 3); ctx.beginPath(); ctx.arc(-9, -24, 2.6, 0, 7); ctx.fill(); ctx.restore();
  },
  dj(ctx, x, y, t) {
    shadow(ctx, x, y, 16); ctx.fillStyle = '#2b2f3a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 22, y - 8, 44, 24, 3); ctx.fill(); ctx.stroke();
    for (const dx of [-11, 11]) { ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(x + dx, y + 4, 8, 0, 7); ctx.fill(); ctx.strokeStyle = '#ff7ab8'; ctx.lineWidth = 1.6; const a = t * 6 * (dx < 0 ? 1 : -1); ctx.beginPath(); ctx.moveTo(x + dx, y + 4); ctx.lineTo(x + dx + Math.cos(a) * 7, y + 4 + Math.sin(a) * 7); ctx.stroke(); }
  },
  draw(ctx, x, y, t) {
    shadow(ctx, x, y, 14); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.fillRect(x - 16, y - 14, 32, 28); ctx.strokeRect(x - 16, y - 14, 32, 28);
    ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(x, y + 2, 8, 6, 0, 0, 7); ctx.moveTo(x + 5, y - 2); ctx.lineTo(x + 7, y - 10); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.save(); ctx.translate(x + 14 + Math.sin(t * 6) * 3, y + 10); ctx.rotate(-0.8); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-9, -1.5, 15, 3); ctx.restore();
  },
  poster(ctx, x, y, t) {
    shadow(ctx, x, y, 12); ctx.save(); ctx.translate(x, y + 2); ctx.rotate(Math.sin(t * 2.5) * 0.1); ctx.fillStyle = '#fff6c9'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.fillRect(-11, -16, 22, 30); ctx.strokeRect(-11, -16, 22, 30);
    ctx.fillStyle = '#d8352f'; ctx.fillRect(-7, -12, 14, 5); ctx.fillStyle = '#7fd2ff'; ctx.fillRect(-7, -4, 14, 10); ctx.fillStyle = '#e7d28a'; ctx.fillRect(-13, -18, 6, 4); ctx.fillRect(7, -18, 6, 4); ctx.restore();
  },
  note(ctx, x, y, t) {
    shadow(ctx, x, y, 12); ctx.save(); ctx.translate(x, y + 2); ctx.rotate(-0.1 + Math.sin(t * 2) * 0.05); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.fillRect(-14, -16, 28, 30); ctx.strokeRect(-14, -16, 28, 30);
    ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(-9, -9 + i * 6); ctx.lineTo(-9 + 10 + (i % 2) * 6, -9 + i * 6); } ctx.stroke(); ctx.restore();
  },
  call(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y + 2); ctx.rotate(Math.sin(t * 9) * 0.06); ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.roundRect(-11, -18, 22, 34, 4); ctx.fill(); ctx.fillStyle = '#2f9e6a'; ctx.fillRect(-9, -15, 18, 27); ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.arc(0, -3, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#14110f'; ctx.fillRect(-3, -4, 1.6, 2); ctx.fillRect(2, -4, 1.6, 2); ctx.restore();
    ctx.strokeStyle = 'rgba(140,255,168,.8)'; ctx.lineWidth = 1.6; for (let i = 0; i < 2; i++) { const p = (t * 1.2 + i / 2) % 1; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.arc(x, y - 3, 18 + p * 9, -0.6, 0.6); ctx.stroke(); } ctx.globalAlpha = 1;
  },
  meme(ctx, x, y, t) {
    shadow(ctx, x, y, 14); ctx.save(); ctx.translate(x, y + 2); ctx.rotate(Math.sin(t * 6) * 0.07); ctx.fillStyle = '#3b4a8a'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.roundRect(-18, -15, 36, 30, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 1, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#14110f'; ctx.fillRect(-3, -1, 2, 2.4); ctx.fillRect(2, -1, 2, 2.4); ctx.fillRect(-3, 5, 6, 1.4); ctx.fillStyle = '#fff'; ctx.fillRect(-14, -12, 28, 3); ctx.fillRect(-14, 9, 28, 3); ctx.restore();
  },
};

export function drawProp(ctx, kind, x, y, t) { const f = DRAW[kind]; if (!f) return; ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3); f(ctx, 0, 0, t); ctx.restore(); }
