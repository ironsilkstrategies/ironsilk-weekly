/* TheDesk · every character's own predicted box score (public app v136, machine 3.5.102; each character's own read since 3.5.108) — shared by the public app and the machine.
   Dec 24, Chris: "why can't each character have a predicted box score with each players predicted stat lines showing up to back their
   predictions… at this point it all seems like guess work". And, a minute later: "make all of the fixes visually epic and easy on the
   eyes with all the same kind of tech Candice put into the 3d football gamecast".
   A game's base (the machine's desk-pbox.js: each player's projection, his minutes, who's out and since when) plus one character's final
   score becomes that character's box:
   1 · minutes: each player's usual minutes; a NEW absence (played in the last 14 days) hands its minutes to the rotation, mostly to the
       players with room under the cap (the Dec 22 replay: a star plays about +0.7 minutes when a top-3 teammate sits, the rest goes to
       the bench); a 13+ point NBA margin in the character's own score sits the starters about 3 minutes (20+: about 4) on both sides
       (−2.9 and −3.8 in the replay). An absence older than two weeks is already in everyone's averages, so it moves nothing.
   2 · every line from the player's own per-minute rates at those minutes;
   3 · the points made to add up to the character's score exactly (threes with them, assists most of the way), whole numbers like a
       real box score.
   Each of the character's own props shows on its player: backed when its box clears the line, flagged when it doesn't. The court on
   top is drawn in true perspective, like the 3D football field: the far sideline smaller and higher, the paint in team colors, each
   team's five most-used players on its half with the points that character gives them. Pure functions, no network: tests in Node. */

import { markOrder, tabMarks, tabClass, markKey, markRows, withLanes, snipersOf } from './marks.js?v=1';

