/* TheDesk · every character's full prediction, open to everyone once the game is over. The final it called, its box score in basketball, and its story of the game. The server
   (chat/past-lib.mjs) hands out finished games only, with no line, price or pick in them; this reads a day once and keeps it.
   Before the game is a switch of its own (gates.js, early: off). */
import { ON, PAUSED } from './gates.js?v=1';
import { story, closeness, verdict } from './story.js?v=1';
import { pbxBuild } from './pbox.js?v=3';
import { chipSvg } from './insignia.js?v=1';
export const USE = PAUSED || ON.early;
export const FROM = 'Each final was called before the game. The characters are software: their numbers come from team stats, results, injuries and public market numbers, and a story like this is written from the final each one called.';
const API = 'https://thedesk-chat.ironsilkstrategies.workers.dev', D = new Map(), BX = new Map(), iso = d => (/^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : String(d || ''));
let A = null, LAST = '';
/* { api: the server, chars: () => the characters on the public page, teamName } */
export const init = a => { const F = v => ((a.chars && a.chars()) || []).find(c => c.v === v); A = { ...a, castOf: v => { const c = F(v); return c ? { name: c.name, color: /^#[0-9a-f]{3,8}$/i.test(String(c.color || '')) ? c.color : '', chip: c.chip || c.ins || '' } : {}; }, kidOf: v => { const c = F(v); return (c && c.kid) || null; } }; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = async q => { const r = await fetch(((A && A.api) || API) + '/acct/past?' + q, { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
/* one day, as a board the app's own drawings read: its calls and picks are empty on purpose */
export async function day(d0, force) { const d = iso(d0); if (!USE || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null; const o = D.get(d); if (o && !force && Date.now() - o.at < (o.v ? 3 * 60e3 : 30e3)) return o.p || o.v;
  const n = { at: Date.now(), v: o && o.v }; D.set(d, n);
  n.p = get('d=' + d).then(j => { if (Array.isArray(j.days) && j.days.length) LAST = j.days[j.days.length - 1]; const was = new Map(((n.v || {}).games || []).map(g => [g.sp + g.game, g]));
    n.v = { d, past: 1, at: Date.now(), cast: j.cast || {}, games: (j.games || []).map(g => ({ ...g, calls: {}, picks: [], ...((was.get(g.sp + g.game) || {}).pb ? { pb: was.get(g.sp + g.game).pb } : {}) })) }; return n.v; }).catch(() => n.v || null).finally(() => { n.p = null; });
  return n.p; }
/* what's in hand for a day right now; a day not asked for yet is fetched, and `then` runs when it lands */
export function boardOn(d0, then) { if (!USE || !d0) return null; const d = iso(d0), o = D.get(d); if (!o || (!o.p && Date.now() - o.at > 3 * 60e3)) day(d).then(v => { if (v && v.games.length && then) then(v); }); return o && o.v && o.v.games.length ? o.v : null; }
export const latest = () => LAST;
/* one game's box-score numbers, fetched the first time somebody opens it */
export function box(d0, g, then) { if (!g || !g.box || g.pb) return g && g.pb; const k = iso(d0) + g.sp + g.game; if (BX.has(k)) return null; BX.set(k, 1);
  get(`d=${iso(d0)}&sp=${encodeURIComponent(g.sp)}&g=${encodeURIComponent(g.game)}`).then(j => { if (j && j.pb) { g.pb = j.pb; if (then) then(g); } }).catch(() => BX.delete(k)); return null; }

const nickOf = (sp, ab) => { const n = A && A.teamName ? A.teamName(sp, ab) : ab; return n || ab; }, COL = { ncaab: 1, ncaaf: 1 };
export const who = v => { const c = (A && A.castOf && A.castOf(v)) || {}; return { v, name: c.name || v, color: c.color || '#F2D067', chip: c.chip || '', kid: A && A.kidOf ? A.kidOf(v) : null }; };
/* the three players a character had scoring most */
export function stars(g, v) { if (!g.pb) return []; try { const b = pbxBuild(g.pb, g.sc[v], v, x => who(x).name); if (!b) return []; return [...b.a.rows.map(r => ({ n: r.n, pts: r.pts, team: 'a' })), ...b.h.rows.map(r => ({ n: r.n, pts: r.pts, team: 'h' }))].sort((x, y) => y.pts - x.pts).slice(0, 6); } catch (e) { return []; } }
export function tale(g, v, cast) { const [a, h] = String(g.game).split('@'), c = who(v), n = (cast || {})[v] || {}, nm = x => nickOf(g.sp, x), the = x => (COL[g.sp] ? { nick: nm(x), ab: x, bare: 1 } : { nick: nm(x), ab: x });
  return story({ sp: g.sp, day: g.day, a: the(a), h: the(h), f: g.f }, { v, sc: g.sc[v], kid: c.kid || n.kid }, stars(g, v)); }
/* every character on one game, closest first (by name while there's no final) */
export function rows(g, cast) { return Object.entries(g.sc || {}).map(([v, sc]) => { const c = who(v), n = (cast || {})[v] || {}; return { v, name: c.name !== v ? c.name : n.name || v, color: c.color, chip: c.chip || n.chip || '', kid: c.kid, sc, c: closeness(sc, g.fin) }; })
  .sort((x, y) => (x.c && y.c ? x.c.off - y.c.off : 0) || x.name.localeCompare(y.name)); }
export const scTxt = (g, s) => { const [a, h] = String(g.game).split('@'), A1 = nickOf(g.sp, a), H1 = nickOf(g.sp, h); return s[0] === s[1] ? `${A1} ${s[0]}, ${H1} ${s[1]}` : s[0] > s[1] ? `${A1} ${s[0]}–${s[1]}` : `${H1} ${s[1]}–${s[0]}`; };

/* the list inside an opened final. open: whose story is up · go: the attributes of the way into the 3D room */
export function listHtml(g, cast, o = {}) { const L = rows(g, cast); if (!L.length) return ''; const n = g.fin ? L.filter(x => x.c && x.c.win).length : 0, show = o.all ? L : L.slice(0, 6);
  return `<section class="pc"><h4>What the characters predicted</h4><p class="pc-n">${L.length} full ${L.length === 1 ? 'final' : 'finals'}${g.fin ? `, closest first. ${n} of ${L.length} had the winner.` : '.'} Tap one for its story.</p>
    <ul class="pc-l">${show.map(x => { const on = o.open === x.v; return `<li class="${on ? 'on' : ''}" style="--c:${esc(x.color)}"><button type="button" data-rv="say" data-v="${esc(x.v)}" aria-expanded="${on}">${chipSvg({ ...x, chip: x.chip }, 30)}<span><b>${esc(x.name)}</b><small>${esc(scTxt(g, x.sc))}</small></span><em class="${x.c ? (x.c.win ? 'w' : 'l') : ''}">${x.c ? (x.c.off ? `${x.c.off} off` : 'Dead on') : ''}</em></button>${on ? `<div class="pc-s"><q>${esc(tale(g, x.v, cast))}</q><p>${esc(verdict(g.sp, x.sc, g.fin))}</p></div>` : ''}</li>`; }).join('')}</ul>
    ${L.length > show.length ? `<button type="button" class="pc-more" data-rv="sayall">Show all ${L.length}</button>` : ''}${o.go ? `<div class="pc-go">${g.box ? `<button type="button" class="btn sm" ${o.go('box')}>🏀 Every box score</button>` : ''}<button type="button" class="btn line sm" ${o.go('all')}>🎯 See them on the ${g.sp === 'nhl' ? 'ice' : g.sp === 'nba' || g.sp === 'ncaab' ? 'court' : 'field'}</button></div>` : ''}<p class="pc-n">${FROM}</p></section>`; }
/* the best calls of a day: the closest final on each game, best first; hockey's small numbers are weighed against its own games */
export function best(B, n = 3) { const w = { nba: 1, ncaab: 1.1, nfl: 1.6, ncaaf: 1.4, nhl: 6, mlb: 5 }, seen = {}, L = []; for (const g of (B && B.games) || []) { if (!g.fin) continue; const x = rows(g, B.cast).find(r => r.c && r.c.win); if (x) L.push({ g, x, k: (x.c.off + 1) * (w[g.sp] || 1) }); }
  return L.sort((p, q) => p.k - q.k).filter(o => { const c = seen[o.x.v] = (seen[o.x.v] || 0) + 1; return c === 1; }).slice(0, n); }
export const CSS = `.pc-n{margin:4px 0 8px;font-size:13px;line-height:1.4;color:rgba(27,42,33,.72)}.pc-l{list-style:none;margin:0;padding:0;border-top:1px solid rgba(27,42,33,.14)}.pc-l li{border-bottom:1px solid rgba(27,42,33,.14)}
.pc-l button{appearance:none;border:0;background:none;width:100%;display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 0;min-height:48px;text-align:left;font:inherit;color:inherit;cursor:pointer}
.pc-l b{display:block;font-weight:700;font-size:15px;line-height:1.2}.pc-l small{display:block;font-size:13.5px;line-height:1.3;color:rgba(27,42,33,.76);font-variant-numeric:tabular-nums}.pc-l em{font-style:normal;font-weight:700;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}.pc-l em.w{color:#14663f}.pc-l em.l{color:#a5321f}
.pc-s{margin:0 0 12px;padding:12px 14px;border-radius:12px;border-left:4px solid var(--c);background:rgba(27,42,33,.06)}.pc-s q{display:block;font-size:15px;line-height:1.5;font-style:italic}.pc-s p{margin:8px 0 0;font-size:13.5px;font-weight:650}
.pc-more{appearance:none;border:0;background:none;width:100%;padding:12px 0;min-height:44px;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;color:inherit;cursor:pointer}.pc-go{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
.rv-pc{appearance:none;border:0;background:none;font:inherit;color:inherit;display:block;width:100%;text-align:left;padding:8px 0;min-height:44px;font-size:14px;line-height:1.35;cursor:pointer}.rv-pc b{font-weight:700}.rv-pc u{text-underline-offset:3px;white-space:nowrap}`;
if (typeof document !== 'undefined' && document.getElementById && !document.getElementById('pc-css')) { const st = document.createElement('style'); st.id = 'pc-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }
