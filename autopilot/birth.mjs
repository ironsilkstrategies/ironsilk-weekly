/* ═══ A CHARACTER IS BORN · the family-news video (Dec 13) ═════════════════════════════════════════════════════════════════
   Dec 13, Chris: "make a video for whenever a character evolves or a new character is born… the architect was born this week…
   in the video it should explain and give a bio of what that character was born to do and a summary on how its ideology
   thinks". A birth or an evolution now goes out as its own 22-second piece, in The Broadcast's SRO look, drawn 1080×1920 so a
   Story keeps the whole frame and the feed's 4:5 window (y 285–1635) still holds everything that matters:
     01 THE NEWS (0–3.8 s): "A NEW / CHARACTER / IS BORN." slams in (or "THE JUDGE / HAD TO / EVOLVE."), then the character's
        own chip coin-flips in with its name and title
     02 THE BLOODLINE: its parents' chips slide in, gold lines draw down to the child, which lands with a flash; the tiles say
        how long it was in the womb, whose child it is, and that it's a rookie (for an evolution: the child that outdid it,
        its Gen and the Legacy it now plays at)
     03 BORN TO (WHAT CHANGED): its name huge in its own color, its archetype, and a cream slip with what it was built to do,
        straight from its bio, then how it earned its seat
     04 HOW IT THINKS: its creed in foil, then its temperament, what its record says about it and what it takes from its
        parents, as the SRO's green-check rows
     05 THE DESK: the whole cast, chip by chip, counting up to the live number with the new one ringed in gold, the address
        and "No promises. No politics. Just pressure."
   Every word comes off the public page (the character's bio, origin, creed, title and its family lines): nothing invented,
   no picks, no prices, no units. Above and below the 4:5 window, the Story's own bands: a live strip and a moving ticker.
   21+ and 1-800-MY-RESET on every frame. eventsOf(feed, today) finds the news on the page itself (an heir's kid.born, an
   evolved character's legacy.since), since the public page stopped carrying the womb's news when the beta ended on Dec 1.
   birthClip(e, feed, opt) hands back { mp4, music, sfx, w, h, len } like clip.cardClip, or null (the photo goes out). */
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as Soc from './social.mjs';
import * as K from './look.mjs';
import { chipStandalone } from './motion.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
export const W = 1080, H = 1920, FPS = 30, WIN = { top: 285, bot: 1635 };   /* the feed's 4:5 window inside the Story */
const log = (...a) => console.log('[birth]', ...a);
const { h, img, at, hexA, L: T } = K;
const S = { bg: '#0A0E13', tile: '#10151C', line: 'rgba(255,255,255,0.10)', line2: 'rgba(255,255,255,0.18)',
  white: '#F4F6F8', soft: 'rgba(244,246,248,0.84)', mute: 'rgba(244,246,248,0.58)', dim: 'rgba(244,246,248,0.32)',
  gold: '#F2C94C', gold2: '#C4932A', green: '#2FD67B' };
const DISP = 'Archivo', SANS = 'Plex', MONO = 'Mono', SLAB = K.DISPLAY, SLIPT = K.TEXT;

/* ── easing (as The Broadcast) ── */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const E = { out: t => 1 - Math.pow(1 - clamp(t), 3), expo: t => (t = clamp(t)) === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  back: t => { t = clamp(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); } };
const prog = (t, s, d) => clamp((t - s) / d);
const tf = (dx = 0, dy = 0, s = 1, r = 0) => `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${s.toFixed(4)})${r ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
const rise = (t, s, { dur = 0.5, dy = 60, dx = 0, s0 = 1, fn = E.expo } = {}) => { const p = fn(prog(t, s, dur));
  return { opacity: clamp(prog(t, s, dur * 0.55)), transform: tf(dx * (1 - p), dy * (1 - p), lerp(s0, 1, p)) }; };
const slam = (t, s, { dur = 0.38, s0 = 1.55 } = {}) => { const p = prog(t, s, dur); return { opacity: clamp(p * 3), transform: tf(0, 0, p < 1 ? lerp(s0, 1, E.back(p)) : 1) }; };
const fitW = (s, width, max, min, k) => Math.max(min, Math.min(max, Math.floor(width / (Math.max(1, String(s).length) * k))));
const txt = s => Soc.txt(s);
const up = s => txt(s).toUpperCase();
const cut = (s, n) => { s = txt(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const cap1 = s => { s = txt(s).trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], WD = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const ISO = /^(\d{4})-(\d{2})-(\d{2})/;
const dayTag = iso => { const m = ISO.exec(String(iso || '')); if (!m) return ''; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return `${WD[d.getUTCDay()]} · ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
const isHex = c => /^#[0-9a-f]{6}$/i.test(String(c || ''));
const colOf = c => isHex(c && c.color) ? c.color : S.gold;

/* ══ THE NEWS: found on the public page itself ═══════════════════════════════════════════════════════════════════════════
   a birth: an heir's kid.born ("born-<id>", as the womb names it); an evolution: a character's legacy {n, since, by}
   ("evolve-<id>-<n>"). Same ids as the womb's own news, so a post the beta already sent is never sent twice. */
const live = c => c && (c.name || c.v) && !(c.kid && c.kid.st === 'retired');
export function eventsOf(feed, today, days = 7) { const cs = (feed && Array.isArray(feed.characters) ? feed.characters : []).filter(c => c && c.v && c.name), out = [];
  const from = today && ISO.test(today) ? new Date(Date.parse(today.slice(0, 10) + 'T00:00:00Z') - (days - 1) * 864e5).toISOString().slice(0, 10) : '';
  const fresh = d => ISO.test(String(d)) && (!today || (String(d).slice(0, 10) >= from && String(d).slice(0, 10) <= today));
  for (const c of cs) { const k = c.kid;
    if (k && k.st !== 'retired' && fresh(k.born)) out.push({ id: 'born-' + c.v, t: 'born', d: String(k.born).slice(0, 10), who: txt(c.name), v: c.v, a: txt(k.a), b: txt(k.b), arch: txt(k.arch || '') });
    const g = c.legacy; if (g && +g.n >= 2 && fresh(g.since)) { const by = txt(g.by || ''), heir = cs.find(x => x.name === by && x.kid);
      const gen = heir && heir.kid.genBy === c.name && String(heir.kid.genAt || '').slice(0, 10) === String(g.since).slice(0, 10) ? (heir.kid.gen || null) : null;
      out.push({ id: `evolve-${c.v}-${+g.n}`, t: 'evolve', d: String(g.since).slice(0, 10), who: txt(c.name), v: c.v, n: +g.n, by, gen }); } }
  return out.sort((x, y) => x.d.localeCompare(y.d) || x.id.localeCompare(y.id)); }

