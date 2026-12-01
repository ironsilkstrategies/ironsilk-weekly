/* v97 · Nov 30, Chris: "Build Pick Card 2.0" (item 3 of the Next Level Kit). The public card: the pick is the loudest thing on it,
   a confidence ring with a notch at the desk's bar (62% from Dec 1; 70% when it shipped), a consensus rail of insignia chips (lit with, greyed against), one lead
   read with the whole case and every character's say behind one tap, and the grade stamped right on the card. The Copy Guard
   stays in the path. Real browser, the repo's files, no network. SHOTS=<dir> also saves phone screenshots. */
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
const p2 = { sp: 'nba', game: 'BOS@SA', pick: 'SA ML', price: -190, p: 0.60, tuned: true, tier: 'STRONG', hit: true, push: false, start: new Date(AT - 3 * H).toISOString(),
  why: { read: { who: 'The Simulator', take: 'I don’t guess. I replay.', text: 'I don’t guess. I replay. San Antonio wins this 64 times in 100.' } },
  calls: [...[C[0], C[1], C[3], C[4], C[7]].map(c => call(c, true, 'SA ML', 0.62, 'rec BOS 12-7 SA 16-4')), ...[C[2], C[6]].map(c => call(c, false, 'BOS ML', 0.55, 'rec BOS 12-7 SA 16-4'))] };
