/* ═══ THE LEAD READ · which call a game's video gives away, whose it is and why (Dec 25) ═══════════════════════════════════════
   Dec 25, 3:38 PM, Chris: "Going forward let the mascot give the lead read of the game… We ain't gonna gatekeep in the videos… We just
   want to let them know to follow our socials and subscribe to the app."
   The read is the desk's own, off the day's locked board (feed.board, the members' card), never made up here:
     · an OFFICIAL pick first, else the strongest LEAN, and the video says which of the two it is
     · it comes from a character with a winning book in that exact kind of bet (10+ graded, up units) or on that team in that market
       (5+ graded, 60%+). A character losing on its official picks isn't shown (Chris's rule); Covers, an outside source, backs a read
       but never gives it
     · with nobody like that on a side, the desk's own top pick goes out as a lean with no name on it, and says so; with no pick at
       all there's no read
   Calls lock with the morning card and don't change after, so what's said in public is what gets graded. leadIs() checks that again
   right before the video posts.
   shelfRead(r), gameWords(entry): the post that goes out with the video.
   leadOf(game, view, D) → { m, sd, side, pick, price, p, off, who, v, color, rec, also, n, sc } or null · leadIs(game, lead) → still so? */
const OUTSIDE = new Set(['Covers', 'Brain', 'Blend', 'Banker', 'Most common']), low = (w, l) => { const n = w + l, p = w / n; return p - 1.28 * Math.sqrt(p * (1 - p) / n); };
const need = price => { const n = +price; return !isFinite(n) || !n ? 0.524 : n < 0 ? -n / (100 - n) : 100 / (100 + n); };
/* a call's own words carry the character's book on each team in that market: "me with MIN ml 16-5", "me vs DEN ats 7-4", "me on OKC over 10-3" */
const teamBook = (q, m, sd, ab, opp) => { const mk = m === 'ml' ? 'ml' : m === 'spread' ? 'ats' : sd, out = []; for (const x of String(q || '').matchAll(/\bme (with|vs|on) ([A-Z0-9&.]{2,6}) (ml|ats|over|under) (\d+)-(\d+)/g)) { const w = +x[4], l = +x[5]; if (x[3] !== mk || w + l < 5 || w / (w + l) < 0.6) continue;
    if (x[1] === 'with' && x[2] !== ab) continue; if (x[1] === 'vs' && x[2] !== opp) continue; out.push({ kind: 'team', how: x[1], team: x[2], w, l, low: low(w, l) }); } return out.sort((a, b) => b.low - a.low)[0] || null; };
