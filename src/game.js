// Game rules: one loop. Drive -> enter bounty zone -> claim ring fills -> scammers swarm -> auto-attack -> cash out.
import { WORLD, CELL, CENTER, spots, inSolid, inCorridor, pushOut, RIVER, newWorld } from './world.js';
import { readAxis } from './input.js';
import { fx, emit, burst, floater, shake, hitstop, updateFx, resetFx } from './fx.js';
import { sfx } from './audio.js';
import { getBest, setBest, setTutSeen } from './store.js';
import { BOUNTIES } from './props.js';
import { ptLog, ptStart, ptClock, ptEnd } from './playtest.js';
ptClock(() => G.t);

export const ZONE_R = 95;
const RUN_TIME = 63, MAX_TIME = 90, CLAIM_BONUS = 4, DRAIN = 1.2, MAX_COMBO = 6; // shorter, tenser clock: less time per claim, drains a bit faster
const HEAT_T = 5, HEAT_STEP = 2.2; // combo cools: 5s after the last kill/claim, then one step every 2.2s
const DROPS = { coin: { col: '#ffd45a', w: 38 }, time: { col: '#3fe0d5', w: 38 }, turbo: { col: '#ff7a3a', w: 11 }, magnet: { col: '#d77dff', w: 8 }, shield: { col: '#7da8ff', w: 5 } }; // +4s TIME is now as common as coins
function dropKind(force = true) { if (force && !G.pickups.some((p) => p.kind === 'time') && Math.random() < 0.7) return 'time'; /* nearly always one time drop on the map */ let r = Math.random() * 100; for (const k in DROPS) { r -= DROPS[k].w; if (r <= 0) return k; } return 'coin'; }
function spawnDrop() {
  const s = pickSpot(MIN_ZONE_GAP * 0.55, 130, 1100);
  if (inCorridor(s.x, s.y, 30) || G.pins.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < ZONE_R + 60)) return;
  G.pickups.push({ x: s.x, y: s.y, kind: dropKind(), t: 0, life: 12 });
}
function grabDrop(p) {
  const k = G.kenny, kind = p.kind; ptLog('pk', kind);
  if (kind === 'coin') { const v = 120 * G.combo * mult(); G.score += v; heatKick(); floater(k.x, k.y - 50, '+' + v, '#ffd45a', 22); sfx.coin(); }
  else if (kind === 'turbo') { G.turboT = 5; floater(k.x, k.y - 50, 'TURBO!', '#ff9a3a', 22); sfx.turbo(); }
  else if (kind === 'magnet') { G.magnetT = 6; floater(k.x, k.y - 50, 'MAGNET!', '#e0a0ff', 22); sfx.magnet(); }
  else if (kind === 'time') { G.timeLeft = Math.min(MAX_TIME, G.timeLeft + 4); floater(k.x, k.y - 50, '+4s', '#3fe0d5', 22); sfx.timeUp(); }
  else { G.upg.shield = Math.min(3, G.upg.shield + 1); floater(k.x, k.y - 50, 'SHIELD!', '#8fd6ff', 22); sfx.shieldUp(); }
  fx.flashA = Math.max(fx.flashA, 0.15);
}
const ETYPES = {
  bot: { hp: 1, r: 14, spd: 78, w: 36, h: 38, col: '#9aa0a8' },
  scammer: { hp: 2, r: 15, spd: 118, w: 40, h: 42, col: '#6a47a8' },
  rug: { hp: 5, r: 25, spd: 56, w: 66, h: 62, col: '#b52b3a' },
};

function freshUpg() { return { rapid: 0, balls: 0, wide: 0, speed: 0, freeze: 0, shield: 0, shieldN: 0, timeN: 0 }; } // all are levels 0..UP_MAX (shield = charges held, shieldN = level)
const UP_MAX = 3, MILESTONES = [3, 7, 12, 18, 25, 33, 42, 52]; // upgrade cards unlock at these claim counts
export const G = {
  state: 'title', t: 0, auto: false, cam: { x: CENTER.x, y: CENTER.y },
  kenny: null, puffs: [], pins: [], enemies: [], balls: [], pickups: [], turboT: 0, magnetT: 0, dropT: 1, upg: freshUpg(), comboT: 0, streak: 0, ev: null, evT: 26, lastEv: '', pick: null, pickIn: 0,
  timeLeft: RUN_TIME, score: 0, eth: 0, claims: 0, kills: 0, combo: 1, maxCombo: 1, hearts: 3, dying: 0,
  best: getBest(), newBest: false, grade: 'C', tut: null, paid: 1, spawnT: 1, trickleT: 4, flashCd: 0.5, ballCd: 0.9, activePin: null, onEnd: null,
};
const FIXED_SEED = (() => { try { const v = new URLSearchParams(location.search).get('seed'); return v === null ? undefined : Number(v) >>> 0; } catch (e) { return undefined; } })(); // ?seed=N pins the city (testing)
const axis = { x: 0, y: 0 };
let eid = 1;

