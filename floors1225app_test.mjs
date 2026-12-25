/* public app v145 · Dec 24, 7:57 PM, Chris: "Like with basketball use the actual court the home team has … and for nba cup games use the
   custom floors they use". The app's gamecast plays each game on the home team's floor (or its Cup floor), with the home team's end zones
   and ice, its logo painted at the middle (v146); every shot readable on a floor of its own color. Plain Node, invented games in ESPN's shapes. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 500))); };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
let GAME = null; globalThis.fetch = async () => ({ ok: true, json: async () => JSON.parse(JSON.stringify(GAME)) });
const im = f => import(pathToFileURL(path.join(W, f)).href), GC = await im('desk/gamecast.js'), H = await im('desk/house.js'), FL = await im('desk/floors.js'), A = await im('desk/arena3d.js'), F3 = await im('desk/field3d.js');
const el = { innerHTML: '', addEventListener() {}, removeEventListener() {} }, tick = () => new Promise(r => setImmediate(r));
const LG = k => 'https://a.espncdn.com/i/teamlogos/' + k + '.png';
const TM = { LAL: ['13', 'Los Angeles', 'Lakers', '552583', 'fdb927'], SAC: ['23', 'Sacramento', 'Kings', '5a2d81', '6a7a82'], ATL: ['1', 'Atlanta', 'Hawks', 'c8102e', 'fdb927'], CHI: ['4', 'Chicago', 'Bulls', 'ce1141', '000000'],
  PHI: ['21', 'Philadelphia', 'Eagles', '06424d', '000000'], HOU: ['34', 'Houston', 'Texans', '00143f', 'c41230'], UNLV: ['2439', 'UNLV', 'Rebels', 'b10202', '666666'], SDSU: ['21', 'San Diego State', 'Aztecs', 'c41230', '000000'],
  DET: ['5', 'Detroit', 'Red Wings', 'e30526', 'ffffff'], MTL: ['10', 'Montreal', 'Canadiens', 'c41230', '013a81'], NSH: ['27', 'Nashville', 'Predators', 'fdba31', '002d62'] };
const comp = (k, hw, sc) => ({ homeAway: hw, score: String(sc), team: { id: TM[k][0], abbreviation: k, location: TM[k][1], name: TM[k][2], displayName: TM[k][1] + ' ' + TM[k][2], color: TM[k][3], alternateColor: TM[k][4], logos: [{ href: LG(k) }] } });
const game = (a, h, o = {}) => ({ header: { gameNote: o.note, competitions: [{ date: '2026-12-25T01:00Z', neutralSite: !!o.neutral, status: { period: 2, displayClock: '5:00', type: { state: 'in', shortDetail: '5:00 - 2nd' } }, competitors: [comp(h, 'home', 20), comp(a, 'away', 18)] }] },
  gameInfo: { venue: { fullName: o.venue || 'Test Arena' } }, plays: o.plays || [], drives: o.drives });
const shot = (id, k, x, y, made) => ({ id: String(id), type: { text: 'Jump Shot' }, text: `Player Number${id} ${made ? 'makes' : 'misses'} 12-foot jumper`, team: { id: TM[k][0] }, coordinate: { x, y }, shootingPlay: true, scoringPlay: made, scoreValue: made ? 2 : 0, awayScore: 10, homeScore: 12, period: { number: 2 }, clock: { displayValue: '6:00' } });
const show = async (sp, g) => { GAME = g; el.innerHTML = ''; GC.mount(el, { sp, id: '1', back() {} }); await tick(); await tick(); const o = el.innerHTML; GC.unmount(); return { all: o, svg: (o.match(/<svg class="gc-svg[\s\S]*?<\/svg>/) || [''])[0] }; };
const hoops = (a, h) => [shot(1, a, 25, 6, true), shot(2, h, 30, 10, false), shot(3, h, 22, 8, true), shot(4, h, 26, 12, false)];

let r = await show('nba', game('SAC', 'LAL', { plays: hoops('SAC', 'LAL'), venue: 'crypto.com Arena' }));
const lal = FL.floorOf('Lakers', {});
T('NBA: the home team\'s own floor (Lakers purple aprons and keys, both words)', r.svg.includes(`fill="${lal.apron}" class="a3-end"`) && (r.svg.match(new RegExp(`fill="${lal.paint}" class="a3-key"`, 'g')) || []).length === 2 && />LOS ANGELES<\/text>/.test(r.svg) && />LAKERS<\/text>/.test(r.svg) && !/class="a3-wood"/.test(r.svg));
T('…the building\'s name under it, no Cup tag on a plain night', /gc3-ven">crypto\.com Arena<\/p>/.test(r.all) && !/NBA Cup floor/.test(r.all));
T('…each edge says which way a team shoots', /◂ SAC SHOOTS/.test(r.svg) && /LAL SHOOTS ▸/.test(r.svg));
r = await show('nba', game('SAC', 'LAL', { plays: hoops('SAC', 'LAL'), note: 'NBA Cup - Group Play' }));
T('Cup night (ESPN\'s own words, "NBA Cup - Group Play"): the Lakers\' yellow Cup floor and the tag', /stop-color="#fed12d"/i.test(r.svg) && />LOS ANGELES<\/text>[\s\S]*>LOS ANGELES<\/text>/.test(r.svg) && /<b>NBA Cup floor<\/b>/.test(r.all));
r = await show('nba', game('SAC', 'LAL', { plays: hoops('SAC', 'LAL'), note: 'NBA Cup - Championship', neutral: 1, venue: 'T-Mobile Arena' }));
T('neutral site: neither team\'s floor, the plain court, and it says so', /class="a3-wood"/.test(r.svg) && /T-Mobile Arena · neutral site/.test(r.all) && !/NBA Cup floor/.test(r.all));
r = await show('nba', game('CHI', 'ATL', { plays: hoops('CHI', 'ATL'), note: 'NBA Cup - Group Play' }));
T('red shots on the red Hawks Cup floor: every mark cased in dark and white, the newest ringed in white, its flight cased', (r.svg.match(/class="a3-cs"/g) || []).length === 4 && (r.svg.match(/class="w"/g) || []).length === 2 && /class="a3-ringc"/.test(r.svg) && /class="a3-trail go cs"/.test(r.svg));
r = await show('ncaab', game('SDSU', 'UNLV', { plays: hoops('SDSU', 'UNLV') }));
T('college: a floor in the home school\'s color with its name', /fill="#b10202" class="a3-end"/.test(r.svg) && />UNLV<\/text>/.test(r.svg) && />REBELS<\/text>/.test(r.svg));
const all30 = FL.FLOOR_CHECKED.cup; T('all 30 NBA teams have a home floor and a Cup floor', all30.length === 30 && all30.every(n => FL.floorOf(n, {}).words[1] !== '' && FL.floorOf(n, { cup: true }).painted), all30.length);

const drives = { previous: [{ id: '1', team: { id: '34' }, displayResult: 'Punt', plays: [{ id: '9', type: { text: 'Rush' }, text: 'J.Mixon up the middle to HOU 40 for 5 yards', start: { team: { id: '34' }, possessionText: 'HOU 35', yardsToEndzone: 65 }, end: { team: { id: '34' }, possessionText: 'HOU 40', yardsToEndzone: 60 }, statYardage: 5, period: { number: 2 }, clock: { displayValue: '6:00' } }] }] };
r = await show('nfl', game('HOU', 'PHI', { drives, venue: 'Lincoln Financial Field' }));
T('NFL: both end zones are the Eagles\', city at one end and nickname at the other', (r.svg.match(/fill="#06424d" class="f3-ez"/g) || []).length === 2 && />PHILADELPHIA<\/text>/.test(r.svg) && />EAGLES<\/text>/.test(r.svg));
T('…and the near edge still says whose end is whose', /HOU END/.test(r.svg) && /PHI END/.test(r.svg));
r = await show('ncaaf', game('SDSU', 'UNLV', { drives: { previous: [{ ...drives.previous[0], team: { id: '21' } }] }, neutral: 1 }));
T('a bowl at a neutral site: each school paints its own end zone', />SAN DIEGO STATE<\/text>/.test(r.svg) && />UNLV<\/text>/.test(r.svg));

const hk = (id, k, type, x, y) => ({ id: String(id), type: { text: type }, text: 'Some Skater Wrist Shot', team: { id: TM[k][0] }, coordinate: { x, y }, period: { number: 1 }, clock: { displayValue: '5:00' }, awayScore: 0, homeScore: 0 });
r = await show('nhl', game('MTL', 'DET', { plays: [hk(1, 'DET', 'Shot', 70, 5), hk(2, 'DET', 'Shot', 60, 8), hk(3, 'MTL', 'Shot', -70, 5), hk(4, 'DET', 'Shot', 75, 4)] }));
T('NHL: center ice and the boards\' cap in Red Wings red, the name on two lines', /class="a3-rail" style="stroke:#e30526"/.test(r.svg) && />RED<\/text>/.test(r.svg) && />WINGS<\/text>/.test(r.svg) && !/class="a3-logo ice"[^>]*>THEDESK/.test(r.svg));
T('…a white team\'s shots are not white on white ice', !/fill="#ffffff" class="a3-made/.test(r.svg) && !/a3-trail puck[^>]*stroke="#ffffff"/.test(r.svg));
T('…a pale home color goes to its darker one on the ice (Predators gold to navy)', H.onIce('#fdba31', '#002d62') === '#002d62');
T('…the team tags on the boards keep their size (a class of their own, not the app\'s .tm)', /class="a3-ad a3-tm"/.test(r.svg) && !/class="a3-ad tm"/.test(r.svg));
/* v146 · Dec 24, 10:18 PM, Chris: "I still don't see the logos on the floor" */
const lo = async (sp, a, h, o = {}) => { const q = await show(sp, game(a, h, { plays: sp === 'nba' ? hoops(a, h) : [], drives: /nfl|ncaaf/.test(sp) ? drives : undefined, ...o })); return [...q.svg.matchAll(/<image href="([^"]+)"[^>]*width="([\d.]+)"/g)].map(m => m[1].match(/(\w+)\.png/)[1] + ':' + m[2]); };
T('logos: the home team at center court, 14 ft on its home floor, inside the gold ring on its Cup floor', (await lo('nba', 'SAC', 'LAL')).join() === 'LAL:14' && (await lo('nba', 'SAC', 'LAL', { note: 'NBA Cup - Group Play' })).join() === 'LAL:10.4');
T('…at center ice', (await lo('nhl', 'MTL', 'DET')).join() === 'DET:24');
T('…at midfield and at both ends of both end zones, all the home team\'s', (await lo('nfl', 'HOU', 'PHI')).join() === 'PHI:7.2,PHI:7.2,PHI:7.2,PHI:7.2,PHI:14', await lo('nfl', 'HOU', 'PHI'));
T('…a bowl: each school its own end zone, nothing at midfield; a neutral court: none', (await lo('ncaaf', 'SDSU', 'UNLV', { neutral: 1 })).join() === 'SDSU:7.2,SDSU:7.2,UNLV:7.2,UNLV:7.2' && (await lo('nba', 'SAC', 'LAL', { neutral: 1 })).length === 0);
r = await show('nba', game('SAC', 'LAL', { plays: hoops('SAC', 'LAL') }));
T('…each has its white line, and if the picture fails the name shows in its place', /filter id="a3lg"/.test(r.svg) && /filter="url\(#a3lg\)" onerror="this\.previousSibling/.test(r.svg) && /<g style="display:none"><text[^>]*>LAKERS</.test(r.svg));
T('…the shots are drawn over the logo, never under it', r.svg.indexOf('gc3-lg') < r.svg.indexOf('class="a3-made"') && r.svg.indexOf('gc3-lg') > 0);
T('a pin in a pale color has dark words', /a3-pint dk/.test(A.court({ sp: 'nba', a: { ab: 'A', color: '#ffffff' }, h: { ab: 'H', color: '#552583' } }, { shots: [], show: { s: 'a', x: 25, y: 9, made: true, name: 'X' } }).svg));
T('the pick videos\' scenes are unchanged: no edge tags or cased marks unless the gamecast asks', !/gc3-tag|a3-cs|a3-ringc/.test(A.court({ sp: 'nba', a: { ab: 'A', color: '#111111' }, h: { ab: 'H', color: '#552583' }, floor: lal }, {}).svg + F3.scene({ sp: 'nfl', a: { ab: 'A', color: '#111111' }, h: { ab: 'H', color: '#552583' } }, {})));
const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), g = fs.readFileSync(path.join(W, 'desk/gamecast.js'), 'utf8');
T('the offline shell holds every file the gamecast now loads', [...g.matchAll(/from '\.\/([^']+)'/g)].every(m => sw.includes(`'${m[1]}'`)) && sw.includes("'floors.js?v=1'"));
console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
