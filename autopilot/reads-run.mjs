/* ═══ THE READS, THE RUN · makes each Best 3 pick's narrated video before its unlock post (reads-video.yml, every 15 minutes) ═══
   Reads the card the app handed the worker (the same encrypted state), and for every Best 3 pick on today's card that hasn't
   started yet: builds its read (reads.mjs), draws it with its city's narrator (readcast.mjs) and puts it on the clip shelf
   (clips.mjs). The posting robot (worker.mjs) picks it up at the pick's unlock, 30 minutes before the game, and posts it in place
   of the usual card video; if no read is on the shelf by then, the post goes out exactly as before. A read made more than three
   hours ago is made again (the injury report moves) while there's still time before the unlock. READS=off stops it. Nothing here
   posts anywhere. */
import { readCard, chicagoDay, publicView, bigOn } from './worker.mjs';
import * as Rd from './reads.mjs';
import * as Rc from './readcast.mjs';
import * as Cl from './clips.mjs';
import * as St from './soundtrack.mjs';
import * as Gm from './gameread.mjs';
const env = process.env, REPO = env.GITHUB_REPOSITORY, GH = env.GITHUB_TOKEN, log = (...a) => console.log('[reads]', ...a);
const MAX = Math.max(1, +(env.READS_PER_RUN || 3)), STALE = 3 * 36e5, LEAD = 40 * 60e3;

export function due(legs, items, now) { const by = new Map((items || []).map(x => [x.key, x]));
  return (legs || []).filter(l => l && l.kind === 'Best 3' && !l.prop && l.game && l.pick).filter(l => { const st = Date.parse(l.start || ''), un = l.unlockAt || (st - 30 * 60e3);
    if (!isFinite(st) || now > un - 3 * 60e3) return false; const had = by.get(l.k); return !had || (now - had.made > STALE && un - now > LEAD); })
    .sort((a, b) => (a.unlockAt || 0) - (b.unlockAt || 0)); }

/* Dec 25 · THE BREAKDOWNS: the day's big games with no Best 3 pick, told whole and posted through the day (gameread.mjs says what
   makes a game big, what is said and when each one goes out). They come second to the Best 3 in everything: none is made in a run
   that made or still owes a Best 3 read, or with a Best 3 unlock under half an hour away, and at most two a run. Each is made within the hour
   before its own post time, so the injury report is fresh. BIG_GAMES=on turns them on; anything else and nothing below runs. */
export const BREAK = { from: 8.5, ahead: 55 * 60e3, lead: 25 * 60e3, gap: 25 * 60e3, perRun: 2 };
const ctAt = (d, h) => { const p = Date.parse(`${d}T${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}:00Z`); for (const off of [5, 6]) { const t = p + off * 36e5; if (new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(t)) === String(Math.floor(h)).padStart(2, '0')) return t; } return p + 6 * 36e5; };
/* which breakdowns to make now: [{ …game, postAt }], in the order they post. Pure. */
export function breakdownsDue({ boards, legs, items, d, now, max, sports }) { const best = new Set((legs || []).filter(l => l && l.kind === 'Best 3' && l.game).map(l => `${l.sp}|${String(l.game).toUpperCase()}`));
  const next = Math.min(...(legs || []).filter(l => l && l.kind === 'Best 3' && !l.prop).map(l => l.unlockAt || Date.parse(l.start || '') - 30 * 60e3).filter(t => isFinite(t) && t > now), Infinity); if (next - now < 30 * 60e3) return [];
  /* the plan is drawn from the whole day's games, started or not, so every run draws the same one */
  const big = Gm.bigGames(boards, { d, now: null, best3: best, max, sports }).filter(g => !g.best3), plan = Gm.spread(big, { d, from: ctAt(d, BREAK.from) });
  const mine = (items || []).filter(x => x.kind === 'game' && x.d === d), had = new Set(mine.map(x => `${x.sp}|${x.game}`)); let last = Math.max(0, ...mine.map(x => x.postAt || 0)); const out = [];
  for (const g of plan) { if (had.has(`${g.sp}|${g.game}`) || (((g.ev.c.status || g.ev.e.status || {}).type || {}).state || 'pre') !== 'pre') continue; const at = Math.max(g.at, now + 6 * 60e3, last ? last + BREAK.gap : 0); if (at > g.t - BREAK.lead) continue; if (at - now > BREAK.ahead) continue; last = at; out.push({ ...g, postAt: at }); }
  return out.slice(0, BREAK.perRun); }
