/* ═══ THE DAILY VIDEO · THE SRO LOOK IN MOTION (Dec 1) ════════════════════════════════════════════════════════════
   Dec 1, Chris: "the worker that's creating our videos for the telegram and Facebook need to get stylings comparable to that SRO
   visual.. also animations that reflect it… they are too basic and dull". So the daily video stops being five still cards
   crossfaded and becomes a short motion piece in the Status Report's own language (Noah's SRO No. 3):
     · the page: near-black with a faint drafting grid that drifts, a gold glow top right and a green one bottom left, the gold
       foil bar across the top (here it fills as the video plays, so it doubles as the progress bar)
     · the type: Archivo Black headlines stacked three lines in white, gold and green (WATCH IT. TAIL IT. BACK IT.), IBM Plex Mono
       kickers spaced wide and numbered ("02 · ONE SIDE"), typed on with a gold cursor; Plex Sans for the plain words
     · the devices: dark stat cards with thin rules and big gold numbers that count, the green felt panel the cast sits on, the
       die-struck clay chips (drawn from the app's own insignia.js, so a voice wears the same chip here as in the app), the gold
       outlined stamp, check cards for the receipts, and the numbered section rail (01 02 03…) that lights as each part plays
     · the motion: a logo sting to open, then every element staggered in (lines rise, chips spin and land, numbers count, the
       split bar fills, results stamp), a gold beam wiping between parts, and the stamp and the address to close
   Same words, same data, same 1080×1920 frame as before (videoSpec in growth.mjs); text stays clear of the bottom quarter and the
   right edge where TikTok and Reels draw their buttons. Every frame is drawn with satori + resvg and piped straight to ffmpeg
   (H.264, 30 fps, no sound: TikTok, Reels and Shorts add music in the app). renderVideo() hands back the MP4, or null. */
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as Soc from './social.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
export const W = 1080, H = 1920, FPS = 30;
const log = (...a) => console.log('[motion]', ...a);

/* ── the SRO palette ── */
export const C = { bg: '#0A0D12', card: '#10151D', card2: '#141B26', rule: '#243042', rule2: '#2E3B50', ink: '#F2F4F8', soft: '#C9D2DE', mute: '#8D9AAE', dim: '#5B6678',
  gold: '#F2C94C', gold2: '#C9A227', goldHi: '#FFE8A3', green: '#3DDC84', green2: '#22B864', felt: '#123A26', felt2: '#0A2117', loss: '#FF6B5B', push: '#8D9AAE' };
const LINE_COLORS = [C.ink, C.gold, C.green];

/* ── easing and timing ── */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = { out: t => 1 - Math.pow(1 - clamp(t), 3), in: t => Math.pow(clamp(t), 3), expo: t => (t = clamp(t)) === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  back: t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }, inOut: t => (t = clamp(t)) < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
const prog = (t, start, dur) => clamp((t - start) / dur);
/* an element rising in: opacity and a slide (dy/dx), optionally a scale */
const rise = (t, start, { dur = 0.55, dy = 70, dx = 0, s0 = 1, fn = ease.expo } = {}) => { const p = fn(prog(t, start, dur)), o = clamp(prog(t, start, dur * 0.6));
  return { opacity: o, transform: `translate(${(dx * (1 - p)).toFixed(1)}px, ${(dy * (1 - p)).toFixed(1)}px) scale(${lerp(s0, 1, p).toFixed(4)})` }; };
/* a stamp slamming down: big and faint to its size, with a small overshoot */
const slam = (t, start, rot = -4, dur = 0.42) => { const p = prog(t, start, dur), s = p < 1 ? lerp(1.9, 1, ease.back(p)) : 1;
  return { opacity: clamp(p * 2.5), transform: `rotate(${rot}deg) scale(${s.toFixed(4)})` }; };

