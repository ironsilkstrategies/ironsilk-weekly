/* machine v3.5.75 · SNIPER FIRST + THE SNIPER CONSENSUS TALLY (desk-snp.js). Dec 13, Chris: the free Best 3 should come from characters
   with Sniper status in the pick's lane, "Sniper first, fill the rest"; and "Build the tally" (2+ Snipers in their lane on one side,
   none against, read by proxy, shadow only). Synthetic fixtures only. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const vm = require('vm'); const W = '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
const SRC = fs.readFileSync(path.join(W, 'desk-snp.js'), 'utf8');
/* 1 · the pure parts */
{ const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, window: { __NO_GATE__: 1 }, today: () => '2026-12-14', mkNorm: m => m === 'moneyline' ? 'ml' : m,
    sigLaneOf: (v, c) => ({ badge: (v === 'Scout' && c.m === 'total') || (v === 'Covers' && c.m === 'total') || (v === 'Judge' && c.sp === 'nhl') ? 'sniper' : 'steady' }) };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  const rk = (a, b) => b.ev - a.ev;
  const P = [{ sp: 'nba', game: 'A@B', m: 'ml', sd: 'home', ev: 9, confBy: ['Sim'] }, { sp: 'nba', game: 'C@D', m: 'total', sd: 'over', ev: 2, confBy: ['Scout', 'Sim'] },
    { sp: 'nfl', game: 'E@F', m: 'spread', sd: 'away', ev: 8, confBy: ['Sim'] }, { sp: 'nhl', game: 'G@H', m: 'ml', sd: 'home', ev: 1, confBy: ['Judge'] },
    { sp: 'nba', game: 'I@J', m: 'spread', sd: 'home', ev: 7, confBy: ['Covers'] }];
  const r = ctx.snpSelect(P.map(x => ({ ...x })), rk);
  T('Sniper-backed picks go first, even below a better-EV pick', r[0].game === 'C@D' && r[1].game === 'G@H', r.map(x => x.game).join(', '));
  T('the empty seat fills from the card, the best EV in a sport not yet on it', r[2].game === 'E@F' && r[2].fill === true, r.map(x => x.game + (x.fill ? ' fill' : '')).join(', '));
  T('a Sniper in another lane does not make a pick Sniper-backed (Covers is a Sniper on totals, this is a spread)', !r.some(x => x.game === 'I@J') || r.find(x => x.game === 'I@J').fill);
  T('each pick names its Snipers', JSON.stringify(r[0].snp) === '["Scout"]' && JSON.stringify(r[1].snp) === '["Judge"]' && r[0].fill === false);
  const r2 = ctx.snpSelect(P.filter(x => !['C@D', 'G@H'].includes(x.game)).map(x => ({ ...x })), rk);
  T('no Snipers today: the same three as before, every one a fill', r2.map(x => x.game).join() === 'A@B,E@F,I@J' && r2.every(x => x.fill), r2.map(x => x.game).join());
  ctx.today = () => '2026-12-12';
  T('before Dec 13 nothing changes (the old pick is kept)', ctx.snpSelect(P.map(x => ({ ...x })), rk) === null && vm.runInContext('SNB_FROM', ctx) === '2026-12-13');
  ctx.today = () => '2026-12-14';
  /* the tally */
  const d = '2026-12-14', c = (v, g, m, s, o) => Object.assign({ voice: v, sp: 'nba', date: d, game: g, market: m, side: s, line: m === 'total' ? 220.5 : m === 'spread' ? -3 : null, price: -110, graded: false, hit: null }, o || {});
  const V = [c('Scout', 'C@D', 'total', 'over'), c('Covers', 'C@D', 'total', 'over'), c('Sim', 'C@D', 'total', 'under'),
    c('Scout', 'K@L', 'total', 'under'), c('Covers', 'K@L', 'total', 'over'),
    c('Scout', 'M@N', 'total', 'over'), c('Kid', 'M@N', 'total', 'over'),
    c('Judge', 'P@Q', 'ml', 'home', { sp: 'nhl' }), c('Judge', 'P@Q', 'ml', 'home', { sp: 'nhl', id: 'dupe' })];
  const o = { isChar: v => v !== 'Kid', badge: (v, x) => ctx.snpBadge(v, x), isOff: x => x.voice === 'Scout', started: () => false };
  let S = ctx.sncStep(null, d, V, o); const K = k => S.sides[d + '|' + k];
  T('2 Snipers on one side, none against: written (a non-Sniper against it does not count)', K('nba|C@D|total|over') && K('nba|C@D|total|over').n === 2 && K('nba|C@D|total|over').off.length === 1, JSON.stringify(S.sides));
  T('Snipers on both sides: neither side is written', !K('nba|K@L|total|under') && !K('nba|K@L|total|over'));
  T('one Sniper alone is kept apart for contrast (a kid character never counts)', K('nba|M@N|total|over') && K('nba|M@N|total|over').n === 1);
  T('a character counts once per side', K('nhl|P@Q|ml|home').n === 1);
  /* frozen at the start: a later change does not move a started side */
  const V2 = V.filter(x => !(x.voice === 'Covers' && x.game === 'C@D'));
  S = ctx.sncStep(S, d, V2, { ...o, started: (sp, g) => g === 'C@D' });
  T('once its game starts, a side is frozen (a Sniper dropping out later does not change it)', K('nba|C@D|total|over').frz === true && K('nba|C@D|total|over').n === 2);
  S = ctx.sncStep(S, d, V2.filter(x => x.game !== 'M@N'), o);
  T('before the start, a side whose Sniper left is taken off', !K('nba|M@N|total|over'));
  T('a side first seen after its game started is never written', !ctx.sncStep(null, d, V, { ...o, started: () => true }).sides[d + '|nba|C@D|total|over']);
  /* graded from the ledger */
  const V3 = V.map(x => x.game === 'C@D' && x.side === 'over' ? { ...x, graded: true, hit: true } : x.game === 'P@Q' ? { ...x, graded: true, hit: false } : x);
  S = ctx.sncStep(S, '2026-12-15', V3, o);
  const two = ctx.sncRec(S, x => x.n >= 2), one = ctx.sncRec(S, x => x.n === 1);
  T('graded: the 2-Sniper side won at -110 (+0.91u, needing 52.4%)', two.w === 1 && two.n === 1 && Math.abs(two.u - 0.909) < 0.01 && Math.abs(two.need - 0.5238) < 0.001, JSON.stringify(two));
  T('…the next day freezes every side of the day before', Object.values(S.sides).every(x => x.frz));
  T('…the one-Sniper side lost (-1u)', one.l === 1 && one.u === -1, JSON.stringify(one));
  T('the record line reads plainly', /^1-0 · won 100\.0% vs 52\.4% needed · \+0\.9u$/.test(ctx.sncRecTxt(two)), ctx.sncRecTxt(two));
}
/* 2 · the machine */
let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8'); html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const NOW = Date.parse('2026-12-14T15:30:00Z');
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(w) {
  w.__NOW = NOW; const RD = w.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [w.__NOW])); } static now() { return w.__NOW; } } w.Date = FD;
  w.__NO_GRADELOOP__ = true; w.__NO_BACKFILL__ = true; w.__NO_REOPEN__ = true; w.__NO_SYNC_LOOP__ = true; w.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') });
  w.scrollTo = () => { }; w.alert = () => { }; w.confirm = () => true; w.localStorage.setItem('d4.setupDone', '1'); } }).window;
