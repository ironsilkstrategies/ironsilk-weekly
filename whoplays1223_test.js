/* v3.5.97 · Dec 23, Chris: "the players from college games are always a different set of players the books are actually listing" — then
   "I want it fixed on all sports no matter it college or pro". New Orleans Bowl, UL@JXST: the machine's Model props named each team's
   season leaders (Caden Creel, ruled out by his coach Dec 15; JJ Garner, entering the portal; Deondre Johnson) while sportsbetting.ag
   listed Steven Blanco, Justus Savage, Luke Gilbert, Shelton Sampson Jr.… And on the real store, 152 NBA players DraftKings had no line
   on still got character props. Held here, on invented data: Prop Who (shared.js) keeps every prop list to players who play — off the
   book's board, off the roster, last season's, missing his team's games, Out on the report → no prop; bowl season with no board → shown
   as unconfirmed, never official. And for the nightly audit, when a thedesk-data checkout sits at /home/claude/thedesk-data: no call the
   machine makes on the real store names a player Prop Who turns away. */
const __PIN = Date.parse(process.env.PIN || '2026-12-23T15:00:00Z'), __SHIFT = __PIN - Date.now();
const __pinDate = (D) => { class PD extends D { constructor(...a) { if (!a.length) super(D.now() + __SHIFT); else super(...a); } static now() { return D.now() + __SHIFT; } } return PD; };
global.Date = __pinDate(Date);
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = process.env.WORKDIR || '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
const page = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, x) => `<script>${fs.readFileSync(path.join(W, x), 'utf8')}</script>`);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const boot = (f, store, raw) => new JSDOM(page(f), { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/' + f, pretendToBeVisual: true, storageQuota: 400e6, beforeParse(x) { x.Date = __pinDate(x.Date);
  x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true; x.__NO_SYNC_LOOP__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true;
  x.console.warn = () => { }; x.console.log = () => { }; x.console.error = () => { }; x.localStorage.setItem('d4.setupDone', '1');
  Object.entries(store || {}).forEach(([k, v]) => { try { x.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } });
  Object.entries(raw || {}).forEach(([k, v]) => { try { x.localStorage.setItem(k, v); } catch (e) { } }); } }).window;
