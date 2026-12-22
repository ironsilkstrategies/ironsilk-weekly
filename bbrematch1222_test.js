/* v3.5.91 · Dec 22: bbrematch1217 with the clock held on Dec 18, 2026 (8:30 AM CT), the day of the LAL@MIN rematch.
   The Dec 17 test passed again once Dec 18 went by, which hid the bug: on rematch day the board check took the
   Dec 18 game before the dated search read the Dec 16 final. Holding the clock keeps that day under test for good. */
const __PIN = Date.parse('2026-12-18T14:30:00Z'), __SHIFT = __PIN - Date.now();
const __pinDate = (D) => { class PD extends D { constructor(...a) { if (!a.length) super(D.now() + __SHIFT); else super(...a); } static now() { return D.now() + __SHIFT; } } return PD; };
global.Date = __pinDate(Date);
/* v3.5.88 · Dec 17, Chris: "The desk isn't grading these … can you override and grade them now?" Ticket 1024681512 (accepted 12/17/26),
   8 NBA prop legs on the Dec 16 LAL@MIN game (8:30 PM CT, final 121-118), sat "couldn't be read" — combos, steals and threes alike.
   Cause: the game search read the Dec 18 board first, found the LAL@MIN rematch there and stopped, so every leg read a box that
   hadn't tipped off. Now the nearest game to the leg's day wins and the day before is read before a later rematch is taken. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const slip = acc => `Ticket Number:\n1024681512\nAccepted Date:\n${acc}\nAmount:\n$1.00\nStatus:\nPending\nTo win:\n$50.00\nType:\nSGP\nDescription:\n8 Leg SGP\n` +
  'SGP 1: BASKETBALL - NBA - Los Angeles Lakers v Minnesota Timberwolves\n' +
  ['points + rebounds - Ayo Dosunmu 15+', 'points + assists + rebounds - Jaden McDaniels 20+', 'points + rebounds - Austin Reaves 20+',
    'points + rebounds - Luka Doncic 30+', 'steals - Luka Doncic 1+', 'points + assists - Luka Doncic 30+',
    'three pointers - Lamelo Ball 3+', 'steals - M. Thybulle 1+'].map(x => `Player ${x} (Game)\n`).join('');
const comp = (a, h, st) => [{ competitors: [{ homeAway: 'away', team: { abbreviation: 'LAL' }, score: a }, { homeAway: 'home', team: { abbreviation: 'MIN' }, score: h }], status: { type: { state: st, completed: st === 'post' } } }];
const ev16 = { id: '401910129', date: '2026-12-17T02:30Z', competitions: comp('121', '118', 'post'), status: { type: { state: 'post' } } };
const ev18 = { id: '401910140', date: '2026-12-19T01:00Z', competitions: comp('0', '0', 'pre'), status: { type: { state: 'pre' } } };
const lab = ['MIN', 'PTS', 'FG', '3PT', 'FT', 'REB', 'AST', 'TO', 'STL', 'BLK'];
const P = (n, pts, tp, reb, ast, stl) => ({ athlete: { displayName: n }, stats: ['34', String(pts), '9-20', tp, '2-2', String(reb), String(ast), '2', String(stl), '0'] });
const box16 = { header: { competitions: [{ date: '2026-12-17T02:30Z', status: { type: { state: 'post' }, period: 4 } }] }, boxscore: { players: [
  { team: { abbreviation: 'LAL' }, statistics: [{ labels: lab, athletes: [P('Luka Doncic', 42, '8-14', 4, 4, 0), P('Austin Reaves', 35, '5-9', 10, 4, 0), P('Matisse Thybulle', 0, '0-2', 4, 2, 2)] }] },
  { team: { abbreviation: 'MIN' }, statistics: [{ labels: lab, athletes: [P('Ayo Dosunmu', 28, '2-5', 10, 3, 2), P('Jaden McDaniels', 15, '1-3', 5, 4, 1), P('LaMelo Ball', 22, '5-15', 5, 17, 1)] }] }] } };
const box18 = { header: { competitions: [{ date: '2026-12-19T01:00Z', status: { type: { state: 'pre' } } }] }, boxscore: { players: [] } };
const WANT = [true, true, true, true, false, true, true, true];
function page(seed) {
  return new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) { x.Date = __pinDate(x.Date); x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
    x.fetch = (u) => { u = String(u); let j = {};
      if (/basketball\/nba\/scoreboard\?dates=20261216&/.test(u)) j = { events: [ev16] };
      else if (/basketball\/nba\/scoreboard\?dates=20261218&/.test(u)) j = { events: [ev18] };
      else if (/basketball\/nba\/scoreboard/.test(u)) j = { events: [] };
      else if (/summary\?event=401910129/.test(u)) j = box16;
      else if (/summary\?event=401910140/.test(u)) j = box18;
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(j), text: () => Promise.resolve(JSON.stringify(j)) }); };
    x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1');
    Object.entries(seed || {}).forEach(([k, v]) => x.localStorage.setItem(k, JSON.stringify(v))); } }).window;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function run(w, acc) {
  w.__T = slip(acc); const r = w.eval('parseSGPTicketText(sgpNormalize(window.__T))');
  for (let k = 0; k < 14; k++) { w.eval(`(get(LS.locked,[])||[]).find(t=>t.id==='ext1024681512').legs.forEach(l=>{try{gradeLeg(l,(get(LS.locked,[])||[]).find(t=>t.id==='ext1024681512').date)}catch(e){}})`); await sleep(150); }
  const G = w.eval(`(()=>{const t=(get(LS.locked,[])||[]).find(t=>t.id==='ext1024681512');return t.legs.map(l=>({p:l.pick,r:gradeLeg(l,t.date)}));})()`);
  return { r, G, found: w.eval('JSON.stringify(FBP_FOUND)') };
}
const now = Date.now();
(async () => { try {
  /* A · a fresh phone: the Dec 18 rematch is on ESPN's board too */
  let w = page(); await sleep(2500);
  let A = await run(w, '12/17/26');
  T('slip: all 8 legs read, nothing skipped', A.r.ok && A.r.legCount === 8 && !(A.r.skipped || []).filter(s => !/no SGP header/.test(s)).length, JSON.stringify([A.r.legCount, A.r.skipped]));
  T('the legs point at the Dec 16 final, not the Dec 18 rematch', /401910129/.test(A.found) && !/401910140/.test(A.found), A.found);
  A.G.forEach((g, i) => T(`graded: ${g.p}`, g.r && g.r.hit === WANT[i], JSON.stringify(g.r)));
  T('Luka 1+ steals reads 0 and loses (the ticket loses on it)', A.G[4].r && /Doncic 0/.test(A.G[4].r.detail || ''), A.G[4].r && A.G[4].r.detail);
  T('LaMelo threes read 5', A.G[6].r && /5/.test(A.G[6].r.detail || ''), A.G[6].r && A.G[6].r.detail);
  w.close();
  /* B · Chris's phone today: the old search already filed only the rematch and marked Dec 17/18 as read */
  w = page({ 'd4.fbevidx': { 'nba:LAL@MIN:20261218': '401910140' }, 'd4.fbptried': { 'nba|dates=20261217': now - 60e3, 'nba|dates=20261218': now - 60e3 } }); await sleep(2500);
  const B = await run(w, '12/17/26');
  T('a phone stuck on the rematch now finds the Dec 16 final', /401910129/.test(B.found), B.found);
  T('…and grades all 8 legs', B.G.every((g, i) => g.r && g.r.hit === WANT[i]), JSON.stringify(B.G.map(g => g.r && g.r.hit)));
  w.close();
  /* C · a ticket on the rematch itself (accepted Dec 18) still reads the Dec 18 game and waits for it */
  w = page(); await sleep(2500);
  const C = await run(w, '12/18/26');
  T('a Dec 18 ticket points at the Dec 18 game', /401910140/.test(C.found) && !/401910129/.test(C.found), C.found);
  T('…and no leg is graded off the Dec 16 box', C.G.every(g => !g.r || g.r.hit == null), JSON.stringify(C.G.map(g => g.r && g.r.hit)));
  w.close();
} catch (e) { T('harness ran', false, e.stack); }
  console.log(out.join('\n')); console.log(`${out.filter(x => x.startsWith('PASS')).length} pass / ${out.filter(x => x.startsWith('FAIL')).length} fail`); process.exit(out.some(x => x.startsWith('FAIL')) ? 1 : 0); })();
