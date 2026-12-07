/* ═══ THE DAILY VIDEO · THE COUNTER IN MOTION (Dec 7; was the SRO look, Dec 1) ═══════════════════════════════════════════
   Dec 7, Chris: the videos "look too much like the machine… we got way better shiny bells and whistles" in the public app, so
   get with Noah, take the app's look and cite the SRO reports. Noah's read: the Dec 1 look (near-black, drafting grid, Archivo)
   is the machine's own Status Report page; a viewer who taps through lands on the app's green felt counter instead. So the video
   now wears the app (look.mjs holds the tokens, the type and the pieces, each with its SRO page):
     · the page: the app's lamp-lit felt with its weave, the brass rail of chips along the bottom (the cast parade), a foil bar
       across the top that fills as the video plays, the brass day tag, the numbered section rail, and 21+ with the National
       Problem Gambling Helpline (1-800-MY-RESET) on every frame (SRO No. 3, p.09)
     · the sting: the lamp comes up on the felt, milled brass teeth light round the badge, THEDESK lands in foil
     · the debate: the matchup comes in as a sealed slip, face down in black and gold, and turns over to the cream slip
       (sealed until 30 minutes out, SRO No. 3, p.03); each side's voice gets the felt lit in its own color with its die-struck
       chip spinning down (Character of the Day, SRO No. 3, p.05; Noah's insignia, p.04) and its call written on its slip, the
       lane rank ticking down on the stub; the count stacks each side's chips on the felt and fills the brass and teal bar
     · receipts: each result arrives as a slip and gets a rubber stamp, WIN in green, LOSS in red, PUSH in grey; a busy night
       gets the short slips; the record stacks result chips; the close is a sealed slip stamped NO DELETED SLIPS
     · between parts a foil sheen sweeps the frame; sparkles twinkle round the sealed slips (the app's constellations)
   Same words, same data, same 1080×1920 frame and the same timings as before (videoSpec in growth.mjs; plan() below), so the
   soundtrack and the machine sounds stay on their cues. Text stays clear of the bottom quarter and the right edge where TikTok
   and Reels draw their buttons. Frames are drawn with satori + resvg and piped to ffmpeg. renderVideo() hands back the MP4, or null. */
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import * as Soc from './social.mjs';
import * as K from './look.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
export const W = 1080, H = 1920, FPS = 30;
const log = (...a) => console.log('[motion]', ...a);
const { h, img, at, hexA, foil, L: T } = K, D = K.DISPLAY, X = K.TEXT;

/* ── the palette (the app's tokens; the old names kept for anything that still reads them) ── */
export const C = { bg: T.shade, card: T.slip, card2: T.slip2, rule: 'rgba(243,238,223,0.18)', rule2: 'rgba(243,238,223,0.3)', ink: T.cream, soft: 'rgba(243,238,223,0.86)', mute: 'rgba(243,238,223,0.62)', dim: 'rgba(243,238,223,0.36)',
  gold: T.foil, gold2: T.brass, goldHi: T.foilHi, green: T.winHi, green2: T.win, felt: T.felt, felt2: T.shade, loss: T.lossHi, push: T.push, teal: T.teal };

/* ── easing and timing ── */
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = { out: t => 1 - Math.pow(1 - clamp(t), 3), in: t => Math.pow(clamp(t), 3), expo: t => (t = clamp(t)) === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  back: t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }, inOut: t => (t = clamp(t)) < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
const prog = (t, start, dur) => clamp((t - start) / dur);
/* an element rising in: opacity and a slide (dy/dx), optionally a scale */
const rise = (t, start, { dur = 0.55, dy = 70, dx = 0, s0 = 1, fn = ease.expo } = {}) => { const p = fn(prog(t, start, dur)), o = clamp(prog(t, start, dur * 0.6));
  return { opacity: o, transform: `translate(${(dx * (1 - p)).toFixed(1)}px, ${(dy * (1 - p)).toFixed(1)}px) scale(${lerp(s0, 1, p).toFixed(4)})` }; };
/* a rubber stamp coming down: big and faint to its size, with a small overshoot */
const slam = (t, start, dur = 0.42) => { const p = prog(t, start, dur), s = p < 1 ? lerp(1.9, 1, ease.back(p)) : 1;
  return { opacity: clamp(p * 2.5), transform: `scale(${s.toFixed(4)})` }; };

