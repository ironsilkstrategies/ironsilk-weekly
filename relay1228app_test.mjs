/* v3.5.133 · Dec 28, 2:58 PM, Chris: "Why is master eval glitching?" The screen: "Evaluating NFL — sport 0 of 0". His relay log: the 2:50 run had
   finished at 2:55:29 with all five sports, and three minutes later the iPhone brought back an old NFL page of that run. Driven here in a real
   browser, page to page, the way the phone walks it: a leftover page goes straight to Today and evaluates nothing; a run the phone slept through
   carries on where it stopped; an old page of a live run never costs another sport its turn; and everything that already worked still does.
   RELAY_ROOT=<another checkout> runs the same walk on that code (main before the fix fails it). */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = process.env.RELAY_ROOT || path.dirname(new URL(import.meta.url).pathname); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + (typeof x === 'string' ? x : JSON.stringify(x)))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const now = Date.now(), MIN = 60e3, day = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(t - 5 * 36e5), D = day(now), V = now - 8 * MIN;
const b = await pw.chromium.launch();

/* one phone: its own storage, every page it opens written down, every word the relay screen shows written down.
   `slow` holds the board back so the page is still working; the evaluation itself is stubbed (this is about the walk, not the picks). */
async function phone(ls, o = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: pw.devices['iPhone 14'].userAgent });
  const P = { ctx, went: [], said: [], evals: [], errs: [] }; await ctx.exposeFunction('__say', t => { P.said.push(t); }); await ctx.exposeFunction('__ran', s => { P.evals.push(s); });
  await ctx.addInitScript(({ ls, o }) => {
    const R = Date, off = () => +(sessionStorage.getItem('__off') || 0); class FD extends R { constructor(...a) { super(...(a.length ? a : [R.now() + off()])); } static now() { return R.now() + off(); } } window.Date = FD;
    window.__NO_GRADELOOP__ = window.__NO_BACKFILL__ = window.__NO_SYNC_LOOP__ = window.__NO_REOPEN__ = window.__NO_FLIP_RELOAD__ = window.__NO_EARLY_HOLD__ = true;
    if (!localStorage.getItem('__seeded')) { localStorage.setItem('__seeded', '1'); for (const k in ls) localStorage.setItem(k, typeof ls[k] === 'string' ? ls[k] : JSON.stringify(ls[k])); }
    new MutationObserver(() => { const e = document.getElementById('chainOv'); const t = e && e.innerText.replace(/\s+/g, ' ').trim(); if (t && t !== window.__last) { window.__last = t; window.__say(t); } }).observe(document, { subtree: true, childList: true, characterData: true });
    document.addEventListener('DOMContentLoaded', () => { if (typeof deskRunSportEval !== 'function') return; const sp = window.__PAGE_SPORT__;
      window.deskRunSportEval = s => { window.__ran(s); return true; };
      const card = () => { if (window.__hold) return; const C = get(TC_KEY, {}) || {}; const X = C.d === today() ? C : { d: today(), by: {} }; X.by = X.by || {}; X.by[sp] = { ts: Date.now(), picks: [], props: [] }; set(TC_KEY, X); };
      window.__hold = !!o.slow && !sessionStorage.getItem('__go'); setInterval(card, 300); });
  }, { ls: { 'd4.setupDone': '"1"', 'd4.sportsoff': ['mlb'], 'd4.reviewFreeze': 'true', ...ls }, o });
  const p = P.p = await ctx.newPage(); p.on('pageerror', e => P.errs.push(e.message)); p.on('dialog', x => x.accept().catch(() => { })); p.on('framenavigated', f => { if (f === p.mainFrame() && /desk\.test/.test(f.url())) P.went.push(f.url().replace('https://desk.test/', '')); });
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'desk.test') return r.abort(); const f = path.join(W, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.routeWebSocket(/.*/, () => { });
  P.open = u => p.goto('https://desk.test/' + u, { waitUntil: 'commit' }); P.get = k => p.evaluate(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, k).catch(() => null);
  P.till = async (f, a, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await p.evaluate(f, a); if (v) return v; } catch (e) { } await new Promise(r => setTimeout(r, 150)); } return null; };
  P.today = ms => P.till(() => { const v = document.getElementById('v-today'), c = document.querySelector('#todayBody .ps-card'); return v && v.classList.contains('on') && c ? c.innerText.replace(/\s+/g, ' ') : null; }, null, ms);
  P.log = async () => (await P.get('d4.relaylog')) || []; P.sports = () => P.went.map(u => /chain=1/.test(u) ? u.split('.')[0] : /evaldone=1/.test(u) ? 'home' : null).filter((x, i, a) => x && x !== a[i - 1]).join(' ');
  P.finished = () => P.till(() => { const r = JSON.parse(localStorage.getItem('d4.evalready') || 'null'); return r && !localStorage.getItem('d4.evalchain') ? r : null; }, null, 45000); return P; }
