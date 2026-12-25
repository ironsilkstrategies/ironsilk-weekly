/* public app v149 · Dec 25, 3:45 AM, Chris: "I want to be able to review the days games after they finish… on the public app they just
   disappear after they are over… find a smart and easy way to make that idea work". The Slate's Finals side (desk/review.js), in a real
   browser at phone size: one tap from the Slate, the last 14 days, what cashed, how the picks and every character's calls did, the
   Gamecast and back; what a free account sees; and an old final never standing in for tonight's game. Invented games and scores, the
   repo's own files, no network. SHOTS=dir keeps pictures. */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const rq = createRequire(import.meta.url); let pw; try { pw = rq('playwright'); } catch (e) { pw = rq('/opt/npm-tools/node_modules/playwright'); }
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(typeof x === 'string' ? x : JSON.stringify(x) ?? '').slice(0, 700))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const NOW = Date.parse('2026-12-25T10:10:00Z') /* 4:10 AM Central on the 25th */, T0 = '2026-12-25', Y1 = '2026-12-24', Y2 = '2026-12-23', Y3 = '2026-12-22', at = (d, h) => Date.parse(`${d}T${String(h).padStart(2, '0')}:00:00-06:00`);
const HOOPS = Array.from({ length: 12 }, (_, i) => [`81${i}`, 'ncaab', `AW${i}`, `HM${i}`, 60 + i, 70 + i, at(Y1, 18), `HM${i}`, 4.5, 140.5, 160, -190, `Away ${i}`, `Home ${i}`]);
const FINALS = { v: 1, ts: NOW - 6e5, days: {
  [Y1]: [['601', 'nfl', 'HOU', 'PHI', 17, 13, at(Y1, 19), 'HOU', 6.5, 35.5, -300, 244], ['701', 'nba', 'MIN', 'OKC', 121, 110, at(Y1, 20), 'OKC', 9.5, 231, 340, -440], ...HOOPS],
  [Y2]: [['602', 'nhl', 'NYR', 'BUF', 3, 2, at(Y2, 18), 'BUF', 1.5, 6.5, 120, -140], ['702', 'nba', 'LAL', 'GS', 99, 104, at(Y2, 21), 'GS', 5, 210.5, 170, -200]],
  [Y3]: [['703', 'nba', 'CHI', 'MIA', 90, 100, at(Y3, 18), 'MIA', 4, 200.5, 150, -170]] } };
const ch = (v, name, color, recent) => ({ v, name, color, bio: 'Reads the board.', chip: name[4], record: { w: 10, l: 6, u: 2 }, props: {}, picks: [], best: [], still: [], recent });
const off = (d, sp, game, pick, r, x = {}) => ({ d, sp, game, pick, price: -120, hit: r, ...x });
const HIST = [{ d: Y1, picks: [{ sp: 'nfl', game: 'HOU@PHI', pick: 'HOU ML', price: -300, hit: true }] }, { d: Y2, picks: [{ sp: 'nba', game: 'LAL@GS', pick: 'GS -5', price: -110, hit: null, push: true }, { sp: 'nhl', game: 'NYR@BUF', pick: 'BUF ML', price: -140, hit: false }] }];
const FEED = { v: 4, beta: false, brand: 'TheDesk', generated: NOW, record: { w: 60, l: 40, pu: 0, u: 4, first: '2026-10-06' }, history: HIST, updates: [], cashed: [], unlockMin: 30, today: { d: T0, lockedAt: NOW, unlockMin: 30, props: [], picks: [{ hidden: true, sp: 'nba', start: new Date(at(T0, 19)).toISOString() }] },
  characters: [ch('Judge', 'The Judge', '#f5a524', [off(Y1, 'nfl', 'HOU@PHI', 'HOU ML', true), off(Y1, 'nba', 'MIN@OKC', 'OKC -9.5', false), off(Y2, 'nba', 'LAL@GS', 'Under 210.5', true)]),
    ch('Coach', 'The Coach', '#59cbe8', [off(Y1, 'nfl', 'HOU@PHI', 'C.J. Stroud (HOU) 1+ pass TD', true, { kind: 'prop', gl: 'HOU@PHI', team: 'HOU' })])] };
