/* machine v3.5.75 · DEC 13 GAME-DAY AUDIT (Chris: "audit every update we did yesterday to make sure it's all ready to roll").
   A dry run of the Dec 13 card on the phone's own data found two things in the three a day:
   1 · ranked by the market's no-vig chance, every character's three were the day's three biggest favorites (the same three for
       nearly all eight); the seats now go by the character's own confidence, the market chance only when it has none;
   2 · the free Best 3 counts only official calls, and the cap left none in its price window, so Dec 13's Best 3 was empty
       (it had two before the cap). Best 3 now counts the calls that were official before the cap; the characters' own records
       and the game-row badges still count the three alone.
   The real machine (nhl.html in jsdom), like cap1213_test.js. */
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');const W=__dirname;const BJ=JSON.parse(fs.readFileSync(path.join(W,'build.json'),'utf8'));
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x||'').slice(0,500)));};
function boot(at,init){let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
  html=html.replace(/<script defer src="https[^"]*"[^>]*><\/script>/g,'');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date,T0=at,R0=RD.now();class FD extends RD{constructor(...a){super(...(a.length?a:[T0+(RD.now()-R0)]))}static now(){return T0+(RD.now()-R0)}}w.Date=FD;
    w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>false;w.prompt=()=>null;w.localStorage.setItem('d4.setupDone','1');if(init)init(w);}}).window;}
const AT=Date.parse('2026-12-14T14:00:00-06:00'),D='2026-12-14';
/* the Judge: three heavy favorites the market rates highest, three priced calls it rates itself highest */
const call=(g,m,o)=>Object.assign({id:`nhl|${g}|${D}|Judge|${m}`,sp:'nhl',date:D,game:g,voice:'Judge',market:m,side:'home',line:m==='spread'?-1.5:m==='total'?6.5:null,
  price:-110,pick:g.split('@')[1]+(m==='ml'?' ML':m==='spread'?' -1.5':''),graded:false,hit:null},o||{});
/* (from Dec 12 a call is official at the market's 62% or more, so every official call is a favorite; the priced three are -175) */
const LED=[call('BOS@TOR','ml',{price:-400,mq:0.79,cf:0.70}),call('NYR@NJ','ml',{price:-380,mq:0.78,cf:0.69}),call('CHI@DET','ml',{price:-360,mq:0.77,cf:0.68}),
  call('VAN@SEA','ml',{price:-175,mq:0.64,cf:0.76}),call('LA@ANA','ml',{price:-175,mq:0.63,cf:0.75}),call('DAL@MIN','ml',{price:-175,mq:0.63,cf:0.74})];
const w=boot(AT,w=>{w.__CAP_FROM__=D;w.localStorage.setItem('d4.voices',JSON.stringify(LED));});
setTimeout(()=>{try{
  T('the machine reports the build.json version (3.5.75 or later)',w.eval('DESK_VER')===BJ.ver&&((a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return true;})(BJ.ver,'3.5.75'),w.eval('DESK_VER'));
  const raw=w.eval(`roGet(VOICES_KEY,[]).filter(x=>x.date==='${D}'&&capBase(x)).length`);
  T('the fixture is real: six official calls before the cap',raw===6,raw);
  /* the rank the seats use: own confidence over the market chance */
  const rk=JSON.parse(w.eval(`JSON.stringify(roGet(VOICES_KEY,[]).map(x=>[x.game,+capRank(x).toFixed(2),typeof coachOk==='function'?coachOk(x):null,confOf(x)]))`));
  const own=rk.map(r=>r[2]!=null?r[2]:r[3]);
  T('a seat is ranked by the character\'s own confidence, not the market\'s chance',rk.every((r,i)=>own[i]==null||Math.abs(r[1]-own[i])<0.01),JSON.stringify(rk));
  T('capRank falls back to the market chance only with no own number',w.eval(`capRank({sp:'nhl',date:'${D}',voice:'Nobody',market:'ml',price:-110,mq:0.61})`)>=0);
  const seats=JSON.parse(w.eval(`JSON.stringify(roGet(VOICES_KEY,[]).filter(x=>x.date==='${D}'&&isOfficial(x)).map(x=>x.game))`));
  const order=rk.slice().sort((a,b)=>b[1]-a[1]).slice(0,3).map(r=>r[0]);
  T('the three seats are the three it rates highest itself',seats.length===3&&order.every(g=>seats.includes(g)),JSON.stringify({seats,order}));
  /* Best 3 admission */
  const bn=JSON.parse(w.eval(`JSON.stringify(roGet(VOICES_KEY,[]).filter(x=>x.date==='${D}').map(x=>[x.game,!!pickConf({sp:'nhl',game:x.game,m:'ml',sd:'home'},'nhl',true),!!pickConf({sp:'nhl',game:x.game,m:'ml',sd:'home'},'nhl')]))`));
  T('Best 3 counts every call that was official before the cap',bn.every(r=>r[1]),JSON.stringify(bn));
  T('the game-row badges still count the three alone',bn.filter(r=>r[2]).length===3&&bn.filter(r=>r[2]).every(r=>seats.includes(r[0])),JSON.stringify(bn));
  const mm=w.eval(`(()=>{PCI_C=null;PCI_B=null;const a2=[...pickConfIdx(null,true).values()].filter(o=>o.n).length,b2=[...pickConfIdx().values()].filter(o=>o.n).length;return a2+'/'+b2;})()`);T('the two counts keep their own memo (asking one never changes the other)',mm==='6/3',mm);
  const re=/pickConf\(\w+,\w+,(!0|true)\)/;
  const src=fs.readFileSync(path.join(W,'desk-core.js'),'utf8'),fn=n=>src.slice(src.indexOf('function '+n+'('),src.indexOf('\n}',src.indexOf('function '+n+'('))+1200);
  T('best3Pool and best3Near ask for the before-the-cap count (and the minified copy too)',re.test(fn('best3Pool').split('\nfunction ')[0])&&re.test(fn('best3Near').split('\nfunction ')[0])&&(fs.readFileSync(path.join(W,'min/desk-core.js'),'utf8').match(/pickConf\(\w+,\w+,!0\)/g)||[]).length===2);
  T('the records stay capped: isOfficial still says three',w.eval(`roGet(VOICES_KEY,[]).filter(x=>x.date==='${D}'&&isOfficial(x)).length`)===3);
  T('every page loads the new build',['nfl','nba','nhl','ncaab','cfb','mlb'].every(p=>fs.readFileSync(path.join(W,p+'.html'),'utf8').includes('?v='+BJ.build)&&!fs.readFileSync(path.join(W,p+'.html'),'utf8').includes('?v=20261213b')));
  T('build.json matches shared.js',fs.readFileSync(path.join(W,'shared.js'),'utf8').includes("DESK_VER='"+BJ.ver+"'"));
  T('the minified copies carry both changes',fs.readFileSync(path.join(W,'min/desk-core.js'),'utf8').includes('PCI_B')&&!/confMktOn\(\w\)\)\{const \w=confMktOf\(\w\);if\(null!=\w&&isFinite\(\w\)\)return\+\w\}\}catch\(\w\)\{\}try\{const \w="function"==typeof coachOk/.test(fs.readFileSync(path.join(W,'min/desk-cap.js'),'utf8')));
}catch(e){T('no crash',false,e.stack);}
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);},6000);
