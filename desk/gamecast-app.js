/* made by gamecast-app.mjs from gamecast.js, which the machine or its share kit loads. Change that one, then run the script again. */
/* TheDesk · Gamecast (public app v78) — loaded only when a game is opened.
   Nov 26, 12:46 PM, Chris: "can we bring the gamecast feature (much more interactively sound for mobile when it comes to display of what's
   going on in a game… similar to espns interactive field and courts that show a shot being taken or a pass being completed and displayed
   on the court or field…) so we can follow games closer… make sure it's able to be backed out of so you can go back to the slate… but
   readily available if someone wants to sweat it out watching the courts movements".
   ESPN's public game summary, every 12 s while the game is on and the screen is up: basketball shots where they were taken (made / missed,
   the latest one flies to the rim), hockey shots and goals on the rink, football drives on the field (each play drawn start to finish,
   the latest one animated, the ball, the line of scrimmage and the line to gain), win probability, and the play-by-play. */
import { scene as scene3, spotOf, readPlay, pickNow } from './field3d.js?v=4';
import { court as court3x, rink as rink3x, flow as flow3 } from './arena3d.js?v=3';
import { houseOf, markOnIce } from './house-app.js?v=1';
import { allHtml, boxHtml, sideTabs, nowTxt, dOf, isHoop } from './pre3d-app.js?v=1';
/* v146 · Dec 24, 10:18 PM, Chris: "I still don't see the logos on the floor". The home team's logo lies at center court, center ice and
   midfield (each end zone's own sit in d.ends); a neutral site belongs to neither, so nothing at the middle */
const bare = d => ({ ...d, a: { ...d.a, logo: '' }, h: { ...d.h, logo: d.neutral ? '' : d.h.logo }, tags: true });
const scene = (d, o) => scene3(bare(d), o), court3 = (d, o) => court3x(bare(d), o), rink3 = (d, o) => { const b = bare(d); return rink3x({ ...b, a: { ...b.a, color: markOnIce(b.a.color) }, h: { ...b.h, color: markOnIce(b.h.color) } }, o); };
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
  G = { el, ctx, sp: ctx.sp, id: String(ctx.id || ''), d: null, err: '', side: ctx.side || '', who: ctx.who || '', went: '', f: { side: 'all', per: BB[ctx.sp] || ctx.sp === 'nhl' ? 'last' : 0, zoom: 'auto', play: '', drive: '', shot: '' }, anim: false, lastKey: '', t: 0, at: 0 };
  el.addEventListener('keydown', onKey); el.addEventListener('click', onClick); document.addEventListener('visibilitychange', onVis);
  paint(); load();
}
/* v150 · what the characters called on this game (gcgo.js or the machine's desk-3d.js hands it over); null: a room with only the gamecast */
const pred = () => { try { return G.ctx.pred ? G.ctx.pred() : null; } catch (e) { console.warn('predictions', e); return null; } };
/* the side the room is on: what was tapped, else Live once a game has started, else the predictions (basketball opens on the box scores).
   It's settled the first time the game's state is known, so a tip-off never pulls the page out from under someone reading a box. */
