/* v3.5.47 · WHOP CHECKOUT → THE ACCOUNT. (v3.5.50: one plan per product, below.) Chris, Nov 30 ("Yes to all"): buying VIP on Whop unlocks VIP and Back a Character in the app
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

/* v3.5.50 · Dec 1, Chris ("Build it"): each Whop plan opens only what it pays for. The plan comes from the membership's product.
   These are product IDs from TheDesk's public Whop store pages, not secrets. month/year/pass open the whole members' card; a league pass
   opens its own league's picks through the season's last day; only Yearly carries the VIP lounge. Single Pick has no license key, so it
   never reaches here: the desk sends that pick by message. WHOP_PRODUCT_ID (optional) adds more products, read as the monthly plan. */
export const PLANS = {
  prod_gwisEmG9Fu9mQ: { plan: 'month', label: 'Monthly' },
  prod_xsvc0REtBiz88: { plan: 'year', label: 'Yearly' },
  prod_IZPaKoGd94Wl8: { plan: 'pass', label: '2-Day Pass', hours: 48 },
  prod_2Q4gVxPSwk5sw: { plan: 'league', sp: 'nfl', label: 'NFL League Pass', last: '2027-02-25' },
  prod_IYj51IfodGlf3: { plan: 'league', sp: 'ncaaf', label: 'NCAA Football League Pass', last: '2027-01-26' },
  prod_6AqUSDyuZKcZ5: { plan: 'league', sp: 'ncaab', label: 'NCAA Basketball League Pass', last: '2027-04-05' },
  prod_BWLe8SXIsUH7d: { plan: 'league', sp: 'nba', label: 'NBA League Pass', last: '2027-06-30' },
  prod_esYSb5G8wiAVl: { plan: 'league', sp: 'nhl', label: 'NHL League Pass', last: '2027-06-30' } };
export const LEAGUES = ['nfl', 'ncaaf', 'ncaab', 'nba', 'nhl'];
export const FULL = new Set(['month', 'year', 'pass']);
/* a season's last day ends at midnight Central (CST, -06:00: every season here ends between November and early March, or on Jun 30, CDT) */
export const lastDayEnd = d => { const t = Date.parse(d + 'T23:59:59' + (/-0[4-9]-|-10-/.test(d) ? '-05:00' : '-06:00')); return isFinite(t) ? t : NaN; };
export function planOf(prod, products) {
  if (PLANS[prod]) return PLANS[prod];
  const P = String(products || '').split(',').map(s => s.trim()).filter(Boolean);
  return P.includes(prod) ? { plan: 'month', label: 'VIP' } : null;
}

/* Whop's membership → what the desk keeps. A product outside TheDesk's plans is refused. start: when a pass began (Whop's created_at, or the
   first claim when Whop doesn't say), kept so a later look can't stretch it. */
