/* ═══ THE READS · every pick told whole, by its city's narrator, on the app's own 3D court (Dec 24) ══════════════════════════
   Dec 24, Chris: "the videos that go to socials should let it be known who's out and how it could affect a game… also it should
   slow down the vid so it's time to see what each read is… it goes so fast it's difficult for the average eyes to keep up… we wanna
   know The Who what when where and whys for every pick when the video rolls". And: "make all of the fixes visually epic and easy on
   the eyes with all the same kind of tech Candice put into the 3d football gamecast", and: "have our curated mascot versions of said
   team to narrate the read of the game… epic, eye and ear candy, soundtrack playing in the background".
   What The Broadcast did with a pick: one cream slip sliding in every 0.72 s, the pick's words and nothing else.
   The Reads gives each pick its own scene, as long as it takes to say it:
     · the stage: the app's own 3D court, rink or field (desk/arena3d.js, desk/field3d.js, drawn here with resvg), the camera pushing
       in slowly; each player who's out stands on his team's end as a red pin with his name; the pick floats over its side in gold.
     · the narrator: the original mascot of the pick's city (mascots.mjs) reads the pick aloud (Kokoro, a free open voice that runs
       on the worker), its mouth moving with its own voice; the words run underneath as big captions, lit word by word.
     · the four W's, as each is said: WHEN and WHERE, then WHO called it and WHAT it is (price and chance), then WHO'S OUT with HOW
       it moves the game, then WHY, the machine's own reasons for the pick, two at a time.
   Every word comes off the read handed in (readsOf in reads.mjs builds them from the machine's card, its why bullets, ESPN's injury
   report and the character's box score); nothing here makes a claim of its own. The call opens it and The Desk closes it, both
   borrowed from The Broadcast, with the 21+ line and 1-800-MY-RESET on every frame. Music runs under the voice and dips while it
   talks. Over 60 s would cut an Instagram or Facebook story, so a video carries at most three reads.
   readsClip(spec, opt) → { mp4, secs, len, w, h, music, voice } or null. */
import { spawn, spawnSync } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import zlib from 'node:zlib';
import * as Bc from './broadcast.mjs';
import * as K from './look.mjs';
import * as Mz from './mascots.mjs';
import * as Nr from './narrators.mjs';
import * as Mo from './mouth.mjs';
import * as Fl from '../desk/floors.js';
import { gameScript } from './gameread.mjs';
import { FOLLOW } from './lead.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const { W, H, FPS, S } = Bc, { h, img, at, hexA, L: T } = K, { E, prog, rise, slam, mono, tf, clamp, lerp, cut, fitW, up } = Bc;
const DISP = 'Archivo', SANS = 'Plex', MONO = 'Mono', SLIPT = K.TEXT;
const log = (...a) => console.log('[reads]', ...a);
export const MAX_READS = 2;
export const PACE = { call: 3.6, lead: 0.9, gap: 0.42, tail: 1.1, close: 4.6, xf: 0.35, minSeg: 2.6, wpm: 160 };

/* ── words a voice can say ── */
const half = s => String(s).replace(/(\d+)\.5\b/g, '$1 and a half');
export function spokenLine(x) { const s = String(x ?? '').trim(); if (!s) return '';
  return half(s.replace(/^([+-])(\d+(?:\.\d+)?)$/, (m, g, n) => `${g === '-' ? 'minus' : 'plus'} ${n}`)); }
export const spokenPrice = p => { const n = +p; if (!isFinite(n) || !n) return ''; return n < 0 ? `minus ${Math.abs(n)}` : `plus ${n}`; };
export const shownPrice = p => { const n = +p; if (!isFinite(n) || !n) return ''; return n < 0 ? `−${Math.abs(n)}` : `+${n}`; };
const teamOf = (r, ab) => (r.away && r.away.ab === ab) ? r.away : (r.home && r.home.ab === ab) ? r.home : null;
/* "Under 225.5" → the under 225 and a half; "MIN -5.5" → the Timberwolves minus 5 and a half; "ORST ML" → Oregon State to win */
export function pickWords(r) { const p = String(r.pick || '').trim(); let m; if (!p) return { say: '', show: '', side: null };   /* a game the desk passes on: the home side's narrator reads it */
  if ((m = p.match(/^(over|under)\s+(\d+(?:\.\d+)?)/i))) return { say: `the ${m[1].toLowerCase()}, ${half(m[2])}`, show: `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()} ${m[2]}`, side: null, total: true };
  if ((m = p.match(/^([A-Z0-9&.]{2,6})\s+ML\b/i))) { const t = teamOf(r, m[1].toUpperCase()); return { say: `${t ? t.name : m[1]} to win${r.mode === 'game' ? '' : ' it outright'}`, show: `${m[1].toUpperCase()} to win`, side: t === r.home ? 'h' : 'a' }; }
  if ((m = p.match(/^([A-Z0-9&.]{2,6})\s+([+-]\d+(?:\.\d+)?)/i))) { const t = teamOf(r, m[1].toUpperCase()); return { say: `${t ? t.name : m[1]}, ${spokenLine(m[2])}`, show: `${m[1].toUpperCase()} ${m[2].replace('-', '−')}`, side: t === r.home ? 'h' : 'a' }; }
  return { say: p, show: p, side: null }; }
const ctTime = iso => { const t = Date.parse(iso || ''); if (!isFinite(t)) return null; const f = o => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', ...o }).format(new Date(t));
  const hm = f({ hour: 'numeric', minute: '2-digit' }).replace(':00', ''), wd = f({ weekday: 'long' }), md = f({ month: 'short', day: 'numeric' });
  return { hm, wd, md, show: `${wd.slice(0, 3).toUpperCase()} ${md.toUpperCase()} · ${hm} CT` }; };
const list = a => a.length <= 1 ? (a[0] || '') : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const clean = s => String(s ?? '').replace(/[→⇒]/g, ',').replace(/\s*[·•]\s*/g, ', ').replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
const sentence = s => { s = clean(s); return s && !/[.!?]$/.test(s) ? s + '.' : s; };

/* the narration: what is said, what is shown, and which panel lights while it's said */
/* Dec 24 redo (Chris: "dry… monotoned… you can't tell when it's asking a question or commenting… I need this feature to have
   charisma"): the read talks like a host working a crowd. Each line is a short question the viewer is already asking, lifted at
   the end so it sounds like one (prosody.py), then the answer, said faster and landed flat. The questions turn over from read
   to read so two reads never sound the same. `say` is the caption; `parts` is how it is spoken. */
const Q = { out: ['Who\'s out?', 'Who\'s sitting this one out?', 'Anybody big missing?'], how: ['So what does that change?', 'What does that do to this game?', 'Why does that matter?'],
  why: ['Why this side?', 'So why do we like it?', 'What\'s the edge?'], none: ['Anybody big missing?', 'Who\'s out?'], call: ['Here\'s the call!', 'You want the pick?', 'The call?'] };
const capFirst = x => String(x).replace(/^\s*([a-z])/, (m, c) => c.toUpperCase()), NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
const pickQ = (k, i) => Q[k][i % Q[k].length];
const ASK = { speed: 1.0, lift: 4.5, gap: 0.5 }, ANS = { speed: 1.06, gap: 0.2 }, HIT = { speed: 1.04, gap: 0.26 };
const line = (k, parts, extra = {}) => ({ k, ...extra, parts: parts.filter(p => p && p.text), say: parts.filter(p => p && p.text).map(p => p.text).join(' ') });
export function script(r, i, n) { if (r.mode === 'game') return gameScript(r, { ASK, ANS, HIT, line, sentence, list, ctTime, pickWords, spokenPrice });
  const pw = pickWords(r), tm = ctTime(r.start), out = [], outs = [...(r.out?.a || []).map(x => ({ ...x, s: 'a' })), ...(r.out?.h || []).map(x => ({ ...x, s: 'h' }))];
  out.push(line('open', [{ ...HIT, text: `${r.away.name} at ${r.home.name}!` }, { ...ANS, text: sentence(`${r.venue ? `${r.venue}, ` : ''}${tm ? `${tm.hm} Central` : 'tonight'}`) }]));
  const who = (r.chars || []).slice(0, 2), pr = spokenPrice(r.price), pct = r.p ? Math.round(r.p * 100) : null, cq = pickQ('call', i);
  out.push(line('what', [{ ...(cq.endsWith('?') ? ASK : HIT), text: cq }, { ...HIT, speed: 0.98, text: sentence(capFirst(`${pw.say}${pr ? `, ${pr}` : ''}`)) },
    who.length || pct ? { ...ANS, text: sentence(`${who.length ? `${list(who)} on it` : 'The model'}${pct ? `, ${pct} percent` : ''}`) } : null]));
  if (outs.length) { const part = sd => { const all = outs.filter(x => x.s === sd), a = all.slice(0, 2), t = sd === 'a' ? r.away : r.home;
      const nm = a.map(x => x.n + (/^(questionable|doubtful|day-to-day|game-time)/i.test(x.st || '') ? `, ${String(x.st).toLowerCase()}` : ''));
      return a.length ? `For the ${t.name}, ${all.length > 2 ? `${nm.join(', ')} and ${NUMW[all.length - 2] || all.length - 2} more` : list(nm)}` : ''; };
    out.push(line('out', [{ ...ASK, text: pickQ('out', i) }, { ...ANS, text: sentence([part('a'), part('h')].filter(Boolean).join('. ')) }])); }
  else out.push(line('out', [{ ...ASK, text: pickQ('none', i) }, { ...HIT, text: 'Nope. Both sides at full strength.' }]));
  if (r.how) out.push(line('how', [{ ...ASK, text: pickQ('how', i) }, { ...ANS, text: sentence(r.how) }]));
  /* the first reason is read aloud; both are on screen */
  if ((r.why || []).length) out.push(line('why', [{ ...ASK, text: pickQ('why', i) }, { ...ANS, text: sentence(r.why[0]) }, i === n - 1 ? null : { ...HIT, text: 'Next one!' }], { j: 0 }));
  /* Dec 25 (Chris: "We just want to let them know to follow our socials and subscribe to the app"): every video ends on that */
  if (i === n - 1) out.push(line('follow', [{ ...HIT, text: FOLLOW.say[0] }, { ...ANS, text: FOLLOW.say[1] }]));
  return out; }

