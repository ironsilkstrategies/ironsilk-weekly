/* machine v3.5.116 · Dec 25, 11:17 AM, Chris: "I'm pasting this ticket in the machine but it's not showing up in the tickets section".
   Ticket #1027045055, a 15-leg Celtics–Heat same-game parlay. All 15 legs had saved. Tickets reopened on the sub-tab last used (Build,
   Tracked, Archived), the paste box answered "0 lines … saves to the NFL board next time you open it", and a re-paste kept its old place.
   This pastes his exact text through the paste box and the Deck, on another sport's page, and reads the screen he'd see. */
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
const WANT = [['Jayson Tatum 20+ points', 'pts', 20, true], ['Davion Mitchell 5+ assists', 'ast', 5, false], ['K. Thompson 3+ three pointers', 'fg3', 3, true], ['Over 216.5', null, null, true], ['BOS +1.5', null, null, true],
  ['Giannis Antetokounmpo 25+ points + assists', 'pa', 25, true], ['Jayson Tatum 2+ three pointers', 'fg3', 2, true], ['Bam Adebayo 15+ points + assists', 'pa', 15, true], ['P. George 15+ points + assists', 'pa', 15, true],
  ['P. George 2+ three pointers', 'fg3', 2, false], ['Giannis Antetokounmpo 30+ points + rebounds', 'pr', 30, true], ['P. George 1+ steals', 'stl', 1, true], ['Davion Mitchell 20+ points + assists + rebounds', 'pra', 20, false],
  ['Giannis Antetokounmpo 12+ assists + rebounds', 'ra', 12, true], ['Jayson Tatum 5+ assists', 'ast', 5, true]];
const comp = (a, h, sa, sh, st) => [{ competitors: [{ homeAway: 'away', team: { abbreviation: a }, score: sa }, { homeAway: 'home', team: { abbreviation: h }, score: sh }], status: { period: 4, type: { state: st, completed: st === 'post' } } }];
const ev = { id: '401909098', date: '2026-12-25T19:30Z', competitions: comp('MIA', 'BOS', '110', '112', 'post'), status: { period: 4, type: { state: 'post', completed: true } } };
const lab = ['MIN', 'PTS', 'FG', '3PT', 'FT', 'REB', 'AST', 'TO', 'STL', 'BLK']; const P = (n, pts, tp, reb, ast, stl) => ({ athlete: { displayName: n }, stats: ['34', String(pts), '9-20', tp, '2-2', String(reb), String(ast), '2', String(stl), '0'] });
const box = { header: { competitions: [{ date: '2026-12-25T19:30Z', status: { type: { state: 'post' }, period: 4 } }] }, boxscore: { players: [
  { team: { abbreviation: 'MIA' }, statistics: [{ labels: lab, athletes: [P('Giannis Antetokounmpo', 30, '0-1', 11, 6, 1), P('Bam Adebayo', 14, '0-0', 8, 3, 0), P('Davion Mitchell', 9, '1-3', 3, 4, 1), P('Klay Thompson', 15, '4-9', 2, 1, 0)] }] },
  { team: { abbreviation: 'BOS' }, statistics: [{ labels: lab, athletes: [P('Jayson Tatum', 28, '3-8', 7, 6, 1), P('Paul George', 13, '1-5', 4, 3, 1)] }] }] } };
