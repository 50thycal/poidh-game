// The city: N x N blocks (7x7), roads between them, generated from a seed on every run (see newWorld).
// Buildings are extruded upward on screen: roof at (fx, fy-H), wall face between roof bottom and footprint bottom.
// Short buildings draw with the ground; TALL ones (H >= TALL_H) draw in a second pass over entities so they hide what's behind them.
export const N = 7, CELL = 320, WORLD = N * CELL, ROAD = 120, BLOCK = 200, TALL_H = 56;
const PALETTE = ['#e8845c', '#d9c26b', '#6fb5c9', '#b987c9', '#7bc08f', '#e06c78', '#8aa0d6', '#e3a35a', '#c9d0d8', '#a9795a', '#5f9e9a', '#d98cab', '#9bb04f', '#7a86a8'];
const POIDH_BLUE = '#2f7bff';
// district palettes: each district picks one of two sets per seed
const PALS = {
  downtown: [['#8aa0d6', '#7a86a8', '#c9d0d8', '#6fb5c9', '#5f9e9a', '#9aa8c4'], ['#9aa4b8', '#6e7c96', '#b9c4d6', '#7fa1b8', '#8a93a6', '#a8b4c8']],
  old: [['#e8845c', '#d98cab', '#e3a35a', '#a9795a', '#d9c26b', '#e06c78'], ['#c9a36b', '#b58b6a', '#d9b27a', '#a9795a', '#c98a5a', '#d4a373']],
  river: [['#6fb5c9', '#7bc08f', '#b987c9', '#d98cab', '#9bb04f', '#8aa0d6'], ['#7fd1b9', '#a7d676', '#e6a6c8', '#8fb8e8', '#f0c27a', '#b6a3e6']],
};
const ROADS = ['#383c45', '#3a4048', '#3e3b46', '#363f40'];
const CORR = 56; // corridor width
export const THEME = { road: ROADS[0] };
// river runs along one E-W road line, crossed by bridges at some of the N-S avenues
export const RIVER = { row: 3, y0: 0, y1: 0, bridges: [] };
export const ROUND = { x: 0, y: 0, r: 30 }; // roundabout island at one intersection
export const CENTER = { x: 0, y: 0 }; // the hoop court; Kenny starts here

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rand = rng(2026);
const shade = (hex, m) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * m))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const hs = (a, b) => ((a * 73856093) ^ (b * 19349663)) >>> 0;

// These arrays/objects are exported live bindings that other modules hold on to: they are refilled IN PLACE on every new world.
export const blocks = [];
export const corridors = []; // tunnel/alley rects (enemies never spawn here)
export const solids = [];
export const spots = [];
const bld = [];   // all buildings, sorted back-to-front by footprint bottom
export const tall = [];
export let seed = 0;

