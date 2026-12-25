/* ═══ THE BROADCAST · every post video as an 18-second piece in the SRO look (Dec 13) ═════════════════════════════════════
   Dec 13, Chris: the Facebook and Telegram videos "lack pop and they feel rushed… not the basic shit", make them 15–20 s at
   least, "really find a way to intrigue random people who come across our videos", and "more like the SRO style and
   secondarily should look like the public app… currently it looks like the machine".
   What was posting: clip.mjs, a 7-second fade of the old card (near-black, TD square, dark rows). The Broadcast replaces it
   with four parts, each borrowed from SRO No. 3 first and the app second:
     01 THE CALL (0–3.6 s), the hook for a stranger: no logo intro. The SRO's mono kicker types on, then a three-line stack
        slams in, white, gold, green, like WATCH IT. / TAIL IT. / BACK IT. on the SRO cover, written from the card itself
        ("5 WON. / 2 LOST. / ALL POSTED.", "WHO'S / ACTUALLY / GOOD?"), with a flash on each hit.
     02 THE BOARD: the card's rows land one by one as cream slips on the app's felt in a brass rail (the app, second),
        each result stamped WIN / LOSS / PUSH, a gold tally ticking up with every stamp.
     03 THE PROOF: the SRO's stat tiles (big gold numbers counting up) and its green-check status rows.
     04 THE DESK: the SRO cover close: two tilted phones showing the real app, WATCH IT. TAIL IT. BACK IT., the gold
        ironsilkweekly.com/desk pill and "No promises. No politics. Just pressure."
   On every frame: the SRO page (near-black, gold and green glows, a faint drifting grid), a gold rule across the top that
   fills as the video plays, the SRO's numbered section rail lighting up part by part, and 21+ with the National Problem
   Gambling Helpline (1-800-MY-RESET). 1080×1350, like the post card it rides with. Music and the machine's sounds come from
   the same soundtrack.score() as before, on this video's own cue sheet. Paid picks never reach a card before the final
   (that rule lives where the cards are built, untouched here).
   broadcastClip(card, opt) hands back { mp4, music, sfx, secs, len } like clip.cardClip, or null.
   Dec 13 (evening), Chris: "my Facebook post that go to my stories… It cuts them off in the stories". Facebook's share to
   Story keeps only the middle 9:16 slice of a 4:5 video, so the sides went (the stack's first letters, the board's left edge,
   the helpline's last digits). The video is now drawn 1080×1920 (9:16, the Story's own shape): the 4:5 scene sits in the
   middle band, which is exactly the 4:5 window the feed shows, so the feed looks as before, and the Story gets the whole
   frame, with a live strip above the scene and a moving ticker and the desk's address below it, nothing in the side margins.
   POST_VIDEO_SHAPE=feed draws the old 1080×1350. */
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as Soc from './social.mjs';
import * as K from './look.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
export const W = 1080, H = 1350, FPS = 30;
export const TALL = { W: 1080, H: 1920, top: 285 };   /* (1920 − 1350) / 2: the scene is the feed's 4:5 window */
export const shapeOf = (env = process.env) => /^(feed|4x5|4:5)$/i.test(String(env.POST_VIDEO_SHAPE || '').trim()) ? 'feed' : 'tall';
export const dims = shape => shape === 'feed' ? { w: W, h: H, top: 0 } : { w: TALL.W, h: TALL.H, top: TALL.top };
const log = (...a) => console.log('[broadcast]', ...a);
const { h, img, at, hexA, L: T } = K;

/* ── the SRO's palette (SRO No. 3, cover and p.02) with the app's felt and brass for the board ── */
export const S = { bg: '#0A0E13', tile: '#10151C', tileHi: '#141B23', line: 'rgba(255,255,255,0.10)', line2: 'rgba(255,255,255,0.18)',
  white: '#F4F6F8', soft: 'rgba(244,246,248,0.84)', mute: 'rgba(244,246,248,0.58)', dim: 'rgba(244,246,248,0.32)',
  gold: '#F2C94C', gold2: '#C4932A', green: '#2FD67B', green2: '#1E9E5A', red: '#EE7563' };
const DISP = 'Archivo', SANS = 'Plex', MONO = 'Mono', SLAB = K.DISPLAY, SLIPT = K.TEXT;

