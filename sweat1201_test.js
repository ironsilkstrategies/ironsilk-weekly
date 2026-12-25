/* v3.6.2 · Dec 1, Chris: "Yeah start all 6" (Next Level Kit #9, the Sweat Board). A full-screen live view of every open ticket:
   one lane per leg, a big cash-chance dial, and the hedge check promoted to a banner at the top, loud once the last leg goes live.
   It informs only: nothing on it places or links to a bet. */
const fs = require('fs'); const path = require('path'); const W = '/home/claude/work'; const { JSDOM, VirtualConsole } = require('jsdom');
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 500))); };
const S = require(path.join(W, 'desk-sweat.js'));

/* ── 1 · the pure parts ── */
T('pre-game chance: the ticket\'s own number wins', S.sweatPre({ p: .31, legs: [{ p: .5 }] }) === .31);
T('pre-game chance: else the legs multiply (p, or the price when there is no p)', Math.abs(S.sweatPre({ legs: [{ p: .6 }, { price: -150 }] }) - .36) < 1e-9, S.sweatPre({ legs: [{ p: .6 }, { price: -150 }] }));
T('pre-game chance: a leg with no number and no price leaves it unknown', S.sweatPre({ legs: [{ p: .6 }, { pick: 'X' }] }) === null);
T('dial colour: cashed, busted, hot 60+, warm 30–59, cold under 30, unknown', [S.sweatTone(1), S.sweatTone(0), S.sweatTone(.6), S.sweatTone(.3), S.sweatTone(.29), S.sweatTone(null)].join() === 'cash,bust,hot,warm,cold,none');
{ const H = S.sweatHedgeState;
  T('hedge: one leg left and it is live → the window, loud', JSON.stringify(H([{ st: 'won' }, { st: 'live' }])) === '{"window":true,"last":1,"live":true}');
  T('hedge: one leg left, not started yet → the window, waiting', H([{ st: 'pre' }, { st: 'won' }, { st: 'push' }]).window === true && H([{ st: 'pre' }, { st: 'won' }]).live === false);
  T('hedge: a lost leg, two legs open, or a single bet → no window', !H([{ st: 'lost' }, { st: 'live' }]).window && !H([{ st: 'live' }, { st: 'pre' }]).window && !H([{ st: 'live' }]).window); }
T('what riding is worth: chance × payout − stake', Math.abs(S.sweatHedgeEV(.6, 53.14, 10) - 21.884) < 1e-9 && S.sweatHedgeEV(null, 50, 10) === null);
{ const v = (id, o) => ({ id, legs: [], ...o });
  const O = S.sweatOrder([v('pre', { next: '2026-12-01T03:00Z' }), v('live50', { live: true, chance: .5 }), v('hwpre', { hedge: { window: true, live: false } }), v('live80', { live: true, chance: .8 }), v('hwlive', { hedge: { window: true, live: true } })]).map(x => x.id).join();
  T('order: hedge window with the last leg live, hedge window waiting, live by chance, then the rest', O === 'hwlive,hwpre,live80,live50,pre', O);
  const t = S.sweatTotals([{ money: { stake: 10, payout: 53.14 }, legs: [{ st: 'live' }, { st: 'won' }] }, { money: null, legs: [{ st: 'live' }] }]);
  T('strip: open tickets, money riding and what it could collect (staked tickets only), live legs', t.open === 2 && t.riding === 10 && Math.abs(t.collect - 53.14) < 1e-9 && t.staked === 1 && t.live === 2, JSON.stringify(t)); }

/* ── 2 · the real page ── */
const NOW = Date.parse('2026-12-01T02:30:00Z');   /* Nov 30, 8:30 PM CT */
const team = (ab, name) => ({ id: ab, abbreviation: ab, shortDisplayName: name, displayName: name, name, location: name });
const ev = (id, date, a, h, state, as, hs, per = 0, clock = null, det = '') => ({ id, date, competitions: [{ status: { period: per, clock, type: { state, shortDetail: det || (state === 'post' ? 'Final' : '7:00 PM CST') } },
  competitors: [{ homeAway: 'away', team: a, score: as == null ? '' : String(as), linescores: [] }, { homeAway: 'home', team: h, score: hs == null ? '' : String(hs), linescores: [] }] }] });