/* ── the words: the character's own bio, sentence by sentence ── */
const sents = s => txt(s).replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z"“])/).map(x => x.trim()).filter(Boolean);
const same = (a, b) => { const w = s => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) || []), A = w(a), B = w(b); if (!A.size || !B.size) return false;
  let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.min(A.size, B.size) >= 0.6; };
const ORD = { first: '1ST', second: '2ND', third: '3RD', fourth: '4TH', fifth: '5TH' };
export function storyOf(e, feed) { if (!e || !e.who) return null; const cs = (feed && feed.characters) || [], c = cs.find(x => x.v === e.v) || cs.find(x => x.name === e.who);
  if (!c) return null; const k = c.kid || {}, bio = sents(c.bio), known = (c.retreat && c.retreat.mem && c.retreat.mem.known) || [];
  const birth = bio.find(s => /^Born\b/.test(s)), seat = bio.find(s => /earned its seat/i.test(s)), grew = bio.find(s => /grew up|arrived in/i.test(s));
  const temper = grew && /:/.test(grew) ? cap1(grew.split(':').slice(1).join(':')) : grew || '';
  const rest = bio.filter(s => s !== birth && s !== seat && s !== grew && !/dated back|joined the desk/i.test(s));
  const creed = sents(k.creed || ''), quote = creed[0] || (e.t !== 'born' ? (bio.filter(s => s.length <= 64).sort((x, y) => x.length - y.length)[0] || '') : '');
  const born = e.t === 'born' ? (rest[0] || creed.slice(1).join(' ') || '') : '';
  /* how it thinks: up to three lines, never the same thought twice */
  const think = [], add = (tag, s) => { s = txt(s).trim(); if (!s || s.length < 8 || think.length >= 3) return; if ([born, quote, ...think.map(x => x.s)].some(x => x && same(x, s))) return; think.push({ tag, s: cut(s, 110) }); };
  add('THE TEMPERAMENT', temper); creed.slice(1).forEach(s => add('THE CREED', s));
  if (e.t !== 'born') rest.forEach(s => add('HOW IT PLAYS', s));
  add('WHAT THE RECORD SAYS', known[0]); add('FROM ITS PARENTS', (k.family || [])[0]); if (e.t === 'born') rest.slice(1).forEach(s => add('HOW IT PLAYS', s));
  const by = e.t === 'evolve' && e.by ? cs.find(x => x.name === e.by) : null;
  const days = (/(\d+)\s+days in the womb/i.exec(txt(c.origin)) || [])[1], nth = (/their (first|second|third|fourth|fifth) child/i.exec(txt(c.bio)) || [])[1];
  const roster = cs.filter(live), me = roster.indexOf(c), cast = me >= 0 ? [...roster.slice(0, me), ...roster.slice(me + 1), c] : roster;
  const name = up(e.who), short = name.replace(/^THE\s+/, '');
  const nl = []; for (const w of name.split(' ')) { if (nl.length && (nl[nl.length - 1] + ' ' + w).length <= 13) nl[nl.length - 1] += ' ' + w; else nl.push(w); }
  const hook = e.t === 'born' ? ['A NEW', 'CHARACTER', 'IS BORN.'] : nl.length > 1 ? [...nl.slice(0, 2), 'HAD TO EVOLVE.'] : [name, 'HAD TO', 'EVOLVE.'];
  const tiles = e.t === 'born'
    ? [days && { v: days, l: 'days in the womb, reading every game' }, { v: nth ? ORD[nth.toLowerCase()] : 'HEIR', l: `child of ${txt(k.a).replace(/^The /, 'the ')} and ${txt(k.b).replace(/^The /, 'the ')}` }, { v: 'ROOKIE', l: 'three weeks to prove it in public' }].filter(Boolean)
    : [{ v: `LEGACY ${Math.max(2, Math.min(9, +e.n || 2))}`, l: 'a fresh book, earned again pick by pick' }, e.by && { v: e.gen && +e.gen >= 2 ? `GEN ${+e.gen}` : 'HEIR', l: `${e.by} outdid it` }, { v: 'PUBLIC', l: 'every record, losses included' }].filter(Boolean);
  const slip = e.t === 'born' ? born : `${e.by ? `Its child ${e.by} outdid it by so much that it` : 'It'} starts a fresh book: its confidence has to be earned again, pick by pick.`;
  return { t: e.t, e, c, name, short, color: colOf(c), title: up(c.title || ''), arch: up(k.arch || ''), hook, day: dayTag(e.d), slip: cut(slip, 150),
    seat: e.t === 'born' ? cut(seat || '', 120) : e.by && +e.gen >= 2 ? `${e.by} is Gen ${+e.gen} now: the child that outdid its parent.` : '', quote: cut(quote || c.title || '', 60), think,
    parents: e.t === 'born' ? [{ name: txt(k.a), color: isHex(k.ca) ? k.ca : S.gold, c: cs.find(x => x.name === k.a) }, { name: txt(k.b), color: isHex(k.cb) ? k.cb : S.gold, c: cs.find(x => x.name === k.b) }] : [],
    by, tiles: tiles.slice(0, 3), cast, count: roster.length }; }

/* ══ THE PLAN ════════════════════════════════════════════════════════════════════════════════════════════════════════ */
export const HIT = { first: -0.22, step: 0.4 };
export const PART = { news: 3.8, blood: 4.6, born: 4.6, think: 4.8, desk: 4.8, xf: 0.32 };
export function plan(st) { const a = { news: 0 }; a.blood = PART.news; a.born = a.blood + PART.blood; a.think = a.born + PART.born; a.desk = a.think + PART.think;
  return { at: a, total: +(a.desk + PART.desk).toFixed(2), st }; }
