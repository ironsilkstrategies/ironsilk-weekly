/* public app · Dec 6, 3:45 PM, Chris (with a screenshot of another app's live field): "Can we make the football gamecast in this style?!"
   then "make it 1000 times better if you can … deep think it". The football Gamecast becomes a 3D field (desk/field3d.js): the last play
   drawn and animated from ESPN's own words (pass depth and side, run lane, kicks, sacks, picks), the line of scrimmage and line to gain,
   a big scoreboard with down, distance, spot, timeouts, red-zone and two-minute flags, a caption with the win-chance swing, a chip per play
   to replay any of them, every drive as a bar, the desk's picks live on the field, and the league's other games to hop to.
   Plain Node: the repo's gamecast.js and field3d.js, invented ESPN data in ESPN's shapes, no browser, no network. */
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 600))); };
const timers = []; globalThis.setTimeout = (fn, ms) => (timers.push({ fn, ms }), timers.length); globalThis.clearTimeout = () => {};
globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
let GAME = null; globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(GAME)) });
const F = await import(pathToFileURL(path.join(W, 'desk/field3d.js')).href);
const GC = await import(pathToFileURL(path.join(W, 'desk/gamecast.js')).href);
const tick = () => new Promise(r => setImmediate(r));
const A = { ab: 'CIN', color: '#fb4f14' }, H = { ab: 'CLE', color: '#472a08' };

/* 1 · spots: ESPN's own words first, then yards to the end zone, then the raw yard line */
T('spotText: "CIN 35" is 35 yards from CIN\'s goal line, "CLE 22" is 78, "50" is midfield, nonsense is nothing',
  F.spotText('CIN 35', A, H) === 35 && F.spotText('CLE 22', A, H) === 78 && F.spotText('50', A, H) === 50 && F.spotText('1st & 10 at CLE 9', A, H) === 91 && F.spotText('XYZ 10', A, H) === null && F.spotText('', A, H) === null);
T('spotOf: possessionText first, then "at …" in the down-and-distance, then yards to the end zone (by who has it), then the yard line',
  F.spotOf({ possessionText: 'CLE 30', yardLine: 5 }, 'a', A, H) === 70 && F.spotOf({ downDistanceText: '3rd & 2 at CIN 41' }, 'a', A, H) === 41
  && F.spotOf({ yardsToEndzone: 25 }, 'a', A, H) === 75 && F.spotOf({ yardsToEndzone: 25 }, 'h', A, H) === 25 && F.spotOf({ yardLine: 65 }, 'a', A, H) === 35 && F.spotOf(null, 'a', A, H) === null);
T('spotLab: the yard back in words ("CIN 35", "50", "CLE 22")', GC.spotLab(35, A, H) === 'CIN 35' && GC.spotLab(50, A, H) === '50' && GC.spotLab(78, A, H) === 'CLE 22');

/* 2 · reading a play from ESPN's words */
const deep = F.readPlay('Pass Reception', '(Shotgun) J.Burrow pass deep left to J.Chase to CLE 22 for 30 yards (G.Delpit).');
T('a deep pass left: kind pass, deep, to the left, QB and receiver named', deep.kind === 'pass' && deep.deep === true && deep.lat < 0 && deep.a === 'BURROW' && deep.b === 'CHASE', JSON.stringify(deep));
const inc = F.readPlay('Pass Incompletion', 'J.Burrow pass incomplete short right to D.Sample [S.Williams].');
T('an incompletion short right', inc.kind === 'inc' && inc.deep === false && inc.lat > 0 && inc.b === 'SAMPLE', JSON.stringify(inc));
const run = F.readPlay('Rush', 'J.Mixon up the middle to CLE 38 for 4 yards.'), run2 = F.readPlay('Rush', 'J.Mixon right end to CLE 38 for 14 yards.');
T('runs: up the middle is down the middle, "right end" is wide right', run.kind === 'run' && run.lat === 0 && run2.kind === 'run' && run2.lat > 0.5 && run.a === 'MIXON', JSON.stringify([run, run2]));
const pick = F.readPlay('Pass Interception Return', 'D.Watson pass deep middle INTERCEPTED by J.Bates at CIN 28. J.Bates to CIN 35 for 7 yards.');
T('an interception: who threw it, who caught it, where', pick.kind === 'int' && pick.b === 'BATES' && pick.a === 'WATSON' && pick.atSpot === 'CIN 28', JSON.stringify(pick));
const fg = F.readPlay('Field Goal Good', 'E.McPherson 44 yard field goal is GOOD, Center-C.Adomitis.'), fgx = F.readPlay('Field Goal Missed', 'E.McPherson 51 yard field goal is No Good, Wide Right.');
const punt = F.readPlay('Punt', 'K.Huber punts 46 yards to CLE 24, Center-C.Adomitis.'), sack = F.readPlay('Sack', 'J.Burrow sacked at CIN 39 for -9 yards (M.Garrett).');
const td = F.readPlay('Passing Touchdown', 'J.Burrow pass deep right to J.Chase for 52 yards, TOUCHDOWN.'), to = F.readPlay('Timeout', 'Timeout #1 by CIN at 09:11.');
T('kicks, sacks, touchdowns, and a timeout left off the field', fg.kind === 'fg' && fg.air === 44 && fgx.kind === 'fgx' && punt.kind === 'punt' && punt.air === 46 && sack.kind === 'sack' && td.score && td.kind === 'pass' && to.kind === 'skip',
  JSON.stringify([fg.kind, fg.air, fgx.kind, punt.kind, punt.air, sack.kind, td.score, to.kind]));

