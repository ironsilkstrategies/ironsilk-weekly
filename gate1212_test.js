/* machine v3.5.72 · THE CHECKPOINTS (shadow). Dec 12, Chris: "let's get some new checkpoints… evaluate how we would've been able to put
   together 5-10 team parlay winners", and at 12:13 PM on the top four: "Stage it". The red-flag gate, the line check at lock, the green flag
   and the slip rules, all shadow: nothing changes a live pick. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 500))); };
const GT = fs.readFileSync(path.join(W, 'desk-gate.js'), 'utf8');
function box(extra) {
  const store = {}; const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, parseFloat,
    charName: v => 'The ' + v, CHARS: { Sim: {}, Judge: {}, Scout: {}, Kid: { kid: 1 } }, VOICES_KEY: 'd4.voices', PWR_HIST_KEY: 'd4.pwrhist',
    today: () => '2026-12-12', get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; }, roGet: (k, d) => (k in store ? store[k] : d), store,
    txtEsc: s => String(s), ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(GT, ctx); return ctx; }
try {
  const B = box();
  /* the world: 30 NBA teams ranked T1..T30 on Dec 12; T9 was 3rd a week ago (fell); BLW lost by 20 last night; HOT won by 25 */
  const R = {}, O = {}; for (let i = 1; i <= 30; i++) { R['T' + i] = i; O['T' + i] = i; } O.T9 = 3;
  const hist = { nba: { '2026-12-05': O, '2026-12-12': R } };
  const finals = { 'nba:T20@T9': { sport: 'nba', d: '2026-12-11', a: 100, h: 80 }, 'nba:T25@T15': { sport: 'nba', d: '2026-12-11', a: 130, h: 100 } };
  const closes = { '2026-12-12': { 'nba|T12@T11': { ml: { away: { open: -150, close: -190 }, home: { open: 130, close: 160 } } } } };
  const ctx = { hist, closes, log: B.gtTeamLog(finals), finals, ab: (sp, t) => String(t).toUpperCase() };
  const call = o => Object.assign({ sp: 'nba', date: '2026-12-12', market: 'ml', line: null }, o);
  /* 1 · roles */
  T('a home team at +140 is a home dog', B.gtRole(call({ game: 'T5@T20', side: 'home', price: 140 })).role === 'dog');
  T('a spread side at -4.5 is the favorite even at +105', B.gtRole(call({ game: 'T5@T20', market: 'spread', side: 'away', line: -4.5, price: 105 })).role === 'fav');
  T('a total has no team', B.gtRole(call({ game: 'T5@T20', market: 'total', side: 'over', line: 220, price: -110 })).team === null);
  /* 2 · red flags */
  const f1 = B.gtFlags(call({ game: 'T5@T20', side: 'home', price: 140 }), ctx);
  T('home dog is a red flag', f1.red.includes('homedog'), JSON.stringify(f1));
  const f2 = B.gtFlags(call({ game: 'T5@T20', side: 'home', price: -130 }), ctx);
  T('a favorite that power ranks 15 spots lower is a red flag', f2.red.includes('favLower'), JSON.stringify(f2));
  T('…and facing a top-10% team (T5 of 30 → top 5) is a red flag', f2.red.includes('vsTop'), JSON.stringify(f2));
  const f3 = B.gtFlags(call({ game: 'T20@T9', side: 'home', price: -200, date: '2026-12-13' }), ctx);
  T('rank fell 6 spots of 30 in a week (0.2) is a red flag', f3.red.includes('falling'), JSON.stringify(f3));
  T('off a 20-point loss in the NBA is a red flag', f3.red.includes('blowL'), JSON.stringify(f3));
  const f4 = B.gtFlags(call({ game: 'T25@T7', side: 'home', price: -400, date: '2026-12-13' }), ctx);
  T('the opponent off a 30-point win is a red flag', f4.red.includes('oppBlowW'), JSON.stringify(f4));
  /* 3 · the line check */
  const f5 = B.gtFlags(call({ game: 'T12@T11', side: 'home', price: 130 }), ctx);
  T('a dog drifting +130 → +160 moved against the side', f5.red.includes('moveAgainst') && f5.mv < -0.02, JSON.stringify(f5));
  const f6 = B.gtFlags(call({ game: 'T12@T11', side: 'away', price: -150 }), ctx);
  T('a favorite steamed -150 → -190 moved toward the side', f6.green.includes('moveToward') && f6.mv > 0.02, JSON.stringify(f6));
  T('spread lines read by the number: -3 → -4.5 is toward', B.gtMove(call({ game: 'A@H', market: 'spread', side: 'home', line: -3, price: -110 }),
    { '2026-12-12': { 'nba|A@H': { spread: { home: { open: -110, close: -110, ol: -3, cl: -4.5 } } } } }, { m: 'spread' }) > 0.04);
  /* 4 · the green flag */
  const f7 = B.gtFlags(call({ game: 'T3@T18', side: 'away', price: 120 }), ctx);
  T('a road dog that power ranks 15 spots higher is a green flag', f7.green.includes('dogHigher') && !f7.red.length, JSON.stringify(f7));
  T('…and its verdict is boost', B.gtVerdict(f7) === 'boost');
  T('any red flag wins over green: verdict cut', B.gtVerdict({ red: ['homedog'], green: ['dogHigher'] }) === 'cut');
  T('no flags: keep', B.gtVerdict(B.gtFlags(call({ game: 'T14@T16', side: 'away', price: -110 }), ctx)) === 'keep');
  /* 5 · the slip rules */
  const leg = (sp, game, p) => ({ sp, game, p });
  const s1 = B.gtSlipCheck([leg('nba', 'A@B', 0.6), leg('nba', 'A@B', 0.6), leg('nhl', 'C@D', 0.6)]);
  T('two legs from one game breaks the rules', !s1.ok && s1.why.some(w => /two legs/.test(w)), JSON.stringify(s1));
  const s2 = B.gtSlipCheck([1, 2, 3, 4, 5, 6].map(i => leg(i < 6 ? 'ncaab' : 'nba', 'G' + i + '@H' + i, 0.7)));
  T('5 of 6 legs from one sport breaks the half cap', s2.why.some(w => /5 of 6 legs from NCAAB/.test(w)), JSON.stringify(s2));
  T('six 70% legs: true odds 1 in 8', s2.oneIn === 8, s2.oneIn);
  T('leg count by strength: 58% legs carry 4 (0.58^4 = 1 in 9; ^5 = 1 in 15)', B.gtLegCount([0.58, 0.58]) === 4, B.gtLegCount([0.58, 0.58]));
  T('…67% legs carry 6, 66% only 5 (0.66^6 is just past 1 in 12)', B.gtLegCount([0.67]) === 6 && B.gtLegCount([0.66]) === 5, B.gtLegCount([0.66]));
  T('…ten 58% legs: "10 legs where these can carry 4"', B.gtSlipCheck([...Array(10)].map((_, i) => leg(['nba', 'nhl', 'nfl'][i % 3], 'G' + i + '@H' + i, 0.58))).why.some(w => /10 legs where these can carry 4/.test(w)));
  T('…and 0.58^10 is 1 in 232', Math.round(1 / Math.pow(0.58, 10)) === 232);
  const ok = B.gtSlipCheck([leg('nba', 'A@B', 0.65), leg('nhl', 'C@D', 0.65), leg('nfl', 'E@F', 0.65)]);
  T('three 65% legs from three games and three sports pass', ok.ok && ok.oneIn === 4, JSON.stringify(ok));
  T('a leg with no % falls back to its price', B.gtLegP({ price: -150 }) === 0.6);
  /* 6 · the shadow builder */
  const cands = [];
  for (let i = 0; i < 8; i++) cands.push({ sp: 'ncaab', game: 'C' + i + '@D' + i, market: 'ml', side: 'home', price: -200, p: 0.68, v: 'keep' });
  cands.push({ sp: 'nba', game: 'A@B', market: 'ml', side: 'away', price: 130, p: 0.5, v: 'boost' }, { sp: 'nba', game: 'A@B', market: 'spread', side: 'away', line: 3, price: -110, p: 0.6, v: 'keep' },
    { sp: 'nhl', game: 'E@F', market: 'ml', side: 'away', price: -140, p: 0.66, v: 'keep' }, { sp: 'nhl', game: 'G@H', market: 'ml', side: 'away', price: -140, p: 0.66, v: 'keep' });
  const b = B.gtBuild(cands);
  T('the builder makes a slip', !!b && b.legs.length >= 2, JSON.stringify(b));
  T('…boosted legs go in first', b.legs[0].v === 'boost');
  T('…one leg per game', new Set(b.legs.map(l => l.game)).size === b.legs.length);
  T('…no sport over half the legs', Math.max(...Object.values(b.legs.reduce((a, l) => (a[l.sp] = (a[l.sp] || 0) + 1, a), {}))) <= Math.ceil(b.legs.length / 2), JSON.stringify(b.legs.map(l => l.sp)));
  T('…and its true odds stay at 1 in 12 or better', b.oneIn <= 12, b.oneIn);
  T('fewer than two usable legs: no slip', B.gtBuild([cands[0]]) === null);
  /* 7 · grading from the finals */
  const F = { 'nba:A@B': { a: 100, h: 104 } };
  T('home ML wins by 4', B.gtGradeLeg({ sp: 'nba', game: 'A@B', market: 'ml', side: 'home' }, F) === true);
  T('away +3.5 covers a 4-point loss? no', B.gtGradeLeg({ sp: 'nba', game: 'A@B', market: 'spread', side: 'away', line: 3.5 }, F) === false);
  T('away +4 is a push', B.gtGradeLeg({ sp: 'nba', game: 'A@B', market: 'spread', side: 'away', line: 4 }, F) === 'push');
  T('over 203.5 hits on 204', B.gtGradeLeg({ sp: 'nba', game: 'A@B', market: 'total', side: 'over', line: 203.5 }, F) === true);
  T('no final yet: not graded', B.gtGradeLeg({ sp: 'nba', game: 'X@Y', market: 'ml', side: 'home' }, F) === null);
  /* 8 · his tickets */
  T('"T9 ML" on T20@T9 reads as the home moneyline', JSON.stringify(B.gtParseLeg({ sp: 'nba', g: 'T20@T9', pk: 'T9 ML', pr: -200 }, '2026-12-13')) === JSON.stringify({ sp: 'nba', game: 'T20@T9', date: '2026-12-13', price: -200, market: 'ml', side: 'home', line: null }));
  T('"Under 220.5" reads as a total', B.gtParseLeg({ sp: 'nba', g: 'A@B', pk: 'Under 220.5', pr: -110 }, '2026-12-12').side === 'under');
  T('"T3 +4.5" reads as the away spread', B.gtParseLeg({ sp: 'nba', g: 'T3@T18', pk: 'T3 +4.5', pr: -110 }, '2026-12-12').line === 4.5);
  const tix = { a: { src: 'mine', d: '2026-12-13', won: false, legs: [{ sp: 'nba', g: 'T20@T9', pk: 'T9 ML', pr: -200, h: 'L' }, { sp: 'nhl', g: 'C@D', pk: 'C ML', pr: -120, h: 'W' }] },
    b: { src: 'mine', d: '2026-12-12', won: true, legs: [{ sp: 'nba', g: 'T14@T16', pk: 'T14 ML', pr: -110, h: 'W' }, { sp: 'nhl', g: 'E@F', pk: 'E ML', pr: -120, h: 'W' }] },
    c: { src: 'system', d: '2026-12-12', won: false, legs: [] } };
  const A = B.gtAutopsy(tix, ctx);
  T('the autopsy reads only his own tickets', A.lost === 1 && A.won === 1, JSON.stringify(A));
  T('…the one-leg-off loss died on a red-flag leg', A.oneOff === 1 && A.oneOffRed === 1, JSON.stringify(A));
  T('…and names the leg and why', A.recent[0].killers[0].pk === 'T9 ML' && A.recent[0].killers[0].flags.includes('falling'), JSON.stringify(A.recent));
  /* 9 · the ledger */
  const V = [call({ voice: 'Sim', game: 'T5@T20', side: 'home', price: 140, graded: true, hit: false, units: -1, date: '2026-12-01' }),
    call({ voice: 'Judge', game: 'T5@T20', side: 'home', price: 140, graded: true, hit: false, units: -1, date: '2026-12-01' }),
    call({ voice: 'Sim', game: 'T3@T18', side: 'away', price: 120, graded: true, hit: true, units: 1.2, date: '2026-12-12' }),
    call({ voice: 'Kid', game: 'T3@T18', side: 'away', price: 120, graded: true, hit: true, units: 1.2, date: '2026-12-12' }),
    call({ voice: 'Sim', game: 'T14@T16', side: 'away', price: -110, graded: false, hit: null, date: '2026-12-12' })];
  const L = B.gtLedger(V, ctx, { isChar: v => v !== 'Kid' });
  T('backtest: two home-dog calls would cut, one per game counts once', L.back.all.cut.n === 2 && L.back.one.cut.n === 1, JSON.stringify(L.back));
  T('forward: the boosted call won, the kid is left out, ungraded calls wait', L.fwd.all.boost.n === 1 && L.fwd.all.boost.w === 1 && L.n === 3, JSON.stringify(L.fwd));
  /* 10 · the machine side, end to end, and shadow only */
  const store = { 'd4.voices': V.concat([call({ voice: 'Sim', game: 'T3@T18', side: 'away', price: 120, p: 0.55, cf: 0.55 }), call({ voice: 'Judge', game: 'T3@T18', side: 'away', price: 120, cf: 0.56 }),
      call({ voice: 'Sim', game: 'T14@T16', side: 'away', price: -110, cf: 0.6 }), call({ voice: 'Judge', game: 'T14@T16', side: 'away', price: -110, cf: 0.61 }), call({ voice: 'Sim', game: 'T5@T20', side: 'home', price: 140, cf: 0.5 })]),
    'd4.pwrhist': hist, 'd4.allfinals': finals, 'd4.closes': closes, 'd4.settled': tix,
    'd4.charparlays': { '2026-12-12': { by: { Sim: { voice: 'Sim', legs: [{ sp: 'nba', game: 'T5@T20', m: 'ml', sd: 'home', price: 140, p: 0.5 }, { sp: 'nba', game: 'T5@T20', m: 'total', sd: 'over', line: 220, price: -110, p: 0.55 }] } } } } };
  const E = box({ deskIdle: () => Promise.resolve(), healLog: () => {} }); Object.assign(E.store, store);
  E.gtTick(true).then(S => {
    T('the daily check runs and saves d4.gate', !!S && E.store['d4.gate'] === S);
    T('today: 7 character calls (the kid left out), 1 would cut, 3 would boost', S.today.n === 7 && S.today.cut === 1 && S.today.boost === 3, JSON.stringify(S.today));
    T('the Checkpoint slip is built from the clean and boosted calls', S.slips['2026-12-12'] && S.slips['2026-12-12'].legs.length === 2 && S.slips['2026-12-12'].legs[0].v === 'boost', JSON.stringify(S.slips));
    T('the Sim parlay breaks the rules: same game twice and a red-flag leg', S.parlays[0] && !S.parlays[0].ok && /two legs/.test(S.parlays[0].why.join()) && /red-flag/.test(S.parlays[0].why.join()), JSON.stringify(S.parlays));
    const H = E.checkpointsLogHtml();
    T('the Command Deck panel says shadow and shows the slip', /Checkpoints/.test(H) && /shadow/.test(H) && /Checkpoint slip/.test(H) && /1 in/.test(H), H.slice(0, 300));
    T('gtFlagsFor speaks plain words', JSON.stringify(E.gtFlagsFor(call({ game: 'T5@T20', side: 'home', price: 140 })).red) === JSON.stringify(['Home dog', 'Facing a top-10% team']), JSON.stringify(E.gtFlagsFor(call({ game: 'T5@T20', side: 'home', price: 140 }))));
    T('the file wires no live gate: isOfficial is never touched', !/isOfficial\s*=/.test(GT) && !/charParlay\w*\s*=|draftNight\w*\s*=/i.test(GT));
    T('it only wraps the Command Deck panel', (GT.match(/=function\(\)\{/g) || []).length === 1 && /engineRoomHtml=function/.test(GT));
    T('each sport page loads it after the Retreat, the Film Room and the Lab', ['nba', 'nfl', 'nhl', 'ncaab', 'cfb', 'mlb'].every(p => { const h = fs.readFileSync(path.join(W, p + '.html'), 'utf8'); const a = h.indexOf('min/desk-retreat.js'), g = h.indexOf('min/desk-gate.js'); return a > 0 && g > a; }));
    T('the minified copy is built', fs.existsSync(path.join(W, 'min/desk-gate.js')));
    console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exitCode = 1;
  }).catch(e => { T('the daily check runs', false, e.stack); console.log(`\n${pass} passed, ${fail} failed`); process.exitCode = 1; });
} catch (e) { T('suite ran', false, e.stack); console.log(`\n${pass} passed, ${fail} failed`); process.exitCode = 1; }
