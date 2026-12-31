/* Dec 31 · THE PAUSE (Chris, 1:25 AM: "Those plus live picks"): the robots grade everything and post nothing; what the public page and the
   app's server hold carries no pick that isn't graded; switching back on never sends what the pause skipped. */
import { readFileSync } from 'node:fs';
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
for (const k of ['FB_PAGE_ID', 'FB_PAGE_TOKEN', 'IG_USER_ID', 'IG_TOKEN', 'THREADS_TOKEN', 'X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_SECRET', 'CHAT_ADMIN_CODE', 'REELS']) delete process.env[k];
const Wk = await import('./autopilot/worker.mjs'), Pa = await import('./autopilot/pause.mjs');
let bad = 0; const T = (n, ok, d) => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + JSON.stringify(d).slice(0, 400)}`); };
const now = Date.parse('2026-12-31T23:00:00Z'), d = '2026-12-31', y = '2026-12-30', iso = m => new Date(now + m * 60e3).toISOString();
const post = (day, legs, extra) => ({ d: day, chat: '-100', ids: [1], parts: ['x'], worker: true, postedTs: now, legs, st: {}, sent: { '~wk': 1 }, bc: { pub: '@p', vipLounge: '-7', pubLounge: '-8' }, recapPlan: { parlays: [], chars: [] }, ...extra });
const mk = () => ({ v: 1, posts: {
  [y]: post(y, [{ k: 'a', sp: 'nba', game: 'A@B', label: 'A ML', kind: 'Best 3' }], { pub: { day: 'Wed', legs: [{ k: 'a', kind: 'Best 3', label: 'A ML', start: iso(-1400), unlockAt: now - 1430 * 60e3 }] } }),
  [d]: post(d, [{ k: 'w', sp: 'nba', game: 'C@D', label: 'C ML', kind: 'Best 3' }, { k: 'n', sp: 'nba', game: 'E@F', label: 'E ML', kind: 'Best 3' }],
    { needPost: true, ids: [], pub: { day: 'Thu', legs: [{ k: 'w', kind: 'Best 3', label: 'C ML', start: iso(-200), unlockAt: now - 230 * 60e3 }, { k: 'n', kind: 'Best 3', label: 'E ML', start: iso(20), unlockAt: now - 10 * 60e3 }] } }) } });
const grade = async l => ({ a: 'W', w: 'L' })[l.k] || null, sent = [], tg = async (m, p) => { sent.push([m, p]); return { result: { message_id: 9 } }; };
/* the control: without the pause this very state posts */
{ const s = mk(); sent.length = 0; await Wk.runOnce(s, d, { tg, now, gradePick: grade, gradeProp: async () => null, findEvent: async () => null }); T('control: a normal pass on this state sends messages', sent.length > 3, sent.length); }
const s = mk(); sent.length = 0; const n = await Wk.runHeld(s, d, { tg, now, gradePick: grade, gradeProp: async () => null });
T('a paused pass sends nothing at all', sent.length === 0, sent); T('…and still grades both finished picks', s.posts[y].st.a === 'W' && s.posts[d].st.w === 'L' && n > 0, s.posts);
T('yesterday closes quietly; today stays open for the game still to come', s.posts[y].recap === true && !s.posts[d].recap && !s.posts[d].st.n);
T('a second paused pass has nothing new to save', (await Wk.runHeld(s, d, { tg, now, gradePick: grade, gradeProp: async () => null })) === 0);
/* switched back on: nothing the pause skipped goes out */
sent.length = 0; await Wk.runOnce(s, d, { tg, now: now + 3600e3, gradePick: grade, gradeProp: async () => null, findEvent: async () => null });
T('switching back on sends no old card, unlock, result, cash or recap', sent.filter(x => /^send/.test(x[0])).length === 0, sent.map(x => [x[0], String(x[1].text).slice(0, 60)]));
/* the public page */
const g = { sp: 'nba', game: 'C@D', pick: 'C ML', price: -110, start: iso(-200), hit: true }, live = { sp: 'nba', game: 'G@H', pick: 'G ML', price: -110, start: iso(-20) }, next = { sp: 'nba', game: 'E@F', pick: 'E ML', price: 120, start: iso(20) }, later = { sp: 'nhl', hidden: true, start: iso(300), unlockAt: now + 270 * 60e3 };
const feed = { v: 1, beta: false, record: { w: 95, l: 70, pu: 1, u: -0.69 }, history: [{ d: y, picks: [{ pick: 'A ML', hit: true }] }], today: { d, lockedAt: now - 9e6, picks: [g, live, next, later], props: [{ sp: 'nba', player: 'X', stat: 'PTS', thr: 20, team: 'G' }], allStarted: false },
  parlay: { legs: [g, next] }, board: { games: [{ sp: 'nba', game: 'E@F' }] }, founder: { tix: [{ id: 1 }] }, vip: { x: 1 }, props: { x: 1 }, surgical: { ok: true, legs: [{ ...next, v: 'q' }] }, draft: { picks: [{ ...next, name: 'n' }] },
  characters: [{ v: 'q', name: 'Q', w: 4, l: 2, picks: [g, live, next], top5: [next], cosign: [g], sgp: { sp: 'nba', legs: [next] }, teams: [] }] };
const H = Pa.heldView(Wk.publicView(feed, {}, now), now), txt = JSON.stringify(H);
T('the page keeps the graded pick, the record and the history', H.today.picks.length === 1 && H.today.picks[0].hit === true && H.record.w === 95 && H.history.length === 1 && H.characters[0].w === 4, H.today);
T('…and not one pick that isn\'t graded, sealed or open, anywhere on it', !/E ML|G ML|"hidden"/.test(txt) && !H.board && !H.founder && !H.vip && !H.surgical && !H.draft && !H.parlay && H.paused === true, txt);
T('the members\' form of the page is held the same way', !/E ML|G ML/.test(JSON.stringify(Pa.heldView(Wk.publicView(feed, {}, now, true), now))));
{ const old = { ...feed, subscribe: 'https://x', plans: [{ id: 'month' }], today: { ...feed.today, d: y }, characters: [{ v: 'q', name: 'Q', picks: [{ sp: 'nba', game: 'A@B', pick: 'A ML', start: iso(-1400), hit: null }, { kind: 'prop', sp: 'nba', pick: 'X 20+ PTS', hit: null }, next] }] }, O = Pa.heldView(Wk.publicView(old, {}, now), now);
  T('last night\'s calls stay on the characters\' pages, graded on the page or not', O.characters[0].picks.length === 1 && O.characters[0].picks[0].pick === 'A ML' && !/E ML/.test(JSON.stringify(O)), O.characters[0].picks); T('no store link, plan or price rides on the page', !O.subscribe && !O.plans && !O.price); }
/* what leaves the robot when it publishes */
{ const calls = [], F = async (u, o) => { calls.push([String(u), o && o.method, o && o.body]); return { ok: true, status: 200, json: async () => ({ days: [] }), text: async () => '{}' }; };
  const st = { posts: { [d]: { d, feed, site: { repo: 'o/site', tok: 'x', path: 'public/picks.json' }, st: {}, sent: {}, pub: { legs: [] } } } };
  await Wk.publishPublic(st, { hold: true, now, fetch: F, pushCode: 'code' }); const puts = calls.filter(c => c[2]);
  T('paused, no members\' card, book or Character of the Day goes to the app\'s server', puts.length > 0 && !calls.some(c => /acct\/(card|bank|cotd)/.test(c[0])), calls.map(c => c[0]));
  const page = puts.find(c => /picks\.json/.test(c[0])), body = page ? Buffer.from(JSON.parse(page[2]).content, 'base64').toString() : ''; T('…and the page it writes has no live pick', body && !/E ML|G ML/.test(body), body.slice(0, 200));
  T('…nor the pulse the alerts read', !puts.some(c => /pulse/.test(c[0]) && /E ML|G ML|sealed/.test(c[2]))); }
/* the bot in the lounge */
{ const ask = async text => { const o = []; const t = async (m, p) => { o.push([m, p]); if (m === 'getUpdates') return { result: [{ update_id: 5, message: { message_id: 3, text, chat: { id: -7, type: 'supergroup' }, from: { id: 1, first_name: 'A' } } }] }; if (m === 'getMe') return { result: { username: 'bot' } }; return { result: { message_id: 1, status: 'member' } }; };
    const x = mk(); x.posts[d].cmd = { r: { best: 'E ML -110', help: 'HELP LIST' }, menu: [] }; await Wk.runCommands(x, { tg: t, now, hold: true }); return o.filter(z => z[0] === 'sendMessage').map(z => z[1].text).join('|'); };
  const b = await ask('/best'), l = await ask('/live'), nx = await ask('/next'), r = await ask('/rules');
  T('/best, /live and /next point to the app and show no pick, with no word about a pause', [b, l, nx].every(q => /in the app/.test(q) && !/paused|E ML|C ML/.test(q)), [b, l, nx]); T('/rules still answers', /rules/i.test(r) && !/paused/.test(r), r); }
T('no night posts keep the relay up while paused', !Wk.relayPending({ posts: {} }, Date.parse('2026-12-31T06:30:00Z'), 'off', true) && Wk.relayPending({ posts: {} }, Date.parse('2026-12-31T06:30:00Z'), 'off', false));
/* the whole robot, start to finish, paused: a night with both games final, against a pretend GitHub, ESPN and Telegram */
{ const { spawnSync } = await import('node:child_process'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'), W = path.dirname(new URL(import.meta.url).pathname);
  const day = Wk.chicagoDay(Date.now()), KEY = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
  const card = { v: 1, lastRun: Date.now() - 6e5, runs: 7, pubSig: {}, posts: { [day]: { d: day, chat: '-100', ids: [11], parts: ['Card ⟦m:a⟧ ⟦m:b⟧'], legs: [{ k: 'a', sp: 'nhl', game: 'COL@BOS', pick: 'COL ML', label: 'COL ML', kind: 'ML' }, { k: 'b', sp: 'nhl', game: 'NYR@PIT', pick: 'Over 6.5', label: 'NYR/PIT Over 6.5', kind: 'Total' }],
    recapPlan: { day, best: [{ k: 'a', price: -120 }, { k: 'b', price: -110 }] }, postedTs: Date.now() - 36e5, st: {}, sent: {}, recap: false, worker: true } } };
  const go = extra => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pause-')); fs.writeFileSync(path.join(dir, 'init.json'), JSON.stringify(card));
    const r = spawnSync(process.execPath, ['-r', path.join(W, 'relayloop_mock.cjs'), path.join(W, 'autopilot/worker.mjs')], { env: { PATH: process.env.PATH, AUTOPILOT_KEY: KEY, TG_BOT_TOKEN: 't', GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'g', GITHUB_EVENT_NAME: 'schedule', STATE_REPO: 's/site', RELAY_BUDGET_MS: '1300', RELAY_STEP_MS: '110', RELAY_MARGIN_MS: '40', LOUNGE: 'off', POST_VIDEO_LOOK: 'classic', MOCK_FINAL_FROM: 'COL@BOS:1,NYR@PIT:1', MOCK_DIR: dir, ...extra }, encoding: 'utf8', timeout: 30000 });
    let o = null; try { o = JSON.parse(fs.readFileSync(path.join(dir, 'out.json'), 'utf8')); } catch (e) { } fs.rmSync(dir, { recursive: true, force: true }); return { code: r.status, o, log: (r.stdout || '') + (r.stderr || '') }; };
  const posts = o => ((o && o.tg) || []).filter(x => /^(send|edit|forward|copy)/.test(x.meth)); const on = go({}), off = go({ DESK_PAUSE: 'off', REELS: 'off' });
  T('the whole robot, paused: it runs clean and sends nothing', on.code === 0 && on.o && posts(on.o).length === 0, on.log.slice(-400)); T('…and both results are graded and saved', on.o && on.o.final.posts[day].st.a === 'W' && !!on.o.final.posts[day].st.b && on.o.final.posts[day].recap === true, on.o && on.o.final.posts[day]);
  T('control: the same robot with the switch off does post', off.o && posts(off.o).length > 0, off.log.slice(-300)); }
/* every robot that posts or makes a post looks at the switch, and the app and the machine carry the same one */
const src = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
for (const f of ['autopilot/reads-run.mjs', 'autopilot/video.mjs', 'autopilot/postnow.mjs']) T(f + ' stops at the switch', /if \(PAUSED\)/.test(src(f)));
{ const W = src('autopilot/worker.mjs'), main = W.slice(W.indexOf("/* ── main ── */")), i = main.indexOf('if (!PAUSED) {'), k = main.indexOf('runProofPass'); for (const fn of ['loungeWatch', 'fbInvite', 'runMegaphone', 'runReels', 'runDebate', 'runWeekly', 'runFree3', 'runFamily', 'runGamePages']) { const at = main.indexOf(fn + '('); T(fn + ' sits out', at > i && at < k); } T('runRecruitShout sits out', /if \(!PAUSED\) try \{ acted \+= await runRecruitShout/.test(main)); }
console.log(bad ? `\n${bad} FAILED` : '\nall pass'); process.exit(bad ? 1 : 0);
