/* ═══ THE REEL DESK (Dec 7) ═════════════════════════════════════════════════════════════════════════════════════════
   Dec 6, 10:48 PM, Chris: "they need to make about 20-30 videos a day even some overnight…. Content content content!!"
   10:50 PM: "Recaps, duels, picks, long shots, top player props etc etc even if they come minutes before or after a game has started"
   10:58 PM: "Yes" — paid picks show in public only once they're graded (after the final).
   10:59 PM: "Can I get a today recap before the 10 am I want some overnight with quiet hours from 2am-6am"

   The Megaphone already posts every 30 minutes from 9 AM to 11 PM. The Reel Desk fills the rest of the clock, every post a
   video (clip.mjs) like everything else:
     ☀️ Today          once, 7:30–10 AM: yesterday's results and today's slate, before the 10:40 daily video
     📅 Slate          one sport at a time: tonight after 11 PM it's tomorrow's games, in the morning today's; TheDesk Power
                       Rank beside each team, the line, the start time
     🏆 Power ranks    one league a day (the busiest next), TheDesk Power Rankings' top 6
     🔥 Hot hands      the cast's best runs over the days the worker holds (graded parlays only)
     🌙 Nightcap       the whole members' card, graded, once its day is done (or from 11 PM with most of it graded)
     📣 Members' results  paid picks (Top 10, the Banker, every character's ticket and props) once each is graded
     🔒 Locked         when a members' pick's game starts: how many just locked and in which sports — never the pick,
                       never the game
   Quiet hours: nothing from 2 AM to 6 AM Central (REELS_QUIET, "2-6"). Overnight and early-morning posts come every 40
   minutes (REELS_EVERY); game-time posts need 15 minutes since the last post. At most REELS_MAX (16) Reel Desk posts a day.
   REELS=off stops all of it.

   The paid line: a members' pick shows here only after it's graded. Before that, the most a post says is that N members'
   picks just locked in a sport. The free card keeps its own rule (each pick 30 minutes before its game, posted elsewhere).
   Pure functions here; the worker sends. */
import { SP_EM, SP_LAB, ctParts, tCT, slateOf } from './megaphone.mjs';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fin = x => typeof x === 'number' && Number.isFinite(x);
const MARK = { W: '✅ ', L: '❌ ', P: '➖ ' };
export const dayLab = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
export const shift = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const units = (price, s) => s === 'P' ? 0 : s === 'L' ? -1 : (price == null ? 100 / 110 : price > 0 ? price / 100 : 100 / Math.abs(price));
const uTxt = u => (u >= 0 ? '+' : '−') + Math.abs(u).toFixed(1) + 'u';
const recOf = (legs, st) => { const w = legs.filter(l => st[l.k] === 'W').length, L = legs.filter(l => st[l.k] === 'L').length, p = legs.filter(l => st[l.k] === 'P').length; return `${w}-${L}${p ? '-' + p : ''}`; };
const lineOf = g => { const L = g.ln; if (!L) return ''; return [L.fav && L.line != null ? `${L.fav} -${L.line}` : L.line === 0 ? 'Pick\'em' : '', L.tot != null ? `O/U ${L.tot}` : ''].filter(Boolean).join(' · '); };
const teamOf = x => `${x.rk ? '#' + x.rk + ' ' : ''}${x.nick || x.ab}`;
const ORDER = ['nfl', 'nba', 'ncaaf', 'nhl', 'ncaab', 'mlb'];
const FOOT = 'ironsilkweekly.com/desk';

/* ── the clock ── */
export function quiet(spec) { const m = String(spec || '').match(/^(\d{1,2})\s*-\s*(\d{1,2})$/); return m ? [+m[1], +m[2]] : [2, 6]; }
const inQuiet = (h, q) => q[0] <= q[1] ? h >= q[0] && h < q[1] : h >= q[0] || h < q[1];
/* 'quiet' (no posts) · 'night' (11 PM until quiet hours) · 'morning' (after quiet hours until 9 AM) · 'day' (the Megaphone's hours) */
export function slot(now, opt = {}) { const { h } = ctParts(now); const q = quiet(opt.quiet); if (inQuiet(h, q)) return 'quiet'; if (h >= 23 || (q[0] <= q[1] && h < q[0])) return 'night'; if (h < 9) return 'morning'; return 'day'; }
/* the relay stays up for the overnight and early-morning posts (the lounge's own hours cover the day) */
export const awake = (now, opt = {}) => ['night', 'morning'].includes(slot(now, opt));

