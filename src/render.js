// All drawing: world, entities, juice, HUD, joystick.
import { WORLD, drawWorld, drawTall, tallState } from './world.js';
import { G, ZONE_R } from './game.js';
import { KENNY, ESP, KW, KH } from './sprites.js';
import { P, fx } from './fx.js';
import { input, joyAnchor, JOY_S } from './input.js';
import { drawProp } from './props.js';
import { drawPerform } from './perform.js';

const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const avatar = new Image(); avatar.src = 'assets/kenny-avatar.png';
export const view = { joyA: 1, kx: 0, ky: 0, W: 390, H: 844, dpr: 1, zoom: 0.75, safe: { t: 0, b: 0, l: 0, r: 0 }, debug: false, fps: 60 };

function drawHeart(ctx, x, y, s, fill) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x, y - s * 0.1, x - s * 0.55, y - s * 0.1, x - s * 0.55, y + s * 0.25);
  ctx.bezierCurveTo(x - s * 0.55, y + s * 0.6, x - s * 0.1, y + s * 0.75, x, y + s);
  ctx.bezierCurveTo(x + s * 0.1, y + s * 0.75, x + s * 0.55, y + s * 0.6, x + s * 0.55, y + s * 0.25);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 0.1, x, y - s * 0.1, x, y + s * 0.35); ctx.closePath();
  ctx.fillStyle = fill ? '#ff4b5c' : 'rgba(255,255,255,.18)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = fill ? '#7a1020' : 'rgba(255,255,255,.35)'; ctx.stroke();
}

function drawCamera(ctx, x, y, s, col) {
  ctx.fillStyle = col; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x - 13 * s, y - 8 * s, 26 * s, 17 * s, 4 * s); ctx.fill(); ctx.stroke();
  ctx.fillRect(x - 6 * s, y - 12 * s, 9 * s, 5 * s);
  ctx.fillStyle = '#14110f'; ctx.beginPath(); ctx.arc(x, y + 0.5 * s, 6 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#3fe0d5'; ctx.beginPath(); ctx.arc(x, y + 0.5 * s, 3.6 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 1.6 * s, y - 1.5 * s, 2 * s, 2 * s);
}

function kennyFrame(k) {
  if (k.hurtT > 0) return KENNY.hurt[0];
  if (k.cheerT > 0) return KENNY.cheer[((G.t * 8) | 0) % 2];
  if (k.flashT > 0) return KENNY.flash[((G.t * 12) | 0) % 2];
  if (k.sp > 28) return KENNY.walk[(k.anim | 0) % 4];
  return KENNY.idle[((G.t * 3) | 0) % 2];
}

