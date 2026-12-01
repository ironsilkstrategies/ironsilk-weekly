/* v3.5.47 · WHOP CHECKOUT → THE ACCOUNT. Chris, Nov 30 ("Yes to all"): buying VIP on Whop unlocks VIP and Back a Character in the app
   by itself, until it renews, checked against Whop on our side. The buyer pastes the license key from their orders on Whop (or the
   membership ID, mem_…); the worker asks Whop's API (GET /api/v1/memberships/{id}, Bearer WHOP_API_KEY, scope member:basic:read) and
   keeps only what it needs: the membership ID, its status, the product, when access runs to, whether it is set to cancel and the key's
   last four characters. Never the buyer's phone, email, name or Whop user. One membership unlocks one account.
   Whop's statuses: active and trialing grant access, past_due is the grace period after a failed payment, completed (a one-time
   purchase) keeps access; canceled, expired, unresolved and scheduled don't. */
export const WHOP_API = 'https://api.whop.com/api/v1/memberships/';
export const WHOP_OK = new Set(['active', 'trialing', 'past_due', 'completed']);
export const WHOP_DONE = new Set(['canceled', 'expired']);   // final: no more checking until the buyer claims again
export const WHOP_GRACE = 864e5;            // a renewal that posts a little late doesn't flicker access off
export const WHOP_FOREVER = 3650 * 864e5;   // a one-time purchase with no end date
export const WHOP_SOON = 3 * 864e5;         // inside the last three days of a period, look again…
export const WHOP_EVERY = 36e5;             // …at most once an hour, when the member opens the app
export const keyOk = k => typeof k === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(k.trim());
const iso = x => { const t = Date.parse(x || ''); return isFinite(t) ? t : NaN; };

/* Whop's membership → what the desk keeps. products: WHOP_PRODUCT_ID (one prod_… or several, comma-separated; empty = any product). */
export function whopRead(m, now, products) {
  if (!m || typeof m !== 'object' || !/^mem_[A-Za-z0-9]{4,40}$/.test(String(m.id || ''))) return { ok: false, why: 'bad' };
  const st = String(m.status || '').toLowerCase(), prod = String(m.product_id || (m.product && m.product.id) || '');
  const P = String(products || '').split(',').map(s => s.trim()).filter(Boolean);
  if (P.length && !P.includes(prod)) return { ok: false, why: 'product', id: m.id, st, prod, until: 0, end: null, cancel: false };
  const end = iso(m.current_period_end), exp = iso(m.expires_at), last = isFinite(end) ? end : exp;
  const ok = WHOP_OK.has(st);
  let until = 0;
  if (ok) until = st === 'past_due' ? Math.max(isFinite(last) ? last + WHOP_GRACE : 0, now + WHOP_GRACE)
    : isFinite(last) ? last + WHOP_GRACE : st === 'completed' ? now + WHOP_FOREVER : now + WHOP_GRACE;
  return { ok: ok && until > now, why: ok ? (until > now ? '' : 'ended') : 'status', id: m.id, st, prod, until: ok ? until : 0, end: isFinite(last) ? last : null, cancel: !!m.cancel_at_period_end };
}

/* Ask Whop. → { ok, status, m } (status 0 = Whop didn't answer). The key never leaves this call; errors carry no body. */
export async function whopFetch(id, env, fetchFn) {
  const f = fetchFn || fetch, key = env && env.WHOP_API_KEY;
  if (!key) return { ok: false, status: 503 };
  try {
    const init = { headers: { authorization: 'Bearer ' + key, accept: 'application/json' } };
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) init.signal = AbortSignal.timeout(8000);
    const r = await f(WHOP_API + encodeURIComponent(String(id).trim()), init);
    if (!r.ok) return { ok: false, status: r.status };
    return { ok: true, status: r.status, m: await r.json() };
  } catch (e) { return { ok: false, status: 0 }; }
}

/* What the account keeps of a membership, and the VIP date it adds up to (the larger of the desk's own grant and Whop's). */
export const whopKeep = (M, key, prev, now) => ({ id: M.id, st: M.st, prod: M.prod, until: M.until, end: M.end, cancel: M.cancel, k4: String(key || (prev && prev.k4) || '').slice(-4),
  at: prev && prev.id === M.id && prev.at ? prev.at : now, chk: now });
export const vipOf = u => Math.max(+(u && u.vipHand) || 0, u && u.whop && WHOP_OK.has(u.whop.st) ? +u.whop.until || 0 : 0);
/* Look again? Only for a live membership near the end of its period, once an hour at most. */
export const whopDue = (u, now) => !!(u && u.whop && u.whop.id && !WHOP_DONE.has(u.whop.st) && now > (+u.whop.until || 0) - WHOP_SOON && now - (+u.whop.chk || 0) > WHOP_EVERY);
