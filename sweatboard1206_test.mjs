/* app v114 · THE SWEAT BOARD FOR MEMBERS. Dec 6, Chris: "can we bring the sweat room function to the subscribers as a feature on the public
   app… that would be dope if they could track their tickets the same way as I do on the machine". desk/sweat.js draws #sweat from what a
   member tracks on My tickets (and their D$ bets, and the owner's LongShots); app.js hands it the live data it already keeps. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url'; import { createRequire } from 'module';
const W = path.dirname(fileURLToPath(import.meta.url)); let pass = 0, fail = 0;
const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400))); };
const near = (a, b, e = 1e-6) => a != null && Math.abs(a - b) < e;
const M = await import(pathToFileURL(path.join(W, 'desk/sweat.js')).href);
const { preOf, chanceOf, tone, hedgeState, hedgeMath, rideEV, order, totals, view, matchLeg, matchTicket, gradePick, html, build, money } = M;

/* ── 1 · the dial: pre-game chance, live chance, settled ── */
{ const L = [{ st: 'pre', p0: 0.5 }, { st: 'pre', p0: 0.6 }];
  T('pre-game chance multiplies every leg', near(preOf({ legs: L }), 0.3));
  T('no leg prices: the ticket’s own odds', near(preOf({ p0: 0.2, legs: [{ st: 'pre' }, { st: 'pre' }] }), 0.2));
  T('nothing known: no number', preOf({ legs: [{ st: 'pre' }] }) == null && chanceOf({ legs: [{ st: 'pre' }] }) == null);
  T('a leg won doubles a 50% leg out of the chance', near(chanceOf({ legs: [{ st: 'won', p0: 0.5 }, { st: 'pre', p0: 0.6 }] }), 0.6));
  T('a live leg moves it by live over pre-game', near(chanceOf({ legs: [{ st: 'live', p0: 0.5, q: 0.8 }, { st: 'pre', p0: 0.6 }] }), 0.48));
  T('a lost leg: 0', chanceOf({ legs: [{ st: 'won', p0: 0.5 }, { st: 'lost', p0: 0.6 }] }) === 0);
  T('every leg won or pushed: 1', chanceOf({ legs: [{ st: 'won' }, { st: 'push' }] }) === 1);
  /* a typed ticket with odds +300 and one priced leg: the unpriced leg takes what the odds leave */
  const t = { p0: 0.25, legs: [{ st: 'won', p0: 0.5 }, { st: 'pre' }] }; T('unpriced legs share what the ticket odds leave (won the priced half → 50%)', near(chanceOf(t), 0.5), chanceOf(t));
  T('tones: cash, bust, hot, warm, cold, none', tone(1) === 'cash' && tone(0) === 'bust' && tone(0.7) === 'hot' && tone(0.4) === 'warm' && tone(0.1) === 'cold' && tone(null) === 'none'); }

/* ── 2 · the hedge check: the machine's math (shared.js hedgeInfo) ── */
{ T('hedge window: 2+ legs, none lost, exactly one open', hedgeState([{ st: 'won' }, { st: 'live' }]).window === true && hedgeState([{ st: 'won' }, { st: 'live' }]).live === true
    && !hedgeState([{ st: 'live' }]).window && !hedgeState([{ st: 'won' }, { st: 'pre' }, { st: 'pre' }]).window && !hedgeState([{ st: 'lost' }, { st: 'pre' }]).window);
  T('a typed leg with no game still counts as the leg left', hedgeState([{ st: 'won' }, { st: 'own' }]).window === true && hedgeState([{ st: 'won' }, { st: 'own' }]).live === false);
  const H = hedgeMath(100, 10, -110), dh = 1 + 100 / 110;
  T('$10 to collect $100, other side −110: lock and protect the way the machine does', near(H.Heq, 100 / dh) && near(H.lock, 100 - 10 - 100 / dh) && near(H.Hbe, 10 / (dh - 1)) && near(H.ifWin, 100 - 10 - 10 / (dh - 1)), H);
  T('no stake or no price: no math', hedgeMath(100, 0, -110) == null && hedgeMath(100, 10, 50) == null);
  T('riding is worth chance × payout − stake', near(rideEV(0.3, 100, 10), 20) && rideEV(null, 100, 10) == null);
  const v = view({ id: 'a', unit: '$', stake: 10, payout: 100, legs: [{ st: 'won', p0: 0.5 }, { st: 'live', p0: 0.5, q: 0.6, opp: 120, oppReal: true, oppLabel: 'BUF ML' }] });
  T('a $ ticket with one leg left carries the hedge, priced from its other side', v.hedge && v.hedge.window && v.hedge.live && near(v.hedge.info.opp, 120) && v.hedge.oppReal, v.hedge);
  const d = view({ id: 'b', unit: 'D$', stake: 10, payout: 100, legs: [{ st: 'won' }, { st: 'live', q: 0.6 }] });
  T('D$ bets get no hedge banner (play money)', d.hedge == null);
  const f = view({ id: 'c', unit: '$', stake: 10, payout: 100, legs: [{ st: 'won' }, { st: 'pre' }] });
  T('other side unknown: −110, said so', f.hedge.info.opp === -110 && !f.hedge.oppReal); }

