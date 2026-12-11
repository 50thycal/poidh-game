import { G, newRun, update, UPGRADES, choosePick, tickPick, tutSkip, tutDone } from './game.js';
import { render, view } from './render.js';
import { initInput, placeJoy } from './input.js';
import { fx, updateFx } from './fx.js';
import { KENNY } from './sprites.js';
import { unlock, sfx, toggleMute, muted, audioFrame } from './audio.js';
import { nick, fetchTop, postScore } from './leaderboard.js';
import { pt, ptFrame, ptOnStatus } from './playtest.js';
import { getTutSeen } from './store.js';

const params = new URLSearchParams(location.search);
view.debug = params.has('debug'); G.auto = params.has('auto');
const cv = document.getElementById('game'), ctx = cv.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const titleEl = $('title'), endEl = $('end'), safeEl = $('safe');

function resize() {
  const vv = window.visualViewport, dpr = Math.min(window.devicePixelRatio || 1, 2);
  // real visible size (mobile browser chrome shrinks it); the canvas is pinned to exactly this so the joystick and Kenny line up with what is on screen
  const W = Math.round(Math.min(window.innerWidth, vv ? vv.width : 1e5)), H = Math.round(Math.min(window.innerHeight, vv ? vv.height : 1e5));
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  view.W = W; view.H = H; view.dpr = dpr; view.zoom = Math.max(0.5, Math.min(1.2, Math.min(W, H) / 520));
  const cs = getComputedStyle(safeEl);
  view.safe = { t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0 };
  placeJoy(W, H, view.safe.b);
}
addEventListener('resize', resize); if (window.visualViewport) window.visualViewport.addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120)); resize();
initInput(cv);

