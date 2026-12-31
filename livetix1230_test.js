/* machine v3.5.140 · Dec 30, 8:28 PM, Chris: "I injected some tickets on the machine but there is sort of glitch that won't start the games".
   Four tickets pasted at 7:50 PM (NBA and college legs, 8:00 to 9:10 PM tips) sat on "started, waiting on the score feed" through a reload, on
   5G, while ESPN was answering; and at 8:44 "I can't even click the refresh scores button". The page asked for every open day of every sport at
   once, gave up after 15 seconds of its own busy time, took a failed ask for an empty board, called that fresh, and a tap during a sweep did
   nothing. The boards a ticket is waiting on now come first and by themselves, each on the page as it lands, never from an old saved copy,
   from ESPN's second address when the first one hangs or refuses, with a retry and a line that says so. */
const fs = require('fs'), path = require('path'); const W = '/home/claude/work'; const { JSDOM, VirtualConsole } = require('jsdom');
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + (x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x)))); };
let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8'); html = html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
const errs = []; const vc = new VirtualConsole(); vc.on('jsdomError', e => errs.push(String(e && e.message || e)));
const D = '2026-12-30', NOW = '2026-12-30T20:40:00-06:00', SITE = /^https:\/\/site\.api\.espn\.com\//, WEB = /^https:\/\/site\.web\.api\.espn\.com\//;
let URLS = [], MODE = 'good', HELD = [];
const ev = (id, a, h, iso, state, sa, sh, det) => ({ id, date: iso, status: { period: 2, clock: 400, type: { state, completed: state === 'post', shortDetail: det || '' } }, competitions: [{ competitors: [{ homeAway: 'away', team: { abbreviation: a, displayName: a }, score: sa }, { homeAway: 'home', team: { abbreviation: h, displayName: h }, score: sh }] }] });
const board = (sp, late) => sp === 'nba' ? [ev('n1', 'PHI', 'PHX', '2026-12-31T02:10Z', late ? 'in' : 'pre', late ? '42' : '0', late ? '43' : '0', late ? '7:04 - 2nd' : '9:10 PM'), ev('n2', 'HOU', 'GS', '2026-12-31T03:10Z', 'pre', '0', '0', '10:10 PM')]
  : [ev('c1', 'LIN', 'SIUE', '2026-12-31T02:00Z', late ? 'in' : 'pre', late ? '22' : '0', late ? '27' : '0', late ? '6:40 - 1st' : '9:00 PM')];
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
  w.__NO_GRADELOOP__ = true; w.__NO_BACKFILL__ = true; w.__NO_SYNC_LOOP__ = true; const RD = w.Date, OFF = RD.parse(NOW) - RD.now(); class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + OFF); } static now() { return RD.now() + OFF; } } FD.parse = RD.parse; FD.UTC = RD.UTC; w.Date = FD;
  w.fetch = (u, o) => { u = String(u); const ok = e => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ events: e }), text: () => Promise.resolve('') }); if (!/scoreboard/.test(u)) return ok([]); URLS.push({ u, cache: o && o.cache });
    const sp = /basketball\/nba/.test(u) ? 'nba' : /mens-college/.test(u) ? 'ncaab' : null, mine = sp && /dates=20261230(&|$)/.test(u);
    const drop = why => new Promise((_, x) => { if (why) x(new Error(why)); else if (o && o.signal) o.signal.addEventListener('abort', () => x(new Error('aborted'))); });
    if (MODE === 'hang' && SITE.test(u)) return drop(); if (MODE === 'refuse' && SITE.test(u)) return drop('Load failed'); if (MODE === '403' && SITE.test(u)) return Promise.resolve({ ok: false, status: 403, json: () => Promise.reject(new Error('html')) });
    if (MODE === 'down') return drop('Load failed'); if (MODE === 'empty' && SITE.test(u)) return ok([]);
    if (MODE === 'oldcopy' && !(o && o.cache === 'no-store' && /[?&]_=\d+/.test(u))) return ok(mine ? board(sp, false) : []);
    if (MODE === 'slowpile' && !mine) return new Promise(r => HELD.push(() => r({ ok: true, status: 200, json: () => Promise.resolve({ events: [] }) })));
    return ok(mine ? board(sp, true) : []); };
  w.scrollTo = () => { }; w.alert = () => { }; w.confirm = () => true; w.prompt = () => null; w.localStorage.setItem('d4.setupDone', '1'); } }).window;