/* ── 3 · order and the strip ── */
{ const V = [{ id: 'x', legs: [{ st: 'pre', start: '2026-12-07T01:00:00Z' }] }, { id: 'y', legs: [{ st: 'live', q: 0.2, p0: 0.5 }, { st: 'pre', p0: 0.5 }] }, { id: 'z', legs: [{ st: 'won', p0: 0.5 }, { st: 'live', q: 0.6, p0: 0.5 }] }, { id: 'w', legs: [{ st: 'live', q: 0.9, p0: 0.5 }, { st: 'pre', p0: 0.5 }] }].map(view);
  T('last leg live first, then live tickets by chance, then the rest', order(V).map(v => v.id).join('') === 'zwyx', order(V).map(v => v.id).join(''));
  const S = totals([{ unit: '$', stake: 10, payout: 60, legs: [{ st: 'live' }] }, { unit: 'D$', stake: 100, payout: 250, legs: [] }, { unit: '$', stake: 5, payout: 20, legs: [{ st: 'live' }, { st: 'live' }] }]);
  T('the strip never adds real money and D$ together', S.open === 3 && S.live === 3 && S.usd.riding === 15 && S.usd.collect === 80 && S.dd.riding === 100 && S.dd.collect === 250, S);
  T('money reads $ to the cent, D$ plain', money(12.5, '$') === '$12.50' && money(1500, 'D$') === 'D$1,500' && money(-3, '$') === '−$3.00'); }

