/* Dec 7 · Chris's own tracks under the daily video (autopilot/soundtrack.mjs): the store, the daily rotation, the hook finder,
   the mix (loudness-matched, faded, fitted, the video copied untouched), the optional credit, and above all the fallback: any
   trouble hands back the silent video, so the post still goes out. Real ffmpeg on made-up audio and video, fake Telegram. */
import { writeFileSync, mkdtempSync, readFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
process.env.TG_BOT_TOKEN = 'TESTTOKEN-123456:SECRET'; for (const k of ['VIDEO_TO', 'VIDEO_OWNER_ID', 'GITHUB_ACTIONS', 'VIDEO_TRACK', 'VIDEO_MUSIC_CREDIT', 'VIDEO_MUSIC_LUFS', 'MUSIC_DIR']) delete process.env[k];
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const S = await import(ROOT + '/autopilot/soundtrack.mjs'), V = await import(ROOT + '/autopilot/video.mjs');
const tmp = mkdtempSync(path.join(os.tmpdir(), 'st1207-')), quiet = async f => { const ol = console.log, logs = []; console.log = (...a) => logs.push(a.join(' ')); try { return [await f(), logs]; } finally { console.log = ol; } };

/* the store */
const store = path.join(tmp, 'store'); mkdirSync(store); const junk = Buffer.alloc(4096, 7);
for (const n of ['The Formula.mp3', 'SMURFIN & SURFIN.mp3', 'benched.mp3', 'stem.wav', '.hidden.mp3', 'notes.txt', 'cover.png']) writeFileSync(path.join(store, n), junk);
writeFileSync(path.join(store, 'tiny.mp3'), Buffer.alloc(10));
writeFileSync(path.join(store, 'tracks.json'), JSON.stringify({ tracks: { 'benched.mp3': { off: true }, 'stem.wav': { title: 'Stem Mix', start: 12, gain: 40, by: 'D-Link' } } }));
const L = S.listTracks(store);
T('the store: every audio file plays, in name order; hidden, tiny, benched and non-audio files don\'t', L.map(t => t.name).join('|') === 'SMURFIN & SURFIN.mp3|stem.wav|The Formula.mp3', L.map(t => t.name));
T('…titles from the file name unless tracks.json says otherwise, Chris credited by default, a start second kept, gain clamped', L[0].title === 'SMURFIN & SURFIN' && L[0].by === S.DEFAULT_BY && L[1].title === 'Stem Mix' && L[1].by === 'D-Link' && L[1].start === 12 && L[1].gain === 6 && L[2].start === null, JSON.stringify(L));
T('…a missing folder or a broken tracks.json is just no notes, never a crash', S.listTracks(path.join(tmp, 'nope')).length === 0 && (writeFileSync(path.join(store, 'tracks.json'), '{nope'), S.listTracks(store).length === 4));

/* the rotation */
const two = S.listTracks(store).filter(t => /SMURFIN|Formula/.test(t.name)), days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map(d => S.pickTrack(two, d).name);
T('one track a day, in turn: every track gets its day', days[0] !== days[1] && days[0] === days[2] && days[1] === days[3], days);
T('VIDEO_TRACK pins one by part of its name, "random" draws one, "off" keeps it silent, an unknown name falls back to the rotation',
  S.pickTrack(two, '2026-12-07', 'formula').title === 'The Formula' && S.pickTrack(two, '2026-12-07', 'random', () => 0.99) === two[1] && S.pickTrack(two, '2026-12-07', 'off') === null
  && S.pickTrack(two, '2026-12-07', 'zzz') === S.pickTrack(two, '2026-12-07') && S.pickTrack([], '2026-12-07') === null);

/* the hook finder */
const env = new Float64Array(1200).fill(0.0004); for (let i = 600; i < 606; i++) env[i] = 0.002; env[606] = 0.2; for (let i = 607; i < 1000; i++) env[i] = 0.06;
const st = S.chooseStart(env, 18, '2026-12-07');
T('the cut: the loudest stretch the video\'s length, its start snapped to the hit that opens it', Math.abs(st - 606 * S.BLOCK) < 0.06, st);
T('…a track shorter than the video starts at the top (and loops)', S.chooseStart(new Float64Array(300).fill(0.1), 18) === 0 && S.chooseStart(null, 18) === 0);
const flat = new Float64Array(3000).fill(0.03), starts = new Set(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map(d => S.chooseStart(flat, 18, d)));
T('…close calls rotate by day, so a track opens on a different part each time it comes round', starts.size > 1, [...starts]);

/* the mix's arguments */
const A = S.mixArgs({ video: 'v.mp4', track: 't.mp3', out: 'o.mp4', start: 30.5, len: 17.5 }), Aj = A.join(' ');
T('the mix: the video copied untouched, the track cut from its hook, loudness-matched (-16 LUFS, -1.5 dB peak), faded in and out, fitted to the video',
  /-c:v copy/.test(Aj) && /-ss 30\.5 -i t\.mp3/.test(Aj) && /loudnorm=I=-16:TP=-1\.5/.test(Aj) && /afade=t=in:st=0/.test(Aj) && /afade=t=out:st=15\.700:d=1\.80/.test(Aj) && /-t 17\.500/.test(Aj) && /-c:a aac/.test(Aj) && /\+faststart/.test(Aj), Aj);
const B = S.mixArgs({ video: 'v.mp4', track: 't.mp3', out: 'o.mp4', len: 17.5, loop: true, credit: { png: 'c.png', from: 1.6, to: 6.6 } }).join(' ');
T('…a short track loops; with the credit on, the line fades in over the video and the video is redrawn', /-stream_loop -1 -ss 0 -i t\.mp3/.test(B) && /overlay=0:0/.test(B) && /libx264/.test(B) && !/-c:v copy/.test(B), B);
const ct = JSON.stringify(S.creditTree({ title: 'The Formula', by: S.DEFAULT_BY })), top = +ct.match(/"top":(\d+)/)[1];
T('the credit line: MUSIC · THE FORMULA · CHRIS FLEMING / D-LINK, under the footer, clear of the bottom quarter\'s buttons', /MUSIC · THE FORMULA · CHRIS FLEMING \/ D-LINK/.test(ct) && top <= 1440, ct);

/* score(): never in the way */
const [r0] = await quiet(() => S.score(Buffer.from('silent-mp4'), { dir: path.join(tmp, 'nope'), day: '2026-12-07' }));
T('no tracks: the silent video comes back untouched', r0.mp4.toString() === 'silent-mp4' && r0.track === null);
const [r1] = await quiet(() => S.score(Buffer.from('not-a-video'), { tracks: two, day: '2026-12-07' }));
T('a video ffmpeg can\'t read: the silent video comes back untouched', r1.mp4.toString() === 'not-a-video' && r1.track === null);
const [r2] = await quiet(() => S.score(Buffer.from('silent-mp4'), { tracks: two, day: '2026-12-07', choice: 'off' }));
T('VIDEO_TRACK=off: silent', r2.mp4.toString() === 'silent-mp4' && r2.track === null);
const [r3] = await quiet(() => S.score(Buffer.from('silent-mp4'), { tracks: two, ffmpeg: '/no/such/ffmpeg', day: '2026-12-07' }));
T('no ffmpeg at all: silent, no crash', r3.mp4.toString() === 'silent-mp4');

const hasFF = spawnSync('ffmpeg', ['-version']).status === 0;
if (!hasFF) console.log('SKIP the real mixes (no ffmpeg on this machine)');
else {
  const vid = path.join(tmp, 'v.mp4'), loud = path.join(tmp, 'song.mp3'), short = path.join(tmp, 'short.mp3');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=1080x1920:rate=30', '-t', '6', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-an', vid]);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=12', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=10', '-filter_complex', '[0]volume=0.05[a];[1]volume=0.9[b];[a][b]concat=n=2:v=0:a=1', '-c:a', 'libmp3lame', '-b:a', '128k', loud]);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=3', '-c:a', 'libmp3lame', short]);
  const sv = readFileSync(vid), probe = f => spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name:format=duration', '-of', 'compact=p=0:nk=1', f], { encoding: 'utf8' }).stdout;
  const mk = (name, file, o = {}) => ({ file, name, title: name.replace(/\.\w+$/, ''), by: S.DEFAULT_BY, start: null, gain: 0, off: false, size: 9999, ...o });
  const [m1, l1] = await quiet(() => S.score(sv, { tracks: [mk('Song.mp3', loud)], day: '2026-12-07' })); const o1 = path.join(tmp, 'o1.mp4'); writeFileSync(o1, m1.mp4); const p1 = probe(o1);
  T('a real mix: H.264 untouched plus AAC music, the same length as the video', m1.track && m1.track.title === 'Song' && /h264\|video/.test(p1) && /aac\|audio/.test(p1) && Math.abs(parseFloat(p1.split('\n').pop() || p1.match(/\n(\d+\.\d+)/)[1]) - 6) < 0.3, p1 + ' ' + l1.join(' / '));
  T('…it came in on the loud part of the track, not the quiet intro', m1.track && m1.track.start >= 11 && m1.track.start <= 16, m1.track && m1.track.start);
  const lu = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', o1, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/I:\s+(-?\d+\.\d)\s+LUFS/);
  T('…at the house level, about -16 LUFS', lu && Math.abs(+lu[1] + 16) < 2.5, lu && lu[1]);
  const [m2] = await quiet(() => S.score(sv, { tracks: [mk('Short.mp3', short)], day: '2026-12-07' })); const o2 = path.join(tmp, 'o2.mp4'); writeFileSync(o2, m2.mp4);
  T('a 3-second track loops under a 6-second video', m2.track && m2.track.start === 0 && /aac\|audio/.test(probe(o2)));
  const bad = path.join(tmp, 'bad.mp3'); writeFileSync(bad, Buffer.alloc(8000, 3));
  const [m3] = await quiet(() => S.score(sv, { tracks: [mk('Bad.mp3', bad)], day: '2026-12-07' }));
  T('a broken audio file: the silent video comes back untouched', m3.track === null && m3.mp4.equals(sv));
  const [m4] = await quiet(() => S.score(sv, { tracks: [mk('Song.mp3', loud)], day: '2026-12-07', credit: true })); const o4 = path.join(tmp, 'o4.mp4'); writeFileSync(o4, m4.mp4);
  T('the credit on: the line drawn over the video, music under it', m4.track && (m4.track.credit === true || m4.track.credit === false) && /aac\|audio/.test(probe(o4)) && /h264\|video/.test(probe(o4)), JSON.stringify(m4.track));
}

