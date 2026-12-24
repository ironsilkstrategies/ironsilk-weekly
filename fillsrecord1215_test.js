/* v3.5.87 + app v131 · Dec 15, 9:56 PM, Chris: "Count fills on the record". His screenshot showed the Dec 14 calendar tile reading
   "no result" while its slip showed Sharks ML -196, won, +0.51. That pick was a fill (no Sniper in its lane, desk-snp.js), and since
   Dec 13 fills were kept off the Best 3 record, the feed's calendar and the app's tally. Now every main pick counts, fill or not, on the
   machine's record (best3Record), the feed's calendar (pubCal), the recap and the app's calendar; a fill is still marked "no Sniper".
   Fails on 3.5.86 / app v130, passes on 3.5.87 / app v131. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 600))); };
/* the public app: tally and the calendar run with stubs, no browser */
const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), card = fs.readFileSync(path.join(W, 'desk/card.js'), 'utf8');
const cut = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i); return i < 0 || j < 0 ? '' : app.slice(i, j); };
const tallySrc = cut('function tally(picks)', '\n/* ── pieces'), calSrc = cut('const ymOf', '\nfunction calPaint');
T('tally and the calendar are where the test expects them', tallySrc.length > 100 && calSrc.length > 2000);
const helpers = [/const noon = .*\n/, /const shortDay = .*\n/, /const monthDay = .*\n/, /const odds = .*\n/, /const unitsWon = .*\n/, /const signed = .*\n/, /const esc = .*\n/].map(re => (app.match(re) || [''])[0]).join('');
const pk = (pick, price, hit, x = {}) => ({ sp: 'nhl', game: 'VAN@SJ', gl: '#32 VAN@#27 SJ', pick, price, hit, push: false, ...x });
const feed = { record: { w: 79, l: 55, first: '2026-10-06' }, cal: { first: '2026-10-06', d: [['2026-12-12', 2, 0, 0, 1.03, 2], ['2026-12-13', 1, 0, 0, 0.89, 1]] },
  history: [{ d: '2026-12-14', picks: [pk('SJ ML', -196, true, { fill: true })] }, { d: '2026-12-13', picks: [pk('Over 39.5', -112, true)] },
    { d: '2026-12-12', picks: [pk('DAL ML', -187, true), pk('MIN ML', -200, true)] }],
  today: { d: '2026-12-15', picks: [pk('MIN ML', -187, null, { fill: true })] } };
