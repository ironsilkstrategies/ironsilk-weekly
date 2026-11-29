/* v3.5.41 · Nov 29, Chris pasted ticket 1019992791 (22 legs, 4 NFL SGPs): "Teams not recognized". The teams read; 6 legs didn't:
   kicker props ("1+ Field goals", "4+ Kicking points", "4+ PATs made"), and the import note counted those same 6 lines twice
   ("6 player-prop lines not recognized — 6 lines unrecognized"). Kicker props now read and grade from ESPN's kicking row (FG "3/3",
   XP "1/1", PTS "10": the labels a real Week 12 box carries), from this page's own box (the football engine's keeps no kicking rows),
   and the note counts a line once. The book's football SGP headers list HOME v AWAY (all four games here, checked against NFL.com:
   Ravens at Texans, Falcons at Vikings, Saints at Bengals, Giants at Colts), so a cold page orients them right; a slate still wins. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 700) : ''}`);
const TICKET = `Ticket Number:
1019992791
Accepted Date:
11/29/26
Amount:
$1.00
Status:
Pending
To win:
$333.14
Type:
SGPs Combined
Description:
22 Leg Parlay (Includes 4 SGPs)
SGP 1: FOOTBALL - NFL - Houston Texans v Baltimore Ravens
Player stats - K. Fairbairn 1+ Field goals (Game)
Player stats - C.J. Stroud 1+ Passing TDs thrown (Game)
Total points - Over 42.5 (Game)
Spread - Ravens +11.5 (Game)
SGP 2: FOOTBALL - NFL - Minnesota Vikings v Atlanta Falcons
Player stats - K. Cousins 200+ Passing yds (Game)
Player stats - K. Cousins 1+ Passing TDs thrown (Game)
Player stats - Will Reichard 1+ Field goals (Game)
Player stats - Will Reichard 4+ Kicking points (Game)
Total points - Under 46.5 (Game)
Spread - Falcons +11.5 (Game)
SGP 3: FOOTBALL - NFL - Cincinnati Bengals v New Orleans Saints
Player stats - J. Burrow 1+ Passing TDs thrown (Game)
Player stats - Chris Olave 4+ Receptions (Game)
Total points - Over 43.5 (Game)
Player stats - E. McPherson 5+ Kicking points (Game)
Spread - Saints +15.5 (Game)
SGP 4: FOOTBALL - NFL - Indianapolis Colts v New York Giants
Player receiving yards + rushing yards - Jonathan Taylor 70+ (Game)
Player stats - Dominic Zvada 1+ Field goals (Game)
Player stats - Malik Nabers 4+ Receptions (Game)
Player stats - Jonathan Taylor 50+ Rushing yds (Game)
Spread - Colts +10.5 (Game)
Total points - Over 36.5 (Game)
Player stats - Spencer Shrader 4+ PATs made (Game)`;
const NOW = Date.parse('2026-11-29T14:15:00Z');
function page(file, seed) {
  let html = fs.readFileSync(path.join(W, file), 'utf8');
  html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
  return new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/' + file, pretendToBeVisual: true, beforeParse(x) {
    const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
    x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1');
    if (seed) for (const [k, v] of Object.entries(seed)) x.localStorage.setItem(k, JSON.stringify(v)); } }).window;
}
const legsOf = (w, id) => (w.eval(`(get(LS.locked,[])||[]).find(t=>t.id==='${id}')`) || {}).legs || [];
/* an ESPN summary the way a real NFL box comes (labels from Week 12, PHI at PIT: FG "3/3", PCT, LONG, XP "1/1", PTS "10") */
const KL = ['FG', 'PCT', 'LONG', 'XP', 'PTS'], KK = ['fieldGoalsMade/fieldGoalAttempts', 'fieldGoalPct', 'longFieldGoalMade', 'extraPointsMade/extraPointAttempts', 'totalKickingPoints'];
const summary = (state, teams) => ({ header: { competitions: [{ status: { period: state === 'post' ? 4 : 3, type: { state } } }] }, boxscore: { players: teams.map(([ab, kick, rec]) => ({ team: { abbreviation: ab }, statistics: [
  { name: 'passing', labels: ['C/ATT', 'YDS', 'AVG', 'TD', 'INT'], athletes: [] }, { name: 'receiving', labels: ['REC', 'YDS', 'AVG', 'TD', 'LONG', 'TGTS'], athletes: rec || [] },
  ...(kick ? [{ name: 'kicking', labels: KL, keys: KK, athletes: kick.map(([n, s]) => ({ athlete: { displayName: n }, stats: s })) }] : [])] })) } });