/* ── the voice: one Kokoro run for the whole video ── */
export function ttsOk(env = process.env) { const d = env.TTS_DIR || path.join(HERE, '.tts'); return existsSync(path.join(d, 'kokoro-v1.0.int8.onnx')) && existsSync(path.join(d, 'voices-v1.0.bin')); }
function speak(jobs, dir, env) { const jf = path.join(dir, 'tts.json'); writeFileSync(jf, JSON.stringify(jobs));
  const r = spawnSync(env.PYTHON || 'python3', ['-I', path.join(HERE, 'tts.py'), jf], { encoding: 'utf8', timeout: 600000, env: { ...env, TTS_DIR: env.TTS_DIR || path.join(HERE, '.tts') } });
  if (r.status !== 0) { log('voice failed:', String(r.stderr || r.error || '').slice(-300)); return null; }
  const got = new Map(String(r.stdout).split('\n').filter(l => l.trim().startsWith('{')).map(l => { const j = JSON.parse(l); return [j.out, j]; })); return jobs.map(j => got.get(j.out) || null); }
/* a mono 16-bit wav → Float32 samples */
function readWav(f) { const b = readFileSync(f); let o = 12, sr = 24000, data = null, ch = 1;
  while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') { ch = b.readUInt16LE(o + 10); sr = b.readUInt32LE(o + 12); } if (id === 'data') { data = b.subarray(o + 8, o + 8 + n); break; } o += 8 + n + (n & 1); }
  const N = data ? Math.floor(data.length / 2 / ch) : 0, x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = data.readInt16LE(i * 2 * ch) / 32768; return { sr, x }; }
function writeWav(f, x, sr) { const n = x.length, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2); writeFileSync(f, b); }

/* ── the plan: segment times come from the voice (or, with no voice, from the words at 160 a minute) ── */
/* who reads it: the lifelike narrator of the pick's side when it has a portrait, else the drawn city mascot */
export function castOf(r, env = process.env) { const t = pickWords(r).side === 'a' ? r.away : r.home; return Nr.narratorOf(r.sp, t.name, env) || Mz.mascotOf(r.sp, t.ab, t.city); }
export function plan(spec, lens) { const reads = (spec.reads || []).slice(0, MAX_READS), at0 = { call: 0 }, R = [];
  let t = PACE.call, q = 0;
  reads.forEach((r, i) => { const segs = script(r, i, reads.length).map(s => { const secs = lens ? (lens[q++] || 0) : 0;
      const est = Math.max(1.2, s.say.split(/\s+/).length / (PACE.wpm / 60)); return { ...s, secs: secs || est }; });
    const st = t; let c = st + PACE.lead; segs.filter(s => s.k !== 'follow').forEach(s => { s.t = c; s.hold = Math.max(PACE.minSeg, s.secs + PACE.gap); c += s.hold; });
    t = c + PACE.tail; R.push({ r, i, t: st, end: t, segs, pw: pickWords(r), tm: ctTime(r.start), m: castOf(r) }); });
  /* the ask is said over the close, by the last narrator */
  const ask = R.length ? R[R.length - 1].segs.find(s => s.k === 'follow') : null; if (ask) { ask.t = t + 0.45; ask.hold = ask.secs + 0.9; }
  const total = +(t + Math.max(PACE.close, ask ? ask.secs + 1.3 : 0)).toFixed(2);
  return { reads: R, at: { ...at0, close: t }, total, hook: spec.hook || ['TONIGHT\'S', `BEST ${reads.length}.`, 'THE READS.'],
    sub: spec.sub || 'Who, what, when, where and why, for every pick.', rows: [], more: 0, shots: ['cotd', 'backing'], ask: ask ? { hook: FOLLOW.hook, kicker: 'EVERY GAME  ·  EVERY DAY', sub: FOLLOW.where } : null, kicker: spec.kicker || 'The reads' }; }
export function cuesOf(P) { const out = [{ t: 0, kind: 'boot', d: 0.6 }, { t: 0.05, kind: 'type', d: 0.5 }];
  P.hook.forEach((_, i) => out.push({ t: Math.max(0.02, -0.22 + i * 0.4 + 0.1), kind: 'stamp', d: 0.3, small: i < P.hook.length - 1, p: 0.3 + i * 0.2 }));
  for (const R of P.reads) { out.push({ t: R.t - 0.2, kind: 'sweep', d: 0.5 }, { t: R.t + 0.3, kind: 'servo', d: 0.45, p: 0.4 });
    for (const s of R.segs) out.push({ t: s.t - 0.05, kind: s.k === 'out' ? 'lock' : 'blip', p: 0.35 }); }
  const a = P.at.close; out.push({ t: a - 0.2, kind: 'sweep', d: 0.5 }, { t: a + 0.2, kind: 'slide', d: 0.45, p: 0.7 });
  [0, 1, 2].forEach(i => out.push({ t: a + 0.8 + i * 0.3, kind: 'stamp', d: 0.3, small: i < 2, p: 0.35 + i * 0.2 })); out.push({ t: a + 2.0, kind: 'chime', p: 0.7 });
  return out.filter(c => c.t < P.total - 0.25).map(c => ({ ...c, t: +c.t.toFixed(3) })); }

/* ── the stage: the app's 3D court, rink or field, drawn once per read ── */
let G3 = null;
async function g3() { if (G3) return G3; const A = await import('../desk/arena3d.js'), F = await import('../desk/field3d.js');
  G3 = { A, F, css: svgCss(readFileSync(path.join(ROOT, 'desk', 'gamecast.css'), 'utf8')) }; return G3; }
/* gamecast.css, made plain for resvg: the .gcx scope dropped, the app's variables filled in, motion left out (the video moves it) */
export function svgCss(cssText) { let css = cssText.replace(/\/\*[\s\S]*?\*\//g, ''); const V = {};
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)/gi)) if (!(m[1] in V)) V[m[1]] = m[2].trim();
  let out = '', i = 0; while (i < css.length) { if (css[i] === '@') { const j = css.indexOf('{', i); if (j < 0) break; let d = 0, k = j; for (; k < css.length; k++) { if (css[k] === '{') d++; else if (css[k] === '}') { d--; if (!d) break; } } i = k + 1; continue; } out += css[i++]; }
  out = out.replace(/var\((--[a-z0-9-]+)\s*(?:,\s*([^)]+))?\)/gi, (m, n, fb) => V[n] ?? fb ?? 'inherit'); const rules = [];
  for (const m of out.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const sels = m[1].split(',').map(s => s.trim()).filter(s => /\b(a3|f3|gc-svg)/.test(s)); if (!sels.length) continue;
    const body = m[2].replace(/(animation|transition|will-change|filter|mix-blend-mode|cursor|pointer-events)[^;]*;?/g, '');
    const ss = sels.map(s => s.replace(/^\.gcx\s+/, '').replace(/:(hover|focus|active)\S*/g, '')).filter(s => !/[>~+]/.test(s) && !/::/.test(s)); if (ss.length) rules.push(ss.join(',') + '{' + body + '}'); }
  return rules.join('\n'); }
const SPORT = sp => /^(nba|ncaab|wnba|ncaaw)$/.test(sp) ? 'court' : sp === 'nhl' ? 'rink' : /^(nfl|ncaaf)$/.test(sp) ? 'field' : 'court';
/* where the pins stand on each kind of stage (floor feet), and the camera that turns them into the picture */
const SPOTS = { court: { a: [[16, 13], [27, 33], [12, 40], [34, 20]], h: [[78, 37], [67, 17], [82, 10], [60, 30]], mid: [47, 20], len: 94 },
  rink: { a: [[46, 22], [66, 60], [36, 50], [74, 32]], h: [[154, 62], [134, 26], [164, 36], [126, 52]], mid: [100, 34], len: 200 },
  field: { a: [[22, 14], [36, 38], [14, 30], [42, 22]], h: [[78, 38], [64, 14], [86, 24], [58, 30]], mid: [50, 20], len: 100 } };
/* Dec 25 (Chris: "make it where the courts in the video match the respective teams… take the end zones and turn them into the actual
   end zones teams use with their team logos and text logos… same for all sports applicable"): each side's floor, end zone or apron in
   its club's own colors (registry, else the feed's), its nickname written there in the color that reads on it. Team logos (the
   feed's own, the ones the app shows by the scores) go in the end zones and at center court, center ice or midfield only with
   READS_LOGOS, on by default in the reads workflow since Dec 25 (cleared); READS_LOGOS=off turns logos off. */