const txt = s => Soc.txt(s);
const clip = (s, n) => { s = txt(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
const up = s => txt(s).toUpperCase();
const dayTag = s => up(s).replace(/,\s*/, ' · ');

/* ── assets: the app's type, the badge, the chips (rasterised once per video) ── */
let A = null;
async function assets() { if (A) return A; const R = await Soc.renderer(); if (!R) return null;
  const fonts = [...R.fonts, ...K.fonts()], has = n => fonts.some(f => f.name === n);
  const pic = f => { try { return 'data:image/png;base64,' + readFileSync(path.join(ROOT, 'brand', f)).toString('base64'); } catch (e) { return null; } };
  /* the app's own chips (desk/insignia.js has no imports; loaded from its source so Node 20 needn't guess it's a module) */
  let chipSvg = null; try { chipSvg = (await import('data:text/javascript;base64,' + readFileSync(path.join(ROOT, 'desk', 'insignia.js')).toString('base64'))).chipSvg; } catch (e) { log('no insignia.js — chips fall back to plain coins'); }
  if (!has(D) || !has(X)) log('the app\'s type is missing (autopilot/fonts) — drawing with the stand-in faces');
  A = { R, fonts, disp: has(D) ? D : 'Archivo', text: has(X) ? X : 'Plex', badge: pic('badge-320.png'), logo: pic('thedesk-logo.png'), chipSvg, chips: new Map(), tex: new Map(), felt: null };
  /* the felt's still parts, drawn once and laid in as one picture (a frame then draws as quickly as the old look's) */
  try { const svg = await R.satori(K.feltStatic(W, H), { width: W, height: H, fonts }), px = new R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render();
    const jpg = R.jpeg.encode({ data: Buffer.from(px.pixels), width: px.width, height: px.height }, 90).data; A.felt = 'data:image/jpeg;base64,' + Buffer.from(jpg).toString('base64'); } catch (e) { log('felt drawn live:', String(e && e.message || e).slice(0, 80)); }
  return A; }
/* a sealed slip's engraving, drawn once per size */
async function engr(w, hgt) { const k = `${w}x${hgt}`; if (A.tex.has(k)) return A.tex.get(k); let src = null;
  try { const svg = await A.R.satori(K.engraving(w, hgt), { width: w, height: hgt, fonts: A.fonts }); src = 'data:image/png;base64,' + Buffer.from(new A.R.Resvg(svg, { background: 'rgba(0,0,0,0)' }).render().asPng()).toString('base64'); } catch (e) { src = null; }
  A.tex.set(k, src); return src; }
const ENGRAVED = [[846, 300], [846, 280], [846, 260]];
async function ready() { if (!await assets()) return null; for (const [w, hgt] of ENGRAVED) await engr(w, hgt); return A; }
const tex = (w, hgt) => (A && A.tex.get(`${w}x${hgt}`)) || null;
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
  let src = null; try { const png = new A.R.Resvg(chipStandalone(c || {}, A.chipSvg), { fitTo: { mode: 'width', value: 300 }, background: 'rgba(0,0,0,0)' }).render().asPng(); src = 'data:image/png;base64,' + Buffer.from(png).toString('base64'); } catch (e) { src = null; }
  A.chips.set(k, src); return src; }

/* ── the plan: each part of the video gets its time; an intro sting opens it ── */
const DUR = { hook: 3.4, side: 3.9, count: 3.7, list: 4.6, cta: 4.4 };
export const INTRO = 1.4;
const RAIL = { debate: ['The split', 'One side', 'Other side', 'The count', 'Your call'], receipts: ['Receipts', 'Graded', 'The record', 'Your call'] };
export function plan(spec) { let t = INTRO; const parts = spec.frames.map((f, i) => { const d = DUR[f.k] || 3.6, p = { f, i, start: t, end: t + d }; t += d; return p; });
  return { parts, total: t }; }

/* ── the counter that stays put: felt, foil bar, brass rail of chips, header, section rail, the guardrail line ── */
function page(t, total, spec, P, introP) {
  const kids = A.felt ? [at(0, 0, { width: W, height: H }, img(A.felt, { width: W, height: H })), ...K.feltLive(W, H, t)] : K.feltLayers(W, H, t);
  /* the foil bar: fills as the video plays */
  const pr = clamp(t / total), fw = Math.max(40, Math.round(W * pr));
  kids.push(at(0, 0, { width: W, height: 12, background: 'rgba(196,147,42,0.2)' }));
  kids.push(at(0, 0, { width: fw, height: 12, backgroundImage: K.FOIL_X }));
  kids.push(at(fw - 16, -10, { width: 32, height: 32, borderRadius: 16, background: 'radial-gradient(circle, rgba(255,242,189,0.95), rgba(255,242,189,0) 70%)' }));
  /* the brass rail along the bottom with every voice's chip rolling along it (decor only, in the zone the apps draw over) */
  const cast = (spec.cast || []).filter(c => c && c.v), pp = ease.out(prog(introP, 0.8, 0.2));
  if (pp > 0) { kids.push(at(0, 1574, { width: W, height: 220, opacity: pp, background: 'linear-gradient(180deg, rgba(6,25,15,0.2), rgba(6,25,15,0.75))' }));
    kids.push(at(0, 1574, { width: W, height: 3, opacity: pp, backgroundImage: K.FOIL_X })); kids.push(at(0, 1794, { width: W, height: 2, opacity: 0.5 * pp, backgroundImage: K.FOIL_X })); }
  if (cast.length && pp > 0) { const cs = 128, gap = 30, span = cast.length * (cs + gap), shift = (t * 46) % span;
    for (let k = 0; k * span < W + span; k++) cast.forEach((c, j) => { const x = Math.round(k * span + j * (cs + gap) - shift); if (x < -cs || x > W) return; const src = chip(c); if (!src) return;
      kids.push(at(x, 1620 + Math.round(6 * Math.sin(t * 2 + j)), { width: cs, height: cs, opacity: 0.8 * pp }, img(src, { width: cs, height: cs }))); });
    kids.push(at(0, 1576, { width: W, height: 218, background: `linear-gradient(90deg, ${T.shade}, rgba(6,25,15,0) 16%, rgba(6,25,15,0) 84%, ${T.shade})` })); }
  /* the header: its words fade in as the sting's badge flies up; the badge itself is the sting's until it lands */
  const hp = ease.out(prog(introP, 0.7, 0.3)), landed = introP >= 1;
  if (hp > 0) { kids.push(at(84, 62, { opacity: hp, alignItems: 'center', gap: 20 }, A.badge ? img(A.badge, { width: 96, height: 96, opacity: landed ? 1 : 0 }) : null,
      h('div', { fontFamily: A.disp, fontWeight: 800, fontSize: 64, color: T.cream, lineHeight: 1, letterSpacing: 1 }, 'TheDesk')));
    kids.push(at(560, 82, { opacity: hp, width: 370, justifyContent: 'flex-end' }, h('div', { padding: '10px 22px', borderRadius: 30, border: `2px solid ${hexA(T.brass, 0.85)}`, background: 'rgba(6,25,15,0.45)' },
      foil({ fontFamily: A.disp, fontWeight: 800, fontSize: 30, letterSpacing: 2 }, dayTag(spec.day || '')))));
    kids.push(at(84, 186, { opacity: 0.4 * hp, width: 846, height: 2, backgroundImage: K.FOIL_X })); }
  /* the section rail: done parts brass, the current one filling */
  const n = P.parts.length, gap = 14, sw = Math.floor((846 - gap * (n - 1)) / n), labs = RAIL[spec.kind] || [];
  const rp = ease.out(prog(introP, 0.8, 0.2));
  if (rp > 0) P.parts.forEach((p, i) => { const fill = clamp((t - p.start) / (p.end - p.start)), x = 84 + i * (sw + gap), on = t >= p.start;
    kids.push(at(x, 1288, { opacity: rp, width: sw, height: 5, borderRadius: 3, background: C.rule }));
    if (fill > 0) kids.push(at(x, 1288, { opacity: rp, width: Math.max(5, Math.round(sw * fill)), height: 5, borderRadius: 3, backgroundImage: K.FOIL_X }));
    kids.push(at(x, 1304, { opacity: rp * (on ? 1 : 0.6), flexDirection: 'column' }, on ? foil({ fontFamily: A.disp, fontWeight: 800, fontSize: 40, lineHeight: 1 }, String(i + 1).padStart(2, '0'))
      : h('div', { fontFamily: A.disp, fontWeight: 800, fontSize: 40, color: C.dim, lineHeight: 1 }, String(i + 1).padStart(2, '0')),
      h('div', { marginTop: 6, fontFamily: A.text, fontWeight: 500, fontSize: 23, color: on ? C.soft : C.dim }, labs[i] || ''))); });
  if (rp > 0) kids.push(at(84, 1400, { opacity: rp, width: 846, fontFamily: A.text, fontWeight: 600, fontSize: 21, letterSpacing: 1, color: 'rgba(243,238,223,0.74)' }, K.LEGAL));
  return kids; }

/* the foil sheen that sweeps the frame between parts */
function sheen(t, P) { const out = []; for (const p of P.parts.slice(1)) { const q = prog(t, p.start - 0.22, 0.46); if (q <= 0 || q >= 1) continue; const x = Math.round(lerp(-520, W + 200, ease.inOut(q))), o = Math.sin(q * Math.PI);
  out.push(at(x, -300, { width: 360, height: H + 600, opacity: o, transform: 'rotate(14deg)', background: 'linear-gradient(90deg, rgba(255,242,189,0), rgba(255,242,189,0.2) 45%, rgba(255,242,189,0.32) 50%, rgba(255,242,189,0.2) 55%, rgba(255,242,189,0))' }));
  out.push(at(x + 150, -300, { width: 60, height: H + 600, opacity: o, transform: 'rotate(14deg)', background: 'linear-gradient(90deg, rgba(242,208,103,0), rgba(255,242,189,0.55) 46%, #FFF2BD 50%, rgba(255,242,189,0.55) 54%, rgba(242,208,103,0))' })); }
  return out; }

/* ── the intro sting: the lamp comes up on the felt, brass teeth light round the badge, THEDESK lands in foil ── */
function intro(t, spec) { const kids = [], leave = ease.inOut(prog(t, INTRO - 0.5, 0.5)), cx = 540, cy = 760;
  kids.push(at(0, 0, { width: W, height: H, background: T.shade, opacity: 0.85 * (1 - ease.out(prog(t, 0, 0.6))) }));   /* the lamp coming up */
  const size = lerp(400, 96, leave), x = lerp(cx - 200, 84, leave), y = lerp(cy - 200, 62, leave), land = ease.back(prog(t, 0.05, 0.6));
  const ringO = (1 - leave) * clamp(prog(t, 0.1, 0.2));
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2 - Math.PI / 2, lit = prog(t, 0.15 + i * 0.008, 0.12), r = 262;
    kids.push(at(cx + r * Math.cos(a) - 5, cy + r * Math.sin(a) - 14, { width: 10, height: 28, borderRadius: 3, opacity: ringO * (0.3 + 0.7 * lit), background: lit > 0.5 ? K.FOIL : 'rgba(196,147,42,0.35)', transform: `rotate(${(a * 180 / Math.PI + 90).toFixed(1)}deg)` })); }
  kids.push(at(cx - 330, cy - 330, { width: 660, height: 660, borderRadius: 330, opacity: (1 - leave) * 0.95 * land, background: 'radial-gradient(circle, rgba(255,242,189,0.32), rgba(242,208,103,0.1) 40%, rgba(242,208,103,0) 66%)' }));
  const src = A.logo || A.badge; if (src) kids.push(at(x, y, { width: size, height: size, opacity: clamp(prog(t, 0.05, 0.25)), transform: `scale(${leave > 0 ? 1 : lerp(0.55, 1, land).toFixed(4)})` },
    img(src, { width: size, height: size, borderRadius: size / 2, border: `${Math.max(2, Math.round(size / 70))}px solid ${T.foil}` })));
  const wo = 1 - leave; if (wo > 0.01) {
    kids.push(at(0, cy + 290, { width: W, justifyContent: 'center', opacity: wo }, ...'THEDESK'.split('').map((ch, i) => { const r = rise(t, 0.35 + i * 0.045, { dur: 0.4, dy: 46 });
      return h('div', { opacity: r.opacity, transform: r.transform }, foil({ fontFamily: A.disp, fontWeight: 900, fontSize: 150, letterSpacing: 4, lineHeight: 1 }, ch)); })));
    const line = up(`${spec.kind === 'debate' ? 'The Desk Debate' : 'Receipts'} · ${spec.day || ''}`), n = Math.floor(clamp(prog(t, 0.55, 0.5)) * line.length);
    kids.push(at(0, cy + 470, { width: W, justifyContent: 'center', opacity: wo, alignItems: 'center' }, h('div', { fontFamily: A.text, fontWeight: 800, fontSize: 30, letterSpacing: 8, color: T.foil }, line.slice(0, n) || ' '), cursor(n < line.length && n > 0)));
    kids.push(...K.sparkles(t, cx - 280, cy - 280, 560, 560, 3, 8, wo * clamp(prog(t, 0.4, 0.3)))); }
  return kids; }

