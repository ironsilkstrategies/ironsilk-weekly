/* v114 · Dec 6, Chris: "can we bring the sweat room function to the subscribers as a feature on the public app… that would be dope if they
   could track their tickets the same way as I do on the machine". THE SWEAT BOARD, for members, at #sweat.
   The machine's board (desk-sweat.js, Dec 1) reads the machine's own tickets and grader. This one reads what a member tracks on the public
   app: the tickets on My tickets (the desk's picks, a Props slip, or legs they type in), their open D$ bets, and on the owner's account the
   founder's LongShots. app.js turns each into plain data (the live scores, box scores and grading it already does); this file draws it.
     · ONE CARD PER TICKET. A cash-chance dial (each leg's live chance multiplied out, moving from the pre-game number), stake and payout,
       and one lane per leg: the pick and price, the score and clock or the start, the leg's live chance or the prop's count toward its line.
     · THE HEDGE CHECK. A real-money ticket with one leg left gets a banner on top: lock the profit, protect the stake, or ride it (and what
       riding is worth on the leg's live chance). It goes loud the moment that last leg tips. It informs only: nothing here places a bet.
     · LEGS THEY TYPE. "Bills -3 -110" is matched to tonight's game on the Slate by the team's name, so it scores, moves and grades itself
       like a desk pick (matchLeg, below). A leg that names no team it can be sure of stays one they mark themselves on My tickets.
   Pure parts (preOf, chanceOf, tone, hedgeState, hedgeMath, order, totals, matchLeg) take plain data so Node can test them. */

import { entitled } from './member.js?v=2';
import { gl } from './gl.js?v=1';
import { LINES_OFF, legX, tixX, nm } from './clean.js?v=1';
import { gcSpan } from './gcgo-app.js?v=1';
import { PLAIN } from './gates.js?v=1';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fin = x => typeof x === 'number' && Number.isFinite(x);
const LAB = { nfl: 'NFL', ncaaf: 'CFB', nba: 'NBA', ncaab: 'CBB', nhl: 'NHL', mlb: 'MLB' };
export const impP = pr => (pr == null || !isFinite(+pr) || Math.abs(+pr) < 100 ? null : +pr < 0 ? -pr / (-pr + 100) : 100 / (+pr + 100));
export const decOf = pr => (pr == null || !isFinite(+pr) || Math.abs(+pr) < 100 ? null : +pr > 0 ? 1 + pr / 100 : 1 + 100 / -pr);
const sgn = x => (x == null || !isFinite(+x) ? '' : (+x > 0 ? '+' : '−') + Math.abs(Math.round(+x)));
const pctTxt = p => (p == null ? '—' : p >= 1 ? '100' : p <= 0 ? '0' : p < 0.01 ? '<1' : p > 0.99 ? '>99' : String(Math.round(p * 100)));
export function money(x, unit) { if (x == null || !isFinite(+x)) return ''; const n = Math.abs(+x), u = unit === 'D$' ? 'D$' : '$';
  return (+x < 0 ? '−' : '') + u + (n >= 1000 ? Math.round(n).toLocaleString('en-US') : u === 'D$' ? (Math.round(n * 100) / 100).toLocaleString('en-US') : n.toFixed(2)); }

/* ── pure ── */
const doneSt = st => st === 'won' || st === 'push';
const openSt = st => st === 'live' || st === 'pre' || st === 'own';
/* the pre-game chance: every leg's own number multiplied, else the ticket's own odds; null when neither is known */
export function preOf(T) { const L = (T && T.legs) || []; if (!L.length) return null;
  if (L.every(l => l.p0 > 0 && l.p0 < 1)) return L.reduce((a, l) => a * l.p0, 1);
  return T.p0 > 0 && T.p0 < 1 ? T.p0 : null; }
/* the chance right now: the pre-game number moved by each leg (live chance over its pre-game chance; a won leg counts 1). A leg with no
   price of its own takes an even share of what the ticket's odds leave once the priced legs are counted. */
export function chanceOf(T) { const L = (T && T.legs) || []; if (!L.length) return null;
  if (L.some(l => l.st === 'lost')) return 0; if (L.every(l => doneSt(l.st))) return 1;
  const pre = preOf(T); if (pre == null) return null;
  const known = L.filter(l => l.p0 > 0 && l.p0 < 1), unk = L.length - known.length;
  const share = unk ? Math.pow(Math.min(1, pre / known.reduce((a, l) => a * l.p0, 1)), 1 / unk) : null;
  let p = pre; for (const l of L) { const base = l.p0 > 0 && l.p0 < 1 ? l.p0 : share; if (!(base > 0)) continue;
    const q = doneSt(l.st) ? 1 : l.q != null && fin(+l.q) ? Math.max(0, Math.min(1, +l.q)) : base; p *= q / base; }
  return Math.max(0, Math.min(1, p)); }
/* the dial's colour band */
export function tone(p) { if (p === 1) return 'cash'; if (p === 0) return 'bust'; if (p == null) return 'none'; return p >= 0.6 ? 'hot' : p >= 0.3 ? 'warm' : 'cold'; }
/* legs → { window, last, live }: two legs or more, none lost, exactly one still to settle */
export function hedgeState(legs) { legs = legs || []; if (legs.length < 2 || legs.some(l => l.st === 'lost')) return { window: false };
  const open = legs.map((l, i) => ({ l, i })).filter(x => openSt(x.l.st)); if (open.length !== 1) return { window: false, open: open.length };
  return { window: true, last: open[0].i, live: open[0].l.st === 'live' }; }
/* the machine's hedge math (shared.js hedgeInfo): P = what the ticket pays back in all, S = the stake, opp = the other side's price */
export function hedgeMath(P, S, opp) { const dh = decOf(opp); if (!(P > 0) || !(S > 0) || !(dh > 1)) return null;
  const Heq = P / dh, Hbe = S / (dh - 1); return { P, S, opp: +opp, dh, Heq, lock: P - S - Heq, Hbe, ifWin: P - S - Hbe }; }
/* what riding is worth on average: chance × payout − stake */
export const rideEV = (q, P, S) => (q == null || !(P > 0) || !(S > 0) ? null : q * P - S);
/* the last leg live in a hedge window first, then a hedge window waiting on its start, then live tickets by chance, then the rest by first start */
export function order(V) { const rank = v => (v.hedge && v.hedge.window ? (v.hedge.live ? 0 : 1) : v.live ? 2 : 3);
  return V.slice().sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? (b.chance == null ? -1 : b.chance) - (a.chance == null ? -1 : a.chance) : 0)
    || String(a.next || '9').localeCompare(String(b.next || '9')) || String(a.id).localeCompare(String(b.id))); }
/* the strip on top: real money and D$ never added together */
export function totals(V) { const o = { open: V.length, live: 0, usd: { n: 0, riding: 0, collect: 0 }, dd: { n: 0, riding: 0, collect: 0 } };
  V.forEach(v => { o.live += (v.legs || []).filter(l => l.st === 'live').length; if (v.stake > 0 && v.payout > 0) { const m = v.unit === 'D$' ? o.dd : o.usd; m.n++; m.riding += v.stake; m.collect += v.payout; } });
  return o; }
/* one ticket, plain data → everything the card needs */
export function view(T) { const legs = T.legs || [], pre = preOf(T), chance = chanceOf(T), hs = hedgeState(legs);
  let hedge = null;
  if (hs.window && T.unit !== 'D$' && T.hedge !== false) { const l = legs[hs.last], opp = l.opp != null && fin(+l.opp) && Math.abs(+l.opp) >= 100 ? +l.opp : -110;
    hedge = { ...hs, leg: l, q: l.st === 'own' ? null : l.q, info: T.stake > 0 && T.payout > 0 ? hedgeMath(T.payout, T.stake, opp) : null, oppLabel: l.oppLabel || 'the other side', oppReal: !!l.oppReal && l.opp != null }; }
  const next = legs.filter(l => l.st === 'pre' && l.start).map(l => l.start).sort()[0] || null;
  return { ...T, pre, chance, hedge, next, live: legs.some(l => l.st === 'live'), won: legs.filter(l => l.st === 'won').length, lost: legs.filter(l => l.st === 'lost').length, push: legs.filter(l => l.st === 'push').length }; }