/* ── the tree helpers (satori: every box is flex) ── */
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter(c => c != null && c !== false && c !== '') } });
const img = (src, style) => ({ type: 'img', props: { src, style: { display: 'flex', ...style } } });
const at = (x, y, style, ...kids) => h('div', { position: 'absolute', left: x, top: y, ...style }, ...kids);
const txt = s => Soc.txt(s);
const clip = (s, n) => { s = txt(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const up = s => txt(s).toUpperCase();

/* ── assets: fonts, the badge, the chips (rasterised once per video) ── */
let A = null;
async function assets() { if (A) return A; const R = await Soc.renderer(); if (!R) return null;
  const fs = (pkg, file) => { try { return readFileSync(path.join(HERE, 'node_modules', '@fontsource', pkg, 'files', file)); } catch (e) { return null; } };
  const extra = [['Mono', 'ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff', 500], ['Mono', 'ibm-plex-mono', 'ibm-plex-mono-latin-600-normal.woff', 600],
    ['Cond', 'barlow-condensed', 'barlow-condensed-latin-800-normal.woff', 800]].map(([name, pkg, file, weight]) => { const data = fs(pkg, file); return data ? { name, data, weight, style: 'normal' } : null; }).filter(Boolean);
  const fonts = [...R.fonts, ...extra], has = n => fonts.some(f => f.name === n);
  const pic = f => { try { return 'data:image/png;base64,' + readFileSync(path.join(ROOT, 'brand', f)).toString('base64'); } catch (e) { return null; } };
  /* the app's own chips (desk/insignia.js has no imports; loaded from its source so Node 20 needn't guess it's a module) */
  let chipSvg = null; try { chipSvg = (await import('data:text/javascript;base64,' + readFileSync(path.join(ROOT, 'desk', 'insignia.js')).toString('base64'))).chipSvg; } catch (e) { log('no insignia.js — chips fall back to plain coins'); }
  A = { R, fonts, mono: has('Mono') ? 'Mono' : 'Plex', cond: has('Cond') ? 'Cond' : 'Archivo', badge: pic('badge-320.png'), logo: pic('thedesk-logo.png'), chipSvg, chips: new Map(), icons: new Map() };
  return A; }
/* the insignia's gradients (insignia.js puts these in the page once; a standalone chip carries its own) */
const CHIP_DEFS = `<defs><radialGradient id="insShade" cx="34%" cy="26%" r="82%"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".46"/></radialGradient>
  <radialGradient id="insWell" cx="50%" cy="62%" r="64%"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <linearGradient id="insFoil" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".34" stop-color="#F4D46E"/><stop offset=".62" stop-color="#C08F2E"/><stop offset=".82" stop-color="#F6DC86"/><stop offset="1" stop-color="#E2B54A"/></linearGradient>
  <linearGradient id="insRing" gradientUnits="userSpaceOnUse" x1="10" y1="8" x2="54" y2="58"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".4" stop-color="#E9C25A"/><stop offset=".7" stop-color="#9C7023"/><stop offset="1" stop-color="#F2D067"/></linearGradient></defs>`;
/* the app's markup goes through the browser's forgiving HTML parser, which keeps the first of a doubled attribute (a mark's
   stroke-width="2.2" then stroke-width="1.6"); resvg reads strict XML, so the doubles go here, the first one kept, as in the app */
const dedupe = svg => svg.replace(/<([a-zA-Z]+)((?:\s+[a-zA-Z:-]+="[^"]*")*)\s*(\/?)>/g, (m, tag, attrs, sl) => { const seen = new Set(), keep = [];
  for (const [, k, v] of attrs.matchAll(/\s+([a-zA-Z:-]+)="([^"]*)"/g)) if (!seen.has(k)) { seen.add(k); keep.push(` ${k}="${v}"`); } return `<${tag}${keep.join('')}${sl ? '/' : ''}>`; });
export function chipStandalone(c, chipSvg) { const inner = chipSvg ? dedupe(chipSvg(c, 64)) : null;
  if (inner) return inner.replace(/^<svg([^>]*)>/, (m, a) => `<svg xmlns="http://www.w3.org/2000/svg"${a.replace(/\s(class|aria-hidden|focusable)="[^"]*"/g, '')}>${CHIP_DEFS}`);
  const col = /^#[0-9a-f]{6}$/i.test(String(c && c.color)) ? c.color : C.gold;   /* no insignia.js: a plain coin in the voice's color */
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${CHIP_DEFS}<circle cx="32" cy="32" r="31" fill="${col}"/><circle cx="32" cy="32" r="31" fill="url(#insShade)"/><circle cx="32" cy="32" r="21" fill="#0B1A12"/><circle cx="32" cy="32" r="23.6" fill="none" stroke="url(#insRing)" stroke-width="1.6"/></svg>`; }
function chip(c) { const k = c && (c.v || c.name) || '?'; if (A.chips.has(k)) return A.chips.get(k);
  let src = null; try { const png = new A.R.Resvg(chipStandalone(c || {}, A.chipSvg), { fitTo: { mode: 'width', value: 480 }, background: 'rgba(0,0,0,0)' }).render().asPng(); src = 'data:image/png;base64,' + Buffer.from(png).toString('base64'); } catch (e) { src = null; }
  A.chips.set(k, src); return src; }
const ICON = { W: '<path d="M6 12.5l4 4 8-9" fill="none" stroke="#06140C" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>', L: '<path d="M7 7l10 10M17 7L7 17" fill="none" stroke="#2A0806" stroke-width="3.2" stroke-linecap="round"/>', P: '<path d="M7 12h10" fill="none" stroke="#14181F" stroke-width="3.2" stroke-linecap="round"/>' };
function icon(res) { if (A.icons.has(res)) return A.icons.get(res); const col = res === 'W' ? C.green : res === 'L' ? C.loss : C.push;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="12" fill="${col}"/>${ICON[res] || ICON.P}</svg>`;
  const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'); A.icons.set(res, src); return src; }

/* ── the plan: each part of the video gets its time; an intro sting opens it ── */
const DUR = { hook: 3.4, side: 3.9, count: 3.7, list: 4.6, cta: 4.4 };
export const INTRO = 1.4;
const RAIL = { debate: ['The split', 'One side', 'Other side', 'The count', 'Your call'], receipts: ['Receipts', 'Graded', 'The record', 'Your call'] };
export function plan(spec) { let t = INTRO; const parts = spec.frames.map((f, i) => { const d = DUR[f.k] || 3.6, p = { f, i, start: t, end: t + d }; t += d; return p; });
  return { parts, total: t }; }

/* ── the page that stays put: grid, glows, foil bar, header, rail, footer ── */
function page(t, total, spec, P, introP) {
  const kids = [], off = (t * 14) % 72;
  for (let x = 36; x < W; x += 72) kids.push(at(x, 0, { width: 1, height: H, background: 'rgba(255,255,255,0.035)' }));
  for (let y = -72 + off; y < H; y += 72) kids.push(at(0, y, { width: W, height: 1, background: 'rgba(255,255,255,0.035)' }));
  const br = 0.82 + 0.18 * Math.sin(t * 1.6);
  kids.push(at(380, -420, { width: 1100, height: 1100, borderRadius: 550, opacity: br, background: 'radial-gradient(circle, rgba(242,201,76,0.24), rgba(242,201,76,0.06) 45%, rgba(242,201,76,0) 70%)' }));
  kids.push(at(-520, 1080, { width: 1300, height: 1300, borderRadius: 650, opacity: 0.75 + 0.25 * Math.sin(t * 1.1 + 1), background: 'radial-gradient(circle, rgba(61,220,132,0.20), rgba(34,184,100,0.06) 45%, rgba(34,184,100,0) 70%)' }));
  /* the foil bar: the SRO's top rule, filling as the video plays */
  const pr = clamp(t / total), fw = Math.max(40, Math.round(W * pr));
  kids.push(at(0, 0, { width: W, height: 14, background: 'rgba(242,201,76,0.10)' }));
  kids.push(at(0, 0, { width: fw, height: 14, background: `linear-gradient(90deg, ${C.gold2}, ${C.gold} 70%, ${C.goldHi})` }));
  kids.push(at(fw - 6, -6, { width: 26, height: 26, borderRadius: 13, background: 'radial-gradient(circle, rgba(255,240,190,0.95), rgba(255,240,190,0) 70%)' }));
  /* the cast parade: every voice's chip rolling along under the page (decor only, in the zone the apps draw over) */
  const cast = (spec.cast || []).filter(c => c && c.v), pp = ease.out(prog(introP, 0.8, 0.2));
  if (cast.length && pp > 0) { const cs = 132, gap = 34, span = cast.length * (cs + gap), shift = (t * 46) % span;
    for (let k = 0; k * span < W + span; k++) cast.forEach((c, j) => { const x = Math.round(k * span + j * (cs + gap) - shift); if (x < -cs || x > W) return; const src = chip(c); if (!src) return;
      kids.push(at(x, 1610 + Math.round(10 * Math.sin(t * 2 + j)), { width: cs, height: cs, opacity: 0.42 * pp }, img(src, { width: cs, height: cs }))); });
    kids.push(at(0, 1560, { width: W, height: 240, background: `linear-gradient(90deg, ${C.bg}, rgba(10,13,18,0) 18%, rgba(10,13,18,0) 82%, ${C.bg})` })); }
  /* the header: its text fades in as the sting's badge flies up; the badge itself is the sting's until it lands */
  const hp = ease.out(prog(introP, 0.7, 0.3)), landed = introP >= 1;
  if (hp > 0) { kids.push(at(84, 64, { opacity: hp, alignItems: 'center', gap: 22 }, A.badge ? img(A.badge, { width: 96, height: 96, opacity: landed ? 1 : 0 }) : null,
      h('div', { flexDirection: 'column' }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 44, letterSpacing: 3, color: C.ink, lineHeight: 1 }, 'THEDESK'),
        h('div', { marginTop: 10, fontFamily: A.mono, fontWeight: 500, fontSize: 20, letterSpacing: 6, color: C.mute }, 'PICKS / ANALYSIS / EDGE'))));
    kids.push(at(560, 92, { opacity: hp, width: 370, justifyContent: 'flex-end', fontFamily: A.mono, fontWeight: 600, fontSize: 24, letterSpacing: 5, color: C.gold }, up(spec.day || '')));
    kids.push(at(84, 186, { opacity: hp, width: 846, height: 1, background: C.rule })); }
  /* the section rail (the SRO cover's 01 02 03…): done parts gold, the current one filling, the last one green */
  const n = P.parts.length, gap = 12, sw = Math.floor((846 - gap * (n - 1)) / n), labs = RAIL[spec.kind] || [];
  const rp = ease.out(prog(introP, 0.8, 0.2));
  if (rp > 0) P.parts.forEach((p, i) => { const fill = clamp((t - p.start) / (p.end - p.start)), last = i === n - 1, col = last ? C.green : C.gold;
    const x = 84 + i * (sw + gap), on = t >= p.start;
    kids.push(at(x, 1288, { opacity: rp, width: sw, height: 4, background: C.rule }));
    if (fill > 0) kids.push(at(x, 1288, { opacity: rp, width: Math.max(4, Math.round(sw * fill)), height: 4, background: col }));
    kids.push(at(x, 1304, { opacity: rp * (on ? 1 : 0.55), flexDirection: 'column' }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 34, color: on ? col : C.dim, lineHeight: 1 }, String(i + 1).padStart(2, '0')),
      h('div', { marginTop: 8, fontFamily: 'Plex', fontWeight: 400, fontSize: 24, color: on ? C.soft : C.dim }, labs[i] || ''))); });
  if (rp > 0) kids.push(at(84, 1398, { opacity: rp, fontFamily: A.mono, fontWeight: 500, fontSize: 22, letterSpacing: 4, color: C.mute }, 'FOR ENTERTAINMENT · 21+'));
  return kids; }

/* the gold beam that wipes between parts */
function beam(t, P) { const out = []; for (const p of P.parts.slice(1)) { const q = prog(t, p.start - 0.22, 0.46); if (q <= 0 || q >= 1) continue; const y = Math.round(lerp(230, 1270, ease.inOut(q)));
  out.push(at(0, y - 60, { width: W, height: 60, opacity: Math.sin(q * Math.PI), background: 'linear-gradient(180deg, rgba(242,201,76,0), rgba(242,201,76,0.16))' }));
  out.push(at(0, y, { width: W, height: 5, opacity: Math.sin(q * Math.PI), background: `linear-gradient(90deg, rgba(242,201,76,0), ${C.goldHi} 30%, ${C.gold} 70%, rgba(242,201,76,0))`, boxShadow: '0 0 28px 8px rgba(242,201,76,0.55)' })); }
  return out; }

/* ── the intro sting: the badge lands inside a ring of milled teeth, the wordmark and the day type on ── */
function intro(t, spec) { const kids = [], p = t / INTRO, leave = ease.inOut(prog(t, INTRO - 0.5, 0.5)), cx = 540, cy = 780;
  const size = lerp(400, 96, leave), x = lerp(cx - 200, 84, leave), y = lerp(cy - 200, 64, leave), land = ease.back(prog(t, 0.05, 0.6));
  const ringO = (1 - leave) * clamp(prog(t, 0.1, 0.2));
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, lit = prog(t, 0.15 + i * 0.008, 0.12), r = 262;
    kids.push(at(cx + r * Math.cos(a) - 4, cy + r * Math.sin(a) - 13, { width: 8, height: 26, borderRadius: 3, opacity: ringO * (0.25 + 0.75 * lit), background: lit > 0.5 ? C.gold : C.rule2, transform: `rotate(${(a * 180 / Math.PI + 90).toFixed(1)}deg)` })); }
  kids.push(at(cx - 300, cy - 300, { width: 600, height: 600, borderRadius: 300, opacity: (1 - leave) * 0.9 * land, background: 'radial-gradient(circle, rgba(242,201,76,0.28), rgba(242,201,76,0) 65%)' }));
  const src = A.logo || A.badge; if (src) kids.push(at(x, y, { width: size, height: size, opacity: clamp(prog(t, 0.05, 0.25)), transform: `scale(${leave > 0 ? 1 : lerp(0.55, 1, land).toFixed(4)})` },
    img(src, { width: size, height: size, borderRadius: size / 2, border: `${Math.max(2, Math.round(size / 80))}px solid ${C.gold}` })));
  const wo = 1 - leave; if (wo > 0.01) { const word = 'THEDESK';
    kids.push(at(0, cy + 300, { width: W, justifyContent: 'center', opacity: wo }, ...word.split('').map((ch, i) => { const r = rise(t, 0.35 + i * 0.045, { dur: 0.4, dy: 40 });
      return h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 96, letterSpacing: 6, color: C.ink, opacity: r.opacity, transform: r.transform }, ch); })));
    const line = up(`${spec.kind === 'debate' ? 'The Desk Debate' : 'Receipts'} · ${spec.day || ''}`), n = Math.floor(clamp(prog(t, 0.55, 0.5)) * line.length);
    kids.push(at(0, cy + 430, { width: W, justifyContent: 'center', opacity: wo, fontFamily: A.mono, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: C.gold, alignItems: 'center' }, line.slice(0, n) || ' ', cursor(n < line.length && n > 0))); }
  return kids; }

