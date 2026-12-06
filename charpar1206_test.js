/* machine v3.5.56 / app v112 · CHARACTER PARLAYS, WAVES 1 AND 2. Dec 6, Chris: "Build Waves 1 and 2" (of the Dec 6 blueprint: voice
   quick fixes, Signature Strengths, the Leg License ladder, the Surgical Slip, Top 5 picks and Top 5 props). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { JSDOM } = require('jsdom');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 400))); };
const SIG = fs.readFileSync(path.join(W, 'desk-sig.js'), 'utf8');
/* a bare box for desk-sig.js with the machine's helpers stubbed */
function box(extra) {
  const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite,
    americanToDecimal: p => (+p > 0 ? 1 + p / 100 : 1 + 100 / Math.abs(p)), decimalToAmerican: d => (d >= 2 ? Math.round((d - 1) * 100) : -Math.round(100 / (d - 1))),
    mkNorm: m => (m === 'moneyline' ? 'ml' : m), charName: v => 'The ' + v, CHARS: {}, CHAR_ORDER: [], today: () => '2026-12-06', get: () => null, set: () => { }, roGet: () => null,
    bkPriceOk: p => p != null && +p >= -300, confOf: x => (x && x.cf != null ? x.cf : null), charPickText: c => c.pick, ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(SIG, ctx); return ctx; }