const CFG = { nba: { tot: 240, cap: 40, blow: 13, big: 20 }, ncaab: { tot: 200, cap: 38, blow: 0, big: 0 } };
const KEYS = ['pts', 'reb', 'ast', 'fg3', 'stl', 'blk', 'to'];
const COMBO = { pra: ['pts', 'reb', 'ast'], pr: ['pts', 'reb'], pa: ['pts', 'ast'], ra: ['reb', 'ast'], sb: ['stl', 'blk'] };
const LAB = { pts: 'pts', reb: 'reb', ast: 'ast', fg3: '3s', stl: 'stl', blk: 'blk', to: 'TO', pra: 'pts+reb+ast', pr: 'pts+reb', pa: 'pts+ast', ra: 'reb+ast', sb: 'stl+blk' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nm = s => String(s || '').normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const last = n => { const p = String(n || '').trim().split(/\s+/); let i = p.length - 1; while (i > 0 && /^(jr\.?|sr\.?|ii|iii|iv)$/i.test(p[i])) i--; return p[i] || n; };
const md = d => { const s = String(d || ''); if (!/^\d{6}$/.test(s)) return ''; const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return `${M[+s.slice(2, 4) - 1] || ''} ${+s.slice(4, 6)}`; };

/* team colors: NBA primaries picked to read on the dark court (navy and black teams take their brighter second color) */
const NBA_C = { ATL: '#E03A3E', BOS: '#008348', BKN: '#8a8d8f', CHA: '#00788C', CHI: '#CE1141', CLE: '#860038', DAL: '#0064B1', DEN: '#1D428A',
  DET: '#C8102E', GS: '#1D428A', GSW: '#1D428A', HOU: '#CE1141', IND: '#0C4A8F', LAC: '#C8102E', LAL: '#552583', MEM: '#5D76A9', MIA: '#98002E',
  MIL: '#00653A', MIN: '#236192', NO: '#1B5E9E', NOP: '#1B5E9E', NY: '#F58426', NYK: '#F58426', OKC: '#007AC1', ORL: '#0077C0', PHI: '#006BB6',
  PHX: '#E56020', PHO: '#E56020', POR: '#E03A3E', SAC: '#5A2D81', SA: '#7d8487', SAS: '#7d8487', TOR: '#CE1141', UTAH: '#6c3fb5', UTA: '#6c3fb5',
  WSH: '#E31837', WAS: '#E31837' };
const PAL = ['#c0392b', '#2471a3', '#1e8449', '#7d3c98', '#d35400', '#117a65', '#a93226', '#2e4053', '#b9770e', '#1f618d', '#6c3483', '#148f77'];
export function teamColor(sp, ab) { if (sp === 'nba' && NBA_C[ab]) return NBA_C[ab]; let h = 0; for (const c of String(ab || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; }

/* largest-remainder rounding: whole numbers that add up to exactly `to` */
function lr(vals, to) { const fl = vals.map(Math.floor); let left = to - fl.reduce((a, b) => a + b, 0); const ord = vals.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0 && ord.length; k = (k + 1) % ord.length, left--) fl[ord[k][1]]++; return fl; }
/* hand `amt` minutes to rows by weight, no one past the cap */
function give(R, amt, w, cap) { for (let pass = 0; pass < 6 && amt > 0.01; pass++) { const W = R.map(r => r.m < cap ? Math.max(0, w(r)) : 0), S = W.reduce((a, b) => a + b, 0); if (!S) break;
    let used = 0; R.forEach((r, i) => { if (!W[i]) return; const add = Math.min(cap - r.m, amt * W[i] / S); r.m += add; used += add; }); amt -= used; } return amt; }

/* one side of one character's box. B: the side's base ({t, r, f, o}); pts: that character's score for this side; margin: this side's
   margin in that score (+ = winning). Returns {t, rows, pts, notes}. */
export function pbxSide(sp, B, pts, margin, rd) {
  const C = CFG[sp] || CFG.nba, notes = [];
  const R = (B && B.r || []).map(a => { const own = rd ? rd(a) : null, av = own ? own.av : Object.fromEntries(KEYS.map((k, i) => [k, +a[2 + i] || 0]));
      return { n: a[0], mpg: +a[1] || 0, av, hm: own ? own.hm : 1, hx: own ? own.hx : null, dm: own ? own.dm || 0 : 0, gp: a[9], q: a[10] === 'q', pos: a[11] || '', m: +a[1] || 0, why: [] }; })
    .filter(r => r.mpg > 0);
  if (!R.length) return { t: B && B.t, rows: [], pts, notes };
  /* 1 · a new absence: the rotation that's left fills the game's minutes. Who gets them: the players with room under the cap, twice as
       much to the ones at his position (the replay: a star plays about +0.7 minutes when a top-3 teammate sits, the rest goes down the bench) */
  const F = (B.f || []).filter(x => x && x[1] > 0), freed = F.reduce((a, x) => a + (+x[1] || 0), 0), before = R.map(r => r.m);
  const posOf = s => /C/.test(s) ? 'C' : /F/.test(s) ? 'F' : /G/.test(s) ? 'G' : '', fpos = new Set(F.map(x => posOf(x[3] || '')).filter(Boolean));
  /* a full-strength game first: everyone who's been playing, the new absences too, scaled to one game's minutes (averages add up to more
     than 240 because nobody plays every night), then the absent players' share goes to the ones left */
  const G = Math.max(1, ...R.map(r => +r.gp || 0)), ex = r => (r.mpg + (r.dm || 0)) * Math.min(1, (+r.gp || G) / G / 0.7);   /* a player who sits a lot of nights (under 70% of the team's games) counts for less */
  const all = R.reduce((a, r) => a + ex(r), 0) + freed, k0 = all > C.tot ? C.tot / all : 1;
  R.forEach(r => { r.m = ex(r) * k0; }); before.splice(0, before.length, ...R.map(r => r.m));
  const need0 = C.tot - R.reduce((a, r) => a + r.m, 0);
  if (need0 > 0) give(R, need0, r => r.mpg >= 6 ? r.mpg * (C.cap - r.m) / C.cap * (fpos.has(posOf(r.pos)) ? 2 : 1) : 0, C.cap);
  (B.o || []).forEach(x => notes.push({ k: 'old', t: `${x[0]} has been out since ${md(x[2]) || 'earlier in the season'}, so his absence is already in everyone's numbers.` }));
  /* 2 · a blowout in this character's own score sits the starters (NBA, both teams) */
  const gap = Math.abs(margin || 0);
  if (C.blow && gap >= C.blow) { const st = R.slice().sort((a, b) => b.m - a.m).slice(0, 5).filter(r => r.mpg >= 28), cut = gap >= C.big ? 3.8 : 2.9; let pool = 0;
    st.forEach(r => { const c = Math.min(cut, r.m - 20); r.m -= c; pool += c; r.why.push('blow'); });
    if (pool > 0) { give(R, pool, r => st.includes(r) || r.mpg < 4 ? 0 : Math.sqrt(r.mpg), C.cap);
      notes.push({ k: 'blow', t: `A ${gap}-point game in this score, so the starters sit about ${Math.round(cut)} minutes and the bench plays them.` }); } }
  /* 3 · the minutes add up to a full game */
  let tot = R.reduce((a, r) => a + r.m, 0);
  for (let pass = 0; pass < 5 && Math.abs(tot - C.tot) > 0.05; pass++) { if (tot < C.tot) give(R, C.tot - tot, r => r.m, C.cap); else { const k = C.tot / tot; R.forEach(r => r.m *= k); } tot = R.reduce((a, r) => a + r.m, 0); }
  if (F.length) { const up = R.map(r => [r, r.m - r.mpg]).filter(([, d]) => d >= 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const who = F.map(x => `${x[0]}${x[2] ? ` (last played ${md(x[2])})` : ''}`), many = F.length > 1;
    const list = who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0];
    notes.push({ k: 'fresh', t: up.length ? `${list} ${many ? 'are' : 'is'} out, so ${many ? 'their' : 'his'} ${Math.round(freed)} minutes a game go to the rotation, most to ${(L => L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0])(up.map(([r, d]) => `${last(r.n)} +${Math.round(d)}`))} minutes over ${up.length > 1 ? 'their averages' : 'his average'}.`
      : `${list} ${many ? 'are' : 'is'} out. The players left already average a full game's minutes between them, so nobody plays much more than usual.` });
    R.forEach(r => { if (r.m - r.mpg >= 1.5) r.why.push('fresh'); }); }
  /* 4 · every line from his own per-minute rates; 5 · points to this character's score */
  R.forEach(r => { const k = r.mpg ? r.m / r.mpg : 0; r.x = Object.fromEntries(KEYS.map(s => [s, r.av[s] * k])); });
  const P0 = R.reduce((a, r) => a + r.x.pts, 0), f = P0 > 0 ? pts / P0 : 1;
  R.forEach(r => { r.x.pts *= f; r.x.fg3 *= f; r.x.ast *= Math.pow(f, 0.7); });
  const keep = R.filter(r => r.m >= 0.5).sort((a, b) => b.m - a.m);
  const mins = lr(keep.map(r => r.m * C.tot / keep.reduce((a, x) => a + x.m, 0)), C.tot), pp = lr(keep.map(r => r.x.pts * pts / Math.max(1e-9, keep.reduce((a, x) => a + x.x.pts, 0))), Math.max(0, Math.round(pts)));
  const rows = keep.map((r, i) => { const o = { n: r.n, min: mins[i], d: Math.round(r.m - r.mpg), q: r.q, pos: r.pos, why: [...new Set(r.why)], s: i < 5, hm: +(r.hm || 1).toFixed(3), hx: r.hx || null };
    KEYS.forEach(s => o[s] = s === 'pts' ? pp[i] : Math.max(0, Math.round(r.x[s]))); o.fg3 = Math.min(o.fg3, Math.floor(o.pts / 3)); return o; });
  rows.filter(r => r.q).forEach(r => notes.push({ k: 'q', t: `${r.n} is questionable; his line has him playing.` }));
  return { t: B.t, rows, pts: Math.round(pts), notes };
}
/* a character's whole box: sc = [away, home] */
export function pbxBuild(base, sc, v, cast) { if (!base || !Array.isArray(sc)) return null; const a = +sc[0], h = +sc[1];
  const ra = pbxReader(base, 'a', v), rh = pbxReader(base, 'h', v);
  return { sp: base.sp, sc: [a, h], v: v || null, how: pbxHow(base, v, cast), a: pbxSide(base.sp, base.a, a, a - h, ra), h: pbxSide(base.sp, base.h, h, h - a, rh) }; }
/* v3.5.108 · Dec 24, Chris: "the characters shouldn't rely on the machines predictions and rather have them rely on their own predictions".
   The five characters that read players each build their box from their own read, the same one behind their props:
   the Simulator (season plus tuned form), the Scorekeeper (the season alone), the Historian (form-heavy), the Coach (the Simulator's
   read times tonight's defense) and the Judge (the four blended by how accurate each has been). Each one's record on a player moves its
   read of him: graded props that hit less often than it expected pull him down, more often push him up, up to 12.5% after enough calls.
   A character that makes no player reads of its own says so, and its box uses the machine's numbers scaled to its own score. */
export const PBX_OWN = ['pts', 'reb', 'ast', 'fg3', 'stl', 'blk'];
/* Dec 24, 2:23 PM, Chris: "I'd like every character to do this". Every character reads players its own way, true to how it reads games:
   the Underdog Spotter sees the dog's players at their ceiling, the Oracle takes the middle of every read, the Brain a player's typical
   night (his median), the Commissioner the season with the better players carrying more minutes, the Scout what he's seen on film lately
   (last 5), the Banker whichever read has the best account on each player, Covers the last 10 games, the Crowd the stars' best form, and
   each heir the two reads of its parents together. */
export const PBX_READS = { Sim: 'season plus recent form', 'Most common': 'the season averages alone', Trends: 'recent form, weighted heavy', Coach: "the season plus form, adjusted for tonight's defense", Judge: 'a blend of the other four, weighted by how accurate each has been',
  Dog: "the underdog's players at their ceiling (a good night for each), the favorite's at their season", Pred: 'the consensus, the middle of every other read of him', Brain: 'his typical night, the median of his last 10 games',
  Power: "the season, with each team's three best players carrying 2 more minutes", Scout: 'what he has shown on film lately, his last 5 games', Banker: "whichever read has the best account on him, weighted by each one's record on him",
  Covers: 'his last 10 games', Consensus: "each team's top two scorers at their best recent form, everyone else at the season" };
const PROPV = ['Sim', 'Most common', 'Trends', 'Coach', 'Judge'];
const own = (v, base) => Object.prototype.hasOwnProperty.call(PBX_READS, v) || !!(base && base.kids && base.kids[v]);
const vecAt = (a, at) => a.length >= at + 6 ? Object.fromEntries(PBX_OWN.map((k, i) => [k, +a[at + i] || 0])) : null;
const VEC = { season: 12, trend: 18, l5: 24, l10: 30, md: 36, hi: 42 };
function pbxReader(base, side, v, depth) {
  if (!base || !own(v, base)) return null; const B = base[side] || {}, cm = +B.cm || 1, br = base.br || null, hxAll = base.hx || {}, hx = hxAll[v] || {};
  const kid = base.kids && base.kids[v];
  const sc = (o, m) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, x * m]));
  const muOf = a => Object.fromEntries(KEYS.map((k, i) => [k, +a[2 + i] || 0]));
  const vec = (a, f) => { const x = vecAt(a, VEC[f]); return x ? { ...muOf(a), ...x } : null; };
  const raw = (w, a) => { const mu = muOf(a);
    if (w === 'Sim') return mu; if (w === 'Most common') return vec(a, 'season') || mu; if (w === 'Trends') return vec(a, 'trend') || mu; if (w === 'Coach') return sc(mu, cm);
    return null; };
  const blend = (L, wt) => { let sw = 0; const acc = Object.fromEntries(KEYS.map(k => [k, 0])); L.forEach((o, i) => { const w = wt ? wt[i] : 1; sw += w; KEYS.forEach(k => acc[k] += w * (o[k] || 0)); }); return sw ? Object.fromEntries(KEYS.map(k => [k, acc[k] / sw])) : null; };
  const judge = a => { const W = ['Sim', 'Most common', 'Trends', ...(cm !== 1 ? ['Coach'] : [])]; return blend(W.map(w => raw(w, a)), W.map(w => 1 / (((br && br[w] != null) ? +br[w] : 0.2) + 0.02))); };
  const fourOf = a => [...['Sim', 'Most common', 'Trends', 'Coach'].map(w => raw(w, a)), judge(a)];
  /* each team's three best by the season (points + rebounds + assists) for the Commissioner; top two scorers for the Crowd */
  const rank = f => { const R = (B.r || []).map(a => { const x = vec(a, 'season') || muOf(a); return [a[0], f(x)]; }).sort((x, y) => y[1] - x[1]); return R.map(x => x[0]); };
  const best3 = v === 'Power' ? new Set(rank(x => x.pts + x.reb + x.ast).slice(0, 3)) : null, top2 = v === 'Consensus' ? new Set(rank(x => x.pts).slice(0, 2)) : null;
  const sub = kid && (depth || 0) < 2 ? kid.map(p => pbxReader(base, side, p, (depth || 0) + 1)) : null;
  return a => { const mu = muOf(a); let av = mu, dm = 0;
    if (PROPV.includes(v) && v !== 'Judge') av = raw(v, a);
    else if (v === 'Judge') av = vecAt(a, VEC.trend) ? judge(a) : mu;
    else if (v === 'Dog') av = base.dog === side ? (vec(a, 'hi') || mu) : (vec(a, 'season') || mu);
    else if (v === 'Pred') { const L = fourOf(a); av = Object.fromEntries(KEYS.map(k => { const xs = L.map(o => o[k] || 0).sort((p, q) => p - q); return [k, xs[2]]; })); }
    else if (v === 'Brain') av = vec(a, 'md') || mu;
    else if (v === 'Power') { av = vec(a, 'season') || mu; if (best3.has(a[0])) dm = 2; }
    else if (v === 'Scout') av = vec(a, 'l5') || mu;
    else if (v === 'Covers') av = vec(a, 'l10') || mu;
    else if (v === 'Consensus') { const s0 = vec(a, 'season') || mu, f = vec(a, 'l5') || s0; av = top2.has(a[0]) ? Object.fromEntries(KEYS.map(k => [k, Math.max(s0[k] || 0, f[k] || 0)])) : s0; }
    else if (v === 'Banker') { const id = nm(a[0]), L = fourOf(a), W = [...PROPV].map((w, i) => { const H = (hxAll[w] || {})[id]; const acc = H && H[1] >= 3 ? (H[0] + 1) / (H[1] + 2) : 0.5; const b0 = (br && br[w] != null) ? +br[w] : 0.2; return Math.max(0.05, acc - 0.4) / (b0 + 0.02); }); av = blend(L, W); }
    else if (sub) { const R2 = sub.map(r => r ? r(a) : null).filter(Boolean); if (R2.length) { av = blend(R2.map(x => x.av)); dm = R2.reduce((s, x) => s + (x.dm || 0), 0) / R2.length; } }
    const H = hx[nm(a[0])]; let hm = 1;
    if (H && H[1] >= 3) { const gap = (H[0] - H[2]) / H[1], k = H[1] / (H[1] + 6); hm = 1 + Math.max(-0.25, Math.min(0.25, gap * k)) * 0.5; }
    if (hm !== 1) av = sc(av, hm);
    return { av, hm, dm, hx: H && H[1] >= 3 ? H : null }; }; }
/* the line under the score bug: whose numbers these are */
export function pbxHow(base, v, cast) { if (!v) return ''; if (!own(v, base)) return 'none';
  if (base.kids && base.kids[v] && !PBX_READS[v]) { const nmv = w => String((cast && cast(w)) || w).replace(/^The /, ''); return `its two parents' reads together (${base.kids[v].map(nmv).join(' and ')})`; }
  if (v === 'Dog' && base.dog) return `${PBX_READS.Dog} (${base[base.dog] && base[base.dog].t} is the dog)`;
  return v === 'Coach' && [base.a, base.h].some(B => B && B.cm && B.cm !== 1) ? `${PBX_READS.Coach} (${[base.a, base.h].filter(B => B && B.cm && B.cm !== 1).map(B => `${B.t} ${B.cm > 1 ? '+' : '−'}${Math.round(Math.abs(B.cm - 1) * 100)}%`).join(', ')})` : PBX_READS[v]; }
/* the value a box gives a prop's stat (combos add up) */
export function pbxVal(row, k) { if (!row) return null; const parts = COMBO[k] || [k]; let t = 0; for (const p of parts) { if (row[p] == null) return null; t += row[p]; } return t; }
/* the character's props on this game, each matched to its player's line: ok true = the box clears it */
export function pbxBacks(box, props) { const by = new Map(); if (!box) return by; const rows = [...box.a.rows, ...box.h.rows];
  (props || []).forEach(p => { const r = rows.find(x => nm(x.n) === nm(p.player)); if (!r) return; const v = pbxVal(r, p.k); if (v == null) return; const thr = +p.thr;
    const ok = p.side === 'under' ? v < thr : Number.isInteger(thr) ? v >= thr : v > thr; const k = nm(r.n);
    (by.get(k) || by.set(k, []).get(k)).push({ lab: `${p.side === 'under' ? 'Under ' + thr : Number.isInteger(thr) ? thr + '+' : 'Over ' + thr} ${LAB[p.k] || p.k}`, v, ok, p: p.p }); });
  return by; }

