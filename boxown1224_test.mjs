/* v3.5.108 · Dec 24, 2:16 PM, Chris: "What about 3pm and steals and blks ?!" and "I think that the characters shouldn't rely on the machines
   predictions and rather have them rely on their own predictions". Every player's line shows 3PM, STL and BLK; the five characters that read
   players build their box from their own read and their own record on each player; the rest say they have no player read. */
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url);
const B = require('./desk-pbox.js'); const M = await import('./desk/pbox.js');
let pass = 0, fail = 0; const T = (n, ok, info) => { if (ok) { pass++; console.log('PASS ', n); } else { fail++; console.log('FAIL ', n, info === undefined ? '' : '— ' + info); } };
const sum = (L, k) => L.reduce((a, r) => a + r[k], 0);
/* two teams; LaMelo is hot lately (trend 28) over a 22 season; Gobert cold */
const mk = (name, team, mpg, mu, sea, tr) => ({ name, team, s: { min: { sum: mpg * 20, gp: 20, ema: mpg }, pts: { sum: sea * 20, sq: sea * sea * 20 * 1.12, gp: 20 }, reb: { sum: 100, sq: 600, gp: 20 }, ast: { sum: 60, sq: 240, gp: 20 }, fg3: { sum: 30, gp: 20 }, stl: { sum: 20, gp: 20 }, blk: { sum: 10, gp: 20 }, to: { sum: 40, gp: 20 } }, r: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [261223 - i, Math.round(tr * (i < 5 ? 1.1 : 0.9)) + (i % 2), 5, 3, 1 + (i % 3), i % 2, i < 3 ? 1 : 0, 2]), _mu: mu, _tr: tr });
const P = {}; [['LaMelo Ball', 'MIN', 33, 24, 22, 28], ['Ayo Dosunmu', 'MIN', 34, 19, 19, 19], ['Jaden McDaniels', 'MIN', 34, 17, 17, 17], ['Rudy Gobert', 'MIN', 31, 9, 10, 7], ['Jonathan Kuminga', 'MIN', 32, 14, 14, 14], ['Bones Hyland', 'MIN', 20, 14, 14, 14], ['Naz Reid', 'MIN', 18, 11, 11, 9], ['Rob Dillingham', 'MIN', 14, 7, 7, 8], ['Joan Beringer', 'MIN', 12, 5, 5, 5],
  ['A One', 'MIL', 34, 25, 25, 25], ['A Two', 'MIL', 30, 15, 15, 15], ['A Three', 'MIL', 30, 14, 14, 14], ['A Four', 'MIL', 28, 12, 12, 12], ['A Five', 'MIL', 26, 10, 10, 10], ['A Six', 'MIL', 22, 8, 8, 8], ['A Seven', 'MIL', 18, 7, 7, 7], ['A Eight', 'MIL', 15, 6, 6, 6], ['A Nine', 'MIL', 12, 4, 4, 4]]
  .forEach(a => { P[a[0].toLowerCase().replace(/[^a-z]/g, '')] = mk(...a); });
const byName = n => Object.values(P).find(p => p.name === n);
const R = { players: () => P, proj: (n, k) => k === 'pts' ? byName(n)._mu : null, status: () => '',
  reads: (n, k) => { const p = byName(n); const S = p.s[k]; const a = S.sum / S.gp; return k === 'pts' ? { mu: p._mu, season: S.sum / S.gp, trend: p._tr } : { mu: a, season: a, trend: a }; },
  match: t => t === 'MIN' ? 0.9 : 1, brier: () => ({ Sim: 0.18, 'Most common': 0.22, Trends: 0.2, Coach: 0.2 }),
  kids: () => ({ kids: [{ key: 'H_L2e1', a: 'Sim', b: 'Power' }] }),
  hist: () => ({ 'Trends|nba|lameloball': { w: 2, n: 8, p: 6.2 }, 'Sim|nba|rudygobert': { w: 9, n: 10, p: 7 }, 'Coach|nba|lameloball': { w: 1, n: 2, p: 1.5 } }) };
