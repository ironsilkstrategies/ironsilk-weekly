/* machine v3.5.114 · EARNED CONFIDENCE (desk-earn.js). Dec 25, Chris: confidence should be "naturally selected"… a character weak at one
   genre "might be great with specific teams"; the cap was "too broad in how it works". This checks the fit (a thin record barely moves a
   number, a long one breaks free with no ceiling, a weak genre and a strong team both count, two characters never share a book), the
   dial (a team book that tells the truth gets louder, one that doesn't goes quiet), the fresh book after an evolution, that a day never
   sees its own results, and, on the page: every day before EARN_FROM keeps the cap's number to the last digit, the stamp stands, an heir
   earns from its own chance, embryos are uncut, the chip, the character card, the tally, and that the next page opens on the same number. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);
const E=require(path.join(W,'desk-earn.js'));
const day=(d0,n)=>{const x=new Date(d0+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const row=o=>({v:'Judge',sp:'nba',m:'spread',sd:'home',role:'fav',band:'na',tm:null,a:null,h:null,heavy:false,...o,x:E.earnLg(o.p!=null?o.p:0.52)});
/* a plain season: every character hits what it says */
const base=(v,n,o)=>Array.from({length:n},(_,i)=>row({v,d:day('2026-11-01',i%50),tm:'T'+(i%28),y:i%25<13?1:0,...o}));
const num=(rows,r,dial,evo,D)=>{const P=E.earnPrep(rows),M=E.earnFitDay(P,D||'2026-12-26',evo);return E.earnNum(E.earnParts(M,r),dial==null?1:dial);};
const S0=[...base('Judge',600),...base('Power',600)];
{const at=(rec,tm)=>num([...S0,...rec],row({tm}));const w=(n,l,tm)=>[...Array.from({length:n},(_,i)=>row({tm,d:day('2026-12-01',i%20),y:1})),...Array.from({length:l},(_,i)=>row({tm,d:day('2026-12-02',i%20),y:0}))];
  const p0=at([],'NEW'),p3=at(w(3,0,'NEW'),'NEW'),p12=at(w(12,2,'NEW'),'NEW'),p60=at(w(70,2,'NEW'),'NEW');
  T('3-0 with a team moves a 52% read a few points, never to 90%',p3>p0&&p3-p0<0.05&&p3<0.6,JSON.stringify({p0,p3}));
  T('more proof moves it more: 12-2, then 70-2',p12>p3+0.03&&p60>p12+0.08,JSON.stringify({p3,p12,p60}));
  T('a losing book pulls it down the same way',at(w(0,3,'NEW'),'NEW')<p0&&at(w(2,12,'NEW'),'NEW')<at(w(0,3,'NEW'),'NEW'));
  const hi=num([...S0,...Array.from({length:200},(_,i)=>row({tm:'ACE',p:0.9,d:day('2026-11-10',i%40),y:i%50?1:0}))],row({tm:'ACE',p:0.9}));
  T('no ceiling: a 90% read that hits 98% climbs past 0.92',hi>0.93,hi);
  T('the other character\'s book is its own: Judge 12-2 with NEW leaves Power on NEW alone',Math.abs(num([...S0,...w(12,2,'NEW')],row({v:'Power',tm:'NEW'}))-num(S0,row({v:'Power',tm:'NEW'})))<0.02);
  T('dial at 0 = its team book is not heard; at 1 it is',Math.abs(num([...S0,...w(12,2,'NEW')],row({tm:'NEW'}),0)-num([...S0,...w(12,2,'NEW')],row({tm:'ZZZ'}),0))<1e-9&&num([...S0,...w(12,2,'NEW')],row({tm:'NEW'}),1)>num([...S0,...w(12,2,'NEW')],row({tm:'NEW'}),0)+0.02);}
/* weak at a genre, strong with a team: his case */
{const R=[...S0,...Array.from({length:120},(_,i)=>row({m:'spread',role:'dog',sp:'nhl',tm:'X'+(i%15),d:day('2026-11-02',i%45),y:i%10<3?1:0})),...Array.from({length:16},(_,i)=>row({m:'spread',role:'dog',sp:'nhl',tm:'WPG',d:day('2026-11-05',i*2),y:i<14?1:0}))];
  const g=num(R,row({sp:'nhl',role:'dog',tm:'X99'})),t=num(R,row({sp:'nhl',role:'dog',tm:'WPG'})),o=num(R,row({sp:'nba',tm:'T3'}));
  T('weak genre (NHL puck-line dogs 36-84): its number there falls well under its others',g<o-0.08,JSON.stringify({g,o}));
  T('…and the one team it reads (14-2) lifts it back above that genre, on its own record',t>g+0.05,JSON.stringify({g,t}));}
