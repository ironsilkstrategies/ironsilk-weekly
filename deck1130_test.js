/* v3.6 · Nov 30, Chris: "Build the Command Deck". One drop zone files every sport from any page; a lane per in-season sport;
   one official board, tier first, conflicts red. Root cause it fixes: shared.js intakeCanResolve can only read a sport whose
   engine is on the page, and each page loads only its own, so another sport's lines waited in d4.intakepending. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,600)}`);
const NOW='2026-11-30T15:00:00Z',DAY='2026-11-30';
const D=require(path.join(W,'desk-deck.js'));

/* ── 1 · the pure parts ── */
{const V=[
  {sp:'nhl',date:DAY,game:'MIN@CHI',voice:'Judge',market:'ml',side:'MIN',price:-150,cf:.79,pick:'MIN ML'},
  {sp:'nhl',date:DAY,game:'MIN@CHI',voice:'Coach',market:'ml',side:'MIN',price:-150,cf:.74,pick:'MIN ML'},
  {sp:'nba',date:DAY,game:'ATL@BOS',voice:'Judge',market:'total',side:'over',line:225.5,price:-110,cf:.72},
  {sp:'nba',date:DAY,game:'ATL@BOS',voice:'Dog',market:'spread',side:'ATL',line:4.5,price:-110,cf:.71},
  {sp:'nba',date:DAY,game:'ATL@BOS',voice:'Scout',market:'spread',side:'BOS',line:-4.5,price:-110,cf:.70},
  {sp:'nfl',date:DAY,game:'WSH@LAR',voice:'Judge',market:'ml',side:'LAR',price:null,cf:.90},              /* no line */
  {sp:'nfl',date:DAY,game:'WSH@LAR',voice:'Brain',market:'ml',side:'LAR',price:-200,cf:.95},              /* meta voice */
  {sp:'nhl',date:'2026-11-29',game:'BOS@NYR',voice:'Judge',market:'ml',side:'BOS',price:110,cf:.88},     /* yesterday */
  {sp:'nhl',date:DAY,game:'BOS@NYR',voice:'Pred',market:'ml',side:'NYR',price:-120,cf:.66,off:false},     /* not official */
  {sp:'ncaab',date:DAY,game:'DUKE@UNC',voice:'Newbie',market:'moneyline',side:'DUKE',price:-130,cf:.75}];/* a brand-new character */
  const TC={d:DAY,by:{nhl:{ts:1,games:6,picks:[{game:'MIN@CHI',m:'ml',sd:'MIN',color:' supreme'}]},nba:{ts:1,games:9,picks:[{game:'ATL@BOS',m:'total',sd:'over',color:' strong'}]}}};
  const meta=new Set(['Brain','Blend','Banker']);const isOfficial=c=>c.off!==false;
  const B=D.deckBoardFrom({d:DAY,V,TC,meta,isOfficial,confOf:c=>c.cf});
  T('board: one row per pick, every official priced call today, all sports',B.length===5,JSON.stringify(B.map(r=>r.sp+' '+r.pick+' '+r.tier)));
  T('board: tier first (SUPREME, STRONG, LEAN, CONFLICT)',B.map(r=>r.tier).join(',')==='supreme,strong,lean,conflict,conflict',B.map(r=>r.tier).join(','));
  T('board: SUPREME comes from Today\'s card for the same game, market and side',B[0].sp==='nhl'&&B[0].game==='MIN@CHI'&&B[0].tier==='supreme');
  T('board: the characters on a pick are listed, the best confidence shown',B[0].who.join(',')==='Judge,Coach'&&B[0].cf===.79);
  T('board: an over/under keeps its game (NBA ATL@BOS) and reads "Over 225.5"',B[1].mk==='total'&&B[1].game==='ATL@BOS'&&B[1].pick==='Over 225.5',JSON.stringify(B[1]));
  T('board: both sides of a split are CONFLICT (flagged red), never a play',B.filter(r=>r.tier==='conflict').map(r=>r.side).sort().join(',')==='ATL,BOS');
  T('board: no line, no pick (a call with no price is left off)',!B.some(r=>r.game==='WSH@LAR'));
  T('board: the meta voices (Brain, Blend, Banker) are not characters here',!B.some(r=>r.who.includes('Brain')));
  T('board: yesterday\'s calls and calls that are not official stay off',!B.some(r=>r.game==='BOS@NYR'));
  T('board: a new character shows up with no code change (moneyline read as ML)',B.some(r=>r.who.includes('Newbie')&&r.mk==='ml'&&r.pick==='DUKE ML'));
  const lines={nhl:D.deckLinesToday({[DAY]:[{game:'MIN@CHI',price:-150},{game:'MIN@CHI',price:130},{game:'BOS@NYR',price:110},{game:'BOS@NYR',price:null},{game:'X@Y',price:-110,player:'P'}]},DAY)};
  T('lines: distinct games with a priced game line today (props and blanks ignored)',lines.nhl===2,lines.nhl);
  const Lnhl=D.deckLaneFrom({sp:'nhl',d:DAY,V,TC,meta,board:B,lines:2});
  T('lane: NHL shows lines, sims (from the card), every character that called (3), card, official count',Lnhl.lines===2&&Lnhl.sims===6&&Lnhl.chars===3&&Lnhl.card===1&&Lnhl.official===1&&Lnhl.steps.every(s=>s.state==='ok'),JSON.stringify(Lnhl));
  const Lnfl=D.deckLaneFrom({sp:'nfl',d:DAY,V,TC,meta,board:B,lines:0});
  T('lane: a sport with no lines reads 0 official and "no line, no pick"',Lnfl.lines===0&&Lnfl.official===0&&Lnfl.noLine===true&&Lnfl.steps[0].state==='empty');
  const Lnba=D.deckLaneFrom({sp:'nba',d:DAY,V,TC,meta,board:B,lines:3,running:true});
  T('lane: a sport the relay is running shows it running, and counts its split calls',Lnba.running&&Lnba.steps[0].state==='ok'&&Lnba.conflicts===2&&Lnba.official===1,JSON.stringify(Lnba));
  const Lmlb=D.deckLaneFrom({sp:'mlb',d:DAY,V,TC:{},meta,board:B,lines:0,running:true});
  T('lane: running with nothing filed yet shows the steps running, not done',Lmlb.steps.slice(1).every(s=>s.state==='run'));}

