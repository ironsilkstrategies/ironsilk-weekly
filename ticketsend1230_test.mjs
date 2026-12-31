/* machine v3.5.141 · Dec 30, 8:28 PM, Chris: pasted tickets "didn't go to the app". Four tickets saved at 7:50, one try at 7:51 ("no
   connection", the whole 1.2 MB members' card on cellular), and nothing sent again until the page publish an hour later, because a reopened
   machine counted everything on it as sent. The machine's own send code here runs against the real chat server code, no network. */
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Accounts } from './chat/worker.mjs'; import { pushKeyOf } from './chat/push-do.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), core = fs.readFileSync(dir + '/desk-core.js', 'utf8');
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400))); };
const cut = (s, a, b) => { const i = s.indexOf(a); if (i < 0) throw new Error('missing ' + a); return s.slice(i, s.indexOf(b, i)); };
const code = cut(core, 'function deskCardSig(', '\nasync function deskCardPut(') + cut(core, 'async function deskCardPut(', '\n/* auto-publish') + cut(core, 'let FOUNDER_NUDGE', 'async function publishAuto(');
/* the server */
function storage() { const m = new Map(); const sorted = () => [...m.keys()].sort(); return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '' } = {}) => new Map(sorted().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) }; }
let clock = Date.parse('2026-12-31T01:50:00Z'), ip = 1; const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1' };
const A = new Accounts({ storage: storage() }, env, { now: () => clock });
const hit = async (p, body, hd = {}) => A.fetch(new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '9.9.5.' + (ip++ % 250), ...hd }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const j = async r => ({ status: r.status, j: await r.json() });
const own = (await j(await hit('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE }))).j.token, sk = await pushKeyOf(env.ADMIN_CODE);
const app = async () => (await j(await hit('/acct/card', { token: own }))).j.card;
const D = '2026-12-30', tk = (id, n = 10) => ({ id, imported: true, source: 'mine', name: 'Ticket #' + id, legs: Array.from({ length: n }, (_, i) => ({ sp: 'nba', pick: 'Leg ' + i })) });
/* the machine: `store` is the phone (it outlives a page), a world is one open page */
function phone(locked) { return { 'd4.locked': locked, 'd4.gh': '' }; }
function page(store, o = {}) { const sent = [], toast = []; let timers = [], net = o.net || 'ok', pubs = 0; const L = {}; const S = o.S || { locked: true, d: D };
  const tix = () => (store['d4.locked'] || []).filter(t => !t.pubHide).map(t => ({ id: t.id, legs: t.legs, res: 'open' }));
  const W = { console, JSON, Date: { now: () => clock }, Math, Set, Array, String, Promise, localStorage: { getItem: k => k === 'tdp.acct' ? JSON.stringify({ owner: true, token: own }) : null }, LS: { locked: 'd4.locked', ghtoken: 'd4.gh' }, SYNC: { token: 'd4.sync' }, location: { search: '' }, window: {}, document: { visibilityState: 'visible', addEventListener: (e, f) => { L[e] = f; } },
    get: (k, d) => k in store ? structuredClone(store[k]) : d, set: (k, v) => { store[k] = structuredClone(v); return true; }, today: () => o.today || D, dayShift: (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); },
    best5State: () => S, PUB_FOUNDER_MEMO: null, DESK_CHAT: 'https://chat.test', pubFounder: () => ({ tix: tix(), rec: { hits: 3 }, at: clock }), publicFeedCore: () => ({ today: S.locked ? { d: S.d, picks: [] } : null, board: { d: S.d, pad: 'x'.repeat(200000) }, founder: { tix: tix(), rec: { hits: 3 }, at: clock } }),
    fetch: async (u, i) => { const p = u.replace('https://chat.test', ''); sent.push({ p, n: i.body.length, keep: !!i.keepalive }); if (net === 'down' || (net === 'nokeep' && i.keepalive)) throw new Error('Load failed'); if (net === 'old' && p === '/acct/card/founder') return hit('/acct/card/nosuch', i.body); return hit(p, i.body); },
    publishAuto: async () => { pubs++; }, deskToast: m => toast.push(m), setTimeout: (f, ms) => { timers.push({ f, ms, id: timers.length + 1 }); return timers.length; }, clearTimeout: () => { timers = []; } };
  vm.createContext(W); vm.runInContext(code, W);
  return { W, sent, toast, L, net: x => { net = x; }, pubs: () => pubs, waits: () => timers.map(t => t.ms), run: async () => { const T0 = timers; timers = []; for (const t of T0) await t.f(); return T0.map(t => t.ms); }, paste: (...t) => { store['d4.locked'] = [...t, ...store['d4.locked']]; W.founderNudge(); } }; }
/* tonight: the day's card is up with one older ticket on it */
await hit('/acct/card/put', { sig: 'w', card: { today: { d: D, picks: [] }, board: { d: D, note: 'robot' }, founder: { tix: [{ id: 'old', legs: [{ sp: 'nba' }] }], rec: {}, at: clock - 6e6 } } }, { 'x-push-key': sk });
const store = phone([tk('old', 3)]); let P = page(store); await P.run(); T('opening the machine with nothing new sends nothing', P.sent.length === 0 && P.waits().length === 0);
/* 1 · the send drops, and the app is closed before any retry */
clock += 60e3; P.net('down'); P.paste(tk('1028473502'), tk('1028473182'), tk('1028472736'), tk('1028472245', 7)); await P.run();
T('four tickets pasted on a dead signal: not counted as sent, and it says so', (await app()).founder.tix.length === 1 && P.toast.some(m => /didn’t reach the app yet/.test(m)) && P.waits()[0] === 20e3, P.toast);
T('…each ticket knows it hasn\'t landed', P.W.founderHas(store['d4.locked'][0]) === false && P.W.founderHas(store['d4.locked'][4]) === true);
/* the page is gone: every timer with it */
clock += 60e3; P = page(store); await P.run(); T('opened again: it knows four tickets never landed and sends within about a second (it counted them as sent)', P.waits().length === 1 && P.waits()[0] <= 1500, P.waits());
await P.run(); let c = await app(); T('…and all five are in the app', c.founder.tix.length === 5 && c.founder.tix[0].legs.length === 10, c.founder);
T('…as one small send, not the whole card', P.sent.length === 1 && P.sent[0].p === '/acct/card/founder' && P.sent[0].n < 60000, P.sent); T('…that the phone finishes even when the app is put away', P.sent[0].keep === true);
T('…with the rest of the members\' card left as it was', c.board.note === 'robot' && c.today.d === D);
T('…and the founder hears it went', P.toast.some(m => /LongShot sent to the app/.test(m))); P = page(store); await P.run(); T('opened once more: nothing left to send', P.waits().length === 0 && P.sent.length === 0);
/* 2 · the robot's older copy can't take them back; a newer list always wins */
await hit('/acct/card/put', { sig: 'w', card: { today: { d: D, picks: [] }, board: { d: D, note: 'robot2' }, founder: { tix: [{ id: 'old', legs: [{ sp: 'nba' }] }], rec: {}, at: clock - 9e6 } } }, { 'x-push-key': sk }); c = await app(); T('the robot\'s older copy doesn\'t take the tickets off the app', c.founder.tix.length === 5 && c.board.note === 'robot2');
let r = await j(await hit('/acct/card/founder', { token: own, d: D, founder: { tix: [], rec: {}, at: clock - 5e6 } })); T('…nor does an older list from the machine', r.j.founderKept === true && (await app()).founder.tix.length === 5);
clock += 60e3; { const L = store['d4.locked']; L[0].pubHide = true; P.W.founderNudge(); await P.run(); T('hiding one takes it off the app the same way', (await app()).founder.tix.length === 4 && P.sent.length === 1); }
{ const a = (await app()).at; clock += 5; await hit('/acct/card/founder', { token: own, d: D, founder: { tix: [], rec: {}, at: clock } }); T('the app is told there\'s something new to read', (await app()).at > a); }
/* 3 · when the small send can't do it, the whole card still goes */
{ const s = phone([tk('a')]); let q = page(s); await q.run(); clock += 60e3; q.net('old'); q.paste(tk('b')); await q.run(); T('a server without the small door yet: the whole card goes, as before', q.sent.map(x => x.p).join() === '/acct/card/founder,/acct/card/own' && (await app()).founder.tix.length === 2, q.sent); }
{ const s = phone([tk('a')]); let q = page(s, { today: '2026-12-31', S: { locked: true, d: '2026-12-31' } }); await q.run(); clock += 60e3; q.paste(tk('b')); await q.run(); c = await app(); T('the first send of a new day carries the whole new card', q.sent.map(x => x.p).join() === '/acct/card/founder,/acct/card/own' && c.today.d === '2026-12-31' && c.founder.tix.length === 2, [q.sent, c.today]);
  clock += 60e3; q.paste(tk('c')); await q.run(); T('…the next one is small again', q.sent.length === 3 && q.sent[2].p === '/acct/card/founder' && (await app()).founder.tix.length === 3, q.sent);
  clock += 60e3; q.net('nokeep'); q.paste(tk('d')); await q.run(); T('a phone that won\'t take the "finish it anyway" kind of send gets a plain one right after', q.sent.slice(3).map(x => x.keep).join() === 'true,false' && (await app()).founder.tix.length === 4, q.sent.slice(3));
  q.net('down'); q.paste(tk('e')); await q.run(); await q.run(); const n = q.sent.length; await q.run(); T('after two misses the whole card is tried as well', q.sent.slice(n).some(x => x.p === '/acct/card/own'), q.sent.slice(n)); T('…and it keeps trying', q.waits().length === 1 && q.waits()[0] === 180e3, q.waits()); }
{ const s = phone([tk('a')]); const q = page(s, { today: '2027-01-02', S: { locked: true, d: '2026-12-31' } }); await q.run(); q.paste(tk('z')); await q.run(); T('no card day to ride (two days old): nothing sent, the page publish has it', q.sent.length === 0 && q.pubs() === 1); }
{ const s = phone([tk('a'), tk('b')]); let q = page(s); await q.run(); const kept = s['d4.locked'], ok = JSON.stringify(s['d4.founderok']); s['d4.locked'] = []; const n0 = (await app()).founder.tix.length; q = page(s); await q.run(); await q.run();
  T('opened without its saved tickets (the big store didn\'t load): nothing sent, nothing forgotten', q.sent.length === 0 && q.toast.length === 0 && JSON.stringify(s['d4.founderok']) === ok && (await app()).founder.tix.length === n0); s['d4.locked'] = kept; q = page(s); await q.run(); T('…and the next good open has nothing to resend', q.sent.length === 0 && q.waits().length === 0); }
/* 4 · whose hands */
r = await j(await hit('/acct/card/founder', { d: '2026-12-31', founder: { tix: [], at: clock } })); T('nobody else can write the LongShots', r.status === 403, r);
r = await j(await hit('/acct/card/founder', { token: own, d: '2026-12-31', founder: { tix: 'x', at: clock } })); T('a broken list is refused', r.status === 400); r = await j(await hit('/acct/card/founder', { token: own, d: '2026-12-31', founder: { tix: [] } })); T('…and one with no time on it', r.status === 400);
r = await j(await hit('/acct/card/founder', { token: own, d: D, founder: { tix: [], at: clock } })); T('yesterday\'s day against today\'s card: it asks for the whole card and changes nothing', r.status === 409 && r.j.need === 'card' && (await app()).founder.tix.length === 4, r);
/* wiring */
T('min/ is the built copy', fs.readFileSync(dir + '/min/desk-core.js', 'utf8').includes('/acct/card/founder') && fs.readFileSync(dir + '/min/shared.js', 'utf8').includes('still sending'));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