/* ── the parts ── */
function kicker(lt, i, text) { const s = `${String(i + 1).padStart(2, '0')} · ${up(text)}`, n = Math.floor(clamp(lt / 0.55) * s.length), blink = n >= s.length && Math.floor(lt * 2.4) % 2 === 0;
  return at(84, 236, { fontFamily: A.mono, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: C.gold, alignItems: 'center' }, s.slice(0, n), cursor(n < s.length || blink)); }
const cursor = on => h('div', { width: 18, height: 34, marginLeft: 4, background: C.gold, opacity: on ? 1 : 0 });
/* three stacked lines, the cover's white/gold/green; fewest lines that keep the longest one shortest */
export function stack(text, most = 3) { const w = up(text).split(/\s+/).filter(Boolean); if (!w.length) return [];
  let best = [w.join(' ')], bestMax = best[0].length; const k = Math.min(most, w.length);
  const tryN = (n, from, acc) => { if (n === 1) { const L = [...acc, w.slice(from).join(' ')], m = Math.max(...L.map(s => s.length)); if (m < bestMax) { best = L; bestMax = m; } return; }
    for (let j = from + 1; j <= w.length - n + 1; j++) tryN(n - 1, j, [...acc, w.slice(from, j).join(' ')]); };
  for (let n = 2; n <= k; n++) tryN(n, 0, []); return best; }