/* ── 4 · legs they type find tonight's game ── */
const at = h => Date.parse('2026-12-06T00:00:00Z') + h * 36e5;
const G = [
  { sp: 'nfl', t: at(18), a: { ab: 'KC', name: 'Kansas City Chiefs', nick: 'Chiefs' }, h: { ab: 'BUF', name: 'Buffalo Bills', nick: 'Bills' } },
  { sp: 'nba', t: at(24), a: { ab: 'LAL', name: 'Los Angeles Lakers', nick: 'Lakers' }, h: { ab: 'SAC', name: 'Sacramento Kings', nick: 'Kings' } },
  { sp: 'nhl', t: at(24), a: { ab: 'LA', name: 'Los Angeles Kings', nick: 'Kings' }, h: { ab: 'DAL', name: 'Dallas Stars', nick: 'Stars' } },
  { sp: 'ncaab', t: at(23), a: { ab: 'UK', name: 'Kentucky Wildcats', nick: 'Wildcats' }, h: { ab: 'LOU', name: 'Louisville Cardinals', nick: 'Cardinals' } },
  { sp: 'ncaab', t: at(25), a: { ab: 'ARIZ', name: 'Arizona Wildcats', nick: 'Wildcats' }, h: { ab: 'UCLA', name: 'UCLA Bruins', nick: 'Bruins' } },
  { sp: 'nba', t: at(48), a: { ab: 'LAL', name: 'Los Angeles Lakers', nick: 'Lakers' }, h: { ab: 'DEN', name: 'Denver Nuggets', nick: 'Nuggets' } }];
{ const m = (s, o) => matchLeg(s, G, o);
  T('“Bills -3” → BUF -3 on KC@BUF', JSON.stringify(m('Bills -3')) === JSON.stringify({ sp: 'nfl', game: 'KC@BUF', start: new Date(at(18)).toISOString(), pick: 'BUF -3' }), m('Bills -3'));
  T('the price on the end is left off: “Chiefs +3 -110” → KC +3', (m('Chiefs +3 -110') || {}).pick === 'KC +3');
  T('“Buffalo Bills ML” and “Bills moneyline” → BUF ML', (m('Buffalo Bills ML') || {}).pick === 'BUF ML' && (m('Bills moneyline') || {}).pick === 'BUF ML');
  T('a bare team → its moneyline: “Lakers” → LAL ML (their next game)', (m('Lakers') || {}).pick === 'LAL ML' && (m('Lakers') || {}).game === 'LAL@SAC');
  T('the abbreviation works: “KC ML +120”', (m('KC ML +120') || {}).pick === 'KC ML');
  T('both teams + a total → the game total: “Chiefs/Bills Over 44.5”', (m('Chiefs/Bills Over 44.5') || {}).pick === 'Over 44.5' && (m('Chiefs vs Bills u44.5') || {}).pick === 'Under 44.5');
  T('one team + a total is a team total: not graded here', m('Bills Over 24.5') == null);
  T('“Kings ML” fits Sacramento (NBA) and LA (NHL): not sure, left to mark', m('Kings ML') == null);
  T('“Wildcats +4” fits two schools: left; “Kentucky +4.5” is sure → UK +4.5', m('Wildcats +4') == null && (m('Kentucky +4.5') || {}).pick === 'UK +4.5');
  T('two different games named: left', m('Bills and Lakers ML') == null);
  T('a player prop names no team it can grade: left', m('Kaprizov 3+ SOG') == null && m('Over 221.5') == null);
  T('games that started more than 4 hours before it was tracked are skipped', (m('Lakers', { after: at(30) }) || {}).game === 'LAL@DEN');
  const t = { ts: at(12), legs: [{ src: 'own', pick: 'Bills -3', price: -110 }, { src: 'own', pick: 'Kaprizov 3+ SOG', price: null }, { src: 'pick', sp: 'nba', game: 'LAL@SAC', pick: 'LAL ML' }] };
  const n = matchTicket(t, { days: [{ d: '2026-12-06', games: G }] });
  T('a typed ticket keeps its words and gains the game it grades on', n === 1 && t.legs[0].pick === 'Bills -3' && t.legs[0].sp === 'nfl' && t.legs[0].game === 'KC@BUF' && t.legs[0].ref === 'm:BUF -3' && !t.legs[1].sp && !t.legs[2].ref, t.legs);
  T('the saved fields fit the account’s limits (sp 8, game 24, start 30, ref 120)', t.legs[0].sp.length <= 8 && t.legs[0].game.length <= 24 && t.legs[0].start.length <= 30 && t.legs[0].ref.length <= 120);
  T('gradePick reads the matched pick back; desk picks and unmatched legs have none', gradePick(t.legs[0]) === 'BUF -3' && gradePick(t.legs[1]) === '' && gradePick(t.legs[2]) === ''); }

