/* machine v3.5.117 · Dec 25, 12:09 PM, Chris: "when I upload this ticket … it shows up but this ticket disappears and vice versa". His book put
   one ticket number, 1027045055, on two parlays placed together: Knicks–Spurs (14 legs, $4 to win $34) and Celtics–Heat (15 legs, $5 to win
   $28.75). A ticket was its number, so each paste replaced the other. His two exact texts, both ways round; the same ticket again still
   updates in place; a deleted one can come back; a settled one is never counted twice. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = process.env.WORKDIR || '/home/claude/work';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  — ' + String(x == null ? '' : x).slice(0, 400))); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const HEAD = (no, amt, win, type) => `Ticket Number:\n${no}\nAccepted Date:\n12/25/26\nAmount:\n$${amt}\nStatus:\nPending\nTo win:\n$${win}\nType:\n${type}\nDescription:\n`;
const LEGS = `BASKETBALL - NBA - Boston Celtics v Miami Heat
Player points - Jayson Tatum 20+ (Match)
Player assists - Davion Mitchell 5+ (Match)
Player three pointers - K. Thompson 3+ (Match)
Total points - Over 216.5 (Match)
Handicap - Celtics +1.5 (Match)
Player points + assists - Giannis Antetokounmpo 25+ (Match)
Player three pointers - Jayson Tatum 2+ (Match)
Player points + assists - Bam Adebayo 15+ (Match)
Player points + assists - P. George 15+ (Match)
Player three pointers - P. George 2+ (Match)
Player points + rebounds - Giannis Antetokounmpo 30+ (Match)
Player steals - P. George 1+ (Match)
Player points + assists + rebounds - Davion Mitchell 20+ (Match)
Player assists + rebounds - Giannis Antetokounmpo 12+ (Match)
Player assists - Jayson Tatum 5+ (Match)`;
const TICKET = HEAD('1027045055', '5.00', '28.75', 'Same Game Parlay') + LEGS;
/* [pick, stat, line, result on the box below] — the final is MIA 110, BOS 112 */
const NYLEGS = `BASKETBALL - NBA - New York Knicks v San Antonio Spurs
Player blocks - Victor Wembanyama 3+ (Match)
Player points + assists + rebounds - K. Towns 30+ (Match)
Player assists - Jalen Brunson 5+ (Match)
Player rebounds - K. Towns 10+ (Match)
Player points - K. Towns 15+ (Match)
Player points + rebounds - Victor Wembanyama 35+ (Match)
Player points + assists - Stephon Castle 20+ (Match)
Handicap - Knicks +11.5 (Match)
Total points - Under 221.5 (Match)
Player points + rebounds - O.G. Anunoby 15+ (Match)
Player points + rebounds - Stephon Castle 15+ (Match)
Player points + rebounds - Jalen Brunson 20+ (Match)
Player blocks + steals - Victor Wembanyama 4+ (Match)
Player assists + rebounds - K. Towns 12+ (Match)`;
const NYT = HEAD('1027045055', '4.00', '34.00', 'Same Game Parlay') + NYLEGS;
const comp = (a, h, sa, sh, st) => [{ competitors: [{ homeAway: 'away', team: { abbreviation: a }, score: sa }, { homeAway: 'home', team: { abbreviation: h }, score: sh }], status: { period: 4, type: { state: st, completed: st === 'post' } } }];
const evB = { id: '401909098', date: '2026-12-25T19:30Z', competitions: comp('MIA', 'BOS', '110', '112', 'post'), status: { period: 4, type: { state: 'post', completed: true } } };
const lab = ['MIN', 'PTS', 'FG', '3PT', 'FT', 'REB', 'AST', 'TO', 'STL', 'BLK']; const P = (n, pts, tp, reb, ast, stl) => ({ athlete: { displayName: n }, stats: ['34', String(pts), '9-20', tp, '2-2', String(reb), String(ast), '2', String(stl), '0'] });
const boxB = { header: { competitions: [{ date: '2026-12-25T19:30Z', status: { type: { state: 'post' }, period: 4 } }] }, boxscore: { players: [
  { team: { abbreviation: 'MIA' }, statistics: [{ labels: lab, athletes: [P('Giannis Antetokounmpo', 30, '0-1', 11, 6, 1), P('Bam Adebayo', 14, '0-0', 8, 3, 0), P('Davion Mitchell', 9, '1-3', 3, 4, 1), P('Klay Thompson', 15, '4-9', 2, 1, 0)] }] },
  { team: { abbreviation: 'BOS' }, statistics: [{ labels: lab, athletes: [P('Jayson Tatum', 28, '3-8', 7, 6, 1), P('Paul George', 13, '1-5', 4, 3, 1)] }] }] } };