/* ── 2 · the real pages ── */
function page(file,setup){let html=fs.readFileSync(path.join(W,file),'utf8');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file,pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[RD.parse(NOW)]))}static now(){return RD.parse(NOW)}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__ODDS=[];
    w.__DECK_INLINE=eng=>fs.readFileSync(path.join(W,'min',eng+'.js'),'utf8');
    w.fetch=(u)=>{u=String(u);if(/api\.the-odds-api\.com/.test(u)){w.__ODDS.push(u);const k=(u.match(/sports\/([a-z_]+)\/odds/)||[])[1];
        const H={get:n=>({'x-requests-remaining':'480'})[n.toLowerCase()]||null};
        return Promise.resolve({ok:true,status:200,headers:H,json:()=>Promise.resolve(JSON.parse(JSON.stringify(BOARD[k]||[])))});}
      return Promise.resolve({ok:false,status:404,headers:{get:()=>null},json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});};
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');if(setup)setup(w);}}).window;}
const ev=(id,a,h,t,ml,ou)=>({id,commence_time:t,home_team:h,away_team:a,bookmakers:[{key:'betonlineag',last_update:NOW,markets:[
  {key:'h2h',outcomes:[{name:a,price:ml[0]},{name:h,price:ml[1]}]},{key:'totals',outcomes:[{name:'Over',price:ou[1],point:ou[0]},{name:'Under',price:ou[2],point:ou[0]}]}]}]});
const BOARD={icehockey_nhl:[ev('h1','Minnesota Wild','Chicago Blackhawks','2026-12-01T01:30:00Z',[-150,130],[6,-110,-110])],
  basketball_nba:[ev('n1','Atlanta Hawks','Boston Celtics','2026-12-01T00:30:00Z',[155,-180],[225.5,-110,-110])],
  americanfootball_nfl:[ev('f1','Washington Commanders','Los Angeles Rams','2026-12-01T01:15:00Z',[170,-200],[47.5,-110,-110])]};
