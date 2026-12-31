/* TheDesk · Finals (public app v149).
   Dec 25, 3:45 AM, Chris: "I want to be able to review the days games after they finish… on the public app they just disappear after they
   are over… find a smart and easy way to make that idea work". The Slate opened on "Not over yet" and dropped a day once it passed, so a
   finished game had nowhere to be. Now the Slate has two sides: Live & next (the sheet as it was) and Finals: any of the last 14 days,
   what cashed against the closing line, how the desk's picks and every character's calls did, and each game's Gamecast.
   Where it reads from (nothing here makes or changes a pick):
     · scores and closing lines: finals.json on the feeds branch (feeds/finals.mjs); tonight's from the same scoreboard the Slate uses
     · the Best 3 and the characters' official picks: the public page, its last results, or that day's own copy for an older day
     · every character's call: a member's board (today's from the card, a past day's from the server, /acct/day), graded here at the final
   A free account sees exactly what the public page already shows once a pick is graded. A past day's scores only ever land in the
   by-day list (S.liveD), never in the shared "latest" one, so an old final can't stand in for tonight's game. */
import { gcAttr, gcKey } from './gcgo-app.js?v=1';
import { entitled } from './member.js?v=5';
import { LINES_OFF, noCopies } from './clean.js?v=1';
import { PAUSED, JOIN_OFF, PLAIN } from './gates.js?v=1';
import * as CALLS from './calls.js?v=1';
import { sayPick } from './plain.js?v=1';

const DAYS = 14, MK = ['ml', 'spread', 'total'], MKN = { ml: 'Moneyline', spread: 'Spread', total: 'Total' };
const ICO = { nfl: '🏈', ncaaf: '🏈', nba: '🏀', ncaab: '🏀', nhl: '🏒', mlb: '⚾' };
let A = null, EL = null;
export const R = { d: '', picked: false, sp: 'all', ch: '', ours: false, open: '', more: {}, days: null, daysAt: 0, boards: {}, from: '', old: {}, rich: {}, at: {}, busy: {}, html: '', T: 0, tap: 0, memo: null };

const ymd = d => d.replace(/-/g, ''), shift = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const num = x => typeof x === 'number' && Number.isFinite(x), pl = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
const minus = s => String(s).replace(/(^|\s)-(?=[\d.])/g, '$1−'), rec = o => `${o.w}–${o.l}${o.p ? '–' + o.p : ''}`;
const ucl = u => (u > 0 ? 'pos' : u < 0 ? 'neg' : ''), by1 = n => (Math.round(n * 10) / 10).toString();

/* ── grading, from the score alone ── */
const how = (p, r, by) => (PLAIN && !isMl(p) ? '' : r === 'p' ? 'push' : !r || by == null ? '' : isMl(p) ? `${r === 'w' ? 'won' : 'lost'} by ${by1(by)}` : isTot(p) ? (r === 'w' ? `${/^o/i.test(p) ? 'over' : 'under'} by ${by1(by)}` : `missed by ${by1(by)}`) : `${r === 'w' ? 'covered' : 'missed'} by ${by1(by)}`);
const isTot = p => String(p || '').trim().match(/^(Over|Under)\s+([\d.]+)$/i), isMl = p => String(p || '').trim().match(/^(\S+)\s+ML$/i), isSp = p => String(p || '').trim().match(/^(\S+)\s+([+\-−]?\d+(?:\.\d+)?)$/);
/* { r: 'w' | 'l' | 'p', by: how far from the number } for a pick on a game that ended a–h */
export function gradeAt(g, pick, as, hs) { const ab = A ? A.ab : (s, x) => x, side = t => (ab(g.sp, t) === ab(g.sp, g.h) ? hs - as : ab(g.sp, t) === ab(g.sp, g.a) ? as - hs : null); let m, v = null;
  if (!num(as) || !num(hs)) return null;
  if ((m = isTot(pick))) { const t = as + hs - +m[2]; v = /over/i.test(m[1]) ? t : -t; }
  else if ((m = isMl(pick))) v = side(m[1]);
  else if ((m = isSp(pick))) { const s = side(m[1]); v = s == null ? null : s + +m[2].replace('−', '-'); }
  return v == null || !num(v) ? null : { r: v > 0 ? 'w' : v < 0 ? 'l' : 'p', by: Math.abs(v) }; }
const grade = (g, pick) => (g.st === 'post' ? gradeAt(g, pick, g.as, g.hs) : null);
const uOf = (r, price) => (r === 'w' ? (num(+price) && +price ? A.unitsWon(+price) : 0) : r === 'l' ? -1 : 0);

/* ── the day's games: the closing-lines file, with the scoreboard over it (tonight, or a day the file hasn't got) ── */
const keyG = (sp, a, h) => [A.ab(sp, a), A.ab(sp, h)].sort().join('~') + '|' + sp;
function gamesOf(d) { const M = new Map(), byK = new Map(), F = (R.days && R.days.days && R.days.days[d]) || [], put = g => { M.set(g.id, g); byK.set(keyG(g.sp, g.a, g.h), g); };
  for (const x of F) put({ id: String(x[0]), sp: x[1], a: x[2], h: x[3], as: x[4], hs: x[5], t: x[6], st: 'post', det: 'Final', ln: LINES_OFF ? null : { fav: x[7], line: x[8], tot: x[9], mlA: x[10], mlH: x[11] }, na: x[12] || '', nh: x[13] || '' });
  const tail = '#' + ymd(d);
  for (const [k, L] of Object.entries(A.S.liveD)) { if (!k.endsWith(tail) || !L || L.state === 'pre') continue; const [sp, m] = k.slice(0, -tail.length).split('|'), [a, h] = String(m || '').split('@'); if (!a || !h || !num(L.a) || !num(L.h)) continue;
    const id = String(L.id || k), o = M.get(id) || byK.get(keyG(sp, a, h));
    if (o) { o.det = L.detail || o.det; continue; }   /* the stored final stands; the scoreboard only says how it ended (OT) */
    if (L.state === 'post' && /postpon|cancel/i.test(L.detail || '')) continue;
    put({ id, sp, a, h, as: L.a, hs: L.h, t: L.t || 0, st: L.state === 'post' ? 'post' : 'in', det: L.detail || '', ln: null, na: (L.n || [])[0] || '', nh: (L.n || [])[1] || '' }); }
  return [...M.values()].sort((x, y) => (x.t || 0) - (y.t || 0) || A.ORDER.indexOf(x.sp) - A.ORDER.indexOf(y.sp) || (x.id < y.id ? -1 : 1)); }
