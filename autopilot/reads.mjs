/* ═══ THE READS, THE WORDS · what each narrated pick video says, built from the machine's own card (Dec 24) ═══════════════════
   readcast.mjs draws a read; this file fills one in, and claims nothing the machine or ESPN didn't say:
     · WHAT, WHO: the Best 3 leg the app handed the worker (pick, price), its line on the day's feed (chance, the characters behind it)
     · WHEN, WHERE: ESPN's scoreboard (start, arena, city, team names)
     · WHO'S OUT: ESPN's injury report (the league's own list for the NBA, NFL and NHL; the game's summary for college), Out,
       Doubtful, Questionable and IR only, the ones on the character's box score first when the board carries one
     · HOW: the machine's own injury line from the pick's why ("Injuries MIN: … → the sim takes 2.1 pts off MIN's offense"), else
       the box score's fresh absences and their minutes, else nothing (never a guess)
     · WHY: the machine's why bullets for the pick, the projected final first, cleaned for a voice and cut to a phone's width
   readOf(leg, ctx) → the read readcast.mjs takes, or null when the game can't be found. */

export const SPX = { nba: ['basketball', 'nba'], ncaab: ['basketball', 'mens-college-basketball'], nfl: ['football', 'nfl'], ncaaf: ['football', 'college-football'], nhl: ['hockey', 'nhl'], mlb: ['baseball', 'mlb'] };
const LEAGUE_INJ = new Set(['nba', 'nfl', 'nhl']);
const log = (...a) => console.log('[reads]', ...a);
const ymd = iso => { const t = Date.parse(iso || ''); return isFinite(t) ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)).replace(/-/g, '') : null; };
export const J = async (F, url) => { try { const r = await F(url, { headers: { 'User-Agent': 'thedesk-reads' } }); return r.ok ? await r.json() : null; } catch (e) { return null; } };

/* ESPN's event for "A@H" on the leg's day (and the day either side, for late tips) */
export async function eventOf(leg, F = fetch) { const S = SPX[leg.sp]; if (!S) return null; const [ga, gh] = String(leg.game || '').toUpperCase().split('@'); if (!ga || !gh) return null;
  const d0 = ymd(leg.start); const days = d0 ? [d0] : [];
  for (const d of days.length ? days : [null]) { const j = await J(F, `https://site.api.espn.com/apis/site/v2/sports/${S[0]}/${S[1]}/scoreboard${d ? `?dates=${d}` : ''}${leg.sp === 'ncaab' || leg.sp === 'ncaaf' ? `${d ? '&' : '?'}groups=${leg.sp === 'ncaab' ? 50 : 80}&limit=400` : ''}`);
    for (const e of (j && j.events) || []) { const c = (e.competitions || [])[0] || {}, cs = c.competitors || [], A = cs.find(x => x.homeAway === 'away'), H = cs.find(x => x.homeAway === 'home');
      const ab = x => String(x && x.team && x.team.abbreviation || '').toUpperCase(); if (ab(A) === ga && ab(H) === gh) return { e, c, A, H }; } }
  return null; }
export const teamOf = (x, ab) => ({ ab, id: x.team.id, name: x.team.name || x.team.shortDisplayName || ab, short: x.team.location || x.team.shortDisplayName || ab, city: x.team.location || '', color: x.team.color ? '#' + x.team.color : '', alt: x.team.alternateColor ? '#' + x.team.alternateColor : '', logo: x.team.logo || ((x.team.logos || [])[0] || {}).href || '' });