export function newRun(seed, tutorial) {
  G.seed = newWorld(seed !== undefined ? seed : FIXED_SEED); // a brand-new random city every run
  Object.assign(G, {
    state: 'play', t: 0, timeLeft: RUN_TIME, score: 0, eth: 0, claims: 0, kills: 0, combo: 1, maxCombo: 1, hearts: 3, dying: 0,
    enemies: [], balls: [], pickups: [], pins: [], puffs: [], turboT: 0, magnetT: 0, dropT: 0.5, upg: freshUpg(), comboT: 0, streak: 0, ev: null, evT: 24 + Math.random() * 8, lastEv: '', pick: null, pickIn: 0, spawnT: 1.2, trickleT: 5, flashCd: 0.4, ballCd: 0.9,
    newBest: false, activePin: null, best: getBest(),
    paid: 1, tut: tutorial ? { step: 0, t: 0, d: 0, inZone: 0, px: 0, py: 0 } : null, // guided first run: 0 move, 1 drive to a zone, 2 stay inside, 3 watch out, 4 rules card (paused)
  });
  G.kenny = { x: CENTER.x, y: CENTER.y + 40, vx: 0, vy: 0, kx: 0, ky: 0, face: 1, anim: 0, hurtT: 0, flashT: 0, cheerT: 0, perf: null, perfT: 0, perfPin: null, inv: 0, sq: 0, dust: 0, r: 14 };
  G.cam.x = G.kenny.x; G.cam.y = G.kenny.y;
  resetFx(); ptStart(G.seed, !!tutorial); if (G.tut) { G.tut.px = G.kenny.x; G.tut.py = G.kenny.y; ptLog('tu', 0); }
  for (let i = 0; i < 4; i++) spawnPin(i === 0 ? 380 : 0); // 4 zones on the bigger 7x7 map
}

const MIN_ZONE_GAP = 2 * ZONE_R + CELL; // zone diameter + one full city block, centre to centre (edge gap >= 1 block)
function pickSpot(minPins, minKenny, maxKenny = 9999, extra = null) {
  const k = G.kenny;
  for (let tries = 0; tries < 80; tries++) {
    const s = spots[(Math.random() * spots.length) | 0];
    const dk = Math.hypot(s.x - k.x, s.y - k.y);
    if (dk < minKenny || dk > maxKenny) continue;
    if (G.pins.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < minPins)) continue;
    if (minPins > 0 && G.puffs.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < minPins)) continue;
    if (G.pickups.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < 200)) continue;
    return s;
  }
  let best = spots[0], bd = -1; // nothing fits: take the spot farthest from every live pin/puff
  for (const s of spots) { let m = 1e9; for (const p of G.pins) m = Math.min(m, Math.hypot(p.x - s.x, p.y - s.y)); for (const p of G.puffs) m = Math.min(m, Math.hypot(p.x - s.x, p.y - s.y)); if (m > bd) { bd = m; best = s; } }
  return minPins > 0 ? best : spots[(Math.random() * spots.length) | 0];
}
let bag = []; // shuffled bag: every type shows once before any repeats, and never one that is already live on the map
function pickBounty() {
  if (!bag.length) { bag = BOUNTIES.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  let i = bag.findIndex((b) => !G.pins.some((p) => p.kind === b[1])); if (i < 0) i = 0; return bag.splice(i, 1)[0];
}
function spawnPin(maxDist = 9999, viral = false) {
  const s = pickSpot(MIN_ZONE_GAP, 260, maxDist);
  G.pins.push({ x: s.x, y: s.y, value: 0.001 + Math.random() * 0.002, p: 0, ...(([title, kind]) => ({ title, kind }))(pickBounty()), t: Math.random() * 6, started: false, born: 0, age: 0, viral }); ptLog('zs', G.pins[G.pins.length - 1].kind, viral ? 1 : 0);
}

function enemySpawnAt(type, x, y) {
  const d = ETYPES[type];
  G.enemies.push({ id: eid++, type, x, y, hp: d.hp, r: d.r, spd: d.spd, kx: 0, ky: 0, stun: 0, flash: 0, ph: Math.random() * 6, t: 0, face: 1 });
}
function pickType() {
  const r = Math.random();
  if (G.claims >= 3 && r < 0.13) return 'rug';
  if (G.claims >= 1 && r < 0.42) return 'scammer';
  return 'bot';
}
function spawnAroundZone(pin, type) {
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * 6.283, d = ZONE_R + 50 + Math.random() * 50;
    const x = pin.x + Math.cos(a) * d, y = pin.y + Math.sin(a) * d;
    if (x < 20 || y < 20 || x > WORLD - 20 || y > WORLD - 20 || inSolid(x, y, 26) || inCorridor(x, y, 30)) continue;
    enemySpawnAt(type, x, y); burst(x, y, 6, 90, 0.4, 3, '#ff5a5a'); return;
  }
}

function hurt(from) {
  const k = G.kenny;
  if (k.inv > 0 || G.dying > 0) return;
  if (G.upg.shield > 0) { G.upg.shield--; ptLog('sh', G.upg.shield); k.inv = 1.1; shake(0.45); hitstop(0.05); sfx.shieldHit(); fx.flashA = Math.max(fx.flashA, 0.3); burst(k.x, k.y, 16, 240, 0.5, 4, '#8fd6ff'); floater(k.x, k.y - 44, 'SHIELD!', '#8fd6ff', 20); return; }
  for (const p of G.pins) if (p.started) p.hit = true; // no FLAWLESS bonus for a zone you got hit in
  G.hearts--; ptLog('hit', G.hearts); k.inv = 1.3; k.hurtT = 0.35; G.combo = 1; k.sq = 0.3;
  const dx = k.x - from.x, dy = k.y - from.y, d = Math.hypot(dx, dy) || 1;
  k.kx = dx / d * 360; k.ky = dy / d * 360;
  if (G.activePin) G.activePin.p = Math.max(0, G.activePin.p - 0.12);
  shake(0.7); hitstop(0.07); fx.redA = 0.55; sfx.hurt();
  burst(k.x, k.y, 14, 220, 0.5, 4, '#ff4b4b'); floater(k.x, k.y - 40, G.hearts > 0 ? 'OUCH' : 'RUGGED', '#ff6b6b', 20);
  if (G.hearts <= 0) { G.dying = 0.9; sfx.dead(); }
}

