/* v3.5.50 · THE MEMBERS' CARD. Chris, Dec 1 ("Build it"): each Whop plan opens only what it pays for. From Dec 1 the public page
   (picks.json) seals the Best 3 and every character's calls until 30 minutes before their games and drops the VIP blocks: the Top 10,
   the character parlays and the Banker, the LongShots, the prop board, the board of every call. The autopilot hands this worker the same
   page members get (its open-beta form: nothing sealed, nothing more), signed like the pulse, and a signed-in member reads it here:
     · Monthly, Yearly, a 2-Day Pass, the owner, a hand grant: all of it.
     · a League Pass: its own league's picks, parlays, props and LongShots; every other league stays exactly as the public sees it.
   Nothing here carries the machine or how a character gets to a pick beyond what the open beta showed. */
import { LEAGUES } from './whop-lib.mjs';

export const CARD_KEYS = ['today', 'parlay', 'vip', 'characters', 'board', 'founder', 'props', 'bloodlines', 'surgical', 'draft'];   /* v3.5.60 · + the Surgical Slip and Draft Night */
export const CARD_MAX = 1800000;   /* the page runs ~600 KB; a section over this is refused rather than stored half */

/* what the autopilot hands over → what's kept: only the card's own sections, for one card day */
export function cardClean(b) {
  const c = b && b.card; if (!c || typeof c !== 'object' || !c.today || !/^\d{4}-\d{2}-\d{2}$/.test(String(c.today.d || ''))) return null;
  const o = { d: c.today.d }; for (const k of CARD_KEYS) if (c[k] != null) { if (JSON.stringify(c[k]).length > CARD_MAX) return null; o[k] = c[k]; }
  return o;
}

/* open = graded, or past its unlock (30 minutes before the start when only the start is known), the same rule as the public page */
const unlockOf = x => (x.unlockAt || (Date.parse(x.start || '') - 30 * 60e3));
const shut = (x, now) => !(x.hit != null || x.push) && !(isFinite(unlockOf(x)) && now >= unlockOf(x));
const seal = x => ({ hidden: true, sp: x.sp, start: x.start || '', unlockAt: x.unlockAt || null });
const sealChar = x => { const at = x.kind !== 'prop' ? unlockOf(x) : null;
  return { hidden: true, kind: x.kind || 'game', sp: x.sp, start: x.kind !== 'prop' ? (x.start || '') : '', unlockAt: at != null && isFinite(at) ? at : null }; };