function drawKenny(ctx, k, s) {
  const px = Math.max(2, Math.round(1.45 * s)), hs = px / s; // integer screen px per sprite px
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(k.x, k.y + 12, 17, 6, 0, 0, 7); ctx.fill();
  if (G.upg.shield > 0) { ctx.strokeStyle = 'rgba(143,214,255,.9)'; ctx.fillStyle = 'rgba(143,214,255,.15)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(k.x, k.y - 6, 26 + Math.sin(G.t * 6) * 1.5, 0, 7); ctx.fill(); ctx.stroke(); }
  if (k.inv > 0 && ((G.t * 22) | 0) % 2 === 0) return;
  const fr = kennyFrame(k);
  if (k.perf && k.hurtT <= 0 && k.flashT <= 0 && k.cheerT <= 0) { // performing the bounty (flash/hurt/cheer poses take over briefly)
    ctx.save(); ctx.translate(k.x, k.y + 12); ctx.rotate(Math.max(-0.12, Math.min(0.12, k.vx / 2200))); ctx.scale(k.face, 1);
    if (drawPerform(ctx, k.perf, k.perfT, hs)) { ctx.restore(); return; } ctx.restore();
  }
  ctx.save(); ctx.translate(k.x, k.y + 12);
  ctx.rotate(Math.max(-0.2, Math.min(0.2, k.vx / 1400)));
  ctx.scale((1 - k.sq * 0.5) * k.face, 1 + k.sq);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(fr, -22 * hs, -45 * hs, KW * hs, KH * hs);
  ctx.restore();
}

function drawEnemy(ctx, e) {
  const sp = ESP[e.type]; const sw = sp.sw, sh = sp.sh;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 0.95, e.r * 0.38, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(e.x, e.y + e.r * 0.9);
  const bob = e.stun > 0 ? 0 : Math.sin(e.t * 11 + e.ph) * 0.06;
  ctx.rotate(e.stun > 0 ? Math.sin(e.t * 40) * 0.25 : Math.sin(e.t * 7 + e.ph) * 0.07);
  ctx.scale(e.face * (1 - bob), 1 + bob);
  ctx.drawImage(e.flash > 0 ? sp.w : sp.n, -sw / 2, -sh + 2, sw, sh);
  if (e.stun > 0.8) { ctx.fillStyle = 'rgba(150,215,255,.5)'; ctx.fillRect(-sw / 2, -sh + 2, sw, sh); } // frozen
  ctx.restore();
  if (e.hp > 1 && e.type === 'rug') { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(e.x - 20, e.y - e.r - 16, 40, 5); ctx.fillStyle = '#ff6b6b'; ctx.fillRect(e.x - 19, e.y - e.r - 15, 38 * (e.hp / 5), 3); }
}

function drawPin(ctx, p, isActive, isNearest) {
  const t = G.t, R = ZONE_R + (p.warn ? Math.sin(t * 46) * 4 : 0);
  ctx.fillStyle = isActive ? 'rgba(63,224,213,.2)' : 'rgba(255,212,90,.13)'; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 7); ctx.fill();
  ctx.save(); ctx.strokeStyle = p.warn ? '#ff5b5b' : isActive ? '#3fe0d5' : 'rgba(255,212,90,.85)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 18;
  ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 7); ctx.stroke(); ctx.restore();
  if (p.p > 0.001) { // claim ring
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(p.x, p.y, R + 10, 0, 7); ctx.stroke();
    ctx.lineCap = 'round'; ctx.strokeStyle = p.warn ? '#ff5b5b' : p.p > 0.8 ? '#ffe27a' : '#3fe0d5'; ctx.beginPath(); ctx.arc(p.x, p.y, R + 10, -1.5708, -1.5708 + 6.2832 * Math.min(1, p.p)); ctx.stroke(); ctx.lineCap = 'butt';
  }
  const bob = Math.sin(t * 3 + p.t) * 4;
  drawCamera(ctx, p.x, p.y - 22 + bob, 1.0, isActive ? '#bff9f5' : '#fff');
  if (G.kenny.perfPin !== p) drawProp(ctx, p.kind, p.x, p.y + 30, t + p.t); // while Kenny performs it, he is the star
  // label
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 22px ${FONT}`; const txt = 'Ξ ' + p.value.toFixed(4);
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,10,20,.85)'; ctx.strokeText(txt, p.x, p.y - 50 + bob); ctx.fillStyle = '#ffe27a'; ctx.fillText(txt, p.x, p.y - 50 + bob);
  ctx.font = `700 11px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,10,20,.85)'; ctx.strokeText(p.title, p.x, p.y + 70); ctx.fillStyle = '#fff'; ctx.fillText(p.title, p.x, p.y + 70);
}