const lum = hex => { const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const inkOn = (bg, alt) => alt && contrast(bg, alt) >= 2.2 ? alt : contrast(bg, '#FFFFFF') >= contrast(bg, '#101820') ? '#FFFFFF' : '#101820';
const LOGOS = new Map();
async function logoData(url, env = process.env) { if (!/^(on|yes|true|1)$/i.test(String(env.READS_LOGOS || ''))) return '';
  if (env.READS_LOGO_FILE) return `data:image/png;base64,${readFileSync(env.READS_LOGO_FILE).toString('base64')}`;   /* tests only */
  if (!/^https:\/\//.test(String(url || ''))) return ''; if (LOGOS.has(url)) return LOGOS.get(url);
  let out = ''; try { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 8000), res = await fetch(url, { signal: ac.signal }); clearTimeout(tm);
    const ty = res.headers.get('content-type') || 'image/png'; if (res.ok && /^image\//.test(ty)) out = `data:${ty.split(';')[0]};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`; } catch (e) { out = ''; }
  LOGOS.set(url, out); return out; }
export async function dressTeam(r, t, env = process.env) { const reg = Nr.dressOf(r.sp, t.name, env), color = (reg && reg.color) || t.color || Mz.mascotOf(r.sp, t.ab, t.city).c.pop, alt = (reg && reg.alt) || t.alt || '';
  return { ab: t.ab, color, word: String((reg && reg.word) || t.short || t.ab).toUpperCase(), ink: inkOn(color, alt), logo: await logoData(t.logo, env) }; }
export async function stageOf(r, R) { const { A, F, css } = await g3(), kind = SPORT(r.sp);
  const d = { sp: r.sp, a: await dressTeam(r, r.away), h: await dressTeam(r, r.home) }, H = d.h, city = String(r.home.short || r.home.city || r.home.ab).toUpperCase();
  /* the home team's own building (Chris: "use the actual court the home team has… nba cup games use the custom floors"): basketball
     gets the home floor (desk/floors.js), football both end zones in the home team's colors, its city at one end and its name at the
     other; hockey keeps each zone's color and puts the home logo, when logos are on, at center ice */
  if (kind === 'court' && r.sp === 'nba') { const reg = Nr.dressOf(r.sp, r.home.name); d.floor = Fl.floorOf(reg ? reg.word : r.home.name, { color: H.color, alt: reg ? reg.alt : r.home.alt, city: r.home.short, cup: !!r.cup, ink: H.ink }); }
  else if (kind === 'court') d.floor = Fl.floorOf(r.home.name, { color: H.color, alt: r.home.alt, city: r.home.short, ink: H.ink });
  if (kind === 'field') d.a = { ...H, ab: r.away.ab, word: city === H.word ? H.word : city };
  const raw = kind === 'court' ? A.court(d, {}).svg : kind === 'rink' ? (A.rink(d, {}).svg || A.rink(d, {})) : F.scene(d, {});
  const vb = (raw.match(/viewBox="([^"]+)"/) || [])[1].split(/\s+/).map(Number), wpx = 1080, sx = wpx / vb[2], hpx = Math.round(vb[3] * sx);
  const svg = raw.replace(/<svg([^>]*)>/, (m, a) => `<svg xmlns="http://www.w3.org/2000/svg"${a}><style>${css}</style>`);
  const png = new R.Resvg(svg, { fitTo: { mode: 'width', value: wpx }, font: { loadSystemFonts: false, fontFiles: fontFiles(), defaultFontFamily: 'Archivo', sansSerifFamily: 'Barlow Condensed' } }).render().asPng();
  const P = kind === 'court' ? A.BB.P : kind === 'rink' ? A.NH.P : F.P, proj = (u, v, z = 0) => { const [x, y] = P(u, v, z); return [(x - vb[0]) * sx, (y - vb[1]) * sx]; };
  return { src: 'data:image/png;base64,' + Buffer.from(png).toString('base64'), w: wpx, h: hpx, proj, kind, spots: SPOTS[kind] }; }
/* Dec 25: resvg reads only TrueType/OpenType, so the stage's woff fonts are unpacked to plain .ttf once (WOFF 1 is the same tables,
   each zlib-packed). Before this the stage's own words (end zones, aprons, the scorer's table) never drew in the videos. */
function woffToTtf(src) { const out = path.join(os.tmpdir(), 'tdr-font-' + path.basename(src).replace(/\.woff$/, '.ttf')); if (existsSync(out)) return out;
  const b = readFileSync(src); if (b.toString('ascii', 0, 4) !== 'wOFF') return src; const n = b.readUInt16BE(12), flavor = b.readUInt32BE(4), T = [];
  for (let i = 0; i < n; i++) { const o = 44 + i * 20; T.push({ tag: b.readUInt32BE(o), off: b.readUInt32BE(o + 4), comp: b.readUInt32BE(o + 8), orig: b.readUInt32BE(o + 12), sum: b.readUInt32BE(o + 16) }); }
  const data = T.map(t => { const raw = b.subarray(t.off, t.off + t.comp); return t.comp < t.orig ? zlib.inflateSync(raw) : Buffer.from(raw); });
  let es = 0; while ((1 << (es + 1)) <= n) es++; const sr = (1 << es) * 16, head = Buffer.alloc(12 + 16 * n); head.writeUInt32BE(flavor, 0); head.writeUInt16BE(n, 4); head.writeUInt16BE(sr, 6); head.writeUInt16BE(es, 8); head.writeUInt16BE(n * 16 - sr, 10);
  let off = head.length; const parts = [head]; T.forEach((t, i) => { const d = data[i], pad = (4 - (d.length % 4)) % 4, o = 12 + i * 16; head.writeUInt32BE(t.tag, o); head.writeUInt32BE(t.sum, o + 4); head.writeUInt32BE(off, o + 8); head.writeUInt32BE(d.length, o + 12); parts.push(d, Buffer.alloc(pad)); off += d.length + pad; });
  try { writeFileSync(out, Buffer.concat(parts)); return out; } catch (e) { return src; } }
const fontFiles = () => [['archivo', 'archivo-latin-900-normal.woff'], ['barlow-condensed', 'barlow-condensed-latin-800-normal.woff']].map(([p, f]) => path.join(HERE, 'node_modules', '@fontsource', p, 'files', f)).filter(f => existsSync(f)).map(woffToTtf);

/* ── the narrator: each mascot's poses, drawn once (six mouths × open/shut eyes) ── */
const MOUTHS = 6;
function posesOf(m, R) { const out = [];
  /* a portrait narrator: the still photo, plus its jaw patches (mouth.mjs) when the registry marks where its mouth is */
  if (m.photo) { const jp = readFileSync(m.photo), base = [`data:image/jpeg;base64,${jp.toString('base64')}`];
    try { base.mouth = Mo.mouthPoses(R, jp, m.mouth, MOUTHS); } catch (e) { base.mouth = null; } return base; }
  for (let b = 0; b < 2; b++) for (let k = 0; k < MOUTHS; k++) { const s = Mz.svg(m, { mouth: k / (MOUTHS - 1), blink: b ? 0.92 : 0, bob: 0 });
    out.push('data:image/png;base64,' + Buffer.from(new R.Resvg(s, { fitTo: { mode: 'width', value: 340 }, font: { loadSystemFonts: false, fontFiles: fontFiles(), defaultFontFamily: 'Archivo' } }).render().asPng()).toString('base64')); }
  return out; }

/* ── Dec 25 · a breakdown's own pieces (gameread.mjs): no pick on screen, so the stage carries the two teams and their stars, and the
   panel turns over with the talk: how they walk in, who's out, where it swings, who on the desk knows them, the number ── */
const LEAGUE_LAB = { nba: 'NBA', nfl: 'NFL', nhl: 'NHL', ncaaf: 'COLLEGE FOOTBALL', ncaab: 'COLLEGE HOOPS' };
const lineShow = L => !L ? '' : [L.fav ? `${L.fav.ab} −${L.by}` : L.by === 0 ? 'PICK' : '', L.total ? `O/U ${L.total}` : ''].filter(Boolean).join('  ·  ');
function gameStage(t, r, segs, sp, pj, sy) { const kids = [], at0 = k => (segs.find(s => s.k === k) || {}).t, on = (k, end) => { const s = at0(k), e = end ? at0(end) : null; return s != null && t >= s - 0.05 && (e == null || t < e + 0.25); }, fade = end => { const e = at0(end); return e == null ? 1 : 1 - prog(t, e, 0.25); };
  /* the records, a big plate over each team's half */
  if (on('tape', 'out')) ['a', 'h'].forEach((sd, i) => { const T = sd === 'a' ? r.away : r.home, p = prog(t, at0('tape') + 0.15 + i * 0.35, 0.5), rec = String((T.f && T.f.rec) || ''); if (!rec) return; const [x, y] = pj(sp.len * (sd === 'a' ? 0.25 : 0.75), sp.mid[1], 0), w = Math.max(230, rec.length * 44 + 60);
    kids.push(at(Math.round(Math.max(20, Math.min(W - w - 20, x - w / 2))), Math.round(y - 92 + 5 * Math.sin(t * 1.8 + i * 2)), { width: w, height: 128, borderRadius: 24, background: 'rgba(10,14,19,0.86)', border: `3px solid ${S.gold}`, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: clamp(p * 2) * fade('out'), transform: tf(0, 40 * (1 - E.back(p)), lerp(0.6, 1, E.back(p))), boxShadow: '0 14px 0 rgba(0,0,0,0.35)' },
      mono(up(T.name), 19, S.gold, 4), h('div', { marginTop: 4, fontFamily: DISP, fontWeight: 900, fontSize: 60, lineHeight: 1, letterSpacing: -1, color: S.white }, rec))); });
  /* the two stars, gold pins, while it says where the game swings */
  if (on('why')) ['a', 'h'].forEach((sd, i) => { const st = r.stars && r.stars[sd]; if (!st) return; const [u, v] = sp[sd][sd === 'a' ? 2 : 0], [x, y] = pj(u, v, 0); kids.push(pinAt(x, y, lastName(st.n), st.lab, '#A97A1F', prog(t, at0('why') + 0.6 + i * 0.5, 0.45), t)); });
  return kids; }
function gamePanel(t, r, segs, k, saw, y0, py, tw) { const out = [], s0 = kk => segs.find(s => s.k === kk).t, big = (x, y, w, txt, fs, col, st) => at(x, y, { width: w, ...st }, h('div', { fontFamily: SANS, fontWeight: 600, fontSize: fs, lineHeight: 1.24, color: col }, txt));
  if (saw('open') && !saw('what')) { const o = s0('open'), ls = lineShow(r.line); out.push(tile(64, y0 + 72, tw, 62, 'WATCH ON', (r.tv || []).join(' · ') || 'CHECK LISTINGS', prog(t, o + 0.8, 0.45), false), tile(64 + tw + 16, y0 + 72, tw, 62, 'THE LINE', ls || 'NOT POSTED YET', prog(t, o + 1.1, 0.45), false)); }
  if (k === 'tape') { const a = s0('tape'); out.push(at(64, py, rise(t, a, { dy: 12 }), mono('HOW THEY WALK IN', 18, S.green, 5)));
    [[r.away, 'road', 'ROAD'], [r.home, 'home', 'HOME']].forEach(([T, wk, wl], j) => { const f = T.f || {}, u = r.sp === 'nhl' ? 1 : 0, bits = [f.streak ? (/^[WL]\d/.test(f.streak) ? `${f.streak[0] === 'W' ? 'WON' : 'LOST'} ${f.streak.slice(1)}` : f.streak) : null, f.l10 ? `${f.l10} LAST 10` : null, f[wk] ? `${f[wk]} ${wl}` : null, f.pf != null ? `${f.pf.toFixed(u)} SCORED` : null, f.pa != null ? `${f.pa.toFixed(u)} ALLOWED` : null].filter(Boolean);
      out.push(at(64, py + 32 + j * 56, { width: W - 128, height: 48, borderRadius: 14, background: S.tile, border: `2px solid ${S.line}`, alignItems: 'center', padding: '0 18px', ...rise(t, a + 0.2 + j * 0.35, { dx: -40, dy: 0 }) },
        h('div', { width: 92, fontFamily: DISP, fontWeight: 900, fontSize: 28, color: S.gold }, T.ab), h('div', { flex: 1, fontFamily: MONO, fontWeight: 600, fontSize: bits.join(' · ').length > 58 ? 17 : 20, letterSpacing: 0.4, color: S.white, whiteSpace: 'nowrap' }, bits.join(' · ')))); }); }
  const row = (j, t0, kids) => at(64, py + 32 + j * 56, { width: W - 128, height: 48, borderRadius: 14, background: S.tile, border: `2px solid ${S.line}`, alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', ...rise(t, t0, { dx: -40, dy: 0 }) }, ...kids);
  /* the read: official or a lean, and whose book stands behind it */
  if (k === 'what') { const a = s0('what'), L = r.lead, P2 = L ? [[L.who, L.color, r.rec], L.also ? [L.also.who, L.also.color, r.rec2] : null].filter(x => x && x[0] && x[2]) : [];
    out.push(at(64, py, rise(t, a, { dy: 12 }), mono(!L ? 'THE DESK PASSES' : L.best ? 'BEST 3 PICK' : L.off ? 'OFFICIAL PICK' : 'A LEAN, NOT AN OFFICIAL PICK', 18, L && L.off ? S.green : S.gold, 5)));
    P2.forEach(([who, col, rec], j) => { const on = up(rec.on); out.push(row(j, a + 0.5 + j * 0.9, [h('div', { alignItems: 'center' }, h('div', { width: 16, height: 16, borderRadius: 8, background: col, marginRight: 14 }), h('div', { fontFamily: SANS, fontWeight: 600, fontSize: 26, color: S.white, whiteSpace: 'nowrap' }, who)),
      h('div', { alignItems: 'center' }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 30, color: S.gold, marginRight: 14 }, rec.show), h('div', { fontFamily: MONO, fontWeight: 600, fontSize: fitW(on, 470, 18, 12, 0.72), letterSpacing: 1, color: S.soft, whiteSpace: 'nowrap' }, on))])); });
    if (!P2.length) out.push(row(0, a + 0.5, [h('div', { fontFamily: SANS, fontWeight: 600, fontSize: 25, color: S.white }, L ? 'Nobody here has a winning record on it.' : 'Nobody here with a winning record likes a side.')])); }
  if (k === 'why') { const a = s0('why'), Z = r.lead ? [...(r.whys || []).slice(0, r.trim >= 3 ? 1 : 2).map(w => w.show), r.score ? `${up(r.lead.who)}'S FINAL  ·  ${r.score.show}` : null].filter(Boolean) : (r.swing || []).map(w => w.show);
    out.push(at(64, py, rise(t, a, { dy: 12 }), mono('WHY', 18, S.green, 5))); const sm = Z.length > 2, hh = sm ? 36 : 48, st = sm ? 41 : 56;
    Z.slice(0, 3).forEach((w, j) => out.push(at(64, py + 28 + j * st, { width: W - 128, height: hh, borderRadius: 12, background: S.tile, border: `2px solid ${S.line}`, alignItems: 'center', padding: '0 18px', ...rise(t, a + 0.3 + j * 0.9, { dx: -40, dy: 0 }) }, h('div', { width: 12, height: 12, borderRadius: 6, background: S.green, marginRight: 16 }), h('div', { fontFamily: SANS, fontWeight: 600, fontSize: fitW(w, W - 210, sm ? 23 : 27, 16, 0.6), color: S.white, whiteSpace: 'nowrap' }, w)))); }
  return out; }

/* ── one read's frame ── */
const PIN_RED = '#E5484D';
const lastName = n => { const w = String(n || '').split(/\s+/).filter(x => !/^(jr\.?|sr\.?|ii|iii|iv)$/i.test(x)); return w[w.length - 1] || n; };
function pinAt(x, y, name, sub, col, p, t) { const w = Math.max(130, Math.round(Math.max(name.length * (name.length > 11 ? 20 : 15), String(sub).length * 11.5) + 44)), fl = 4 * Math.sin(t * 2.2 + x);
  return at(Math.round(Math.max(8, Math.min(W - w - 8, x - w / 2))), Math.round(y - 104 + fl), { width: w, flexDirection: 'column', alignItems: 'center', opacity: clamp(p * 2), transform: tf(0, 40 * (1 - E.back(p)), lerp(0.6, 1, E.back(p))) },
    h('div', { flexDirection: 'column', alignItems: 'center', borderRadius: 14, background: col, padding: '8px 16px', border: '3px solid rgba(255,255,255,0.85)', boxShadow: '0 10px 0 rgba(0,0,0,0.35)' },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 26, color: '#fff', letterSpacing: 0.5, lineHeight: 1, whiteSpace: 'nowrap' }, up(name)),
      h('div', { marginTop: 4, fontFamily: MONO, fontWeight: 600, fontSize: 16, letterSpacing: 2, color: 'rgba(255,255,255,0.9)', whiteSpace: 'nowrap' }, sub)),
    h('div', { width: 4, height: 34, background: col }), h('div', { width: 22, height: 10, borderRadius: 11, background: hexA(col, 0.55) })); }
function tile(x, y, w, hh, label, value, p, hot) { return at(x, y, { width: w, height: hh, borderRadius: 18, background: hot ? 'rgba(242,201,76,0.12)' : S.tile, border: `2px solid ${hot ? S.gold2 : S.line}`, flexDirection: 'column', justifyContent: 'center', padding: '0 22px', opacity: clamp(p * 2), transform: tf(0, 24 * (1 - E.expo(p))) },
  mono(label, 17, S.gold, 5), h('div', { marginTop: 4, fontFamily: SANS, fontWeight: 600, fontSize: fitW(value, w - 44, 32, 20, 0.52), color: S.white, lineHeight: 1.1 }, value)); }
/* the caption: the sentence on screen, the words already said in white, the one being said in gold, the rest dim */
function caption(t, s, x, y, w) { const words = s.say.split(/\s+/), p = clamp((t - s.t) / Math.max(0.5, s.secs)), n = words.length, cur = Math.min(n - 1, Math.floor(p * n));
  const fs = s.say.length > 130 ? 29 : s.say.length > 90 ? 33 : 37;
  return at(x, y, { width: w, flexWrap: 'wrap', ...rise(t, s.t - 0.1, { dy: 16, dur: 0.35 }) }, ...words.map((wd, i) => h('div', { fontFamily: SANS, fontWeight: 600, fontSize: fs, lineHeight: 1.28, marginRight: 11,
    color: i < cur ? S.white : i === cur ? S.gold : 'rgba(244,246,248,0.42)' }, wd))); }
/* the lifelike narrator on a live host camera: a slow push-in, a lean into the mic on every word (the voice's own loudness), its
   ring lit with the team's color while it talks, a level meter under it */
const CW = 192, CH = 240; /* Dec 25: under the floor, not over its left baseline */
function hostCam(t, R, pose, mo, mp, my) { const src = pose[0], mp_ = pose.mouth, mi = mp_ ? Math.min(mp_.length - 1, Math.round(clamp(mo) * (mp_.length - 1))) : 0, pt = mp_ && mp_[mi]; const a = R.t, ring = R.m.ring || S.gold, z = lerp(1.04, 1.12, E.inOut(prog(t, a, R.end - a))) + 0.018 * clamp(mo), x0 = 36, y0 = my;
  const iw = Math.round(CW * z), ih = Math.round(CH * z), ix = Math.round((CW - iw) / 2 + 4 * Math.sin(t * 0.7)), iy = Math.round((CH - ih) * 0.3);
  const card = at(x0, y0, { width: CW, height: CH, borderRadius: 26, overflow: 'hidden', border: `4px solid ${ring}`, boxShadow: `0 0 ${Math.round(14 + 46 * clamp(mo))}px ${hexA(ring, 0.55 + 0.35 * clamp(mo))}, 0 18px 0 rgba(0,0,0,0.4)`,
      opacity: clamp(mp * 2), transform: tf(-220 * (1 - mp), 0, lerp(0.75, 1, mp)) },
    at(ix, iy, {}, img(src, { width: iw, height: ih })),
    pt ? at(Math.round(ix + pt.x * iw / Mo.SCALE_W), Math.round(iy + pt.y * iw / Mo.SCALE_W), {}, img(pt.src, { width: Math.round(pt.w * iw / Mo.SCALE_W), height: Math.round(pt.h * iw / Mo.SCALE_W) })) : null,
    at(0, CH - 96, { width: CW, height: 96, background: 'linear-gradient(180deg, rgba(10,14,19,0) 0%, rgba(10,14,19,0.75) 100%)' }),
    at(14, 14, { alignItems: 'center', borderRadius: 10, background: 'rgba(10,14,19,0.72)', padding: '5px 10px' }, h('div', { width: 10, height: 10, borderRadius: 5, background: PIN_RED, marginRight: 8, opacity: 0.55 + 0.45 * Math.abs(Math.sin(t * 3)) }), mono('LIVE', 15, S.white, 4)));
  /* the level meter rides inside the card's foot, so nothing below it moves */
  const bars = Array.from({ length: 11 }, (_, i) => { const v = clamp(mo * (0.55 + 0.45 * Math.abs(Math.sin(t * 9 + i * 1.7)))), hh = Math.round(4 + 26 * v);
    return at(x0 + 18 + i * 15, y0 + CH - 18 - hh, { width: 9, height: hh, borderRadius: 5, background: i % 3 === 1 ? ring : S.gold, opacity: clamp(mp * 2) * (0.5 + 0.5 * v) }); });
  return [card, ...bars]; }
function readFrame(t, P, R, AS) { const r = R.r, st = AS.stage[R.i], pose = AS.poses[R.m.key], out = [], a = R.t, segs = R.segs, kids = [];
  const seg = [...segs].reverse().find(s => t >= s.t - 0.05) || null, k = seg ? seg.k : 'pre', saw = kk => segs.some(s => s.k === kk && t >= s.t - 0.05);
  const pw = R.pw, tm = R.tm, n = P.reads.length, G = r.mode === 'game';
  /* the heading */
  out.push(at(64, 162, rise(t, a + 0.05, { dy: -16 }), mono(G ? ['THE LEAD READ', r.holiday ? up(r.holiday) : null, LEAGUE_LAB[r.sp] || up(r.sp)].filter(Boolean).join('  ·  ') : `READ ${R.i + 1} OF ${n}  ·  ${up(r.kind || 'Best 3')}  ·  ${up(r.sp)}`, 24, S.gold, 6)));
  const mt = `${up(r.away.name)} AT ${up(r.home.name)}`;
  out.push(at(64, 198, { width: W - 128, ...rise(t, a + 0.12, { dy: 22 }) }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(mt, W - 128, 66, 34, 0.72), lineHeight: 1, letterSpacing: -1.5, color: S.white, whiteSpace: 'nowrap' }, mt)));
  /* the stage, pushing in */
  /* Dec 25: the stage's empty sky (its top 20%) sits behind the heading and the whole floor, near sideline included, stands above the
     narrator, so neither baseline name is covered */
  const pin = E.expo(prog(t, a + 0.15, 0.9)), K0 = 0.88, zoom = K0 * lerp(1.0, 1.075, E.inOut(prog(t, a, R.end - a))), sy = 292, drift = 8 * Math.sin((t - a) * 0.5), sky = st.h * 0.2;
  const ox = (W - st.w * zoom) / 2 + drift, oy = sy - sky * zoom - (zoom - K0) * (st.h - sky) * 0.35;
  kids.push(at(Math.round(ox), Math.round(oy + 60 * (1 - pin)), { opacity: clamp(pin * 1.6) }, img(st.src, { width: Math.round(st.w * zoom), height: Math.round(st.h * zoom) })));
  const pj = (u, v, z) => { const [x, y] = st.proj(u, v, z); return [ox + x * zoom, oy + y * zoom]; };
  /* the pick's side glows, its words float over it in gold */
  const sp = st.spots, side = pw.side, mid = side === 'a' ? [sp.len * 0.18, sp.mid[1]] : side === 'h' ? [sp.len * 0.82, sp.mid[1]] : sp.mid;
  if (saw('what') && pw.show) { const s0 = segs.find(s => s.k === 'what').t, p = prog(t, s0, 0.5), [gx, gy] = pj(mid[0], mid[1], 0), lab = `${pw.show}${r.price ? '  ' + shownPrice(r.price) : ''}`, bw = Math.max(300, lab.length * 28 + 70);
    /* a breakdown's plates and pins need the same air: the pick steps aside for them and comes back for the why */
    const clr = G ? (x => { const f = kk => segs.find(z => z.k === kk), o = f('tape') || f('out'), w = f('why'); return o ? Math.max(1 - prog(t, o.t, 0.25), w ? prog(t, w.t, 0.4) : 0) : 1; })() : 1;
    kids.push(at(Math.round(gx - 230), Math.round(gy - 70), { width: 460, height: 150, borderRadius: 75, background: 'radial-gradient(ellipse, rgba(242,201,76,0.6) 0%, rgba(242,201,76,0) 70%)', opacity: clamp(p) * (0.65 + 0.35 * Math.sin(t * 3)) }));
    kids.push(at(Math.round((W - bw) / 2), sy - 6 + Math.round(5 * Math.sin(t * 1.7)), { width: bw, height: 72, borderRadius: 36, background: K.FOIL_X, alignItems: 'center', justifyContent: 'center', border: `3px solid ${S.bg}`, opacity: clamp(p * 2) * clr, transform: tf(0, -30 * (1 - E.back(p)), lerp(0.5, 1, E.back(p))), boxShadow: '0 14px 0 rgba(0,0,0,0.35)' },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 38, color: T.ink, letterSpacing: -0.5 }, lab))); }
  /* who's out: red pins on their team's end */
  if (saw('out') && !(G && saw('why') && t > segs.find(s => s.k === 'why').t + 0.2)) { const s0 = segs.find(s => s.k === 'out').t; ['a', 'h'].forEach(sd => { (r.out?.[sd] || []).slice(0, 2).forEach((x, j) => { const [u, v] = sp[sd][j], [px, py] = pj(u, v, 0);
      kids.push(pinAt(px, py, lastName(x.n), `${up(x.st || 'OUT')}${x.pos ? ' · ' + x.pos : ''}`, PIN_RED, prog(t, s0 + 0.25 + j * 0.22 + (sd === 'h' ? 0.5 : 0), 0.45), t)); }); }); }
  if (G) kids.push(...gameStage(t, r, segs, sp, pj, sy));
  out.push(...kids);
  /* the narrator and its caption */
  const mo = AS.mouth(t), blink = ((t + R.i * 1.3) % 3.6) < 0.12 ? 1 : 0, mi = Math.round(clamp(mo) * (MOUTHS - 1)) + blink * MOUTHS, bob = 4 * mo + 3 * Math.sin(t * 2.1);
  const mp = E.back(prog(t, a + 0.35, 0.6)), mx = 14, my = 630;
  out.push(at(0, my - 12, { width: W, height: 262, background: 'linear-gradient(180deg, rgba(10,14,19,0) 0%, rgba(10,14,19,0.82) 14%, rgba(10,14,19,0.9) 100%)' }));
  if (R.m.photo) out.push(...hostCam(t, R, pose, mo, mp, my));
  else out.push(at(mx, my - 40 - bob, { opacity: clamp(mp * 2), transform: tf(-200 * (1 - mp), 0, lerp(0.7, 1, mp)) }, img(pose[mi], { width: 300, height: 300 })));
  /* Dec 25 (Chris: "we don't need captions"): no words under the narrator; its name on the call and its voice as a live waveform */
  const cx = R.m.photo ? 252 : 300, ring = R.m.ring || S.gold, nm = R.m.photo ? up(R.m.name) : Mz.plate(R.m), team = pw.side === 'a' ? r.away.name : pw.side === 'h' || G ? r.home.name : '';
  out.push(at(cx, my + 10, { opacity: clamp(mp * 2), alignItems: 'center', ...rise(t, a + 0.45, { dx: 30, dy: 0 }) }, h('div', { width: 12, height: 12, borderRadius: 6, background: PIN_RED, marginRight: 12, opacity: 0.5 + 0.5 * clamp(mo * 2) }), mono(`ON THE CALL${team ? '  ·  ' + up(team) : ''}`, 17, S.gold, 4)));
  out.push(at(cx, my + 38, { width: W - cx - 48, ...rise(t, a + 0.5, { dx: 40, dy: 0 }) }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(nm, W - cx - 48, 78, 40, 0.7), lineHeight: 1, letterSpacing: -1, color: S.white, whiteSpace: 'nowrap' }, nm)));
  const NB = 30, bw = Math.floor((W - cx - 48) / NB);
  for (let i = 0; i < NB; i++) { const c = Math.abs(i - (NB - 1) / 2) / ((NB - 1) / 2), v = clamp(mo * (1 - 0.55 * c) * (0.55 + 0.45 * Math.abs(Math.sin(t * 11 + i * 0.9)))), hh = Math.round(6 + 54 * v);
    out.push(at(cx + i * bw, my + 182 - hh / 2, { width: bw - 6, height: hh, borderRadius: 4, background: i % 4 === 1 ? ring : S.gold, opacity: clamp(mp * 2) * (0.35 + 0.65 * v) })); }
  
  /* the four W's and the story under them */
  const y0 = 884, tw = (W - 128 - 16) / 2;
  const when = tm ? tm.show : 'TBA', where = [r.venue, r.city].filter(Boolean).join(' · ') || 'TBA';
  if (saw('open')) { const s0 = segs.find(s => s.k === 'open').t; out.push(tile(64, y0, tw, 62, 'WHEN', when, prog(t, s0 + 0.2, 0.45), k === 'open'), tile(64 + tw + 16, y0, tw, 62, 'WHERE', where, prog(t, s0 + 0.5, 0.45), k === 'open')); }
  if (saw('what') && pw.show) { const s0 = segs.find(s => s.k === 'what').t, who = (r.chars || []).slice(0, 2).join(' + ') + ((r.chars || []).length > 2 ? ` +${r.chars.length - 2}` : '');
    out.push(tile(64, y0 + 72, tw, 62, 'WHAT', `${pw.show}${r.price ? ' · ' + shownPrice(r.price) : ''}${r.p ? ' · ' + Math.round(r.p * 100) + '%' : ''}`, prog(t, s0 + 0.2, 0.45), k === 'what'),
      tile(64 + tw + 16, y0 + 72, tw, 62, 'WHO CALLED IT', who || 'THE DESK', prog(t, s0 + 0.5, 0.45), k === 'what')); }
  const py = y0 + 148;
  if (G) { out.push(...gamePanel(t, r, segs, k, saw, y0, py, tw)); if (k !== 'out') return out; }
  if (k === 'out' || k === 'how') { const s0 = segs.find(s => s.k === 'out').t, rows = [...(r.out?.a || []).slice(0, 2).map(x => [r.away.ab, x]), ...(r.out?.h || []).slice(0, 2).map(x => [r.home.ab, x])];
    out.push(at(64, py, rise(t, s0, { dy: 12 }), mono('WHO\'S OUT', 18, PIN_RED, 5)));
    rows.forEach(([ab, x], j) => out.push(at(64 + (j % 2) * (tw + 16), py + 28 + Math.floor(j / 2) * 36, { width: tw, ...rise(t, s0 + 0.15 + j * 0.12, { dx: -30, dy: 0 }) },
      h('div', { fontFamily: SANS, fontWeight: 600, fontSize: 25, color: S.white }, `${ab}  ${cut(x.n, 20)}`), h('div', { marginLeft: 10, fontFamily: MONO, fontSize: 18, color: PIN_RED, letterSpacing: 2, marginTop: 6 }, up(x.st || 'OUT')))));
    if (!rows.length) out.push(at(64, py + 32, {}, h('div', { fontFamily: SANS, fontSize: 26, color: S.soft }, 'Nobody who matters is on the report.')));
    if (k === 'how' && r.how) { const s1 = segs.find(s => s.k === 'how').t; out.push(at(64, py + 96, { width: W - 128, ...rise(t, s1, { dy: 14 }) },
      h('div', { fontFamily: SANS, fontWeight: 600, fontSize: 22, lineHeight: 1.28, color: S.gold }, `HOW IT MOVES IT  ·  ${cut(r.how, 110)}`))); } }
  if (k === 'why') { const ws = segs.filter(s => s.k === 'why'); out.push(at(64, py, rise(t, ws[0].t, { dy: 12 }), mono('WHY', 18, S.green, 5)));
    (r.why || []).slice(0, 2).forEach((w, j) => { out.push(at(64, py + 28 + j * 60, { width: W - 128, alignItems: 'flex-start', ...rise(t, ws[0].t + j * 1.2, { dx: -40, dy: 0 }) },
      h('div', { width: 14, height: 14, borderRadius: 7, background: S.green, marginTop: 10, marginRight: 16 }),
      h('div', { width: W - 128 - 30, fontFamily: SANS, fontSize: 23, lineHeight: 1.26, color: S.soft }, cut(w, 120)))); }); }
  return out; }