/* ── the members' card: what's paid (not on the free card) ── */
export const paidLegs = p => { const pub = new Set(((p && p.pub && p.pub.legs) || []).map(l => l.k)); return ((p && p.legs) || []).filter(l => !pub.has(l.k)); };
const kindOf = l => l.kind === 'Banker' ? "The Banker's parlay" : l.kind;

/* ☀️ Today: yesterday's results, then today's slate */
export function todayPost(yp, S, today) { const st = (yp && yp.st) || {}; const free = ((yp && yp.pub && yp.pub.legs) || []).filter(l => st[l.k]); const all = ((yp && yp.legs) || []).filter(l => st[l.k]);
  const D = S && S.days && S.days.find(x => x.d === today); const games = (D && D.games) || []; if (!games.length && all.length < 2) return null;
  const by = {}; for (const g of games) (by[g.sp] = by[g.sp] || []).push(g);
  const sports = ORDER.filter(sp => by[sp]).map(sp => ({ sp, n: by[sp].length, first: Math.min(...by[sp].map(g => g.t)) }));
  const hot = games.filter(g => !g.lite).sort((a, b) => (b.hot || 0) - (a.hot || 0)).slice(0, 2);
  const fu = free.filter(l => l.kind === 'Best 3').reduce((a, l) => a + units(l.price, st[l.k]), 0);
  const text = [`☀️ <b>TODAY AT THEDESK — ${esc(dayLab(today))}</b>`,
    free.length ? `Yesterday's free card: <b>${recOf(free, st)}</b>${free.some(l => l.kind === 'Best 3') ? ` (Best 3 ${uTxt(fu)})` : ''}` : '',
    all.length > free.length ? `The full members' card: <b>${recOf(all, st)}</b>` : '', '',
    sports.length ? '<b>On the slate</b>' : '', ...sports.map(s => `${SP_EM[s.sp] || ''} ${SP_LAB[s.sp] || s.sp} · ${s.n} game${s.n > 1 ? 's' : ''} · first at ${tCT(s.first)}`),
    hot.length ? '' : null, ...hot.map(g => `👀 ${esc(teamOf(g.a))} @ ${esc(teamOf(g.h))} · ${tCT(g.t)}${lineOf(g) ? ' · ' + esc(lineOf(g)) : ''}`), '',
    'Free picks unlock at least 30 minutes before each game. Every result posted, win or lose.'].filter(x => x !== null && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const rows = [...sports.slice(0, 4).map(s => ({ label: `${SP_LAB[s.sp] || s.sp}`, meta: `${s.n} game${s.n > 1 ? 's' : ''} · first ${tCT(s.first)}` })), ...hot.map(g => ({ label: `${teamOf(g.a)} @ ${teamOf(g.h)}`, meta: [tCT(g.t), lineOf(g)].filter(Boolean).join(' · ') }))].slice(0, 6);
  const card = { kicker: 'Today · ' + dayLab(today), title: 'Today at TheDesk', big: free.length ? { value: recOf(free, st), label: "yesterday's free card" } : all.length ? { value: recOf(all, st), label: "yesterday's members' card" } : null, rows, foot: FOOT };
  return { kind: 'today', key: 'td|' + today, text, card }; }

/* 📅 one sport's slate (today's or tomorrow's) */
export function slatePost(D, sp, word) { const games = (D.games || []).filter(g => g.sp === sp && !g.lite).sort((a, b) => (b.hot || 0) - (a.hot || 0)); if (games.length < 2) return null;
  const top = games.slice(0, 6).sort((a, b) => a.t - b.t); const lab = SP_LAB[sp] || sp.toUpperCase();
  const text = [`📅 <b>${esc(word.toUpperCase())}'S ${esc(lab.toUpperCase())} SLATE — ${esc(dayLab(D.d))}</b>`, `${games.length} games. The ones worth a look:`,
    ...top.map(g => `${SP_EM[sp] || ''} ${esc(teamOf(g.a))} @ ${esc(teamOf(g.h))} · ${tCT(g.t)}${lineOf(g) ? ' · ' + esc(lineOf(g)) : ''}`), '',
    `<i># = TheDesk Power Rank. Free picks unlock at least 30 minutes before each game.</i>`].join('\n');
  const card = { kicker: `${lab} · ${word} · ${dayLab(D.d)}`, title: `${word}'s ${lab} slate`, sub: `${games.length} games`, rows: top.map(g => ({ label: `${teamOf(g.a)} @ ${teamOf(g.h)}`, meta: [tCT(g.t), lineOf(g)].filter(Boolean).join(' · ') })), foot: FOOT };
  return { kind: 'slate', key: `sl|${sp}|${D.d}`, text, card }; }

/* 🏆 TheDesk Power Rankings, one league */
export function powerPost(S, sp, today) { const R = (S.ranks && S.ranks[sp]) || []; if (R.length < 6) return null; const top = R.slice(0, 6); const lab = SP_LAB[sp] || sp.toUpperCase();
  const meta = x => [`${x.w}-${x.l}`, x.l5 ? 'last 5 ' + x.l5.split('').join(' ') : '', x.st ? (x.st[0] === 'W' ? 'won ' : 'lost ') + x.st.slice(1) + ' straight' : ''].filter(Boolean).join(' · ');
  const text = [`🏆 <b>THEDESK POWER RANKINGS — ${esc(lab)}</b>`, ...top.map(x => `${x.rk}. <b>${esc(x.name)}</b> · ${esc(meta(x))}`), '', '<i>Margins, adjusted for who they played. Not the standings: who\'s actually good.</i>'].join('\n');
  const card = { kicker: `${lab} · ${dayLab(today)}`, title: `${lab} Power Rankings`, sub: 'TheDesk\'s own, from every margin', rows: top.map(x => ({ label: `${x.rk}. ${x.name}`, meta: meta(x) })), foot: FOOT };
  return { kind: 'power', key: `pw|${sp}|${today}`, text, card }; }

/* 🔥 the cast's hot hands: [{ name, u, n, w, days }] graded only */
export function leadersPost(table, today) { const top = (table || []).filter(x => x.n >= 2).sort((a, b) => b.u - a.u || b.w - a.w).slice(0, 5); if (top.length < 3) return null;
  const text = [`🔥 <b>HOT HANDS ON THEDESK</b>`, 'Every character\'s parlays, graded at the final:', ...top.map((x, i) => `${i + 1}. <b>${esc(x.name)}</b> · ${uTxt(x.u)} · ${x.w} of ${x.n} cashed`), '', '<i>Over the last ' + Math.max(...top.map(x => x.days || 1)) + ' card days. Tomorrow\'s tickets: members first.</i>'].join('\n');
  const card = { kicker: 'The cast · ' + dayLab(today), title: 'Hot hands', rows: top.map((x, i) => ({ label: `${i + 1}. ${x.name}`, meta: `${uTxt(x.u)} · ${x.w} of ${x.n} cashed`, res: x.u > 0 ? 'W' : x.u < 0 ? 'L' : 'P' })), foot: FOOT };
  return { kind: 'leaders', key: 'ld|' + today, text, card }; }

/* 🌙 the whole members' card, graded */
export function nightcapPost(p, opt = {}) { const st = (p && p.st) || {}; const legs = ((p && p.legs) || []).filter(l => st[l.k]); const all = (p && p.legs) || [];
  if (legs.length < 3) return null; if (!opt.late && legs.length < all.length) return null; if (legs.length < Math.ceil(all.length * 0.6)) return null;
  const u = legs.reduce((a, l) => a + units(l.price, st[l.k]), 0); const day = (p.recapPlan && p.recapPlan.day) || dayLab(p.d);
  const order = { W: 0, P: 1, L: 2 }; const rows = [...legs].sort((a, b) => order[st[a.k]] - order[st[b.k]] || (b.price || 0) - (a.price || 0)).slice(0, 6);
  const text = [`🌙 <b>NIGHTCAP — the full members' card, graded · ${esc(day)}</b>`, `<b>${recOf(legs, st)}</b> · ${uTxt(u)} at 1 unit a pick${legs.length < all.length ? ` · ${all.length - legs.length} still to grade` : ''}`, '',
    ...rows.map(l => `${MARK[st[l.k]] || ''}<b>${esc(l.label)}</b> · ${esc(kindOf(l))}`), legs.length > rows.length ? `…and ${legs.length - rows.length} more` : '', '',
    '<i>Members had every one of these before the games. Graded at the final, posted win or lose.</i>'].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
  const card = { kicker: 'Nightcap · ' + day, title: "The members' card, graded", big: { value: recOf(legs, st), label: uTxt(u) + ' at 1u a pick' }, rows: rows.map(l => ({ label: l.label, meta: kindOf(l), res: st[l.k] })), foot: FOOT };
  return { kind: 'nightcap', key: 'nc|' + p.d, text, card }; }

/* 📣 members' picks, once graded (never before) */
export function mresultPost(p, keys) { const st = (p && p.st) || {}; const legs = paidLegs(p).filter(l => keys.includes(l.k) && st[l.k]); if (!legs.length) return null; const day = (p.recapPlan && p.recapPlan.day) || dayLab(p.d);
  const n = s => legs.filter(l => st[l.k] === s).length;
  const text = [`📣 <b>MEMBERS' RESULTS — ${esc(day)}</b>`, ...legs.map(l => `${MARK[st[l.k]] || ''}<b>${esc(l.label)}</b> · ${esc(kindOf(l))}`), '', '<i>Members had these before the games. Graded at the final, posted here win or lose.</i>'].join('\n');
  const card = { kicker: "Members' results · " + day, title: legs.length === 1 ? ({ W: 'Winner', L: 'Loss', P: 'Push' })[st[legs[0].k]] : `${n('W')}-${n('L')}${n('P') ? '-' + n('P') : ''}`, rows: legs.map(l => ({ label: l.label, meta: kindOf(l), res: st[l.k] })), foot: FOOT };
  return { kind: 'mresult', key: 'mr|' + p.d + '|' + legs.map(l => l.k).join(','), text, card, keys: legs.map(l => l.k) }; }

/* 🔒 members' picks whose games just started: a count and the sports, nothing else */
export function lockedPost(group, day) { const sps = [...new Set(group.map(x => x.sp))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)); const n = group.length; if (!n) return null;
  const spTxt = sps.map(sp => `${SP_EM[sp] || ''} ${SP_LAB[sp] || sp}`).join(', ');
  const text = [`🔒 <b>${n} MEMBERS' PICK${n > 1 ? 'S' : ''} JUST LOCKED</b>`, `${spTxt} · games underway`, '', 'Members had them at the lock. They post here the moment they\'re graded, win or lose.', '<i>The free picks still unlock at least 30 minutes before each game.</i>'].join('\n');
  const card = { kicker: 'Locked · ' + dayLab(day), title: `${n} pick${n > 1 ? 's' : ''} just locked`, wrap: true, big: { value: String(n), label: 'members\' picks, now underway' }, rows: sps.map(sp => ({ label: SP_LAB[sp] || sp, meta: `${group.filter(x => x.sp === sp).length} locked · posted here once graded`, lock: true })), foot: FOOT };
  return { kind: 'locked', key: 'lk|' + day + '|' + group.map(x => x.k).sort().join(','), text, card, keys: group.map(x => x.k) }; }

