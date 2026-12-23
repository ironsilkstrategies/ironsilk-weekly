/* v3.5.96 · Dec 23, Chris (ticket 1025889379, "8 legs past game day without a grade"): SA@NO and OKC@ATL tipped Dec 20 at 6 PM Central;
   the book stamped the pasted SGP Dec 21 (its own date, a day ahead after 6 PM). The sweeper asked ESPN for Dec 21-24 only, never the
   night before, so the 8 game lines sat ungraded, and the doctor offered games that weren't this one: "ESPN lists MEM@NO that day",
   "SA@BKN", "OKC@NO" (Dec 21 and Dec 23 games). Held: the sweep asks for the night before on a pasted book ticket, the 8 legs grade off
   the Dec 20 finals, and the doctor never offers a game from another day or one that shares a single team. */
const __PIN = Date.parse(process.env.PIN||'2026-12-23T16:00:00Z'), __SHIFT = __PIN - Date.now();
const __pinDate = (D) => { class PD extends D { constructor(...a) { if (!a.length) super(D.now() + __SHIFT); else super(...a); } static now() { return D.now() + __SHIFT; } } return PD; };
global.Date = __pinDate(Date);
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = process.env.WORKDIR || '/home/claude/work';
let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const TK = {"id": "ext1025889379", "date": "2026-12-21", "name": "Ticket #1025889379", "source": "mine", "imported": true, "stake": "2", "toWin": "808", "status": "Pending", "legs": [{"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "SA@NO", "pick": "Over 215.5", "id": "ext1025889379_1", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "SA@NO", "pick": "NO +15.5", "id": "ext1025889379_2", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "SA@NO", "pick": "SA -1.5", "id": "ext1025889379_4", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "SA@NO", "pick": "Under 235.5", "id": "ext1025889379_5", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "OKC@ATL", "pick": "ATL +7.5", "id": "ext1025889379_12", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "OKC@ATL", "pick": "Under 239.5", "id": "ext1025889379_13", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "OKC@ATL", "pick": "OKC +6.5", "id": "ext1025889379_15", "gdApprox": 1}, {"p": 0.5, "sport": "nba", "gameDate": "2026-12-21", "price": null, "book": "external", "game": "OKC@ATL", "pick": "Over 219.5", "id": "ext1025889379_17", "gdApprox": 1}, {"game": "DET@MIN", "pick": "DET +8.5", "p": 0.5, "sport": "nfl", "gameDate": "2026-12-20", "price": null, "book": "external", "id": "ext1025889379_21", "gdApprox": 1, "dayHealed": 1, "gid": "401873138"}, {"p": 0.5, "sport": "nfl", "gameDate": "2026-12-20", "price": null, "book": "external", "game": "DET@MIN", "pick": "Under 51.5", "id": "ext1025889379_24", "gdApprox": 1, "dayHealed": 1, "gid": "401873138"}], "p": 2.9802322387695312e-08};
const FIN0 = {"nfl:DET@MIN": {"sport": "nfl", "d": "2026-12-20", "a": 27, "h": 24, "h1a": 10, "h1h": 10, "p1a": 3, "p1h": 7, "ts": 1797870821566, "src": "espn", "st": "2026-12-21T01:20Z"}, "nba:MEM@NO": {"sport": "nba", "d": "2026-12-21", "a": 102, "h": 90, "h1a": 52, "h1h": 43, "p1a": 30, "p1h": 26, "ts": 1797964493840, "src": "espn", "st": "2026-12-22T01:00Z"}, "nba:MIL@SA": {"sport": "nba", "d": "2026-12-21", "a": 103, "h": 118, "h1a": 47, "h1h": 50, "p1a": 19, "p1h": 31, "ts": 1797964493840, "src": "espn", "st": "2026-12-22T01:00Z"}, "nba:POR@BKN": {"sport": "nba", "d": "2026-12-21", "a": 95, "h": 112, "h1a": 49, "h1h": 63, "p1a": 26, "p1h": 32, "ts": 1797909313166, "src": "espn", "st": "2026-12-22T00:30Z"}};
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
const sb = { '20261223': [['SA','BKN'],['OKC','NO'],['DET','ATL']], '20261221':[['MEM','NO'],['MIL','SA'],['POR','BKN']], '20261220':[['SA','NO','109','96'],['OKC','ATL','120','110']] };
const ev = (d,[a,h,as,hs]) => ({ id: d+a+h, date: (d==='20261220'?'2026-12-21T00:00Z':d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)+'T23:30Z'), competitions: [{ competitors: [{ homeAway: 'away', team: { abbreviation: a }, score: as||'0' }, { homeAway: 'home', team: { abbreviation: h }, score: hs||'0' }], status: { type: { state: as?'post':'pre', completed: !!as } } }], status: { type: { state: as?'post':'pre' } } });
function boot(sb, FIN) { return new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) { x.Date = __pinDate(x.Date); x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true;
  x.fetch = (u) => { u = String(u); if(/scoreboard/.test(u)) (global.__U=global.__U||[]).push(u.match(/dates=(\d+)/)&&u.match(/dates=(\d+)/)[1]); let j = {}; const m = u.match(/basketball\/nba\/scoreboard\?dates=(\d{8})/); if (m) j = { events: (sb[m[1]]||[]).map(g=>ev(m[1],g)) };
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(j), text: () => Promise.resolve(JSON.stringify(j)) }); };
  x.scrollTo = () => {}; x.alert = () => {}; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1');
  x.localStorage.setItem('d4.locked', JSON.stringify([TK])); x.localStorage.setItem('d4.allfinals', JSON.stringify(FIN)); } }).window; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pass(sb) { global.__U = []; const w = boot(sb, FIN0); await sleep(3000);
  try { await w.eval('gradeSweep({force:true,user:true})'); } catch (e) { } await sleep(1500);
  for (let k = 0; k < 6; k++) { w.eval(`(get(LS.locked,[])||[]).forEach(t=>t.legs.forEach(l=>{try{gradeLeg(l,t.date)}catch(e){}}))`); await sleep(300); }
  const G = JSON.parse(w.eval(`JSON.stringify((get(LS.locked,[])||[])[0].legs.map(l=>{const t=(get(LS.locked,[])||[])[0];let r=null;try{r=gradeLeg(l,t.date)}catch(e){};let D=null;try{D=legDiagnose(l,t)}catch(e){};return {g:l.game,d:l.gameDate,pk:l.pick,hit:r&&r.hit,push:r&&r.push,msg:D&&D.msg,code:D&&D.code}}))`));
  w.close(); return { G, asked: [...new Set(global.__U)] }; }
