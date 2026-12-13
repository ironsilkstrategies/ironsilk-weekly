/* machine v3.5.70 · THE LAB'S DOOR, ITS VOICE, AND YOUR PICKS. Dec 11, Chris: "1. Auto but let me know if a change.. 2. Yes 3. Yes".
   1 · a proven ideology goes on the card by itself (its own door, 3 picks a day at most) and comes off the day its record slips; every
       change is told once (a toast, the heal log, the journal).
   2 · your legs: the settled ledger already keeps every leg since Nov 3; the Lab now asks about them as a sixth family ("Your picks").
   3 · the Lab's voice: a character, shown and graded like the others, never a voter, silent until something proves itself, then it
       calls only those bets, official through its door, with its record as its number (no Coach scaling, no memory, no score calls).
   This checks the pure parts (legs → bets, the family, dated statuses and their events, the door's cap / conflicts / steadiness, the
   number, the words) and, on the page, the voice's registration, its calls, the door, the number, the Observatory, the notice, and the
   hourly refresh of today's list. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);
const L=require(path.join(W,'desk-lab.js'));
const day=(d0,n)=>{const x=new Date(d0+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
(async()=>{try{
/* ── your legs → the Lab's bets ── */
T('a leg in words → its bet: totals, a moneyline by team, a spread by team; props and bad dates are not bets',
  L.labLegBet('nhl','BOS@TOR','Over 6.5','2026-12-01')==='nhl|2026-12-01|BOS@TOR|total|over'&&L.labLegBet('nhl','BOS@TOR','Under 6','2026-12-01')==='nhl|2026-12-01|BOS@TOR|total|under'
  &&L.labLegBet('nba','GS@NO','GS ML','2026-12-02')==='nba|2026-12-02|GS@NO|ml|away'&&L.labLegBet('nba','GS@NO','NO -3.5','2026-12-02')==='nba|2026-12-02|GS@NO|spread|home'
  &&L.labLegBet('nba','GS@NO','Cade Cunningham 5+ assists','2026-12-02')===null&&L.labLegBet('nba','GS@NO','LAL ML','2026-12-02')===null&&L.labLegBet('nba','GS@NO','GS ML','Dec 2')===null);
const settled={a:{id:'a',src:'mine',d:'2026-12-01',legs:[{sp:'nhl',g:'BOS@TOR',pk:'Over 6.5',gd:'2026-12-01',h:'W'},{sp:'nhl',g:'BOS@TOR',pk:'Over 6.5',gd:'2026-12-01',h:'W'},{sp:'nba',g:'GS@NO',pk:'GS ML',gd:'2026-12-01',h:'L'}]},
  b:{id:'b',src:'mine',d:'2026-12-01',legs:[{sp:'nhl',g:'BOS@TOR',pk:'Over 6.5',gd:'2026-12-01',h:'W'}]},c:{id:'c',src:'system',d:'2026-12-01',legs:[{sp:'nba',g:'GS@NO',pk:'NO -3.5',gd:'2026-12-01'}]},
  x:{id:'x',deleted:true}};
const locked=[{id:'b',legs:[{sport:'nhl',game:'BOS@TOR',pick:'Over 6.5',gameDate:'2026-12-01'}]},{id:'o',date:'2026-12-02',legs:[{sport:'nba',game:'GS@NO',pick:'NO -3.5'}]},{id:'m',source:'market',legs:[{sport:'nba',game:'GS@NO',pick:'GS ML',gameDate:'2026-12-02'}]}];
const MI=L.labMineIdx(settled,locked);
T('your picks: each ticket counts a bet once; the app\'s own tickets and deleted ones don\'t count; an open ticket counts until it settles',
  MI.get('nhl|2026-12-01|BOS@TOR|total|over')===2&&MI.get('nba|2026-12-01|GS@NO|ml|away')===1&&!MI.has('nba|2026-12-01|GS@NO|spread|home')&&MI.get('nba|2026-12-02|GS@NO|spread|home')===1&&!MI.has('nba|2026-12-02|GS@NO|ml|away')&&MI.size===3,JSON.stringify([...MI]));
