/* v3.5.85 · Dec 14, Chris: "I got 6 open tickets on the machine but on the public app it's only showing 5". The machine sends its
   LongShots straight to the server; the autopilot re-sends the whole card every few minutes from the copy it was handed earlier.
   The server must keep the newer LongShot list on the same card day, whoever writes last. Fake storage, no network. */
import { Accounts } from './chat/worker.mjs';
import { pushKeyOf } from './chat/push-do.mjs';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
function storage() { const m = new Map(); const sorted = () => [...m.keys()].sort();
  return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); },
    list: async ({ prefix = '' } = {}) => new Map(sorted().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) }; }
let clock = Date.parse('2026-12-15T00:10:00Z');
const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1' };
const ctx = { storage: storage() }; const A = new Accounts(ctx, env, { now: () => clock });
let ip = 1; const call = async (path, body, hd = {}) => { const r = await A.fetch(new Request('https://x.test' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '9.9.7.' + (ip++ % 250), ...hd }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
const sk = await pushKeyOf(env.ADMIN_CODE);
const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
T('the owner signs in', !!own);
const tk = (id, legs = 3) => ({ id, name: id, res: 'Pending', legs: Array.from({ length: legs }, (_, i) => ({ sp: 'nba', pick: 'Leg ' + i, day: '2026-12-14' })) });
const card = (d, founder, extra = 'v1') => ({ today: { d, picks: [{ sp: 'nba', pick: 'Knicks -4' }], note: extra }, board: { rows: [extra] }, ...(founder === undefined ? {} : { founder }) });
const F5 = { tix: ['a', 'b', 'c', 'd', 'e'].map(x => tk(x)), rec: {}, at: Date.parse('2026-12-15T00:05:00Z') };
const F6 = { tix: ['f', 'a', 'b', 'c', 'd', 'e'].map(x => tk(x, x === 'f' ? 13 : 3)), rec: {}, at: Date.parse('2026-12-15T00:13:50Z') };
const tixOf = async () => ((await call('/acct/card', { token: own })).j.card.founder || {}).tix || [];
/* the autopilot's copy (5 LongShots) arrives first, then the machine sends the sixth straight to the server */
let r = await call('/acct/card/put', { sig: 'w1', card: card('2026-12-14', F5) }, { 'x-push-key': sk });
T('the autopilot hands over the card with 5 LongShots', r.status === 200 && (await tixOf()).length === 5, JSON.stringify(r.j));
clock += 60e3; r = await call('/acct/card/own', { token: own, sig: 'm1', card: card('2026-12-14', F6) });
T('the machine sends the new 13-leg ticket: the app sees 6', r.status === 200 && (await tixOf()).length === 6 && !r.j.founderKept, JSON.stringify(r.j));
/* the bug: the autopilot's next pass re-sends its older copy */
clock += 5 * 60e3; r = await call('/acct/card/put', { sig: 'w1', card: card('2026-12-14', F5, 'v2') }, { 'x-push-key': sk });
let t = await tixOf();
T('the autopilot\'s older copy no longer takes the sixth ticket away', r.status === 200 && t.length === 6 && t[0].id === 'f' && t[0].legs.length === 13 && r.j.founderKept === true, JSON.stringify(r.j) + ' ' + t.length);
const C = (await call('/acct/card', { token: own })).j.card;
T('…while the rest of the autopilot\'s card still goes through (newer picks, board)', C.today.note === 'v2' && C.board.rows[0] === 'v2', JSON.stringify(C.today));
/* a copy with no LongShot stamp (a phone still on 3.5.84) never replaces a stamped list */
clock += 60e3; r = await call('/acct/card/put', { sig: 'w0', card: card('2026-12-14', { tix: [tk('a')], rec: {} }) }, { 'x-push-key': sk });
T('an unstamped LongShot list (older machine build) doesn\'t replace a stamped one', (await tixOf()).length === 6 && r.j.founderKept === true);
clock += 60e3; r = await call('/acct/card/put', { sig: 'w0', card: card('2026-12-14') }, { 'x-push-key': sk });
T('a card with no LongShot section keeps the stamped list', (await tixOf()).length === 6);
/* the machine itself moves on: a hidden ticket, a graded leg, a newer list always wins */
const F5b = { tix: F6.tix.slice(1), rec: {}, at: F6.at + 20 * 60e3 };
clock += 60e3; r = await call('/acct/card/own', { token: own, sig: 'm2', card: card('2026-12-14', F5b) });
T('a newer list from the machine (a ticket hidden) replaces the older one', (await tixOf()).length === 5 && !r.j.founderKept);
const F7 = { tix: [...F6.tix, tk('g')], rec: {}, at: F5b.at + 60e3 };
clock += 60e3; r = await call('/acct/card/put', { sig: 'w3', card: card('2026-12-14', F7) }, { 'x-push-key': sk });
T('the autopilot carrying a newer list than the server has: its list goes in', (await tixOf()).length === 7 && !r.j.founderKept);
/* before this change both sides sent no stamp: same as before, the last write wins */
const ctx2 = { storage: storage() }; const B = new Accounts(ctx2, env, { now: () => clock });
const call2 = async (path, body, hd = {}) => { const r = await B.fetch(new Request('https://x.test' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '9.9.6.' + (ip++ % 250), ...hd }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
await call2('/acct/card/put', { card: card('2026-12-14', { tix: [tk('a'), tk('b')], rec: {} }) }, { 'x-push-key': sk });
await call2('/acct/card/put', { card: card('2026-12-14', { tix: [tk('a')], rec: {} }) }, { 'x-push-key': sk });
T('unstamped on both sides: the last write wins, as before', ctx2.storage.m.get('card:founder').tix.length === 1);
/* a new day starts clean, even with an older stamp */
clock += 864e5; r = await call('/acct/card/put', { sig: 'w4', card: card('2026-12-15', { tix: [tk('z')], rec: {}, at: 1 }) }, { 'x-push-key': sk });
t = await tixOf();
T('a new card day replaces the LongShots, stamp or not', r.status === 200 && t.length === 1 && t[0].id === 'z' && !r.j.founderKept, JSON.stringify(r.j));
r = await call('/acct/card/own', { token: own, card: card('2026-12-14', F7) });
T('a late hand-off of an older day still never replaces the newer card', r.j.kept === true && (await tixOf())[0].id === 'z');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