async function breakdowns(p, d, now, index, tracks) { const legs = p.pub.legs || [], S = Gm.PRO.concat(/^(on|yes|1)$/i.test(String(env.BIG_COLLEGE || '')) ? Gm.COLLEGE : []), boards = {};
  await Promise.all(S.map(async sp => { const X = Rd.SPX[sp]; boards[sp] = await Rd.J(fetch, `https://site.api.espn.com/apis/site/v2/sports/${X[0]}/${X[1]}/scoreboard?dates=${d.replace(/-/g, '')}${sp === 'ncaab' ? '&groups=50&limit=400' : sp === 'ncaaf' ? '&groups=80&limit=400' : ''}`); }));
  const todo = breakdownsDue({ boards, legs, items: index.items, d, now, max: Math.max(1, +(env.BIG_MAX || 8)), sports: S }); if (!todo.length) { log('no breakdown due'); return; }
  const view = publicView(p.feed, p.st, now), called = g => ((((p.feed || {}).board || {}).games) || []).some(x => x && x.sp === g.sp && x.game === g.game && ((x.picks || []).length || Object.keys(x.calls || {}).length));   /* yes or no only: is there anything to open at all */
  for (const g of todo) { const r = await Gm.gameOf({ sp: g.sp, game: g.game, start: g.start, ev: g.ev }, { view, why: g.why, sealed: called(g) }); if (!r) continue;
    let track = null; try { const t = St.pickTrack(tracks, d, env.VIDEO_TRACK, Math.random); if (t && !t.file && t.fetch) t.file = await t.fetch(); if (t && t.file) track = t; } catch (e) { track = null; }
    const v = await Rc.render(Gm.specOf(r, (p.pub.day || '').toUpperCase()), { env, needVoice: true, track: track && track.file, trackStart: track && track.start != null ? track.start : 18 }); if (!v || !v.mp4) { log('no breakdown for', g.game); continue; }
    const m = Rc.castOf(r, env), key = `game|${d}|${g.sp}|${g.game}`;
    const entry = { key, kind: 'game', d, path: `reads/${Cl.fileKey(d, key)}.mp4`, made: Date.now(), postAt: g.postAt, len: +v.len.toFixed(1), sp: g.sp, game: g.game, pick: `${r.away.name} at ${r.home.name}`, n: null, start: r.start, tv: r.tv, holiday: r.holiday || null, why: g.why, title: 'The breakdown', narrator: m.name, voice: v.voice, track: track ? track.title || track.name : null, credit: track ? St.creditLine(track) : null, out: r.out.a.length + r.out.h.length, size: v.mp4.length };
    await Cl.addClip(REPO, GH, entry, v.mp4); log('breakdown', g.game, 'posts from', new Date(g.postAt).toISOString()); } }

async function main() { if (/^(off|no|false|0)$/i.test(String(env.READS || '').trim())) { log('READS is off'); return; }
  /* Dec 25: the reads have no captions now (Chris: "we don't need captions"), so with no voice no read is made and the post goes out as before */
  if (!Rc.ttsOk(env)) { log('no voice model: no reads made, posts go out as before'); return; }
  const now = Date.now(), d = chicagoDay(now), st = await readCard(); const p = st && st.posts && st.posts[d];
  if (!p || !p.pub || !(p.pub.legs || []).length) { log('no card for', d, 'yet'); return; }
  const index = (await Cl.readJSON(REPO, GH, 'reads/index.json')) || { items: [] }, todo = due(p.pub.legs, index.items, now).slice(0, MAX);
  if (!todo.length) { log('nothing due ·', (p.pub.legs || []).filter(l => l.kind === 'Best 3').length, 'Best 3 on the card'); if (!bigOn(env.BIG_GAMES) || p.feedOnly) return; }
  const tracks = await St.storeTracks({ env }).catch(() => []); if (!todo.length) { await breakdowns(p, d, now, index, tracks); return; }
  for (const leg of todo) { const r = await Rd.readOf(leg, { feed: p.feed }); if (!r) continue;
    let track = null; try { const t = St.pickTrack(tracks, d, env.VIDEO_TRACK, Math.random); if (t && !t.file && t.fetch) t.file = await t.fetch(); if (t && t.file) track = t; } catch (e) { track = null; }
    const v = await Rc.render({ kicker: `${leg.kind} · pick ${leg.n || 1}`, day: (p.pub.day || '').toUpperCase(), reads: [r], hook: ['PICK', `NO. ${leg.n || 1}.`, 'THE READ.'], sub: 'Who, what, when, where and why. Read by its own city.' },
      { env, needVoice: true, track: track && track.file, trackStart: track && track.start != null ? track.start : 18 });
    if (!v || !v.mp4) { log('no video for', leg.game, leg.pick); continue; }
    const m = Rc.castOf(r, env), fk = Cl.fileKey(d, leg.k);
    const entry = { key: leg.k, d, path: `reads/${fk}.mp4`, made: Date.now(), len: +v.len.toFixed(1), sp: r.sp, game: r.game, pick: r.pick, n: leg.n || null, start: r.start,
      title: `The read: ${r.away.name} at ${r.home.name}`, narrator: m.name, voice: v.voice, track: track ? track.title || track.name : null, credit: track ? St.creditLine(track) : null, out: (r.out.a.length + r.out.h.length), size: v.mp4.length };
    await Cl.addClip(REPO, GH, entry, v.mp4); } }
if (import.meta.url === 'file://' + process.argv[1]) main().catch(e => { log('stopped:', e && e.stack || e); process.exit(1); });