/* the rail: the call, each read, the desk */
function rail(t, P) { const parts = [['The call', 0], ...P.reads.map(R => [R.r.mode === 'game' ? 'The game' : `Read ${R.i + 1}`, R.t]), ['The desk', P.at.close]], ends = [...parts.slice(1).map(p => p[1]), P.total];
  const cur = parts.filter(p => t >= p[1]).length - 1, cw = Math.floor((W - 128 - (parts.length - 1) * 18) / parts.length);
  return at(64, 1192, { width: W - 128, justifyContent: 'space-between' }, ...parts.map(([l, s], i) => { const on = i === cur, done = i < cur, fill = on ? prog(t, s, ends[i] - s) : done ? 1 : 0;
    return h('div', { width: cw, flexDirection: 'column' },
      h('div', { width: cw, height: 4, background: S.line2, position: 'relative' }, at(0, 0, { width: Math.round(cw * fill), height: 4, background: on ? S.green : S.gold2 })),
      h('div', { marginTop: 12, fontFamily: DISP, fontWeight: 900, fontSize: 30, color: on ? S.green : done ? S.gold : S.dim }, String(i + 1).padStart(2, '0')),
      h('div', { marginTop: 2, fontFamily: SANS, fontSize: 22, color: on ? S.white : S.mute }, l)); })); }

