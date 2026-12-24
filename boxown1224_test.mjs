/* v3.5.108 · Dec 24, 2:16 PM, Chris: "What about 3pm and steals and blks ?!" and "I think that the characters shouldn't rely on the machines
   predictions and rather have them rely on their own predictions". Every player's line shows 3PM, STL and BLK; the five characters that read
   players build their box from their own read and their own record on each player; the rest say they have no player read. */
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url);
const B = require('./desk-pbox.js'); const M = await import('./desk/pbox.js');
let pass = 0, fail = 0; const T = (n, ok, info) => { if (ok) { pass++; console.log('PASS ', n); } else { fail++; console.log('FAIL ', n, info === undefined ? '' : '— ' + info); } };
const sum = (L, k) => L.reduce((a, r) => a + r[k], 0);
/* two teams; LaMelo is hot lately (trend 28) over a 22 season; Gobert cold */
const mk = (name, team, mpg, mu, sea, tr) => ({ name, team, s: { min: { sum: mpg * 20, gp: 20, ema: mpg }, pts: { sum: sea * 20, gp: 20 }, reb: { sum: 100, gp: 20 }, ast: { sum: 60, gp: 20 }, fg3: { sum: 30, gp: 20 }, stl: { sum: 20, gp: 20 }, blk: { sum: 10, gp: 20 }, to: { sum: 40, gp: 20 } }, r: [[261223, 0]], _mu: mu, _tr: tr });
const P = {}; [['LaMelo Ball', 'MIN', 33, 24, 22, 28], ['Ayo Dosunmu', 'MIN', 34, 19, 19, 19], ['Jaden McDaniels', 'MIN', 34, 17, 17, 17], ['Rudy Gobert', 'MIN', 31, 9, 10, 7], ['Jonathan Kuminga', 'MIN', 32, 14, 14, 14], ['Bones Hyland', 'MIN', 20, 14, 14, 14],
  ['A One', 'MIL', 34, 25, 25, 25], ['A Two', 'MIL', 30, 15, 15, 15], ['A Three', 'MIL', 30, 14, 14, 14], ['A Four', 'MIL', 28, 12, 12, 12], ['A Five', 'MIL', 26, 10, 10, 10], ['A Six', 'MIL', 22, 8, 8, 8]]
  .forEach(a => { P[a[0].toLowerCase().replace(/[^a-z]/g, '')] = mk(...a); });
const byName = n => Object.values(P).find(p => p.name === n);
const R = { players: () => P, proj: (n, k) => k === 'pts' ? byName(n)._mu : null, status: () => '',
  reads: (n, k) => { const p = byName(n); const S = p.s[k]; const a = S.sum / S.gp; return k === 'pts' ? { mu: p._mu, season: S.sum / S.gp, trend: p._tr } : { mu: a, season: a, trend: a }; },
  match: t => t === 'MIN' ? 0.9 : 1, brier: () => ({ Sim: 0.18, 'Most common': 0.22, Trends: 0.2, Coach: 0.2 }),
  hist: () => ({ 'Trends|nba|lameloball': { w: 2, n: 8, p: 6.2 }, 'Sim|nba|rudygobert': { w: 9, n: 10, p: 7 }, 'Coach|nba|lameloball': { w: 1, n: 2, p: 1.5 } }) };
