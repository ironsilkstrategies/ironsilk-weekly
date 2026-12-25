/* TheDesk · games already started, on the Slate (public app v151).
   Dec 25, Chris: "Fix the visitor gap". A visitor's Slate lost a game within the hour of its start: the hourly sheet listed only games
   still to come (feeds/onnow.mjs now keeps them). And at midnight Central the day turned over, so a West Coast game still going left
   everyone's Slate before it was final. Here last night's games stay on today's sheet until they end; then they're in Finals. */
const LONG = 8 * 36e5, name = g => `${g.a.ab}@${g.h.ab}`;
/* last night's games still going: from the sheet's own `late`, or from yesterday's day while the phone still holds last hour's sheet.
   Each keeps its own day (d) and its own key, so the same two teams playing again tonight stay two games. */
export function lateOf(SL, today, over) { const now = Date.now(), seen = new Set();
  return [...(SL.late || []), ...SL.days.filter(D => D.d < today).flatMap(D => D.games.map(g => ({ ...g, d: D.d })))]
    .filter(g => { const k = g.d + g.k; if (!(g.d < today) || !(g.t <= now) || now - g.t > LONG || g.fin || seen.has(k) || over(g.sp, name(g), g.t)) return false; seen.add(k); return true; })
    .map(g => ({ ...g, k: g.k + '|' + g.d })); }
/* the day's games for the sheet on screen */
export const onSheet = (SL, D, today, over) => (D.d === today ? [...lateOf(SL, today, over), ...D.games] : D.games);
/* live scores for today's sheet: each started game's league, on the day its game belongs to */
export async function slateScores(SL, i, today, over, scores) { const L = SL.days.filter(D => D.d >= today), D = L[i] || L[0]; if (!D || D.d !== today) return false;
  const soon = Date.now() + 5 * 60e3, by = new Map(), add = (d, sp) => by.set(d, (by.get(d) || new Set()).add(sp));
  for (const g of onSheet(SL, D, today, over)) if (g.t <= soon) add(g.d || today, g.sp);
  if (!by.size) return false; await Promise.all([...by].map(([d, sps]) => scores([...sps], d.replace(/-/g, '')))); return true; }
