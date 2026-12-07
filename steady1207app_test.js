/* v120 · Dec 6, 6:01 PM, Chris on his phone after v119: "now it's trying to stick but it's scrolling back from the bottom in a sec past a
   flash". The page's smooth scrolling (html{scroll-behavior:smooth}) turned the hold-in-place into an animation: the redraw painted with the
   read pushed down, then glided back. The hold now lands in the same frame as the redraw. This watches every frame (not just the end) while
   the game goes live, the score moves and the scores strip fills in, with Safari's lack of scroll anchoring, at iPhone 14 width. */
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
/* the scores the app asks ESPN for: Phoenix at Utah, first before tip, then live and moving */
let GAME = { state: 'pre', a: 0, h: 0, det: '7:00 PM' };
const board = () => ({ events: [{ id: '401', date: new Date(AT + 2 * H).toISOString(), competitions: [{ id: '401', status: { period: GAME.state === 'pre' ? 0 : 2, displayClock: '5:00', type: { state: GAME.state, shortDetail: GAME.det, completed: GAME.state === 'post' } },
  competitors: [{ homeAway: 'away', team: { abbreviation: 'PHX' }, score: String(GAME.a) }, { homeAway: 'home', team: { abbreviation: 'UTAH' }, score: String(GAME.h) }] }] }] });
(async () => {
  const b = await pw.chromium.launch();
  try {
    const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
    await p.clock.setFixedTime(new Date(AT));
    /* iPhone Safari has no scroll anchoring of its own: whatever grows above the screen pushes the page down */
    await p.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html,body,*{overflow-anchor:none!important}'; document.head.appendChild(st); }); });
    await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
    let wireHold = null; const wireGate = new Promise(r => { wireHold = r; });
    await p.route('**/*', async r => { const u = new URL(r.request().url());
      if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feedNow()) });
      if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
      if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: JSON.stringify(/scoreboard/.test(u.pathname) && /basketball\/nba/.test(u.pathname) ? board() : { events: [] }) });
      if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
      if (u.hostname !== 'desk.test') return r.abort();
      if (/wire\.js$/.test(u.pathname)) await wireGate;   /* the live box's file arrives late, while you're already reading */
      let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await p.goto('https://desk.test/desk/#today', { waitUntil: 'load' }); await p.waitForSelector('#v-today .slip.pc2 .pc-more', { timeout: 10000 }); await p.waitForTimeout(1200);
    const KEY = await p.evaluate(() => { const c = [...document.querySelectorAll('#v-today .slip.pc2')].find(e => /PHX|Phoenix/.test(e.textContent)); return c && c.dataset.key; });
    const card = `#v-today .slip.pc2[data-key="${KEY}"]`;
    const look = () => p.evaluate(c => { const el = document.querySelector(c), m = el && el.querySelector('.pc-more'), bd = m && m.querySelector('.body');
      return el && { fresh: !el.__old, open: !!(m && m.open), live: !!el.querySelector('.when.live'), read: bd ? Math.round(bd.getBoundingClientRect().top * 10) / 10 : null,
        top: Math.round(el.getBoundingClientRect().top * 10) / 10, y: Math.round(scrollY), tick: (document.getElementById('wtick') || {}).offsetHeight || 0 }; }, card);
    const mark = () => p.evaluate(c => { document.querySelector(c).__old = 1; }, card);
    const tick = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    /* every painted frame: where the read sits on the screen */
    const watch = () => p.evaluate(c => { window.__fr = []; const go = () => { const bd = document.querySelector(c + ' .pc-more .body'); if (bd) window.__fr.push(bd.getBoundingClientRect().top); window.__raf = requestAnimationFrame(go); }; go(); }, card);
    const frames = () => p.evaluate(() => { cancelAnimationFrame(window.__raf); const f = window.__fr || []; return { n: f.length, lo: Math.round(Math.min(...f)), hi: Math.round(Math.max(...f)) }; });
    const still = (f, a) => f.n > 20 && f.hi - f.lo <= 2 && Math.abs(f.lo - a) <= 2;

    await p.tap(`${card} .pc-more summary`); await p.waitForTimeout(200);
    await p.evaluate(c => { const el = document.querySelector(c), m = el.querySelector('.pc-more .body'); scrollTo(0, scrollY + m.getBoundingClientRect().top - 60); }, card);
    await p.waitForTimeout(1800);
    const A0 = await look(); await mark();
    T('setup: Phoenix at Utah before tip, its reads open, the page scrolled into them', A0 && A0.open && !A0.live && A0.y > 100 && A0.top < 0, JSON.stringify(A0));

    /* tip-off: the card grows a Live line, the score and the chance now, all above the reads */
    await watch(); GAME = { state: 'in', a: 12, h: 9, det: '2nd - 5:00' }; await tick(); await p.waitForTimeout(2600);
    const A1 = await look(), F1 = await frames();
    T('the game went live and the card redrew on its own with the live lines above the reads', A1 && A1.fresh && A1.live && A1.open, JSON.stringify(A1));
    T('the reads you\'re in stay put on the screen (the card above them got taller)', A1 && Math.abs(A1.read - A0.read) <= 2, JSON.stringify([A0, A1]));
    T('…in every frame: no flash of the read pushed down, no glide back', still(F1, A0.read), JSON.stringify([A0.read, F1]));
    await mark(); await watch(); GAME = { state: 'in', a: 31, h: 30, det: 'Halftime' }; await tick(); await p.waitForTimeout(2600);
    const A2 = await look(), F2 = await frames();
    T('a score change mid-read: redrawn, the reads still open and still in the same spot, every frame', A2 && A2.fresh && A2.open && Math.abs(A2.read - A0.read) <= 2 && still(F2, A0.read), JSON.stringify([A0, A2, F2]));

    /* the live box's file lands late: the scores strip at the top of Today fills in above everything */
    await mark(); const B0 = await look(); await watch(); wireHold(); await p.waitForTimeout(2600);
    const B1 = await look(), F3 = await frames();
    T('the scores strip at the top filled in after you started reading', B1 && B1.tick > B0.tick, JSON.stringify([B0, B1]));
    T('…and the reads didn\'t move, in any frame', B1 && Math.abs(B1.read - A0.read) <= 2 && still(F3, A0.read), JSON.stringify([A0, B1, F3]));

    T('no errors on the page', !errs.length, errs.join(' | '));
    const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
    const av = (idx.match(/app\.js\?v=(\d+)/) || [])[1], wv = (app.match(/wire\.js\?v=(\d+)/) || [])[1];
    T('new versions ship: app.js bumped in the page and the offline shell, under the app budget',
      +av >= 120 && sw.includes(`'app.js?v=${av}'`) && +wv >= 2 && Buffer.byteLength(app) < 460000, [av, wv, Buffer.byteLength(app)]);
  } finally { await b.close(); }
  console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
