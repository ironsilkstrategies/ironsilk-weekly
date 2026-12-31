/* made by gamecast-app.mjs from gcgo.js, which the machine or its share kit loads. Change that one, then run the script again. */
/* TheDesk · every score opens its Gamecast (public app v144).
   Dec 24, 7:54 PM, Chris, with a LongShot's live legs and the football Gamecast side by side: "make it where we can access the gamecast
   anywhere we can see a score on the public app…. (Basketball)".
   One place decides what a score does: a game that has started and has ESPN's id opens its Gamecast (every sport the scores cover, basketball
   first in line); one without stays plain text, so there's never a tap that goes nowhere. The whole leg is the target, not only the small
   print, and a button, link or fold already on the row keeps its own tap. A leg opened off a ticket brings the ticket along: its other games
   sit first in the strip up top, and its picks on the game ride on the field, court or ice. Back returns to the same spot on the page.
   The Gamecast's own room (viewGc and its helpers) moved here from app.js to keep that file under its budget.
   v150 · Dec 25, Chris: "How do I get to the 3d predicted scores gamecast feature … I can't find it", then "Add the 3D button". Every game
   card gets one button (g3Btn): before the start it opens the room on the characters' predictions (pre3d.js: the 3D box scores for
   basketball, everyone's final on the home field or ice for the rest), once it's on it opens the 3D gamecast. The room finds the game by
   its teams and day until ESPN's id is in, and says plainly when a view is for members or the calls aren't in yet. */
import { CARD, entitled } from './member.js?v=10';
import { snipersOf, withLanes } from './marks.js?v=1';
import { LINES_OFF, LOGOS_OFF } from './clean.js?v=1';
import { PLAIN, PAUSED } from './gates.js?v=1';
import * as CALLS from './calls.js?v=1';
const GC_SP = { nfl: 1, ncaaf: 1, nba: 1, ncaab: 1, nhl: 1, mlb: 1 };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* "nba:401909320" for a game with a Gamecast, '' for one without */
export const gcKey = (sp, lv) => (lv && lv.id && lv.state !== 'pre' && GC_SP[sp] && /^\d+$/.test(String(lv.id)) ? `${sp}:${lv.id}` : '');
/* the attributes that make a score a way in; pick: the leg it sits on */
export const gcAttr = (sp, lv, pick) => { const k = gcKey(sp, lv); return k ? ` role="button" tabindex="0" data-go="gc=${k}"${pick ? ` data-pk="${esc(pick)}"` : ''} title="Open the Gamecast"` : ''; };
export const gcSpan = (sp, lv, cls, html, pick) => { const a = gcAttr(sp, lv, pick); return `<span class="${cls}${a ? ' gcgo' : ''}"${a}>${html}</span>`; };

/* ── v150 · one button on every game card ── */
const EMO = { nfl: '🏈', ncaaf: '🏈', nba: '🏀', ncaab: '🏀', nhl: '🏒', mlb: '⚾' }, HOOPS = { nba: 1, ncaab: 1 }, ymdOf = t => (t ? A.deskDay(t).replace(/-/g, '') : '');
/* the way into a game that hasn't started: its teams and its day ("nba:SA@NY_20261225"), since its ESPN id may not be loaded yet */
export const g3Go = (sp, game, d) => `gc=${sp}:${game}_${d}`;
/* g: a Slate game ({ sp, t, a: { ab }, h: { ab }, b: its board }), L: its live score. Its words say what's behind it right now */
export function g3Btn(g, L) {
  if (!GC_SP[g.sp]) return ''; const on = L && L.id && L.state !== 'pre', cb = CALLS.boardOn(ymdOf(g.t)), cg = cb && cb.games.find(x => x.sp === g.sp && same2(g.sp, x.game, `${g.a.ab}@${g.h.ab}`)), n = g.b && g.b.sc ? Object.keys(g.b.sc).length : cg ? Object.keys(cg.sc).length : 0, tag = g.sp === 'mlb' ? '' : '<i class="g3b">3D</i>';
  if (L && L.state !== 'pre' && !on) return '';
  if (PLAIN && !on && !n) return '';
  if (g.sp === 'mlb' && !on && !n) return '';   /* baseball has no 3D park: before the first pitch there's a button only when there are finals to show */
  const t = on ? `📺 Gamecast${L.state === 'in' ? ' · live' : ' · every play'}` : HOOPS[g.sp] && n && (cg ? cg.box : g.b.pb) ? `${EMO[g.sp]} ${n} predicted box scores` : n ? `${EMO[g.sp]} ${n} predicted finals` : `${EMO[g.sp]} Game preview`;
  return `<button type="button" class="g-gc${on && L.state === 'in' ? ' live' : on ? '' : ' g3p'}" data-go="${esc(on ? `gc=${g.sp}:${L.id}` : g3Go(g.sp, `${g.a.ab}@${g.h.ab}`, ymdOf(g.t)))}">${tag}${t}</button>`; }
