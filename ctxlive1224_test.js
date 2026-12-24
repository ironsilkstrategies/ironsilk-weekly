/* v3.5.104 · Dec 24, 11:24 AM, Chris: "I don't want to wait… we are mid season… if it's got a working situation then it should be live".
   The context the replay measured now moves the live prop reads: NCAAB props on a 10+ point dog pulled toward even; NBA 30-minute players'
   projections moved for a new top-3 teammate absence, a 13+ point line, and the opponent's top-3 player out. */
let pass = 0, fail = 0; const T = (n, ok, info) => { if (ok) { pass++; console.log('PASS ', n); } else { fail++; console.log('FAIL ', n, info === undefined ? '' : '— ' + info); } };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);
/* the machine's readers, stood in */
const P = { lameloball: { name: 'LaMelo Ball', team: 'MIN', s: { min: { sum: 340, gp: 10 } }, r: [[261223]] }, ayodosunmu: { name: 'Ayo Dosunmu', team: 'MIN', s: { min: { sum: 345, gp: 10 } }, r: [[261223]] },
  terrenceshannonjr: { name: 'Terrence Shannon Jr.', team: 'MIN', s: { min: { sum: 350, gp: 10 } }, r: [[261221]] }, anthonyedwards: { name: 'Anthony Edwards', team: 'MIN', s: { min: { sum: 360, gp: 10 } }, r: [[261026]] },
  benchguy: { name: 'Bench Guy', team: 'MIN', s: { min: { sum: 150, gp: 10 } }, r: [[261223]] },
  shai: { name: 'Shai Gilgeous-Alexander', team: 'OKC', s: { min: { sum: 340, gp: 10 } }, r: [[261223]] }, chet: { name: 'Chet Holmgren', team: 'OKC', s: { min: { sum: 300, gp: 10 } }, r: [[261223]] } };
const OUT = new Set(['Terrence Shannon Jr.', 'Anthony Edwards']);
global.today = () => '2026-12-25';
global.roGet = (k, d) => k === 'd4.nbajudge' ? { '2026-12-25': { g1: { game: 'OKC@MIN', w: [{ src: 'market', a: 118, h: 112 }] } } } : k === 'd4.ncaabjudge' ? { '2026-12-25': { g2: { game: 'IU@DUKE', w: [{ src: 'market', a: 64, h: 78 }] } } } : d;
global.pstDb = () => ({ p: P }); global.rsInjury = (sp, n) => OUT.has(n) ? 'Out' : ''; global.rsOut = s => /out/i.test(s); global.cpropOpp = (sp, t) => ({ opp: t === 'MIN' ? 'OKC' : 'MIN' });
global.pstProj = (sp, n, k) => k === 'pts' ? { mu: 22.8 } : null; global.cpropBrier = () => ({ Sim: 0.2, 'Most common': 0.2, Trends: 0.2, Coach: 0.2 });
/* the reads: a normal-ish curve so a higher mean gives a higher % */
global.cpropPAt = (J, mu, thr) => 1 / (1 + Math.exp(-(mu - thr) / 3));
const X = require('./desk-ctx.js');

/* 1 · what each situation does */
let A = X.cchAdjust('ncaab', 'pts', { mm: -12 }, 30); T('NCAAB 12-pt dog: % pulled toward even (×0.55)', A.shrink === 0.55 && !A.dm && !A.dp);
T('NCAAB 8-pt dog: nothing', X.cchAdjust('ncaab', 'pts', { mm: -8 }, 30).shrink === 1);
T('NCAAF big dog: nothing (7-8 in the replay, too few)', X.cchAdjust('ncaaf', 'py', { mm: -20 }, 0).shrink === 1);
A = X.cchAdjust('nba', 'pts', { mateOut: ['Terrence Shannon Jr.'] }, 34); T('NBA 34-min player, new top-3 teammate out: +0.7 min, +1.25 pts', near(A.dm, 0.7) && near(A.dp, 1.25) && A.why[0] === 'Terrence Shannon Jr. out');
T('a teammate out moves no rebound prop', X.cchAdjust('nba', 'reb', { mateOut: ['X'] }, 34).dm === 0);
T('a 25-minute player: nothing moves', X.cchAdjust('nba', 'pts', { mateOut: ['X'], mm: 15, oppOut: ['Y'] }, 25).dm === 0);
A = X.cchAdjust('nba', 'reb', { mm: -14 }, 34); T('a 14-pt line, either side: −2.9 minutes', near(A.dm, -2.9) && A.blow === 1 && X.cchAdjust('nba', 'reb', { mm: 14 }, 34).blow === 1);
T('a 12-pt line: nothing', X.cchAdjust('nba', 'reb', { mm: 12 }, 34).dm === 0);
A = X.cchAdjust('nba', 'ast', { oppOut: ['Chet Holmgren'] }, 34); T('their top-3 player out: −1.5 min, −1.9 pts', near(A.dm, -1.5) && near(A.dp, -1.9));