// ---- DOM overlays ----
function drawBigKenny(id, set, t) {
  const c = $(id), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height);
  const fr = KENNY[set][((t * 3) | 0) % KENNY[set].length]; x.drawImage(fr, 0, 0, c.width, c.height);
}
function showTitle() { G.state = 'title'; $('bestT').textContent = G.best ? 'BEST ' + G.best : ''; endEl.classList.remove('show'); titleEl.classList.add('show'); }
let endShownAt = 0;
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const pickOf = (a) => a[(Math.random() * a.length) | 0];
const SUB = {
  rug: ['the scammers had a field day', 'you got rugged. classic', 'trust nobody. especially bots', 'that one was a honeypot'],
  time: ['the clock never claims a bounty', 'pics or it didn\'t happen. no pics', 'someone else got the proof', 'the bounty board moved on without you'],
  win: ['pics. it happened', 'proof secured. rugs avoided', 'the bounty board salutes you', 'certified proof-of-run'],
};
function upChips() {
  const u = G.upg, c = [], lv = (n, l) => (l > 1 ? n + ' ×' + l : n);
  if (u.speed) c.push(['#ffe45a', lv('SPEED', u.speed)]); if (u.rapid) c.push(['#7dffb0', lv('RAPID FLASH', u.rapid)]);
  if (u.balls) c.push(['#ff9a4a', lv('MORE HOOPS', u.balls)]); if (u.wide) c.push(['#8fd6ff', lv('BIGGER FLASH', u.wide)]);
  if (u.freeze) c.push(['#b9e8ff', lv('FREEZE FLASH', u.freeze)]); if (u.shieldN) c.push(['#7da8ff', lv('SHIELD', u.shieldN)]); if (u.timeN) c.push(['#3fe0d5', 'TIME +' + u.timeN * 5 + 's']);
  return c;
}
G.onEnd = () => {
  card = null; $('saveImg').style.display = 'none';
  setTimeout(() => {
    prepCard();
    const kind = G.hearts <= 0 ? 'rug' : G.claims > 0 ? 'win' : 'time', timeUp = G.hearts > 0 && G.timeLeft <= 0;
    const t = $('endT'); t.className = 't' + (G.hearts <= 0 ? ' stamp rug' : timeUp && G.claims === 0 ? ' stamp time' : timeUp ? ' stamp time' : '');
    t.textContent = G.hearts <= 0 ? 'GOT RUGGED' : G.claims === 0 ? "TIME'S UP, NO PROOF" : 'RAN OUT OF TIME';
    $('endSub').textContent = pickOf(SUB[G.hearts <= 0 ? 'rug' : 'time']);
    $('grade').textContent = G.grade; $('endScore').textContent = G.score;
    $('endStats').textContent = `${pl(G.claims, 'claim', 'claims')} · ${pl(G.kills, 'scammer', 'scammers')} busted · Ξ${G.eth.toFixed(4)}`;
    const ch = upChips(); $('endUps').innerHTML = ch.length ? ch.map((c) => `<span style="background:${c[0]}">${c[1]}</span>`).join('') : '<span class="none">no upgrades this run</span>';
    $('bestE').textContent = G.newBest ? 'NEW BEST!' : 'BEST ' + G.best;
    endEl.classList.add('show'); endShownAt = performance.now(); loadEndBoard(); void kind;
  }, 500);
};
// Share: only OPENS an X compose window; the player posts it themselves. No API, no keys.
const SITE = 'https://poidh-game.vercel.app';
// ---- share: native share sheet with the real score image when possible, else the X compose window. Nothing is ever posted automatically.
let card = null; // {page, text, qs, blob promise}
function prepCard() {
  const u = G.upg, up = (u.speed || 0) + (u.rapid ? 'r' : '') + (u.balls ? 'b' : '') + (u.wide ? 'w' : '');
  const id = (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).slice(-8); // unique per share so X never serves a stale card
  const rugged = G.hearts <= 0;
  const page = `${SITE}/s?c=${G.score}.${G.claims}.${G.kills}.${G.maxCombo}.${G.grade}.${rugged ? 'r' : 't'}.${up || 0}.${id}`;
  const img = `${SITE}/api/og?score=${G.score}&claims=${G.claims}&kills=${G.kills}&combo=${G.maxCombo}&grade=${G.grade}&end=${rugged ? 'rugged' : 'time'}&u=${up || 0}&i=${id}`;
  const text = `I scored ${G.score} (x${G.maxCombo} combo, ${pl(G.claims, 'bounty', 'bounties')} claimed) in PROOF OR RUG, a game made for the @poidhxyz bounty. Can you beat me?`;
  card = { page, text, blob: fetch(img).then((r) => (r.ok ? r.blob() : null)).then((b) => (b && /image/.test(b.type) ? b : null)).catch(() => null) };
  $('saveImg').style.display = '';
  return card;
}
async function shareRun() {
  const c = card || prepCard();
  const blob = await c.blob;
  if (blob && navigator.canShare && navigator.share) {
    const file = new File([blob], 'proof-or-rug-score.png', { type: 'image/png' });
    try {
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: c.text + '\n' + c.page }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; } // cancelled: do nothing
  }
  window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(c.text) + '&url=' + encodeURIComponent(c.page), '_blank', 'noopener') || (location.href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(c.text) + '&url=' + encodeURIComponent(c.page));
}
async function saveImage() {
  const c = card || prepCard(), blob = await c.blob, ov = $('cardOv');
  if (!blob) { $('cardMsg').textContent = 'image is not available right now, try again later'; $('cardImg').removeAttribute('src'); $('cardDl').style.display = 'none'; }
  else { const url = URL.createObjectURL(blob); $('cardImg').src = url; $('cardDl').href = url; $('cardDl').style.display = ''; $('cardMsg').textContent = 'press and hold the picture to save it, then attach it to your post'; }
  ov.classList.add('show');
}
function start(forceTut) {
  const tut = forceTut === true || params.has('tut') || (!G.auto && !getTutSeen()); // first run is the guided one; HOW TO PLAY replays it
  unlock(); sfx.start(); titleEl.classList.remove('show'); endEl.classList.remove('show'); newRun(undefined, tut);
}
titleEl.addEventListener('pointerdown', (e) => { if (e.target.closest('a,#snd,#lbBtn,#howBtn')) return; start(); });
$('howBtn').addEventListener('click', () => start(true));
// ---- guided first run UI: one big friendly card per step, auto-advances in game.js; SKIP leaves it any time
const COACH = [
  ['\u{1F579}\uFE0F', 'Drag the joystick', 'Run Kenny around the city'],
  ['\u{1F3AF}', 'Find the glowing circle', 'That\'s a bounty! Run into it and stay in the zone.'],
  ['\u{1F4F8}', 'Stay inside the circle', 'Kenny acts out the bounty and snaps the proof on his own'],
  ['\u26A0\uFE0F', 'Watch out for rugs!', 'Scammers, bots and rugs cost hearts. Kenny flashes and throws hoops on his own. Stay in the zone!'],
];
let coachShown = -1;
function syncCoach() {
  const s = G.state === 'play' && G.tut ? G.tut.step : -1;
  if (s === coachShown) return; coachShown = s;
  const c = $('coach'), r = $('rules');
  if (s < 0 || s > 3) { c.classList.remove('show'); c.dataset.on = ''; r.classList.toggle('show', s === 4); if (s === 4) r.dataset.at = performance.now(); return; }
  r.classList.remove('show'); c.classList.remove('show'); // old card fades out slowly, then the next one fades in
  const first = !c.dataset.on; c.dataset.on = '1';
  setTimeout(() => { if (coachShown !== s) return; $('coachI').textContent = COACH[s][0]; $('coachT').textContent = COACH[s][1]; $('coachD').textContent = COACH[s][2]; $('coachN').textContent = (s + 1) + '/4   ' + '\u25CF'.repeat(s + 1) + '\u25CB'.repeat(3 - s); c.classList.add('show'); }, first ? 0 : 450);
}
$('coachSkip').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); tutSkip(); });
$('rulesGo').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (performance.now() - Number($('rules').dataset.at) < 500) return; tutDone(); });
$('again').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (performance.now() - endShownAt < 800) return; start(); });
$('share').addEventListener('click', shareRun);
$('saveImg').addEventListener('click', saveImage);
$('cardClose').addEventListener('click', () => $('cardOv').classList.remove('show'));