/* ── the court in 3D: u feet from the left baseline (0…94), v feet from the far sideline (0…50); the camera sits above the near sideline ── */
export const CW = 400, CH = 190;
const F = 330, Z0 = 81.6, HC = 71.6, HZ = -121, XC = 200;
export function pj(u, v, z) { const Z = Z0 + (50 - v); return [XC + F * (u - 47) / Z, HZ + F * (HC - (z || 0)) / Z]; }
const pt = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;
const path = (P, close) => 'M' + P.map(pt).join('L') + (close ? 'Z' : '');
const arc = (cu, cv, r, a0, a1, n) => { const P = []; for (let i = 0; i <= (n || 24); i++) { const a = a0 + (a1 - a0) * i / (n || 24); P.push(pj(cu + r * Math.cos(a), cv + r * Math.sin(a))); } return P; };
/* where each team's five most-used players stand on its own half (left half for the away team), by position when the feed gives one */
const SPOTS = { G: [[34, 24], [24, 6]], F: [[25, 45], [12, 11]], C: [[8, 40]] };
function spots(rows) { const top = rows.slice().sort((a, b) => b.min - a.min).slice(0, 5), free = { G: SPOTS.G.slice(), F: SPOTS.F.slice(), C: SPOTS.C.slice() }, out = [];
  const take = k => free[k] && free[k].length ? free[k].shift() : null, rest = [];
  top.forEach(r => { const k = /C/.test(r.pos) ? 'C' : /F/.test(r.pos) ? 'F' : /G/.test(r.pos) ? 'G' : ''; const s = k && take(k); if (s) out.push([r, s]); else rest.push(r); });
  rest.forEach(r => { const s = take('G') || take('F') || take('C') || take('F') || take('G'); if (s) out.push([r, s]); }); return out; }
/* the five most-used players on each team, on its own half, with the points this character gives them: feet along the floor (u) and from
   the far sideline (v), so any drawing of the court can stand them (the 3D room puts them on the home team's own floor, pre3d.js) */
export const pbxPins = (box, ta, th) => [['a', false, ta], ['h', true, th]].flatMap(([k, home, t]) => spots(box[k].rows).map(([r, [u, v]]) => ({ u: home ? 94 - u : u, v, t: last(r.n).toUpperCase(), n: r.pts, c: t.color }))).sort((p, q) => p.v - q.v);
/* how wide a label in capitals draws, in ems (Libre Franklin 800): WEMBANYAMA is far wider than VASSELL, so a count of letters let long
   names run out of their pill */
const EM = { A: .72, B: .69, C: .7, D: .73, E: .62, F: .59, G: .75, H: .76, I: .34, J: .58, K: .73, L: .57, M: .89, N: .76, O: .78, P: .67, Q: .78, R: .7, S: .66, T: .64, U: .73, V: .7, W: 1.03, X: .71, Y: .69, Z: .64, ' ': .26, "'": .26, '’': .26, '-': .36, '.': .28 };
export const pbxW = t => [...String(t)].reduce((n, c) => n + (EM[c] || .63), 0);
/* the pins' pills, laid out so none covers another: q = [{ t, x, y (its middle), sc, fs }], far ones first; each comes back with its left
   edge, width and height, moved up over any pill it would touch */
export function pbxPills(q, W) { const put = []; return q.map(p => { const w = pbxW(p.t) * p.fs + 9 * p.sc, h = 12.6 * p.sc, x0 = Math.max(2, Math.min(W - w - 2, p.x - w / 2)); let y0 = p.y - h / 2;
  for (let i = 0; i < 6; i++) { const o = put.find(r => x0 < r.x0 + r.w + 1 && r.x0 < x0 + w + 1 && y0 < r.y0 + r.h + .6 && r.y0 < y0 + h + .6); if (!o) break; y0 = o.y0 - h - 1; }
  const r = { ...p, x0, y0, w, h }; put.push(r); return r; }); }