const SHOT=`NHL

Minnesota Wild @ Chicago Blackhawks
ML: Minnesota Wild -150 / Chicago Blackhawks +130
OU: o6 (-110) / u6 (-110)

NBA

Atlanta Hawks @ Boston Celtics
ML: Atlanta Hawks +155 / Boston Celtics -180
SPREAD: Atlanta Hawks +4.5 (-110) / Boston Celtics -4.5 (-110)

NFL

Washington Commanders @ Los Angeles Rams
ML: Washington Commanders +170 / Los Angeles Rams -200
OU: o47.5 (-110) / u47.5 (-110)
`;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const linesFor=(w,k)=>((JSON.parse(w.localStorage.getItem(k)||'{}')||{})[DAY]||[]).filter(r=>r.price!=null);
(async()=>{try{
  /* before: the old intake on the NBA page parks the NHL and NFL lines */
  {const w=page('nba.html');await sleep(2500);
    T('root cause: the NBA page cannot read NHL or NFL lines (their engines are not on it)',w.eval(`intakeCanResolve('nba')&&!intakeCanResolve('nhl')&&!intakeCanResolve('nfl')`));
    await w.eval(`intakeText(${JSON.stringify(SHOT)},null,'auto','').then(res=>{INTAKE.result=res.r;intakeSave();})`);
    const p=JSON.parse(w.localStorage.getItem('d4.intakepending')||'{}');
    T('root cause: so the old path files NBA and parks NHL and NFL in the waiting queue',linesFor(w,'d4.nbashots').length>0&&(p.nhl||[]).length&&(p.nfl||[]).length&&!linesFor(w,'d4.nhlshots').length,JSON.stringify(Object.keys(p)));
    w.close();}
  /* after: the deck on the same page */
  const w=page('nba.html');await sleep(2500);
  w.localStorage.setItem('d4.intakepending',JSON.stringify({nhl:[{t:'NHL\n\nBoston Bruins @ New York Rangers\nML: Boston Bruins +110 / New York Rangers -130\n',ts:Date.parse(NOW)-3600e3}]}));
  T('the ☀ Deck tab is in the page header',!!w.document.querySelector('header nav .deckTabBtn'));
  T('nothing on the sport page was removed (its nav tabs and intake box are still there)',w.document.querySelectorAll('header nav button').length>=9&&!!w.document.getElementById('intakePaste')&&!!w.document.getElementById('pullOddsBtn'));
  w.deckOpen();await sleep(1500);
  const L=w.document.getElementById('deckLayer');
  T('the deck opens over the page: Morning Run header, drop zone, lanes, board',!!L&&/Morning/.test(L.textContent)&&!!L.querySelector('#deckDrop')&&L.querySelectorAll('.dkLane').length>0&&/Official board/.test(L.textContent));
  T('opening the deck loads the other sports\' engines (football, hockey)',w.eval(`intakeCanResolve('nhl')&&intakeCanResolve('nfl')&&intakeCanResolve('ncaaf')`));
  T('…and files what was waiting for another sport (NHL BOS@NYR) without opening its page',linesFor(w,'d4.nhlshots').some(r=>r.game==='BOS@NYR')&&!(JSON.parse(w.localStorage.getItem('d4.intakepending')||'{}').nhl||[]).length,JSON.stringify(w.localStorage.getItem('d4.intakepending')));
  const sports=[...L.querySelectorAll('.dkLane')].map(x=>x.dataset.sp);const live=JSON.parse(w.eval('JSON.stringify(liveSports())'));
  T('one lane per in-season, shown sport (and only those)',sports.join(',')===live.join(','),sports.join(',')+' vs '+live.join(','));
  w.document.getElementById('deckPaste').value=SHOT;const R=await w.eval('deckFileText()');
  T('one paste with three sports files all three, here on the NBA page',linesFor(w,'d4.nhlshots').some(r=>r.game==='MIN@CHI')&&linesFor(w,'d4.nbashots').some(r=>r.game==='ATL@BOS')&&linesFor(w,'d4.nflshots').some(r=>r.game==='WSH@LAR'),
    JSON.stringify(R&&R.rc));
  T('nothing is left waiting for another page',!Object.values(JSON.parse(w.localStorage.getItem('d4.intakepending')||'{}')).some(a=>a&&a.length),w.localStorage.getItem('d4.intakepending'));
  T('the receipt names every sport it filed',R&&['nhl','nba','nfl'].every(sp=>R.rc.some(x=>x.sp===sp&&x.games===1)),JSON.stringify(R&&R.rc));
  T('the paste box empties once it filed',w.document.getElementById('deckPaste').value==='');
  const lane=sp=>w.document.querySelector(`#deckLayer .dkLane[data-sp="${sp}"]`);
  T('the NHL lane counts its filed games (2: MIN@CHI and BOS@NYR)',lane('nhl')&&/2 lines/.test(lane('nhl').textContent),lane('nhl')&&lane('nhl').textContent);
  const empty=live.find(sp=>!['nhl','nba','nfl'].includes(sp));
  T('a sport with no lines shows 0 and "no line, no pick"',!empty||(lane(empty)&&/no line, no pick/.test(lane(empty).textContent)&&lane(empty).querySelector('.dkCount b').textContent==='0'),empty+': '+(lane(empty)&&lane(empty).textContent));
  /* the board on the page, from the machine's own isOfficial */
  w.eval(`(()=>{const V=get(VOICES_KEY,[])||[];const c=Object.keys(CHARS).find(v=>!META_VOICES.has(v)&&v!=='Sim'&&!CHARS[v].kid);
    window.__C=c;V.push({id:'t1',sp:'nhl',date:'${DAY}',game:'MIN@CHI',voice:c,market:'ml',side:'MIN',price:-150,cf:.99,pick:'MIN ML'});set(VOICES_KEY,V);})()`);
  const off=w.eval(`isOfficial((get(VOICES_KEY,[])||[]).find(x=>x.id==='t1'))`);w.deckRender();
  const rows=[...w.document.querySelectorAll('#deckLayer .dkRow')];
  T('the board shows what the machine calls official, labeled sport and game ("NHL · … at …") [isOfficial='+off+']',off?rows.some(r=>/MIN ML/.test(r.textContent)&&/NHL · .+ at .+/.test(r.textContent)):rows.length===0,`isOfficial=${off} rows=${rows.map(r=>r.textContent).join(' | ')}`);
  /* ⚡ one pull files every sport here */
  w.localStorage.removeItem('d4.nhlshots');w.localStorage.removeItem('d4.nflshots');w.localStorage.removeItem('d4.nbashots');
  w.eval(`set(LS.key,'TESTKEY')`);await w.eval('deckBol()');
  T('⚡ BetOnline: one pull, and NHL, NBA and NFL are all filed from the NBA page',w.__ODDS.length>=3&&linesFor(w,'d4.nhlshots').some(r=>r.src==='bol')&&linesFor(w,'d4.nbashots').some(r=>r.src==='bol')&&linesFor(w,'d4.nflshots').some(r=>r.src==='bol'),
    w.__ODDS.length+' '+w.document.querySelector('#deckLayer .dkSay').textContent);
  /* close and come back */
  w.deckClose();T('closing the deck puts the sport page back as it was',!w.document.getElementById('deckLayer')&&!!w.document.getElementById('v-games'));
  w.close();
  const w2=page('nhl.html');w2.history.replaceState(null,'','/nhl.html?deck=1');await sleep(2500);w2.deckBoot();
  T('?deck=1 opens the deck (the 8 AM link), on the NHL page too',!!w2.document.getElementById('deckLayer'));
  const w3e=w2.eval(`deckLoadEngine('bball-engine')`);await w3e;T('the NHL page loads the basketball engine for the deck',w2.eval(`intakeCanResolve('nba')&&intakeCanResolve('ncaab')`));
  w2.close();
}catch(e){T('harness crashed',false,e&&e.stack);}
console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${out.length-f}/${out.length} passed`);process.exit(f?1:0);})();
