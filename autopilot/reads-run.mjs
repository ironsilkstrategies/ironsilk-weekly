/* ═══ THE READS, THE RUN · makes each Best 3 pick's narrated video before its unlock post (reads-video.yml, every 15 minutes) ═══
   Reads the card the app handed the worker (the same encrypted state), and for every Best 3 pick on today's card that hasn't
   started yet: builds its read (reads.mjs), draws it with its city's narrator (readcast.mjs) and puts it on the clip shelf
   (clips.mjs). The posting robot (worker.mjs) picks it up at the pick's unlock, 30 minutes before the game, and posts it in place
   of the usual card video; if no read is on the shelf by then, the post goes out exactly as before. A read made more than three
   hours ago is made again (the injury report moves) while there's still time before the unlock. READS=off stops it. Nothing here
   posts anywhere.
   Dec 25, 3:39 PM, Chris, on whether the Best 3 videos wait until the pick opens: "Post those early too." So a Best 3 read now has a
   post time of its own, in the same uneven spread as the breakdowns: at least an hour after the card locks (members have it first)
   and never later than the pick's old opening, 30 minutes before the game. The posting robot opens the pick everywhere at that
   moment (worker.mjs openEarly). EARLY_READS=off puts every one of them back at 30 minutes before. */
import { PAUSED } from './pause.mjs';   /* Dec 31 */
import { readCard, chicagoDay, publicView, bigOn, earlyOn, headUntil, bestWords, plainWords } from './worker.mjs';
import * as Rd from './reads.mjs';
import * as Rc from './readcast.mjs';
import * as Cl from './clips.mjs';
import * as St from './soundtrack.mjs';
import * as Gm from './gameread.mjs';
import { shelfRead, gameWords } from './lead.mjs';
const env = process.env, REPO = env.GITHUB_REPOSITORY, GH = env.GITHUB_TOKEN, log = (...a) => console.log('[reads]', ...a);
const MAX = Math.max(1, +(env.READS_PER_RUN || 3)), STALE = 3 * 36e5, LEAD = 40 * 60e3;

/* which Best 3 reads to make now. at: Map leg key → its early post time (none: it opens 30 minutes before its game, as it always has) */
export function due(legs, items, now, at) { const by = new Map((items || []).map(x => [x.key, x]));
  return (legs || []).filter(l => l && l.kind === 'Best 3' && !l.prop && l.game && l.pick).filter(l => { const st = Date.parse(l.start || ''), un = l.unlockAt || (st - 30 * 60e3);
    if (!isFinite(st) || now > un - 3 * 60e3) return false; const had = by.get(l.k), early = at && at.get(l.k);
    if (had && had.postAt) return false;                                   /* made for its time: one video a pick, and it isn't changed after */
    if (early == null) return !had || (now - had.made > STALE && un - now > LEAD);
    return had ? un - now > LEAD : early - now <= BREAK.ahead; })            /* made within the hour before its post, so the injury report is fresh */
    .sort((a, b) => ((at && at.get(a.k)) || a.unlockAt || 0) - ((at && at.get(b.k)) || b.unlockAt || 0)); }

/* Dec 25 · THE BREAKDOWNS: the day's big games with no Best 3 pick, told whole and posted through the day (gameread.mjs says what
   makes a game big, what is said and when each one goes out). They come second to the Best 3 in everything: none is made in a run
   that made or still owes a Best 3 read, or with a Best 3 unlock under half an hour away, and at most two a run. Each is made within the hour
   before its own post time, so the injury report is fresh. BIG_GAMES=on turns them on; anything else and nothing below runs. */