setTimeout(() => { try {
  T('the machine loads desk-snp.js on every sport page, after desk-cap.js', ['cfb', 'mlb', 'nba', 'ncaab', 'nfl', 'nhl'].every(f => /desk-cap\.js\?v=[^"]+"><\/script>\n<script src="min\/desk-snp\.js\?v=/.test(fs.readFileSync(path.join(W, f + '.html'), 'utf8'))));
  w.eval(`tcIsToday=x=>true;best5Started=x=>false;laneStatus=()=>'ok';pickLane=()=>'k';pickDisagrees=x=>false;ruleFloorAdmit=()=>null;b3LaneOn=()=>false;
    pickConf=(x)=>({cf:x.oc,n:x.who.length,who:x.who,best:x.who[0]});pickFit=(x)=>x.fitv;
    sigLaneOf=(v,c)=>({badge:v==='Scout'&&c.sd==='under'?'sniper':'steady'});`);
  const by = { nba: { picks: [{ sp: 'nba', game: 'A@B', pick: 'B ML', price: -150, m: 'ml', sd: 'home', oc: 0.80, fitv: 0.9, who: ['Sim'] },
    { sp: 'nba', game: 'C@D', pick: 'Under 221.5', price: -110, m: 'total', sd: 'under', line: 221.5, oc: 0.71, fitv: 0.4, who: ['Scout', 'Sim'] }] },
    nhl: { picks: [{ sp: 'nhl', game: 'J@K', pick: 'K ML', price: -120, m: 'ml', sd: 'home', oc: 0.74, fitv: 0.5, who: ['Judge'] }] } };
  w.__BY = JSON.stringify(by);
  const r = JSON.parse(w.eval(`JSON.stringify(best3Pool(JSON.parse(window.__BY)).map(x=>({p:x.pick,snp:x.snp,fill:x.fill})))`));
  T('Best 3 on the machine: the Scout\'s under (a Sniper lane) leads, the others fill', r[0].p === 'Under 221.5' && JSON.stringify(r[0].snp) === '["Scout"]' && !r[0].fill && r.slice(1).every(x => x.fill), JSON.stringify(r));
  /* the record: v3.5.87 (Dec 15, Chris: "Count fills on the record") a fill counts like any main pick */
  w.eval(`set('d4.best5log',{'2026-12-12':{v:2,picks:[{sp:'nba',game:'A@B',pick:'B ML',price:-110,main:true,hit:true},{sp:'nba',game:'C@D',pick:'C ML',price:-110,main:true,hit:false}]},
    '2026-12-13':{v:2,picks:[{sp:'nba',game:'E@F',pick:'F ML',price:100,main:true,hit:true,snp:['Scout']},{sp:'nba',game:'G@H',pick:'H ML',price:-110,main:true,hit:false,fill:true},{sp:'nba',game:'I@J',pick:'J ML',price:-110,main:true,hit:true,fill:true}]}});`);
  const R = JSON.parse(w.eval('JSON.stringify(best3Record())'));
  T('best3Record: every main pick counts, the fills on Dec 13 too (3-2, +0.82u)', R.w === 3 && R.l === 2 && Math.abs(R.u - 0.818) < 0.01, JSON.stringify(R));
  const C = JSON.parse(w.eval(`JSON.stringify(pubCal(get('d4.best5log',{}),'2026-12-14'))`));
  T('the public calendar counts the same way', C && C.d.find(x => x[0] === '2026-12-13')[1] === 2 && C.d.find(x => x[0] === '2026-12-13')[2] === 1, JSON.stringify(C));
  /* the log keeps the marks; the feed names the Snipers */
  const slim = w.eval(`(()=>{const s=String(best5Grade);return /snp:(\\w+)\\.snp\\.slice\\(\\)/.test(s)&&/fill:(true|!0)/.test(s);})()`);
  T('the locked card writes each pick\'s Snipers and fill mark into the log', slim === true);
  const pf = fs.readFileSync(path.join(W, 'min/desk-core.js'), 'utf8');
  T('the public feed carries the Sniper names and the fill mark', /snp:(\w+)\.snp&&\1\.snp\.length\?\1\.snp\.map\(charName\)/.test(pf) && /fill:(\w+\.fill\?(true|!0):(undefined|void 0)|!!\w+\.fill\|\|void 0)/.test(pf));
  const card = w.eval(`bestPublicCardHtml({d:'2026-12-14',locked:true,top3:[{sp:'nba',game:'C@D',pick:'Under 221.5',price:-110,p:.71,ev:3,snp:['Scout']},{sp:'nba',game:'A@B',pick:'B ML',price:-150,p:.8,ev:2,fill:true}]})`);
  T('the Desk\'s card marks the Sniper pick and the fill', /🎯 Sniper pick/.test(card) && /fill · no Sniper in this lane</.test(card) && !/off the record/.test(card));
  /* the tally panel lives in the Command Deck, and nothing in it touches a pick */
  const er = w.eval('engineRoomHtml()');
  T('the Command Deck shows the Sniper consensus tally (shadow)', /🎯 Sniper consensus/.test(er) && /\(shadow\)/.test(er) && /20-7/.test(er), er.slice(-600));
  T('the tally never writes a pick, a confidence or the Best 3 (it only sets its own key)', !/set\((?!SNC_KEY)/.test(SRC.split('THE TALLY')[1]) && !/BEST5_KEY|VOICES_KEY,/.test(SRC.replace(/roGet\(typeof VOICES_KEY[^)]*\)/, '')));
  /* the public app */
  const cj = fs.readFileSync(path.join(W, 'desk/card.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8');
  T('the app\'s card tags the Sniper pick and says a fill counts on the record', /Sniper pick: \$\{esc\(x\.snp\.join\(' \+ '\)\)\}/.test(cj) && /counts on the record like the rest/.test(cj) && !/off the record/.test(cj));
  T('the app\'s record counts a fill (v131)', /function tally\(picks\) \{\n  let w = 0, l = 0, p = 0, u = 0;\n  for \(const x of picks\) \{ if \(x\.push\) p\+\+;/.test(app) && !/if \(x\.fill\) continue;/.test(app));
  T('card.js v4 everywhere and app.js under its 460 KB budget', /card\.js\?v=([4-9]|\d{2})\b/.test(app) && /'card\.js\?v=([4-9]|\d{2})'/.test(sw) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
} catch (e) { T('harness', false, e.stack); }
  console.log(out.join('\n')); console.log(`\n${out.filter(x => x.startsWith('PASS')).length} pass / ${out.filter(x => x.startsWith('FAIL')).length} fail`); process.exit(out.some(x => x.startsWith('FAIL')) ? 1 : 0); }, 2500);
