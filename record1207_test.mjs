/* v122 · Dec 7, Chris: "Fix the record mismatch" ("It's a big parlay I hit"). The account panel said 3-16 (and the leaderboard +190.3%)
   while My tickets said 44 graded, 11 cashed: the panel and the board read the wallet's own counters, which only count D$ bets placed from
   the wallet, and My tickets counted every bet row. This guard keeps one D$ record everywhere: the worker's ddRecord and the app's
   (desk/rec.js) give the same answer, every place that shows a D$ record reads it, the big parlay counts, a ticket whose legs all pushed is
   a push, and the same self-grading ticket tracked twice counts once. No network. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x === undefined ? '' : JSON.stringify(x)).slice(0, 600))); };
const rd = f => fs.readFileSync(path.join(W, f), 'utf8');
const wsrc = rd('chat/worker.mjs'), app = rd('desk/app.js'), sw = rd('desk/sw.js');
const R = await import(path.join(W, 'desk/rec.js'));
/* the worker's ddRecord, lifted out of the worker (it imports Cloudflare-only bits) */
const wf = wsrc.slice(wsrc.indexOf('const DD_CTX ='), wsrc.indexOf('return { w, l, p, staked, back, roi', wsrc.indexOf('export function ddRecord')));
let wDD = null; try { wDD = new Function(wf.replace('export function ddRecord', 'function ddRecord') + 'return { w, l, p, staked, back, roi: staked ? Math.round(1000 * (back - staked) / staked) / 10 : null, by }; } return ddRecord;')(); } catch (e) { console.log('worker ddRecord not found: ' + e.message); }

/* Chris's bets, shaped like the live rows on Dec 7: wallet 3-16 with the D$100 3-leg +622 parlay that paid D$721.52, plus challenge and
   league bets (one league win of D$243.05), one push, and open bets that must not count */
const bets = [
  { id: 'big', stake: 100, status: 'won', back: 721.52, legs: [{ pick: 'Over 142.5' }, { pick: 'Over 145.5' }, { pick: 'SJSU +1.5' }] },
  { id: 'w2', stake: 20, status: 'won', back: 44.42 }, { id: 'w3', stake: 10, status: 'won', back: 20.69 },
  ...Array.from({ length: 16 }, (_, i) => ({ id: 'wl' + i, stake: 25, status: 'lost', back: 0 })),
  { id: 'lg1', lg: 'thanksgiving', stake: 50, status: 'won', back: 243.05 },
  ...Array.from({ length: 6 }, (_, i) => ({ id: 'cl' + i, run: 'r1', stake: 30, status: 'lost', back: 0 })),
  ...Array.from({ length: 4 }, (_, i) => ({ id: 'll' + i, lg: 'thanksgiving', stake: 40, status: 'lost', back: 0 })),
  { id: 'dr1', dr: 'room1', stake: 10, status: 'push', back: 10 },
  { id: 'open1', stake: 60, status: 'open' }, { id: 'open2', run: 'r2', stake: 15, status: 'open' }, null, { id: 'nostatus', stake: 5 }];

const A = R.ddRecord(bets), B = wDD && wDD(bets);
T('the worker and the app count the D$ record the same way', wDD && JSON.stringify(A) === JSON.stringify(B), { app: A, worker: B });
T('every settled bet counts, from every place it was played: 4-26-1', A.w === 4 && A.l === 26 && A.p === 1, A);
T('the big parlay counts: its D$721.52 is in the return', A.back >= 721.52 && bets.filter(b => b && b.status === 'won').every(b => b.back > 0), A.back);
T('open bets do not count, in the record or the stake', A.staked === 100 + 20 + 10 + 16 * 25 + 50 + 6 * 30 + 4 * 40 + 10, A.staked);
T('the breakdown keeps each place: wallet 3-16, challenges 0-6, leagues 1-4, draft rooms 0-0-1',
  R.recTxt(A.by.wallet) === '3-16' && R.recTxt(A.by.challenge) === '0-6' && R.recTxt(A.by.league) === '1-4' && R.recTxt(A.by.room) === '0-0-1', A.by);
T('the account panel line reads the one record and shows the breakdown', /4-26-1 on settled D\$ bets · [+−-]?\d/.test(R.ddRecHtml(A)) && /Wallet 3-16 · Challenges 0-6 · Leagues 1-4 · Draft rooms 0-0-1/.test(R.ddRecHtml(A)), R.ddRecHtml(A));
T('one place only: no breakdown line', !R.ddByTxt(R.ddRecord(bets.slice(0, 19))), R.ddByTxt(R.ddRecord(bets.slice(0, 19))));
T('no settled bets: no ROI, no crash', R.ddRecord([]).roi === null && R.ddRecord(undefined).w === 0);

