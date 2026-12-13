/* v129 · Dec 13, 11:12 AM, Chris: Quick Pick's 🎛 Filters get the characters' row — 🧩 Character parlays, 🤝 Proven pairs, 🔥 Top
   confidence, 🎯 Sniper calls only (unchanged), 📅 Week's lane leaders. desk/qpx.js is pure, so it runs here as is; qpPass runs with stubs.
   The filters only choose which legs the builder offers: nothing here writes a pick, a record or the freeze. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const M = await import(path.join(W, 'desk/qpx.js'));
const { QX, qx, qxWhy, mkOf, sideOf, parlayLegs } = M;
const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), qsrc = fs.readFileSync(path.join(W, 'desk/qpx.js'), 'utf8'), hist = fs.readFileSync(path.join(W, 'desk/HISTORY.md'), 'utf8');
/* reading a leg's words */
T('market from the words: ML, spread, total, a bare team, a pick’em', mkOf('BOS ML') === 'ml' && mkOf('BOS -3.5') === 'spread' && mkOf('Over 220.5') === 'total' && mkOf('u44') === 'total' && mkOf('BOS') === 'ml' && mkOf('NYG PK') === 'spread' && mkOf('BOS +150') === 'ml' && mkOf('') === null);
T('side from the game', sideOf('NYK@BOS', 'BOS -3.5', 'spread') === 'home' && sideOf('NYK@BOS', 'NYK ML', 'ml') === 'away' && sideOf('NYK@BOS', 'Under 220', 'total') === 'under' && sideOf('NYK@BOS', 'LAL ML', 'ml') === null);
T('the row is in Chris’s order, Sniper fourth', QX.map(x => x[0]).join(',') === 'cp,pr,hi,sn,wk', QX);
/* a board, a feed and a pool like the app builds */
const G = (n, sp = 'nba') => ({ sp, game: `A${n}@H${n}` });
const call = (v, p, k, o) => ({ v, p, r: k ? { k, lab: k } : null, o: o ? 1 : 0 });
const leg = (n, mk, side, calls, sp = 'nba') => ({ k: 'g' + n, mk, side, sp, t: 0, game: `A${n}@H${n}`, price: -110, b: G(n, sp), calls, on: calls.length, all: calls.length });
const pool = [
  leg(1, 'spread', 'home', [call('Judge', 0.71, 'nba|spread|fav'), call('Scout', 0.66, 'nba|spread|fav')]),
  leg(1, 'total', 'over', [call('Covers', 0.58, 'nba|total|over')]),
  leg(2, 'ml', 'away', [call('Judge', 0.62, 'nba|ml|dog'), call('Covers', 0.6, 'nba|ml|dog')]),
  leg(3, 'spread', 'away', [call('Scout', 0.81, 'nba|spread|dog')]),
  leg(4, 'total', 'under', [call('Scout', 0.77, 'nba|total|under'), call('Judge', 0.55, 'nba|total|under')]),
  leg(5, 'total', 'under', [call('Scout', 0.74, 'nba|total|under')]),
  leg(6, 'total', 'under', [call('Scout', 0.73, 'nba|total|under')]),
  leg(7, 'total', 'under', [call('Scout', 0.72, 'nba|total|under')]),
  leg(8, 'ml', 'home', [call('Covers', 0.7, 'nba|ml|fav')]),
  leg(9, 'ml', 'home', [call('Covers', 0.69, 'nba|ml|fav')]),
  leg(10, 'ml', 'home', [call('Covers', 0.68, 'nba|ml|fav')]),
  leg(11, 'ml', 'home', [call('Covers', 0.67, 'nba|ml|fav')]),
  leg(12, 'ml', 'home', [call('Covers', 0.52, 'nba|ml|fav')])];
const B = { d: '2026-12-13', cast: { Judge: { name: 'The Judge' }, Scout: { name: 'The Scout' }, Covers: { name: 'Covers' } },
  bx: { pr: [['Judge', 'Scout', 14, 5, 6.2]], wk: { 'nba|total|under': ['Scout', 6, 1, 4.6], 'nba|ml|fav': ['Covers', 4, 2, 1.1] }, nm: { Judge: 'The Judge' } } };
