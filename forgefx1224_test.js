/* v3.5.102 · Dec 24, Chris: "What happened to the filters we created this week and why aren't they on the public app". The public app's
   five character filters (Quick Pick, Dec 13) on the machine's 🎟 Ticket Forge: each narrows the pool the three tickets come from, more
   than one on means all of them, and each leg says why it made the cut. Pure parts, made-up board. */
const path = require('path'); const F = require(path.join(__dirname, 'desk-forge.js'));
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 500))); };
const L = (sp, game, mk, side, cf, who, o = {}) => ({ id: [sp, game, mk, side].join('|'), sp, game, mk, side, pick: game + ' ' + side, price: o.price ?? -110, dec: 1.91, cf, who, line: o.line ?? null, ...(o.prop ? { prop: true } : {}) });
const pool = [L('nba', 'BOS@NYK', 'spread', 'home', .74, ['Judge', 'Scout']), L('nba', 'LAL@GSW', 'total', 'under', .71, ['Coach']), L('nhl', 'MIN@CHI', 'ml', 'away', .69, ['Power', 'Judge']),
  L('ncaab', 'DUKE@UNC', 'spread', 'away', .66, ['Covers']), L('nba', 'BOS@NYK', 'prop', 'Tatum', .80, ['Judge', 'Scout'], { prop: true })];
for (let i = 0; i < 12; i++) pool.push(L('nba', 'G' + i + '@H' + i, 'ml', 'home', .60 + i * .001, ['Sim']));
const ctx = { par: new Set(['nba|LAL@GSW|total|under', 'nhl|MIN@CHI|ml|away']), pr: [['Judge', 'Scout', 14, 5, 6.2]], wk: { 'nba|total|under': ['Coach', 5, 1, 3.4], 'ncaab|spread|dog': ['Covers', 7, 2, 4.1] },
  lane: l => l.sp === 'nba' && l.mk === 'total' && l.side === 'under' ? 'nba|total|under' : l.sp === 'ncaab' && l.mk === 'spread' ? 'ncaab|spread|dog' : l.sp + '|' + l.mk + '|x', sn: (v, l) => v === 'Power' && l.sp === 'nhl', name: v => 'The ' + v };
const ids = R => R.map(l => l.game + '|' + l.mk).sort().join(',');
T('the five filters, in the public app\'s order', F.FORGE_FX.map(x => x[0]).join(',') === 'cp,pr,hi,sn,wk');
T('nothing on leaves the pool as it is', F.forgeFx(pool, {}, ctx).length === pool.length);
T('🧩 Character parlays: only legs on a character\'s parlay today (never a prop)', ids(F.forgeFx(pool, { cp: true }, ctx)) === 'LAL@GSW|total,MIN@CHI|ml', ids(F.forgeFx(pool, { cp: true }, ctx)));
T('🤝 Proven pairs: both of a winning pair on the leg', ids(F.forgeFx(pool, { pr: true }, ctx)) === 'BOS@NYK|prop,BOS@NYK|spread', ids(F.forgeFx(pool, { pr: true }, ctx)));
T('🔥 Top confidence: the 10 most confident legs', F.forgeFx(pool, { hi: true }, ctx).length === 10 && F.forgeFx(pool, { hi: true }, ctx).every(l => l.cf >= .603));
T('🎯 Sniper calls only: a character with Sniper status in that lane is on it', ids(F.forgeFx(pool, { sn: true }, ctx)) === 'MIN@CHI|ml');
T('📅 Week\'s lane leaders: the lane\'s leader this week is on it', ids(F.forgeFx(pool, { wk: true }, ctx)) === 'DUKE@UNC|spread,LAL@GSW|total', ids(F.forgeFx(pool, { wk: true }, ctx)));
T('two on means a leg passes both', ids(F.forgeFx(pool, { cp: true, wk: true }, ctx)) === 'LAL@GSW|total');
T('no bx yet: pairs and lane leaders leave nothing rather than everything', F.forgeFx(pool, { pr: true }, { ...ctx, pr: [] }).length === 0 && F.forgeFx(pool, { wk: true }, { ...ctx, wk: {} }).length === 0);
T('each leg says why it made the cut', F.forgeFxWhy(pool[1], { wk: true, cp: true }, ctx) === '📅 The Coach leads this lane this week 5–1 · 🧩 on a character parlay' && /🤝 The Judge \+ The Scout 14–5 together/.test(F.forgeFxWhy(pool[0], { pr: true }, ctx)), F.forgeFxWhy(pool[1], { wk: true, cp: true }, ctx));
T('the tickets still build from what the filters leave (Safe takes the 2 most confident on different games)', (() => { const t = F.forgeTickets(F.forgeFx(pool, { pr: true }, ctx), {}); return t.safe.legs.length === 0 && /Needs 2 legs/.test(t.safe.short); })());
T('…and with enough legs they build as before', (() => { const t = F.forgeTickets(F.forgeFx(pool, { hi: true }, ctx), {}); return t.safe.legs.length === 2 && t.bal.legs.length === 4; })());
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
