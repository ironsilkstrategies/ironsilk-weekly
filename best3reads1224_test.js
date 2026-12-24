/* v3.5.102 · Dec 24: a 🌐 near-miss row shows the number the bar tests (the market's), and a read goes only to a character not losing money in that lane */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const WD='/home/claude/work';let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
let html=fs.readFileSync(path.join(WD,'cfb.html'),'utf8');html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8')}</script>`);
const NOW=Date.parse('2026-12-24T16:00:00Z');
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/cfb.html',pretendToBeVisual:true,virtualConsole:new (require('jsdom').VirtualConsole)(),beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}w.Date=FD;
  w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');}}).window;
setTimeout(()=>{try{
  const E=s=>w.eval(s);
  E(`(()=>{const d=today();const V=[['Power',0.8386],['Judge',0.6985],['Banker',0.5732],['Covers',0.7137]].map(([v,cf],i)=>({id:'u'+i,voice:v,date:d,sp:'ncaaf',game:'SDSU@UNLV',market:'ml',side:'home',price:-164,cf,mq:0.6073}));set(VOICES_KEY,V);})()`);
  /* the lanes: the Judge is losing money in CFB ML favorites, the Banker is a Sniper there, the Commissioner steady, Covers a Trap */
  E(`sigLaneOf=(v,c)=>({Judge:{k:'ncaaf|ml|fav',n:40,w:22,l:18,u:-6.2,badge:null},Banker:{k:'ncaaf|ml|fav',n:74,w:55,l:19,u:10.1,badge:'sniper',lab:'CFB ML favorites'},Power:{k:'ncaaf|ml|fav',n:105,w:83,l:22,u:9.2,badge:'steady'},Covers:{k:'ncaaf|ml|fav',n:30,w:20,l:10,u:-3.5,badge:'trap'}})[v]||null;`);
  const x={sp:'ncaaf',game:'SDSU@UNLV',m:'ml',sd:'home',pick:'UNLV ML',price:-164,spread:true,p:0.8386,cf:0.8386,mkt:0.607251284749224,confBy:[]};
  const tag=E(`b3TagHtml(${JSON.stringify(x)})`);
  T('the 🌐 row shows the market number the bar tests',/market 61% vs the 62% bar/.test(tag),tag);
  T('…and the character\'s own number beside it',/Commissioner says 84%/.test(tag),tag);
  T('the row\'s big % is the market\'s 61%, not 84%',Math.round(E(`b3ShowP(${JSON.stringify(x)})`)*100)===61);
  T('a plain official row keeps its own number',Math.round(E(`b3ShowP(${JSON.stringify({...x,spread:false,cf:0.70})})`)*100)===70);
  T('with no market number on the pick it reads the call\'s',Math.round(E(`b3ShowP(${JSON.stringify({...x,mkt:null})})`)*100)===61);
  const R=E(`pickReads({sp:'ncaaf',game:'SDSU@UNLV',m:'ml',sd:'home',date:today()},4)`).map(r=>r.v);
  T('a character losing money in the lane never speaks',!R.includes('Judge'),R.join(','));
  T('a Trap lane never speaks',!R.includes('Covers'),R.join(','));
  T('a Sniper lane leads, ahead of a more confident Steady one',R[0]==='Banker'&&R[1]==='Power',R.join(','));
  T('asking for a losing character\'s own read gives none (no stand-in)',E(`pickReads({sp:'ncaaf',game:'SDSU@UNLV',m:'ml',sd:'home',date:today(),v:'Judge'},2)`).length===0);
  const Rb=E(`pickReads({sp:'ncaaf',game:'SDSU@UNLV',m:'ml',sd:'home',date:today()},1)[0]`);
  T('the lead read carries its lane record',Rb&&Rb.slane&&Rb.slane.w===55&&Rb.slane.b==='sniper',JSON.stringify(Rb&&Rb.slane));
  T('…shown as a glowing chip',/vx-lane sn/.test(E(`vxLaneChip(${JSON.stringify(Rb)})`))&&/55-19 · \+10\.1u in this lane/.test(E(`vxLaneChip(${JSON.stringify(Rb)})`)));
  T('a lane under 20 graded calls can still speak',E(`vxReadOk({voice:'X'})`)===true&&E(`(()=>{const s=sigLaneOf;sigLaneOf=()=>({n:12,u:-2,badge:null});const r=vxReadOk({voice:'Y',sp:'ncaaf',market:'ml',side:'home'});sigLaneOf=s;return r;})()`)===true);
  T('the losing character still bets: its call is untouched',E(`(get(VOICES_KEY,[])||[]).filter(c=>c.voice==='Judge').length`)===1);
  E(`(()=>{const V=get(VOICES_KEY,[]);V.forEach(c=>c.date='2026-12-23');set(VOICES_KEY,V);})()`);
  T('an earlier day keeps the reads it was written with',E(`pickReads({sp:'ncaaf',game:'SDSU@UNLV',m:'ml',sd:'home',date:'2026-12-23'},4)`).map(r=>r.v).includes('Judge'));
}catch(e){T('no crash',false,e.stack);}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},5000);
