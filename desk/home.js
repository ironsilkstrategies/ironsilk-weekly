/* TheDesk · Today and the characters, for the app as it stands. Today: what's on, how the characters' predictions came out last night, one character to meet and a challenge. The
   characters: who they are, how they see a game, what they called and how it went. Both draw only from what's open to everyone: the Slate,
   the finals, the finals each character called (calls.js) and the characters' own pages. app.js hands over its helpers. */
import * as C from './calls.js?v=1';
import { bio } from './plain.js?v=1';
import { softHtml } from './clean.js?v=1';
import { PAUSED } from './gates.js?v=1';
let A = null, EXP = '';
export const init = api => { A = api; css(); if (!PAUSED) return; const b = document.getElementById('ccBtn'), v = b && b.querySelector('svg'); if (b) { b.setAttribute('aria-label', 'Settings'); if (v) v.innerHTML = '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'; } };
const E = s => A.esc(s), num = x => typeof x === 'number' && Number.isFinite(x), pl = (n, w, ws) => `${n.toLocaleString('en-US')} ${n === 1 ? w : ws || w + 's'}`;
const shift = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const SP = { nfl: 'NFL', ncaaf: 'CFB', nba: 'NBA', ncaab: 'CBB', nhl: 'NHL', mlb: 'MLB' };

/* ── the last night with predictions in hand (up to a week back) ── */
const N = { d: '', at: 0, busy: false, B: null };
async function lastNight() { if (N.busy || (N.B && Date.now() - N.at < 3 * 60e3)) return; N.busy = true; const t = A.deskDay();
  try { let B = null; for (const d of [t, shift(t, -1)]) { const x = await C.day(d); if (x && x.games.filter(g => g.fin).length >= (d === t ? 4 : 1)) { B = x; break; } }
    if (!B) for (const d of [C.latest(), shift(t, -2), shift(t, -3)].filter((x, i, L) => x && x < shift(t, -1) && L.indexOf(x) === i)) { const x = await C.day(d); if (x && x.games.some(g => g.fin)) { B = x; break; } }
    const was = N.B; N.B = B; N.at = Date.now(); if (B !== was) A.again(); } catch (e) { N.at = Date.now(); } N.busy = false; }
const dayWord = d => { const t = A.deskDay(); return d === t ? 'Today' : d === shift(t, -1) ? (new Date().getHours() < 12 ? 'Last night' : 'Yesterday') : A.shortDay(d); };

/* ── today's games: on now first, then the next few worth a look ── */
function games() { const S = A.S, t = A.deskDay(), D = ((S.slate && S.slate.days) || []).find(x => x.d === t) || ((S.slate && S.slate.days) || []).find(x => x.d > t); if (!D) return { d: '', all: [], on: [], next: [] };
  const G = D.games.map(g => ({ g, L: A.liveG(g) })), st = x => (x.L ? x.L.state : 'pre'), rk = x => (x.g.lite ? 80 : 0) + (x.g.sp === 'ncaab' ? 40 : x.g.sp === 'ncaaf' ? 10 : 0) + Math.min(x.g.a.rk || 60, x.g.h.rk || 60) / 3;
  const pre = G.filter(x => st(x) === 'pre' && x.g.t > Date.now() - 6e5), soon = pre.length ? Math.min(...pre.map(x => x.g.t)) : 0;
  return { d: D.d, all: G, on: G.filter(x => st(x) === 'in').sort((x, y) => rk(x) - rk(y)), next: pre.sort((x, y) => rk(x) - rk(y)).slice(0, 5).sort((x, y) => x.g.t - y.g.t), first: soon, done: G.filter(x => st(x) === 'post').length }; }
const team = (x, sc, win) => `<span class="hm-t${win ? ' w' : ''}"><b>${E(x.nick || x.ab)}</b>${x.w + x.l ? `<i>${x.w}-${x.l}</i>` : ''}${sc != null ? `<em>${sc}</em>` : ''}</span>`;
function row({ g, L }) { const on = L && L.state === 'in'; const go = on && L.id ? `data-go="gc=${g.sp}:${E(L.id)}"` : `data-act="jumpgame" data-v="${E(g.k)}"`;
  return `<button type="button" class="hm-g" ${go}><span class="hm-w${on ? ' live' : ''}">${on ? '● ' + E(L.detail || 'On now') : E(A.clock(g.t))}<small>${SP[g.sp] || ''}</small></span><span class="hm-ts">${team(g.a, on ? L.a : null, on && L.a > L.h)}${team(g.h, on ? L.h : null, on && L.h > L.a)}</span></button>`; }

