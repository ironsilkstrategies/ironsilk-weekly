/* machine v3.5.67 · THE MEMORY. Dec 7, Chris: "treat them as individuals who lose and win and remember!!! And how they lose and how
   stupid they look when they have a bad read…" and "Do a deeper dive… capitalize in the best ways you can figure out… that can breed
   success". This checks how a read looks from its final, the walk (beliefs only from earlier days; the team belief is the one in the
   number; the lane belief stays out; totals ride in the shadows), the score and its z, the gates, the trial scored as if live (adopt,
   restart, revert), the standing, the bite test (benching only takes calls off the card while benched lanes do worse), the hallway
   (habits against the cast, labels with records and reads, moments, its own words), and, on the page: memory goes in between a
   character's own read and the standard, changes nothing on trial, nudges only calls after adoption on teams it has backed in sports
   that are on, keeps the standard's last word, benches only when it bites (never a Sniper lane), the character page, the feed, and the
   Observatory's card. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);
const M=require(path.join(W,'desk-mem.js'));
const day=(d0,n)=>{const x=new Date(d0+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
let id=0;const row=o=>({id:'r'+(++id),v:o.v||'Judge',sp:o.sp||'nba',d:o.d,m:o.m||'ml',side:o.side||'away',line:o.line!=null?o.line:(o.m==='spread'?-3.5:o.m==='total'?220.5:null),
  price:o.price!=null?o.price:-110,p0:o.p0!=null?o.p0:0.55,pm:o.pm,hit:o.hit===undefined?null:o.hit,push:false,u:o.hit==null?null:o.hit?0.91:-1,game:o.g||'BOS@NYK',fa:o.fa,fh:o.fh,pick:o.pick||'x',...(o.x||{})});

/* ── how a read looks from its final ── */
T('memLane / memTeam: lane by side, the team a side backs (none for a total)',M.memLane({sp:'nba',m:'spread',side:'home',line:-3.5})==='nba|spread|fav'&&M.memLane({sp:'nhl',m:'ml',side:'away',price:150})==='nhl|ml|dog'&&M.memLane({sp:'nba',m:'total',side:'under'})==='nba|total|under'
  &&M.memTeam({m:'ml',side:'away',game:'BOS@NYK'})==='BOS'&&M.memTeam({m:'spread',side:'home',game:'BOS@NYK'})==='NYK'&&M.memTeam({m:'total',side:'over',game:'BOS@NYK'})===null);
{const sp=(fa,fh,p0,hit)=>M.memRead({sp:'nba',m:'spread',side:'home',line:-3.5,fa,fh,p0,hit});
  T('memRead: called it, won, won ugly, bad beat, lost, embarrassing at 55%+, bad read under it',sp(100,130,0.6,true).k==='called'&&sp(100,120,0.6,true).k==='won'&&sp(100,105,0.6,true).k==='ugly'&&sp(100,103,0.6,false).k==='beat'
    &&sp(100,98,0.6,false).k==='lost'&&sp(100,80,0.6,false).k==='emb'&&sp(100,80,0.5,false).k==='bad',JSON.stringify([sp(100,130,0.6,true),sp(100,98,0.6,false),sp(100,80,0.5,false)]));
  T('memRead: a miss by a mile at a big number stings more than a close one; a win never stings',sp(100,80,0.7,false).sting>sp(100,103,0.7,false).sting&&sp(100,130,0.6,true).sting===0);
  T('memMargin: totals by the line, spreads by the line, moneylines by the score',M.memMargin({m:'total',side:'under',line:220.5,fa:100,fh:110})===10.5&&M.memMargin({m:'spread',side:'away',line:4.5,fa:100,fh:103})===1.5&&M.memMargin({m:'ml',side:'home',fa:3,fh:2})===-1);}