function headline(lt, text, y, { start = 0.2, colors = LINE_COLORS, max = 172 } = {}) { const L = stack(text), m = Math.max(...L.map(s => s.length)), fs = Math.min(max, Math.floor(880 / (m * 0.64)));
  return at(80, y, { flexDirection: 'column' }, ...L.map((s, i) => { const r = rise(lt, start + i * 0.13, { dur: 0.6, dy: 110 });
    return h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: fs, lineHeight: 0.98, letterSpacing: -Math.round(fs * 0.035), color: colors[i % colors.length], opacity: r.opacity, transform: r.transform }, s); })); }
const card = (style, ...kids) => h('div', { background: C.card, border: `2px solid ${C.rule}`, borderRadius: 26, ...style }, ...kids);
const monoLab = (s, col = C.gold, size = 24) => h('div', { fontFamily: A.mono, fontWeight: 600, fontSize: size, letterSpacing: 6, color: col }, s);
const stamp = (s, col = C.gold, size = 30) => h('div', { border: `3px solid ${col}`, borderRadius: 14, padding: '14px 26px', fontFamily: A.mono, fontWeight: 600, fontSize: size, letterSpacing: 6, color: col, background: 'rgba(10,13,18,0.6)' }, s);
/* a foil shine sweeping across a box once */
const shine = (lt, start, w, hgt) => { const q = prog(lt, start, 0.7); if (q <= 0 || q >= 1) return null;
  return at(lerp(-260, w + 60, ease.inOut(q)), -40, { width: 200, height: hgt + 80, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,240,190,0), rgba(255,240,190,0.16), rgba(255,240,190,0))' }); };
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
const fitSize = (s, steps) => { const n = txt(s).length; for (const [len, fs] of steps) if (n <= len) return fs; return steps[steps.length - 1][1]; };

function hook(lt, f, spec) { const kids = [kicker(lt, 0, f.kicker), headline(lt, f.big, 312)];
  const L = stack(f.big), top = 312 + L.length * Math.min(172, Math.floor(880 / (Math.max(...L.map(s => s.length)) * 0.64))) * 0.98 + 50;
  const r = rise(lt, 0.75, { dy: 60 });
  if (f.away && f.home) kids.push(at(84, top, { width: 846, opacity: r.opacity, transform: r.transform }, card({ width: 846, flexDirection: 'column', padding: '30px 36px', position: 'relative', overflow: 'hidden' },
      h('div', { justifyContent: 'space-between', width: '100%' }, monoLab(up(`Tonight · ${f.lg || spec.lg || ''}`)), monoLab(up(f.time || ''), C.soft)),
      h('div', { marginTop: 22, fontFamily: 'Archivo', fontWeight: 800, fontSize: fitSize(f.away, [[16, 60], [24, 52], [99, 44]]), color: C.ink, lineHeight: 1.05 }, clip(f.away, 30)),
      h('div', { marginTop: 6, fontFamily: A.mono, fontWeight: 500, fontSize: 26, letterSpacing: 6, color: C.mute }, 'AT'),
      h('div', { marginTop: 6, fontFamily: 'Archivo', fontWeight: 800, fontSize: fitSize(f.home, [[16, 60], [24, 52], [99, 44]]), color: C.ink, lineHeight: 1.05 }, clip(f.home, 30)),
      shine(lt, 1.3, 846, 300))));
  else kids.push(at(84, top, { width: 846, opacity: r.opacity, transform: r.transform }, card({ width: 846, flexDirection: 'column', padding: '30px 36px' }, monoLab(up(spec.day || '')), h('div', { marginTop: 16, fontFamily: 'Plex', fontWeight: 600, fontSize: 44, color: C.soft, lineHeight: 1.25 }, clip(capFirst(String(f.sub || '').replace(String(spec.day || '\u0000') + ' · ', '')), 70)))));
  const st = slam(lt, 1.2, -4); kids.push(at(84, top + (f.away ? 330 : 210), { opacity: st.opacity, transform: st.transform }, stamp(up(`${f.kicker} · ${(spec.day || '').replace(/^\w+,\s*/, '')}`))));
  return kids; }

function side(lt, f, spec, which) { const right = which === 1, accent = right ? C.green : C.gold, kids = [kicker(lt, which + 1, f.kicker)], c = f.who || { name: f.big };
  const pr = rise(lt, 0.15, { dy: 50 });
  /* the felt panel the cast sits on, the chip spinning down onto it */
  const spin = ease.back(prog(lt, 0.3, 0.75)), cp = prog(lt, 0.3, 0.75), cs = 300, chipX = right ? 846 - 60 - cs : 60;
  const glowO = clamp(prog(lt, 0.5, 0.4)) * (0.65 + 0.35 * Math.sin(lt * 3));
  const src = chip(c), nm = clip(up(c.name || f.big), 26), nfs = fitSize(nm, [[8, 104], [11, 92], [16, 74], [99, 62]]);
  const col = h('div', { position: 'absolute', left: right ? 60 : 60 + cs + 50, top: 70, width: 846 - cs - 170, flexDirection: 'column', alignItems: right ? 'flex-start' : 'flex-start' },
    h('div', { ...rise(lt, 0.55, { dx: right ? -60 : 60, dy: 0 }), fontFamily: A.mono, fontWeight: 600, fontSize: 24, letterSpacing: 6, color: accent }, right ? 'THE OTHER SIDE' : 'ONE SIDE'),
    h('div', { ...rise(lt, 0.65, { dx: right ? -80 : 80, dy: 0 }), marginTop: 14, fontFamily: A.cond, fontWeight: 800, fontSize: nfs, lineHeight: 0.95, color: C.ink }, nm),
    txt(c.chip) ? h('div', { ...rise(lt, 0.8, { dx: right ? -60 : 60, dy: 0 }), marginTop: 16, fontFamily: A.mono, fontWeight: 500, fontSize: 26, letterSpacing: 6, color: C.goldHi }, up(c.chip)) : null);
  kids.push(at(84, 312, { width: 846, height: 440, opacity: pr.opacity, transform: pr.transform },
    h('div', { position: 'relative', width: 846, height: 440, borderRadius: 34, border: '2px solid rgba(242,201,76,0.32)', overflow: 'hidden', background: `radial-gradient(circle at ${right ? '75%' : '25%'} 40%, #1A5236, ${C.felt} 45%, ${C.felt2})` },
      at(chipX - 70, 0, { width: cs + 140, height: cs + 140, borderRadius: (cs + 140) / 2, opacity: glowO, background: `radial-gradient(circle, ${hexA(c.color || C.gold, 0.55)}, ${hexA(c.color || C.gold, 0)} 66%)` }),
      src ? at(chipX, 70, { width: cs, height: cs, opacity: clamp(cp * 3), transform: `rotate(${lerp(right ? 240 : -240, 0, spin).toFixed(1)}deg) scale(${lerp(0.2, 1, spin).toFixed(4)})` }, img(src, { width: cs, height: cs })) : null,
      col, shine(lt, 1.1, 846, 440))));
  /* the call, in plain sports words */
  kids.push(at(84, 790, { ...rise(lt, 1.0, { dy: 30 }), fontFamily: A.mono, fontWeight: 600, fontSize: 28, letterSpacing: 8, color: C.mute }, up(f.mid || 'is with')));
  const gfs = fitSize(f.gold, [[14, 132], [22, 108], [30, 92], [99, 80]]);
  kids.push(at(80, 836, { width: 860, ...rise(lt, 1.15, { dy: 90 }), fontFamily: 'Archivo', fontWeight: 900, fontSize: gfs, lineHeight: 1.0, letterSpacing: -Math.round(gfs * 0.03), color: accent }, clip(f.gold, 40)));
  /* the lane rank as an SRO stat card: the number ticks down to its place, the meter lights */
  if (f.rank && f.rank.of > 1) { const { rk, of } = f.rank, q = ease.out(prog(lt, 1.6, 0.9)), shown = Math.round(lerp(of, rk, q)), rr = rise(lt, 1.45, { dy: 60 });
    const pills = Math.min(of, 14), pw = Math.min(34, Math.floor((360 - (pills - 1) * 8) / pills)), lit = Math.round(((pills - 1) * (rk - 1)) / Math.max(1, of - 1));
    kids.push(at(84, 1112, { width: 846, opacity: rr.opacity, transform: rr.transform }, card({ width: 846, height: 140, alignItems: 'center', padding: '0 34px', justifyContent: 'space-between' },
      h('div', { alignItems: 'baseline', gap: 16 }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 92, color: C.gold, letterSpacing: -3, lineHeight: 1 }, `#${shown}`),
        h('div', { flexDirection: 'column' }, h('div', { fontFamily: 'Plex', fontWeight: 600, fontSize: 30, color: C.ink }, `of ${of}`), h('div', { fontFamily: A.mono, fontWeight: 500, fontSize: 18, letterSpacing: 4, color: C.mute }, 'AT THIS KIND OF CALL'))),
      h('div', { gap: 8, alignItems: 'flex-end' }, ...Array.from({ length: pills }, (_, j) => { const on = prog(lt, 1.7 + j * 0.035, 0.15), me = j === lit;
        return h('div', { width: pw, height: me ? 64 : 40, borderRadius: 6, background: me ? accent : on > 0.5 ? C.rule2 : C.rule, opacity: 0.35 + 0.65 * on, boxShadow: me && on > 0.5 ? `0 0 18px 2px ${hexA(accent, 0.6)}` : 'none' }); })))));
  } else if (f.small) kids.push(at(84, 1130, { ...rise(lt, 1.45), fontFamily: 'Plex', fontSize: 36, color: C.mute }, clip(f.small, 60)));
  return kids; }

