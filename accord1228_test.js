/* v3.5.135 · Dec 28, 4:43 PM, Chris: "Considering we have new rules is the calibration system understanding of how to calibrate with new
   rules… I need everything working together on one accord so nothing is getting lost in translation and the streamline".
   One pick, followed through the whole chain: stamped → posted → its line moves → graded → learned from → the next day's number; then every
   part around the chain that used to read or write the number the desk used before Dec 27. */
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs'),path=require('path');const WD=process.env.WD||'/home/claude/work';let pass=0,fail=0;
const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x==null?'':x).slice(0,500)));};const J=x=>JSON.stringify(x);
let html=fs.readFileSync(path.join(WD,'nhl.html'),'utf8').replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8')}</script>`);
const at=s=>Date.parse(s);let NOW=at('2026-12-28T22:00:00Z');
/* a small world: four founders with a month behind them, a born character, a champion the Generation Book crowned on the Judge's spreads */
const kid={key:'H_T1e1',id:'T1e1',litter:'T1',a:'Sim',b:'Power',arch:'Grinder',temper:'Steady',craft:'Grinder',name:'The Tester',chip:'T',title:'t',color:'#ccc',creed:'c',pub:{bio:'b',origin:'o'},gen:2,born:'2026-11-20',liveFrom:'2026-11-21',since:'2026-11-10',st:'grad',cal:[],
  recipe:{P:{b:0.45,T:1,contrast:1},lanes:{'nba|spread|fav':{a:1,b:1},'nba|spread|dog':{a:1,b:1},'nba|ml|fav':{a:1,b:1},'nba|ml|dog':{a:1,b:1},'nba|total|over':{a:0,b:0}},vacc:[],fade:[],hot:[]},domA:[],domB:[],n:1};
const heirs={v:1,cells:{'Judge|spread':{v:'Judge',m:'spread',champ:{id:'wv1',lab:'x',since:'2026-12-10',gen:2,p:{id:'wv1',a:0.6,b:0.4,pri:1,hl:45,lr:0.04,cal:40}},gen:2,heirs:[],hist:[]}},tried:{}};
let s=11;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};const V=[];const day=i=>'2026-12-'+String(1+(i%27)).padStart(2,'0');
for(let i=0;i<260;i++){const d=day(i),A='T'+(i%9),H='H'+(i%7),g=A+'@'+H+i%3,z=(rnd()-0.5)*8,line=3.5,home=[110,110-line+z],y=rnd()<1/(1+Math.exp(-0.25*z));const base={sp:'nba',date:d,game:g,market:'spread',side:'home',line,price:-110,graded:true,hit:y,units:y?0.91:-1,mq:0.5};
  const sp=1/(1+Math.exp(-z/6));[['Judge',{ja:home[0],jh:home[1]}],['Covers',{score:home[0]+'-'+home[1].toFixed(2)}],['Sim',{simP:+sp.toFixed(4)}],['Power',{pP:+sp.toFixed(4)}],['H_T1e1',{kp:0.5+(+(sp-0.5).toFixed(4))/2,kr:0.5,kid:1}]].forEach(([v,ex])=>V.push({...base,id:'nba|'+g+'|'+d+'|'+v+'|spread#'+i,voice:v,cf:+(0.5+(sp-0.5)*0.6).toFixed(4),cfb:0.5,...ex}));
  V.push({...base,id:'nba|'+g+'|'+d+'|Covers|ml#'+i,market:'ml',line:null,price:-160,voice:'Covers',score:'100-'+(100+z).toFixed(1),cf:0.6,cfb:0.58,mq:0.6});}
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}w.Date=FD;
  w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  const L=w.localStorage;L.setItem('d4.setupDone','1');L.setItem('d4.womb',J({v:1,litters:[],tried:0,firstDone:1,kids:[kid]}));L.setItem('d4.heirs',J(heirs));L.setItem('d4.voices',J(V));}}).window;
