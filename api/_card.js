// Strict parsing of share-card params. Only clamped integers and allowlisted enums ever get through; no free text is ever reflected.
const int = (v, lo, hi, d = 0) => { const n = parseInt(Array.isArray(v) ? v[0] : v, 10); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const pick = (v, allow, d) => { v = Array.isArray(v) ? v[0] : v; return allow.includes(v) ? v : d; };
function parseCard(q) {
  if (q && q.c) { const p = String(Array.isArray(q.c) ? q.c[0] : q.c).split('.'); q = { score: p[0], claims: p[1], kills: p[2], combo: p[3], grade: p[4], end: p[5] === 'r' ? 'rugged' : 'time', u: p[6], i: p[7] }; } // short form: /s?c=score.claims.kills.combo.grade.r|t.upgrades.id
  const u = String(Array.isArray(q.u) ? q.u[0] : q.u || '').replace(/[^0-9a-z]/g, '').slice(0, 5); // e.g. "3rbw": speed level, then rapid/ball/wide flags
  const sp = int(u[0], 0, 3), flags = u.slice(1);
  return {
    score: int(q.score, 0, 150000), claims: int(q.claims, 0, 80), kills: int(q.kills, 0, 2000), combo: int(q.combo, 1, 6, 1),
    grade: pick(q.grade, ['S', 'A', 'B', 'C'], 'C'), end: pick(q.end, ['rugged', 'time'], 'time'),
    sp, rf: flags.includes('r'), db: flags.includes('b'), wf: flags.includes('w'),
    id: String(Array.isArray(q.i) ? q.i[0] : q.i || '').replace(/[^0-9a-z]/gi, '').slice(0, 12),
  };
}
const qs = (c) => `score=${c.score}&claims=${c.claims}&kills=${c.kills}&combo=${c.combo}&grade=${c.grade}&end=${c.end}&u=${c.sp}${c.rf ? 'r' : ''}${c.db ? 'b' : ''}${c.wf ? 'w' : ''}${c.id ? '&i=' + c.id : ''}`;
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
module.exports = { parseCard, qs, plural };
