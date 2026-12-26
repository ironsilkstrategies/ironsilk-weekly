/* TheDesk · the predicted side of a game's 3D room (public app v150, machine 3.5.115) — drawn inside desk/gamecast.js, shared by both apps.
   Dec 25, 10:42 AM, Chris: "How do I get to the 3d predicted scores gamecast feature … I can't find it on the machine or the public app",
   and then: "Add the 3D button". The predicted box scores sat a scroll down inside an opened card and the gamecast only showed once a
   game had started, so neither could be found. Now every game card has one button, and it opens one room with three sides:
   · Box scores (NBA and college basketball): every character's own box on the 3D court, on the home team's real floor
   · Everyone's final (every sport): each character's chip standing on the home field, court or ice at the margin it calls, with the
     book's line as a gold wall across it, and the real score as a red one once the game is on
   · Live: the 3D gamecast
   Everything here is what the characters already called: it makes no pick and changes none. Pure functions (no network), so it tests in
   plain Node; the chips' gradients are added to the page by insignia.js. */
import { scene as field3, P as FP } from './field3d.js?v=4';
import { court as court3, rink as rink3, BB, NH } from './arena3d.js?v=3';
import { chipSvg } from './insignia.js?v=1';
import { pbxHtml, pbxPills, pbxW, teamColor } from './pbox.js?v=3';
import { marked, markOrder, tabMarks, tabClass, markKey, markRows, chipMarks } from './marks.js?v=1';

