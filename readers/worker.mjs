/* IronSilk Weekly · reader usernames (a small Cloudflare Worker + one Durable Object).
   Readers sign in with Firebase. Firebase knows emails, not usernames, so this keeps "username → account" and nothing else:
   no names, phones, addresses or passwords. A password that passes through is checked with Firebase and forgotten.
   Routes (all POST, all JSON):
     /check  { name }              → { free }                    is a username free (sign-up)
     /login  { name, pass }        → { email }                   only after Firebase accepts the password; 401 for anything else
     /reset  { name }              → { ok }                      Firebase emails the reset link; the answer never says if the name exists
     /claim  { token, name }       → { ok } or 409               a signed-in reader takes or changes their username
     /import { token, list }       → { added, clash }            editor only
     /drop   { token, uid }        → { ok }                      editor only, when a reader is removed
   Who the editor is comes from the Firestore rules: the caller's own sign-in is shown to Firestore, and Firestore says yes or no.
   No secrets. The Firebase web key below is the public one already in index.html. Nothing is logged. */
const KEY = 'AIzaSyALLxWsZ7VEXGXAZYvrS6uoPObJXqrap98', PROJECT = 'ironsilk-weekly', SITE = 'https://ironsilkweekly.com';
const NAME = /^[a-z0-9_.]{3,20}$/, EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, UID = /^[A-Za-z0-9_-]{6,128}$/;
const MIN = 60e3, MISS_MAX = 8, MISS_MS = 15 * MIN, IMPORT_MAX = 500;
/* per address: [how many, in how long] */
const LIMITS = { check: [40, 5 * MIN], login: [30, 15 * MIN], reset: [8, 60 * MIN], claim: [20, 15 * MIN], import: [60, 15 * MIN], drop: [120, 15 * MIN] };
const allowed = env => String(env.ALLOW_ORIGINS || SITE).split(',').map(s => s.trim());
const cors = (req, env) => { const o = req.headers.get('origin') || '', a = allowed(env);
  return { 'access-control-allow-origin': a.includes(o) ? o : a[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST,OPTIONS', 'access-control-max-age': '86400', vary: 'origin' }; };
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const low = v => String(v == null ? '' : v).trim().toLowerCase();

export default { async fetch(req, env) {
  const H = cors(req, env);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  const op = new URL(req.url).pathname.slice(1);
  if (req.method !== 'POST' || !Object.hasOwn(LIMITS, op)) return json({ error: 'not found' }, 404, H);
  if (!allowed(env).includes(req.headers.get('origin') || '')) return json({ error: 'not allowed' }, 403, H);
  return env.NAMES.get(env.NAMES.idFromName('readers')).fetch(req);
} };

export class Names {
  constructor(ctx, env, deps = {}) { this.ctx = ctx; this.env = env; this.now = deps.now || (() => Date.now()); this.net = deps.fetch || ((...a) => fetch(...a)); this.seen = new Map(); }

  async fetch(req) {
    const H = cors(req, this.env), op = new URL(req.url).pathname.slice(1), say = (o, s = 200) => json(o, s, H);
    const ip = req.headers.get('cf-connecting-ip') || 'none';
    if (!this.room(op, ip)) return say({ error: 'slow down' }, 429);
    let b; try { const t = await req.text(); if (t.length > (op === 'import' ? 200e3 : 8e3)) return say({ error: 'too long' }, 413); b = JSON.parse(t); } catch (e) { return say({ error: 'bad' }, 400); }
    if (!b || typeof b !== 'object') return say({ error: 'bad' }, 400);
    try { return await this[op](b, say); } catch (e) { return say({ error: 'try again' }, 503); }
  }

  /* how often one address may ask */
  room(op, ip) { const [max, ms] = LIMITS[op], k = op + ':' + ip, t = this.now(); if (this.seen.size > 5000) this.seen.clear();
    const r = this.seen.get(k); if (!r || t - r.t > ms) { this.seen.set(k, { t, n: 1 }); return true; } return ++r.n <= max; }

  /* Firebase's own sign-in service, the same one the site talks to */
  async auth(what, body) {
    const r = await this.net((this.env.AUTH_BASE || 'https://identitytoolkit.googleapis.com') + '/v1/accounts:' + what + '?key=' + KEY,
      { method: 'POST', headers: { 'content-type': 'application/json', referer: SITE + '/' }, body: JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, j, why: String((j.error && j.error.message) || '') };
  }
  async who(token) { if (typeof token !== 'string' || token.length < 20 || token.length > 5000) return null;
    const r = await this.auth('lookup', { idToken: token }), u = r.ok && r.j.users && r.j.users[0];
    return u && UID.test(u.localId || '') && u.email ? { uid: u.localId, email: low(u.email) } : null; }
  /* the rules let only the editor open tips: a record that isn't there reads as "not found" for the editor and "denied" for anyone else */
  async editor(token) { if (typeof token !== 'string' || token.length < 20 || token.length > 5000) return false;
    const r = await this.net((this.env.FS_BASE || 'https://firestore.googleapis.com') + '/v1/projects/' + (this.env.PROJECT || PROJECT) + '/databases/(default)/documents/tips/editor-check', { headers: { authorization: 'Bearer ' + token } });
    return r.status === 404 || r.status === 200; }

  async check(b, say) { const n = low(b.name); return say({ free: NAME.test(n) && !(await this.ctx.storage.get('n:' + n)) }); }

  async login(b, say) {
    const S = this.ctx.storage, n = low(b.name), pass = typeof b.pass === 'string' ? b.pass : '', no = () => say({ error: 'no match' }, 401);
    if (!NAME.test(n) || !pass || pass.length > 1000) return no();
    const rec = await S.get('n:' + n); if (!rec) return no();
    const t = this.now(), kept = await S.get('m:' + n), m = kept && t - kept.t <= MISS_MS ? kept : null;
    if (m && m.n >= MISS_MAX) return say({ error: 'slow down' }, 429);
    const r = await this.auth('signInWithPassword', { email: rec.email, password: pass, returnSecureToken: true });
    if (r.ok) { if (kept) await S.delete('m:' + n); return say({ email: rec.email }); }
    if (/^TOO_MANY/.test(r.why)) return say({ error: 'slow down' }, 429);
    if (r.status >= 500 || !r.why) return say({ error: 'try again' }, 503);
    await S.put('m:' + n, m ? { t: m.t, n: m.n + 1 } : { t, n: 1 });
    return no();
  }

  async reset(b, say) {
    const S = this.ctx.storage, n = low(b.name), rec = NAME.test(n) ? await S.get('n:' + n) : null, t = this.now();
    if (rec) { let q = await S.get('q:' + n); if (q && t - q.t > 60 * MIN) q = null;
      if (!q || q.n < 3) { await S.put('q:' + n, q ? { t: q.t, n: q.n + 1 } : { t, n: 1 }); await this.auth('sendOobCode', { requestType: 'PASSWORD_RESET', email: rec.email }); } }
    return say({ ok: true });
  }

  /* one username per account, first come first served */
  async take(n, uid, email) {
    const S = this.ctx.storage, rec = await S.get('n:' + n); if (rec && rec.uid !== uid) return false;
    const old = await S.get('u:' + uid); if (old && old !== n) await S.delete('n:' + old);
    await S.put('n:' + n, { uid, email }); await S.put('u:' + uid, n); return true;
  }
  async claim(b, say) {
    const n = low(b.name); if (!NAME.test(n)) return say({ error: 'bad name' }, 400);
    const u = await this.who(b.token); if (!u) return say({ error: 'sign in first' }, 401);
    return (await this.take(n, u.uid, u.email)) ? say({ ok: true }) : say({ error: 'taken' }, 409);
  }

  async import(b, say) {
    if (!Array.isArray(b.list) || b.list.length > IMPORT_MAX) return say({ error: 'bad' }, 400);
    if (!(await this.editor(b.token))) return say({ error: 'editor only' }, 403);
    let added = 0, clash = 0, skipped = 0;
    for (const x of b.list) { const n = low(x && x.name), email = low(x && x.email), uid = String((x && x.uid) || '');
      if (!NAME.test(n) || !EMAIL.test(email) || !UID.test(uid)) { skipped++; continue; }
      if (await this.take(n, uid, email)) added++; else clash++; }
    return say({ added, clash, skipped });
  }
  async drop(b, say) {
    if (!UID.test(String(b.uid || ''))) return say({ error: 'bad' }, 400);
    if (!(await this.editor(b.token))) return say({ error: 'editor only' }, 403);
    const S = this.ctx.storage, n = await S.get('u:' + b.uid); if (n) await S.delete('n:' + n); await S.delete('u:' + b.uid);
    return say({ ok: true });
  }
}