export const BREAK = { from: 8.5, ahead: 55 * 60e3, lead: 25 * 60e3, gap: 25 * 60e3, perRun: 2 };
const ctAt = (d, h) => { const p = Date.parse(`${d}T${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}:00Z`); for (const off of [5, 6]) { const t = p + off * 36e5; if (new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(t)) === String(Math.floor(h)).padStart(2, '0')) return t; } return p + 6 * 36e5; };
/* the whole day's plan: every big game and every Best 3 pick in one uneven spread, [{ …game or leg, at }]. Drawn from the whole day's
   games, started or not, so every run draws the same one. A Best 3 read goes out two and a half hours before its game or sooner (a game
   too close to the lock: as soon as the members' hour is up). Pure. */
export const AHEAD3 = 2.5 * 36e5;
const best3s = legs => (legs || []).filter(l => l && l.kind === 'Best 3' && !l.prop && l.game && isFinite(Date.parse(l.start || '')));
export function dayPlan({ boards, legs, d, max, sports, early, lock, breakdowns = true }) { const B = best3s(legs), best = new Set((legs || []).filter(l => l && l.kind === 'Best 3' && l.game).map(l => `${l.sp}|${String(l.game).toUpperCase()}`));
  const big = breakdowns ? Gm.bigGames(boards, { d, best3: best, max, sports, whole: true }) : [];
  return Gm.spread([...big, ...(early ? B.map(l => ({ k: l.k, leg: l, sp: l.sp, game: String(l.game).toUpperCase(), t: Date.parse(l.start), start: l.start })).map(x => ({ ...x, due: Math.min(x.t - 40 * 60e3, Math.max(x.t - AHEAD3, headUntil(lock))) })) : [])], { d, from: ctAt(d, BREAK.from) }); }
/* a time that keeps its distance from every video already given one */
export function clearOf(t, taken, gap = BREAK.gap) { for (let i = 0; i < 40; i++) { const x = (taken || []).filter(z => Math.abs(z - t) < gap); if (!x.length) return t; t = Math.max(...x) + gap; } return t; }
/* when each Best 3 read posts: Map leg key → time. No later than ten minutes before the pick's old opening, else it keeps that opening */
export function earlyTimes(plan, { now, lock, items, d }) { const M = new Map(), taken = (items || []).filter(x => x.d === d && x.postAt).map(x => x.postAt);
  for (const x of [...plan].filter(x => x.leg).sort((a, b) => a.at - b.at)) { const un = x.leg.unlockAt || x.t - 30 * 60e3, at = clearOf(Math.max(x.at, headUntil(lock), now), taken); if (at > un - 10 * 60e3) continue; M.set(x.k, at); taken.push(at); } return M; }
/* which breakdowns to make now: [{ …game, postAt }], in the order they post. Pure. */
export function breakdownsDue({ boards, legs, items, d, now, max, sports, early, lock }) {
  const next = Math.min(...best3s(legs).map(l => l.unlockAt || Date.parse(l.start || '') - 30 * 60e3).filter(t => isFinite(t) && t > now), Infinity); if (next - now < 30 * 60e3) return [];
  const plan = dayPlan({ boards, legs, d, max, sports, early, lock }).filter(x => !x.leg), day = (items || []).filter(x => x.d === d), mine = day.filter(x => x.kind === 'game'), had = new Set(mine.map(x => `${x.sp}|${x.game}`)), taken = day.filter(x => x.postAt).map(x => x.postAt); let last = Math.max(0, ...mine.map(x => x.postAt || 0)); const out = [];
  for (const g of plan) { if (had.has(`${g.sp}|${g.game}`) || (((g.ev.c.status || g.ev.e.status || {}).type || {}).state || 'pre') !== 'pre') continue; const at = clearOf(Math.max(g.at, now + 6 * 60e3, last ? last + BREAK.gap : 0), taken); if (at > g.t - BREAK.lead) continue; if (at - now > BREAK.ahead) continue; last = at; taken.push(at); out.push({ ...g, postAt: at }); }
  return out.slice(0, BREAK.perRun); }
