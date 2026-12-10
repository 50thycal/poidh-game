// Tiny client for the optional global leaderboard (/api/scores). Every call degrades to "offline" instead of throwing.
const NICK = 'porug.nick';
export const nick = {
  get() { try { return localStorage.getItem(NICK) || ''; } catch { return ''; } },
  set(v) { try { localStorage.setItem(NICK, v); } catch { /* private mode */ } },
  valid(v) { return /^[A-Za-z0-9 _-]{3,12}$/.test((v || '').trim()); },
};

async function call(method, body) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 7000);
  try {
    const r = await fetch('/api/scores', { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined, signal: ac.signal, cache: 'no-store' });
    let j = null; try { j = await r.json(); } catch { /* not json */ }
    if (r.status === 503 || r.status === 404 || !j) return { offline: true };
    if (!r.ok) return { error: j.error || 'could not post score' };
    return j;
  } catch { return { offline: true }; } finally { clearTimeout(to); }
}
export const fetchTop = () => call('GET');
export const postScore = (name, score, claims, combo) => call('POST', { name, score, claims, combo });