const W = 400, r1 = n => Math.round(n * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ok = n => n != null && n !== '' && isFinite(+n);
const minus = s => String(s).replace(/(^|\s)-(?=\d)/g, '$1−');
const bare = n => String(n || '').replace(/^The /, '');
const half = n => (Number.isInteger(n) ? String(n) : (Math.round(n * 10) / 10).toFixed(1));
const mid = L => { const s = [...L].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };

/* ── each sport's floor ── P: the floor's own camera · L, F: its length and width · mid: the middle · half: how far a chip may stand from
   it · min: the smallest margin the floor's ends stand for · step: the marks across it · vb: the picture's window */
const plain = d => ({ ...d, a: { ...d.a, logo: '' }, h: { ...d.h, logo: d.neutral ? '' : d.h.logo }, tags: false });
const FB = { P: FP, L: 100, F: 53.3, half: 44, min: 14, step: 7, unit: 'point', vb: [64, 150], draw: d => field3(plain(d), { label: 'The field' }) };
const HOOP = { P: BB.P, L: 94, F: 50, half: 43, min: 15, step: 5, unit: 'point', vb: [70, 166], draw: d => court3(plain(d), { shots: [], label: 'The court' }).svg };
const ICE = { P: NH.P, L: 200, F: 85, half: 84, min: 3, step: 1, unit: 'goal', vb: [74, 154], draw: d => rink3(plain(d), { shots: [], label: 'The rink' }).svg };
export const SURF = { nfl: FB, ncaaf: FB, nba: HOOP, ncaab: HOOP, nhl: ICE };
export const isHoop = sp => sp === 'nba' || sp === 'ncaab';
const START = { nba: 'Tip-off', ncaab: 'Tip-off', nhl: 'Puck drop', nfl: 'Kickoff', ncaaf: 'Kickoff', mlb: 'First pitch' };

/* a game drawn before ESPN has answered (or when it can't): the two teams in their own colors, no logos */
export function dOf(pd) { const t = x => ({ id: '', ab: x.ab, name: x.nick || x.ab, nick: x.nick || x.ab, city: '', color: teamColor(pd.sp, x.ab), alt: '#ffffff', raw: '', raw2: '', logo: '', score: 0 });
  return { sp: pd.sp, a: t(pd.a), h: t(pd.h), state: 'pre', detail: '', start: pd.start || '', wp: null, shots: [], feed: [], drives: [], sit: null, thin: 1 }; }

/* the book's line as the home side's margin: "CHI −3.5" → 3.5, "SA −4.5" at NY → −4.5 */
export function lineOf(pd) { const L = pd.ln || {}; if (!ok(L.line)) return null; const n = Math.abs(+L.line); if (!n || !L.fav) return 0; return L.fav === pd.h.ab ? n : L.fav === pd.a.ab ? -n : null; }
const byTxt = (pd, m) => (m === 0 ? 'Dead even' : `${m > 0 ? pd.h.ab : pd.a.ab} by ${half(Math.abs(m))}`);
const spTxt = (pd, m) => (m == null ? '' : m === 0 ? 'pick’em' : `${m > 0 ? pd.h.ab : pd.a.ab} −${half(Math.abs(m))}`);

/* where every chip stands: its margin sets how far along the floor (exactly), and chips that would cover each other step nearer or
   farther. Returns [{ v, x, y, s, m }] on the picture, far ones first */
export function stand(S, chars, k) {
  const rows = [.5, .3, .7, .12, .88, .4, .6, .2, .8, .97], put = [], R = 9.4;
  for (const c of [...chars].map(c => ({ c, m: c.sc[1] - c.sc[0] })).sort((x, y) => Math.abs(x.m) - Math.abs(y.m) || x.m - y.m || String(x.c.v).localeCompare(y.c.v))) {
    const u = S.L / 2 + Math.max(-S.half, Math.min(S.half, c.m * k)); let best = null;
    for (const f of rows) { const v = f * S.F, [x, y] = S.P(u, v), s = .82 + .3 * f;
      /* how much of a chip already standing this one would cover (or be covered by) */
      const hit = put.reduce((t, q) => { const dx = Math.abs(q.x - x), dy = Math.abs(q.y - y), w = R * (q.s + s) * .96, h = R * (q.s + s) * .78; return t + (dx < w && dy < h ? (1 - dx / w) * (1 - dy / h) : 0); }, 0);
      if (!best || hit < best.hit - 1e-6) best = { x, y, s, f, hit }; if (!hit) break; }
    put.push({ v: c.c.v, c: c.c, m: c.m, r: R * best.s, ...best }); }
  return put.sort((a, b) => a.y - b.y); }

/* a wall of light across the floor at one margin, its label on top at the far side */
function wall(S, u, cls, label, ly) { const [x0, y0] = S.P(u, 0), [x1, y1] = S.P(u, S.F), w = pbxW(label) * 9.6 + 14, bx = Math.max(3, Math.min(W - w - 3, x0 - w / 2));
  return { back: `<g class="g3-wall ${cls}"><path d="M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}L${r1(x1)} ${r1(y1 - 30)}L${r1(x0)} ${r1(y0 - 22)}Z" class="g3-wf"/><path d="M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}" class="g3-wl"/></g>`,
    top: `<g class="g3-wall ${cls}"><path d="M${r1(x0)} ${r1(y0 - 22)}V${r1(ly + 13)}" class="g3-ws"/><rect x="${r1(bx)}" y="${r1(ly)}" width="${r1(w)}" height="14" rx="7" class="g3-wt"/><text x="${r1(bx + w / 2)}" y="${r1(ly + 10.1)}" text-anchor="middle" class="g3-wx">${esc(label)}</text></g>`, bx, w }; }

/* the floor with everyone's final on it. o: { sel: the character picked, anim } */
export function stage(d, pd, o = {}) {
  const S = SURF[pd.sp]; if (!S) return '';
  const C = pd.chars || [], bk = lineOf(pd), live = d.state !== 'pre' && !d.thin, now = live ? d.h.score - d.a.score : null, mg = C.map(c => c.sc[1] - c.sc[0]);
  const far = Math.max(S.min, ...mg.map(Math.abs), bk == null ? 0 : Math.abs(bk)), top = Math.min(far, S.min * 2.6), k = S.half / top, U = m => S.L / 2 + Math.max(-S.half, Math.min(S.half, m * k));
  let [y0, h] = S.vb; const out = [];
  const step = top > S.step * 4.2 ? S.step * 2 : S.step;
  /* each half in the color of the team that wins there, and the marks across it */
  const tint = (u0, u1, c) => `<path d="M${S.P(u0, 0).map(r1).join(' ')}L${S.P(u1, 0).map(r1).join(' ')}L${S.P(u1, S.F).map(r1).join(' ')}L${S.P(u0, S.F).map(r1).join(' ')}Z" fill="${c}" class="g3-tint"/>`;
  out.push(tint(S.L / 2 - S.half, S.L / 2, d.a.color), tint(S.L / 2, S.L / 2 + S.half, d.h.color));
  const ny = S.P(0, S.F)[1]; let marks = '';
  for (let m = step; m <= top + 1e-6; m += step) for (const s of [-1, 1]) { const u = S.L / 2 + s * m * k, [a0, b0] = S.P(u, 0), [a1, b1] = S.P(u, S.F); marks += `M${r1(a0)} ${r1(b0)}L${r1(a1)} ${r1(b1)}`;
    out.push(`<text x="${r1(a1)}" y="${r1(b1 + 11)}" text-anchor="middle" class="g3-tk">${m}</text>`); }
  const [zx0, zy0] = S.P(S.L / 2, 0), [zx1, zy1] = S.P(S.L / 2, S.F);
  out.push(`<path d="${marks}" class="g3-mk"/><path d="M${r1(zx0)} ${r1(zy0)}L${r1(zx1)} ${r1(zy1)}" class="g3-zero"/><text x="${r1(zx1)}" y="${r1(zy1 + 11)}" text-anchor="middle" class="g3-tk z">EVEN</text>`);
  /* the walls: the book's number, the score right now (or the final); two labels that would touch go one over the other */
  const flags = []; if (bk != null) flags.push([bk, 'bk', `BOOK ${spTxt(pd, bk)}`]);
  if (pd.read && !C.length) flags.push([pd.read.h - pd.read.a, 'rd', `SHEET ${byTxt(pd, pd.read.h - pd.read.a)}`]);
  if (now != null) flags.push([now, 'nw', `${d.state === 'post' ? 'FINAL' : 'NOW'} ${now === 0 ? 'EVEN' : byTxt(pd, now)}`]);
  const walls = []; for (const [m, cls, t] of flags) { const w0 = wall(S, U(m), cls, t, y0 + 1), hit = walls.some(w => w0.bx < w.bx + w.w + 4 && w.bx < w0.bx + w0.w + 4); if (hit) { y0 -= 17; h += 17; } walls.push(hit ? wall(S, U(m), cls, t, y0 + 1) : w0); }
  out.push(walls.map(w => w.back).join(''));
  /* the chips */
  const put = stand(S, C, k), sel = put.find(q => q.v === o.sel);
  const chip = (q, i) => { const r = q.r * (q === sel ? 1.22 : 1), cy = q.y - r + 1.2;
    return `<g class="g3-chip${q === sel ? ' on' : sel ? ' dim' : ''}${o.anim ? ' go' : ''}" style="--i:${i}" data-gc="who" data-v="${esc(q.v)}" role="button" tabindex="0" aria-label="${esc(`${bare(q.c.name)}: ${d.a.ab} ${q.c.sc[0]}, ${d.h.ab} ${q.c.sc[1]}`)}"><ellipse cx="${r1(q.x)}" cy="${r1(q.y + .6)}" rx="${r1(r * .8)}" ry="${r1(r * .22)}" class="g3-sh"/><circle cx="${r1(q.x)}" cy="${r1(cy)}" r="${r1(r + 5)}" fill="transparent"/><g class="g3-c" transform="translate(${r1(q.x - r)} ${r1(cy - r)})">${chipSvg(q.c, r1(r * 2))}</g>${chipMarks(q.c, q.x, cy, r)}</g>`; };
  put.filter(q => q !== sel).forEach((q, i) => out.push(chip(q, i)));
  out.push(walls.map(w => w.top).join(''));
  if (sel) { out.push(chip(sel, 0)); const t = `${bare(sel.c.name).toUpperCase()} ${sel.c.sc[0]}–${sel.c.sc[1]}`, w = pbxW(t) * 10 + 16, bx = Math.max(3, Math.min(W - w - 3, sel.x - w / 2)), by = Math.max(y0 + 17, sel.y - sel.r * 2.44 - (marked(sel.c) ? 27 : 17));
    out.push(`<g class="g3-pin"><rect x="${r1(bx)}" y="${r1(by)}" width="${r1(w)}" height="14.5" rx="7.2" style="stroke:${esc(sel.c.color || '#f2d067')}"/><text x="${r1(bx + w / 2)}" y="${r1(by + 10.6)}" text-anchor="middle">${esc(t)}</text></g>`); }
  const foot = ny + 24, [lx] = S.P(-2, S.F), [rx] = S.P(S.L + 2, S.F);
  out.push(`<text x="${r1(Math.max(6, lx))}" y="${r1(foot)}" class="g3-side"><tspan fill="${d.a.color}">■</tspan> ◂ ${esc(d.a.ab)} WINS BY</text><text x="${r1(Math.min(W - 6, rx))}" y="${r1(foot)}" text-anchor="end" class="g3-side">${esc(d.h.ab)} WINS BY ▸ <tspan fill="${d.h.color}">■</tspan></text>`);
  h = Math.max(h, foot + 6 - y0);
  return S.draw(d).replace(/viewBox="[^"]*"/, `viewBox="0 ${r1(y0)} ${W} ${r1(h)}"`).replace(/aria-label="[^"]*"/, `aria-label="${esc(C.length ? `Where ${C.length} characters put the final: ${sides(d, pd).win.map(x => `${x.t} ${x.n}`).join(', ')}` : 'The home floor with the book’s line across it')}"`).replace(/role="img"/, 'role="group"').replace(/<\/svg>\s*$/, out.join('') + '</svg>');
}

/* who has whom, by the final scores they call: the winner, the book's spread, the book's total */
export function sides(d, pd) {
  const C = pd.chars || [], bk = lineOf(pd), tot = pd.ln && ok(pd.ln.tot) ? +pd.ln.tot : null, n = f => C.filter(f).length, m = c => c.sc[1] - c.sc[0], t = c => c.sc[0] + c.sc[1], keep = L => L.filter(x => x.n);
  return { win: keep([{ t: d.a.ab, n: n(c => m(c) < 0), c: d.a.color }, { t: 'Tie', n: n(c => m(c) === 0) }, { t: d.h.ab, n: n(c => m(c) > 0), c: d.h.color }]),
    spr: bk ? keep([{ t: `${d.a.ab} ${bk > 0 ? '+' : '−'}${half(Math.abs(bk))}`, n: n(c => m(c) < bk), c: d.a.color }, { t: 'On the number', n: n(c => m(c) === bk) }, { t: `${d.h.ab} ${bk > 0 ? '−' : '+'}${half(Math.abs(bk))}`, n: n(c => m(c) > bk), c: d.h.color }]) : [],
    tot: tot != null ? keep([{ t: `Under ${half(tot)}`, n: n(c => t(c) < tot), c: '#3a6ea5' }, { t: 'On the number', n: n(c => t(c) === tot) }, { t: `Over ${half(tot)}`, n: n(c => t(c) > tot), c: '#b3541e' }]) : [] }; }
/* dark words on a light team color (Spurs silver, Packers gold), white on the rest */
const pale = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return false; const n = parseInt(m[1], 16), f = x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16 & 255) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255) > .42; };
const bars = (lab, L) => (L.length ? `<div class="g3-bar"><small>${esc(lab)}</small><div>${L.map(x => `<span${pale(x.c) ? ' class="pl"' : ''} style="flex-grow:${x.n};--tc:${x.c || '#59645d'}"><b>${x.n}</b> ${esc(x.t)}</span>`).join('')}</div></div>` : '');

