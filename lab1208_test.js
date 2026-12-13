/* machine v3.5.68 · THE LAB. Dec 8, Chris: "a generative system that can take our complete history and data and see an ideology
   that has worked over 2+ months that our app hasn't grasped due to lack of inquiring". This checks the archive row and the six bets
   it makes (prices, no-vig chances, the away line, grades at the close, the cast and who fades it, the Judge's edge), the atoms, the
   questions (generated per lane and family, plain names win, deduped), the answers (t and weeks), luck (deterministic, each market
   one draw, pushes stay pushes, the expected profit of a fair market) and its bar (Gumbel), discovery on a planted edge (found and
   over the bar, noise not), the forward record (only games after it was named), the statuses (proven, busted, retired, slipping),
   the process record (each bet once), the words, the line watcher's today, and on the page: the archive from the machine's own
   stores, the run, the shadow board, nothing on the card, and the Observatory's Lab card and wide lamp.
   v3.5.69: the schedule. A quiet day keeps the day the questions were last asked (3.5.68 lost it, so the phone asked again on a Friday). */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);
const L=require(path.join(W,'desk-lab.js'));
const day=(d0,n)=>{const x=new Date(d0+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
(async()=>{try{
/* ── grading ── */
T('labGrade: moneyline, spread (win, push, loss), totals both ways',L.labGrade('ml','away',null,3,2)===1&&L.labGrade('ml','home',null,3,2)===-1&&L.labGrade('spread','home',-3,100,103)===0
  &&L.labGrade('spread','away',3.5,100,103)===1&&L.labGrade('spread','home',-3.5,100,103)===-1&&L.labGrade('total','over',6.5,3,4)===1&&L.labGrade('total','under',6.5,3,4)===-1&&L.labGrade('ml','home',null,null,2)===null);
/* ── one archived game → six bets ── */
const dict={v:[],t:[]};
const G={ml:{home:{open:-150,close:-170},away:{open:130,close:150}},spread:{home:{open:-110,close:-115,ol:-1.5,cl:-1.5},away:{open:-110,close:-105,ol:1.5,cl:1.5}},total:{over:{open:-110,close:-105,ol:6,cl:6.5},under:{open:-110,close:-115,ol:6,cl:6.5}}};
const row=L.labRowOf('nhl','AAA@BBB',G,[2,4],[2.6,3.4],(mk,side)=>mk==='ml'&&side==='home'?['Sim','Brain']:mk==='ml'&&side==='away'?['Dog']:[],(mk,side)=>mk==='ml'&&side==='home'?12.5:null,(mk,side)=>mk==='ml'&&side==='home'?['home','b2b','hot5']:[],dict);
T('the archive row: 40 compact fields, voices and tags as indexes, the obvious tags left out',row.length===40&&row[22]==='0.1'&&row[23]==='2'&&row[28]===12.5&&row[34]==='0.1'&&dict.v.join()==='Sim,Brain,Dog'&&dict.t.join()==='b2b,hot5',JSON.stringify({row,dict}));
const B=L.labBets([{d:'2026-11-10',g:[row]}],dict);
const ix=(mk,side)=>B.mk.findIndex((m,i)=>m===mk&&B.side[i]===side);
const h=ix('ml','home'),a=ix('ml','away'),sa=ix('spread','away'),ov=ix('total','over');
T('six bets per game, priced at the close, the no-vig chances summing to one',B.n===6&&B.pc[h]===-170&&Math.abs(B.qc[h]+B.qc[a]-1)<1e-9&&B.qc[h]>0.6,JSON.stringify({n:B.n,qc:B.qc}));
T('graded at the close: home ML wins (4–2), the road +1.5 loses by two, over 6.5 loses at 6',B.res[h]===1&&Math.abs(B.u[h]-100/170)<1e-9&&B.res[a]===-1&&B.lc[sa]===1.5&&B.res[sa]===-1&&B.res[ov]===-1);
T('the cast on it and against it, the Simulator\'s pick, the Judge\'s edge (home by 0.8)',B.cast[h].join()==='0,1'&&B.opp[h].join()==='2'&&B.cast[a].join()==='2'&&B.opp[a].join()==='0,1'&&B.sim[h]===12.5&&B.sim[a]===null&&Math.abs(B.jedge[h]-0.8)<1e-9&&Math.abs(B.jedge[a]+0.8)<1e-9);
T('moves: the open is kept beside the close (home ML from 58% toward 61%)',B.qo[h]!=null&&B.qc[h]>B.qo[h]&&B.lo[ov]===6&&B.lc[ov]===6.5);
/* ── a planted universe: six weeks, NHL road favorites priced at 58% that win 80% ── */
const rng=L.labRng(42);const days=[];const D0='2026-10-26';const dict2={v:[],t:[]};
for(let k=0;k<49;k++){const d=day(D0,k),g=[];for(let j=0;j<12;j++){const roadFav=j%2===0;const hp=roadFav?140:-140,ap=roadFav?-160:120;
    const qa=roadFav?0.58:0.42;const awayWins=roadFav?rng()<0.8:rng()<qa;const fa=awayWins?4:2,fh=awayWins?2:4;
    const GG={ml:{home:{open:hp,close:hp},away:{open:ap,close:ap}},spread:{home:{open:-110,close:-110,ol:roadFav?1.5:-1.5,cl:roadFav?1.5:-1.5},away:{open:-110,close:-110,ol:roadFav?-1.5:1.5,cl:roadFav?-1.5:1.5}},
      total:{over:{open:-110,close:-110,ol:6.5,cl:6.5},under:{open:-110,close:-110,ol:6.5,cl:6.5}}};
    g.push(L.labRowOf('nhl',`R${j}D${k}@H${j}D${k}`,GG,[fa,fh+(rng()<0.5?1:0)],null,(mk,side)=>rng()<0.3?['Sim']:[],()=>null,(mk,side)=>rng()<0.2?['b2b']:[],dict2));}
  days.push({d,g});}
const U=L.labBets(days,dict2,{graded:true});const A=L.labAtoms(U,dict2);
T('the atoms: sides, roles, chance bands, moves, the cast and each character, tags, days',['side:away','role:road fav','role:home dog','chance:55–65%','move:none','cast:none back it','backs:Sim','tag:b2b','day:weekend'].every(k=>A.has(k)),[...A.keys()].join(' | ').slice(0,400));
const Q=L.labQuestions(U,A,60);
T('the questions: every lane × atom, crossed with a side or role; the plain name claims identical bets',Q.length>50&&Q.some(q=>q.lane==='nhl ml'&&q.cond.join()==='role:road fav')&&!Q.some(q=>q.lane==='nhl ml'&&q.cond.join()==='role:fav & side:away'&&q.cond.length===2)&&Q.every(q=>q.ix.length>=60),Q.length);
T('…every question belongs to one of the five families',Q.every(q=>['structure','moves','cast','models','situations'].includes(q.fam)));
const rf=Q.find(q=>q.lane==='nhl ml'&&q.cond.join()==='role:road fav');const st=L.labStat(rf.ix,U);
T('the answer: bets, wins, profit at the close, t, weeks up',st.n===294&&st.w>200&&st.roi>0.2&&st.t>5&&st.wtot===7&&st.wpos>=6,JSON.stringify(st));
const P1=L.labNull(U,50,9),P2=L.labNull(U,50,9);let same=true,comp=true,mean=0;for(let i=0;i<P1.length;i++)if(P1[i]!==P2[i]){same=false;break;}
for(let i=0;i<U.n;i+=2){if(U.key[i]!==U.key[i+1])continue;for(let s=0;s<50;s++){const x=P1[i*50+s],y=P1[(i+1)*50+s];if(x!==0&&y!==0&&((x>0)===(y>0)))comp=false;}}
T('luck: the same seasons every run, and each market drawn once (one side wins, the other loses)',same&&comp);
const P3=L.labNull(U,400,3);for(let i=0;i<U.n;i++){let m=0;for(let s=0;s<400;s++)m+=P3[i*400+s];m/=400;const q=U.qc[i];mean+=m-(U.res[i]===0?0:q*L.labWin(U.pc[i])-(1-q));}
T('…a fair market: on average each bet earns what its no-vig chance says (within 0.01)',Math.abs(mean/U.n)<0.01,mean/U.n);
T('luck\'s bar: a Gumbel fit to the best answers (a known set gives its 95th percentile)',Math.abs(L.labGumbel95(Array.from({length:2000},(_,i)=>{const u=(i+0.5)/2000;return 3-Math.log(-Math.log(u));}))-(3-Math.log(-Math.log(0.95))))<0.15);
const disc=await L.labDiscover(U,A,'2026-12-07',{sims:120});
const c=disc.fam.structure.cands.find(x=>x.key==='nhl ml · role:road fav');
T('discovery: the planted edge is named and over its family\'s bar; the bar is a real number',!!c&&c.beyond&&c.t0>disc.fam.structure.floor&&disc.fam.structure.floor>1.5&&disc.fam.structure.floor<5,JSON.stringify(disc.fam.structure).slice(0,400));
const beyond=Object.values(disc.fam).flatMap(f=>f.cands.filter(c=>c.beyond));
T('…the coin flips aren\'t over any bar (the totals here are pure 50/50); what is over a bar carries the planted edge',beyond.length>0&&beyond.every(c=>c.lane!=='nhl total')&&beyond.every(c=>c.lane==='nhl ml'||c.lane==='nhl spread'),JSON.stringify(beyond.map(c=>c.key)).slice(0,400));
T('…it only saw the days before the run',disc.n===U.d.filter(d=>d<'2026-12-07').length);
/* forward records and statuses */
const early=await L.labDiscover(U,A,'2026-11-30',{sims:60});const ce=early.fam.structure.cands.find(x=>x.key==='nhl ml · role:road fav');
const fw=L.labForward(ce,U,A);
T('the forward record: only games on or after the day it was named',fw.n>0&&fw.ix.every(i=>U.d[i]>='2026-11-30')&&fw.n===U.d.filter((d,i)=>d>='2026-11-30'&&U.mk[i]==='ml'&&U.side[i]==='away'&&U.pc[i]<0).length,JSON.stringify({n:fw.n}));
T('statuses: proven at 50+ forward bets, +2%, z ≥ 1.65; busted at 50+ and −5%; retired after 60 days; on trial otherwise',
  L.labStatus({n:60,roi:0.05,z:2},'2026-11-01','2026-12-01')==='proven'&&L.labStatus({n:60,roi:-0.06,z:-1},'2026-11-01','2026-12-01')==='busted'&&L.labStatus({n:20,roi:0.1,z:1},'2026-09-01','2026-12-01')==='retired'&&L.labStatus({n:20,roi:0.1,z:1},'2026-11-20','2026-12-01')==='trial');
T('…busted and retired stay; a proven ideology that loses its proof slips back to trial, and doesn\'t retire',L.labStatus({n:90,roi:0.2,z:3},'2026-11-01','2026-12-01','busted')==='busted'&&L.labStatus({n:90,roi:0.2,z:3},'2026-11-01','2026-12-01','retired')==='retired'
  &&L.labStatus({n:60,roi:0.01,z:0.5},'2026-09-01','2026-12-01','proven')==='trial');
const S1=L.labStep(null,U,A,'2026-11-30',early);const S2=L.labStep(S1,U,A,'2026-12-07',disc);const k='nhl ml · role:road fav';
T('labStep: a candidate keeps the day it was first named; runs are kept',S2.cands[k].found==='2026-11-30'&&S2.runs.length===2&&S2.lastRun==='2026-12-07');
T('…its forward record and status ride on every run (the planted edge: 7 days of road favorites so far)',S2.cands[k].fw.n===fw.n&&['trial','proven'].includes(S2.cands[k].st)&&S2.cands[k].now.n===st.n,JSON.stringify(S2.cands[k]));
const S3=L.labStep(S2,U,A,'2026-12-09',null);
T('a quiet day keeps the day the questions were last asked (3.5.68 dropped it, so the day after asked again)',S3.lastRun==='2026-12-07'&&S3.runs.length===2&&S3.d==='2026-12-09',JSON.stringify({d:S3.d,last:S3.lastRun,runs:S3.runs.length}));
T('…a state saved without it still knows, from its runs',L.labLastRun({runs:[{d:'2026-11-30'},{d:'2026-12-07'}]})==='2026-12-07'&&L.labLastRun(null)===null&&L.labStep({...S2,lastRun:undefined},U,A,'2026-12-10',null).lastRun==='2026-12-07');
T('the schedule: Mondays, a week without, or when told; never the days between',L.labDue(null,'2026-12-09')&&!L.labDue(S3,'2026-12-08')&&!L.labDue(S3,'2026-12-11')&&!L.labDue({runs:[{d:'2026-12-07'}]},'2026-12-11')
  &&L.labDue(S3,'2026-12-14')&&!L.labDue({...S3,lastRun:'2026-12-14'},'2026-12-14')&&L.labDue({lastRun:'2026-12-01'},'2026-12-08')&&L.labDue(S3,'2026-12-09','run'));
const allFw=new Set();Object.values(S2.cands).forEach(c=>L.labForward(c,U,A).ix.forEach(i=>allFw.add(i)));
T('the process: every candidate\'s forward bets together, each bet once',S2.process.n===allFw.size&&S2.process.n>0,JSON.stringify(S2.process));
/* words */
T('in plain words',L.labSay({lane:'nhl ml',cond:['role:road fav']})==='NHL moneylines: road favorites'&&L.labSay({lane:'ncaab spread',cond:['move:none','role:road dog']})==='college hoops spreads: the line held, road underdogs'
  &&L.labSay({lane:'nba spread',cond:['tag:b2b']})==='NBA spreads: on a back-to-back'&&L.labSay({lane:'ncaaf total',cond:['backs:Scout']})==='college football totals: Scout backs it'
  &&L.labAtomSay('cast:fade (3+ on the other side, none on it)')==='the cast is all on the other side'&&L.labAtomSay('judge:against it')==='the Judge\'s projection is against it',L.labSay({lane:'ncaaf total',cond:['backs:Scout']}));
/* today from the line watcher */
const G2=L.labClvGames({'nba|BOS@ATL|ml|home':{open:{line:null,price:145},close:{line:null,price:165}},'nba|BOS@ATL|ml|away':{open:{line:null,price:-165},close:{line:null,price:-190}},'nba|BOS@ATL|spread|home':{open:{line:3.5,price:-107},close:{line:5,price:-105}}});
T('today\'s lines from the line watcher, in the archive\'s shape',G2['nba|BOS@ATL'].ml.home.close===165&&G2['nba|BOS@ATL'].spread.home.cl===5&&G2['nba|BOS@ATL'].spread.home.ol===3.5);

/* ── on the page ── */
let NOW=Date.parse('2026-12-07T16:00:00Z');const TD='2026-12-07';
const closes={},arc={},clv={};const r2=L.labRng(7);
for(let k=0;k<42;k++){const d=day('2026-10-26',k);closes[d]={};arc[d]={rows:[]};for(let j=0;j<10;j++){const g=`R${j}X${k}@H${j}X${k}`;const roadFav=j%2===0;const hp=roadFav?140:-140,ap=roadFav?-160:120;
    closes[d]['nhl|'+g]={src:'DraftKings',ml:{home:{open:hp,close:hp},away:{open:ap,close:ap}},spread:{home:{open:-110,close:-110,ol:roadFav?1.5:-1.5,cl:roadFav?1.5:-1.5},away:{open:-110,close:-110,ol:roadFav?-1.5:1.5,cl:roadFav?-1.5:1.5}},total:{over:{open:-110,close:-110,ol:6.5,cl:6.5},under:{open:-110,close:-110,ol:6.5,cl:6.5}}};
    const aw=roadFav?r2()<0.8:r2()<0.42;arc[d].rows.push({gid:String(k*100+j),game:g,picks:[],final:{a:aw?4:2,h:aw?2:4+(r2()<0.5?1:0)}});}}
clv[TD]={'nhl|R0T@H0T|ml|away':{open:{line:null,price:-150},close:{line:null,price:-160}},'nhl|R0T@H0T|ml|home':{open:{line:null,price:130},close:{line:null,price:140}}};
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
T('the page loads the Lab right after the Memory',/desk-mem\.js\?v=[^"]+"><\/script>\n<script src="min\/desk-lab\.js\?v=/.test(html));
html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.closes',JSON.stringify(closes));w.localStorage.setItem('d4.nhlarc',JSON.stringify(arc));w.localStorage.setItem('d4.clv',JSON.stringify(clv));}}).window;
await new Promise(r=>setTimeout(r,3500));
T('wired once, and the version is 3.5.68 or later',w.eval('window.__LAB_WIRED__')===1&&(()=>{const v=w.eval('DESK_VER').split('.').map(Number);return v[0]===3&&v[1]===5&&v[2]>=68;})(),w.eval('DESK_VER'));
const ar=w.eval('labArchive(false)');T('the archive: every priced day before today, from the machine\'s own stores (finals from the archives)',ar.days===42&&ar.changed===42,JSON.stringify(ar));
T('…each day done once its finals are in (a second pass changes nothing)',w.eval('labArchive(false)').changed===0);
const LS=await w.eval(`labTick('run')`);
T('labTick: a run on file, candidates named, the process record kept',!!LS&&LS.runs.length===1&&Object.keys(LS.cands).length>0&&LS.arc.bets===2520&&!!LS.process,JSON.stringify(LS&&{runs:LS.runs.length,c:Object.keys(LS.cands).length,arc:LS.arc}));
T('…the planted edge is named, over its bar',!!LS.cands['nhl ml · role:road fav']&&LS.cands['nhl ml · role:road fav'].beyond,JSON.stringify(Object.keys(LS.cands)).slice(0,300));
T('…the shadow board: today\'s road favorite from the line watcher',(LS.today||[]).some(x=>x.key==='nhl ml · role:road fav'&&x.picks.some(p=>p.game==='R0T@H0T'&&p.side==='away'&&p.price===-160)),JSON.stringify(LS.today).slice(0,300));
T('…written to d4.lab, and the heal log says what it did',!!w.eval('get(LAB_KEY,null)')&&/Lab/.test(w.eval('JSON.stringify(get(HEAL_KEY,[]))')));
T('…a second tick the same day doesn\'t ask again',(await w.eval('labTick()')).runs.length===1);
/* v3.5.70 (Chris, Dec 11: "Auto"): the Lab has a door now, but only for its own calls, and only for a proven ideology */
T('the card: only the Lab\'s own calls go through its door; a Lab call with nothing proven behind it isn\'t official',/labOfficial\(x\)/.test(w.eval("String(typeof capBase==='function'?capBase:isOfficial)"))&&/IO3\(x\)/.test(w.eval("String(typeof capBase==='function'?capBase:isOfficial)"))
  &&w.eval("isOfficial({voice:'Lab',sp:'nhl',date:'2026-12-07',game:'A@B',market:'ml',side:'away',price:-150})")===false
  &&w.eval("isOfficial({voice:'Lab',sp:'nhl',date:'2026-12-07',game:'A@B',market:'ml',side:'away',price:-150,labx:{k:'nhl ml · role:road fav',st:'trial'}})")===false);
/* the Observatory */
w.eval('obsOpen()');await new Promise(r=>setTimeout(r,300));
const lc=w.document.getElementById('ob-lab');
T('Observatory: the Lab card, its questions, its families and luck\'s bars, the ideologies, today',!!lc&&/questions asked/.test(lc.textContent)&&/Market structure/.test(lc.textContent)&&/luck's bar t/.test(lc.textContent)&&/NHL moneylines: road favorites/.test(lc.textContent)&&/point at \d+ bets? today/.test(lc.textContent),lc&&lc.textContent.slice(0,400));
T('…the light: too early to tell (no forward bets yet)',w.eval('obsCollect().L.lab.c')==='w',w.eval('JSON.stringify(obsCollect().L.lab)'));
T('…the wide lamp above the foundation',!!w.document.querySelector(".obPanel .obLamp.obWide[onclick*=\"'lab'\"]"));
T('…the audit\'s findings fold under the card',!!lc.querySelector('details.obRules')&&/house's cut/.test(lc.querySelector('details.obRules').textContent));
/* the days after, on the page: the phone asked again on Friday Dec 11 because Thursday's state had lost the day it last asked */
NOW=Date.parse('2026-12-09T16:00:00Z');const Q1=await w.eval('labTick()');NOW=Date.parse('2026-12-10T16:00:00Z');const Q2=await w.eval('labTick()');
T('on the page, the days after don\'t ask again, and keep the day it last asked',!!Q1&&Q1.d==='2026-12-09'&&Q1.runs.length===1&&Q1.lastRun==='2026-12-07'&&!!Q2&&Q2.d==='2026-12-10'&&Q2.runs.length===1&&Q2.lastRun==='2026-12-07',
  JSON.stringify([Q1&&[Q1.d,Q1.runs.length,Q1.lastRun],Q2&&[Q2.d,Q2.runs.length,Q2.lastRun]]));
NOW=Date.parse('2026-12-14T16:00:00Z');const Q3=await w.eval('labTick()');
T('…and the next Monday asks again',!!Q3&&Q3.d==='2026-12-14'&&Q3.runs.length===2&&Q3.lastRun==='2026-12-14',JSON.stringify(Q3&&[Q3.d,Q3.runs.length,Q3.lastRun]));
}catch(err){T('no crash',false,err.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);})();