function addBuilding(fx, fy, fw, fd, H, col, kind, opts) {
  const b = { fx, fy, fw, fd, H, col, kind: kind || 'std', wall: shade(col, 0.6), edge: shade(col, 0.82), seed: (rand() * 1e6) | 0, roof: (rand() * 6) | 0 };
  if (b.roof === 2 && (fw < 70 || fd < 60)) b.roof = 0;
  b.ac = [];
  for (let n = 0; n < 3; n++) b.ac.push([10 + rand() * Math.max(4, fw - 50), 10 + rand() * Math.max(4, fd - 44), 16 + rand() * 14, 12 + rand() * 10]);
  b.tall = H >= TALL_H;
  bld.push(b); if (b.tall) tall.push(b);
  if (opts && opts.tunnel) { // two wall segments with a corridor between them
    const t = opts.tunnel; b.tunnel = t;
    solids.push({ x: fx, y: fy, w: t.c - t.hw - fx, h: fd }, { x: t.c + t.hw, y: fy, w: fx + fw - (t.c + t.hw), h: fd });
    corridors.push({ x: t.c - t.hw, y: fy, w: t.hw * 2, h: fd });
  } else solids.push({ x: fx, y: fy, w: fw, h: fd });
  return b;
}
function pickH(fw, fd, allowTall, dist) {
  const r = rand();
  if (dist === 'old') return 12 + ((rand() * 3) | 0) * 3;
  if (allowTall && r < (dist === 'downtown' ? 0.5 : 0.2) && fw >= 76 && fd >= 70) return 76 + ((rand() * (dist === 'downtown' ? 6 : 4)) | 0) * 12;
  if (r < 0.5) return 22 + ((rand() * 3) | 0) * 6;
  return 12 + ((rand() * 2) | 0) * 2;
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

function build(sd) {
  rand = rng(sd);
  blocks.length = 0; corridors.length = 0; solids.length = 0; spots.length = 0; bld.length = 0; tall.length = 0;
  THEME.road = ROADS[(rand() * ROADS.length) | 0];
  // --- river: one E-W road line (not hugging the edge), bridges at a random subset of the avenues (always >= 3, never all clustered)
  const row = 2 + ((rand() * (N - 3)) | 0); // road line 2..N-2
  RIVER.row = row; RIVER.y0 = row * CELL - ROAD / 2; RIVER.y1 = row * CELL + ROAD / 2;
  { const av = shuffle([1, 2, 3, 4, 5, 6]), nb = 3 + ((rand() * 3) | 0); RIVER.bridges = av.slice(0, nb).sort((a, b) => a - b).map((k) => k * CELL); }
  const wet = (j) => j === row - 1 || j === row; // block rows touching the river
  // --- landmarks on distinct blocks: the hoop court stays in the middle ring, the rest anywhere
  const taken = new Set(), key = (i, j) => i + ',' + j, kinds = new Map();
  const free = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) free.push([i, j]);
  const midRing = shuffle(free.filter(([i, j]) => i >= 2 && i <= N - 3 && j >= 2 && j <= N - 3 && !wet(j)));
  const court = midRing[0]; kinds.set(key(...court), 'court'); taken.add(key(...court));
  const rest = shuffle(free.filter(([i, j]) => !taken.has(key(i, j))));
  for (const kd of ['plaza', 'stadium', 'trees', 'trees', 'tower', 'camera']) { const c = rest.shift(); kinds.set(key(...c), kd); taken.add(key(...c)); }
  // --- tunnels / alleys on plain blocks away from the river rows (their exits would face water)
  const plain = shuffle(free.filter(([i, j]) => !taken.has(key(i, j)) && !wet(j)));
  const TUN = new Set(), ALL = new Map();
  for (let n = 0; n < 6 && plain.length; n++) { const c = plain.shift(); TUN.add(key(...c)); }
  for (let n = 0; n < 5 && plain.length; n++) { const c = plain.shift(); ALL.set(key(...c), rand() < 0.5 ? 'v' : 'h'); }
  // --- districts: a tall cool downtown, a low warm old town, pastel riverside, a mixed rest
  const dc = court; let oc = shuffle(free.filter(([i, j]) => Math.hypot(i - dc[0], j - dc[1]) >= 3 && !wet(j))).shift() || [0, 0];
  const dtc = shuffle(free.filter(([i, j]) => Math.hypot(i - oc[0], j - oc[1]) >= 3.5 && !wet(j))).shift() || [N - 1, N - 1];
  const pal = { downtown: PALS.downtown[(rand() * 2) | 0], old: PALS.old[(rand() * 2) | 0], river: PALS.river[(rand() * 2) | 0] };
  const district = (i, j) => wet(j) ? 'river' : Math.hypot(i - dtc[0], j - dtc[1]) <= 2.2 ? 'downtown' : Math.hypot(i - oc[0], j - oc[1]) <= 2.1 ? 'old' : 'mix';
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const bx = i * CELL + (CELL - BLOCK) / 2, by = j * CELL + (CELL - BLOCK) / 2, k = key(i, j);
    const kind = kinds.get(k) || 'city';
    const b = { i, j, x: bx, y: by, kind, park: kind !== 'city' && kind !== 'tower' && kind !== 'camera' };
    blocks.push(b);
    const dist = district(i, j), pl = pal[dist] || PALETTE;
    if (kind === 'tower') addBuilding(bx + 38, by + 44, 124, 112, 132, POIDH_BLUE, 'tower');
    else if (kind === 'camera') addBuilding(bx + 48, by + 86, 104, 46, 62, '#c9cdd6', 'camera');
    else if (kind === 'plaza') solids.push({ x: bx + 76, y: by + 76, w: 48, h: 48 }); // fountain basin
    else if (kind === 'city') {
      const x0 = bx + 8 + rand() * 8, y0 = by + 6 + rand() * 8, x1 = bx + BLOCK - 8 - rand() * 8, y1 = by + BLOCK - 6 - rand() * 8;
      const lay = rand(), gap = 12, W = x1 - x0, D = y1 - y0;
      const put = (x, y, w, d, flat) => { const col = pl[(rand() * pl.length) | 0]; const bb = addBuilding(x, y, w, d, pickH(w, d, !flat, dist), col); if (dist === 'old' && rand() < 0.6) bb.roof = 1; };
      if (TUN.has(k)) { // one tall building, N-S corridor straight through it
        const c = bx + BLOCK / 2; b.tunnelAt = c;
        addBuilding(bx + 10, by + 10, BLOCK - 20, BLOCK - 20, 76 + ((rand() * 3) | 0) * 12, pl[(rand() * pl.length) | 0], 'std', { tunnel: { c, hw: CORR / 2 } });
      } else if (ALL.has(k)) { // two low buildings with an alley between them
        const ax = ALL.get(k); b.alley = { axis: ax };
        if (ax === 'v') { const c = bx + BLOCK / 2; put(x0, y0, c - CORR / 2 - x0, D, true); put(c + CORR / 2, y0, x1 - c - CORR / 2, D, true); corridors.push({ x: c - CORR / 2, y: by, w: CORR, h: BLOCK }); }
        else { const c = by + BLOCK / 2; put(x0, y0, W, c - CORR / 2 - y0, true); put(x0, c + CORR / 2, W, y1 - c - CORR / 2, true); corridors.push({ x: bx, y: c - CORR / 2, w: BLOCK, h: CORR }); }
      } else if (lay < 0.3) put(x0, y0, W, D);
      else if (lay < 0.65) { const s = W * (0.38 + rand() * 0.24); put(x0, y0, s - gap / 2, D); put(x0 + s + gap / 2, y0, W - s - gap / 2, D * (0.7 + rand() * 0.3)); }
      else if (lay < 0.85) { const s = D * (0.4 + rand() * 0.2); put(x0, y0, W, s - gap / 2); put(x0 + W * rand() * 0.25, y0 + s + gap / 2, W * (0.7 + rand() * 0.3), D - s - gap / 2); }
      else { const sx = W * (0.4 + rand() * 0.2), sy = D * (0.4 + rand() * 0.2); put(x0, y0, sx - gap / 2, sy - gap / 2); put(x0 + sx + gap / 2, y0, W - sx - gap / 2, sy - gap / 2); put(x0, y0 + sy + gap / 2, W * 0.5 - gap / 2, D - sy - gap / 2); put(x0 + W * 0.5 + gap / 2, y0 + sy + gap / 2, W * 0.5 - gap / 2, D - sy - gap / 2); }
    }
  }
  // helipads: exactly two on the whole map, on large tall roofs far apart
  for (const b of bld) if (b.roof === 2) b.roof = 0;
  { const c = tall.filter((b) => b.kind === 'std' && b.fw >= 76 && b.fd >= 60 && !b.tunnel); let best = null, bd = -1;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const d = Math.hypot(c[i].fx - c[j].fx, c[i].fy - c[j].fy); if (d > bd) { bd = d; best = [c[i], c[j]]; } }
    if (best) best.forEach((b) => { b.roof = 2; }); }
  // river segments (solid) between the bridges
  { let x = 0; for (const bx of [...RIVER.bridges, WORLD + ROAD / 2]) { const x1 = Math.min(WORLD, bx - ROAD / 2); if (x1 > x) solids.push({ x, y: RIVER.y0, w: x1 - x, h: RIVER.y1 - RIVER.y0 }); x = bx + ROAD / 2; } }
  // roundabout on an interior intersection that is not on the river line
  { const cand = []; for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) if (j !== row) cand.push([i, j]); const c = cand[(rand() * cand.length) | 0]; ROUND.x = c[0] * CELL; ROUND.y = c[1] * CELL; }
  solids.push({ x: ROUND.x - 22, y: ROUND.y - 22, w: 44, h: 44 });
  bld.sort((a, b) => (a.fy + a.fd) - (b.fy + b.fd));
  tall.sort((a, b) => (a.fy + a.fd) - (b.fy + b.fd));
  const cb = blocks.find((b) => b.kind === 'court'); CENTER.x = cb.x + BLOCK / 2; CENTER.y = cb.y + BLOCK / 2;
  // candidate pin spots: interior intersections, road midpoints, parks; never under a tall roof
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) addSpot(i * CELL, j * CELL);
  for (let i = 0; i < N; i++) for (let j = 1; j < N; j++) { addSpot(i * CELL + CELL / 2, j * CELL); addSpot(j * CELL, i * CELL + CELL / 2); }
  for (const b of blocks) {
    if (b.kind === 'stadium' || b.kind === 'trees') addSpot(b.x + BLOCK / 2, b.y + BLOCK / 2);
    if (b.kind === 'plaza') { addSpot(b.x + 36, b.y + 36); addSpot(b.x + 164, b.y + 164); }
  }
}
const hiddenSpot = (x, y) => tall.some((b) => x > b.fx - 46 && x < b.fx + b.fw + 46 && y > b.fy - b.H - 46 && y < b.fy + b.fd + 20);
const onWater = (x, y) => y > RIVER.y0 - 10 && y < RIVER.y1 + 10 && !RIVER.bridges.some((b) => Math.abs(x - b) < ROAD / 2);
const addSpot = (x, y) => { if (!hiddenSpot(x, y) && !onWater(x, y) && Math.hypot(x - ROUND.x, y - ROUND.y) > 70 && !inSolid(x, y, 24)) spots.push({ x, y }); };