const evN = { id: '401909097', date: '2026-12-25T17:00Z', competitions: comp('SA', 'NY', '112', '104', 'post'), status: { period: 4, type: { state: 'post', completed: true } } };
const PB = (n, pts, tp, reb, ast, stl, blk) => { const x = P(n, pts, tp, reb, ast, stl); x.stats[9] = String(blk); return x; };
const boxN = { header: { competitions: [{ date: '2026-12-25T17:00Z', status: { type: { state: 'post' }, period: 4 } }] }, boxscore: { players: [
  { team: { abbreviation: 'SA' }, statistics: [{ labels: lab, athletes: [PB('Victor Wembanyama', 29, '2-6', 12, 3, 0, 4), PB('Stephon Castle', 14, '1-3', 5, 5, 1, 0)] }] },
  { team: { abbreviation: 'NY' }, statistics: [{ labels: lab, athletes: [PB('Karl-Anthony Towns', 18, '2-5', 11, 3, 0, 0), PB('Jalen Brunson', 27, '3-8', 2, 7, 0, 0), PB('OG Anunoby', 9, '1-5', 4, 1, 2, 0)] }] }] } };
/* Wemby 3+ blk, KAT 30+ PRA (32), Brunson 5+ ast, KAT 10+ reb, KAT 15+ pts, Wemby 35+ PR (41), Castle 20+ PA (19), Knicks +11.5 (lost by 8), Under 221.5 (216), OG 15+ PR (13), Castle 15+ PR (19), Brunson 20+ PR, Wemby 4+ B+S (4), KAT 12+ AR (14) */
const NYW = [true, true, true, true, true, true, false, true, true, false, true, true, true, true];
const pageHtml = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, x) => `<script>${fs.readFileSync(path.join(W, process.env.MIN ? x : x.replace(/^min\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
async function boot(f, at, seed) { const now = Date.parse(at), t0 = Date.now();
  const w = new JSDOM(pageHtml(f), { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/' + f, pretendToBeVisual: true, beforeParse(x) { const RD = x.Date, n = () => now + (Date.now() - t0); x.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [n()])); } static now() { return n(); } };
    x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true; x.__NO_SYNC_LOOP__ = true; x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true;
    x.fetch = u => { u = String(u); let j = null; if (/basketball\/nba\/scoreboard/.test(u)) j = { events: at > '2026-12-25T21' && !/dates=(?!20261225)/.test(u) ? [evB, evN] : [] }; else if (/summary\?event=401909098/.test(u)) j = boxB; else if (/summary\?event=401909097/.test(u)) j = boxN; else if (/scoreboard/.test(u)) j = { events: [] };
      return Promise.resolve({ ok: !!j, status: j ? 200 : 404, json: () => Promise.resolve(j || {}), text: () => Promise.resolve(j ? JSON.stringify(j) : '') }); };
    x.localStorage.setItem('d4.setupDone', '1'); Object.entries(seed || {}).forEach(([k, v]) => x.localStorage.setItem(k, JSON.stringify(v))); } }).window; await wait(2500); return w; }
const old = (id, extra) => ({ id, date: '2026-12-25', name: 'Ticket #' + id.slice(3), source: 'mine', imported: true, stake: '1', toWin: '9', legs: [{ id: id + '_0', game: 'GB@CHI', pick: 'CHI ML', p: 0.6, sport: 'nfl', gameDate: '2026-12-25', price: -150, book: 'external' }], p: 0.6, ...extra });
const cards = w => w.eval(`[...document.querySelectorAll('#tickets .tkt h3')].map(x=>x.textContent)`);
const paste = async (w, t) => { w.__T = t; w.eval(`document.getElementById('intakePaste').value=window.__T`); await w.eval('intakeRun()'); return w.eval(`(()=>{const c=document.getElementById('bookShotResult').cloneNode(true);return c.textContent.replace(/[ \\n]+/g,' ').trim()})()`); };
const locked = (w, no) => (w.eval(`JSON.stringify((get(LS.locked,[])||[]))`) && JSON.parse(w.eval(`JSON.stringify((get(LS.locked,[])||[]))`))).filter(t => t.id === 'ext' + no);
const all = w => JSON.parse(w.eval(`JSON.stringify((get(LS.locked,[])||[]).filter(t=>/^ext10270450/.test(t.id)).map(t=>({id:t.id,name:t.name,g:t.legs[0].game,n:t.legs.length,s:t.stake,w:t.toWin,ids:t.legs.map(l=>l.id)})))`));
const gs = L => L.map(t => t.g + t.n).sort().join(' ');
(async () => { try {
  let w = await boot('nfl.html', '2026-12-25T18:05:00Z', {}); let m;
  /* A · Celtics, then Knicks */
  await paste(w, TICKET); m = await paste(w, NYT); let L = all(w);
  T('Celtics–Heat, then Knicks–Spurs: both stay, every leg', gs(L) === 'MIA@BOS15 SA@NY14', JSON.stringify(L));
  T('each keeps its own money', L.find(t => t.g === 'SA@NY').s === '4' && L.find(t => t.g === 'SA@NY').w === '34' && L.find(t => t.g === 'MIA@BOS').s === '5' && L.find(t => t.g === 'MIA@BOS').w === '28.75');
  T('no two legs share an id', new Set(L.flatMap(t => t.ids)).size === 29);
  T('the box says saved (not updated) and why there are two', /✅ Ticket #1027045055 \(2\) saved · 14 legs · \$4\.00 to win \$34\.00/.test(m) && /this number on more than one ticket, so each one is kept/.test(m), m);
  w.eval(`tab('tickets')`); await wait(600); let c = cards(w);
  T('Tickets shows both: "#1027045055 (2)" and "#1027045055"', /#1027045055 \(2\)/.test(c[0]) && /#1027045055(?! \()/.test(c[1]), JSON.stringify(c));
  /* pasted again, each a few times */
  for (const t of [TICKET, NYT, TICKET, NYT, NYT]) m = await paste(w, t);
  L = all(w); T('pasted again and again, either one: still exactly two, and it says updated', L.length === 2 && gs(L) === 'MIA@BOS15 SA@NY14' && /\(2\) updated/.test(m), m + JSON.stringify(L));
  /* sync: the cloud's older copy (only the Celtics one) joins this phone's two */
  T('the sync keeps both', w.eval(`(()=>{const L=get(LS.locked,[]);const old=L.filter(t=>t.legs[0].game==='MIA@BOS');return syncMergeVal(LS.locked,{t:2,v:L},{t:1,v:old},syncTomb()).filter(t=>/^ext10270450/.test(t.id)).length===2&&syncMergeVal(LS.locked,{t:1,v:L},{t:2,v:old},syncTomb()).filter(t=>/^ext10270450/.test(t.id)).length===2})()`));
  /* delete one, paste it back: it stays through a sync */
  const id0 = L.find(t => t.g === 'MIA@BOS').id; w.eval(`delLocked('${id0}')`); await wait(100);
  T('deleting one leaves the other', gs(all(w)) === 'SA@NY14', JSON.stringify(all(w)));
  await paste(w, TICKET); L = all(w); const id1 = L.find(t => t.g === 'MIA@BOS').id;
  T('pasted back after a delete: both there, under an id the sync has not marked deleted', gs(L) === 'MIA@BOS15 SA@NY14' && !w.eval(`!!syncTomb()['${id1}']`), JSON.stringify(L));
  w.close();
  /* B · the other way round, and both in one paste (the Deck too) */
  w = await boot('nba.html', '2026-12-25T18:05:00Z', {}); await paste(w, NYT); await paste(w, TICKET);
  T('Knicks–Spurs, then Celtics–Heat: both stay', gs(all(w)) === 'MIA@BOS15 SA@NY14', JSON.stringify(all(w)));
  w.eval('set(LS.locked,[])'); m = await paste(w, NYT + '\n\n' + TICKET);
  T('both copied together: both saved', gs(all(w)) === 'MIA@BOS15 SA@NY14' && (m.match(/✅/g) || []).length === 2, m);
  /* same number, same game, same stake, other legs: two tickets. A fuller copy of the same ticket: one */
  w.eval('set(LS.locked,[])'); const X = (win, legs) => HEAD('1027045055', '5.00', win, 'Same Game Parlay') + 'BASKETBALL - NBA - Boston Celtics v Miami Heat\n' + legs.join('\n');
  const a = 'Player points - Jayson Tatum 20+ (Match)', b = 'Total points - Over 216.5 (Match)', d = 'Player assists - Jayson Tatum 5+ (Match)';
  await paste(w, X('10.00', [a, b])); await paste(w, X('22.00', [a, d]));
  T('same number, same game, one leg in common, other money: two tickets', all(w).length === 2, JSON.stringify(all(w)));
  m = await paste(w, X('10.00', [a, b, d])); L = all(w);
  T('the same ticket (same money) with one more leg read: updates it', L.length === 2 && L.some(t => t.n === 3 && t.w === '10') && /updated/.test(m), m + JSON.stringify(L));
  /* C · a third one */
  w.eval('set(LS.locked,[])'); await paste(w, TICKET); await paste(w, NYT); m = await paste(w, HEAD('1027045055', '3.00', '9.00', 'Same Game Parlay') + 'FOOTBALL - NFL - Chicago Bears v Green Bay Packers\nTotal points - Over 42.5 (Game)');
  T('a third ticket on that number: three, named (2) and (3)', all(w).length === 3 && all(w).map(t => t.name).join('|') === 'Ticket #1027045055 (3)|Ticket #1027045055 (2)|Ticket #1027045055', JSON.stringify(all(w)));
  w.close();
  /* D · settled and cleared off the list, then pasted again: same id, so its result is counted once */
  w = await boot('nba.html', '2026-12-25T18:05:00Z', { 'd4.settled': { ext1027045055: { id: 'ext1027045055', d: '2026-12-25', src: 'mine', name: 'Ticket #1027045055', n: 15, w: 12, l: 3, p: 0, won: false, stake: 5, profit: -5, at: 1, v: 1, legs: [] } }, 'd4.__tomb': { ext1027045055: 1 } });
  w.eval(`window.__t=(()=>{const r=parseSGPTicketText(sgpNormalize(${JSON.stringify(TICKET)}));const S=settledAll();S.ext1027045055.legs=r.ticket.legs.map(l=>({sp:'nba',g:l.game,pk:l.pick,h:'W'}));set(SETTLED_KEY,S);set(LS.locked,[]);})()`);
  await paste(w, NYT); await paste(w, TICKET); L = all(w);
  T('settled Celtics–Heat pasted again keeps its own id; Knicks–Spurs never takes it', L.length === 2 && L.find(t => t.g === 'MIA@BOS').id === 'ext1027045055' && L.find(t => t.g === 'SA@NY').id !== 'ext1027045055', JSON.stringify(L)); w.close();
  /* E · both grade off their own game */
  w = await boot('nba.html', '2026-12-25T22:30:00Z', {}); await paste(w, TICKET); await paste(w, NYT); let G = [];
  for (let k = 0; k < 25; k++) { G = JSON.parse(w.eval(`JSON.stringify((get(LS.locked,[])||[]).map(t=>({g:t.legs[0].game,r:t.legs.map(l=>{const r=gradeLeg(l,'2026-12-25');return[l.pick,r.hit,r.detail]})})))`)); if (G.every(t => t.r.every(g => g[1] != null))) break; if (k % 5 === 1) { try { await Promise.race([w.eval('mgRefresh(true)'), wait(1500)]); } catch (e) { } } await wait(200); }
  const N = (G.find(t => t.g === 'SA@NY') || { r: [] }).r, B = (G.find(t => t.g === 'MIA@BOS') || { r: [] }).r;
  NYW.forEach((x, i) => T('Knicks–Spurs graded: ' + (N[i] || [])[0] + ' → ' + (x ? 'won' : 'lost'), N[i] && N[i][1] === x, JSON.stringify(N[i])));
  T('Celtics–Heat graded too: 12 won, 3 lost', B.filter(g => g[1] === true).length === 12 && B.filter(g => g[1] === false).length === 3, JSON.stringify(B)); w.close();
} catch (e) { T('ran to the end', false, e.stack); }
  console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0); })();