const feed = { characters: [{ v: 'Scout', name: 'The Scout', sgp: { sp: 'nba', game: 'A3@H3', legs: [{ pick: 'A3 +4.5' }, { kind: 'prop', pick: 'Star 25+ pts' }] } },
  { v: 'Covers', name: 'Covers', sgp: { hidden: true, sp: 'nba', n: 4 } }],
  vip: { parlays: [{ who: 'The Judge', v: 'Judge', legs: [{ sp: 'nba', game: 'A1@H1', pick: 'H1 -6.5' }, { sp: 'nba', game: 'A2@H2', pick: 'A2 ML' }] },
    { who: 'Covers', v: 'Covers', skill: true, legs: [{ sp: 'nba', game: 'A9@H9', pick: 'H9 ML' }] },
    { who: 'Covers', v: 'Covers', px: true, legs: [{ sp: 'nba', game: 'A8@H8', pick: 'H8 ML' }] }],
    banker: { legs: [{ sp: 'nba', game: 'A4@H4', pick: 'Under 221.5' }] } } };
const F0 = { sn: false, cp: false, pr: false, hi: false, wk: false };
const ids = F => pool.filter(x => qx(x, { ...F0, ...F }, feed, B, pool)).map(x => x.k + ':' + x.mk);
T('with all five off, every leg stays', ids({}).length === pool.length);
const PL = parlayLegs(feed);
T('🧩 reads the game parlay, the strong-suit ticket, the Banker and an open Signature Game SGP (its game legs only)', PL.has('nba|A1@H1|spread|home') && PL.has('nba|A2@H2|ml|away') && PL.has('nba|A9@H9|ml|home') && PL.has('nba|A4@H4|total|under') && PL.has('nba|A3@H3|spread|away'), [...PL.keys()]);
T('🧩 leaves out the prop parlay and a sealed SGP', !PL.has('nba|A8@H8|ml|home') && PL.size === 5, [...PL.keys()]);
T('🧩 Character parlays keeps exactly the legs on a parlay', ids({ cp: true }).join() === 'g1:spread,g2:ml,g3:spread,g4:total,g9:ml', ids({ cp: true }));
T('🧩 a character build keeps only that character’s own parlay legs', !qx({ ...pool[0], v: 'Scout' }, { ...F0, cp: true }, feed, B, pool) && qx({ ...pool[0], v: 'Judge' }, { ...F0, cp: true }, feed, B, pool));
T('🤝 Proven pairs: both of a proven pair on the side', ids({ pr: true }).join() === 'g1:spread,g4:total', ids({ pr: true }));
T('🤝 a pair that isn’t proven keeps nothing (Judge + Covers)', !ids({ pr: true }).includes('g2:ml'));
const hi = ids({ hi: true });
T('🔥 Top confidence: the 10 legs with the most confident character', hi.length === 10 && !hi.includes('g1:total') && !hi.includes('g12:ml') && hi.includes('g3:spread') && hi.includes('g11:ml'), hi);
T('🔥 a tie at the 10th stays in', (() => { const P2 = pool.concat([leg(13, 'ml', 'away', [call('Judge', 0.67, 'nba|ml|dog')])]); return P2.filter(x => qx(x, { ...F0, hi: true }, feed, B, P2)).length === 11; })());
const wk = ids({ wk: true });
T('📅 Week’s lane leaders: each leader’s 3 most confident calls in the lanes it leads', wk.join() === 'g4:total,g5:total,g6:total,g8:ml,g9:ml,g10:ml', wk);
T('📅 a leader’s 4th call and a non-leader’s call stay out', !wk.includes('g7:total') && !wk.includes('g11:ml') && !wk.includes('g3:spread'));
T('filters stack (🤝 and 📅 together)', ids({ pr: true, wk: true }).join() === 'g4:total', ids({ pr: true, wk: true }));
T('no bx on the board yet (an older machine): 🤝 and 📅 keep nothing, the others still work', (() => { const B2 = { ...B, bx: undefined };
  return pool.filter(x => qx(x, { ...F0, pr: true }, feed, B2, pool)).length === 0 && pool.filter(x => qx(x, { ...F0, wk: true }, feed, B2, pool)).length === 0 && pool.filter(x => qx(x, { ...F0, hi: true }, feed, B2, pool)).length === 10; })());
