/* ═══ THE COUNTER · THE PUBLIC APP'S LOOK FOR EVERYTHING THE ROBOTS DRAW (Dec 7) ═══════════════════════════════════════════
   Dec 7, Chris: "get with Noah and take a good look at the public app and get its inspiration and creativity from that app because
   it looks too much like the machine and we got way better shiny bells and whistles at this stage of our marketing … cite the SRO
   reports". Noah's call: the daily video stops wearing the machine's black drafting grid and wears the public app's own counter
   (desk/app.css: "a bookmaker's counter: green felt, paper slips, brass"), so a post and the app a viewer lands in read as one place.
     · the felt: the app's lamp-lit green (--lamp #1D5F47 to --felt #0E3B2C to --shade #06190F) with a fine weave and a vignette;
       on a voice's part the felt is lit in that voice's color, the way Character of the Day is (SRO No. 3, p.05)
     · the type: Big Shoulders Display for the shouting, Libre Franklin for the talking (the app's --display and --text), the same
       files as desk/fonts, instanced to fixed weights in autopilot/fonts so satori can read them (it can't read variable woff2)
     · the slips: cream paper (--slip #F6F1E4) with an ink head, a dashed stub and two notches; a sealed slip face down in black
       and gold with a foil plate that turns over to show the call (calm and fast: sealed until 30 minutes out, SRO No. 3, p.03)
     · the brass: foil type and foil plates (--foil #F2D067, --foil-hi #FFF2BD, --brass #C4932A), rough rubber stamps in the
       results' own colors (--win #16734A, --loss #C23A2B, --push #6C7068), sparkles from the app's constellations (desk/fx.js)
     · the chips: still the app's die-struck insignia (desk/insignia.js, Noah's insignia, SRO No. 3, p.04)
     · the guardrails ride every frame: 21+ and the National Problem Gambling Helpline, 1-800-MY-RESET (SRO No. 3, p.09; the
       same line as the app's footer and the share images). No "lock", no "guaranteed", no sportsbook names or links.
   Shared on purpose: the daily video (motion.mjs) draws with it, and anything else the robots turn into video can wear the same
   counter. Pure data and tree builders; satori draws the trees. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));

/* ── the app's tokens (desk/app.css :root), plus the two brights that read on felt ── */
export const L = { felt: '#0E3B2C', lamp: '#1D5F47', shade: '#06190F', slip: '#F6F1E4', slip2: '#ECE3CC', ink: '#15130F', ink2: '#4B463C', ink3: '#857D6C',
  brass: '#C4932A', brass2: '#8F6A1C', foil: '#F2D067', foilHi: '#FFF2BD', win: '#16734A', loss: '#C23A2B', push: '#6C7068', live: '#E5484D', cream: '#F3EEDF',
  winHi: '#4CC38A', lossHi: '#EE7563', teal: '#3FB8A6', back: '#0D0C0A' };
export const FOIL = 'linear-gradient(180deg, #FFF2BD 0%, #F2D067 36%, #C4932A 66%, #F2D067 100%)';
export const FOIL_X = 'linear-gradient(90deg, #A97A1F 0%, #F2D067 35%, #FFF2BD 55%, #E2B54A 75%, #A97A1F 100%)';
export const FELT = `radial-gradient(ellipse at 50% 16%, ${'#1D5F47'} 0%, ${'#0E3B2C'} 50%, ${'#06190F'} 100%)`;
/* the guardrail line on every frame (SRO No. 3, p.09): the national helpline, as the app's footer and share images carry it */
export const LEGAL = '21+ · FOR ENTERTAINMENT · GAMBLING PROBLEM? 1-800-MY-RESET';
export const APP_HOST = 'ironsilkweekly.com/desk';

/* ── the type: Big Shoulders Display (700/800/900) and Libre Franklin (400/500/600/800) ── */
export const DISPLAY = 'Shoulders', TEXT = 'Franklin';
export function fonts() { const out = [];
  for (const [name, file, ws] of [[DISPLAY, 'big-shoulders', [700, 800, 900]], [TEXT, 'franklin', [400, 500, 600, 800]]])
    for (const weight of ws) { try { out.push({ name, data: readFileSync(path.join(HERE, 'fonts', `${file}-${weight}.ttf`)), weight, style: 'normal' }); } catch (e) { /* a missing weight falls back to the nearest */ } }
  return out; }

/* ── the tree helpers (satori: every box is flex) ── */
export const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter(c => c != null && c !== false && c !== '') } });
export const img = (src, style) => ({ type: 'img', props: { src, style: { display: 'flex', ...style } } });
export const at = (x, y, style, ...kids) => h('div', { position: 'absolute', left: x, top: y, ...style }, ...kids);
export const hexA = (hx, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hx || '')); if (!m) return `rgba(242,208,103,${a})`; const v = parseInt(m[1], 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; };
/* how wide a run of Big Shoulders caps sets, per pixel of size (it's a condensed face) — for fitting a line to a width */
export const fitDisplay = (s, width, max, min = 40, k = 0.44) => Math.max(min, Math.min(max, Math.floor(width / (Math.max(1, String(s).length) * k))));
export const fitText = (s, width, max, min = 18, k = 0.6) => Math.max(min, Math.min(max, Math.floor(width / (Math.max(1, String(s).length) * k))));