function sideOn(pd) { if (!pd) return 'live'; if (G.side) return G.side; const st = G.d ? G.d.state : pd.state || '', on = st ? st !== 'pre' : pd.t > 0 && pd.t < Date.now() - 6e5, s = on ? 'live' : isHoop(G.sp) ? 'box' : 'all'; if (st) G.side = s; return s; }
/* new predictions landed (the card just reached the app): draw them if they're what's showing */
export function refresh() { if (!G) return; const pd = pred(); if (pd && sideOn(pd) !== 'live') paint(true); }
function onKey(e) { const c = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('g[data-gc]'); if (c && G) { e.preventDefault(); G.who = c.dataset.v !== G.who ? c.dataset.v : ''; paint(false); whoTab(); } }
/* a chip tapped on the floor: its name slides into view on the strip above */
function whoTab() { const t = G && G.el.querySelector('.g3-tabs [aria-pressed="true"]'); if (t) { const s = t.parentNode; s.scrollLeft = t.offsetLeft - s.offsetLeft - (s.clientWidth - t.offsetWidth) / 2; } }
export function unmount() { if (!G) return; clearTimeout(G.t); G.el.removeEventListener('click', onClick); G.el.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); G = null; }
function onVis() { if (!G) return; clearTimeout(G.t); if (!document.hidden) load(); }
function onClick(e) {
  const b = e.target.closest('[data-gc]'); if (!b || !G) return; e.preventDefault();
  const a = b.dataset.gc, v = b.dataset.v;
  if (a === 'back') return G.ctx.back();
  /* v150 · the room's sides (pre3d.js): Box scores, Everyone's final, Live; and whose final is up */
  if (a === 'g3') { G.side = v; G.sig = ''; paint(false); return; }
  if (a === 'who') { G.who = v && v !== G.who ? v : ''; paint(false); whoTab(); return; }
  if (a === 'game') { if (v && v !== G.id && G.ctx.swap) G.ctx.swap(v); return; }
  if (a === 'shot') { G.f.shot = v || ''; G.anim = true; } else if (a === 'play') { G.f.play = v || ''; G.anim = true; } else if (a === 'drive') { G.f.drive = v || ''; G.f.play = ''; G.anim = true; } else if (a === 'replay') G.anim = true; else if (a === 'live') { G.f.drive = ''; G.f.play = ''; G.f.shot = ''; G.anim = true; }
  else if (a === 'side') { G.f.side = v; G.f.shot = ''; } else if (a === 'per') { G.f.per = /^\d+$/.test(v || '') ? +v : (v === 'last' || v === 'h1' || v === 'h2' ? v : 0); G.f.shot = ''; } else if (a === 'zoom') G.f.zoom = v; else if (a === 'retry') { G.err = ''; paint(); return load(); }
  paint(false);
}
async function load() {
  if (!G) return; const me = G;
  /* opened off a card before the scoreboard gave its ESPN id: look for it again (soon at first, then every 30 s), the predictions don't need it */
  if (!me.id) { let id = ''; try { id = me.ctx.idOf ? await me.ctx.idOf() : ''; } catch (e) { } if (G !== me) return;
    if (id) me.id = String(id); else { me.tries = (me.tries || 0) + 1; paint(true); clearTimeout(me.t); if (!document.hidden) me.t = setTimeout(load, me.tries < 3 ? 5e3 : 30e3); return; } }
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
const hex6 = c => (/^[0-9a-f]{6}$/i.test(c || '') ? '#' + c : '');
function teamColor(t, alt) { const c0 = /^[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '888888', a0 = /^[0-9a-f]{6}$/i.test(t.alternateColor || '') ? t.alternateColor : 'ffffff', c = alt ? a0 : c0, a = alt ? c0 : a0;
  const lum = h => { const n = parseInt(h, 16), f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16 & 255) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); };
  /* readable on the dark felt: a very dark primary swaps to its alternate (or lightens) */
  return '#' + (lum(c) >= 0.07 ? c : lum(a) >= 0.07 ? a : 'cfd8dc'); }
