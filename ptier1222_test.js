/* machine v3.5.93 · THE POWER TIER TALLY (desk-ptier.js). Dec 22, Chris: "#3 vs #15 and under … are the power rankings actually
   ranking teams correctly", then yes to a shadow tally of top 5 vs #15 or lower (moneyline and overs). Plain Node (vm), no browser.
   Synthetic fixtures, plus an optional replay of his synced history when a thedesk-data checkout sits beside the repo. */
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const W = fs.existsSync('/home/claude/work/desk-ptier.js') ? '/home/claude/work' : __dirname;
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
const SRC = fs.readFileSync(path.join(W, 'desk-ptier.js'), 'utf8');
const mk = (extra) => { const store = {}; const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, setInterval,
    window: { __NO_GATE__: 1 }, today: () => '2026-12-22', get: (k, d) => k in store ? store[k] : d, set: (k, v) => { store[k] = v; }, roGet: (k, d) => k in store ? store[k] : d, ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(SRC, ctx); ctx.__store = store; return ctx; };
const ctx = mk();
/* 1 · which games count */
T('top 5 at home vs #15 → home', ctx.ptrTop(15, 3) === 'home');
T('top 5 on the road vs #22 → away', ctx.ptrTop(5, 22) === 'away');
T('#6 vs #20, #3 vs #14, missing rank → not a tier game', ctx.ptrTop(20, 6) === null && ctx.ptrTop(3, 14) === null && ctx.ptrTop(null, 2) === null && ctx.ptrTop(2, 2) === null);
/* 2 · the live snapshot: only games that haven't started, ranks from the live board, lines saved */
const RK = { nba: { BOS: 2, WSH: 28, SA: 1, OKC: 8, LAL: 4, SAC: 30 }, nhl: { COL: 1, SJ: 31 }, nfl: {} };
const GM = { nba: [{ away: { abbr: 'WSH' }, home: { abbr: 'BOS' }, abstract: 'pre' }, { away: { abbr: 'OKC' }, home: { abbr: 'SA' }, abstract: 'pre' },
    { away: { abbr: 'LAL' }, home: { abbr: 'SAC' }, abstract: 'in' }], nhl: [{ away: { abbr: 'COL' }, home: { abbr: 'SJ' }, abstract: 'scheduled' }], nfl: [] };
const lines = (sp, g) => g.home.abbr === 'BOS' ? { mlH: { price: -900 }, mlA: { price: 600 }, ov: { line: 221.5, price: -110 } } : g.home.abbr === 'SJ' ? { mlA: { price: -260 }, ov: { line: 6, price: 105 } } : null;
const O = { games: sp => GM[sp], rank: (sp, ab) => RK[sp][ab] || null, lines };
{ const S = { games: {} }; const n = ctx.ptrSnap(S, '2026-12-22', O); const k = Object.keys(S.games).sort();
  T('snapshot saves the two tier games that haven\'t started', n === 2 && JSON.stringify(k) === JSON.stringify(['2026-12-22|nba|WSH@BOS', '2026-12-22|nhl|COL@SJ']), k);
  T('a started game (LAL@SAC) and a non-tier game (OKC@SA) are never saved', !k.some(x => /SAC|OKC/.test(x)));
  const b = S.games['2026-12-22|nba|WSH@BOS'], c = S.games['2026-12-22|nhl|COL@SJ'];
  T('saves both ranks, the top side, the top ML and the over at game time', b.ra === 28 && b.rh === 2 && b.top === 'home' && b.ml === -900 && b.ov.line === 221.5 && b.ov.price === -110 && b.src === 'live');
  T('road favourite: top side away, its ML', c.top === 'away' && c.ml === -260 && c.ov.price === 105);
  RK.nba.BOS = 7; ctx.ptrSnap(S, '2026-12-22', O);
  T('a rank change before the start drops a game that no longer qualifies', !S.games['2026-12-22|nba|WSH@BOS']); RK.nba.BOS = 2; }
