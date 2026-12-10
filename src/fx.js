// Juice: particles, floaters, shake, hit-stop, flashes, stamp, polaroid snap.
const N = 420;
export const P = Array.from({ length: N }, () => ({ life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#fff', drag: 0 }));
let cursor = 0;
export const fx = { trauma: 0, flashA: 0, redA: 0, hitstop: 0, q: 1, stamp: null, toast: null, pops: [], poofs: [], cones: [], polaroids: [], floaters: [] };

export function emit(x, y, vx, vy, life, size, color, drag = 2) {
  const p = P[cursor]; cursor = (cursor + 1) % N;
  p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.size = size; p.color = color; p.drag = drag;
}
export function burst(x, y, n, speed, life, size, color, drag = 3) {
  n = Math.ceil(n * fx.q);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = speed * (0.35 + Math.random() * 0.65);
    emit(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + Math.random() * 0.5), size * (0.6 + Math.random() * 0.8), color, drag);
  }
}
export function floater(x, y, text, color = '#fff', size = 16) {
  if (fx.floaters.length > 40) fx.floaters.shift();
  fx.floaters.push({ x, y, text, color, size, life: 0.9, max: 0.9 });
}
export const shake = (a) => { fx.trauma = Math.min(1, Math.max(fx.trauma, a)); };
export const hitstop = (s) => { fx.hitstop = Math.max(fx.hitstop, s); };

export function updateFx(dt) {
  for (const p of P) {
    if (p.life <= 0) continue;
    p.life -= dt; const k = Math.exp(-p.drag * dt);
    p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = fx.floaters.length - 1; i >= 0; i--) { const f = fx.floaters[i]; f.life -= dt; f.y -= 38 * dt; if (f.life <= 0) fx.floaters.splice(i, 1); }
  for (let i = fx.cones.length - 1; i >= 0; i--) { fx.cones[i].life -= dt; if (fx.cones[i].life <= 0) fx.cones.splice(i, 1); }
  for (let i = fx.polaroids.length - 1; i >= 0; i--) { const p = fx.polaroids[i]; p.t += dt; if (p.t > 0.9) fx.polaroids.splice(i, 1); }
  fx.trauma = Math.max(0, fx.trauma - dt * 1.7);
  fx.flashA = Math.max(0, fx.flashA - dt * 3.2);
  fx.redA = Math.max(0, fx.redA - dt * 1.8);
  if (fx.stamp) { fx.stamp.t += dt; if (fx.stamp.t > 1.1) fx.stamp = null; }
  if (fx.toast) { fx.toast.t += dt; if (fx.toast.t > 2.8) fx.toast = null; }
  for (let i = fx.poofs.length - 1; i >= 0; i--) { fx.poofs[i].t += dt; if (fx.poofs[i].t > 0.55) fx.poofs.splice(i, 1); }
  for (let i = fx.pops.length - 1; i >= 0; i--) { fx.pops[i].t += dt; if (fx.pops[i].t > 0.9) fx.pops.splice(i, 1); }
}
export function resetFx() {
  for (const p of P) p.life = 0;
  fx.trauma = fx.flashA = fx.redA = fx.hitstop = 0; fx.stamp = null; fx.toast = null; fx.pops.length = 0; fx.poofs.length = 0; fx.cones.length = 0; fx.polaroids.length = 0; fx.floaters.length = 0;
}