/* ── the pieces of a part ── */
const cursor = on => h('div', { width: 16, height: 34, marginLeft: 6, background: T.foil, opacity: on ? 1 : 0 });
function kicker(lt, i, text) { const s = up(text), n = Math.floor(clamp(lt / 0.55) * s.length), blink = n >= s.length && Math.floor(lt * 2.4) % 2 === 0;
  return at(84, 228, { alignItems: 'center', gap: 18 }, foil({ fontFamily: A.disp, fontWeight: 900, fontSize: 44, lineHeight: 1 }, String(i + 1).padStart(2, '0')),
    h('div', { fontFamily: A.text, fontWeight: 800, fontSize: 28, letterSpacing: 8, color: T.foil }, s.slice(0, n) || ' '), cursor(n < s.length || blink)); }
/* the stacked headline: fewest lines that keep the longest one shortest */
export function stack(text, most = 3) { const w = up(text).split(/\s+/).filter(Boolean); if (!w.length) return [];
  let best = [w.join(' ')], bestMax = best[0].length; const k = Math.min(most, w.length);
  const tryN = (n, from, acc) => { if (n === 1) { const L = [...acc, w.slice(from).join(' ')], m = Math.max(...L.map(s => s.length)); if (m < bestMax) { best = L; bestMax = m; } return; }
    for (let j = from + 1; j <= w.length - n + 1; j++) tryN(n - 1, j, [...acc, w.slice(from, j).join(' ')]); };
  for (let n = 2; n <= k; n++) tryN(n, 0, []); return best; }
const headSize = (text, max) => { const L = stack(text); return K.fitDisplay('x'.repeat(Math.max(...L.map(s => s.length))), 880, max, 80, 0.45); };
const headBottom = (text, y, max) => y + stack(text).length * headSize(text, max) * 0.9;
/* line one in cream, the rest in foil, each rising in */
function headline(lt, text, y, { start = 0.2, max = 196 } = {}) { const L = stack(text), fs = headSize(text, max);
  return at(80, y, { flexDirection: 'column' }, ...L.map((s, i) => { const r = rise(lt, start + i * 0.13, { dur: 0.6, dy: 110 }), st = { fontFamily: A.disp, fontWeight: 900, fontSize: fs, lineHeight: 0.9, letterSpacing: 1 };
    return h('div', { opacity: r.opacity, transform: r.transform }, i === 0 ? h('div', { ...st, color: T.cream }, s) : foil(st, s)); })); }