const CAST = { Judge: { name: 'The Judge', color: '#f5a524' }, Coach: { name: 'The Coach', color: '#59cbe8' }, Dog: { name: 'The Dog', color: '#ff7a1a' } };
const c = (v, pick, price, p) => ({ v, pick, price, p });
const DAY1 = { d: Y1, heavy: -1000, cast: CAST, games: [
  { sp: 'nfl', game: 'HOU@PHI', start: new Date(at(Y1, 19)).toISOString(), day: Y1, picks: [], sc: { Judge: [17, 13], Dog: [10, 31] }, calls: { ml: [c('Judge', 'HOU ML', -300, .7), c('Coach', 'HOU ML', -300, .66), c('Dog', 'PHI ML', 240, .4)], spread: [c('Judge', 'HOU -6.5', -110, .55), c('Dog', 'PHI +6.5', -110, .58)], total: [c('Coach', 'Over 35.5', -110, .54)] } },
  { sp: 'nba', game: 'MIN@OKC', start: new Date(at(Y1, 20)).toISOString(), day: Y1, picks: [], calls: { spread: [c('Judge', 'OKC -9.5', -110, .56), c('Dog', 'MIN +9.5', -110, .57)], total: [c('Coach', 'Under 231', -105, .53)] } }] };
const G = (sp, a, h, t) => ({ k: `${sp}|${a}@${h}`, sp, t, a: { ab: a, name: a, nick: a, w: 5, l: 5 }, h: { ab: h, name: h, nick: h, w: 7, l: 3 }, ln: { fav: h, line: 4.5, tot: 222.5, mlA: 150, mlH: -180 } });
/* tonight: the same two teams again, and one that ends while the app is open */
const SLATE = { v: 1, ts: NOW, tz: 'America/Chicago', ranks: {}, days: [{ d: T0, more: 0, games: [G('nba', 'MIN', 'OKC', at(T0, 19)), G('nba', 'NY', 'BOS', at(T0, 11))] }] };
const CARD = { today: { ...FEED.today, picks: [{ sp: 'nba', game: 'NY@BOS', pick: 'BOS ML', price: -180, p: .66, start: new Date(at(T0, 11)).toISOString(), unlockAt: 0, tier: 'STRONG' }] }, characters: FEED.characters,
  board: { d: T0, heavy: -1000, cast: CAST, games: SLATE.days[0].games.map(g => ({ sp: g.sp, game: `${g.a.ab}@${g.h.ab}`, gl: `${g.a.ab}@${g.h.ab}`, start: new Date(g.t).toISOString(), day: T0, picks: [], calls: { ml: [c('Judge', `${g.h.ab} ML`, -180, .63)] } })) } };
const ev = (id, d, a, as, h, hs, st, det, ls = [[], []]) => ({ id, date: new Date(d).toISOString(), competitions: [{ id, venue: { fullName: 'Test Arena', address: { city: 'Hobart' } }, competitors: [{ homeAway: 'home', id: '2', team: { id: '2', abbreviation: h, shortDisplayName: h }, score: String(hs), linescores: ls[1].map(value => ({ value })) }, { homeAway: 'away', id: '1', team: { id: '1', abbreviation: a, shortDisplayName: a }, score: String(as), linescores: ls[0].map(value => ({ value })) }],
  leaders: [{ name: 'passingYards', shortDisplayName: 'PASS', leaders: [{ displayValue: '14/26, 119 YDS', athlete: { shortName: 'Q. Test' }, team: { id: '2' } }] }], status: { period: 4, clock: 0, type: { state: st, completed: st === 'post', shortDetail: det } } }] });
