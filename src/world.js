// The city: 5x5 blocks, 6 road lines, 1600x1600 world units.
export const WORLD = 1600, CELL = 320, ROAD = 120, BLOCK = 200;
const PALETTE = ['#e8845c', '#d9c26b', '#6fb5c9', '#b987c9', '#7bc08f', '#e06c78', '#8aa0d6', '#e3a35a'];
const WORDS = ['POIDH', 'PICS', 'BOUNTY', 'CLAIM', 'PROOF', 'SNAP', 'BASE', 'ΞTH'];
const PARKS = [[2, 2], [0, 3], [4, 1], [1, 4]];

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = rng(1337);
const shade = (hex, m) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * m))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

export const blocks = [];
export const solids = [];
for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
  const bx = i * CELL + (CELL - BLOCK) / 2, by = j * CELL + (CELL - BLOCK) / 2;
  const park = PARKS.some((p) => p[0] === i && p[1] === j);
  const b = { i, j, x: bx, y: by, park };
  if (!park) {
    const col = PALETTE[Math.floor(rand() * PALETTE.length)];
    b.col = col; b.wall = shade(col, 0.62); b.edge = shade(col, 0.8);
    b.rx = bx + 16; b.ry = by + 8; b.rw = BLOCK - 32; b.rh = 160; b.wh = 14;
    b.word = WORDS[Math.floor(rand() * WORDS.length)];
    b.ac = [];
    for (let n = 0; n < 3; n++) b.ac.push([b.rx + 10 + rand() * (b.rw - 50), b.ry + 10 + rand() * (b.rh - 50), 16 + rand() * 14, 12 + rand() * 10]);
    solids.push({ x: b.rx, y: b.ry, w: b.rw, h: b.rh + b.wh });
  }
  blocks.push(b);
}
export const CENTER = { x: 800, y: 800 }; // central park with the hoop

// candidate pin spots: interior intersections, road midpoints, parks
export const spots = [];
for (let i = 1; i <= 4; i++) for (let j = 1; j <= 4; j++) spots.push({ x: i * CELL, y: j * CELL });
for (let i = 0; i < 5; i++) for (let j = 1; j <= 4; j++) { spots.push({ x: i * CELL + CELL / 2, y: j * CELL }); spots.push({ x: j * CELL, y: i * CELL + CELL / 2 }); }
for (const b of blocks) if (b.park && !(b.i === 2 && b.j === 2)) spots.push({ x: b.x + BLOCK / 2, y: b.y + BLOCK / 2 });

export function inSolid(x, y, m = 0) {
  for (const s of solids) if (x > s.x - m && x < s.x + s.w + m && y > s.y - m && y < s.y + s.h + m) return true;
  return false;
}

export function pushOut(e, r) {
  let hit = null;
  for (const s of solids) {
    const cx = Math.max(s.x, Math.min(e.x, s.x + s.w)), cy = Math.max(s.y, Math.min(e.y, s.y + s.h));
    const dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 0.0001) { const d = Math.sqrt(d2), p = r - d; e.x += dx / d * p; e.y += dy / d * p; hit = { nx: dx / d, ny: dy / d }; }
    else {
      const l = e.x - s.x, rr = s.x + s.w - e.x, t = e.y - s.y, bb = s.y + s.h - e.y, m = Math.min(l, rr, t, bb);
      if (m === l) { e.x = s.x - r; hit = { nx: -1, ny: 0 }; } else if (m === rr) { e.x = s.x + s.w + r; hit = { nx: 1, ny: 0 }; }
      else if (m === t) { e.y = s.y - r; hit = { nx: 0, ny: -1 }; } else { e.y = s.y + s.h + r; hit = { nx: 0, ny: 1 }; }
    }
  }
  e.x = Math.max(r, Math.min(WORLD - r, e.x)); e.y = Math.max(r, Math.min(WORLD - r, e.y));
  return hit;
}

// ---------------- drawing ----------------
function palm(ctx, x, y, t) {
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 10, 16, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 3, y - 18, 6, 26);
  ctx.fillStyle = '#2f8f4a';
  for (let a = 0; a < 6; a++) {
    const ang = a * 1.047 + Math.sin(t * 1.5 + x) * 0.05;
    ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.quadraticCurveTo(x + Math.cos(ang) * 14, y - 18 + Math.sin(ang) * 8 - 8, x + Math.cos(ang) * 26, y - 18 + Math.sin(ang) * 15); ctx.quadraticCurveTo(x + Math.cos(ang) * 14, y - 18 + Math.sin(ang) * 8, x, y - 18); ctx.fill();
  }
}

