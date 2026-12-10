// Fixed arcade joystick, bottom-centre. A touch must start on (or near) the stick to engage; the knob never leaves the base.
export const JOY_S = 0.82; // stick is drawn at 82% of its design size
export const input = { x: 0, y: 0, active: false, ax: 0, ay: 0, kx: 0, ky: 0, R: 56 * JOY_S };
const joy = { x: 195, y: 700 };
export function joyAnchor() { return joy; }
export function placeJoy(W, H, safeB) { joy.x = W / 2; joy.y = H - safeB - 88; input.ax = joy.x; input.ay = joy.y; if (!input.active) { input.kx = joy.x; input.ky = joy.y; } }
const R_GRAB = 56 * JOY_S * 1.3 + 22; // ~1.3x the base radius (base half-width ~ 74*JOY_S)
const keys = Object.create(null);
let pid = null;

function update(e) {
  let dx = e.clientX - input.ax, dy = e.clientY - input.ay;
  const d = Math.hypot(dx, dy), R = input.R;
  if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
  input.kx = input.ax + dx; input.ky = input.ay + dy;
  const mag = Math.min(1, Math.hypot(dx, dy) / R);
  if (mag < 0.08) { input.x = 0; input.y = 0; }
  else { const m = Math.hypot(dx, dy) || 1; input.x = (dx / m) * mag; input.y = (dy / m) * mag; }
}

export function initInput(el) {
  el.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    if (Math.hypot(e.clientX - joy.x, e.clientY - joy.y) > R_GRAB) return; // must start on/near the stick
    pid = e.pointerId;
    try { el.setPointerCapture(pid); } catch (err) { /* ignore */ }
    input.active = true;
    update(e); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { update(e); e.preventDefault(); } });
  const up = (e) => { if (e.pointerId !== pid) return; pid = null; input.active = false; input.x = 0; input.y = 0; input.kx = input.ax; input.ky = input.ay; };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { keys[e.code] = true; });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; input.active = false; input.x = input.y = 0; pid = null; });
}

// joystick axis, falling back to keyboard (desktop testing)
export function readAxis(out) {
  if (input.active) { out.x = input.x; out.y = input.y; return out; }
  let x = 0, y = 0;
  if (keys.ArrowLeft || keys.KeyA) x -= 1;
  if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) y -= 1;
  if (keys.ArrowDown || keys.KeyS) y += 1;
  const m = Math.hypot(x, y) || 1;
  out.x = x / m * (x || y ? 1 : 0); out.y = y / m * (x || y ? 1 : 0);
  return out;
}
