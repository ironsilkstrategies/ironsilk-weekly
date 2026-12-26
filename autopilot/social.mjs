/* ═══ THE SOCIAL DESK (v2.98) ═══════════════════════════════════════════════════════════════════════════════════════
   Nov 8, 8:27 PM: "Send pictures of what it's saying in text attached to the post on Facebook and TG… forward to the
   Instagram account as well… TikTok, Threads etc." — X stays manual.

   Every public post the autopilot makes (an unlock 30 minutes before each game, results, the public recap, a cashed
   ticket, the daily lounge invite) is drawn once as a TheDesk card — 1080×1350, the portrait size every feed shows
   whole — and goes out with its words to:
     · Telegram   — the picture with the words as its caption (a long post: the picture, then the words)
     · Facebook   — a photo post on the page, the words as its message
     · Instagram  — the same picture (Instagram takes only pictures), the words as its caption
     · Threads    — the picture and the words (cut to Threads' 500 characters), or the words alone
   Instagram and Threads fetch the picture from a public address: the worker hands them the copy Facebook already holds,
   so nothing is stored anywhere new, and only what's already public. Each outlet is on only when its keys are set as repo
   secrets; a missing renderer or a dead outlet never stops the Telegram post. Tokens are masked and never printed.
     FB_PAGE_ID + FB_PAGE_TOKEN          Facebook page (the same token, re-made with Instagram's permissions, serves Instagram)
     IG_USER_ID                          the Instagram professional account connected to that page
     IG_KINDS (repo variable)            which posts Instagram gets: "unlock,recap,cash,invite,spotlight" unset (each result is
                                         in the recap — 20 posts a day would bury the feed), "all" for everything
     THREADS_TOKEN (+ THREADS_USER_ID)   Threads; the 60-day token is refreshed weekly by the worker and kept encrypted in
                                         its own file on the state branch (never in the card, never on the phone) */
