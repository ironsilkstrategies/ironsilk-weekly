/* TheDesk · Back a Character (v95, Nov 29). Chris: "a feature for paid subscriptions that let you give a character D$1000 and you get to watch
   his bankroll and how he spends it per day so you can tail characters that way as well". Every character runs a standard book (the chat
   worker's, chat/bank-lib.mjs): D$1,000 staked on its official game picks only, sized by how sure it is, graded at the final. A member puts
   D$1,000 behind one and it rides that book; anyone can watch the books (today's open bets name their picks to members, or once their games
   start). Play money: D$ never cash out. Lazy: loaded when the room opens. */
import { isCopy, softHtml } from './clean.js?v=1';
let ST = { j: null, at: 0, busy: false, err: '', open: '' };
const D$ = n => 'D$' + Math.round(+n || 0).toLocaleString('en-US');
const pct = n => (n >= 0 ? '+' : '−') + Math.abs(+n || 0).toFixed(1) + '%';
async function load(A) { if (ST.busy) return; ST.busy = true; try { const P = A.acctPass(); if (P) { ST.j = await A.acctApi('/acct/bank', { token: P.token }); ST.err = ''; } } catch (e) { ST.err = e.message || 'Can’t reach the desk right now'; }
  ST.at = Date.now(); ST.busy = false; if (A.tab() === 'bank') A.render(); }
/* the book's line, along the foot of its rail: its closing bankroll day by day (the latest 30), the dashes at the D$1,000 it opened with */
function spark(days) { const P = [1000, ...days.slice(-30).map(x => +x.close || 0)]; if (P.length < 3) return ''; const lo = Math.min(...P), hi = Math.max(...P), sp = hi - lo || 1, X = i => (i / (P.length - 1)) * 100, Y = v => 22 - ((v - lo) / sp) * 20;
  return `<svg class="bk-sp" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="100" y1="${Y(1000).toFixed(2)}" y2="${Y(1000).toFixed(2)}" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/><polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="${P.map((v, i) => X(i).toFixed(2) + ',' + Y(v).toFixed(2)).join(' ')}"/></svg>`; }
function betRow(y, A) { const st = y.res === 'win' ? 'w' : y.res === 'loss' ? 'l' : y.res === 'push' ? 'p' : '';
  const what = y.sealed ? `Sealed pick<small>${A.esc([A.LEAGUE[y.sp], y.start ? 'opens ' + A.clock(Date.parse(y.start) - 30 * 60e3) : 'members see it now'].filter(Boolean).join(' · '))}</small>`
    : `${A.esc(y.pick)} ${A.esc(A.odds(y.price))}<small>${A.esc([A.LEAGUE[y.sp], y.game ? y.game.replace('@', ' at ') : '', y.p != null ? Math.round(y.p * 100) + '% sure' : ''].filter(Boolean).join(' · '))}</small>`;
  return `<div class="leg"><div class="li"><span class="mk ${st || (y.sealed ? 'h' : '')}">${st === 'w' ? '✓' : st === 'l' ? '✗' : st === 'p' ? '=' : y.sealed ? '🔒' : '•'}</span><span class="pk">${what}</span><span class="u"><b>${D$(y.stake)}</b>${y.res ? `<small class="${y.pnl > 0 ? 'up' : y.pnl < 0 ? 'dn' : ''}">${y.pnl > 0 ? '+' : y.pnl < 0 ? '−' : ''}${D$(Math.abs(y.pnl))}</small>` : ''}</span></div></div>`; }
