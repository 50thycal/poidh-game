// GET  /api/scores  -> { top: [{n,s,c,k}], total }
// POST /api/scores  { name, score, claims, combo } -> { rank, total, top }
// Storage: one small JSON file in Vercel Blob (public store). Auth: BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID + the automatic VERCEL_OIDC_TOKEN (@vercel/blob v2 picks either up itself). With neither it answers 503 and the game shows "leaderboard offline".
const { validate, addScore, limited } = require('./_lb');
const PATH = 'leaderboard/scores.json';

async function load() {
  const { list } = await import('@vercel/blob');
  const r = await list({ prefix: 'leaderboard/' });
  const b = r.blobs.find((x) => x.pathname === PATH);
  if (!b) return [];
  const res = await fetch(b.url + '?t=' + Date.now(), { cache: 'no-store' });
  return res.ok ? res.json() : [];
}
async function save(rows) {
  const { put } = await import('@vercel/blob');
  await put(PATH, JSON.stringify(rows), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
}
const pub = (rows, n) => rows.slice(0, n).map((r) => ({ n: r.n, s: r.s, c: r.c, k: r.k }));
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) return res.status(503).json({ offline: true, why: 'no-credentials (need BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID with OIDC)' });
  try {
    const ip = clientIp(req);
    if (req.method === 'GET') {
      if (limited(ip, 'get', 60, 60000)) return res.status(429).json({ error: 'slow down' });
      const rows = await load();
      return res.status(200).json({ top: pub(rows, 50), total: rows.length });
    }
    if (req.method === 'POST') {
      if (limited(ip, 'post', 6, 600000) || limited(ip, 'post-fast', 1, 4000)) return res.status(429).json({ error: 'too many submissions, try again soon' });
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
      const v = validate(body);
      if (v.error) return res.status(400).json({ error: v.error });
      const { rows, rank } = addScore(await load(), v);
      await save(rows);
      return res.status(200).json({ rank, total: rows.length, top: pub(rows, 50) });
    }
    res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error('scores error', e && e.name, e && String(e.message).slice(0, 160));
    return res.status(503).json({ offline: true, why: 'storage-error', err: String((e && e.name) || 'error'), msg: String((e && e.message) || '').slice(0, 140) });
  }
};