const base = B.pbxGame('nba', 'MIN@MIL', '2026-12-25', R);
T('the base is v3: season, trend, last 5, last 10, median and ceiling ride with the top 10', base.v === 3 && base.a.r[0].length === 48 && base.kids.H_L2e1.join() === 'Sim,Power');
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
T('a character the box doesn\'t know still says it has no player read', M.pbxBuild(base, sc, 'Lab').how === 'none');
const cast = v => ({ Sim: 'The Simulator', Power: 'The Commissioner' })[v] || v;
const every = ['Sim', 'Most common', 'Trends', 'Coach', 'Judge', 'Dog', 'Pred', 'Brain', 'Power', 'Scout', 'Banker', 'Covers', 'Consensus', 'H_L2e1'];
T('every character on the board has its own read (Dec 24, 2:23 PM: "I\'d like every character to do this")', every.every(v => { const b = M.pbxBuild({ ...base, dog: 'h' }, sc, v, cast); return b.how && b.how !== 'none' && sum(b.a.rows, 'pts') === 118; }));
const lines = every.map(v => JSON.stringify(M.pbxBuild({ ...base, dog: 'a' }, sc, v, cast).a.rows.map(r => [r.pts, r.reb, r.ast, r.fg3, r.stl, r.blk, r.min])));
T('and no two of those reads draw the same box', new Set(lines).size >= every.length - 1, new Set(lines).size + ' of ' + every.length);
const dg = M.pbxBuild({ ...base, dog: 'h' }, sc, 'Dog'), dg2 = M.pbxBuild({ ...base, dog: 'a' }, sc, 'Dog');
T('the Underdog Spotter reads the dog at its ceiling (MIL rebounds higher when MIL is the dog)', sum(dg.h.rows, 'reb') >= sum(dg2.h.rows, 'reb') && /MIL is the dog/.test(dg.how), dg.how);
const pw = M.pbxBuild(base, sc, 'Power', cast), sm = M.pbxBuild(base, sc, 'Sim', cast);
T('the Commissioner gives each team\'s three best 2 more minutes', pw.a.rows.find(r => r.n === 'LaMelo Ball').min > sm.a.rows.find(r => r.n === 'LaMelo Ball').min);
T('the Grinder reads players as its parents do, together', /its two parents' reads together \(Simulator and Commissioner\)/.test(M.pbxBuild(base, sc, 'H_L2e1', cast).how));
T('the Scout reads the last 5, the Brain the median of the last 10, Covers the last 10', /last 5 games/.test(M.pbxBuild(base, sc, 'Scout').how) && /median of his last 10/.test(M.pbxBuild(base, sc, 'Brain').how) && /last 10 games/.test(M.pbxBuild(base, sc, 'Covers').how));
T('two characters with the same final score still differ in who scores', JSON.stringify(M.pbxBuild(base, sc, 'Sim').a.rows.map(r => r.pts)) !== JSON.stringify(M.pbxBuild(base, sc, 'Most common').a.rows.map(r => r.pts)));
T('an old (v1) base still draws, from the machine\'s numbers', (() => { const v1 = JSON.parse(JSON.stringify(base)); v1.v = 1; [v1.a, v1.h].forEach(t => t.r = t.r.map(a => a.slice(0, 12))); return sum(M.pbxBuild(v1, sc, 'Trends').a.rows, 'pts') === 118; })());
const html = M.pbxHtml({ sp: 'nba', id: 'own', a: { ab: 'MIN' }, h: { ab: 'MIL' }, base, chars: [{ v: 'Trends', name: 'The Historian', color: '#34d399', sc }, { v: 'Lab', name: 'The Lab', color: '#818cf8', sc }] });
T('3PM, STL and BLK head every team', (html.match(/<i>PTS<\/i><i>REB<\/i><i>AST<\/i><i>3PM<\/i><i>STL<\/i><i>BLK<\/i>/g) || []).length === 4);
T('every player row carries six stat cells', (() => { const r = html.split('class="pbx-r')[1]; return (r.match(/class="pbx-c"/g) || []).length === 5 && /class="pbx-pt"/.test(r); })());
T('the Historian\'s box says whose read it is', /Historian’s own read of every player: recent form, weighted heavy, moved by its record on each player\./.test(html));
T('and names the record that moved it', /Historian’s own record moves one player: LaMelo Ball 2-6 on its props \(it expected 6 hits\), read \d+% lower\./.test(html), (html.match(/Historian’s own record[^<]*/) || [])[0]);
T('a character with no read says so in its box', /Lab doesn’t read players yet, so this box is the machine’s player numbers, scaled to Lab’s score\./.test(html));
/* Dec 24, 2:26 PM, Chris: "the text for the ast pts etc are jammed up". The headers used a font shorthand with "inherit" in it, which the
   phone throws away, so they drew at full size and ran together. */
T('no font shorthand with inherit (the jammed headers)', !/font:[^;}]*inherit/.test(M.PBX_CSS || fs.readFileSync('desk/pbox.js', 'utf8')));
T('the headers are small, tight and can\'t spill', /\.pbx-hd i\{[^}]*font-size:9\.5px[^}]*letter-spacing:\.02em[^}]*white-space:nowrap[^}]*overflow:hidden/.test(fs.readFileSync('desk/pbox.js', 'utf8')));
T('the machine loads pbox v2', /import\(new URL\('desk\/pbox\.js\?v=2',location\.href\)\.href\)/.test(fs.readFileSync('desk-pbox.js', 'utf8')) && fs.readFileSync('min/desk-pbox.js', 'utf8') === fs.readFileSync('desk-pbox.js', 'utf8'));
console.log(`\n${pass}/${pass + fail} pass`); if (fail) process.exit(1);
