/* v95 · Nov 29, Chris: "create a feature for paid subscriptions that let you give a character D$1000 and you get to watch his bankroll and
   how he spends it per day so you can tail characters that way as well". The book (chat/bank-lib.mjs): D$1,000 per character, staked on its
   official game picks only (a quarter Kelly on its own confidence, 1–5% a bet, 15% a day), graded at the final, compact over time. The
   hand-over (the autopilot signs it like the pulse). The chat worker: anyone signed in watches; only members back; D$ in and out of the
   wallet; nothing pulled while a bet is on the table. No network. */
import path from 'path'; import { fileURLToPath } from 'url'; import { createHmac } from 'node:crypto';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
const L = await import(path.join(W, 'chat/bank-lib.mjs'));
const { stakeFrac, bankDay, bankView, valueOf, growth, BANK_BETS, BANK_KEEP } = L;
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const D1 = '2026-11-29', D2 = '2026-11-30';
const pk = (pick, p, price, o = {}) => ({ sp: 'nba', game: 'A@B', pick, price, p, start: '2026-11-30T01:00Z', hit: null, push: false, ...o });
try {
  /* 1 · the stake */
  T('a stake is a quarter of the Kelly stake on its own confidence: 55% at −110 → 1.375% of the day\'s open', near(stakeFrac(0.55, -110), 0.01375));
  T('…never more than 5% (66% at −110 wants 7.1%), never under 1% (a coin flip at −110, or no confidence at all)', stakeFrac(0.66, -110) === 0.05 && stakeFrac(0.5, -110) === 0.01 && stakeFrac(null, -110) === 0.01 && stakeFrac(0.7, 150) === 0.05);
  /* 2 · a day: stakes set when first seen, 15% of the open a day at most */
  let B = bankDay(null, 'Judge', D1, [pk('A ML', 0.66, -110), pk('B ML', 0.55, -110), pk('C ML', 0.9, -200), pk('D ML', 0.8, 100), pk('E ML', 0.7, -110), { ...pk('X 20+ PTS', 0.9, -110), kind: 'prop' }]);
  let d = B.days[0];
  T('the first day opens with D$1,000; its five official picks want D$213.75 together, more than the day\'s D$150 room, so each is scaled alike, surest first (35, 35, 35, 35, 9): every official pick gets a stake, the prop never does', B.from === D1 && d.open === 1000 && JSON.stringify(d.bets.map(y => [y.pick, y.stake])) === JSON.stringify([['C ML', 35], ['D ML', 35], ['E ML', 35], ['A ML', 35], ['B ML', 9]]) && d.bets.reduce((a, y) => a + y.stake, 0) <= 150, JSON.stringify(d.bets.map(y => [y.pick, y.stake])));
  T('…a small day bets each pick its own full stake (50 and 14)', JSON.stringify(bankDay(null, 'X', D1, [pk('A ML', 0.66, -110), pk('B ML', 0.55, -110)]).days[0].bets.map(y => y.stake)) === '[50,14]');
  /* graded: A wins (+31.82 on its 35), B loses (−9), C pushes, D and E still playing */
  B = bankDay(B, 'Judge', D1, [pk('A ML', 0.66, -110, { hit: true }), pk('B ML', 0.55, -110, { hit: false }), pk('C ML', 0.9, -200, { push: true }), pk('D ML', 0.8, 100)]); d = B.days[0];
  const bt = k => d.bets.find(y => y.pick === k);
  T('graded at the final: a win pays at its price (+31.82), a loss costs its stake, a push returns it; the close counts graded bets only (D$1,022.82)', d.close === 1022.82 && d.n === 5 && d.w === 1 && d.l === 1 && bt('A ML').pnl === 31.82 && bt('B ML').pnl === -9 && bt('C ML').res === 'push' && bt('D ML').res === null, JSON.stringify(d));
  B = bankDay(B, 'Judge', D1, [pk('A ML', 0.99, -110, { hit: true })]);
  T('a stake never moves once placed, even if the pick comes back surer', B.days[0].bets.find(y => y.pick === 'A ML').stake === 35);
  /* 3 · the next day opens from the close; a late grade carries forward, stakes already placed stay */
  B = bankDay(B, 'Judge', D2, [pk('F ML', 0.66, -110, { start: '2026-12-01T01:00Z' })]);
  T('the next day opens from the last close (D$1,022.82) and sizes from it (5% → D$51)', B.days[1].open === 1022.82 && B.days[1].bets[0].stake === 51, JSON.stringify(B.days[1]));
  B = bankDay(B, 'Judge', D2, [pk('F ML', 0.66, -110, { start: '2026-12-01T01:00Z', hit: false })]);
  B = bankDay(B, 'Judge', D1, [pk('D ML', 0.8, 100, { hit: true })]);
  T('a late win on the first day (+35) lifts its close to D$1,057.82 and every day after re-opens from it (D$1,006.82 after the −51), the stake stays 51', B.days[0].close === 1057.82 && B.days[1].open === 1057.82 && B.days[1].close === 1006.82 && B.days[1].bets[0].stake === 51, JSON.stringify(B.days.map(x => [x.open, x.close])));
  /* 4 · a member's D$1,000 rides from the day it joins */
  T('a member who joined on day two rides only day two: D$1,000 × 1,006.82 / 1,057.82 = D$951.79; from day one it\'s D$1,006.82; from tomorrow it\'s untouched', valueOf({ amt: 1000, d0: D2 }, B) === 951.79 && valueOf({ amt: 1000, d0: D1 }, B) === 1006.82 && valueOf({ amt: 1000, d0: '2026-12-01' }, B) === 1000, [valueOf({ amt: 1000, d0: D2 }, B), valueOf({ amt: 1000, d0: D1 }, B)]);
  /* 5 · what a screen sees: sealed to non-members until the game starts */
  const B3 = bankDay(structuredClone(B), 'Judge', '2026-12-01', [pk('G ML', 0.7, -150, { start: '2026-12-02T01:00Z' })]);
  const before = Date.parse('2026-12-01T20:00Z'), after = Date.parse('2026-12-02T01:30Z');
  const vn = bankView(B3, '2026-12-01', before, false), vm = bankView(B3, '2026-12-01', before, true), va = bankView(B3, '2026-12-01', after, false);
  T('a non-member sees today\'s bet as sealed (its sport, start and stake; no pick, no price) until its game starts', vn.today.bets[0].sealed === 1 && !('pick' in vn.today.bets[0]) && !('price' in vn.today.bets[0]) && vn.today.bets[0].stake > 0, JSON.stringify(vn.today));
  T('…a member sees it the moment it\'s bet; anyone sees it once the game starts', vm.today.bets[0].pick === 'G ML' && !vm.today.bets[0].sealed && va.today.bets[0].pick === 'G ML');
  T('the summary: its bankroll, its return since it opened, a line of days with their counts', vn.bal === B3.days[2].close && near(vn.ret, 0.682, 0.006) && vn.days.length === 3 && vn.days[0].w === 2 && vn.days[0].l === 1 && vn.days[0].n === 5, JSON.stringify({ bal: vn.bal, ret: vn.ret, days: vn.days }));
  /* 6 · compact over time: bets kept 14 days, summaries two years, nothing lost from a member's value */
  let C = null; const day0 = Date.parse('2026-01-01T12:00:00Z'), dd = i => new Date(day0 + i * 864e5).toISOString().slice(0, 10);
  for (let i = 0; i < BANK_KEEP + 5; i++) C = bankDay(C, 'Grinder', dd(i), [pk('W ML', 0.8, 100, { game: 'G' + i, hit: i % 3 !== 2 })]);
  const kept = C.days.filter(x => x.bets).length, size = JSON.stringify(C).length, G = growth(C, '') * C.idx0, bal = C.days.at(-1).close;
  T(`only the latest ${BANK_BETS} days keep their bets; ${BANK_KEEP} days of summaries; the oldest fold into the start index`, kept === BANK_BETS && C.days.length === BANK_KEEP && C.idx0 > 0 && C.days[0].bets === undefined, `${kept} ${C.days.length} ${C.idx0}`);
  T('…its return still runs from the very first day (the index keeps six places)', near(G, bal / 1000, 1e-4), `${G} vs ${bal / 1000}`);
  T(`…and two years of it stays small: ${(size / 1024).toFixed(1)} KB (a Durable Object value tops out at 128 KB)`, size < 70 * 1024, size);
  const mid = dd(BANK_KEEP - 40); T('a member from 40 days back is valued from that day, across settled days', near(valueOf({ amt: 1000, d0: mid }, C), 1000 * C.days.filter(x => x.d >= mid).reduce((a, x) => a * x.close / x.open, 1), 0.02));

  /* 7 · the autopilot hands every character's official game picks over, signed, once per change */
  process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
  const Pu = await import(path.join(W, 'autopilot/pulse.mjs'));
  const FULL = { today: { d: D1 }, characters: [
    { v: 'Judge', name: 'The Judge', picks: [pk('A ML', 0.66, -110), pk('B ML', 0.55, -110), { ...pk('X 20+ PTS', 0.9, -110), kind: 'prop' }, { hidden: true, kind: 'game', sp: 'nba' }] },
    { v: 'Quiet', name: 'The Quiet One', picks: [] }] };
  const o = Pu.bankOf(FULL);
  T('the hand-over carries each character\'s official game picks (no props, nothing sealed) and skips a character with none', o && o.d === D1 && o.chars.length === 1 && o.chars[0].v === 'Judge' && o.chars[0].picks.length === 2 && o.chars[0].picks[0].p === 0.66, JSON.stringify(o));
  const sent = []; const fetch = async (u, init) => { sent.push({ u, h: init.headers, b: JSON.parse(init.body) }); return { ok: true, status: 200 }; };
  const n1 = await Pu.bankSend(FULL, { pushCode: 'owner-code', fetch }, {}), n2 = await Pu.bankSend(FULL, { pushCode: 'owner-code', fetch }, {});
  T('…sent to the chat worker once, signed with the HMAC of the owner code (never the code), not again unchanged', n1 === 1 && n2 === 0 && /\/acct\/bank\/put$/.test(sent[0].u) && sent[0].h['x-push-key'] === createHmac('sha256', 'owner-code').update('thedesk-push-v1').digest('hex') && !JSON.stringify(sent[0]).includes('owner-code'));
  T('…and nothing without the owner code', await Pu.bankSend({ ...FULL, today: { d: D2 } }, { pushCode: '', fetch }, {}) === 0);

  /* 8 · the chat worker */
  const { Accounts } = await import(path.join(W, 'chat/worker.mjs'));
  const m = new Map(), storage = { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '' } = {}) => new Map([...m.keys()].sort().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) };
  let clock = Date.parse('2026-11-29T20:00:00Z');   /* 2 PM Central, Nov 29: the desk day is Nov 29 */
  const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1' };
  const A = new Accounts({ storage }, env, { now: () => clock });
  const call = async (p, body, h = {}) => { const r = await A.fetch(new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '203.0.113.' + Math.floor(Math.random() * 250), ...h }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  const key = createHmac('sha256', env.ADMIN_CODE).update('thedesk-push-v1').digest('hex');
  const hand = { d: D1, chars: [{ v: 'Judge', name: 'The Judge', picks: [pk('A ML', 0.66, -110, { start: '2026-11-30T01:00Z' }), pk('B ML', 0.55, -110, { start: '2026-11-30T02:00Z' })] }, { v: 'Grinder', name: 'The Grinder', picks: [pk('Z ML', 0.6, 120, { start: '2026-11-30T03:00Z' })] }, { v: 'Closer', name: 'The Closer', picks: [pk('Q ML', 0.6, -120, { start: '2026-11-30T01:00Z' })] }] };
  T('the books hand-over without the key is refused, and with a wrong key', (await call('/acct/bank/put', hand)).status === 403 && (await call('/acct/bank/put', hand, { 'x-push-key': 'nope' })).status === 403);
  let r = await call('/acct/bank/put', hand, { 'x-push-key': key });
  T('…the signed one opens the books (one per character, named)', r.status === 200 && r.j.n === 3 && m.get('bank:Judge').days[0].bets.length === 2 && m.get('bank:Judge').name === 'The Judge', JSON.stringify(r.j));
  T('watching needs an account', (await call('/acct/bank', {})).status === 401);
  const fan = (await call('/acct/signup', { name: 'Free Fan', pass: 'longenough1', age21: true })).j.token, pay = (await call('/acct/signup', { name: 'Paid Pal', pass: 'longenough1', age21: true })).j.token;
  r = await call('/acct/bank', { token: fan });
  const jb = r.j.chars.find(x => x.v === 'Judge');
  T('a free account watches every book: bankroll, line, today\'s stakes, but today\'s picks stay sealed until their games start', r.status === 200 && r.j.member === false && r.j.d === D1 && r.j.chars.length === 3 && jb.bal === 1000 && jb.today.bets.length === 2 && jb.today.bets.every(y => y.sealed && !y.pick && y.stake > 0) && jb.name === 'The Judge', JSON.stringify(r.j).slice(0, 400));
  T('…and can\'t back one: backing is for members', (await call('/acct/bank/back', { token: fan, v: 'Judge' })).status === 403);
  const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
  T('only the owner marks a member', (await call('/acct/admin', { token: fan, act: 'vip', name: 'Paid Pal', days: 31 })).status === 403);
  r = await call('/acct/admin', { token: own, act: 'vip', name: 'Paid Pal', days: 31 });
  T('the owner marks Paid Pal a member for 31 days (the admin view shows it)', r.status === 200 && r.j.vip === clock + 31 * 864e5 && (await call('/acct/admin', { token: own, act: 'user', name: 'Paid Pal' })).j.user.vip === clock + 31 * 864e5, JSON.stringify(r.j));
  r = await call('/acct/bank', { token: pay });
  T('a member sees today\'s picks the moment they\'re bet', r.j.member === true && r.j.chars.find(x => x.v === 'Judge').today.bets[0].pick === 'A ML');
  T('the account says so too', (await call('/acct/me', { token: pay })).j.member === true && (await call('/acct/me', { token: fan })).j.member === false);
  r = await call('/acct/bank/back', { token: pay, v: 'Judge' });
  T('backing the Judge: D$1,000 leaves the wallet (D$0 left of the starting D$1,000) and it joins today (none of today\'s bets has started)', r.status === 200 && r.j.d0 === D1 && r.j.wallet === 0, JSON.stringify(r.j));
  T('…once per character, and only with D$1,000 in the wallet', (await call('/acct/bank/back', { token: pay, v: 'Judge' })).status === 409 && (await call('/acct/bank/back', { token: pay, v: 'Grinder' })).status === 409);
  await call('/acct/admin', { token: own, act: 'grant', name: 'Paid Pal', amount: 3000, kind: 'bought' });
  clock = Date.parse('2026-11-30T01:30:00Z');   /* 7:30 PM Central: the Judge's and the Closer's first games are on, the Grinder's isn't */
  r = await call('/acct/bank/back', { token: pay, v: 'Grinder' });
  T('a book none of whose bets has started still joins today, even while other games are on', r.status === 200 && r.j.d0 === D1, JSON.stringify(r.j));
  r = await call('/acct/bank/back', { token: pay, v: 'Closer' });
  T('…a book whose day is under way joins from its next day (Nov 30), untouched until then', r.status === 200 && r.j.d0 === D2 && (await call('/acct/bank', { token: pay })).j.mine.find(x => x.v === 'Closer').value === 1000, JSON.stringify(r.j));
  r = await call('/acct/bank', { token: pay });
  const mj = r.j.mine.find(x => x.v === 'Judge');
  T('…a book whose game is on is on the table: pulling out waits', mj && mj.onTable === true && mj.value === 1000 && (await call('/acct/bank/pull', { token: pay, v: 'Judge' })).status === 409, JSON.stringify(mj));
  /* the Judge's game ends: A wins (+45.45 on its 50), B hasn't started */
  await call('/acct/bank/put', { d: D1, chars: [{ v: 'Judge', name: 'The Judge', picks: [pk('A ML', 0.66, -110, { start: '2026-11-30T01:00Z', hit: true }), pk('B ML', 0.55, -110, { start: '2026-11-30T02:00Z' })] }] }, { 'x-push-key': key });
  clock = Date.parse('2026-11-30T01:50:00Z');
  r = await call('/acct/bank', { token: pay });
  T('graded: the Judge\'s bankroll is D$1,045.45 and the backing is worth D$1,045.45', r.j.chars.find(x => x.v === 'Judge').bal === 1045.45 && r.j.mine.find(x => x.v === 'Judge').value === 1045.45 && r.j.mine.find(x => x.v === 'Judge').onTable === false, JSON.stringify(r.j.mine));
  const w0 = (await call('/acct/me', { token: pay })).j.wallet.bal;
  r = await call('/acct/bank/pull', { token: pay, v: 'Judge' });
  const w1 = (await call('/acct/me', { token: pay })).j.wallet.bal;
  T('pulling out pays the value back into the wallet (+D$1,045.45) and ends the backing', r.status === 200 && near(w1 - w0, 1045.45, 0.001) && !(await call('/acct/bank', { token: pay })).j.mine.some(x => x.v === 'Judge'), `${w0} → ${w1} ${JSON.stringify(r.j)}`);
  T('a membership can be ended (0 days)', (await call('/acct/admin', { token: own, act: 'vip', name: 'Paid Pal', days: 0 })).j.vip === 0 && (await call('/acct/bank', { token: pay })).j.member === false);
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 900)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