/* a planted universe: six weeks of NHL, road favorites (−160) win 80%; you played most road favorites, twice on weekends */
const rng=L.labRng(42);const days=[];const dict={v:[],t:[]};const mine=new Map();
for(let k=0;k<49;k++){const d=day('2026-10-26',k),g=[];for(let j=0;j<12;j++){const roadFav=j%2===0;const hp=roadFav?140:-140,ap=roadFav?-160:120;const aw=roadFav?rng()<0.8:rng()<0.42;
    const GG={ml:{home:{open:hp,close:hp},away:{open:ap,close:ap}},spread:{home:{open:-110,close:-110,ol:roadFav?1.5:-1.5,cl:roadFav?1.5:-1.5},away:{open:-110,close:-110,ol:roadFav?-1.5:1.5,cl:roadFav?-1.5:1.5}},
      total:{over:{open:-110,close:-110,ol:6.5,cl:6.5},under:{open:-110,close:-110,ol:6.5,cl:6.5}}};const game=`R${j}D${k}@H${j}D${k}`;
    g.push(L.labRowOf('nhl',game,GG,[aw?4:2,aw?2:4+(rng()<0.5?1:0)],null,()=>[],()=>null,()=>[],dict));
    if(roadFav&&rng()<0.6)mine.set(['nhl',d,game,'ml','away'].join('|'),[0,6].includes(new Date(d+'T12:00:00Z').getUTCDay())?2:1);}
  days.push({d,g});}
const U=L.labBets(days,dict,{graded:true,mine});const A=L.labAtoms(U,dict);
T('the bets carry how many of your tickets had them; the atoms: you played it, on 2+ tickets; their family is "Your picks"',U.mine.some(x=>x===2)&&U.mine.filter(x=>x>0).length===mine.size
  &&A.has('mine:you played it')&&A.has('mine:on 2+ tickets')&&L.labFam('mine:you played it')==='yours'&&L.LAB_FAMS.some(([f,n])=>f==='yours'&&n==='Your picks'),JSON.stringify({mine:U.mine.filter(x=>x>0).length}));
T('…in plain words',L.labSay({lane:'nhl ml',cond:['mine:you played it']})==='NHL moneylines: you played it'&&L.labAtomSay('mine:on 2+ tickets')==='on 2+ of your tickets');
const disc=await L.labDiscover(U,A,'2026-11-30',{sims:80});
T('discovery asks about your picks with a bar of their own, and names your planted edge',disc.fam.yours&&disc.fam.yours.q>0&&disc.fam.yours.floor!=null&&disc.fam.yours.cands.some(c=>c.key==='nhl ml · mine:you played it'),JSON.stringify(disc.fam.yours).slice(0,300));
/* ── dated statuses and their events ── */
/* each step sees only the days before it, as the machine does (the archive never holds today) */
const upto=d=>{const B=L.labSub(U,i=>U.d[i]<d);return[B,L.labSubAtoms(A,B._ix)];};
const S1=L.labStep(null,...upto('2026-11-30'),'2026-11-30',disc);const k='nhl ml · role:road fav';
T('a run is an event: questions asked, how many named',S1.events.length===1&&S1.events[0].e==='run'&&S1.events[0].q===disc.questions&&S1.events[0].n===Object.keys(S1.cands).length,JSON.stringify(S1.events));
T('…each status is dated from the day it was named',JSON.stringify(S1.cands[k].hist)===JSON.stringify([['2026-11-30','trial']]));
const S2=L.labStep(S1,...upto('2026-12-14'),'2026-12-14',null);
T('proof: 50+ forward bets at +2% and beyond luck, dated, and told (trial → proven)',S2.cands[k].st==='proven'&&S2.cands[k].fw.n>=50&&S2.cands[k].hist.length===2&&S2.cands[k].hist[1][0]==='2026-12-14'
  &&S2.events.some(e=>e.e==='st'&&e.k===k&&e.from==='trial'&&e.to==='proven'&&e.d==='2026-12-14')&&L.labDoorEvent(S2.events.find(e=>e.k===k&&e.to==='proven')),JSON.stringify(S2.cands[k]).slice(0,300));
