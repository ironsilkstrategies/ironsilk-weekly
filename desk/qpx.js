/* ── v129 · Dec 13, 11:12 AM, Chris: "I need a few filters added on the build a ticket feature… 1. Character parlay picks 2. Best results
   from certain co-sign characters who do well together 3. Highest character confidences 4. Sniper only 5. Best characters in respective
   lanes over the last week… their best picks". ⚡ Quick Pick's 🎛 Filters get a row of their own, The characters, in his order:
     🧩 Character parlays   the leg rides on a character's own parlay today (its game parlay, the Banker's, or its Signature Game SGP)
     🤝 Proven pairs        two characters on this side who, over the last 60 days, won together when they agreed (the machine's
                            board.bx.pr: 10+ graded calls side by side, 55%+ and up units; best 12 by units)
     🔥 Top confidence      the 10 legs on this board with the highest single character's own confidence behind them
     🎯 Sniper calls only   unchanged (v125): a call in one of the character's Sniper lanes
     📅 Week's lane leaders the character with the best units in that lane over the last 7 days (board.bx.wk: 3+ graded, up units)
                            is on it; each leader keeps its 3 most confident calls in the lanes it leads
   They only choose which legs the builder offers: no pick, record or freeze moves. Pure, so Node can test it (qpx1213app_test.mjs). ── */
export const QX = [['cp', '🧩 Character parlays'], ['pr', '🤝 Proven pairs'], ['hi', '🔥 Top confidence'], ['sn', '🎯 Sniper calls only'], ['wk', '📅 Week’s lane leaders']];
export const QX_TOP = 10, QX_WK = 3;
const fin = x => x != null && x !== '' && isFinite(+x);
const pct = p => Math.round(+p * 100) + '%';
const idOf = x => x.k + '|' + x.mk + '|' + x.side;
/* the side a board call or a parlay leg is on, read off its game ('AWAY@HOME') and its words */
export function sideOf(game, pick, mk) { const t = String(pick || '').trim(); if (mk === 'total') return /^(o|over)\b|^o\d/i.test(t) ? 'over' : /^(u|under)\b|^u\d/i.test(t) ? 'under' : null;
  const [a, h] = String(game || '').split('@'), tm = t.split(/\s+/)[0]; return tm && tm === a ? 'away' : tm && tm === h ? 'home' : null; }
export function mkOf(pick) { const t = String(pick || '').trim(); if (!t) return null; if (/^(o|u|over|under)\s?\d|^(over|under)\b/i.test(t)) return 'total'; if (/\bML\b|moneyline/i.test(t)) return 'ml';
  const m = t.match(/\s(PK|pk|[+-]\d+(?:\.\d+)?)\b/); if (!m) return /^\S+$/.test(t) ? 'ml' : null; return /^[+-]\d{3,}$/.test(m[1]) ? 'ml' : 'spread'; }
const legKey = (sp, game, mk, sd) => [sp, game, mk, sd].join('|');
const nameOf = (B, v) => ((B && B.cast && B.cast[v]) || {}).name || ((B && B.bx && B.bx.nm) || {})[v] || v;
/* every game leg on a character's parlay today, keyed the way the board reads a side */
export function parlayLegs(feed) { const out = new Map(), add = (who, v, sp, game, pick) => { if (!sp || !game || !pick) return; const mk = mkOf(pick); if (!mk) return; const sd = sideOf(game, pick, mk); if (!sd) return;
    const k = legKey(sp, game, mk, sd); const L = out.get(k) || []; if (!L.some(x => x.v === v)) L.push({ v, who }); out.set(k, L); };
  const V = (feed && feed.vip) || {};
  for (const P of V.parlays || []) { if (!P || P.px) continue;   /* its game parlay and its strong-suit ticket; the prop parlay holds no game sides */ for (const l of P.legs || []) if (l && !l.hidden && l.game) add(P.who, P.v, l.sp, l.game, l.pick); }
  if (V.banker) for (const l of V.banker.legs || []) if (l && !l.hidden && l.game) add('The Banker', 'Banker', l.sp, l.game, l.pick);
  for (const c of (feed && feed.characters) || []) { const G = c && c.sgp; if (!G || G.hidden) continue; for (const l of G.legs || []) if (l && l.kind !== 'prop' && !l.hidden) add(c.name, c.v, l.sp || G.sp, l.game || G.game, l.pick); }
  return out; }
