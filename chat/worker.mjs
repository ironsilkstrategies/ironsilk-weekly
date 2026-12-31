/* TheDesk · the members' chatroom (a Cloudflare Worker + one Durable Object room).
  Anyone can read. Posting takes a signed-in TheDesk account (free ones too, v3.5.61), or the owner's code; older invite codes still work.
   The owner can delete a message, mute or ban a name, and make or cancel invite codes.
   Routes (all JSON):
     GET  /chat/history                      → { messages }                 the last 80 messages
     GET  /chat/live                         → WebSocket                    new messages and deletions, as they happen (read-only)
     POST /chat/join   { name, code }        → { token, name, owner }       a 30-day pass for posting
     POST /chat/send   { token, text }       → { message }
     POST /chat/mod    { token, act, … }     → owner only: del {id} · mute {name, mins} · ban {name} · unban {name} · invite {uses} · uninvite {code} · invites
   Secret: ADMIN_CODE (24+ characters). Var: ALLOW_ORIGINS (comma-separated).
   v3.3.2 · /fb/* is the Facebook inbox (fb-inbox.mjs): Meta's signed webhooks, answered by its own Inbox object, reading only the
   public card (the same picks.json anyone can open).
   Nothing here touches the app's private data: the chat is the one thing that flows back to the desk, and it's only words. */
const MAX_TEXT = 500, KEEP = 400, PAGE = 80, PASS_DAYS = 30, VIP_PINS = 5;
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'whore', 'slut', 'dick', 'pussy', 'asshole', 'bastard', 'motherfucker'];
import { get as chal, inLib, checkpoints, ROUTES, ruleCheck, tierOf, rankOf } from './chal-lib.mjs';
import { ownGame, NEED_LINE } from './pay-lib.mjs';   /* Dec 31 · what a D$ pick pays while the sheet carries no lines */
import { fbHook, Inbox } from './fb-inbox.mjs';
import { Push, pushKeyOf } from './push-do.mjs';
import { BANK_AMT, BANK_MAX_BACKS, bankDay, bankView, valueOf } from './bank-lib.mjs';
import { keyOk, whopFetch, whopRead, whopKeep, vipOf, whopDue, whopDueOne, whList, whopSync, accessOf, paidOf, yearOf, WHOP_OK } from './whop-lib.mjs';
import { gwClean, gwEnter, gwDraw, gwPublic, cryptoRnd } from './gw-lib.mjs';   /* v3.5.106 · the Monthly Drop, a free merch drawing */
import { cardClean, cardFor, CARD_KEYS, dayBoards, dayFor, DAY_KEEP } from './card-lib.mjs';   /* v3.5.50 · each Whop plan opens its own part of the members' card */   /* v3.5.47 · Whop checkout → the account */   /* v95 · Back a Character */   /* v88 · device alerts: the bell in the app, the pulse from the autopilot */
/* v94 · a key check that takes the same time whatever the key (the Character of the Day hand-over) */
const keySame = async (a, b) => { const e = new TextEncoder(), h = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', e.encode(String(x)))); const [x, y] = await Promise.all([h(a), h(b)]); let r = 0; for (let i = 0; i < x.length; i++) r |= x[i] ^ y[i]; return r === 0; };
import { pastDay, pastBox, called } from './past-lib.mjs';   /* Dec 31 · a finished game's predictions, for everyone */
import { DR_FMT, DR_SINGLE, DR_PARLAY, DR_PICK_MS, DR_OPEN_MS, DR_DAYS, DR_FEES, DR_XP_WIN, DR_XP_PLAY, drAb, drSnake, drPool, drAutoPick, drBoardGame, drCallers, drAssign, drAutoLegs, drDay, drStatus, drRank } from './draft-lib.mjs';   /* v3.3.2 · the Facebook inbox: comment FREE 3 → a private reply; the Page's inbox → an automated first reply */
export { Inbox };
export class PushBox extends Push { constructor(ctx, env) { super(ctx, env, { cors: req => cors(req, env) }); } }
const RESERVED = /^(thedesk|the desk|admin|owner|moderator|mod|system|the (simulator|judge|coach|scorekeeper|oracle|historian|crowd|commissioner|underdog spotter|scout|banker|brain))$/i;
export const clean = t => BAD.reduce((s, w) => s.replace(new RegExp(`\\b${w}(s|es|ed|ing|er|ers)?\\b`, 'gi'), m => m[0] + '*'.repeat(m.length - 1)), t);
/* v3.3 · where a member came from (?src= on their first visit): a short tag, letters/numbers/-/_ only */
export const srcTag = v => { const t = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24); return t || null; };
export const okName = n => typeof n === 'string' && /^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$/.test(n.trim()) && !RESERVED.test(n.trim()) && clean(n) === n;
const rid = (n = 18) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); };
const keyHash = async s => { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('name-key:' + String(s)))); let x = ''; for (const c of d) x += c.toString(16).padStart(2, '0'); return x; };
const sameSecret = async (a, b) => { const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)))); const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0; };

/* v3.5.54 · a GitHub key that can write the site's repo is the owner's machine: checked once with GitHub, remembered an hour by its hash */
const GH_OK = new Map();
async function ghWriter(tok, env, now) { if (!/^[A-Za-z0-9_]{20,255}$/.test(tok)) return false;
  const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok)))).map(x => x.toString(16).padStart(2, '0')).join('');
  const t = GH_OK.get(h); if (t && t > now) return true;
  try { const r = await fetch('https://api.github.com/repos/' + String(env.CARD_REPO || 'ironsilkstrategies/ironsilk-weekly'), { headers: { authorization: 'Bearer ' + tok, accept: 'application/vnd.github+json', 'user-agent': 'thedesk-chat' } });
    if (!r.ok) return false; const j = await r.json(); const P = j && j.permissions; if (!(P && (P.push || P.admin))) return false;
    if (GH_OK.size > 50) GH_OK.clear(); GH_OK.set(h, now + 36e5); return true; } catch (e) { return false; } }
function cors(req, env) { const o = req.headers.get('origin') || '', allow = String(env.ALLOW_ORIGINS || 'https://ironsilkweekly.com').split(',').map(s => s.trim());
  return { 'access-control-allow-origin': allow.includes(o) ? o : allow[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS', vary: 'origin' }; }
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });

export default { async fetch(req, env, ctx) { const url = new URL(req.url);
  if (url.pathname.startsWith('/fb/')) return fbHook(req, env, ctx);   /* Meta's webhooks: no CORS, no cookies, signed with the app secret */
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
  if ((url.pathname.startsWith('/push/') || url.pathname === '/pulse') && env.PUSH) return env.PUSH.get(env.PUSH.idFromName('push')).fetch(req);   /* v88 */
  if (url.pathname.startsWith('/acct/') && env.ACCT) return env.ACCT.get(env.ACCT.idFromName('members')).fetch(req);
  if (!url.pathname.startsWith('/chat/')) return json({ error: 'not found' }, 404, cors(req, env));
  if (url.pathname.startsWith('/chat/vip/')) return env.ROOM.get(env.ROOM.idFromName('vip')).fetch(req);   /* v3.5.51 · the Yearly VIP lounge: its own room */
  const room = env.ROOM.get(env.ROOM.idFromName('lounge')); return room.fetch(req); } };

export class Room {
  constructor(ctx, env, deps = {}) { this.ctx = ctx; this.env = env; this.now = deps.now || (() => Date.now()); this.rate = new Map(); }
  async fetch(req) { const url = new URL(req.url), p = url.pathname, H = cors(req, this.env);
    try {
      if (p.startsWith('/chat/vip/')) return this.vip(req, url, p.slice(9), H);
      if (req.method === 'GET' && p === '/chat/live') { if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'websocket only' }, 426, H);
        const pair = new WebSocketPair(); this.ctx.acceptWebSocket(pair[1]); return new Response(null, { status: 101, webSocket: pair[0] }); }
      if (req.method === 'GET' && p === '/chat/history') return json({ messages: await this.recent() }, 200, H);
      if (req.method !== 'POST') return json({ error: 'not found' }, 404, H);
      const ip = req.headers.get('cf-connecting-ip') || 'unknown';
      let b; try { b = await req.json(); } catch (e) { return json({ error: 'body' }, 400, H); }
      if (p === '/chat/join') return this.join(b, ip, H);
      if (p === '/chat/send') return this.send(b, H);
      if (p === '/chat/mod') return this.mod(b, H);
      if (p === '/chat/adm') { const admin = this.env.ADMIN_CODE; if (!(typeof admin === 'string' && admin.length >= 24 && await sameSecret(String(b.admin || ''), admin))) return json({ error: 'owner only' }, 403, H);
        if (b.act === 'list') { const S = this.ctx.storage, U = await S.list({ prefix: 'u:' }), B = await S.list({ prefix: 'b:' }), I = await S.list({ prefix: 'i:' }), all = await S.list({ prefix: 'm:' }), day = this.now() - 864e5;
          return json({ messages: (await this.recent()).slice(-60), mutes: [...U].filter(([, v]) => v.until > this.now()).map(([k, v]) => ({ name: k.slice(2), until: v.until })), bans: [...B.keys()].map(k => k.slice(2)), invites: [...I].map(([k, v]) => ({ code: k.slice(2), ...v })), total: all.size, day: [...all.values()].filter(m => (m.ts || m.t || 0) > day).length }, 200, H); }
        return this.modDo(b, H); }
      return json({ error: 'not found' }, 404, H);
    } catch (e) { return json({ error: 'server' }, 500, H); } }
  async recent() { const m = await this.ctx.storage.list({ prefix: 'm:', reverse: true, limit: PAGE }); return [...m.values()].reverse(); }
  async pass(token) { if (typeof token !== 'string' || token.length < 20) return null; const s = await this.ctx.storage.get('s:' + token);
    if (!s || s.exp < this.now()) return null; if (await this.ctx.storage.get('b:' + s.name.toLowerCase())) return null; return s; }
  async join(b, ip, H) { const S = this.ctx.storage, k = 'j:' + ip, tries = (await S.get(k)) || { n: 0, t: this.now() };
    if (tries.n >= 8 && this.now() - tries.t < 15 * 60e3) return json({ error: 'too many tries, wait 15 minutes' }, 429, H);
    const code = String(b.code || '').trim(), admin = this.env.ADMIN_CODE;
    const ownerCode = typeof admin === 'string' && admin.length >= 24 && await sameSecret(code, admin);
    /* v3.5.50 · Chris, Dec 1: the members' chatroom is for paid plans. A signed-in account on any paid plan (or a League Pass) posts without
       an invite code: the room asks the accounts object whether this sign-in is paid, and the pass runs no longer than the plan.
       v3.5.61 · Chris, Dec 6: "even if you sign up without a paid subscription you can use the regular chat" — any signed-in account
       posts, free ones too, and no invite code is ever needed; the owner's own account (signed in as TheDesk) joins as the owner, with
       the owner tools. A paid plan still caps nothing here; the VIP lounge below keeps its own Yearly-only door. */
    let paid = null;
    if (!ownerCode && b.acct && this.env.ACCT) { try { const r = await this.env.ACCT.get(this.env.ACCT.idFromName('members')).fetch(new Request('https://x/acct/paid', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: String(b.acct) }) }));
      const j = await r.json(); if (r.ok && j && j.name) paid = j; } catch (e) { /* the accounts didn't answer: an older invite code still works */ } }
    const owner = ownerCode || !!(paid && paid.owner === true); if (owner) paid = null;
    const name = owner ? 'TheDesk' : String(b.name || '').trim();
    if (!owner && !okName(name)) return json({ error: 'pick a name: 2–20 letters or numbers, nothing reserved or rude' }, 400, H);
    const inv = owner || paid || !code ? null : await S.get('i:' + code.toUpperCase());
    const bad = async () => { await S.put(k, { n: (this.now() - tries.t < 15 * 60e3 ? tries.n : 0) + 1, t: this.now() }); return json({ error: 'that invite code doesn’t work' }, 403, H); };
    if (!owner && !inv && !paid) { if (!code) return json({ error: b.acct ? 'your sign-in has run out: sign in again to post' : 'sign in (a free account works) to post' }, 403, H); return bad(); }
    if (!owner && await S.get('b:' + name.toLowerCase())) return json({ error: 'that name is banned' }, 403, H);
    /* v3.2 · a name belongs to the phone that claimed it: that phone holds a private key (only its hash is kept here), so someone else
       holding the same multi-use invite code can't take it over. Names from before keep working and lock on their next join. A member
       on a new phone asks TheDesk to free the name (Admin → Chat). Coming back under your own name never uses up an invite. */
    const taken = owner ? null : await S.get('n:' + name.toLowerCase()); const nk = String(b.nameKey || '').slice(0, 80);
    let mine = false;
    if (taken && taken.kh) { mine = !!nk && await sameSecret(await keyHash(nk), taken.kh); if (!mine) { await S.put(k, { n: (this.now() - tries.t < 15 * 60e3 ? tries.n : 0) + 1, t: this.now() }); return json({ error: 'that name belongs to another member — pick another (on a new phone? ask TheDesk to free it)' }, 409, H); } }
    else if (taken) { if (taken.code !== code.toUpperCase()) return json({ error: 'that name is taken' }, 409, H); mine = true; }
    if (!owner && !mine && inv && inv.used >= inv.uses) return bad();
    let nameKey = null;
    if (!owner) { if (!taken && inv) { inv.used++; await S.put('i:' + code.toUpperCase(), inv); }
      nameKey = taken && taken.kh ? nk : rid(24);
      await S.put('n:' + name.toLowerCase(), { code: inv ? code.toUpperCase() : '', at: this.now(), kh: taken && taken.kh ? taken.kh : await keyHash(nameKey) }); }
    await S.delete(k);
    const token = rid(32), exp = Math.min(this.now() + PASS_DAYS * 864e5, paid && paid.paid === true && +paid.until > this.now() ? +paid.until : Infinity); await S.put('s:' + token, { name, owner: !!owner, exp, ...(paid && paid.paid === true ? { paid: true } : {}), ...(paid && paid.paid === true && paid.year ? { yr: true } : {}) });
    return json({ token, name, owner: !!owner, exp, ...(nameKey ? { nameKey } : {}) }, 200, H); }
  async send(b, H) { const s = await this.pass(b.token); if (!s) return json({ error: 'join the chat first' }, 401, H);
    const mute = await this.ctx.storage.get('u:' + s.name.toLowerCase()); if (!s.owner && mute && mute.until > this.now()) return json({ error: 'you’re muted for now' }, 403, H);
    const text = clean(String(b.text || '').replace(/\s+/g, ' ').trim()).slice(0, MAX_TEXT); if (!text) return json({ error: 'say something' }, 400, H);
    if (!s.owner) { const r = (this.rate.get(s.name) || []).filter(t => this.now() - t < 60e3); if (r.length >= 12 || (r.length && this.now() - r[r.length - 1] < 2500)) return json({ error: 'slow down a little' }, 429, H); r.push(this.now()); this.rate.set(s.name, r); }
    const t = this.now(), id = t.toString(36).padStart(9, '0') + rid(4), m = { id, name: s.name, owner: s.owner, text, ts: t, ...(s.yr ? { yr: true } : {}) };
    await this.ctx.storage.put('m:' + id, m); this.cast({ type: 'msg', m }); await this.trim(); return json({ message: m }, 200, H); }
  async trim() { const all = await this.ctx.storage.list({ prefix: 'm:' }); if (all.size <= KEEP) return; const old = [...all.keys()].slice(0, all.size - KEEP); await this.ctx.storage.delete(old); }
  async mod(b, H) { const s = await this.pass(b.token); if (!s || !s.owner) return json({ error: 'owner only' }, 403, H); return this.modDo(b, H); }
  async modDo(b, H) { const S = this.ctx.storage, n = String(b.name || '').trim().toLowerCase();
    switch (b.act) {
      case 'del': { const k = 'm:' + String(b.id || ''); if (!(await S.get(k))) return json({ error: 'no such message' }, 404, H); await S.delete(k); this.cast({ type: 'del', id: b.id }); return json({ ok: true }, 200, H); }
      case 'mute': { if (!n) return json({ error: 'name' }, 400, H); const mins = Math.max(5, Math.min(7 * 1440, +b.mins || 60)); await S.put('u:' + n, { until: this.now() + mins * 60e3 }); return json({ ok: true, mins }, 200, H); }
      case 'ban': { if (!n) return json({ error: 'name' }, 400, H); await S.put('b:' + n, { at: this.now() }); return json({ ok: true }, 200, H); }
      case 'unban': { await S.delete('b:' + n); await S.delete('u:' + n); return json({ ok: true }, 200, H); }
      /* v3.2 · a member on a new phone: the name is freed, the next phone to join with it claims it */
      case 'free': { if (!n) return json({ error: 'name' }, 400, H); const had = !!(await S.get('n:' + n)); await S.delete('n:' + n); return json({ ok: true, had }, 200, H); }
      case 'invite': { const uses = Math.max(1, Math.min(500, +b.uses || 25)), code = 'DESK-' + rid(5).toUpperCase(); await S.put('i:' + code, { uses, used: 0, at: this.now() }); return json({ code, uses }, 200, H); }
      case 'uninvite': { await S.delete('i:' + String(b.code || '').toUpperCase()); return json({ ok: true }, 200, H); }
      case 'invites': { const L = await S.list({ prefix: 'i:' }); return json({ invites: [...L].map(([k, v]) => ({ code: k.slice(2), ...v })) }, 200, H); }
      default: return json({ error: 'unknown action' }, 400, H);
    } }
  /* ═══ v3.5.51 · THE VIP LOUNGE (Chris, Dec 1: "Yeah start all 6"; the Yearly plan already sells "the VIP lounge on Telegram and in the
     app"). Its own room (the ROOM object named "vip"), read and written only by Yearly accounts and the owner: no invite codes, no
     public history. A sign-in asks the accounts object whether it carries a live Yearly plan (/acct/year) and gets a lounge pass that
     runs no longer than the plan. The owner's posts can be pinned as Desk Drops (the five newest stay on top). Words only, never picks
     for sale. Routes under /chat/vip/: POST join { acct } · history { token } · send { token, text, pin } · pin/unpin/del { token, id } ·
     GET live?t=<pass> (a websocket that only listens). */
  async vipPass(token) { if (typeof token !== 'string' || token.length < 20) return null; const s = await this.ctx.storage.get('vs:' + token); return s && s.exp > this.now() ? s : null; }
  async vipPins() { const P = await this.ctx.storage.list({ prefix: 'p:', reverse: true, limit: VIP_PINS }); return [...P.values()]; }
  async vip(req, url, sub, H) { const S = this.ctx.storage;
    if (req.method === 'GET' && sub === '/live') { if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'websocket only' }, 426, H);
      if (!(await this.vipPass(String(url.searchParams.get('t') || '')))) return json({ error: 'the lounge is for Yearly members' }, 403, H);
      const pair = new WebSocketPair(); this.ctx.acceptWebSocket(pair[1]); return new Response(null, { status: 101, webSocket: pair[0] }); }
    if (req.method !== 'POST') return json({ error: 'not found' }, 404, H);
    let b; try { b = await req.json(); } catch (e) { return json({ error: 'body' }, 400, H); }
    if (sub === '/join') { if (!b.acct || !this.env.ACCT) return json({ error: 'sign in first' }, 401, H);
      let y = null; try { const r = await this.env.ACCT.get(this.env.ACCT.idFromName('members')).fetch(new Request('https://x/acct/year', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: String(b.acct) }) }));
        const j = await r.json(); if (r.ok && j) y = j; } catch (e) { return json({ error: 'the lounge can’t check your plan right now' }, 503, H); }
      if (!y || y.year !== true) return json({ error: 'the lounge is for Yearly members', year: false }, 403, H);
      const now = this.now(), token = rid(32), exp = Math.min(now + PASS_DAYS * 864e5, y.owner ? Infinity : +y.until || 0), name = y.owner ? 'TheDesk' : String(y.name || 'Member').slice(0, 20);
      if (!(exp > now)) return json({ error: 'the lounge is for Yearly members', year: false }, 403, H);
      await S.put('vs:' + token, { name, owner: !!y.owner, exp }); return json({ token, name, owner: !!y.owner, exp }, 200, H); }
    const s = await this.vipPass(b.token); if (!s) return json({ error: 'open the lounge again' }, 401, H);
    if (sub === '/history') return json({ messages: await this.recent(), pins: await this.vipPins(), me: { name: s.name, owner: s.owner } }, 200, H);
    if (sub === '/send') { const text = clean(String(b.text || '').replace(/\s+/g, ' ').trim()).slice(0, MAX_TEXT); if (!text) return json({ error: 'say something' }, 400, H);
      if (!s.owner) { const r = (this.rate.get(s.name) || []).filter(t => this.now() - t < 60e3); if (r.length >= 12 || (r.length && this.now() - r[r.length - 1] < 2500)) return json({ error: 'slow down a little' }, 429, H); r.push(this.now()); this.rate.set(s.name, r); }
      const t = this.now(), id = t.toString(36).padStart(9, '0') + rid(4), pin = !!(s.owner && b.pin), m = { id, name: s.name, owner: s.owner, yr: !s.owner, text, ts: t, ...(pin ? { pin: true } : {}) };
      await S.put('m:' + id, m); if (pin) { await S.put('p:' + id, m); const P = await S.list({ prefix: 'p:' }); if (P.size > VIP_PINS) await S.delete([...P.keys()].slice(0, P.size - VIP_PINS)); }
      this.cast({ type: 'msg', m }); if (pin) this.cast({ type: 'pins', pins: await this.vipPins() }); await this.trim(); return json({ message: m }, 200, H); }
    if (sub === '/unpin' || sub === '/del' || sub === '/pin') { if (!s.owner) return json({ error: 'owner only' }, 403, H); const id = String(b.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 30); if (!id) return json({ error: 'which one?' }, 400, H);
      if (sub === '/pin') { const m = await S.get('m:' + id); if (!m || !m.owner) return json({ error: 'only the desk’s own posts become Desk Drops' }, 400, H); m.pin = true; await S.put('m:' + id, m); await S.put('p:' + id, m);
        const P = await S.list({ prefix: 'p:' }); if (P.size > VIP_PINS) await S.delete([...P.keys()].slice(0, P.size - VIP_PINS)); this.cast({ type: 'pins', pins: await this.vipPins() }); return json({ ok: true, pins: await this.vipPins() }, 200, H); }
      await S.delete('p:' + id); if (sub === '/del') { await S.delete('m:' + id); this.cast({ type: 'del', id }); } else { const m = await S.get('m:' + id); if (m) { delete m.pin; await S.put('m:' + id, m); } }
      this.cast({ type: 'pins', pins: await this.vipPins() }); return json({ ok: true, pins: await this.vipPins() }, 200, H); }
    return json({ error: 'not found' }, 404, H); }
  cast(o) { const s = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) { try { ws.send(s); } catch (e) { } } }
  webSocketMessage(ws, msg) { if (msg === 'ping') try { ws.send('pong'); } catch (e) { } }   /* read-only: posting goes through /chat/send */
  webSocketClose(ws) { try { ws.close(); } catch (e) { } }
}