const DROP_VIS = { coin: ['#ffd45a', '$', ''], turbo: ['#ff7a3a', '»', 'TURBO'], magnet: ['#d77dff', 'U', 'MAGNET'], time: ['#3fe0d5', '+4s', '+TIME'], shield: ['#7da8ff', '◈', 'SHIELD'] };
function drawPickup(ctx, p) {
  const left = p.life - p.t; if (left < 3 && ((p.t * 8) | 0) % 2) return; // blink before it despawns
  const [col, ic, lab] = DROP_VIS[p.kind] || DROP_VIS.coin, b = Math.sin(p.t * 4 + p.x) * 4, big = p.kind === 'coin' ? 14 : 17;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 12, 4.5, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(p.x, p.y + b, 4, p.x, p.y + b, 34 + Math.sin(p.t * 6) * 3); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y + b, 36, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y + b, big, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(p.x - 5, p.y + b - 6, 5, 3, -0.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#14110f'; ctx.font = `900 ${ic.length > 1 ? 11 : 17}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ic, p.x, p.y + b + 1);
  ctx.fillStyle = '#fff7a8'; for (let i = 0; i < 3; i++) { const a = p.t * 2.2 + i * 2.09, r = 24 + Math.sin(p.t * 5 + i) * 3, sz = 2.5 + (i % 2); ctx.fillRect(p.x + Math.cos(a) * r - sz / 2, p.y + b + Math.sin(a) * r * 0.8 - sz / 2, sz, sz); } // sparkles
  if (lab) { ctx.font = `800 10px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(lab, p.x, p.y + b - 28); ctx.fillStyle = '#fff'; ctx.fillText(lab, p.x, p.y + b - 28); }
}

export function camY() { return view.H * 0.4; }
export function render(ctx) {
  const { W, H, dpr, zoom, safe } = view, k = G.kenny, title = G.state === 'title';
  const sx = (Math.random() - 0.5) * 2 * fx.trauma * fx.trauma * 22, sy = (Math.random() - 0.5) * 2 * fx.trauma * fx.trauma * 22;
  let cx = G.cam.x, cy = G.cam.y;
  if (title) { cx = WORLD / 2 + Math.cos(G.t * 0.25) * 360; cy = WORLD / 2 + Math.sin(G.t * 0.2) * 300; }
  const hw = W / 2 / zoom, cyS = title ? H / 2 : camY(); // cyS: screen y where the camera point sits (Kenny rides high so the fixed joystick never covers him)
  const up = cyS / zoom, dn = (H - cyS) / zoom;
  if (!title) {
    cx = WORLD >= hw * 2 ? Math.max(hw, Math.min(WORLD - hw, cx)) : WORLD / 2;
    // no vertical clamp: Kenny always sits at ~40% from the top, so the fixed joystick never covers him (past the map edge is just dark void)
  }
  const s = zoom * dpr;
  ctx.setTransform(s, 0, 0, s, (W / 2 + sx) * dpr - cx * s, (cyS + sy) * dpr - cy * s);
  const v = { x0: cx - hw - 40, y0: cy - up - 40, x1: cx + hw + 40, y1: cy + dn + 40 };
  drawWorld(ctx, v, G.t);

  if (title) { // attract mode: pins only
    ctx.setTransform(1, 0, 0, 1, 0, 0); return;
  }
  view.kx = W / 2 + (k.x - cx) * zoom; view.ky = cyS + (k.y - cy) * zoom; // Kenny's on-screen position (joystick fades if he is under it)
  const near = nearestPin(cx, cy);
  for (const p of G.pins) drawPin(ctx, p, p === G.activePin, p === near);
  for (const o of fx.pops) { // abandoned bounty: ring cracks apart, pin shrinks away
    const u = o.t / 0.9, a = 1 - u;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#ff5b5b'; ctx.lineWidth = 8 * a + 2; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a0 = i * 0.7854 + u * 0.5, d = u * 46; ctx.beginPath(); ctx.arc(o.x + Math.cos(a0 + 0.39) * d, o.y + Math.sin(a0 + 0.39) * d, ZONE_R + 10 + u * 20, a0, a0 + 0.55); ctx.stroke(); }
    ctx.translate(o.x, o.y); ctx.rotate(u * 3); const sc = Math.max(0.01, 1 - u * 1.1); ctx.scale(sc, sc);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-16, -10, 32, 22, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5b5b'; ctx.beginPath(); ctx.arc(0, 1, 7, 0, 7); ctx.fill(); ctx.restore();
  }
  for (const p of fx.polaroids) { // the "photo snap": frame shrinks onto the zone then fades
    const t = p.t, k2 = Math.min(1, t / 0.18), size = (ZONE_R * 2.4) * (1.9 - 0.9 * k2), a = t < 0.18 ? 1 : Math.max(0, 1 - (t - 0.18) / 0.6);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; ctx.strokeRect(p.x - size / 2, p.y - size / 2, size, size);
    ctx.fillStyle = '#fff'; ctx.fillRect(p.x - size / 2, p.y + size / 2 - 2, size, 22); ctx.restore();
  }
  for (const o of fx.poofs) { // swap poof: puffy smoke cloud + sparkle
    const u = o.t / 0.55, a = 1 - u; ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < 7; i++) { const an = i * 0.9 + 0.3, d = 6 + u * 30, rr = 8 + u * 10 - (i % 2) * 3; ctx.fillStyle = i % 2 ? '#f4f1e8' : '#d9d5c8'; ctx.beginPath(); ctx.arc(o.x + Math.cos(an) * d, o.y - 12 - u * 8 + Math.sin(an) * d * 0.6, rr, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff7a8'; for (let i = 0; i < 4; i++) { const an = i * 1.57 + 0.7 + u * 2, d = 14 + u * 34, sz = 5 * (1 - u) + 1; ctx.fillRect(o.x + Math.cos(an) * d - sz / 2, o.y - 14 + Math.sin(an) * d - sz / 2, sz, sz); }
    ctx.restore();
  }
  for (const p of G.pickups) drawPickup(ctx, p);
  // flash cones (the camera flash attack)
  for (const c of fx.cones) {
    const a = c.life / c.max; ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
    const R = c.rng || 190, H = c.half || 0.75; const g = ctx.createRadialGradient(0, 0, 8, 0, 0, R); g.addColorStop(0, `rgba(255,255,255,${0.9 * a})`); g.addColorStop(1, `rgba(255,250,200,0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, -H, H); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  const es = G.enemies;
  for (const e of es) if (e.y < k.y) drawEnemy(ctx, e);
  drawKenny(ctx, k, s);
  for (const e of es) if (e.y >= k.y) drawEnemy(ctx, e);
  for (const b of G.balls) { // basketballs, bouncing
    const z = Math.abs(Math.sin(b.t * 12)) * 14;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 12, 8, 3.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8641e'; ctx.strokeStyle = '#1a1210'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y - z, 9, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x - 9, b.y - z); ctx.lineTo(b.x + 9, b.y - z); ctx.moveTo(b.x, b.y - z - 9); ctx.lineTo(b.x, b.y - z + 9); ctx.stroke();
  }
  // particles
  for (const p of P) {
    if (p.life <= 0) continue;
    ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5); ctx.fillStyle = p.color;
    const z = p.size * (0.5 + 0.5 * p.life / p.max); ctx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
  }
  ctx.globalAlpha = 1;
  // tall buildings hide what's behind them; things in front are redrawn, and Kenny stays visible (ghost + ring) when hidden
  drawTall(ctx, v, G.t);
  for (const e of es) if (tallState(e.x, e.y, e.r, e.r * 2) === 2) drawEnemy(ctx, e);
  const ks = tallState(k.x, k.y);
  if (ks === 2) drawKenny(ctx, k, s);
  else if (ks === 1) {
    ctx.save(); ctx.globalAlpha = 0.55; drawKenny(ctx, k, s); ctx.restore();
    ctx.save(); ctx.strokeStyle = '#3fe0d5'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -G.t * 20;
    ctx.beginPath(); ctx.ellipse(k.x, k.y - 14, 24, 32, 0, 0, 7); ctx.stroke(); ctx.restore();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of fx.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / f.max * 2); ctx.font = `900 ${f.size}px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,10,20,.85)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // ---------------- screen space ----------------
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // speed lines
  if (k.sp > 190) {
    const a = Math.atan2(k.vy, k.vx), n = 9, base = Math.min(W, H) * 0.42;
    ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.22, (k.sp - 190) / 400)})`; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const aa = a + Math.PI + (i / n - 0.5) * 2.2 + Math.sin(G.t * 9 + i * 7) * 0.12, r0 = base + ((G.t * 900 + i * 131) % 160), r1 = r0 + 40 + (k.sp - 190) * 0.35;
      ctx.moveTo(W / 2 + Math.cos(aa) * r0, camY() + Math.sin(aa) * r0); ctx.lineTo(W / 2 + Math.cos(aa) * r1, camY() + Math.sin(aa) * r1);
    }
    ctx.stroke();
  }
  { // atmosphere: hot-combo glow, pump tint, low-time hurry pulse
    const vg = (rgb, a) => { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
    if (G.combo >= 5) vg('255,120,20', 0.22 + 0.08 * Math.sin(G.t * 9) + (G.combo - 5) * 0.06);
    if (G.ev && G.ev.kind === 'pump') vg('255,210,60', 0.2 + 0.06 * Math.sin(G.t * 8));
    if (G.ev && G.ev.kind === 'happy') vg('63,224,213', 0.16 + 0.05 * Math.sin(G.t * 6));
    if (G.timeLeft < 15 && G.state === 'play') vg('255,25,25', Math.max(0, 0.16 + 0.14 * Math.sin(G.t * (G.timeLeft < 8 ? 11 : 6.5))) * (G.timeLeft < 8 ? 1.3 : 1));
  }
  if (fx.redA > 0.01) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,30,30,${fx.redA})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (fx.flashA > 0.01) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fx.flashA)})`; ctx.fillRect(0, 0, W, H); }
  drawArrows(ctx, cx, cy, near);
  drawHUD(ctx);
  drawJoystick(ctx);
  if (G.tut) drawTutorial(ctx);
  if (fx.stamp) { // giant CLAIMED stamp
    const t = fx.stamp.t, sc = t < 0.14 ? 3.2 - 2.2 * (t / 0.14) : 1 + Math.sin(t * 6) * 0.015, a = t > 0.8 ? Math.max(0, 1 - (t - 0.8) / 0.3) : 1;
    ctx.save(); ctx.translate(W / 2, H * 0.36); ctx.rotate(-0.13); ctx.scale(sc, sc); ctx.globalAlpha = a;
    ctx.font = `900 ${Math.min(64, W * 0.17)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(fx.stamp.text).width;
    ctx.lineWidth = 8; ctx.strokeStyle = '#2bd66f'; ctx.strokeRect(-tw / 2 - 18, -40, tw + 36, 80);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(fx.stamp.text, 3, 5); ctx.fillStyle = '#2bd66f'; ctx.fillText(fx.stamp.text, 0, 0); ctx.restore();
  }
  if (fx.toast) { // short prompt, e.g. bounty slipped away
    const q = fx.toast, a = Math.min(1, q.t / 0.15, (2.8 - q.t) / 0.5), y0 = H * 0.3 + (1 - Math.min(1, q.t / 0.2)) * -14;
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.min(24, W * 0.062)}px ${FONT}`; const w1 = ctx.measureText(q.text).width;
    ctx.font = `700 ${Math.min(14, W * 0.037)}px ${FONT}`; const w2 = ctx.measureText(q.sub).width, bw = Math.min(W - 24, Math.max(w1, w2) + 36);
    ctx.fillStyle = 'rgba(12,14,24,.82)'; ctx.strokeStyle = q.col || '#ff5b5b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(W / 2 - bw / 2, y0 - 30, bw, 60, 14); ctx.fill(); ctx.stroke();
    ctx.font = `900 ${Math.min(24, W * 0.062)}px ${FONT}`; ctx.fillStyle = q.col || '#ff7a6a'; ctx.fillText(q.text, W / 2, y0 - 10);
    ctx.font = `700 ${Math.min(14, W * 0.037)}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(q.sub, W / 2, y0 + 15); ctx.restore();
  }
  if (view.debug) { ctx.fillStyle = '#0f0'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${view.fps | 0} fps  e:${G.enemies.length}`, 8 + safe.l, H - 8 - safe.b - 120); }
}

// guided first run: a pulsing hand on the stick, and an arrow ring around Kenny pointing at the nearest zone (never covers Kenny: the arrow sits on a ring around him)
function drawTutorial(ctx) {
  const T = G.tut, { W, H, zoom } = view, t = G.t;
  if (T.step === 0) {
    const bx = joyAnchor().x, by = joyAnchor().y, S = JOY_S, p = (t * 1.6) % 1, ph = t * 2.4;
    ctx.save(); ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 4; ctx.globalAlpha = 0.9 * (1 - p); ctx.beginPath(); ctx.arc(bx, by, (56 + 34 * p) * S + 8, 0, 7); ctx.stroke(); ctx.restore();
    if (!input.active) { const hx = bx + Math.cos(ph) * 30 * S, hy = by + 6 + Math.sin(ph) * 22 * S;
      ctx.save(); ctx.font = '40px system-ui, "Apple Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = 0.95; ctx.fillText('\u{1F446}', hx, hy + 20); ctx.restore(); }
  } else if (T.step >= 1 && T.step <= 3 && !G.activePin) {
    const k = G.kenny; let b = null, bd = 1e9; for (const p of G.pins) { const d = Math.hypot(p.x - k.x, p.y - k.y); if (d < bd) { bd = d; b = p; } }
    if (!b) return;
    const ang = Math.atan2(b.y - k.y, b.x - k.x), pul = 0.5 + 0.5 * Math.sin(t * 6), R = 62 + pul * 8, ax = view.kx + Math.cos(ang) * R, ay = view.ky - 14 + Math.sin(ang) * R, sz = 17 + pul * 3;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = 'rgba(10,10,20,.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, sz * 0.9); ctx.lineTo(-sz * 0.3, 0); ctx.lineTo(-sz * 0.7, -sz * 0.9); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    const zx = view.kx + (b.x - k.x) * zoom, zy = view.ky + (b.y - k.y) * zoom, p = (t * 1.1) % 1; // pulse on the zone itself when it is on screen
    if (zx > 0 && zx < W && zy > 60 && zy < H - 150) { ctx.save(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 5; ctx.globalAlpha = 0.85 * (1 - p); ctx.beginPath(); ctx.arc(zx, zy, (95 + 26 * p) * zoom, 0, 7); ctx.stroke(); ctx.restore(); }
  }
}

function nearestPin(x, y) {
  let b = null, bd = 1e9; for (const p of G.pins) { const d = Math.hypot(p.x - G.kenny.x, p.y - G.kenny.y); if (d < bd) { bd = d; b = p; } } return b;
}

function drawArrows(ctx, cx, cy, near) {
  const { W, H, zoom, safe } = view, pad = 38, top = 96 + safe.t, bot = H - 175 - safe.b, cyS = camY();
  const items = G.pins.map((p) => ({ x: p.x, y: p.y, col: p === near ? '#ffe27a' : 'rgba(255,255,255,.75)', big: p === near, label: 'Ξ' + p.value.toFixed(4) }));
  for (const p of G.pickups) if (p.kind !== 'coin') items.push({ x: p.x, y: p.y, col: (DROP_VIS[p.kind] || DROP_VIS.coin)[0], big: false, label: (DROP_VIS[p.kind] || DROP_VIS.coin)[2] });
  for (const it of items) {
    const sx = W / 2 + (it.x - cx) * zoom, sy = cyS + (it.y - cy) * zoom;
    if (sx > pad && sx < W - pad && sy > top && sy < bot) continue;
    const dx = sx - W / 2, dy = sy - (top + bot) / 2, ex = (W / 2 - pad), ey = ((bot - top) / 2);
    const k = Math.min(ex / (Math.abs(dx) || 1e-6), ey / (Math.abs(dy) || 1e-6)), ax = W / 2 + dx * k, ay = (top + bot) / 2 + dy * k, ang = Math.atan2(dy, dx);
    const sz = it.big ? 15 : 11;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang); ctx.fillStyle = it.col; ctx.strokeStyle = 'rgba(10,10,20,.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz * 0.7, sz * 0.85); ctx.lineTo(-sz * 0.35, 0); ctx.lineTo(-sz * 0.7, -sz * 0.85); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    ctx.font = `800 ${it.big ? 13 : 11}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lx = ax - Math.cos(ang) * 38, ly = ay - Math.sin(ang) * 22;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,10,20,.85)'; ctx.strokeText(it.label, lx, ly); ctx.fillStyle = it.col; ctx.fillText(it.label, lx, ly);
  }
}

