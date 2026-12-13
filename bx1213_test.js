/* v3.5.80 · Dec 13, Chris: Quick Pick's 🤝 Proven pairs and 📅 Week's lane leaders read board.bx, which the machine now publishes with the
   board: pr, the pairs that won together when they agreed (last 60 days, 10+, 55%+, up units, best 12); wk, each lane's best character over
   the last 7 days (3+ graded, up units). pubBx runs here on a made-up ledger with the machine's own laneType/specKeys. */
const fs = require('fs'), path = require('path');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8'), sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i)); };
const fx = cut(core, 'function pubBx(V,d){', '\nfunction pubBoard0('), lt = (s0 => s0.slice(0, s0.indexOf('return null;}') + 13))(cut(sh, 'function laneType(', '\nfunction specVenue')), sk = cut(sh, 'function specKeys(', '\nfunction specTable');
T('pubBx, laneType and specKeys are where the test expects them', fx.length > 500 && lt.length > 100 && sk.length > 100);
const st = cut(sh, 'function specVenue(', '\n');
const CHARS = { Judge: {}, Scout: {}, Covers: {}, Blend: {}, Ghost: {} }, META_VOICES = new Set(['Brain', 'Blend', 'Banker']);
const stubs = { CHARS, META_VOICES, shownV: v => v !== 'Ghost', mkNorm: m => m === 'moneyline' ? 'ml' : m === 'pl' ? 'spread' : m, charName: v => 'The ' + v,
  dayShift: (d, n) => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); } };
