// v3.5.83 · Dec 14, 4:22 AM, Chris: The Closer read "day 21 of 21" up top but "20 of 21 days" under Growth.
// One count everywhere: 21 finished slate days, the debut being day 1. On day 21 it has 20 done and graduates the next slate.
const fs=require('fs'),vm=require('vm');const src=fs.readFileSync(__dirname+'/desk-womb.js','utf8');let ok=0,bad=0;
const t=(n,c)=>{if(c){ok++;}else{bad++;console.log('FAIL',n);}};
const cut=(a,b)=>{const i=src.indexOf(a);if(i<0)throw new Error('missing '+a);const j=src.indexOf(b,i+a.length);if(j<0)throw new Error('missing end '+b);return src.slice(i,j);};
const parts=[cut('const wbDebut=','\nfunction wbEval'),cut('const wbDaysTo=','\n/* the four bars'),cut('function wbLife(o)','\n/* "100 more'),cut('function wbKidCard(','\n/* the whole family')];
const shift=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const mk=day=>{const ctx={TODAY:day,today:()=>ctx.TODAY,dayShift:shift,ROOKIE_DAYS:21,ROOKIE_N:150,ROOKIE_BAR:1.0,ROOKIE_MAX:42,EVO_DAYS:14,EVO_N:150,EVO_BAR:2,WB_MFADE:2,
  WB_PCT:x=>Math.round(x*100),WB_TONE:{g:'g',y:'y',r:'r'},txtEsc:x=>String(x),wbSh:x=>x,wbNm:x=>x,wbHex:x=>x,wbU:x=>String(x),wbCrestSvg:()=>'',wbAv:()=>'',wbGenOf:()=>1,
  wbDay:d=>'D:'+d,wbMd:d=>d,wbLogHtml:rows=>rows.filter(Boolean).map(r=>`[${r[0]}] ${r[1]}`).join('\n'),wbStat:(i,l,f,v)=>`<${l}:${v}>`,wbFamTxt:()=>'',wbLessonTxt:()=>'',WOMB_MEMO:null};
  vm.createContext(ctx);vm.runInContext(parts.join('\n').replace(/^const /gm,'var ').replace(/\nconst /g,'\nvar '),ctx);return ctx;};
const closer={key:'closer',name:'The Closer',st:'rookie',a:'Scorekeeper',b:'Scout',born:'2026-11-24',liveFrom:'2026-11-25',title:'The Golden Child',arch:'Prodigy Grinder',color:'#f0f'};
const grinder={key:'grinder',name:'The Grinder',st:'rookie',a:'Simulator',b:'Commissioner',born:'2026-11-23',liveFrom:'2026-11-24',title:'x',arch:'y',color:'#0ff'};
const R={A:{n:707,z:1.5},B:{n:707,z:1.3},duA:0,duB:0,off:{n:5,u:1.7},offA:{u:-0.2},offB:{u:1.9}};
const card=(day,K)=>{const c=mk(day);c.WOMB_MEMO={kid:{[K.key]:R},evo:{}};return c.wbKidCard(K,{},true);};
/* the graduation check (wbEval) counts finished days from the debut, the same arithmetic the card uses */
t('wbEval counts days from the debut',src.includes("const days=Math.max(0,Math.round((Date.parse(d0)-Date.parse(JN?JN.d:from))/864e5))"));
t('it graduates only with 21 finished days',src.includes('days>=minDays&&A.z>=bar')&&src.includes('minDays:ROOKIE_DAYS'));
const chk=(day,K)=>Math.round((Date.parse(day)-Date.parse(K.back||(K.born<K.liveFrom?K.born:K.liveFrom)))/864e5);
t('The Closer has 20 done on Dec 14',chk('2026-12-14',closer)===20);
t('and 21 on Dec 15, when it can graduate',chk('2026-12-15',closer)===21);
/* Dec 14: The Closer's last day */
const c14=card('2026-12-14',closer);
t('header says its last day',c14.includes('🍼 Rookie · last day (day 21 of 21)'));
t('Growth says 20 done and day 21 is today',c14.includes('<Growth:20 of 21 days done · day 21 (its last) is today\'s slate>'));
t('the header no longer says day 21 of 21 next to 20 done',!/Rookie · day 21 of 21 ·/.test(c14));
t('earliest graduation is Dec 15',c14.includes('<small>Earliest graduation</small><b>D:2026-12-15</b>'));
t('and it says why tomorrow',c14.includes("tomorrow, once today's slate is final"));
t('the log line agrees',c14.includes('[2026-12-15] The earliest day it can graduate: its 21 days are done.'));
/* Dec 15: all 21 done */
const c15=card('2026-12-15',closer);
t('Dec 15 header: 21 days done',c15.includes('🍼 Rookie · 21 days done ✓'));
t('Dec 15 growth full',c15.includes('<Growth:21 days ✓ (21 needed)>'));
t('Dec 15 earliest is today',c15.includes('<b>D:2026-12-15</b><span>today</span>'));
/* the Grinder (debut Nov 23) finished its 21 days on Dec 13: the header used to cap at "day 21 of 21" */
const g14=card('2026-12-14',grinder);
t('Grinder header: 21 days done',g14.includes('🍼 Rookie · 21 days done ✓'));
t('Grinder growth full',g14.includes('<Growth:21 days ✓ (21 needed)>'));
/* the first days */
const c1=card('2026-11-24',closer),c2=card('2026-11-25',closer);
t('debut day is day 1',c1.includes('🍼 Rookie · day 1 of 21')&&c1.includes('<Growth:0 of 21 days done · day 1 is today\'s slate>'));
t('next day is day 2 with 1 done',c2.includes('🍼 Rookie · day 2 of 21')&&c2.includes('<Growth:1 of 21 days done · day 2 is today\'s slate>'));
/* every day of the rookie year: header day = Growth's finished days + 1 */
for(let i=0;i<21;i++){const d=shift('2026-11-24',i),h=card(d,closer);const hd=+(h.match(/Rookie · (?:last day \()?day (\d+) of 21/)||[])[1],gd=+(h.match(/<Growth:(\d+) of 21 days done/)||[])[1];
  if(!(hd===gd+1&&gd===i)){t('day '+i+' agrees',false);}}
t('header and Growth agree all 21 days',true);
/* the Nursery bar says the same */
t('nursery bar counts days done',src.includes("wbBar('Rookie days done',`${Math.min(r.days,ROOKIE_DAYS)}/${ROOKIE_DAYS}${r.days<ROOKIE_DAYS?` · day ${r.days+1} is today`:''}`"));
/* evolution cards are untouched */
t('a graduate still shows Graduated',src.includes(":K.genAt?`⚡ Gen ${K.gen||wbGenOf(K.key,W)}`:'🎓 Graduated';"));
console.log(`rookieday1214: ${ok} passed, ${bad} failed`);process.exit(bad?1:0);