function countDebate(lt, f) { const kids = [kicker(lt, 3, f.kicker)], m = String(f.gold || '').match(/^(\d+)\s+of\s+(\d+)$/), S = f.split || {};
  const a = m ? +m[1] : 0, n = m ? +m[2] : 0, q = ease.out(prog(lt, 0.35, 1.0)), shown = Math.round(lerp(0, a, q)), r = rise(lt, 0.2, { dy: 90, s0: 0.92 });
  kids.push(at(80, 300, { opacity: r.opacity, transform: r.transform, alignItems: 'baseline', gap: 26 }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 290, color: C.gold, letterSpacing: -10, lineHeight: 1 }, m ? String(shown) : clip(f.gold, 9)),
    m ? h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 150, color: C.ink, letterSpacing: -5, lineHeight: 1 }, `of ${n}`) : null));
  kids.push(at(84, 610, { width: 846, ...rise(lt, 0.6, { dy: 40 }), fontFamily: 'Plex', fontWeight: 600, fontSize: 44, color: C.soft, lineHeight: 1.25 }, clip(f.sub, 64)));
  /* the split bar: gold from the left, green from the right */
  const bp = ease.expo(prog(lt, 0.9, 0.9)), aw = n ? Math.round(842 * (a / n) * bp) : 0, bw = n ? Math.round(842 * ((n - a) / n) * bp) : 0;
  kids.push(at(84, 762, { width: 846, height: 34, borderRadius: 17, background: C.card, border: `2px solid ${C.rule}`, opacity: clamp(prog(lt, 0.8, 0.2)) }));
  if (aw > 0) kids.push(at(86, 764, { width: aw, height: 30, borderRadius: 15, background: `linear-gradient(90deg, ${C.gold2}, ${C.gold})` }));
  if (bw > 0) kids.push(at(86 + 842 - bw, 764, { width: bw, height: 30, borderRadius: 15, background: `linear-gradient(90deg, ${C.green2}, ${C.green})` }));
  /* who's on each side, chip by chip */
  const row = (list, y, lab, col, t0) => { const cs = list.length > 8 ? 84 : 100, gap = 12;
    kids.push(at(84, y, { ...rise(lt, t0, { dy: 20 }) }, monoLab(clip(up(lab), 40), col, 22)));
    list.slice(0, 9).forEach((c, j) => { const sp = ease.back(prog(lt, t0 + 0.12 + j * 0.09, 0.45)), src = chip(c); if (!src) return;
      kids.push(at(84 + j * (cs + gap), y + 46, { width: cs, height: cs, opacity: clamp(sp * 3), transform: `scale(${lerp(0.3, 1, sp).toFixed(4)}) rotate(${lerp(-90, 0, sp).toFixed(1)}deg)` }, img(src, { width: cs, height: cs }))); }); };
  if (S.a && S.a.length) row(S.a, 836, `With ${S.sa || ''}`, C.gold, 1.15);
  if (S.b && S.b.length) row(S.b, 1010, `With ${S.sb || ''}`, C.green, 1.55);
  return kids; }

