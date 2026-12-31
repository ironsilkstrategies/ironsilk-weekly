/* v106 · Dec 1, Chris: "Yeah start all 6" (item 6 of the Next Level Kit: the card-first front door). A first visit opens on the Best 3:
   no install sheet over it and no four-step welcome above it. The welcome is a 20-word strip with "How it works" behind a tap (a sheet,
   and a footer link once the strip is put away). The install offer is a slim pill from the second visit or the first tracked pick, with
   the old sheet's rule after that (once a week later, then never). Each plan sees exactly what it saw before: sealed stays sealed.
   Real browser, the repo's files, no network. SHOTS=<dir> also saves phone screenshots. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-12-01T20:00:00Z'), H = 36e5, SHOTS = process.env.SHOTS || '';
const iso = t => new Date(t).toISOString(), un = x => Date.parse(x.start) - 30 * 60e3;
const P = [
  { sp: 'nba', game: 'DET@WSH', pick: 'DET -9.5', price: -110, p: 0.724, start: iso(AT + 20 * 60e3), tier: 'SUPREME', hit: null, push: false, why: { read: { who: 'The Coach', take: 'Washington has lost five straight.', text: 'Washington has lost five straight. Detroit defends.' } } },
  { sp: 'nfl', game: 'WSH@NYG', pick: 'Under 40.5', price: -108, p: 0.711, start: iso(AT + 3 * H), tier: 'UNANIMOUS', hit: null, push: false },
  { sp: 'nhl', game: 'PIT@SJ', pick: 'SJ +1.5', price: -193, p: 0.702, start: iso(AT + 6 * H), tier: 'STRONG', hit: null, push: false }];
const open1 = x => ({ ...x, unlockAt: un(x) }), seal = x => ({ hidden: true, sp: x.sp, start: x.start, unlockAt: un(x) });
const base = { v: 4, brand: 'TheDesk', generated: AT - 60e3, record: { w: 62, l: 47, pu: 0, u: 2.1, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  characters: Array.from({ length: 15 }, (_, i) => ({ v: 'C' + i, name: 'Character ' + i, chip: 'C' + i, color: '#888', picks: [], record: { w: 1, l: 1, u: 0 } })), founder: { tix: [] } };
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(AT));
const BETA = { ...base, beta: true, today: { d: day, lockedAt: AT - 5 * H, unlockMin: 30, props: [], picks: P.map(open1) } };
/* after the beta, the Free view: one pick open (its game is 20 minutes out), two still sealed */
const FREE = { ...base, beta: false, subscribe: 'https://whop.com/ironsilkweekly/thedesk-vip', today: { d: day, lockedAt: AT - 5 * H, unlockMin: 30, props: [], picks: [open1(P[0]), seal(P[1]), seal(P[2])] } };
const SEALED_WORDS = /Under 40\.5|40\.5|SJ \+1\.5|Sharks|−108|-108|−193|-193|71%|70%/;

