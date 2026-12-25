/* public app v144 · Dec 24, 7:54 PM, Chris: "make it where we can access the gamecast anywhere we can see a score on the public app….
   (Basketball)". Every place a score shows opens that game's Gamecast (desk/gcgo.js), basketball included, and Back lands on the same
   spot. Real browser at phone size, the repo's files, invented ESPN data in ESPN's shapes, no network. SHOTS=dir keeps pictures. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(typeof x === 'string' ? x : JSON.stringify(x) || '').slice(0, 700))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const now = Date.now(), iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', D = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(now)), YMD = D.replace(/-/g, '');
const START = iso(now - 36e5), LATER = iso(now + 3 * 36e5);
/* sp: [id, away, score, home, score, state, clock, period, seconds left, colors, team ids] */
const GAMES = { ncaaf: [['501', 'WYO', 34, 'TULN', 26, 'post', 'Final', 4, 0, '492f24', '006747', '2751', '2655'], ['502', 'SDSU', 25, 'UNLV', 26, 'in', 'Halftime', 2, 0, 'a6192e', 'b10202', '21', '2439']],
  nfl: [['601', 'HOU', 7, 'PHI', 0, 'in', '15:00 - 2nd', 2, 900, '00143f', '06424d', '34', '21']],
  nba: [['701', 'MIN', 61, 'OKC', 66, 'in', '4:12 - 3rd', 3, 252, '266092', 'ef3b24', '16', '25'], ['702', 'LAL', 108, 'GS', 112, 'post', 'Final', 4, 0, '552583', 'fdb927', '13', '9'], ['703', 'NY', 0, 'BOS', 0, 'pre', '9:30 PM', 0, 0, '1d428a', '008348', '18', '2']],
  ncaab: [['801', 'KENT', 40, 'DUKE', 52, 'in', '10:01 - 2nd', 2, 601, '003976', '00539b', '2309', '150']],
  nhl: [['901', 'NYR', 1, 'BUF', 3, 'in', '5:00 - 2nd', 2, 300, '0038a8', '003087', '13', '2']],
  mlb: [['951', 'NYY', 2, 'KC', 3, 'in', 'Top 5th', 5, 0, '132448', '004687', '10', '7'], ['', 'SEA', 4, 'TEX', 1, 'in', 'Top 6th', 6, 0, '005c5c', '003278', '12', '13']] };