export function cuesOf(P) { const a = P.at, st = P.st, out = [{ t: 0, kind: 'boot', d: 0.6 }, { t: 0.05, kind: 'type', d: 0.5 }];
  st.hook.forEach((_, i) => out.push({ t: Math.max(0.02, HIT.first + i * HIT.step + 0.1), kind: 'stamp', d: 0.3, small: i < st.hook.length - 1, p: 0.3 + i * 0.2 }));
  out.push({ t: 1.6, kind: 'servo', d: 0.45, p: 0.5 }, { t: 2.05, kind: 'lock', p: 0.6 });
  out.push({ t: a.blood - 0.2, kind: 'sweep', d: 0.5 }, { t: a.blood + 0.3, kind: 'slide', d: 0.35, p: 0.35 }, { t: a.blood + 0.5, kind: 'slide', d: 0.35, p: 0.55 },
    { t: a.blood + 1.5, kind: 'stamp', d: 0.3, p: 0.7 }, { t: a.blood + 2.2, kind: 'count', d: 0.8, n: 8 });
  [0, 1, 2].forEach(i => out.push({ t: a.blood + 2.3 + i * 0.18, kind: 'blip', p: 0.4 + i * 0.15 }));
  out.push({ t: a.born - 0.2, kind: 'sweep', d: 0.5 }, { t: a.born + 0.2, kind: 'stamp', d: 0.3, p: 0.5 }, { t: a.born + 1.1, kind: 'slide', d: 0.4, p: 0.6 }, { t: a.born + 2.6, kind: 'blip', p: 0.6 });
  out.push({ t: a.think - 0.2, kind: 'sweep', d: 0.5 }, { t: a.think + 0.35, kind: 'lock', p: 0.5 });
  st.think.forEach((_, i) => out.push({ t: a.think + 1.4 + i * 0.5, kind: 'blip', p: 0.4 + i * 0.15 }));
  out.push({ t: a.desk - 0.2, kind: 'sweep', d: 0.5 }, { t: a.desk + 0.4, kind: 'count', d: 1.4, n: Math.min(16, st.cast.length) }, { t: a.desk + 1.95, kind: 'stamp', d: 0.3, p: 0.8 },
    { t: a.desk + 2.5, kind: 'slide', d: 0.45, p: 0.7 }, { t: a.desk + 3.4, kind: 'chime', p: 0.7 });
  return out.filter(c => c.t < P.total - 0.25).map(c => ({ ...c, t: +c.t.toFixed(3) })); }

/* ══ ASSETS: the SRO page, the badge, every chip once ════════════════════════════════════════════════════════════════ */
let A = null;
const data = (f, type) => { try { return `data:${type};base64,` + readFileSync(f).toString('base64'); } catch (e) { return null; } };
async function assets() { if (A) return A; const R = await Soc.renderer(); if (!R) return null;
  const mono = w => { try { return { name: MONO, data: readFileSync(path.join(HERE, 'node_modules', '@fontsource', 'ibm-plex-mono', 'files', `ibm-plex-mono-latin-${w}-normal.woff`)), weight: w, style: 'normal' }; } catch (e) { return null; } };
  let chipSvg = null; try { chipSvg = (await import('data:text/javascript;base64,' + readFileSync(path.join(ROOT, 'desk', 'insignia.js')).toString('base64'))).chipSvg; } catch (e) { log('no insignia.js: plain coins'); }
  A = { R, chipSvg, fonts: [...R.fonts, ...K.fonts(), mono(400), mono(600)].filter(Boolean), badge: data(path.join(ROOT, 'brand', 'badge-320.png'), 'image/png'), chips: new Map(), page: null };
  try { const svg = await R.satori(pageTree(W + 180, H + 180), { width: W + 180, height: H + 180, fonts: A.fonts }), px = new R.Resvg(svg).render();
    A.page = 'data:image/jpeg;base64,' + Buffer.from(R.jpeg.encode({ data: Buffer.from(px.pixels), width: px.width, height: px.height }, 88).data).toString('base64'); } catch (e) { log('page drawn plain:', String(e && e.message || e).slice(0, 80)); }
  return A; }
function pageTree(w, hh) { const grid = [];
  for (let x = 0; x <= w; x += 90) grid.push(at(x, 0, { width: 1, height: hh, background: 'rgba(255,255,255,0.035)' }));
  for (let y = 0; y <= hh; y += 90) grid.push(at(0, y, { width: w, height: 1, background: 'rgba(255,255,255,0.035)' }));
  return h('div', { width: w, height: hh, position: 'relative', background: S.bg },
    at(w - 820, -300, { width: 1300, height: 1100, borderRadius: 650, background: 'radial-gradient(circle, rgba(196,147,42,0.30) 0%, rgba(196,147,42,0.10) 42%, rgba(196,147,42,0) 70%)' }),
    at(-520, hh - 900, { width: 1200, height: 1100, borderRadius: 600, background: 'radial-gradient(circle, rgba(30,158,90,0.24) 0%, rgba(30,158,90,0.08) 45%, rgba(30,158,90,0) 70%)' }),
    ...grid); }
export function chipSrc(c) { const k = (c && (c.v || c.name)) || '?'; if (A.chips.has(k)) return A.chips.get(k); let src = null;
  try { const png = new A.R.Resvg(chipStandalone(c || {}, A.chipSvg), { fitTo: { mode: 'width', value: 420 }, background: 'rgba(0,0,0,0)' }).render().asPng(); src = 'data:image/png;base64,' + Buffer.from(png).toString('base64'); } catch (e) { src = null; }
  A.chips.set(k, src); return src; }
const chipEl = (c, px, style = {}) => { const s = chipSrc(c); return s ? img(s, { width: px, height: px, ...style }) : h('div', { width: px, height: px, borderRadius: px / 2, background: colOf(c), ...style }); };

/* ══ THE PIECES ══════════════════════════════════════════════════════════════════════════════════════════════════════ */
const mono = (s, size, col = S.gold, ls = 6, wt = 600) => h('div', { fontFamily: MONO, fontWeight: wt, fontSize: size, letterSpacing: ls, color: col, lineHeight: 1.1 }, s);
function stack(lines, t, start, step, x, y, width, cols, { max = 170, gap = 0.98 } = {}) { const fs = Math.min(...lines.map(l => fitW(l, width, max, 60, 0.77))), out = [];
  lines.forEach((l, i) => out.push(at(x, y + i * fs * gap, { ...slam(t, start + i * step), transformOrigin: '0% 60%' },
    h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fs, lineHeight: 1, letterSpacing: -3, color: cols[i % cols.length], whiteSpace: 'nowrap' }, l))));
  return { kids: out, height: lines.length * fs * gap, fs }; }
const coin = (t, t0, dur = 0.7) => { const p = E.out(prog(t, t0, dur)) * 0.88 + 0.12; return { opacity: clamp(prog(t, t0, dur * 0.3)), transform: `scaleX(${Math.max(0.04, Math.abs(Math.cos((1 - p) * Math.PI * 2.5))).toFixed(3)}) scale(${lerp(0.7, 1, E.back(prog(t, t0, dur))).toFixed(3)})` }; };
const glow = (x, y, r, col, a) => at(x - r, y - r, { width: 2 * r, height: 2 * r, borderRadius: r, background: `radial-gradient(circle, ${hexA(col, a)} 0%, ${hexA(col, a * 0.35)} 40%, ${hexA(col, 0)} 70%)` });
const ring = (px, col, w = 6) => h('div', { position: 'absolute', left: -w * 2, top: -w * 2, width: px + w * 4, height: px + w * 4, borderRadius: (px + w * 4) / 2, border: `${w}px solid ${col}` });