function countReceipts(lt, f, idx) { const kids = [kicker(lt, idx, f.kicker)], R = f.rec || (() => { const m = String(f.gold || '').match(/(\d+)-(\d+)/); return m ? { w: +m[1], l: +m[2], p: 0 } : { w: 0, l: 0, p: 0 }; })();
  const q = ease.out(prog(lt, 0.35, 1.0)), w = Math.round(lerp(0, R.w, q)), l = Math.round(lerp(0, R.l, q)), r = rise(lt, 0.2, { dy: 90, s0: 0.92 });
  kids.push(at(80, 300, { opacity: r.opacity, transform: r.transform, alignItems: 'baseline' }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 290, color: C.green, letterSpacing: -10, lineHeight: 1 }, String(w)),
    h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 290, color: C.dim, letterSpacing: -10, lineHeight: 1, margin: '0 10px' }, '-'), h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 290, color: C.loss, letterSpacing: -10, lineHeight: 1 }, String(l))));
  kids.push(at(84, 620, { width: 846, ...rise(lt, 0.6, { dy: 40 }), fontFamily: 'Plex', fontWeight: 600, fontSize: 44, color: C.soft, lineHeight: 1.25 }, clip(f.sub, 64)));
  const seq = (R.seq && R.seq.length ? R.seq : [...Array(R.w).fill('W'), ...Array(R.l).fill('L'), ...Array(R.p || 0).fill('P')]).slice(0, 24), bs = seq.length > 12 ? 52 : 68, per = Math.floor(846 / (bs + 12));
  seq.forEach((s, j) => { const sp = ease.back(prog(lt, 0.9 + j * 0.07, 0.35)); kids.push(at(84 + (j % per) * (bs + 12), 760 + Math.floor(j / per) * (bs + 12), { width: bs, height: bs, borderRadius: 14, opacity: clamp(sp * 3), transform: `scale(${lerp(0.2, 1, sp).toFixed(4)})`, background: s === 'W' ? C.green : s === 'L' ? C.loss : C.push, boxShadow: `0 0 16px 1px ${hexA(s === 'W' ? C.green : s === 'L' ? C.loss : C.push, 0.45)}` })); });
  const sy = 760 + Math.ceil(seq.length / per) * (bs + 12) + 50;
  [['WINS', R.w, C.green], ['LOSSES', R.l, C.loss]].forEach(([lab, v, col], j) => { const rr = rise(lt, 1.4 + j * 0.15, { dy: 50 });
    kids.push(at(84 + j * 435, sy, { width: 411, opacity: rr.opacity, transform: rr.transform }, card({ width: 411, flexDirection: 'column', padding: '26px 30px' }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 96, color: col, lineHeight: 1 }, String(Math.round(lerp(0, v, ease.out(prog(lt, 1.5, 0.8)))))), h('div', { marginTop: 10 }, monoLab(lab, C.mute, 22))))); });
  return kids; }

function list(lt, f, idx) { const kids = [kicker(lt, idx, f.kicker)], rows = (f.rows || []).slice(0, 5), PILL = { W: ['WIN', C.green], L: ['LOSS', C.loss], P: ['PUSH', C.push] };
  const big = rows.length <= 3, rh = big ? 196 : 150, pitch = rh + (big ? 30 : 22), k = big ? 1.22 : 1;   /* a short night gets bigger cards */
  rows.forEach((r, j) => { const t0 = 0.3 + j * 0.24, rr = rise(lt, t0, { dx: 260, dy: 0, dur: 0.6 }), pl = PILL[r.res], st = slam(lt, t0 + 0.4, 0, 0.35), y = 316 + j * pitch;
    kids.push(at(84, y, { width: 846, opacity: rr.opacity, transform: rr.transform }, card({ width: 846, height: rh, alignItems: 'center', padding: '0 30px', gap: 26, borderLeft: `8px solid ${pl ? pl[1] : C.gold}`, position: 'relative', overflow: 'hidden' },
      pl ? img(icon(r.res), { width: Math.round(64 * k), height: Math.round(64 * k) }) : null,
      h('div', { flexDirection: 'column', flexGrow: 1, flexShrink: 1 }, h('div', { fontFamily: 'Archivo', fontWeight: 800, fontSize: Math.round(fitSize(r.label, [[20, 46], [28, 40], [99, 34]]) * k), color: C.ink, lineHeight: 1.1 }, clip(r.label, 32)),
        h('div', { marginTop: 10, fontFamily: A.mono, fontWeight: 500, fontSize: Math.round(22 * k), letterSpacing: 3, color: C.mute }, up([r.lg, r.meta].filter(Boolean).join(' · ')).slice(0, 40))),
      pl ? h('div', { opacity: st.opacity, transform: st.transform, fontFamily: 'Archivo', fontWeight: 900, fontSize: Math.round(30 * k), letterSpacing: 3, color: C.bg, background: pl[1], borderRadius: 14, padding: '12px 20px' }, pl[0]) : null,
      shine(lt, t0 + 0.75, 846, rh)))); });
  if (f.more) kids.push(at(84, 316 + rows.length * pitch + 6, { ...rise(lt, 0.4 + rows.length * 0.24), fontFamily: A.mono, fontWeight: 500, fontSize: 26, letterSpacing: 4, color: C.mute }, `+${f.more} MORE ON THE APP`));
  return kids; }