try {
  const B = box();
  /* 1 · Signature Strengths: badges by shrunk units and price beaten, never by hit rate alone (the blueprint's Scout) */
  T('Sniper: the Scout on NFL favorites ATS, 28-9 +16.6u', B.sigBadge(37, 28, 16.6) === 'sniper');
  T('Steady, not Sniper: NHL favorite moneylines 81-41 +10.2u (plenty of units, a thin edge a call)', B.sigBadge(122, 81, 10.2) === 'steady');
  T('Noise: NBA favorite moneylines 107-46 at −5.9u (70% hit, losing money)', B.sigBadge(153, 107, -5.9) === 'noise');
  T('Trap: college dog moneylines 8-19 −7.1u', B.sigBadge(27, 8, -7.1) === 'trap');
  T('a thin winner is Steady (24 calls, +6u)', B.sigBadge(24, 15, 6) === 'steady');
  /* the table reads prTable and orders Snipers first */
  const B2 = box({ prTable: () => ({ 'nfl|spread|fav': [{ v: 'Scout', n: 37, w: 28, u: 16.6 }], 'nba|ml|fav': [{ v: 'Scout', n: 153, w: 107, u: -5.9 }], 'nhl|ml|fav': [{ v: 'Scout', n: 122, w: 81, u: 10.2 }], 'nhl|*': [{ v: 'Scout', n: 300, w: 170, u: 9 }] }),
    prCatLab: k => k, specKeys: (sp, m, sd, price) => ({ type: sp + '|' + m + '|' + (m === 'total' ? sd : +price < 0 || (m === 'spread' && sd === 'fav') ? 'fav' : 'dog') }) });
  const L = B2.sigLanes('Scout');
  T('lanes: Sniper first, then Steady, then Noise; the overall row is left out', L.map(x => x.badge).join(',') === 'sniper,steady,noise' && !L.some(x => x.k === 'nhl|*'), JSON.stringify(L));
  T('…shrunk 30 calls toward break-even (28-9 → 65.3%), price beaten a call (16.6/67 = 0.248)', L[0].shr === 0.653 && L[0].roi === 0.248, JSON.stringify(L[0]));
  T('sigPub carries only badged lanes, at most 8', B2.sigPub('Scout').length === 3 && B2.sigPub('Scout')[0].b === 'sniper');

  /* 3 · the Leg License ladder */
  const tk = (n, won, legs, lw, ll, price = -110) => { const dec = 1 + 100 / 110; return { d: '2026-11-' + String(n).padStart(2, '0'), n: legs, lw, ll, imp: (lw + ll) / dec, u: won ? Math.pow(dec, legs) - 1 : -1 }; };
  let H = []; for (let i = 1; i <= 19; i++) H.push(tk(i, i % 3 !== 0, 3, i % 3 !== 0 ? 3 : 2, i % 3 !== 0 ? 0 : 1));
  let R = B.licReplay(H);
  T('everybody starts on 2-3 legs; 19 good tickets is not enough', R.rung === 0 && R.cap === 3 && R.cash === 0.3 && R.next.needN === 1, JSON.stringify(R));
  H.push(tk(20, true, 3, 3, 0)); R = B.licReplay(H);
  T('the 20th ticket with units up and legs beating the price by 2.6+ points earns 4 legs', R.rung === 1 && R.cap === 4 && R.cash === 0.2 && R.moves.length === 1 && R.moves[0].why === 'earned', JSON.stringify(R));
  for (let i = 0; i < 8; i++) H.push(tk(21 + i, false, 4, 2, 2)); R = B.licReplay(H);
  T('an 8-unit slide drops it a rung', R.rung === 0 && R.moves[R.moves.length - 1].why === 'slide', JSON.stringify(R.moves));
  let H2 = []; for (let i = 1; i <= 20; i++) H2.push(tk(i, i % 2 === 0, 3, i % 2 === 0 ? 3 : 1, i % 2 === 0 ? 0 : 2));
  R = B.licReplay(H2); T('units up but legs only ~67% at −110 still clears +2.6; a 50/50 leg rate does not', R.rung === 1, JSON.stringify(R));
  let H3 = []; for (let i = 1; i <= 25; i++) H3.push(tk(i, i % 4 === 0, 3, i % 4 === 0 ? 3 : 1, i % 4 === 0 ? 0 : 2));
  R = B.licReplay(H3); T('a losing record stays on 2-3 legs', R.rung === 0, JSON.stringify(R));
  T('a character with no tickets gets the bottom rung', B.licFor('Nobody', 'game', '2026-12-06').cap === 3);
  /* licTickets reads the machine's ticket stores: game vs skill vs props, graded and locked only, before today */
  const CPA = { '2026-12-01': { locked: true, by: { Scout: { done: true, won: true, legs: [{ price: -110, hit: true }, { price: -110, hit: true }] }, Judge: { done: true, won: false, skill: true, legs: [{ price: -110, hit: false }, { price: 120, hit: true }] } } },
    '2026-12-06': { locked: true, by: { Scout: { done: true, won: true, legs: [{ price: -110, hit: true }] } } }, '2026-12-02': { locked: false, by: { Scout: { done: true, won: true, legs: [{ price: -110, hit: true }] } } } };
  const g = B.licTickets('Scout', 'game', '2026-12-06', CPA, {}), s = B.licTickets('Judge', 'suit', '2026-12-06', CPA, {}), s2 = B.licTickets('Judge', 'game', '2026-12-06', CPA, {});
  T('licTickets: the graded, locked tickets of that kind before today', g.length === 1 && g[0].lw === 2 && s.length === 1 && s[0].u === -1 && s2.length === 0, JSON.stringify([g, s, s2]));

  /* 2 · the Surgical Slip */
  const C = [['Scout', 'nfl', 'A@B', 0.3], ['Scout', 'nba', 'C@D', 0.2], ['Judge', 'nfl', 'A@B', 0.25], ['Coach', 'nhl', 'E@F', 0.1], ['Sim', 'nhl', 'G@H', 0.12], ['Brain', 'ncaab', 'I@J', 0.15], ['Grinder', 'ncaab', 'K@L', 0.08], ['Banker', 'ncaaf', 'M@N', 0.05]]
    .map(([v, sp, game, ev]) => ({ v, sp, game, ev, p: 0.6, dec: 1.909 }));
  const legs = B.surgPick(C);
  T('one leg per character and one per game, best value first', legs.length === 6 && new Set(legs.map(x => x.v)).size === 6 && new Set(legs.map(x => x.sp + x.game)).size === 6 && !legs.some(x => x.game === 'C@D') && legs[0].v === 'Scout' && legs[0].game === 'A@B' && !legs.some(x => x.v === 'Judge'), JSON.stringify(legs.map(x => x.v + x.game)));
  const M = B.surgMath(legs);
  T('true chance, price and expected return of 6 legs at 60% / −110', Math.abs(M.p - Math.pow(0.6, 6)) < 1e-5 && Math.abs(M.ev - (Math.pow(0.6, 6) * Math.pow(1.909, 6) - 1)) < 1e-3 && M.oneIn === 21 && M.price > 4000, JSON.stringify(M));
  T('a small stake (a quarter Kelly, 0.05u to 0.25u)', M.stake >= 0.05 && M.stake <= 0.25, M.stake);
  T('a round robin by 3s (20 tickets) and 4s (15 tickets) with the chance at least one cashes', M.rr3.n === 20 && M.rr4.n === 15 && M.rr3.any > M.rr4.any && M.rr3.any > 0.5, JSON.stringify([M.rr3, M.rr4]));
  T('chance at least k hit (two legs at 50%: one or more 75%)', Math.abs(B.surgAtLeast([0.5, 0.5], 1) - 0.75) < 1e-9);
  /* candidates: Sniper lanes only, priced, worth more than the price, never Blend */
  const B3 = box({ CHARS: { Scout: {}, Judge: {}, Blend: {} }, CHAR_ORDER: ['Scout', 'Judge', 'Blend'], prTable: () => ({ 'nfl|spread|fav': [{ v: 'Scout', n: 37, w: 28, u: 16.6 }, { v: 'Blend', n: 37, w: 28, u: 16.6 }], 'nba|ml|fav': [{ v: 'Judge', n: 153, w: 107, u: -5.9 }] }),
    prCatLab: k => k, specKeys: (sp, m) => ({ type: sp + '|' + m + '|fav' }) });
  const V = [{ voice: 'Scout', date: '2026-12-06', sp: 'nfl', game: 'A@B', market: 'spread', side: 'B', price: -110, cf: 0.62, pick: 'B -3' }, { voice: 'Judge', date: '2026-12-06', sp: 'nba', game: 'C@D', market: 'ml', side: 'D', price: -200, cf: 0.7, pick: 'D ML' },
    { voice: 'Blend', date: '2026-12-06', sp: 'nfl', game: 'A@B', market: 'spread', side: 'B', price: -110, cf: 0.62 }, { voice: 'Scout', date: '2026-12-06', sp: 'nfl', game: 'X@Y', market: 'spread', side: 'Y', price: -110, cf: 0.3 }];
  const SC = B3.surgCands(V, '2026-12-06');
  T('candidates come only from Sniper lanes, worth more than their price, never the Blend', SC.length === 1 && SC[0].v === 'Scout' && SC[0].ev > 0 && SC[0].p > 0.524, JSON.stringify(SC));
  const SB = B3.surgBuild(V, '2026-12-06');
  T('fewer than 5 legs: no slip, and it says why (and who has no Sniper lane yet)', SB.ok === false && /only 1 character has/.test(SB.why) && SB.noLane.includes('Judge'), JSON.stringify(SB));
  /* the public cut: a sealed leg shows its character and sport, not its lane, game, pick or price */
  const pub = B3.surgPub({ d: '2026-12-06', ok: true, legs: [{ v: 'Scout', sp: 'nfl', game: 'A@B', pick: 'B -3', price: -110, p: 0.6, lane: 'NFL favorites ATS', lw: 28, ll: 9, lu: 16.6, start: '2099-01-01T00:00Z' }], price: 100, p: 0.6, oneIn: 2, ev: 0.1, stake: 0.1 }, false);
  T('the slip seals a leg like any pick (no pick, game, price or lane)', pub.legs[0].hidden === true && !('pick' in pub.legs[0]) && !('game' in pub.legs[0]) && !('lane' in pub.legs[0]) && pub.legs[0].name === 'The Scout', JSON.stringify(pub.legs[0]));
  const open = B3.surgPub({ d: '2026-12-06', ok: true, legs: [{ v: 'Scout', sp: 'nfl', game: 'A@B', pick: 'B -3', price: -110, p: 0.6, lane: 'NFL favorites ATS', lw: 28, ll: 9, lu: 16.6, start: '2099-01-01T00:00Z' }], price: 100, p: 0.6, oneIn: 2, ev: 0.1, stake: 0.1 }, true);
  T('…and shows it whole in the free beta or the machine', open.legs[0].pick === 'B -3' && open.legs[0].lrec === '28-9 +16.6u');
} catch (e) { T('desk-sig unit', false, e.stack); }

