/* ═══ THE BREAKDOWNS, THE WORDS · a big game told whole, the desk's lead read first (Dec 25) ═══════════════════════════════════════════
   Dec 25, Chris: "why didn't any mascot breakdowns of the game get released into the social realm today?" → "Big games only" → "it
   shouldn't just go out right before games… they should fly sporadically throughout the day for different games… this is Christmas so
   every game is a big game".
   Dec 25, 3:38 PM, Chris: "Going forward let the mascot give the lead read of the game… We ain't gonna gatekeep in the videos… We just
   want to let them know to follow our socials and subscribe to the app." So each one now leads with the read (lead.mjs: whose call it
   is, official or a lean, and why), and ends on that one ask. Built from:
     · the day's locked board, the members' card: the calls, whose they are, their books, the predicted finals
     · ESPN: the schedule, venue, TV, records, streaks, home and road, points for and against, averages, injuries, the book's line
   The narrator is the mascot of the side it likes (the home side's for a total). Nothing here guesses: a fact that can't be read is
   left out, and a reason is only given when it points the read's way.
   gameOf(want, ctx) → the read readcast.mjs draws (mode: 'game'), or null. bigGames(events, …) → the day's big games, best first.
   spread(games, …) → when each one posts. */
import { J, SPX, eventOf, teamOf, outOf } from './reads.mjs';
import { leadOf, sideOf, whysOf, scoreWords, recWords, FOLLOW } from './lead.mjs';
const log = (...a) => console.log('[breakdowns]', ...a);
const ctDay = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ h >>> 15) >>> 0; };
export const PRO = ['nfl', 'nba', 'nhl'], COLLEGE = ['ncaaf', 'ncaab'], ALL = [...PRO, ...COLLEGE];

/* ── the holidays: days when every pro game is big (Chris, Dec 25: "this is Christmas so every game is a big game") ── */
const nth = (y, m, dow, n) => { const f = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return 1 + ((dow - f + 7) % 7) + (n - 1) * 7; };
export function holidayOf(d) { const [y, m, dd] = String(d).split('-').map(Number), th = nth(y, 11, 4, 4);
  if (m === 12 && dd === 24) return 'Christmas Eve'; if (m === 12 && dd === 25) return 'Christmas Day'; if (m === 12 && dd === 31) return 'New Year\'s Eve'; if (m === 1 && dd === 1) return 'New Year\'s Day';
  if (m === 11 && dd === th) return 'Thanksgiving'; if (m === 11 && dd === th + 1) return 'Black Friday'; if (m === 1 && dd === nth(y, 1, 1, 3)) return 'MLK Day'; return null; }

