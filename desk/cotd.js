/* TheDesk · the Character of the Day card (v94, Nov 29). Chris: "create the character of the day to tail for the public page… The character
   of the day's picks are free for subscribers who sign up". Who it is: cotd-pick.js. Its official picks show to anyone with an account (free):
   from the page while it carries them, from the chat worker once they're sealed (after the beta, until 30 minutes before each game). Tail it:
   copy the picks for your book, or track them as a ticket. A game that has started or finished shows to everyone, like the rest of the page. */
import { cotdPick } from './cotd-pick.js?v=2';
let PRIV = null, BUSY = 0;
const pct = x => Math.round(+x * 100);
const shown = (p, inn) => !!p && !p.hidden && (inn || p.hit != null || p.push || (Date.parse(p.start || '') || Infinity) <= Date.now());
async function load(A, d, v) { BUSY = Date.now(); try { const P = A.acctPass(); if (!P) return; const j = await A.acctApi('/acct/cotd', { token: P.token });
  if (j && j.d === d && j.v === v && Array.isArray(j.picks)) { PRIV = { d, v, picks: j.picks }; A.render(); } } catch (e) { } }
/* the picks a signed-in member can see right now: the page's own, or the worker's copy of a sealed one */
function mine(F, K, A) { const d = F.today.d, inn = !!A.acctPass(), G = (K.c.picks || []).filter(p => p && p.kind !== 'prop'), pv = PRIV && PRIV.d === d && PRIV.v === K.c.v ? PRIV.picks : null;
  return G.map((p, i) => shown(p, inn) ? p : inn && pv ? pv.find(x => x && x.sp === p.sp && String(x.start || '') === String(p.start || '')) || pv[i] || null : null); }
export function cotdHtml(F, A) { const K = F && F.today ? cotdPick(F) : null; if (!K) return '';
  const c = K.c, d = F.today.d, inn = !!A.acctPass(), G = (c.picks || []).filter(p => p && p.kind !== 'prop'), M = mine(F, K, A), wk = K.wk || { w: 0, l: 0, u: 0 };
  if (inn && G.some((p, i) => !M[i]) && Date.now() - BUSY > 60e3) load(A, d, c.v);
  const rows = G.map((p, i) => M[i] ? A.legRow({ ...M[i], hit: M[i].hit == null ? null : M[i].hit }) : `<div class="leg"><div class="li"><span class="mk h">🔒</span><span class="pk">Official pick ${i + 1}<small>${A.esc([A.LEAGUE[p.sp], p.start ? A.clock(p.start) : ''].filter(Boolean).join(' · '))}</small></span><span class="u">${inn ? 'Opening…' : 'Free with an account'}</span></div></div>`).join('');
  const open = M.filter(Boolean).length, why = `This week on its official picks: <b>${wk.w}–${wk.l}${wk.br != null ? `</b>, its D$ book <b>${A.signed(wk.br, 1)}%` : `, ${A.signed(wk.u, 1)}u`}</b>${K.cf != null ? ` · <b>${pct(K.cf)}%</b> sure on today’s` : ''} · ${G.length} official pick${G.length === 1 ? '' : 's'} today.`;
  const cta = !inn ? `<div class="chd-cta"><p>Its picks are free with a TheDesk account. No card, no catch: sign up and they open here.</p><button type="button" class="btn foil" data-act="cotdjoin">Create a free account</button></div>`
    : open ? `<div class="chd-cta"><button type="button" class="btn foil" data-act="cotdtrack">＋ Track them</button><button type="button" class="btn line" data-act="cotdcopy">📋 Copy picks</button></div>` : '';
  return `<h2 class="h2">Character of the Day</h2><section class="chd" style="--cc:${A.okColor(c.color)}" aria-label="Character of the Day: ${A.esc(c.name)}"><div class="chd-h">${A.insignia(c, 1)}<div><h3>${A.esc(c.name)}</h3>${A.cTitle(c) ? `<p class="chd-t">${A.esc(A.cTitle(c))}</p>` : ''}</div><button type="button" class="link chd-see" data-act="cotdsee">Profile</button></div>
    <p class="chd-why">The hottest hand on today’s slate. ${why}</p><div class="paper tix">${rows}</div>${cta}</section>`; }
export function cotdAct(act, F, A) { const K = F && F.today ? cotdPick(F) : null; if (!K) return;
  if (act === 'cotdjoin') { A.go('me'); return; } if (act === 'cotdsee') { A.see(K.c.v); return; }
  const P = mine(F, K, A).filter(Boolean); if (!P.length) { A.toast('Sign in and its picks open here'); return; }
  if (act === 'cotdcopy') A.copyText([`TheDesk · Character of the Day: ${K.c.name} (${F.today.d})`, ...P.map((p, i) => `${i + 1}. ${p.pick}${p.price != null && p.price !== '' ? ' ' + A.odds(+p.price) : ''} · ${A.LEAGUE[p.sp] || ''}${p.game ? ' ' + p.game : ''}`), 'Graded at the final on ironsilkweekly.com/desk · 21+ · 1-800-MY-RESET'].join('\n'), 'Picks copied: paste them into your book');
  else if (act === 'cotdtrack') A.tkSave({ id: A.tid(), ts: Date.now(), title: `${K.c.name}, Character of the Day`, legs: P.map(p => ({ src: 'pick', sp: p.sp, game: p.game || '', pick: p.pick, price: p.price != null && p.price !== '' ? +p.price : null, start: p.start || '' })) }, 'Tracking them: see Your tickets'); }
export const cotdOf = cotdPick;
