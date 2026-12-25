/* public app v149 · Dec 25, Chris: "I want to be able to review the days games after they finish… on the public app they just disappear after
   they are over". The server's half of the app's Finals: each finished day's board is kept as the next card lands (chat/worker.mjs dayKeep,
   30 days), a member reads a day back with their plan's own part and nobody else can, the autopilot hands over yesterday once when the server
   hasn't got it, and the hourly job writes finals.json (feeds/finals.mjs). Fake storage, invented games, no network. */
import { Accounts } from './chat/worker.mjs';
import { dayBoards, DAY_KEEP } from './chat/card-lib.mjs';
import { PLANS } from './chat/whop-lib.mjs';
import { finalsOf } from './feeds/finals.mjs';
import { cardSend, pastSend } from './autopilot/pulse.mjs';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(typeof x === 'string' ? x : JSON.stringify(x) ?? '').slice(0, 500))); };
function storage() { const m = new Map(); const sorted = () => [...m.keys()].sort(), big = [];
  return { m, big, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); },
    list: async ({ prefix = '' } = {}) => { big.push(prefix); return new Map(sorted().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])); } }; }
let clock = Date.parse('2026-12-24T16:00:00Z');
const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1', WHOP_API_KEY: 'sk_test_whop' };
const whops = new Map(), wfetch = async u => { const w = whops.get(decodeURIComponent(String(u).split('/').pop())); return w ? { ok: true, status: 200, json: async () => structuredClone(w) } : { ok: false, status: 404, json: async () => ({}) }; };
const ctx = { storage: storage() }; const A = new Accounts(ctx, env, { now: () => clock, fetch: wfetch });
let ip = 1; const call = async (path, body, hdr = {}) => { const r = await A.fetch(new Request('https://x.test' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '9.9.6.' + (ip++ % 250), ...hdr }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
const CAST = { Judge: { name: 'The Judge', color: '#f5a524' }, Coach: { name: 'The Coach', color: '#59cbe8' } };
const G = (sp, game, day) => ({ sp, game, ...(day ? { day } : {}), start: (day || '2026-12-24') + 'T23:00:00Z', picks: [], calls: { ml: [{ v: 'Judge', pick: game.split('@')[1] + ' ML', price: -140, p: .62 }], total: [{ v: 'Coach', pick: 'Over 44.5', price: -110, p: .55 }] } });
const card = (d, games) => ({ today: { d, picks: [] }, board: { d, heavy: -1000, cast: CAST, bx: { pr: [], wk: {}, nm: {} }, games } });
const D24 = card('2026-12-24', [G('nfl', 'HOU@PHI'), G('nba', 'MIA@CHI'), G('nba', 'LAL@BOS', '2026-12-25')]), D25 = card('2026-12-25', [G('nba', 'LAL@BOS')]);

/* ── splitting a board by day ── */
{ const B = dayBoards(D24.board, '2026-12-25');
  T('a board is kept day by day: its own day in, the days still ahead out', Object.keys(B).join() === '2026-12-24' && B['2026-12-24'].games.length === 2, B);
  T('…with who each character is, and without the week\'s lane leaders (they belong to the live card)', B['2026-12-24'].cast.Judge.name === 'The Judge' && !('bx' in B['2026-12-24']), Object.keys(B['2026-12-24']));
  T('a card that skipped a day files the day between too', Object.keys(dayBoards(D24.board, '2026-12-26')).join() === '2026-12-24,2026-12-25');
  T('nothing is kept from a board with no day, no games or a bad date', ![null, {}, { d: 'x', games: [] }, { d: '2026-12-24' }].some(b => Object.keys(dayBoards(b, '2026-12-25')).length) && !Object.keys(dayBoards(D24.board, 'soon')).length); }

/* ── the card rolls over ── */
let r = await call('/acct/card/own', { token: own, card: D24 });
T('the first card lands and there is no past day yet', r.status === 200 && JSON.stringify(r.j.days) === '[]', r.j);
r = await call('/acct/day', { token: own, d: '2026-12-24' });
T('asking for a day it never kept says so, plainly', r.status === 200 && r.j.none === true && !r.j.board, r.j);
clock += 60e3; await call('/acct/card/own', { token: own, card: D24 });
T('the same day\'s card sent again keeps nothing', !ctx.storage.m.has('day:2026-12-24'));
clock = Date.parse('2026-12-25T15:00:00Z'); r = await call('/acct/card/own', { token: own, card: D25 });
T('the next day\'s card lands, and the day before is kept', r.status === 200 && r.j.days.join() === '2026-12-24' && (await ctx.storage.get('card:board')).d === '2026-12-25', r.j);
r = await call('/acct/day', { token: own, d: '2026-12-24' });
T('the owner reads the whole day back, every call as it was made', r.status === 200 && r.j.board.games.length === 2 && r.j.board.games[0].calls.ml[0].pick === 'PHI ML' && r.j.board.games[0].calls.ml[0].price === -140, r.j);
r = await call('/acct/day', { token: own, d: '2026-12-20' });
T('an older day says which day the calls start from', r.j.none === true && r.j.from === '2026-12-24', r.j);

const MON = Object.keys(PLANS).find(k => PLANS[k].plan === 'month'), NBA = Object.keys(PLANS).find(k => PLANS[k].sp === 'nba');
/* ── who may read it ── */
{ const free = (await call('/acct/signup', { name: 'FreeSam', pass: 'longenough1', age21: true })).j.token, lg = (await call('/acct/signup', { name: 'HoopsLee', pass: 'longenough2', age21: true })).j.token, mem = (await call('/acct/signup', { name: 'MemberJo', pass: 'longenough3', age21: true })).j.token;
  const mk = (id, product_id, x = {}) => ({ id, status: 'active', product_id, current_period_end: '2027-01-20T00:00:00Z', ...x });
  whops.set('WHOP-NBAA-NBAA-NBAA', mk('mem_nba1', NBA, { status: 'completed', current_period_end: null })); whops.set('WHOP-MONN-MONN-MONN', mk('mem_mon1', MON));
  T('(three accounts to try it with)', !!(free && lg && mem), [free, lg, mem]);
  r = await call('/acct/day', { token: free, d: '2026-12-24' }); T('a free account gets no calls from it (403), only what the public page shows', r.status === 403 && !r.j.board, r.j);
  await call('/acct/vip/claim', { token: lg, key: 'WHOP-NBAA-NBAA-NBAA' }); await call('/acct/vip/claim', { token: mem, key: 'WHOP-MONN-MONN-MONN' });
  r = await call('/acct/day', { token: mem, d: '2026-12-24' }); T('a member reads every league', r.status === 200 && r.j.board && r.j.board.games.length === 2, r);
  r = await call('/acct/day', { token: lg, d: '2026-12-24' }); const calls = (r.j.board && r.j.board.games || []).filter(g => Object.keys(g.calls || {}).length); T('a League Pass reads its own league and no other', r.status === 200 && calls.length === 1 && calls[0].sp === 'nba', r);
  r = await call('/acct/day', { token: 'nope', d: '2026-12-24' }); T('no account, no day', r.status === 401 || r.status === 403, r);
  r = await call('/acct/day', { token: own, d: '../card' }); T('a day that isn\'t a date is refused', r.status === 400, r); }

/* ── yesterday, handed over once ── */
{ const code = env.ADMIN_CODE, sent = [], wire = async (u, o) => { sent.push(JSON.parse(o.body)); const x = await A.fetch(new Request(u, { method: 'POST', headers: { ...o.headers, 'cf-connecting-ip': '9.8.7.6' }, body: o.body })); return x; };
  const deps = { pushCode: code, fetch: wire }, full = card('2026-12-23', [G('nhl', 'NYR@BUF', '2026-12-23')]);
  T('the autopilot sends no past day before the server has said what it holds', (await pastSend(full, '2026-12-25', deps, {})) === 0 && !sent.length);
  await cardSend(D25, 'sig-a', deps, {}); T('…the card\'s own answer is where it learns that', sent.length === 1 && !!sent[0].card);
  T('a day the server never kept goes over once', (await pastSend(full, '2026-12-25', deps, {})) === 1 && sent.length === 2 && sent[1].past.board.d === '2026-12-23', sent);
  T('…and not twice', (await pastSend(full, '2026-12-25', deps, {})) === 0 && sent.length === 2);
  T('a day it already holds isn\'t sent', (await pastSend(D24, '2026-12-25', deps, {})) === 0 && sent.length === 2);
  T('today\'s own board is never filed as a finished day', (await pastSend(D25, '2026-12-25', deps, {})) === 0 && sent.length === 2);
  r = await call('/acct/day', { token: own, d: '2026-12-23' }); T('the handed-over day reads back like any other', r.status === 200 && r.j.board.games[0].game === 'NYR@BUF', r.j);
  r = await call('/acct/card/put', { past: { until: '2026-12-25', board: { ...full.board, d: '2026-12-22', games: [G('nhl', 'A@B', '2026-12-22')] } } }); T('nobody without the key can file one', r.status === 403 && !ctx.storage.m.has('day:2026-12-22'), r);
  const was = (await ctx.storage.get('day:2026-12-24')).games.length; await cardSend(D25, 'sig-b', deps, {}); await A.dayKeep({ ...D24.board, games: [G('nfl', 'X@Y', '2026-12-24')] }, '2026-12-25');
  T('a day handed in later never replaces the server\'s own copy', (await ctx.storage.get('day:2026-12-24')).games.length === was && was === 2); }

/* ── how long, and how light ── */
{ for (let i = 1; i <= DAY_KEEP + 6; i++) { const d = new Date(Date.parse('2026-12-25T12:00:00Z') + i * 864e5).toISOString().slice(0, 10); clock = Date.parse(d + 'T15:00:00Z'); await call('/acct/card/own', { token: own, card: card(d, [G('nba', 'LAL@BOS', d)]) }); }
  const K = [...ctx.storage.m.keys()].filter(k => k.startsWith('day:')).sort(), idx = await ctx.storage.get('dayidx');
  T('it keeps the last ' + DAY_KEEP + ' days and drops the rest, boards and index together', K.length <= DAY_KEEP + 1 && K.length >= DAY_KEEP - 1 && K.map(k => k.slice(4)).join() === idx.join() && !K.includes('day:2026-12-24'), [K.length, K[0], idx.length]);
  T('a card landing never reads every kept board back (the index answers)', !ctx.storage.big.includes('day:'), ctx.storage.big.filter(x => /day/.test(x)));
  const S0 = ctx.storage.put; ctx.storage.put = async (k, v) => { if (k.startsWith('day:')) throw new Error('full'); return S0(k, v); }; const d = '2027-02-10'; clock = Date.parse(d + 'T15:00:00Z'); r = await call('/acct/card/own', { token: own, card: card(d, [G('nba', 'LAL@BOS', d)]) }); ctx.storage.put = S0;
  T('if keeping the day ever fails, the new card still lands', r.status === 200 && (await ctx.storage.get('card:board')).d === d, r.j); }

/* ── finals.json ── */
{ const now = Date.parse('2026-12-25T10:00:00Z'), g = (id, sp, a, h, st, as, hs, pc, n) => ({ id, sp, a, h, st, as, hs, pc, ...(n ? { n } : {}) });
  const F = finalsOf({ x1: g('1', 'nfl', 'HOU', 'PHI', '2026-12-25T01:15:00Z', 17, 13, { spread: { home: { ol: 5.5, cl: 6.5 } }, total: { over: { ol: 37, cl: 35.5 } }, ml: { away: { o: -280, c: -300 }, home: { o: 230, c: 244 } } }),
    x2: g('2', 'ncaab', 'NIAG', 'DUQ', '2026-12-25T07:30:00Z', '70', '66', null, { a: ['Purple Eagles', 'Niagara'], h: ['Dukes', 'Duquesne'] }), x3: g('3', 'nba', 'MIA', 'CHI', '2026-12-24T02:00:00Z', 110, 143, { spread: { home: { ol: -1 } } }),
    x4: g('4', 'nba', 'A', 'B', '2026-12-01T02:00:00Z', 1, 2), x5: g('5', 'nba', 'A', 'B', '2026-12-24T02:00:00Z', null, null), x6: g('6', 'nba', 'A', 'B', 'soon', 1, 2) }, now);
  T('finals.json files each game under the desk\'s own day (a 1:30 AM start belongs to the night before)', Object.keys(F.days).join() === '2026-12-23,2026-12-24' && F.days['2026-12-24'].map(x => x[0]).join() === '1,2', F.days);
  T('…at the closing line, the favorite named', JSON.stringify(F.days['2026-12-24'][0]) === JSON.stringify(['1', 'nfl', 'HOU', 'PHI', 17, 13, Date.parse('2026-12-25T01:15:00Z'), 'HOU', 6.5, 35.5, -300, 244]), F.days['2026-12-24'][0]);
  T('…the opener where there was no close, and a blank where there was no line', F.days['2026-12-23'][0][7] === 'CHI' && F.days['2026-12-23'][0][8] === 1 && F.days['2026-12-24'][1][8] === null && F.days['2026-12-24'][1][9] === null);
  T('…college names ride along', F.days['2026-12-24'][1].slice(12).join() === 'Niagara,Duquesne', F.days['2026-12-24'][1]);
  T('older than two weeks, no score or no start time: left out', !JSON.stringify(F).includes('"4"') && !JSON.stringify(F).includes('"5"') && !JSON.stringify(F).includes('"6"'));
  T('no games at all is an empty file, not an error', JSON.stringify(finalsOf(null, now).days) === '{}'); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
