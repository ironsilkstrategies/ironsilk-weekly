// v3.5.83 · Dec 14, Chris: The Closer read "day 21 of 21" up top but "20 of 21 days" under Growth; "graduate him today anyway".
// One count everywhere, the day it's on (its debut is day 1): on day 21 it has its 21 days and can graduate that day.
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
/* the graduation check (wbEval) counts the day it's on for a rookie, the same count the card uses */
t('wbEval: a rookie counts the day it is on',src.includes("const dIn=opt.rookie?1:0,days=Math.max(0,Math.round((Date.parse(d0)-Date.parse(JN?JN.d:from))/864e5))+dIn;"));
t('the 42-day deadline does not move',src.includes('const lost=!due&&(worse||days-dIn>=maxDays);')&&src.includes('days-dIn>=WOMB_MIN_DAYS'));
t('it graduates with 21 days',src.includes('days>=minDays&&A.z>=bar')&&src.includes('minDays:ROOKIE_DAYS,bar:ROOKIE_BAR,maxDays:ROOKIE_MAX')&&/minDays:ROOKIE_DAYS[^}]*rookie:1/.test(src));
const chk=(day,K)=>Math.round((Date.parse(day)-Date.parse(K.back||(K.born<K.liveFrom?K.born:K.liveFrom)))/864e5)+1;
t('The Closer is on day 21 on Dec 14: it can graduate today',chk('2026-12-14',closer)===21);
t('day 20 on Dec 13: not yet',chk('2026-12-13',closer)===20);
/* Dec 14: The Closer's day 21 */
const c14=card('2026-12-14',closer);
t('header says day 21 of 21 ✓',c14.includes('🍼 Rookie · day 21 of 21 ✓'));
t('Growth agrees: 21 days, full',c14.includes('<Growth:day 21 · 21 days ✓ (today counts)>'));
t('earliest graduation is today, Dec 14',c14.includes('<small>Earliest graduation</small><b>D:2026-12-14</b><span>today</span>'));
t('the log line agrees',c14.includes('[2026-12-14] The earliest day it can graduate: its day 21.'));
t('the last day to graduate stays Jan 5',c14.includes('<small>Last day to graduate</small><b>D:2027-01-05</b>'));
/* Dec 13: day 20 */
const c13=card('2026-12-13',closer);
t('Dec 13: day 20 of 21',c13.includes('🍼 Rookie · day 20 of 21')&&c13.includes('<Growth:day 20 of 21 (today counts)>'));
t('Dec 13: earliest is tomorrow',c13.includes('<b>D:2026-12-14</b><span>tomorrow</span>'));
/* the Grinder (debut Nov 23) is on day 22 */
const g14=card('2026-12-14',grinder);
t('Grinder header: day 22, 21 days done',g14.includes('🍼 Rookie · day 22 · 21 days ✓'));
t('Grinder growth full',g14.includes('<Growth:day 22 · 21 days ✓ (today counts)>'));
/* the first day */
const c1=card('2026-11-24',closer);
t('debut day is day 1',c1.includes('🍼 Rookie · day 1 of 21')&&c1.includes('<Growth:day 1 of 21 (today counts)>'));
/* every day of the rookie year: header day = Growth day = the check's count */
let agree=true;for(let i=0;i<21;i++){const d=shift('2026-11-24',i),h=card(d,closer);const hd=+(h.match(/Rookie · day (\d+)/)||[])[1],gd=+(h.match(/<Growth:day (\d+)/)||[])[1];if(!(hd===gd&&gd===i+1&&chk(d,closer)===gd))agree=false;}
t('header, Growth and the check agree all 21 days',agree);
t('Coming up names day 21',src.includes("addU(dayShift(wbDebut(K),ROOKIE_DAYS-1),'grad',K.name)"));
t('nursery bar counts today',src.includes("wbBar('Rookie days (today counts)',`${Math.min(r.days,ROOKIE_DAYS)}/${ROOKIE_DAYS}`"));
t('a graduate still shows Graduated',src.includes(":K.genAt?`⚡ Gen ${K.gen||wbGenOf(K.key,W)}`:'🎓 Graduated';"));
console.log(`rookieday1214: ${ok} passed, ${bad} failed`);process.exit(bad?1:0);
