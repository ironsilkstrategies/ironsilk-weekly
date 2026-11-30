/* v3.5.43 · Nov 30, Chris: "Fix the threshold". His 70/65: every market starts at 70% (totals too — the 60% totals bar is gone),
   a sport with no 70% call that day drops to 65%, and it stops there (the second step down to 60% is retired).
   From Nov 30 on only: Nov 29 and earlier keep the floors their calls were graded under, so past records don't move. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,400)}`);
const NOW=Date.parse('2026-11-30T15:00:00Z'),D='2026-11-30',Y='2026-11-29';
let id=0;const c=(sp,date,voice,game,market,side,price,cf,extra)=>({id:'t'+(++id),sp,date,game,gid:'g'+id,voice,market,side,line:market==='ml'?null:market==='total'?220.5:-3.5,price,pick:'x',cf,...(extra||{})});
const V=[
  c('nhl',D,'Judge','DAL@CHI','ml','away',-140,0.72),        /* 0 · NHL has a 70% call → NHL floor stays 70 */
  c('nhl',D,'Judge','NJ@WSH','total','over',-110,0.66),      /* 1 · a 66% total in a 70 sport: was official (totals 60), now NOT */
  c('nhl',D,'Coach','BOS@NYR','total','under',-110,0.71),    /* 2 · a 71% total: official */
  c('ncaab',D,'Judge','DUKE@UNC','spread','home',-110,0.67), /* 3 · college hoops has no 70% call → floor 65 → official */
  c('ncaab',D,'Scout','KU@KST','total','over',-110,0.62),    /* 4 · a 62% total there: was official (60), now NOT */
  c('nfl',D,'Judge','WSH@LAR','spread','home',-110,0.62),    /* 5 · NFL has no 65% call: the old 60% step made this official; now NOT */
  c('nfl',D,'Coach','KC@LV','total','under',-110,0.61),      /* 6 · same: a 61% total stays off */
  c('nhl',Y,'Judge','A@B','total','over',-110,0.63),         /* 7 · Nov 29 (before the change): a 63% total stays official — records don't move */
  c('nfl',Y,'Judge','C@D','spread','home',-110,0.62),        /* 8 · Nov 29: NFL's 60% step still stands for that day */
];
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.voices',JSON.stringify(V));}}).window;
setTimeout(()=>{try{
  /* the Coach's clipboard rescales confidence from graded history; with none here it shrinks every call, so hold it at the raw % */
  w.eval('coachConf=x=>confOf(x)');
  const off=i=>w.eval(`isOfficial(get(VOICES_KEY,[])[${i}])`);
  const fl=(sp,m,d)=>w.eval(`confFloorFor({sp:'${sp}',market:'${m}',date:'${d}'})`);
  T('the machine sees today as Nov 30',w.eval('today()')===D,w.eval('today()'));
  T('NHL has a 70% call: its 72% moneyline is official',off(0)===true);
  T('a 66% NHL total is NOT official any more (the 60% totals bar is gone)',off(1)===false);
  T('a 71% NHL total is official',off(2)===true);
  T('NHL floor is 70 on totals as well as sides',fl('nhl','total',D)===0.70&&fl('nhl','ml',D)===0.70,fl('nhl','total',D));
  T('college hoops has no 70% call: its floor drops to 65 and a 67% spread is official',fl('ncaab','spread',D)===0.65&&off(3)===true,fl('ncaab','spread',D));
  T('…a 62% college total is NOT (65 is the floor on totals too, not 60)',fl('ncaab','total',D)===0.65&&off(4)===false,fl('ncaab','total',D));
  T('NFL has no 65% call: the floor stops at 65, never 60',fl('nfl','spread',D)===0.65&&fl('nfl','total',D)===0.65,fl('nfl','spread',D)+' '+fl('nfl','total',D));
  T('…so its 62% spread and 61% total are not official',off(5)===false&&off(6)===false);
  T('Nov 29 keeps its old floors: a 63% total stays official (records don\'t move)',off(7)===true&&fl('nhl','total',Y)===0.60,fl('nhl','total',Y));
  T('Nov 29: NFL\'s old 60% step still stands for that day',off(8)===true&&fl('nfl','spread',Y)===0.60,fl('nfl','spread',Y));
  T('confFloor with no date reads today\'s rule (70 on totals)',w.eval(`confFloor('total')`)===0.70);
  T('confFloor for Nov 29 still reads the old totals bar (60)',w.eval(`confFloor('total','${Y}')`)===0.60);
  /* the Command Deck's floor label */
  T('Command Deck: NHL reads 70, NFL reads 65 (never 60)',w.eval(`deckFloorFor('nhl','${D}')`)===70&&w.eval(`deckFloorFor('nfl','${D}')`)===65,w.eval(`deckFloorFor('nfl','${D}')`));
  T('Command Deck: Nov 29 still reads its old 60',w.eval(`deckFloorFor('nfl','${Y}')`)===60);
  /* the rule audit can't take the Best 3 under 65 */
  T('rule audit: the floor can loosen to 65 at most, never 60',JSON.stringify(w.eval('RULE_BANDS.floor'))==='[0.7,0.65]',JSON.stringify(w.eval('RULE_BANDS.floor')));
  w.eval(`RULE_NOW_C={d:today(),ts:Date.now(),v:{disagree:0.08,b3lo:-200,floor:0.60}}`);
  T('rule audit: a card tuned to 60 earlier today still admits nothing under 65',w.eval(`ruleFloorAdmit({sp:'nfl',game:'WSH@LAR',m:'spread',sd:'home',price:-110},'nfl')`)===null);
  /* a floor saved by hand in Settings can't sit under 70 from Nov 30 */
  w.eval(`set(CONF_FLOOR_KEY,{total:0.60,spread:0.75})`);w.eval('CONF_FB_C=null;CONF_FB2_C=null');
  T('a saved 60% totals floor reads 70 from Nov 30',w.eval(`confFloor('total','${D}')`)===0.70);
  T('…a saved floor above 70 still wins (75% spread)',w.eval(`confFloor('spread','${D}')`)===0.75);
  T('…and Nov 29 still respects what was saved then (60%)',w.eval(`confFloor('total','${Y}')`)===0.60);
  T('Settings: the floor input can\'t go under 0.70',/min="0.70"/.test(w.eval('ideologyHtml()')));
}catch(e){T('no crash',false,e.stack.slice(0,400));}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(0);},3000);