// Reachability check on a coarse grid: Kenny (r=14 + margin) must be able to walk from the start to every pin spot, and almost
// every open cell has to be reachable (no walled-in pockets that enemies or drops could land in).
function valid() {
  const S = 16, G = WORLD / S, ok = new Uint8Array(G * G);
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) ok[gy * G + gx] = inSolid(gx * S + S / 2, gy * S + S / 2, 17) ? 0 : 1;
  const cell = (x, y) => Math.max(0, Math.min(G - 1, (y / S) | 0)) * G + Math.max(0, Math.min(G - 1, (x / S) | 0));
  const sx = CENTER.x, sy = CENTER.y + 40, start = cell(sx, sy);
  if (!ok[start] || inSolid(sx, sy, 30)) return false;
  const seen = new Uint8Array(G * G), q = [start]; seen[start] = 1; let n = 0;
  while (q.length) {
    const c = q.pop(); n++; const x = c % G, y = (c / G) | 0;
    if (x > 0 && ok[c - 1] && !seen[c - 1]) { seen[c - 1] = 1; q.push(c - 1); }
    if (x < G - 1 && ok[c + 1] && !seen[c + 1]) { seen[c + 1] = 1; q.push(c + 1); }
    if (y > 0 && ok[c - G] && !seen[c - G]) { seen[c - G] = 1; q.push(c - G); }
    if (y < G - 1 && ok[c + G] && !seen[c + G]) { seen[c + G] = 1; q.push(c + G); }
  }
  let open = 0; for (let i = 0; i < ok.length; i++) open += ok[i];
  if (n < open * 0.985) return false;
  if (spots.length < 50) return false;
  for (const s of spots) if (!seen[cell(s.x, s.y)]) return false;
  // both ends of every tunnel and alley must be open to the road
  for (const c of corridors) { const m = c.w < c.h ? [[c.x + c.w / 2, c.y - 24], [c.x + c.w / 2, c.y + c.h + 24]] : [[c.x - 24, c.y + c.h / 2], [c.x + c.w + 24, c.y + c.h / 2]]; for (const [x, y] of m) if (!seen[cell(x, y)]) return false; }
  return true;
}
// Build a fresh city from a seed; if it fails validation, try the next seed. Returns the seed that was used.
export function newWorld(want) {
  let sd = (want === undefined ? (Math.random() * 4294967296) : want) >>> 0, tries = 0;
  for (; tries < 40; tries++, sd = (sd + 1) >>> 0) { build(sd); if (valid()) break; }
  seed = sd; newWorld.tries = tries + 1; return sd;
}
newWorld(2026);

