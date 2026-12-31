/* TheDesk · the pulse (v88): the public card in a few hundred bytes, for device alerts and widgets. Built from exactly what the public
   page shows (publicView: sealed picks stay sealed until 30 minutes before their games), posted to the chat worker's Push object, which
   turns what changed into alerts and serves it at /pulse (the iPhone widget, the pop-out, the overlay read that, not the 1.5 MB page).
   The key is an HMAC of the owner code (the code itself never leaves GitHub's secrets); no code set, no pulse. */
import { createHmac } from 'node:crypto';
import { cotdPick } from './cotd-pick.mjs';   /* (a copy of desk/cotd-pick.js, byte for byte: cotd1129_test checks) */
export const pushKey = code => createHmac('sha256', String(code)).update('thedesk-push-v1').digest('hex');
const amOf = dec => { const d = +dec; if (!isFinite(d) || d <= 1) return ''; const a = d >= 2 ? Math.round((d - 1) * 100) : Math.round(-100 / (d - 1)); return (a > 0 ? '+' : '−') + Math.abs(a).toLocaleString('en-US'); };
const res = x => x.push ? 'push' : x.hit === true ? 'win' : x.hit === false ? 'loss' : null;
const tms = v => { const t = typeof v === 'number' ? v : Date.parse(v || ''); return isFinite(t) ? t : null; };
export function pulseOf(V, now = Date.now()) {
  const F = V || {}, T = F.today || {}, R = F.record || {};
  const one = (x, i) => x.hidden ? { i, sp: x.sp, sealed: 1, start: x.start || '', opens: tms(x.unlockAt) || (tms(x.start) ? tms(x.start) - 30 * 60e3 : null) }
    : { i, sp: x.sp, pick: String(x.pick || (x.player ? `${x.player} ${x.thr != null ? x.thr + '+ ' : ''}${x.stat || ''}` : '')).trim().slice(0, 80), price: isFinite(+x.price) && +x.price ? +x.price : null, game: String(x.game || '').slice(0, 24), start: x.start || '', res: res(x), who: (x.calls || []).filter(c => c && c.with && c.v).map(c => String(c.v).slice(0, 24)).slice(0, 8) };
  const ls = (((F.founder || {}).tix) || []).slice(0, 4).map(t => ({ id: String(t.id || ''), name: String(t.name || 'LongShot').slice(0, 40), n: (t.legs || []).length, hit: (t.legs || []).filter(l => l.st === 'hit').length, res: t.res || 'open', odds: amOf(t.dec) }));
  const heirs = (F.characters || []).filter(c => c && c.kid && T.d && String(c.kid.born || '').slice(0, 10) === T.d).map(c => String(c.name)).slice(0, 5);
  return { v: 1, day: T.d || null, locked: tms(T.lockedAt) || (T.lockedAt ? 1 : null), beta: F.beta === true, rec: { w: R.w || 0, l: R.l || 0, pu: R.pu || 0, u: +(+R.u || 0).toFixed(2), first: R.first || null },
    ...(F.paused ? { paused: true, picks: [], props: [], ls: [], heirs: [] } : { picks: (T.picks || []).slice(0, 5).map(one), props: (T.props || []).slice(0, 3).map(one), ls, heirs }), ts: now };   /* Dec 31 · paused: no pick, so no alert */
}
let LAST = '';   /* the last pulse this run sent (the relay loop checks every 75 seconds; the worker also ignores a pulse it already has) */
export async function pulseSend(V, sig, now, deps, env) { const code = deps && 'pushCode' in deps ? deps.pushCode : String((env && env.CHAT_ADMIN_CODE) || '').trim(); if (!code || !V || !V.today || LAST === sig) return 0;
  const url = String((env && env.PUSH_URL) || 'https://thedesk-chat.ironsilkstrategies.workers.dev').replace(/\/$/, '') + '/push/pulse', F = (deps && deps.fetch) || fetch;
  try { const r = await F(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-push-key': pushKey(code), 'user-agent': 'thedesk-autopilot' }, body: JSON.stringify({ sig, pulse: pulseOf(V, now) }) });
    if (r.ok) { LAST = sig; return 1; } console.log('[autopilot] pulse: HTTP', r.status); } catch (e) { console.log('[autopilot] pulse:', String((e && e.message) || e).slice(0, 60)); } return 0; }
/* v3.5.42 · THE CHARACTER OF THE DAY's picks, for anyone with an account (Chris, Nov 29: "free for subscribers who sign up"). Who it is comes
   from what the public page shows, by the same rule the app runs (desk/cotd-pick.js); its picks come from the full page the phone handed over
   and go only to the chat worker, signed like the pulse. Never to the site: there they stay sealed until 30 minutes before each game. */
export function cotdOf(V, full) { const K = V && V.today ? cotdPick(V) : null; if (!K) return null; const c = ((full && full.characters) || []).find(x => x && x.v === K.c.v); if (!c) return null;
  const picks = (c.picks || []).filter(p => p && p.kind !== 'prop' && !p.hidden && p.pick).slice(0, 12).map(p => ({ sp: p.sp, game: String(p.game || '').slice(0, 24), pick: String(p.pick).slice(0, 80), price: isFinite(+p.price) && +p.price ? +p.price : null, p: isFinite(+p.p) ? +p.p : null, start: String(p.start || '').slice(0, 24) }));
  return picks.length ? { d: V.today.d, v: c.v, name: String(c.name || c.v).slice(0, 40), picks } : null; }
let LASTC = '';
export async function cotdSend(V, full, deps, env) { const code = deps && 'pushCode' in deps ? deps.pushCode : String((env && env.CHAT_ADMIN_CODE) || '').trim(); if (!code) return 0;
  const o = cotdOf(V, full); if (!o) return 0; const body = JSON.stringify(o); if (LASTC === body) return 0;
  const url = String((env && env.PUSH_URL) || 'https://thedesk-chat.ironsilkstrategies.workers.dev').replace(/\/$/, '') + '/acct/cotd/put', F = (deps && deps.fetch) || fetch;
  try { const r = await F(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-push-key': pushKey(code), 'user-agent': 'thedesk-autopilot' }, body });
    if (r.ok) { LASTC = body; return 1; } console.log('[autopilot] character of the day: HTTP', r.status); } catch (e) { console.log('[autopilot] character of the day:', String((e && e.message) || e).slice(0, 60)); } return 0; }
/* v3.5.42 · BACK A CHARACTER: every character's official game picks for the day (from the full page the phone handed over, with their grades)
   go to the chat worker, which stakes them in each character's book (chat/bank-lib.mjs). Signed like the pulse; never to the site. */
export function bankOf(full) { const d = full && full.today && full.today.d; if (!d) return null;
  const chars = ((full && full.characters) || []).map(c => ({ v: c.v, name: c.name, picks: (c.picks || []).filter(p => p && p.kind !== 'prop' && !p.hidden && p.pick).slice(0, 20).map(p => ({ sp: p.sp, game: String(p.game || '').slice(0, 24), pick: String(p.pick).slice(0, 80), price: isFinite(+p.price) && +p.price ? +p.price : null, p: isFinite(+p.p) ? +p.p : null, start: String(p.start || '').slice(0, 24), hit: p.hit === true ? true : p.hit === false ? false : null, push: !!p.push })) })).filter(c => c.v && c.picks.length);
  return chars.length ? { d, chars } : null; }
const LASTB = {};
export async function bankSend(full, deps, env) { const code = deps && 'pushCode' in deps ? deps.pushCode : String((env && env.CHAT_ADMIN_CODE) || '').trim(); if (!code) return 0;
  const o = bankOf(full); if (!o) return 0; const body = JSON.stringify(o); if (LASTB[o.d] === body) return 0;
  const url = String((env && env.PUSH_URL) || 'https://thedesk-chat.ironsilkstrategies.workers.dev').replace(/\/$/, '') + '/acct/bank/put', F = (deps && deps.fetch) || fetch;
  try { const r = await F(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-push-key': pushKey(code), 'user-agent': 'thedesk-autopilot' }, body });
    if (r.ok) { LASTB[o.d] = body; return 1; } console.log('[autopilot] character books: HTTP', r.status); } catch (e) { console.log('[autopilot] character books:', String((e && e.message) || e).slice(0, 60)); } return 0; }
/* v3.5.50 · THE MEMBERS' CARD (chat/card-lib.mjs): the page members get, from the full page the phone handed over (memberView in the worker:
   its open-beta form, nothing sealed, nothing more), to the chat worker, which gives each signed-in member their plan's part. Signed like the
   pulse; never to the site. Sent when it changes. */
let LASTK = '', HELD = null;
export async function cardSend(M, sig, deps, env) { const code = deps && 'pushCode' in deps ? deps.pushCode : String((env && env.CHAT_ADMIN_CODE) || '').trim(); if (!code || !M || !M.today || !M.today.d) return 0;
  if (LASTK === sig) return 0; const keep = ['today', 'parlay', 'vip', 'characters', 'board', 'founder', 'props', 'bloodlines', 'surgical', 'draft'], card = {}; for (const k of keep) if (M[k] != null) card[k] = M[k];
  const url = String((env && env.PUSH_URL) || 'https://thedesk-chat.ironsilkstrategies.workers.dev').replace(/\/$/, '') + '/acct/card/put', F = (deps && deps.fetch) || fetch;
  try { const r = await F(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-push-key': pushKey(code), 'user-agent': 'thedesk-autopilot' }, body: JSON.stringify({ sig, card }) });
    if (r.ok) { LASTK = sig; try { const j = await r.json(); HELD = Array.isArray(j && j.days) ? j.days : null; } catch (e) { HELD = null; } return 1; } console.log('[autopilot] members card: HTTP', r.status); } catch (e) { console.log('[autopilot] members card:', String((e && e.message) || e).slice(0, 60)); } return 0; }
/* Dec 25 · the app's Finals: the server keeps each finished day's board as the next card lands. The day before today, when it isn't among
   the days the server said it holds (its first day, or a card that never reached it), goes over once from the card this worker still has. */
export async function pastSend(full, d, deps, env) { const B = full && full.board, code = deps && 'pushCode' in deps ? deps.pushCode : String((env && env.CHAT_ADMIN_CODE) || '').trim();
  if (!code || !HELD || !B || !Array.isArray(B.games) || !B.games.length || !(B.d < d) || HELD.includes(B.d)) return 0;
  const url = String((env && env.PUSH_URL) || 'https://thedesk-chat.ironsilkstrategies.workers.dev').replace(/\/$/, '') + '/acct/card/put', F = (deps && deps.fetch) || fetch;
  try { const r = await F(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-push-key': pushKey(code), 'user-agent': 'thedesk-autopilot' }, body: JSON.stringify({ past: { until: d, board: B } }) });
    if (r.ok) { HELD.push(B.d); return 1; } console.log('[autopilot] yesterday’s calls: HTTP', r.status); } catch (e) { console.log('[autopilot] yesterday’s calls:', String((e && e.message) || e).slice(0, 60)); } return 0; }