/* who's out on each side: [{n, pos, st}], the worst first */
const RANK = s => /out|injured reserve|^ir\b|suspend/i.test(s) ? 0 : /doubt/i.test(s) ? 1 : /question|game-time/i.test(s) ? 2 : /day-to-day/i.test(s) ? 3 : 9;
const stOf = s => /injured reserve|^ir\b/i.test(s) ? 'IR' : /out/i.test(s) ? 'Out' : /doubt/i.test(s) ? 'Doubtful' : /question/i.test(s) ? 'Questionable' : /day-to-day/i.test(s) ? 'Day-to-day' : s;
/* Dec 25 · the report's own note outranks its status word: ESPN had Draymond Green "Out" over a note saying he was probable, and a
   read must never call a man out who's playing. The note's first sentence decides when it speaks about this game, and only the part
   about him: "Mumpfield is set to continue as the top receiver, as Davante Adams has been ruled out" isn't Mumpfield being out. */
export function statusOf(x, day) { const st = String(x.status || (x.type && x.type.description) || ''), c = String(x.shortComment || '').split(/(?<=\.)\s/)[0].split(/,?\s(?:as|with|while|because|since|after|due to|in place of|filling in for|behind|for the injured)\s(?=(?:the (?:absence|loss) of\s)?(?:[A-Z][\w.'’-]+\s){1,3}(?:[A-Z][\w.'’-]+|\(|is|has|was|won't|will|and|out))/)[0];
  /* a note about another day's game, or about the rest of the last one, says nothing about this one: the status word stands */
  const wd = (c.match(/\b((?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i) || [])[1]; if (/for the (remainder|rest) of/i.test(c) || (day && wd && wd.toLowerCase() !== day.toLowerCase())) return st;
  if (/\b(ruled out|won't play|will not play|will miss|out indefinitely|season-ending|out for)\b/i.test(c)) return /injured reserve/i.test(st) ? st : 'Out';
  if (/\b(is|as|remains|considered) (listed as )?probable\b|\b(will play|is available|cleared to play|good to go|is active)\b/i.test(c)) return 'Probable'; if (/\bdoubtful\b/i.test(c)) return 'Doubtful'; if (/\bquestionable\b|game-time decision/i.test(c)) return 'Questionable'; return st; }
const LEAGUE = {};
export async function outOf(leg, ev, F = fetch, opt = {}) { const S = SPX[leg.sp], out = { a: [], h: [] }; if (!S || !ev) return out;
  const day = (t => isFinite(t) ? new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'long' }).format(new Date(t)) : null)(Date.parse(ev.e.date || ''));
  const pull = (list, side) => { for (const x of list || []) { const n = (x.athlete && (x.athlete.displayName || x.athlete.fullName)) || '', st = statusOf(x, day);
      if (!n || RANK(st) > (opt.maxRank ?? 2)) continue; out[side].push({ n, pos: (x.athlete.position && x.athlete.position.abbreviation) || '', st: stOf(st), r: RANK(st), at: x.date || null }); } };
  if (LEAGUE_INJ.has(leg.sp)) { const j = LEAGUE[leg.sp] || (LEAGUE[leg.sp] = await J(F, `https://site.api.espn.com/apis/site/v2/sports/${S[0]}/${S[1]}/injuries`));
    for (const t of (j && j.injuries) || []) { const id = String(t.id || (t.team && t.team.id) || ''), nm = String(t.displayName || '');
      if (id === String(ev.A.team.id) || nm === ev.A.team.displayName) pull(t.injuries, 'a'); if (id === String(ev.H.team.id) || nm === ev.H.team.displayName) pull(t.injuries, 'h'); } }
  if (!out.a.length && !out.h.length) { const j = await J(F, `https://site.api.espn.com/apis/site/v2/sports/${S[0]}/${S[1]}/summary?event=${ev.e.id}`);
    for (const t of (j && j.injuries) || []) { const id = String(t.team && t.team.id || ''); if (id === String(ev.A.team.id)) pull(t.injuries, 'a'); if (id === String(ev.H.team.id)) pull(t.injuries, 'h'); } }
  /* the box score's fresh absences (who played real minutes lately) go first: those are the ones that move a game */
  const pb = opt.pb, fresh = new Set([...((pb && pb.a && pb.a.f) || []), ...((pb && pb.h && pb.h.f) || [])].map(r => String(r[0]).toLowerCase()));
  for (const s of ['a', 'h']) out[s].sort((x, y) => (fresh.has(y.n.toLowerCase()) - fresh.has(x.n.toLowerCase())) || (x.r - y.r)), out[s] = out[s].slice(0, opt.keep || 4).map(({ r, at, ...x }) => opt.keep ? { ...x, at } : x);
  return out; }

/* a why line made sayable: no markup, no emoji, no arrows, decimals rounded where a voice would round them */
export const sayable = s => String(s ?? '').replace(/<[^>]+>/g, '').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').replace(/[→⇒]/g, ',').replace(/\s—\s/g, ', ')
  .replace(/(\d+)\.(\d)\b(?!\s*(?:%|u\b|pts?\b))/g, (m, a, b) => String(Math.round(+`${a}.${b}`))).replace(/\s*·\s*/g, ', ').replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
const isInj = b => /^injur/i.test(String(b).replace(/<[^>]+>/g, '').trim());
export function whyOf(feedPick) { const B = ((feedPick && feedPick.why && feedPick.why.bullets) || []).map(String);
  const proj = B.filter(b => /projected final/i.test(b)), rest = B.filter(b => !isInj(b) && !/projected final/i.test(b) && !/stars & busts|key players|^style:/i.test(b.replace(/<[^>]+>/g, '')));
  return [...proj, ...rest].map(sayable).filter(b => b.length > 12).map(b => b.length > 118 ? b.slice(0, 117).replace(/[,;]?\s+\S*$/, '') : b).slice(0, 2); }
export function howOf(feedPick, pb, T) { const B = ((feedPick && feedPick.why && feedPick.why.bullets) || []).map(String), inj = B.find(isInj);
  if (inj) { const m = sayable(inj).match(/sim takes ([\d.]+) pts? off (\w+)'s offense/i); if (m) return `The Sim takes ${m[1]} points off ${T[m[2]] || m[2]}'s offense for who's out`; }
  const f = [...(((pb && pb.a && pb.a.f) || []).map(r => [r, 'a'])), ...(((pb && pb.h && pb.h.f) || []).map(r => [r, 'h']))].sort((x, y) => y[0][1] - x[0][1])[0];
  if (f && f[0][1] >= 20) return `${f[0][0]}'s ${Math.round(f[0][1])} minutes a night go to the rest of the rotation`;
  return null; }

/* the leg's line on the day's feed (same game, same pick) */
export const feedPickOf = (feed, leg) => (((feed && feed.today && feed.today.picks) || []).find(x => x && !x.hidden && x.game === leg.game && x.pick === leg.pick)) || null;
const boardGame = (feed, leg) => (((feed && feed.board && feed.board.games) || []).find(g => g && g.sp === leg.sp && g.game === leg.game)) || null;

export async function readOf(leg, ctx = {}) { const F = ctx.fetch || fetch, ev = await eventOf(leg, F); if (!ev) { log('no ESPN game for', leg.sp, leg.game); return null; }
  const [ga, gh] = String(leg.game).toUpperCase().split('@'), away = teamOf(ev.A, ga), home = teamOf(ev.H, gh), fp = feedPickOf(ctx.feed, leg), bg = boardGame(ctx.feed, leg), pb = bg && bg.pb;
  const out = await outOf(leg, ev, F, { pb }), T = { [ga]: away.short, [gh]: home.short };
  const v = ev.c.venue || {};
  return { sp: leg.sp, game: leg.game, key: leg.k, away, home, pick: leg.pick, price: leg.price ?? (fp && fp.price), p: fp && fp.p, kind: leg.kind || 'Best 3', n: leg.n,
    start: leg.start || ev.e.date, venue: v.fullName || '', city: (v.address && v.address.city) || '', chars: ((fp && fp.voices) || []).slice(0, 3),
    out, how: howOf(fp, pb, T), why: whyOf(fp), cup: /nba cup|in-season tournament/i.test(JSON.stringify(ev.c.notes || []) + ' ' + (ev.e.name || '')) }; }