/* the close: the broadcast's own, with the ask on it and the mascot still on camera, saying it */
function closeFrame(t, P, AS) { const out = Bc.partClose(t, P), R = P.reads[P.reads.length - 1]; if (!P.ask || !R || !R.m.photo) return out; const pose = AS.poses[R.m.key], a = P.at.close, mo = AS.mouth(t), mp = E.back(prog(t, a + 0.1, 0.5)), my = 900, tm = R.pw.side === 'a' ? R.r.away : R.r.home;
  out.push(...hostCam(t, { t: a, end: P.total, m: R.m }, pose, mo, mp, my), at(252, my + 62, { opacity: clamp(mp * 2), ...rise(t, a + 0.3, { dx: 30, dy: 0 }) }, mono(up(tm.name), 20, S.gold, 5)),
    at(252, my + 96, { width: 520, ...rise(t, a + 0.35, { dx: 30, dy: 0 }) }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(up(R.m.name), 520, 64, 34, 0.7), lineHeight: 1, letterSpacing: -1, color: S.white, whiteSpace: 'nowrap' }, up(R.m.name)))); return out; }

/* ── one frame of the whole video ── */
export function frameAt(t, P, AS, shape = 'tall') { const xf = PACE.xf, kids = [], A = AS.bc;
  const part = (s, e, fn) => { if (t < s - 0.01 || t > e + xf) return; const o = t > e ? 1 - prog(t, e, xf) : 1;
    kids.push(at(0, 0, { width: W, height: H, opacity: o, transform: `translate(0px, ${(-24 * prog(t, e, xf)).toFixed(1)}px)` }, ...fn())); };
  part(0, (P.reads[0] ? P.reads[0].t : P.at.close) - xf, () => Bc.partCall(t, P, { kicker: P.kicker }));
  for (const R of P.reads) part(R.t, R.end - xf, () => readFrame(t, P, R, AS));
  part(P.at.close, P.total + 1, () => closeFrame(t, P, AS));
  kids.push(...Bc.header(t, P.day || ''), at(0, 0, { width: Math.round(W * clamp(t / P.total)), height: 7, background: `linear-gradient(90deg, ${S.gold2}, ${S.gold})` }), rail(t, P), Bc.legal());
  if (AS.sample) kids.push(at(W - 64 - 300, 166, { width: 300, justifyContent: 'flex-end' }, mono('SAMPLE · NOT A PICK', 18, S.red, 4)));
  const hits = P.hook.map((_, i) => -0.22 + i * 0.4), fl = Math.max(0, ...hits.map(s => t >= s && t < s + 0.14 ? 0.16 * (1 - (t - s) / 0.14) : 0));
  if (shape === 'feed') return h('div', { width: W, height: H, position: 'relative', background: S.bg }, A.page ? at(-90, -90, {}, img(A.page, { width: W + 180, height: H + 180 })) : null, ...kids,
    fl > 0.005 ? at(0, 0, { width: W, height: H, background: `rgba(255,248,225,${fl.toFixed(3)})` }) : null);
  const D = Bc.dims('tall'), pg = 90 * ((t * 0.05) % 1);
  return h('div', { width: D.w, height: D.h, position: 'relative', background: S.bg },
    A.pageTall ? at(-90 + pg * 0.6, -90 + pg, {}, img(A.pageTall, { width: D.w + 180, height: D.h + 180 })) : null,
    ...Bc.bandTop(t, D, P.day || ''), at(0, D.top, { width: W, height: H }, ...kids), ...Bc.bandBottom(t, D),
    fl > 0.005 ? at(0, 0, { width: D.w, height: D.h, background: `rgba(255,248,225,${fl.toFixed(3)})` }) : null); }