/* ═══ DESK DOLLARS (v3.0.22, Chris, Nov 15: "each signup gets $1000 of free novelty money… a badge of honor") ════════════════
   Play money only: never cashed out, never a prize. Every member starts with D$1,000 (members from before get theirs the first
   time they look). Bets are on the slate's own games (moneyline, spread, total), priced by the server from the public slate
   feed at the moment of the bet (spreads and totals at the book's price; -110 only when the feed has none), closed at start time. Parlay: one pick per game, any number of games. SGP: every game on it 2+ picks (one per market), priced as
   ddTicketDec says. No ticket pays more than 10,000x its stake. The server
   grades them itself from ESPN finals every 10 minutes; a game it can't find in 3 days is voided and the stake comes back.
   Bought D$ (the store, built but OFF until a lawyer signs off — or the owner's grant) is kept apart: it shows in its own color,
   and the leaderboard ranks EARNED D$ (balance minus everything bought), so nobody buys their way up the board. */
const FEED_URL = 'https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly-site/main/public/picks.json';
const DD_START = 1000, DD_LEGS = 100, DD_CAP = 10000, DD_SGP = 0.8, DD_JUICE = -110, SLATE_URL = 'https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly/feeds/slate.json';
const ESPN_PATH = { nfl: 'football/nfl', ncaaf: 'football/college-football', nba: 'basketball/nba', ncaab: 'basketball/mens-college-basketball', nhl: 'hockey/nhl', mlb: 'baseball/mlb' };
const ESPN_GROUP = { ncaaf: '&groups=80', ncaab: '&groups=50' };
export const ddDec = p => (p > 0 ? 1 + p / 100 : 1 + 100 / -p);
export const ddWallet = u => (u.dd ? u.dd : { bal: DD_START, bought: 0, w: 0, l: 0, p: 0, staked: 0, back: 0, at: 0 });
/* v3.5.62 · Dec 7, Chris: "Fix the record mismatch". The account panel and the leaderboard read the wallet's own counters (3-16, +190.3%),
   which only ever counted bets placed straight from the wallet, and took a stake the moment it went in; the public record counted every D$
   bet row (4-26, +91.6%), and My tickets counted the rows too. One record now, from the settled bet rows themselves, every context in it:
   the wallet, challenge runs, leagues and draft rooms (by: each one's own record). The panel, the leaderboard, the public record and
   My tickets all read this, so they can't drift apart. */
const DD_CTX = x => (x.run ? 'challenge' : x.lg ? 'league' : x.dr ? 'room' : 'wallet');
export function ddRecord(bets) { let w = 0, l = 0, p = 0, staked = 0, back = 0; const by = {};
  for (const x of bets || []) { if (!x || !x.status || x.status === 'open') continue; const c = by[DD_CTX(x)] || (by[DD_CTX(x)] = { w: 0, l: 0, p: 0 });
    if (x.status === 'won') { w++; c.w++; } else if (x.status === 'lost') { l++; c.l++; } else if (x.status === 'push') { p++; c.p++; }
    staked += +x.stake || 0; back += +x.back || 0; }
  staked = Math.round(staked * 100) / 100; back = Math.round(back * 100) / 100;
  return { w, l, p, staked, back, roi: staked ? Math.round(1000 * (back - staked) / staked) / 10 : null, by }; }
/* price one leg from the slate game: {mk:'ml'|'spread'|'total', side:'away'|'home'|'over'|'under'} */
export function ddPrice(g, mk, side) { const ln = g && g.ln; if (!ln) return null;
  if (ln.own) { const x = mk !== 'ml' ? 0 : side === 'away' ? ln.xA : side === 'home' ? ln.xH : 0; return x ? { price: side === 'away' ? ln.mlA : ln.mlH, x, line: null, pick: `${side === 'away' ? g.a.ab : g.h.ab} ML` } : null; }
  if (mk === 'ml') { const p = side === 'away' ? ln.mlA : side === 'home' ? ln.mlH : null; return Number.isFinite(p) && Math.abs(p) >= 100 ? { price: Math.round(p), line: null, pick: `${side === 'away' ? g.a.ab : g.h.ab} ML` } : null; }
  if (mk === 'spread') { if (!Number.isFinite(ln.line) || !ln.fav) return null; const team = side === 'away' ? g.a.ab : side === 'home' ? g.h.ab : null; if (!team) return null;
    const line = team === ln.fav ? -Math.abs(ln.line) : Math.abs(ln.line); const sp2 = side === 'home' ? ln.spH : ln.spA; return { price: Number.isFinite(sp2) ? sp2 : DD_JUICE, line, pick: `${team} ${line > 0 ? '+' : ''}${line}` }; }
  if (mk === 'total') { if (!Number.isFinite(ln.tot) || !['over', 'under'].includes(side)) return null; const tp = side === 'over' ? ln.ov : ln.un; return { price: Number.isFinite(tp) ? tp : DD_JUICE, line: ln.tot, pick: `${side === 'over' ? 'Over' : 'Under'} ${ln.tot}` }; }
  return null; }
/* v3.0.23 · how a ticket pays. Parlay: the legs multiply. SGP (each game 2+ picks): inside one game, a team's moneyline and its
   own spread are one bet (the favorite's spread implies its moneyline; the dog's moneyline implies its spread), and what's
   left pays 80% of the straight-parlay profit, since legs in one game move together. Games multiply with each other. */
export function ddTicketDec(legs, mode) { const G = new Map(); legs.forEach(l => { const a = G.get(l.k) || []; a.push(l); G.set(l.k, a); }); let dec = 1;
  for (const L of G.values()) { if (mode !== 'sgp' || L.length < 2) { dec *= L.reduce((x, l) => x * ddDec(l.price), 1); continue; }
    let eff = L.slice(); const ml = eff.find(l => l.mk === 'ml'), sp = eff.find(l => l.mk === 'spread');
    if (ml && sp && ml.side === sp.side) eff = eff.filter(l => l !== (sp.line < 0 ? ml : sp));
    const prod = eff.reduce((x, l) => x * ddDec(l.price), 1); dec *= eff.length > 1 ? 1 + (prod - 1) * DD_SGP : prod; }
  return Math.round(dec * 10000) / 10000; }
/* v3.0.24 · what a game can hold (Chris, Nov 15): moneyline + total, or spread + total — never moneyline and spread together.
   Hockey on a regular parlay: moneyline + total, or the puck line alone; on an SGP ticket hockey follows the normal rule.
   An SGP needs at least two picks in every game on it. Returns an error string, or '' when the ticket is fine. */
export function ddRules(legs, mode) { const G = new Map(); legs.forEach(l => { const a = G.get(l.k) || []; a.push(l); G.set(l.k, a); });
  for (const L of G.values()) { const mk = L.map(l => l.mk); if (new Set(mk).size !== mk.length) return 'one pick per market in a game';
    if (mk.includes('ml') && mk.includes('spread')) return 'moneyline and spread on the same game don’t go together — pair either one with the total';
    if (mode !== 'sgp' && L[0].sp === 'nhl' && mk.includes('spread') && mk.length > 1) return 'hockey on a parlay: moneyline + total, or the puck line alone (puck line + total takes an SGP)';
    if (mode === 'sgp' && L.length < 2) return 'an SGP needs at least two picks in every game on it'; }
  return ''; }
/* grade one leg against a final score: hit / miss / push */
export function ddGrade(leg, a, h) { if (!Number.isFinite(a) || !Number.isFinite(h)) return null;
  if (leg.mk === 'ml') { if (a === h) return 'push'; return (leg.side === 'home') === (h > a) ? 'hit' : 'miss'; }
  if (leg.mk === 'spread') { const m = (leg.side === 'home' ? h - a : a - h) + leg.line; return m === 0 ? 'push' : m > 0 ? 'hit' : 'miss'; }
  if (leg.mk === 'total') { const t = a + h; return t === leg.line ? 'push' : (leg.side === 'over') === (t > leg.line) ? 'hit' : 'miss'; }
  return null; }
/* settle a whole bet: any miss loses; pushes drop out of the odds; all pushed → stake back */
export function ddSettle(b) { const R = b.legs.map(l => l.res); if (R.includes('miss')) return { status: 'lost', back: 0 }; if (R.some(r => !r)) return null;
  const live = b.legs.filter(l => l.res === 'hit'); if (!live.length) return { status: 'push', back: b.stake };
  const dec = Math.min(DD_CAP, ddTicketDec(live, b.mode)); return { status: 'won', back: Math.round(b.stake * dec * 100) / 100 }; }

/* ═══ ACCOUNTS (v3.0.21, Chris, Nov 15: logins so app users can track their own tickets — "can't we just cloud it") ═══════════
   Everything stays on our Cloudflare: a username and a password, the password never stored, only a PBKDF2-SHA256 hash with its
   own salt (100,000 rounds). A sign-in gives a 90-day token. Each member keeps up to 300 tickets, 15 legs each.
   Routes (POST, JSON):
     /acct/signup  { name, pass, age21 }   → { token, name }      21+ confirmed, name 2–20 letters/numbers, password 8+
     /acct/login   { name, pass }          → { token, name }      8 misses from one address → wait 15 minutes
     /acct/me      { token }               → { name, since, tickets }
     /acct/save    { token, ticket }       → { ticket }           add or replace one ticket (by id)
     /acct/del     { token, id }           → { ok }
     /acct/logout  { token }               → { ok }
     /acct/close   { token, pass }         → { ok }               deletes the account, its tickets and every sign-in
   The tickets are the member's own; nothing here reads the desk's picks or methods. */
const ACCT_DAYS = 90, TIX_MAX = 300, LEGS_MAX = 15, PBKDF2_N = 100000;
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
async function passHash(pass, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pass)), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: PBKDF2_N }, k, 256)); }
const str = (v, n) => clean(String(v == null ? '' : v).replace(/[<>]/g, '').trim()).slice(0, n);
export function cleanTicket(t) { if (!t || typeof t !== 'object') return null; const id = String(t.id || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 32); if (!id) return null;
  const legs = (Array.isArray(t.legs) ? t.legs : []).slice(0, LEGS_MAX).map(l => ({ src: ['pick', 'prop', 'own'].includes(l && l.src) ? l.src : 'own', ref: str(l && l.ref, 120), sp: str(l && l.sp, 8),
    game: str(l && l.game, 24), pick: str(l && l.pick, 80), price: Number.isFinite(+(l && l.price)) && Math.abs(+l.price) >= 100 && Math.abs(+l.price) < 100000 ? Math.round(+l.price) : null,
    start: str(l && l.start, 30), res: ['hit', 'miss', 'push'].includes(l && l.res) ? l.res : null })).filter(l => l.pick);
  if (!legs.length) return null;
  return { id, ts: Number.isFinite(+t.ts) ? +t.ts : Date.now(), title: str(t.title, 40), stake: Number.isFinite(+t.stake) && +t.stake > 0 ? Math.min(100000, Math.round(+t.stake * 100) / 100) : null,
    odds: Number.isFinite(+t.odds) && Math.abs(+t.odds) >= 100 ? Math.round(+t.odds) : null, legs }; }
/* ═══ CHALLENGES + LEAGUES (v3.1.0, Chris, Nov 15: "evolve them both to the 10th power") ════════════════════════════════════
   CHALLENGES · 1,000 of them (chat/chal-lib.mjs: 3/7/14/30 days, five tiers, twelve leg rules, every sport, the machine's routes).
   Starting one opens a run with its own bankroll, bought from the wallet since v3.5.14 (see LG_FEE below). Every bet from a run is a normal server-priced,
   server-graded D$ bet that must obey the challenge's rule and sport. Six checkpoints pay XP on the way up; reaching the goal pays
   the challenge's XP and its D$ prize into the wallet. Busted under D$1 with nothing open; expired when time's up. Three live runs
   at a time, one per challenge.
   LEAGUES · run by the desk: the owner opens a league (name, dates, bankroll, prizes, sports, entry fee). Members join while it's open, get the
   league's own bankroll, and bet it during the league's dates. Ranked by bankroll. When it ends and its bets settle, the podium is
   paid in D$ and XP. Opening leagues to members is one switch (env LG_OPEN = "yes") once the desk says so.
   D$ is play money: prizes are D$, never cash and never exchangeable.
   Routes: GET /acct/chal · POST /acct/chal/join {token,id,route?} · /acct/chal/quit {token,rid} · /acct/chal/route {token,rid,route}
           GET /acct/lgs · GET /acct/lgs/one?id= · POST /acct/lgs/create {token,…} (owner) · /acct/lgs/join {token,id} · /acct/lgs/cancel (owner) */
const RUNS_MAX = 3, LGS_PODIUM_XP = [600, 350, 200], LGS_PLAY_XP = 50, CP_XP = 0.06;
/* v3.5.14 · Nov 23, Chris: "I do want challenge money to come from the players wallet and also to sign up for leagues there should be a
   signup fee (D$25 for starters)". A run's bankroll is bought from the wallet (the challenge's start), and whatever the run holds when
   it ends — finished, out of time, busted or quit — goes back to the wallet (the prize on top for finishing). Joining a league costs
   its entry fee from the wallet (D$25 unless the league sets another), refunded if the desk cancels it. Runs started before this
   (free) end the old way. */