const mult = () => (G.ev && G.ev.kind === 'pump' ? 2 : 1);
function heatKick() { G.comboT = HEAT_T; }
const COMBO_TIME = { 3: 1, 4: 1, 5: 2, 6: 2 }; // small time bonus the first time each level is reached in a combo streak (a streak ends when the combo falls back to x1)
function raiseCombo() {
  if (G.combo >= MAX_COMBO) return; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); ptLog('cb', G.combo); heatKick(); sfx.combo(G.combo);
  const ct = COMBO_TIME[G.combo]; if (ct && G.combo > G.paid) { G.paid = G.combo; G.timeLeft = Math.min(MAX_TIME, G.timeLeft + ct); ptLog('ct', G.combo, ct); floater(G.kenny.x, G.kenny.y - 78, 'COMBO x' + G.combo + ' +' + ct + 's', '#3fe0d5', 18); sfx.timeUp(); }
  if (G.combo === 5) { shake(0.6); fx.flashA = Math.max(fx.flashA, 0.4); floater(G.kenny.x, G.kenny.y - 56, 'ON FIRE! SPEED UP', '#ff9a3a', 22); }
}
function killEnemy(e) {
  const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1);
  G.kills++; const pts = 10 * G.combo * mult(); G.score += pts; heatKick(); if (++G.streak % 6 === 0) raiseCombo();
  const col = ETYPES[e.type].col;
  burst(e.x, e.y, e.type === 'rug' ? 26 : 12, e.type === 'rug' ? 260 : 190, 0.55, e.type === 'rug' ? 6 : 4, col);
  burst(e.x, e.y, 5, 150, 0.3, 3, '#fff');
  floater(e.x, e.y - 18, '+' + pts, '#ffe27a', 14);
  shake(e.type === 'rug' ? 0.55 : 0.2); hitstop(e.type === 'rug' ? 0.09 : 0.035);
  if (e.type === 'rug') { sfx.rug(); floater(e.x, e.y - 40, 'RUG PULLED!', '#ff8a8a', 18); for (let n = 0; n < 2; n++) { enemySpawnAt('bot', e.x + (n ? 18 : -18), e.y); const b = G.enemies[G.enemies.length - 1]; b.kx = (n ? 1 : -1) * 260; b.ky = -80; } }
  else sfx.kill();
  if (Math.random() < 0.15 && G.pickups.length < 8 && !inSolid(e.x, e.y, 14) && !inCorridor(e.x, e.y, 20)) G.pickups.push({ x: e.x, y: e.y, kind: dropKind(false), t: 0, life: 9 }); // busted enemies: plain mix, TIME is 38% of it
}
function damage(e, dmg, ang, kb, stun) {
  e.hp -= dmg; e.flash = 0.1; e.kx += Math.cos(ang) * kb; e.ky += Math.sin(ang) * kb; e.stun = Math.max(e.stun, stun);
  burst(e.x, e.y, 5, 160, 0.25, 3, '#fff7c2'); sfx.bonk();
  if (e.hp <= 0) killEnemy(e);
}

const SLIPS = [
  'someone else got the proof', 'a guy named Chad posted a blurry pic', 'an AI beat you with a fake photo', 'it was a screenshot of a screenshot',
  'a very confident seagull claimed it', 'they said "trust me bro". it worked', 'rug pulled. the bounty was the rug', 'pics or it didn\'t happen. and it didn\'t',
  'the duck flew away with the proof', 'your photo was 4 pixels. rejected', 'the bounty creator went to lunch', 'a bot posted a stock photo and won',
  'you blinked. the camera did not', 'the dog ate the receipts', 'gm, but the bounty said gn', 'floor price of this bounty: zero',
  'the cat knocked the phone off the table', 'someone claimed it with a vibe check', 'it was never on-chain, it was a mirage', 'the sunset ended. so did the bounty',
  'ser, this is a Wendy\'s drive-thru', 'your proof got front-run by a pigeon'];
let lastSlip = -1;
function slipLine() { let i; do { i = (Math.random() * SLIPS.length) | 0; } while (i === lastSlip && SLIPS.length > 1); lastSlip = i; return SLIPS[i]; }
function abandonPin(p) {
  ptLog('za', p.kind);
  G.pins.splice(G.pins.indexOf(p), 1);
  fx.pops.push({ x: p.x, y: p.y, t: 0, value: p.value }); G.puffs.push({ x: p.x, y: p.y, t: 0 });
  burst(p.x, p.y, 22, 220, 0.6, 5, '#ff8a7a'); burst(p.x, p.y, 12, 140, 0.5, 4, 'rgba(230,225,210,.8)');
  fx.toast = { t: 0, text: 'BOUNTY SLIPPED AWAY', sub: slipLine() };
  if (G.combo > 1) G.combo--; // light penalty: lose one combo step, no heart
  shake(0.25); sfx.slip();
  if (!p.viral) spawnPin();
}

