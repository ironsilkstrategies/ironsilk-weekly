/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   machine v3.5.67 · THE MEMORY. Dec 7, Chris (9:07 PM): "after the underway thru the seasons a character has an eye for what's going on…
   got to create the ideology by now…. And deal with the consequences if it doesn't learn from its mistakes!! … treat them as individuals
   who lose and win and remember!!! And how they lose and how stupid they look when they have a bad read… think of how high school stigma
   happens for students across the nation… specifics to some places.. general in a lot more". 9:16 PM: "Do a deeper dive but its already
   a great idea just capitalize in the best ways you can figure out how that make sense that can breed success".

   THE DEEP DIVE (Dec 7 sync: 18,794 graded calls with their finals; every pattern checked on the days after it, never the days it came from):
     · How a call went says nothing about the lane's next day: after an embarrassing loss the lane went −1.8% a call the next day it
       played (162), after a bad beat −5.8%, after a call it nailed by a mile −9.9%; the cast's average −6.0%. A bad read is a moment the
       room remembers, not a reason to bench anyone.
     · Hot and cold streaks turn around: a character-lane's coldest fifth over 14 days went −0.5% the next week, its hottest fifth −7.2%.
       Nothing here benches on a streak.
     · Badges won on past units don't carry: lanes went −4.2% a call after earning Sniper (369 calls), about the cast's −4.8%.
     · What carries is its history with a team. Measured against its own read (the number before the standard), a character's record on
       the team it backs splits its next calls on that team: the worst fifth hit 53% on a 54% read (−13.1% a call), the best fifth 69% on
       a 56% read (+10.2%). Built into its read (0.45 × that record, shrunk toward nothing until 30 calls pile up): 2.2 points of Brier
       better on Nov 10–23 and again on Nov 24–Dec 7 (11,243 calls; NHL and NBA the most, the NFL and college football worse, so a sport
       only uses it while it's beating the plain read there over the last 30 days).
     · What doesn't: its record in a lane (sport · bet type · side). The Coach's clipboard and the weather already set every lane, so a
       lane belief counted it twice and read worse (−3.1 points, Nov 24–Dec 7). Totals by team helped one week and hurt the other: the
       hallway shows them, the % leaves them alone.
     · A first cut measured against the published number looked 7.5 points better: that was memory learning to undo the standard's
       margin (the standard keeps a number under what its record proves, so everyone "hits more than it claims"). So memory reads the
       number before the standard and goes in before it: the standard keeps the last word.
     · Benching on overclaiming (6+ points over 40+ calls) doesn't pay right now: at the time of each call those lanes went −5.8% against
       −5.3% for the rest (1,074 calls). So a bench is public (the hallway knows), and it takes calls off the card only while benched
       lanes are doing 5+ points worse than the rest over the last 14 days (30+ calls).

   WHAT IT IS, per character:
     · MEMORY: every graded call with its final and how the read looked: called it (won by a mile), won, won ugly, bad beat, lost, bad
       read, embarrassing (lost by a mile at 55%+), each miss measured in that sport's own spread of finals.
     · BELIEFS: its record on every team it backs (moneylines and spreads) against its own read, shrunk until 30 calls pile up.
       Its read = the honest read + 0.45 × that belief, never more than 8 points either way; then the standard.
     · REPUTATION, the hallway: what it's known for (habits that stand out from the rest of the cast: "lives on unders: 71% of its totals,
       the cast 42%"), what it's earned or can't shake (teams, overs/unders in a team's games, lanes: records and reads), its worst reads
       and bad nights, an heir coming for its seat.
     · THE STANDING, lane by lane: Starter; On notice (reads 4+ points higher than it hits over 40+ calls); Benched (6+); Back (two weeks
       within 3 points). It bites only on the evidence above. A cold streak alone never moves it; a Sniper lane is never benched.
     · THE TRIAL: memory's read rides in the shadows beside the honest one from the first run, scored as if it were live (a call only
       counts its nudge if its sport was on that day). It takes over once 14+ days and 3,000+ new graded calls say it's better beyond
       luck (z ≥ 2): calls dated after that day only, records never move. It goes back on its own if the last 30 days turn the same way.
   State: d4.mem (small: standings, labels, moments, the bite, the trial). Beliefs are rebuilt from the ledger in idle slices, never stored.
   Pure parts (mem*) take plain rows so Node can test them.
   ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
const MEM_KEY='d4.mem',MEM_B={team:0.45,lane:0},MEM_K={team:30,lane:40},MEM_CAP=0.08;
const MEM_LAB={team:10,teamN:12,teamB:0.10,lane:40,laneB:0.06};   /* (the hallway's labels: a record statement, shrunk less than the %) */
const MEM_TRIAL_DAYS=14,MEM_TRIAL_N=3000,MEM_Z=2,MEM_GATE_DAYS=30,MEM_GATE_N=150;
const MEM_LANE_N=40,MEM_NOTICE=0.04,MEM_BENCH=0.06,MEM_BACK=0.03,MEM_BACK_N=10,MEM_BACK_DAYS=14,MEM_WIN=60;
const MEM_BITE_DAYS=14,MEM_BITE_N=30,MEM_BITE_GAP=0.05;
const MEM_SD={'nba|ml':13.2,'nba|spread':12.8,'nba|total':18.1,'ncaab|ml':13.4,'ncaab|spread':11.6,'ncaab|total':16.1,'ncaaf|ml':17.2,'ncaaf|spread':15.7,'ncaaf|total':14.7,
  'nfl|ml':12.7,'nfl|spread':10.9,'nfl|total':13.9,'nhl|ml':2.5,'nhl|spread':2.5,'nhl|total':2.6,'mlb|ml':4.4,'mlb|spread':4.4,'mlb|total':4.5};
const MEM_SP={nba:'NBA',ncaab:'college hoops',ncaaf:'college football',nfl:'NFL',nhl:'NHL',mlb:'MLB',cfb:'college football'};
const MEM_MK={ml:'moneylines',spread:'spreads',total:'totals'};
const MEM_READ={called:'called it',won:'won',ugly:'won ugly',beat:'bad beat',lost:'lost',bad:'bad read',emb:'embarrassing'};
const memDay=d=>String(d||'').slice(0,10);
const memDays=(a,b)=>Math.round((Date.parse(memDay(b)+'T12:00:00Z')-Date.parse(memDay(a)+'T12:00:00Z'))/864e5);
const memShift=(d,n)=>{const x=new Date(memDay(d)+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const memShort=d=>{const x=new Date(memDay(d)+'T12:00:00Z');return isFinite(x)?x.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';};
const memR3=x=>x==null||!isFinite(+x)?null:+(+x).toFixed(3);
const memSgn=(x,dp)=>x==null||!isFinite(+x)?'—':(+x>0?'+':+x<0?'−':'')+Math.abs(+x).toFixed(dp==null?1:dp);
const memPct=p=>p==null||!isFinite(+p)?'—':Math.round(+p*100)+'%';
const memPl=(n,one,many)=>`${n} ${n===1?one:(many||one+'s')}`;
const memClamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ───────────────────────── pure parts ───────────────────────── */
/* a row: {id,v,kid,sp,d,m,side,line,price,p0,hit,push,u,game,fa,fh,pick} — p0 is its own read, before the standard */
function memLane(R){if(!R||!R.sp||!R.m)return null;let s;if(R.m==='total')s=R.side==='over'?'over':'under';else if(R.m==='spread')s=R.line!=null&&+R.line<0?'fav':'dog';else s=R.price!=null&&+R.price<0?'fav':'dog';return R.sp+'|'+R.m+'|'+s;}
function memTeam(R){if(!R||R.m==='total'||!R.game)return null;const g=String(R.game).split('@');if(g.length!==2)return null;return R.side==='away'?g[0]:R.side==='home'?g[1]:null;}
const memGameTeams=R=>{const g=String(R&&R.game||'').split('@');return g.length===2&&g[0]&&g[1]?g:null;};
/* how the read looked from the final: the miss (+ won by, − lost by) in that sport's own spread of finals */
function memMargin(R){if(!R||R.fa==null||R.fh==null)return null;const a=+R.fa,h=+R.fh;if(!isFinite(a)||!isFinite(h))return null;
  if(R.m==='total')return R.line==null?null:(a+h-R.line)*(R.side==='over'?1:-1);
  const ps=R.side==='away'?a:h,os=R.side==='away'?h:a;if(R.m==='spread')return R.line==null?null:ps-os+(+R.line);return ps-os;}
function memRead(R){const mg=memMargin(R);if(mg==null||R.hit==null||R.push)return null;const sd=MEM_SD[R.sp+'|'+R.m]||10,z=mg/sd,p=R.p0!=null?+R.p0:0.5;
  const won=!!R.hit,k=won?(z>=1.5?'called':z<0.25?'ugly':'won'):(z>-0.3?'beat':z<=-1.5?(p>=0.55?'emb':'bad'):'lost');
  /* how much it should have stung: the surprise of that result under its own read, more when it lost big */
  const sting=won?0:+(-Math.log(Math.max(0.03,1-memClamp(p,0.03,0.97)))*(1+Math.max(0,-z))).toFixed(3);
  return{k,z:+z.toFixed(2),mg:+(+mg).toFixed(1),sting};}
/* the walk: every call in date order with its beliefs as of the day before and its read with memory; then the day's results go in.
   team: v|team|market (sides, the one belief in the %) · tot: v|team|over/under (totals, for the hallway) · lane: v|sp|market|side.
   o.until: results from days before it only (the machine walks to today, so today's finals never reach today's numbers) */
function memWalk(rows,o){o=o||{};const B={...MEM_B,...(o.b||{})},K={...MEM_K,...(o.k||{})},cap=o.cap==null?MEM_CAP:o.cap,until=o.until||null;
  const L=(rows||[]).filter(R=>R&&R.v&&R.d&&R.p0!=null&&isFinite(+R.p0)).slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const lane=new Map(),team=new Map(),tot=new Map(),out=[];let i=0;
  const add=(M,k,R,y,r)=>{const s=M.get(k)||{n:0,r:0,c:0,w:0,u:0};s.n++;s.r+=r;s.c+=+R.p0;s.w+=y;s.u+=+R.u||0;M.set(k,s);};
  while(i<L.length){const d=L[i].d,day=[];while(i<L.length&&L[i].d===d)day.push(L[i++]);
    day.forEach(R=>{const lk=memLane(R),tk=memTeam(R);const ls=lk&&lane.get(R.v+'|'+lk),ts=tk&&team.get(R.v+'|'+tk+'|'+R.m);
      const bl=ls?ls.r/(ls.n+K.lane):0,bt=ts?ts.r/(ts.n+K.team):0;const dl=memClamp((B.lane||0)*bl+(B.team||0)*bt,-cap,cap);
      /* (totals by team ride in the shadows only: dt, the nudge they'd give, scored but never used) */
      let dt=0;if(R.m==='total'){const g=memGameTeams(R);if(g){let b=0;g.forEach(t=>{const o=tot.get(R.v+'|'+t+'|'+(R.side==='over'?'over':'under'));if(o)b+=o.r/(o.n+K.team);});dt=memClamp((B.team||0)*b/2,-cap,cap);}}
      out.push({...R,lk,tk,bt:+bt.toFixed(4),tn:ts?ts.n:0,dl:+dl.toFixed(4),pm:+memClamp(+R.p0+dl,0.02,0.98).toFixed(4),dt:+dt.toFixed(4)});});
    if(until&&d>=until)continue;
    day.forEach(R=>{if(R.hit==null||R.push||R.u==null)return;const y=R.hit?1:0,r=y-(+R.p0);const lk=memLane(R),tk=memTeam(R);
      if(lk)add(lane,R.v+'|'+lk,R,y,r);if(tk)add(team,R.v+'|'+tk+'|'+R.m,R,y,r);
      if(R.m==='total'){const g=memGameTeams(R);if(g)g.forEach(t=>add(tot,R.v+'|'+t+'|'+(R.side==='over'?'over':'under'),R,y,r));}});}
  return{rows:out,lane,team,tot};}
/* is memory's read beating the plain one? Brier of each on graded calls in a window, by sport, with its z (on: which calls count their
   nudge; the rest count as no change) */
/* (v3.5.135 · R.own: a call on its character's own number, which memory's nudge can't reach: it's no evidence for or against the nudge) */
function memScore(rows,from,to,on){const by={},all={n:0,s:0,s2:0};(rows||[]).forEach(R=>{if(R.own||R.hit==null||R.push||(from&&R.d<from)||(to&&R.d>to))return;const y=R.hit?1:0;
    const g=on&&!on(R)?0:(+R.p0-y)**2-(+R.pm-y)**2;const o=by[R.sp]||(by[R.sp]={n:0,s:0,s2:0});o.n++;o.s+=g;o.s2+=g*g;all.n++;all.s+=g;all.s2+=g*g;});
  const fin=o=>{if(!o.n)return{n:0,gain:0,z:0};const m=o.s/o.n,se=Math.sqrt(Math.max(0,o.s2/o.n-m*m)/o.n);return{n:o.n,gain:+m.toFixed(6),z:se>0?+(m/se).toFixed(2):0};};
  const S={};Object.entries(by).forEach(([k,o])=>{S[k]=fin(o);});return{all:fin(all),sp:S};}
/* totals by team, in the shadows: would their nudge have read better? (shown, never used, until they hold up) */
function memTotScore(rows,from,to){let n=0,s=0,s2=0;(rows||[]).forEach(R=>{if(R.m!=='total'||R.hit==null||R.push||(from&&R.d<from)||(to&&R.d>to))return;const y=R.hit?1:0,pt=memClamp(+R.p0+(+R.dt||0),0.02,0.98),g=(+R.p0-y)**2-(pt-y)**2;n++;s+=g;s2+=g*g;});
  if(!n)return{n:0,gain:0,z:0};const m=s/n,se=Math.sqrt(Math.max(0,s2/n-m*m)/n);return{n,gain:+m.toFixed(6),z:se>0?+(m/se).toFixed(2):0};}
/* a sport uses memory only while it beats the plain read over the last 30 days (150+ graded calls) */
function memGates(rows,d){const sc=memScore(rows,memShift(d,-MEM_GATE_DAYS),memShift(d,-1)).sp,G={};
  Object.entries(sc).forEach(([sp,o])=>{G[sp]={n:o.n,gain:o.gain,z:o.z,on:o.n>=MEM_GATE_N&&o.gain>=0};});return G;}
/* scored as if it had been live: a call counts its nudge only if its sport's gate was on that day (each day's gate from the 30 before it) */
function memTrialScore(rows,from,to){if(!from||!to||to<from)return{n:0,gain:0,z:0};const G={};
  return memScore(rows,from,to,R=>{const g=G[R.d]||(G[R.d]=memGates(rows,R.d));return!!(g[R.sp]&&g[R.sp].on);}).all;}
/* the trial: forward from its start; it takes over beyond luck, and goes back the same way */
function memTrialStep(T0,rows,d){const T=T0&&T0.st?{...T0}:{since:d,st:'trial'};if(!T.since)T.since=d;
  if(T.st==='trial'){const fw=memTrialScore(rows,T.since,memShift(d,-1));T.fw=fw;const days=memDays(T.since,d);
    if(days>=MEM_TRIAL_DAYS&&fw.n>=MEM_TRIAL_N&&fw.gain>0&&fw.z>=MEM_Z){T.st='adopted';T.adopted=d;T.why=`after ${days} days and ${fw.n.toLocaleString('en-US')} new graded calls its read was ${(fw.gain*1e4).toFixed(1)} points of Brier better (z ${fw.z.toFixed(1)})`;}
    else if(fw.n>=MEM_TRIAL_N&&fw.z<=-MEM_Z){T.since=d;T.restarts=(T.restarts||0)+1;T.why='its read was worse than the plain one beyond luck; the trial starts over';}}
  else if(T.st==='adopted'){const last=memTrialScore(rows,memShift(d,-30),memShift(d,-1));T.live=last;
    if(last.n>=MEM_TRIAL_N&&last.z<=-MEM_Z){T.st='trial';T.since=d;T.adopted=null;T.fw={n:0,gain:0,z:0};T.why='it read worse than the plain number over 30 days, beyond luck; back to the shadows';}}
  return T;}
/* the standing, lane by lane: its read against its hits over its last 60 days in that lane */
function memStanding(walked,v,d,prev){const P=prev||{},out={};const from=memShift(d,-MEM_WIN),back=memShift(d,-MEM_BACK_DAYS);const by={};
  walked.forEach(R=>{if(R.v!==v||!R.lk||R.hit==null||R.push||R.d<from||R.d>=d)return;(by[R.lk]=by[R.lk]||[]).push(R);});
  Object.entries(by).forEach(([lk,A])=>{const n=A.length,gap=A.reduce((s,R)=>s+(+R.p0)-(R.hit?1:0),0)/n,u=A.reduce((s,R)=>s+(+R.u||0),0);
    const rec=A.filter(R=>R.d>=back),rg=rec.length?rec.reduce((s,R)=>s+(+R.p0)-(R.hit?1:0),0)/rec.length:null;const was=P[lk]&&P[lk].st;
    let st='starter';if(n>=MEM_LANE_N&&gap>=MEM_BENCH)st='benched';else if(n>=MEM_LANE_N&&gap>=MEM_NOTICE)st='notice';
    if((was==='benched'||was==='back')&&st==='benched'&&rec.length>=MEM_BACK_N&&rg!=null&&rg<MEM_BACK)st='back';
    if(st!=='starter'||was)out[lk]={st,n,gap:+gap.toFixed(3),u:+u.toFixed(1),since:was===st&&P[lk].since?P[lk].since:d,rn:rec.length,rg:rg==null?null:+rg.toFixed(3)};});
  return out;}
/* does benching pay right now? Every call of the last 14 days, by its lane's standing on the day it was made: benched lanes against the
   rest. It bites only while benched lanes do 5+ points worse a call (30+ calls). */
function memBiteTest(walked,d){const from=memShift(d,-MEM_BITE_DAYS),by=new Map();
  (walked||[]).forEach(R=>{if(!R.lk||R.hit==null||R.push||R.u==null||R.d>=d)return;const k=R.v+'|'+R.lk;(by.get(k)||by.set(k,[]).get(k)).push(R);});
  let bn=0,bu=0,rn=0,ru=0;
  by.forEach(A=>{A.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);let lo=0,hi=0,n=0,g=0;
    for(let i=0;i<A.length;){const di=A[i].d;let j=i;while(j<A.length&&A[j].d===di)j++;
      if(di>=from){const w0=memShift(di,-MEM_WIN);while(hi<i){n++;g+=(+A[hi].p0)-(A[hi].hit?1:0);hi++;}while(lo<hi&&A[lo].d<w0){n--;g-=(+A[lo].p0)-(A[lo].hit?1:0);lo++;}
        const ben=n>=MEM_LANE_N&&g/n>=MEM_BENCH;for(let k=i;k<j;k++){if(ben){bn++;bu+=+A[k].u||0;}else{rn++;ru+=+A[k].u||0;}}}
      i=j;}});
  const rb=bn?bu/bn:null,rr=rn?ru/rn:null;
  return{from,n:bn,roi:rb==null?null:+rb.toFixed(4),rn,rest:rr==null?null:+rr.toFixed(4),bite:bn>=MEM_BITE_N&&rb!=null&&rr!=null&&rb<=rr-MEM_BITE_GAP};}
/* its habits, said as facts (last 60 days), and only where it stands out from the rest of the cast by 12+ points */
function memShares(A){const T=A.filter(R=>R.m==='total'),M=A.filter(R=>R.m==='ml'&&R.price!=null),S=A.filter(R=>R.m!=='total');
  return{tn:T.length,un:T.length?T.filter(R=>R.side==='under').length/T.length:null,mn:M.length,ch:M.length?M.filter(R=>+R.price<=-150).length/M.length:null,dg:M.length?M.filter(R=>+R.price>0).length/M.length:null,
    sn:S.length,hm:S.length?S.filter(R=>R.side==='home').length/S.length:null};}
function memHabits(walked,v,d,cast){const from=memShift(d,-MEM_WIN),A=walked.filter(R=>R.v===v&&R.d>=from&&R.d<=d);const H=[];if(A.length<30)return H;
  const s=memShares(A),c=cast||memShares(walked.filter(R=>R.d>=from&&R.d<=d)),gap=0.12,pc=x=>Math.round(x*100);
  if(s.tn>=20&&s.un!=null&&c.un!=null){if(s.un>=0.65&&s.un-c.un>=gap)H.push({k:'unders',t:`Lives on unders (${pc(s.un)}% of its totals; the cast ${pc(c.un)}%)`});else if(s.un<=0.35&&c.un-s.un>=gap)H.push({k:'overs',t:`Lives on overs (${pc(1-s.un)}% of its totals; the cast ${pc(1-c.un)}%)`});}
  if(s.mn>=20&&s.ch!=null&&c.ch!=null){if(s.ch-c.ch>=gap)H.push({k:'chalk',t:`Chalk eater (${pc(s.ch)}% of its moneylines are −150 or shorter; the cast ${pc(c.ch)}%)`});else if(s.dg-c.dg>=gap)H.push({k:'dogs',t:`Dog lover (${pc(s.dg)}% of its moneylines are underdogs; the cast ${pc(c.dg)}%)`});}
  if(s.sn>=30&&s.hm!=null&&c.hm!=null){if(s.hm-c.hm>=gap)H.push({k:'home',t:`Home cooking (${pc(s.hm)}% of its sides are home teams; the cast ${pc(c.hm)}%)`});else if(c.hm-s.hm>=gap)H.push({k:'road',t:`Road warrior (${pc(1-s.hm)}% of its sides are road teams; the cast ${pc(1-c.hm)}%)`});}
  return H;}
/* what it's earned and what it can't shake: teams it backs, overs/unders in a team's games, lanes, where its record against its read is real */
function memEarned(W,v){const E=[];const pc=x=>Math.round(x*100)+'%';const rec=s=>`${s.w}–${s.n-s.w}, read at ${pc(s.c/s.n)}`;
  W.team.forEach((s,k)=>{const p=k.split('|');if(p[0]!==v||s.n<MEM_LAB.teamN)return;const b=s.r/(s.n+MEM_LAB.team);if(Math.abs(b)<MEM_LAB.teamB)return;const mk=MEM_MK[p[2]]||p[2];
    E.push({k:'team',team:p[1],m:p[2],b:+b.toFixed(3),n:s.n,w:s.w,l:s.n-s.w,u:+s.u.toFixed(1),t:b>0?`Owns ${p[1]} ${mk} (${rec(s)})`:`Can't read ${p[1]} ${mk} (${rec(s)})`});});
  (W.tot||new Map()).forEach((s,k)=>{const p=k.split('|');if(p[0]!==v||s.n<MEM_LAB.teamN)return;const b=s.r/(s.n+MEM_LAB.team);if(Math.abs(b)<MEM_LAB.teamB)return;const ou=p[2]==='over'?'overs':'unders';
    E.push({k:'tot',team:p[1],side:p[2],b:+b.toFixed(3),n:s.n,w:s.w,l:s.n-s.w,u:+s.u.toFixed(1),t:b>0?`Reads ${ou} in ${p[1]} games (${rec(s)})`:`Can't read ${ou} in ${p[1]} games (${rec(s)})`});});
  W.lane.forEach((s,k)=>{const i=k.indexOf('|');const vv=k.slice(0,i),lk=k.slice(i+1);if(vv!==v||s.n<MEM_LANE_N)return;const b=s.r/(s.n+MEM_LAB.lane);if(Math.abs(b)<MEM_LAB.laneB)return;
    E.push({k:'lane',lane:lk,b:+b.toFixed(3),n:s.n,w:s.w,l:s.n-s.w,u:+s.u.toFixed(1),t:`${b>0?'Sharp on':'Snake-bit on'} ${memLaneLab(lk)} (${s.w}–${s.n-s.w}: read at ${pc(s.c/s.n)}, hit ${pc(s.w/s.n)})`});});
  return E.sort((a,b)=>Math.abs(b.b)-Math.abs(a.b)).slice(0,8);}
function memLaneLab(lk){const p=String(lk||'').split('|');const sp=MEM_SP[p[0]]||String(p[0]||'').toUpperCase();const m=p[1],s=p[2];
  if(m==='total')return `${sp} ${s==='over'?'overs':'unders'}`;return `${sp} ${m==='ml'?'moneyline':'spread'} ${s==='fav'?'favorites':'dogs'}`;}
/* the moments: its worst reads of the last 7 days, and its bad nights (4+ losses on one lane in a day, at most one win) */
function memMoments(walked,v,d){const from=memShift(d,-7),A=walked.filter(R=>R.v===v&&R.d>=from&&R.d<d&&R.hit!=null&&!R.push);
  const reads=A.map(R=>({R,x:memRead(R)})).filter(o=>o.x&&!o.R.hit).sort((a,b)=>b.x.sting-a.x.sting).slice(0,3).map(({R,x})=>({id:R.id,d:R.d,sp:R.sp,game:R.game,pick:R.pick||'',p:memR3(R.p0),k:x.k,z:x.z,mg:x.mg,fa:R.fa,fh:R.fh,sting:x.sting}));
  const by={};A.forEach(R=>{if(!R.lk)return;const k=R.d+'|'+R.lk;const o=by[k]||(by[k]={d:R.d,lk:R.lk,w:0,l:0});R.hit?o.w++:o.l++;});
  const nights=Object.values(by).filter(o=>o.l>=4&&o.w<=1).sort((a,b)=>b.l-a.l).slice(0,2).map(o=>({...o,t:`${o.w}–${o.l} on ${memLaneLab(o.lk)}, ${memShort(o.d)}`}));
  const tally={};A.forEach(R=>{const x=memRead(R);if(x)tally[x.k]=(tally[x.k]||0)+1;});return{reads,nights,tally,n:A.length};}
/* an heir closing in: a born heir of this character beating it in one of its lanes over 25+ calls each */
function memHeirs(W,v,kids,name){const nm=name||(x=>x),out=[];(kids||[]).forEach(K=>{if(!K||(K.a!==v&&K.b!==v))return;
    W.lane.forEach((s,k)=>{const i=k.indexOf('|');if(k.slice(0,i)!==K.key||s.n<25)return;const lk=k.slice(i+1),p=W.lane.get(v+'|'+lk);if(!p||p.n<25)return;
      const hr=s.u/(s.n+30),pr=p.u/(p.n+30);if(hr-pr>=0.05&&s.u>0)out.push({heir:K.key,name:nm(K.key),lane:lk,t:`${nm(K.key)} is coming for its seat on ${memLaneLab(lk)} (${s.w}–${s.n-s.w}, ${memSgn(s.u)}u against its ${p.w}–${p.n-p.w}, ${memSgn(p.u)}u)`});});});
  return out.slice(0,2);}
/* the hallway, in its own words (o.live: memory's read is live · o.bite: benching takes calls off the card) */
function memWords(rep,o){o=o||{};const L=[];if(!rep)return[];const e=(rep.earned||[]),own=e.filter(x=>x.b>0),weak=e.filter(x=>x.b<0),M=rep.moments||{},S=rep.standing||{};
  const say=(pr,t)=>L.push({pr,t,i:L.length});   /* (pr: what stays when there's too much to say; lower stays) */
  const t=M.tally||{},w=(t.called||0)+(t.won||0)+(t.ugly||0),l=(t.beat||0)+(t.lost||0)+(t.bad||0)+(t.emb||0),miles=(t.bad||0)+(t.emb||0);
  if(rep.n)say(0,`I remember ${rep.n.toLocaleString('en-US')} of my calls, every one with its final.${M.n?` Last week I went ${w}–${l}: ${memPl(t.called||0,'call')} I nailed by a mile, ${memPl(miles,'read')} I missed by a mile, ${memPl(t.beat||0,'bad beat')}.`:''}`);
  const strip=s=>s.replace(/^(Owns|Sharp on|Reads|Can't read|Snake-bit on) /,'');
  if(own.length)say(5,`What I've earned: ${own.slice(0,3).map(x=>strip(x.t)).join('; ')}.`);
  if(weak.length)say(6,`What follows me around: ${weak.slice(0,3).map(x=>strip(x.t)).join('; ')}.${o.live&&weak.some(x=>x.k==='team')?' My % carries it.':''}`);
  const worst=(M.reads||[])[0];if(worst&&(worst.k==='emb'||worst.k==='bad')){const g=String(worst.game||'').split('@');const fin=g.length===2?`${g[0]} ${worst.fa}, ${g[1]} ${worst.fh}`:`${worst.fa}–${worst.fh}`;
    say(1,`Everybody saw it: ${worst.pick}${worst.p!=null?` at ${memPct(worst.p)}`:''}. Final: ${fin}. Missed by ${Math.abs(worst.mg)}. ${worst.k==='emb'?"That one's on me.":'Bad read.'}`);}
  (M.nights||[]).slice(0,1).forEach(n=>say(7,`Bad night: ${n.t}.`));
  const B=Object.entries(S).filter(([k,x])=>x.st==='benched'),N=Object.entries(S).filter(([k,x])=>x.st==='notice'),Bk=Object.entries(S).filter(([k,x])=>x.st==='back');
  B.slice(0,2).forEach(([k,x],i)=>say(2+i*6,`Benched on ${memLaneLab(k)}: I read them ${Math.round(x.gap*100)} points higher than they hit (${x.n} calls).${o.bite?' My calls there stay off the official card until I prove it.':''}`));
  N.slice(0,1).forEach(([k,x])=>say(9,`On notice on ${memLaneLab(k)}: I read them ${Math.floor(x.gap*100)} points higher than they hit (${x.n} calls).`));   /* (floor: 5.9 is still under the bench's 6) */
  Bk.slice(0,1).forEach(([k,x])=>say(8,`Back on ${memLaneLab(k)}: two weeks within ${Math.round((x.rg||0)*100)} points of my read.`));
  (rep.heirs||[]).slice(0,1).forEach(h=>say(3,h.t.replace(/\bits\b/g,'my')+'.'));
  (rep.habits||[]).slice(0,1).forEach(h=>say(4,`What they say about me: ${h.t.toLowerCase().replace(/\bits\b/g,'my')}.`));
  return L.slice().sort((a,b)=>a.pr-b.pr||a.i-b.i).slice(0,8).sort((a,b)=>a.i-b.i).map(x=>x.t);}
/* one character's reputation for the day */
function memRep(W,v,d,P,cast,kids,name){const n=W.rows.filter(R=>R.v===v&&R.hit!=null&&R.d<d).length;
  return{n,standing:memStanding(W.rows,v,d,P&&P.standing),habits:memHabits(W.rows,v,d,cast),earned:memEarned(W,v),moments:memMoments(W.rows,v,d),heirs:memHeirs(W,v,kids,name)};}
const memCast=(W,d)=>memShares(W.rows.filter(R=>R.d>=memShift(d,-MEM_WIN)&&R.d<=d));
/* the whole day, in one go (Node and tests; the machine does the same in idle slices) */
function memStudy(rows,d,o){o=o||{};const W=memWalk(rows,{...o,until:d});const G=memGates(W.rows,d);const by={};const cast=memCast(W,d);
  [...new Set(W.rows.map(R=>R.v))].forEach(v=>{by[v]=memRep(W,v,d,o.prev&&o.prev[v],cast,o.kids,o.name);});
  return{W,G,by,bite:memBiteTest(W.rows,d)};}
/* the state for a day: standings carry their since, the bite carries its since, the trial moves on */
function memStep(S0,st,d){const S={v:2,d,by:{},gates:st.G};S.trial=memTrialStep(S0&&S0.trial,st.W.rows,d);S.tot=memTotScore(st.W.rows,memShift(d,-30),memShift(d,-1));
  const bt=st.bite||memBiteTest(st.W.rows,d),was=S0&&S0.bite;S.bite={...bt,on:!!bt.bite,since:bt.bite?(was&&was.on&&was.since?was.since:d):null};
  const live=S.trial.st==='adopted';Object.entries(st.by).forEach(([v,r])=>{S.by[v]={...r,words:memWords(r,{live,bite:S.bite.on})};});
  return S;}
const memBites=(S,d)=>!!(S&&S.bite&&S.bite.on&&S.bite.since&&(!d||d>S.bite.since));

/* ───────────────────────── the machine ───────────────────────── */
let MEM_BUSY=false,MEM_MEMO=null,MEM_RAW=null,MEM_SYNCING=false;
function memState(){try{return(typeof roGet==='function'?roGet(MEM_KEY,null,60e3):get(MEM_KEY,null))||null;}catch(e){return null;}}
const memName=v=>{try{return typeof charName==='function'?charName(v):v;}catch(e){return v;}};
const memIsChar=v=>!!(typeof CHARS!=='undefined'&&CHARS[v]&&v!=='Blend');
const memToday=()=>{try{return typeof today==='function'?today():new Date().toISOString().slice(0,10);}catch(e){return new Date().toISOString().slice(0,10);}};
/* memory goes in between a character's own read and the standard: the womb's hand holds the read (desk-coach.js loads after this
   file and the womb hooks on DOMContentLoaded, so this runs then, after it). With no womb, it wraps the read itself. */
function memNudge(f){return function(x){const c=f.apply(this,arguments);if(c==null)return c;let dl=null;try{dl=memLive(x);}catch(e){}return dl?memClamp(c+dl,0.02,0.98):c;};}
function memHook(){if(MEM_RAW)return true;try{
    if(typeof WB_CC0!=='undefined'&&typeof WB_CC0==='function'){MEM_RAW=WB_CC0;WB_CC0=memNudge(MEM_RAW);return true;}
    if(typeof coachConf==='function'){MEM_RAW=coachConf;coachConf=memNudge(MEM_RAW);return true;}}catch(e){}return false;}
/* its own read, before memory and before the standard (the walk never reads its own output) */
function memP0(x){try{memHook();const f=MEM_RAW||(typeof coachConf==='function'?coachConf:null);const c=f?f(x):null;return c==null?(x.cf!=null?+x.cf:null):+(+c).toFixed(3);}catch(e){return x&&x.cf!=null?+x.cf:null;}}
function memRowOf(x,fin){if(!x||!memIsChar(x.voice))return null;const m=x.market==='moneyline'?'ml':x.market;if(m!=='ml'&&m!=='spread'&&m!=='total'||!x.side)return null;
  const d=memDay(x.date),F=fin&&fin[x.sp+'|'+x.game+'|'+d];const p0=memP0(x);if(p0==null)return null;
  return{id:x.id,v:x.voice,kid:CHARS[x.voice].kid?1:0,sp:x.sp,d,m,side:x.side,line:x.line!=null&&isFinite(+x.line)?+x.line:null,price:x.price!=null&&isFinite(+x.price)?+x.price:null,
    p0,...(x.cfown&&typeof accordOn==='function'&&accordOn()?{own:1}:{}),hit:x.graded?(x.hit==null?null:!!x.hit):null,push:!!(x.graded&&x.hit==null),u:x.graded?(+x.units||0):null,game:x.game,pick:x.pick,fa:F?F.a:null,fh:F?F.h:null};}
const memLedger=()=>(typeof roGet==='function'?roGet(VOICES_KEY,[],30e3):get(VOICES_KEY,[]))||[];
async function memRows(idle,V){memHook();V=V||memLedger();let fin={};try{fin=typeof frScoreBook==='function'?frScoreBook().fin:{};}catch(e){}
  const out=[];for(let i=0;i<V.length;i+=400){if(idle)await idle();V.slice(i,i+400).forEach(x=>{try{const R=memRowOf(x,fin);if(R)out.push(R);}catch(e){}});}return out;}
/* the beliefs: the walk to today (today's finals never reach today's numbers), kept in memory only. byId: each call's walked row
   (its beliefs as of the day it was made, so a posted number never moves) · xs: the calls themselves · gates: each day's, as of that day */
function memMemo(V,rows,d,sig){const W=memWalk(rows,{until:d});const byId=new Map(),xs=new Map();W.rows.forEach(R=>{if(R.id!=null)byId.set(R.id,R);});V.forEach(x=>{if(x&&x.id!=null)xs.set(x.id,x);});
  return{sig,d,W,rows:W.rows,byId,xs,gates:{},ts:Date.now()};}
const memSigOf=V=>{try{return(typeof ledgerSig==='function'?ledgerSig(V):String(V.length))+'|'+memToday();}catch(e){return String(V.length)+'|'+memToday();}};
async function memBeliefs(force,idle){const V=memLedger(),sig=memSigOf(V);if(!force&&MEM_MEMO&&MEM_MEMO.sig===sig)return MEM_MEMO;
  const rows=await memRows(idle,V);MEM_MEMO=memMemo(V,rows,memToday(),sig);return MEM_MEMO;}
/* for the live read (synchronous): the memo as it is; a new day's rebuild runs on its own a moment later */
function memBeliefsSync(){if(MEM_MEMO){if(MEM_MEMO.d!==memToday()&&!MEM_SYNCING){MEM_SYNCING=true;setTimeout(()=>{memBeliefs(true).catch(()=>{}).finally(()=>{MEM_SYNCING=false;});},0);}return MEM_MEMO;}
  if(MEM_SYNCING)return null;MEM_SYNCING=true;try{memHook();const V=memLedger();let fin={};try{fin=frScoreBook().fin;}catch(e){}
    const rows=[];V.forEach(x=>{try{const R=memRowOf(x,fin);if(R)rows.push(R);}catch(e){}});MEM_MEMO=memMemo(V,rows,memToday(),memSigOf(V));return MEM_MEMO;}catch(e){return null;}finally{MEM_SYNCING=false;}}
const memGateOn=(M,d,sp)=>{try{const G=M.gates[d]||(M.gates[d]=memGates(M.rows,d));return!!(G[sp]&&G[sp].on);}catch(e){return false;}};
/* its record on the team a side backs, as of the start of today (null for a total, or a team it hasn't backed) */
function memTeamRec(x,M){try{const m=x.market==='moneyline'?'ml':x.market;if(m!=='ml'&&m!=='spread')return null;const tk=memTeam({m,side:x.side,game:x.game});if(!tk||!M)return null;
    const s=M.W.team.get(x.voice+'|'+tk+'|'+m);return s?{team:tk,m,n:s.n,w:s.w,l:s.n-s.w,read:s.n?+(s.c/s.n).toFixed(3):null,b:+(s.r/(s.n+MEM_K.team)).toFixed(4)}:null;}catch(e){return null;}}
/* memory's nudge for one call: its beliefs as of its own day (a walked call reads its row; today's new calls read the walk's end),
   and only if its sport was on that day. 0 for a total, or a team it hasn't backed. */
function memDeltaOf(x,M){try{if(!x||!M||!memIsChar(x.voice))return 0;const m=x.market==='moneyline'?'ml':x.market;if(m!=='ml'&&m!=='spread')return 0;const d=memDay(x.date)||M.d;
    if(!memGateOn(M,d,x.sp))return 0;const R=x.id!=null?M.byId.get(x.id):null;let b;
    if(R&&R.d===d)b=R.bt;else if(d>=M.d){const r=memTeamRec(x,M);b=r?r.b:0;}else return 0;
    return memClamp(MEM_B.team*(+b||0),-MEM_CAP,MEM_CAP);}catch(e){return 0;}}
/* adopted: the read carries memory (calls dated after adoption only); a benched lane can't go official while benching pays */
function memLive(x){const S=memState();const T=S&&S.trial;if(!T||T.st!=='adopted'||!T.adopted)return null;const d=memDay(x&&x.date);if(!d||d<=T.adopted)return null;
  const M=memBeliefsSync();if(!M)return null;const dl=memDeltaOf(x,M);return dl||null;}
function memBench(x){try{const S=memState();if(!x||x.seat||!S)return null;const d=memDay(x.date);if(!d||!memBites(S,d))return null;const r=S.by&&S.by[x.voice];if(!r||!r.standing)return null;
    const lk=memLane({sp:x.sp,m:x.market==='moneyline'?'ml':x.market,side:x.side,line:x.line,price:x.price});const st=lk&&r.standing[lk];
    if(!st||st.st!=='benched'||d<=st.since)return null;try{const ln=typeof sigLaneOf==='function'?sigLaneOf(x.voice,x):null;if(ln&&ln.badge==='sniper')return null;}catch(e){}
    return `benched on ${memLaneLab(lk)}: it reads them ${Math.round(st.gap*100)} points higher than they hit`;}catch(e){return null;}}
/* the number the card showed for a remembered moment (its own read picks the moment; the hallway quotes what everybody saw) */
function memShown(reads,M){(reads||[]).forEach(o=>{try{const x=M&&M.xs.get(o.id);if(!x)return;const c=typeof coachConf==='function'?coachConf(x):null;if(c==null||!isFinite(+c))return;
    o.p=memR3(c);if(o.z!=null&&o.z<=-1.5)o.k=o.p>=0.55?'emb':'bad';}catch(e){}});return reads;}
async function memTick(force){if(MEM_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof BG_MODE!=='undefined'&&BG_MODE)return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=memToday();
  const S0=get(MEM_KEY,null);if(!force&&S0&&S0.d===d&&S0.v===2)return S0;MEM_BUSY=true;
  try{const idle=async()=>{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}};const M=await memBeliefs(true,idle);await idle();
    let kids=[];try{kids=(typeof wombAll==='function'?wombAll().kids:[])||[];}catch(e){}
    const st={W:M.W,G:memGates(M.W.rows,d),by:{}};const cast=memCast(M.W,d);
    for(const v of [...new Set(M.W.rows.map(R=>R.v))]){await idle();const r=memRep(M.W,v,d,S0&&S0.by&&S0.by[v],cast,kids,memName);memShown(r.moments&&r.moments.reads,M);st.by[v]=r;}
    await idle();st.bite=memBiteTest(M.W.rows,d);await idle();
    const S=memStep(S0&&S0.v===2?S0:(S0&&S0.trial?{trial:S0.trial}:null),st,d);set(MEM_KEY,S);
    try{const b=Object.values(S.by).reduce((s,r)=>s+Object.values(r.standing||{}).filter(x=>x.st==='benched').length,0),fw=S.trial.fw||{};
      if(typeof healLog==='function')healLog('Memory',`${Object.keys(S.by).length} characters remember ${Object.values(S.by).reduce((s,r)=>s+r.n,0).toLocaleString('en-US')} calls; ${b} lane${b===1?'':'s'} benched (${S.bite.on?'benching bites':'benching shows, no bite'}); its read ${S.trial.st==='adopted'?'is live':`on trial (${(fw.n||0).toLocaleString('en-US')} new calls, ${memSgn((fw.gain||0)*1e4)} bp, z ${(fw.z||0).toFixed(1)})`}`);}catch(e){}
    return S;}catch(e){console.warn('memory',e);return null;}finally{MEM_BUSY=false;}}
/* today's biggest moves, on the numbers the card shows (the standard still caps them), for the Observatory */
function memMoves(d,n){try{const M=MEM_MEMO,S=memState();if(!M||!S)return[];const out=[];
    M.rows.forEach(R=>{if(R.d!==d)return;const x=M.xs.get(R.id);if(!x)return;const dl=memDeltaOf(x,M);if(Math.abs(dl)<0.01)return;
      const cap=typeof wbLegCap==='function'?c=>wbLegCap(x,c):c=>c;const p0=cap(R.p0),pm=cap(memClamp(R.p0+dl,0.02,0.98));if(p0==null||pm==null||Math.abs(pm-p0)<0.01)return;
      out.push({v:R.v,pick:R.pick,game:R.game,p0:memR3(p0),pm:memR3(pm),dl:memR3(dl),rec:memTeamRec(x,M)});});
    return out.sort((a,b)=>Math.abs(b.pm-b.p0)-Math.abs(a.pm-a.p0)).slice(0,n||8);}catch(e){return[];}}
/* the public cut, for the Cast card */
function memPub(v){try{const S=memState();const r=S&&S.by&&S.by[v];if(!r)return null;
    return{n:r.n,words:(r.words||[]).slice(0,8),known:(r.habits||[]).map(h=>h.t).slice(0,2),earned:(r.earned||[]).map(x=>x.t).slice(0,4),
      benched:Object.entries(r.standing||{}).filter(([k,x])=>x.st==='benched').map(([k,x])=>memLaneLab(k)),notice:Object.entries(r.standing||{}).filter(([k,x])=>x.st==='notice').map(([k,x])=>memLaneLab(k)),
      worst:(r.moments&&r.moments.reads||[])[0]||null,bite:!!(S.bite&&S.bite.on),live:!!(S.trial&&S.trial.st==='adopted')};}catch(e){return null;}}
function memHtml(v){try{const P=memPub(v);if(!P)return'';const e=typeof txtEsc==='function'?txtEsc:String;
    return`<div class="card"><div style="font:800 14px system-ui">🧠 The Memory <span class="muted">(what it remembers, what it's known for)</span></div>
      ${P.earned.length||P.known.length?`<div class="mono" style="font-size:12px;line-height:1.7">${[...P.known,...P.earned].map(t=>'· '+e(t)).join('<br>')}</div>`:''}
      ${P.words.map(t=>`<div style="font-size:12px;line-height:1.5;margin:4px 0">${e(t)}</div>`).join('')}</div>`;}catch(e){return'';}}
if(typeof window!=='undefined'&&!window.__MEM_WIRED__){window.__MEM_WIRED__=1;
  try{memHook();if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('DOMContentLoaded',()=>{try{memHook();}catch(e){}});}catch(e){}
  /* a born heir's own number gets the same nudge through its own door, still under the standard (the price rule as the womb has it) */
  if(typeof wbOffOk==='function'){const WO0=wbOffOk;wbOffOk=function(x){let dl=null;try{dl=memLive(x);}catch(e){}if(!dl)return WO0(x);
      try{const r=confOf(x);if(r==null||!isFinite(+r))return WO0(x);const n=memClamp(+r+dl,0.02,0.98),c=typeof wbLegCap==='function'?wbLegCap(x,n):n;if(c==null||!confPriced(x)||confPre(x)||isHeavyML(x))return false;
        return c>=(typeof confFloorFor==='function'?confFloorFor(x):wbFloor(x.market))-1e-9&&(typeof confPays!=='function'||confPays(x));}catch(e){return WO0(x);}};}
  if(typeof isOfficial==='function'){const IO2=isOfficial;isOfficial=function(x){const ok=IO2(x);if(!ok)return ok;return memBench(x)?false:ok;};}
  if(typeof retreatHtml==='function'){const RH1=retreatHtml;retreatHtml=function(v){let h='';try{h=memHtml(v);}catch(e){}return RH1(v)+h;};}
  if(typeof retreatPub==='function'){const RP1=retreatPub;retreatPub=function(v){const P=RP1(v);let M=null;try{M=memPub(v);}catch(e){}if(!M)return P;return{...(P||{twin:null,trying:null,walk:null,conf:null,story:[]}),mem:M};};}
  if(!window.__NO_BACKFILL__&&!window.__NO_MEM__){window.addEventListener('load',()=>setTimeout(()=>{memTick().catch(()=>{});},190e3));setInterval(()=>{memTick().catch(()=>{});},45*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={memShares,memLane,memTeam,memMargin,memRead,memWalk,memScore,memTotScore,memGates,memTrialScore,memTrialStep,memStanding,memBiteTest,memHabits,memEarned,memLaneLab,memMoments,memHeirs,memWords,memRep,memStudy,memStep,memBites,memDeltaOf,memMemo,MEM_B,MEM_K,MEM_CAP,MEM_SD,MEM_LAB};
