/* machine v3.5.61 / app v121 · THE RETREAT, THE SHADOW LEAGUE AND THE CONFIDENCE PROTOCOL. Dec 6, Chris: "a life coach simulator… a new walk
   in life meets mid life crisis resolved", "don't break anything that's working for the characters!", "All 3 of them!", and "do we need a
   even more in depth generative protocol for characters and how they come up with their confidence %". */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 500))); };
const SIG = fs.readFileSync(path.join(W, 'desk-sig.js'), 'utf8'), RT = fs.readFileSync(path.join(W, 'desk-retreat.js'), 'utf8');
function box(extra) {
  const store = {}; const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout,
    mkNorm: m => (m === 'moneyline' ? 'ml' : m), charName: v => 'The ' + v, CHARS: { Sim: {}, Judge: {}, Scout: {}, Brain: {}, Blend: {}, Kid: { kid: 1 } }, CHAR_ORDER: [], VOICES_KEY: 'd4.voices',
    today: () => '2026-12-06', get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; }, roGet: (k, d) => (k in store ? store[k] : d), store,
    bkPriceOk: () => true, confOf: x => (x && x.cf != null ? x.cf : null), charPickText: c => c.pick, txtEsc: s => String(s), ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(SIG, ctx); vm.runInContext(RT, ctx); return ctx; }
/* a seeded ledger, Oct 1 → Dec 6: the Judge copies the Simulator 95% of the time, the Scout reads its own games, the Brain tags along on
   chalk. Heavy chalk (−250) only hits 55% (it needs 71%); everything else is a fair coin at even money. */