// Kenny performs the bounty while he stands in its zone: poof in, animate, poof out when it completes, is lost, or he leaves.
function poof(k) {
  fx.poofs.push({ x: k.x, y: k.y + 8, t: 0 });
  burst(k.x, k.y - 6, 10, 150, 0.45, 4, 'rgba(240,238,228,.85)'); burst(k.x, k.y - 14, 8, 200, 0.5, 3, '#fff7a8');
}
function syncPerform(dt) {
  const k = G.kenny, want = G.activePin;
  if (want && k.perfPin !== want) { if (k.perf) poof(k); poof(k); k.perf = want.kind; k.perfPin = want; k.perfT = 0; sfx.zoneIn(); ptLog('ze', want.kind); }
  else if (!want && k.perf) { poof(k); k.perf = null; k.perfPin = null; }
  if (k.perf && k.flashT <= 0 && k.hurtT <= 0) k.perfT += dt; // animation pauses during the flash / hurt poses
}

function claim(pin) {
  const k = G.kenny;
  const pts = Math.round(pin.value * 1e5) * G.combo * mult(), quick = pin.age < 12, qpts = pin.age < 22 ? Math.round((22 - pin.age) * 6) * mult() : 0;
  G.score += pts + qpts; G.eth += pin.value; G.claims++; ptLog('zc', pin.kind, pts + qpts);
  G.timeLeft = Math.min(MAX_TIME, G.timeLeft + CLAIM_BONUS + (quick ? 2 : 0));
  if (qpts) floater(pin.x, pin.y - 84, 'QUICK +' + qpts + (quick ? '  +2s' : ''), '#3fe0d5', 16);
  floater(pin.x, pin.y - 60, '+' + pts, '#7dffb0', 26); floater(pin.x, pin.y - 34, 'Ξ' + pin.value.toFixed(4), '#ffe27a', 16);
  if (!pin.hit) { G.timeLeft = Math.min(MAX_TIME, G.timeLeft + 2); G.score += 150 * G.combo * mult(); ptLog('fl', pin.kind); floater(pin.x, pin.y - 128, 'FLAWLESS! +2s', '#7dffb0', 22); sfx.timeUp(); }
  raiseCombo(); heatKick();
  fx.stamp = { t: 0, text: 'CLAIMED' }; fx.polaroids.push({ x: pin.x, y: pin.y, t: 0 }); fx.flashA = 0.85;
  shake(0.8); hitstop(0.1); sfx.claim(); k.cheerT = 1.0; k.sq = 0.3;
  burst(pin.x, pin.y, 36, 360, 0.8, 5, '#ffd45a'); burst(pin.x, pin.y, 20, 240, 0.7, 4, '#3fe0d5');
  for (const e of G.enemies.slice()) if (Math.hypot(e.x - pin.x, e.y - pin.y) < ZONE_R + 150) { // the shutter flash wipes the zone
    const i = G.enemies.indexOf(e); G.enemies.splice(i, 1); G.kills++; G.score += 5 * G.combo * mult();
    burst(e.x, e.y, 8, 200, 0.5, 4, ETYPES[e.type].col);
  }
  G.pins.splice(G.pins.indexOf(pin), 1); G.activePin = null;
  if (!pin.viral) spawnPin();
  if (MILESTONES.includes(G.claims)) G.pickIn = 0.8;
  if (G.tut && G.tut.step < 4) tutGo(4);
}

function autopilot() {
  const k = G.kenny; let tx = null, ty = null, best = 1e9;
  for (const p of G.pickups) { const d = Math.hypot(p.x - k.x, p.y - k.y); if (d < best && d < 220) { best = d; tx = p.x; ty = p.y; } }
  if (tx === null) for (const p of G.pins) { const d = Math.hypot(p.x - k.x, p.y - k.y); if (d < best) { best = d; tx = p.x; ty = p.y; } }
  if ((k.y < RIVER.y0 + 30) !== (ty < RIVER.y0 + 30) && Math.abs(ty - (RIVER.y0 + RIVER.y1) / 2) > 70) { // other side of the river: go via the nearest bridge
    let bx = RIVER.bridges[0]; for (const b of RIVER.bridges) if (Math.abs(b - k.x) < Math.abs(bx - k.x)) bx = b;
    const onBr = k.y > RIVER.y0 - 20 && k.y < RIVER.y1 + 20 && Math.abs(k.x - bx) < 40;
    if (onBr) { tx = bx; } else if (Math.abs(k.x - bx) > 18) { tx = bx; ty = k.y < RIVER.y0 ? RIVER.y0 - 40 : RIVER.y1 + 40; }
  }
  const dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy);
  if (d < 12) { axis.x = 0; axis.y = 0; return; }
  // naive: steer toward target, nudge away from buildings
  let ax = dx / d, ay = dy / d;
  for (let i = 0; i < 3; i++) { if (inSolid(k.x + ax * 60, k.y + ay * 60, 14)) { const o = ax; ax = -ay * 0.8 + ax * 0.2; ay = o * 0.8 + ay * 0.2; } }
  axis.x = ax; axis.y = ay;
}