/* a slip turning over: face down until its moment, edge-on at the middle, face up after */
const turn = (lt, start, dur = 0.35) => { const q = ease.inOut(prog(lt, start, dur)); return { up: q >= 0.5, sx: Math.max(0.02, Math.abs(Math.cos(Math.PI * q))) }; };
/* the app's slip sheen: a soft bright band crossing a slip once */
const glint = (lt, start, w, hgt) => { const q = prog(lt, start, 0.7); if (q <= 0 || q >= 1) return null;
  return at(lerp(-260, w + 60, ease.inOut(q)), -60, { width: 160, height: hgt + 120, transform: 'rotate(18deg)', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.32), rgba(255,255,255,0))' }); };
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
/* the glint rides in its own clipped layer over the slip, so the slip's shadow isn't clipped with it (and nothing is drawn when it's idle) */
const gloss = g => g ? at(0, 0, { right: 0, bottom: 7, borderRadius: 18, overflow: 'hidden' }, g) : null;

/* 01 · the split (or the receipts' opener): the matchup as a sealed slip that turns over */
function hook(lt, f, spec) { const kids = [kicker(lt, 0, f.kicker), headline(lt, f.big, 312)], top = Math.round(headBottom(f.big, 312, 196) + 48);
  const r = rise(lt, 0.75, { dy: 80 }), tr = turn(lt, 1.05), debate = !!(f.away && f.home), hgt = debate ? 300 : 280;
  const plate = debate ? clip(up(spec.title || `${f.away} at ${f.home}`), 22) : 'RECEIPTS', lgH = debate ? up(`${f.lg || spec.lg || ''} · Tonight`) : 'YESTERDAY', when = debate ? up(f.time || '') : dayTag(spec.day || '').replace(/^\w+ · /, '');
  const back = K.sealed({ w: 846, hgt, tex: tex(846, hgt), head: [lgH, when], plate, lockSize: 44, under: debate
      ? [foil({ fontFamily: A.text, fontWeight: 800, fontSize: 34 }, clip(f.away, 30)), h('div', { marginTop: 6, fontFamily: A.text, fontWeight: 500, fontSize: 26, color: C.soft }, `at ${clip(f.home, 30)}`)]
      : [foil({ fontFamily: A.text, fontWeight: 800, fontSize: 32 }, 'Graded at the final')] });
  const big = debate ? plate : dayTag(spec.day || ''), bfs = K.fitDisplay(big, 786, 108, 56);
  const front = K.slip({ w: 846, head: [lgH, when], stub: h('div', { fontFamily: A.text, fontWeight: 600, fontSize: 22, letterSpacing: 3, color: T.ink3 }, up(debate ? `The Desk Debate · ${dayTag(spec.day || '')}` : 'Every call posted before its game')),
    body: [h('div', { fontFamily: A.disp, fontWeight: 900, fontSize: bfs, color: T.ink, lineHeight: 0.95 }, big),
      h('div', { marginTop: 10, fontFamily: A.text, fontWeight: 500, fontSize: 30, color: T.ink2 }, debate ? clip(`${f.away} at ${f.home}`, 46) : clip(capFirst(String(f.sub || '').replace(String(spec.day || '\u0000') + ' · ', '')), 46))] });
  kids.push(at(84, top, { width: 846, opacity: r.opacity, transform: `${r.transform} scale(${tr.sx.toFixed(4)}, 1)` }, h('div', { position: 'relative', width: 846 }, tr.up ? front : back, gloss(glint(lt, 1.5, 846, hgt)))));
  if (!tr.up) kids.push(...K.sparkles(lt, 84, top, 846, hgt, 11, 7, clamp(prog(lt, 0.9, 0.3)) * (1 - clamp(prog(lt, 1.0, 0.1)))));
  const st = slam(lt, 1.6); if (tr.up) kids.push(at(676, top + hgt - 72, { opacity: st.opacity, transform: st.transform }, K.stamp(debate ? 'SPLIT' : 'GRADED', debate ? T.brass2 : T.win, 46, -9)));
  return kids; }

/* 02/03 · one side and the other: the felt lit in the voice's color, its chip spinning down, its call written on its slip */
function side(lt, f, spec, which) { const right = which === 1, kids = [kicker(lt, which + 1, f.kicker)], c = f.who || { name: f.big }, col = /^#[0-9a-f]{6}$/i.test(String(c.color)) ? c.color : T.foil;
  const cs = 290, chipX = right ? 84 + 846 - cs : 84, chipY = 318, spin = ease.back(prog(lt, 0.3, 0.75)), cp = prog(lt, 0.3, 0.75);
  /* the felt lit in the voice's color (Character of the Day, SRO No. 3, p.05) */
  const glowO = clamp(prog(lt, 0.2, 0.6)) * (0.75 + 0.25 * Math.sin(lt * 2.6));
  kids.push(at(chipX + cs / 2 - 520, chipY + cs / 2 - 520, { width: 1040, height: 1040, borderRadius: 520, opacity: glowO, background: `radial-gradient(circle, ${hexA(col, 0.5)}, ${hexA(col, 0.16)} 38%, ${hexA(col, 0)} 68%)` }));
  kids.push(at(chipX - 30, chipY - 30, { width: cs + 60, height: cs + 60, borderRadius: (cs + 60) / 2, opacity: clamp(prog(lt, 0.9, 0.3)), border: `3px solid ${hexA(T.foil, 0.55)}`, background: `radial-gradient(circle, ${hexA(col, 0)} 58%, ${hexA(col, 0.32)} 70%, ${hexA(col, 0)} 78%)` }));
  const src = chip(c); if (src) kids.push(at(chipX, chipY, { width: cs, height: cs, opacity: clamp(cp * 3), transform: `rotate(${lerp(right ? 240 : -240, 0, spin).toFixed(1)}deg) scale(${lerp(0.2, 1, spin).toFixed(4)})` }, img(src, { width: cs, height: cs })));
  kids.push(...K.sparkles(lt, chipX, chipY, cs, cs, right ? 23 : 19, 5, clamp(prog(lt, 1.0, 0.3))));
  /* the name column beside the chip */
  const nm = clip(up(c.name || f.big), 22), colW = 846 - cs - 50, nfs = K.fitDisplay(nm, colW, 104, 50);
  kids.push(at(right ? 84 : 84 + cs + 50, chipY + 34, { width: colW, flexDirection: 'column', alignItems: right ? 'flex-end' : 'flex-start' },
    h('div', { ...rise(lt, 0.55, { dx: right ? 80 : -80, dy: 0 }), fontFamily: A.disp, fontWeight: 900, fontSize: nfs, lineHeight: 0.92, color: T.cream, textAlign: right ? 'right' : 'left' }, nm),
    txt(c.chip) ? h('div', { ...rise(lt, 0.7, { dx: right ? 60 : -60, dy: 0 }), marginTop: 12 }, foil({ fontFamily: A.text, fontWeight: 800, fontSize: 28, letterSpacing: 7 }, up(c.chip))) : null,
    h('div', { ...rise(lt, 0.85, { dx: right ? 60 : -60, dy: 0 }), marginTop: 10, fontFamily: A.text, fontWeight: 500, fontSize: 32, color: C.soft }, txt(f.mid || 'is with'))));
  /* the call on its slip; the lane rank on the stub, ticking down to its place */
  const pick = up(f.gold || ''), long = pick.length > 16, pfs = long ? Math.min(100, K.fitDisplay(pick, 786 * 1.85, 100, 60)) : K.fitDisplay(pick, 786, 128, 60);
  const hk = spec.frames && spec.frames[0] || {}, game = hk.away && hk.home ? [spec.title, hk.time].filter(Boolean).join(' · ') : '';
  const rank = f.rank && f.rank.of > 1 ? f.rank : null, q = rank ? ease.out(prog(lt, 1.6, 0.9)) : 0, shown = rank ? Math.round(lerp(rank.of, rank.rk, q)) : 0;
  const stub = rank ? (() => { const dots = Math.min(rank.of, 14), me = Math.round(((dots - 1) * (rank.rk - 1)) / Math.max(1, rank.of - 1));
      return h('div', { width: 786, justifyContent: 'space-between', alignItems: 'center' },
        h('div', { flexDirection: 'column', gap: 10 }, h('div', { fontFamily: A.text, fontWeight: 800, fontSize: 19, letterSpacing: 4, color: T.ink3 }, 'AT THIS KIND OF CALL'),
          h('div', { gap: 8, alignItems: 'center' }, ...Array.from({ length: dots }, (_, j) => { const on = prog(lt, 1.7 + j * 0.035, 0.15), mine = j === me;
            return h('div', { width: mine ? 26 : 18, height: mine ? 26 : 18, borderRadius: 13, border: `3px solid ${mine ? T.ink : hexA(T.ink, 0.45)}`, background: mine && on > 0.5 ? T.ink : 'rgba(0,0,0,0)', opacity: 0.4 + 0.6 * on }); }))),
        h('div', { alignItems: 'baseline', gap: 10 }, h('div', { fontFamily: A.disp, fontWeight: 900, fontSize: 64, color: T.ink, lineHeight: 1 }, `#${shown}`), h('div', { fontFamily: A.text, fontWeight: 600, fontSize: 28, color: T.ink2 }, `of ${rank.of}`))); })()
    : txt(f.small) ? h('div', { fontFamily: A.text, fontWeight: 500, fontSize: 26, color: T.ink2 }, clip(f.small, 56)) : null;
  const who = up(`${clip(c.name || f.big, 22)}'s slip`), rr = rise(lt, 1.0, { dx: right ? -220 : 220, dy: 0, dur: 0.6 }), sy = 740;
  kids.push(at(84, sy, { width: 846, opacity: rr.opacity, transform: rr.transform }, h('div', { position: 'relative', width: 846 },
    K.slip({ w: 846, head: [who, rank ? `#${rank.rk} OF ${rank.of}` : null], stub,
      body: [h('div', { width: 786, fontFamily: A.disp, fontWeight: 900, fontSize: pfs, color: T.ink, lineHeight: 0.94 }, clip(pick, 34)),
        game ? h('div', { marginTop: 12, fontFamily: A.text, fontWeight: 500, fontSize: 28, color: T.ink2 }, clip(game, 48)) : null] }),
    gloss(glint(lt, 1.45, 846, 440)))));
  return kids; }

/* 04 · the count: each side's chips stacked on the felt, the brass and teal bar filling */
function countDebate(lt, f) { const kids = [kicker(lt, 3, f.kicker)], m = String(f.gold || '').match(/^(\d+)\s+of\s+(\d+)$/), S = f.split || {};
  const a = m ? +m[1] : 0, n = m ? +m[2] : 0, q = ease.out(prog(lt, 0.35, 1.0)), shown = Math.round(lerp(0, a, q)), r = rise(lt, 0.2, { dy: 90, s0: 0.92 });
  kids.push(at(78, 296, { opacity: r.opacity, transform: r.transform }, foil({ fontFamily: A.disp, fontWeight: 900, fontSize: 270, lineHeight: 0.9, letterSpacing: 2 }, m ? `${shown} OF ${n}` : clip(up(f.gold), 10))));
  kids.push(at(84, 552, { width: 846, ...rise(lt, 0.6, { dy: 40 }), fontFamily: A.text, fontWeight: 600, fontSize: 42, color: C.soft, lineHeight: 1.2 }, clip(f.sub, 60)));
  /* the felt panel and the two stacks */
  const po = clamp(prog(lt, 0.5, 0.3)), px = 84, py = 640, pw = 846, ph = 590;
  kids.push(at(px, py, { width: pw, height: ph, opacity: po, borderRadius: 28, border: `2px solid ${hexA(T.brass, 0.5)}`, background: 'linear-gradient(180deg, rgba(0,0,0,0.12), rgba(0,0,0,0.3))' }));
  const by = py + ph - 108, stackOf = (list, cx, t0, colr, total) => { const cs = 150, base = by - cs - 26, step = list.length > 6 ? 28 : 36, k = list.slice(0, 9); let landed = 0;
    k.forEach((c, j) => { const sp = ease.back(prog(lt, t0 + j * 0.09, 0.4)), src = chip(c); if (sp > 0.5) landed++; if (!src) return;
      kids.push(at(cx - cs / 2 + (j % 2 ? 4 : -4), base - j * step - Math.round(90 * (1 - sp)), { width: cs, height: cs, opacity: clamp(sp * 3), }, img(src, { width: cs, height: cs }))); });
    const top = base - Math.max(0, k.length - 1) * step - 86, cnt = Math.min(total, landed + (k.length < total && landed === k.length ? total - k.length : 0));
    kids.push(at(cx - 100, top, { width: 200, justifyContent: 'center', opacity: clamp(prog(lt, t0, 0.2)) }, colr === 'foil' ? foil({ fontFamily: A.disp, fontWeight: 900, fontSize: 76, lineHeight: 1 }, String(cnt))
      : h('div', { fontFamily: A.disp, fontWeight: 900, fontSize: 76, lineHeight: 1, color: T.teal }, String(cnt)))); };
  if (S.a && S.a.length) stackOf(S.a, px + 240, 1.15, 'foil', a);
  if (S.b && S.b.length) stackOf(S.b, px + pw - 240, 1.55, 'teal', n - a);
  /* the bar: brass from the left, teal from the right, the side labels under it */
  const bp = ease.expo(prog(lt, 0.9, 0.9)), bw = pw - 80, aw = n ? Math.round(bw * (a / n) * bp) : 0, tw = n ? Math.round(bw * ((n - a) / n) * bp) : 0;
  kids.push(at(px + 40, by, { width: bw, height: 18, borderRadius: 9, background: 'rgba(243,238,223,0.12)', opacity: po }));
  if (aw > 0) kids.push(at(px + 40, by, { width: aw, height: 18, borderRadius: 9, backgroundImage: K.FOIL_X }));
  if (tw > 0) kids.push(at(px + 40 + bw - tw, by, { width: tw, height: 18, borderRadius: 9, background: `linear-gradient(90deg, #2A8C7E, ${T.teal})` }));
  const lab = (s, x, align) => { const u = clip(up(s), 30); return at(x, by + 34, { width: 372, justifyContent: align, opacity: clamp(prog(lt, 1.1, 0.3)), fontFamily: A.disp, fontWeight: 800, fontSize: K.fitDisplay(u, 372, 34, 22, 0.47), letterSpacing: 1, color: T.cream }, u); };
  if (S.sa) kids.push(lab(S.sa, px + 40, 'flex-start')); if (S.sb) kids.push(lab(S.sb, px + pw - 412, 'flex-end'));
  return kids; }

/* the record: the score in foil, a result chip for each call, the wins and losses on their slips */
function countReceipts(lt, f, idx) { const kids = [kicker(lt, idx, f.kicker)], R = f.rec || (() => { const m = String(f.gold || '').match(/(\d+)-(\d+)/); return m ? { w: +m[1], l: +m[2], p: 0 } : { w: 0, l: 0, p: 0 }; })();
  const q = ease.out(prog(lt, 0.35, 1.0)), w = Math.round(lerp(0, R.w, q)), l = Math.round(lerp(0, R.l, q)), r = rise(lt, 0.2, { dy: 90, s0: 0.92 });
  const big = { fontFamily: A.disp, fontWeight: 900, fontSize: 290, lineHeight: 0.9 };
  kids.push(at(78, 296, { opacity: r.opacity, transform: r.transform, alignItems: 'baseline' }, foil(big, String(w)), h('div', { ...big, color: C.dim, margin: '0 18px' }, '–'), h('div', { ...big, color: T.lossHi }, String(l))));
  kids.push(at(84, 580, { width: 846, ...rise(lt, 0.6, { dy: 40 }), fontFamily: A.text, fontWeight: 600, fontSize: 42, color: C.soft, lineHeight: 1.2 }, capFirst(clip(f.sub, 60))));
  const seq = (R.seq && R.seq.length ? R.seq : [...Array(R.w).fill('W'), ...Array(R.l).fill('L'), ...Array(R.p || 0).fill('P')]).slice(0, 24), bs = seq.length > 12 ? 60 : seq.length > 6 ? 84 : 116, per = Math.floor(846 / (bs + 14));
  seq.forEach((s, j) => { const sp = ease.back(prog(lt, 0.9 + j * 0.07, 0.35)), col = s === 'W' ? T.win : s === 'L' ? T.loss : T.push;
    kids.push(at(84 + (j % per) * (bs + 14), 690 + Math.floor(j / per) * (bs + 14), { width: bs, height: bs, borderRadius: bs / 2, opacity: clamp(sp * 3), transform: `scale(${lerp(0.2, 1, sp).toFixed(4)}) rotate(${lerp(-120, 0, sp).toFixed(1)}deg)`,
      background: col, border: `4px dashed ${hexA(T.cream, 0.75)}`, alignItems: 'center', justifyContent: 'center' },
      h('div', { fontFamily: A.disp, fontWeight: 900, fontSize: Math.round(bs * 0.48), color: T.cream, lineHeight: 1 }, s))); });
  const sy = 690 + Math.ceil(seq.length / per) * (bs + 14) + 46;
  [['WINS', R.w, T.win], ['LOSSES', R.l, T.loss]].forEach(([lab, v, col], j) => { const rr = rise(lt, 1.4 + j * 0.15, { dy: 50 });
    kids.push(at(84 + j * 436, sy, { width: 410, opacity: rr.opacity, transform: rr.transform }, K.slip({ w: 410, head: [lab, null], headH: 50, pad: 26,
      body: [h('div', { fontFamily: A.disp, fontWeight: 900, fontSize: 120, color: col, lineHeight: 1 }, String(Math.round(lerp(0, v, ease.out(prog(lt, 1.5, 0.8))))))] }))); });
  return kids; }

/* 02 · graded at the final: each call arrives as a slip and gets its stamp (a busy night gets the short slips) */
function list(lt, f, idx) { const kids = [kicker(lt, idx, f.kicker)], rows = (f.rows || []).slice(0, 5), full = rows.length <= 3, pitch = full ? 252 : 178;
  rows.forEach((r, j) => { const t0 = 0.3 + j * 0.24, rr = rise(lt, t0, { dx: 260, dy: 0, dur: 0.6 }), res = K.RESULT[r.res], st = slam(lt, t0 + 0.4, 0.35), y = 316 + j * pitch, lab = up(r.label);
    const lfs = K.fitDisplay(lab, full ? 520 : 470, full ? 76 : 60, 40), meta = clip([r.meta].filter(Boolean).join(' · '), 34);
    const card = full ? K.slip({ w: 846, headH: 52, head: [up(`${r.lg || ''} · Final`), res ? 'GRADED' : null], body: [h('div', { width: 540, fontFamily: A.disp, fontWeight: 900, fontSize: lfs, color: T.ink, lineHeight: 0.95 }, clip(lab, 30)),
        meta ? h('div', { marginTop: 8, fontFamily: A.text, fontWeight: 500, fontSize: 26, color: T.ink2 }, meta) : null] })
      : K.slip({ w: 846, pad: 26, edge: res ? res[1] : T.brass, body: [h('div', { alignItems: 'center', gap: 18 }, h('div', { padding: '6px 12px', borderRadius: 8, background: T.ink, fontFamily: A.disp, fontWeight: 800, fontSize: 24, letterSpacing: 2, color: T.foil }, up(r.lg || '·')),
        h('div', { width: 440, fontFamily: A.disp, fontWeight: 900, fontSize: lfs, color: T.ink, lineHeight: 1 }, clip(lab, 28))), meta ? h('div', { marginTop: 6, fontFamily: A.text, fontWeight: 500, fontSize: 22, color: T.ink2 }, meta) : null] });
    kids.push(at(84, y, { width: 846, opacity: rr.opacity, transform: rr.transform }, h('div', { position: 'relative', width: 846 }, card, gloss(glint(lt, t0 + 0.75, 846, full ? 220 : 150)))));
    if (res) kids.push(at(full ? 652 : 690, y + (full ? 82 : 26), { opacity: st.opacity * rr.opacity, transform: st.transform }, K.stamp(res[0], res[1], full ? 56 : 44, j % 2 ? 7 : -8))); });
  if (f.more) kids.push(at(84, 316 + rows.length * pitch + 4, { ...rise(lt, 0.4 + rows.length * 0.24), fontFamily: A.text, fontWeight: 800, fontSize: 26, letterSpacing: 4, color: T.foil }, `+${f.more} MORE ON THE APP`));
  return kids; }

/* 05 · your call: the line, a sealed slip stamped NO DELETED SLIPS, the badge, the way in */
function cta(lt, f, idx, spec) { const kids = [kicker(lt, idx, f.kicker), headline(lt, f.big, 312, { max: 176 })], top = Math.round(headBottom(f.big, 312, 176) + 46);
  const cnt = (spec.frames || []).find(x => x.k === 'count'), rec = cnt && cnt.rec, debate = spec.kind === 'debate', r = rise(lt, 0.6, { dy: 70 }), hgt = 300;
  const plate = rec ? `${rec.w}–${rec.l}` : debate ? clip(up(spec.title || 'Tonight'), 22) : 'ON THE RECORD';
  kids.push(at(84, top, { width: 846, opacity: r.opacity, transform: r.transform }, K.sealed({ w: 846, hgt, tex: tex(846, hgt), plate, lockSize: 46, head: [debate ? up(`Tonight · ${dayTag(spec.day || '').replace(/^\w+ · /, '')}`) : up(`Yesterday · ${dayTag(spec.day || '').replace(/^\w+ · /, '')}`), debate ? 'ON THE RECORD' : 'GRADED'],
    under: foil({ fontFamily: A.text, fontWeight: 800, fontSize: 32 }, 'Every call posted before its game') })));
  kids.push(...K.sparkles(lt, 84, top, 846, hgt, 41, 7, clamp(prog(lt, 0.9, 0.3))));
  const st = slam(lt, 0.95); kids.push(at(540, top + hgt - 24, { opacity: st.opacity, transform: st.transform }, K.stamp('NO DELETED SLIPS', T.loss, 40, -6)));
  /* the way in: the foil button, the address, the badge spinning down beside them */
  const br = rise(lt, 1.6, { dy: 40 }), by = top + hgt + 84;
  kids.push(at(84, by, { opacity: br.opacity, transform: br.transform, alignItems: 'center', gap: 24 },
    h('div', { padding: '18px 36px', borderRadius: 44, backgroundImage: K.FOIL, borderBottom: '5px solid #8F6A1C', outline: 'none' },
      h('div', { fontFamily: A.text, fontWeight: 800, fontSize: 36, color: T.ink }, 'Open TheDesk')),
    h('div', { fontFamily: A.text, fontWeight: 600, fontSize: 30, color: T.cream }, clip(txt(f.sub || K.APP_HOST), 26))));
  const bp = ease.back(prog(lt, 1.25, 0.6)); if (A.badge) kids.push(at(790, by - 14, { width: 128, height: 128, opacity: clamp(bp * 3), transform: `rotate(${lerp(-200, 0, bp).toFixed(1)}deg) scale(${lerp(0.3, 1, bp).toFixed(4)})` },
    at(-34, -34, { width: 196, height: 196, borderRadius: 98, opacity: 0.6 + 0.4 * Math.sin(lt * 3), background: 'radial-gradient(circle, rgba(242,208,103,0.4), rgba(242,208,103,0) 65%)' }), img(A.badge, { width: 128, height: 128 })));
  return kids; }

/* ── one frame at time t ── */
export function frameAt(t, spec, P) { const P2 = P || plan(spec), introP = clamp(t / INTRO), kids = page(t, P2.total, spec, P2, introP);
  if (t < INTRO) kids.push(...intro(t, spec));
  else { const cur = P2.parts.find(p => t >= p.start && t < p.end) || P2.parts[P2.parts.length - 1], lt = t - cur.start, f = cur.f, last = cur === P2.parts[P2.parts.length - 1];
    let sideN = 0; for (const p of P2.parts) { if (p === cur) break; if (p.f.k === 'side') sideN++; }
    const body = f.k === 'hook' ? hook(lt, f, spec) : f.k === 'side' ? side(lt, f, spec, sideN) : f.k === 'count' ? (spec.kind === 'receipts' || f.rec ? countReceipts(lt, f, cur.i) : countDebate(lt, f))
      : f.k === 'list' ? list(lt, f, cur.i) : cta(lt, f, cur.i, spec);
    const ex = last ? 0 : ease.in(prog(t, cur.end - 0.32, 0.32));   /* each part lifts away as the sheen comes through */
    kids.push(h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: 1 - ex, transform: `translate(0px, ${(-46 * ex).toFixed(1)}px)` }, ...body));
    kids.push(...sheen(t, P2)); }
  return h('div', { width: W, height: H, position: 'relative', background: K.FELT, color: T.cream, fontFamily: A.text }, ...kids); }