/* ── assets for one video: the Broadcast's page, each read's stage, each narrator's poses, the mouth's motion from the voice ── */
async function prep(P, voice) { const bc = await Bc.assets(); if (!bc) return null; const R = bc.R, stage = [], poses = {};
  for (const X of P.reads) { stage.push(await stageOf(X.r, R)); if (!poses[X.m.key]) poses[X.m.key] = posesOf(X.m, R); }
  const env = voice ? voice.env : null, mouth = t => { if (!env) return 0; const i = Math.floor(t * FPS); return env[i] || 0; };
  return { bc, R, stage, poses, mouth, fonts: bc.fonts }; }
/* the voice's loudness per frame → how far the mouth opens (a little lag and smoothing, so it chews, not flickers) */
function mouthEnv(x, sr, len) { const n = Math.ceil(len * FPS), out = new Float32Array(n), per = sr / FPS; let pk = 1e-6;
  for (let i = 0; i < n; i++) { let s = 0; const a = Math.floor(i * per), b = Math.min(x.length, Math.floor((i + 1) * per)); for (let j = a; j < b; j++) s += x[j] * x[j]; out[i] = b > a ? Math.sqrt(s / (b - a)) : 0; pk = Math.max(pk, out[i]); }
  let y = 0; for (let i = 0; i < n; i++) { const v = Math.min(1, (out[i] / pk) * 1.6); y = v > y ? y + (v - y) * 0.7 : y + (v - y) * 0.35; out[i] = y < 0.08 ? 0 : y; } return out; }

/* ── drawing: worker threads, frames piped to ffmpeg in order (as The Broadcast) ── */
async function drawOne(P, AS, t, shape) { const D = shape === 'feed' ? { w: W, h: H } : Bc.dims('tall'), svg = await AS.R.satori(frameAt(t, P, AS, shape), { width: D.w, height: D.h, fonts: AS.fonts });
  const px = new AS.R.Resvg(svg, { fitTo: { mode: 'width', value: D.w } }).render().pixels; return px.buffer.slice(px.byteOffset, px.byteOffset + px.byteLength); }