/* the middle of the room: the middle away score and the middle home score of everyone who called it */
export const middle = pd => { const C = pd.chars || []; return C.length ? [Math.round(mid(C.map(c => +c.sc[0]))), Math.round(mid(C.map(c => +c.sc[1])))] : null; };
const when = (d, pd) => { const t = Date.parse(d.start || '') || +pd.t || 0; return t ? new Date(t).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : ''; };
/* the line that says where the real game is */
export function nowTxt(d, pd) { return d.state === 'in' ? `<b class="lv">● Now ${esc(d.a.ab)} ${d.a.score}–${d.h.score} ${esc(d.h.ab)}</b> ${esc(d.detail)}` : d.state === 'post' ? `<b>Final ${esc(d.a.ab)} ${d.a.score}–${d.h.score} ${esc(d.h.ab)}</b>` : `${START[pd.sp] || 'Starts'}${when(d, pd) ? ` <b>${esc(when(d, pd))}</b>` : ''}`; }
const mark = t => `<span class="gc3-mk big" style="--tc:${t.color}">${t.logo ? `<img src="${esc(t.logo)}" alt="" onerror="this.remove()">` : ''}<b>${esc(t.ab)}</b></span>`;
function bug(d, pd, sc, who, sub) { let tag = 'Predicted'; if (!sc && pd.read) { sc = [pd.read.a, pd.read.h]; tag = 'Projected'; who = 'From the sheet'; } const m = sc ? sc[1] - sc[0] : null;
  return `<div class="gc-bug gc3-bug g3-bug"><div class="gc3-side a">${mark(d.a)}<div class="gc3-sc"><em>${sc ? sc[0] : '–'}</em></div></div><div class="gc3-mid"><span class="g3-tag">${sc ? tag : 'Before the game'}</span>${sc ? `<b class="g3-by">${m ? esc(byTxt(pd, m)) : 'Dead even'}</b><span class="gc3-spot">Total ${sc[0] + sc[1]}</span>` : ''}${who ? `<span class="g3-who">${esc(who)}</span>` : ''}${sub || ''}</div><div class="gc3-side h">${mark(d.h)}<div class="gc3-sc"><em>${sc ? sc[1] : '–'}</em></div></div></div>`; }