async function open(b, feed, { seed = {}, dev = pw.devices['iPhone 14'], wait = 3200 } = {}) {
  const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.install({ time: new Date(AT) });
  await p.addInitScript(s => { try { if (!sessionStorage.getItem('seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('seeded', '1'); } } catch (e) { } }, seed);
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/#today', { waitUntil: 'load' }); await p.clock.runFor(wait); await p.waitForTimeout(500);
  return { p, ctx, errs, text: () => p.evaluate(() => document.body.innerText) };
}
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const later = async (v, ms = 3200) => { await v.p.clock.runFor(ms); await v.p.waitForTimeout(300); };

(async () => {
  const b = await pw.chromium.launch();
  try {
    /* ── a first visit opens on the card ── */
    let v = await open(b, BETA), t = await v.text();
    T('first visit: no install sheet, no pill, and no four-step welcome over the card', (await v.p.locator('#guideRoot .guide').count()) === 0 && (await v.p.locator('#installPill').count()) === 0 && (await v.p.locator('#v-today .intro').count()) === 0 && (await v.p.locator('.in-steps').count()) === 0);
    const vh = await v.p.evaluate(() => innerHeight), top = await v.p.evaluate(() => { const s = document.querySelector('#v-today .slips .slip'); return s ? s.getBoundingClientRect().top : 1e9; });
    T('…the first pick starts in the top 60% of an iPhone screen, so the Best 3 is what greets them', top < vh * 0.6, `slip top ${top} of ${vh}`);
    const strip = await v.p.locator('#v-today .hello').innerText().catch(() => '');
    const words = (await v.p.locator('#v-today .hello .hl-t').innerText().catch(() => '')).split(/\s+/).filter(Boolean).length;
    T('…a short strip says what TheDesk is (about 20 words) with "How it works" behind a tap', /New here\?/.test(strip) && /15 software characters/.test(strip) && words <= 22 && /how it works/i.test(strip), `${words} words: ${strip}`);
    T('…and it sits above the title, the picks right under it', await v.p.evaluate(() => { const h = document.querySelector('#v-today .hello'), ti = document.querySelector('#v-today .title'); return !!h && !!ti && (h.compareDocumentPosition(ti) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; }));
    T('…no page errors', !v.errs.length, v.errs.join(' | '));
    await shot(v.p, '1-first-visit');

    /* ── How it works: the full explainer in a sheet ── */
    await v.p.click('#v-today [data-act="doorhow"]'); await v.p.waitForTimeout(450); t = await v.p.locator('#howRoot').innerText().catch(() => '');
    T('How it works: a sheet with the whole explainer (four steps, the trust line, 21+)', (await v.p.locator('#howRoot [role="dialog"]').count()) === 1 && (await v.p.locator('#howRoot .in-steps > div').count()) === 4 && /Start with the Best 3/.test(t) && /graded in public/.test(t) && /21\+/.test(t), t.slice(0, 300));
    T('…during the beta it says the card is free during the open beta', /Free during the open beta/.test(t));
    await shot(v.p, '2-how-it-works');
    await v.p.keyboard.press('Escape'); await v.p.waitForTimeout(200);
    T('…Escape closes it and the strip is still there', (await v.p.locator('#howRoot').count()) === 0 && (await v.p.locator('#v-today .hello').count()) === 1);
    await v.p.click('#v-today [data-act="doorhow"]'); await v.p.waitForTimeout(300); await v.p.click('#howRoot [data-act="doorok"]'); await v.p.waitForTimeout(300);
    T('…"Got it" closes the sheet and puts the strip away', (await v.p.locator('#howRoot').count()) === 0 && (await v.p.locator('#v-today .hello').count()) === 0);
    await v.p.reload(); await later(v);
    T('…and it stays away on the next load; the footer keeps "How TheDesk works"', (await v.p.locator('#v-today .hello').count()) === 0 && (await v.p.locator('#v-today .foot [data-act="doorhow"]').count()) === 1);
    await v.p.click('#v-today .foot [data-act="doorhow"]'); await v.p.waitForTimeout(300); await v.p.click('#howRoot [data-go="cast"]'); await v.p.waitForTimeout(400);
    T('…the footer link opens the sheet; "Meet the characters" closes it and opens the Cast', (await v.p.locator('#howRoot').count()) === 0 && await v.p.locator('#v-cast').isVisible());
    await v.ctx.close();

    /* ── the strip's × ── */
    v = await open(b, BETA); await v.p.click('#v-today .hello [data-act="introok"]'); await v.p.waitForTimeout(200);
    T('the strip\'s × puts it away at once, without moving the card', (await v.p.locator('#v-today .hello').count()) === 0 && (await v.p.locator('#v-today .slips .slip').count()) === 3);
    await v.ctx.close();

    /* ── the install pill ── */
    v = await open(b, BETA); await v.p.reload(); await later(v);
    T('a reload inside the same visit: still no pill', (await v.p.locator('#installPill').count()) === 0);
    await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.vis': { n: 1, at: AT - 864e5 } } }); t = await v.p.locator('#installPill').innerText().catch(() => '');
    T('second visit: a slim pill offers the app, above the dock', /home screen/i.test(t) && /Show me/.test(t) && await v.p.evaluate(() => { const r = document.querySelector('#installPill').getBoundingClientRect(), d = document.querySelector('.tabs').getBoundingClientRect(); return r.bottom <= d.top + 1 && r.height < 80; }), t);
    T('…the card is still the first thing, nothing covers it', (await v.p.locator('#guideRoot .guide').count()) === 0);
    await shot(v.p, '3-second-visit-pill');
    await v.p.click('#installPill [data-act="pillgo"]'); await v.p.waitForTimeout(300); t = await v.p.locator('.guide').innerText().catch(() => '');
    T('…"Show me" opens the install guide with Safari\'s steps, and the pill goes', /Add to Home Screen/.test(t) && (await v.p.locator('#installPill').count()) === 0, t.slice(0, 200));
    await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.vis': { n: 1, at: AT - 864e5 } } }); await v.p.click('#installPill [data-act="pillx"]'); await v.p.waitForTimeout(200);
    const g1 = await v.p.evaluate(() => JSON.parse(localStorage.getItem('tdp.guide') || 'null'));
    T('"Not now" closes the pill and counts as one dismissal', (await v.p.locator('#installPill').count()) === 0 && g1 && g1.n === 1);
    await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.vis': { n: 3, at: AT - 864e5 }, 'tdp.guide': { at: AT - 2 * 864e5, n: 1 } } });
    T('…it doesn\'t come back within the week', (await v.p.locator('#installPill').count()) === 0); await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.vis': { n: 3, at: AT - 864e5 }, 'tdp.guide': { at: AT - 8 * 864e5, n: 1 } } });
    T('…comes back once a week later', (await v.p.locator('#installPill').count()) === 1); await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.vis': { n: 9, at: AT - 864e5 }, 'tdp.guide': { at: AT - 30 * 864e5, n: 2 } } });
    T('…and after two "Not now"s it lives behind "Get the app" for good', (await v.p.locator('#installPill').count()) === 0 && await v.p.locator('#installChip').isVisible()); await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.tracked': 1 } });
    T('first visit with a tracked pick on this phone: the pill shows', (await v.p.locator('#installPill').count()) === 1); await v.ctx.close();
    v = await open(b, BETA, { seed: { 'tdp.intro': 1, 'tdp.vis': { n: 1, at: AT - 864e5 } }, dev: { ...pw.devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } });
    T('on a computer the pill sits at the bottom of the window', await v.p.evaluate(() => { const r = document.querySelector('#installPill'); return !!r && innerHeight - r.getBoundingClientRect().bottom < 40; })); await v.ctx.close();

    /* ── each plan sees what it saw before ── */
    v = await open(b, FREE); t = await v.text();
    T('after the beta, Free on a first visit: the open pick shows, the other two stay sealed', (await v.p.locator('#v-today .slip.locked').count()) === 2 && !SEALED_WORDS.test(t.replace(/\b\d{1,2}:\d\d( [AP]M)?/g, '')), (t.match(SEALED_WORDS) || [])[0]);
    T('…the strip is there all the same', (await v.p.locator('#v-today .hello').count()) === 1);
    await v.p.click('#v-today [data-act="doorhow"]'); await v.p.waitForTimeout(300); t = await v.p.locator('#howRoot').innerText().catch(() => '');
    T('…and How it works says the Best 3 is free at least 30 minutes before each game', /The Best 3 free, at least 30 minutes before each game/.test(t) && !/open beta/.test(t), t.slice(0, 400));
    await v.p.keyboard.press('Escape'); await shot(v.p, '4-free-first-visit'); await v.ctx.close();

    /* ── the shell ── */
    const idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8');
    const av = (idx.match(/app\.js\?v=(\d+)/) || [])[1], cv = (idx.match(/app\.css\?v=(\d+)/) || [])[1];
    T('the offline shell caches the same app.js and app.css the page loads', av && cv && sw.includes(`'app.js?v=${av}'`) && sw.includes(`'app.css?v=${cv}'`), `${av} ${cv}`);
    T('nothing opens the install guide by itself on load any more', !/openGuide\(true\)/.test(app));
    T('the door lives in door.js, imported by the app and kept in the offline shell', /from '\.\/door\.js\?v=(\d+)'/.test(app) && sw.includes("'door.js?v=" + app.match(/door\.js\?v=(\d+)/)[1] + "'") && fs.existsSync(path.join(W, 'desk/door.js')));
    T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  } catch (e) { T('the run finished', false, e.stack); }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
