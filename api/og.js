// GET /api/og?score=..&claims=..&kills=..&combo=..&grade=..&end=..&u=.. -> 1200x630 PNG of the player's end-screen polaroid.
const fs = require('fs'), path = require('path');
const { parseCard, plural } = require('./_card');
let sprite = null;
const h = (type, style, children) => ({ type, props: { style: { display: 'flex', ...style }, children } });
const t = (style, s) => h('div', style, s);

module.exports = async (req, res) => {
  try {
    const { ImageResponse } = await import('@vercel/og');
    const c = parseCard(req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams));
    if (!sprite) sprite = 'data:image/png;base64,' + fs.readFileSync(path.join(process.cwd(), 'assets', 'kenny-cheer.png')).toString('base64');
    const rug = c.end === 'rugged', head = rug ? 'GOT RUGGED' : c.claims === 0 ? "TIME'S UP, NO PROOF" : 'RAN OUT OF TIME', hc = rug ? '#ff6b6b' : '#ffb454';
    const chips = [];
    if (c.sp) chips.push(['#ffe45a', 'SPEED x' + c.sp]); if (c.rf) chips.push(['#7dffb0', 'RAPID FLASH']); if (c.db) chips.push(['#ff9a4a', 'DOUBLE BALL']); if (c.wf) chips.push(['#8fd6ff', 'WIDE FLASH']);
    const gcol = { S: '#ffcf3a', A: '#3fe0d5', B: '#ff4b4b', C: '#ff4b4b' }[c.grade];
    const pic = h('div', { flexDirection: 'column', alignItems: 'center', background: 'linear-gradient(#34456a,#1a2033)', borderRadius: 8, padding: '14px 10px 16px', color: '#fff', width: '100%' }, [
      { type: 'img', props: { src: sprite, width: 120, height: 131, style: { imageRendering: 'pixelated' } } },
      t({ marginTop: 8, fontSize: 25, fontWeight: 800, letterSpacing: 3, color: hc, border: `4px solid ${hc}`, borderRadius: 6, padding: '2px 14px', transform: 'rotate(-3deg)' }, head),
      t({ fontSize: 92, fontWeight: 900, lineHeight: 1.05, marginTop: 4 }, String(c.score)),
      t({ fontSize: 24, fontWeight: 700, color: '#d6dbf0' }, `${plural(c.claims, 'claim', 'claims')} · ${plural(c.kills, 'scammer', 'scammers')} busted · x${c.combo} combo`),
      t({ marginTop: 8, gap: 6, flexWrap: 'wrap', justifyContent: 'center', minHeight: 30 }, chips.map((k) => t({ background: k[0], color: '#14110f', fontSize: 16, fontWeight: 900, padding: '2px 10px', borderRadius: 14, border: '3px solid #14110f' }, k[1]))),
    ]);
    const card = h('div', { flexDirection: 'column', width: 620, background: '#f6f1e4', borderRadius: 10, padding: '16px 16px 18px', position: 'relative', transform: 'rotate(-2deg)', boxShadow: '0 12px 0 rgba(0,0,0,.35)' }, [
      pic,
      t({ flexDirection: 'column', alignItems: 'center', marginTop: 12, color: '#14110f' }, [
        t({ fontSize: 24, fontWeight: 800 }, "PROOF OR RUG · pics or it didn't happen"),
        t({ fontSize: 19, fontWeight: 700, color: '#6b6558', marginTop: 2 }, 'poidh.xyz/base/bounty/1584'),
      ]),
      t({ position: 'absolute', right: -16, top: -12, width: 90, height: 90, borderRadius: 45, background: gcol, border: '6px solid #fff', color: '#fff', fontSize: 58, fontWeight: 900, alignItems: 'center', justifyContent: 'center', transform: 'rotate(12deg)' }, c.grade),
    ]);
    const root = h('div', { width: 1200, height: 630, alignItems: 'center', justifyContent: 'center', background: '#0d0f1a' }, [card]);
    const img = new ImageResponse(root, { width: 1200, height: 630 });
    const buf = Buffer.from(await img.arrayBuffer());
    res.setHeader('Content-Type', 'image/png'); res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); res.status(200).end(buf);
  } catch (e) {
    console.error('og error', e && e.name, e && String(e.message).slice(0, 200));
    res.statusCode = 302; res.setHeader('Location', '/og-v3.png'); res.end(); // always unfurl something
  }
};