/* a total sits in both teams' books, on its own side */
{const R=[...S0,...Array.from({length:14},(_,i)=>row({m:'total',sd:'under',role:'under',a:'BOS',h:'O'+i,d:day('2026-11-20',i),y:1}))];const q=(a,h,sd)=>num(R,row({m:'total',sd,role:sd,a,h}));
  T('totals: BOS unders 14-0 lift the next BOS under, not a BOS over or another game\'s under by as much',q('BOS','NYK','under')>q('NYK','PHI','under')+0.02&&Math.abs(q('BOS','NYK','over')-q('NYK','PHI','over'))<0.02,JSON.stringify([q('BOS','NYK','under'),q('NYK','PHI','under'),q('BOS','NYK','over')]));}
/* the walk: no day sees its own results, and the dial is earned */
{const mk=flip=>{const R=[];for(let d=0;d<40;d++)for(let t=0;t<10;t++)R.push(row({v:flip?'Liar':'True',tm:'T'+t,d:day('2026-11-01',d),y:flip?((t%2)===(Math.floor(d/4)%2)?1:0):(t%2?(d*7+t)%10<8:(d*7+t)%10<2)?1:0}));return R;};
  const A=E.earnWalk(mk(false)),B=E.earnWalk(mk(true));const a=E.earnDialOf(A.S.True),b=E.earnDialOf(B.S.Liar);
  T('dial: team books that keep telling the truth get louder than 0.5, books that keep flipping go quiet',a>0.8&&b<0.2,JSON.stringify({a,b}));
  T('dial starts at half',E.earnDialOf(null)===0.5);
  const R1=mk(false),R2=R1.map(r=>r.d===day('2026-11-01',39)?{...r,y:1-r.y}:r);const w1=E.earnWalk(R1).out,w2=E.earnWalk(R2).out;
  T('a day\'s own results never reach that day\'s numbers',w1.every((e,i)=>e.p===w2[i].p));}
/* the fresh book */
{const D='2026-12-26',R=[...S0,...Array.from({length:80},(_,i)=>row({v:'Scout',sp:'nhl',tm:'S'+(i%20),d:day('2026-11-05',i%40),y:i%10<3?1:0})),...Array.from({length:12},(_,i)=>row({v:'Scout',sp:'nhl',tm:'S'+i,d:'2026-12-25',y:i<10?1:0}))];
  const r=row({v:'Scout',sp:'nhl',tm:'S50'}),a=num(R,r,1,null,D),b=num(R,r,1,{Scout:['2026-12-24']},D);
  T('after it evolves, its old losing run counts half, so its new wins move it faster',b>a+0.01,JSON.stringify({a,b}));
  T('weights: 1 since it evolved, half before, a quarter before two evolutions, 1 for everyone else',E.earnW({v:'Scout',d:'2026-12-25'},D,{Scout:['2026-12-24']})===1&&E.earnW({v:'Scout',d:'2026-12-20'},D,{Scout:['2026-12-24']})===0.5&&E.earnW({v:'Scout',d:'2026-12-01'},D,{Scout:['2026-12-10','2026-12-24']})===0.25&&E.earnW({v:'Judge',d:'2026-12-01'},D,{Scout:['2026-12-24']})===1&&E.earnW({v:'Scout',d:'2026-12-01'},'2026-12-20',{Scout:['2026-12-24']})===1);}
/* the tally */
{const V=[{id:'a',voice:'Judge',date:'2026-12-26',ec:700,graded:true,hit:true},{id:'b',voice:'Judge',date:'2026-12-26',ec:600,graded:true,hit:false},{id:'c',voice:'Judge',date:'2026-12-26',graded:true,hit:false}];
  const t1=E.earnTally(null,V,()=>0.5,()=>0.6),t2=E.earnTally(t1,V,()=>0.5,()=>0.6);T('tally: stamped, graded calls only, each once',t1.n===2&&t1.w===1&&t2.n===2&&Math.abs(t1.se-1.3)<1e-9&&t1.by.Judge.n===2,JSON.stringify(t1));}