export function leadOf(g, view, opt = {}) { if (!g || !(g.calls || g.picks)) return null; const [ga, gh] = String(g.game).toUpperCase().split('@'), cast = opt.cast || {}, chars = Object.fromEntries((((view || {}).characters) || []).map(c => [c.v, c]));
  const losing = v => { const r = (chars[v] || {}).form || (chars[v] || {}).record || {}; return (r.w || 0) + (r.l || 0) >= 5 && (+r.u || 0) < 0; }, nm = v => (chars[v] || {}).name || (cast[v] || {}).name || null, groups = new Map();
  for (const m of ['ml', 'spread', 'total']) for (const c of (g.calls || {})[m] || []) { if (!c || !c.pick || c.hit != null || !nm(c.v)) continue; const side = m === 'total' ? null : (c.s === 'home' ? 'h' : 'a'), ab = side === 'h' ? gh : ga, opp = side === 'h' ? ga : gh, k = m + '|' + c.s;
    const r = c.r || {}, lane = r.w + r.l >= 10 && r.w > r.l && r.u > 0 ? { kind: 'lane', k: r.k, lab: r.lab, w: r.w, l: r.l, u: r.u, low: low(r.w, r.l) } : null, team = teamBook(c.q, m, c.s, ab, opp), G = groups.get(k) || { m, sd: c.s, side, L: [], all: [] }; groups.set(k, G); G.all.push(c);
    if (losing(c.v) || !(lane || team)) continue; const at = need(c.price), rec = [team && { ...team, s: team.low - at }, lane && { ...lane, s: lane.low - (m === 'ml' ? at : 0.524) }].filter(Boolean).sort((a, b) => b.s - a.s)[0];
    G.L.push({ c, v: c.v, name: nm(c.v), color: (chars[c.v] || {}).color || (cast[c.v] || {}).color || '#F2C94C', off: !!c.o, rec, lane, s: rec.s, lead: !OUTSIDE.has(c.v) }); }
  /* a Best 3 pick is already chosen (opt.only: { m, sd, pick, price }): the read is that pick, from whoever on its side has the best book on it */
  if (opt.only) { const o = opt.only, G = groups.get(o.m + '|' + o.sd), S = G ? G.L.filter(x => x.lead).sort((a, b) => b.s - a.s || (a.v < b.v ? -1 : 1)) : [], x = S[0] || null, y = x ? S.find(z => z.v !== x.v && z.rec.kind === x.rec.kind) || S[1] || null : null;
    return { m: o.m, sd: o.sd, side: o.m === 'total' ? null : o.sd === 'home' ? 'h' : 'a', pick: o.pick, price: o.price, p: o.p ?? null, off: true, best: true, who: x && x.name, v: x && x.v, color: x ? x.color : '#F2C94C', rec: x && x.rec, also: y ? { who: y.name, v: y.v, color: y.color, rec: y.rec } : null, n: G ? G.L.length : 0, sc: x ? (g.sc || {})[x.v] || null : null, q: x ? x.c.q || '' : '' }; }
  const R = []; for (const G of groups.values()) for (const off of [true, false]) { const L = G.L.filter(x => x.off === off || (off && x.off)), S = L.filter(x => x.lead && (!off || x.off)).sort((a, b) => b.s - a.s || (a.v < b.v ? -1 : 1)); if (!S.length) continue; R.push({ G, off, S, n: G.L.length, score: (off ? 10 : 0) + 0.05 * (off ? S.length : G.L.length) + S[0].s }); break; }
  R.sort((a, b) => b.score - a.score); const b = R[0];
  if (b) { const x = b.S[0], y = b.S.find(z => z.v !== x.v && z.rec.kind === x.rec.kind) || b.S[1] || null; return { m: b.G.m, sd: b.G.sd, side: b.G.side, pick: x.c.pick, price: x.c.price, p: x.c.p, off: b.off, who: x.name, v: x.v, color: x.color, rec: x.rec, also: y ? { who: y.name, v: y.v, color: y.color, rec: y.rec } : null, n: b.n, sc: (g.sc || {})[x.v] || null, q: x.c.q || '' }; }
  const p = (g.picks || []).find(x => x && x.pick && x.m); if (!p) return null;
  return { m: p.m, sd: p.sd, side: p.m === 'total' ? null : p.sd === 'home' ? 'h' : 'a', pick: p.pick, price: p.price, p: p.p, off: false, who: null, v: null, color: '#F2C94C', rec: null, also: null, n: 0, sc: null, q: '' }; }
/* is the read still the desk's? the same character on the same side at the same number (or, unnamed, the pick still on the board) */
/* which market and side a pick's own words mean: { m, sd } or null */
export function sideOf(game, pick) { const p = String(pick || '').trim(), [a, h] = String(game).toUpperCase().split('@'); let m; if ((m = p.match(/^(over|under)\s+\d/i))) return { m: 'total', sd: m[1].toLowerCase() }; if ((m = p.match(/^([A-Z0-9&.]{2,6})\s+(ML\b|[+-]\d)/i))) { const t = m[1].toUpperCase(); return t === a || t === h ? { m: /ml/i.test(m[2]) ? 'ml' : 'spread', sd: t === h ? 'home' : 'away' } : null; } return null; }
export function leadIs(g, lead) { if (!g || !lead) return false; if (!lead.v) return (g.picks || []).some(p => p && p.pick === lead.pick); const c = ((g.calls || {})[lead.m] || []).find(x => x && x.v === lead.v && x.s === lead.sd); return !!c && c.pick === lead.pick; }

