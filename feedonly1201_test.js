/* v3.5.51 · Dec 1, Chris ("Yes"): the members' card reached the chat only on the Telegram VIP post or on Re-send, so on a day with
   no VIP post every member (the founder too) saw the free page. Publishing the card now also hands it to the 24/7 worker as a
   card-only post: the feed and the site, nothing to post. The worker then sends the members' card and posts nothing anywhere.
   A real VIP post on the same day keeps its message ids, unlock legs and channels whichever side merges first. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = __dirname;
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 500)}`);
let html = fs.readFileSync(path.join(W, 'nhl.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nhl.html', pretendToBeVisual: true, beforeParse(x) { x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); try { Object.defineProperty(x, 'crypto', { value: require('crypto').webcrypto, configurable: true }); } catch (e) { } x.TextEncoder = TextEncoder; x.TextDecoder = TextDecoder; } }).window;
setTimeout(async () => { try {
  const d = w.eval('today()');
  /* the app: a card-only payload */
  const P = w.eval(`(()=>{const o=tgwPayload({d:'${d}',feedOnly:true});return JSON.parse(JSON.stringify(o));})()`);
  T('app: a card-only hand-off carries the card and the site', P.feedOnly === true && P.d === d && !!P.feed && !!P.site && P.site.path === 'public/picks.json' && P.feedTs > 0 && P.worker === true, JSON.stringify(Object.keys(P)));
  T('…and nothing the worker could post from: no chat, ids, VIP text, legs, unlock legs or "post this"', !('chat' in P) && !('ids' in P) && !('parts' in P) && !('legs' in P) && !('pub' in P) && !('needPost' in P) && !('recapPlan' in P), JSON.stringify(Object.keys(P)));
  /* the app: publishing with no VIP post hands the card over and wakes the worker */
  w.eval(`set('d4.tgworker',true);set(TGP_KEY,{});window.__H=[];window.__RUN=0;tgwHandOff=async p=>{window.__H.push(JSON.parse(JSON.stringify(p)));return{ok:true};};tgwRunNow=async()=>{window.__RUN++;};`);
  await w.eval('deskWorkerSync()');
  const H1 = w.eval('window.__H'); T('app: no VIP post today → the published card is handed over card-only, and the worker is woken', H1.length === 1 && H1[0].feedOnly === true && H1[0].d === d && w.eval('window.__RUN') === 1, JSON.stringify(H1));
  w.eval(`set(TGP_KEY,{'${d}':{d:'${d}',chat:'-100',ids:[5],worker:true,ts:1}});window.__H=[];`);
  await w.eval('deskWorkerSync()');
  const H2 = w.eval('window.__H'); T('app: with today\'s VIP post on the worker, the real post goes over as before', H2.length === 1 && !H2[0].feedOnly && H2[0].chat === '-100' && JSON.stringify(H2[0].ids) === '[5]', JSON.stringify(H2));
  w.eval(`set('d4.tgworker',false);window.__H=[];`); await w.eval('deskWorkerSync()');
  T('app: worker switched off → nothing is handed over', w.eval('window.__H').length === 0);
  /* the merges, the app's and the worker's, both ways */
  const real = { d, chat: '-100', ids: [5, 6], parts: ['a', 'b'], legs: [{ k: 'x' }], postedTs: 100, st: { x: 'W' }, sent: { x: 'W' }, worker: true, pub: { legs: [{ k: 'p' }] }, bc: { pub: '@pub', vipLounge: '-7', pubLounge: '' }, cmd: { c: 1 }, feed: { v: 'old' }, site: { repo: 'r' }, feedTs: 1 };
  const card = { d, feedOnly: true, st: {}, sent: {}, recap: false, worker: true, postedTs: 0, feed: { v: 'new' }, site: { repo: 'r' }, bc: { pub: '@pub', vipLounge: '-7', pubLounge: '' }, feedTs: 2 };
  process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
  for (const k of ['FB_PAGE_ID', 'FB_PAGE_TOKEN', 'IG_USER_ID', 'IG_TOKEN', 'THREADS_TOKEN', 'X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_SECRET']) delete process.env[k];
  const Wk = await import(path.join(W, 'autopilot/worker.mjs'));
  const appMerge = (a, b) => JSON.parse(JSON.stringify(w.eval(`tgwMerge(${JSON.stringify(a)},${JSON.stringify(b)})`)));
  for (const [who, M] of [['app', appMerge], ['worker', (a, b) => Wk.mergeState(a, b)]]) {
    const A = M({ v: 1, posts: { [d]: card } }, { v: 1, posts: { [d]: real } }).posts[d];
    T(`${who}: a newer card-only hand-off over the VIP post keeps its ids, text, legs, unlock legs and commands, and takes the new card`, JSON.stringify(A.ids) === '[5,6]' && A.chat === '-100' && A.legs.length === 1 && A.pub && A.pub.legs[0].k === 'p' && A.cmd && A.cmd.c === 1 && A.feed.v === 'new' && !A.feedOnly && !A.needPost && A.st.x === 'W', JSON.stringify(A));
    const B = M({ v: 1, posts: { [d]: { ...real, feedTs: 3, feed: { v: 'vip' } } } }, { v: 1, posts: { [d]: card } }).posts[d];
    T(`${who}: the VIP post arriving after a card-only one is a VIP post (card-only mark gone, its own card wins)`, !B.feedOnly && JSON.stringify(B.ids) === '[5,6]' && B.chat === '-100' && B.feed.v === 'vip' && B.pub.legs.length === 1, JSON.stringify(B));
    const C = M({ v: 1, posts: { [d]: { ...card, feedTs: 4, feed: { v: 'n2' } } } }, { v: 1, posts: { [d]: card } }).posts[d];
    T(`${who}: two card-only hand-offs stay card-only, the newer card wins`, C.feedOnly === true && C.feed.v === 'n2' && !C.chat && !(C.ids || []).length && !C.needPost, JSON.stringify(C)); }
  /* the worker: a card-only day posts nothing, and the members' card goes out */
  const now = Date.parse(d + 'T22:00:00Z'); const tgCalls = [];
  const feed = { beta: false, today: { d, picks: [{ sp: 'nba', game: 'SA@SAC', pick: 'SA ML', price: -120, start: d + 'T23:30:00Z', unlockAt: Date.parse(d + 'T23:00:00Z') }] }, history: [], record: { w: 1, l: 0, u: 0.5 } };
  const st = { v: 1, posts: { [d]: { ...card, feed, site: { repo: 'ironsilkstrategies/ironsilk-weekly', path: 'public/picks.json', tok: '' } } } };
  const fakeTg = async (m, b) => { tgCalls.push(m); return { ok: true, result: { message_id: 1 } }; };
  const n = await Wk.runOnce(st, d, { tg: fakeTg, now, spot: 'teaser', gradePick: async () => 'W', gradeProp: async () => 'W' });
  T('worker: a card-only day sends nothing to Telegram (no card, no results, no unlocks, no spotlights)', n === 0 && tgCalls.length === 0, JSON.stringify([n, tgCalls]));
  T('worker: no Telegram invite on a card-only day', (await Wk.fbInvite(st, { tg: fakeTg, now, eggDue: () => true })) === 0 && tgCalls.length === 0, JSON.stringify(tgCalls));
  T('worker: a card-only day keeps the relay running no more than a day with nothing on file', Wk.relayPending(st, now) === Wk.relayPending({ v: 1, posts: {} }, now) && Wk.relayPending(st, Date.parse(d + 'T08:00:00Z')) === Wk.relayPending({ v: 1, posts: {} }, Date.parse(d + 'T08:00:00Z')));
  T('worker: the 3 PM "no card handed to me" note still comes on a card-only day', Wk.watchPlan({ ...st, phone: { ts: now } }, Date.parse(d + 'T21:30:00Z')).some(a => a.k === 'nocard'));
  const reqs = []; const fetchM = async (u, o = {}) => { reqs.push({ u: String(u), m: o.method || 'GET' }); return { ok: true, status: 200, json: async () => ({ sha: 'abc' }), text: async () => '' }; };
  await Wk.publishPublic(st, { fetch: fetchM, now, pushCode: 'c'.repeat(24), tg: fakeTg });
  T('worker: the card-only post sends the members\' card to the chat', reqs.some(r => /\/acct\/card\/put$/.test(r.u) && r.m === 'POST'), JSON.stringify(reqs.map(r => r.m + ' ' + r.u)));
  T('…and nothing reaches Telegram', !reqs.some(r => /api\.telegram\.org/.test(r.u)) && tgCalls.length === 0, JSON.stringify(reqs.map(r => r.u)));
  /* the build */
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8'), mn = fs.readFileSync(path.join(W, 'min/desk-core.js'), 'utf8'), ms = fs.readFileSync(path.join(W, 'min/shared.js'), 'utf8');
  T('build: machine 3.5.51 or later, and the minified files carry the change', (m => m && +m[1] >= 51)(sh.match(/DESK_VER='3\.5\.(\d+)'/)) && /feedOnly/.test(mn) && /feedOnly/.test(ms));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 600)); }
const f = out.filter(x => x.startsWith('FAIL')).length; console.log(out.join('\n')); console.log(`${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0); }, 2500);
