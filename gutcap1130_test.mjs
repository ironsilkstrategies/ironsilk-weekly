/* v3.5.46 · Nov 30, Chris (yes): hold the gut calls to the same proof. A gut call's number (the Coach's cG, the Historian's hG, the
   Oracle's oG, the Scorekeeper's kG, the Underdog Spotter's dG) is capped where its record at that number is thin from the call's own
   read instead of from the number it said, and never reads below that own read. On from the Dec 1 card (Chris, Nov 30, 3:46 PM: "62"); it was held off (2099) until he picked the bar
   that goes with it; a test date turns it on here. Every other call is untouched. No network. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { JSDOM } = require('jsdom');
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 500)}`);
try {
  let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
  const NOW = Date.parse('2026-12-01T16:00:00Z');
  const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) {
    const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
    x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
  await new Promise(r => setTimeout(r, 1500));
  /* a thin record: six graded gut calls by the Coach at a said 85-90%, three hit */
  const hist = Array.from({ length: 6 }, (_, i) => ({ id: 'h' + i, sp: 'ncaab', date: '2026-11-2' + (4 + (i % 5)), game: 'A' + i + '@B' + i, voice: 'Coach', market: 'spread', side: 'A' + i, line: 20.5, price: -110, cf: 0.6, cG: 87, graded: true, hit: i % 2 === 0, push: false }));
  const x = { id: 'g1', sp: 'ncaab', date: '2026-12-01', game: 'EVAN@IOWA', voice: 'Coach', market: 'spread', side: 'EVAN', line: 32, price: -110, cf: 0.64, cG: 88 };
  const y = { ...x, id: 'j1', voice: 'Judge', cG: undefined };
  w.__V = hist; w.__x = x; w.__y = y;
  const run = gate => JSON.parse(w.eval(`(()=>{set(VOICES_KEY,window.__V);WB_LEGM={};WB_LT=new Map();${gate ? `window.__GUT_FROM__='${gate}';` : 'delete window.__GUT_FROM__;'}
    const x=window.__x,y=window.__y,s=wbSaid0(x),r=confOf(x);return JSON.stringify({gut:wbGut(x),said:s,own:r,cap:wbLegCap(x,s),pub:pubConf(x),judge:wbLegCap(y,wbSaid0(y)),jgut:wbGut(y)});})()`));
  const off = run('2099-12-31'), on = run('2026-11-23'), dflt = run(null);
  T('the Coach\'s call is a gut call (cG), the Judge\'s isn\'t', off.gut === true && off.jgut === false, JSON.stringify(off));
  T('on from the Dec 1 card (Chris, Nov 30: "62"): a Dec 1 gut call gets the cap by default; held off it would keep the old cap', on.said === off.said && off.cap > on.cap - 1e-9 && w.eval('WB_GUT_FROM') === '2026-12-01' && Math.abs(dflt.cap - on.cap) < 1e-12, JSON.stringify({ off: off.cap, on: on.cap, dflt: dflt.cap }));
  T('…a Nov 30 call keeps the number it was graded under', JSON.parse(w.eval(`(()=>{delete window.__GUT_FROM__;WB_LEGM={};WB_LT=new Map();const z={...window.__x,date:'2026-11-30'};const a=wbLegCap(z,wbSaid0(z));window.__GUT_FROM__='2099-12-31';WB_LEGM={};WB_LT=new Map();const b=wbLegCap(z,wbSaid0(z));delete window.__GUT_FROM__;return JSON.stringify(Math.abs(a-b)<1e-12);})()`)) === true);
  T(`switched on: the gut number comes down from ${(off.cap * 100).toFixed(1)}% to its own read's level (${(on.cap * 100).toFixed(1)}%; own read ${(on.own * 100).toFixed(1)}%, said ${(on.said * 100).toFixed(1)}%)`, on.cap < off.cap && on.cap < on.said && Math.abs(on.cap - Math.max(on.own, on.cap)) < 1e-9, JSON.stringify(on));
  T('…and never below the call\'s own read', on.cap >= on.own - 1e-9, JSON.stringify(on));
  T('…the public number follows the cap (what the page and the official gate read)', Math.abs(on.pub - on.cap) < 0.0006 || on.pub <= on.cap + 1e-9, JSON.stringify(on));
  T('every other call is untouched by the switch (the Judge\'s cap is the same either way)', Math.abs(on.judge - off.judge) < 1e-12, JSON.stringify({ on: on.judge, off: off.judge }));
  T('days before the switch keep the numbers they were graded under (a Nov 22 call is out of the standard altogether)', JSON.parse(w.eval(`(()=>{window.__GUT_FROM__='2026-11-23';const z={...window.__x,date:'2026-11-22'};return JSON.stringify(wbLegCap(z,0.88));})()`)) === 0.88);
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 700)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