/* the card for one account. acc from whop-lib's accessOf. null = nothing to show (not a member). */
export function cardFor(card, acc, now) {
  if (!card || !acc || !(acc.all || (acc.sp || []).length)) return null;
  const C = JSON.parse(JSON.stringify(card));
  if (acc.all) { C.member = { all: true, sp: LEAGUES.slice() }; return C; }
  const ok = sp => acc.sp.includes(sp), legsOk = L => Array.isArray(L) && L.length > 0 && L.every(l => l && ok(l.sp));
  /* another league's pick: what the public page shows (sealed until its time, then open without the characters' calls) */
  const other = x => { if (!x || x.hidden || ok(x.sp)) return x; if (shut(x, now)) return seal(x); const y = { ...x }; delete y.calls; return y; };
  if (C.today) { C.today.picks = (C.today.picks || []).map(other); C.today.props = (C.today.props || []).map(other); C.today.allStarted = C.today.picks.every(x => !x.hidden); }
  if (C.parlay && Array.isArray(C.parlay.legs)) C.parlay.legs = C.parlay.legs.map(other);
  const cp = p => { if (!p || p.hidden || ok(p.sp) || p.hit != null || p.push) return p; if (p.kind !== 'prop' && !shut(p, now)) return { ...p, unlockAt: unlockOf(p) }; return sealChar(p); };
  /* v3.5.60 · the Top 5s, co-signs and Signature SGP are today's calls too: another league's stay as the public sees them */
  const sgpOther = S => (!S || S.hidden || ok(S.sp) || S.result || !shut(S, now)) ? S : { hidden: true, kind: 'sgp', sp: S.sp, start: S.start || '', unlockAt: isFinite(unlockOf(S)) ? unlockOf(S) : null, n: S.n };
  if (Array.isArray(C.characters)) C.characters = C.characters.map(c => ({ ...c,
    picks: (c.picks || []).map(cp), ...(c.top5 ? { top5: c.top5.map(cp) } : {}), ...(c.top5p ? { top5p: c.top5p.map(cp) } : {}), ...(c.cosign ? { cosign: c.cosign.map(cp) } : {}), ...(c.sgp ? { sgp: sgpOther(c.sgp) } : {}),
    teams: (c.teams || []).map(t => { const o = { ...t }; delete o.now; return o; }) }));
  if (C.vip) { const V = C.vip;
    if (Array.isArray(V.parlays)) V.parlays = V.parlays.filter(P => P && legsOk(P.legs));
    if (Array.isArray(V.props)) V.props = V.props.filter(x => x && ok(x.sp));
    if (Array.isArray(V.top10)) V.top10 = V.top10.filter(x => x && ok(x.sp));
    if (V.banker) V.banker = Array.isArray(V.banker.legs) ? (legsOk(V.banker.legs) ? V.banker : null) : ok(V.banker.sp) ? V.banker : null; }
  if (C.board && Array.isArray(C.board.games)) C.board.games = C.board.games.filter(g => g && ok(g.sp));
  if (C.props && Array.isArray(C.props.props)) C.props.props = C.props.props.filter(x => x && ok(x.sp));
  if (C.founder && Array.isArray(C.founder.tix)) C.founder.tix = C.founder.tix.filter(t => t && legsOk(t.legs));
  /* v3.5.60 · the Surgical Slip and Draft Night: another league's legs and claims stay sealed until their time, as on the public page */
  if (C.surgical && Array.isArray(C.surgical.legs)) C.surgical.legs = C.surgical.legs.map(l => (!l || l.hidden || ok(l.sp) || !shut(l, now)) ? l
    : { v: l.v, name: l.name, chip: l.chip || '', color: l.color || '', sp: l.sp, hidden: true, start: l.start || '', unlockAt: isFinite(unlockOf(l)) ? unlockOf(l) : null });
  if (C.draft && Array.isArray(C.draft.picks)) C.draft.picks = C.draft.picks.map(p => { const s = cp(p); return s && s.hidden && s !== p ? { ...s, name: p.name, r: p.r } : s; });
  C.member = { all: false, sp: acc.sp.slice() };
  return C;
}

/* Dec 25, Chris: "I want to be able to review the days games after they finish… on the public app they just disappear after they are over".
   The server held one card, so a finished day's calls were gone the moment the next card landed. Now the outgoing card's board is kept by
   day (day:YYYY-MM-DD, the last 30) before the new one goes over it, and a member's Finals reads a day back with their plan's own part:
   the same calls the card showed that day, never more. The app grades them against the finals. */
export const DAY_KEEP = 30;
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
/* a board (its own day and the days ahead) → one board a finished day, from its own day up to (not including) the new card's day */
export function dayBoards(board, until) { const o = {}; if (!board || !isDay(board.d) || !Array.isArray(board.games) || !isDay(until)) return o;
  if (JSON.stringify(board).length > CARD_MAX) return o;
  for (const g of board.games) { const d = g && (g.day || board.d); if (!isDay(d) || d < board.d || d >= until) continue; (o[d] = o[d] || { d, heavy: board.heavy, cast: board.cast || {}, games: [] }).games.push(g); }
  return o; }
/* one kept day for one account, by the same rule as the live card (a League Pass: its own league) */
export function dayFor(B, acc, now) { const C = B && cardFor({ today: { d: B.d, picks: [] }, board: B }, acc, now); return C ? C.board : null; }
