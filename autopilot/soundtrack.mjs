/* ═══ THE DAILY VIDEO · CHRIS'S SOUNDTRACK (Dec 7) ═══════════════════════════════════════════════════════════════════
   Dec 7, Chris: "How can I upload some mp3s of my original compositions and have … the worker that creates the videos for
   thedesk promo … use them as background music". So the daily video stops being silent and gets scored with his own tracks:
     · the tracks live in their own PRIVATE repo, never in this public one (Chris's pick): ironsilkstrategies/ironsilk-soundtrack,
       checked out by the Daily video workflow into ./soundtrack with a read-only token (secrets.SOUNDTRACK_TOKEN, on that step
       alone; vars.SOUNDTRACK_REPO / SOUNDTRACK_REF repoint it). Any .mp3 .m4a .aac .wav .flac .ogg dropped there plays;
       tracks.json beside them is optional (a title, a start second, a gain, "off": true to bench one)
     · rotation: one track a day, in turn by file name (day 1 the first, day 2 the next…), so every track gets its day.
       VIDEO_TRACK=<part of a file name> pins one, VIDEO_TRACK=random draws one, VIDEO_TRACK=off keeps the video silent
     · the cut (Dec 7, Chris: "use the beginning of the tracks so they can have the drops"): from the top, so the build and
       the drop play. Leading silence is skipped, and the first drop is found (the first second that jumps 8 dB over the 4 s
       before it); if it would land in the closing fade, just enough of the intro is cut that it hits with 2.5 s of the video
       left to ride. VIDEO_MUSIC_START=hook brings back the older cut (the loudest stretch, snapped to a hit, rotating by day);
       a number of seconds starts there; tracks.json's "start" pins one track
     · the mix: one fixed gain per track, from the loudness of the whole track (-14 LUFS, where TikTok, Reels and Shorts play; VIDEO_MUSIC_LUFS), so every track
       sits at the same level and the build stays quiet and the drop still hits (a limiter keeps the peaks under -1 dB);
       a click-free start, a 1.8 s fade out on the last frame, cut to the video's exact length (a short track loops, inside the filter)
     · the machine (Dec 7, Chris: "futuristic sound fx for how the video is transitioning moving parts like a machine or
       robot"): soundfx.mjs synthesises a hit for every move (boot, ratchets, servos, slides, stamps, counters, wipes), timed
       from motion.mjs's own cue sheet; the music ducks a few dB under each hit. VIDEO_SFX=off drops them, VIDEO_SFX_DB
       moves them (-12..+6 dB). With no tracks at all the video still gets the machine sounds
     · optional on-screen credit ("MUSIC · THE FORMULA (INSTRUMENTAL)" over "PRODUCED BY RICKEYTRU", VIDEO_MUSIC_CREDIT=on), off by default
     · never in the way: anything that goes wrong (no store, no ffmpeg, a bad file, a check on the result) hands back the
       silent video untouched, so the post still goes out (music and machine → music alone → machine alone → silent).
       score() never throws. */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import * as Fx from './soundfx.mjs';
import * as Dr from './drive.mjs';   /* Dec 7 · the tracks straight from Chris's Drive folder (drive.mjs), ahead of the branch */
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const log = (...a) => console.log('[soundtrack]', ...a);
export const AUDIO = /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i;
export const DEFAULT_BY = 'RickeyTru';   /* Dec 7, Chris: "it'll always be produced by RickeyTru" */
/* Dec 7, Chris: "the title should be followed with 'instrumental'": The Formula → "The Formula (Instrumental)" ("instrumental": false in tracks.json skips it) */
export const label = t => { const ti = String(t.title || '').trim(); return t.instrumental === false || /instrumental/i.test(ti) ? ti : `${ti} (Instrumental)`; };
export const creditLine = t => `Music: ${label(t)} · Produced by ${t.by || DEFAULT_BY}`;
export const W = 1080, H = 1920;

/* ── the store: every audio file in the folder, with tracks.json's notes on top ── */
export function musicDir(env = process.env) { return path.resolve(env.MUSIC_DIR || path.join(ROOT, 'soundtrack')); }
const noteOf = man => ({ notes: (man && typeof man.tracks === 'object' && man.tracks) || {}, by: man && typeof man.by === 'string' && man.by.trim() ? man.by.trim() : DEFAULT_BY });
function dress(n, base, N) { const o = N.notes[n] && typeof N.notes[n] === 'object' ? N.notes[n] : {};
  return { ...base, name: n, title: String(o.title || n.replace(AUDIO, '')).trim(), by: String(o.by || N.by).trim(), instrumental: o.instrumental !== false,
    start: Number.isFinite(o.start) ? Math.max(0, o.start) : null, gain: Number.isFinite(o.gain) ? Math.max(-12, Math.min(6, o.gain)) : 0, off: o.off === true }; }
