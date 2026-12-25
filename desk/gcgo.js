/* TheDesk · every score opens its Gamecast (public app v144).
   Dec 24, 7:54 PM, Chris, with a LongShot's live legs and the football Gamecast side by side: "make it where we can access the gamecast
   anywhere we can see a score on the public app…. (Basketball)".
   One place decides what a score does: a game that has started and has ESPN's id opens its Gamecast (every sport the scores cover, basketball
   first in line); one without stays plain text, so there's never a tap that goes nowhere. The whole leg is the target, not only the small
   print, and a button, link or fold already on the row keeps its own tap. A leg opened off a ticket brings the ticket along: its other games
   sit first in the strip up top, and its picks on the game ride on the field, court or ice. Back returns to the same spot on the page.
   The Gamecast's own room (viewGc and its helpers) moved here from app.js to keep that file under its budget. */
const GC_SP = { nfl: 1, ncaaf: 1, nba: 1, ncaab: 1, nhl: 1, mlb: 1 };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* "nba:401909320" for a game with a Gamecast, '' for one without */
export const gcKey = (sp, lv) => (lv && lv.id && lv.state !== 'pre' && GC_SP[sp] && /^\d+$/.test(String(lv.id)) ? `${sp}:${lv.id}` : '');
/* the attributes that make a score a way in; pick: the leg it sits on */
export const gcAttr = (sp, lv, pick) => { const k = gcKey(sp, lv); return k ? ` role="button" tabindex="0" data-go="gc=${k}"${pick ? ` data-pk="${esc(pick)}"` : ''} title="Open the Gamecast"` : ''; };
export const gcSpan = (sp, lv, cls, html, pick) => { const a = gcAttr(sp, lv, pick); return `<span class="${cls}${a ? ' gcgo' : ''}"${a}>${html}</span>`; };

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

