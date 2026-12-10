// Procedural pixel art: Kenny (redrawn from his avatar) + the three scammer types.
// Everything is drawn once into offscreen canvases at load.
const C = {
  hat: '#d8352f', hatD: '#a82824', fur: '#f4efe6', furD: '#cfc7b8',
  skin: '#8a5a3c', skinD: '#6b4229', tan: '#c99a6b',
  glass: '#33c6c9', glassD: '#14403f', glint: '#bff3f3', mus: '#14110f',
  cream: '#f1e6c8', creamD: '#d8c9a0', sash: '#c8383a', sashD: '#9c2a2c',
  ball: '#e8641e', ballD: '#b44610', seam: '#1a1210', foot: '#5a3a24',
};
export const KW = 44, KH = 48;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function drawKenny(ctx, o) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const b = o.bob | 0, la = o.leg | 0;
  // feet
  r(14, 41 - Math.max(0, la), 7, 4, C.foot);
  r(24, 41 - Math.max(0, -la), 7, 4, C.foot);
  // body (cream tee) + red/white diagonal sash (bottom-left -> top-right)
  r(13, 28 + b, 18, 13, C.cream);
  r(12, 28 + b, 20, 3, C.cream);
  r(13, 40 + b, 18, 1, C.creamD);
  for (let k = 0; k < 13; k++) {
    const x = Math.max(13, Math.round(26 - k * 0.95));
    r(x, 28 + b + k, Math.min(6, 31 - x), 1, k % 5 === 4 ? C.sashD : C.sash);
  }
  // arms
  if (o.cheer) {
    r(9, 19 + b, 4, 11, C.skin); r(31, 19 + b, 4, 11, C.skin);
    r(8, 17 + b, 6, 3, C.skinD); r(30, 17 + b, 6, 3, C.skinD);
  } else {
    r(9, 30 + b, 4, 8, C.skin);
    if (o.flash || o.selfie) { r(31, 21 + b, 4, 10, C.skin); r(30, 19 + b, 6, 3, C.skinD); }
    else r(31, 30 + b, 4, 7, C.skin);
  }
  // ears + head
  r(8, 17 + b, 4, 6, C.skin); r(9, 18 + b, 2, 4, C.tan);
  r(31, 17 + b, 4, 6, C.skin); r(32, 18 + b, 2, 4, C.tan);
  r(11, 10 + b, 20, 18, C.skin);
  r(11, 26 + b, 20, 2, C.skinD);
  r(14, 20 + b, 14, 8, C.tan);
  // teal sunglasses
  r(12, 17 + b, 18, 6, C.glassD);
  r(13, 18 + b, 7, 4, C.glass); r(22, 18 + b, 7, 4, C.glass);
  r(14, 18 + b, 2, 1, C.glint); r(23, 18 + b, 2, 1, C.glint);
  if (o.glint) { r(16, 19 + b, 3, 1, C.glint); r(25, 19 + b, 3, 1, C.glint); }
  // wide grin (a smile, not a mustache): thin upturned curve over the tan muzzle
  r(13, 23 + b, 2, 1, C.mus); r(27, 23 + b, 2, 1, C.mus);
  r(14, 24 + b, 3, 1, C.mus); r(25, 24 + b, 3, 1, C.mus);
  r(16, 25 + b, 3, 1, C.mus); r(23, 25 + b, 3, 1, C.mus); r(18, 26 + b, 6, 2, C.mus);
  if (o.nohat) { r(14, 7 + b, 14, 4, '#3b2a1d'); r(12, 9 + b, 18, 2, '#3b2a1d'); } else {
  // santa hat
  r(14, 2 + b, 13, 3, C.hat); r(12, 4 + b, 18, 8, C.hat); r(26, 5 + b, 4, 7, C.hatD);
  r(27, 3 + b, 5, 3, C.hat);
  r(9, 11 + b, 24, 5, C.fur); r(9, 15 + b, 24, 1, C.furD);
  const pm = o.pom | 0;
  r(31, 3 + b + pm, 6, 6, C.fur); r(32, 8 + b + pm, 4, 1, C.furD);
  r(16, 6 + b, 1, 1, C.fur); r(22, 8 + b, 1, 1, C.fur); r(24, 4 + b, 1, 1, C.fur); r(18, 3 + b, 1, 1, C.fur);
  }
  // basketball
  const cx = (o.cheer ? 8 : 11) + (o.bx | 0), cy = (o.cheer ? 15 + b : 36 + (o.by | 0));
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
    const d = Math.hypot(x, y);
    if (d <= 5.6) {
      let col = d > 4.4 ? C.ballD : C.ball;
      if (x === 0 || y === 0 || Math.abs(Math.abs(x) - Math.abs(y)) === 0 && d > 3 && d < 5) col = C.seam;
      r(cx + x, cy + y, 1, 1, col);
    }
  }
  if (o.flash) { // camera-flash starburst at the raised hand
    r(33, 14 + b, 5, 5, '#fff'); r(35, 10 + b, 1, 12, '#fff'); r(30, 16 + b, 11, 1, '#fff'); r(32, 12 + b, 1, 1, '#fff'); r(39, 12 + b, 1, 1, '#fff');
  }
  if (o.hurt) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,50,50,.55)'; ctx.fillRect(0, 0, KW, KH); ctx.globalCompositeOperation = 'source-over'; }
}

function frame(o) { const c = mk(KW, KH); drawKenny(c.getContext('2d'), o); return c; }

