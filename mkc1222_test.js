/* machine v3.5.92 · THE MARKET CHECK, A SHADOW BEST 3 (desk-mkc.js). Dec 22, Chris: Best 3 lost most of the past week; "looking for a
   calibration or new already proven ideology that works better for the best 3". Plain Node (vm), no browser needed.
   Synthetic fixtures, plus an optional replay of his synced history when a thedesk-data checkout sits beside the repo. */
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const W = fs.existsSync('/home/claude/work/desk-mkc.js') ? '/home/claude/work' : __dirname;
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
const SRC = fs.readFileSync(path.join(W, 'desk-mkc.js'), 'utf8');
const mk = (extra) => { const store = {}; const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, setInterval,
    window: { __NO_GATE__: 1 }, today: () => '2026-12-22', get: (k, d) => k in store ? store[k] : d, set: (k, v) => { store[k] = v; }, roGet: (k, d) => k in store ? store[k] : d,
    dayShift: (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(SRC, ctx); ctx.__store = store; return ctx; };
const ctx = mk();
/* 1 · the move from the open to the lock price, in chance points toward the side */
{ const CL = { '2026-12-20': { 'nhl|A@B': { ml: { home: { open: -150, close: -170 }, away: { open: 130, close: 150 } },
      spread: { home: { open: -110, close: -105, ol: -1.5, cl: -1.5 } }, total: { over: { open: -110, close: -110, ol: 6, cl: 6.5 } } },
    'nba|C@D': { spread: { away: { open: -110, close: -110, ol: 6, cl: 3.5 }, home: { open: -110, close: -110, ol: -6, cl: -3.5 } },
      total: { over: { open: -110, close: -110, ol: 220, cl: 222 }, under: { open: -110, close: -110, ol: 220, cl: 222 } } } } };
  const mv = c => ctx.mkcMove({ date: '2026-12-20', ...c }, CL);
  T('ML shortened -150 → -170: market moved toward it (+2.96 pts)', Math.abs(mv({ sp: 'nhl', game: 'A@B', market: 'ml', side: 'home', price: -170 }) - 2.96) < 0.01);
  T('ML drifted +130 → +150: market moved away from it', mv({ sp: 'nhl', game: 'A@B', market: 'ml', side: 'away', price: 150 }) < 0);
  T('spread +6 → +3.5 for the dog: toward it (2.5 pts × 3 = +7.5)', mv({ sp: 'nba', game: 'C@D', market: 'spread', side: 'away', line: 3.5, price: -110 }) === 7.5);
  T('spread -6 → -3.5 for the favourite: away from it (-7.5)', mv({ sp: 'nba', game: 'C@D', market: 'spread', side: 'home', line: -3.5, price: -110 }) === -7.5);
  T('total 220 → 222: toward the over, away from the under', mv({ sp: 'nba', game: 'C@D', market: 'total', side: 'over', line: 222, price: -110 }) === 6 &&
    mv({ sp: 'nba', game: 'C@D', market: 'total', side: 'under', line: 222, price: -110 }) === -6);
  T('puck line on the same number reads the price (no line move)', mv({ sp: 'nhl', game: 'A@B', market: 'spread', side: 'home', line: -1.5, price: -110 }) === 0);
  T('no open on file → null (never counted as toward)', mv({ sp: 'nfl', game: 'X@Y', market: 'ml', side: 'home', price: -150 }) === null &&
    ctx.mkcMove({ date: '2026-12-21', sp: 'nhl', game: 'A@B', market: 'ml', side: 'home', price: -170 }, CL) === null); }
/* 2 · one day's shadow card */
const D = '2026-12-20';
const CL2 = { [D]: { 'nhl|A@B': { ml: { home: { open: -150 }, away: { open: 130 } } }, 'nhl|E@F': { ml: { home: { open: -120 }, away: { open: 100 } } },
  'nba|G@H': { total: { over: { open: -110, ol: 220 }, under: { open: -110, ol: 220 } } }, 'ncaab|I@J': { ml: { home: { open: -200 } } },
  'nfl|K@L': { ml: { home: { open: -110 } } }, 'ncaab|M@N': { ml: { away: { open: -105 } } } } };
const call = (o) => ({ date: D, market: 'ml', graded: false, ...o });
const V2 = [
  call({ sp: 'nhl', game: 'A@B', side: 'home', price: -170, cf: 0.66, voice: 'Sim' }),            // toward, 66%
  call({ sp: 'nhl', game: 'A@B', side: 'home', price: -170, cf: 0.70, voice: 'Judge' }),          // same side, 2nd caller → 68% mean
  call({ sp: 'nhl', game: 'A@B', side: 'away', price: 150, cf: 0.63, voice: 'Dog' }),             // away from it → out
  call({ sp: 'nhl', game: 'E@F', side: 'home', price: -150, cf: 0.64, voice: 'Sim' }),            // toward (+5.5)
  call({ sp: 'nba', game: 'G@H', market: 'total', side: 'over', line: 222, price: -110, cf: 0.80, voice: 'Covers' }),  // toward +6, best cf
  call({ sp: 'nba', game: 'G@H', market: 'total', side: 'under', line: 222, price: -110, cf: 0.90, voice: 'Scout' }),  // away → out
  call({ sp: 'ncaab', game: 'I@J', side: 'home', price: -250, cf: 0.85, voice: 'Sim' }),          // price past -200 → out
  call({ sp: 'nfl', game: 'K@L', side: 'home', price: -130, cf: 0.61, voice: 'Sim' }),            // under the 62% floor → out
  call({ sp: 'ncaab', game: 'M@N', side: 'away', price: -125, cf: 0.75, voice: 'H_L2e1' }),       // a heir: not a character here → out
  call({ sp: 'nhl', game: 'O@P', side: 'home', price: -130, cf: 0.90, voice: 'Sim' }),            // no open on file → out
];
const isChar = v => !/^H_/.test(v);
{ const r = ctx.mkcDay(V2, CL2, D, { isChar });
  const keys = r.picks.map(p => p.game + ' ' + p.side);
  T('three seats: best confidence first among calls the market moved toward', JSON.stringify(keys) === JSON.stringify(['G@H over', 'A@B home', 'E@F home']), keys);
  T('a side takes the mean confidence of its callers (68%)', r.picks[1].cf === 0.68 && r.picks[1].n === 2);
  T('moved-against, past -200, under 62%, a heir and no-open calls never seat', !keys.some(k => /away|under|I@J|K@L|M@N|O@P/.test(k)));
  T('the card counts its candidates and the ones with no open line', r.cands === 6 && r.noOpen === 1, JSON.stringify({ c: r.cands, n: r.noOpen }));
  const r2 = ctx.mkcDay(V2.filter(c => !/A@B|E@F|G@H/.test(c.game)), CL2, D, { isChar });
  T('no fills: a day with nothing moved toward leaves the card empty', r2.picks.length === 0);
  const V3 = V2.concat([call({ sp: 'nhl', game: 'A@B', market: 'spread', side: 'home', line: -1.5, price: -110, cf: 0.99, voice: 'Power' })]);
  const CL3 = JSON.parse(JSON.stringify(CL2)); CL3[D]['nhl|A@B'].spread = { home: { open: -125, ol: -1.5 } };
  const r3 = ctx.mkcDay(V3, CL3, D, { isChar });
  T('one seat per game (the puck line and the ML of A@B never both sit)', r3.picks.filter(p => p.game === 'A@B').length === 1 && r3.picks.length === 3); }
/* 3 · the step over the ledger: today waits, old days freeze, grades come from the ledger */
{ const V = V2.map(c => ({ ...c })).concat([call({ date: '2026-12-22', sp: 'nhl', game: 'A@B', side: 'home', price: -170, cf: 0.9, voice: 'Sim' })]);
  V.forEach(c => { if (c.game === 'A@B' && c.side === 'home' && c.date === D) { c.graded = true; c.hit = true; } if (c.game === 'G@H' && c.side === 'over') { c.graded = true; c.hit = false; } if (c.game === 'E@F') { c.graded = true; c.push = true; } });
  const S = ctx.mkcStep(null, V, CL2, '2026-12-22', { isChar, dayShift: ctx.dayShift });
  T('today is never read (its finals are not in)', !S.days['2026-12-22']);
  const P = S.days[D].picks;
  T('graded from the ledger: win, loss and push', P.find(p => p.game === 'A@B').hit === true && P.find(p => p.game === 'G@H').hit === false && P.find(p => p.game === 'E@F').push === true);
  T('a day 2 days back with a missing open stays open to a later read', S.days[D].frz === false);
  const S2 = ctx.mkcStep(S, V, CL2, '2026-12-24', { isChar, dayShift: ctx.dayShift });
  T('three days back it freezes; a frozen day is never redrawn', S2.days[D].frz === true && ctx.mkcStep(S2, [], {}, '2026-12-30', { isChar, dayShift: ctx.dayShift }).days[D].picks.length === 3);
  const rec = ctx.mkcRec(P);
  T('record: 1-1-1 and units at the lock price', rec.w === 1 && rec.l === 1 && rec.p === 1 && Math.abs(rec.u - (100 / 170 - 1)) < 1e-9);
  const log = { [D]: { picks: [{ main: true, price: -110, hit: true }, { main: false, price: -200, hit: false }, { main: true, price: 120, hit: false }] } };
  const C = ctx.mkcCompare(S, log, '2026-12-01');
  T('compare: the live Best 3 counts only its main picks, the same days', C.live.n === 2 && C.live.w === 1 && C.shadow.n === 2); }
/* 4 · the panel and the wiring */
{ T('panel before the first read says so and shows the replay', /first read runs/.test(ctx.mkcLogHtml()) && /shadow Best 3/.test(ctx.mkcLogHtml()) && /not proof/.test(ctx.mkcLogHtml()));
  const c2 = mk({ engineRoomHtml: () => '<x>', VOICES_KEY: 'd4.voices', CLOSES_KEY: 'd4.closes', CHARS: { Sim: {}, Judge: {}, Covers: {}, H_L2e1: { kid: 1 } }, META_VOICES: new Set(['Banker']), window: { __NO_GATE__: 1 } });
  T('wired into the Command Deck engine room after the old panels', /^<x>.*id="marketCheck"/s.test(c2.engineRoomHtml()));
  c2.__store['d4.voices'] = V2.map(c => ({ ...c, graded: true, hit: true })); c2.__store['d4.closes'] = CL2;
  c2.mkcTick(true).then(S => {
    T('tick reads the ledger and the captured lines, skips heirs (not CHARS kids) and stores d4.mkc', !!S && c2.__store['d4.mkc'] === S && S.days[D].picks.length === 3 && S.days[D].picks.every(p => p.hit === true));
    T('panel with a state shows the forward record and the last day read', /Last day read, 2026-12-20/.test(c2.mkcLogHtml()) && /Live Best 3, same days/.test(c2.mkcLogHtml()));
    T('changes no pick: never writes the Best 3 log', !('d4.best5log' in c2.__store));
    replay(); });
}
/* 5 · optional: his synced history (thedesk-data beside the repo) gives the numbers the panel quotes */
function replay() {
  const dir = ['/home/claude/thedesk-data', path.join(__dirname, '..', 'thedesk-data')].find(d => fs.existsSync(path.join(d, 'meta.json')));
  if (!dir) { T('replay of the synced history (skipped: no thedesk-data checkout)', true); return done(); }
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')); const load = k => { const kd = path.join(dir, 'k', k); if (!fs.existsSync(kd)) return undefined;
    const parts = fs.readdirSync(kd).map(id => { try { return { id, v: JSON.parse(fs.readFileSync(path.join(kd, id), 'utf8')) }; } catch (e) { return null; } }).filter(Boolean);
    const ord = meta.ord && meta.ord[k] != null ? meta.ord[k] : null;
    if (Array.isArray(ord)) { const isMap = parts.some(p => p.id.startsWith('m.')); const Q = new Map(); parts.forEach(p => Q.set(p.id, { i: 0, a: isMap ? Object.entries(p.v || {}) : (Array.isArray(p.v) ? p.v : []) }));
      const A = [], O = {}; const put = x => { if (isMap) O[x[0]] = x[1]; else A.push(x); }; ord.forEach(([id, n]) => { const q = Q.get(id); if (!q) return; for (let c = 0; c < n && q.i < q.a.length; c++) put(q.a[q.i++]); });
      Q.forEach(q => { while (q.i < q.a.length) put(q.a[q.i++]); }); return isMap ? O : A; }
    if (parts.some(p => p.id.startsWith('m.'))) { const o = {}; parts.sort((a, b) => a.id < b.id ? -1 : 1).forEach(p => Object.assign(o, p.v)); return o; }
    const p = parts.find(x => x.id === 'all'); return p ? p.v : undefined; };
  const V = load('d4.voices') || [], CL = load('d4.closes') || {}, log = load('d4.best5log') || {};
  const CH = new Set(['Sim', 'Judge', 'Coach', 'Most common', 'Pred', 'Covers', 'Trends', 'Consensus', 'Power', 'Dog', 'Scout']);
  const S = ctx.mkcStep(null, V, CL, '2026-12-22', { isChar: v => CH.has(v), dayShift: ctx.dayShift });
  const C = ctx.mkcCompare(S, log, '2026-11-20', '2026-12-21');
  const days = V.length && V.reduce((m, x) => String(x.date) < m ? String(x.date) : m, '9') <= '2026-11-20';
  if (!days) { T('replay (skipped: this checkout no longer reaches Nov 20)', true); return done(); }
  T('replay Nov 20 to Dec 21: market check 63 picks 38-25 +3.72u', C.shadow.n === 63 && C.shadow.w === 38 && Math.abs(C.shadow.u - 3.72) < 0.01, JSON.stringify(C.shadow));
  T('replay, same days: live Best 3 67 picks 39-28 -0.82u', C.live.n === 67 && C.live.w === 39 && Math.abs(C.live.u + 0.82) < 0.01, JSON.stringify(C.live));
  done(); }
function done() { console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f}/${out.length} pass`); process.exitCode = f ? 1 : 0; }