const NBA = [ev('n1', '2026-12-01T00:30Z', team('ATL', 'Atlanta Hawks'), team('BOS', 'Boston Celtics'), 'in', 70, 82, 3, 300, '5:00 - 3rd'),
  ev('n2', '2026-12-01T00:00Z', team('PHX', 'Phoenix Suns'), team('UTA', 'Utah Jazz'), 'post', 118, 101, 4),
  ev('n3', '2026-12-01T03:30Z', team('LAL', 'Los Angeles Lakers'), team('GSW', 'Golden State Warriors'), 'pre')];
const NHL = [ev('h1', '2026-12-01T01:30Z', team('MIN', 'Minnesota Wild'), team('CHI', 'Chicago Blackhawks'), 'in', 2, 1, 2, 600, '10:00 - 2nd'),
  ev('h2', '2026-12-01T00:00Z', team('VAN', 'Vancouver Canucks'), team('BOS', 'Boston Bruins'), 'post', 1, 4, 3)];
const D0 = '2026-11-30';
const leg = (sport, game, pick, price, p) => ({ id: sport + game + pick, sport, game, pick, price, p, gameDate: D0 });
const TICKETS = [
  { id: 101, date: D0, name: 'Hedge me', source: 'mine', stake: '10', toWin: '43.14', legs: [leg('nba', 'PHX@UTA', 'PHX ML', -200, .66), leg('nba', 'ATL@BOS', 'BOS ML', -180, .62)] },
  { id: 102, date: D0, name: '🎟 Forge · Safe', source: 'mine', stake: null, legs: [leg('nhl', 'MIN@CHI', 'MIN ML', -150, .74), leg('nba', 'LAL@GSW', 'LAL ML', 120, .71)] },
  { id: 103, date: D0, name: 'Late one', source: 'mine', legs: [leg('nhl', 'VAN@BOS', 'BOS ML', -250, .78), leg('nba', 'LAL@GSW', 'GSW ML', -130, .72)] },
  { id: 104, date: D0, name: 'Dog bite', source: 'mine', stake: '5', toWin: '20', legs: [leg('nhl', 'VAN@BOS', 'VAN ML', 200, .40), leg('nba', 'PHX@UTA', 'PHX ML', -200, .66)] },
  { id: 105, date: D0, name: 'Early cash', source: 'mine', archived: true, archivedAt: NOW - 3600e3, legs: [{ ...leg('nhl', 'VAN@BOS', 'BOS ML', -250, .78), manual: { hit: true, push: false, at: NOW - 3600e3 } }, { ...leg('nba', 'PHX@UTA', 'PHX ML', -200, .66), manual: { hit: true, push: false, at: NOW - 3600e3 } }] },
  { id: 108, date: D0, name: 'Waiting game', source: 'mine', stake: '8', toWin: '14.00', legs: [leg('nba', 'PHX@UTA', 'PHX ML', -200, .66), leg('nba', 'LAL@GSW', 'GSW ML', -130, .72)] },
  { id: 106, date: '2026-11-25', name: 'Old stuck', source: 'mine', legs: [{ ...leg('nfl', 'XXX@YYY', 'YYY ML', -110, .5), gameDate: '2026-11-25' }, { ...leg('nfl', 'AAA@BBB', 'BBB ML', -110, .5), gameDate: '2026-11-25' }] },
  { id: 107, date: D0, name: 'System parlay', source: 'system', legs: [leg('nba', 'ATL@BOS', 'BOS ML', -180, .62), leg('nhl', 'MIN@CHI', 'MIN ML', -150, .74)] }];