/* ── the words ── */
const CARD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = n => CARD[n] || String(n), LG = { nfl: 'NFL', nba: 'NBA', nhl: 'NHL', ncaaf: 'college football', ncaab: 'college hoops', mlb: 'baseball' };
const laneWords = k => { const [sp, m, t] = String(k || '').split('|'), L = LG[sp] || ''; return m === 'total' ? `${L} ${t}s` : m === 'ml' ? (t === 'dog' ? `${L} underdogs to win` : `${L} favorites to win`) : (t === 'dog' ? `${L} underdogs with the points` : `${L} favorites laying points`); };
/* a book, spoken after a name: "16 and 5 taking the Timberwolves to win" · "62 and 47 on NBA underdogs with the points" */
export function recWords(rec, lead, T) { if (!rec) return null; const wl = `${rec.w} and ${rec.l}`; if (rec.kind === 'lane') return { say: `${wl} on ${laneWords(rec.k)}`, show: `${rec.w}-${rec.l}`, on: laneWords(rec.k) };
  const t = T[rec.team] || { name: rec.team }, on = lead.m === 'total' ? `${t.name} ${lead.sd}s` : rec.how === 'vs' ? `against the ${t.name}${lead.m === 'spread' ? ' with the points' : ''}` : lead.m === 'ml' ? `taking the ${t.name} to win` : `taking the ${t.name} with the points`; return { say: `${wl} ${lead.m === 'total' ? 'on ' : ''}${on}`, show: `${rec.w}-${rec.l}`, on: (lead.m === 'total' ? '' : '') + on }; }
