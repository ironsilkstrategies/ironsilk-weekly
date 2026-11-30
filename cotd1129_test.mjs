/* v94 / machine v3.5.42 · Nov 29, Chris: "create the character of the day to tail for the public page… The character of the day's picks are
   free for subscribers who sign up… pick a character that is hot and the top choice for the day by what kind of week it's having… valuing
   his confidence heavy as well as his bankroll.. but it should be the official picks". The rule (desk/cotd-pick.js, one copy for the app
   and one for the autopilot, byte for byte; the phone's desk-core.js keeps the same rule), the hand-over (the autopilot signs it like the
   pulse; the chat worker gives the picks to anyone signed in), and the phone naming it. No network. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module'; import { createHmac } from 'node:crypto';
const require = createRequire(import.meta.url); const { JSDOM } = require('jsdom');
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 600) : ''}`);
const { cotdPick, cotdScore, weekOf, COTD_W } = await import(path.join(W, 'desk/cotd-pick.js'));
const D = '2026-11-29';
const gp = (pick, p, o = {}) => ({ kind: 'game', sp: 'nba', game: 'A@B', pick, price: -110, p, start: '2026-11-30T01:00Z', hit: null, ...o });
const C = [
  { v: 'A', name: 'The Alpha', week: { w: 6, l: 1, u: 2.6 }, picks: [gp('A1 ML', 0.66), gp('A2 ML', 0.70)] },          /* 20×0.18 + 2.6 = 6.2 */
  { v: 'B', name: 'The Bravo', week: { w: 5, l: 5, u: 0.4 }, picks: [gp('B1 ML', 0.80)] },                              /* 20×0.30 + 0.4 = 6.4 */
  { v: 'C', name: 'The Charlie', week: { w: 8, l: 2, u: 5 }, picks: [] },                                               /* no official pick today */
  { v: 'D', name: 'The Delta', week: { w: 2, l: 0, u: 1.8 }, picks: [gp('D1 ML', 0.9)] },                                /* only 2 graded this week */
  { v: 'E', name: 'The Echo', week: { w: 4, l: 6, u: -1.2 }, picks: [gp('E1 ML', 0.95)] },                               /* cold this week */
  { v: 'F', name: 'The Foxtrot', week: { w: 7, l: 3, u: 3 }, picks: [{ kind: 'prop', sp: 'nba', pick: 'X 20+ PTS', p: 0.9 }] } ];   /* props aren't official game picks */
