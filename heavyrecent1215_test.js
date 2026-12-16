/* v3.5.86 · Dec 15 nightly audit: the Simulator's ILST ML -1025 (Dec 13, a win) showed in the public app's Recent results. pubCharacters0
   keeps heavy moneylines (-1000 or shorter, PUB_HEAVY) off today's list and the week board, but its Recent results had no such check.
   Now they stay off Recent results too, and the record still counts them (graded records stay whole). Fails on 3.5.85, passes on 3.5.86. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 600))); };
let html = fs.readFileSync(path.join(W, 'nhl.html'), 'utf8'); html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const NOW = Date.parse('2026-12-15T18:00:00Z'), D = '2026-12-15';
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nhl.html', pretendToBeVisual: true, beforeParse(x) {
  const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_SYNC_LOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
setTimeout(() => { try {
  const E = s => w.eval(s), J = JSON.stringify;
  const call = (id, date, game, market, side, price, pick, hit, x = {}) => ({ id, sp: 'ncaab', date, game, voice: 'Sim', market, side, price, pick, cf: 0.9, graded: hit != null, hit, push: false, ...x });
  const V = [
    call('h1', '2026-12-13', 'ILST@IOWA', 'ml', 'away', -1025, 'ILST ML', true),          /* the audit's case: a heavy moneyline that won */
    call('h2', '2026-12-12', 'NAU@UCLA', 'ml', 'home', -1400, 'UCLA ML', false),          /* a heavy one that lost */
    call('n1', '2026-12-13', 'DUKE@UNC', 'ml', 'home', -180, 'UNC ML', true),             /* an ordinary moneyline */
    call('n2', '2026-12-14', 'KU@KSU', 'spread', 'away', -1100, 'KU -14.5', false, { line: -14.5 }),  /* a heavy price on a spread is not a moneyline */
    call('n3', '2026-12-14', 'IU@PUR', 'total', 'over', -110, 'Over 150.5', true, { line: 150.5 })];
  E(`set(VOICES_KEY,${J(V)});delete RO_CACHE[VOICES_KEY];`);
  const pc = JSON.parse(E(`(()=>{const o=isOfficial;isOfficial=c=>true;PUB_CHAR_MEMO=null;try{return JSON.stringify((pubCharacters0(get(VOICES_KEY,[]),'${D}').find(c=>c.v==='Sim'))||null);}finally{isOfficial=o;}})()`));
  T('the Simulator is on the public page', !!pc, J(pc));
  const rec = (pc && pc.recent || []).map(r => r.pick);
  T('Recent results leave out the -1025 ILST moneyline (Dec 13, the audit\'s case)', !rec.includes('ILST ML'), J(rec));
  T('…and the -1400 UCLA moneyline that lost', !rec.includes('UCLA ML'), J(rec));
  T('ordinary picks still show: the UNC moneyline, the KU spread at -1100 (not a moneyline) and the over', ['UNC ML', 'KU -14.5', 'Over 150.5'].every(p => rec.includes(p)) && rec.length === 3, J(rec));
  T('the record stays whole: all five graded picks count (3-2)', pc && pc.record.w === 3 && pc.record.l === 2, J(pc && pc.record));
  T('pubHeavy itself is unchanged: -1000 or shorter on a moneyline only', E(`pubHeavy({m:'ml',price:-1000})&&!pubHeavy({m:'ml',price:-999})&&!pubHeavy({m:'spread',price:-1100})&&pubHeavy({price:-1025,pick:'ILST ML'})`));
} catch (e) { T('ran', false, e && e.stack); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); }, 1500);