/* what each filter reads off this board, worked out once per feed and pool */
let MEMO = null;
export function qxCtx(feed, B, pool) { if (MEMO && MEMO.f === feed && MEMO.B === B && MEMO.p === pool) return MEMO.c;
  const bx = (B && B.bx) || {}, c = { par: parlayLegs(feed), pr: (bx.pr || []).filter(r => Array.isArray(r) && r.length >= 5), wk: bx.wk || {}, top: new Map(), lead: new Map(), B };
  const P = pool || [];
  /* 🔥 the 10 strongest legs by their most confident character (ties at the 10th stay in) */
  const mx = P.map(x => ({ id: idOf(x), p: Math.max(-1, ...(x.calls || []).map(q => fin(q.p) ? +q.p : -1)) })).filter(x => x.p > 0).sort((a, b) => b.p - a.p);
  const seen = new Set(), U = mx.filter(x => !seen.has(x.id) && seen.add(x.id)), cut = U.length > QX_TOP ? U[QX_TOP - 1].p : 0;
  for (const x of U) if (x.p >= cut - 1e-9) c.top.set(x.id, x.p);
  /* 📅 each lane's leader this week, and its three most confident calls in the lanes it leads */
  const by = new Map();
  for (const x of P) for (const q of x.calls || []) { const L = q.r && c.wk[q.r.k]; if (!L || L[0] !== q.v) continue; const a = by.get(q.v) || []; a.push({ id: idOf(x), p: fin(q.p) ? +q.p : 0, v: q.v, lab: q.r.lab || q.r.k, rec: L }); by.set(q.v, a); }
  for (const a of by.values()) { const s = new Set(); a.sort((x, y) => y.p - x.p).filter(x => !s.has(x.id) && s.add(x.id)).slice(0, QX_WK).forEach(x => { const L = c.lead.get(x.id) || []; L.push(x); c.lead.set(x.id, L); }); }
  MEMO = { f: feed, B, p: pool, c }; return c; }
/* the proven pair on this side, best first */
const pairOn = (c, x) => { const on = new Set((x.calls || []).map(q => q.v)); return c.pr.find(r => on.has(r[0]) && on.has(r[1]) && (!x.v || r[0] === x.v || r[1] === x.v)) || null; };
const parOn = (c, x) => { const g = (x.b && x.b.game) || x.game, sd = x.side; if (!g || !sd) return null;
  const L = c.par.get(legKey(x.sp, g, x.mk, sd)) || (x.game && x.game !== g ? c.par.get(legKey(x.sp, x.game, x.mk, sd)) : null) || null;
  return L && x.v ? (L.some(o => o.v === x.v) ? L : null) : L; };
const leadOn = (c, x) => { const L = c.lead.get(idOf(x)); return L ? (x.v ? L.filter(o => o.v === x.v) : L) : null; };
let LAST = null;
/* does a leg pass the five (Sniper stays in app.js) */
export function qx(x, F, feed, B, pool) { if (!(F.cp || F.pr || F.hi || F.wk)) return true; const c = LAST = qxCtx(feed, B, pool);
  if (F.cp && !parOn(c, x)) return false;
  if (F.pr && !pairOn(c, x)) return false;
  if (F.hi) { const p = c.top.get(idOf(x)); if (p == null) return false; if (x.v && !(x.calls || []).some(q => q.v === x.v && +q.p >= p - 1e-9)) return false; }
  if (F.wk) { const L = leadOn(c, x); if (!L || !L.length) return false; }
  return true; }
/* what the leg shows under it, for the filters that are on (F: the build's own filters, never a chip count's) */
export function qxWhy(x, why, F) { const c = LAST; if (!F || !c || !x || !x.calls || !(F.cp || F.pr || F.hi || F.wk)) return why || ''; const w = why ? [why] : [];
  if (F.cp) { const L = parOn(c, x); if (L) w.push('🧩 on ' + L.map(o => o.who).slice(0, 2).join(' & ') + '’s parlay'); }
  if (F.pr) { const r = pairOn(c, x); if (r) w.push(`🤝 ${nameOf(c.B, r[0])} + ${nameOf(c.B, r[1])} ${r[2]}–${r[3]} together`); }
  if (F.hi) { const q = (x.calls || []).filter(q => fin(q.p)).sort((a, b) => b.p - a.p)[0]; if (q) w.push(`🔥 ${nameOf(c.B, q.v)} ${pct(q.p)}`); }
  if (F.wk) { const o = (leadOn(c, x) || [])[0]; if (o) w.push(`📅 ${nameOf(c.B, o.v)} leads ${o.lab} this week ${o.rec[1]}–${o.rec[2]}`); }
  return w.join(' · '); }
