/* v3.5.109 · Dec 24 "Stage all three": the 🎯🎯 Sniper pair seat, the history read (three numbers), the quiet characters' leans */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const WD='/home/claude/work';let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
let html=fs.readFileSync(path.join(WD,'nba.html'),'utf8');html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8')}</script>`);
const NOW=Date.parse('2026-12-25T15:00:00Z');
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,virtualConsole:new (require('jsdom').VirtualConsole)(),beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}w.Date=FD;
  w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');}}).window;
setTimeout(()=>{try{
  const E=s=>w.eval(s);const d=E('today()');T('the clock is Dec 25',d==='2026-12-25',d);
  /* ── 1 · the Sniper pair ── */
  E(`(()=>{const d=today();const mk=(id,v,side,price,line,extra)=>({id,voice:v,date:d,sp:'nba',game:'CLE@NY',gid:'9',market:'spread',side,line,price,pick:(side==='away'?'CLE':'NY')+' '+line,mq:0.5,cf:0.55,...(extra||{})});
    set(VOICES_KEY,[mk('a','Covers','away',-110,'+3.5'),mk('b','Most common','away',-110,'+3.5'),mk('c','Judge','home',-110,'-3.5'),
      {id:'t1',voice:'Covers',date:d,sp:'nba',game:'GS@LAL',gid:'8',market:'total',side:'over',line:228.5,price:-110,pick:'Over 228.5',mq:0.5,cf:0.55},
      {id:'t2',voice:'Most common',date:d,sp:'nba',game:'GS@LAL',gid:'8',market:'total',side:'over',line:228.5,price:-110,pick:'Over 228.5',mq:0.5,cf:0.55},
      {id:'t3',voice:'Scout',date:d,sp:'nba',game:'GS@LAL',gid:'8',market:'total',side:'under',line:228.5,price:-110,pick:'Under 228.5',mq:0.5,cf:0.55}]);})()`);
  E(`snpBadge=(v,c)=>({Covers:'sniper','Most common':'sniper',Scout:'sniper'})[v]||null;tcIsToday=()=>true;best5Started=()=>false;laneStatus=()=>'open';`);
  const P=E(`[...snsPairs().keys()]`);T('a side with 2 Snipers and none against is a pair',P.includes('nba|CLE@NY|spread|away'),JSON.stringify(P));
  T('a side with a Sniper against it is not',!P.some(k=>/GS@LAL/.test(k)),JSON.stringify(P));
  const by={nba:{picks:[{sp:'nba',game:'CLE@NY',gid:'9',start:'2026-12-25T17:00Z',m:'spread',sd:'home',pick:'NY -3.5',price:-110,line:-3.5}]}};
  const pool=E(`snsJoin([],${JSON.stringify(by)},null,{})`);
  T('the pair joins the Best 3 pool under the 62% bar',pool.length===1&&pool[0].sns&&pool[0].game==='CLE@NY'&&pool[0].sd==='away',JSON.stringify(pool).slice(0,300));
  T('…built from the call when the board shows the other side',pool[0]&&pool[0].pick==='CLE +3.5'&&pool[0].price===-110);
  T('…its number is the market\'s 50%',pool[0]&&Math.round(pool[0].p*100)===50);
  T('…and both Snipers ride on it',pool[0]&&JSON.stringify(pool[0].snp)===JSON.stringify(['Covers','Most common']));
  E(`(()=>{const V=get(VOICES_KEY,[]);V.filter(c=>c.game==='CLE@NY'&&c.side==='away').forEach(c=>c.price=-240);set(VOICES_KEY,V);})()`);
  T('a pair priced past -200 stays off',E(`snsJoin([],${JSON.stringify({nba:{picks:[]}})},null,{})`).length===0);
  E(`(()=>{const V=get(VOICES_KEY,[]);V.forEach(c=>{if(c.price===-240)c.price=-110;});set(VOICES_KEY,V);})()`);
  E(`best5Started=x=>x.game==='CLE@NY';`);T('a started game stays off',E(`snsJoin([],${JSON.stringify({nba:{picks:[]}})},null,{})`).length===0);E(`best5Started=()=>false;`);
  const sel=E(`snpSelect([{sp:'nba',game:'A@B',m:'ml',sd:'home',confBy:['Judge'],lane:9,fit:1,ev:3},{sp:'nba',game:'CLE@NY',m:'spread',sd:'away',confBy:[],sns:true,snp:['Covers','Most common'],lane:0,fit:0,ev:-4}],(a,b)=>b.lane-a.lane)`);
  T('a Sniper pair takes the first seat',sel[0]&&sel[0].sns===true,JSON.stringify(sel.map(x=>x.game)));
  T('…and is not a fill',sel[0]&&sel[0].fill===false);
  const tag=E(`b3TagHtml({sns:true,snp:['Covers','Most common']})`);T('its row says Sniper pair and who',/🎯🎯 Sniper pair · Covers \+ Scorekeeper in their lane, none against/.test(tag),tag);
  T('the header explains the pair',/🎯🎯 = 2\+ Snipers in their own lane/.test(E(`b3HeadTxt({d:today()},[{sns:true,snp:['Covers']}])`)));
  T('the big % is the market\'s',Math.round(E(`b3ShowP({sp:'nba',game:'CLE@NY',m:'spread',sd:'away',sns:true,mkt:0.5,cf:0.9})`)*100)===50);
  E(`window.__SNS_FROM__='2026-12-26'`);T('before its start day nothing joins',E(`snsJoin([],${JSON.stringify(by)},null,{})`).length===0);E(`window.__SNS_FROM__=null`);
  /* ── 2 · the history read ── */
  E(`sigLaneOf=(v,c)=>v==='Covers'?{n:80,w:52,l:28,u:15,badge:'sniper'}:v==='Judge'?{n:80,w:34,l:46,u:-10,badge:'trap'}:null;`);
  const H=E(`hrdOf({voice:'Covers',sp:'nba',market:'spread',side:'away',price:-110,line:3.5,mq:0.5,cf:0.55})`);
  T('a -110 call up 15u on 80 in its lane reads about 57%',H&&Math.round(H.hist*100)===57&&H.mkt===0.5&&H.own===0.55,JSON.stringify(H));
  const H2=E(`hrdOf({voice:'Judge',sp:'nba',market:'spread',side:'home',price:-110,line:-3.5,mq:0.5,cf:0.6})`);
  T('one down 10u reads about 45%',H2&&Math.round(H2.hist*100)===45,JSON.stringify(H2));
  T('no lane record: history is the market',Math.round(E(`hrdOf({voice:'Sim',sp:'nba',market:'ml',side:'home',price:-150,mq:0.58,cf:0.7}).hist`)*100)===58);
  const chips=E(`hrdChips({voice:'Covers',sp:'nba',market:'spread',side:'away',price:-110,line:3.5,mq:0.5,cf:0.55})`);
  T('the row shows MARKET, the character and HISTORY',/MARKET <b>50%/.test(chips)&&/COVERS <b>55%/.test(chips)&&/HISTORY <b>57%/.test(chips)&&/hrd-c hi up/.test(chips),chips);
  let S=E(`hrdStep(null,'2026-12-25',[{id:'nba|CLE@NY|2026-12-25|Covers|spread',voice:'Covers',date:'2026-12-25',sp:'nba',game:'CLE@NY',market:'spread',side:'away',price:-110,line:3.5,mq:0.5,cf:0.55}],()=>false)`);
  T('the shadow writes the three numbers before the game',S.open['nba|CLE@NY|2026-12-25|Covers|spread']&&S.open['nba|CLE@NY|2026-12-25|Covers|spread'].h>0.56);
  S=E(`hrdStep(${JSON.stringify(S)},'2026-12-26',[{id:'nba|CLE@NY|2026-12-25|Covers|spread',voice:'Covers',date:'2026-12-25',sp:'nba',game:'CLE@NY',market:'spread',side:'away',price:-110,graded:true,hit:true}],()=>false)`);
  T('…and grades all three on the same call',S.agg.n===1&&S.agg.w===1&&Math.abs(S.agg.mk-0.25)<1e-6&&S.agg.hi<S.agg.mk&&!Object.keys(S.open).length,JSON.stringify(S.agg));
  T('the panel shows the miss scores',/miss score: market 0\.2500/.test(E(`(()=>{set(HRD_KEY,${JSON.stringify(S)});RO_CACHE&&RO_CACHE.clear&&RO_CACHE.clear();return hrdLogHtml();})()`))||/miss score/.test(E(`hrdLogHtml()`)));
  /* his Dec 24 rule: the same side, the same lane, a different book with the team → a different number */
  E(`(()=>{const V=get(VOICES_KEY,[]);const g=(v,i,hit)=>({id:'h'+v+i,voice:v,date:'2026-12-1'+(i%9),sp:'nba',game:'CLE@NY',market:'spread',side:'home',line:-3.5,price:-110,graded:true,hit});
    for(let i=0;i<16;i++){V.push(g('Power',i,i<5));V.push(g('Most common',i,i<12));}set(VOICES_KEY,V);HRD_TIX=null;sigLaneOf=()=>null;})()`);
  const hp=E(`hrdOf({voice:'Power',sp:'nba',game:'CLE@NY',market:'spread',side:'home',price:-110,line:-3.5,mq:0.5,cf:0.6})`),hs=E(`hrdOf({voice:'Most common',sp:'nba',game:'CLE@NY',market:'spread',side:'home',price:-110,line:-3.5,mq:0.5,cf:0.6})`);
  T('Commissioner 5-11 with NY and Scorekeeper 12-4 carry different history numbers',hp.team.w===5&&hp.team.l===11&&hs.team.w===12&&hs.team.l===4&&hs.hist>0.55&&hp.hist<0.42,JSON.stringify([hp,hs]));
  T('…and the row names the book with the team',/WITH NY <b>12-4/.test(E(`hrdChips({voice:'Most common',sp:'nba',game:'CLE@NY',market:'spread',side:'home',price:-110,line:-3.5,mq:0.5,cf:0.6})`)));
  /* props: the same 70% on one player, a different book with him → a different % */
  E(`(()=>{const L=[];for(let i=0;i<16;i++){L.push({id:'p1'+i,sp:'nba',voice:'Sim',player:'Jalen Brunson',team:'NY',k:'pts',thr:25,p:0.6,d:'2026-12-1'+(i%9),hit:i<12});L.push({id:'p2'+i,sp:'nba',voice:'Most common',player:'Jalen Brunson',team:'NY',k:'pts',thr:25,p:0.6,d:'2026-12-1'+(i%9),hit:i<5});}set(CPROP_KEY,L);PRB_IX=null;cpropJunk=()=>false;})()`);
  const R=E(`prbApply('nba','Jalen Brunson',{r:{Sim:0.7,'Most common':0.7,Trends:0.7},J:{team:'NY'}})`);
  T('a prop character 12-4 with the player reads higher, one 5-11 reads lower',R.r.Sim>0.75&&R.r['Most common']<0.62,JSON.stringify(R.r));
  T('…one with no book there keeps its number',Math.abs(R.r.Trends-0.7)<1e-9);
  T('…and the book rides on the read',R.J.book.Sim&&R.J.book.Sim.p.w===12&&R.J.book.Sim.p.l===4);
  E(`window.__PRB_FROM__='2026-12-26'`);T('before Dec 25 nothing bends',E(`prbApply('nba','Jalen Brunson',{r:{Sim:0.7},J:{team:'NY'}}).r.Sim`)===0.7);E(`window.__PRB_FROM__=null`);
  /* ── 3 · the leans ── */
  T('a lean is never official',E(`isOfficial({voice:'Trends',lean:1,hG:65,sp:'nba',market:'spread',side:'home',price:-110,date:today()})`)===false);
  T('leans start Dec 25',E(`leanOn('2026-12-25')`)===true&&E(`leanOn('2026-12-24')`)===false);
  const C=E(`(()=>{const out=[];const add=(v,m,s,x)=>out.push({v,m,s,lean:!!(x&&x.lean)});histGut=()=>({side:'home',G:62,tside:'over',TG:58,why:[],twhy:[],ps:null,known:true});
    histCalls('nba',{away:{abbr:'CLE'},home:{abbr:'NY'}},{},-3.5,false,228.5,false,add,null);return out;})()`);
  T('the Historian under 70 leans on the spread and the total',C.length===2&&C.every(c=>c.lean)&&C.some(c=>c.m==='spread')&&C.some(c=>c.m==='total'),JSON.stringify(C));
  const C2=E(`(()=>{const out=[];const add=(v,m,s,x)=>out.push({v,m,s,lean:!!(x&&x.lean)});histGut=()=>({side:'home',G:74,tside:'over',TG:58,why:[],twhy:[],ps:null,known:true});
    histCalls('nba',{away:{abbr:'CLE'},home:{abbr:'NY'}},{},-3.5,false,228.5,false,add,null);return out;})()`);
  T('…and at 70+ his spread call is a real call',C2.some(c=>c.m==='spread'&&!c.lean)&&C2.some(c=>c.m==='total'&&c.lean),JSON.stringify(C2));
  const D=E(`(()=>{const out=[];const add=(v,m,s,x)=>out.push({v,m,s,lean:!!(x&&x.lean)});dogGut=()=>({dog:'away',fav:'home',G:60,why:[],ps:null,known:true});
    dogCallsV2('nba',{away:{abbr:'CLE'},home:{abbr:'NY'}},{},{},-3.5,false,add,228.5);return out;})()`);
  T('the Underdog Spotter under his bar leans on the dog',D.length===1&&D[0].lean&&D[0].s==='away',JSON.stringify(D));
  E(`window.__LEAN_FROM__='2026-12-26'`);
  const C3=E(`(()=>{const out=[];const add=(v,m,s,x)=>out.push({v,m,s});histGut=()=>({side:'home',G:62,tside:'over',TG:58,why:[],twhy:[],ps:null,known:true});histCalls('nba',{away:{abbr:'CLE'},home:{abbr:'NY'}},{},-3.5,false,228.5,false,add,null);return out;})()`);
  T('before the start day no lean is logged',C3.length===0,JSON.stringify(C3));
}catch(e){T('no crash',false,e.stack);}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},5000);