function callCard({ g, x }) { const [a, h] = String(g.game).split('@'), F = g.fin, nm = t => A.teamName(g.sp, t), t = F[0] > F[1] ? [nm(a), F[0], F[1]] : [nm(h), F[1], F[0]];
  return `<button type="button" class="hm-c" style="--c:${E(x.color)}" data-act="homecall" data-d="${g.day}" data-sp="${g.sp}" data-g="${E(g.game)}" data-v="${E(x.v)}"><small>${SP[g.sp]} · ${E(nm(a))} at ${E(nm(h))}</small><b>${E(x.name)} called it ${E(C.scTxt(g, x.sc))}</b><span>Final: ${E(t[0])} ${t[1]}–${t[2]}. ${x.c.off ? `${x.c.off} off across both teams.` : 'Dead on.'}</span></button>`; }
/* a character a day, in turn */
function spot() { const L = ((A.S.feed || {}).characters || []); if (!L.length) return null; const d = A.deskDay(); let k = 0; for (const ch of d) k = (k * 31 + ch.charCodeAt(0)) >>> 0; return L[k % L.length]; }

export function today(el) {
  const S = A.S; if (!S.slate) { el.innerHTML = `<h1 class="title">Today at the desk</h1><div class="slips"><div class="shimmer"></div></div>`; if (S.slateErr) el.innerHTML = `<h1 class="title">Can’t reach the desk</h1><p class="lede">Check your connection and try again.</p><div class="row" style="margin-top:18px"><button class="btn foil" data-act="retry">Try again</button></div>${A.foot()}`; lastNight(); return; }
  const G = games(), t = A.deskDay(), isT = G.d === t, B = N.B, P = B ? B.games.filter(g => g.fin) : [], W = P.length ? C.best(B, 3) : [], all = P.flatMap(g => C.rows(g, B.cast)), hit = all.filter(x => x.c && x.c.win).length, K = spot(), D = A.dayPick();
  const lede = !G.all.length ? 'No games on the sheet right now. The finals and the characters are open.' : `${isT ? pl(G.all.length, 'game') + ' today' : pl(G.all.length, 'game') + ' on ' + A.weekday(G.d)}${G.on.length ? ', and <b>some are on now</b>' : G.first ? `, starting at <b>${E(A.clock(G.first))}</b>` : ''}. Every character’s full prediction opens as soon as a game is final.`;
  el.innerHTML = `<div id="wtick">${A.wire() ? A.wire().ticker() : ''}</div>${A.intro()}${A.owner()}<h1 class="title">${E(A.weekday(t))} at the desk</h1><p class="lede">${lede}</p>
    ${W.length ? `<h2 class="h2">${B.d === t ? 'Best calls so far' : dayWord(B.d) + '’s best calls'}</h2><p class="note">The characters called ${pl(all.length, 'final')} across ${pl(P.length, 'game')} and had the winner in ${hit}. These came closest.</p><div class="hm-cs">${W.map(callCard).join('')}</div><div class="row hm-r"><button type="button" class="btn foil" data-go="finals">See every prediction</button></div>`
      : `<div class="row hm-r"><button type="button" class="btn foil" data-go="finals">See last night’s finals</button><button type="button" class="btn line" data-go="cast">Meet the characters</button></div>`}
    ${G.on.length || G.next.length ? `<h2 class="h2">${G.on.length ? 'On now and up next' : 'Up next'}</h2><div class="paper hm-gs">${[...G.on.slice(0, 5), ...G.next].slice(0, 7).map(row).join('')}<button type="button" class="more-btn" data-go="slate">See all ${pl(G.all.length, 'game')}</button></div>` : ''}
    ${K ? `<h2 class="h2">Meet a character</h2><button type="button" class="castcard mini hm-k" style="--cc:${A.okColor(K.color)}" data-act="jumpcast" data-v="${E(K.v)}"><div class="cc-h">${A.insignia(K)}</div><h3>${E(K.name)}</h3>${A.cTitle(K) ? `<p class="cc-title">${E(A.cTitle(K))}</p>` : ''}<p class="hm-b">${E(bio(K).bio.split(/(?<=[.!?])\s/).slice(0, 2).join(' '))}</p><span class="cc-more">See profile →</span></button>` : ''}
    ${D ? `<h2 class="h2">Play for free</h2><section class="cotd" style="--tc:${D.color}"><small>Challenge of the day</small><b>${E(D.name)}</b><span>D$${D.start.toLocaleString('en-US')} → D$${D.goal.toLocaleString('en-US')} · ${D.days} days · ${E(D.tierName)} · +${D.xp} XP</span><button type="button" class="btn foil sm" data-act="homechal" data-id="${E(D.id)}">See the road map</button></section>` : ''}
    <div id="wbox">${A.wire() ? A.wire().box() : ''}</div>${A.foot()}`;
  lastNight(); }