const nmOf = (g, s) => { const t = s === 'a' ? g.a : g.h, n = s === 'a' ? g.na : g.nh, k = A.teamName(g.sp, t); return k !== t ? k : n || t; };
/* the line this game closed at: the file's, else the desk's own calls' */
function lineOf(g) { if (g.ln && (g.ln.line != null || g.ln.tot != null || g.ln.mlA != null)) return g.ln; return g.b ? A.lnFromBoard(g.b) : null; }
/* what cashed against it: [the side, by how much] */
function cashed(g) { const L = lineOf(g), out = []; if (!L || g.st !== 'post') return out; const mar = g.hs - g.as;
  if (L.line != null) { if (!L.line) { if (mar) out.push([`${mar > 0 ? g.h : g.a} pick’em`, `by ${by1(Math.abs(mar))}`, 'spread']); }
    else { const favH = A.ab(g.sp, L.fav) === A.ab(g.sp, g.h), dog = favH ? g.a : g.h, v = (favH ? mar : -mar) - L.line; out.push(v === 0 ? [`${L.fav} −${L.line}`, 'push', 'spread'] : [v > 0 ? `${L.fav} −${L.line}` : `${dog} +${L.line}`, `by ${by1(Math.abs(v))}`, 'spread', v < 0 ? 'dog' : 'fav']); } }
  if (L.tot != null) { const v = g.as + g.hs - L.tot; out.push(v === 0 ? [`Total ${L.tot}`, 'push', 'total'] : [`${v > 0 ? 'Over' : 'Under'} ${L.tot}`, `by ${by1(Math.abs(v))}`, 'total', v > 0 ? 'over' : 'under']); }
  return out; }

/* ── the desk on that day ── */
const heavy = (m, price) => m === 'ml' && num(+price) && +price <= -1000;
const cleanB = B0 => noCopies({ board: B0 }).board, cleanB1 = B => ({ ...B, games: (B.games || []).map(g => { const calls = {}; for (const [m, L] of Object.entries(g.calls || {})) { const k = (L || []).filter(c => num(c.price) && !heavy(m, c.price)); if (k.length) calls[m] = k; }
  return { ...g, picks: (g.picks || []).filter(p => num(p.price) && !heavy(p.m, p.price)), calls }; }) });
