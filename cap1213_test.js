/* machine v3.5.73 · THREE A DAY (desk-cap.js). Dec 12, Chris: "can we make it to where even the characters only make 3 official picks a
   day just like the best 3", then "the three official picks can be regular and if anything then give them a best 3 official props".
   The pure seat picker, then the real machine (nhl.html in jsdom): a character with six official-grade calls keeps its best three, one per
   game; the heavy lane sits outside; earlier days are untouched; once the card freezes the three are written and never bumped; three
   official props, and the prop record counts those three alone. */
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path'),vm=require('vm');const W=__dirname;
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x||'').slice(0,500)));};
/* 1 · the seat picker alone */
{const ctx={console,Math,JSON,Date,Object,Array,Set,Map,String,Number,isFinite,window:{__CAP_FROM__:'2026-12-14'},CHARS:{},today:()=>'2026-12-14',roGet:()=>[],get:()=>({}),set:()=>{},isHeavyML:()=>false};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(W,'desk-cap.js'),'utf8'),ctx);
  const c=(g,m,r,o)=>Object.assign({sp:'nba',game:g,date:'2026-12-14',voice:'Judge',market:m,side:'home',r},o||{});const rank=x=>x.r;
  const C=[c('A@B','ml',.70),c('A@B','spread',.90),c('C@D','total',.80),c('E@F','ml',.75),c('G@H','spread',.65),c('I@J','ml',.60)];
  const ids=ctx.capChoose(C,null,{rank});
  T('three seats, best first',ids.length===3,JSON.stringify(ids));
  T('one per game: the A@B spread (90%) takes the seat, its moneyline (70%) does not',ids[0].includes('A@B')&&ids[0].endsWith('spread')&&!ids.some(i=>i.includes('A@B|2026-12-14|Judge|ml')),JSON.stringify(ids));
  T('then C@D (80%) and E@F (75%)',ids[1].includes('C@D')&&ids[2].includes('E@F'),JSON.stringify(ids));
  const capId=vm.runInContext('capId',ctx),capPropsN=vm.runInContext('capPropsN',ctx);const kept=[capId(C[4]),capId(C[5])];
  const k2=ctx.capChoose(C,kept,{rank});
  T('kept seats stay, even when stronger calls exist',k2[0]===kept[0]&&k2[1]===kept[1]&&k2.length===3,JSON.stringify(k2));
  T('the free seat goes to the best call left',k2[2].includes('A@B')&&k2[2].endsWith('spread'),JSON.stringify(k2));
  const k3=ctx.capChoose(C,kept,{rank,started:x=>x.game==='A@B'||x.game==='C@D'});
  T('a call whose game has started never takes a free seat',k3[2]&&k3[2].includes('E@F'),JSON.stringify(k3));
  const k4=ctx.capChoose(C.filter(x=>x!==C[4]),kept,{rank});
  T('a kept call that is no longer official gives its seat back',!k4.includes(kept[0])&&k4.includes(kept[1])&&k4.length===3,JSON.stringify(k4));
  T('props: six before the start, three from it',capPropsN('2026-12-13')===6&&capPropsN('2026-12-14')===3);}

/* 2 · the machine */
function boot(at,init){let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
  html=html.replace(/<script defer src="https[^"]*"[^>]*><\/script>/g,'');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date,T0=at,R0=RD.now();class FD extends RD{constructor(...a){super(...(a.length?a:[T0+(RD.now()-R0)]))}static now(){return T0+(RD.now()-R0)}}w.Date=FD;
    w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>false;w.prompt=()=>null;w.localStorage.setItem('d4.setupDone','1');if(init)init(w);}}).window;}
const AT=Date.parse('2026-12-14T14:00:00-06:00'),D='2026-12-14',Y='2026-12-13';
const call=(g,m,mq,o)=>Object.assign({id:`nhl|${g}|${D}|Judge|${m}`,sp:'nhl',date:D,game:g,voice:'Judge',market:m,side:'home',line:m==='spread'?-1.5:m==='total'?6.5:null,
  price:-110,pick:g.split('@')[1]+(m==='ml'?' ML':m==='spread'?' -1.5':''),mq,cf:mq,graded:false,hit:null},o||{});
const LED=[call('BOS@TOR','ml',0.71),call('BOS@TOR','spread',0.79),call('NYR@NJ','ml',0.74),call('CHI@DET','total',0.66,{side:'over',pick:'o6.5'}),
  call('VAN@SEA','ml',0.69),call('LA@ANA','ml',0.63),
  call('COL@ARI','ml',0.95,{price:-900,pick:'ARI ML'}),   /* the heavy lane */
  /* yesterday: before the start, five official calls stay five */
  ...['BOS@TOR','NYR@NJ','CHI@DET','VAN@SEA','LA@ANA'].map((g,i)=>call(g,'ml',0.70+i/100,{id:`nhl|${g}|${Y}|Judge|ml`,date:Y}))];
