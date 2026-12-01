/* v104 · Dec 1, Chris sent the Whop checkout links for every plan and pass: VIP monthly, VIP yearly, the 2-day pass, a league pass each for
   the NFL, college football, college hoops, the NBA and the NHL, and the single pick. After the beta each one opens its own checkout from
   Join's plan cards (new window), "Join VIP" goes to the monthly plan everywhere, and the yearly plan sits right under it. During the beta
   nothing is for sale. Real browser, the repo's files, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-12-01T20:00:00Z'), D = '2026-12-01';
const WH = 'https://whop.com/thedesk-app/';
const LINKS = { month: WH + 'thedesk-vip-monthly/', year: WH + 'thedesk-vip-yearly/', pass: WH + 'thedesk-2-day-pass/', single: WH + 'thedesk-single-pick/' };
const LG = { nfl: WH + 'thedesk-league-pass-nfl/', ncaaf: WH + 'thedesk-league-pass-ncaa-football/', ncaab: WH + 'thedesk-league-pass-ncaa-basketball/', nba: WH + 'thedesk-league-pass-nba/', nhl: WH + 'thedesk-league-pass-nhl/' };
const PLANS = [{ id: 'month', name: 'Monthly', price: 50, per: 'month', note: 'Everything, every day' }, { id: 'year', name: 'Yearly', price: 300, per: 'year', note: 'Everything, plus the VIP lounge on Telegram and in the app', best: true },
  { id: 'league', name: 'League pass', price: 100, per: 'league, per season', note: 'Everything for one league, all season' }, { id: 'pass', name: '2-day pass', price: 20, per: '2 days', note: 'Everything for 48 hours' }, { id: 'single', name: 'Single pick', price: 2, per: 'pick', note: 'One pick from a game the characters are on' }];
const feedOf = beta => ({ v: 4, beta, brand: 'TheDesk', subscribe: 'https://whop.com/ironsilkweekly/thedesk-vip', plans: PLANS, generated: AT - 20 * 60e3, record: { w: 61, l: 45, pu: 0, u: 1.65, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: AT - 6 * 36e5, unlockMin: 30, props: [], picks: [{ sp: 'nba', game: 'BOS@NYK', pick: 'NYK ML', hidden: true, start: new Date(AT + 3 * 36e5).toISOString() }] },
  characters: [{ v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524', title: 'The Gavel', record: { w: 79, l: 54, u: -17.06 }, props: { w: 0, l: 0 }, recent: [], lanes: [], picks: [] }], founder: { tix: [] } });
async function visit(b, beta, start, dev) {
  const ctx = await b.newContext({ ...pw.devices[dev || 'iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [], out = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
  const feed = feedOf(beta);
  await p.route('**/*', async r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    if (u.hostname !== 'desk.test') { out.push(u.href); return r.abort(); }
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + (start || '#join'), { waitUntil: 'load' }); await p.waitForSelector('.view:not([hidden]) .title', { timeout: 8000 }); await p.waitForTimeout(1200);
  return { p, ctx, errs, out };
}
const joinLinks = p => p.evaluate(() => [...document.querySelectorAll('#v-join a[href*="whop.com"]')].map(a => ({ href: a.href, t: a.innerText.replace(/\s+/g, ' ').trim(), plan: a.dataset.plan || '', lg: a.dataset.lg || '', tgt: a.target, rel: a.rel,
  w: a.getBoundingClientRect().width, h: a.getBoundingClientRect().height, inPlan: !!a.closest('.plan') })));
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · after the beta: every plan and pass has its own checkout */
    let v = await visit(b, false); let L = await joinLinks(v.p);
    const byPlan = id => L.filter(x => x.plan === id && x.inPlan);
    for (const [id, u] of Object.entries(LINKS)) T(`the ${id} plan card opens its own Whop checkout`, byPlan(id).length === 1 && byPlan(id)[0].href === u, JSON.stringify(byPlan(id)));
    const lgs = byPlan('league');
    T('the league pass card has a button per league, each to its own checkout', lgs.length === 5 && Object.entries(LG).every(([k, u]) => lgs.some(x => x.lg === k && x.href === u)), JSON.stringify(lgs));
    T('…named so a fan knows which league they buy', ['NFL', 'College football', 'College hoops', 'NBA', 'NHL'].every(n => lgs.some(x => x.t === n)), lgs.map(x => x.t).join(','));
    T('every checkout opens in a new window, without handing the page over (noopener)', L.length >= 11 && L.every(x => x.tgt === '_blank' && /noopener/.test(x.rel)), JSON.stringify(L.filter(x => x.tgt !== '_blank' || !/noopener/.test(x.rel))));
    T('every link is one of the nine Chris sent: no other store, no old link', L.every(x => Object.values(LINKS).includes(x.href) || Object.values(LG).includes(x.href)), L.map(x => x.href).join(' '));
    const main = L.filter(x => !x.inPlan);
    T('"Join VIP" on the pass goes to the monthly plan and says the price', main.some(x => x.plan === 'month' && x.href === LINKS.month && /Join VIP, \$50 a month/.test(x.t)), JSON.stringify(main));
    T('…with the yearly plan right under it, naming the lounge', main.some(x => x.plan === 'year' && x.href === LINKS.year && /yearly, \$300/i.test(x.t) && /lounge/i.test(x.t)), JSON.stringify(main));
    T('buttons are thumb-sized and fit a phone without sideways scroll', L.every(x => x.h >= 38 && x.w > 60) && await v.p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), JSON.stringify(L.map(x => [x.t, x.w, x.h])));
    const note = await v.p.evaluate(() => (document.querySelector('#v-join .plans + .note') || {}).textContent || '');
    T('the plans say checkout runs on Whop and how VIP unlocks', /Checkout runs on Whop/.test(note) && /key/.test(note), note);
    T('nothing on the page was fetched from Whop', !v.out.some(u => /whop/.test(u)), v.out.join(' '));
    T('no errors on the page', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();

    /* 2 · the other Join VIP doors go to the monthly plan too */
    v = await visit(b, false, '#today');
    const todayJoin = await v.p.evaluate(() => [...document.querySelectorAll('#v-today a[href*="whop.com"]')].map(a => a.href));
    T('Today\'s VIP strip "Join VIP" goes to the monthly checkout, not the feed\'s old link', todayJoin.length >= 1 && todayJoin.every(h => h === LINKS.month), todayJoin.join(' '));
    T('no errors on Today', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();

    /* 3 · during the beta nothing is for sale */
    v = await visit(b, true); L = await joinLinks(v.p);
    const plansTxt = await v.p.evaluate(() => (document.querySelector('#v-join .plans') || {}).innerText || '');
    T('during the beta Join shows the plans with no checkout links', L.length === 0 && /League pass/i.test(plansTxt) && /Single pick/i.test(plansTxt), JSON.stringify(L));
    T('…and still says nothing is for sale yet', await v.p.evaluate(() => /Nothing to buy yet/.test(document.querySelector('#v-join').innerText)));
    T('no errors in the beta', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();

    /* 4 · on a computer the league pass spans the row */
    v = await visit(b, false, '#join', 'Desktop Chrome');
    const wide = await v.p.evaluate(() => { const g = document.querySelector('#v-join .plans'), w = document.querySelector('#v-join .plan.wide'); return g && w ? [Math.round(w.getBoundingClientRect().width), Math.round(g.getBoundingClientRect().width)] : null; });
    T('on a computer the league pass card spans the plans row', wide && Math.abs(wide[0] - wide[1]) <= 2, JSON.stringify(wide));
    T('no errors on a computer', v.errs.length === 0, v.errs.join(' | ')); await v.ctx.close();

    /* 5 · the pieces ship together */
    const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
    /* v105 · the next build moves the versions on: what index.html pins must be what the offline shell caches */
    T('a new shell with app.js and app.css pinned the same in index.html and the offline shell; app.js under its budget', +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 107 && +((idx.match(/app\.js\?v=(\d+)/) || [])[1]) >= 104
      && sw.includes(`'app.js?v=${(idx.match(/app\.js\?v=(\d+)/) || [])[1]}'`) && sw.includes(`'app.css?v=${(idx.match(/app\.css\?v=(\d+)/) || [])[1]}'`) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
    T('the public app still shows no machine: no keys, models or settings came along with the links', !/sk_live|WHOP_API_KEY|api\.whop\.com/.test(app), '');
  } catch (e) { T('ran without crashing', false, e && e.stack || e); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