const byId = {}; for (const [sp, L] of Object.entries(GAMES)) for (const g of L) if (g[0]) byId[g[0]] = [sp, g];
const board = sp => ({ events: (GAMES[sp] || []).map(([id, a, as, h, hs, st, det, per, clk]) => ({ id: id || undefined, competitions: [{ competitors: [{ homeAway: 'away', team: { abbreviation: a }, score: String(as) }, { homeAway: 'home', team: { abbreviation: h }, score: String(hs) }], status: { type: { state: st, completed: st === 'post', shortDetail: det }, period: per, clock: clk } }] })) });
const SPOT = [[24, 3], [47, 6], [28, 22], [6, 18], [25, 27], [40, 9], [22, 14], [3, 5]], WHO = ['Anthony Edwards', 'Shai Gilgeous-Alexander', 'Julius Randle', 'Chet Holmgren'];
function summary(id) { const [sp, [, a, as, h, hs, st, det, per, , ca, ch, ia, ih]] = byId[id];
  const o = { header: { competitions: [{ date: START, status: { period: per, type: { state: st, completed: st === 'post', shortDetail: det } }, competitors: [{ homeAway: 'away', score: String(as), team: { id: ia, abbreviation: a, shortDisplayName: a, color: ca, alternateColor: 'ffffff' } }, { homeAway: 'home', score: String(hs), team: { id: ih, abbreviation: h, shortDisplayName: h, color: ch, alternateColor: 'cccccc' } }] }] }, winprobability: [{ homeWinPercentage: 0.55 }] };
  if (sp === 'nba' || sp === 'ncaab') o.plays = SPOT.map(([x, y], i) => ({ id: id + i, shootingPlay: true, scoringPlay: i % 3 !== 1, scoreValue: i % 3 !== 1 ? 2 : 0, coordinate: { x, y }, team: { id: i % 2 ? ih : ia }, text: `${WHO[i % 4]} ${i % 3 !== 1 ? 'makes' : 'misses'} ${y}-foot jumper`, period: { number: Math.min(per, 1 + (i >> 2)) }, clock: { displayValue: `${9 - i}:00` }, awayScore: as - 8 + 2 * [0, 2, 4, 6].filter(n => n <= i && n % 3 !== 1).length, homeScore: hs - 8 + 2 * [1, 3, 5, 7].filter(n => n <= i && n % 3 !== 1).length, type: { text: 'Jump Shot' } }));
  if (sp === 'nhl') o.plays = [[57, 1, 'Goal', ih], [-44, 6, 'Shot', ia], [65, -25, 'Shot', ih], [-70, 10, 'Missed', ia], [66, 4, 'Goal', ih]].map(([x, y, ty, tm], i) => ({ id: id + i, type: { text: ty }, team: { id: tm }, coordinate: { x, y }, period: { number: 1 }, clock: { displayValue: `${i + 3}:00` }, text: `Skater ${i} ${ty}`, scoringPlay: ty === 'Goal' }));
  if (sp === 'mlb') o.plays = [{ id: id + '1', text: 'Witt Jr. doubled to left.', team: { id: ih }, period: { number: 5 }, type: { text: 'Play' } }];
  if (sp === 'nfl' || sp === 'ncaaf') { const pl = (n, ty, tx, y0, y1, yd, d) => ({ id: id + n, type: { text: ty }, text: tx, start: { yardLine: y0, team: { id: ia }, shortDownDistanceText: d }, end: { yardLine: y1, down: 2, distance: 4, team: { id: ia } }, statYardage: yd, period: { number: 2 }, clock: { displayValue: '0:' + (40 - n * 8) }, awayScore: as, homeScore: hs });
    o.drives = { previous: [], current: { id: id + 'd', team: { id: ia }, description: '3 plays, 31 yards, 0:40', plays: [pl(1, 'Rush', `${a} rush middle for 5 yards`, 75, 70, 5, '1st & 10'), pl(2, 'Pass Reception', 'QB pass deep right to WR for 20 yards', 70, 50, 20, '2nd & 5'), pl(3, 'Rush', `${a} rush left for 6 yards`, 50, 44, 6, '1st & 10')] } }; }
  return o; }
const leg = (sp, game, pick, st = 'open', x = {}) => ({ sp, game, pick, price: -120, start: START, day: D, st, p: 0.6, q: 0.6, detail: null, prog: null, ...x });
const P = (sp, game, pick, x = {}) => ({ sp, game, pick, price: -130, p: 0.68, start: START, unlockAt: now - 5e6, tier: 'STRONG', calls: null, ...x });
const cp = (v, name, picks, x = {}) => ({ v, name, color: '#f5a524', bio: 'Reads the board.', chip: name[0], record: { w: 10, l: 6, u: 2 }, props: {}, picks, best: [], still: [], ...x });
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: now, record: { w: 60, l: 40, pu: 0, u: 4, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: now - 6e6, unlockMin: 30, props: [], picks: [P('nba', 'MIN@OKC', 'OKC -4.5'), P('ncaab', 'KENT@DUKE', 'Over 140.5'), P('nba', 'LAL@GS', 'GS ML')] },
  founder: { rec: {}, tix: [{ id: 'ls1', name: 'LongShot', date: D, dec: 20.85, p0: 0.048, res: 'live', legs: [leg('ncaaf', 'WYO@TULN', 'WYO ML', 'hit'), leg('ncaaf', 'WYO@TULN', 'Over 43.5', 'hit'), leg('ncaaf', 'SDSU@UNLV', 'UNLV ML'), leg('nfl', 'HOU@PHI', 'HOU -4.5'), leg('nba', 'MIN@OKC', 'OKC ML'), leg('nba', 'NY@BOS', 'BOS ML', 'open', { start: LATER })] }] },
  vip: { top10: [P('ncaab', 'KENT@DUKE', 'DUKE -6.5'), P('nhl', 'NYR@BUF', 'BUF ML')], banker: { price: '+260', p: 0.3, legs: [P('nba', 'MIN@OKC', 'Over 224.5'), P('mlb', 'NYY@KC', 'KC ML')] }, props: [] },
  characters: [cp('Judge', 'The Judge', [P('nba', 'MIN@OKC', 'MIN +4.5'), P('mlb', 'SEA@TEX', 'SEA ML'), P('nba', 'NY@BOS', 'BOS ML', { start: LATER })])],
  board: { d: D, heavy: -500, cast: { Judge: { name: 'The Judge', color: '#f5a524' } }, games: [
    { sp: 'nba', game: 'MIN@OKC', gl: 'MIN@OKC', start: START, day: D, st: 'in', picks: [{ m: 'spread', sd: 'home', pick: 'OKC -4.5', price: -110, p: 0.6, tier: 'supreme', unan: false, off: true, by: ['Judge'] }], calls: {} },
    { sp: 'ncaaf', game: 'SDSU@UNLV', gl: 'SDSU@UNLV', start: START, day: D, st: 'in', picks: [{ m: 'spread', sd: 'home', pick: 'UNLV -3', price: -117, p: 0.65, tier: 'strong', unan: false, off: true, by: ['Judge'] }, { m: 'ml', sd: 'home', pick: 'UNLV ML', price: -210, p: 0.68, tier: 'value', unan: false, off: false, by: ['Judge'] }], calls: {} }] } };
