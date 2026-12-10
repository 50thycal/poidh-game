import { G, newRun, update } from './game.js';
import { render, view } from './render.js';
import { initInput } from './input.js';
import { fx, updateFx } from './fx.js';
import { KENNY } from './sprites.js';
import { unlock, sfx, toggleMute, muted } from './audio.js';

const params = new URLSearchParams(location.search);
view.debug = params.has('debug'); G.auto = params.has('auto');
const cv = document.getElementById('game'), ctx = cv.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const titleEl = $('title'), endEl = $('end'), safeEl = $('safe');

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), W = window.innerWidth, H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  view.W = W; view.H = H; view.dpr = dpr; view.zoom = Math.max(0.5, Math.min(1.2, Math.min(W, H) / 520));
  const cs = getComputedStyle(safeEl);
  view.safe = { t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0 };
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120)); resize();
initInput(cv);

// ---- DOM overlays ----
function drawBigKenny(id, set, t) {
  const c = $(id), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
  const fr = KENNY[set][((t * 3) | 0) % KENNY[set].length]; x.drawImage(fr, 0, 0, c.width, c.height);
}
function showTitle() { G.state = 'title'; $('bestT').textContent = G.best ? 'BEST ' + G.best : ''; endEl.classList.remove('show'); titleEl.classList.add('show'); }
let endShownAt = 0;
G.onEnd = () => {
  setTimeout(() => {
    $('grade').textContent = G.grade; $('endScore').textContent = G.score;
    $('endT').textContent = G.hearts <= 0 ? 'GOT RUGGED' : 'BOUNTIES CLAIMED';
    $('endStats').textContent = `${G.claims} claims · ${G.kills} scammers busted · Ξ${G.eth.toFixed(4)}`;
    $('bestE').textContent = G.newBest ? 'NEW BEST!' : 'BEST ' + G.best;
    endEl.classList.add('show'); endShownAt = performance.now();
  }, 500);
};
// Share: only OPENS an X compose window; the player posts it themselves. No API, no keys.
const SITE = 'https://poidh-game.vercel.app';
function shareRun() {
  const text = `I scored ${G.score} (x${G.maxCombo} combo, ${G.claims} bounties claimed) in PROOF OR RUG, a one-thumb game for the @poidhxyz bounty. Can you beat me?`;
  const url = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SITE);
  const w = window.open(url, '_blank', 'noopener');
  if (!w) { if (navigator.share) navigator.share({ text, url: SITE }).catch(() => {}); else location.href = url; }
}
function start() {
  unlock(); sfx.start(); titleEl.classList.remove('show'); endEl.classList.remove('show'); newRun();
}
titleEl.addEventListener('pointerdown', (e) => { if (e.target.closest('a,#snd')) return; start(); });
$('again').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (performance.now() - endShownAt < 800) return; start(); });
$('share').addEventListener('click', shareRun);
$('snd').addEventListener('pointerdown', (e) => { e.stopPropagation(); unlock(); const m = toggleMute(); $('snd').textContent = 'sound: ' + (m ? 'off' : 'on'); });
$('snd').textContent = 'sound: ' + (muted ? 'off' : 'on');
document.addEventListener('visibilitychange', () => { last = performance.now(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!e.target.closest('#end.show')) e.preventDefault(); }, { passive: false });

if (params.has('auto')) { showTitle(); setTimeout(start, 100); } else showTitle();

// ---- loop ----
let last = performance.now(), slow = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  view.fps += (1 / Math.max(real, 0.001) - view.fps) * 0.05;
  slow = real > 0.022 ? slow + real : Math.max(0, slow - real); fx.q = slow > 2 ? 0.5 : 1;
  if (G.state === 'play') {
    if (fx.hitstop > 0) { fx.hitstop -= real; updateFx(real * 0.0); fx.trauma = Math.max(0, fx.trauma - real * 1.7); }
    else { let dt = real; while (dt > 0) { const s = Math.min(dt, 1 / 30); update(s); dt -= s; if (G.state !== 'play') break; } }
  } else { G.t += real; updateFx(real); }
  render(ctx);
  if (G.state === 'title') drawBigKenny('kT', 'idle', G.t);
  else if (G.state === 'end' && endEl.classList.contains('show')) drawBigKenny('kE', 'cheer', G.t * 2);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (view.debug) { window.__porug = G; window.__new = newRun; window.__step = (sec) => { for (let i = 0; i < sec * 60 && G.state === 'play'; i++) { if (fx.hitstop > 0) { fx.hitstop -= 1 / 60; continue; } update(1 / 60); } }; }
