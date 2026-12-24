/* v3.5.101b · Dec 24, Chris: "Why is there never any games in the this weeks lane leaders". The autopilot re-sends the members' card it was
   handed earlier; that copy can carry a board built before the machine had its lane leaders and proven pairs (board.bx). On the same card
   day, a board without bx keeps the last bx the server was given for that board day. Fake storage, no network. */
import { Accounts } from './chat/worker.mjs';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
function storage() { const m = new Map(); const sorted = () => [...m.keys()].sort();
  return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); },
    list: async ({ prefix = '' } = {}) => new Map(sorted().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) }; }
let clock = Date.parse('2026-12-24T16:00:00Z');
const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1' };
const ctx = { storage: storage() }; const A = new Accounts(ctx, env, { now: () => clock });
let ip = 1; const call = async (path, body, hdr = {}) => { const r = await A.fetch(new Request('https://x.test' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '9.9.7.' + (ip++ % 250), ...hdr }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
const BX = { pr: [['Judge', 'Scout', 14, 5, 6.2]], wk: { 'nfl|spread|dog': ['Judge', 7, 3, 3.5] }, nm: { Judge: 'The Judge', Scout: 'The Scout' } };
const card = (d, bx, g = 1) => ({ today: { d, picks: [{ sp: 'nfl', pick: 'PHI +6.5', start: d + 'T23:00:00Z' }] }, board: { d, games: Array.from({ length: g }, (_, i) => ({ sp: 'nfl', game: 'G' + i, picks: [], calls: {} })), ...(bx ? { bx } : {}) } });
const board = async () => ctx.storage.get('card:board');
let r = await call('/acct/card/own', { token: own, card: card('2026-12-24', BX) });
T('the machine\'s card with lane leaders lands', r.status === 200 && (await board()).bx && (await board()).bx.wk['nfl|spread|dog'][0] === 'Judge', JSON.stringify(r.j));
clock += 10 * 60e3; r = await call('/acct/card/own', { token: own, card: card('2026-12-24', null, 2) });
const b2 = await board();
T('a later copy of the same day without bx keeps the lane leaders and pairs', r.status === 200 && b2.bx && b2.bx.pr.length === 1 && b2.bx.wk['nfl|spread|dog'], JSON.stringify(b2.bx));
T('…and the rest of that later board still replaces the old one', b2.games.length === 2, b2.games.length);
clock += 10 * 60e3; const BX2 = { pr: [], wk: { 'nba|total|under': ['Coach', 12, 7, 3.9] }, nm: {} };
await call('/acct/card/own', { token: own, card: card('2026-12-24', BX2) });
T('a newer bx replaces the older one', JSON.stringify((await board()).bx) === JSON.stringify(BX2), JSON.stringify((await board()).bx));
clock = Date.parse('2026-12-25T15:00:00Z'); await call('/acct/card/own', { token: own, card: card('2026-12-25', null) });
T('a new day never carries yesterday\'s lane leaders', !(await board()).bx, JSON.stringify((await board()).bx));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