export function pbxCourt(box, ta, th, uid) {
  const A = esc(ta.ab), H = esc(th.ab), ca = ta.color, ch = th.color, id = 'pc' + uid;
  const floor = path([pj(0, 0), pj(94, 0), pj(94, 50), pj(0, 50)], true), apron = path([pj(-5, -4), pj(99, -4), pj(99, 55), pj(-5, 55)], true);
  const base = path([pj(-5, 55), pj(99, 55), [pj(99, 55)[0], pj(99, 55)[1] + 9], [pj(-5, 55)[0], pj(-5, 55)[1] + 9]], true);
  let planks = ''; for (let v = 2.5; v < 50; v += 2.5) planks += `<path d="${path([pj(0, v), pj(94, v)])}"/>`;
  const end = (L) => { const u = L ? 0 : 94, s = L ? 1 : -1, bu = u + s * 5.25;
    const key = path([pj(u, 17), pj(u + s * 19, 17), pj(u + s * 19, 33), pj(u, 33)], true);
    const three = [pj(u, 3), pj(u + s * 14, 3), ...arc(bu, 25, 23.75, s > 0 ? -1.186 : Math.PI + 1.186, s > 0 ? 1.186 : Math.PI - 1.186, 32), pj(u + s * 14, 47), pj(u, 47)];
    const ft = path(arc(u + s * 19, 25, 6, -Math.PI / 2, Math.PI / 2 * 3, 28), true);
    const bb = [pj(u + s * 4, 22, 9.6), pj(u + s * 4, 28, 9.6), pj(u + s * 4, 28, 13), pj(u + s * 4, 22, 13)];
    const rim = path(arc(bu, 25, 0.9, 0, Math.PI * 2, 16).map(([x, y]) => [x, y - (pj(bu, 25)[1] - pj(bu, 25, 10)[1])]), true);
    const post = [pj(u - s * 2, 25), pj(u - s * 2, 25, 11.4)];
    const lbl = pj(u + s * 12, 21);
    return `<path class="pc-key" fill="${L ? ca : ch}" d="${key}"/><path class="pc-ln" d="${path(three)}"/><path class="pc-ln" d="${ft}"/>
      <text class="pc-end" x="${lbl[0].toFixed(1)}" y="${(lbl[1] + 4).toFixed(1)}">${L ? A : H}</text>
      <path class="pc-post" d="${path(post)}"/><path class="pc-bb" d="${path(bb, true)}"/><path class="pc-rim" d="${rim}"/>`; };
  const mid = path([pj(47, 0), pj(47, 50)]), cc = path(arc(47, 25, 6, 0, Math.PI * 2, 40), true), cl = pj(47, 25);
  /* the pins: the five most-used players on each team, with the points this character gives them */
  const pins = []; [['a', false], ['h', true]].forEach(([k, home]) => spots(box[k].rows).forEach(([r, [u, v]]) => { const uu = home ? 94 - u : u;
    const [x, y] = pj(uu, v), [, yt] = pj(uu, v, 7.5), sc = 0.78 + 0.32 * (v / 50); pins.push({ v, x, y, yt, sc, r, c: home ? ch : ca }); }));
  pins.sort((p, q) => p.v - q.v);
  const pinSvg = pbxPills([...pins].reverse().map(p => ({ ...p, y1: p.y, t: `${last(p.r.n).toUpperCase()} ${p.r.pts}`, y: p.yt, fs: 8.4 * p.sc })), CW).reverse().map(p => {
    return `<g class="pc-pin"><ellipse cx="${p.x.toFixed(1)}" cy="${p.y1.toFixed(1)}" rx="${(5 * p.sc).toFixed(1)}" ry="${(1.8 * p.sc).toFixed(1)}" fill="${p.c}" opacity=".9"/>
      <path class="pc-stem" d="M${p.x.toFixed(1)},${p.y1.toFixed(1)}L${p.x.toFixed(1)},${(p.y0 + p.h).toFixed(1)}"/>
      <rect x="${p.x0.toFixed(1)}" y="${p.y0.toFixed(1)}" width="${p.w.toFixed(1)}" height="${p.h.toFixed(1)}" rx="${(p.h / 2).toFixed(1)}" fill="${p.c}"/>
      <text x="${(p.x0 + p.w / 2).toFixed(1)}" y="${(p.y0 + p.h / 2 + 3 * p.sc).toFixed(1)}" style="font-size:${p.fs.toFixed(1)}px">${esc(p.t)}</text></g>`; }).join('');
  return `<svg class="pc-svg" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="Court view: each team's five most-used players with the points this character gives them">
    <defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9793f"/><stop offset="1" stop-color="#e0a565"/></linearGradient>
    <radialGradient id="${id}g" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <path d="${base}" fill="#06190f"/><path d="${apron}" fill="#0f3a28"/><path d="${floor}" fill="url(#${id}w)"/><g class="pc-pl">${planks}</g><path d="${floor}" fill="url(#${id}g)"/>
    ${end(true)}${end(false)}<path class="pc-ln" d="${mid}"/><path class="pc-ln" d="${cc}"/><path class="pc-ln" d="${floor}"/>
    <text class="pc-mid" x="${cl[0].toFixed(1)}" y="${(cl[1] + 3).toFixed(1)}">THEDESK</text>${pinSvg}</svg>`;
}

/* ── the whole thing: o = {sp, id, a:{ab, nick}, h:{ab, nick}, base, chars:[{v, name, color, sc:[a, h], calls}], props:{voice: [prop…]}, court} ──
   calls: its bets on this game with their lane ranks, for the Sniper and crown marks (marks.js); a character without them carries no mark
   court(pins): another drawing of the floor in place of this file's own (the 3D room's home floor) */