const w=boot(AT,w=>{w.__CAP_FROM__=D;w.localStorage.setItem('d4.voices',JSON.stringify(LED));});
setTimeout(()=>{try{
  T('desk-cap.js loaded last and wraps isOfficial',w.eval("typeof capKeep==='function'&&window.__CAP_OFF__===1"));
  const off=w.eval(`JSON.stringify(roGet(VOICES_KEY,[]).filter(x=>x.date==='${D}'&&!isHeavyML(x)&&isOfficial(x)).map(x=>x.game+' '+x.market))`);
  const raw=w.eval(`(()=>{window.__CAP_FROM__='2099-12-31';const n=roGet(VOICES_KEY,[]).filter(x=>x.date==='${D}'&&!isHeavyML(x)&&isOfficial(x)).length;window.__CAP_FROM__='${D}';return n;})()`);
  T('without the cap the Judge has six official calls today (the fixture is real)',raw===6,raw);
  const O=JSON.parse(off);
  T('with it: three',O.length===3,off);
  T('its best three, one per game: BOS@TOR spread 79%, NYR@NJ 74%, BOS@TOR ML (71%) out, VAN@SEA 69%',O.includes('BOS@TOR spread')&&O.includes('NYR@NJ ml')&&O.includes('VAN@SEA ml')&&!O.includes('BOS@TOR ml'),off);
  T('the heavy lane is outside the three (still the Simulator-only rule, so the Judge\'s -900 is not official either way)',w.eval(`(()=>{const x=roGet(VOICES_KEY,[]).find(x=>x.game==='COL@ARI');return capKeep(x,()=>true)===true;})()`));
  T('yesterday, before the start: all five stay official',w.eval(`roGet(VOICES_KEY,[]).filter(x=>x.date==='${Y}'&&isOfficial(x)).length`)===5);
  T('before the card freezes nothing is written',w.eval(`JSON.stringify(get(CAP_KEY,{}))`)==='{}');
  T('capToday lists the three',w.eval(`(capToday('${D}').Judge||[]).length`)===3);
  /* the card freezes: the three are written */
  w.eval(`set(FREEZE_KEY,{d:'${D}',ts:Date.now()});CAP_M.clear();roGet(VOICES_KEY,[]).forEach(x=>isOfficial(x))`);
  const S=w.eval(`JSON.stringify((get(CAP_KEY,{})['${D}']||{}).Judge||[])`);
  T('once the card freezes the three are written to d4.cap3',JSON.parse(S).length===3,S);
  /* a stronger call arrives late: no free seat, so it stays a lean */
  w.eval(`(()=>{const V=get(VOICES_KEY,[]);V.push(Object.assign({},V[0],{id:'nhl|MIN@STL|${D}|Judge|ml',game:'MIN@STL',pick:'STL ML',mq:0.88,cf:0.88}));set(VOICES_KEY,V);CAP_M.clear();})()`);
  T('a stronger call after the freeze does not bump a seat',!w.eval(`isOfficial(roGet(VOICES_KEY,[]).find(x=>x.game==='MIN@STL'))`)&&w.eval(`(capToday('${D}').Judge||[]).length`)===3);
  /* a seated call stops being official (its price is gone): the late call takes the seat, its game hasn't started */
  w.eval(`(()=>{const V=get(VOICES_KEY,[]);V.find(x=>x.game==='VAN@SEA'&&x.date==='${D}').price=null;set(VOICES_KEY,V);CAP_M.clear();})()`);
  const O2=w.eval(`JSON.stringify((capToday('${D}').Judge||[]).map(x=>x.game))`);
  T('a seat that empties fills with the best call whose game has not started',O2.includes('MIN@STL')&&!O2.includes('VAN@SEA')&&JSON.parse(O2).length===3,O2);
  /* props */
  T('the prop log keeps the official three a day',w.eval(`(()=>{capPropLogSave({d:'${D}',by:{Judge:[{key:'nhl|A|sog|2.5|over'},{key:'nhl|B|sog|2.5|over'},{key:'nhl|C|pts|0.5|over'},{key:'nhl|D|sog|3.5|over'}]}});return JSON.stringify(get(CAP_PROPLOG,{})['${D}'].Judge)})()`)==='["nhl|A|sog|2.5|over","nhl|B|sog|2.5|over","nhl|C|pts|0.5|over"]');
  T('an official prop counts on the prop record',w.eval(`capPropCounts({sp:'nhl',player:'A',k:'sog',thr:2.5,side:'over',voice:'Judge',d:'${D}'})`)===true);
  T('a prop off the three does not',w.eval(`capPropCounts({sp:'nhl',player:'D',k:'sog',thr:3.5,side:'over',voice:'Judge',d:'${D}'})`)===false);
  T('a prop from before the start still counts, as before',w.eval(`capPropCounts({sp:'nhl',player:'Z',k:'sog',thr:3.5,side:'over',voice:'Judge',d:'${Y}'})`)===true);
  T('the card lock and Draft Night take three props from the start',w.eval(`capPropsN('${D}')`)===3&&w.eval(`capPropsN('${Y}')`)===6);
  T('pubPropLockSave writes the prop log',w.eval("window.__CAP_PPL__===1"));
}catch(e){T('no crash',false,e.stack);}
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);},6000);