function drawHUD(ctx) {
  const { W, safe } = view, t = safe.t + 12, l = safe.l + 12, r = safe.r + 12;
  // avatar + hearts
  ctx.save(); ctx.beginPath(); ctx.arc(l + 25, t + 25, 25, 0, 7); ctx.clip();
  if (avatar.complete && avatar.naturalWidth) ctx.drawImage(avatar, l, t, 50, 50); else { ctx.fillStyle = '#7d7a64'; ctx.fill(); }
  ctx.restore(); ctx.lineWidth = 3; ctx.strokeStyle = G.kenny.inv > 0 ? '#ff4b5c' : '#ffd45a'; ctx.beginPath(); ctx.arc(l + 25, t + 25, 25, 0, 7); ctx.stroke();
  for (let i = 0; i < 3; i++) drawHeart(ctx, l + 72 + i * 24, t + 14, 20, i < G.hearts);
  // owned upgrades (permanent for the run)
  const chips = [];
  if (G.upg.speed) chips.push(['#ffe45a', '»' + G.upg.speed]); if (G.upg.rapid) chips.push(['#7dffb0', '⚡' + G.upg.rapid]);
  if (G.upg.balls) chips.push(['#ff9a4a', '●' + G.upg.balls]); if (G.upg.wide) chips.push(['#8fd6ff', '◉' + G.upg.wide]);
  if (G.upg.freeze) chips.push(['#b9e8ff', '❄' + G.upg.freeze]); if (G.upg.shield) chips.push(['#7da8ff', '🛡' + G.upg.shield]);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 11px ${FONT}`;
  chips.forEach((c, i) => { const x = l + i * 28; ctx.fillStyle = c[0]; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, t + 58, 25, 17, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#14110f'; ctx.fillText(c[1], x + 12.5, t + 67); });
  { // active timed drop effects
    let ty2 = t + 80; for (const [n, left, col, max] of [['TURBO', G.turboT, '#ff7a3a', 5], ['MAGNET', G.magnetT, '#d77dff', 6]]) {
      if (left <= 0) continue; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(l, ty2, 88, 18, 9); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(l, ty2, Math.max(8, 88 * left / max), 18, 9); ctx.fill();
      ctx.fillStyle = '#14110f'; ctx.font = `900 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n + ' ' + Math.ceil(left) + 's', l + 44, ty2 + 10); ty2 += 22;
    }
  }
  // score + combo
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const cx = W / 2 + (safe.l - safe.r) / 2 + 10;
  ctx.font = `900 34px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,10,20,.85)'; const sc = String(G.score);
  ctx.strokeText(sc, cx, t + 34); ctx.fillStyle = '#fff'; ctx.fillText(sc, cx, t + 34);
  ctx.font = `800 12px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,10,20,.85)'; const eth = 'Ξ ' + G.eth.toFixed(4) + ' claimed';
  ctx.strokeText(eth, cx, t + 51); ctx.fillStyle = '#ffe27a'; ctx.fillText(eth, cx, t + 51);
  const pulse = 1 + Math.sin(G.t * 10) * 0.04 * G.combo;
  ctx.save(); ctx.translate(cx, t + 80); ctx.scale(pulse, pulse);
  const hue = Math.max(0, 50 - G.combo * 9);
  const hot = G.combo >= 5, lab = '×' + G.combo + (hot ? ' ON FIRE' : ' COMBO');
  ctx.font = `900 ${18 + G.combo}px ${FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,10,20,.85)'; ctx.strokeText(lab, 0, 0); ctx.fillStyle = `hsl(${hue},100%,62%)`; ctx.fillText(lab, 0, 0); ctx.restore();
  if (G.combo > 1) { // heat bar: drains as the combo cools; keep killing / claiming to hold it
    const bw = 96, bx = cx - bw / 2, by = t + 90, f = Math.max(0, Math.min(1, G.comboT / 5));
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(bx, by, bw, 7, 4); ctx.fill();
    ctx.fillStyle = f < 0.3 ? '#ff4b4b' : hot ? '#ff9a3a' : '#ffd45a'; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(4, bw * f), 7, 4); ctx.fill();
  }
  if (G.ev) { // active event pill
    const ev = G.ev, left = ev.kind === 'pump' || ev.kind === 'happy' ? ' ' + Math.ceil(ev.dur - ev.t) + 's' : '', col = ev.kind === 'pump' ? '#ffd45a' : ev.kind === 'stampede' ? '#ff5b5b' : ev.kind === 'happy' ? '#7dffb0' : '#3fe0d5';
    ctx.font = `900 12px ${FONT}`; const tw = ctx.measureText(ev.label + left).width + 20, py = t + 104;
    ctx.fillStyle = col; ctx.strokeStyle = '#14110f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - tw / 2, py, tw, 20, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14110f'; ctx.textBaseline = 'middle'; ctx.fillText(ev.label + left, cx, py + 11); ctx.textBaseline = 'alphabetic';
  }
  // timer ring
  const tx = W - r - 26, ty = t + 25, frac = Math.min(1, G.timeLeft / 63), low = G.timeLeft < 15;
  ctx.save(); if (low) { const ps = 1 + 0.07 * Math.max(0, Math.sin(G.t * (G.timeLeft < 8 ? 11 : 6.5))); ctx.translate(tx, ty); ctx.scale(ps, ps); ctx.translate(-tx, -ty); }
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(tx, ty, 23, 0, 7); ctx.stroke();
  ctx.strokeStyle = low ? '#ff4b4b' : '#3fe0d5'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(tx, ty, 23, -1.5708, -1.5708 + 6.2832 * frac); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.font = `900 20px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillStyle = low ? '#ff8a8a' : '#fff'; ctx.fillText(String(Math.ceil(G.timeLeft)), tx, ty + 1);
  ctx.restore();
}