import { readFileSync } from 'node:fs';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
const env = process.env;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[autopilot]', ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ── the card ──────────────────────────────────────────────────────────────────────────────────────────────────── */
let R = null;   /* the renderer, loaded once; false = not installed (posts go out as words) */
export async function renderer() { if (R !== null) return R;   /* v3.3 · exported: the daily video draws its frames with it */
  try { const [{ default: satori }, { Resvg }, jpeg] = await Promise.all([import('satori'), import('@resvg/resvg-js'), import('jpeg-js')]);
    const f = (pkg, file) => readFileSync(path.join(HERE, 'node_modules', '@fontsource', pkg, 'files', file));
    const fonts = [{ name: 'Archivo', data: f('archivo', 'archivo-latin-800-normal.woff'), weight: 800, style: 'normal' }, { name: 'Archivo', data: f('archivo', 'archivo-latin-900-normal.woff'), weight: 900, style: 'normal' },
      { name: 'Plex', data: f('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff'), weight: 400, style: 'normal' }, { name: 'Plex', data: f('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff'), weight: 600, style: 'normal' }];
    R = { satori, Resvg, jpeg: jpeg.default || jpeg, fonts }; } catch (e) { log('social: no picture renderer —', String(e && e.message || e).slice(0, 60)); R = false; }
  return R; }
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter(c => c != null && c !== false && c !== '') } });
const C = { bg: '#0A0D12', panel: '#121821', rule: '#243042', ink: '#EEF2F7', soft: '#C9D2DE', mute: '#8D9AAE', gold: '#F2C94C', gold2: '#C9A227', win: '#3DDC84', loss: '#FF6B5B', push: '#8D9AAE' };
const PILL = { W: ['WIN', C.win], L: ['LOSS', C.loss], P: ['PUSH', C.push] };
/* the card's fonts are Latin only: emoji and symbols are dropped, arrows become a dot */
export const txt = s => String(s ?? '').replace(/[←-⇿]/g, '·').replace(/[^ -ɏ‐-‧‰-⁞−]/g, '').replace(/\s{2,}/g, ' ').trim();
const clip = (s, n) => { s = txt(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
/* rows fit by measure: three densities, then "+N more" (the words under the picture always carry the full list) */
const DENS = { normal: { pitch: 164, gap: 20, pad: '26px 30px', lab: 42, meta: 26, cl: [32, 28], cm: 56 }, dense: { pitch: 128, gap: 14, pad: '18px 26px', lab: 34, meta: 22, cl: [38, 34], cm: 64 }, tight: { pitch: 103, gap: 10, pad: '12px 24px', lab: 30, meta: 20, cl: [42, 38], cm: 72 } };
export function layout(card) { const title = txt(card.title); let fs = title.length <= 16 ? 86 : title.length <= 22 ? 70 : 56, tl = 30, lines = 1;
  /* v2.99 · a question card (wrap) lets its headline run two big lines */
  if (card.wrap) { fs = title.length <= 18 ? 86 : 74; const cpl = Math.floor(940 / (fs * 0.56)); tl = cpl * 2; lines = title.length > cpl ? 2 : 1; }
  const top = 292 + fs * 1.04 * lines + (card.sub ? 58 : 0) + (card.big ? 163 : 0), room = 1185 - top; const all = (card.rows || []).filter(r => r && r.label);
  for (const k of ['normal', 'dense', 'tight']) { const D = DENS[k]; const fit = Math.floor((room + D.gap) / D.pitch); if (all.length <= fit) return { fs, tl, dens: k, rows: all, more: 0 }; }
  const fit = Math.max(1, Math.floor((room - 44 + DENS.tight.gap) / DENS.tight.pitch)); return { fs, tl, dens: 'tight', rows: all.slice(0, fit), more: all.length - fit }; }
export const loungeUrl = deps => (deps?.lounge || env.LOUNGE_URL || '').trim() || 'https://t.me/TheDeskLounge';
/* a card = { kicker, title, sub?, big?: { value, label }, rows: [{ label, meta?, res?: 'W'|'L'|'P', lock?: a locked leg }], foot? } */
/* Dec 7 · card.__stage draws a card part-way through its reveal, for the video posts (clip.mjs): 0 = the headline alone, 1 = + the
   sub line and the big number, 1 + n = + the first n rows. Hidden parts keep their place (opacity 0), so nothing shifts as they land. */
export const seen = (card, part, i = 0) => { const s = card && card.__stage; if (s == null) return 1; return part === 'top' ? (s >= 1 ? 1 : 0) : (s >= 2 + i ? 1 : 0); };
export function cardTree(card, deps) { const L = layout(card), D = DENS[L.dens];
  return h('div', { width: 1080, height: 1350, flexDirection: 'column', background: C.bg, color: C.ink, fontFamily: 'Plex', padding: '64px 70px 56px', position: 'relative' },
    h('div', { position: 'absolute', left: 0, top: 0, width: 1080, height: 14, background: `linear-gradient(90deg, ${C.gold2}, ${C.gold} 45%, ${C.bg} 90%)` }),
    h('div', { position: 'absolute', right: -260, top: -300, width: 820, height: 820, borderRadius: 410, background: 'radial-gradient(circle, rgba(242,201,76,0.22), rgba(242,201,76,0) 65%)' }),
    h('div', { alignItems: 'center', gap: 18 },
      h('div', { width: 64, height: 64, borderRadius: 16, background: `linear-gradient(135deg, ${C.gold}, ${C.gold2})`, color: C.bg, fontFamily: 'Archivo', fontWeight: 900, fontSize: 28, alignItems: 'center', justifyContent: 'center' }, 'TD'),
      h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 30, letterSpacing: 2 }, 'THEDESK')),
    h('div', { marginTop: 70, fontSize: 26, fontWeight: 600, letterSpacing: 6, color: C.gold }, clip(card.kicker, 40).toUpperCase()),
    h('div', { marginTop: 14, fontFamily: 'Archivo', fontWeight: 900, fontSize: L.fs, lineHeight: 1.04, letterSpacing: -2 }, clip(card.title, L.tl)),
    card.sub ? h('div', { marginTop: 18, fontSize: 30, color: C.soft, lineHeight: 1.35, opacity: seen(card, 'top') }, clip(card.sub, 58)) : null,
    card.big ? h('div', { marginTop: 40, alignItems: 'baseline', gap: 22, opacity: seen(card, 'top') }, h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 150, color: C.gold, lineHeight: 1 }, clip(card.big.value, 9)), h('div', { fontSize: 32, color: C.mute }, clip(card.big.label, 34))) : null,
    h('div', { flexDirection: 'column', gap: D.gap, marginTop: 44 },
      L.rows.map((r, ri) => h('div', { opacity: seen(card, 'row', ri), alignItems: 'center', gap: 24, background: C.panel, border: `2px solid ${C.rule}`, borderLeft: `8px solid ${PILL[r.res] ? PILL[r.res][1] : r.lock ? '#3A4A60' : C.gold}`, borderRadius: 22, padding: D.pad },
        h('div', { flexDirection: 'column', flexGrow: 1, flexShrink: 1 },
          h('div', { fontFamily: 'Archivo', fontWeight: 800, fontSize: D.lab, lineHeight: 1.1, color: r.lock ? C.mute : C.ink }, clip(r.label, D.cl[PILL[r.res] ? 1 : 0])),
          r.meta ? h('div', { marginTop: 6, fontSize: D.meta, color: C.mute }, clip(r.meta, D.cm)) : null),
        PILL[r.res] ? h('div', { fontFamily: 'Archivo', fontWeight: 900, fontSize: 24, letterSpacing: 2, color: C.bg, background: PILL[r.res][1], borderRadius: 14, padding: '9px 16px' }, PILL[r.res][0]) : null)),
      L.more ? h('div', { fontSize: 24, color: C.mute, paddingLeft: 8, opacity: seen(card, 'row', L.rows.length - 1) }, `+${L.more} more in the post`) : null),
    h('div', { position: 'absolute', left: 70, right: 70, bottom: 52, justifyContent: 'space-between', alignItems: 'flex-end', borderTop: `2px solid ${C.rule}`, paddingTop: 22 },
      h('div', { flexDirection: 'column' }, h('div', { fontSize: 26, fontWeight: 600, color: C.ink }, clip(card.foot || appUrl(deps).replace(/^https?:\/\//, '').replace(/\/$/, ''), 50)), h('div', { marginTop: 6, fontSize: 21, color: C.mute }, 'Every pick locked before the games, graded at the final')),
      h('div', { fontSize: 21, color: C.mute }, '21+ · 1-800-MY-RESET'))); }
/* → { png, jpg } buffers, or null when there's no renderer */
export async function renderCard(card, deps) { const r = await renderer(); if (!r || !card) return null;
  try { const svg = await r.satori(cardTree(card, deps), { width: 1080, height: 1350, fonts: r.fonts });
    const img = new r.Resvg(svg, { fitTo: { mode: 'width', value: 1080 } }).render(); const png = Buffer.from(img.asPng());
    const jpg = Buffer.from(r.jpeg.encode({ data: Buffer.from(img.pixels), width: img.width, height: img.height }, 90).data); return { png, jpg }; }
  catch (e) { log('social: card failed —', String(e && e.message || e).slice(0, 80)); return null; } }

/* ── words for each outlet ─────────────────────────────────────────────────────────────────────────────────────── */
export const plain = html => String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
/* v3.1.3 · every post promotes the public app; the lounge is only an easter egg now */
export const appUrl = deps => (deps?.app || env.APP_URL || '').trim() || 'https://ironsilkweekly.com/desk/';
export const foot = deps => `\n\n📲 The full card, live scores and every result → ${appUrl(deps)}`;
const cut = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';

/* ── the outlets ───────────────────────────────────────────────────────────────────────────────────────────────── */
const SOC = { thTok: '' };   /* the worker's own memory for Threads (its refreshed token), loaded from social.enc */
export const useSocial = S => { SOC.thTok = (S && S.thTok) || ''; if (SOC.thTok && env.GITHUB_ACTIONS === 'true') console.log('::add-mask::' + SOC.thTok); };
const cfg = deps => { const v = (env.FB_GRAPH_VERSION || 'v24.0').trim();
  return { fb: deps?.fb || { page: (env.FB_PAGE_ID || '').trim(), tok: (env.FB_PAGE_TOKEN || '').trim(), v },
    ig: deps?.ig || { user: (env.IG_USER_ID || '').trim(), tok: (env.IG_TOKEN || env.FB_PAGE_TOKEN || '').trim(), v, kinds: (env.IG_KINDS || '').trim() },
    th: deps?.th || { user: (env.THREADS_USER_ID || '').trim() || 'me', tok: SOC.thTok || (env.THREADS_TOKEN || '').trim() },
    x: deps?.x || { key: (env.X_API_KEY || '').trim(), secret: (env.X_API_SECRET || '').trim(), tok: (env.X_ACCESS_TOKEN || '').trim(), tsec: (env.X_ACCESS_SECRET || '').trim(), kinds: (env.X_KINDS || '').trim() } }; };
export const on = (deps, which) => { const c = cfg(deps)[which]; return which === 'fb' ? !!(c.page && c.tok) : which === 'ig' ? !!(c.user && c.tok) : which === 'th' ? !!c.tok : which === 'x' ? !!(c.key && c.secret && c.tok && c.tsec) : false; };
export const anyOn = deps => on(deps, 'fb') || on(deps, 'ig') || on(deps, 'th') || on(deps, 'x');
/* X charges per post (about $0.20 with a link): by default only the daily recap, the easter eggs and Receipts Sunday (v3.3) go there. X_KINDS widens it. */
export const xWants = (kind, deps) => { const k = (cfg(deps).x.kinds || 'recap,egg,weekly').toLowerCase(); return k === 'all' || k.split(/[\s,]+/).includes(String(kind || '').toLowerCase()); };
export const igWants = (kind, deps) => { const k = (cfg(deps).ig.kinds || 'unlock,recap,cash,invite,spotlight,drop,egg,welcome,weekly,debate,free3,family,today,nightcap,breakdown').toLowerCase(); return k === 'all' || k.split(/[\s,]+/).includes(String(kind || '').toLowerCase()); };
if (env.GITHUB_ACTIONS === 'true') for (const t of [env.FB_PAGE_TOKEN, env.IG_TOKEN, env.THREADS_TOKEN, env.X_API_SECRET, env.X_ACCESS_TOKEN, env.X_ACCESS_SECRET]) if ((t || '').trim()) console.log('::add-mask::' + t.trim());
const KNOWN = new Set();   /* every token this run has used: each log line is scrubbed of all of them, not just its own */
const hide = (s, toks) => { s = String(s || ''); for (const t of toks) if (t) KNOWN.add(t); for (const t of [...KNOWN, env.TG_BOT_TOKEN, env.FB_PAGE_TOKEN, env.IG_TOKEN, env.THREADS_TOKEN, SOC.thTok, env.X_API_SECRET, env.X_ACCESS_TOKEN, env.X_ACCESS_SECRET]) if (t && String(t).trim().length > 3) s = s.split(String(t).trim()).join('…'); return s; };
let LASTERR = '';   /* Dec 7 · the last refusal's words (Instagram's "Application request limit reached" puts it on hold) */
async function call(F, url, body, toks, what) { toks.forEach(t => t && KNOWN.add(t)); try { const r = await F(url, body ? { method: 'POST', body } : {}); let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok || (j && j.error)) { LASTERR = String((j && j.error && (j.error.message || j.error.description)) || (j && j.description) || r.status); log(what + ':', r.status, hide((j && j.error && (j.error.message || j.error.description)) || (j && j.description) || '', toks).slice(0, 90)); return null; } return j || {}; }
  catch (e) { log(what + ':', hide(e && e.message || e, toks).slice(0, 60)); return null; } }
const form = o => { const f = new FormData(); for (const [k, v] of Object.entries(o)) { if (v == null) continue; if (v.buf) f.append(k, new Blob([v.buf], { type: v.type }), v.name); else f.append(k, String(v)); } return f; };

/* Telegram: the picture with the words as its caption (a caption holds 1024 characters; a longer post sends the words after).
   Dec 7 · a picture that carries its video (clip.mjs) goes out as the video, with the music credit under the words; if Telegram
   won't take the video, the photo goes as before. */
const escH = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const creditOf = img => (img && img.mp4 && img.music && img.music.line) ? '🎵 ' + img.music.line : '';
export async function tgPhoto(token, chat, img, html, deps) { if (!token || !img) return false; const F = deps?.fetch || fetch; const url = m => `https://api.telegram.org/bot${token}/${m}`;
  if (img.mp4) { const cr = creditOf(img), full = cr ? `${html}\n\n${escH(cr)}` : html, vfits = full.length <= 1000;
    const v = await call(F, url('sendVideo'), form({ chat_id: chat, video: { buf: img.mp4, type: 'video/mp4', name: 'thedesk.mp4' }, caption: vfits ? full : html.split('\n')[0], parse_mode: 'HTML', supports_streaming: 'true', width: String(img.w || 1080), height: String(img.h || 1350) }), [token], 'telegram video');
    if (v) { if (!vfits) await call(F, url('sendMessage'), new URLSearchParams({ chat_id: chat, text: full, parse_mode: 'HTML', disable_web_page_preview: 'true' }), [token], 'telegram text'); return true; }
    log('telegram: the video didn\'t take — sending the photo'); }
  const fits = html.length <= 1000; const j = await call(F, url('sendPhoto'), form({ chat_id: chat, photo: { buf: img.png, type: 'image/png', name: 'thedesk.png' }, caption: fits ? html : html.split('\n')[0], parse_mode: 'HTML' }), [token], 'telegram photo');
  if (!j) return false; if (!fits) await call(F, url('sendMessage'), new URLSearchParams({ chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: 'true' }), [token], 'telegram text');
  return true; }
/* Facebook: a photo post (a text post when there's no picture); hands back the picture's public address */
export async function fbSend(html, img, deps, opt) { const c = cfg(deps).fb; if (!c.page || !c.tok) return null; const F = deps?.fetch || fetch; const G = `https://graph.facebook.com/${c.v || 'v24.0'}`;
  const message = plain(html) + (opt && opt.bare ? '' : foot(deps));
  const words = async () => { const j = await call(F, `${G}/${encodeURIComponent(c.page)}/feed`, new URLSearchParams({ message, access_token: c.tok }), [c.tok], 'facebook'); if (j) log('facebook ✓', message.split('\n')[0].slice(0, 70)); return j ? { ok: true, url: null, id: j.id || null } : null; };
  if (!img) return words();
  /* Dec 7 · the video first (a page video, the words and the music credit as its description); its public copy is what
     Instagram and Threads fetch. If the video won't take, the photo post, as before. */
  if (img.mp4) { const cr = creditOf(img), desc = cr ? `${message}\n\n${cr}` : message;
    const v = await call(F, `https://graph-video.facebook.com/${c.v || 'v24.0'}/${encodeURIComponent(c.page)}/videos`, form({ source: { buf: img.mp4, type: 'video/mp4', name: 'thedesk.mp4' }, description: desc, published: 'true', access_token: c.tok }), [c.tok], 'facebook video');
    if (v && v.id) { log('facebook ✓ video ·', message.split('\n')[0].slice(0, 64)); const vurl = opt && opt.needUrl ? await fbVideoUrl(v.id, deps) : null; return { ok: true, url: null, vurl, id: v.id, video: true }; }
    log('facebook: the video didn\'t take — posting the photo'); }
  const j = await call(F, `${G}/${encodeURIComponent(c.page)}/photos`, form({ source: { buf: img.jpg, type: 'image/jpeg', name: 'thedesk.jpg' }, message, published: 'true', access_token: c.tok }), [c.tok], 'facebook photo');
  if (!j) { log('facebook: the picture didn\'t take — posting the words'); return words(); } log('facebook ✓ photo ·', message.split('\n')[0].slice(0, 64));
  let url = null; if (j.id) { const g = await call(F, `${G}/${j.id}?fields=images&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'facebook picture'); url = (g && g.images && g.images[0] && g.images[0].source) || null; }
  return { ok: true, url, id: j.post_id || j.id || null }; }
/* Dec 7 · a page video's public copy (Facebook hands it out once the video is processed): Instagram's Reels and Threads fetch it */
export async function fbVideoUrl(id, deps) { const c = cfg(deps).fb; const F = deps?.fetch || fetch; const w = deps?.wait || sleep; const G = `https://graph.facebook.com/${c.v || 'v24.0'}`;
  for (let i = 0; i < 8; i++) { const g = await call(F, `${G}/${id}?fields=source,status&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'facebook video copy');
    const st = g && g.status && g.status.video_status; if (g && g.source && (!st || st === 'ready')) return g.source; if (st === 'error') return null; await w(4000); }
  log('facebook: the video\'s public copy wasn\'t ready in time'); return null; }
/* Dec 7 · a picture's public address without a post (an unpublished page photo): Instagram's and Threads' photo fallback when the video can't go */
export async function fbPicUrl(img, deps) { const c = cfg(deps).fb; if (!c.page || !c.tok || !img || !img.jpg) return null; const F = deps?.fetch || fetch; const G = `https://graph.facebook.com/${c.v || 'v24.0'}`;
  const j = await call(F, `${G}/${encodeURIComponent(c.page)}/photos`, form({ source: { buf: img.jpg, type: 'image/jpeg', name: 'thedesk.jpg' }, published: 'false', access_token: c.tok }), [c.tok], 'facebook picture copy'); if (!j || !j.id) return null;
  const g = await call(F, `${G}/${j.id}?fields=images&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'facebook picture'); return (g && g.images && g.images[0] && g.images[0].source) || null; }
/* v2.99 · how many reactions a page post has (the "100 reactions and we drop the card" goal) — null when unknown */
export async function fbReactions(id, deps) { const c = cfg(deps).fb; if (!c.page || !c.tok || !id) return null; const F = deps?.fetch || fetch;
  const j = await call(F, `https://graph.facebook.com/${c.v || 'v24.0'}/${id}?fields=reactions.summary(total_count).limit(0)&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'facebook reactions');
  const n = j && j.reactions && j.reactions.summary && j.reactions.summary.total_count; return Number.isFinite(+n) ? +n : null; }
/* Instagram: a picture post from that public address, the words as its caption (Instagram's links don't click: the lounge goes by name) */
/* Dec 7 · Instagram's hold. On Dec 6 every Instagram post came back "Application request limit reached" (Meta's limit on how many
   calls the app makes, not the 100-posts-a-day limit): each Reel was checked up to 18 times while it processed. Now it waits before
   the first check and checks less often, and when Meta says the limit is reached, Instagram rests 3 hours (IG_HOLD_HOURS) and
   every other outlet carries on. The hold lives in the social memory, so the next run knows. */
const IGH = { S: null, v: 0 };
export const igMem = S => { IGH.S = S || null; };
export const igHoldUntil = () => +((IGH.S ? IGH.S.igHold : IGH.v) || 0);
export const setIgHold = until => { if (IGH.S) IGH.S.igHold = until; else IGH.v = until; };
export const limitHit = msg => /request limit|rate limit|too many calls|too many requests|limit reached/i.test(String(msg || ''));
const igHours = deps => { const h = +(deps?.igHoldHours ?? env.IG_HOLD_HOURS); return h > 0 ? h : 3; };
const igLimited = deps => { if (!limitHit(LASTERR)) return false; const until = (deps?.now || Date.now()) + igHours(deps) * 36e5; setIgHold(until); LASTERR = ''; log(`instagram: Meta's request limit reached — Instagram rests ${igHours(deps)} hours; the other outlets carry on`); return true; };
/* Dec 25 · INSTAGRAM'S VIDEO. Every Reel the robot sent since at least Dec 20 came back "refused" and a still went up in its place.
   It was sent as the address of Facebook's own copy; now the file itself goes straight to Instagram (Meta's resumable upload, free,
   the same token), made to Instagram's published spec first (igReady: no edit lists, 128 kbps sound). Facebook's copy is the second
   try, the still the last. What Instagram says is logged now, so a refusal has a reason. IG_DIRECT=off goes back to the copy alone. */
export const igDirect = deps => !/^(off|no|false|0)$/i.test(String(deps?.igDirect ?? env.IG_DIRECT ?? '').trim());
export function igReady(mp4, deps) { if (deps?.igReady) return deps.igReady(mp4); let d = null; try { d = mkdtempSync(path.join(os.tmpdir(), 'tdi-')); const a = path.join(d, 'a.mp4'), b = path.join(d, 'b.mp4'); writeFileSync(a, mp4);
    /* the sound waits two frames: with no edit list the picture starts that much later */
    const r = spawnSync(env.FFMPEG_PATH || 'ffmpeg', ['-y', '-loglevel', 'error', '-i', a, '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-af', 'adelay=67:all=1', '-use_editlist', '0', '-movflags', '+faststart', b], { encoding: 'utf8', timeout: 60e3 });
    const out = r.status === 0 ? readFileSync(b) : null; return out && out.length > 1000 ? out : mp4; } catch (e) { return mp4; } finally { if (d) try { rmSync(d, { recursive: true, force: true }); } catch (e) { } } }
/* one video container, uploaded (src.mp4) or fetched by Instagram (src.url), checked until it's ready. → { id } ready to publish ·
   { refused } Instagram said no · { slow } still processing · { stop } Meta's limit */
async function igBox(type, src, extra, deps, first) { const c = cfg(deps).ig, F = deps?.fetch || fetch, w = deps?.wait || sleep, v = c.v || 'v24.0', G = `https://graph.facebook.com/${v}`, what = type === 'STORIES' ? 'instagram story' : 'instagram reel', said = type === 'STORIES' ? 'the story' : 'the reel';
  const make = q => call(F, `${G}/${encodeURIComponent(c.user)}/media`, new URLSearchParams({ media_type: type, ...(src.mp4 ? { upload_type: 'resumable' } : { video_url: src.url }), ...q, access_token: c.tok }), [c.tok], what);
  let m = await make(extra); if ((!m || !m.id) && igLimited(deps)) return { stop: 1 }; if ((!m || !m.id) && src.mp4 && extra.share_to_feed) { const { share_to_feed, ...q } = extra; m = await make(q); if ((!m || !m.id) && igLimited(deps)) return { stop: 1 }; } if (!m || !m.id) return { refused: 1 };
  if (src.mp4) { const to = /^https:\/\/rupload\.facebook\.com\//.test(String(m.uri || '')) ? m.uri : `https://rupload.facebook.com/ig-api-upload/${v}/${m.id}`; let ok = false;
    for (let i = 0; i < 2 && !ok; i++) { try { const r = await F(to, { method: 'POST', headers: { Authorization: `OAuth ${c.tok}`, offset: '0', file_size: String(src.mp4.length) }, body: src.mp4, signal: AbortSignal.timeout(100e3) }); let j = {}; try { j = await r.json(); } catch (e) { }
        ok = !!r.ok && j.success !== false && !j.debug_info; if (!ok) { log(`${what}: upload`, r.status, hide((j.debug_info && (j.debug_info.message || j.debug_info.type)) || (j.error && j.error.message) || '', [c.tok]).slice(0, 140)); if (r.status < 500) break; } } catch (e) { log(`${what}: upload`, hide(e && e.message || e, [c.tok]).slice(0, 60)); if (e && e.name === 'TimeoutError') break; } if (!ok && !i) await w(3000); }
    /* Dec 25: others see Instagram answer 400 and still finish the video, so its own word on it is read before giving up on this way */
    if (!ok) { for (let i = 0; i < 2; i++) { await w(4000); const s = await call(F, `${G}/${m.id}?fields=status_code,status${i ? ',video_status' : ''}&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], `${what} status`); if (!s && igLimited(deps)) return { stop: 1 }; if (s && s.status_code === 'FINISHED') { log(`${what}: finished after all`); return { id: m.id }; }
        if (i || (s && /ERROR|EXPIRED/.test(s.status_code || ''))) { log(`${what}: Instagram says`, hide([s && s.status_code, s && s.status, s && s.video_status && JSON.stringify(s.video_status)].filter(Boolean).join(' · '), [c.tok]).slice(0, 320)); break; } } return { refused: 1 }; } }
  await w(first); for (let i = 0; i < 10; i++) { const s = await call(F, `${G}/${m.id}?fields=status_code,status&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], `${what} status`); if (!s && igLimited(deps)) return { stop: 1 };
    if (s && s.status_code === 'FINISHED') return { id: m.id }; if (s && (s.status_code === 'ERROR' || s.status_code === 'EXPIRED')) { log(`instagram: ${said} was refused${src.mp4 ? '' : ` (from ${src.from || 'Facebook\'s copy'})`}`, hide(s.status || '', [c.tok]).slice(0, 160)); return { refused: 1 }; } if (i < 9) await w(6000); }
  log(`instagram: ${said} was still processing`); return { slow: 1 }; }
/* Dec 25, evening · the full file was refused too (57 seconds). On Meta's own forum the same two errors (the upload's 400 "Request
   processing failed", and 2207076 for a video fetched by address) come mostly with length, past about 40 seconds on one account and 60
   on another, with files that play fine in the app, and some go through on a second try. Here, Dec 25 and 26: four of four full files
   refused for the feed, while two of those same files went up as Stories a minute later; Facebook's own copy never has. So the ways, in
   order: the whole file · the short cut made with it (readcast.mjs, 39 s at most) · the short cut from our own public shelf · the file once
   more · Facebook's copy. Once the whole file is refused and its short cut goes through, long videos go short first for three days.
   No new way starts after `cap`, or when the run itself is about to end (runEnds): a run cut off mid-post would post again next time. */
let RUNEND = 0; export const runEnds = t => { RUNEND = +t || 0; };
let IGWAY = null; export const igWay = v => v === undefined ? IGWAY : (IGWAY = v);
const LONGNO = () => +((IGH.S ? IGH.S.igLongNo : IGH.longNo) || 0), setLongNo = t => { if (IGH.S) IGH.S.igLongNo = t; else IGH.longNo = t; }; export const igLongNo = v => v === undefined ? LONGNO() : setLongNo(v);
async function igVideo(type, { mp4, vurl, short, page }, extra, deps, first, cap) { const now = () => (deps?.clock || Date.now)(), t0 = now(), direct = igDirect(deps), cut = direct && short, shy = cut && LONGNO() > (deps?.now || Date.now());
  const ways = [mp4 && direct && !shy ? ['file', { mp4 }] : null, cut ? ['short', { mp4: short }] : null, cut && page ? ['page', { url: page, from: 'our own shelf' }] : null, mp4 && direct ? ['again', { mp4 }] : null, vurl ? ['copy', { url: vurl }] : null].filter(Boolean); if (IGWAY) ways.sort((a, b) => (b[0] === IGWAY) - (a[0] === IGWAY));
  let no = false; for (const [n, src] of ways) { if (no && (now() - t0 > cap || (RUNEND && RUNEND - now() < 90e3))) { log(`instagram: out of time for another try (${Math.round((now() - t0) / 1000)} s)`); return null; }
    const r = await igBox(type, src, extra, deps, first); if (r.id) { IGWAY = n === 'again' ? 'file' : n; if (/^(short|page)$/.test(n) && no === 'file') setLongNo((deps?.now || Date.now()) + 3 * 864e5); if (n !== 'file') log('instagram: took', { short: 'the short cut', page: 'the short cut, from our own shelf', again: shy ? 'the whole file' : 'the file on the second try', copy: 'Facebook\'s copy' }[n]); return r.id; }
    if (!r.refused) return null; no = n === 'file' || no === 'file' ? 'file' : n; } return null; }
export async function igSend(html, imgUrl, deps, opt, vurl, mp4, more) { const c = cfg(deps).ig; if (!c.user || !c.tok || !(imgUrl || vurl || mp4)) return false; const F = deps?.fetch || fetch; const w = deps?.wait || sleep; const G = `https://graph.facebook.com/${c.v || 'v24.0'}`;
  if (igHoldUntil() > (deps?.now || Date.now())) { log('instagram: resting (Meta\'s request limit) — skipped'); return false; } const vid = !!(vurl || mp4);
  const caption = cut(plain(html) + (opt && opt.bare ? '' : `\n\n📲 The full card, live scores and every result · link in bio · ${appUrl(deps).replace(/^https?:\/\//, '').replace(/\/$/, '')}`) + (vid && opt && opt.credit ? `\n\n${opt.credit}` : '') + '\n\n#TheDesk #sportspicks #sportsbetting', 2150);
  /* Dec 7 · a video goes up as a Reel (shared to the feed too); Reels take longer to process, so it gets 12 seconds before the first
     look, then at most 10 looks 6 seconds apart; a picture 3 seconds, then 4 */
  let id = null; if (vid) { id = await igVideo('REELS', { mp4, vurl, ...more }, { share_to_feed: 'true', caption }, deps, 12000, 170e3); if (!id) return false; }
  else { const m = await call(F, `${G}/${encodeURIComponent(c.user)}/media`, new URLSearchParams({ image_url: imgUrl, caption, access_token: c.tok }), [c.tok], 'instagram'); if (!m || !m.id) { igLimited(deps); return false; } id = m.id; await w(3000);
    for (let i = 0; i < 4; i++) { const s = await call(F, `${G}/${id}?fields=status_code&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'instagram status'); if (!s && igLimited(deps)) return false; if (s && s.status_code === 'FINISHED') break; if (s && s.status_code === 'ERROR') { log('instagram: the picture was refused'); return false; } await w(3000); } }
  const p = await call(F, `${G}/${encodeURIComponent(c.user)}/media_publish`, new URLSearchParams({ creation_id: id, access_token: c.tok }), [c.tok], 'instagram publish'); if (p) log('instagram ✓', vid ? 'video ·' : '', caption.split('\n')[0].slice(0, 70)); else igLimited(deps); return !!p; }
/* Dec 24 · THE STORIES. Chris: "eventually I want it to share from Facebook to the instagram account so it doesn't cost us money to
   share it there in the stories". Facebook's own share-to-Instagram switch doesn't cover posts a robot makes, so the robot posts
   both Stories itself, free, with the page's own token: the page's Story (Facebook's video stories: start, upload the file, finish)
   and Instagram's Story (the same public copy of the page video that its Reel fetches). Only posts that ask (opt.story) go: today
   the narrated Best 3 reads. A Story that won't take never stops the feed post. */
export async function fbStory(img, deps) { const c = cfg(deps).fb; if (!c.page || !c.tok || !img || !img.mp4) return false; const F = deps?.fetch || fetch; const G = `https://graph.facebook.com/${c.v || 'v24.0'}`;
  const st = await call(F, `${G}/${encodeURIComponent(c.page)}/video_stories`, new URLSearchParams({ upload_phase: 'start', access_token: c.tok }), [c.tok], 'facebook story'); if (!st || !st.video_id || !st.upload_url) return false;
  try { const r = await F(st.upload_url, { method: 'POST', headers: { Authorization: `OAuth ${c.tok}`, offset: '0', file_size: String(img.mp4.length) }, body: img.mp4 }); if (!r.ok) { log('facebook story: the upload was refused', r.status); return false; } }
  catch (e) { log('facebook story: upload', String(e && e.message || e).slice(0, 60)); return false; }
  const fin = await call(F, `${G}/${encodeURIComponent(c.page)}/video_stories`, new URLSearchParams({ upload_phase: 'finish', video_id: st.video_id, access_token: c.tok }), [c.tok], 'facebook story');
  if (fin && (fin.success || fin.post_id)) { log('facebook ✓ story'); return true; } return false; }
export async function igStory(vurl, deps, mp4, { after, ...more } = {}) { const c = cfg(deps).ig; if (!c.user || !c.tok || !(vurl || mp4)) return false; const F = deps?.fetch || fetch; const G = `https://graph.facebook.com/${c.v || 'v24.0'}`;
  if (igHoldUntil() > (deps?.now || Date.now())) { log('instagram story: resting (Meta\'s request limit) — skipped'); return false; }
  if (RUNEND && RUNEND - (deps?.clock || Date.now)() < 90e3) { log('instagram story: the run is about to end, so the picture goes'); return null; }
  const id = await igVideo('STORIES', { mp4, vurl, ...more }, {}, deps, 10000, after ? 60e3 : 100e3); if (!id) return null;   /* null: nothing went up, so the picture may */
  const p = await call(F, `${G}/${encodeURIComponent(c.user)}/media_publish`, new URLSearchParams({ creation_id: id, access_token: c.tok }), [c.tok], 'instagram story publish'); if (p) log('instagram ✓ story'); else igLimited(deps); return !!p; }
/* Dec 25 · the last resort for a Story: the post's picture, so a refused video still leaves something there for the day */
export async function igStoryPic(imgUrl, deps) { const c = cfg(deps).ig; if (!c.user || !c.tok || !imgUrl) return false; const F = deps?.fetch || fetch, w = deps?.wait || sleep, G = `https://graph.facebook.com/${c.v || 'v24.0'}`; if (igHoldUntil() > (deps?.now || Date.now())) return false;
  const m = await call(F, `${G}/${encodeURIComponent(c.user)}/media`, new URLSearchParams({ media_type: 'STORIES', image_url: imgUrl, access_token: c.tok }), [c.tok], 'instagram story'); if (!m || !m.id) { igLimited(deps); return false; } await w(3000); let ok = false;
  for (let i = 0; i < 4 && !ok; i++) { const s = await call(F, `${G}/${m.id}?fields=status_code&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'instagram story status'); if (!s && igLimited(deps)) return false; if (s && s.status_code === 'ERROR') { log('instagram: the story picture was refused'); return false; } ok = !!(s && s.status_code === 'FINISHED'); if (!ok) await w(3000); } if (!ok) return false;
  const p = await call(F, `${G}/${encodeURIComponent(c.user)}/media_publish`, new URLSearchParams({ creation_id: m.id, access_token: c.tok }), [c.tok], 'instagram story publish'); if (p) log('instagram ✓ story · the picture'); else igLimited(deps); return !!p; }
/* Threads: the picture and the words (500 characters), or the words alone */
export async function thSend(html, imgUrl, deps, opt, vurl) { const c = cfg(deps).th; if (!c.tok) return false; const F = deps?.fetch || fetch; const w = deps?.wait || sleep; const B = 'https://graph.threads.net/v1.0';
  const tail = (opt && opt.bare ? '' : `\n\n📲 ${appUrl(deps)}`) + (vurl && opt && opt.credit ? `\n${opt.credit}` : ''); const text = cut(plain(html), 495 - tail.length) + tail;
  const q = vurl ? { media_type: 'VIDEO', video_url: vurl, text, access_token: c.tok } : imgUrl ? { media_type: 'IMAGE', image_url: imgUrl, text, access_token: c.tok } : { media_type: 'TEXT', text, access_token: c.tok };
  const m = await call(F, `${B}/${encodeURIComponent(c.user)}/threads`, new URLSearchParams(q), [c.tok], 'threads'); if (!m || !m.id) return false;
  for (let i = 0; i < (vurl ? 12 : 6); i++) { const s = await call(F, `${B}/${m.id}?fields=status&access_token=${encodeURIComponent(c.tok)}`, null, [c.tok], 'threads status'); if (!s || s.status === 'FINISHED' || !s.status) break; if (vurl && i === 11) { log('threads: the video was still processing'); return false; } if (s.status === 'ERROR' || s.status === 'EXPIRED') { log('threads: the post was refused'); return false; } await w(5000); }
  const p = await call(F, `${B}/${encodeURIComponent(c.user)}/threads_publish`, new URLSearchParams({ creation_id: m.id, access_token: c.tok }), [c.tok], 'threads publish'); if (p) log('threads ✓', text.split('\n')[0].slice(0, 70)); return !!p; }
/* v3.1.3 · X: the words (280 characters, a link counts as 23), signed with the account's own keys (OAuth 1.0a).
   X_API_KEY + X_API_SECRET (the app) and X_ACCESS_TOKEN + X_ACCESS_SECRET (the account, made with Read and Write) as repo secrets. */
const pe = v => encodeURIComponent(String(v)).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
export function xAuth(method, url, c, ts, nonce) { const o = { oauth_consumer_key: c.key, oauth_nonce: nonce || randomBytes(16).toString('hex'), oauth_signature_method: 'HMAC-SHA1', oauth_timestamp: String(ts || Math.floor(Date.now() / 1000)), oauth_token: c.tok, oauth_version: '1.0' };
  const base = [method.toUpperCase(), pe(url), pe(Object.keys(o).sort().map(k => pe(k) + '=' + pe(o[k])).join('&'))].join('&');
  o.oauth_signature = createHmac('sha1', pe(c.secret) + '&' + pe(c.tsec)).update(base).digest('base64');
  return 'OAuth ' + Object.keys(o).sort().map(k => `${pe(k)}="${pe(o[k])}"`).join(', '); }
export async function xSend(html, deps, opt) { const c = cfg(deps).x; if (!(c.key && c.secret && c.tok && c.tsec)) return false; const F = deps?.fetch || fetch;
  const words = plain(html); const urls = words.match(/https?:\/\/\S+/g) || []; const link = urls.length ? '' : (opt && opt.bare ? '' : appUrl(deps));
  const room = 280 - (link ? 24 : 0) - urls.reduce((n, u) => n + 23 - u.length, 0); const text = (words.length <= room ? words : cut(words, room)) + (link ? '\n' + link : '');
  const url = 'https://api.x.com/2/tweets'; KNOWN.add(c.secret); KNOWN.add(c.tok); KNOWN.add(c.tsec);
  try { const r = await F(url, { method: 'POST', headers: { Authorization: xAuth('POST', url, c), 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) }); let j = {}; try { j = await r.json(); } catch (e) { }
    if (!r.ok) { log('x:', r.status, hide((j && (j.detail || j.title)) || '', []).slice(0, 90)); return 'skip'; }   /* no retry loop on a paid outlet */
    log('x ✓', text.split('\n')[0].slice(0, 70)); return true; } catch (e) { log('x:', hide(e && e.message || e, []).slice(0, 60)); return 'skip'; } }
/* Threads' long-lived token lasts 60 days: refreshed once a week into the worker's own encrypted file. A new THREADS_TOKEN
   secret (it changed since the worker last refreshed) takes over from the stored one. Returns true when S changed. */
export const seedOf = t => t ? createHash('sha256').update(t).digest('hex').slice(0, 16) : '';
export async function thRefresh(S, deps) { const envTok = (deps?.thSeed ?? env.THREADS_TOKEN ?? '').trim(); const now = deps?.now || Date.now(); let changed = false;
  if (envTok && S.seed !== seedOf(envTok)) { S.seed = seedOf(envTok); S.thTok = envTok; S.thAt = 0; changed = true; }
  if (!S.thTok) return changed; useSocial(S);
  if (S.thAt && now - S.thAt < 7 * 864e5) return changed; const F = deps?.fetch || fetch;
  const j = await call(F, `https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(S.thTok)}`, null, [S.thTok], 'threads token');
  if (j && j.access_token) { S.thTok = j.access_token; S.thAt = now; useSocial(S); log('threads token refreshed · good for', Math.round((+j.expires_in || 5184000) / 864e2), 'days'); }
  else S.thAt = now - 6 * 864e5;   /* try again tomorrow (a token under a day old can't refresh yet) */
  return true; }

/* ── one post to every outlet that's on. done = what already has it (retries skip those). Each value: true posted,
   false tried and missed (retry next pass), 'skip' won't go there (Instagram without a picture, or not a kind it takes). */
export async function mirror(html, img, deps, opt = {}, done = {}) { const out = {}; let url = null, vurl = null;
  const vid = !!(img && img.mp4), credit = creditOf(img);
  /* Dec 7 · a video post: Facebook's copy of the video is what Instagram (as a Reel) and Threads fetch; if that can't be had, they
     get the photo (an unpublished page photo's address), and Threads the words if even that fails */
  const needUrl = vid && opt.only !== 'fb' && ((on(deps, 'ig') && ((!done.ig && igWants(opt.kind, deps)) || (opt.story && !done.igStory))) || (on(deps, 'th') && !done.th));
  if (on(deps, 'fb') && !done.fb) { const r = await fbSend(html, img, deps, { ...opt, needUrl }); out.fb = !!r; url = (r && r.url) || null; vurl = (r && r.vurl) || null; out.fbId = (r && r.id) || null; if (r && r.video) out.video = true; }
  if (opt.only === 'fb') return out;   /* v2.99 · a Facebook-only post (the reactions goal lives there) */
  let picUrl = url; const pic = async () => picUrl || (picUrl = vid && on(deps, 'fb') ? await fbPicUrl(img, deps) : null);
  const more = { short: (vid && img.short) || null, page: (vid && img.page) || null };
  const vo = { ...opt, credit }; let ready = null; const file = () => vid && igDirect(deps) && (on(deps, 'fb') ? out.video || done.fb : true) ? (ready = ready || igReady(img.mp4, deps)) : null;   /* Dec 25 · the file itself, to Instagram's spec */
  if (on(deps, 'ig') && !done.ig) out.ig = !igWants(opt.kind, deps) ? 'skip'
    : vurl || file() ? ((out.igVideo = await igSend(html, null, deps, vo, vurl, file(), more)) || ((await pic()) ? await igSend(html, picUrl, deps, opt) : false))
    : url ? await igSend(html, url, deps, opt)
    : vid && on(deps, 'fb') && img ? ((await pic()) ? await igSend(html, picUrl, deps, opt) : false)
    : (done.fb || !on(deps, 'fb') || (out.fb && !img)) ? 'skip' : false;
  if (on(deps, 'th') && !done.th) out.th = vurl ? ((await thSend(html, null, deps, vo, vurl)) || await thSend(html, await pic(), deps, opt)) : await thSend(html, url || (vid ? await pic() : null), deps, opt);
  if (on(deps, 'x') && !done.x) out.x = xWants(opt.kind, deps) ? await xSend(html, deps, opt) : 'skip';
  /* Dec 24 · the Stories, after the feed posts (opt.story: the narrated reads) */
  if (opt.story && vid) { if (on(deps, 'fb') && !done.fbStory) out.fbStory = await fbStory(img, deps); if (on(deps, 'ig') && !done.igStory) { const v = vurl || file() ? await igStory(vurl, deps, file(), { ...more, after: out.igVideo === false }) : null;   /* Dec 26: the Story has taken files the feed had just refused (2 of 4), so it always tries the video itself */
      out.igStory = v === null ? ((await pic()) ? await igStoryPic(picUrl, deps) : false) : v; out.igStoryVideo = !!v; } }
  return out; }