const sportsOn = () => Gm.PRO.concat(/^(on|yes|1)$/i.test(String(env.BIG_COLLEGE || '')) ? Gm.COLLEGE : []), maxOf = () => Math.max(1, +(env.BIG_MAX || 8));
async function boardsOf(d) { const boards = {}; await Promise.all(sportsOn().map(async sp => { const X = Rd.SPX[sp]; boards[sp] = await Rd.J(fetch, `https://site.api.espn.com/apis/site/v2/sports/${X[0]}/${X[1]}/scoreboard?dates=${d.replace(/-/g, '')}${sp === 'ncaab' ? '&groups=50&limit=400' : sp === 'ncaaf' ? '&groups=80&limit=400' : ''}`); })); return boards; }
/* Dec 25 · the cut for Instagram waits on the shelf beside its video */
const withShort = (entry, v) => { if (v.short && v.short.mp4) { entry.short = entry.path.replace(/\.mp4$/, '-short.mp4'); entry.shortLen = +v.short.len.toFixed(1); } return entry; };
async function breakdowns(p, d, now, index, tracks, boards) { const legs = p.pub.legs || [], S = sportsOn();
  const todo = breakdownsDue({ boards, legs, items: index.items, d, now, max: maxOf(), sports: S, early: earlyOn(env.EARLY_READS), lock: ((p.feed || {}).today || {}).lockedAt }); if (!todo.length) { log('no breakdown due'); return; }
  const view = publicView(p.feed, p.st, now);
  for (const g of todo) { const r = await Gm.gameOf({ sp: g.sp, game: g.game, start: g.start, ev: g.ev }, { view, why: g.why, board: (p.feed || {}).board }); if (!r) continue;
    if (!r.lead) { log('the desk has no read on', g.game, '· no video'); continue; }   /* the read is what the video is for */
    let track = null; try { const t = St.pickTrack(tracks, d, env.VIDEO_TRACK, Math.random); if (t && !t.file && t.fetch) t.file = await t.fetch(); if (t && t.file) track = t; } catch (e) { track = null; }
    const v = await Rc.render(Gm.specOf(r, (p.pub.day || '').toUpperCase()), { env, needVoice: true, short: true, track: track && track.file, trackStart: track && track.start != null ? track.start : 18 }); if (!v || !v.mp4) { log('no breakdown for', g.game); continue; }
    const m = Rc.castOf(r, env), key = `game|${d}|${g.sp}|${g.game}`;
    const entry = { key, kind: 'game', d, path: `reads/${Cl.fileKey(d, key)}.mp4`, made: Date.now(), postAt: g.postAt, len: +v.len.toFixed(1), sp: g.sp, game: g.game, pick: `${r.away.name} at ${r.home.name}`, n: null, start: r.start, tv: r.tv, holiday: r.holiday || null, why: g.why, title: 'The lead read', read: shelfRead(r), narrator: m.name, voice: v.voice, track: track ? track.title || track.name : null, credit: track ? St.creditLine(track) : null, out: r.out.a.length + r.out.h.length, size: v.mp4.length }; entry.opens = g.postAt; entry.caption = plainWords(gameWords(entry));
    withShort(entry, v); await Cl.addClip(REPO, GH, entry, v.mp4, fetch, v.short && v.short.mp4); log('breakdown', g.game, 'posts from', new Date(g.postAt).toISOString()); } }

