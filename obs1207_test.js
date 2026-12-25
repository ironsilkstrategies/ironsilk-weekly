/* machine v3.5.63 (3.5.64: the Film Room and the Line Check join the panel) · THE OBSERVATORY. Dec 6, Chris: "how will I know something doing its job if I can't see it and it's behind the scenes …
   like the genome, I'm supposed to study it from somewhere instead of asking you if it's doing its job … same with what constitutes a
   retreat and what that ui will look like for me". This checks every light's rules on plain data, then the screen on the NHL page with a
   made-up ledger, genome, Retreat and Shadow League: the numbers each instrument shows, which door each official pick came through, the
   gut calls the cap held back (official without it, not with it), the days that never got their finals, the open and close paths, the
   Command Deck button, the dock room, the Engine Room card, an empty phone, and that it writes nothing but its own daily log. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);

/* ── the pure parts, straight from the file ── */
const O=require(path.join(W,'desk-obs.js'));
{const B=O.obsBand([{g:1,hit:1,u:0.9,p:0.66},{g:1,hit:0,u:-1,p:0.64},{g:1,push:1,u:0,p:0.7},{g:0,p:0.65},null]);
  T('obsBand: 1–1–1 with one waiting, units, claimed from the decided picks only',B.n===4&&B.g===3&&B.w===1&&B.l===1&&B.pu===1&&B.u===-0.1&&B.say===0.65&&B.hit===0.5,JSON.stringify(B));}
T('obsGutBar: 75% on a moneyline, 78% for the Underdog Spotter, 70% on a side or total',O.obsGutBar({market:'ml',voice:'Coach'})===0.75&&O.obsGutBar({market:'ml',voice:'Dog'})===0.78&&O.obsGutBar({market:'spread',voice:'Dog'})===0.70&&O.obsGutBar({market:'total'})===0.70);
{const cells=[{v:'Banker',m:'ml',name:'The Banker',gen:3,tried:4,heirs:[{id:'a',z:2.11,n:147,days:6},{id:'b',z:0.4,n:147,days:6}]},
  {v:'Judge',m:'spread',name:'The Judge',gen:1,tried:2,heirs:[{id:'c',z:1.9,n:120,days:12}]},
  {v:'Scout',m:'total',name:'The Scout',gen:1,tried:2,heirs:[{id:'d',z:1.9,n:120,days:12,du:-2}]},
  {v:'Sim',m:'ml',name:'The Simulator',gen:1,tried:1,heirs:[{id:'e',z:-0.5,n:20,days:3}]}];
  const R=O.obsRace(cells,{d:'2026-12-06',minN:100,minDays:10,bar:1.5,luck:0.25});const by=k=>R.find(r=>r.v+'|'+r.m===k);
  T('obsRace: one row per bloodline (its best heir), best first',R.length===4&&by('Banker|ml').id==='a'&&R[0].v==='Judge',R.map(r=>r.v+':'+r.id).join(','));
  T('obsRace: the bar grows with every doubling tried (4 tried → 2.0σ, 2 tried → 1.75σ)',by('Banker|ml').bar===2&&by('Judge|spread').bar===1.75);
  T('obsRace: clears every bar → ready; clears the edge and games but not days → the day it takes the chair',by('Judge|spread').ready&&!by('Banker|ml').ready&&by('Banker|ml').eta==='2026-12-10'&&by('Judge|spread').eta==null,JSON.stringify(by('Banker|ml')));
  T('obsRace: an heir whose official picks trail the champion\'s by more than a unit is not ready',!by('Scout|total').ready&&by('Scout|total').eta==null);
  T('obsRace: a negative edge reads as no progress, never below zero',by('Sim|ml').pz===0);}