/* ── the characters ── */
/* right and wrong on who won, over the last seven days: every final each character called, nothing picked out. Asked for when a character is first opened, kept half an hour */
const WK = { at: 0, busy: false, v: null };
function week() { if (!WK.busy && Date.now() - WK.at > 30 * 60e3) { WK.busy = true; const t = A.deskDay();
    Promise.all([6, 5, 4, 3, 2, 1, 0].map(n => C.day(shift(t, -n)))).then(L => { const B = L.filter(b => b && b.games.some(g => g.fin)), by = {};
      for (const b of B) for (const g of b.games) if (g.fin) for (const r of C.rows(g, b.cast)) { if (!r.c) continue; const o = by[r.v] = by[r.v] || { w: 0, l: 0, sp: {} }, k = o.sp[g.sp] = o.sp[g.sp] || [0, 0]; o[r.c.win ? 'w' : 'l']++; k[r.c.win ? 0 : 1]++; }
      WK.v = B.length ? { from: B[0].d, by } : null; WK.at = Date.now(); if (WK.v) A.again(); }).catch(() => { WK.at = Date.now() - 27 * 60e3; }).finally(() => { WK.busy = false; }); }
  return WK.v; }
const family = c => { const k = c.kid, d = k.born ? A.shortDay(String(k.born).slice(0, 10)) : '', cr = bio(c).creed || k.creed; return `<div class="family">${A.crestSvg(k, 64)}<div><b>Child of ${E(k.a)} and ${E(k.b)}</b><span>${d ? `Born ${E(d)}` : ''}${k.arch ? ' · ' + E(k.arch) : ''}</span>${cr ? `<q>${E(cr)}</q>` : ''}${k.st === 'rookie' ? '<small>A rookie keeps its own record from its first day, and graduates once it keeps beating both of its parents.</small>' : ''}</div></div>`; };
function nights(v) { const B = N.B; if (!B) return []; return B.games.filter(g => g.fin && g.sc[v]).map(g => ({ g, x: C.rows(g, B.cast).find(r => r.v === v) })).filter(o => o.x && o.x.c).sort((p, q) => q.x.c.win - p.x.c.win || p.x.c.off - q.x.c.off); }
export function cast(el, pick) {
  const F = A.S.feed || {}, L = F.characters || []; lastNight();
  if (!L.length) { el.innerHTML = `<h1 class="title">The characters</h1><div class="castgrid"><div class="shimmer"></div></div>${A.foot()}`; return; }
  const c = pick && L.find(x => x.v === pick), sel = `<div class="castpick"><label for="castSel">Pick a character</label><select id="castSel" data-change="castpick"><option value="">All characters</option>${L.map(x => `<option value="${E(x.v)}"${c && x.v === c.v ? ' selected' : ''}>${E(x.name)}${A.cTitle(x) ? ' · ' + E(A.cTitle(x)) : ''}</option>`).join('')}</select></div>`;
  if (!c) { const fresh = L.filter(x => x.kid && x.kid.born && A.kidAge(x.kid) >= 0 && A.kidAge(x.kid) <= 14);
    el.innerHTML = `<h1 class="title">The characters</h1><p class="lede">Each one sees a game its own way, calls the full final before it starts and keeps its own record. Tap one to meet it.</p>${softHtml()}${sel}
      ${fresh.length ? `<div class="newheir">${fresh.map(x => `<button type="button" class="nh" style="--cc:${A.okColor(x.color)}" data-act="castpick" data-v="${E(x.v)}">${A.crestSvg(x.kid, 40)}<span><b>👶 New on the desk: ${E(x.name)}</b><small>Child of ${E(x.kid.a)} and ${E(x.kid.b)} · born ${E(A.shortDay(String(x.kid.born).slice(0, 10)))}</small></span><i>Meet →</i></button>`).join('')}</div>` : ''}
      <div class="castgrid">${L.map(x => { const n = nights(x.v), w = n.filter(o => o.x.c.win).length; return `<button type="button" class="castcard mini${x.kid ? ' kid' : ''}" style="--cc:${A.okColor(x.color)}" data-act="castpick" data-v="${E(x.v)}"><div class="cc-h">${A.insignia(x)}${A.kidTag(x)}${n.length ? `<span class="cc-rec">${dayWord(N.B.d)}: ${w} of ${n.length} winners</span>` : ''}</div><h3>${x.kid ? A.crestSvg(x.kid, 30, 'cc-crest') : ''}${E(x.name)}</h3>${A.cTitle(x) ? `<p class="cc-title">${E(A.cTitle(x))}</p>` : ''}<p class="hm-b">${E(bio(x).bio.split(/(?<=[.!?])\s/)[0])}</p><span class="cc-more">See profile →</span></button>`; }).join('')}</div>${A.famNews()}${A.foot()}`; return; }
  const b = bio(c), n = nights(c.v), w = n.filter(o => o.x.c.win).length, show = EXP === c.v ? n : n.slice(0, 5), nm = (sp, t) => A.teamName(sp, t), K = week(), W = K && K.by[c.v];
  el.innerHTML = `<button type="button" class="link back" data-act="castpick" data-v="">← All characters</button>${sel}
    <article class="profile" style="--cc:${A.okColor(c.color)}"><div class="cc-h">${A.insignia(c, 1)}</div><h1 class="title">${E(c.name)}</h1>${A.cTitle(c) ? `<p class="cc-title big">${E(A.cTitle(c))}</p>` : ''}${c.kid ? family(c) : ''}<p class="lede">${E(b.bio)}</p>${softHtml()}
      ${b.origin ? `<div class="origin"><b>Where the eye comes from</b><p>${E(b.origin)}</p></div>` : ''}
      ${n.length ? `<h2 class="h2">${N.B.d === A.deskDay() ? 'Its finals today' : dayWord(N.B.d) + ', called in full'}</h2><p class="note">It called ${pl(n.length, 'final')} and had the winner in ${w}. Tap a game for its story${n.some(o => o.g.box) ? ' and its box score' : ''}.</p>
        <div class="paper hm-ps">${show.map(({ g, x }) => { const [a, h] = String(g.game).split('@'); return `<button type="button" class="hm-p" data-act="homecall" data-d="${g.day}" data-sp="${g.sp}" data-g="${E(g.game)}" data-v="${E(c.v)}"><span class="mk ${x.c.win ? 'w' : 'l'}">${x.c.win ? '✓' : '✗'}</span><span><b>${E(C.scTxt(g, x.sc))}</b><small>${SP[g.sp]} · ${E(nm(g.sp, a))} ${g.fin[0]}, ${E(nm(g.sp, h))} ${g.fin[1]}</small></span><em>${x.c.off ? x.c.off + ' off' : 'Dead on'}</em></button>`; }).join('')}${n.length > show.length ? `<button type="button" class="more-btn" data-act="homemore" data-v="${E(c.v)}">Show all ${n.length}</button>` : ''}</div>` : ''}
      ${W ? `<h2 class="h2">Its record</h2><div class="statrow"><div><b>${W.w}–${W.l}</b><span>Every league</span></div>${Object.entries(W.sp).sort((x, y) => (y[1][0] + y[1][1]) - (x[1][0] + x[1][1])).map(([sp, [x, y]]) => `<div><b>${x}–${y}</b><span>${E(A.LEAGUE[sp] || SP[sp])}</span></div>`).join('')}</div><p class="note">Right and wrong on who won, from every final it called since ${E(A.shortDay(K.from))}. Good nights and bad nights both count.</p>` : ''}</article>${A.foot()}`; }