const nowLine = (d, pd) => `<p class="g3-now">${nowTxt(d, pd)}</p>`;

/* one character's call, in full: its score, its bets on the game and its own words */
function callCard(d, pd, c) {
  const m = c.sc[1] - c.sc[0], bk = lineOf(pd), P = (c.calls || []).map(x => `<span class="g3-pk${x.hit === true ? ' w' : x.hit === false ? ' l' : ''}">${x.hit === true ? '✓ ' : x.hit === false ? '✗ ' : ''}<b>${esc(minus(x.pick))}</b>${ok(x.price) ? ` ${esc(minus((+x.price > 0 ? '+' : '') + x.price))}` : ''}${ok(x.p) ? ` <i>${Math.round(+x.p * 100)}%</i>` : ''}</span>`).join(''), q = (c.calls || []).map(x => x.q).find(Boolean);
  const off = d.state === 'post' && !d.thin ? Math.abs(c.sc[0] - d.a.score) + Math.abs(c.sc[1] - d.h.score) : null;
  return `<article class="g3-card" style="--c:${esc(c.color || '#f2d067')}">${chipSvg(c, 46)}<div><h3>${esc(c.name)}</h3><p class="g3-line"><b>${esc(d.a.ab)} ${c.sc[0]} – ${c.sc[1]} ${esc(d.h.ab)}</b> ${esc(m ? byTxt(pd, m) : 'Dead even')}${bk != null && bk !== 0 ? `, ${Math.abs(m - bk) < 1e-9 ? 'right on the book’s line' : `${half(Math.abs(m - bk))} on the ${esc(m > bk ? d.h.ab : d.a.ab)} side of the book`}` : ''}${off != null ? ` · missed the final by ${off}` : ''}</p>${markRows(c)}${P ? `<div class="g3-pks">${P}</div>` : ''}${q ? `<q>${esc(q)}</q>` : ''}</div></article>`; }
