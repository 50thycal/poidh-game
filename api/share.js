// GET /s?score=..&... -> tiny HTML with Open Graph / Twitter tags pointing at the per-player /api/og card, then sends humans to the game.
const { parseCard, qs } = require('./_card');
const SITE = 'https://poidh-game.vercel.app';
module.exports = (req, res) => {
  const c = parseCard(req.query || Object.fromEntries(new URL(req.url, SITE).searchParams));
  const img = `${SITE}/api/og?${qs(c)}`;
  const title = `I scored ${c.score} in PROOF OR RUG`, desc = `${c.claims} claim${c.claims === 1 ? '' : 's'}, x${c.combo} combo. Pics or it didn't happen. Made for poidh bounty #1584. Can you beat it?`;
  const e = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'public, max-age=3600'); res.status(200).end(`<!doctype html><html><head><meta charset="utf-8"><title>${e(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="PROOF OR RUG"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${SITE}/"><meta property="og:image" content="${e(img)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(desc)}"><meta name="twitter:image" content="${e(img)}">
<meta http-equiv="refresh" content="0;url=/"><script>location.replace('/')</script></head><body style="background:#0d0f1a;color:#fff;font-family:system-ui"><p>Loading PROOF OR RUG… <a href="/" style="color:#ffd45a">play</a></p></body></html>`);
};