/* ── draw every frame and pipe it to ffmpeg ── */
export function ffMotionArgs(out, fps = FPS) { return ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', 'pipe:0',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', '-an', out]; }
/* frames are drawn by up to 4 worker threads (a GitHub runner for a public repo has 4 cores) and written to ffmpeg in order */
async function drawOne(spec, P, t) { const svg = await A.R.satori(frameAt(t, spec, P), { width: W, height: H, fonts: A.fonts }); const px = new A.R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().pixels;
  return px.buffer.slice(px.byteOffset, px.byteOffset + px.byteLength); }
if (!isMainThread && workerData && workerData.tdMotion) { (async () => { await ready(); const spec = workerData.spec, P = plan(spec), fps = workerData.fps;
  parentPort.on('message', async i => { try { const ab = await drawOne(spec, P, i / fps); parentPort.postMessage({ i, ab }, [ab]); } catch (e) { parentPort.postMessage({ i, err: String(e && e.message || e) }); } });
  parentPort.postMessage({ ready: true }); })(); }
export async function renderVideo(spec, opt = {}) { if (!spec || !spec.frames || !spec.frames.length) return null; if (!await ready()) return null;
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
export async function still(spec, t) { if (!await ready()) return null; const svg = await A.R.satori(frameAt(t, spec, plan(spec)), { width: W, height: H, fonts: A.fonts });
  return Buffer.from(new A.R.Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng()); }

/* ── Dec 7 · the cue sheet: every move in the video, timed off the same numbers that draw it, so soundfx.mjs can put a
   machine sound on each one (the sting powering up, teeth ratcheting, the badge docking, kickers typing, lines servoing
   in, slips sliding and turning over, chips spinning down and locking, stamps slamming, numbers ticking, the sheen sweeping
   between parts). Times in seconds from the first frame; `d` is how long a move runs, `n` how many ticks or letters, `p` a
   pitch hint (0–1). ── */
const STAMP_HIT = 0.16;   /* slam(): the stamp is down (scale back to 1) about this far into its 0.42 s */
export function cues(spec) { if (!spec || !spec.frames || !spec.frames.length) return [];
  const P = plan(spec), out = [], at = (t, kind, o = {}) => { if (t >= 0 && t < P.total) out.push({ t: +t.toFixed(3), kind, ...o }); };
  const kick = (s, text) => at(s, 'type', { d: 0.55, n: Math.max(1, up(text).length) });
  const lines = (s, text, start = 0.2) => stack(text).forEach((_, i) => at(s + start + i * 0.13, 'servo', { d: 0.4, p: 0.35 + i * 0.15 }));
  /* the intro sting */
  at(0, 'boot', { d: 0.75 }); at(0.15, 'ratchet', { d: 0.5, n: 30 }); at(0.42, 'lock', { p: 0.2 });
  'THEDESK'.split('').forEach((_, i) => at(0.35 + i * 0.045, 'blip', { p: 0.3 + i * 0.08 }));
  const line = up(`${spec.kind === 'debate' ? 'The Desk Debate' : 'Receipts'} · ${spec.day || ''}`); at(0.55, 'type', { d: 0.5, n: line.length });
  at(INTRO - 0.5, 'servo', { d: 0.5, p: 0.15 }); at(INTRO - 0.04, 'lock', { p: 0.55 });
  P.parts.forEach((p, idx) => { const s = p.start, f = p.f, last = idx === P.parts.length - 1;
    if (idx > 0) at(s - 0.22, 'sweep', { d: 0.46 });
    if (!last) at(p.end - 0.32, 'hiss', { d: 0.32 });
    kick(s, f.kicker);
    if (f.k === 'hook') { lines(s, f.big); at(s + 0.75, 'slide', { d: 0.5 }); at(s + 1.05, 'spin', { d: 0.35 }); at(s + 1.4, 'lock', { p: 0.45 }); at(s + 1.6 + STAMP_HIT, 'stamp'); }
    else if (f.k === 'side') { at(s + 0.3, 'spin', { d: 0.6 }); at(s + 0.95, 'lock', { p: 0.35 }); at(s + 0.55, 'servo', { d: 0.4, p: 0.5 });
      at(s + 1.0, 'slide', { d: 0.5 }); at(s + 1.15, 'servo', { d: 0.45, p: 0.6 });
      if (f.rank && f.rank.of > 1) { at(s + 1.6, 'count', { d: 0.9, n: Math.max(2, Math.min(14, f.rank.of - f.rank.rk + 1)) }); at(s + 2.5, 'chime', { p: 0.6 }); } }
    else if (f.k === 'count') { at(s + 0.2, 'servo', { d: 0.5, p: 0.25 }); const debate = !(spec.kind === 'receipts' || f.rec);
      if (debate) { const m = String(f.gold || '').match(/^(\d+)\s+of/); at(s + 0.35, 'count', { d: 1.0, n: Math.max(2, Math.min(16, m ? +m[1] : 6)) }); at(s + 0.9, 'charge', { d: 0.9 });
        const S = f.split || {}; (S.a || []).slice(0, 9).forEach((_, j) => at(s + 1.15 + j * 0.09 + 0.12, 'blip', { p: 0.5 + j * 0.04 })); (S.b || []).slice(0, 9).forEach((_, j) => at(s + 1.55 + j * 0.09 + 0.12, 'blip', { p: 0.3 + j * 0.04 })); }
      else { const R = f.rec || { w: 0, l: 0 }; at(s + 0.35, 'count', { d: 1.0, n: Math.max(2, Math.min(16, (R.w || 0) + (R.l || 0))) });
        const seq = (R.seq || []).slice(0, 24); seq.forEach((r, j) => at(s + 0.9 + j * 0.07 + 0.1, 'blip', { p: r === 'W' ? 0.75 : r === 'L' ? 0.2 : 0.45 }));
        at(s + 1.4, 'slide', { d: 0.4 }); at(s + 2.3, 'chime', { p: 0.7 }); } }
    else if (f.k === 'list') { (f.rows || []).slice(0, 5).forEach((r, j) => { const t0 = s + 0.3 + j * 0.24; at(t0, 'slide', { d: 0.45, p: 0.3 + j * 0.1 }); if (r.res) at(t0 + 0.4 + STAMP_HIT * 0.8, 'stamp', { p: r.res === 'W' ? 0.7 : 0.3, small: true }); }); }
    else { lines(s, f.big); at(s + 0.6, 'slide', { d: 0.5 }); at(s + 0.95 + STAMP_HIT, 'stamp'); at(s + 1.25, 'spin', { d: 0.55 }); at(s + 1.8, 'lock', { p: 0.6 }); at(s + 1.6, 'chime', { p: 0.9, d: 1.2 }); } });
  return out.sort((a, b) => a.t - b.t); }
/* the stills fallback has no moves of its own, only the crossfades between its cards */
export function stillCues(n, d = 4, t = 0.5) { const out = [{ t: 0, kind: 'boot', d: 0.75 }]; for (let i = 1; i < n; i++) out.push({ t: +(i * (d - t)).toFixed(3), kind: 'sweep', d: t }); return out; }