function cta(lt, f, idx) { const kids = [kicker(lt, idx, f.kicker), headline(lt, f.big, 312, { max: 160 })];
  const L = stack(f.big), top = 312 + L.length * Math.min(160, Math.floor(880 / (Math.max(...L.map(s => s.length)) * 0.64))) * 0.98 + 70;
  const st = slam(lt, 0.95, -3); kids.push(at(84, top + 20, { opacity: st.opacity, transform: st.transform }, stamp(up(f.sub || ''), C.gold, fitSize(f.sub, [[18, 38], [26, 31], [99, 26]]))));
  const bp = ease.back(prog(lt, 1.25, 0.7)); if (A.badge) kids.push(at(762, top + 40, { width: 168, height: 168, opacity: clamp(bp * 3), transform: `rotate(${lerp(-200, 0, bp).toFixed(1)}deg) scale(${lerp(0.3, 1, bp).toFixed(4)})` },
    at(-40, -40, { width: 248, height: 248, borderRadius: 124, opacity: 0.6 + 0.4 * Math.sin(lt * 3), background: 'radial-gradient(circle, rgba(242,201,76,0.35), rgba(242,201,76,0) 65%)' }), img(A.badge, { width: 168, height: 168 })));
  const rr = rise(lt, 1.6, { dy: 40 }); kids.push(at(84, top + 150, { opacity: rr.opacity, transform: rr.transform, alignItems: 'center', gap: 14 },
    h('div', { width: 14, height: 14, borderRadius: 7, background: C.green, boxShadow: `0 0 14px 3px ${hexA(C.green, 0.7)}`, opacity: 0.55 + 0.45 * Math.sin(lt * 5) }), h('div', { fontFamily: A.mono, fontWeight: 600, fontSize: 21, letterSpacing: 4, color: C.soft }, 'EVERY CALL POSTED BEFORE ITS GAME')));
  return kids; }

const hexA = (hx, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hx || '')); if (!m) return `rgba(242,201,76,${a})`; const v = parseInt(m[1], 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; };

/* ── one frame at time t ── */
export function frameAt(t, spec, P) { const P2 = P || plan(spec), introP = clamp(t / INTRO), kids = page(t, P2.total, spec, P2, introP);
  if (t < INTRO) kids.push(...intro(t, spec));
  else { const cur = P2.parts.find(p => t >= p.start && t < p.end) || P2.parts[P2.parts.length - 1], lt = t - cur.start, f = cur.f, last = cur === P2.parts[P2.parts.length - 1];
    let sideN = 0; for (const p of P2.parts) { if (p === cur) break; if (p.f.k === 'side') sideN++; }
    const body = f.k === 'hook' ? hook(lt, f, spec) : f.k === 'side' ? side(lt, f, spec, sideN) : f.k === 'count' ? (spec.kind === 'receipts' || f.rec ? countReceipts(lt, f, cur.i) : countDebate(lt, f))
      : f.k === 'list' ? list(lt, f, cur.i) : cta(lt, f, cur.i);
    const ex = last ? 0 : ease.in(prog(t, cur.end - 0.32, 0.32));   /* each part lifts away as the beam comes through */
    kids.push(h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: 1 - ex, transform: `translate(0px, ${(-46 * ex).toFixed(1)}px)` }, ...body));
    kids.push(...beam(t, P2)); }
  return h('div', { width: W, height: H, position: 'relative', background: C.bg, color: C.ink, fontFamily: 'Plex', overflow: 'hidden' }, ...kids); }

/* ── draw every frame and pipe it to ffmpeg ── */
export function ffMotionArgs(out, fps = FPS) { return ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', 'pipe:0',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', '-an', out]; }
/* frames are drawn by up to 4 worker threads (a GitHub runner for a public repo has 4 cores) and written to ffmpeg in order */
async function drawOne(spec, P, t) { const svg = await A.R.satori(frameAt(t, spec, P), { width: W, height: H, fonts: A.fonts }); const px = new A.R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().pixels;
  return px.buffer.slice(px.byteOffset, px.byteOffset + px.byteLength); }
if (!isMainThread && workerData && workerData.tdMotion) { (async () => { await assets(); const spec = workerData.spec, P = plan(spec), fps = workerData.fps;
  parentPort.on('message', async i => { try { const ab = await drawOne(spec, P, i / fps); parentPort.postMessage({ i, ab }, [ab]); } catch (e) { parentPort.postMessage({ i, err: String(e && e.message || e) }); } });
  parentPort.postMessage({ ready: true }); })(); }