if (!isMainThread && workerData && workerData.tdReads) { (async () => { const { spec, lens, envBuf, shape, sample } = workerData, P = plan(spec, lens); P.day = spec.day || '';
  const AS = await prep(P, envBuf ? { env: new Float32Array(envBuf) } : null); AS.sample = sample;
  /* resvg's pixels live outside the JS heap, so the collector never feels them: collect by hand every few frames or the thread
     grows by gigabytes in a minute */
  let gc = null; try { v8.setFlagsFromString('--expose_gc'); gc = vm.runInNewContext('gc'); } catch (e) { gc = null; } let k = 0;
  parentPort.on('message', async i => { try { if (gc && ++k % 4 === 0) gc(); const ab = await drawOne(P, AS, i / FPS, shape); parentPort.postMessage({ i, ab }, [ab]); } catch (e) { parentPort.postMessage({ i, err: String(e && e.stack || e) }); } });
  parentPort.postMessage({ ready: true }); })(); }

/* Dec 25 (Chris: "words like jr… you actually have to say junior… make pauses where necessary like when there's a question, or : ,
   etc… it needs to feel natural"): what the voice reads is the written line made speakable (suffixes, abbreviations, symbols), then
   cut at every question mark, colon, semicolon, dash and sentence end, each piece said on its own with a real beat after it. Commas
   stay inside a piece, where the voice already breathes. Decimals (225.5) never split. */
const SAYS = [[/\b76ers\b/g, 'Sixers'], [/\b49ers\b/g, 'Forty Niners'], [/\.com\b/gi, ' dot com'],
  [/\bJr\.(?=\s*$)/g, 'junior.'], [/\bJr\b\.?/g, 'junior'], [/\bSr\.(?=\s*$)/g, 'senior.'], [/\bSr\b\.?/g, 'senior'],
  [/\b(?<=[A-Z][a-z]+\s)III\b/g, 'the third'], [/\b(?<=[A-Z][a-z]+\s)II\b/g, 'the second'], [/\b(?<=[A-Z][a-z]+\s)IV\b/g, 'the fourth'],
  [/\bSt\.\s+(?=[A-Z])/g, 'Saint '], [/\bFt\.\s+(?=[A-Z])/g, 'Fort '], [/\bMt\.\s+(?=[A-Z])/g, 'Mount '], [/\bvs?\.\s/gi, 'versus '],
  [/\bD\/ST\b/g, 'defense'], [/\bO\/U\b/g, 'over under'], [/\s&\s/g, ' and '], [/\bNo\.\s*(\d)/g, 'number $1'], [/\s+/g, ' ']];
export const spoken = text => SAYS.reduce((x, [re, to]) => x.replace(re, to), String(text || '')).trim();
const BEAT = { '?': 0.5, ':': 0.36, ';': 0.32, '—': 0.3, '–': 0.3, '-': 0.3, '.': 0.3, '!': 0.32 };
export function paced(parts) { const out = [];
  parts.forEach(p => { const txt = spoken(p.text), bits = txt.match(/[^.!?:;—–]+(?:[.!?]+(?=\s|$)|[:;](?=\s)|\s[—–-](?=\s)|[—–](?=\s)|$)|\S+/g) || [txt];
    const pieces = bits.map(b => b.trim()).filter(b => /[a-z0-9]/i.test(b));
    pieces.forEach((b, j) => { const end = b.slice(-1), last = j === pieces.length - 1, gap = last ? Math.max(p.gap || 0.16, end === '?' ? BEAT['?'] : 0) : (BEAT[end] || 0.22);
      out.push({ ...p, text: b.replace(/\s[—–-]$/, ','), gap, lift: end === '?' ? (p.lift || 3.5) : 0 }); }); });
  return out; }

/* Dec 25 (Chris: "make the voice match the mascot… aggressive like a wwf wrestler… not human but superhero/super mascot vibes"):
   every narrator line goes through the mascot chain: the voice dropped to the character's size (its registry pitch, formants and
   all, so it sounds like a big creature, not a deep man), a sub-octave layer under it for weight, soft-clipped grit, a doubled
   chorus so it sounds larger than one throat, then hard compression. Pitch-only, so each line keeps its length and the mouth
   timing. If this ffmpeg has no rubberband, the same drop is made with a rate change and a tempo fix. */
const mascotChain = (P, rb) => { const drop = q => rb ? `rubberband=pitch=${q}:pitchq=quality` : `asetrate=${Math.round(48000 * q)},aresample=48000,atempo=${(1 / q).toFixed(4)}`;
  return `aresample=48000,${drop(P)},asplit=2[d][s];[s]${drop(0.5)},lowpass=f=280,volume=0.3[sub];[d][sub]amix=inputs=2:normalize=0,highpass=f=55,volume=2.0,asoftclip=type=atan,chorus=0.7:0.9:32:0.32:0.28:1.6,acompressor=threshold=-18dB:ratio=4:attack=5:release=90:makeup=3,aresample=24000`; };
