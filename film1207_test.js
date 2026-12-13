/* machine v3.5.64 · THE FILM ROOM and THE LINE CHECK. Dec 7, 12:54 AM, Chris: "It should've been able to research the data history and
   records and scores etc to create their best versions of themselves in a very in depth generative critical think way…". Then: "Build it"
   and "Test it quietly first". This checks the study on planted data (a real leak is found and held, a leak that only lived in the older
   calls is called noise, a market that opened late still gets a fair split, its score calls' bias is measured), the best version (one
   name per leak, Sniper and Steady lanes locked, never more than half its calls), the trial (adopt, drop, revert, notes-only, rest), the
   live gate (adopted only, never on or before the adoption day), the character page and the feed, and the Observatory's two new cards. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);
const FR=require(path.join(W,'desk-film.js'));
const day=(d0,n)=>{const x=new Date(d0+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
let id=0;const call=(o)=>({id:'c'+(++id),voice:o.v||'Judge',sp:o.sp||'nba',date:o.d,game:o.g||('A'+id+'@H'+id),market:o.m||'total',side:o.side||'over',line:o.line!=null?o.line:(o.m==='spread'?-3.5:o.m==='ml'?null:220.5),
  price:o.price!=null?o.price:-110,pick:o.pick||'x',f:o.f||[],cf:o.cf,graded:o.g2!==false,hit:o.hit,units:o.hit==null?undefined:o.hit?(o.price!=null&&o.price>0?o.price/100:100/Math.abs(o.price||-110)):-1,clv:o.clv,clvs:o.clvs||(o.clv!=null?'close':undefined),...(o.x||{})});
/* a planted leak: 45 NBA overs, one a day, 8–23 then 4–10; and 70 NHL sides around break-even */
const LEDGER=[];
for(let i=0;i<45;i++)LEDGER.push(call({d:day('2026-10-22',i),sp:'nba',m:'total',side:'over',hit:i<31?(i%4===0):(i%7<2)}));
for(let i=0;i<70;i++)LEDGER.push(call({d:day('2026-10-22',Math.floor(i*46/70)),sp:'nhl',m:'spread',side:i%2?'home':'away',line:i%2?-1.5:1.5,price:-110,hit:i%2===0}));
const R0=LEDGER.map(x=>FR.frRow(x,null)).filter(Boolean);