const pubBx = new Function(...Object.keys(stubs), (st || 'function specVenue(){return null;}') + '\n' + lt + '\n' + sk + '\n' + fx + '; return pubBx;')(...Object.values(stubs));
const D = '2026-12-13', day = n => stubs.dayShift(D, -n);
const V = []; let g = 0;
const row = (voice, n, side, hit, o = {}) => V.push({ voice, sp: 'nba', game: o.game || 'G' + n, date: day(n), market: o.market || 'spread', side, price: o.price ?? -110, line: o.line ?? -4.5, graded: true, hit, push: !!o.push, units: hit ? 0.91 : -1 });
/* Judge + Scout agree 12 times over 40 days: 9–3 together */
for (let i = 0; i < 12; i++) { row('Judge', 2 + i * 3, 'home', i % 4 !== 3); row('Scout', 2 + i * 3, 'home', i % 4 !== 3); }
/* Judge + Covers agree 12 times: 5–7 */
for (let i = 0; i < 12; i++) { const n = 3 + i * 3; row('Judge', n, 'away', i < 5, { game: 'H' + n }); row('Covers', n, 'away', i < 5, { game: 'H' + n }); }
/* Blend (a meta voice), Ghost (hidden) and a pair 70 days back never count */
for (let i = 0; i < 12; i++) { row('Blend', 2 + i * 3, 'home', true); row('Ghost', 2 + i * 3, 'home', true); }
for (let i = 0; i < 12; i++) { row('Scout', 62 + i, 'home', true, { game: 'Z' + i }); row('Covers', 62 + i, 'home', true, { game: 'Z' + i }); }
/* the last 7 days, NBA unders: Scout 4–1, Covers 2–1, Judge 2–0 (only 2 graded) */
const un = (v, n, hit, k) => row(v, n, 'under', hit, { market: 'total', line: 220.5, game: 'U' + k });
[1, 1, 1, 1, 0].forEach((h, k) => un('Scout', 1 + k, !!h, 'S' + k)); [1, 1, 0].forEach((h, k) => un('Covers', 1 + k, !!h, 'C' + k)); [1, 1].forEach((h, k) => un('Judge', 1 + k, !!h, 'J' + k));
/* 8 days back is outside the week; today's calls aren't graded yet and today never counts */
un('Covers', 8, true, 'old1'); un('Covers', 9, true, 'old2'); un('Covers', 10, true, 'old3');
const bx = pubBx(V, D);
T('pr: Judge + Scout are a proven pair, 9–3 together', bx.pr.length === 1 && bx.pr[0][0] === 'Judge' && bx.pr[0][1] === 'Scout' && bx.pr[0][2] === 9 && bx.pr[0][3] === 3 && bx.pr[0][4] > 0, JSON.stringify(bx.pr));
T('pr: a losing pair, a meta voice, a hidden one and calls older than 60 days stay out', !bx.pr.some(o => o.includes('Covers') || o.includes('Blend') || o.includes('Ghost')), JSON.stringify(bx.pr));
T('wk: Scout leads NBA unders this week, 4–1', JSON.stringify(bx.wk['nba|total|under']) === JSON.stringify(['Scout', 4, 1, 2.6]), JSON.stringify(bx.wk));
T('wk: Judge’s 2–0 is too few, Covers’ older wins don’t count', bx.wk['nba|total|under'][0] === 'Scout');
T('wk: the lane keys are the board’s own (sp|market|type)', Object.keys(bx.wk).every(k => /^nba\|(ml|spread|total)\|(fav|dog|over|under)$/.test(k)), Object.keys(bx.wk));
T('nm carries every name bx uses', bx.nm.Judge === 'The Judge' && bx.nm.Scout === 'The Scout');
T('a split result counts for neither', (() => { const V2 = []; for (let i = 0; i < 12; i++) { V2.push({ voice: 'Judge', sp: 'nba', game: 'Q' + i, date: day(i + 1), market: 'spread', side: 'home', price: -110, line: -3, graded: true, hit: true, units: 0.9 }, { voice: 'Scout', sp: 'nba', game: 'Q' + i, date: day(i + 1), market: 'spread', side: 'home', price: -110, line: -4, graded: true, hit: false, units: -1 }); } return pubBx(V2, D).pr.length === 0; })());
T('an empty ledger gives an empty bx', (() => { const b = pubBx([], D); return b.pr.length === 0 && Object.keys(b.wk).length === 0; })());
T('the board carries bx from the last side run (v3.5.81: never built while the board is)', core.includes('const bx=pubBxLater(V,d);') && core.includes('...(bx?{bx}:{})};}') && !/pubBoard0\(V,d\)\{[^]*?pubBx\(V,d\)[^]*?\n  return\{d,games/.test(core));
{ const lat = cut(core, 'let PUB_BX=', '\nfunction pubBoard0('); const timers = []; const ctx = { setTimeout: (f, ms) => timers.push([f, ms]), pubBx: () => ({ pr: [1], wk: {}, nm: {} }), Date };
  const PL = new Function(...Object.keys(ctx), lat + '; return pubBxLater;')(...Object.values(ctx));
  const a1 = PL([], D), a2 = PL([], D);
  T('v3.5.81: the first board goes out with no bx and one side run waits 20 s', a1 === null && a2 === null && timers.length === 1 && timers[0][1] === 20e3);
  timers[0][0](); const a3 = PL([], D);
  T('v3.5.81: after the side run the board carries it, with no new run for 30 minutes', a3 && a3.pr.length === 1 && timers.length === 1);
  T('v3.5.81: a new day starts a new run and carries nothing stale', PL([], '2026-12-14') === null && timers.length === 2); }
const mn = fs.readFileSync(path.join(W, 'min/desk-core.js'), 'utf8');
T('the minified machine has it too', mn.includes('pubBx') || /bx:/.test(mn));
const bj = JSON.parse(fs.readFileSync(path.join(W, 'build.json'), 'utf8')), pb = (sh.match(/PAGE_BUILD='(\w+)',DESK_VER='([\d.]+)'/) || []);
T('machine 3.5.80+ (3.5.81+ for the side run) and build.json agrees', bj.build === pb[1] && bj.ver === pb[2] && pb[2].split('.').map(Number)[2] >= 80, [bj, pb.slice(1)]);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