const NOW0=Date.parse('2026-12-06T16:00:00Z'),h=3600e3;
const L=(f,o)=>{const r=f(o);return r&&r.c;};
T('Genome light: ⚪ never ran · 🔴 failed last · 🔴 31 hours quiet',L(O.obsLightGenome,{})==='w'&&L(O.obsLightGenome,{okTs:NOW0-5*h,failTs:NOW0-h,failErr:'x',now:NOW0})==='r'&&L(O.obsLightGenome,{okTs:NOW0-31*h,now:NOW0})==='r');
T('Genome light: 🟢 a generation turned · 🟢 an heir is ready · 🟢 an heir is ahead · 🟡 otherwise',L(O.obsLightGenome,{okTs:NOW0-h,now:NOW0,promos:1})==='g'&&L(O.obsLightGenome,{okTs:NOW0-h,now:NOW0,ready:1})==='g'&&L(O.obsLightGenome,{okTs:NOW0-h,now:NOW0,ahead:2})==='g'&&L(O.obsLightGenome,{okTs:NOW0-h,now:NOW0})==='y');
T('Shadow League light: ⚪ no replay · 🔴 three days quiet · 🟢 found a walk · 🟡 found none',L(O.obsLightShadow,{})==='w'&&L(O.obsLightShadow,{ranD:'2026-12-03',d:'2026-12-06'})==='r'&&L(O.obsLightShadow,{ranD:'2026-12-06',d:'2026-12-06',qual:2,n:900})==='g'&&L(O.obsLightShadow,{ranD:'2026-12-05',d:'2026-12-06',qual:0,n:900})==='y');
{const d='2026-12-06',r0={ranD:d,d};
  T('Retreat light: ⚪ no look · 🔴 three days quiet · 🔴 an adopted walk giving back 3u',L(O.obsLightRetreat,{})==='w'&&L(O.obsLightRetreat,{ranD:'2026-12-03',d})==='r'&&L(O.obsLightRetreat,{...r0,walks:[{liveDelta:-3.2,livePass:4}]})==='r');
  T('Retreat light: 🟢 an adopted walk saving (3+ skipped) · 🟢 a trial on track',L(O.obsLightRetreat,{...r0,walks:[{liveDelta:0.5,livePass:3}]})==='g'&&L(O.obsLightRetreat,{...r0,trials:[{fwDelta:1.2,fwPass:3}]})==='g');
  const fresh=O.obsLightRetreat({...r0,trials:[{fwPass:0,decide:'2026-12-20'},{fwPass:0,decide:'2026-12-21'}]});
  T('Retreat light: ⚪ trials with nothing graded yet, naming the first verdict day',fresh.c==='w'&&/Too early/.test(fresh.why)&&/Dec 20/.test(fresh.why),fresh.why);
  T('Retreat light: 🟡 trials with graded calls that haven\'t saved money · ⚪ watching with no trials',L(O.obsLightRetreat,{...r0,trials:[{fwDelta:-0.5,fwPass:2}]})==='y'&&L(O.obsLightRetreat,{...r0})==='w');
  T('Retreat light: a walk adopted today with nothing skipped yet is not called helping',L(O.obsLightRetreat,{...r0,walks:[{liveDelta:0,livePass:0}]})==='w');
  T('Protocol light: ⚪ not run · 🔴 an own recipe reading worse on 60+ · 🟢 an own recipe better · 🟢 a trial better',L(O.obsLightProtocol,{})==='w'&&L(O.obsLightProtocol,{...r0,own:[{n:60,gain:-0.005}]})==='r'&&L(O.obsLightProtocol,{...r0,own:[{n:25,gain:0.001}]})==='g'&&L(O.obsLightProtocol,{...r0,trials:[{n:20,gain:0.003}]})==='g');
  T('Protocol light: ⚪ trials with no forward calls yet · 🟡 trials with some, none better',L(O.obsLightProtocol,{...r0,trials:[{n:0,gain:0}]})==='w'&&L(O.obsLightProtocol,{...r0,trials:[{n:12,gain:-0.001}]})==='y');}
{const B=(w,l,u,say,hit,b62)=>O.obsLightBar({on:true,from:'2026-12-01',w,l,u,say,hit,b62:b62||{w:0,l:0,u:0}});
  T('62% bar light: ⚪ before Dec 1 · ⚪ under 15 graded',L(O.obsLightBar,{on:false})==='w'&&B(8,6,1,0.66,0.57).c==='w');
  T('62% bar light: 🔴 8+ points under the claim on 40+ graded',B(36,28,-7.7,0.66,0.563).c==='r');
  T('62% bar light: 🔴 the 62–70 band down 5+ units on 25+ graded',B(20,10,2,0.66,0.667,{w:12,l:14,u:-5.5}).c==='r');
  T('62% bar light: 🟢 in profit and within 4 points, band not losing · 🟡 otherwise',B(20,10,3,0.68,0.667,{w:10,l:5,u:1}).c==='g'&&B(20,14,-1,0.66,0.59).c==='y');
  const r=B(36,28,-7.7,0.66,0.563);T('62% bar light: says the record in words',/36–28/.test(r.why)&&/−7\.7u/.test(r.why)&&/56%/.test(r.why)&&/66%/.test(r.why),r.why);}
{const G=held=>O.obsLightGut({on:true,held});
  T('Gut cap light: ⚪ nothing held · ⚪ under 8 graded · 🟢 held calls lost · 🔴 held calls won 2u+ · 🟡 about even',L(O.obsLightGut,{on:false})==='w'&&G({n:0}).c==='w'&&G({n:9,w:3,l:3,u:-1}).c==='w'&&G({n:29,w:11,l:14,u:-4.46}).c==='g'&&G({n:20,w:12,l:6,u:4}).c==='r'&&G({n:20,w:9,l:9,u:0.5}).c==='y');}
