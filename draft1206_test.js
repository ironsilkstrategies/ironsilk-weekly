/* machine v3.5.57 / app v113 · CHARACTER PARLAYS, WAVE 3. Dec 6, Chris: "Yes" (to Wave 3 of the Dec 6 blueprint: Draft Night, then the
   Signature Game SGP). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 400))); };
const SRC = fs.readFileSync(path.join(W, 'desk-draft.js'), 'utf8');
const D = '2026-12-06';
function box(extra) {
  let LOCK = null;
  const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite,
    CHAR_ORDER: ['Scout', 'Judge', 'Coach', 'Sim', 'Brain', 'Grinder', 'Blend'], charName: v => 'The ' + v, mkNorm: m => (m === 'moneyline' ? 'ml' : m),
    dayShift: (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); },
    pubOff: c => !!c.off, pubHeavy: x => +x.price <= -1000 && x.m === 'ml', deskGameStart: () => '2026-12-06T23:00:00Z', gameLabel: (sp, g) => g,
    cpropPick: c => (c.side === 'under' ? `${c.player} under ${c.thr - 0.5} ${c.k.toUpperCase()}` : `${c.player} ${c.thr}+ ${c.k.toUpperCase()}`),
    pubPropOpp: (sp, t) => ({ opp: t === 'WASH' ? 'UTAH' : 'WASH', home: t === 'UTAH', start: '2026-12-06T23:00:00Z' }), feedPropPrice: () => ({ price: -150 }),
    CPROP_KEY: 'cp', roGet: () => [], cpropToday: () => [],
    pubPropLock: d => { if (!LOCK || LOCK.d !== d) LOCK = { d, by: {}, dirty: true }; return LOCK; }, _lock: () => LOCK,
    pubOpenAt: x => { const t = Date.parse(x && x.start || ''); return isFinite(t) ? t - 30 * 60e3 : null; },
    pubSeal: (p, now) => { if (!p || p.hit != null || p.push) return p; const at = p.kind !== 'prop' ? ctx.pubOpenAt(p) : null; if (at != null && now >= at) return { ...p, unlockAt: at }; return { hidden: true, kind: p.kind || 'game', sp: p.sp, start: p.kind !== 'prop' ? (p.start || '') : '', unlockAt: at }; },
    ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(SRC + '\n;this.DRAFT=()=>DRAFT_PUB;', ctx); return ctx; }
try {
  const B = box();
  /* the parts */
  T('form shrinks 30 picks toward 52.4%: 0-0 is 0.524, 20-10 is 0.5953', B.draftForm({ w: 0, l: 0 }) === 0.524 && B.draftForm({ w: 20, l: 10 }) === 0.5953, B.draftForm({ w: 20, l: 10 }));
  T('sides: FLA +1.5 and FLA +2.5 are one side, a total is over or under', B.draftSideOf('spread', 'FLA +1.5') === 'FLA' && B.draftSideOf('spread', 'FLA +2.5') === 'FLA' && B.draftSideOf('total', 'Under 151.5') === 'under' && B.draftSideOf('total', 'Over 59') === 'over' && B.draftSideOf('total', 'U 6.5') === 'under' && B.draftSideOf('ml', 'WASH ML') === 'WASH');
  /* five characters, one prop, one owner (the blueprint) */
  const Q = {}; ['Scout', 'Judge', 'Coach', 'Sim', 'Brain'].forEach(v => { Q[v] = [{ key: 'beasley|ra', side: 'over' }, { key: v + '|own', side: 'over' }]; });
  let claims = {}, R = B.draftRun(Q, ['Scout', 'Judge', 'Coach', 'Sim', 'Brain'], claims, null, 6);
  T('one claims it and four co-sign, which frees four picks for other plays', R.took.Scout.length === 2 && R.took.Scout[0].key === 'beasley|ra' && ['Judge', 'Coach', 'Sim', 'Brain'].every(v => R.co[v].length === 1 && R.co[v][0].owner === 'Scout' && R.took[v].length === 1 && R.took[v][0].key === v + '|own'), JSON.stringify(R));
  T('a co-sign costs no turn: each of the four took its own call in round 1', ['Judge', 'Coach', 'Sim', 'Brain'].every(v => R.took[v][0].r === 1) && R.took.Scout[1].r === 2);
  /* the snake */
  claims = {}; const Q2 = { A: [{ key: 'x', side: 1 }, { key: 'y', side: 1 }], B: [{ key: 'y', side: 1 }, { key: 'x', side: 1 }], C: [{ key: 'z', side: 1 }, { key: 'y', side: 1 }, { key: 'w', side: 1 }] };
  R = B.draftRun(Q2, ['A', 'B', 'C'], claims, null, 0);
  T('snake order: round 1 A-B-C, round 2 C-B-A (C takes w only after its turn comes back)', claims.x[0].v === 'A' && claims.y[0].v === 'B' && claims.z[0].v === 'C' && claims.w[0].v === 'C' && claims.w[0].r === 2 && R.co.A[0].key === 'y' && R.co.B[0].key === 'x', JSON.stringify(claims));
  /* a Duel */
  claims = {}; R = B.draftRun({ A: [{ key: 'g', side: 'over' }], B: [{ key: 'g', side: 'under' }] }, ['A', 'B'], claims, null, 0);
  T('taking the other side of a claimed play makes a Duel: both keep it', R.took.A.length === 1 && R.took.B.length === 1 && B.draftDuel(claims, 'g', 'under').join() === 'A' && B.draftDuel(claims, 'g', 'over').join() === 'B');
  /* caps, rounds and claims kept from an earlier publish */
  claims = { g: [{ v: 'B', s: 'over', r: 1 }] }; R = B.draftRun({ A: [{ key: 'g', side: 'over' }, { key: 'h', side: 1 }, { key: 'i', side: 1 }] }, ['A'], claims, { A: 1 }, 6);
  T('a claim from earlier today stands (A co-signs B), and a cap of 1 stops after one claim', R.co.A[0].owner === 'B' && R.took.A.length === 1 && R.took.A[0].key === 'h' && !claims.i, JSON.stringify(R));
  R = B.draftRun({ A: [{ key: 'a', side: 1 }, { key: 'b', side: 1 }, { key: 'c', side: 1 }] }, ['A'], {}, null, 2);
  T('a round cap stops the draft', R.took.A.length === 2);

  /* props on the machine: Dec 6's Ryan Beasley 6+ REB+AST went out five times */
  const P = (voice, player, k, thr, cal, side) => ({ voice, sp: 'ncaab', player, k, thr, cal, side: side || 'over', team: 'WASH', fav: 'fav' });
  const today = [P('Scout', 'Ryan Beasley', 'ra', 6, 0.95), P('Judge', 'Ryan Beasley', 'ra', 6, 0.93), P('Coach', 'Ryan Beasley', 'ra', 7, 0.90), P('Sim', 'Ryan Beasley', 'ra', 6, 0.94), P('Brain', 'Ryan Beasley', 'ra', 6, 0.92),
    P('Judge', 'Wessler', 'reb', 7, 0.8), P('Sim', 'Wessler', 'reb', 7, 0.85), P('Coach', 'Pagotto', 'pts', 12, 0.7), P('Brain', 'Pagotto', 'pts', 12, 0.6, 'under'), P('Scout', 'Fade Guy', 'pts', 10, 0.99)];
  today[today.length - 1].fav = 'fade';
  const V = [{ voice: 'Sim', date: '2026-12-01', off: 1, hit: true }, { voice: 'Sim', date: '2026-12-02', off: 1, hit: true }, { voice: 'Scout', date: '2026-12-02', off: 1, hit: false }];
  const B2 = box({ cpropToday: () => today });
  B2.draftProps(V, D); const L = B2._lock();
  T('the order is best form first (Sim 2-0 first, Scout 0-1 last), kept for the day', L.ord[0] === 'Sim' && L.ord[L.ord.length - 1] === 'Scout' && L.dr === 1, JSON.stringify(L.ord));
  const owners = Object.entries(L.by).filter(([v, A]) => A.some(m => m.player === 'Ryan Beasley')).map(([v]) => v);
  T('Ryan Beasley REB+AST has one owner (the first in the order with it), any line', owners.join() === 'Sim', JSON.stringify(owners));
  T('…the other four co-sign it with the owner’s line', ['Judge', 'Coach', 'Brain', 'Scout'].every(v => (L.co[v] || []).some(m => m.player === 'Ryan Beasley' && m.owner === 'Sim' && m.okey === 'ncaab|Ryan Beasley|ra|6|over')), JSON.stringify(L.co));
  T('Wessler 7+ REB: the Judge reaches it in round 1 while the Sim is taking Beasley, so the Judge owns it and the Sim co-signs in round 2; Pagotto: the Coach over, the Brain under (a Duel)', L.by.Judge.some(m => m.player === 'Wessler') && L.co.Sim.some(m => m.player === 'Wessler' && m.owner === 'Judge') && L.by.Coach.some(m => m.player === 'Pagotto') && L.by.Brain.some(m => m.player === 'Pagotto' && m.side === 'under'));
  T('a fade is never drafted', !Object.values(L.by).flat().some(m => m.player === 'Fade Guy'));
  const before = JSON.stringify([L.by, L.co]); B2.draftProps(V, D);
  T('a second publish changes nothing (no double co-signs)', JSON.stringify([L.by, L.co]) === before, JSON.stringify(L.co));
  /* six slots: a character already holding six (from before this version) takes none */
  const B3 = box({ cpropToday: () => [P('Scout', 'New Guy', 'pts', 10, 0.9)] }); const L3 = B3.pubPropLock(D);
  L3.by.Scout = [1, 2, 3, 4, 5, 6].map(i => ({ key: 'ncaab|P' + i + '|pts|10|over', sp: 'ncaab', player: 'P' + i, k: 'pts', thr: 10, side: 'over' }));
  B3.draftProps([], D); T('six already held: no seventh', B3._lock().by.Scout.length === 6 && !B3._lock().by.Scout.some(m => m.player === 'New Guy'));

  /* games and the cards (after pubCharacters0) */
  const g = (pick, game, m, p, extra) => ({ kind: 'game', sp: 'nhl', game, m, gl: game, pick, price: -110, p, start: '2026-12-06T23:00:00Z', hit: null, push: false, ...(extra || {}) });
  const C = [{ v: 'Coach', name: 'The Coach', picks: [g('FLA +1.5', 'FLA@MTL', 'spread', 0.62)] }, { v: 'Sim', name: 'The Sim', picks: [g('FLA +2.5', 'FLA@MTL', 'spread', 0.7), g('Over 6.5', 'COL@NYR', 'total', 0.6)] },
    { v: 'Judge', name: 'The Judge', picks: [g('Under 6.5', 'COL@NYR', 'total', 0.66), g('NJ ML', 'NJ@PIT', 'ml', 0.58)] }];
  B2.draftNight(C, D, V);
  const by = Object.fromEntries(C.map(c => [c.v, c]));
  T('FLA side: one owner (the Sim, first in the order); the Coach’s FLA +1.5 moves to its co-signs', by.Sim.picks.some(p => p.pick === 'FLA +2.5') && !by.Coach.picks.length && by.Coach.cosign.filter(p => p.kind === 'game').length === 1 && by.Coach.cosign[0].owner === 'The Sim' && by.Coach.cosign[0].pick === 'FLA +1.5', JSON.stringify(by.Coach));
  T('COL@NYR total: Over (Sim) vs Under (Judge) is a Duel, both keep it', by.Sim.picks.find(p => p.pick === 'Over 6.5').duel.join() === 'The Judge' && by.Judge.picks.find(p => p.pick === 'Under 6.5').duel.join() === 'The Sim');
  const DP = B2.DRAFT();
  T('the recap: the order, claims, co-signs and Duels counted, each claim with its round and co-signers', DP.d === D && DP.order[0].name === 'The Sim' && DP.duels === 2 && DP.co === 4 && DP.picks.find(p => p.pick === 'FLA +2.5').co.join() === 'The Coach' && DP.picks.every(p => p.r >= 1), JSON.stringify({ co: DP.co, duels: DP.duels, n: DP.picks.length }));
  T('prop co-signs ride on the card with the owner’s line', by.Judge.cosign.some(p => p.kind === 'prop' && p.owner === 'The Sim' && /Ryan Beasley 6\+/.test(p.pick)) && by.Coach.cosign.some(p => p.kind === 'prop' && /Ryan Beasley 6\+/.test(p.pick)));
  const now = Date.parse('2026-12-06T18:00:00Z'), sealed = B2.draftPub(D, false, now), open = B2.draftPub(D, true, now);
  T('the recap is sealed off the beta: game claims until 30 minutes before, props until graded, with the claimer’s name only', sealed.picks.every(p => p.hidden && !p.pick && p.name) && open.picks.every(p => !p.hidden && p.pick), JSON.stringify(sealed.picks[0]));
  const late = B2.draftPub(D, false, Date.parse('2026-12-06T22:40:00Z'));
  T('…a game claim opens 30 minutes before its start; a prop stays sealed', late.picks.filter(p => p.kind === 'game').every(p => !p.hidden) && late.picks.filter(p => p.kind === 'prop').every(p => p.hidden));
  T('the same recap comes back on the next publish (claims kept)', (() => { const C2 = JSON.parse(JSON.stringify(C.map(c => ({ ...c, picks: [...c.picks, ...(c.cosign || []).filter(p => p.kind === 'game')], cosign: undefined })))); B2.draftNight(C2, D, V); return C2.find(c => c.v === 'Coach').cosign.some(p => p.pick === 'FLA +1.5'); })());

  /* the Signature Game SGP */
  const legs = [{ kind: 'game', m: 'spread', pick: 'WASH -3', p: 0.7, price: -110 }, { kind: 'game', m: 'spread', pick: 'WASH -4', p: 0.6, price: -110 }, { kind: 'game', m: 'total', pick: 'Under 140', p: 0.6, price: -110 },
    { kind: 'prop', player: 'A', k: 'pts', side: 'over', pick: 'A 10+ PTS', p: 0.8, price: -200 }, { kind: 'prop', player: 'A', k: 'pts', side: 'over', pick: 'A 12+ PTS', p: 0.7, price: -150 }, { kind: 'prop', player: 'A', k: 'reb', side: 'over', pick: 'A 5+ REB', p: 0.75, price: -150 },
    { kind: 'prop', player: 'A', k: 'ast', side: 'over', pick: 'A 3+ AST', p: 0.74, price: -150 }, { kind: 'prop', player: 'B', k: 'pts', side: 'over', pick: 'B 8+ PTS', p: 0.72, price: -150 }, { kind: 'game', m: 'ml', pick: 'WASH ML', p: 0.71, price: -160 }];
  const pk = B.draftSgpPick(legs);
  T('legs: one per market, one line per player and stat, two per player, no Under against its scoring overs', pk && pk.length === 5 && !pk.some(x => x.pick === 'WASH -4' || x.pick === 'A 12+ PTS' || x.pick === 'A 3+ AST' || x.pick === 'Under 140'), JSON.stringify(pk && pk.map(x => x.pick)));
  T('fewer than 5 legs: no SGP', B.draftSgpPick(legs.slice(0, 3)) === null);
  const M = B.draftSgpMath([{ p: 0.5, price: 100 }, { p: 0.5, price: 100 }, { p: 0.5, price: 100 }, { p: 0.5, price: 100 }, { p: 0.5, price: 100 }]);
  T('its chance (each leg multiplied) against the book (each price multiplied): 5 coin flips at +100 is 1 in 32, +3100, even money', M.oneIn === 32 && M.fair === 3100 && M.book === 3100 && M.edge === 0, JSON.stringify(M));
  T('a leg with no price: no book line', B.draftSgpMath([{ p: 0.5, price: null }]).book === null);
  const VS = [['WASH ML', 'ml', 0.71, -160], ['WASH -3', 'spread', 0.66, -110], ['Over 140', 'total', 0.62, -110]].map(([pick, market, cf, price]) => ({ voice: 'Scout', date: D, sp: 'ncaab', game: 'WASH@UTAH', market, pick, cf, price }));
  const CPS = [['A', 'pts', 10, 0.8], ['A', 'reb', 5, 0.75], ['B', 'pts', 8, 0.72], ['C', 'ast', 4, 0.7]].map(([player, k, thr, cal]) => ({ voice: 'Scout', d: D, sp: 'ncaab', player, k, thr, cal, team: 'WASH', side: 'over' }));
  const B4 = box({ roGet: k => (k === 'cp' ? CPS : []) });
  const S = B4.draftSgp('Scout', D, VS);
  T('its Signature SGP: its own calls on its best game, 5 to 7 legs, its chance and the book', S && S.game === 'WASH@UTAH' && S.n === 7 && S.legs.length === 7 && S.p > 0 && S.book != null && S.oneIn >= 1, JSON.stringify(S));
  T('…chosen once a day (kept in the store)', B4._lock().sg.Scout === 'ncaab|WASH@UTAH');
  T('…sealed with its game: hidden before the 30-minute mark, open after', B4.draftSgpSeal(S, now).hidden === true && !B4.draftSgpSeal(S, now).legs && B4.draftSgpSeal(S, Date.parse('2026-12-06T22:40:00Z')).legs.length === 7);
  T('another character with too few calls: none', B4.draftSgp('Judge', D, VS) === null);
} catch (e) { T('desk-draft unit', false, e.stack); }

