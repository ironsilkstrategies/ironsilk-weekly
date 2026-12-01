/* v106 · Dec 1, Chris ("Yeah start all 6", #2): the VIP lounge for the Yearly plan, in the app.
     · signed out or on any other plan: a locked door that says what's behind it and the way in (Yearly checkout once the beta ends)
     · Yearly or the owner: the lounge itself (Desk Drops, the room, the Telegram seat, the priority line); the owner pins and deletes
     · the crown beside a Yearly member's name in the members' chat, and a strip from the chat into the lounge
   Real browser, the repo's files, the chat server mocked. Phone screenshots land in SHOTS (default /mnt/project-files/thedesk/lounge). */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const SHOTS = process.env.SHOTS || (fs.existsSync('/mnt/project-files') ? '/mnt/project-files/thedesk/lounge' : ''); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-12-01T20:00:00Z'), D = '2026-12-01', CHAT = 'thedesk-chat.ironsilkstrategies.workers.dev';
const PLANS = [{ id: 'month', name: 'Monthly', price: 50, per: 'month', note: 'Everything, every day' }, { id: 'year', name: 'Yearly', price: 300, per: 'year', note: 'Everything, plus the VIP lounge on Telegram and in the app', best: true }];
const feedOf = beta => ({ v: 4, beta, brand: 'TheDesk', plans: PLANS, generated: AT - 20 * 60e3, record: { w: 61, l: 45, pu: 0, u: 1.65, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: AT - 6 * 36e5, unlockMin: 30, props: [], picks: [] }, characters: [], founder: { tix: [] } });
const YEND = Date.parse('2027-12-01T18:00:00Z');
const ME = {
  monthly: { name: 'Monthly Fan', owner: false, member: true, access: { all: true, sp: [], paid: true, year: false }, whops: [{ plan: 'month', label: 'Monthly', st: 'active', until: AT + 30 * 864e5, end: AT + 29 * 864e5 }], tickets: [], bets: [], inbox: { msgs: [], unread: 0 }, seat: null, seatAsk: 0 },
  yearly: { name: 'Marcus T', owner: false, member: true, access: { all: true, sp: [], paid: true, year: true }, whops: [{ plan: 'year', label: 'Yearly', st: 'active', until: YEND + 864e5, end: YEND }], tickets: [], bets: [], inbox: { msgs: [{ from: 'me', text: 'Is the NBA card in by 5?', t: AT - 3 * 36e5 }, { from: 'desk', text: 'Locks at 5:30 CT tonight. Judge has two plays.', t: AT - 2.5 * 36e5 }], unread: 0 }, seat: null, seatAsk: 0 },
  owner: { name: 'TheDesk', owner: true, member: true, access: { all: true, sp: [], paid: true, year: true }, whops: [], tickets: [], bets: [], inbox: { msgs: [], unread: 0 }, seat: null, seatAsk: 0 } };