/* ── what makes a game big ── */
const pctOf = s => { const m = String(s || '').match(/(\d+)-(\d+)(?:-(\d+))?/); if (!m) return null; const w = +m[1], l = +m[2], t = +(m[3] || 0), n = w + l + t; return n ? { w, l, t, n, p: (w + t / 2) / n } : null; };
const natl = c => [...new Set([...((c.broadcasts || []).filter(b => /national/i.test(b.market || '')).flatMap(b => b.names || [])), ...((c.geoBroadcasts || []).filter(g => /national/i.test((g.market || {}).type || '')).map(g => (g.media || {}).shortName))].filter(Boolean))].filter(n => !/league pass|center ice|espn\+|nba tv|nhl network|sunday ticket/i.test(n));
const rankOf = x => { const r = (x.curatedRank || {}).current; return r && r <= 25 ? r : null; };
const overall = x => (((x.records || []).find(r => r.type === 'total' || r.name === 'overall') || (x.records || [])[0]) || {}).summary;
/* one game → { score, why[] }, or null when it isn't big. Any one reason is enough; the score only orders the day. */
export function bigOf(e, sp, o = {}) { const c = (e.competitions || [])[0] || {}, cs = c.competitors || [], A = cs.find(x => x.homeAway === 'away'), H = cs.find(x => x.homeAway === 'home'); if (!A || !H) return null;
  const why = []; let score = 0; const add = (n, w) => { score += n; why.push(w); }, hol = o.holiday, tv = natl(c), a = pctOf(overall(A)), h = pctOf(overall(H)), ra = rankOf(A), rh = rankOf(H), note = [(c.notes || []).map(n => n.headline).join(' '), e.name].join(' ');
  if ((e.season || {}).type === 3 && PRO.includes(sp)) add(100, 'a playoff game');
  if (sp === 'ncaaf' && ((e.season || {}).type === 3 || /bowl|playoff|championship/i.test(note))) add(/playoff|semifinal|quarterfinal|national championship/i.test(note) ? 100 : 40, /playoff|semifinal|quarterfinal|national championship/i.test(note) ? 'a College Football Playoff game' : 'a bowl game');
  if (sp === 'ncaab' && ((e.season || {}).type === 3 || /ncaa tournament|men's basketball championship/i.test(note))) add(80, 'a tournament game');
  if (hol && PRO.includes(sp)) add(60, hol); if (/nba cup/i.test(note)) add(30, 'an NBA Cup game');
  if (PRO.includes(sp) && a && h && a.n >= 8 && h.n >= 8 && a.p >= 0.6 && h.p >= 0.6) add(35, 'two teams winning 60% or more');
  if (COLLEGE.includes(sp) && ra && rh) add(45 + (ra <= 10 && rh <= 10 ? 20 : 0), `No. ${ra} at No. ${rh}`);
  if (sp === 'nfl' && tv.length) { const t = Date.parse(e.date), hr = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(t)), dw = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short' }).format(new Date(t)); if (dw !== 'Sun' || hr >= 18) add(40, 'a stand-alone national game'); }
  if (/^(nba|nhl)$/.test(sp) && tv.length) add(25, 'on national TV');
  if (!why.length) return null;
  const sprd = Math.abs(+(((c.odds || [])[0] || {}).spread)); if (isFinite(sprd) && sprd <= (sp === 'nhl' ? 1.5 : 3.5) && sp !== 'nhl') score += 8;
  score += Math.round(20 * (((a && a.p) || 0.5) + ((h && h.p) || 0.5) - 1)); return { score, why, tv }; }

/* ── the day's facts, one pull a league ── */
const FACTS = {};
export async function leagueOf(sp, F = fetch) { if (FACTS[sp]) return FACTS[sp]; const S = SPX[sp], out = { teams: new Map(), n: 0, ppg: new Map() }; FACTS[sp] = out; if (!S || !PRO.includes(sp)) return out;
  const j = await J(F, `https://site.api.espn.com/apis/v2/sports/${S[0]}/${S[1]}/standings`), rows = [];
  const walk = (n, conf) => { const cf = /conference/i.test(n.name || '') ? n.name.replace(/\s*conference/i, '') : conf; for (const e of ((n.standings || {}).entries) || []) rows.push([e, cf]); for (const k of n.children || []) walk(k, cf); }; if (j) walk(j, null);
  for (const [e, conf] of rows) { const st = Object.fromEntries((e.stats || []).map(s => [s.name, s.displayValue])), v = k => { const x = parseFloat(String(st[k] || '').replace(/,/g, '')); return isFinite(x) ? x : null; };
    const ov = pctOf(st.overall) || { w: v('wins'), l: v('losses'), t: v('ties') || v('otLosses') || 0, n: 0 }, gp = v('gamesPlayed') || (ov.w + ov.l + (ov.t || 0)) || 0; if (!gp) continue;
    out.teams.set(String(e.team.id), { rec: String(st.overall || `${ov.w}-${ov.l}`).split(',')[0], streak: st.streak || '', l10: String(st['Last Ten Games'] || '').split(',')[0], home: String(st.Home || '').split(',')[0], road: String(st.Road || '').split(',')[0], seed: v('playoffSeed'), conf,
      pf: v('avgPointsFor') ?? (v('pointsFor') != null ? v('pointsFor') / gp : null), pa: v('avgPointsAgainst') ?? (v('pointsAgainst') != null ? v('pointsAgainst') / gp : null), gp }); }
  const T = [...out.teams.values()]; out.n = T.length; const rk = (k, dir) => [...T].filter(t => t[k] != null).sort((x, y) => dir * (y[k] - x[k])).forEach((t, i) => { t[k + 'R'] = i + 1; }); rk('pf', 1); rk('pa', -1);   /* 1 = scores the most · 1 = gives up the least */
  if (sp === 'nba' || sp === 'nhl') { const q = sp === 'nba' ? 'sort=offensive.avgPoints:desc' : 'category=skaters&sort=offensive.points:desc', b = await J(F, `https://site.web.api.espn.com/apis/common/v3/sports/${S[0]}/${S[1]}/statistics/byathlete?region=us&lang=en&contentorigin=espn&isqualified=false&limit=400&${q}`);
    const cat = (n) => { const c = ((b && b.categories) || []).find(x => x.name === n); return c ? c.names : []; }, gi = cat('general'), oi = cat('offensive');
    for (const a of (b && b.athletes) || []) { const g = (a.categories || []).find(x => x.name === 'general'), o = (a.categories || []).find(x => x.name === 'offensive'); if (!g || !o) continue;
      const at = (names, tot, k) => parseFloat(String((tot || [])[names.indexOf(k)] ?? '').replace(/,/g, '')); const gp = sp === 'nba' ? at(gi, g.totals, 'gamesPlayed') : at(gi, g.totals, 'games');
      out.ppg.set(String(a.athlete.displayName).toLowerCase(), { n: a.athlete.displayName, team: String(a.athlete.teamId || ''), gp, v: sp === 'nba' ? at(oi, o.totals, 'avgPoints') : at(oi, o.totals, 'points'), g: sp === 'nhl' ? at(oi, o.totals, 'goals') : null }); } }
  return out; }

/* ── words ── */
const nd = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'], CARD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const th = (n, w) => n === 1 ? `the ${w}` : `${ORD[n]} ${w}`;
const recSay = r => { const m = String(r || '').match(/^(\d+)-(\d+)(?:-(\d+))?/); return !m ? '' : m[3] && +m[3] ? `${+m[1]}, ${+m[2]} and ${+m[3]}` : `${+m[1]} and ${+m[2]}`; };
const halfSay = n => { n = Math.abs(+n); return n === 0.5 ? 'half a point' : n % 1 ? `${Math.floor(n)} and a half` : String(n); };
const Q = { lead: ['What\'s the lead read?', 'So what\'s the read?', 'Who do we like?'], in: ['How do they walk in?', 'So who\'s hot?', 'What are we looking at?'], swing: ['So where does it swing?', 'What decides it?', 'Where\'s the pressure?'], desk: ['Who knows \'em?', 'Who\'s been right on these two?', 'Who do I trust here?'], none: ['Anybody big missing?', 'Who\'s out?'], out: ['Who\'s out?', 'Who\'s sitting this one out?', 'Anybody big missing?'] };
export const ask = (k, seed) => Q[k][hash(seed + k) % Q[k].length];
/* how a team walks in: its record, then the one thing worth saying about it */
function tagOf(t) { if (!t) return ''; const st = String(t.streak).match(/^([WL])(\d+)/), l10 = pctOf(t.l10);
  if (st && +st[2] >= 3) return st[1] === 'W' ? `winners of ${CARD[+st[2]] || +st[2]} straight` : `losers of ${CARD[+st[2]] || +st[2]} straight`;
  const seat = t.seed && t.seed <= 4 && t.conf ? `${ORD[t.seed]} in the ${t.conf.replace(/ern$/, '').replace('American Football', 'AFC').replace('National Football', 'NFC')}` : '';
  if (l10 && l10.w >= 7 && !seat) return `winners of ${CARD[l10.w]} of their last ten`; if (l10 && l10.w <= 3) return `${seat ? seat + ', but they\'ve won ' : 'winners of '}just ${CARD[l10.w]} of their last ten`; return seat; }
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ── where it swings: the strongest true thing in the numbers, by rank gaps ── */
const last = n => { const w = String(n || '').split(/\s+/).filter(x => !/^(jr\.?|sr\.?|ii|iii|iv)$/i.test(x)); return w[w.length - 1] || n; };
export function swingOf(sp, T, L, out, all) { const N = L.n || 0, a = T.a.f, h = T.h.f, C = [], unit = sp === 'nhl' ? 'goals' : 'points', r1 = x => sp === 'nhl' ? (+x).toFixed(1) : String(Math.round(x)), top = Math.max(3, Math.round(N / 3));
  if (a && h && N >= 20) { for (const [X, Y] of [[T.a, T.h], [T.h, T.a]]) { const x = X.f, y = Y.f; if (x.pf == null || y.pa == null) continue; const xR = x.pfR, yR = y.paR, fx = X === T.a ? 'a' : 'h', fy = fx === 'a' ? 'h' : 'a';
      if (xR <= top && yR > N - top) C.push({ f: fx, s: (N - xR) + yR, say: `The ${X.name} score ${r1(x.pf)} a ${sp === 'nfl' ? 'game' : 'night'}, ${ORD[xR] ? `${th(xR, 'best')}` : `${nd(xR)}`} in the league. The ${Y.name} give up ${r1(y.pa)}, ${N - yR < 5 ? 'bottom five' : `${nd(yR)} of ${N}`}.`, show: `${X.ab} SCORES ${r1(x.pf)} (${nd(xR).toUpperCase()}) · ${Y.ab} ALLOWS ${r1(y.pa)} (${nd(yR).toUpperCase()})` });
      if (xR <= 6 && yR <= 6) C.push({ s: N + 12 - xR - yR, say: `The ${X.name} are ${ORD[xR]} in scoring, ${r1(x.pf)} a ${sp === 'nfl' ? 'game' : 'night'}. The ${Y.name} are ${ORD[yR]} at stopping it, ${r1(y.pa)} allowed. Something gives.`, show: `${X.ab} OFFENSE ${nd(xR).toUpperCase()} (${r1(x.pf)}) · ${Y.ab} DEFENSE ${nd(yR).toUpperCase()} (${r1(y.pa)})` });
      if (xR > N - top && yR <= top) C.push({ f: fy, s: (xR + N - yR) * 0.8, say: `The ${X.name} only score ${r1(x.pf)} a ${sp === 'nfl' ? 'game' : 'night'}, and the ${Y.name} give up just ${r1(y.pa)}, ${ORD[yR] ? th(yR, 'fewest') : nd(yR)} in the league.`, show: `${X.ab} SCORES ${r1(x.pf)} (${nd(xR).toUpperCase()}) · ${Y.ab} ALLOWS ${r1(y.pa)} (${nd(yR).toUpperCase()})` }); }
    const ar = pctOf(a.road), hh = pctOf(h.home); if (ar && hh && ar.n >= 5 && hh.n >= 5) { const gap = hh.p - ar.p, base = N * 0.9 + 40 * (Math.abs(gap) - 0.25);
      if (gap >= 0.25) C.push({ f: 'h', s: base, say: `The ${T.h.name} are ${recSay(h.home)} at home. The ${T.a.name} are ${recSay(a.road)} on the road.`, show: `${T.h.ab} ${h.home} AT HOME · ${T.a.ab} ${a.road} ON THE ROAD` });
      if (ar.p >= 0.7) C.push({ f: 'a', why: `The ${T.a.name} are ${recSay(a.road)} on the road.`, s: N * 0.9 + 40 * (ar.p - 0.65), say: `The ${T.a.name} travel. ${cap(recSay(a.road))} on the road. The ${T.h.name} are ${recSay(h.home)} in their own building.`, show: `${T.a.ab} ${a.road} ON THE ROAD · ${T.h.ab} ${h.home} AT HOME` }); } }
  /* nothing lopsided: the best single thing either team does */
  if ((all || !C.length) && a && h && N >= 20) for (const X of [T.a, T.h]) { const x = X.f, f = X === T.a ? 'a' : 'h', per = sp === 'nfl' ? 'game' : 'night'; if (x.paR && x.paR <= 10) C.push({ f, s: 12 - x.paR, say: `The ${X.name} give up just ${r1(x.pa)} a ${per}, ${th(x.paR, 'fewest')} in the league.`, show: `${X.ab} ALLOWS ${r1(x.pa)}, ${nd(x.paR).toUpperCase()} FEWEST` }); if (x.pfR && x.pfR <= 10) C.push({ f, s: 11.5 - x.pfR, say: `The ${X.name} put up ${r1(x.pf)} a ${per}, ${th(x.pfR, 'most')} in the league.`, show: `${X.ab} SCORES ${r1(x.pf)}, ${nd(x.pfR).toUpperCase()} MOST` }); }
  /* a scorer who's out: what the team has to replace */
  if (sp === 'nba') for (const [X, sd] of [[T.a, 'a'], [T.h, 'h']]) { const m = ((out && out[sd]) || []).find(x => /^(out|ir|doubtful)/i.test(x.st) && x.v >= 18 && x.gp >= 8); if (m && X.f && X.f.pf) C.push({ f: sd === 'a' ? 'h' : 'a', gone: m.v, s: N + (m.v - 18) * 1.5, say: `The ${X.name} score ${r1(X.f.pf)} a night, and ${last(m.n)} is ${Math.round(m.v)} of that. Who makes it up?`, show: `${X.ab} SCORES ${r1(X.f.pf)} · ${last(m.n).toUpperCase()}'S ${Math.round(m.v)} SIT OUT` }); }
  C.sort((x, y) => y.s - x.s); return all ? C : C.slice(0, 1); }

/* the best healthy scorer on each side, and what a missing one takes with them */
function starsOf(sp, T, L, out, ev) { const S = { a: null, h: null }; const isOut = (sd, n) => (out[sd] || []).some(x => x.n.toLowerCase() === String(n).toLowerCase());
  for (const sd of ['a', 'h']) { const id = String(T[sd].id); if (sp === 'nba' || sp === 'nhl') { const P = [...L.ppg.values()].filter(p => p.team === id && p.gp >= 5 && isFinite(p.v) && !isOut(sd, p.n)).sort((x, y) => y.v - x.v)[0]; if (P) S[sd] = { n: P.n, v: P.v, lab: sp === 'nba' ? `${Math.round(P.v)} PPG` : `${P.v} PTS`, say: sp === 'nba' ? `${last(P.n)}, ${Math.round(P.v)} a night` : `${P.n} with ${P.v} points` }; }
    else if (sp === 'nfl' || sp === 'ncaaf') { const x = sd === 'a' ? ev.A : ev.H, q = ((x.leaders || []).find(l => l.name === 'passingLeader' || l.name === 'passingYards') || {}).leaders, r = ((x.leaders || []).find(l => l.name === 'rushingLeader' || l.name === 'rushingYards') || {}).leaders; const p = q && q[0], ru = r && r[0];
      const yd = z => { const m = String((z && z.displayValue) || '').match(/([\d,]+)\s*YDS/i); return m ? +m[1].replace(/,/g, '') : null; }, td = z => { const m = String((z && z.displayValue) || '').match(/(\d+)\s*TD/i); return m ? +m[1] : null; };
      const pick = ru && yd(ru) >= 1000 && !isOut(sd, ru.athlete.displayName) ? { n: ru.athlete.displayName, y: yd(ru), t: td(ru), k: 'on the ground', K: 'RUSH' } : p && yd(p) && !isOut(sd, p.athlete.displayName) ? { n: p.athlete.displayName, y: yd(p), t: td(p), k: 'through the air', K: 'PASS' } : null;
      if (pick) S[sd] = { n: pick.n, v: pick.y, lab: `${pick.y.toLocaleString('en-US')} ${pick.K}`, say: `${pick.n}, ${pick.t ? `${pick.t} touchdowns` : `${pick.y} yards`} ${pick.k}` }; }
    else { const l = (((sd === 'a' ? ev.A : ev.H).leaders || []).find(z => /pointsPerGame|points/i.test(z.name)) || {}).leaders; if (l && l[0] && +l[0].value >= 5 && !isOut(sd, l[0].athlete.displayName)) S[sd] = { n: l[0].athlete.displayName, v: +l[0].value, lab: `${Math.round(l[0].value)} PPG`, say: `${l[0].athlete.displayName} at ${Math.round(l[0].value)} a night` }; } }
  return S; }

/* ── who on the desk knows these teams: TheDesk's public page only (see the top) ── */
export function deskOf(view, sp, ga, gh) { const row = ab => { const R = []; for (const c of (view && view.characters) || []) { const t = (c.teams || []).find(x => x.sp === sp && x.team === ab); if (!t || !c.name) continue; const z = x => x || [0, 0, 0, 0], A = [z(t.ml), z(t.ats), z(t.ou)], w = A.reduce((s, x) => s + x[0] + x[2], 0), l = A.reduce((s, x) => s + x[1] + x[3], 0), n = w + l;
      const rec = c.form || c.record || {}, losing = (rec.w || 0) + (rec.l || 0) >= 5 && (+rec.u || 0) < 0; if (n < 8 || w / n < 0.58 || losing) continue;   /* a losing book, or a character losing on its official picks, isn't shown */
      R.push({ who: c.name, v: c.v, color: c.color || '#F2C94C', w, l, low: w / n - 1.28 * Math.sqrt(w * l / n) / n, team: ab }); } return R.sort((x, y) => y.low - x.low); };
  const a = row(ga).map(x => ({ ...x, sd: 'a' })), h = row(gh).map(x => ({ ...x, sd: 'h' })); let best = null;   /* one for each team when two different characters can, else the strongest one */
  for (const x of a) for (const y of h) if (x.v !== y.v && (!best || x.low + y.low > best[0].low + best[1].low)) best = [x, y]; if (best) return best.sort((x, y) => y.low - x.low); return [...a, ...h].sort((x, y) => y.low - x.low).slice(0, 1); }

/* the game, told: { mode:'game', … } for readcast.mjs. want: { sp, game, start }, ctx: { view, fetch, holiday, why } */
export async function gameOf(want, ctx = {}) { const F = ctx.fetch || fetch, sp = want.sp, ev = want.ev || await eventOf(want, F); if (!ev) { log('no ESPN game for', sp, want.game); return null; }
  const [ga, gh] = String(want.game).toUpperCase().split('@'), away = teamOf(ev.A, ga), home = teamOf(ev.H, gh), L = await leagueOf(sp, F), fact = (x, t) => L.teams.get(String(t.id)) || (overall(x) ? { rec: overall(x).split(',')[0], streak: '', l10: '', home: '', road: '', seed: null } : null);
  away.f = fact(ev.A, away); home.f = fact(ev.H, home); const T = { a: away, h: home }, start = want.start || ev.e.date, seed = `${want.game}|${ctDay(Date.parse(start))}`;
  const out = await outOf(want, ev, F, { maxRank: 2, keep: 12 }), P = n => L.ppg.get(String(n).toLowerCase());
  for (const sd of ['a', 'h']) { out[sd].forEach(x => { const p = P(x.n); x.v = p && isFinite(p.v) && p.gp >= 3 ? p.v : 0; x.gp = p ? p.gp : 0; });   /* a star hurt in October still counts (Edwards, 4 games); his average is only said once it's 8 games deep */ if (sp === 'nba' || sp === 'nhl') out[sd].sort((x, y) => y.v - x.v); else { const W = { QB: 9, RB: 6, WR: 6, TE: 5, LT: 4, OT: 3, CB: 3, DE: 3, LB: 3, S: 2, DT: 2 }; const w = x => (W[x.pos] || 1) - (/^ir$/i.test(x.st) && !(Date.parse(start) - Date.parse(x.at || '') < 21 * 864e5) ? 4 : 0);   /* a star put on injured reserve this month is still news */ out[sd].sort((x, y) => w(y) - w(x)); } const big = out[sd].filter(x => x.v >= (sp === 'nba' ? 6 : sp === 'nhl' ? 12 : 0)); out[sd] = (big.length || sp === 'nba' || sp === 'nhl' ? big : out[sd]).slice(0, 6); }   /* only the ones who move a game: a bench player out since October isn't news */
  const stars = starsOf(sp, T, L, out, ev), o = (ev.c.odds || [])[0] || {}, spr = isFinite(+o.spread) && o.spread !== null ? +o.spread : null, tot = +o.overUnder || null;
  const line = spr == null && !tot ? null : { fav: spr == null || spr === 0 ? null : spr < 0 ? home : away, by: spr == null ? null : Math.abs(spr), total: tot };
  const v = ev.c.venue || {}, tv = natl(ev.c), hol = ctx.holiday !== undefined ? ctx.holiday : holidayOf(ctDay(Date.parse(start)));
  /* the lead read (lead.mjs), off the day's locked board: ctx.board is the feed's board */
  const bd = ctx.board || null, bg = ctx.bg || ((bd && bd.games) || []).find(g => g && g.sp === sp && String(g.game).toUpperCase() === String(want.game).toUpperCase() && (!g.start || Math.abs(Date.parse(g.start) - Date.parse(start)) < 36e5 * 6)) || null, lead = leadOf(bg, ctx.view, { cast: (bd && bd.cast) || {}, only: ctx.only });
  const D = { sp, a: away, h: home, out, swing: swingOf(sp, T, L, out, true), fx: bg && bg.fx, line }, TB = { [ga]: away, [gh]: home };
  return { mode: 'game', lead, pick: lead ? lead.pick : '', price: lead ? lead.price : null, p: lead && lead.off ? lead.p : null, n: ctx.n || null, whys: whysOf(lead, D), score: scoreWords(lead, D), rec: lead && recWords(lead.rec, lead, TB), rec2: lead && lead.also && recWords(lead.also.rec, lead, TB),
    sp, game: want.game, key: `game|${sp}|${want.game}`, away, home, kind: lead && lead.best ? 'Best 3' : 'The lead read', start, venue: v.fullName || '', city: (v.address && v.address.city) || '', tv, line, out, stars, holiday: hol, why: [], chars: lead && lead.who ? [lead.who, lead.also && lead.also.who].filter(Boolean) : [], how: null, big: ctx.why || [], seed,
    neutral: !!ev.c.neutralSite, cup: /nba cup|in-season tournament/i.test(JSON.stringify(ev.c.notes || []) + ' ' + (ev.e.name || '')) }; }

/* a Best 3 pick told the same way: its own pick is the read. The chance is left out when it's below what the price needs (a pick two
   Snipers put up carries the price's own chance there, which isn't why it's a pick). null: no board to read it from */
export async function bestOf(leg, ctx = {}) { const s = sideOf(leg.game, leg.pick), pr = +leg.price, need = !pr ? 1 : pr < 0 ? -pr / (100 - pr) : 100 / (100 + pr); if (!s || !SPX[leg.sp] || !(((ctx.board || {}).games) || []).some(g => g.sp === leg.sp && String(g.game).toUpperCase() === String(leg.game).toUpperCase())) return null;
  return gameOf({ sp: leg.sp, game: leg.game, start: leg.start }, { ...ctx, n: leg.n || 1, only: { ...s, pick: leg.pick, price: leg.price, p: leg.p > need ? leg.p : null } }); }

/* what is said: the same shape as readcast's script(), with its delivery settings handed in. The read comes first, then who's out,
   then why, then the one ask. trim 1–3 tells it shorter (a Story stops at 60 seconds): the second name and the streaks go first, then the
   records, and the reasons last. */
export function gameScript(r, D) { const { ASK, HIT, line, sentence, list, ctTime, pickWords } = D, ANS = { ...D.ANS, speed: 1.12, gap: 0.16 }, tm = ctTime(r.start), out = [], a = r.away, h = r.home, sp = r.sp, L = r.lead, k = r.trim || 0;
  const tv = (r.tv || []).slice(0, 2);
  out.push(line('open', [{ ...HIT, text: `${a.name} at ${h.name}!` }, r.holiday ? { ...HIT, text: `${r.holiday}!` } : null, { ...ANS, text: sentence(`${r.venue ? `${r.venue}, ` : ''}${tm ? `${tm.hm} Central` : 'tonight'}${tv.length ? `, on ${tv[0]}` : ''}`) }]));
  if (L) { const pw = pickWords(r), pr = L.m === 'ml' ? D.spokenPrice(L.price) : ''; out.push(line('what', [{ ...ASK, text: ask('lead', r.seed) }, { ...HIT, speed: 0.98, text: `${cap(pw.say)}${pr ? `, ${pr}` : ''}!` },
      { ...ANS, text: L.best ? 'That\'s one of our Best 3.' : L.off ? 'That\'s an official pick.' : L.who ? 'It\'s a lean, not an official pick.' : 'It\'s only a lean. Nobody here has a winning record on it.' },
      L.who && r.rec ? { ...ANS, text: `${L.who} is ${r.rec.say}.` } : null, L.also && r.rec2 && k < 1 ? { ...ANS, text: `${L.also.who} is on it too, ${L.also.rec.w} and ${L.also.rec.l}.` } : null])); }
  else out.push(line('what', [{ ...ASK, text: ask('lead', r.seed) }, { ...HIT, text: 'We\'re passing on this one!' }, { ...ANS, text: 'Nobody here with a winning record likes a side.' }]));
  if (a.f && h.f && a.f.rec && h.f.rec && k < 2) { const ta = k >= 1 ? '' : tagOf(a.f), th = k >= 1 ? '' : tagOf(h.f); out.push(line('tape', [{ ...ASK, text: ask('in', r.seed) }, { ...ANS, text: `The ${a.name} are ${recSay(a.f.rec)}${ta ? `, ${ta}` : ''}. The ${h.name} are ${recSay(h.f.rec)}${th ? `, ${th}` : ''}.` }])); }
  const outs = ['a', 'h'].map(sd => { const X = r.out[sd], t = sd === 'a' ? a : h, use = X.slice(0, 2); if (!use.length) return '';
    const nm = use.map((x, i) => x.n + (sp === 'nba' && x.v >= 15 && x.gp >= 8 ? `, ${Math.round(x.v)} a night` : '') + (/^(questionable|doubtful)/i.test(x.st) ? `, ${x.st.toLowerCase()}` : '')), more = X.length - use.length;
    const long = nm.some(x => /, /.test(x)); return `For the ${t.name}, ${more > 1 ? `${nm.join(', ')}, and ${CARD[more] || more} more` : nm.join(long ? ', and ' : ' and ')}`; }).filter(Boolean);
  if (outs.length) out.push(line('out', [{ ...ASK, text: ask('out', r.seed) }, ...outs.map(t => ({ ...ANS, text: sentence(t) }))])); else out.push(line('out', [{ ...ASK, text: ask('none', r.seed) }, { ...HIT, text: 'Nope. Both sides at full strength.' }]));
  const W = (r.whys || []).slice(0, k >= 3 ? 1 : 2), q = !L ? '' : L.m === 'total' ? `So why the ${L.sd}?` : `So why the ${(L.side === 'h' ? h : a).name}?`;
  if (L && (W.length || r.score)) out.push(line('why', [{ ...ASK, text: q }, ...W.map(w => ({ ...ANS, text: w.say })), r.score ? { ...ANS, text: r.score.say } : null], { j: 0 }));
  else if (!L && (r.swing || []).length) out.push(line('why', [{ ...ASK, text: ask('swing', r.seed) }, { ...ANS, text: r.swing[0].say }], { j: 0 }));
  out.push(line('follow', [{ ...HIT, text: FOLLOW.say[0] }, { ...ANS, speed: 1.06, text: FOLLOW.say[1] }]));
  return out; }

/* ── the day's plan: which games, and when each one posts ── */
/* the big games of day d still ahead, best first. boards: { sp: scoreboard json }, best3: Set of 'sp|A@H' the Best 3 already covers */
export function bigGames(boards, { d, now, best3 = new Set(), sports = PRO, max = 8, holiday = holidayOf(d), lead = 40 * 60e3, whole = false } = {}) { const G = [];
  for (const sp of sports) for (const e of ((boards[sp] || {}).events) || []) { const c = (e.competitions || [])[0] || {}, cs = c.competitors || [], A = cs.find(x => x.homeAway === 'away'), H = cs.find(x => x.homeAway === 'home'); if (!A || !H || !A.team || !H.team) continue;
    const t = Date.parse(e.date), st = ((c.status || e.status || {}).type || {}).state; if (!isFinite(t) || ctDay(t) !== d) continue; const game = `${String(A.team.abbreviation).toUpperCase()}@${String(H.team.abbreviation).toUpperCase()}`;
    const b = bigOf(e, sp, { holiday }); if (!b) continue; G.push({ sp, game, start: e.date, t, ev: { e, c, A, H }, ...b, best3: best3.has(`${sp}|${game}`), open: st === 'pre' && (now == null || t - now > lead) }); }
  G.sort((x, y) => y.score - x.score || x.t - y.t); const cap = holiday ? Math.max(max, 12) : max; if (whole) return G.filter(g => !g.best3).slice(0, cap);   /* the day's list, the same at 9 AM and 9 PM: a game that has started keeps its seat */
  return G.filter(g => !g.best3 && g.open).slice(0, cap).concat(G.filter(g => g.best3 || !g.open)); }
/* uneven post times through the day: each in its own stretch between `from` and its deadline (40 minutes before its start), never two
   within `gap`, and not in game order. A game can bring a deadline of its own (due). The same day and games always give the same times, so every run agrees. */
export function spread(games, { d, from, gap = 25 * 60e3, lead = 40 * 60e3 } = {}) { const G = games.map(g => ({ ...g, due: g.due ?? g.t - lead })).filter(g => g.due > from).sort((a, b) => a.due - b.due || (a.sp + a.game < b.sp + b.game ? -1 : 1)), n = G.length; if (!n) return [];
  const r = k => (hash(`${d}|${k}`) % 1000) / 1000, end = G[n - 1].due, S = [];
  for (let k = 0; k < n; k++) S.push(from + (end - from) * (k + 0.12 + 0.76 * r('slot' + k)) / n);
  for (let k = n - 1; k >= 0; k--) S[k] = Math.min(S[k], G[k].due, k < n - 1 ? S[k + 1] - gap : Infinity); for (let k = 0; k < n; k++) S[k] = Math.max(S[k], k ? S[k - 1] + gap : from);
  /* hand the slots out: any game may take a slot as long as every game left can still make its own deadline */
  const left = [...G], out = []; S.forEach((at, k) => { const ok = left.filter((g, i) => { if (g.due < at) return false; const rest = left.filter((_, j) => j !== i); return rest.every((x, j) => x.due >= S[k + 1 + j] || S[k + 1 + j] === undefined); }); const pool = ok.length ? ok : [left[0]], g = pool[hash(`${d}|who${k}`) % pool.length]; left.splice(left.indexOf(g), 1);
    out.push({ ...g, at: Math.round(Math.min(at, g.due) / 60e3) * 60e3 }); }); return out; }
export { ctDay };
/* the video around it: the opening call's three lines, by what makes the day or the game big */
export function specOf(r, day) { if (r.lead && r.lead.best) return { kicker: `Best 3 · pick ${r.n || 1}`, day, reads: [r], hook: ['BEST 3.', `PICK ${r.n || 1}.`, 'THE LEAD READ.'], sub: 'Who we like, who\'s out, and why. Straight from the mascot.' };
  const y = r.holiday, w = (r.big || []).join(' '), hook = y ? [...(/^(\S+(?:\s\S+)?)\s+(Day|Eve)$/i.test(y) ? [y.replace(/\s+(Day|Eve)$/i, ''), `${y.match(/(Day|Eve)$/i)[1]}.`] : [`${y}.`]), 'THE LEAD READ.'] : /playoff/i.test(w) ? ['PLAYOFF', 'GAME.', 'THE LEAD READ.'] : ['BIG', 'GAME.', 'THE LEAD READ.'];
  return { kicker: `${r.away.name} at ${r.home.name}`, day, reads: [r], hook: hook.map(x => x.toUpperCase()), sub: 'Who we like, who\'s out, and why. Straight from the mascot.' }; }
