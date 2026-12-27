/* v3.5.128 · ⚡ YOUR BOOK'S BOARD, FREE (OddsPapi, bookmaker "sportsbetting.ag"): one request for every sport in season, the 1st half, 1st quarter
   and 1st period too, each game under its own day; the paid feed only for what the free one can't answer.
   The service is played by a stand-in here that answers in the shape its documentation shows (participant 1 = home, one market number per
   line, a ladder of lines around the main one, their "main" mark not always right). The prices are the real board of Dec 26, 10:48 PM CT. */
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');const W=process.env.TD_ROOT||'/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${d&&!ok?'  — '+d:''}`);
const BOARD=JSON.parse(fs.readFileSync(path.join(W,'fixtures/board1227.json'),'utf8'));
const KEY='3f8a1c2e-9b47-4d6a-8e15-7c2b9d04a6f1',PAID='0123456789abcdef0123456789abcdef';
const SID={nfl:14,ncaaf:14,nba:11,ncaab:11,nhl:15},LG={nfl:31,ncaaf:27625,nba:132,ncaab:648,nhl:234};
/* [the feed's name, its short name, letters, ESPN's name, ESPN's place, ESPN's letters] for the colleges */
const C={'Army':['Army Black Knights','ARMY'],'Virginia Tech':['Virginia Tech Hokies','VT'],'Duke':['Duke Blue Devils','DUKE'],'Arizona':['Arizona Wildcats','ARIZ'],'East Carolina':['East Carolina Pirates','ECU'],'South Carolina':['South Carolina Gamecocks','SC'],
  'Oklahoma State':['Oklahoma State Cowboys','OKST'],'Clemson':['Clemson Tigers','CLEM'],'Houston':['Houston Cougars','HOU'],'Oregon':['Oregon Ducks','ORE'],'Louisville':['Louisville Cardinals','LOU'],'Auburn':['Auburn Tigers','AUB'],'Penn State':['Penn State Nittany Lions','PSU'],
  'Kentucky':['Kentucky Wildcats','UK'],'Miami Florida':['Miami Hurricanes','MIA','Miami'],'Utah':['Utah Utes','UTAH'],'Florida':['Florida Gators','FLA'],'Nebraska':['Nebraska Cornhuskers','NEB'],'SMU':['SMU Mustangs','SMU'],'UCLA':['UCLA Bruins','UCLA'],'USC':['USC Trojans','USC'],
  'Mississippi':['Ole Miss Rebels','MISS','Ole Miss'],'Baylor':['Baylor Bears','BAY'],'Missouri':['Missouri Tigers','MIZ'],'Iowa':['Iowa Hawkeyes','IOWA'],'Notre Dame':['Notre Dame Fighting Irish','ND'],'BYU':['BYU Cougars','BYU'],'Georgia':['Georgia Bulldogs','UGA'],
  'Texas':['Texas Longhorns','TEX'],'Wake Forest':['Wake Forest Demon Deacons','WAKE'],'Oklahoma':['Oklahoma Sooners','OU'],'Wisconsin':['Wisconsin Badgers','WIS'],'Memphis':['Memphis Tigers','MEM'],'Louisiana Tech':['Louisiana Tech Bulldogs','LT'],'Ohio':['Ohio Bobcats','OHIO'],
  'North Dakota State':['North Dakota State Bison','NDSU'],'Iowa State':['Iowa State Cyclones','ISU'],'LSU':['LSU Tigers','LSU'],'South Dakota State':['South Dakota State Jackrabbits','SDST'],'Montana State':['Montana State Bobcats','MTST'],
  'Charleston Sou':['Charleston Southern Buccaneers','CHSO','Charleston Southern'],'Old Dominion':['Old Dominion Monarchs','ODU'],'Gardner Webb':['Gardner-Webb Runnin\' Bulldogs','GWEB','Gardner-Webb'],'Jackson State':['Jackson State Tigers','JKST'],'Mississippi Valley State':['Mississippi Valley State Delta Devils','MVSU'],
  'Texas Tech':['Texas Tech Red Raiders','TTU'],'Stetson':['Stetson Hatters','STET'],'Central Arkansas':['Central Arkansas Bears','CARK'],'West Florida':['West Florida Argonauts','UWF'],'Tarleton State':['Tarleton State Texans','TAR'],'Incarnate Word':['Incarnate Word Cardinals','UIW'],
  'Campbell':['Campbell Fighting Camels','CAM'],'Mississippi State':['Mississippi State Bulldogs','MSST'],'Washington State':['Washington State Cougars','WSU'],'UL - Monroe':['UL Monroe Warhawks','ULM','UL Monroe'],'Cornell':['Cornell Big Red','COR'],'Washington':['Washington Huskies','WASH']};
const nm=(sp,n)=>/^ncaa/.test(sp)?C[n][0]:n,place=(sp,n)=>/^ncaa/.test(sp)?(C[n][2]||n):n.replace(/ \S+$/,'');
/* ── the service's list of what each market number means ── */
const MK=[],AT={};{let id;const PER={14:['result','p1+p2','p1'],11:['result','p1+p2','p1'],15:['result','p1'],13:['result','p1']};
  const add=(sid,period,marketType,handicap,names,extra)=>{const m={marketId:id,marketLength:names.length,marketName:marketType,playerProp:false,sportId:sid,handicap,period,marketType,outcomes:names.map((n,i)=>({outcomeId:id+i,outcomeName:n})),...(extra||{})};MK.push(m);AT[[sid,period,marketType,handicap].join('|')]=id;id+=names.length;};
  Object.keys(PER).forEach(s=>{const sid=+s;id=sid*10+1;add(sid,'result','moneyline',0,['1','2']);add(sid,'fulltime','1x2',0,['1','X','2']);id=sid*10000;
    PER[sid].forEach(p=>{if(p!=='result')add(sid,p,'moneyline',0,['1','2']);if(p!=='result')add(sid,p,'1x2',0,['1','X','2']);
      const S=sid===15||sid===13?6:60,O=sid===14?100:sid===15?14:sid===13?20:260;for(let h=-S;h<=S;h+=0.5)add(sid,p,'spreads',h,['1','2']);for(let h=0.5;h<=O;h+=0.5)add(sid,p,'totals',h,['Over','Under']);
      for(let h=0.5;h<=20;h+=1)add(sid,p,'teamtotals-team1',h,['Over','Under']);});
    add(sid,'fulltime','spreads',-1.5,['1','2']);add(sid,'fulltime','totals',5.5,['Over','Under']);add(sid,'result','totals',7.5,['Yes','No'],{playerProp:true});});
  id=101;add(10,'fulltime','1x2',0,['1','X','2']);}
/* ── its board: the main line with a ladder either side ── */
const imp=v=>v>0?100/(v+100):-v/(-v+100),am=p=>p>=0.5?-Math.round(100*p/(1-p)):Math.round(100*(1-p)/p);
const PID={};let pn=1000;const pid=(sp,n)=>PID[sp+'|'+n]||(PID[sp+'|'+n]=++pn);
const px=(v,main)=>({players:{0:{active:true,betslip:null,bookmakerOutcomeId:'x',bookmakerChangedAt:null,changedAt:'2026-12-27T04:40:00.000Z',limit:500,playerName:null,price:v>0?1+v/100:1+100/-v,priceAmerican:String(v),priceFractional:'1/1',mainLine:!!main,exchangeMeta:null}}});
let FLIPSIGN=false,MARK='right';
function fixture(sp,g,i){const sid=SID[sp],M={};const put=(per,type,hc,v1,v2,main,vd)=>{const id=AT[[sid,per,type,hc].join('|')];if(!id)throw new Error('no market '+[sid,per,type,hc]);const o={};if(vd!==undefined){o[id]=px(v1,main);o[id+1]=px(vd,main);o[id+2]=px(v2,main);}else{o[id]=px(v1,main);o[id+1]=px(v2,main);}M[id]={bookmakerMarketId:'m'+id,marketActive:true,outcomes:o};};
  /* around the main line: other numbers a step away, each step worth what it really is, at a bigger cut. MARK says which one the feed calls "main" */
  const lad=(per,type,hc,v1,v2,step,k)=>{const at={right:0,far:3,near:1}[MARK];put(per,type,hc,v1,v2,at===0);[1,2,3].forEach(n=>{[1,-1].forEach(s=>{const h=hc+s*n*step;if(!AT[[sid,per,type,h].join('|')])return;const d=k*n*(type==='totals'?-s:s);const a=Math.min(.95,Math.max(.05,imp(v1)+d+.008)),b=Math.min(.95,Math.max(.05,imp(v2)-d+.008));put(per,type,h,am(a),am(b),at===n&&s===(i%2?1:-1));});});};
  const ft=sid===14,ice=sid===15,STEP={sp:{g:ft?.025:.015,h1:ft?.035:.02,q1:.1,p1:.17},ou:{g:ice?.08:ft?.015:.01,h1:ft?.025:.012,q1:.05,p1:.1}};
  [['g','result'],['h1','p1+p2'],['q1','p1'],['p1','p1']].forEach(([k,per])=>{const o=g[k];if(!o)return;if(o.ml)put(per,'moneyline',0,o.ml[1],o.ml[0],true);
    if(o.sp){const hc=FLIPSIGN?o.sp[0]:o.sp[2];if(ice&&k==='g'){put(per,'spreads',hc,o.sp[3],o.sp[1],MARK==='right');put(per,'spreads',-hc,am(imp(o.sp[3])+(o.sp[2]>0?-.45:.45)),am(imp(o.sp[1])+(o.sp[2]>0?.45:-.45)),MARK==='near');put(per,'spreads',hc>0?2.5:-2.5,520,-800,false);}else lad(per,'spreads',hc,o.sp[3],o.sp[1],0.5,STEP.sp[k]*(FLIPSIGN?-1:1));}
    if(o.ou)lad(per,'totals',o.ou[0],o.ou[1],o.ou[2],0.5,STEP.ou[k]);});
  if(g.r3){const id=sid*10+3;M[id]={marketActive:true,outcomes:{[id]:px(g.r3[1],true),[id+1]:px(290,true),[id+2]:px(g.r3[0],true)}};}
  return{fixtureId:'id'+sp+i,participant1Id:pid(sp,g.h),participant2Id:pid(sp,g.a),sportId:sid,tournamentId:LG[sp],seasonId:1,statusId:0,hasOdds:true,startTime:g.t,trueStartTime:null,trueEndTime:null,updatedAt:'2026-12-27T04:40:00.000Z',bookmakerOdds:{'sportsbetting.ag':{bookmakerIsActive:true,bookmakerFixtureId:'1',fixturePath:'https://example.com',suspended:false,markets:M}}};}
/* ── the stand-in for the service, and for the paid feed ── */
const res=(status,j,h)=>Promise.resolve({ok:status===200,status,headers:{get:n=>(h||{})[String(n).toLowerCase()]||null},json:()=>Promise.resolve(JSON.parse(JSON.stringify(j))),text:()=>Promise.resolve(JSON.stringify(j))});
function papi(S,u){const q=Object.fromEntries(new URL(u).searchParams),ep=new URL(u).pathname.replace(/^\/v4\//,'');S.calls.push(ep+(q.tournamentIds?' '+q.tournamentIds:q.tournamentId?' '+q.tournamentId:''));S.keys.add(q.apiKey);
  if(S.fail&&S.fail[ep]){const f=S.fail[ep];const x=Array.isArray(f)?f.shift():f;if(Array.isArray(f)&&!f.length)delete S.fail[ep];if(x)return x==='down'?Promise.reject(new TypeError('Load failed')):res(x.s,x.j||{});}
  if(ep==='account')return res(200,{api_key:q.apiKey,current_subscription_id:'s1',subscriptions:[{subscription_id:'s1',is_active:true,bookmakers:Object.fromEntries((S.books||['sportsbetting.ag','draftkings']).map(b=>[b,{}])),sport_ids:[11,13,14,15],request_limit:250,request_count:S.count}]});
  if(S.count>=250)return res(429,{error:{message:'Request limit exceeded',code:'REQUEST_LIMIT_EXCEEDED',details:'x'}});S.count++;
  if(ep==='markets')return res(200,MK);
  const G=S.board||BOARD,sp=t=>Object.keys(LG).find(k=>String(LG[k])===String(t));
  if(ep==='odds-by-tournaments'){if(q.tournamentIds.split(',').length>5||!q.bookmaker||/,/.test(q.bookmaker))return res(400,{error:{message:'bad',code:'BAD'}});let L=[];q.tournamentIds.split(',').forEach(t=>{if(sp(t))(G[sp(t)]||[]).forEach((g,i)=>{const f=fixture(sp(t),g,i);if(S.edit)S.edit(f,g,sp(t));if(f)L.push(f);});});return res(200,L);}
  if(ep==='fixtures'){const k=sp(q.tournamentId);return res(200,(G[k]||[]).map((g,i)=>{const f=fixture(k,g,i);delete f.bookmakerOdds;const s=(n)=>place(k,n);return{...f,participant1Name:nm(k,g.h),participant1ShortName:s(g.h),participant1Abbr:g.h.slice(0,3).toUpperCase(),participant2Name:nm(k,g.a),participant2ShortName:s(g.a),participant2Abbr:g.a.slice(0,3).toUpperCase()};}));}
  return res(404,{});}
function paid(S,u){S.paid.push(u);const k=(u.match(/sports\/([a-z_]+)\/odds/)||[])[1],sp={basketball_nba:'nba',icehockey_nhl:'nhl',americanfootball_nfl:'nfl',americanfootball_ncaaf:'ncaaf',basketball_ncaab:'ncaab'}[k];
  if(S.paidFail)return res(401,{message:'out of credits'});
  return res(200,(BOARD[sp]||[]).map((g,i)=>({id:sp+i,commence_time:g.t,home_team:nm(sp,g.h),away_team:nm(sp,g.a),bookmakers:[{key:'betonlineag',last_update:g.t,markets:[...(g.g.ml?[{key:'h2h',outcomes:[{name:nm(sp,g.a),price:g.g.ml[0]},{name:nm(sp,g.h),price:g.g.ml[1]}]}]:[]),
    ...(g.g.sp?[{key:'spreads',outcomes:[{name:nm(sp,g.a),point:g.g.sp[0],price:g.g.sp[1]},{name:nm(sp,g.h),point:g.g.sp[2],price:g.g.sp[3]}]}]:[])]}]})),{'x-requests-remaining':'41','x-requests-last':'3'});}
const fresh=o=>({calls:[],keys:new Set(),paid:[],count:0,...(o||{})});
function page(file,S,store,NOW){let html=fs.readFileSync(path.join(W,file),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file,pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){
    const RD=w.Date;w.__NOW=RD.parse(NOW||'2026-12-27T15:00:00Z');class FD extends RD{constructor(...a){super(...(a.length?a:[w.__NOW]))}static now(){return w.__NOW}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.__PAPI_NOWAIT__=true;w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.S=S;
    w.fetch=u=>{u=String(u);if(/^https:\/\/api\.oddspapi\.io\//.test(u))return papi(w.S,u);if(/api\.the-odds-api\.com/.test(u))return paid(w.S,u);
      if(w.__FILE&&/intake\/2026-12-27\.txt/.test(u))return Promise.resolve({ok:true,status:200,headers:{get:()=>null},text:()=>Promise.resolve(w.__FILE),json:()=>Promise.resolve({})});
      return Promise.resolve({ok:false,status:404,headers:{get:()=>null},json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});};
    w.localStorage.setItem('d4.setupDone','1');Object.entries(store||{}).forEach(([k,v])=>w.localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v)));}}).window;}
const J_=(w,k)=>JSON.parse(w.eval(`JSON.stringify(get('${k}',null)||{g:{}})`));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* the schedule this page would have from ESPN */
const REV='Miami Florida@Utah';   /* ESPN lists this bowl the other way round */
const sched=(w,sp)=>{const L=BOARD[sp].map((g,i)=>{const ab=n=>/^ncaa/.test(sp)?C[n][1]:w.eval(`intakeAbbr('${sp}',${JSON.stringify(n)})`);const t=n=>({abbr:ab(n),name:nm(sp,n),location:place(sp,n),shortName:place(sp,n)});const f=sp==='ncaaf'&&g.a+'@'+g.h===REV;
    return{id:sp+i,away:t(f?g.h:g.a),home:t(f?g.a:g.h),start:g.t,d:w.eval(`bolDayOf('${g.t}')`)};}).filter(g=>g.away.abbr!=='UWF');
  const td=w.eval('today()'),J=JSON.stringify;const now=L.filter(g=>g.d===td).map(g=>({...g,__date:td})),up=L.filter(g=>g.d>td).map(g=>({...g,__date:g.d}));
  if(sp==='nhl')w.eval(`NHL_GAMES.length=0;NHL_GAMES.push(...${J(now)});NHL_UPCOMING.length=0;NHL_UPCOMING.push(...${J(up)});`);
  else if(sp==='nba'||sp==='ncaab')w.eval(`BB_CFG.${sp}.games.length=0;BB_CFG.${sp}.games.push(...${J(now)});BB_CFG.${sp}.up.length=0;BB_CFG.${sp}.up.push(...${J(up)});`);
  else if(sp==='nfl')w.eval(`NFL_GAMES=${J(L)};`);else w.eval(`NCAAF_GAMES=${J(L)};try{CFB_ABBR_MEMO.games=null;}catch(e){}`);return L;};
const same=(a,b)=>JSON.stringify(a||null)===JSON.stringify(b||null);
module.exports={page,sched,fresh,BOARD,KEY,PAID,sleep};
if(require.main===module)(async()=>{try{
  const S=fresh();const w=page('nba.html',S,{'d4.oddspapi':JSON.stringify(KEY)});await sleep(2200);
  /* ── one tap, every sport ── */
  sched(w,'nba');const first=S.calls.length;const SP=['nba','nhl','nfl','ncaaf','ncaab'];
  T('nothing is asked for just by opening the page',first===0,S.calls.join());
  const R=await w.eval(`bolPull({sports:${JSON.stringify(SP)}})`);
  T('all five sports come from ONE request, SportsBetting.ag only; the paid feed isn\'t touched',S.calls.filter(c=>/^odds-by/.test(c)).length===1&&S.paid.length===0,S.calls.join(' | '));
  T('the first tap also asks once for what the numbers mean and once a league for team names (7 in all)',S.count===7&&S.calls.filter(c=>c==='markets').length===1&&S.calls.filter(c=>/^fixtures/.test(c)).length===5,S.calls.join(' | '));
  const last={nba:'2026-12-28',nhl:'2026-12-28',ncaab:'2026-12-28',nfl:'2027-01-02',ncaaf:'2027-01-02'};
  const cmp=CC=>{const o={n:0,lines:0,bad:[],far:[]};SP.forEach(sp=>{const want=BOARD[sp].filter(g=>{const d=w.eval(`bolDayOf('${g.t}')`);return d>='2026-12-27'&&d<=last[sp];});const R=(CC[sp]||{rows:[]}).rows;if(R.length!==want.length)o.bad.push(sp+' '+R.length+' of '+want.length+' games');
    want.forEach(g=>{const r=R.find(x=>x.a===nm(sp,g.a)&&x.h===nm(sp,g.h));o.n++;if(!r){o.bad.push(sp+' '+g.a);return;}[['g',r],['h1',r.h1],['q1',r.q1],['p1',r.p1]].forEach(([k,x])=>['ml','sp','ou'].forEach(m=>{const a=(x||{})[m],b=(g[k]||{})[m];if(!a&&!b)return;o.lines++;if(!same(a,b)){const t=`${sp} ${g.a} ${k}.${m} ${JSON.stringify(a)} not ${JSON.stringify(b)}`;o.bad.push(t);if(!a||!b||m==='ml'||Math.abs(a[0]-b[0])>0.5)o.far.push(t);}}));});});return o;};
  const CC=J_(w,'d4.bolcache'),K1=cmp(CC);
  T(`every line of the real board comes through exact: ${K1.n} games, ${K1.lines} lines, with halves, quarters and periods`,!K1.bad.length&&K1.n>=60,K1.bad.length+': '+K1.bad.slice(0,6).join(' · '));
  T('Monday night\'s Giants at Lions is in Sunday\'s pull, under Monday',CC.nfl.rows.some(r=>/Giants/.test(r.a)&&/Lions/.test(r.h)&&r.d==='2026-12-28'&&r.q1&&r.h1));
  T('hockey\'s regulation-only price is never the game line',CC.nhl.rows.every(r=>{const g=BOARD.nhl.find(x=>x.a===r.a);return!g.r3||!same(r.ml,g.r3);})&&BOARD.nhl.some(g=>g.r3));
  T('NBA files here at once: every game, home and away',R.here&&R.here.sp==='nba'&&R.here.games===12&&!R.here.miss.length,JSON.stringify(R.here));
  const L=w.eval(`nbaBookLinesFor('OKC@HOU','2026-12-27')`),f=(m,s)=>L.find(x=>x.market===m&&x.side===s)||{};
  T('Thunder at Rockets reads as the book has it (+613/-900, +15 -105, 217.5)',f('moneyline','away').price===613&&f('moneyline','home').price===-900&&f('spread','away').line===15&&f('spread','away').price===-105&&f('total','over').line===217.5&&f('spread','away').src==='bol'&&f('spread','away').book==='sportsbetting.ag',JSON.stringify(L).slice(0,400));
  const st=w.eval('bolStatusHtml()').replace(/<[^>]+>/g,'');T('the status line says which book, free, how many games, and what\'s left',/SportsBetting\.ag, free/.test(st)&&/NFL 1\d/.test(st)&&/243 of 250 free pulls left/.test(st)&&!/credits/.test(st),st);
  const rc=w.eval('bolReceipt('+JSON.stringify(R)+')').replace(/<[^>]+>/g,' ');T('the receipt says the same, and what it cost',/SportsBetting\.ag/.test(rc)&&/7 free pulls used/.test(rc)&&!/undefined|NaN/.test(rc),rc.slice(0,300));
  T('the lists kept on the phone stay small',w.localStorage.getItem('d4.papicache.markets').length*2<120000,String(w.localStorage.getItem('d4.papicache.markets').length));
  T('nothing about the free pull syncs or goes out: caches, key',w.eval(`['d4.papicache.names','d4.papicache.markets','d4.bolcache',LS.oddspapi].every(syncSkip)`)===true);
  /* ── the second tap costs one ── */
  S.calls.length=0;w.__NOW+=6e4;const R2=await w.eval(`bolPull({sports:${JSON.stringify(SP)}})`);
  T('the next tap costs exactly one of the 250',S.calls.join()==='account,odds-by-tournaments 31,132,234,648,27625'&&R2.fr.used===1&&R2.fr.left===242,S.calls.join(' | '));
  const CACHE=w.eval(`localStorage.getItem('d4.bolcache')`),VC2=CACHE;
  for(const mk of ['none','far','near']){MARK=mk;await w.eval(`bolPull({sports:${JSON.stringify(SP)}})`);const K=cmp(J_(w,'d4.bolcache'));const pct=Math.round(100*(1-K.bad.length/K.lines));
    T(`their "main" mark ${({none:'missing',far:'on the wrong line',near:'on the line next door'})[mk]}: ${pct}% of the lines still exact, none off by more than half a point`,!K.far.length&&pct>=({none:85,far:85,near:60})[mk],pct+'% · '+K.far.slice(0,4).join(' · ')+' | '+K.bad.slice(0,8).join(' · '));}MARK='right';
  T('the free key only ever goes to OddsPapi',[...S.keys].join()===KEY&&S.paid.length===0);
  /* ── an upload of his after the pull leads again; a pull after it leads again (the rule his lines already had) ── */
  w.__NOW+=6e4;w.eval(`bbSaveOdds('nba',[{away:'OKC',home:'HOU',game:'OKC@HOU',market:'spread',side:'away',line:16,price:-110,sport:'nba'}],null)`);
  T('a line he pastes after a pull outranks it',(w.eval(`nbaBookLinesFor('OKC@HOU','2026-12-27')`).find(x=>x.market==='spread'&&x.side==='away')||{}).line===16);
  /* ── suspended, inactive, started ── */
  S.edit=(f,g,sp)=>{if(sp!=='nba')return;const B=f.bookmakerOdds['sportsbetting.ag'];if(/Thunder/.test(g.a))B.suspended=true;if(/76ers/.test(g.a))f.statusId=1;if(/Pistons|Knicks|Celtics|Heat/.test(g.a+g.h))Object.values(B.markets).forEach(m=>{if(m.outcomes[Object.keys(m.outcomes)[0]].players[0].priceAmerican&&+Object.keys(m.outcomes)[0]===111)m.marketActive=false;});};
  const R3=await w.eval(`bolPull({sports:['nba']})`);const C3=J_(w,'d4.bolcache');
  T('a suspended game and a started one are left out; a moneyline that\'s off is left off, its spread stays',!C3.nba.rows.some(r=>/Thunder|76ers/.test(r.a))&&C3.nba.rows.some(r=>!r.ml&&r.sp),JSON.stringify(R3.by));
  S.edit=null;
  /* ── the sign check: if their handicaps were ever the away side's, the whole board turns, never one game ── */
  FLIPSIGN=true;await w.eval(`bolPull({sports:['nba','nfl']})`);FLIPSIGN=false;const C4=J_(w,'d4.bolcache');const okc=C4.nba.rows.find(r=>/Thunder/.test(r.a));
  T('a board whose handicaps came backwards is turned round, points and prices',okc&&okc.sp[0]===15&&okc.sp[2]===-15,JSON.stringify(okc&&okc.sp));
  S.edit=(f,g,sp)=>{if(sp==='nba'&&/Thunder/.test(g.a)){const M=f.bookmakerOdds['sportsbetting.ag'].markets;const a=M[111].outcomes[111],b=M[111].outcomes[112];M[111].outcomes={111:b,112:a};}};
  await w.eval(`bolPull({sports:['nba']})`);S.edit=null;const C5=J_(w,'d4.bolcache');
  T('one game whose spread and moneyline disagree keeps its moneyline and drops the spread',C5.nba.rows.some(r=>/Thunder/.test(r.a)&&!r.sp&&r.ml)&&C5.nba.rows.filter(r=>r.sp).length===11);
  /* ── when the free pull can't answer ── */
  S.count=250;S.calls.length=0;const R6=await w.eval(`bolPull({sports:['nba']})`);
  T('free pulls used up: says so and when they return, asks for nothing',/used up; they reset on the 1st/.test(R6.err.nba)&&S.calls.join()==='account'&&!Object.keys(R6.by).length,JSON.stringify(R6.err)+S.calls.join());
  T('…and the last good lines stay on file',J_(w,'d4.bolcache').nba.rows.length===12);
  w.eval(`set(LS.key,'${PAID}')`);const R7=await w.eval(`bolPull({sports:['nba','nhl']})`);
  T('with a paid key saved, the paid feed answers instead, and the receipt says why',R7.by.nba&&R7.by.nba.n===12&&R7.via.nba==='odds'&&R7.fell&&/used up/.test(R7.fell.nba)&&S.paid.length===2&&S.paid.every(u=>u.includes(PAID)&&!u.includes(KEY)),JSON.stringify([R7.by,R7.err,R7.fell]));
  const s7=w.eval('bolStatusHtml()').replace(/<[^>]+>/g,'');T('the status line then names BetOnline and the credits left',/BetOnline, paid feed/.test(s7)&&/41 credits left/.test(s7)&&/0 of 250/.test(s7),s7);
  S.count=5;S.paid.length=0;S.fail={'odds-by-tournaments':{s:401,j:{error:{code:'INVALID_API_KEY'}}}};S.fail={account:{s:401,j:{error:{code:'INVALID_API_KEY'}}}};const R8=await w.eval(`bolPull({sports:['nba'],why:'x'})`);
  T('a refused key falls back too, and never shows the key',R8.via.nba==='odds'&&/refused the key/.test(R8.fell.nba)&&!JSON.stringify(R8).includes(KEY),JSON.stringify(R8.fell));
  w.eval(`localStorage.removeItem('d4.key')`);const R9=await w.eval(`bolPull({sports:['nba']})`);T('…with no paid key it says to check the key in Settings',/Check it in Settings/.test(R9.err.nba));
  S.fail={account:'down','odds-by-tournaments':'down'};const R10=await w.eval(`bolPull({sports:['nba']})`);T('no connection: a plain message, nothing breaks',/didn't answer/.test(R10.err.nba)&&!R10.by.nba,JSON.stringify(R10.err));
  S.fail={'odds-by-tournaments':[{s:429,j:{error:{code:'RATE_LIMITED',retryMs:900}}}]};S.calls.length=0;const R11=await w.eval(`bolPull({sports:['nba']})`);T('"too fast": waits and asks once more',R11.by.nba&&R11.by.nba.n===12&&S.calls.filter(c=>/^odds/.test(c)).length===2,S.calls.join());
  S.fail={'odds-by-tournaments':[{s:403,j:{error:{message:'bookmaker not in plan'}}}]};const R12=await w.eval(`bolPull({sports:['nba']})`);T('if the plan lacks SportsBetting.ag, its sister book is asked for',R12.by.nba&&R12.fr.book==='betonline.ag',JSON.stringify([R12.err,R12.fr]));
  w.eval(`localStorage.removeItem('d4.papicache.markets')`);S.fail={markets:{s:500}};const R13=await w.eval(`bolPull({sports:['nba']})`);const C13=J_(w,'d4.bolcache');
  T('the list of meanings failing to load leaves moneylines only, and says so',C13.nba.rows.length===12&&C13.nba.rows.every(r=>r.ml&&!r.sp)&&/only moneylines/.test((R13.note||[]).join()),JSON.stringify(R13.note));
  S.fail=null;const R14=await w.eval(`bolPull({sports:['nba']})`);T('…and the next tap has everything',R14.by.nba.n===12&&J_(w,'d4.bolcache').nba.rows.every(r=>r.sp&&r.ou));
  S.edit=f=>{f.bookmakerOdds['sportsbetting.ag'].bookmakerIsActive=false;};const R15=await w.eval(`bolPull({sports:['nba']})`);S.edit=null;T('the feed not reading his book right now is a failure, not an empty board',/isn't reading your book/.test(R15.err.nba||''),JSON.stringify(R15));
  S.board={...BOARD,nba:[]};w.eval(`set(LS.key,'${PAID}')`);S.paid.length=0;const R16=await w.eval(`bolPull({sports:['nba']})`);T('no games up yet: no credits spent by itself, a button offers the paid feed',S.paid.length===0&&R16.by.nba.n===0&&/on the paid feed \(3 credits\)/.test(w.eval('bolReceipt('+JSON.stringify(R16)+')')));S.board=null;
  const R17=await w.eval(`bolPull({paid:true,sports:['nba']})`);T('…and that button uses the paid feed only',R17.via.nba==='odds'&&S.paid.length===1&&R17.by.nba.n===12);
  /* ── keys in the wrong boxes ── */
  T('each key goes only to its own service, whichever box it was put in',w.eval(`(()=>{const t=(a,b)=>{set(LS.key,a);set(LS.oddspapi,b);return papiKey()+'/'+theOddsApiKey();};const r=[t('${PAID}','${KEY}'),t('${KEY}',''),t('','${PAID}'),t('${KEY}','${PAID}'),t('','')];return r.join(' ');})()`)===`${KEY}/${PAID} ${KEY}/ /${PAID} ${KEY}/${PAID} /`);
  /* ── Settings ── */
  w.eval(`set(LS.oddspapi,'');document.getElementById('oddspapiIn').value='${KEY}';`);S.calls.length=0;S.count=12;w.eval('saveSettingsTab()');await sleep(60);const dg=w.document.getElementById('oddspapiDiag').textContent;
  T('saving the key checks it on the spot, for free',/Key works/.test(dg)&&/238 of 250/.test(dg)&&/SportsBetting\.ag is in it/.test(dg)&&S.calls.join()==='account'&&S.count===12&&!dg.includes(KEY),dg);
  S.books=['draftkings'];await w.eval('papiCheck()');T('a plan without his book says what to pick',/doesn't list SportsBetting\.ag/.test(w.document.getElementById('oddspapiDiag').textContent));S.books=null;
  /* ── auto mode works on the free key alone ── */
  w.eval(`localStorage.removeItem('d4.key');localStorage.removeItem('d4.bolcache');set('d4.bolauto',true)`);const RA=await w.eval(`bolAutoMaybe('master evaluation',2)`);T('auto mode runs on the free key alone',RA&&RA.by&&RA.by.nba);
  w.close();
  /* ── the other pages file their part from the same pull ── */
  const h=page('nhl.html',fresh(),{'d4.bolcache':CACHE,'d4.oddspapi':JSON.stringify(KEY)});await sleep(2000);sched(h,'nhl');h.eval(`localStorage.removeItem('d4.bolfiled')`);const RH=h.eval('bolFileHere(0,true)');
  const HL=h.eval(`nhlBookLinesFor('PHI@CHI')`),hf=(m,s)=>HL.find(x=>x.market===m&&x.side===s)||{};
  T('NHL: 7 games, Flyers -150 and -1.5 +174 at Chicago, total 6, and the 1st period (-134/+114, 1.5)',RH&&RH.games===7&&hf('moneyline','away').price===-150&&hf('spread','away').line===-1.5&&hf('spread','away').price===174&&hf('total','over').line===6&&hf('p1ml','away').price===-134&&hf('p1ml','home').price===114&&hf('p1total','over').line===1.5,JSON.stringify([RH,HL]).slice(0,600));
  const HP=J_(h,'d4.halflines');T('NHL: the 1st period reaches the characters\' period calls',HP.d==='2026-12-27'&&Object.keys(HP.g).filter(k=>/^nhl/.test(k)).length===3&&HP.g['nhl|PHI@CHI'].ml.a.price===-134&&HP.g['nhl|PHI@CHI'].ou.line===1.5,JSON.stringify(HP).slice(0,300));
  T('nothing asked for by opening this page',h.S.calls.length===0);
  h.close();
  const F=page('nfl.html',fresh(),{'d4.bolcache':CACHE,'d4.oddspapi':JSON.stringify(KEY)});await sleep(2500);sched(F,'nfl');F.eval(`localStorage.removeItem('d4.bolfiled')`);const RF=F.eval('bolFileHere(0,true)');
  const FL=F.eval(`nflBookLinesFor('TB@ATL')`),ff=(m,s)=>FL.find(x=>x.market===m&&x.side===s)||{};
  T('NFL: the week\'s games file, Monday\'s too',RF&&RF.games>=10&&F.eval(`nflBookLinesFor('NYG@DET')`).some(x=>/money/.test(x.market)&&x.src==='bol'),JSON.stringify(RF));
  T('NFL: Buccaneers at Falcons with its 1st half and 1st quarter',ff('spread','away').line===-3.5&&FL.some(x=>/h1/i.test(x.market)&&x.side==='away'&&x.line===-2.5)&&FL.some(x=>/q1/i.test(x.market)&&x.side==='away'&&x.line===-0.5),[...new Set(FL.map(x=>x.market+' '+x.side+' '+x.line+' '+x.price))].join(' · '));
  const FH=J_(F,'d4.halflines');T('NFL: Sunday\'s 1st halves reach the characters\' half calls; Monday\'s wait for Monday',FH.g&&Object.keys(FH.g).filter(k=>/^nfl/.test(k)).length===9&&!FH.g['nfl|NYG@DET']&&FH.g['nfl|TB@ATL'].sp.a.line===-2.5,JSON.stringify(Object.keys(FH.g||{})));
  F.close();
  const c=page('cfb.html',fresh(),{'d4.bolcache':CACHE,'d4.oddspapi':JSON.stringify(KEY)});await sleep(2500);sched(c,'ncaaf');c.eval(`localStorage.removeItem('d4.bolfiled')`);const RC=c.eval('bolFileHere(0,true)');
  T('CFB: every bowl through January 2 lands on its ESPN game',RC&&RC.games===19&&!RC.miss.length,JSON.stringify(RC));
  const U=c.eval(`ncaafBookLinesFor('UTAH@MIA')`),uf=(m,s)=>U.find(x=>x.market===m&&x.side===s)||{};
  T('CFB: a bowl ESPN lists the other way round keeps each side its own price (Miami -116 and -1, now at "home")',uf('moneyline','home').price===-116&&uf('moneyline','away').price===-104&&uf('spread','home').line===-1&&uf('total','over').price===-114,JSON.stringify(U).slice(0,400));
  c.close();
  const N=page('ncaab.html',fresh(),{'d4.bolcache':CACHE,'d4.oddspapi':JSON.stringify(KEY)});await sleep(2200);sched(N,'ncaab');N.eval(`localStorage.removeItem('d4.bolfiled')`);const RN=N.eval('bolFileHere(0,true)');const day=J_(N,'d4.ncaabshots');
  T('NCAAB: Monday\'s ten known games file under Monday, none under Sunday',RN&&new Set((day['2026-12-28']||[]).map(x=>x.game)).size>=10&&!(day['2026-12-27']||[]).length,JSON.stringify([RN,Object.keys(day)]));
  const Z=N.eval(`bbLinesFor(BB_CFG.ncaab,'CHSO@ODU')`);T('NCAAB: Charleston Southern +14.5 at Old Dominion, 144.5',Z.some(x=>x.market==='spread'&&x.side==='away'&&x.line===14.5)&&Z.some(x=>x.market==='total'&&x.line===144.5),JSON.stringify(Z).slice(0,300));
  N.eval(`localStorage.removeItem('d4.bolfiled');(()=>{const C=get(BOL_CACHE,{});C.ncaab.rows.push({a:'Zzyzx Tech Lizards',h:'Qwrk Institute',an:['Zzyzx Tech Lizards'],hn:['Qwrk Institute'],t:'2026-12-28T23:00:00Z',d:'2026-12-28',ml:[100,-120]});set(BOL_CACHE,C);})()`);const RM=N.eval('bolFileHere(0,true)');
  T('NCAAB: a team nobody knows is named in the receipt, not filed under a made-up one',RM&&RM.miss.some(x=>/Zzyzx/.test(x))&&!Object.values(J_(N,'d4.ncaabshots')).flat().some(x=>/ZZY/i.test(x.game)),JSON.stringify(RM));
  N.close();
  /* ── a pull made Saturday night still files after the day turns ── */
  const S2=fresh();const v=page('nfl.html',S2,{'d4.oddspapi':JSON.stringify(KEY)},'2026-12-27T04:30:00Z');await sleep(2500);sched(v,'nfl');T('at 10:30 PM it is still Saturday',v.eval('today()')==='2026-12-26');
  await v.eval(`bolPull({sports:['nfl','nhl']})`);T('Saturday\'s half calls don\'t get Sunday\'s halves',!Object.keys((J_(v,'d4.halflines').g)||{}).some(k=>/^nfl/.test(k)));
  v.eval(`set('d4.slateflip','2026-12-27');TODAY_T=0`);T('Start Sunday now turns the day',v.eval('today()')==='2026-12-27');sched(v,'nfl');v.eval('bolFileHere(0,true)');
  T('…and Sunday\'s halves from that pull are handed over, with no new request',Object.keys(J_(v,'d4.halflines').g).filter(k=>/^nfl/.test(k)).length===9&&S2.calls.filter(x=>/^odds/.test(x)).length===1);
  const VC=v.localStorage.getItem('d4.bolcache');T('…the lines are still on every Sunday game',v.eval(`nflBookLinesFor('TB@ATL')`).some(x=>x.market==='spread'&&x.src==='bol'));v.close();
  const h2=page('nhl.html',fresh(),{'d4.bolcache':VC,'d4.slateflip':JSON.stringify('2026-12-27')},'2026-12-27T04:40:00Z');await sleep(2000);sched(h2,'nhl');h2.eval(`localStorage.removeItem('d4.bolfiled')`);const RH2=h2.eval('bolFileHere(0,true)');
  T('…and a page first opened after the turn files Saturday night\'s pull under Sunday',RH2&&RH2.games===7&&h2.eval(`nhlLinesOn('2026-12-27')`).some(x=>x.src==='bol'),JSON.stringify(RH2));h2.close();
  /* ── the update itself must not touch a day's lines: his 10:39 PM BetOnline pull was made on Saturday, before he turned the day ── */
  const OLDP={ts:Date.parse('2026-12-27T04:39:00Z'),d:'2026-12-26',cr:{left:'2'}};OLDP.nfl={ts:OLDP.ts,d:'2026-12-26',rows:[{a:'Tampa Bay Buccaneers',h:'Atlanta Falcons',t:'2026-12-27T18:00:00Z',d:'2026-12-27',ml:[-199,175],sp:[-4,-111,4,-109]}]};
  const q=page('nfl.html',fresh(),{'d4.bolcache':JSON.stringify(OLDP),'d4.slateflip':JSON.stringify('2026-12-27')},'2026-12-27T05:55:00Z');await sleep(2500);sched(q,'nfl');q.eval(`saveNFLBookOdds([{away:'TB',home:'ATL',market:'spread',side:'away',line:-3.5,price:-104,src:'mine'}],null)`);const RQ=q.eval('bolFileHere(0,true)');
  T('an older BetOnline pull from before the day turned is not laid over Sunday\'s lines',RQ===null&&q.eval(`nflBookLinesFor('TB@ATL')`).every(x=>x.src!=='bol'),JSON.stringify(RQ));q.close();
  for(const [pg,sp,k,fn,A,H] of [['nfl.html','nfl','TB@ATL','nflBookLinesFor','TB','ATL'],['nhl.html','nhl','PHI@CHI','nhlBookLinesFor','PHI','CHI'],['nba.html','nba','OKC@HOU','nbaBookLinesFor','OKC','HOU']]){
    const z=page(pg,fresh(),{'d4.bolcache':VC2,'d4.oddspapi':JSON.stringify(KEY)},'2026-12-27T16:00:00Z');await sleep(2200);sched(z,sp);z.eval(`localStorage.removeItem('d4.bolfiled');saveBookOdds([{away:'${A}',home:'${H}',game:'${k}',market:'spread',side:'away',line:-9.5,price:-110,src:'mine',sport:'${sp}'}],null,'${sp}')`);const RZ=z.eval('bolFileHere(0,true)');
    const b=z.eval(`${fn}('${k}','2026-12-27')`).find(x=>x.market==='spread'&&x.side==='away')||{};T(`${sp.toUpperCase()}: a line pasted at 10 AM keeps its place when the 9 AM pull is filed after it`,RZ&&RZ.n>0&&b.line===-9.5,JSON.stringify([RZ,b]));z.close();}
  /* ── the day's file and a pull ── */
  const FILE='NFL\nTampa Bay Buccaneers @ Atlanta Falcons (12:00 PM)\nML: Tampa Bay Buccaneers -190 / Atlanta Falcons +165\nH1SPREAD: Tampa Bay Buccaneers -3 (-110) / Atlanta Falcons +3 (-110)\n';
  const x=page('nfl.html',fresh(),{'d4.oddspapi':JSON.stringify(KEY)});await sleep(2500);sched(x,'nfl');x.__FILE=FILE;await x.eval('halfLinesRefresh()');const g=()=>(J_(x,'d4.halflines').g['nfl|TB@ATL']||{sp:{a:{}}}).sp.a.line;
  T('a time in the matchup line no longer loses the game (half lines)',g()===-3,String(g()));
  const P=x.eval(`intakeParseGrammar(${JSON.stringify(FILE)},'nfl')`);T('…nor the game\'s own lines',P.nfl&&P.nfl.picks.some(p=>/money/.test(p.market)&&p.game==='TB@ATL'&&p.price===-190),JSON.stringify(P.nfl&&P.nfl.picks).slice(0,200));
  x.__NOW+=36e5;await x.eval(`bolPull({sports:['nfl']})`);const g1=g();await x.eval('halfLinesRefresh()');T('a pull made after the file wins its half line, and re-reading the same file keeps it',g1===-2.5&&g()===-2.5,g1+' '+g());
  x.__NOW+=36e5;x.__FILE=FILE.replace('-3 (-110) / Atlanta Falcons +3','-3.5 (-110) / Atlanta Falcons +3.5');await x.eval('halfLinesRefresh()');T('a newer file wins it back',g()===-3.5,String(g()));x.close();
  /* ── a game the schedule doesn't know, pasted for tomorrow ── */
  const y=page('nba.html',fresh(),{});await sleep(2000);y.eval(`BB_CFG.nba.games.length=0;BB_CFG.nba.up.length=0;BOOKSHOT_UPLOAD_DATE='2026-12-28';bbSaveOdds('nba',[{away:'NYK',home:'BOS',game:'NYK@BOS',market:'moneyline',side:'away',line:null,price:120,sport:'nba'}],null)`);
  const yd=J_(y,'d4.nbashots');T('a pasted game the schedule doesn\'t have yet goes under the day he picked',(yd['2026-12-28']||[]).length===1&&!(yd['2026-12-27']||[]).length,JSON.stringify(Object.keys(yd)));
  /* ── no OddsPapi key: exactly the old button ── */
  y.S.calls.length=0;y.eval(`set(LS.key,'${PAID}')`);const RY=await y.eval(`bolPull({sports:['nba']})`);const sy=y.eval('bolStatusHtml()').replace(/<[^>]+>/g,'');
  T('with only the old key, the button works as before',y.S.calls.length===0&&y.S.paid.length===1&&RY.by.nba.n===12&&/^Last BetOnline pull/.test(sy)&&/41 credits left/.test(sy),sy);y.close();
}catch(e){T('harness',false,e.stack);}
console.log(out.join('\n'));console.log(`\n${out.filter(x=>x.startsWith('PASS')).length} pass / ${out.filter(x=>x.startsWith('FAIL')).length} fail`);process.exit(out.some(x=>x.startsWith('FAIL'))?1:0);})();