/* ── 5 · the board from a member's account (app.js's live data faked) ── */
const now = Date.now(), iso = h => new Date(now + h * 36e5).toISOString();
function fakeA(me, extra = {}) {
  const live = { 'nfl|KC@BUF': { a: 17, h: 20, state: 'in', detail: '3rd 4:12', id: '1' }, 'nba|LAL@SAC': { a: 0, h: 0, state: 'pre', id: '2' }, 'nhl|LA@DAL': { a: 3, h: 1, state: 'post', id: '3' } };
  const items = [];
  (me.tickets || []).forEach(t => items.push({ k: 'mine', t, on: !t.done, ts: t.ts }));
  (me.bets || []).forEach(b => items.push({ k: 'dd', t: b, on: b.status === 'open', ts: b.ts }));
  return { S: { tab: 'sweat', feed: extra.feed === undefined ? { beta: true } : extra.feed, slate: null }, AC: { me }, CFG: { deskTz: 'America/Chicago' },
    liveOf: x => live[`${x.sp}|${x.game}`] || null, liveQ: x => (/BUF/.test(x.pick) ? 0.3 : 0.7), propNow: () => null, boxes: async () => { }, scores: async () => { },
    legAuto: (l) => (l.sp === 'nhl' ? 'hit' : null), tkLegDay: () => '2026-12-06', tixItems: () => items, ddLeg: l => ({ sp: l.sp, game: l.game, pick: l.pick, price: l.price, start: l.t ? new Date(l.t).toISOString() : '' }),
    effTicket: t => t, tkSave: async () => true, acctPass: () => (extra.out ? null : { token: 'x', name: 'Sam' }), joinUrl: () => 'https://whop.com/x', whenFree: f => f(), ab: (sp, x) => String(x).toUpperCase(),
    loadSlate: async () => { }, deskDay: () => '2026-12-06', whenLabel: () => 'Tonight 7:00 PM' }; }
{ const me = { tickets: [
    { id: 't1', ts: now - 36e5, title: 'Sunday 3-leg', stake: 10, odds: 600, legs: [{ src: 'own', pick: 'Bills -3', price: -110, sp: 'nfl', game: 'KC@BUF', start: iso(-2), ref: 'm:BUF -3' }, { src: 'pick', sp: 'nhl', game: 'LA@DAL', pick: 'LA ML', price: 120 }, { src: 'own', pick: 'Kaprizov 3+ SOG', price: null }] },
    { id: 't2', ts: now - 36e5, legs: [{ src: 'pick', sp: 'nba', game: 'LAL@SAC', pick: 'LAL ML', price: -150, start: iso(3) }] }],
    bets: [{ id: 'b1', ts: now, status: 'open', stake: 100, dec: 2.5, legs: [{ sp: 'nba', game: 'LAL@SAC', pick: 'LAL ML', price: -150, t: now + 3 * 36e5 }] }] };
  const A = fakeA(me), B = build(A), t1 = B.open.find(x => x.id === 'mt1'), dd = B.open.find(x => x.id === 'db1');
  T('every open ticket and D$ bet is on the board', B.open.length === 3 && t1 && dd, B.open.map(x => x.id));
  T('a typed leg matched to its game: live, scored, with its live chance; the words stay theirs', t1.legs[0].st === 'live' && t1.legs[0].pick === 'Bills -3' && t1.legs[0].a === 17 && t1.legs[0].h === 20 && near(t1.legs[0].q, 0.3) && t1.legs[0].clock === '3rd 4:12', t1.legs[0]);
  T('a desk pick graded by the app shows WON with its final', t1.legs[1].st === 'won' && t1.legs[1].final === true);
  T('a typed leg with no game: theirs to mark', t1.legs[2].st === 'own');
  T('stake × the ticket’s odds = what it pays', near(t1.payout, 70) && t1.real === true);
  T('D$ bet: stake × its odds, in D$', dd.unit === 'D$' && near(dd.payout, 250));
  const H = html({ ...B, gate: '', at: now, now, tz: 'America/Chicago' });
  T('the page: title, the strip, a card per ticket, a lane per leg', /Sweat <span>Board/.test(H) && /sw-strip/.test(H) && (H.match(/class="sw-card/g) || []).length === 3 && (H.match(/class="sw-lane /g) || []).length === 5, [(H.match(/class="sw-card/g) || []).length, (H.match(/class="sw-lane /g) || []).length]);
  T('the hedge check sits on top for the ticket with one leg left… not yet: two legs still open', !/HEDGE CHECK/.test(H));
  T('real money and D$ stay apart in the strip', /\$10\.00/.test(H) && /\$70\.00/.test(H) && /Also riding D\$100 in Desk Dollars/.test(H));
  T('says it places nothing and is for 21+', /TheDesk places no bets\. 21\+/.test(H));
  /* the typed leg gets marked hit → one leg left (Bills, live) → the hedge check, loud */
  me.tickets[0].legs[2].res = 'hit'; const H2 = html({ ...build(A), gate: '', at: now, now, tz: 'America/Chicago' });
  T('one leg left and live: HEDGE CHECK · LAST LEG LIVE, lock / protect / ride, and the place-nothing line', /HEDGE CHECK · LAST LEG LIVE/.test(H2) && /LOCK PROFIT/.test(H2) && /PROTECT THE STAKE/.test(H2) && /RIDE IT/.test(H2) && /TheDesk shows the math only\. It places nothing\./.test(H2), H2.slice(0, 1500));
  T('other side unknown on the Slate: assumed at −110 and said so', /assumed at −110/.test(H2)); }

/* ── 6 · who gets it ── */
{ const me = { tickets: [] };
  const g = f => html({ open: [], settled: [], gate: f, now, tz: 'America/Chicago', join: 'https://whop.com/x' });
  T('signed out: sign in', /Sign in to sweat your tickets/.test(g('signin')));
  T('after the beta, a non-member gets the members card with Join', /The Sweat Board is for members/.test(g('members')) && /Join VIP/.test(g('members')));
  T('nothing open: how to track one', /Nothing to sweat/.test(html({ open: [], settled: [], gate: '', now, tz: 'America/Chicago' })));
  const src = fs.readFileSync(path.join(W, 'desk/sweat.js'), 'utf8');
  T('the gate: owner or member (any plan) after the beta, everyone signed in during it', /beta === false && !entitled\(me\)/.test(src) && /import \{ entitled \} from '\.\/member\.js\?v=2'/.test(src)); }