/* the wiring */
try {
  const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8');
  T('pubCharacters drafts props before the cards and games after, then saves the store', /draftProps\(V,d\)[^\n]*pubCharacters0\(V,d\)[^\n]*draftNight\(val,d,V\)[^\n]*pubPropLockSave\(\)/.test(core));
  T('the market rides on a game pick only for the draft (stripped before the feed)', /m:mkNorm\(c\.market\)/.test(core) && /delete p\.m/.test(core));
  T('the old six-prop fill stands down once the draft has run', /if\(PL\.dr\|\|mine\.length>=(6|NP)\)break/.test(core));
  T('the store saves the draft with the six (claims, co-signs, order, SGP game)', /const\{dirty,\.\.\.keep\}=_PPL;set\(PUB_PROPLOCK,keep\)/.test(core));
  T('both feeds carry the recap (beta open; after the beta, sealed unless full)', /draft=draftPub\(d,true,now\)/.test(core) && /draft=draftPub\(d,full,now\)/.test(core) && /surgical,draft,/.test(core));
  T('co-signs and the Signature SGP are sealed like every call off the beta', /cosign:c\.cosign\.map\(seal\)/.test(core) && /sgp:draftSgpSeal\(c\.sgp,now\)/.test(core));
  T('pubSig watches co-signs, the SGP and the recap', /c\.cosign\|\|\[\]\)\.map\(p=>p\.hidden\?'h':p\.hit\)/.test(core) && /F\.draft\?F\.draft\.picks/.test(core));
  ['nfl', 'cfb', 'nba', 'ncaab', 'nhl', 'mlb'].forEach(p => { const h = fs.readFileSync(path.join(W, p + '.html'), 'utf8');
    T(p + '.html loads desk-draft.js after desk-sig.js, build 20261206b or later (same build on both), v3.5.57 or later', /desk-sig\.js\?v=(20261206[b-z]|202612(0[7-9]|[1-3]\d)[a-z])"><\/script>\n<script src="min\/desk-draft\.js\?v=\1"><\/script>/.test(h) && /BUILD v3\.5\.(\d{3,}|5[7-9]|[6-9]\d)/.test(h) && !/20261206a/.test(h)); });
  T('min/desk-draft.js is built', fs.existsSync(path.join(W, 'min/desk-draft.js')));
  T('shared.js: DESK_VER 3.5.57+, PAGE_BUILD 20261206b+ (a later PR may take the next letter)', /PAGE_BUILD='(20261206[b-z]|202612(0[7-9]|[1-3]\d)[a-z])',DESK_VER='3\.5\.(\d{3,}|5[7-9]|[6-9]\d)'/.test(fs.readFileSync(path.join(W, 'shared.js'), 'utf8')));
  const sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
  { const av = +((idx.match(/app\.js\?v=(\d+)/) || [])[1]), shv = +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]);   /* v114 · a later app moves both on together */
    { const sv = (app.match(/import\('\.\/sig\.js\?v=(\d+)'\)/) || [])[1]; T('app v113+: index, shell v117+ and the lazy sig.js (v2 or later) agree', av >= 113 && shv >= 117 && sw.includes(`'app.js?v=${av}'`) && +sv >= 2 && sw.includes(`'sig.js?v=${sv}'`)); } }
  T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
} catch (e) { T('wiring', false, e.stack); }