const SCHED = { d: '2026-12-25', ts: 1, games: [{ sp: 'nba', id: '401909098', espnId: '401909098', start: '2026-12-25T19:30Z', __date: '2026-12-25', away: { abbr: 'MIA', name: 'Heat', displayName: 'Miami Heat' }, home: { abbr: 'BOS', name: 'Celtics', displayName: 'Boston Celtics' } }], up: [] };
const pageHtml = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, x) => `<script>${fs.readFileSync(path.join(W, process.env.MIN ? x : x.replace(/^min\//, '')), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
async function boot(f, at, seed) { const now = Date.parse(at), t0 = Date.now();
  const w = new JSDOM(pageHtml(f), { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/' + f, pretendToBeVisual: true, beforeParse(x) { const RD = x.Date, n = () => now + (Date.now() - t0); x.Date = class extends RD { constructor(...a) { super(...(a.length ? a : [n()])); } static now() { return n(); } };
    x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true; x.__NO_SYNC_LOOP__ = true; x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true;
    x.fetch = u => { u = String(u); let j = null; if (/basketball\/nba\/scoreboard/.test(u)) j = { events: at > '2026-12-25T21' && !/dates=(?!20261225)/.test(u) ? [ev] : [] }; else if (/summary\?event=401909098/.test(u)) j = box; else if (/scoreboard/.test(u)) j = { events: [] };
      return Promise.resolve({ ok: !!j, status: j ? 200 : 404, json: () => Promise.resolve(j || {}), text: () => Promise.resolve(j ? JSON.stringify(j) : '') }); };
    x.localStorage.setItem('d4.setupDone', '1'); Object.entries(seed || {}).forEach(([k, v]) => x.localStorage.setItem(k, JSON.stringify(v))); } }).window; await wait(2500); return w; }
const old = (id, extra) => ({ id, date: '2026-12-25', name: 'Ticket #' + id.slice(3), source: 'mine', imported: true, stake: '1', toWin: '9', legs: [{ id: id + '_0', game: 'GB@CHI', pick: 'CHI ML', p: 0.6, sport: 'nfl', gameDate: '2026-12-25', price: -150, book: 'external' }], p: 0.6, ...extra });
const cards = w => w.eval(`[...document.querySelectorAll('#tickets .tkt h3')].map(x=>x.textContent)`);
const paste = async (w, t) => { w.__T = t; w.eval(`document.getElementById('intakePaste').value=window.__T`); await w.eval('intakeRun()'); return w.eval(`(()=>{const c=document.getElementById('bookShotResult').cloneNode(true);return c.textContent.replace(/[ \\n]+/g,' ').trim()})()`); };
const locked = (w, no) => (w.eval(`JSON.stringify((get(LS.locked,[])||[]))`) && JSON.parse(w.eval(`JSON.stringify((get(LS.locked,[])||[]))`))).filter(t => t.id === 'ext' + no);
(async () => { try {
  /* A · his phone: the NFL page, other tickets riding, Tickets last left on Build / Tracked / Outside / Archived */
  let w = await boot('nfl.html', '2026-12-25T17:16:00Z', { 'd4.locked': [old('ext1027045904'), old('ext1026130223', { archived: true, date: '2026-12-22' })], 'd4.nbasched': SCHED });
  let msg = '';
  for (const [k, v] of [['build', 'pending'], ['tracked', 'pending'], ['outside', 'pending'], ['mine', 'archived']]) {
    w.eval(`set(LS.locked,get(LS.locked,[]).filter(t=>t.id!=='ext1027045055'));TICKETTAB='${k}';TICKETTAB_USER=true;MINE_VIEW='${v}';tab('games')`);
    msg = await paste(w, TICKET); w.eval(`tab('tickets')`); await wait(700); const c = cards(w);
    T(`Tickets last left on ${k}${v === 'archived' ? ' → Archived' : ''}: the pasted ticket is the first card`, /1027045055/.test(c[0] || ''), JSON.stringify(c) + w.eval('TICKETTAB+MINE_VIEW')); }
  T('the paste box says it saved: 15 legs, $5.00 to win $28.75, and where it is', /✅ Ticket #1027045055 saved · 15 legs · \$5\.00 to win \$28\.75 ?It's at the top of Tickets → My Picks/.test(msg), msg);
  T('no "0 lines", no "Save all" and no board note on a ticket', !/0 lines|Save all|board next time/.test(msg), msg);
  T('nothing is queued as board lines', !/1027045055/.test(w.eval(`JSON.stringify(get('d4.intakepending',{}))`)), w.eval(`JSON.stringify(get('d4.intakepending',{}))`));
  T('the paste box is emptied once it saved', w.eval(`document.getElementById('intakePaste').value`) === '');
  let t = locked(w, '1027045055')[0];
  T('all 15 legs, in order', t && JSON.stringify(t.legs.map(l => l.pick)) === JSON.stringify(WANT.map(x => x[0])), t && JSON.stringify(t.legs.map(l => l.pick)));
  T('combos and singles carry the right stat and number', t.legs.every((l, i) => WANT[i][1] ? l.bbProp && l.bbProp.k === WANT[i][1] && l.bbProp.thr === WANT[i][2] && l.bbProp.dir === 'atleast' : !l.bbProp), JSON.stringify(t.legs.map(l => l.bbProp)));
  T('stake $5, to win $28.75', t.stake === '5' && t.toWin === '28.75', t.stake + '/' + t.toWin);
  T('every leg is on today\'s Heat at Celtics, dated from the NBA schedule even on the NFL page', t.legs.every(l => l.game === 'MIA@BOS' && l.gameDate === '2026-12-25' && !l.gdApprox), JSON.stringify(t.legs[0]));
  /* the See it button, and the screen open while it lands */
  w.eval(`tab('games')`); w.eval('ticketSee()'); await wait(500);
  T('"See it in Tickets" opens Tickets on it', w.eval(`document.getElementById('v-tickets').classList.contains('on')`) && /1027045055/.test(cards(w)[0] || ''));
  /* B · pasted again: one copy, back on top, and out of the archive */
  w.eval(`(()=>{const L=get(LS.locked,[]);const i=L.findIndex(t=>t.id==='ext1027045055');const x=L.splice(i,1)[0];x.archived=true;L.push(x);set(LS.locked,L);})()`);
  msg = await paste(w, TICKET); await wait(500);
  T('pasted again: says updated, one copy, first card, not archived', /Ticket #1027045055 updated/.test(msg) && locked(w, '1027045055').length === 1 && /1027045055/.test(cards(w)[0] || ''), msg + JSON.stringify(cards(w)));
  /* C · failures are said out loud */
  msg = await paste(w, HEAD('1027049001', '1.00', '5.00', 'Same Game Parlay') + 'CRICKET - IPL - Mumbai v Delhi\nMatch winner - Mumbai (Match)');
  T('a ticket it can\'t read: NOT saved, with why; the paste stays in the box', /❌ Ticket #1027049001 was NOT saved/.test(msg) && !/✅/.test(msg) && !locked(w, '1027049001').length && /1027049001/.test(w.eval(`document.getElementById('intakePaste').value`)), msg);
  msg = await paste(w, HEAD('1027049002', '1.00', '5.00', 'Same Game Parlay') + 'BASKETBALL - NBA - Boston Celtics v Miami Heat\nPlayer turnovers - Jayson Tatum 3+ (Match)');
  T('only a leg it can\'t read: NOT saved', /was NOT saved/.test(msg) && !locked(w, '1027049002').length, msg);
  msg = await paste(w, HEAD('1027049003', '1.00', '5.00', 'Same Game Parlay') + 'FOOTBALL - NFL - Chicago Bears v Green Bay Packers\nPlayer stats - Rome Odunze 3+ Widgets (Game)');
  T('only an unreadable player line (used to say "saved"): NOT saved', /was NOT saved/.test(msg) && !/✅/.test(msg) && !locked(w, '1027049003').length, msg);
  msg = await paste(w, 'Ticket Number:\n1027049004\nAccepted Date:\n12/25/26\nAmount:\n$5.00');
  T('half a ticket copied: NOT saved, asks for the whole ticket', /#1027049004 was NOT saved.*Copy the whole ticket/.test(msg), msg);
  msg = await paste(w, HEAD('1027049005', '1.00', '5.00', 'Same Game Parlay') + 'BASKETBALL - NBA - Boston Celtics v Miami Heat\nTotal points - Over 216.5 (Match)\nPlayer turnovers - Jayson Tatum 3+ (Match)');
  T('one leg of two unreadable: saved with 1, and the missing line is shown', /✅ Ticket #1027049005 saved · 1 leg /.test(msg) && /1 line on it couldn't be read.*Player turnovers - Jayson Tatum 3\+/.test(msg), msg);
  w.eval(`window.__set=set;set=function(k,v){if(k===LS.locked)return false;return window.__set(k,v);}`);
  msg = await paste(w, TICKET.replace(/1027045055/, '1027049006')); w.eval('set=window.__set');
  T('a full phone: NOT saved, says storage is full', /#1027049006 was NOT saved.*storage is full/.test(msg), msg);
  /* D · two tickets copied together, one in the book's other layout */
  const flat = HEAD('1027049008', '2.00', '1.33', 'Straight') + 'Basketball - NBA - Miami Heat vs Boston Celtics - Parlay | 502 Boston Celtics -150 for GAME | 12/25/2026 02:30:00 PM (EST) | Pending';
  msg = await paste(w, TICKET.replace(/1027045055/, '1027049007') + '\n\n' + flat);
  T('two tickets in one paste: two tickets saved, each with its own legs and money', (locked(w, '1027049007')[0] || { legs: [] }).legs.length === 15 && (locked(w, '1027049008')[0] || { legs: [] }).legs.length === 1 && locked(w, '1027049008')[0].stake === '2' && /#1027049007 saved/.test(msg) && /#1027049008 saved/.test(msg), msg);
  /* a ticket and a board in the box: lines still file the usual way */
  msg = await paste(w, 'NFL\nGreen Bay Packers @ Chicago Bears\nML: AWAY +150 / HOME -170\nOU: o42.5 (-110) / u42.5 (-110)');
  T('board lines still get "Check it, then save"', /Check it, then save/.test(msg) && /Save all/.test(msg), msg);
  /* E · the Deck's box */
  w.eval(`set(LS.locked,get(LS.locked,[]).filter(t=>t.id!=='ext1027045055'));TICKETTAB='build';TICKETTAB_USER=true`);
  w.eval('deckEnsureEngines=async()=>({})'); const D = await w.eval(`deckFile([{text:window.__T0}])`.replace('window.__T0', JSON.stringify(TICKET)));
  T('the Deck: saved, says so, nothing "still waiting"', locked(w, '1027045055').length === 1 && D && !D.rc.length && w.eval('DECK.say.t') === 'Ticket saved.' && /Ticket #1027045055 saved/.test(w.eval('deckReceiptHtml()')), w.eval('DECK.say.t') + JSON.stringify(D && D.rc));
  w.eval(`tab('tickets')`); await wait(500); T('…and Tickets opens on it', /1027045055/.test(cards(w)[0] || ''), JSON.stringify(cards(w)));
  await w.eval(`deckFile([{text:'Ticket Number:\\n1027049009\\nAmount:\\n$5.00'}])`); T('the Deck says when a ticket did not save', /NOT saved/.test(w.eval('DECK.say.t')) && w.eval('DECK.say.cls') === 'bad', w.eval('DECK.say.t'));
  w.close();
  /* F · a ticket bet days ago for today still opens Tickets on My Picks */
  w = await boot('nfl.html', '2026-12-25T17:16:00Z', { 'd4.locked': [old('ext1020000001', { date: '2026-12-21' })] });
  w.eval(`tab('tickets')`); await wait(900); T('a ticket bet Monday for today\'s game: Tickets opens on My Picks, not Build', w.eval('TICKETTAB') === 'mine', w.eval('TICKETTAB')); w.close();
  /* G · after the game: every leg grades, initials included */
  w = await boot('nba.html', '2026-12-25T22:30:00Z', {}); await paste(w, TICKET); let G = [];
  for (let k = 0; k < 25; k++) { G = JSON.parse(w.eval(`JSON.stringify((get(LS.locked,[])||[]).find(t=>t.id==='ext1027045055').legs.map(l=>{const r=gradeLeg(l,'2026-12-25');return[l.pick,r.hit,r.detail]}))`)); if (G.every(g => g[1] != null)) break; if (k % 5 === 1) { try { await Promise.race([w.eval('mgRefresh(true)'), wait(1500)]); } catch (e) { } } await wait(200); }
  WANT.forEach((x, i) => T('graded off the final: ' + x[0] + ' → ' + (x[3] ? 'won' : 'lost'), G[i] && G[i][1] === x[3], JSON.stringify(G[i]))); w.close();
} catch (e) { T('ran to the end', false, e.stack); }
  console.log(`\n${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0); })();