/* 3 · the path a play draws */
const pp = F.playPath({ r: deep, s: 'a', u0: 48, u1: 78 }, A, H);
T('the deep pass draws a short drop on the ground, then the throw in the air to the catch, both players pinned', pp.seg.some(s => s.kind === 'air') && pp.pins.map(x => x.name).join() === 'BURROW,CHASE',
  JSON.stringify(pp.seg.map(s => s.kind)) + JSON.stringify(pp.pins));
const ai = pp.seg.find(s => s.kind === 'air'), endU = pp.seg[pp.seg.length - 1].pts.slice(-1)[0][0];
T('…the ball goes up (the air arc rises off the turf) and ends at the spot (CLE 22)', Math.max(...ai.pts.map(q => q[2])) > 1 && Math.abs(endU - 78) < 0.6, endU);
T('…"left" for CIN driving right is the far side of the field (v counts from the far sideline)', ai.pts.slice(-1)[0][1] < 26.65, ai.pts.slice(-1)[0][1]);
const pi = F.playPath({ r: inc, s: 'a', u0: 45, u1: 45 }, A, H);
T('an incompletion ends with a ✕ where the throw fell', pi.mark === 'x' && pi.at, JSON.stringify(pi.mark));
const ph = F.playPath({ r: deep, s: 'h', u0: 52, u1: 22 }, A, H);
T('…and for the home side (driving left), the same "deep left" is the near side, ending at its spot', ph.seg.find(s => s.kind === 'air').pts.slice(-1)[0][1] > 26.65 && Math.abs(ph.seg.slice(-1)[0].pts.slice(-1)[0][0] - 22) < 0.6);

