/* TheDesk · Gamecast (public app v78) — loaded only when a game is opened.
   Nov 26, 12:46 PM, Chris: "can we bring the gamecast feature (much more interactively sound for mobile when it comes to display of what's
   going on in a game… similar to espns interactive field and courts that show a shot being taken or a pass being completed and displayed
   on the court or field…) so we can follow games closer… make sure it's able to be backed out of so you can go back to the slate… but
   readily available if someone wants to sweat it out watching the courts movements".
   ESPN's public game summary, every 12 s while the game is on and the screen is up: basketball shots where they were taken (made / missed,
   the latest one flies to the rim), hockey shots and goals on the rink, football drives on the field (each play drawn start to finish,
   the latest one animated, the ball, the line of scrimmage and the line to gain), win probability, and the play-by-play. */
import { scene, spotOf, readPlay, pickNow } from './field3d.js?v=1';
const PATH = { nfl: 'football/nfl', ncaaf: 'football/college-football', nba: 'basketball/nba', ncaab: 'basketball/mens-college-basketball', nhl: 'hockey/nhl', mlb: 'baseball/mlb' };
const BB = { nba: 1, ncaab: 1 }, FB = { nfl: 1, ncaaf: 1 };
let G = null;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => (v == null || v === '' || !isFinite(+v) ? null : +v);
const r1 = v => Math.round(v * 10) / 10;
/* a spot as the broadcast says it: "CHI 35", "50", "DET 19" */
export const spotLab = (u, a, h) => { const n = Math.round(u); return n === 50 ? '50' : n < 50 ? `${a.ab} ${n}` : `${h.ab} ${100 - n}`; };