/* the page (desk/sig.js) */
(async () => {
  try {
    const { JSDOM } = require('jsdom');
    const html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
    const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(w) { w.__NO_GRADELOOP__ = true; w.__NO_BACKFILL__ = true; w.__NO_REOPEN__ = true; w.__NO_SYNC_LOOP__ = true;
      w.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); w.scrollTo = () => { }; w.alert = () => { }; w.confirm = () => true; w.localStorage.setItem('d4.setupDone', '1'); } }).window;
    await new Promise(r => setTimeout(r, 2500));
    T('the page loads Draft Night and the Signature SGP', w.eval('[typeof draftRun,typeof draftNight,typeof draftProps,typeof draftSgp,typeof draftPub,typeof pubSeal].join()') === 'function,function,function,function,function,function');
    const d = w.eval('today()'), st = new Date(Date.now() + 3 * 36e5).toISOString();
    w.__V = JSON.stringify([['Judge', 'BOS -4.5', 'spread', 0.66], ['Coach', 'BOS -5.5', 'spread', 0.62], ['Coach', 'Over 221.5', 'total', 0.6], ['Judge', 'Under 221.5', 'total', 0.61]].map(([voice, pick, market, cf], i) => ({ id: 'dn' + i, voice, sp: 'nba', game: 'NYK@BOS', market, pick, cf, price: -110, date: d })));
    w.eval(`(()=>{const V=JSON.parse(window.__V);const C=[{v:'Judge',name:'The Judge',picks:V.filter(x=>x.voice==='Judge').map(x=>({kind:'game',sp:x.sp,game:x.game,m:x.market,gl:x.game,pick:x.pick,price:x.price,p:x.cf,start:'${st}',hit:null,push:false}))},{v:'Coach',name:'The Coach',picks:V.filter(x=>x.voice==='Coach').map(x=>({kind:'game',sp:x.sp,game:x.game,m:x.market,gl:x.game,pick:x.pick,price:x.price,p:x.cf,start:'${st}',hit:null,push:false}))}];draftNight(C,today(),V);window.__C=JSON.stringify(C);})()`);
    const C = JSON.parse(w.__C), J = C.find(c => c.v === 'Judge'), Co = C.find(c => c.v === 'Coach');
    T('on the page: one owner for the BOS side (the Judge), the Coach co-signs; Over vs Under is a Duel', J.picks.some(p => p.pick === 'BOS -4.5') && Co.cosign.some(p => p.pick === 'BOS -5.5' && p.owner) && Co.picks.find(p => p.pick === 'Over 221.5').duel.length === 1, JSON.stringify(C));
    const S = JSON.parse(w.eval(`JSON.stringify(pubCharSealed(JSON.parse(window.__C),false,Date.now()))`));
    T('…off the beta a co-sign is sealed like every call', S.find(c => c.v === 'Coach').cosign.every(p => p.hidden && !p.pick));
    w.eval(`set('d4.pubbeta',false)`); const G = JSON.parse(w.eval('JSON.stringify(publicFeedCore(false))')), G2 = JSON.parse(w.eval('JSON.stringify(publicFeedCore(false,true))'));
    T('both feeds carry the draft root and no game pick leaks its market field', 'draft' in G && 'draft' in G2 && !(G2.characters || []).some(c => (c.picks || []).some(p => 'm' in p)), Object.keys(G).join(','));
    T('pubSig still builds', typeof w.eval('pubSig(publicFeedCore(false))') === 'string');
    global.document = { head: { appendChild() { } }, createElement: () => ({}) };
    const m = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(W, 'desk/sig.js'), 'utf8')));
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const H0 = { esc, odds: a => (a > 0 ? '+' : '') + a, clock: () => '4:30 PM', LEAGUE: { nhl: 'NHL', ncaab: 'College hoops' } };
    const F = { surgical: null, draft: { d: D, order: [{ v: 'Sim', name: 'The Sim' }, { v: 'Coach', name: 'The Coach' }], claims: 2, co: 4, duels: 1,
      picks: [{ kind: 'game', name: 'The Sim', sp: 'nhl', pick: 'FLA +2.5', price: -110, p: 0.7, r: 1, co: ['The Coach'], hit: null }, { hidden: true, kind: 'prop', sp: 'ncaab', name: 'The Coach', r: 2 }] } };
    let el = { innerHTML: '' }; m.paint({ ...H0, el, c: null, F });
    T('Cast list: Draft Night recap with the order, counts, rounds and co-signers; sealed rows stay sealed', /Draft Night/.test(el.innerHTML) && /1\. The Sim · 2\. The Coach/.test(el.innerHTML) && /<b>4<\/b> co-signs/.test(el.innerHTML) && /Round 1/.test(el.innerHTML) && /co-signed by The Coach/.test(el.innerHTML) && /Sealed prop/.test(el.innerHTML), el.innerHTML.slice(0, 600));
    const c = { v: 'Coach', cosign: [{ kind: 'game', sp: 'nhl', pick: 'FLA +1.5', price: -110, p: 0.62, owner: 'The Sim', hit: null }], picks: [{ kind: 'game', sp: 'nhl', pick: 'Under 6.5', p: 0.66, duel: ['The Sim'] }],
      sgp: { sp: 'ncaab', game: 'WASH@UTAH', gl: 'WASH@UTAH', n: 5, p: 0.1, oneIn: 10, fair: 900, book: 1200, edge: 0.3, legs: [1, 2, 3, 4, 5].map(i => ({ kind: 'prop', pick: 'Leg ' + i, p: 0.6, price: -110 })) } };
    el = { innerHTML: '' }; m.paint({ ...H0, el, c, F });
    T('character page: its Signature Game SGP (its chance, the book, the caveat), co-signs with the owner, Duels', /Signature Game SGP/.test(el.innerHTML) && /1 in 10/.test(el.innerHTML) && /\+1200/.test(el.innerHTML) && /move together/.test(el.innerHTML) && /backs The Sim/.test(el.innerHTML) && /Duel with The Sim/.test(el.innerHTML) && !/not official/.test(el.innerHTML), el.innerHTML.slice(0, 800));
    el = { innerHTML: '' }; m.paint({ ...H0, el, c: { v: 'X', sgp: { hidden: true, sp: 'ncaab', n: 6, unlockAt: 1 } }, F: {} });
    T('a sealed SGP shows as a sealed ticket', /Sealed ticket/.test(el.innerHTML) && !/Leg 1/.test(el.innerHTML));
    const words = (fs.readFileSync(path.join(W, 'desk/sig.js'), 'utf8') + SRC).replace(/\/\*[\s\S]*?\*\//g, '');
    T('no banned words on the page or in the machine’s strings', !/\b(lock|locks|guaranteed|risk-free)\b/i.test(words.replace(/pubPropLock|draftLock|PUB_PROPLOCK/g, '')) && !/Hobart|Oklahoma/.test(words), (words.match(/\b(lock|guaranteed|risk-free)\b/i) || [])[0]);
  } catch (e) { T('sig.js page', false, e.stack); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