function rng(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const un = (p, hit) => (hit ? (p < 0 ? 100 / -p : p / 100) : -1);
function ledger(to) {
  const r = rng(7), V = []; let id = 0; const d0 = new Date('2026-10-01T12:00:00Z');
  for (let i = 0; ; i++) {
    const d = new Date(d0.getTime() + i * 864e5).toISOString().slice(0, 10); if (d > to) break;
    for (let gI = 0; gI < 6; gI++) {
      const game = 'A' + gI + '@H' + gI, chalk = gI < 2, price = chalk ? -250 : 100, side = r() < 0.5 ? 'home' : 'away';
      const won = r() < (chalk ? 0.55 : 0.5), win = s => (s === side ? won : !won);
      const graded = d < to;
      const add = (voice, s, cf, cfb) => { const h = win(s); V.push({ id: 'c' + (id++), voice, sp: 'nba', game, date: d, market: 'ml', side: s, price, line: null, pick: s, graded, hit: graded ? h : null, push: false, units: graded ? un(price, h) : null, cf, cfb }); };
      add('Sim', side, 0.6, 0.55); add('Judge', r() < 0.95 ? side : (side === 'home' ? 'away' : 'home'), 0.62, 0.55);
      if (!chalk) add('Scout', r() < 0.5 ? 'home' : 'away', 0.58, 0.52); else add('Brain', r() < 0.7 ? side : (side === 'home' ? 'away' : 'home'), 0.7, 0.66);
    }
  }
  return V;
}
try {
  const B = box();
  /* 1 · versions, labels, first-person lines */
  const vers = B.rtVersions();
  T('the Shadow League has 287 versions a character (about 4,000 across the cast)', vers.length === 287, vers.length);
  T('a version reads back: own85 + chalk200 + diet', JSON.stringify(B.rtParse('own85+chalk200+diet')) === JSON.stringify({ own: 0.85, chalk: -200, diet: 1 }));
  T('…and labels in plain words', B.rtLabel('own85+chalk200+diet') === 'Own read + No heavy chalk (-200) + Lane diet', B.rtLabel('own85+chalk200+diet'));
  T('…and speaks in the first person', B.rtMe('own85+chalk200', 'The Simulator').join('. ') === "I stop seconding The Simulator unless the spot is one I've proven. I stop laying more than 200 on a favorite");
  /* 2 · the pass rules and the locks */
  const r0 = { badge: null, price: -250, tsame: true, tp: 0.95, mentor: false, pdog: false, owner: false };
  T('Own read skips a call its 95% twin also made', B.rtPass(r0, { own: 0.85 }) === 'own');
  T('a Sniper lane is locked: nothing skips it', B.rtPass({ ...r0, badge: 'sniper' }, { own: 0.85, chalk: -200, diet: 1 }) === null);
  T('a Steady lane is never thinned for twinning or price', B.rtPass({ ...r0, badge: 'steady' }, { own: 0.85, chalk: -200, long: 200 }) === null);
  T('No heavy chalk skips −250 at a −200 cap, keeps −180', B.rtPass({ ...r0, tsame: false }, { chalk: -200 }) === 'chalk' && B.rtPass({ ...r0, tsame: false, price: -180 }, { chalk: -200 }) === null);
  T('Lane diet drops Noise and Trap lanes', B.rtPass({ ...r0, tsame: false, badge: 'noise' }, { diet: 1 }) === 'diet' && B.rtPass({ ...r0, tsame: false, badge: 'trap' }, { diet: 1 }) === 'diet');
  T('Mentor lesson keeps a weak-lane call only when that lane\'s Sniper co-signs it', B.rtPass({ ...r0, tsame: false, badge: 'trap' }, { mentor: 1 }) === 'mentor' && B.rtPass({ ...r0, tsame: false, badge: 'trap', mentor: true }, { mentor: 1 }) === null);
  T('Puck-line owner: NHL puck-line dogs only for the owner', B.rtPass({ ...r0, tsame: false, price: 150, pdog: true }, { puck: 1 }) === 'puck' && B.rtPass({ ...r0, tsame: false, price: 150, pdog: true, owner: true }, { puck: 1 }) === null);
  /* 3 · the index: twins and walk-forward badges */
  const V = ledger('2026-12-06'); B.store['d4.voices'] = V;
  const I = B.rtIndex(V, { isChar: v => !!B.CHARS[v] && !B.CHARS[v].kid, conf: x => x.cf, base: x => x.cfb });
  const jd = I.byV.Judge.filter(r => r.d === '2026-11-20');
  T('the Judge\'s twin is the Simulator at about 95%', jd.length && jd[0].tw === 'Sim' && jd[0].tp > 0.9, JSON.stringify(jd[0]));
  T('the Scout has no twin past 60% (it reads its own games)', I.byV.Scout.filter(r => r.d === '2026-11-20').every(r => r.tp < 0.65), I.byV.Scout.find(r => r.d === '2026-11-20').tp);
  T('day one carries no twin and no badge (nothing known yet)', I.byV.Judge.filter(r => r.d === '2026-10-01').every(r => !r.tw && r.badge == null));
  T('badges only use what was known the day before (no peeking)', (() => { const ix = B.rtIndex(V.filter(x => x.date <= '2026-11-10'), { isChar: v => !!B.CHARS[v] }); const a = ix.byV.Sim.filter(r => r.d === '2026-11-10').map(r => r.badge).join(); const b = I.byV.Sim.filter(r => r.d === '2026-11-10').map(r => r.badge).join(); return a === b; })());
  /* 4 · eval and the league */
  const E = B.rtEval(I.byV.Sim, 'chalk200');
  T('skipping −250 chalk that hits 55% saves units for the Simulator', E.pass > 100 && E.delta > 5, JSON.stringify(E));
  const L = B.rtLeague(I, { to: '2026-11-14' });
  T('the league tests 287 versions for each character with 60+ graded calls', L.n === 287 * Object.keys(I.byV).filter(v => I.byV[v].filter(r => r.u != null && r.d <= '2026-11-14').length >= 60).length, L.n);
  T('…and its top version for the Simulator skips the losing −250 chalk (by price or by its Trap lane)', (L.by.Sim || []).length && /chalk|diet|mentor/.test(L.by.Sim[0].ver) && B.rtEval(I.byV.Sim, L.by.Sim[0].ver).pass > 100, JSON.stringify(L.by.Sim && L.by.Sim[0]));
  T('…and never one that wins on the older 70% but loses on the newest 30%', Object.values(L.by).flat().every(x => x.fit > 0 && x.hold > 0));
  T('…and never one that skips more than half its calls (that would be retiring, not a new walk)', Object.entries(L.by).every(([v, a]) => a.every(x => B.rtEval(I.byV[v].filter(r => r.d <= '2026-11-14'), x.ver).pass <= 0.5 * B.rtEval(I.byV[v].filter(r => r.d <= '2026-11-14'), x.ver).n + 1)));
  /* 5 · the Retreat: mirror → trial → adoption, forward only */
  const nm = v => 'The ' + v;
  const Iat = d => B.rtIndex(V.filter(x => x.date <= d).map(x => (x.date === d ? { ...x, graded: false, hit: null, units: null } : x)), { isChar: v => !!B.CHARS[v] && !B.CHARS[v].kid, conf: x => x.cf, base: x => x.cfb });
  let S = B.rtStep(null, Iat('2026-11-15'), B.rtLeague(Iat('2026-11-15'), { to: '2026-11-14' }), '2026-11-15', { name: nm });
  T('the first look in the mirror starts a quiet trial for the Simulator', S.by.Sim.trial && S.by.Sim.trial.since === '2026-11-15', JSON.stringify(S.by.Sim.trial));
  T('…and writes its chapter in its own voice ("I pick like…", "I\'m trying…")', /I'm trying .* for 14 days, quietly\./.test(S.by.Sim.story.slice(-1)[0].t) && S.by.Judge.story.slice(-1)[0].t.includes('I pick like The Sim'), S.by.Judge.story.slice(-1)[0].t);
  T('nothing is adopted on day one', !Object.values(S.by).some(o => o.adopted));
  const days = []; for (let i = 16; i <= 30; i++) days.push('2026-11-' + i); days.push('2026-12-01', '2026-12-02', '2026-12-03');
  let firstAdopt = null; for (const d of days) { S = B.rtStep(S, Iat(d), B.rtLeague(Iat(d), { to: B.dayBefore(d), only: v => v === 'Sim' || v === 'Brain' }), d, { name: nm }); if (!firstAdopt && S.by.Sim.adopted) firstAdopt = d; }
  T('the Simulator adopts only after 14 days of forward trial', firstAdopt && firstAdopt >= '2026-11-29', firstAdopt);
  T('…with a chapter that says what it stopped doing and what the skipped calls lost', S.by.Sim.story.some(x => x.k === 'adopt' && /New walk in life: .*lost/.test(x.t)), JSON.stringify(S.by.Sim.story.slice(-2)));
  T('the Brain only takes notes: never adopts', !S.by.Brain.adopted && !(S.by.Brain.story || []).some(x => x.k === 'adopt'));
  T('the league box is kept on the state (versions tested)', S.league && S.league.n > 0);
  /* 6 · auto-revert: the skipped calls would have won 5 units */
  const S2 = JSON.parse(JSON.stringify(S)); S2.by.Scout.adopted = { ver: 'long100', since: '2026-11-01' };
  const fake = { byV: { Scout: [{ d: '2026-11-05', u: 2, hit: 1, price: 200, badge: null }, { d: '2026-11-06', u: 2, hit: 1, price: 200, badge: null }, { d: '2026-11-07', u: 2, hit: 1, price: 200, badge: null }] }, twinOf: {}, lane: new Map(), last: '2026-11-07' };
  const S3 = B.rtStep(S2, fake, null, '2026-11-08', { name: nm });
  T('an adopted outlook auto-reverts when the calls it skipped would have won 5+ units', !S3.by.Scout.adopted && S3.by.Scout.story.some(x => x.k === 'revert'), JSON.stringify(S3.by.Scout.story.slice(-1)));
  /* 7 · the Confidence Protocol: a character that says 70% and hits 55% gets its own calibration */
  const cpR = []; const rr = rng(3); for (let i = 0; i < 400; i++) { const d = new Date(Date.parse('2026-10-01T12:00:00Z') + Math.floor(i / 6) * 864e5).toISOString().slice(0, 10); const hit = rr() < 0.55 ? 1 : 0; cpR.push({ d, m: 'ml', hit, u: hit ? 0.5 : -1, cur: 0.72, base: 0.6, simS: 0.62, mkt: 0.58 }); }
  const F = B.cpFit(cpR, '2026-12-06');
  T('the protocol fits its own recipe and calibration and beats the shared % on the held-out 30%', F && F.hold.brier < F.hold.cur && [0, 0.25, 0.5, 0.75, 1].includes(F.w), JSON.stringify(F && F.hold));
  const Ev = B.cpEval(cpR.slice(300), { w: F.w, bins: F.bins });
  T('…its 72% calls now read close to the 55% they hit', Ev && Math.abs(Ev.say - Ev.hit) < 0.06, JSON.stringify(Ev));
  /* 8 · the live gate and the live % */
  const G = box(); G.store['d4.retreat'] = { d: '2026-12-06', by: { Judge: { adopted: { ver: 'chalk200', since: '2026-12-01' }, mirror: { twin: { with: 'Sim', pct: 0.95 } } }, Brain: { adopted: { ver: 'chalk200', since: '2026-12-01' } } } };
  G.sigLaneOf = () => null; G.sigTable = () => ({}); G.store['d4.voices'] = [];
  const call = { voice: 'Judge', sp: 'nba', game: 'A@B', date: '2026-12-02', market: 'ml', side: 'home', price: -250 };
  T('the gate skips a call only after the adoption day', /No heavy chalk/.test(G.rtGate(call) || '') && G.rtGate({ ...call, date: '2026-12-01' }) === null && G.rtGate({ ...call, date: '2026-11-20' }) === null);
  T('…never in a Sniper lane', (() => { G.sigLaneOf = () => ({ badge: 'sniper', k: 'nba|ml|fav' }); const r = G.rtGate(call); G.sigLaneOf = () => null; return r === null; })());
  T('…never for the Brain, never for a character without an adopted outlook', G.rtGate({ ...call, voice: 'Brain' }) === null && G.rtGate({ ...call, voice: 'Scout' }) === null);
  T('the live % is untouched until the protocol is adopted', G.cpAdjust(call, null, 0.55, 0.66) === null);
  G.store['d4.retreat'].by.Judge.cp = { adopted: { w: 0.5, since: '2026-12-01', bins: { ml: [{ lo: 0, hi: 1.0001, w: 55, n: 100 }] } } }; G.roGet = (k, d) => (k in G.store ? G.store[k] : d);
  const a = G.cpAdjust(call, null, 0.55, 0.70);
  T('once adopted, its own calibration moves the % toward what its calls hit (only after the adoption day)', a != null && a < 0.70 && G.cpAdjust({ ...call, date: '2026-12-01' }, null, 0.55, 0.70) === null, a);
  T('"why this %" reads in plain words', JSON.stringify(G.cpWhy({ cfb: 0.58, cfw: ['nhl ml fav 0.12', 'nhl ml -0.05'] })) === JSON.stringify(['starts at 58% from the Sim and the price', 'its NHL moneyline favorites record adds a little', 'its NHL moneyline record takes off a little']), JSON.stringify(G.cpWhy({ cfb: 0.58, cfw: ['nhl ml fav 0.12', 'nhl ml -0.05'] })));
  const P = G.retreatPub('Judge'); T('the Cast card gets the twin meter and the walk it is on', P && P.twin.pct === 0.95 && P.walk && /No heavy chalk/.test(P.walk.lab), JSON.stringify(P));
  /* 9 · the wiring: isOfficial answers the same unless an adopted outlook skips the call; the Retreat log rides the engine room */
  const H = box({ window: { addEventListener() { }, __NO_RETREAT__: 1 }, isOfficial: () => true, engineRoomHtml: () => '<ER>' });
  H.store['d4.retreat'] = G.store['d4.retreat']; H.sigLaneOf = () => null; H.sigTable = () => ({}); H.store['d4.voices'] = [];
  T('isOfficial: same answer for any call the outlook keeps', H.isOfficial({ ...call, price: -150 }) === true && H.isOfficial({ ...call, voice: 'Scout' }) === true && H.isOfficial({ ...call, date: '2026-11-30' }) === true);
  T('…and false only for a call the adopted outlook skips', H.isOfficial(call) === false);
  T('the Command Deck engine room shows the Retreat log', /^<ER><div class="tkt" id="retreatLog"/.test(H.engineRoomHtml()));
} catch (e) { T('retreat unit', false, e.stack); }
/* 10 · the files */
try {
  const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8'), sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8'), womb = fs.readFileSync(path.join(W, 'desk-womb.js'), 'utf8'), sg = fs.readFileSync(path.join(W, 'desk-sig.js'), 'utf8');
  T('confFor asks the Confidence Protocol (and only uses it when it answers)', /const a=cpAdjust\(x,sim,base,cf\);if\(a!=null\)\{cf=a;/.test(core));
  T('the parlay leg score honours an adopted outlook', /if\(!gate&&typeof rtGate==='function'\)\{const rg=rtGate\(c\);if\(rg\)gate=rg;\}/.test(sh));
  T('the feed carries each character\'s retreat', /top5,top5p,retreat,/.test(core));
  T('Top 5 rows carry "why this %"', /why:\(\(\)=>\{try\{return typeof cpWhy==='function'\?cpWhy\(c\):\[\];/.test(sg));
  T('the Desk character page shows the Retreat', /retreatHtml\(v\)/.test(womb));
  T('build 20261206f+, v3.5.61+ (a later PR may take the next build)', /PAGE_BUILD='202612(06[f-z]|0[7-9][a-z]|[1-3]\d[a-z])',DESK_VER='3\.5\.(\d{3,}|6[1-9]|[7-9]\d)'/.test(sh));
  ['nfl', 'ncaab', 'nba', 'mlb', 'nhl', 'cfb'].forEach(p => { const h = fs.readFileSync(path.join(W, p + '.html'), 'utf8');
    T(p + '.html loads desk-retreat.js right after desk-draft.js, same build', /desk-draft\.js\?v=(\d{8}[a-z])"><\/script>\n<script src="min\/desk-retreat\.js\?v=\1"><\/script>/.test(h) && !/20261206e/.test(h)); });
  T('min/desk-retreat.js is built', fs.existsSync(path.join(W, 'min/desk-retreat.js')));
  const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), ps = fs.readFileSync(path.join(W, 'desk/sig.js'), 'utf8');
  /* v122 (Dec 7, record fix) moved the app on: any app build from v121 up, the index and the shell on the same one */
  { const av = +((idx.match(/app\.js\?v=(\d+)/) || [])[1] || 0), sv = +((sw.match(/thedesk-shell-v(\d+)/) || [])[1] || 0);
    const gv = +(app.match(/import\('\.\/sig\.js\?v=(\d+)'\)/) || [])[1];
    T('public app v121+ loads sig.js v4 or later; the shell lists both', av >= 121 && gv >= 4 && sw.includes(`'app.js?v=${av}'`) && sw.includes(`'sig.js?v=${gv}'`) && sv >= 125); }
  T('a character page paints The Retreat after its Signature strengths', /sigHtml\(H\.c, H\) \+ retreatHtml\(H\.c, H\) \+ licHtml/.test(ps));
} catch (e) { T('files', false, e.stack); }
/* 11 · the public card renders */
(async () => {
  try {
    globalThis.document = globalThis.document || { createElement: () => ({}), head: { appendChild() { } } };
    const m = await import('file://' + path.join(W, 'desk/sig.js'));
    const el = { innerHTML: '' }; const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    m.paint({ el, c: { v: 'Judge', retreat: { twin: { with: 'The Simulator', pct: 0.94 }, trying: { lab: 'Own read', day: 3, of: 14 }, conf: { own: false, w: 0.25, day: 3, of: 14 }, story: [{ d: '2026-12-06', t: 'I pick like The Simulator 94% of the time.' }] }, top5: [{ kind: 'game', sp: 'nba', gl: 'A @ B', pick: 'B', price: -150, p: 0.66, why: ['starts at 58% from the Sim and the price'] }] }, F: {}, esc, odds: p => String(p), clock: () => '', LEAGUE: { nba: 'NBA' }, withGame: () => null, legState: () => null, liveLine: () => '' });
    const h = el.innerHTML;
    T('card: twin meter 94% with The Simulator, in red (close to a copy)', /Twin meter <b>94%<\/b> with The Simulator/.test(h) && /#d93025/.test(h), h.slice(0, 400));
    T('card: the quiet trial says live picks don\'t change unless it holds', /Trying quietly:<\/b> Own read, day 3 of 14\. Its live picks don't change unless the trial holds\./.test(h));
    T('card: its confidence recipe and a chapter of its story', /testing its own recipe \(day 3 of 14\), 25% the Sim's chance and 75% the price/.test(h) && /I pick like The Simulator 94% of the time\./.test(h));
    T('card: "Why 66%" under its Top 5 pick', /Why 66%: starts at 58% from the Sim and the price/.test(h), h.slice(-600));
    const el2 = { innerHTML: '' }; m.paint({ el: el2, c: { v: 'Scout' }, F: {}, esc, odds: String, clock: () => '', LEAGUE: {} });
    T('card: no Retreat section for a character with nothing to show (old feeds still paint)', !/The Retreat/.test(el2.innerHTML));
  } catch (e) { T('card', false, e.stack); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