export async function renderVideo(spec, opt = {}) { if (!spec || !spec.frames || !spec.frames.length) return null; if (!await assets()) return null;
  const P = plan(spec), fps = opt.fps || FPS, n = Math.round(P.total * fps), dir = mkdtempSync(path.join(os.tmpdir(), 'tdm-')), out = path.join(dir, 'out.mp4'), t0 = Date.now();
  const nw = Math.max(0, Math.min(opt.workers ?? os.cpus().length, 4, n));
  const ff = spawn(opt.ffmpeg || process.env.FFMPEG_PATH || 'ffmpeg', ffMotionArgs(out, fps), { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '', dead = false;
  ff.stderr.on('data', d => { err += d; }); const done = new Promise(res => ff.on('close', code => res(code))); ff.on('error', e => { dead = true; err += String(e && e.message); }); ff.stdin.on('error', () => { dead = true; });
  const write = async ab => { if (!ff.stdin.write(Buffer.from(ab))) await new Promise(r => ff.stdin.once('drain', r)); };
  const pool = []; try {
    if (nw > 1) { /* the pool: each worker keeps two frames in flight; finished frames wait in `got` until their turn */
      const got = new Map(); let next = 0, sent = 0, fail = null, wake = null; const ping = () => { if (wake) { const w = wake; wake = null; w(); } };
      for (let k = 0; k < nw; k++) { const w = new Worker(new URL(import.meta.url), { workerData: { tdMotion: true, spec, fps } }); pool.push(w);
        w.on('error', e => { fail = String(e && e.message || e); ping(); });
        w.on('message', m => { if (m.ready) { for (let j = 0; j < 2 && sent < n; j++) w.postMessage(sent++); return; } if (m.err) fail = m.err; else got.set(m.i, m.ab); if (sent < n) w.postMessage(sent++); ping(); }); }
      while (next < n && !dead) { if (fail) throw new Error(fail); if (got.has(next)) { const ab = got.get(next); got.delete(next); await write(ab); if (opt.onFrame) opt.onFrame(next, n); next++; continue; }
        await new Promise(r => { wake = r; setTimeout(r, 2000); }); } }
    else for (let i = 0; i < n && !dead; i++) { await write(await drawOne(spec, P, i / fps)); if (opt.onFrame) opt.onFrame(i, n); }
    ff.stdin.end(); const code = await done; if (code !== 0 || dead) { log('ffmpeg failed:', String(err).slice(0, 200)); return null; }
    const mp4 = readFileSync(out); log(`${n} frames · ${P.total.toFixed(1)} s · ${nw > 1 ? nw + ' workers · ' : ''}${((Date.now() - t0) / 1000).toFixed(0)} s to draw · ${(mp4.length / 1e6).toFixed(2)} MB`); return mp4; }
  catch (e) { log('failed:', String(e && e.message || e).slice(0, 200)); try { ff.kill(); } catch (_) {} return null; }
  finally { for (const w of pool) w.terminate(); rmSync(dir, { recursive: true, force: true }); } }
/* a single still (for a quick look, and the tests) */
export async function still(spec, t) { if (!await assets()) return null; const svg = await A.R.satori(frameAt(t, spec, plan(spec)), { width: W, height: H, fonts: A.fonts });
  return Buffer.from(new A.R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng()); }

/* ── Dec 7 · the cue sheet: every move in the video, timed off the same numbers that draw it, so soundfx.mjs can put a
   machine sound on each one (the sting powering up, teeth ratcheting, the badge docking, kickers typing, lines servoing
   in, chips spinning down and locking, stamps slamming, numbers ticking, the beam sweeping between parts). Times in
   seconds from the first frame; `d` is how long a move runs, `n` how many ticks or letters, `p` a pitch hint (0–1). ── */
const STAMP_HIT = 0.16;   /* slam(): the stamp is down (scale back to 1) about this far into its 0.42 s */
export function cues(spec) { if (!spec || !spec.frames || !spec.frames.length) return [];
  const P = plan(spec), out = [], at = (t, kind, o = {}) => { if (t >= 0 && t < P.total) out.push({ t: +t.toFixed(3), kind, ...o }); };
  const kick = (s, i, text) => { const n = `${String(i + 1).padStart(2, '0')} · ${up(text)}`.length; at(s, 'type', { d: 0.55, n }); };
  const lines = (s, text, start = 0.2) => stack(text).forEach((_, i) => at(s + start + i * 0.13, 'servo', { d: 0.4, p: 0.35 + i * 0.15 }));
  /* the intro sting */
  at(0, 'boot', { d: 0.75 }); at(0.15, 'ratchet', { d: 0.5, n: 30 }); at(0.42, 'lock', { p: 0.2 });
  'THEDESK'.split('').forEach((_, i) => at(0.35 + i * 0.045, 'blip', { p: 0.3 + i * 0.08 }));
  const line = up(`${spec.kind === 'debate' ? 'The Desk Debate' : 'Receipts'} · ${spec.day || ''}`); at(0.55, 'type', { d: 0.5, n: line.length });
  at(INTRO - 0.5, 'servo', { d: 0.5, p: 0.15 }); at(INTRO - 0.04, 'lock', { p: 0.55 });
  let sideN = 0;
  P.parts.forEach((p, idx) => { const s = p.start, f = p.f, last = idx === P.parts.length - 1;
    if (idx > 0) at(s - 0.22, 'sweep', { d: 0.46 });
    if (!last) at(p.end - 0.32, 'hiss', { d: 0.32 });
    kick(s, f.k === 'side' ? sideN + 1 : idx, f.kicker);
    if (f.k === 'hook') { lines(s, f.big); at(s + 0.75, 'slide', { d: 0.5 }); at(s + 1.2 + STAMP_HIT, 'stamp'); }
    else if (f.k === 'side') { at(s + 0.15, 'slide', { d: 0.5 }); at(s + 0.3, 'spin', { d: 0.6 }); at(s + 0.95, 'lock', { p: 0.35 });
      at(s + 1.15, 'servo', { d: 0.45, p: 0.6 });
      if (f.rank && f.rank.of > 1) { at(s + 1.45, 'slide', { d: 0.4 }); at(s + 1.6, 'count', { d: 0.9, n: Math.max(2, Math.min(14, f.rank.of - f.rank.rk + 1)) }); at(s + 2.5, 'chime', { p: 0.6 }); }
      sideN++; }
    else if (f.k === 'count') { at(s + 0.2, 'servo', { d: 0.5, p: 0.25 }); const debate = !(spec.kind === 'receipts' || f.rec);
      if (debate) { const m = String(f.gold || '').match(/^(\d+)\s+of/); at(s + 0.35, 'count', { d: 1.0, n: Math.max(2, Math.min(16, m ? +m[1] : 6)) }); at(s + 0.9, 'charge', { d: 0.9 });
        const S = f.split || {}; (S.a || []).slice(0, 9).forEach((_, j) => at(s + 1.27 + j * 0.09, 'blip', { p: 0.5 + j * 0.04 })); (S.b || []).slice(0, 9).forEach((_, j) => at(s + 1.67 + j * 0.09, 'blip', { p: 0.3 + j * 0.04 })); }
      else { const R = f.rec || { w: 0, l: 0 }; at(s + 0.35, 'count', { d: 1.0, n: Math.max(2, Math.min(16, (R.w || 0) + (R.l || 0))) });
        const seq = (R.seq || []).slice(0, 24); seq.forEach((r, j) => at(s + 0.9 + j * 0.07 + 0.1, 'blip', { p: r === 'W' ? 0.75 : r === 'L' ? 0.2 : 0.45 }));
        at(s + 1.4, 'slide', { d: 0.4 }); at(s + 2.3, 'chime', { p: 0.7 }); } }
    else if (f.k === 'list') { (f.rows || []).slice(0, 5).forEach((r, j) => { const t0 = s + 0.3 + j * 0.24; at(t0, 'slide', { d: 0.45, p: 0.3 + j * 0.1 }); if (r.res) at(t0 + 0.4 + STAMP_HIT * 0.8, 'stamp', { p: r.res === 'W' ? 0.7 : 0.3, small: true }); }); }
    else { lines(s, f.big); at(s + 0.95 + STAMP_HIT, 'stamp'); at(s + 1.25, 'spin', { d: 0.55 }); at(s + 1.8, 'lock', { p: 0.6 }); at(s + 1.6, 'chime', { p: 0.9, d: 1.2 }); } });
  return out.sort((a, b) => a.t - b.t); }
/* the stills fallback has no moves of its own, only the crossfades between its cards */
export function stillCues(n, d = 4, t = 0.5) { const out = [{ t: 0, kind: 'boot', d: 0.75 }]; for (let i = 1; i < n; i++) out.push({ t: +(i * (d - t)).toFixed(3), kind: 'sweep', d: t }); return out; }