/* ── easing ── */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const E = { out: t => 1 - Math.pow(1 - clamp(t), 3), expo: t => (t = clamp(t)) === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  back: t => { t = clamp(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  inOut: t => (t = clamp(t)) < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
const prog = (t, s, d) => clamp((t - s) / d);
const tf = (dx = 0, dy = 0, s = 1, r = 0) => `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${s.toFixed(4)})${r ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
const rise = (t, s, { dur = 0.5, dy = 60, dx = 0, s0 = 1, fn = E.expo } = {}) => { const p = fn(prog(t, s, dur));
  return { opacity: clamp(prog(t, s, dur * 0.55)), transform: tf(dx * (1 - p), dy * (1 - p), lerp(s0, 1, p)) }; };
const slam = (t, s, { dur = 0.38, s0 = 1.55 } = {}) => { const p = prog(t, s, dur); return { opacity: clamp(p * 3), transform: tf(0, 0, p < 1 ? lerp(s0, 1, E.back(p)) : 1) }; };

const txt = s => Soc.txt(s);
const up = s => txt(s).toUpperCase();
const cut = (s, n) => { s = txt(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const fitW = (s, width, max, min, k) => Math.max(min, Math.min(max, Math.floor(width / (Math.max(1, String(s).length) * k))));

/* ── the words: everything comes off the card (no new claims) ── */
const graded = card => (card.rows || []).filter(r => r && r.res);
export function tally(rows) { let w = 0, l = 0, p = 0; for (const r of rows) { if (r.res === 'W') w++; else if (r.res === 'L') l++; else if (r.res === 'P') p++; } return { w, l, p }; }
const rec = ({ w, l, p }) => `${w}-${l}${p ? '-' + p : ''}`;
/* the three-line stack: card.hook if a builder set one, else results ("5 WON. / 2 LOST. / ALL POSTED."), else the title */
export function hookOf(card) {
  if (Array.isArray(card.hook) && card.hook.length) return card.hook.slice(0, 3).map(up);
  const g = graded(card); if (g.length >= 2) { const { w, l, p } = tally(g);
    if (!l && !p) return [`${w} FOR ${w}.`, 'CLEAN', 'SWEEP.'];
    return [`${w} WON.`, `${l} LOST.`, p ? `${p} PUSHED.` : 'ALL POSTED.']; }
  const t = up(card.title || card.kicker || 'THEDESK').replace(/[.!]+$/, ''); const ws = t.split(/\s+/).filter(Boolean);
  if (ws.length <= 3) { const out = ws.map(x => x); out[out.length - 1] += /\?$/.test(out[out.length - 1]) ? '' : '.'; return out; }
  const lines = ['', '', '']; const per = Math.ceil(t.length / 3); let i = 0; for (const w of ws) { if (lines[i].length && (lines[i] + ' ' + w).length > per + 3 && i < 2) i++; lines[i] = (lines[i] ? lines[i] + ' ' : '') + w; }
  const out = lines.filter(Boolean); out[out.length - 1] += /[?]$/.test(out[out.length - 1]) ? '' : '.'; return out; }
const subOf = card => { const g = graded(card);
  if (card.sub) return txt(card.sub);
  if (card.big && card.big.value) return `${txt(card.big.value)} ${txt(card.big.label || '')}`.trim();
  return g.length ? 'Every pick graded at the final. Every result posted.' : 'Free picks unlock at least 30 minutes before each game.'; };
/* the proof tiles: three numbers that are already on the card, and the SRO's status rows */
export function proofOf(card) { const g = graded(card), rows = card.rows || [], tiles = [];
  if (g.length) { const t = tally(g); tiles.push({ v: rec(t), l: g.length === rows.length ? 'on the card' : 'graded so far' });
    const pct = Math.round(100 * t.w / Math.max(1, t.w + t.l)); tiles.push({ v: `${pct}%`, l: 'hit rate, pushes aside' }); }
  if (card.big && card.big.value && !tiles.some(x => x.v === txt(card.big.value))) tiles.push({ v: txt(card.big.value), l: txt(card.big.label || '') });
  const what = `${card.kicker || ''} ${card.title || ''}`, unit = /rank/i.test(what) ? 'teams ranked on margins' : /charact|hot hand|parlay/i.test(what) ? 'characters on the board' : 'on tonight\'s board';
  if (tiles.length < 3 && rows.length && (g.length || /rank|charact|hot hand|parlay/i.test(what))) tiles.push({ v: String((card.rows || []).length), l: g.length ? 'picks, all shown' : unit });
  if (tiles.length < 3 && +card.__cast > 0) tiles.push({ v: String(+card.__cast), l: 'characters, each with its own chip' });   /* the live cast, born heirs included (worker.castCount), never a hand-set number */
  if (tiles.length < 3) tiles.push({ v: '30 min', l: 'before each game, free picks unlock' });
  if (tiles.length < 3) tiles.push({ v: 'D$1,000', l: 'in every character\'s book, play money' });
  if (tiles.length < 3) tiles.push({ v: '0', l: 'slips deleted, ever' });
  const checks = g.length
    ? [['Locked before the game', 'SEALED · BEFORE IT STARTS'], ['Graded at the final', 'NO EDITS · NO DELETED SLIPS'], ['Every result posted', 'WIN OR LOSE']]
    : [['Character of the Day', 'LIVE · FREE WITH AN ACCOUNT'], ['Every pick locked before the game', 'GRADED AT THE FINAL'], ['Every result posted', 'WIN OR LOSE']];
  return { tiles: tiles.slice(0, 3), checks }; }
const shotOf = card => graded(card).length ? ['receipts', 'backing'] : /charact|hot hands|cast|leader/i.test(`${card.kicker} ${card.title}`) ? ['cast', 'backing'] : ['cotd', 'backing'];

/* ── the plan: when each part starts (rows set the board's length; 15 to about 20 s in all) ── */
export const HIT = { first: -0.22, step: 0.4 };   /* the first line is already landing on frame one (the thumbnail) */
export const PART = { call: 3.6, row: 0.72, boardIn: 1.1, boardHold: 1.7, proof: 4.2, close: 4.6, xf: 0.32, maxRows: 6 };
export function plan(card) { const rows = (card.rows || []).slice(0, PART.maxRows), n = rows.length;
  const board = n ? PART.boardIn + n * PART.row + PART.boardHold : 3.2;
  const a = { call: 0, board: PART.call, proof: PART.call + board }; a.close = a.proof + PART.proof; const total = +(a.close + PART.close).toFixed(2);
  return { rows, more: Math.max(0, (card.rows || []).length - n), at: a, total, board, hook: hookOf(card), sub: subOf(card), proof: proofOf(card), shots: shotOf(card) }; }
export function cuesOf(P) { const a = P.at, out = [{ t: 0, kind: 'boot', d: 0.6 }, { t: 0.05, kind: 'type', d: 0.5 }];
  P.hook.forEach((_, i) => { out.push({ t: Math.max(0.02, HIT.first + i * HIT.step + 0.1), kind: 'stamp', d: 0.3, small: i < P.hook.length - 1, p: 0.3 + i * 0.2 }); });
  out.push({ t: a.board - 0.2, kind: 'sweep', d: 0.5 }, { t: a.board + 0.25, kind: 'servo', d: 0.45, p: 0.4 });
  P.rows.forEach((r, i) => { const s = a.board + PART.boardIn + i * PART.row; out.push({ t: s, kind: 'slide', d: 0.3, p: 0.35 + (i % 3) * 0.15 });
    if (r.res) out.push({ t: s + 0.3, kind: 'stamp', d: 0.3, small: true, p: 0.45 }); });
  out.push({ t: a.proof - 0.2, kind: 'sweep', d: 0.5 }, { t: a.proof + 0.3, kind: 'count', d: 1, n: 10 }, { t: a.proof + 1.35, kind: 'lock', p: 0.6 });
  [0, 1, 2].forEach(i => out.push({ t: a.proof + 1.7 + i * 0.4, kind: 'blip', p: 0.4 + i * 0.15 }));
  out.push({ t: a.close - 0.2, kind: 'sweep', d: 0.5 }, { t: a.close + 0.2, kind: 'slide', d: 0.45, p: 0.7 });
  [0, 1, 2].forEach(i => out.push({ t: a.close + 0.8 + i * 0.3, kind: 'stamp', d: 0.3, small: i < 2, p: 0.35 + i * 0.2 }));
  out.push({ t: a.close + 2.0, kind: 'chime', p: 0.7 });
  return out.filter(c => c.t < P.total - 0.25).map(c => ({ ...c, t: +c.t.toFixed(3) })); }

/* ── assets, made once per video: the SRO page, the badge, the app's screens ── */
let A = null;
const data = (f, type) => { try { return `data:${type};base64,` + readFileSync(f).toString('base64'); } catch (e) { return null; } };
async function assets() { if (A) return A; const R = await Soc.renderer(); if (!R) return null;
  const mono = w => { try { return { name: MONO, data: readFileSync(path.join(HERE, 'node_modules', '@fontsource', 'ibm-plex-mono', 'files', `ibm-plex-mono-latin-${w}-normal.woff`)), weight: w, style: 'normal' }; } catch (e) { return null; } };
  const fonts = [...R.fonts, ...K.fonts(), mono(400), mono(600)].filter(Boolean);
  const shots = {}; for (const k of ['receipts', 'backing', 'cotd', 'cast']) shots[k] = data(path.join(ROOT, 'brand', `app-${k}.jpg`), 'image/jpeg');
  A = { R, fonts, badge: data(path.join(ROOT, 'brand', 'badge-320.png'), 'image/png'), shots, page: null, pageTall: null };
  const pageJpg = async (w, hh) => { const svg = await R.satori(pageTree(w, hh), { width: w, height: hh, fonts }), px = new R.Resvg(svg).render();
    return 'data:image/jpeg;base64,' + Buffer.from(R.jpeg.encode({ data: Buffer.from(px.pixels), width: px.width, height: px.height }, 88).data).toString('base64'); };
  try { A.page = await pageJpg(W + 180, H + 180); A.pageTall = await pageJpg(TALL.W + 180, TALL.H + 180); } catch (e) { log('page drawn plain:', String(e && e.message || e).slice(0, 80)); }
  return A; }
/* the SRO page: near-black, a warm gold glow top right, a green one bottom left, the faint drafting grid */
function pageTree(w = W + 180, hh = H + 180) { const grid = [];
  for (let x = 0; x <= w; x += 90) grid.push(at(x, 0, { width: 1, height: hh, background: 'rgba(255,255,255,0.035)' }));
  for (let y = 0; y <= hh; y += 90) grid.push(at(0, y, { width: w, height: 1, background: 'rgba(255,255,255,0.035)' }));
  return h('div', { width: w, height: hh, position: 'relative', background: S.bg },
    at(w - 820, -460, { width: 1300, height: 1100, borderRadius: 650, background: 'radial-gradient(circle, rgba(196,147,42,0.30) 0%, rgba(196,147,42,0.10) 42%, rgba(196,147,42,0) 70%)' }),
    at(-520, hh - 700, { width: 1200, height: 1100, borderRadius: 600, background: 'radial-gradient(circle, rgba(30,158,90,0.26) 0%, rgba(30,158,90,0.08) 45%, rgba(30,158,90,0) 70%)' }),
    ...grid); }

/* ── the pieces ── */
const mono = (s, size, col = S.gold, ls = 6, wt = 600) => h('div', { fontFamily: MONO, fontWeight: wt, fontSize: size, letterSpacing: ls, color: col, lineHeight: 1.1 }, s);
const COLS = [S.white, S.gold, S.green];
function stack(lines, t, start, step, x, y, width, { max = 170, gap = 0.98 } = {}) { const fs = Math.min(...lines.map(l => fitW(l, width, max, 64, 0.7))); const out = [];
  lines.forEach((l, i) => { const s = slam(t, start + i * step); out.push(at(x, y + i * fs * gap, { ...s, transformOrigin: '0% 60%' },
    h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fs, lineHeight: 1, letterSpacing: -3, color: COLS[i % 3], whiteSpace: 'nowrap' }, l))); });
  return { kids: out, height: lines.length * fs * gap, fs }; }
const badge = (size, t0, t) => { const p = E.out(prog(t, t0, 0.6)) * 0.85 + 0.15, sx = Math.max(0.04, Math.abs(Math.cos((1 - p) * Math.PI * 2.5)));
  return h('div', { width: size, height: size, borderRadius: size / 2, border: `3px solid ${S.gold2}`, overflow: 'hidden', opacity: clamp(p * 3), transform: `scaleX(${sx.toFixed(3)})` },
    A.badge ? img(A.badge, { width: size, height: size }) : h('div', { width: size, height: size, background: S.gold })); };
function header(t, day) { return [
  at(64, 54, { alignItems: 'center' }, badge(76, 0.05, t), h('div', { marginLeft: 20, fontFamily: DISP, fontWeight: 900, fontSize: 38, letterSpacing: 1, color: S.white, ...rise(t, -0.1, { dx: -30, dy: 0 }) }, 'THEDESK')),
  day ? at(W - 64 - 360, 78, { width: 360, justifyContent: 'flex-end', ...rise(t, -0.05, { dy: -10 }) }, mono(day, 24, S.gold, 5)) : null]; }
/* the SRO's numbered section rail; the part on screen lights green, the ones done gold */
const RAIL = [['01', 'The call'], ['02', 'The board'], ['03', 'The proof'], ['04', 'The desk']];
function rail(t, P) { const a = P.at, starts = [a.call, a.board, a.proof, a.close], cur = starts.filter(s => t >= s).length - 1, cw = 224;
  return at(64, 1176, { width: W - 128, justifyContent: 'space-between' }, ...RAIL.map(([n, l], i) => { const on = i === cur, done = i < cur, fill = on ? prog(t, starts[i], (starts[i + 1] ?? P.total) - starts[i]) : done ? 1 : 0;
    return h('div', { width: cw, flexDirection: 'column' },
      h('div', { width: cw, height: 4, background: S.line2, position: 'relative' }, at(0, 0, { width: Math.round(cw * fill), height: 4, background: on ? S.green : S.gold2 })),
      h('div', { marginTop: 12, fontFamily: DISP, fontWeight: 900, fontSize: 34, color: on ? S.green : done ? S.gold : S.dim }, n),
      h('div', { marginTop: 2, fontFamily: SANS, fontSize: 24, color: on ? S.white : S.mute }, l)); })); }
const legal = () => at(64, 1292, { width: W - 128, justifyContent: 'center' }, mono(K.LEGAL, 19, S.mute, 2.5, 400));

/* 01 · the call: the kicker is on screen from the first frame (it's the thumbnail), the stack slams in, centred on the page */
function partCall(t, P, card) { const out = [], kick = up(card.kicker || 'THEDESK'), nType = kick.length;
  const fs = Math.min(...P.hook.map(l => fitW(l, W - 120, 200, 64, 0.7))), stH = P.hook.length * fs * 0.98, subH = 120, top = Math.round(160 + (1130 - 160 - (70 + stH + 40 + subH)) / 2);
  out.push(at(64, top, {}, mono(kick.slice(0, nType), 28, S.gold, 9)));
  const st = stack(P.hook, t, HIT.first, HIT.step, 58, top + 66, W - 120, { max: 200 });
  out.push(...st.kids);
  const sy = top + 66 + st.height + 44, s0 = HIT.first + P.hook.length * HIT.step;
  out.push(at(64, sy - 22, { width: Math.round((W - 128) * E.expo(prog(t, s0, 0.8))), height: 3, background: `linear-gradient(90deg, ${S.gold}, rgba(242,201,76,0))` }));
  out.push(at(64, sy, { width: W - 160, ...rise(t, s0 + 0.15, { dy: 24 }) }, h('div', { fontFamily: SANS, fontSize: 42, lineHeight: 1.35, color: S.soft }, cut(P.sub, 90))));
  /* a fan of the card's first slips rising from the bottom of the page, a peek at the board (the app's slips) */
  const subLines = Math.max(1, Math.ceil(cut(P.sub, 90).length * 42 * 0.5 / (W - 160))), fy0 = sy + subLines * 57 + 40, room = 1150 - fy0, nFan = Math.max(0, Math.min(3, P.rows.length, Math.floor((room - 112) / 74) + 1));
  const fan = room >= 150 ? P.rows.slice(0, nFan) : [], fy = Math.max(fy0, Math.min(1150 - 112 - (fan.length - 1) * 74, 800));
  fan.forEach((r, k) => { const p = E.expo(prog(t, s0 + 0.35 + k * 0.12, 0.8)), fl = 6 * Math.sin(t * 1.6 + k), rot = [-6, -2, 3][k], lab = cut(r.label, 26);
    out.push(at(330 + k * 60, fy + k * 74 + fl, { width: 640, height: 112, borderRadius: 14, background: T.slip, opacity: clamp(p * 1.6), transform: tf(0, 360 * (1 - p), 1, rot), alignItems: 'center', justifyContent: 'space-between', padding: '0 26px', boxShadow: '0 18px 0 rgba(0,0,0,0.25)' },
      h('div', { flexDirection: 'column', width: 440 }, h('div', { fontFamily: SLIPT, fontWeight: 800, fontSize: 32, color: T.ink }, lab), r.meta ? h('div', { fontFamily: SLIPT, fontWeight: 500, fontSize: 21, color: T.ink2, marginTop: 4 }, cut(r.meta, 34)) : null),
      r.res && K.RESULT[r.res] ? K.stamp(K.RESULT[r.res][0], K.RESULT[r.res][1], 28, -7) : null)); });
  return out; }
/* 02 · the board: the felt rail and its slips */
function partBoard(t, P, card) { const a = P.at.board, out = [], g = graded(card), landed = P.rows.filter((r, i) => r.res && t >= a + PART.boardIn + i * PART.row + 0.3);
  const ttl = cut(card.title || card.kicker, 34), fs = fitW(ttl, 700, 76, 44, 0.6);
  out.push(at(64, 188, rise(t, a + 0.05, { dy: -20 }), mono(up(card.kicker || ''), 24, S.gold, 7)));
  out.push(at(64, 228, { width: 720, ...rise(t, a + 0.12, { dy: 30 }) }, h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fs, lineHeight: 1, letterSpacing: -1.5, color: S.white }, up(ttl))));
  if (g.length && landed.length) { const tl = tally(landed), bump = landed.length ? 1 + 0.18 * (1 - E.out(prog(t, a + PART.boardIn + (P.rows.indexOf(landed[landed.length - 1])) * PART.row + 0.3, 0.3))) : 1;
    out.push(at(W - 64 - 260, 196, { width: 260, flexDirection: 'column', alignItems: 'flex-end', ...rise(t, a + 0.3, { dy: 0, s0: 0.8 }) },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 92, lineHeight: 1, color: S.gold, transform: `scale(${bump.toFixed(3)})`, transformOrigin: '100% 50%' }, rec(tl)),
      mono('ON THE BOARD', 18, S.mute, 4, 400))); }
  const n = P.rows.length, rh = n > 4 ? 104 : 120, gap = 16, ph = n ? n * rh + (n - 1) * gap + 64 : 260, py = 350, pin = E.expo(prog(t, a + 0.3, 0.7));
  out.push(at(48, py, { width: W - 96, height: ph, borderRadius: 30, border: `3px solid ${T.brass}`, background: K.FELT, opacity: clamp(pin * 2), transform: tf(0, 90 * (1 - pin)) },
    at(10, 10, { width: W - 122, height: ph - 26, borderRadius: 22, border: `1px solid ${hexA(T.foil, 0.25)}` })));
  P.rows.forEach((r, i) => { const s = a + PART.boardIn + i * PART.row, p = E.expo(prog(t, s, 0.5)); if (t < s) return;
    const y = py + 32 + i * (rh + gap), lab = cut(r.label, 34), meta = cut(r.meta, 46), lfs = fitW(lab, 640, 38, 26, 0.56), tilt = (i % 2 ? 0.6 : -0.6) * (1 - p);
    out.push(at(80, y, { width: W - 160, height: rh, borderRadius: 14, background: T.slip, opacity: clamp(p * 2), transform: tf(320 * (1 - p), 0, 1, tilt + (i % 2 ? 0.25 : -0.25)), alignItems: 'center', padding: '0 30px', justifyContent: 'space-between' },
      h('div', { flexDirection: 'column', width: r.res || r.lock ? 640 : 820 },
        h('div', { fontFamily: SLIPT, fontWeight: 800, fontSize: lfs, color: T.ink, lineHeight: 1.1 }, lab),
        meta ? h('div', { fontFamily: SLIPT, fontWeight: 500, fontSize: 24, color: T.ink2, marginTop: 6 }, meta) : null),
      r.res && K.RESULT[r.res] ? h('div', slam(t, s + 0.3, { dur: 0.3, s0: 1.9 }), K.stamp(K.RESULT[r.res][0], K.RESULT[r.res][1], 34, -7))
        : r.lock ? h('div', { width: 64, height: 64, borderRadius: 32, border: `3px solid ${T.brass}`, alignItems: 'center', justifyContent: 'center', ...slam(t, s + 0.3, { dur: 0.3, s0: 1.6 }) }, K.padlock(26, T.brass2)) : null)); });
  if (!n) out.push(at(110, py + 60, { width: W - 220, height: ph - 120, alignItems: 'center', justifyContent: 'center', ...rise(t, a + 0.6, { dy: 30 }) },
    h('div', { fontFamily: SLAB, fontWeight: 800, fontSize: 54, lineHeight: 1.15, color: T.cream, textAlign: 'center' }, cut(P.sub, 80))));
  if (P.more && t > a + PART.boardIn + n * PART.row) out.push(at(64, py + ph + 24, { width: W - 128, justifyContent: 'center', ...rise(t, a + PART.boardIn + n * PART.row, { dy: 16 }) },
    mono(`+${P.more} MORE ON THE FULL CARD`, 24, S.gold, 5)));
  return out; }
/* 03 · the proof: the SRO's tiles and status rows */
function partProof(t, P) { const a = P.at.proof, out = [], { tiles, checks } = P.proof, tw = 300, tg = (W - 128 - 3 * tw) / 2;
  out.push(at(64, 190, rise(t, a, { dy: -16 }), mono('THE RECEIPTS · NOTHING HIDDEN', 26, S.gold, 7)));
  tiles.forEach((x, i) => { const s = a + 0.25 + i * 0.12, p = prog(t, a + 0.3, 1.0), v = countUp(x.v, E.out(p));
    out.push(at(64 + i * (tw + tg), 250, { width: tw, height: 236, borderRadius: 24, background: S.tile, border: `2px solid ${S.line}`, flexDirection: 'column', padding: '30px 28px', ...rise(t, s, { dy: 50 }) },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: fitW(x.v, 250, 92, 50, 0.64), lineHeight: 1, color: S.gold }, v),
      h('div', { marginTop: 18, fontFamily: SANS, fontSize: 27, lineHeight: 1.3, color: S.soft }, cut(x.l, 40)))); });
  checks.forEach(([ttl, sub], i) => { const s = a + 1.7 + i * 0.4, y = 530 + i * 142;
    out.push(at(64, y, { width: W - 128, height: 120, borderRadius: 22, background: S.tile, border: `2px solid ${S.line}`, alignItems: 'center', padding: '0 30px', ...rise(t, s, { dx: -60, dy: 0 }) },
      h('div', { width: 56, height: 56, borderRadius: 28, background: S.green, alignItems: 'center', justifyContent: 'center', ...slam(t, s + 0.12, { dur: 0.3, s0: 1.8 }) },
        h('div', { width: 26, height: 14, borderLeft: `5px solid ${S.bg}`, borderBottom: `5px solid ${S.bg}`, transform: 'translate(0px, -3px) rotate(-45deg)' })),
      h('div', { marginLeft: 28, flexDirection: 'column' },
        h('div', { fontFamily: SANS, fontWeight: 600, fontSize: 38, color: S.white }, ttl),
        h('div', { marginTop: 6 }, mono(sub, 21, S.mute, 4, 400))))); });
  return out; }
/* a number counting up to its final form ("6-2", "75%", "+4.6u", "D$1,071" keep their shape) */
export function countUp(v, p) { v = String(v); if (p >= 1 || /\d-\d/.test(v)) return v; return v.replace(/\d+(\.\d+)?/g, m => { const n = parseFloat(m), d = (m.split('.')[1] || '').length; return (n * p).toFixed(d); }); }
/* 04 · the desk: the SRO cover, phones and all */
function phone(src, w, rot) { const hh = Math.round(w * 1992 / 1170), r = Math.round(w * 0.14), b = Math.round(w * 0.04);
  return h('div', { width: w + 2 * b, height: hh + 2 * b, borderRadius: r + b, background: '#050607', border: `2px solid ${S.line2}`, padding: b, transform: `rotate(${rot}deg)` },
    src ? img(src, { width: w, height: hh, borderRadius: r }) : h('div', { width: w, height: hh, borderRadius: r, background: K.FELT })); }
function partClose(t, P) { const a = P.at.close, out = [], [s1, s2] = P.shots, pA = E.expo(prog(t, a + 0.15, 0.8)), pB = E.expo(prog(t, a + 0.35, 0.8)), drift = 10 * Math.sin((t - a) * 0.9);
  out.push(at(596, 240 + drift, { opacity: clamp(pA * 2), transform: tf(420 * (1 - pA), 0) }, phone(A.shots[s1], 300, -8)));
  out.push(at(762, 452 - drift, { opacity: clamp(pB * 2), transform: tf(460 * (1 - pB), 0) }, phone(A.shots[s2], 300, 7)));
  out.push(at(64, 196, rise(t, a + 0.1, { dy: -16 }), mono(P.ask ? P.ask.kicker : 'THE WHOLE CARD · EVERY NIGHT', 24, S.gold, 6)));
  out.push(...stack(P.ask ? P.ask.hook : ['WATCH IT.', 'TAIL IT.', 'BACK IT.'], t, a + 0.8, 0.3, 58, 270, 540, { max: 118 }).kids);
  const py = 690, pp = E.back(prog(t, a + 1.9, 0.45)), glint = prog(t, a + 2.4, 0.9);
  if (t >= a + 1.9) out.push(at(64, py, { opacity: clamp(prog(t, a + 1.9, 0.2)), transform: tf(0, 0, lerp(0.6, 1, pp)), transformOrigin: '0% 50%' },
    h('div', { position: 'relative', overflow: 'hidden', borderRadius: 999, background: K.FOIL_X, padding: '24px 44px', alignItems: 'center' },
      h('div', { fontFamily: DISP, fontWeight: 900, fontSize: 40, color: T.ink, letterSpacing: -0.5 }, K.APP_HOST),
      glint > 0 && glint < 1 ? at(Math.round(-160 + 760 * glint), -20, { width: 44, height: 140, background: 'rgba(255,255,255,0.32)', transform: 'rotate(18deg)' }) : null)));
  out.push(at(64, py + 132, { width: 520, ...rise(t, a + 2.3, { dy: 18 }) }, h('div', { fontFamily: SANS, fontSize: 32, lineHeight: 1.35, color: S.soft }, P.ask ? P.ask.sub : 'Free picks with an account. Every result posted, win or lose.')));
  if (!P.ask) out.push(at(64, 1080, { width: W - 128, justifyContent: 'center', ...rise(t, a + 2.8, { dy: 14 }) }, mono('NO PROMISES. NO POLITICS. JUST PRESSURE.', 25, S.gold, 5)));
  return out; }

/* ── the Story's own bands (tall only): above the scene a live strip, below it a moving ticker and the address. Facebook's
   feed shows only the middle 4:5, so these are extra, never needed: the scene alone still carries the helpline and the address ── */
const TICK = () => `FREE PICKS WITH AN ACCOUNT  ·  EVERY RESULT POSTED, WIN OR LOSE  ·  ${up(K.APP_HOST)}  ·  LOCKED BEFORE THE GAME  ·  GRADED AT THE FINAL  ·  `;
function bandTop(t, D, day) { const pulse = 0.55 + 0.45 * Math.abs(Math.sin(t * 3.2)), p = E.expo(prog(t, -0.1, 0.6));
  return [
    at(0, 112, { width: D.w, justifyContent: 'center', alignItems: 'center', opacity: clamp(p * 2), transform: tf(0, -14 * (1 - p)) },
      h('div', { width: 16, height: 16, borderRadius: 8, background: S.green, opacity: pulse, marginRight: 18 }),
      mono(day ? `LIVE ON THE DESK  ·  ${day}` : 'LIVE ON THE DESK', 26, S.gold, 7)),
    at(0, 168, { width: D.w, justifyContent: 'center', opacity: clamp(prog(t, 0.2, 0.5)) }, h('div', { fontFamily: SANS, fontSize: 28, color: S.mute }, 'Every pick locked before the game. Graded at the final.')),
    at(64, 246, { width: Math.round((D.w - 128) * E.out(prog(t, 0, 0.9))), height: 2, background: `linear-gradient(90deg, ${S.gold2}, rgba(242,201,76,0))` })]; }
function bandBottom(t, D) { const y0 = D.top + H, s = TICK(), cw = 26 * 0.6 + 6, sw = Math.round(s.length * cw), x = -Math.round((t * 120) % sw), p = E.expo(prog(t, 0.3, 0.7));
  return [
    at(0, y0 + 40, { width: D.w, height: 2, background: S.line2 }),
    at(x, y0 + 66, { opacity: clamp(p * 2) }, h('div', { fontFamily: MONO, fontWeight: 600, fontSize: 26, letterSpacing: 6, color: S.gold, whiteSpace: 'nowrap' }, s + s + s)),
    at(0, y0 + 122, { width: D.w, height: 2, background: S.line2 }),
    at(0, y0 + 168, { width: D.w, justifyContent: 'center', opacity: clamp(prog(t, 0.6, 0.6)) },
      h('div', { borderRadius: 999, border: `2px solid ${S.gold2}`, padding: '14px 34px', fontFamily: DISP, fontWeight: 900, fontSize: 32, letterSpacing: 0.5, color: S.white }, K.APP_HOST))]; }

/* ── one frame ── */
export function frameAt(t, card, P, shape = 'feed') { const tall = shape === 'tall', a = P.at, xf = PART.xf, kids = [];
  const pg = 90 * ((t * 0.05) % 1);   /* the grid drifts one cell every 20 s */
  if (!tall) kids.push(A.page ? at(-90 + pg * 0.6, -90 + pg, {}, img(A.page, { width: W + 180, height: H + 180 })) : at(0, 0, { width: W, height: H, background: S.bg }));
  const part = (s, e, fn) => { if (t < s - 0.01 || t > e + xf) return; const o = t > e ? 1 - prog(t, e, xf) : 1, cam = 1 + 0.022 * prog(t, s, e - s);
    kids.push(at(0, 0, { width: W, height: H, opacity: o, transform: `scale(${cam.toFixed(4)}) translate(0px, ${(-30 * prog(t, e, xf)).toFixed(1)}px)` }, ...fn())); };
  part(a.call, a.board - xf, () => partCall(t, P, card));
  part(a.board, a.proof - xf, () => partBoard(t, P, card));
  part(a.proof, a.close - xf, () => partProof(t, P));
  part(a.close, P.total + 1, () => partClose(t, P));
  kids.push(...header(t, card.__day || ''));
  kids.push(at(0, 0, { width: Math.round(W * clamp(t / P.total)), height: 7, background: `linear-gradient(90deg, ${S.gold2}, ${S.gold})` }));
  kids.push(rail(t, P), legal());
  /* a flash on each hit of the stacks */
  const hits = [...P.hook.map((_, i) => HIT.first + i * HIT.step), ...[0, 1, 2].map(i => a.close + 0.8 + i * 0.3)];
  const fl = Math.max(0, ...hits.map(s => t >= s && t < s + 0.14 ? 0.16 * (1 - (t - s) / 0.14) : 0));
  const sh = Math.max(0, ...hits.map(s => t >= s && t < s + 0.22 ? 1 - (t - s) / 0.22 : 0));
  const shake = sh > 0 ? `translate(${(7 * sh * Math.sin(t * 90)).toFixed(1)}px, ${(9 * sh * Math.cos(t * 77)).toFixed(1)}px)` : 'translate(0px, 0px)';
  if (!tall) { if (fl > 0.005) kids.push(at(0, 0, { width: W, height: H, background: `rgba(255,248,225,${fl.toFixed(3)})` }));
    return h('div', { width: W, height: H, position: 'relative', background: S.bg, transform: shake }, ...kids); }
  const D = dims('tall');
  return h('div', { width: D.w, height: D.h, position: 'relative', background: S.bg, transform: shake },
    A.pageTall ? at(-90 + pg * 0.6, -90 + pg, {}, img(A.pageTall, { width: D.w + 180, height: D.h + 180 })) : null,
    ...bandTop(t, D, card.__day || ''), at(0, D.top, { width: W, height: H }, ...kids), ...bandBottom(t, D),
    fl > 0.005 ? at(0, 0, { width: D.w, height: D.h, background: `rgba(255,248,225,${fl.toFixed(3)})` }) : null); }

/* ── drawing: up to 4 worker threads, frames piped to ffmpeg in order (as motion.mjs) ── */
export const ffArgs = (out, fps = FPS, w = W, hh = H) => ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${hh}`, '-r', String(fps), '-i', 'pipe:0',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', '-an', out];
async function drawOne(card, P, t, shape = 'feed') { const D = dims(shape), svg = await A.R.satori(frameAt(t, card, P, shape), { width: D.w, height: D.h, fonts: A.fonts });
  const px = new A.R.Resvg(svg, { fitTo: { mode: 'width', value: D.w } }).render().pixels; return px.buffer.slice(px.byteOffset, px.byteOffset + px.byteLength); }
if (!isMainThread && workerData && workerData.tdBroadcast) { (async () => { await assets(); const card = workerData.card, P = plan(card);
  parentPort.on('message', async i => { try { const ab = await drawOne(card, P, i / workerData.fps, workerData.shape); parentPort.postMessage({ i, ab }, [ab]); } catch (e) { parentPort.postMessage({ i, err: String(e && e.message || e) }); } });
  parentPort.postMessage({ ready: true }); })(); }
export async function still(card, t, shape = 'feed') { if (!await assets()) return null; const P = plan(card), D = dims(shape); const svg = await A.R.satori(frameAt(t, card, P, shape), { width: D.w, height: D.h, fonts: A.fonts });
  return Buffer.from(new A.R.Resvg(svg, { fitTo: { mode: 'width', value: D.w } }).render().asPng()); }
export async function render(card, opt = {}) { if (!card || !await assets()) return null;
  const shape = opt.shape || shapeOf(opt.env), D = dims(shape), P = plan(card), fps = opt.fps || FPS, n = Math.round(P.total * fps), dir = mkdtempSync(path.join(os.tmpdir(), 'tdb-')), out = path.join(dir, 'out.mp4'), t0 = Date.now();
  const nw = Math.max(0, Math.min(opt.workers ?? os.cpus().length, 4, n));
  const ff = spawn(opt.ffmpeg || process.env.FFMPEG_PATH || 'ffmpeg', ffArgs(out, fps, D.w, D.h), { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '', dead = false;
  ff.stderr.on('data', d => { err += d; }); const done = new Promise(res => ff.on('close', code => res(code))); ff.on('error', e => { dead = true; err += String(e && e.message); }); ff.stdin.on('error', () => { dead = true; });
  const write = async ab => { if (!ff.stdin.write(Buffer.from(ab))) await new Promise(r => ff.stdin.once('drain', r)); };
  const pool = []; try {
    if (nw > 1) { const got = new Map(); let next = 0, sent = 0, fail = null, wake = null; const ping = () => { if (wake) { const w = wake; wake = null; w(); } };
      for (let k = 0; k < nw; k++) { const w = new Worker(new URL(import.meta.url), { workerData: { tdBroadcast: true, card, fps, shape } }); pool.push(w);
        w.on('error', e => { fail = String(e && e.message || e); ping(); });
        w.on('message', m => { if (m.ready) { for (let j = 0; j < 2 && sent < n; j++) w.postMessage(sent++); return; } if (m.err) fail = m.err; else got.set(m.i, m.ab); if (sent < n) w.postMessage(sent++); ping(); }); }
      while (next < n && !dead) { if (fail) throw new Error(fail); if (got.has(next)) { const ab = got.get(next); got.delete(next); await write(ab); next++; continue; }
        await new Promise(r => { wake = r; setTimeout(r, 2000); }); } }
    else for (let i = 0; i < n && !dead; i++) await write(await drawOne(card, P, i / fps, shape));
    ff.stdin.end(); const code = await done; if (code !== 0 || dead) { log('ffmpeg failed:', String(err).slice(0, 200)); return null; }
    const mp4 = readFileSync(out); log(`${String(card.kicker || '').slice(0, 30)} · ${D.w}×${D.h} · ${n} frames · ${P.total.toFixed(1)} s · ${((Date.now() - t0) / 1000).toFixed(0)} s to draw · ${(mp4.length / 1e6).toFixed(2)} MB`);
    return { mp4, P, secs: (Date.now() - t0) / 1000, w: D.w, h: D.h, shape }; }
  catch (e) { log('failed:', String(e && e.message || e).slice(0, 200)); try { ff.kill(); } catch (_) {} return null; }
  finally { for (const w of pool) w.terminate(); rmSync(dir, { recursive: true, force: true }); } }
/* Dec 24 · the pieces The Reads (readcast.mjs) borrows, so both videos keep one look */
export { E, prog, rise, slam, stack, mono, tf, clamp, lerp, header, legal, bandTop, bandBottom, partCall, partClose, assets, cut, fitW, up, txt };