export const KENNY = {
  idle: [frame({ bob: 0, by: 0, glint: 0 }), frame({ bob: 1, by: 1, pom: 1, glint: 1 })],
  walk: [
    frame({ bob: 0, leg: 2, by: -3 }), frame({ bob: 1, leg: 0, by: 2, pom: 1 }),
    frame({ bob: 0, leg: -2, by: 4 }), frame({ bob: 1, leg: 0, by: 0, pom: 1 }),
  ],
  flash: [frame({ flash: 1, bob: 0 }), frame({ flash: 1, bob: 1, pom: 1 })],
  hurt: [frame({ hurt: 1, bob: 0, pom: 1 })],
  cheer: [frame({ cheer: 1, bob: 0 }), frame({ cheer: 1, bob: 1, pom: 1 })],
  // bounty-performance bases (hat swapped out / arm raised without the flash burst)
  hat: [frame({ bob: 0 }), frame({ bob: 1, pom: 1 })], selfie: [frame({ selfie: 1, bob: 0 }), frame({ selfie: 1, bob: 1, pom: 1 })],
  bare: [frame({ nohat: 1, bob: 0 }), frame({ nohat: 1, bob: 1 })], bareUp: [frame({ nohat: 1, cheer: 1, bob: 0 }), frame({ nohat: 1, cheer: 1, bob: 1 })],
  bareSelfie: [frame({ nohat: 1, selfie: 1, bob: 0 }), frame({ nohat: 1, selfie: 1, bob: 1 })],
};

// ---------- enemies (drawn in world units at 2x resolution) ----------
function mkEnemy(w, h, draw) {
  const c = mk(w * 2, h * 2), x = c.getContext('2d');
  x.scale(2, 2); draw(x);
  const wh = mk(w * 2, h * 2), y = wh.getContext('2d');
  y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, w * 2, h * 2);
  return { n: c, w: wh, sw: w, sh: h };
}
function rr(x, X, Y, W, H, R) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, R) : x.rect(X, Y, W, H); }

export const ESP = {
  bot: mkEnemy(36, 38, (x) => { // fake-claim bot: grey screen with a (fake) green check
    x.strokeStyle = '#d33'; x.lineWidth = 2; x.beginPath(); x.moveTo(18, 6); x.lineTo(18, 1); x.stroke();
    x.fillStyle = '#ff4040'; x.beginPath(); x.arc(18, 1.5, 2, 0, 7); x.fill();
    x.fillStyle = '#6b717c'; x.fillRect(8, 31, 6, 5); x.fillRect(22, 31, 6, 5);
    x.fillStyle = '#aab0b9'; x.strokeStyle = '#4a505b'; x.lineWidth = 2; rr(x, 3, 6, 30, 26, 6); x.fill(); x.stroke();
    x.fillStyle = '#1b2128'; rr(x, 7, 10, 22, 14, 3); x.fill();
    x.strokeStyle = '#4cff7a'; x.lineWidth = 3; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(12, 17); x.lineTo(16, 21); x.lineTo(24, 12); x.stroke();
    x.fillStyle = '#7d8490'; x.fillRect(9, 27, 18, 2);
  }),
  scammer: mkEnemy(40, 42, (x) => { // hoodie scammer with $ eyes
    x.fillStyle = '#222'; x.fillRect(11, 35, 7, 5); x.fillRect(22, 35, 7, 5);
    x.fillStyle = '#5b3d8f'; x.beginPath(); x.ellipse(20, 27, 16, 13, 0, 0, 7); x.fill();
    x.fillStyle = '#3d2766'; x.beginPath(); x.arc(20, 16, 13, 0, 7); x.fill();
    x.fillStyle = '#07060c'; x.beginPath(); x.ellipse(20, 17, 9, 8, 0, 0, 7); x.fill();
    x.fillStyle = '#ffd13a'; x.font = '900 10px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('$', 15.5, 17); x.fillText('$', 24.5, 17);
    x.strokeStyle = '#ff4b4b'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(15, 22); x.quadraticCurveTo(20, 25, 25, 22); x.stroke();
    x.fillStyle = '#7a56bd'; x.fillRect(8, 26, 4, 8); x.fillRect(28, 26, 4, 8);
  }),
  rug: mkEnemy(66, 62, (x) => { // the rug (pull)
    x.fillStyle = '#7d1b27'; for (let i = 0; i < 9; i++) x.fillRect(12 + i * 5, 52, 2, 8);
    x.fillStyle = '#b52b3a'; x.strokeStyle = '#5a1018'; x.lineWidth = 2.5;
    x.beginPath(); x.ellipse(33, 32, 29, 24, 0, 0, 7); x.fill(); x.stroke();
    x.strokeStyle = '#ffcf5a'; x.lineWidth = 2;
    for (const [rx, ry] of [[22, 17], [14, 11], [6, 5]]) { x.beginPath(); x.ellipse(33, 40, rx, ry, 0, 0, 7); x.stroke(); }
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(23, 24, 7, 6, 0, 0, 7); x.ellipse(43, 24, 7, 6, 0, 0, 7); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.arc(25, 26, 3, 0, 7); x.arc(41, 26, 3, 0, 7); x.fill();
    x.strokeStyle = '#111'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(15, 14); x.lineTo(28, 20); x.moveTo(51, 14); x.lineTo(38, 20); x.stroke();
  }),
};
