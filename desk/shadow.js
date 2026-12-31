/* v133 · machine v3.5.95 · THE SHADOW TRACKERS (Dec 22, Chris: "I don't see the power tier tally on the public app… do what you need
   to do to incorporate what needs to go on the public app"). Loaded only on Every result, so app.js stays under its budget.
   Three tracking records the machine started today, shown as what they are: a forward record, the sample so far and the count each
   one is judged at. None of them is a pick or changes one, and the page says so.
   · Everyone: the three records, the Market check's last graded day, the Power tier tally's last graded games (all in the past).
   · Members (the board rides only on the members' card): tonight's Power tier games, ranks only, "tracked, not a pick". A League
     Pass sees its own leagues. Everyone else is told members see them.
   The Context check's tags ride on the props themselves (Today's Best 3 props and the prop board), sealed whenever the prop is. */
const CSS = `.shx{margin-top:34px}.shx .h2{margin-top:0}
.shx-c{position:relative;border-radius:14px;padding:14px 16px 12px;margin:12px 0 0;background:linear-gradient(160deg,rgba(242,208,103,.09),rgba(0,0,0,.28));border:1px solid rgba(242,208,103,.32);overflow:hidden}
.shx-c::before{content:"";position:absolute;inset:0 auto 0 0;width:4px;background:linear-gradient(var(--gold,#f2d067),var(--brass,#b8892e))}
.shx-hd{display:flex;align-items:center;justify-content:space-between;gap:10px}.shx-hd b{font:800 19px/1.1 var(--display,inherit);text-transform:uppercase;letter-spacing:.02em}
.shx-tg{flex:none;font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;padding:3px 8px;border-radius:99px;border:1px solid rgba(242,208,103,.55);color:var(--gold,#f2d067)}
.shx-w{font-size:13.5px;color:var(--cream-2,#d8cfbd);margin:6px 0 8px;line-height:1.4}
.shx-n{display:flex;flex-wrap:wrap;gap:6px 18px;font-variant-numeric:tabular-nums;font-size:15px}.shx-n span{white-space:nowrap}.shx-n small{color:var(--cream-2,#d8cfbd);font-size:12px}
.shx-pos{color:#7BE0A8}.shx-neg{color:#FF9A8F}
.shx-bar{height:6px;border-radius:6px;background:rgba(255,255,255,.1);margin:10px 0 4px;overflow:hidden}.shx-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--brass,#b8892e),var(--gold,#f2d067))}
.shx-s{font-size:12px;color:var(--cream-2,#d8cfbd)}
.shx-l{list-style:none;margin:8px 0 0;padding:0;font-size:13.5px}.shx-l li{display:flex;gap:8px;padding:5px 0;border-top:1px solid rgba(255,255,255,.08)}.shx-l li span:last-child{margin-left:auto;white-space:nowrap}
.shx-t{display:grid;grid-template-columns:1fr auto;gap:4px 12px;font-size:13.5px;margin-top:6px;font-variant-numeric:tabular-nums}.shx-t small{display:block;color:var(--cream-2,#d8cfbd);font-size:11.5px}
.shx-m{margin-top:8px;font-size:12.5px;color:var(--gold,#f2d067)}`;
let styled = false;
const LG = { nba: 'NBA', nhl: 'NHL', nfl: 'NFL', ncaab: 'CBB', ncaaf: 'CFB', mlb: 'MLB' };
const sg = (x, d = 2) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(+x || 0).toFixed(d);
const pc = (a, b) => (b ? (a / b * 100).toFixed(1) : '0.0') + '%';
const day = d => { try { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); } catch (e) { return d; } };
const mark = (h, push) => push ? '↔' : h === true ? '✓' : h === false ? '✗' : '•';
const bar = (n, of) => `<div class="shx-bar" role="img" aria-label="${n} of ${of} graded"><i style="width:${Math.min(100, Math.round(n / of * 100))}%"></i></div>`;
const stat = (n, of) => n >= of ? `${n} graded: it has reached its judging count, and the desk reviews it before it touches any pick.` : `${n} of ${of} graded so far. It’s judged at ${of}; until then nothing here is an edge.`;
const head = (t, E) => `<div class="shx-hd"><b>${E(t)}</b><span class="shx-tg">Tracking</span></div>`;
/* "#3 BOS vs #22 WAS": the top team first, at when it's on the road */
const match = (x, E) => { const [a, h] = String(x.game || '').split('@'); return x.top === 'home' ? `#${x.rh} ${E(h)} vs #${x.ra} ${E(a)}` : `#${x.ra} ${E(a)} at #${x.rh} ${E(h)}`; };
const side = (x, E, odds) => { const [a, h] = String(x.game || '').split('@'); const t = x.m === 'total' ? `${x.side === 'under' ? 'Under' : 'Over'} ${x.line}` : `${x.side === 'home' ? h : a}${x.m === 'spread' ? ' ' + (x.line > 0 ? '+' : '') + x.line : ' ML'}`;
  return `${E(LG[x.sp] || String(x.sp || '').toUpperCase())} · ${E(t)} ${E(odds ? odds(x.price) : x.price)}`; };