async function main() { if (/^(off|no|false|0)$/i.test(String(env.READS || '').trim())) { log('READS is off'); return; }
  /* Dec 25: the reads have no captions now (Chris: "we don't need captions"), so with no voice no read is made and the post goes out as before */
  if (!Rc.ttsOk(env)) { log('no voice model: no reads made, posts go out as before'); return; }
  const now = Date.now(), d = chicagoDay(now), st = await readCard(); const p = st && st.posts && st.posts[d];
  if (!p || !p.pub || !(p.pub.legs || []).length) { log('no card for', d, 'yet'); return; }
  const index = (await Cl.readJSON(REPO, GH, 'reads/index.json')) || { items: [] }, big = bigOn(env.BIG_GAMES) && !p.feedOnly, early = earlyOn(env.EARLY_READS) && !p.feedOnly, lock = ((p.feed || {}).today || {}).lockedAt;
  /* the day's plan needs the day's games; if ESPN is down the Best 3 are spread on their own */
  const boards = big || early ? await boardsOf(d).catch(() => ({})) : {}, plan = early ? dayPlan({ boards, legs: p.pub.legs, d, max: maxOf(), sports: sportsOn(), early, lock, breakdowns: big }) : [];
  const at = early ? earlyTimes(plan, { now, lock, items: index.items, d }) : null, todo = due((p.pub.legs || []).filter(l => !(p.sent || {})['unlock|' + l.k]), index.items, now, at).slice(0, MAX);
  if (!todo.length) { log('nothing due ·', (p.pub.legs || []).filter(l => l.kind === 'Best 3').length, 'Best 3 on the card'); if (!big) return; }
  const tracks = await St.storeTracks({ env }).catch(() => []); if (!todo.length) { await breakdowns(p, d, now, index, tracks, boards); return; }
  const view = publicView(p.feed, p.st, now);
  for (const leg of todo) { const fp = Rd.feedPickOf(p.feed, leg);
    /* Dec 25: told like the breakdowns, the read and whose it is first; the older short read is the fallback when the board can't tell it */
    let r = await Gm.bestOf({ ...leg, price: leg.price ?? (fp && fp.price), p: fp && fp.p }, { view, board: (p.feed || {}).board }).catch(e => { log('the long read', e.message || e); return null; }); const long = !!(r && r.lead); if (!long) r = await Rd.readOf(leg, { feed: p.feed }); if (!r) continue;
    let track = null; try { const t = St.pickTrack(tracks, d, env.VIDEO_TRACK, Math.random); if (t && !t.file && t.fetch) t.file = await t.fetch(); if (t && t.file) track = t; } catch (e) { track = null; }
    const v = await Rc.render(long ? Gm.specOf(r, (p.pub.day || '').toUpperCase()) : { kicker: `${leg.kind} · pick ${leg.n || 1}`, day: (p.pub.day || '').toUpperCase(), reads: [r], hook: ['PICK', `NO. ${leg.n || 1}.`, 'THE READ.'], sub: 'Who, what, when, where and why. Read by its own city.' },
      { env, needVoice: true, short: true, track: track && track.file, trackStart: track && track.start != null ? track.start : 18 });
    if (!v || !v.mp4) { log('no video for', leg.game, leg.pick); continue; }
    const m = Rc.castOf(r, env), fk = Cl.fileKey(d, leg.k);
    const entry = { key: leg.k, d, path: `reads/${fk}.mp4`, made: Date.now(), len: +v.len.toFixed(1), sp: r.sp, game: r.game, pick: r.pick, n: leg.n || null, start: r.start,
      title: `The read: ${r.away.name} at ${r.home.name}`, narrator: m.name, voice: v.voice, track: track ? track.title || track.name : null, credit: track ? St.creditLine(track) : null, out: (r.out.a.length + r.out.h.length), size: v.mp4.length, ...(long ? { read: shelfRead(r), tv: r.tv, holiday: r.holiday || null } : {}) };
    /* its own post time when it goes out early; opens: the moment the pick is public, for anything that lists the shelf */
    if (at && at.get(leg.k)) entry.postAt = at.get(leg.k); entry.opens = entry.postAt || leg.unlockAt || Date.parse(leg.start) - 30 * 60e3; entry.caption = plainWords(bestWords(leg, entry, (p.pub && p.pub.day) || '', { early: !!entry.postAt }));
    withShort(entry, v); await Cl.addClip(REPO, GH, entry, v.mp4, fetch, v.short && v.short.mp4); } }
if (import.meta.url === 'file://' + process.argv[1]) if (PAUSED) log('paused: no videos are made or posted'); else main().catch(e => { log('stopped:', e && e.stack || e); process.exit(1); });
