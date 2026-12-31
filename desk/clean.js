/* TheDesk · the app without sportsbook numbers, logos or other sites' picks. Three switches (gates.js), each on its own, for the public app only:
     LINES_OFF   no moneyline, spread, total, market chance, projected score or line move on a game. Desk Dollars pays by each team's
                 record instead (pay.js), and the chat server prices it the same way (chat/wrangler.toml, LINES_OFF).
     LOGOS_OFF   no team logo and no copied court or rink picture in a gamecast: a plain floor in the two teams' colors.
     COPIES_OFF  the Source Wire page doesn't repeat other sites' picks, the board's Outside picks don't show, and neither does the
                 character whose calls are another site's predicted scores (the Outsider, v: Covers). Its record stays in the machine.
   A pick the desk already made keeps its own words and its price, because that's the record; nothing in it changes.
   On a .test address (the app's older browser tests) they're off, and __DESK_CLEAN__ sets them for this change's own tests. */
import { ownSheet, payTxt, ownRules, NEED_LINE } from './pay.js?v=1';
import { ON } from './gates.js?v=1';
export const LINES_OFF = !ON.lines, LOGOS_OFF = !ON.logos, COPIES_OFF = !ON.copies;
/* said the same way everywhere a character is met */
export const SOFT = 'Our characters are fictional and run on software.';
export const softHtml = (c = '') => `<p class="note soft${c ? ' ' + c : ''}">${SOFT}</p>`;

/* the feed without that character: its page, its calls, its name on a pick, any pick only it backed, and the picks pasted from outside. A slip it has a leg on is left out
   whole, so no ticket shows with a leg missing */
export const COPY_V = 'Covers';
export const isCopy = v => COPIES_OFF && v === COPY_V;
function drop(x) { if (Array.isArray(x)) { const L = []; for (const y of x) { if (y === COPY_V || (y && (y.v === COPY_V || y.tier === 'source'))) continue; const z = drop(y); if (y && Array.isArray(y.by) && y.by.length && !z.by.length) continue; L.push(z); } return L; }
  if (!x || typeof x !== 'object') return x; const o = {}; for (const k in x) if (k !== COPY_V && !(x[k] && x[k].v === COPY_V && !x[k].all)) o[k] = drop(x[k]); return o; }
export function noCopies(F) { if (!COPIES_OFF || !F) return F; const s = F.surgical, o = drop(F); if (s && (s.legs || []).some(l => l && l.v === COPY_V)) delete o.surgical;
  if (o.draft && Array.isArray(o.draft.picks) && F.draft.picks.length !== o.draft.picks.length) o.draft.claims = o.draft.picks.length; return o; }

/* one of two wordings: with lines, without */
export const LO = (a, b) => (LINES_OFF ? b : a);
export const sheet = S => (LINES_OFF ? ownSheet(S) : S);
const dec = p => (p > 0 ? 1 + p / 100 : 1 + 100 / -p), n2 = d => (d >= 1000 ? Math.round(d).toLocaleString('en-US') : (Math.round(d * 100) / 100).toFixed(2));
/* a leg's price and a ticket's price, as "pays 1.65x" and "4.10x" while lines are off */
export const legX = (l, odds) => (LINES_OFF ? (l.x || +l.price ? payTxt(l.x || dec(+l.price)) : '') : odds(l.price));
export const tixX = (d, am) => (LINES_OFF ? (d > 1 ? n2(d) + 'x' : '') : am(d));
export const nm = t => (LINES_OFF ? String(t).replace(/ ML$/, ' to win') : t);
export const rules = R => (LINES_OFF ? ownRules(R) : R);
export const lib = L => (LINES_OFF ? L.filter(c => !NEED_LINE.includes(c.rule)) : L);
export const ruleOn = k => !LINES_OFF || !NEED_LINE.includes(k);
/* a slip or a locked leg saved on this phone before the change: only winners stay on it */
export const keepLegs = L => (LINES_OFF ? (L || []).filter(l => l.mk === 'ml') : L || []);
/* Quick Pick's filters, in payouts */
export const PAYS = [['heavy', '1.3x or less'], ['fav', '1.35x to 1.75x'], ['even', '1.8x to 2.3x'], ['dog', '2.35x to 4x'], ['long', 'Over 4x']];
export const DD_OWN = 'Pick who wins. What it pays comes from both teams’ records and who’s at home. Winners only, one team a game. No ticket pays over 10,000x.';