/* ── the walk ── */
const L1=[];for(let i=0;i<30;i++)for(let j=0;j<2;j++)L1.push(row({d:day('2026-11-01',i),hit:(i*2+j)%5!==0}));   /* 60 BOS moneylines, 48–12 on a 55% read */
{const Wk=M.memWalk([...L1,row({d:'2026-12-01',x:{id:'t1'}}),row({d:'2026-12-01',hit:true,x:{id:'t2'}})]);const a=Wk.rows.find(r=>r.id==='t1'),b=Wk.rows.find(r=>r.id==='t2');
  const s=Wk.team.get('Judge|BOS|ml');
  T('walk: its record on BOS moneylines (48–12 on a 55% read) moves its read up, shrunk toward nothing until 30 calls (0.45 × r/(n+30))',!!s&&s.n===61&&Math.abs(a.bt-15/90)<1e-3&&Math.abs(a.dl-0.075)<1e-3&&Math.abs(a.pm-0.625)<1e-3,JSON.stringify({a,s}));
  T('walk: a day\'s own result never reaches that day\'s numbers',a.bt===b.bt&&a.dl===b.dl);
  const U=M.memWalk([...L1,row({d:'2026-12-01',x:{id:'t1'}})],{until:'2026-11-15'});const u=U.rows.find(r=>r.id==='t1');
  const w28=L1.slice(0,28).filter(r=>r.hit).length;
  T('walk: until keeps every result from that day on out (the machine walks to today)',U.team.get('Judge|BOS|ml').n===28&&Math.abs(u.bt-(w28-28*0.55)/58)<1e-3,JSON.stringify({n:U.team.get('Judge|BOS|ml').n,bt:u.bt,w28}));}
{const L2=[];for(let i=0;i<60;i++)L2.push(row({v:'Power',d:day('2026-10-20',i%40),m:'total',side:'over',g:'A'+i+'@B'+i,hit:false,p0:0.6}));
  const Wk=M.memWalk([...L2,row({v:'Power',d:'2026-12-01',m:'total',side:'over',g:'C@D',x:{id:'o1'}})]);const o=Wk.rows.find(r=>r.id==='o1');
  T('walk: a lane it keeps losing in doesn\'t touch its number (the Coach and the weather already set lanes); a total has no team belief',o.dl===0&&o.pm===o.p0&&Wk.lane.get('Power|nba|total|over').n===60,JSON.stringify(o));
  const Wl=M.memWalk([...L2,row({v:'Power',d:'2026-12-01',m:'total',side:'over',g:'C@D',x:{id:'o1'}})],{b:{lane:0.42}});
  T('walk: (the lane belief is still there to study: weight it and it moves)',Wl.rows.find(r=>r.id==='o1').dl<-0.05);}
{const L3=[];for(let i=0;i<20;i++)L3.push(row({v:'Brain',d:day('2026-11-01',i),m:'total',side:'under',g:'X'+i+'@DEN',hit:i%10<2,p0:0.55}));
  const Wk=M.memWalk([...L3,row({v:'Brain',d:'2026-12-01',m:'total',side:'under',g:'LAL@DEN',x:{id:'u1'}})]);const u=Wk.rows.find(r=>r.id==='u1');
  T('walk: totals by team ride in the shadows (unders in DEN games, 4–16: a nudge it would give, never used)',u.dl===0&&u.dt<0&&Wk.tot.get('Brain|DEN|under').n===20&&Wk.tot.get('Brain|X3|under').n===1,JSON.stringify(u));}

