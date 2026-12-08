/* v125 · Dec 7, 9:16 PM, Chris: "make the filter on create a ticket look for nothing but sniper calls". Quick Pick on a 12-game board where
   only the Judge holds a Sniper lane (NBA ML favorites) and only on five games: every leg comes from those five, the closed filters say
   "🎯 Sniper calls only", and turning the chip off opens the whole board. Same harness as qp1127app_test.js. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-11-27T21:00:00Z'), D = '2026-11-27', iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', m = n => AT + n * 60e3;
/* twelve NBA games tonight, each with a pick the room agrees on (more agreement on the earlier ones, so the order is fixed) */
const TEAMS = Array.from({ length: 12 }, (_, i) => ['A' + String.fromCharCode(65 + i) + 'X', 'H' + String.fromCharCode(65 + i) + 'Y']);
const call = (v, s, pick, price, p) => ({ v, s, pick, price, p, o: 0, r: { k: s === 'home' ? 'nba|ml|fav' : 'nba|ml|dog', lab: 'NBA ML favorites', w: 10, l: 8, u: 1 }, hit: null });
const CAST = ['Sim', 'Judge', 'Scout', 'Power', 'Covers', 'Coach', 'Most common'];
const BOARD = { d: D, heavy: -1000, fc: {}, cast: Object.fromEntries(CAST.map(v => [v, { name: v, color: '#E9C25A' }])),
  games: TEAMS.map(([a, h], i) => { const on = 7 - Math.floor(i / 2), pick = h + ' ML', price = -140 - i * 5;
    return { sp: 'nba', game: `${a}@${h}`, gl: `${a} at ${h}`, start: iso(m(120 + i * 15)), day: D, st: 'pre',
      picks: [{ m: 'ml', sd: 'home', pick, price, p: 0.62 - i / 200, tier: 'strong', unan: on === 7, off: false, by: CAST.slice(0, on) }],
      calls: { ml: CAST.map((v, j) => v === 'Judge' ? (i < 5 ? call(v, 'home', pick, price, 0.6) : call(v, 'away', a + ' ML', 120, 0.45)) : j < on ? call(v, 'home', pick, price, 0.6) : call(v, 'away', a + ' ML', 120, 0.45)) } }; }) };
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: AT - 20 * 60e3, record: { w: 59, l: 41, pu: 0, u: 4.09, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: AT - 6 * 36e5, unlockMin: 30, props: [], picks: [] }, characters: CAST.map(v => ({ v, name: v, chip: v, color: '#E9C25A', title: '', bio: '', origin: '', best: [], still: [], record: { w: 10, l: 8, pu: 0, u: 1 }, props: { w: 0, l: 0 }, picks: [], recent: [], teams: [], players: [], sig: [{ k: 'nba|ml|fav', lab: 'NBA ML favorites', w: 30, l: 10, u: 9, b: v === 'Judge' ? 'sniper' : 'steady' }] })), founder: { tix: [], rec: { hits: 1 } }, board: BOARD };
const SLATE = { v: 1, ts: AT - 10 * 60e3, tz: 'America/Chicago', ranks: {}, days: [{ d: D, games: TEAMS.map(([a, h], i) => ({ k: `nba|${a}@${h}`, sp: 'nba', t: m(120 + i * 15), a: { ab: a, name: a, nick: a }, h: { ab: h, name: h, nick: h },
  ln: { fav: h, line: 3.5, tot: 225.5, mlA: 120 + i * 5, mlH: -140 - i * 5, spA: -110, spH: -110, ov: -110, un: -110 } })) }] };
const ME = { name: 'Tester', xp: 300, rank: { name: 'Runner', next: 500, nextName: 'Hustler', pct: 0.3 }, trophies: {}, xplog: [], wallet: { bal: 1180.5, bought: 0, prize: 0, w: 0, l: 0, p: 0 }, tickets: [], bets: [], runs: [], leagues: [], drafts: [], inbox: { msgs: [], unread: 0 } };
(async () => {
  const b = await pw.chromium.launch(); const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message)));
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); localStorage.setItem('tdp.acct', JSON.stringify({ token: 'x'.repeat(32), name: 'Tester', exp: Date.now() + 864e5 })); } catch (e) { } });
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(FEED) });
    if (/slate\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(SLATE) });
    if (/ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ events: [] }) });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ contentType: 'application/json', body: JSON.stringify(u.pathname === '/acct/me' ? ME : { rows: [], n: 0, by: {}, leaders: [], recent: [] }) });
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  try {
    await p.goto('https://desk.test/desk/#slate', { waitUntil: 'load' }); await p.waitForTimeout(2600);
    await p.click('#v-slate .qpdoor'); await p.waitForTimeout(700);
    const legs = () => p.evaluate(() => [...document.querySelectorAll('.qps .qp-legs li')].map(li => li.querySelector('.qp-b b').innerText.replace(/\s+/g, ' ').replace(/ [+−-]\d+$/, '')));
    const snip = TEAMS.slice(0, 5).map(([a, h]) => h + ' ML');
    let L = await legs();
    T('a fresh Quick Pick builds only from Sniper calls (the Judge\'s five NBA favorites)', L.length >= 1 && L.every(x => snip.includes(x)), JSON.stringify(L));
    await p.click('.qps .qp-tune > summary').catch(() => { }); await p.waitForTimeout(200);
    for (let i = 0; i < 10; i++) { const plus = p.locator('.qps [data-act="qpk"][data-d="1"]'); if (!(await plus.count()) || await plus.isDisabled()) break; await plus.click(); await p.waitForTimeout(120); }
    L = await legs();
    T('…grow the ticket and it stops at the five games a Sniper is on', L.length === 5 && L.every(x => snip.includes(x)), JSON.stringify(L));
    const words = await p.evaluate(() => (document.querySelector('.qps') || {}).innerText || '');
    T('the filters say it out loud: 🎯 Sniper calls only', /🎯 Sniper calls only/.test(words), words.slice(0, 400));
    await p.evaluate(() => { const c = document.querySelector('.qps [data-act="qpf"][data-k="sn"]'); if (c) c.click(); }); await p.waitForTimeout(300);
    for (let i = 0; i < 10; i++) { const plus = p.locator('.qps [data-act="qpk"][data-d="1"]'); if (!(await plus.count()) || await plus.isDisabled()) break; await plus.click(); await p.waitForTimeout(120); }
    L = await legs();
    T('turn the chip off and the whole board is back (up to 10 legs)', L.length === 10 && L.some(x => !snip.includes(x)), JSON.stringify(L));
    T('no script errors', errs.length === 0, errs.join(' | '));
  } catch (e) { T('test ran', false, e.stack); }
  await b.close(); console.log(`${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