export function mount(el, ctx) {
  unmount();
  G = { el, ctx, sp: ctx.sp, id: String(ctx.id), d: null, err: '', f: { side: 'all', per: BB[ctx.sp] ? 'last' : 0, zoom: 'auto', play: '', drive: '' }, anim: false, lastKey: '', t: 0, at: 0 };
  el.addEventListener('click', onClick); document.addEventListener('visibilitychange', onVis);
  paint(); load();
}
export function unmount() { if (!G) return; clearTimeout(G.t); G.el.removeEventListener('click', onClick); document.removeEventListener('visibilitychange', onVis); G = null; }
function onVis() { if (!G) return; clearTimeout(G.t); if (!document.hidden) load(); }
function onClick(e) {
  const b = e.target.closest('[data-gc]'); if (!b || !G) return; e.preventDefault();
  const a = b.dataset.gc, v = b.dataset.v;
  if (a === 'back') return G.ctx.back();
  if (a === 'game') { if (v && v !== G.id && G.ctx.swap) G.ctx.swap(v); return; }
  if (a === 'play') { G.f.play = v || ''; G.anim = true; } else if (a === 'drive') { G.f.drive = v || ''; G.f.play = ''; G.anim = true; } else if (a === 'replay') G.anim = true; else if (a === 'live') { G.f.drive = ''; G.f.play = ''; G.anim = true; }
  else if (a === 'side') G.f.side = v; else if (a === 'per') G.f.per = /^\d+$/.test(v || '') ? +v : (v === 'last' || v === 'h1' || v === 'h2' ? v : 0); else if (a === 'zoom') G.f.zoom = v; else if (a === 'retry') { G.err = ''; paint(); return load(); }
  paint(false);
}
async function load() {
  if (!G) return; const me = G;
  try {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000);
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${PATH[me.sp]}/summary?event=${encodeURIComponent(me.id)}&_=${Math.floor(Date.now() / 10e3)}`, { cache: 'no-store', signal: ac.signal }).finally(() => clearTimeout(to));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); if (G !== me) return;
    me.d = parse(me.sp, j); me.err = ''; me.at = Date.now();
  } catch (e) { if (G !== me) return; if (!me.d) me.err = 'This game’s live data didn’t load.'; }
  if (G !== me) return; paint(true);
  const st = me.d && me.d.state, wait = st === 'in' ? 12e3 : st === 'pre' ? 60e3 : 0;
  clearTimeout(me.t); if (wait && !document.hidden) me.t = setTimeout(load, wait);
}

/* ── the data, every sport into one shape ── */
function teamColor(t, alt) { const c0 = /^[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '888888', a0 = /^[0-9a-f]{6}$/i.test(t.alternateColor || '') ? t.alternateColor : 'ffffff', c = alt ? a0 : c0, a = alt ? c0 : a0;
  const lum = h => { const n = parseInt(h, 16), f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16 & 255) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); };
  /* readable on the dark felt: a very dark primary swaps to its alternate (or lightens) */
  return '#' + (lum(c) >= 0.07 ? c : lum(a) >= 0.07 ? a : 'cfd8dc'); }
function parse(sp, j) {
  const C = ((j.header || {}).competitions || [])[0] || {}, cs = C.competitors || [];
  const side = h => { const x = cs.find(z => z.homeAway === h) || {}, t = x.team || {}; const lg = t.logo || ((t.logos || [])[0] || {}).href || ''; return { id: String(t.id || ''), ab: t.abbreviation || (h === 'home' ? 'HOME' : 'AWAY'), name: t.shortDisplayName || t.displayName || t.name || t.abbreviation || '', color: teamColor(t), alt: teamColor(t, 1), score: num(x.score) ?? 0, logo: /^https:\/\/[a-z0-9.-]*espncdn\.com\//i.test(lg) ? lg : '' }; };
  const a = side('away'), h = side('home'), st = (C.status || {}).type || {};
  /* two teams in the same color (Wolves and Thunder, both blue): the home side wears its other color */
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), far = (x, y) => { const [p, q] = [rgb(x), rgb(y)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  if (far(a.color, h.color) < 90) { if (far(a.color, h.alt) >= 90) h.color = h.alt; else if (far(a.alt, h.color) >= 90) a.color = a.alt; }
  const D = { sp, a, h, state: st.state === 'post' || st.completed ? 'post' : st.state === 'in' ? 'in' : 'pre', detail: st.shortDetail || st.detail || '', start: C.date || '', wp: null, shots: [], feed: [], drives: [], sit: null };
  const sideOf = id => (String(id) === h.id ? 'h' : String(id) === a.id ? 'a' : '');
  const W = j.winprobability; if (Array.isArray(W) && W.length) { const w = num(W[W.length - 1].homeWinPercentage); if (w != null) D.wp = w; }
  if (D.state === 'post') D.wp = null;   /* a final needs no odds: the score says it */
  const P = Array.isArray(j.plays) ? j.plays : [];
  if (BB[sp]) {
    for (const p of P) { const c = p.coordinate; if (!p.shootingPlay || !c) continue; const x = num(c.x), y = num(c.y); if (x == null || y == null || x < 0 || x > 50 || y < -6 || y > 48) continue;
      D.shots.push({ k: String(p.id || p.sequenceNumber), s: sideOf((p.team || {}).id), x, y, made: !!p.scoringPlay, pts: num(p.scoreValue) || 0, three: /three point/i.test(p.text || '') || (num(p.pointsAttempted) === 3), text: p.text || '', per: num((p.period || {}).number) || 0, clock: (p.clock || {}).displayValue || '' }); }
  }
  if (sp === 'nhl') {
    const K = { Shot: 'shot', Goal: 'goal', Missed: 'miss', 'Missed Shot': 'miss', Blocked: 'block', 'Blocked Shot': 'block' }, raw = [];
    for (const p of P) { const k = K[(p.type || {}).text]; const c = p.coordinate; if (!k || !c) continue; const x = num(c.x), y = num(c.y); if (x == null || y == null) continue;
      raw.push({ k: String(p.id || p.sequenceNumber), s: sideOf((p.team || {}).id), x, y, kind: k, text: p.text || '', per: num((p.period || {}).number) || 0, clock: (p.clock || {}).displayValue || '' }); }
    /* teams switch ends every period: turn each period so the home team always shoots at the right-hand net */
    const flip = {}; let base = null;
    for (const per of [...new Set(raw.map(s => s.per))].sort((x, y) => x - y)) { const H = raw.filter(s => s.per === per && s.s === 'h' && s.kind !== 'block'), A = raw.filter(s => s.per === per && s.s === 'a' && s.kind !== 'block');
      const m = L => (L.length ? L.reduce((t, s) => t + s.x, 0) / L.length : 0), sc = m(H) - m(A);
      if (H.length + A.length >= 3 && Math.abs(sc) > 5) { flip[per] = sc < 0; if (base == null) base = { per, f: flip[per] }; } }
    for (const s of raw) { let f = flip[s.per]; if (f == null) f = base ? (Math.abs(s.per - base.per) % 2 ? !base.f : base.f) : false; D.shots.push(f ? { ...s, x: -s.x, y: -s.y } : s); }
  }
  if (FB[sp]) {
    /* Dec 6 · the field view: each play's spots as yards from the away goal line (field3d.js reads ESPN's own words first), what kind
       of play it was, and how much it moved the win chance */
    const cl = String((C.status || {}).displayClock || ''), cm = cl.match(/^(\d+):(\d{2})/), per = num((C.status || {}).period) || 0, left = cm ? +cm[1] * 60 + +cm[2] : null;
    D.per = per; D.left = left; D.len = 60; D.elapsed = per && left != null ? Math.min(60, (Math.min(per, 4) - 1) * 15 + (15 - left / 60)) + (per > 4 ? (per - 4) * 10 : 0) : 0;
    D.two = D.state === 'in' && (per === 2 || per >= 4) && left != null && left <= 120;
    const SI = j.situation || null; if (SI) D.to = { a: num(SI.awayTimeouts), h: num(SI.homeTimeouts) };
    const wpAt = {}; if (Array.isArray(W)) W.forEach((w, i) => { if (w && w.playId != null) wpAt[String(w.playId)] = [num((W[i - 1] || {}).homeWinPercentage), num(w.homeWinPercentage)]; });
    const DR = j.drives || {}, all = [...(DR.previous || [])]; if (DR.current && !all.some(d => d.id === DR.current.id)) all.push(DR.current);
    D.drives = all.map(d => { const ds = sideOf((d.team || {}).id);
      return { id: String(d.id || ''), s: ds, desc: d.description || '', res: d.displayResult || d.result || '', score: !!d.isScore,
      plays: (d.plays || []).map(p => { const s0 = sideOf(((p.start || {}).team || {}).id) || ds, s1 = sideOf(((p.end || {}).team || {}).id) || s0, k = String(p.id || p.sequenceNumber), w = wpAt[k];
        return { k, type: (p.type || {}).text || '', text: p.text || '', y0: num((p.start || {}).yardLine), y1: num((p.end || {}).yardLine), yds: num(p.statYardage) || 0,
        dd: (p.start || {}).shortDownDistanceText || '', s: sideOf(((p.start || {}).team || {}).id), score: !!p.scoringPlay, per: num((p.period || {}).number) || 0, clock: (p.clock || {}).displayValue || '',
        nd: num((p.end || {}).down), ndist: num((p.end || {}).distance), ny: num((p.end || {}).yardLine), ns: sideOf(((p.end || {}).team || {}).id), sc: [num(p.awayScore), num(p.homeScore)],
        u0: spotOf(p.start, s0, a, h), u1: spotOf(p.end, s1, a, h), endTxt: (p.end || {}).possessionText || '', r: readPlay((p.type || {}).text, p.text),
        wp: w && w[0] != null && w[1] != null ? w : null }; }) }; }).filter(d => d.plays.length);
    const lastD = D.drives[D.drives.length - 1], lp = lastD && [...lastD.plays].reverse().find(p => p.u1 != null && p.r.kind !== 'skip' || p.ny != null);
    if (D.state === 'in' && lp && lp.nd > 0 && (lp.u1 ?? (lp.ny != null ? 100 - lp.ny : null)) != null) {
      const s2 = lp.ns || lastD.s, u = lp.u1 ?? 100 - lp.ny, dist = lp.ndist, goal = dist != null && (s2 === 'a' ? u + dist >= 100 : u - dist <= 0), ord = ['', '1st', '2nd', '3rd', '4th'][lp.nd] || '';
      if (u > 0 && u < 100) D.sit = { u, y: 100 - u, dist, goal, s: s2, text: `${ord} & ${goal ? 'Goal' : dist ?? ''}`, rz: s2 === 'a' ? u >= 80 : u <= 20, spot: spotLab(u, a, h) }; }
    if (SI && D.state === 'in' && SI.down > 0) { const s2 = sideOf(SI.possession) || (D.sit || {}).s, u = spotOf(SI, s2, a, h);
      if (s2 && u != null && u > 0 && u < 100) { const dist = num(SI.distance), goal = /goal/i.test(SI.downDistanceText || SI.shortDownDistanceText || '') || (dist != null && (s2 === 'a' ? u + dist >= 100 : u - dist <= 0));
        D.sit = { u, y: 100 - u, dist, goal, s: s2, text: `${['', '1st', '2nd', '3rd', '4th'][SI.down] || ''} & ${goal ? 'Goal' : dist ?? ''}`, rz: SI.isRedZone != null ? !!SI.isRedZone : s2 === 'a' ? u >= 80 : u <= 20, spot: spotLab(u, a, h) }; } }
    const flat = []; D.drives.slice(-4).forEach(d => d.plays.forEach(p => flat.push({ ...p, s: p.s || d.s }))); D.feed = flat.reverse().filter(p => p.text).slice(0, 30).map(p => ({ k: p.k, s: p.s, text: p.text, score: p.score, per: p.per, clock: p.clock, sc: p.sc }));
  } else {
    D.feed = P.slice().reverse().filter(p => p.text && !/^(Stoppage|Face ?Off|Substitution|.*Timeout)/i.test((p.type || {}).text || '')).slice(0, 30)
      .map(p => ({ k: String(p.id || p.sequenceNumber), s: sideOf((p.team || {}).id), text: p.text, score: !!p.scoringPlay, per: num((p.period || {}).number) || 0, clock: (p.clock || {}).displayValue || '', sc: [num(p.awayScore), num(p.homeScore)] }));
  }
  return D;
}

/* ── the screen ── */
const perLab = (sp, n) => (n ? (FB[sp] || sp === 'nba' ? (n > 4 ? (n === 5 ? 'OT' : `${n - 4}OT`) : `Q${n}`) : sp === 'ncaab' ? (n > 2 ? (n === 3 ? 'OT' : `${n - 2}OT`) : `H${n}`) : sp === 'nhl' ? (n > 3 ? (n === 4 ? 'OT' : 'SO') : `P${n}`) : String(n)) : '');
function paint(fresh) {
  if (!G) return; const { el, d, sp } = G;
  const top = `<div class="gc-top"><button type="button" class="gc-back" data-gc="back">← Back to the Slate</button>${G.at ? `<span class="gc-upd">${d && d.state === 'in' ? '● Live · ' : ''}updated ${new Date(G.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>` : ''}</div>`;
  if (!d) { el.innerHTML = top + (G.err ? `<div class="paper blank"><b>${esc(G.err)}</b><p>ESPN didn’t answer. <button type="button" class="link" data-gc="retry">Try again</button></p></div>` : '<div class="gc-load"><div class="shimmer"></div></div>'); return; }
  const lead = d.a.score === d.h.score ? '' : d.a.score > d.h.score ? 'a' : 'h';
  const chip = (t, k) => `<div class="gc-tm ${lead === k ? 'lead' : ''}" style="--tc:${t.color}"><b>${esc(t.ab)}</b><span>${esc(t.name)}</span><em>${d.state === 'pre' ? '' : t.score}</em></div>`;
  const status = d.state === 'in' ? `<span class="gc-st live">● ${esc(d.detail)}</span>` : d.state === 'post' ? `<span class="gc-st">${esc(d.detail || 'Final')}</span>` : `<span class="gc-st">${esc(d.start ? new Date(d.start).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : d.detail)}</span>`;
  const wp = d.wp != null ? `<div class="gc-wp" role="img" aria-label="Win probability: ${esc(d.a.ab)} ${Math.round((1 - d.wp) * 100)}%, ${esc(d.h.ab)} ${Math.round(d.wp * 100)}%"><span style="--w:${(1 - d.wp) * 100}%;--tc:${d.a.color}">${esc(d.a.ab)} ${Math.round((1 - d.wp) * 100)}%</span><span style="--w:${d.wp * 100}%;--tc:${d.h.color}">${Math.round(d.wp * 100)}% ${esc(d.h.ab)}</span></div>` : '';
  const fbLast = FB[sp] ? (() => { const L = d.drives.flatMap(x => x.plays).filter(p => p.r && p.r.kind !== 'skip'); return L.length ? L[L.length - 1].k : ''; })() : '';
  const key = FB[sp] ? fbLast : d.feed[0] ? d.feed[0].k : '', isNew = fresh && key && key !== G.lastKey; if (fresh) G.lastKey = key;
  /* nothing new since the last look (the same play, score and clock): only the "updated" time moves, so a replay isn't cut off mid-flight */
  const sig = JSON.stringify([key, d.a.score, d.h.score, d.detail, d.sit, d.wp]);
  if (fresh && !isNew && sig === G.sig && el.querySelector('.gc-stage')) { const u = el.querySelector('.gc-upd'); if (u) u.textContent = (d.state === 'in' ? '● Live · ' : '') + 'updated ' + new Date(G.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }); return; }
  G.sig = sig;
  const picks = G.ctx.picksHtml ? G.ctx.picksHtml() : '';
  if (FB[sp]) { el.innerHTML = `${top}${strip(d)}<div class="gc3-scene gc-stage" style="--ca:${d.a.color};--ch:${d.h.color}">${fbBug(d)}${field(d, isNew)}</div>${wp}${picks ? `<div class="gc-on">${picks}</div>` : ''}${feedHtml(d, isNew)}`; return; }
  el.innerHTML = `${top}<div class="gc-bug">${chip(d.a, 'a')}${status}${chip(d.h, 'h')}</div>${wp}${picks ? `<div class="gc-on">${picks}</div>` : ''}
    <div class="gc-stage">${BB[sp] ? court(d, isNew) : sp === 'nhl' ? rink(d, isNew) : `<div class="paper blank"><b>No live map for this sport</b><p>The play-by-play is below.</p></div>`}</div>
    ${feedHtml(d, isNew)}`;
}
function seg(name, opts, cur) { return `<div class="gc-seg" role="group">${opts.map(([v, l]) => `<button type="button" data-gc="${name}" data-v="${esc(v)}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`; }
function feedHtml(d, isNew) {
  if (!d.feed.length) return `<p class="note gc-note">${d.state === 'pre' ? 'The play-by-play starts at tip-off.' : 'No plays yet.'}</p>`;
  const T = { a: d.a, h: d.h };
  return `<h2 class="h2 gc-h">Play by play</h2><ol class="gc-feed">${d.feed.map((p, i) => `<li class="${p.score ? 'sc' : ''}${i === 0 && isNew ? ' fresh' : ''}" style="--tc:${T[p.s] ? T[p.s].color : 'var(--cream-3)'}"><span class="gc-tc">${esc(perLab(d.sp, p.per))} ${esc(p.clock)}</span><span class="gc-tx">${T[p.s] ? `<b>${esc(T[p.s].ab)}</b> ` : ''}${esc(p.text)}${p.score && p.sc[0] != null ? ` <em>${esc(d.a.ab)} ${p.sc[0]}–${p.sc[1]} ${esc(d.h.ab)}</em>` : ''}</span></li>`).join('')}</ol>`;
}

/* basketball: the full floor; the away team shoots at the left rim, home at the right (ESPN: x across 0–50 ft, y out from the rim)
   Dec 1, 4:34 PM, Chris: "Its cluttered on our gamecast how about the previous three plays and the last disappear like a rotating situation
   with the option to see by the half or quarter .. we want it to be where I can actually see a shot when it's somewhere in the paint without
   the overlay of all the shots of the game". So the court opens on the last 4 shots (the newest ringed, the 3 before it fading out as they age,
   each one rotating off as a new shot comes in), with All, the halves and, where the game is played in quarters (NBA), each quarter too. */
export const LAST_N = 4;
/* the period choices for a basketball game: Last 4 and All always; NBA adds H1/H2 (Q1+Q2, Q3+Q4) and each quarter; college has halves only */
export function perOpts(sp, pers) {
  const o = [['last', `Last ${LAST_N}`], [0, 'All']];
  if (sp === 'nba' && pers.some(n => n >= 1 && n <= 2)) o.push(['h1', 'H1']);
  if (sp === 'nba' && pers.some(n => n >= 3 && n <= 4)) o.push(['h2', 'H2']);
  return o.concat(pers.filter(n => n > 0).map(n => [n, perLab(sp, n)]));
}
/* which shots a period choice keeps (side filter applied separately); 'last' keeps the whole game, then court() takes the newest few */
export function inPer(per, s) { return per === 'h1' ? s.per >= 1 && s.per <= 2 : per === 'h2' ? s.per >= 3 && s.per <= 4 : typeof per === 'number' && per ? s.per === per : true; }
export function shotsShown(shots, f) {
  const L = shots.filter(s => s.s && (f.side === 'all' || s.s === f.side) && inPer(f.per, s));
  return f.per === 'last' ? L.slice(-LAST_N) : L;
}
function court(d, isNew) {
  const ncaa = d.sp === 'ncaab', f = G.f, pers = [...new Set(d.shots.map(s => s.per))].sort((x, y) => x - y);
  if (!perOpts(d.sp, pers).some(([v]) => String(v) === String(f.per))) f.per = 'last';
  const S = shotsShown(d.shots, f), rot = f.per === 'last';
  const pt = s => (s.s === 'a' ? [5.25 + s.y, s.x] : [94 - 5.25 - s.y, 50 - s.x]);
  const half = (key, arc, kw) => `<g class="gc-ln"><rect x="0" y="${25 - kw / 2}" width="19" height="${kw}"/><circle cx="19" cy="25" r="6"/><path d="M4 22v6"/><circle cx="5.25" cy="25" r=".75" class="rim"/><path d="M5.25 21a4 4 0 0 1 0 8" />${arc}</g>`;
  const arcN = '<path d="M0 3h14.2a23.75 23.75 0 0 1 0 44H0"/>', arcC = '<path d="M0 3.35h9.9a22.15 22.15 0 0 1 0 43.3H0"/>';
  const H = half('l', ncaa ? arcC : arcN, ncaa ? 12 : 16);
  const newest = S[S.length - 1], last = isNew && newest && newest === d.shots[d.shots.length - 1] ? newest : null;
  /* Last 4: the newest at full strength, each older one a step fainter, so the order reads at a glance */
  const age = i => S.length - 1 - i, op = i => (rot ? [1, .78, .56, .38][age(i)] ?? .38 : 1);
  const dots = S.map((s, i) => { const [x, y] = pt(s), c = (s.s === 'a' ? d.a : d.h).color, o = op(i) < 1 ? ` opacity="${op(i)}"` : '', a = rot ? ` data-age="${age(i)}"` : '';
    return s.made ? `<circle cx="${r1(x)}" cy="${r1(y)}" r="${rot ? 1.35 : 1.05}" fill="${c}" class="gc-m"${o}${a}><title>${esc(s.text)}</title></circle>` : `<g class="gc-x" stroke="${c}"${o}${a}><path d="M${r1(x - (rot ? 1 : .8))} ${r1(y - (rot ? 1 : .8))}l${rot ? 2 : 1.6} ${rot ? 2 : 1.6}m0-${rot ? 2 : 1.6}l-${rot ? 2 : 1.6} ${rot ? 2 : 1.6}"/><title>${esc(s.text)}</title></g>`; }).join('');
  let fly = ''; if (last && last.s) { const [x, y] = pt(last), rx = last.s === 'a' ? 5.25 : 88.75, mx = (x + rx) / 2, my = Math.min(y, 25) - 6;
    fly = `<path class="gc-fly" d="M${r1(x)} ${r1(y)}Q${r1(mx)} ${r1(my)} ${rx} 25" pathLength="100"/>${last.made ? `<circle class="gc-swish" cx="${rx}" cy="25" r="1.6"/>` : ''}`; }
  /* the newest shot keeps its ring in Last 4 (and pulses the moment it lands in any view) */
  const ring = newest && newest.s && (rot || last) ? (() => { const [x, y] = pt(newest); return `<circle class="gc-ring${last ? '' : ' still'}" cx="${r1(x)}" cy="${r1(y)}" r="2.4" stroke="${(newest.s === 'a' ? d.a : d.h).color}"/>`; })() : '';
  const vb = f.zoom === 'a' ? '0 0 47 50' : f.zoom === 'h' ? '47 0 47 50' : '0 0 94 50';
  /* the shooting line: the period picked; in Last 4 it stays the whole game (4 shots make no percentage) */
  const st = k => { const L = d.shots.filter(s => s.s === k && inPer(f.per, s)), m = L.filter(s => s.made).length, t3 = L.filter(s => s.three), m3 = t3.filter(s => s.made).length; return `<span style="--tc:${d[k].color}"><b>${esc(d[k].ab)}</b> FG ${m}/${L.length}${L.length ? ` (${Math.round(100 * m / L.length)}%)` : ''} · 3PT ${m3}/${t3.length}</span>`; };
  const pl = typeof f.per === 'number' && f.per ? perLab(d.sp, f.per) : f.per === 'h1' ? '1st half' : f.per === 'h2' ? '2nd half' : '';
  const key = rot ? `● made · ✕ missed · the last ${LAST_N} shots, newest ringed, older ones fade and roll off${d.state === 'in' ? ' · each new shot flies to the rim' : ''} · shooting is for the game`
    : `● made · ✕ missed${pl ? ` · ${esc(pl)} shots and shooting` : ' · every shot of the game'}${d.state === 'in' ? ' · the newest shot flies to the rim' : ''}`;
  return `<svg class="gc-svg court" viewBox="${vb}" role="img" aria-label="Shot chart: ${S.length} shots shown"><rect width="94" height="50" class="floor"/><path class="gc-ln" d="M47 0v50"/><circle class="gc-ln" cx="47" cy="25" r="6"/><circle class="gc-ln" cx="47" cy="25" r="2"/>${H}<g transform="translate(94 50) rotate(180)">${H}</g>
      <text x="1.5" y="48.5" class="gc-bl">${esc(d.a.ab)} shoots ←</text><text x="92.5" y="48.5" class="gc-bl" text-anchor="end">→ ${esc(d.h.ab)} shoots</text>${dots}${ring}${fly}</svg>
    <div class="gc-ctl">${seg('side', [['all', 'Both teams'], ['a', esc(d.a.ab)], ['h', esc(d.h.ab)]], f.side)}${seg('zoom', [['auto', 'Full floor'], ['a', `${esc(d.a.ab)} end`], ['h', `${esc(d.h.ab)} end`]], f.zoom)}${d.shots.length ? seg('per', perOpts(d.sp, pers), f.per) : ''}</div>
    <div class="gc-stats">${st('a')}${st('h')}</div><p class="gc-key">${key}</p>`;
}
/* hockey: the rink (x −100…100 ft, y −42.5…42.5); every period turned so home shoots right */
function rink(d, isNew) {
  const f = G.f, pers = [...new Set(d.shots.map(s => s.per))].sort((x, y) => x - y); if (f.per && !pers.includes(f.per)) f.per = 0;
  const S = d.shots.filter(s => s.s && (f.side === 'all' || s.s === f.side) && (!f.per || s.per === f.per)), last = isNew ? d.shots[d.shots.length - 1] : null;
  const mk = s => { const c = (s.s === 'a' ? d.a : d.h).color, x = r1(s.x), y = r1(-s.y);
    return s.kind === 'goal' ? `<g class="gc-goal"><circle cx="${x}" cy="${y}" r="3.6" fill="${c}"/><circle cx="${x}" cy="${y}" r="5.4" class="gl"/><title>${esc(s.text)}</title></g>` : s.kind === 'shot' ? `<circle cx="${x}" cy="${y}" r="2.1" fill="${c}" class="gc-m"><title>${esc(s.text)}</title></circle>`
      : s.kind === 'miss' ? `<circle cx="${x}" cy="${y}" r="2" fill="none" stroke="${c}" stroke-width=".9"><title>${esc(s.text)}</title></circle>` : `<path d="M${x - 1.6} ${y - 1.6}l3.2 3.2m0-3.2l-3.2 3.2" stroke="${c}" stroke-width=".9"><title>${esc(s.text)}</title></path>`; };
  let fly = ''; if (last && last.s) { const x = r1(last.x), y = r1(-last.y), gx = last.s === 'h' ? 89 : -89; fly = `<path class="gc-fly puck" d="M${x} ${y}L${gx} 0" pathLength="100"/><circle class="gc-ring" cx="${x}" cy="${y}" r="5" stroke="${(last.s === 'a' ? d.a : d.h).color}"/>`; }
  const vb = f.zoom === 'a' ? '-100 -42.5 100 85' : f.zoom === 'h' ? '0 -42.5 100 85' : '-100 -42.5 200 85';
  const fo = [[-69, -22], [-69, 22], [69, -22], [69, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" class="fo"/><circle cx="${x}" cy="${y}" r="1" class="dot"/>`).join('') + [[-20, -22], [-20, 22], [20, -22], [20, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" class="dot"/>`).join('');
  const st = k => { const L = d.shots.filter(s => s.s === k && (!f.per || s.per === f.per)); return `<span style="--tc:${d[k].color}"><b>${esc(d[k].ab)}</b> ${L.filter(s => s.kind === 'goal').length} G · ${L.filter(s => s.kind === 'shot' || s.kind === 'goal').length} SOG · ${L.filter(s => s.kind === 'miss').length} missed</span>`; };
  return `<svg class="gc-svg rink" viewBox="${vb}" role="img" aria-label="Shots on the rink: ${S.length} shown"><rect x="-100" y="-42.5" width="200" height="85" rx="28" class="ice"/><path d="M0 -42.5V42.5" class="red"/><path d="M-25 -42.5V42.5M25 -42.5V42.5" class="blue"/><path d="M-89 -40V40M89 -40V40" class="red thin"/>
      <circle cx="0" cy="0" r="15" class="fo blue-c"/><circle cx="0" cy="0" r="1" class="dot blue-d"/>${fo}<path d="M89 -4A6 6 0 0 0 89 4Z" class="crease"/><path d="M-89 -4A6 6 0 0 1 -89 4Z" class="crease"/><rect x="89" y="-3" width="2.4" height="6" class="net"/><rect x="-91.4" y="-3" width="2.4" height="6" class="net"/>
      <text x="-97" y="39" class="gc-rl">${esc(d.a.ab)} shoots ←</text><text x="97" y="39" class="gc-rl" text-anchor="end">→ ${esc(d.h.ab)} shoots</text>${S.map(mk).join('')}${fly}</svg>
    <div class="gc-ctl">${seg('side', [['all', 'Both teams'], ['a', esc(d.a.ab)], ['h', esc(d.h.ab)]], f.side)}${seg('zoom', [['auto', 'Whole rink'], ['a', `${esc(d.a.ab)} zone`], ['h', `${esc(d.h.ab)} zone`]], f.zoom)}${pers.length > 1 ? seg('per', [[0, 'All'], ...pers.map(n => [n, perLab('nhl', n)])], f.per) : ''}</div>
    <div class="gc-stats">${st('a')}${st('h')}</div><p class="gc-key">big ring = goal · ● on goal · ○ missed · ✕ blocked</p>`;
}
/* ── football: the field from the stands (field3d.js), the scoreboard over it, the live games beside it ──
   Dec 6, Chris: "Can we make the football gamecast in this style?!" … "make it 1000 times better if you can … deep think it" */
const KIND = { pass: 'Pass', inc: 'Incomplete', int: 'Interception', run: 'Run', sack: 'Sack', kick: 'Kickoff', punt: 'Punt', fg: 'Field goal', fgx: 'Field goal missed', pen: 'Penalty', other: 'Play' };
const mark = (t, big) => `<span class="gc3-mk${big ? ' big' : ''}" style="--tc:${t.color}">${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<b>${esc(t.ab)}</b></span>`;
const dots = (n, c) => (n == null ? '' : `<i class="gc3-to" aria-label="${n} timeouts left">${[0, 1, 2].map(i => `<s style="${i < n ? `background:${c}` : ''}"></s>`).join('')}</i>`);
/* the other games of this league today, to hop between without going back */
function strip(d) {
  const L = (G.ctx.others ? G.ctx.others() : []).filter(x => x.id); if (L.length < 2) return '';
  const rank = x => (x.state === 'in' ? 0 : x.state === 'pre' ? 1 : 2);
  return `<div class="gc3-strip" role="list">${L.sort((x, y) => rank(x) - rank(y)).slice(0, 16).map(x => { const [aa, hh] = String(x.g || '').split('@'), me = String(x.id) === G.id;
    return `<button type="button" role="listitem" class="gc3-g${me ? ' on' : ''}${x.state === 'in' ? ' live' : ''}" data-gc="game" data-v="${esc(x.id)}"${me ? ' aria-current="true"' : ''}><b>${esc(aa)}</b>${x.state === 'pre' ? '' : ` ${x.a ?? ''}`}<span>${esc(x.state === 'in' ? x.detail : x.state === 'post' ? 'Final' : x.detail)}</span>${x.state === 'pre' ? '' : `${x.h ?? ''} `}<b>${esc(hh)}</b></button>`; }).join('')}</div>`;
}
function fbBug(d) {
  const sit = d.sit, T = { a: d.a, h: d.h }, has = sit && sit.s;
  const side = (k, t) => `<div class="gc3-side ${k}${has === k ? ' poss' : ''}">${mark(t, 1)}<div class="gc3-sc"><em>${d.state === 'pre' ? '–' : t.score}</em>${has === k ? '<i class="gc3-pos" aria-label="has the ball">🏈</i>' : ''}${d.to ? dots(d.to[k], t.color) : ''}</div></div>`;
  const mid = d.state === 'in' ? `<b class="gc3-clk">● ${esc(d.detail)}</b>${sit ? `<span class="gc3-dd">${esc(sit.text)}</span><span class="gc3-spot">${esc(T[sit.s].ab)} ball at ${esc(sit.spot)}</span>` : ''}`
    : d.state === 'post' ? `<b class="gc3-clk fin">${esc(d.detail || 'Final')}</b>` : `<b class="gc3-clk">${esc(d.start ? new Date(d.start).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : d.detail)}</b><span class="gc3-spot">Kickoff</span>`;
  const pills = [sit && sit.rz ? '<span class="gc3-pill rz">Red zone</span>' : '', d.two ? '<span class="gc3-pill two">2-minute drill</span>' : ''].join('');
  return `<div class="gc-bug gc3-bug">${side('a', d.a)}<div class="gc3-mid">${mid}${pills ? `<div class="gc3-pills">${pills}</div>` : ''}</div>${side('h', d.h)}</div>`;
}
/* the desk's picks on this game, live against the score */
function pickStrip(d) {
  const L = (G.ctx.picks ? G.ctx.picks() : []).map(p => ({ ...p, now: pickNow(p.pick, d) })).filter(p => p.now); if (!L.length) return '';
  return `<div class="gc3-picks">${L.slice(0, 6).map(p => `<span class="gc3-pk ${p.now.tone}"><b>${esc(p.pick)}</b>${p.by && p.by.length ? `<small>${esc([].concat(p.by).slice(0, 2).join(', '))}</small>` : ''}<em>${esc(p.now.text)}</em></span>`).join('')}</div>`;
}
const drawable = p => p.r && p.r.kind !== 'skip' && p.u0 != null;
const yd = n => (n > 0 ? `+${n}` : String(n));
function chipLab(p) { const r = p.r; return r.kind === 'inc' ? 'Inc' : r.kind === 'int' ? 'INT' : r.kind === 'sack' ? `Sack ${p.yds}` : r.kind === 'pen' ? 'Flag' : r.kind === 'punt' ? 'Punt' : r.kind === 'kick' ? 'Kick' : r.kind === 'fg' ? 'FG ✓' : r.kind === 'fgx' ? 'FG ✕' : r.score ? 'TD' : yd(p.yds); }
function banner(d, p) {
  const r = p.r, off = p.s, def = off === 'a' ? 'h' : 'a', T = { a: d.a, h: d.h };
  if (r.score && r.kind !== 'int' && !r.fumble) return { text: `TOUCHDOWN ${T[off].ab}`, color: T[off].color };
  if (r.kind === 'int') return { text: r.score ? `PICK SIX · ${T[def].ab}` : `INTERCEPTED · ${T[def].ab} ball`, color: T[def].color };
  if (r.fumble) return { text: `FUMBLE · ${T[def].ab} ball`, color: T[def].color };
  if (r.kind === 'fg') return { text: /extra point/i.test(p.text + p.type) ? 'EXTRA POINT IS GOOD' : 'FIELD GOAL IS GOOD', color: T[off].color };
  if (r.kind === 'fgx') return { text: 'NO GOOD', color: '#7a1f1f' };
  if (r.safety) return { text: `SAFETY · ${T[def].ab}`, color: T[def].color };
  return null;
}
function field(d, isNew) {
  const f = G.f, D = d.drives, live = d.state === 'in', T = { a: d.a, h: d.h };
  if (!D.length) return `${pickStrip(d)}${scene(d, { label: 'The field before kickoff' })}<p class="note gc-note">${d.state === 'pre' ? 'The field comes alive at kickoff: every play drawn and animated as it happens.' : 'No drives yet.'}</p>`;
  let dv = f.drive && D.find(x => x.id === f.drive); if (!dv) { f.drive = ''; dv = D[D.length - 1]; }
  const atLive = !f.drive || dv === D[D.length - 1], PL = dv.plays.filter(drawable);
  let sh = f.play && PL.find(p => p.k === f.play); if (!sh) { f.play = ''; sh = PL[PL.length - 1]; }
  const latest = sh === PL[PL.length - 1], anim = !!G.anim || (isNew && atLive && latest); G.anim = false;
  const idx = PL.indexOf(sh), ghosts = PL.slice(Math.max(0, idx - 7), idx);
  const sit = live && atLive && latest ? d.sit : null, first = PL[0];
  const ban = sh && anim ? banner(d, sh) : null;
  const svg = scene(d, { show: sh ? { ...sh, s: sh.s || dv.s } : null, ghosts: ghosts.map(g => ({ ...g, s: g.s || dv.s })), sit, drive: first && sh ? { u0: first.u0, u1: sh.u1 ?? sh.u0, s: dv.s } : null, anim, ban,
    label: sh ? `${T[sh.s || dv.s].ab}: ${sh.text}` : 'The field' });
  /* the play under the field: what it was, the down it came on, how far it moved the win chance */
  let cap = '';
  if (sh) { const so = sh.s || dv.s, w = sh.wp, sw = w ? Math.round(((so === 'h' ? 1 : -1) * (w[1] - w[0])) * 1000) / 10 : null, now = w ? Math.round((so === 'h' ? w[1] : 1 - w[1]) * 100) : null;
    cap = `<div class="gc3-cap${sh.score ? ' sc' : ''}" style="--tc:${T[so].color}">${mark(T[so])}<div><p><b>${esc(KIND[sh.r.kind] || sh.type || 'Play')}${sh.yds && sh.r.kind !== 'inc' && sh.r.kind !== 'pen' ? ` · ${yd(sh.yds)} yds` : ''}</b>${sh.dd ? ` <span>${esc(sh.dd)}</span>` : ''} <small>${latest && atLive ? 'Last play' : `Play ${idx + 1} of ${PL.length}`} · ${esc(perLab(d.sp, sh.per))} ${esc(sh.clock)}</small></p>
      <p class="gc3-tx">${esc(sh.text)}</p>${sw != null && Math.abs(sw) >= 0.1 ? `<p class="gc3-sw ${sw > 0 ? 'up' : 'dn'}">${esc(T[so].ab)} win chance ${now}% <b>${sw > 0 ? '▲' : '▼'} ${Math.abs(sw)}</b></p>` : ''}</div></div>`; }
  const chips = PL.length ? `<div class="gc3-plays" role="group" aria-label="Plays of this drive">${PL.map((p, i) => `<button type="button" data-gc="play" data-v="${esc(p.k)}" aria-pressed="${p === sh}" class="${p.r.kind === 'inc' || p.r.kind === 'sack' || p.yds < 0 ? 'neg' : ''}${p.score ? ' td' : ''}${p.r.kind === 'int' || p.r.fumble ? ' to' : ''}"><small>${i + 1}</small>${esc(chipLab(p))}</button>`).join('')}<button type="button" class="gc3-rp" data-gc="replay">↻ Replay</button>${!atLive || !latest ? '<button type="button" class="gc3-rp" data-gc="live">● Back to now</button>' : ''}</div>` : '';
  const dsum = `<div class="gc3-drv" style="--tc:${T[dv.s] ? T[dv.s].color : '#999'}"><b>${T[dv.s] ? esc(T[dv.s].ab) : ''} drive</b> ${esc(dv.desc)}${dv.res && !(atLive && live) ? ` · <em>${esc(dv.res)}</em>` : ''}</div>`;
  /* every drive of the game as a bar across a little field, newest first; tap one to watch it */
  const bar = x => { const P0 = x.plays.filter(drawable), u0 = P0.length ? P0[0].u0 : null, u1 = P0.length ? (P0[P0.length - 1].u1 ?? P0[P0.length - 1].u0) : null; if (u0 == null) return '';
    const lo = Math.max(0, Math.min(u0, u1)), w = Math.max(1.5, Math.abs(u1 - u0)), good = /touchdown/i.test(x.res), fg = /field goal|^fg$/i.test(x.res) && !/missed|no good|blocked/i.test(x.res), bad = /interception|fumble|downs|safety|blocked|missed/i.test(x.res);
    return `<button type="button" class="gc3-dr${x === dv ? ' on' : ''}" data-gc="drive" data-v="${esc(x.id)}" style="--tc:${T[x.s] ? T[x.s].color : '#999'}"><b>${T[x.s] ? esc(T[x.s].ab) : ''}</b><span class="gc3-bar"><i style="left:${(lo / 100 * 100).toFixed(1)}%;width:${(w).toFixed(1)}%" class="${x.s === 'h' ? 'l' : 'r'}"></i></span><em class="${good ? 'td' : fg ? 'fg' : bad ? 'bad' : ''}">${esc(x === D[D.length - 1] && live ? 'Now' : x.res || '—')}</em></button>`; };
  const chart = `<h2 class="h2 gc-h">Every drive</h2><div class="gc3-chart"><div class="gc3-ends"><span style="--tc:${d.a.color}">${esc(d.a.ab)} end</span><span style="--tc:${d.h.color}">${esc(d.h.ab)} end</span></div>${D.slice().reverse().slice(0, 14).map(bar).join('')}</div>`;
  return `${pickStrip(d)}<div class="gc3-stage">${svg}</div>${cap}${chips}${dsum}
    <p class="gc-key"><i class="gk gk-los"></i>line of scrimmage <i class="gk gk-ltg"></i>line to gain · dashes in the air = a pass or kick · ✕ incomplete · tap a play to watch it again</p>${chart}`;
}
