/* ═══════════════════════════════════════════════════════════════════════════
   machine v3.5.63 · THE OBSERVATORY. Dec 6, Chris (10:46 PM): "how will I know something doing its job if I can't see it and it's behind
   the scenes … like the genome, I'm supposed to study it from somewhere instead of asking you if it's doing its job … same with what
   constitutes a retreat and what that ui will look like for me so I can understand all the moving parts". 10:52 PM: "Yes!"

   One owner screen on every sport page (🔭 Observatory on the Command Deck, in the header, in the dock's Rooms as Engines (pin it with
   Edit dock), at the bottom of the Engine Room, or ?obs=1 / #obs). The phone's quick row stays Deck, Sweat, Paste: it already wraps at
   375px, and sweat1201 holds that row. One instrument per engine behind the picks:
     · 🧬 THE GENOME: every bloodline's champion and its two heirs, how many versions it has tried, the race to the crown (the heirs closest to
       taking a chair against the bars they must clear), the generations that turned.
     · 🌙 THE SHADOW LEAGUE: last night's replay, how many versions, the best new walks it found.
     · 🧘 THE RETREAT: every character's twin meter, who is on a 14-day trial and how the calls it would skip are doing against the +3u adopt
       and −3u drop lines, who walks a new outlook and how it holds against the −5u revert line, when each looks in the mirror next.
     · 🎚 THE CONFIDENCE PROTOCOL: each character's own recipe on trial, its Brier score against the shared one, claimed against hit.
     · 📏 THE 62% BAR: the picks the 62% floor put on the card since Dec 1 (founders on their honest number, born heirs on their own
       measured chance: wbOffOk reads the same floor), claimed against hit, the 62–70 band the rule opened, and every door onto the
       official card (heirs, the bar, gut calls, the Brain, the Sim, the Underdog Spotter's edge, counter-punches) with its own record.
     · ✂ THE GUT CAP: the gut calls the cap kept off the card since Dec 1 (official without it, not with it) and how they did.
     · 📋 RESULTS COMING IN, the foundation under all six: the last ten days of calls against the finals that graded them, and the days that
       never got their results (a day can be skipped when its games end with no board open and nothing open on them).
   Each instrument has a light (🟢 working and helping · 🟡 working, not helping yet · 🔴 didn't run, or hurting · ⚪ too early to tell, each with
   the reason), two plain lines on what it is, its numbers, what it changed today (real picks), the rules it plays by, and a pulse of its last
   14 days. A journal underneath lists every engine event of the last two weeks.

   READ ONLY. It reads what the engines already keep (d4.heirs, d4.retreat, d4.apsteps, d4.voices…) and changes nothing they do. Its only
   write is its own small daily log, d4.obslog (60 days), so the pulse can show what each light read on the days you didn't open it. The
   heavy part (the bar and the cap over every call since Dec 1) runs in idle slices with the screen breathing in between; to see what a gut
   call would have carried without the cap it reads the same call with the cap's start date moved out of reach for that one slice, then puts
   it back. Pure parts (obsLight*, obsBand, obsRace, obsPulse, obsVerdict, obsGutBar) take plain data so Node can test them.
   Found on the first read (Dec 6, the phone's synced data): Dec 3 never got its finals (766 of 789 calls), and the two born heirs carry
   97 of the 110 official picks since Dec 1, claiming 66% and hitting 56% on the 64 graded.
   ═══════════════════════════════════════════════════════════════════════════ */