T('Results light: ⚪ nothing to grade · 🔴 a day 2+ back short · 🟡 only yesterday filling · 🟢 all in',L(O.obsLightGrader,{n:0})==='w'&&L(O.obsLightGrader,{n:900,holes:[{d:'2026-12-03',wait:766,n:789}],wait:766})==='r'&&L(O.obsLightGrader,{n:900,holes:[],fill:[{d:'2026-12-05',wait:40,n:300}],wait:40})==='y'&&L(O.obsLightGrader,{n:900,holes:[],fill:[],wait:3})==='g');
{const P=O.obsPulse([{d:'2026-12-04',L:{genome:'g'}},{d:'2026-12-06',L:{genome:'y'}},{d:'2025-01-01',L:{genome:'r'}}],'genome','2026-12-06');
  T('obsPulse: fourteen days, oldest first, a gap where nothing was logged',P.length===14&&P[13].d==='2026-12-06'&&P[13].c==='y'&&P[12].c===null&&P[11].c==='g'&&P[0].d==='2026-11-23',JSON.stringify(P.slice(10)));}
{const V=O.obsVerdict({a:{c:'g'},b:{c:'g'},c:{c:'r'},d:{c:'w'}});T('obsVerdict: one line for the board',V.g===2&&V.r===1&&V.w===1&&V.text==='4 lights: 2 helping · 1 needs a look · 1 too early to tell.',V.text);}

