/* v103 · Nov 30, Chris ("Yes to all"): "Buying on Whop should unlock VIP and Back a Character in the app automatically, until renewal."
   The app's side (desk/vip.js, lazy): a signed-in account that isn't a member gets a box for the license key from its Whop library;
   Unlock asks the worker (which asks Whop); the account room then says how long VIP runs. "Unlock it with your key" on Join and
   "I bought it on Whop" in Back a Character lead to the box. Admin gets the business numbers. Real browser, the repo's files, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-12-01T20:00:00Z'), D = '2026-12-01', END = Date.parse('2026-12-31T20:00:00Z'), DAY = 864e5;
const feed = { v: 4, beta: false, brand: 'TheDesk', subscribe: 'https://whop.com/thedesk-vip/', generated: AT - 20 * 60e3, record: { w: 61, l: 45, pu: 0, u: 1.65, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: AT - 6 * 36e5, unlockMin: 30, props: [], picks: [] }, characters: [{ v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524', title: 'The Gavel', record: { w: 79, l: 54, u: -17.06 }, props: { w: 0, l: 0 }, recent: [], lanes: [], picks: [] }], founder: { tix: [] } };
const days = Array.from({ length: 14 }, (_, i) => ({ d: new Date(AT - (13 - i) * DAY).toISOString().slice(0, 10), n: i % 3, act: 2 + (i % 4), pd: i === 12 ? 2 : i === 13 ? 1 : 0, cv: i < 6 ? 0 : 3 + i }));
const stats = { k: { members: 13, new1: 1, new7: 4, act1: 6, act7: 10, dd: 12000, bought: 0, prizes: 300, staked: 450, open: 3, bets: 20, settled: 17, runs: 1, runsWon: 2, lgLive: 0, lgAll: 1, unread: 0, threads: 2, sus: 0, chatDay: 5, chatTotal: 80, bans: 0,
  paid: 3, free: 12, whop: 2, conv: 25, checkout: true, backed: 4, backers: 3, cotd1: 16, alerts: 7, alertsSent: 11, bySrc: { direct: 12 }, src7: {} }, days,
  users: [{ name: 'Buyer One', owner: false, at: AT - 9 * DAY, seen: AT - 36e5, visits: 9, bal: 1400, bought: 0, prize: 0, w: 4, l: 2, staked: 0, xp: 120, rank: 'Rookie', runs: 0, lgs: 0, sus: false }], cfg: { lgOpen: false, envOpen: false, store: false } };
async function visit(b, who, o, start) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [], hits = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(s => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); if (s) localStorage.setItem('tdp.acct', JSON.stringify({ name: s, token: 'tok-' + s })); } catch (e) { } }, who);
  const st = { member: !!o.member, whop: o.whop || null };
  await p.route('**/*', async r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') { const H = { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body = JSON.parse(r.request().postData() || '{}');
      hits.push({ p: u.pathname, body });
      if (u.pathname === '/acct/me') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ name: who, owner: who === 'TheDesk', member: st.member, vip: st.member ? END + DAY : 0, whop: st.whop, checkout: o.checkout !== false, tickets: [], bets: [], wallet: { bal: 1000, w: 0, l: 0, p: 0 }, inbox: { msgs: [], unread: 0 } }) });
      if (u.pathname === '/acct/vip/claim') { if (o.claim) { const [code, j] = o.claim; return r.fulfill({ status: code, headers: H, body: JSON.stringify(j) }); }
        st.member = true; st.whop = { st: 'active', until: END + DAY, end: END, cancel: false, k4: body.key.slice(-4) }; return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, until: END + DAY, st: 'active', cancel: false }) }); }
      if (u.pathname === '/acct/bank') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ d: D, member: st.member, amt: 1000, wallet: 1000, chars: [{ v: 'Judge', name: 'The Judge', from: '2026-11-24', bal: 980, ret: -2, days: [{ d: '2026-11-30', open: 1000, close: 980, n: 2, w: 1, l: 1 }], today: null }], mine: [] }) });
      if (u.pathname === '/acct/admin') { if (body.act === 'stats') return r.fulfill({ status: 200, headers: H, body: JSON.stringify(stats) });
        if (body.act === 'user') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ user: { name: 'Buyer One', owner: false, at: AT - 9 * DAY, seen: AT - 36e5, visits: 9, src: null, pub: false, cap: false, wallet: { bal: 1400, w: 4, l: 2, p: 0 }, xp: 120, rank: { name: 'Rookie' }, trophies: {}, xplog: [], note: '', sus: false, sessions: 1, vip: END + DAY, vipHand: 0, whop: { id: 'mem_AbC123', st: 'active', until: END + DAY, end: END, cancel: true, k4: 'CCCC' }, bk: [] }, bets: [], runs: [], leagues: [], inbox: [] }) });
        if (body.act === 'whopfree') return r.fulfill({ status: 200, headers: H, body: '{"ok":true,"vip":0}' });
        return r.fulfill({ status: 200, headers: H, body: '{}' }); }
      return r.fulfill({ status: 404, headers: H, body: '{}' }); }
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + (start || '#me'), { waitUntil: 'load' }); await p.waitForSelector('.view:not([hidden]) .title', { timeout: 8000 }); await p.waitForTimeout(1400);
  return { p, ctx, errs, hits, st };
}
const card = p => p.evaluate(() => { const c = document.querySelector('#v-me .vipcard'); if (!c) return null; const r = c.getBoundingClientRect();
  return { t: c.innerText.replace(/\s+/g, ' '), on: c.classList.contains('on'), input: !!c.querySelector('input[name="key"]'), err: (c.querySelector('#vipErr') || {}).textContent || '', bank: !!c.querySelector('[data-go="bank"]'), w: r.width, over: document.documentElement.scrollWidth > window.innerWidth + 1,
    stamp: getComputedStyle(c.querySelector('.vc-tag')).backgroundClip || getComputedStyle(c.querySelector('.vc-tag')).webkitBackgroundClip, focus: document.activeElement && document.activeElement.name === 'key' }; });
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · a free account with checkout connected: the box */
    let v = await visit(b, 'Fan', { checkout: true });
    let c = await card(v.p);
    T('a free account sees "Bought VIP on Whop?" in its account room, with a box for the license key', c && !c.on && c.input && /Bought VIP on Whop\?/i.test(c.t) && /WHOP-/.test(c.t) && /Join on Whop/.test(c.t), JSON.stringify(c));
    T('…on paper with a foil VIP stamp, inside a phone screen, no sideways scroll', c && /text/.test(c.stamp) && c.w <= 390 && !c.over, JSON.stringify(c));
    await v.p.click('#vipClaim button[type="submit"]'); await v.p.waitForTimeout(200); c = await card(v.p);
    T('Unlock with nothing in the box says so in words, and asks nothing of the server', /Paste your Whop license key first/.test(c.err) && !v.hits.some(x => x.p === '/acct/vip/claim'), c.err);
    await v.p.fill('#vipClaim input[name="key"]', 'my key please'); await v.p.click('#vipClaim button[type="submit"]'); await v.p.waitForTimeout(200); c = await card(v.p);
    T('…a key with spaces in it isn\'t a key: the box says where to copy it from', /doesn’t look like a Whop key/.test(c.err) && !v.hits.some(x => x.p === '/acct/vip/claim'), c.err);
    await v.p.fill('#vipClaim input[name="key"]', '  WHOP-AAAA-BBBB-CCCC '); await v.p.click('#vipClaim button[type="submit"]'); await v.p.waitForTimeout(1200); c = await card(v.p);
    const sent = v.hits.find(x => x.p === '/acct/vip/claim');
    T('the right key goes to the worker (trimmed, with the account\'s pass), never to Whop from the phone', sent && sent.body.key === 'WHOP-AAAA-BBBB-CCCC' && sent.body.token === 'tok-Fan' && !v.hits.some(x => /whop\.com/.test(x.p)), JSON.stringify(sent));
    const toast = await v.p.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
    T('…VIP is on at once: a toast, and the room says how long it runs and that it keeps up with Whop', /VIP is on through Jan 1/.test(toast) && c && c.on && /You’re a member/i.test(c.t) && !/through/i.test(c.t.split('Your Whop')[0]) && /renews on Dec 31/.test(c.t) && c.bank, JSON.stringify({ toast, c }));
    T('no errors on the page', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();
    /* 2 · the worker says no: the words show, the button comes back */
    v = await visit(b, 'Friend', { checkout: true, claim: [409, { error: 'That membership already unlocked another account. Message the desk if that’s wrong.' }] });
    await v.p.fill('#vipClaim input[name="key"]', 'WHOP-AAAA-BBBB-CCCC'); await v.p.click('#vipClaim button[type="submit"]'); await v.p.waitForTimeout(900); c = await card(v.p);
    const btn = await v.p.evaluate(() => { const x = document.querySelector('#vipClaim button[type="submit"]'); return x ? { d: x.disabled, t: x.textContent } : null; });
    T('a refused key shows the worker\'s words and the Unlock button comes back', /already unlocked another account/.test(c.err) && btn && !btn.d && btn.t === 'Unlock VIP' && !c.on, JSON.stringify({ c, btn })); await v.ctx.close();
    /* 3 · not connected: nothing to claim */
    v = await visit(b, 'Fan', { checkout: false }); c = await card(v.p);
    T('with checkout not connected, no box (members are still marked by hand)', c === null, JSON.stringify(c)); await v.ctx.close();
    /* 4 · a Whop member whose plan is set to end */
    v = await visit(b, 'Paid', { member: true, whop: { st: 'active', until: END + DAY, end: END, cancel: true, k4: 'CCCC' } }); c = await card(v.p);
    T('a member whose Whop plan is set to end is told when, and how to keep it', c && c.on && /member through Dec 31/i.test(c.t) && /set to end on Dec 31/.test(c.t) && /Renew it on Whop/.test(c.t), c && c.t); await v.ctx.close();
    /* 5 · the doors: Join, and Back a Character */
    v = await visit(b, 'Fan', { checkout: true }, '#join');
    const join = await v.p.evaluate(() => { const x = document.querySelector('#v-join [data-act="vipkey"]'); return x ? x.closest('p').innerText.replace(/\s+/g, ' ') : ''; });
    T('Join (after the beta) says "Bought it already? Unlock it with your key" under the Whop button', /Bought it already\? Unlock it with your key/.test(join), join);
    await v.p.click('#v-join [data-act="vipkey"]'); await v.p.waitForTimeout(1300); c = await card(v.p);
    T('…and it opens the account room with the key box ready to paste', await v.p.evaluate(() => !document.querySelector('#v-me').hidden) && c && c.input && c.focus, JSON.stringify(c)); await v.ctx.close();
    v = await visit(b, 'Fan', { checkout: true }, '#bank'); await v.p.waitForTimeout(600);
    const gate = await v.p.evaluate(() => { const g = document.querySelector('#v-bank .bk-gate'); return g ? g.innerText.replace(/\s+/g, ' ') : ''; });
    T('Back a Character\'s members-only note offers "I bought it on Whop" next to the plans', /See the plans/.test(gate) && /I bought it on Whop/.test(gate), gate);
    await v.p.click('#v-bank [data-act="vipkey"]'); await v.p.waitForTimeout(1300); c = await card(v.p);
    T('…which leads to the same box', c && c.input && c.focus, JSON.stringify(c)); await v.ctx.close();
    v = await visit(b, '', { checkout: true }, '#join'); await v.p.click('#v-join [data-act="vipkey"]'); await v.p.waitForTimeout(700);
    const t0 = await v.p.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
    T('signed out, it asks you to sign in first and shows the sign-in', /Sign in, then paste your Whop key/.test(t0) && await v.p.evaluate(() => !!document.querySelector('#v-me form[data-form="acct"]')), t0); await v.ctx.close();
    /* 6 · the owner's numbers */
    v = await visit(b, 'TheDesk', {}, '#admin'); await v.p.waitForTimeout(900);
    const num = await v.p.evaluate(() => { const el = document.querySelector('#adNum'); return el ? { t: el.innerText.replace(/\s+/g, ' '), bars: el.querySelectorAll('.adrd > div').length, pd: [...el.querySelectorAll('.adrd .pd')].map(x => x.textContent) } : null; });
    const paidTile = await v.p.evaluate(() => [...document.querySelectorAll('#v-admin .adt')].map(x => x.innerText.replace(/\s+/g, ' ')).find(t => /Paid subscribers/.test(t)) || '');
    T('Admin shows paid subscribers and how many came through Whop', /^3 Paid subscribers 2 through Whop/.test(paidTile), paidTile);
    T('…and the business: free to paid (25%, 3 of 12, 3 new this week), Character of the Day readers, phones with alerts on, books backed', num && /25% Free to paid 3 paying of 12 accounts · 3 new this week/.test(num.t) && /16 Read the Character of the Day today · \d+ reads this week/.test(num.t) && /7 Phones with alerts on 11 sent today/.test(num.t) && /4 Books backed 3 members backing a character/.test(num.t), num && num.t);
    T('…with 14 days of readers and a foil count on the days someone paid', num && num.bars === 14 && JSON.stringify(num.pd) === '["2","1"]', JSON.stringify(num));
    await v.p.evaluate(() => { const x = document.querySelector('[data-act="aduser"][data-name="Buyer One"]'); if (x) x.click(); }); await v.p.waitForTimeout(900);
    const pan = await v.p.evaluate(() => { const x = document.querySelector('.adpanel'); return x ? x.innerText.replace(/\s+/g, ' ') : ''; });
    T('a member\'s panel shows their Whop plan (active, paid through, set to cancel, key ending CCCC) and a way to free it', /Whop: active · paid through (Fri, )?Jan 1 · set to cancel · key ending CCCC/.test(pan) && /Free it from this account/.test(pan), pan);
    T('no errors on the page', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();
    /* 7 · the pieces ship together */
    const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
    T('vip.js is lazy (imported only when needed) and in the offline shell, bank.js v2, under a new shell; app.js under its budget', /import\('\.\/vip\.js\?v=\d+'\)/.test(app) && !/from '\.\/vip\.js/.test(app) && sw.includes(`'vip.js?v=${(app.match(/import\('\.\/vip\.js\?v=(\d+)'\)/) || [])[1]}'`) && /'bank\.js\?v=\d+'/.test(sw) && /import\('\.\/bank\.js\?v=\d+'\)/.test(app)
      && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 106 && sw.includes(`'app.js?v=${(idx.match(/app\.js\?v=(\d+)/) || [])[1]}'`) && sw.includes(`'app.css?v=${(idx.match(/app\.css\?v=(\d+)/) || [])[1]}'`) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  } catch (e) { T('ran without crashing', false, e && e.stack || e); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