export function inCorridor(x, y, m = 0) { for (const c of corridors) if (x > c.x - m && x < c.x + c.w + m && y > c.y - m && y < c.y + c.h + m) return true; return false; }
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

// Is a point behind (1) or in front of (2) a tall building whose drawn area covers it? 0 = clear.
export function tallState(x, y, hw = 22, up = 52) {
  let st = 0;
  for (const b of tall) {
    if (x + hw < b.fx || x - hw > b.fx + b.fw || y + 14 < b.fy - b.H || y - up > b.fy + b.fd) continue;
    st = y >= b.fy + b.fd ? Math.max(st, 2) : 1;
    if (st === 1) return 1;
  }
  return st;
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
function tree(ctx, x, y, r, seed) {
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + r * 0.6, r, r * 0.55, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5b3d22'; ctx.fillRect(x - 2.5, y - 4, 5, r * 0.9);
  ctx.fillStyle = seed & 1 ? '#2b7d3c' : '#35904a'; ctx.beginPath(); ctx.arc(x, y - r * 0.5, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.8, r * 0.5, 0, 7); ctx.fill();
}

function drawWindows(ctx, b) {
  const wy0 = b.fy - b.H + b.fd, wh = b.H;
  ctx.fillStyle = 'rgba(20,24,40,.55)'; ctx.beginPath(); const lit = new Path2D();
  const rows = wh < 24 ? [wy0 + wh / 2 - 3] : null;
  const pushRow = (wy, ri) => {
    for (let wx = b.fx + 7, ci = 0; wx < b.fx + b.fw - 12; wx += 16, ci++) {
      if (hs(ri + b.seed, ci * 7 + b.seed) % 5 < 2) lit.rect(wx, wy, 8, 7); else ctx.rect(wx, wy, 8, 7);
    }
  };
  if (rows) pushRow(rows[0], 0); else for (let wy = wy0 + 7, ri = 0; wy + 7 <= wy0 + wh - 4; wy += 14, ri++) pushRow(wy, ri);
  ctx.fill(); ctx.fillStyle = 'rgba(255,226,130,.92)'; ctx.fill(lit);
}

function drawRoofDetails(ctx, b, ry, t) {
  const rx = b.fx, rw = b.fw, rh = b.fd;
  switch (b.roof) {
    case 0: // AC units
      ctx.fillStyle = 'rgba(0,0,0,.16)'; for (const a of b.ac) ctx.fillRect(rx + a[0], ry + a[1], a[2], a[3]);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; for (const a of b.ac) ctx.fillRect(rx + a[0], ry + a[1], a[2], 3); break;
    case 1: // ridged roof
      ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let y = ry + 12; y < ry + rh - 6; y += 12) { ctx.moveTo(rx + 8, y); ctx.lineTo(rx + rw - 8, y); } ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(rx + 8, ry + rh / 2 - 2, rw - 16, 4); break;
    case 2: { // helipad
      const cx = rx + rw / 2, cy = ry + rh / 2, r = Math.min(rw, rh) * 0.3;
      ctx.fillStyle = 'rgba(30,34,44,.55)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `900 ${r}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('H', cx, cy + 1); break; }
    case 3: { // water tank
      const cx = rx + rw * 0.65, cy = ry + rh * 0.45;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(cx + 5, cy + 6, 13, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#a98560'; ctx.beginPath(); ctx.arc(cx - 2, cy - 2, 8, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(rx + 14, ry + 14, 22, 14); break; }
    case 4: // solar panels
      ctx.fillStyle = '#26406b'; ctx.strokeStyle = '#9fb7e0'; ctx.lineWidth = 1.5;
      for (let x = rx + 12; x + 26 < rx + rw - 8; x += 32) for (let y = ry + 14; y + 18 < ry + rh - 8; y += 26) { ctx.fillRect(x, y, 26, 18); ctx.strokeRect(x, y, 26, 18); } break;
    default: // roof garden
      ctx.fillStyle = 'rgba(70,150,80,.85)'; ctx.fillRect(rx + 10, ry + 10, rw - 20, rh - 20);
      ctx.fillStyle = '#2b7d3c'; for (let n = 0; n < 6; n++) { const px = rx + 22 + (hs(n, b.seed) % 100) / 100 * (rw - 44), py = ry + 20 + (hs(b.seed, n) % 100) / 100 * (rh - 40); ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); }
  }
}

function drawBuilding(ctx, b, t) {
  const ry = b.fy - b.H, wy = ry + b.fd;
  ctx.fillStyle = b.wall; ctx.fillRect(b.fx, wy, b.fw, b.H);
  if (b.H > 20) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(b.fx, b.fy + b.fd - 6, b.fw, 6); } // ground shade
  if (b.kind === 'camera') return drawCameraBld(ctx, b, ry, wy, t);
  drawWindows(ctx, b);
  if (b.tunnel) { // arched tunnel mouth in the front wall, lit exit glowing at the far end
    const cx = b.tunnel.c, hw = b.tunnel.hw, base = b.fy + b.fd, ah = 36;
    ctx.fillStyle = '#05060b'; ctx.beginPath(); ctx.moveTo(cx - hw, base); ctx.lineTo(cx - hw, base - ah); ctx.arc(cx, base - ah, hw, Math.PI, 0); ctx.lineTo(cx + hw, base); ctx.closePath(); ctx.fill();
    const gl = ctx.createLinearGradient(0, base, 0, base - ah - hw); gl.addColorStop(0, 'rgba(255,214,120,0)'); gl.addColorStop(0.55, 'rgba(255,214,120,.12)'); gl.addColorStop(1, 'rgba(255,232,168,.85)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(cx - hw + 4, base); ctx.lineTo(cx - hw + 4, base - ah); ctx.arc(cx, base - ah, hw - 4, Math.PI, 0); ctx.lineTo(cx + hw - 4, base); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d6d9e2'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - hw - 2, base); ctx.lineTo(cx - hw - 2, base - ah); ctx.arc(cx, base - ah, hw + 2, Math.PI, 0); ctx.lineTo(cx + hw + 2, base); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 4 + b.seed) > 0 ? '#ffe27a' : '#a8883a'; ctx.beginPath(); ctx.arc(cx - hw - 8, base - ah - 4, 3, 0, 7); ctx.arc(cx + hw + 8, base - ah - 4, 3, 0, 7); ctx.fill();
  } else if (b.tall) { // door
    ctx.fillStyle = 'rgba(15,18,28,.8)'; ctx.fillRect(b.fx + b.fw / 2 - 9, b.fy + b.fd - 16, 18, 16);
  }
  ctx.fillStyle = b.col; ctx.fillRect(b.fx, ry, b.fw, b.fd);
  ctx.strokeStyle = b.edge; ctx.lineWidth = 4; ctx.strokeRect(b.fx + 2, ry + 2, b.fw - 4, b.fd - 4);
  if (b.kind === 'tower') {
    ctx.fillStyle = '#5c9bff'; ctx.fillRect(b.fx + 14, ry + 14, b.fw - 28, b.fd - 28);
    ctx.fillStyle = '#9cc2ff'; ctx.fillRect(b.fx + 30, ry + 30, b.fw - 60, b.fd - 60);
    const cx = b.fx + b.fw / 2, cy = ry + b.fd / 2;
    ctx.fillStyle = '#10131c'; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill();
    ctx.fillStyle = '#2fc9d9'; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - 7, cy - 8, 6, 5);
  } else {
    if (b.tall) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(b.fx + 12, ry + 12, b.fw - 24, b.fd - 24); }
    drawRoofDetails(ctx, b, ry, t);
  }
  if (b.tall) { // antenna + blinking light
    const ax = b.fx + b.fw * 0.78, ay = ry + 14;
    ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 26); ctx.stroke();
    ctx.fillStyle = ((t * 1.6 + b.seed) % 2) < 1 ? '#ff4b4b' : '#661d1d'; ctx.beginPath(); ctx.arc(ax, ay - 27, 3.2, 0, 7); ctx.fill();
  }
}

