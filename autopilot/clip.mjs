/* ═══ EVERY POST A VIDEO (Dec 7) ════════════════════════════════════════════════════════════════════════════════════
   Dec 7, Chris: "instead of photos I want everything he post to be in video form". So every picture card the robots post (the
   unlocks, results, recaps, cashed tickets, the Megaphone's questions, streaks and line movers, the goal and the drop, the
   debate, Receipts, Sunday's week, family news, the Free 3, the welcome, the easter eggs) now goes out as a short video of that
   same card being built by the machine, scored like the daily video:
     · the card assembles itself: the headline first, then the sub line and the big number, then each row scanned in left to
       right (rows land in up to six steps), then it holds for a few seconds to be read. Same card, same look, same size
       (1080×1350, the portrait every feed shows whole); a card that isn't built from parts (the Free 3's poster) prints in top
       to bottom instead
     · scored with the day's track from Chris's soundtrack (soundtrack.mjs: his Drive folder, then the soundtrack branch), from
       the top so the drop plays, with a machine hit on every part that lands (soundfx.mjs); the post's words carry the credit
       "🎵 Music: <Title> (Instrumental) · Produced by RickeyTru" whenever a track plays
     · never in the way: no ffmpeg, a failed draw, a run already long (VIDEO_BUDGET_S, default 300 s of an 8-minute job) or
       POST_VIDEO=off and the post goes out as the photo, exactly as before; a photo that can't be drawn goes out as words.
   Repository variable POST_VIDEO: blank or "on" = videos (the default), "off" = photos.
   Dec 13, Chris: these "lack pop and they feel rushed… 15-20 secs at least… intrigue random people", "more like the SRO style
   and secondarily should look like the public app". So a card now goes out as The Broadcast (broadcast.mjs): an 18-20 s piece
   in the SRO look (the hook, the board on the felt, the proof, the close with the app's phones). If it can't be drawn, the
   old 7-second build below still goes out, then the photo. POST_VIDEO_LOOK=classic brings back the old build alone. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as Soc from './social.mjs';
import * as St from './soundtrack.mjs';
import * as Bc from './broadcast.mjs';

const log = (...a) => console.log('[clip]', ...a);
const T0 = Date.now();
export const W = 1080, H = 1350, FPS = 30, BG = '0x0A0D12';
export const chicagoDay = now => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date((now || Date.now()) - 5 * 36e5));   /* the daily video's day: same track all day */
export const wanted = (env = process.env) => !/^(off|no|false|0|photo|photos|stills?)$/i.test(String(env.POST_VIDEO ?? '').trim());
export const budget = (env = process.env) => { const b = +env.VIDEO_BUDGET_S; return Number.isFinite(b) && b > 0 ? b : 300; };
export const inBudget = (env = process.env, now = Date.now()) => (now - T0) / 1000 < budget(env);
let FFOK = null;
export const ffmpegOk = (env = process.env) => { if (FFOK !== null) return FFOK; const r = spawnSync(env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-version'], { encoding: 'utf8', timeout: 15000 }); FFOK = r.status === 0; if (!FFOK) log('no ffmpeg on this runner: photos today'); return FFOK; };

/* ── the plan: which parts land when, and the machine's cue for each ── */
/* Dec 13: The Broadcast is the look unless POST_VIDEO_LOOK says classic (or a test hands in its own renderer for the old build) */
export const broadcastOn = (env = process.env, opt = {}) => !opt.renderer && !/^(classic|old|off|no|false|0)$/i.test(String(env.POST_VIDEO_LOOK ?? '').trim());
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const dayTag = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); if (!m) return ''; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return `${WD[d.getUTCDay()]} · ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
export const T = { first: 1.0, top: 0.75, row: 0.5, hold: 4.6, fade: 0.25, intro: 0.35 };
export function plan(card) { if (!card) return null; const L = Soc.layout(card), n = L.rows.length, top = !!(card.sub || card.big);
  const g = Math.max(1, Math.ceil(n / 6)), steps = [{ stage: 0, d: T.first, how: 'fade', cue: null }];
  if (top) steps.push({ stage: 1, d: T.top, how: 'wipedown', cue: card.big ? 'count' : 'servo' });
  for (let k = g; k < n + g; k += g) { const upto = Math.min(n, k), rows = L.rows.slice(Math.max(0, k - g), upto);
    steps.push({ stage: 1 + upto, d: T.row, how: 'wiperight', cue: rows.some(r => r.res) ? 'stamp' : 'slide' }); }
  steps.push({ stage: null, d: T.hold, how: 'fade', cue: 'chime' });   /* the whole card (with "+N more"), held to be read */
  /* the last row step and the full card can be the same picture: keep the hold, drop the duplicate step */
  if (!L.more && steps.length >= 2 && steps[steps.length - 2].stage === 1 + n) { const last = steps.splice(steps.length - 2, 1)[0]; steps[steps.length - 1].how = last.how; steps[steps.length - 1].cue = last.cue; steps[steps.length - 1].final = 'chime'; }
  let t = 0; steps.forEach((s, i) => { s.at = i === 0 ? 0 : +(t - T.fade).toFixed(3); t = (i === 0 ? 0 : s.at) + s.d; });
  return { steps, total: +t.toFixed(3) }; }
export function cuesOf(P) { const out = [{ t: 0, kind: 'boot', d: 0.75 }, { t: 0.32, kind: 'lock', p: 0.3 }];
  for (const s of P.steps.slice(1)) { if (s.cue === 'count') { out.push({ t: s.at, kind: 'count', d: 0.6, n: 8 }); out.push({ t: s.at + 0.55, kind: 'lock', p: 0.6 }); }
    else if (s.cue === 'stamp') out.push({ t: s.at + 0.12, kind: 'stamp', d: 0.35 });
    else if (s.cue === 'slide') { out.push({ t: s.at, kind: 'slide', d: 0.35 }); out.push({ t: s.at + 0.3, kind: 'blip', p: 0.5 }); }
    else if (s.cue === 'servo') out.push({ t: s.at, kind: 'servo', d: 0.45, p: 0.4 });
    else if (s.cue === 'chime') out.push({ t: s.at + 0.2, kind: 'chime' });
    if (s.final === 'chime') out.push({ t: s.at + 0.45, kind: 'chime' }); }
  return out.filter(c => c.t < P.total - 0.2).map(c => ({ ...c, t: +c.t.toFixed(3) })); }

/* ── ffmpeg: the stages crossfaded (only the part that lands changes, so a wipe reads as the machine scanning it in) ── */
export function ffArgs(files, steps, out) { const a = ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error'];
  steps.forEach((s, i) => a.push('-framerate', String(FPS), '-loop', '1', '-t', s.d.toFixed(3), '-i', files[i]));
  let fc = '', last = '[0:v]'; for (let i = 1; i < steps.length; i++) { const lab = `[x${i}]`; fc += `${last}[${i}:v]xfade=transition=${steps[i].how}:duration=${T.fade}:offset=${steps[i].at.toFixed(3)}${lab};`; last = lab; }
  fc += `${last}fade=t=in:st=0:d=${T.intro}:color=${BG},format=yuv420p[v]`;
  a.push('-filter_complex', fc, '-map', '[v]', '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out); return a; }
/* a poster that isn't built from parts: printed in top to bottom over the card's dark ground, then held */
export function posterArgs(file, out, hold = 6.2, wipe = 1.1) { const lead = 0.5;
  return ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-t', (lead + wipe).toFixed(2), '-i', `color=c=${BG}:s=${W}x${H}:r=${FPS}`, '-framerate', String(FPS), '-loop', '1', '-t', hold.toFixed(2), '-i', file,
    '-filter_complex', `[1:v]scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=${BG},setsar=1,format=yuv420p[p];[0:v]format=yuv420p[b];[b][p]xfade=transition=wipedown:duration=${wipe}:offset=${lead}[x];[x]format=yuv420p[v]`,
    '-map', '[v]', '-r', String(FPS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out]; }
export const posterCues = (wipe = 1.1, lead = 0.5) => [{ t: 0, kind: 'boot', d: 0.75 }, { t: lead, kind: 'sweep', d: wipe }, { t: lead + wipe - 0.05, kind: 'lock', p: 0.55 }, { t: lead + wipe + 0.35, kind: 'chime' }];
/* a safety net: Instagram and Threads want a sound track even when it's silence */
export function silenceArgs(inp, out) { return ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', '-i', inp, '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', out]; }

function run(ff, args, what) { const r = spawnSync(ff, args, { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 }); if (r.status !== 0) { log(what, 'failed:', String(r.stderr || (r.error && r.error.message) || '').slice(0, 200)); return false; } return true; }
export const scoreClip = (...a) => finish(...a);   /* Dec 13 · the family-news video (birth.mjs) is scored the same way */
async function finish(mp4, cues, opt, dir, ff) { const env = opt.env || process.env;
  let sc = { mp4, track: null, sfx: false }; try { sc = await (opt.score || St.score)(mp4, { day: opt.day || chicagoDay(opt.now), cues, credit: false, env, seq: typeof opt.musicSeq === 'function' ? opt.musicSeq() : opt.seq, ...(opt.fetch ? { fetch: opt.fetch } : {}), ...(opt.dir ? { dir: opt.dir } : {}) }); } catch (e) { log('soundtrack skipped:', String(e && e.message || e).slice(0, 120)); }
  let out = sc && sc.mp4 && sc.mp4.length ? sc.mp4 : mp4;
  if (!(sc && (sc.track || sc.sfx))) { const a = path.join(dir, 'a.mp4'), b = path.join(dir, 'b.mp4'); writeFileSync(a, out); if (run(ff, silenceArgs(a, b), 'silence')) out = readFileSync(b); }
  return { mp4: out, music: (sc && sc.track) || null, sfx: !!(sc && sc.sfx) }; }

/* card → { mp4, music, sfx, secs } or null (the caller posts the photo) */
export async function cardClip(card, opt = {}) { const env = opt.env || process.env, ff = env.FFMPEG_PATH || 'ffmpeg', t0 = Date.now(); let dir = null;
  if (!card || !wanted(env) || !ffmpegOk(env) || !inBudget(env)) return null;
  if (broadcastOn(env, opt)) { try { const b = await (opt.broadcast || Bc.render)({ ...card, __day: card.__day || dayTag(chicagoDay(opt.now)) }, { env });
      if (b && b.mp4) { dir = mkdtempSync(path.join(os.tmpdir(), 'tdb-')); const r = await finish(b.mp4, Bc.cuesOf(b.P), opt, dir, ff); r.secs = +((Date.now() - t0) / 1000).toFixed(1); r.len = b.P.total; r.look = 'broadcast'; r.w = b.w || Bc.W; r.h = b.h || Bc.H;
        log(`broadcast · ${String(card.kicker || '').slice(0, 30)} · ${b.P.total.toFixed(1)} s${r.music ? ' · ♪ ' + r.music.label : ''}${r.sfx ? ' · machine' : ''} · ${(r.mp4.length / 1e6).toFixed(2)} MB in ${r.secs} s`);
        try { rmSync(dir, { recursive: true, force: true }); } catch (e) {} dir = null; return r; }
      log('broadcast not drawn, the classic build goes out'); } catch (e) { log('broadcast skipped:', String(e && e.message || e).slice(0, 140)); if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch (_) {} dir = null; } }
  try { const R = opt.renderer ? await opt.renderer() : await Soc.renderer(); if (!R) return null; const P = plan(card); dir = mkdtempSync(path.join(os.tmpdir(), 'tdc-'));
    const files = []; for (let i = 0; i < P.steps.length; i++) { const s = P.steps[i], c = s.stage == null ? card : { ...card, __stage: s.stage };
      const svg = await R.satori(Soc.cardTree(c, opt.deps), { width: W, height: H, fonts: R.fonts }); const f = path.join(dir, `s${i}.png`);
      writeFileSync(f, Buffer.from(new R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng())); files.push(f); }
    const out = path.join(dir, 'card.mp4'); if (!run(ff, ffArgs(files, P.steps, out), 'card video')) return null;
    const r = await finish(readFileSync(out), cuesOf(P), opt, dir, ff); r.secs = +((Date.now() - t0) / 1000).toFixed(1); r.len = P.total;
    log(`card video · ${String(card.kicker || '').slice(0, 30)} · ${P.steps.length} parts · ${P.total.toFixed(1)} s${r.music ? ' · ♪ ' + r.music.label : ''}${r.sfx ? ' · machine' : ''} · ${(r.mp4.length / 1e6).toFixed(2)} MB in ${r.secs} s`); return r; }
  catch (e) { log('card video skipped:', String(e && e.message || e).slice(0, 140)); return null; }
  finally { if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch (e) {} } }
/* any finished picture (png) → the print-in video */
export async function posterClip(png, opt = {}) { const env = opt.env || process.env, ff = env.FFMPEG_PATH || 'ffmpeg', t0 = Date.now(); let dir = null;
  if (!png || !png.length || !wanted(env) || !ffmpegOk(env) || !inBudget(env)) return null;
  try { dir = mkdtempSync(path.join(os.tmpdir(), 'tdp-')); const f = path.join(dir, 'p.png'), out = path.join(dir, 'poster.mp4'); writeFileSync(f, png);
    if (!run(ff, posterArgs(f, out), 'poster video')) return null;
    const r = await finish(readFileSync(out), posterCues(), opt, dir, ff); r.secs = +((Date.now() - t0) / 1000).toFixed(1);
    log(`poster video${opt.what ? ' · ' + opt.what : ''}${r.music ? ' · ♪ ' + r.music.label : ''}${r.sfx ? ' · machine' : ''} · ${(r.mp4.length / 1e6).toFixed(2)} MB in ${r.secs} s`); return r; }
  catch (e) { log('poster video skipped:', String(e && e.message || e).slice(0, 140)); return null; }
  finally { if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch (e) {} } }
/* the picture the worker already drew, with its video beside it: { png, jpg, mp4?, music? }. The photo always stays as the fallback. */
export async function withVideo(img, card, opt = {}) { if (!img || !img.png) return img;
  const v = card ? await cardClip(card, opt) : await posterClip(img.png, opt); if (!v || !v.mp4) return img;
  return Object.assign(img, { mp4: v.mp4, music: v.music || null, w: v.w || W, h: v.h || H }); }
