// v3.5.84 · Dec 14, Chris opened the machine after The Closer graduated: its card now read "19 of 21 days" toward making The Scorekeeper evolve,
// two less than the "day 21" it had just graduated on ("things changed which leads me further to believe there's a glitch").
// The race against a parent now counts days the way the rookie year does: the day it's on counts, and the first race starts on its debut day.
const fs=require('fs'),vm=require('vm');const src=fs.readFileSync(__dirname+'/desk-womb.js','utf8');let ok=0,bad=0;
const t=(n,c,x)=>{if(c){ok++;}else{bad++;console.log('FAIL',n,x===undefined?'':x);}};
const cut=(a,b)=>{const i=src.indexOf(a);if(i<0)throw new Error('missing '+a);const j=src.indexOf(b,i+a.length);if(j<0)throw new Error('missing end '+b);return src.slice(i,j);};
const parts=[cut('const wbDebut=','\nfunction wbEval'),cut('function wbEvoRace(','\n/* the parent evolves'),cut('const wbDaysTo=','\n/* the four bars'),cut('function wbLife(o)','\n/* "100 more'),cut('function wbKidCard(','\n/* the whole family')];
const shift=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const mk=day=>{const ctx={TODAY:day,today:()=>ctx.TODAY,dayShift:shift,ROOKIE_DAYS:21,ROOKIE_N:150,ROOKIE_BAR:1.0,ROOKIE_MAX:42,EVO_DAYS:21,EVO_N:300,EVO_BAR:3.0,LEGACY_MAX:5,WOMB_RESPECT_N:20,WB_MFADE:2,
  WB_PCT:x=>Math.round(x*100),WB_TONE:{g:'g',y:'y',r:'r'},txtEsc:x=>String(x),wbSh:x=>x,wbNm:x=>x,wbHex:x=>x,wbU:x=>String(x),wbCrestSvg:()=>'',wbAv:()=>'',wbGenOf:()=>1,
  wbDay:d=>'D:'+d,wbMd:d=>'M:'+d,wbLogHtml:rows=>rows.filter(Boolean).map(r=>`[${r[0]}] ${r[1]}`).join('\n'),wbStat:(i,l,f,v)=>`<${l}:${v}>`,wbFamTxt:()=>'',wbLessonTxt:()=>'',WOMB_MEMO:null,
  EVALS:0,wbEval:()=>{ctx.EVALS++;return R;}};
  vm.createContext(ctx);vm.runInContext(parts.join('\n').replace(/^const /gm,'var ').replace(/\nconst /g,'\nvar '),ctx);return ctx;};
const closer={key:'closer',name:'The Closer',st:'grad',gradAt:'2026-12-14',a:'Scorekeeper',b:'Scout',born:'2026-11-24',liveFrom:'2026-11-25',title:'The Golden Child',arch:'Prodigy Grinder',color:'#f0f',domA:[],domB:[]};
/* the rookie-year numbers it graduated on (Dec 14 screenshot: 690 calls, +1.3σ vs the Scorekeeper, its official picks +4.1u vs −0.2u) */
const R={A:{n:690,z:1.33},B:{n:690,z:1.1},rA:{n:0,z:0},rB:{n:0,z:0},duA:4.3,duB:2,off:{n:12,u:4.1},offA:{u:-0.2},offB:{u:2.1}};
const race=(day,W)=>{const c=mk(day);const E=c.wbEvoRace(W||{},closer,'Scorekeeper',{},day,R);return{c,E};};
const {E:e14}=race('2026-12-14');
t('Dec 14: The Closer is on day 21 of its race, the same count as its rookie day 21',e14.days===21,e14.days);
t('its race started on its debut, Nov 24 (its born-day calls already count in its games)',e14.start==='2026-11-24'&&e14.from==='2026-11-25',e14);
t('the days are done, so only the edge holds it back: 1.7σ more against the Scorekeeper',!e14.need.some(x=>/more day/.test(x))&&e14.need.includes('1.7σ more against Scorekeeper')&&!e14.ok,e14.need);
t('Dec 13 it would have been day 20, one more day to go',race('2026-12-13').E.days===20&&race('2026-12-13').E.need.includes('1 more day'));
/* after a parent evolves, the race against its new self starts the day after, and that day is day 1 */
const W={legacy:{Scorekeeper:{n:2,from:'2026-12-20'}}};
const nr=race('2026-12-20',W);t('a new race against its evolved self: Dec 20 is day 1, and its games start over',nr.E.days===1&&nr.E.start==='2026-12-20'&&nr.c.EVALS===1,nr.E);
t('the first race reuses the rookie-year numbers (no second pass)',race('2026-12-14').c.EVALS===0);
/* the card */
const card=day=>{const c=mk(day);const E=c.wbEvoRace({},closer,'Scorekeeper',{},day,R);c.WOMB_MEMO={kid:{closer:R},evo:{closer:{Scorekeeper:E}}};return c.wbKidCard(closer,{},true);};
const k14=card('2026-12-14');
t('the card: Growth says day 21, 21 days, and since when',k14.includes('<Growth:day 21 · 21 days ✓ (today counts, raced since M:2026-11-24)>'),k14);
t('the card: the bars read days ✓, 690 games ✓',k14.includes('<Experience:690 games against Scorekeeper ✓ (300 needed)>'));
t('the card: the earliest evolution is today on days and games (the edge is what it still needs)',k14.includes('<small>Earliest evolution</small><b>D:2026-12-14</b><span>today</span>'),k14);
t('the card: no longer "Still learning", it is ahead but not clearly yet',k14.includes('Ahead, not clearly yet'));
t('the card is still a graduate',k14.includes('🎓 Graduated'));
/* the Evolution tab's bar says the same */
t('Evolution tab: Days (today counts)',src.includes("wbBar('Days (today counts)',`${Math.min(E.days,EVO_DAYS)}/${EVO_DAYS}`"));
t('the rule in the code',src.includes("const st0=ws===K.liveFrom?wbDebut(K):ws,days=Math.max(0,Math.round((Date.parse(d)-Date.parse(st0))/864e5))+1")&&src.includes('etaMin:dayShift(E.start||E.from,EVO_DAYS-1)'));
console.log(`evoday1214: ${ok} passed, ${bad} failed`);if(bad)process.exit(1);