/* ── the facts a call carries ── */
{const r=FR.frRow({id:'x',voice:'Judge',sp:'nba',date:'2026-12-01T19:00',game:'A@B',market:'spread',side:'away',line:4.5,price:-110,f:['road','dog','b2b','talent-','bigline','nope'],cf:0.58,simP:0.56,mktP:0.51,graded:true,hit:true,units:0.91,clv:-1.5,clvs:'close'},{badge:'trap',lane:'nba|spread|dog',tsh:true,tsame:true});
  T('frRow: lane, side of the court, bands, the situations it knows, the outcome, the close',r.role==='dog'&&r.venue==='road'&&r.cb==='c55'&&r.eb==='e6'&&JSON.stringify(r.tags)==='["b2b","bigline","talent-"]'&&r.u===0.91&&r.hit===1&&r.clv===-1.5&&r.badge==='trap'&&r.tsame,JSON.stringify(r));
  const t=FR.frRow({id:'y',voice:'Judge',sp:'nhl',date:'2026-12-01',game:'A@B',market:'total',side:'under',line:6,price:-115,f:['b2b','dome','hitot'],graded:true,hit:null},null);
  T('frRow: a totals call keeps only the game\'s situations; a graded call with no hit is a push',JSON.stringify(t.tags)==='["dome","hitot"]'&&t.push&&t.u===0&&t.hit===null&&t.role==='under'&&t.venue===null);
  const m=FR.frRow({id:'z',voice:'Judge',sp:'nba',date:'2026-12-01',game:'A@B',market:'ml',side:'home',price:-160,graded:false,clv:3,clvs:'mkt'},null);
  T('frRow: a moneyline gets its price band; the market\'s own open→close move is never judged as the call\'s',m.pb==='m150'&&m.clv===null&&m.u===null);}
{const S=FR.frSpecs(R0[0]);T('frSpecs: every spot a call sits in, and the spot matches its own call',S.length>=1&&S.every(s=>FR.frMatch(s,R0[0])),JSON.stringify(S.map(s=>s.id)));
  const r=FR.frRow({id:'q',voice:'Judge',sp:'nba',date:'2026-12-01',game:'A@B',market:'spread',side:'away',line:6.5,price:-110,f:['b2b','talent+'],cf:0.52,graded:true,hit:false,units:-1},null);
  const sp=FR.frSpecs(r);T('frSpecs: lane, road, confidence band, each situation with its lane, and the pair',sp.some(s=>s.role==='dog'&&!s.tags)&&sp.some(s=>s.venue==='road')&&sp.some(s=>s.cb==='c50')&&sp.some(s=>s.tags&&s.tags.length===1&&s.role==='dog')&&sp.some(s=>s.tags&&s.tags.length===2),JSON.stringify(sp.map(s=>s.id)));
  T('frSpecLabel: in plain words',FR.frSpecLabel({sp:'nba',m:'spread',role:'dog',tags:['b2b']})==='NBA spread dogs when my team played last night'&&FR.frSpecLabel({sp:'ncaab',m:'total',role:'over'})==='NCAAB overs'&&FR.frSpecLabel({sp:'nhl',m:'total',cb:'c00'})==='NHL totals when I\'m under 50% sure',FR.frSpecLabel({sp:'nba',m:'spread',role:'dog',tags:['b2b']}));}
{const B=FR.frBH([{id:'a',p:0.001},{id:'b',p:0.008},{id:'c',p:0.039},{id:'d',p:0.041},{id:'e',p:0.6}],0.10);T('frBH: the false-discovery bar keeps what survives counting the tries',B.has('a')&&B.has('b')&&!B.has('e'),JSON.stringify([...B]));}
T('frVerdict: a leak holds only if it keeps losing 3+ points worse than its usual; flips are noise; small is "faded"',FR.frVerdict(-10,{n:14,u:-6},{base:-0.05})==='held'&&FR.frVerdict(-10,{n:14,u:1},{base:-0.05})==='died'&&FR.frVerdict(-10,{n:14,u:-0.9},{base:-0.05})==='faded'&&FR.frVerdict(-10,{n:5,u:-4})==='too few'&&FR.frVerdict(8,{n:12,u:2})==='held'&&FR.frVerdict(8,{n:12,u:-1})==='died');
/* ── the study ── */
{const P=FR.frPockets(R0,null,{});const leak=P.ideas.find(i=>i.id===FR.frSpecId({sp:'nba',m:'total',role:'over'}));
  T('situations: the planted leak is found on its older calls and holds on its newest ones',!!leak&&leak.flaw&&leak.verdict==='held'&&leak.d.w===8&&leak.d.l===23&&leak.h.w===4&&leak.h.l===10&&leak.cut===day('2026-10-22',31),JSON.stringify(leak));
  T('situations: break-even spots aren\'t ideas',!P.ideas.some(i=>i.spec.sp==='nhl'),JSON.stringify(P.ideas.map(i=>i.id)));
  const R2=R0.map(r=>r.sp==='nba'&&r.d>=day('2026-10-22',31)?{...r,hit:1,u:0.91}:r);const P2=FR.frPockets(R2,null,{});const dead=P2.ideas.find(i=>i.spec.sp==='nba'&&i.spec.role==='over');
  T('a leak that only lived in the older calls is written down as noise',!!dead&&dead.verdict==='died',JSON.stringify(dead));
  const late=R0.filter(r=>r.sp==='nba').map((r,i)=>({...r,d:day('2026-12-01',Math.floor(i/5))}));const P3=FR.frPockets([...late,...R0.filter(r=>r.sp==='nhl')],null,{});
  T('a market that opened late still gets its own fair split',P3.ideas.some(i=>i.spec.sp==='nba'&&i.spec.role==='over'&&i.cut>'2026-12-01'),JSON.stringify(P3.ideas.map(i=>i.id+' '+i.cut)));}
{const sc=[],fin={};for(let i=0;i<80;i++){const g='G'+i+'@H'+i,d=day('2026-11-28',i%8);sc.push({sp:'ncaab',game:g,d,a:70,h:76+(i%3)});fin['ncaab|'+g+'|'+d]={a:68,h:75+(i%3)};}
  const S=FR.frScoreStudy([],sc,fin,{});const b=S.biases.find(x=>x.sp==='ncaab');
  T('its scores: a 3-point high bias on totals is measured and called real; a 1-point home lean is measured and not',!!b&&b.n===80&&b.total===3&&b.totalReal&&b.home===-1&&!b.homeReal,JSON.stringify(b));}
{const sc={a:70,h:80};const over={sp:'ncaab',m:'total',side:'over',line:148},under={...over,side:'under'};
  T('frProj: its own final against the line (total 150 vs 148: +2 for the over, −2 for the under)',FR.frProj(over,sc)===2&&FR.frProj(under,sc)===-2);
  T('frHit: a bias fix skips an over that only clears because the totals run 3 high, not one that clears by more',FR.frHit({kind:'bias',spec:{sp:'ncaab',m:'total',adj:3}},over,sc)&&!FR.frHit({kind:'bias',spec:{sp:'ncaab',m:'total',adj:3}},{...over,line:140},sc));}
{const fx=[{kind:'spot',id:'a',spec:{sp:'nba',m:'total',role:'over'},d:{z:-3,u:-15},h:{}},{kind:'spot',id:'b',spec:{sp:'nba',m:'total'},d:{z:-2,u:-10},h:{}}];
  const B=FR.frBest(R0,fx,'2026-11-22',null);T('best version: two names for one leak count once (the stronger)',B.fixes.length===1&&B.fixes[0].id==='a'&&B.all.pass===45,JSON.stringify({f:B.fixes.map(f=>f.id),p:B.all.pass}));
  const locked=R0.map(r=>r.sp==='nba'?{...r,badge:'sniper'}:r);const B2=FR.frBest(locked,fx,'2026-11-22',null);
  T('best version: a Sniper lane is never sat out',B2.fixes.length===0&&FR.frEvalSet(locked,fx,null).pass===0);
  const big=[{kind:'spot',id:'all',spec:{sp:'nhl',m:'spread'},d:{z:-3,u:-5},h:{}}];const R3=R0.map(r=>r.sp==='nhl'?{...r,hit:0,u:-1}:r);
  T('best version: never more than half its calls',FR.frBest(R3,big,'2026-11-22',null).fixes.length===0);}
{const st=FR.frStudy(R0,null,{});T('frStudy: the whole session, with a best version that sits out the leak',st.best.fixes.length===1&&st.best.fixes[0].spec.role==='over'&&st.n===115&&st.market&&st.conf,JSON.stringify({n:st.n,f:st.best.fixes.map(f=>f.id)}));
  const C=FR.frCompact(st);const L=FR.frWriteUp(C);
  T('frWriteUp: its own words, the leak with both records and its tier, and the best version',/^I watched every call I've made: 115 graded/.test(L[0])&&L.some(t=>/Keeps costing me: NBA overs\. 8–23, −15\.\du through Nov 21, and still 4–10/.test(t))&&L.some(t=>/My best version sits out one kind of call: NBA overs/.test(t)),L.join(' | '));}
/* ── the trial ── */
{const st=FR.frStudy(R0,null,{});const P={Judge:{study:st,rows:R0}};const d0='2026-12-06';let S=FR.frStep(null,P,d0);
  T('step: a best version starts its 14-day trial, a chapter in its own words',!!S.by.Judge.trial&&S.by.Judge.trial.since===d0&&S.by.Judge.story.some(x=>x.k==='frtrial'&&/I'm trying my best version quietly for 14 days: NBA overs/.test(x.t)),JSON.stringify(S.by.Judge.story));
  const fwd=[];for(let i=0;i<20;i++)fwd.push(FR.frRow(call({d:day(d0,1+(i%14)),sp:'nba',m:'total',side:'over',hit:i%5===0}),null));
  const P2={Judge:{study:st,rows:[...R0,...fwd]}};let S2=FR.frStep(S,P2,day(d0,13));
  T('step: still on trial at day 13, its forward count kept',!!S2.by.Judge.trial&&S2.by.Judge.trial.fw.pass>0&&!S2.by.Judge.adopted);
  let S3=FR.frStep(S2,P2,day(d0,14));
  T('step: adopted at day 14 when the calls it would sit out lost 3+ units over 12+',!!S3.by.Judge.adopted&&!S3.by.Judge.trial&&S3.by.Judge.story.some(x=>x.k==='fradopt'),JSON.stringify(S3.by.Judge.adopted&&S3.by.Judge.adopted.proof));
  const win=[];for(let i=0;i<12;i++)win.push(FR.frRow(call({d:day(d0,15+(i%5)),sp:'nba',m:'total',side:'over',hit:true}),null));
  const S4=FR.frStep(S3,{Judge:{study:st,rows:[...R0,...fwd,...win]}},day(d0,20));
  T('step: an adopted best version reverts when what it sat out would have won 5 units, and rests',!S4.by.Judge.adopted&&S4.by.Judge.story.some(x=>x.k==='frrevert')&&Object.keys(S4.by.Judge.tried).length===1);
  const S5=FR.frStep(S4,{Judge:{study:st,rows:[...R0,...fwd,...win]}},day(d0,21));
  T('step: a fix that just failed rests 28 days instead of starting over',!S5.by.Judge.trial);
  const lose=[];for(let i=0;i<6;i++)lose.push(FR.frRow(call({d:day(d0,1+i),sp:'nba',m:'total',side:'over',hit:true}),null));
  const D=FR.frStep(S,{Judge:{study:st,rows:[...R0,...lose]}},day(d0,7));
  T('step: a trial is dropped at −3u',!D.by.Judge.trial&&D.by.Judge.story.some(x=>x.k==='frdrop'));
  const B1=FR.frStep(null,{Brain:{study:st,rows:R0}},d0);const B2=FR.frStep(B1,{Brain:{study:st,rows:[...R0,...fwd]}},day(d0,14));
  T('step: the Brain only takes notes',!B2.by.Brain.adopted&&B2.by.Brain.story.some(x=>x.k==='frpass'));
  const N=FR.frStep(null,{Covers:{study:FR.frStudy(R0.filter(r=>r.sp==='nhl'),null,{}),rows:R0.filter(r=>r.sp==='nhl')}},d0);
  T('step: nothing held → no trial, and a film-session chapter that says so',!N.by.Covers.trial&&N.by.Covers.story.some(x=>x.k==='film'&&/not changing/.test(x.t)));}
{const L=FR.lcSplit([{u:-1,hit:0,clv:-2},{u:0.91,hit:1,clv:1},{u:-1,hit:0,clv:-0.5},{u:0.91,hit:1,clv:0},{u:-1,hit:0,clv:null},{u:null,clv:-3}]);
  T('lcSplit: failed, passed, even, no close; the card with and without the check',L.fail.n===2&&L.fail.u===-2&&L.pass.n===1&&L.even.n===1&&L.none.n===1&&L.checked===4&&L.card===-1.18&&L.ifOn===0.82,JSON.stringify(L));}

/* ── on the page ── */
const NOW=Date.parse('2026-12-07T16:00:00Z'),D='2026-12-07';
const PAGE=[...LEDGER.map(x=>({...x,id:'p'+x.id})),
  call({d:D,v:'Judge',sp:'nba',m:'total',side:'over',g:'BOS@NYK',x:{__h:0.66,id:'live1'}}),            /* live: an NBA over today */
  call({d:'2026-12-05',v:'Judge',sp:'nba',m:'total',side:'over',g:'LAL@DEN',x:{__h:0.66,id:'live0'}}),     /* on the adoption day */
  call({d:D,v:'Judge',sp:'nhl',m:'spread',side:'home',line:-1.5,g:'DAL@CHI',x:{__h:0.66,id:'live2'}}),      /* today, not the leak */
  call({d:D,v:'Brain',sp:'nba',m:'total',side:'over',g:'MIA@ORL',x:{__h:0.66,id:'live3'}}),
  call({d:D,v:'Judge',sp:'nhl',m:'ml',side:'home',price:-120,g:'PIT@PHI',hit:true,clv:-2,x:{__h:0.66,id:'lc1'}}),   /* line check: failed, won */
  call({d:D,v:'Judge',sp:'nhl',m:'ml',side:'away',price:-115,g:'NJ@WSH',hit:false,clv:1.5,x:{__h:0.66,id:'lc2'}}),   /* passed, lost */
];
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
T('the page loads the Film Room right after the Retreat',/desk-retreat\.js\?v=[^"]+"><\/script>\n<script src="min\/desk-film\.js\?v=/.test(html));
html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){w.__CAP_FROM__=w.__CAP_FROM__||"2099-12-31";/* v3.5.73 · a card written before the three-a-day cap; runs under the rule it was written for */ 
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.voices',JSON.stringify(PAGE));}}).window;
setTimeout(async()=>{try{
  w.eval('coachConf=x=>x.__h!=null?x.__h:confOf(x)');
  T('wired once, and the version is 3.5.64 or later',w.eval('window.__FR_WIRED__')===1&&(()=>{const v=w.eval('DESK_VER').split('.').map(Number);return v[0]===3&&v[1]===5&&v[2]>=64;})(),w.eval('DESK_VER'));
  const off=k=>w.eval(`isOfficial(get(VOICES_KEY,[]).find(x=>x.id==='${k}'))`);
  T('before anything is adopted, today\'s NBA over is official as usual',off('live1')===true&&off('live2')===true);
  const S=await w.eval('frTick(true)');
  T('frTick: every character studied its film, the Judge\'s best version is on trial from today',!!S&&S.d===D&&!!S.by.Judge&&!!S.by.Judge.trial&&S.by.Judge.trial.since===D&&S.by.Judge.trial.fixes[0].label==='NBA overs',JSON.stringify(S&&S.by.Judge&&S.by.Judge.trial&&S.by.Judge.trial.fixes));
  T('…written to d4.film, and to the heal log',!!w.eval(`get(FR_KEY,null)`)&&/Film Room/.test(w.eval(`JSON.stringify(get(HEAL_KEY,[]))`)));
  T('…and a trial changes nothing live',off('live1')===true);
  /* adopt it by hand, as of Dec 5 */
  w.eval(`(()=>{const S=get(FR_KEY,null);S.by.Judge.adopted={fixes:S.by.Judge.trial.fixes,since:'2026-12-05',proof:{}};S.by.Judge.trial=null;S.by.Brain=S.by.Brain||{story:[],tried:{}};S.by.Brain.adopted={fixes:S.by.Judge.adopted.fixes,since:'2026-12-05'};set(FR_KEY,S);})()`);
  w.eval('try{if(typeof roClear==="function")roClear(FR_KEY);}catch(e){}');await new Promise(r=>setTimeout(r,60));
  const live1=w.eval(`frGate(get(VOICES_KEY,[]).find(x=>x.id==='live1'))`);
  T('the live gate: an adopted fix keeps today\'s NBA over off the card, and says why',/its film study \(NBA overs\)/.test(String(live1)),live1);
  T('…the official card agrees',w.eval(`(()=>{const x=get(VOICES_KEY,[]).find(x=>x.id==='live1');return frGate(x)?!isOfficial(x):false;})()`)===true);
  T('…records never move: a call on the adoption day is untouched',w.eval(`frGate(get(VOICES_KEY,[]).find(x=>x.id==='live0'))`)===null&&off('live0')===true);
  T('…a call outside the fix is untouched, and the Brain is never gated',off('live2')===true&&w.eval(`frGate(get(VOICES_KEY,[]).find(x=>x.id==='live3'))`)===null);
  w.eval(`window.__SL0=sigLaneOf;sigLaneOf=()=>({k:'nba|total|over',badge:'sniper'})`);
  T('…a Sniper lane is locked',w.eval(`frGate(get(VOICES_KEY,[]).find(x=>x.id==='live1'))`)===null);
  w.eval(`sigLaneOf=window.__SL0`);
  const P=w.eval(`retreatPub('Judge')`);
  T('the feed: the Cast card carries its film session and best version',!!P&&!!P.film&&P.film.lines.length>=2&&P.film.adopted&&P.film.adopted.fixes[0]==='NBA overs'&&/I watched every call/.test(P.film.lines[0]),JSON.stringify(P&&P.film).slice(0,300));
  T('the character page: the Film Room under the Retreat',/🎞 The Film Room/.test(w.eval(`retreatHtml('Judge')`))&&/Keeps costing me: NBA overs/.test(w.eval(`retreatHtml('Judge')`)));
  /* the Observatory */
  await w.eval('obsMeasure(true)');w.eval('obsOpen()');await new Promise(r=>setTimeout(r,300));
  const fc=w.document.getElementById('ob-film'),lc=w.document.getElementById('ob-line');
  T('Observatory: the Film Room card, the Judge walking its best version with its fix and tier',!!fc&&/Walks its best version since Dec 5/.test(fc.textContent)&&/NBA overs/.test(fc.textContent)&&/strong lead|proven/.test(fc.textContent),fc&&fc.textContent.slice(0,400));
  T('…its film session in its own words, folded',!!fc.querySelector('details.obIn')&&/I watched every call I've made/.test(fc.querySelector('.obFilm').textContent));
  T('…today\'s NBA over named as kept off the card',/kept off the card/.test(fc.querySelector('.obToday').textContent),fc.querySelector('.obToday').textContent);
  const M=w.eval('OBS.memo');
  T('Observatory: the line check counts today\'s official picks with a close (one failed, one passed)',M&&M.line&&M.line.from===D&&M.line.fail.n===1&&M.line.fail.w===1&&M.line.pass.n===1&&M.line.pass.l===1,JSON.stringify(M&&M.line&&{f:M.line.fail,p:M.line.pass}));
  T('…⚪ too early, and it says nothing on the card changes',!!lc&&/Too early to tell/i.test(lc.querySelector('.obSt').textContent)&&/Nothing on the card changes/.test(lc.textContent));
  T('the panel lights the Film Room and the Line Check',!!w.document.querySelector(".obPanel .obLamp[onclick*=\"'film'\"]")&&!!w.document.querySelector(".obPanel .obLamp[onclick*=\"'line'\"]"));
}catch(err){T('no crash',false,err.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);},3500);
