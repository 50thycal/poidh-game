// Opt-in playtest logging. ACTIVE ONLY when the URL has ?pt=<tester-name>; for everyone else every export here is a no-op and nothing is sent.
// Logged: tester name (from the URL), build, seed, times, result, event timeline, device/browser + viewport + pixel ratio. No IPs, no cookies, no other personal data.
import { muted } from './audio.js';

const raw = (() => { try { return new URLSearchParams(location.search).get('pt') || ''; } catch { return ''; } })();
const name = /^[A-Za-z0-9_-]{1,24}$/.test(raw.trim()) ? raw.trim() : '';
export const pt = { on: !!name, name, last: null, status: '' };

const VER = 'pt1', MAX_EV = 240;
let rec = null, errs = [], runNo = 0, fpsN = 0, fpsT = 0, fpsMin = 1e9, winN = 0, winT = 0, nextTl = 0;
if (pt.on) {
  try { runNo = Number(sessionStorage.getItem('porug.ptRuns') || 0); } catch { /* private mode */ }
  const addErr = (m) => { if (errs.length < 10) errs.push(String(m).slice(0, 160)); };
  addEventListener('error', (e) => addErr((e.message || 'error') + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || 0)));
  addEventListener('unhandledrejection', (e) => addErr('promise: ' + ((e.reason && (e.reason.message || e.reason)) || 'rejected')));
}
const r1 = (n) => Math.round(n * 10) / 10;
function device() { // trimmed UA: device/browser family only, not the full string
  const u = navigator.userAgent || '';
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'other';
  const br = /EdgA?\//.test(u) ? 'Edge' : /FxiOS|Firefox/.test(u) ? 'Firefox' : /CriOS|Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'other';
  return os + ' ' + br;
}
let clock = () => 0; export const ptClock = (fn) => { clock = fn; };

export function ptStart(seed, tutorial) {
  if (!pt.on) return;
  runNo++; try { sessionStorage.setItem('porug.ptRuns', String(runNo)); } catch { /* ignore */ }
  rec = { tester: name, v: VER, seed, t0: Date.now(), run: runNo, tutorial: !!tutorial, dev: device(), vp: innerWidth + 'x' + innerHeight, dpr: Math.round((devicePixelRatio || 1) * 100) / 100, muted0: !!muted, ev: [], tl: [] };
  fpsN = fpsT = winN = winT = 0; fpsMin = 1e9; nextTl = 0; pt.last = null; pt.status = '';
}
export function ptLog(code, a, b) {
  if (!rec || rec.ev.length >= MAX_EV) return;
  const e = [r1(clock()), code]; if (a !== undefined) e.push(a); if (b !== undefined) e.push(b); rec.ev.push(e);
}
export function ptFrame(dt, t, timeLeft) { // once per play frame
  if (!rec || dt <= 0) return;
  fpsN++; fpsT += dt; winN++; winT += dt; if (winT >= 1) { if (t > 2) fpsMin = Math.min(fpsMin, winN / winT); winN = winT = 0; }
  if (t >= nextTl && rec.tl.length < 30) { rec.tl.push([Math.round(t), Math.max(0, r1(timeLeft))]); nextTl = t + 5; }
}
export function ptEnd(G, reason) {
  if (!rec) return null;
  const r = rec; rec = null;
  r.t1 = Date.now(); r.dur = r1((r.t1 - r.t0) / 1000); r.end = reason; r.score = G.score; r.claims = G.claims; r.kills = G.kills; r.combo = G.maxCombo; r.hearts = G.hearts;
  r.upg = r.ev.filter((e) => e[1] === 'cp' && e[2]).map((e) => [e[0], e[2]]);
  r.fps = { avg: fpsT ? Math.round(fpsN / fpsT) : 0, min: fpsMin < 1e8 ? Math.round(fpsMin) : 0 };
  r.muted1 = !!muted; r.errs = errs.slice(); errs = [];
  pt.last = r; send(r); return r;
}
async function send(r) {
  pt.status = 'sending'; const body = JSON.stringify(r); render();
  try {
    const res = await fetch('/api/playtest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 60000, cache: 'no-store' });
    pt.status = res.ok ? 'sent' : 'failed';
  } catch { pt.status = 'failed'; }
  render();
}
let render = () => {}; export const ptOnStatus = (fn) => { render = fn; };
