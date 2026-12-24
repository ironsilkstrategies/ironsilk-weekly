/* public app · Dec 1, 4:34 PM, Chris: "Its cluttered on our gamecast how about the previous three plays and the last disappear like a rotating
   situation with the option to see by the half or quarter .. we want it to be where I can actually see a shot when it's somewhere in the paint
   without the overlay of all the shots of the game". The basketball court opens on the last 4 shots (newest ringed, older ones fading, rolling
   off as new shots come in), with All, the halves, and the quarters where the game has them (NBA). Plain Node: the repo's gamecast.js, invented
   ESPN data in ESPN's shapes, no browser, no network. */
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 600))); };
/* a stand-in page: the timers are held (run by hand), fetch answers with whatever game we hand it */
const timers = []; globalThis.setTimeout = (fn, ms) => (timers.push({ fn, ms }), timers.length); globalThis.clearTimeout = () => {};
globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
let GAME = null; globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(GAME)) });
const GC = await import(pathToFileURL(path.join(W, 'desk/gamecast.js')).href);
const tick = () => new Promise(r => setImmediate(r));
const el = { innerHTML: '', h: null, addEventListener(t, f) { this.h = f; }, removeEventListener() {} };
const tap = (gc, v) => el.h({ target: { closest: () => ({ dataset: { gc, v } }) }, preventDefault() {} });
/* Dec 24 · the court is 3D now (arena3d.js): a made shot is a disc on the floor (a3-made), a miss an X (a3-miss), the same Last 4 rules */
const court = () => (el.innerHTML.match(/<svg class="gc-svg a3 a3-court[\s\S]*?<\/svg>/) || [''])[0];
const made = () => (court().match(/class="a3-made"/g) || []).length, miss = () => (court().match(/class="a3-miss"/g) || []).length;
const per = () => [...el.innerHTML.matchAll(/data-gc="per" data-v="([^"]*)" aria-pressed="(true|false)">([^<]*)</g)].map(m => ({ v: m[1], on: m[2] === 'true', l: m[3] }));
const header = (sp, state, detail) => ({ competitions: [{ date: '2026-12-01T21:00Z', status: { type: { state, completed: state === 'post', shortDetail: detail } },
  competitors: [{ homeAway: 'away', score: '45', team: { id: '1', abbreviation: 'WAU', shortDisplayName: 'Washington Adventist', color: 'c8102e', alternateColor: 'ffffff' } },
    { homeAway: 'home', score: '63', team: { id: '2', abbreviation: 'NCAT', shortDisplayName: 'North Carolina A&T', color: 'f2b400', alternateColor: '004684' } }] }] });
const shot = (id, team, x, y, made, text, per) => ({ id: String(id), shootingPlay: true, scoringPlay: made, scoreValue: made ? 2 : 0, coordinate: { x, y }, team: { id: team }, text, period: { number: per }, clock: { displayValue: '10:00' }, type: { text: 'Jump Shot' } });
/* men's college, live in the 2nd half: 16 shots, the last 4 of them: NCAT paint make, WAU miss, NCAT miss, NCAT 4-foot make in the paint */
const plays = [];
for (let i = 1; i <= 12; i++) plays.push(shot(i, i % 2 ? '1' : '2', 10 + i * 2, 3 + (i % 5) * 4, i % 3 === 0, `early shot ${i}`, i <= 7 ? 1 : 2));
plays.push(shot(13, '2', 25, 4, true, 'NCAT layup in the paint', 2), shot(14, '1', 30, 18, false, 'Jaden French misses 18-foot pullup jump shot', 2),
  shot(15, '2', 12, 22, false, 'NCAT misses three point jumper', 2), shot(16, '2', 26, 3, true, 'NCAT team makes 4-foot shot', 2));
GAME = { header: header('ncaab', 'in', '10:28 - 2nd'), plays };
GC.mount(el, { sp: 'ncaab', id: '1', back() {} }); await tick(); await tick();
T('opens on the last 4 shots, not all 16 (2 made, 2 missed)', made() + miss() === 4 && made() === 2 && miss() === 2, `${made()} made, ${miss()} missed`);
T('…"Last 4" is the picked view, with All, H1 and H2 beside it (men\'s college: halves, no quarters)', JSON.stringify(per().map(p => p.l)) === '["Last 4","All","H1","H2"]' && per()[0].on, JSON.stringify(per()));
T('…the newest shot (NCAT\'s 4-footer) is the one at full strength, the 3 before it fade a step each', /data-age="0"><title>NCAT team makes 4-foot shot/.test(court()) && /opacity="0\.8" data-age="1">(?:<path[^>]*\/>)+<title>NCAT misses three/.test(court()) && /opacity="0\.42" data-age="3"><title>NCAT layup/.test(court()), court().slice(0, 400));
T('…the newest is ringed, and since it just came in it flies to the rim', /class="a3-ring"/.test(court()) && /class="a3-trail go"/.test(court()) && /class="a3-ball"/.test(court()));
T('…the shooting line stays the whole game in Last 4 (NCAT FG 4/9)', /NCAT<\/b> FG 4\/9/.test(el.innerHTML), (el.innerHTML.match(/gc-stats">[\s\S]*?<\/div>/) || [''])[0]);
T('…the legend says what you\'re seeing', /the last 4 shots, newest ringed, older ones fade and roll off/.test(el.innerHTML));
/* the next poll: one more shot (WAU makes a jumper) rotates the oldest of the 4 off */
GAME = { header: header('ncaab', 'in', '10:02 - 2nd'), plays: [...plays, shot(17, '1', 40, 10, true, 'WAU makes jumper', 2)] };
const next = timers.filter(t => t.ms === 12e3).pop(); next.fn(); await tick(); await tick();
T('a new shot comes in: still 4 on the floor, the NCAT layup rolled off, the WAU jumper is the newest', made() + miss() === 4 && !/NCAT layup in the paint/.test(court()) && /data-age="0"><title>WAU makes jumper/.test(court()), court().slice(0, 500));
tap('side', 'h');
T('one team (NCAT): its own last 4', made() + miss() === 4 && !/WAU makes jumper|Jaden French/.test(court()) && /NCAT layup in the paint/.test(court()));
tap('per', '0');
T('All: every NCAT shot of the game again (9), no fading', made() + miss() === 9 && !/ opacity="/.test(court()) && /every shot of the game/.test(el.innerHTML));
tap('per', '2'); tap('side', 'all');
T('H2: only 2nd-half shots (10), shooting for H2', made() + miss() === 10 && /2nd half|H2 shots/.test(el.innerHTML) && per().find(p => p.on).l === 'H2', JSON.stringify(per()));
T('…outside Last 4 the shot in view keeps a still ring (no pulse) unless it just came in', /a3-ring still/.test(court()));
GC.unmount();
/* NBA (played in quarters): halves and quarters both offered */
GAME = { header: header('nba', 'post', 'Final'), plays: [1, 1, 2, 2, 3, 3, 4, 4, 5].map((q, i) => shot(100 + i, i % 2 ? '1' : '2', 20 + i, 5 + i, i % 2 === 0, `nba shot ${i}`, q)) };
el.innerHTML = ''; GC.mount(el, { sp: 'nba', id: '2', back() {} }); await tick(); await tick();
T('NBA: Last 4, All, H1, H2, Q1–Q4 and OT', JSON.stringify(per().map(p => p.l)) === '["Last 4","All","H1","H2","Q1","Q2","Q3","Q4","OT"]', JSON.stringify(per().map(p => p.l)));
T('…a final opens on the last 4 too, the newest ringed', made() + miss() === 4 && /class="a3-ring/.test(court()));
el.h({ target: { closest: () => ({ dataset: { gc: 'side', v: 'all' } }) }, preventDefault() {} });
T('…tapping around after that: the ring stays put without pulsing, nothing flies again', /a3-ring still/.test(court()) && !/a3-ball/.test(court()));
tap('per', 'h1');
T('…H1 = Q1 + Q2 (4 shots)', made() + miss() === 4 && !/nba shot 4/.test(court()) && /nba shot 3/.test(court()));
tap('per', '3');
T('…Q3 alone (2 shots)', made() + miss() === 2 && /nba shot 4/.test(court()) && /nba shot 5/.test(court()));
tap('per', 'h2');
T('…H2 = Q3 + Q4, overtime left out (4 shots)', made() + miss() === 4 && !/nba shot 8/.test(court()));
GC.unmount();
/* hockey keeps its own default (every shot), untouched */
T('the helpers: shotsShown keeps the newest 4 of a side; inPer reads halves', GC.shotsShown([1, 2, 3, 4, 5, 6].map(n => ({ s: 'a', per: 1, k: n })), { side: 'all', per: 'last' }).map(s => s.k).join() === '3,4,5,6' && GC.inPer('h2', { per: 3 }) && !GC.inPer('h2', { per: 5 }));
console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
