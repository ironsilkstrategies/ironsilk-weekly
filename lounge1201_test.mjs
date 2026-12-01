/* v3.5.51 · Dec 1, Chris ("Yeah start all 6", #2): the VIP lounge for the Yearly plan.
     · an in-app room of its own (the 'vip' Room) that only a live Yearly plan or the owner can open; no public history
     · Desk Drops: the owner pins up to five of the desk's own posts to the top
     · a Telegram seat: a one-person, 7-day invite when TG_BOT_TOKEN + TG_VIP_CHAT are set; otherwise a seat ask on top of the owner's inbox
     · the priority line: Yearly members' inbox threads are marked and sorted first in Admin
     · the Yearly crown beside a Yearly member's name in the members' chat
   Nothing about any other plan's access changes. Whop and Telegram are mocked: no network. */
import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
try {
  const { Accounts, Room } = await import(path.join(W, 'chat/worker.mjs')), L = await import(path.join(W, 'chat/whop-lib.mjs'));
  const now = Date.parse('2026-12-01T18:00:00Z'), end = '2026-12-31T18:00:00.000Z', yend = '2027-12-01T18:00:00.000Z';
  const MON = 'prod_gwisEmG9Fu9mQ', YR = 'prod_xsvc0REtBiz88', PASS = 'prod_IZPaKoGd94Wl8', NBA = 'prod_BWLe8SXIsUH7d';
  const mem = (o = {}) => ({ id: 'mem_' + Math.random().toString(36).slice(2, 10), status: 'active', product_id: MON, current_period_end: end, expires_at: null, created_at: new Date(now - 36e5).toISOString(), cancel_at_period_end: false, ...o });
  const mkS = () => { const m = new Map(); return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '', reverse = false, limit = Infinity } = {}) => { let K = [...m.keys()].sort().filter(k => k.startsWith(prefix)); if (reverse) K.reverse(); return new Map(K.slice(0, limit).map(k => [k, structuredClone(m.get(k))])); } }; };   /* reverse + limit, as Durable Object storage does */
  let clock = now; const whops = new Map(), tg = [];
  let tgReply = { ok: true, result: { invite_link: 'https://t.me/+AbC123xyz' } };
  const wfetch = async (u, i) => { u = String(u);
    if (u.startsWith('https://api.telegram.org/')) { tg.push({ u, b: JSON.parse(i.body) }); return { ok: true, status: 200, json: async () => structuredClone(tgReply) }; }
    if (!u.startsWith('https://api.whop.com/')) throw new Error('unexpected fetch ' + u); const w = whops.get(decodeURIComponent(u.split('/').pop()));
    return w ? { ok: true, status: 200, json: async () => structuredClone(w) } : { ok: false, status: 404, json: async () => ({}) }; };
  const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1', WHOP_API_KEY: 'sk_test_whop' };
  const storage = mkS(); const Ac = new Accounts({ storage }, env, { now: () => clock, fetch: wfetch });
  const call = async (p, body) => { const r = await Ac.fetch(new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '203.0.113.' + Math.floor(Math.random() * 250) }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  const tok = async n => (await call('/acct/signup', { name: n, pass: 'longenough1', age21: true })).j.token;
  const free = await tok('Free Fan'), monthly = await tok('Monthly Fan'), yearly = await tok('Yearly Fan'), yearly2 = await tok('Second Crown'), pass = await tok('Pass Fan'), hoops = await tok('Hoops Fan');
  const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
  whops.set('WHOP-MONN-MONN-MONN', mem({ id: 'mem_mon1' }));
  whops.set('WHOP-YEAR-YEAR-YEAR', mem({ id: 'mem_year1', product_id: YR, current_period_end: yend }));
  whops.set('WHOP-YRTW-YRTW-YRTW', mem({ id: 'mem_year2', product_id: YR, current_period_end: yend }));
  whops.set('WHOP-PASS-PASS-PASS', mem({ id: 'mem_pass1', product_id: PASS, status: 'completed', current_period_end: null }));
  whops.set('WHOP-NBAA-NBAA-NBAA', mem({ id: 'mem_nba1', product_id: NBA, status: 'completed', current_period_end: null }));
  for (const [t, k] of [[monthly, 'MONN'], [yearly, 'YEAR'], [yearly2, 'YRTW'], [pass, 'PASS'], [hoops, 'NBAA']]) { const c = await call('/acct/vip/claim', { token: t, key: `WHOP-${k}-${k}-${k}` }); if (process.env.DBG) console.log(k, JSON.stringify(c)); }

  /* 1 · the account side: who counts as Yearly */
  const yr = async t => (await call('/acct/year', { token: t })).j;
  T('Yearly counts as Yearly, with its renewal date', (x => x.year === true && x.until > Date.parse(yend) - 1 && x.name === 'Yearly Fan')(await yr(yearly)), JSON.stringify(await yr(yearly)));
  T('Monthly, the 2-Day Pass, a League Pass and a free account do not', (await Promise.all([monthly, pass, hoops, free].map(yr))).every(x => x.year === false));
  T('the owner counts, with no end date', (x => x.year === true && x.owner === true && x.until === 0)(await yr(own)));
  T('signed out: no answer', (await call('/acct/year', {})).status === 401);
  const acc = async t => (await call('/acct/me', { token: t })).j.access;
  const A = { m: await acc(monthly), p: await acc(pass), h: await acc(hoops), f: await acc(free) };
  T('every other plan opens exactly what it did: Monthly and the 2-Day Pass all-access, the NBA pass the NBA, free nothing', A.m.all && A.m.paid && !A.m.year && A.p.all && !A.p.year && !A.h.all && A.h.sp.join() === 'nba' && A.h.paid && !A.f.all && !A.f.paid, JSON.stringify(A));
  T('the paid check now says who is Yearly', (await call('/acct/paid', { token: yearly })).j.year === true && (await call('/acct/paid', { token: monthly })).j.year === false && (await call('/acct/paid', { token: monthly })).j.paid === true);

  /* 2 · the lounge room */
  const ACCT = { idFromName: n => n, get: () => ({ fetch: req => Ac.fetch(new Request(req.url.replace('https://x', 'https://x.test'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: req.body, duplex: 'half' })) }) };
  const casts = []; const ws = { send: s => casts.push(JSON.parse(s)) };
  const vip = new Room({ storage: mkS(), getWebSockets: () => [ws], acceptWebSocket() { } }, { ...env, ACCT }, { now: () => clock });
  const vc = async (p, body, ip = '198.51.100.9') => { const x = await vip.fetch(new Request('https://chat.test/chat/vip' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': ip }, body: JSON.stringify(body) })); return { status: x.status, j: await x.json() }; };
  let r = await vc('/join', { acct: yearly });
  const yp = r.j.token;
  T('a Yearly member opens the lounge, the pass no longer than 30 days or the plan', r.status === 200 && yp && r.j.name === 'Yearly Fan' && !r.j.owner && r.j.exp <= now + 30 * 864e5, JSON.stringify(r));
  for (const [n, t] of [['Monthly', monthly], ['the 2-Day Pass', pass], ['a League Pass', hoops], ['a free account', free]]) { r = await vc('/join', { acct: t }); T(`${n} is turned away at the rope`, r.status === 403 && r.j.year === false && !r.j.token, JSON.stringify(r)); }
  T('a made-up sign-in and no sign-in get nothing', (await vc('/join', { acct: 'x'.repeat(40) })).status === 403 && (await vc('/join', {})).status === 401);
  T('no pass, no history and no posting', (await vc('/history', {})).status === 401 && (await vc('/history', { token: 'y'.repeat(32) })).status === 401 && (await vc('/send', { token: 'y'.repeat(32), text: 'hi' })).status === 401);
  const live = async t => (await vip.fetch(new Request('https://chat.test/chat/vip/live?t=' + t, { headers: { upgrade: 'websocket', origin: 'https://ironsilkweekly.com' } }))).status;
  T('the live feed refuses a bad pass', (await live('z'.repeat(32))) === 403);
  r = await vc('/send', { token: yp, text: 'Who else is on the Judge tonight?', pin: true });
  T('a Yearly member posts, crowned; a member can’t pin', r.status === 200 && r.j.message.yr === true && !r.j.message.pin && r.j.message.name === 'Yearly Fan', JSON.stringify(r));
  T('…and the room hears it live', casts.some(c => c.type === 'msg' && c.m.text.startsWith('Who else')));
  const op = (await vc('/join', { acct: own })).j;
  T('the owner opens the lounge as TheDesk', op.owner === true && op.name === 'TheDesk' && op.token);
  const ids = [];
  for (let i = 1; i <= 7; i++) { clock += 1000; const x = await vc('/send', { token: op.token, text: 'Desk note ' + i, pin: i % 2 === 1 }); ids.push(x.j.message.id); }
  let h = (await vc('/history', { token: yp })).j;
  T('Desk Drops: the owner pins as they post, newest first', h.pins[0].text === 'Desk note 7' && h.pins.every(p => p.pin && p.owner), JSON.stringify(h.pins.map(p => p.text)));
  await vc('/pin', { token: op.token, id: ids[1] }); clock += 1000; await vc('/pin', { token: op.token, id: ids[3] });
  h = (await vc('/history', { token: yp })).j;
  T('…pinning an earlier desk post works, and only five drops are kept', h.pins.length === 5 && !h.pins.some(p => p.text === 'Desk note 1'), JSON.stringify(h.pins.map(p => p.text)));
  T('a member’s post can’t become a Desk Drop', (await vc('/pin', { token: op.token, id: h.messages.find(m => !m.owner).id })).status === 400);
  T('members can’t pin, unpin or delete', (await vc('/pin', { token: yp, id: ids[5] })).status === 403 && (await vc('/unpin', { token: yp, id: ids[6] })).status === 403 && (await vc('/del', { token: yp, id: ids[6] })).status === 403);
  r = await vc('/unpin', { token: op.token, id: ids[6] });
  h = (await vc('/history', { token: yp })).j;
  T('the owner unpins: the post stays in the room, off the drops', r.status === 200 && !h.pins.some(p => p.id === ids[6]) && h.messages.some(m => m.id === ids[6] && !m.pin));
  await vc('/del', { token: op.token, id: ids[4] }); h = (await vc('/history', { token: yp })).j;
  T('the owner deletes: gone from the room and the drops, and the room is told', !h.messages.some(m => m.id === ids[4]) && !h.pins.some(m => m.id === ids[4]) && casts.some(c => c.type === 'del' && c.id === ids[4]));
  await vc('/send', { token: yp, text: 'one' }); r = await vc('/send', { token: yp, text: 'two' });
  T('members are rate-limited like the members’ chat', r.status === 429);
  clock += 5000; r = await vc('/send', { token: yp, text: '<script>alert(1)</script> visit evil' });
  T('posts are cleaned and capped like the members’ chat', r.status === 200 && r.j.message.text.length <= 500);
  const yp2 = (await vc('/join', { acct: yearly2 }, '198.51.100.20')).j.token;
  T('a second Yearly member sees the same room', (await vc('/history', { token: yp2 }, '198.51.100.20')).j.messages.some(m => m.text.startsWith('Who else')));

  /* 3 · the crown in the members' chat */
  const room = new Room({ storage: mkS(), getWebSockets: () => [], acceptWebSocket() { } }, { ...env, ACCT }, { now: () => clock });
  const rc = async (p, body, ip) => { const x = await room.fetch(new Request('https://chat.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': ip }, body: JSON.stringify(body) })); return { status: x.status, j: await x.json() }; };
  const yj = (await rc('/chat/join', { name: 'Yearly Fan', acct: yearly }, '198.51.100.31')).j, mj = (await rc('/chat/join', { name: 'Monthly Fan', acct: monthly }, '198.51.100.32')).j;
  const ym = (await rc('/chat/send', { token: yj.token, text: 'crowned' }, '198.51.100.31')).j.message, mm = (await rc('/chat/send', { token: mj.token, text: 'plain' }, '198.51.100.32')).j.message;
  T('in the members’ chat a Yearly member’s post carries the crown, Monthly’s doesn’t', ym && ym.yr === true && mm && !mm.yr, JSON.stringify({ ym, mm }));

  /* 4 · the Telegram seat */
  r = await call('/acct/vip/seat', { token: monthly });
  T('a seat is Yearly only', r.status === 403 && (await call('/acct/vip/seat', { token: free })).status === 403 && (await call('/acct/vip/seat', { token: own })).status === 400);
  r = await call('/acct/vip/seat', { token: yearly });
  T('with no Telegram chat set, the seat ask lands in the owner’s inbox', r.status === 200 && r.j.asked === true && tg.length === 0, JSON.stringify(r));
  T('…once a day, not a pile', (x => x.j.asked && x.j.at === r.j.at)(await call('/acct/vip/seat', { token: yearly })));
  let me = (await call('/acct/me', { token: yearly })).j;
  T('…and the member sees it was asked', me.seatAsk === r.j.at && me.seat === null && me.inbox.msgs.some(m => m.seat));
  clock += 60e3; await call('/acct/inbox/send', { token: monthly, text: 'Monthly question' });
  clock += 60e3; await call('/acct/inbox/send', { token: yearly2, text: 'Yearly question' });
  let ib = (await call('/acct/admin', { token: own, act: 'inbox' })).j;
  const rows = ib.threads || ib.inbox || ib.list || [];
  T('Admin inbox: Yearly threads marked and on top, the seat ask flagged', rows.length >= 3 && rows[0].vip && rows[1].vip && !rows[2].vip && rows.some(x => x.seat && x.name === 'Yearly Fan') && rows.some(x => x.name === 'Monthly Fan' && !x.vip), JSON.stringify(rows.map(x => [x.name, x.vip, x.seat])));
  Ac.env = { ...env, TG_BOT_TOKEN: 'bot-tok', TG_VIP_CHAT: '-1001234' };
  r = await call('/acct/vip/seat', { token: yearly2 });
  T('with TG_VIP_CHAT set, Telegram makes a one-person, 7-day invite', r.status === 200 && r.j.link === 'https://t.me/+AbC123xyz' && tg.length === 1 && tg[0].b.member_limit === 1 && tg[0].b.chat_id === '-1001234' && tg[0].b.expire_date === Math.floor((clock + 7 * 864e5) / 1000), JSON.stringify({ r, tg }));
  T('…asked again, the same link comes back without a new one', (await call('/acct/vip/seat', { token: yearly2 })).j.link === 'https://t.me/+AbC123xyz' && tg.length === 1);
  T('…and it shows on the account', (await call('/acct/me', { token: yearly2 })).j.seat.link === 'https://t.me/+AbC123xyz');
  tgReply = { ok: true, result: { invite_link: 'https://evil.example/+x' } }; clock += 2 * 864e5;
  r = await call('/acct/vip/seat', { token: yearly });
  T('a link that isn’t a t.me invite is never handed out; the ask goes to the desk', r.status === 200 && !r.j.link && r.j.asked, JSON.stringify(r));
} catch (e) { T('the test ran', false, e && e.stack || e); }
console.log(out.join('\n'));
const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