// ---- guided first run (only when G.tut is set; normal runs never touch this) ----
function tutEnd(why) { if (!G.tut) return; ptLog('tu', why); G.tut = null; setTutSeen(); G.evT = 22 + Math.random() * 8; }
export const tutSkip = () => tutEnd('skip'), tutDone = () => tutEnd('done');
const TUT_MIN = 4; // every coach card stays up at least this long, even if the player is already doing the thing
function tutGo(s) { G.tut.step = s; G.tut.t = 0; ptLog('tu', s); }
function tutTick(dt) {
  const T = G.tut, k = G.kenny; T.t += dt; const ready = T.t >= TUT_MIN;
  if (T.step === 0) { T.d += Math.hypot(k.x - T.px, k.y - T.py); T.px = k.x; T.py = k.y; if (ready && T.d > 150) tutGo(1); }
  else if (T.step === 1) { if (ready && G.activePin) tutGo(2); }
  else if (T.step === 2) { if (G.activePin) T.inZone += dt; if (ready && T.inZone > 2.4) tutGo(3); }
}
const tutHoldRing = () => G.tut && (G.tut.step < 2); // tutorial: no ring progress / enemies / clock until the "find the circle" card has had its time

export function update(dt) {
  const k = G.kenny;
  G.t += dt;
  if (G.tut && G.tut.step === 4 && G.dying <= 0) { updateFx(dt); return; } // rules card is up: everything holds still
  for (let i = G.puffs.length - 1; i >= 0; i--) { G.puffs[i].t += dt; if (G.puffs[i].t > 4) G.puffs.splice(i, 1); }
  if (G.dying > 0) { G.dying -= dt; if (G.dying <= 0) endRun(); updateFx(dt); return; }
  const prevSec = Math.ceil(G.timeLeft), prevT = G.timeLeft;
  if (!(tutHoldRing())) G.timeLeft -= dt * DRAIN * (G.ev && G.ev.kind === 'happy' ? 0.5 : 1); // tutorial only: clock frozen while learning to move / find the zone
  if (G.timeLeft <= 0) { G.timeLeft = 0; endRun(); return; }
  if (G.timeLeft < 10 && Math.ceil(G.timeLeft) !== prevSec) sfx.tick(Math.ceil(G.timeLeft));
  if (prevT > 15 && G.timeLeft <= 15) sfx.hurry(); // low-time warning
  if (G.combo > 1) { G.comboT -= dt; if (G.comboT <= 0) { G.combo--; G.comboT = HEAT_STEP; } }
  if (G.combo <= 1) G.paid = 1; // streak over
  if (G.pickIn > 0) { G.pickIn -= dt; if (G.pickIn <= 0 && G.hearts > 0 && G.dying <= 0) offerPick(); }
  if (!G.tut) updateEvent(dt);

  // ---- Kenny: momentum + drift ----
  if (G.auto) autopilot(); else readAxis(axis);
  const mag = Math.hypot(axis.x, axis.y), sl = G.upg.speed, hot = G.combo >= 5, maxV = 275 * (1 + 0.12 * sl) * (hot ? 1.14 : 1) * (G.turboT > 0 ? 1.35 : 1); // speed upgrades: +12% top speed and a bit more grip each
  const f = 1 - Math.exp(-(mag > 0 ? 5.2 + 0.5 * sl : 6.5 + 0.5 * sl) * dt);
  k.vx += (axis.x * maxV - k.vx) * f; k.vy += (axis.y * maxV - k.vy) * f;
  const kd = Math.exp(-7 * dt); k.kx *= kd; k.ky *= kd;
  k.x += (k.vx + k.kx) * dt; k.y += (k.vy + k.ky) * dt;
  const hit = pushOut(k, k.r);
  if (hit) { const dot = k.vx * hit.nx + k.vy * hit.ny; if (dot < 0) { k.vx -= dot * hit.nx * 1.0; k.vy -= dot * hit.ny * 1.0; } }
  const sp = Math.hypot(k.vx, k.vy); k.sp = sp;
  if (axis.x > 0.2) k.face = 1; else if (axis.x < -0.2) k.face = -1;
  k.anim += sp * dt * 0.045;
  k.inv = Math.max(0, k.inv - dt); k.hurtT = Math.max(0, k.hurtT - dt); k.flashT = Math.max(0, k.flashT - dt); k.cheerT = Math.max(0, k.cheerT - dt);
  k.sq *= Math.exp(-9 * dt);
  k.dust -= dt;
  if ((hot || G.turboT > 0) && sp > 60 && Math.random() < 0.7) emit(k.x - k.vx * 0.03 + (Math.random() - 0.5) * 8, k.y + 6, -k.vx * 0.05, -k.vy * 0.05 - 10, 0.4, 6, Math.random() < 0.5 ? 'rgba(255,150,40,.85)' : 'rgba(255,230,120,.8)', 2);
  if (sp > 140 && k.dust <= 0) { k.dust = 0.05; emit(k.x - k.vx * 0.04, k.y + 12, -k.vx * 0.1 + (Math.random() - 0.5) * 30, -k.vy * 0.1 + (Math.random() - 0.5) * 30 - 8, 0.4, 5, 'rgba(230,225,210,.55)', 3); }
  // camera look-ahead
  const la = 0.28 - 0.015 * G.upg.speed, lf2 = 1 - Math.exp(-(5 + G.upg.speed) * dt);
  G.cam.x += (k.x + k.vx * la - G.cam.x) * lf2; G.cam.y += (k.y + k.vy * la - G.cam.y) * lf2;

  // ---- pins & claim ring ----
  const claimTime = Math.max(3.8, 6.2 - 0.22 * G.claims); // forgiving: first claims ~6s
  let active = null, ad = 1e9;
  for (const p of G.pins) {
    p.t += dt; p.age += dt; p.value += 0.00007 * dt;
    const d = Math.hypot(p.x - k.x, p.y - k.y);
    if (d < ZONE_R && d < ad) { ad = d; active = p; }
  }
  G.activePin = active;
  const lost = [];
  for (const p of G.pins) {
    if (p === active && !tutHoldRing()) {
      p.p += dt / claimTime; if (G.tut && !(G.tut.step === 3 && G.tut.t >= TUT_MIN)) p.p = Math.min(p.p, 0.95); // tutorial: the claim waits until every card has been read const st = Math.floor(p.p * 8); if (st > (p.sn || 0) && p.p < 1) { p.sn = st; sfx.prog(p.p); }
      if (!p.started) { p.started = true; const n = Math.min(6, 1 + (G.claims >> 1)); for (let i = 0; i < n; i++) spawnAroundZone(p, pickType()); }
    } else {
      const was = p.p; p.p = Math.max(0, p.p - 0.35 * dt / claimTime); p.sn = Math.min(p.sn || 0, Math.floor(p.p * 8));
      p.warn = p.started && p.p > 0 && p.p < 0.18;
      if (p.started && was > 0 && p.p <= 0) lost.push(p);
    }
  }
  for (const p of lost) abandonPin(p);
  for (const p of G.pins.slice()) if (p.viral && !p.started && p.age > 22 && p !== active) { G.pins.splice(G.pins.indexOf(p), 1); burst(p.x, p.y, 14, 160, 0.5, 4, 'rgba(230,225,210,.8)'); }
  if (active && active.p >= 1) claim(active);
  syncPerform(dt);
  if (G.tut) tutTick(dt);

  // ---- enemy spawns ----
  if (G.activePin && !tutHoldRing()) {
    G.spawnT -= dt;
    if (G.spawnT <= 0 && G.enemies.length < 30) { G.spawnT = Math.max(0.5, 1.6 - 0.08 * G.claims) * (G.claims === 0 ? 1.9 : G.claims === 1 ? 1.4 : G.claims === 2 ? 1.15 : 1); spawnAroundZone(G.activePin, pickType()); }
  }
  if (G.claims >= 2) {
    G.trickleT -= dt;
    if (G.trickleT <= 0) {
      G.trickleT = Math.max(2.5, 5 - 0.3 * G.claims);
      if (G.enemies.length < 4) for (let i = 0; i < 8; i++) {
        const a = Math.random() * 6.283, x = k.x + Math.cos(a) * 380, y = k.y + Math.sin(a) * 380;
        if (x > 20 && y > 20 && x < WORLD - 20 && y < WORLD - 20 && !inSolid(x, y, 26) && !inCorridor(x, y, 30)) { enemySpawnAt(pickType(), x, y); break; }
      }
    }
  }

  // ---- enemies ----
  const es = G.enemies, scale = Math.min(1.7, 0.85 + 0.08 * G.claims);
  for (const e of es) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.stun = Math.max(0, e.stun - dt);
    const dx = k.x - e.x, dy = k.y - e.y, d = Math.hypot(dx, dy) || 1;
    let mx = 0, my = 0;
    if (e.stun <= 0) {
      let ux = dx / d, uy = dy / d;
      if (e.type === 'scammer') { const z = Math.sin(e.t * 5 + e.ph) * 0.7; const px = -uy * z, py = ux * z; ux += px; uy += py; }
      mx = ux * e.spd * scale; my = uy * e.spd * scale; e.face = dx >= 0 ? 1 : -1;
    }
    e.kx *= Math.exp(-6 * dt); e.ky *= Math.exp(-6 * dt);
    e.x += (mx + e.kx) * dt; e.y += (my + e.ky) * dt;
    for (const o of es) { // soft separation
      if (o === e) continue; const ox = e.x - o.x, oy = e.y - o.y, od2 = ox * ox + oy * oy, mr = e.r + o.r;
      if (od2 < mr * mr && od2 > 0.01) { const od = Math.sqrt(od2), pu = (mr - od) * 0.5; e.x += ox / od * pu * 0.5; e.y += oy / od * pu * 0.5; }
    }
    pushOut(e, e.r);
    if (d < e.r + k.r && e.stun <= 0) hurt(e);
  }

  // ---- auto attacks ----
  autoAttack(dt);
  for (let i = G.balls.length - 1; i >= 0; i--) {
    const b = G.balls[i]; b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
    if (Math.random() < 0.5) emit(b.x, b.y, 0, 0, 0.2, 3, 'rgba(255,150,60,.7)', 4);
    let dead = b.life <= 0 || inSolid(b.x, b.y, 4);
    if (!dead) for (const e of es) {
      if (b.hit.includes(e.id)) continue;
      if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 9) { b.hit.push(e.id); damage(e, 2, Math.atan2(b.vy, b.vx), 200, 0.35); if (b.hit.length >= 2) { dead = true; break; } }
    }
    if (dead) G.balls.splice(i, 1);
  }

  // ---- world drops: walk over them to grab; timed effects tick down ----
  G.turboT = Math.max(0, G.turboT - dt); G.magnetT = Math.max(0, G.magnetT - dt);
  G.dropT -= dt; if (G.dropT <= 0) { G.dropT = 2.6; if (G.pickups.length < 6) spawnDrop(); }
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const p = G.pickups[i]; p.t += dt;
    if (G.magnetT > 0) { const dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy); if (d < 280 && d > 1) { const v = Math.min(d / dt, 460) * dt; p.x += dx / d * v; p.y += dy / d * v; } }
    if (p.t > p.life) { G.pickups.splice(i, 1); continue; }
    if (Math.hypot(p.x - k.x, p.y - k.y) < 40) { grabDrop(p); burst(p.x, p.y, 16, 240, 0.5, 4, DROPS[p.kind].col); G.pickups.splice(i, 1); }
  }
  updateFx(dt);
}