const tabs = (pd, sel) => `<div class="g3-tabs" role="group" aria-label="Whose final">${[`<button type="button" data-gc="who" data-v="" aria-pressed="${!sel}">Everyone</button>`, ...markOrder(pd.chars).map(c => `<button type="button" class="${tabClass(c).trim()}" data-gc="who" data-v="${esc(c.v)}" aria-pressed="${sel === c.v}" style="--c:${esc(c.color || '#d8c690')}"><i></i>${tabMarks(c)}${esc(bare(c.name))} <b>${c.sc[0]}–${c.sc[1]}</b></button>`)].join('')}</div>${markKey(pd.chars)}`;

/* every total against the book's number, on one line */
export function totals(d, pd, sel) { const C = pd.chars || [], tot = pd.ln && ok(pd.ln.tot) ? +pd.ln.tot : null; if (C.length < 2) return '';
  const T = C.map(c => c.sc[0] + c.sc[1]), fin = d.state === 'post' && !d.thin ? d.a.score + d.h.score : null, all = [...T, ...(tot != null ? [tot] : []), ...(fin != null ? [fin] : [])], lo = Math.min(...all), hi = Math.max(...all), pad = Math.max(1, (hi - lo) * .08), X = n => 14 + (n - lo + pad) / (hi - lo + 2 * pad) * (W - 28);
  const seen = {}, dots = C.map((c, i) => { const j = seen[T[i]] = (seen[T[i]] || 0) + 1; return { c, x: X(T[i]), y: 40 - (j - 1) * 9 }; }), rise = Math.max(0, Math.max(...Object.values(seen)) - 3) * 9;
  const flag = (n, cls, t) => { const x = X(n), w = t.length * 5.6 + 12, bx = Math.max(2, Math.min(W - w - 2, x - w / 2)); return `<g class="g3-wall ${cls}"><path d="M${r1(x)} ${-rise}V48" class="g3-wl"/><rect x="${r1(bx)}" y="50" width="${r1(w)}" height="14" rx="7" class="g3-wt"/><text x="${r1(bx + w / 2)}" y="60.1" text-anchor="middle" class="g3-wx">${esc(t)}</text></g>`; };
  const F = []; if (tot != null) F.push(flag(tot, 'bk', `BOOK ${half(tot)}`)); if (fin != null) F.push(flag(fin, 'nw', `FINAL ${fin}`).replace(/y="50"/, 'y="66"').replace(/y="60.1"/, 'y="76.1"').replace('V48', 'V66'));
  return `<div class="g3-tot"><h3>Total ${pd.sp === 'nhl' ? 'goals' : pd.sp === 'mlb' ? 'runs' : 'points'}</h3><svg viewBox="0 ${-8 - rise} ${W} ${(fin != null ? 90 : 74) + rise}" role="img" aria-label="Every character’s total, from ${lo} to ${hi}"><path d="M8 45H${W - 8}" class="g3-ax"/>${F.join('')}${dots.map(q => `<circle cx="${r1(q.x)}" cy="${q.y}" r="${sel === q.c.v ? 5.6 : 4}" fill="${esc(q.c.color || '#d8c690')}" class="g3-dt${sel === q.c.v ? ' on' : sel ? ' dim' : ''}"><title>${esc(`${bare(q.c.name)} ${q.c.sc[0] + q.c.sc[1]}`)}</title></circle>`).join('')}<text x="8" y="${tot != null || fin != null ? 60 : 58}" class="g3-tk" text-anchor="start">${lo}</text><text x="${W - 8}" y="${tot != null || fin != null ? 60 : 58}" class="g3-tk" text-anchor="end">${hi}</text></svg></div>`; }

/* who was closest, once it's final */
function closest(d, pd) { if (d.state !== 'post' || d.thin || !(pd.chars || []).length) return ''; const L = pd.chars.map(c => ({ c, o: Math.abs(c.sc[0] - d.a.score) + Math.abs(c.sc[1] - d.h.score) })).sort((x, y) => x.o - y.o), b = L[0], T = L.filter(x => x.o === b.o);
  return `<p class="g3-best">🎯 ${b.o ? `Closest to the final: <b>${T.slice(0, 3).map(x => esc(x.c.name)).join(', ')}</b>, off by ${b.o} ${pd.sp === 'nhl' ? 'goal' : 'point'}${b.o === 1 ? '' : 's'} in all` : `<b>${T.map(x => esc(x.c.name)).join(', ')}</b> called it dead on`}</p>`; }