export function whopRead(m, now, products, start0) {
  if (!m || typeof m !== 'object' || !/^mem_[A-Za-z0-9]{4,40}$/.test(String(m.id || ''))) return { ok: false, why: 'bad' };
  const st = String(m.status || '').toLowerCase(), prod = String(m.product_id || (m.product && m.product.id) || '');
  const pl = planOf(prod, products);
  if (!pl) return { ok: false, why: 'product', id: m.id, st, prod, until: 0, end: null, cancel: false };
  const end = iso(m.current_period_end || m.renewal_period_end), exp = iso(m.expires_at), last = isFinite(end) ? end : exp;
  const ok = WHOP_OK.has(st);
  let until = 0, start = null;
  if (ok) until = st === 'past_due' ? Math.max(isFinite(last) ? last + WHOP_GRACE : 0, now + WHOP_GRACE)
    : isFinite(last) ? last + WHOP_GRACE : st === 'completed' ? now + WHOP_FOREVER : now + WHOP_GRACE;
  if (pl.plan === 'pass') { const c = iso(m.created_at || m.joined_at); start = isFinite(c) ? c : +start0 > 0 ? +start0 : now; if (ok) until = Math.min(until, start + pl.hours * 36e5); }
  if (pl.plan === 'league') { const e = lastDayEnd(pl.last); if (ok && isFinite(e)) until = Math.min(until, e); }
  const shownEnd = pl.plan === 'pass' ? (ok ? until : null) : pl.plan === 'league' ? (isFinite(last) ? Math.min(last, lastDayEnd(pl.last)) : lastDayEnd(pl.last)) : isFinite(last) ? last : null;
  return { ok: ok && until > now, why: ok ? (until > now ? '' : 'ended') : 'status', id: m.id, st, prod, plan: pl.plan, sp: pl.sp || null, label: pl.label, start,
    until: ok ? until : 0, end: shownEnd, cancel: !!m.cancel_at_period_end };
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

/* What the account keeps of a membership. v3.5.50 · an account holds several (u.wh: a monthly plus a league pass, two league passes…);
   u.whop is the one the account room shows (the one carrying the most access), kept in step by whopSync. */
export const whopKeep = (M, key, prev, now) => ({ id: M.id, st: M.st, prod: M.prod, plan: M.plan || 'month', sp: M.sp || null, label: M.label || 'VIP', start: M.start || (prev && prev.start) || null,
  until: M.until, end: M.end, cancel: M.cancel, k4: String(key || (prev && prev.k4) || '').slice(-4), at: prev && prev.id === M.id && prev.at ? prev.at : now, chk: now });
export const whList = u => (u && Array.isArray(u.wh) ? u.wh : u && u.whop && typeof u.whop === 'object' ? [u.whop] : []);
const live = w => w && WHOP_OK.has(w.st);
const fullW = w => FULL.has(w.plan || 'month');
/* the whole members' card: the desk's own grant, or a live monthly, yearly or 2-day pass */
export const vipOf = u => Math.max(+(u && u.vipHand) || 0, ...whList(u).filter(w => live(w) && fullW(w)).map(w => +w.until || 0), 0);
/* the VIP lounge: a live yearly plan */
export const yearOf = u => Math.max(0, ...whList(u).filter(w => live(w) && w.plan === 'year').map(w => +w.until || 0));
/* league passes: { nfl: until, … } */
export function lgOf(u) { const o = {}; for (const w of whList(u)) if (live(w) && w.plan === 'league' && LEAGUES.includes(w.sp)) o[w.sp] = Math.max(o[w.sp] || 0, +w.until || 0); return o; }
/* any paid plan (the members' chatroom): the whole card or any league pass */
export const paidOf = u => Math.max(vipOf(u), 0, ...Object.values(lgOf(u)));
/* what this account opens right now */
export function accessOf(u, now) {
  if (u && u.owner) return { all: true, year: true, sp: LEAGUES.slice(), paid: true };
  const L = lgOf(u), all = vipOf(u) > now;
  return { all, year: yearOf(u) > now, sp: all ? LEAGUES.slice() : Object.keys(L).filter(k => L[k] > now), paid: paidOf(u) > now };
}
/* keep u.wh, u.whop and u.vip in step after any change to the memberships */
export function whopSync(u) {
  const L = whList(u).slice(-12); if (!L.length) { delete u.wh; delete u.whop; u.vip = vipOf(u); return u; }
  u.wh = L; const rank = w => (live(w) ? 4e15 : 0) + (fullW(w) ? 2e15 : 0) + (+w.until || 0) / 1e3 + (+w.at || 0) / 1e6;
  u.whop = L.reduce((a, w) => (rank(w) > rank(a) ? w : a), L[L.length - 1]); u.vip = vipOf(u); return u;
}
/* Look again? Only for a live membership near the end of its period, once an hour at most. A pass or league pass past its own end is done. */
export const whopDueOne = (w, now) => !!(w && w.id && !WHOP_DONE.has(w.st) && !((w.plan === 'pass' || w.plan === 'league') && now > (+w.until || 0)) && now > (+w.until || 0) - WHOP_SOON && now - (+w.chk || 0) > WHOP_EVERY);
export const whopDue = (u, now) => whList(u).some(w => whopDueOne(w, now));
