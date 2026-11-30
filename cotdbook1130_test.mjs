/* v3.5.46 / app v102 · Nov 30, Chris (yes): the Character of the Day's bankroll side is the character's own D$ book, not flat units.
   The phone replays each character's week of official game picks on the books' rule (pubBookWeek, desk-core.js) and publishes it as
   week.br; the rule (desk/cotd-pick.js, byte for byte the autopilot's copy, and the phone's own cotdScore) scores 20 × (confidence −
   50%) + half the book's week in %, and a character whose book is down this week can't be it. No network. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); const { JSDOM } = require('jsdom');
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 500)}`);
const { cotdPick, cotdScore, weekOf, COTD_BW } = await import(path.join(W, 'desk/cotd-pick.js'));
const { bankDay, growth } = await import(path.join(W, 'chat/bank-lib.mjs'));
const D = '2026-11-29';
try {
  T('the app and the autopilot still carry the same rule, byte for byte', fs.readFileSync(path.join(W, 'desk/cotd-pick.js'), 'utf8') === fs.readFileSync(path.join(W, 'autopilot/cotd-pick.mjs'), 'utf8'));
  /* the phone's book week against the chat worker's books, on the same picks */
  let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
  const NOW = Date.parse('2026-11-30T02:00:00Z');
  const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) {
    const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
    x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
  await new Promise(r => setTimeout(r, 1500));
  const g = (p, price, hit, push) => ({ p, price, hit, push: !!push });
  const WK = { '2026-11-24': [g(0.66, -110, true), g(0.55, -110, false), g(0.9, -200, null, true), g(0.8, 100, true), g(0.7, -110, false)], '2026-11-26': [g(0.7, -150, true)], '2026-11-28': Array.from({ length: 12 }, (_, i) => g(0.62 + i * 0.01, -115 + i * 5, i % 3 !== 0)) };
  w.__WK = WK; const br = w.eval('pubBookWeek(window.__WK)');
  let B = null; for (const d of Object.keys(WK).sort()) B = bankDay(B, 'X', d, WK[d].map((x, i) => ({ sp: 'nba', game: 'G' + d + i, pick: 'P' + i, price: x.price, p: x.p, hit: x.hit, push: x.push })));
  const bw = +((growth(B, '') - 1) * 100).toFixed(2);
  T(`the phone's book week is the books' own: ${br}% on the phone, ${bw}% in chat/bank-lib.mjs (five picks squeezed into a day's 15%, a push, a 12-pick slate)`, Math.abs(br - bw) < 0.011, `${br} vs ${bw}`);
  T('…a week with no official picks is flat (0%)', w.eval('pubBookWeek({})') === 0);
  /* the rule */
  const gp = (pick, p) => ({ kind: 'game', sp: 'nba', game: 'A@B', pick, price: -110, p, start: '2026-11-30T01:00Z', hit: null });
  const A = { v: 'A', name: 'The Alpha', week: { w: 7, l: 1, u: 2.96, br: 7.17 }, picks: [gp('A1', 0.66), gp('A2', 0.659)] };
  const Cl = { v: 'C', name: 'The Closer-ish', week: { w: 17, l: 13, u: 2.37, br: -4.62 }, picks: [gp('C1', 0.65), gp('C2', 0.649), gp('C3', 0.648)] };
  const Cv = { v: 'V', name: 'The Covers-ish', week: { w: 9, l: 3, u: 0.13, br: 3.14 }, picks: [gp('V1', 0.7)] };
  const sA = cotdScore(A, D), sC = cotdScore(Cl, D), sV = cotdScore(Cv, D);
  T('the score: 20 × (confidence − 50%) + half the book\'s week in % (The Alpha: 20 × 0.1595 + 0.5 × 7.17 = 6.775)', sA && Math.abs(sA.s - (20 * (0.6595 - 0.5) + 0.5 * 7.17)) < 1e-9 && COTD_BW === 0.5, sA && sA.s);
  T('a character up in units but down on its book this week can\'t be it (17-13, +2.37u, book −4.62%)', sC === null);
  T('…the hottest book with real confidence wins the day: The Alpha (6.78) over The Covers-ish (4 + 1.57 = 5.57)', cotdPick({ today: { d: D }, characters: [Cl, Cv, A] }).c.v === 'A' && Math.abs(sV.s - (20 * 0.2 + 0.5 * 3.14)) < 1e-9);
  T('an older page without the book still scores on units', cotdScore({ ...A, week: { w: 7, l: 1, u: 2.96 } }, D).s === 20 * (0.6595 - 0.5) + 2.96);
  T('the week carries the book through (weekOf keeps br)', JSON.stringify(weekOf(A, D)) === JSON.stringify({ w: 7, l: 1, u: 2.96, br: 7.17 }));
  /* the phone names the same one */
  w.__C = [Cl, Cv, A]; const k = w.eval(`cotdOf(window.__C,'${D}',false)`);
  T('the phone names the same one on the same week (The Alpha), and scores the Closer-ish out', k && k.v === 'A' && w.eval('cotdScore(window.__C[0])') === null && Math.abs(w.eval('cotdScore(window.__C[2]).s') - sA.s) < 1e-9, JSON.stringify(k));
  T('every character\'s week on the page carries its book (week.br from pubBookWeek)', /week:\{w:ww,l:wl,u:\+wu\.toFixed\(2\),br:pubBookWeek\(wkB\)\}/.test(fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8')));
  T('the card says it in words: "its D$ book +7.2%"', /its D\$ book <b>\$\{A\.signed\(wk\.br, 1\)\}%/.test(fs.readFileSync(path.join(W, 'desk/cotd.js'), 'utf8')));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 700)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