/* ── the score, the gates, the trial ── */
const synth=(d0,days,per,hitRate,o)=>{const R=[];o=o||{};for(let i=0;i<days;i++)for(let j=0;j<per;j++){const k=i*per+j;R.push({id:'s'+(++id),v:'Judge',sp:o.sp||'nba',d:day(d0,i),m:'ml',side:'away',p0:0.5,pm:o.pm!=null?o.pm:0.55,hit:(k%100)<hitRate*100,push:false,u:0});}return R;};
{const R=synth('2026-11-01',10,30,0.6);const S=M.memScore(R);
  T('memScore: memory\'s read closer to what happened → points of Brier better, with its z',S.all.n===300&&Math.abs(S.all.gain-0.0075)<1e-4&&S.all.z>2,JSON.stringify(S.all));
  T('memScore: calls it doesn\'t count change nothing',M.memScore(R,null,null,()=>false).all.gain===0);
  const G=M.memGates([...R,...synth('2026-11-01',10,30,0.4,{sp:'nhl'}),...synth('2026-11-01',3,30,0.6,{sp:'ncaab'})],'2026-11-12');
  T('memGates: a sport is on while memory\'s read is ahead there over 30 days (150+ calls); behind or thin, off',G.nba.on&&!G.nhl.on&&!G.ncaab.on&&G.ncaab.n===90,JSON.stringify(G));}
{const R=[...synth('2026-10-20',45,300,0.6)];
  let T1=M.memTrialStep(null,R,'2026-11-10');T('trial: starts in the shadows the first day',T1.st==='trial'&&T1.since==='2026-11-10');
  T1=M.memTrialStep(T1,R,'2026-11-23');T('trial: 13 days in, still a trial however good it looks',T1.st==='trial'&&T1.fw.n===3900&&T1.fw.z>2,JSON.stringify(T1.fw));
  T1=M.memTrialStep(T1,R,'2026-11-24');T('trial: takes over at 14 days, 3,000+ calls, ahead beyond luck (z ≥ 2)',T1.st==='adopted'&&T1.adopted==='2026-11-24'&&/14 days/.test(T1.why),JSON.stringify(T1));
  const bad=[...synth('2026-10-20',20,300,0.6),...synth('2026-11-09',40,300,0.4)];const T2=M.memTrialStep(T1,bad,'2026-12-15');
  T('trial: an adopted read goes back to the shadows when its last 30 days read worse beyond luck',T2.st==='trial'&&!T2.adopted&&T2.since==='2026-12-15'&&T2.live.z<=-2,JSON.stringify(T2));
  const T3=M.memTrialStep({st:'trial',since:'2026-11-10'},[...synth('2026-10-20',20,300,0.6),...synth('2026-11-09',20,300,0.4)],'2026-11-25');
  T('trial: worse beyond luck on trial → it starts over',T3.st==='trial'&&T3.since==='2026-11-25'&&T3.restarts===1,JSON.stringify(T3));
  const thin=synth('2026-11-10',11,10,0.6,{sp:'nfl'});
  T('trial: scored as if live, a sport whose gate was off (too thin) counts nothing, however good',M.memScore(thin).all.gain>0&&M.memTrialScore(thin,'2026-11-10','2026-11-20').gain===0&&M.memTrialScore(thin,'2026-11-10','2026-11-20').n===110);}