function header(t, st) { const p = E.out(prog(t, 0.05, 0.6)) * 0.85 + 0.15, sx = Math.max(0.04, Math.abs(Math.cos((1 - p) * Math.PI * 2.5)));
  return [at(64, 304, { alignItems: 'center' },
      h('div', { width: 72, height: 72, borderRadius: 36, border: `3px solid ${S.gold2}`, overflow: 'hidden', opacity: clamp(p * 3), transform: `scaleX(${sx.toFixed(3)})` }, A.badge ? img(A.badge, { width: 72, height: 72 }) : h('div', { width: 72, height: 72, background: S.gold })),
      h('div', { marginLeft: 20, fontFamily: DISP, fontWeight: 900, fontSize: 36, letterSpacing: 1, color: S.white, ...rise(t, -0.1, { dx: -30, dy: 0 }) }, 'THEDESK')),
    at(W - 64 - 420, 328, { width: 420, justifyContent: 'flex-end', ...rise(t, -0.05, { dy: -10 }) }, mono(st.t === 'born' ? 'NEW CHARACTER' : 'EVOLUTION', 24, S.gold, 6))]; }
function rail(t, P) { const a = P.at, st = P.st, starts = [a.news, a.blood, a.born, a.think, a.desk], cur = starts.filter(s => t >= s).length - 1, cw = 172;
  const L = [['01', 'The news'], ['02', 'Bloodline'], ['03', st.t === 'born' ? 'Born to' : 'What changed'], ['04', 'How it thinks'], ['05', 'The desk']];
  return at(64, 1446, { width: W - 128, justifyContent: 'space-between' }, ...L.map(([n, l], i) => { const on = i === cur, done = i < cur, fill = on ? prog(t, starts[i], (starts[i + 1] ?? P.total) - starts[i]) : done ? 1 : 0;
    return h('div', { width: cw, flexDirection: 'column' },
      h('div', { width: cw, height: 4, background: S.line2, position: 'relative' }, at(0, 0, { width: Math.round(cw * fill), height: 4, background: on ? S.green : S.gold2 })),
      h('div', { marginTop: 10, fontFamily: DISP, fontWeight: 900, fontSize: 30, color: on ? S.green : done ? S.gold : S.dim }, n),
      h('div', { marginTop: 2, fontFamily: SANS, fontSize: 22, color: on ? S.white : S.mute }, l)); })); }
const legal = () => at(64, 1572, { width: W - 128, justifyContent: 'center' }, mono(K.LEGAL, 19, S.mute, 2.5, 400));

/* 01 · THE NEWS */
function partNews(t, P) { const st = P.st, out = [], c = st.c, col = st.color;
  out.push(at(64, 420, {}, mono(st.t === 'born' ? `A NEW HEIR · BORN ${st.day}` : `LEGACY ${Math.max(2, +st.e.n || 2)} · ${st.day}`, 26, S.gold, 7)));
  const sk = stack(st.hook, t, HIT.first, HIT.step, 58, 476, W - 120, st.t === 'born' ? [S.white, S.gold, col] : [col, S.white, S.gold], { max: 168 });
  out.push(...sk.kids);
  const y = Math.min(1100, 476 + sk.height + 60), s0 = 1.55, px = 250;
  out.push(at(64, y - 26, { width: Math.round((W - 128) * E.expo(prog(t, s0 - 0.3, 0.8))), height: 3, background: `linear-gradient(90deg, ${S.gold}, rgba(242,201,76,0))` }));
  out.push(at(70, y + 20, { width: px, height: px, ...coin(t, s0) }, ring(px, hexA(S.gold, 0.55 + 0.35 * Math.sin(t * 4)), 4), chipEl(c, px)));
  const nfs = fitW(st.short, 640, 120, 54, 0.74);
  out.push(at(70 + px + 50, y + 40, { width: W - 70 - px - 50 - 64, flexDirection: 'column', ...rise(t, s0 + 0.35, { dx: 60, dy: 0 }) },
    mono('THE', 26, S.mute, 8, 400),
    h('div', { fontFamily: DISP, fontWeight: 900, fontSize: nfs, lineHeight: 1, letterSpacing: -2, color: col, marginTop: 4 }, st.short),
    st.title ? h('div', { marginTop: 16 }, mono(st.title, 24, S.gold, 6)) : null,
    st.t === 'born' && st.parents.length ? h('div', { marginTop: 12 }, mono(cut(up(`Child of ${st.parents.map(p => p.name.replace(/^The /, '')).join(' × ')}`), 34), 20, S.mute, 4, 400)) : null));
  return out; }

