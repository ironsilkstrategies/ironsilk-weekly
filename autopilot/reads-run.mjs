/* ═══ THE READS, THE RUN · makes each Best 3 pick's narrated video before its unlock post (reads-video.yml, every 15 minutes) ═══
   Reads the card the app handed the worker (the same encrypted state), and for every Best 3 pick on today's card that hasn't
   started yet: builds its read (reads.mjs), draws it with its city's narrator (readcast.mjs) and puts it on the clip shelf
   (clips.mjs). The posting robot (worker.mjs) picks it up at the pick's unlock, 30 minutes before the game, and posts it in place
   of the usual card video; if no read is on the shelf by then, the post goes out exactly as before. A read made more than three
   hours ago is made again (the injury report moves) while there's still time before the unlock. READS=off stops it. Nothing here
   posts anywhere. */
import { readCard, chicagoDay } from './worker.mjs';
import * as Rd from './reads.mjs';
import * as Rc from './readcast.mjs';
import * as Cl from './clips.mjs';
import * as St from './soundtrack.mjs';
const env = process.env, REPO = env.GITHUB_REPOSITORY, GH = env.GITHUB_TOKEN, log = (...a) => console.log('[reads]', ...a);
const MAX = Math.max(1, +(env.READS_PER_RUN || 3)), STALE = 3 * 36e5, LEAD = 40 * 60e3;

export function due(legs, items, now) { const by = new Map((items || []).map(x => [x.key, x]));
  return (legs || []).filter(l => l && l.kind === 'Best 3' && !l.prop && l.game && l.pick).filter(l => { const st = Date.parse(l.start || ''), un = l.unlockAt || (st - 30 * 60e3);
    if (!isFinite(st) || now > un - 3 * 60e3) return false; const had = by.get(l.k); return !had || (now - had.made > STALE && un - now > LEAD); })
    .sort((a, b) => (a.unlockAt || 0) - (b.unlockAt || 0)); }

async function main() { if (/^(off|no|false|0)$/i.test(String(env.READS || '').trim())) { log('READS is off'); return; }
  /* Dec 25: the reads have no captions now (Chris: "we don't need captions"), so with no voice no read is made and the post goes out as before */
  if (!Rc.ttsOk(env)) { log('no voice model: no reads made, posts go out as before'); return; }
  const now = Date.now(), d = chicagoDay(now), st = await readCard(); const p = st && st.posts && st.posts[d];
  if (!p || !p.pub || !(p.pub.legs || []).length) { log('no card for', d, 'yet'); return; }
  const index = (await Cl.readJSON(REPO, GH, 'reads/index.json')) || { items: [] }, todo = due(p.pub.legs, index.items, now).slice(0, MAX);
  if (!todo.length) { log('nothing due ·', (p.pub.legs || []).filter(l => l.kind === 'Best 3').length, 'Best 3 on the card'); return; }
  const tracks = await St.storeTracks({ env }).catch(() => []);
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