/* ── the two predicted sides ── d: the game (gamecast.js's shape, or dOf(pd)) */
const msg = pd => (pd.msg ? `<div class="g3-msg"><b>${esc(pd.msg.h)}</b><p>${esc(pd.msg.p)}</p>${pd.msg.b ? `<div>${pd.msg.b}</div>` : ''}</div>` : '');
export function allHtml(d, pd, o = {}) {
  const C = pd.chars || [], sel = C.find(c => c.v === o.sel), sc = sel ? sel.sc : middle(pd), st = stage(d, pd, { sel: sel && sel.v, anim: o.anim }), X = sides(d, pd), kind = isHoop(pd.sp) ? 'hard' : pd.sp === 'nhl' ? 'ice' : '';
  const head = bug(d, pd, sc, sel ? sel.name : C.length ? `Middle of ${C.length} calls` : '') + nowLine(d, pd);
  const key = C.length ? `<p class="gc-key">Each chip is one character, standing at the margin it calls. Tap one for its score and its bets.${C.some(marked) ? ' One wearing a crown is #1 in a kind of bet it makes on this game; one in a green scope is a Sniper there.' : ''}${lineOf(pd) != null && st ? ' The gold wall is the book’s line' : ''}${d.state !== 'pre' && !d.thin && st ? `, the red one is the ${d.state === 'post' ? 'final' : 'score right now'}` : ''}${lineOf(pd) != null && st ? '.' : ''}</p>` : '';
  return `<div class="gc3-scene gc-stage a3-scene g3 ${kind}" style="--ca:${d.a.color};--ch:${d.h.color}">${head}${C.length ? tabs(pd, sel ? sel.v : '') : ''}${st ? `<div class="gc3-stage g3-stage">${st}</div>` : ''}${sel ? callCard(d, pd, sel) : closest(d, pd)}${msg(pd)}</div>${C.length ? `<div class="g3-under">${key}${bars('Who wins', X.win)}${bars('Against the spread', X.spr)}${bars('Over or under', X.tot)}${totals(d, pd, sel && sel.v)}</div>` : ''}`;
}
/* the home team's floor drawn once and stood under every character's box (each box reuses it), the players' pins on top. It carries the
   machine's own class (gcx), because the machine's rules are written under it and a reused drawing can't see what's above it on the page */
const inner = s => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/this\.previousSibling\.style\.display=''/g, "var p=this.previousSibling;if(p&&p.style)p.style.display=''");   /* a reused copy of a logo that won't load has no sibling to show */
export function boxHtml(d, pd) {
  const home = !d.thin && (d.floor || d.h.logo), fl = home ? `<svg width="0" height="0" class="g3-def" aria-hidden="true" focusable="false"><g id="g3floor" class="gcx">${inner(HOOP.draw({ ...d, tags: false }))}</g></svg>` : '';
  const pins = L => pbxPills([...L].reverse().map(p => { const [x, y] = BB.P(p.u, p.v), sc = .86 + .3 * (p.v / 50); return { x, y1: y, y: y - 23 * sc, sc, fs: 8.8 * sc, c: p.c, t: `${p.t} ${p.n}` }; }), W).reverse()
    .map(p => `<g class="g3-pp${pale(p.c) ? ' pl' : ''}"><ellipse cx="${r1(p.x)}" cy="${r1(p.y1)}" rx="${r1(5 * p.sc)}" ry="${r1(1.8 * p.sc)}" fill="${p.c}"/><path d="M${r1(p.x)} ${r1(p.y1)}V${r1(p.y0 + p.h)}"/><rect x="${r1(p.x0)}" y="${r1(p.y0)}" width="${r1(p.w)}" height="${r1(p.h)}" rx="${r1(p.h / 2)}" fill="${p.c}"/><text x="${r1(p.x0 + p.w / 2)}" y="${r1(p.y0 + p.h * .73)}" style="font-size:${r1(p.fs)}px">${esc(p.t)}</text></g>`).join('');
  const court = home ? L => `<svg class="gc-svg a3 a3-court" viewBox="0 70 400 160" role="img" aria-label="The home floor: each team’s five most-used players with the points this character gives them"><use href="#g3floor"/>${pins(L)}</svg>` : null;
  const h = pd.base && (pd.chars || []).length ? pbxHtml({ sp: pd.sp, id: 'g3' + pd.key, a: { ab: pd.a.ab, nick: pd.a.nick, color: d.a.color }, h: { ab: pd.h.ab, nick: pd.h.nick, color: d.h.color }, base: pd.base, chars: pd.chars, props: pd.props || {}, cast: pd.cast, court }) : '';
  if (h) return `${nowLine(d, pd)}${fl}${h}`;
  return `<div class="gc3-scene gc-stage a3-scene g3 hard" style="--ca:${d.a.color};--ch:${d.h.color}">${bug(d, pd, middle(pd), (pd.chars || []).length ? `Middle of ${pd.chars.length} calls` : '')}${nowLine(d, pd)}<div class="gc3-stage g3-stage">${stage(d, pd)}</div>${msg((pd.chars || []).length ? { msg: { h: 'No box scores for this game yet', p: 'The characters have called their finals, but there aren’t enough player numbers on file for both teams to fill a box. Every character’s final is one tap away.', b: '<button type="button" class="g3-btn" data-gc="g3" data-v="all">🎯 See everyone’s final</button>' } } : pd)}</div>`;
}
/* the switch between the sides */
export function sideTabs(sp, on, d) { const L = [...(isHoop(sp) ? [['box', '🏀 Box scores']] : []), ['all', '🎯 Everyone’s final'], ['live', d && d.state === 'in' ? '<i class="g3-dot"></i>Live' : '📺 Live']];
  return `<div class="g3-sw" role="group" aria-label="Predicted or live">${L.map(([k, l]) => `<button type="button" data-gc="g3" data-v="${k}" aria-pressed="${k === on}">${l}</button>`).join('')}</div>`; }