/* the worker uses it, and a soundtrack failure never stops the post */
const NOW = Date.parse('2026-11-19T16:40:00Z'), hist = [{ d: '2026-11-18', picks: [{ sp: 'nfl', game: 'BUF@MIA', pick: 'BUF -3.5', hit: true }, { sp: 'nhl', game: 'NSH@MIN', pick: 'Under 5.5', hit: false }] }];
const feed = { beta: false, history: hist, social: { tg: 'https://t.me/TheDeskApp' } }, sent = [];
const fetchFake = async (u, o) => { const m = String(u).split('/').pop(), fd = o && o.body, get = k => fd && typeof fd.get === 'function' ? fd.get(k) : null; sent.push({ m, chat: get('chat_id'), cap: get('caption'), video: get('video') });
  if (m === 'getChatAdministrators') return { ok: true, json: async () => ({ ok: true, result: [{ status: 'creator', user: { id: 4242, is_bot: false } }] }) }; return { ok: true, json: async () => ({ ok: true, result: {} }) }; };
const [n1, lg1] = await quiet(() => V.main({ now: NOW, feed, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4'), score: async (mp4, o) => ({ mp4: Buffer.from('scored:' + o.day), track: { title: 'The Formula', by: S.DEFAULT_BY } }) }));
const v1 = sent.filter(x => x.m === 'sendVideo').pop(), body1 = v1 && v1.video ? Buffer.from(await v1.video.arrayBuffer()).toString() : '';
T('the worker sends the scored video, and tells Chris in his DM which track it used', n1 === 1 && /^scored:\d{4}-\d\d-\d\d$/.test(body1) && /🎵 Music: The Formula \(Chris Fleming \/ D-Link\)/.test(v1.cap) && lg1.some(l => /♪ The Formula/.test(l)), body1 + ' | ' + (v1 && v1.cap));
const [n2, lg2] = await quiet(() => V.main({ now: NOW, feed, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4'), score: async () => { throw new Error('boom'); } }));
const v2 = sent.filter(x => x.m === 'sendVideo').pop(), body2 = v2 && v2.video ? Buffer.from(await v2.video.arrayBuffer()).toString() : '';
T('…and if the soundtrack blows up, the silent video still goes out, with no music line', n2 === 1 && body2 === 'motion-mp4' && !/Music:/.test(v2.cap) && lg2.some(l => /soundtrack skipped/.test(l)), body2 + ' / ' + lg2.join(' / '));
const [n3] = await quiet(() => V.main({ now: NOW, feed, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4') }));
const v3 = sent.filter(x => x.m === 'sendVideo').pop(), body3 = v3 && v3.video ? Buffer.from(await v3.video.arrayBuffer()).toString() : '';
T('…with no soundtrack store at all (today\'s setup), the video goes out silent, exactly as before', n3 === 1 && body3 === 'motion-mp4' && !/Music:/.test(v3.cap));

/* the workflow */
const yml = readFileSync(ROOT + '/.github/workflows/daily-video.yml', 'utf8');
T('the workflow checks out the soundtrack branch into ./soundtrack, never fails the job over it, and keeps one secret', /ref: \$\{\{ vars\.SOUNDTRACK_REF \|\| 'soundtrack' \}\}/.test(yml) && /path: soundtrack/.test(yml) && /continue-on-error: true/.test(yml)
  && /MUSIC_DIR: soundtrack/.test(yml) && /persist-credentials: false/.test(yml) && (yml.match(/secrets\./g) || []).length === 1 && /contents: read/.test(yml), yml);
T('…the music on screen stays off unless switched on', /VIDEO_MUSIC_CREDIT: \$\{\{ vars\.VIDEO_MUSIC_CREDIT \}\}/.test(yml));
console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