/* ── the screen, on the NHL page, with a made-up phone ── */
const NOW=Date.parse('2026-12-06T16:00:00Z'),D='2026-12-06';
let id=0;const c=(sp,date,voice,game,market,side,price,cf,extra)=>({id:'t'+(++id),sp,date,game,gid:'g'+id,voice,market,side,line:market==='ml'?null:market==='total'?220.5:-3.5,price,pick:(extra&&extra.pick)||game.split('@')[side==='home'?1:0]+' '+(market==='ml'?'ML':market),cf,...(extra||{})});
const G=(hit,price)=>({graded:true,hit,units:hit?(price>0?price/100:100/Math.abs(price)):-1});
const VC=[
  c('nhl','2026-12-02','Judge','BOS@NYR','ml','away',-140,0.66,G(true,-140)),           /* the bar, graded win */
  c('nhl','2026-12-02','Judge','PIT@PHI','ml','home',110,0.64,G(false,110)),            /* the bar, graded loss */
  c('nba','2026-12-03','Judge','LAL@DEN','spread','home',-110,0.75,G(true,-110)),       /* the bar at 70%+, graded win */
  c('nba','2026-12-04','Judge','MIA@ORL','total','over',-110,0.63),                     /* the bar, Dec 4, never graded */
  c('nhl',D,'Judge','DAL@CHI','ml','away',-130,0.65),                                   /* the bar, today, 62–70 */
  c('nhl','2026-12-02','Coach','NJ@WSH','ml','home',-120,0.80,{cG:80,__gut:1,__h:0.80,__cap:0.66,...G(false,-120)}),   /* gut: held back by the cap, lost */
  c('nhl','2026-12-03','Coach','MIN@STL','spread','home',-110,0.74,{cG:74,__gut:1,__h:0.74,__cap:0.72,...G(true,-110)}),/* gut: official either way */
  c('nhl',D,'Coach','SEA@VAN','ml','away',-110,0.78,{cG:78,__gut:1,__h:0.78,__cap:0.60}),                                /* gut: held back today */
  c('nhl','2026-12-03','Judge','TOR@MTL','ml','home',-120,0.55),                        /* not official: the results feed's Dec 3 hole */
  c('nhl','2026-12-03','Scout','TOR@MTL','ml','home',-120,0.55),
  c('nba','2026-11-30','Judge','OLD@ONE','ml','home',-140,0.72,G(true,-140)),           /* Nov 30: before the 62 rule, not counted */
  c('nhl',D,'Banker','CAR@FLA','ml','home',-150,0.66),                                  /* a promoted generation's call today */
];
const HEIRS={v:1,tried:{'Banker|ml':4,'Judge|spread':2},cells:{
  'Banker|ml':{v:'Banker',m:'ml',gen:3,champ:{id:'g3',lab:'one gene moved',since:'2026-11-30',gen:3},
    heirs:[{id:'h1',st:'shadow',born:'2026-11-30',z:2.11,n:147,kind:'near'},{id:'h2',st:'shadow',born:'2026-12-01',z:0.3,n:120,kind:'pair'},{id:'h0',st:'retired',born:'2026-11-26',retired:'2026-11-30',why2:'clearly worse'}],
    hist:[{gen:1,champ:'base',lab:'the original confidence',from:null,to:'2026-11-25',why:'retired — a one-gene heir beat it'},{gen:2,champ:'g2',lab:'x',from:'2026-11-26',to:'2026-11-29',why:'retired — a leap beat it'}]},
  'Judge|spread':{v:'Judge',m:'spread',gen:1,champ:{id:'base',lab:'the original confidence',since:null,gen:1},heirs:[{id:'j1',st:'shadow',born:'2026-11-29',z:0.9,n:277,kind:'leap'}],hist:[]}}};
const RT={v:1,d:D,league:{d:D,n:3157,top:{Judge:[{ver:'chalk150+puck',sc:4.2,fit:6.1,hold:2.3,pass:44,twin:0.9,ktwin:0.88}],Covers:[{ver:'diet',sc:9,fit:5.2,hold:39.2,pass:490,twin:0.85,ktwin:0.84}]}},
  by:{Judge:{story:[{d:'2026-12-01',k:'look',t:'I pick like The Banker 90% of the time.'}],tried:{},mirror:{twin:{with:'Banker',name:'The Banker',pct:0.9,n:300},weak:[{k:'ncaab|total|over',w:44,l:78,u:-38.1}],snipers:[],fav:0.8},
      trial:{ver:'chalk150+puck',since:'2026-12-01',league:true,fw:{n:30,base:-2,kept:0.4,pass:5,passU:-2.4,delta:2.4,twin:0.9,ktwin:0.88}},lastLook:'2026-12-01',
      cp:{trial:{since:'2026-12-01',m:{w:0.75,bins:[]},hold:{brier:0.2357,cur:0.2378,n:1159},fw:{n:24,brier:0.231,cur:0.234,gain:0.003,say:0.64,hit:0.6}}}},
    Scout:{story:[{d:'2026-11-20',k:'adopt',t:'New walk in life: I stop chasing dogs longer than +300.'}],tried:{},mirror:{twin:null,weak:[],snipers:[]},adopted:{ver:'long300',since:'2026-11-20',live:{pass:4,delta:1.2}},lastLook:'2026-12-03'},
    Brain:{story:[],tried:{},mirror:{},lastLook:'2026-12-02'}}};
