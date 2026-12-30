/* v94 · Nov 29, 7:00 PM, Chris, on the Grinder's profile (5–0 under "Today 1–1", two finals already graded on the page): "Why isn't
   these records being updated live?" A character's game record counts today's finals the moment they land (the desk's own grades are
   already in it; the page's are added, never twice), on its Cast card and its profile, and its parlay record counts today's ticket once
   the page has seen it decided (unless the desk's record already has that day's ticket). Real browser, the repo's files, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-11-30T00:58:00Z'), D = '2026-11-29', iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', h = n => AT + n * 36e5;
const gp = (game, pick, price, start, hit) => ({ kind: 'game', sp: 'ncaab', game, gl: game, pick, price, p: 0.66, start: iso(start), hit: hit == null ? null : hit, push: false, note: '' });
const grinder = (o = {}) => ({ v: 'H_L2e1', name: 'The Grinder', chip: '⚙️ GRINDER', color: '#c0b2ab', title: 'The Steady Hand', record: { w: 5, l: 0, pu: 0, u: 3.07 }, props: { w: 0, l: 0 },
  kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8', born: '2026-11-19', st: 'rookie', g: '⚙️', t: '⚓' }, lanes: [], recent: [],
  par: { game: { w: 3, l: 2, p: 0, u: 4.2, lw: 7, ll: 3 }, suit: { w: 0, l: 0, p: 0, u: 0, lw: 0, ll: 0 }, props: { w: 0, l: 0, p: 0, u: 0, lw: 0, ll: 0 }, last: [], hist: [] },
  picks: [gp('USF@SLU', 'SLU ML', -210, h(-3), null), gp('UNH@HC', 'UNH ML', -185, h(-2.5), null)], ...o });
const ticket = (o = {}) => ({ who: 'The Grinder', v: 'H_L2e1', skill: false, px: false, price: 285, p: 0.42, legs: [{ sp: 'ncaab', game: 'UNH@HC', gl: 'UNH@HC', pick: 'UNH ML', price: -185, start: iso(h(-2.5)), hit: null, push: false }, { sp: 'ncaab', game: 'USF@SLU', gl: 'USF@SLU', pick: 'USF ML', price: 150, start: iso(h(-3)), hit: null, push: false }], ...o });
const feed = (c, par) => ({ v: 4, beta: true, brand: 'TheDesk', generated: AT - 20 * 60e3, record: { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: h(-10), unlockMin: 30, props: [], picks: [] }, characters: [c], vip: { parlays: par ? [par] : [] }, founder: { tix: [] } });
const ev = (id, A, H, a, hh) => ({ id, date: iso(h(-3)), competitions: [{ status: { period: 2, clock: 0, type: { state: 'post', shortDetail: 'Final' } }, competitors: [{ homeAway: 'away', team: { abbreviation: A }, score: String(a) }, { homeAway: 'home', team: { abbreviation: H }, score: String(hh) }] }] });
const FINALS = [ev('1', 'USF', 'SLU', 87, 84), ev('2', 'UNH', 'HC', 70, 64)];
async function visit(b, F, finals) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(F) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ events: /mens-college-basketball/.test(u.pathname) ? finals() : [] }) });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    if (u.hostname !== 'desk.test') return r.abort();
    if (/\/records(-seed)?\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '{}' });   /* (invented records here, so not the real posted log: record1230app_test.mjs has that) */
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/#cast', { waitUntil: 'load' }); await p.waitForSelector('#v-cast .castcard', { timeout: 8000 }); await p.waitForTimeout(1300);
  return { p, ctx, errs };
}
const card = p => p.evaluate(() => (document.querySelector('#v-cast .castcard[data-v="H_L2e1"]') || {}).innerText || '');
const prof = async p => { await p.click('#v-cast .castcard[data-v="H_L2e1"]'); await p.waitForSelector('#v-cast .profile .statrow', { timeout: 5000 }); await p.waitForTimeout(500);
  return p.evaluate(() => [...document.querySelectorAll('#v-cast .profile .statrow > div')].map(d => d.innerText.replace(/\s+/g, ' ').trim())); };
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · nothing final yet: the record as published */
    let fin = false; const v = await visit(b, feed(grinder(), ticket()), () => fin ? FINALS : []);
    let c = await card(v.p);
    T('before any final: the Cast card reads the record as published (5–0, +3.07u)', /5–0\s*games, \+3\.07u/.test(c), c.replace(/\s+/g, ' '));
    /* the finals land (USF 87–84 SLU: SLU ML lost; UNH 70–64 HC: UNH ML won), the scores loop runs */
    fin = true; await v.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await v.p.waitForTimeout(1400);
    c = await card(v.p);
    T('the finals land: the Cast card moves to 6–1, +2.61u on its own (UNH won at −185, SLU lost)', /6–1\s*games, \+2\.61u/.test(c) && /Today 1–1/.test(c), c.replace(/\s+/g, ' '));
    T('…and its parlays: today\'s ticket (UNH ML + USF ML) cashed, 3–2 → 4–2', /4–2\s*parlays/.test(c), c.replace(/\s+/g, ' '));
    const s = await prof(v.p);
    T('the profile: "6–1 Official game picks, +2.61u"', s[0] === '6–1 Official game picks, +2.61u', JSON.stringify(s));
    T('the profile: "4–2 Parlays, +7.0u" (the cash pays the ticket: 1.54 × 2.50 → +2.85u on top of +4.2u = +7.05u, shown to a tenth)', s[2] === '4–2 Parlays, +7.0u', JSON.stringify(s));
    T('no errors on the page', !v.errs.length, v.errs.join(' | '));
    await v.ctx.close();
    /* 2 · the desk already graded UNH (its record says 6–0, +3.61u): only SLU is added */
    const v2 = await visit(b, feed(grinder({ record: { w: 6, l: 0, pu: 0, u: 3.61 }, picks: [gp('USF@SLU', 'SLU ML', -210, h(-3), null), gp('UNH@HC', 'UNH ML', -185, h(-2.5), true)] }), ticket()), () => FINALS);
    c = await card(v2.p);
    T('the desk graded one already (6–0, +3.61u): the card reads 6–1, +2.61u, never 7–1', /6–1\s*games, \+2\.61u/.test(c), c.replace(/\s+/g, ' '));
    await v2.ctx.close();
    /* 3 · the desk's parlay record already holds today's ticket (par.last has it): nothing added */
    const g3 = grinder(); g3.par.game = { w: 4, l: 2, p: 0, u: 7.05, lw: 9, ll: 3 }; g3.par.last = [{ d: D, k: 'game', r: 'win', n: 2, hit: 2, price: 285 }];
    const v3 = await visit(b, feed(g3, ticket()), () => FINALS);
    c = await card(v3.p);
    T('the desk already counted today\'s ticket: 4–2 stays 4–2 (never 5–2)', /4–2\s*parlays/.test(c), c.replace(/\s+/g, ' '));
    await v3.ctx.close();
    /* 4 · one leg lost live: a loss, a unit off */
    const v4 = await visit(b, feed(grinder(), ticket({ legs: [ticket().legs[0], { ...ticket().legs[1], pick: 'SLU ML', price: -210 }] })), () => FINALS);
    c = await card(v4.p);
    T('a leg lost live: the ticket counts as a loss right away (3–3)', /3–3\s*parlays/.test(c), c.replace(/\s+/g, ' '));
    await v4.ctx.close();
  } catch (e) { T('harness', false, e.stack); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
