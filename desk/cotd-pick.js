/* TheDesk · who's the Character of the Day (v94, Nov 29). One rule, used here and by the desk's own
   publisher, byte for byte; the phone keeps the same rule, checked by a parity test. Chris: "pick a character that is hot and the top choice for the day by what kind of week
   it's having… valuing his confidence heavy as well as his bankroll.. but it should be the official picks".
   · Only characters with an official game pick today.
   · Hot: in the green over its last 7 days of official picks, with at least 3 graded.
   · Score: today's confidence, weighted heavy (each 0.05 of it counts like a unit), plus its bankroll: its D$ book's week (each 2% of
     it counts like a unit; Nov 30, Chris: yes), or the week's units on an older page that doesn't carry the book.
   The desk names it once its card locks (feed.cotd); this works it out the same way for a page that doesn't say. */
export const COTD_W = 20, COTD_MIN = 3, COTD_CF0 = 0.6, COTD_BW = 0.5;
const shift = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const won = p => (+p > 0 ? +p / 100 : 100 / Math.abs(+p || 100));
/* its week: the desk's own count (characters[].week) or, on an older page, its recent results */
export function weekOf(c, d) { if (c && c.week && isFinite(+c.week.u)) { const o = { w: +c.week.w || 0, l: +c.week.l || 0, u: +(+c.week.u).toFixed(2) }; if (c.week.br != null && isFinite(+c.week.br)) o.br = +(+c.week.br).toFixed(2); return o; }
  const o = { w: 0, l: 0, u: 0 }, from = shift(d, -7);
  for (const r of (c && c.recent) || []) { if (!r || r.kind === 'prop' || !(String(r.d) >= from && String(r.d) < d)) continue; if (r.r === 'win') { o.w++; o.u += won(r.price); } else if (r.r === 'loss') { o.l++; o.u -= 1; } }
  o.u = +o.u.toFixed(2); return o; }
export function cotdScore(c, d) { const G = ((c && c.picks) || []).filter(p => p && p.kind !== 'prop'), wk = weekOf(c, d);
  const bank = wk.br != null ? COTD_BW * wk.br : wk.u; if (!G.length || wk.w + wk.l < COTD_MIN || !(bank > 0)) return null;
  const P = G.map(p => +p.p).filter(x => isFinite(x) && x > 0), cf = P.length ? P.reduce((a, b) => a + b, 0) / P.length : null;
  return { s: COTD_W * ((cf == null ? COTD_CF0 : cf) - 0.5) + bank, cf, wk, n: G.length }; }
/* the pick: the desk's name for today when it gave one, otherwise the best score (ties: the bigger week, then A–Z) */
export function cotdPick(F) { const d = F && F.today && F.today.d, C = (F && F.characters) || []; if (!d || !C.length) return null;
  const K = F.cotd; if (K && K.v && K.d === d) { const c = C.find(x => x && x.v === K.v); if (c && (c.picks || []).some(p => p && p.kind !== 'prop')) { const s = cotdScore(c, d);
    return { c, s: s ? s.s : null, cf: K.cf != null && isFinite(+K.cf) ? +K.cf : s ? s.cf : null, wk: K.week && isFinite(+K.week.u) ? weekOf({ week: K.week }, d) : weekOf(c, d), n: (c.picks || []).filter(p => p && p.kind !== 'prop').length, desk: true }; } }
  let best = null; for (const c of C) { const s = cotdScore(c, d); if (!s) continue;
    const k = x => x.br != null ? x.br : x.u; if (!best || s.s > best.s + 1e-9 || (Math.abs(s.s - best.s) < 1e-9 && (k(s.wk) > k(best.wk) || (k(s.wk) === k(best.wk) && String(c.name) < String(best.c.name))))) best = { c, ...s }; }
  return best; }