const OBSLOG=[{d:'2026-12-05',ts:NOW-864e5,L:{genome:'g',shadow:'y',retreat:'w',protocol:'w',bar:'y',gut:'g',grader:'r'},k:{}}];
const AP={heirs:{ok:{ts:NOW-2*3600e3,n:0,ms:30}}};
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const sets=[];
const mk=(url,seed)=>new JSDOM(html,{runScripts:'dangerously',url,pretendToBeVisual:true,beforeParse(w){w.__CAP_FROM__=w.__CAP_FROM__||"2099-12-31";/* v3.5.73 · a card written before the three-a-day cap; runs under the rule it was written for */ 
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');if(seed)seed(w);}}).window;
const w=mk('https://ironsilkweekly.com/nhl.html',w=>{w.localStorage.setItem('d4.voices',JSON.stringify(VC));});
const e=mk('https://ironsilkweekly.com/nhl.html?obs=1');   /* an empty phone, opened straight to the Observatory */
setTimeout(async()=>{try{
  /* the honest number: __h is what the honest standard leaves; a gut call (__gut) is capped to __cap while the cap is on */
  w.eval(`coachConf=x=>x.__gut&&wbGutFrom()<=String(x.date).slice(0,10)?x.__cap:(x.__h!=null?x.__h:confOf(x))`);
  w.eval(`set(HEIR_KEY,${JSON.stringify(HEIRS)});set(RT_KEY,${JSON.stringify(RT)});set(OBS_LOG_KEY,${JSON.stringify(OBSLOG)});set(AP_STEPS_KEY,${JSON.stringify(AP)})`);
  w.eval(`try{RT_GATE_C.sig='';}catch(e){}`);
  T('the machine sees today as Dec 6, on v3.5.63 or later',w.eval('today()')===D&&(()=>{const v=w.eval('DESK_VER').split('.').map(Number);return v[0]===3&&v[1]===5&&v[2]>=63;})(),w.eval('DESK_VER'));
  T('the module is on the page, wired once',w.eval(`typeof obsOpen`)==='function'&&w.eval(`typeof obsCollect`)==='function'&&w.eval('window.__OBS_WIRED__')===1);
  /* which door each official pick came through */
  const pa=i=>w.eval(`obsPath(get(VOICES_KEY,[])[${i}])`);
  T('doors: the 62% bar for a founder at 62%+, a gut call for the Coach\'s gut',pa(0)==='bar'&&pa(2)==='bar'&&pa(6)==='gut',[pa(0),pa(2),pa(6)].join(','));
  T('doors: a born heir is its own door, and its claim is its own chance',w.eval(`CHARS.__TK={kid:1,name:'Test Heir'};const x={voice:'__TK',date:'${D}',market:'ml',price:-120,cf:0.66};const r=[obsPath(x),typeof obsClaim(x,'heir')];delete CHARS.__TK;r.join(',')`)==='heir,number');
  /* writes: watch every set() the screen makes */
  w.eval(`window.__SETS=[];const __s=set;set=function(k,v){window.__SETS.push(k);return __s.apply(this,arguments);}`);
  const M=await w.eval('obsMeasure(true)');
  T('the bar reads every official pick since Dec 1 and nothing from Nov 30 (six at the floor, one gut call)',M&&M.from==='2026-12-01'&&M.off===7&&M.f62n===6,M&&JSON.stringify({off:M.off,f62:M.f62n}));
  T('…the floor\'s record: 2–1 graded, one waiting from Dec 4, two today, claimed against hit',M.all.w===2&&M.all.l===1&&M.all.n===6&&Math.abs(M.all.say-0.683)<0.002&&Math.abs(M.all.hit-0.667)<0.002,JSON.stringify(M.all));
  T('…the 62–70 band and the 70%+ band apart',M.b62.w===1&&M.b62.l===1&&M.b70.w===1&&M.b70.l===0,JSON.stringify([M.b62,M.b70]));
  T('…every door with its own record, and the whole card',M.paths.find(p=>p.k==='bar').n===6&&M.paths.find(p=>p.k==='gut').n===1&&M.card.n===7&&M.card.w===3&&M.card.l===1&&M.paths.find(p=>p.k==='bar').who[0].name===w.eval(`charName('Judge')`),JSON.stringify(M.paths.map(p=>p.k+':'+p.n)));
  T('…official picks still waiting from earlier days, by day',M.wait.length===1&&M.wait[0].d==='2026-12-04'&&M.wait[0].n===1,JSON.stringify(M.wait));
  T('the gut cap: held back = official without the cap, not with it (the 80% call capped to 66%, and today\'s)',M.held.n===2&&M.held.w===0&&M.held.l===1&&M.held.u===-1&&M.today.held.length===1&&M.gutN===3&&M.gutOff===1,JSON.stringify({n:M.held.n,w:M.held.w,l:M.held.l,u:M.held.u,gutN:M.gutN,off:M.gutOff}));
  T('…and the cap\'s start date is put back exactly as it was',w.eval(`Object.prototype.hasOwnProperty.call(window,'__GUT_FROM__')`)===false&&w.eval('wbGutFrom()')==='2026-12-01');
  T('…held-back rows carry the gut number, the honest number and the bar',(()=>{const r=M.held.rows.find(x=>x.d==='2026-12-02');return r&&r.gut===0.8&&r.honest===0.66&&r.bar===0.75;})(),JSON.stringify(M.held.rows[0]));
  T('measuring wrote nothing',w.eval('window.__SETS.length')===0,w.eval('JSON.stringify(window.__SETS)'));
  const Dd=w.eval('obsCollect()');
  T('genome: bloodlines, versions tried, generations turned, heirs reading',Dd.E.genome.cells===2&&Dd.E.genome.tried===6&&Dd.E.genome.gens===2&&Dd.E.genome.shadow===3,JSON.stringify({c:Dd.E.genome.cells,t:Dd.E.genome.tried,g:Dd.E.genome.gens,s:Dd.E.genome.shadow}));
  T('genome: 🟢 two generations turned in two weeks, ran two hours ago',Dd.L.genome.c==='g'&&/2 generations/.test(Dd.L.genome.why)&&Dd.E.genome.promos===2,Dd.L.genome.why);
  T('genome: the race names the Banker\'s heir and the day it takes the chair if it holds',Dd.E.genome.race[0].v==='Banker'&&Dd.E.genome.race[0].eta==='2026-12-10',JSON.stringify(Dd.E.genome.race[0]));
  T('genome: today\'s calls by the promoted generation are named',Dd.E.genome.todayCalls.length===1&&Dd.E.genome.todayCalls[0].v==='Banker');
  T('genome: the journal has the crowning and the retirement',Dd.E.genome.events.some(x=>/Generation 3 took the chair/.test(x.t))&&Dd.E.genome.events.some(x=>/retired/.test(x.t)),JSON.stringify(Dd.E.genome.events.map(x=>x.t)));
  T('Shadow League: last night\'s replay, versions, finds, and which find is on trial',Dd.E.shadow.ranD===D&&Dd.E.shadow.n===3157&&Dd.E.shadow.qual===2&&Dd.E.shadow.top[0].v==='Covers'&&Dd.E.shadow.tries.length===1&&Dd.L.shadow.c==='g',JSON.stringify({q:Dd.E.shadow.qual,t:Dd.E.shadow.top.map(x=>x.v)}));
  const rj=Dd.E.retreat.rows.find(r=>r.v==='Judge'),rs=Dd.E.retreat.rows.find(r=>r.v==='Scout');
  T('Retreat: the Judge is on day 6 of 14, decides Dec 15, twin 90% like the Banker',rj&&rj.st==='trial'&&rj.trial.day===6&&rj.trial.decide==='2026-12-15'&&rj.twin.pct===0.9&&rj.trial.lab==='No heavy chalk (-150) + Puck-line owner',JSON.stringify(rj&&rj.trial));
  T('Retreat: the Scout walks a new outlook since Nov 20',rs&&rs.st==='walk'&&rs.walk.lab==='No long shots (+300)'&&rs.walk.since==='2026-11-20');
  T('Retreat: 🟢 the Scout\'s walk is saving money',Dd.L.retreat.c==='g',Dd.L.retreat.why);
  T('Protocol: the Judge\'s recipe on trial reads better (🟢), 75% Sim',Dd.E.protocol.rows.length===1&&Dd.E.protocol.rows[0].w===0.75&&Dd.L.protocol.c==='g',JSON.stringify(Dd.E.protocol.rows[0]));
  T('results coming in: Dec 3 is a hole (its calls never graded) only if it\'s past the straggler allowance; Dec 4\'s one waits',Dd.E.grader.days.length===10&&Dd.E.grader.wait===3&&Dd.E.grader.days.find(x=>x.d==='2026-12-03').wait===2,JSON.stringify(Dd.E.grader.days.filter(x=>x.n)));
  /* open it */
  w.eval('obsOpen()');await new Promise(r=>setTimeout(r,400));
  const box=w.document.getElementById('obsLayer');
  T('opens over everything: a dialog layer above the Sweat Board',!!box&&box.getAttribute('role')==='dialog'&&/z-index:9200/.test(w.document.getElementById('obsCss').textContent));
  const txt=box.textContent;
  T('every instrument and the journal are on it',['ob-genome','ob-shadow','ob-retreat','ob-film','ob-protocol','ob-bar','ob-gut','ob-line','ob-grader','ob-journal'].every(k=>!!w.document.getElementById(k)),[...box.querySelectorAll('.obCard')].map(x=>x.id).join(','));
  T('ten lamps (v3.5.67: + the Memory; v3.5.68: + the Lab, wide) and the foundation, each a button that jumps to its card',box.querySelectorAll('.obPanel .obLamp').length===10&&!!box.querySelector('.obPanel .obBase')&&/obsJump\('genome'\)/.test(box.querySelector('.obLamp').getAttribute('onclick'))&&/obsJump\('grader'\)/.test(box.querySelector('.obPanel .obBase').getAttribute('onclick')));
  T('each card has its light, its why, what it is, today, the rules and a pulse',[...box.querySelectorAll('.obCard:not(.obJ)')].every(cd=>cd.querySelector('.obL')&&cd.querySelector('.obWhy')&&cd.querySelector('.obWhat')&&cd.querySelector('.obToday')&&cd.querySelector('.obRules')&&cd.querySelector('.obPulse')),[...box.querySelectorAll('.obCard:not(.obJ)')].filter(cd=>!cd.querySelector('.obToday')).map(x=>x.id).join(','));
  T('the bar card names today\'s 62–70 pick and the door table',/Dallas|DAL/.test(box.querySelector('#ob-bar .obToday').textContent)&&!!box.querySelector('#ob-bar .obDoors')&&/The whole official card/.test(box.querySelector('#ob-bar').textContent));
  T('the gut card names today\'s held call with gut → honest against the bar',/gut 78% → honest 60%, needs 75%/.test(box.querySelector('#ob-gut .obToday').textContent),box.querySelector('#ob-gut .obToday').textContent.slice(0,300));
  T('the Retreat card shows the trial day, the decision day and the Judge\'s own words (folded)',/day 6 of 14 · decides Dec 15/.test(box.querySelector('#ob-retreat').textContent)&&!!box.querySelector('#ob-retreat details.obIn')&&/I pick like The Banker 90%/.test(box.querySelector('#ob-retreat').textContent));
  T('the pulse shows yesterday\'s logged light and today\'s',(()=>{const p=box.querySelector('#ob-genome .obPulse');const d=[...p.querySelectorAll('.pd')];return d.length===14&&d[12].classList.contains('g')&&!d[13].classList.contains('none');})());
  T('the verdict line counts eleven lights',/^11 lights:/.test(box.querySelector('.obVerdict').textContent.trim()),box.querySelector('.obVerdict').textContent);
  T('it says it changes nothing',/Read only: the Observatory watches the engines and changes nothing they do/.test(txt));
  /* a folded rule stays open across a redraw */
  const det=box.querySelector('#ob-genome .obRules');det.open=true;w.eval(`obsToggle(document.querySelector('#ob-genome .obRules'))`);w.eval('obsRender()');
  T('an opened rule stays open when the screen redraws',w.document.querySelector('#ob-genome .obRules').open===true);
  T('opening wrote only its own daily log (today\'s entry, yesterday kept)',(()=>{const s=w.eval('JSON.stringify(window.__SETS)');const k=JSON.parse(s);const L=w.eval('JSON.stringify(obsLog())');const LL=JSON.parse(L);return k.length>0&&k.every(x=>x==='d4.obslog')&&LL.length===2&&LL[1].d===D&&LL[1].L.grader&&LL[0].d==='2026-12-05';})(),w.eval('JSON.stringify(window.__SETS)')+' '+w.eval('JSON.stringify(obsLog()).slice(0,300)'));
  T('the address bar carries ?obs=1 while it is open',/[?&]obs=1/.test(w.location.search),w.location.href);
  w.eval('obsClose()');
  T('✕ closes it and takes ?obs=1 back off the address',!w.document.getElementById('obsLayer')&&!/obs=1/.test(w.location.href),w.location.href);
  w.eval('obsOpen()');w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
  T('Escape closes it too',!w.document.getElementById('obsLayer'));
  /* the doors in */
  T('Command Deck: a 🔭 Observatory button beside Sweat',(()=>{try{w.eval('deckOpen()');}catch(err){}const b=[...w.document.querySelectorAll('.dkB')].find(x=>/Observatory/.test(x.textContent));try{w.eval('deckClose()');}catch(err){}return!!b&&/obsOpen\(\)/.test(b.getAttribute('onclick'));})());
  T('the dock lists it as a room (Engines)',w.eval(`(window.D4_DOCK_ROOMS||[]).filter(x=>x.id==='obs').length`)===1&&w.eval(`(window.D4_DOCK_ROOMS||[]).find(x=>x.id==='obs').lab`)==='Engines');
  T('the header has its button',!!w.document.querySelector('header nav .obsTabBtn')||!w.document.querySelector('header nav'));
  T('the Engine Room ends with an Observatory card and still starts with the health board',(()=>{const h=w.eval('engineRoomHtml()');return/id="obsCard"/.test(h)&&h.indexOf('id="obsCard"')>h.length/2;})());
  /* the genome card's link goes to the Generations room's race tab */
  w.eval('obsOpen()');w.eval(`obsGoGen('race')`);await new Promise(r=>setTimeout(r,600));
  T('Every heir ↗ closes the Observatory and opens the Generations room on the race',!w.document.getElementById('obsLayer')&&!!w.document.getElementById('genView')&&w.eval('GEN_TAB')==='race',w.eval('GEN_TAB'));
  try{w.document.getElementById('genView').remove();}catch(err){}
  /* daily: once a day, and not again the same day */
  w.eval('window.__SETS=[]');await w.eval('obsDaily()');
  T('the daily read skips a day already logged',w.eval('window.__SETS.length')===0);
  /* an empty phone opened straight to ?obs=1 */
  await new Promise(r=>setTimeout(r,300));
  const eb=e.document.getElementById('obsLayer');
  T('?obs=1 opens it on load',!!eb);
  await e.eval('obsMeasure(true)');const ED=e.eval('obsCollect()');
  T('an empty phone: no crash, every light ⚪ or 🔴-with-a-reason, nothing invented',['genome','shadow','retreat','film','protocol','bar','gut','line','grader'].every(k=>ED.L[k]&&['w','r'].includes(ED.L[k].c)&&ED.L[k].why),JSON.stringify(Object.fromEntries(Object.entries(ED.L).map(([k,v])=>[k,v.c]))));
  e.eval('obsRender()');T('an empty phone renders every card',e.document.querySelectorAll('#obsLayer .obCard').length===13);   /* 3.5.112: + the trackers */
}catch(err){T('no crash',false,err.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);},3500);