export function drawWorld(ctx, v, t) {
  // v: {x0,y0,x1,y1} visible rect in world units
  ctx.fillStyle = '#12141b'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  ctx.fillStyle = '#383c45'; ctx.fillRect(0, 0, WORLD, WORLD);
  // lane dashes
  ctx.strokeStyle = 'rgba(241,211,107,.55)'; ctx.lineWidth = 3; ctx.setLineDash([26, 22]);
  ctx.beginPath();
  for (let k = 0; k <= 5; k++) { ctx.moveTo(k * CELL, 0); ctx.lineTo(k * CELL, WORLD); ctx.moveTo(0, k * CELL); ctx.lineTo(WORLD, k * CELL); }
  ctx.stroke(); ctx.setLineDash([]);
  // crosswalks at interior intersections
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  for (let i = 1; i <= 4; i++) for (let j = 1; j <= 4; j++) {
    const cx = i * CELL, cy = j * CELL;
    if (cx < v.x0 - 80 || cx > v.x1 + 80 || cy < v.y0 - 80 || cy > v.y1 + 80) continue;
    for (let s = -40; s <= 40; s += 16) { ctx.fillRect(cx + s - 3, cy - 74, 6, 14); ctx.fillRect(cx + s - 3, cy + 60, 6, 14); ctx.fillRect(cx - 74, cy + s - 3, 14, 6); ctx.fillRect(cx + 60, cy + s - 3, 14, 6); }
  }
  for (const b of blocks) {
    if (b.x + BLOCK < v.x0 - 30 || b.x > v.x1 + 30 || b.y + BLOCK < v.y0 - 30 || b.y > v.y1 + 30) continue;
    // sidewalk
    ctx.fillStyle = '#a0a2aa'; ctx.fillRect(b.x - 8, b.y - 8, BLOCK + 16, BLOCK + 16);
    ctx.fillStyle = '#8b8d95'; ctx.fillRect(b.x - 8, b.y + BLOCK + 4, BLOCK + 16, 4);
    if (b.park) {
      ctx.fillStyle = '#4f8a52'; ctx.fillRect(b.x, b.y, BLOCK, BLOCK);
      ctx.fillStyle = '#5a9a5c'; for (let s = 0; s < BLOCK; s += 40) ctx.fillRect(b.x, b.y + s, BLOCK, 20);
      if (b.i === 2 && b.j === 2) { // Kenny's basketball court
        ctx.fillStyle = '#c8793a'; ctx.fillRect(b.x + 38, b.y + 20, 124, 160);
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.strokeRect(b.x + 38, b.y + 20, 124, 160);
        ctx.beginPath(); ctx.moveTo(b.x + 38, b.y + 100); ctx.lineTo(b.x + 162, b.y + 100); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.x + 100, b.y + 100, 20, 0, 7); ctx.stroke();
        ctx.strokeRect(b.x + 72, b.y + 20, 56, 40); ctx.strokeRect(b.x + 72, b.y + 140, 56, 40);
        ctx.fillStyle = '#eee'; ctx.fillRect(b.x + 84, b.y + 14, 32, 5); ctx.fillRect(b.x + 84, b.y + 181, 32, 5);
        ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x + 100, b.y + 26, 7, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(b.x + 100, b.y + 174, 7, 0, 7); ctx.stroke();
      } else {
        palm(ctx, b.x + 40, b.y + 50, t); palm(ctx, b.x + 150, b.y + 70, t); palm(ctx, b.x + 70, b.y + 150, t);
        ctx.fillStyle = '#c9a36b'; ctx.fillRect(b.x + 88, b.y + 90, 24, 24);
      }
      continue;
    }
    // building: shadow, wall strip with windows, roof, details, roof sign
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(b.rx + 10, b.ry + 12, b.rw, b.rh + b.wh);
    ctx.fillStyle = b.wall; ctx.fillRect(b.rx, b.ry, b.rw, b.rh + b.wh);
    ctx.fillStyle = 'rgba(255,230,140,.85)';
    for (let wx = b.rx + 8; wx < b.rx + b.rw - 14; wx += 24) ctx.fillRect(wx, b.ry + b.rh + 4, 10, 6);
    ctx.fillStyle = b.col; ctx.fillRect(b.rx, b.ry, b.rw, b.rh);
    ctx.strokeStyle = b.edge; ctx.lineWidth = 4; ctx.strokeRect(b.rx + 2, b.ry + 2, b.rw - 4, b.rh - 4);
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    for (const a of b.ac) { ctx.fillRect(a[0], a[1], a[2], a[3]); }
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (const a of b.ac) { ctx.fillRect(a[0], a[1], a[2], 3); }
    ctx.save(); ctx.translate(b.rx + b.rw / 2, b.ry + b.rh - 34);
    ctx.font = '900 26px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillText(b.word, 1, 3); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(b.word, 0, 0); ctx.restore();
  }
  // world edge
  ctx.strokeStyle = 'rgba(255,210,90,.5)'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, WORLD, WORLD);
}
