/* v3.5.106 · THE MONTHLY DROP (Chris, Dec 24: "subscribers should be entered into raffles (no cost to apply …) where we give away free merch").
   A free merch drawing, kept apart from picks, bets and D$. One entry per person per drawing, the same for a free account and a paid one, so
   paying never buys a better chance: a free account (free to open) is the no-purchase way in, and the official rules add a free entry by email
   that the owner keys in. Winners are drawn at random with the platform's crypto RNG; the owner sends each winner a merch claim link through
   the member's inbox. Pure functions here; chat/worker.mjs keeps them in the Accounts storage under 'gw' (the open drawing) and 'gwh' (history). */
export const GW_MAX_PRIZES = 6, GW_MAX_ARV = 500;   /* the whole drawing stays under $500 retail; the rules packet asks the lawyers to confirm the cap */
const t = (x, n) => String(x == null ? '' : x).replace(/[<>]/g, '').trim().slice(0, n);
export function gwClean(b, now) {
  const prizes = (Array.isArray(b && b.prizes) ? b.prizes : []).slice(0, GW_MAX_PRIZES).map(p => ({ item: t(p && p.item, 60), arv: Math.max(0, Math.round((+(p && p.arv) || 0) * 100) / 100), n: Math.max(1, Math.min(5, Math.floor(+(p && p.n) || 1))) })).filter(p => p.item);
  const closes = Date.parse(b && b.closes || ''), opens = Date.parse(b && b.opens || '') || now;
  if (!prizes.length) return { error: 'add at least one prize' };
  if (!isFinite(closes) || closes <= now || closes <= opens) return { error: 'the close time has to be in the future' };
  if (closes - opens > 45 * 864e5) return { error: 'a drawing runs 45 days at most' };
  const arv = prizes.reduce((s, p) => s + p.arv * p.n, 0);
  if (arv > GW_MAX_ARV) return { error: `the prizes come to $${arv.toFixed(2)}; keep a drawing under $${GW_MAX_ARV}` };
  return { id: 'gw' + now.toString(36), title: t(b.title, 60) || 'The Monthly Drop', prizes, arv: Math.round(arv * 100) / 100, opens, closes, status: 'open', entries: {}, winners: [], at: now };
}
export const gwOpenNow = (G, now) => !!(G && G.status === 'open' && now >= G.opens && now < G.closes);
/* an entry: a member key (app) or a keyed-in email entry ('e:' + address). One per person, never more. */
export function gwEnter(G, key, src, now, name) {
  if (!gwOpenNow(G, now)) return { error: G && G.status === 'open' && now < G.opens ? 'this drawing hasn’t opened yet' : 'this drawing is closed' };
  if (G.entries[key]) return { already: true, at: G.entries[key].at };
  G.entries[key] = { at: now, src: src === 'email' ? 'email' : 'app', name: t(name, 40) };
  return { ok: true, at: now };
}
/* winners: one prize per winner, drawn without replacement. rnd(n) → an integer in [0, n). */
export function gwDraw(G, rnd, now) {
  if (!G || G.status !== 'open') return { error: 'no open drawing' };
  if (now < G.closes) return { error: 'the drawing closes first' };
  const pool = Object.keys(G.entries).sort(), slots = G.prizes.flatMap(p => Array.from({ length: p.n }, () => p.item)), W = [];
  for (const item of slots) { if (!pool.length) break; const i = rnd(pool.length), key = pool.splice(i, 1)[0]; W.push({ key, name: G.entries[key].name || '', src: G.entries[key].src, prize: item }); }
  G.winners = W; G.status = 'drawn'; G.drawnAt = now; G.pool = Object.keys(G.entries).length;
  return { ok: true, winners: W };
}
export function cryptoRnd(n) { const a = new Uint32Array(1), lim = Math.floor(0x100000000 / n) * n; let x; do { crypto.getRandomValues(a); x = a[0]; } while (x >= lim); return x % n; }
/* what anyone may see: no entrant list, winners as first name + last initial */
export const shortName = s => { const p = String(s || '').trim().split(/\s+/).filter(Boolean); return p.length ? p[0] + (p[1] ? ' ' + p[1][0].toUpperCase() + '.' : '') : 'A member'; };
export function gwPublic(G, now, key) {
  if (!G) return { none: true };
  return { id: G.id, title: G.title, prizes: G.prizes, arv: G.arv, opens: G.opens, closes: G.closes, status: G.status, open: gwOpenNow(G, now), n: Object.keys(G.entries || {}).length,
    winners: (G.winners || []).map(w => ({ name: shortName(w.name), prize: w.prize })), ...(key ? { mine: !!(G.entries || {})[key], won: (G.winners || []).filter(w => w.key === key).map(w => w.prize) } : {}) };
}