export function pbxHtml(o) {
  if (!o || !o.base || !(o.chars || []).length) return '';
  const sp = o.sp || o.base.sp, uid = String(o.id || 'x').replace(/\W/g, '').slice(0, 24) || 'x';
  const ta = { ab: o.a.ab, nick: o.a.nick || o.a.ab, color: o.a.color || teamColor(sp, o.a.ab) }, th = { ab: o.h.ab, nick: o.h.nick || o.h.ab, color: o.h.color || teamColor(sp, o.h.ab) };
  const chars = markOrder(o.chars.filter(c => Array.isArray(c.sc) && isFinite(+c.sc[0]) && isFinite(+c.sc[1])).slice(0, 24)); if (!chars.length) return '';
  const pick = PICKV.get('pbx-' + uid), on = Math.max(0, chars.findIndex(c => c.v === pick));
  const inputs = chars.map((c, i) => `<input type="radio" class="pbx-i pbx-i${i}" name="pbx-${uid}" id="pbx-${uid}-${i}" data-v="${esc(c.v)}"${i === on ? ' checked' : ''}>`).join('');
  const tabs = chars.map((c, i) => `<label for="pbx-${uid}-${i}" class="pbx-l pbx-l${i}${tabClass(c)}" style="--c:${esc(c.color || '#d8c690')}"><i></i>${tabMarks(c)}${esc(String(c.name || c.v).replace(/^The /, ''))} <b>${+c.sc[0]}–${+c.sc[1]}</b></label>`).join('');
  const sim = chars.find(c => c.v === 'Sim'), base = o.base.dog || !sim || +sim.sc[0] === +sim.sc[1] ? o.base : { ...o.base, dog: +sim.sc[0] < +sim.sc[1] ? 'a' : 'h' };
  const panels = chars.map((c, i) => { const box = pbxBuild(base, c.sc, c.v, o.cast); const backs = pbxBacks(box, (o.props || {})[c.v]); return `<div class="pbx-p pbx-p${i}">${panel(sp, box, c, ta, th, backs, uid + i, o.court)}</div>`; }).join('');
  return `<div class="pbx" style="--ca:${ta.color};--ch:${th.color}">${inputs}<div class="pbx-tabs" role="tablist" aria-label="Whose box score">${tabs}</div>${markKey(chars)}<div class="pbx-ps">${panels}</div></div>`;
}
/* the public app's section in an open game: every character with a final score on it, the ones with props on this game first.
   cast(v) → {name, color}; propsAll() → the board's props ({sp, player, k, thr, side, by:[{v, p}]}) */
export function pbxSection(g, b, cast, propsAll, feed) {
  try {
    if (!b || !b.pb || !b.sc || !g) return '';
    const SN = snipersOf(feed), calls = {}; for (const m of ['ml', 'spread', 'total']) for (const c of (b.calls || {})[m] || []) (calls[c.v] = calls[c.v] || []).push({ m, s: c.s, pick: c.pick, price: c.price, hit: c.hit, r: c.r });
    const props = {}; for (const p of (propsAll ? propsAll() : [])) { if (p.sp !== b.sp) continue; for (const c of (p.by || [])) (props[c.v] = props[c.v] || []).push({ player: p.player, k: p.k, thr: p.thr, side: p.side, p: c.p }); }
    const chars = Object.entries(b.sc).map(([v, x]) => { const k = cast ? cast(v) : { name: v }; return { v, name: k.name, color: k.color, sc: [x[0], x[1]], n: (props[v] || []).length, calls: withLanes(b.sp, v, calls[v], SN) }; })
      .sort((x, y) => (y.n > 0) - (x.n > 0) || (x.v === 'Sim' ? -1 : y.v === 'Sim' ? 1 : 0));
    const h = pbxHtml({ sp: b.sp, id: g.k, a: { ab: g.a.ab, nick: g.a.nick || g.a.ab }, h: { ab: g.h.ab, nick: g.h.nick || g.h.ab }, base: b.pb, chars, props, cast: v => { const k = cast ? cast(v) : null; return (k && k.name) || v; } });
    return h ? `<div class="g-sec"><h4>Every character’s box score</h4><p class="g-note">Tap a character to see the box its final score makes: each player’s minutes and stat line, who’s out, and its props on those players, ✓ when its own box clears the line.</p>${h}</div>` : '';
  } catch (e) { return ''; }
}
function panel(sp, box, c, ta, th, backs, uid, court) {
  const [a, h] = box.sc, win = a === h ? '' : a > h ? ta.ab : th.ab, by = Math.abs(a - h);
  const bug = `<div class="pbx-bug"><div class="pbx-sd"><span class="pbx-mk" style="--tc:${ta.color}">${esc(ta.ab)}</span><em>${a}</em></div>
    <div class="pbx-mid"><small>${esc(c.name || c.v)} calls it</small><b>${win ? `${esc(win)} by ${by}` : 'Dead even'}</b><span>Total ${a + h}</span></div>
    <div class="pbx-sd h"><em>${h}</em><span class="pbx-mk" style="--tc:${th.color}">${esc(th.ab)}</span></div></div>`;
  const nmC = esc(String(c.name || c.v).replace(/^The /, '')), pos = /s$/i.test(nmC) ? nmC + '’' : nmC + '’s';
  const how = box.how === 'none' ? `<div class="pbx-how none">${nmC} doesn’t read players yet, so this box is the machine’s player numbers, scaled to ${pos} score.</div>`
    : box.how ? `<div class="pbx-how">${pos} own read of every player: ${esc(box.how)}${[...box.a.rows, ...box.h.rows].some(r => r.hm !== 1) ? ', moved by its record on each player' : ''}.</div>` : '';
  const recs = [...box.a.rows, ...box.h.rows].filter(r => r.hm !== 1 && Math.abs(r.hm - 1) >= 0.02).sort((x, y) => Math.abs(y.hm - 1) - Math.abs(x.hm - 1)).slice(0, 3);
  const notes = [...box.a.notes.map(n => [n, ta]), ...box.h.notes.map(n => [n, th])];
  if (recs.length) notes.push([{ k: 'rec', t: `${pos} own record moves ${recs.length === 1 ? 'one player' : recs.length + ' players'}: ${recs.map(r => `${r.n} ${r.hx ? `${r.hx[0]}-${r.hx[1] - r.hx[0]} on its props (it expected ${Math.round(r.hx[2])} hits)` : ''}, read ${Math.round(Math.abs(r.hm - 1) * 100)}% ${r.hm < 1 ? 'lower' : 'higher'}`).join('; ')}.` }, { color: c.color || '#d8c690', ab: '★' }]);
  const seen = new Set(), ns = notes.filter(([n]) => { const k = n.k + n.t; if (seen.has(k)) return false; seen.add(k); return true; })
    .map(([n, t]) => `<div class="pbx-n ${n.k}" style="--tc:${t.color}"><span class="pbx-mk" style="--tc:${t.color}">${esc(t.ab)}</span><p>${esc(n.t)}</p></div>`).join('');
  const nb = [...backs.values()].reduce((a, L) => a + L.length, 0), ok = [...backs.values()].reduce((a, L) => a + L.filter(x => x.ok).length, 0);
  const who = nmC;
  const sum = nb ? `<div class="pbx-sum${ok === nb ? ' all' : ''}">${ok === nb ? `<b>All ${nb}</b> of ${who}'s props on this game clear` : `<b>${ok} of ${nb}</b> of ${who}'s props on this game clear`} in its own box.</div>` : '';
  return `${bug}${markRows(c)}${how}<div class="pbx-court">${court ? court(pbxPins(box, ta, th)) : pbxCourt(box, ta, th, uid)}</div>${ns ? `<div class="pbx-ns">${ns}</div>` : ''}${sum}${team(box.a, ta, backs)}${team(box.h, th, backs)}
    <p class="pbx-ft">Each line is the player's numbers a minute, as this character reads them, times the minutes this score gives him, and the points add up to ${a}–${h}. A box score changes no pick.</p>`;
}
function team(S, t, backs) {
  const maxM = 44;
  const row = r => { const B = backs.get(nm(r.n)) || [], tag = r.why.includes('fresh') ? `<i class="pbx-tg up">+${Math.max(1, r.d)} min</i>` : r.why.includes('blow') ? `<i class="pbx-tg dn">${Math.min(-1, r.d)} min</i>` : '';
    return `<div class="pbx-r${r.s ? ' st' : ''}${B.length ? ' has' : ''}"><div class="pbx-nm"><b>${esc(r.n)}</b>${r.q ? '<i class="pbx-tg q">Q</i>' : ''}${tag}
      <span class="pbx-mn" style="--w:${Math.min(100, r.min / maxM * 100).toFixed(0)}%"><s></s>${r.min} min</span></div>
      <div class="pbx-pt">${r.pts}</div><div class="pbx-c">${r.reb}</div><div class="pbx-c">${r.ast}</div><div class="pbx-c">${r.fg3}</div><div class="pbx-c">${r.stl}</div><div class="pbx-c">${r.blk}</div>
      ${B.length ? `<div class="pbx-bk">${B.slice().sort((x, y) => (y.p || 0) - (x.p || 0)).slice(0, 3).map(x => `<span class="${x.ok ? 'ok' : 'no'}">${x.ok ? '✓' : '✗'} ${esc(x.lab)} <small>box ${x.v}</small></span>`).join('')}${B.length > 3 ? `<span class="mr">+${B.length - 3} more · ${B.filter(x => x.ok).length} of ${B.length} clear</span>` : ''}</div>` : ''}</div>`; };
  /* ten players a side; the rest of the bench in one row, so the column still adds up to the score */
  const top = S.rows.slice(0, 10), rest = S.rows.slice(10), rs = k => rest.reduce((a, r) => a + r[k], 0);
  const restRow = rest.length ? `<div class="pbx-r rest"><div class="pbx-nm"><b>Rest of the bench (${rest.length})</b><span class="pbx-mn" style="--w:${Math.min(100, rs('min') / maxM * 100).toFixed(0)}%"><s></s>${rs('min')} min</span></div>
      <div class="pbx-pt">${rs('pts')}</div><div class="pbx-c">${rs('reb')}</div><div class="pbx-c">${rs('ast')}</div><div class="pbx-c">${rs('fg3')}</div><div class="pbx-c">${rs('stl')}</div><div class="pbx-c">${rs('blk')}</div></div>` : '';
  return `<div class="pbx-t" style="--tc:${t.color}"><div class="pbx-th"><span class="pbx-mk" style="--tc:${t.color}">${esc(t.ab)}</span><b>${esc(t.nick)}</b><em>${S.pts}</em>
    <span class="pbx-hd"><i>PTS</i><i>REB</i><i>AST</i><i>3PM</i><i>STL</i><i>BLK</i></span></div>${top.map(row).join('')}${restRow}</div>`;
}