// ---- playtest mode (only with ?pt=name): visible tag on the title, log status + COPY LOG fallback on the end screen
if (pt.on) {
  $('ptTag').textContent = 'PLAYTEST MODE - this run is logged (tester: ' + pt.name + ')'; $('ptTag').style.display = ''; $('ptBox').style.display = '';
  const st = () => { $('ptStat').textContent = pt.status === 'sent' ? 'run log sent' : pt.status === 'failed' ? 'could not send the log. tap COPY LOG and paste it into a message' : pt.status === 'sending' ? 'sending run log...' : ''; };
  ptOnStatus(st);
  $('ptCopy').addEventListener('click', async () => {
    const txt = JSON.stringify(pt.last || {}); let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand('copy'); } catch { /* ignore */ } ta.remove(); }
    $('ptStat').textContent = ok ? 'log copied. paste it into a message' : 'copy failed. long-press the text below to copy'; if (!ok) { $('ptRaw').style.display = ''; $('ptRaw').value = txt; }
  });
}
// ---- leaderboard UI (everything here fails soft: offline just hides the form) ----
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function renderList(el, top, me, rank, max) {
  const rows = top.slice(0, max).map((r, i) => `<li class="${me && r.n.toLowerCase() === me.toLowerCase() ? 'me' : ''}"><span class="rk">${i + 1}</span><span>${esc(r.n)}</span><span class="sc">${r.s}</span></li>`);
  if (me && rank && rank > max) { const mine = top[rank - 1]; rows.push('<li class="gap">&hellip;</li>', `<li class="me"><span class="rk">${rank}</span><span>${esc(me)}</span><span class="sc">${mine ? mine.s : G.score}</span></li>`); }
  el.innerHTML = rows.join('');
}
let runId = 0, posted = false, posting = false;
async function loadEndBoard() {
  const my = ++runId; posted = false; posting = false;
  const form = $('lbForm'), stat = $('lbStat'), list = $('lbList'), nk = $('nick'), btn = $('post');
  list.innerHTML = ''; stat.className = 'lbstat'; stat.textContent = ''; nk.value = nick.get(); btn.disabled = false;
  form.style.display = G.score > 0 ? '' : 'none';
  const r = await fetchTop();
  if (my !== runId) return;
  if (r.offline) { form.style.display = 'none'; stat.className = 'lbstat off'; stat.textContent = 'leaderboard is warming up, check back soon'; return; }
  if (r.top) renderList(list, r.top, null, null, 10);
  stat.textContent = G.score > 0 ? 'pick a nickname to post your score' : '';
  if (G.score > 0 && nick.valid(nk.value)) setTimeout(() => { if (my === runId && !posted && document.activeElement !== nk) submitScore(); }, 1500);
}
async function submitScore() {
  if (posted || posting) return;
  const nk = $('nick'), stat = $('lbStat'), name = nk.value.trim();
  if (!nick.valid(name)) { stat.className = 'lbstat err'; stat.textContent = 'nickname: 3-12 letters, numbers, space, _ or -'; return; }
  posting = true; $('post').disabled = true; stat.className = 'lbstat'; stat.textContent = 'posting…'; const my = runId;
  const r = await postScore(name, G.score, G.claims, G.maxCombo);
  posting = false; if (my !== runId) return;
  if (r.offline) { stat.className = 'lbstat off'; stat.textContent = 'leaderboard is warming up, check back soon'; $('lbForm').style.display = 'none'; return; }
  if (r.error) { stat.className = 'lbstat err'; stat.textContent = r.error; $('post').disabled = false; return; }
  nick.set(name); posted = true; $('lbForm').style.display = 'none';
  stat.className = 'lbstat'; stat.textContent = r.rank ? `YOU'RE #${r.rank} OF ${r.total}` : `posted! (${r.total} players)`;
  renderList($('lbList'), r.top, name, r.rank, 10);
}
$('post').addEventListener('click', submitScore);
$('nick').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); submitScore(); } });
$('nick').addEventListener('blur', () => { if (nick.valid($('nick').value)) setTimeout(submitScore, 150); });
$('lbBtn').addEventListener('click', async () => {
  $('lb').classList.add('show'); $('lbStat2').className = 'lbstat'; $('lbStat2').textContent = 'loading…'; $('lbList2').innerHTML = '';
  const r = await fetchTop();
  if (r.offline) { $('lbStat2').className = 'lbstat off'; $('lbStat2').textContent = 'leaderboard is warming up, check back soon'; return; }
  $('lbStat2').textContent = r.top.length ? `top ${Math.min(50, r.top.length)} of ${r.total}` : 'no scores yet. be the first!';
  renderList($('lbList2'), r.top, nick.get(), null, 50);
});
$('lbClose').addEventListener('click', () => $('lb').classList.remove('show'));
// mute: the title-screen text button and the always-visible round button share one state (saved in localStorage)
function syncMute(m) { $('snd').textContent = 'sound: ' + (m ? 'off' : 'on'); $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-label', m ? 'unmute' : 'mute'); $('mute').classList.toggle('off', m); }
for (const id of ['snd', 'mute']) $(id).addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); unlock(); const m = toggleMute(); syncMute(m); if (!m) sfx.tap(); });
syncMute(muted);
// UI tap sound on every button/link (the upgrade cards and the mute toggle have their own)
document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('button,a,.lnk2') && !e.target.closest('.pc,#snd,#mute')) sfx.tap(); }, true);
document.addEventListener('visibilitychange', () => { last = performance.now(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!e.target.closest('#end.show,#lb.show')) e.preventDefault(); }, { passive: false });