function drawJoystick(ctx) { // arcade stick (like the joystick emoji): FIXED at bottom-centre; dark base, metal shaft, glossy red ball
  if (G.state !== 'play') return;
  const { W, H, safe } = view, S = JOY_S, R = 56;
  const bx = joyAnchor().x, by = joyAnchor().y;
  const kx = input.active ? (input.kx - bx) / S : 0, ky = input.active ? (input.ky - by) / S : 0;
  const LIFT = 30, BR = 22, pw = 2 * R + 36, ph = pw * 0.7, rad = 26;
  // safety net: fade the stick to 30% while Kenny's screen box overlaps it, ease back when clear
  const zm = view.zoom, over = Math.abs(view.kx - bx) < (pw / 2) * S + 20 * zm + 12 && view.ky + 14 * zm > by - (ph / 2 + LIFT + BR) * S - 12 && view.ky - 50 * zm < by + (ph / 2 + 12) * S + 12;
  view.joyA += ((over ? 0.3 : 1) - view.joyA) * 0.18;
  ctx.save(); ctx.translate(bx, by); ctx.scale(S, S); ctx.globalAlpha = (input.active ? 1 : 0.85) * view.joyA;
  const sg = ctx.createRadialGradient(0, ph * 0.42, 6, 0, ph * 0.42, pw * 0.62); sg.addColorStop(0, 'rgba(0,0,0,.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, ph * 0.42, pw * 0.62, ph * 0.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#12141c'; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2 + 12, pw, ph, rad); ctx.fill();
  const tg = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2); tg.addColorStop(0, '#3a3f52'); tg.addColorStop(1, '#232736');
  ctx.fillStyle = tg; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, rad); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, R * 0.98, R * 0.8, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#0c0e14'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 12, 0, 0, 7); ctx.fill();
  for (const [ox, oy, c] of [[pw / 2 - 20, ph / 2 - 16, '#ffd45a'], [pw / 2 - 38, ph / 2 - 11, '#4fb4e6']]) {
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(ox, oy + 2, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(ox, oy, 6, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(ox - 1.8, oy - 2, 2, 0, 7); ctx.fill();
  }
  const tx = kx, ty = ky - LIFT;
  ctx.lineCap = 'round'; ctx.strokeStyle = '#1a1c24'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = '#b9bfcc'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-2, -1); ctx.lineTo(tx - 2, ty - 1); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(tx + 3, ty + BR * 0.8, BR * 0.85, BR * 0.4, 0, 0, 7); ctx.fill();
  const bg = ctx.createRadialGradient(tx - 7, ty - 8, 2, tx, ty, BR + 2); bg.addColorStop(0, '#ff8a80'); bg.addColorStop(0.45, '#e8282f'); bg.addColorStop(1, '#7d0f16');
  ctx.fillStyle = bg; ctx.strokeStyle = '#4a0a0f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx, ty, BR, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(tx - 8, ty - 10, 7, 4.5, -0.6, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(tx + 9, ty + 9, 3, 0, 7); ctx.fill();
  ctx.restore();
  if (!input.active && G.t < 8 && !G.tut) { ctx.save(); ctx.globalAlpha = 0.9; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,10,20,.8)'; const hy = by - (ph / 2 + LIFT + 20) * S; ctx.strokeText('drag the joystick to move', bx, hy); ctx.fillStyle = '#fff'; ctx.fillText('drag the joystick to move', bx, hy); ctx.restore(); }
}