function drawCameraBld(ctx, b, ry, wy, t) {
  const cx = b.fx + b.fw / 2, ly = wy + b.H / 2 + 2;
  ctx.fillStyle = '#3a3f4b'; ctx.fillRect(b.fx, wy, b.fw, b.H);
  ctx.fillStyle = '#c9cdd6'; ctx.fillRect(b.fx, wy, b.fw, 8); ctx.fillStyle = '#8b909c'; ctx.fillRect(b.fx, wy + 8, b.fw, 3);
  ctx.fillStyle = '#10131c'; ctx.beginPath(); ctx.arc(cx, ly, 25, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a3040'; ctx.beginPath(); ctx.arc(cx, ly, 20, 0, 7); ctx.fill();
  ctx.fillStyle = '#2fc9d9'; ctx.beginPath(); ctx.arc(cx, ly, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(cx - 7, ly - 8, 6, 5);
  ctx.fillStyle = Math.sin(t * 3) > 0 ? '#ff4b4b' : '#7a2a2a'; ctx.beginPath(); ctx.arc(b.fx + b.fw - 12, wy + 22, 4, 0, 7); ctx.fill(); // recording dot
  ctx.fillStyle = '#ffe27a'; ctx.fillRect(b.fx + 10, wy + 18, 14, 8); // flash window
  ctx.fillStyle = '#d9dde6'; ctx.fillRect(b.fx, ry, b.fw, b.fd); // camera top
  ctx.strokeStyle = '#8b909c'; ctx.lineWidth = 3; ctx.strokeRect(b.fx + 1.5, ry + 1.5, b.fw - 3, b.fd - 3);
  ctx.fillStyle = '#aeb3bf'; ctx.fillRect(cx - 18, ry + 8, 36, 14); // viewfinder hump
  ctx.fillStyle = '#ff4b4b'; ctx.beginPath(); ctx.arc(b.fx + b.fw - 18, ry + b.fd / 2, 7, 0, 7); ctx.fill(); // shutter button
  ctx.fillStyle = '#ffffff55'; ctx.fillRect(b.fx + 10, ry + b.fd - 12, 30, 4);
}

function drawBlockGround(ctx, b, t) {
  ctx.fillStyle = '#a0a2aa'; ctx.fillRect(b.x - 8, b.y - 8, BLOCK + 16, BLOCK + 16);
  ctx.fillStyle = '#8b8d95'; ctx.fillRect(b.x - 8, b.y + BLOCK + 4, BLOCK + 16, 4);
  const x = b.x, y = b.y;
  switch (b.kind) {
    case 'court': {
      ctx.fillStyle = '#4f8a52'; ctx.fillRect(x, y, BLOCK, BLOCK);
      ctx.fillStyle = '#5a9a5c'; for (let s = 0; s < BLOCK; s += 40) ctx.fillRect(x, y + s, BLOCK, 20);
      ctx.fillStyle = '#c8793a'; ctx.fillRect(x + 38, y + 20, 124, 160);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 38, y + 20, 124, 160);
      ctx.beginPath(); ctx.moveTo(x + 38, y + 100); ctx.lineTo(x + 162, y + 100); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 100, y + 100, 20, 0, 7); ctx.stroke();
      ctx.strokeRect(x + 72, y + 20, 56, 40); ctx.strokeRect(x + 72, y + 140, 56, 40);
      ctx.fillStyle = '#eee'; ctx.fillRect(x + 84, y + 14, 32, 5); ctx.fillRect(x + 84, y + 181, 32, 5);
      ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 100, y + 26, 7, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 100, y + 174, 7, 0, 7); ctx.stroke();
      break; }
    case 'plaza': {
      ctx.fillStyle = '#d8cfc0'; ctx.fillRect(x, y, BLOCK, BLOCK);
      ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let s = 0; s <= BLOCK; s += 25) { ctx.moveTo(x + s, y); ctx.lineTo(x + s, y + BLOCK); ctx.moveTo(x, y + s); ctx.lineTo(x + BLOCK, y + s); } ctx.stroke();
      const cx = x + 100, cy = y + 100;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(cx + 4, cy + 5, 52, 0, 7); ctx.fill();
      ctx.fillStyle = '#9a9aa5'; ctx.beginPath(); ctx.arc(cx, cy, 50, 0, 7); ctx.fill();
      ctx.fillStyle = '#4fb4e6'; ctx.beginPath(); ctx.arc(cx, cy, 43, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const r = 12 + ((t * 14 + k * 10) % 30); ctx.globalAlpha = 1 - r / 42; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c9ccd6'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(cx, cy - 2 + Math.sin(t * 4) * 1.5, 5, 0, 7); ctx.fill();
      palm(ctx, x + 22, y + 28, t); palm(ctx, x + 178, y + 28, t); palm(ctx, x + 22, y + 176, t); palm(ctx, x + 178, y + 176, t);
      ctx.fillStyle = '#7a5230'; for (const [bx, by2] of [[x + 70, y + 20], [x + 110, y + 20], [x + 70, y + 172], [x + 110, y + 172]]) ctx.fillRect(bx, by2, 22, 7);
      break; }
    case 'stadium': {
      ctx.fillStyle = '#6e7280'; ctx.beginPath(); ctx.roundRect(x, y, BLOCK, BLOCK, 46); ctx.fill();
      ctx.fillStyle = '#c43d4b'; ctx.beginPath(); ctx.roundRect(x + 7, y + 7, BLOCK - 14, BLOCK - 14, 40); ctx.fill();
      ctx.fillStyle = '#e8e1d0'; ctx.beginPath(); ctx.roundRect(x + 18, y + 18, BLOCK - 36, BLOCK - 36, 32); ctx.fill();
      ctx.fillStyle = '#c4574a'; ctx.beginPath(); ctx.roundRect(x + 24, y + 24, BLOCK - 48, BLOCK - 48, 28); ctx.fill();
      ctx.fillStyle = '#3f9a52'; ctx.beginPath(); ctx.roundRect(x + 34, y + 34, BLOCK - 68, BLOCK - 68, 22); ctx.fill();
      ctx.fillStyle = '#4aab5e'; for (let s = 34; s < BLOCK - 34; s += 24) ctx.fillRect(x + 34, y + s, BLOCK - 68, 12);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.strokeRect(x + 42, y + 42, BLOCK - 84, BLOCK - 84);
      ctx.beginPath(); ctx.moveTo(x + 42, y + 100); ctx.lineTo(x + BLOCK - 42, y + 100); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 100, y + 100, 17, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff6b0'; for (const [lx, ly] of [[x + 12, y + 12], [x + BLOCK - 12, y + 12], [x + 12, y + BLOCK - 12], [x + BLOCK - 12, y + BLOCK - 12]]) { ctx.beginPath(); ctx.arc(lx, ly, 5, 0, 7); ctx.fill(); }
      break; }
    case 'trees': {
      ctx.fillStyle = '#4f8a52'; ctx.fillRect(x, y, BLOCK, BLOCK);
      ctx.fillStyle = '#5a9a5c'; for (let s = 0; s < BLOCK; s += 40) ctx.fillRect(x, y + s, BLOCK, 20);
      ctx.fillStyle = '#c9a36b'; ctx.fillRect(x + 92, y, 16, BLOCK); ctx.fillRect(x, y + 92, BLOCK, 16);
      ctx.fillStyle = '#4fb4e6'; ctx.beginPath(); ctx.ellipse(x + 150, y + 150, 24, 17, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#9ad7f5'; ctx.lineWidth = 2; ctx.stroke();
      for (const [tx, ty, r, sd] of [[x + 34, y + 40, 20, 1], [x + 70, y + 66, 15, 2], [x + 150, y + 38, 21, 3], [x + 176, y + 70, 14, 4], [x + 38, y + 150, 19, 5], [x + 74, y + 174, 15, 6], [x + 122, y + 176, 16, 7], [x + 24, y + 96, 12, 8]]) tree(ctx, tx, ty, r, sd);
      break; }
    case 'camera': {
      ctx.fillStyle = '#d8cfc0'; ctx.fillRect(x, y, BLOCK, BLOCK);
      ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let s = 0; s <= BLOCK; s += 25) { ctx.moveTo(x + s, y); ctx.lineTo(x + s, y + BLOCK); ctx.moveTo(x, y + s); ctx.lineTo(x + BLOCK, y + s); } ctx.stroke();
      ctx.fillStyle = '#7bb6e0'; ctx.fillRect(x + 8, y + 150, 184, 6); // stone step
      break; }
    case 'tower': { ctx.fillStyle = '#9aa0ac'; ctx.fillRect(x, y, BLOCK, BLOCK); ctx.fillStyle = '#7f8590'; ctx.fillRect(x + 30, y + 36, 140, 130); break; }
    default: {
      ctx.fillStyle = '#8f9199'; ctx.fillRect(x, y, BLOCK, BLOCK);
      if (b.alley) { // alleys read as plain, slightly darker gaps between buildings (no markers)
        const c = 100, hw = CORR / 2; ctx.fillStyle = '#7b7d85';
        if (b.alley.axis === 'v') ctx.fillRect(x + c - hw, y, hw * 2, BLOCK); else ctx.fillRect(x, y + c - hw, BLOCK, hw * 2);
      }
    }
  }
}

