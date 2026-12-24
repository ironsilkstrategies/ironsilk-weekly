/* v3.5.101b · Dec 24, Chris: "Why is there never any games in the this weeks lane leaders". The machine's lane leaders and proven pairs
   (board.bx) lived only in memory: a board built in the first 20 s after the machine opened had none, a failed run cleared the last good
   list, and the board's 5-minute memo kept a leader-less board after the run finished. Now the day's last good list is saved on the phone
   (d4.pubbx) and read back at once, a failed run keeps it, and a new list clears the board memo. pubBxLater on a fake clock and storage. */
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 400))); };
const core = fs.readFileSync(path.join(__dirname, 'desk-core.js'), 'utf8'); const a = core.indexOf("const PUB_BX_KEY="), b = core.indexOf('\nfunction pubBoard0(');
const code = core.slice(a, b); T('the saved list and pubBxLater are where the test expects them', a > 0 && b > a && code.includes('pubBxLater'));
function boot(store, pubBx) { const timers = []; let now = Date.parse('2026-12-24T15:00:00Z');
  const ctx = { localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }, setTimeout: f => timers.push(f), pubBx, console: { warn() {} },
    Date: { now: () => now } };
  const api = new Function(...Object.keys(ctx), 'let PUB_BOARD_MEMO={x:1};' + code + '; return {later:pubBxLater, memo:()=>PUB_BOARD_MEMO, bx:()=>PUB_BX};')(...Object.values(ctx));
  return { ...api, run: () => { while (timers.length) timers.shift()(); }, tick: ms => { now += ms; } }; }
const BX = { pr: [['Judge', 'Scout', 14, 5, 6.2]], wk: { 'nfl|spread|dog': ['Judge', 7, 3, 3.5] }, nm: {} }, D = '2026-12-24';
const store = {}; let m = boot(store, () => BX);
T('a fresh phone: the first board has no list yet', m.later([], D) === null);
m.run(); T('20 s later the list lands, is saved on the phone, and the board memo is cleared so the next board carries it', JSON.stringify(m.later([], D)) === JSON.stringify(BX) && JSON.parse(store['d4.pubbx']).d === D && m.memo() === null);
m = boot(store, () => { throw new Error('boom'); });
T('the machine reopens: the first board already carries today\'s saved list', JSON.stringify(m.later([], D)) === JSON.stringify(BX));
m.tick(31 * 60e3); m.later([], D); m.run();
T('a run that fails keeps the last good list', JSON.stringify(m.later([], D)) === JSON.stringify(BX));
m = boot(store, () => BX); T('a new day never shows yesterday\'s saved list', m.later([], '2026-12-25') === null);
const bad = { 'd4.pubbx': '{not json' }; m = boot(bad, () => BX); T('a broken saved copy is ignored', m.later([], D) === null);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
