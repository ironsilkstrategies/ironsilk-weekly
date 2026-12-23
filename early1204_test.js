/* v3.5.52 · Dec 4, Chris: "how is a game won that hasn't started or the eval hasn't been ran yet? Or the slow modes when I try to use
   command deck it gets glitchy… I was unable to go on the public site and see everything from my founder account… my quick pick and
   build a ticket features were unavailable". What each fix promises:
   1. A football game that hasn't started is never graded from an earlier final of the same two teams (a title-game rematch).
   2. A Best pick graded before its game started goes back to pending, ledger entry too; nothing grades before the start.
   3. The Command Deck doesn't rebuild itself when nothing changed, and waits while it's being touched.
   4. The Today tab's strength numbers are kept until the ledger changes; a packed write doesn't re-read the whole ledger.
   5. The hand-off to the worker always carries the members' form (board, founder, VIP blocks); the public page doesn't.
   6. The "70%+" labels read the day's floor (62% from Dec 1). */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = __dirname;
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 400)}`);
const NOW = '2026-12-04T20:00:00Z';   /* 2 PM CT, the LT@GASO title game kicks at 6 PM */
let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) {
  const RD = x.Date; const T0 = RD.now(); class FD extends RD { constructor(...a) { super(...(a.length ? a : [RD.parse(NOW) + (RD.now() - T0)])); } static now() { return RD.parse(NOW) + (RD.now() - T0); } } x.Date = FD;
  x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, json: () => Promise.resolve({}), text: () => Promise.resolve('') });
  x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
const E = c => w.eval(c);
setTimeout(async () => { try {
  /* 1 · the rematch: Week 10's final (LT 20, GASO 31) on file in a week snapshot, tonight's game not played */
  E(`set('d4.ncaafarc',{'w2026-10':{ts:Date.parse('2026-10-28T15:00:00Z'),rows:[{id:'401700001',game:'LT@GASO',v:2,graded:true}],finals:{'401700001':{a:20,h:31}}}});`);
  const g1 = E(`JSON.stringify(gradeLeg({sport:'ncaaf',game:'LT@GASO',pick:'GASO ML',gameDate:'2026-12-04'},'2026-12-04'))`);
  T('tonight\'s LT@GASO is not graded from the October final of the same matchup', !/"hit":(true|false)/.test(g1 || ''), g1);
  /* the same week snapshot, stamped with the game's day (3.5.52 rows): it grades on its own day only */
  E(`set('d4.ncaafarc',{'w2026-15':{ts:Date.parse('2026-12-01T15:00:00Z'),rows:[{id:'401700099',game:'LT@GASO',d:'2026-12-04',v:2,graded:true}],finals:{'401700099':{a:14,h:28}}}});`);
  const g2 = JSON.parse(E(`JSON.stringify(gradeLeg({sport:'ncaaf',game:'LT@GASO',pick:'GASO ML',gameDate:'2026-12-04'},'2026-12-04'))`) || 'null');
  T('a final stamped with tonight\'s date grades tonight\'s pick', g2 && g2.hit === true, JSON.stringify(g2));
  const g3 = E(`JSON.stringify(gradeLeg({sport:'ncaaf',game:'LT@GASO',pick:'GASO ML',gameDate:'2026-12-11'},'2026-12-11'))`);
  T('…and never a pick on another day', !/"hit":(true|false)/.test(g3 || ''), g3);
  /* an older row with no day, in a snapshot started this week: still read (rows written before 3.5.52) */
  E(`set('d4.ncaafarc',{'w2026-15':{ts:Date.parse('2026-12-01T15:00:00Z'),rows:[{id:'401700099',game:'LT@GASO',v:2,graded:true}],finals:{'401700099':{a:14,h:28}}}});`);
  const g4 = JSON.parse(E(`JSON.stringify(gradeLeg({sport:'ncaaf',game:'LT@GASO',pick:'GASO ML',gameDate:'2026-12-04'},'2026-12-04'))`) || 'null');
  T('an undated row in this week\'s snapshot still grades (older rows keep working)', g4 && g4.hit === true, JSON.stringify(g4));
  E(`set('d4.ncaafarc',{});`);
  /* a game on today's slate that hasn't started: no score, even if an archive has one */
  const g5 = E(`(()=>{const G=sportGames('nba');const g={id:'9001',away:{abbr:'SA'},home:{abbr:'SAC'},start:'2026-12-05T03:00:00Z',status:'Scheduled',abstract:'pre'};G.push(g);
    set('d4.nbaarc',{'2026-12-04':[{gid:'1',game:'SA@SAC',awayScore:99,homeScore:90}]});const r=gradeLeg({sport:'nba',game:'SA@SAC',pick:'SA ML',gameDate:'2026-12-04',gid:'9001'},'2026-12-04');G.pop();set('d4.nbaarc',{});return JSON.stringify(r);})()`);
  T('a game still scheduled on today\'s slate has no result', !/"hit":(true|false)/.test(g5 || ''), g5);
  /* 2 · a Best pick graded before its start goes back to pending, and its ledger entry with it */
  E(`set('d4.best5log',{'2026-12-04':{picks:[{sp:'ncaaf',game:'LT@GASO',pick:'GASO ML',price:-170,main:true,start:'2026-12-05T00:00:00Z',hit:true},{sp:'nba',game:'A@B',pick:'B ML',price:-120,main:true,start:'2026-12-04T01:00:00Z',hit:false}]}});
     {const V=get(VOICES_KEY,[])||[];V.push({id:'best|ncaaf|LT@GASO|2026-12-04|GASO ML',voice:'Best',sp:'ncaaf',date:'2026-12-04',graded:true,hit:true,units:0.59});set(VOICES_KEY,V);}
     best5Grade();`);
  const L = JSON.parse(E(`JSON.stringify(get('d4.best5log',{}))`))['2026-12-04'].picks;
  T('the early WON on GASO ML is cleared (back to pending)', L[0].hit == null && !L[0].push, JSON.stringify(L[0]));
  T('…a pick whose game was already played keeps its result', L[1].hit === false, JSON.stringify(L[1]));
  T('…and its "Best" ledger entry is gone, so the record can\'t count it', !E(`(get(VOICES_KEY,[])||[]).some(x=>x.id==='best|ncaaf|LT@GASO|2026-12-04|GASO ML')`));
  T('a pick whose game hasn\'t started reads as not started', E(`best5NotYet({start:'2026-12-05T00:00:00Z'})`) === true && E(`best5NotYet({start:'2026-12-04T01:00:00Z'})`) === false);
  T('the grade check lists nothing when the results agree with the finals', E(`best5Recheck(14).length`) === 0);
  /* 3 · the Command Deck */
  E(`deckOpen()`); const box = w.document.getElementById('deckLayer'); const first = box.firstChild;
  E(`deckRender()`); T('Command Deck: a refresh with nothing new keeps the same screen (no rebuild under his finger)', box.firstChild === first);
  E(`DECK.say={t:'Filed NBA',cls:'ok'};deckRender()`); T('…and rebuilds when something did change', box.firstChild !== first && /Filed NBA/.test(box.innerHTML));
  E(`DECK.touch=Date.now()`); T('…the timer waits while the deck is being touched', E(`deckIdle(document.getElementById('deckLayer'))`) === false);
  E(`DECK.touch=0`); T('…and goes back to refreshing once it isn\'t', E(`deckIdle(document.getElementById('deckLayer'))`) === true);
  E(`deckClose()`);
  /* 4 · the Today tab's numbers are kept until the ledger changes */
  T('Today: the official-call pool is kept between renders', E(`(()=>{const a=recPool('all','off'),b=recPool('all','off');return a!==b&&a.length===b.length&&recPool('all','off').length===a.length;})()`));
  T('…and is read fresh after a ledger write', E(`(()=>{const n=recPool('all','all').length;const V=get(VOICES_KEY,[]);V.push({id:'t|x',voice:CHAR_ORDER[0],sp:'nba',date:'2026-12-01',market:'ml',graded:true,hit:true,price:-110});set(VOICES_KEY,V);return recPool('all','all').length===n+1;})()`));
  T('a packed write keeps the read-only copy (no second read of the whole ledger)', E(`(()=>{const V=get(VOICES_KEY,[]);V.push({id:'t|y'});set(VOICES_KEY,V);const a=roGet(VOICES_KEY,[]);wbFlushNow();return roGet(VOICES_KEY,[])===a;})()`));
  /* 5 · the members' card */
  const pub = JSON.parse(E(`JSON.stringify(Object.keys(publicFeedCore(true)))`)), mem = JSON.parse(E(`JSON.stringify(Object.keys(publicFeedCore(true,true)))`));
  T('after the beta the public page carries no board or founder block', !pub.includes('board') && !pub.includes('founder'), pub.join());
  T('the members\' form always carries them (Quick Pick and the ticket builder need the board)', mem.includes('board') && mem.includes('founder') && mem.includes('vip'), mem.join());
  T('the hand-off to the worker carries the members\' form', E(`(()=>{const o=tgwPayload({d:today(),feedOnly:true});return 'board' in (o.feed||{})&&'founder' in o.feed;})()`));
  T('publishing a locked card the worker hasn\'t had today hands it over (once every 5 minutes at most)', E(`(()=>{set('d4.tgworker',true);set('d4.tgwlast',null);set('d4.tgwtry',0);let n=0;const D=deskWorkerSync;deskWorkerSync=()=>{n++;return Promise.resolve({ok:true});};
      deskCardDue(today());deskCardDue(today());set('d4.tgwlast',{d:today(),ts:Date.now()});set('d4.tgwtry',0);deskCardDue(today());deskWorkerSync=D;return n===1;})()`));
  Object.assign(process.env, { AUTOPILOT_KEY: 'k', TG_BOT_TOKEN: 't', GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'g' });
  const Wk = await import(path.join(W, 'autopilot/worker.mjs'));
  const d = '2026-12-04', now = Date.parse('2026-12-05T08:30:00Z');   /* 2:30 AM CT: the desk's day is still the 4th */
  const feed = { beta: true, today: { d, picks: [{ sp: 'nba', game: 'SA@SAC', pick: 'SA ML', price: -120, start: d + 'T23:30:00Z' }] }, board: { d, games: [] }, history: [], record: { w: 1, l: 0, u: 0.5 } };
  const st = { v: 1, posts: { [d]: { d, feedOnly: true, st: {}, sent: {}, worker: true, feed, site: { repo: 'x/y', path: 'public/picks.json', tok: '' } } } };
  const reqs = []; const fetchM = async (u, o = {}) => { reqs.push({ u: String(u), m: o.method || 'GET', b: o.body }); return { ok: true, status: 200, json: async () => ({ sha: 'abc' }), text: async () => '' }; };
  await Wk.publishPublic(st, { fetch: fetchM, now, pushCode: 'c'.repeat(24), tg: async () => ({ ok: true }) });
  const cardReq = reqs.find(r => /\/acct\/card\/put$/.test(r.u));
  T('worker: between midnight and 5 AM the members\' card still goes out for the desk\'s day', !!cardReq, JSON.stringify(reqs.map(r => r.m + ' ' + r.u)));
  T('…and it carries the board', !!cardReq && /"board"/.test(cardReq.b || ''));
  const site = reqs.find(r => r.m === 'PUT' && /public\/picks\.json/.test(r.u));
  T('worker: the public copy it writes has no board', !site || !/"board"/.test(Buffer.from(JSON.parse(site.b).content, 'base64').toString()));
  /* 6 · the labels */
  T('labels: the official floor reads 62% from Dec 1', E(`floorPct('2026-12-04')`) === 62 && E(`floorPct('2026-11-29')`) === 70);
  const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8');
  T('labels: no Best 3 or Official chip still says "70%+ sure" or "Official (70%+)"', !/a character 70%\+ sure/.test(core) && !/Official \(70%\+\)/.test(core) && !/Official \(70%\+\)/.test(fs.readFileSync(path.join(W, 'shared.js'), 'utf8')));
  /* the build */
  const sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8'), ms = fs.readFileSync(path.join(W, 'min/shared.js'), 'utf8'), mc = fs.readFileSync(path.join(W, 'min/desk-core.js'), 'utf8'), md = fs.readFileSync(path.join(W, 'min/desk-deck.js'), 'utf8');
  T('build: machine 3.5.52 / 20261204a, and the minified files carry the fixes', /DESK_VER='3\.5\.(\d{3,}|5[2-9]|[6-9]\d)'/.test(sh) && /202612(0[4-9]|[1-3][0-9])[a-z]/.test(fs.readFileSync(path.join(W, 'nba.html'), 'utf8')) && /best5NotYet/.test(ms) && /deskCardDue/.test(mc) && /deckIdle/.test(md));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 600)); }
const f = out.filter(x => x.startsWith('FAIL')).length; console.log(out.join('\n')); console.log(`${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0); }, 3000);
