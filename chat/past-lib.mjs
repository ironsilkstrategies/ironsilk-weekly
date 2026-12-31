/* TheDesk · a finished game's predictions, for everyone (Dec 31). Each character calls a full final before a game; the server holds those calls in
   the day's board. This hands out one day's finished games and nothing else about them:
     · the final each character called ([away, home]), its name and color
     · in basketball, the numbers its predicted box score is drawn from
     · three plain facts about the teams going in: scoring, record, last five
   No line, no price, no chance, no pick and no tier leaves here, whoever asks. A game that isn't final isn't in the answer unless `early` is on
   (chat/wrangler.toml, EARLY; off). Pure functions, so they test in plain Node. */
export const COPY_V = 'Covers';   /* its scores are another site's */
const num = x => typeof x === 'number' && Number.isFinite(x);
const FACT = /^(avg \S+ [\d.]+-[\d.]+ \S+ [\d.]+-[\d.]+|rec \S+ \d+-\d+ \S+ \d+-\d+|last5 \S+ \d+-\d+ \S+ \d+-\d+)$/;
export const factsOf = fx => String(fx || '').split(/\s*·\s*/).filter(x => FACT.test(x)).join(' · ');
/* is it over? the scoreboard says so, or (the scoreboard has no such game) its day is behind us and it started more than 8 hours ago */
export function isOver(g, d, score, today, now) { if (score) return !!score.done; const t = Date.parse(g.start || ''); return d < today && (!Number.isFinite(t) || now - t > 8 * 36e5); }
const scOf = sc => Object.fromEntries(Object.entries(sc || {}).filter(([v, x]) => v !== COPY_V && Array.isArray(x) && num(+x[0]) && num(+x[1])).map(([v, x]) => [v, [+x[0], +x[1]]]));
/* the board as it was called: each game's finals as they stood when it started (pre: 'sp|game' -> finals, kept by the server). A game whose
   start is known and that was never on a card before it isn't a prediction, so it's left out. No `pre` for that day: the board as it is */
export function called(B, d, pre) { if (!B || !pre || !Array.isArray(B.games)) return B; return { ...B, games: B.games.flatMap(g => { if (!g || (g.day || B.d) !== d || !Number.isFinite(Date.parse(g.start || ''))) return [g]; const sc = pre[g.sp + '|' + g.game]; return sc ? [{ ...g, sc }] : []; }) }; }
/* B: a board · d: which of its days · scoreOf(g): { done, a, h } or null */
export function pastDay(B, d, scoreOf, o) { const out = [], cast = {}, today = o.today, now = o.now; if (!B || !Array.isArray(B.games)) return { d, games: [], cast };
  for (const g of B.games) { if (!g || (g.day || B.d) !== d) continue; const sc = scOf(g.sc); if (!Object.keys(sc).length) continue;
    const s = scoreOf(g), over = isOver(g, d, s, today, now); if (!over && !o.early) continue;
    const f = factsOf(g.fx);
    out.push({ sp: g.sp, game: g.game, ...(g.start ? { start: g.start } : {}), day: d, sc, ...(over && s && num(s.a) && num(s.h) ? { fin: [s.a, s.h] } : {}), ...(over ? {} : { pre: 1 }), ...(g.pb ? { box: 1 } : {}), ...(f ? { f } : {}) });
    for (const v of Object.keys(sc)) { const c = (B.cast || {})[v] || {}; cast[v] = { name: c.name || v, color: c.color || '', chip: c.chip || '' }; } }
  return { d, games: out, cast }; }
/* one game's box numbers, by the same rule */
export function pastBox(B, d, sp, game, scoreOf, o) { const g = ((B || {}).games || []).find(x => x && (x.day || B.d) === d && x.sp === sp && x.game === game); if (!g || !g.pb) return null;
  return isOver(g, d, scoreOf(g), o.today, o.now) || o.early ? g.pb : null; }