/* foil type: the gradient clipped to the letters */
export const foil = (style, s, grad = FOIL) => h('div', { backgroundImage: grad, backgroundClip: 'text', color: 'transparent', ...style }, s);

/* ── the felt page: lamp, weave, vignette. The still parts are drawn once per video (feltStatic, laid in as one picture); only
   the lamp's breathing is drawn every frame (feltLive), which keeps a frame as quick to draw as the old look's ── */
export function feltStatic(W, H) { return h('div', { width: W, height: H, position: 'relative', background: FELT },
  at(0, 0, { width: W, height: H, opacity: 0.55, backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.07) 0px, rgba(0,0,0,0.07) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 7px)' }),
  at(0, 0, { width: W, height: H, opacity: 0.4, backgroundImage: 'repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, rgba(255,255,255,0) 1px, rgba(255,255,255,0) 9px)' }),
  at(0, 0, { width: W, height: H, background: 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.5) 100%)' })); }
export const feltLive = (W, H, t = 0) => [at(-260, -560, { width: W + 520, height: 1400, borderRadius: 700, opacity: 0.85 + 0.15 * Math.sin(t * 1.3), background: 'radial-gradient(circle, rgba(255,242,189,0.13), rgba(255,242,189,0.04) 45%, rgba(255,242,189,0) 70%)' })];
export const feltLayers = (W, H, t = 0) => [at(0, 0, {}, feltStatic(W, H)), ...feltLive(W, H, t)];
/* the gold engraving on a sealed slip's back (drawn once and laid in as a picture by the video) */
export const engraving = (w, hgt) => h('div', { width: w, height: hgt, position: 'relative' },
  at(0, 0, { width: w, height: hgt, opacity: 0.5, backgroundImage: 'repeating-linear-gradient(30deg, rgba(242,208,103,0.11) 0px, rgba(242,208,103,0.11) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 12px)' }),
  at(0, 0, { width: w, height: hgt, opacity: 0.5, backgroundImage: 'repeating-linear-gradient(-30deg, rgba(242,208,103,0.11) 0px, rgba(242,208,103,0.11) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 12px)' }));

/* a padlock drawn in boxes (a picture, never the word) */
export const padlock = (size, col = L.ink) => h('div', { position: 'relative', width: size, height: size * 1.15 },
  at(size * 0.2, 0, { width: size * 0.6, height: size * 0.62, borderRadius: size * 0.3, border: `${Math.max(3, Math.round(size * 0.13))}px solid ${col}`, borderBottomWidth: 0 }),
  at(0, size * 0.45, { width: size, height: size * 0.7, borderRadius: size * 0.14, background: col }));

/* a soft drop shadow without a blur filter (blur is what makes a frame slow to draw): three stacked boxes, each a little wider
   and fainter, laid behind whatever sits in the same box */
export const softShadow = (r = 18, dy = 18, a = 0.3) => [6, 14, 24].map((g, i) => at(-g / 2 + 2, dy - g / 4, { right: -g / 2 + 2, bottom: -(dy + g / 2), borderRadius: r + g / 2, background: `rgba(0,0,0,${(a * [0.5, 0.32, 0.18][i]).toFixed(3)})` }));

/* ── the slip: ink head, cream body, dashed stub with its two notches ── */
export function slip({ w, head = [], body, stub = null, headH = 58, pad = 30, notch = L.felt, shadow = true, edge = null }) {
  const [hl, hr] = head;
  return h('div', { position: 'relative', width: w, flexDirection: 'column' }, shadow ? softShadow(18, 18, 0.45) : null, h('div', { position: 'relative', width: w, flexDirection: 'column', borderRadius: 18, overflow: 'hidden' },
    hl || hr ? h('div', { width: w, height: headH, background: L.ink, alignItems: 'center', justifyContent: 'space-between', padding: `0 ${pad}px` },
      hl ? h('div', { fontFamily: DISPLAY, fontWeight: 800, fontSize: Math.round(headH * 0.48), letterSpacing: 2, color: L.cream }, hl) : h('div', {}, ' '),
      hr ? foil({ fontFamily: DISPLAY, fontWeight: 800, fontSize: Math.round(headH * 0.48), letterSpacing: 2 }, hr) : null) : null,
    h('div', { width: w, flexDirection: 'column', padding: `${Math.round(pad * 0.8)}px ${pad}px ${stub ? 12 : pad}px`, background: `linear-gradient(180deg, ${L.slip}, ${L.slip2})`, borderLeft: edge ? `10px solid ${edge}` : 'none' }, body),
    stub ? h('div', { position: 'relative', width: w, flexDirection: 'column', background: L.slip2, padding: `0 ${pad}px 16px` },
      h('div', { width: w - pad * 2, height: 0, borderTop: `3px dashed ${hexA(L.ink, 0.28)}`, marginBottom: 12 }), stub,
      at(-17, -17, { width: 34, height: 34, borderRadius: 17, background: notch }), at(w - 17, -17, { width: 34, height: 34, borderRadius: 17, background: notch })) : null,
    h('div', { width: w, height: 7, background: 'linear-gradient(180deg, #D8CDB0, #B9AC8D)' }))); }

/* ── the sealed slip, face down: black, gold engraving, a foil plate ── */
export function sealed({ w, hgt, head = [], plate, under = null, lockSize = 40, tex = null }) { const [hl, hr] = head;
  return h('div', { position: 'relative', width: w, height: hgt }, softShadow(18, 18, 0.5), h('div', { position: 'relative', width: w, height: hgt, borderRadius: 18, overflow: 'hidden', flexDirection: 'column', alignItems: 'center', background: `linear-gradient(160deg, #1A1712, ${L.back} 55%, #16130E)`,
    border: '2px solid rgba(196,147,42,0.6)' },
    tex ? at(0, 0, { width: w, height: hgt }, img(tex, { width: w, height: hgt })) : at(0, 0, {}, engraving(w, hgt)),
    at(14, 14, { width: w - 28, height: hgt - 28, borderRadius: 12, border: '2px solid rgba(196,147,42,0.6)' }),
    h('div', { width: w - 70, marginTop: 34, justifyContent: 'space-between' },
      h('div', { fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, letterSpacing: 2, color: L.cream }, hl || ' '),
      hr ? foil({ fontFamily: DISPLAY, fontWeight: 800, fontSize: 28, letterSpacing: 2 }, hr) : null),
    h('div', { marginTop: 26, alignItems: 'center', gap: 16, padding: '14px 30px', borderRadius: 14, backgroundImage: FOIL, borderBottom: '4px solid #8F6A1C' },
      padlock(lockSize * 0.62, L.ink), h('div', { fontFamily: DISPLAY, fontWeight: 900, fontSize: lockSize * 1.25, color: L.ink, letterSpacing: 1 }, plate)),
    under ? h('div', { marginTop: 18, flexDirection: 'column', alignItems: 'center' }, under) : null)); }

/* ── a rough rubber stamp in a result's color ── */
export const stamp = (s, col, size = 54, rot = -8) => h('div', { transform: `rotate(${rot}deg)`, padding: 5, borderRadius: 14, border: `5px solid ${hexA(col, 0.92)}`, opacity: 0.94 },
  h('div', { padding: `${Math.round(size * 0.12)}px ${Math.round(size * 0.32)}px`, borderRadius: 9, border: `2px solid ${hexA(col, 0.75)}`, fontFamily: DISPLAY, fontWeight: 900, fontSize: size, letterSpacing: 2, lineHeight: 1, color: hexA(col, 0.95) }, s));
export const RESULT = { W: ['WIN', L.win], L: ['LOSS', L.loss], P: ['PUSH', L.push] };

/* ── a sparkle from the app's constellations: a four-point star with a soft core ── */
export const star = (x, y, s, o) => at(x - s, y - s, { width: s * 2, height: s * 2, opacity: o },
  at(s - 1.5, 0, { width: 3, height: s * 2, borderRadius: 2, background: L.foilHi }), at(0, s - 1.5, { width: s * 2, height: 3, borderRadius: 2, background: L.foilHi }),
  at(s * 0.5, s * 0.5, { width: s, height: s, borderRadius: s / 2, background: 'radial-gradient(circle, rgba(255,242,189,0.9), rgba(255,242,189,0) 70%)' }));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/* a little constellation twinkling round a box: n stars on its corners and edges, each on its own beat */
export function sparkles(t, x, y, w, hgt, seed = 1, n = 6, on = 1) { const out = [];
  for (let i = 0; i < n; i++) { const a = hash(seed * 31 + i), b = hash(seed * 17 + i * 7), side = i % 4, px = side === 0 ? x + a * w : side === 1 ? x + w + 8 + b * 30 : side === 2 ? x + a * w : x - 18 - b * 30,
      py = side === 0 ? y - 16 - b * 34 : side === 1 ? y + a * hgt : side === 2 ? y + hgt + 14 + b * 30 : y + a * hgt, tw = 0.5 + 0.5 * Math.sin(t * (2.2 + a * 2.5) + i * 1.7);
    out.push(star(Math.round(px), Math.round(py), 6 + Math.round(b * 9), on * tw * 0.95)); }
  return out; }