function parse(sp, j) {
  const C = ((j.header || {}).competitions || [])[0] || {}, cs = C.competitors || [];
  const side = h => { const x = cs.find(z => z.homeAway === h) || {}, t = x.team || {}; const lg = t.logo || ((t.logos || [])[0] || {}).href || ''; return { id: String(t.id || ''), ab: t.abbreviation || (h === 'home' ? 'HOME' : 'AWAY'), name: t.shortDisplayName || t.displayName || t.name || t.abbreviation || '', nick: t.name || t.shortDisplayName || '', city: t.location || '', raw: hex6(t.color), raw2: hex6(t.alternateColor), color: teamColor(t), alt: teamColor(t, 1), score: num(x.score) ?? 0, logo: '' }; };
  const a = side('away'), h = side('home'), st = (C.status || {}).type || {};
  /* two teams in the same color (Wolves and Thunder, both blue): the home side wears its other color */
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), far = (x, y) => { const [p, q] = [rgb(x), rgb(y)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  if (far(a.color, h.color) < 90) { if (far(a.color, h.alt) >= 90) h.color = h.alt; else if (far(a.alt, h.color) >= 90) a.color = a.alt; }
  const D = { sp, a, h, state: st.state === 'post' || st.completed ? 'post' : st.state === 'in' ? 'in' : 'pre', detail: st.shortDetail || st.detail || '', start: C.date || '', wp: null, shots: [], feed: [], drives: [], sit: null };
  Object.assign(D, houseOf(sp, j, a, h));   /* v145 · whose building it is: the home floor (or its NBA Cup floor), end zones, ice */
  const sideOf = id => (String(id) === h.id ? 'h' : String(id) === a.id ? 'a' : '');
  const W = j.winprobability; if (Array.isArray(W) && W.length) { const w = num(W[W.length - 1].homeWinPercentage); if (w != null) D.wp = w; }
  if (D.state === 'post') D.wp = null;   /* a final needs no odds: the score says it */
  const P = Array.isArray(j.plays) ? j.plays : [];
  /* Dec 24 · minutes into the game for any play (basketball clocks count down, hockey's play clocks count up), and the win-chance move */
  const PER = sp === 'nba' ? 12 : sp === 'ncaab' ? 20 : 20, NPER = sp === 'nba' ? 4 : sp === 'ncaab' ? 2 : 3, OTL = 5;
  const secs = c => { const m = String(c || '').match(/^(\d+):(\d{2})(?:\.\d+)?$/) || String(c || '').match(/^()(\d+(?:\.\d+)?)$/); return m ? (+m[1] || 0) * 60 + +m[2] : null; };
  const perStart = n => (n <= NPER ? (n - 1) * PER : NPER * PER + (n - NPER - 1) * OTL), perLen = n => (n <= NPER ? PER : OTL);
  const tOf = (n, clk, up) => { const c = secs(clk); if (!n) return 0; if (c == null) return perStart(n); return perStart(n) + Math.max(0, Math.min(perLen(n), up ? c / 60 : perLen(n) - c / 60)); };
  const wpAt0 = {}; if (Array.isArray(W)) W.forEach((w, i) => { if (w && w.playId != null) wpAt0[String(w.playId)] = [num((W[i - 1] || {}).homeWinPercentage), num(w.homeWinPercentage)]; });
  const wpOf = k => { const w = wpAt0[k]; return w && w[0] != null && w[1] != null ? w : null; };
  const st0 = C.status || {}, perNow = num(st0.period) || 0;
  if (BB[sp] || sp === 'nhl') { const per = perNow;
    const cur = D.state === 'in' && per ? tOf(per, st0.displayClock, false) : null;
    D.len = NPER * PER + Math.max(0, per - NPER) * OTL; D.elapsed = D.state === 'post' ? D.len : cur || 0;
    D.breaks = []; for (let n = 1; n < Math.max(NPER, per); n++) D.breaks.push(perStart(n + 1));
    D.preText = sp === 'nhl' ? 'Starts at puck drop' : 'Starts at tip-off'; }
  if (BB[sp]) {
    for (const p of P) { const c = p.coordinate; if (!p.shootingPlay || !c) continue; const x = num(c.x), y = num(c.y); if (x == null || y == null || x < 0 || x > 50 || y < -6 || y > 48) continue;
      const tx = p.text || '', blk = /\bblocks\b/i.test(tx), nm = (blk ? (tx.match(/blocks (.+?)\s?'s\b/i) || [])[1] : (tx.match(/^(.+?) (?:makes|misses)\b/i) || [])[1]) || '';
      const how = /dunk/i.test(tx) ? 'Dunk' : /layup/i.test(tx) ? 'Layup' : /hook/i.test(tx) ? 'Hook' : /tip/i.test(tx) ? 'Tip' : /jump|jumper/i.test(tx) ? 'Jumper' : '';
      const s0 = { k: String(p.id || p.sequenceNumber), s: sideOf((p.team || {}).id), x, y, made: !!p.scoringPlay, pts: num(p.scoreValue) || 0, three: /three point/i.test(tx) || (num(p.pointsAttempted) === 3), text: tx, per: num((p.period || {}).number) || 0, clock: (p.clock || {}).displayValue || '' };
      D.shots.push({ ...s0, blk, name: (() => { const n = String(nm).replace(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/i, '').trim(), w = n.split(/\s+/); return (w.length > 1 ? w.slice(1).join(' ') : n).toUpperCase(); })(),
        dist: num((tx.match(/(\d+)-foot/) || [])[1]), how, paint: y <= 14 && x >= 17 && x <= 33, t: tOf(s0.per, s0.clock), wp: wpOf(s0.k) }); }
    /* the lead minute by minute, the run going on now, lead changes, who has the ball */
    let la = 0, lh = 0, lead = 0, lc = 0; const fl = [{ t: 0, m: 0 }]; const sc = [];
    for (const p of P) { const A = num(p.awayScore), H = num(p.homeScore); if (A == null || H == null) continue; if (A !== la || H !== lh) { const t = tOf(num((p.period || {}).number) || 0, (p.clock || {}).displayValue);
      sc.push({ s: H > lh ? 'h' : 'a', n: (H - lh) + (A - la) }); la = A; lh = H; fl.push({ t, m: H - A }); const ld = Math.sign(H - A); if (ld && lead && ld !== lead) lc++; if (ld) lead = ld; } }
    D.flow = fl; D.lc = lc;
    if (sc.length) { const s1 = sc[sc.length - 1].s; let n = 0; for (let i = sc.length - 1; i >= 0 && sc[i].s === s1; i--) n += sc[i].n; D.run = { s: s1, n }; }
    if (D.state === 'in') { const other = k => (k === 'a' ? 'h' : k === 'h' ? 'a' : '');
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i], ty = String((p.type || {}).text || ''), tx = String(p.text || ''), k = sideOf((p.team || {}).id); if (!k) continue;
        if (/rebound/i.test(ty)) { D.poss = k; break; }
        if (/free throw/i.test(ty)) { const m = ty.match(/(\d) of (\d)/); if (m && m[1] === m[2] && /makes/i.test(tx)) { D.poss = other(k); break; } if (m && m[1] !== m[2]) { D.poss = k; break; } continue; }
        if (/turnover|bad pass|traveling|offensive foul|lost ball|shot clock|out of bounds/i.test(ty + ' ' + tx)) { D.poss = other(k); break; }
        if (p.shootingPlay) { if (p.scoringPlay) D.poss = other(k); break; }
        if (/timeout|substitution|foul/i.test(ty)) continue; break; }
      D.crunch = perNow >= NPER && (secs(st0.displayClock) ?? 999) <= 300 && Math.abs(a.score - h.score) <= 6; }
  }
  if (sp === 'nhl') {
    const K = { Shot: 'shot', Goal: 'goal', Missed: 'miss', 'Missed Shot': 'miss', Blocked: 'block', 'Blocked Shot': 'block' }, raw = [];
    const TYPES = /(?: Goal \(\d+\))?\s?(Wrist Shot|Snap Shot|Slap Shot|Backhand|Tip-In|Deflected|Wrap-around|Batted|Poke|Between Legs|Cradle)/i;
    for (const p of P) { const k = K[(p.type || {}).text]; const c = p.coordinate; if (!k || !c) continue; const x = num(c.x), y = num(c.y); if (x == null || y == null) continue;
      const tx = p.text || '', s0 = sideOf((p.team || {}).id);
      /* a blocked shot is credited to the blocker's team: the shot itself is the other team's */
      const sd = k === 'block' ? (s0 === 'a' ? 'h' : s0 === 'h' ? 'a' : '') : s0;
      const nm = (k === 'block' ? (tx.match(/^(.+?) shot blocked/i) || [])[1] : k === 'goal' ? (tx.match(/^(.+?) Goal\b/) || [])[1] : (tx.match(/^(.+?) (?:Wrist Shot|Snap Shot|Slap Shot|Backhand|Tip-In|Deflected|Wrap-around|Batted|Poke|Between Legs|Cradle)\b/i) || [])[1]) || '';
      raw.push({ k: String(p.id || p.sequenceNumber), s: sd, x, y, kind: k, text: tx, per: num((p.period || {}).number) || 0, clock: (p.clock || {}).displayValue || '',
        name: (() => { const n = String(nm).replace(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/i, '').trim(), w = n.split(/\s+/); return (w.length > 1 ? w.slice(1).join(' ') : n).toUpperCase(); })(),
        how: ((tx.match(TYPES) || [])[1] || '').toUpperCase(), pp: /power play/i.test(((p.strength || {}).text) || ''), wp: wpOf(String(p.id || p.sequenceNumber)) }); }
    /* teams switch ends every period: turn each period so the home team always shoots at the right-hand net */
    const flip = {}; let base = null;
    for (const per of [...new Set(raw.map(s => s.per))].sort((x, y) => x - y)) { const H = raw.filter(s => s.per === per && s.s === 'h' && s.kind !== 'block'), A = raw.filter(s => s.per === per && s.s === 'a' && s.kind !== 'block');
      const m = L => (L.length ? L.reduce((t, s) => t + s.x, 0) / L.length : 0), sc = m(H) - m(A);
      if (H.length + A.length >= 3 && Math.abs(sc) > 5) { flip[per] = sc < 0; if (base == null) base = { per, f: flip[per] }; } }
    for (const s of raw) { let f = flip[s.per]; if (f == null) f = base ? (Math.abs(s.per - base.per) % 2 ? !base.f : base.f) : false; D.shots.push(f ? { ...s, x: -s.x, y: -s.y } : s); }
    /* the flow: shot attempts for minus against, minute by minute (up = home), the goals marked; shots on goal; the power play now */
    let e = 0; const fl = [{ t: 0, m: 0 }]; D.goals = []; D.sog = { a: 0, h: 0 };
    for (const s of D.shots) { const t = tOf(s.per, s.clock, true); s.t = t; e += s.s === 'h' ? 1 : s.s === 'a' ? -1 : 0; fl.push({ t, m: e }); if (s.kind === 'goal') D.goals.push({ t, s: s.s, text: s.text }); if (s.kind === 'goal' || s.kind === 'shot') D.sog[s.s] = (D.sog[s.s] || 0) + 1; }
    D.flow = fl;
    if (D.state === 'in') { const now = D.elapsed, pens = P.filter(p => num(((p.type || {}).penaltyMinutes)) > 0).map(p => ({ s: sideOf((p.team || {}).id), t: tOf(num((p.period || {}).number) || 0, (p.clock || {}).displayValue, true), m: num(p.type.penaltyMinutes) }));
      const on = pens.filter(x => x.s && now >= x.t && now < x.t + x.m && !D.goals.some(g => g.s !== x.s && g.t > x.t && g.t <= now && x.m === 2));
      const n = { a: on.filter(x => x.s === 'a').length, h: on.filter(x => x.s === 'h').length };
      if (n.a !== n.h) { const pp = n.a > n.h ? 'h' : 'a'; D.pp = { s: pp }; D.strength = `${5 - Math.min(2, n.a)} on ${5 - Math.min(2, n.h)}`; }
      D.crunch = perNow >= 3 && (secs(st0.displayClock) ?? 9999) <= 300 && Math.abs(a.score - h.score) <= 1; }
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
  const top = `<div class="gc-top">${G.ctx.embed ? '<span></span>' : '<button type="button" class="gc-back" data-gc="back">← Back to ' + esc(G.ctx.from || 'the Slate') + '</button>'}${G.at ? `<span class="gc-upd">${d && d.state === 'in' ? '● Live · ' : ''}updated ${new Date(G.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>` : ''}</div>`;
  const pd = pred(), on = sideOn(pd), sw = pd ? sideTabs(sp, on, d || { state: pd.state }) : '';
  if (on !== 'live') return paintPred(top, sw, pd, on, fresh); G.went = on;
  if (!d && pd && !G.id) { el.innerHTML = top + sw + '<div class="paper blank"><b>The scoreboard hasn’t loaded yet</b><p>Looking for this game on ESPN. It opens here as soon as it answers.</p></div>'; return; }
  if (!d) { el.innerHTML = top + sw + (G.err ? `<div class="paper blank"><b>${esc(G.err)}</b><p>ESPN didn’t answer. <button type="button" class="link" data-gc="retry">Try again</button></p></div>` : '<div class="gc-load"><div class="shimmer"></div></div>'); return; }
  const lead = d.a.score === d.h.score ? '' : d.a.score > d.h.score ? 'a' : 'h';
  const chip = (t, k) => `<div class="gc-tm ${lead === k ? 'lead' : ''}" style="--tc:${t.color}"><b>${esc(t.ab)}</b><span>${esc(t.name)}</span><em>${d.state === 'pre' ? '' : t.score}</em></div>`;
  const status = d.state === 'in' ? `<span class="gc-st live">● ${esc(d.detail)}</span>` : d.state === 'post' ? `<span class="gc-st">${esc(d.detail || 'Final')}</span>` : `<span class="gc-st">${esc(d.start ? new Date(d.start).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : d.detail)}</span>`;
  const wp = d.wp != null ? `<div class="gc-wp" role="img" aria-label="Win probability: ${esc(d.a.ab)} ${Math.round((1 - d.wp) * 100)}%, ${esc(d.h.ab)} ${Math.round(d.wp * 100)}%"><span style="--w:${(1 - d.wp) * 100}%;--tc:${d.a.color}">${esc(d.a.ab)} ${Math.round((1 - d.wp) * 100)}%</span><span style="--w:${d.wp * 100}%;--tc:${d.h.color}">${Math.round(d.wp * 100)}% ${esc(d.h.ab)}</span></div>` : '';
  const fbLast = FB[sp] ? (() => { const L = d.drives.flatMap(x => x.plays).filter(p => p.r && p.r.kind !== 'skip'); return L.length ? L[L.length - 1].k : ''; })() : '';
  const key = FB[sp] ? fbLast : (BB[sp] || sp === 'nhl') ? (d.shots.length ? d.shots[d.shots.length - 1].k : '') : d.feed[0] ? d.feed[0].k : '', isNew = fresh && key && key !== G.lastKey; if (fresh) G.lastKey = key;
  /* nothing new since the last look (the same play, score and clock): only the "updated" time moves, so a replay isn't cut off mid-flight */
  const sig = JSON.stringify([on, key, d.a.score, d.h.score, d.detail, d.sit, d.wp]);
  if (fresh && !isNew && sig === G.sig && el.querySelector('.gc-stage')) { const u = el.querySelector('.gc-upd'); if (u) u.textContent = (d.state === 'in' ? '● Live · ' : '') + 'updated ' + new Date(G.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }); return; }
  G.sig = sig;
  const picks = G.ctx.picksHtml ? G.ctx.picksHtml() : '';
  const feed = G.ctx.embed ? '' : feedHtml(d, isNew), picksBox = picks ? `<div class="gc-on">${picks}</div>` : '';
  if (FB[sp]) { put(`${top}${strip(d)}${sw}<div class="gc3-scene gc-stage" style="--ca:${d.a.color};--ch:${d.h.color}">${fbBug(d)}${field(d, isNew)}</div>${wp}${picksBox}${feed}`); return; }
  /* Dec 24 · basketball and hockey in 3D, the same stage as football */
  const A = BB[sp] ? bbScene(d, isNew) : sp === 'nhl' ? nhScene(d, isNew) : null;
  if (A) { put(`${top}${strip(d)}${sw}<div class="gc3-scene gc-stage a3-scene ${sp === 'nhl' ? 'ice' : 'hard'}" style="--ca:${d.a.color};--ch:${d.h.color}">${arBug(d)}${A.stage}</div>${wp}${picksBox}${A.below}${feed}`); return; }
  el.innerHTML = `${top}${sw}<div class="gc-bug">${chip(d.a, 'a')}${status}${chip(d.h, 'h')}</div>${wp}${picksBox}
    <div class="gc-stage"><div class="paper blank"><b>No live map for this sport</b><p>The play-by-play is below.</p></div></div>
    ${feed}`;
}
/* the rows that scroll sideways stay where the finger left them when the screen is drawn again */
const ROWS = ['.gc3-strip', '.g3-tabs', '.pbx-tabs'];
function put(h) { const el = G.el, one = q => (el.querySelector ? el.querySelector(q) : null), at = ROWS.map(q => { const x = one(q); return x ? x.scrollLeft : 0; }); el.innerHTML = h; ROWS.forEach((q, i) => { const x = at[i] && one(q); if (x) x.scrollLeft = at[i]; }); }
/* the predicted sides: drawn again only when something on them moved (a new score, new calls, another character) */
function paintPred(top, sw, pd, on, fresh) {
  const d = G.d || dOf(pd), sg = JSON.stringify([on, G.who, d.state, !!d.thin, pd.sig, on === 'all' ? [d.a.score, d.h.score, d.detail] : 0]);
  if (fresh && sg === G.sig && G.el.querySelector('.g3-now')) { const u = G.el.querySelector('.gc-upd'), n = G.el.querySelector('.g3-now'); if (u && G.at) u.textContent = (d.state === 'in' ? '● Live · ' : '') + 'updated ' + new Date(G.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }); n.innerHTML = nowTxt(d, pd); return; }
  const anim = G.went !== on; G.sig = sg; G.went = on;
  put(`${top}${strip(d)}${sw}${on === 'box' ? boxHtml(d, pd) : allHtml(d, pd, { sel: G.who, anim })}`);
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
/* Dec 24 · the court and the rink in 3D (arena3d.js), the same look as the football field: the scoreboard over the floor, the newest
   shot flying to the rim or the net, the shooter on a pin, the shots in view as chips to watch again, then the game's flow under it.
   Chris: "find a way to create 3d versions that give that same vibe for basketball and hockey". Last 4 stays the court's first view
   (Dec 1: "where I can actually see a shot when it's somewhere in the paint"); the rink opens on its last 5 the same way. */
export const LAST_NH = 5;
export function nhPerOpts(pers) { return [['last', `Last ${LAST_NH}`], [0, 'All'], ...pers.filter(n => n > 0).map(n => [n, perLab('nhl', n)])]; }
export function nhShown(shots, f) { const L = shots.filter(s => s.s && (f.side === 'all' || s.s === f.side) && (f.per === 'last' || !f.per || s.per === f.per)); return f.per === 'last' ? L.slice(-LAST_NH) : L; }
const lastName = n => String(n || '').replace(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/i, '').trim().split(/\s+/).slice(1).join(' ').toUpperCase() || String(n || '').toUpperCase();
function arBug(d) {
  const T = { a: d.a, h: d.h }, live = d.state === 'in', has = live && d.poss;
  const ball = d.sp === 'nhl' ? '' : '🏀';
  const side = (k, t) => `<div class="gc3-side ${k}${has === k ? ' poss' : ''}">${mark(t, 1)}<div class="gc3-sc"><em>${d.state === 'pre' ? '–' : t.score}</em>${has === k && ball ? `<i class="gc3-pos" aria-label="has the ball">${ball}</i>` : ''}${d.sp === 'nhl' && d.sog ? `<small class="a3-sog">${d.sog[k]} shots</small>` : ''}</div></div>`;
  const mid = live ? `<b class="gc3-clk">● ${esc(d.detail)}</b>${d.sp === 'nhl' ? `<span class="gc3-spot">${esc(d.strength || 'Even strength')}</span>` : d.run && d.run.n >= 6 ? `<span class="gc3-dd a3-run" style="--tc:${T[d.run.s].color}">${esc(T[d.run.s].ab)} ${d.run.n}-0</span><span class="gc3-spot">run</span>` : `<span class="gc3-spot">${d.lc ? `${d.lc} lead change${d.lc === 1 ? '' : 's'}` : ''}</span>`}`
    : d.state === 'post' ? `<b class="gc3-clk fin">${esc(d.detail || 'Final')}</b>` : `<b class="gc3-clk">${esc(d.start ? new Date(d.start).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : d.detail)}</b><span class="gc3-spot">${d.sp === 'nhl' ? 'Puck drop' : 'Tip-off'}</span>`;
  const pills = [d.pp ? `<span class="gc3-pill rz">${esc(T[d.pp.s].ab)} power play</span>` : '', live && d.crunch ? '<span class="gc3-pill two">Crunch time</span>' : ''].join('');
  return `<div class="gc-bug gc3-bug">${side('a', d.a)}<div class="gc3-mid">${mid}${pills ? `<div class="gc3-pills">${pills}</div>` : ''}</div>${side('h', d.h)}</div>`;
}
function arBanner(d, s, isLatest) {
  const t = d[s.s]; if (!t) return null;
  if (d.sp === 'nhl') return s.kind === 'goal' ? { text: `GOAL · ${s.name || t.ab}${s.pp ? ' · PP' : ''}`, color: t.color } : null;
  if (!s.made) return s.blk ? { text: 'REJECTED', color: (d[s.s === 'a' ? 'h' : 'a']).color } : null;
  if (isLatest && d.run && d.run.s === s.s && d.run.n >= 8) return { text: `${t.ab} ${d.run.n}-0 RUN`, color: t.color };
  if (/dunk/i.test(s.text)) return { text: `SLAM · ${s.name || t.ab}`, color: t.color };
  if (s.three) return { text: `THREE · ${s.name || t.ab}`, color: t.color };
  return null;
}
function arCap(d, s, latest) {
  const T = { a: d.a, h: d.h }, t = T[s.s]; if (!t) return '';
  const w = s.wp, sw = w ? Math.round(((s.s === 'h' ? 1 : -1) * (w[1] - w[0])) * 1000) / 10 : null, now = w ? Math.round((s.s === 'h' ? w[1] : 1 - w[1]) * 100) : null;
  const what = d.sp === 'nhl' ? { goal: `Goal${s.pp ? ' · power play' : ''}`, shot: 'Shot on goal · saved', miss: 'Missed the net', block: 'Blocked' }[s.kind] || 'Shot'
    : s.blk ? 'Blocked' : `${s.made ? 'Made' : 'Missed'} ${s.three ? '3' : s.how ? s.how.toLowerCase() : 'shot'}${s.dist ? ` · ${s.dist} ft` : ''}`;
  return `<div class="gc3-cap${s.made || s.kind === 'goal' ? ' sc' : ''}" style="--tc:${t.color}">${mark(t)}<div><p><b>${esc(what)}</b> <small>${latest ? 'Last shot' : 'Replay'} · ${esc(perLab(d.sp, s.per))} ${esc(s.clock)}</small></p>
    <p class="gc3-tx">${esc(s.text)}</p>${sw != null && Math.abs(sw) >= 0.1 ? `<p class="gc3-sw ${sw > 0 ? 'up' : 'dn'}">${esc(t.ab)} win chance ${now}% <b>${sw > 0 ? '▲' : '▼'} ${Math.abs(sw)}</b></p>` : ''}</div></div>`;
}
function arChips(d, L, sh, latestK) {
  if (!L.length) return '';
  const T = { a: d.a, h: d.h }, lab = s => (d.sp === 'nhl' ? (s.kind === 'goal' ? 'GOAL' : s.kind === 'shot' ? 'Save' : s.kind === 'miss' ? 'Wide' : 'Block') : s.blk ? 'Blk' : s.made ? `+${s.pts || (s.three ? 3 : 2)}` : '✕');
  return `<div class="gc3-plays" role="group" aria-label="Shots to watch again">${L.map((s, i) => `<button type="button" data-gc="shot" data-v="${esc(s.k)}" aria-pressed="${s === sh}" class="${s.made || s.kind === 'goal' ? 'td' : s.kind === 'block' || s.blk ? 'to' : ''}" style="--tc:${T[s.s] ? T[s.s].color : '#999'}"><small>${esc(T[s.s] ? T[s.s].ab : '')}</small>${esc(lastName(s.name).split(' ').pop() || '')} ${esc(lab(s))}</button>`).join('')}<button type="button" class="gc3-rp" data-gc="replay">↻ Replay</button>${sh && sh.k !== latestK ? '<button type="button" class="gc3-rp" data-gc="live">● Back to now</button>' : ''}</div>`;
}
function bbScene(d, isNew) {
  const ncaa = d.sp === 'ncaab', f = G.f, pers = [...new Set(d.shots.map(s => s.per))].sort((x, y) => x - y);
  if (!perOpts(d.sp, pers).some(([v]) => String(v) === String(f.per))) f.per = 'last';
  const S = shotsShown(d.shots, f), rot = f.per === 'last', newest = d.shots[d.shots.length - 1];
  let sh = f.shot && S.find(s => s.k === f.shot); if (!sh) { f.shot = ''; sh = S[S.length - 1]; }
  const latest = !!sh && sh === newest, anim = !!G.anim || (isNew && latest); G.anim = false;
  const ages = rot ? Object.fromEntries(S.map((s, i) => [s.k, S.length - 1 - i])) : null;
  const ban = sh && anim ? arBanner(d, sh, latest) : null;
  const sc = court3(d, { shots: S, show: sh, anim, ages, ban, zoom: f.zoom, label: sh ? `${d[sh.s] ? d[sh.s].ab : ''}: ${sh.text}` : 'The court' });
  const st = k => { const L = d.shots.filter(s => s.s === k && inPer(f.per, s)), m = L.filter(s => s.made).length, t3 = L.filter(s => s.three), m3 = t3.filter(s => s.made).length, pt = L.filter(s => s.made && s.paint).length * 2; return `<span style="--tc:${d[k].color}"><b>${esc(d[k].ab)}</b> FG ${m}/${L.length}${L.length ? ` (${Math.round(100 * m / L.length)}%)` : ''} · 3PT ${m3}/${t3.length} · paint ${pt}</span>`; };
  const pl = typeof f.per === 'number' && f.per ? perLab(d.sp, f.per) : f.per === 'h1' ? '1st half' : f.per === 'h2' ? '2nd half' : '';
  const key = rot ? `● made · ✕ missed · the last ${LAST_N} shots, newest ringed, older ones fade and roll off · tap a shot to watch it again · shooting is for the game`
    : `● made · ✕ missed${pl ? ` · ${esc(pl)} shots and shooting` : ' · every shot of the game'} · tap a shot to watch it again`;
  const chips = arChips(d, S.slice(-6), sh, newest && newest.k);
  const fl = d.flow && d.flow.length > 1 ? flow3(d, { pts: d.flow, len: d.len, breaks: d.breaks, label: 'Game flow · the lead, minute by minute' }) : '';
  return { stage: `${pickStrip(d)}<div class="gc3-stage">${sc.svg}</div>${venue(d)}${sh ? arCap(d, sh, latest) : `<p class="note gc-note">${d.state === 'pre' ? 'The floor comes alive at tip-off: every shot drawn where it was taken and flown to the rim.' : 'No shots yet.'}</p>`}${chips}`,
    below: `<div class="gc-ctl">${seg('side', [['all', 'Both teams'], ['a', esc(d.a.ab)], ['h', esc(d.h.ab)]], f.side)}${seg('zoom', [['auto', 'Full floor'], ['a', `${esc(d.a.ab)} end`], ['h', `${esc(d.h.ab)} end`]], f.zoom)}${d.shots.length ? seg('per', perOpts(d.sp, pers), f.per) : ''}</div>
    <div class="gc-stats">${st('a')}${st('h')}</div><p class="gc-key">${key}</p>${fl}` };
}
function nhScene(d, isNew) {
  const f = G.f, pers = [...new Set(d.shots.map(s => s.per))].sort((x, y) => x - y);
  if (!nhPerOpts(pers).some(([v]) => String(v) === String(f.per))) f.per = 'last';
  const S = nhShown(d.shots, f), rot = f.per === 'last', newest = d.shots[d.shots.length - 1];
  let sh = f.shot && S.find(s => s.k === f.shot); if (!sh) { f.shot = ''; sh = S[S.length - 1]; }
  const latest = !!sh && sh === newest, anim = !!G.anim || (isNew && latest); G.anim = false;
  const ages = rot ? Object.fromEntries(S.map((s, i) => [s.k, S.length - 1 - i])) : null;
  const ban = sh && anim ? arBanner(d, sh, latest) : null;
  const sc = rink3(d, { shots: S, show: sh, anim, ages, ban, zoom: f.zoom, label: sh ? `${d[sh.s] ? d[sh.s].ab : ''}: ${sh.text}` : 'The rink' });
  const st = k => { const L = d.shots.filter(s => s.s === k && (f.per === 'last' || !f.per || s.per === f.per)); return `<span style="--tc:${d[k].color}"><b>${esc(d[k].ab)}</b> ${L.filter(s => s.kind === 'goal').length} G · ${L.filter(s => s.kind === 'shot' || s.kind === 'goal').length} SOG · ${L.filter(s => s.kind === 'miss').length} missed · ${L.filter(s => s.kind === 'block').length} blocked</span>`; };
  const chips = arChips(d, S.slice(-6), sh, newest && newest.k);
  const fl = d.flow && d.flow.length > 1 ? flow3(d, { pts: d.flow, len: d.len, marks: d.goals, breaks: d.breaks, unit: 'att', label: 'Game flow · who is getting the shots, goals marked' }) : '';
  return { stage: `${pickStrip(d)}<div class="gc3-stage">${sc.svg}</div>${venue(d)}${sh ? arCap(d, sh, latest) : `<p class="note gc-note">${d.state === 'pre' ? 'The rink comes alive at puck drop: every shot drawn where it was taken and sent to the net.' : 'No shots yet.'}</p>`}${chips}`,
    below: `<div class="gc-ctl">${seg('side', [['all', 'Both teams'], ['a', esc(d.a.ab)], ['h', esc(d.h.ab)]], f.side)}${seg('zoom', [['auto', 'Whole rink'], ['a', `${esc(d.a.ab)} zone`], ['h', `${esc(d.h.ab)} zone`]], f.zoom)}${d.shots.length ? seg('per', nhPerOpts(pers), f.per) : ''}</div>
    <div class="gc-stats">${st('a')}${st('h')}</div><p class="gc-key">big ring = goal · ● on goal · ○ missed · ✕ blocked · ${esc(d.a.ab)} shoots ← · → ${esc(d.h.ab)} shoots · tap a shot to watch it again</p>${fl}` };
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
  return `<div class="gc3-strip" role="list">${L.sort((x, y) => (y.tk || 0) - (x.tk || 0) || rank(x) - rank(y)).slice(0, 16).map(x => { const [aa, hh] = String(x.g || '').split('@'), me = String(x.id) === G.id;
    return `<button type="button" role="listitem" class="gc3-g${me ? ' on' : ''}${x.state === 'in' ? ' live' : ''}${x.tk ? ' tk' : ''}" data-gc="game" data-v="${esc(x.id)}"${me ? ' aria-current="true"' : ''}><b>${esc(aa)}</b>${x.state === 'pre' ? '' : ` ${x.a ?? ''}`}<span>${esc(x.state === 'in' ? x.detail : x.state === 'post' ? 'Final' : x.t ? new Date(x.t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : x.detail)}</span>${x.state === 'pre' ? '' : `${x.h ?? ''} `}<b>${esc(hh)}</b></button>`; }).join('')}</div>`;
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
const venue = d => (d.where ? `<p class="gc3-ven">${esc(d.where)}${d.cup && d.floor ? ' <b>NBA Cup floor</b>' : ''}</p>` : '');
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
  return `${pickStrip(d)}<div class="gc3-stage">${svg}</div>${venue(d)}${cap}${chips}${dsum}
    <p class="gc-key"><i class="gk gk-los"></i>line of scrimmage <i class="gk gk-ltg"></i>line to gain · dashes in the air = a pass or kick · ✕ incomplete · tap a play to watch it again</p>${chart}`;
}