/* ── legs they type, matched to a game on the Slate ──
   games: [{ sp, t (ms), a: { ab, nick, name }, h: {…} }]. Returns { sp, game, start, pick } with pick in the form the app grades
   ("BUF -3", "BUF ML", "Over 44.5"), or null when the leg doesn't name one game it can be sure of. */
const PRICE_TAIL = /\s*\(?([+-−]\d{3,5})\)?\s*$/;
const wordRe = w => new RegExp('(^|[^A-Za-z0-9])' + String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^A-Za-z0-9])', 'i');
const abRe = w => new RegExp('(^|[^A-Za-z0-9])' + String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^A-Za-z0-9])');
function teamHits(text, sp, T) { const out = [], seen = new Set();
  const add = (re, kind) => { const m = re.exec(text); if (!m) return; const i = m.index + m[1].length, len = m[0].length - m[1].length; if (seen.has(i)) return; seen.add(i); out.push({ i, len, kind }); };
  const name = String(T.name || ''), nick = String(T.nick || ''), ab = String(T.ab || '').toUpperCase();
  if (name.length >= 4) add(wordRe(name), 'name');
  if (nick.length >= 3) add(wordRe(nick), 'nick');
  /* the school or city on its own ("Kentucky -4.5"): the name without the nickname */
  if (name && nick && name.toLowerCase().endsWith(nick.toLowerCase())) { const loc = name.slice(0, name.length - nick.length).trim(); if (loc.length >= 4) add(wordRe(loc), 'loc'); }
  if (ab.length >= 2 && !/^(ML|PK|OVER|UNDER|TT|SGP|PTS|REB|AST|SOG|YDS|TD|TDS|HR|RBI)$/.test(ab)) add(abRe(ab), 'ab');
  /* drop a hit sitting inside a longer one ("Buffalo Bills" holds "Bills") */
  return out.filter(h => !out.some(o => o !== h && o.i <= h.i && o.i + o.len >= h.i + h.len && o.len > h.len)); }