const stubs = { S: { feed, calM: '2026-12', calD: '2026-12-14' }, deskDay: () => '2026-12-15', LEAGUE: { nhl: 'NHL' }, readPick: x => ({ big: x.pick }), liveGrade: x => x };
let calHtml, tally; try { [calHtml, tally] = new Function(...Object.keys(stubs), helpers + tallySrc + calSrc + '; return [calHtml, tally];')(...Object.values(stubs)); } catch (e) { T('the calendar loads', false, e.stack); }
const html = calHtml ? calHtml(false) : '';
const t14 = (html.match(/<button[^>]*data-d="2026-12-14"[\s\S]*?<\/button>/) || [''])[0];
const t = tally ? tally([pk('A', -196, true, { fill: true }), pk('B', -110, false), pk('C', -110, null, { fill: true })]) : {};
T('the app\'s tally counts a graded fill like any pick (1-1, +0.51u)', t.w === 1 && t.l === 1 && Math.abs(t.u - (100 / 196 - 1)) < 1e-9, JSON.stringify(t));
T('Dec 14 (Sharks ML -196, a fill that won) is a won day on the calendar, +0.51u 1-0, not "no result"', /class="cd[^"]* w/.test(t14) && /\+0\.51/.test(t14) && !/no result/.test(t14), t14);
T('the fill row in the slip says "no Sniper", not "off the record"', /SJ ML[\s\S]*?no Sniper/.test(html) && !/off the record/.test(html));
T('the app\'s card says a fill counts on the record', /counts on the record like the rest/.test(card) && !/off the record/.test(card));
const idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8');
T('app v131+, shell v135+, app.js under its 460 KB budget', /app\.js\?v=(13[1-9]|1[4-9]\d)/.test(idx) && /thedesk-shell-v(13[5-9]|1[4-9]\d)/.test(sw) && /'app\.js\?v=(13[1-9]|1[4-9]\d)'/.test(sw) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
/* the machine */
let page = fs.readFileSync(path.join(W, 'nhl.html'), 'utf8'); page = page.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const NOW = Date.parse('2026-12-15T18:00:00Z');
const w = new JSDOM(page, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nhl.html', pretendToBeVisual: true, beforeParse(x) {
  const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_SYNC_LOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
setTimeout(() => { try {
  const E = s => w.eval(s);
  E(`set('d4.best5log',{'2026-12-12':{v:2,picks:[{sp:'nhl',game:'A@B',pick:'B ML',price:-187,main:true,hit:true},{sp:'nhl',game:'C@D',pick:'D ML',price:-200,main:true,hit:true}]},
    '2026-12-13':{v:2,picks:[{sp:'nhl',game:'E@F',pick:'Over 39.5',price:-112,main:true,hit:true,snp:['Scout']},{sp:'nhl',game:'G@H',pick:'H ML',price:-110,main:true,hit:false,fill:true}]},
    '2026-12-14':{v:2,picks:[{sp:'nhl',game:'VAN@SJ',pick:'SJ ML',price:-196,main:true,hit:true,fill:true},{sp:'nhl',game:'X@Y',pick:'Y ML',price:-150,main:false,hit:false}]}});`);
  const R = JSON.parse(E('JSON.stringify(best3Record())'));
  T('best3Record counts every main pick, the fills on Dec 13 and 14 included (4-1)', R.w === 4 && R.l === 1, JSON.stringify(R));
  const u = 100 / 187 + 100 / 200 + 100 / 112 - 1 + 100 / 196;
  T('…and their units (+2.45u), with a non-main pick still left out', Math.abs(R.u - u) < 1e-6, R.u + ' vs ' + u);
  const C = JSON.parse(E(`JSON.stringify(pubCal(get('d4.best5log',{}),'2026-12-15'))`)); const r14 = C && C.d.find(x => x[0] === '2026-12-14');
  T('the feed\'s calendar has a Dec 14 row: 1-0, +0.51u (it had none)', r14 && r14[1] === 1 && r14[2] === 0 && Math.abs(r14[4] - 0.51) < 0.006, JSON.stringify(C && C.d));
  const r13 = C && C.d.find(x => x[0] === '2026-12-13');
  T('Dec 13 counts its fill too (1-1)', r13 && r13[1] === 1 && r13[2] === 1, JSON.stringify(r13));
  const tag = E(`b3TagHtml({fill:true,confBy:[]})`), head = E(`b3HeadTxt({d:'2026-12-15'},[{fill:true,confBy:[]}])`);
  T('the Desk tags a fill "no Sniper in its lane" and no longer says off the record', /fill · no Sniper in its lane/.test(tag) && !/off the record/.test(tag + head), tag + ' | ' + head);
  const pc = E(`bestPublicCardHtml({d:'2026-12-15',locked:true,top3:[{sp:'nhl',game:'VAN@SJ',pick:'SJ ML',price:-196,p:.7,ev:1,fill:true}]})`);
  T('the Best 3 card marks the fill without "off the record"', /fill · no Sniper in this lane/.test(pc) && !/off the record/.test(pc));
  const src = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
  T('the recap counts fills in its won-lost line', /const mk=x=>\{const o=x\.fill\?' <span style="color:var\(--mute\)">\(fill, no Sniper\)<\/span>':'';return\(x\.push\?\(pu\+\+,/.test(src));
  const bj = JSON.parse(fs.readFileSync(path.join(W, 'build.json'), 'utf8'));
  /* v3.5.88 · later builds carry the change too: the machine is 3.5.87 or newer and build.json matches shared.js */
  const vAtLeast = (v, m) => { const a = String(v).split('.').map(Number), b = m.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; } return true; };
  T('machine 3.5.87 or newer, build.json in step', vAtLeast(bj.ver, '3.5.87') && bj.build >= '20261215b' && E('DESK_VER') === bj.ver && E('PAGE_BUILD') === bj.build, JSON.stringify(bj));
} catch (e) { T('ran', false, e && e.stack); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); }, 1500);