let RB = null;
function mascotize(file, P, env) { if (!P || P >= 0.995 || env.MASCOT_VOICE === 'off') return; const ff = env.FFMPEG_PATH || 'ffmpeg';
  if (RB === null) { const f = spawnSync(ff, ['-hide_banner', '-filters'], { encoding: 'utf8' }); RB = /\brubberband\b/.test(String(f.stdout)); }
  const tmp = file.replace(/\.wav$/, '.m.wav'), r = spawnSync(ff, ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', '-i', file, '-filter_complex', mascotChain(P, RB), '-ac', '1', '-c:a', 'pcm_s16le', tmp], { encoding: 'utf8', timeout: 60000 });
  if (r.status === 0 && existsSync(tmp)) { writeFileSync(file, readFileSync(tmp)); rmSync(tmp, { force: true }); } else log('mascot voice skipped:', String(r.stderr || '').slice(0, 160)); }

/* the voice track: each sentence placed at its start on one timeline (24 kHz mono) */
export async function voiceTrack(spec, dir, env = process.env, said = new Map()) { if (!ttsOk(env)) { log('no voice model on the worker, captions only'); return null; }
  const reads = (spec.reads || []).slice(0, MAX_READS), jobs = [];
  reads.forEach((r, i) => { const m = castOf(r, env);
    const sp = +(env.READS_SPEED || 1.0);
    script(r, i, reads.length).forEach((s, j) => jobs.push({ pitch: m.pitch, parts: paced(s.parts).map(p => ({ ...p, speed: +((p.speed || 1) * sp).toFixed(3) })), voice: m.voice, out: path.join(dir, `v${i}_${j}_${said.size}.wav`) })); });
  /* said: the lines already spoken in this video, so telling it shorter only speaks the lines that changed */
  const keyOf = j => JSON.stringify([j.parts, j.voice, j.pitch]), fresh = jobs.filter(j => !said.has(keyOf(j))), made = fresh.length ? speak(fresh, dir, env) : []; if (!made || made.some(g => !g)) return null;
  fresh.forEach((j, q) => { mascotize(j.out, j.pitch, env); said.set(keyOf(j), { ...made[q], out: j.out }); }); const got = jobs.map(j => said.get(keyOf(j))); jobs.forEach((j, q) => { j.out = got[q].out; }); const lens = got.map(g => g.secs);
  const P = plan(spec, lens);
  /* Dec 25 · a breakdown has more to say than a read; a Story stops at 60 s, so one that runs long is told again a little shorter */
  if (P.total > 58.5) { const L = reads.find(r => r.mode === 'game' && (r.trim || 0) < 3); if (L) { L.trim = (L.trim || 0) + 1; log(`${P.total.toFixed(1)} s is too long for a Story, shorter this time`); return voiceTrack(spec, dir, env, said); } }
  const sr = got[0].sr || 24000, all = new Float32Array(Math.ceil((P.total + 0.5) * sr)); let q = 0;
  for (const R of P.reads) for (const s of R.segs) { const { x } = readWav(jobs[q++].out), o = Math.round(s.t * sr); for (let i = 0; i < x.length && o + i < all.length; i++) all[o + i] += x[i] * 0.95; }
  const file = path.join(dir, 'voice.wav'); writeWav(file, all, sr); return { file, lens, sr, env: mouthEnv(all, sr, P.total), P }; }

export async function render(spec, opt = {}) { const env = opt.env || process.env, shape = opt.shape || Bc.shapeOf(env), dir = mkdtempSync(path.join(os.tmpdir(), 'tdr-')), t0 = Date.now();
  try { const voice = opt.voice === false ? null : await voiceTrack(spec, dir, env); if (!voice && opt.needVoice) { log('no voice, no read'); return null; }
    const P = voice ? voice.P : plan(spec, null); P.day = spec.day || '';
    const D = shape === 'feed' ? { w: W, h: H } : Bc.dims('tall'), n = Math.round(P.total * FPS), out = path.join(dir, 'frames.mp4');
    const ff = spawn(env.FFMPEG_PATH || 'ffmpeg', Bc.ffArgs(out, FPS, D.w, D.h), { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '', dead = false;
    ff.stderr.on('data', d => { err += d; }); const done = new Promise(res => ff.on('close', res)); ff.on('error', e => { dead = true; err += e.message; }); ff.stdin.on('error', () => { dead = true; });
    const write = async ab => { if (!ff.stdin.write(Buffer.from(ab))) await new Promise(r => ff.stdin.once('drain', r)); };
    const nw = Math.max(1, Math.min(opt.workers ?? os.cpus().length, 4)), pool = new Set(), got = new Map(); let next = 0, sent = 0, fail = null, wake = null; const ping = () => { if (wake) { const w = wake; wake = null; w(); } };
    const envBuf = voice ? voice.env.buffer.slice(0) : null, idle = [], CAP = 12, RECYCLE = 60;
    /* at most CAP frames waiting for ffmpeg (a 1080×1920 frame is 8 MB), and every thread retired after RECYCLE frames: resvg-js 2.6
       keeps each frame's pixels until its thread ends (measured Dec 24: about 20 MB a frame, never given back), so a 35-second video
       drawn on four long-lived threads ran past 16 GB */
    const feed = () => { while (idle.length && sent < n && sent - next < CAP) { const w = idle.shift(); if (!pool.has(w) || w.__n >= RECYCLE) continue; w.__n++; w.__out++; w.postMessage(sent++); } };
    const spawnW = () => { const w = new Worker(new URL(import.meta.url), { workerData: { tdReads: true, spec, lens: voice ? voice.lens : null, envBuf: envBuf ? envBuf.slice(0) : null, shape, sample: !!opt.sample } });
      w.__n = 0; w.__out = 0; pool.add(w); w.on('error', e => { fail = String(e && e.message || e); ping(); });
      w.on('message', m => { if (m.ready) { idle.push(w, w); feed(); return; } if (m.err) fail = m.err; else got.set(m.i, m.ab); w.__out--;
        if (w.__n >= RECYCLE) { if (w.__out <= 0) { pool.delete(w); w.terminate(); if (sent < n) spawnW(); } } else idle.push(w); feed(); ping(); }); };
    for (let k = 0; k < nw; k++) spawnW();
    try { while (next < n && !dead) { if (fail) throw new Error(fail); if (got.has(next)) { const ab = got.get(next); got.delete(next); await write(ab); next++; feed(); continue; } await new Promise(r => { wake = r; setTimeout(r, 2000); }); } }
    finally { for (const w of pool) w.terminate(); }
    ff.stdin.end(); const code = await done; if (code !== 0 || dead) { log('ffmpeg failed:', err.slice(0, 200)); return null; }
    const mixed = path.join(dir, 'out.mp4'); if (!await mixDown({ video: out, voice: voice && voice.file, opt, cues: cuesOf(P), total: P.total, to: mixed, dir, env })) return null;
    const mp4 = readFileSync(mixed); log(`${P.reads.length} reads · ${D.w}×${D.h} · ${P.total.toFixed(1)} s · voice ${voice ? 'on' : 'off'} · ${((Date.now() - t0) / 1000).toFixed(0)} s to make · ${(mp4.length / 1e6).toFixed(2)} MB`);
    let short = null; if (opt.short) try { short = await shortOf(P, { video: out, voice: voice && voice.file, opt, dir, env }); } catch (e) { log('the short cut:', String(e && e.message || e).slice(0, 160)); }
    return { mp4, P, len: P.total, w: D.w, h: D.h, voice: !!voice, short, secs: (Date.now() - t0) / 1000 }; }
  catch (e) { log('failed:', String(e && e.stack || e).slice(0, 400)); return null; }
  finally { rmSync(dir, { recursive: true, force: true }); } }
/* the sound: the voice on top, the music under it (it dips while the narrator talks), the machine's hits. → true when `to` is written */
async function mixDown({ video, voice, opt, cues, total, to, dir, env, vf }) { const Fx = await import('./soundfx.mjs'), sfx = path.join(dir, `sfx-${path.basename(to)}.wav`); writeFileSync(sfx, Fx.render(cues, total, { seed: 1224, peak: 0.35 }).wav);
  const a = ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', '-i', video], f = []; let k = 1, vi = -1, mi = -1, si = -1;
  if (voice) { a.push('-i', voice); vi = k++; } if (opt.track) { a.push('-ss', String(opt.trackStart || 0), '-i', opt.track); mi = k++; } a.push('-i', sfx); si = k++;
  const st = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo', L = total.toFixed(3);
  /* a broadcast voice: low rumble off, presence up, evened out, a touch of room */
  if (vi >= 0) f.push(`[${vi}:a]${st},highpass=f=85,equalizer=f=180:t=q:w=1:g=2,equalizer=f=3200:t=q:w=1.4:g=3.5,acompressor=threshold=0.08:ratio=3.5:attack=6:release=140:makeup=2.2,aecho=0.85:0.5:28:0.12,volume=1.3${mi >= 0 ? ',asplit=2[v1][v2]' : '[v1]'}`); /* no music → no second copy of the voice (an unused split fails the mix) */
  if (mi >= 0) f.push(`[${mi}:a]atrim=0:${L},asetpts=PTS-STARTPTS,loudnorm=I=-20:TP=-2:LRA=11,${st},afade=t=in:st=0:d=0.3,afade=t=out:st=${(total - 2).toFixed(2)}:d=2[m0]`,
    vi >= 0 ? '[m0][v2]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400:makeup=1[m]' : '[m0]anull[m]');
  f.push(`[${si}:a]${st},volume=-4dB[s]`);
  const ins = [vi >= 0 ? '[v1]' : '', mi >= 0 ? '[m]' : '', '[s]'].filter(Boolean);
  f.push(`${ins.join('')}amix=inputs=${ins.length}:duration=longest:normalize=0,alimiter=limit=0.9,apad[a]`); if (vf) f.push(`[0:v]${vf}[pic]`);
  /* vf: a re-cut picture is encoded again, to Instagram's published spec (closed groups of two seconds, no edit lists, 128 kbps sound) */
  const enc = vf ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-maxrate', '5M', '-bufsize', '10M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', String(FPS * 2), '-keyint_min', String(FPS * 2), '-sc_threshold', '0', '-bf', '0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-use_editlist', '0'] : ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k'];
  a.push('-filter_complex', f.join(';'), '-map', vf ? '[pic]' : '0:v', '-map', '[a]', ...enc, '-t', L, '-movflags', '+faststart', to);
  const r = spawnSync(env.FFMPEG_PATH || 'ffmpeg', a, { encoding: 'utf8', timeout: 300000 }); if (r.status !== 0) { log('mix failed:', String(r.stderr).slice(0, 300)); return false; } return true; }

/* ── Dec 25 · THE SHORT CUT, for Instagram. It refused both full videos today (57 seconds) with the two errors other developers get on
   anything past about 40 seconds (Meta's own forum), so every video also gets a cut under that (39 at most): the game, the read with whose it is
   and their record, the why, and the follow. The teams' records and who's out go in only when there's room. Whole scenes only, so no
   sentence is ever cut; the music runs straight through. It costs no second drawing: the same frames, cut and mixed again. ── */
export const SHORT = 39;
export function shortPlan(P, cap = SHORT) { if (!P || !P.reads || P.reads.length !== 1 || P.total <= cap) return null; const fr = t => Math.round(t * FPS), seg = P.reads[0].segs.filter(s => s.k !== 'follow'), end = fr(P.at.close - 0.35), title = fr(P.reads[0].t - 0.2);
  const W = seg.map((s, i) => ({ k: s.k, a: i ? fr(s.t - 0.2) : 0, b: i + 1 < seg.length ? fr(seg[i + 1].t - 0.2) : end })), [open, what, why] = ['open', 'what', 'why'].map(k => W.find(w => w.k === k)), close = { k: 'follow', a: end, b: fr(P.total) }; if (!open || !what || W[0] !== open) return null;
  const len = l => l.reduce((x, w) => x + w.b - w.a, 0) / FPS, card = title > 0 && title < open.b;
  /* the why comes before the talk of where and when: the title card names the game, and the time and channel stay on screen all through */
  const on = [[open, what, why], card && [{ ...open, a: title }, what, why], card && [{ ...open, k: 'title', b: title }, what, why], [open, what]].filter(l => l && l.every(Boolean)).map(l => [...l, close]).find(l => len(l) <= cap); if (!on) return null;
  for (const k of ['tape', 'out']) { const w = W.find(x => x.k === k); if (w && len([...on, w]) <= cap) on.push(w); }
  const cuts = on.sort((x, y) => x.a - y.a); return { cuts, len: +len(cuts).toFixed(3), at: t => { let o = 0; for (const w of cuts) { if (t * FPS >= w.a && t * FPS < w.b) return +((o + t * FPS - w.a) / FPS).toFixed(3); o += w.b - w.a; } return null; } }; }
async function shortOf(P, { video, voice, opt, dir, env }) { const S = shortPlan(P); if (!S) return null; let vf = null;
  if (voice) { const { sr, x } = readWav(voice), y = new Float32Array(Math.ceil((S.len + 0.5) * sr)); let o = 0; for (const w of S.cuts) { const a = Math.round(w.a / FPS * sr), n = Math.round((w.b - w.a) / FPS * sr); y.set(x.subarray(a, Math.min(a + n, x.length)), o); o += n; } vf = path.join(dir, 'voice-short.wav'); writeWav(vf, y, sr); }
  const cues = cuesOf(P).map(c => ({ ...c, t: S.at(c.t) })).filter(c => c.t != null), to = path.join(dir, 'short.mp4');
  if (!await mixDown({ video, voice: vf, opt, cues, total: S.len, to, dir, env, vf: `select='${S.cuts.map(w => `between(n,${w.a},${w.b - 1})`).join('+')}',setpts=N/${FPS}/TB` })) return null;
  const mp4 = readFileSync(to); log(`the short cut for Instagram: ${S.len.toFixed(1)} s (${S.cuts.map(w => w.k).join(', ')}) · ${(mp4.length / 1e6).toFixed(2)} MB`); return { mp4, len: S.len, keeps: S.cuts.map(w => w.k) }; }
/* one still, for checking a frame by eye */
export async function still(spec, t, opt = {}) { const shape = opt.shape || 'tall', P = plan(spec, opt.lens || null); P.day = spec.day || ''; const AS = await prep(P, null); AS.sample = !!opt.sample;
  if (opt.mouth != null) AS.mouth = () => opt.mouth;
  const D = shape === 'feed' ? { w: W, h: H } : Bc.dims('tall'), svg = await AS.R.satori(frameAt(t, P, AS, shape), { width: D.w, height: D.h, fonts: AS.fonts });
  return { png: Buffer.from(new AS.R.Resvg(svg, { fitTo: { mode: 'width', value: D.w } }).render().asPng()), P }; }
export { prep, drawOne };
