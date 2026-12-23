/* v3.5.96 · Dec 23, Chris: "1st half mathematical glitches". The public Slate showed APP −4.5 / APP ML −200 SUPREME over a 1st-half line of
   "GRAM ML 9 on it · APP −2.5 7 on it · Over 64.5", and UNF @ TA&M (TA&M −31.5) with "UNF ML 6 on it" for the half. Each half market was
   picked on its own by price, so a character could back the dog's half moneyline while its own read had the favorite ahead, and the
   moneyline and spread could point at different teams. Held here: every half call is the side its own read has, the moneyline team
   is the team its read leads at the half, the spread never lays points against its own moneyline, the half total leans with the
   game total, and a half line that can't belong with the game's (favorite flipped, out of proportion) gets no call. */
const __PIN = Date.parse('2026-12-21T16:00:00Z'), __SHIFT = __PIN - Date.now();
const __pinDate = (D) => { class PD extends D { constructor(...a) { if (!a.length) super(D.now() + __SHIFT); else super(...a); } static now() { return D.now() + __SHIFT; } } return PD; };
global.Date = __pinDate(Date);
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = process.env.WORKDIR || '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
let html = fs.readFileSync(path.join(W, 'ncaab.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/ncaab.html', pretendToBeVisual: true, beforeParse(x) { x.Date = __pinDate(x.Date); x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true;
  x.console.warn = () => { }; x.console.log = () => { }; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* one game through halfCallsLog: the book's game lines as the characters' calls carry them, the half lines, each character's final */
function run(game, gameLines, half, finals, seed) {
  const [A, H] = game.split('@'); const d = w.eval('today()');
  w.eval(`set(HALFLN_KEY,${JSON.stringify({ d, g: { ['ncaab|' + game]: half } })});set(HALF_KEY,${JSON.stringify(seed ? seed(d) : {})});`);
  const calls = [{ voice: 'Books', sp: 'ncaab', game, date: d, market: 'spread', side: gameLines.sp < 0 ? 'away' : 'home', line: -Math.abs(gameLines.sp) },
    { voice: 'Books', sp: 'ncaab', game, date: d, market: 'total', side: 'over', line: gameLines.tot }];
  const scores = finals.map(([v, a, h]) => ({ voice: v, a, h }));
  w.__ARGS = { g: { away: { abbr: A }, home: { abbr: H } }, calls, scores };
  w.eval('halfCallsLog("ncaab",__ARGS.g,__ARGS.calls,__ARGS.scores)');
  const L = Object.values(w.eval('get(HALF_KEY,{})')); const by = {}; L.forEach(x => { (by[x.voice] = by[x.voice] || {})[x.mk] = x; }); return by;
}
(async () => { try { await sleep(2500);
  /* A · APP @ GRAM, Dec 21: APP −4.5, total 137.5; 1st half APP −2.5, APP −150 / GRAM +125, total 64.5. Reads from GRAM by 3 to APP by 12 */
  const F = [['Sim', 70, 67], ['Judge', 74, 62], ['Dog', 66, 69], ['Coach', 71, 70], ['Pred', 72, 66], ['Brain', 68, 68], ['Trends', 65, 71], ['Power', 80, 68]];
  const B = run('APP@GRAM', { sp: -4.5, tot: 137.5 }, { ml: { a: { price: -150 }, h: { price: 125 } }, sp: { a: { line: -2.5, price: -110 }, h: { line: 2.5, price: -110 } }, ou: { line: 64.5, o: -110, u: -110 } }, F);
  let bad = [];
  F.forEach(([v, a, h]) => { const o = B[v] || {}; const ml = o.h1ml, sp = o.h1spread, tt = o.h1total; const lead = a > h ? 'away' : h > a ? 'home' : null;
    if (ml && ml.side !== lead) bad.push(`${v} reads ${a}-${h} but half ML ${ml.pick}`);
    if (ml && sp && sp.side !== ml.side && ((sp.side === 'away' ? sp.line : sp.line) < 0)) bad.push(`${v}: ${ml.pick} with ${sp.pick}`);
    if (tt && ((a + h > 137.5) !== (tt.side === 'over'))) bad.push(`${v} game total ${a + h} vs 137.5 but ${tt.pick}`); });
  T('APP@GRAM: every half call follows the character\'s own read (ML, spread, total)', !bad.length, bad.join(' | '));
  T('APP@GRAM: nobody has the GRAM half moneyline with APP −2.5', !Object.values(B).some(o => o.h1ml && o.h1spread && /GRAM ML/.test(o.h1ml.pick) && /APP -2\.5/.test(o.h1spread.pick)), JSON.stringify(Object.fromEntries(Object.entries(B).map(([v, o]) => [v, [o.h1ml && o.h1ml.pick, o.h1spread && o.h1spread.pick]]))));
  T('APP@GRAM: an even read makes no half moneyline call', !(B.Brain || {}).h1ml, JSON.stringify(B.Brain && B.Brain.h1ml));
  const mlGram = Object.values(B).filter(o => o.h1ml && /GRAM/.test(o.h1ml.pick)).length, mlApp = Object.values(B).filter(o => o.h1ml && /APP/.test(o.h1ml.pick)).length;
  T('APP@GRAM: the board\'s half moneyline count matches the reads (5 APP, 2 GRAM)', mlApp === 5 && mlGram === 2, `${mlApp} APP / ${mlGram} GRAM`);
  /* B · UNF @ TA&M, Dec 21: TA&M −33, total 181.5; 1st half TA&M −18.5, UNF +1800 / TA&M −6500, total 87.5. Every read has TA&M ahead */
  const F2 = [['Sim', 74, 101], ['Dog', 82, 92], ['Coach', 71, 83], ['Judge', 70, 106], ['Power', 74, 101]];
  const B2 = run('UNF@TA&M', { sp: 33, tot: 181.5 }, { ml: { a: { price: 1800 }, h: { price: -6500 } }, sp: { a: { line: 18.5, price: -112 }, h: { line: -18.5, price: -112 } }, ou: { line: 87.5, o: -110, u: -110 } }, F2);
  T('UNF@TA&M: no UNF half moneyline when every read has TA&M ahead (was 6 on it)', !Object.values(B2).some(o => o.h1ml && /UNF ML/.test(o.h1ml.pick)), JSON.stringify(Object.values(B2).map(o => o.h1ml && o.h1ml.pick)));
  bad = []; F2.forEach(([v, a, h]) => { const o = B2[v] || {}; const m = h - a; if (o.h1spread && ((m > 33) !== (o.h1spread.side === 'home'))) bad.push(`${v} game margin ${m} vs 33 but ${o.h1spread.pick}`);
    if (o.h1total && ((a + h > 181.5) !== (o.h1total.side === 'over'))) bad.push(`${v} total ${a + h} vs 181.5 but ${o.h1total.pick}`); });
  T('UNF@TA&M: the half spread and total lean the way each game read leans (the book\'s own 18.5/33 and 87.5/181.5 split)', !bad.length, bad.join(' | '));
  /* C · a half line that can't be this game's: the half favorite flipped, and a half total at 70% of the game's */
  const B3 = run('APP@GRAM', { sp: -4.5, tot: 137.5 }, { ml: { a: { price: 130 }, h: { price: -155 } }, sp: { a: { line: 2.5, price: -110 }, h: { line: -2.5, price: -110 } }, ou: { line: 96.5, o: -110, u: -110 } }, F);
  T('a half spread whose favorite flips against the game\'s gets no call', !Object.values(B3).some(o => o.h1spread), JSON.stringify(Object.values(B3).map(o => o.h1spread && o.h1spread.pick)));
  T('a half moneyline whose favorite flips gets no call', !Object.values(B3).some(o => o.h1ml), '');
  T('a half total out of proportion to the game total gets no call', !Object.values(B3).some(o => o.h1total), '');
  /* D · the morning's calls under the old rule: Brain's even read had "1H GRAM ML", Sim's APP-ahead read had it too. Re-run: Brain's comes off, Sim's turns */
  const old = d => ({ [`ncaab|APP@GRAM|${d}|Brain|h1ml`]: { sp: 'ncaab', game: 'APP@GRAM', date: d, voice: 'Brain', mk: 'h1ml', side: 'home', price: 125, pick: '1H GRAM ML' },
    [`ncaab|APP@GRAM|${d}|Sim|h1ml`]: { sp: 'ncaab', game: 'APP@GRAM', date: d, voice: 'Sim', mk: 'h1ml', side: 'home', price: 125, pick: '1H GRAM ML' } });
  const B4 = run('APP@GRAM', { sp: -4.5, tot: 137.5 }, { ml: { a: { price: -150 }, h: { price: 125 } }, sp: { a: { line: -2.5, price: -110 }, h: { line: 2.5, price: -110 } }, ou: { line: 64.5, o: -110, u: -110 } }, F, old);
  T('the old rule\'s calls: an even read\'s half ML comes off, a read with APP ahead turns to APP', !(B4.Brain || {}).h1ml && B4.Sim && B4.Sim.h1ml && /APP ML/.test(B4.Sim.h1ml.pick) && B4.Sim.h1ml.hv === 2, JSON.stringify([B4.Brain && B4.Brain.h1ml, B4.Sim && B4.Sim.h1ml && B4.Sim.h1ml.pick]));
  const C = w.eval('JSON.stringify(halfCheck("ncaab",{sp:{a:{line:2.5},h:{line:-2.5}},ou:{line:96.5}},[{market:"spread",side:"away",line:-4.5},{market:"total",line:137.5}]))');
  T('halfCheck says why', /flips/.test(C) && /half total 96.5 vs game 137.5/.test(C), C);
} catch (e) { T('ran', false, e.stack); }
  console.log(out.join('\n')); console.log(`${out.filter(x => x.startsWith('PASS')).length} pass / ${out.filter(x => x.startsWith('FAIL')).length} fail`); process.exit(0); })();