/* ── the room: A is what app.js hands over ({ S, $, go, boardOf, boardPicksHtml, BF0 }) ── */
let A = null, GCM = null, ON = '';
export function gcInit(api) { A = api;
  document.addEventListener('keydown', e => { const b = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.gcgo'); if (b && b === e.target) { e.preventDefault(); b.click(); } }); }
/* remembered at the tap: the ticket, and which score was tapped (Back lands on it even if the page redrew) */
let MARK = null;
export function gcMark(el) { if (!/^gc=/.test(el.dataset.go || '')) return; const v = el.closest('[id^="v-"]'); A.S.gcTk = ticketOf(el);
  MARK = v ? { v: v.id, go: el.dataset.go, i: [...v.querySelectorAll(`[data-go="${el.dataset.go}"]`)].indexOf(el), top: el.getBoundingClientRect().top } : null; }
/* called before the tab changes: keeps the place on the way in, says whether this is the way back out */
export function gcMove(tab, push) { const S = A.S;
  if (tab === 'gc' && S.tab !== 'gc') { S.gcFrom = push ? S.tab : ''; S.gcY = push ? window.scrollY || 0 : 0; if (!push || !MARK) { S.gcTk = null; MARK = null; } return false; }
  if (S.tab !== 'gc' || tab === 'gc') return false;
  if (GCM) GCM.unmount(); ON = ''; const back = !push && tab === S.gcFrom && S.gcY > 0; if (!back) MARK = null; return back; }
export function gcPlace() { const S = A.S; let y = S.gcY || 0; const M = MARK, v = M && document.getElementById(M.v), el = v && !v.hidden && v.querySelectorAll(`[data-go="${M.go}"]`)[M.i];
  if (el) { const r = el.getBoundingClientRect(); if (r.height) y = (window.scrollY || 0) + r.top - M.top; }
  try { window.scrollTo({ top: Math.max(0, y), behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); } }

/* the game's own entry on the Slate: its ESPN id rides on the live scores */
const rowOf = g => { const S = A.S, hit = o => Object.keys(o || {}).find(x => x.startsWith(g.sp + '|') && String((o[x] || {}).id) === String(g.id)); const k = hit(S.live); if (k) return [k, S.live[k]]; const d = hit(S.liveD); return d ? [d.replace(/#\d+$/, ''), S.liveD[d]] : null; };
const gcGame = g => { const r = rowOf(g); return r ? r[0].slice(g.sp.length + 1) : ''; };
const onBoard = g => { const B = A.boardOf(), gm = gcGame(g); return [B, B && gm ? (B.games || []).find(x => x.sp === g.sp && x.game === gm) : null]; };
function gcPicks(g) { const [B, b] = onBoard(g); if (!b) return ''; const h = A.boardPicksHtml(b, { ...A.BF0 }, B.heavy || -500, true); return h ? `<h2 class="h2 gc-h">The desk’s picks on this game</h2>${h}` : ''; }
function gcBack() { if (A.S.gcFrom) history.back(); else A.go('slate', true); }
/* the picks tracked live on the field: the ticket's own on this game first, then the desk's */
export function gcPk(g) { const [B, b] = onBoard(g), out = b ? (b.picks || []).map(p => ({ pick: p.pick, by: (p.by || []).map(n => ((B.cast || {})[n] || {}).name || n) })) : [], top = [];
  for (const l of A.S.gcTk || []) { if (l.k !== `${g.sp}:${g.id}` || !l.pk || top.some(x => same(x.pick, l.pk))) continue; const i = out.findIndex(x => same(x.pick, l.pk)), d = i < 0 ? { pick: l.pk, by: [] } : out.splice(i, 1)[0]; top.push({ pick: d.pick, by: ['🎟 This ticket', ...d.by] }); }
  return [...top, ...out]; }
/* the games across the top: the ticket's others (any sport), then this league's today */
export function gcOthers(g) { const S = A.S, me = rowOf(g), ymd = me && me[1].ymd, seen = new Set(), out = [];
  for (const l of S.gcTk || []) { if (seen.has(l.k)) continue; const [sp, id] = l.k.split(':'), r = rowOf({ sp, id }); if (r) { seen.add(l.k); out.push({ ...r[1], id, g: r[0].slice(sp.length + 1), tk: 1 }); } }
  if (out.length === 1) { delete out[0].tk; }   /* the ticket's only game: nothing to hop between, so no ticket mark */
  for (const [k, r] of Object.entries(S.live || {})) if (k.startsWith(g.sp + '|') && r.id && (!me || r.ymd === ymd) && !seen.has(g.sp + ':' + r.id)) out.push({ ...r, id: String(r.id), g: k.slice(g.sp.length + 1) });
  return out; }
function swap(id) { const S = A.S, t = (S.gcTk || []).find(l => l.k.split(':')[1] === String(id)), sp = t ? t.k.split(':')[0] : S.gc.sp; S.gc = { sp, id: String(id) }; history.replaceState(null, '', `#gc=${sp}:${id}`); window.scrollTo(0, 0); viewGc(); }
export async function viewGc() {
  const S = A.S, el = A.$('#v-gc'), g = S.gc; if (!g) return; const key = g.sp + ':' + g.id; if (ON === key && el.querySelector('.gc-top')) return;
  if (!GCM) { el.innerHTML = '<div class="shimmer"></div>'; try { GCM = await import('./gamecast.js?v=7'); } catch (e) { el.innerHTML = '<div class="paper blank"><b>Gamecast didn’t load</b><p>Check your connection, then <button type="button" class="link" data-go="slate">go back to the Slate</button>.</p></div>'; return; } }
  if (S.tab !== 'gc' || S.gc !== g) return; ON = key;
  GCM.mount(el, { sp: g.sp, id: g.id, from: NAME[S.gcFrom] || '', back: gcBack, picksHtml: () => gcPicks(g), picks: () => gcPk(g), others: () => gcOthers(g), swap }); }
