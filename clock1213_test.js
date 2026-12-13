/* machine v3.5.73 · THE CLOCK (shadow). Dec 13, Chris, on a shadow tally of the characters' record by game start time: "Add the tally".
   Start slots in Central time, the backtest and forward record per sport · market · side · slot, official calls through isOfficial (so a
   3-official-picks cap flows in), the 100-game verdict, today's calls by lane and the panel. Nothing changes a pick. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 500))); };
const GT = fs.readFileSync(path.join(W, 'desk-gate.js'), 'utf8');
function box(extra) {
  const store = {}; const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, parseFloat, Intl,
    charName: v => 'The ' + v, CHARS: { Sim: {}, Judge: {}, Scout: {}, Kid: { kid: 1 } }, VOICES_KEY: 'd4.voices', PWR_HIST_KEY: 'd4.pwrhist',
    today: () => '2026-12-14', get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; }, roGet: (k, d) => (k in store ? store[k] : d), store,
    txtEsc: s => String(s), ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(GT, ctx); return ctx; }
try {
  const B = box();
  /* 1 · slots in Central time */
  T('6 PM CST is prime time', B.gtSlot('2026-12-13T00:00:00Z') === 'prime');
  T('5 PM CST is the afternoon slot', B.gtSlot('2026-12-12T23:00:00Z') === 'aft');
  T('8:30 PM CST starts the late slot', B.gtSlot('2026-12-13T02:30:00Z') === 'late');
  T('8:29 PM CST is still prime', B.gtSlot('2026-12-13T02:29:00Z') === 'prime');
  T('11 AM CST is early', B.gtSlot('2026-12-13T17:00:00Z') === 'early');
  T('daylight time is handled: 6 PM CDT in July is prime', B.gtSlot('2026-07-01T23:00:00Z') === 'prime');
  T('no start, no slot', B.gtSlot(null) === null && B.gtSlot('soon') === null);
  /* 2 · the start of a call's game */
  const fin = { 'nba:AAA@BBB': { d: '2026-12-10', st: '2026-12-11T01:00:00Z', a: 110, h: 100 } };
  T('the final within a day of the call gives the start', B.gtStartFor({ sp: 'nba', game: 'AAA@BBB', date: '2026-12-10' }, { finals: fin }) === '2026-12-11T01:00:00Z');
  T('a later meeting of the same teams is not used', B.gtStartFor({ sp: 'nba', game: 'AAA@BBB', date: '2026-11-20' }, { finals: fin }) === null);
  T('…but the call\'s own start is', B.gtStartFor({ sp: 'nba', game: 'AAA@BBB', date: '2026-11-20', start: '2026-11-21T00:30:00Z' }, { finals: fin }) === '2026-11-21T00:30:00Z');
  /* 3 · the tally */
  const isChar = v => v !== 'Kid';
  const c = (o) => Object.assign({ sp: 'nba', market: 'total', side: 'over', line: 220, price: -110, graded: true, units: 0.91, hit: true }, o);
  const finals = { 'nba:AAA@BBB': { d: '2026-12-10', st: '2026-12-11T01:00:00Z' }, 'nba:CCC@DDD': { d: '2026-12-13', st: '2026-12-14T01:00:00Z' },
    'nba:EEE@FFF': { d: '2026-12-13', st: '2026-12-13T21:00:00Z' } };
  const V = [c({ voice: 'Sim', game: 'AAA@BBB', date: '2026-12-10' }), c({ voice: 'Judge', game: 'AAA@BBB', date: '2026-12-10', hit: false, units: -1 }),
    c({ voice: 'Kid', game: 'AAA@BBB', date: '2026-12-10' }), c({ voice: 'Sim', game: 'CCC@DDD', date: '2026-12-13', side: 'under', official: 1 }),
    c({ voice: 'Scout', game: 'CCC@DDD', date: '2026-12-13', side: 'under', hit: false, units: -1 }), c({ voice: 'Sim', game: 'EEE@FFF', date: '2026-12-13', market: 'ml', side: 'home', price: 150, units: 1.5 }),
    c({ voice: 'Sim', game: 'ZZZ@YYY', date: '2026-12-13' }), c({ voice: 'Judge', game: 'AAA@BBB', date: '2026-12-10', push: true })];
  const isOff = x => !!x.official;
  const K = B.gtClock(V, { finals }, { isChar, isOfficial: isOff });
  const bo = K.back.all['nba|total|over|prime'];
  T('backtest: the two Dec 10 night overs count, the kid and the push do not', bo && bo.n === 2 && bo.w === 1 && bo.g === 1, JSON.stringify(bo));
  const fu = K.fwd.all['nba|total|under|prime'];
  T('forward: Dec 13 night unders from the 13th on', fu && fu.n === 2 && fu.w === 1, JSON.stringify(fu));
  T('a moneyline home dog at 3 PM CT lands in the afternoon dog lane', K.fwd.all['nba|ml|dog|aft'] && K.fwd.all['nba|ml|dog|aft'].w === 1);
  T('official calls are counted through isOfficial, so a pick cap flows in', K.fwd.off['nba|total|under|prime'] && K.fwd.off['nba|total|under|prime'].n === 1 && !K.back.off['nba|total|over|prime']);
  T('a call with no start time is counted as missing, not guessed', K.noStart === 1, K.noStart);
  T('each character gets its own lanes', K.chars.back['Sim~nba|total|over|prime'].w === 1 && K.chars.back['Judge~nba|total|over|prime'].w === 0);
  T('units add up per lane', Math.abs(bo.u - (-0.09)) < 1e-9, bo.u);
  /* 4 · the cache keeps the record when the finals move on to the next meeting */
  const fin2 = Object.assign({}, finals, { 'nba:AAA@BBB': { d: '2026-12-20', st: '2026-12-20T18:00:00Z' } });
  const K2 = B.gtClock(V, { finals: fin2 }, { isChar, cache: K.cache });
  T('a cached slot survives the finals being overwritten', K2.back.all['nba|total|over|prime'] && K2.back.all['nba|total|over|prime'].n === 2);
  const K3 = B.gtClock(V, { finals: fin2 }, { isChar });
  T('…and without the cache that game would drop out', !K3.back.all['nba|total|over|prime']);
  const K4 = B.gtClock(V, { finals }, { isChar, cache: Object.assign({ 'nba|OLD@GAME|2026-07-01': 'late' }, K.cache), today: '2026-12-14' });
  T('cached slots older than 150 days are pruned', !('nba|OLD@GAME|2026-07-01' in K4.cache) && 'nba|AAA@BBB|2026-12-10' in K4.cache);
  /* 5 · the verdict */
  const lane = (g, w, n, ip) => ({ n, w, g, need: n * ip, vr: n * ip * (1 - ip), u: 0 });
  T('under 100 games a lane is only watched', B.gtJudge(lane(99, 90, 99, 0.524)).v === 'watching');
  T('100 games at what the prices need is chance', B.gtJudge(lane(100, 53, 100, 0.524)).v === 'chance');
  T('100 games far above the prices holds up and wins', B.gtJudge(lane(100, 70, 100, 0.524)).v === 'holds up, wins');
  T('100 games far below holds up and loses', B.gtJudge(lane(120, 40, 120, 0.524)).v === 'holds up, loses');
  T('2.4 standard errors is still chance with this many lanes', B.gtJudge(lane(100, 64, 100, 0.524)).v === 'chance', B.gtJudge(lane(100, 64, 100, 0.524)).z);
  /* 6 · today by lane */
  const tod = B.gtClockToday(V, '2026-12-13', { finals }, K, { isChar });
  T('today: 2 calls by 2 characters in NBA night unders', tod[0].k === 'nba|total|under|prime' && tod[0].n === 2 && tod[0].chars === 2, JSON.stringify(tod));
  T('the lane text reads plainly', B.gtLaneTxt('nba|total|over|prime') === 'NBA totals overs, 6 to 8:30 PM CT', B.gtLaneTxt('nba|total|over|prime'));
  /* 7 · end to end, and no pick changes */
  const B2 = box({ isOfficial: x => !!x.official });
  B2.store['d4.voices'] = JSON.parse(JSON.stringify(V)); B2.store['d4.allfinals'] = finals; const before = JSON.stringify(B2.store['d4.voices']);
  (async () => {
    const S = await B2.gtTick(true);
    T('the daily check writes the tally into the Checkpoints state', S && S.clock && S.clock.fwd && B2.store['d4.gate'].clock.d === '2026-12-14', S && JSON.stringify(Object.keys(S)));
    T('the version reads 3.5.73 or later (a later PR moves it on)', S && /^3\.5\.(7[3-9]|[89]\d)$/.test(S.ver));
    T('no character call changes', JSON.stringify(B2.store['d4.voices']) === before);
    const S2 = await B2.gtTick(true);
    T('the slot cache carries from one check to the next', S2.clock.cache['nba|AAA@BBB|2026-12-10'] === 'prime');
    const h = B2.checkpointsLogHtml();
    T('the panel shows the start-time tally', /Start-time tally/.test(h) && /Lanes to watch/.test(h) && /NBA totals overs, 6 to 8:30 PM CT/.test(h), h.slice(0, 300));
    T('the panel says nothing is an edge before 100 games', /until then nothing here is an edge/.test(h) && /watching/.test(h));
    T('the panel names the missing start times', /1 graded calls had no start time/.test(h));
    T('an old state with no tally still draws', /Start-time tally/.test(B2.clockLogHtml({})) && B2.clockLogHtml(null).length > 0);
    T('a broken tally draws nothing rather than breaking the panel', B2.clockLogHtml({ clock: { fwd: null } }) === '');
    T('the file wires no live gate: isOfficial is only read', !/isOfficial\s*=[^=]/.test(GT));
    const html = ['nba', 'nfl', 'nhl', 'ncaab', 'cfb', 'mlb'].map(p => fs.readFileSync(path.join(W, p + '.html'), 'utf8'));
    T('every sport page loads the new build', html.every(s => /min\/desk-gate\.js\?v=(20261213[a-z]|2026121[4-9][a-z]|202612[23]\d[a-z])/.test(s)));
    T('the minified copy carries the tally', fs.existsSync(path.join(W, 'min/desk-gate.js')) && /Start-time tally/.test(fs.readFileSync(path.join(W, 'min/desk-gate.js'), 'utf8')));
    console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
  })().catch(e => { console.log('FAIL async', e && e.stack); process.exit(1); });
} catch (e) { console.log('FAIL crash', e && e.stack); process.exit(1); }
