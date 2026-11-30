/* v3.5.48 · Nov 30, 3:46 PM, Chris: "62". From the Dec 1 card the gut-call cap is on and the official bar is 62% on the honest number
   (the confidence after the honest standard and the cap) for every market, with no step-down; under 70% a call still has to be priced
   −150 or longer and worth its price, judged on that same honest number. Nov 30 and earlier keep the floors they were graded under.
   A floor dialed in Settings from Dec 1 on counts (62% or higher); one saved before doesn't. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,400)}`);
const NOW=Date.parse('2026-12-01T16:00:00Z'),D='2026-12-01',Y='2026-11-30';
let id=0;const c=(sp,date,voice,game,market,side,price,cf,extra)=>({id:'t'+(++id),sp,date,game,gid:'g'+id,voice,market,side,line:market==='ml'?null:market==='total'?220.5:-3.5,price,pick:'x',cf,...(extra||{})});
const V=[
  c('nhl',D,'Judge','DAL@CHI','ml','away',-140,0.63),          /* 0 · 63% at −140: official from Dec 1 (62% bar, priced −150 or longer, worth it) */
  c('nhl',D,'Judge','NJ@WSH','ml','home',-160,0.64),           /* 1 · 64% at −160: under 70% and shorter than −150 → not official */
  c('nfl',D,'Judge','WSH@LAR','spread','home',-110,0.62),      /* 2 · a 62% NFL spread: official (no sport has to find a 70% call first) */
  c('nfl',D,'Scout','KC@LV','total','under',-110,0.61),        /* 3 · a 61% total: not official */
  c('ncaab',D,'Scout','KU@KST','total','over',-110,0.625),     /* 4 · a 62.5% total: official (totals at 62 too) */
  c('nhl',D,'Judge','BOS@NYR','ml','away',-110,0.66,{__h:0.60}),   /* 5 · says 66%, the honest number is 60%: not official */
  c('nhl',D,'Judge','PIT@PHI','ml','home',-170,0.75,{__h:0.64}),   /* 6 · says 75% at −170, honest 64%: the price rule reads the honest number → not official */
  c('nhl',D,'Judge','MIN@STL','ml','home',-170,0.75,{__h:0.71}),   /* 7 · honest 71% at −170: official (70%+ needn't be −150 or longer) */
  c('nhl',Y,'Judge','A@B','ml','away',-140,0.72),              /* 8 · Nov 30: NHL had a 70% call, so its floor that day is 70 */
  c('nhl',Y,'Judge','C@D','total','over',-110,0.66),           /* 9 · Nov 30: a 66% NHL total stays off (records don't move) */
];
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.voices',JSON.stringify(V));}}).window;
setTimeout(()=>{try{
  /* the honest number: __h stands for what the honest standard leaves; without it, the raw % (no graded history here to scale it) */
  w.eval('coachConf=x=>x.__h!=null?x.__h:confOf(x)');
  const off=i=>w.eval(`isOfficial(get(VOICES_KEY,[])[${i}])`);
  const fl=(sp,m,d)=>w.eval(`confFloorFor({sp:'${sp}',market:'${m}',date:'${d}'})`);
  T('the machine sees today as Dec 1',w.eval('today()')===D,w.eval('today()'));
  T('Dec 1: the bar is 62% in every sport and market, with nothing to step down to',['nhl','nfl','ncaab','nba','cfb','mlb'].every(sp=>['ml','spread','total'].every(m=>fl(sp,m,D)===0.62)),fl('nfl','total',D));
  T('a 63% moneyline at −140 is official',off(0)===true);
  T('…a 64% one at −160 isn\'t: under 70% it still has to be priced −150 or longer',off(1)===false);
  T('a 62% NFL spread is official, though no NFL call reached 70 or 65 that day',off(2)===true);
  T('a 61% total isn\'t, a 62.5% total is (totals clear the same 62)',off(3)===false&&off(4)===true);
  T('the bar reads the honest number: says 66%, honestly 60% → not official',off(5)===false);
  T('…and so does the price rule: says 75% at −170, honestly 64% → not official; honestly 71% → official',off(6)===false&&off(7)===true);
  T('Nov 30 keeps 70/65: NHL\'s floor that day is 70 and its 66% total stays off',fl('nhl','total',Y)===0.70&&off(8)===true&&off(9)===false,fl('nhl','total',Y));
  T('confFloor with no date reads today\'s rule (62)',w.eval(`confFloor('total')`)===0.62&&w.eval(`confFloor('ml','${Y}')`)===0.70);
  T('the gut-call cap is on from Dec 1',w.eval('WB_GUT_FROM')==='2026-12-01'&&w.eval('wbGutFrom()')==='2026-12-01');
  /* Settings */
  w.eval(`set(CONF_FLOOR_KEY,{ml:0.70,total:0.60})`);
  T('a floor saved before Dec 1 (70% moneylines) no longer holds the bar up: 62',w.eval(`confFloor('ml','${D}')`)===0.62&&w.eval(`confFloor('total','${D}')`)===0.62);
  T('…but Nov 30 still reads what was saved then (70/65 min 70)',w.eval(`confFloor('ml','${Y}')`)===0.70&&w.eval(`confFloor('total','${Y}')`)===0.70);
  w.eval(`set(CONF_FLOOR_KEY,{ml:0.66,ml_d:'${D}',spread:0.58,spread_d:'${D}'})`);
  T('a floor dialed on Dec 1 counts (66% moneylines); under 62 it can\'t go (58% reads 62)',w.eval(`confFloor('ml','${D}')`)===0.66&&w.eval(`confFloor('spread','${D}')`)===0.62&&w.eval(`confFloor('total','${D}')`)===0.62);
  const ih=w.eval('ideologyHtml()');
  T('Settings: the dial starts at 0.62, stamps the day it was set, and the rule reads 62%',/min="0\.62"/.test(ih)&&/_d'\]=today\(\)/.test(ih)&&/The 62% rule/.test(ih)&&/honest number/.test(ih),ih.slice(0,600));
  w.eval(`localStorage.removeItem(CONF_FLOOR_KEY)`);
  /* the Command Deck's floor label */
  T('Command Deck: every sport reads 62 from Dec 1; Nov 30 still reads 70',w.eval(`deckFloorFor('nfl','${D}')`)===62&&w.eval(`deckFloorFor('nhl','${D}')`)===62&&w.eval(`deckFloorFor('nhl','${Y}')`)===70,w.eval(`deckFloorFor('nfl','${D}')`));
  /* the version */
  const sh=fs.readFileSync(path.join(W,'shared.js'),'utf8');const v=(sh.match(/DESK_VER='(\d+)\.(\d+)\.(\d+)'/)||[]).slice(1).map(Number);
  T('a new machine build (3.5.48 or later)',v[0]===3&&v[1]===5&&v[2]>=48,v.join('.'));
}catch(e){T('no crash',false,e.stack.slice(0,400));}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);},3000);