const E = s => w.eval(s), J = JSON.stringify, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return (Date.now() - t) / 1000; await wait(100); } return null; };
const leg = (id, o) => ({ id, p: 0.5, price: -110, book: 'external', gameDate: D, ...o });
const TIX = [{ id: 'ext901', date: D, name: 'Ticket #901', source: 'mine', imported: true, legs: [leg('a', { sport: 'nba', game: 'PHI@PHX', pick: 'PHX ML', start: '2026-12-31T02:10:00Z' }), leg('b', { sport: 'ncaab', game: 'LIN@SIUE', pick: 'SIUE ML', start: '2026-12-31T02:00:00Z' }), leg('c', { sport: 'nba', game: 'HOU@GS', pick: 'HOU ML', start: '2026-12-31T03:10:00Z' })] },
  /* an old ticket still open: its days are the pile */ { id: 'ext700', date: '2026-12-20', name: 'Ticket #700', source: 'mine', imported: true, legs: [leg('z', { sport: 'nhl', game: 'TOR@MTL', pick: 'MTL ML', gameDate: '2026-12-20', start: '2026-12-21T00:00:00Z' })] }];
const reset = m => { MODE = m; URLS = []; HELD = []; E(`set(LS.locked,${J(TIX)});LRS_MEMO.clear();BSTART_C=null;MG_LIVE={};MG_TS=0;MG_BUSY=false;MG_TP=null;MG_OK_AT=0;MG_BAD_AT=0;MG_TRIES=0;MG_SAID=false;Object.keys(MG_GOT).forEach(k=>delete MG_GOT[k]);set('d4.scorelog',[]);bbC('nba').games.length=0;bbC('ncaab').games.length=0;`); };
const live = () => E(`get(LS.locked,[])[0].legs.map(l=>{const g=gradeLeg(l,'${D}');return!!(g&&g.live)}).join()`), row = i => E(`legStartTxt(get(LS.locked,[])[0].legs[${i}],'${D}')`).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
setTimeout(async () => { try { const e0 = errs.length;
  /* 1 · tickets first */
  reset('slowpile'); const p = E(`window.__P=mgRefresh(true)`); let t = await until(() => live() === 'true,true,false', 5000);
  T('the games on the ticket go live while the rest of the pile is still out', t !== null && HELD.length > 0 && E('MG_BUSY') === true, { t, held: HELD.length, live: live() });
  T('…the first asks are the ticket\'s own two boards, nothing else', URLS.slice(0, 2).every(x => /dates=20261230/.test(x.u) && /basketball/.test(x.u)), URLS.slice(0, 3));
  T('…and a game that hasn\'t started stays not started', /in \d+m/.test(row(2)) && !/started —/.test(row(2)), row(2));
  T('the row shows the score', /PHI 42–43 PHX/.test(row(0)), row(0));
  /* 2 · a tap while that sweep is still running */
  const n0 = URLS.length; E(`document.getElementById('v-mine')&&document.getElementById('v-mine').classList.add('on');window.__M=openMyGames()`); await wait(50); T('a tap on Refresh scores while a sweep is running asks for the ticket\'s games at once (it did nothing)', URLS.slice(n0).filter(x => /dates=20261230/.test(x.u)).length === 2, URLS.slice(n0).map(x => x.u));
  await until(() => !E('!!MG_TP'), 3000); await wait(250); const head = (w.document.getElementById('mineBody') || {}).textContent || ''; T('…and My Games says when the scores are from', /scores as of \d+:\d\d:\d\d [AP]M/.test(head), head.slice(0, 200));
  HELD.splice(0).forEach(f => f()); MODE = 'good'; await wait(100); HELD.splice(0).forEach(f => f()); await Promise.race([p, wait(8000)]); await Promise.race([E('window.__M'), wait(8000)]);
  T('the pile lands after, and the sweep lets go', E('MG_BUSY') === false && E('MG_TS') > 0);
  T('a board the tickets just got isn\'t asked for twice by the sweep', (() => { const c = {}; URLS.slice(0, n0).forEach(x => { const k = x.u.replace(/&_=\d+/, ''); c[k] = (c[k] || 0) + 1; }); return Object.values(c).every(v => v === 1); })());
  /* 3 · never an old saved copy */
  const old = URLS.filter(x => /dates=202612[12]\d(&|$)/.test(x.u)), now = URLS.filter(x => !old.includes(x));
  T('every ask for tonight is for a new copy: no-store, and a mark that moves every 15 seconds', now.length > 3 && now.every(x => x.cache === 'no-store' && /[?&]_=\d+/.test(x.u)), now.find(x => x.cache !== 'no-store'));
  T('…an old day\'s board is good for 10 minutes, so an open old ticket doesn\'t cost a download a minute', old.length > 0 && old.every(x => x.cache !== 'no-store' && /[?&]_=\d{7}$/.test(x.u)), old);
  reset('oldcopy'); await E(`mgTicketPull('t')`); T('a phone that kept the 7:50 PM copy still gets tonight\'s score', live() === 'true,true,false', live());
  T('…the page\'s own NBA board too', await E(`bbLoadSchedule(bbC('nba')).then(()=>bbC('nba').games.some(g=>g.abstract==='in'&&+g.awayScore===42))`) === true);
  /* 4 · ESPN's first address hangs, refuses, says no, or sends an empty board */
  for (const [m, what] of [['refuse', 'refuses'], ['403', 'answers 403'], ['empty', 'sends an empty board']]) { reset(m); await E(`mgTicketPull('t')`); T(`when ESPN's first address ${what}, the second one is asked and the games go live`, live() === 'true,true,false' && URLS.some(x => WEB.test(x.u)), URLS.map(x => x.u)); }
  reset('hang'); E(`window.__H=mgTicketPull('t')`); t = await until(() => live() === 'true,true,false', 9000); T('when it hangs, the second one is asked after 4 seconds, not after 15', t !== null && t < 7, t);
  reset('hang'); T('…and a page\'s own board falls back the same way', J(await E(`mgBoard(MG_URL.nba+'?dates=20261230&limit=400',1500).then(L=>L&&L.length)`)) === '2');
  /* 5 · nothing answers: it says so, isn't called fresh, and tries again */
  reset('down'); const r = await E(`mgTicketPull('t')`); T('when neither answers, both boards count as missed', r.ok === 0 && r.bad === 2, r); T('…the ticket says so instead of waiting in silence', /started — couldn't reach the scores, trying again/.test(row(0)), row(0));
  T('…why is kept for later', /Load failed/.test(J(E(`JSON.stringify(get('d4.scorelog',[]))`))), E(`JSON.stringify(get('d4.scorelog',[]))`));
  E(`MG_TS=0`); await E(`mgRefresh(true)`); T('…a sweep that got nothing isn\'t stamped fresh (the next ask goes in 15 seconds, not 40)', E('Date.now()-MG_TS') > 20e3, E('Date.now()-MG_TS'));
  E(`window.__NO_GRADELOOP__=false;MG_TRIES=0;mgRetrySoon()`); T('…and another try is set for a few seconds later', E('!!MG_RETRY') === true); MODE = 'good'; t = await until(() => live() === 'true,true,false', 12000); E(`window.__NO_GRADELOOP__=true`); T('…which puts the games on by itself, no tap and no reload', t !== null && t < 11, t); T('…and the "couldn\'t reach" line goes away', E('MG_BAD_AT') === 0 && !/couldn't reach/.test(row(0)));
  /* 6 · order: a late old answer never undoes a newer one */
  reset('good'); E(`mgTake('nba',${J([ev('n1', 'PHI', 'PHX', '2026-12-31T02:10Z', 'post', '101', '99', 'Final')])},Date.now());mgTake('nba',${J(board('nba', true))},Date.now()-20e3);clearStaleFromFinals();`);
  T('a slow old answer never turns a final back into a live game', E(`mgEventFor('nba','PHI@PHX','${D}').state`) === 'post' && !!E(`(get(LS.allfinals,{})['nba:PHI@PHX']||{}).a===101`));
  /* 7 · the clock on a frozen page */
  const f = await E(`new Promise(d=>{const t0=performance.now();const stop=mgAwake(4000,()=>d('gave up'));const end=performance.now()+3500;while(performance.now()<end){}setTimeout(()=>{stop();d('still waiting');},300);})`); T('a page frozen for 3.5 seconds doesn\'t spend 3.5 seconds of an ask\'s time', f === 'still waiting', f);
  T('no errors along the way', errs.length === e0, errs.slice(e0).join(' | '));
} catch (e) { T('crashed', false, e.stack); } console.log(pass + ' pass / ' + fail + ' fail'); process.exit(fail ? 1 : 0); }, 2500);