function boardFor(d) { if (PAUSED) return CALLS.boardOn(d, () => again(d)); const B = A.boardOf(); if (B && B.d <= d && (B.games || []).some(g => (g.day || B.d) === d)) return B; const K = R.boards[d]; return K && K.games ? K : null; }
const teams = s => String(s || '').replace(/#\d+\s+/g, '').split('@');
/* the Best 3 and the characters' official picks, as the public page has them */
function publicFor(d) { const F = A.S.feed || {}, T = F.today, best = [], off = [];
  if (T && T.d === d) for (const x of [...(T.picks || []), ...(T.props || [])]) { if (x && !x.hidden && (x.pick || x.player)) best.push(x); }
  else { const O = R.old[d], h = (F.history || []).find(x => x && x.d === d) || (O && O.hist); if (h) best.push(...(h.picks || [])); }
  const cast = T && T.d === d ? (F.characters || []).map(c => [c, (c.picks || []).filter(p => p && !p.hidden && p.pick)]) : ((R.old[d] && R.old[d].chars) || F.characters || []).map(c => [c, (c.recent || []).filter(p => p && p.d === d && p.pick)]);
  for (const [c, L] of cast) for (const p of L) off.push({ v: c.v, name: c.name, color: A.okColor(c.color), prop: p.kind === 'prop', sp: p.sp, game: p.game || p.gl || '', team: p.team || (String(p.pick).match(/\(([A-Z&]{2,6})\)/) || [])[1] || '', pick: p.pick, price: num(p.price) ? p.price : null, r: typeof p.r === 'string' ? (p.r === 'win' ? 'w' : p.r === 'loss' ? 'l' : 'p') : p.push ? 'p' : p.hit === true ? 'w' : p.hit === false ? 'l' : '' });
  return { best, off, seals: !!(T && T.d === d && (T.picks || []).some(x => x && x.hidden)) }; }
/* the page's own recent results only reach back so far; an older day reads that day's copy of the page (the next morning's, all graded) */
function needsOld(d) { const F = A.S.feed; if (!F || !F.today || d >= F.today.d || R.old[d]) return false;
  return (F.characters || []).some(c => { const L = c.recent || []; return L.length >= 10 && L[L.length - 1].d >= d; }); }

function build(d) { const G = gamesOf(d), B = boardFor(d), P = publicFor(d), sig = [d, G.length, G.reduce((s, g) => s + g.as + g.hs + (g.st === 'post' ? 1e4 : 0), 0), G.map(g => g.det).join(), (A.S.feed || {}).generated, B ? (B.at || B.d) + ':' + B.games.length : '', R.old[d] ? 1 : 0, R.days ? R.days.ts : 0].join('|');
  if (R.memo && R.memo.sig === sig) return R.memo;
  const by = new Map(G.map(g => [keyG(g.sp, g.a, g.h), g])), byT = new Map(); for (const g of G) for (const t of [g.a, g.h]) byT.set(g.sp + '|' + A.ab(g.sp, t), g);
  const at = (sp, s) => { const [a, h] = teams(s); return a && h ? by.get(keyG(sp, a, h)) : null; };
  for (const g of G) { g.pk = []; g.calls = []; g.b = null; }
  if (B) for (const b of B.games) { if ((b.day || B.d) !== d) continue; const g = at(b.sp, b.game); if (!g) continue; g.b = b;
    for (const m of MK) for (const c of (b.calls || {})[m] || []) { const r = grade(g, c.pick); g.calls.push({ m, c, r: r ? r.r : '', by: r ? r.by : null }); } }
  const same = (a, b) => minus(a).toUpperCase() === minus(b).toUpperCase();
  const add = (g, pick, price, tag, name, r, prop) => { let o = g.pk.find(x => same(x.pick, pick) && (prop ? true : x.pick != null)); if (!o) { const k = prop ? null : grade(g, pick); g.pk.push(o = { pick, price: price != null ? price : null, tags: new Set(), who: [], prop: !!prop, r: k ? k.r : r || '', by: k ? k.by : null }); } if (tag) o.tags.add(tag); if (name && !o.who.includes(name)) o.who.push(name); if (o.price == null && price != null) o.price = price; return o; };
  const best = { w: 0, l: 0, p: 0, u: 0, n: 0 }, off = { w: 0, l: 0, p: 0 }, offBy = new Map();
  for (const x of P.best) { const g = x.game ? at(x.sp, x.game) : byT.get(x.sp + '|' + A.ab(x.sp, x.team || '')), txt = x.pick || `${x.player || ''} ${x.lab || ''}`.trim(), pub = x.push ? 'p' : x.hit === true ? 'w' : x.hit === false ? 'l' : ''; let r = pub; best.n++;
    if (g && txt) { const o = add(g, txt, x.price, 'best', '', pub, !!(x.player || x.kind === 'prop')); r = pub || o.r; o.r = r || o.r; }
    if (r === 'w') { best.w++; best.u += uOf('w', x.price); } else if (r === 'l') { best.l++; best.u -= 1; } else if (r === 'p') best.p++; }
  for (const x of P.off) { const g = x.game ? at(x.sp, x.game) : byT.get(x.sp + '|' + A.ab(x.sp, x.team)); let r = x.r; if (g) { const o = add(g, x.pick, x.price, 'off', x.name, x.r, x.prop); if (!x.prop && !r) r = o.r; }
    if (r) { off[r]++; const o = offBy.get(x.name) || { v: x.v, name: x.name, color: x.color, w: 0, l: 0, p: 0 }; o[r]++; offBy.set(x.name, o); } }
  /* the board's own picks (members): the colored ones join the same list */
  for (const g of G) if (g.b) for (const p of g.b.picks || []) { const o = add(g, p.pick, p.price, p.unan ? 'unan' : A.TIER[p.tier] ? p.tier : '', '', p.push ? 'p' : p.hit === true ? 'w' : p.hit === false ? 'l' : '', false); if (p.off) o.tags.add('off'); for (const v of p.by || []) { const n = ((B.cast || {})[v] || {}).name || v; if (!o.who.includes(n)) o.who.push(n); } }
  const RK = t => (t.has('best') ? 0 : t.has('unan') ? 1 : t.has('supreme') ? 2 : t.has('off') ? 3 : 4); for (const g of G) g.pk.sort((x, y) => (x.prop - y.prop) || RK(x.tags) - RK(y.tags));
  /* every call, and who had the day */
  const all = { w: 0, l: 0, p: 0, u: 0, n: 0 }, who = new Map(); let sc = null;
  for (const g of G) { for (const { c, r } of g.calls) { if (!r) continue; const u = uOf(r, c.price); all[r]++; all.u += u; all.n++; const K = (B.cast || {})[c.v] || {}, o = who.get(c.v) || { v: c.v, name: K.name || c.v, color: A.okColor(K.color), w: 0, l: 0, p: 0, u: 0 }; o[r]++; o.u += u; who.set(c.v, o); }
    if (g.st === 'post' && g.b && g.b.sc) for (const [v, x] of Object.entries(g.b.sc)) { const y = scAt(g, x); if (!y) continue; if (!sc || y.off < sc.off) sc = { g, v, ...y }; } }
  if (B && B.past) { const cw = new Map(); let hit = 0, n = 0; for (const g of G) { if (g.st !== 'post' || !g.b) continue; g.pc = CALLS.rows(finOf(g), B.cast).filter(x => x.c); for (const x of g.pc) { const o = cw.get(x.v) || { v: x.v, name: x.name, color: x.color, w: 0, l: 0, p: 0 }; if (x.c.win) { o.w++; hit++; } else o.l++; n++; cw.set(x.v, o); } }
    return (R.memo = { sig, d, G, B, fin: G.filter(g => g.st === 'post'), live: G.filter(g => g.st === 'in'), best, off, all, lead: [...cw.values()].sort((x, y) => y.w / (y.w + y.l) - x.w / (x.w + x.l) || y.w - x.w), units: false, sc, seals: false, pc: { hit, n } }); }
  const lead = B && all.n ? [...who.values()].sort((x, y) => y.u - x.u || y.w - x.w) : [...offBy.values()].sort((x, y) => (y.w - y.l) - (x.w - x.l) || y.w - x.w);
  return (R.memo = { sig, d, G, B, fin: G.filter(g => g.st === 'post'), live: G.filter(g => g.st === 'in'), best, off, all, lead, units: !!(B && all.n), sc, seals: P.seals }); }
/* the board's own game with this final on it, the way its board files the two teams */
const finOf = g => { const x = g.b, flip = A.ab(g.sp, teams(x.game)[0]) !== A.ab(g.sp, g.a); return { ...x, fin: g.st === 'post' ? (flip ? [g.hs, g.as] : [g.as, g.hs]) : undefined }; };
/* a character's final-score call against the final: [away, home] the way its board files the game */
function scAt(g, x) { if (!Array.isArray(x) || !num(x[0]) || !num(x[1])) return null; const flip = A.ab(g.sp, teams(g.b.game)[0]) !== A.ab(g.sp, g.a), a = flip ? x[1] : x[0], h = flip ? x[0] : x[1]; return { a, h, off: Math.abs(a - g.as) + Math.abs(h - g.hs) }; }
const scTxt = (g, a, h) => (a === h ? `${a}–${h}` : a > h ? `${g.a} ${a}–${h}` : `${g.h} ${h}–${a}`);

/* ── loading ── */
/* what a tap asked for shows the moment it's in; anything later waits its turn like the app's other repaints (never under a moving thumb) */
const again = d => { if (R.d !== d || !A.on()) return; if (Date.now() - R.tap < 1500) draw(); else A.whenFree(A.render); };
const isMember = () => !PAUSED && !!(A.acctPass() && entitled(A.me()));
async function loadDays() { if (R.busy.days || (R.days && Date.now() - R.daysAt < 20 * 60e3)) return false; R.busy.days = 1; const j = await A.getJSON(A.CFG.slates[0].replace('slate.json', 'finals.json')); R.busy.days = 0; R.daysAt = Date.now(); if (j && j.v === 1 && j.days) R.days = j; else R.days = R.days || { v: 1, ts: 0, days: {} }; return true; }
/* the scoreboard for a day: tonight and last night (a late game may still be on), or a day the closing-lines file hasn't got */
const seasonSps = () => { if (!R.days || !R.days.ts) return A.ORDER; const s = new Set(); for (const L of Object.values((R.days && R.days.days) || {})) for (const x of L) s.add(x[1]); for (const D of ((A.S.slate || {}).days || [])) for (const g of D.games) s.add(g.sp); const B = A.boardOf(); if (B) for (const g of B.games) s.add(g.sp); return s.size ? A.ORDER.filter(x => s.has(x)) : A.ORDER; };
async function loadScores(d) { const k = 'sb' + d, t = A.deskDay(), have = ((R.days && R.days.days[d]) || []).length; if (d < shift(t, -1) && have) return false; const wait = d >= shift(t, -1) ? 40e3 : 36e5;
  if (R.busy[k] || Date.now() - (R.at[k] || 0) < wait) return false; R.busy[k] = 1; try { await A.scores(seasonSps(), ymd(d)); } catch (e) { /* scores are a nicety */ } R.busy[k] = 0; R.at[k] = Date.now(); return true; }
async function loadBoard(d) { if (!isMember() || boardFor(d) || R.busy['b' + d] || R.boards[d]) return false; const F = A.S.feed; if (F && F.today && d >= F.today.d && F.board) return false; R.busy['b' + d] = 1;
  try { const j = await A.acctApi('/acct/day', { token: A.acctPass().token, d }); if (j && j.board) R.boards[d] = { ...cleanB(cleanB1(j.board)), at: j.at || 1 }; else { R.boards[d] = { none: true }; if (j && j.from) R.from = j.from; } } catch (e) { R.boards[d] = { none: true, err: e && e.status !== 404 }; } R.busy['b' + d] = 0; return true; }
async function loadOld(d) { if (!needsOld(d) || R.busy['o' + d]) return false; R.busy['o' + d] = 1; let j = null; for (const n of [1, 2]) { j = await A.getJSON(A.CFG.feeds[1].replace('picks.json', `picks-${shift(d, n)}.json`), 15000); if (j && Array.isArray(j.characters)) break; j = null; }
  R.old[d] = j ? { chars: noCopies(j).characters.map(c => ({ v: c.v, name: c.name, color: c.color, recent: (c.recent || []).filter(x => x && x.d === d) })), hist: (j.history || []).find(x => x && x.d === d) || null } : { chars: null, hist: null }; R.busy['o' + d] = 0; return true; }
async function load(d) { const n = did => { if (did) again(d); }; await Promise.all([loadDays().then(did => { n(did); return loadScores(d).then(n); }), loadBoard(d).then(n), loadOld(d).then(n)]); }
/* which day to open on: today once something's final, otherwise last night */
async function firstDay() { const t = A.deskDay(), y = shift(t, -1), done = d => gamesOf(d).some(g => g.st === 'post'); if (done(t)) return t; await loadDays(); if (done(t)) return t;
  if (new Date().getHours() >= 11) { await Promise.race([loadScores(t), new Promise(r => setTimeout(r, 4000))]); if (done(t)) return t; }
  if (done(y) || !R.days.ts) return y; for (let i = 2; i < DAYS; i++) if (done(shift(t, -i))) return shift(t, -i); return y; }

/* a finished game's own numbers (score by period, leaders), read from the scoreboard when its card opens */
async function loadRich(g, d) { if (R.rich[g.id] || !A.ESPN[g.sp]) return; R.rich[g.id] = 'busy'; let e = null;
  for (const n of [0, 1]) { const j = await A.getJSON(`https://site.api.espn.com/apis/site/v2/sports/${A.ESPN[g.sp]}/scoreboard?dates=${ymd(shift(d, n))}&limit=300${g.sp === 'ncaaf' ? '&groups=80' : g.sp === 'ncaab' ? '&groups=50' : ''}`); if (!j) break;
    for (const ev of j.events || []) { const c = (ev.competitions || [])[0]; if (c) R.rich[String(ev.id)] = richOf(ev, c); } if (R.rich[g.id] !== 'busy') { e = 1; break; } }
  if (!e) R.rich[g.id] = { none: true }; again(d); }
export function richOf(ev, c) { const cs = c.competitors || [], X = s => cs.find(z => z.homeAway === s) || {}, a = X('away'), h = X('home'), ls = x => (x.linescores || []).map(z => +(z.value != null ? z.value : z.displayValue)), who = id => { const t = cs.find(z => String((z.team || {}).id || z.id) === String(id)); return t ? (t.team || {}).abbreviation || '' : ''; };
  let L = (c.leaders || []).map(q => { const z = (q.leaders || [])[0]; return z && z.athlete ? [q.shortDisplayName || q.abbreviation || '', z.athlete.shortName || z.athlete.displayName || '', who((z.team || {}).id), z.displayValue || ''] : null; }).filter(Boolean);
  if (!L.length) L = ['points', 'rebounds', 'assists', 'goals', 'saves'].map(k => { const T = cs.map(z => { const q = (z.leaders || []).find(y => y.name === k), v = q && (q.leaders || [])[0]; return v && v.athlete ? [q.shortDisplayName || q.abbreviation || k, v.athlete.shortName || v.athlete.displayName || '', (z.team || {}).abbreviation || '', v.displayValue || '', +v.value || 0] : null; }).filter(Boolean).sort((x, y) => y[4] - x[4]); return T[0] ? T[0].slice(0, 4) : null; }).filter(Boolean);
  const nt = (c.notes || []).map(n => n && n.headline).filter(Boolean)[0] || ''; return { a: ls(a), h: ls(h), lead: L.slice(0, 3), note: String(nt).slice(0, 80), where: [(c.venue || {}).fullName, ((c.venue || {}).address || {}).city].filter(Boolean).join(', ') }; }
const PER = { nfl: ['1', '2', '3', '4'], ncaaf: ['1', '2', '3', '4'], nba: ['1', '2', '3', '4'], ncaab: ['1', '2'], nhl: ['1', '2', '3'] };
const halfAt = (g, X) => { const n = g.sp === 'nhl' || g.sp === 'ncaab' ? 1 : 2, s = L => (L.length >= n && L.slice(0, n).every(num) ? L.slice(0, n).reduce((x, y) => x + y, 0) : null); return X && !X.none && X !== 'busy' ? [s(X.a), s(X.h)] : [null, null]; };

/* ── drawing ── */
const E = s => A.esc(s), mark = r => (r === 'w' ? '✓' : r === 'l' ? '✗' : r === 'p' ? '↺' : '•'), yest = () => (new Date().getHours() < 12 ? 'Last night' : 'Yesterday');
const TAG = { best: ['★ Best 3', 'best'], unan: ['★ Unanimous', 'unan'], off: ['✓ Official', 'off'] };
const tagHtml = t => [...t].map(k => { const x = TAG[k] || A.TIER[k]; return x ? `<span class="tb ${x[1]}">${x[0]}</span>` : ''; }).join('');
const big = (g, p) => (PLAIN ? sayPick(g.sp, `${g.a}@${g.h}`, p, (sp, t) => (A.ab(sp, t) === A.ab(sp, g.a) ? nmOf(g, 'a') : A.ab(sp, t) === A.ab(sp, g.h) ? nmOf(g, 'h') : A.teamName(sp, t))) : isTot(p) || isMl(p) || isSp(p) ? minus(p) : p);
function pickRow(g, o, full) { const w = o.who || []; if (PLAIN) o = { ...o, price: null, tags: new Set() }; return `<div class="rv-p ${o.r || 'o'}"><b class="mk">${mark(o.r)}</b><span class="pk">${E(big(g, o.pick))}${o.price != null ? ` <i>${E(A.odds(o.price))}</i>` : ''}</span>${tagHtml(o.tags)}${full && how(o.pick, o.r, o.by) ? `<small>${how(o.pick, o.r, o.by)}</small>` : ''}${w.length ? `<small class="who">${E(w.slice(0, full ? 20 : 2).join(', '))}${!full && w.length > 2 ? ` +${w.length - 2}` : ''}</small>` : ''}</div>`; }
function bar(C) { const w = C.filter(x => x.r === 'w').length, l = C.filter(x => x.r === 'l').length, n = w + l; if (!n) return '';
  return `<span class="rv-bar" role="img" aria-label="${w} of ${n} character calls hit"><span><i style="width:${Math.round(w / n * 100)}%"></i></span><b>${w} of ${n}</b> calls hit</span>`; }
const propsLine = (g, w = g.pk.filter(o => o.prop && o.r === 'w').length, n = g.pk.filter(o => o.prop && (o.r === 'w' || o.r === 'l')).length) => (n ? `<button type="button" class="rv-pp" data-rv="open" data-v="${E(g.id)}">${PLAIN ? 'Player calls' : 'Player props'}: <b>${w} of ${n}</b> ${PLAIN ? 'right' : 'hit'}</button>` : '');
function card(g, D) { const open = R.open === g.id, C = R.ch ? g.calls.filter(x => x.c.v === R.ch) : g.calls, cash = cashed(g), k = gcKey(g.sp, { id: g.id, state: 'post' }), nm = R.ch && ((D.B && (D.B.cast || {})[R.ch]) || D.lead.find(x => x.v === R.ch) || {}).name;
  const side = (s, sc, w) => `<span class="rv-tm${w ? ' win' : ''}"><span>${E(nmOf(g, s))}</span><b>${sc}</b></span>`, ot = /\/|\bOT|\bSO\b/.test(g.det) ? g.det.replace(/^Final\/?\s*/, '') : '';
  const pc = g.pc && g.pc.length ? g.pc : null, mine = pc && R.ch && pc.find(x => x.v === R.ch);
  const main = g.pk.filter(o => !o.prop), rows = mine ? [`<button type="button" class="rv-pc" data-rv="open" data-v="${E(g.id)}">Called <b>${E(CALLS.scTxt(finOf(g), mine.sc))}</b>, ${mine.c.off ? `${mine.c.off} off` : 'dead on'}${mine.c.win ? '' : ', wrong winner'}</button>`] : R.ch ? (C.length ? C.map(x => pickRow(g, { pick: x.c.pick, price: x.c.price, r: x.r, by: x.by, tags: new Set(x.c.o ? ['off'] : []), who: [] }, true)) : []).concat(g.pk.filter(o => o.who.includes(nm) && (o.prop || !C.length)).map(o => pickRow(g, { ...o, who: [] }, true))) : open ? [] : main.slice(0, 3).map(o => pickRow(g, o));
  return `<article class="rv-g${open ? ' open' : ''}${g.st === 'in' ? ' live' : ''}" data-key="rv-${E(g.id)}"><button type="button" class="rv-h" data-rv="open" data-v="${E(g.id)}" aria-expanded="${open}">
      <span class="rv-ts">${g.st === 'in' ? `<small class="rv-lv">Live · ${E(g.det)}</small>` : ot ? `<small>Final in ${E(ot)}</small>` : ''}${side('a', g.as, g.as > g.hs)}${side('h', g.hs, g.hs > g.as)}</span>
      ${cash.length ? `<span class="rv-c"><small>Cashed</small>${cash.map(x => `<span><b>${E(x[0])}</b> <i>${x[1]}</i></span>`).join('')}</span>` : ''}</button>
    ${rows.length || (!R.ch && !open && propsLine(g)) ? `<div class="rv-ps">${rows.join('')}${!R.ch && !open ? propsLine(g) : ''}</div>` : ''}${open ? inside(g, D) : ''}
    <div class="rv-f">${!R.ch && !open ? (pc ? `<button type="button" class="rv-pc" data-rv="open" data-v="${E(g.id)}">🎯 <u>${pl(pc.length, 'prediction')}</u>, ${pc.filter(x => x.c.win).length} had the winner. Closest: <b>${E(pc[0].name)}</b>, ${pc[0].c.off ? `${pc[0].c.off} off` : 'dead on'}.</button>` : bar(g.calls)) : ''}<span class="rv-go">${k ? `<button type="button" class="rv-gc"${gcAttr(g.sp, { id: g.id, state: 'post' })}>📺 Gamecast</button>` : ''}<button type="button" class="rv-more" data-rv="open" data-v="${E(g.id)}" aria-expanded="${open}" aria-label="${open ? 'Close' : 'How it went'}: ${E(nmOf(g, 'a'))} at ${E(nmOf(g, 'h'))}">${open ? 'Close ▴' : 'Details ▾'}</button></span></div></article>`; }
/* the open card: the score by period, the leaders, the desk's picks, then who had it and who didn't */
function inside(g, D) { const X = R.rich[g.id], out = [], P = PER[g.sp] || [];
  if (X && X !== 'busy' && !X.none) { const n = Math.max(X.a.length, X.h.length), hd = i => P[i] || (g.sp === 'mlb' ? i + 1 : g.sp === 'nhl' && i === P.length + 1 ? 'SO' : n - P.length > 1 ? `OT${i - P.length + 1}` : 'OT');
    if (n) out.push(`<div class="rv-box"><table><thead><tr><th></th>${Array.from({ length: n }, (_, i) => `<th>${hd(i)}</th>`).join('')}<th>T</th></tr></thead><tbody>${[['a', X.a, g.as], ['h', X.h, g.hs]].map(([s, L, t]) => `<tr><th>${E(s === 'a' ? g.a : g.h)}</th>${Array.from({ length: n }, (_, i) => `<td>${num(L[i]) ? L[i] : ''}</td>`).join('')}<td><b>${t}</b></td></tr>`).join('')}</tbody></table></div>`);
    if (X.lead.length) out.push(`<ul class="rv-lead">${X.lead.map(l => `<li><small>${E(l[0])}</small> <b>${E(l[1])}</b> <span>${l[2] ? E(l[2]) + ' · ' : ''}${E(l[3])}</span></li>`).join('')}</ul>`);
    if (X.note || X.where) out.push(`<p class="rv-note">${E([X.note, X.where].filter(Boolean).join(' · '))}</p>`); }
  else if (X === 'busy') out.push('<div class="rv-wait rv-wb">Pulling the box score…</div>');
  const L = lineOf(g); if (L && (L.line != null || L.tot != null || num(L.mlA))) out.push(`<p class="rv-note"><b>Closed at</b> ${[L.line ? `${E(L.fav)} −${L.line}` : L.line === 0 ? 'pick’em' : '', L.tot != null ? `O/U ${L.tot}` : '', num(L.mlA) && num(L.mlH) ? `${E(g.a)} ${A.odds(L.mlA)}, ${E(g.h)} ${A.odds(L.mlH)}` : ''].filter(Boolean).join(' · ')}</p>`);
  const main = g.pk.filter(o => !o.prop), props = g.pk.filter(o => o.prop); if (main.length) out.push(`<section><h4>${PLAIN ? 'What the desk called' : 'The desk’s picks'}</h4>${main.map(o => pickRow(g, o, true)).join('')}</section>`);
  if (props.length) out.push(`<section><h4>${PLAIN ? 'Player calls' : 'Player props'}</h4>${props.map(o => pickRow(g, { ...o, tags: new Set([...o.tags].filter(x => x !== 'off')) }, true)).join('')}</section>`);
  if (g.pc && g.pc.length) { const x = finOf(g), k = R.d.replace(/-/g, ''); out.unshift(CALLS.listHtml(x, D.B.cast, { open: R.say, all: R.sayall === g.id, go: s => `data-go="gc=${E(g.sp)}:${E(`${g.a}@${g.h}_${k}`)}" data-side="${s}"` })); if (R.say) CALLS.box(R.d, g.b, () => again(R.d)); }
  if (g.calls.length) { const chip = x => { const c = x.c, K = ((D.B || {}).cast || {})[c.v] || {}; return `<button type="button" class="rv-ch${R.ch === c.v ? ' on' : ''}" style="--c:${A.okColor(K.color)}" data-rv="ch" data-v="${E(c.v)}">${E(K.name || c.v)}${num(c.p) ? ` <b>${Math.round(c.p * 100)}%</b>` : ''}</button>`; };
    out.push(`<section><h4>Who had it, who didn’t</h4>${MK.map(m => { const C = g.calls.filter(x => x.m === m); if (!C.length) return ''; const S = new Map(); for (const x of C) { const q = minus(x.c.pick); if (!S.has(q)) S.set(q, []); S.get(q).push(x); }
      return `<div class="rv-mk"><h5>${MKN[m]}</h5>${[...S.entries()].sort((x, y) => (y[1][0].r === 'w') - (x[1][0].r === 'w') || y[1].length - x[1].length).map(([q, xs]) => { const r = xs[0].r, f = xs[0]; return `<div class="rv-side ${r || 'o'}"><p><b class="mk">${mark(r)}</b> <b>${E(q)}</b>${f.c.price != null ? ` <i>${E(A.odds(f.c.price))}</i>` : ''} <small>${how(q, r, f.by)} · ${pl(xs.length, 'character')}</small></p><div>${xs.sort((x, y) => (y.c.p || 0) - (x.c.p || 0)).map(chip).join('')}</div></div>`; }).join('')}</div>`; }).join('')}</section>`);
    const sc = Object.entries((g.b && g.b.sc) || {}).map(([v, x]) => ({ v, ...scAt(g, x) })).filter(x => num(x.off)).sort((x, y) => x.off - y.off).slice(0, 3);
    if (sc.length) out.push(`<section><h4>Closest final-score calls</h4><ul class="rv-sc">${sc.map(x => `<li><b>${E((((D.B || {}).cast || {})[x.v] || {}).name || x.v)}</b><span>${E(scTxt(g, x.a, x.h))}</span><small>${x.off ? `off by ${x.off}` : '🎯 dead on'}</small></li>`).join('')}</ul></section>`);
    const H = (g.b && g.b.half) || {}, [ha, hh] = halfAt(g, X), hr = c => (c.hit === true ? 'w' : c.hit === false ? 'l' : (gradeAt(g, String(c.pick || '').replace(/^(1H|P1) /, ''), ha, hh) || {}).r || ''), rows = [];
    for (const m of MK) { const S = new Map(); for (const c of H[m] || []) { const q = minus(String(c.pick).replace(/^(1H|P1) /, '')); if (!S.has(q)) S.set(q, []); S.get(q).push(c); } for (const [q, L] of S) { const r = hr(L[0]); if (r) rows.push(`<div class="rv-p ${r}"><b class="mk">${mark(r)}</b><span class="pk">${E(q)}</span><small>${pl(L.length, 'character')}</small></div>`); } }
    if (rows.length) out.push(`<section><h4>${g.sp === 'nhl' ? '1st period' : '1st half'} calls${num(ha) ? ` <small>${E(scTxt(g, ha, hh))} at the break</small>` : ''}</h4>${rows.join('')}</section>`); }
  else if (!PAUSED && !JOIN_OFF && !isMember()) out.push(`<div class="rv-lock"><b>Who had it, who didn’t</b><p>${'Members see every character’s call on this game, graded, and the final score each one predicted.'}</p><button type="button" class="btn sm" data-go="join">What members get</button></div>`);
  else if (R.busy['b' + D.d]) out.push('<div class="rv-wait">Pulling the characters’ calls…</div>');
  return `<div class="rv-in">${out.join('')}</div>`; }

/* underdogs against the closing spread, pushes and pick'ems aside */
const dogs = D => { const S = D.fin.map(g => cashed(g).find(y => y[2] === 'spread' && y[3])).filter(Boolean); return S.length >= 5 ? { n: S.filter(x => x[3] === 'dog').length, of: S.length } : null; };
/* the day in a few lines: only what the numbers say */
function moments(D) { const F = D.fin, out = [], dg = dogs(D), tt = F.map(g => cashed(g).find(y => y[2] === 'total' && y[3])).filter(Boolean);
  if (D.units && D.lead.length > 2) { const mx = Math.max(...D.lead.map(x => x.w + x.l)), L = D.lead.filter(x => x.w + x.l >= Math.max(3, mx * .3)), a = L[0], z = L[L.length - 1]; if (a && a.u > 0) out.push(['🔥', `<b>${E(a.name)}</b> had the best day: ${rec(a)}, ${A.signed(a.u, 1)}u.`]); if (z && z !== a && z.u <= -1) out.push(['🧊', `<b>${E(z.name)}</b> had the roughest: ${rec(z)}, ${A.signed(z.u, 1)}u.`]); }
  let up = null; for (const g of F) { const L = g.ln; if (!L) continue; const p = g.hs > g.as ? L.mlH : g.as > g.hs ? L.mlA : null; if (num(p) && p >= 130 && (!up || p > up.p)) up = { g, p }; }
  if (up) { const H = up.g.hs > up.g.as; out.push(['💥', `Biggest upset: <b>${E(nmOf(up.g, H ? 'h' : 'a'))}</b> beat ${E(nmOf(up.g, H ? 'a' : 'h'))} at ${A.odds(up.p)}.`, up.g.id]); }
  if (D.sc && D.sc.off <= (D.sc.g.sp === 'nhl' || D.sc.g.sp === 'mlb' ? 1 : 6)) { const K = ((D.B || {}).cast || {})[D.sc.v] || {}; out.push(['🎯', `<b>${E(K.name || D.sc.v)}</b> called ${E(scTxt(D.sc.g, D.sc.a, D.sc.h))}. ${D.sc.off ? `It ended ${E(scTxt(D.sc.g, D.sc.g.as, D.sc.g.hs))}.` : 'Dead on.'}`, D.sc.g.id]); }
  let hk = null; for (const g of F) for (const o of g.pk) if (!o.prop && o.r === 'l' && o.by != null && o.by <= 1 && !isMl(o.pick) && (!hk || o.by < hk.o.by)) hk = { g, o };
  if (hk && !PLAIN) out.push(['🪝', `Closest miss: <b>${E(big(hk.g, hk.o.pick))}</b> in ${E(hk.g.a)} at ${E(hk.g.h)}, by ${by1(hk.o.by)}.`, hk.g.id]);
  if (dg) { const o = tt.filter(x => x[3] === 'over').length; out.push(['⚖️', `${isMember() && !D.units ? '' : `Underdogs covered <b>${dg.n} of ${dg.of}</b>${tt.length >= 5 ? ', ' : '.'}`}${tt.length >= 5 ? `${isMember() && !D.units ? 'Overs' : 'overs'} hit <b>${o} of ${tt.length}</b>.` : ''}`]); }
  return out.length ? `<ul class="rv-mom">${out.slice(0, 5).map(([i, t, id]) => `<li><i aria-hidden="true">${i}</i><span>${t}${id ? ` <button type="button" class="link" data-rv="jump" data-v="${E(id)}">See it</button>` : ''}</span></li>`).join('')}</ul>` : ''; }
function tilesP(D) { const t = (h, v, s, c = '') => `<div class="rv-t ${c}"><small>${h}</small><b>${v}</b><span>${s}</span></div>`, b = { w: D.best.w + D.off.w, l: D.best.l + D.off.l }, P = D.pc, top = CALLS.best(D.B, 1)[0], o = [];
  if (P && P.n) o.push(t('Had the winner', `${Math.round(P.hit / P.n * 100)}%`, `${P.hit} of ${P.n} finals`, P.hit * 2 > P.n ? 'pos' : ''));
  if (top) o.push(t('Closest call', top.x.c.off ? `${top.x.c.off} off` : 'Dead on', E(top.x.name)));
  if (D.off.w + D.off.l) o.push(t('Desk calls', rec({ w: D.off.w, l: D.off.l }), 'right and wrong', D.off.w > D.off.l ? 'pos' : 'neg')); void b;
  return o.length ? `<div class="rv-tiles">${o.join('')}</div>` : ''; }
function tiles(D) { if (PLAIN) return tilesP(D); const t = (h, v, s, c, x = '') => `<div class="rv-t ${c}"${x}><small>${h}</small><b>${v}</b><span>${s}</span></div>`, b = D.best, bn = b.w + b.l + b.p, o = D.off, on = o.w + o.l + o.p, a = D.all, dg = dogs(D);
  return `<div class="rv-tiles">${t('Best 3', bn ? rec(b) : '—', bn ? `${A.signed(b.u)}u` : D.seals ? 'still sealed' : b.n ? 'not final yet' : 'no play', bn ? ucl(b.u) : '')}${t('Official picks', on ? rec(o) : '—', on ? `${Math.round(o.w / Math.max(1, o.w + o.l) * 100)}% hit` : 'none final', on ? ucl(o.w - o.l) : '')}${D.units ? t('Every call', `${Math.round(a.w / Math.max(1, a.w + a.l) * 100)}%`, `${rec(a)}`, '') : isMember() ? (R.busy['b' + D.d] ? t('Every call', '—', 'loading', '') : dg ? t('Underdogs', `${dg.n}–${dg.of - dg.n}`, 'vs the spread', '') : t('Every call', '—', 'not saved', '')) : `<button type="button" class="rv-t lock" data-go="join"><small>Every call</small><b>🔒</b><span>Members</span></button>`}</div>`; }
function leadRow(D) { const L = D.lead.filter(x => x.w + x.l + x.p > 0); if (L.length < 2) return ''; const wn = D.pc ? 'Right and wrong on who won, from each one’s predicted finals.' : 'Every call the desk made, right and wrong.'; return `<h2 class="h2">Who had the day</h2><p class="note">${PLAIN ? wn : D.units ? 'Every call at one unit.' : 'Official picks, props included.'} Tap a character to see only its calls.</p><div class="seg rv-who" role="group" aria-label="Characters">${R.ch ? '<button type="button" data-rv="ch" data-v="">Everyone</button>' : ''}${L.map(x => `<button type="button" data-rv="ch" data-v="${E(x.v)}" aria-pressed="${R.ch === x.v}" style="--c:${x.color}">${E(x.name)} <span class="n">${rec(x)}${D.units ? `, <i class="${ucl(x.u)}">${A.signed(x.u, 1)}u</i>` : ''}</span></button>`).join('')}</div>`; }

function html(sw) { const t = A.deskDay(), d = R.d, days = Array.from({ length: DAYS }, (_, i) => shift(t, -i)), H = (A.S.feed || {}).history || [], pip = x => { const h = H.find(y => y && y.d === x); if (!h) return ''; if (PLAIN) return ''; const w = h.picks.filter(p => p.hit === true).length, l = h.picks.filter(p => p.hit === false).length; return w + l ? `<small>${w}–${l}</small>` : ''; };
  const strip = `<div class="seg rv-days" role="group" aria-label="Day">${days.map(x => `<button type="button" data-rv="day" data-v="${x}" aria-pressed="${x === d}">${x === t ? 'Today' : x === days[1] ? yest() : E(A.shortDay(x))}${pip(x)}</button>`).join('')}</div>`;
  if (!d) return `<div class="rv"><h1 class="title">Finals</h1>${sw}${strip}<div class="shimmer"></div></div>`;
  const D = build(d), n = D.fin.length, title = d === t ? 'Today’s finals' : d === days[1] ? yest() + '’s finals' : `${A.weekday(d)}’s finals`, wait = R.busy.days || R.busy['sb' + d];
  const bn = D.best.w + D.best.l + D.best.p, unit = Math.abs(D.best.u);
  const lede = n ? `<b>${pl(n, 'game')}</b> in the books${D.live.length ? `, ${D.live.length} still ${d === t ? '<button type="button" class="link" data-act="slmode" data-v="">on now</button>' : 'going'}` : ''}. ${PLAIN ? (D.pc && D.pc.n ? `The characters called <b>${D.pc.n}</b> finals and had the winner in <b>${D.pc.hit}</b>.` : '') : bn ? `The Best 3 went <b>${rec(D.best)}</b>, ${D.best.u >= 0 ? 'up' : 'down'} <b>${unit.toFixed(2)}</b> units.` : D.seals || D.best.n ? 'The Best 3 isn’t final yet.' : 'The desk had no Best 3 play.'}` : wait ? 'Pulling the scores…' : '';
  const sps = A.ORDER.filter(sp => D.G.some(g => g.sp === sp)); if (R.sp !== 'all' && !sps.includes(R.sp)) R.sp = 'all'; if (R.ch && !D.lead.some(x => x.v === R.ch)) R.ch = '';
  const nm = R.ch && (D.lead.find(x => x.v === R.ch) || {}).name, mine = g => (R.ch ? g.calls.some(x => x.c.v === R.ch) || (g.pc || []).some(x => x.v === R.ch) || g.pk.some(o => o.who.includes(nm)) : !R.ours || (PLAIN && D.pc ? (g.pc || []).length : g.pk.length)), rank = g => (PLAIN && g.pc ? 0 : g.pk.some(o => o.tags.has('best')) ? 0 : g.pk.some(o => !o.prop) ? 1 : 2), L = D.G.filter(g => (R.sp === 'all' || g.sp === R.sp) && (d !== t || g.st === 'post') && mine(g)).sort((x, y) => rank(x) - rank(y));
  /* college hoops runs to a hundred finals a night: the ones with a pick, a call or a ranked team show; the rest are one tap away */
  const top = new Set((((A.S.slate || {}).ranks || {}).ncaab || []).slice(0, 25).map(x => A.ab('ncaab', x.ab))), lead = g => g.sp !== 'ncaab' || g.pk.length || g.calls.length || (g.pc || []).length || top.has(A.ab('ncaab', g.a)) || top.has(A.ab('ncaab', g.h)) || g.id === R.open;
  const list = sps.map(sp => { const gs = L.filter(g => g.sp === sp); if (!gs.length) return ''; const shut = gs.length > 8 && !R.more[d + sp], a = shut ? gs.filter(lead) : gs, x = gs.length - a.length;
    return `<div class="lg">${ICO[sp] || ''} ${E(A.LEAGUE[sp])}, ${pl(gs.length, gs.some(g => g.st === 'in') ? 'game' : 'final')}</div>${a.map(g => card(g, D)).join('')}${x ? `<button type="button" class="more-btn" data-rv="more" data-v="${d + sp}">Show ${x} more ${E(A.LEAGUE[sp].toLowerCase())} finals</button>` : ''}`; }).join('');
  const np = D.G.filter(g => (PLAIN && D.pc ? (g.pc || []).length : g.pk.length)).length;
  const chips = D.G.length > 1 ? `<div class="seg" role="group" aria-label="Filter the finals"><button type="button" data-rv="sp" data-v="all" aria-pressed="${R.sp === 'all'}">All leagues</button>${sps.length > 1 ? sps.map(sp => `<button type="button" data-rv="sp" data-v="${sp}" aria-pressed="${R.sp === sp}">${E(A.LEAGUE[sp])}</button>`).join('') : ''}${np && np < D.G.length ? `<button type="button" data-rv="ours" aria-pressed="${R.ours}">✓ ${PLAIN && D.pc ? 'With predictions' : 'With our picks'} <span class="n">${np}</span></button>` : ''}</div>` : '';
  const K = R.boards[d], saved = n && isMember() && !D.B && K && K.none ? `<p class="note rv-nb">${K.err ? 'The members’ server didn’t answer, so every character’s call isn’t showing. The official picks are.' : `Every character’s calls are saved from ${R.from ? E(A.shortDay(R.from)) : 'the day this opened'} on. For this day you get the Best 3 and the official picks.`}</p>` : '';
  const nx = days.find(x => x < d && ((R.days && R.days.days[x]) || []).length), pv = days.slice().reverse().find(x => x > d), nav = `<div class="rv-nav">${nx ? `<button type="button" class="btn line sm" data-rv="day" data-v="${nx}">← ${nx === days[1] ? yest() : E(A.shortDay(nx))}</button>` : '<span></span>'}${pv ? `<button type="button" class="btn line sm" data-rv="day" data-v="${pv}">${pv === t ? 'Today' : pv === days[1] ? yest() : E(A.shortDay(pv))} →</button>` : ''}</div>`;
  return `<div class="rv"><h1 class="title">${E(title)}</h1>${sw}${strip}${lede ? `<p class="lede">${lede}</p>` : ''}
    ${n ? tiles(D) + moments(D) + saved + leadRow(D) : ''}${n || D.live.length ? chips : ''}
    ${list ? `<div class="paper rv-list"><div class="sheet-h"><b>${E(A.shortDay(d))}</b><span>${R.ch ? E(nm) + '’s calls' : PLAIN || LINES_OFF ? 'The scores, and how the desk did' : 'What cashed, at the closing line'}</span></div>${list}</div>` : n && (R.ch || R.ours) ? '<div class="paper blank"><b>No finals match</b><p><button type="button" class="btn line" data-rv="reset">Show every final</button></p></div>'
      : wait ? '<div class="shimmer"></div>' : `<div class="paper blank"><b>${d === t ? 'Nothing is final yet' : 'No games that day'}</b>${d === t ? `<p>Each game lands here the moment it ends.</p><div class="rv-go2"><button type="button" class="btn line" data-rv="day" data-v="${nx || days[1]}">See ${nx && nx !== days[1] ? E(A.weekday(nx)) + '’s' : yest().toLowerCase() + '’s'} finals</button></div>` : ''}</div>`}
    ${n || d !== t ? nav : ''}<p class="note">${PLAIN ? 'Checked at the final score.' : 'Graded at the final score against the price each pick was made at.'} <button type="button" class="link" data-go="receipts">${PLAIN ? 'Every result on the record' : 'The Best 3 on the record'}</button></p></div>${A.foot()}`; }

function draw(sw, show) { if (!EL) return; if (sw != null) R.sw = sw; if (R.open && R.d) { const g = build(R.d).G.find(x => x.id === R.open); if (g && !R.rich[g.id]) loadRich(g, R.d).catch(() => { }); } const h = html(R.sw || ''); if (h !== R.html || !EL.querySelector('.rv')) { const s = EL.querySelector('.rv-days'), w = EL.querySelector('.rv-who'), x = s ? s.scrollLeft : 0, y = w ? w.scrollLeft : 0; EL.innerHTML = h; R.html = h; const s2 = EL.querySelector('.rv-days'), w2 = EL.querySelector('.rv-who'); if (s2) s2.scrollLeft = x; if (w2) w2.scrollLeft = y; }
  if (show) for (const q of ['.rv-days', '.rv-who']) { const s = EL.querySelector(q), b = s && s.querySelector('[aria-pressed="true"]'); if (!b) continue; const a = s.getBoundingClientRect(), z = b.getBoundingClientRect(); if (z.left < a.left + 8 || z.right > a.right - 8) s.scrollLeft += z.left - a.left - Math.max(16, (a.width - z.width) / 2); }
  if (R.want) wanted();
  clearTimeout(R.T); const D = R.d && build(R.d); if (D && (D.live.length || R.d === A.deskDay())) R.T = setTimeout(() => { if (A.on() && !document.hidden) loadScores(R.d).then(did => did && again(R.d)); }, 45e3); }
/* the Slate's Finals side: api is what app.js hands over, sw the two-way switch it draws above both sides */
export function view(el, api, sw) { A = api; EL = el; css(); fresh(); draw(sw);
  if (!R.d && !R.busy.first) { R.busy.first = 1; R.tap = Date.now(); firstDay().then(d => { R.busy.first = 0; if (!R.d) R.d = d; draw(); load(R.d); }).catch(() => { R.busy.first = 0; R.d = R.d || shift(A.deskDay(), -1); draw(); }); }
  else if (R.d) load(R.d); }
function css() { if (document.getElementById('rvcss')) return; const l = document.createElement('link'); l.id = 'rvcss'; l.rel = 'stylesheet'; l.href = 'review.css?v=1'; document.head.appendChild(l); }
/* straight to one character's call on one game (Today and the characters' pages) */
export function see(d, sp, game, v) { setDay(d); R.picked = true; R.sp = 'all'; R.ours = false; R.sayall = ''; R.want = { d, sp, game, v }; }
function wanted() { const w = R.want; if (!w || w.d !== R.d || !A) return; const g = build(R.d).G.find(g => g.b && g.sp === w.sp && g.b.game === w.game); if (!g || !(g.pc || []).length) return; R.want = null; R.open = g.id; R.say = w.v; R.sayall = g.id; draw(); keep(g.id, true); }
export function setDay(d) { R.d = d; R.open = ''; R.ch = ''; }
/* left open overnight, it moves on to the new night; the switch always opens on the latest finals */
export const home = () => { setDay(''); R.picked = false; R.sp = 'all'; R.ours = false; R.want = null; };
const fresh = () => { if (R.day0 !== A.deskDay()) { R.day0 = A.deskDay(); if (!R.picked) R.d = ''; } };

if (typeof document !== 'undefined') document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rv]'); if (!b || !A) return; const k = b.dataset.rv, v = b.dataset.v || ''; R.tap = Date.now();
  if (k === 'say') { R.say = R.say === v ? '' : v; draw(); return; } if (k === 'sayall') { R.sayall = R.open; draw(); return; }
  if (k === 'day') { setDay(v); R.picked = v !== A.deskDay(); draw(null, true); scrollTo(0, 0); load(v).catch(() => { }); }
  else if (k === 'open') { R.open = R.open === v ? '' : v; R.say = ''; draw(); if (!R.open || b.classList.contains('rv-more')) keep(v); }
  else if (k === 'jump') { R.ch = ''; R.ours = false; R.sp = 'all'; R.open = v; draw(); keep(v, true); }
  else if (k === 'ch') { R.ch = R.ch === v ? '' : v; R.open = ''; draw(null, true); const s = EL.querySelector('.rv-who'); if (s && R.ch) s.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  else if (k === 'sp') { R.sp = v; draw(); } else if (k === 'ours') { R.ours = !R.ours; draw(); } else if (k === 'more') { R.more[v] = 1; draw(); } else if (k === 'reset') { R.ch = ''; R.ours = false; R.sp = 'all'; draw(); } });
/* the card you tapped stays under your thumb: closing a long one from its foot brings its head back into view */
function keep(id, to) { const el = [...EL.querySelectorAll('.rv-g')].find(x => x.dataset.key === 'rv-' + id); if (!el) return; const r = el.getBoundingClientRect(); if (to || r.top < 0) el.scrollIntoView({ block: 'start', behavior: to ? 'smooth' : 'auto' }); }