const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
export function listTracks(dir) {
  let names; try { names = readdirSync(dir); } catch (e) { return []; }
  let man = {}; try { man = JSON.parse(readFileSync(path.join(dir, 'tracks.json'), 'utf8')) || {}; } catch (e) { man = {}; }
  const N = noteOf(man);
  return names.filter(n => AUDIO.test(n) && !n.startsWith('.')).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
    .map(n => { let size = 0; try { size = statSync(path.join(dir, n)).size; } catch (e) {} return dress(n, { file: path.join(dir, n), size, added: 0, source: 'branch' }, N); })
    .filter(t => !t.off && t.size > 1024); }
/* Dec 7 · the whole store: Chris's Drive folder first (drive.mjs; brought down only when a track is the one playing), then any
   track on the soundtrack branch that the folder doesn't have. Same names, same notes (a tracks.json in the folder works too). */
export async function storeTracks(opt = {}) { const env = opt.env || process.env;
  const local = listTracks(opt.dir || musicDir(env)); let remote = [];
  try { remote = await (opt.drive || Dr.tracks)({ env, fetch: opt.fetch }) || []; } catch (e) { remote = []; }
  const N = noteOf(remote.notes || null), seen = new Set();
  const fromDrive = remote.map(r => { seen.add(r.name.toLowerCase()); return dress(r.name, { file: null, fetch: r.fetch, size: r.size, added: r.added || 0, source: 'drive', id: r.id }, N); }).filter(t => !t.off);
  return [...fromDrive, ...local.filter(t => !seen.has(t.name.toLowerCase()))].sort(byName); }