/* ── the page ── */
const page=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,x)=>`<script>${fs.readFileSync(path.join(W,x.replace(/^min\//,'')),'utf8').replace(/<\/script/gi,'<\\/script')}</script>`);
const wait=ms=>new Promise(r=>setTimeout(r,ms));const NOW='2026-12-26T17:00:00Z';
const mkV=()=>{const V=[];let g=0;for(let d=0;d<33;d++){const dt=day('2026-11-22',d);for(let t=0;t<6;t++){g++;const gm=`T${t}@U${(t+d)%6}`;[['Judge',0.6],['Power',0.62],['Scout',0.55]].forEach(([v,cf],k)=>V.push({id:['nba',gm,dt,v,'spread'].join('|'),sp:'nba',date:dt,game:gm,voice:v,market:'spread',side:'away',line:-2.5,price:-110,pick:`T${t} -2.5`,cf,mq:0.51,graded:true,units:0,hit:v==='Power'?(t===2?d%8!==0:d%10<3):(g+k)%2===0}));}}
  ['T2@U1','T4@U3'].forEach(gm=>[['Judge',0.6],['Power',0.62],['Scout',0.55]].forEach(([v,cf])=>V.push({id:['nba',gm,'2026-12-26',v,'spread'].join('|'),sp:'nba',date:'2026-12-26',game:gm,voice:v,market:'spread',side:'away',line:-2.5,price:-110,pick:gm.slice(0,2)+' -2.5',cf,mq:0.51})));return V;};