const LG_FEE = 25;
const r2 = n => Math.round(n * 100) / 100;
export const lgStatus = (g, now) => g.cancelled ? 'cancelled' : g.paid ? 'final' : now < g.starts ? 'open' : now < g.ends ? 'live' : 'settling';
export const lgRank = E => E.slice().sort((a, b) => b.bal - a.bal || b.w - a.w || a.joined - b.joined);
export class Accounts {
  constructor(ctx, env, deps = {}) { this.ctx = ctx; this.env = env; this.now = deps.now || (() => Date.now()); this.fetchFn = deps.fetch || null; }
  /* v94 · THE CHARACTER OF THE DAY. Chris, Nov 29: "The character of the day's picks are free for subscribers who sign up". The autopilot hands
     over its picks (signed like the pulse: an HMAC of the owner code, never the code); anyone signed in reads them at /acct/cotd. The public
     page keeps them sealed until 30 minutes before each game, like every pick. */
  /* v95 · BACK A CHARACTER (chat/bank-lib.mjs). The autopilot hands over every character's official game picks for the day (signed like the
     pulse); each character's book stakes them; a paid member puts D$1,000 behind a character and it rides that book from the next day it
     hasn't started yet. Pulling out pays the book's value back to the wallet, but not while a bet of today's is on the table. */
  bankDay0() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(this.now() - 5 * 36e5)); }
  async bankPut(req, b, H) { const code = this.env.ADMIN_CODE, k = String(req.headers.get('x-push-key') || ''); if (!code || !k || !(await keySame(k, await pushKeyOf(code)))) return json({ error: 'owner only' }, 403, H);
    const d = String(b.d || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Array.isArray(b.chars)) return json({ error: 'bad' }, 400, H); const S = this.ctx.storage; let n = 0;
    const t = (x, m) => String(x == null ? '' : x).slice(0, m), f = x => (x == null || x === '' || !isFinite(+x) ? null : +x);
    for (const c of b.chars.slice(0, 40)) { const v = t(c && c.v, 40); if (!v || !Array.isArray(c.picks)) continue;
      const picks = c.picks.slice(0, 20).map(x => ({ sp: t(x && x.sp, 8), game: t(x && x.game, 24), pick: t(x && x.pick, 80), price: f(x && x.price), p: f(x && x.p), start: t(x && x.start, 24), hit: x && x.hit === true ? true : x && x.hit === false ? false : null, push: !!(x && x.push) })).filter(x => x.pick);
      const B = bankDay(await S.get('bank:' + v), v, d, picks); B.name = t(c.name, 40) || B.name || v; await S.put('bank:' + v, B); n++; }
    return json({ ok: true, n }, 200, H); }
  async bank(s, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const now = this.now(), member = !!u.owner || (u.vip || 0) > now, d = this.bankDay0();
    const books = [...(await S.list({ prefix: 'bank:' })).values()].filter(B => B && B.v);
    const mine = (u.bk || []).map(x => { const B = books.find(y => y.v === x.v); const D = B && (B.days || []).find(y => y.d === d); return { ...x, value: B ? valueOf(x, B) : x.amt, started: !!(B && (B.days || []).some(y => y.d >= x.d0)), onTable: !!(D && (D.bets || []).some(y => !y.res && (Date.parse(y.start || '') || Infinity) <= now)) }; });
    return json({ d, member, amt: BANK_AMT, wallet: ddWallet(u).bal, chars: books.map(B => ({ ...bankView(B, d, now, member), name: B.name || B.v })), mine }, 200, H); }
  async bankBack(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const now = this.now();
    if (!u.owner && !((u.vip || 0) > now)) return json({ error: 'Backing a character is for members' }, 403, H);
    const v = String(b.v || '').slice(0, 40), B = await S.get('bank:' + v); if (!B) return json({ error: 'That character has no book yet' }, 404, H);
    const L = u.bk || []; if (L.some(x => x.v === v)) return json({ error: 'You’re already backing it' }, 409, H); if (L.length >= BANK_MAX_BACKS) return json({ error: `You can back ${BANK_MAX_BACKS} characters at once` }, 409, H);
    const W = ddWallet(u); if (W.bal < BANK_AMT) return json({ error: `You need D$${BANK_AMT.toLocaleString('en-US')} in your wallet` }, 409, H);
    /* it joins at the open of the first day none of whose bets has started: today if nothing's off yet, otherwise tomorrow */
    const d = this.bankDay0(), D = (B.days || []).find(y => y.d === d), late = !!(D && (D.bets || []).some(y => y.res || (Date.parse(y.start || '') || Infinity) <= now));
    const n = new Date(d + 'T12:00:00Z'); n.setUTCDate(n.getUTCDate() + 1); const d0 = late ? n.toISOString().slice(0, 10) : d;
    W.bal = r2(W.bal - BANK_AMT); W.bk = r2((+W.bk || 0) + BANK_AMT); u.dd = W; u.bk = [...L, { v, amt: BANK_AMT, d0, at: now }]; await S.put('u:' + s.key, u); this._bd = null;
    return json({ ok: true, v, d0, wallet: W.bal }, 200, H); }
  async bankPull(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const now = this.now();
    const v = String(b.v || '').slice(0, 40), L = u.bk || [], x = L.find(y => y.v === v); if (!x) return json({ error: 'You’re not backing it' }, 404, H);
    const B = await S.get('bank:' + v), d = this.bankDay0(), D = B && (B.days || []).find(y => y.d === d);
    if (D && (D.bets || []).some(y => !y.res && (Date.parse(y.start || '') || Infinity) <= now)) return json({ error: 'Its bets are on the table: pull out once today’s games are graded' }, 409, H);
    const val = B ? valueOf(x, B) : x.amt, W = ddWallet(u); W.bal = r2(W.bal + val); W.bk = r2(Math.max(0, (+W.bk || 0) - x.amt)); u.dd = W; u.bk = L.filter(y => y.v !== v);
    u.bkh = [{ v, amt: x.amt, value: val, d0: x.d0, out: now }, ...(u.bkh || [])].slice(0, 20); await S.put('u:' + s.key, u); this._bd = null;
    return json({ ok: true, v, value: val, wallet: W.bal }, 200, H); }
  async cotdPut(req, b, H) { const code = this.env.ADMIN_CODE, k = String(req.headers.get('x-push-key') || ''); if (!code || !k || !(await keySame(k, await pushKeyOf(code)))) return json({ error: 'owner only' }, 403, H);
    const d = String(b.d || ''), v = String(b.v || '').slice(0, 40); if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !v || !Array.isArray(b.picks)) return json({ error: 'bad' }, 400, H);
    const t = (x, n) => String(x == null ? '' : x).slice(0, n), f = x => (x == null || x === '' || !isFinite(+x) ? null : +x);
    const picks = b.picks.slice(0, 12).map(x => ({ sp: t(x && x.sp, 8), game: t(x && x.game, 24), pick: t(x && x.pick, 80), price: f(x && x.price), p: f(x && x.p), start: t(x && x.start, 24) })).filter(x => x.pick);
    await this.ctx.storage.put('cotd', { d, v, name: t(b.name, 40), picks, at: this.now() }); return json({ ok: true, n: picks.length }, 200, H); }
  async fetch(req) { const url = new URL(req.url), p = url.pathname, H = cors(req, this.env);
    try { if (req.method === 'GET' && p === '/acct/board') return this.board(H);
      if (req.method === 'GET' && p === '/acct/chal') return this.chalBoard(H);
      if (req.method === 'GET' && p === '/acct/lgs') return this.lgsList(H);
      if (req.method === 'GET' && p === '/acct/lgs/one') return this.lgsOne(String(url.searchParams.get('id') || ''), H);
      if (req.method === 'GET' && p === '/acct/u') return this.profile(String(url.searchParams.get('name') || ''), H);
      if (req.method === 'GET' && p === '/acct/gw') return json(gwPublic(await this.ctx.storage.get('gw'), this.now()), 200, H);   /* v3.5.106 · the Monthly Drop */
      if (req.method === 'GET' && p === '/acct/past') return this.past(url.searchParams, H);   /* Dec 31 · finished games' predictions */
      if (req.method === 'GET' && p === '/acct/dr') return this.drList(H);
      if (req.method === 'GET' && p === '/acct/dr/one') return this.drOne(String(url.searchParams.get('id') || ''), H);
      if (req.method !== 'POST') return json({ error: 'not found' }, 404, H);
      const ip = req.headers.get('cf-connecting-ip') || 'unknown'; let b; try { b = await req.json(); } catch (e) { return json({ error: 'body' }, 400, H); }
      if (p === '/acct/board') return this.board(H);
      if (p === '/acct/signup') return this.signup(b, ip, H);
      if (p === '/acct/login') return this.login(b, ip, H);
      if (p === '/acct/cotd/put') return this.cotdPut(req, b, H);
      if (p === '/acct/bank/put') return this.bankPut(req, b, H);
      if (p === '/acct/card/put') return this.cardPut(req, b, H);   /* v3.5.50 · the members' card, from the autopilot */
      if (p === '/acct/card/own') return this.cardOwn(b, H);   /* v3.5.54 · the members' card, straight from the machine */
      if (p === '/acct/card/founder') return this.cardFounder(b, H);   /* v3.5.141 · the LongShots by themselves */
      const s = await this.pass(b.token); if (!s) return json({ error: 'sign in first' }, 401, H);
      if (p === '/acct/me') return this.me(s, H);
      if (p === '/acct/gw') return this.gwMine(s, H);
      if (p === '/acct/gw/enter') return this.gwIn(s, b, H);
      if (p === '/acct/gw/admin') return s.owner ? this.gwAdmin(s, b, H) : json({ error: 'owner only' }, 403, H);
      if (p === '/acct/vip/claim') return this.vipClaim(s, b, H);
      if (p === '/acct/card') return this.card(s, H);
      if (p === '/acct/day') return this.day(s, b, H);   /* Dec 25 · a finished day's calls, for the app's Finals */
      if (p === '/acct/paid') { const u = await this.ctx.storage.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const A = accessOf(u, this.now()); return json({ paid: A.paid, year: A.year, until: u.owner ? 0 : paidOf(u), name: u.name, ...(u.owner ? { owner: true } : {}) }, 200, H); }
      if (p === '/acct/year') { const u = await this.ctx.storage.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const A = accessOf(u, this.now()); return json({ year: A.year, owner: !!u.owner, until: u.owner ? 0 : yearOf(u), name: u.name }, 200, H); }   /* v3.5.51 · the VIP lounge's door */
      if (p === '/acct/vip/seat') return this.vipSeat(s, H);
      if (p === '/acct/cotd') { const o = await this.ctx.storage.get('cotd'); await this.cotdSeen(s.key); return json(String(this.env.PAUSED || '') === '1' || !o ? { none: true } : o, 200, H); }
      if (p === '/acct/bank') return this.bank(s, H);
      if (p === '/acct/bank/back') return this.bankBack(s, b, H);
      if (p === '/acct/bank/pull') return this.bankPull(s, b, H);
      if (p === '/acct/pub') { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); u.pub = b.on === true; u.pubOpen = u.pub && b.open === true; await S.put('u:' + s.key, u); return json({ pub: u.pub, open: u.pubOpen }, 200, H); }
      if (p === '/acct/inbox/send') return this.inboxSend(s, b, H);
      if (p === '/acct/inbox/read') { const S = this.ctx.storage, t = await S.get('ib:' + s.key); if (t) { t.uread = 0; await S.put('ib:' + s.key, t); } return json({ ok: true }, 200, H); }
      if (p === '/acct/admin') return s.owner ? this.admin(s, b, H) : json({ error: 'owner only' }, 403, H);
      if (p === '/acct/bet') return this.bet(s, b, H);
      if (p === '/acct/buy') return this.env.STORE_ON === 'yes' ? json({ error: 'checkout isn’t connected yet' }, 501, H) : json({ error: 'D$ can’t be bought' }, 403, H);
      if (p === '/acct/grant') return this.grant(s, b, H);
      if (p === '/acct/chal/join') return this.chalJoin(s, b, H);
      if (p === '/acct/chal/quit') return this.chalQuit(s, b, H);
      if (p === '/acct/chal/route') return this.chalRoute(s, b, H);
      if (p === '/acct/lgs/create') return this.lgsCreate(s, b, H);
      if (p === '/acct/lgs/join') return this.lgsJoin(s, b, H);
      if (p === '/acct/lgs/cancel') return this.lgsCancel(s, b, H);
      if (p === '/acct/dr/create') return this.drCreate(s, b, H);
      if (p === '/acct/dr/join') return this.drJoin(s, b, H);
      if (p === '/acct/dr/leave') return this.drLeave(s, b, H);
      if (p === '/acct/dr/pick') return this.drPick(s, b, H);
      if (p === '/acct/dr/auto') return this.drAutoSet(s, b, H);
      if (p === '/acct/save') return this.save(s, b, H);
      if (p === '/acct/del') { await this.ctx.storage.delete('t:' + s.key + ':' + String(b.id || '')); return json({ ok: true }, 200, H); }
      if (p === '/acct/close') { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (u && u.owner) return json({ error: 'the owner account stays' }, 400, H); if (!u || !(await sameSecret(await passHash(String(b.pass || ''), u.salt), u.hash))) return json({ error: 'that password doesn’t match' }, 403, H);
        for (const pre of ['t:', 'b:', 'o:', 'c:', 'r:']) { const L = await S.list({ prefix: pre + s.key + ':' }); if (L.size) await S.delete([...L.keys()]); }
        { const E = await S.list({ prefix: 'e:' }); const mine = [...E.keys()].filter(k => k.endsWith(':' + s.key)); if (mine.length) await S.delete(mine); }
        { const E = await S.list({ prefix: 're:' }); const mine = [...E.keys()].filter(k => k.endsWith(':' + s.key)); if (mine.length) await S.delete(mine); }   /* draft-room bankrolls too */
        await S.delete(['u:' + s.key, 'ib:' + s.key]); return json({ ok: true }, 200, H); }
      if (p === '/acct/logout') { await this.ctx.storage.delete('s:' + b.token); return json({ ok: true }, 200, H); }
      return json({ error: 'not found' }, 404, H);
    } catch (e) { return json({ error: 'server' }, 500, H); } }
  async pass(token) { if (typeof token !== 'string' || token.length < 20) return null; const s = await this.ctx.storage.get('s:' + token); if (!s || s.exp < this.now()) return null;
    if (!s.owner && await this.ctx.storage.get('X:' + s.key)) return null; /* suspended by the desk */
    /* stays signed in while they use it: any visit inside the last 60 days of the pass renews it to a full 90 */
    if (s.exp - this.now() < 60 * 864e5) { s.exp = this.now() + ACCT_DAYS * 864e5; await this.ctx.storage.put('s:' + token, s); } return s; }
  async tooMany(ip) { const t = await this.ctx.storage.get('j:' + ip); return t && t.n >= 8 && this.now() - t.t < 15 * 60e3; }
  async miss(ip) { const S = this.ctx.storage, t = (await S.get('j:' + ip)) || { n: 0, t: this.now() }; await S.put('j:' + ip, { n: (this.now() - t.t < 15 * 60e3 ? t.n : 0) + 1, t: this.now() }); }
  async issue(name, H, owner) { const token = rid(32), exp = this.now() + ACCT_DAYS * 864e5; await this.ctx.storage.put('s:' + token, { name, key: name.toLowerCase(), exp, owner: !!owner }); return json({ token, name, exp, owner: !!owner }, 200, H); }
  async signup(b, ip, H) { if (await this.tooMany(ip)) return json({ error: 'too many tries, wait 15 minutes' }, 429, H);
    const name = String(b.name || '').trim(), pass = String(b.pass || '');
    if (b.age21 !== true) return json({ error: 'TheDesk is for 21 and over' }, 400, H);
    if (!okName(name)) return json({ error: 'pick a username: 2–20 letters or numbers, nothing reserved or rude' }, 400, H);
    if (pass.length < 8 || pass.length > 200) return json({ error: 'use a password of 8 or more characters' }, 400, H);
    const S = this.ctx.storage, k = 'u:' + name.toLowerCase(); if (await S.get(k)) { await this.miss(ip); return json({ error: 'that username is taken' }, 409, H); }
    /* v3.2 · every account starts with D$1,000: at most 10 new ones from one connection a day (a phone network shares addresses, so not fewer) */
    const sk = 'su:' + ip, su = (await S.get(sk)) || { n: 0, t: this.now() }; const fresh = this.now() - su.t < 864e5;
    if (fresh && su.n >= 10) return json({ error: 'too many new accounts from this connection today — try again tomorrow' }, 429, H);
    await S.put(sk, { n: (fresh ? su.n : 0) + 1, t: fresh ? su.t : this.now() });
    const salt = rid(16), src = srcTag(b.src); await S.put(k, { name, salt, hash: await passHash(pass, salt), at: this.now(), age21: true, dd: { ...ddWallet({}), at: this.now() }, ...(src ? { src } : {}) }); this._bd = null; return this.issue(name, H); }
  async login(b, ip, H) { if (await this.tooMany(ip)) return json({ error: 'too many tries, wait 15 minutes' }, 429, H);
    const name = String(b.name || '').trim();
    /* the owner: "TheDesk" + the owner code (the chat's), no sign-up — the account is made the first time */
    if (name.toLowerCase() === 'thedesk') { const admin = this.env.ADMIN_CODE; if (!(typeof admin === 'string' && admin.length >= 24 && await sameSecret(String(b.pass || ''), admin))) { await this.miss(ip); return json({ error: 'that username and password don’t match' }, 403, H); }
      const S = this.ctx.storage; let o = await S.get('u:thedesk'); if (!o) { o = { name: 'TheDesk', owner: true, at: this.now(), age21: true, dd: { ...ddWallet({}), at: this.now() } }; await S.put('u:thedesk', o); this._bd = null; }
      await S.delete('j:' + ip); return this.issue('TheDesk', H, true); }
    const u = await this.ctx.storage.get('u:' + name.toLowerCase());
    if (u && await this.ctx.storage.get('X:' + u.name.toLowerCase())) return json({ error: 'this account is suspended — message the desk on Telegram' }, 403, H);
    const ok = u && !u.owner && await sameSecret(await passHash(String(b.pass || ''), u.salt), u.hash);
    if (!ok) { await this.miss(ip); return json({ error: 'that username and password don’t match' }, 403, H); }
    await this.ctx.storage.delete('j:' + ip); return this.issue(u.name, H); }
  async me(s, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H);
    if (!u.dd) { u.dd = ddWallet(u); u.dd.at = this.now(); await S.put('u:' + s.key, u); }
    const L = await S.list({ prefix: 't:' + s.key + ':' }); const B = await S.list({ prefix: 'b:' + s.key + ':' });
    if (this.now() - (u.seen || 0) > 5 * 60e3) { u.seen = this.now(); u.visits = (u.visits || 0) + 1; await S.put('u:' + s.key, u); }
    if (this.env.WHOP_API_KEY && whopDue(u, this.now())) await this.whopLook(s.key, u);
    const C = await S.list({ prefix: 'c:' + s.key + ':' }), lg = [], ib = await S.get('ib:' + s.key), cfg = (await S.get('cfg')) || {};
    for (const lid of (u.lgs || [])) { const g = await S.get('G:' + lid), e = await S.get('e:' + lid + ':' + s.key); if (g && e) lg.push({ lid, name: g.name, status: lgStatus(g, this.now()), bal: e.bal, start: e.start, open: e.open || 0, starts: g.starts, ends: g.ends, sports: g.sports || null }); }
    const wv = w => ({ st: w.st, until: w.until, end: w.end, cancel: !!w.cancel, k4: w.k4, plan: w.plan || 'month', sp: w.sp || null, label: w.label || 'VIP' });
    return json({ name: s.name, owner: !!u.owner, member: !!u.owner || (u.vip || 0) > this.now(), vip: u.vip || 0, whop: u.whop ? wv(u.whop) : null, whops: whList(u).map(wv), access: accessOf(u, this.now()), checkout: !!this.env.WHOP_API_KEY, since: u.at, wallet: u.dd, store: this.env.STORE_ON === 'yes', tickets: [...L.values()].sort((a, b) => b.ts - a.ts), bets: [...B.values()].sort((a, b) => b.ts - a.ts).slice(0, 100), rec: ddRecord([...B.values()]),
      drafts: await this.drMine(s.key, u), runs: [...C.values()].sort((a, b) => b.ts - a.ts).slice(0, 40), xp: u.xp || 0, rank: rankOf(u.xp || 0), trophies: u.tr || {}, xplog: (u.xpl || []).slice(-20).reverse(), leagues: lg, pub: !!u.pub, pubOpen: !!u.pubOpen, cap: !!u.cap, lgOpen: this.env.LG_OPEN === 'yes' || !!cfg.lgOpen || !!u.owner, inbox: ib ? { msgs: ib.msgs.slice(-50), unread: ib.uread || 0 } : { msgs: [], unread: 0 }, seat: u.seat && u.seat.exp > this.now() ? { link: u.seat.link, exp: u.seat.exp } : null, seatAsk: u.seatAsk || 0 }, 200, H); }
  /* v3.5.47 · WHOP CHECKOUT (chat/whop-lib.mjs). Chris, Nov 30: "Buying on Whop should unlock VIP and Back a Character in the app
     automatically, until renewal, with the purchase checked against Whop on our side." The member pastes the license key from their orders on
     Whop; Whop's API answers for it (never the app); one membership unlocks one account; 8 misses an hour and it waits. u.vip stays the
     one date everything reads: the larger of the desk's own grant (u.vipHand) and what Whop says was paid for. */
  async vipClaim(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key), now = this.now(); if (!u) return json({ error: 'sign in first' }, 401, H);
    if (!this.env.WHOP_API_KEY) return json({ error: 'Checkout isn’t connected yet. Message the desk and we’ll switch you on by hand.' }, 503, H);
    const key = String(b.key || '').trim(); if (!keyOk(key)) return json({ error: 'That doesn’t look like a Whop key. Copy the license key from your orders on Whop: it starts with WHOP-.' }, 400, H);
    const tk = 'wt:' + s.key, T = (await S.get(tk)) || { n: 0, t: now }; if (now - T.t > 36e5) { T.n = 0; T.t = now; }
    if (T.n >= 8) return json({ error: 'Too many tries. Wait an hour, or message the desk.' }, 429, H);
    const miss = async (st, error) => { T.n++; await S.put(tk, T); return json({ error }, st, H); };
    const r = await whopFetch(key, this.env, this.fetchFn);
    if (r.status === 404) return miss(404, 'Whop doesn’t know that key. Copy it again from your orders on Whop (it starts with WHOP-).');
    if (!r.ok) return json({ error: 'Couldn’t check it with Whop just now. Try again in a minute.' }, 502, H);
    const prev = whList(u).find(w => w.id === (r.m && r.m.id)), M = whopRead(r.m, now, this.env.WHOP_PRODUCT_ID, prev && prev.start);
    if (M.why === 'product') return miss(403, 'That key is for a different product on Whop, not a TheDesk plan.');
    if (M.why === 'bad') return json({ error: 'Couldn’t check it with Whop just now. Try again in a minute.' }, 502, H);
    if (!M.ok) return json({ error: M.why === 'ended' ? 'That membership has ended on Whop.' : `That membership is ${M.st || 'not active'} on Whop.` }, 402, H);
    const bk = 'whop:' + M.id, held = await S.get(bk); if (held && held !== s.key) return json({ error: 'That membership already unlocked another account. Message the desk if that’s wrong.' }, 409, H);
    if (u.vipHand == null) u.vipHand = u.vip || 0;   /* time the desk gave by hand is kept */
    /* v3.5.50 · an account keeps every plan it claims (a monthly and a league pass, two league passes): a new key adds, the same key refreshes */
    u.wh = [...whList(u).filter(w => w.id !== M.id), whopKeep(M, key, prev, now)]; whopSync(u); if (!u.vipAt) u.vipAt = now;
    await S.put(bk, s.key); await S.put('u:' + s.key, u); await S.delete(tk); this._bd = null;
    return json({ ok: true, until: M.plan === 'league' || M.plan === 'pass' ? M.until : u.vip, st: M.st, cancel: M.cancel, plan: M.plan, sp: M.sp, label: M.label }, 200, H); }
  async whopLook(key, u) { const now = this.now(), L = whList(u).map(w => ({ ...w }));
    for (let i = 0; i < L.length; i++) { const w = L[i]; if (!whopDueOne(w, now)) continue; const r = await whopFetch(w.id, this.env, this.fetchFn); w.chk = now;
      if (r.ok) { const M = whopRead(r.m, now, this.env.WHOP_PRODUCT_ID, w.start); if (M.id === w.id && M.why !== 'product' && M.why !== 'bad') L[i] = whopKeep(M, '', w, now); }
      else if (r.status === 404) L[i] = { ...w, st: 'expired', until: 0 }; }
    u.wh = L; whopSync(u); await this.ctx.storage.put('u:' + key, u); }
  /* v3.5.50 · THE MEMBERS' CARD (chat/card-lib.mjs): the autopilot hands it over signed like the pulse; a member reads their plan's part */
  async cardPut(req, b, H) { const code = this.env.ADMIN_CODE, k = String(req.headers.get('x-push-key') || ''); if (!code || !k || !(await keySame(k, await pushKeyOf(code)))) return json({ error: 'owner only' }, 403, H);
    if (b.past && !b.card) { const kept = await this.dayKeep(b.past.board, String(b.past.until || '')); return json({ ok: true, kept, days: (await this.days()).slice(-7) }, 200, H); }   /* yesterday's board from the autopilot, for a day this server never kept */
    return this.cardStore(b, 'worker', H); }
  /* v3.5.54 · Dec 5, Chris: "I'm on my founder profile but games are locked for me … I need a permanent fix". The card used to reach
     this server only one way: phone → GitHub (the encrypted hand-off) → a GitHub Actions run → here. Any one link failing (a hand-off
     that didn't go through, GitHub's schedule sitting for hours, no run after the morning lock) left every member, the founder too,
     on the sealed public page. The machine now hands the card straight here the moment it publishes, signed in as the owner (the
     owner's account) or with the GitHub key that publishes the site (checked against GitHub: it must be able to write the site's repo). */
  async cardOwn(b, H) { if (!(await this.machineOk(b))) return json({ error: 'owner only' }, 403, H);
    return this.cardStore(b, 'machine', H); }
  async machineOk(b) { let ok = false;
    if (b.token) { const s = await this.pass(b.token); if (s && s.owner) { const u = await this.ctx.storage.get('u:' + s.key); ok = !!(u && u.owner); } }
    if (!ok && b.gh) ok = await ghWriter(String(b.gh), this.env, this.now());
    return ok; }
  /* v3.5.141 · Dec 30, Chris: pasted tickets "didn't go to the app". A LongShot rode the whole members' card, 1.2 MB on cellular for 7 KB
     of tickets. The machine can now hand over the LongShots alone, onto the card this server already holds for that day. No card for the
     day yet, or another day's: it says so and the machine sends the whole card. The newer list still wins (founder.at, as in cardStore). */
  async cardFounder(b, H) { if (!(await this.machineOk(b))) return json({ error: 'owner only' }, 403, H);
    const f = b.founder, d = String(b.d || ''); if (!f || typeof f !== 'object' || !Array.isArray(f.tix) || !(+f.at > 0) || JSON.stringify(f).length > 300e3) return json({ error: 'bad' }, 400, H);
    const S = this.ctx.storage, meta = await S.get('card:meta'); if (!meta || meta.d !== d) return json({ error: 'card', need: 'card', d: meta ? meta.d : null }, 409, H);
    const old = await S.get('card:founder'); if (old && (+old.at || 0) > +f.at) return json({ ok: true, d, n: (old.tix || []).length, founderKept: true }, 200, H);
    await S.put('card:founder', f); await S.put('card:meta', { ...meta, at: Math.max(this.now(), (+meta.at || 0) + 1) }); this._card = null; return json({ ok: true, d, n: f.tix.length }, 200, H); }
  async cardStore(b, by, H) { const c = cardClean(b); if (!c) return json({ error: 'bad' }, 400, H); const S = this.ctx.storage, at = this.now(), meta = await S.get('card:meta');
    /* never put an older day's card over a newer one (a late GitHub run after the phone's direct hand-off) */
    if (meta && meta.d > c.d) return json({ ok: true, d: meta.d, kept: true }, 200, H);
    /* v3.5.85 · Dec 14, Chris: 6 open LongShots on the machine, 5 on the app. The machine sends its LongShots straight here the moment
       one is pasted, and the autopilot re-sends the whole card every few minutes from the copy it was handed earlier. Last write won,
       so an older LongShot list could come back over the newer one. The machine stamps each list (founder.at); on the same card day
       the newer list stays, whoever writes last. A new day starts clean. */
    let founderKept = false; if (meta && meta.d < c.d) { try { await this.dayKeep(await S.get('card:board'), c.d, true); } catch (e) { console.log('day kept', String(e && e.message || e).slice(0, 80)); } }   /* the day that's done, before the new card goes over it (and never in the new card's way) */
    if (meta && meta.d === c.d) { const old = await S.get('card:founder'), oa = +(old && old.at) || 0, na = +(c.founder && c.founder.at) || 0;
      if (old && oa > na) { c.founder = old; founderKept = true; }
      /* v3.5.101b · Dec 24, Chris: "Why is there never any games in the this weeks lane leaders". The autopilot re-sends the card it was
         handed earlier, and that copy can be a board built before the machine had its lane leaders and proven pairs (board.bx). On
         the same card day a board without bx keeps the last bx this server was given for that board day. */
      if (c.board && !c.board.bx) { const ob = await S.get('card:board'); if (ob && ob.bx && ob.d === c.board.d) c.board = { ...c.board, bx: ob.bx }; } }
    if (c.board) { try { await this.preKeep(c.board, meta); } catch (e) { console.log('pre kept', String(e && e.message || e).slice(0, 80)); } }
    for (const x of CARD_KEYS) { if (c[x] != null) await S.put('card:' + x, c[x]); else await S.delete('card:' + x); }
    await S.put('card:meta', { d: c.d, at, by, sig: String(b.sig || '').slice(0, 80) }); this._card = null; return json({ ok: true, d: c.d, ...(founderKept ? { founderKept } : {}), days: (await this.days()).slice(-7) }, 200, H); }
  /* Dec 31 · the finals each character had called when a game started, by day. A card handed in later can't change one: what the app shows
     after a game (/acct/past) is what was called before it. A day already running when this began takes the card it had. */
  async preKeep(board, meta) { const S = this.ctx.storage, now = this.now(), by = {}, k = g => g.sp + '|' + g.game; for (const g of board.games || []) if (g && g.sc && Number.isFinite(Date.parse(g.start || ''))) (by[g.day || board.d] = by[g.day || board.d] || []).push(g);
    for (const [d, L] of Object.entries(by)) { const was = await S.get('pre:' + d), P = { ...was }, on = g => now >= Date.parse(g.start); let old = null; if (!was && meta && L.some(on)) old = await S.get('card:board');
      for (const g of L) { if (!on(g)) P[k(g)] = g.sc; else if (old && !P[k(g)]) { const o = (old.games || []).find(x => x && k(x) === k(g) && (x.day || old.d) === d); if (o && o.sc) P[k(g)] = o.sc; } }
      if (!was || JSON.stringify(P) !== JSON.stringify(was)) await S.put('pre:' + d, P); } }
  /* Dec 25 · each finished day's board, 30 days of them (card-lib.mjs dayBoards). over: the server's own copy replaces one handed in later */
  async days() { return (await this.ctx.storage.get('dayidx')) || []; }   /* which days it holds, by name only: the boards are big, so nothing lists them */
  async dayKeep(board, until, over) { const S = this.ctx.storage, I = await this.days(), lo = new Date(this.now() - DAY_KEEP * 864e5).toISOString().slice(0, 10), out = [];
    for (const [d, x] of Object.entries(dayBoards(board, until))) { if (d < lo || (!over && I.includes(d))) continue; await S.put('day:' + d, { ...x, at: this.now() }); out.push(d); }
    if (out.length) { const old = I.filter(d => d < lo); if (old.length) await S.delete(old.flatMap(d => ['day:' + d, 'pre:' + d])); await S.put('dayidx', [...new Set([...I, ...out])].filter(d => d >= lo).sort()); }
    return out; }
  async day(s, b, H) { const S = this.ctx.storage, d = String(b.d || ''), u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const now = this.now(), A = accessOf(u, now);
    if (!A.all && !A.sp.length) return json({ error: 'the members’ card is for members', access: A }, 403, H);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: 'which day?' }, 400, H);
    const B = await S.get('day:' + d); if (!B) return json({ d, none: true, from: (await this.days())[0] || '' }, 200, H);
    return json({ d, at: B.at, board: dayFor(B, A, now) }, 200, H); }
  /* Every character's full final, open to everyone once the game is over (past-lib.mjs says what leaves and what never does). ?d=day lists the day; &sp=&g= is one game's box numbers.
     EARLY (wrangler.toml, off) is the only thing that opens a game before it's final. */
  async past(q, H) { const S = this.ctx.storage, d = String(q.get('d') || ''), sp = String(q.get('sp') || ''), g = String(q.get('g') || ''), now = this.now(), today = this.bankDay0(), H2 = { ...H, 'cache-control': 'public, max-age=60' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: 'which day?' }, 400, H); const early = String(this.env.EARLY || '') === '1', o = { today, now, early }; if (d > today && !early) return json({ d, games: [], cast: {} }, 200, H);
    const C = this._past = this._past || new Map(); let M = C.get(d); const old = !M || now - M.t > (today > d && now - Date.parse(d + 'T12:00:00Z') > 48 * 36e5 ? 60 : 2) * 60e3 || M.early !== early;
    if (old) { const pre = await S.get('pre:' + d), cur = await S.get('card:board'), has = b => b && (b.games || []).some(x => x && (x.day || b.d) === d), B = called(has(cur) && cur.d === d ? cur : (await S.get('day:' + d)) || (has(cur) ? cur : null), d, pre), sc = new Map(), day = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(t)).replace(/-/g, '');
      const at = x => (Number.isFinite(Date.parse(x.start || '')) ? day(Date.parse(x.start)) : d.replace(/-/g, '')), L = ((B || {}).games || []).filter(x => x && (x.day || B.d) === d && x.sc);
      await Promise.all([...new Set(L.map(x => x.sp + '|' + at(x)))].filter(k => ESPN_PATH[k.split('|')[0]]).map(async k => { try { sc.set(k, await this.scores(...k.split('|'))); } catch (e) { } }));
      const find = x => { const m = sc.get(x.sp + '|' + at(x)); if (!m) return null; const [a, h] = String(x.game).split('@').map(t => t.replace(/^#\d+\s*/, '')); return m.get(a + '@' + h) || m.get(drAb(x.sp, a) + '@' + drAb(x.sp, h)) || null; };
      M = { t: now, early, v: pastDay(B, d, find, o), box: new Map() }; for (const x of M.v.games) if (x.box) M.box.set(x.sp + '|' + x.game, pastBox(B, d, x.sp, x.game, find, o)); C.set(d, M); if (C.size > 5) C.delete(C.keys().next().value); }
    if (sp && g) { const pb = M.box.get(sp + '|' + g); return json(pb ? { d, sp, game: g, pb } : { d, sp, game: g, none: true }, 200, H2); }
    return json({ ...M.v, days: (await this.days()).slice(-14) }, 200, H2); }
  async cardGet() { const S = this.ctx.storage, meta = await S.get('card:meta'); if (!meta) return null; if (this._card && this._card.at === meta.at) return this._card.c;
    const c = { d: meta.d, at: meta.at }; for (const x of CARD_KEYS) { const v = await S.get('card:' + x); if (v != null) c[x] = v; } this._card = { at: meta.at, c }; return c; }
  async card(s, H) { const u = await this.ctx.storage.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const now = this.now(), A = accessOf(u, now);
    if (!u.owner && String(this.env.PAUSED || '') === '1') return json({ none: true, access: A }, 200, H);   /* wrangler.toml, PAUSED: the card goes to the owner's own account only */
    if (!A.all && !A.sp.length) return json({ error: 'the members’ card is for members', access: A }, 403, H);
    const c = await this.cardGet(); if (!c) return json({ none: true, access: A }, 200, H);
    return json({ card: cardFor(c, A, now), access: A, last: c.d, at: c.at }, 200, H); }
  /* the owner's numbers: who opened the Character of the Day, per day (UTC, like the 14-day chart); a month and a half kept */
  async cotdSeen(key) { const S = this.ctx.storage, d = new Date(this.now()).toISOString().slice(0, 10), k = 'cv:' + d, L = (await S.get(k)) || [];
    if (L.includes(key) || L.length >= 4000) return;
    if (!L.length) { const old = [...(await S.list({ prefix: 'cv:' })).keys()].filter(x => x.slice(3) < new Date(this.now() - 45 * 864e5).toISOString().slice(0, 10)); if (old.length) await S.delete(old); }
    L.push(key); await S.put(k, L); }
  async pushStats() { if (!this.env.PUSH || !this.env.ADMIN_CODE) return null;
    try { const r = await this.env.PUSH.get(this.env.PUSH.idFromName('push')).fetch(new Request('https://x/push/stats?k=' + await pushKeyOf(this.env.ADMIN_CODE))); if (!r.ok) return null; const j = await r.json(); return { subs: +j.subs || 0, sent: +(j.today && j.today.sent) || 0 }; } catch (e) { return null; } }
  /* XP and D$ prizes land here: XP on the account (with a short log), prizes in the wallet as earned D$ */
  async award(key, xp, prize, why) { const S = this.ctx.storage, u = await S.get('u:' + key); if (!u) return; u.xp = (u.xp || 0) + (xp || 0); u.xpl = [...(u.xpl || []), { t: this.now(), xp: xp || 0, dd: prize || 0, why }].slice(-40);
    if (prize) { const W = ddWallet(u); W.bal = r2(W.bal + prize); W.prize = r2((W.prize || 0) + prize); u.dd = W; } await S.put('u:' + key, u); this._bd = null; }
  noLines() { return String(this.env.LINES_OFF || '') === '1'; }
  async slate() { if (this._sl && this.now() - this._sl.t < 5 * 60e3) return this._sl.v; const f = this.fetchFn || fetch; const r = await f(SLATE_URL, { cf: { cacheTtl: 120 } }); if (!r.ok) throw new Error('slate');
    const v = await r.json(); const G = new Map(); (v.days || []).forEach(d => (d.games || []).forEach(g => G.set(g.k, this.noLines() ? ownGame(g) : g))); this._sl = { t: this.now(), v: G }; return G; }
  async bet(s, b, H) { if (!Array.isArray(b.legs) || !b.legs.length) return json({ error: 'add a leg' }, 400, H);
    /* v3.2 · the lines first: a Durable Object lets another request in only while it waits on outside I/O, so with the fetch up here every
       read-check-write of the wallet below is atomic. (Fetched after the read, two bets sent at once could both spend the same balance.) */
    let G; try { G = await this.slate(); } catch (e) { return json({ error: `the ${this.noLines() ? 'Slate' : 'lines'} can’t be reached right now — try again in a minute` }, 503, H); }
    const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); const W = ddWallet(u);
    const rk = b.run ? 'c:' + s.key + ':' + String(b.run).replace(/[^a-z0-9]/gi, '').slice(0, 24) : null, run = rk ? await S.get(rk) : null;
    if (rk && (!run || run.status !== 'live')) return json({ error: 'that challenge run is over' }, 400, H);
    if (run && run.ends <= this.now()) return json({ error: 'time’s up on that run — no new bets' }, 400, H);
    const lid = !run && b.league ? String(b.league).replace(/[^a-z0-9]/gi, '').slice(0, 24) : null, lg = lid ? await S.get('G:' + lid) : null, ek = lid ? 'e:' + lid + ':' + s.key : null, ent = ek ? await S.get(ek) : null;
    if (lid) { if (!lg || !ent) return json({ error: 'join that league first' }, 400, H); const st = lgStatus(lg, this.now()); if (st === 'open') return json({ error: `${lg.name} hasn’t started yet` }, 400, H); if (st !== 'live') return json({ error: `${lg.name} is over — no new bets` }, 400, H); }
    const did = !run && !lid && b.dr ? String(b.dr).replace(/[^a-z0-9]/gi, '').slice(0, 24) : null, room = did ? await S.get('R:' + did) : null, dk = did ? 're:' + did + ':' + s.key : null, dent = dk ? await S.get(dk) : null;
    if (did) { if (!room || !dent) return json({ error: 'you’re not in that draft room' }, 400, H); const st = drStatus(room, this.now()); if (st === 'open' || st === 'draft') return json({ error: `${room.name} hasn’t finished its draft yet` }, 400, H); if (st !== 'live') return json({ error: `${room.name} is over — no new tickets` }, 400, H);
      if (room.fmt !== 'pick') return json({ error: 'a team draft plays its tickets on its own every day' }, 400, H); if ((dent.day || {})[drDay(this.now())]) return json({ error: 'you’ve played today’s ticket in this room — the next one opens tomorrow' }, 400, H); }
    const pot = run ? run.bal : ent ? ent.bal : dent ? dent.bal : W.bal;
    const stake = Math.round(+b.stake * 100) / 100; if (!(stake >= 1)) return json({ error: 'the smallest bet is D$1' }, 400, H); if (stake > pot) return json({ error: `${run ? 'this run has' : 'you have'} D$${pot.toLocaleString('en-US')}` }, 400, H);
    const want = Array.isArray(b.legs) ? b.legs.slice(0, DD_LEGS + 1) : []; if (!want.length) return json({ error: 'add a leg' }, 400, H); if (want.length > DD_LEGS) return json({ error: `up to ${DD_LEGS} legs` }, 400, H);
    const mode = b.mode === 'sgp' ? 'sgp' : 'parlay', seen = new Set(), per = new Map(), legs = [];
    for (const w of want) { const k = String(w.k || ''); const g = G.get(k); if (!g) return json({ error: 'that game isn’t on the board' }, 400, H);
      if (!['ml', 'spread', 'total'].includes(w.mk)) return json({ error: 'that line isn’t available' }, 400, H);
      if (this.noLines() && w.mk !== 'ml') return json({ error: 'Desk Dollars picks are winners only right now — refresh the app and pick a team' }, 400, H);
      per.set(k, (per.get(k) || 0) + 1);
      if (!(g.t > this.now() + 60e3)) return json({ error: `${g.a.ab} at ${g.h.ab} has started — bets are closed` }, 400, H);
      const pr = ddPrice(g, w.mk, w.side); if (!pr) return json({ error: 'that line isn’t available' }, 400, H);
      legs.push({ k, sp: g.sp, t: g.t, game: g.a.ab + '@' + g.h.ab, mk: w.mk, side: w.side, line: pr.line, price: pr.price, ...(pr.x ? { x: pr.x } : {}), pick: pr.pick, res: null }); }
    { const bad = ddRules(legs, mode); if (bad) return json({ error: bad }, 400, H); }
    if (run) { const c = chal(run.cid); const bad = c && !(this.noLines() && NEED_LINE.includes(c.rule)) && ruleCheck(c, legs); if (bad) return json({ error: bad }, 400, H); }
    if (lg) { if (lg.sports && legs.some(l => !lg.sports.includes(l.sp))) return json({ error: `${lg.name} is ${lg.sports.map(x => x.toUpperCase()).join(' / ')} only` }, 400, H);
      if (legs.some(l => l.t > lg.ends)) return json({ error: `every game has to start before ${lg.name} ends` }, 400, H); }
    if (room) { /* every leg is one of YOUR characters' calls, at most 2 from any one of them (or exactly 2 legs in a two-pick room) */
      const roster = (room.rosters || {})[s.key] || [], two = room.legs === 'two'; if (two ? legs.length !== 2 : legs.length < 2 || legs.length > roster.length * 2) return json({ error: two ? 'this room plays 2-pick tickets' : `a ticket here is 2 to ${roster.length * 2} picks: up to 2 from each of your characters` }, 400, H);
      let board; try { board = (await this.feed()).board; } catch (e) { return json({ error: 'the board can’t be reached right now — try again in a minute' }, 503, H); }
      const callers = legs.map(l => drCallers(drBoardGame(board, G.get(l.k)), l.mk, l.side, roster)); const off = callers.findIndex(c => !c.length);
      if (off >= 0) return json({ error: `${legs[off].pick} isn’t a call from one of your characters` }, 400, H);
      const who = drAssign(callers, 2); if (!who) return json({ error: 'up to 2 picks from each of your characters' }, 400, H); legs.forEach((l, i) => { l.v = who[i]; });
      if (legs.some(l => l.t > room.ends)) return json({ error: `every game has to start before ${room.name} ends` }, 400, H); }
    const dec = ddTicketDec(legs, mode), id = this.now().toString(36) + rid(4);
    if (dec > DD_CAP) return json({ error: `that ticket pays over ${DD_CAP.toLocaleString('en-US')}x — the most any ticket can pay is ${DD_CAP.toLocaleString('en-US')}x the stake` }, 400, H);
    const bet = { id, ts: this.now(), stake, mode, dec: Math.round(dec * 1000) / 1000, toWin: Math.round(stake * (dec - 1) * 100) / 100, legs, status: 'open' };
    if (run) { bet.run = run.rid; bet.cid = run.cid; run.bal = r2(run.bal - stake); run.open = (run.open || 0) + 1; run.bets = (run.bets || 0) + 1; run.last = this.now(); await S.put(rk, run); }
    else if (ent) { bet.lg = lid; ent.bal = r2(ent.bal - stake); ent.open = (ent.open || 0) + 1; ent.bets = (ent.bets || 0) + 1; await S.put(ek, ent); this._lgs = null; }
    else if (dent) { bet.dr = did; dent.bal = r2(dent.bal - stake); dent.open = (dent.open || 0) + 1; dent.bets = (dent.bets || 0) + 1; dent.day = { ...(dent.day || {}), [drDay(this.now())]: 1 }; await S.put(dk, dent); this._dr = null; }
    else { W.bal = r2(W.bal - stake); W.staked = r2(W.staked + stake); u.dd = W; await S.put('u:' + s.key, u); }
    await S.put('b:' + s.key + ':' + id, bet); await S.put('o:' + s.key + ':' + id, 1); this._bd = null; this._ch = null; await this.wake();
    return json({ bet, wallet: W, run: run || null, entry: ent ? { lid, ...ent } : null, dentry: dent ? { did, ...dent } : null }, 200, H); }
  async wake() { try { const a = await this.ctx.storage.getAlarm(); if (a == null) await this.ctx.storage.setAlarm(this.now() + 10 * 60e3); } catch (e) { } }
  async scores(sp, day) { const k = sp + day; this._sc = this._sc || new Map(); const c = this._sc.get(k); if (c && this.now() - c.t < 5 * 60e3) return c.v;
    const f = this.fetchFn || fetch; const r = await f(`https://site.api.espn.com/apis/site/v2/sports/${ESPN_PATH[sp]}/scoreboard?dates=${day}&limit=400${ESPN_GROUP[sp] || ''}`); const v = new Map();
    if (r.ok) { const j = await r.json(); (j.events || []).forEach(e => { const c0 = e.competitions && e.competitions[0]; if (!c0) return; const A = c0.competitors.find(x => x.homeAway === 'away'), Hm = c0.competitors.find(x => x.homeAway === 'home');
      if (!A || !Hm) return; const done = !!(c0.status && c0.status.type && c0.status.type.completed), ka = A.team.abbreviation + '@' + Hm.team.abbreviation, kr = Hm.team.abbreviation + '@' + A.team.abbreviation;
      v.set(ka, { done, a: +A.score, h: +Hm.score });
      /* v3.5.33 · neutral sites (Thanksgiving tournaments): our board can list a game the other way round from ESPN — SC@ASU on the
         slate, ASU@SC on ESPN — and the bet never found its final. The flipped key carries the scores flipped to match. */
      if (!v.has(kr)) v.set(kr, { done, a: +Hm.score, h: +A.score, flip: true }); }); }
    this._sc.set(k, { t: this.now(), v }); return v; }
  /* v3.5.33 · the settle pass always books its next run, even if one bet in it throws — one bad record used to stop every bet from settling */
  async alarm() { try { await this.alarm0(); } catch (e) { console.warn('settle pass', e && e.message); }
    try { const S = this.ctx.storage; if (((await S.list({ prefix: 'o:', limit: 1 })).size || (await S.list({ prefix: 'r:', limit: 1 })).size || (await S.list({ prefix: 'Gp:', limit: 1 })).size || (await S.list({ prefix: 'Rp:', limit: 1 })).size) && (await S.getAlarm()) == null) await S.setAlarm(this.now() + 10 * 60e3); } catch (e) { } }
  async alarm0() { const S = this.ctx.storage, O = await S.list({ prefix: 'o:' }); const dayOf = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(t)).replace(/-/g, '');
    for (const ok of O.keys()) { const [, key, id] = ok.split(':'); const bk = 'b:' + key + ':' + id, bet = await S.get(bk); if (!bet || bet.status !== 'open') { await S.delete(ok); continue; }
      let changed = false; for (const l of bet.legs) { if (l.res || l.t > this.now()) continue; let sc = null; try { sc = (await this.scores(l.sp, dayOf(l.t))).get(l.game); } catch (e) { }
        if (sc && sc.done) { l.res = ddGrade(l, sc.a, sc.h); changed = true; }
        /* a total that's already decided mid-game: an over past the line has won, an under past it has lost — no need to wait for the final */
        else if (sc && l.mk === 'total' && Number.isFinite(sc.a) && Number.isFinite(sc.h) && Number.isFinite(l.line) && sc.a + sc.h > l.line) { l.res = l.side === 'over' ? 'hit' : 'miss'; l.early = true; changed = true; } else if (this.now() - l.t > 3 * 864e5) { l.res = 'push'; l.void = true; changed = true; } }
      const fin = ddSettle(bet); if (!changed && !fin) continue;
      if (fin) { bet.status = fin.status; bet.back = fin.back; bet.done = this.now(); const tally = o => { if (fin.status === 'won') o.w++; else if (fin.status === 'lost') o.l++; else o.p++; };
        if (bet.run) { const rk = 'c:' + key + ':' + bet.run, run = await S.get(rk); if (run) { const closed = run.status !== 'live' && run.buyIn && run.cashed != null;
            if (closed) { run.late = r2((run.late || 0) + fin.back); if (fin.back > 0) await this.runCashOut(key, run, fin.back, `↩︎ ${(chal(run.cid) || {}).name || 'Challenge'}: a late ticket paid D$${fin.back}`); }
            else { run.bal = r2(run.bal + fin.back); run.peak = Math.max(run.peak || run.start, run.bal); }
            run.open = Math.max(0, (run.open || 1) - 1); run.w = run.w || 0; run.l = run.l || 0; run.p = run.p || 0; tally(run);
            await S.put(rk, run); if (!closed) await this.runCheck(key, run); } }
        else if (bet.lg) { const ek = 'e:' + bet.lg + ':' + key, e = await S.get(ek); if (e) { e.bal = r2(e.bal + fin.back); e.open = Math.max(0, (e.open || 1) - 1); e.w = e.w || 0; e.l = e.l || 0; e.p = e.p || 0; tally(e); e.peak = Math.max(e.peak || e.start, e.bal); await S.put(ek, e); this._lgs = null; } }
        else if (bet.dr) { const dk = 're:' + bet.dr + ':' + key, e = await S.get(dk); if (e) { e.bal = r2(e.bal + fin.back); e.open = Math.max(0, (e.open || 1) - 1); e.w = e.w || 0; e.l = e.l || 0; e.p = e.p || 0; tally(e); e.peak = Math.max(e.peak || e.start, e.bal); await S.put(dk, e); this._dr = null; } }
        else { const u = await S.get('u:' + key); if (u) { const W = ddWallet(u); W.bal = r2(W.bal + fin.back); W.back = r2(W.back + fin.back); tally(W); u.dd = W; await S.put('u:' + key, u); } }
        await S.delete(ok); this._bd = null; this._ch = null; }
      await S.put(bk, bet); }
    /* draft rooms: picks whose time ran out, today's team-draft tickets, rooms that finished */
    try { await this.drTick(); } catch (e) { console.warn('draft tick', e && e.message); }
    /* challenge runs whose clock ran out */
    for (const [rk2] of await S.list({ prefix: 'r:' })) { const [, key, rid2] = rk2.split(':'); const run = await S.get('c:' + key + ':' + rid2); if (!run || run.status !== 'live') { await S.delete(rk2); continue; } await this.runCheck(key, run); }
    /* leagues that ended: pay the podium once every bet in them has settled (or three days on) */
    for (const [gk] of await S.list({ prefix: 'Gp:' })) { const lid = gk.slice(3), g = await S.get('G:' + lid); if (!g || g.paid || g.cancelled) { await S.delete(gk); continue; } if (this.now() < g.ends) continue;
      const E = [...(await S.list({ prefix: 'e:' + lid + ':' })).entries()]; if (E.some(([, e]) => e.open) && this.now() - g.ends < 3 * 864e5) continue; await this.lgsPay(lid, g, E); await S.delete(gk); }
    if ((await S.list({ prefix: 'o:', limit: 1 })).size || (await S.list({ prefix: 'r:', limit: 1 })).size || (await S.list({ prefix: 'Gp:', limit: 1 })).size || (await S.list({ prefix: 'Rp:', limit: 1 })).size) await S.setAlarm(this.now() + 10 * 60e3); }
  /* a run moves: checkpoints pay XP as it climbs; it ends won at the goal, busted under D$1 with nothing open, expired at the clock */
  async runCheck(key, run) { if (run.status !== 'live') return; const S = this.ctx.storage, c = chal(run.cid); let end = null;
    if (c) { const cps = checkpoints(c); let hit = run.cp || 0; while (hit < cps.length - 1 && run.bal >= cps[hit].amt) hit++;
      if (hit > (run.cp || 0)) { const xp = Math.round(c.xp * CP_XP * (hit - (run.cp || 0))); run.cp = hit; run.xp = (run.xp || 0) + xp; await S.put('c:' + key + ':' + run.rid, run); await this.award(key, xp, 0, `🚩 ${c.name}: ${cps[hit - 1].name}`); } }
    if (run.bal >= run.goal) end = 'won'; else if (run.bal < 1 && !run.open) end = 'busted'; else if (run.ends <= this.now() && !run.open) end = 'expired';
    if (!end) return; run.status = end; run.done = this.now(); if (end === 'won' && c) { run.cp = 6; run.xp = (run.xp || 0) + c.xp; run.paid = c.prize; }
    if (run.buyIn && !run.cashed) { run.cashed = r2(run.bal); await this.runCashOut(key, run, run.cashed, `↩︎ ${c ? c.name : 'Challenge'}: D$${run.cashed} back to your wallet`); }
    await S.put('c:' + key + ':' + run.rid, run); await S.delete('r:' + key + ':' + run.rid);
    if (end === 'won' && c) { await this.award(key, c.xp, c.prize, `🏆 ${c.name}`); const u = await S.get('u:' + key); if (u) { u.tr = u.tr || {}; u.tr[c.tier] = (u.tr[c.tier] || 0) + 1; u.trd = (u.trd || 0) + 1; await S.put('u:' + key, u); } }
    await S.put('cx:' + String(run.done).padStart(14, '0') + ':' + key, { name: run.name, cid: run.cid, cname: c ? c.name : run.cid, tier: c ? c.tier : null, status: end, bal: run.bal, goal: run.goal, took: run.done - run.ts, bets: run.bets || 0, prize: run.paid || 0 });
    const X = await S.list({ prefix: 'cx:' }); if (X.size > 80) await S.delete([...X.keys()].slice(0, X.size - 80)); this._ch = null; }
  async chalJoin(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key), c = chal(b.id); if (!u) return json({ error: 'sign in first' }, 401, H); if (!c || !inLib(c.id)) return json({ error: 'no such challenge' }, 400, H); if (this.noLines() && NEED_LINE.includes(c.rule)) return json({ error: 'that one needs a spread or a total, and those are off right now — pick another challenge' }, 400, H);
    const live = [...(await S.list({ prefix: 'c:' + s.key + ':' })).values()].filter(r => r.status === 'live');
    if (live.some(r => r.cid === c.id)) return json({ error: 'you’re already running this one' }, 400, H); if (live.length >= RUNS_MAX) return json({ error: `${RUNS_MAX} runs at a time — finish or quit one first` }, 400, H);
    const W = ddWallet(u); if (!(W.bal >= c.start)) return json({ error: `${c.name} costs D$${c.start.toLocaleString('en-US')} from your wallet. You have D$${(+W.bal || 0).toLocaleString('en-US')}.` }, 400, H);
    const route = ROUTES[b.route] ? b.route : c.route, rid2 = this.now().toString(36) + rid(4);
    const run = { rid: rid2, cid: c.id, name: u.name, ts: this.now(), ends: this.now() + c.days * 864e5, start: c.start, bal: c.start, goal: c.goal, peak: c.start, route, status: 'live', open: 0, bets: 0, w: 0, l: 0, p: 0, cp: 0, xp: 0, buyIn: c.start };
    W.bal = r2(W.bal - c.start); W.chalIn = r2((W.chalIn || 0) + c.start); if (!W.at) W.at = this.now(); u.dd = W; await S.put('u:' + s.key, u); this._bd = null;
    await S.put('c:' + s.key + ':' + rid2, run); await S.put('r:' + s.key + ':' + rid2, 1); await this.wake(); this._ch = null; return json({ run, wallet: W }, 200, H); }
  /* a bought run's money goes home: the run's balance back to the wallet (once), and anything a ticket pays after the run closed */
  async runCashOut(key, run, amt, why) { const S = this.ctx.storage, u = await S.get('u:' + key); if (!u || !(amt > 0)) return 0; const W = ddWallet(u);
    W.bal = r2(W.bal + amt); W.chalBack = r2((W.chalBack || 0) + amt); u.dd = W; u.xpl = [...(u.xpl || []), { t: this.now(), xp: 0, dd: amt, why }].slice(-40); await S.put('u:' + key, u); this._bd = null; return amt; }
  async chalRoute(s, b, H) { const S = this.ctx.storage, rk = 'c:' + s.key + ':' + String(b.rid || '').replace(/[^a-z0-9]/gi, ''), run = await S.get(rk); if (!run || run.status !== 'live') return json({ error: 'that run is over' }, 400, H);
    if (!ROUTES[b.route]) return json({ error: 'no such route' }, 400, H); run.route = b.route; await S.put(rk, run); return json({ run }, 200, H); }
  async chalQuit(s, b, H) { const S = this.ctx.storage, rk = 'c:' + s.key + ':' + String(b.rid || '').replace(/[^a-z0-9]/gi, ''), run = await S.get(rk); if (!run || run.status !== 'live') return json({ error: 'that run is already over' }, 400, H);
    run.status = 'quit'; run.done = this.now(); let W = null;
    if (run.buyIn && !run.cashed) { run.cashed = r2(run.bal); await this.runCashOut(s.key, run, run.cashed, `↩︎ ${(chal(run.cid) || {}).name || 'Challenge'}: quit, D$${run.cashed} back`); W = ddWallet(await S.get('u:' + s.key)); }
    await S.put(rk, run); await S.delete('r:' + s.key + ':' + run.rid); this._ch = null; return json({ run, ...(W ? { wallet: W } : {}) }, 200, H); }
  async chalBoard(H) { if (!this._ch || this.now() - this._ch.t > 60e3) { const S = this.ctx.storage, all = [...(await S.list({ prefix: 'c:' })).values()], now = this.now();
      const by = {}; all.forEach(r => { const o = by[r.cid] = by[r.cid] || { live: 0, tries: 0, won: 0, fast: null }; if (r.status === 'live') o.live++; else if (r.status !== 'quit') { o.tries++; if (r.status === 'won') { o.won++; const t = r.done - r.ts; if (!o.fast || t < o.fast.took) o.fast = { name: r.name, took: t }; } } });
      const leaders = all.filter(r => r.status === 'live' && r.ends > now).map(r => ({ name: r.name, cid: r.cid, bal: r.bal, goal: r.goal, start: r.start, ends: r.ends, cp: r.cp || 0, pct: Math.round(1000 * Math.max(0, Math.log(Math.max(r.bal, 1) / r.start)) / Math.log(r.goal / r.start)) / 10 })).sort((a, b) => b.pct - a.pct).slice(0, 15);
      const recent = [...(await S.list({ prefix: 'cx:' })).entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 20).map(e => e[1]);
      const U = [...(await S.list({ prefix: 'u:' })).values()].filter(u => u.xp).map(u => ({ name: u.name, xp: u.xp, rank: rankOf(u.xp).name, won: u.trd || 0 })).sort((a, b) => b.xp - a.xp).slice(0, 15);
      this._ch = { t: now, v: { by, leaders, recent, xp: U, totals: { live: all.filter(r => r.status === 'live').length, won: all.filter(r => r.status === 'won').length } } }; }
    return json(this._ch.v, 200, H); }
  /* ── leagues: the desk runs them ── */
  async lgsCreate(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H);
    if (!s.owner && this.env.LG_OPEN !== 'yes' && !(((await S.get('cfg')) || {}).lgOpen)) return json({ error: 'leagues are opened by the desk for now' }, 403, H);
    const name = str(b.name, 40); if (name.length < 3) return json({ error: 'give the league a name' }, 400, H); if (clean(name) !== name) return json({ error: 'pick a cleaner name' }, 400, H);
    const starts = +b.starts, ends = +b.ends; if (!(starts > this.now() - 864e5 && ends > starts + 36e5 && ends - starts <= 120 * 864e5)) return json({ error: 'check the dates (an hour to 120 days)' }, 400, H);
    const bank = Math.round(+b.bank || 1000); if (!(bank >= 100 && bank <= 100000)) return json({ error: 'bankroll D$100 to D$100,000' }, 400, H);
    const prizes = (Array.isArray(b.prizes) ? b.prizes : []).slice(0, 10).map(x => Math.round(+x)).filter(x => x > 0 && x <= 1e6); if (!prizes.length) return json({ error: 'set at least a first-place prize' }, 400, H);
    if (!s.owner && prizes.reduce((a, x) => a + x, 0) > 0) return json({ error: 'only the desk puts up D$ prizes' }, 403, H);
    const sports = Array.isArray(b.sports) ? b.sports.filter(x => ESPN_PATH[x]).slice(0, 6) : []; const lid = this.now().toString(36) + rid(4);
    const fee = b.fee == null || b.fee === '' ? LG_FEE : Math.round(+b.fee); if (!(fee >= 0 && fee <= 10000)) return json({ error: 'entry fee D$0 to D$10,000' }, 400, H);
    const g = { lid, name, blurb: str(b.blurb, 160), starts, ends, bank, prizes, fee, sports: sports.length ? sports : null, max: Math.min(5000, Math.max(2, Math.round(+b.max || 500))), late: b.late !== false, by: s.name, official: !!s.owner, at: this.now(), n: 0 };
    await S.put('G:' + lid, g); await S.put('Gp:' + lid, 1); await this.wake(); this._lgs = null; return json({ league: g }, 200, H); }
  async lgsCancel(s, b, H) { if (!s.owner) return json({ error: 'owner only' }, 403, H); const S = this.ctx.storage, g = await S.get('G:' + String(b.id || '')); if (!g) return json({ error: 'no such league' }, 404, H);
    if (lgStatus(g, this.now()) !== 'open') return json({ error: 'only a league that hasn’t started can be cancelled' }, 400, H); g.cancelled = true; await S.put('G:' + g.lid, g); await S.delete('Gp:' + g.lid);
    /* every entry fee goes back */
    let refunded = 0; for (const [ek, e] of await S.list({ prefix: 'e:' + g.lid + ':' })) { if (!(e.fee > 0) || e.refunded) continue; const key = ek.split(':').pop(), u = await S.get('u:' + key); if (!u) continue; const W = ddWallet(u);
      W.bal = r2(W.bal + e.fee); W.fees = r2(Math.max(0, (W.fees || 0) - e.fee)); u.dd = W; u.xpl = [...(u.xpl || []), { t: this.now(), xp: 0, dd: e.fee, why: `↩︎ ${g.name} was called off: entry fee back` }].slice(-40); await S.put('u:' + key, u); e.refunded = true; await S.put(ek, e); refunded++; }
    this._lgs = null; this._bd = null; return json({ league: g, refunded }, 200, H); }
  async lgsJoin(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key), lid = String(b.id || '').replace(/[^a-z0-9]/gi, ''), g = await S.get('G:' + lid); if (!u) return json({ error: 'sign in first' }, 401, H); if (!g) return json({ error: 'no such league' }, 404, H);
    const st = lgStatus(g, this.now()); if (!(st === 'open' || (st === 'live' && g.late))) return json({ error: 'that league isn’t taking new players' }, 400, H);
    const ek = 'e:' + lid + ':' + s.key; if (await S.get(ek)) return json({ error: 'you’re already in' }, 400, H); if ((g.n || 0) >= g.max) return json({ error: 'that league is full' }, 400, H);
    const fee = g.fee != null ? +g.fee : LG_FEE, W = ddWallet(u); if (fee > 0 && !(W.bal >= fee)) return json({ error: `${g.name} costs D$${fee.toLocaleString('en-US')} to join. You have D$${(+W.bal || 0).toLocaleString('en-US')}.` }, 400, H);
    if (fee > 0) { W.bal = r2(W.bal - fee); W.fees = r2((W.fees || 0) + fee); if (!W.at) W.at = this.now(); u.dd = W; this._bd = null; }
    const e = { name: u.name, bal: g.bank, start: g.bank, peak: g.bank, w: 0, l: 0, p: 0, open: 0, bets: 0, joined: this.now(), fee }; await S.put(ek, e);
    g.n = (g.n || 0) + 1; await S.put('G:' + lid, g); u.lgs = [...(u.lgs || []).filter(x => x !== lid), lid].slice(-30); await S.put('u:' + s.key, u); this._lgs = null; return json({ league: g, entry: { lid, ...e }, wallet: W }, 200, H); }
  async lgsPay(lid, g, E) { const S = this.ctx.storage, R = lgRank(E.map(([k, e]) => ({ ...e, key: k.split(':').pop() }))).filter(e => e.bets > 0);
    for (let i = 0; i < R.length; i++) { const prize = g.prizes[i] || 0, xp = (LGS_PODIUM_XP[i] || 0) + LGS_PLAY_XP; await this.award(R[i].key, xp, prize, `${i < 3 ? ['🥇', '🥈', '🥉'][i] : '🏟'} ${g.name}: #${i + 1}`); R[i].prize = prize; R[i].place = i + 1; }
    g.paid = true; g.final = this.now(); g.results = R.slice(0, 25).map(e => ({ name: e.name, bal: e.bal, start: e.start, w: e.w, l: e.l, p: e.p, prize: e.prize || 0, place: e.place })); await S.put('G:' + lid, g); this._lgs = null; }
  async lgsList(H) { if (!this._lgs || this.now() - this._lgs.t > 30e3) { const S = this.ctx.storage, now = this.now(), G = [...(await S.list({ prefix: 'G:' })).values()].filter(g => !g.cancelled), out = [];
      for (const g of G) { const st = lgStatus(g, now); const top = st === 'final' ? (g.results || []).slice(0, 3) : lgRank([...(await S.list({ prefix: 'e:' + g.lid + ':' })).values()]).slice(0, 3).map(e => ({ name: e.name, bal: e.bal, start: e.start }));
        out.push({ lid: g.lid, name: g.name, blurb: g.blurb, starts: g.starts, ends: g.ends, bank: g.bank, prizes: g.prizes, pool: g.prizes.reduce((a, x) => a + x, 0), sports: g.sports, n: g.n || 0, max: g.max, late: g.late, official: g.official, status: st, top, fee: g.fee != null ? g.fee : LG_FEE }); }
      const order = { live: 0, open: 1, settling: 2, final: 3 }; out.sort((a, b) => order[a.status] - order[b.status] || (a.status === 'final' ? b.ends - a.ends : a.starts - b.starts));
      this._lgs = { t: now, v: { leagues: out, open: this.env.LG_OPEN === 'yes' || !!(((await S.get('cfg')) || {}).lgOpen) } }; }
    return json(this._lgs.v, 200, H); }
  async lgsOne(lid, H) { const S = this.ctx.storage, g = await S.get('G:' + lid.replace(/[^a-z0-9]/gi, '')); if (!g || g.cancelled) return json({ error: 'no such league' }, 404, H);
    const st = lgStatus(g, this.now()), rows = st === 'final' ? g.results : lgRank([...(await S.list({ prefix: 'e:' + g.lid + ':' })).values()]).slice(0, 200).map(e => ({ name: e.name, bal: e.bal, start: e.start, peak: e.peak, w: e.w, l: e.l, p: e.p, open: e.open || 0, bets: e.bets || 0 }));
    return json({ league: { ...g, results: undefined, status: st, pool: g.prizes.reduce((a, x) => a + x, 0), fee: g.fee != null ? g.fee : LG_FEE }, rows }, 200, H); }
  /* ═══ DRAFT ROOMS (v3.5.34 · chat/draft-lib.mjs has the why) ═══
     R:<did> the room · re:<did>:<key> a player's bankroll in it · Rp:<did> while it's going (keeps the settle pass running) · u.drs the rooms a member is in */
  async feed() { if (this._fd && this.now() - this._fd.t < 5 * 60e3) return this._fd.v; const f = this.fetchFn || fetch; const r = await f(FEED_URL, { cf: { cacheTtl: 120 } }); if (!r.ok) throw new Error('feed'); const v = await r.json(); this._fd = { t: this.now(), v }; return v; }
  drView(R, E, key) { const now = this.now(), st = drStatus(R, now), names = R.names || {}, nm = k => (R.players.find(x => x.key === k) || {}).name || k, turn = st === 'draft' ? R.order[R.picks.length] : null;
    const rows = drRank(R.players.map(p => { const e = (E || {})[p.key] || {}; return { key: p.key, name: p.name, bal: e.bal != null ? e.bal : R.bank, start: R.bank, w: e.w || 0, l: e.l || 0, p: e.p || 0, open: e.open || 0, bets: e.bets || 0, joined: p.at, roster: (R.rosters || {})[p.key] || [], played: !!((e.day || {})[drDay(now)]) }; }));
    return { did: R.did, name: R.name, fmt: R.fmt, fmtLab: (DR_FMT[R.fmt] || {}).lab, legs: R.legs || 'per', by: R.by, size: R.size, per: R.per, days: R.days, bank: R.bank, fee: R.fee, pot: R.pot || 0, priv: !!R.priv, status: st, at: R.at,
      players: R.players.map(p => ({ name: p.name, auto: !!p.auto, me: p.key === key })), order: (R.order || []).map(nm), picks: R.picks.map(x => ({ who: nm(x.key), v: x.v, auto: !!x.auto, me: x.key === key })), turn: turn ? nm(turn) : null, myTurn: !!turn && turn === key, turnAt: R.turnAt || null,
      pool: R.pool || null, names, colors: R.colors || {}, starts: R.starts || null, ends: R.ends || null, rows: rows.map(r => ({ ...r, key: undefined, me: r.key === key })), results: R.results || null, ...(key && R.byKey === key && R.code ? { code: R.code } : {}) }; }
  async drEntries(R) { const S = this.ctx.storage, E = {}; for (const p of R.players) { const e = await S.get('re:' + R.did + ':' + p.key); if (e) E[p.key] = e; } return E; }
  async drMine(key, u) { const S = this.ctx.storage, out = []; for (const did of (u.drs || []).slice(-12)) { const R = await S.get('R:' + did); if (!R) continue; out.push(this.drView(R, await this.drEntries(R), key)); } return out.reverse(); }
  async drList(H) { if (!this._dr || this.now() - this._dr.t > 30e3) { const S = this.ctx.storage, now = this.now(), rooms = [];
      for (const R of (await S.list({ prefix: 'R:' })).values()) { if (R.priv || R.cancelled) continue; const st = drStatus(R, now); if (st === 'final' && now - (R.final || 0) > 7 * 864e5) continue; rooms.push({ did: R.did, name: R.name, fmt: R.fmt, fmtLab: (DR_FMT[R.fmt] || {}).lab, by: R.by, size: R.size, n: R.players.length, days: R.days, fee: R.fee, pot: R.pot || 0, status: st, at: R.at, players: R.players.map(p => p.name), winner: R.results && R.results[0] ? R.results[0].name : null }); }
      const order = { open: 0, draft: 1, live: 2, settling: 3, final: 4 }; rooms.sort((a, b) => order[a.status] - order[b.status] || b.at - a.at); this._dr = { t: now, v: { rooms: rooms.slice(0, 40) } }; }
    return json(this._dr.v, 200, H); }
  async drOne(did, H) { const R = await this.ctx.storage.get('R:' + did.replace(/[^a-z0-9]/gi, '')); if (!R || R.cancelled) return json({ error: 'no such draft room' }, 404, H); return json({ room: this.drView(R, await this.drEntries(R), null) }, 200, H); }
  async drFee(key, fee, why) { if (!(fee > 0)) return true; const S = this.ctx.storage, u = await S.get('u:' + key); if (!u) return false; const W = ddWallet(u); if (!(W.bal >= fee)) return false; W.bal = r2(W.bal - fee); W.fees = r2((W.fees || 0) + fee); if (!W.at) W.at = this.now(); u.dd = W; await S.put('u:' + key, u); this._bd = null; return true; }
  async drRefund(R, key, why) { if (!(R.fee > 0)) return; const S = this.ctx.storage, u = await S.get('u:' + key); if (!u) return; const W = ddWallet(u); W.bal = r2(W.bal + R.fee); W.fees = r2(Math.max(0, (W.fees || 0) - R.fee)); u.dd = W; u.xpl = [...(u.xpl || []), { t: this.now(), xp: 0, dd: R.fee, why }].slice(-40); await S.put('u:' + key, u); this._bd = null; }
  async drCreate(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H);
    const live = []; for (const did of (u.drs || [])) { const R = await S.get('R:' + did); if (R && ['open', 'draft', 'live', 'settling'].includes(drStatus(R, this.now()))) live.push(R); } if (live.length >= 4) return json({ error: 'four draft rooms at a time — finish one first' }, 400, H);
    const fmt = b.fmt === 'auto' ? 'auto' : 'pick', F = DR_FMT[fmt], size = Math.max(2, Math.min(4, Math.round(+b.size || 2))), days = DR_DAYS.includes(+b.days) ? +b.days : 7, fee = DR_FEES.includes(+b.fee) ? +b.fee : 0;
    let pool = []; try { pool = drPool(await this.feed(), this.now()); } catch (e) { return json({ error: 'the characters can’t be reached right now — try again in a minute' }, 503, H); }
    if (pool.length < size * F.per) return json({ error: `only ${pool.length} characters are making calls right now — that's enough for ${Math.floor(pool.length / F.per)} players` }, 400, H);
    let name = str(b.name, 32); if (name && clean(name) !== name) return json({ error: 'pick a cleaner name' }, 400, H); if (!name) name = `${u.name}’s ${fmt === 'auto' ? 'team draft' : 'head-to-head'}`;
    if (!(await this.drFee(s.key, fee))) return json({ error: `this room costs D$${fee} to join. You have D$${(+ddWallet(u).bal || 0).toLocaleString('en-US')}.` }, 400, H);
    const did = this.now().toString(36) + rid(4), R = { did, fmt, legs: fmt === 'pick' && b.legs === 'two' ? 'two' : 'per', name, by: u.name, byKey: s.key, at: this.now(), size, per: F.per, days, bank: F.bank, fee, pot: fee, priv: !!b.priv, code: b.priv ? rid(6).toUpperCase().replace(/[^A-Z0-9]/g, 'X') : null, players: [{ key: s.key, name: u.name, at: this.now() }], picks: [], order: null };
    await S.put('R:' + did, R); await S.put('Rp:' + did, 1); const u2 = await S.get('u:' + s.key); u2.drs = [...(u2.drs || []).filter(x => x !== did), did].slice(-30); await S.put('u:' + s.key, u2); this._dr = null; await this.wake();
    return json({ room: this.drView(R, {}, s.key), wallet: ddWallet(u2) }, 200, H); }
  async drJoin(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H);
    let R = null; if (b.code) { const code = String(b.code).toUpperCase().replace(/[^A-Z0-9]/g, ''); for (const x of (await S.list({ prefix: 'R:' })).values()) if (x.code && x.code === code && !x.cancelled) { R = x; break; } if (!R) return json({ error: 'no room has that code' }, 404, H); }
    else R = await S.get('R:' + String(b.id || '').replace(/[^a-z0-9]/gi, '')); if (!R || R.cancelled) return json({ error: 'no such draft room' }, 404, H);
    if (R.priv && !b.code) return json({ error: 'that room is private — ask for its code' }, 403, H);
    if (drStatus(R, this.now()) !== 'open' || R.players.length >= R.size) return json({ error: 'that room is full' }, 400, H); if (R.players.some(p => p.key === s.key)) return json({ error: 'you’re already in' }, 400, H);
    if (!(await this.drFee(s.key, R.fee))) return json({ error: `${R.name} costs D$${R.fee} to join. You have D$${(+ddWallet(u).bal || 0).toLocaleString('en-US')}.` }, 400, H);
    R.players.push({ key: s.key, name: u.name, at: this.now() }); R.pot = r2((R.pot || 0) + (R.fee || 0)); const u2 = await S.get('u:' + s.key); u2.drs = [...(u2.drs || []).filter(x => x !== R.did), R.did].slice(-30); await S.put('u:' + s.key, u2);
    if (R.players.length >= R.size) await this.drStartDraft(R); else await S.put('R:' + R.did, R); this._dr = null;
    return json({ room: this.drView(R, await this.drEntries(R), s.key), wallet: ddWallet(u2) }, 200, H); }
  /* the room is full: seats are drawn at random, the draft opens (snake order), every player gets the room's bankroll */
  async drStartDraft(R) { const S = this.ctx.storage, seats = R.players.map(p => p.key); for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    let pool = []; try { pool = drPool(await this.feed(), this.now()); } catch (e) { }
    R.order = drSnake(seats, R.per); R.pool = pool.map(x => ({ v: x.v, name: x.name, color: x.color, w: x.w, n: x.n, r: x.r })); R.names = Object.fromEntries(pool.map(x => [x.v, x.name])); R.colors = Object.fromEntries(pool.map(x => [x.v, x.color])); R.rosters = {}; R.turnAt = this.now() + DR_PICK_MS; R.drafting = this.now();
    for (const p of R.players) await S.put('re:' + R.did + ':' + p.key, { name: p.name, bal: R.bank, start: R.bank, peak: R.bank, w: 0, l: 0, p: 0, open: 0, bets: 0, joined: p.at, day: {} });
    await this.drAdvance(R); }
  /* after a pick: auto-drafters pick at once; when everyone has their characters, the room goes live (from now, for its days) */
  async drAdvance(R) { const S = this.ctx.storage; while (R.picks.length < R.order.length) { const k = R.order[R.picks.length], p = R.players.find(x => x.key === k); if (!(p && p.auto)) break; this.drPickFor(R, k, null, true); }
    if (R.picks.length >= R.order.length && !R.starts) { R.starts = this.now(); R.ends = this.now() + R.days * 864e5; R.turnAt = null; } await S.put('R:' + R.did, R); this._dr = null; }
  drPickFor(R, key, v, auto) { const taken = new Set(R.picks.map(x => x.v)); const pick = v && !taken.has(v) && (R.pool || []).some(x => x.v === v) ? v : drAutoPick(R.pool || [], taken); if (!pick) return false;
    R.picks.push({ key, v: pick, t: this.now(), ...(auto ? { auto: true } : {}) }); R.rosters = R.rosters || {}; R.rosters[key] = [...(R.rosters[key] || []), pick]; R.turnAt = this.now() + DR_PICK_MS; return true; }
  async drPick(s, b, H) { const S = this.ctx.storage, R = await S.get('R:' + String(b.id || '').replace(/[^a-z0-9]/gi, '')); if (!R) return json({ error: 'no such draft room' }, 404, H);
    if (drStatus(R, this.now()) !== 'draft') return json({ error: 'the draft isn’t on' }, 400, H); if (R.order[R.picks.length] !== s.key) return json({ error: 'it’s not your pick yet' }, 400, H);
    const v = String(b.v || ''); if (!(R.pool || []).some(x => x.v === v)) return json({ error: 'that character isn’t in the draft' }, 400, H); if (R.picks.some(x => x.v === v)) return json({ error: `${(R.names || {})[v] || v} is taken` }, 400, H);
    this.drPickFor(R, s.key, v, false); await this.drAdvance(R); return json({ room: this.drView(R, await this.drEntries(R), s.key) }, 200, H); }
  async drAutoSet(s, b, H) { const S = this.ctx.storage, R = await S.get('R:' + String(b.id || '').replace(/[^a-z0-9]/gi, '')); if (!R) return json({ error: 'no such draft room' }, 404, H); const p = R.players.find(x => x.key === s.key); if (!p) return json({ error: 'you’re not in that room' }, 400, H);
    p.auto = b.on !== false; if (drStatus(R, this.now()) === 'draft') await this.drAdvance(R); else await S.put('R:' + R.did, R); this._dr = null; return json({ room: this.drView(R, await this.drEntries(R), s.key) }, 200, H); }
  async drLeave(s, b, H) { const S = this.ctx.storage, R = await S.get('R:' + String(b.id || '').replace(/[^a-z0-9]/gi, '')); if (!R) return json({ error: 'no such draft room' }, 404, H);
    if (drStatus(R, this.now()) !== 'open') return json({ error: 'the draft has started — you’re in it to the end' }, 400, H); if (!R.players.some(p => p.key === s.key)) return json({ error: 'you’re not in that room' }, 400, H);
    if (R.byKey === s.key) { R.cancelled = true; for (const p of R.players) await this.drRefund(R, p.key, `↩︎ ${R.name} was called off: entry fee back`); await S.delete('Rp:' + R.did); }
    else { R.players = R.players.filter(p => p.key !== s.key); R.pot = r2(Math.max(0, (R.pot || 0) - (R.fee || 0))); await this.drRefund(R, s.key, `↩︎ You left ${R.name}: entry fee back`); }
    await S.put('R:' + R.did, R); const u = await S.get('u:' + s.key); if (u) { u.drs = (u.drs || []).filter(x => x !== R.did); await S.put('u:' + s.key, u); } this._dr = null; return json({ ok: true, cancelled: !!R.cancelled }, 200, H); }
  /* the settle pass for draft rooms: a pick whose clock ran out is made for you; today's team-draft tickets go on once the board is out;
     a finished room pays its pot and XP once every ticket in it has settled (or three days on); a room nobody filled in 48 hours is called off */
  async drTick() { const S = this.ctx.storage, now = this.now();
    for (const [pk] of await S.list({ prefix: 'Rp:' })) { const did = pk.slice(3), R = await S.get('R:' + did); if (!R || R.cancelled || R.paid) { await S.delete(pk); continue; } const st = drStatus(R, now);
      if (st === 'open' && now - R.at > DR_OPEN_MS) { R.cancelled = true; for (const p of R.players) await this.drRefund(R, p.key, `↩︎ ${R.name} didn’t fill: entry fee back`); await S.put('R:' + did, R); await S.delete(pk); this._dr = null; continue; }
      if (st === 'draft') { let moved = false; while (R.picks.length < R.order.length && R.turnAt && now >= R.turnAt) { if (!this.drPickFor(R, R.order[R.picks.length], null, true)) break; R.turnAt = now + DR_PICK_MS; moved = true; } if (moved) await this.drAdvance(R); continue; }
      if (st === 'live' && R.fmt === 'auto') await this.drAutoDay(R);
      if (st === 'settling') { const E = await this.drEntries(R); if (Object.values(E).some(e => e.open) && now - R.ends < 3 * 864e5) continue; await this.drPay(R, E); await S.delete(pk); } } }
  /* the team draft's day: each player's characters' 2 best calls, D$2 on every single and D$5 on the parlay of them all */
  async drAutoDay(R) { const S = this.ctx.storage, now = this.now(), day = drDay(now); R.built = R.built || {}; if (R.built[day]) return;
    let feed, G; try { feed = await this.feed(); G = await this.slate(); } catch (e) { return; } const board = feed && feed.board; if (!board || !(board.games || []).some(b => b.day === day)) return;
    let any = false; for (const p of R.players) { const roster = (R.rosters || {})[p.key] || [], legs = drAutoLegs(board, G, roster, now, ddPrice, day); if (!legs.length) continue; any = true;
      const dk = 're:' + R.did + ':' + p.key, e = await S.get(dk); if (!e) continue; const place = async (L, stake, kind) => { if (!(e.bal >= stake)) return; const dec = ddTicketDec(L, 'parlay'), id = this.now().toString(36) + rid(4);
          const bet = { id, ts: this.now(), stake, mode: 'parlay', dec: Math.round(dec * 1000) / 1000, toWin: r2(stake * (dec - 1)), legs: L.map(l => ({ ...l, res: null })), status: 'open', dr: R.did, auto: kind }; e.bal = r2(e.bal - stake); e.open = (e.open || 0) + 1; e.bets = (e.bets || 0) + 1;
          await S.put('b:' + p.key + ':' + id, bet); await S.put('o:' + p.key + ':' + id, 1); };
      if (legs.length >= 2) await place(legs, DR_PARLAY, 'parlay'); for (const l of legs) await place([l], DR_SINGLE, 'single'); e.day = { ...(e.day || {}), [day]: 1 }; await S.put(dk, e); }
    if (any || +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date(now)) >= 22) { R.built[day] = 1; await S.put('R:' + R.did, R); this._dr = null; } }
  async drPay(R, E) { const rows = drRank(R.players.map(p => ({ key: p.key, name: p.name, joined: p.at, ...(E[p.key] || { bal: R.bank, w: 0, l: 0, p: 0 }) }))), top = rows[0], winners = rows.filter(r => r.bal === top.bal), share = winners.length ? r2((R.pot || 0) / winners.length) : 0;
    for (const r of rows) { const win = winners.includes(r); await this.award(r.key, (win ? DR_XP_WIN : 0) + DR_XP_PLAY, win ? share : 0, `${win ? '🏆' : '🧩'} ${R.name}: ${win ? 'won' : '#' + (rows.indexOf(r) + 1)}`); }
    R.paid = true; R.final = this.now(); R.results = rows.map((r, i) => ({ name: r.name, bal: r.bal, w: r.w || 0, l: r.l || 0, p: r.p || 0, place: winners.includes(r) ? 1 : i + 1, prize: winners.includes(r) ? share : 0, roster: (R.rosters || {})[r.key] || [] })); await this.ctx.storage.put('R:' + R.did, R); this._dr = null; }
  /* v3.5.106 · THE MONTHLY DROP (chat/gw-lib.mjs). A free merch drawing: one entry per person, the same for a free account and a paid one.
     "Keep me in" (u.gwAuto) enters the member in every drawing that opens until they turn it off. The owner opens a drawing, keys in email
     entries, and draws; each winner hears it in their inbox, and the owner answers there with the merch claim link. Never tied to picks or D$. */
  async gwMine(s, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H);
    const G = await S.get('gw'), now = this.now(); if (G && u.gwAuto && G.status === 'open' && !G.entries[s.key] && gwEnter(G, s.key, 'app', now, u.name).ok) await S.put('gw', G);
    return json({ ...gwPublic(G, now, s.key), auto: !!u.gwAuto, hist: ((await S.get('gwh')) || []).slice(0, 6).map(h => gwPublic(h, now)) }, 200, H); }
  async gwIn(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key), now = this.now(); if (!u) return json({ error: 'sign in first' }, 401, H);
    if (u.owner) return json({ error: 'the owner runs the drawing and can’t enter it' }, 400, H);
    if (b.ok !== true) return json({ error: 'confirm you’re 21 or older and a US resident, and that you’ve read the rules' }, 400, H);
    if (typeof b.auto === 'boolean' && b.auto !== !!u.gwAuto) { u.gwAuto = b.auto; await S.put('u:' + s.key, u); }
    const G = await S.get('gw'); if (!G) return json({ error: 'no drawing is open right now', auto: !!u.gwAuto }, 404, H);
    const r = gwEnter(G, s.key, 'app', now, u.name); if (r.error) return json({ error: r.error, auto: !!u.gwAuto }, 409, H); if (r.ok) await S.put('gw', G);
    return json({ ...gwPublic(G, now, s.key), auto: !!u.gwAuto }, 200, H); }
  async gwAdmin(s, b, H) { const S = this.ctx.storage, now = this.now(), op = String(b.op || ''); let G = await S.get('gw');
    if (op === 'open') { if (G && G.status === 'open') return json({ error: 'a drawing is already open' }, 409, H); const N = gwClean(b, now); if (N.error) return json({ error: N.error }, 400, H);
      if (G) await S.put('gwh', [G, ...((await S.get('gwh')) || [])].slice(0, 24)); G = N;
      for (const [k, u] of await S.list({ prefix: 'u:' })) if (u && u.gwAuto && !u.owner) gwEnter(G, k.slice(2), 'app', Math.max(now, G.opens), u.name);
      await S.put('gw', G); return json({ ok: true, gw: gwPublic(G, now) }, 200, H); }
    if (!G) return json({ error: 'no drawing yet' }, 404, H);
    if (op === 'add') { const e = String(b.email || '').trim().toLowerCase(); if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(e)) return json({ error: 'that email doesn’t look right' }, 400, H);
      const r = gwEnter(G, 'e:' + e, 'email', now, String(b.name || '').slice(0, 40)); if (r.error) return json({ error: r.error }, 409, H); await S.put('gw', G); return json({ ok: true, already: !!r.already, n: Object.keys(G.entries).length }, 200, H); }
    if (op === 'draw') { const r = gwDraw(G, cryptoRnd, now); if (r.error) return json({ error: r.error }, 409, H); await S.put('gw', G);
      for (const w of G.winners) { if (w.key.startsWith('e:')) continue; const t = (await S.get('ib:' + w.key)) || { name: w.name, msgs: [], unread: 0, uread: 0 };
        t.msgs.push({ from: 'desk', text: `🎁 You won ${w.prize} in ${G.title}. Reply here within 7 days to claim it, and the desk will send your free claim link. You pick the size and enter your address on the claim page; nothing to pay.`, t: now, gw: G.id });
        t.msgs = t.msgs.slice(-200); t.uread = (t.uread || 0) + 1; t.last = now; await S.put('ib:' + w.key, t); }
      return json({ ok: true, pool: G.pool, winners: G.winners.map(w => ({ name: w.name, email: w.key.startsWith('e:') ? w.key.slice(2) : '', prize: w.prize })) }, 200, H); }
    if (op === 'list') return json({ ...gwPublic(G, now), entries: Object.entries(G.entries).map(([k, e]) => ({ who: k.startsWith('e:') ? k.slice(2) : e.name, src: e.src, at: e.at })), winners: (G.winners || []).map(w => ({ name: w.name, email: w.key.startsWith('e:') ? w.key.slice(2) : '', prize: w.prize })) }, 200, H);
    if (op === 'cancel') { if (G.status !== 'open') return json({ error: 'only an open drawing can be called off' }, 409, H); G.status = 'off'; await S.put('gw', G); return json({ ok: true }, 200, H); }
    return json({ error: 'unknown op' }, 400, H); }
  /* ── the subscriber inbox: members write to the desk, the desk writes back (one thread per member) ── */
  async inboxSend(s, b, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key); if (!u) return json({ error: 'sign in first' }, 401, H); if (s.owner) return json({ error: 'reply from the admin inbox' }, 400, H);
    const text = clean(String(b.text || '').replace(/[<>]/g, '').trim()).slice(0, 1000); if (text.length < 2) return json({ error: 'write a message' }, 400, H);
    const t = (await S.get('ib:' + s.key)) || { name: u.name, msgs: [], unread: 0, uread: 0 }, today = t.msgs.filter(m => m.from === 'me' && this.now() - m.t < 864e5).length;
    if (today >= 20) return json({ error: 'that’s 20 messages today — the desk will get back to you' }, 429, H);
    t.msgs.push({ from: 'me', text, t: this.now() }); t.msgs = t.msgs.slice(-200); t.unread = (t.unread || 0) + 1; t.last = this.now(); t.name = u.name; t.vip = accessOf(u, this.now()).year; await S.put('ib:' + s.key, t); return json({ inbox: { msgs: t.msgs.slice(-50), unread: t.uread || 0 } }, 200, H); }
  /* v3.5.51 · the VIP lounge's Telegram seat. A Yearly member taps once. With the bot's token and the VIP lounge's chat on this worker
     (TG_BOT_TOKEN, TG_VIP_CHAT), Telegram makes a one-person link good for 7 days, the same kind the owner's /vipinvite makes, and the same
     link comes back until it runs out. Without them the ask lands at the top of the owner's inbox, marked Yearly, and the owner answers
     with /vipinvite. One ask a day. */
  async vipSeat(s, H) { const S = this.ctx.storage, u = await S.get('u:' + s.key), now = this.now(); if (!u) return json({ error: 'sign in first' }, 401, H);
    if (u.owner) return json({ error: 'the owner makes seats with /vipinvite' }, 400, H);
    if (!accessOf(u, now).year) return json({ error: 'the VIP lounge is on the Yearly plan', year: false }, 403, H);
    if (u.seat && u.seat.link && u.seat.exp > now + 36e5) return json({ link: u.seat.link, exp: u.seat.exp }, 200, H);
    const tok = this.env.TG_BOT_TOKEN, chat = this.env.TG_VIP_CHAT;
    if (tok && chat) { const exp = now + 7 * 864e5, f = this.fetchFn || fetch;
      try { const r = await f(`https://api.telegram.org/bot${tok}/createChatInviteLink`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, member_limit: 1, expire_date: Math.floor(exp / 1000), name: ('VIP ' + u.name).slice(0, 32) }) });
        const j = await r.json(), link = j && j.ok && j.result && String(j.result.invite_link || '');
        if (/^https:\/\/t\.me\/\+?[A-Za-z0-9_-]+$/.test(link || '')) { u.seat = { link, exp, at: now }; await S.put('u:' + s.key, u); return json({ link, exp }, 200, H); } } catch (e) { /* Telegram didn't answer: ask the desk instead */ } }
    if (u.seatAsk && now - u.seatAsk < 864e5) return json({ asked: true, at: u.seatAsk }, 200, H);
    const t = (await S.get('ib:' + s.key)) || { name: u.name, msgs: [], unread: 0, uread: 0 };
    t.msgs.push({ from: 'me', text: '🎟 Asked for a seat in the Telegram VIP lounge', t: now, seat: true }); t.msgs = t.msgs.slice(-200); t.unread = (t.unread || 0) + 1; t.last = now; t.name = u.name; t.vip = true; t.seat = now;
    u.seatAsk = now; await S.put('ib:' + s.key, t); await S.put('u:' + s.key, u); return json({ asked: true, at: now }, 200, H); }

  /* ── the owner's dashboard ── */
  async admin(s, b, H) { const S = this.ctx.storage, now = this.now(), key = String(b.name || '').trim().toLowerCase(), act = String(b.act || '');
    const room = async body => { if (!this.env.ROOM) return null; try { const r = await this.env.ROOM.get(this.env.ROOM.idFromName('lounge')).fetch(new Request('https://x/chat/adm', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, admin: this.env.ADMIN_CODE }) })); return await r.json(); } catch (e) { return null; } };
    const need = async () => { const u = await S.get('u:' + key); if (!u) throw Object.assign(new Error('no such member'), { st: 404 }); return u; };
    try { switch (act) {
      case 'vip': { const u = await need(), n = Math.min(400, Math.max(0, +b.days || 0)); u.vipHand = n ? now + n * 864e5 : 0; whopSync(u); if (n && !u.vipAt) u.vipAt = now; await S.put('u:' + key, u); return json({ ok: true, name: u.name, vip: u.vip, whop: whList(u).some(w => WHOP_OK.has(w.st) && w.until > now) }, 200, H); }
      case 'whopfree': { const u = await need(), one = b.id ? String(b.id) : '', L = whList(u);   /* v3.5.50 · one plan by its ID, or every plan on the account */
        for (const w of L) if ((!one || w.id === one) && w.id && (await S.get('whop:' + w.id)) === key) await S.delete('whop:' + w.id);
        u.wh = one ? L.filter(w => w.id !== one) : []; whopSync(u); await S.put('u:' + key, u); return json({ ok: true, vip: u.vip }, 200, H); }   /* v95 · a paid member (the owner marks them until checkout is connected) */
      case 'stats': { const U = [...(await S.list({ prefix: 'u:' })).values()], X = new Set([...(await S.list({ prefix: 'X:' })).keys()].map(k => k.slice(2))), O = await S.list({ prefix: 'o:' }), BtE = await S.list({ prefix: 'b:' }), Bt = [...BtE.values()], BB = {};
        for (const [bk, x] of BtE) { const k = bk.split(':')[1]; (BB[k] || (BB[k] = [])).push(x); }   /* v3.5.62 · each member's record from their bet rows (ddRecord) */
        const C = [...(await S.list({ prefix: 'c:' })).values()], G = [...(await S.list({ prefix: 'G:' })).values()], IB = [...(await S.list({ prefix: 'ib:' })).values()], cfg = (await S.get('cfg')) || {};
        const d = n => now - n * 864e5, W = u => ddWallet(u), sum = f => Math.round(U.reduce((a, u) => a + (f(u) || 0), 0) * 100) / 100;
        const days = []; for (let i = 13; i >= 0; i--) { const a = new Date(now - i * 864e5).toISOString().slice(0, 10); days.push({ d: a, n: U.filter(u => new Date(u.at || 0).toISOString().slice(0, 10) === a).length, act: U.filter(u => u.seen && new Date(u.seen).toISOString().slice(0, 10) === a).length, pd: U.filter(u => !u.owner && u.vipAt && new Date(u.vipAt).toISOString().slice(0, 10) === a).length, cv: ((await S.get('cv:' + a)) || []).length }); }
        const FU = U.filter(u => !u.owner), paid = FU.filter(u => paidOf(u) > now).length, al = await this.pushStats();   /* v3.5.47 · the owner's numbers */
        const live = G.filter(g => !g.cancelled && lgStatus(g, now) === 'live').length;
        const users = U.map(u => { const w = W(u); return { name: u.name, owner: !!u.owner, at: u.at || 0, seen: u.seen || 0, visits: u.visits || 0, bal: w.bal, bought: w.bought || 0, prize: w.prize || 0, ...((R => ({ w: R.w, l: R.l, p: R.p, roi: R.roi }))(ddRecord(BB[u.name.toLowerCase()]))), staked: w.staked || 0, xp: u.xp || 0, rank: rankOf(u.xp || 0).name, runs: C.filter(r => r.name === u.name && r.status === 'live').length, lgs: (u.lgs || []).length, sus: X.has(u.name.toLowerCase()), note: u.note || '', tg: u.tg || null, src: u.src || null, pub: !!u.pub, cap: !!u.cap }; });
        const bySrc = {}, src7 = {}; U.filter(u => !u.owner).forEach(u => { const t = u.src || 'direct'; bySrc[t] = (bySrc[t] || 0) + 1; if ((u.at || 0) > d(7)) src7[t] = (src7[t] || 0) + 1; });
        const chat = await room({ act: 'list' });
        return json({ k: { members: U.length, new1: U.filter(u => (u.at || 0) > d(1)).length, new7: U.filter(u => (u.at || 0) > d(7)).length, act1: U.filter(u => (u.seen || 0) > d(1)).length, act7: U.filter(u => (u.seen || 0) > d(7)).length,
            dd: sum(u => W(u).bal), bought: sum(u => W(u).bought), prizes: sum(u => W(u).prize), staked: sum(u => W(u).staked), open: O.size, bets: Bt.length, settled: Bt.filter(x => x.status !== 'open').length,
            runs: C.filter(r => r.status === 'live').length, runsWon: C.filter(r => r.status === 'won').length, lgLive: live, lgAll: G.filter(g => !g.cancelled).length, unread: IB.reduce((a, t) => a + (t.unread || 0), 0), threads: IB.length, sus: X.size,
            chatDay: chat ? chat.day : null, chatTotal: chat ? chat.total : null, bans: chat ? chat.bans.length : null, paid, free: FU.length, whop: FU.filter(u => whList(u).some(w => WHOP_OK.has(w.st) && (w.until || 0) > now)).length, conv: FU.length ? Math.round(1000 * paid / FU.length) / 10 : null, checkout: !!this.env.WHOP_API_KEY,
            backed: FU.reduce((a, u) => a + (u.bk || []).length, 0), backers: FU.filter(u => (u.bk || []).length).length, cotd1: days[13].cv, alerts: al ? al.subs : null, alertsSent: al ? al.sent : null, bySrc, src7 },
          days, users: users.sort((a, b) => b.seen - a.seen || b.at - a.at), cfg: { lgOpen: !!cfg.lgOpen, envOpen: this.env.LG_OPEN === 'yes', store: this.env.STORE_ON === 'yes' } }, 200, H); }
      case 'user': { const u = await need(), B = [...(await S.list({ prefix: 'b:' + key + ':' })).values()].sort((a, b) => b.ts - a.ts), C = [...(await S.list({ prefix: 'c:' + key + ':' })).values()].sort((a, b) => b.ts - a.ts), lg = [];
        for (const lid of (u.lgs || [])) { const g = await S.get('G:' + lid), e = await S.get('e:' + lid + ':' + key); if (g && e) lg.push({ lid, name: g.name, status: lgStatus(g, now), bal: e.bal, start: e.start, w: e.w, l: e.l }); }
        const ses = [...(await S.list({ prefix: 's:' })).values()].filter(x => x.key === key && x.exp > now).length;
        return json({ user: { name: u.name, owner: !!u.owner, at: u.at, seen: u.seen || 0, visits: u.visits || 0, src: u.src || null, pub: !!u.pub, cap: !!u.cap, wallet: ddWallet(u), rec: ddRecord(B), xp: u.xp || 0, rank: rankOf(u.xp || 0), trophies: u.tr || {}, xplog: (u.xpl || []).slice(-20).reverse(), note: u.note || '', sus: !!(await S.get('X:' + key)), sessions: ses, vip: u.vip || 0, vipHand: u.vipHand == null ? null : u.vipHand, whop: u.whop || null, whops: whList(u), access: accessOf(u, now), bk: u.bk || [] },
          bets: B.slice(0, 40), runs: C.slice(0, 20), leagues: lg, inbox: ((await S.get('ib:' + key)) || { msgs: [] }).msgs.slice(-50) }, 200, H); }
      case 'grant': case 'take': { const u = await need(), amt = Math.round(+b.amount * 100) / 100; if (!(amt > 0 && amt <= 1e6)) return json({ error: 'amount' }, 400, H); const w = ddWallet(u);
        if (act === 'grant') { w.bal = Math.round((w.bal + amt) * 100) / 100; if (b.kind === 'prize') w.prize = Math.round(((w.prize || 0) + amt) * 100) / 100; else w.bought = Math.round(((w.bought || 0) + amt) * 100) / 100; }
        else { w.bal = Math.max(0, Math.round((w.bal - amt) * 100) / 100); } u.dd = w; u.xpl = [...(u.xpl || []), { t: now, xp: 0, dd: act === 'grant' ? amt : -amt, why: act === 'grant' ? (b.kind === 'prize' ? '🎁 From the desk' : '➕ Added by the desk') : '➖ Adjusted by the desk' }].slice(-40); await S.put('u:' + key, u); this._bd = null; return json({ wallet: w }, 200, H); }
      case 'xp': { const u = await need(), n = Math.round(+b.amount); if (!n || Math.abs(n) > 100000) return json({ error: 'amount' }, 400, H); u.xp = Math.max(0, (u.xp || 0) + n); u.xpl = [...(u.xpl || []), { t: now, xp: n, dd: 0, why: n > 0 ? '⭐ Bonus from the desk' : 'XP adjusted by the desk' }].slice(-40); await S.put('u:' + key, u); return json({ xp: u.xp }, 200, H); }
      case 'note': { const u = await need(); u.note = str(b.note, 300); await S.put('u:' + key, u); return json({ ok: true }, 200, H); }
      case 'cap': { const u = await need(); u.cap = b.on === true; if (u.cap) u.pub = true; await S.put('u:' + key, u); this._bd = null; return json({ ok: true, cap: u.cap, pub: !!u.pub }, 200, H); }
      case 'suspend': { const u = await need(); if (u.owner) return json({ error: 'not the owner' }, 400, H); await S.put('X:' + key, { at: now, why: str(b.why, 200) }); const ses = [...(await S.list({ prefix: 's:' }))].filter(([, v]) => v.key === key).map(([k]) => k); if (ses.length) await S.delete(ses); await room({ act: 'ban', name: u.name }); return json({ ok: true }, 200, H); }
      case 'unsuspend': { await S.delete('X:' + key); await room({ act: 'unban', name: key }); return json({ ok: true }, 200, H); }
      case 'signout': { const ses = [...(await S.list({ prefix: 's:' }))].filter(([, v]) => v.key === key && !v.owner).map(([k]) => k); if (ses.length) await S.delete(ses); return json({ ok: true, n: ses.length }, 200, H); }
      case 'delete': { const u = await need(); if (u.owner) return json({ error: 'the owner account stays' }, 400, H);
        for (const pre of ['t:', 'b:', 'o:', 'c:', 'r:']) { const L = await S.list({ prefix: pre + key + ':' }); if (L.size) await S.delete([...L.keys()]); }
        { const E = await S.list({ prefix: 'e:' }); const mine = [...E.keys()].filter(k => k.endsWith(':' + key)); if (mine.length) await S.delete(mine); }
        const ses = [...(await S.list({ prefix: 's:' }))].filter(([, v]) => v.key === key).map(([k]) => k); if (ses.length) await S.delete(ses); await S.delete(['u:' + key, 'ib:' + key, 'X:' + key]); this._bd = null; return json({ ok: true }, 200, H); }
      case 'inbox': { const T = [...(await S.list({ prefix: 'ib:' }))].map(([k, t]) => ({ key: k.slice(3), name: t.name, last: t.last || 0, unread: t.unread || 0, n: t.msgs.length, preview: (t.msgs[t.msgs.length - 1] || {}).text || '', from: (t.msgs[t.msgs.length - 1] || {}).from, vip: !!t.vip, seat: !!(t.seat && (t.msgs[t.msgs.length - 1] || {}).seat) }))
        .sort((a, b) => (+(b.vip && b.unread > 0) - +(a.vip && a.unread > 0)) || b.unread - a.unread || b.last - a.last); return json({ threads: T }, 200, H); }   /* v3.5.51 · Yearly members' unread first: the priority line */
      case 'thread': { const t = await S.get('ib:' + key); if (!t) return json({ thread: { name: b.name, msgs: [] } }, 200, H); t.unread = 0; await S.put('ib:' + key, t); return json({ thread: { name: t.name, msgs: t.msgs.slice(-100) } }, 200, H); }
      case 'reply': { const u = await need(), text = String(b.text || '').replace(/[<>]/g, '').trim().slice(0, 2000); if (!text) return json({ error: 'write a reply' }, 400, H);
        const t = (await S.get('ib:' + key)) || { name: u.name, msgs: [], unread: 0, uread: 0 }; t.msgs.push({ from: 'desk', text, t: now }); t.msgs = t.msgs.slice(-200); t.uread = (t.uread || 0) + 1; t.unread = 0; t.last = now; await S.put('ib:' + key, t); return json({ thread: { name: t.name, msgs: t.msgs.slice(-100) } }, 200, H); }
      case 'broadcast': { const text = String(b.text || '').replace(/[<>]/g, '').trim().slice(0, 2000); if (!text) return json({ error: 'write a message' }, 400, H); const U = [...(await S.list({ prefix: 'u:' }))].filter(([, u]) => !u.owner); let n = 0;
        for (const [k, u] of U) { const kk = k.slice(2), t = (await S.get('ib:' + kk)) || { name: u.name, msgs: [], unread: 0, uread: 0 }; t.msgs.push({ from: 'desk', text, t: now, all: true }); t.msgs = t.msgs.slice(-200); t.uread = (t.uread || 0) + 1; t.last = Math.max(t.last || 0, 0) || now; await S.put('ib:' + kk, t); n++; } return json({ ok: true, n }, 200, H); }
      case 'chat': { const r = await room({ act: b.sub || 'list', id: b.id, name: b.name, mins: b.mins, uses: b.uses, code: b.code }); return r ? json(r, 200, H) : json({ error: 'the chat can’t be reached' }, 503, H); }
      case 'cfg': { const c = (await S.get('cfg')) || {}; if (typeof b.lgOpen === 'boolean') c.lgOpen = b.lgOpen; await S.put('cfg', c); this._lgs = null; return json({ cfg: c }, 200, H); }
      default: return json({ error: 'unknown action' }, 400, H); }
    } catch (e) { return json({ error: e.message || 'server' }, e.st || 500, H); } }
  async board(H) { if (this._bd && this.now() - this._bd.t < 60e3) return json(this._bd.v, 200, H); const U = await this.ctx.storage.list({ prefix: 'u:' });
    /* (v3.5.14 · a bought run's balance is still the player's money: it counts while the run is live) */
    const inRun = {}; for (const [ck, r] of await this.ctx.storage.list({ prefix: 'c:' })) { if (r && r.status === 'live' && r.buyIn) { const k = ck.split(':')[1]; inRun[k] = r2((inRun[k] || 0) + (+r.bal || 0)); } }
    /* v3.5.62 · the record and ROI come from every settled bet row (ddRecord), the same count as the member's public record and My tickets */
    const BB = {}; for (const [bk, x] of await this.ctx.storage.list({ prefix: 'b:' })) { const k = bk.split(':')[1]; (BB[k] || (BB[k] = [])).push(x); }
    const rows = [...U.entries()].map(([uk, u]) => { const W = ddWallet(u), ir = (inRun[uk.slice(2)] || 0) + (+W.bk || 0), R = ddRecord(BB[uk.slice(2)]); return { name: u.name, bal: r2(W.bal + ir), bought: W.bought, earned: Math.round((W.bal + ir - W.bought) * 100) / 100, w: R.w, l: R.l, p: R.p, roi: R.roi, ...(u.pub || u.cap ? { pub: true } : {}), ...(u.cap ? { cap: true } : {}) }; })
      .sort((a, b) => b.earned - a.earned).slice(0, 50); const v = { rows, n: U.size }; this._bd = { t: this.now(), v }; return json(v, 200, H); }
  /* v3.3 · the Open Scoreboard (Nov 19, the growth playbook): a member's record, public when they switch it on (or the desk verifies
     them as a capper). Every settled D$ bet with the moment it was placed and when each game started, so anyone can see it was in
     before the game; open bets only when the member chooses to show them. A private profile shows only what the leaderboard does. */
  async profile(name, H) { const key = String(name || '').trim().toLowerCase(); if (!/^[a-z0-9][a-z0-9 _.-]{1,19}$/.test(key)) return json({ error: 'no such member' }, 404, H);
    const S = this.ctx.storage, u = await S.get('u:' + key); if (!u || await S.get('X:' + key)) return json({ error: 'no such member' }, 404, H);
    const W = ddWallet(u), base = { name: u.name, since: u.at || 0, cap: !!u.cap, rank: rankOf(u.xp || 0).name, xp: u.xp || 0, trophies: u.tr || {}, earned: Math.round((W.bal - W.bought) * 100) / 100 };
    const B = [...(await S.list({ prefix: 'b:' + key + ':' })).values()].sort((a, b) => b.ts - a.ts), done = B.filter(x => x.status !== 'open');
    const R = ddRecord(done), out = { ...base, w: R.w, l: R.l, p: R.p, roi: R.roi };
    if (!u.pub && !u.cap) return json({ ...out, private: true }, 200, H);
    const show = x => ({ ts: x.ts, status: x.status, stake: x.stake, dec: x.dec, back: x.back == null ? null : x.back, mode: x.mode, ctx: x.run ? 'challenge' : x.lg ? 'league' : 'wallet', legs: (x.legs || []).map(l => ({ sp: l.sp, game: l.game, pick: l.pick, price: l.price, ...(l.x ? { x: l.x } : {}), t: l.t, res: l.res || null })) });
    return json({ ...out, settled: done.slice(0, 25).map(show), open: u.pubOpen ? B.filter(x => x.status === 'open').slice(0, 15).map(show) : null, openHidden: !u.pubOpen && B.some(x => x.status === 'open') }, 200, H); }
  async grant(s, b, H) { const admin = this.env.ADMIN_CODE; if (!s.owner && !(typeof admin === 'string' && admin.length >= 24 && await sameSecret(String(b.code || ''), admin))) return json({ error: 'owner only' }, 403, H);
    const S = this.ctx.storage, key = String(b.name || '').trim().toLowerCase(), u = await S.get('u:' + key); if (!u) return json({ error: 'no such member' }, 404, H);
    const amt = Math.round(+b.amount); if (!(amt > 0 && amt <= 100000)) return json({ error: 'amount' }, 400, H); const W = ddWallet(u); W.bal += amt; W.bought += amt; u.dd = W; await S.put('u:' + key, u); this._bd = null; return json({ wallet: W }, 200, H); }
  async save(s, b, H) { const t = cleanTicket(b.ticket); if (!t) return json({ error: 'a ticket needs at least one leg' }, 400, H);
    const S = this.ctx.storage, pre = 't:' + s.key + ':', k = pre + t.id;
    if (!(await S.get(k))) { const L = await S.list({ prefix: pre }); if (L.size >= TIX_MAX) { const old = [...L.entries()].sort((a, b) => a[1].ts - b[1].ts)[0]; await S.delete(old[0]); } }
    await S.put(k, t); return json({ ticket: t }, 200, H); }
}
