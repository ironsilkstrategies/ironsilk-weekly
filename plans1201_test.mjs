/* v3.5.50 · Dec 1, Chris ("Build it"): each Whop plan opens only what it pays for.
     · Monthly, Yearly, the 2-Day Pass: the full members' card (the 2-Day Pass for 48 hours from purchase, not ten years).
     · a League Pass: its own league's picks, parlays and props through that league's season; every other league as the public sees it.
     · one account can hold several plans; any paid plan posts in the members' chatroom without an invite code.
   chat/whop-lib.mjs maps the plans, chat/card-lib.mjs cuts the card, the chat worker serves it, the autopilot hands it over.
   Whop is mocked: no network. */
import path from 'path'; import { fileURLToPath } from 'url'; import crypto from 'node:crypto';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
try {
  const L = await import(path.join(W, 'chat/whop-lib.mjs')), C = await import(path.join(W, 'chat/card-lib.mjs'));
  const { PLANS, whopRead, accessOf, vipOf, whopSync, whopDueOne, lastDayEnd, WHOP_GRACE } = L, { cardFor, cardClean } = C;
  const now = Date.parse('2026-12-01T18:00:00Z'), end = '2026-12-31T18:00:00.000Z';
  const MON = 'prod_gwisEmG9Fu9mQ', YR = 'prod_xsvc0REtBiz88', PASS = 'prod_IZPaKoGd94Wl8', NBA = 'prod_BWLe8SXIsUH7d', NFL = 'prod_2Q4gVxPSwk5sw';
  const mem = (o = {}) => ({ id: 'mem_' + Math.random().toString(36).slice(2, 10), status: 'active', product_id: MON, current_period_end: end, expires_at: null, created_at: new Date(now - 36e5).toISOString(), cancel_at_period_end: false, ...o });

  /* 1 · the plans, told apart by their Whop product */
  T('all eight Whop products are known plans: Monthly, Yearly, 2-Day Pass and five League Passes', Object.keys(PLANS).length === 8 && PLANS[MON].plan === 'month' && PLANS[YR].plan === 'year' && PLANS[PASS].plan === 'pass'
    && ['nfl', 'ncaaf', 'ncaab', 'nba', 'nhl'].every(sp => Object.values(PLANS).some(p => p.plan === 'league' && p.sp === sp)));
  let M = whopRead(mem(), now, '');
  T('Monthly works with no WHOP_PRODUCT_ID set, until its period ends plus a day', M.ok && M.plan === 'month' && M.until === Date.parse(end) + WHOP_GRACE, JSON.stringify(M));
  M = whopRead(mem({ product_id: PASS, status: 'completed', current_period_end: null }), now, '');
  T('the 2-Day Pass runs 48 hours from purchase, not ten years', M.ok && M.plan === 'pass' && M.until === now - 36e5 + 48 * 36e5, JSON.stringify(M));
  T('…and once its 48 hours are up it no longer unlocks', !whopRead(mem({ product_id: PASS, status: 'completed', current_period_end: null, created_at: new Date(now - 49 * 36e5).toISOString() }), now, '').ok);
  T('…with no purchase time from Whop, it counts from the first claim', (x => x.ok && x.until === now - 5 * 36e5 + 48 * 36e5)(whopRead(mem({ product_id: PASS, status: 'completed', current_period_end: null, created_at: null }), now, '', now - 5 * 36e5)));
  M = whopRead(mem({ product_id: NBA, status: 'completed', current_period_end: null }), now, '');
  T('an NBA League Pass runs through the end of the NBA season, for the NBA only', M.ok && M.plan === 'league' && M.sp === 'nba' && M.until === lastDayEnd('2027-06-30'), JSON.stringify(M));
  T('season ends are Central time: 11:59 PM CDT in summer, CST in winter', lastDayEnd('2027-06-30') === Date.parse('2027-06-30T23:59:59-05:00') && lastDayEnd('2027-01-26') === Date.parse('2027-01-26T23:59:59-06:00'));
  T('a product outside TheDesk is refused', (x => !x.ok && x.why === 'product')(whopRead(mem({ product_id: 'prod_SomeoneElse' }), now, '')));

  /* 2 · what an account can open */
  const keep = (m, n = now) => { const R = whopRead(m, n, ''); return { id: R.id, st: R.st, prod: R.prod, plan: R.plan, sp: R.sp, label: R.label, start: R.start, until: R.until, end: R.end, cancel: R.cancel, chk: n }; };
  const lg = { wh: [keep(mem({ product_id: NBA, status: 'completed', current_period_end: null }))] }; whopSync(lg);
  let A = accessOf(lg, now);
  T('a League Pass alone: the NBA, paid (posts in the chatroom), not all-access, no VIP date', !A.all && A.sp.join() === 'nba' && A.paid && !A.year && vipOf(lg) === 0, JSON.stringify(A));
  const two = { wh: [lg.wh[0], keep(mem({ product_id: NFL, status: 'completed', current_period_end: null }))] }; whopSync(two);
  T('one account holds two League Passes: both leagues open', accessOf(two, now).sp.sort().join() === 'nba,nfl', JSON.stringify(accessOf(two, now)));
  const mix = { wh: [lg.wh[0], keep(mem())] }; whopSync(mix); A = accessOf(mix, now);
  T('a League Pass plus Monthly: all-access, and the VIP date is Monthly\'s', A.all && A.paid && vipOf(mix) === Date.parse(end) + WHOP_GRACE && mix.whop.plan === 'month', JSON.stringify(A));
  const yr = { wh: [keep(mem({ product_id: YR }))] }; whopSync(yr);
  T('Yearly: all-access and marked Yearly (the VIP lounge)', accessOf(yr, now).all && accessOf(yr, now).year && !accessOf(mix, now).year);
  T('a free account: nothing', (x => !x.all && !x.sp.length && !x.paid)(accessOf({}, now)) && (x => x.all && x.paid)(accessOf({ owner: true }, now)));
  T('a pass past its own end isn\'t asked about again; a live one near its end is', !whopDueOne({ id: 'm', st: 'completed', plan: 'pass', until: now - 1, chk: 0 }, now) && whopDueOne({ id: 'm', st: 'active', plan: 'month', until: now + 864e5, chk: 0 }, now));

  /* 3 · cutting the card */
  const at = h => new Date(now + h * 36e5).toISOString();
  const card = () => ({ d: '2026-12-01',
    today: { d: '2026-12-01', picks: [{ sp: 'nba', game: 'A@B', pick: 'A ML', start: at(3), calls: ['x'] }, { sp: 'nfl', game: 'C@D', pick: 'C -3', start: at(3), calls: ['y'] }, { sp: 'nhl', game: 'E@F', pick: 'E ML', start: at(-1), calls: ['z'] }], props: [{ sp: 'nba', player: 'P1', start: at(3) }, { sp: 'nfl', player: 'P2', start: at(3) }] },
    parlay: { legs: [{ sp: 'nba', pick: 'A ML', start: at(3) }, { sp: 'nfl', pick: 'C -3', start: at(3) }] },
    characters: [{ v: 'Judge', picks: [{ sp: 'nba', pick: 'A ML', start: at(3) }, { sp: 'nfl', pick: 'C -3', start: at(3) }, { sp: 'nfl', kind: 'prop', pick: 'P2 o', start: '' }], teams: [{ team: 'A', now: 1 }] }],
    vip: { parlays: [{ legs: [{ sp: 'nba' }, { sp: 'nba' }] }, { legs: [{ sp: 'nba' }, { sp: 'nfl' }] }], props: [{ sp: 'nba' }, { sp: 'nhl' }], top10: [{ sp: 'nba' }, { sp: 'nfl' }], banker: { legs: [{ sp: 'nfl' }] } },
    board: { games: [{ sp: 'nba' }, { sp: 'ncaab' }] }, props: { props: [{ sp: 'nba' }, { sp: 'nfl' }] }, founder: { tix: [{ legs: [{ sp: 'nba' }] }, { legs: [{ sp: 'nhl' }] }] } });
  const full = cardFor(card(), accessOf(mix, now), now);
  T('all-access: the whole card, nothing sealed', full.today.picks.every(x => !x.hidden && x.calls) && full.vip.top10.length === 2 && full.board.games.length === 2 && full.member.all === true);
  const N = cardFor(card(), { all: false, sp: ['nba'] }, now), txt = JSON.stringify(N);
  T('NBA League Pass: NBA picks open with the characters\' calls', N.today.picks[0].pick === 'A ML' && N.today.picks[0].calls && N.today.props[0].player === 'P1', JSON.stringify(N.today));
  T('…an NFL pick three hours out is sealed, exactly as the public sees it', N.today.picks[1].hidden === true && !N.today.picks[1].pick && N.today.props[1].hidden === true && N.parlay.legs[1].hidden && !txt.includes('C -3') && !txt.includes('P2'), txt.slice(0, 600));
  T('…an NHL pick already open shows its pick but not the characters\' calls', N.today.picks[2].pick === 'E ML' && !N.today.picks[2].calls);
  T('…a character\'s NFL calls are sealed, its NBA call open; team rows lose today\'s marks', N.characters[0].picks[0].pick === 'A ML' && N.characters[0].picks[1].hidden && N.characters[0].picks[2].hidden && !('now' in N.characters[0].teams[0]));
  T('…VIP parlays only when every leg is NBA; props, Top 10, board and prop board filtered to the NBA; the NFL Banker dropped',
    N.vip.parlays.length === 1 && N.vip.props.length === 1 && N.vip.top10.length === 1 && N.vip.banker === null && N.board.games.length === 1 && N.props.props.length === 1 && N.founder.tix.length === 1 && N.member.all === false && N.member.sp.join() === 'nba', JSON.stringify(N.vip));
  T('a free account gets no card at all', cardFor(card(), accessOf({}, now), now) === null);
  T('only the card\'s own sections are taken from the autopilot, for one card day', (x => x && x.d === '2026-12-01' && !('record' in x) && x.vip)(cardClean({ card: { ...card(), record: { w: 9 } } })) && cardClean({ card: { today: { d: 'nope' } } }) === null);

  /* 4 · the chat worker: the card, the paid check, freeing one plan */
  const { Accounts, Room } = await import(path.join(W, 'chat/worker.mjs'));
  const mkS = () => { const m = new Map(); return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '' } = {}) => new Map([...m.keys()].sort().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) }; };
  const storage = mkS(); let clock = now; const whops = new Map();
  const wfetch = async u => { if (!String(u).startsWith('https://api.whop.com/')) throw new Error('unexpected fetch ' + u); const k = decodeURIComponent(String(u).split('/').pop()), w = whops.get(k);
    return w ? { ok: true, status: 200, json: async () => structuredClone(w) } : { ok: false, status: 404, json: async () => ({}) }; };
  const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1', WHOP_API_KEY: 'sk_test_whop' };
  const Ac = new Accounts({ storage }, env, { now: () => clock, fetch: wfetch });
  const call = async (p, body, h = {}) => { const r = await Ac.fetch(new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '203.0.113.' + Math.floor(Math.random() * 250), ...h }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  const tok = async n => (await call('/acct/signup', { name: n, pass: 'longenough1', age21: true })).j.token;
  const free = await tok('Free Fan'), hoops = await tok('Hoops Fan'), monthly = await tok('Monthly Fan');
  const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
  whops.set('WHOP-NBAA-NBAA-NBAA', mem({ id: 'mem_nba1', product_id: NBA, status: 'completed', current_period_end: null }));
  whops.set('WHOP-NFLL-NFLL-NFLL', mem({ id: 'mem_nfl1', product_id: NFL, status: 'completed', current_period_end: null }));
  whops.set('WHOP-MONN-MONN-MONN', mem({ id: 'mem_mon1' }));
  let r = await call('/acct/vip/claim', { token: hoops, key: 'WHOP-NBAA-NBAA-NBAA' });
  T('claiming an NBA League Pass: on through the season, labeled as such, no VIP', r.status === 200 && r.j.plan === 'league' && r.j.sp === 'nba' && r.j.until === lastDayEnd('2027-06-30') && /NBA/.test(r.j.label), JSON.stringify(r.j));
  r = await call('/acct/vip/claim', { token: hoops, key: 'WHOP-NFLL-NFLL-NFLL' });
  let me = (await call('/acct/me', { token: hoops })).j;
  T('…a second League Pass sits beside the first on the same account', r.status === 200 && me.whops.length === 2 && me.access.sp.sort().join() === 'nba,nfl' && me.member === false, JSON.stringify({ whops: me.whops, access: me.access }));
  await call('/acct/vip/claim', { token: monthly, key: 'WHOP-MONN-MONN-MONN' });
  const sk = crypto.createHmac('sha256', env.ADMIN_CODE).update('thedesk-push-v1').digest('hex');
  T('the card can only be handed over with the push key', (await call('/acct/card/put', { card: card() })).status === 403 && (await call('/acct/card/put', { card: card() }, { 'x-push-key': 'nope' })).status === 403);
  T('before any card arrives a member is told there\'s none yet', (x => x.status === 200 && x.j.none === true)(await call('/acct/card', { token: monthly })));
  r = await call('/acct/card/put', { sig: 'abc', card: card() }, { 'x-push-key': sk });
  T('the autopilot hands it over', r.status === 200 && r.j.ok && r.j.d === '2026-12-01', JSON.stringify(r));
  r = await call('/acct/card', { token: free });
  T('a free account is refused the members\' card', r.status === 403 && !JSON.stringify(r.j).includes('A ML'), JSON.stringify(r));
  r = await call('/acct/card', { token: monthly });
  T('Monthly gets the whole card', r.status === 200 && r.j.card.member.all && r.j.card.today.picks.every(x => !x.hidden) && r.j.card.vip.top10.length === 2);
  r = await call('/acct/card', { token: hoops });
  T('NBA + NFL passes get both leagues, and NHL\'s open pick without its calls', r.status === 200 && !r.j.card.member.all && r.j.card.today.picks[1].pick === 'C -3' && !r.j.card.today.picks[2].calls && r.j.card.board.games.length === 1, JSON.stringify(r.j.card.today));
  T('signed out: no card', (await call('/acct/card', {})).status === 401);
  T('the paid check: League Pass yes, free no', (await call('/acct/paid', { token: hoops })).j.paid === true && (await call('/acct/paid', { token: free })).j.paid === false);
  r = await call('/acct/admin', { token: own, act: 'whopfree', name: 'Hoops Fan', id: 'mem_nfl1' });
  me = (await call('/acct/me', { token: hoops })).j;
  T('the owner frees one plan by its ID; the other stays', r.status === 200 && me.whops.length === 1 && me.access.sp.join() === 'nba', JSON.stringify(me.access));

  /* 5 · the chatroom: a paid account posts without an invite code */
  const ACCT = { idFromName: n => n, get: () => ({ fetch: req => Ac.fetch(new Request(req.url.replace('https://x', 'https://x.test'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: req.body, duplex: 'half' })) }) };
  const room = new Room({ storage: mkS(), getWebSockets: () => [], acceptWebSocket() { } }, { ...env, ACCT }, { now: () => clock });
  const rc = async (p, body, ip = '198.51.100.9') => { const x = await room.fetch(new Request('https://chat.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': ip }, body: JSON.stringify(body) })); return { status: x.status, j: await x.json() }; };
  r = await rc('/chat/join', { name: 'Hoops Fan', acct: hoops });
  T('a League Pass member joins the chatroom with no invite code, the pass no longer than the plan', r.status === 200 && r.j.token && r.j.exp <= lastDayEnd('2027-06-30') && r.j.exp <= now + 30 * 864e5, JSON.stringify(r));
  T('…and posts', (await rc('/chat/send', { token: r.j.token, text: 'NBA tonight' })).status === 200);
  r = await rc('/chat/join', { name: 'Free Fan', acct: free }, '198.51.100.10');
  /* v3.5.61 · Chris, Dec 6: "even if you sign up without a paid subscription you can use the regular chat" */
  T('a free account joins the regular chat with no invite code (a 30-day pass, not marked paid)', r.status === 200 && r.j.token && !r.j.owner && r.j.exp === clock + 30 * 864e5, JSON.stringify(r));
  T('…and posts', (await rc('/chat/send', { token: r.j.token, text: 'free and talking' })).status === 200);
  r = await rc('/chat/join', { name: 'Desk Fan', acct: own }, '198.51.100.12');
  T('the owner\'s own account joins as TheDesk, the owner, with no code', r.status === 200 && r.j.name === 'TheDesk' && r.j.owner === true, JSON.stringify(r));
  r = await rc('/chat/join', { name: 'TheDesk', acct: free }, '198.51.100.13');
  T('a free account can\'t take the owner\'s name', r.status === 400 && !r.j.token, JSON.stringify(r));
  r = await rc('/chat/join', { name: 'Walk In' }, '198.51.100.14');
  T('signed out with no code: told to sign in (a free account works)', r.status === 403 && /sign in/.test(r.j.error) && /free/.test(r.j.error), JSON.stringify(r));
  { const vr = new Room({ storage: mkS(), getWebSockets: () => [], acceptWebSocket() { } }, { ...env, ACCT }, { now: () => clock });
    const vj = async t => { const x = await vr.fetch(new Request('https://chat.test/chat/vip/join', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '198.51.100.15' }, body: JSON.stringify({ acct: t }) })); return { status: x.status, j: await x.json() }; };
    const a = await vj(free), b = await vj(hoops), c = await vj(own);
    T('the VIP lounge keeps its own door: a free account and a League Pass are refused, the owner gets in', a.status === 403 && b.status === 403 && c.status === 200 && !!c.j.token, JSON.stringify([a, b, c])); }
  T('a made-up sign-in gets nothing', (await rc('/chat/join', { name: 'Nobody Here', acct: 'x'.repeat(40) }, '198.51.100.11')).status === 403);

  /* 6 · the autopilot's members' page: the open-beta form after the beta ends */
  const Wk = await import(path.join(W, 'autopilot/worker.mjs')), Pu = await import(path.join(W, 'autopilot/pulse.mjs'));
  const AFTER = Date.parse('2026-12-02T15:00:00Z');
  const feed = { beta: true, betaSig: 's', today: { d: '2026-12-02', picks: [{ sp: 'nba', game: 'A@B', pick: 'A ML', start: new Date(AFTER + 5 * 36e5).toISOString(), calls: ['x'] }], props: [] }, vip: { top10: [{ sp: 'nba' }] }, board: { games: [] }, characters: [{ v: 'Judge', picks: [{ sp: 'nba', pick: 'A ML', start: new Date(AFTER + 5 * 36e5).toISOString() }], teams: [] }] };
  const pub = Wk.publicView(feed, {}, AFTER), mv = Wk.publicView(feed, {}, AFTER, true);
  T('after the beta the public page seals the pick and drops the VIP blocks…', pub.today.picks[0].hidden && !pub.vip && pub.characters[0].picks[0].hidden);
  T('…the members\' page keeps them open, marked as the members\' page', !mv.today.picks[0].hidden && mv.today.picks[0].calls && mv.vip.top10.length === 1 && !mv.characters[0].picks[0].hidden && mv.member === true && !mv.betaSig);
  const sent = []; const n1 = await Pu.cardSend(mv, 'sig1', { pushCode: env.ADMIN_CODE, fetch: async (u, i) => { sent.push({ u, i }); return { ok: true, status: 200 }; } }, {});
  const n2 = await Pu.cardSend(mv, 'sig1', { pushCode: env.ADMIN_CODE, fetch: async () => { throw new Error('should not send twice'); } }, {});
  const body = sent[0] && JSON.parse(sent[0].i.body);
  T('the autopilot sends it to /acct/card/put with the push key, once per change', n1 === 1 && n2 === 0 && sent[0].u.endsWith('/acct/card/put') && sent[0].i.headers['x-push-key'] === sk && body.card.today && body.card.vip && !('record' in body.card), JSON.stringify(sent[0] && sent[0].u));
} catch (e) { T('the test ran', false, e && e.stack || e); }
console.log(out.join('\n'));
const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
