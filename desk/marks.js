/* TheDesk · Sniper and crown marks on the predicted screens (public app v156, machine 3.5.121) — shared by both apps.
   Dec 26, 1:37 PM, Chris, on a game's box scores: "any character with sniper status in said games or has a crown for said games to be
   identified as I scroll thru the predictions from this screen".
   Two marks, each read from a lane THIS game has a call in, never from a character's name alone:
   · the crown: #1 in that kind of bet (the 👑 the Slate already shows beside a call: the board's own rank, r.say 'top')
   · the scope: Sniper in that kind of bet (its Signature Strengths badge, the same one the Quick Pick's Sniper filter reads)
   A character with neither on this game carries nothing. They ride on the character strip, on its chip on the 3D floor, and spelled out
   beside its score: the lane, the real record there and the call it makes here. Marked characters stand right after the first one, so they
   are found without scrolling. Drawn only from calls the screen was already handed, so an account that can't see the calls sees no marks.
   Display only: no pick, %, record or rank changes. Pure functions, no network: tests in Node. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => n != null && n !== '' && isFinite(+n), minus = s => String(s).replace(/(^|[\s(])-(?=\d)/g, '$1−'), ORD = ['ml', 'spread', 'total'];

/* a call's kind of bet, "nba|total|over": the key the desk sent with it, or read off the call the way the desk files it (shared.js laneType) */
export function laneKey(sp, c) { if (c && c.r && c.r.k) return c.r.k; if (!c || !sp) return ''; const m = c.m, line = (String(c.pick || '').replace('−', '-').match(/\s([+-]?\d+(?:\.\d+)?)$/) || [])[1];
  const t = m === 'total' ? (c.s === 'under' || /^under/i.test(c.pick || '') ? 'under' : 'over') : m === 'ml' ? (num(c.price) ? (+c.price < 0 ? 'fav' : 'dog') : 'side') : m === 'spread' ? (num(line) ? (+line < 0 ? 'fav' : 'dog') : '') : ''; return t ? `${sp}|${m}|${t}` : ''; }
/* every character's Sniper lanes, from the feed's Signature Strengths: Map 'Closer|ncaaf|total|over' → { lab, w, l, u, rank, of } */
let MEMO = null;
export function snipersOf(F) { if (MEMO && MEMO.F === F) return MEMO.M; const M = new Map(); for (const c of (F && F.characters) || []) for (const x of c.sig || []) if (x && x.b === 'sniper') M.set(`${c.v}|${x.k}`, x); MEMO = { F, M }; return M; }
/* the calls a character has on one game, each with the lane record the marks need. SN: snipersOf(feed) */
export const withLanes = (sp, v, calls, SN) => (calls || []).map(c => { const sn = SN && SN.get(`${v}|${laneKey(sp, c)}`); return sn ? { ...c, sn } : c; });

/* one character's marks on this game. calls: [{ m, pick, price, hit, r: the board's rank, sn: its Sniper lane }] → [{ crown, sniper, lab, w, l, u, rk, of, pick, price, hit }] */
export function marksOf(calls) { const out = [];
  for (const c of calls || []) { const r = c.r || {}, crown = r.say === 'top', sniper = !!c.sn; if (!crown && !sniper) continue; const R = num(r.w) ? { lab: r.lab, w: r.w, l: r.l, u: r.u, rk: r.rk, of: r.of } : { lab: c.sn.lab, w: c.sn.w, l: c.sn.l, u: c.sn.u, rk: c.sn.rank, of: c.sn.of };
    if (!num(R.w) || !num(R.l)) continue; out.push({ crown, sniper, ...R, m: c.m, pick: c.pick, price: c.price, hit: c.hit == null ? null : c.hit }); }
  return out.sort((a, b) => (b.crown + b.sniper) - (a.crown + a.sniper) || b.crown - a.crown || ORD.indexOf(a.m) - ORD.indexOf(b.m)); }
