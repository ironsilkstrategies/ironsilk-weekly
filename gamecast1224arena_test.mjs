/* public app v137 / machine 3.5.103 · Dec 24, Chris: the 3D football gamecast "is a hell of a feature that should also be on the machine…
   and find a way to create 3d versions that give that same vibe for basketball and hockey". Plain Node: the repo's desk/gamecast.js and
   desk/arena3d.js with invented ESPN-shaped games, no browser, no network; and the machine's wiring read from shared.js. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 500))); };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
let GAME = null; globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(GAME)) });
const GC = await import(pathToFileURL(path.join(W, 'desk/gamecast.js')).href), A = await import(pathToFileURL(path.join(W, 'desk/arena3d.js')).href);
const tick = () => new Promise(r => setImmediate(r));
const el = { innerHTML: '', h: null, addEventListener(t, f) { this.h = f; }, removeEventListener() {} };
const tap = (gc, v) => el.h({ target: { closest: () => ({ dataset: { gc, v } }) }, preventDefault() {} });
const header = (state, detail, per, clock, as, hs) => ({ competitions: [{ date: '2026-12-24T01:00Z', status: { period: per, displayClock: clock, type: { state, completed: state === 'post', shortDetail: detail } },
  competitors: [{ homeAway: 'away', score: String(as), team: { id: '30', abbreviation: 'CHA', shortDisplayName: 'Hornets', color: '00788c', alternateColor: 'ffffff' } },
    { homeAway: 'home', score: String(hs), team: { id: '19', abbreviation: 'ORL', shortDisplayName: 'Magic', color: 'c8102e', alternateColor: '000000' } }] }] });
const bp = (id, team, type, text, x, y, made, a, h, per, clock, extra = {}) => ({ id: String(id), type: { text: type }, text, team: { id: team }, coordinate: x == null ? undefined : { x, y }, shootingPlay: x != null, scoringPlay: made, scoreValue: made ? (/three/.test(text) ? 3 : 2) : 0, awayScore: a, homeScore: h, period: { number: per }, clock: { displayValue: clock }, ...extra });
/* basketball, live in the 3rd: CHA runs off 8 straight, the last a 26-foot three by Brandon Miller */
const plays = [bp(1, '19', 'Jump Shot', 'Desmond Bane makes 18-foot jumper', 30, 15, true, 60, 62, 3, '6:00'),
  bp(2, '30', 'Layup Shot', 'Naz Reid makes driving layup', 25, 2, true, 62, 62, 3, '5:40'),
  bp(3, '19', 'Jump Shot', 'Jalen Suggs misses 25-foot three point jumper', 44, 12, false, 62, 62, 3, '5:20'),
  bp(4, '30', 'Defensive Rebound', 'Naz Reid defensive rebound', null, null, false, 62, 62, 3, '5:18'),
  bp(5, '30', 'Dunk Shot', 'Ryan Kalkbrenner makes 2-foot dunk (Naz Reid assists)', 25, 1, true, 64, 62, 3, '5:00'),
  bp(6, '30', 'Pullup Jump Shot', "Tidjane Salaun blocks Desmond Bane 's 26-foot three point pullup jump shot", 41, 21, false, 64, 62, 3, '4:40'),
  bp(7, '30', 'Jump Shot', 'Brandon Miller makes 26-foot three point jumper (Sion James assists)', 6, 20, true, 67, 62, 3, '4:10')];