function nearest(x, y, range, skip) {
  let best = null, bd = range;
  for (const e of G.enemies) { if (skip && skip.includes(e)) continue; const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; best = e; } }
  return best;
}
function autoAttack(dt) {
  const k = G.kenny;
  G.flashCd -= dt; G.ballCd -= dt;
  if (G.flashCd <= 0) {
    const wd = G.upg.wide, half = 0.75 + 0.15 * wd, rng = 185 + 15 * wd;
    const t = nearest(k.x, k.y, rng - 10);
    if (t) {
      G.flashCd = [0.75, 0.58, 0.46, 0.36][G.upg.rapid];
      const ang = Math.atan2(t.y - k.y, t.x - k.x); k.flashT = 0.16; if (Math.cos(ang) !== 0) k.face = Math.cos(ang) > 0 ? 1 : -1;
      fx.cones.push({ x: k.x, y: k.y - 6, a: ang, life: 0.14, max: 0.14, half, rng });
      fx.flashA = Math.max(fx.flashA, 0.14); sfx.flash();
      burst(k.x + Math.cos(ang) * 22, k.y - 6 + Math.sin(ang) * 22, 5, 160, 0.2, 3, '#fff');
      for (const e of G.enemies.slice()) {
        const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy);
        if (d > rng + e.r) continue;
        let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < half || d < 50) damage(e, 1, Math.atan2(dy, dx), 190, G.upg.freeze ? [0, 1.2, 2, 2.8][G.upg.freeze] : 0.45);
      }
    } else G.flashCd = 0.1;
  }
  if (G.ballCd <= 0) {
    const t = nearest(k.x, k.y, 330);
    if (t) {
      G.ballCd = [1.1, 1.1, 0.9, 0.75][G.upg.balls]; sfx.ball();
      const targets = [t], nb = G.upg.balls >= 3 ? 3 : G.upg.balls >= 1 ? 2 : 1;
      while (targets.length < nb) targets.push(nearest(k.x, k.y, 330, targets) || t);
      targets.forEach((tg, i) => {
        let ang = Math.atan2(tg.y - k.y, tg.x - k.x); if (targets.every((o) => o === t)) ang += (i - (nb - 1) / 2) * 0.32;
        G.balls.push({ x: k.x, y: k.y - 8, vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440, life: 1.1, hit: [], t: 0 });
      });
    } else G.ballCd = 0.15;
  }
}