export const PBX_CSS = `.pbx{position:relative;margin:6px -4px 0;padding:12px 10px 10px;border-radius:16px;overflow:hidden;isolation:isolate;color:#F3EEDF;font-family:"Franklin","Franklin Gothic Medium","Helvetica Neue",Arial,sans-serif;
background:radial-gradient(70% 70% at 0% 0%,color-mix(in srgb,var(--ca) 50%,transparent),transparent 70%),radial-gradient(70% 70% at 100% 0%,color-mix(in srgb,var(--ch) 50%,transparent),transparent 70%),linear-gradient(180deg,#0b1f15,#04120b 80%)}
.pbx::before{content:"";position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(115deg,rgba(255,255,255,.025) 0 2px,transparent 2px 9px);pointer-events:none}
.pbx-i{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px}
.pbx-tabs{display:flex;gap:6px;overflow-x:auto;margin:0 -10px 10px;padding:0 10px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.pbx-tabs::-webkit-scrollbar{display:none}
.pbx-l{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:8px 11px;border-radius:999px;border:1px solid rgba(243,238,223,.16);background:rgba(0,0,0,.32);font-weight:700;font-size:12.5px;line-height:1;font-family:inherit;color:rgba(243,238,223,.74);cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums}
.pbx-l i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}.pbx-l b{color:#F3EEDF;font-weight:800}
.pbx-p{display:none;animation:pbxin .35s ease-out}@keyframes pbxin{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
${Array.from({ length: 24 }, (_, i) => `.pbx-i${i}:checked~.pbx-ps .pbx-p${i}{display:block}.pbx-i${i}:checked~.pbx-tabs .pbx-l${i}{background:color-mix(in srgb,var(--c) 26%,rgba(0,0,0,.4));border-color:var(--c);color:#F3EEDF}`).join('')}
.pbx-i:focus-visible~.pbx-tabs{outline:2px solid #F2D067;outline-offset:2px;border-radius:12px}
.pbx-bug{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;padding:0 2px}
.pbx-sd{display:flex;align-items:center;gap:9px}.pbx-sd.h{justify-content:flex-end}
.pbx-sd em{font:900 46px/.9 "Big Shoulders","Arial Narrow",Impact,sans-serif;font-style:normal;font-variant-numeric:tabular-nums;text-shadow:0 2px 12px rgba(0,0,0,.5)}
.pbx-mk{display:inline-block;font:900 14px/1 "Big Shoulders","Arial Narrow",Impact,sans-serif;letter-spacing:.05em;padding:4px 6px 3px;border-radius:5px;background:var(--tc);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.pbx-mid{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;min-width:96px}.pbx-mid small{font-size:11px;color:rgba(243,238,223,.6)}
.pbx-mid b{font:900 21px/1 "Big Shoulders","Arial Narrow",Impact,sans-serif;letter-spacing:.02em}.pbx-mid span{font-size:12px;color:rgba(243,238,223,.74)}
.pbx-court{margin:6px -6px 0}.pc-svg{display:block;width:100%;height:auto;overflow:visible}
.pc-pl path{stroke:rgba(90,45,10,.22);stroke-width:.6;fill:none}.pc-ln{fill:none;stroke:rgba(255,255,255,.82);stroke-width:1.1;stroke-linejoin:round}
.pc-key{opacity:.82}.pc-end{fill:rgba(255,255,255,.9);font:900 12px "Big Shoulders","Arial Narrow",Impact,sans-serif;letter-spacing:.12em;text-anchor:middle}
.pc-mid{fill:rgba(255,255,255,.55);font:900 7.5px "Big Shoulders","Arial Narrow",Impact,sans-serif;letter-spacing:.3em;text-anchor:middle}
.pc-post{stroke:#1d1d1d;stroke-width:2.2}.pc-bb{fill:rgba(255,255,255,.55);stroke:#fff;stroke-width:.8}.pc-rim{fill:none;stroke:#ff6a1a;stroke-width:1.3}
.pc-pin{filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))}.pc-stem{stroke:rgba(255,255,255,.8);stroke-width:1}.pc-pin text{fill:#fff;font-weight:800;font-family:"Franklin",Arial,sans-serif;text-anchor:middle;letter-spacing:.02em}
.pbx-ns{display:grid;gap:6px;margin-top:8px}.pbx-n{display:grid;grid-template-columns:auto 1fr;gap:9px;align-items:start;padding:9px 11px;border-radius:12px;background:rgba(0,0,0,.42);border-left:4px solid var(--tc)}
.pbx-n p{margin:0;font-size:13px;line-height:1.35;color:#F3EEDF}.pbx-n.old p{color:rgba(243,238,223,.74)}.pbx-n.blow{background:linear-gradient(90deg,rgba(255,180,61,.16),rgba(0,0,0,.42))}
.pbx-sum{margin-top:8px;padding:8px 11px;border-radius:12px;background:rgba(255,180,61,.13);font-size:13px;color:rgba(243,238,223,.86)}.pbx-sum.all{background:rgba(61,220,132,.13)}.pbx-sum b{color:#F3EEDF}
.pbx-t{margin-top:12px;border-radius:14px;background:rgba(0,0,0,.34);overflow:hidden;border-top:3px solid var(--tc)}
.pbx-th{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;padding:9px 10px 7px;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 30%,transparent),transparent 80%)}
.pbx-th b{font-weight:800;font-size:14px;line-height:1.1;font-family:inherit}.pbx-th em{font:900 26px/1 "Big Shoulders","Arial Narrow",Impact,sans-serif;font-style:normal}
.pbx-hd,.pbx-r{--cols:minmax(0,1fr) 36px repeat(5,28px)}.pbx-hd{margin-top:4px;padding-top:6px;border-top:1px solid rgba(243,238,223,.08)}.pbx-hd{grid-column:1/-1;display:grid;grid-template-columns:var(--cols);font-style:normal}
.pbx-hd i{font-weight:800;font-size:9.5px;line-height:1;font-family:inherit;letter-spacing:.02em;white-space:nowrap;overflow:hidden;color:rgba(243,238,223,.5);text-align:center;font-style:normal}.pbx-hd i:first-child{grid-column:2}
.pbx-r{display:grid;grid-template-columns:var(--cols);align-items:center;padding:7px 10px;border-top:1px solid rgba(243,238,223,.08);font-variant-numeric:tabular-nums}
.pbx-r.st .pbx-nm b{color:#fff}.pbx-r:not(.st) .pbx-nm b{color:rgba(243,238,223,.82);font-weight:700}.pbx-r.st+.pbx-r:not(.st){border-top:1px dashed rgba(243,238,223,.22)}
.pbx-nm{min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px}.pbx-nm b{font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.pbx-mn{flex:1 0 100%;position:relative;display:block;font-size:10.5px;color:rgba(243,238,223,.55);padding-top:5px}.pbx-mn s{position:absolute;left:0;top:1px;height:3px;width:var(--w);border-radius:2px;background:var(--tc);box-shadow:0 0 6px var(--tc);text-decoration:none}
.pbx-pt{font:900 22px/1 "Big Shoulders","Arial Narrow",Impact,sans-serif;text-align:center}.pbx-c{font-size:13.5px;font-weight:700;text-align:center;color:rgba(243,238,223,.9)}
.pbx-tg{font-weight:800;font-size:10px;line-height:1;font-family:inherit;font-style:normal;padding:3px 5px 2px;border-radius:999px}.pbx-tg.up{background:rgba(61,220,132,.2);color:#7ff0b0}.pbx-tg.dn{background:rgba(255,180,61,.2);color:#ffd28a}.pbx-tg.q{background:rgba(255,143,128,.2);color:#ff9a88}
.pbx-bk{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.pbx-bk span{font-size:11.5px;font-weight:700;padding:4px 8px;border-radius:8px;background:rgba(0,0,0,.4);border-left:3px solid}
.pbx-bk .ok{border-color:#3ddc84;color:#7ff0b0}.pbx-bk .no{border-color:#ffb43d;color:#ffd28a}.pbx-bk small{color:rgba(243,238,223,.6);font-weight:600}.pbx-bk .mr{border:0;background:none;color:rgba(243,238,223,.6);font-weight:600;padding-left:2px}
.pbx-r.rest .pbx-nm b{color:rgba(243,238,223,.6);font-weight:600;font-style:italic}.pbx-how{margin:8px 2px 0;font-size:12.5px;line-height:1.35;color:rgba(243,238,223,.78)}.pbx-how.none{color:#ffd28a}.pbx-n.rec{background:linear-gradient(90deg,rgba(242,208,103,.14),rgba(0,0,0,.42))}.pbx-ft{margin:10px 2px 0;font-size:11.5px;line-height:1.35;color:rgba(243,238,223,.55)}
@media (prefers-reduced-motion:reduce){.pbx-p{animation:none}}`;
/* the character a reader picked stays picked when the page draws again (live scores redraw the Slate) */
const PICKV = new Map();
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', e => { const t = e.target; if (t && t.classList && t.classList.contains('pbx-i')) PICKV.set(t.name, t.dataset.v); }, true);
/* the page gets the styles once */
if (typeof document !== 'undefined' && document.getElementById && !document.getElementById('pbx-css')) { const st = document.createElement('style'); st.id = 'pbx-css'; st.textContent = PBX_CSS; (document.head || document.documentElement).appendChild(st); }