if (params.has('auto')) { showTitle(); setTimeout(start, 100); } else showTitle();

// ---- upgrade cards (pick 1 of 3, auto-picks after 5s) ----
const pickEl = $('pick'); let pickShown = null;
function syncPickUI() {
  if (G.pick === pickShown) { if (G.pick) $('pickBar').style.width = Math.max(0, G.pick.t / G.pick.max * 100) + '%'; return; }
  pickShown = G.pick;
  if (!G.pick) { pickEl.classList.remove('show'); return; }
  $('pickCards').innerHTML = G.pick.opts.map((id) => { const u = UPGRADES[id], l = u.lv(); return `<button type="button" class="pc" data-id="${id}" style="--c:${u.col}"><span class="pi">${u.icon}</span><span class="pt"><b>${u.name} <em>LV ${l + 1}</em></b><i>${u.desc(l)}</i></span></button>`; }).join('');
  pickEl.dataset.at = performance.now(); pickEl.classList.add('show');
}
pickEl.addEventListener('pointerdown', (e) => {
  e.stopPropagation(); const b = e.target.closest('.pc'); if (!b || performance.now() - Number(pickEl.dataset.at) < 450) return; // brief arm delay so a thumb leaving the joystick can't mis-tap
  e.preventDefault(); choosePick(b.dataset.id);
});

// ---- loop ----
let last = performance.now(), slow = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  view.fps += (1 / Math.max(real, 0.001) - view.fps) * 0.05;
  slow = real > 0.022 ? slow + real : Math.max(0, slow - real); fx.q = slow > 2 ? 0.5 : 1;
  if (G.state === 'play' && G.pick) { tickPick(real); G.t += real; updateFx(real); }
  else if (G.state === 'play') {
    if (fx.hitstop > 0) { fx.hitstop -= real; updateFx(real * 0.0); fx.trauma = Math.max(0, fx.trauma - real * 1.7); }
    else { let dt = real; while (dt > 0) { const s = Math.min(dt, 1 / 30); update(s); dt -= s; if (G.state !== 'play') break; } }
  } else { G.t += real; updateFx(real); }
  if (G.state === 'play') ptFrame(real, G.t, G.timeLeft);
  syncPickUI(); syncCoach();
  audioFrame(G.state, G.combo, G.timeLeft, !!G.pick);
  render(ctx);
  if (G.state === 'title') drawBigKenny('kT', 'idle', G.t);
  else if (G.state === 'end' && endEl.classList.contains('show')) drawBigKenny('kE', 'cheer', G.t * 2);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (view.debug) { window.__porug = G; window.__new = newRun; window.__step = (sec) => { for (let i = 0; i < sec * 60 && G.state === 'play'; i++) { if (fx.hitstop > 0) { fx.hitstop -= 1 / 60; continue; } update(1 / 60); } }; }