/* 2 · what it does to a mean */
T('points: +1.25', near(X.cchMean('pts', 22.8, { dm: 0.7, dp: 1.25 }, 22.8, 34), 24.05));
T('rebounds: minutes only (34 → 31.1)', near(X.cchMean('reb', 10, { dm: -2.9, dp: 0, blow: 1 }, 22.8, 34), 10 * 31.1 / 34));
T('a blowout takes the points its minutes carry', near(X.cchMean('pts', 22.8, { dm: -2.9, dp: 0, blow: 1 }, 22.8, 34), 22.8 - 2.9 * 22.8 / 34));
const pra = X.cchMean('pra', 35, { dm: 0.7, dp: 1.25 }, 22.8, 34); T('pts+reb+ast: the points part +1.25, the rest by minutes', near(pra, (35 - 22.8) * 34.7 / 34 + 22.8 + 1.25));
T('threes ride with the points', near(X.cchMean('fg3', 3.4, { dm: 0, dp: -1.9 }, 22.8, 34), 3.4 * (1 - 1.9 / 22.8)));

/* 3 · the live reads */
const mk = () => ({ r: { Sim: 0.74, 'Most common': 0.72, Trends: 0.75, Coach: 0.73, Judge: 0.735 }, J: { team: 'MIN', mu: 22.8, season: 22.5, trend: 23, n: 20, match: { m: 1.02, why: 'OKC defense' } } });
let R = X.cchApply('nba', 'LaMelo Ball', 'pts', 20, null, mk());
T('LaMelo 20+ pts: Shannon (new) out, Edwards (old) not counted; Chet is in', JSON.stringify(R.J.ctx.why) === '["Terrence Shannon Jr. out"]', JSON.stringify(R.J.ctx));
T('every character reads the new mean (24.05 vs 20 → Sim %)', near(R.r.Sim, 1 / (1 + Math.exp(-(24.05 - 20) / 3)), 1e-4), R.r.Sim);
T('the Judge is the blend of the new reads', near(R.r.Judge, (R.r.Sim + R.r['Most common'] + R.r.Trends + R.r.Coach) / 4, 1e-9));
T('the Coach says why', /OKC defense · Terrence Shannon Jr\. out/.test(R.J.match.why));
OUT.delete('Terrence Shannon Jr.'); global.roGet = (k, d) => k === 'd4.nbajudge' ? { '2026-12-25': {} } : k === 'd4.ncaabjudge' ? { '2026-12-25': { g2: { game: 'IU@DUKE', w: [{ src: 'market', a: 64, h: 78 }] } } } : d;
global.today = () => '2026-12-26';   /* a new day clears the memo */
R = X.cchApply('nba', 'LaMelo Ball', 'pts', 20, null, mk());
T('no new absence, no line, no opponent out → the reads stay as they were', R.r.Sim === 0.74 && !R.J.ctx);
global.roGet = (k, d) => k === 'd4.ncaabjudge' ? { '2026-12-26': { g2: { game: 'IU@DUKE', w: [{ src: 'market', a: 64, h: 78 }] } } } : d; global.today = () => '2026-12-27';
global.roGet = (k, d) => k === 'd4.ncaabjudge' ? { '2026-12-27': { g2: { game: 'IU@DUKE', w: [{ src: 'market', a: 64, h: 78 }] } } } : d;
const C = { r: { Sim: 0.81, 'Most common': 0.8, Trends: 0.82, Coach: null, Judge: 0.81 }, J: { team: 'IU', mu: 15, season: 15, trend: 15, n: 15 } };
R = X.cchApply('ncaab', 'Some Hoosier', 'pts', 10, null, C);
T('IU a 14-pt dog: 81% becomes about 67% (the replay hit 66%)', near(R.r.Sim, 0.5 + 0.31 * 0.55, 1e-9) && R.r.Coach === null, R.r.Sim);
T('so it no longer clears the 70% bar', R.r.Sim < 0.7 && R.r.Judge < 0.7);
T('NFL and NHL reads are never touched', X.cchApply('nfl', 'X', 'py', 200, null, mk()).r.Sim === 0.74);
const fs = require('fs');
T('the machine loads the wrapper (min copy is the source)', fs.readFileSync('min/desk-ctx.js', 'utf8') === fs.readFileSync('desk-ctx.js', 'utf8') && /const CR0=cpropReads;cpropReads=function/.test(fs.readFileSync('desk-ctx.js', 'utf8')));
console.log(`\n${pass}/${pass + fail} pass`); if (fail) process.exit(1);
