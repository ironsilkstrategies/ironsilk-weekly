/* v3.5.129 · Dec 27 "Run the test": each character's own number (desk-own.js), a shadow beside the live picks */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const WD='/home/claude/work';let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
let html=fs.readFileSync(path.join(WD,'nhl.html'),'utf8');
T('the NHL page loads the own-number module after earned confidence',/desk-earn\.js[^\n]*\n<script src="min\/desk-own\.js/.test(html));
html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8')}</script>`);
const NOW=Date.parse('2026-12-27T15:00:00Z');
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,virtualConsole:new (require('jsdom').VirtualConsole)(),beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}w.Date=FD;
  w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');}}).window;
setTimeout(async()=>{try{
  const E=s=>w.eval(s);T('the clock is Dec 27',E('today()')==='2026-12-27');
  T('the tracker runner gives it a turn',E(`RUN_LIST.some(r=>r[0]==='Own number'&&r[1]==='ownTick')`));
  /* reads */
  T('the Simulator reads its own runs',Math.abs(E(`ownSig({voice:'Sim',sp:'nhl',market:'ml',side:'home',price:-150,game:'A@B',simP:0.6}).x`)-Math.log(1.5))<1e-9);
  T('Covers reads its predicted score against the line',E(`ownSig({voice:'Covers',sp:'nhl',market:'spread',side:'away',line:1.5,price:-200,game:'A@B',score:'3.0-3.4'}).x`)===1.1);
  T('a total reads the predicted total past the line',Math.abs(E(`ownSig({voice:'Covers',sp:'nba',market:'total',side:'under',line:220.5,price:-110,game:'A@B',score:'105-110'}).x`)-5.5)<1e-9);
  T('the Judge reads its witnesses',E(`ownSig({voice:'Judge',sp:'nhl',market:'ml',side:'home',price:105,game:'A@B',ja:3.1,jh:3.6}).x`).toFixed(2)==='0.50');
  T('the Banker and the Brain have no own number',E(`ownSig({voice:'Banker',sp:'nhl',market:'ml',side:'home',price:-110,game:'A@B',simP:0.6})===null&&ownSig({voice:'Brain',sp:'nhl',market:'ml',side:'home',price:-110,game:'A@B',bG:70})===null`));
  T('the price never moves its read',E(`ownSig({voice:'Covers',sp:'nhl',market:'ml',side:'home',price:-150,game:'A@B',score:'3-4'}).x===ownSig({voice:'Covers',sp:'nhl',market:'ml',side:'home',price:-250,game:'A@B',score:'3-4'}).x`));
  /* the fit learns from its own record */
  const M=E(`(()=>{const R=[];let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};for(let i=0;i<600;i++){const x=(rnd()-0.5)*4;const p=1/(1+Math.exp(-1.2*x));R.push({v:'Covers',sp:'nhl',m:'spread',role:'dog',x,g:null,team:null,y:rnd()<p?1:0});}const F=ownFit(R);return{lo:ownPredict(F,{sp:'nhl',m:'spread',role:'dog',x:-1.5,g:null,team:null}),hi:ownPredict(F,{sp:'nhl',m:'spread',role:'dog',x:1.5,g:null,team:null})};})()`);
  T('a bigger read earns a bigger number when its record says so',M.hi>0.75&&M.lo<0.25,JSON.stringify(M));
  T('too short a record gives no number',E(`ownFit([{v:'Covers',sp:'nhl',m:'ml',role:'fav',x:1,y:1}])===null`));
  /* the shadow: stamps today's calls, grades them, changes nothing live */
  E(`(()=>{const V=[];let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for(let i=0;i<300;i++){const d='2026-12-'+String(10+(i%15)).padStart(2,'0');const x=(rnd()-0.5)*3;V.push({id:'g'+i,voice:'Covers',sp:'nhl',date:d,game:'T'+(i%9)+'@H'+(i%7),market:'spread',side:'away',line:1.5,price:-180,score:(3).toFixed(1)+'-'+(3+x-1.5).toFixed(1),cf:0.6,mq:0.62,graded:true,hit:rnd()<1/(1+Math.exp(-1.5*(1.5-(x-1.5)))),units:0.5});}
    V.push({id:'nhl|A@B|2026-12-27|Covers|spread',voice:'Covers',sp:'nhl',date:'2026-12-27',game:'A@B',market:'spread',side:'away',line:1.5,price:-180,score:'3.4-2.9',cf:0.66,mq:0.64});
    set(VOICES_KEY,V);})()`);
  const before=E(`JSON.stringify(get(VOICES_KEY,[]))`);
  await E('ownTick()');
  const S=E(`get(OWN_KEY,null)`);const o=S&&S.open&&S.open['nhl|A@B|2026-12-27|Covers|spread'];
  T("today's call is stamped with its own, live and market numbers",o&&o.o>0&&o.o<1&&o.c===0.66&&o.q!=null,JSON.stringify(o));
  T('the shadow changes no call',E(`JSON.stringify(get(VOICES_KEY,[]))`)===before);
  E(`(()=>{const V=get(VOICES_KEY,[]);const c=V[V.length-1];c.graded=true;c.hit=true;c.units=0.55;set(VOICES_KEY,V);RO_CACHE&&RO_CACHE.clear&&RO_CACHE.clear();})()`);
  await E('ownTick()');const S2=E(`get(OWN_KEY,null)`);
  T('a graded call moves to the record',S2.rows.length===1&&S2.rows[0].y===1&&!S2.open['nhl|A@B|2026-12-27|Covers|spread'],JSON.stringify(S2.rows));
  E(`RO_CACHE&&RO_CACHE.clear&&RO_CACHE.clear()`);const H=E('ownLogHtml()');
  T('the Engine Room panel scores own, live and market and runs both cards',/Own number/.test(H)&&/own number 1-0/.test(H)&&/today's bar 1-0/.test(H)&&/miss score/.test(H),H.slice(0,400));
  T('the panel sits in the Engine Room',/ownLog/.test(E('engineRoomHtml()')));
  T('min/desk-own.js is built from this file',fs.existsSync(path.join(WD,'min/desk-own.js'))&&/OWN_FROM/.test(fs.readFileSync(path.join(WD,'min/desk-own.js'),'utf8')));
}catch(e){T('no crash',false,e.stack);}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},6000);