const b = await pw.chromium.launch(), SH = process.env.SHOTS, allErrs = [];
async function open({ who = 'owner', hash = '#slate', now = NOW, finals = FINALS, day = { [Y1]: DAY1 }, nyb = null } = {}) {
  const live = { nyb }, ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block', timezoneId: 'America/Chicago' }), p = await ctx.newPage(), errs = [], reqs = []; p.on('pageerror', e => { errs.push(String(e.message)); allErrs.push(String(e.message)); });
  await p.clock.install({ time: new Date(now) });
  await p.addInitScript(a => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); localStorage.setItem('tdp.age21', '1'); if (a) localStorage.setItem('tdp.acct', JSON.stringify(a)); } catch (e) { } }, who === 'free' ? null : { token: 'tok', name: 'TheDesk' });
  const ME = { name: 'TheDesk', owner: true, since: now - 9e8, wallet: { bal: 900, bought: 0, w: 1, l: 1, p: 0 }, tickets: [], bets: [], runs: [] };
  await p.route('**/*', rt => { const u = new URL(rt.request().url()), H = { 'access-control-allow-origin': '*' }, J = o => rt.fulfill({ contentType: 'application/json', headers: H, body: JSON.stringify(o) }), N = () => rt.fulfill({ status: 404, headers: H, body: '' }); reqs.push(u.hostname + u.pathname + u.search);
    if (/\/picks\.json$/.test(u.pathname)) return J(FEED); if (/slate\.json$/.test(u.pathname)) return J(SLATE); if (/finals\.json$/.test(u.pathname)) return finals ? J(finals) : N(); if (/(ghost|picks-[\d-]+)\.json$/.test(u.pathname)) return N();
    if (u.hostname === 'site.api.espn.com') { const m = u.pathname.match(/sports\/\w+\/([\w-]+)\/(\w+)/) || [], dt = u.searchParams.get('dates'); if (m[2] !== 'scoreboard') return J({ events: [], articles: [] });
      if (m[1] === 'nfl' && dt === '20261224') return J({ events: [ev('601', at(Y1, 19), 'HOU', 17, 'PHI', 13, 'post', 'Final', [[7, 3, 0, 7], [0, 7, 3, 3]])] });
      if (m[1] === 'nba' && dt === '20261224') return J({ events: [ev('701', at(Y1, 20), 'MIN', 121, 'OKC', 110, 'post', 'Final/OT', [[30, 25, 25, 25, 16], [25, 30, 25, 25, 5]])] });
      if (m[1] === 'nba' && (!dt || dt === '20261225')) return J({ events: [ev('801', at(T0, 19), 'MIN', 0, 'OKC', 0, 'pre', '7:00 PM'), ...(live.nyb ? [live.nyb] : [])] });
      return J({ events: [] }); }
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') { const q = (() => { try { return JSON.parse(rt.request().postData() || '{}'); } catch (e) { return {}; } })();
      if (u.pathname === '/acct/me') return who === 'free' ? rt.fulfill({ status: 401, headers: H, body: '{}' }) : J(ME); if (u.pathname === '/acct/card') return J({ card: CARD, access: { all: true, sp: [] }, last: T0, at: now });
      if (u.pathname === '/acct/day') return J(day[q.d] ? { d: q.d, board: day[q.d], at: 1 } : { d: q.d, none: true, from: Object.keys(day).sort()[0] || '' }); return J({}); }
    if (u.hostname !== 'desk.test') return rt.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return N(); rt.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + hash, { waitUntil: 'load' }); const tick = async (n = 3) => { for (let i = 0; i < n; i++) { await p.waitForTimeout(170); await p.clock.runFor(700); } }; await p.waitForTimeout(700); await tick(4);
  const S = f => p.evaluate(f), txt = s => p.evaluate(q => { const e = document.querySelector('#v-slate ' + q) || document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
  const until = async (f, a) => { for (let i = 0; i < 25 && !(await p.evaluate(f, a)); i++) await tick(1); };   /* a repaint can wait for a quiet thumb */
  const shot = async n => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png'), fullPage: true }).catch(() => { }); } };
  const game = id => p.evaluate(k => { const e = document.querySelector(`#v-slate .rv-g[data-key="rv-${k}"]`); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, id), fin = async () => { await p.click('#v-slate [data-act="slmode"][data-v="fin"]'); await tick(4); }, pick = async d => { await p.click(`#v-slate [data-rv="day"][data-v="${d}"]`); await tick(4); };
  return { ctx, p, errs, reqs, live, tick, S, txt, shot, game, fin, pick, until }; }
/* the browsers below run side by side: each opens its own copy of the app */
const jobs = [
async () => { const X = await open(); /* ── a member, the morning after ── */
  T('the Slate has two sides, and opens on Live & next as before', /Live & next/.test(await X.txt('.rv-sw')) && /Friday’s sheet/i.test(await X.txt('.title')), await X.txt('.title'));
  await X.fin(); await X.until(() => /Final in OT/i.test((document.querySelector('#v-slate') || {}).innerText || '')); await X.shot('1-last-night');
  T('ONE TAP: last night\'s finals, on their own', /last night’s finals/i.test(await X.txt('.title')) && /14 games in the books/.test(await X.txt('.lede')), await X.txt('.lede'));
  T('the report card: the Best 3, the official picks, every call', /Best 3 1–0 \+0\.33u/.test(await X.txt('.rv-tiles')) && /Official picks 2–1/.test(await X.txt('.rv-tiles')) && /Every call 50% 4–4–1/.test(await X.txt('.rv-tiles')), await X.txt('.rv-tiles'));
  const g1 = await X.game('601'); T('a game shows its score and what cashed at the closing line', /17/.test(g1) && /13/.test(g1) && /PHI \+6\.5 by 2\.5/.test(g1) && /Under 35\.5 by 5\.5/.test(g1), g1);
  T('…the desk\'s pick graded on it, and how many calls hit', /✓ HOU ML/.test(g1) && /3 of 6 calls hit/.test(g1), g1);
  T('…and an overtime final says so', /Final in OT/i.test(await X.game('701')), await X.game('701'));
  const mom = await X.txt('.rv-mom'); T('the day in a few lines: who had it, the upset, the score called dead on', /The Dog had the best day/.test(mom) && /Biggest upset: .*(Timberwolves|MIN).* at \+340/.test(mom) && /The Judge called HOU 17–13\. Dead on/.test(mom), mom);
  const order = await X.S(() => [...document.querySelectorAll('#v-slate .rv-list .lg, #v-slate .rv-g')].map(e => (e.dataset.key || e.textContent.trim()).slice(0, 26))); T('twelve college finals nobody had a pick on stay folded, one tap away', /Show 12 more/.test(await X.txt('.rv-list')) && !order.some(x => /rv-81/.test(x)), order);
  await X.p.click('#v-slate .rv-g[data-key="rv-601"] .rv-more'); await X.tick(3); const o = await X.game('601'); await X.shot('2-open');
  T('open a game: the score by quarter, the leaders, the line it closed at', /HOU 7 3 0 7 17/.test(o) && /PHI 0 7 3 3 13/.test(o) && /PASS Q\. Test/.test(o) && /Closed at HOU −6\.5 · O\/U 35\.5/.test(o), o);
  T('…who had it and who didn\'t, the winning side first', /Moneyline ✓ HOU ML −300 won by 4 · 2 characters The Judge 70% The Coach 66% ✗ PHI ML/.test(o) && /Spread ✓ PHI \+6\.5 −110 covered by 2\.5/.test(o) && /Total ✗ Over 35\.5 −110 missed by 5\.5/.test(o), o);
  T('…the prop on it with who liked it, and the closest score calls', /✓ C\.J\. Stroud \(HOU\) 1\+ pass TD −120 The Coach/.test(o) && /The Judge HOU 17–13 🎯 dead on/.test(o), o);
  await X.p.click('#v-slate .rv-g[data-key="rv-601"] .rv-gc'); await X.tick(2); T('its Gamecast is one tap', (await X.S(() => location.hash)) === '#gc=nfl:601', await X.S(() => location.hash));
  await X.p.goBack(); await X.tick(2); T('…and Back lands on the same finals, the game still open', /last night’s finals/i.test(await X.txt('.title')) && /Moneyline/.test(await X.game('601')), await X.txt('.title'));
  await X.p.click('#v-slate .rv-who [data-v="Dog"]'); await X.tick(2); const w = await X.txt('.rv-list'); T('tap a character: only its calls, each graded', /The Dog’s calls/.test(w) && /✗ PHI ML \+240 lost by 4/.test(w) && /✓ MIN \+9\.5 −110 covered by 20\.5/.test(w) && !/HOU −6\.5/.test(w), w);
  await X.p.click('#v-slate .rv-who [data-v=""]'); await X.tick(1);
  /* an old final and tonight's game between the same two teams */
  await X.p.click('#v-slate [data-act="slmode"][data-v=""]'); await X.tick(3); const s = await X.S(() => document.querySelector('#v-slate').innerText.replace(/\s+/g, ' ')); T('NEVER an old final in place of tonight\'s game: the same two teams still read tonight', /MIN|Timberwolves/.test(s) && !/121/.test(s) && !/Final/.test(s.replace(/🏁 Finals/g, '')), s.slice(0, 900));
  T('no page errors along the way', !X.errs.length, X.errs); await X.ctx.close(); },
async () => { const X = await open(); await X.fin(); await X.pick(Y2); /* ── stepping back ── */
  T('step back a day', /Wednesday’s finals/i.test(await X.txt('.title')) && /2 games/.test(await X.txt('.lede')), await X.txt('.title'));
  T('…a push reads as a push, a loss as a loss', /↺ GS −5 −110/.test(await X.game('702')) && /✗ BUF ML/.test(await X.game('602')) && /Best 3 0–1–1 −1\.00u/.test(await X.txt('.rv-tiles')), [await X.game('702'), await X.txt('.rv-tiles')]);
  T('…a day before the calls were kept says so, and still gives the scores and the official picks', /saved from .*Dec 24/.test(await X.txt('.rv-nb')) && /Every call — not saved/.test(await X.txt('.rv-tiles')) && /✓ Under 210\.5/.test(await X.game('702')), await X.txt('.rv-nb'));
  await X.pick(Y3); const d = await X.txt('.rv'); T('a day with no Best 3 play and no picks still shows its finals', /no Best 3 play/.test(d) && /100/.test(d) && /MIA −4 by 6/.test(d), d.slice(0, 500));
  await X.pick(T0); T('today with nothing final: one line and the way to last night', /Nothing is final yet/i.test(await X.txt('.rv')) && /See last night’s finals/.test(await X.txt('.rv')) && !(await X.S(() => document.querySelectorAll('#v-slate .rv-g').length)), await X.txt('.rv'));
  T('no page errors stepping through the days', !X.errs.length, X.errs); await X.ctx.close(); },
async () => { const X = await open({ now: at(T0, 14), nyb: ev('802', at(T0, 11), 'NY', 95, 'BOS', 88, 'post', 'Final', [[20, 25, 25, 25], [22, 22, 22, 22]]) }); /* ── this afternoon, one game over ── */
  const s = await X.S(() => document.querySelector('#v-slate').innerText.replace(/\s+/g, ' ')); T('a game that just ended leaves Live & next, and the switch counts it', /Finals 1/.test(s) && !/Celtics|NY @|Knicks/.test(s.split('Showing')[1] || s.slice(400)), s.slice(0, 700));
  await X.fin(); const g = await X.game('802'); T('…and Finals opens on today, with that game graded from the live card', /today’s finals/i.test(await X.txt('.title')) && /95/.test(g) && /✗ BOS ML/.test(g) && /0 of 1 calls hit/.test(g), [await X.txt('.title'), g]);
  await X.shot('3-today'); T('no page errors with a game ending', !X.errs.length, X.errs); await X.ctx.close(); },
async () => { const X = await open({ who: 'free' }); await X.fin(); await X.shot('4-free'); /* ── a free account ── */
  const t = await X.txt('.rv-tiles'), all = await X.txt('.rv'); T('free: scores, the Best 3 and the official picks, as the public page already shows them', /Best 3 1–0/.test(t) && /Official picks 2–1/.test(t) && /17/.test(await X.game('601')), t);
  T('…every character\'s calls stay with members, and it never asks the server for them', /Every call 🔒 Members/.test(t) && !/calls hit/.test(all) && !X.reqs.some(r => /acct\/day/.test(r)), t);
  await X.p.click('#v-slate .rv-g[data-key="rv-601"] .rv-more'); await X.tick(3); const o = await X.game('601'); T('…an open game shows the box score and says what members see', /HOU 7 3 0 7 17/.test(o) && /Members see every character’s call/.test(o) && !/PHI ML|The Dog|70%/.test(o), o);
  T('no page errors for a free account', !X.errs.length, X.errs); await X.ctx.close(); },
async () => { const X = await open({ finals: null, hash: '#finals' }); /* ── before the hourly job has written its file, and the direct door ── */
  T('#finals opens it straight, and with no finals.json yet the scoreboard fills last night in', /last night’s finals/i.test(await X.txt('.title')) && /17/.test(await X.game('601')) && /✓ HOU ML/.test(await X.game('601')), [await X.txt('.title'), await X.txt('.lede')]);
  const r = await X.S(async () => { const m = await import('./review.js?v=2'), g = { sp: 'nba', a: 'MIA', h: 'CHI' }, q = (p, a, h) => { const x = m.gradeAt(g, p, a, h); return x && x.r + x.by; }; return [q('CHI -4', 100, 104), q('CHI −3.5', 100, 104), q('MIA +3.5', 100, 104), q('MIA ML', 100, 104), q('Under 204', 100, 104), q('Over 203.5', 100, 104), q('CHI ML', 100, null), q('DEN ML', 100, 104), q('J. Butler 20+ pts', 100, 104)]; });
  T('the grading: covers, pushes, both minus signs, and no guess at a pick it can\'t read', JSON.stringify(r) === JSON.stringify(['p0', 'w0.5', 'l0.5', 'l4', 'p0', 'w0.5', null, null, null]), r);
  await X.p.click('#v-slate [data-act="slmode"][data-v=""]'); await X.p.click('[data-act="rooms"]'); await X.tick(3); const rm = await X.S(() => { const e = document.querySelector('.rm-grid [data-go="finals"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }); await X.p.click('.rm-grid [data-go="finals"]'); await X.tick(3); T('Rooms has a Finals door, and it opens them', /Finals/.test(rm) && /last night’s finals/i.test(await X.txt('.title')), [rm, await X.txt('.title')]);
  T('no page errors by the direct door', !X.errs.length, X.errs); await X.ctx.close(); }];
try { await Promise.all(jobs.slice(0, 3).map(f => f())); await Promise.all(jobs.slice(3).map(f => f())); } catch (e) { fail++; console.log('FAIL threw: ' + (e && e.stack || e)); }
{ const rd = f => fs.readFileSync(path.join(W, f), 'utf8'), APP = rd('desk/app.js'), IDX = rd('desk/index.html'), SW = rd('desk/sw.js');
  T('app.js stays under its 460,000-byte budget (Finals loads on its first tap)', Buffer.byteLength(APP) < 460000 && /import\('\.\/review\.js\?v=\d+'\)/.test(APP) && !/^import .*review/m.test(APP), Buffer.byteLength(APP));
  T('the offline shell carries the new files', /'review\.js\?v=\d+', 'review\.css\?v=1'/.test(SW) && (v => APP.includes(`./review.js?v=${v}'`))((SW.match(/'review\.js\?v=(\d+)'/) || [])[1]) && /review\.css\?v=1/.test(rd('desk/review.js')));
  T('nothing a member or a guest reads names a tool behind it', !/claude|anthropic|openai|gpt/i.test(rd('desk/review.js') + rd('desk/review.css')));
  T('the page, the shell and app.js agree on versions', (v => v && SW.includes(`app.js?v=${v}`))((IDX.match(/app\.js\?v=(\d+)/) || [])[1]) && (v => v && SW.includes(`app.css?v=${v}`))((IDX.match(/app\.css\?v=(\d+)/) || [])[1])); }
await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