export const CSS = `.g3-sw{display:flex;gap:4px;margin:0 0 10px;padding:4px;border-radius:14px;background:rgba(0,0,0,.36);box-shadow:inset 0 0 0 1px rgba(243,238,223,.14)}
.g3-sw button{flex:1 1 auto;min-width:0;appearance:none;border:0;background:none;color:rgba(243,238,223,.78);font-weight:800;font-size:13.5px;line-height:1.1;padding:12px 6px;border-radius:11px;cursor:pointer;white-space:nowrap}
@media (max-width:350px){.g3-sw button{font-size:12px;padding:12px 2px}.g3-bug .gc3-sc em{font-size:40px}.g3-bug .gc3-side{gap:6px}.g3-bug .gc3-mk{min-width:0}}
.g3-sw button[aria-pressed="true"]{background:linear-gradient(180deg,#f6dc86,#c4932a);color:#1b1405}.g3-dot{display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#ff4b3a;box-shadow:0 0 0 0 rgba(255,75,58,.7);animation:g3dot 1.6s ease-out infinite}
.g3-tag{font-weight:800;font-size:11px;line-height:1;letter-spacing:.1em;text-transform:uppercase;color:#1b1405;background:#f2d067;border-radius:999px;padding:4px 9px 3px}
.g3-by{font:900 25px/1 var(--display);letter-spacing:.02em;color:#f3eedf;margin-top:3px}.g3-who{font-size:12px;line-height:1.2;color:rgba(243,238,223,.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:36vw}
.g3-now{margin:8px 0 0;text-align:center;font-size:13.5px;line-height:1.3;color:rgba(243,238,223,.8)}.g3-now b{color:#f3eedf;font-weight:800}.g3-now b.lv{color:#ff8f80}
.g3-tabs{display:flex;gap:6px;overflow-x:auto;margin:12px -12px 0;padding:0 12px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.g3-tabs::-webkit-scrollbar{display:none}
.g3-tabs button{flex:0 0 auto;appearance:none;display:flex;align-items:center;gap:6px;padding:10px 12px;border-radius:999px;border:1px solid rgba(243,238,223,.18);background:rgba(0,0,0,.34);color:rgba(243,238,223,.8);font-weight:700;font-size:13px;line-height:1;white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums}
.g3-tabs i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}.g3-tabs b{color:#f3eedf;font-weight:800}.g3-tabs button[aria-pressed="true"]{background:#f3eedf;color:#14231b;border-color:#f3eedf}.g3-tabs button[aria-pressed="true"] b{color:#14231b}
.g3-stage{margin-top:8px}.g3-stage .f3-num,.g3-stage .f3-hash,.g3-stage .a3-tbt,.g3-stage .a3-tbf,.g3-stage .a3-tbt+.a3-tbf+.a3-ad{display:none}.g3-stage .f3-yl{opacity:.35}
.g3-tint{opacity:.2;mix-blend-mode:multiply}.g3-mk{fill:none;stroke:rgba(255,255,255,.5);stroke-width:.8;stroke-dasharray:2.4 2.4}.g3-zero{fill:none;stroke:#fff;stroke-width:1.4;opacity:.9}
.g3-tk{font-weight:800;font-size:9px;fill:rgba(243,238,223,.86);font-variant-numeric:tabular-nums}.g3-tk.z{fill:#f3eedf;letter-spacing:.06em;font-size:8.4px}.g3-side{font-weight:800;font-size:9.4px;letter-spacing:.05em;fill:#f3eedf}
.g3-wall .g3-wf{fill:var(--w);opacity:.26}.g3-wall .g3-wl{fill:none;stroke:var(--w);stroke-width:2;filter:drop-shadow(0 0 2.5px var(--w))}.g3-wall .g3-ws{fill:none;stroke:var(--w);stroke-width:1.2}.g3-wall .g3-wt{fill:var(--w);stroke:rgba(0,0,0,.35);stroke-width:.6}
.g3-wall{--w:#f2d067}.g3-wall.nw{--w:#ff5a47}.g3-wall.rd{--w:#9fd0ff}.g3-wx{font-weight:800;font-size:9.4px;letter-spacing:.02em;fill:#14110c}
.g3-chip{cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}.g3-chip:focus-visible .g3-c{filter:drop-shadow(0 0 3px #fff)}.g3-chip.dim{opacity:.42}.g3-chip.on .g3-c{filter:drop-shadow(0 0 4px rgba(255,240,190,.95))}.g3-sh{fill:rgba(0,0,0,.45)}
.g3-chip.go .g3-c{animation:g3drop .5s calc(var(--i) * 45ms) cubic-bezier(.3,1.5,.5,1) both}
.g3-pin rect{fill:#0d1a13;stroke-width:1.4}.g3-pin text{font-weight:800;font-size:9.8px;letter-spacing:.02em;fill:#fff}
.g3-card{display:grid;grid-template-columns:46px minmax(0,1fr);gap:12px;margin:10px 0 0;padding:12px;border-radius:14px;background:rgba(0,0,0,.42);border-left:4px solid var(--c)}.g3-card h3{margin:0;font-weight:800;font-size:16px;line-height:1.15;color:#f3eedf}
.g3-line{margin:4px 0 0;font-size:13.5px;line-height:1.4;color:rgba(243,238,223,.84)}.g3-line b{color:#f3eedf;font-weight:800;white-space:nowrap}.g3-pks{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.g3-pk{padding:6px 9px;border-radius:9px;background:rgba(243,238,223,.1);font-size:12.5px;line-height:1.1;color:rgba(243,238,223,.8);white-space:nowrap}.g3-pk b{color:#f3eedf;font-weight:800}.g3-pk i{font-style:normal;color:#f2d067;font-weight:800}.g3-pk.w{background:rgba(61,220,132,.2)}.g3-pk.l{background:rgba(240,86,60,.22)}
.g3-card q{display:block;margin-top:8px;font-size:13.5px;line-height:1.4;font-style:italic;color:rgba(243,238,223,.86)}.g3-best{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:rgba(242,208,103,.14);font-size:13.5px;line-height:1.35;color:rgba(243,238,223,.9)}.g3-best b{color:#f3eedf}
.g3-msg{margin:10px 0 2px;padding:14px;border-radius:14px;background:rgba(0,0,0,.46);box-shadow:inset 0 0 0 1px rgba(242,208,103,.4)}.g3-msg>b{display:block;font-weight:800;font-size:16px;line-height:1.25;color:#f3eedf}.g3-msg p{margin:6px 0 0;font-size:14px;line-height:1.45;color:rgba(243,238,223,.84)}.g3-msg>div{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.g3-btn{appearance:none;border:0;border-radius:999px;padding:12px 16px;background:linear-gradient(180deg,#f6dc86,#c4932a);color:#1b1405;font-weight:800;font-size:14px;line-height:1;cursor:pointer}.g3-btn.ln{background:none;color:#f2d067;box-shadow:inset 0 0 0 1.5px rgba(242,208,103,.6)}
.g3-under{margin-top:12px}.g3-bar{margin-top:12px}.g3-bar small{display:block;margin-bottom:5px;font-weight:700;font-size:12.5px;color:rgba(243,238,223,.78)}.g3-bar>div{display:flex;gap:3px;border-radius:10px;overflow:hidden}
.g3-bar span{flex:1 1 0;min-width:max-content;padding:9px 10px;background:var(--tc);color:#fff;font-weight:700;font-size:13px;line-height:1;text-shadow:0 1px 2px rgba(0,0,0,.65);white-space:nowrap}.g3-bar span:last-child:not(:first-child){text-align:right}.g3-bar span b{font-weight:900;font-size:15px}.g3-bar span.pl{color:#14110c;text-shadow:none}
.g3-tot{margin-top:16px}.g3-tot h3{margin:0 0 2px;font-weight:700;font-size:12.5px;color:rgba(243,238,223,.78)}.g3-tot svg{display:block;width:100%;height:auto;overflow:visible}.g3-ax{fill:none;stroke:rgba(243,238,223,.4);stroke-width:1.2}.g3-dt{stroke:#06190f;stroke-width:1}.g3-dt.on{stroke:#fff;stroke-width:1.6}.g3-dt.dim{opacity:.4}
.g3-def{position:absolute;width:0;height:0}.g3-pp{filter:drop-shadow(0 2px 2px rgba(0,0,0,.55))}.g3-pp path{fill:none;stroke:rgba(255,255,255,.85);stroke-width:1}.g3-pp rect{stroke:rgba(255,255,255,.85);stroke-width:.7}.g3-pp text{fill:#fff;font-weight:800;text-anchor:middle;paint-order:stroke;stroke:rgba(0,0,0,.4);stroke-width:1.6px}.g3-pp.pl text{fill:#14110c;stroke:none}
@keyframes g3drop{from{opacity:0;translate:0 -26px}to{opacity:1;translate:0 0}}@keyframes g3dot{100%{box-shadow:0 0 0 7px rgba(255,75,58,0)}}
@media (prefers-reduced-motion:reduce){.g3-chip.go .g3-c,.g3-dot{animation:none}}`;
if (typeof document !== 'undefined' && document.getElementById && !document.getElementById('g3-css')) { const st = document.createElement('style'); st.id = 'g3-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }
