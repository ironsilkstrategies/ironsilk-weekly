/* v3.5.98 · Dec 23, Chris: "I don't want to paste them in is there for the worker to pull them". ESPN's odds API carries no college
   props, so a bowl game's players could only be confirmed by a paste. The feeds robot now reads DraftKings' own public prop board
   (no sign-in) for every sport, matches each DraftKings game to ESPN's, and writes its players' lines into props.json — and the
   machine's Prop Who reads them, so a bowl game's book-listed players get official props with nothing pasted. Responses trimmed
   from the real ones (UTSA @ Air Force, Dec 23), no network. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const W=process.env.WORKDIR||'/home/claude/work';
const NOW=Date.parse('2026-12-23T17:00:00Z');
const team=(id,ab,loc,nick)=>({id,abbreviation:ab,location:loc,name:nick,shortDisplayName:loc,displayName:loc+' '+nick});
const ev=(id,date,a,h,state)=>({id,date,status:{type:{state:state||'pre'}},competitions:[{date,competitors:[{homeAway:'away',team:a},{homeAway:'home',team:h}]}]});
const UTSA=team('2636','UTSA','UTSA','Roadrunners'),AFA=team('2005','AF','Air Force','Falcons'),STAN=team('24','STAN','Stanford','Cardinal'),ORST=team('204','ORST','Oregon State','Beavers'),
  MIA=team('2390','MIA','Miami','Hurricanes'),UTAH=team('254','UTAH','Utah','Utes');
const ESPN=(s,l,d,q)=>`https://site.api.espn.com/apis/site/v2/sports/${s}/${l}/scoreboard?dates=${d}${q||''}`;
const DK='https://sportsbook-nash.draftkings.com',q=encodeURIComponent;
const mkUrl=(lg,id)=>`${DK}/sites/US-NJ-SB/api/sportscontent/controldata/league/leagueSubcategory/v1/markets?isBatchable=false&templateVars=${lg}%2C${id}`+
  `&eventsQuery=${q(`$filter=leagueId eq '${lg}' AND clientMetadata/Subcategories/any(s: s/Id eq '${id}')`)}&marketsQuery=${q(`$filter=clientMetadata/subCategoryId eq '${id}' AND tags/all(t: t ne 'SportcastBetBuilder')`)}&include=Events&entity=events`;
const dkP=(name,short,role)=>({id:short,name,venueRole:role,type:'Team',metadata:{shortName:short}});
const dkEv=(id,name,st,a,h)=>({id,name,startEventDate:st,participants:[dkP(h[0],h[1],'Home'),dkP(a[0],a[1],'Away')]});
const EV=[dkEv('35157455','UTSA @ Air Force','2026-12-23T22:30:00.0000000Z',['UTSA','UTSA'],['Air Force','AFA']),dkEv('35157454','Stanford @ Oregon State','2026-12-24T00:30:00.0000000Z',['Stanford','STAN'],['Oregon State','OR ST']),
  dkEv('35153459','Miami FL @ Utah','2026-12-31T00:30:00.0000000Z',['Miami FL','MIA FL'],['Utah','UTAH'])];
let mid=1;const sel=(m,pl,team,lab,am)=>({id:'s'+(mid++),marketId:m,label:lab+'+',milestoneValue:lab,displayOdds:{american:am},participants:[{id:'p',name:`${pl} (${team})`,type:'Player',venueRole:'AwayPlayer'}]});
const board=(sub,rows)=>{const markets=[],selections=[];rows.forEach(([e,pl,tm,lines],i)=>{const m='m'+sub+i;markets.push({id:m,eventId:e,name:`${pl} (${tm}) x`,subcategoryId:sub});lines.forEach(([l,a])=>selections.push(sel(m,pl,tm,l,a)));});return{events:EV,markets,selections};};
const fx={
  [ESPN('football','college-football','20261223','&groups=80&limit=300')]:{events:[ev('401874413','2026-12-23T22:30Z',UTSA,AFA),ev('401915245','2026-12-24T00:30Z',STAN,ORST)]},
  [ESPN('football','college-football','20261224','&groups=80&limit=300')]:{events:[]},
  [`${DK}/api/sportscontent/dkusnj/v1/leagues/87637`]:{categories:[{id:1001,name:'Rushing Props'},{id:1342,name:'Receiving Props'},{id:1000,name:'Passing Props'},{id:1185,name:'H2H Player Props'}],
    subcategories:[{id:16571,categoryId:1001,name:'Rush Yards'},{id:18494,categoryId:1001,name:'Rush Yards - 1H'},{id:18497,categoryId:1001,name:'Combined Rush Yards'},{id:16570,categoryId:1342,name:'Receiving Yards'},
      {id:18746,categoryId:1185,name:'Rushing Yards'}]},
  [mkUrl('87637','16571')]:board('16571',[['35157455','Brandon High','UTSA',[[50,'−120'],[70,'+150']]],['35157455','Evan Medders','AFA',[[55,'−142']]],['35157455','Gage LaDue','AFA',[[40,'−110']]],
    ['35157454','Micah Ford','STAN',[[60,'+105']]],['35153459','Mark Fletcher Jr.','MIA FL',[[80,'−110']]]]),
  [mkUrl('87637','16570')]:board('16570',[['35157455','AJ Wilson','UTSA',[[20,'−2100'],[40,'+110']]],['35157455','Brandon Young','UTSA',[[30,'−130']]],['35157455','Jamel Hardy','UTSA',[[25,'−115']]],
    ['35157454','Nico Brown','STAN',[[40,'−105']]],['35157454','Jesse Legree','ORST',[[35,'−110']]],['35157454','Eric Olsen','ORST',[[30,'+100']]]])};
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'dk-'));fs.writeFileSync(dir+'.fx.json',JSON.stringify(fx));
execFileSync('node',[path.join(W,'feeds/build.mjs'),dir],{env:{...process.env,FEEDS_FIXTURES:dir+'.fx.json',FEEDS_PROPS:'1',FEEDS_NOW:String(NOW)},stdio:'pipe'});
const P=JSON.parse(fs.readFileSync(path.join(dir,'props.json'),'utf8'));
const A=P.ev['401874413'],B=P.ev['401915245'];
T('a bowl game gets DraftKings\' players under ESPN\'s game id, with ESPN\'s codes',A&&A.sp==='ncaaf'&&A.a==='UTSA'&&A.h==='AF'&&B&&B.a==='STAN'&&B.h==='ORST',JSON.stringify(Object.keys(P.ev)));
const rows=A?A.p:[];const has=(n,k,l,pr)=>rows.some(r=>r[0]===n&&r[1]===k&&r[2]===l&&r[3]===pr&&r[4]==='m');
T('each line as a milestone: player (team tag off), stat, line, price (DraftKings\' minus sign read)',has('Brandon High','ry',50,-120)&&has('Brandon High','ry',70,150)&&has('AJ Wilson','wy',20,-2100)&&has('Evan Medders','ry',55,-142),JSON.stringify(rows.slice(0,6)));
T('only full-game player lists: no 1st-half, combined or head-to-head rows',rows.every(r=>['ry','wy','py','rec'].includes(r[1])&&r.length===5),JSON.stringify(rows.filter(r=>r.length!==5).slice(0,2)));
T('a DraftKings game ESPN doesn\'t have on today\'s slate (Miami FL @ Utah, Dec 30) adds nothing',!Object.values(P.ev).some(E=>(E.p||[]).some(r=>r[0]==='Mark Fletcher Jr.')),'');
T('Oregon State\'s "OR ST" and Stanford match ESPN\'s ORST / STAN',B&&B.p.some(r=>r[0]==='Micah Ford')&&B.p.some(r=>r[0]==='Eric Olsen'),JSON.stringify(B&&B.p));
const idx=JSON.parse(fs.readFileSync(path.join(dir,'index.json'),'utf8'));const run=(idx.runs||[]).slice(-1)[0]||{};const pd=(run.verify||{}).props||{};
T('the run log says what DraftKings gave',pd.dk&&pd.dk.ncaaf&&pd.dk.ncaaf.subs===2&&pd.dk.ncaaf.props>=10,JSON.stringify(pd.dk));
/* the machine reads it: a bowl game's book-listed players are confirmed, the ones DraftKings left off aren't */
const { JSDOM } = require('jsdom');const __PIN=NOW,__SHIFT=__PIN-Date.now();const pin=D=>{class PD extends D{constructor(...a){if(!a.length)super(D.now()+__SHIFT);else super(...a);}static now(){return D.now()+__SHIFT;}}return PD;};
const page=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,x)=>`<script>${fs.readFileSync(path.join(W,x),'utf8')}</script>`);
(async()=>{const w=new JSDOM(page('cfb.html'),{runScripts:'dangerously',url:'https://ironsilkweekly.com/cfb.html',pretendToBeVisual:true,beforeParse(x){x.Date=pin(x.Date);x.__NO_GRADELOOP__=true;x.__NO_REOPEN__=true;x.__NO_BACKFILL__=true;x.__NO_SYNC_LOOP__=true;
    x.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});x.scrollTo=()=>{};x.console.warn=x.console.log=x.console.error=()=>{};x.localStorage.setItem('d4.setupDone','1');}}).window;
  await new Promise(r=>setTimeout(r,2500));
  w.eval(`feedStoreProps(${JSON.stringify(P)});const ln=(ry,wy)=>({py:0,ptd:0,ry,rtd:0,rec:wy?3:0,wy,wtd:0,td:0});
    [['UTSA','Brandon High',ln(70,5)],['UTSA','AJ Wilson',ln(0,45)],['UTSA','Brandon Young',ln(0,40)],['UTSA','Jamel Hardy',ln(0,30)],['UTSA','Opted Out Guy',ln(0,60)],['AF','Evan Medders',ln(60,0)],['AF','Gage LaDue',ln(45,0)]]
      .forEach(([t,n,L])=>{['2026-11-07','2026-11-14','2026-11-21','2026-11-28','2026-12-05'].forEach((d,i)=>pstAdd('ncaaf',n,t,L,'x'+n.length+i,d));});PW_MEMO.b={};PW_MEMO.t={};`);
  const who=(n,t,k)=>JSON.parse(w.eval(`JSON.stringify(propWho('ncaaf',${JSON.stringify(n)},'${t}',{k:'${k}'}))`));
  let r=who('AJ Wilson','UTSA','wy');T('machine: a bowl receiver DraftKings lists is confirmed (no paste)',r.ok&&r.listed,JSON.stringify(r));
  r=who('Brandon High','UTSA','ry');T('machine: a bowl back DraftKings lists is confirmed',r.ok&&r.listed,JSON.stringify(r));
  r=who('Opted Out Guy','UTSA','wy');T('machine: a bowl receiver DraftKings left off gets no prop',!r.ok&&r.tag==='board',JSON.stringify(r));
  w.close();console.log(`${pass} pass / ${fail} fail`);process.exit(0);})();
