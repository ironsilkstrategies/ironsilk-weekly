/* v3.5.132 · Dec 27, Chris: "I want you to run it not as a test I want it live and yes turn off filler" and "adjust any characters ideology
   and confidence accordingly to the new system". The Best 3 comes only from the four spots (desk-seat.js): this pins the rules, the card,
   the record, the characters' side of it and what the public sees. */
const fs=require('fs'),path=require('path');const WD='/home/claude/work';let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x==null?'':x).slice(0,600)));};
const J=x=>JSON.stringify(x);
/* ══ 1 · the rules (plain Node) ══ */
const S=require(path.join(WD,'desk-seat.js'));
const B=(price,line)=>({price,line});
const nfl=o=>S.seatSpots({sp:'nfl',a:'CLE',h:'BAL',div:true,L:{spA:B(-110,3),spH:B(-110,-3),ov:B(-110,44),un:B(-108,44)},ln:{spH:-3,tot:44},op:{spH:-4.5,tot:45},...o});
const has=(R,r)=>R.seats.some(x=>x.r===r),near=(R,r)=>(R.near.find(x=>x.r===r)||{}).miss||'';
{ const R=nfl({wind:14});T('windy under: outdoors at 14 mph takes the under at its price',has(R,'wind')&&J(R.seats.find(x=>x.r==='wind'))===J({r:'wind',m:'total',sd:'under',line:44,price:-108,p:0.56,ev:5.5,x:{w:14}}),J(R.seats));
  T('…12 mph is in, 11 is a near miss that says why',has(nfl({wind:12}),'wind')&&!has(nfl({wind:11}),'wind')&&/starts at 12/.test(near(nfl({wind:11}),'wind')));
  T('…no forecast (a roof, or none on file), no spot',!has(nfl({wind:null}),'wind')&&!near(nfl({wind:null}),'wind'));
  T('…a total 5 points off the feed\'s is a wrong number, not a pick',!has(nfl({wind:15,ln:{spH:-3,tot:49}}),'wind')&&/one of them is wrong/.test(near(nfl({wind:15,ln:{spH:-3,tot:49}}),'wind')));
  T('division road dog: +3 at a rival',J(R.seats.find(x=>x.r==='road'))===J({r:'road',m:'spread',sd:'away',line:3,price:-110,p:0.55,ev:4.5,x:{}}),J(R.seats));
  const at=l=>nfl({L:{spA:B(-110,l),spH:B(-110,-l)},ln:{spH:-l}});
  T('…+0.5 to +6.5 only: +7 just misses, +9 and the road favorite aren\'t it',has(at(0.5),'road')&&has(at(6.5),'road')&&!has(at(7),'road')&&/stops at \+6\.5/.test(near(at(7),'road'))&&!has(at(9),'road')&&!has(at(-3),'road'));
  T('…not a team from another division, not on a neutral field',!has(nfl({div:false}),'road')&&!has(nfl({neutral:true}),'road'));
  T('…a team that opened as the favorite and flipped is news, not this spot',!has(nfl({op:{spH:2.5}}),'road')&&/opened as the favorite \(-2\.5\)/.test(near(nfl({op:{spH:2.5}}),'road')));
  T('…a price past -200 never makes the card',!has(nfl({L:{spA:B(-210,3),spH:B(170,-3)}}),'road')&&/lays -200 at most/.test(near(nfl({L:{spA:B(-210,3),spH:B(170,-3)}}),'road'))); }