const RELAY = (sp, v) => `${{ ncaaf: 'cfb' }[sp] || sp}.html?bg=1&eval=1&chain=1&v=${v}`;
const chain = (todo, done, at, x = {}) => ({ ts: now - 30 * MIN, at, d: D, todo, order: ['nba', 'nfl', 'nhl'], done, miss: [], back: 'nba.html', seen: [], tries: { nfl: 1 }, ...x });
const DONE5 = { d: D, ts: now - 3 * MIN, done: ['nba', 'ncaaf', 'nfl', 'ncaab', 'nhl'], miss: [], why: {} }, LOG = [{ t: now - 3 * MIN, pg: 'nba', ev: 'finish', done: 'nba,ncaaf,nfl,ncaab,nhl' }];
const zero = P => P.said.filter(s => /0 of 0/.test(s));

const jobs = {
  async 'his screen: the run was finished, the phone brings back its NFL page'() { const P = await phone({ 'd4.evalready': DONE5, 'd4.relaylog': LOG }); const t = Date.now(); await P.open(RELAY('nfl', V)); const c = await P.today(); const ms = Date.now() - t;
    T('0 of 0 never shows', !zero(P).length, P.said); T('nothing is evaluated', !P.evals.length && !(await P.get('d4.bgeval.nfl')), P.evals);
    T('it lands on Today, on the page the run started from', !!c && /^nba\.html/.test(P.went[P.went.length - 1]), P.went); T('…without the 55-second wait', !!c && ms < 15000, ms + ' ms');
    T('Today says the run itself finished, when, and with what', /leftover evaluation screen from \d+:\d\d [AP]M\. The run itself finished at \d+:\d\d [AP]M with NBA, CFB, NFL, CBB and NHL, so nothing was lost/.test(c || ''), (c || '').slice(0, 260));
    T('…with a button to run it again, and the freeze button still there', /Run it again/i.test(c || '') && /Looks good — freeze & publish/i.test(c || ''), (c || '').slice(-400)); T('the finished run is untouched', JSON.stringify(await P.get('d4.evalready')) === JSON.stringify(DONE5));
    const g = (await P.log()).find(x => x.ev === 'gone'); T('the flight recorder has it: which page, from when, why', !!g && g.sp === 'nfl' && g.from === V && g.why === 'none', g);
    await P.p.evaluate(() => [...document.querySelectorAll('.eval-back button')].find(x => x.textContent === 'OK').click()); await P.p.waitForTimeout(300); T('OK puts the line away', !(await P.p.evaluate(() => document.querySelector('.eval-back')))); T('no page errors', !P.errs.length, P.errs); return P; },
  async 'nothing on file at all'() { const P = await phone({}); await P.open(RELAY('nfl', V)); const c = await P.today(); T('no run on file: Today, with Run the master evaluation, and no 0 of 0', !!c && /▶ Run the master evaluation/i.test(c) && !zero(P).length && !P.evals.length, [c && c.slice(0, 200), P.said]); return P; },
  async 'a frozen day'() { const P = await phone({ 'd4.freeze': { d: D, ts: now - 5 * MIN, why: 'x' }, 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 40 * MIN) }); await P.open(RELAY('nfl', V)); const c = await P.today();
    T('a frozen day: nothing is evaluated, and Today says so', !!c && /already frozen, so there is nothing to redo/.test(c) && !P.evals.length, (c || '').slice(0, 240)); T('…and the freeze is as it was', (await P.get('d4.freeze')).why === 'x'); return P; },
  async 'yesterday\'s run'() { const P = await phone({ 'd4.evalchain': { ...chain(['nfl'], ['nba'], now - 5 * MIN), d: day(now - 864e5) } }); await P.open(RELAY('nfl', V)); const c = await P.today(); T('another day\'s run is never carried on', !!c && /from an earlier day/.test(c) && !P.evals.length, (c || '').slice(0, 240)); return P; },
  async 'the phone slept 40 minutes and closed the page'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 40 * MIN, { seen: [String(V)], nap: String(V) }) }); await P.open(RELAY('nfl', V)); const R = await P.finished();
    T('slept through, page closed: it carries on from NFL, then NHL, then home', P.sports() === 'nfl nhl home', P.sports()); T('…every sport counted, the one before the nap included, none missed', !!R && R.done.join() === 'nba,nfl,nhl' && !R.miss.length, R);
    T('…with a real count on screen', P.said.some(s => /NFL — sport 2 of 3/.test(s)) && !zero(P).length, P.said); T('…and it waits for his OK: no freeze by itself', !(await P.get('d4.freeze'))); return P; },
  async 'the phone slept 40 minutes with the page still open'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 1000, { tries: {} }) }, { slow: 1 }); await P.open(RELAY('nfl', V)); await P.till(() => document.getElementById('chainOv')); await P.p.waitForTimeout(1500);
    await P.p.evaluate(() => { const H = v => Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); H(true); document.dispatchEvent(new Event('visibilitychange')); sessionStorage.setItem('__off', String(40 * 60e3)); H(false); document.dispatchEvent(new Event('visibilitychange')); });
    await P.p.waitForTimeout(2500); T('awake again: still on NFL, not "lost" and not out of time', P.sports() === 'nfl', P.sports()); await P.p.evaluate(() => { sessionStorage.setItem('__go', '1'); window.__hold = false; }); const R = await P.finished();
    T('…and it finishes with nothing missed', !!R && R.done.join() === 'nba,nfl,nhl' && !R.miss.length && P.sports() === 'nfl nhl home', [R, P.sports()]); return P; },
  async 'a page that crashed (not asleep)'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 20e3, { seen: [String(V)] }) }); await P.open(RELAY('nfl', V)); const R = await P.finished();
    T('a crashed page still takes its one retry at the end (as before)', P.sports() === 'nfl nhl nfl home' && !!R && R.done.join() === 'nba,nhl,nfl', [P.sports(), R]); return P; },
  async 'an old page of a run that is still going'() { const P = await phone({ 'd4.evalchain': chain(['nhl'], ['nba', 'nfl'], now - MIN, { seen: [String(V)] }) }); await P.open(RELAY('nfl', V)); const R = await P.finished(); const L = await P.log();
    T('NFL is already done: straight on to NHL, then home', P.sports() === 'nfl nhl home' && !P.evals.includes('nfl'), [P.sports(), P.evals]); T('…and NHL never loses its turn to it', !L.some(x => x.ev === 'miss') && !!R && R.done.join() === 'nba,nfl,nhl', L.filter(x => x.ev === 'miss')); return P; },
  async 'stopped three hours ago'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 180 * MIN) }); await P.open(RELAY('nfl', V)); const c = await P.today();
    T('a run three hours old isn\'t restarted by itself', !!c && !P.evals.length); T('…Today has it: where it stopped, Resume, Finish, or run it again', /stopped at .*NFL — 1 of 3 sports done · last step \d+:\d\d/.test(c || '') && /Resume from .*NFL/i.test(c) && /Finish with what's done/i.test(c) && /Run the master evaluation/i.test(c) && /over an hour ago/.test(c), (c || '').slice(0, 500));
    await P.p.evaluate(() => evalChainResume()); const R = await P.finished(); T('…and Resume finishes it', !!R && R.done.join() === 'nba,nfl,nhl', R); return P; },
  async 'Stop and go to Today'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 1000, { tries: {} }) }, { slow: 1 }); await P.open(RELAY('nfl', V)); await P.till(() => document.getElementById('chainStop')); await P.p.locator('#chainStop').tap(); const c = await P.today();
    T('Stop goes to Today, and the run keeps its place there', !!c && /stopped at .*NFL/.test(c) && /Resume from/i.test(c) && !P.evals.length, (c || '').slice(0, 300)); return P; },
  async 'the phone slept on the last hop home'() { const P = await phone({ 'd4.evalchain': chain([], ['nba', 'nfl', 'nhl'], now - 30 * MIN) }); await P.open('nba.html?evaldone=1&v=' + V); const R = await P.finished(); T('a run that slept on its last step still finishes', !!R && R.done.join() === 'nba,nfl,nhl', R); return P; },
  async 'same, with the review step off'() { const P = await phone({ 'd4.reviewFreeze': 'false', 'd4.evalchain': chain([], ['nba', 'nfl', 'nhl'], now - 30 * MIN) }); await P.open('nba.html?evaldone=1&v=' + V); await P.p.waitForTimeout(4500); await P.p.evaluate(() => tab('today')).catch(() => { }); const c = await P.today();
    T('review off: a late finish is never a freeze by itself, it waits for a tap', !(await P.get('d4.freeze')) && /one step left|Finish it/.test(c || ''), (c || '').slice(0, 300)); return P; },
  async 'an old "loaded" page in the middle of an evaluation'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - MIN) }); await P.open('nba.html?loaddone=1&v=' + V); await P.p.waitForTimeout(3500); const C = await P.get('d4.evalchain'); T('an old "boards loaded" page doesn\'t throw the evaluation\'s place away', !!C && C.todo.join() === 'nfl,nhl', C); return P; },
  async 'a whole run from Today, then its old page again'() { const P = await phone({ 'd4.sportsoff': ['mlb', 'ncaaf', 'ncaab'] }); await P.open('nba.html'); await P.till(() => typeof masterEvalAll === 'function' && typeof tab === 'function' && document.readyState === 'complete'); await P.p.waitForTimeout(1200); await P.p.evaluate(() => { tab('today'); masterEvalAll(); }); const R = await P.finished();
    T('a fresh run walks every sport and comes home', !!R && R.done.slice().sort().join() === 'nba,nfl,nhl' && !R.miss.length && /home$/.test(P.sports()), [R, P.sports()]); T('…with a real count on every page', P.said.filter(s => /Evaluating/.test(s)).length >= 2 && P.said.filter(s => /Evaluating/.test(s)).every(s => /sport [23] of 3/.test(s)), P.said);
    const old = P.went.find(u => /^nfl\.html\?bg=1&eval=1&chain=1/.test(u)); await P.p.waitForTimeout(500); P.evals.length = 0; P.said.length = 0; await P.open(old); const c = await P.today(); T('…its own old NFL page, brought back, goes to Today: that run finished', !!c && /The run itself finished at/.test(c) && !P.evals.length && !zero(P).length, [(c || '').slice(0, 200), P.said]); T('no page errors on the whole walk', !P.errs.length, P.errs); return P; },
  async 'loading every board still works'() { const P = await phone({ 'd4.evalchain': chain(['nfl', 'nhl'], ['nba'], now - 1000, { mode: 'load' }) }); await P.open('nfl.html?bg=1&chain=1&v=' + V); await P.till(() => /loaddone|nba\.html$/.test(location.href) && !localStorage.getItem('d4.evalchain'), null, 40000);
    T('Load all sports walks its boards and comes home, evaluating nothing', P.went.some(u => /nhl\.html\?bg=1&chain=1/.test(u)) && P.went.some(u => /^nba\.html\?loaddone=1/.test(u)) && !P.evals.length && P.said.some(s => /Loading .*NFL — sport 2 of 3/.test(s)), [P.went, P.said]);
    P.said.length = 0; await P.open('nfl.html?bg=1&chain=1&v=' + V); const c = await P.today(); T('…and its leftover page goes to Today too', !!c && /from loading the boards/.test(c) && !zero(P).length, [(c || '').slice(0, 200), P.said]); return P; },
};
const only = process.argv[2], Q = Object.entries(jobs).filter(([n]) => !only || n.includes(only));
await Promise.all([0, 1, 2, 3].map(async () => { for (; Q.length;) { const [n, f] = Q.shift(); try { const P = await f(); await P.ctx.close(); } catch (e) { T(n + ': ran', false, e.message.slice(0, 300)); } } }));
await b.close(); console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