const G = (sp, a, h, t) => ({ k: `${sp}|${a}@${h}`, sp, t, a: { ab: a, name: a, nick: a, w: 5, l: 5 }, h: { ab: h, name: h, nick: h, w: 7, l: 3 }, ln: null });
const SLATE = { v: 1, ts: now, tz: 'America/Chicago', ranks: {}, days: [{ d: D, more: 0, games: Object.entries(GAMES).flatMap(([sp, L]) => L.map(g => G(sp, g[1], g[3], g[5] === 'pre' ? now + 3 * 36e5 : now - 36e5))) }] };
const ME = { name: 'Puck Head', since: now - 9e8, wallet: { bal: 900, bought: 0, w: 1, l: 1, p: 0 },
  tickets: [{ id: 't1', ts: now - 7e6, title: 'Hoops double', stake: 5, odds: 300, legs: [{ src: 'pick', ref: 'x', sp: 'nba', game: 'MIN@OKC', pick: 'OKC ML', price: -150, start: START, res: null }, { src: 'own', ref: 'm:DUKE -6.5', sp: 'ncaab', game: 'KENT@DUKE', pick: 'Duke -6.5', price: -110, start: START, res: null }] }],
  bets: [{ id: 'b1', ts: now - 6e6, stake: 50, dec: 3.2, status: 'open', mode: 'parlay', legs: [{ sp: 'nba', game: 'MIN@OKC', pick: 'Over 224.5', price: -110, t: now - 36e5, res: null }, { sp: 'nhl', game: 'NYR@BUF', pick: 'BUF ML', price: -140, t: now - 36e5, res: null }] }] };
