/* v95 · Nov 29, Chris: "create a feature for paid subscriptions that let you give a character D$1000 and you get to watch his bankroll and
   how he spends it per day so you can tail characters that way as well". The Back a Character room (desk/bank.js, lazy): every character's
   book (bankroll, line, today's stakes); a free account watches with today's picks sealed; a member opens them, backs a character with
   D$1,000, watches its value and pulls out when nothing is on the table. A character's profile links straight to its book. Real browser,
   the repo's files, no network. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-12-01T20:00:00Z'), D = '2026-12-01', iso = t => new Date(t).toISOString().slice(0, 16) + 'Z', h = n => AT + n * 36e5;
const chars = [
  { v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524', title: 'The Gavel', record: { w: 79, l: 54, u: -17.06 }, props: { w: 0, l: 0 }, recent: [], lanes: [], picks: [] },
  { v: 'H_L2e1', name: 'The Grinder', chip: '⚙️ GRINDER', color: '#c0b2ab', title: 'The Steady Hand', record: { w: 6, l: 1, u: 2.61 }, props: { w: 0, l: 0 }, recent: [], lanes: [],
    kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8', born: '2026-11-19', st: 'rookie', g: '⚙️', t: '⚓' }, picks: [] }];
const feed = { v: 4, beta: false, brand: 'TheDesk', generated: AT - 20 * 60e3, record: { w: 61, l: 45, pu: 0, u: 1.65, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: D, lockedAt: h(-6), unlockMin: 30, props: [], picks: [] }, characters: chars, founder: { tix: [] } };
const days = (from, closes) => closes.map((c, i) => ({ d: `2026-11-${String(from + i).padStart(2, '0')}`, open: i ? closes[i - 1] : 1000, close: c, n: 2, w: 1, l: 1 }));
const bet = (pick, price, stake, start, o = {}) => ({ sp: 'ncaab', game: 'USF@SLU', pick, price, p: 0.66, start: iso(start), stake, res: null, pnl: 0, ...o });
function bankOf(member, mine) {
  const seal = y => member || y.res || Date.parse(y.start) <= AT ? y : { sp: y.sp, start: y.start, stake: y.stake, res: null, pnl: 0, sealed: 1 };
  const J = { v: 'Judge', name: 'The Judge', from: '2026-11-24', bal: 980, ret: -2, days: [...days(24, [1010, 995, 1003, 990, 1002, 980]), { d: D, open: 980, close: 980, n: 2, w: 0, l: 0 }],
    today: { d: D, open: 980, close: 980, bets: [bet('SLU ML', -210, 49, h(3)), bet('UNH ML', -185, 39, h(4), { game: 'UNH@HC' })].map(seal) } };
  const G = { v: 'H_L2e1', name: 'The Grinder', from: '2026-11-25', bal: 1045, ret: 4.5, days: days(25, [1012, 1030, 1021, 1045]), today: null };
  return { d: D, member, amt: 1000, wallet: member ? 1500 : 1000, chars: [J, G], mine };
}
async function visit(b, who, hits, start = '#bank') {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.setFixedTime(new Date(AT));
  await p.addInitScript(s => { try { localStorage.setItem('tdp.guide', JSON.stringify({ at: Date.now(), n: 2 })); localStorage.setItem('tdp.intro', '1'); if (s) localStorage.setItem('tdp.acct', JSON.stringify({ name: s, token: 'tok-' + s })); } catch (e) { } }, who);
  let mine = [];
  await p.route('**/*', async r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') { const H = { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body = JSON.parse(r.request().postData() || '{}'), member = body.token === 'tok-Member';
      if (u.pathname === '/acct/bank') { hits.push('bank'); return r.fulfill({ status: body.token ? 200 : 401, headers: H, body: JSON.stringify(bankOf(member, mine)) }); }
      if (u.pathname === '/acct/bank/back') { hits.push({ back: body.v }); if (!member) return r.fulfill({ status: 403, headers: H, body: '{"error":"Backing a character is for members"}' });
        mine = [{ v: body.v, amt: 1000, d0: D, at: AT, value: 1000, started: true, onTable: true }]; return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, v: body.v, d0: D, wallet: 500 }) }); }
      if (u.pathname === '/acct/bank/pull') { hits.push({ pull: body.v }); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ok: true, value: 1000 }) }); }
      if (u.pathname === '/acct/me') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ name: who, member, tickets: [], dd: 0 }) });
      return r.fulfill({ status: 404, headers: H, body: '{}' }); }
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + start, { waitUntil: 'load' }); await p.waitForSelector('#v-today .title, #v-bank .title, #v-cast .title', { timeout: 8000 }); await p.waitForTimeout(1200);
  return { p, ctx, errs };
}
const room = p => p.evaluate(() => { const el = document.querySelector('#v-bank'); return el && !el.hidden ? { t: el.innerText.replace(/\s+/g, ' '), title: (el.querySelector('.title') || {}).textContent || '', rows: [...el.querySelectorAll('.bk-row')].map(r => ({ name: r.querySelector('.bk-n b').textContent, bal: r.querySelector('.bk-b b').textContent, ret: r.querySelector('.bk-b small').textContent, line: !!r.querySelector('svg.bk-sp polyline'), chip: !!r.querySelector('svg.ins-chip'), on: r.classList.contains('on') })),
  open: (() => { const o = el.querySelector('.bk-row.on'); return o ? { t: o.innerText.replace(/\s+/g, ' '), locks: o.querySelectorAll('.mk.h').length, legs: o.querySelectorAll('.leg').length, back: !!o.querySelector('[data-act="bankback"]'), tail: !!o.querySelector('[data-act="banktail"]') } : null; })(),
  mine: [...el.querySelectorAll('.bk-card')].map(c => ({ t: c.innerText.replace(/\s+/g, ' '), pull: (c.querySelector('[data-act="bankpull"]') || {}).disabled })), gate: !!el.querySelector('.bk-gate'), doc: document.title } : null; });