T('labStOn: what it was on any day (trial before the 14th, proven from it; named before 3.5.70 with no dates: what it is)',L.labStOn(S2.cands[k],'2026-12-13')==='trial'&&L.labStOn(S2.cands[k],'2026-12-14')==='proven'&&L.labStOn(S2.cands[k],'2026-12-20')==='proven'
  &&L.labStOn({st:'trial'},'2026-12-14')==='trial'&&L.labStOn({st:'busted'},'2026-12-14')==='busted');
const Ushort=L.labSub(U,i=>U.d[i]<'2026-12-06');const Ashort=L.labSubAtoms(A,Ushort._ix);const S3=L.labStep(S2,Ushort,Ashort,'2026-12-15',null);
T('its proof slipping is told too (proven → trial: off the card), and dated',S3.cands[k].st==='trial'&&S3.events.some(e=>e.k===k&&e.from==='proven'&&e.to==='trial'&&e.d==='2026-12-15')&&L.labStOn(S3.cands[k],'2026-12-14')==='proven'&&L.labStOn(S3.cands[k],'2026-12-15')==='trial');
T('the words: proved itself (on the card), lost its proof (off it), a run',/proved itself \(\d+–\d+, \+[\d.]+u on games it never saw\)\. It goes on the card through the Lab's door/.test(L.labEventSay({d:'2026-12-14',e:'st',k,from:'trial',to:'proven'},S2))
  &&/lost its proof.*It comes off the card/.test(L.labEventSay({d:'2026-12-15',e:'st',k,from:'proven',to:'trial'},S3))&&/^asked [\d,]+ questions; \d+ new ideolog/.test(L.labEventSay(S1.events[0],S1)),L.labEventSay({d:'2026-12-14',e:'st',k,from:'trial',to:'proven'},S2));
/* ── the door ── */
const DD='2026-12-14',mk=(key,st,z,lane)=>({key,lane:lane||'nhl ml',cond:['x'],found:'2026-11-30',st,hist:[['2026-11-30','trial'],...(st==='proven'?[[DD,'proven']]:[])],fw:{n:60,w:40,l:20,u:9,roi:0.15,z}});
const LD={d:DD,cands:{a:mk('a','proven',2.1),b:mk('b','proven',3.4),c:mk('c','trial',5),e:mk('e','proven',1.9,'nhl total')},
  today:[{key:'a',st:'proven',picks:[{game:'G1@H1',mk:'ml',side:'away',price:-150},{game:'G2@H2',mk:'ml',side:'away',price:-140},{game:'G3@H3',mk:'ml',side:'home',price:-130},{game:'G4@H4',mk:'ml',side:'away',price:-120}]},
    {key:'b',st:'proven',picks:[{game:'G1@H1',mk:'ml',side:'away',price:-150},{game:'G3@H3',mk:'ml',side:'away',price:110}]},{key:'c',st:'trial',picks:[{game:'G5@H5',mk:'ml',side:'away',price:-110}]},
    {key:'e',st:'proven',picks:[{game:'G2@H2',mk:'total',side:'over',line:6.5,price:-110}]}]};
const D1=L.labDoorFill(null,LD,DD);
T('the door: proven only, at most 3 a day, strongest record first; two proven ideologies on one side join (the stronger speaks), on opposite sides they cancel',D1.d===DD&&D1.picks.length===3&&D1.picks[0].game==='G1@H1'&&D1.picks[0].keys.join()==='b,a'
  &&!D1.picks.some(p=>p.game==='G3@H3')&&!D1.picks.some(p=>p.game==='G5@H5')&&D1.picks.every(p=>p.sp==='nhl'),JSON.stringify(D1.picks));