/* 02 · THE BLOODLINE */
function partBlood(t, P) { const st = P.st, a = P.at.blood, out = [], cx = W / 2;
  out.push(at(64, 420, rise(t, a, { dy: -16 }), mono(st.t === 'born' ? 'WHERE IT CAME FROM' : 'WHY IT HAD TO EVOLVE', 26, S.gold, 7)));
  const top = 476, pp = 170, cy = 940, kp = 240, kidT = a + 1.5;
  if (st.t === 'born') { const xs = [cx - 260, cx + 260];
    st.parents.forEach((p, i) => { const s = a + 0.3 + i * 0.2, q = E.expo(prog(t, s, 0.6)), dx = (i ? 1 : -1) * 260 * (1 - q);
      out.push(glow(xs[i], top + pp / 2, 260, p.color, 0.22 * q));
      out.push(at(xs[i] - pp / 2, top, { width: pp, height: pp, opacity: clamp(q * 2), transform: tf(dx, 0) }, chipEl(p.c || { name: p.name, color: p.color }, pp)));
      out.push(at(xs[i] - 220, top + pp + 16, { width: 440, justifyContent: 'center', opacity: clamp(q * 2), transform: tf(dx, 0) },
        h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(up(p.name), 420, 42, 26, 0.68), color: p.color, letterSpacing: -0.5 }, up(p.name)))); });
    out.push(at(cx - 30, top + pp / 2 - 40, { width: 60, justifyContent: 'center', ...slam(t, a + 0.8, { s0: 2.2 }) }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 64, color: S.gold }, '×')));
    /* gold lines drawing down from each parent to the child (one SVG, drawn on with a dash) */
    const ln = E.out(prog(t, a + 0.9, 0.6)), y0 = top + pp + 78, y1 = cy - kp / 2 - 18;
    if (ln > 0) out.push(at(0, 0, { width: W, height: H }, img(linesSvg([[xs[0], y0, cx - 40, y1, st.parents[0].color], [xs[1], y0, cx + 40, y1, st.parents[1].color]], ln), { width: W, height: H }))); }
  else { const by = st.by, q = E.expo(prog(t, a + 0.3, 0.6));
    if (by) { out.push(glow(cx, top + pp / 2, 260, colOf(by), 0.22 * q));
      out.push(at(cx - pp / 2, top, { width: pp, height: pp, opacity: clamp(q * 2), transform: tf(0, -120 * (1 - q)) }, chipEl(by, pp)));
      out.push(at(cx - 300, top + pp + 16, { width: 600, justifyContent: 'center', opacity: clamp(q * 2), flexDirection: 'column', alignItems: 'center' },
        h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(up(by.name), 560, 42, 26, 0.68), color: colOf(by) }, up(by.name)), h('div', { marginTop: 6 }, mono('ITS CHILD · OUTDID IT', 20, S.mute, 5, 400)))); }
    const ln = E.out(prog(t, a + 0.9, 0.5)); out.push(at(cx - 3, top + pp + 92, { width: 6, height: Math.round((cy - kp / 2 - 20 - top - pp - 92) * ln), background: `linear-gradient(180deg, ${colOf(by)}, ${S.gold})` })); }
  /* the child (or the evolved character) lands with a flash */
  const kq = prog(t, kidT, 0.5); if (t >= kidT) { out.push(glow(cx, cy, 380, st.color, 0.34 * E.out(kq)));
    out.push(at(cx - kp / 2, cy - kp / 2, { width: kp, height: kp, ...slam(t, kidT, { dur: 0.45, s0: 1.8 }) }, ring(kp, S.gold, 6), chipEl(st.c, kp)));
    if (st.t === 'evolve') out.push(at(cx + kp / 2 - 30, cy - kp / 2 - 10, { ...slam(t, kidT + 0.3, { dur: 0.3, s0: 2 }) }, K.stamp(`LEGACY ${Math.max(2, +st.e.n || 2)}`, T.loss, 28, -9))); }
  out.push(at(cx - 400, cy + kp / 2 + 26, { width: 800, justifyContent: 'center', ...rise(t, kidT + 0.25, { dy: 20 }) },
    h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(st.name, 780, 64, 36, 0.74), color: st.color, letterSpacing: -1 }, st.name)));
  /* the tiles */
  const n = st.tiles.length, tw = 296, tg = n > 1 ? (W - 128 - n * tw) / (n - 1) : 0;
  st.tiles.forEach((x, i) => { const s = a + 2.2 + i * 0.15;
    out.push(at(64 + i * (tw + tg), 1196, { width: tw, height: 214, borderRadius: 24, background: S.tile, border: `2px solid ${S.line}`, flexDirection: 'column', padding: '26px 26px', ...rise(t, s, { dy: 50 }) },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(x.v, 244, 84, 36, 0.76), lineHeight: 1, color: S.gold, whiteSpace: 'nowrap' }, countTo(x.v, E.out(prog(t, a + 2.25, 0.8)))),
      h('div', { marginTop: 14, fontFamily: SANS, fontSize: 25, lineHeight: 1.3, color: S.soft }, cut(x.l, 44)))); });
  return out; }
