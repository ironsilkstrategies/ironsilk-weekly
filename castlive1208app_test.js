/* v127 · Dec 12 · the nightly audit (first seen Dec 8): on the Cast tab, the Surgical Slip, Draft Night, co-sign, Top 5 (picks and props)
   and Signature Game SGP legs read their games live (v116), but liveTick only fetched ESPN boards for the characters' own picks. A leg
   whose league and day nobody else asked for never got a score or a grade (SEA −6.5 sat ungraded after Monday Night Football, Dec 7).
   liveTick now asks for every open leg's board too. Sealed legs and graded legs ask for nothing. No browser: liveTick runs with stubs. */
const fs = require('fs'), path = require('path');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
const src = app.slice(app.indexOf('async function liveTick()'), app.indexOf('async function slateLive'));
const cp = (app.match(/const castPicks = .*\n/) || [''])[0];
T('liveTick and castPicks are where the test expects them', src.length > 500 && cp.length > 50);
const TD = '2026-12-07';
const feed = {
  today: { d: TD, picks: [] }, vip: {}, founder: { tix: [] },
  characters: [{ v: 'A', picks: [{ sp: 'soccer', game: 'X@Y', pick: 'X ML' }],
    cosign: [{ sp: 'ncaab', game: 'UL@TULN', pick: 'TULN ML', owner: 'Grinder' }],
    top5: [{ sp: 'mlb', game: 'NYY@BOS', pick: 'NYY ML' }],
    top5p: [{ sp: 'nhl', team: 'EDM', kind: 'prop', pick: 'McDavid 1+ pts' }],
    sgp: { sp: 'ncaaf', game: 'WSH@TEN', legs: [{ kind: 'prop', pick: 'Tony Pollard 10+ rush att' }, { pick: 'Under 40.5' }] } },
  { v: 'B', picks: [], sgp: { hidden: true, sp: 'cfl', n: 4 }, top5: [{ sp: 'ufl', game: 'A@B', pick: 'A ML', hit: true }] }],
  surgical: { ok: true, legs: [{ name: 'Scout', sp: 'nfl', game: 'SEA@CHI', pick: 'SEA -6.5' }, { name: 'Ghost', sp: 'wnba', hidden: true }] },
  draft: { picks: [{ r: 1, name: 'Scout', sp: 'nba', game: 'GSW@LAL', pick: 'GSW ML' }, { r: 2, name: 'Ghost', sp: 'mls', hidden: true }] }
};
const asked = new Map(); let boxed = [], painted = 0;
const S = { feed, tab: 'cast', live: {} };
const stubs = { S, AC: {}, deskDay: () => TD, propsAll: () => [], propLeg: () => ({}), vipPropLeg: () => ({}), liveOf: () => null, tkLegDay: () => TD,
  scores: async (sps, d) => { const s = asked.get(d) || new Set(); sps.forEach(x => s.add(x)); asked.set(d, s); }, tkAutoSave: async () => { }, liveRepaint: () => { },
  boxes: async legs => { boxed = legs; }, withGame: p => (p.game || !p.team ? p : { ...p, game: p.team + '@SEA' }), whenFree: f => { painted++; f(); }, render: () => { } };
const names = Object.keys(stubs);
const liveTick = new Function(...names, cp + src + '; return liveTick;')(...names.map(k => stubs[k]));
(async () => {
  try { await liveTick(); } catch (e) { T('liveTick runs', false, e.stack); }
  const day = asked.get(TD.replace(/-/g, '')) || new Set(), has = sp => day.has(sp);
  T('the characters\' own picks still ask for their board (as before)', has('soccer'), [...day]);
  T('a Surgical Slip leg asks for its board (SEA −6.5, NFL)', has('nfl'), [...day]);
  T('a Draft Night claim asks for its board', has('nba'), [...day]);
  T('a co-sign asks for its board', has('ncaab'), [...day]);
  T('a Top 5 pick asks for its board', has('mlb'), [...day]);
  T('a Top 5 prop asks for its board', has('nhl'), [...day]);
  T('the Signature Game SGP\'s legs ask for the SGP\'s own sport', has('ncaaf'), [...day]);
  T('sealed legs ask for nothing (a sealed Slip leg, a sealed Draft claim, a sealed SGP)', !has('wnba') && !has('mls') && !has('cfl'), [...day]);
  T('a leg the feed already graded asks for nothing', !has('ufl'), [...day]);
  T('every board is asked for on the card\'s day only', asked.size === 1, [...asked.keys()]);
  T('the Top 5 prop goes to the box scores with its game found by team', boxed.some(l => /McDavid/.test(l.pick || '') && l.game === 'EDM@SEA'), JSON.stringify(boxed.map(l => [l.pick, l.game])));
  T('the Cast tab repaints after the scores come in', painted > 0);
  /* versions and budget */
  const av = (idx.match(/app\.js\?v=(\d+)/) || [])[1];
  T('the app version moved past v126 and the offline shell carries the same one', +av >= 127 && sw.includes(`'app.js?v=${av}'`) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 131, [av]);
  T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
