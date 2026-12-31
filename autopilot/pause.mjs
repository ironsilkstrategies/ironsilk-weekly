/* ═══ THE ROBOTS' SWITCHES ═════════════════════════════════════════════════════════════════════════════════════════════
   Written by /switch.mjs (see switches.json), with the app and the chat server, so they can't disagree.
   PAUSED: the robots post nothing: no picks, no lines, no polls, no reads, no reels, no daily video, no recaps. They keep doing the quiet
   work: grading what was already picked, keeping every result, the Proof Vault, the backups, the health page and the lounge's house rules.
   Nothing is deleted, and anything whose moment passes is marked quiet, so switching back on never sends a pile of old posts. */
export const PAUSED = true && process.env.DESK_PAUSE !== 'off';   /* DESK_PAUSE=off is for the test that runs the whole robot; no workflow sets it */
export const PAUSE_TEXT = '🏟 <b>It’s all in the app.</b>\nLast night’s finals with what every character predicted, live scores, the full record and free games: https://ironsilkweekly.com/desk/';
/* what the bot still answers in its own words in TheDesk's chats: the house rules. Everything else gets the line above */
export const PAUSE_OK = new Set(['rules']);
/* the public page while PAUSED: a pick shows once it's graded or its game is long over (a character's own calls carry no grade on
   the page, so the clock decides: five hours after the start, or the card's day is behind us). Everything else is left off, not sealed */
const DAY = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t - 5 * 36e5));
export function pastPick(x, d, now) { if (!x || x.hidden) return false; if (x.hit != null || x.push === true || x.result != null) return true;
  const t = Date.parse(x.start || ''); return isFinite(t) ? now - t > 5 * 36e5 : !!d && d < DAY(now); }
export function heldView(V, now = Date.now()) { if (!V || !V.today) return V; const T = V.today, d = T.d, ok = x => pastPick(x, d, now), keep = L => (L || []).filter(ok), F = { ...V, paused: true };
  F.today = { ...T, picks: keep(T.picks), props: keep(T.props), allStarted: true };
  if (F.parlay && !(F.parlay.legs || []).every(ok)) F.parlay = null;
  if (F.surgical && F.surgical.legs) { const L = keep(F.surgical.legs); if (L.length) F.surgical = { ...F.surgical, legs: L }; else delete F.surgical; }
  if (F.draft && F.draft.picks) { const L = keep(F.draft.picks); if (L.length) F.draft = { ...F.draft, picks: L, claims: L.length }; else delete F.draft; }
  for (const k of ['vip', 'board', 'props', 'bloodlines', 'founder', 'subscribe', 'plans', 'price']) delete F[k];
  if (Array.isArray(F.characters)) F.characters = F.characters.map(c => ({ ...c, picks: keep(c.picks), ...(c.top5 ? { top5: keep(c.top5) } : {}), ...(c.top5p ? { top5p: keep(c.top5p) } : {}), ...(c.cosign ? { cosign: keep(c.cosign) } : {}), ...(c.sgp && !ok(c.sgp) ? { sgp: null } : {}) }));
  return F; }

/* LINES_OFF: the app's own public files (slate.json, finals.json) carry the schedule, the teams, their records and the scores, and no
   sportsbook number: no moneyline, spread, total, line move, market chance or projected score. Desk Dollars gives back by team records
   instead (desk/pay.js, chat/pay-lib.mjs). The closing lines themselves stay in closes.json, so nothing is lost: with this off the next
   hourly run writes them again. */
export const LINES_OFF = true && process.env.DESK_LINES !== 'on';
const BETTING = /\b(odds|point spread|spread|over\/under|money ?line|betting|bets?|best bet|picks?|predictions?|favou?rites?|favou?red|underdogs?)\b/i;
export function noLinesGame(g) { const { ln, mv, mkt, read, ...o } = g; void ln; void mv; void mkt; void read;
  if (o.note && BETTING.test(o.note)) o.note = '';
  if (o.q) o.q = { title: 'Who wins?', opts: [(g.a || {}).nick || (g.a || {}).ab || '', (g.h || {}).nick || (g.h || {}).ab || ''] }; return o; }
export function noLines(S) { return { ...S, days: (S.days || []).map(d => ({ ...d, games: (d.games || []).map(noLinesGame) })), ...(S.late ? { late: S.late.map(noLinesGame) } : {}) }; }
/* a finished game's row (feeds/finals.mjs): the closing line's five places stay, empty */
export function noLinesFinals(F) { return { ...F, days: Object.fromEntries(Object.entries(F.days || {}).map(([d, L]) => [d, L.map(x => [...x.slice(0, 7), '', null, null, null, null, ...x.slice(12)])])) }; }