/* two true reasons that point the read's way, strongest first: [{ say, show }]. D: { a, h (teams, with .f facts), out, swing, fx, line } */
export function whysOf(lead, D) { if (!lead) return []; const X = lead.side === 'h' ? D.h : D.a, Y = lead.side === 'h' ? D.a : D.h, sx = lead.side, sy = sx === 'h' ? 'a' : 'h', C = [], fx = String(D.fx || ''), hurt = sd => (D.out[sd] || []).filter(x => /^(out|ir|doubtful)/i.test(x.st) && x.gp >= 8), sum = L => L.reduce((s, x) => s + (x.v || 0), 0);
  const last5 = Object.fromEntries([...((fx.match(/last5 ([^·]+)/) || [])[1] || '').matchAll(/([A-Z0-9&.]{2,6}) (\d)-(\d)/g)].map(m => [m[1], +m[2]])), up = s => String(s).toUpperCase();
  /* a star of its own who may not play makes the count of who's missing a half-truth: leave it out */
  const doubt = sx && (D.out[sx] || []).some(x => /questionable/i.test(x.st) && x.v >= 15), mineGone = sx ? Math.max(0, ...hurt(sx).map(x => x.v || 0)) : 0;
  if (sx) { if (D.sp === 'nba') { const a = sum(hurt(sy)), b = sum(hurt(sx)); if (a - b >= 8 && !doubt) C.push({ s: 9 + (a - b) / 10, say: `The ${Y.name} are missing ${Math.round(a)} points a night${b >= 5 ? `. The ${X.name}, ${Math.round(b)}` : ''}.`, show: `${Y.ab} MISSING ${Math.round(a)} PPG${b >= 5 ? ` · ${X.ab} ${Math.round(b)}` : ''}` }); }
    for (const w of D.swing || []) if (w.f === sx && !(w.gone && (doubt || mineGone >= w.gone * 0.6))) C.push({ s: 8 + Math.min(4, w.s / 12), say: w.why || w.say, show: w.show });
    const spot = lead.q.match(/opponent (?:on (?:its|a) )?(3rd game in 4 nights|short week|back-to-back|second (?:night|game) of a back-to-back)/i); if (spot) { const b = /3rd/.test(spot[1]) ? ['on their third game in four nights', '3RD GAME IN 4 NIGHTS'] : /short/.test(spot[1]) ? ['on a short week', 'ON A SHORT WEEK'] : ['playing a second night in a row', 'BACK TO BACK']; C.push({ s: 8.5, say: `The ${Y.name} are ${b[0]}.`, show: `${Y.ab} ${b[1]}` }); }
    if (last5[X.ab] >= 4 && last5[X.ab] > (last5[Y.ab] || 0)) C.push({ s: 7.5, say: `The ${X.name} have won ${last5[X.ab] === 5 ? 'five straight' : 'four of their last five'}.`, show: `${X.ab} ${last5[X.ab]}-${5 - last5[X.ab]} LAST 5` }); else if (last5[Y.ab] != null && last5[Y.ab] <= 1 && last5[X.ab] > last5[Y.ab]) C.push({ s: 8.2, say: `The ${Y.name} have lost ${last5[Y.ab] === 0 ? 'five straight' : 'four of their last five'}.`, show: `${Y.ab} ${last5[Y.ab]}-${5 - last5[Y.ab]} LAST 5` });
    if (/home underdog/i.test(lead.q)) C.push({ s: 5, say: `The ${X.name} get the points in their own building.`, show: `${X.ab} HOME UNDERDOG` }); }
  else { const over = lead.sd === 'over', L = +(String(lead.pick).match(/[\d.]+/) || [])[0], A = D.a.f || {}, H = D.h.f || {}, unit = D.sp === 'nhl' ? 'goals' : 'points';
    if (L && A.pf != null && H.pf != null && A.pa != null && H.pa != null) { const e = (A.pf + H.pa) / 2 + (H.pf + A.pa) / 2, gap = over ? e - L : L - e, min = D.sp === 'nhl' ? 0.3 : D.sp === 'nba' || D.sp === 'ncaab' ? 3 : 1.5, f = x => D.sp === 'nhl' ? x.toFixed(1) : String(Math.round(x)); if (gap >= min) C.push({ s: 9, say: `Put their season averages together and you get ${f(e)}. The number's ${L % 1 ? `${Math.floor(L)} and a half` : L}.`, show: `SEASON AVERAGES SAY ${f(e)} · THE NUMBER'S ${L}` }); }
    const past = fx.match(/past [\d.]+: ([A-Z0-9&.]{2,6}) (\d)\/(\d) ([A-Z0-9&.]{2,6}) (\d)\/(\d)/); if (past) { const T = { [D.a.ab]: D.a, [D.h.ab]: D.h }, z = [[past[1], +past[2], +past[3]], [past[4], +past[5], +past[6]]].map(([ab, k, n]) => [T[ab], over ? k : n - k, n]).filter(q => q[0] && q[2] >= 6); if (z.length === 2 && z[0][1] + z[1][1] >= 0.6 * (z[0][2] + z[1][2])) { z.sort((p, q) => q[1] - p[1]); C.push({ s: 8, say: `${z[0][0].name} games have gone ${lead.sd} it in ${num(z[0][1])} of the last ${num(z[0][2])}, ${z[1][0].name} games in ${num(z[1][1])}.`, show: `${lead.sd.toUpperCase()} ${L}: ${z[0][0].ab} ${z[0][1]} OF ${z[0][2]} · ${z[1][0].ab} ${z[1][1]} OF ${z[1][2]}` }); } } }
  return C.sort((a, b) => b.s - a.s).slice(0, 2); }