(async () => { try {
  const A = await pass(sb);
  T('the sweep asks ESPN for Dec 20, the night before the ticket\'s date', A.asked.includes('20261220'), A.asked.join(','));
  const want = { 'Over 215.5': false, 'NO +15.5': true, 'SA -1.5': true, 'Under 235.5': true, 'ATL +7.5': false, 'Under 239.5': true, 'OKC +6.5': true, 'Over 219.5': true, 'DET +8.5': true, 'Under 51.5': true };
  A.G.forEach(g => T(`${g.g} ${g.pk} grades off the Dec 20 final`, g.hit === want[g.pk], JSON.stringify(g)));
  /* the game really missing from ESPN: the doctor names that day's games as a question, never a "Match to" another day's */
  const sb2 = { ...sb, '20261220': [] }; const B = await pass(sb2);
  const sa = B.G.filter(g => g.g === 'SA@NO');
  T('no "Match to" for a game that shares one team (MEM@NO, MIL@SA)', sa.every(g => g.code !== 'rekey'), JSON.stringify(sa.map(g => g.code)));
  T('no Dec 23 game offered for a Dec 21 leg (SA@BKN, OKC@NO, DET@ATL)', !B.G.some(g => /SA@BKN|OKC@NO|DET@ATL/.test(g.msg || '')), JSON.stringify(B.G.map(g => g.msg)));
} catch (e) { T('ran', false, e.stack); }
  console.log(out.join('\n')); console.log(`${out.filter(x => x.startsWith('PASS')).length} pass / ${out.filter(x => x.startsWith('FAIL')).length} fail`); process.exit(0); })();