function drawRiver(ctx, v, t) {
  const { y0, y1, bridges } = RIVER, h = y1 - y0;
  if (v.y1 < y0 - 20 || v.y0 > y1 + 20) return;
  ctx.fillStyle = '#1f5f93'; ctx.fillRect(0, y0, WORLD, h);
  ctx.fillStyle = '#2d7fbb'; ctx.fillRect(0, y0 + 8, WORLD, h - 16);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let r = 0; r < 4; r++) for (let x = ((t * 22 + r * 37) % 60) - 60; x < WORLD; x += 60) { const yy = y0 + 20 + r * 26 + Math.sin(x * 0.05 + t * 2) * 2; ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + 8, yy - 4, x + 16, yy); }
  ctx.stroke();
  ctx.fillStyle = '#a7aab3'; ctx.fillRect(0, y0 - 6, WORLD, 6); ctx.fillRect(0, y1, WORLD, 6); // stone embankment
  for (const bx of bridges) { // bridges: deck with rails
    ctx.fillStyle = '#4b505b'; ctx.fillRect(bx - ROAD / 2, y0 - 6, ROAD, h + 12);
    ctx.strokeStyle = 'rgba(241,211,107,.55)'; ctx.lineWidth = 3; ctx.setLineDash([26, 22]); ctx.beginPath(); ctx.moveTo(bx, y0 - 6); ctx.lineTo(bx, y1 + 6); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#c9ccd6'; ctx.fillRect(bx - ROAD / 2 - 5, y0 - 6, 5, h + 12); ctx.fillRect(bx + ROAD / 2, y0 - 6, 5, h + 12);
    ctx.fillStyle = '#8b909c'; for (let y = y0; y < y1; y += 20) { ctx.fillRect(bx - ROAD / 2 - 6, y, 7, 4); ctx.fillRect(bx + ROAD / 2 - 1, y, 7, 4); }
  }
}
function drawRoundabout(ctx, t) {
  const { x, y, r } = ROUND;
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 24, 0, 7); ctx.stroke(); // static ring (dashed/moving styling is reserved for bounty zones)
  ctx.fillStyle = '#9a9aa5'; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#4f9a52'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  tree(ctx, x - 6, y + 4, 12, 1); tree(ctx, x + 8, y + 2, 9, 2);
}
const inView = (v, x0, y0, x1, y1) => !(x1 < v.x0 || x0 > v.x1 || y1 < v.y0 || y0 > v.y1);