module.exports = { byId, summary, board, FEED, SLATE, ME };
(async () => {
  const b = await pw.chromium.launch(), SH = process.env.SHOTS, dev = pw.devices['iPhone 14'];
  const open = async (hash, who = true, touch = true) => { const ctx = await b.newContext({ ...dev, serviceWorkers: 'block', hasTouch: touch }); const p = await ctx.newPage(), errs = [], saves = []; p.on('pageerror', e => errs.push(String(e.message)));
    await p.addInitScript(a => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); localStorage.setItem('tdp.bf', JSON.stringify({ win: 'all' })); if (a) localStorage.setItem('tdp.acct', JSON.stringify(a)); } catch (e) { } }, who ? { token: 'tok', name: ME.name } : null);
    await p.route('**/*', rt => { const u = new URL(rt.request().url()), J = o => rt.fulfill({ contentType: 'application/json', body: JSON.stringify(o) });
      if (/picks\.json$/.test(u.pathname)) return J(FEED); if (/slate\.json$/.test(u.pathname)) return J(SLATE); if (/ghost\.json$/.test(u.pathname)) return rt.fulfill({ status: 404, body: '' });
      if (u.hostname === 'site.api.espn.com') { const m = u.pathname.match(/sports\/\w+\/([\w-]+)\/(\w+)/) || [], sp = { nfl: 'nfl', 'college-football': 'ncaaf', nba: 'nba', 'mens-college-basketball': 'ncaab', nhl: 'nhl', mlb: 'mlb' }[m[1]];
        if (m[2] === 'summary') { const e = u.searchParams.get('event'); return byId[e] ? J(summary(e)) : rt.fulfill({ status: 404, body: '' }); }
        return J(m[2] === 'scoreboard' && u.searchParams.get('dates') === YMD ? board(sp) : { events: [], articles: [] }); }
      if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') { if (u.pathname === '/acct/me') return J(ME); if (u.pathname === '/acct/save') { const t = JSON.parse(rt.request().postData()).ticket; saves.push(t); return J({ ticket: t }); } return J({ rows: [], n: 0, messages: [] }); }
      if (u.hostname !== 'desk.test') return rt.abort();
      let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return rt.fulfill({ status: 404, body: '' });
      rt.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await p.goto('https://desk.test/desk/' + hash, { waitUntil: 'load' }); await p.waitForTimeout(2600); return { ctx, p, errs, saves }; };
  const links = (p, sel) => p.$$eval(sel + ' .gcgo', L => L.map(e => [e.dataset.go, e.textContent.replace(/\s+/g, ' ').trim(), e.dataset.pk || '']));
  const room = p => p.evaluate(() => { const v = document.querySelector('#v-gc'), t = s => ((v.querySelector(s) || {}).innerText || '').replace(/\s+/g, ' ').trim(); return { hash: location.hash, on: !v.hidden, bug: t('.gc-bug'), back: t('.gc-back'), court: !!v.querySelector('svg.a3-court'), rink: !!v.querySelector('svg.a3-rink'), field: !!v.querySelector('svg.f3'), text: v.innerText.slice(0, 900),
    strip: [...v.querySelectorAll('.gc3-g')].map(b => b.innerText.replace(/\s+/g, ' ').trim() + (b.classList.contains('tk') ? ' [tk]' : '') + (b.classList.contains('on') ? '*' : '')), picks: [...v.querySelectorAll('.gc3-pk')].map(b => b.innerText.replace(/\s+/g, ' ').trim()) }; });
  const tap = async (p, loc) => { await loc.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(150); const pos = await loc.evaluate(e => ({ y: scrollY, top: e.getBoundingClientRect().top })); await loc.click(); await p.waitForTimeout(1100); return pos; };
  const back = async p => { await p.click('[data-gc="back"]'); await p.waitForTimeout(700); };
  const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png'), animations: 'disabled', timeout: 15e3 }).catch(e => console.log('no picture: ' + n)); } };
  const errs = [];
  try {
    let { ctx, p, errs: E, saves } = await open('#today');
    /* ── the LongShot from his screenshot ── */
    await p.evaluate(() => { const d = document.querySelector('#v-today .fl-fold'); if (d) d.open = true; }); await p.waitForTimeout(200);
    let L = await links(p, '#v-today .founder');
    T('LongShot on Today: every leg whose game has started opens its game (football, NFL and the NBA leg), the one still to come opens nothing', L.map(x => x[0]).join() === 'gc=ncaaf:501,gc=ncaaf:501,gc=ncaaf:502,gc=nfl:601,gc=nba:701', L);
    await p.locator('#v-today .founder').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await p.waitForTimeout(100); await shot(p, '1-longshot');
    let pos = await tap(p, p.locator('#v-today .founder .fl', { hasText: 'Thunder' }).or(p.locator('#v-today .founder .fl', { hasText: 'OKC' })).first().locator('.fl-g').first()), R = await room(p);
    T('BASKETBALL: tap the NBA leg (its matchup line, not only the score) and the 3D court opens on that game', R.hash === '#gc=nba:701' && R.on && R.court && /MIN 61/.test(R.bug) && /OKC 66/.test(R.bug), R);
    T('…Back says where you came from', R.back === '← Back to Today', R.back);
    T('…the ticket’s other games come first across the top, whatever the sport, then today’s other NBA games', /\[tk\]/.test(R.strip[0]) && R.strip.filter(x => /\[tk\]/.test(x)).length === 4 && R.strip.some(x => /SDSU 25.*UNLV.*\[tk\]/.test(x)) && R.strip.some(x => /LAL 108.*GS$/.test(x)), R.strip);
    T('…the leg you tapped is tracked live on the court, marked as this ticket’s, ahead of the desk’s own pick', /^OKC ML 🎟 This ticket Up 5/.test(R.picks[0]) && R.picks.some(x => /^OKC -4\.5 The Judge/.test(x)), R.picks);
    await shot(p, '2-court');
    await p.locator('#v-gc .gc3-g', { hasText: 'UNLV' }).click(); await p.waitForTimeout(900); R = await room(p);
    T('hop to the ticket’s football game from the strip: the field, with this ticket’s UNLV ML first', R.hash === '#gc=ncaaf:502' && R.field && /^UNLV ML 🎟 This ticket, The Judge Up 1/.test(R.picks[0]) && R.picks.some(x => /UNLV -3/.test(x)), R);
    await shot(p, '3-field');
    await back(p); let y = await p.evaluate(() => ({ h: location.hash, y: scrollY, open: document.querySelector('#v-today .fl-fold').open, top: [...document.querySelectorAll('#v-today .founder .fl')].find(f => /BOS|Celtics/.test(f.innerText) === false && /MIN 61/.test(f.innerText)).querySelector('.fl-g').getBoundingClientRect().top }));
    T('Back lands on the same spot of Today, the ticket still open', y.h === '#today' && y.open && pos.y > 200 && Math.abs(y.top - pos.top) < 30, [pos, y]);
    await p.locator('#v-today .founder [data-act="tail"]').click(); await p.waitForTimeout(500);
    T('“Tail this” still tails the ticket (it saves, or asks), and doesn’t open a game', !/gc=/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
    await p.evaluate(() => { document.querySelectorAll('.sheet-bg').forEach(x => x.click()); }); await p.goto('https://desk.test/desk/#today'); await p.reload(); await p.waitForTimeout(2400);
    /* ── the Best 3 cards, the VIP lists, the ticker ── */
    L = await p.$$eval('#v-today .pc2 .score.gcgo', X => X.map(e => [e.dataset.go, e.textContent]));
    T('Best 3 cards: the live score and the final both open their game', L.map(x => x[0]).sort().join() === 'gc=nba:701,gc=nba:702,gc=ncaab:801', L);
    await tap(p, p.locator('#v-today .pc2 .score[data-go="gc=ncaab:801"]')); R = await room(p);
    T('college basketball opens on the court too; a single pick brings no ticket along', R.hash === '#gc=ncaab:801' && R.court && !R.strip.some(x => /tk/.test(x)) && !R.picks.some(x => /ticket/.test(x)), R); await back(p);
    L = await links(p, '#v-today .vsec .tix');
    T('VIP lists on Today (the Top 10, the Banker, the colored picks): each score opens its game', ['gc=ncaab:801', 'gc=nhl:901', 'gc=nba:701', 'gc=mlb:951', 'gc=ncaaf:502'].every(k => L.some(x => x[0] === k)), L);
    await tap(p, p.locator('#v-today .tix .gcgo[data-go="gc=nhl:901"]').first()); R = await room(p); T('hockey: the rink', R.hash === '#gc=nhl:901' && R.rink, R); await back(p);
    await tap(p, p.locator('#v-today .tix .gcgo[data-go="gc=mlb:951"]').first()); R = await room(p); T('baseball has no 3D park yet: the score, a plain word about it and the play-by-play, not a dead end', R.hash === '#gc=mlb:951' && /No live map for this sport/i.test(R.text) && /Witt Jr\. doubled/.test(R.text) && /NYY/.test(R.bug), R); await back(p);
    T('Live box on Today: its scores are ways in', (await links(p, '#v-today .wbox')).length > 0, await links(p, '#v-today .wbox'));
    /* ── the LongShots tab, Cast, Props, Slate, Live ── */
    await p.goto('https://desk.test/desk/#longshots'); await p.waitForTimeout(900); T('LongShots tab: same legs, same taps', (await links(p, '#v-longshots')).length === 5, await links(p, '#v-longshots'));
    await p.evaluate(() => localStorage.setItem('tdp.castpick', '"Judge"')); await p.goto('https://desk.test/desk/#cast'); await p.reload(); await p.waitForTimeout(2400); L = await links(p, '#v-cast');
    T('Cast: a character’s picks open their games', L.some(x => x[0] === 'gc=nba:701'), L);
    const dead = await p.evaluate(() => { const x = [...document.querySelectorAll('#v-cast .lv-on')].find(e => /SEA/.test(e.textContent)); return x && [x.textContent, x.className, x.hasAttribute('data-go'), getComputedStyle(x.closest('.leg')).cursor]; });
    T('a score ESPN gives no game id for stays plain text: no 📺, no pointer, nothing to tap', !!dead && dead[1] === 'lv-on' && !dead[2] && dead[3] !== 'pointer', dead);
    await p.goto('https://desk.test/desk/#slate'); await p.waitForTimeout(1200); T('Slate: the Gamecast button on every started game is still there, and the row still opens', (await p.locator('#v-slate .g-gc:not(.g3p)').count()) === 8 && await (async () => { await p.locator('#v-slate .game button[data-act="game"]').first().click(); await p.waitForTimeout(300); return (await p.locator('#v-slate .g-open').count()) === 1 && /#slate/.test(p.url()); })(), await p.locator('#v-slate .g-gc').count());
    /* ── my tickets and the Sweat Board ── */
    await p.goto('https://desk.test/desk/#tix'); await p.reload(); await p.waitForTimeout(2600); L = await links(p, '#tixList');
    T('My tickets: a ticket you track now shows each leg’s score, and it opens the game; D$ bets too', L.filter(x => x[0] === 'gc=nba:701').length === 2 && L.some(x => x[0] === 'gc=ncaab:801' && x[2] === 'DUKE -6.5') && L.some(x => x[0] === 'gc=nhl:901'), L);
    await shot(p, '4-tickets'); const n0 = saves.length;
    await p.locator('#tixList .mytk [data-act="tkmark"][data-v="hit"]').first().click(); await p.waitForTimeout(500);
    T('✓ Hit on a tracked leg still marks the leg and stays on My tickets', saves.length === n0 + 1 && /#tix$/.test(p.url()), [saves.length, p.url()]);
    await p.goto('https://desk.test/desk/#sweat'); await p.waitForTimeout(2200); L = await links(p, '#v-sweat');
    T('Sweat Board: every lane’s score opens its game', L.length >= 3 && L.some(x => x[0] === 'gc=nba:701') && L.some(x => x[0] === 'gc=nhl:901'), L); await shot(p, '5-sweat');
    await tap(p, p.locator('#v-sweat .sw-lane .sw-pk').first()); R = await room(p); T('…tap the lane anywhere, and Back reads “the Sweat Board”', /^#gc=/.test(R.hash) && R.back === '← Back to the Sweat Board', R); await back(p);
    T('…and it goes back there', /#sweat$/.test(p.url()));
    /* ── keys, and leaving by the dock ── */
    await p.goto('https://desk.test/desk/#today'); await p.waitForTimeout(900);
    await p.locator('#v-today .pc2 .score.gcgo').first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(900); T('a keyboard opens it too (Enter)', /#gc=/.test(p.url()), p.url());
    await p.locator('.tabs [data-go="slate"]').click(); await p.waitForTimeout(700); T('leave by the dock: a fresh page starts at the top', /#slate$/.test(p.url()) && (await p.evaluate(() => scrollY)) === 0);
    await p.goto('https://desk.test/desk/#live'); await p.waitForTimeout(1500); await shot(p, '6-live');
    T('no sideways scroll, no page errors', (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) && E.length === 0, E); await ctx.close();
    /* ── ESPN down: the room says so and tries again ── */
    ({ ctx, p, errs: E } = await open('#today', false)); await p.route('**/summary?**', r => r.abort()); await tap(p, p.locator('#v-today .pc2 .score.gcgo').first()); R = await room(p);
    T('ESPN not answering: the room says so, with Try again and the way back', /live data didn’t load/i.test(R.text) && /Try again/.test(R.text) && R.back === '← Back to Today', R); await ctx.close();
  } catch (e) { T('test ran', false, String((e && e.stack) || e).slice(0, 900)); }
  const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8');
  T('app.js is back under its budget with room to spare, and gcgo.js is in the offline shell', Buffer.byteLength(app) < 459500 && /'gcgo\.js\?v=\d+'/.test(sw), Buffer.byteLength(app));
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