/* ── 7 · wired into the app ── */
{ const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), rooms = fs.readFileSync(path.join(W, 'desk/rooms.js'), 'utf8');
  T('#sweat is a tab with its view, its title and its own section', /'tix', 'sweat'/.test(app) && /sweat: viewSweat/.test(app) && /sweat: 'Sweat Board — TheDesk'/.test(fs.readFileSync(new URL('./desk/gates.js', import.meta.url), 'utf8')) && /<section class="view" id="v-sweat" aria-label="Sweat Board" hidden><\/section>/.test(idx));
  T('sweat.js loads only when the board opens', /import\('\.\/sweat\.js\?v=\d+'\)/.test(app) && !/from '\.\/sweat\.js/.test(app));
  T('leaving the tab stops its timers and wake lock', /if \(S\.tab === 'sweat' && tab !== 'sweat' && SWM\) SWM\.stop\(\);/.test(app));
  T('the scores loop repaints it', /else if \(S\.tab === 'sweat'\) viewSweat\(\);/.test(app));
  T('My tickets → Active opens it', /data-go="sweat"/.test(app));
  T('typed legs are matched on Track it, and grade themselves after', /\(await swLoad\(\)\)\.matchTicket\(t, S\.slate\)/.test(app) && /const gp = l\.src === 'own' && \/\^m:\/\.test\(l\.ref\) && l\.ref\.slice\(2\)/.test(app) && /pick: gp \|\| l\.pick/.test(app));
  T('Rooms lists it', /\['sweat', 'Sweat Board', 'Your open tickets, live'\]/.test(rooms) && /import\('\.\/rooms\.js\?v=([5-9]|\d\d)'\)/.test(app));
  const av = (idx.match(/app\.js\?v=(\d+)/) || [])[1];
  T('phones load it: app.js v114+, rooms v5, sweat.js in a new offline shell', +av >= 114 && sw.includes(`'app.js?v=${av}'`) && /'sweat\.js\?v=\d+'/.test(sw) && /'rooms\.js\?v=([5-9]|\d\d)'/.test(sw) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 118);
  T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  T('no account change needed: a typed leg’s game rides fields the account already keeps (sp, game, start, ref)', (() => { const w = fs.readFileSync(path.join(W, 'chat/worker.mjs'), 'utf8'); return /src: l\.src === 'pick' \|\| l\.src === 'prop' \? l\.src : 'own'|ref:/.test(w); })()); }

/* ── 8 · drawn in a page (jsdom, when it's installed) ── */
{ let JSDOM = null; try { JSDOM = createRequire(import.meta.url)('jsdom').JSDOM; } catch (e) { }
  if (!JSDOM) console.log('SKIP the jsdom paint check (jsdom not installed here)');
  else { const dom = new JSDOM('<!doctype html><section id="v-sweat"></section>'); const G0 = globalThis; G0.document = dom.window.document;
    const el = dom.window.document.getElementById('v-sweat');
    const D = { open: [{ id: 'q', kind: 'mine', name: 'Two-leg', unit: '$', stake: 10, payout: 40, real: true, odds: 300, legs: [{ sp: 'nfl', aw: 'KC', hm: 'BUF', pick: 'Bills -3', st: 'won', p0: 0.5 }, { sp: 'nba', aw: 'LAL', hm: 'SAC', pick: 'LAL ML', st: 'live', q: 0.55, p0: 0.6, a: 50, h: 48, clock: 'Q3 2:00' }] }], settled: [], gate: '', at: now, now, tz: 'America/Chicago', buzz: false };
    M.paint(el, D);
    T('painted: the board, its style once, one card, the hedge banner', !!el.querySelector('.sw') && dom.window.document.querySelectorAll('#sweatCss').length === 1 && el.querySelectorAll('.sw-card').length === 1 && !!el.querySelector('.sw-hw.hot'));
    T('the dial says the cash chance in words for screen readers', /Cash chance \d+ percent/.test(el.querySelector('.swd').getAttribute('aria-label')));
    M.paint(el, D); T('once the dials have swept, the same data paints nothing new (no flicker every 5 seconds)', M.paint(el, D) === false);
    delete G0.document; } }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