const DIM = 'rgba(8,10,20,.42)';
// The city repeats beyond the playable square (dimmed), so the screen never shows a black void.
function tiles(v, fn) {
  for (let ty = -1; ty <= 1; ty++) for (let tx = -1; tx <= 1; tx++) {
    const ox = tx * WORLD, oy = ty * WORLD;
    if (v.x1 < ox - 40 || v.x0 > ox + WORLD + 40 || v.y1 < oy - 90 || v.y0 > oy + WORLD + 40) continue;
    fn(ox, oy, tx !== 0 || ty !== 0, { x0: v.x0 - ox, y0: v.y0 - oy, x1: v.x1 - ox, y1: v.y1 - oy });
  }
}
export function drawWorld(ctx, v, t) {
  ctx.fillStyle = '#12141b'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  tiles(v, (ox, oy, off, tv) => { ctx.save(); ctx.translate(ox, oy); drawTile(ctx, tv, t, off); ctx.restore(); });
}
function drawTile(ctx, v, t, off) {
  ctx.fillStyle = THEME.road; ctx.fillRect(0, 0, WORLD, WORLD);
  // lane dashes
  ctx.strokeStyle = 'rgba(241,211,107,.55)'; ctx.lineWidth = 3; ctx.setLineDash([26, 22]);
  ctx.beginPath();
  for (let k = 0; k <= N; k++) { ctx.moveTo(k * CELL, 0); ctx.lineTo(k * CELL, WORLD); ctx.moveTo(0, k * CELL); ctx.lineTo(WORLD, k * CELL); }
  ctx.stroke(); ctx.setLineDash([]);
  // crosswalks at interior intersections
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
    const cx = i * CELL, cy = j * CELL;
    if (cx < v.x0 - 80 || cx > v.x1 + 80 || cy < v.y0 - 80 || cy > v.y1 + 80) continue;
    for (let s = -40; s <= 40; s += 16) { ctx.fillRect(cx + s - 3, cy - 74, 6, 14); ctx.fillRect(cx + s - 3, cy + 60, 6, 14); ctx.fillRect(cx - 74, cy + s - 3, 14, 6); ctx.fillRect(cx + 60, cy + s - 3, 14, 6); }
  }
  drawRiver(ctx, v, t);
  for (const b of blocks) if (inView(v, b.x - 30, b.y - 30, b.x + BLOCK + 30, b.y + BLOCK + 30)) drawBlockGround(ctx, b, t);
  drawRoundabout(ctx, t);
  if (off) { ctx.fillStyle = DIM; ctx.fillRect(0, 0, WORLD, WORLD); }
  // shadows (all buildings), then short buildings back-to-front
  ctx.fillStyle = 'rgba(0,0,0,.26)';
  for (const b of bld) if (inView(v, b.fx, b.fy - b.H, b.fx + b.fw + 60, b.fy + b.fd + 40)) ctx.fillRect(b.fx + 8, b.fy + 10, b.fw + Math.min(36, b.H * 0.3), b.fd + Math.min(24, b.H * 0.2));
  for (const b of bld) if (!b.tall && inView(v, b.fx, b.fy - b.H, b.fx + b.fw, b.fy + b.fd)) { drawBuilding(ctx, b, t); if (off) { ctx.fillStyle = DIM; ctx.fillRect(b.fx, b.fy - b.H, b.fw, b.fd + b.H); } }
  if (!off) { ctx.strokeStyle = 'rgba(255,210,90,.5)'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, WORLD, WORLD); } // playable edge
}

// Second pass, drawn over entities: tall buildings hide whatever is behind them.
export function drawTall(ctx, v, t) {
  tiles(v, (ox, oy, off, tv) => {
    ctx.save(); ctx.translate(ox, oy);
    for (const b of tall) {
      if (!inView(tv, b.fx, b.fy - b.H - 30, b.fx + b.fw, b.fy + b.fd)) continue;
      drawBuilding(ctx, b, t);
      ctx.strokeStyle = 'rgba(8,10,18,.6)'; ctx.lineWidth = 2.5; ctx.strokeRect(b.fx, b.fy - b.H, b.fw, b.fd + b.H);
      if (off) { ctx.fillStyle = DIM; ctx.fillRect(b.fx, b.fy - b.H, b.fw, b.fd + b.H); }
    }
    ctx.restore();
  });
}