/* ── the standing, the bite ── */
{const lane=(n,hr,d0,o)=>{o=o||{};const per=o.per||2,p0=o.p0!=null?o.p0:0.62;const R=[];for(let i=0;i<n;i++)R.push({id:'l'+(++id),v:'Judge',sp:'nba',d:day(d0,Math.floor(i/per)),m:'total',side:'over',p0,hit:(i%20)<hr*20,push:false,u:(i%20)<hr*20?0.91:-1,lk:'nba|total|over'});return R;};
  const S=M.memStanding(lane(60,0.5,'2026-11-07'),'Judge','2026-12-07',null);
  T('standing: 60 calls read 12 points higher than they hit → benched, since today',S['nba|total|over'].st==='benched'&&S['nba|total|over'].gap===0.12&&S['nba|total|over'].since==='2026-12-07'&&S['nba|total|over'].n===60,JSON.stringify(S));
  T('standing: 4–6 points high is on notice; under 4 says nothing',M.memStanding(lane(60,0.5,'2026-11-07',{p0:0.55}),'Judge','2026-12-07',null)['nba|total|over'].st==='notice'&&!M.memStanding(lane(60,0.5,'2026-11-07',{p0:0.53}),'Judge','2026-12-07',null)['nba|total|over']);
  T('standing: 39 calls is too few to bench anyone',!M.memStanding(lane(39,0.3,'2026-11-10'),'Judge','2026-12-07',null)['nba|total|over']);
  const prev={'nba|total|over':{st:'benched',since:'2026-11-20'}};const back=[...lane(60,0.4,'2026-10-20'),...lane(12,0.6,'2026-11-25')];
  const B=M.memStanding(back,'Judge','2026-12-07',prev);T('standing: benched, then two weeks within 3 points of its read → back',B['nba|total|over'].st==='back'&&B['nba|total|over'].rn===12,JSON.stringify(B));
  const still=M.memStanding(lane(60,0.5,'2026-11-07'),'Judge','2026-12-07',{'nba|total|over':{st:'benched',since:'2026-11-20'}});T('standing: a bench keeps the day it started',still['nba|total|over'].since==='2026-11-20');
  /* the bite: every call of the last 14 days by its lane's standing on the day it was made */
  const before=lane(50,0.4,'2026-10-20');const inWin=lane(42,0,'2026-11-24',{per:3});const rest=[];for(let i=0;i<200;i++)rest.push({id:'q'+(++id),v:'Power',sp:'nhl',d:day('2026-11-24',i%14),m:'ml',side:'home',p0:0.55,hit:i%2===0,push:false,u:i%2===0?0.91:-1,lk:'nhl|ml|fav'});
  const Bt=M.memBiteTest([...before,...inWin,...rest],'2026-12-08');
  T('bite: benched lanes doing 5+ points worse than the rest over 14 days (30+ calls) → benching bites',Bt.bite&&Bt.n===42&&Bt.roi===-1&&Bt.rn===200,JSON.stringify(Bt));
  const even=lane(42,0.5,'2026-11-24',{per:3});const Bt2=M.memBiteTest([...before,...even,...rest],'2026-12-08');
  T('bite: benched lanes running like everyone else → it shows, no bite',!Bt2.bite&&Bt2.n===42,JSON.stringify(Bt2));
  T('bite: a lane benched only later isn\'t counted as benched before it was',M.memBiteTest([...lane(30,0,'2026-11-24'),...rest],'2026-12-08').n===0);}