function css() { if (document.getElementById('hm-css')) return; const s = document.createElement('style'); s.id = 'hm-css'; s.textContent = `.hm-r{margin:14px 0 0}.hm-cs{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}
.hm-c{appearance:none;display:grid;gap:5px;text-align:left;font:inherit;color:var(--cream);cursor:pointer;padding:15px 16px;border:0;border-left:4px solid var(--c);border-radius:14px;background:rgba(6,25,15,.55);box-shadow:inset 0 0 0 1px rgba(243,238,223,.14)}.hm-c small{font-size:12.5px;color:var(--cream-2)}.hm-c b{font-weight:750;font-size:17px;line-height:1.25;text-wrap:balance}.hm-c span{font-size:14.5px;line-height:1.4;color:var(--cream-2)}
.hm-gs,.hm-ps{padding:4px 0 0;overflow:hidden}.hm-g{appearance:none;border:0;border-bottom:1px solid var(--rule);background:none;width:100%;display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;align-items:center;padding:11px 16px;min-height:62px;font:inherit;color:var(--ink);text-align:left;cursor:pointer}
.hm-w{font-weight:700;font-size:14px;line-height:1.25;font-variant-numeric:tabular-nums}.hm-w small{display:block;font-weight:500;font-size:12.5px;color:var(--ink-2)}.hm-w.live{color:#b3261e}.hm-ts{display:grid;gap:4px;min-width:0}.hm-t{display:flex;gap:8px;align-items:baseline;min-width:0}.hm-t b{font-weight:650;font-size:16px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hm-t.w b{font-weight:800}.hm-t i{font-style:normal;font-size:12.5px;color:var(--ink-2);font-variant-numeric:tabular-nums}.hm-t em{margin-left:auto;font-style:normal;font-weight:800;font-size:17px;font-variant-numeric:tabular-nums}
.hm-b{margin:8px 0 0;font-size:14.5px;line-height:1.45;color:var(--cream-2)}.hm-k{max-width:640px}.hm-p{appearance:none;border:0;border-bottom:1px solid var(--rule);background:none;width:100%;display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 16px;min-height:56px;font:inherit;color:var(--ink);text-align:left;cursor:pointer}.hm-p b{display:block;font-weight:700;font-size:15.5px;line-height:1.2}.hm-p small{display:block;font-size:13px;color:var(--ink-2);line-height:1.35}.hm-p em{font-style:normal;font-weight:700;font-size:13px;white-space:nowrap}.hm-p .mk{font-weight:800}.hm-p .mk.w{color:#14663f}.hm-p .mk.l{color:#a5321f}
.ownbar{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:0 0 14px;padding:10px 14px;border-radius:12px;background:rgba(242,208,103,.12);box-shadow:inset 0 0 0 1px rgba(242,208,103,.35);font-size:13.5px;color:var(--cream-2)}.ownbar b{color:var(--cream)}.ownbar .link{color:var(--foil);min-height:32px}`; document.head.appendChild(s); }