/* the block is ESPN's shot of the shooter (Bane, ORL): his team id */
plays[5].team = { id: '19' };
const head0 = header('in', '4:10 - 3rd Quarter', 3, '4:10', 67, 62); head0.competitions[0].competitors[0].score = '67';
GAME = { header: head0, plays: plays.concat([bp(8, '30', 'Jump Shot', 'Brandon Miller makes 3-foot shot', 25, 3, true, 69, 62, 3, '4:00')]) };
GAME.plays[7].awayScore = 69; GAME.header.competitions[0].competitors[0].score = '69';
GC.mount(el, { sp: 'nba', id: '1', back() {}, picks: () => [{ pick: 'CHA ML', by: ['The Judge'] }, { pick: 'Over 226.5', by: [] }] }); await tick(); await tick();
const H = () => el.innerHTML, svg = () => (H().match(/<svg class="gc-svg a3 a3-court[\s\S]*?<\/svg>/) || [''])[0];
T('basketball opens on the 3D court, inside the same stage as the football field', /class="gc3-scene gc-stage a3-scene hard"/.test(H()) && svg().length > 2000 && /class="a3-rim"/.test(svg()) && /class="a3-glass"/.test(svg()), H().slice(0, 300));
T('…Last 4: four shots on the floor, the newest flies to the rim with the ball in the air', (svg().match(/class="a3-(made|miss)"/g) || []).length === 4 && /class="a3-trail go"/.test(svg()) && /<g class="a3-ball"/.test(svg()) && /animateMotion/.test(svg()));
T('…the shooter rides on a pin, his last name and the distance', /<text[^>]*class="a3-pint">MILLER · 3 FT</.test(svg()), (svg().match(/a3-pint">[^<]*/) || [''])[0]);
T('…the run is counted (CHA 9-0) and shown under the clock', /CHA 9-0/.test(H()) && /run/.test(H()), (H().match(/gc3-mid[\s\S]{0,300}/) || [''])[0]);
T('…a 9-0 run on a made basket raises the banner', /<g class="a3-ban"[^>]*><rect[^>]*\/><text[^>]*>CHA 9-0 RUN</.test(svg()), (svg().match(/a3-ban[\s\S]{0,200}/) || [''])[0]);
T('…the ball is ORL\'s after a CHA basket', /gc3-side h poss/.test(H()));
T('…the picks ride above the court, graded live (CHA up 7)', /CHA ML<\/b><small>The Judge<\/small><em>Up 7</.test(H()), (H().match(/gc3-picks[\s\S]{0,300}/) || [''])[0]);
T('…the game flow chart under the court', /class="a3-flow"/.test(H()) && /Game flow · the lead, minute by minute/.test(H()));
tap('shot', '7');
T('tap a shot chip: Miller\'s three flies again, made 3 with its own caption', /MILLER · 26 FT 3/.test(svg()) && /class="a3-trail go"/.test(svg()) && /Made 3 · 26 ft/.test(H()) && /Replay/.test(H()) && /Back to now/.test(H()));
tap('shot', '6');
T('…the block: the ball swatted away, BLOCKED on the floor, REJECTED in the blocker\'s color', /class="a3-blk late"/.test(svg()) && /REJECTED/.test(svg()) && /BANE/.test(svg()), (svg().match(/a3-pint">[^<]*/) || [''])[0]);
T('…the shooter of a blocked shot is the one the shot belongs to (ORL)', (() => { const s = A.shotPath({ s: 'h', x: 41, y: 21, blk: true }); return s.end === 'blk'; })());
tap('zoom', 'h');
T('zoom to one end: the camera closes in on that half of the floor', (() => { const vb = (svg().match(/viewBox="([^"]+)"/) || [])[1] || ''; const w = +vb.split(' ')[2]; return w > 100 && w < 300; })(), svg().match(/viewBox="([^"]+)"/));
GC.unmount();
/* the made shot path drops through the net, the miss rattles out and lands on the floor */
const mk = A.shotPath({ s: 'a', x: 25, y: 10, made: true }), ms = A.shotPath({ s: 'a', x: 25, y: 10, made: false });
T('shot paths: a make ends below the rim, a miss ends on the floor', mk.end === 'in' && mk.pts[mk.pts.length - 1][2] < 10 && ms.end === 'out' && ms.pts[ms.pts.length - 1][2] === 0);
/* hockey: home shoots right every period; a blocked shot belongs to the shooter's team, not the blocker's */
const hp = (id, team, type, text, x, y, per, clock, a, h, extra = {}) => ({ id: String(id), type: { text: type, ...(extra.type || {}) }, text, team: { id: team }, coordinate: x == null ? undefined : { x, y }, period: { number: per }, clock: { displayValue: clock }, awayScore: a, homeScore: h, scoringPlay: type === 'Goal', strength: extra.strength });
const hh = header('in', '12:00 - 2nd', 2, '12:00', 1, 1);
hh.competitions[0].competitors[0].team = { id: '11', abbreviation: 'NJ', shortDisplayName: 'Devils', color: 'ce1126', alternateColor: '000000' };
hh.competitions[0].competitors[1].team = { id: '13', abbreviation: 'NYR', shortDisplayName: 'Rangers', color: '0038a8', alternateColor: 'ce1126' };
GAME = { header: hh, plays: [
  hp(1, '13', 'Shot', 'Mika Zibanejad Wrist Shot saved by Jacob Markstrom', -70, 5, 1, '3:00', 0, 0), hp(2, '13', 'Shot', 'J.T. Miller Snap Shot saved by Jacob Markstrom', -60, -10, 1, '5:00', 0, 0),
  hp(3, '11', 'Shot', 'Jack Hughes Snap Shot saved by Igor Shesterkin', 75, 2, 1, '7:00', 0, 0), hp(4, '11', 'Goal', 'Jack Hughes Goal (18) Snap Shot, assists: Luke Hughes (15)', 80, -4, 1, '9:00', 1, 0),
  hp(5, '13', 'Shot', 'Adam Fox Slap Shot saved by Jacob Markstrom', 60, 12, 2, '2:00', 1, 0), hp(6, '13', 'Goal', 'Vladimir Tarasenko Goal (2) Wrist Shot', 82, -6, 2, '4:00', 1, 1, { strength: { text: 'Power Play' } }),
  hp(7, '11', 'Shot', 'Nico Hischier Wrist Shot saved by Igor Shesterkin', -75, 8, 2, '6:00', 1, 1),
  hp(8, '11', 'Tripping', 'Jesper Bratt Tripping against Adam Fox', null, null, 2, '7:30', 1, 1, { type: { penaltyMinutes: '2' } }),
  hp(9, '11', 'Blocked', 'Adam Fox shot blocked by Jonas Siegenthaler', 55, -10, 2, '8:00', 1, 1),
  hp(10, '13', 'Missed', 'Mika Zibanejad Wrist Shot Hit Right Post', 84, 6, 2, '8:30', 1, 1)] };
el.innerHTML = ''; GC.mount(el, { sp: 'nhl', id: '2', back() {} }); await tick(); await tick();
const R = () => (H().match(/<svg class="gc-svg a3 a3-rink[\s\S]*?<\/svg>/) || [''])[0];
T('hockey opens on the 3D rink: boards, ice, both nets', /a3-scene ice/.test(H()) && /class="a3-boards"/.test(R()) && (R().match(/class="a3-netn/g) || []).length === 2);
T('…Last 5 by default, with All and each period beside it', /data-gc="per" data-v="last" aria-pressed="true">Last 5</.test(H()) && /data-v="0" aria-pressed="false">All</.test(H()) && (R().match(/<title>/g) || []).length === 5 && (R().match(/data-age="/g) || []).length === 5, (R().match(/<title>/g) || []).length);
T('…the newest shot (off the post) skims to the net and rings it: POST', /class="a3-save post late"/.test(R()) && />POST</.test(R()) && /ZIBANEJAD · WRIST SHOT/.test(R()), (R().match(/a3-pint">[^<]*/) || [''])[0]);
T('…the blocked shot is Adam Fox\'s (NYR), not the blocker\'s team', /NYR<\/b> [\s\S]{0,80}1 blocked/.test(H()) && /NJ<\/b> [\s\S]{0,80}0 blocked/.test(H()), (H().match(/gc-stats[\s\S]{0,400}/) || [''])[0]);
T('…the power play is called in the scoreboard (NYR, NJ\'s tripping at 7:30 of the 2nd)', /NYR power play/.test(H()) && /5 on 4|4 on 5/.test(H()), (H().match(/gc3-mid[\s\S]{0,300}/) || [''])[0]);
T('…shots on goal counted under each score', /a3-sog">3 shots/.test(H()) && /a3-sog">3 shots/.test(H()));
tap('shot', '6');
T('tap the PP goal: the lamp lights at the right-hand net, GOAL banner with the scorer and PP', /a3-netn lit late[^"]*" style="--dur:[\d.]+s" data-end="r"/.test(R()) && /GOAL · TARASENKO · PP/.test(R()), (R().match(/a3-netn[^>]*/g) || []).join(' | '));
tap('per', '0');
T('…All: every shot of the game on the ice (10 shots less the penalty = 9), no fading', (R().match(/<title>/g) || []).length === 9 && !/ opacity="/.test(R()));
T('…the flow chart marks the goals', (H().match(/class="a3f-mk"/g) || []).length === 2);
GC.unmount();
const wide = A.puckPath({ s: 'h', x: 70, y: 10, kind: 'miss', text: 'X Wrist Shot Wide Left' }), over = A.puckPath({ s: 'h', x: 70, y: 0, kind: 'miss', text: 'X Slap Shot Above Crossbar' });
T('puck paths: wide goes past the post, over the bar rises above the crossbar', wide.end === 'miss' && Math.abs(wide.pts[12][1] - 42.5) >= 4 && over.pts.some(q => q[2] > 4.5));
/* embedded (the machine): no Back button, no second play-by-play */
GAME = { header: head0, plays };
el.innerHTML = ''; GC.mount(el, { sp: 'nba', id: '3', back() {}, embed: true }); await tick(); await tick();
T('embedded on the machine: no Back to the Slate, no second play-by-play, the 3D court is there', !/Back to the Slate/.test(H()) && !/class="gc-feed"/.test(H()) && /a3-court/.test(H()));
GC.unmount();
/* the machine: the sheet mounts the public app's gamecast over its own win-probability line, bets and leaders */
const SJ = fs.readFileSync(path.join(W, 'shared.js'), 'utf8'), CSS = fs.readFileSync(path.join(W, 'desk/gamecast.css'), 'utf8');
T('machine: football, basketball and hockey open the 3D gamecast in the sheet', /const GC3_SP=\{nfl:1,ncaaf:1,nba:1,ncaab:1,nhl:1\}/.test(SJ) && /<div id="gc3Host" class="gcx"><\/div>/.test(SJ) && /GC3M\.mount\(h2,\{sp,id:me\|\|'',embed:true/.test(SJ));
T('…the module is read from the page\'s address, not min/ (where the page script lives)', /import\(new URL\('desk\/gamecast\.js\?v=\d+',location\.href\)\.href\)/.test(SJ));
T('…and it is the same version the public app loads (v3.5.115: it had stayed on v4 while the app moved to v7)', (v => v && fs.readFileSync(path.join(W, 'desk/gcgo.js'), 'utf8').includes(`./gamecast.js?v=${v}'`) && new RegExp(`gamecast\\.js\\?v=${v}['"]`).test(fs.readFileSync(path.join(W, 'min/shared.js'), 'utf8')))((SJ.match(/gamecast\.js\?v=(\d+)/) || [])[1]));
T('…in 3D the sheet drops its flat field, score box and drive chart, keeps win probability, bets and leaders', /return\(GC\.x3\?'':head\+situ\)\+gcWinProb\(j,T\)\+\(fb&&!GC\.x3\?gcDriveChart\(j,T\):''\)\+tb\+body/.test(SJ));
T('…closing the sheet stops the 3D gamecast\'s polling', /function closeGamecast\(\)\{clearInterval\(GC\.T\);GC\.T=null;try\{if\(GC3M\)GC3M\.unmount\(\);\}catch\(e\)\{\}/.test(SJ));
T('…desk/gamecast.css is the public app\'s gamecast look, scoped to the sheet', /^\.gcx\{--felt:/m.test(CSS) && /\.gcx \.a3-rim\{/.test(CSS) && /\.gcx \.f3-los\{/.test(CSS) && /@keyframes gc3ban/.test(CSS) && !/^body\{/m.test(CSS));
T('…and the min/ copy carries it', /gc3Mount/.test(fs.readFileSync(path.join(W, 'min/shared.js'), 'utf8')));
console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
