// POST /api/playtest            one run log (sent by the game only when the URL has ?pt=<name>)
// GET  /api/playtest?list       all run logs, newest first. Needs the secret in the x-playtest-key header (or ?key=) matching env PLAYTEST_KEY.
// Storage: Vercel Blob, one JSON per run at playtest/<tester>/<timestamp>.json (same auth as /api/scores: BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID + OIDC).
// If PLAYTEST_KEY is unset the list endpoint refuses and nothing else is affected. No IPs are stored (only the in-memory hashed rate-limit counters from _lb.js).
const crypto = require('crypto');
const { limited } = require('./_lb');

const MAX_BODY = 12000;
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').slice(0, n) : '');
const scalar = (v) => (typeof v === 'number' ? Math.round(num(v, -1e7, 1e7) * 10) / 10 : str(v, 60));

function sanitize(b) { // only known fields survive; everything is clamped
  if (!b || typeof b !== 'object' || !/^[A-Za-z0-9_-]{1,24}$/.test(b.tester || '')) return null;
  const out = {
    tester: b.tester, v: str(b.v, 12), build: str(process.env.VERCEL_GIT_COMMIT_SHA || '', 40).slice(0, 12) || 'unknown', seed: num(b.seed, 0, 4294967295), run: num(b.run, 0, 9999),
    t0: num(b.t0, 0, 4e12), t1: num(b.t1, 0, 4e12), dur: num(b.dur, 0, 3600), end: b.end === 'rugged' ? 'rugged' : 'time',
    score: num(b.score, 0, 1e7), claims: num(b.claims, 0, 500), kills: num(b.kills, 0, 5000), combo: num(b.combo, 0, 10), hearts: num(b.hearts, 0, 10),
    tutorial: !!b.tutorial, dev: str(b.dev, 30), vp: str(b.vp, 14), dpr: num(b.dpr, 0, 10), muted0: !!b.muted0, muted1: !!b.muted1,
    fps: { avg: num(b.fps && b.fps.avg, 0, 1000), min: num(b.fps && b.fps.min, 0, 1000) },
    tl: (Array.isArray(b.tl) ? b.tl : []).slice(0, 30).map((e) => [num(e[0], 0, 3600), num(e[1], 0, 200)]),
    upg: (Array.isArray(b.upg) ? b.upg : []).slice(0, 40).map((e) => [num(e[0], 0, 3600), str(e[1], 20)]),
    errs: (Array.isArray(b.errs) ? b.errs : []).slice(0, 10).map((e) => str(e, 160)),
    ev: (Array.isArray(b.ev) ? b.ev : []).slice(0, 240).map((e) => (Array.isArray(e) ? e.slice(0, 4).map((x, i) => (i === 0 ? num(x, 0, 3600) : scalar(x))) : null)).filter((e) => e && typeof e[1] === 'string'),
  };
  if (!out.t0 || !out.t1 || out.t1 < out.t0) return null;
  return out;
}
function keyOk(req) {
  const want = process.env.PLAYTEST_KEY; if (!want) return null;
  const got = String(req.headers['x-playtest-key'] || (req.query && req.query.key) || '');
  const a = crypto.createHash('sha256').update(got).digest(), b = crypto.createHash('sha256').update(want).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = clientIp(req);
  try {
    if (req.method === 'POST') {
      if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return res.status(503).json({ offline: true });
      if (limited(ip, 'pt-post', 30, 600000) || limited(ip, 'pt-fast', 1, 3000)) return res.status(429).json({ error: 'slow down' });
      let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
      if (JSON.stringify(body || {}).length > MAX_BODY) return res.status(413).json({ error: 'too large' });
      const clean = sanitize(body); if (!clean) return res.status(400).json({ error: 'bad log' });
      const { put } = await import('@vercel/blob');
      await put(`playtest/${clean.tester}/${clean.t1}.json`, JSON.stringify(clean), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'GET' && req.query && 'list' in req.query) {
      const ok = keyOk(req);
      if (ok === null) return res.status(503).json({ error: 'viewer disabled: PLAYTEST_KEY is not set on the server' });
      if (limited(ip, 'pt-list', 20, 60000)) return res.status(429).json({ error: 'slow down' });
      if (!ok) return res.status(401).json({ error: 'wrong key' });
      const { list } = await import('@vercel/blob');
      let blobs = [], cursor;
      do { const r = await list({ prefix: 'playtest/', cursor, limit: 500 }); blobs = blobs.concat(r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor && blobs.length < 2000);
      blobs.sort((x, y) => new Date(y.uploadedAt) - new Date(x.uploadedAt)); blobs = blobs.slice(0, 300);
      const runs = [];
      for (let i = 0; i < blobs.length; i += 25) {
        const got = await Promise.all(blobs.slice(i, i + 25).map(async (b) => { try { const r = await fetch(b.url + '?t=' + Date.now(), { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } }));
        for (const g of got) if (g) runs.push(g);
      }
      runs.sort((x, y) => (y.t1 || 0) - (x.t1 || 0));
      return res.status(200).json({ runs, total: runs.length });
    }
    res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error('playtest error', e && e.name, e && String(e.message).slice(0, 160));
    return res.status(503).json({ offline: true });
  }
};