/* the owner's own line, on his phone only: his full card is one tap away, and everybody else's app one tap back */
export const ownBar = (own, mine) => (own ? `<div class="ownbar" data-raw><span><b>${mine ? 'Your own card.' : 'The app as everybody sees it.'}</b> Only you see this line.</span><button type="button" class="link" data-act="ownview">${mine ? 'See everybody’s app' : 'Open your own card'}</button><button type="button" class="link" data-act="studio">🎬 Studio</button></div>` : '');
export const NOPICKS = '<div class="paper blank"><b>No open picks</b><p>Tap a team on the <button type="button" class="link" data-go="slate">Slate</button> to pick it with play money, and it lands here.</p></div>';
/* this file's own buttons */
export function act(k, b) { const D = b.dataset;
  if (k === 'homecall') { A.finals(D.d, D.sp, D.g, D.v); return true; }
  if (k === 'homemore') { EXP = D.v; A.again(); return true; }
  if (k === 'homechal') { A.go('challenges', true); setTimeout(() => { const n = document.createElement('button'); n.type = 'button'; n.hidden = true; n.dataset.act = 'chalopen'; n.dataset.id = D.id; document.body.appendChild(n); n.click(); n.remove(); }, 120); return true; }
  if (k === 'ownview') { A.store.set('ownview', A.store.get('ownview') === 1 ? 0 : 1); location.hash = ''; location.reload(); return true; }
  return false; }