const D2=L.labDoorFill(D1,{...LD,today:[{key:'a',st:'proven',picks:[{game:'G9@H9',mk:'ml',side:'away',price:-150}]}]},DD);
T('…a pick once through stays for the day (no flip-flops as lines move), and the cap holds',D2.picks.length===3&&D2.picks.map(p=>p.game).join()===D1.picks.map(p=>p.game).join());
T('…a new day starts empty (yesterday\'s picks don\'t carry); nothing proven, nothing through',L.labDoorFill(D1,{...LD,d:'2026-12-15',today:[]},'2026-12-15').picks.length===0&&L.labDoorFill(D1,{...LD,d:'2026-12-15'},'2026-12-15').picks.every(p=>p.game!=='G9@H9')&&L.labDoorFill(null,{...LD,cands:{a:mk('a','trial',3)}},DD).picks.length===0);
T('its number is its record: the price\'s own chance plus half its proven edge (−110 at +6% → 54.0%; +150 at +10% → 42.0%)',Math.abs(L.labConfOf({price:-110,labx:{fw:{roi:0.06}}})-0.540)<0.0015&&Math.abs(L.labConfOf({price:150,labx:{fw:{roi:0.10}}})-0.420)<0.0015&&L.labConfOf({price:null})===null);

/* ── on the page ── */
let NOW=Date.parse('2026-12-07T16:00:00Z');const TD='2026-12-07';
const closes={},arc={},clv={};const r2=L.labRng(7);
for(let k2=0;k2<42;k2++){const d=day('2026-10-26',k2);closes[d]={};arc[d]={rows:[]};for(let j=0;j<10;j++){const g=`R${j}X${k2}@H${j}X${k2}`;const roadFav=j%2===0;const hp=roadFav?140:-140,ap=roadFav?-160:120;
    closes[d]['nhl|'+g]={src:'DraftKings',ml:{home:{open:hp,close:hp},away:{open:ap,close:ap}},spread:{home:{open:-110,close:-110,ol:roadFav?1.5:-1.5,cl:roadFav?1.5:-1.5},away:{open:-110,close:-110,ol:roadFav?-1.5:1.5,cl:roadFav?-1.5:1.5}},total:{over:{open:-110,close:-110,ol:6.5,cl:6.5},under:{open:-110,close:-110,ol:6.5,cl:6.5}}};
    const aw=roadFav?r2()<0.8:r2()<0.42;arc[d].rows.push({gid:String(k2*100+j),game:g,picks:[],final:{a:aw?4:2,h:aw?2:4+(r2()<0.5?1:0)}});}}
clv[TD]={'nhl|R0T@H0T|ml|away':{open:{line:null,price:-150},close:{line:null,price:-160}},'nhl|R0T@H0T|ml|home':{open:{line:null,price:130},close:{line:null,price:140}}};
const settledP={t1:{id:'t1',src:'mine',d:'2026-11-20',legs:[{sp:'nhl',g:'R0X25@H0X25',pk:'R0X25 ML',gd:'2026-11-20',h:'W'}]}};
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){w.__CAP_FROM__=w.__CAP_FROM__||"2099-12-31";/* v3.5.73 · a card written before the three-a-day cap; runs under the rule it was written for */ 
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.closes',JSON.stringify(closes));w.localStorage.setItem('d4.nhlarc',JSON.stringify(arc));w.localStorage.setItem('d4.clv',JSON.stringify(clv));
  w.localStorage.setItem('d4.settled',JSON.stringify(settledP));}}).window;
await new Promise(r=>setTimeout(r,3500));
T('the voice: The Lab is a character, shown and graded, last in the order (no one else\'s place moves), never a voter',w.eval("!!CHARS.Lab&&CHARS.Lab.label==='The Lab'&&CHAR_ORDER.indexOf('Lab')===CHAR_ORDER.length-1&&CHAR_ORDER.indexOf('Banker')<CHAR_ORDER.indexOf('Lab')&&META_VOICES.has('Lab')&&shownV('Lab')&&!isVoter('Lab')&&!VOTER_ORDER.includes('Lab')")
  &&w.eval("!shownV('Brain')&&shownV('Sim')"),w.eval("JSON.stringify({i:CHAR_ORDER.indexOf('Lab'),b:CHAR_ORDER.indexOf('Banker')})"));