function page(url, tickets, extra) {
  let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
  html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
  const errs = []; const vc = new VirtualConsole(); vc.on('jsdomError', e => errs.push(String(e && e.message || e)));
  const out = { errs, urls: [], wake: { req: 0, rel: 0 }, buzz: 0 };
  out.w = new JSDOM(html, { runScripts: 'dangerously', url, pretendToBeVisual: true, virtualConsole: vc, beforeParse(x) {
    const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD;
    x.__NO_GRADELOOP__ = true; x.__NO_BACKFILL__ = true; x.__NO_SYNC_LOOP__ = true; x.__NO_REOPEN__ = true;
    x.fetch = (u) => { u = String(u); const m = u.match(/sports\/(basketball|hockey)\/(nba|nhl)\/scoreboard\?dates=(\d{8})/);
      if (m) { out.urls.push(u); const evs = m[3] === '20261130' ? (m[2] === 'nba' ? NBA : NHL) : []; return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ events: JSON.parse(JSON.stringify(evs)) }) }); }
      return Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, json: () => Promise.resolve({}), text: () => Promise.resolve('{}') }); };
    Object.defineProperty(x.navigator, 'wakeLock', { value: { request: () => { out.wake.req++; return Promise.resolve({ release: () => { out.wake.rel++; return Promise.resolve(); } }); } }, configurable: true });
    x.navigator.vibrate = () => { out.buzz++; return true; };
    x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.prompt = () => null;
    x.localStorage.setItem('d4.setupDone', '1'); x.localStorage.setItem('d4.locked', JSON.stringify(tickets));
    if (extra) extra(x); } }).window;
  out.E = s => out.w.eval(s); return out;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => { try {
  const P = page('https://ironsilkweekly.com/nba.html', TICKETS); const { w, E, errs } = P; await wait(2500); const e0 = errs.length;
  T('the clock reads Nov 30 (Central)', E('today()') === D0, E('today()'));
  const nav = [...w.document.querySelectorAll('header nav button')].map(b => b.textContent);
  /* v3.5.118 · 🎬 Share (🎬 Socials until Dec 25) sits beside ☀ Deck, so the row reads Deck, Share, Paste, Sweat */
  T('📡 Sweat sits in every sport page\'s header, right after 📋 Paste (Deck, Share, Paste, Sweat)', nav.slice(0, 4).join('|') === '☀ Deck|🎬 Share|📋 Paste|📡 Sweat', JSON.stringify(nav.slice(0, 6)));
  const qr = w.document.getElementById('snapQuick'); const qb = [...(qr ? qr.querySelectorAll('button') : [])].map(b => b.textContent.replace(/\s+/g, ' ').trim());
  T('on a phone it also rides in the quick row under Refresh everything: Deck, Sweat, Paste', JSON.stringify(qb) === JSON.stringify(['☀ Command Deck', '📡 Sweat', '📋 Paste shots']), JSON.stringify(qb));
  E('sweatOpen()'); await E('sweatPull()');
  const L = w.document.getElementById('sweatLayer');
  T('it opens full screen over the page', !!L && /Sweat/.test(L.querySelector('.swTitle').textContent) && /[?&]sweat=1/.test(w.location.search), w.location.search);
  T('the phone is asked to keep the screen awake while it\'s open', P.wake.req === 1, JSON.stringify(P.wake));
  T('it pulled live scores (the same ESPN pull My Games uses)', P.urls.some(u => /nba\/scoreboard\?dates=20261130/.test(u)) && P.urls.some(u => /nhl\/scoreboard\?dates=20261130/.test(u)), JSON.stringify(P.urls));
  const cards = [...L.querySelectorAll('.swCard:not(.done)')].map(c => c.querySelector('.swName').textContent);
  T('open tickets: mine, still alive, about today; hedge window live first, then live, then the waiting window', JSON.stringify(cards) === JSON.stringify(['Hedge me', 'Late one', 'Waiting game', '🎟 Forge · Safe']), JSON.stringify(cards));
  T('the old ungraded one and the tracked system ticket aren\'t cards, and a filed-away ticket is never open', !/Old stuck|System parlay/.test([...L.querySelectorAll('.swCard .swName')].map(x => x.textContent).join('|')) && !L.querySelector('.swCard:not(.done)[data-id="105"]'));
  const A = L.querySelector('.swCard[data-id="101"]');
  const lanes = [...A.querySelectorAll('.swLane')].map(x => x.className.replace('swLane ', '') + ':' + x.querySelector('.swBadge').textContent);
  T('one lane per leg: Suns ML won (final 118–101), Celtics ML live', JSON.stringify(lanes) === '["won:WON","live:LIVE"]' && /118/.test(A.querySelectorAll('.swLane')[0].textContent) && /FINAL/.test(A.querySelectorAll('.swLane')[0].textContent), JSON.stringify(lanes));
  T('the live lane shows the score, the clock and its live chance to hit', /ATL\s*70\s*–\s*82\s*BOS/.test(A.querySelectorAll('.swLane')[1].querySelector('.swGame').textContent) && /5:00 - 3rd/.test(A.textContent) && /\d+%\s*to hit/.test(A.querySelectorAll('.swLane')[1].textContent), A.querySelectorAll('.swLane')[1].textContent);
  const lc = E(`(()=>{const t=get(LS.locked,[]).find(x=>x.id===101);return liveTicketChance({...t,p:sweatPre(t)}).p})()`);
  T('the dial is the live cash chance (liveTicketChance), rounded', A.querySelector('.swDialV b').textContent.replace('%', '') === String(Math.round(lc * 100)), A.querySelector('.swDialV b').textContent + ' vs ' + lc);
  T('…with its move from pre-game', /[▲▼]\d+ from 41/.test(A.querySelector('.swDialV').textContent), A.querySelector('.swDialV').textContent);
  T('stake and payout on the card ($10 → $53.14)', /\$10\.00/.test(A.querySelector('.swMoney').textContent) && /\$53\.14/.test(A.querySelector('.swMoney').textContent), A.querySelector('.swMoney').textContent);
  const B = L.querySelector('.swCard[data-id="102"]');
  T('a Forge ticket with no stake says where to set it', /No stake set/.test(B.querySelector('.swMoney').textContent) && /PREGAME|\d{1,2}:\d\d/.test(B.querySelectorAll('.swLane')[1].querySelector('.swBadge').textContent), B.querySelector('.swMoney').textContent + ' | ' + B.querySelectorAll('.swLane')[1].querySelector('.swBadge').textContent);
  /* the hedge check */
  const HW = [...L.querySelectorAll('.swHw')];
  T('hedge check banners sit above the tickets, one per ticket with a leg left', HW.length === 3 && L.querySelector('.swHw').compareDocumentPosition(L.querySelector('.swCard')) & 4, HW.length);
  const H1 = HW[0]; const I = JSON.parse(E(`JSON.stringify(hedgeInfo(get(LS.locked,[]).find(x=>x.id===101)))`));
  T('the last leg is live, so the banner is loud: LAST LEG LIVE, red edge', H1.classList.contains('hot') && /LAST LEG LIVE/.test(H1.querySelector('.swHwTag').textContent) && /Hedge me/.test(H1.textContent), H1.className);
  T('it shows the leg live: Celtics ML, 70–82, 3rd quarter, chance to hit', /BOS ML/.test(H1.querySelector('.swHwLeg').textContent) && /70–82/.test(H1.textContent) && /\d+%\s*to hit/.test(H1.querySelector('.swHwNow').textContent));
  const opt = k => H1.querySelector('.swOpt.' + k); const $ = x => '$' + x.toFixed(2);
  T('lock profit = the existing hedge math (hedgeInfo)', I.lock > 0 && opt('lock').querySelector('b').textContent === '+' + $(I.lock) && opt('lock').textContent.includes('Bet ' + $(I.Heq)), opt('lock') && opt('lock').textContent + ' vs ' + JSON.stringify(I));
  T('protect the stake = hedgeInfo too', opt('prot').querySelector('b').textContent === '+' + $(I.ifWin) && opt('prot').textContent.includes('Bet ' + $(I.Hbe)));
  T('ride it: +payout−stake or −stake, and what riding is worth on the live chance', opt('ride').querySelector('b').textContent === '+' + $(I.P - I.S) && /or −\$10\.00 if it misses/.test(opt('ride').textContent) && /Worth [+−-]?\$?[\d.]+|Worth \+\$/.test(opt('ride').textContent), opt('ride').textContent);
  T('the other side is named and priced honestly (assumed −110 when no line is loaded)', /ATL ML at -110/.test(H1.textContent) && /assumed at −110/.test(H1.textContent), H1.querySelector('.swHwFoot').textContent);
  T('it informs only: says TheDesk places nothing, and has no button or link that bets', /places nothing/.test(H1.textContent) && !H1.querySelector('button') && ![...H1.querySelectorAll('a')].some(a => /^https?:/.test(a.getAttribute('href') || '')), H1.innerHTML.slice(0, 200));
  T('the phone buzzed once for the live last leg (not again on repaint)', P.buzz === 1 && (E('sweatRender(true)'), P.buzz === 1), P.buzz);
  T('three hedge tiles read as two plus one wide (Ride it across the bottom)', H1.querySelector('.swOpts').classList.contains('n3'));
  const H3 = HW[2]; const I3 = JSON.parse(E(`JSON.stringify(hedgeInfo(get(LS.locked,[]).find(x=>x.id===108)))`));
  T('a waiting leg with a stake stays compact: lock, protect and ride in one row', H3.classList.contains('mini') && /Waiting game/.test(H3.textContent) && H3.querySelector('.swMini') && !H3.querySelector('.swOpt') && H3.querySelector('.swMini').textContent.includes('+' + $(I3.ifWin)) && H3.querySelector('.swMini').textContent.includes('+' + $(I3.P - I3.S)) && /places nothing/.test(H3.textContent), H3.textContent.slice(0, 240));
  H3.click(); const H3b = w.document.querySelectorAll('#sweatLayer .swHw')[2];
  T('…and a tap opens the full tiles, with the bet sizes', !H3b.classList.contains('mini') && !!H3b.querySelector('.swOpt.prot') && H3b.textContent.includes('Bet ' + $(I3.Hbe)), H3b.className);
  const NEG = E(`sweatHedgeHtml({id:'z',name:'Thin one',hedge:{live:true,info:{lock:0,ifWin:-2.65,Hbe:9,Heq:5,P:14.15,S:8,oppLabel:'LAL ML',opp:-110,assumed:true,real:true},q:.72,leg:{sp:'nba',pick:'GSW ML',price:-130,st:'live',aw:'LAL',hm:'GSW',a:50,h:52,clock:'2nd'}}})`);
  T('when covering the stake would lose money even if it hits, that tile is dropped and it says why (never "+−$")', !/PROTECT THE STAKE/.test(NEG) && /cost more than this ticket wins/.test(NEG) && !/\+−/.test(NEG) && /swOpts n1/.test(NEG), NEG.slice(0, 300));
  H3b.click(); T('…another tap folds it back', w.document.querySelectorAll('#sweatLayer .swHw')[2].classList.contains('mini'));
  const H2 = HW[1];
  T('a last leg not started yet: the banner waits (ONE LEG LEFT), no red edge', !H2.classList.contains('hot') && /ONE LEG LEFT/.test(H2.textContent) && /Late one/.test(H2.textContent), H2.textContent.slice(0, 160));
  T('no stake on it: the banner asks for the stake instead of guessing', /Set the stake on My Tickets/.test(H2.textContent) && !H2.querySelector('.swOpt'), H2.textContent);
  /* the strip, notes, settled */
  const st = [...L.querySelectorAll('.swStat b')].map(b => b.textContent);
  T('the strip: 4 open, $18.00 riding, $75.14 could collect (unstaked tickets add nothing)', JSON.stringify(st) === '["4","$18.00","$75.14"]', JSON.stringify(st));
  T('the live line counts the legs in play (Celtics, Wild)', /2 LEGS IN PLAY/.test(L.querySelector('.swLive').textContent), L.querySelector('.swLive').textContent);
  T('the old ungraded ticket is counted, not shown', /1 older ticket is still waiting on a grade/.test(L.textContent));
  T('the system ticket is one tap away', /1 tracked system ticket is live too/.test(L.textContent));
  const done = [...L.querySelectorAll('.swCard.done')];
  const dn = id => done.find(x => x.dataset.id === id);
  T('settled in the last day: Dog bite stamped BUSTED, no lanes', dn('104') && dn('104').querySelector('.swStamp.bust') && !dn('104').querySelector('.swLane'), done.map(x => x.textContent.slice(0, 60)).join(' | '));
  T('…and a ticket the grader already filed away still shows there, stamped CASHED', done.length === 2 && dn('105') && dn('105').querySelector('.swStamp.cash'), done.length);
  E('sweatShowAll(true)');
  T('Show them: the system ticket joins the board', !!w.document.querySelector('#sweatLayer .swCard[data-id="107"]') && /Just mine/.test(w.document.getElementById('sweatLayer').textContent));
  E('sweatShowAll(false)');
  T('…and Just mine takes it back off', !w.document.querySelector('#sweatLayer .swCard[data-id="107"]'));
  T('the 📡 Sweat tab and the phone button get a red live dot', !!w.document.querySelector('.sweatTabBtn .swDot') && !!w.document.querySelector('#snapQuick .sweatQBtn .swDot'));
  T('each dial sweeps to its value (data-to on every arc)', [...w.document.querySelectorAll('#sweatLayer .swArc')].every(a => a.getAttribute('data-to') != null));
  /* the deck's button */
  E('sweatClose()');
  T('closing removes it, stops the timers, lets the screen sleep and cleans the address', !w.document.getElementById('sweatLayer') && E('SWEAT.timer===null&&SWEAT.pull===null') && P.wake.rel === 1 && !/sweat=1/.test(w.location.search), JSON.stringify([P.wake, w.location.search]));
  E('deckOpen()'); const db = [...w.document.querySelectorAll('#deckLayer .dkB')].find(b => /Sweat/.test(b.textContent));
  T('the Command Deck has a 📡 Sweat button', !!db);
  db.click(); T('…which opens the board over the deck', !!w.document.getElementById('sweatLayer') && getComputedStyleZ(w));
  E('sweatToTickets()');
  T('My Tickets link closes the board and the deck and opens My Tickets', !w.document.getElementById('sweatLayer') && !w.document.getElementById('deckLayer') && w.document.getElementById('v-tickets').classList.contains('on'));
  T('no errors along the way', errs.length === e0, errs.slice(e0).join(' | '));
  /* ?sweat=1 and an empty board */
  const Q = page('https://ironsilkweekly.com/nba.html?sweat=1', []); await wait(2500);
  const L2 = Q.w.document.getElementById('sweatLayer');
  T('?sweat=1 opens it on load', !!L2);
  T('no tickets: it says how to get one there, no banner, strip at 0', L2 && /Nothing to sweat/.test(L2.textContent) && !L2.querySelector('.swHw') && L2.querySelector('.swStat b').textContent === '0' && /QUIET/.test(L2.textContent), L2 && L2.textContent.slice(0, 200));
  T('no errors on the empty board', Q.errs.length === 0, Q.errs.join(' | '));
} catch (e) { T('test ran', false, String(e && e.stack || e).slice(0, 900)); }
  console.log(`\n${pass}/${pass + fail} passed`); process.exit(fail ? 1 : 0); })();
function getComputedStyleZ(w) { const s = w.document.getElementById('sweatCss').textContent; return /#sweatLayer\{position:fixed;inset:0;z-index:9100/.test(s) && /#deckLayer\{position:fixed;inset:0;z-index:9000/.test(w.document.getElementById('deckCss').textContent); }
