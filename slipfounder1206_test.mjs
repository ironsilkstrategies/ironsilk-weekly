/* v3.5.60 · Dec 6, Chris (12:39 PM, the Cast page, founder account): "And why is this locked for me? I'm the fucking founder nothing should be locked from me".
   The Surgical Slip and Draft Night (waves 1 to 3, Dec 6) came after the members' card was built: its four lists of sections (the machine's
   hand-off, the autopilot's relay, the chat worker, the app's overlay) never carried them, so every member, the founder included, got the
   public page's sealed rows. And the autopilot's public page didn't seal them at all: its next update would have shown them early.
   No network: the worker's fetch is mocked. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
try {
  const C = await import(path.join(W, 'chat/card-lib.mjs')), Wk = await import(path.join(W, 'autopilot/worker.mjs')), Pu = await import(path.join(W, 'autopilot/pulse.mjs')), M = await import(path.join(W, 'desk/member.js'));
  const d = '2026-12-06', now = Date.parse('2026-12-06T18:39:00Z');   /* 12:39 PM CT */
  const leg = (v, sp, start, pick) => ({ v, name: 'The ' + v, chip: '', color: '#123', sp, lane: sp + ' lane', lrec: '10-2 +7u', game: 'A@B', gl: 'A@B', pick, price: -110, p: 0.6, start, unlockAt: Date.parse(start) - 30 * 60e3, hit: null, push: false });
  const surgical = { d, ok: true, n: 4, price: 1200, p: 0.1, oneIn: 10, ev: 0.3, stake: 0.25, legs: [leg('Scout', 'nfl', '2026-12-06T18:00Z', 'GB -6'), leg('Brain', 'ncaab', '2026-12-06T19:00Z', 'DUKE -4'), leg('Scorekeeper', 'nba', '2026-12-07T00:00Z', 'BOS -3'), leg('Closer', 'nhl', '2026-12-07T01:00Z', 'EDM ML')] };
  const dp = (name, sp, start, pick) => ({ kind: 'game', v: name, name, sp, game: 'A@B', pick, price: -110, start, r: 1 });
  const draft = { d, order: ['Brain', 'Scout'], co: [], duels: [], claims: 3, picks: [dp('The Brain', 'ncaab', '2026-12-06T20:00Z', 'UK +3'), dp('The Brain', 'nfl', '2026-12-06T21:25Z', 'DET -6.5'), dp('The Scout', 'nfl', '2026-12-06T18:00Z', 'GB -6')] };
  const chars = [{ v: 'Brain', name: 'The Brain', picks: [dp('The Brain', 'nba', '2026-12-07T00:00Z', 'BOS -3')], top5: [dp('The Brain', 'nba', '2026-12-07T00:00Z', 'BOS -3'), dp('The Brain', 'nfl', '2026-12-06T18:00Z', 'GB -6')], top5p: [], teams: [] }];
  const full = () => ({ v: 4, generated: now - 6e5, beta: true, member: true, today: { d, picks: [], props: [] }, parlay: null, vip: { top10: [] }, characters: JSON.parse(JSON.stringify(chars)), surgical: JSON.parse(JSON.stringify(surgical)), draft: JSON.parse(JSON.stringify(draft)), record: { w: 0, l: 0, pu: 0, u: 0 }, history: [] });
  const sealed = S => S.legs.map(l => l.hidden ? 'h' : 'o').join('');

  /* 1 · the four lists */
  T('the chat worker keeps the Surgical Slip and Draft Night in the members\' card', C.CARD_KEYS.includes('surgical') && C.CARD_KEYS.includes('draft'));
  const cc = C.cardClean({ card: full() });
  T('…and stores them when the phone or the autopilot hands them over', cc && cc.surgical && cc.surgical.legs.length === 4 && cc.draft && cc.draft.picks.length === 3, JSON.stringify(cc && Object.keys(cc)));
  const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8');
  T('the machine hands them over with the card', /\['today','parlay','vip','characters','board','founder','props','bloodlines','surgical','draft'\]\.forEach\(k=>\{if\(F\[k\]!=null\)card\[k\]=F\[k\];\}\)/.test(core));
  let sent = null; const n = await Pu.cardSend(full(), 'sig-1', { pushCode: 'code', fetch: async (u, i) => { sent = JSON.parse(i.body); return { ok: true, status: 200 }; } }, {});
  T('the autopilot relays them to the chat worker', n === 1 && sent && sent.card.surgical && sent.card.draft, JSON.stringify(sent && Object.keys(sent.card)));

  /* 2 · the founder (and every full plan) sees every leg */
  const own = C.cardFor(cc, { all: true, sp: [] }, now);
  T('the founder\'s card carries every Surgical Slip leg open', own && sealed(own.surgical) === 'oooo' && own.surgical.legs.every(l => l.pick), own && sealed(own.surgical));
  T('…and every Draft Night claim', own.draft.picks.every(p => !p.hidden && p.pick));
  const pubSealed = { ...full(), member: undefined, surgical: { ...surgical, legs: surgical.legs.map(l => ({ v: l.v, name: l.name, sp: l.sp, hidden: true, start: l.start, unlockAt: l.unlockAt })) } };
  M.CARD.c = own; const V = M.withCard(pubSealed);
  T('the app lays the members\' Surgical Slip over the public page\'s sealed one', sealed(V.surgical) === 'oooo' && V.draft.picks.every(p => !p.hidden), sealed(V.surgical));
  M.CARD.c = { ...own, today: { d: '2026-12-05' } };
  T('…only for the same card day', sealed(M.withCard(pubSealed).surgical) === 'hhhh'); M.CARD.c = null;

  /* 3 · a League Pass: its own league open, the rest as the public sees it */
  const nb = C.cardFor(cc, { all: false, sp: ['ncaab'] }, now);
  T('an NCAAB League Pass opens its own leg; NBA and NHL stay sealed until their time; NFL (past its time) is open',
    sealed(nb.surgical) === 'oohh' && nb.surgical.legs[2].name === 'The Scorekeeper' && !('pick' in nb.surgical.legs[2]), sealed(nb.surgical));
  T('…its Draft Night: its own claim open, another league\'s future claim sealed with its name kept', !nb.draft.picks[0].hidden && nb.draft.picks[1].hidden && nb.draft.picks[1].name === 'The Brain' && !nb.draft.picks[2].hidden);
  T('…and another league\'s Top 5 pick before its time is sealed', nb.characters[0].top5[0].hidden === true && !nb.characters[0].top5[1].hidden);

  /* 4 · the autopilot's public page: sealed until 30 minutes before each game, then open on time */
  const P = Wk.publicView(full(), {}, now);
  T('the public page from the autopilot seals the Surgical Slip legs whose games are more than 30 minutes off', sealed(P.surgical) === 'oohh', sealed(P.surgical));
  T('…a sealed leg names only its character and sport', (l => l.hidden && l.name === 'The Scorekeeper' && l.sp === 'nba' && !('pick' in l) && !('lane' in l) && l.unlockAt === Date.parse('2026-12-06T23:30:00Z'))(P.surgical.legs[2]), JSON.stringify(P.surgical.legs[2]));
  T('…Draft Night claims and the Top 5s are sealed the same way', P.draft.picks[0].hidden && P.draft.picks[1].hidden && !P.draft.picks[2].hidden && P.draft.claims === 3 && P.characters[0].top5[0].hidden && !P.characters[0].top5[1].hidden);
  const P2 = Wk.publicView(full(), {}, Date.parse('2026-12-07T00:35:00Z'));
  T('…and each opens at its time on the next update, without waiting for the phone', sealed(P2.surgical) === 'oooo' && P2.surgical.legs[3].pick === 'EDM ML', sealed(P2.surgical));
  const Mv = Wk.publicView(full(), {}, now, true);
  T('the members\' page from the autopilot leaves them open', sealed(Mv.surgical) === 'oooo' && Mv.draft.picks.every(p => !p.hidden));
  { const ge = (t, re, n) => (m => !!m && +m[1] >= n)(t.match(re)); /* later builds pass too */
  T('the app loads the new members\' overlay (member.js?v=3, app v115, or later)', ge(fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), /member\.js\?v=(\d+)/, 3) && ge(fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), /'member\.js\?v=(\d+)'/, 3) && ge(fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), /app\.js\?v=(\d+)/, 115)); }
} catch (e) { T('the test ran', false, e && e.stack || e); }
console.log(out.join('\n'));
const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
