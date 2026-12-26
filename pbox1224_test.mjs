/* v3.5.102 · Dec 24, Chris: "why can't each character have a predicted box score with each players predicted stat lines showing up to back
   their predictions" and "Anthony Edward's is out so … everybody on the team especially lamelo would have to step up". Every character's
   own box (desk-pbox.js base + desk/pbox.js box and drawing), and the Context check's teammate-out tag split into new and old absences. */
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url);
const B = require('./desk-pbox.js'), X = require('./desk-ctx.js');
const M = await import('./desk/pbox.js');
let pass = 0, fail = 0; const T = (name, ok, info) => { if (ok) { pass++; console.log('PASS ', name); } else { fail++; console.log('FAIL ', name, info === undefined ? '' : '— ' + info); } };
const sum = (L, k) => L.reduce((a, r) => a + r[k], 0);

/* a Minnesota with Edwards out since October, a guard out since Dec 21, LaMelo questionable, and a player gone since Nov 1 */
const pl = (name, team, mpg, pts, reb, ast, fg3, lastD, pos) => ({ name, team, pos, s: { min: { sum: mpg * 20, gp: 20, ema: mpg }, pts: { sum: pts * 20, gp: 20 }, reb: { sum: reb * 20, gp: 20 },
  ast: { sum: ast * 20, gp: 20 }, fg3: { sum: fg3 * 20, gp: 20 }, stl: { sum: 20, gp: 20 }, blk: { sum: 10, gp: 20 }, to: { sum: 40, gp: 20 } }, r: [[lastD - 2, 0], [lastD, 0]] });
const P = {}; [['Anthony Edwards', 'MIN', 35, 36.6, 5.4, 3.6, 5.1, 261026, 'G'], ['LaMelo Ball', 'MIN', 32.6, 22.8, 4.5, 8.3, 3.4, 261223, 'G'],
  ['Ayo Dosunmu', 'MIN', 34.2, 19, 3.5, 4, 2, 261223, 'G'], ['Jaden McDaniels', 'MIN', 34.5, 17.3, 5, 2.5, 1.5, 261223, 'F'], ['Jonathan Kuminga', 'MIN', 32.4, 14.5, 5.5, 2, 1, 261223, 'F'],
  ['Rudy Gobert', 'MIN', 30.6, 9.5, 11, 1.5, 0, 261223, 'C'], ['Terrence Shannon Jr.', 'MIN', 25.9, 14.5, 3, 2, 2, 261221, 'G'], ['Trey Lyles', 'MIN', 22.1, 8, 5, 1.5, 1.5, 261223, 'F'],
  ['Bones Hyland', 'MIN', 20, 14.8, 2, 3.5, 2.5, 261223, 'G'], ['Joan Beringer', 'MIN', 17.1, 4.6, 4.5, 0.5, 0, 261223, 'C'], ["De'Aaron Test", 'MIN', 12.7, 5.9, 1.5, 2, 1, 261223, 'G'],
  ['Long Gone', 'MIN', 18, 7, 3, 1, 1, 261101, 'F'],
  ['Giannis Antetokounmpo', 'MIL', 34, 30, 11, 6, 0.5, 261223, 'F'], ['Kel\'el Ware', 'MIL', 28, 12, 9, 1, 0.5, 261223, 'C'], ['Kyle Kuzma', 'MIL', 30, 15, 5, 2, 1.5, 261223, 'F'],
  ['Brayden Burries', 'MIL', 26, 11, 3, 2, 2, 261223, 'G'], ['Kevin Porter Jr.', 'MIL', 31, 16, 4, 6, 1.5, 261223, 'G'], ['Bobby Portis', 'MIL', 24, 12, 7, 1, 1.5, 261223, 'F'],
  ['AJ Green', 'MIL', 22, 8, 2, 1, 2.5, 261223, 'G'], ['Gary Trent Jr.', 'MIL', 25, 10, 2, 1.5, 2.5, 261223, 'G'], ['Taurean Prince', 'MIL', 20, 6, 3, 1, 1.2, 261223, 'F']]
  .forEach(a => { P[a[0].toLowerCase().replace(/[^a-z]/g, '')] = pl(...a); });