/* ── the rotation: one a day, in turn ── */
export const dayNumber = day => { const m = String(day || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : 0; };
/* Dec 7, Chris: "the videos the worker delivers to Facebook etc all used the same instrumental today instead of going one by one thru
   them". A video that hands in its place in the day's line (seq: 0, 1, 2…) gets the next track in the turn; a new track still premieres
   on the day's first video. The daily video takes seq 'daily' (half the shelf away). No seq: one track for the day, as before. */
export function pickTrack(tracks, day, choice = '', rnd = Math.random, seq) {
  if (!tracks || !tracks.length) return null; const c = String(choice || '').trim().toLowerCase();
  if (/^(off|none|silent|no|false|0)$/.test(c)) return null;
  if (c === 'random') return tracks[Math.floor(rnd() * tracks.length) % tracks.length];
  if (c) { const hit = tracks.find(t => t.name.toLowerCase().includes(c) || t.title.toLowerCase().includes(c)); if (hit) return hit; }
  /* Dec 7 · a new track gets its premiere: dropped in the folder today or yesterday (Chicago), the newest one plays, then it joins the turn */
  const fresh = newest(tracks, day); const L = tracks.length, n = dayNumber(day), at = k => tracks[(((n + k) % L) + L) % L];
  if (seq === 'daily') return at(Math.floor(L / 2) || 0);
  if (Number.isFinite(seq) && seq >= 0) { if (fresh && seq === 0) return fresh; return at(fresh ? seq - 1 : seq); }
  if (fresh) return fresh; return at(0); }
const ctDay = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
export function newest(tracks, day) { const d = dayNumber(day); if (!d) return null;
  const f = (tracks || []).filter(t => t.added > 0 && (dn => dn <= d && d - dn <= 1)(dayNumber(ctDay(t.added)))).sort((a, b) => b.added - a.added);
  return f[0] || null; }
export const isPremiere = (t, day) => !!(t && newest([t], day));

/* ── ffmpeg helpers ── */
const FF = env => env.FFMPEG_PATH || 'ffmpeg';
export const parseDuration = s => { const m = String(s || '').match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };
export function probe(file, ff) { const r = spawnSync(ff, ['-hide_banner', '-i', file], { encoding: 'utf8', timeout: 30000 }); const s = String(r.stderr || '');
  return { dur: parseDuration(s), audio: /Stream #\S+.*Audio:/.test(s), video: /Stream #\S+.*Video:/.test(s) }; }

/* the energy envelope: the track decoded to mono 8 kHz, its energy in 50 ms blocks */
export const BLOCK = 0.05;
export function envelope(file, ff, sec = 600) { const r = spawnSync(ff, ['-hide_banner', '-loglevel', 'error', '-t', String(sec), '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', 'pipe:1'],
    { maxBuffer: 64 * 1024 * 1024, timeout: 60000 }); if (r.status !== 0 || !r.stdout || r.stdout.length < 16000) return null;
  const b = r.stdout, per = Math.round(8000 * BLOCK), n = Math.floor(b.length / 2 / per), e = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < per; j++) { const v = b.readInt16LE((i * per + j) * 2) / 32768; s += v * v; } e[i] = s / per; }
  return e; }

/* the cut: the loudest stretch the video's length, its start snapped to the nearest hit; close calls rotate by day */
export function chooseStart(e, len, day = '', block = BLOCK) {
  if (!e || !e.length) return 0; const total = e.length * block; if (total <= len + 1) return 0;
  const w = Math.max(1, Math.round(len / block)), pre = new Float64Array(e.length + 1); for (let i = 0; i < e.length; i++) pre[i + 1] = pre[i] + e[i];
  const db = x => 10 * Math.log10(x + 1e-10), step = Math.round(0.5 / block), lastStart = e.length - w - Math.round(1 / block), cand = [];
  const sec = Math.max(1, Math.round(1 / block)), dip = i => { let lo = Infinity; for (let k = i; k + sec <= i + w; k += step) lo = Math.min(lo, (pre[k + sec] - pre[k]) / sec); return db(lo); };
  for (let i = 0; i <= lastStart; i += step) { const s = db((pre[i + w] - pre[i]) / w); cand.push({ i, s, ok: dip(i) >= s - 12 }); }   /* ok: no dead second inside it (a break, a quiet tail) */
  if (!cand.length) return 0; const live = cand.filter(c => c.ok); if (live.length) cand.splice(0, cand.length, ...live); cand.sort((a, b) => b.s - a.s);
  const best = cand[0].s, pool = []; for (const c of cand) { if (c.s < best - 1.5) break; if (pool.every(p => Math.abs(p.i - c.i) * block >= 4)) pool.push(c); if (pool.length >= 4) break; }
  let i0 = pool[((dayNumber(day) % pool.length) + pool.length) % pool.length].i;
  const r = Math.round(0.4 / block); let bi = i0, bf = -Infinity;   /* the onset: the biggest jump in energy within ±0.4 s */
  for (let i = Math.max(1, i0 - r); i <= Math.min(lastStart, i0 + r); i++) { const f = db(e[i]) - db(e[i - 1]); if (f > bf) { bf = f; bi = i; } }
  return Math.max(0, +(bi * block).toFixed(2)); }

/* the cut from the top: skip the leading silence, find the first drop, and only trim the intro if the drop would fall in the fade */
export function findDrop(e, block = BLOCK, from = 0) {
  if (!e || e.length < 4 / block) return null; const db = x => 10 * Math.log10(x + 1e-10), sec = Math.round(1 / block), back = Math.round(4 / block);
  const pre = new Float64Array(e.length + 1); for (let i = 0; i < e.length; i++) pre[i + 1] = pre[i] + e[i];
  const win = (i, n) => db((pre[Math.min(e.length, i + n)] - pre[i]) / Math.max(1, Math.min(n, e.length - i)));
  const all = []; for (let i = 0; i + sec <= e.length; i += sec) all.push(win(i, sec)); all.sort((a, b) => a - b);
  const body = all[Math.floor(all.length * 0.75)];   /* how loud the track's body runs: a drop reaches near it */
  for (let i = Math.max(back, Math.round(from / block)); i + sec <= e.length; i++) {
    const after = win(i, sec), before = win(i - back, back);
    if (after >= before + 8 && after >= body - 6) { let bk = i, bf = -Infinity;   /* snap to the hit itself: the biggest jump inside that second */
      for (let k = Math.max(1, i - 2); k <= Math.min(e.length - 1, i + sec); k++) { const f = db(e[k]) - db(e[k - 1]); if (f > bf) { bf = f; bk = k; } }
      return +(bk * block).toFixed(2); } }
  return null; }
export function topStart(e, len, block = BLOCK, opt = {}) {
  const fade = opt.fadeOut ?? 1.8, ride = opt.ride ?? 2.5; if (!e || !e.length) return { start: 0, drop: null };
  const db = x => 10 * Math.log10(x + 1e-10); let peak = -Infinity; for (const v of e) peak = Math.max(peak, db(v));
  let lead = 0; while (lead < e.length - 1 && db(e[lead]) < peak - 40) lead++; const s0 = +(lead * block).toFixed(2);
  const drop = findDrop(e, block, s0); if (drop == null) return { start: s0, drop: null };
  const latest = Math.max(0, len - fade - ride);   /* the drop should hit by here */
  const start = drop - s0 > latest ? +(drop - latest).toFixed(2) : s0;
  return { start, drop: +(drop - start).toFixed(2) }; }

/* the gain: the whole track's loudness, measured once, so one fixed gain sets its level without flattening the build */
export function loudness(file, ff) { const r = spawnSync(ff, ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { encoding: 'utf8', timeout: 90000 });
  const m = /"input_i"\s*:\s*"(-?[\d.]+|-inf)"/.exec(String(r.stderr || '')); const v = m ? +m[1] : NaN; return Number.isFinite(v) && v > -60 ? v : null; }

/* the mix: video copied as is (or redrawn with the credit laid over), the track cut, matched, faded and fitted to the video */
export function mixArgs({ video, track = null, sfx = null, out, start = 0, len, lufs = -14, gain = 0, measured = null, sfxDb = 0, credit = null, loop = false, trackDur = 0, fadeIn = 0.04, fadeOut = 1.8 }) {
  const L = Math.max(1, +len), fo = Math.min(fadeOut, L / 3), fi = Math.min(fadeIn, L / 4), a = ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', '-i', video]; let n = 1, ti = -1, si = -1, ci = -1;
  if (track) { a.push('-ss', String(loop ? 0 : start), '-i', track); ti = n++; }   /* a short track loops in the filter (aloop): ffmpeg 6's -stream_loop hangs here */
  if (sfx) { a.push('-i', sfx); si = n++; }
  if (credit) { a.push('-loop', '1', '-framerate', '30', '-t', L.toFixed(2), '-i', credit.png); ci = n++; }
  const f = [], st = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
  if (ti >= 0) f.push(`[${ti}:a]${loop ? `aresample=48000,aloop=loop=-1:size=${Math.ceil((Math.max(1, +trackDur || L) + 1) * 48000)},` : ''}atrim=0:${L.toFixed(3)},asetpts=PTS-STARTPTS,`
    + (measured != null ? `volume=${(lufs - measured + gain).toFixed(2)}dB,` : `loudnorm=I=${lufs}:TP=-1.5:LRA=11,volume=${gain}dB,`)
    + `${st},afade=t=in:st=0:d=${fi.toFixed(2)},afade=t=out:st=${(L - fo).toFixed(3)}:d=${fo.toFixed(2)}[m]`);
  if (si >= 0) f.push(`[${si}:a]atrim=0:${L.toFixed(3)},asetpts=PTS-STARTPTS,${st},volume=${sfxDb}dB${ti >= 0 ? ',asplit=2[s1][s2]' : '[s1]'}`);
  const lim = 'alimiter=limit=0.89:attack=4:release=60:level=0,apad[a]';
  if (ti >= 0 && si >= 0) f.push('[m][s2]sidechaincompress=threshold=0.05:ratio=3.5:attack=4:release=220:knee=4[md]', `[md][s1]amix=inputs=2:duration=first:normalize=0,${lim}`);
  else f.push(`[${ti >= 0 ? 'm' : 's1'}]${lim}`);
  if (credit) { const s = credit.from, e = credit.to;
    f.push(`[${ci}:v]format=rgba,fade=t=in:st=${s}:d=0.5:alpha=1,fade=t=out:st=${(e - 0.6).toFixed(2)}:d=0.6:alpha=1[cr]`, `[0:v][cr]overlay=0:0:enable='between(t,${s},${e})',format=yuv420p[v]`);
    a.push('-filter_complex', f.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-r', '30'); }
  else a.push('-filter_complex', f.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy');
  a.push('-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-t', L.toFixed(3), '-movflags', '+faststart', out); return a; }   /* -t, never -shortest: with a seek into the track it drops the audio */

/* the credit: a clear 1080×1920 sheet with one felt-and-brass tag just under the "21+ · FOR ENTERTAINMENT" footer, set in the
   public app's own type (Big Shoulders + Libre Franklin, from look.mjs) so it reads as part of the slip, not a sticker on top */
const FOIL_TEXT = 'linear-gradient(100deg, #B8862B 0%, #F2D067 30%, #FFF2BD 46%, #F2D067 62%, #C4932A 100%)';
export function creditTree(track) { const h = (type, style, ...c) => ({ type, props: { style: { display: 'flex', ...style }, children: c.flat().filter(Boolean) } });
  const one = `MUSIC · ${label(track).toUpperCase()}`.slice(0, 46), two = `PRODUCED BY ${String(track.by || DEFAULT_BY).toUpperCase()}`.slice(0, 46);
  return h('div', { width: W, height: H, position: 'relative' },
    h('div', { position: 'absolute', left: 84, top: 1440, alignItems: 'center', gap: 16, padding: '12px 26px 12px 14px', borderRadius: 40,
      background: 'rgba(6,25,15,0.88)', border: '2px solid rgba(196,147,42,0.7)' },
      h('div', { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundImage: FOIL_TEXT, borderBottom: '3px solid #8F6A1C' },
        h('div', { width: 12, height: 12, borderRadius: 6, background: '#15130F' })),
      h('div', { flexDirection: 'column', gap: 2 },
        h('div', { fontFamily: 'Franklin', fontWeight: 800, fontSize: 22, letterSpacing: 2, color: '#F3EEDF' }, one),
        h('div', { fontFamily: 'Shoulders', fontWeight: 800, fontSize: 22, letterSpacing: 3, backgroundImage: FOIL_TEXT, backgroundClip: 'text', color: 'transparent' }, two)))); }
async function creditPng(track, dir) { try { const Soc = await import('./social.mjs'); const R = await Soc.renderer(); if (!R) return null;
    let look = []; try { look = (await import('./look.mjs')).fonts(); } catch (e) {}
    const fonts = [...R.fonts, ...look];
    const svg = await R.satori(creditTree(track), { width: W, height: H, fonts }); const f = path.join(dir, 'credit.png');
    writeFileSync(f, Buffer.from(new R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng())); return f; } catch (e) { log('no credit:', String(e && e.message || e).slice(0, 120)); return null; } }

/* ── score(): the silent MP4 in, the scored MP4 out (or the silent one back, untouched, if anything at all goes wrong) ── */
const LOUD = new Map();
export async function score(mp4, opt = {}) {
  const env = opt.env || process.env, silent = { mp4, track: null, sfx: false };
  if (!mp4 || !mp4.length) return silent; let dir = null;
  try {
    const ff = opt.ffmpeg || FF(env); dir = mkdtempSync(path.join(os.tmpdir(), 'tds-'));
    const vin = path.join(dir, 'in.mp4'), out = path.join(dir, 'out.mp4'); writeFileSync(vin, mp4);
    const vp = probe(vin, ff); if (!vp.video || vp.dur < 1) { log('couldn\'t read the video'); return silent; } const len = vp.dur;

    /* the machine: a hit for every move, from the video's own cue sheet */
    const sfxOn = !/^(off|no|false|0|none)$/i.test(String(opt.sfx ?? env.VIDEO_SFX ?? '').trim()), cues = Array.isArray(opt.cues) ? opt.cues : [];
    let sfx = null; if (sfxOn && cues.length) { try { const r = Fx.render(cues, len, { seed: dayNumber(opt.day) || 1207 }); if (r && r.wav && r.events) { sfx = path.join(dir, 'sfx.wav'); writeFileSync(sfx, r.wav); } } catch (e) { log('no machine sounds:', String(e && e.message || e).slice(0, 120)); } }
    const sfxDb = Number.isFinite(+env.VIDEO_SFX_DB) && env.VIDEO_SFX_DB !== '' && env.VIDEO_SFX_DB != null ? Math.max(-12, Math.min(6, +env.VIDEO_SFX_DB)) : 0;

    /* the music */
    let t = null; const tracks = opt.tracks || await storeTracks({ env, dir: opt.dir, drive: opt.drive, fetch: opt.fetch });
    if (!tracks.length) log('no tracks in the store'); else { t = pickTrack(tracks, opt.day, opt.choice ?? env.VIDEO_TRACK, Math.random, opt.seq); if (!t) log('music off for today'); }
    if (t && !t.file && t.fetch) { try { t.file = await t.fetch(); } catch (e) { t.file = null; } if (!t.file) { log('couldn\'t bring down', t.name); t = null; } }   /* a Drive track comes down only now */
    let tp = null; if (t) { tp = probe(t.file, ff); if (!tp.audio || tp.dur < 1) { log('couldn\'t read', t.name); t = null; } }
    let start = 0, drop = null, measured = null, loop = false, credit = null;
    if (t) { loop = tp.dur < len + 0.5; const mode = String(opt.start ?? env.VIDEO_MUSIC_START ?? '').trim().toLowerCase();
      if (loop) start = 0;
      else if (t.start != null) start = Math.min(t.start, Math.max(0, tp.dur - len - 0.5));
      else if (mode && Number.isFinite(+mode)) start = Math.min(Math.max(0, +mode), Math.max(0, tp.dur - len - 0.5));
      else if (mode === 'hook') start = chooseStart(envelope(t.file, ff), len, opt.day);
      else ({ start, drop } = topStart(envelope(t.file, ff, Math.min(tp.dur, len + 60)), len));
      const lk = t.file + '|' + (t.size || 0); measured = LOUD.has(lk) ? LOUD.get(lk) : LOUD.set(lk, loudness(t.file, ff)).get(lk);   /* measured once a run: every post in a run plays the same track */
      const wantCredit = opt.credit ?? /^(on|yes|true|1)$/i.test(String(env.VIDEO_MUSIC_CREDIT || '').trim());
      const cpng = wantCredit ? await creditPng(t, dir) : null; credit = cpng ? { png: cpng, from: 1.6, to: Math.min(len - 0.5, 6.6) } : null; }
    if (!t && !sfx) return silent;
    const lufs = Number.isFinite(+env.VIDEO_MUSIC_LUFS) && env.VIDEO_MUSIC_LUFS !== '' && env.VIDEO_MUSIC_LUFS != null ? Math.max(-30, Math.min(-9, +env.VIDEO_MUSIC_LUFS)) : -14;

    /* music and machine → music alone → machine alone; each checked, the first that checks out wins */
    const tries = []; if (t && sfx) tries.push({ track: t.file, sfx }); if (t) tries.push({ track: t.file, sfx: null }); if (sfx) tries.push({ track: null, sfx });
    for (const k of tries) { try { rmSync(out, { force: true }); } catch (e) {}
      const r = spawnSync(ff, mixArgs({ video: vin, track: k.track, sfx: k.sfx, out, start, len, lufs, gain: t ? (+t.gain || 0) : 0, measured, sfxDb, credit: k.track ? credit : null, loop, trackDur: tp ? tp.dur : 0 }), { encoding: 'utf8', timeout: 180000 });
      if (r.status !== 0) { log('mix failed', k.track ? (k.sfx ? '(music + machine)' : '(music)') : '(machine)', String(r.stderr || (r.error && r.error.message) || '').slice(0, 200)); continue; }
      const op = probe(out, ff); if (!op.audio || !op.video || Math.abs(op.dur - len) > 0.6) { log('the mixed file didn\'t check out (audio', op.audio, '· video', op.video, '·', op.dur.toFixed(2), 's of', len.toFixed(2), ')'); continue; }
      const res = readFileSync(out); if (res.length < mp4.length * 0.5) { log('the mixed file came out too small'); continue; }
      const music = k.track ? { name: t.name, title: t.title, label: label(t), line: creditLine(t), by: t.by, start, drop, credit: !!credit, source: t.source || 'branch', premiere: isPremiere(t, opt.day) } : null;
      log(`${music ? `♪ ${music.label} · from ${start.toFixed(1)} s${drop != null ? ` · drop at ${drop.toFixed(1)} s` : ''}${loop ? ' (looped)' : ''} · ${measured != null ? `gain ${(lufs - measured + (+t.gain || 0)).toFixed(1)} dB` : 'loudnorm'}${credit ? ' · credit on' : ''}` : 'no music'}${k.sfx ? ` · machine sounds (${cues.length} hits)` : ''} · ${len.toFixed(1)} s · ${(res.length / 1e6).toFixed(2)} MB`);
      return { mp4: res, track: music, sfx: !!k.sfx }; }
    return silent;
  } catch (e) { log('skipped:', String(e && e.message || e).slice(0, 160)); return silent; }
  finally { if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch (e) {} } }

/* `node autopilot/soundtrack.mjs in.mp4 out.mp4 [day] [track]`: score a video by hand (for a quick listen) */
if (import.meta.url === 'file://' + process.argv[1]) { const [, , inp, outp, day, choice] = process.argv;
  if (!inp || !outp || !existsSync(inp)) { console.log('usage: node autopilot/soundtrack.mjs in.mp4 out.mp4 [YYYY-MM-DD] [track]'); process.exit(1); }
  score(readFileSync(inp), { day: day || '', choice }).then(r => { writeFileSync(outp, r.mp4); console.log(r.track ? `scored with ${r.track.label}` : r.sfx ? 'machine sounds only' : 'left silent'); }); }