/* ── the hallway ── */
{const A=[];for(let i=0;i<40;i++)A.push({v:'Brain',d:day('2026-11-20',i%14),m:'total',side:i%5===0?'over':'under',sp:'nba'});
  T('habits: 80% unders stands out against a cast at 42%',M.memHabits(A,'Brain','2026-12-07',{tn:500,un:0.42,mn:0,sn:0}).some(h=>h.k==='unders'&&/80% of its totals; the cast 42%/.test(h.t)));
  T('habits: …and says nothing when the cast lives there too (75%)',!M.memHabits(A,'Brain','2026-12-07',{tn:500,un:0.75,mn:0,sn:0}).length);}
{const L=[];for(let i=0;i<14;i++)L.push(row({d:day('2026-11-01',i),hit:i!==3}));for(let i=0;i<14;i++)L.push(row({d:day('2026-11-01',i),m:'total',side:'under',g:'X'+i+'@DEN',p0:0.5,hit:i%7>=2}));
  for(let i=0;i<50;i++)L.push(row({d:day('2026-10-01',i%40),m:'spread',side:'away',line:4.5,g:'Y'+i+'@Z'+i,p0:0.5,hit:i%10<7}));
  const E=M.memEarned(M.memWalk(L),'Judge');
  T('earned: a team, with its record and its read',E.some(e=>e.k==='team'&&e.t==='Owns BOS moneylines (13–1, read at 55%)'),JSON.stringify(E.map(e=>e.t)));
  T('earned: unders in a team\'s games',E.some(e=>e.k==='tot'&&e.t==='Reads unders in DEN games (10–4, read at 50%)'),JSON.stringify(E.map(e=>e.t)));
  T('earned: a lane, read against hit',E.some(e=>e.k==='lane'&&e.t==='Sharp on NBA spread dogs (35–15: read at 50%, hit 70%)'),JSON.stringify(E.map(e=>e.t)));
  const Lb=L.map(r=>r.m==='ml'?{...r,hit:!r.hit}:r);T('earned: …and what it can\'t shake',M.memEarned(M.memWalk(Lb),'Judge').some(e=>e.t==='Can\'t read BOS moneylines (1–13, read at 55%)'));}
{const A=[{id:'m1',v:'Judge',sp:'nba',d:'2026-12-05',m:'spread',side:'home',line:-3.5,p0:0.62,hit:false,fa:100,fh:80,game:'BOS@NYK',pick:'NYK -3.5',lk:'nba|spread|fav'},
    {id:'m2',v:'Judge',sp:'nba',d:'2026-12-05',m:'spread',side:'home',line:-3.5,p0:0.62,hit:false,fa:100,fh:101,game:'A@B',pick:'B -3.5',lk:'nba|spread|fav'},
    ...[3,4,5].map(k=>({id:'m'+k,v:'Judge',sp:'nba',d:'2026-12-05',m:'spread',side:'home',line:-3.5,p0:0.55,hit:false,fa:100,fh:99,game:'C'+k+'@D'+k,pick:'x',lk:'nba|spread|fav'})),
    {id:'m6',v:'Judge',sp:'nba',d:'2026-12-05',m:'spread',side:'home',line:-3.5,p0:0.55,hit:true,fa:100,fh:130,game:'E@F',pick:'F -3.5',lk:'nba|spread|fav'}];
  const Mo=M.memMoments(A,'Judge','2026-12-07');
  T('moments: its worst read of the week first (a 23.5-point miss at 62%), with the call\'s id',Mo.reads[0].id==='m1'&&Mo.reads[0].k==='emb'&&Mo.reads[0].mg===-23.5&&Mo.reads[0].pick==='NYK -3.5',JSON.stringify(Mo.reads[0]));
  T('moments: a bad night (1–5 on one lane in a day), and the week\'s tally',Mo.nights.length===1&&Mo.nights[0].t==='1–5 on NBA spread favorites, Dec 5'&&Mo.tally.emb===1&&Mo.tally.called===1&&Mo.n===6,JSON.stringify(Mo));}
{const rep={n:1234,moments:{n:5,tally:{called:1,won:2,beat:1,bad:1},reads:[{k:'bad',pick:'Under 38',p:0.43,fa:38,fh:39,mg:-39,game:'PHI@ARI'}],nights:[{t:'1–5 on NBA unders, Dec 3'}]},
    standing:{'nba|total|under':{st:'benched',n:62,gap:0.063},'nhl|spread|fav':{st:'notice',n:95,gap:0.05}},earned:[{k:'team',b:0.2,t:'Owns BOS moneylines (13–1, read at 55%)'},{k:'team',b:-0.15,t:'Can\'t read WSH spreads (4–12, read at 51%)'}],
    heirs:[{t:'The Grinder is coming for its seat on NBA unders (30–10, +8.0u against its 20–30, −9.0u)'}],habits:[{t:'Lives on unders (71% of its totals; the cast 42%)'}]};
  const Wd=M.memWords(rep,{});const J=Wd.join(' | ');
  T('words: what it remembers, in counts that read right (1 call, 1 read, 1 bad beat)',Wd[0]==='I remember 1,234 of my calls, every one with its final. Last week I went 3–2: 1 call I nailed by a mile, 1 read I missed by a mile, 1 bad beat.',Wd[0]);
  T('words: earned and what follows it; "my % carries it" only when its read is live',/What I've earned: BOS moneylines \(13–1, read at 55%\)\./.test(J)&&/What follows me around: WSH spreads \(4–12, read at 51%\)\.( \||$)/.test(J)&&/My % carries it/.test(M.memWords(rep,{live:true}).join(' ')),J);
  T('words: everybody saw it, with the final by team',/Everybody saw it: Under 38 at 43%\. Final: PHI 38, ARI 39\. Missed by 39\. Bad read\./.test(J),J);
  T('words: benched, and only when benching bites does it say its calls stay off the card',/Benched on NBA unders: I read them 6 points higher than they hit \(62 calls\)\.( \||$)/.test(J)&&/stay off the official card/.test(M.memWords(rep,{bite:true}).join(' '))&&!/stay off/.test(J),J);
  T('words: the heir and the habit in its own voice',/coming for my seat on NBA unders \(30–10, \+8\.0u against my 20–30/.test(J)&&/What they say about me: lives on unders \(71% of my totals; the cast 42%\)/.test(J),J);}
{const L=[...L1];const st=M.memStudy(L,'2026-12-01',{});const S=M.memStep(null,st,'2026-12-01');
  T('memStudy + memStep: a day\'s state (v2): reputations with words, the gates, the trial from today, the bite, totals in the shadows',S.v===2&&S.by.Judge&&S.by.Judge.words.length>0&&S.trial.st==='trial'&&S.trial.since==='2026-12-01'&&S.bite&&S.bite.on===false&&S.tot&&S.gates,JSON.stringify(S).slice(0,300));
  const S2=M.memStep(S,{...st,bite:{n:40,roi:-0.2,rest:-0.05,rn:300,bite:true}},'2026-12-02');const S3=M.memStep(S2,{...st,bite:{n:40,roi:-0.2,rest:-0.05,rn:300,bite:true}},'2026-12-03');
  T('memStep: the bite keeps the day it started; memBites counts only calls after it',S3.bite.on&&S3.bite.since==='2026-12-02'&&!M.memBites(S3,'2026-12-02')&&M.memBites(S3,'2026-12-03'),JSON.stringify(S3.bite));}

/* ── on the page ── */
const NOW=Date.parse('2026-12-07T16:00:00Z'),D='2026-12-07';
const call=o=>({id:o.id||('c'+(++id)),voice:o.v||'Judge',sp:o.sp||'nba',date:o.d,game:o.g||'BOS@NYK',market:o.m||'ml',side:o.side||'away',line:o.line!=null?o.line:(o.m==='total'?220.5:null),price:o.price!=null?o.price:-110,
  pick:o.pick||'BOS ML',cf:o.r!=null?o.r:0.55,graded:o.hit!=null,hit:o.hit,units:o.hit==null?undefined:o.hit?0.91:-1,__r:o.r!=null?o.r:0.55,__cap:o.cap});
const PAGE=[];
for(let i=0;i<30;i++)for(let j=0;j<2;j++)PAGE.push(call({d:day('2026-11-07',i),g:'BOS@N'+i+'x'+j,hit:(i*2+j)%5!==0}));                                   /* BOS moneylines: 48–12 on a 55% read */
for(let i=0;i<50;i++)PAGE.push(call({d:day('2026-11-10',Math.floor(i/2)),m:'total',side:'over',g:'T'+(i%9)+'@U'+(i%9),pick:'Over',r:0.62,hit:i%5<2}));   /* NBA overs: 20–30 on a 62% read */
for(let i=0;i<50;i++)PAGE.push(call({d:day('2026-11-07',Math.floor(i/2)),g:'K'+(i%5)+'@J'+(i%5),pick:'K ML',r:0.5,hit:i%2===0}));                    /* moneylines around even */
for(let i=0;i<15;i++)PAGE.push(call({d:day('2026-11-08',i),sp:'nfl',g:'BUF@NE',pick:'BUF ML',hit:true}));                                  /* the NFL: thin, so its gate is off */
PAGE.push(call({id:'live1',d:D,r:0.60}),call({id:'live0',d:'2026-12-05',g:'BOS@LAC',r:0.60}),call({id:'live2',d:D,m:'total',side:'over',g:'T1@U1',pick:'Over',r:0.66}),
  call({id:'live3',d:D,sp:'nfl',g:'BUF@NE',pick:'BUF ML',r:0.60}),call({id:'live4',d:D,g:'BOS@MIA',r:0.60,cap:0.58}),call({id:'past1',d:'2026-12-06',g:'BOS@P1',r:0.55,hit:true}));
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
T('the page loads the Memory right after the Film Room',/desk-film\.js\?v=[^"]+"><\/script>\n<script src="min\/desk-mem\.js\?v=/.test(html));
html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){w.__CAP_FROM__=w.__CAP_FROM__||"2099-12-31";/* v3.5.73 · a card written before the three-a-day cap; runs under the rule it was written for */ 
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.voices',JSON.stringify(PAGE));}}).window;
setTimeout(async()=>{try{
  T('wired once, and the version is 3.5.67 or later',w.eval('window.__MEM_WIRED__')===1&&(()=>{const v=w.eval('DESK_VER').split('.').map(Number);return v[0]===3&&v[1]===5&&v[2]>=67;})(),w.eval('DESK_VER'));
  T('memory sits between a character\'s own read and the standard (the womb\'s hand holds memory, the standard wraps both)',w.eval('!!MEM_RAW')&&w.eval('String(WB_CC0).includes("memLive")')&&w.eval('String(coachConf).includes("wbLegCap")||(/voice===.Lab./.test(String(coachConf))&&String(coachConf).includes("CC1.apply"))'));   /* v3.5.70 · the Lab's own calls step around both (their number is their record); everyone else's go through */
  /* a planted read and a planted standard, through the same hands */
  w.eval(`MEM_RAW=x=>x.__r!=null?x.__r:0.55;WB_CC0=memNudge(MEM_RAW);wbLegCap=(x,c)=>c==null?c:(x.__cap!=null?Math.min(c,x.__cap):c);WB_LEGM=WB_LEGM||{};`);
  const X=k=>`get(VOICES_KEY,[]).find(x=>x.id==='${k}')`;const cc=k=>w.eval(`coachConf(${X(k)})`);const off=k=>w.eval(`isOfficial(${X(k)})`);
  T('before it runs: the card reads the plain number (BOS at 60% stays under the 62% bar)',cc('live1')===0.6&&off('live1')===false&&off('live2')===true);
  const S=await w.eval('memTick(true)');
  T('memTick: every character remembered; the read on trial from today; the NBA on, the thin NFL off; no bite',!!S&&S.v===2&&S.d===D&&S.trial.st==='trial'&&S.trial.since===D&&S.gates.nba&&S.gates.nba.on&&!(S.gates.nfl&&S.gates.nfl.on)&&S.bite&&!S.bite.on,JSON.stringify(S&&{t:S.trial,g:S.gates,b:S.bite}));
  T('…the Judge is benched on NBA overs (read 22 points higher than they hit), and it\'s written to d4.mem and the heal log',S.by.Judge.standing['nba|total|over'].st==='benched'&&!!w.eval('get(MEM_KEY,null)')&&/Memory/.test(w.eval(`JSON.stringify(get(HEAL_KEY,[]))`)),JSON.stringify(S.by.Judge.standing));
  T('…its hallway: owns BOS moneylines, in its own words',S.by.Judge.earned.some(e=>/^Owns BOS moneylines \(4[0-9]–1[0-9], read at 55%\)$/.test(e.t))&&S.by.Judge.words.some(t=>/^What I've earned: .*BOS moneylines \(49–12, read at 55%\)/.test(t)),JSON.stringify(S.by.Judge.earned.map(e=>e.t)));
  T('on trial nothing moves: the plain number, the same card, and nobody benched off it',cc('live1')===0.6&&off('live1')===false&&off('live2')===true);
  /* adopt it by hand, as of Dec 5 */
  w.eval(`(()=>{const S=get(MEM_KEY,null);S.trial={st:'adopted',since:'2026-11-20',adopted:'2026-12-05',fw:{n:4000,gain:0.0003,z:2.5}};set(MEM_KEY,S);})()`);
  const memo=w.eval('memBeliefsSync()');const bt=w.eval(`MEM_MEMO.byId.get('live1').bt`);
  T('adopted: BOS at 60% carries its record (+0.45 × its BOS belief) and clears the bar',Math.abs(cc('live1')-(0.6+0.45*bt))<1e-6&&bt>0.1&&off('live1')===true,JSON.stringify({c:cc('live1'),bt}));
  T('…records never move: a call on the adoption day keeps its number',cc('live0')===0.6);
  T('…a total keeps its number (totals by team stay in the shadows)',cc('live2')===0.66);
  T('…a sport whose gate is off keeps its number, team history or not',cc('live3')===0.6&&w.eval(`!!MEM_MEMO.W.team.get('Judge|BUF|ml')`));
  T('…the standard keeps the last word (capped at 58%)',cc('live4')===0.58);
  const p1=w.eval(`MEM_MEMO.byId.get('past1')`);T('…a call from yesterday reads its beliefs as of its own day, never its own result',p1&&p1.d==='2026-12-06'&&Math.abs(cc('past1')-Math.min(0.98,0.55+Math.max(-0.08,Math.min(0.08,0.45*p1.bt))))<1e-6,JSON.stringify({c:cc('past1'),p1}));
  /* benching: on the record, off the card only when it bites */
  T('bench without a bite: the benched lane\'s call is still official',off('live2')===true&&w.eval(`memBench(${X('live2')})`)===null);
  w.eval(`(()=>{const S=get(MEM_KEY,null);S.bite={on:true,since:'2026-12-05',n:40,roi:-0.2,rest:-0.05,rn:300};S.by.Judge.standing['nba|total|over'].since='2026-12-05';set(MEM_KEY,S);})()`);
  T('bench with a bite: off the card, and it says why',off('live2')===false&&/benched on NBA overs: it reads them 22 points higher than they hit/.test(String(w.eval(`memBench(${X('live2')})`))),w.eval(`memBench(${X('live2')})`));
  w.eval(`window.__SL0=sigLaneOf;sigLaneOf=()=>({k:'nba|total|over',badge:'sniper'})`);T('…a Sniper lane is never benched',off('live2')===true);w.eval(`sigLaneOf=window.__SL0`);
  T('…a lane benched only today touches nothing before tomorrow',(()=>{w.eval(`(()=>{const S=get(MEM_KEY,null);S.by.Judge.standing['nba|total|over'].since='${D}';set(MEM_KEY,S);})()`);return off('live2')===true;})());
  const P=w.eval(`retreatPub('Judge')`);
  T('the feed: the Cast card carries the Memory (its words, what it\'s earned, its benches)',!!P&&!!P.mem&&P.mem.words.length>0&&P.mem.benched.includes('NBA overs')&&P.mem.live===true&&P.mem.bite===true,JSON.stringify(P&&P.mem).slice(0,300));
  T('the character page: the Memory under the Retreat',/🧠 The Memory/.test(w.eval(`retreatHtml('Judge')`)));
  /* the Observatory */
  await w.eval('obsMeasure(true)');w.eval('obsOpen()');await new Promise(r=>setTimeout(r,300));
  const mc=w.document.getElementById('ob-memory');
  T('Observatory: the Memory card, live since Dec 5, with the gates and the bite',!!mc&&/Live/.test(mc.querySelector('.obStats').textContent)&&/since Dec 5/.test(mc.textContent)&&/NBA on/.test(mc.textContent)&&/Benching bites/.test(mc.textContent),mc&&mc.textContent.slice(0,500));
  T('…the Judge\'s row: benched on NBA overs, what it owns, its own words folded',/Benched: NBA overs/.test(mc.textContent)&&/Owns BOS moneylines/.test(mc.textContent)&&!!mc.querySelector('details.obIn'));
  T('…today\'s biggest moves on the numbers the card shows (BOS up, with its record)',/BOS ML/.test(mc.querySelector('.obToday')?mc.querySelector('.obToday').textContent:'')&&/on BOS moneylines, read at 55%/.test(mc.textContent),mc.querySelector('.obToday')&&mc.querySelector('.obToday').textContent);
  T('…the light: live → 🟢',w.eval('obsCollect().L.memory.c')==='g',w.eval('JSON.stringify(obsCollect().L.memory)'));
  T('the panel lights the Memory',!!w.document.querySelector(".obPanel .obLamp[onclick*=\"'memory'\"]"));
}catch(err){T('no crash',false,err.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);},3500);