function mkc(M, E, odds) {
  if (!M) return '';
  const n = M.n || 0, L = M.live, last = M.last;
  const rec = n ? `<span><b>${M.w}–${M.l}${M.p ? '–' + M.p : ''}</b> <small>won ${pc(M.w, n)}${M.need ? ' vs ' + Math.round(M.need * 100) + '% needed' : ''}</small></span><span class="${M.u >= 0 ? 'shx-pos' : 'shx-neg'}"><b>${sg(M.u)}u</b></span>`
    : `<span><b>No graded picks yet</b>${M.open ? ` <small>${M.open} open</small>` : ''}</span>`;
  const live = L && L.n ? `<div class="shx-s" style="margin-top:6px">The live Best 3 on the same days: ${L.w}–${L.l}${L.p ? '–' + L.p : ''}, <span class="${L.u >= 0 ? 'shx-pos' : 'shx-neg'}">${sg(L.u)}u</span></div>` : '';
  const lastHtml = last ? `<div class="shx-s" style="margin-top:10px">Its last graded day, ${E(day(last.d))}</div>${last.picks.length ? `<ul class="shx-l">${last.picks.map(x => `<li><span>${mark(x.hit, x.push)}</span><span>${side(x, E, odds)}</span></li>`).join('')}</ul>` : '<div class="shx-s">No pick passed the check that day, so its card stayed empty.</div>'}` : '';
  return `<section class="shx-c" id="shx-mkc">${head('Market check', E)}
    <p class="shx-w">A second Best 3, kept on the side: a character’s call at ${Math.round((M.floor || 0.62) * 100)}%+ that the betting market moved toward between the open and the lock. One unit a pick, graded at the final. It’s read after the games, so it never posts a pick ahead of time.</p>
    <div class="shx-n">${rec}</div>${live}${bar(n, M.judge)}<div class="shx-s">${E(stat(n, M.judge))} Record since ${E(day(M.from))}.</div>${lastHtml}</section>`;
}
function ptr(P, F, E) {
  if (!P) return '';
  const m = P.ml || {}, o = P.ov || {}, n = Math.max(m.n || 0, o.n || 0);
  const rec = n ? `<span>Top team moneyline <b>${m.w}–${m.l}</b> <small>won ${pc(m.w, m.n)}${m.need ? ' vs ' + Math.round(m.need * 100) + '% priced in' : ''}</small> <b class="${m.u >= 0 ? 'shx-pos' : 'shx-neg'}">${sg(m.u)}u</b></span><span>Over <b>${o.w}–${o.l}${o.p ? '–' + o.p : ''}</b> <b class="${o.u >= 0 ? 'shx-pos' : 'shx-neg'}">${sg(o.u)}u</b></span>`
    : `<span><b>No graded games yet</b>${P.open ? ` <small>${P.open} open</small>` : ''}</span>`;
  const R = (P.recent || []).length ? `<div class="shx-s" style="margin-top:10px">Latest graded games</div><ul class="shx-l">${P.recent.map(x => `<li><span>${E(day(x.d))}</span><span>${E(LG[x.sp] || '')} ${match(x, E)}</span><span>ML ${mark(x.ml)} · over ${x.ov === 'w' ? '✓' : x.ov === 'l' ? '✗' : x.ov === 'p' ? '↔' : '•'}</span></li>`).join('')}</ul>` : '';
  /* tonight: members only (the board rides on the members' card); a League Pass sees its own leagues */
  const B = F.board, mem = F.member || {}, own = sp => !mem.sp || mem.all || mem.sp.includes(sp);
  const G = B && Array.isArray(B.pt) ? B.pt.filter(x => x && own(x.sp)) : null;
  const tn = G ? (G.length ? `<div class="shx-s" style="margin-top:10px">Tracked tonight (ranks only, not a pick)</div><ul class="shx-l">${G.map(x => `<li><span>${E(LG[x.sp] || '')}</span><span>${match(x, E)}</span></li>`).join('')}</ul>` : '<div class="shx-s" style="margin-top:10px">No top-5 vs #15-or-lower game tonight.</div>')
    : F.beta === false && !F.paused ? '<div class="shx-m">Members see tonight’s tracked games here.</div>' : '';
  return `<section class="shx-c" id="shx-ptr">${head('Power tier tally', E)}
    <p class="shx-w">Every NBA, NHL and NFL game where a top ${P.top} team in TheDesk’s power rankings plays a team ranked #${P.low} or lower. Both ranks are saved before the game, then the top team’s moneyline and the over are graded at closing prices. It tests whether the rankings know something the price doesn’t.</p>
    <div class="shx-n">${rec}</div>${bar(n, P.judge)}<div class="shx-s">${E(stat(n, P.judge))} Record since ${E(day(P.from))}.</div>${tn}${R}</section>`;
}
function cch(C, E) {
  if (!C) return '';
  const T = C.tags || {}, K = ['dog', 'blowout', 'mate', 'oppout'], most = Math.max(0, ...K.map(k => (T[k] || {}).n || 0));
  const row = k => { const t = T[k] || {}; const v = t.n ? `${t.w}–${t.n - t.w} <small>hit ${pc(t.w, t.n)} vs the model’s ${Math.round((t.pm || 0) * 100)}%</small>` : '<small>no graded props yet</small>';
    return `<span>${E(t.lab || k)}${k !== 'none' ? `<small>${t.n || 0} of ${C.judge} graded</small>` : ''}</span><span>${v}</span>`; };
  return `<section class="shx-c" id="shx-cch">${head('Context check', E)}
    <p class="shx-w">Tags player props with game context the box score hides: blowout lines that bench starters, a key teammate out, the other team’s star out, a college player on a big underdog. Each tag keeps its own record against the model’s own chance. Tagged props show the tag on Today and on Props.</p>
    <div class="shx-t">${K.map(row).join('')}${row('none')}</div>${bar(most, C.judge)}<div class="shx-s">Each tag is judged at ${C.judge} graded props; until then nothing here is an edge. Record since ${E(day(C.from))}.</div></section>`;
}
export function paint({ el, F, esc, odds }) {
  if (!el) return;
  const X = F && F.shadow;
  if (!X || !(X.mkc || X.ptr || X.cch)) { el.innerHTML = ''; return; }
  if (!styled && typeof document !== 'undefined' && document.head) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); styled = true; }
  const E = esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  el.innerHTML = `<div class="shx"><h2 class="h2">Tracking, not picks</h2><p class="note">Three ideas the desk is testing in the open. Each keeps a forward record from its first day and is judged only once it has enough results. None of them changes a pick on the card.</p>
    ${mkc(X.mkc, E, odds)}${ptr(X.ptr, F, E)}${cch(X.cch, E)}</div>`;
}