export function matchLeg(text, games, opt = {}) {
  const raw = String(text || '').trim(); if (!raw || !Array.isArray(games) || !games.length) return null;
  const s = raw.replace(PRICE_TAIL, '').trim(), after = opt.after != null ? +opt.after : null;
  const cands = [];
  for (const g of games) { if (!g || !g.a || !g.h || !g.sp) continue; if (after != null && fin(+g.t) && +g.t < after) continue;
    const A = teamHits(s, g.sp, g.a), H = teamHits(s, g.sp, g.h); if (A.length || H.length) cands.push({ g, A, H }); }
  if (!cands.length) return null;
  /* one team, more than one game in the window (a back-to-back): its next game; two different teams in different games: not sure */
  const key = c => c.A.length && c.H.length ? 'both|' + c.g.sp + '|' + c.g.a.ab + '@' + c.g.h.ab : c.g.sp + '|' + (c.A.length ? c.g.a.ab : c.g.h.ab);
  const keys = new Set(cands.map(key)); if (keys.size > 1) return null;
  cands.sort((x, y) => (+x.g.t || 0) - (+y.g.t || 0)); const { g, A, H } = cands[0];
  const hits = [...A.map(h => ({ ...h, side: 'a' })), ...H.map(h => ({ ...h, side: 'h' }))].sort((x, y) => x.i - y.i);
  let rest = s; [...hits].sort((x, y) => y.i - x.i).forEach(h => { rest = rest.slice(0, h.i) + ' ' + rest.slice(h.i + h.len); });
  rest = rest.replace(/\b(vs\.?|v\.?|at|@|\/|-{2,}|game|full game|fg)\b/gi, ' ').replace(/[@\/,]/g, ' ').replace(/\s+/g, ' ').trim();
  const both = A.length && H.length, side = hits[0].side, tm = side === 'a' ? g.a.ab : g.h.ab, game = `${g.a.ab}@${g.h.ab}`, start = fin(+g.t) ? new Date(+g.t).toISOString() : '';
  let m, pick = null;
  if ((m = rest.match(/^(over|under|o|u)\s*(\d+(?:\.\d+)?)$/i))) { if (!both) return null; pick = `${/^o/i.test(m[1]) ? 'Over' : 'Under'} ${+m[2]}`; }   /* one team + over is a team total: not graded here */
  else if (!rest || /^(ml|moneyline|money line|to win|win|straight up|su)$/i.test(rest) || /^(pk|pick'?em|pick)$/i.test(rest)) pick = `${tm} ML`;
  else if ((m = rest.match(/^([+-−])\s*(\d+(?:\.\d+)?)$/))) pick = `${tm} ${m[1] === '+' ? '+' : '-'}${+m[2]}`;
  if (!pick) return null;
  return { sp: g.sp, game, start, pick }; }
/* the grading pick a matched leg carries (saved in its ref as m:…) */
export const gradePick = l => (l && l.src === 'own' && l.sp && l.game && /^m:/.test(String(l.ref || '')) ? String(l.ref).slice(2) : '');

/* ── drawing ── */
const R = 46, C = 2 * Math.PI * R;
const SW = { prev: {}, exp: {}, buzzed: {} };
function dialHtml(v, big) { const t = tone(v.chance), p = v.chance == null ? 0 : Math.max(0, Math.min(1, v.chance));
  const to = (C * (1 - p)).toFixed(1), from = SW.prev[v.id] != null ? SW.prev[v.id] : C.toFixed(1);
  const mv = v.pre != null && v.chance != null && v.chance !== v.pre && (v.live || v.won) && v.chance > 0 && v.chance < 1 ? Math.round((v.chance - v.pre) * 100) : null;
  return `<div class="swd ${t}${big ? ' big' : ''}" role="img" aria-label="Cash chance ${pctTxt(v.chance)} percent"><svg viewBox="0 0 108 108" aria-hidden="true">
    <circle cx="54" cy="54" r="${R}" class="swd-tr"/><circle cx="54" cy="54" r="${R}" class="swd-arc" stroke-dasharray="${C.toFixed(1)}" style="stroke-dashoffset:${from}" data-to="${to}" data-id="${esc(v.id)}"/></svg>
    <div class="swd-v"><b>${pctTxt(v.chance)}<i>%</i></b><small>CASH CHANCE</small>${mv ? `<em class="${mv > 0 ? 'up' : 'dn'}">${mv > 0 ? '▲' : '▼'}${Math.abs(mv)} from ${Math.round(v.pre * 100)}</em>` : ''}</div></div>`; }
function laneHtml(l) { const badge = { won: ['WON', 'won'], lost: ['LOST', 'lost'], push: ['PUSH', 'push'], live: ['LIVE', 'live'], pre: [l.when || 'PREGAME', 'pre'], own: ['YOU MARK IT', 'own'] }[l.st] || ['', 'pre'];
  const gm = l.aw && l.hm ? (l.a != null && l.st !== 'pre' && l.st !== 'own' ? `${gcSpan(l.sp, { id: l.gid }, 'sw-sc', `${esc(l.aw)} <b>${l.a}</b> – <b>${l.h}</b> ${esc(l.hm)}`, l.pk)}${l.st === 'live' && l.clock ? ` <span class="sw-clk">${esc(l.clock)}</span>` : l.final ? ' <span class="sw-fin">FINAL</span>' : ''}`
    : `<span class="sw-sc">${esc(l.aw)} @ ${esc(l.hm)}</span>${l.late ? ' <span class="sw-late">should be under way, waiting on the score</span>' : ''}`) : l.st === 'own' ? '<span class="sw-sc">No game matched. Mark it on My tickets as it settles.</span>' : '';
  let bar = '';
  if (l.prog && fin(+l.prog.v) && fin(+l.prog.t) && +l.prog.t > 0) { const P = l.prog, under = P.d === 'under', fill = Math.max(0, Math.min(100, P.v / P.t * 100)), ok = under ? P.v <= P.t : P.v >= P.t;
    bar = `<div class="sw-bar"><i class="${ok ? 'ok' : under ? 'cool' : 'run'}" style="width:${fill.toFixed(0)}%"></i></div><div class="sw-bt">${P.v} of ${P.t}${ok && !under ? ' · cleared' : ''}${l.st === 'live' && l.q != null ? ` · <b>${pctTxt(l.q)}%</b> to hit` : ''}</div>`; }
  else if (l.gl) { const G = l.gl; bar = `<div class="sw-bar${G.mark != null ? ' mid' : ''}"><i class="${G.tone === 'push' ? 'cool' : G.tone}" style="width:${G.fill.toFixed(0)}%"></i></div><div class="sw-bt">${esc(G.txt)}${G.mk}${l.st === 'live' && l.q != null ? ` · <b>${pctTxt(l.q)}%</b> to hit` : ''}</div>`; }
  else if (l.st === 'live' && l.q != null) { const c = l.q >= 0.6 ? 'ok' : l.q >= 0.4 ? 'run' : 'cold', mv = l.p0 != null ? Math.round((l.q - l.p0) * 100) : 0;
    bar = `<div class="sw-bar"><i class="${c}" style="width:${Math.round(l.q * 100)}%"></i></div><div class="sw-bt"><b>${pctTxt(l.q)}%</b> to hit${mv ? ` · <span class="${mv > 0 ? 'up' : 'dn'}">${mv > 0 ? '▲' : '▼'}${Math.abs(mv)}</span> from ${Math.round(l.p0 * 100)}%` : ''}</div>`; }
  else if (l.st === 'pre' && l.p0 != null) bar = `<div class="sw-bt dim">${pctTxt(l.p0)}% before it starts</div>`;
  return `<div class="sw-lane ${badge[1]}"><span class="sw-sp sp-${esc(l.sp || 'x')}">${LAB[l.sp] || (l.sp ? esc(String(l.sp).toUpperCase()) : '·')}</span>
    <div class="sw-lm"><div class="sw-pk">${esc(l.dd ? nm(l.pick) : l.pick)}${l.price != null ? ` <span class="sw-pr">${l.dd ? legX(l, sgn) : sgn(l.price)}</span>` : ''}</div><div class="sw-gm">${gm}</div>${bar}</div>
    <span class="sw-bd ${badge[1]}">${badge[1] === 'live' ? '<i></i>' : ''}${esc(badge[0])}</span></div>`; }
const KIND = { mine: 'Tracked', dd: 'D$ bet', ls: 'LongShot' };
function cardHtml(v, settled) { const rec = v.lost ? 'bust' : v.legs.length && v.won + v.push === v.legs.length && v.won > 0 ? 'cash' : '';
  const meta = [KIND[v.kind] || '', v.legs.length + ' leg' + (v.legs.length > 1 ? 's' : ''), v.kind === 'dd' && LINES_OFF ? tixX(v.dec) : v.odds != null ? sgn(v.odds) : ''].filter(Boolean).join(' · ');
  const mon = v.stake > 0 && v.payout > 0 ? `<div class="sw-mon"><span>Stake <b>${money(v.stake, v.unit)}</b></span><span class="arw">→</span><span>Pays <b class="gold">${money(v.payout, v.unit)}</b>${v.real === false ? ' <small>est.</small>' : ''}</span></div>`
    : v.kind === 'mine' && !PLAIN ? '<div class="sw-mon none">No stake set. Add one when you track a ticket and the payout and hedge math show here.</div>' : '';
  const togo = v.legs.length - v.won - v.lost - v.push;
  const tally = v.won || v.lost || v.push ? `<div class="sw-tal">${v.won ? `<span class="w">${v.won} in</span>` : ''}${v.lost ? `<span class="l">${v.lost} lost</span>` : ''}${v.push ? `<span>${v.push} push</span>` : ''}${togo > 0 ? `<span>${togo} to go</span>` : ''}</div>` : '';
  return `<article class="sw-card${v.live ? ' live' : ''}${v.hedge && v.hedge.window && !PLAIN ? ' hw' : ''}${settled ? ' done ' + rec : ''}" data-key="sw-${esc(v.id)}">
    ${settled && rec ? `<div class="sw-stamp ${rec}">${rec === 'cash' ? 'CASHED' : 'BUSTED'}</div>` : ''}
    <div class="sw-head"><div class="sw-hl"><div class="sw-nm">${esc(v.name)}</div><div class="sw-meta">${esc(meta)}</div>${mon}${tally}</div>${dialHtml(v, !settled)}</div>
    ${settled ? '' : `<div class="sw-lanes">${v.legs.map(laneHtml).join('')}</div>`}</article>`; }
function hedgeHtml(v) { const H = v.hedge, I = H.info, l = H.leg, id = esc(v.id);
  const head = `<div class="sw-hwt"><span class="sw-tag">${H.live ? '<i></i>HEDGE CHECK · LAST LEG LIVE' : 'HEDGE CHECK · ONE LEG LEFT'}</span><span class="sw-hwn">${esc(v.name)}</span></div>
    <div class="sw-hwl"><span class="sw-sp sp-${esc(l.sp || 'x')}">${LAB[l.sp] || '·'}</span><b>${esc(l.dd ? nm(l.pick) : l.pick)}${l.price != null ? ' ' + (l.dd ? legX(l, sgn) : sgn(l.price)) : ''}</b>
      <span class="sw-now">${l.st === 'live' && l.a != null ? gcSpan(l.sp, { id: l.gid }, 'sw-ls', `${esc(l.aw)} ${l.a}–${l.h} ${esc(l.hm)}${l.clock ? ' · ' + esc(l.clock) : ''}`, l.pk) : l.when ? 'Starts ' + esc(l.when) : l.st === 'own' ? 'Not matched to a game' : 'Not started'}${H.q != null ? ` · <b>${pctTxt(H.q)}%</b> to hit` : ''}</span></div>`;
  if (!I) return `<section class="sw-hw${H.live ? ' hot' : ''}">${head}<div class="sw-hwno">Add the stake and odds when you track a ticket and the hedge math shows here.</div><div class="sw-hwf">TheDesk shows the math only. It places nothing.</div></section>`;
  const ev = rideEV(H.q, I.P, I.S), op = `${esc(H.oppLabel)} at ${sgn(I.opp)}`, u = v.unit;
  const opts = [I.lock > 0 ? `<div class="sw-opt lock"><small>LOCK PROFIT</small><b>+${money(I.lock, u)}</b><span>either way</span><em>Bet ${money(I.Heq, u)} on ${op}</em></div>` : '',
    I.ifWin > 0 ? `<div class="sw-opt prot"><small>PROTECT THE STAKE</small><b>+${money(I.ifWin, u)}</b><span>if it hits, $0 if not</span><em>Bet ${money(I.Hbe, u)} on ${op}</em></div>` : '',
    `<div class="sw-opt ride"><small>RIDE IT</small><b>+${money(I.P - I.S, u)}</b><span>or −${money(I.S, u)} if it misses</span><em>${ev != null ? `Worth ${ev >= 0 ? '+' : '−'}${money(Math.abs(ev), u)} on average at ${pctTxt(H.q)}%` : 'No hedge bet'}</em></div>`].join('');
  const foot = `<div class="sw-hwf">${H.oppReal ? 'Other side priced from today’s Slate.' : 'Other side assumed at −110. Use the real number from your book.'} Ticket pays ${money(I.P, u)}${v.real === false ? ' (est.)' : ''}. TheDesk shows the math only. It places nothing.</div>`;
  const note = I.ifWin > 0 ? '' : '<div class="sw-hwnote">Covering the stake would cost more than this ticket wins, so riding it is the only play.</div>';
  if (!H.live && !SW.exp[v.id]) return `<section class="sw-hw mini" data-act="swexp" data-id="${id}">${head}<div class="sw-mini">${I.lock > 0 ? `<span>Lock <b class="g">+${money(I.lock, u)}</b></span>` : ''}${I.ifWin > 0 ? `<span>Protect <b>+${money(I.ifWin, u)}</b></span>` : ''}<span>Ride <b>+${money(I.P - I.S, u)}</b></span><span class="sw-more" aria-hidden="true">Bets ▾</span></div>${note}
    <div class="sw-hwf">Opens up when the leg tips. TheDesk shows the math only. It places nothing.</div></section>`;
  return `<section class="sw-hw${H.live ? ' hot' : ''}"${H.live ? '' : ` data-act="swexp" data-id="${id}"`}>${head}<div class="sw-opts n${(I.lock > 0) + (I.ifWin > 0) + 1}">${opts}</div>${note}${foot}</section>`; }
export function expand(id) { SW.exp[id] = !SW.exp[id]; }
const ago = (ts, now) => { if (!ts) return 'not yet'; const s = Math.max(0, Math.round((now - ts) / 1000)); return s < 60 ? s + 's ago' : Math.round(s / 60) + ' min ago'; };
/* D: { gate, open: [T], settled: [T], stale, at, now, tz, join, beta, owner } — T as built by app.js */
export function html(D) { const now = D.now || Date.now();
  const top = live => `<div class="sw-top"><div class="sw-tl"><h1 class="sw-title">Sweat <span>Board</span></h1>${live}</div><button type="button" class="sw-x" data-go="tix" aria-label="Back to My tickets">✕</button></div>`;
  if (D.gate === 'signin') return `<div class="sw">${top('')}<div class="sw-empty"><b>Sign in to sweat your tickets</b>Track a ticket on My tickets and it shows up here live: the score, every leg’s chance and the hedge math when one leg is left.<div class="sw-row"><button type="button" class="btn foil" data-go="me">Sign in or create an account</button></div></div></div>`;
  if (D.gate === 'wait') return `<div class="sw">${top('')}<div class="shimmer"></div></div>`;
  if (D.gate === 'members') return `<div class="sw">${top('')}<div class="sw-empty lockd"><b>The Sweat Board is for members</b>Every ticket you track, live on one screen: the score and clock on each leg, its chance to hit as the game moves, the cash chance on the whole ticket, and the hedge math the moment one leg is left.<div class="sw-row">${D.join ? `<a class="btn foil" href="${esc(D.join)}" target="_blank" rel="noopener">Join VIP</a>` : ''}<button type="button" class="btn line" data-go="join">What you get</button><button type="button" class="btn line" data-go="tix">My tickets</button></div></div></div>`;
  const V = order((D.open || []).map(view)), S2 = (D.settled || []).map(view), T = totals(V), hw = PLAIN ? [] : V.filter(v => v.hedge && v.hedge.window);
  const clock = new Date(now).toLocaleTimeString('en-US', { timeZone: D.tz, hour: 'numeric', minute: '2-digit' });
  const live = T.live ? `<div class="sw-live"><i></i>${T.live} LEG${T.live > 1 ? 'S' : ''} IN PLAY · ${esc(clock)}</div>` : `<div class="sw-live calm"><i></i>${V.length ? 'NOTHING LIVE RIGHT NOW' : 'QUIET'} · ${esc(clock)}</div>`;
  const M = T.usd.n ? { ...T.usd, u: '$' } : T.dd.n ? { ...T.dd, u: 'D$' } : null;
  const strip = `<div class="sw-strip"><div class="sw-stat"><small>Open</small><b>${T.open}</b></div><div class="sw-stat"><small>Riding${M && M.u === 'D$' ? ' (D$)' : ''}</small><b>${M ? money(M.riding, M.u) : '—'}</b></div><div class="sw-stat"><small>Could collect</small><b class="gold">${M ? money(M.collect, M.u) : '—'}</b></div></div>`;
  const notes = [];
  if (D.stale) notes.push(`${D.stale} older ticket${D.stale > 1 ? 's are' : ' is'} still waiting on a grade. <button type="button" class="link" data-go="tix">My tickets</button>`);
  if (T.usd.n && T.dd.n) notes.push(`Also riding ${money(T.dd.riding, 'D$')} in Desk Dollars, to collect ${money(T.dd.collect, 'D$')}.`);
  return `<div class="sw">${top(live)}${strip}${hw.map(hedgeHtml).join('')}
    <h2 class="sw-h">Open tickets · ${V.length}</h2>
    ${V.length ? V.map(v => cardHtml(v, false)).join('') : `<div class="sw-empty"><b>Nothing to sweat</b>Track a ticket and it shows up here live: tap ＋ on any pick, build a slip on Props, bet D$ on the Slate, or type your own legs on My tickets.<div class="sw-row"><button type="button" class="btn line" data-go="tix">＋ Track a ticket</button></div></div>`}
    ${notes.map(n => `<p class="sw-note">${n}</p>`).join('')}
    ${S2.length ? `<h2 class="sw-h">Settled · last day</h2>${S2.map(v => cardHtml(v, true)).join('')}` : ''}
    <p class="sw-foot">Scores refresh every 30 seconds while this is open · last pull ${ago(D.at, now)}<br>Legs you type are matched to tonight’s games by team name. For tracking only. TheDesk places no bets. 21+</p></div>`; }
/* draw into the view, sweeping each dial from where it stood; one buzz the first time a ticket's last leg goes live */
export function paint(el, D) { if (!el) return; css(); const h = html(D); if (el.dataset.sig === h) return false; el.dataset.sig = h; el.innerHTML = h;
  const arcs = [...el.querySelectorAll('.swd-arc[data-to]')], go = () => arcs.forEach(a => { a.style.strokeDashoffset = a.getAttribute('data-to'); SW.prev[a.getAttribute('data-id')] = a.getAttribute('data-to'); });
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(go)); else go();
  try { (D.open || []).map(view).forEach(v => { if (v.hedge && v.hedge.window && v.hedge.live && !SW.buzzed[v.id]) { SW.buzzed[v.id] = 1; if (D.buzz !== false && navigator.vibrate) navigator.vibrate([90, 60, 90]); } }); } catch (e) { /* no vibration: fine */ }
  return true; }
export function css() { if (typeof document === 'undefined' || document.getElementById('sweatCss')) return; const s = document.createElement('style'); s.id = 'sweatCss'; s.textContent = `
#v-sweat{position:relative}
#v-sweat .sw{max-width:640px;margin:0 auto;padding:4px 0 24px}
#v-sweat .sw-top{display:flex;align-items:flex-start;gap:10px;margin:6px 0 12px}
#v-sweat .sw-tl{flex:1;min-width:0}
#v-sweat .sw-title{margin:0;font:900 40px/.9 var(--display);letter-spacing:.01em;text-transform:uppercase;color:var(--cream)}
#v-sweat .sw-title span{background:linear-gradient(180deg,var(--foil-hi),var(--foil) 55%,var(--brass));-webkit-background-clip:text;background-clip:text;color:transparent}
#v-sweat .sw-live{display:inline-flex;align-items:center;gap:7px;margin-top:8px;font:700 11px/1 var(--text);letter-spacing:.12em;color:#ff7a7f}
#v-sweat .sw-live i,#v-sweat .sw-bd.live i,#v-sweat .sw-tag i{width:8px;height:8px;border-radius:50%;background:var(--live);display:inline-block;animation:swPing 1.4s ease-out infinite}
#v-sweat .sw-live.calm{color:var(--cream-3)}#v-sweat .sw-live.calm i{background:rgba(243,238,223,.3);animation:none}
@keyframes swPing{0%{box-shadow:0 0 0 0 rgba(229,72,77,.65)}80%,100%{box-shadow:0 0 0 9px rgba(229,72,77,0)}}
#v-sweat .sw-x{flex:none;width:44px;height:44px;border-radius:12px;border:1px solid rgba(243,238,223,.22);background:rgba(6,25,15,.5);color:var(--cream);font-size:17px;cursor:pointer}
#v-sweat .sw-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
#v-sweat .sw-stat{border:1px solid rgba(242,208,103,.22);border-radius:14px;padding:10px 11px;background:linear-gradient(180deg,rgba(6,25,15,.72),rgba(6,25,15,.5))}
#v-sweat .sw-stat small{display:block;font:700 10px/1.2 var(--text);letter-spacing:.12em;text-transform:uppercase;color:var(--cream-3)}
#v-sweat .sw-stat b{display:block;margin-top:4px;font:800 25px/1.05 var(--display);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v-sweat .sw-stat b.gold{color:var(--foil-hi)}
#v-sweat .sw-h{display:flex;align-items:center;gap:10px;margin:20px 0 10px;font:800 13px/1 var(--text);letter-spacing:.14em;text-transform:uppercase;color:var(--foil)}
#v-sweat .sw-h:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(242,208,103,.5),transparent)}
#v-sweat .sw-hw{position:relative;overflow:hidden;border-radius:18px;padding:14px;margin-bottom:12px;border:1.5px solid var(--foil);background:linear-gradient(160deg,rgba(242,208,103,.18),rgba(242,208,103,.03) 55%),#0b2219;box-shadow:0 10px 30px rgba(0,0,0,.35)}
#v-sweat .sw-hw:before{content:"";position:absolute;inset:-40% -60%;background:linear-gradient(110deg,transparent 42%,rgba(255,242,189,.14) 50%,transparent 58%);animation:swSweep 5s ease-in-out infinite;pointer-events:none}
@keyframes swSweep{0%{transform:translateX(-30%)}60%,100%{transform:translateX(40%)}}
#v-sweat .sw-hw.hot{border-color:var(--live);box-shadow:0 0 0 1px rgba(229,72,77,.35),0 0 28px rgba(229,72,77,.3),0 10px 30px rgba(0,0,0,.35);background:linear-gradient(160deg,rgba(229,72,77,.16),rgba(242,208,103,.06) 50%),#1a1512}
#v-sweat .sw-hw.mini{cursor:pointer}
#v-sweat .sw-hwt{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between}
#v-sweat .sw-tag{display:inline-flex;align-items:center;gap:7px;font:800 11px/1 var(--text);letter-spacing:.12em;color:#1a1205;background:linear-gradient(180deg,#FFC93C,#F0A01E);padding:7px 9px;border-radius:8px}
#v-sweat .sw-hw.hot .sw-tag{background:var(--live);color:#fff}#v-sweat .sw-hw.hot .sw-tag i{background:#fff}
#v-sweat .sw-hwn{font:600 12px var(--text);color:var(--cream-2)}
#v-sweat .sw-hwl{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 10px}
#v-sweat .sw-hwl>b{font:900 27px/1 var(--display);text-transform:uppercase}
#v-sweat .sw-now{flex-basis:100%;font:13px/1.35 var(--text);color:var(--cream-2)}#v-sweat .sw-now b{color:var(--foil-hi)}
#v-sweat .sw-opts{position:relative;display:grid;gap:8px;grid-template-columns:1fr}
#v-sweat .sw-opts.n2,#v-sweat .sw-opts.n3{grid-template-columns:repeat(2,minmax(0,1fr))}
#v-sweat .sw-opts.n3 .sw-opt.ride{grid-column:1/-1}
#v-sweat .sw-opt{display:grid;gap:2px;min-width:0;border-radius:13px;padding:10px 11px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.09)}
#v-sweat .sw-opt small{font:800 10px/1.2 var(--text);letter-spacing:.12em;color:var(--cream-3)}
#v-sweat .sw-opt b{font:900 27px/1.05 var(--display);font-variant-numeric:tabular-nums}
#v-sweat .sw-opt span{font-size:12.5px;color:var(--cream-3)}
#v-sweat .sw-opt em{font-style:normal;font-size:12.5px;line-height:1.35;color:var(--cream);margin-top:4px}
#v-sweat .sw-opt.lock{border-color:rgba(22,115,74,.7);background:rgba(22,115,74,.16)}#v-sweat .sw-opt.lock b{color:#7CF0B4}
#v-sweat .sw-opt.prot b{color:var(--foil-hi)}
#v-sweat .sw-mini{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:9px 11px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.09);font:700 12px var(--text);color:var(--cream-3)}
#v-sweat .sw-mini b{font:900 18px var(--display);color:var(--foil-hi);margin-left:4px}#v-sweat .sw-mini b.g{color:#7CF0B4}
#v-sweat .sw-more{margin-left:auto;border:1px solid rgba(242,208,103,.5);color:var(--foil);border-radius:8px;padding:4px 9px;font:800 11px var(--text);letter-spacing:.06em}
#v-sweat .sw-hwno{position:relative;font-size:14px;line-height:1.45}
#v-sweat .sw-hwnote{position:relative;margin-top:8px;font-size:13px;line-height:1.4;color:var(--cream-2)}
#v-sweat .sw-hwf{position:relative;margin-top:10px;font-size:11.5px;line-height:1.45;color:var(--cream-3)}
#v-sweat .sw-card{position:relative;overflow:hidden;border:1px solid rgba(243,238,223,.12);border-radius:18px;padding:14px;margin-bottom:12px;background:linear-gradient(180deg,rgba(6,25,15,.86),rgba(6,25,15,.7));box-shadow:0 8px 22px rgba(0,0,0,.28)}
#v-sweat .sw-card.live{border-color:rgba(229,72,77,.5);box-shadow:0 0 22px rgba(229,72,77,.14),0 8px 22px rgba(0,0,0,.28)}
#v-sweat .sw-card.hw{border-color:rgba(242,208,103,.6)}
#v-sweat .sw-head{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}
#v-sweat .sw-hl{min-width:0}
#v-sweat .sw-nm{font:900 22px/1.05 var(--display);text-transform:uppercase;letter-spacing:.01em;overflow-wrap:anywhere}
#v-sweat .sw-meta{margin-top:4px;font-size:12px;color:var(--cream-3)}
#v-sweat .sw-mon{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;margin-top:9px;font-size:13.5px;color:var(--cream-3)}
#v-sweat .sw-mon b{color:var(--cream);font-variant-numeric:tabular-nums}#v-sweat .sw-mon b.gold{color:var(--foil-hi);font-size:17px}#v-sweat .sw-mon .arw{color:rgba(243,238,223,.35)}
#v-sweat .sw-mon.none{font-size:12px;line-height:1.4}
#v-sweat .sw-tal{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#v-sweat .sw-tal span{font:800 10.5px/1 var(--text);letter-spacing:.05em;padding:5px 8px;border-radius:999px;background:rgba(243,238,223,.08);color:var(--cream-2)}
#v-sweat .sw-tal .w{background:rgba(22,115,74,.25);color:#7CF0B4}#v-sweat .sw-tal .l{background:rgba(194,58,43,.25);color:#ff9a8c}
#v-sweat .swd{position:relative;width:96px;height:96px;flex:none}#v-sweat .swd.big{width:116px;height:116px}
#v-sweat .swd svg{width:100%;height:100%;transform:rotate(-90deg)}
#v-sweat .swd-tr{fill:none;stroke:rgba(243,238,223,.1);stroke-width:9}
#v-sweat .swd-arc{fill:none;stroke-width:9;stroke-linecap:round;transition:stroke-dashoffset 1s cubic-bezier(.2,.9,.2,1);stroke:#5a6660}
#v-sweat .swd.hot .swd-arc{stroke:#4fd896;filter:drop-shadow(0 0 5px rgba(124,240,180,.45))}#v-sweat .swd.warm .swd-arc{stroke:var(--foil);filter:drop-shadow(0 0 5px rgba(242,208,103,.4))}
#v-sweat .swd.cold .swd-arc{stroke:#ef7a5a}#v-sweat .swd.cash .swd-arc{stroke:#4fd896}#v-sweat .swd.bust .swd-arc{stroke:#444}
#v-sweat .swd-v{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
#v-sweat .swd-v b{font:900 32px/.9 var(--display);font-variant-numeric:tabular-nums}#v-sweat .swd.big .swd-v b{font-size:38px}
#v-sweat .swd-v b i{font-style:normal;font-size:.5em;margin-left:1px;color:var(--cream-3)}
#v-sweat .swd-v small{margin-top:3px;font:800 7.5px var(--text);letter-spacing:.14em;color:var(--cream-3)}
#v-sweat .swd-v em{margin-top:3px;font:800 10px var(--text);font-style:normal}
#v-sweat .up{color:#7CF0B4}#v-sweat .dn{color:#ff9a8c}
#v-sweat .swd.cash .swd-v b{color:#7CF0B4}#v-sweat .swd.bust .swd-v b{color:rgba(243,238,223,.4)}
#v-sweat .sw-lanes{display:grid;gap:7px;margin-top:12px}
#v-sweat .sw-lane{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:start;padding:10px 11px;border-radius:12px;background:rgba(243,238,223,.04);border:1px solid rgba(243,238,223,.06);border-left:3px solid rgba(243,238,223,.2)}
#v-sweat .sw-lane.live{border-left-color:var(--live);background:rgba(229,72,77,.08)}#v-sweat .sw-lane.won{border-left-color:#2FA36B}
#v-sweat .sw-lane.lost{border-left-color:var(--loss);opacity:.75}#v-sweat .sw-lane.push{border-left-color:var(--push)}#v-sweat .sw-lane.pre{opacity:.9}#v-sweat .sw-lane.own{border-left-style:dashed}
#v-sweat .sw-sp{display:inline-block;min-width:40px;padding:5px 0;border-radius:6px;text-align:center;font:800 10px var(--text);letter-spacing:.05em;color:#0b0f14;background:#c9c2ad}
#v-sweat .sw-hwl .sw-sp{min-width:0;padding:5px 7px}
#v-sweat .sp-nba{background:#ff9d5c}#v-sweat .sp-nhl{background:#9fd3ff}#v-sweat .sp-ncaab{background:#c7a6ff}#v-sweat .sp-nfl{background:#8fe39b}#v-sweat .sp-ncaaf{background:#ffd27a}#v-sweat .sp-mlb{background:#ff8fa3}
#v-sweat .sw-lm{min-width:0}
#v-sweat .sw-pk{font-weight:800;font-size:15px;line-height:1.25;overflow-wrap:anywhere}#v-sweat .sw-pr{font-weight:700;font-size:12.5px;color:var(--foil)}
#v-sweat .sw-gm{margin-top:3px;font-size:12px;color:var(--cream-3)}
#v-sweat .sw-lane.live .sw-gm{color:var(--cream)}#v-sweat .sw-sc b{color:#FFE066;font-size:1.12em}#v-sweat .sw-clk{color:#7FDBFF;font-weight:800}#v-sweat .sw-fin{color:var(--cream-2);font-weight:800}#v-sweat .sw-late{color:#ffb38a}
#v-sweat .sw-bar{height:6px;margin-top:7px;border-radius:3px;background:rgba(243,238,223,.1);overflow:hidden}
#v-sweat .sw-bar i{display:block;height:100%;border-radius:3px;transition:width .8s ease}
#v-sweat .sw-bar.mid{position:relative}#v-sweat .sw-bar.mid:after{content:'';position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:rgba(243,238,223,.7)}
#v-sweat .sw-bar i.ok{background:linear-gradient(90deg,#2FA36B,#7CF0B4)}#v-sweat .sw-bar i.run{background:linear-gradient(90deg,var(--brass),var(--foil))}#v-sweat .sw-bar i.cold{background:linear-gradient(90deg,#b8432f,#ff8a7a)}#v-sweat .sw-bar i.cool{background:#7FDBFF}
#v-sweat .sw-bt{margin-top:4px;font-size:11.5px;color:var(--cream-3)}#v-sweat .sw-bt b{color:var(--cream)}#v-sweat .sw-bt.dim{color:rgba(243,238,223,.45)}
#v-sweat .sw-bd{display:inline-flex;align-items:center;gap:5px;padding:5px 7px;border-radius:7px;white-space:nowrap;font:800 10.5px var(--text);letter-spacing:.05em;background:rgba(243,238,223,.08);color:var(--foil)}
#v-sweat .sw-bd.won{background:rgba(22,115,74,.28);color:#7CF0B4}#v-sweat .sw-bd.lost{background:rgba(194,58,43,.28);color:#ff9a8c}#v-sweat .sw-bd.push{color:var(--cream-2)}
#v-sweat .sw-bd.live{background:rgba(229,72,77,.2);color:#ff7a7f}#v-sweat .sw-bd.own{color:var(--cream-3)}
#v-sweat .sw-card.done{padding:12px 14px}#v-sweat .sw-card.done .swd{width:78px;height:78px}#v-sweat .sw-card.done .swd-v b{font-size:24px}#v-sweat .sw-card.done.bust{filter:saturate(.35)}
#v-sweat .sw-stamp{position:absolute;right:100px;top:14px;transform:rotate(-9deg);padding:2px 9px;border:3px solid;border-radius:7px;font:900 24px var(--display);letter-spacing:.08em;opacity:.9;pointer-events:none}
#v-sweat .sw-stamp.cash{color:#2FA36B}#v-sweat .sw-stamp.bust{color:var(--loss)}
#v-sweat .sw-empty{padding:22px 16px;border:1px dashed rgba(243,238,223,.25);border-radius:16px;background:rgba(6,25,15,.45);color:var(--cream-2);font-size:14.5px;line-height:1.5;text-align:center}
#v-sweat .sw-empty b{display:block;margin-bottom:6px;font:900 26px/1 var(--display);text-transform:uppercase;color:var(--cream)}
#v-sweat .sw-empty.lockd{border-style:solid;border-color:rgba(242,208,103,.45)}
#v-sweat .sw-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px}
#v-sweat .sw-note{margin:8px 0;font-size:12.5px;line-height:1.5;color:var(--cream-3)}
#v-sweat .sw-foot{margin-top:18px;font-size:11.5px;line-height:1.6;color:rgba(243,238,223,.45);text-align:center}
.sweatgo{display:flex;align-items:center;gap:12px;width:100%;margin:4px 0 14px;padding:13px 14px;border-radius:16px;border:1.5px solid rgba(242,208,103,.55);background:linear-gradient(160deg,rgba(242,208,103,.16),rgba(6,25,15,.7));color:var(--cream);text-align:left;cursor:pointer}
.sweatgo.live{border-color:var(--live);box-shadow:0 0 18px rgba(229,72,77,.25)}
.sweatgo .sg-i{font-size:24px}.sweatgo .sg-t{flex:1;min-width:0}.sweatgo .sg-t b{display:block;font:900 22px/1 var(--display);text-transform:uppercase}.sweatgo .sg-t small{display:block;margin-top:3px;font-size:12.5px;color:var(--cream-2)}
.sweatgo .sg-a{font-weight:800;color:var(--foil)}.sweatgo .sg-dot{display:inline-block;width:8px;height:8px;margin-right:5px;border-radius:50%;background:var(--live);box-shadow:0 0 6px var(--live)}
@media (max-width:380px){#v-sweat .sw-stat b{font-size:20px}#v-sweat .swd.big{width:102px;height:102px}#v-sweat .swd.big .swd-v b{font-size:32px}#v-sweat .sw-opts.n2,#v-sweat .sw-opts.n3{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){#v-sweat .sw-hw:before,#v-sweat .sw-live i,#v-sweat .sw-bd.live i,#v-sweat .sw-tag i{animation:none}#v-sweat .swd-arc,#v-sweat .sw-bar i{transition:none}}`; document.head.appendChild(s); }

/* ── app glue: app.js hands over its live data (A) and this file builds the board from it ── */
const PSTAT = /\d\+\s|\b(over|under|o|u)\s+\d/i;
/* the ticket's decimal odds: what was typed for the ticket, else every leg's price multiplied; real says which */
function decOfT(t) { if (t.odds && Math.abs(t.odds) >= 100) return { d: decOf(t.odds), real: true };
  const P = (t.legs || []).map(l => l.price); return P.length && P.every(x => x != null && Math.abs(x) >= 100) ? { d: P.reduce((a, x) => a * decOf(x), 1), real: false } : { d: null, real: false }; }
/* one leg as the lanes draw it. x: the leg as the app grades it ({sp, game, pick, start, day, price}); res: a grade already known */
/* v135 · a game line's own live bar (gl.js): a total against its line, a spread or moneyline either side of the cover point */
function legOf(A, x, res, show) { const o = legOf0(A, x, res, show); if (o.prog || !x.sp || !x.game || typeof A.liveOf !== 'function') return o;
  let G = null; try { G = gl({ ...x, st: res || (o.st === 'won' ? 'hit' : o.st === 'lost' ? 'miss' : o.st === 'push' ? 'push' : null) }, A.liveOf, A.ab); } catch (e) { } return G ? { ...o, gl: G } : o; }
function legOf0(A, x, res, show) { const [aw, hm] = String(x.game || '').split('@'), p0 = impP(x.price), o = { sp: x.sp, pk: x.pick, aw: aw || '', hm: hm || '', pick: show || x.pick, price: x.price != null ? +x.price : null, p0 };
  if (res) return { ...o, st: res === 'hit' ? 'won' : res === 'miss' ? 'lost' : 'push', ...scoreOf(A, x) };
  if (!x.sp || !x.game) return { ...o, st: 'own', aw: '', hm: '' };
  const lv = A.liveOf(x), prop = PSTAT.test(String(x.pick)) && /[A-Za-z]{2,}\s+[A-Za-z]/.test(String(x.pick)) && !/^(over|under)\s/i.test(String(x.pick).trim()), P = prop ? A.propNow(x) : null;
  const prog = P ? { v: P.v, t: P.show, d: P.under ? 'under' : 'atleast' } : null;
  if (P && P.st !== 'live') return { ...o, st: P.st === 'hit' ? 'won' : 'lost', prog, ...scoreOf(A, x) };
  if (lv && lv.state === 'in') { const q = A.liveQ({ ...x, p: p0 }); return { ...o, st: 'live', q: q == null ? null : q, prog, ...scoreOf(A, x) }; }
  if (lv && lv.state === 'post') return { ...o, st: 'own', ...scoreOf(A, x), final: true };
  const s = Date.parse(x.start || ''); return { ...o, st: 'pre', start: x.start || '', when: fin(s) ? A.whenLabel(s) : '', late: fin(s) && s < Date.now() - 15 * 60e3 }; }
function scoreOf(A, x) { const lv = x.sp && x.game ? A.liveOf(x) : null; if (!lv || !fin(+lv.a) || !fin(+lv.h) || lv.state === 'pre') return {};
  return { gid: lv.id, a: +lv.a, h: +lv.h, clock: lv.state === 'in' ? lv.detail || '' : '', final: lv.state === 'post' }; }
/* the other side of a one-leg-left hedge, priced from today's Slate when the line there is the one on the ticket */
function oppOf(A, l, x) { const S = A.S, g = S.slate && (S.slate.days || []).flatMap(d => d.games || []).find(z => z.sp === x.sp && `${A.ab(z.sp, z.a.ab)}@${A.ab(z.sp, z.h.ab)}` === `${A.ab(x.sp, l.aw)}@${A.ab(x.sp, l.hm)}`);
  const n = g && g.ln, pk = String(x.pick || '').trim(); let m; if (!n || n.own) return {};   /* a D$ payout is never a price for a real ticket */
  if ((m = pk.match(/^(\S+)\s+ML$/i))) { const home = A.ab(x.sp, m[1]) === A.ab(x.sp, g.h.ab), o = home ? n.mlA : n.mlH; return fin(o) ? { opp: o, oppReal: true, oppLabel: (home ? g.a.ab : g.h.ab) + ' ML' } : { oppLabel: (home ? g.a.ab : g.h.ab) + ' ML' }; }
  if ((m = pk.match(/^(\S+)\s+([+-]\d+(?:\.\d+)?)$/))) { const home = A.ab(x.sp, m[1]) === A.ab(x.sp, g.h.ab), L = +m[2], other = (home ? g.a.ab : g.h.ab) + ' ' + (L > 0 ? '−' : '+') + Math.abs(L);
    const homeLine = fin(n.line) && n.fav ? (A.ab(x.sp, n.fav) === A.ab(x.sp, g.h.ab) ? -Math.abs(n.line) : Math.abs(n.line)) : null, mine = home ? homeLine : homeLine == null ? null : -homeLine, o = home ? n.spA : n.spH;
    return mine === L && fin(o) ? { opp: o, oppReal: true, oppLabel: other } : { oppLabel: other }; }
  if ((m = pk.match(/^(Over|Under)\s+([\d.]+)$/i))) { const ov = /over/i.test(m[1]), o = ov ? n.un : n.ov, lab = (ov ? 'Under ' : 'Over ') + m[2]; return +m[2] === +n.tot && fin(o) ? { opp: o, oppReal: true, oppLabel: lab } : { oppLabel: lab }; }
  return {}; }
/* every open ticket the member tracks, as plain data: what they track, their D$ bets, and on the owner's account the founder's LongShots */
export function build(A) { const me = A.AC.me || {}, now = Date.now(), open = [], settled = []; let stale = 0;
  for (const it of A.tixItems()) { const t = it.t; let T = null;
    if (it.k === 'mine') { const L = (t.legs || []).map(l => { const gp = gradePick(l), x = { sp: l.sp, game: l.game, pick: gp || l.pick, start: l.start || '', day: A.tkLegDay(l, t), price: l.price };
        const lg = legOf(A, l.src === 'own' && !gp ? { ...x, sp: '', game: '' } : x, l.res || A.legAuto(l, t), l.pick); return { ...lg, ...(lg.st !== 'won' && lg.st !== 'lost' && x.sp ? oppOf(A, lg, x) : {}) }; });
      const D = decOfT(t), stake = +t.stake || 0; T = { id: 'm' + t.id, kind: 'mine', name: t.title || `${L.length}-leg ticket`, unit: '$', stake, payout: stake && D.d ? stake * D.d : 0, real: D.real, odds: t.odds || (D.d ? Math.round(D.d >= 2 ? (D.d - 1) * 100 : -100 / (D.d - 1)) : null), p0: impP(t.odds), legs: L }; }
    else if (it.k === 'dd') { const L = (t.legs || []).map(l0 => { const l = A.ddLeg(l0); return { ...legOf(A, l, l0.res || null), dd: 1, ...(l0.x ? { x: l0.x } : {}) }; });
      T = { id: 'd' + (t.id || t.ts), kind: 'dd', name: t.mode === 'sgp' ? 'D$ SGP' : L.length > 1 ? `D$ ${L.length}-leg parlay` : 'D$ straight bet', unit: 'D$', dec: +t.dec || 0, stake: +t.stake || 0, payout: (+t.stake || 0) * (+t.dec || 0), real: true, odds: t.dec ? Math.round(t.dec >= 2 ? (t.dec - 1) * 100 : -100 / (t.dec - 1)) : null, p0: t.dec ? 1 / t.dec : null, legs: L }; }
    else if (it.k === 'ls') { const E = A.effTicket(t), L = E.legs.map(l => { const res = l.st === 'hit' ? 'hit' : l.st === 'miss' ? 'miss' : l.st === 'push' ? 'push' : null, x = { sp: l.sp, game: l.game, pick: l.pick, start: l.start || '', day: l.day || t.date, price: l.price };
        const lg = legOf(A, x, res); if (l.prog && !lg.prog) lg.prog = l.prog; if (lg.p0 == null && l.p > 0 && l.p < 1) lg.p0 = l.p; return { ...lg, ...(res ? {} : oppOf(A, lg, x)) }; });
      T = { id: 'l' + t.id, kind: 'ls', name: t.name || 'LongShot', unit: '$', stake: +t.stake || 0, payout: +t.stake && t.dec ? +t.stake * t.dec : 0, real: true, odds: t.dec ? Math.round((t.dec - 1) * 100) : null, p0: t.dec ? 1 / t.dec : null, legs: L, hedge: +t.stake ? undefined : false }; }
    if (!T || !T.legs.length) continue;
    if (it.on) { if (it.k === 'mine' && it.ts < now - 3 * 864e5 && !T.legs.some(l => l.st === 'live' || (l.st === 'pre' && !l.late))) { stale++; continue; } open.push(T); }
    else if (it.ts > now - 864e5 || (it.k === 'dd' && (+t.done || 0) > now - 864e5)) settled.push(T); }
  return { open, settled: settled.slice(0, 6), stale, owner: !!me.owner }; }
/* legs they typed, matched to a game on the Slate: saved on the leg (sp, game, start, ref m:<the pick the app grades>) */
export function matchTicket(t, slate) { const games = ((slate && slate.days) || []).flatMap(d => d.games || []), after = (+t.ts || Date.now()) - 4 * 36e5; let n = 0;
  (t.legs || []).forEach(l => { if (l.src !== 'own' || l.sp || l.res) return; const r = matchLeg(l.pick, games, { after }); if (!r) return;
    Object.assign(l, { sp: r.sp, game: r.game.slice(0, 24), start: r.start, ref: ('m:' + r.pick).slice(0, 120) }); n++; });
  return n; }
/* ── the live view: mounted while #sweat is the tab ── */
const LV = { el: null, A: null, pull: 0, tick: 0, at: 0, lock: null, busy: false, matched: false };
function gate(A) { if (!A.acctPass()) return 'signin'; const me = A.AC.me; if (!me) return 'wait'; return (A.S.feed || {}).beta === false && !entitled(me) ? 'members' : ''; }
function data(A) { const g = gate(A), B = g ? { open: [], settled: [] } : build(A);
  return { ...B, gate: g, at: LV.at, now: Date.now(), tz: A.CFG.deskTz, join: A.joinUrl(A.S.feed) }; }
function draw() { if (!LV.el || LV.A.S.tab !== 'sweat') return; LV.A.whenFree(() => paint(LV.el, data(LV.A))); }
/* scores for every day a leg plays on, then the box scores for the props */
async function pull() { const A = LV.A; if (!A || LV.busy || gate(A)) return; LV.busy = true;
  try { const legs = []; for (const it of A.tixItems()) { if (!it.on) continue; const t = it.t;
      if (it.k === 'mine') (t.legs || []).forEach(l => { const gp = gradePick(l); if (l.sp && l.game && !l.res) legs.push({ sp: l.sp, game: l.game, pick: gp || l.pick, start: l.start || '', day: A.tkLegDay(l, t) }); });
      else if (it.k === 'dd') (t.legs || []).forEach(l0 => { if (l0.res) return; const l = A.ddLeg(l0); if (l.sp && l.game) legs.push({ ...l, day: l.start ? A.deskDay(Date.parse(l.start)) : A.deskDay() }); });
      else (t.legs || []).forEach(l => { if (l.sp && l.game && l.st !== 'hit' && l.st !== 'miss' && l.st !== 'push') legs.push({ sp: l.sp, game: l.game, pick: l.pick, start: l.start || '', day: l.day || t.date }); }); }
    const by = new Map(); legs.forEach(x => { const d = String(x.start && fin(Date.parse(x.start)) ? A.deskDay(Date.parse(x.start)) : x.day || A.deskDay()).slice(0, 10).replace(/-/g, ''); if (d > A.deskDay().replace(/-/g, '')) return; const s = by.get(d) || new Set(); s.add(x.sp); by.set(d, s); });
    await Promise.all([...by].map(([d, s]) => A.scores([...s], d))); LV.at = Date.now(); draw();
    await A.boxes(legs); draw(); } catch (e) { /* scores are a nicety: the next pull tries again */ } finally { LV.busy = false; } }
async function wake() { try { if (!LV.lock && navigator.wakeLock && document.visibilityState === 'visible') { LV.lock = await navigator.wakeLock.request('screen'); LV.lock.addEventListener('release', () => { LV.lock = null; }); } } catch (e) { /* no wake lock: the screen sleeps as usual */ } }
const onVis = () => { if (!LV.el) return; if (document.visibilityState === 'visible') { wake(); pull(); } };
const onClick = e => { const a = e.target.closest('[data-act="swexp"]'); if (!a || !LV.el || !LV.el.contains(a)) return; expand(a.dataset.id); LV.el.dataset.sig = ''; paint(LV.el, data(LV.A)); };
/* typed legs on open tickets that never found their game (tracked before this board): matched once a visit, saved to the account */
async function matchOld(A) { if (LV.matched || gate(A)) return; LV.matched = true; try { if (!A.S.slate) await A.loadSlate(); if (!A.S.slate) return;
  for (const t of (A.AC.me.tickets || [])) { if (!(t.legs || []).some(l => l.src === 'own' && !l.sp && !l.res)) continue; const c = JSON.parse(JSON.stringify(t)); if (matchTicket(c, A.S.slate)) await A.tkSave(c); } } catch (e) { /* left for them to mark */ } }
export function mount(el, A) { const first = LV.el !== el || !LV.pull; LV.el = el; LV.A = A; css();
  if (first) { el.addEventListener('click', onClick); document.addEventListener('visibilitychange', onVis); clearInterval(LV.pull); clearInterval(LV.tick);
    LV.pull = setInterval(pull, 30e3); LV.tick = setInterval(draw, 5e3); wake(); pull(); matchOld(A).then(draw); }
  if (first) el.dataset.sig = ''; paint(el, data(A)); }
export function stop() { clearInterval(LV.pull); clearInterval(LV.tick); LV.pull = LV.tick = 0; LV.matched = false; document.removeEventListener('visibilitychange', onVis); if (LV.el) LV.el.removeEventListener('click', onClick);
  try { LV.lock && LV.lock.release(); } catch (e) { } LV.lock = null; }