/* 3 · catch-up from the finals: day-before ranks only, never the same day's */
const H = { nba: { '2026-12-19': { BOS: 3, WSH: 27, MIA: 10, NY: 9 }, '2026-12-20': { BOS: 12, WSH: 27 } }, nhl: { '2026-12-19': { COL: 2, SJ: 30 } } };
const F = { 'nba:WSH@BOS': { sport: 'nba', d: '2026-12-20', a: 101, h: 118 }, 'nhl:COL@SJ': { sport: 'nhl', d: '2026-12-20', a: 2, h: 3 },
  'nba:MIA@NY': { sport: 'nba', d: '2026-12-20', a: 99, h: 100 }, 'ncaab:DUKE@UNC': { sport: 'ncaab', d: '2026-12-20', a: 70, h: 60 },
  'nfl:KC@LV': { sport: 'nfl', d: '2026-12-21', a: 30, h: 10 } };
const CL = { '2026-12-20': { 'nba|WSH@BOS': { ml: { home: { close: -1000 } }, total: { over: { cl: 222, close: -105 } } },
  'nhl|COL@SJ': { ml: { away: { close: -240 } }, total: { over: { cl: 5, close: -110 } } } } };
{ const S = { games: {} }; const n = ctx.ptrBack(S, F, H, '2026-12-22', '2026-12-01');
  T('catch-up uses the day before (Dec 19: BOS #3), not the same day (Dec 20: BOS #12)', S.games['2026-12-20|nba|WSH@BOS'] && S.games['2026-12-20|nba|WSH@BOS'].rh === 3 && S.games['2026-12-20|nba|WSH@BOS'].src === 'hist');
  T('non-tier games, other sports and days with no saved ranks are left out', n === 2 && !S.games['2026-12-20|nba|MIA@NY'] && !Object.keys(S.games).some(k => /ncaab|nfl/.test(k)), Object.keys(S.games));
  const S2 = { games: {} }; ctx.ptrBack(S2, F, H, '2026-12-22', '2026-12-21');
  T('nothing before the start date', Object.keys(S2.games).length === 0);
  const S3 = { games: { '2026-12-19|nba|WSH@BOS': { d: '2026-12-19', sp: 'nba', game: 'WSH@BOS', top: 'home', src: 'live' } } }; ctx.ptrBack(S3, F, H, '2026-12-22', '2026-12-01');
  T('a late game saved live the night before is not saved twice', !S3.games['2026-12-20|nba|WSH@BOS']); }
/* 4 · grading at the closing price */
{ const S = ctx.ptrStep(null, F, H, CL, '2026-12-22', { from: '2026-12-01' }); const b = S.games['2026-12-20|nba|WSH@BOS'], c = S.games['2026-12-20|nhl|COL@SJ'];
  T('top team won at the closing ML; over 219 vs 222 lost', b.g === 1 && b.mlHit === true && b.mlPx === -1000 && b.ovRes === 'l' && b.ovLine === 222);
  T('road favourite lost 2-3; over 5 exactly is a push', c.mlHit === false && c.mlPx === -240 && c.ovRes === 'p');
  const r = ctx.ptrRec(S, '2026-12-01');
  T('record: ML 1-1 at closing prices, over 0-1-1', r.ml.w === 1 && r.ml.l === 1 && Math.abs(r.ml.u - (0.1 - 1)) < 1e-9 && r.ov.w === 0 && r.ov.l === 1 && r.ov.p === 1, JSON.stringify(r));
  const L = { games: { '2026-12-21|nhl|COL@SJ': { d: '2026-12-21', sp: 'nhl', game: 'COL@SJ', top: 'away', ml: -250, ov: { line: 6, price: 105 }, src: 'live' } } };
  const F2 = { 'nhl:COL@SJ': { sport: 'nhl', d: '2026-12-21', a: 5, h: 2 } };
  const S2 = ctx.ptrStep(L, F2, {}, {}, '2026-12-22', { from: '2026-12-01' }); const e = S2.games['2026-12-21|nhl|COL@SJ'];
  T('no captured close: grades at the price saved at game time', e.mlHit === true && e.mlPx === -250 && e.ovRes === 'w' && e.ovPx === 105);
  const S3 = ctx.ptrStep(S2, {}, {}, {}, '2026-12-22', { games: O.games, rank: O.rank, lines, from: '2026-12-01' });
  T('today waits for its final; a graded game is never redrawn', !S3.games['2026-12-22|nba|WSH@BOS'].g && S3.games['2026-12-21|nhl|COL@SJ'].mlHit === true);
  const S4 = ctx.ptrStep({ games: { '2026-12-10|nba|A@B': { d: '2026-12-10', sp: 'nba', game: 'A@B', top: 'home' } } }, {}, {}, {}, '2026-12-22', { from: '2026-12-01' });
  T('a game whose final never arrives drops out of the open count after 4 days', ctx.ptrRec(S4, '2026-12-01').open === 0); }