const nhl=o=>S.seatSpots({sp:'nhl',a:'DAL',h:'MTL',L:{mlA:B(-125),mlH:B(105)},ln:{mlA:-125,mlH:105},op:{mlA:-122,mlH:102},yest:{a:false,h:true},off:{a:2,h:1},brk:false,...o});
{ const R=nhl({});T('rested favorite: Dallas rested, Montreal played last night',J(R.seats[0])===J({r:'rest',m:'ml',sd:'away',line:null,price:-125,p:0.60,ev:4,x:{tm:'DAL',opp:'MTL',k:'small'}}),J(R));
  const px=(a,h)=>nhl({L:{mlA:B(a),mlH:B(h)},ln:{mlA:a,mlH:h},op:{mlA:a,mlH:h}});
  T('…a slight favorite reads 56%, a clear one 65%',px(-115,-105).seats[0].p===0.56&&px(-180,155).seats[0].p===0.65);
  T('…a favorite past -200 isn\'t in it',!px(-210,175).seats.length&&/lays -200/.test(near(px(-210,175),'rest')));
  T('…both played last night, or neither: no spot',!nhl({yest:{a:true,h:true}}).seats.length&&!nhl({yest:{a:false,h:false}}).seats.length);
  T('…the tired team as the favorite is no spot',!nhl({yest:{a:true,h:false}}).seats.length);
  T('…a layoff of 4+ days goes stale, unless the whole league was off',/hasn't played in 5 days/.test(near(nhl({off:{a:5,h:1}}),'rest'))&&nhl({off:{a:5,h:1},brk:true}).seats.length===1);
  T('…no last game on file: its rest isn\'t confirmed',/isn't confirmed/.test(near(nhl({off:{a:null,h:1}}),'rest')));
  T('…5+ points of chance already moved our way: that value is gone',/that value is gone/.test(near(nhl({op:{mlA:100,mlH:-120}}),'rest'))&&!nhl({op:{mlA:100,mlH:-120}}).seats.length);
  T('…your book far from the feed: one of them is wrong',/one of them is wrong/.test(near(nhl({ln:{mlA:-190,mlH:160}}),'rest'))); }
const sim=p=>({over:()=>p,mg:0});
const nba=o=>S.seatSpots({sp:'nba',a:'MIA',h:'LAL',L:{ov:B(-110,221),un:B(-110,221)},ln:{tot:221},op:{tot:220.5},sim:sim(0.70),fc:{tot:229.5,mg:0,n:20},hrs:20,...o});
{ const R=nba({});T('off the opening total: both forecasts 15+ points of chance over it, 20 hours out',has(R,'open')&&R.seats[0].sd==='over'&&R.seats[0].line===221&&R.seats[0].p===0.57&&R.seats[0].x.o===220.5,J(R));
  T('…only one of them, or the two on opposite sides: no spot',!has(nba({sim:sim(0.53)}),'open')&&!has(nba({sim:sim(0.30)}),'open'));
  T('…just short says so',/spot starts at 15/.test(near(nba({sim:sim(0.63)}),'open')));
  T('…more than a point gone our way: it only counts at the opening number',/only counts at the opening number/.test(near(nba({L:{ov:B(-110,222),un:B(-110,222)},ln:{tot:222}}),'open')));
  T('…under 14 hours to the tip: run it the night before',/run the night before/.test(near(nba({hrs:9}),'open'))&&!has(nba({hrs:9}),'open')&&!has(nba({hrs:null}),'open'));
  T('…fewer than three games on a team: no forecast to trust',!has(nba({fc:{tot:229.5,mg:0,n:2}}),'open'));
  const C=S.seatSpots({sp:'ncaab',a:'AAA',h:'BBB',L:{ov:B(-110,140),un:B(-110,140),spA:B(-110,8),spH:B(-110,-8)},op:{tot:140,spH:-8},ln:{tot:140},sim:{over:()=>0.5,mg:14},fc:{tot:140,mg:14,n:9},hrs:20});
  T('college spreads off the opener are tracked as a trial, never a seat',C.trial.length===1&&C.trial[0].sd==='home'&&!C.seats.length,J(C));
  T('no other sport and no other bet has a spot',!S.seatSpots({sp:'mlb',L:{mlA:B(-120),mlH:B(100)}}).seats.length&&!S.seatSpots({sp:'ncaaf',div:true,wind:25,L:{spA:B(-110,3),un:B(-110,44)}}).seats.length); }
/* the second forecast */
{ const G=[['2026-11-01','LAL','BOS',100,130,0],['2026-11-03','BOS','LAL',128,99,0],['2026-11-05','LAL','BOS',101,131,0]];const R=S.seatRatings('nba',G),R0=S.seatRatings('nba',[]);
  const f=S.seatForecast(R,'LAL','BOS'),f0=S.seatForecast(R0,'LAL','BOS');T('the second forecast learns from finals',f.mg>f0.mg&&f.n===3&&f0.n===0,J([f,f0]));
  T('…every NBA team and the college teams start from last season',Object.keys(R0.O||R0.o||{}).length===30||/^(?:[A-Z]+:-?\d+:-?\d+,){29}/.test(S.SEAT_SEED.nba),J(Object.keys(R0))); }
/* the card */
{ const p=(sp,game,ev,on,price)=>({sp,game,ev,on,price:price||-110});const D=S.seatPick([p('nhl','a@b',3,1),p('nhl','c@d',4,1),p('nfl','e@f',4.5,2),p('nfl','g@h',4.5,6),p('nfl','g@h',5.5,1),p('nba','i@j',6,2)]);
  T('three at most, one a game, each sport\'s best first',D.length===3&&J(D.map(x=>x.game))===J(['i@j','g@h','c@d']),J(D));
  T('…then the best of the rest fill what\'s left',J(S.seatPick([p('nfl','a@b',4.5,1),p('nfl','c@d',5.5,1),p('nfl','e@f',4.5,3)]).map(x=>x.game))===J(['c@d','e@f','a@b']));
  T('…one spot on the board is a card of one, none is none: no filler',S.seatPick([p('nfl','a@b',4.5,1)]).length===1&&S.seatPick([]).length===0); }
/* the hold */
{ const H=S.seatFitHold([]);T('an own number is held to its record: spreads and close-game moneylines keep a tenth of it, totals a quarter, until the record says otherwise',H.spread.k===0.10&&H.close.k===0.10&&H.total.k===0.25);
  T('…67% on a spread is said as 52%, on a total 54%',Math.round(S.seatHeld(0.67,0.10)*100)===52&&Math.round(S.seatHeld(0.67,0.25)*100)===54);
  T('…a close game is any underdog\'s moneyline and a favorite\'s at -149 or longer',S.seatCls('nfl','ml',140)==='close'&&S.seatCls('nfl','ml',-149)==='close'&&S.seatCls('nfl','ml',-150)===null);
  T('…clear favorites and puck lines keep all of it',S.seatCls('nhl','ml',-200)===null&&S.seatCls('nhl','spread')===null&&S.seatCls('nba','spread')==='spread'&&S.seatCls('nhl','total')==='total');
  const R=[];for(let i=0;i<4000;i++)R.push({id:'nba|A@B|2026-12-01|Sim|spread',sp:'nba',o:i%2?0.7:0.3,y:(i%2?0.7:0.3)>((i*7919)%1000)/1000?1:0});
  T('…and a record that backs its claims earns the distance back',S.seatFitHold(R).spread.k>0.5,J(S.seatFitHold(R))); }
/* the record */
{ const seat=(o)=>({r:'rest',game:'DAL@MTL',gid:'1',m:'ml',sd:'away',line:null,price:-120,p:0.56,pick:'DAL ML',start:'2026-12-27T23:00Z',x:{},...o});const d='2026-12-27';
  let R=S.seatStep(null,d,{nhl:{seats:[seat()],trial:[]}},{now:1});T('every spot the board shows is on the record before its game',R.rows.length===1&&R.rows[0].pk==='DAL ML'&&!R.rows[0].c);
  R=S.seatStep(R,d,{nhl:{seats:[seat({price:-130})],trial:[]}},{now:2});T('…at its latest number until it starts',R.rows.length===1&&R.rows[0].pr===-130);
  R=S.seatStep(R,d,{nhl:{seats:[],trial:[]}},{now:3});T('…and off it again if the board drops it before the game',R.rows.length===0);
  R=S.seatStep(null,d,{nhl:{seats:[seat({price:-130})],trial:[]}},{now:4,locked:true,card:[{...seat({price:-120}),sp:'nhl'}]});
  T('a pick on the locked card is on the record at the number it locked at',R.rows.length===1&&R.rows[0].c===1&&R.rows[0].pr===-120,J(R.rows));
  R=S.seatStep(R,d,{nhl:{seats:[],trial:[]}},{now:5,locked:true,card:[{...seat({price:-120}),sp:'nhl'}]});T('…and stays there when the board drops it',R.rows.length===1&&R.rows[0].c===1);
  R=S.seatStep(R,d,{nhl:{seats:[],trial:[]}},{now:6,locked:true,card:[{...seat({price:-120}),sp:'nhl'}],started:()=>true,grade:()=>({hit:true})});
  T('…graded at the final, in units at its own price',R.rows[0].h===1&&Math.abs(R.rows[0].u-0.833)<1e-9,J(R.rows));
  const bad=n=>Array.from({length:n},(_,i)=>({k:'k'+i,d:'2026-12-01',r:'rest',h:i%3===0?1:0,u:i%3===0?0.8:-1}));
  T('a spot 8+ units down after 40 graded picks benches itself, not before',S.seatBenched(bad(42),'rest',d)&&!S.seatBenched(bad(39),'rest',d)&&!S.seatBenched(bad(42),'wind',d)); }
/* ══ 2 · every board loads it, in order ══ */
['cfb','mlb','nba','ncaab','nfl','nhl'].forEach(p=>{const h=fs.readFileSync(path.join(WD,p+'.html'),'utf8');T(p+': the page loads the four spots right after the own number',/desk-own\.js\?v=[^"]+"><\/script>\s*<script src="min\/desk-seat\.js\?v=/.test(h));});
/* ══ 3 · on the machine ══ */
const {JSDOM,VirtualConsole}=require('jsdom');let html=fs.readFileSync(path.join(WD,'nhl.html'),'utf8');html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8').replace(/<\/script/g,'<\\/script')}</script>`);
let NOW=Date.parse('2026-12-27T15:00:00Z');
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}w.Date=FD;
  w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.__NO_REOPEN__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.pubbeta','false');}}).window;
setTimeout(()=>{try{const E=s=>w.eval(s);
  T('the clock is Dec 27 and the four spots are in charge',E(`today()`)==='2026-12-27'&&E(`seatOn()`)===true&&E(`seatOn('2026-12-26')`)===false);
  T('the runner gives their record a turn',E(`RUN_LIST.some(r=>r[1]==='seatTick'&&r[2]()==='d4.seats')`));
  /* two hockey games tonight: Dallas (rested) at Montreal (played last night), Boston at New Jersey (nobody tired) */
  E(`(()=>{const tm=(abbr,name)=>({abbr,name});const g=(id,a,h)=>({id,espnId:id,start:'2026-12-28T00:00Z',__date:'2026-12-27',away:tm(...a),home:tm(...h),abstract:'pre',status:'Scheduled'});
    NHL_GAMES=[g('1',['DAL','Dallas Stars'],['MTL','Montréal Canadiens']),g('2',['BOS','Boston Bruins'],['NJ','New Jersey Devils'])];NHL_FLAT=false;
    window.__LN__={'DAL@MTL':{mlA:{price:-125,line:null},mlH:{price:105,line:null},spA:{price:190,line:-1.5},spH:{price:-230,line:1.5},ov:{price:-110,line:6},un:{price:-110,line:6}},
      'BOS@NJ':{mlA:{price:120,line:null},mlH:{price:-140,line:null},spA:{price:-210,line:1.5},spH:{price:175,line:-1.5},ov:{price:-110,line:6},un:{price:-110,line:6}}};
    voicesLines=(sp,g)=>window.__LN__[g.away.abbr+'@'+g.home.abbr]||{};
    const S=(id,aw)=>({id,aw,hw:1-aw,awayProj:3.2,homeProj:2.8,sims:10000,over:L=>0.5,_sig:0});NHL_SIMS['1']=S('1',0.55);NHL_SIMS['2']=S('2',0.44);window.nhlSimFor=nhlSimFor=g=>NHL_SIMS[g.id];
    oracleStore({ts:Date.now(),g:{'nhl|DAL@MTL|2026-12-27':{sp:'nhl',a:'DAL',h:'MTL',st:'2026-12-28T00:00Z',ln:{mlA:-125,mlH:105},op:{mlA:-122,mlH:102}},'nhl|BOS@NJ|2026-12-27':{sp:'nhl',a:'BOS',h:'NJ',st:'2026-12-28T00:00Z',ln:{mlA:120,mlH:-140},op:{mlA:118,mlH:-138}},
      'nhl|MTL@TOR|2026-12-26':{sp:'nhl',a:'MTL',h:'TOR',st:'2026-12-27T00:00Z'},'nhl|DAL@STL|2026-12-25':{sp:'nhl',a:'DAL',h:'STL',st:'2026-12-26T00:00Z'},'nhl|BOS@NYR|2026-12-25':{sp:'nhl',a:'BOS',h:'NYR',st:'2026-12-26T00:00Z'},'nhl|NJ@PHI|2026-12-25':{sp:'nhl',a:'NJ',h:'PHI',st:'2026-12-26T00:00Z'}}});SEAT_PL=null;})()`);
  T('who played last night, and who is rested, from the files on the phone',J(E(`JSON.stringify([seatRest('nhl','MTL','2026-12-27').y,seatRest('nhl','DAL','2026-12-27'),seatRest('nhl','BOS','2026-12-27').y])`))===J(J([true,{y:false,off:2},false])),E(`JSON.stringify([seatRest('nhl','MTL','2026-12-27'),seatRest('nhl','DAL','2026-12-27')])`));
  T('the Commissioner\'s hockey number feels tired legs: 0.27 goals to the rested team',E(`pwrTired('nhl',NHL_GAMES[0])`)===-0.27&&E(`pwrTired('nhl',NHL_GAMES[1])`)===0);
  /* the snapshot carries the spots, and an empty read never loses them */
  E(`(()=>{const T={d:today(),by:{}};T.by.nhl={ts:Date.now(),picks:[]};const Z=seatSnap('nhl',null);Object.assign(T.by.nhl,{seats:Z.seats,seatNear:Z.near,seatTrial:Z.trial,seatg:Z.g});set(TC_KEY,T);})()`);
  const N=JSON.parse(E(`JSON.stringify((get(TC_KEY,{}).by||{}).nhl)`));T('the board saves its spot with today\'s card, and the games it read',N.seats.length===1&&N.seats[0].pick==='DAL ML'&&N.seats[0].sp==='nhl'&&N.seatg.length===2,J(N));
  const K=JSON.parse(E(`JSON.stringify((()=>{const G=NHL_GAMES;NHL_GAMES=[];const Z=seatSnap('nhl',get(TC_KEY,{}).by.nhl);NHL_GAMES=G;return Z;})())`));T('…a page that hasn\'t loaded the slate keeps what the last read found',K.seats.length===1&&K.g.length===2,J(K));
  const K2=JSON.parse(E(`JSON.stringify((()=>{const L=window.__LN__['DAL@MTL'];window.__LN__['DAL@MTL']={...L,mlA:{price:-260},mlH:{price:215}};const Z=seatSnap('nhl',get(TC_KEY,{}).by.nhl);window.__LN__['DAL@MTL']=L;return Z;})())`));T('…and a read that finds it out of its spot drops it',K2.seats.length===0,J(K2));
  /* the Best 3 */
  const b=JSON.parse(E(`JSON.stringify(best5Build())`));T('the Best 3 is that one pick: no near miss, no fill',b.top3.length===1&&b.top3[0].pick==='DAL ML'&&!b.top3[0].fill&&!b.top3[0].spread&&!b.top3[0].sns&&b.top3[0].seat.r==='rest'&&b.why.total===2,J(b.top3));
  T('…its number is how often the spot has hit',b.top3[0].p===0.60);
  E(`(()=>{const T=get(TC_KEY,{});T.by.nfl={ts:Date.now(),picks:[{sp:'nfl',game:'NYG@DET',m:'moneyline',sd:'home',pick:'DET ML',price:-150,p:0.75,start:'2026-12-27T21:00Z',chars:['Judge','Coach'],color:' supreme'}],seats:[],seatg:['NYG@DET']};set(TC_KEY,T);})()`);
  T('a 75% favorite with the room behind it is not a spot, so it doesn\'t sit',E(`best5Build().top3.length`)===1);
  /* the characters */
  const C=JSON.parse(E(`JSON.stringify((()=>{const g=NHL_GAMES[0],s=NHL_SIMS['1'];const C=characterCalls('nhl',g,s);confStamp(C);return C;})())`)),pw=C.find(c=>c.voice==='Power'&&c.market==='ml');
  T('the spot\'s owner makes the call: the Commissioner is on Dallas, at the spot\'s number, official',pw&&pw.side==='away'&&pw.seat==='rest'&&pw.cf===0.60&&/Montr/.test(pw.why[0]),J(pw));
  w.__CP__=pw;E(`set(VOICES_KEY,[__CP__])`);T('…official on the spot itself, under the 62% bar',E(`isOfficial(__CP__)`)===true);
  T('…and it\'s always one of its three',E(`capRank(__CP__)`)===2);
  T('…no bench, trial or blocked lane sits it',E(`(typeof frGate!=='function'||frGate(__CP__)==null)&&(typeof rtGate!=='function'||rtGate(__CP__)==null)&&(typeof memBench!=='function'||memBench(__CP__)==null)`));
  const other=C.filter(c=>c.market==='ml'&&c.side==='home');w.__CO__=other;T('a character on the other side of a live spot isn\'t official',!other.length||(other.every(c=>c.sb==='spot')&&E(`__CO__.some(c=>isOfficial(c))`)===false),J(other.map(c=>[c.voice,c.sb])));
  const mk=o=>({sp:'nhl',date:'2026-12-27',game:'BOS@NJ',market:'ml',side:'home',price:-140,line:null,cfown:1,cfl:0.6,cf:0.70,...o});w.__G__=[mk({voice:'Sim',simP:0.70,mktP:0.57}),mk({voice:'Covers'}),mk({voice:'Judge',side:'away',price:120,cf:0.64})];E(`seatMark(__G__)`);
  T('the Simulator 8+ points above the market on a side: nobody goes official on it',w.__G__[0].sb==='gap'&&w.__G__[1].sb==='gap'&&!w.__G__[2].sb&&E(`isOfficial(__G__[1])`)===false,J(w.__G__.map(c=>c.sb)));
  w.__G2__=[mk({voice:'Sim',simP:0.60,mktP:0.57}),mk({voice:'Covers'})];E(`seatMark(__G2__)`);T('…inside 8 points the call stands',!w.__G2__[1].sb);
  E(`(()=>{const D=get('d4.oraidx',null);const F=oracleIdx();F.g['nhl|BOS@NJ|2026-12-27'].op={mlA:150,mlH:-175};oracleStore(F);})()`);w.__G3__=[mk({voice:'Sim',simP:0.60,mktP:0.57}),mk({voice:'Covers'})];E(`seatMark(__G3__)`);T('a number that has moved against the side since it opened keeps it off the card',w.__G3__[1].sb==='move',J(w.__G3__));
  /* one number everywhere */
  w.__O__=mk({id:'nhl|BOS@NJ|2026-12-27|Covers|ml',voice:'Covers',mq:0.55,cf:0.688});E(`set(VOICES_KEY,[__CP__,__O__])`);T('an own-number pick shows the number it\'s judged on, on the machine and in public',E(`isOfficial(__O__)`)===true&&E(`coachOk(__O__)`)===0.688&&E(`pubConf(__O__)`)===0.688&&E(`capRank(__O__)`)===0.688,E(`[isOfficial(__O__),coachOk(__O__),pubConf(__O__),capRank(__O__)].join()`));
  T('…and yesterday\'s calls keep theirs',E(`ownNow({...__O__,date:'2026-12-26'})`)===false);
  T('…a spot\'s call shows the spot\'s rate',E(`pubConf(__CP__)`)===0.6);
  T('the Observatory reads both doors',E(`obsPath(__CP__)`)==='spot'&&E(`obsPath(__O__)`)==='own'&&E(`obsClaim(__O__,'own')`)===0.688&&!!E(`OBS_PATH.spot&&OBS_PATH.own`));
  T('a point spread at 70% on its own read is held under the bar',E(`seatHold({sp:'nba',market:'spread',date:'2026-12-27'},0.70)`)<0.55&&E(`seatHold({sp:'nba',market:'ml',price:-200,date:'2026-12-27'},0.70)`)===0.70&&E(`seatHold({sp:'nfl',market:'ml',price:140,date:'2026-12-27'},0.73)`)<0.55&&E(`seatHold({sp:'nba',market:'spread',date:'2026-12-26'},0.70)`)===0.70);
  /* an evaluation from before the four spots (or a board nobody opened) can't lock or freeze part of a day */
  const U=JSON.parse(E(`JSON.stringify((()=>{const keep=get(TC_KEY,{}),K=JSON.stringify(keep);const T=JSON.parse(K);T.by.nba={ts:Date.now(),picks:[{sp:'nba',game:'MIA@LAL',m:'total',sd:'over',pick:'Over 221',price:-110,start:'2026-12-28T03:00Z'}]};set(TC_KEY,T);set(LS_EVAL,{date:today()});set('d4.evalready',{d:today(),ts:Date.now(),done:['nhl']});localStorage.removeItem(BEST5_KEY);
    const a={u:seatUnread(),ran:evalRanToday(),early:deskTooEarly(),locked:!!best5State().locked,picks:best5State().top3.length,ready:deskEvalReady()};T.by.nba.seats=[];set(TC_KEY,T);const b={u:seatUnread(),ready:deskEvalReady(),locked:!!best5State().locked};
    set(TC_KEY,JSON.parse(K));localStorage.removeItem(BEST5_KEY);localStorage.removeItem('d4.evalready');set(LS_EVAL,{});return{a,b};})())`));
  T('a board the four spots haven\'t read keeps the card open after an earlier evaluation, and the freeze button waits',J(U.a.u)===J(['nba'])&&U.a.ran&&!U.a.early&&!U.a.locked&&U.a.picks===1&&!U.a.ready,J(U));
  T('…once it\'s read, the card locks as it always did',!U.b.u.length&&U.b.ready&&U.b.locked,J(U.b));
  /* locked, sealed, published */
  E(`(()=>{const S=best5State();S.locked=true;S.lockedAt=Date.now();S.why='master evaluation ran';set(BEST5_KEY,S);best5Grade();})()`);
  const F=JSON.parse(E(`JSON.stringify(publicFeedCore(false,false).today)`));T('before its unlock the public page has only the league and the time: no pick, no spot',F.picks.length===1&&J(Object.keys(F.picks[0]).sort())===J(['hidden','sp','start','unlockAt'])&&!/DAL|Dallas|rest/i.test(J(F.picks)),J(F.picks));
  const M=JSON.parse(E(`JSON.stringify(publicFeedCore(true,true).today)`)).picks[0];T('members get the pick, its spot and the spot\'s record',M.pick==='DAL ML'&&M.p===0.6&&M.seat&&M.seat.k==='rest'&&/played the day before and Dallas didn't/.test(M.seat.txt)&&/830-493/.test(M.seat.rec),J(M.seat));
  T('…with no expected value, no filler mark and no Sniper mark on it',M.ev==null&&M.fill===undefined&&M.sns===undefined&&M.three===undefined);
  T('…and never the rule itself',!/-200|6\.5|12\+? ?mph|two separate forecasts|15 points/i.test(J(M.seat)+J(M.why||{})),J([M.seat,M.why]));
  const words=E(`Object.keys(SEATS).map(r=>{const x={sp:r==='wind'||r==='road'?'nfl':r==='rest'?'nhl':'nba',game:'DAL@MTL',seat:{r,x:{w:14,tm:'DAL',opp:'MTL',o:221.5}},price:-110,p:0.56};return[seatSay(x),seatNeed(x),...SEAT_TAKE[SEATS[r].v].map(f=>f(x))].join(' ');}).join(' ')`);T('every line about a spot survives the public word filter',E(`PUB_SCRUB.test(${J(words)})`)===false&&!/lock|guarantee|risk-free/i.test(words),words);
  T('a hoops total says its number may have moved',/may have moved/.test(E(`seatPub({sp:'nba',game:'MIA@LAL',seat:{r:'open',x:{o:220.5}}}).rec`)));
  const rd=E(`(()=>{const W=pickWhy({...best5State().top3[0],date:today()});return JSON.stringify({b:W.bullets.slice(0,3),s:W.script});})()`);T('the pick\'s story leads with its spot and what the price needs',/^Montr.*played the day before/.test(JSON.parse(rd).b[0])&&/it has to hit 56% of the time\. This spot has hit 60%/.test(JSON.parse(rd).b[1]),rd);
  T('a projected final that loses the pick stays out of its story',E(`seatProjOk({m:'spread',sd:'away',line:3},'Our projected final is CLE 17, BAL 23.')`)===false&&E(`seatProjOk({m:'spread',sd:'away',line:7},'Our projected final is CLE 17, BAL 23.')`)===true&&E(`seatProjOk({m:'total',sd:'under',line:44},'Our projected final is CLE 17, BAL 23.')`)===true&&E(`seatProjOk({m:'ml',sd:'away'},'Our projected final is DAL 3.1, MTL 2.9.')`)===true);
  /* the record follows the card */
  E(`seatLogNow()`);const L=JSON.parse(E(`JSON.stringify(get(SEAT_KEY,null))`));T('the locked pick is on the spots\' own record',L&&L.d==='2026-12-27'&&L.rows.length===1&&L.rows[0].c===1&&L.rows[0].pk==='DAL ML',J(L));
  T('writing that record never throws away the characters\' cached reads',E(`CHAR_KEEP.has('d4.seats')`)===true);
  /* a hoops total taken early outlives a re-run */
  E(`(()=>{const x={sp:'nba',gid:'9',game:'MIA@LAL',start:'2026-12-28T03:00Z',m:'total',sd:'over',pick:'Over 221',price:-110,line:221,p:0.57,cf:0.57,ev:6,fit:6,seat:{r:'open',x:{o:220.5}},chars:[],confBy:['Sim'],conf:1,main:true};
    const T=get(TC_KEY,{});T.by.nba={ts:Date.now(),picks:[],seats:[],seatg:['MIA@LAL']};set(TC_KEY,T);set('d4.b3keep',{d:today(),keys:['nba|MIA@LAL|Over 221'],early:[x]});})()`);
  const r2=JSON.parse(E(`JSON.stringify(best5Build().top3.map(x=>[x.pick,x.price]))`));T('a hoops total on the card keeps its seat through a re-run, at the number it was taken at',J(r2)===J([['Over 221',-110],['DAL ML',-125]]),J(r2));
  NOW=Date.parse('2026-12-28T03:01:00Z');T('…until its game starts',E(`(TODAY_T=0,best5Build().top3.length)`)===0);NOW=Date.parse('2026-12-27T15:00:00Z');E(`TODAY_T=0;localStorage.removeItem('d4.b3keep')`);
  /* near misses and the empty day */
  E(`(()=>{const T=get(TC_KEY,{});T.by.nfl.seatNear=[{r:'road',sp:'nfl',game:'NE@NYJ',start:'2026-12-27T18:00Z',m:'spread',sd:'away',line:3,price:-120,p:null,ev:0,pick:'NE +3',miss:'opened as the favorite (-6.5) and the number flipped: that\\'s news, not this spot'}];set(TC_KEY,T);})()`);
  const nl=JSON.parse(E(`JSON.stringify(best3Near(5))`));T('what came close says why, and never lists a pick that\'s on the card',nl.length===1&&nl[0].pick==='NE +3'&&/^Division road dog: opened as the favorite/.test(nl[0].why),J(nl));
  const em=E(`b3EmptyWhyHtml({why:{seat:1,total:14,off:0},near:[]})`);T('an empty day says how many games were read',/14 games read, and none sat in one of the four spots/.test(em),em);
  const cap=E(`bestPublicCardHtml({d:today(),top3:[],locked:true,why3:{seat:1,total:14}},{})`);T('…and the card says it plainly',/None of the four spots is on the board today/.test(cap));
  /* the panel and the switches */
  const pan=E(`engineRoomHtml()`);T('the health board still opens the Engine Room, the four spots right under it',/^<div class="tkt" id="healthBoard"/.test(pan)&&pan.indexOf('id="seatLog"')>0&&pan.indexOf('id="seatLog"')-pan.indexOf('id="healthBoard"')<pan.length/2&&(pan.match(/id="seatLog"/g)||[]).length===1,pan.slice(0,120));
  T('the Engine Room has the four spots, their records and the way back',/id="seatLog"/.test(pan)&&/500-384/.test(pan)&&/436-339/.test(pan)&&/830-493/.test(pan)&&/967-699/.test(pan)&&/Switch back to the old Best 3/.test(pan));
  E(`seatSet('rest',false)`);T('one spot switched off: its pick leaves the card and the characters\' calls',E(`best5Build().top3.length`)===0&&E(`seatLive('rest','2026-12-27')`)===false&&E(`seatOn()`)===true);E(`seatSet('rest',true)`);
  T('…and back on',E(`best5Build().top3.length`)===1);
  E(`seatSet('all',false)`);T('one tap goes back to the old Best 3, for today and on',E(`seatOn()`)===false&&E(`best3Pool({},null).why.seat`)===undefined&&E(`ownNow(__O__)`)===false);E(`seatSet('all',true)`);T('…and one tap puts the spots back',E(`seatOn()`)===true);
  }catch(e){fail++;console.log('FAIL threw — '+(e&&e.stack));}
  /* ══ 4 · the public app ══ */
  (async()=>{try{const c=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(path.join(WD,'desk/card.js'),'utf8').replace(/import \{[^}]+\} from '\.\/insignia[^\n]*/,'const chipSvg=()=>"";').replace(/import \{[^}]+\} from '\.\/gcgo[^\n]*/,'const gcAttr=()=>"";')).toString('base64'));
    const a=c.ringHtml(0.55,{lab:'Division road dog'}),b=c.ringHtml(0.55),d=c.ringHtml(0.66);
    T('public card: a spot\'s ring is gold, says it\'s a hit rate and leaves the 62% bar off',/pc-ring on spot/.test(a)&&/Hit rate/.test(a)&&/In this spot/.test(a)&&!/Under 62|class="nt"/.test(a));
    T('…a character\'s number keeps the bar',/Under 62%/.test(b)&&/Over 62%/.test(d)&&/class="nt"/.test(b));
    const src=fs.readFileSync(path.join(WD,'desk/card.js'),'utf8'),kit=fs.readFileSync(path.join(WD,'desk/kit.js'),'utf8');T('…the reason and the record sit under the pick, and share images say SPOT',/spotHtml\(x\.seat\)/.test(src)&&/spot \? 'SPOT' : 'CONF'/.test(kit));
    const pf=fs.readFileSync(path.join(WD,'desk/proof.html'),'utf8');T('the Proof Vault says when the rules changed',/From Dec 27 the Best 3 comes only from four spots/.test(pf)&&/touched no earlier result/.test(pf));
  }catch(e){fail++;console.log('FAIL public app threw — '+(e&&e.stack));}
  console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();
},6500);