/* the speaker's own predicted final, only when it agrees with its pick */
export function scoreWords(lead, D) { const sc = lead && lead.sc; if (!sc || !lead.who || !isFinite(+sc[0]) || !isFinite(+sc[1])) return null; const a = +sc[0], h = +sc[1], hi = Math.max(a, h), lo = Math.min(a, h), W = a > h ? D.a : D.h, ln = +(String(lead.pick).match(/[+-]?\d+(\.\d+)?$/) || [])[0];
  if (lead.m === 'total') { const L = +(String(lead.pick).match(/[\d.]+/) || [])[0]; return (lead.sd === 'over' ? a + h > L : a + h < L) ? { say: `${lead.who} has it ${hi} to ${lo}, ${W.name}.`, show: `${hi}-${lo} ${W.ab}` } : null; }
  const mine = lead.side === 'h' ? h - a : a - h, ok = lead.m === 'ml' ? mine > 0 : mine + ln > 0; return ok && a !== h ? { say: `${lead.who} has it ${hi} to ${lo}, ${W.name}.${mine < 0 ? ' That\'s inside the number.' : ''}`, show: `${hi}-${lo} ${W.ab}` } : null; }
/* the one ask every video ends on */
export const FOLLOW = { say: ['Follow us on Facebook, Instagram and Telegram!', 'And subscribe to The Desk app, at iron silk weekly.com slash desk.'], hook: ['FOLLOW US.', 'SUBSCRIBE.'], where: 'Facebook · Instagram · Telegram' };

/* ── the post under the video ── */
const E0 = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), SP = { nfl: '🏈', ncaaf: '🏟', nhl: '🏒', mlb: '⚾', nba: '🏀', ncaab: '🏀' };
const odds = p => { const n = +p; return !isFinite(n) || !n ? '' : ` (${n < 0 ? '−' : '+'}${Math.abs(n)})`; }, clock = iso => { const t = Date.parse(iso || ''); return isFinite(t) ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }).replace(':00', '') + ' CT' : ''; };
export const FOLLOW_LINE = '👉 Follow us on Facebook, Instagram and Telegram, and subscribe to TheDesk app: ironsilkweekly.com/desk';
/* what the shelf keeps of a read, so the post can be written (and checked) from it: r is gameOf's */
export function shelfRead(r) { const L = r && r.lead; if (!L) return null; const X = L.side === 'h' ? r.home : r.away, n = (String(L.pick).match(/[+-]?\d+(?:\.\d+)?$/) || [''])[0].replace('-', '−');
  return { m: L.m, sd: L.sd, v: L.v || null, pick: L.pick, price: L.price ?? null, off: !!L.off, ...(L.best ? { best: true } : {}), say: L.m === 'total' ? L.pick : L.m === 'ml' ? `${X.name} to win` : `${X.name} ${n}`, who: L.who || null, rec: r.rec ? { show: r.rec.show, on: r.rec.on } : null, also: L.also && r.rec2 ? { who: L.also.who, show: r.rec2.show } : null, whys: (r.whys || []).map(w => w.say) }; }
/* whose book is behind it: "The Commissioner is 16-5 taking the Timberwolves to win. The Scout is on it too, 12-4." */
export const bookWords = R => [R && R.who && R.rec ? `${E0(R.who)} is ${R.rec.show} ${/^(taking|against|on )/.test(R.rec.on) ? '' : 'on '}${E0(R.rec.on)}.` : '', R && R.also ? `${E0(R.also.who)} is on it too, ${R.also.show}.` : ''].filter(Boolean).join(' ');
/* the words that go out with a breakdown, Telegram's HTML. it: the shelf's entry */
export function gameWords(it) { const R = it.read, tv = (it.tv || []).slice(0, 2).join(', ');
  return [`🎙 <b>THE LEAD READ: ${E0(R.say)}${odds(R.price)}</b>`, `${SP[it.sp] || ''} ${[it.pick, it.holiday, clock(it.start), tv].filter(Boolean).map(E0).join(' · ')}`, '',
    `${R.off ? 'An official pick.' : 'A lean, not an official pick.'} ${bookWords(R)}`.trim(), R.whys.length ? E0(R.whys.join(' ')) : '', '', '<i>Locked before the game. Graded at the final, win or lose.</i>', FOLLOW_LINE].filter((x, i, a) => x !== '' || (i && a[i - 1] !== '')).join('\n'); }