const m = (min, name, text, o = {}) => ({ id: (AT - min * 60e3).toString(36).padStart(9, '0') + 'ab' + name.length, name, text, ts: AT - min * 60e3, ...o });
const PINS = [m(40, 'TheDesk', 'Early read: the Judge is leaning Knicks ML tonight. Full card locks at 5:30 CT.', { owner: true, pin: true }), m(300, 'TheDesk', 'Sweat Board goes live for Yearly first this week. Tell me what you want on it.', { owner: true, pin: true })];
const ROOM = [m(95, 'Dre', 'Who else rode the Oracle parlay last night? 3 for 3.', { yr: true }), m(80, 'Kelsey', 'Cashed it. The props board has been money all week.', { yr: true }), PINS[0], m(25, 'Marcus T', 'Knicks at home off a loss is my favorite spot. I’m in.', { yr: true }), m(8, 'Dre', 'Same. Riding the Judge.', { yr: true })];
async function visit(b, who, start, opt = {}) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [], out = [], hits = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR|WebSocket/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(s => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); if (s) localStorage.setItem('tdp.acct', JSON.stringify({ name: s, token: 'tok-' + s.replace(/\W/g, '') + '-'.repeat(20) })); } catch (e) { } }, who ? ME[who].name : '');
  const feed = feedOf(opt.beta !== undefined ? opt.beta : false), H = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
  const room = { list: ROOM.map(x => ({ ...x })), pins: PINS.map(x => ({ ...x })) };
  await p.routeWebSocket(/\/chat\/(vip\/)?live/, ws => { hits.push('ws:' + new URL(ws.url()).pathname); ws.onMessage(() => { }); });
  await p.route('**/*', async r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === CHAT) { let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) { }
      const P = u.pathname; hits.push(P);
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': 'content-type' } });
      if (P === '/acct/me') return who ? r.fulfill({ status: 200, headers: H, body: JSON.stringify(ME[who]) }) : r.fulfill({ status: 401, headers: H, body: '{}' });
      if (P === '/chat/vip/join') return ME[who] && ME[who].access.year ? r.fulfill({ status: 200, headers: H, body: JSON.stringify({ token: 'vlpass-' + 'x'.repeat(30), name: ME[who].name, owner: ME[who].owner, exp: AT + 30 * 864e5 }) }) : r.fulfill({ status: 403, headers: H, body: '{"error":"the lounge is for Yearly members","year":false}' });
      if (P === '/chat/vip/history') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ messages: opt.empty ? [] : room.list, pins: opt.empty ? [] : room.pins, me: { name: ME[who].name, owner: ME[who].owner } }) });
      if (P === '/chat/vip/send') { const x = { id: 'zz' + room.list.length + 'new', name: ME[who].name, owner: ME[who].owner, yr: !ME[who].owner, text: body.text, ts: AT, ...(body.pin && ME[who].owner ? { pin: true } : {}) }; room.list.push(x); if (x.pin) room.pins.unshift(x); hits.push({ send: body }); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ message: x }) }); }
      if (P === '/chat/vip/pin') { const x = room.list.find(y => y.id === body.id); x.pin = true; room.pins.unshift(x); hits.push({ pin: body.id }); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, pins: room.pins }) }); }
      if (P === '/acct/vip/seat') { hits.push('seat'); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ asked: true, at: AT }) }); }
      if (P === '/chat/history') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ messages: [m(30, 'Kelsey', 'Anyone tailing the NHL lean?', { yr: true }), m(20, 'Sam R', 'Not me, sitting tonight out.'), m(10, 'Marcus T', 'Knicks ML, I’m in.', { yr: true })] }) });
      return r.fulfill({ status: 404, headers: H, body: '{}' }); }
    if (u.hostname !== 'desk.test') { out.push(u.href); return r.abort(); }
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + (start || '#lounge'), { waitUntil: 'load' }); await p.waitForSelector('.view:not([hidden]) .title', { timeout: 8000 }); await p.waitForTimeout(1300);
  return { p, ctx, errs, out, hits };
}
const shot = async (p, n, full) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n), fullPage: !!full }); };
const noSide = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const txt = (p, s) => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', s);
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · signed out: the locked door */
    let v = await visit(b, '');
    let t = await txt(v.p, '#v-lounge');
    T('signed out, the lounge is a locked door: what’s behind it and five perks', /The VIP Lounge/i.test(t) && /Yearly members only/i.test(t) && await v.p.$$eval('#v-lounge .vl-perks li', l => l.length) === 5, t.slice(0, 300));
    T('…the way in: sign in, or go yearly at its own Whop checkout', /Sign in to open it/.test(t) && await v.p.$$eval('#v-lounge a[data-plan="year"]', l => l.length === 1 && /thedesk-vip-yearly|whop\.com/.test(l[0].href) && l[0].target === '_blank'), t);
    T('…the room goes black and gold', await v.p.evaluate(() => getComputedStyle(document.querySelector('.felt')).backgroundImage.includes('26, 20, 8')));
    T('…no room is asked for', !v.hits.some(h => typeof h === 'string' && h.startsWith('/chat/vip')), JSON.stringify(v.hits));
    T('…fits a phone, no sideways scroll, no errors', await noSide(v.p) && v.errs.length === 0, v.errs.join(' | '));
    await shot(v.p, '01-locked-door.png', true);
    await v.p.evaluate(() => { location.hash = '#today'; }); await v.p.waitForTimeout(500);
    T('leaving the lounge puts the felt back', !(await v.p.evaluate(() => getComputedStyle(document.querySelector('.felt')).backgroundImage.includes('26, 20, 8')))); await v.ctx.close();

    /* 2 · Monthly: still the door, with the upgrade */
    v = await visit(b, 'monthly'); t = await txt(v.p, '#v-lounge');
    T('Monthly sees the door with “Upgrade to Yearly, $300” and a way to add a Yearly key', /You’re on Monthly/.test(t) && /Upgrade to Yearly, \$300/.test(t) && /Already yearly\? Add your key/.test(t), t.slice(0, 400));
    T('…and is never given the room', !(await v.p.$('#vlMsgs')) && !v.hits.includes('/chat/vip/history'), JSON.stringify(v.hits));
    T('…no errors', v.errs.length === 0, v.errs.join(' | '));
    await shot(v.p, '02-door-monthly.png'); await v.ctx.close();
    v = await visit(b, 'monthly', '#lounge', { beta: true }); t = await txt(v.p, '#v-lounge');
    T('during the beta nothing is for sale: no checkout, the door says Yearly opens when the beta ends', !(await v.p.$('#v-lounge a[href*="whop"]')) && /opens for sale when the beta ends/.test(t), t.slice(0, 400)); await v.ctx.close();

    /* 3 · Yearly: inside */
    v = await visit(b, 'yearly'); await v.p.waitForSelector('#vlMsgs .vl-msg', { timeout: 5000 }).catch(() => { });
    t = await txt(v.p, '#v-lounge');
    T('a Yearly member walks in: renewal date, Desk Drops, the room', /Yearly member · renews Dec 1/.test(t) && await v.p.$$eval('#vlDrops .vl-drop', l => l.length) === 2 && await v.p.$$eval('#vlMsgs .vl-msg', l => l.length) === 5, t.slice(0, 500));
    T('…the newest drop leads and is marked', /Newest drop/.test(await txt(v.p, '#vlDrops .vl-drop.newest')) && /Knicks ML/.test(await txt(v.p, '#vlDrops .vl-drop.newest')));
    T('…the desk’s posts stand out, members wear the crown', await v.p.$$eval('#vlMsgs .vl-msg.desk', l => l.length) === 1 && await v.p.$$eval('#vlMsgs .vl-msg:not(.desk) .crown', l => l.length) === 4);
    T('…live when the room connects', await v.p.evaluate(() => document.getElementById('vlLive').classList.contains('on')) && v.hits.includes('ws:/chat/vip/live'), JSON.stringify(v.hits));
    T('…a member gets no pin box and no delete buttons', !(await v.p.$('.vl-pin')) && !(await v.p.$('.vl-mod')));
    T('…the seat and the priority line, with the thread so far', /Your Telegram seat/.test(t) && /Get my seat/.test(t) && /The priority line/.test(t) && /Locks at 5:30 CT/.test(t));
    T('…fits a phone, no errors', await noSide(v.p) && v.errs.length === 0, v.errs.join(' | '));
    await v.p.evaluate(() => window.scrollTo(0, 0)); await shot(v.p, '03-inside-top.png');
    await v.p.evaluate(() => document.querySelector('.vl-h:nth-of-type(2)') && document.querySelectorAll('.vl-h')[1].scrollIntoView()); await v.p.waitForTimeout(200); await shot(v.p, '04-the-room.png');
    await shot(v.p, '05-inside-full.png', true);
    await v.p.fill('#vlText', 'Tailing the Judge. Let’s eat.'); await v.p.click('.vl-compose button[type=submit]'); await v.p.waitForTimeout(500);
    T('posting puts it in the room', /Tailing the Judge/.test(await txt(v.p, '#vlMsgs')) && v.hits.some(h => h.send && !h.send.pin));
    await v.p.click('[data-act="vlseat"]'); await v.p.waitForTimeout(500);
    T('“Get my seat” asks the desk and says so', v.hits.includes('seat') && /Seat requested/.test(await txt(v.p, '#v-lounge')));
    await v.p.evaluate(() => document.querySelector('.vl-perks2').scrollIntoView()); await v.p.waitForTimeout(200); await shot(v.p, '06-seat-and-line.png');
    T('…no errors after posting and asking', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();
    v = await visit(b, 'yearly', '#lounge', { empty: true }); await v.p.waitForTimeout(400);
    T('an empty room invites the first word; no drops yet says what goes there', /Say the first word/.test(await txt(v.p, '#vlMsgs')) && /pins its notes/.test(await txt(v.p, '#vlDrops'))); await v.ctx.close();

    /* 4 · the owner runs the room */
    v = await visit(b, 'owner'); await v.p.waitForSelector('#vlMsgs .vl-msg', { timeout: 5000 }).catch(() => { });
    T('the owner: “You run the room”, a pin box, delete on every post, pin on the desk’s own', /You run the room/.test(await txt(v.p, '#v-lounge')) && !!(await v.p.$('.vl-pin input')) && await v.p.$$eval('.vl-mod [data-act=vldel]', l => l.length) === 5 && await v.p.$$eval('.vl-mod [data-act=vlunpin]', l => l.length) === 1);
    await v.p.fill('#vlText', 'Card locks in 30. Two plays from the Judge.'); await v.p.check('.vl-pin input'); await v.p.click('.vl-compose button[type=submit]'); await v.p.waitForTimeout(500);
    T('posting with the box ticked makes a Desk Drop', v.hits.some(h => h.send && h.send.pin) && /Card locks in 30/.test(await txt(v.p, '#vlDrops .vl-drop.newest')));
    T('…the owner’s seat card explains how seats are made', /Telegram seats/.test(await txt(v.p, '#v-lounge')) && /\/vipinvite/.test(await txt(v.p, '#v-lounge')));
    T('…no errors', v.errs.length === 0, v.errs.join(' | ')); await shot(v.p, '07-owner.png'); await v.ctx.close();

    /* 5 · the crown in the members' chat, and the way in from it */
    v = await visit(b, 'yearly', '#chat'); await v.p.waitForTimeout(500);
    T('in the members’ chat Yearly members wear the crown and the Yearly tag; others don’t', await v.p.$$eval('#v-chat .msg.yr', l => l.length) === 2 && await v.p.$$eval('#v-chat .msg', l => l.some(x => /Sam R/.test(x.innerText) && !x.classList.contains('yr'))) && await v.p.evaluate(() => getComputedStyle(document.querySelector('#v-chat .msg.yr .msg-h b'), '::after').content.includes('Yearly')));
    T('…a strip into the lounge sits in the chat', /The VIP Lounge/i.test(await txt(v.p, '#v-chat .vl-strip')));
    await shot(v.p, '08-members-chat-crown.png');
    await v.p.click('#v-chat .vl-strip'); await v.p.waitForTimeout(800);
    T('…and it opens the lounge', await v.p.evaluate(() => !document.getElementById('v-lounge').hidden && getComputedStyle(document.querySelector('.felt')).backgroundImage.includes('26, 20, 8')));
    T('…no errors', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();

    /* 6 · the pieces ship together */
    const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), rooms = fs.readFileSync(path.join(W, 'desk/rooms.js'), 'utf8');
    const lv = (app.match(/lounge\.js\?v=(\d+)/) || [])[1];
    T('the offline shell caches the lounge at the version app.js loads, and Rooms lists it', lv && sw.includes(`'lounge.js?v=${lv}'`) && /\['lounge', 'VIP Lounge'/.test(rooms) && idx.includes('id="v-lounge"'));
  } catch (e) { T('the test ran', false, e && e.stack || e); }
  finally { await b.close(); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
