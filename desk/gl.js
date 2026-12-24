/* TheDesk public app · gl.js — the live bar for a ticket's game lines (totals, spreads, moneylines), read off the phone's own live score.
   app.js: founderLeg (LongShots) draws it; sweat.js gets it through A.glNow. Plain functions, no state. */
/* v135 · Dec 23, 7:17 PM, Chris: "I want when on sgp games that the regular beta bar shows up on those respective picks on the machine and on
   the public app". A prop leg filled its bar; the totals and spreads on the same ticket had none. Every full-game line now reads its own bar off
   this phone's live score (the same score the leg grades from), live and final:
   · a total fills like a prop: points so far against the line (115 of 198.5), gold climbing, green once it's over; an under is blue while
     it stays under, red once it's gone
   · a spread or moneyline sits either side of the cover point (the mark in the middle): further right is more room, the same way for a dog
     (+10.5 down 5 is covering by 5.5) and a favorite (−7 up 3 is short by 4); a moneyline reads up / down / tied
   Halves, periods and F5 have no full-game score to read and keep their own lines. The machine draws the same bar (shared.js glBarState). */
const GL_SC = { nba: 12, ncaab: 10, nfl: 10, ncaaf: 14, nhl: 2, mlb: 3 };
function gl0(l, liveOf, ab) { const glAb = (sp, x) => (typeof ab === 'function' ? ab(sp, x) : String(x || '').toUpperCase());
  if (!l || !l.game || l.prop || l.player || l.ph || typeof liveOf !== 'function') return null; const lv = liveOf(l);
  if (!lv || (lv.state !== 'in' && lv.state !== 'post') || lv.a == null || lv.h == null || !Number.isFinite(+lv.a) || !Number.isFinite(+lv.h)) return null;
  const A = +lv.a, H = +lv.h, post = lv.state === 'post', pk = String(l.pick || '').trim(), n = x => +(+x).toFixed(1); let m, dec = l.st === 'hit' ? 'won' : l.st === 'miss' ? 'lost' : l.st === 'push' ? 'push' : null;
  if ((m = pk.match(/^(Over|Under)\s+(\d+(?:\.\d+)?)$/i))) { const T = A + H, X = +m[2], over = /over/i.test(m[1]);
    if (!dec && (post || T > X)) dec = T === X && post ? 'push' : (over ? T > X : T < X) ? 'won' : 'lost';
    const tone = dec === 'push' ? 'push' : dec === 'won' ? 'ok' : dec === 'lost' ? 'cold' : over ? 'run' : 'cool';
    return { kind: 'tot', val: T, thr: X, under: !over, fill: Math.max(0, Math.min(100, X ? T / X * 100 : 0)), mark: null, tone, txt: `${T} of ${X}`, mk: dec === 'won' ? ' ✓' : dec === 'lost' ? ' ✕' : dec === 'push' ? ' ↔' : '' }; }
  const [aw, hm] = String(l.game).split('@'); if (!(m = pk.match(/^(\S+)\s+(ML|[+-]\d+(?:\.\d+)?)$/i)) || !aw || !hm) return null;
  const tm = glAb(l.sp, m[1]), home = tm === glAb(l.sp, hm); if (!home && tm !== glAb(l.sp, aw)) return null;
  const ml = /^ml$/i.test(m[2]), mg = home ? H - A : A - H, c = n(mg + (ml ? 0 : +m[2]));
  if (!dec && post) dec = c === 0 ? 'push' : c > 0 ? 'won' : 'lost';
  const S = GL_SC[l.sp] || 10, tone = dec === 'push' ? 'push' : dec === 'won' ? 'ok' : dec === 'lost' ? 'cold' : c > 0 ? 'run' : c < 0 ? 'cold' : 'cool';
  const txt = ml ? (mg > 0 ? `up ${n(mg)}` : mg < 0 ? `down ${n(-mg)}` : 'tied') : c > 0 ? `covering by ${c}` : c < 0 ? `short by ${n(-c)}` : 'on the number';
  return { kind: 'side', mg, cush: c, ml, fill: Math.max(3, Math.min(100, 50 + Math.max(-1, Math.min(1, c / S)) * 50)), mark: 50, tone, txt, mk: dec === 'won' ? ' ✓' : dec === 'lost' ? ' ✕' : dec === 'push' ? ' ↔' : '' }; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const glBar = G => `<span class="fl-bar gl ${G.tone}" role="img" aria-label="${esc(G.txt)}"><i style="width:${G.fill.toFixed(0)}%"></i>${G.mark != null ? '<b></b>' : ''}</span><small class="fl-bt ${G.tone}">${esc(G.txt)}${G.mk}</small>`;
/* app.js calls gl(l, liveOf, ab, 1) for the bar's HTML on a LongShot leg; sweat.js gets the plain read through A.glNow */
export function gl(l, liveOf, ab, html) { const G = gl0(l, liveOf, ab); return html ? (G ? glBar(G) : '') : G; }
export { glBar };