setTimeout(async()=>{try{
  const E=x=>w.eval(x);const fresh=()=>E(`RO_CACHE&&RO_CACHE.clear&&RO_CACHE.clear();SEAT_HC=null;OWN_MODELS=null;typeof OWN_BUSY!=='undefined'&&(OWN_BUSY=false);'ok'`);E(`confRebuild(true)`);
  /* one game's calls the way the board makes them. m: the Judge's margin past the line · p: the price */
  const board=(d,g,o)=>{o=o||{};const mg=o.mg==null?6:o.mg,line=o.line==null?3.5:o.line,b={sp:'nba',date:d,game:g,market:'spread',side:'home',line,price:o.price||-110},id=v=>['nba',g,d,v,'spread'].join('|');const sp=+(1/(1+Math.exp(-mg/6))).toFixed(4);
    return[{...b,id:id('Judge'),voice:'Judge',ja:110,jh:110-line+mg},{...b,id:id('Covers'),voice:'Covers',score:'110-'+(110-line+mg)},{...b,id:id('Sim'),voice:'Sim',simP:sp,mktP:0.5},{...b,id:id('Power'),voice:'Power',pP:sp},{...b,id:id('Banker'),voice:'Banker',simP:sp,mktP:0.5},{...b,id:id('H_T1e1'),voice:'H_T1e1',kp:o.kp||0.6,kr:0.6,kid:1}];};
  const stamp=C=>JSON.parse(E(`(()=>{const C=${J(C)};confStamp(C);return JSON.stringify(C);})()`));const by=(C,v)=>C.find(c=>c.voice===v);
  T('the clock starts on Dec 28',E(`today()`)==='2026-12-28');

  /* ══ tonight and every posted day: untouched ══ */
  { const a=by(stamp(board('2026-12-28','A@B')),'Judge');T('a card before the fix keeps the number it was graded under, the old champion\'s included',a.cfg===2&&a.cfo!=null&&Math.abs(a.cf-a.cfo)>0.002&&a.cfu===undefined,J(a));
    T('…and nothing learns differently until the first card on it',E(`typeof accordOn==='function'&&accordOn()===false&&accordOn('2026-12-28')===false&&accordOn('2026-12-29')===true&&numOld({cf:0.6,cfl:0.7,cfown:1})===0.6`)); }

  /* ══ THE CHAIN · one pick: the Judge, B +3.5, Dec 29 ══ */
  NOW=at('2026-12-29T16:00:00Z');fresh();const ID='nba|A@B|2026-12-29|Judge|spread';
  const C=stamp(board('2026-12-29','A@B')),P=by(C,'Judge');const own=E(`ownOf(${J(P)})`),held=E(`seatHold(${J(P)},${own})`);
  T('1 · stamped: the pick carries its own number, held to its record. A crowned heir no longer writes over it',P.cfown===1&&Math.abs(P.cf-held)<1e-3&&P.cfg===2&&P.cfl!=null,J([P.cf,held,P.cfg,P.cfl]));
  E(`(()=>{const V=get(VOICES_KEY,[]);${J(C)}.forEach(c=>V.push({...c,lk:Date.now()}));set(VOICES_KEY,V);})()`);fresh();
  const shown=E(`(()=>{const c=roGet(VOICES_KEY,[]).find(c=>c.id==='${ID}');return[confOf(c),coachOk(c),pubConf(c),capRank(c)];})()`);
  T('2 · posted: the bar, the page and the three-a-day ranking all read that one number',shown.every(x=>Math.abs(x-P.cf)<6e-4),J([P.cf,shown]));
  await E(`ownTick()`);const o1=E(`(get(OWN_KEY,null).open||{})['${ID}']`);T('…and it goes in the learning book as posted',o1&&o1.h===P.cf,J([o1,P.cf]));
  /* the line moves a point after it locked */
  E(`(()=>{const V=get(VOICES_KEY,[]);V.filter(c=>c.game==='A@B'&&c.date==='2026-12-29').forEach(c=>{c.line=0.5;c.price=-125;});set(VOICES_KEY,V);})()`);fresh();await E(`ownTick()`);
  const o2=E(`(get(OWN_KEY,null).open||{})['${ID}']`);T('3 · its line moves after it locks: the number it will be graded on doesn\'t',o2&&o2.h===P.cf&&o2.o===o1.o,J([o1,o2,P.cf]));
  /* graded that night, a loss, with 40 more of the Judge's calls just like it */
  const before=E(`(()=>{const c=${J({...P,id:'x'})};delete c.cfown;return{own:ownOf(c),hold:seatHolds().spread.k};})()`);
  E(`(()=>{const V=get(VOICES_KEY,[]),S=get(OWN_KEY,null);const c=V.find(c=>c.id==='${ID}');for(let i=0;i<40;i++){const g='N'+i+'@M'+i,id='nba|'+g+'|2026-12-29|Judge|spread';V.push({...c,id,game:g,line:3.5,price:-110,graded:true,hit:false,units:-1});S.open[id]={o:${o1.o},c:0.5,q:0.5,h:${P.cf}};}
    V.filter(c=>c.game==='A@B'&&c.date==='2026-12-29').forEach(c=>{c.graded=true;c.hit=false;c.units=-1;});set(VOICES_KEY,V);set(OWN_KEY,S);})()`);fresh();await E(`ownTick()`);
  const row=E(`get(OWN_KEY,null).rows.find(r=>r.id==='${ID}')`);T('4 · graded: the learning book has it at the number it was posted with, and the result',row&&row.h===P.cf&&row.y===0&&row.d==='2026-12-29',J(row));
  const post=E(`roGet(VOICES_KEY,[]).find(c=>c.id==='${ID}').cf`);T('…and the posted pick itself never moved',post===P.cf,J([post,P.cf]));
  T('…the desk\'s own check agrees: every pick graded under the number it was posted with',E(`(()=>{const C=accordCheck();return C.graded>=5&&C.off.length===0&&C.same===C.graded;})()`),J(E(`accordCheck()`)));
  const same=E(`(()=>{const c=${J({...P,id:'x'})};delete c.cfown;return{own:ownOf(c),hold:seatHolds().spread.k};})()`);T('5 · the same night: a game that just ended can\'t move a number on tonight\'s card',Math.abs(same.own-before.own)<1e-9&&same.hold===before.hold,J([before,same]));
  NOW=at('2026-12-30T16:00:00Z');fresh();
  const next=E(`(()=>{const c=${J({...P,id:'x',date:'2026-12-30'})};delete c.cfown;return{own:ownOf(c),hold:seatHolds().spread.k};})()`);
  T('6 · the next day: 41 losses on that read bring the same read\'s number down, and the hold on spreads tightens',next.own<before.own-0.02&&next.hold<before.hold-0.01,J([before,next]));
  const N=by(stamp(board('2026-12-30','A@B')),'Judge');T('…and the next pick is stamped with exactly that',Math.abs(N.cf-E(`seatHeld(${next.own},${next.hold})`))<1e-3&&N.cf<P.cf,J([P.cf,N.cf]));

  /* ══ the born character: its parents' own reads, no price ══ */
  { const a=by(stamp(board('2026-12-30','C@D',{mg:5})),'H_T1e1'),b=by(stamp(board('2026-12-30','C@D',{mg:5,kp:0.8})),'H_T1e1');const f=x=>E(`(()=>{const C=${J(board('2026-12-30','E@F',{mg:x}))};const V=get(VOICES_KEY,[]);const c=C.find(c=>c.voice==='H_T1e1');c.ka=C.find(z=>z.voice==='Sim')&&ownSig(C.find(z=>z.voice==='Sim')).x;c.kb=ownSig(C.find(z=>z.voice==='Power')).x;return ownOf(c);})()`);
    T('a born character\'s number follows its parents\' own reads',f(9)>f(0.5)+0.02&&f(0.5)>f(-9),J([f(9),f(0.5),f(-9)]));
    const g=(p,k)=>E(`ownKidSig({voice:'H_T1e1',sp:'nba',market:'ml',side:'home',price:${p},kp:${k},kid:1,ka:0.4,kb:0.5,game:'E@F',date:'2026-12-30'},ownKids(get(VOICES_KEY,[]),'2026-12-30')).x`);
    T('…and neither the price nor the old price-mixed read moves it',g(-150,0.6)===g(-240,0.75),J([g(-150,0.6),g(-240,0.75)]));
    T('…on a bet its bloodline gives no read, it has no number, and the market can\'t make it official',E(`ownOf({voice:'H_T1e1',sp:'nba',market:'total',side:'over',line:220.5,price:-110,ka:1,kb:1,game:'E@F',date:'2026-12-30'})`)===null&&E(`capBase({voice:'H_T1e1',sp:'nba',market:'ml',side:'home',price:-200,mq:0.7,kp:0.7,cf:0.7,game:'E@F',date:'2026-12-30'})`)===false); }

  /* ══ the Banker and the Perfect SGPs: the cast's number, one switch ══ */
  { const D=stamp(board('2026-12-30','G@H')),b=by(D,'Banker'),L=['Judge','Covers','Sim','Power'].map(v=>by(D,v).cf),avg=1/(1+Math.exp(-L.reduce((a,p)=>a+Math.log(p/(1-p)),0)/4));
    T('the Banker\'s number is the average of the founders\' own',b.cfown===1&&Math.abs(b.cf-avg)<1e-3&&b.cast===4,J([b.cf,avg,b.cast]));
    const x=J({voice:'Banker',sp:'nba',market:'ml',side:'home',price:-200,mq:0.7,cf:0.7,game:'G@H',date:'2026-12-30'});T('…the market\'s chance no longer makes him official, his own number does',E(`capBase(${x})`)===false&&E(`capBase({...${x},cfown:1,cf:0.66})`)===true&&E(`capBase({...${x},cfown:1,cf:0.58})`)===false);
    E(`(()=>{const V=get(VOICES_KEY,[]);${J(D)}.forEach(c=>V.push(c));set(VOICES_KEY,V);})()`);fresh();const q=()=>E(`mcalTeam({sp:'nba',mk:'spread',price:-150,v:{Judge:0.6,Covers:0.6},opp:[],game:'G@H',side:'home',date:'2026-12-30'})`);const cast=q();
    T('a side in a Perfect SGP is worth the cast\'s number',Math.abs(cast-avg)<1e-3,J([cast,avg]));
    E(`accordOutSet(false)`);const m=q(),b2=by(stamp(board('2026-12-30','G@H')),'Banker');T('…and one switch gives both back to the market',Math.abs(m-E(`mcNoVig(-150,'spread')`))<0.05&&Math.abs(m-cast)>0.02&&!b2.cfown&&E(`capBase(${x})`)===true,J([m,cast,b2.cf]));E(`accordOutSet(true)`);
    const R=E(`mcalTeamRows(get(VOICES_KEY,[]).filter(c=>c.date==='2026-12-29'),true).find(r=>r.game==='A@B')`);T('the master calibration files the cast\'s own numbers beside the market on every graded side',R&&R.a!=null&&R.q>0,J(R)); }

  /* ══ everything built on the old number learns on the old number, every day ══ */
  { const x=J({voice:'Covers',sp:'nba',market:'spread',side:'home',line:3.5,price:-110,game:'Q@R',date:'2026-12-30',cf:0.51,cfl:0.64,cfown:1,cfu:0.62,graded:true,hit:true,units:0.91,id:'q1'});
    T('one scale: the clipboard, the earned number, the Film Room\'s bands and the shadow Best 3 read the old number beside the own one',E(`coachBase(${x})`)===0.64&&Math.abs(E(`earnOwn(${x})`)-E(`earnOwn({...${x},cf:0.64,cfown:undefined,cfl:undefined})`))<1e-9&&E(`frRow(${x}).cb`)==='c60'&&E(`frRow(${x}).cf`)===0.51,J([E(`coachBase(${x})`),E(`earnOwn(${x})`),E(`frRow(${x})`)]));
    T('…so do the womb\'s races, on both sides',E(`(()=>{const V=get(VOICES_KEY,[]);V.push(${x});set(VOICES_KEY,V);RO_CACHE&&RO_CACHE.clear&&RO_CACHE.clear();const c=wbIndex(true).byV.Covers.find(c=>c.id==='q1');return c&&c.p;})()`)===0.64);
    T('the Memory\'s trial counts only calls its nudge can reach',E(`memRowOf(${x},{}).own`)===1&&E(`memScore([{sp:'nba',d:'2026-12-30',p0:0.5,pm:0.6,hit:true,own:1},{sp:'nba',d:'2026-12-30',p0:0.5,pm:0.6,hit:true}]).all.n`)===1);
    E(`ownLiveSet(false)`);T('…and it holds with the old rule switched back on',E(`numOld(${x})`)===0.64&&E(`accordOn()`)===false);E(`ownLiveSet(true)`);
    const y=E(`cpWhy(${x})`).join(' · ');T('"why this %" says what the number is made of, and never the price',/own read/.test(y)&&!/price|Sim/.test(y),y); }

  /* ══ a price that comes in late ══ */
  { E(`(()=>{const V=get(VOICES_KEY,[]);const c={id:'nba|S@T|2026-12-30|Judge|spread',voice:'Judge',sp:'nba',date:'2026-12-30',game:'S@T',market:'spread',side:'home',line:3.5,price:-110,ja:110,jh:112,cf:0.61,cfb:0.55};V.push(c,{...c,id:'nba|U@V|2026-12-30|Judge|spread',game:'U@V',lk:1});set(VOICES_KEY,V);})()`);fresh();E(`confBackfill()`);fresh();
    const L=E(`roGet(VOICES_KEY,[]).filter(c=>c.id==='nba|S@T|2026-12-30|Judge|spread'||c.id==='nba|U@V|2026-12-30|Judge|spread')`);T('a call logged before its price came in gets its own number once it has one, and a locked one never moves',L[0].cfown===1&&L[0].cfl!=null&&!L[1].cfown&&L[1].cf===0.61,J(L.map(c=>[c.cf,c.cfown]))); }

  /* ══ the panel ══ */
  { const H=E(`accordHtml()`);T('the Engine Room says who learns from what, with the switch',/One accord/.test(H)&&/The Banker/.test(H)&&/Give them the market/.test(H)&&/id="accordLog"/.test(E(`engineRoomHtml()`)),H.slice(0,300));
    T('the page loads the built files',/accordOn/.test(fs.readFileSync(path.join(WD,'min/desk-own.js'),'utf8'))&&/accordOn/.test(fs.readFileSync(path.join(WD,'min/desk-heir.js'),'utf8'))); }
}catch(e){T('no crash',false,e.stack);}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},5000);