try {
  T('the app and the autopilot carry the same rule, byte for byte', fs.readFileSync(path.join(W, 'desk/cotd-pick.js'), 'utf8') === fs.readFileSync(path.join(W, 'autopilot/cotd-pick.mjs'), 'utf8'));
  const K = cotdPick({ today: { d: D }, characters: C });
  T('confidence weighs heavy: The Bravo (80% sure, +0.4u week) edges The Alpha (68%, +2.6u week): 6.4 to 6.2', K && K.c.v === 'B' && Math.abs(K.s - 6.4) < 1e-9 && Math.abs(cotdScore(C[0], D).s - 6.2) < 1e-9, K && `${K.c.v} ${K.s}`);
  T('…a big week still counts: give The Alpha a +3u week and it takes it (6.6)', cotdPick({ today: { d: D }, characters: [{ ...C[0], week: { w: 7, l: 1, u: 3 } }, C[1]] }).c.v === 'A');
  T('only official game picks today, hot this week (in the green, 3+ graded): no-pick, thin, cold and props-only characters never qualify', ['C', 'D', 'E', 'F'].every(v => cotdScore(C.find(c => c.v === v), D) === null));
  T('nobody qualifies → no Character of the Day (the card stays hidden)', cotdPick({ today: { d: D }, characters: C.slice(2) }) === null);
  T('the desk\'s own name for today wins when it gives one', cotdPick({ today: { d: D }, cotd: { d: D, v: 'A', cf: 0.68, week: { w: 6, l: 1, u: 2.6 } }, characters: C }).c.v === 'A');
  T('…but a name from another day doesn\'t', cotdPick({ today: { d: D }, cotd: { d: '2026-11-28', v: 'A' }, characters: C }).c.v === 'B');
  T('an older page with no week: the week comes from its recent results (official game picks, last 7 days)', JSON.stringify(weekOf({ recent: [{ d: '2026-11-28', kind: 'game', price: -110, r: 'win' }, { d: '2026-11-27', kind: 'game', price: 150, r: 'win' }, { d: '2026-11-26', kind: 'game', price: -120, r: 'loss' }, { d: '2026-11-25', kind: 'prop', r: 'loss' }, { d: '2026-11-21', kind: 'game', price: -110, r: 'loss' }, { d: D, kind: 'game', price: -110, r: 'loss' }] }, D)) === JSON.stringify({ w: 2, l: 1, u: 1.41 }));
  T('the weight is 20 (each 0.05 of confidence counts like a unit)', COTD_W === 20);
  /* the autopilot: who from the public page, picks from the full one, only to the chat worker */
  process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
  const Pu = await import(path.join(W, 'autopilot/pulse.mjs'));
  const V = { today: { d: D }, characters: C.map(c => ({ ...c, picks: c.picks.map(p => p.kind === 'prop' ? p : { hidden: true, kind: 'game', sp: p.sp, start: p.start, unlockAt: 1 }) })), cotd: { d: D, v: 'B', cf: 0.8, week: C[1].week } };
  const o = Pu.cotdOf(V, { characters: C });
  T('the autopilot names it from the public page and takes its picks from the full one', o && o.v === 'B' && o.d === D && o.picks.length === 1 && o.picks[0].pick === 'B1 ML' && o.picks[0].p === 0.8, JSON.stringify(o));
  const sent = []; const fetch = async (u, init) => { sent.push({ u, h: init.headers, b: JSON.parse(init.body) }); return { ok: true, status: 200 }; };
  const n1 = await Pu.cotdSend(V, { characters: C }, { pushCode: 'owner-code', fetch }, {}), n2 = await Pu.cotdSend(V, { characters: C }, { pushCode: 'owner-code', fetch }, {});
  T('…sends it to the chat worker once (signed with the HMAC of the owner code, never the code), and not again unchanged', n1 === 1 && n2 === 0 && sent.length === 1 && /\/acct\/cotd\/put$/.test(sent[0].u) && sent[0].h['x-push-key'] === createHmac('sha256', 'owner-code').update('thedesk-push-v1').digest('hex') && !JSON.stringify(sent[0]).includes('owner-code'), JSON.stringify(sent[0] && sent[0].h));
  T('…and nothing without the owner code set', await Pu.cotdSend(V, { characters: C }, { pushCode: '', fetch }, {}) === 0);
  /* the chat worker: anyone signed in reads it; only the autopilot's signed hand-over writes it */
  const { Accounts } = await import(path.join(W, 'chat/worker.mjs'));
  const m = new Map(), storage = { m, get: async k => m.get(k), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '' } = {}) => new Map([...m.keys()].sort().filter(k => k.startsWith(prefix)).map(k => [k, m.get(k)])) };
  const A = new Accounts({ storage }, { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'owner-code' }, { now: () => Date.parse('2026-11-29T20:00:00Z') });
  const call = async (p, body, h = {}) => { const r = await A.fetch(new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '203.0.113.9', ...h }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  let r = await call('/acct/cotd/put', sent[0].b);
  T('the hand-over without the key is refused', r.status === 403);
  r = await call('/acct/cotd/put', sent[0].b, { 'x-push-key': 'nope' });
  T('…and with a wrong key', r.status === 403);
  r = await call('/acct/cotd/put', { ...sent[0].b, picks: [...sent[0].b.picks, { sp: 'nba', pick: '<b>x</b>'.repeat(30), price: 'x', start: 'y' }] }, { 'x-push-key': sent[0].h['x-push-key'] });
  T('…the signed one is kept, cleaned and capped (text cut to size, a bad price becomes empty)', r.status === 200 && r.j.n === 2 && m.get('cotd').picks[1].pick.length === 80 && m.get('cotd').picks[1].price === null, JSON.stringify(r));
  r = await call('/acct/cotd', {});
  T('reading it needs an account', r.status === 401);
  const su = await call('/acct/signup', { name: 'Free Fan', pass: 'longenough1', age21: true });
  r = await call('/acct/cotd', { token: su.j.token });
  T('…a free account reads today\'s picks', r.status === 200 && r.j.v === 'B' && r.j.d === D && r.j.picks[0].pick === 'B1 ML', JSON.stringify(r.j).slice(0, 200));
  /* the phone names it the same way, and keeps it once the card has locked */
  let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
  html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (mm, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
  const NOW = Date.parse('2026-11-29T20:00:00Z');
  const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) {
    const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
    x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
  await new Promise(rr => setTimeout(rr, 1500));
  w.__C = C; const k1 = w.eval(`cotdOf(window.__C,'${D}',false)`);
  T('the phone names the same one (The Bravo), with its confidence, its week and today\'s count', k1 && k1.v === 'B' && k1.cf === 0.8 && k1.week.u === 0.4 && k1.n === 1 && w.eval(`get('d4.cotd',null)`) === null, JSON.stringify(k1));
  const k2 = w.eval(`cotdOf(window.__C,'${D}',true)`); w.__C2 = [{ ...C[0], week: { w: 9, l: 0, u: 8 } }, C[1]]; const k3 = w.eval(`cotdOf(window.__C2,'${D}',true)`);
  T('…once the card locks it keeps it all day, even if another character heats up', k2.v === 'B' && JSON.stringify(w.eval(`get('d4.cotd',null)`)) === JSON.stringify({ d: D, v: 'B' }) && k3.v === 'B', JSON.stringify([k2, k3]));
  T('every character carries its week on the page (the desk counts it from its official picks)', /week:\{w:ww,l:wl,u:\+wu\.toFixed\(2\)(,br:pubBookWeek\(wkB\))?\}/.test(fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8')));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 700)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
