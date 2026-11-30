/* v94 · Nov 29, Chris: "create the character of the day to tail for the public page… its picks are free for subscribers who sign up… the
   app needs to close off beta on December 1st". Today shows the Character of the Day under the Best 3: its insignia, its week and its
   confidence; its official picks open with a free account (from the chat worker while the page keeps them sealed), and it can be tailed:
   tracked as a ticket or copied for your book. The Cast marks it. Real browser, the repo's files, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-12-01T17:00:00Z'), D = '2026-12-01', iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', h = n => AT + n * 36e5;
const gp = (game, pick, price, start, p) => ({ kind: 'game', sp: 'ncaab', game, gl: game, pick, price, p, start: iso(start), hit: null, push: false, note: '' });
const sealed = p => ({ hidden: true, kind: 'game', sp: p.sp, start: p.start, unlockAt: Date.parse(p.start) - 30 * 60e3 });
const G = [gp('USF@SLU', 'SLU ML', -210, h(6), 0.66), gp('UNH@HC', 'UNH ML', -185, h(7), 0.68)];
const chars = beta => [
  { v: 'H_L2e1', name: 'The Grinder', chip: '⚙️ GRINDER', color: '#c0b2ab', title: 'The Steady Hand', record: { w: 6, l: 1, u: 2.61 }, week: { w: 6, l: 1, u: 2.61 }, props: { w: 0, l: 0 }, recent: [], lanes: [],
    kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8', born: '2026-11-19', st: 'rookie', g: '⚙️', t: '⚓' }, picks: beta ? G : G.map(sealed) },
  { v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524', title: 'The Gavel', record: { w: 79, l: 54, u: -17.06 }, week: { w: 2, l: 5, u: -3.1 }, props: { w: 0, l: 0 }, recent: [], lanes: [], picks: beta ? [gp('A@B', 'B ML', -150, h(5), 0.9)] : [sealed(gp('A@B', 'B ML', -150, h(5), 0.9))] }];
const feed = beta => ({ v: 4, beta, brand: 'TheDesk', generated: AT - 20 * 60e3, record: { w: 61, l: 45, pu: 0, u: 1.65, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: h(-6), unlockMin: 30, props: [], picks: [] }, characters: chars(beta), ...(beta ? {} : { cotd: { d: D, v: 'H_L2e1', name: 'The Grinder', cf: 0.67, week: { w: 6, l: 1, u: 2.61 }, n: 2 } }), founder: { tix: [] } });
async function visit(b, F, signedIn, hits) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(s => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); if (s) localStorage.setItem('tdp.acct', JSON.stringify({ name: 'Free Fan', token: 'tok-free-fan' })); } catch (e) { } }, signedIn);
  await p.route('**/*', async r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(F) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') { const H = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (u.pathname === '/acct/cotd') { const body = JSON.parse(r.request().postData() || '{}'); hits.push(body.token); return r.fulfill({ status: body.token === 'tok-free-fan' ? 200 : 401, headers: H, body: JSON.stringify(body.token === 'tok-free-fan' ? { d: D, v: 'H_L2e1', name: 'The Grinder', picks: G.map(({ sp, game, pick, price, p, start }) => ({ sp, game, pick, price, p, start })) } : { error: 'sign in first' }) }); }
      if (u.pathname === '/acct/me') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ name: 'Free Fan', tickets: [], dd: 0 }) });
      if (u.pathname === '/acct/save') { const body = JSON.parse(r.request().postData() || '{}'); hits.push({ save: body.ticket }); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ticket: body.ticket }) }); }
      return r.fulfill({ status: 404, headers: H, body: '{}' }); }
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/#today', { waitUntil: 'load' }); await p.waitForSelector('#v-today .title', { timeout: 8000 }); await p.waitForTimeout(1500);
  return { p, ctx, errs };
}
const card = p => p.evaluate(() => { const s = document.querySelector('#v-today section.chd'); return s ? { t: s.innerText.replace(/\s+/g, ' '), chip: !!s.querySelector('svg.ins-chip'), rows: s.querySelectorAll('.leg').length, locks: s.querySelectorAll('.mk.h').length, track: !!s.querySelector('[data-act="cotdtrack"]'), copy: !!s.querySelector('[data-act="cotdcopy"]'), join: !!s.querySelector('[data-act="cotdjoin"]'), head: [...document.querySelectorAll('#v-today h2.h2')].map(x => x.textContent).includes('Character of the Day') } : null; });
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · after the beta, signed out: who it is, why, and a way in */
    let hits = []; let v = await visit(b, feed(false), false, hits); let c = await card(v.p);
    T('Today shows the Character of the Day under its own heading: The Grinder, its chip, its title', c && c.head && c.chip && /The Grinder/i.test(c.t) && /The Steady Hand/i.test(c.t), JSON.stringify(c));
    T('…why it\'s the one: this week on its official picks 6–1, +2.6u, 67% sure on today\'s, 2 official picks today', c && /This week on its official picks: 6–1, \+2\.6u · 67% sure on today’s · 2 official picks today/.test(c.t), c && c.t);
    T('…signed out, its picks are locked rows ("Free with an account") with a way to sign up; no pick shows', c && c.rows === 2 && c.locks === 2 && /Free with an account/.test(c.t) && c.join && !/SLU ML|UNH ML/.test(c.t) && !c.track, c && c.t);
    T('…and no account means no call to the members\' copy', hits.length === 0, JSON.stringify(hits));
    await v.p.click('#v-today [data-act="cotdjoin"]'); await v.p.waitForTimeout(500);
    T('"Create a free account" opens the account room', await v.p.evaluate(() => location.hash === '#me' || !document.querySelector('#v-me')?.hidden), await v.p.evaluate(() => location.hash));
    T('no errors on the page', !v.errs.length, v.errs.join(' | ')); await v.ctx.close();
    /* 2 · after the beta, signed in with a free account: the picks open from the chat worker */
    hits = []; v = await visit(b, feed(false), true, hits); await v.p.waitForTimeout(800); c = await card(v.p);
    T('signed in (free account): the picks open from the members\' copy, SLU ML −210 and UNH ML −185', c && /SLU ML/.test(c.t) && /UNH ML/.test(c.t) && c.locks === 0 && hits.includes('tok-free-fan'), c && c.t);
    T('…and it can be tailed: ＋ Track them, 📋 Copy picks', c && c.track && c.copy && !c.join);
    await v.p.click('#v-today [data-act="cotdtrack"]'); await v.p.waitForTimeout(600);
    const sv = hits.find(x => x && x.save), tk = sv && sv.save;
    T('"Track them" saves a ticket of its picks to the account ("The Grinder, Character of the Day": SLU ML −210, UNH ML −185)', !!tk && tk.title === 'The Grinder, Character of the Day' && tk.legs.length === 2 && tk.legs[0].pick === 'SLU ML' && tk.legs[0].price === -210 && tk.legs[1].pick === 'UNH ML', JSON.stringify(tk).slice(0, 300));
    T('no errors on the page', !v.errs.length, v.errs.join(' | '));
    /* the Cast marks it */
    await v.p.evaluate(() => { location.hash = '#cast'; }); await v.p.waitForSelector('#v-cast .castcard', { timeout: 5000 }); await v.p.waitForTimeout(500);
    const tags = await v.p.evaluate(() => [...document.querySelectorAll('#v-cast .castcard')].map(el => [el.dataset.v, !!el.querySelector('.chd-tag')]));
    T('the Cast marks the Character of the Day on its card, and only that one', JSON.stringify(tags) === JSON.stringify([['H_L2e1', true], ['Judge', false]]), JSON.stringify(tags));
    await v.ctx.close();
    /* 3 · in the beta, the page carries the picks: still free with an account, worked out from the page itself (no desk name yet) */
    hits = []; v = await visit(b, feed(true), false, hits); c = await card(v.p);
    T('in the beta, signed out: same card, worked out from the page (the Judge is cold this week), picks behind a free account', c && /The Grinder/i.test(c.t) && c.locks === 2 && !/SLU ML/.test(c.t), c && c.t);
    await v.ctx.close();
    hits = []; v = await visit(b, feed(true), true, hits); c = await card(v.p);
    T('in the beta, signed in: the picks come straight from the page (no call needed)', c && /SLU ML/.test(c.t) && /UNH ML/.test(c.t) && hits.length === 0, JSON.stringify(hits));
    await v.p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'cotd-today.png'), fullPage: false });
    await v.ctx.close();
    /* 4 · nobody hot: no card */
    const cold = feed(true); cold.characters[0].week = { w: 3, l: 4, u: -0.5 };
    v = await visit(b, cold, false, []); c = await card(v.p);
    T('nobody hot this week: no Character of the Day, no empty card', c === null);
    await v.ctx.close();
  } catch (e) { T('harness', false, e.stack); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
