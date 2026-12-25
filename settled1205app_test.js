/* v111 · Dec 5, 3:06 PM, Chris (Rooms, Longshot · 10 legs): "Why did the Omaha game kick a false score?! It did go over but the score is
   flawed". Under 149, OMA at LIN, went ✗ on the phone the moment the live total passed 149, but the line under it kept the last publish's
   "OMA 56–51 LIN (live) · total 107 so far" until ESPN called it final (84–71). A founder leg decided while its game is still on now shows
   the live score, the clock and the total; a settled leg never shows a publish line that still reads live.
   No browser: founderLeg, scoreBit and finTail run straight from desk/app.js with the phone's live scores stubbed. */
const fs = require('fs'), path = require('path'), vm = require('vm');
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const src = fs.readFileSync(path.join(__dirname, 'desk/app.js'), 'utf8');
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); if (a < 0 || b < 0) throw new Error('missing ' + from); return src.slice(a, b); };
const code = [cut('const FST =', 'const nmShort'), cut('function founderLeg(l)', 'function founderSum('), cut('const finTail =', 'function qBit('), 'this.founderLeg = founderLeg;'].join('\n');
let LIVE = null;
const ctx = { esc: s => String(s), odds: p => (p > 0 ? '+' + p : '−' + Math.abs(p)), matchup: l => l.game.replace('@', ' at '), whenLabel: () => 'Tonight', legText: l => l.pick,
  nmShort: () => '', qBit: () => '72% live', gl: () => '', liveOf: () => LIVE, parseProp: () => null, fin: Number.isFinite, ab: (sp, x) => x, gcSpan: (sp, lv, cls, html) => `<span class="${cls}">${html}</span>` };
vm.createContext(ctx); vm.runInContext(code, ctx);
const leg = (st, detail) => ({ sp: 'ncaab', game: 'OMA@LIN', pick: 'Under 149', price: -140, st, detail });
const txt = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const OLD = 'OMA 56–51 LIN (live) · total 107 so far';

LIVE = { a: 80, h: 71, state: 'in', detail: '1:12 - 2nd' };
let h = txt(ctx.founderLeg(leg('miss', OLD)));
T('the Omaha leg, missed while the game is on, shows the live score and clock', /LIVE OMA 80–71 LIN · 1:12 - 2nd/.test(h), h);
T('…and the total that sank it', /total 151/.test(h), h);
T('…and never the frozen publish line (56–51, total 107 so far)', !/56–51|107 so far/.test(h), h);
T('it still reads as missed (✗)', /✗/.test(h), h);

LIVE = { a: 84, h: 71, state: 'post', detail: 'Final' };
h = txt(ctx.founderLeg(leg('miss', OLD)));
T('at the final it shows the final, the margin and the total', /Final OMA 84–71 LIN · OMA by 13 · total 155/.test(h) && !/56–51/.test(h), h);

LIVE = null;
h = txt(ctx.founderLeg(leg('miss', OLD)));
T('settled with no score on this phone yet: no live-reading publish line at all', !/56–51|so far|\(live\)/.test(h), h);
h = txt(ctx.founderLeg(leg('miss', 'OMA 84–71 LIN · total 155')));
T('…but a settled publish line that reads final still shows', /OMA 84–71 LIN · total 155/.test(h), h);

LIVE = { a: 40, h: 38, state: 'in', detail: '10:02 - 1st' };
h = txt(ctx.founderLeg(leg('open', OLD)));
T('an open leg mid-game still shows the live score with its live chance', /LIVE OMA 40–38 LIN · 10:02 - 1st · 72% live/.test(h), h);

LIVE = { a: 3, h: 2, state: 'in', detail: '5:00 - 3rd' };
h = txt(ctx.founderLeg({ sp: 'nhl', game: 'CBJ@NSH', pick: 'NSH ML', price: -120, st: 'hit', detail: 'CBJ 1–2 NSH (live)' }));
T('a side leg settled mid-game shows the live score without a total', /LIVE CBJ 3–2 NSH · 5:00 - 3rd/.test(h) && !/total/.test(h) && !/1–2/.test(h), h);

const ix = fs.readFileSync(path.join(__dirname, 'desk/index.html'), 'utf8'), sw = fs.readFileSync(path.join(__dirname, 'desk/sw.js'), 'utf8'), v = (ix.match(/app\.js\?v=(\d+)/) || [])[1];
T('phones load the fix: index and the service worker ask for app.js v111+, new shell cache', +v >= 111 && sw.includes(`'app.js?v=${v}'`) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 115, v);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
