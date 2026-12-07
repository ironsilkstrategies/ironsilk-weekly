/* TheDesk · one record (app v122, Dec 7, 2:05 AM). Chris: "Fix the record mismatch". The account panel said 3-16 (+190.3% on the
   leaderboard) while My tickets said 44 graded, 11 cashed. The panel read the wallet's own counters, which only counted D$ bets placed
   straight from the wallet (a challenge, league or draft-room bet was tallied on its own run) and took a stake the moment it went in;
   the public record and My tickets counted every bet row. One D$ record now, from the settled bet rows, every context in it. The worker
   (chat/worker.mjs ddRecord, v3.5.62) counts it the same way; record1207_test.mjs holds the two to the same answer. */
export const DD_CTXL = { wallet: 'Wallet', challenge: 'Challenges', league: 'Leagues', room: 'Draft rooms' };
export function ddRecord(bets) { let w = 0, l = 0, p = 0, staked = 0, back = 0; const by = {};
  for (const x of bets || []) { if (!x || !x.status || x.status === 'open') continue; const k = x.run ? 'challenge' : x.lg ? 'league' : x.dr ? 'room' : 'wallet', c = by[k] || (by[k] = { w: 0, l: 0, p: 0 });
    if (x.status === 'won') { w++; c.w++; } else if (x.status === 'lost') { l++; c.l++; } else if (x.status === 'push') { p++; c.p++; }
    staked += +x.stake || 0; back += +x.back || 0; }
  staked = Math.round(staked * 100) / 100; back = Math.round(back * 100) / 100;
  return { w, l, p, staked, back, roi: staked ? Math.round(1000 * (back - staked) / staked) / 10 : null, by }; }
export const recTxt = R => `${R.w}-${R.l}${R.p ? '-' + R.p : ''}`;
export const roiTxt = R => (R.roi != null ? `${R.roi > 0 ? '+' : ''}${R.roi}% ROI` : '');
/* the record by where the bets were played, when more than one place has any */
export const ddByTxt = R => { const K = Object.keys(DD_CTXL).filter(k => R.by && R.by[k] && R.by[k].w + R.by[k].l + R.by[k].p); return K.length > 1 ? K.map(k => `${DD_CTXL[k]} ${recTxt(R.by[k])}`).join(' · ') : ''; };
/* My tickets by kind: {dd, mine, ls} of {c, l, p} */
const TIX_BYL = { dd: 'D$ bets', mine: 'Tracked', ls: 'LongShots' };
export const tixByTxt = B => Object.keys(TIX_BYL).filter(k => B[k] && B[k].c + B[k].l + B[k].p).map(k => `${TIX_BYL[k]} ${recTxt({ w: B[k].c, l: B[k].l, p: B[k].p })}`).join(' · ');
/* The same pick tracked twice (four taps on ＋ for GS ML −185) counted four times. A ticket that grades itself is one ticket per leg set
   and day: '' for anything else (typed legs can repeat for real). dayOf(leg, ticket) is the day its game was played. */
export function tkSig(t, dayOf) { const L = (t && t.legs) || []; if (!L.length || !L.every(l => (l.src === 'pick' || /^m:/.test(l.ref || '')) && l.sp && l.game && l.pick)) return '';
  return L.map(l => [l.sp, l.game, l.pick, l.price == null ? '' : l.price, dayOf(l, t)].join('|')).sort().join('#'); }
/* My tickets' numbers: items {k, on, r}, legR(item) gives its legs' results, D is the one D$ record (or null when signed out) */
export function tixTally(items, legR, D) { let h = 0, m = 0; const by = { ls: { c: 0, l: 0, p: 0 }, mine: { c: 0, l: 0, p: 0 }, dd: { c: 0, l: 0, p: 0 } };
  items.forEach(x => { const o = by[x.k]; if (!x.on && o) { if (x.r === 'cashed') o.c++; else if (x.r === 'lost') o.l++; else if (x.r === 'push') o.p++; } legR(x).forEach(r => { if (r === 'hit') h++; else if (r === 'miss') m++; }); });
  if (D) by.dd = { c: D.w, l: D.l, p: D.p };
  const c = by.ls.c + by.mine.c + by.dd.c, l = by.ls.l + by.mine.l + by.dd.l, p = by.ls.p + by.mine.p + by.dd.p;
  return { c, l, p, h, m, n: h + m, by, rate: c + l ? Math.round(100 * c / (c + l)) : null, legs: h + m ? Math.round(100 * h / (h + m)) : null }; }
/* the same self-grading ticket tracked again is refused */
export const tkDup = (list, t, sig) => { const sg = sig(t); return !!sg && !list.some(x => x.id === t.id) && list.some(x => sig(x) === sg); };
/* tracked tickets as My tickets items; copies of one self-grading ticket fold into one item that carries every id */
export function tixMine(tickets, res, sig) { const out = [], SG = new Map();
  (tickets || []).forEach(t => { const sg = sig(t), d = sg && SG.get(sg); if (d) { d.ids.push(t.id); return; }
    const r = res(t), x = { k: 'mine', t, on: r === 'open' || r === 'live', ts: +t.ts || 0, r, ids: [t.id] }; if (sg) SG.set(sg, x); out.push(x); });
  return out; }
/* the account panel's record line and its breakdown */
export const ddRecHtml = R => `<span>${recTxt(R)} on settled D$ bets${R.roi != null ? ' · ' + roiTxt(R) : ''}</span></div>${ddByTxt(R) ? `<p class="note w-by">${ddByTxt(R)}</p>` : ''}`;
/* a folded ticket's note and its Delete button (deletes every copy); esc escapes for HTML */
export const tkDelHtml = (ids, esc) => `${ids.length > 1 ? `<p class="note">Tracked ${ids.length} times · counted once</p>` : ''}<div class="row"><button type="button" class="btn ghost sm" data-act="tkdel" data-id="${esc(ids[0])}" data-ids="${esc(ids.join(','))}">${ids.length > 1 ? `Delete all ${ids.length}` : 'Delete'}</button></div>`;
/* a tracked ticket's decimal odds: its own odds, else the legs' prices multiplied (null when a leg has no price) */
export const tkDec = t => { if (t.odds) return t.odds > 0 ? 1 + t.odds / 100 : 1 + 100 / -t.odds; const P = t.legs.map(l => l.price); return P.every(x => x != null) ? P.reduce((a, x) => a * (x > 0 ? 1 + x / 100 : 1 + 100 / -x), 1) : null; };