export function view(el, F, A) { if (!el) return;
  const C = (F && F.characters) || [], N = {}; for (const b of (ST.j && ST.j.chars) || []) N[b.v] = b.name; const meta = v => C.find(c => c.v === v) || { v, name: N[v] || v, color: '#F2D067' };
  const head = `<h1 class="title">Back a Character</h1><p class="lede">Give a character D$1,000 and let it play. It bets its official picks from that bankroll every day, more when it’s surer, at most 5% a bet and 15% a day, and it’s graded at the final. Watch how every bet turns out.</p>${softHtml()}`;
  const foot = '<p class="note bk-fine">Play money: D$ never cash out. Backing joins a character’s book from the next day none of its bets has started. You can pull out whenever none of its bets is on the table.</p>';
  if (!A.acctPass()) { el.innerHTML = `${head}<div class="paper bk-gate"><p>Sign in to watch every character’s bankroll. Backing one is for members.</p><button type="button" class="btn foil" data-go="me">Sign in or create an account</button></div>${foot}`; return; }
  if (!ST.j || Date.now() - ST.at > 60e3) load(A);
  const j = ST.j; if (!j) { el.innerHTML = `${head}${ST.err ? `<p class="note">${A.esc(ST.err)}</p>` : '<div class="slips"><div class="shimmer"></div></div>'}${foot}`; return; }
  const mine = j.mine || [], has = new Set(mine.map(x => x.v)), books = (j.chars || []).filter(b => (b.days || []).length && !isCopy(b.v)).sort((a, b) => b.ret - a.ret || b.bal - a.bal);
  const gate = j.member ? '' : `<div class="paper bk-gate"><p>${(F || {}).closed ? '<b>Backing is closed to new members for now.</b> Anyone signed in can watch the books.' : '<b>Backing is for members.</b> Anyone signed in can watch the books; members put D$1,000 behind a character and see its picks the moment it bets them.'}</p><div class="row"><button type="button" class="btn foil" data-go="join">See the plans</button><button type="button" class="btn paper" data-act="vipkey">I bought it on Whop</button></div></div>`;
  const myH = mine.length ? `<h2 class="h2">Your backing</h2><div class="bk-mine">${mine.map(x => { const c = meta(x.v), ch = x.value - x.amt;
    return `<article class="bk-card" style="--cc:${A.okColor(c.color)}">${A.insignia(c)}<div class="bk-m"><b>${A.esc(c.name)}</b><small>${x.started ? 'since ' + A.esc(A.shortDay(x.d0)) : 'starts ' + A.esc(A.shortDay(x.d0))}${x.onTable ? ' · on the table' : ''}</small></div>
      <div class="bk-v"><b>${D$(x.value)}</b><small class="${ch > 0 ? 'up' : ch < 0 ? 'dn' : ''}">${Math.round(ch) ? (ch > 0 ? '+' : '−') + D$(Math.abs(ch)) : 'even'}</small></div>
      <button type="button" class="btn line sm" data-act="bankpull" data-v="${A.esc(x.v)}"${x.onTable ? ' disabled' : ''}>Pull out</button></article>`; }).join('')}</div>` : '';
  const rows = books.map(b => { const c = meta(b.v), T = b.today, on = ST.open === b.v, can = j.member && !has.has(b.v) && mine.length < 5 && (j.wallet || 0) >= (j.amt || 1000);
    const nT = T ? T.bets.length : 0, stT = T ? T.bets.reduce((a, y) => a + (+y.stake || 0), 0) : 0, sp = spark(b.days || []);
    return `<article class="bk-row${on ? ' on' : ''}" style="--cc:${A.okColor(c.color)}"><button type="button" class="bk-top${sp ? ' sp' : ''}" data-act="bankopen" data-v="${A.esc(b.v)}" aria-expanded="${on}">${A.insignia(c)}<span class="bk-n"><b>${A.esc(c.name)}</b><small>${nT ? `${nT} bet${nT === 1 ? '' : 's'} today, ${D$(stT)} on the table` : 'No bets today'}</small></span><span class="bk-b"><b>${D$(b.bal)}</b><small class="${b.ret > 0 ? 'up' : b.ret < 0 ? 'dn' : ''}">${pct(b.ret)}</small></span>${sp}</button>
      ${on ? `<div class="bk-in">${T && T.bets.length ? `<div class="paper tix">${T.bets.map(y => betRow(y, A)).join('')}</div>` : '<p class="note">Nothing official from it today. It only bets when it’s sure.</p>'}
        <p class="note">Opened ${A.esc(A.shortDay(b.from))} with D$1,000. Last days: ${(b.days || []).slice(-5).reverse().map(x => `${A.esc(A.shortDay(x.d))} ${x.w + x.l ? `${x.w}–${x.l}` : x.n ? `${x.n} open` : 'no bets'}${Math.round(x.close - x.open) ? ` (${x.close > x.open ? '+' : '−'}${D$(Math.abs(x.close - x.open))})` : ''}`).join(' · ')}</p>
        <div class="row">${has.has(b.v) ? '<span class="note">You’re backing it.</span>' : can ? `<button type="button" class="btn foil" data-act="bankback" data-v="${A.esc(b.v)}">Back it with D$1,000</button>` : j.member ? `<span class="note">${mine.length >= 5 ? 'You’re backing five already.' : 'You need D$1,000 in your wallet.'}</span>` : ''}${T && T.bets.some(y => !y.sealed && !y.res) ? `<button type="button" class="btn line" data-act="banktail" data-v="${A.esc(b.v)}">📋 Copy today’s bets</button>` : ''}</div></div>` : ''}</article>`; }).join('');
  el.innerHTML = `${head}${gate}${myH}<h2 class="h2">Every character’s book</h2>${rows ? `<div class="bk-list">${rows}</div>` : '<p class="note">The books open with the characters’ first official picks.</p>'}${foot}`; }
export async function act(k, a, F, A) { const v = a.dataset.v || '', P = A.acctPass();
  if (k === 'bankgo') { ST.open = v; A.go('bank', true); return; }
  if (k === 'bankopen') { ST.open = ST.open === v ? '' : v; A.render(); return; }
  if (k === 'banktail') { const b = ((ST.j && ST.j.chars) || []).find(x => x.v === v), L = b && b.today ? b.today.bets.filter(y => !y.sealed && !y.res) : []; if (!L.length) return;
    A.copyText([`TheDesk · ${(((F && F.characters) || []).find(c => c.v === v) || { name: v }).name}'s bets today`, ...L.map((y, i) => `${i + 1}. ${y.pick} ${A.odds(y.price)} · ${A.LEAGUE[y.sp] || ''} · ${D$(y.stake)} of ${D$(b.today.open)}`), 'Play money on TheDesk · 21+ · 1-800-MY-RESET'].join('\n'), 'Bets copied'); return; }
  if (!P) { A.go('me'); return; }
  try { if (k === 'bankback') { const r = await A.acctApi('/acct/bank/back', { token: P.token, v }); A.toast(`You’re backing it with D$1,000, from ${A.shortDay(r.d0)}`); }
    else if (k === 'bankpull') { const r = await A.acctApi('/acct/bank/pull', { token: P.token, v }); A.toast(`${D$(r.value)} back in your wallet`); }
    ST.at = 0; await load(A); } catch (e) { A.toast(e.message); } }
