/* v92 · Nov 28, 2:14 PM, Chris (two screenshots: the November calendar already +0.65 for today, the ledger under it still 59–44,
   +1.09u): "attachment one should reflect live updates like attachment 2… so the bar is moving live… in the north direction when cmu
   won". The ledger's record, hit rate, units and the chart's end now count today's card the moment a game is final, graded by the desk
   (already in the record) or by the page from the final score; the scores loop repaints the ledger and the calendar in place.
   Real browser, the repo's files, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-11-28T20:14:00Z'), D = '2026-11-28', iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', h = n => AT + n * 36e5;
const pk = (sp, game, pick, price, start, hit) => ({ sp, game, pick, price, start: iso(start), p: 0.72, tier: 'STRONG', hit: hit == null ? null : hit, calls: [] });
const HIST = [
  { d: '2026-11-27', picks: [pk('ncaaf', 'NDSU@SJSU', 'Under 40', -110, h(-26), false), pk('nhl', 'NYR@CHI', 'NYR ML', -172, h(-24), false), pk('nba', 'MEM@MIN', 'MIN ML', -190, h(-20), false)] },
  { d: '2026-11-26', picks: [pk('nfl', 'DET@BUF', 'BUF ML', -157, h(-48), true), pk('nfl', 'GB@DET', 'DET ML', -104, h(-46), false), pk('nba', 'LAL@PHX', 'PHX ML', -120, h(-44), false)] }];
const card = (cmu, usi, chi) => [pk('ncaaf', 'EMU@CMU', 'CMU ML', -154, h(-4), cmu), pk('ncaab', 'USI@MOR', 'USI +3', -114, h(2), usi), pk('nba', 'CHI@WAS', 'CHI -3', -110, h(5), chi)];
const feed = (rec, picks) => ({ v: 4, beta: true, brand: 'TheDesk', generated: AT - 20 * 60e3, record: { pu: 0, first: '2026-10-06', ...rec }, history: HIST, updates: [], cashed: [], unlockMin: 30,
  cal: { first: '2026-10-06', d: [['2026-11-26', 1, 2, 0, -1.36, 3], ['2026-11-27', 0, 3, 0, -3, 3]] },
  today: { d: D, lockedAt: h(-8), unlockMin: 30, props: [], picks }, characters: [], founder: { tix: [] } });
async function visit(b, F, espn) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(F) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ events: /college-football/.test(u.pathname) ? [espn()] : [] }) });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/#receipts', { waitUntil: 'load' }); await p.waitForSelector('#tapetop', { timeout: 8000 }); await p.waitForTimeout(1200);
  return { p, ctx, errs };
}
const look = p => p.evaluate(() => { const t = document.querySelector('#tapetop'), dd = [...t.querySelectorAll('.sum dd')].map(x => x.innerText.trim()), dot = t.querySelector('.chart circle:not(.lvr)');
  return { rec: dd[0], hit: dd[1], u: dd[2], cy: dot ? +dot.getAttribute('cy') : null, ring: !!t.querySelector('.chart .lvr'), n: (t.querySelectorAll('.chart path')[1].getAttribute('d').match(/[ML]/g) || []).length,
    cap: (t.querySelector('figcaption') || {}).innerText || '', label: t.querySelector('.chart svg').getAttribute('aria-label'), cal: (document.querySelector('#cal .cd[data-d="2026-11-28"]') || {}).innerText || '',
    foot: (document.querySelector('#v-receipts .tape-f') || {}).innerText || '' }; });
const ev = (state, a, hh) => ({ id: 'EMUCMU', date: iso(h(-4)), competitions: [{ status: { period: 4, clock: 0, type: { state, shortDetail: state === 'post' ? 'Final' : '8:12 - 3rd' } },
  competitors: [{ homeAway: 'away', team: { abbreviation: 'EMU' }, score: String(a) }, { homeAway: 'home', team: { abbreviation: 'CMU' }, score: String(hh) }] }] });
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · the desk hasn't graded CMU yet; the game is in the third quarter */
    let final = false; const v = await visit(b, feed({ w: 59, l: 44, u: 1.09 }, card(null, null, null)), () => final ? ev('post', 24, 31) : ev('in', 10, 14));
    let L = await look(v.p);
    T('mid-game, nothing final: the ledger reads the record as published (59–44, 57%, +1.09u) and the chart ends on Nov 27', L.rec === '59–44' && L.hit === '57%' && L.u === '+1.09u' && L.n === 3 && !L.ring, JSON.stringify(L));
    const cy0 = L.cy;
    await v.p.evaluate(() => { document.querySelector('#v-receipts .tape .day').__keep = 1; });
    /* CMU goes final, 31–24: the next scores pass (the app checks when it's opened again, like a phone coming back) */
    final = true; await v.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await v.p.waitForTimeout(1200);
    L = await look(v.p);
    T('CMU final (won at −154): the record moves to 60–44, the hit rate to 58%, the units to +1.74u, before the desk publishes', L.rec === '60–44' && L.hit === '58%' && L.u === '+1.74u', JSON.stringify(L));
    T('…the chart gains today\'s point and its end moves north (higher on the page)', L.n === 4 && L.cy < cy0, `cy ${cy0} → ${L.cy}, points ${L.n}`);
    T('…the end wears a live ring while two picks are still to play, and says so (caption and screen reader)', L.ring && /moves as today’s games go final/.test(L.cap) && /today’s card still playing/.test(L.label), L.cap + ' | ' + L.label);
    T('…the calendar\'s today square follows too (+0.65)', /\+0\.65/.test(L.cal), L.cal);
    T('…painted in place: the day-by-day slips weren\'t redrawn', await v.p.evaluate(() => document.querySelector('#v-receipts .tape .day').__keep === 1));
    T('…the footnote says today counts as each game goes final', /today’s as each game goes final/.test(L.foot), L.foot);
    await v.p.evaluate(() => { location.hash = '#today'; }); await v.p.waitForTimeout(900);
    const on = await v.p.evaluate(() => ((document.querySelector('#v-today .onrec') || {}).innerText || '').replace(/\s+/g, ' '));
    T('Today\'s "On the record" line counts the same final (60–44, +1.7 units), so the two rooms never disagree', /On the record: 60–44, \+1\.7 units/.test(on), on);
    T('no errors on the page', !v.errs.length, v.errs.join(' | '));
    await v.ctx.close();
    /* 2 · the desk graded CMU and republished (its record already counts it): nothing is counted twice */
    const v2 = await visit(b, feed({ w: 60, l: 44, u: 1.74 }, card(true, null, null)), () => ev('post', 24, 31));
    L = await look(v2.p);
    T('the desk graded CMU and published 60–44, +1.74u: the ledger shows exactly that (never 61–44), today\'s point on the chart, still live', L.rec === '60–44' && L.u === '+1.74u' && L.n === 4 && L.ring, JSON.stringify(L));
    await v2.ctx.close();
    /* 3 · the whole card graded (2–1): the end is still today's point, no ring, and it lands on the record's units */
    const v3 = await visit(b, feed({ w: 61, l: 45, u: 1.65 }, card(true, false, true)), () => ev('post', 24, 31));
    L = await look(v3.p);
    T('the card done (2–1): 61–45, +1.65u, today\'s point closes the line, no live ring, no "moves" note', L.rec === '61–45' && L.hit === '58%' && L.u === '+1.65u' && L.n === 4 && !L.ring && !/moves/.test(L.cap), JSON.stringify(L));
    await v3.ctx.close();
    /* 4 · source checks: the scores loop repaints the receipts, and the live ring stays still in Calm and under reduced motion */
    const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), css = fs.readFileSync(path.join(W, 'desk/app.css'), 'utf8');
    T('the scores loop repaints the receipts (rcLive) and the app stays under its size budget', /else if \(S\.tab === 'receipts'\) rcLive\(\)/.test(app) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
    T('the live ring rests in Calm and under reduced motion', /html\.calm \.chart \.lvr\{animation:none/.test(css) && /prefers-reduced-motion:reduce\)\{\.chart \.lvr\{animation:none/.test(css));
  } catch (e) { T('harness', false, e.stack); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