const base = B.pbxGame('nba', 'MIN@MIL', '2026-12-25', R);
T('the base is v2: season and trend reads ride with every player', base.v === 2 && base.a.r[0].length === 24);
T('the Coach\'s matchup rides per team (MIN 0.9, MIL none)', base.a.cm === 0.9 && base.h.cm === undefined);
T('the Judge\'s weights ride with the game', base.br && base.br.Sim === 0.18);
T('a record rides only with 3+ graded calls', base.hx.Trends.lameloball[1] === 8 && base.hx.Sim.rudygobert && !(base.hx.Coach || {}).lameloball);
const sc = [118, 111], ptsOf = (v, n) => M.pbxBuild(base, sc, v).a.rows.find(r => r.n === n).pts;
T('every character\'s box still adds up to its score', ['Sim', 'Most common', 'Trends', 'Coach', 'Judge', 'Power'].every(v => { const b = M.pbxBuild(base, sc, v); return sum(b.a.rows, 'pts') === 118 && sum(b.h.rows, 'pts') === 111; }));
T('the Scorekeeper (season alone) gives LaMelo less than the Simulator (season + form)', ptsOf('Most common', 'LaMelo Ball') < ptsOf('Sim', 'LaMelo Ball'), ptsOf('Most common', 'LaMelo Ball') + ' vs ' + ptsOf('Sim', 'LaMelo Ball'));
const tr = M.pbxBuild(base, sc, 'Trends');
T('the Historian\'s 2-8 record on LaMelo (expected 6.2) reads him lower than its form alone would', tr.a.rows.find(r => r.n === 'LaMelo Ball').hm < 1, tr.a.rows.find(r => r.n === 'LaMelo Ball').hm);
T('the Simulator\'s 9-10 on Gobert (expected 7) reads him higher', M.pbxBuild(base, sc, 'Sim').a.rows.find(r => r.n === 'Rudy Gobert').hm > 1);
T('a record moves a read at most 12.5%', [...tr.a.rows, ...M.pbxBuild(base, sc, 'Sim').a.rows].every(r => Math.abs(r.hm - 1) <= 0.125 + 1e-9));
T('the Coach\'s read carries tonight\'s defense in its line', M.pbxBuild(base, sc, 'Coach').how === "the season plus form, adjusted for tonight's defense (MIN −10%)", M.pbxBuild(base, sc, 'Coach').how);
T('a character with no player reads says so', M.pbxBuild(base, sc, 'Power').how === 'none' && M.pbxBuild(base, sc, 'Power').a.rows.every(r => r.hm === 1));
T('two characters with the same final score still differ in who scores', JSON.stringify(M.pbxBuild(base, sc, 'Sim').a.rows.map(r => r.pts)) !== JSON.stringify(M.pbxBuild(base, sc, 'Most common').a.rows.map(r => r.pts)));
T('an old (v1) base still draws, from the machine\'s numbers', (() => { const v1 = JSON.parse(JSON.stringify(base)); v1.v = 1; [v1.a, v1.h].forEach(t => t.r = t.r.map(a => a.slice(0, 12))); return sum(M.pbxBuild(v1, sc, 'Trends').a.rows, 'pts') === 118; })());
const html = M.pbxHtml({ sp: 'nba', id: 'own', a: { ab: 'MIN' }, h: { ab: 'MIL' }, base, chars: [{ v: 'Trends', name: 'The Historian', color: '#34d399', sc }, { v: 'Power', name: 'The Commissioner', color: '#818cf8', sc }] });
T('3PM, STL and BLK head every team', (html.match(/<i>PTS<\/i><i>REB<\/i><i>AST<\/i><i>3PM<\/i><i>STL<\/i><i>BLK<\/i>/g) || []).length === 4);
T('every player row carries six stat cells', (() => { const r = html.split('class="pbx-r')[1]; return (r.match(/class="pbx-c"/g) || []).length === 5 && /class="pbx-pt"/.test(r); })());
T('the Historian\'s box says whose read it is', /Historian’s own read of every player: recent form, weighted heavy, moved by its record on each player\./.test(html));
T('and names the record that moved it', /Historian’s own record moves one player: LaMelo Ball 2-6 on its props \(it expected 6 hits\), read \d+% lower\./.test(html), (html.match(/Historian’s own record[^<]*/) || [])[0]);
T('the Commissioner\'s box says it has no player read', /Commissioner doesn’t read players yet, so this box is the machine’s player numbers, scaled to Commissioner’s score\./.test(html));
T('the machine loads pbox v2', /import\('\.\/desk\/pbox\.js\?v=2'\)/.test(fs.readFileSync('desk-pbox.js', 'utf8')) && fs.readFileSync('min/desk-pbox.js', 'utf8') === fs.readFileSync('desk-pbox.js', 'utf8'));
console.log(`\n${pass}/${pass + fail} pass`); if (fail) process.exit(1);
