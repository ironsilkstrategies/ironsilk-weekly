/* v3.5.42 · Nov 29, Chris: "the app needs to close off beta on December 1st". From Dec 1 the open beta is over on its own: the phone's
   switch can't keep it open, and the 24/7 worker stops honoring an old "beta" page the phone handed over the night before. Found on the
   way: after the beta the worker sealed only the Best 3. The page the phone hands it is the full one, so every character's calls for the
   day would have gone public before their games. The worker now seals them exactly like the phone does. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { JSDOM } = require('jsdom');
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 600) : ''}`);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
const Wk = await import(path.join(W, 'autopilot/worker.mjs'));
const at = s => Date.parse(s), iso = t => new Date(t).toISOString().slice(0, 16) + 'Z';
/* the full page the phone handed over on the night of Nov 30, beta on */
/* the desk's day turns at 5 AM Central, on the phone and in the worker: the beta ends when Dec 1's card day begins */
const NIGHT = at('2026-12-01T10:30:00Z') /* Dec 1, 4:30 AM Central: still Nov 30's card day */, AFTER = at('2026-12-01T11:30:00Z') /* Dec 1, 5:30 AM Central */;
const start = (h) => iso(AFTER + h * 36e5);
const full = () => ({ v: 4, beta: true, betaSig: 'x', vip: { parlays: [{ v: 'Sim', legs: [] }] }, board: { d: '2026-11-30', games: [] }, founder: { tix: [] }, props: { props: [] }, bloodlines: { north: {} },
  record: { w: 60, l: 44, pu: 0, u: 1.74 }, history: [],
  today: { d: '2026-12-01', lockedAt: AFTER - 36e5, picks: [
    { sp: 'nba', game: 'MEM@MIN', pick: 'MIN ML', price: -150, start: start(18), unlockAt: AFTER + 18 * 36e5 - 30 * 60e3, hit: null, calls: [{ v: 'Sim', with: true }] },
    { sp: 'nhl', game: 'NYR@CHI', pick: 'NYR ML', price: -120, start: start(0.2), unlockAt: AFTER + 0.2 * 36e5 - 30 * 60e3, hit: null, calls: [] }], props: [] },
  characters: [{ v: 'Sim', name: 'The Simulator', record: { w: 46, l: 15, u: -3.14 }, teams: [{ team: 'MIN', now: 1, ml: { w: 3, l: 1 } }, { team: 'BOS', ml: { w: 9, l: 2 } }], picks: [
    { kind: 'game', sp: 'nba', game: 'MEM@MIN', pick: 'MIN ML', price: -150, start: start(18), hit: null },
    { kind: 'game', sp: 'nhl', game: 'NYR@CHI', pick: 'NYR ML', price: -120, start: start(0.2), hit: null },
    { kind: 'game', sp: 'ncaab', game: 'A@B', pick: 'B ML', price: -110, start: start(-20), hit: true },
    { kind: 'prop', sp: 'nba', pick: 'J. Doe 25+ PTS', hit: null }] }] });
try {
  T('the switch date is Dec 1', Wk.BETA_END === '2026-12-01');
  const N = Wk.publicView(full(), {}, NIGHT);
  T('Dec 1, 4:30 AM (still Nov 30\'s card day): still the open beta (everything out, the VIP blocks on the page)', N.beta === true && !!N.vip && !!N.board && N.today.picks.every(x => !x.hidden) && N.characters[0].picks.every(p => !p.hidden), JSON.stringify(N.today.picks.map(x => x.hidden ? 'h' : x.pick)));
  const A = Wk.publicView(full(), {}, AFTER), C = A.characters[0], txt = JSON.stringify(A);
  T('Dec 1, 5:30 AM, on the old beta page: the beta is over (beta off, the VIP blocks gone: parlays, board, LongShots, props, bloodlines)', A.beta === false && !A.vip && !A.board && !A.founder && !A.props && !A.bloodlines && !A.betaSig, Object.keys(A).join(','));
  T('…the Best 3 wait for their 30-minute mark again (MIN ML tonight sealed; NYR ML 12 minutes out is open)', A.today.picks[0].hidden === true && A.today.picks[1].pick === 'NYR ML' && !A.today.picks.some(x => x.calls), JSON.stringify(A.today.picks));
  T('…every character\'s calls for the day are sealed like the card (MIN ML sealed, NYR ML open, yesterday\'s graded call stays, a prop sealed until graded)',
    C.picks[0].hidden === true && C.picks[0].unlockAt === AFTER + 18 * 36e5 - 30 * 60e3 && C.picks[1].pick === 'NYR ML' && C.picks[2].hit === true && C.picks[3].hidden === true && C.picks[3].kind === 'prop' && C.picks[3].unlockAt === null, JSON.stringify(C.picks));
  T('…no sealed pick or its price appears anywhere in the page', !/MIN ML|J\. Doe|-150/.test(txt.replace(/"pick":"NYR ML"[^}]*/g, '')), (txt.match(/MIN ML|J\. Doe/) || [''])[0]);
  T('…team rows lose today\'s marks and order (no "now", sorted by volume)', C.teams.every(t => !('now' in t)) && C.teams[0].team === 'BOS', JSON.stringify(C.teams));
  const P = Wk.publicView({ ...full(), beta: false, vip: undefined, board: undefined }, {}, AFTER + 2 * 36e5);
  T('a page the phone sent after the beta (full, beta off) is sealed the same way', P.beta === false && P.characters[0].picks[0].hidden === true && P.characters[0].picks[3].hidden === true);
  T('betaOn: the open beta reads only before Dec 1\'s card day (5 AM Central)', Wk.betaOn({ beta: true }, NIGHT) === true && Wk.betaOn({ beta: true }, AFTER) === false && Wk.betaOn({ beta: false }, NIGHT) === false);
  /* the phone: its switch can't hold the beta open past Nov 30 */
  const page = (NOW) => { let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
    html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
    return new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) {
      const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
      x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window; };
  const w1 = page(at('2026-11-30T18:00:00Z')), w2 = page(at('2026-12-01T18:00:00Z'));
  await new Promise(r => setTimeout(r, 1500));
  T('the phone, Nov 30: the beta is on by default', w1.eval('pubBeta()') === true && w1.eval('PUB_BETA_END') === '2026-12-01');
  T('the phone, Dec 1: the beta is off, switch still ticked', w2.eval("get('d4.pubbeta',true)") !== false && w2.eval('pubBeta()') === false && w2.eval('publicFeedCore(false).beta') === false, w2.eval('String(publicFeedCore(false).beta)'));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 600)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