// ---- random events: one at a time, ~30-40s apart, never in the first ~24s ----
const EVENTS = ['pump', 'stampede', 'viral', 'happy'];
const DIRN = ['EAST', 'SOUTH', 'WEST', 'NORTH'];
function happyDrop() { // an extra +4s TIME pickup near Kenny
  const k = G.kenny;
  for (let i = 0; i < 12; i++) {
    const a = Math.random() * 6.283, d = 130 + Math.random() * 230, x = k.x + Math.cos(a) * d, y = k.y + Math.sin(a) * d;
    if (x < 30 || y < 30 || x > WORLD - 30 || y > WORLD - 30 || inSolid(x, y, 16) || inCorridor(x, y, 24)) continue;
    G.pickups.push({ x, y, kind: 'time', t: 0, life: 12 }); burst(x, y, 10, 150, 0.4, 3, '#3fe0d5'); return;
  }
}
function startEvent() {
  const kinds = EVENTS.filter((e) => e !== G.lastEv), kind = kinds[(Math.random() * kinds.length) | 0]; G.lastEv = kind;
  const k = G.kenny;
  if (kind === 'pump') { G.ev = { kind, t: 0, dur: 8, label: 'PUMP ×2' }; fx.toast = { t: 0, text: 'PUMP!', sub: 'all points ×2 for 8 seconds', col: '#ffd45a' }; }
  else if (kind === 'stampede') { const side = (Math.random() * 4) | 0; G.ev = { kind, t: 0, dur: 6, side, n: 0, label: 'STAMPEDE' }; fx.toast = { t: 0, text: 'RUG STAMPEDE!', sub: 'scammers charging from the ' + DIRN[side], col: '#ff5b5b' }; }
  else if (kind === 'happy') { G.ev = { kind, t: 0, dur: 8, n: 0, label: 'HAPPY HOUR' }; fx.toast = { t: 0, text: 'HAPPY HOUR!', sub: 'clock at half speed, time drops raining', col: '#7dffb0' }; for (let i = 0; i < 3; i++) happyDrop(); }
  else {
    G.ev = { kind, t: 0, dur: 4, label: 'VIRAL' }; fx.toast = { t: 0, text: 'VIRAL POST!', sub: 'extra bounties just dropped', col: '#3fe0d5' };
    for (let i = 0, n = Math.min(2, 6 - G.pins.length); i < n; i++) { spawnPin(1400, true); const p = G.pins[G.pins.length - 1]; burst(p.x, p.y, 18, 220, 0.6, 4, '#3fe0d5'); }
  }
  ptLog('ev', kind); sfx.event(kind); shake(0.35); fx.flashA = Math.max(fx.flashA, 0.25); void k;
}
function updateEvent(dt) {
  if (!G.ev) { G.evT -= dt; if (G.evT <= 0 && G.pickIn <= 0) startEvent(); return; }
  const ev = G.ev; ev.t += dt;
  if (ev.kind === 'stampede' && ev.n < 12 && ev.t > ev.n * 0.18) {
    const k = G.kenny, a = ev.side * 1.5708 + (Math.random() - 0.5) * 0.9;
    for (let tries = 0; tries < 6; tries++) {
      const d = 330 + Math.random() * 90, x = k.x + Math.cos(a) * d + (Math.random() - 0.5) * 120, y = k.y + Math.sin(a) * d + (Math.random() - 0.5) * 120;
      if (x < 20 || y < 20 || x > WORLD - 20 || y > WORLD - 20 || inSolid(x, y, 26) || inCorridor(x, y, 30)) continue;
      if (G.enemies.length < 30) { enemySpawnAt(Math.random() < 0.5 ? 'scammer' : 'bot', x, y); burst(x, y, 5, 90, 0.3, 3, '#ff5a5a'); }
      break;
    }
    ev.n++;
  }
  if (ev.kind === 'happy' && ev.n < 2 && ev.t > (ev.n + 1) * 2.6) { ev.n++; happyDrop(); }
  if (ev.t >= ev.dur) { G.ev = null; G.evT = 30 + Math.random() * 10; }
}

