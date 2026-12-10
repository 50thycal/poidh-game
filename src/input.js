// ONE floating joystick. Touch anywhere in play -> joystick anchors under the thumb.
export const input = { x: 0, y: 0, active: false, ax: 0, ay: 0, kx: 0, ky: 0, R: 56 };
const keys = Object.create(null);
let pid = null;

function update(e) {
  let dx = e.clientX - input.ax, dy = e.clientY - input.ay;
  const d = Math.hypot(dx, dy);
  const R = input.R;
  if (d > R) { // drag the base along so the thumb never "loses" the stick
    input.ax += dx - (dx / d) * R;
    input.ay += dy - (dy / d) * R;
    dx = (dx / d) * R; dy = (dy / d) * R;
  }
  input.kx = input.ax + dx; input.ky = input.ay + dy;
  const mag = Math.min(1, Math.hypot(dx, dy) / R);
  if (mag < 0.08) { input.x = 0; input.y = 0; }
  else { const m = Math.hypot(dx, dy) || 1; input.x = (dx / m) * mag; input.y = (dy / m) * mag; }
}

export function initInput(el) {
  el.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    pid = e.pointerId;
    try { el.setPointerCapture(pid); } catch (err) { /* ignore */ }
    input.active = true; input.ax = input.kx = e.clientX; input.ay = input.ky = e.clientY;
    update(e); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { update(e); e.preventDefault(); } });
  const up = (e) => { if (e.pointerId !== pid) return; pid = null; input.active = false; input.x = 0; input.y = 0; };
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