/* My tickets: the D$ part is the account panel's record, item for item */
const items = [{ k: 'dd', on: false, r: 'cashed' }, { k: 'mine', on: false, r: 'cashed' }, { k: 'mine', on: false, r: 'push' }, { k: 'mine', on: true, r: 'live' }, { k: 'ls', on: false, r: 'lost' }];
const S = R.tixTally(items, () => [], A);
T('My tickets counts D$ bets as the one D$ record (4-26-1), with tracked and LongShots beside it', S.by.dd.c === 4 && S.by.dd.l === 26 && S.by.dd.p === 1 && S.c === 5 && S.l === 27 && S.p === 2, S);
T('My tickets breakdown names each kind', R.tixByTxt(S.by) === 'D$ bets 4-26-1 · Tracked 1-0-1 · LongShots 0-1', R.tixByTxt(S.by));

/* tracked tickets: copies of one self-grading ticket fold into one; typed legs never fold */
const leg = (pick, price) => ({ src: 'pick', sp: 'nba', game: 'GS@LAL', pick, price });
const day = () => '2026-12-06';
const tks = [{ id: 'a', legs: [leg('GS ML', -185)] }, { id: 'b', legs: [leg('GS ML', -185)] }, { id: 'c', legs: [leg('GS ML', -185)] }, { id: 'd', legs: [leg('GS ML', -185)] },
  { id: 'e', legs: [leg('MIN ML', -161)] }, { id: 'f', legs: [{ sp: 'nba', game: 'GS@LAL', pick: 'GS ML', price: -185 }] }, { id: 'g', legs: [{ sp: 'nba', game: 'GS@LAL', pick: 'GS ML', price: -185 }] }];
const sig = t => R.tkSig(t, day), M = R.tixMine(tks, () => 'cashed', sig);
T('GS ML −185 tracked four times is one ticket that carries all four ids', M.length === 4 && JSON.stringify(M[0].ids) === '["a","b","c","d"]', M.map(x => x.ids));
T('typed legs (they grade by hand) never fold', M.filter(x => x.ids.length === 1 && /^[fg]$/.test(x.ids[0])).length === 2, M.map(x => x.ids));
T('tracking the same self-grading ticket again is refused; a new one or an edit is not', R.tkDup(tks, { id: 'z', legs: [leg('GS ML', -185)] }, sig) && !R.tkDup(tks, { id: 'a', legs: [leg('GS ML', -185)] }, sig) && !R.tkDup(tks, { id: 'y', legs: [leg('LAL ML', 150)] }, sig));
T('a folded ticket deletes every copy', /data-ids="a,b,c,d"/.test(R.tkDelHtml(['a', 'b', 'c', 'd'], String)) && /Delete all 4/.test(R.tkDelHtml(['a', 'b', 'c', 'd'], String)) && /Tracked 4 times · counted once/.test(R.tkDelHtml(['a', 'b', 'c', 'd'], String)));