async function boot(store,win,ss){const w=new JSDOM(page('nba.html'),{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,storageQuota:5e8,beforeParse(w){const RD=w.Date,t0=Date.parse(NOW);class FD extends RD{constructor(...a){super(...(a.length?a:[t0]));}static now(){return t0;}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;Object.assign(w,win||{});w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
    w.console.warn=()=>{};w.console.log=()=>{};w.console.error=()=>{};w.localStorage.setItem('d4.setupDone','1');Object.entries(store).forEach(([k,v])=>w.localStorage.setItem(k,JSON.stringify(v)));Object.entries(ss||{}).forEach(([k,v])=>w.sessionStorage.setItem(k,v));}}).window;await wait(2500);return w;}
(async()=>{const store={'d4.voices':mkV()};const w=await boot(store,{__EARN_FROM__:'2026-12-26'});const ev=s=>w.eval(s);
  const A=ev(`(()=>{wbLegHook();const V=roGet(VOICES_KEY,[],30e3);const g=(v,gm,d)=>V.find(x=>x.voice===v&&x.game===gm&&x.date===d);const D='2026-12-26';
    const p=(v,gm)=>coachOk(g(v,gm,D));let same=0,n=0;V.forEach(x=>{if(x.date<D){n++;const c=WB_CC0(x);if(coachOk(x)===wbLegCap0(x,c))same++;}});
    return{P2:p('Power','T2@U1'),P4:p('Power','T4@U3'),J2:p('Judge','T2@U1'),cap2:wbLegCap0(g('Power','T2@U1',D),WB_CC0(g('Power','T2@U1',D))),n,same,why:earnWhy(g('Power','T2@U1',D)),chip:hrdChips(g('Power','T2@U1',D)),old:hrdChips(g('Power','T2@U${(2+32)%6}','2026-12-24'))};})()`);
  T('page: Power is weak at spreads (30%) but reads T2: T2 sits well above T4 on the same night',A.P2>A.P4+0.05,JSON.stringify({P2:A.P2,P4:A.P4}));
  T('page: Power and the Judge on the same side carry different numbers',Math.abs(A.P2-A.J2)>0.01,JSON.stringify([A.P2,A.J2]));
  T('page: every call before EARN_FROM keeps the cap\'s number exactly',A.n>500&&A.same===A.n,`${A.same}/${A.n}`);
  T('the why names the bet and the team, with their records',A.why&&A.why.parts.some(p=>/with T2 \d+-\d+/.test(p.t)&&p.d>0)&&A.why.parts.some(p=>p.k==='lane'||p.k==='sport'||p.k==='say'),JSON.stringify(A.why));
  T('the chip: EARNED on a call from EARN_FROM, not on an older one',/EARNED <b>\d+%/.test(A.chip)&&!/EARNED/.test(A.old),A.chip);
  const C0=ev(`(()=>{const a=retreatHtml('Power')||earnBookHtml('Power');return/Earned confidence/.test(a)&&/T2 \\(NBA\\)/.test(a)&&/Team dial/.test(a);})()`);
  /* the stamp */
  const S=ev(`(async()=>{const V=get(VOICES_KEY,[]);const x=V.find(x=>x.voice==='Power'&&x.game==='T2@U1'&&x.date==='2026-12-26');const before=coachOk(x);const y=V.find(x=>x.voice==='Power'&&x.game==='T4@U3'&&x.date==='2026-12-26');
    x.graded=true;x.hit=false;set(VOICES_KEY,V);const s=await earnTick();const V2=get(VOICES_KEY,[]);const x2=V2.find(z=>z.id===x.id),y2=V2.find(z=>z.id===y.id);
    /* later results move the live number, never the posted one */
    V2.filter(z=>z.voice==='Power'&&z.date<'2026-12-20').forEach(z=>{z.hit=false;});set(VOICES_KEY,V2);const V3=roGet(VOICES_KEY,[],0);const x3=V3.find(z=>z.id===x.id),y3=V3.find(z=>z.id===y.id);
    return{before,ec:x2.ec,yec:y2.ec,after:coachOk(x3),live:coachOk({...x3,ec:undefined,graded:false,hit:null}),tally:s&&s.tally,key:Object.keys(s||{}),ycap:coachOk(y3)};})()`);const R=await S;
  T('the stamp: written once the game has started or is graded, not before',Math.abs(R.ec/1000-R.before)<0.0006&&R.yec==null,JSON.stringify(R));
  T('a posted call stands when its season is re-graded; an open one moves',Math.abs(R.after-R.ec/1000)<1e-9&&Math.abs(R.live-R.before)>0.02,JSON.stringify(R));
  T('the tally counts it: earned against the cap and the price',R.tally&&R.tally.n===1&&R.tally.w===0&&R.tally.c>0&&R.tally.m>0,JSON.stringify(R.tally));
  const H=ev(`(()=>{const b=engineRoomHtml(),c=evoHtml(),e=wbStdP(0.71,0.7,[], '2026-12-26'),f=wbStdP(0.71,0.7,[], '2026-12-25');window.__NO_STANDARD__=true;const off=earnOn('2026-12-26');delete window.__NO_STANDARD__;return{eng:/id="earnLog"/.test(b),evo:/fresh book/.test(c)&&!/standard error/.test(c),e,f,off,list:typeof RUN_LIST!=='undefined'&&RUN_LIST.some(x=>x[1]==='earnTick')};})()`);
  T('the character page shows its sports, bets, teams and dial; the Engine Room its tally; the Evolution page the fresh book',C0&&H.eng&&H.evo&&H.list,JSON.stringify(H));
  T('an embryo\'s own chance is uncut from EARN_FROM, as before until then',H.e===0.71&&H.f<0.65,JSON.stringify(H));
  T('__NO_STANDARD__ still turns it off (tests of other things)',H.off===false);
  /* an heir earns from its own chance, not the clipboard's */
  const K=ev(`(()=>{CHARS.H_T1={label:'The Heir',kid:true};const x={id:'k1',sp:'nba',date:'2026-12-26',game:'T4@U3',voice:'H_T1',market:'spread',side:'away',line:-2.5,price:-110,cf:0.66,mq:0.51};const r=[coachOk(x),wbSaidPub(x),earnRead(x,confOf(x)).p];delete CHARS.H_T1;return r;})()`);
  T('an heir\'s number is the same through every door',K[0]===K[1]&&K[1]===K[2],JSON.stringify(K));
  const ss=ev(`(()=>{earnToday();return sessionStorage.getItem('earn.today');})()`),st=ev(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,get(k,null)])))`),p1=ev(`coachOk(roGet(VOICES_KEY,[],0).find(x=>x.voice==='Judge'&&x.game==='T4@U3'&&x.date==='2026-12-26'))`);
  const store2=JSON.parse(st);const w2=await boot({'d4.voices':store2['d4.voices'],'d4.earn':store2['d4.earn']},{__EARN_FROM__:'2026-12-26'},{'earn.today':ss});
  const p2=w2.eval(`(()=>{wbLegHook();const p=coachOk(roGet(VOICES_KEY,[],0).find(x=>x.voice==='Judge'&&x.game==='T4@U3'&&x.date==='2026-12-26'));return[p,EARN_P===null];})()`);
  T('the next page opens on the tab\'s model: the same number, without working it out again',p2[0]===p1&&p2[1]===true,JSON.stringify([p1,p2]));
  console.log(out.join('\n'));console.log(`${out.filter(x=>x.startsWith('PASS')).length}/${out.length} passed`);process.exit(out.some(x=>x.startsWith('FAIL'))?1:0);})().catch(e=>{console.log(out.join('\n'));console.error('CRASH',e);process.exit(1);});