/* how many lines a run of display caps takes at a given width (greedy, by words) */
const wrapN = (s, width, cw) => { let n = 1, cur = 0; for (const w of String(s).split(/\s+/).filter(Boolean)) { const ww = w.length * cw, sp = cur ? cw * 0.5 : 0; if (cur && cur + sp + ww > width) { n++; cur = ww; } else cur += sp + ww; } return n; };
const linesSvg = (L, p) => { const seg = L.map(([x0, y0, x1, y1, c], i) => { const len = Math.hypot(x1 - x0, y1 - y0);
    return `<defs><linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${S.gold}"/></linearGradient></defs><line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="url(#g${i})" stroke-width="6" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${len.toFixed(1)}" stroke-dashoffset="${(len * (1 - p)).toFixed(1)}"/>`; }).join('');
  return 'data:image/svg+xml;base64,' + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${seg}</svg>`).toString('base64'); };
export function countTo(v, p) { v = String(v); if (p >= 1 || !/^\d+$/.test(v)) return v; return String(Math.round(+v * p)); }

/* 03 · BORN TO (or WHAT CHANGED) */
function partBorn(t, P) { const st = P.st, a = P.at.born, out = [];
  out.push(glow(W - 120, 640, 520, st.color, 0.22));
  out.push(at(64, 420, rise(t, a, { dy: -16 }), mono(st.t === 'born' ? 'WHAT IT WAS BORN TO DO' : 'WHAT CHANGED', 26, S.gold, 7)));
  const nfs = fitW(st.name, W - 128, 150, 64, 0.76);
  out.push(at(58, 470, { ...slam(t, a + 0.15, { dur: 0.4, s0: 1.4 }), transformOrigin: '0% 60%' }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: nfs, lineHeight: 1, letterSpacing: -3, color: st.color, whiteSpace: 'nowrap' }, st.name)));
  const sub = [st.title, st.arch].filter(x => x && x !== st.name).filter((x, i, l) => l.indexOf(x) === i).join('  ·  ');
  if (sub) out.push(at(64, 470 + nfs + 18, rise(t, a + 0.5, { dx: -40, dy: 0 }), mono(sub, 26, S.gold, 6)));
  /* the cream slip: the line from its bio, set in the app's type */
  const sy = 470 + nfs + 100, q = E.expo(prog(t, a + 1.05, 0.6)), slipS = st.slip || '', sfs = slipS.length > 110 ? 46 : slipS.length > 80 ? 52 : 58;
  out.push(at(64, sy, { width: W - 128, borderRadius: 18, background: T.slip, flexDirection: 'column', padding: '34px 40px 40px', opacity: clamp(q * 2), transform: tf(0, 120 * (1 - q), 1, -1.2 * (1 - q) - 0.6), boxShadow: '0 22px 0 rgba(0,0,0,0.28)' },
    h('div', { fontFamily: SLIPT, fontWeight: 800, fontSize: 22, letterSpacing: 5, color: T.ink3 }, st.t === 'born' ? 'BORN TO' : 'THE NEW STANDARD'),
    h('div', { marginTop: 14, fontFamily: SLIPT, fontWeight: 800, fontSize: sfs, lineHeight: 1.18, color: T.ink }, slipS),
    h('div', { marginTop: 24, width: W - 208, height: 0, borderTop: `3px dashed ${hexA(T.ink3, 0.5)}` }),
    h('div', { marginTop: 16, justifyContent: 'space-between', width: W - 208 },
      h('div', { fontFamily: SLIPT, fontWeight: 600, fontSize: 22, color: T.ink2 }, st.t === 'born' ? `Child of ${st.parents.map(p => p.name).join(' and ')}` : `Legacy ${Math.max(2, +st.e.n || 2)} since ${st.day.replace(/^\w+ · /, '').toLowerCase().replace(/^\w/, m => m.toUpperCase())}`),
      h('div', { fontFamily: SLIPT, fontWeight: 600, fontSize: 22, color: T.ink2 }, 'THEDESK'))));
  const sl = Math.ceil(slipS.length * sfs * 0.5 / (W - 208)), seatY = Math.min(1300, sy + 34 + 26 + 14 + sl * sfs * 1.18 + 24 + 16 + 26 + 40 + 64);
  if (st.seat) out.push(at(64, seatY, { width: W - 128, alignItems: 'center', ...rise(t, a + 2.5, { dx: -50, dy: 0 }) },
    h('div', { width: 54, height: 54, borderRadius: 27, background: S.green, alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...slam(t, a + 2.62, { dur: 0.3, s0: 1.8 }) },
      h('div', { width: 24, height: 13, borderLeft: `5px solid ${S.bg}`, borderBottom: `5px solid ${S.bg}`, transform: 'translate(0px, -3px) rotate(-45deg)' })),
    h('div', { marginLeft: 26, width: W - 128 - 80, fontFamily: SANS, fontWeight: 600, fontSize: 32, lineHeight: 1.3, color: S.white }, st.seat)));
  return out; }

/* 04 · HOW IT THINKS */
function partThink(t, P) { const st = P.st, a = P.at.think, out = [];
  out.push(glow(140, 760, 480, st.color, 0.18));
  out.push(at(64, 420, rise(t, a, { dy: -16 }), mono('HOW ITS MIND WORKS', 26, S.gold, 7)));
  const q = up(st.quote).replace(/\.$/, ''), qw = W - 160, ql0 = fs => wrapN(q, qw, fs * 0.74), qfs = [128, 120, 112, 104, 96, 88, 80, 72, 64, 56].find(fs => ql0(fs) <= 2) || 56, ql = ql0(qfs), qp = E.expo(prog(t, a + 0.3, 0.6));
  const rhs = st.think.map(r => 70 + Math.ceil(r.s.length * 32 * 0.52 / (W - 128 - 140)) * 42), blockH = 80 + Math.min(3, ql) * qfs * 1.04 + 56 + rhs.reduce((x, y) => x + y + 18, 0), y00 = Math.max(470, Math.round(470 + (1400 - 470 - blockH) / 2));
  out.push(at(58, y00, { width: W - 120, flexDirection: 'column', opacity: clamp(qp * 2), transform: tf(0, 0, lerp(1.25, 1, qp)), transformOrigin: '0% 50%' },
    h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 120, lineHeight: 0.7, color: S.gold2, height: 60 }, '“'),
    K.foil({ fontFamily: DISP, fontWeight: 900, fontSize: qfs, lineHeight: 1.04, letterSpacing: -1.5, width: W - 160 }, q + '.')));
  let y = y00 + 80 + Math.min(3, ql) * qfs * 1.04 + 56;
  st.think.forEach((r, i) => { const s = a + 1.3 + i * 0.5, rh = rhs[i];
    out.push(at(64, y, { width: W - 128, height: rh, borderRadius: 22, background: S.tile, border: `2px solid ${S.line}`, alignItems: 'center', padding: '0 28px', ...rise(t, s, { dx: -60, dy: 0 }) },
      h('div', { width: 52, height: 52, borderRadius: 26, background: S.green, alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...slam(t, s + 0.12, { dur: 0.3, s0: 1.8 }) },
        h('div', { width: 24, height: 13, borderLeft: `5px solid ${S.bg}`, borderBottom: `5px solid ${S.bg}`, transform: 'translate(0px, -3px) rotate(-45deg)' })),
      h('div', { marginLeft: 26, flexDirection: 'column', width: W - 128 - 140 },
        mono(r.tag, 19, S.gold, 4, 600),
        h('div', { marginTop: 6, fontFamily: SANS, fontWeight: 600, fontSize: 32, lineHeight: 1.28, color: S.white }, r.s))));
    y += rh + 18; });
  return out; }

/* 05 · THE DESK */
function partDesk(t, P) { const st = P.st, a = P.at.desk, out = [], cast = st.cast, n = cast.length, cols = n > 15 ? 6 : 5, px = n > 15 ? 120 : 132, gx = (W - 128 - cols * px) / (cols - 1), gy = 28;
  out.push(at(64, 420, rise(t, a, { dy: -16 }), mono('THE CAST · EVERY RECORD PUBLIC', 26, S.gold, 7)));
  const step = Math.min(0.09, 1.3 / Math.max(1, n)), shown = cast.filter((_, i) => t >= a + 0.4 + i * step).length;
  out.push(at(64, 470, { alignItems: 'flex-end' },
    h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 150, lineHeight: 1, color: S.gold, letterSpacing: -4 }, String(shown)),
    h('div', { marginLeft: 22, marginBottom: 22, flexDirection: 'column' }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 54, lineHeight: 1, color: S.white }, 'CHARACTERS'), mono('AT THE DESK', 24, S.mute, 6, 400))));
  const gy0 = 660;
  cast.forEach((c, i) => { const s = a + 0.4 + i * step, last = i === n - 1, x = 64 + (i % cols) * (px + gx), y = gy0 + Math.floor(i / cols) * (px + gy); if (t < s) return;
    out.push(at(x, y, { width: px, height: px, ...(last ? slam(t, s, { dur: 0.45, s0: 2.1 }) : rise(t, s, { dy: 30, s0: 0.6, dur: 0.35 })) }, last ? ring(px, S.gold, 5) : null, chipEl(c, px)));
    if (last) out.push(at(x + px - 56, y - 22, slam(t, s + 0.2, { dur: 0.3, s0: 2 }), h('div', { borderRadius: 999, background: S.green, padding: '6px 14px', fontFamily: MONO, fontWeight: 600, fontSize: 20, letterSpacing: 3, color: S.bg }, st.t === 'born' ? 'NEW' : `L${Math.max(2, +st.e.n || 2)}`))); });
  const rows = Math.ceil(n / cols), py = gy0 + rows * (px + gy) + 26, pp = E.back(prog(t, a + 2.4, 0.45)), glint = prog(t, a + 2.9, 0.9);
  if (t >= a + 2.4) out.push(at(64, py, { opacity: clamp(prog(t, a + 2.4, 0.2)), transform: tf(0, 0, lerp(0.6, 1, pp)), transformOrigin: '0% 50%' },
    h('div', { position: 'relative', overflow: 'hidden', borderRadius: 999, background: K.FOIL_X, padding: '22px 42px', alignItems: 'center' },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 40, color: T.ink, letterSpacing: -0.5 }, K.APP_HOST),
      glint > 0 && glint < 1 ? at(Math.round(-160 + 760 * glint), -20, { width: 44, height: 140, background: 'rgba(255,255,255,0.32)', transform: 'rotate(18deg)' }) : null)));
  out.push(at(64, py + 120, { width: W - 128, ...rise(t, a + 2.8, { dy: 18 }) }, h('div', { fontFamily: SANS, fontSize: 32, lineHeight: 1.35, color: S.soft }, `Follow ${txt(st.c.name)} from its first pick. Losses included.`)));
  out.push(at(64, Math.min(1392, py + 196), { width: W - 128, justifyContent: 'center', ...rise(t, a + 3.2, { dy: 14 }) }, mono('NO PROMISES. NO POLITICS. JUST PRESSURE.', 25, S.gold, 5)));
  return out; }

/* ── the Story's bands, outside the feed's 4:5 window ── */
function bands(t, st) { const pulse = 0.55 + 0.45 * Math.abs(Math.sin(t * 3.2)), p = E.expo(prog(t, -0.1, 0.6)), y0 = WIN.bot;
  const tick = `${st.t === 'born' ? 'NEW CHARACTER' : 'EVOLUTION'}  ·  ${st.name}  ·  ${st.t === 'born' ? `CHILD OF ${up(st.parents.map(x => x.name).join(' AND '))}` : `LEGACY ${Math.max(2, +st.e.n || 2)}`}  ·  EVERY RECORD PUBLIC  ·  ${up(K.APP_HOST)}  ·  `;
  const cw = 26 * 0.6 + 6, sw = Math.round(tick.length * cw), x = -Math.round((t * 120) % sw);
  return [
    at(0, 112, { width: W, justifyContent: 'center', alignItems: 'center', opacity: clamp(p * 2), transform: tf(0, -14 * (1 - p)) },
      h('div', { width: 16, height: 16, borderRadius: 8, background: S.green, opacity: pulse, marginRight: 18 }), mono(`FAMILY NEWS  ·  ${st.day}`, 26, S.gold, 7)),
    at(0, 168, { width: W, justifyContent: 'center', opacity: clamp(prog(t, 0.2, 0.5)) }, h('div', { fontFamily: SANS, fontSize: 28, color: S.mute }, st.t === 'born' ? 'A new character just took its seat at the desk.' : 'A character just had to raise its own standard.')),
    at(64, 246, { width: Math.round((W - 128) * E.out(prog(t, 0, 0.9))), height: 2, background: `linear-gradient(90deg, ${S.gold2}, rgba(242,201,76,0))` }),
    at(0, y0 + 40, { width: W, height: 2, background: S.line2 }),
    at(x, y0 + 66, { opacity: clamp(prog(t, 0.3, 0.6) * 2) }, h('div', { fontFamily: MONO, fontWeight: 600, fontSize: 26, letterSpacing: 6, color: S.gold, whiteSpace: 'nowrap' }, tick + tick + tick)),
    at(0, y0 + 122, { width: W, height: 2, background: S.line2 }),
    at(0, y0 + 168, { width: W, justifyContent: 'center', opacity: clamp(prog(t, 0.6, 0.6)) },
      h('div', { borderRadius: 999, border: `2px solid ${S.gold2}`, padding: '14px 34px', fontFamily: DISP, fontWeight: 900, fontSize: 32, letterSpacing: 0.5, color: S.white }, K.APP_HOST))]; }

/* ══ ONE FRAME ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
export function frameAt(t, P) { const st = P.st, a = P.at, xf = PART.xf, kids = [], pg = 90 * ((t * 0.05) % 1);
  kids.push(A.page ? at(-90 + pg * 0.6, -90 + pg, {}, img(A.page, { width: W + 180, height: H + 180 })) : null);
  /* the giant word behind it all, drifting (decor only) */
  kids.push(at(-40 - 30 * (t / P.total), 700, { opacity: 0.05 }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 470, letterSpacing: -12, color: st.color, whiteSpace: 'nowrap' }, st.t === 'born' ? 'BORN' : 'EVOLVED')));
  kids.push(glow(W / 2, 900, 640, st.color, 0.10 + 0.04 * Math.sin(t * 1.3)));
  const part = (s, e, fn) => { if (t < s - 0.01 || t > e + xf) return; const o = t > e ? 1 - prog(t, e, xf) : 1, cam = 1 + 0.02 * prog(t, s, e - s);
    kids.push(at(0, 0, { width: W, height: H, opacity: o, transform: `scale(${cam.toFixed(4)}) translate(0px, ${(-30 * prog(t, e, xf)).toFixed(1)}px)` }, ...fn())); };
  part(a.news, a.blood - xf, () => partNews(t, P));
  part(a.blood, a.born - xf, () => partBlood(t, P));
  part(a.born, a.think - xf, () => partBorn(t, P));
  part(a.think, a.desk - xf, () => partThink(t, P));
  part(a.desk, P.total + 1, () => partDesk(t, P));
  kids.push(...header(t, st), rail(t, P), legal(), ...bands(t, st));
  kids.push(at(0, WIN.top - 8, { width: Math.round(W * clamp(t / P.total)), height: 6, background: `linear-gradient(90deg, ${S.gold2}, ${S.gold})` }));
  const hits = [...st.hook.map((_, i) => HIT.first + i * HIT.step), a.blood + 1.5, a.desk + 0.4 + Math.min(0.09, 1.3 / Math.max(1, st.cast.length)) * (st.cast.length - 1)];
  const fl = Math.max(0, ...hits.map(s => t >= s && t < s + 0.16 ? 0.2 * (1 - (t - s) / 0.16) : 0)), sh = Math.max(0, ...hits.map(s => t >= s && t < s + 0.22 ? 1 - (t - s) / 0.22 : 0));
  const shake = sh > 0 ? `translate(${(7 * sh * Math.sin(t * 90)).toFixed(1)}px, ${(9 * sh * Math.cos(t * 77)).toFixed(1)}px)` : 'translate(0px, 0px)';
  if (fl > 0.005) kids.push(at(0, 0, { width: W, height: H, background: `rgba(255,248,225,${fl.toFixed(3)})` }));
  return h('div', { width: W, height: H, position: 'relative', background: S.bg, overflow: 'hidden', transform: shake }, ...kids); }

/* ══ DRAWING: up to 4 worker threads, frames piped to ffmpeg in order (as The Broadcast) ═════════════════════════════ */
export const ffArgs = (out, fps = FPS) => ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', 'pipe:0',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', '-an', out];
async function drawOne(P, t) { const svg = await A.R.satori(frameAt(t, P), { width: W, height: H, fonts: A.fonts });
  const px = new A.R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().pixels; return px.buffer.slice(px.byteOffset, px.byteOffset + px.byteLength); }
/* resvg's pixels live outside the JS heap, so a thread never feels them and collects too late (GBs on a 22 s clip): it collects every 6 frames */
if (!isMainThread && workerData && workerData.tdBirth) { (async () => { await assets(); const P = plan(storyOf(workerData.e, workerData.feed)); let gc = null, k = 0;
  try { const [v8, vm] = await Promise.all([import('node:v8'), import('node:vm')]); v8.setFlagsFromString('--expose-gc'); gc = vm.runInNewContext('gc'); } catch (_) { gc = null; }
  parentPort.on('message', async i => { try { if (gc && ++k % 6 === 0) gc(); const ab = await drawOne(P, i / workerData.fps); parentPort.postMessage({ i, ab }, [ab]); } catch (e) { parentPort.postMessage({ i, err: String(e && e.message || e) }); } });
  parentPort.postMessage({ ready: true }); })(); }
/* only what a frame needs off the page goes to the threads; a thread draws at most 24 frames ahead of ffmpeg (each raw frame is 8 MB), and a thread is
   swapped for a fresh one every 20 frames: resvg memory in a thread only comes back when the thread ends (GBs on a 22 s clip) */
const slim = feed => ({ characters: ((feed && feed.characters) || []).map(c => ({ v: c.v, name: c.name, chip: c.chip, color: c.color, title: c.title, bio: c.bio, origin: c.origin, kid: c.kid, legacy: c.legacy, retreat: c.retreat && c.retreat.mem ? { mem: { known: c.retreat.mem.known } } : undefined })) });
export async function still(e, feed, t) { if (!await assets()) return null; const st = storyOf(e, feed); if (!st) return null; const P = plan(st);
  const svg = await A.R.satori(frameAt(t, P), { width: W, height: H, fonts: A.fonts }); return Buffer.from(new A.R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng()); }
export async function render(e, feed, opt = {}) { const st = storyOf(e, feed); if (!st || !await assets()) return null; feed = slim(feed);
  const P = plan(st), fps = opt.fps || FPS, n = Math.round(P.total * fps), dir = mkdtempSync(path.join(os.tmpdir(), 'tdbb-')), out = path.join(dir, 'out.mp4'), t0 = Date.now();
  const nw = Math.max(0, Math.min(opt.workers ?? os.cpus().length, 4, n));
  const ff = spawn(opt.ffmpeg || process.env.FFMPEG_PATH || 'ffmpeg', ffArgs(out, fps), { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '', dead = false;
  ff.stderr.on('data', d => { err += d; }); const done = new Promise(res => ff.on('close', code => res(code))); ff.on('error', x => { dead = true; err += String(x && x.message); }); ff.stdin.on('error', () => { dead = true; });
  const write = async ab => { if (!ff.stdin.write(Buffer.from(ab))) await new Promise(r => ff.stdin.once('drain', r)); };
  const pool = []; try {
    if (nw > 1) { const got = new Map(), idle = [], AHEAD = 24, LIFE = 20; let next = 0, sent = 0, fail = null, wake = null; const ping = () => { if (wake) { const w = wake; wake = null; w(); } };
      const give = w => { w.fly++; w.drawn++; w.postMessage(sent++); };
      const spawnOne = () => { const w = new Worker(new URL(import.meta.url), { workerData: { tdBirth: true, e, feed, fps } }); w.fly = 0; w.drawn = 0; pool.push(w);
        w.on('error', x => { fail = String(x && x.message || x); ping(); });
        w.on('message', m => { if (m.ready) { for (let j = 0; j < 2 && sent < n && sent - next < AHEAD; j++) give(w); if (!w.fly && sent < n) idle.push(w); return; }
          w.fly--; if (m.err) fail = m.err; else got.set(m.i, m.ab);
          if (w.drawn >= LIFE) { if (!w.fly) { pool.splice(pool.indexOf(w), 1); w.terminate(); if (sent < n) spawnOne(); } }
          else if (sent < n && sent - next < AHEAD) give(w); else if (sent < n && !w.fly) idle.push(w);
          ping(); }); };
      for (let k = 0; k < nw; k++) spawnOne();
      while (next < n && !dead) { if (fail) throw new Error(fail); if (got.has(next)) { const ab = got.get(next); got.delete(next); await write(ab); next++; while (idle.length && sent < n && sent - next < AHEAD) give(idle.shift()); continue; }
        await new Promise(r => { wake = r; setTimeout(r, 2000); }); } }
    else for (let i = 0; i < n && !dead; i++) await write(await drawOne(P, i / fps));
    ff.stdin.end(); const code = await done; if (code !== 0 || dead) { log('ffmpeg failed:', String(err).slice(0, 200)); return null; }
    const mp4 = readFileSync(out); log(`${e.t} · ${e.who} · ${n} frames · ${P.total.toFixed(1)} s · ${((Date.now() - t0) / 1000).toFixed(0)} s to draw · ${(mp4.length / 1e6).toFixed(2)} MB`);
    return { mp4, P, secs: (Date.now() - t0) / 1000, w: W, h: H }; }
  catch (x) { log('failed:', String(x && x.message || x).slice(0, 200)); try { ff.kill(); } catch (_) {} return null; }
  finally { for (const w of pool) w.terminate(); rmSync(dir, { recursive: true, force: true }); } }

/* the scored clip, or null: same switches as every post video (POST_VIDEO=off, no ffmpeg, a long run → the photo goes out) */
export async function birthClip(e, feed, opt = {}) { const Clip = await import('./clip.mjs'); const env = opt.env || process.env, ff = env.FFMPEG_PATH || 'ffmpeg', t0 = Date.now();
  if (!e || !Clip.wanted(env) || !Clip.ffmpegOk(env) || !Clip.inBudget(env)) return null; let dir = null;
  try { const b = await (opt.render || render)(e, feed, opt); if (!b || !b.mp4) return null; dir = mkdtempSync(path.join(os.tmpdir(), 'tdbs-'));
    const r = await Clip.scoreClip(b.mp4, cuesOf(b.P), opt, dir, ff); r.w = W; r.h = H; r.len = b.P.total; r.secs = +((Date.now() - t0) / 1000).toFixed(1); return r; }
  catch (x) { log('skipped:', String(x && x.message || x).slice(0, 140)); return null; }
  finally { if (dir) try { rmSync(dir, { recursive: true, force: true }); } catch (_) {} } }