const has = L => ({ crown: L.some(x => x.crown), sniper: L.some(x => x.sniper) }), of = c => c.marks || (c.marks = marksOf(c.calls));
export const marked = c => { const k = has(of(c)); return k.crown || k.sniper ? k : null; };
/* the first character stays first (it's the one the screen opens on), then both marks, crowns, Snipers, then everyone else as they were */
export function markOrder(chars) { const L = chars || [], rank = c => { const k = marked(c); return !k ? 3 : k.crown && k.sniper ? 0 : k.crown ? 1 : 2; };
  return L.length < 3 ? L : [L[0], ...L.slice(1).map((c, i) => ({ c, i, k: rank(c) })).sort((a, b) => a.k - b.k || a.i - b.i).map(x => x.c)]; }

/* ── the two marks, drawn (an emoji 🎯 already means "Everyone's final" on this screen) ── */
const CROWN = 'M1.6 4.6 5 7.4 8 2l3 5.4 3.4-2.8-1.3 7.2H2.9ZM2.9 12.9h10.2v1.5H2.9Z';
const svg = (k, p) => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">${p}</svg>`;
const ICON = { crown: svg('c', `<path d="${CROWN}"/>`), sniper: svg('s', '<circle cx="8" cy="8" r="4.7"/><path d="M8 .9V5M8 11v4.1M.9 8H5M11 8h4.1"/><circle cx="8" cy="8" r="1.15" class="d"/>') };
const say = k => [k.crown ? 'crown' : '', k.sniper ? 'Sniper' : ''].filter(Boolean).join(' and ');
const icons = k => `${k.crown ? `<span class="mkd-i cr">${ICON.crown}</span>` : ''}${k.sniper ? `<span class="mkd-i sn">${ICON.sniper}</span>` : ''}`;
/* on the strip: the marks and the button's own class */
export const tabMarks = c => { const k = marked(c); return k ? `<span class="mkd-t">${icons(k)}<span class="mkd-sr">${say(k)}</span></span>` : ''; };
export const tabClass = c => { const k = marked(c); return k ? ` mkd${k.crown ? ' cr' : ' sn'}` : ''; };
/* under the strip: how many are on this game, or plainly that nobody is */
export function markKey(chars) { const C = chars || []; if (!C.some(c => (c.calls || []).length)) return ''; const K = C.map(marked), n = k => K.filter(x => x && x[k]).length, a = n('crown'), b = n('sniper');
  return `<p class="mkd-key">${a || b ? `On this game’s bets:${a ? ` <span>${icons({ crown: 1 })}<b>${a}</b> crown${a === 1 ? '' : 's'}</span>` : ''}${b ? ` <span>${icons({ sniper: 1 })}<b>${b}</b> Sniper${b === 1 ? '' : 's'}</span>` : ''}` : 'No crown or Sniper on this game’s bets.'}</p>`; }
/* beside the score: what each mark is for here, with the real record in that kind of bet and the call it makes on this game */
export function markRows(c) { const L = of(c); if (!L.length) return '';
  return `<div class="mkd-rows">${L.map(x => `<div class="mkd-row${x.crown ? ' cr' : ' sn'}"><span class="mkd-t">${icons(x)}</span><p><b>${x.crown && x.sniper ? 'Crown and Sniper' : x.crown ? 'Crown' : 'Sniper'} in ${esc(x.lab)}</b> <span>${num(x.rk) ? `#${x.rk} of ${x.of} · ` : ''}${x.w}–${x.l}${num(x.u) ? `, ${+x.u < 0 ? '−' : '+'}${Math.abs(+x.u).toFixed(1)}u` : ''}</span>${x.pick ? ` <span>${x.hit === true ? '✓ ' : x.hit === false ? '✗ ' : ''}Calls <em>${esc(minus(x.pick))}</em>${num(x.price) ? ` ${esc(minus((+x.price > 0 ? '+' : '') + x.price))}` : ''} here</span>` : ''}</p></div>`).join('')}</div>`; }