/* 5 · the panel and the wiring */
{ T('panel before the first read says so and shows the replay as not proof', /first read runs/.test(ctx.ptrLogHtml()) && /not proof/.test(ctx.ptrLogHtml()) && /45-12/.test(ctx.ptrLogHtml()));
  const c2 = mk({ engineRoomHtml: () => '<x>', sportGames: sp => GM[sp], pwrRank: sp => ({ by: Object.fromEntries(Object.entries(RK[sp]).map(([k, v]) => [k, { rank: v }])) }),
    voicesLines: lines, window: { __NO_GATE__: 1, __PTR_FROM__: '2026-12-01' } });
  T('wired into the Command Deck engine room after the old panels', /^<x>.*id="powerTier"/s.test(c2.engineRoomHtml()));
  c2.__store['d4.allfinals'] = F; c2.__store['d4.pwrhist'] = H; c2.__store['d4.closes'] = CL;
  c2.__store['d4.best5log'] = { x: 1 }; const before = JSON.stringify(c2.__store['d4.best5log']);
  c2.ptrTick(true).then(S => {
    T('tick saves today\'s board games, catches up and grades, and stores d4.ptier', !!S && c2.__store['d4.ptier'] === S && !!S.games['2026-12-22|nba|WSH@BOS'] && S.games['2026-12-20|nba|WSH@BOS'] && S.games['2026-12-20|nba|WSH@BOS'].g === 1);
    T('changes no pick: writes only d4.ptier', JSON.stringify(c2.__store['d4.best5log']) === before && Object.keys(c2.__store).sort().join() === 'd4.allfinals,d4.best5log,d4.closes,d4.ptier,d4.pwrhist');
    const S5 = { ...S, from: '2026-12-01' }; c2.__store['d4.ptier'] = S5;
    T('panel with a state shows the forward record and the latest games', /Forward record/.test(c2.ptrLogHtml()) && /Top team moneyline 1-1/.test(c2.ptrLogHtml()) && /ranks from the day before/.test(c2.ptrLogHtml()));
    replay(); });
}
/* 6 · optional: his synced history (thedesk-data beside the repo) */
function replay() {
  const dir = ['/home/claude/thedesk-data', path.join(__dirname, '..', 'thedesk-data')].find(d => fs.existsSync(path.join(d, 'meta.json')));
  if (!dir) { T('replay of the synced history (skipped: no thedesk-data checkout)', true); return done(); }
  const load = k => { const kd = path.join(dir, 'k', k); if (!fs.existsSync(kd)) return undefined; const parts = fs.readdirSync(kd).map(id => { try { return { id, v: JSON.parse(fs.readFileSync(path.join(kd, id), 'utf8')) }; } catch (e) { return null; } }).filter(Boolean);
    if (parts.some(p => p.id.startsWith('m.'))) { const o = {}; parts.sort((a, b) => a.id < b.id ? -1 : 1).forEach(p => Object.assign(o, p.v)); return o; }
    const p = parts.find(x => x.id === 'all'); return p ? p.v : (parts[0] && parts[0].v); };
  const F = load('d4.allfinals') || {}, H = load('d4.pwrhist') || {}, CL = load('d4.closes') || {};
  if (!H.nba || !H.nba['2026-12-01']) { T('replay (skipped: this checkout no longer holds the Dec 1 ranks)', true); return done(); }
  const S = ctx.ptrStep(null, F, H, CL, '2026-12-22', { from: '2026-12-02' }); const r = ctx.ptrRec(S, '2026-12-02', '2026-12-21');
  T(`replay Dec 2 to 21 from his finals: ${r.games} tier games, ML ${r.ml.w}-${r.ml.l} ${r.ml.u.toFixed(2)}u, over ${r.ov.w}-${r.ov.l}-${r.ov.p} ${r.ov.u.toFixed(2)}u`, r.games >= 40 && r.ml.w > r.ml.l, JSON.stringify(r));
  done(); }
function done() { console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f}/${out.length} pass`); process.exitCode = f ? 1 : 0; }