const w = page('nfl.html'), wSlate = page('nfl.html', { 'd4.nflgames': { '2026w12': { v: [{ id: '401873085', away: { abbr: 'HOU' }, home: { abbr: 'BAL' }, date: '2026-11-29T18:00:00Z' }] } } });
setTimeout(async () => { try {
  /* 1 · the ticket as pasted, on a page that knows nothing of today's slate */
  w.__T = TICKET; const r = w.eval('parseSGPTicketText(sgpNormalize(window.__T))'); const L = legsOf(w, 'ext1019992791');
  T('ticket 1019992791: all 22 legs read, nothing skipped', r.ok && r.legCount === 22 && !(r.skipped || []).length && !r.propSkipped && L.length === 22, JSON.stringify([r.legCount, r.propSkipped, r.skipped]));
  const games = [...new Set(L.map(l => l.game))];
  T('the four games read the way they\'re played (home team named first): BAL@HOU, ATL@MIN, NO@CIN, NYG@IND', games.join(',') === 'BAL@HOU,ATL@MIN,NO@CIN,NYG@IND', games.join(','));
  const K = L.filter(l => l.fbProp && l.fbProp.cat === 'kicking').map(l => `${l.game} ${l.pick} ${l.fbProp.field}${l.fbProp.part == null ? '' : '/' + l.fbProp.part} ${l.fbProp.thr}`);
  T('the six kicker legs: field goals (FG made), kicking points (PTS), PATs made (XP made), each in its own game', JSON.stringify(K) === JSON.stringify(['BAL@HOU K. Fairbairn 1+ field goals FG/0 1', 'ATL@MIN Will Reichard 1+ field goals FG/0 1', 'ATL@MIN Will Reichard 4+ kicking points PTS 4', 'NO@CIN E. McPherson 5+ kicking points PTS 5', 'NYG@IND Dominic Zvada 1+ field goals FG/0 1', 'NYG@IND Spencer Shrader 4+ PATs made XP/0 4']), JSON.stringify(K));
  const lines = L.filter(l => !l.isProp).map(l => `${l.game} ${l.pick}`);
  T('the game lines keep their teams: BAL +11.5, ATL +11.5, NO +15.5, IND +10.5 and the four totals', JSON.stringify(lines) === JSON.stringify(['BAL@HOU Over 42.5', 'BAL@HOU BAL +11.5', 'ATL@MIN Under 46.5', 'ATL@MIN ATL +11.5', 'NO@CIN Over 43.5', 'NO@CIN NO +15.5', 'NYG@IND IND +10.5', 'NYG@IND Over 36.5']), JSON.stringify(lines));
  T('stake and to-win carried ($1 to win $333.14)', w.eval(`(get(LS.locked,[])||[]).find(t=>t.id==='ext1019992791').toWin`) === '333.14');
  /* 2 · a slate that says otherwise still has the last word */
  wSlate.__T = TICKET; wSlate.eval('parseSGPTicketText(sgpNormalize(window.__T))'); const LS2 = legsOf(wSlate, 'ext1019992791');
  T('a known slate still decides: told HOU@BAL, the first game follows it', LS2.length === 22 && LS2[0].game === 'HOU@BAL', LS2.length && LS2[0].game);
  /* 3 · the import note: once per line */
  const w3 = page('nfl.html'); await new Promise(res => setTimeout(res, 900));
  w3.__T = TICKET; const n1 = (await w3.eval('intakeText(window.__T)')).how;
  T('the import note for the whole ticket: "Ticket #1019992791 saved — 22 legs to My Parlays", nothing unrecognized', /^Ticket #1019992791 saved — 22 legs to My Parlays$/.test(n1), n1);
  w3.__T = TICKET.replace('1019992791', '1019992792') + '\nPlayer stats - Spencer Shrader 2+ Onside kicks recovered (Game)';
  const n2 = (await w3.eval('intakeText(window.__T)')).how;
  T('a prop line it can\'t read is counted once ("1 player-prop line not recognized", not again as "1 line unrecognized")', /22 legs to My Parlays — 1 player-prop line not recognized$/.test(n2) && !/other line|lines? unrecognized/.test(n2), n2);
  /* 4 · grading from a real-shaped box */
  w.__S = summary('post', [['HOU', [["Ka'imi Fairbairn", ['2/3', '66.7', '48', '3/3', '9']]]], ['BAL', [['Tyler Loop', ['1/1', '100.0', '41', '2/2', '5']]]]]);
  const box = w.eval('fbpParseBox(window.__S)');
  T('this page\'s own box keeps the kicking row, with ESPN\'s labels', !!(box.teamStats.HOU.kicking && box.teamStats.HOU.kicking[0].FG === '2/3' && box.teamStats.HOU.kicking[0].PTS === '9'), JSON.stringify(box.teamStats.HOU.kicking));
  const g = (leg, b) => { w.__L = leg; w.__B = b; return w.eval('gradeFBSpecialProp(window.__L,window.__B,null)'); };
  const fair = L.find(l => /Fairbairn/.test(l.pick)), g1 = g(fair, box);
  T('K. Fairbairn 1+ field goals, final 2 of 3: a win ("Ka\'imi Fairbairn 2 field goals")', g1.hit === true && /Fairbairn 2 field goals/.test(g1.detail), JSON.stringify(g1));
  const mk = (n, p) => Object.assign(JSON.parse(JSON.stringify(L.find(l => l.pick.includes(n)))), {});
  w.__S = summary('post', [['ATL', null], ['MIN', [['Will Reichard', ['1/2', '50.0', '38', '2/2', '5']]]], ['CIN', [['Evan McPherson', ['0/1', '0.0', '0', '3/3', '3']]]], ['IND', [['Spencer Shrader', ['1/1', '100.0', '30', '3/4', '6']]]], ['NYG', [['Dominic Zvada', ['0/0', '', '', '2/2', '2']]]]]);
  const box2 = w.eval('fbpParseBox(window.__S)');
  const rp = g(mk('Reichard 4+'), box2), mc = g(mk('McPherson'), box2), sh = g(mk('Shrader'), box2), zv = g(mk('Zvada'), box2);
  T('Will Reichard 4+ kicking points, final 5: a win', rp.hit === true && /5 kicking points/.test(rp.detail), JSON.stringify(rp));
  T('E. McPherson 5+ kicking points, final 3: a loss', mc.hit === false && /3 kicking points/.test(mc.detail), JSON.stringify(mc));
  T('Spencer Shrader 4+ PATs made, final 3 of 4: a loss (made counts, not tries)', sh.hit === false && /3 PATs made/.test(sh.detail), JSON.stringify(sh));
  T('Dominic Zvada 1+ field goals, final 0 of 0 but on the kicking row: a loss, not a void', zv.hit === false && /0 field goals/.test(zv.detail), JSON.stringify(zv));
  w.__S = summary('in', [['IND', [['Spencer Shrader', ['0/0', '', '', '2/2', '2']]]], ['NYG', null]]);
  const live = g(mk('Shrader'), w.eval('fbpParseBox(window.__S)'));
  T('live: Shrader 2 PATs so far, still open ("2 PATs made so far")', live.hit === null && live.live === true && /2 PATs made so far/.test(live.detail), JSON.stringify(live));
  /* 5 · which box a kicker leg reads */
  w.__B2 = box2; const pick = w.eval(`(()=>{const id='T1',now=Date.now();FB_BOX_CACHE[id]={ts:now,teamStats:{IND:{passing:[],rushing:[],receiving:[]}}};FBP_MEM[id]={ts:now-1000,box:window.__B2};
    return {kick:fbpBox(id,'nfl','kicking')===window.__B2,pass:fbpBox(id,'nfl','')===FB_BOX_CACHE[id],old:fbpBox(id,'nfl',true)===window.__B2};})()`);
  T('a kicker leg reads this page\'s box (the engine\'s has no kicking rows); a passing leg still takes the engine\'s; "true" still means defensive', pick.kick && pick.pass && pick.old, JSON.stringify(pick));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 600)); }
  console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0); }, 1500);