const fresh = w => w.eval(`PW_MEMO.b={};PW_MEMO.t={};PW_MEMO.r=null;CPT_MEMO=null;try{for(const k in RO_CACHE)delete RO_CACHE[k];}catch(e){};RS_INJ=null;FEED_PROPS=null;`);
(async () => { try {
  const d = '2026-12-23', st = '2026-12-24T00:30:00Z', now = Date.now();
  /* A · NBA, invented: BOS@NY tonight. BOS has played Dec 15, 17, 19, 21. */
  const roster = { 'nba:BOS': { ts: now - 3600e3, a: ['Jaylen Brown', 'Derrick White', 'Payton Pritchard', 'Neemias Queta', 'Sam Hauser', 'Bench Guy', 'Missing Man'].map((n, i) => [String(100 + i), n, 'G', '', 0, '']) } };
  const feed = { ts: '2026-12-23T12:00:00Z', P: {}, H: {}, G: { 'nba|BOS@NY': { st, p: { 'Jaylen Brown': ['pts', 'reb'], 'Derrick White': ['pts', 'fg3'], 'Payton Pritchard': ['pts'], 'Neemias Queta': ['reb'], 'Jalen Brunson': ['pts'], 'Karl-Anthony Towns': ['pts', 'reb'] } } } };
  const w = boot('nba.html', { 'd4.todaycard': { d, by: { nba: { games: [{ g: 'BOS@NY', s: st }] } } }, 'd4.rsroster': roster, 'd4.feedcache.propidx': feed,
    'd4.injlive': { nba: { ts: now - 600e3, m: { derrickwhite: 'Out' } } } });
  await sleep(2500);
  w.eval(`const L=(p)=>({pts:p,reb:5,ast:4,fg3:2});
    [['Jaylen Brown',27,['2026-12-15','2026-12-17','2026-12-19','2026-12-21']],['Derrick White',18,['2026-12-15','2026-12-17','2026-12-19','2026-12-21']],
     ['Payton Pritchard',16,['2026-12-15','2026-12-17','2026-12-19','2026-12-21']],['Neemias Queta',10,['2026-12-15','2026-12-17','2026-12-19','2026-12-21']],
     ['Bench Guy',12,['2026-12-13','2026-12-15','2026-12-17','2026-12-19','2026-12-21']],['Hurt Guy',22,['2026-12-09','2026-12-11','2026-12-13','2026-12-15','2026-12-17']],
     ['Traded Guy',20,['2026-12-13','2026-12-15','2026-12-17','2026-12-19','2026-12-21']],['Old Guy',21,['2026-03-01','2026-03-03','2026-03-05','2026-03-07','2026-03-09']]].forEach(([n,p,ds])=>{
       ds.forEach((dd,i)=>pstAdd('nba',n,'BOS',L(p+(i%2?1:-1)),'ev'+n.length+dd.replace(/-/g,''),dd));
       for(let i=0;i<4;i++)pstAdd('nba',n,'BOS',L(p),'pr'+n.length+i,'2025-1'+(i+1)+'-01');});`);
  fresh(w);
  const who = (n, k) => JSON.parse(w.eval(`JSON.stringify(propWho('nba',${JSON.stringify(n)},'BOS'${k ? `,{k:'${k}'}` : ''}))`));
  let r = who('Jaylen Brown'); T('on the book\'s board → plays (listed)', r.ok && r.listed, JSON.stringify(r));
  r = who('Derrick White'); T('on the board but Out on the report → no prop', !r.ok && r.tag === 'out', JSON.stringify(r));
  r = who('Bench Guy'); T('left off a board that covers his team → no prop', !r.ok && r.tag === 'board', JSON.stringify(r));
  /* without the board, the other doors */
  w.eval(`set('d4.feedcache.propidx',{ts:'x',P:{},H:{},G:{}});`); fresh(w);
  r = who('Bench Guy'); T('no board: a rotation player on the roster plays', r.ok && !r.listed, JSON.stringify(r));
  r = who('Traded Guy'); T('not on his team\'s current roster → no prop (trades, transfers, cuts)', !r.ok && r.tag === 'roster', JSON.stringify(r));
  r = who('Hurt Guy'); T('missed his team\'s last 2 games → no prop', !r.ok && (r.tag === 'missed' || r.tag === 'roster'), JSON.stringify(r));
  w.eval(`const C=get('d4.rsroster',{});C['nba:BOS'].a.push(['200','Hurt Guy','G','',0,''],['201','Old Guy','G','',0,''],['202','Traded Guy','G','',0,'']);set('d4.rsroster',C);`); fresh(w);
  r = who('Hurt Guy'); T('…the missed-games door on its own', !r.ok && r.tag === 'missed' && /12\/17/.test(r.why), JSON.stringify(r));
  r = who('Old Guy'); T('newest game from last season → no prop', !r.ok && r.tag === 'stale', JSON.stringify(r));
  /* the characters' calls go through the same door */
  w.eval(`set('d4.feedcache.propidx',${JSON.stringify(JSON.stringify(feed))}.length?${JSON.stringify(feed)}:{});`); fresh(w);
  const calls = JSON.parse(w.eval(`JSON.stringify(cpropToday().map(c=>c.player))`)); const who2 = [...new Set(calls)];
  T('character props: the book\'s listed players get calls', who2.includes('Jaylen Brown'), who2.join(', '));
  T('character props: none on Out / off-board / off-roster / missing / last-season players', !who2.some(n => ['Derrick White', 'Bench Guy', 'Hurt Guy', 'Old Guy', 'Traded Guy'].includes(n)), who2.join(', '));
  const lk = JSON.parse(w.eval(`JSON.stringify(propLikely('nba',60).map(x=>x.player))`));
  T('likely outcomes: same door', !lk.some(n => ['Derrick White', 'Bench Guy', 'Hurt Guy', 'Old Guy', 'Traded Guy'].includes(n)), lk.join(', '));
  const tm = JSON.parse(w.eval(`JSON.stringify(pstTeam('nba','BOS',12).map(x=>x.name))`));
  T('the card\'s player list leaves them out too', !tm.some(n => ['Bench Guy', 'Hurt Guy', 'Old Guy', 'Traded Guy'].includes(n)) && tm.includes('Jaylen Brown'), tm.join(', '));
  w.close();

  /* B · college football, the New Orleans Bowl as the screenshots had it (UL@JXST, Dec 23) */
  const lead = { '401874412': { ts: now, v: { UL: [{ id: '4871091', name: 'Lunch Winfield', pos: 'QB', k: 'pass', total: 2006 }, { id: '5258999', name: 'JJ Garner', pos: 'RB', k: 'rush', total: 699 }, { id: '5122096', name: 'KeDarius Wade', pos: 'WR', k: 'rec', total: 432 }],
    JXST: [{ id: '5122157', name: 'Caden Creel', pos: 'QB', k: 'pass', total: 2852 }, { id: '5122157', name: 'Caden Creel', pos: 'QB', k: 'rush', total: 1003 }, { id: '5069231', name: 'Deondre Johnson', pos: 'WR', k: 'rec', total: 724 }] } } };
  const c = boot('cfb.html', { 'd4.cfbleaders': lead }); await sleep(3000);
  c.eval(`const ds=['2026-11-07','2026-11-14','2026-11-21','2026-11-28','2026-12-04'];const ln=(py,ry,rec,wy)=>({py,ptd:0,ry,rtd:0,rec,wy,wtd:0,td:0});
    [['UL','Lunch Winfield','QB',ln(170,45,0,0)],['UL','JJ Garner','RB',ln(0,60,1,6)],['UL','Steven Blanco','RB',ln(0,40,0,3)],['UL','KeDarius Wade','WR',ln(0,2,2,38)],
     ['UL','Shelton Sampson Jr.','WR',ln(0,0,3,50)],['UL','Trenton Chaney','WR',ln(0,4,2,27)],['UL','Brock Chappell','TE',ln(0,0,2,18)],
     ['JXST','Caden Creel','QB',ln(200,85,0,0)],['JXST','Justus Savage','RB',ln(0,30,1,5)],['JXST','Khristian Lando','RB',ln(0,22,0,6)],['JXST','Deondre Johnson','WR',ln(0,0,3,60)],
     ['JXST','Luke Gilbert','TE',ln(0,0,3,45)],['JXST','Jamill Williams','WR',ln(0,1,4,34)],['JXST','Darius Cannon','WR',ln(0,0,3,33)],['JXST','Ronnel Johnson','WR',ln(0,0,2,26)]].forEach(([t,n,pos,L])=>{
       const team=t==='UL'?'UL':'JXST';ds.forEach((dd,i)=>pstAdd('ncaaf',n,team,L,'cf'+n.length+i,t==='UL'&&dd==='2026-12-04'?'2026-11-29':dd));const P=pstDb('ncaaf').p[pstId(n)];P.pos=pos;});`);
  fresh(c);
  const g = { id: 'g1', espnId: '401874412', away: { abbr: 'UL', id: '309' }, home: { abbr: 'JXST', id: '55' } };
  const run = () => JSON.parse(c.eval(`JSON.stringify({p:cfbModelProps(${JSON.stringify(g)},null).map(x=>({n:x.name,t:x.team,k:x.k,w:!!x.warn,l:x.listed})),o:cfbLeftOut(${JSON.stringify(g)})})`));
  let R = run(); const names = [...new Set(R.p.map(x => x.n))];
  T('CFB card: more than the season leaders (the next men up from the store)', names.includes('Steven Blanco') && names.includes('Luke Gilbert') && names.includes('Shelton Sampson Jr.'), names.join(', '));
  T('CFB card: bowl season, no board → every name marked unconfirmed', R.p.length && R.p.every(x => x.w), JSON.stringify(R.p.slice(0, 3)));
  const cw = JSON.parse(c.eval(`JSON.stringify(['Caden Creel','Steven Blanco'].map(n=>propWho('ncaaf',n,${JSON.stringify('JXST')})))`));
  T('bowl-unconfirmed is soft: shown on the card, never an official call', cw[0].ok === false && cw[0].soft === true && cw[0].tag === 'bowl', JSON.stringify(cw[0]));
  /* the book's props pasted for the game (as the football paste stores them) */
  c.eval(`set('d4.ncaafprops',{'2026-12-23':[
      {game:'UL@JXST',player:'Steven Blanco',stat:'rushing_yards',line:69.5,price:-102},{game:'UL@JXST',player:'Justus Savage',stat:'rushing_yards',line:79.5,price:-110},
      {game:'UL@JXST',player:'Khristian Lando',stat:'rushing_yards',line:89.5,price:-110},{game:'UL@JXST',player:'Micah Johnson',stat:'rushing_yards',line:20.5,price:-110},
      {game:'UL@JXST',player:'Luke Gilbert',stat:'receiving_yards',line:39.5,price:120},{game:'UL@JXST',player:'Jamill Williams',stat:'receiving_yards',line:44.5,price:-110},
      {game:'UL@JXST',player:'Shelton Sampson',stat:'receiving_yards',line:49.5,price:-110},{game:'UL@JXST',player:'Darius Cannon',stat:'receiving_yards',line:59.5,price:-110},
      {game:'UL@JXST',player:'Brock Chappell',stat:'receiving_yards',line:9.5,price:-110},{game:'UL@JXST',player:'Trenton Chaney',stat:'receiving_yards',line:14.5,price:-110},
      {game:'UL@JXST',player:'Ronnel Johnson',stat:'receiving_yards',line:9.5,price:-110}]});`); fresh(c);
  R = run(); const rush = R.p.filter(x => x.k === 'rush').map(x => x.n), rec = [...new Set(R.p.filter(x => x.k === 'rec').map(x => x.n))];
  T('with the book\'s list: the backs are the book\'s backs', rush.includes('Steven Blanco') && rush.includes('Justus Savage') && !rush.includes('JJ Garner'), rush.join(', '));
  T('with the book\'s list: the receivers are the book\'s receivers (Sampson Jr. matches "Shelton Sampson")', rec.includes('Shelton Sampson Jr.') && rec.includes('Luke Gilbert') && !rec.includes('Deondre Johnson') && !rec.includes('KeDarius Wade'), rec.join(', '));
  T('…and they\'re listed, not unconfirmed', R.p.filter(x => x.k !== 'pass').every(x => x.l && !x.w), JSON.stringify(R.p.filter(x => x.k !== 'pass' && (!x.l || x.w))));
  const lo = R.o.UL.concat(R.o.JXST).map(x => x.name + ': ' + x.why);
  T('the card names who it left out, and why', lo.some(x => /^JJ Garner: the book has no rush line/.test(x)) && lo.some(x => /^Deondre Johnson: the book has no rec line/.test(x)), lo.join(' | '));
  T('a passer the book has no passing list for stays unconfirmed (no QB props pasted)', R.p.some(x => x.n === 'Caden Creel' && x.k === 'pass' && x.w), JSON.stringify(R.p.filter(x => x.k === 'pass')));
  c.close();

  /* C · the nightly audit on the real store, when there is one */
  const DATA = process.env.DESK_DATA || '/home/claude/thedesk-data';
  if (!fs.existsSync(path.join(DATA, 'meta.json'))) T('real-data checks skipped (no thedesk-data checkout)', true);
  else { const load = require('./audit_loadstore.js'); const S = load(DATA); const raw = {};
    Object.entries(S).forEach(([k, v]) => { raw[k] = typeof v === 'string' ? v : JSON.stringify(v); });
    /* DraftKings' board from the robot's feeds branch, when this checkout has it (git fetch origin feeds) */
    let fp = null; try { fp = require('child_process').execSync('git show FETCH_HEAD:props.json 2>/dev/null || git show origin/feeds:props.json 2>/dev/null', { cwd: W, maxBuffer: 64e6 }).toString(); } catch (e) { }
    for (const f of ['nba.html', 'ncaab.html', 'nhl.html', 'nfl.html', 'cfb.html']) {
      const x = boot(f, {}, raw); await sleep(4000);
      try { if (fp) { x.eval(`feedStoreProps(${fp})`); } } catch (e) { }
      fresh(x);
      const res = JSON.parse(x.eval(`JSON.stringify((()=>{const C=cpropToday();const bad=[];const seen=new Set();C.forEach(c=>{const k=c.sp+'|'+c.player;if(seen.has(k))return;seen.add(k);const W=propWho(c.sp,c.player,c.team,{k:c.k});if(!W.ok)bad.push(c.sp+' '+c.player+' ('+c.team+'): '+W.why);});
        return{n:C.length,players:seen.size,bad};})())`));
      T(`real store, ${f}: every call names a player who plays (${res.players} players, ${res.n} calls)`, !res.bad.length, res.bad.slice(0, 8).join(' | '));
      x.close(); }
  }
} catch (e) { T('test crashed', false, e.stack); } finally { console.log(out.join('\n')); console.log(out.filter(x => x.startsWith('FAIL')).length ? 'SOME FAILED' : 'ALL PASS'); process.exit(0); } })();