T('…silent: its quiet line says why, and it has a public bio',/silent until an ideology proves itself/.test(w.eval("charQuiet('Lab','ml')"))&&w.eval("PUB_BIOS.Lab&&PUB_BIOS.Lab.title")==='The Proof');
const LS=await w.eval(`labTick('run')`);
T('the run asks about your picks too (the settled ledger\'s legs), and the arc counts the bets you played',!!LS&&LS.runs[0].fam.yours!==undefined&&LS.arc.mine===1,JSON.stringify(LS&&{fam:Object.keys(LS.runs[0].fam),mine:LS.arc.mine}));
T('…nothing proven, the door is shut: no Lab calls, nothing on the card',(LS.door&&LS.door.picks.length)===0);
/* make the planted edge proven today (as a run 50 forward bets from now would) */
const key='nhl ml · role:road fav';
w.eval(`(()=>{const L=get(LAB_KEY,null);const c=L.cands['${key}'];c.st='proven';c.hist=[[c.found,'trial'],['${TD}','proven']];c.fw={n:62,w:49,l:13,u:17.6,roi:0.284,z:4.1};
  L.events.push({d:'${TD}',e:'st',k:'${key}',from:'trial',to:'proven'});L.todayAt=0;set(LAB_KEY,L);})()`);
NOW+=61*60e3;const LR=await w.eval('labTick()');
T('the hourly read of today: the proven ideology\'s bet on today\'s board goes through the door',!!LR&&LR.door&&LR.door.d===TD&&LR.door.picks.length===1&&LR.door.picks[0].game==='R0T@H0T'&&LR.door.picks[0].side==='away'&&LR.door.picks[0].keys[0]===key,JSON.stringify(LR&&LR.door));
T('…and the change is told once: a toast, the heal log',/🔬 The Lab: .*proved itself.*on the card/.test((w.document.getElementById('deskToast')||{}).textContent||'')&&/Lab door/.test(w.eval('JSON.stringify(get(HEAL_KEY,[]))'))&&w.eval('labNotify(labState())')===0,
  (w.document.getElementById('deskToast')||{}).textContent);
w.eval(`voicesLines=function(sp,g){return g&&g.away&&g.away.abbr==='R0T'?{mlH:{price:140},mlA:{price:-160},spH:{line:1.5,price:-200},spA:{line:-1.5,price:170},ov:{line:6.5,price:-110},un:{line:6.5,price:-110}}:{};}`);
const C=JSON.parse(w.eval(`(()=>{const g={id:'g1',away:{abbr:'R0T'},home:{abbr:'H0T'},__date:'${TD}',date:'${TD}T23:00:00Z'};const s={aw:0.45,hw:0.55,awayProj:2.9,homeProj:3.1};const calls=characterCalls('nhl',g,s);
  confStamp(calls);const lab=calls.filter(c=>c.voice==='Lab');const sc=scoreCallsFor('nhl',g,s,calls).map(x=>x.voice);
  const o=JSON.stringify({lab,off:lab.map(c=>isOfficial(c)),coach:lab.map(c=>coachOk(c)),conf:lab.map(c=>confOf(c)),sc,others:calls.filter(c=>c.voice!=='Lab').length});return o;})()`));