/* 0 · the voice quick fixes */
try {
  const src = fs.readFileSync(path.join(W, 'desk-voice.js'), 'utf8');
  const dd = src.match(/const VX_STOP[^\n]*\n(function vxWords[^\n]*\n)(function vxDedupe[\s\S]*?return out;\})/);
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.match(/const VX_STOP[^\n]*/)[0] + ';' + dd[1] + dd[2] + ';this.vxDedupe=vxDedupe;' + src.match(/const vxLabeled=[^\n]*/)[0] + ';this.vxLabeled=vxLabeled;', ctx);
  const out = ctx.vxDedupe(['Washington has the clear talent edge. The guy with the hot hand changes everything.', 'I watch the talent, and the talent edge is Washington\'s.', 'I\'m 107-46 on NBA fav ML (+3.2u).', 'My record on NBA fav ML: 107-46.']);
  T('a read never says the same claim twice in other words (talent edge, the same record)', out.length === 2 && /hot hand/.test(out[0]) && /107-46/.test(out[1]), JSON.stringify(out));
  T('…and keeps decimals whole (no "3. 2u")', !/\d\. \d/.test(out.join(' ')));
  T('a worry that opens with its own label takes no second label', ctx.vxLabeled('Full disclosure: I\'ve been cold.') && !ctx.vxLabeled('One swing of the bat and none of this matters.'));
  T('"most" only means most: half is a split, under half is a few', /v\/n>0\.6\?`Most of the room agrees/.test(src) && /The room splits down the middle/.test(src));
  T('a sims-vs-pick gap of 8+ points always gets explained', /Math\.abs\(cf-F\.sim\)>=0\.08\?tails\[1\]\(\)/.test(src));
  const P = src.match(/const PERSONA=\{[\s\S]*?\n  Blend:[^\n]*\n/)[0], H = src.match(/const VX_OWN=[\s\S]*?const vxP=v=>[^\n]*/)[0];
  const c2 = { wbKid: k => (k === 'Closer' ? { a: 'Judge', b: 'Coach' } : null) }; vm.createContext(c2); vm.runInContext(P + 'this.PERSONA=PERSONA;' + H + ';this.vxP=vxP;', c2);
  const hp = c2.vxP('Closer');
  T('an heir talks like both of its parents, not like the Judge alone', hp !== c2.PERSONA.Judge && hp.lead.includes('Listen.') && hp.lead.includes('I\'ve heard the arguments.'), JSON.stringify(hp.lead));
  T('…and never borrows a parent\'s calling card ("Order in the court.")', !hp.lead.includes('Order in the court.') && !hp.lead.includes('Look, kid.'));
  T('…a stranger still falls back to the Judge', c2.vxP('Nobody') === c2.PERSONA.Judge);
} catch (e) { T('voice', false, e.stack); }

/* the machine: wired in on every sport page, the license caps the tickets, the feed carries it all */
(async () => {
  try {
    ['nfl', 'cfb', 'nba', 'ncaab', 'nhl', 'mlb'].forEach(p => { const h = fs.readFileSync(path.join(W, p + '.html'), 'utf8');
      T(p + '.html loads desk-sig.js after desk-womb.js', /desk-womb\.js\?v=\w+"><\/script>\n<script src="min\/desk-sig\.js\?v=\w+"><\/script>/.test(h)); });
    T('min/desk-sig.js is built', fs.existsSync(path.join(W, 'min/desk-sig.js')));
    const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8');
    T('every ticket kind takes its cap and cash floor from the license (game, Banker, skill, props)', /deskLic\(v,'game',d\)/.test(core) && /deskLic\('Banker','game',d\)/.test(core) && /deskLic\(v,'suit',d\)/.test(core) && /deskLic\(v,'props',d\)/.test(core));
    const html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
    const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(w) { w.__NO_GRADELOOP__ = true; w.__NO_BACKFILL__ = true; w.__NO_REOPEN__ = true; w.__NO_SYNC_LOOP__ = true;
      w.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); w.scrollTo = () => { }; w.alert = () => { }; w.confirm = () => true; w.localStorage.setItem('d4.setupDone', '1'); } }).window;
    await new Promise(r => setTimeout(r, 2500));
    T('the page loads the strengths, the license, the Top 5 and the slip', w.eval('[typeof sigPub,typeof licFor,typeof top5Picks,typeof surgToday].join()') === 'function,function,function,function');
    T('a character with no tickets: 2-3 legs and a 30% floor', w.eval('JSON.stringify(deskLic("Scout","game"))') === '{"cap":3,"cash":0.3}');
    T('deskSize keeps its old floor unless the license gives a lower one', w.eval('deskSize([{p:.6,price:-110},{p:.6,price:-110},{p:.6,price:-110}],3)') === 2 && w.eval('deskSize([{p:.7,price:150},{p:.7,price:150},{p:.7,price:150},{p:.7,price:150}],4,0.2)') >= 3);
    w.eval(`set('d4.pubbeta',false)`); const G = JSON.parse(w.eval('JSON.stringify(publicFeedCore(false))'));
    T('the public feed carries the slip after the beta', 'surgical' in G && G.beta === false, Object.keys(G).join(','));
    const G2 = JSON.parse(w.eval('JSON.stringify(publicFeedCore(false,true))'));
    T('…and in the beta', 'surgical' in G2 && G2.beta === true, Object.keys(G2).join(','));
    w.__C = JSON.stringify([{ v: 'Scout', picks: [], top5: [{ kind: 'game', sp: 'nba', game: 'A@B', pick: 'B -3', price: -110, start: new Date(Date.now() + 3 * 36e5).toISOString(), hit: null, push: false }], top5p: [{ kind: 'prop', sp: 'nba', pick: 'X 20+ points', hit: null, push: false }], teams: [] }]);
    const S = JSON.parse(w.eval(`JSON.stringify(pubCharSealed(JSON.parse(window.__C),false,Date.now()))`))[0];
    T('the Top 5 picks and props are sealed like every call', S.top5[0].hidden === true && !('pick' in S.top5[0]) && S.top5p[0].hidden === true && !('pick' in S.top5p[0]), JSON.stringify([S.top5, S.top5p]));
    T('…and the publish signature follows them and the slip', /F\.surgical&&F\.surgical\.ok/.test(core) && /c\.top5p\|\|\[\]/.test(core));
  } catch (e) { T('machine', false, e.stack); }

  /* the app: a lazy file, so app.js stays under its budget */
  try {
    const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8');
    T('app.js loads sig.js only on the Cast tab and stays under 460 KB', /import\('\.\/sig\.js\?v=\d+'\)/.test(app) && (app.match(/sigX\((c|null)\)/g) || []).length === 2 && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
    T('the phone caches sig.js with the shell', /'sig\.js\?v=\d+'/.test(sw) && /'app\.js\?v=1\d\d'/.test(sw));
    const dom = new JSDOM('<!doctype html><div id="a"></div><div id="sigx"></div>', { runScripts: 'outside-only' }); const doc = dom.window.document;
    global.document = doc;
    const mod = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(W, 'desk/sig.js'), 'utf8')));
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const Hh = { esc, odds: p => (p > 0 ? '+' : '−') + Math.abs(p), clock: () => '6:30 PM', LEAGUE: { nfl: 'NFL', nba: 'NBA' } };
    const c = { v: 'Scout', sig: [{ lab: 'NFL favorites ATS', w: 28, l: 9, u: 16.6, hr: 0.757, roi: 0.248, b: 'sniper', rank: 1, of: 12 }, { lab: 'NBA favorites ML', w: 107, l: 46, u: -5.9, hr: 0.699, roi: -0.032, b: 'noise' }],
      lic: { game: { rung: 1, cap: 4, n: 3, u: 1.2, edge: 0.03, all: 23, next: { cap: 5, bar: 0.046, needN: 17 }, moves: [{ d: '2026-12-03', to: 4, why: 'earned' }] }, suit: { rung: 0, cap: 3, n: 0, u: 0, edge: 0, all: 0, next: { cap: 4, bar: 0.026, needN: 20 }, moves: [] }, props: null },
      top5: [{ hidden: true, kind: 'game', sp: 'nba', unlockAt: Date.now() + 36e5 }, { kind: 'game', sp: 'nfl', pick: 'NYG +3', price: -110, p: 0.64, off: false, lane: 'NFL dogs ATS', b: 'steady', hit: true }], top5p: [] };
    mod.paint({ el: doc.getElementById('sigx'), c, F: {}, ...Hh }); const t = doc.getElementById('sigx').textContent.replace(/\s+/g, ' ');
    T('its page: Signature strengths with a Sniper lane and a crossed-out Noise lane', /Signature strengths/.test(t) && /1 Sniper lane/.test(t) && doc.querySelector('#sigx .sg-x') && /NBA favorites ML/.test(doc.querySelector('#sigx .sg-x').textContent), t.slice(0, 300));
    T('…its Leg License: up to 4 legs on game tickets, what 5 takes, and when it moved', /Leg license/.test(t) && /up to 4 legs/.test(t) && /To earn 5: 17 more tickets/.test(t) && /moved up to 4/.test(t) && /2–3 legs/.test(t), t);
    T('…its Top 5 picks: a sealed row says when it opens, an open one says official or not', /Top 5 picks today/.test(t) && /Sealed pick/.test(t) && /opens 6:30 PM/.test(t) && /not official/.test(t), t);
    const F = { surgical: { ok: true, n: 2, price: 260, oneIn: 3, ev: 0.12, stake: 0.1, rr3: null, rr4: null, noLane: ['The Underdog Spotter'], legs: [{ hidden: true, name: 'The Judge', sp: 'nba', unlockAt: Date.now() + 36e5 }, { name: 'The Scout', color: '#2f6fd6', sp: 'nfl', pick: 'NYG +3', price: -110, p: 0.6, lane: 'NFL dogs ATS', lrec: '28-9 +16.6u', gl: 'Giants at Eagles', hit: null }] } };
    mod.paint({ el: doc.getElementById('a'), c: null, F, ...Hh }); const u = doc.getElementById('a').textContent.replace(/\s+/g, ' ');
    T('the Cast list: the Surgical Slip, its price, true chance, expected return and stake', /The Surgical Slip/.test(u) && /\+260/.test(u) && /1 in 3/.test(u) && /\+12%/.test(u) && /Stake 0\.1u/.test(u), u);
    T('…a sealed leg names only its character and sport', /Sealed leg/.test(u) && /The Judge · NBA · opens 6:30 PM/.test(u) && /Sitting out until they earn a Sniper lane: The Underdog Spotter/.test(u), u);
    mod.paint({ el: doc.getElementById('a'), c: null, F: { surgical: { ok: false, why: 'only 3 characters have a Sniper-lane call worth its price today (it takes 5)', noLane: [] } }, ...Hh });
    T('…no slip today says why', /No slip today: only 3 characters/.test(doc.getElementById('a').textContent));
    const banned = /\block\b|guaranteed|risk-free/i; T('no banned words in the new copy', !banned.test(fs.readFileSync(path.join(W, 'desk/sig.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')));
  } catch (e) { T('app', false, e.stack); }
  console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
})();
