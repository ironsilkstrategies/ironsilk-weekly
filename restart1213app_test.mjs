/* v130 · Dec 13, 7:23 PM, Chris: the public app "kept restarting" on a friend's phone, signed in to the friend's account. The app has no
   code that reloads itself, so desk/guard.js catches the phone closing and reopening the page, keeps a list on the phone, and after two
   inside 5 minutes turns on light mode for 30 minutes. member.js stops copying a full-access members' card twice on every refresh. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const W = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url); const { JSDOM } = require('jsdom');
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const G = fs.readFileSync(path.join(W, 'desk/guard.js'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
function boot(pre = {}, url = 'https://ironsilkweekly.com/desk/#slate') {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; Object.entries(pre).forEach(([k, v]) => w.localStorage.setItem(k, JSON.stringify(v))); w.eval(G); return w; }
const rd = (w, k) => JSON.parse(w.localStorage.getItem(k));
const now = Date.now();
{ const w = boot(); const hb = rd(w, 'tdp.hb'), me = hb[w.TDP_GUARD.id];
  T('a first open counts no restart and notes this page alive, on its screen', w.TDP_GUARD.restarts.length === 0 && me && me.clean === 0 && me.tab === 'slate' && !w.document.documentElement.classList.contains('lite'), JSON.stringify(hb));
  T('no restarts: the footer line is empty', w.tdpRestartLine() === '');
  w.dispatchEvent(new w.Event('pagehide')); T('leaving or reloading notes a clean exit', rd(w, 'tdp.hb')[w.TDP_GUARD.id].clean === 1); w.close(); }
{ const w = boot({ 'tdp.hb': { a1: { s: now - 95e3, t: now - 5e3, tab: 'today', b: '1', clean: 0 } } }), R = w.TDP_GUARD.restarts;
  T('a page that stopped noting without leaving was closed by the phone: one restart, its screen and how long it was open', R.length === 1 && R[0].tab === 'today' && R[0].up === 90 && rd(w, 'tdp.restarts').length === 1, JSON.stringify(R));
  T('one restart alone leaves the effects on', !w.TDP_GUARD.lite && !w.document.documentElement.classList.contains('lite'));
  T('the footer line says what happened', /closed and reopened the app 1 time this week \(last at .+ on today, after 90 s\)/.test(w.tdpRestartLine()), w.tdpRestartLine());
  T('the dead page leaves the list of open pages', !rd(w, 'tdp.hb').a1); w.close(); }
{ const w = boot({ 'tdp.hb': { a1: { s: now - 30e3, t: now - 4e3, tab: 'cast', clean: 0 } }, 'tdp.restarts': [{ ts: now - 70e3, tab: 'cast', up: 20, b: '1' }] });
  await sleep(30); const L = rd(w, 'tdp.lite');
  T('two restarts inside 5 minutes: light mode on for 30 minutes', w.TDP_GUARD.lite && w.document.documentElement.classList.contains('lite') && L && Math.abs(L.until - (now + 30 * 60e3)) < 5e3, JSON.stringify(L));
  T('a note tells the member why, and that picks and the account work as usual', /light mode is on for 30 minutes/.test((w.document.getElementById('tdp-lite') || {}).textContent || '') && /Picks, scores and your account/.test(w.document.getElementById('tdp-lite').textContent));
  T('the footer says light mode is on and until when', /Light mode is on until .+: effects are off/.test(w.tdpRestartLine()), w.tdpRestartLine()); w.close(); }
{ const w = boot({ 'tdp.lite': { until: now + 10 * 60e3, at: now - 20 * 60e3 } });
  T('light mode stays on for the rest of its 30 minutes, with no new note', w.TDP_GUARD.lite && w.document.documentElement.classList.contains('lite') && !w.document.getElementById('tdp-lite')); w.close(); }
{ const w = boot({ 'tdp.lite': { until: now - 1e3, at: now - 31 * 60e3 } });
  T('and ends after it', !w.TDP_GUARD.lite && !w.document.documentElement.classList.contains('lite')); w.close(); }
{ const w = boot({}, 'https://ironsilkweekly.com/desk/?lite=1#today'); T('?lite=1 turns light mode on by hand', w.TDP_GUARD.lite && w.document.documentElement.classList.contains('lite')); w.close(); }
{ const w = boot({ 'tdp.hb': { a1: { s: now - 9e4, t: now - 6e3, tab: 'today', clean: 1 }, a2: { s: now - 9e5, t: now - 60e3, tab: 'today', clean: 0 } }, 'tdp.restarts': [{ ts: now - 8 * 864e5, tab: 'x', up: 1 }] });
  T('a clean exit, a page put away long ago and restarts over a week old don’t count', w.TDP_GUARD.restarts.length === 0 && !rd(w, 'tdp.hb').a1 && !rd(w, 'tdp.hb').a2, JSON.stringify(w.TDP_GUARD.restarts)); w.close(); }
/* a page that noted a moment ago: alive in another window, or closed just now */
{ const pre = { 'tdp.hb': { live: { s: now - 9e4, t: now - 500, tab: 'today', clean: 0 }, gone: { s: now - 9e4, t: now - 600, tab: 'props', clean: 0 } } };
  const w = boot(pre); T('a page that noted under 3 s ago is checked again, not counted at once', w.TDP_GUARD.restarts.length === 0);
  const tick = setInterval(() => { const X = rd(w, 'tdp.hb'); if (X.live) { X.live.t = Date.now(); w.localStorage.setItem('tdp.hb', JSON.stringify(X)); } }, 500);
  await sleep(5400); clearInterval(tick); const R = w.TDP_GUARD.restarts;
  T('the one still noting is another open window; the one that stopped was closed by the phone', R.length === 1 && R[0].tab === 'props' && rd(w, 'tdp.hb').live && !rd(w, 'tdp.hb').gone, JSON.stringify(R) + JSON.stringify(rd(w, 'tdp.hb'))); w.close(); }
{ const w = boot(); w.localStorage.setItem = () => { throw new Error('full'); };
  let ok = true; try { w.dispatchEvent(new w.Event('pagehide')); } catch (e) { ok = false; } T('a full or private-mode storage never breaks the page', ok); w.close(); }
