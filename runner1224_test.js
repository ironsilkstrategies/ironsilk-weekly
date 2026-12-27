/* machine v3.5.112 / app v147 · THE DEC 24 AUDIT. Chris, Dec 24: "another forensic audit of the complete machine… I want everything from
   missing stats and key points and the shadow shit to become operational going forward and working surgically correctly on both the
   machine and the public app". What it found and what this file pins:
   1 · the tracker runner (desk-obs.js): every shadow tracker gets a turn early in a visit, one at a time, never during the master eval
   2 · the Retreat (desk-retreat.js): a trial that neither clears the bar nor falls through it no longer runs forever
   3 · the Power tier (desk-ptier.js): a game is filed under its own day, not the day the board showed it
   4 · the Start-time tally (desk-gate.js): a call waiting on its game takes its start from the live board
   5 · the public app (desk/): the sheet's empty state, "Started" times, the three numbers explained, five contrast fixes
   Plain Node (vm), no browser, synthetic fixtures. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 500))); };
const rd = f => fs.readFileSync(path.join(W, f), 'utf8');
(async () => {
try {
  /* ── 1 · the tracker runner ── */
  const OBS = rd('desk-obs.js');
  const mkRun = (extra) => { const store = {}; const calls = []; const heal = [];
    const win = { __NO_RUNNER__: 1, __OBS_WIRED__: 1 };
    const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, clearTimeout, setInterval,
      window: win, document: { hidden: false, getElementById: () => null, readyState: 'complete', addEventListener() {} }, location: { search: '' }, navigator: { userAgent: 'test' },
      localStorage: { getItem: k => (k in store ? JSON.stringify(store[k]) : null), setItem: (k, v) => { store[k] = JSON.parse(v); } },
      get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; }, roGet: (k, d) => (k in store ? store[k] : d),
      today: () => '2026-12-25', healLog: (a, b) => heal.push(a + ': ' + b), ...(extra || {}) };
    vm.createContext(ctx); vm.runInContext(OBS, ctx);
    /* stub trackers: each writes its own key when it's due, as the real ones do (a tracker that isn't due writes nothing) */
    const due = new Set(['sncTick', 'ptrTick', 'labTick', 'hrdTick']);
    const keys = { sncTick: 'd4.snc', mkcTick: 'd4.mkc', ptrTick: 'd4.ptier', hrdTick: 'd4.hrd', earnTick: 'd4.earn', ownTick: 'd4.own', seatTick: 'd4.seats', cchTick: 'd4.ctx', stgTick: 'd4.clvb', gtTick: 'd4.gate', rtTick: 'd4.retreat', frTick: 'd4.film', memTick: 'd4.mem', labTick: 'd4.lab', obsDaily: 'd4.obslog' };
    Object.entries(keys).forEach(([fn, k]) => { win[fn] = async (force) => { calls.push(fn + (force ? '!' : '')); if (due.has(fn) || force) store[k] = { d: '2026-12-25', at: Date.now() }; return store[k] || null; }; });
    return { ctx, store, calls, heal, win, due }; };
  const RL = R => vm.runInContext('RUN_LIST', R.ctx);
  {
    const R = mkRun();
    T('the runner knows every tracker, the light ones first and the Lab and the daily log last',
      RL(R).length === 15 && RL(R)[0][1] === 'sncTick' && RL(R)[13][1] === 'labTick' && RL(R)[14][1] === 'obsDaily', RL(R).map(x => x[1]).join(','));
    const rec = await R.ctx.deskRunTrackers('test', { wait: 0, gap: 0 });
    T('one pass gives every tracker its turn, one at a time, in order', R.calls.join(',') === RL(R).map(x => x[1]).join(','), R.calls.join(','));
    T('…and records which ones were due and took their look (their own key changed)', rec && JSON.stringify(rec.ran) === JSON.stringify(['Sniper tally', 'Power tier', 'History read', 'The Lab']), JSON.stringify(rec));
    T('…without forcing anyone: each tracker still decides for itself whether it is due', !R.calls.some(c => c.endsWith('!')));
    T('the pass is kept in d4.runner with the time of each look', R.store['d4.runner'] && R.store['d4.runner'].n === 1 && R.store['d4.runner'].last['The Lab'] > 0 && R.store['d4.runner'].why === 'test');
    T('the heal log says which trackers took their look', R.heal.length === 1 && /4 trackers due took their look \(Sniper tally, Power tier, History read, The Lab\)/.test(R.heal[0]), R.heal[0]);
    R.calls.length = 0; R.due.clear(); const rec2 = await R.ctx.deskRunTrackers('again', { wait: 0, gap: 0 });
    T('a second pass where nothing is due changes nothing and logs nothing', rec2.ran.length === 0 && R.heal.length === 1 && R.store['d4.runner'].n === 2);
  }
  {
    const R = mkRun({ DESK_EVAL_BUSY: true });
    vm.runInContext('DESK_EVAL_BUSY=true', R.ctx);
    const rec = await R.ctx.deskRunTrackers('busy', { wait: 0, gap: 0 });
    T('never during the master evaluation: every tracker waits', R.calls.length === 0 && rec.skip.length === 15, JSON.stringify(rec));
  }
  {
    const R = mkRun(); R.ctx.document.hidden = true;
    const rec = await R.ctx.deskRunTrackers('hidden', { wait: 0, gap: 0 });
    T('in the background it hands out no turns (the rest wait for the next visit)', R.calls.length === 0 && rec.skip.length === 15 && rec.tried === 0);
    T('…and a background pass doesn\'t count as a run (the next time the app comes forward it goes again)', vm.runInContext('RUN.last', R.ctx) === 0);
  }
  {
    const R = mkRun(); let first = true; R.ctx.SWEEP_BUSY = true; vm.runInContext('var SWEEP_BUSY=true', R.ctx);
    setTimeout(() => { vm.runInContext('SWEEP_BUSY=false', R.ctx); }, 30);
    const rec = await R.ctx.deskRunTrackers('after sweep', { wait: 10, poll: 10, gap: 0 });
    T('the grading sweep goes first: the runner waits for it, then runs', rec && R.calls.length === 15, JSON.stringify(rec && rec.skip));
  }
  {
    const R = mkRun(); R.win.location = { search: '?bg=1' }; R.ctx.location = { search: '?bg=1' };
    const rec = await R.ctx.deskRunTrackers('bg', { wait: 0, gap: 0 });
    T('never on the master evaluation\'s relay pages (bg=1)', rec === null && R.calls.length === 0);
  }
  T('it wires itself only in a real browser: never under jsdom, never with __NO_BACKFILL__ or __NO_RUNNER__',
    /!window\.__NO_BACKFILL__&&!window\.__NO_RUNNER__&&\(window\.__RUNNER_TEST__\|\|!\/jsdom\/i\.test/.test(OBS));
  T('…first pass 30 seconds in, again when the app comes back to the front (at most every 10 minutes)',
    /RUN_FIRST=30e3,RUN_WAKE=8e3,RUN_EVERY=10\*60e3/.test(OBS) && /visibilitychange',\(\)=>\{if\(!document\.hidden&&Date\.now\(\)-RUN\.last>=RUN_EVERY\)runSoon\('back in front'/.test(OBS));
  T('the trackers\' own timers stay on as the backstop', /setTimeout\(\(\)=>\{ptrTick\(\)\.catch/.test(rd('desk-ptier.js')) && /setTimeout\(\(\)=>\{labTick\(\)\.catch/.test(rd('desk-lab.js')));
  {
    const R = mkRun(); R.store['d4.snc'] = { d: '2026-12-25', at: Date.parse('2026-12-25T16:15:00Z') }; R.store['d4.mkc'] = { td: '2026-12-24', at: Date.parse('2026-12-24T18:00:00Z') };
    R.store['d4.film'] = { d: '2026-12-20' }; R.store['d4.obslog'] = [{ d: '2026-12-25', ts: Date.now() }];
    const h = R.ctx.obsTrackersHtml({ d: '2026-12-25', now: Date.now() });
    T('the Observatory card lists every tracker with its last look: green today, amber yesterday, red older, grey none',
      /obL g" aria-hidden="true"><\/i> <b>Sniper tally<\/b> · today/.test(h) && /obL y" aria-hidden="true"><\/i> <b>Market check<\/b> · yesterday/.test(h) && /obL r" aria-hidden="true"><\/i> <b>Film Room<\/b> · Dec 20/.test(h) && /obL w" aria-hidden="true"><\/i> <b>History read<\/b> · no look yet/.test(h) && /obL g" aria-hidden="true"><\/i> <b>Observatory log<\/b>/.test(h), h.slice(0, 900));
    T('…says how many looked today and offers the by-hand pass', /<b>2 of 15<\/b><small>looked today/.test(h) && /deskRunTrackers\('by hand',\{wait:0\}\)/.test(h));
    T('the card sits in the Observatory after the Lab', /\$\{obsLabHtml\(E\.lab,D\)\}\$\{obsTrackersHtml\(D\)\}/.test(OBS));
  }

  /* ── 2 · the Retreat: a trial that never ended ── */
  {
    const SIG = rd('desk-sig.js'), RT = rd('desk-retreat.js'); const store = {};
    const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout,
      mkNorm: m => (m === 'moneyline' ? 'ml' : m), charName: v => 'The ' + v, CHARS: { Scout: {}, Sim: {} }, CHAR_ORDER: [], VOICES_KEY: 'd4.voices',
      today: () => '2026-12-06', get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; }, roGet: (k, d) => (k in store ? store[k] : d), store,
      bkPriceOk: () => true, confOf: x => (x && x.cf != null ? x.cf : null), charPickText: c => c.pick, txtEsc: s => String(s) };
    vm.createContext(ctx); vm.runInContext(SIG, ctx); vm.runInContext(RT, ctx);
    const nm = v => 'The ' + v, row = (d, u, hit) => ({ d, u, hit, price: 200, badge: null });
    const S0 = () => ({ by: { Scout: { story: [], tried: {}, lastLook: '2026-11-01', trial: { ver: 'long100', since: '2026-11-01' } } } });
    const idx = rows => ({ byV: { Scout: rows }, twinOf: {}, lane: new Map(), last: rows[rows.length - 1].d });
    const level = [row('2026-11-03', 2, 1), row('2026-11-04', -1, 0)], ahead = [row('2026-11-03', -1, 0), row('2026-11-04', -1, 0)];
    let S = ctx.rtStep(S0(), idx(level), null, '2026-11-10', { name: nm });
    T('before day 14 a level trial runs on', S.by.Scout.trial && S.by.Scout.trial.ver === 'long100', JSON.stringify(S.by.Scout.trial));
    S = ctx.rtStep(S0(), idx(level), null, '2026-11-16', { name: nm });
    const k = (S.by.Scout.story || []).find(x => x.k === 'keep');
    T('past day 14 a trial that is behind or level ends with the old self kept (it used to run forever: "day 18 of 14")', !S.by.Scout.trial && k && S.by.Scout.tried.long100 === '2026-11-16', JSON.stringify(S.by.Scout));
    T('…in the character\'s own voice, with the numbers', k && /^My trial of .+ ran 15 days and didn't beat my old self by enough \(−1\.0 units on the 2 calls it would have skipped\), so I'm keeping my way\.$/.test(k.t), k && k.t);
    S = ctx.rtStep(S0(), idx(ahead), null, '2026-11-16', { name: nm });
    T('ahead of its old self but short of the bar: it gets more days', S.by.Scout.trial && S.by.Scout.trial.ver === 'long100');
    T('…and the card reads day 15 of 28', (() => { store['d4.retreat'] = { ...S, d: '2026-11-16' }; const h = ctx.retreatLogHtml(); return /\(day 15 of 28, ahead but short of the bar\)/.test(h); })(), ctx.retreatLogHtml().slice(0, 600));
    S = ctx.rtStep(S0(), idx(ahead), null, '2026-11-29', { name: nm });
    T('…until day 28, then it ends the same way', !S.by.Scout.trial && S.by.Scout.story.some(x => x.k === 'keep'), JSON.stringify(S.by.Scout.story));
    const big = [row('2026-11-03', 2, 1), row('2026-11-04', 2, 1)];
    S = ctx.rtStep(S0(), idx(big), null, '2026-11-08', { name: nm });
    T('the old drop rule is untouched (skipped calls would have won 3+ units → dropped, any day)', !S.by.Scout.trial && S.by.Scout.story.some(x => x.k === 'drop'));
    T('the confidence recipe trial ends the same way past day 14 (cpkeep)', /else if\(days>=RT_TRIAL_DAYS&&\(days>=RT_TRIAL_MAX\|\|!\(E&&E\.gain>0\)\)\)\{cp\.trial=null;cp\.last=d;ch\(o,'cpkeep'/.test(RT));
    T('RT_TRIAL_MAX is 28 days', ctx.RT_TRIAL_MAX === 28 || /RT_TRIAL_MAX=28/.test(RT));
  }

  /* ── 3 · the Power tier: each game under its own day ── */
  {
    const SRC = rd('desk-ptier.js'); const store = {};
    const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, setInterval,
      window: { __NO_GATE__: 1 }, today: () => '2026-12-23', get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; }, roGet: (k, d) => (k in store ? store[k] : d) };
    vm.createContext(ctx); vm.runInContext(SRC, ctx);
    const RK = { nfl: { JAX: 4, DAL: 19 }, nba: { MIL: 29, MIN: 5 }, nhl: {} };
    const GM = { nfl: [{ away: { abbr: 'JAX' }, home: { abbr: 'DAL' }, abstract: 'pre', date: '2026-12-27T18:00Z' }], nba: [{ away: { abbr: 'MIN' }, home: { abbr: 'MIL' }, abstract: 'pre', start: '2026-12-24T01:00Z' }], nhl: [] };
    const day = iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
    const O = { games: sp => GM[sp], rank: (sp, ab) => RK[sp][ab] || null, lines: () => null, day };
    const S = { games: { '2026-12-23|nfl|JAX@DAL': { d: '2026-12-23', sp: 'nfl', game: 'JAX@DAL', ra: 4, rh: 19, top: 'away', src: 'live', at: 1 } } };
    ctx.ptrSnap(S, '2026-12-23', O); const ks = Object.keys(S.games).sort();
    T('an NFL game seen on Wednesday and played Sunday is filed under Sunday', S.games['2026-12-27|nfl|JAX@DAL'] && S.games['2026-12-27|nfl|JAX@DAL'].d === '2026-12-27', ks.join(' '));
    T('…and the copy filed under the day it was seen (never graded) moves over to it', !S.games['2026-12-23|nfl|JAX@DAL'], ks.join(' '));
    T('a game played tonight stays under tonight (Central time, not UTC)', !!S.games['2026-12-23|nba|MIN@MIL'], ks.join(' '));
    const F = { 'nfl:JAX@DAL': { d: '2026-12-27', a: 27, h: 20, sport: 'nfl' } };
    const S2 = ctx.ptrStep(S, F, {}, {}, '2026-12-28', { from: '2026-12-23' });
    T('…so the grader finds its final and grades it (it used to drop out after 4 days)', S2.games['2026-12-27|nfl|JAX@DAL'].g === 1 && S2.games['2026-12-27|nfl|JAX@DAL'].mlHit === true && !S2.games['2026-12-27|nfl|JAX@DAL'].miss);
    const S3 = ctx.ptrStep({ games: { '2026-12-24|nba|A@B': { d: '2026-12-24', sp: 'nba', game: 'A@B', top: 'home' } } }, { 'nba:A@B': { d: '2026-12-23', a: 90, h: 99, sport: 'nba' } }, {}, {}, '2026-12-25', { from: '2026-12-01' });
    T('a final dated the evening before (a late start filed by the day it began) still grades', S3.games['2026-12-24|nba|A@B'].g === 1);
    T('the tick hands the board\'s day reader in', /day:typeof tdDay==='function'\?tdDay:null\}/.test(SRC));
  }

  /* ── 4 · the Start-time tally: the start from the live board ── */
  {
    const G = rd('desk-gate.js');
    T('the Clock\'s context carries the live board\'s start (gtBoardStart)', /closes:gtRead\('d4\.closes',\{\}\),startOf:gtBoardStart\}/.test(G) && /function gtBoardStart\(x\)/.test(G));
    const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, setInterval, window: { __NO_GATE__: 1, __NO_BACKFILL__: 1 },
      today: () => '2026-12-25', get: (k, d) => d, set: () => {}, roGet: (k, d) => d, tdDay: iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }),
      sportGames: sp => (sp === 'ncaab' ? [{ away: { abbr: 'WYO' }, home: { abbr: 'LMU' }, start: '2026-12-26T03:30Z' }] : []) };
    vm.createContext(ctx); vm.runInContext(G, ctx);
    T('a call on tonight\'s board gets its start', ctx.gtBoardStart({ sp: 'ncaab', game: 'WYO@LMU', date: '2026-12-25' }) === '2026-12-26T03:30Z');
    T('…but not a call from another week (a rematch)', ctx.gtBoardStart({ sp: 'ncaab', game: 'WYO@LMU', date: '2026-12-10' }) === null);
    const V = [{ sp: 'ncaab', game: 'WYO@LMU', date: '2026-12-25', voice: 'Sim', graded: false, price: -110, market: 'ml', side: 'home', line: null }];
    const Tl = ctx.gtClock(V, { finals: {}, startOf: ctx.gtBoardStart }, { isChar: () => true, today: '2026-12-25' });
    T('a call still waiting on its game has its slot cached, so it\'s on file when the call grades', Tl.cache['ncaab|WYO@LMU|2026-12-25'] === 'late', JSON.stringify(Tl.cache));
    V[0].graded = true; V[0].hit = true; V[0].units = 0.91;
    const T2 = ctx.gtClock(V, { finals: {} }, { isChar: () => true, cache: Tl.cache, today: '2026-12-25' });
    T('…and the graded call lands in its lane instead of "no start time"', T2.noStart === 0 && T2.n === 1, JSON.stringify({ noStart: T2.noStart, n: T2.n }));
  }

  /* ── 4b · the projected score by quarter and half, back above the character boxes ── */
  {
    const PB = rd('desk-pbox.js'), BB = rd('bball-engine.js');
    T('the hoops box tab keeps the projected score by quarter / half / final above the character boxes',
      /top=typeof bbPeriodBox==='function'\?bbPeriodBox\(C,g,s,true\):''/.test(PB) && /return top\+await pbxPanel\(C,g,s\)/.test(PB) && /function bbPeriodBox\(C,g,s,noPlayers\)/.test(BB));
    T('…and the machine loads that exact file (the min copy is the source)', rd('min/desk-pbox.js') === PB);
  }

  /* ── 5 · the public app ── */
  {
    const APP = rd('desk/app.js'), CSS = rd('desk/app.css'), CARD = rd('desk/card.js'), SW = rd('desk/sw.js'), IDX = rd('desk/index.html');
    T('the empty sheet says why: every game today is over, with every game and tomorrow\'s sheet one tap away',
      /Every game today is over/.test(APP) && /data-act="bf" data-k="win" data-v="all">See every game</.test(APP) && /’s sheet · \$\{nxN\} game/.test(APP));
    T('…a real filter still gets "No games match these filters" and its reset', /No games match these filters<\/b><p><button type="button" class="btn line" data-act="bfreset">Show everything/.test(APP));
    T('a game past its start reads "Started 6:00 PM", not "Tonight 6:00 PM"', /x < now - 10 \* 60e3 \? 'Started ' :/.test(APP));
    T('…and the sealed card\'s line reads it right too', /replace\(\/\^\(Today\|Tonight\|Started\) \/, 'at '\)/.test(CARD));
    T('the three numbers say what they are, and History is explained in one plain line', /class="t3 mk" title="The book’s own chance with the juice taken out\. The desk’s \$\{BARP\}% bar tests this one\."/.test(CARD) && /<small class="t3-why">History is the book’s/.test(CARD));
    T('five contrast fixes: the three numbers, the receipt\'s fine print, the League Pass buttons, a line button on paper, the Womb\'s tag',
      /\.pc-main \.pc-three \.t3\{color:#5b5446/.test(CSS) && /\.tape \.note,\.tape \.recwhy\{color:var\(--ink-2\)/.test(CSS) && /\.plan \.pl-lg \.btn\.paper\{color:var\(--foil-hi\)/.test(CSS) && /\.paper \.btn\.line\{color:var\(--ink\)/.test(CSS) && /\.crown\.womb \.paper \.rcr \.wst\{color:#7a5600/.test(CSS));
    T('app.js stays under its 460,000-byte budget', Buffer.byteLength(APP) < 460000, Buffer.byteLength(APP));
    const vn = (t, re) => +((t.match(re) || [])[1] || 0), av = vn(IDX, /app\.js\?v=(\d+)/), cv = vn(IDX, /app\.css\?v=(\d+)/), kv = vn(APP, /from '\.\/card\.js\?v=(\d+)'/);
    T('versions: the page, the shell and the modules agree (app v149+, css v92+, card v9+, shell v152+)', av >= 149 && cv >= 92 && kv >= 9 && vn(SW, /'thedesk-shell-v(\d+)'/) >= 152 && SW.includes(`'app.css?v=${cv}', 'app.js?v=${av}'`) && SW.includes(`'card.js?v=${kv}'`) && rd('desk/kit.js').includes(`card.js?v=${kv}`), [av, cv, kv].join(' '));
    T('machine 3.5.112 or later', /DESK_VER='3\.5\.(11[2-9]|1[2-9]\d)'/.test(rd('shared.js')));
  }
} catch (e) { fail++; console.log('FAIL threw: ' + (e && e.stack || e)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
