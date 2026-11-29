/* v93 · Nov 29, 8:24 AM, Chris circled the SIM / JUDGE / COACH tags on the Cast page: "I think those should be 4k dope designs that
   Noah curates". Each character's tag is now its insignia (desk/insignia.js): a die-struck chip in its color with its own mark in
   foil, and its call sign as real text. Heirs' chips split in their parents' colors; a character nobody drew yet gets a monogram.
   Real browser, the repo's files, the live roster's names and colors, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-11-29T14:24:00Z');
const R = (w, l, u) => ({ w, l, u }), P = (w, l) => ({ w, l });
const C = [
  { v: 'Sim', name: 'The Simulator', chip: '★ SIM', color: '#FFD75E', title: 'The Visionary', record: R(46, 15, -3.14), props: P(1189, 285) },
  { v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524', title: 'The Gavel', record: R(79, 48, -11.06), props: P(1198, 275) },
  { v: 'Coach', name: 'The Coach', chip: 'COACH', color: '#5FD3E8', title: 'The Sideline General', record: R(22, 27, -8.6), props: P(445, 122) },
  { v: 'Most common', name: 'The Scorekeeper', chip: 'SCORE', color: '#a78bfa', title: 'The Scorekeeper', record: R(25, 16, -2.81), props: P(1189, 288) },
  { v: 'Pred', name: 'The Oracle', chip: 'ORACLE', color: '#e8c15a', title: 'The Oracle', record: R(12, 6, 2.46), props: P(0, 0) },
  { v: 'Covers', name: 'Covers', chip: 'COVERS', color: '#ff7a1a', title: 'The Outsider', record: R(10, 5, -1), props: P(0, 0) },
  { v: 'Trends', name: 'The Historian', chip: 'TRENDS', color: '#34d399', title: 'The Historian', record: R(3, 4, -1.31), props: P(1203, 277) },
  { v: 'Consensus', name: 'The Crowd', chip: 'CROWD', color: '#f472b6', title: 'The Crowd', record: R(0, 0, 0), props: P(0, 0) },
  { v: 'Power', name: 'The Commissioner', chip: '⚡ POWER', color: '#818cf8', title: 'The Commissioner', record: R(52, 30, -7.81), props: P(0, 0) },
  { v: 'Dog', name: 'The Underdog Spotter', chip: '🐕 DOG', color: '#2dd4bf', title: 'The Underdog Spotter', record: R(27, 23, 2.69), props: P(0, 0) },
  { v: 'Scout', name: 'The Scout', chip: '🔭 SCOUT', color: '#fb7185', title: 'The Talent Hunter', record: R(91, 62, -7.1), props: P(0, 0) },
  { v: 'H_L2e1', name: 'The Grinder', chip: '⚙️ GRINDER', color: '#c0b2ab', title: 'The Steady Hand', record: R(5, 0, 3.07), props: P(0, 0), kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8', born: '2026-11-19', st: 'rookie', g: '⚙️', t: '⚓' } },
  { v: 'H_L3e1', name: 'The Closer', chip: '⚙️ CLOSER', color: '#d17ec0', title: 'The Golden Child', record: R(16, 17, -2.54), props: P(0, 0), kid: { a: 'The Scorekeeper', b: 'The Scout', ca: '#a78bfa', cb: '#fb7185', born: '2026-11-24', st: 'rookie', g: '⚙️', t: '✨' } },
  { v: 'Banker', name: 'The Banker', chip: '🏦 BANKER', color: '#d4af37', title: 'The Money Man', record: R(7, 10, -5.97), props: P(0, 0) },
  { v: 'Brain', name: 'The Brain', chip: '🧠 BRAIN', color: '#60a5fa', title: 'The Strategist', record: R(29, 15, -0.71), props: P(0, 0) },
  { v: 'H_L9e1', name: 'The Wildcard', chip: '🃏 WILDCARD', color: '#9ad04b', title: 'The Unknown', record: R(0, 0, 0), props: P(0, 0) }];
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: AT - 30 * 60e3, record: { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: '2026-11-29', lockedAt: AT - 5 * 36e5, unlockMin: 30, props: [], picks: [] }, characters: C.map(c => ({ ...c, picks: [], lanes: [], par: {} })), founder: { tix: [] } };
(async () => {
  const b = await pw.chromium.launch();
  try {
    const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
    await p.clock.setFixedTime(new Date(AT));
    await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
    await p.route('**/*', r => { const u = new URL(r.request().url());
      if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(FEED) });
      if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
      if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
      if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
      if (u.hostname !== 'desk.test') return r.abort();
      let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await p.goto('https://desk.test/desk/#cast', { waitUntil: 'load' }); await p.waitForSelector('#v-cast .castcard .ins', { timeout: 8000 }); await p.waitForTimeout(600);
    const G = await p.evaluate(() => [...document.querySelectorAll('#v-cast .castgrid .castcard')].map(el => { const i = el.querySelector('.cc-h .ins'), s = i && i.querySelector('svg.ins-chip'), m = s && s.querySelector('g[fill="url(#insFoil)"]'), t = s && s.querySelector('text');
      return { v: el.dataset.v, call: i && (i.querySelector('.ins-call') || {}).textContent, px: s && +s.getAttribute('width'), hidden: s && s.getAttribute('aria-hidden'), mark: m ? m.innerHTML : null, mono: t ? t.textContent : null,
        halves: s ? [...s.querySelectorAll(':scope > path[d^="M32 1A31"]')].map(x => x.getAttribute('fill')) : [], oldPill: !!el.querySelector('.cc-chip'), over: el.querySelector('.cc-h').scrollWidth > el.querySelector('.cc-h').clientWidth + 1 }; }));
    T('every character on the Cast page wears an insignia, the old text pill is gone', G.length === 16 && G.every(g => g.px === 44 && g.hidden === 'true' && !g.oldPill), JSON.stringify(G.map(g => [g.v, g.px, g.oldPill])));
    T('call signs are clean text in foil (no emoji): SIM, JUDGE, COACH, SCORE, ORACLE, COVERS, TRENDS, CROWD, POWER, DOG, SCOUT, GRINDER, CLOSER, BANKER, BRAIN, WILDCARD',
      G.map(g => g.call).join(',') === 'SIM,JUDGE,COACH,SCORE,ORACLE,COVERS,TRENDS,CROWD,POWER,DOG,SCOUT,GRINDER,CLOSER,BANKER,BRAIN,WILDCARD', G.map(g => g.call).join(','));
    const marks = G.filter(g => g.mark).map(g => g.mark);
    T('fifteen hand-drawn marks, every one different (gavel, play, tally, ball, compass, hourglass, crowd, bolt, dog, spyglass, gear, lock, columns, knight, orbits)', marks.length === 15 && new Set(marks).size === 15, `${marks.length} marks, ${new Set(marks).size} distinct`);
    T('a character nobody has drawn yet gets a monogram on its chip (The Wildcard → W)', G[15].mono === 'W' && !G[15].mark, JSON.stringify(G[15]));
    const gr = G.find(g => g.v === 'H_L2e1'), cl = G.find(g => g.v === 'H_L3e1');
    T('an heir\'s chip is split in its parents\' colors, like its crest (The Grinder: Simulator gold | Commissioner indigo)', JSON.stringify(gr.halves) === '["#FFD75E","#818cf8"]' && JSON.stringify(cl.halves) === '["#a78bfa","#fb7185"]', JSON.stringify([gr.halves, cl.halves]));
    T('the foil and shading live in one shared, hidden set of gradients (drawn once)', await p.evaluate(() => document.querySelectorAll('#insFoil').length === 1 && document.querySelectorAll('#insShade').length === 1 && document.querySelector('#insFoil').closest('svg').getAttribute('aria-hidden') === 'true'));
    T('nothing spills out of a card\'s top row at phone width', G.every(g => !g.over), JSON.stringify(G.filter(g => g.over).map(g => g.v)));
    const callFont = await p.evaluate(() => { const e = document.querySelector('#v-cast .ins-call'), s = getComputedStyle(e); return { fam: s.fontFamily, w: s.fontWeight, clip: s.webkitBackgroundClip || s.backgroundClip }; });
    T('the call sign is set in the display face, heavy, foil-clipped', /Big Shoulders/.test(callFont.fam) && +callFont.w >= 800 && /text/.test(callFont.clip), JSON.stringify(callFont));
    await p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'insignia-cast.png') });
    /* the profile */
    await p.click('#v-cast .castcard[data-v="Judge"]'); await p.waitForSelector('#v-cast .profile .ins.big', { timeout: 5000 }); await p.waitForTimeout(400);
    const pf = await p.evaluate(() => { const i = document.querySelector('#v-cast .profile .cc-h .ins.big'), s = i.querySelector('svg'); return { px: +s.getAttribute('width'), call: i.querySelector('.ins-call').textContent, fs: getComputedStyle(i.querySelector('.ins-call')).fontSize, gavel: !!s.querySelector('g[transform^="rotate(-45"]') }; });
    T('a character\'s profile wears the big insignia (76 px, JUDGE at 24 px, the gavel struck in)', pf.px === 76 && pf.call === 'JUDGE' && pf.fs === '24px' && pf.gavel, JSON.stringify(pf));
    await p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'insignia-profile.png') });
    T('no errors on the page', !errs.length, errs.join(' | '));
    await ctx.close();
    /* source: the module ships with the app shell, and the chip calms down in Calm */
    const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), css = fs.readFileSync(path.join(W, 'desk/app.css'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8');
    T('insignia.js is in the offline shell and imported once by the app; app.js stays under its budget', /'insignia\.js\?v=1'/.test(sw) && (app.match(/from '\.\/insignia\.js\?v=1'/g) || []).length === 1 && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
    T('the hover spin only where there\'s a pointer and motion is welcome; still in Calm', /@media \(hover:hover\) and \(prefers-reduced-motion:no-preference\)\{button\.castcard:hover \.ins-chip/.test(css) && /html\.calm \.ins-chip\{transition:none;transform:none\}/.test(css));
  } catch (e) { T('harness', false, e.stack); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
