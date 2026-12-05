/* v109 · Dec 5, Chris (iPhone): reading the reads on the Best 3, the screen jumped and he had to keep tapping back in. The scores loop
   and the feed refresh redraw the whole Today tab on their own (every 10 to 60 s, again as each league lands): an opened "All 7 reads"
   came back shut, the page moved under the eye, and a tap mid-redraw hit a card that was already gone. Now: the folds you open stay
   open, a redraw of its own waits out a finger on the screen, and whatever was at the top of the screen stays there.
   Real browser at iPhone 14 width, the repo's files, no network. Each automatic redraw is the app's own (a new feed answering the
   refresh the app makes when it comes back to the front). */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-11-29T20:00:00Z'), H = 36e5;
const C = [
  { v: 'Sim', name: 'The Simulator', chip: '★ SIM', color: '#FFD75E' }, { v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524' },
  { v: 'Coach', name: 'The Coach', chip: 'COACH', color: '#5FD3E8' }, { v: 'Power', name: 'The Commissioner', chip: '⚡ POWER', color: '#818cf8' },
  { v: 'Scout', name: 'The Scout', chip: '🔭 SCOUT', color: '#fb7185' }, { v: 'Banker', name: 'The Banker', chip: '🏦 BANKER', color: '#d4af37' },
  { v: 'Dog', name: 'The Underdog Spotter', chip: '🐕 DOG', color: '#2dd4bf' },
  { v: 'H_L2e1', name: 'The Grinder', chip: '⚙️ GRINDER', color: '#c0b2ab', kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8' } }];
const call = (c, w, pick, p, note) => ({ who: c.name, v: c.v, with: w, pick, p, official: false, note });
const N1 = 'road favorite · avg PHX 113.6-114.9 UTAH 107.8-115.6 · rec PHX 9-9 UTAH 3-17';
const p1 = { sp: 'nba', game: 'PHX@UTAH', pick: 'PHX ML', price: -200, p: 0.702, tuned: true, tier: 'STRONG', start: new Date(AT + 2 * H).toISOString(),
  why: { read: { who: 'The Grinder', take: 'Let the record show: the evidence points to Phoenix.',
    text: 'Let the record show: the evidence points to Phoenix. Devin Booker averages 25 points a game. They put up 113.6 a night against a the other side defense. Break-even at -200 is 67%. My number: 72%.\n\nUtah has lost 17 of 20.' } },
  calls: [C[7], C[0], C[1], C[2], C[3], C[4], C[5]].map((c, i) => call(c, true, 'PHX ML', 0.67 - i * 0.01, N1)) };
const p2 = { sp: 'nba', game: 'BOS@SA', pick: 'SA ML', price: -190, p: 0.60, tuned: true, tier: 'STRONG', start: new Date(AT - 3 * H).toISOString(),
  why: { read: { who: 'The Simulator', take: 'I don’t guess. I replay.', text: 'I don’t guess. I replay. San Antonio wins this 64 times in 100.' } },
  calls: [...[C[0], C[1], C[3], C[4], C[7]].map(c => call(c, true, 'SA ML', 0.62, 'rec BOS 12-7 SA 16-4')), ...[C[2], C[6]].map(c => call(c, false, 'BOS ML', 0.55, 'rec BOS 12-7 SA 16-4'))] };
const p3 = { sp: 'nhl', game: 'VAN@BOS', pick: 'BOS -1.5', price: -120, p: 0.74, hidden: true, start: new Date(AT + 5 * H).toISOString(), unlockAt: AT + 4.5 * H };
const prop = { sp: 'nba', pick: 'Devin Booker 25+ Points', label: 'Devin Booker over 24.5 points', p: 0.74, price: -150, team: 'Suns', thr: 24.5 };
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: AT - 30 * 60e3, record: { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: '2026-11-29', lockedAt: AT - 5 * H, unlockMin: 30, props: [prop], picks: [p1, p2, p3] }, characters: C.map(c => ({ ...c, picks: [], lanes: [], par: {}, record: { w: 1, l: 1, u: 0 } })), founder: { tix: [] } };
FEED.record = { w: 0, l: 0, pu: 0, u: 0 };
/* the feed the desk is publishing right now; each automatic redraw below answers a newer publish. From the second on, the record line
   above the cards fills in (the page above what you're reading gets taller) and the 7 PM game is graded */
const version = k => { const F = JSON.parse(JSON.stringify(FEED)); F.generated += k * 60e3;
  if (k > 0) { F.record = { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }; F.today.picks[1].hit = true; } return F; };
let CUR = version(0), K = 0; const feedNow = () => CUR;
(async () => {
  const b = await pw.chromium.launch();
  try {
    const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
    await p.clock.setFixedTime(new Date(AT));
    await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
    await p.route('**/*', r => { const u = new URL(r.request().url());
      if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feedNow()) });
      if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
      if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
      if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
      if (u.hostname !== 'desk.test') return r.abort();
      let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await p.goto('https://desk.test/desk/#today', { waitUntil: 'load' }); await p.waitForSelector('#v-today .slip.pc2 .pc-more', { timeout: 10000 }); await p.waitForTimeout(1200);
    const KEY = await p.evaluate(() => document.querySelector('#v-today .slip.pc2').dataset.key);
    const card = `#v-today .slip.pc2[data-key="${KEY}"]`;
    /* a refresh the app makes on its own: it comes back to the front and asks for the feed; a newer one redraws the tab */
    const autoRedraw = () => { CUR = version(++K); return p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); };
    const look = () => p.evaluate(c => { const el = document.querySelector(c), m = el && el.querySelector('.pc-more');
      return el && { fresh: !el.__old, open: !!(m && m.open), top: Math.round(el.getBoundingClientRect().top * 10) / 10, y: Math.round(scrollY), rec: ((document.querySelector('#v-today .onrec') || {}).textContent || '').trim() }; }, card);
    const mark = () => p.evaluate(c => { document.querySelector(c).__old = 1; }, card);

    /* open the first pick's reads, scroll down into them, let the finger go */
    await p.tap(`${card} .pc-more summary`); await p.waitForTimeout(200);
    await p.evaluate(c => { const el = document.querySelector(c), m = el.querySelector('.pc-more .body'); scrollTo(0, scrollY + m.getBoundingClientRect().top - 60); }, card);
    await p.waitForTimeout(1800);
    const A0 = await look(); await mark();
    T('setup: the reads are open, the page is scrolled into them and no record line shows yet', A0 && A0.open && A0.y > 100 && A0.top < 0 && !A0.rec, JSON.stringify(A0));
    await autoRedraw(); await p.waitForTimeout(2600);
    const A1 = await look();
    T('a newer feed redrew Today on its own (the card is a new one, and the record line above it filled in)', A1 && A1.fresh && /On the record/.test(A1.rec), JSON.stringify(A1));
    T('the reads you opened are still open after the redraw', A1 && A1.open, JSON.stringify(A1));
    T('the page didn\'t move: the card sits where it was on the screen, though the page above it got taller', A1 && Math.abs(A1.top - A0.top) <= 2 && A1.y > A0.y, JSON.stringify([A0, A1]));

    /* a finger on the screen: the redraw waits, then runs once it lets go */
    await mark();
    await p.evaluate(() => { document.dispatchEvent(new Event('touchstart', { bubbles: true })); });
    await autoRedraw(); await p.waitForTimeout(500);
    const B0 = await look();
    T('while a finger is on the screen the redraw waits (the card under it isn\'t swapped out)', B0 && !B0.fresh, JSON.stringify(B0));
    await p.waitForTimeout(2200);
    const B1 = await look();
    T('…and runs a moment after the finger lets go, the reads still open and the card still in place', B1 && B1.fresh && B1.open && Math.abs(B1.top - A0.top) <= 2, JSON.stringify([A0, B1]));

    /* close it: it stays closed through the next redraw */
    await p.evaluate(c => { document.querySelector(c).querySelector('.pc-more').open = false; }, card); await p.waitForTimeout(1800); await mark();
    await autoRedraw(); await p.waitForTimeout(2600);
    const C1 = await look();
    T('a fold you closed stays closed after the next redraw', C1 && C1.fresh && !C1.open, JSON.stringify(C1));

    /* a tap on a tab still answers at once: taps never wait */
    const t0 = await p.evaluate(() => { const b = document.querySelector('.tabs [data-go="receipts"], [data-go="receipts"]'); b.click(); return location.hash; });
    T('a tap still answers at once (taps are never held)', /receipts/.test(t0), t0);
    T('no errors on the page', !errs.length, errs.join(' | '));
    const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), kit = fs.readFileSync(path.join(W, 'desk/kit.js'), 'utf8');
    const cv = (app.match(/card\.js\?v=(\d+)/) || [])[1];
    T('new versions ship: app.js and card.js bumped in the page and the offline shell, kit.js on the same card.js, under the app budget',
      +((idx.match(/app\.js\?v=(\d+)/) || [])[1]) >= 109 && sw.includes(`'app.js?v=${(idx.match(/app\.js\?v=(\d+)/) || [])[1]}'`) && +cv >= 3 && sw.includes(`'card.js?v=${cv}'`) && kit.includes(`card.js?v=${cv}`) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 113 && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  } finally { await b.close(); }
  console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
