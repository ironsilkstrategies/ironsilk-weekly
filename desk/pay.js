/* TheDesk · what a Desk Dollars pick pays (Dec 31). One file, shared word for word by the public app (desk/pay.js) and the chat server
   (chat/pay-lib.mjs): the app shows it, the server decides it. Pure functions, no imports.
   No sportsbook number is read here and none comes out: a pick is one team to win, and what it pays comes from three things anybody can
   read off the standings: each team's wins, its losses, and who's at home. The team with the better record pays less, the other one pays
   more, and it reads "pays 1.65x", never as odds. There is no spread and no total, because neither exists without a line.
   PULL is how much a better record counts in each sport and HOME how much the home floor does, both fitted on final scores alone (ten
   seasons of NFL, college football, NBA and NHL, this season of college hoops: 42,563 games). Picking blind that way, always the better
   record, always the worse one, always home or always away, gives back a few cents on the dollar in every sport, so no lazy habit wins.
   CUT is those few cents. Desk Dollars are free, never sold, never cashed out and never tied to a prize. */
export const PAY_V = 1, PAY_K = 8, PAY_CUT = 0.95, PAY_MIN = 1.1, PAY_MAX = 8;
export const PULL = { nfl: 1, ncaaf: 1.6, nba: 1, ncaab: 1.25, nhl: 0.6, mlb: 0.6 }, HOME = { nfl: 0.2, ncaaf: 0.65, nba: 0.3, ncaab: 1.15, nhl: 0.15, mlb: 0.15 };
const wl = t => { const w = Math.max(0, +(t && t.w) || 0), l = Math.max(0, +(t && t.l) || 0), r = (w + PAY_K / 2) / (w + l + PAY_K); return Math.log(r / (1 - r)); };
/* bowl season and the college playoff are played on neutral fields */
const md = g => new Date(+g.t || 0).toISOString().slice(5, 10), neutral = g => !!g.nu || (g.sp === 'ncaaf' && /^(12-(1[5-9]|2\d|3[01])|01)/.test(md(g)));
/* college hoops: until late December the big schools host the small ones, so home wins far more; from December 29 on it's conference play */
const homeOf = g => (neutral(g) ? 0 : g.sp === 'ncaab' && !/^1[12]-([01]\d|2[0-8])/.test(md(g)) ? 0.3 : HOME[g.sp] || 0.2);
const step = p => Math.min(PAY_MAX, Math.max(PAY_MIN, Math.round(PAY_CUT / p * 20) / 20));
/* { away, home }: what D$1 comes back as, in steps of 0.05 */
export function payOf(g) { const z = (PULL[g.sp] || 1) * (wl(g.h) - wl(g.a)) + homeOf(g), p = 1 / (1 + Math.exp(-z)); return { away: step(1 - p), home: step(p) }; }
/* tickets keep one number a leg, written the way they always were, so an old ticket and a new one settle the same way */
export const amOf = x => (x >= 2 ? Math.round((x - 1) * 1e4) / 100 : -Math.round(1e4 / (x - 1)) / 100);
export const payTxt = x => 'pays ' + (Math.round(x * 100) / 100).toFixed(2) + 'x';
const BETTING = /\b(odds|point spread|spread|over\/under|money ?line|betting|bets?|best bet|picks?|predictions?|favou?rites?|favou?red|underdogs?)\b/i;
/* a game off the sheet with everything a book, a betting market or another site's model put on it left out, a betting headline too */
export function ownGame(g) { if (!g || !g.a || !g.h) return g; const { ln, mv, mkt, read, ...o } = g, p = payOf(g); void ln; void mv; void mkt; void read; if (o.note && BETTING.test(o.note)) o.note = '';
  return { ...o, ln: { own: 1, mlA: amOf(p.away), mlH: amOf(p.home), xA: p.away, xH: p.home }, ...(g.q ? { q: { title: 'Who wins?', opts: [g.a.nick || g.a.ab, g.h.nick || g.h.ab] } } : {}) }; }
export function ownSheet(S) { return !S || S.own || !Array.isArray(S.days) ? S : { ...S, own: 1, days: S.days.map(d => ({ ...d, games: (d.games || []).map(ownGame) })) }; }
/* the challenges that can't be played without a line, and how the others read while there isn't one */
export const NEED_LINE = ['spreads', 'totals', 'overs', 'unders'];
export const OWN_RULE = { any: 'any team on the Slate to win', chalk: 'every pick pays 1.75x or less', dogs: 'every pick pays 2x or more', ml: 'winners only' };
export const ownRules = R => Object.fromEntries(Object.entries(R).map(([k, r]) => [k, NEED_LINE.includes(k) ? { ...r, desc: 'any team on the Slate to win, while lines are off', ok: () => true } : OWN_RULE[k] ? { ...r, desc: OWN_RULE[k] } : r]));