(async () => {
  const b = await pw.chromium.launch();
  try {
    /* 1 · signed out: what it is, and a way in */
    let hits = []; let v = await visit(b, '', hits, '#today');
    await v.p.click('.rooms-btn'); await v.p.waitForSelector('.rm-grid', { timeout: 5000 });
    const tile = await v.p.evaluate(() => { const t = document.querySelector('.rm-grid [data-go="bank"]'); return t ? t.innerText.replace(/\s+/g, ' ') : ''; });
    T('Rooms lists "Back a Character: give one D$1,000 and watch its bankroll", with its own icon', /Back a Character/.test(tile) && /D\$1,000/.test(tile) && await v.p.evaluate(() => !!document.querySelector('.rm-grid [data-go="bank"] .rm-ic svg ellipse')), tile);
    await v.p.click('.rm-grid [data-go="bank"]'); await v.p.waitForTimeout(900);
    let R = await room(v.p);
    T('signed out, the room says what it is (5% a bet at most, 15% a day, graded at the final) and asks to sign in; no books, no call', R && /Back a Character/i.test(R.title) && /at most 5% a bet and 15% a day/.test(R.t) && R.gate && /Sign in/.test(R.t) && !R.rows.length && !hits.includes('bank') && /D\$ never cash out/.test(R.t) && R.doc === 'Back a Character — TheDesk', R && R.t);
    T('no errors on the page', !v.errs.length, v.errs.join(' | ')); await v.ctx.close();
    /* 2 · a free account watches; today's picks are sealed */
    hits = []; v = await visit(b, 'Fan', hits); R = await room(v.p);
    T('a free account sees every book, best return first: The Grinder D$1,045 +4.5%, The Judge D$980 −2.0%, each with its chip and its line', R && R.rows.length === 2 && R.rows[0].name === 'The Grinder' && R.rows[0].bal === 'D$1,045' && R.rows[0].ret === '+4.5%' && R.rows[1].name === 'The Judge' && R.rows[1].bal === 'D$980' && R.rows[1].ret === '−2.0%' && R.rows.every(x => x.line && x.chip), JSON.stringify(R && R.rows));
    T('…today at a glance: "2 bets today, D$88 on the table" / "No bets today"', R && /2 bets today, D\$88 on the table/.test(R.t) && /No bets today/.test(R.t), R && R.t);
    T('…and backing is for members ("See the plans")', R && R.gate && /Backing is for members/.test(R.t) && /See the plans/.test(R.t));
    await v.p.click('#v-bank .bk-row:nth-child(2) .bk-top'); await v.p.waitForTimeout(300); R = await room(v.p);
    T('opening the Judge: its bets with their stakes, sealed until their games (🔒, no pick named), no Back button', R && R.open && R.open.legs === 2 && R.open.locks === 2 && /Sealed pick/.test(R.open.t) && !/SLU ML|UNH ML/.test(R.open.t) && /D\$49/.test(R.open.t) && !R.open.back && !R.open.tail, R && JSON.stringify(R.open));
    T('…and its last days, newest first', R && /Opened Tue, Nov 24 with D\$1,000/.test(R.open.t) && /Last days: Tue, Dec 1 2 open · Sun, Nov 29 1–1 \(−D\$22\)/.test(R.open.t), R && R.open && R.open.t);
    T('no errors on the page', !v.errs.length, v.errs.join(' | ')); await v.ctx.close();
    /* 3 · a member: the picks open, back it, watch it, pull out */
    hits = []; v = await visit(b, 'Member', hits); R = await room(v.p);
    T('a member sees no gate', R && !R.gate);
    await v.p.click('#v-bank .bk-row:nth-child(2) .bk-top'); await v.p.waitForTimeout(300); R = await room(v.p);
    T('a member opening the Judge sees its picks the moment it bets them: SLU ML −210 for D$49, UNH ML −185 for D$39', R && R.open && /SLU ML −210/.test(R.open.t) && /UNH ML −185/.test(R.open.t) && R.open.locks === 0 && /66% sure/.test(R.open.t), R && R.open && R.open.t);
    T('…and can tail or back it ("📋 Copy today’s bets", "Back it with D$1,000")', R && R.open.back && R.open.tail);
    await v.p.click('#v-bank [data-act="bankback"]'); await v.p.waitForTimeout(900); R = await room(v.p);
    T('"Back it with D$1,000" backs the Judge: "Your backing" shows it at D$1,000, and it can\'t be pulled while its bets are on the table', hits.some(x => x && x.back === 'Judge') && R && R.mine.length === 1 && /The Judge/i.test(R.mine[0].t) && /D\$1,000/.test(R.mine[0].t) && R.mine[0].pull === true && /You’re backing it/.test(R.open.t), JSON.stringify(R && R.mine) + ' ' + (R && R.open && R.open.t));
    T('no errors on the page', !v.errs.length, v.errs.join(' | '));
    await v.p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'bank-room.png'), fullPage: true });
    await v.ctx.close();
    /* 4 · from a character's profile straight to its book */
    hits = []; v = await visit(b, 'Member', hits, '#cast');
    await v.p.evaluate(() => { const c = document.querySelector('#v-cast .castcard[data-v="Judge"]'); if (c) c.click(); }); await v.p.waitForSelector('#v-cast .profile', { timeout: 5000 });
    const go = await v.p.evaluate(() => (document.querySelector('#v-cast .profile [data-act="bankgo"]') || {}).textContent || '');
    T('a character\'s profile has "Back it with D$1,000"', go === 'Back it with D$1,000', go);
    await v.p.click('#v-cast .profile [data-act="bankgo"]'); await v.p.waitForTimeout(1200); R = await room(v.p);
    T('…which opens its book in the room', R && R.open && R.rows.find(x => x.on) && R.rows.find(x => x.on).name === 'The Judge' && await v.p.evaluate(() => location.hash === '#bank'), R && JSON.stringify(R.rows));
    T('no errors on the page', !v.errs.length, v.errs.join(' | ')); await v.ctx.close();
  } catch (e) { T('harness', false, e.stack); }
  await b.close(); console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0);
})();
