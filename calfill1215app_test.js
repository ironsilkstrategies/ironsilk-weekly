/* v131 · Dec 15, 9:04 PM, Chris (a screenshot of the results calendar, "Here's a glitch I saw"): the Dec 14 tile read "no result" while the
   slip under it showed Sharks ML −196, won, +0.51. That pick was a fill (no Sniper in its lane was behind it, desk-snp.js), and fills stay
   off the record, so the month's +2.53u and 15–7 were right. The tile and the slip just never said so. Now a day whose only graded picks
   are fills shows their units on a dashed tile marked "off record", the slip says "Off the record", each fill row says "off the record",
   and the month's numbers still leave fills out. No browser: calHtml runs with stubs. */
const fs = require('fs'), path = require('path');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), css = fs.readFileSync(path.join(W, 'desk/app.css'), 'utf8');
const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
const cut = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i); return i < 0 || j < 0 ? '' : app.slice(i, j); };
const tallySrc = cut('function tally(picks)', '\n/* ── pieces'), calSrc = cut('const ymOf', '\nfunction calPaint');
T('tally and the calendar are where the test expects them', tallySrc.length > 100 && calSrc.length > 2000);
const line = re => (app.match(re) || [''])[0];
const helpers = [/const noon = .*\n/, /const shortDay = .*\n/, /const monthDay = .*\n/, /const odds = .*\n/, /const unitsWon = .*\n/, /const signed = .*\n/, /const esc = .*\n/].map(line).join('');
const pk = (d, pick, price, hit, x = {}) => ({ sp: 'nhl', game: 'VAN@SJ', gl: '#32 VAN@#27 SJ', pick, price, hit, push: false, ...x });
const feed = {
  record: { w: 79, l: 55, first: '2026-10-06' },
  cal: { first: '2026-10-06', d: [['2026-12-12', 2, 0, 0, 1.03, 2], ['2026-12-13', 1, 0, 0, 0.89, 1]] },
  history: [{ d: '2026-12-14', picks: [pk('2026-12-14', 'SJ ML', -196, true, { fill: true })] },
    { d: '2026-12-13', picks: [pk('2026-12-13', 'Over 39.5', -112, true)] },
    { d: '2026-12-12', picks: [pk('2026-12-12', 'DAL ML', -187, true), pk('2026-12-12', 'MIN ML', -200, true)] },
    { d: '2026-12-11', picks: [pk('2026-12-11', 'BOS ML', -150, false, { fill: true }), pk('2026-12-11', 'NYR ML', -130, true)] }],
  today: { d: '2026-12-15', picks: [pk('2026-12-15', 'MIN ML', -187, null, { fill: true }), pk('2026-12-15', 'LR ML', -180, null, { fill: true })] } };
const S = { feed, calM: '2026-12', calD: '2026-12-14' };
const stubs = { S, deskDay: () => '2026-12-15', LEAGUE: { nhl: 'NHL' }, readPick: x => ({ big: x.pick }), liveGrade: x => x };
const names = Object.keys(stubs);
let calHtml, tally;
try { [calHtml, tally] = new Function(...names, helpers + tallySrc + calSrc + '; return [calHtml, tally];')(...names.map(k => stubs[k])); } catch (e) { T('the calendar loads', false, e.stack); }
const html = calHtml ? calHtml(false) : '';
const tile = d => (html.match(new RegExp(`<button[^>]*data-d="${d}"[\\s\\S]*?</button>`)) || [''])[0];
const t14 = tile('2026-12-14');
T('Dec 14, a day with only a graded fill: its units on the tile (+0.51), not "no result"', /<b>\+0\.51<\/b>/.test(t14) && !/no result/.test(t14), t14);
T('…marked off the record on a dashed tile of its own (class z), not as a win', /class="cd z/.test(t14) && /<small>off record<\/small>/.test(t14) && !/class="cd w/.test(t14), t14);
T('…and read aloud as off the record', /aria-label="[^"]*off the record/.test(t14), t14);
T('the slip for Dec 14 says "Off the record" and its row says so too', /<span>Off the record<\/span>/.test(html) && /SJ ML[\s\S]*?off the record/.test(html), (html.match(/<div class="calday[\s\S]*$/) || [''])[0].slice(0, 600));
const t11 = tile('2026-12-11');
T('a day with an official pick and a fill shows the official record only (Dec 11: NYR won, the BOS fill left out)', /<b>\+0\.77<\/b>/.test(t11) && /<small>1–0<\/small>/.test(t11) && /class="cd w/.test(t11), t11);
const t15 = tile('2026-12-15');
T('today\'s fills still to play read as before ("2 to play" with the live pip)', /2 to play/.test(t15) && /cpip/.test(t15) && /class="cd[^"]*\bo\b/.test(t15), t15);
T('the month total still leaves fills out (official only: +2.70u from Dec 11 to 13, 4–0)', /\+2\.70u/.test(html) && /4–0 so far, 3 winning days of 3/.test(html), html.replace(/<svg[\s\S]*?<\/svg>/g, '').slice(0, 900));
const tl = tally ? tally(feed.history[3].picks) : {};
T('tally counts graded fills apart (f, fu) and keeps them out of w, l and u', tl.w === 1 && tl.l === 0 && tl.f === 1 && tl.fu === -1 && Math.abs(tl.u - 100 / 130) < 1e-9, JSON.stringify(tl));
T('a fill that hasn\'t been graded isn\'t counted as a graded fill', tally && tally(feed.today.picks).f === 0);
T('the dashed tile has its own style', /\.cd\.z\{[^}]*dashed/.test(css));
/* versions and budget */
const av = +(idx.match(/app\.js\?v=(\d+)/) || [])[1], cv = +(idx.match(/app\.css\?v=(\d+)/) || [])[1];
T('the app and its styles moved past v130 / v84 and the offline shell carries the same ones', av >= 131 && cv >= 85 && sw.includes(`'app.js?v=${av}'`) && sw.includes(`'app.css?v=${cv}'`) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 135, [av, cv]);
T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