/* the members' card */
{ const M = await import(path.join(W, 'desk/member.js')); const { CARD, cardLoad } = M;
  let n = 0, reply = null; const D = { pass: { token: 't' }, me: { member: true, access: { all: true } }, api: async () => reply, refeed: () => n++ };
  const card = d => ({ d, today: { d, picks: [{ pick: 'A' }] }, board: { games: [] } });
  const js = JSON.stringify; let sj = 0; JSON.stringify = function () { sj++; return js.apply(this, arguments); };
  reply = { card: card('2026-12-13'), access: { all: true }, at: 111, last: '2026-12-13' }; await cardLoad(D);
  T('a member’s first card lays over the page', n === 1 && CARD.c && CARD.srv === 111);
  sj = 0; reply = { card: card('2026-12-13'), access: { all: true }, at: 111 }; await cardLoad(D);
  T('the same server copy again: no redraw and no copying the card to compare', n === 1 && sj === 0, 'refeeds ' + n + ' stringify ' + sj);
  reply = { card: card('2026-12-13'), access: { all: true }, at: 222 }; await cardLoad(D); T('a newer server copy redraws', n === 2 && CARD.srv === 222);
  const lp = { pass: { token: 't' }, me: { member: true, access: { sp: ['nba'] } }, api: async () => reply, refeed: () => n++ };
  reply = { card: { ...card('2026-12-13'), today: { d: '2026-12-13', picks: [{ pick: 'B' }] } }, access: { all: false, sp: ['nba'] }, at: 222 }; await cardLoad(lp);
  T('a League Pass card still compares what it holds (its other leagues open by the clock, with the same server copy)', n === 3, n);
  JSON.stringify = js; reply = { none: true }; await cardLoad(D); T('no card on the server: the overlay comes off', CARD.c === null && n === 4); }
/* wiring */
const idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'),
  css = fs.readFileSync(path.join(W, 'desk/app.css'), 'utf8'), fx = fs.readFileSync(path.join(W, 'desk/fx.js'), 'utf8');
T('guard.js runs first, a plain script before the styles and the app', /<script src="guard\.js\?v=\d+"><\/script>/.test(idx) && idx.indexOf('guard.js') < idx.indexOf('app.css?v=') && idx.indexOf('app.css?v=') < idx.indexOf('app.js?v='));
T('the offline shell carries it under a new version', +(sw.match(/thedesk-shell-v(\d+)/) || [])[1] >= 134 && /'guard\.js\?v=\d+'/.test(sw) && +(sw.match(/'app\.js\?v=(\d+)'/) || [])[1] >= 130 && +(sw.match(/'member\.js\?v=(\d+)'/) || [])[1] >= 5 && +(sw.match(/'fx\.js\?v=(\d+)'/) || [])[1] >= 4 && +(sw.match(/'app\.css\?v=(\d+)'/) || [])[1] >= 84);
T('the app loads the new member.js and fx.js', +(app.match(/from '\.\/member\.js\?v=(\d+)'/) || [])[1] >= 5 && +(app.match(/import\('\.\/fx\.js\?v=(\d+)'\)/) || [])[1] >= 4);
T('the footer shows this phone’s restarts', /window\.tdpRestartLine \? tdpRestartLine\(\) : ''/.test(app));
T('light mode drops blur, blends, foil, particles and animations', /\.lite \*,\.lite \*::before,\.lite \*::after\{animation:none!important;transition:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;mix-blend-mode:normal!important\}/.test(css) && /\.lite \.fx-glare,\.lite \.fx-holo,\.lite \.fx-shine,\.lite \.fx-cv,\.lite \.felt::after\{display:none!important\}/.test(css));
T('the effects layer goes calm in light mode', /const calm = \(\) => P\.motion === 'calm' \|\| reduced\(\) \|\| document\.documentElement\.classList\.contains\('lite'\)/.test(fx));
T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