/* "nba:401909320" or "nba:SA@NY_20261225" → the room's game (null when it's neither) */
export function gcParse(x) { let t = String(x || ''); try { t = decodeURIComponent(t); } catch (e) { } const i = t.indexOf(':'), sp = t.slice(0, i), r = t.slice(i + 1); if (i < 1 || !GC_SP[sp]) return null;
  if (/^\d+$/.test(r)) return { sp, id: r }; const m = r.match(/^([^\s@_<>"]{1,8}@[^\s@_<>"]{1,8})_(\d{8})$/); return m ? { sp, id: '', g: m[1], d: m[2] } : null; }
export const gcHash = g => `gc=${g.sp}:${g.g ? `${g.g}_${g.d}` : g.id}`;

/* ── the tap ── */
const ROW = '.fl,.leg,.sw-lane,.sw-hwl,.wf-score', OWN = 'a,button,input,select,textarea,summary,label,[data-act],[data-go],[contenteditable]';
const TICKET = '.founder,.mytk,.rtk,.sw-card,.sw-hw,.tix';
/* a tap anywhere on a leg that shows a score, when nothing on the leg has a tap of its own there */
export function gcRow(t) { if (!t || !t.closest || t.closest(OWN)) return null; const r = t.closest(ROW); if (!r) return null;
  const L = [...r.querySelectorAll('.gcgo')]; if (!L.length || L.some(x => x.dataset.go !== L[0].dataset.go)) return null;
  try { const s = getSelection(); if (s && !s.isCollapsed && r.contains(s.anchorNode)) return null; } catch (e) { } return L[0]; }
/* what comes along: the ticket the leg is on (a list of singles isn't a ticket) */
export function ticketOf(el) { const T = el.closest(TICKET); if (!T || (T.classList.contains('tix') && !T.querySelector('.tix-h'))) return null;
  const L = [...T.querySelectorAll('.gcgo')].map(x => ({ k: x.dataset.go.slice(3), pk: x.dataset.pk || '' })); return L.length ? L : null; }
const same = (a, b) => String(a).replace(/−/g, '-').replace(/\s+/g, ' ').trim().toUpperCase() === String(b).replace(/−/g, '-').replace(/\s+/g, ' ').trim().toUpperCase();

const NAME = { today: 'Today', slate: 'the Slate', props: 'Props', cast: 'the Cast', longshots: 'LongShots', challenges: 'Challenges', leagues: 'Leagues', tix: 'My tickets', sweat: 'the Sweat Board', live: 'Live', receipts: 'Every result', me: 'your account', chat: 'Chat', lounge: 'the lounge', bank: 'Back a Character', u: 'the record' };