/* 4 · the scene */
const svg = F.scene({ a: A, h: H }, { show: { r: deep, s: 'a', u0: 48, u1: 78, k: '12' }, sit: { u: 78, dist: 10, s: 'a', rz: false }, drive: { u0: 35, u1: 78, s: 'a' }, anim: true, ban: { text: 'TOUCHDOWN CIN', color: '#fb4f14' } });
T('scene(): one SVG with turf, both end zones named, the line of scrimmage and the line to gain', /^<svg class="gc-svg f3"/.test(svg) && /class="f3-los/.test(svg) && /class="f3-ltg/.test(svg) && />CIN</.test(svg) && />CLE</.test(svg) && /<\/svg>$/.test(svg));
T('…the ball flies the play (animateMotion), the trails draw on, the banner pops', /f3-ball live[\s\S]*<animateMotion/.test(svg) && /f3-trail [^"]*go/.test(svg) && /class="f3-ban"[\s\S]*TOUCHDOWN CIN/.test(svg));
T('…the brand mark at midfield is TheDesk\'s own', /THEDESK|T H E D E S K/.test(svg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toUpperCase().replace(/ /g, '')) || /f3-mid/.test(svg));
const still = F.scene({ a: A, h: H }, { show: { r: deep, s: 'a', u0: 48, u1: 78, k: '12' } });
T('…not animated on a repaint: no flying ball, no banner', !/animateMotion/.test(still) && !/f3-ban/.test(still));
const pre = F.scene({ a: A, h: H }, {});
T('…an empty field before kickoff still draws', /f3-ez/.test(pre) && !/f3-trail/.test(pre));
const Q0 = F.P(0, 0), Q1 = F.P(100, 0), P0 = F.P(0, 53.3), P1 = F.P(100, 53.3);
T('the projection is a real perspective: the far sideline is shorter and higher than the near one', Q1[0] - Q0[0] < P1[0] - P0[0] && Q0[1] < P0[1], JSON.stringify([P0, P1, Q0, Q1]));

/* 5 · his picks, live on the field */
const D = st => ({ a: { ...A, score: 10 }, h: { ...H, score: 21 }, state: st, elapsed: 39, len: 60 });
const pn = s => F.pickNow(s, D('in'));
T('picks: CIN +7.5 down 11 is short by 3.5; CLE −3.5 covers by 7.5; CIN ML is down 11', pn('CIN +7.5').text === 'Short by 3.5' && pn('CIN +7.5').tone === 'loss' && pn('CLE -3.5').text === 'Covering by 7.5' && pn('CLE -3.5').tone === 'win' && pn('CIN ML').text === 'Down 11',
  JSON.stringify([pn('CIN +7.5'), pn('CLE -3.5'), pn('CIN ML')]));
T('…a spread landing exactly on the number says so, without "by 0"', F.pickNow('CIN +11', D('in')).text === 'Right on the number', JSON.stringify(F.pickNow('CIN +11', D('in'))));
T('…totals: Over 44.5 needs 14 more and is on pace for 48; Under 44.5 has 13 points of room', /Needs 14 more · on pace for 48/.test(pn('Over 44.5').text) && /^13 points of room/.test(pn('Under 44.5').text), JSON.stringify([pn('Over 44.5'), pn('Under 44.5')]));
T('…at the final: won / lost / push', F.pickNow('CLE ML', D('post')).text === 'Won by 11' && F.pickNow('Over 44.5', D('post')).tone === 'loss' && F.pickNow('CIN +11', D('post')).tone === 'push');
T('…a pick on another team, or in a shape it can\'t read, is left off', F.pickNow('KC ML', D('in')) === null && F.pickNow('first TD scorer', D('in')) === null);

/* 6 · the whole Gamecast, mounted */
const pl = (id, type, text, s0, e0, yds, x = {}) => ({ id: String(id), type: { text: type }, text, statYardage: yds, scoringPlay: !!x.score, period: { number: x.per || 4 }, clock: { displayValue: x.clk || '2:30' }, awayScore: x.a ?? 17, homeScore: x.h ?? 21,
  start: { possessionText: s0, team: { id: '4' }, shortDownDistanceText: x.dd || '1st & 10' }, end: { possessionText: e0, team: { id: '4' }, down: x.nd ?? 1, distance: x.ndist ?? 10 } });
const hdr = (state, clock, per = 4) => ({ competitions: [{ date: '2026-12-06T18:00Z', status: { period: per, displayClock: clock, type: { state, shortDetail: `${clock} - ${per === 4 ? '4th' : per}` } },
  competitors: [{ homeAway: 'away', score: '17', team: { id: '4', abbreviation: 'CIN', shortDisplayName: 'Bengals', color: 'fb4f14', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500/cin.png' } },
    { homeAway: 'home', score: '21', team: { id: '5', abbreviation: 'CLE', shortDisplayName: 'Browns', color: '472a08', logo: 'https://evil.example/cle.png' } }] }] });
const plays = [pl(10, 'Rush', 'J.Mixon left tackle to CIN 40 for 5 yards.', 'CIN 35', 'CIN 40', 5, { nd: 2, ndist: 5, clk: '2:20' }),
  pl(11, 'Pass Reception', 'J.Burrow pass deep left to J.Chase to CLE 15 for 45 yards.', 'CIN 40', 'CLE 15', 45, { dd: '2nd & 5', clk: '1:48' })];
GAME = { header: hdr('in', '1:48'), situation: { down: 1, distance: 10, possessionText: 'CLE 15', possession: '4', isRedZone: true, homeTimeouts: 1, awayTimeouts: 2 },
  winprobability: [{ playId: '10', homeWinPercentage: 0.8 }, { playId: '11', homeWinPercentage: 0.58 }],
  drives: { previous: [{ id: 'd1', team: { id: '5' }, description: '6 plays, 70 yards', displayResult: 'Touchdown', isScore: true, plays: [{ ...pl(1, 'Passing Touchdown', 'D.Watson pass short right to A.Cooper for 12 yards, TOUCHDOWN.', 'CIN 12', 'CIN 0', 12, { score: true, clk: '6:02' }), start: { possessionText: 'CIN 12', team: { id: '5' } }, end: { possessionText: 'CIN 0', team: { id: '5' } } }] }],
    current: { id: 'd2', team: { id: '4' }, description: '2 plays, 50 yards, 0:42', plays } } };
const el = { innerHTML: '', h: null, upd: '', addEventListener(t, f) { this.h = f; }, removeEventListener() {},
  querySelector(q) { return q === '.gc-stage' ? (/gc-stage/.test(this.innerHTML) ? {} : null) : q === '.gc-upd' ? { set textContent(v) { el.upd = v; } } : null; } };
const tap = (gc, v) => el.h({ target: { closest: () => ({ dataset: { gc, v } }) }, preventDefault() {} });
let swapped = null;
const others = [{ id: '401', g: 'CIN@CLE', a: 17, h: 21, state: 'in', detail: '1:48 - 4th' }, { id: '402', g: 'GB@NO', a: 17, h: 13, state: 'in', detail: '4:50 - 3rd' }, { id: '404', g: 'KC@DEN', state: 'pre', detail: '7:20 PM' }];
GC.mount(el, { sp: 'nfl', id: '401', back() {}, picks: () => [{ pick: 'CIN +7.5', by: 'The Judge' }, { pick: 'Over 44.5', by: 'The Grinder' }], others: () => others, swap: id => { swapped = id; } });
await tick(); await tick();
const h = () => el.innerHTML, bug = () => (h().match(/<div class="gc-bug gc3-bug"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/) || [h()])[0];
T('the scoreboard: both scores big, the clock, down and distance ("1st & 10"), "CIN ball at CLE 15"', /CIN/.test(bug()) && /17/.test(bug()) && /21/.test(bug()) && /1:48/.test(bug()) && /1st &amp; 10|1st & 10/.test(bug()) && /CIN ball at CLE 15/.test(bug()), bug().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300));
T('…red zone and two-minute drill flagged, timeouts shown (CIN 2, CLE 1)', /gc3-pill rz">Red zone/.test(h()) && /gc3-pill two">2-minute drill/.test(h()) && /aria-label="2 timeouts left"/.test(h()) && /aria-label="1 timeouts left"/.test(h()));
T('…team marks: ESPN\'s own logo is used, a logo from anywhere else is dropped (the abbreviation stays)', /src="https:\/\/a\.espncdn\.com\/i\/teamlogos\/nfl\/500\/cin\.png"/.test(h()) && !/evil\.example/.test(h()));
T('the caption: the last play, its yards, the down it came on, the win-chance swing (CIN 42%, up 22)', /Pass · \+45 yds/.test(h()) && /2nd &amp; 5|2nd & 5/.test(h()) && /Last play/.test(h()) && /gc3-sw up">CIN win chance 42% <b>▲ 22<\/b>/.test(h()), (h().match(/<div class="gc3-cap[\s\S]*?<\/div><\/div>/) || [''])[0]);
T('the picks ride on the field, each with where it stands right now', /class="gc3-picks"/.test(h()) && /CIN \+7\.5[\s\S]*The Judge[\s\S]*Covering by 3\.5/.test(h()) && /Over 44\.5[\s\S]*Needs 7 more/.test(h()));
T('the other live games across the top, this one marked, tapping one swaps the Gamecast to it', /class="gc3-strip"/.test(h()) && /data-gc="game" data-v="401" aria-current="true"/.test(h()) && /data-v="402"/.test(h()) && (tap('game', '402'), swapped === '402') && (swapped = null, tap('game', '401'), swapped === null));
T('a chip per play, the last one picked; every drive in the chart', (h().match(/data-gc="play"/g) || []).length === 2 && /data-gc="play" data-v="11" aria-pressed="true"/.test(h()) && (h().match(/class="gc3-dr[ "]/g) || []).length === 2);
T('the newest play animates as it comes in', /f3-ball live[\s\S]*animateMotion/.test(h()));
tap('play', '10'); await tick();
T('tap the first chip: the run replays, the caption says "Play 1 of 2", the down and distance and red-zone flag on the field step back', /Run · \+5 yds/.test(h()) && /Play 1 of 2/.test(h()) && /f3-ball live[\s\S]*animateMotion/.test(h()) && !/class="f3-rz/.test(h()) && /data-gc="live"/.test(h()));
tap('drive', 'd1'); await tick();
T('tap a drive bar: the field shows that drive (CLE\'s touchdown) with its result', /CLE drive<\/b> 6 plays, 70 yards · <em>Touchdown<\/em>/.test(h()) && /Passing Touchdown|Pass · \+12 yds|Touchdown/.test(h()));
tap('live'); await tick();
T('"Back to now": the latest play of the current drive again', /Last play/.test(h()) && /data-gc="play" data-v="11" aria-pressed="true"/.test(h()));
const before = h(); timers.filter(t => t.ms >= 10e3).pop()?.fn(); await tick(); await tick();
T('a poll with nothing new does not repaint the field (so an animation is never cut off); only the "updated" time moves', h() === before && /updated/.test(el.upd), el.upd);
GC.unmount();

console.log(`\n${pass}/${pass + fail} passed`); if (fail) process.exit(1);