const STATUS = { 'Anthony Edwards': 'Out', 'Terrence Shannon Jr.': 'Out', 'LaMelo Ball': 'Questionable' };
const R = { players: () => P, proj: () => null, status: n => STATUS[n] || '' };
const base = B.pbxGame('nba', 'MIN@MIL', '2026-12-25', R);

/* 1 · the base */
T('a game base comes back for both teams', !!base && base.a.t === 'MIN' && base.h.t === 'MIL');
T('a new absence (played Dec 21) is a new absence', JSON.stringify((base.a.f || []).map(x => x[0])) === '["Terrence Shannon Jr."]', JSON.stringify(base.a.f));
T('Edwards, out since Oct 26, is named as an old absence and has no line', (base.a.o || []).some(x => x[0] === 'Anthony Edwards' && x[2] === 261026) && !base.a.r.some(r => r[0] === 'Anthony Edwards'));
T('a player off the report who hasn\'t played in 3 weeks is left out', !base.a.r.some(r => r[0] === 'Long Gone'));
T('LaMelo is questionable and keeps his line', base.a.r.some(r => r[0] === 'LaMelo Ball' && r[10] === 'q'));
T('rows run most minutes first', base.a.r.every((r, i, L) => !i || L[i - 1][1] >= r[1]));
T('fewer than 5 players on file → no base', B.pbxGame('nba', 'MIN@XXX', '2026-12-25', R) === null);