const p3 = { sp: 'nhl', game: 'VAN@BOS', pick: 'BOS -1.5', price: -120, p: 0.74, hidden: true, start: new Date(AT + 5 * H).toISOString(), unlockAt: AT + 4.5 * H };
const prop = { sp: 'nba', pick: 'Devin Booker 25+ Points', label: 'Devin Booker over 24.5 points', p: 0.74, price: -150, team: 'Suns', thr: 24.5 };
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: AT - 30 * 60e3, record: { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: '2026-11-29', lockedAt: AT - 5 * H, unlockMin: 30, props: [prop], picks: [p1, p2, p3] }, characters: C.map(c => ({ ...c, picks: [], lanes: [], par: {}, record: { w: 1, l: 1, u: 0 } })), founder: { tix: [] } };
async function open(b, dev, feed) {
  const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(() => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); } catch (e) { } });
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/#today', { waitUntil: 'load' }); await p.waitForSelector('#v-today .slip.pc2', { timeout: 10000 }); await p.waitForTimeout(700);
  return { p, errs, ctx };
}
(async () => {
  const b = await pw.chromium.launch();
  try {
    const { p, errs } = await open(b, pw.devices['iPhone 14'], FEED);
    const K = await p.evaluate(() => [...document.querySelectorAll('#v-today .slips')[0].children].map(el => {
      const r = el.querySelector('.pc-ring'), q = s => el.querySelector(s), txt = s => (q(s) || {}).textContent || '';
      const fl = r && r.querySelector('.fl'), nt = r && r.querySelector('.nt');
      const sizes = [...el.querySelectorAll('.slip-main *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => ({ t: e.className || e.tagName, s: parseFloat(getComputedStyle(e).fontSize) }));
      return { cls: el.className, h: Math.round(el.getBoundingClientRect().height), pick: txt('.pick'), pickPx: parseFloat(getComputedStyle(q('.pick') || el).fontSize), maxOther: Math.max(0, ...sizes.filter(s => !/pick|price/.test(s.t)).map(s => s.s)),
        ring: r && { on: r.classList.contains('on'), label: r.getAttribute('aria-label'), off: fl && +fl.getAttribute('stroke-dashoffset'), len: fl && +fl.getAttribute('stroke-dasharray'), notch: nt && nt.getAttribute('transform'), bar: txt('.pc-bar') },
        chips: [...el.querySelectorAll('.pc-chip')].map(c => ({ off: c.classList.contains('off'), svg: !!c.querySelector('svg.ins-chip'), who: c.title, halves: [...c.querySelectorAll('svg > path[d^="M32 1A31"]')].map(x => x.getAttribute('fill')) })),
        lab: txt('.pc-lab b'), labCls: (q('.pc-lab b') || {}).className, meter: (q('.pc-meter i') || { style: {} }).style.width, railAria: (q('.pc-chips') || { getAttribute: () => '' }).getAttribute('aria-label'),
        lead: txt('.pc-lead'), more: q('.pc-more') ? { open: q('.pc-more').open, sum: txt('.pc-more summary') } : null, stampInTop: !!q('.pc-top .stamp'), stamp: txt('.stamp'),
        fine: txt('.fine'), track: q('.pc-track') && { ...q('.pc-track').dataset }, foot: txt('.pc-foot'), punch: !!q('.punch'), head: txt('.slip-head'), all: el.textContent }; }));
    const [A, B, L] = K;
    T('the Best 3 render as Pick Card 2.0 (two open cards and the sealed one); the old punch-card dots are gone', /pc2/.test(A.cls) && /pc2/.test(B.cls) && /locked/.test(L.cls) && !A.punch && !B.punch, JSON.stringify(K.map(k => k.cls)));
    T('the pick is the biggest thing on the card (bigger than the ring\'s number and every other line)', A.pickPx > A.maxOther && B.pickPx > B.maxOther && A.pickPx >= 46, JSON.stringify([A.pickPx, A.maxOther, B.pickPx, B.maxOther]));
    T('the head names the league and the game: NBA · Suns at Jazz', /NBA · Suns at Jazz/.test(A.head), A.head);
    T('a 70.2% pick: the ring reads 70%, is gold (over the desk’s 62% bar, Chris\'s 62 from Dec 1) and says so', A.ring && A.ring.on && /^70% confidence, over the desk’s 62% bar$/.test(A.ring.label) && /Over 62%/.test(A.ring.bar), JSON.stringify(A.ring));
    T('the ring fills to the confidence and its notch sits at the 62% mark (223° round)', Math.abs(A.ring.off - A.ring.len * (1 - 0.702)) < 0.2 && /rotate\(223 46 46\)/.test(A.ring.notch), JSON.stringify(A.ring));
    T('a 60% pick: the ring is slate, under the bar, and says so', B.ring && !B.ring.on && /60% confidence, under/.test(B.ring.label), JSON.stringify(B.ring));
    T('the consensus rail: one insignia chip per character, all lit when all seven are with it', A.chips.length === 7 && A.chips.every(c => c.svg && !c.off) && A.lab === '7 with · 0 against' && A.labCls === 'up' && A.meter === '100%', JSON.stringify([A.chips.length, A.lab, A.meter]));
    T('with first, then against: the two against are greyed, the meter splits 71/29', B.chips.length === 7 && B.chips.slice(0, 5).every(c => !c.off) && B.chips.slice(5).every(c => c.off) && B.lab === '5 with · 2 against' && B.meter === '71%' && /: against$/.test(B.chips[6].who), JSON.stringify([B.chips.map(c => c.off), B.lab, B.meter]));
    T('the rail reads out loud as one sentence (chips are decorative)', /^7 of the desk’s characters with this pick, 0 against$/.test(A.railAria), A.railAria);
    T('the chips are the roster\'s own insignia: The Grinder\'s chip is split in its parents\' colors', JSON.stringify(A.chips[0].halves) === '["#FFD75E","#818cf8"]' && A.chips[0].who === 'The Grinder', JSON.stringify(A.chips[0]));
    T('one lead read on the card: who, and the pull quote', /The Grinder · lead read/.test(A.lead) && /“Let the record show: the evidence points to Phoenix\.”/.test(A.lead), A.lead);
    T('the whole case and all 7 reads fold behind one tap, closed to start', A.more && !A.more.open && /All 7 reads/.test(A.more.sum), JSON.stringify(A.more));
    T('a graded card carries its stamp on the pick, beside the ring (Win +0.53u)', B.stampInTop && /Win\s*\+0\.53u/.test(B.stamp) && !A.stamp, JSON.stringify([B.stampInTop, B.stamp]));
    T('the history-tuned note shows only under the bar: not on 70.2%, yes on 60%', !/History-tuned/.test(A.fine) && /History-tuned: under the 62% bar/.test(B.fine), JSON.stringify([A.fine, B.fine]));
    T('an open card offers Track it with the pick, and "To win 1u"; a graded one doesn\'t', A.track && A.track.act === 'trackpick' && A.track.pick === 'PHX ML' && A.track.game === 'PHX@UTAH' && A.track.price === '-200' && /To win 1u 0\.50u/.test(A.foot) && !B.track, JSON.stringify([A.track, A.foot, B.track]));
    T('the Copy Guard still runs on the card\'s read: no "a the other side", no "-200" seam is invented', !/a the other side/i.test(A.all) && !/the other side defense/i.test(A.all), A.all.slice(0, 400));
    /* open it */
    await p.click('#v-today .slip.pc2 .pc-more summary'); await p.waitForTimeout(150);
    const O = await p.evaluate(() => { const el = document.querySelector('#v-today .slip.pc2'), m = el.querySelector('.pc-more');
      return { open: m.open, sumShown: getComputedStyle(m.querySelector('summary')).display !== 'none', body: (m.querySelector('.body') || {}).textContent || '', rows: m.querySelectorAll('.pc-calls li').length, ch: (m.querySelector('.pc-ch') || {}).textContent || '', h: Math.round(el.getBoundingClientRect().height) }; });
    T('one tap opens the whole case (no repeat of the pull quote) and every character\'s say, 7 rows', O.open && O.rows === 7 && /Devin Booker averages 25/.test(O.body) && !/^Let the record show/.test(O.body.trim()) && /7 with · 0 against/.test(O.ch), JSON.stringify(O).slice(0, 400));
    T('the tap that opened it can close it again (the summary stays)', O.sumShown, JSON.stringify(O));
    T('the opened read went through the Copy Guard: "a the other side" never shows', !/a the other side/i.test(O.body), O.body);
    T('the card is about a third shorter than v96\'s (~700px): under 560px closed', A.h < 560 && B.h < 560, JSON.stringify([A.h, B.h]));
    const Lk = await p.evaluate(() => { const el = document.querySelectorAll('#v-today .slips')[0].children[2]; return { plate: !!el.querySelector('.plate'), count: !!el.querySelector('.count'), ring: !!el.querySelector('.pc-ring') }; });
    T('the sealed pick still shows its plate and countdown, and nothing of the pick', Lk.plate && Lk.count && !Lk.ring, JSON.stringify(Lk));
    const Pr = await p.evaluate(() => { const s = [...document.querySelectorAll('#v-today .slips')].find(x => x.querySelector('.slip.mini')); const el = s && s.querySelector('.slip.mini');
      return el && { pc2: el.classList.contains('pc2'), ring: !!el.querySelector('.pc-ring.on'), stub: !!el.querySelector('.pc-stub'), pick: el.querySelector('.pick').textContent }; });
    T('a Best props card gets the ring too, with no read stub', Pr && Pr.pc2 && Pr.ring && !Pr.stub && /Booker/.test(Pr.pick), JSON.stringify(Pr));
    await p.click('#v-today .slip.pc2 .pc-track'); await p.waitForTimeout(250);
    const toastTxt = await p.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
    T('Track it runs the app\'s own tracker (it asks a signed-out visitor to sign in)', /sign in to track|tracking it/i.test(toastTxt), toastTxt);
    if (process.env.SHOTS) { await p.evaluate(() => document.querySelectorAll('.pc-more').forEach(d => d.open = false)); await (await p.$('#v-today .slips')).screenshot({ path: path.join(process.env.SHOTS, 'pickcard-phone.png') }); }
    T('no errors on the page', !errs.length, errs.join(' | '));
    /* a small phone and a long pick: nothing spills sideways */
    const F2 = JSON.parse(JSON.stringify(FEED)); F2.today.picks[0] = { ...p1, game: 'POR@SA', pick: 'POR +13.5', p: 0.71 };
    const S2 = await open(b, pw.devices['iPhone SE'], F2);
    const O2 = await S2.p.evaluate(() => { const el = document.querySelector('#v-today .slip.pc2'), m = el.querySelector('.slip-main'), pk = el.querySelector('.pick');
      return { over: m.scrollWidth > m.clientWidth + 1, docOver: document.documentElement.scrollWidth > innerWidth + 1, pick: pk.textContent, px: parseFloat(getComputedStyle(pk).fontSize), ringR: el.querySelector('.pc-ring').getBoundingClientRect().right, mainR: m.getBoundingClientRect().right }; });
    T('320px wide, "Trail Blazers +13.5": the pick shrinks to fit, the ring stays inside, no sideways scroll', !O2.over && !O2.docOver && O2.ringR <= O2.mainR && /Trail Blazers/.test(O2.pick) && O2.px >= 30, JSON.stringify(O2));
    if (process.env.SHOTS) await (await S2.p.$('#v-today .slip.pc2')).screenshot({ path: path.join(process.env.SHOTS, 'pickcard-se.png') });
    T('no errors on the small phone either', !S2.errs.length, S2.errs.join(' | '));
    /* the shell */
    const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
    T('card.js ships in the offline shell under a new version; the app imports it once and stays under its budget',
      /'card\.js\?v=[2-9]'/.test(sw) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 100 && (app.match(/from '\.\/card\.js\?v=\d+'/g) || []).length === 1 && +((idx.match(/app\.js\?v=(\d+)/) || [])[1]) >= 97 && +((idx.match(/app\.css\?v=(\d+)/) || [])[1]) >= 74 && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  } finally { await b.close(); }
  console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