// ---- pick-1-of-3 upgrade cards after each claim ----
export const UPGRADES = {
  speed: { name: 'SPEED UP', desc: (l) => `Kenny rolls faster (+12% each level)`, icon: '»', col: '#ffe45a', lv: () => G.upg.speed, give: () => { G.upg.speed++; } },
  rapid: { name: 'RAPID FLASH', desc: () => 'camera flash fires faster', icon: '⚡', col: '#7dffb0', lv: () => G.upg.rapid, give: () => { G.upg.rapid++; } },
  ball: { name: 'MORE HOOPS', desc: (l) => l === 0 ? 'throws two basketballs' : l === 1 ? 'balls fly more often' : 'throws three basketballs', icon: '●●', col: '#ff9a4a', lv: () => G.upg.balls, give: () => { G.upg.balls++; } },
  wide: { name: 'BIGGER FLASH', desc: () => 'wider, longer flash cone', icon: '◉', col: '#8fd6ff', lv: () => G.upg.wide, give: () => { G.upg.wide++; } },
  freeze: { name: 'FREEZE FLASH', desc: (l) => `flashed scammers freeze ${[1.2, 2, 2.8][l]}s`, icon: '❄', col: '#b9e8ff', lv: () => G.upg.freeze, give: () => { G.upg.freeze++; } },
  shield: { name: 'SHIELD', desc: () => 'blocks the next hit (stacks)', icon: '🛡', col: '#7da8ff', lv: () => G.upg.shieldN, give: () => { G.upg.shield++; G.upg.shieldN++; } },
  time: { name: '+5 SECONDS', desc: () => 'more time on the clock', icon: '⏱', col: '#3fe0d5', lv: () => G.upg.timeN, give: () => { G.timeLeft = Math.min(MAX_TIME, G.timeLeft + 5); G.upg.timeN++; } },
};
function offerPick() {
  const pool = Object.keys(UPGRADES).filter((id) => UPGRADES[id].lv() < UP_MAX);
  if (!pool.length) { G.timeLeft = Math.min(MAX_TIME, G.timeLeft + 8); G.score += 500 * mult(); floater(G.kenny.x, G.kenny.y - 52, 'ALL MAXED  +8s +500', '#ffd45a', 20); sfx.timeUp(); ptLog('cm'); return; } // everything maxed: bonus instead
  for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  G.pick = { opts: pool.slice(0, 3), t: 5, max: 5 }; G.pickIn = 0; sfx.cardIn(); ptLog('cs', G.pick.opts.join('/'));
}
export function choosePick(id, auto) {
  if (!G.pick) return; const u = UPGRADES[id]; G.pick = null; if (!u || u.lv() >= UP_MAX) return; ptLog('cp', id, auto ? 1 : 0);
  u.give(); const k = G.kenny; floater(k.x, k.y - 52, u.name + '!', u.col, 20); sfx.cardPick(); burst(k.x, k.y, 18, 240, 0.5, 4, u.col); fx.flashA = Math.max(fx.flashA, 0.25);
}
export function tickPick(dt) { if (!G.pick) return; G.pick.t -= dt; if (G.pick.t <= 0) choosePick(G.pick.opts[(Math.random() * G.pick.opts.length) | 0], true); }

function gradeFor(s) { return s >= 30000 ? 'S' : s >= 16000 ? 'A' : s >= 7000 ? 'B' : 'C'; }
export function endRun() {
  if (G.state !== 'play') return;
  if (G.tut) tutEnd('end'); G.pick = null; G.pickIn = 0; G.state = 'end'; G.grade = gradeFor(G.score); ptEnd(G, G.hearts <= 0 ? 'rugged' : 'time');
  G.newBest = G.score > G.best; if (G.newBest) { setBest(G.score); G.best = G.score; }
  if (G.hearts <= 0) sfx.endRug(); else sfx.endTime(); if (G.onEnd) G.onEnd();
}