T('its calls: only the door\'s pick, at the board\'s own line and price, with the ideology behind it',C.lab.length===1&&C.lab[0].id===`nhl|R0T@H0T|${TD}|Lab|ml`&&C.lab[0].price===-160&&C.lab[0].pick==='R0T ML'&&C.lab[0].labx.k===key&&C.lab[0].labx.fw.n===62&&C.others>0,JSON.stringify(C.lab));
T('…official through its own door; its number is its record (no Coach, no memory): −160 at +28.4% → 70.3%',C.off[0]===true&&Math.abs(C.conf[0]-0.703)<0.002&&C.coach[0]===C.conf[0]&&/proven 49–13/.test(C.lab[0].cfw[0]),JSON.stringify({off:C.off,conf:C.conf,coach:C.coach}));
T('…no final score from it (so no halves either)',!C.sc.includes('Lab')&&C.sc.includes('Sim'),JSON.stringify(C.sc));
T('…its public reason is its ideology and its record',/NHL moneylines: road favorites: 49–13 on games it never saw, \+28\.4% a bet/.test((C.lab[0].why||[]).join(' '))&&/49–13 on games it never saw/.test(w.eval(`pubCallNote(${JSON.stringify(C.lab[0])})`)),JSON.stringify(C.lab[0].why));
/* logged like any call, it counts toward the card's picks (its proven number), and the Best 3 can see it */
w.eval(`(()=>{const V=get(VOICES_KEY,[])||[];const c=${JSON.stringify(C.lab[0])};c.cf=${C.conf[0]};V.push(c);set(VOICES_KEY,V);})()`);
T('…logged, it backs its pick on the card with its number (the Best 3 reads it)',(()=>{const o=JSON.parse(w.eval(`JSON.stringify(pickConf({sp:'nhl',game:'R0T@H0T',m:'ml',sd:'away'},'nhl'))`)||'null');return!!o&&o.n>=1&&o.who.includes('Lab')&&Math.abs(o.cf-C.conf[0])<1e-9;})(),
  w.eval(`JSON.stringify(pickConf({sp:'nhl',game:'R0T@H0T',m:'ml',sd:'away'},'nhl'))`));
T('the door judges the day of the call: the day before it was proven, the same call isn\'t official; a heavy moneyline never is',
  w.eval(`isOfficial({...${JSON.stringify(C.lab[0])},date:'${day(TD,-1)}'})`)===false&&w.eval(`isOfficial({...${JSON.stringify(C.lab[0])},price:-600})`)===false&&w.eval(`isOfficial({...${JSON.stringify(C.lab[0])},kof:1})`)===false);
T('…and a game the door didn\'t pick gets no Lab call',!JSON.parse(w.eval(`JSON.stringify(characterCalls('nhl',{id:'g2',away:{abbr:'R1T'},home:{abbr:'H1T'},__date:'${TD}'},{aw:0.4,hw:0.6}))`)).some(c=>c.voice==='Lab'));
/* the Observatory */
T('the Observatory: a Lab pick comes through the Lab\'s door, not the 62% bar',w.eval(`obsPath(${JSON.stringify(C.lab[0])})`)==='lab'&&!!w.eval("OBS_PATH.lab"));
w.eval('obsOpen()');await new Promise(r=>setTimeout(r,300));const lc=w.document.getElementById('ob-lab');
T('…the Lab card: the door is open, today\'s pick named, the change in its list, your picks among the families',!!lc&&/The door is open: 1 pick on today's card/.test(lc.textContent)&&/R0T at H0T road ML/.test(lc.textContent)&&/proved itself/.test(lc.textContent)&&/Your picks/.test(lc.textContent),lc&&lc.textContent.slice(0,600));
const jr=w.document.getElementById('ob-journal');
T('…the engine journal carries it',!!jr&&/🔬 The Lab · .*proved itself/.test(jr.textContent),jr&&jr.textContent.slice(0,400));
T('…the light: green, an ideology has proven itself',w.eval('obsCollect().L.lab.c')==='g');
/* the next day: before the day's run nothing carries over; the door starts empty */
NOW=Date.parse('2026-12-08T16:00:00Z');
T('a new day: yesterday\'s door is not today\'s (no Lab calls until the day\'s own read)',!JSON.parse(w.eval(`JSON.stringify(characterCalls('nhl',{id:'g1',away:{abbr:'R0T'},home:{abbr:'H0T'},__date:'2026-12-08'},{aw:0.45,hw:0.55}))`)).some(c=>c.voice==='Lab'));
}catch(err){T('no crash',false,err.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);})();