/* the wiring: every view that shows a D$ record reads the one record */
const fn = (src, name) => { const i = src.indexOf(name); return i < 0 ? '' : src.slice(i, src.indexOf('\n  async ', i + 10) > 0 ? Math.min(src.indexOf('\n  async ', i + 10), i + 4000) : i + 4000); };
T('worker: the leaderboard record comes from the bet rows (ddRecord), not the wallet counters', /async board\(/.test(wsrc) && /ddRecord\(/.test(fn(wsrc, 'async board(')), fn(wsrc, 'async board(').slice(0, 300));
T('worker: the public profile record comes from ddRecord', /ddRecord\(done\)/.test(wsrc));
T('worker: /acct/me sends the one record with the bets (rec)', /rec: ddRecord\(\[\.\.\.B\.values\(\)\]\)/.test(wsrc));
T('worker: the owner stats and user views count with ddRecord', (wsrc.match(/ddRecord\(/g) || []).length >= 5);
T('app: the account panel reads the one record', /function walletHtml\(W\) \{[^\n]*const R = ddRec\(\)/.test(app) && /\$\{ddRecHtml\(R\)\}/.test(app));
T('app: the record falls back to counting the bet rows the same way', /const ddRec = M => \{[^\n]*M\.rec[^\n]*ddRecord\(M\.bets\)/.test(app));
T('app: My tickets counts D$ with the one record', /const tixStats = all => tixTally\([^\n]*ddRec\(\)\)/.test(app));
T('app: the account My tickets button counts pushes as graded', /\$\{R\.c \+ R\.l \+ R\.p\} graded/.test(app));
T('app: a ticket whose every leg pushed reads as a push', /done \? \(R\.includes\('hit'\) \? 'cashed' : 'push'\)/.test(app));
T('app: no view still prints the wallet counters as the record', !/\$\{W\.w\}-\$\{W\.l\}/.test(app) && !/adTile\(`\$\{w\.w\}-\$\{w\.l\}/.test(app));
{ const v = (app.match(/from '\.\/rec\.js\?v=(\d+)'/) || [])[1]; T('rec.js is imported by the app and kept in the offline shell, same version', v && sw.includes(`'rec.js?v=${v}'`), v); }

/* v123 · Dec 7, 2:40 AM: v122 went live with My tickets blank. Moving the helpers to rec.js dropped tkDec (a ticket's odds), so drawing
   any tracked ticket threw. Every name the ticket and account views call must still be declared in app.js or imported. */
const declared = new Set();
for (const m of app.matchAll(/^(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/gm)) declared.add(m[1] || m[2]);
for (const m of app.matchAll(/^(?:const|let|var)\s+[^;\n]*/gm)) for (const n of m[0].matchAll(/(?:^|,)\s*(?:const|let|var)?\s*([A-Za-z_$][\w$]*)\s*=/g)) declared.add(n[1]);
for (const m of app.matchAll(/^import\s*\{([^}]*)\}/gm)) m[1].split(',').forEach(x => { const q = x.trim().split(/\s+as\s+/); if (q[0]) declared.add((q[1] || q[0]).trim()); });
const bodyOf = name => { const i = app.search(new RegExp(`^(?:async\\s+)?(?:function\\s+${name}\\b|const\\s+${name}\\s*=)`, 'm')); if (i < 0) return null; const j = app.slice(i + 1).search(/^(?:async\s+)?(?:function |const |let |\/\*)/m); return app.slice(i, j < 0 ? undefined : i + 1 + j); };
const GLOBALS = new Set('String Number Math Object Array Boolean Date JSON Set Map Promise RegExp Error parseInt parseFloat isFinite isNaN encodeURIComponent decodeURIComponent setTimeout clearTimeout fetch if for while switch return catch function typeof new await'.split(' '));
for (const f of ['myTicketHtml', 'viewTix', 'tixListHtml', 'tixCard', 'tixItems', 'tixStats', 'tixBadge', 'walletHtml', 'tkState', 'tkSave', 'ddRec']) {
  const b = bodyOf(f), miss = [];
  if (b) for (const m of b.replace(/'(?:[^'\\]|\\.)*'/g, "''").matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) { const n = m[2]; if (!declared.has(n) && !GLOBALS.has(n) && !new RegExp(`\\b${n}\\s*=>|\\(\\s*${n}\\b|,\\s*${n}\\s*[,)]`).test(b) && !miss.includes(n)) miss.push(n); }
  T(`app: ${f} calls only names that exist`, b && !miss.length, b ? miss : 'not found'); }
/* and a tracked ticket really draws: myTicketHtml run with its own helpers from app.js */
{ const lines = ['const esc =', 'const odds =', 'const LEAGUE =', 'const decAm ='].map(k => app.split('\n').find(l => l.startsWith(k)));
  let html = '', err = '';
  try { const run = new Function('RC', 'legAuto', `const { tkDelHtml, tkDec } = RC; const tkScore = () => '';   /* v144 · the live score line has its own test (gcgo1224app) */\n${lines.join('\n')}\n${bodyOf('tkState')}\n${bodyOf('myTicketHtml')}\nreturn t => myTicketHtml(t, { ids: [t.id, t.id + '2'] });`)(R, () => null);
    html = run({ id: 'a', legs: [{ src: 'pick', sp: 'nba', game: 'GS@LAL', pick: 'GS ML', price: -185, res: 'push' }, { src: 'own', pick: 'Over 221.5', price: -110, res: 'push' }] }); } catch (e) { err = e.message; }
  T('a tracked ticket draws: all legs pushed reads ↺ Push, its odds show, and its copies delete together', /↺ Push/.test(html) && /\+\d/.test(html) && /Delete all 2/.test(html), err || html.slice(0, 300)); }
T('app.js stays under its size budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