/* 2 · a character's box adds up to its score */
const box = M.pbxBuild(base, [118, 111]);
T('the points add up to the character\'s score exactly, both teams', sum(box.a.rows, 'pts') === 118 && sum(box.h.rows, 'pts') === 111, sum(box.a.rows, 'pts') + '–' + sum(box.h.rows, 'pts'));
T('the minutes add up to a full game (240), both teams', sum(box.a.rows, 'min') === 240 && sum(box.h.rows, 'min') === 240, sum(box.a.rows, 'min') + ' / ' + sum(box.h.rows, 'min'));
T('nobody plays past 40 minutes', [...box.a.rows, ...box.h.rows].every(r => r.min <= 40));
T('whole numbers, like a real box', [...box.a.rows, ...box.h.rows].every(r => ['min', 'pts', 'reb', 'ast', 'fg3'].every(k => Number.isInteger(r[k]))));
T('threes never outrun the points', [...box.a.rows, ...box.h.rows].every(r => r.fg3 * 3 <= r.pts));
const mel = box.a.rows.find(r => r.n === 'LaMelo Ball'), gob = box.a.rows.find(r => r.n === 'Rudy Gobert');
T('LaMelo gets more points than his average when MIN scores 118 short a guard', mel.pts >= 23, JSON.stringify(mel));
T('a star\'s minutes move a little, not a lot (the replay: +0.7)', Math.abs(mel.min - 32.6) <= 3.5, mel.min);
T('the new absence is named, with who picks up his minutes', box.a.notes.some(n => n.k === 'fresh' && /Shannon Jr\. \(last played Dec 21\) is out/.test(n.t)), JSON.stringify(box.a.notes));
T('Edwards is named as already in everyone\'s numbers', box.a.notes.some(n => n.k === 'old' && /Anthony Edwards has been out since Oct 26, so his absence is already in everyone's numbers/.test(n.t)));
T('LaMelo\'s questionable tag is said', box.a.notes.some(n => n.k === 'q' && /LaMelo Ball is questionable/.test(n.t)));
T('no blowout note in a 7-point game', !box.a.notes.some(n => n.k === 'blow'));
T('a different character\'s score gives a different box', JSON.stringify(M.pbxBuild(base, [104, 96]).a.rows.map(r => r.pts)) !== JSON.stringify(box.a.rows.map(r => r.pts)));

/* 3 · a blowout in the character's own score sits the starters */
const bl = M.pbxBuild(base, [131, 104]);
const giaBl = bl.h.rows.find(r => r.n === 'Giannis Antetokounmpo'), giaN = box.h.rows.find(r => r.n === 'Giannis Antetokounmpo');
T('a 27-point score sits a 34-minute star about 4 minutes', giaN.min - giaBl.min >= 3 && giaN.min - giaBl.min <= 5, giaN.min + ' → ' + giaBl.min);
T('and says so', bl.h.notes.some(n => n.k === 'blow' && /27-point game/.test(n.t)));
T('the minutes still add up in a blowout', sum(bl.a.rows, 'min') === 240 && sum(bl.h.rows, 'min') === 240);

/* 4 · college: 200 minutes, no blowout rule (the replay measured it in the NBA only) */
const cb = M.pbxSide('ncaab', { t: 'IU', r: [['A', 34, 18, 6, 3, 2, 1, 0, 2, 10, '', 'G'], ['B', 33, 14, 4, 4, 1, 1, 0, 2, 10, '', 'G'], ['C', 30, 12, 8, 1, 0, 0, 1, 1, 10, '', 'C'],
  ['D', 28, 9, 5, 2, 1, 1, 0, 1, 10, '', 'F'], ['E', 27, 8, 5, 1, 1, 1, 0, 1, 10, '', 'F'], ['F', 20, 6, 3, 1, 1, 0, 0, 1, 10, '', 'G'], ['G', 15, 4, 3, 0, 0, 0, 0, 1, 10, '', 'F'], ['H', 13, 3, 2, 1, 0, 0, 0, 1, 10, '', 'G']] }, 88, 30);
T('college boxes fill 200 minutes', sum(cb.rows, 'min') === 200, sum(cb.rows, 'min'));
T('college points add up and no blowout note', sum(cb.rows, 'pts') === 88 && !cb.notes.some(n => n.k === 'blow'));

/* 5 · the character's props on its own box */
const bk = M.pbxBacks(box, [{ player: 'LaMelo Ball', k: 'pts', thr: 15, side: 'over' }, { player: 'Rudy Gobert', k: 'reb', thr: 20, side: 'over' }, { player: 'Rudy Gobert', k: 'pr', thr: 15, side: 'over' },
  { player: 'Nobody Here', k: 'pts', thr: 10, side: 'over' }]);
T('LaMelo 15+ pts is backed by his own box', bk.get('lameloball')[0].ok === true && bk.get('lameloball')[0].v === mel.pts);
T('Gobert 20+ rebounds is flagged (his box says fewer)', bk.get('rudygobert')[0].ok === false && bk.get('rudygobert')[0].v === gob.reb);
T('a combo prop adds the stats', bk.get('rudygobert')[1].v === gob.pts + gob.reb && bk.get('rudygobert')[1].lab === '15+ pts+reb');
T('a prop on a player not in the box is left off', bk.size === 2);
T('a half-point line reads as Over, an under as Under', M.pbxBacks(box, [{ player: 'LaMelo Ball', k: 'ast', thr: 6.5, side: 'over' }, { player: 'LaMelo Ball', k: 'fg3', thr: 9, side: 'under' }]).get('lameloball').map(x => x.lab).join('|') === 'Over 6.5 ast|Under 9 3s');

/* 6 · the drawing */
const chars = [{ v: 'Power', name: 'The Commissioner', color: '#818cf8', sc: [118, 111] }, { v: 'Sim', name: 'The Simulator', color: '#FFD75E', sc: [122, 111] }, { v: 'Coach', name: 'The Coach', color: '#5FD3E8', sc: [114, 111] }];
const html = M.pbxHtml({ sp: 'nba', id: 'nba|MIN@MIL|2026-12-23', a: { ab: 'MIN', nick: 'Timberwolves' }, h: { ab: 'MIL', nick: 'Bucks' }, base, chars, props: { Power: [{ player: 'LaMelo Ball', k: 'pts', thr: 15, side: 'over' }] } });
T('one tab and one box per character', (html.match(/class="pbx-i /g) || []).length === 3 && (html.match(/class="pbx-l /g) || []).length === 3 && (html.match(/class="pbx-p /g) || []).length === 3);
T('the first character is open', /id="pbx-nbaMINMIL20261223-0" data-v="Power" checked/.test(html));
T('each box has the court in 3D', (html.match(/<svg class="pc-svg"/g) || []).length === 3);
T('the court shows ten players on it, with points', (html.split('pbx-p0')[1].split('pbx-p1')[0].match(/class="pc-pin"/g) || []).length === 10);
T('each character\'s score is on its tab', />Commissioner <b>118–111<\/b>/.test(html) && />Simulator <b>122–111<\/b>/.test(html));
T('the score bug says who wins and by how much', /<b>MIN by 7<\/b><span>Total 229<\/span>/.test(html));
T('a name with an apostrophe is escaped', html.includes('De&#39;Aaron Test') && !html.includes("De'Aaron Test"));
T('the props line says how many of its props its box backs', /<b>All 1<\/b> of Commissioner's props on this game clear in its own box/.test(html.replace(/&#39;/g, "'")));
{ const big = { ...base, h: { ...base.h, r: [...base.h.r, ['Bench A', 6, 2, 1, 0, 0, 0, 0, 0, 5, '', 'G'], ['Bench B', 5, 2, 1, 0, 0, 0, 0, 0, 5, '', 'F'], ['Bench C', 4, 1, 1, 0, 0, 0, 0, 0, 5, '', 'F']] } };
  const h2 = M.pbxHtml({ sp: 'nba', id: 'b', a: { ab: 'MIN' }, h: { ab: 'MIL' }, base: big, chars: [chars[0]] }), mil = h2.split('>Bucks<').length > 1 ? h2.split('>MIL</span><b>')[2] || h2.split('>MIL</span><b>').pop() : '';
  const bx = M.pbxBuild(big, [118, 111]);
  T('past ten players a side, the rest of the bench is one row that keeps the total', bx.h.rows.length > 10 && /Rest of the bench \(\d+\)/.test(h2), bx.h.rows.length); }
T('a backed prop shows its check and the box value', new RegExp(`✓ 15\\+ pts <small>box ${mel.pts}</small>`).test(html));
T('no box without a base or without characters', M.pbxHtml({ base: null, chars }) === '' && M.pbxHtml({ base, chars: [], a: {}, h: {} }) === '');
T('team colors: MIN and MIL known, a college team gets a steady color', M.teamColor('nba', 'MIN') === '#236192' && M.teamColor('ncaab', 'IU') === M.teamColor('ncaab', 'IU'));
T('the court keeps a far sideline smaller and higher than the near one', (() => { const [x0, y0] = M.pj(0, 0), [x1, y1] = M.pj(0, 50); return y0 < y1 && x0 > x1; })());
T('the styles cover 24 characters', (M.PBX_CSS.match(/\.pbx-i\d+:checked~\.pbx-ps/g) || []).length === 24);

/* 6b · the public app's section: characters with props on the game first, then the Sim */
{ const sec = M.pbxSection({ k: 'nba|MIN@MIL', a: { ab: 'MIN', nick: 'Timberwolves' }, h: { ab: 'MIL', nick: 'Bucks' } }, { sp: 'nba', pb: base, sc: { Power: [118, 111], Sim: [122, 111], Coach: [114, 111] } },
    v => ({ name: { Power: 'The Commissioner', Sim: 'The Simulator', Coach: 'The Coach' }[v], color: '#888' }), () => [{ sp: 'nba', player: 'LaMelo Ball', k: 'pts', thr: 15, side: 'over', by: [{ v: 'Coach', p: 0.8 }] }, { sp: 'nhl', player: 'X', k: 'g', thr: 1, by: [{ v: 'Power', p: 0.6 }] }]);
  const order = [...sec.matchAll(/data-v="([^"]+)"/g)].map(m => m[1]).join(',');
  T('app section: the Coach (props here) first, then the Sim, then the rest', order === 'Coach,Sim,Power', order);
  T('app section: titled and explained', /<h4>Every character’s box score<\/h4>/.test(sec));
  T('app section: nothing without a base', M.pbxSection({ k: 'x', a: { ab: 'A' }, h: { ab: 'B' } }, { sp: 'nba', sc: { Sim: [1, 2] } }, null, null) === ''); }
/* 7 · the public board carries the base only on basketball games a character scored */
const PB0 = { d: '2026-12-25', games: [{ sp: 'nba', game: 'MIN@MIL', day: '2026-12-25', sc: { Sim: [118, 111] } }, { sp: 'nba', game: 'MIN@MIL', day: '2026-12-25' }, { sp: 'nhl', game: 'A@B', day: '2026-12-25', sc: { Sim: [3, 2] } }] };
global.pstDb = () => ({ p: P }); global.pstProj = () => null; global.rsInjury = (sp, n) => STATUS[n] || '';
B.pbxBoardAdd(PB0);
T('the board game with scores gets its base; without scores or not basketball it doesn\'t', !!PB0.games[0].pb && !PB0.games[1].pb && !PB0.games[2].pb);
T('the base on the board is small (under 6 KB a game, every character\'s read included)', JSON.stringify(PB0.games[0].pb).length < 6000, JSON.stringify(PB0.games[0].pb).length);

/* 8 · the Context check: a new absence boosts, an old one gets its own tag */
{ const PP = { a: { name: 'LaMelo Ball', team: 'MIN', s: { min: { sum: 330, gp: 10 } }, r: [[261223]] }, b: { name: 'Anthony Edwards', team: 'MIN', s: { min: { sum: 350, gp: 10 } }, r: [[261026]] },
    c: { name: 'Ayo Dosunmu', team: 'MIN', s: { min: { sum: 340, gp: 10 } }, r: [[261223]] }, d: { name: 'Terrence Shannon Jr.', team: 'MIN', s: { min: { sum: 335, gp: 10 } }, r: [[261221]] } };
  const OUT = new Set(['Anthony Edwards', 'Terrence Shannon Jr.']);
  const RR = { day: '2026-12-25', judge: () => ({}), closes: () => ({}), players: () => PP, out: (sp, n) => OUT.has(n), opp: () => null };
  const x = X.cchContext({ sp: 'nba', player: 'LaMelo Ball', team: 'MIN', k: 'pts' }, RR);
  T('ctx: Shannon (played Dec 21) is a new absence, Edwards (Oct 26) an old one', JSON.stringify(x.mateOut) === '["Terrence Shannon Jr."]' && JSON.stringify(x.mateOld) === '["Anthony Edwards"]', JSON.stringify(x));
  T('ctx: a new absence still tags mate', X.cchTags({ sp: 'nba', k: 'pts', side: 'over' }, x).join(',') === 'mate');
  T('ctx: only an old absence tags mateold, not mate', X.cchTags({ sp: 'nba', k: 'pts', side: 'over' }, { mateOut: [], mateOld: ['Anthony Edwards'] }).join(',') === 'mateold');
  T('ctx: the fresh cut is 14 days back', X.cchFreshCut('2026-12-25') === 261211);
  T('ctx: no day given → every absence counts as new (old behaviour)', JSON.stringify(X.cchContext({ sp: 'nba', player: 'LaMelo Ball', team: 'MIN', k: 'pts' }, { ...RR, day: undefined }).mateOut.sort()) === '["Anthony Edwards","Terrence Shannon Jr."]'); }

/* 9 · the wiring */
const app = fs.readFileSync('desk/app.js', 'utf8'), sw = fs.readFileSync('desk/sw.js', 'utf8'), pages = ['nba.html', 'ncaab.html'].map(f => fs.readFileSync(f, 'utf8'));
T('the public app imports the box and draws it in an open game', /import \{ pbxSection \} from '\.\/pbox\.js\?v=3';/.test(app) && /\$\{pbxSection\(g, b, castOf, propsAll, S\.feed\)\}/.test(app));
T('the offline shell keeps pbox.js', sw.includes("'pbox.js?v=3'"));
T('the basketball pages load desk-pbox.js after desk-shpub.js', pages.every(h => /min\/desk-shpub\.js\?v=\w+"><\/script><script src="min\/desk-pbox\.js\?v=\w+"><\/script>/.test(h)));
T('the machine\'s min copy is the source', fs.readFileSync('min/desk-pbox.js', 'utf8') === fs.readFileSync('desk-pbox.js', 'utf8') && fs.readFileSync('min/desk-ctx.js', 'utf8') === fs.readFileSync('desk-ctx.js', 'utf8'));
console.log(`\n${pass}/${pass + fail} pass`); if (fail) process.exit(1);