/* ── the room: A is what app.js hands over ({ S, $, go, boardOf, boardPicksHtml, BF0, and since v150 the names and feeds the predictions read }) ── */
let A = null, GCM = null, ON = '';
export function gcInit(api) { A = api;
  document.addEventListener('keydown', e => { const b = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.gcgo'); if (b && b === e.target) { e.preventDefault(); b.click(); } }); }
/* remembered at the tap: the ticket, and which score was tapped (Back lands on it even if the page redrew) */
let MARK = null;
export function gcMark(el) { if (!/^gc=/.test(el.dataset.go || '')) return; const v = el.closest('[id^="v-"]'); A.S.gcSide = el.dataset.side || ''; A.S.gcTk = ticketOf(el);
  MARK = v ? { v: v.id, go: el.dataset.go, i: [...v.querySelectorAll(`[data-go="${el.dataset.go}"]`)].indexOf(el), top: el.getBoundingClientRect().top } : null; }
/* called before the tab changes: keeps the place on the way in, says whether this is the way back out */
export function gcMove(tab, push) { const S = A.S;
  if (tab === 'gc' && S.tab !== 'gc') { S.gcFrom = push ? S.tab : ''; S.gcY = push ? window.scrollY || 0 : 0; if (!push || !MARK) { S.gcTk = null; MARK = null; } return false; }
  if (S.tab !== 'gc' || tab === 'gc') return false;
  if (GCM) GCM.unmount(); ON = ''; const back = !push && tab === S.gcFrom && S.gcY > 0; if (!back) MARK = null; return back; }
export function gcPlace() { const S = A.S; let y = S.gcY || 0; const M = MARK, v = M && document.getElementById(M.v), el = v && !v.hidden && v.querySelectorAll(`[data-go="${M.go}"]`)[M.i];
  if (el) { const r = el.getBoundingClientRect(); if (r.height) y = (window.scrollY || 0) + r.top - M.top; }
  try { window.scrollTo({ top: Math.max(0, y), behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); } }

/* the game's own entry on the Slate: its ESPN id rides on the live scores. A game opened off its card is looked up by its teams and day */
const flip = x => String(x).split('@').reverse().join('@'), byKey = (g, k) => { const S = A.S, L = S.liveD[`${g.sp}|${k}#${g.d}`] || S.live[`${g.sp}|${k}`]; return L && (L.ymd === g.d || Math.abs(+L.ymd - +g.d) === 1 && ymdOf(L.t) === g.d) ? [`${g.sp}|${k}`, L] : null; };
const rowOf = g => { if (g.g) return byKey(g, g.g) || byKey(g, flip(g.g)); const S = A.S, hit = o => Object.keys(o || {}).find(x => x.startsWith(g.sp + '|') && String((o[x] || {}).id) === String(g.id)); const k = hit(S.live); if (k) return [k, S.live[k]]; const d = hit(S.liveD); return d ? [d.replace(/#\d+$/, ''), S.liveD[d]] : null; };
const gcGame = g => { const r = rowOf(g); return r ? r[0].slice(g.sp.length + 1) : g.g || ''; };
const same2 = (sp, x, y) => { const [a, b] = String(x).split('@'), [c, d] = String(y).split('@'); return A.bKey(sp, a, b) === A.bKey(sp, c, d); };
/* the desk's board for this game: the same teams on the same day (either way round: ESPN re-files some neutral-site games) */
const again = () => { if (GCM && GCM.refresh) GCM.refresh(); };
const onBoard = g => { const gm = gcGame(g), r = rowOf(g), d = g.d || (r && ymdOf(r[1].t)) || (r && r[1].ymd) || '', B = CALLS.boardOn(d, again) || A.boardOf(); if (!B || !gm) return [B, null];
  const L = (B.games || []).filter(x => x.sp === g.sp && (same2(g.sp, x.game, gm) || same2(g.sp, x.game, flip(gm)))); return [B, L.find(x => d && String(x.day).replace(/-/g, '') === d) || (d ? null : L[0]) || null]; };
function gcPicks(g) { const [B, b] = onBoard(g); if (!b) return ''; const h = A.boardPicksHtml(b, { ...A.BF0 }, B.heavy || -500, true); return h ? `<h2 class="h2 gc-h">The desk’s picks on this game</h2>${h}` : ''; }
function gcBack() { if (A.S.gcFrom) history.back(); else A.go('slate', true); }
/* the picks tracked live on the field: the ticket's own on this game first, then the desk's */
export function gcPk(g) { const [B, b] = onBoard(g), out = b ? (b.picks || []).map(p => ({ pick: p.pick, by: (p.by || []).map(n => ((B.cast || {})[n] || {}).name || n) })) : [], top = [];
  for (const l of A.S.gcTk || []) { if (l.k !== `${g.sp}:${g.id || ((rowOf(g) || [])[1] || {}).id}` || !l.pk || top.some(x => same(x.pick, l.pk))) continue; const i = out.findIndex(x => same(x.pick, l.pk)), d = i < 0 ? { pick: l.pk, by: [] } : out.splice(i, 1)[0]; top.push({ pick: d.pick, by: ['🎟 This ticket', ...d.by] }); }
  return [...top, ...out]; }
/* ── v150 · what the characters called on this game, for the room's predicted sides (pre3d.js) ── */
const kidOf = v => (((A.S.feed && A.S.feed.characters) || []).find(c => c.v === v) || {}).kid;
const btn = (go, t, ln) => `<button type="button" class="g3-btn${ln ? ' ln' : ''}" data-go="${go}">${t}</button>`;
/* why there are no calls to show, in plain words */
function whyNot(g, B, b, st) { const me = A.me(), F = A.S.feed || {}, sp = g.sp, what = HOOPS[sp] ? 'every character’s predicted final and its 3D box score' : 'every character’s predicted final';
  if (b && b.sc) return null;
  if (PAUSED) return st === 'post' ? { h: 'No character called a final on this game', p: 'The other side has the whole game, play by play.' } : { h: 'The predictions open at the final', p: `Once this game is over, ${what} is here for everyone, with its story of the game.` };
  if (B) { const M = F.member; if (M && !M.all && !(M.sp || []).includes(sp)) return { h: 'Your league pass doesn’t cover this one', p: `Your pass opens its own league. The Monthly and Yearly plans show ${what} in every league.`, b: btn('join', 'See the plans') };
    if (st && st !== 'pre') return { h: 'No character called a final on this game', p: 'The Live side has the whole game in 3D.' };
    return { h: 'The characters haven’t posted scores for this game yet', p: 'Their finals land here as soon as they call it, usually the morning of the game.' }; }
  if (me && me.owner) return { h: 'Owner view: today’s full card hasn’t reached the app yet', p: `${CARD.why === 'err' ? 'The members’ card server didn’t answer. ' : ''}Open the machine and tap Publish, and the characters’ finals show here. This checks again every minute.` };
  if (me && entitled(me)) return { h: 'Today’s members’ card isn’t in yet', p: 'The characters’ finals show here as soon as the desk posts it.' };
  if (F.beta !== false && !B) return { h: 'The characters haven’t posted scores yet', p: 'Their finals land here once the desk posts the day’s card.' };
  return { h: 'The characters’ calls on this game are for members', p: `Members see ${what} here. The Live side, with the 3D gamecast, is free for everyone.`, b: btn('join', 'See the plans') + (me ? '' : btn('me', 'Sign in', 1)) }; }
function gcPred(g) { const S = A.S, r = rowOf(g), gm = gcGame(g); if (!gm) return null; const [B, b] = onBoard(g), sp = g.sp, [ga, gh] = gm.split('@'), k = A.bKey(sp, ga, gh), d = g.d || (r && (ymdOf(r[1].t) || r[1].ymd)) || '';
  if (!(b && b.sc) && d && d < ymdOf(Date.now())) return null;   /* an earlier day's game with no calls on hand: the room is the gamecast alone */
  /* the sheet's own row for it: names, the line, the sheet's projection */
  let sg = null, sf = 0; for (const D of (S.slate && S.slate.days) || []) if (!d || D.d.replace(/-/g, '') === d) for (const x of D.games) { if (x.sp !== sp) continue; if (A.bKey(sp, x.a.ab, x.h.ab) === k) sg = x; else if (A.bKey(sp, x.h.ab, x.a.ab) === k) { sg = x; sf = 1; } }
  const fl = b && !same2(sp, b.game, gm), pair = L => (fl ? [L[1], L[0]] : [L[0], L[1]]), side = (ab, i) => { const x = sg && (sf ? (i ? sg.a : sg.h) : i ? sg.h : sg.a); return { ab, nick: (x && x.nick) || A.teamName(sp, ab) || ab }; };
  const cast = v => (B && B.past ? CALLS.who(v) : A.castOf(v)), props = {}, T = [ga, gh].map(x => A.ab(sp, x));
  if (b && b.pb) for (const p of A.propsAll()) { if (p.sp !== sp || !p.player || (p.team && !T.includes(A.ab(sp, p.team)))) continue; for (const c of p.by || []) (props[c.v] = props[c.v] || []).push({ player: p.player, k: p.k, thr: p.thr, side: p.side, p: c.p }); }
  const SN = snipersOf(S.feed), calls = {}; for (const m of ['ml', 'spread', 'total']) for (const c of (b && b.calls && b.calls[m]) || []) (calls[c.v] = calls[c.v] || []).push({ m, s: c.s, r: c.r, pick: c.pick, price: c.price, p: c.p, hit: c.hit, q: c.q || b.fx ? A.voice(c.v, { sp, game: b.game, pick: c.pick, price: c.price, note: c.q || '', gf: b.fx || '' }, 0) : '' });
  const chars = Object.entries((b && b.sc) || {}).filter(([, x]) => Array.isArray(x) && isFinite(+x[0]) && isFinite(+x[1])).map(([v, x]) => { const c = cast(v), k2 = kidOf(v); return { v, name: c.name, color: c.color, chip: ((B.cast || {})[v] || {}).chip, ...(k2 ? { kid: k2 } : {}), sc: pair(x).map(Number), ...(B.past ? { say: CALLS.tale(b, v, B.cast) } : {}), calls: withLanes(sp, v, calls[v], SN) }; })
    .sort((x, y) => (y.v === 'Sim') - (x.v === 'Sim') || x.name.localeCompare(y.name));
  if (b && B.past) CALLS.box(d, b, again); let base = b && b.pb; if (base && fl) base = { ...base, a: base.h, h: base.a, ...(base.dog ? { dog: base.dog === 'a' ? 'h' : 'a' } : {}) };
  const ln = LINES_OFF ? null : (sg && sg.ln) || A.lnFromBoard(b), read = !LINES_OFF && sg && sg.read && isFinite(+sg.read.a) ? (sf ? { a: sg.read.h, h: sg.read.a } : sg.read) : null, msg = whyNot(g, B, b, r ? r[1].state : '');
  return { sp, key: `${ga}${gh}${d}`, a: side(ga, 0), h: side(gh, 1), t: (sg && sg.t) || (b && Date.parse(b.start)) || (r && r[1].t) || 0, state: r ? r[1].state : '', chars, base: base || null, props, ln, read, msg, cast: v => cast(v).name, sig: [chars.length, base ? 1 : 0, ln ? `${ln.fav}${ln.line}/${ln.tot}` : '', msg ? msg.h : '', B && B.at, S.feed && S.feed.generated].join('|') }; }
/* ESPN's id for a game opened by its teams and day: its league's scoreboard is pulled when it isn't in yet (a game just after midnight is
   filed under the day before) */
async function gcId(g) { if (g.id) return g.id; let r = rowOf(g); if (!r) { await A.scores([g.sp], g.d); r = rowOf(g); } return r && r[1].id ? String(r[1].id) : ''; }

/* the games across the top: the ticket's others (any sport), then this league's today */
export function gcOthers(g) { const S = A.S, me = rowOf(g), ymd = me && me[1].ymd, seen = new Set(), out = [];
  for (const l of S.gcTk || []) { if (seen.has(l.k)) continue; const [sp, id] = l.k.split(':'), r = rowOf({ sp, id }); if (r) { seen.add(l.k); out.push({ ...r[1], id, g: r[0].slice(sp.length + 1), tk: 1 }); } }
  if (out.length === 1) { delete out[0].tk; }   /* the ticket's only game: nothing to hop between, so no ticket mark */
  for (const [k, r] of Object.entries(S.live || {})) if (k.startsWith(g.sp + '|') && r.id && (!me || r.ymd === ymd) && !seen.has(g.sp + ':' + r.id)) out.push({ ...r, id: String(r.id), g: k.slice(g.sp.length + 1) });
  return out; }
function swap(id) { const S = A.S, t = (S.gcTk || []).find(l => l.k.split(':')[1] === String(id)), sp = t ? t.k.split(':')[0] : S.gc.sp; S.gc = { sp, id: String(id) }; history.replaceState(null, '', `#gc=${sp}:${id}`); window.scrollTo(0, 0); viewGc(); }
export async function viewGc() {
  const S = A.S, el = A.$('#v-gc'), g = S.gc; if (!g) return; const key = gcHash(g); if (ON === key && el.querySelector('.gc-top')) { if (GCM && GCM.refresh) GCM.refresh(); return; }
  if (!GCM) { el.innerHTML = '<div class="shimmer"></div>'; try { GCM = await (LOGOS_OFF ? import('./gamecast-app.js?v=1') : import('./gamecast.js?v=9')); } catch (e) { el.innerHTML = '<div class="paper blank"><b>Gamecast didn’t load</b><p>Check your connection, then <button type="button" class="link" data-go="slate">go back to the Slate</button>.</p></div>'; return; } }
  if (S.tab !== 'gc' || S.gc !== g) return; ON = key;
  GCM.mount(el, { sp: g.sp, id: g.id, idOf: () => gcId(g), pred: () => gcPred(g), from: NAME[S.gcFrom] || '', side: S.gcSide || '', back: gcBack, picksHtml: () => gcPicks(g), picks: () => gcPk(g), others: () => gcOthers(g), swap }); }
