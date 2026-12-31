/* machine v3.5.95 / app v133 · THE SHADOW TRACKERS ON THE PUBLIC APP (desk-shpub.js, desk/shadow.js). Dec 22, Chris: "I don't see the
   power tier tally on the public app… do what you need to do to incorporate what needs to go on the public app". Plain Node (vm), no jsdom.
   Everyone gets the three forward records; members get tonight's Power tier games on the board; a prop carries its Context tag only
   while it's open; nothing here is a pick and nothing changes the card. */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const T = (n, ok, d) => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${!ok && d != null ? '  — ' + String(d).slice(0, 500) : ''}`); };
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
const rd = f => fs.readFileSync(path.join(W, f), 'utf8');

/* ── the machine side ── */
const store = {
  'd4.mkc': { from: '2026-12-23', days: {
    '2026-12-23': { d: '2026-12-23', picks: [{ d: '2026-12-23', sp: 'nba', game: 'BOS@NYK', m: 'spread', side: 'home', line: -3.5, price: -110, cf: 0.66, mv: 2, who: ['Sim'], hit: true },
      { d: '2026-12-23', sp: 'nhl', game: 'TOR@MTL', m: 'total', side: 'over', line: 6.5, price: 105, cf: 0.63, mv: 1.4, who: ['Coach'], hit: false }] },
    '2026-12-24': { d: '2026-12-24', picks: [{ d: '2026-12-24', sp: 'nba', game: 'LAL@GSW', m: 'ml', side: 'away', line: null, price: 120, cf: 0.64, mv: 3, who: ['Judge'], hit: null }] },
    '2026-12-20': { d: '2026-12-20', picks: [{ d: '2026-12-20', sp: 'nba', game: 'X@Y', m: 'ml', side: 'home', price: -150, hit: true }] } } },
  'd4.best5log': { '2026-12-23': { picks: [{ main: true, price: -110, hit: false }, { main: true, price: -120, hit: true }] } },
  'd4.ptier': { from: '2026-12-23', games: {
    a: { d: '2026-12-23', sp: 'nba', game: 'WAS@BOS', ra: 28, rh: 2, top: 'home', src: 'live', g: 1, mlHit: true, mlPx: -400, ovRes: 'w', ovPx: -110, ml: -400 },
    b: { d: '2026-12-24', sp: 'nhl', game: 'WPG@SJ', ra: 3, rh: 31, top: 'away', src: 'live', ml: -180, ov: { line: 6, price: -110 } },
    c: { d: '2026-12-24', sp: 'nfl', game: 'KC@LV', ra: 1, rh: 30, top: 'away', src: 'live', ml: -500 } } },
  'd4.ctx': { from: '2026-12-23', days: {
    '2026-12-23': { rows: { r1: { tags: ['dog'], hit: true, ps: [0.8] }, r2: { tags: [], hit: false, ps: [0.7] }, r3: { tags: ['mate'], hit: true, ps: [0.78, 0.8] } } },
    '2026-12-24': { rows: { 'nba|lebronjames|pts|25.5|over': { tags: ['mate'], ps: [0.8] }, 'ncaab|joesmith|pts|14.5|over': { tags: ['dog'], ps: [0.82] } } } } }
};
const FEED = (full, member) => {
  const F = { v: 4, today: { d: '2026-12-24', picks: [], props: [{ hidden: true, sp: 'nba', start: '', unlockAt: null },
    { sp: 'nba', player: 'LeBron James', team: 'LAL', k: 'pts', thr: 25.5, side: 'over', label: 'LeBron James over 25.5 points', p: 0.8 },
    { sp: 'nba', player: 'Nobody Tagged', team: 'LAL', k: 'reb', thr: 6.5, side: 'over', label: 'x', p: 0.7 }] } };
  if (full || member) { F.board = { d: '2026-12-24', games: [{ sp: 'nhl', game: 'WPG@SJ' }] }; F.props = { props: [{ sp: 'ncaab', player: 'Joe Smith', team: 'DUKE', k: 'pts', thr: 14.5, side: 'over' }] }; }
  return F; };
const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, setInterval,
  window: { __NO_GATE__: 1 }, today: () => '2026-12-24', get: (k, d) => k in store ? JSON.parse(JSON.stringify(store[k])) : d, set: (k, v) => { store[k] = v; },
  roGet: (k, d) => k in store ? JSON.parse(JSON.stringify(store[k])) : d, __FEED: FEED };
vm.createContext(ctx);
vm.runInContext('function publicFeedCore(full,member){return __FEED(full,member);} function pubSig(F){return "base";}', ctx);
for (const f of ['desk-mkc.js', 'desk-ptier.js', 'desk-ctx.js', 'desk-shpub.js']) vm.runInContext(rd(f), ctx, { filename: f });
const J = s => JSON.parse(JSON.stringify(vm.runInContext(s, ctx)));
const P = J('publicFeedCore(false)'), M = J('publicFeedCore(true,true)');
T('the public page carries the shadow records', P.shadow && P.shadow.mkc && P.shadow.ptr && P.shadow.cch, JSON.stringify(P.shadow));
T('…and no board, so no tonight list (the public page never gets one)', !P.board);
const K = P.shadow.mkc;
T('Market check: the forward record only (Dec 20 is before its first day): 1-1', K.n === 2 && K.w === 1 && K.l === 1 && K.from === '2026-12-23', JSON.stringify(K));
T('…its units at the price: +0.91 - 1 = -0.09u, and the average chance needed', K.u === -0.09 && K.need > 0.5 && K.need < 0.52, JSON.stringify(K));
T('…the live Best 3 on the same days beside it: 1-1', K.live && K.live.w === 1 && K.live.l === 1, JSON.stringify(K.live));
T('…its last graded day is Dec 23 (Dec 24 is still open), already over', K.last && K.last.d === '2026-12-23' && K.last.picks.length === 2 && K.last.picks.every(x => x.hit != null), JSON.stringify(K.last));
T('…judged at 40, read at 62%+', K.judge === 40 && K.floor === 0.62);
const R = P.shadow.ptr;
T('Power tier tally: top team ML 1-0, over 1-0, judged at 100, two games still open', R.ml.w === 1 && R.ml.l === 0 && R.ov.w === 1 && R.judge === 100 && R.open === 2, JSON.stringify(R));
T('…its latest graded games are past games only, with ranks and results, no price', R.recent.length === 1 && R.recent[0].game === 'WAS@BOS' && R.recent[0].ml === true && !('mlPx' in R.recent[0]), JSON.stringify(R.recent));
const C = P.shadow.cch;
T('Context check: a record per tag against the model (dog 1-0 vs 80%, mate 1-0, untagged 0-1)', C.tags.dog.n === 1 && C.tags.dog.w === 1 && C.tags.dog.pm === 0.8 && C.tags.mate.n === 1 && C.tags.none.n === 1 && C.tags.none.w === 0 && C.judge === 60, JSON.stringify(C.tags));
T('…in public words, not the machine\'s skip / caution / boost', !/skip|caution|boost/i.test(JSON.stringify(C)) && C.tags.blowout.lab === 'NBA starter, 13+ point line');
T('the members\' board gets tonight\'s tier games: ranks and the top team, no price, no side', M.board.pt.length === 2 && M.board.pt.every(x => !('ml' in x) && !('ov' in x) && x.top) && M.board.pt.find(x => x.game === 'KC@LV').ra === 1, JSON.stringify(M.board.pt));
T('…and the board\'s games stay as the machine built them', M.board.games.length === 1 && M.board.games[0].game === 'WPG@SJ');
const TP = P.today.props;
T('an open prop the Context check tagged carries its tag in plain words', TP[1].cx === 'Context: NBA teammate (top 3 in minutes) out', JSON.stringify(TP[1]));
T('…a sealed prop carries nothing (no player, so nothing to match)', TP[0].hidden && !('cx' in TP[0]) && !('player' in TP[0]));
T('…an untagged prop carries no tag', !('cx' in TP[2]));
T('the members\' prop board is tagged the same way', M.props.props[0].cx === 'Context: College player on a big underdog', JSON.stringify(M.props.props));
{ const src = vm.runInContext('__FEED(false)', ctx); vm.runInContext('shpDecorate', ctx)(src);
  T('decorating copies the props: the machine\'s own objects are never written to', src.today !== undefined && vm.runInContext('(()=>{const F=__FEED(false);const t=F.today;shpDecorate(F);return t.props.every(p=>!("cx" in p));})()', ctx)); }
{ const s1 = vm.runInContext('pubSig(publicFeedCore(false))', ctx);
  T('pubSig follows the shadow records', /^base\|/.test(s1), s1);
  store['d4.ptier'].games.a2 = { d: '2026-12-23', sp: 'nfl', game: 'NYJ@BUF', ra: 25, rh: 4, top: 'home', src: 'hist', g: 1, mlHit: false, mlPx: -300, ovRes: 'l', ovPx: -110 };
  const s2 = vm.runInContext('pubSig(publicFeedCore(false))', ctx);
  T('…so a newly graded game republishes the page', s1 !== s2);
  T('…and holds still when nothing changed (no publish loop)', vm.runInContext('pubSig(publicFeedCore(false))', ctx) === s2); }
{ const c2 = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, window: { __NO_GATE__: 1 }, today: () => '2026-12-24', get: (k, d) => d, set: () => { }, roGet: (k, d) => d }; vm.createContext(c2); vm.runInContext('function publicFeedCore(){return {today:{d:"2026-12-24",props:[]}};} function pubSig(){return "b";}', c2); vm.runInContext(rd('desk-shpub.js'), c2);
  const F = JSON.parse(JSON.stringify(vm.runInContext('publicFeedCore(false)', c2)));
  T('a machine without the three trackers loaded still publishes (each block null, never an error)', F.shadow && F.shadow.mkc === null && F.shadow.ptr === null && F.shadow.cch === null, JSON.stringify(F.shadow)); }

/* ── the worker's public view: the board is dropped and a sealed prop loses its tag ── */
try {
  const { publicView } = await import(path.join(W, 'autopilot/worker.mjs'));
  const later = new Date(Date.now() + 5 * 36e5).toISOString();
  const feed = { beta: true, betaSig: 'x', board: { games: [], pt: [{ sp: 'nhl', game: 'WPG@SJ', ra: 3, rh: 31, top: 'away' }] }, shadow: P.shadow,
    today: { d: '2026-12-24', picks: [], props: [{ sp: 'nba', player: 'LeBron James', label: 'x', start: later, unlockAt: Date.parse(later) - 30 * 60e3, cx: 'Context: NBA teammate (top 3 in minutes) out' }] }, history: [], record: { w: 0, l: 0 } };
  const V = publicView({ ...feed, beta: true }, {}, Date.now(), false);
  const pub = publicView({ ...JSON.parse(JSON.stringify(feed)), beta: false }, {}, Date.now(), false);
  T('the public page the worker writes keeps the shadow records', pub.shadow && pub.shadow.mkc && pub.shadow.mkc.n === 2);
  T('…seals a prop before its time, tag and all', pub.today.props[0].hidden === true && !('cx' in pub.today.props[0]), JSON.stringify(pub.today.props[0]));
  const mem = publicView(JSON.parse(JSON.stringify(feed)), {}, Date.now(), true);
  T('the members\' page keeps the open prop with its tag and the board with tonight\'s games', mem.today.props[0].cx && mem.board && mem.board.pt.length === 1, JSON.stringify([mem.today.props[0], mem.board]));
  void V;
} catch (e) { T('worker public view', false, e.stack); }
try { const { CARD_KEYS } = await import(path.join(W, 'chat/card-lib.mjs'));
  T('the members\' card already carries the board, the props and today (no new key for the chat worker)', ['board', 'props', 'today'].every(k => CARD_KEYS.includes(k))); } catch (e) { T('card keys', false, e.stack); }

/* ── the app ── */
const app = rd('desk/app.js'), sw = rd('desk/sw.js'), idx = rd('desk/index.html');
T('app.js loads shadow.js only on Every result and stays under its 460 KB budget', /<div id="shx"><\/div>/.test(app) && /shX\(\);/.test(app) && /import\('\.\/shadow\.js\?v=\d+'\)/.test(app) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
T('…a prop\'s tag shows on Today\'s Best 3 props and on the prop board', /sub: \[x\.team, x\.cx\]\.filter\(Boolean\)/.test(app) && /whenLabel\(x\.start\) : '', x\.cx\]\.filter\(Boolean\)/.test(app));
T('app v133, shell v137, and the phone caches shadow.js with the shell', /app\.js\?v=(13[3-9]|1[4-9]\d)/.test(idx) && /thedesk-shell-v(13[7-9]|1[4-9]\d)/.test(sw) && /'app\.js\?v=(13[3-9]|1[4-9]\d)'/.test(sw) && /'shadow\.js\?v=\d+'/.test(sw));
const mod = await import('data:text/javascript,' + encodeURIComponent(rd('desk/shadow.js')));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const odds = p => (p > 0 ? '+' : '−') + Math.abs(p); const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
{ const el = { innerHTML: '' }; mod.paint({ el, F: { beta: false, shadow: P.shadow }, esc, odds }); const t = txt(el.innerHTML);
  T('Every result: "Tracking, not picks", the three trackers, each tagged Tracking', /Tracking, not picks/.test(t) && /Market check/.test(t) && /Power tier tally/.test(t) && /Context check/.test(t) && (el.innerHTML.match(/class="shx-tg">Tracking</g) || []).length === 3, t.slice(0, 400));
  T('…each says its sample so far and the count it\'s judged at', /2 of 40 graded so far/.test(t) && /1 of 100 graded so far/.test(t) && /judged at 60 graded props/.test(t), t);
  T('…the Market check\'s record, units and the live Best 3 beside it', /1–1/.test(t) && /−0\.09u/.test(t) && /live Best 3 on the same days: 1–1/.test(t), t);
  T('…its last graded day with each pick marked', /last graded day, Dec 23/.test(t) && /NBA · NYK -3\.5 −110/.test(t) && /NHL · Over 6\.5 \+105/.test(t), t);
  T('…the Power tier tally\'s record and last graded game, top team first', /Top team moneyline 1–0/.test(t) && /#2 BOS vs #28 WAS/.test(t), t);
  T('…a free reader is told members see tonight\'s games, and sees none of them', /Members see tonight’s tracked games here/.test(t) && !/WPG|KC/.test(t), t);
  T('…the Context check, per tag in plain words against the model', /College player on a big underdog/.test(t) && /hit 100\.0% vs the model’s 80%/.test(t), t);
  T('…and no word that promises a win', !/lock of|guarantee|sure thing|can.t lose/i.test(t)); }
{ const el = { innerHTML: '' }; mod.paint({ el, F: { beta: false, member: { all: true }, board: M.board, shadow: P.shadow }, esc, odds }); const t = txt(el.innerHTML);
  T('a member sees tonight\'s tracked games, ranks only, "not a pick"', /Tracked tonight \(ranks only, not a pick\)/.test(t) && /#3 WPG at #31 SJ/.test(t) && /#1 KC at #30 LV/.test(t), t); }
{ const el = { innerHTML: '' }; mod.paint({ el, F: { beta: false, member: { all: false, sp: ['nhl'] }, board: M.board, shadow: P.shadow }, esc, odds }); const t = txt(el.innerHTML);
  T('…a League Pass sees only its own leagues', /WPG/.test(t) && !/KC at/.test(t), t); }
{ const el = { innerHTML: 'old' }; mod.paint({ el, F: {}, esc, odds }); T('an older page with no shadow block shows nothing', el.innerHTML === ''); }

/* ── the build ── */
const sh = rd('shared.js'), msh = rd('min/shared.js'), bj = JSON.parse(rd('build.json'));
T('machine 3.5.95 / 20261222e in shared.js, min/shared.js and build.json', /PAGE_BUILD='(\d{8}[a-z])',DESK_VER='3\.5\.(9[5-9]|\d{3})'/.test(sh) && /PAGE_BUILD="\d{8}[a-z]",DESK_VER="3\.5\.(9[5-9]|\d{3})"/.test(msh) && bj.build >= '20261222e' && /^3\.5\.(9[5-9]|\d{3})$/.test(bj.ver));
T('every sport page loads desk-shpub.js right after the Context check, and says BUILD v3.5.95', ['cfb', 'mlb', 'nba', 'ncaab', 'nfl', 'nhl'].every(p => { const h = rd(p + '.html'); return /min\/desk-ctx\.js\?v=(\d{8}[a-z])"><\/script>\n<script src="min\/desk-shpub\.js\?v=\1">/.test(h) && /BUILD v3\.5\.(9[5-9]|\d{3})/.test(h) && !/20261222d/.test(h); }));
T('the page loads the same file the repo keeps (min/ copy)', rd('min/desk-shpub.js') === rd('desk-shpub.js'));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
