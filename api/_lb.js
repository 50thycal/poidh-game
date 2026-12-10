// Leaderboard logic (pure, testable). Scores are computed client-side, so this is NOT cheat-proof:
// we only clamp, sanity-check and rate-limit. No IPs are stored (only short-lived hashed counters in memory).
const crypto = require('crypto');

const MAX_ROWS = 200, MAX_SCORE = 150000, MAX_CLAIMS = 80;
const BAD = ['fuck', 'shit', 'cunt', 'bitch', 'nigg', 'fag', 'rape', 'nazi', 'hitler', 'slut', 'whore', 'dick', 'cock', 'pussy', 'penis', 'porn', 'sex', 'kkk', 'retard', 'twat', 'wank', 'cum', 'anus', 'tits', 'asshole'];

function cleanName(raw) {
  if (typeof raw !== 'string') return null;
  const n = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (n.length < 3 || n.length > 12) return null;
  if (!/^[A-Za-z0-9 _-]+$/.test(n)) return null;            // no dots, slashes, @ or symbols: kills urls and handles
  const flat = n.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4]/g, 'a').replace(/[5$]/g, 's').replace(/[^a-z]/g, '');
  if (BAD.some((w) => flat.includes(w))) return null;
  if (/(http|www|dotcom|dotcom)/.test(flat)) return null;
  return n;
}

function validate(body) {
  if (!body || typeof body !== 'object') return { error: 'bad request' };
  const name = cleanName(body.name);
  if (!name) return { error: 'name must be 3-12 letters/numbers (no links or rude words)' };
  const score = body.score, claims = body.claims, combo = body.combo;
  if (!Number.isInteger(score) || score < 1 || score > MAX_SCORE) return { error: 'score out of range' };
  if (!Number.isInteger(claims) || claims < 0 || claims > MAX_CLAIMS) return { error: 'claims out of range' };
  if (!Number.isInteger(combo) || combo < 1 || combo > 6) return { error: 'combo out of range' };
  if (score > claims * 8000 + 2500) return { error: 'score not plausible' };
  return { name, score, claims, combo };
}

// Keep each nickname's best run; rows sorted by score desc, earlier first on ties.
function addScore(rows, e, now = Date.now()) {
  const key = e.name.toLowerCase();
  const out = rows.filter((r) => r.n.toLowerCase() !== key || r.s > e.score);
  const had = rows.find((r) => r.n.toLowerCase() === key);
  if (!had || e.score > had.s) out.push({ n: e.name, s: e.score, c: e.claims, k: e.combo, d: now });
  out.sort((a, b) => b.s - a.s || a.d - b.d);
  const rows2 = out.slice(0, MAX_ROWS);
  const idx = rows2.findIndex((r) => r.n.toLowerCase() === key);
  return { rows: rows2, rank: idx < 0 ? null : idx + 1 };
}

// In-memory, per-instance, best effort. Keys are salted hashes that rotate daily; nothing is persisted.
const hits = new Map();
function limited(ip, kind, max, windowMs, now = Date.now()) {
  const salt = new Date(now).toISOString().slice(0, 10);
  const key = kind + ':' + crypto.createHash('sha256').update(salt + '|' + ip).digest('hex').slice(0, 16);
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
  return false;
}

module.exports = { cleanName, validate, addScore, limited, MAX_ROWS };