T('a members-free feed (no vip): 🧩 keeps only open SGP legs', pool.filter(x => qx(x, { ...F0, cp: true }, { characters: feed.characters }, B, pool)).map(x => x.k).join() === 'g3');
/* what the leg says */
qx(pool[4], { ...F0, pr: true, wk: true, hi: true, cp: true }, feed, B, pool);
const w = qxWhy(pool[4], 'The Scout · 77% sure', { ...F0, pr: true, wk: true, hi: true, cp: true });
T('the leg says why it’s there, by name', /The Scout · 77% sure/.test(w) && /🧩 on The Banker’s parlay/.test(w) && /🤝 The Judge \+ The Scout 14–5 together/.test(w) && /🔥 The Scout 77%/.test(w) && /📅 The Scout leads nba\|total\|under this week 6–1/.test(w), w);
T('with the five off it says just what it said', qxWhy(pool[4], 'x', F0) === 'x' && qxWhy({ k: 'own' }, 'y', { ...F0, cp: true }) === 'y');
/* the app's hooks */
T('app imports qpx.js and its four new filters start off (🎯 Sniper stays on)', /import \{ QX, qx, qxWhy \} from '\.\/qpx\.js\?v=1';/.test(app) && /const QPF0 = \{ sn: true, cp: false, pr: false, hi: false, wk: false, /.test(app));
T('the row is called The characters and the Only row no longer holds 🎯', /row\('The characters', QX\.map/.test(app) && !/QPF_TOG = \[\['sn'/.test(app));
T('the closed panel names them in words and the legs show the why', app.includes('[...QX, ...QPF_TOG].forEach') && app.includes('qxWhy(l, l.why, F)'));
const src = app.slice(app.indexOf('function qpPass('), app.indexOf('/* what the free seats go by'));
T('qpPass asks qx after the line filters and before 🎯', src.indexOf('if (!x.calls) return true;') < src.indexOf('if (!qx(x, F, S.feed, boardOf(), QP_POOL && QP_POOL.v)) return false;') && src.indexOf('qx(x, F') < src.indexOf('F.sn && qpSN()'));
const stubs = { deskDay: () => '2026-12-13', winOf: () => 'evening', qpSideCls: () => 'fav', qpOdds: () => 'even', qpSN: () => null, qpMine: () => new Set(), upRec: () => false, favOk: () => false, fcPass: () => true, fin: x => x != null && isFinite(x),
  qx, S: { feed }, boardOf: () => B, QP_POOL: { v: pool } };
const qpPass = new Function(...Object.keys(stubs), src + '; return qpPass;')(...Object.values(stubs));
const QF = { ...JSON.parse((app.match(/const QPF0 = (\{.*\});/) || [])[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"')), sn: false };
T('qpPass with the app’s own defaults keeps every leg', pool.every(x => qpPass(x, QF)));
T('qpPass with 🤝 on keeps only the proven pair’s legs', pool.filter(x => qpPass(x, { ...QF, pr: true })).length === 2);
T('a line off the Slate (✍️ Pick my own) ignores the characters’ row', qpPass({ k: 'own', mk: 'ml', side: 'home', t: 0 }, { ...QF, cp: true, pr: true, hi: true, wk: true }));
/* nothing it writes */
T('qpx.js writes nothing: no storage, no fetch, no feed or board changes', !/localStorage|fetch\(|\.push\(.*S\.|\bS\./.test(qsrc) && !/\b(feed|B)\.[a-z]+\s*=[^=]/.test(qsrc));
/* versions and budget */
const av = +((idx.match(/app\.js\?v=(\d+)/) || [])[1]);
T('index and the offline shell carry app v129+ and qpx.js', av >= 129 && sw.includes(`'app.js?v=${av}'`) && sw.includes("'qpx.js?v=1'") && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 133, av);
T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
T('the v84 note moved to HISTORY.md word for word', hist.includes('"make it extremely versatile". A locked leg is kept as the leg') && !app.includes('make it extremely versatile'));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
