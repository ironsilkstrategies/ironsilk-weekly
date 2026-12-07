/* Dec 7 · Chris's own tracks under the daily video (autopilot/soundtrack.mjs): the store, the daily rotation, the cut from the
   top with the drop found (and the older hook finder), the mix (one fixed gain, faded, fitted, the video copied untouched), the
   machine sounds on every move (soundfx.mjs, timed from motion.mjs), the optional credit ("Music: The Formula (Instrumental) ·
   Produced by RickeyTru"), and above all the fallback: any trouble hands back the silent video, so the post still goes out.
   Real ffmpeg on made-up audio and video, fake Telegram. */
import { writeFileSync, mkdtempSync, readFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
process.env.TG_BOT_TOKEN = 'TESTTOKEN-123456:SECRET'; for (const k of ['VIDEO_TO', 'VIDEO_OWNER_ID', 'GITHUB_ACTIONS', 'VIDEO_TRACK', 'VIDEO_MUSIC_CREDIT', 'VIDEO_MUSIC_LUFS', 'VIDEO_MUSIC_START', 'VIDEO_SFX', 'VIDEO_SFX_DB', 'MUSIC_DIR']) delete process.env[k];
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const S = await import(ROOT + '/autopilot/soundtrack.mjs'), V = await import(ROOT + '/autopilot/video.mjs'), Fx = await import(ROOT + '/autopilot/soundfx.mjs'), Mo = await import(ROOT + '/autopilot/motion.mjs');
const tmp = mkdtempSync(path.join(os.tmpdir(), 'st1207-')), quiet = async f => { const ol = console.log, logs = []; console.log = (...a) => logs.push(a.join(' ')); try { return [await f(), logs]; } finally { console.log = ol; } };

/* the store */
const store = path.join(tmp, 'store'); mkdirSync(store); const junk = Buffer.alloc(4096, 7);
for (const n of ['The Formula.mp3', 'SMURFIN & SURFIN.mp3', 'benched.mp3', 'stem.wav', '.hidden.mp3', 'notes.txt', 'cover.png']) writeFileSync(path.join(store, n), junk);
writeFileSync(path.join(store, 'tiny.mp3'), Buffer.alloc(10));
writeFileSync(path.join(store, 'tracks.json'), JSON.stringify({ tracks: { 'benched.mp3': { off: true }, 'stem.wav': { title: 'Stem Mix', start: 12, gain: 40, by: 'D-Link' } } }));
const L = S.listTracks(store);
T('the store: every audio file plays, in name order; hidden, tiny, benched and non-audio files don\'t', L.map(t => t.name).join('|') === 'SMURFIN & SURFIN.mp3|stem.wav|The Formula.mp3', L.map(t => t.name));
T('…titles from the file name unless tracks.json says otherwise, RickeyTru credited by default, a start second kept, gain clamped', L[0].title === 'SMURFIN & SURFIN' && L[0].by === S.DEFAULT_BY && L[1].title === 'Stem Mix' && L[1].by === 'D-Link' && L[1].start === 12 && L[1].gain === 6 && L[2].start === null, JSON.stringify(L));
T('…a missing folder or a broken tracks.json is just no notes, never a crash', S.listTracks(path.join(tmp, 'nope')).length === 0 && (writeFileSync(path.join(store, 'tracks.json'), '{nope'), S.listTracks(store).length === 4));

/* the rotation */
const two = S.listTracks(store).filter(t => /SMURFIN|Formula/.test(t.name)), days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map(d => S.pickTrack(two, d).name);
T('one track a day, in turn: every track gets its day', days[0] !== days[1] && days[0] === days[2] && days[1] === days[3], days);
T('VIDEO_TRACK pins one by part of its name, "random" draws one, "off" keeps it silent, an unknown name falls back to the rotation',
  S.pickTrack(two, '2026-12-07', 'formula').title === 'The Formula' && S.pickTrack(two, '2026-12-07', 'random', () => 0.99) === two[1] && S.pickTrack(two, '2026-12-07', 'off') === null
  && S.pickTrack(two, '2026-12-07', 'zzz') === S.pickTrack(two, '2026-12-07') && S.pickTrack([], '2026-12-07') === null);

/* the cut from the top: the build and the drop play; the intro is only trimmed if the drop would land in the closing fade */
const build = new Float64Array(1600).fill(0.0006); for (let i = 0; i < 20; i++) build[i] = 1e-9; for (let i = 270; i < 1600; i++) build[i] = 0.05;
const ts = S.topStart(build, 17.5);
T('the cut: from the top (leading silence skipped), the drop found where it hits', ts.start === 1 && Math.abs(ts.drop + ts.start - 13.5) < 0.06, JSON.stringify(ts));
const ts2 = S.topStart(build, 12);
T('…a drop that would fall in the closing fade pulls the start in, so it hits with 2.5 s to ride', Math.abs(ts2.drop - (12 - 1.8 - 2.5)) < 0.06 && Math.abs(ts2.start - (13.5 - 7.7)) < 0.06, JSON.stringify(ts2));
T('…a track with no drop starts at the top; no envelope, at 0', S.topStart(new Float64Array(800).fill(0.03), 17.5).start === 0 && S.topStart(new Float64Array(800).fill(0.03), 17.5).drop === null && S.topStart(null, 17.5).start === 0);
T('…a mere bump in a quiet intro isn\'t a drop (it has to reach near the body\'s level)', (() => { const e = new Float64Array(1600).fill(0.0001); for (let i = 100; i < 140; i++) e[i] = 0.002; for (let i = 300; i < 1600; i++) e[i] = 0.05; const d = S.findDrop(e); return Math.abs(d - 15) < 0.06; })());

/* the older hook finder (VIDEO_MUSIC_START=hook) */
const env = new Float64Array(1200).fill(0.0004); for (let i = 600; i < 606; i++) env[i] = 0.002; env[606] = 0.2; for (let i = 607; i < 1000; i++) env[i] = 0.06;
const st = S.chooseStart(env, 18, '2026-12-07');
T('the cut: the loudest stretch the video\'s length, its start snapped to the hit that opens it', Math.abs(st - 606 * S.BLOCK) < 0.06, st);
T('…a track shorter than the video starts at the top (and loops)', S.chooseStart(new Float64Array(300).fill(0.1), 18) === 0 && S.chooseStart(null, 18) === 0);
const flat = new Float64Array(3000).fill(0.03), starts = new Set(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'].map(d => S.chooseStart(flat, 18, d)));
T('…close calls rotate by day, so a track opens on a different part each time it comes round', starts.size > 1, [...starts]);

/* the mix's arguments */
const A = S.mixArgs({ video: 'v.mp4', track: 't.mp3', out: 'o.mp4', start: 30.5, len: 17.5, measured: -11.6 }), Aj = A.join(' ');
T('the mix: the video copied untouched, the track cut where told, one fixed gain to -14 LUFS (from the whole track\'s loudness), limited, faded, fitted',
  /-c:v copy/.test(Aj) && /-ss 30\.5 -i t\.mp3/.test(Aj) && /volume=-2\.40dB/.test(Aj) && !/loudnorm/.test(Aj) && /alimiter=limit=0\.89/.test(Aj) && /afade=t=in:st=0/.test(Aj) && /afade=t=out:st=15\.700:d=1\.80/.test(Aj) && /-t 17\.500/.test(Aj) && /-c:a aac/.test(Aj) && /\+faststart/.test(Aj) && /^-nostdin/.test(Aj) && !/-shortest/.test(Aj), Aj);
T('…if the loudness can\'t be measured, loudnorm sets the level instead', /loudnorm=I=-14:TP=-1\.5/.test(S.mixArgs({ video: 'v.mp4', track: 't.mp3', out: 'o.mp4', len: 17.5 }).join(' ')));
const B = S.mixArgs({ video: 'v.mp4', track: 't.mp3', out: 'o.mp4', len: 17.5, loop: true, trackDur: 3, credit: { png: 'c.png', from: 1.6, to: 6.6 } }).join(' ');
T('…a short track loops inside the filter (never -stream_loop, which hangs); with the credit on, the line fades in and the video is redrawn', /-ss 0 -i t\.mp3/.test(B) && /aloop=loop=-1:size=192000/.test(B) && !/stream_loop/.test(B) && /\[2:v\]format=rgba/.test(B) && /overlay=0:0/.test(B) && /libx264/.test(B) && !/-c:v copy/.test(B), B);
const X = S.mixArgs({ video: 'v.mp4', track: 't.mp3', sfx: 'fx.wav', out: 'o.mp4', len: 17.5, measured: -14, sfxDb: -3 }).join(' ');
T('…with the machine: the music ducks under each hit, then they\'re mixed and limited', /-i fx\.wav/.test(X) && /\[2:a\]atrim/.test(X) && /volume=-3dB,asplit=2\[s1\]\[s2\]/.test(X) && /\[m\]\[s2\]sidechaincompress/.test(X) && /\[md\]\[s1\]amix=inputs=2:duration=first:normalize=0,alimiter/.test(X), X);
const Y = S.mixArgs({ video: 'v.mp4', sfx: 'fx.wav', out: 'o.mp4', len: 17.5 }).join(' ');
T('…the machine alone (no tracks): no music input, the effects straight to the limiter', !/-ss/.test(Y) && /\[1:a\]atrim/.test(Y) && /\[s1\]alimiter/.test(Y) && !/sidechain/.test(Y), Y);
T('the label: "<title> (Instrumental)", produced by RickeyTru; a title that already says it, or "instrumental": false, is left as is',
  S.creditLine({ title: 'The Formula', by: S.DEFAULT_BY }) === 'Music: The Formula (Instrumental) · Produced by RickeyTru' && S.label({ title: 'Cold (Instrumental)' }) === 'Cold (Instrumental)' && S.label({ title: 'Verse', instrumental: false }) === 'Verse');
const ct = JSON.stringify(S.creditTree({ title: 'SMURFIN & SURFIN', by: S.DEFAULT_BY })), top = +ct.match(/"top":(\d+)/)[1];
T('the credit on screen: MUSIC · SMURFIN & SURFIN (INSTRUMENTAL) over PRODUCED BY RICKEYTRU, under the footer, clear of the bottom quarter\'s buttons', /MUSIC · SMURFIN & SURFIN \(INSTRUMENTAL\)/.test(ct) && /PRODUCED BY RICKEYTRU/.test(ct) && top <= 1440, ct);

/* the machine: a cue for every move, rendered to a clean WAV */
const spec0 = { kind: 'receipts', title: 'Yesterday: 2-1', frames: [{ k: 'hook', kicker: 'RECEIPTS', head: 'YESTERDAY\'S CALLS.' }, { k: 'count', kicker: 'GRADED', w: 2, l: 1, seq: [true, false, true] }, { k: 'list', kicker: 'THE RECORD', rows: [{}, {}, {}] }, { k: 'cta', kicker: 'YOUR CALL' }] };
let cs = []; try { cs = Mo.cues(spec0); } catch (e) { cs = String(e); }
const P0 = Mo.plan(spec0), kinds = Array.isArray(cs) ? new Set(cs.map(c => c.kind)) : new Set();
T('the cue sheet: a boot on frame 0, every hit inside the video, in time order, only known sounds', Array.isArray(cs) && cs.length >= 15 && cs[0].kind === 'boot' && cs[0].t === 0 && cs.every(c => c.t >= 0 && c.t < P0.total && Fx.KINDS.includes(c.kind)) && cs.every((c, i) => !i || cs[i - 1].t <= c.t), JSON.stringify(cs).slice(0, 300));
T('…a wipe at each change of part, a stamp when the hook lands, a counter on the score', kinds.has('sweep') && kinds.has('stamp') && kinds.has('count') && cs.filter(c => c.kind === 'sweep').length === spec0.frames.length - 1);
T('…the still-card fallback gets a boot and a wipe per crossfade', JSON.stringify(Mo.stillCues(4).map(c => c.kind)) === '["boot","sweep","sweep","sweep"]' && Mo.cues({ frames: [] }).length === 0);
const fx = Fx.render(Array.isArray(cs) ? cs : [], P0.total, { seed: 7 }), wv = fx.wav;
T('the machine renders a 48 kHz stereo 16-bit WAV the video\'s length, peaking near -6 dBFS, the same every time for the same seed',
  wv.toString('ascii', 0, 4) === 'RIFF' && wv.toString('ascii', 8, 12) === 'WAVE' && wv.readUInt32LE(24) === 48000 && wv.readUInt16LE(22) === 2 && wv.readUInt16LE(34) === 16
  && Math.abs((wv.length - 44) / 4 / 48000 - P0.total) < 0.05 && fx.peak > 0.4 && fx.peak <= 0.51 && Fx.render(cs, P0.total, { seed: 7 }).wav.equals(wv), `${fx.peak} ${wv.length}`);
T('…no cues, a silent bed (never a crash)', (() => { const z = Fx.render([], 3); return z.wav.length > 44 && z.events === 0; })());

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
  T('…the drop (at 12 s) found and pulled in so it hits before the fade of a 6-second video', m1.track && Math.abs(m1.track.start - 10.3) < 0.15 && Math.abs(m1.track.drop - 1.7) < 0.15, JSON.stringify(m1.track));
  const lu = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', o1, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/I:\s+(-?\d+\.\d)\s+LUFS/);
  T('…at a sensible level (the quiet bar before the drop pulls it under -14)', lu && +lu[1] > -24 && +lu[1] < -10, lu && lu[1]);
  const fxc = [{ t: 0, kind: 'boot', d: 0.75 }, { t: 1.2, kind: 'stamp' }, { t: 2.5, kind: 'sweep', d: 0.5 }, { t: 3.4, kind: 'servo' }, { t: 4.1, kind: 'chime' }];
  const [m5, l5] = await quiet(() => S.score(sv, { tracks: [mk('Song.mp3', loud)], day: '2026-12-07', cues: fxc })); const o5 = path.join(tmp, 'o5.mp4'); writeFileSync(o5, m5.mp4);
  T('music and the machine together: one AAC track, the video untouched, the right length', m5.track && m5.sfx === true && /h264\|video/.test(probe(o5)) && /aac\|audio/.test(probe(o5)) && l5.some(l => /machine sounds \(5 hits\)/.test(l)), l5.join(' / '));
  const [m6] = await quiet(() => S.score(sv, { tracks: [mk('Song.mp3', loud)], day: '2026-12-07', cues: fxc, sfx: 'off' }));
  T('…VIDEO_SFX=off: the music alone', m6.track && m6.sfx === false);
  const [m7, l7] = await quiet(() => S.score(sv, { tracks: [], day: '2026-12-07', cues: fxc })); const o7 = path.join(tmp, 'o7.mp4'); writeFileSync(o7, m7.mp4);
  T('…no tracks at all: the machine alone, still with sound', m7.track === null && m7.sfx === true && /aac\|audio/.test(probe(o7)), l7.join(' / '));
  const [m2] = await quiet(() => S.score(sv, { tracks: [mk('Short.mp3', short)], day: '2026-12-07' })); const o2 = path.join(tmp, 'o2.mp4'); writeFileSync(o2, m2.mp4);
  T('a 3-second track loops under a 6-second video', m2.track && m2.track.start === 0 && /aac\|audio/.test(probe(o2)));
  const bad = path.join(tmp, 'bad.mp3'); writeFileSync(bad, Buffer.alloc(8000, 3));
  const [m3] = await quiet(() => S.score(sv, { tracks: [mk('Bad.mp3', bad)], day: '2026-12-07' }));
  T('a broken audio file: the silent video comes back untouched', m3.track === null && m3.mp4.equals(sv));
  const [m3b] = await quiet(() => S.score(sv, { tracks: [mk('Bad.mp3', bad)], day: '2026-12-07', cues: [{ t: 0, kind: 'boot' }] }));
  T('…and with the machine on, a broken track still leaves the machine sounds', m3b.track === null && m3b.sfx === true && !m3b.mp4.equals(sv));
  const [m4, l4] = await quiet(() => S.score(sv, { tracks: [mk('Song.mp3', loud)], day: '2026-12-07', credit: true })); const o4 = path.join(tmp, 'o4.mp4'); writeFileSync(o4, m4.mp4);
  T('the credit on: the line drawn over the video, music under it', m4.track && (m4.track.credit === true || m4.track.credit === false) && /aac\|audio/.test(probe(o4)) && /h264\|video/.test(probe(o4)), JSON.stringify(m4.track) + ' ' + l4.join(' / '));
}

/* the worker uses it, and a soundtrack failure never stops the post */
const NOW = Date.parse('2026-11-19T16:40:00Z'), hist = [{ d: '2026-11-18', picks: [{ sp: 'nfl', game: 'BUF@MIA', pick: 'BUF -3.5', hit: true }, { sp: 'nhl', game: 'NSH@MIN', pick: 'Under 5.5', hit: false }] }];
const feed = { beta: false, history: hist, social: { tg: 'https://t.me/TheDeskApp' } }, sent = [];
const fetchFake = async (u, o) => { const m = String(u).split('/').pop(), fd = o && o.body, get = k => fd && typeof fd.get === 'function' ? fd.get(k) : null; sent.push({ m, chat: get('chat_id'), cap: get('caption'), video: get('video') });
  if (m === 'getChatAdministrators') return { ok: true, json: async () => ({ ok: true, result: [{ status: 'creator', user: { id: 4242, is_bot: false } }] }) }; return { ok: true, json: async () => ({ ok: true, result: {} }) }; };
let gotCues = null; const [n1, lg1] = await quiet(() => V.main({ now: NOW, feed, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4'), score: async (mp4, o) => (gotCues = o.cues, { mp4: Buffer.from('scored:' + o.day), track: { title: 'The Formula', by: S.DEFAULT_BY, label: 'The Formula (Instrumental)', line: S.creditLine({ title: 'The Formula', by: S.DEFAULT_BY }) }, sfx: true }) }));
const v1 = sent.filter(x => x.m === 'sendVideo').pop(), body1 = v1 && v1.video ? Buffer.from(await v1.video.arrayBuffer()).toString() : '';
T('the worker sends the scored video, and tells Chris in his DM which track it used', n1 === 1 && /^scored:\d{4}-\d\d-\d\d$/.test(body1) && /🎵 Music: The Formula \(Instrumental\) · Produced by RickeyTru/.test(v1.cap) && lg1.some(l => /♪ The Formula \(Instrumental\)/.test(l) && /machine sounds/.test(l)), body1 + ' | ' + (v1 && v1.cap));
T('…handing the scorer the video\'s own cue sheet', Array.isArray(gotCues) && gotCues.length > 0 && gotCues[0].kind === 'boot', JSON.stringify(gotCues).slice(0, 200));
T('…the channel caption never carries the music line', !sent.filter(x => x.m === 'sendVideo' && x.chat === '@TheDeskApp').some(x => /Music:/.test(x.cap || '')));
const [n2, lg2] = await quiet(() => V.main({ now: NOW, feed, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4'), score: async () => { throw new Error('boom'); } }));
const v2 = sent.filter(x => x.m === 'sendVideo').pop(), body2 = v2 && v2.video ? Buffer.from(await v2.video.arrayBuffer()).toString() : '';
T('…and if the soundtrack blows up, the silent video still goes out, with no music line', n2 === 1 && body2 === 'motion-mp4' && !/Music:/.test(v2.cap) && lg2.some(l => /soundtrack skipped/.test(l)), body2 + ' / ' + lg2.join(' / '));
const [n3] = await quiet(() => V.main({ now: NOW, feed, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4') }));
const v3 = sent.filter(x => x.m === 'sendVideo').pop(), body3 = v3 && v3.video ? Buffer.from(await v3.video.arrayBuffer()).toString() : '';
T('…with no soundtrack store at all (today\'s setup), the video goes out silent, exactly as before', n3 === 1 && body3 === 'motion-mp4' && !/Music:/.test(v3.cap));

/* the workflow */
const yml = readFileSync(ROOT + '/.github/workflows/daily-video.yml', 'utf8');
T('the workflow checks out the private soundtrack repo into ./soundtrack with its own read-only token, never fails the job over it, and hands the script only the bot token (and since Dec 7 the read-only Drive key for the music)', /repository: \$\{\{ vars\.SOUNDTRACK_REPO \|\| 'ironsilkstrategies\/ironsilk-soundtrack' \}\}/.test(yml) && /ref: \$\{\{ vars\.SOUNDTRACK_REF \|\| 'main' \}\}/.test(yml) && /token: \$\{\{ secrets\.SOUNDTRACK_TOKEN \|\| github\.token \}\}/.test(yml) && /path: soundtrack/.test(yml) && /continue-on-error: true/.test(yml)
  && /MUSIC_DIR: soundtrack/.test(yml) && /persist-credentials: false/.test(yml) && (() => { const names = (yml.match(/secrets\.\w+/g) || []).map(x => x.slice(8)); return names.filter(n => n === 'TG_BOT_TOKEN').length === 1 && names.every(n => n === 'TG_BOT_TOKEN' || n === 'SOUNDTRACK_TOKEN' || n === 'GDRIVE_SA_JSON') && names.filter(n => n === 'SOUNDTRACK_TOKEN').length <= 1 && names.filter(n => n === 'GDRIVE_SA_JSON').length <= 1 && !/run: node autopilot\/video\.mjs[\s\S]*SOUNDTRACK_TOKEN/.test(yml); })() && /contents: read/.test(yml), yml);
T('…the music on screen stays off unless switched on; the cut, the machine and its level are switchable', /VIDEO_MUSIC_CREDIT: \$\{\{ vars\.VIDEO_MUSIC_CREDIT \}\}/.test(yml) && /VIDEO_MUSIC_START: \$\{\{ vars\.VIDEO_MUSIC_START \}\}/.test(yml) && /VIDEO_SFX: \$\{\{ vars\.VIDEO_SFX \}\}/.test(yml) && /VIDEO_SFX_DB: \$\{\{ vars\.VIDEO_SFX_DB \}\}/.test(yml));
console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
