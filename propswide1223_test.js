/* v3.5.100 · Dec 23, 5:04 PM, Chris: "I don't see the button and all the games still have the yield sign". Two causes: the robot only read
   DraftKings for games inside the next 36 hours, so Army @ Virginia Tech (Dec 28 bowl, already on DraftKings) never got its book list and
   every player showed ⚠; and the 🎯 Pull props now button sat in Today's Tools and The Book, not on a game's Props panel where he looks.
   Football now reads DraftKings 10 days out and the machine counts a team's next board for its card; the button rides every Props panel. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const W=process.env.WORKDIR||'/home/claude/work';
const NOW=Date.parse('2026-12-23T23:00:00Z');
const team=(id,ab,loc,nick)=>({id,abbreviation:ab,location:loc,name:nick,shortDisplayName:loc,displayName:loc+' '+nick});
const ev=(id,date,a,h)=>({id,date,status:{type:{state:'pre'}},competitions:[{date,competitors:[{homeAway:'away',team:a},{homeAway:'home',team:h}]}]});
const ARMY=team('349','ARMY','Army','Black Knights'),VT=team('259','VT','Virginia Tech','Hokies'),STAN=team('24','STAN','Stanford','Cardinal'),ORST=team('204','ORST','Oregon State','Beavers');
const ESPN=(s,l,d,q)=>`https://site.api.espn.com/apis/site/v2/sports/${s}/${l}/scoreboard?dates=${d}${q||''}`;
const DK='https://sportsbook-nash.draftkings.com',q=encodeURIComponent;
const mkUrl=(lg,id)=>`${DK}/sites/US-NJ-SB/api/sportscontent/controldata/league/leagueSubcategory/v1/markets?isBatchable=false&templateVars=${lg}%2C${id}`+
  `&eventsQuery=${q(`$filter=leagueId eq '${lg}' AND clientMetadata/Subcategories/any(s: s/Id eq '${id}')`)}&marketsQuery=${q(`$filter=clientMetadata/subCategoryId eq '${id}' AND tags/all(t: t ne 'SportcastBetBuilder')`)}&include=Events&entity=events`;
const dkP=(name,short,role)=>({id:short,name,venueRole:role,type:'Team',metadata:{shortName:short}});
const dkEv=(id,name,st,a,h)=>({id,name,startEventDate:st,participants:[dkP(h[0],h[1],'Home'),dkP(a[0],a[1],'Away')]});
const EV=[dkEv('35157454','Stanford @ Oregon State','2026-12-24T00:30:00.0000000Z',['Stanford','STAN'],['Oregon State','OR ST']),
  dkEv('35160001','Army @ Virginia Tech','2026-12-28T19:00:00.0000000Z',['Army','ARMY'],['Virginia Tech','VA TECH'])];
let mid=1;const sel=(m,pl,tm,lab,am)=>({id:'s'+(mid++),marketId:m,label:lab+'+',milestoneValue:lab,displayOdds:{american:am},participants:[{id:'p',name:`${pl} (${tm})`,type:'Player',venueRole:'AwayPlayer'}]});
const board=(sub,rows)=>{const markets=[],selections=[];rows.forEach(([e,pl,tm,lines],i)=>{const m='m'+sub+i;markets.push({id:m,eventId:e,name:`${pl} (${tm}) x`,subcategoryId:sub});lines.forEach(([l,a])=>selections.push(sel(m,pl,tm,l,a)));});return{events:EV,markets,selections};};
const fx={[ESPN('football','college-football','20261223','&groups=80&limit=300')]:{events:[ev('401915245','2026-12-24T00:30Z',STAN,ORST)]},
  [ESPN('football','college-football','20261228','&groups=80&limit=300')]:{events:[ev('401915300','2026-12-28T19:00Z',ARMY,VT)]},
  [`${DK}/api/sportscontent/dkusnj/v1/leagues/87637`]:{categories:[{id:1001,name:'Rushing Props'},{id:1000,name:'Passing Props'}],subcategories:[{id:16571,categoryId:1001,name:'Rush Yards'},{id:16569,categoryId:1000,name:'Pass Yards'}]},
  [mkUrl('87637','16571')]:board('16571',[['35160001','Cale Hellums','ARMY',[[70,'-115']]],['35160001','Godspower Nwawuihe','ARMY',[[60,'-110']]],['35160001','Bryson Luter','ARMY',[[40,'+120']]],
    ['35160001','Pierre Ford','VT',[[55,'-110']]],['35157454','Micah Ford','STAN',[[60,'+105']]]]),
  [mkUrl('87637','16569')]:board('16569',[['35160001','Cale Hellums','ARMY',[[50,'-120']]],['35160001','Kyron Drones','VT',[[190,'-110']]]])};
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'dkw-'));fs.writeFileSync(dir+'.fx.json',JSON.stringify(fx));
execFileSync('node',[path.join(W,'feeds/build.mjs'),dir],{env:{...process.env,FEEDS_FIXTURES:dir+'.fx.json',FEEDS_PROPS:'1',FEEDS_NOW:String(NOW)},stdio:'pipe'});
const P=JSON.parse(fs.readFileSync(path.join(dir,'props.json'),'utf8'));const A=P.ev['401915300'];
T('robot: a bowl five days out (Army @ Virginia Tech, Dec 28) gets DraftKings\' players',A&&A.sp==='ncaaf'&&A.a==='ARMY'&&A.h==='VT'&&A.p.some(r=>r[0]==='Cale Hellums'&&r[1]==='ry'&&r[2]===70)&&A.p.some(r=>r[0]==='Kyron Drones'),JSON.stringify(A));
T('robot: today\'s bowl still comes in too',P.ev['401915245']&&P.ev['401915245'].p.some(r=>r[0]==='Micah Ford'),JSON.stringify(Object.keys(P.ev)));
const { JSDOM } = require('jsdom');const __SHIFT=NOW-Date.now();const pin=D=>{class PD extends D{constructor(...a){if(!a.length)super(D.now()+__SHIFT);else super(...a);}static now(){return D.now()+__SHIFT;}}return PD;};
const page=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,x)=>`<script>${fs.readFileSync(path.join(W,x),'utf8')}</script>`);
const open=f=>new JSDOM(page(f),{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+f,pretendToBeVisual:true,beforeParse(x){x.Date=pin(x.Date);x.__NO_GRADELOOP__=true;x.__NO_REOPEN__=true;x.__NO_BACKFILL__=true;x.__NO_SYNC_LOOP__=true;
    x.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});x.scrollTo=()=>{};x.console.warn=x.console.log=x.console.error=()=>{};x.localStorage.setItem('d4.setupDone','1');}}).window;
(async()=>{let w=open('cfb.html');await new Promise(r=>setTimeout(r,2500));
  w.eval(`feedStoreProps(${JSON.stringify(P)});set(FEED_KEY('props'),{at:Date.now(),ts:${JSON.stringify(P.ts)},n:1});const ln=(py,ry)=>({py,ptd:0,ry,rtd:0,rec:0,wy:0,wtd:0,td:0});
    [['ARMY','Cale Hellums',ln(55,90)],['ARMY','Godspower Nwawuihe',ln(0,70)],['ARMY','Bryson Luter',ln(0,60)],['ARMY','Opted Out Back',ln(0,80)],['VT','Pierre Ford',ln(0,60)],['VT','Kyron Drones',ln(200,40)]]
      .forEach(([t,n,L])=>{['2026-11-07','2026-11-14','2026-11-21','2026-11-28','2026-12-05'].forEach((d,i)=>pstAdd('ncaaf',n,t,L,'x'+n.length+i,d));});PW_MEMO.b={};PW_MEMO.t={};`);
  const who=(n,t,k)=>JSON.parse(w.eval(`JSON.stringify(propWho('ncaaf',${JSON.stringify(n)},'${t}',{k:'${k}'}))`));
  let r=who('Cale Hellums','ARMY','ry');T('machine: Army\'s QB on DraftKings\' Dec 28 board is confirmed 📋 (no ⚠)',r.ok&&r.listed,JSON.stringify(r));
  r=who('Godspower Nwawuihe','ARMY','ry');T('machine: Army\'s back on the board is confirmed',r.ok&&r.listed,JSON.stringify(r));
  r=who('Opted Out Back','ARMY','ry');T('machine: an Army back DraftKings left off gets no prop',!r.ok&&r.tag==='board',JSON.stringify(r));
  const panel=w.eval(`ncaafPropsPanel({id:'401915300',away:{abbr:'ARMY'},home:{abbr:'VT'}})`);
  T('the CFB Props panel carries 🎯 Pull props now, with the board\'s age',/feedsPullNow\(this\)/.test(panel)&&/DraftKings board read \d+ min ago/.test(panel),panel.slice(0,300));
  w.close();
  w=open('nba.html');await new Promise(r=>setTimeout(r,2500));
  const nb={v:1,ts:'2026-12-23T22:55:00Z',ev:{'1':{sp:'nba',a:'CHI',h:'MIA',st:'2026-12-26T00:30:00Z',p:[['Coby White','pts',20.5,-110,'m'],['Josh Giddey','pts',14.5,-110,'m'],['Nikola Vucevic','pts',16.5,-110,'m']]}}};
  w.eval(`feedStoreProps(${JSON.stringify(nb)});PW_MEMO.b={};`);
  const nbB=JSON.parse(w.eval(`(()=>{const B=pwBoards('nba');return JSON.stringify(Object.keys(B||{}))})()`));
  T('basketball still counts only today\'s board (a Dec 25 board doesn\'t vouch for today)',!nbB.includes('CHI'),JSON.stringify(nbB));
  const bp=w.eval(`(()=>{try{return BB_PANELS.props({sp:'nba',lab:'NBA'},{away:{abbr:'CHI'},home:{abbr:'MIA'},id:'x'})}catch(e){return 'ERR '+e.message}})()`);
  T('the NBA Props panel carries 🎯 Pull props now',/feedsPullNow\(this\)/.test(bp),String(bp).slice(0,300));
  w.close();console.log(`${pass} pass / ${fail} fail`);process.exit(fail?1:0);})();