const OBS_LOG_KEY='d4.obslog',OBS_LOG_MAX=60,OBS_CHUNK=250,OBS_PULSE=14,OBS_JOURNAL_DAYS=14;
const OBS={memo:null,busy:null,open:new Set(),boxScroll:0,last:null,timer:null,daily:null,booted:false};
const OBS_ENG=[['genome','🧬','The Genome'],['shadow','🌙','The Shadow League'],['retreat','🧘','The Retreat'],['film','🎞','The Film Room'],['protocol','🎚','The Confidence Protocol'],['bar','📏','The 62% Bar'],['gut','✂','The Gut Cap'],['line','📉','The Line Check'],['memory','🧠','The Memory'],['lab','🔬','The Lab']];
const OBS_ALL=[...OBS_ENG,['grader','📋','Results coming in']];
const OBS_LAMP={g:{col:'#34D399',word:'Working · helping'},y:{col:'#F5B83D',word:'Working · not helping yet'},r:{col:'#FF5A5F',word:'Needs a look'},w:{col:'#7B8794',word:'Too early to tell'}};
const OBS_MK={ml:'moneylines',spread:'spreads',total:'totals'};
const obsEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const obsPct=p=>p==null||!isFinite(+p)?'—':Math.round(+p*100)+'%';
const obsSgn=(u,dp)=>u==null||!isFinite(+u)?'—':(+u>0?'+':+u<0?'−':'')+Math.abs(+u).toFixed(dp==null?1:dp);
const obsDay=d=>String(d||'').slice(0,10);
const obsDays=(a,b)=>Math.round((Date.parse(obsDay(b)+'T12:00:00Z')-Date.parse(obsDay(a)+'T12:00:00Z'))/864e5);
const obsShift=(d,n)=>{const x=new Date(obsDay(d)+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const obsShort=d=>{const x=new Date(obsDay(d)+'T12:00:00Z');return isFinite(x)?x.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';};
const obsPrice=p=>p==null||!isFinite(+p)?'':(+p>0?'+':'−')+Math.abs(Math.round(+p));
function obsAgo(ts,now){if(!ts)return'never';const m=Math.max(0,((now||Date.now())-ts)/60e3);if(m<2)return'just now';if(m<60)return Math.round(m)+' min ago';const h=m/60;if(h<24)return Math.round(h)+(Math.round(h)===1?' hour ago':' hours ago');const d=Math.round(h/24);return d+(d===1?' day ago':' days ago');}

/* ───────────────────────── pure parts ───────────────────────── */
/* a list of calls → record, units, what they claimed and what they hit (pushes count as graded, not as wins or losses) */
function obsBand(rows){const o={n:0,g:0,w:0,l:0,pu:0,u:0,say:null,hit:null};let sp=0,sn=0;(rows||[]).forEach(r=>{if(!r)return;o.n++;
    if(r.g){o.g++;if(r.push)o.pu++;else{if(r.hit)o.w++;else o.l++;if(r.p!=null&&isFinite(+r.p)){sp+=+r.p;sn++;}}o.u+=+r.u||0;}});
  o.u=+o.u.toFixed(2);const d=o.w+o.l;o.say=sn?+(sp/sn).toFixed(3):null;o.hit=d?+(o.w/d).toFixed(3):null;return o;}
/* the bar a gut call must clear: 75% on a moneyline (the Underdog Spotter 78%), 70% on a side or total */
const obsGutBar=x=>x&&x.market==='ml'?(x.voice==='Dog'?0.78:0.75):0.70;
/* the race to the crown: each bloodline's best heir against the three bars (unseen games, days, edge in σ) */
function obsRace(cells,K){K=K||{};const minN=K.minN||100,minDays=K.minDays||10,bar0=K.bar||1.5,luck=K.luck==null?0.25:K.luck;const out=[];
  (cells||[]).forEach(c=>{let top=null;(c.heirs||[]).forEach(h=>{if(!h||h.n==null)return;const bar=+(bar0+luck*Math.log2(Math.max(1,c.tried||1))).toFixed(2);
      const pn=Math.min(1,(h.n||0)/minN),pd=Math.min(1,Math.max(0,h.days||0)/minDays),pz=Math.max(0,Math.min(1,(+h.z||0)/bar));
      const ready=(+h.z||0)>=bar&&pn>=1&&pd>=1&&!(h.du!=null&&h.du<-1);
      /* clears the edge and the games and waits only on days: the day it takes the chair if it holds */
      const eta=!ready&&K.d&&(+h.z||0)>=bar&&pn>=1&&pd<1&&!(h.du!=null&&h.du<-1)?obsShift(K.d,minDays-Math.max(0,h.days||0)):null;
      const r={v:c.v,m:c.m,name:c.name||c.v,gen:c.gen,tried:c.tried,id:h.id,kind:h.kind||'',z:+h.z||0,n:h.n||0,days:Math.max(0,h.days||0),du:h.du==null?null:h.du,bar,pn,pd,pz,ready,eta,
        book:c.book&&(!c.best||c.best===h.id)?c.book:null,score:+((pn+pd+2*pz)/4+(ready?1:0)).toFixed(4)};
      if(!top||r.score>top.score||r.score===top.score&&r.z>top.z)top=r;});if(top)out.push(top);});
  return out.sort((a,b)=>b.score-a.score||b.z-a.z);}
/* the lights. Each takes plain facts and returns {c, why}: g working and helping, y working but not helping yet, r didn't run or hurting,
   w too early to tell. Every one says why in plain words. */
function obsLightGenome(f){if(!f||(!f.okTs&&!f.failTs))return{c:'w',why:'Hasn\'t run on this phone yet. It runs with the autopilot, a few minutes after the Desk opens.'};
  if(f.failTs&&(!f.okTs||f.failTs>f.okTs))return{c:'r',why:`Its last run failed${f.failErr?': '+f.failErr:''}.`};
  const age=((f.now||Date.now())-f.okTs)/36e5;if(age>30)return{c:'r',why:`It hasn't run in ${Math.round(age)} hours.`};
  if(f.promos>0)return{c:'g',why:`${f.promos} generation${f.promos>1?'s':''} took a chair in the last ${OBS_JOURNAL_DAYS} days.`};
  if(f.ready>0)return{c:'g',why:`${f.ready} heir${f.ready>1?'s have':' has'} cleared every bar and takes the chair at the next run.`};
  if(f.ahead>0)return{c:'g',why:`${f.ahead} heir${f.ahead>1?'s are':' is'} reading games better than ${f.ahead>1?'their champions':'its champion'} on games ${f.ahead>1?'they were':'it was'} never tuned on.`};
  return{c:'y',why:'It re-reads every game every day; no heir has beaten its champion yet.'};}
function obsLightShadow(f){if(!f||!f.ranD)return{c:'w',why:'The first replay runs the first time the Desk sits idle after the Retreat ships.'};
  const gap=obsDays(f.ranD,f.d);if(gap>2)return{c:'r',why:`Its last replay was ${gap} days ago.`};
  if(f.qual>0)return{c:'g',why:`Its last replay found a better walk for ${f.qual} character${f.qual>1?'s':''}, proven on days ${f.qual>1?'they':'it'} never saw.`};
  return{c:'y',why:`It replayed ${(+f.n||0).toLocaleString('en-US')} versions; none beat the cast on days it never saw. That's the safe outcome: nothing changes.`};}
function obsLightRetreat(f){if(!f||!f.ranD)return{c:'w',why:'The first look in the mirror runs the first time the Desk sits idle.'};
  const gap=obsDays(f.ranD,f.d);if(gap>2)return{c:'r',why:`Its last look was ${gap} days ago.`};const T=f.trials||[],A=f.walks||[];
  if(A.some(x=>x.liveDelta!=null&&x.livePass>=3&&x.liveDelta<=-3))return{c:'r',why:'An adopted walk is giving units back. It reverts on its own at −5u.'};
  const goodA=A.filter(x=>x.liveDelta!=null&&x.livePass>=3&&x.liveDelta>=0).length,goodT=T.filter(x=>(x.fwPass||0)>=3&&(x.fwDelta||0)>0).length;
  if(goodA)return{c:'g',why:`${goodA} character${goodA>1?'s walk':' walks'} a new outlook and the calls ${goodA>1?'they skip':'it skips'} are losing money, so skipping them is helping.`};
  if(goodT)return{c:'g',why:`${goodT} trial${goodT>1?'s are':' is'} on track: the calls ${goodT>1?'they would':'it would'} skip are losing money.`};
  const seen=T.some(x=>(x.fwPass||0)>0)||A.some(x=>(x.livePass||0)>0);
  if((T.length||A.length)&&!seen){const dd=T.map(x=>x.decide).filter(Boolean).sort()[0];
    return{c:'w',why:`Too early: ${T.length} character${T.length===1?' is':'s are'} on a 14-day trial${A.length?` and ${A.length} walk${A.length===1?'s':''} a new outlook`:''}, and none of the calls they'd skip has been graded yet.${dd?` First verdict ${obsShort(dd)}.`:''}`};}
  if(T.length||A.length)return{c:'y',why:`${T.length} on trial${A.length?`, ${A.length} walking a new outlook`:''}; the calls they'd skip haven't lost money yet.`};
  return{c:'w',why:'Watching: every character has looked in the mirror, and nobody has a trial yet.'};}
function obsLightProtocol(f){if(!f||!f.ranD)return{c:'w',why:'It runs with the Retreat, the first time the Desk sits idle.'};
  const gap=obsDays(f.ranD,f.d);if(gap>2)return{c:'r',why:`It last ran ${gap} days ago.`};const T=f.trials||[],A=f.own||[];
  if(A.some(x=>(x.n||0)>=60&&(x.gain||0)<=-0.004))return{c:'r',why:'A character\'s own recipe is reading worse than the shared one. It goes back on its own.'};
  const goodA=A.filter(x=>(x.n||0)>=20&&(x.gain||0)>=0).length,goodT=T.filter(x=>(x.n||0)>=20&&(x.gain||0)>0).length;
  if(goodA)return{c:'g',why:`${goodA} character${goodA>1?'s set their':' sets its'} own confidence and ${goodA>1?'they are':'it is'} better calibrated than the shared recipe.`};
  if(goodT)return{c:'g',why:`${goodT} recipe${goodT>1?'s are':' is'} reading better than the shared one so far on trial.`};
  if((T.length||A.length)&&!T.some(x=>(x.n||0)>0)&&!A.some(x=>(x.n||0)>0))return{c:'w',why:`Too early: ${T.length} recipe${T.length===1?' is':'s are'} on a 14-day trial, and the forward count fills in as their calls are graded.`};
  if(T.length||A.length)return{c:'y',why:`${T.length} recipe${T.length===1?'':'s'} on trial; none is clearly better yet.`};
  return{c:'w',why:'No character has enough graded calls on its own recipe yet (150+), or none beat the shared one.'};}
function obsLightBar(f){if(!f||!f.on)return{c:'w',why:'It starts with the Dec 1 card.'};const g=f.w+f.l;
  if(g<15)return{c:'w',why:`Too early: ${g} picks under the 62% floor graded since ${obsShort(f.from)}.`};const gap=(f.hit||0)-(f.say||0),B=f.b62||{},bg=(B.w||0)+(B.l||0),rec=`${f.w}–${f.l}, ${obsSgn(f.u)}u since ${obsShort(f.from)}`;
  if(g>=40&&gap<-0.08)return{c:'r',why:`The picks the 62% floor put on the card are hitting ${obsPct(f.hit)} against the ${obsPct(f.say)} they claimed (${rec}).`};
  if(bg>=25&&(B.u||0)<=-5)return{c:'r',why:`The picks between 62% and 70% are ${B.w}–${B.l}, ${obsSgn(B.u)}u.`};
  if((f.u||0)>=0&&gap>=-0.04&&!(bg>=10&&(B.u||0)<0))return{c:'g',why:`${rec}, hitting ${obsPct(f.hit)} on ${obsPct(f.say)} claimed.`};
  return{c:'y',why:`${rec}, hitting ${obsPct(f.hit)} on ${obsPct(f.say)} claimed${bg?`; the 62–70 band is ${B.w}–${B.l}, ${obsSgn(B.u)}u`:''}.`};}
function obsLightGut(f){if(!f||!f.on)return{c:'w',why:'It starts with the Dec 1 card.'};const H=f.held||{};
  if(!H.n)return{c:'w',why:'No gut call has hit the cap since it started.'};const g=(H.w||0)+(H.l||0);
  if(g<8)return{c:'w',why:`Too early: ${H.n} gut call${H.n>1?'s':''} held back, ${g} graded.`};
  if((H.u||0)<0)return{c:'g',why:`The ${g} held-back calls went ${H.w}–${H.l}, ${obsSgn(H.u)}u: the cap kept that money.`};
  if((H.u||0)>2)return{c:'r',why:`The ${g} held-back calls went ${H.w}–${H.l}, ${obsSgn(H.u)}u: the cap is costing money.`};
  return{c:'y',why:`The ${g} held-back calls went ${H.w}–${H.l}, ${obsSgn(H.u)}u: about even so far.`};}
/* v3.5.64 · the Film Room: every character's own study, its best version on the Retreat's 14-day trial */
/* 🔬 the Lab (desk-lab.js): questions the whole board, makes luck prove itself, puts what survives on a forward trial */
function obsLightLab(f){if(!f||!f.ranD)return{c:'w',why:'The Lab files the history and asks its first questions the first time the Desk sits idle.'};
  const gap=obsDays(f.ranD,f.d);if(gap>2)return{c:'r',why:`It last ran ${gap} days ago.`};const C=f.cands||[],pr=C.filter(c=>c.st==='proven'),tr=C.filter(c=>c.st==='trial');
  if(pr.length)return{c:'g',why:`${pr.length} ${pr.length===1?'ideology has':'ideologies have'} proven ${pr.length===1?'itself':'themselves'} on games ${pr.length===1?'it':'they'} never saw: ${pr.slice(0,2).map(c=>c.say).join('; ')}.`};
  const ripe=tr.filter(c=>c.fw&&c.fw.n>=50);
  if(!ripe.length)return{c:'w',why:`Too early: ${tr.length} ${tr.length===1?'ideology is':'ideologies are'} on trial since ${obsShort(f.first||f.ranD)}. Proof takes 50 bets on games ${tr.length===1?'it':'they'} never saw, +2% a bet, beyond luck.`};
  return{c:'y',why:`${ripe.length} ${ripe.length===1?'ideology has':'ideologies have'} 50+ forward bets and none has proven ${ripe.length===1?'itself':'itself yet'}; the process so far ${f.proc?`${f.proc.w}–${f.proc.l}, ${obsSgn(f.proc.u)}u`:'—'}.`};}
/* 🧠 the Memory (desk-mem.js): its read on trial beside the honest one, the standings, the bite */
function obsLightMemory(f){if(!f||!f.ranD)return{c:'w',why:'The first read of every character\'s memory runs the first time the Desk sits idle.'};
  const gap=obsDays(f.ranD,f.d);if(gap>2)return{c:'r',why:`It last ran ${gap} days ago.`};const T=f.trial||{},fw=T.fw||{},L=T.live||{},N=n=>(n||0).toLocaleString('en-US');
  if(T.st==='adopted'){if((L.n||0)>=3000&&(L.gain||0)<0)return{c:'y',why:`Its read is live; over the last 30 days it's ${obsSgn((L.gain||0)*1e4)} points of Brier against the plain read (z ${(L.z||0).toFixed(1)}).`};
    return{c:'g',why:`Its read is live since ${obsShort(T.adopted)}: every character's number carries its record with the team it backs.`};}
  if((fw.n||0)<500)return{c:'w',why:`Too early: its read is on trial beside the honest one since ${obsShort(T.since)}. It takes over after 14 days and 3,000 new graded calls, and only if it's ahead by more than luck.`};
  if((fw.gain||0)>0&&(fw.z||0)>=2)return{c:'g',why:`On trial and ahead beyond luck: ${N(fw.n)} new graded calls, ${obsSgn(fw.gain*1e4)} points of Brier better (z ${(fw.z||0).toFixed(1)}).`};
  return{c:'y',why:`On trial: ${N(fw.n)} new graded calls, ${obsSgn((fw.gain||0)*1e4)} points of Brier ${(fw.gain||0)>0?'ahead of':'against'} the plain read (z ${(fw.z||0).toFixed(1)}; it needs 2).`};}
function obsLightFilm(f){if(!f||!f.ranD)return{c:'w',why:'The first film session runs the first time the Desk sits idle.'};
  const gap=obsDays(f.ranD,f.d);if(gap>2)return{c:'r',why:`Its last film session was ${gap} days ago.`};const T=f.trials||[],A=f.walks||[];
  if(A.some(x=>x.livePass>=3&&x.liveDelta<=-3))return{c:'r',why:'An adopted best version is giving units back. It reverts on its own at −5u.'};
  const goodA=A.filter(x=>x.livePass>=3&&x.liveDelta>=0).length,goodT=T.filter(x=>(x.fwPass||0)>=3&&(x.fwDelta||0)>0).length;
  if(goodA)return{c:'g',why:`${goodA} character${goodA>1?'s walk their':' walks its'} best version, and the calls ${goodA>1?'they sit':'it sits'} out are losing money.`};
  if(goodT)return{c:'g',why:`${goodT} best version${goodT>1?'s are':' is'} on track: the calls ${goodT>1?'they would':'it would'} sit out are losing money.`};
  if(T.length&&!T.some(x=>(x.fwPass||0)>0)&&!A.some(x=>(x.livePass||0)>0)){const dd=T.map(x=>x.decide).filter(Boolean).sort()[0];
    return{c:'w',why:`Too early: ${T.length} best version${T.length===1?' is':'s are'} on a 14-day trial, and none of the calls ${T.length===1?'it':'they'}'d sit out has been graded yet.${dd?` First verdict ${obsShort(dd)}.`:''}`};}
  if(T.length||A.length)return{c:'y',why:`${T.length} best version${T.length===1?'':'s'} on trial${A.length?`, ${A.length} adopted`:''}; the calls they'd sit out haven't lost money yet.`};
  return{c:'y',why:`${f.studied||0} characters studied their film (${(f.tried||0).toLocaleString('en-US')} ideas); nothing held up on the calls they never saw yet.`};}
/* v3.5.64 · the line check, testing quietly: official picks the market moved against before game time, against the ones it didn't */
function obsLightLine(f){if(!f)return{c:'w',why:'It starts with the Dec 7 card.'};const F=f.fail||{},P=f.pass||{};
  if((f.checked||0)<15)return{c:'w',why:`Testing quietly since ${obsShort(f.from)}: ${f.checked||0} official pick${f.checked===1?'':'s'} checked so far. Nothing on the card changes.`};
  if((F.n||0)>=8&&(F.u||0)>2)return{c:'r',why:`The picks it would have pulled went ${F.w}–${F.l}, ${obsSgn(F.u)}u: the check would have cost money.`};
  if((F.n||0)>=8&&(F.u||0)<0&&(F.roi||0)<=(P.roi||0)-0.03)return{c:'g',why:`The picks it would have pulled went ${F.w}–${F.l}, ${obsSgn(F.u)}u; the ones it kept went ${P.w}–${P.l}, ${obsSgn(P.u)}u.`};
  return{c:'y',why:`${f.checked} checked: pulled ${F.w||0}–${F.l||0} (${obsSgn(F.u||0)}u), kept ${P.w||0}–${P.l||0} (${obsSgn(P.u||0)}u). Not clear yet.`};}
/* the line check's split on plain rows (g, hit, push, u, clv): failed = the line moved against it, passed = it held or came its way */
function obsLc(rows){const fail=[],pass=[],even=[],none=[];(rows||[]).forEach(r=>{if(!r)return;(r.clv==null?none:r.clv<0?fail:r.clv>0?pass:even).push(r);});
  const F=obsBand(fail),P=obsBand(pass),E=obsBand(even),N=obsBand(none);const cg=x=>x.g;
  return{fail:F,pass:P,even:E,none:N,checked:fail.filter(cg).length+pass.filter(cg).length+even.filter(cg).length,card:+(F.u+P.u+E.u+N.u).toFixed(2),ifOn:+(P.u+E.u+N.u).toFixed(2)};}
/* the last n days of one engine's light from the daily log, oldest first (null where there's no entry) */
function obsPulse(log,eng,d,n){n=n||OBS_PULSE;const by={};(log||[]).forEach(e=>{if(e&&e.d&&e.L)by[e.d]=e.L[eng]||null;});const out=[];
  for(let i=n-1;i>=0;i--){const dd=obsShift(d,-i);out.push({d:dd,c:by[dd]||null});}return out;}
/* one line for the whole board */
function obsVerdict(L){const n={g:0,y:0,r:0,w:0};Object.values(L||{}).forEach(x=>{const c=x&&x.c||x;if(n[c]!=null)n[c]++;});const tot=n.g+n.y+n.r+n.w;
  const parts=[];if(n.g)parts.push(`${n.g} helping`);if(n.y)parts.push(`${n.y} working, not helping yet`);if(n.r)parts.push(`${n.r} need${n.r>1?'':'s'} a look`);if(n.w)parts.push(`${n.w} too early to tell`);
  return{...n,tot,text:`${tot} lights: ${parts.join(' · ')||'nothing to read yet'}.`};}

/* ───────────────────────── reading the machine ───────────────────────── */
const obsGet=(k,def)=>{try{return(typeof roGet==='function'?roGet(k,def,30e3):get(k,def))??def;}catch(e){return def;}};
const obsName=v=>{try{return typeof charName==='function'?charName(v):v;}catch(e){return v;}};
const obsToday=()=>{try{return typeof today==='function'?today():new Date().toISOString().slice(0,10);}catch(e){return new Date().toISOString().slice(0,10);}};
const obsIsFounder=v=>!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid);
const obsOrder=vs=>{const O=typeof CHAR_ORDER!=='undefined'&&Array.isArray(CHAR_ORDER)?CHAR_ORDER:[];return vs.slice().sort((a,b)=>{const i=O.indexOf(a),j=O.indexOf(b);return(i<0?99:i)-(j<0?99:j)||String(a).localeCompare(String(b));});};
function obsIdle(){return new Promise(r=>{try{if(typeof deskIdle==='function'){deskIdle(400).then(r,r);return;}}catch(e){}setTimeout(r,16);});}
const obsVoices=()=>obsGet(typeof VOICES_KEY!=='undefined'?VOICES_KEY:'d4.voices',[])||[];
const obsRtState=()=>{try{return typeof rtState==='function'?rtState():obsGet('d4.retreat',null);}catch(e){return null;}};
const obsRtLabel=v=>{try{return typeof rtLabel==='function'?rtLabel(v):String(v||'');}catch(e){return String(v||'');}};
const obsKind=h=>{try{const k=typeof heirKind==='function'?heirKind(h):null;return k&&typeof WV_KIND_LAB!=='undefined'&&WV_KIND_LAB[k]?WV_KIND_LAB[k]:k||'';}catch(e){return'';}};

/* 🧬 the genome */
function obsGenome(d,now,V){const H=(()=>{try{const h=typeof heirsRO==='function'?heirsRO():null;return h||(typeof heirsAll==='function'?heirsAll():obsGet('d4.heirs',null));}catch(e){return null;}})();
  const AP=(obsGet(typeof AP_STEPS_KEY!=='undefined'?AP_STEPS_KEY:'d4.apsteps',{})||{}).heirs||{};
  const memo=(typeof HEIR_MEMO!=='undefined'&&HEIR_MEMO&&HEIR_MEMO.d===d)?HEIR_MEMO:null;
  const cells=[],events=[];let tried=0,space=0,gens=0,promos=0,shadow=0;const from=obsShift(d,-OBS_JOURNAL_DAYS);
  if(H&&H.cells)Object.values(H.cells).forEach(C=>{if(!C||!obsIsFounder(C.v))return;const k=C.v+'|'+C.m,t=(H.tried||{})[k]||0;tried+=t;gens+=Math.max(0,(C.gen||1)-1);
    try{space=Math.max(space,typeof wvSpace==='function'?wvSpace(C):0);}catch(e){}
    const M=memo&&memo.cells&&memo.cells[k];const mh=id=>M&&(M.heirs||[]).find(x=>x.id===id);
    const heirs=(C.heirs||[]).filter(h=>h&&h.st==='shadow').map(h=>{shadow++;const r=mh(h.id);return{id:h.id,z:r?r.z:h.z,n:r?r.n:h.n,days:r?r.days:obsDays(h.born,d),born:h.born,
      du:r&&r.off&&r.offC?+(r.off.u-r.offC.u).toFixed(2):null,kind:obsKind(h)};});
    cells.push({v:C.v,m:C.m,name:obsName(C.v),gen:C.gen||1,champ:C.champ||{},tried:t,heirs,book:M&&M.book?{end:M.book.end,why:M.book.why}:null,best:M&&M.best||null});
    (C.hist||[]).forEach(x=>{if(x&&x.to&&x.to>=from){promos++;events.push({d:x.to,e:'genome',t:`👑 ${obsName(C.v)}, ${OBS_MK[C.m]||C.m}: Generation ${(x.gen||1)+1} took the chair. ${String(x.why||'').replace(/^retired — /,'')}`});}});
    (C.heirs||[]).forEach(h=>{if(!h)return;if(h.retired&&h.retired>=from)events.push({d:h.retired,e:'genome',t:`🪦 ${obsName(C.v)}, ${OBS_MK[C.m]||C.m}: an heir retired${h.why2?` (${h.why2})`:''}; a new one was born in its place.`});
      else if(h.born&&h.born>=from&&h.born<=d&&h.st==='shadow')events.push({d:h.born,e:'genome',t:`🌘 ${obsName(C.v)}, ${OBS_MK[C.m]||C.m}: a new heir is reading (${obsKind(h)||'one gene moved'}).`});});});
  const K={d,minN:typeof HEIR_MIN_N!=='undefined'?HEIR_MIN_N:100,minDays:typeof HEIR_MIN_DAYS!=='undefined'?HEIR_MIN_DAYS:10,bar:typeof HEIR_BAR!=='undefined'?HEIR_BAR:1.5,luck:typeof HEIR_LUCK!=='undefined'?HEIR_LUCK:0.25};
  const race=obsRace(cells,K);const ahead=new Set(race.filter(r=>r.z>0&&r.n>=30).map(r=>r.v+'|'+r.m)).size,ready=race.filter(r=>r.ready).length;
  /* what it changed today: today's calls read by a promoted generation */
  const promoted=cells.filter(c=>c.champ&&c.champ.id&&c.champ.id!=='base'&&(!c.champ.since||c.champ.since<=d));const pk=new Set(promoted.map(c=>c.v+'|'+c.m));
  const todayCalls=(V||[]).filter(x=>x&&obsDay(x.date)===d&&pk.has(x.voice+'|'+(x.market==='moneyline'?'ml':x.market))).map(x=>obsRow(x,typeof pubConf==='function'?pubConf(x):null));
  const light=obsLightGenome({okTs:AP.ok&&AP.ok.ts,failTs:AP.fail&&AP.fail.ts,failErr:AP.fail&&AP.fail.err,now,promos,ready,ahead});
  return{light,ran:AP.ok&&AP.ok.ts||null,failTs:AP.fail&&AP.fail.ts||null,cells:cells.length,tried,space,gens,promos,shadow,ahead,ready,race,promoted,todayCalls,events,K};}

/* 🌙 the Shadow League, 🧘 the Retreat, 🎚 the Confidence Protocol: all three keep d4.retreat */
function obsShadow(d,S){const L=S&&S.league;const top=[];let qual=0;
  if(L&&L.top)Object.entries(L.top).forEach(([v,a])=>{if(!Array.isArray(a)||!a.length)return;qual++;const b=a[0];top.push({v,name:obsName(v),ver:b.ver,lab:obsRtLabel(b.ver),sc:b.sc,fit:b.fit,hold:b.hold,pass:b.pass,twin:b.twin,ktwin:b.ktwin,more:a.length-1});});
  top.sort((a,b)=>(b.sc||0)-(a.sc||0));const tries=S&&S.by?Object.entries(S.by).filter(([v,o])=>o&&o.trial&&o.trial.league).map(([v,o])=>({v,name:obsName(v),lab:obsRtLabel(o.trial.ver),since:o.trial.since})):[];
  return{light:obsLightShadow({ranD:L&&L.d,d,n:L&&L.n,qual}),ranD:L&&L.d||null,n:L&&L.n||0,qual,top,tries};}
function obsRetreat(d,S,V){const rows=[],events=[];const W=typeof RT_WATCH!=='undefined'?RT_WATCH:new Set(['Brain','Blend']);const TD=typeof RT_TRIAL_DAYS!=='undefined'?RT_TRIAL_DAYS:14;const from=obsShift(d,-OBS_JOURNAL_DAYS);
  const isC=v=>{try{return typeof rtIsChar==='function'?rtIsChar(v):obsIsFounder(v)&&v!=='Blend';}catch(e){return false;}};
  if(S&&S.by)obsOrder(Object.keys(S.by)).forEach(v=>{const o=S.by[v];if(!o||!isC(v))return;const M=o.mirror||{},tw=M.twin&&M.twin.pct>=0.6?M.twin:null;
    const TX=obsDays(o.trial?o.trial.since:d,d)>TD?(typeof RT_TRIAL_MAX!=='undefined'?RT_TRIAL_MAX:28):TD;   /* v3.5.112 · an extended trial reads day N of 28 */
    const trial=o.trial?{lab:obsRtLabel(o.trial.ver),since:o.trial.since,day:Math.max(1,Math.min(TX,obsDays(o.trial.since,d)+1)),of:TX,decide:obsShift(o.trial.since,TX),fw:o.trial.fw||null}:null;
    const walk=o.adopted?{lab:obsRtLabel(o.adopted.ver),since:o.adopted.since,live:o.adopted.live||null,proof:o.adopted.proof||null}:null;
    const st=walk?'walk':trial?'trial':W.has(v)?'watch':'look';
    rows.push({v,name:obsName(v),twin:tw?{name:tw.name,pct:tw.pct}:null,weak:(M.weak||[])[0]||null,sniper:(M.snipers||[])[0]||null,fav:M.fav,slide:M.slide,slideN:M.slideN,
      st,trial,walk,lastLook:o.lastLook||null,nextLook:o.lastLook?obsShift(o.lastLook,7):null,story:(o.story||[]).slice(-1)[0]||null,watch:W.has(v)});
    (o.story||[]).forEach(s=>{if(s&&s.d>=from&&!/^cp/.test(s.k||''))events.push({d:s.d,e:'retreat',k:s.k,t:`${({look:'🪞',adopt:'🌱',drop:'🍂',revert:'↩',pass:'📝',keep:'🧭'})[s.k]||'🧘'} ${obsName(v)}: ${s.t}`});});});
  /* what it changed today: calls an adopted walk sat out */
  const sat=[];if(S&&S.by&&typeof rtGate==='function')(V||[]).forEach(x=>{if(!x||obsDay(x.date)!==d)return;const o=S.by[x.voice];if(!o||!o.adopted)return;let why=null;try{why=rtGate(x);}catch(e){}if(why)sat.push({v:x.voice,name:obsName(x.voice),pick:x.pick,price:x.price,game:x.game,why});});
  const trials=rows.filter(r=>r.trial).map(r=>({fwDelta:r.trial.fw?r.trial.fw.delta:null,fwPass:r.trial.fw?r.trial.fw.pass:0,decide:r.trial.decide})),walks=rows.filter(r=>r.walk).map(r=>({liveDelta:r.walk.live?r.walk.live.delta:null,livePass:r.walk.live?r.walk.live.pass:0}));
  return{light:obsLightRetreat({ranD:S&&S.d,d,trials,walks}),ranD:S&&S.d||null,rows,sat,events,K:{days:TD,adopt:typeof RT_ADOPT_U!=='undefined'?RT_ADOPT_U:3,drop:typeof RT_DROP_U!=='undefined'?RT_DROP_U:-3,revert:typeof RT_REVERT_U!=='undefined'?RT_REVERT_U:-5,
    cool:typeof RT_COOL!=='undefined'?RT_COOL:28,twin:typeof RT_TWIN!=='undefined'?RT_TWIN:0.85,pass:typeof RT_MIN_PASS!=='undefined'?RT_MIN_PASS:12}};}
function obsProtocol(d,S,V){const rows=[],events=[];const TD=typeof RT_TRIAL_DAYS!=='undefined'?RT_TRIAL_DAYS:14;const from=obsShift(d,-OBS_JOURNAL_DAYS);
  if(S&&S.by)obsOrder(Object.keys(S.by)).forEach(v=>{const o=S.by[v];if(!o)return;const cp=o.cp||{};
    const TX=cp.trial&&obsDays(cp.trial.since,d)>TD?(typeof RT_TRIAL_MAX!=='undefined'?RT_TRIAL_MAX:28):TD;   /* v3.5.112 · an extended recipe trial reads day N of 28 */
    if(cp.trial||cp.adopted)rows.push({v,name:obsName(v),st:cp.adopted?'own':'trial',w:cp.adopted?cp.adopted.w:cp.trial.m&&cp.trial.m.w,since:(cp.adopted||cp.trial).since,
      day:cp.trial?Math.max(1,Math.min(TX,obsDays(cp.trial.since,d)+1)):null,of:TX,decide:cp.trial?obsShift(cp.trial.since,TX):null,fw:cp.adopted?cp.adopted.live||null:cp.trial.fw||null,hold:cp.trial?cp.trial.hold||null:null,proof:cp.adopted?cp.adopted.proof||null:null});
    (o.story||[]).forEach(s=>{if(s&&s.d>=from&&/^cp/.test(s.k||''))events.push({d:s.d,e:'protocol',t:`🎚 ${obsName(v)}: ${s.t}`});});});
  const own=new Map(rows.filter(r=>r.st==='own').map(r=>[r.v,r.since]));
  const todayOwn=(V||[]).filter(x=>x&&obsDay(x.date)===d&&own.has(x.voice)&&obsDay(x.date)>obsDay(own.get(x.voice))).length;
  const f={ranD:S&&S.d,d,trials:rows.filter(r=>r.st==='trial').map(r=>({n:r.fw&&r.fw.n||0,gain:r.fw&&r.fw.gain||0})),own:rows.filter(r=>r.st==='own').map(r=>({n:r.fw&&r.fw.n||0,gain:r.fw&&r.fw.gain||0}))};
  return{light:obsLightProtocol(f),ranD:S&&S.d||null,rows,todayOwn,events,K:{days:TD,min:typeof RT_CP_MIN!=='undefined'?RT_CP_MIN:60,gain:typeof RT_CP_GAIN!=='undefined'?RT_CP_GAIN:0.002,drop:typeof RT_CP_DROP!=='undefined'?RT_CP_DROP:-0.004}};}

/* 📏 the bar and ✂ the cap: every call since they started, in idle slices; memoized on the ledger and the day */
/* a graded call with no hit is a push (gradeVoices leaves hit null on a dead-even line) */
const obsRow=(x,p,path)=>({v:x.voice,name:obsName(x.voice),d:obsDay(x.date),p:p==null||!isFinite(+p)?null:+(+p).toFixed(3),path:path||'',g:!!x.graded,hit:x.hit?1:0,push:!!(x.push||(x.graded&&x.hit==null)),u:x.graded?(+x.units||0):null,clv:x.clv!=null&&isFinite(+x.clv)&&x.clvs!=='mkt'?+x.clv:null,
  sp:x.sp,game:x.game,pick:x.pick,price:x.price,m:x.market==='moneyline'?'ml':x.market,kid:!!(typeof CHARS!=='undefined'&&CHARS[x.voice]&&CHARS[x.voice].kid)});
/* which door an official pick came through, in isOfficial's own order (desk-core.js): a born heir's own chance at the floor, the Brain's
   value rule, the Sim at 80%, a gut call (75/70 on the capped number), the Underdog Spotter's price edge, the 62% bar, or a counter-punch */
const OBS_PATH={heir:['Born heirs','their own measured chance, at the same 62% floor'],bar:['The 62% bar','the honest number at 62% or higher'],gut:['Gut calls','75% on a moneyline, 70% on a side or total, after the cap'],
  brain:['The Brain','its own value rule'],sim:['The Sim','80% or higher'],dog:['Underdog Spotter','its price edge'],cp:['Counter-punches','under the bar, 3+ proven characters agree'],
  lab:['The Lab','an ideology proven on games it never saw, 3 a day at most'],
  spot:['Its own spot','one of the four Best 3 spots, at the rate that spot has hit'],own:['Its own number','its own read, held to its record, at 62% or higher']};   /* v3.5.132 */
function obsPath(x){try{if(x&&x.voice==='Lab')return'lab';if(typeof ownNow==='function'&&ownNow(x))return x.seat?'spot':'own';if(typeof CHARS!=='undefined'&&CHARS[x.voice]&&CHARS[x.voice].kid)return'heir';const d=obsDay(x.date),hv=typeof HV_FROM!=='undefined'?HV_FROM:'2026-11-08';
    if(d>=hv){if(x.voice==='Brain'&&x.bG!=null)return'brain';if(x.voice==='Sim'&&!(typeof isHeavyML==='function'&&isHeavyML(x)))return'sim';}
    if(x.voice==='Trends'&&x.hG!=null||x.voice==='Coach'&&x.cG!=null||x.voice==='Pred'&&x.oG!=null||x.voice==='Most common'&&x.kG!=null||x.voice==='Dog'&&x.dG!=null)return'gut';
    if(x.voice==='Dog')return'dog';
    if(typeof confMktOn==='function'&&confMktOn(x)){const q=confMktOf(x);return q!=null&&typeof confFloorFor==='function'&&q>=confFloorFor(x)-1e-9?'bar':'cp';}   /* v3.5.71 · the market's number decides */
    const c=typeof coachOk==='function'?coachOk(x):null;
    if(c!=null&&typeof confFloorFor==='function'&&c>=confFloorFor(x)-1e-9&&(typeof confPays!=='function'||confPays(x,c)))return'bar';return'cp';}catch(e){return'bar';}}
/* the number that put it on the card: a born heir's is its own chance (wbOffOk: wbLegCap on confOf, no Coach scaling), a counter-punch's
   its raw read, everyone else's the honest number the board shows */
function obsClaim(x,path){try{if(path==='lab'||path==='spot'||path==='own')return confOf(x);if((path==='heir'||path==='bar')&&typeof confMktOn==='function'&&confMktOn(x)){const q=confMktOf(x);if(q!=null)return q;}   /* v3.5.71 · the market's number put it on */
    if(path==='heir'){const c0=confOf(x);return typeof wbLegCap==='function'?wbLegCap(x,c0):c0;}if(path==='cp')return confOf(x);
    return typeof pubConf==='function'?pubConf(x):(typeof coachOk==='function'?coachOk(x):x.cf);}catch(e){return null;}}
async function obsMeasure(force){const d=obsToday(),V=obsVoices();let sig;try{sig=(typeof ledgerSig==='function'?ledgerSig(V):String(V.length))+'|'+d;}catch(e){sig=V.length+'|'+d;}
  if(!force&&OBS.memo&&OBS.memo.sig===sig)return OBS.memo;if(OBS.busy)return OBS.busy;
  OBS.busy=(async()=>{try{const f62=typeof conf62From==='function'?conf62From():'2026-12-01',fG=typeof wbGutFrom==='function'?wbGutFrom():'2026-12-01';const from=f62<fG?f62:fG;
      const C=[];for(let i=0;i<V.length;i++){const x=V[i];if(x&&obsDay(x.date)>=from&&obsDay(x.date)<=d&&typeof CHARS!=='undefined'&&CHARS[x.voice])C.push(x);}
      const off=[],gut=[];let gutN=0,gutOff=0;const W=typeof window!=='undefined'?window:null;
      for(let i=0;i<C.length;i+=OBS_CHUNK){await obsIdle();const part=C.slice(i,i+OBS_CHUNK),cap=[];
        part.forEach(x=>{try{const dd=obsDay(x.date),o=dd>=f62&&typeof isOfficial==='function'&&isOfficial(x);if(o){const pa=obsPath(x);off.push(obsRow(x,obsClaim(x,pa),pa));}
          if(dd>=fG&&typeof wbGut==='function'&&wbGut(x)&&typeof coachOk==='function'){gutN++;if(o)gutOff++;cap.push({x,c:coachOk(x),o:!!o});}}catch(e){}});
        /* the same gut calls, read once more with the cap's start date out of reach, then put back (one synchronous slice): held back =
           official without the cap, not official with it */
        if(cap.length&&W){const had=Object.prototype.hasOwnProperty.call(W,'__GUT_FROM__'),prev=W.__GUT_FROM__;
          try{W.__GUT_FROM__='2099-12-31';cap.forEach(g=>{const er=typeof earnOn==='function'&&earnOn(obsDay(g.x.date));   /* (from EARN_FROM: against its gut number with no record behind it) */
              try{if(er)W.__NO_STANDARD__=true;g.u=coachOk(g.x);g.wo=obsDay(g.x.date)>=f62&&!!isOfficial(g.x);}catch(e){g.u=null;g.wo=false;}finally{if(er)delete W.__NO_STANDARD__;}gut.push(g);});}
          finally{if(had)W.__GUT_FROM__=prev;else{try{delete W.__GUT_FROM__;}catch(e){W.__GUT_FROM__=undefined;}}}}}
      const held=[];gut.forEach(({x,c,u,o,wo})=>{if(wo&&!o)held.push({...obsRow(x,c,'gut'),gut:u,honest:c,bar:obsGutBar({market:x.market==='moneyline'?'ml':x.market,voice:x.voice})});});
      /* the 62 floor governs the bar and the born heirs (wbOffOk reads the same confFloorFor); the other doors have rules of their own */
      const f=off.filter(r=>r.path==='bar'||r.path==='heir'||r.path==='own');
      const days=[];for(let dd=f62;dd<=d;dd=obsShift(dd,1)){const R=f.filter(r=>r.d===dd);const B=obsBand(R);days.push({d:dd,n:R.length,b62:R.filter(r=>r.p!=null&&r.p<0.70).length,w:B.w,l:B.l,u:B.u,wait:dd<d?R.filter(r=>!r.g).length:0});if(days.length>60)break;}
      const byV={};held.forEach(r=>{const o=byV[r.v]||(byV[r.v]={v:r.v,name:r.name,rows:[]});o.rows.push(r);});
      const paths=Object.keys(OBS_PATH).map(k=>{const R=off.filter(r=>r.path===k);if(!R.length)return null;const who={};R.forEach(r=>{who[r.name]=(who[r.name]||0)+1;});
        return{k,lab:OBS_PATH[k][0],rule:OBS_PATH[k][1],who:Object.entries(who).sort((a,b)=>b[1]-a[1]).map(([n,c])=>({name:n,n:c})),...obsBand(R)};}).filter(Boolean).sort((a,b)=>b.n-a.n);
      const waitBy={};off.forEach(r=>{if(r.d<d&&!r.g)waitBy[r.d]=(waitBy[r.d]||0)+1;});
      const LF=typeof LC_FROM!=='undefined'?LC_FROM:'2026-12-07';const castRows=[];for(let i=0;i<V.length;i++){const x=V[i];if(!x||!x.graded||x.clv==null||x.clvs==='mkt'||obsDay(x.date)>=LF||typeof CHARS==='undefined'||!CHARS[x.voice]||CHARS[x.voice].kid)continue;castRows.push(obsRow(x,null,''));}
      const line={from:LF,...obsLc(off.filter(r=>r.d>=LF)),hist:obsLc(off.filter(r=>r.d<LF)),cast:obsLc(castRows),today:off.filter(r=>r.d===d).length};
      const fM=typeof CONF_MKT_FROM!=='undefined'?CONF_MKT_FROM:'2026-12-12',fm=f.filter(r=>r.d>=fM);
      const M={sig,d,ts:Date.now(),from:f62,gutFrom:fG,n:C.length,off:off.length,f62n:f.length,all:obsBand(f),b62:obsBand(f.filter(r=>r.p!=null&&r.p<0.70)),b70:obsBand(f.filter(r=>r.p!=null&&r.p>=0.70)),days,
        mktFrom:fM,mktN:fm.length,mkt:obsBand(fm),mktb62:obsBand(fm.filter(r=>r.p!=null&&r.p<0.70)),
        card:obsBand(off),paths,line,wait:Object.entries(waitBy).sort((a,b)=>a[0]<b[0]?-1:1).map(([dd,n])=>({d:dd,n})),
        gutN,gutOff,held:{...obsBand(held),rows:held},heldBy:Object.values(byV).map(o=>({v:o.v,name:o.name,...obsBand(o.rows)})).sort((a,b)=>b.n-a.n),
        today:{off:off.filter(r=>r.d===d),f62:f.filter(r=>r.d===d),b62:f.filter(r=>r.d===d&&r.p!=null&&r.p<0.70),held:held.filter(r=>r.d===d)}};
      OBS.memo=M;return M;}catch(e){console.warn('observatory',e);return null;}finally{OBS.busy=null;}})();
  return OBS.busy;}
/* 📋 the grader: every call needs its game's final before it counts anywhere (records, the heirs' race, the Retreat, the Protocol). Finals
   land when that sport's board is open after the games end, or when an open ticket, the Telegram card or a live game asks the finals sweep
   for that day (shared.js mgRefresh). A day that finished with no board open and nothing open on it can be missed. Cheap: one pass. */
const OBS_GRADE_DAYS=10;
function obsGrader(d,V){const from=obsShift(d,-OBS_GRADE_DAYS),by={};
  (V||[]).forEach(x=>{if(!x||typeof CHARS==='undefined'||!CHARS[x.voice])return;const dd=obsDay(x.date);if(dd<from||dd>=d)return;const m=x.market==='moneyline'?'ml':x.market;if(m!=='ml'&&m!=='spread'&&m!=='total')return;
    const o=by[dd]||(by[dd]={d:dd,n:0,g:0,sp:{}});o.n++;if(x.graded)o.g++;const s=o.sp[x.sp]||(o.sp[x.sp]={n:0,g:0});s.n++;if(x.graded)s.g++;});
  const days=[];for(let i=OBS_GRADE_DAYS;i>=1;i--){const dd=obsShift(d,-i);const o=by[dd]||{d:dd,n:0,g:0,sp:{}};o.age=i;o.wait=o.n-o.g;
    o.holes=Object.entries(o.sp).map(([sp,s])=>({sp,n:s.n,wait:s.n-s.g})).filter(s=>s.wait>0).sort((a,b)=>b.wait-a.wait);days.push(o);}
  const short=o=>o.wait>Math.max(10,o.n*0.05);const holes=days.filter(o=>o.age>=2&&short(o)),fill=days.filter(o=>o.age===1&&short(o));
  const wait=days.reduce((s,o)=>s+o.wait,0),n=days.reduce((s,o)=>s+o.n,0);
  return{light:obsLightGrader({n,holes,fill,wait}),days,holes,fill,wait,n};}
function obsLightGrader(f){if(!f||!f.n)return{c:'w',why:'No calls in the last ten days to grade yet.'};const H=f.holes||[];
  if(H.length){const big=H.slice().sort((a,b)=>b.wait-a.wait)[0];const more=H.length-1;
    return{c:'r',why:`${obsShort(big.d)} never got its results: ${big.wait.toLocaleString('en-US')} of ${big.n.toLocaleString('en-US')} calls are still waiting${more?`, and ${more} more day${more>1?'s are':' is'} short`:''}.`};}
  if((f.fill||[]).length)return{c:'y',why:`Yesterday's results are still coming in: ${f.fill[0].wait.toLocaleString('en-US')} calls waiting on a final.`};
  return{c:'g',why:`Every call from the last ${OBS_GRADE_DAYS} days has its result${f.wait?` (${f.wait} stragglers)`:''}.`};}
function obsBar(d,M){const on=d>=(typeof conf62From==='function'?conf62From():'2026-12-01');if(!M)return{light:{c:'w',why:'Measuring every official pick since Dec 1…'},pending:true,on};
  /* v3.5.71 · from Dec 12 the floor reads the market's number: the light judges the picks since the switch */
  if(M.mktFrom&&d>=M.mktFrom&&M.mkt)return{light:obsLightBar({on,from:M.mktFrom,w:M.mkt.w,l:M.mkt.l,u:M.mkt.u,say:M.mkt.say,hit:M.mkt.hit,b62:M.mktb62}),on,M};
  return{light:obsLightBar({on,from:M.from,w:M.all.w,l:M.all.l,u:M.all.u,say:M.all.say,hit:M.all.hit,b62:M.b62}),on,M};}
function obsGut(d,M){const on=d>=(typeof wbGutFrom==='function'?wbGutFrom():'2026-12-01');if(!M)return{light:{c:'w',why:'Reading every gut call since Dec 1…'},pending:true,on};
  return{light:obsLightGut({on,held:M.held}),on,M};}

/* 🎞 the Film Room (desk-film.js keeps d4.film) */
function obsMemory(d){const S=obsGet(typeof MEM_KEY!=='undefined'?MEM_KEY:'d4.mem',null);const rows=[];
  if(S&&S.by)obsOrder(Object.keys(S.by)).forEach(v=>{const r=S.by[v];if(!r)return;const st=Object.entries(r.standing||{});
    rows.push({v,name:obsName(v),n:r.n,benched:st.filter(([k,x])=>x.st==='benched').map(([k,x])=>({k,...x})),notice:st.filter(([k,x])=>x.st==='notice').map(([k,x])=>({k,...x})),back:st.filter(([k,x])=>x.st==='back').map(([k,x])=>({k,...x})),
      habits:r.habits||[],earned:r.earned||[],moments:r.moments||{},heirs:r.heirs||[],words:r.words||[]});});
  rows.sort((a,b)=>(b.benched.length-a.benched.length)||(b.notice.length-a.notice.length)||(b.n-a.n));
  /* today: the calls memory moves the most (needs the beliefs from obsMeasure) */
  let moves=[];try{if(S&&typeof memMoves==='function')moves=memMoves(d,8).map(o=>({...o,name:obsName(o.v)}));}catch(e){}
  const T=S&&S.trial||null;const B=S&&S.bite||null;const G=S&&S.gates||{};
  return{light:obsLightMemory({ranD:S&&S.d,d,trial:T}),ranD:S&&S.d||null,rows,moves,trial:T,bite:B,gates:G,tot:S&&S.tot||null,
    K:{bench:typeof MEM_BENCH!=='undefined'?MEM_BENCH:0.06,notice:typeof MEM_NOTICE!=='undefined'?MEM_NOTICE:0.04,lane:typeof MEM_LANE_N!=='undefined'?MEM_LANE_N:40}};}
function obsFilm(d,V){const FS=obsGet(typeof FR_KEY!=='undefined'?FR_KEY:'d4.film',null);const rows=[],events=[];const from=obsShift(d,-OBS_JOURNAL_DAYS);const TD=typeof FR_TRIAL_DAYS!=='undefined'?FR_TRIAL_DAYS:14;
  if(FS&&FS.by)obsOrder(Object.keys(FS.by)).forEach(v=>{const x=FS.by[v];if(!x||!x.film)return;const F=x.film;
    const trial=x.trial?{since:x.trial.since,day:Math.max(1,Math.min(TD,obsDays(x.trial.since,d)+1)),of:TD,decide:obsShift(x.trial.since,TD),fixes:x.trial.fixes||[],fw:x.trial.fw||null}:null;
    const walk=x.adopted?{since:x.adopted.since,fixes:x.adopted.fixes||[],live:x.adopted.live||null}:null;
    let lines=[];try{lines=typeof frWriteUp==='function'?frWriteUp(F):[];}catch(e){}
    rows.push({v,name:obsName(v),F,trial,walk,lines,watch:typeof FR_WATCH!=='undefined'&&FR_WATCH.has(v),st:walk?'walk':trial?'trial':'none'});
    (x.story||[]).forEach(s=>{if(s&&s.d>=from)events.push({d:s.d,e:'film',t:`🎞 ${obsName(v)}: ${s.t}`});});});
  rows.sort((a,b)=>((b.st!=='none')-(a.st!=='none'))||((b.F.n||0)-(a.F.n||0)));
  /* what it would sit out today: calls that a best version on trial (or adopted) skips */
  const sit=[];const skipOf=(x,fixes)=>{try{if(typeof frRow!=='function'||typeof frHit!=='function')return null;const R=frRow(x,null);if(!R)return null;return fixes.find(f=>frHit(f,R,null))||null;}catch(e){return null;}};
  (V||[]).forEach(x=>{if(!x||obsDay(x.date)!==d)return;const r=rows.find(r=>r.v===x.voice&&(r.trial||r.walk));if(!r)return;const fx=(r.walk||r.trial).fixes.filter(f=>f.kind==='spot');const f=skipOf(x,fx);
    if(f)sit.push({v:x.voice,name:r.name,pick:x.pick,price:x.price,game:x.game,lab:f.label,live:!!r.walk});});
  const trials=rows.filter(r=>r.trial).map(r=>({fwPass:r.trial.fw?r.trial.fw.pass:0,fwDelta:r.trial.fw?r.trial.fw.delta:null,decide:r.trial.decide})),walks=rows.filter(r=>r.walk).map(r=>({livePass:r.walk.live?r.walk.live.pass:0,liveDelta:r.walk.live?r.walk.live.delta:null}));
  const tot=k=>rows.reduce((s,r)=>s+((r.F&&r.F[k])||0),0);
  return{light:obsLightFilm({ranD:FS&&FS.d,d,trials,walks,studied:rows.length,tried:tot('tried')}),ranD:FS&&FS.d||null,rows,sit,events,team:FS&&FS.team||null,n:tot('n'),tried:tot('tried'),held:tot('held'),died:tot('died'),K:{days:TD}};}
/* 📉 the line check, from the last measure */
function obsLine(d,M){const LF=typeof LC_FROM!=='undefined'?LC_FROM:'2026-12-07';if(!M||!M.line)return{light:{c:'w',why:'Reading every official pick and its closing line…'},pending:true,from:LF};
  return{light:obsLightLine(M.line),L:M.line,from:LF};}
/* everything at once (the bar and the cap from the last measure, or pending) */
function obsLab(d){const L=obsGet(typeof LAB_KEY!=='undefined'?LAB_KEY:'d4.lab',null);const say=c=>{try{return typeof labSay==='function'?labSay(c):c.key;}catch(e){return c.key;}};
  const cands=L&&L.cands?Object.values(L.cands).map(c=>({...c,say:say(c)})):[];const run=L&&L.runs&&L.runs.length?L.runs[L.runs.length-1]:null;
  const first=cands.reduce((m,c)=>!m||c.found<m?c.found:m,null);const today=(L&&L.d===d&&L.today)||[];
  const door=L&&L.door&&L.door.d===d?L.door.picks||[]:[];const ev=(L&&Array.isArray(L.events)?L.events:[]).filter(e=>e&&e.d&&obsDays(e.d,d)<=OBS_JOURNAL_DAYS);
  const tell=e=>{try{return typeof labEventSay==='function'?labEventSay(e,L):String(e.k||e.e);}catch(_){return String(e.k||e.e);}};
  const events=ev.map(e=>({d:e.d,e:'lab',door:typeof labDoorEvent==='function'&&labDoorEvent(e),t:`🔬 The Lab ${e.e==='run'?'':'· '}${tell(e)}.`}));
  return{light:obsLightLab({ranD:L&&L.d,d,cands,first,proc:L&&L.process}),ranD:L&&L.d||null,run,cands,proc:L&&L.process||null,arc:L&&L.arc||null,today,first,door,events};}
function obsCollect(){const d=obsToday(),now=Date.now(),V=obsVoices(),S=obsRtState();const M=OBS.memo&&OBS.memo.d===d?OBS.memo:null;
  const E={genome:obsGenome(d,now,V),shadow:obsShadow(d,S),retreat:obsRetreat(d,S,V),film:obsFilm(d,V),protocol:obsProtocol(d,S,V),bar:obsBar(d,M),gut:obsGut(d,M),line:obsLine(d,M),memory:obsMemory(d),lab:obsLab(d),grader:obsGrader(d,V)};
  const L={};OBS_ALL.forEach(([k])=>{L[k]=E[k].light;});return{d,now,E,L,verdict:obsVerdict(L),log:obsLog(),measured:!!M};}
/* the daily log: what each light read (the last read of the day wins) and a few numbers */
function obsLog(){const L=obsGet(OBS_LOG_KEY,[]);return Array.isArray(L)?L:[];}
function obsLogWrite(D){try{if(!D||!D.measured)return;const L=(typeof get==='function'?get(OBS_LOG_KEY,[]):obsLog())||[];const e={d:D.d,ts:D.now,L:{},k:{}};OBS_ALL.forEach(([k])=>{if(D.L[k])e.L[k]=D.L[k].c;});
    const M=D.E.bar.M;if(M)e.k={off:M.off,w:M.all.w,l:M.all.l,u:M.all.u,held:M.held.n,heldU:M.held.u};e.k.tried=D.E.genome.tried;e.k.wait=D.E.grader.wait;e.k.film=D.E.film.rows.filter(r=>r.trial).length;e.k.vers=D.E.shadow.n;e.k.trials=D.E.retreat.rows.filter(r=>r.trial).length;
    const out=(Array.isArray(L)?L:[]).filter(x=>x&&x.d!==D.d);out.push(e);out.sort((a,b)=>a.d<b.d?-1:1);if(typeof set==='function')set(OBS_LOG_KEY,out.slice(-OBS_LOG_MAX));}catch(e){}}

/* ───────────────────────── the screen ───────────────────────── */
const obsLampHtml=(c,big)=>`<i class="obL ${c||'w'}${big?' big':''}" aria-hidden="true"></i>`;
const obsWord=c=>(OBS_LAMP[c]||OBS_LAMP.w).word;
function obsPulseHtml(log,eng,d){const P=obsPulse(log,eng,d);const seen=P.filter(x=>x.c).length;
  return`<div class="obPulse" title="What this light read on each of the last ${OBS_PULSE} days">${P.map(x=>`<span class="pd ${x.c||'none'}" title="${obsShort(x.d)}: ${x.c?obsWord(x.c):'no reading'}"></span>`).join('')}<em>${seen?`last ${OBS_PULSE} days · ${P.filter(x=>x.c==='g').length} green`:'the pulse fills in one day at a time'}</em></div>`;}
function obsRules(id,title,items){return`<details class="obRules" data-k="${id}"${OBS.open.has(id)?' open':''} ontoggle="obsToggle(this)"><summary>${obsEsc(title||'The rules it plays by')}</summary><ol>${items.map(t=>`<li>${t}</li>`).join('')}</ol></details>`;}
function obsCardTop(k,ico,name,light,ran,now){return`<div class="obTop"><div class="obNm">${obsLampHtml(light.c,true)}<div><h3>${ico} ${obsEsc(name)}</h3><span class="obSt ${light.c}">${obsWord(light.c)}</span></div></div>${ran?`<span class="obRan">${obsEsc(ran)}</span>`:''}</div>
  <p class="obWhy">${obsEsc(light.why)}</p>`;}
const obsBarHtml=(p,cls,lab)=>`<span class="obBar ${cls||''}"><i style="width:${Math.round(Math.max(0,Math.min(1,p))*100)}%"></i></span>${lab?`<small>${lab}</small>`:''}`;
function obsToday2(html){return`<div class="obToday"><b>Today</b>${html}</div>`;}
const obsPickLine=r=>`<li><b>${obsEsc(r.name)}</b> · ${obsEsc(r.pick||'')} ${obsEsc(obsPrice(r.price))}${r.p!=null?` · ${obsPct(r.p)}`:''}${r.game?` <span class="dim">${obsEsc(String(r.game).replace('@',' at '))}</span>`:''}</li>`;

function obsGenomeHtml(G,D){const now=D.now,d=D.d;const top=G.race.slice(0,6);
  const ran=G.ran?`ran ${obsAgo(G.ran,now)}`:G.failTs?`failed ${obsAgo(G.failTs,now)}`:'not run yet';
  return`<section class="obCard" id="ob-genome">${obsCardTop('genome','🧬','The Genome',G.light,ran,now)}
  <p class="obWhat">Every character × market is a bloodline: a champion (the settings that make its confidence today) and two heirs reading every game in the shadows, each with some of its 8 genes moved. An heir takes the chair only after it beats the champion on games it was never tuned on.</p>
  <div class="obStats"><div><b>${G.cells}</b><small>bloodlines</small></div><div><b>${G.tried.toLocaleString('en-US')}</b><small>versions tried${G.space?` of ${G.space.toLocaleString('en-US')} possible each`:''}</small></div><div><b>${G.gens}</b><small>generations turned</small></div><div><b>${G.shadow}</b><small>heirs reading now</small></div></div>
  <div class="obH">Race to the crown</div>
  ${top.length?`<div class="obRace">${top.map(r=>`<div class="obRr${r.ready?' ready':r.eta?' near':''}"><div class="obRn"><b>${obsEsc(r.name)}</b> <span>${obsEsc(OBS_MK[r.m]||r.m)} · Gen ${r.gen}</span>${r.ready?'<em>clears every bar</em>':r.eta?`<em class="eta">takes the chair ${obsShort(r.eta)} if it holds</em>`:''}</div>
      <div class="obRb"><label>Edge</label>${obsBarHtml(r.pz,r.z>=r.bar?'ok':r.z<0?'neg':'')}<small>${obsSgn(r.z,1)}σ of ${r.bar.toFixed(1)}σ</small></div>
      <div class="obRb"><label>Games</label>${obsBarHtml(r.pn,r.pn>=1?'ok':'')}<small>${r.n} of ${G.K.minN}</small></div>
      <div class="obRb"><label>Days</label>${obsBarHtml(r.pd,r.pd>=1?'ok':'')}<small>${r.days} of ${G.K.minDays}</small></div>
      ${r.book||r.kind||r.du!=null?`<div class="obRk">${[r.book&&r.book.why?`Its book: “${obsEsc(r.book.why)}”`:'',r.kind?obsEsc(r.kind):'',r.du!=null&&r.du!==0?`its official picks ${obsSgn(r.du)}u against the champion's`:''].filter(Boolean).join(' · ')}</div>`:''}</div>`).join('')}</div>`:'<p class="obNone">No heirs reading yet. They\'re born the first time each bloodline runs.</p>'}
  ${(()=>{const near=G.race.find(r=>r.ready)||G.race.find(r=>r.eta);
    const nx=near?`<p>Next up: ${obsEsc(near.name)}'s ${obsEsc(OBS_MK[near.m]||near.m)}. ${near.ready?'An heir has cleared every bar and takes the chair at the next run.':`An heir clears the edge and the games, and takes the chair ${obsShort(near.eta)} if it holds.`}</p>`:'';
    return obsToday2((G.todayCalls.length?`<p>${G.todayCalls.length} of today's calls were made by a promoted generation (${G.promoted.map(c=>`${obsEsc(c.name)}'s ${obsEsc(OBS_MK[c.m]||c.m)}, Gen ${c.gen}`).join('; ')}), so their numbers come from the new settings:</p><ul class="obPicks">${G.todayCalls.slice(0,5).map(obsPickLine).join('')}</ul>`
      :G.promoted.length?`<p>${G.promoted.map(c=>`${obsEsc(c.name)}'s ${obsEsc(OBS_MK[c.m]||c.m)} run on Generation ${c.gen}`).join(', ')}; none of them has a call today.</p>`
      :'<p>Every bloodline still runs on its original settings, so today\'s numbers are the original ones.</p>')+nx);})()}
  ${obsRules('genome','How an heir takes the chair',[`Each bloodline keeps two heirs in the shadows. An heir is the champion with one gene moved, two moved, a leap of three or four, or a child of an heir that's already ahead. The 8 genes: how much it trusts its own read, how much it leans on the market, how strongly it holds its beliefs, how fast it forgets, how fast it learns, how stubborn its calibration is, how much its beliefs weigh, how much recent form moves it.`,
    `Every heir re-reads every game walk-forward: each day predicted only from the days before it, graded like everyone, never posted.`,
    `It takes the chair only when all three bars are cleared: ${G.K.minN}+ games it was never tuned on, at least ${G.K.minDays} days, and an edge of ${G.K.bar}σ plus ${G.K.luck}σ for every doubling of heirs tried (try enough heirs and one looks brilliant by luck). Its official picks also can't make more than a unit less than the champion's.`,
    `A clearly worse heir retires and a new one is born, so two are always reading. The old champion retires to the family tree with its record. Records never change.`,
    `The light: 🟢 a generation turned in the last ${OBS_JOURNAL_DAYS} days, an heir cleared every bar, or an heir is reading better than its champion on 30+ unseen games · 🟡 it ran and nothing's better yet · 🔴 its last run failed or it hasn't run in 30 hours.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'genome',d)}<button class="obGo" onclick="obsGoGen('race')">Every heir ↗</button></div></section>`;}

function obsShadowHtml(Sh,D){const d=D.d;const ran=Sh.ranD?`last replay ${obsShort(Sh.ranD)}`:'no replay yet';
  return`<section class="obCard" id="ob-shadow">${obsCardTop('shadow','🌙','The Shadow League',Sh.light,ran,D.now)}
  <p class="obWhat">Every night the Desk is open, thousands of versions of the cast replay the whole ledger as if it were happening again, each judged only on what was known the day before. It's the scouting department for the Retreat: it changes nothing live.</p>
  <div class="obStats"><div><b>${(Sh.n||0).toLocaleString('en-US')}</b><small>versions replayed${Sh.ranD?` on ${obsShort(Sh.ranD)}`:''}</small></div><div><b>${Sh.qual}</b><small>characters with a better walk</small></div><div><b>${Sh.tries.length}</b><small>of its finds on trial now</small></div></div>
  ${Sh.top.length?`<div class="obH">Its best finds</div><ol class="obList">${Sh.top.slice(0,6).map(t=>`<li><b>${obsEsc(t.name)}</b>: ${obsEsc(t.lab)}<div class="dim">${obsSgn(t.hold)}u on the newest days it never saw · ${obsSgn(t.fit)}u on the older days · skips ${t.pass} calls${t.twin!=null&&t.ktwin!=null?` · twin ${obsPct(t.twin)} → ${obsPct(t.ktwin)}`:''}</div></li>`).join('')}</ol>`:''}
  ${obsToday2(`<p>Nothing live changes from a replay. ${Sh.tries.length?`Its finds being tried now: ${Sh.tries.map(t=>`${obsEsc(t.name)} (${obsEsc(t.lab)}, since ${obsShort(t.since)})`).join(', ')}.`:Sh.top.length?'Its best finds become a character\'s next trial at its next look in the mirror.':'When it finds a version that wins on days it never saw, that version becomes the character\'s next trial.'}</p>`)}
  ${obsRules('shadow','How a version qualifies',[`The versions: every character × every mix of six outlooks. Own read (stop seconding its twin unless the spot is proven), No heavy chalk, No long shots, Lane diet (drop the lanes that keep costing it), Mentor lesson (in a weak lane, play only when that lane's Sniper agrees), Puck-line owner (NHL puck-line dogs only for the character that wins them).`,
    `It needs 60+ graded calls. Each version is fit on the older 70% of a character's graded days and judged on the newest 30%, and it has to save units on both, skipping at least 12 calls on the older days and 4 on the newest.`,
    `It can't skip more than half its calls (that's retiring, not a new walk), and it can't push its twin score up more than 3 points.`,
    `Each outlook in a version costs it a quarter unit in the ranking, a luck tax on stacking more of them.`,
    `The best qualifier becomes that character's next 14-day Retreat trial. The light: 🟢 its last replay found at least one qualifier · 🟡 it ran and found none (the safe outcome) · 🔴 no replay in 3+ days.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'shadow',d)}</div></section>`;}

function obsRetreatHtml(R,D){const d=D.d,K=R.K;const ran=R.ranD?`last look ${obsShort(R.ranD)}`:'no look yet';
  const meter=(x,lo,hi,mark)=>{const p=v=>Math.max(0,Math.min(1,(v-lo)/(hi-lo)))*100;return`<span class="obMeter"><i class="z" style="left:${p(0)}%"></i><i class="a" style="left:${p(K.adopt)}%"></i><i class="dr" style="left:${p(mark)}%"></i>${x!=null?`<b style="left:${p(x)}%"></b>`:''}</span>`;};
  const row=r=>{const tw=r.twin?`<span class="obTw"><span class="obBar ${r.twin.pct>K.twin?'hot':''}"><i style="width:${Math.round(r.twin.pct*100)}%"></i></span><small>${obsPct(r.twin.pct)} like ${obsEsc(r.twin.name)}</small></span>`:'<span class="obTw"><small class="dim">no twin</small></span>';
    let body='';
    if(r.walk){const L=r.walk.live||{};body=`<div class="obChip walk">Walks: ${obsEsc(r.walk.lab)} · since ${obsShort(r.walk.since)}</div>${meter(L.pass?L.delta:null,K.revert-1,K.adopt+2,K.revert)}<div class="dim">${L.pass?`${L.pass} calls skipped since · skipping them: ${obsSgn(L.delta)}u`:'none of the calls it skipped has been graded yet'} · reverts at ${obsSgn(K.revert,0)}u</div>`;}
    else if(r.trial){const F=r.trial.fw||{};body=`<div class="obChip trial">${r.watch?'Notes-only trial':'On trial'}: ${obsEsc(r.trial.lab)} · day ${r.trial.day} of ${r.trial.of} · decides ${obsShort(r.trial.decide)}</div>${meter(F.pass?F.delta:null,K.drop-1,K.adopt+2,K.drop)}<div class="dim">${F.pass?`${F.pass} calls it would have skipped so far · skipping them: ${obsSgn(F.delta)}u`:'none of the calls it would skip has been graded yet'}${r.watch?' · the Brain keeps its walk either way':''}</div>`;}
    else body=`<div class="obChip ${r.watch?'watch':'look'}">${r.watch?'Watch only: it\'s winning as it is':'Looking: no better version of it yet'}</div>`;
    const lanes=[r.weak?`weak lane: ${obsEsc(String(r.weak.k).replace(/\|/g,' '))} (${r.weak.w}-${r.weak.l}, ${obsSgn(r.weak.u)}u)`:'',r.sniper?`locked Sniper lane: ${obsEsc(String(r.sniper.k).replace(/\|/g,' '))}`:''].filter(Boolean).join(' · ');
    const nx=r.nextLook?`next look ${obsShort(r.nextLook)}`:'';const id='rt-'+r.v;
    return`<div class="obRt"><div class="obRtH"><b>${obsEsc(r.name)}</b>${tw}</div>${body}
      ${r.story||lanes?`<details class="obIn" data-k="${obsEsc(id)}"${OBS.open.has(id)?' open':''} ontoggle="obsToggle(this)"><summary>In its own words${nx?` · ${nx}`:''}</summary>${r.story?`<div class="obStory">“${obsEsc(r.story.t)}” <span class="dim">${obsShort(r.story.d)}</span></div>`:''}${lanes?`<div class="dim">${lanes}</div>`:''}</details>`:nx?`<div class="dim">${nx}</div>`:''}</div>`;};
  return`<section class="obCard" id="ob-retreat">${obsCardTop('retreat','🧘','The Retreat',R.light,ran,D.now)}
  <p class="obWhat">Once a week each character looks in the mirror: who it copies, where it keeps losing, how much it leans on favorites. If the Shadow League found a better version of it, it tries that new walk for ${K.days} days in the shadows, and adopts it only if it would have saved money.</p>
  <div class="obStats"><div><b>${R.rows.filter(r=>r.trial).length}</b><small>on a ${K.days}-day trial</small></div><div><b>${R.rows.filter(r=>r.walk).length}</b><small>walking a new outlook</small></div><div><b>${R.rows.filter(r=>r.twin&&r.twin.pct>K.twin).length}</b><small>twin score over ${obsPct(K.twin)}</small></div></div>
  <div class="obKey"><span><i class="k0"></i>even</span><span><i class="ka"></i>adopt line: ${obsSgn(K.adopt,0)}u saved, ${K.pass}+ calls skipped</span><span><i class="kd"></i>drop line ${obsSgn(K.drop,0)}u (revert ${obsSgn(K.revert,0)}u once adopted)</span><span><i class="kb"></i>where it stands</span></div>
  ${R.rows.length?R.rows.map(row).join(''):'<p class="obNone">No character has looked in the mirror yet.</p>'}
  ${obsToday2(R.sat.length?`<p>An adopted walk kept these calls off the card today:</p><ul class="obPicks">${R.sat.slice(0,8).map(r=>`<li><b>${obsEsc(r.name)}</b> · ${obsEsc(r.pick||'')} ${obsEsc(obsPrice(r.price))} <span class="dim">${obsEsc(r.why)}</span></li>`).join('')}</ul>`
    :`<p>Nothing live changed: ${R.rows.some(r=>r.walk)?'no call today fell under an adopted walk':'trials run in the shadows, and no character has adopted a walk yet'}.</p>`)}
  ${obsRules('retreat','What makes a retreat',[`The mirror, once a week (sooner after a −5u slide over 21 days, or when it agrees with its twin more than ${obsPct(K.twin)} of the time): its twin, its Noise and Trap lanes, its lean on favorites, its last 21 days.`,
    `If the Shadow League has a qualifying version of it, it starts a ${K.days}-day trial. Nothing live changes during a trial.`,
    `Adopted only if, after ${K.days} days, the calls it would have skipped lost ${K.adopt}+ units (with ${K.pass}+ of them) and its twin score didn't rise more than 3 points. Dropped early at ${obsSgn(K.drop,0)}u. A dropped version can't come back for ${K.cool} days.`,
    `After adoption the outlook only touches calls dated after that day, so records never change. It reverts on its own if the skipped calls would have won ${-K.revert} units.`,
    `Locks: a Sniper lane is never touched, a Steady lane is never thinned, and the Brain only watches (it's winning as it is).`,
    `The light: 🟢 an adopted walk or a trial is saving money · 🟡 trials running, nothing saved yet · 🔴 an adopted walk is giving units back, or no look in 3+ days · ⚪ nobody on trial yet.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'retreat',d)}<button class="obGo" onclick="obsGoGen('dna')">Character pages ↗</button></div></section>`;}

function obsProtocolHtml(P,D){const d=D.d,K=P.K;const ran=P.ranD?`last run ${obsShort(P.ranD)}`:'not run yet';
  const row=r=>{const F=r.fw||{},sim=Math.round((r.w||0)*100);
    return`<div class="obRt"><div class="obRtH"><b>${obsEsc(r.name)}</b><span class="obChip ${r.st==='own'?'walk':'trial'}">${r.st==='own'?`Own recipe since ${obsShort(r.since)}`:`On trial · day ${r.day} of ${r.of}`}</span></div>
      <div class="obMix"><span style="width:${sim}%">Sim ${sim}%</span><span style="width:${100-sim}%">Price ${100-sim}%</span></div>
      <div class="dim">${F.n?`${F.n} new calls · Brier ${F.brier!=null?F.brier.toFixed(3):'—'} vs the shared ${F.cur!=null?F.cur.toFixed(3):'—'} (${F.gain>=0?'better':'worse'} by ${Math.abs(F.gain||0).toFixed(3)}; needs ${K.gain.toFixed(3)} better on ${K.min}+) · said ${obsPct(F.say)}, hit ${obsPct(F.hit)}`:r.hold?`fit on its older days, it beat the shared recipe on its newest ${r.hold.n} calls (Brier ${(+r.hold.brier||0).toFixed(3)} vs ${(+r.hold.cur||0).toFixed(3)}); the forward count starts now`:'the forward count starts tomorrow'}</div></div>`;};
  return`<section class="obCard" id="ob-protocol">${obsCardTop('protocol','🎚','The Confidence Protocol',P.light,ran,D.now)}
  <p class="obWhat">Every character's % used to start from the same blend (half the Sim, half the price) and one shared calibration. The Protocol fits each character its own recipe and its own calibration, then makes it prove, on calls it hasn't seen, that its % is more honest than the shared one.</p>
  <div class="obStats"><div><b>${P.rows.filter(r=>r.st==='trial').length}</b><small>recipes on trial</small></div><div><b>${P.rows.filter(r=>r.st==='own').length}</b><small>characters on their own recipe</small></div><div><b>${P.todayOwn}</b><small>of today's calls on an own recipe</small></div></div>
  ${P.rows.length?P.rows.map(row).join(''):'<p class="obNone">No recipe on trial yet.</p>'}
  ${obsToday2(P.todayOwn?`<p>${P.todayOwn} of today's calls carry a character's own recipe instead of the shared one.</p>`:'<p>Nothing live changed: every call today carries the shared recipe. Trials run beside it.</p>')}
  ${obsRules('protocol','How a recipe earns the job',[`A recipe is two things: how much the character leans on the Sim's chance against the price (0%, 25%, 50%, 75% or 100% Sim), and its own calibration (its 65% judged by how often its own 65% calls win).`,
    `Fit on the older 70% of its days (150+ graded calls), it must beat the shared recipe on the newest 30% to start a trial.`,
    `On trial it runs beside the live % for ${K.days} days and changes nothing. It replaces the live % only if, on ${K.min}+ new calls, its Brier score is ${K.gain.toFixed(3)}+ lower. It's dropped if it's ${Math.abs(K.drop).toFixed(3)} worse, and it goes back to the shared recipe on its own if it slips that far later.`,
    `Brier score: the average squared miss between the % it said and what happened (0 is perfect; lower is better). It rewards a % that means what it says.`,
    `The 62% official bar never moves. The Protocol only changes what % a character honestly carries.`,
    `The light: 🟢 an own recipe or a trial is better calibrated · 🟡 trials running, none clearly better · 🔴 an own recipe is reading worse · ⚪ no trial yet.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'protocol',d)}</div></section>`;}

function obsBarHtml2(B,D){const d=D.d;const M=B.M;
  if(!M)return`<section class="obCard" id="ob-bar">${obsCardTop('bar','📏','The 62% Bar',B.light,'measuring…',D.now)}<p class="obWhat">From the Dec 1 card a pick is official when its number is 62% or higher, in every sport and market.</p><div class="obWait"><i></i> Reading every official pick since Dec 1…</div></section>`;
  const mx=Math.max(1,...M.days.map(x=>x.n)),wt=M.wait.reduce((s,x)=>s+x.n,0);
  return`<section class="obCard" id="ob-bar">${obsCardTop('bar','📏','The 62% Bar',B.light,`${M.off} official picks since ${obsShort(M.from)}`,D.now)}
  <p class="obWhat">From the Dec 1 card a pick goes official when its number is 62% or higher: a founder's honest number (${typeof earnOn==='function'&&earnOn(d)?'earned by its own record: no cap since '+obsShort(earnFrom()):'after the honest standard, and for gut calls the cap'}), a born heir's own measured chance. From Dec 12 that number is the market's own no-vig chance for the side (your call, Dec 11), and the card shows it, so what a pick claims is what the price says.${typeof seatOn==='function'&&seatOn(d)?' From Dec 27 it is the character\'s own number, held to its own record (your call, Dec 27: "we don\'t care what the market feels"), and the four Best 3 spots have a door of their own.':''} This reads whether those picks hit what they claimed, and whether the 62–70 band is paying; the light judges the picks since the switch.</p>
  ${M.mktFrom&&M.mktN?`<p class="obNote">Since ${obsShort(M.mktFrom)}, on the market's number: ${M.mkt.w}–${M.mkt.l}${M.mkt.pu?`–${M.mkt.pu}`:''}, ${obsSgn(M.mkt.u)}u, ${obsPct(M.mkt.say)} claimed → ${obsPct(M.mkt.hit)} hit (${M.mktN} pick${M.mktN===1?'':'s'}).</p>`:''}
  <div class="obStats"><div><b>${M.all.w}–${M.all.l}${M.all.pu?`–${M.all.pu}`:''}</b><small>${M.f62n} picks at the 62% floor since ${obsShort(M.from)}</small></div><div><b class="${M.all.u>=0?'up':'dn'}">${obsSgn(M.all.u)}u</b><small>at their prices</small></div><div><b>${obsPct(M.all.say)} → ${obsPct(M.all.hit)}</b><small>claimed → hit</small></div></div>
  <div class="obDays">${M.days.map(x=>`<div title="${obsShort(x.d)}: ${x.n} at the floor (${x.b62} between 62% and 70%) · ${x.w}–${x.l}, ${obsSgn(x.u)}u${x.wait?` · ${x.wait} still waiting on a result`:''}"><span class="t" style="height:${(x.n-x.b62)/mx*100}%"></span><span class="b" style="height:${x.b62/mx*100}%"></span><em>${obsShort(x.d).replace(/^[A-Za-z]+ /,'')}</em><small${x.wait?' class="wt"':''}>${x.n?x.n:''}${x.wait?'*':''}</small></div>`).join('')}</div>
  <div class="obKey"><span><i class="kt"></i>70% and up</span><span><i class="kg"></i>62–70%, the band the rule opened</span>${M.days.some(x=>x.wait)?'<span>* still waiting on results</span>':''}</div>
  <div class="obBands"><div><small>62–70%</small><b>${M.b62.w}–${M.b62.l}</b><span class="${M.b62.u>=0?'up':'dn'}">${obsSgn(M.b62.u)}u</span><em>claimed ${obsPct(M.b62.say)} · hit ${obsPct(M.b62.hit)}</em></div><div><small>70% and up</small>${M.b70.n?`<b>${M.b70.w}–${M.b70.l}</b><span class="${M.b70.u>=0?'up':'dn'}">${obsSgn(M.b70.u)}u</span><em>claimed ${obsPct(M.b70.say)} · hit ${obsPct(M.b70.hit)}</em>`:`<b>0</b><em>no pick at the floor has claimed 70% or more since ${obsShort(M.from)}</em>`}</div></div>
  ${M.paths.length?`<div class="obH">Every door onto the official card</div><table class="obT obDoors"><tr><th>Door</th><th>Picks</th><th>Went</th><th>Units</th></tr>${M.paths.map(p=>`<tr><td><b>${obsEsc(p.lab)}</b><span>${obsEsc(p.rule)}${p.who.length?` · ${p.who.slice(0,3).map(x=>`${obsEsc(x.name)} ${x.n}`).join(', ')}${p.who.length>3?` +${p.who.length-3} more`:''}`:''}</span></td><td>${p.n}</td><td>${p.w}–${p.l}${p.pu?`–${p.pu}`:''}</td>${p.g?`<td class="${p.u>=0?'up':'dn'}">${obsSgn(p.u)}u</td>`:'<td class="dim">none graded</td>'}</tr>`).join('')}<tr class="tot"><td><b>The whole official card</b></td><td>${M.off}</td><td>${M.card.w}–${M.card.l}${M.card.pu?`–${M.card.pu}`:''}</td><td class="${M.card.u>=0?'up':'dn'}">${obsSgn(M.card.u)}u</td></tr></table>`:''}
  ${wt?`<p class="obNote">${wt} official pick${wt>1?'s':''} from earlier days ${wt>1?'are':'is'} still waiting on a result (${M.wait.map(x=>`${obsShort(x.d)}: ${x.n}`).join(', ')}). ${wt>1?'They count':'It counts'} once ${wt>1?'their games are':'its game is'} graded; see Results coming in, below.</p>`:''}
  ${obsToday2(M.today.f62.length?`<p>${M.today.f62.length} pick${M.today.f62.length>1?'s':''} at the 62% floor today${M.today.b62.length?`; ${M.today.b62.length} of them sit between 62% and 70%, the band the rule opened:`:', all 70% or higher.'}</p>${M.today.b62.length?`<ul class="obPicks">${M.today.b62.slice(0,8).map(obsPickLine).join('')}</ul>`:''}`
    :M.today.off.length?`<p>${M.today.off.length} official pick${M.today.off.length>1?'s':''} today, none through the 62% floor.</p>`:'<p>No official picks yet today.</p>')}
  ${obsRules('bar','The rule',[`From the Dec 1 card: official at 62% or higher, in every sport and market, with no step-down. Nov 30 and earlier keep the floors they were graded under.`,
    `Under 70% a pick must also be priced ${typeof CONF_PAY_MIN!=='undefined'?CONF_PAY_MIN:-150} or longer and be worth its price.`,
    `A founder's number is its honest number: ${typeof earnOn==='function'&&earnOn(d)?'its confidence moved up or down by its own record in that sport, bet, price and with that team':'its confidence capped at what its record backs and, for gut calls, the gut cap'}. A born heir's number is its own measured chance (it skips the Coach's scaling), held to the same 62% floor.`,
    `Some doors have rules of their own and aren't counted in the bar's record: gut calls (75% on a moneyline, 70% on a side or total), the Brain's value rule, the Sim at 80%, the Underdog Spotter's price edge, counter-punches. The table shows every door.`,...(typeof seatOn==='function'&&seatOn(d)?[`From Dec 27 those doors are closed for a character with a number of its own: its own read, turned into a chance by its own record, has to reach 62%. A call the Simulator has 8+ points over the market, a number that has moved against it since it opened, or the other side of a live spot stays off.`]:[]),
    `The light: 🟢 the floor's picks are in profit and hitting within 4 points of what they claim, with the 62–70 band not losing · 🟡 short of that · 🔴 hitting 8+ points under their claim on 40+ graded, or the 62–70 band down 5+ units on 25+ graded · ⚪ under 15 graded.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'bar',d)}</div></section>`;}

function obsGutHtml(Gt,D){const d=D.d;const M=Gt.M;
  if(!M)return`<section class="obCard" id="ob-gut">${obsCardTop('gut','✂','The Gut Cap',Gt.light,'measuring…',D.now)}<p class="obWhat">Gut calls are held to what each character's record backs.</p><div class="obWait"><i></i> Reading every gut call since Dec 1…</div></section>`;
  const H=M.held;
  return`<section class="obCard" id="ob-gut">${obsCardTop('gut','✂','The Gut Cap',Gt.light,`${M.gutN.toLocaleString('en-US')} gut calls since ${obsShort(M.gutFrom)}`,D.now)}
  <p class="obWhat">Five characters make gut calls. From Dec 1 a gut number is held to what that character's record actually backs. "Held back" means the gut said a call cleared the bar and the honest number said it didn't. If those calls lose, the cap is saving money.</p>
  <div class="obStats"><div><b>${H.n}</b><small>gut calls held back</small></div><div><b>${H.w}–${H.l}</b><small>how they went</small></div><div><b class="${H.u<=0?'up':'dn'}">${obsSgn(-H.u)}u</b><small>${H.u<=0?'kept by the cap':'given up by the cap'}</small></div><div><b>${M.gutOff}</b><small>gut calls still official</small></div></div>
  ${M.heldBy.length?`<div class="obH">Held back, by character</div><table class="obT"><tr><th>Character</th><th>Held</th><th>Went</th><th>If played</th></tr>${M.heldBy.map(r=>`<tr><td>${obsEsc(r.name)}</td><td>${r.n}</td><td>${r.w}–${r.l}${r.pu?`–${r.pu}`:''}</td><td class="${r.u<=0?'up':'dn'}">${obsSgn(r.u)}u</td></tr>`).join('')}</table>`:''}
  ${obsToday2(M.today.held.length?`<p>The cap held ${M.today.held.length} gut call${M.today.held.length>1?'s':''} under the bar today:</p><ul class="obPicks">${M.today.held.slice(0,8).map(r=>`<li><b>${obsEsc(r.name)}</b> · ${obsEsc(r.pick||'')} ${obsEsc(obsPrice(r.price))} <span class="dim">gut ${obsPct(r.gut)} → honest ${obsPct(r.honest)}, needs ${obsPct(r.bar)}</span></li>`).join('')}</ul>`:'<p>No gut call hit the cap today.</p>')}
  ${obsRules('gut','The rule',[`The gut callers: ${['Coach','Trends','Pred','Most common','Dog'].map(obsName).join(', ')}. A gut call goes official at 75% on a moneyline (78% for ${obsName('Dog')}) or 70% on a side or a total.`,
    `From Dec 1 the gut number is held to what that character's record backs, the same honest standard every pick plays to, and never below the call's own read.${typeof earnOn==='function'&&earnOn(d)?` From ${obsShort(earnFrom())} nothing is cut: the gut number is moved by the character's own record like every other, so a held-back call is one its record didn't earn.`:''}`,
    `${typeof seatOn==='function'&&seatOn(d)?'From Dec 27 the gut no longer opens the door: the character\'s own number does, so nothing new is held back here. ':''}Held back = the gut number cleared the bar, the honest number didn't, and nothing else kept it off (price, timing).`,
    `The light reads the held-back calls: 🟢 they lost money (the cap kept it) · 🟡 about even · 🔴 they'd have won 2+ units · ⚪ under 8 graded.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'gut',d)}</div></section>`;}

/* 🎞 the Film Room card */
const obsTierLab=t=>t==='proven'?'proven':t==='team'?'cast-wide, confirmed on its own calls':t==='lead'?'strong lead':'';
function obsFilmHtml(Fm,D){const d=D.d,K=Fm.K;const ran=Fm.ranD?`studied ${obsShort(Fm.ranD)}`:'not run yet';
  const meter=(x,lo,hi,mark,adopt)=>{const p=v=>Math.max(0,Math.min(1,(v-lo)/(hi-lo)))*100;return`<span class="obMeter"><i class="z" style="left:${p(0)}%"></i><i class="a" style="left:${p(adopt)}%"></i><i class="dr" style="left:${p(mark)}%"></i>${x!=null?`<b style="left:${p(x)}%"></b>`:''}</span>`;};
  const row=r=>{const F=r.F,id='fr-'+r.v;let chip='',body='';
    if(r.walk){const L=r.walk.live||{};chip=`<div class="obChip walk">Walks its best version since ${obsShort(r.walk.since)}</div>`;body=`${meter(L.pass?L.delta:null,-6,5,-5,3)}<div class="dim">${L.pass?`${L.pass} calls sat out since · sitting them out: ${obsSgn(L.delta)}u`:'none of the calls it sat out has been graded yet'} · reverts at −5u</div>`;}
    else if(r.trial){const W=r.trial.fw||{};chip=`<div class="obChip trial">${r.watch?'Notes-only trial':'Best version on trial'} · day ${r.trial.day} of ${r.trial.of} · decides ${obsShort(r.trial.decide)}</div>`;
      body=`${meter(W.pass?W.delta:null,-4,5,-3,3)}<div class="dim">${W.pass?`${W.pass} calls it would have sat out so far · sitting them out: ${obsSgn(W.delta)}u`:'none of the calls it would sit out has been graded yet'}</div>`;}
    else chip=`<div class="obChip look">${(F.n||0)<150?`Not enough film yet (${F.n||0} graded calls)`:(F.best&&F.best.fixes||[]).length?'Best version found, resting after a dropped trial':'Nothing held up yet: no change'}</div>`;
    const fx=(r.walk||r.trial||{fixes:(F.best&&F.best.fixes)||[]}).fixes||[];
    const fixHtml=fx.length?`<ul class="obFix">${fx.map(f=>`<li><b>${obsEsc(f.label)}</b> <span class="tier ${obsEsc(f.tier||'')}">${obsEsc(obsTierLab(f.tier))}</span><span class="dim"> · ${f.d.w}–${f.d.l}, ${obsSgn(f.d.u)}u on its older calls, then ${f.h.w}–${f.h.l}, ${obsSgn(f.h.u)}u</span></li>`).join('')}</ul>`:'';
    return`<div class="obRt"><div class="obRtH"><b>${obsEsc(r.name)}</b><small class="dim">${(F.n||0).toLocaleString('en-US')} calls · ${F.tried||0} ideas · ${F.held||0} held · ${F.died||0} noise</small></div>${chip}${fixHtml}${body}
      ${r.lines.length?`<details class="obIn" data-k="${obsEsc(id)}"${OBS.open.has(id)?' open':''} ontoggle="obsToggle(this)"><summary>Its film session, in its own words</summary><div class="obFilm">${r.lines.map(t=>`<p>${obsEsc(t)}</p>`).join('')}</div></details>`:''}</div>`;};
  const T=Fm.team;
  return`<section class="obCard" id="ob-film">${obsCardTop('film','🎞','The Film Room',Fm.light,ran,D.now)}
  <p class="obWhat">Part of the Retreat. Each character studies its own film: every call it has made, its score calls against the finals, what the line did after it picked, how sure it was. Every idea is found on its older calls and has to hold on its newest ones, which it never saw. What survives becomes its best version, and that goes through the Retreat's 14-day trial before anything touches a live pick.</p>
  <div class="obStats"><div><b>${(Fm.n||0).toLocaleString('en-US')}</b><small>calls studied</small></div><div><b>${(Fm.tried||0).toLocaleString('en-US')}</b><small>ideas tested</small></div><div><b>${Fm.held||0}</b><small>held on the newest calls</small></div><div><b>${Fm.died||0}</b><small>caught as noise</small></div><div><b>${Fm.rows.filter(r=>r.trial).length}</b><small>best versions on trial</small></div></div>
  ${Fm.rows.length?Fm.rows.map(row).join(''):'<p class="obNone">No character has studied its film yet.</p>'}
  ${T?`<div class="obH">Team film</div><p class="obNote2">${T.ideas&&T.ideas.length?`The whole cast's ${T.n.toLocaleString('en-US')} unique picks, studied together: ${T.ideas.map(i=>`${obsEsc(i.lab)} (${i.d.w+i.h.w}–${i.d.l+i.h.l}, ${obsSgn(i.d.u+i.h.u)}u)`).join('; ')}. A character only takes one on when its own calls in that spot lost on both sides of the line too.`
    :`The whole cast's ${(T.n||0).toLocaleString('en-US')} unique picks, studied together (one vote per game, day, bet type and side): ${T.tried||0} spots tested, none held up cast-wide yet.`}</p>`:''}
  ${obsToday2(Fm.sit.length?`<p>A best version would sit out ${Fm.sit.length} of today's calls${Fm.sit.some(x=>x.live)?'':' (on trial, so nothing live changes)'}:</p><ul class="obPicks">${Fm.sit.slice(0,8).map(x=>`<li><b>${obsEsc(x.name)}</b> · ${obsEsc(x.pick||'')} ${obsEsc(obsPrice(x.price))} <span class="dim">${obsEsc(x.lab)}${x.live?' · kept off the card':''}</span></li>`).join('')}</ul>`
    :`<p>${Fm.rows.some(r=>r.trial||r.walk)?'No call today falls in a spot a best version sits out.':'Nothing live changes: no best version is on trial or adopted.'}</p>`)}
  ${obsRules('film','How a character studies its film',[`What it reads: every lane (sport, bet type, favorite or dog, over or under, home or road), every moneyline price band, every confidence band, how far the Sim sat from the market, and every situation the machine tags at lock time (back-to-backs, rest, 3-in-4s, goalies, quarterbacks, talent, mismatches, head-to-head, key numbers, altitude, weather), alone and in pairs. Plus its own predicted finals against the real ones, the closing line, and what it said against what hit.`,
    `Each spot is found on its own older 70% of calls and judged on its newest 30%, so a market that only opened in December still gets a fair test.`,
    `Two tiers. Proven: past a false-discovery bar across every spot it tried (Benjamini–Hochberg at 10%: test a hundred spots and a few look brilliant by luck). Strong lead: p under 0.01 and 10%+ either way, but not past that bar. Either one needs 30+ calls, and on the newest calls a leak has to keep losing at least 3 points worse than its usual return. If it flips, it's written down as noise.`,
    `Team film: the whole cast's unique picks studied the same way. A cast-wide leak becomes a character's fix only if its own calls in that spot lost on both sides of the line too.`,
    `Its best version stacks the fixes strongest first and keeps each one only if the calls it adds are 10+ and losing. It never touches a Sniper or Steady lane, never sits out more than half its calls, and never makes it copy its twin more than 3 points more.`,
    `Then the Retreat's lines: 14 days forward with nothing live changing; adopted only if the calls it would have sat out lost 3+ units over 12+ calls; dropped at −3u; reverted at −5u after adoption; a dropped fix rests 28 days. The Brain takes notes only. Records never move.`,
    `The light: 🟢 an adopted best version or a trial is saving money · 🟡 trials running and not saving yet, or nothing held up · 🔴 an adopted version giving units back, or no session in 3+ days · ⚪ too early.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'film',d)}</div></section>`;}
/* 📉 the line check card */
function obsLineHtml(Ln,D){const d=D.d;const L=Ln.L;
  if(!L)return`<section class="obCard" id="ob-line">${obsCardTop('line','📉','The Line Check',Ln.light,'testing quietly',D.now)}<p class="obWhat">Does an official pick still look good at game time?</p><div class="obWait"><i></i> Reading every official pick and its closing line…</div></section>`;
  const rec=b=>`${b.w.toLocaleString('en-US')}–${b.l.toLocaleString('en-US')}`,C=L.cast,H=L.hist,roi=b=>b.w+b.l?`${obsSgn(b.u/(b.w+b.l+(b.pu||0))*100,1)}%`:'—',cls=b=>!b.n?'':b.u<=0?'up':'dn';
  return`<section class="obCard" id="ob-line">${obsCardTop('line','📉','The Line Check',Ln.light,`testing quietly since ${obsShort(L.from)}`,D.now)}
  <p class="obWhat">The study's biggest pattern: picks the market moved against before game time lose about 10%. From the ${obsShort(L.from)} card every official pick gets a quiet verdict once its closing line is in: passed (the line held or came its way) or failed (it moved against it). Nothing on the card changes. After 14 days you decide.</p>
  <div class="obStats"><div><b>${L.checked}</b><small>official picks checked</small></div><div><b>${L.fail.n}</b><small>would have been pulled</small></div><div><b class="${cls(L.fail)}">${rec(L.fail)}</b><small>how the pulled ones went (${obsSgn(L.fail.u)}u)</small></div><div><b>${rec(L.pass)}</b><small>how the kept ones went (${obsSgn(L.pass.u)}u)</small></div></div>
  ${L.checked?`<p class="obNote2">If it had been on: the card would be ${obsSgn(L.ifOn)}u instead of ${obsSgn(L.card)}u since ${obsShort(L.from)}.</p>`:''}
  <div class="obH">The evidence before the test</div>
  <div class="obBands"><div><small>Every founder call before ${obsShort(L.from)}, line moved against it</small><b class="dn">${roi(C.fail)}</b><span>${rec(C.fail)}, ${obsSgn(C.fail.u)}u</span><em>when it moved its way: ${roi(C.pass)} (${rec(C.pass)}, ${obsSgn(C.pass.u)}u)</em></div>
    <div><small>Official picks ${obsShort(D.E.bar.M?D.E.bar.M.from:'2026-12-01')}–${obsShort(obsShift(L.from,-1))} that failed it</small><b class="${H.fail.u>=0?'up':'dn'}">${roi(H.fail)}</b><span>${rec(H.fail)}, ${obsSgn(H.fail.u)}u</span><em>the ones that passed: ${roi(H.pass)} (${rec(H.pass)}, ${obsSgn(H.pass.u)}u)</em></div></div>
  ${obsToday2(`<p>${L.today?`${L.today} official pick${L.today>1?'s':''} today; each`:'Every pick today'} gets its verdict when its game starts and the close is in.</p>`)}
  ${obsRules('line','The check',[`Failed: the market moved against the pick before game time, by any amount (its price when it locked against the close the machine captures at game time). Passed: the line held or moved its way. A pick with no close captured isn't judged.`,
    `Why any amount: on Nov 2–Dec 6, even a move of under a point of chance against a pick lost 12%, and a move under a point its way made 5%.`,
    `It changes nothing: the card, the records and the public app stay exactly as they are. On Dec 21 the 14 days are in and you decide. Live, it would read the line at the 30-minute unlock instead of the close.`,
    `The light: 🟢 the pulled picks lost money and did 3+ points worse than the kept ones · 🔴 the pulled picks made 2+ units · 🟡 not clear yet · ⚪ under 15 checked.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'line',d)}</div></section>`;}
function obsGraderHtml(Gr,D){const d=D.d;const mx=Math.max(1,...Gr.days.map(x=>x.n));const big=Gr.holes.slice().sort((a,b)=>b.wait-a.wait)[0];
  return`<section class="obCard" id="ob-grader">${obsCardTop('grader','📋','Results coming in',Gr.light,`the last ${OBS_GRADE_DAYS} days`,D.now)}
  <p class="obWhat">Every call needs its game's final score before it counts anywhere: the records, the heirs' race, the Retreat's trials, the Protocol's scores, the bar. This is the foundation all six engines read from.</p>
  <div class="obStats"><div><b>${(Gr.n-Gr.wait).toLocaleString('en-US')}</b><small>calls graded in the last ${OBS_GRADE_DAYS} days</small></div><div><b class="${Gr.wait?'dn':'up'}">${Gr.wait.toLocaleString('en-US')}</b><small>still waiting on a final</small></div><div><b>${Gr.holes.length}</b><small>day${Gr.holes.length===1?'':'s'} with a hole</small></div></div>
  <div class="obDays obGr">${Gr.days.map(x=>{const hole=x.age>=2&&x.wait>Math.max(10,x.n*0.05);return`<div title="${obsShort(x.d)}: ${x.g.toLocaleString('en-US')} of ${x.n.toLocaleString('en-US')} graded"><span class="w${hole?' hole':''}" style="height:${x.wait/mx*100}%"></span><span class="g" style="height:${x.g/mx*100}%"></span><em>${obsShort(x.d).replace(/^[A-Za-z]+ /,'')}</em><small${hole?' class="wt"':''}>${x.wait?x.wait.toLocaleString('en-US'):''}</small></div>`;}).join('')}</div>
  <div class="obKey"><span><i class="kgr"></i>graded</span><span><i class="kw"></i>waiting on a final (the number above the bar)</span></div>
  ${Gr.holes.length||Gr.fill.length?`<div class="obH">Where the holes are</div><ul class="obPicks">${[...Gr.holes,...Gr.fill].sort((a,b)=>a.d<b.d?-1:1).map(x=>`<li><b>${obsShort(x.d)}</b>: ${x.holes.slice(0,4).map(h=>`${obsEsc(String(h.sp).toUpperCase())} ${h.wait.toLocaleString('en-US')} of ${h.n.toLocaleString('en-US')} waiting`).join(' · ')}</li>`).join('')}</ul>`:''}
  ${obsToday2(Gr.wait?`<p>${Gr.wait.toLocaleString('en-US')} calls from the last ${OBS_GRADE_DAYS} days are left out of every record until their finals come in${big?`, ${big.wait.toLocaleString('en-US')} of them from ${obsShort(big.d)}`:''}.</p>`:'<p>Nothing is waiting: every call through yesterday has its result.</p>')}
  ${obsRules('grader','How results come in',[`A call is graded the moment its game's final score is stored. Finals get stored two ways: a sport's board writes every final it sees while it's open, and the finals sweep asks the scores feed for any day that an open ticket, the Telegram card or a live game still needs (up to 30 days back).`,
    `So a day whose games ended with no board open and nothing open on them can be skipped. Its calls stay ungraded, and out of every record, until that day's finals come in.`,
    `Pushes count as graded. A game that was postponed or cancelled stays waiting, which is why a few stragglers are allowed.`,
    `The light: 🟢 every call through the day before yesterday has its result · 🟡 yesterday's results are still coming in · 🔴 a day two or more days back is missing more than 5% of its results (at least 10 calls).`])}
  <div class="obFoot">${obsPulseHtml(D.log,'grader',d)}</div></section>`;}

function obsLabSayKey(k){try{const i=String(k).indexOf(' · ');const c={lane:i<0?k:k.slice(0,i),cond:i<0?[]:k.slice(i+3).split(' & ')};return typeof labSay==='function'?labSay(c):k;}catch(e){return k;}}
function obsLabHtml(Lb,D){const d=D.d,N=n=>(n||0).toLocaleString('en-US'),ran=Lb.ranD?`read ${obsShort(Lb.ranD)}`:'not run yet',R=Lb.run,P=Lb.proc;
  const FN={structure:'Market structure',moves:'Line moves',cast:'The cast',models:'The models',situations:'Situations',yours:'Your picks'};
  const pc=x=>x==null?'—':obsSgn(x*100)+'%',rec=(w,l)=>`${w}–${l}`;
  const fams=R?Object.entries(R.fam).map(([f,x])=>`<li><b>${obsEsc(FN[f]||f)}</b> · ${N(x.q)} questions · luck's bar t ${x.floor!=null?x.floor.toFixed(2):'—'} · best ${x.best?`t ${x.best.t.toFixed(2)} (${obsEsc(obsLabSayKey(x.best.key))}, ${rec(x.best.w,x.best.l)}, ${pc(x.best.roi)})`:'—'}${x.beyond?` · <b>${x.beyond} over the bar</b>`:''}</li>`).join(''):'';
  const ST={proven:['Proven','walk'],trial:['On trial','trial'],busted:['Busted','bad'],retired:['Retired','']};
  const tod=new Map((Lb.today||[]).map(x=>[x.key,x.picks]));
  const row=c=>{const fw=c.fw||{n:0,w:0,l:0,u:0,roi:0,z:0},now=c.now;const tp=tod.get(c.key)||[];const s=ST[c.st]||ST.trial;
    return`<div class="obRt"><div class="obRtH"><b>${obsEsc(c.say)}</b><small class="dim">found ${obsShort(c.found)}</small></div>
      <div><span class="obChip ${s[1]}">${s[0]}</span>${c.beyond?' <span class="obChip walk">over luck\'s bar when found</span>':''}</div>
      <div class="dim">When found: ${rec(c.w0,c.l0)}, ${pc(c.roi0)} a bet, up ${c.wk0} weeks (t ${(+c.t0).toFixed(2)}; luck's bar ${c.floor0!=null?(+c.floor0).toFixed(2):'—'})</div>
      <div>${fw.n?`On games it never saw: <b>${rec(fw.w,fw.l)}</b>, ${obsSgn(fw.u)}u, ${pc(fw.roi)} a bet (z ${(+fw.z).toFixed(1)}; proof at 50)`:'On games it never saw: none yet'}</div>
      ${tp.length?`<div class="dim">Today: ${tp.slice(0,4).map(p=>obsEsc(`${p.game.replace('@',' at ')} ${p.mk==='total'?(p.side==='over'?'Over':'Under')+' '+p.line:p.mk==='spread'?(p.side==='home'?'home':'road')+' '+(p.line>0?'+':'')+p.line:(p.side==='home'?'home':'road')+' ML'} (${p.price>0?'+':''}${p.price})`)).join(' · ')}${tp.length>4?` · +${tp.length-4} more`:''}</div>`:''}</div>`;};
  const order={proven:0,trial:1,busted:2,retired:3};const C=Lb.cands.slice().sort((a,b)=>(order[a.st]??1)-(order[b.st]??1)||(b.beyond?1:0)-(a.beyond?1:0)||(+b.t0)-(+a.t0));
  const nP=C.filter(c=>c.st==='proven').length,nT=C.filter(c=>c.st==='trial').length,nB=C.filter(c=>c.st==='busted').length;
  const todayN=(Lb.today||[]).reduce((s,x)=>s+x.picks.length,0);
  return`<section class="obCard" id="ob-lab">${obsCardTop('lab','🔬','The Lab',Lb.light,ran,D.now)}
  <p class="obWhat">Every other engine asks the cast about itself. The Lab asks the whole board: every game the market priced, all six sides, open and close, the final, who in the cast backed it, what the Sim and the Judge saw, the situation. It generates every question it can (each lane, crossed with six families of evidence, your own picks among them), then makes luck answer the same questions with a market that's exactly right. What beats its family's bar, or holds up week after week, goes on trial against games it never saw. Only that record can prove it.</p>
  <div class="obStats"><div><b>${N(R&&R.q)}</b><small>questions asked ${R?obsShort(R.d):''}</small></div><div><b>${N(Lb.arc&&Lb.arc.bets)}</b><small>bets on file${Lb.arc&&Lb.arc.from?` since ${obsShort(Lb.arc.from)}`:''}</small></div><div><b>${nT}</b><small>on trial · ${nP} proven${nB?` · ${nB} busted`:''}</small></div></div>
  ${fams?`<ul class="obPicks">${fams}</ul>`:''}
  ${(()=>{const dp=Lb.door||[],nPr=C.filter(c=>c.st==='proven').length;const pk=p=>`${p.game.replace('@',' at ')} ${p.mk==='total'?(p.side==='over'?'Over':'Under')+' '+p.line:p.mk==='spread'?(p.side==='home'?'home':'road')+' '+(p.line>0?'+':'')+p.line:(p.side==='home'?'home':'road')+' ML'}`;
    const doorTxt=dp.length?`🚪 The door is open: ${dp.length} pick${dp.length===1?'':'s'} on today's card through the Lab's voice: ${dp.map(p=>obsEsc(pk(p))).join(' · ')}.`
      :nPr?`🚪 The door is open for ${nPr} proven ideolog${nPr===1?'y':'ies'}; none of ${nPr===1?'its':'their'} bets is on today's board yet.`
      :`🚪 The door is shut. The Lab speaks only for an ideology proven on games it never saw: the day one proves itself, its bets go on the card (${typeof LAB_DOOR_MAX!=='undefined'?LAB_DOOR_MAX:3} a day at most) and you're told; the day its record slips, it comes off and you're told.`;
    const ev=(Lb.events||[]).slice().reverse().slice(0,4);
    return`<p class="obNote">${doorTxt}</p>${ev.length?`<ul class="obPicks">${ev.map(e=>`<li><b>${obsShort(e.d)}</b> · ${obsEsc(e.t.replace(/^🔬 The Lab ·? ?/,''))}</li>`).join('')}</ul>`:''}`;})()}
  ${P&&P.n?`<p class="obNote">The process itself: every ideology's bets after it was named, together, each bet once: ${rec(P.w,P.l)}, ${obsSgn(P.u)}u (${pc(P.roi)} a bet). Naming candidates proves nothing; this record has to.</p>`:''}
  ${obsToday2(todayN?`<p>The ideologies on trial point at ${todayN} bet${todayN===1?'':'s'} today (shadow only: only a proven ideology's bets go on the card).</p>`:'<p>No ideology on trial has a bet on today\'s board yet.</p>')}
  ${C.length?C.slice(0,5).map(row).join('')+(C.length>5?`<details class="obIn" data-k="lab-more"${OBS.open.has('lab-more')?' open':''} ontoggle="obsToggle(this)"><summary>${C.length-5} more ideolog${C.length-5===1?'y':'ies'}</summary>${C.slice(5).map(row).join('')}</details>`:''):'<p class="obNone">No ideology named yet: the first questions run the first time the Desk sits idle.</p>'}
  ${obsRules('lab','What the audit found before the Lab was built',[`Betting every side of every game at the close since Oct 29 lost −4.5% on spreads and totals: the house's cut, to the decimal. Moneylines cost more, long shots the most (college hoops road dogs −19.5%).`,
    `The cast knows nothing the price doesn't: fit on the older weeks, its edge, agreement and opposition added +0.2 points of Brier to the market's own chance on the newest two weeks (5,292 backed bets).`,
    `Copying what worked is a trap: the ten best-looking patterns each week, bet the next week, went −9.7% a bet (569 bets). Shrunk toward the market first: −13.6%.`,
    `Luck has a number: over 7,522 questions, luck's best answer is t 3.16 at the median and 3.99 one time in twenty. The best real answer was 3.47. By family, only the Scout's college football totals (80–39) cleared its bar, then went 33–26 after it would have been found.`,
    `Still alive: NHL road favorites on the moneyline (65–25, +20.2% a bet, up 6 of 7 weeks, 34–12 from Nov 16 on); NFL favorites against the spread (54–31, up 7 of 7 weeks); college hoops road dogs with the points (587–502, +2.7%). Replayed with only the weeks it could have seen, the Lab named NHL road sides most of the cast backs and NFL favorites on Nov 16: +19.2% and +10.0% a bet on the games after.`,
    `The app was throwing its history away: the market's open and close kept 40 days, the finals book about 2,000 games, the ledger 22,000 calls. The Lab files every priced game for 120 days, so two months and more can be asked about from here on.`,
    `Proven = 50+ bets on games it never saw, +2% a bet or better, z ≥ 1.65. Busted = 50+ and −5% or worse (or z ≤ −1.65). Retired after 60 days without proof. Proven goes on the card through the Lab's own door, 3 picks a day at most, and comes off the day its record slips; you're told either way (Dec 11: "Auto but let me know if a change").`,
    `Your picks are a family of their own: every game-line leg you've played since Nov 3 (the settled ledger keeps them all), asked the same questions against the same luck.`,
    `The light: 🟢 an ideology has proven itself · 🟡 trials have 50+ forward bets, none proven · ⚪ too early · 🔴 hasn't run in 3+ days.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'lab',d)}</div></section>`;}
function obsMemoryHtml(Me,D){const d=D.d,K=Me.K,T=Me.trial||{},Bt=Me.bite,lab=k=>typeof memLaneLab==='function'?memLaneLab(k):k;const ran=Me.ranD?`read ${obsShort(Me.ranD)}`:'not run yet';
  const N=n=>(n||0).toLocaleString('en-US'),fw=T.fw||{};
  const gates=Object.entries(Me.gates||{}).filter(([k,g])=>g.n>=50).map(([k,g])=>`${(typeof MEM_SP!=='undefined'&&MEM_SP[k])||k.toUpperCase()} ${g.on?'on':'off'} (${obsSgn(g.gain*1e4)} bp)`).join(' · ');
  const row=r=>{const chips=[...r.benched.map(x=>`<span class="obChip bad">Benched: ${obsEsc(lab(x.k))} · reads ${Math.round(x.gap*100)} pts high</span>`),...r.notice.map(x=>`<span class="obChip trial">On notice: ${obsEsc(lab(x.k))}</span>`),...r.back.map(x=>`<span class="obChip walk">Back: ${obsEsc(lab(x.k))}</span>`)].join(' ');
    const known=[...r.habits.map(h=>h.t),...r.earned.slice(0,3).map(x=>x.t)];const w=(r.moments.reads||[])[0];
    return`<div class="obRt"><div class="obRtH"><b>${obsEsc(r.name)}</b><small class="dim">${N(r.n)} calls remembered</small></div>${chips?`<div>${chips}</div>`:''}
      ${known.length?`<div class="dim">${known.map(obsEsc).join(' · ')}</div>`:''}
      ${w&&(w.k==='emb'||w.k==='bad')?`<div class="dim">Worst read this week: ${obsEsc(w.pick||'')}${w.p!=null?` at ${obsPct(w.p)}`:''}, final ${obsEsc(String(w.game||'').replace('@',' at '))} ${w.fa}–${w.fh}, missed by ${Math.abs(w.mg)}</div>`:''}
      ${(r.heirs||[]).slice(0,1).map(h=>`<div class="dim">${obsEsc(h.t)}</div>`).join('')}
      ${r.words.length?`<details class="obIn" data-k="mem-${obsEsc(r.v)}"${OBS.open.has('mem-'+r.v)?' open':''} ontoggle="obsToggle(this)"><summary>In its own words</summary>${r.words.map(t=>`<div class="obStory">“${obsEsc(t)}”</div>`).join('')}</details>`:''}</div>`;};
  const nB=Me.rows.reduce((s,r)=>s+r.benched.length,0),nN=Me.rows.reduce((s,r)=>s+r.notice.length,0);
  const pc=x=>x==null?'—':obsSgn(x*100)+'%';
  const bite=Bt?(Bt.on?`Benching bites: over the last 14 days, calls in lanes that were benched when they were made went ${pc(Bt.roi)} a call (${N(Bt.n)}) against ${pc(Bt.rest)} for the rest. Their calls stay off the card${Bt.since?` (since ${obsShort(Bt.since)})`:''}.`
    :`Benching shows but doesn't bite: over the last 14 days, calls in lanes that were benched when they were made went ${pc(Bt.roi)} a call (${N(Bt.n)}) against ${pc(Bt.rest)} for the rest. It takes calls off the card only while benched lanes run 5+ points worse (30+ calls).`):'';
  const recTxt=o=>o.rec?` · ${o.rec.w}–${o.rec.l} on ${obsEsc(o.rec.team)} ${o.rec.m==='ml'?'moneylines':'spreads'}, read at ${obsPct(o.rec.read)}`:'';
  return`<section class="obCard" id="ob-memory">${obsCardTop('memory','🧠','The Memory',Me.light,ran,D.now)}
  <p class="obWhat">Every character remembers every call it made and how the read looked from the final. Its record on each team it backs, against its own read, moves its number before the standard has its say, so two characters with the same read on the same game land on different numbers. The hallway remembers the rest: habits, what it owns, what it can't read, its worst reads, the lanes it's benched in.</p>
  <div class="obStats"><div><b>${T.st==='adopted'?'Live':'Trial'}</b><small>its read ${T.st==='adopted'?`since ${obsShort(T.adopted)}`:`since ${obsShort(T.since)}`}</small></div><div><b>${N(fw.n)}</b><small>new graded calls · ${obsSgn((fw.gain||0)*1e4)} bp · z ${(fw.z||0).toFixed(1)}</small></div><div><b>${nB}</b><small>lanes benched${nN?` · ${nN} on notice`:''}</small></div></div>
  ${gates?`<div class="dim" style="margin:-4px 0 10px">By sport, last 30 days: ${obsEsc(gates)}</div>`:''}
  ${Me.tot&&Me.tot.n?`<div class="dim" style="margin:-4px 0 10px">Totals by team (watched, not in the number): ${obsSgn(Me.tot.gain*1e4)} bp over the last 30 days (${N(Me.tot.n)} calls, z ${(Me.tot.z||0).toFixed(1)})</div>`:''}
  ${bite?`<p class="obNote">${obsEsc(bite)}</p>`:''}
  ${obsToday2(Me.moves.length?`<p>Where memory moves today's numbers the most${T.st==='adopted'?'':' (on trial: the card still shows the plain number)'}:</p><ul class="obPicks">${Me.moves.map(o=>`<li><b>${obsEsc(o.name)}</b> · ${obsEsc(o.pick||'')} <span class="dim">${obsPct(o.p0)} → ${obsPct(o.pm)}${recTxt(o)}</span></li>`).join('')}</ul>`:(Me.ranD===d?'<p>Nothing memory would move on today\'s card yet, or its read of today fills in on its next run (every 45 minutes).</p>':'<p>Its read of today\'s calls fills in once the Memory has run today (a few minutes after the Desk opens).</p>'))}
  ${Me.rows.length?Me.rows.map(row).join(''):'<p class="obNone">No character has been read yet.</p>'}
  ${obsRules('memory','What it learned before it was built (the deep dive)',[`How a call went says nothing about the lane's next day: after an embarrassing loss the lane went −1.8% a call the next day it played (162 calls), after a bad beat −5.8%, after a call it nailed by a mile −9.9%; the cast's average −6.0%. A bad read is a moment the room remembers, not a reason to bench.`,
    `Hot and cold streaks turn around: the coldest fifth of character-lanes over 14 days went −0.5% the next week, the hottest −7.2%. Nothing here benches on a streak.`,
    `Badges won on past units don't carry: lanes went −4.2% a call after earning Sniper (369 calls), about the cast's −4.8%.`,
    `What carries is its history with a team: on the team it backs, a character's worst fifth hit 53% on a 54% read (−13.1% a call), its best fifth 69% on a 56% read (+10.2%). In its read (0.45 × that record, shrunk until 30 calls pile up) it was 2.2 points of Brier better on Nov 10–23 and again on Nov 24–Dec 7. A sport only uses it while it's ahead there (30 days, 150+ calls).`,
    `What doesn't: its record in a lane. The Coach's clipboard and the weather already set every lane, so counting it again read worse (−3.1 points). Totals by team helped one week and hurt the other: the hallway shows them, the number leaves them alone.`,
    `A first cut against the published number looked 7.5 points better: that was memory learning to undo the standard's margin. So it reads the number before the standard, and the standard keeps the last word.`,
    `Benched = ${K.lane}+ calls in a lane read ${Math.round(K.bench*100)}+ points higher than they hit; on notice at ${Math.round(K.notice*100)}; back after two weeks within 3. Right now benched lanes run like everyone else (−5.8% against −5.3%), so a bench is public and only takes calls off the card while it pays. A Sniper lane is never benched.`,
    `The light: 🟢 its read is live, or ahead on trial beyond luck · 🟡 on trial, not there yet · 🔴 hasn't run in 3+ days · ⚪ too early.`])}
  <div class="obFoot">${obsPulseHtml(D.log,'memory',d)}</div></section>`;}
function obsJournalHtml(D){const E=[...D.E.genome.events,...D.E.retreat.events,...D.E.film.events,...D.E.protocol.events,...((D.E.lab&&D.E.lab.events)||[])];
  if(D.E.shadow.ranD)E.push({d:D.E.shadow.ranD,e:'shadow',t:`🌙 The Shadow League replayed ${(D.E.shadow.n||0).toLocaleString('en-US')} versions; ${D.E.shadow.qual} character${D.E.shadow.qual===1?'':'s'} had a better walk.`});
  const f62=typeof conf62From==='function'?conf62From():null;if(f62&&f62>=obsShift(D.d,-OBS_JOURNAL_DAYS)&&f62<=D.d)E.push({d:f62,e:'bar',t:'📏 The 62% bar and the gut cap took effect with this card.'});
  const fM=typeof CONF_MKT_FROM!=='undefined'?CONF_MKT_FROM:null;if(fM&&fM>=obsShift(D.d,-OBS_JOURNAL_DAYS)&&fM<=D.d)E.push({d:fM,e:'bar',t:'📏 From this card the 62% floor reads the market\'s no-vig number, and the card shows it (your call, Dec 11).'});
  E.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);const L=E.slice(0,40);
  return`<section class="obCard obJ" id="ob-journal"><div class="obTop"><div class="obNm"><div><h3>📓 Engine journal</h3><span class="obSt w">the last ${OBS_JOURNAL_DAYS} days, newest first</span></div></div></div>
    ${L.length?`<ol class="obJl">${L.map(x=>`<li class="${x.e}"><span>${obsShort(x.d)}</span><p>${obsEsc(x.t)}</p></li>`).join('')}</ol>`:'<p class="obNone">Nothing happened in the engines in the last two weeks.</p>'}</section>`;}

function obsHtml(D){const E=D.E,V=D.verdict;const tm=new Date(D.now).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
  return`<div class="ob"><div class="edge-bar"><button type="button" class="edge-x obX" aria-label="Close the Observatory" onclick="obsClose()">✕</button></div><div class="obHead"><div class="obTitle"><small>THE ENGINES BEHIND THE PICKS</small><span>The Observatory</span></div></div>
  <p class="obLede">Ten engines work behind every pick, on top of the results coming in. Each light says whether it ran on time and whether it's helping, and why. Tap one to study it.</p>
  <div class="obPanel">${OBS_ENG.map(([k,ico,name])=>`<button class="obLamp ${D.L[k].c}${k==='lab'?' obWide':''}" onclick="obsJump('${k}')"><i class="obL ${D.L[k].c} big" aria-hidden="true"></i><b>${ico} ${obsEsc(name.replace(/^The /,''))}</b><small>${obsEsc(obsWord(D.L[k].c))}</small></button>`).join('')}
    <button class="obBase ${D.L.grader.c}" onclick="obsJump('grader')"><i class="obL ${D.L.grader.c} big" aria-hidden="true"></i><b>📋 Results</b><small>the foundation · ${obsEsc(obsWord(D.L.grader.c))}</small></button></div>
  <div class="obVerdict">${obsEsc(V.text)} <span class="dim">Read ${tm}${D.measured?'':' · still measuring the bar and the cap'}</span></div>
  <div class="obLegend">${['g','y','r','w'].map(c=>`<span>${obsLampHtml(c)}${obsEsc(c==='g'?'ran on time and helping':c==='y'?'ran, not helping yet':c==='r'?'didn\'t run, or hurting':'too early to tell')}</span>`).join('')}</div>
  ${obsGenomeHtml(E.genome,D)}${obsShadowHtml(E.shadow,D)}${obsRetreatHtml(E.retreat,D)}${obsFilmHtml(E.film,D)}${obsProtocolHtml(E.protocol,D)}${obsBarHtml2(E.bar,D)}${obsGutHtml(E.gut,D)}${obsMemoryHtml(E.memory,D)}${obsLabHtml(E.lab,D)}${obsTrackersHtml(D)}${obsLineHtml(E.line,D)}${obsGraderHtml(E.grader,D)}${obsJournalHtml(D)}
  <p class="obEnd">Read only: the Observatory watches the engines and changes nothing they do. It keeps one small daily log so the pulses can fill in.</p></div>`;}

function obsCss(){if(typeof document==='undefined'||document.getElementById('obsCss'))return;const s=document.createElement('style');s.id='obsCss';s.textContent=`
#obsLayer{position:fixed;inset:0;z-index:9200;overflow-y:auto;-webkit-overflow-scrolling:touch;color:#E6EDF3;font-family:Inter,system-ui,sans-serif;
  background:radial-gradient(90% 38% at 50% -6%,rgba(242,208,103,.13),transparent 64%),radial-gradient(1px 1px at 12% 18%,rgba(255,255,255,.35),transparent 60%),radial-gradient(1px 1px at 78% 9%,rgba(255,255,255,.28),transparent 60%),radial-gradient(1px 1px at 46% 31%,rgba(255,255,255,.22),transparent 60%),radial-gradient(1px 1px at 88% 44%,rgba(255,255,255,.2),transparent 60%),radial-gradient(1px 1px at 23% 61%,rgba(255,255,255,.18),transparent 60%),linear-gradient(180deg,#060A12,#0A0F18 60%,#080C14) fixed,#070B12}
#obsLayer *{box-sizing:border-box}
#obsLayer .ob{max-width:680px;margin:0 auto;padding:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px))) 14px max(48px,env(safe-area-inset-bottom))}
body.bnav.mdock-on #obsLayer .ob{padding-bottom:calc(112px + env(safe-area-inset-bottom))}
#obsLayer .obHead{display:flex;align-items:flex-start;gap:10px;min-height:44px;padding-right:54px}
#obsLayer .obTitle{flex:1}#obsLayer .obTitle small{display:block;font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.18em;color:#9AA7B4}
#obsLayer .obTitle span{display:block;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:34px;line-height:.95;letter-spacing:.005em;text-transform:uppercase;margin-top:4px;background:linear-gradient(180deg,#FFF2BD,#F2D067 55%,#C9962A);-webkit-background-clip:text;background-clip:text;color:transparent}
#obsLayer .obLede{margin:10px 0 14px;font-size:14px;line-height:1.45;color:#C9D4DE;max-width:56ch}
#obsLayer .obPanel{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px;border-radius:20px;border:1px solid rgba(242,208,103,.28);background:linear-gradient(180deg,rgba(242,208,103,.07),rgba(255,255,255,.015));box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
#obsLayer .obLamp{display:grid;justify-items:center;gap:5px;padding:12px 6px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.06);background:rgba(0,0,0,.28);color:#E6EDF3;cursor:pointer;text-align:center;min-width:0}
#obsLayer .obLamp b{font:800 12.5px Inter,sans-serif;line-height:1.15}#obsLayer .obLamp small{font:600 9.5px 'IBM Plex Mono',monospace;letter-spacing:.04em;color:#9AA7B4;line-height:1.25}
#obsLayer .obLamp:focus-visible,#obsLayer .obGo:focus-visible,#obsLayer .obX:focus-visible,#obsLayer summary:focus-visible{outline:2px solid #F2D067;outline-offset:2px}
#obsLayer .obL{display:inline-block;width:10px;height:10px;border-radius:50%;background:#7B8794;flex:none;vertical-align:middle}
#obsLayer .obL.big{width:18px;height:18px}
#obsLayer .obL.g{background:radial-gradient(circle at 35% 30%,#B9F7DA,#34D399 55%,#0F7A55);box-shadow:0 0 14px rgba(52,211,153,.55)}
#obsLayer .obL.y{background:radial-gradient(circle at 35% 30%,#FFE7AE,#F5B83D 55%,#A8700E);box-shadow:0 0 14px rgba(245,184,61,.5)}
#obsLayer .obL.r{background:radial-gradient(circle at 35% 30%,#FFC2C3,#FF5A5F 55%,#A3171C);box-shadow:0 0 16px rgba(255,90,95,.6);animation:obPing 1.6s ease-out infinite}
#obsLayer .obL.w{background:radial-gradient(circle at 35% 30%,#D5DCE3,#7B8794 60%,#3D4652)}
@keyframes obPing{0%{box-shadow:0 0 0 0 rgba(255,90,95,.6)}80%,100%{box-shadow:0 0 0 9px rgba(255,90,95,0)}}
@media (prefers-reduced-motion:reduce){#obsLayer .obL.r{animation:none}#obsLayer .obWait i{animation:none}}
#obsLayer .obVerdict{margin:12px 2px 6px;font:600 13px/1.4 Inter,sans-serif;color:#E6EDF3}
#obsLayer .obLegend{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 2px 14px;font:11px 'IBM Plex Mono',monospace;color:#9AA7B4}#obsLayer .obLegend span{display:inline-flex;align-items:center;gap:6px}
#obsLayer .dim{color:#8E9BAA;font-size:12px}
#obsLayer .obCard{position:relative;border:1px solid #1F2731;border-radius:20px;padding:16px;margin-bottom:14px;background:linear-gradient(180deg,#111822,#0D131B);scroll-margin-top:12px}
#obsLayer .obTop{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
#obsLayer .obNm{display:flex;align-items:flex-start;gap:10px;min-width:0}#obsLayer .obNm .obL{margin-top:5px}
#obsLayer .obNm h3{margin:0;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:21px;line-height:1.05;text-transform:uppercase;letter-spacing:.01em}
#obsLayer .obSt{display:inline-block;margin-top:4px;font:700 10.5px 'IBM Plex Mono',monospace;letter-spacing:.08em;text-transform:uppercase}
#obsLayer .obSt.g{color:#7CF0B4}#obsLayer .obSt.y{color:#FFD27A}#obsLayer .obSt.r{color:#FF8A8D}#obsLayer .obSt.w{color:#9AA7B4}
#obsLayer .obRan{font:11px 'IBM Plex Mono',monospace;color:#9AA7B4;text-align:right;flex:none;max-width:42%}
#obsLayer .obWhy{margin:10px 0 0;font-size:14px;line-height:1.45;color:#E6EDF3;font-weight:600}
#obsLayer .obWhat{margin:8px 0 12px;font-size:13px;line-height:1.5;color:#AEBAC6}
#obsLayer .obStats{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:4px 0 12px}
#obsLayer .obStats>div{border:1px solid #1F2731;border-radius:14px;padding:9px 10px;background:rgba(255,255,255,.02);min-width:0}
#obsLayer .obStats b{display:block;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px;line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#obsLayer .obStats small{display:block;margin-top:3px;font:600 9.5px/1.3 'IBM Plex Mono',monospace;letter-spacing:.05em;color:#8E9BAA}
#obsLayer .up{color:#7CF0B4}#obsLayer .dn{color:#FF8A8D}
#obsLayer .obH{display:flex;align-items:center;gap:10px;margin:14px 0 8px;font:600 10.5px 'IBM Plex Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:#F2D067}
#obsLayer .obH:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(242,208,103,.45),transparent)}
#obsLayer .obRace{display:grid;gap:8px}
#obsLayer .obRr{border:1px solid #1F2731;border-radius:14px;padding:10px 11px;background:rgba(0,0,0,.22)}#obsLayer .obRr.ready{border-color:rgba(52,211,153,.55);box-shadow:0 0 18px rgba(52,211,153,.12)}
#obsLayer .obRn{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;margin-bottom:6px}#obsLayer .obRn b{font-size:14px}#obsLayer .obRn span{font:11px 'IBM Plex Mono',monospace;color:#9AA7B4}
#obsLayer .obRn em{font:700 10px 'IBM Plex Mono',monospace;font-style:normal;color:#0B2A1D;background:#34D399;padding:2px 6px;border-radius:6px;letter-spacing:.06em}
#obsLayer .obRb{display:grid;grid-template-columns:52px 1fr 108px;align-items:center;gap:8px;margin-top:4px}
#obsLayer .obRb label{font:600 10px 'IBM Plex Mono',monospace;letter-spacing:.08em;color:#8E9BAA;text-transform:uppercase}
#obsLayer .obRb small{font:11px 'IBM Plex Mono',monospace;color:#C9D4DE;text-align:right;font-variant-numeric:tabular-nums}
#obsLayer .obRk{margin-top:6px;font-size:11.5px;color:#8E9BAA}
#obsLayer .obBar{display:block;height:8px;border-radius:5px;background:rgba(255,255,255,.07);overflow:hidden}
#obsLayer .obBar i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#8A6A1D,#F2D067)}
#obsLayer .obBar.ok i{background:linear-gradient(90deg,#17885F,#34D399)}#obsLayer .obBar.neg i{background:#5A3A3C}#obsLayer .obBar.hot i{background:linear-gradient(90deg,#A3171C,#FF5A5F)}
#obsLayer .obToday{margin:12px 0 4px;padding:11px 12px;border-radius:14px;border:1px solid rgba(242,208,103,.35);background:linear-gradient(160deg,rgba(242,208,103,.10),rgba(242,208,103,.02) 60%)}
#obsLayer .obToday>b{display:block;font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.16em;text-transform:uppercase;color:#F2D067;margin-bottom:4px}
#obsLayer .obToday p{margin:4px 0;font-size:13.5px;line-height:1.45;color:#E6EDF3}
#obsLayer .obPicks{margin:6px 0 2px;padding-left:18px;font-size:13px;line-height:1.5}#obsLayer .obPicks li{margin:2px 0}
#obsLayer .obRules{margin-top:10px;border-top:1px solid #1F2731;padding-top:8px}
#obsLayer .obRules summary{cursor:pointer;font:700 11px 'IBM Plex Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:#C9D4DE;list-style:none;padding:4px 0}
#obsLayer .obRules summary::-webkit-details-marker{display:none}#obsLayer .obRules summary:before{content:"▸ ";color:#F2D067}#obsLayer .obRules[open] summary:before{content:"▾ "}
#obsLayer .obRules ol{margin:6px 0 2px;padding-left:20px;font-size:13px;line-height:1.55;color:#C9D4DE}#obsLayer .obRules li{margin:5px 0}
#obsLayer .obFoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
#obsLayer .obPulse{display:flex;align-items:center;gap:3px;flex-wrap:wrap}
#obsLayer .obPulse .pd{width:11px;height:11px;border-radius:3px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}
#obsLayer .obPulse .pd.g{background:#34D399;border-color:#34D399}#obsLayer .obPulse .pd.y{background:#F5B83D;border-color:#F5B83D}#obsLayer .obPulse .pd.r{background:#FF5A5F;border-color:#FF5A5F}#obsLayer .obPulse .pd.w{background:#5B6673;border-color:#5B6673}
#obsLayer .obPulse em{font:10.5px 'IBM Plex Mono',monospace;font-style:normal;color:#8E9BAA;margin-left:6px}
#obsLayer .obGo{background:none;border:1px solid rgba(242,208,103,.5);color:#F2D067;border-radius:9px;padding:6px 10px;font:700 10.5px 'IBM Plex Mono',monospace;letter-spacing:.06em;cursor:pointer}
#obsLayer .obNone{font-size:13px;color:#9AA7B4;margin:8px 0}
#obsLayer .obList{margin:0;padding-left:20px;font-size:13.5px;line-height:1.45}#obsLayer .obList li{margin:6px 0}
#obsLayer .obKey{display:flex;flex-wrap:wrap;gap:6px 14px;margin:2px 0 8px;font:10.5px 'IBM Plex Mono',monospace;color:#8E9BAA}
#obsLayer .obKey span{display:inline-flex;align-items:center;gap:5px}#obsLayer .obKey i{display:inline-block;width:10px;height:10px;border-radius:2px}
#obsLayer .obKey .k0{background:#4B5563;width:2px}#obsLayer .obKey .ka{background:#34D399;width:2px}#obsLayer .obKey .kd{background:#FF5A5F;width:2px}#obsLayer .obKey .kb{background:#F2D067;border-radius:50%}
#obsLayer .obKey .kt{background:#8E9BAA}#obsLayer .obKey .kg{background:#F2D067}
#obsLayer .obRt{border-top:1px solid #1A222C;padding:10px 0}
#obsLayer .obRtH{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin-bottom:6px}#obsLayer .obRtH>b{font-size:14.5px}
#obsLayer .obTw{display:flex;align-items:center;gap:8px;min-width:150px;flex:1;max-width:260px}#obsLayer .obTw .obBar{flex:1}#obsLayer .obTw small{font:10.5px 'IBM Plex Mono',monospace;color:#C9D4DE;white-space:nowrap}
#obsLayer .obChip{display:inline-block;font:700 10.5px 'IBM Plex Mono',monospace;letter-spacing:.04em;padding:4px 8px;border-radius:8px;margin:2px 0 6px;background:rgba(255,255,255,.05);color:#C9D4DE;border:1px solid rgba(255,255,255,.08)}
#obsLayer .obChip.bad{color:#FF8A8D;border-color:rgba(255,90,95,.45);background:rgba(255,90,95,.08)}#obsLayer .obChip.trial{color:#FFD27A;border-color:rgba(245,184,61,.45);background:rgba(245,184,61,.08)}#obsLayer .obChip.walk{color:#7CF0B4;border-color:rgba(52,211,153,.45);background:rgba(52,211,153,.08)}
#obsLayer .obMeter{position:relative;display:block;height:16px;margin:4px 0 6px;border-radius:8px;background:linear-gradient(90deg,rgba(255,90,95,.14),rgba(255,255,255,.03) 45%,rgba(52,211,153,.14))}
#obsLayer .obMeter i{position:absolute;top:2px;bottom:2px;width:2px;border-radius:1px}#obsLayer .obMeter .z{background:#4B5563}#obsLayer .obMeter .a{background:#34D399}#obsLayer .obMeter .dr{background:#FF5A5F}
#obsLayer .obMeter b{position:absolute;top:2px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#F2D067;box-shadow:0 0 10px rgba(242,208,103,.6)}
#obsLayer .obStory{margin-top:6px;font-size:12.5px;line-height:1.45;color:#C9D4DE;font-style:italic}
#obsLayer .obMix{display:flex;height:20px;border-radius:8px;overflow:hidden;margin:4px 0 6px;font:700 10px/20px 'IBM Plex Mono',monospace;letter-spacing:.04em}
#obsLayer .obMix span{display:block;min-width:0;white-space:nowrap;overflow:hidden;padding:0 6px}#obsLayer .obMix span:first-child{background:rgba(242,208,103,.25);color:#FFF2BD}#obsLayer .obMix span:last-child{background:rgba(124,155,190,.2);color:#C9D4DE;text-align:right}
#obsLayer .obDays{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px;align-items:end;height:118px;padding:10px 10px 22px;border-radius:14px;background:rgba(0,0,0,.25);border:1px solid #1F2731}
#obsLayer .obDays>div{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end}
#obsLayer .obDays .t{display:block;background:#8E9BAA;border-radius:3px 3px 0 0;min-height:0}#obsLayer .obDays .b{display:block;background:#F2D067;min-height:0}
#obsLayer .obDays em{position:absolute;bottom:-17px;left:0;right:0;text-align:center;font:600 9.5px 'IBM Plex Mono',monospace;font-style:normal;color:#8E9BAA}
#obsLayer .obDays small{position:absolute;top:-2px;left:0;right:0;text-align:center;font:700 9.5px 'IBM Plex Mono',monospace;color:#C9D4DE;transform:translateY(-100%)}
#obsLayer .obBands{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
#obsLayer .obBands>div{border:1px solid #1F2731;border-radius:14px;padding:9px 11px;display:grid;gap:2px}#obsLayer .obBands>div:first-child{border-color:rgba(242,208,103,.4)}
#obsLayer .obBands small{font:600 9.5px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:#8E9BAA;text-transform:uppercase}
#obsLayer .obBands b{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px}#obsLayer .obBands span{font-weight:800;font-size:13px}#obsLayer .obBands em{font:11px 'IBM Plex Mono',monospace;font-style:normal;color:#8E9BAA}
#obsLayer .obT{width:100%;border-collapse:collapse;font-size:12.5px}#obsLayer .obT th{text-align:left;font:600 9.5px 'IBM Plex Mono',monospace;letter-spacing:.1em;color:#8E9BAA;text-transform:uppercase;padding:5px 4px;border-bottom:1px solid #1F2731}
#obsLayer .obT td{padding:6px 4px;border-bottom:1px solid #161D26;font-variant-numeric:tabular-nums}
#obsLayer .obWait{display:flex;align-items:center;gap:10px;margin:8px 0;font:12px 'IBM Plex Mono',monospace;color:#9AA7B4}
#obsLayer .obWait i{width:12px;height:12px;border-radius:50%;border:2px solid rgba(242,208,103,.25);border-top-color:#F2D067;animation:obSpin .9s linear infinite}
@keyframes obSpin{to{transform:rotate(360deg)}}
#obsLayer .obJl{list-style:none;margin:10px 0 0;padding:0}
#obsLayer .obJl li{display:grid;grid-template-columns:54px 1fr;gap:10px;padding:8px 0;border-top:1px solid #161D26}
#obsLayer .obJl li span{font:600 10.5px 'IBM Plex Mono',monospace;color:#F2D067;padding-top:2px}#obsLayer .obJl li p{margin:0;font-size:13px;line-height:1.45;color:#C9D4DE}
#obsLayer .obEnd{margin:18px 4px 0;font:11px/1.5 'IBM Plex Mono',monospace;color:#6F7C8A;text-align:center}
#obsLayer .obLamp.obWide{grid-column:1/-1;border-color:rgba(127,214,255,.32);background:linear-gradient(180deg,rgba(127,214,255,.07),rgba(0,0,0,.28))}
#obsLayer .obBase{grid-column:1/-1;display:grid;justify-items:center;gap:5px;padding:12px 6px 10px;border-radius:14px;border:1px dashed rgba(242,208,103,.4);background:rgba(242,208,103,.04);color:#E6EDF3;cursor:pointer;text-align:center;min-width:0}
#obsLayer .obBase b{font:800 12.5px Inter,sans-serif;line-height:1.15}#obsLayer .obBase small{font:600 9.5px/1.25 'IBM Plex Mono',monospace;letter-spacing:.04em;color:#9AA7B4}
#obsLayer .obFix{margin:2px 0 6px;padding-left:18px;font-size:12.5px;line-height:1.45}#obsLayer .obFix li{margin:3px 0}
#obsLayer .obFix .tier{display:inline-block;margin-left:4px;font:700 9.5px 'IBM Plex Mono',monospace;letter-spacing:.04em;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,.06);color:#C9D4DE;vertical-align:1px}
#obsLayer .obFix .tier.proven{background:rgba(52,211,153,.14);color:#7CF0B4}#obsLayer .obFix .tier.lead{background:rgba(245,184,61,.14);color:#FFD27A}#obsLayer .obFix .tier.team{background:rgba(124,155,190,.18);color:#C9D9EE}
#obsLayer .obFilm{margin-top:6px;padding:8px 10px;border-left:2px solid rgba(242,208,103,.5);background:rgba(242,208,103,.04);border-radius:0 10px 10px 0}#obsLayer .obFilm p{margin:5px 0;font-size:12.5px;line-height:1.5;color:#D7E0E8}
#obsLayer .obNote2{margin:6px 0 4px;font-size:12.5px;line-height:1.5;color:#C9D4DE}
#obsLayer .obRtH small{font:10.5px 'IBM Plex Mono',monospace}
#obsLayer .obBase:focus-visible{outline:2px solid #F2D067;outline-offset:2px}
#obsLayer .obRr.near{border-color:rgba(242,208,103,.5);box-shadow:0 0 18px rgba(242,208,103,.1)}
#obsLayer .obRn em.eta{color:#1C1505;background:#F2D067}
#obsLayer .obDoors td{vertical-align:top}#obsLayer .obDoors td:not(:first-child),#obsLayer .obT td:not(:first-child){white-space:nowrap}
#obsLayer .obIn{margin-top:6px}#obsLayer .obIn summary{cursor:pointer;list-style:none;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.04em;color:#9AA7B4;padding:2px 0}
#obsLayer .obIn summary::-webkit-details-marker{display:none}#obsLayer .obIn summary:before{content:"▸ ";color:#F2D067}#obsLayer .obIn[open] summary:before{content:"▾ "}
#obsLayer .obIn summary:focus-visible{outline:2px solid #F2D067;outline-offset:2px}#obsLayer .obIn .obStory{margin-top:4px}#obsLayer .obDoors td span{display:block;margin-top:2px;font-size:11px;line-height:1.35;color:#8E9BAA}
#obsLayer .obDoors tr.tot td{border-top:1px solid #2A323C;border-bottom:none;padding-top:8px}
#obsLayer .obNote{margin:10px 0 0;padding:9px 11px;border-radius:12px;background:rgba(255,90,95,.07);border:1px solid rgba(255,90,95,.28);font-size:12.5px;line-height:1.45;color:#F3C9CA}
#obsLayer .obDays small.wt{color:#FF8A8D}
#obsLayer .obGr .g{display:block;background:#2F8F6B;border-radius:0;min-height:0}#obsLayer .obGr .w{display:block;background:#6B4A2A;border-radius:3px 3px 0 0;min-height:0}#obsLayer .obGr .w.hole{background:#FF5A5F}
#obsLayer .obKey .kgr{background:#2F8F6B}#obsLayer .obKey .kw{background:#FF5A5F}
@media (max-width:420px){#obsLayer .obTitle span{font-size:28px}#obsLayer .obRb{grid-template-columns:46px 1fr 96px}#obsLayer .obBands b{font-size:19px}#obsLayer .obStats b{font-size:19px}}
.obsTabBtn{white-space:nowrap}`;document.head.appendChild(s);}

function obsRender(D){const box=typeof document!=='undefined'&&document.getElementById('obsLayer');if(!box)return;D=D||obsCollect();OBS.last=D;const st=box.scrollTop;box.innerHTML=obsHtml(D);box.scrollTop=st;}
function obsToggle(el){try{const k=el.getAttribute('data-k');if(el.open)OBS.open.add(k);else OBS.open.delete(k);}catch(e){}}
function obsJump(k){const el=typeof document!=='undefined'&&document.getElementById('ob-'+k);if(!el)return;try{el.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){el.scrollIntoView();}}
function obsKey(e){if(e&&e.key==='Escape'&&document.getElementById('obsLayer'))obsClose();}
function obsOpen(){if(typeof document==='undefined')return null;obsCss();let box=document.getElementById('obsLayer');
  if(!box){box=document.createElement('div');box.id='obsLayer';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','The Observatory');box.tabIndex=-1;document.body.appendChild(box);}
  obsRender();try{box.focus({preventScroll:true});}catch(e){}document.addEventListener('keydown',obsKey);
  obsMeasure().then(M=>{if(!document.getElementById('obsLayer'))return;const D=obsCollect();obsLogWrite(D);D.log=obsLog();obsRender(D);}).catch(()=>{});
  try{if(history.replaceState&&!/[?&]obs=1/.test(location.search))history.replaceState(null,'',location.pathname+(location.search?location.search+'&':'?')+'obs=1'+location.hash);}catch(e){}
  return box;}
function obsClose(){const box=typeof document!=='undefined'&&document.getElementById('obsLayer');if(box)box.remove();try{document.removeEventListener('keydown',obsKey);}catch(e){}
  try{if(history.replaceState)history.replaceState(null,'',location.pathname+location.search.replace(/([?&])obs=1(&|$)/,(m,a,b)=>b?a:'').replace(/\?$/,'')+location.hash.replace(/^#obs$/,''));}catch(e){}}
function obsGoGen(tab){obsClose();try{if(typeof deckClose==='function'&&document.getElementById('deckLayer'))deckClose();}catch(e){}
  /* genOpen reads the bloodlines first and draws when they're in, on whatever tab is set by then */
  try{if(typeof genOpen!=='function')return;genOpen();if(typeof GEN_TAB!=='undefined')GEN_TAB=tab||'race';}catch(e){}}
/* the Engine Room's last card: the six lights at a glance */
function obsEngineCard(){try{const L=obsLog();const e=L.length?L[L.length-1]:null;const D=OBS.last&&OBS.last.d===obsToday()?OBS.last:null;const lights=D?D.L:e&&e.L?Object.fromEntries(Object.entries(e.L).map(([k,c])=>[k,{c}])):null;
    return`<div class="tkt" id="obsCard" style="border-left:3px solid var(--gold)"><h3 style="margin:0 0 4px">🔭 The Observatory</h3><div class="sub" style="font-size:10.5px">${lights?obsEsc(obsVerdict(lights).text):'Every engine behind the picks on one screen: did it run, is it helping, what it changed today.'}</div>
      <div style="margin-top:6px"><button class="btn" onclick="obsOpen()">Open the Observatory</button></div></div>`;}catch(e){return'';}}
/* once a day, in idle slices: the log entry for days the screen isn't opened */
async function obsDaily(force){if(OBS.daily)return OBS.daily;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof BG_MODE!=='undefined'&&BG_MODE)return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=obsToday(),L=obsLog();if(!force&&L.some(x=>x&&x.d===d))return null;
  OBS.daily=(async()=>{try{await obsMeasure();const D=obsCollect();obsLogWrite(D);D.log=obsLog();if(document.getElementById('obsLayer'))obsRender(D);return D;}catch(e){return null;}finally{OBS.daily=null;}})();return OBS.daily;}
function obsBoot(){if(OBS.booted||typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&]bg=1/.test(location.search||''))return;OBS.booted=true;obsCss();
  try{const nav=document.querySelector('header nav');if(nav&&!nav.querySelector('.obsTabBtn')){const b=document.createElement('button');b.className='obsTabBtn';b.type='button';b.textContent='🔭 Observatory';b.title='Every engine behind the picks: did it run, is it helping';b.onclick=()=>obsOpen();
      const after=nav.querySelector('.sweatTabBtn')||nav.querySelector('.snapTabBtn')||nav.querySelector('.deckTabBtn');nav.insertBefore(b,after?after.nextSibling:nav.firstChild);}}catch(e){}
  try{window.D4_DOCK_ROOMS=window.D4_DOCK_ROOMS||[];if(!window.D4_DOCK_ROOMS.some(x=>x&&x.id==='obs'))window.D4_DOCK_ROOMS.push({id:'obs',lab:'Engines',name:'The Observatory',sub:'Every engine: did it run, is it helping',words:'observatory engines genome retreat shadow protocol health lights',group:'run',
      ico:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 15.5l9.5-6 2 3.5-9.5 6z"/><path d="M14 9.5l3-2 2 3.5-3 2"/><path d="M9 18l-2.5 3.5M11 17l2.5 4.5"/></svg>',run:()=>obsOpen()});}catch(e){}
  if(/[?&]obs=1/.test(location.search||'')||location.hash==='#obs')obsOpen();
  if(!window.__NO_BACKFILL__&&!window.__NO_OBS_DAILY__){setTimeout(()=>{obsDaily().catch(()=>{});},200e3);setInterval(()=>{if(document.visibilityState!=='hidden')obsDaily().catch(()=>{});},60*60e3);}}
/* ══ THE TRACKER RUNNER (v3.5.112 · Dec 24) ══════════════════════════════════════════════════════════════════════════════
   Chris, Dec 24: "I want everything from missing stats and key points and the shadow shit to become operational going forward."
   Every shadow tracker waited 2½ to 4 minutes after the page loaded before its first look, and the phone is rarely open that long:
   on Dec 24 the Retreat, the Film Room, the Checkpoints and the Sniper tally ran, while Memory, the History read, the Market check,
   the Power tier, the Context check, Strategy research, the Lab and this screen's own daily log all missed the day.
   The runner gives each of them a turn about 30 seconds into a visit, and again whenever the app comes back to the front (at most
   every 10 minutes): one at a time, the light ones first, after the grading sweep has settled, never during the master evaluation,
   and it stops handing out turns the moment the app goes to the background (the rest wait for the next visit). Each tracker still
   decides for itself whether it's due (its own day and hour guards are untouched), so one that already ran answers from what it has.
   Their own timers stay on as the backstop. Read and record only: nothing here changes a pick. */
const RUN_KEY='d4.runner',RUN_FIRST=30e3,RUN_WAKE=8e3,RUN_EVERY=10*60e3;
const RUN_LIST=[
  ['Sniper tally','sncTick',()=>typeof SNC_KEY!=='undefined'?SNC_KEY:'d4.snc'],
  ['Market check','mkcTick',()=>typeof MKC_KEY!=='undefined'?MKC_KEY:'d4.mkc'],
  ['Power tier','ptrTick',()=>typeof PTR_KEY!=='undefined'?PTR_KEY:'d4.ptier'],
  ['History read','hrdTick',()=>typeof HRD_KEY!=='undefined'?HRD_KEY:'d4.hrd'],
  ['Earned confidence','earnTick',()=>typeof EARN_KEY!=='undefined'?EARN_KEY:'d4.earn'],
  ['Own number','ownTick',()=>typeof OWN_KEY!=='undefined'?OWN_KEY:'d4.own'],
  ['The four spots','seatTick',()=>typeof SEAT_KEY!=='undefined'?SEAT_KEY:'d4.seats'],
  ['Context check','cchTick',()=>typeof CCH_KEY!=='undefined'?CCH_KEY:'d4.ctx'],
  ['Strategy research','stgTick',()=>typeof STG_KEY!=='undefined'?STG_KEY:'d4.clvb'],
  ['Checkpoints','gtTick',()=>typeof GT_KEY!=='undefined'?GT_KEY:'d4.gate'],
  ['Retreat','rtTick',()=>typeof RT_KEY!=='undefined'?RT_KEY:'d4.retreat'],
  ['Film Room','frTick',()=>typeof FR_KEY!=='undefined'?FR_KEY:'d4.film'],
  ['Memory','memTick',()=>typeof MEM_KEY!=='undefined'?MEM_KEY:'d4.mem'],
  ['The Lab','labTick',()=>typeof LAB_KEY!=='undefined'?LAB_KEY:'d4.lab'],
  ['Observatory log','obsDaily',()=>OBS_LOG_KEY]];
const RUN={busy:false,last:0,t:null};
const runSleep=ms=>new Promise(r=>setTimeout(r,ms));
function runRaw(k){try{const wp=typeof WB_PEND!=='undefined'&&WB_PEND&&WB_PEND.get(k);return wp?wp.json:localStorage.getItem(k);}catch(e){return null;}}
function runState(){try{const R=typeof get==='function'?get(RUN_KEY,null):JSON.parse(localStorage.getItem(RUN_KEY)||'null');return R&&typeof R==='object'?R:{};}catch(e){return{};}}
function runBlocked(){return(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))||(typeof BG_MODE!=='undefined'&&BG_MODE);}
function runBusyNow(){return(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)||(typeof SWEEP_BUSY!=='undefined'&&SWEEP_BUSY);}
async function deskRunTrackers(why,opt){opt=opt||{};if(RUN.busy||runBlocked())return null;RUN.busy=true;const t0=Date.now(),ran=[],skip=[];let tried=0;
  try{const W=opt.wait==null?24:opt.wait;for(let i=0;i<W&&runBusyNow();i++)await runSleep(opt.poll||5000);   /* the grading sweep and the master evaluation go first */
    for(const [name,fn,key] of RUN_LIST){
      if(!opt.force&&typeof document!=='undefined'&&document.hidden){skip.push(name);continue;}
      if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY){skip.push(name);continue;}
      const f=typeof window!=='undefined'?window[fn]:null;if(typeof f!=='function')continue;
      const k=key(),b=runRaw(k),s=Date.now();tried++;
      try{await f(opt.force?true:undefined);}catch(e){console.warn('tracker runner · '+name,e);}
      if(runRaw(k)!==b)ran.push({name,ms:Date.now()-s});
      await runSleep(opt.gap==null?250:opt.gap);}
    const R=runState(),last=Object.assign({},R.last||{}),now=Date.now();ran.forEach(x=>{last[x.name]=now;});
    const rec={at:now,why:why||'',ms:now-t0,ran:ran.map(x=>x.name),skip,tried,last,n:(+R.n||0)+1};runDayMark(rec,obsToday());
    try{if(typeof set==='function')set(RUN_KEY,rec);else localStorage.setItem(RUN_KEY,JSON.stringify(rec));}catch(e){}
    if(ran.length)try{if(typeof healLog==='function')healLog('Tracker runner',`${ran.length} tracker${ran.length===1?'':'s'} due took ${ran.length===1?'its':'their'} look (${ran.map(x=>x.name).join(', ')})${why?' · '+why:''}`);}catch(e){}
    if(tried)RUN.last=now;
    try{if(typeof document!=='undefined'&&document.getElementById('obsLayer'))obsRender();}catch(e){}
    return rec;}
  catch(e){console.warn('tracker runner',e);return null;}finally{RUN.busy=false;}}
function runSoon(why,ms){if(RUN.t)return;RUN.t=setTimeout(()=>{RUN.t=null;deskRunTrackers(why).catch(()=>{});},ms);}
/* the Observatory card: when each tracker last took its look (green today, amber yesterday, red older) */
function obsTrackerRows(td){const ymdAdd=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);},yd=ymdAdd(td,-1),R=runState(),last=R.last||{};
  return RUN_LIST.map(([name,fn,key])=>{let S=null;try{S=typeof roGet==='function'?roGet(key(),null,60e3):get(key(),null);}catch(e){}
    const L=Array.isArray(S)?S[S.length-1]:S;const d=L&&String(L.d||L.td||'').slice(0,10),at=Math.max(+(L&&(L.at||L.todayAt||L.ts))||0,+last[name]||0);
    return{name,d,at,c:!L||!d?'w':d>=td?'g':d===yd?'y':'r'};});}
/* the runner keeps a line a day (how many looked by its last pass), so the card has a pulse like every other engine */
function runDayMark(rec,td){try{const rows=obsTrackerRows(td),g=rows.filter(x=>x.c==='g').length;const days=Object.assign({},(runState().days)||{});days[td]={g,n:rows.length};
    Object.keys(days).sort().slice(0,-OBS_PULSE).forEach(k=>delete days[k]);rec.days=days;}catch(e){}return rec;}
function obsTrackersHtml(D){try{const td=(D&&D.d)||obsToday(),R=runState();
    const tm=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});const rows=obsTrackerRows(td),n=rows.length,g=rows.filter(x=>x.c==='g').length;
    const li=rows.map(x=>`<li>${obsLampHtml(x.c)} <b>${obsEsc(x.name)}</b> · ${obsEsc(x.c==='w'?(x.name==='History read'&&td<'2026-12-25'?'starts Dec 25':'no look yet'):x.c==='g'?(x.at?'today '+tm(x.at):'today'):x.c==='y'?'yesterday'+(x.at?' '+tm(x.at):''):obsShort(x.d))}</li>`).join('');
    const wait=rows.filter(x=>x.c!=='g').map(x=>x.name);
    const light={c:g===n?'g':g>=n-3?'y':R.at&&new Date(R.at).toDateString()===new Date().toDateString()?'r':'w',
      why:g===n?`All ${n} took their look today.`:`${g} of ${n} took their look today. Still to look: ${wait.join(', ')}.`};
    const days=R.days||{},P=[];for(let i=OBS_PULSE-1;i>=0;i--){const x=new Date(td+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-i);const k=x.toISOString().slice(0,10),e=days[k];P.push({d:k,c:e?(e.g>=e.n?'g':e.g>=e.n-3?'y':'r'):null});}
    const pulse=`<div class="obPulse" title="How many trackers had looked by the runner's last pass, each of the last ${OBS_PULSE} days">${P.map(x=>`<span class="pd ${x.c||'none'}" title="${obsShort(x.d)}: ${x.c?obsWord(x.c):'no reading'}"></span>`).join('')}<em>${P.some(x=>x.c)?`last ${OBS_PULSE} days · ${P.filter(x=>x.c==='g').length} with every tracker`:'the pulse fills in one day at a time'}</em></div>`;
    const runTxt=R.at?`runner ${tm(R.at)}${R.why?' · '+R.why:''}`:'first pass 30 seconds into a visit';
    return`<section class="obCard" id="ob-trackers">${obsCardTop('trackers','🏃','The trackers',light,runTxt,D&&D.now)}
  <p class="obWhat">The shadow tests and studies each take a look of their own: the Checkpoints, the Sniper tally, the Market check, the Power tier, the Context check, the History read, Strategy research, the Retreat, the Film Room, Memory and the Lab. The runner gives every one a turn early in each visit and whenever the app comes back to the front, so none of them misses a day because the phone wasn't open for four minutes. Each still decides for itself whether it's due.</p>
  <div class="obStats"><div><b>${g} of ${n}</b><small>looked today</small></div><div><b>${R.ran?R.ran.length:0}</b><small>took a look on the last pass</small></div><div><b>${(+R.n||0).toLocaleString('en-US')}</b><small>passes so far</small></div></div>
  <ul class="obPicks" style="list-style:none;padding-left:2px">${li}</ul>
  ${obsToday2(`<p>${R.at&&new Date(R.at).toDateString()===new Date().toDateString()?`Last pass ${tm(R.at)}${R.why?' ('+obsEsc(R.why)+')':''}: ${R.ran&&R.ran.length?obsEsc(R.ran.join(', '))+' took a look':'nothing was due'}.`:'No pass yet today: the first comes 30 seconds into a visit.'}</p>`)}
  ${obsRules('trackers','How the runner works',[`First pass 30 seconds into a visit, after the grading sweep settles; again whenever the app comes back to the front, at most every 10 minutes.`,
    `One tracker at a time, the light ones first, in idle slices. Never during the master evaluation, never on its relay pages, and no new turns once the app goes to the background.`,
    `Each tracker keeps its own guard (once a day, every 30 or 60 minutes, every 6 hours), so a tracker that already looked answers from what it has. Their own timers stay on as the backstop.`,
    `Read and record only: it changes no pick, no confidence and no record.`])}
  <div class="obFoot">${pulse}<button class="obGo" onclick="this.disabled=true;this.textContent='Running…';deskRunTrackers('by hand',{wait:0}).then(()=>{try{obsRender();}catch(e){}})">▶ Every tracker's turn now</button></div></section>`;}catch(e){return'';}}
if(typeof window!=='undefined'&&!window.__RUN_WIRED__&&!window.__NO_BACKFILL__&&!window.__NO_RUNNER__&&(window.__RUNNER_TEST__||!/jsdom/i.test((typeof navigator!=='undefined'&&navigator.userAgent)||''))){window.__RUN_WIRED__=1;
  const runBoot=()=>{if(runBlocked())return;runSoon('on open',+window.__RUN_FIRST__||RUN_FIRST);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-RUN.last>=RUN_EVERY)runSoon('back in front',+window.__RUN_WAKE__||RUN_WAKE);});
    window.addEventListener('pageshow',e=>{if(e&&e.persisted&&Date.now()-RUN.last>=RUN_EVERY)runSoon('back in front',+window.__RUN_WAKE__||RUN_WAKE);});};
  if(document.readyState==='complete')runBoot();else window.addEventListener('load',runBoot);}
if(typeof window!=='undefined'&&!window.__OBS_WIRED__){window.__OBS_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER2=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=obsEngineCard();}catch(e){}return ER2()+h;};}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(obsBoot,0));else setTimeout(obsBoot,0);}
if(typeof module!=='undefined'&&module.exports)module.exports={RUN_LIST,obsBand,obsGutBar,obsRace,obsLightGenome,obsLightShadow,obsLightRetreat,obsLightProtocol,obsLightBar,obsLightGut,obsLightGrader,obsPulse,obsVerdict};