/* a members' pick's start, from the Oracle's schedule (the feeds branch): its game, or its team's game that day */
export function startOf(l, d, oracle) { const G = (oracle && oracle.g) || {}; if (l.game) { const g = G[`${l.sp}|${l.game}|${d}`]; const t = g && Date.parse(g.st); if (fin(t)) return t; }
  if (l.team) for (const [k, g] of Object.entries(G)) { if (!k.startsWith(l.sp + '|') || !k.endsWith('|' + d)) continue; if (g.a === l.team || g.h === l.team) { const t = Date.parse(g.st); if (fin(t)) return t; } }
  return NaN; }

/* ── the order of play ── */
export function due(R, M, now, opt = {}) { const s = slot(now, opt); if (s === 'quiet') return null; const last = Math.max(R.last || 0, (M && M.last) || 0);
  const max = +opt.max > 0 ? +opt.max : 16; if ((R.n || 0) >= max) return null;
  const every = (+opt.every > 0 ? +opt.every : 40) * 60e3;
  return { slot: s, paced: !last || now - last >= every - 4 * 60e3, game: !last || now - last >= 15 * 60e3 }; }

/* the candidates for this run, in the order they're wanted; the worker sends the first */
export function candidates(ctx) { const { state, R, now, today, F, table } = ctx; const opt = ctx.opt || {}; const D = due(R, ctx.M, now, opt); if (!D) return [];
  const { h, m } = ctParts(now); const hh = h + m / 60; const posts = state.posts || {}; const out = []; const done = k => !!(R.k && R.k[k]);
  const S = F && F.oracle ? slateOf(F, now, 2) : null;
  /* game time (any slot but quiet): what just locked, members' results */
  if (D.game) {
    for (const d of [today, shift(today, -1)]) { const p = posts[d]; if (!p || !p.legs) continue;
      /* yesterday's card overnight or in the morning keeps the 40-minute pace (it isn't news by the minute any more) */
      if (d < today && D.slot !== 'day' && !D.paced && h >= 2 && h < 23) continue;
      const lk = (R.lk && R.lk[d]) || []; const fresh = paidLegs(p).filter(l => !(p.st || {})[l.k] && !lk.includes(l.k)).map(l => ({ ...l, t: startOf(l, d, F && F.oracle) })).filter(l => fin(l.t) && now >= l.t && now <= l.t + 20 * 60e3);
      if (fresh.length) { const c = lockedPost(fresh, d); if (c) out.push(c); }
      const mr = (R.mr && R.mr[d]) || []; const graded = paidLegs(p).filter(l => (p.st || {})[l.k] && !mr.includes(l.k)).map(l => l.k).slice(0, 6);
      if (graded.length && (!R.mrAt || now - R.mrAt >= 30 * 60e3 || graded.length >= 4)) { const c = mresultPost(p, graded); if (c) out.push(c); }
      if (!done('nc|' + d)) { const c = nightcapPost(p, { late: d < today || h >= 23 || h < 6 }); if (c) out.push(c); } } }
  /* the morning "Today" (7:30–10 AM, once) */
  if (hh >= 7.5 && hh < 10 && !done('td|' + today) && (D.slot === 'day' ? D.game : D.paced)) { const c = todayPost(posts[shift(today, -1)], S, today); if (c) out.unshift(c); }
  if (!D.paced || D.slot === 'day') return out;
  /* overnight and early morning: the slates, a league's rankings, the hot hands */
  if (S) { const D1 = D.slot === 'night' && h >= 23 ? S.days[1] : S.days[0]; const word = D.slot === 'night' && h >= 23 ? 'Tomorrow' : 'Today';
    if (D1) { const sps = ORDER.filter(sp => (D1.games || []).filter(g => g.sp === sp && !g.lite).length >= 2 && !done(`sl|${sp}|${D1.d}`));
      for (const sp of sps.slice(0, 1)) { const c = slatePost(D1, sp, word); if (c) out.push(c); } }
    if (!R.pwd || R.pwd !== today) { const pw = R.pw || {}; const busy = D1 ? ORDER.map(sp => [sp, (D1.games || []).filter(g => g.sp === sp).length]) : [];
      const sp = busy.filter(([sp, n]) => n >= 2 && (S.ranks[sp] || []).length >= 6).sort((a, b) => (pw[a[0]] || '').localeCompare(pw[b[0]] || '') || b[1] - a[1]).map(x => x[0])[0];
      if (sp) { const c = powerPost(S, sp, today); if (c) out.push(c); } } }
  if (D.slot === 'night' && !done('ld|' + today)) { const c = leadersPost(table, today); if (c) out.push(c); }
  return out; }

/* after a post goes out: remember it */
export function mark(R, post, now, today) { R.last = now; R.n = (R.n || 0) + 1; R.k = R.k || {}; R.k[post.key] = today;
  const d = post.key.split('|')[1];
  if (post.kind === 'locked') { R.lk = R.lk || {}; R.lk[d] = [...new Set([...(R.lk[d] || []), ...post.keys])]; }
  if (post.kind === 'mresult') { R.mr = R.mr || {}; R.mr[d] = [...new Set([...(R.mr[d] || []), ...post.keys])]; R.mrAt = now; }
  if (post.kind === 'power') { R.pw = R.pw || {}; R.pw[post.key.split('|')[1]] = today; R.pwd = today; }
  return R; }
/* a new day: the count starts over; keep only the last three days of what was sent */
export function roll(R, today) { if (R.d === today) return R; const keep = new Set([today, shift(today, -1), shift(today, -2)]);
  const k = {}; for (const [x, d] of Object.entries(R.k || {})) if (keep.has(d)) k[x] = d;
  const pick = o => Object.fromEntries(Object.entries(o || {}).filter(([d]) => keep.has(d)));
  return Object.assign(R, { d: today, n: 0, k, lk: pick(R.lk), mr: pick(R.mr) }); }