/* on the 3D floor: the chip wears the crown, a Sniper's chip sits in the scope. (x, y): the chip's middle, r: its radius */
export function chipMarks(c, x, y, r) { const k = marked(c); if (!k) return ''; const f = n => Math.round(n * 10) / 10, s = r * 1.15 / 16, R = r + 1.5, t = r * .42;
  return `${k.sniper ? `<g class="mkd-sc"><circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}"/><path d="M${f(x - R - t)} ${f(y)}h${f(t * 1.5)}M${f(x + R + t)} ${f(y)}h${f(-t * 1.5)}M${f(x)} ${f(y + R + t)}v${f(-t * 1.5)}${k.crown ? '' : `M${f(x)} ${f(y - R - t)}v${f(t * 1.5)}`}"/></g>` : ''}${k.crown ? `<path class="mkd-cw" transform="translate(${f(x - 8 * s)} ${f(y - r - 11.5 * s)}) scale(${Math.round(s * 1000) / 1000})" d="${CROWN}"/>` : ''}`; }

export const CSS = `.mkd-t{display:inline-flex;gap:5px;flex:none}.mkd-i{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#0b1a12;flex:none}.mkd-i svg{display:block;width:12px;height:12px}
.mkd-i.cr{box-shadow:0 0 0 1.2px #f2d067}.mkd-i.cr svg{fill:#f7d873}.mkd-i.sn{box-shadow:0 0 0 1.2px #5fe39a}.mkd-i.sn svg{width:14px;height:14px;fill:none;stroke:#7df0b1;stroke-width:1.5;stroke-linecap:round}.mkd-i.sn .d{fill:#7df0b1;stroke:none}
.mkd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.pbx-l.mkd,.g3-tabs button.mkd{padding-left:8px;border-color:rgba(242,208,103,.75);background:linear-gradient(180deg,rgba(242,208,103,.24),rgba(20,16,4,.5));color:#f3eedf}
.pbx-l.mkd.sn,.g3-tabs button.mkd.sn{border-color:rgba(95,227,154,.7);background:linear-gradient(180deg,rgba(95,227,154,.2),rgba(4,20,12,.5))}
.mkd-key{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:0 2px 10px;font-size:12.5px;line-height:1.3;color:rgba(243,238,223,.74)}.mkd-key>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.mkd-key b{color:#f3eedf;font-weight:800}.g3 .mkd-key{margin:8px 0 0;justify-content:center}
.mkd-rows{display:grid;gap:6px;margin-top:10px}.mkd-row{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:linear-gradient(90deg,rgba(242,208,103,.2),rgba(0,0,0,.4));box-shadow:inset 0 0 0 1px rgba(242,208,103,.45)}
.mkd-row.sn{background:linear-gradient(90deg,rgba(95,227,154,.17),rgba(0,0,0,.4));box-shadow:inset 0 0 0 1px rgba(95,227,154,.42)}.mkd-row .mkd-t{gap:6px}.mkd-row .mkd-i{width:26px;height:26px}.mkd-row .mkd-i svg{width:17px;height:17px}.mkd-row .mkd-i.sn svg{width:20px;height:20px}
.mkd-row p{margin:0;min-width:0;font-size:13px;line-height:1.35;color:rgba(243,238,223,.84);font-variant-numeric:tabular-nums}.mkd-row p b{display:block;font-weight:800;font-size:14px;line-height:1.2;color:#f3eedf}.mkd-row p span{display:inline-block;margin-right:10px}.mkd-row em{font-style:normal;font-weight:800;color:#f3eedf}
.mkd-sc circle,.mkd-sc path{fill:none;stroke:#5fe39a;stroke-width:1.5;stroke-linecap:round;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.8))}.mkd-cw{fill:#f7d873;stroke:#3b2a05;stroke-width:1.1;stroke-linejoin:round;paint-order:stroke}`;
if (typeof document !== 'undefined' && document.getElementById && !document.getElementById('mkd-css')) { const st = document.createElement('style'); st.id = 'mkd-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }
