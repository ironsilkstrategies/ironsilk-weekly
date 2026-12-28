/* machine v3.5.61 · THE RETREAT, THE SHADOW LEAGUE AND THE CONFIDENCE PROTOCOL.
   Dec 6, Chris (5:37 PM): "Can we have like all the characters see a life coach simulator type thing where they can look at their flaws and
   decide to take a different ideology… a new walk in life meets mid life crisis resolved… so maybe they aren't always betting so closely
   aligned". 5:40 PM: "always take it a 1000 mile further… and most of all don't break anything that's working for the characters!".
   5:43 PM: "All 3 of them!" (the independence fix, The Retreat, the Shadow League). 5:46 PM: "do we need a even more in depth generative
   protocol for characters and how they come up with their confidence %" (the Confidence Protocol).

   WHY: the Dec 6 ledger showed the Simulator and the Judge on the same side 94% of the time, the Judge and the Commissioner 89%, Covers and
   the Grinder 86%; eleven characters losing on NHL puck-line dogs; and every character's confidence starting from the same number (half the
   Sim's chance, half the price) and calibrated by one shared table per market. They read different things and still land together.

   WHAT, all of it shadow first. Nothing here changes a live pick until a character has passed a forward trial it could not have peeked at:
   · THE MIRROR (once a week; sooner on a 3-week slide or a twin score over 85% when the league has something new for it to try): its twin (the character it agrees with most, and how often),
     its Noise and Trap lanes, how much it leans on favorites, its last 21 days.
   · OUTLOOKS, a new walk in life, each a rule about which calls it stops making: Own read (stop seconding its twin unless the spot is one it
     has proven), No heavy chalk, No long shots, Lane diet (drop Noise and Trap lanes), Mentor lesson (in a weak lane, only when that lane's
     Sniper agrees), Puck-line owner (NHL puck-line dogs only for the one character that wins them).
   · LOCKS: a Sniper lane is never touched, a Steady lane is never thinned for twinning or price, the Brain only watches (it is the most
     independent character and up across every call), records never change (an outlook only touches calls dated after the day it is adopted).
   · THE SHADOW LEAGUE: every night the Desk is open, about four thousand versions (every character × every mix of outlooks and settings)
     replay the whole ledger, walk-forward (each call judged only with what was known the day before it). The best version that wins both
     on the older 70% and the newest 30%, doesn't push its twin score up more than 3 points and skips no more than half its calls, becomes its
     next trial.
   · THE TRIAL: 14 days forward, nothing live changes. Adopted only if the calls it would have skipped lost 3+ units and its twin score rose no more
     than 3 points. Dropped at −3u. After adoption it auto-reverts if the skipped calls would have won 5 units.
   · THE CONFIDENCE PROTOCOL: each character gets its own recipe (how much it leans on the Sim's chance versus the price) and its own
     calibration (its 65% judged by how often its own 65% calls win). It runs beside the live % for 14 days forward and replaces it only if
     it is better calibrated (lower Brier score). The 62% official floor itself does not move.
   · THE LIFE STORY: every look in the mirror, trial, adoption and revert is a chapter in the character's own voice, on its Cast card and in
     the Command Deck's Retreat log.
   Pure parts (rtIndex, rtPass, rtEval, rtLeague, rtStep, cpFit, cpEval) take no machine state; the rest reads the machine. */
const RT_KEY='d4.retreat',RT_TWIN=0.85,RT_SHARED=30,RT_TRIAL_DAYS=14,RT_ADOPT_U=3,RT_DROP_U=-3,RT_REVERT_U=-5,RT_MIN_PASS=12,RT_SLIDE=-5,
  RT_CP_MIN=60,RT_CP_GAIN=0.002,RT_CP_DROP=-0.004,RT_STORY_MAX=12,RT_COOL=28,RT_MAX_SHARE=0.5,RT_TWIN_TOL=0.03,
  RT_TRIAL_MAX=28;   /* v3.5.112 · a trial that's ahead but short of the bar gets until day 28, then it ends */
const RT_WATCH=new Set(['Brain','Blend']);   /* watch only: the Brain is winning and the Blend is retired */
const RT_OUT={
  own:{lab:'Own read',me:t=>`I stop seconding ${t||'my twin'} unless the spot is one I've proven`},
  chalk:{lab:'No heavy chalk',me:c=>`I stop laying more than ${-c} on a favorite`},
  long:{lab:'No long shots',me:c=>`I stop chasing dogs longer than +${c}`},
  diet:{lab:'Lane diet',me:()=>`I stop playing the lanes that keep costing me`},
  mentor:{lab:'Mentor lesson',me:()=>`In my weak lanes I only play when that lane's Sniper agrees`},
  puck:{lab:'Puck-line owner',me:()=>`I leave NHL puck-line dogs to the one of us who wins them`}};
/* a version is a short string: own85+chalk200+long250+diet+puck */
function rtParse(s){const o={};String(s||'').split('+').forEach(t=>{let m;if((m=t.match(/^own(\d+)$/)))o.own=+m[1]/100;else if((m=t.match(/^chalk(\d+)$/)))o.chalk=-(+m[1]);
  else if((m=t.match(/^long(\d+)$/)))o.long=+m[1];else if(t==='diet'||t==='mentor'||t==='puck')o[t]=1;});return o;}
function rtLabel(s,twin){const o=rtParse(s),L=[];if(o.own)L.push(RT_OUT.own.lab);if(o.chalk)L.push(RT_OUT.chalk.lab+' ('+o.chalk+')');if(o.long)L.push(RT_OUT.long.lab+' (+'+o.long+')');
  if(o.mentor)L.push(RT_OUT.mentor.lab);else if(o.diet)L.push(RT_OUT.diet.lab);if(o.puck)L.push(RT_OUT.puck.lab);return L.join(' + ')||'as it was';}
function rtMe(s,twin){const o=rtParse(s),L=[];if(o.own)L.push(RT_OUT.own.me(twin));if(o.chalk)L.push(RT_OUT.chalk.me(o.chalk));if(o.long)L.push(RT_OUT.long.me(o.long));
  if(o.mentor)L.push(RT_OUT.mentor.me());else if(o.diet)L.push(RT_OUT.diet.me());if(o.puck)L.push(RT_OUT.puck.me());return L;}
function rtVersions(){const out=[];for(const own of [0,80,85,90])for(const ch of [0,150,200,250])for(const lg of [0,200,300])for(const dm of ['','diet','mentor'])for(const pk of [0,1]){
  const t=[];if(own)t.push('own'+own);if(ch)t.push('chalk'+ch);if(lg)t.push('long'+lg);if(dm)t.push(dm);if(pk)t.push('puck');if(t.length)out.push(t.join('+'));}return out;}
const rtDay=d=>String(d||'').slice(0,10);
const rtDays=(a,b)=>Math.round((Date.parse(rtDay(b)+'T12:00:00Z')-Date.parse(rtDay(a)+'T12:00:00Z'))/864e5);
/* the lane a call sits in: sport|market|fav/dog/over/under, from the machine's laneType when it is loaded */
function rtLane(x){const m=x.m;let t=null;try{if(typeof laneType==='function')t=laneType(m,x.side,x.price,x.line);}catch(e){}
  if(!t)t=m==='total'?(x.side==='over'?'over':x.side==='under'?'under':null):x.price!=null&&isFinite(+x.price)&&+x.price!==0?(+x.price<0?'fav':'dog'):x.line!=null&&isFinite(+x.line)?(+x.line<0?'fav':'dog'):null;
  return t?x.sp+'|'+m+'|'+t:null;}
const rtBadge=(n,w,u)=>{try{if(typeof sigBadge==='function')return sigBadge(n,w,u);}catch(e){}return null;};
/* ── THE INDEX: one pass over the ledger in date order. Every call carries only what was known the day before it: its lane's badge, its twin
   (the partner it agreed with most over the trailing 30 days, with 30+ shared games) and whether that twin made the same call, whether a
   Sniper of the lane co-signed it, whether it owns the NHL puck-line dog lane. Pure: calls in, records out. ── */
function rtIndex(V,opt){opt=opt||{};const isChar=opt.isChar||(()=>true),units=opt.units||(x=>x.units);const C=[];
  (V||[]).forEach(x=>{if(!x||!isChar(x.voice))return;const m=x.market==='moneyline'?'ml':x.market==='pl'?'spread':x.market;if(m!=='ml'&&m!=='spread'&&m!=='total')return;
    const d=rtDay(x.date);if(!d||!x.side)return;const g=x.graded&&x.hit!=null;
    C.push({v:x.voice,d,sp:x.sp,game:x.game,m,side:x.side,price:x.price!=null&&isFinite(+x.price)?+x.price:null,line:x.line,
      u:g?(x.push?0:+(units(x)||0)):null,hit:g&&!x.push?(x.hit?1:0):null,cur:opt.conf?opt.conf(x):null,base:opt.base?opt.base(x):null,id:x.id});});
  C.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const days=[],byDay=new Map();C.forEach(r=>{r.k=r.sp+'|'+r.game+'|'+r.d+'|'+r.m;r.lane=rtLane(r);if(!byDay.has(r.d)){byDay.set(r.d,[]);days.push(r.d);}byDay.get(r.d).push(r);});
  const dayPairs=new Map();days.forEach(d=>{const G=new Map();byDay.get(d).forEach(r=>{let o=G.get(r.k);if(!o)G.set(r.k,o=new Map());if(!o.has(r.v))o.set(r.v,r.side);});
    const P=new Map();G.forEach(o=>{const vs=[...o.keys()].sort();for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++){const k=vs[i]+'\u0001'+vs[j];const a=P.get(k)||[0,0];a[0]++;if(o.get(vs[i])===o.get(vs[j]))a[1]++;P.set(k,a);}});
    dayPairs.set(d,{G,P});});
  const win=new Map(),lane=new Map(),twinOf={};let lo=0;
  const partners=()=>{const best={};win.forEach((a,k)=>{if(a[0]<RT_SHARED)return;const [p,q]=k.split('\u0001'),r=a[1]/a[0];
      [[p,q],[q,p]].forEach(([x,y])=>{if(!best[x]||r>best[x].pct||(r===best[x].pct&&a[0]>best[x].n))best[x]={with:y,pct:+r.toFixed(3),n:a[0]};});});return best;};
  const owner=(sp)=>{let b=null;lane.forEach((o,k)=>{const [v,ln]=k.split('\u0001');if(ln!==sp+'|spread|dog'||o.n<10)return;if(!b||o.u>b.u)b={v,u:o.u};});return b&&b.u>0?b.v:null;};
  for(let i=0;i<days.length;i++){const d=days[i];
    /* the trailing 30-day window ends the day before */
    if(i>0){const a=dayPairs.get(days[i-1]).P;a.forEach((x,k)=>{const w=win.get(k)||[0,0];w[0]+=x[0];w[1]+=x[1];win.set(k,w);});}
    while(lo<i&&rtDays(days[lo],d)>30){dayPairs.get(days[lo]).P.forEach((x,k)=>{const w=win.get(k);if(w){w[0]-=x[0];w[1]-=x[1];}});lo++;}
    const T=partners();twinOf[d]=T;const own={nhl:owner('nhl')};const {G}=dayPairs.get(d);
    byDay.get(d).forEach(r=>{const st=lane.get(r.v+'\u0001'+r.lane);r.badge=st?rtBadge(st.n,st.w,st.u):null;const t=T[r.v];const o=G.get(r.k);
      r.tw=t?t.with:null;r.tp=t?t.pct:0;r.tsh=!!(t&&o&&o.has(t.with));r.tsame=!!(t&&o&&o.get(t.with)===r.side);
      r.mentor=false;if(o&&(r.badge==='noise'||r.badge==='trap'))o.forEach((sd,w)=>{if(w===r.v||sd!==r.side)return;const s2=lane.get(w+'\u0001'+r.lane);if(s2&&rtBadge(s2.n,s2.w,s2.u)==='sniper')r.mentor=true;});
      r.pdog=r.lane===r.sp+'|spread|dog'&&r.sp==='nhl';r.owner=r.pdog&&own.nhl===r.v;});
    /* the day's graded calls teach the lanes for tomorrow */
    byDay.get(d).forEach(r=>{if(r.u==null||!r.lane)return;const k=r.v+'\u0001'+r.lane;const o=lane.get(k)||{n:0,w:0,u:0};if(r.hit!=null){o.n++;o.w+=r.hit;o.u+=r.u;}lane.set(k,o);});}
  const byV={};C.forEach(r=>{(byV[r.v]=byV[r.v]||[]).push(r);});
  return{C,byV,days,twinOf,lane,last:days[days.length-1]||null};}
/* would this version skip the call? null = keep it; else the outlook that skips it. Sniper lanes are locked. */
function rtPass(r,o){if(!o||r.badge==='sniper')return null;const proven=r.badge==='steady';
  if(o.own&&r.tsame&&r.tp>=o.own&&!proven)return'own';
  if(o.chalk&&r.price!=null&&r.price<o.chalk&&!proven)return'chalk';
  if(o.long&&r.price!=null&&r.price>o.long&&!proven)return'long';
  if(r.badge==='noise'||r.badge==='trap'){if(o.mentor&&!r.mentor)return'mentor';if(!o.mentor&&o.diet)return'diet';}
  if(o.puck&&r.pdog&&!r.owner)return'puck';return null;}
/* one version over a character's graded calls in [from, to]: units kept vs units of every call, and the twin score before and after */
function rtEval(R,ver,from,to){const o=typeof ver==='string'?rtParse(ver):ver;const s={n:0,base:0,kept:0,pass:0,passU:0,tsh:0,tsame:0,ksh:0,ksame:0};
  for(const r of R){if(r.u==null)continue;if(from&&r.d<from)continue;if(to&&r.d>to)continue;s.n++;s.base+=r.u;if(r.tsh){s.tsh++;if(r.tsame)s.tsame++;}
    const p=rtPass(r,o);if(p){s.pass++;s.passU+=r.u;}else{s.kept+=r.u;if(r.tsh){s.ksh++;if(r.tsame)s.ksame++;}}}
  s.delta=+(s.kept-s.base).toFixed(2);s.base=+s.base.toFixed(2);s.kept=+s.kept.toFixed(2);s.passU=+s.passU.toFixed(2);
  s.twin=s.tsh?+(s.tsame/s.tsh).toFixed(3):null;s.ktwin=s.ksh?+(s.ksame/s.ksh).toFixed(3):s.twin;return s;}
/* ── THE SHADOW LEAGUE: every version for every character, fit on the older 70% of its graded days, judged on the newest 30%. A version
   qualifies only if it wins on both and doesn't push the twin score up more than 3 points; each extra outlook costs a quarter unit (the luck tax on trying more). ── */
function rtLeague(I,opt){opt=opt||{};const vers=opt.versions||rtVersions(),out={n:0,by:{}};
  Object.entries(I.byV).forEach(([v,R])=>{if(opt.only&&!opt.only(v))return;const G=R.filter(r=>r.u!=null&&(!opt.to||r.d<=opt.to));if(G.length<60)return;
    const ds=[...new Set(G.map(r=>r.d))];const cut=ds[Math.floor(ds.length*0.7)]||ds[ds.length-1];const fitTo=dayBefore(cut);const top=[];
    vers.forEach(s=>{out.n++;const F=rtEval(G,s,null,fitTo),H=rtEval(G,s,cut,null);if(F.pass<RT_MIN_PASS||H.pass<4)return;
      if(F.pass>RT_MAX_SHARE*F.n||H.pass>RT_MAX_SHARE*H.n)return;   /* skipping most of its calls isn't a new walk in life, it's retiring */
      if(!(F.delta>0&&H.delta>0))return;if(H.ktwin!=null&&H.twin!=null&&H.ktwin>H.twin+RT_TWIN_TOL)return;
      const sc=+(H.delta+0.5*F.delta*(H.n/Math.max(1,F.n))-0.25*s.split('+').length).toFixed(2);if(sc<=0)return;top.push({ver:s,sc,fit:F.delta,hold:H.delta,pass:F.pass+H.pass,twin:H.twin,ktwin:H.ktwin});});
    top.sort((a,b)=>b.sc-a.sc);out.by[v]=top.slice(0,5);});return out;}
function dayBefore(d){const x=new Date(rtDay(d)+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-1);return x.toISOString().slice(0,10);}
/* ── THE MIRROR: what it sees when it looks at itself (as of day d) ── */
function rtMirror(I,v,d,name){const R=(I.byV[v]||[]).filter(r=>r.d<=d);const T=(I.twinOf[d]||I.twinOf[I.last]||{})[v]||null;
  const lanes=[];I.lane.forEach((o,k)=>{const [w,ln]=k.split('\u0001');if(w!==v||!(o.n>0))return;const b=rtBadge(o.n,o.w,o.u);if(b==='noise'||b==='trap'||b==='sniper')lanes.push({k:ln,b,w:o.w,l:o.n-o.w,u:+o.u.toFixed(1)});});
  const from30=dayShiftR(d,-30),from21=dayShiftR(d,-21);let fav=0,side=0,favU=0,slide=0,sn=0;
  R.forEach(r=>{if(r.d>=from30&&r.m!=='total'&&r.price!=null){side++;if(r.price<0){fav++;if(r.u!=null)favU+=r.u;}}if(r.d>=from21&&r.u!=null){slide+=r.u;sn++;}});
  return{twin:T?{with:T.with,name:name?name(T.with):T.with,pct:T.pct,n:T.n}:null,weak:lanes.filter(x=>x.b!=='sniper').sort((a,b)=>a.u-b.u).slice(0,4),
    snipers:lanes.filter(x=>x.b==='sniper').sort((a,b)=>b.u-a.u).slice(0,4),fav:side?+(fav/side).toFixed(2):null,favU:+favU.toFixed(1),slide:+slide.toFixed(1),slideN:sn};}
function dayShiftR(d,n){const x=new Date(rtDay(d)+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
/* ── THE CONFIDENCE PROTOCOL: its own recipe (w = how much it leans on the Sim's chance; the rest is the price) on top of its own record's
   nudge (live % over the shared start), then its own calibration bins (pool-adjacent-violators, shrunk toward the raw number). ── */
const CP_W=[0,0.25,0.5,0.75,1];
const cpLogit=p=>{p=Math.max(1e-4,Math.min(1-1e-4,p));return Math.log(p/(1-p));},cpSig=z=>1/(1+Math.exp(-z));
const CP_EDGES=[0,0.4,0.45,0.5,0.55,0.6,0.65,0.7,0.75,0.8,0.85,0.9,1.0001];
function cpRaw(r,w){if(r.cur==null||r.base==null||!(r.cur>0&&r.cur<1&&r.base>0&&r.base<1))return null;const sp=r.simS,pm=r.mkt;
  const mix=sp!=null&&pm!=null?w*sp+(1-w)*pm:sp!=null?sp:pm!=null?pm:r.base;return cpSig(cpLogit(Math.max(0.03,Math.min(0.97,mix)))+cpLogit(r.cur)-cpLogit(r.base));}
function cpBins(rows,w){const B=CP_EDGES.slice(0,-1).map((lo,i)=>({lo,hi:CP_EDGES[i+1],w:0,n:0}));rows.forEach(r=>{const p=cpRaw(r,w);if(p==null)return;const b=B.find(b=>p>=b.lo&&p<b.hi);if(b){b.n++;b.w+=r.hit;}});
  const P=B.filter(b=>b.n>0).map(b=>({...b}));let i=0;while(i<P.length-1){if(P[i].w/P[i].n>P[i+1].w/P[i+1].n){P[i]={lo:P[i].lo,hi:P[i+1].hi,w:P[i].w+P[i+1].w,n:P[i].n+P[i+1].n};P.splice(i+1,1);if(i)i--;}else i++;}return P;}
function cpApply(B,p){if(p==null)return null;if(!B||!B.length)return p;const b=B.find(b=>p>=b.lo&&p<b.hi)||(p<B[0].lo?B[0]:B[B.length-1]);return Math.max(0.03,Math.min(0.97,(b.w+40*p)/(b.n+40)));}
function cpRows(R,from,to){return R.filter(r=>r.hit!=null&&r.cur!=null&&r.base!=null&&(!from||r.d>=from)&&(!to||r.d<=to));}
function cpFit(R,to){const rows=cpRows(R,null,to);if(rows.length<150)return null;const ds=[...new Set(rows.map(r=>r.d))];const cut=ds[Math.floor(ds.length*0.7)];
  const fit=rows.filter(r=>r.d<cut),hold=rows.filter(r=>r.d>=cut);let best=null;
  CP_W.forEach(w=>{const byM={};['ml','spread','total'].forEach(m=>{byM[m]=cpBins(fit.filter(r=>r.m===m),w);});const e=cpEval(hold,{w,bins:byM});if(e&&(!best||e.brier<best.brier))best={w,brier:e.brier,cur:e.cur};});
  if(!best)return null;const bins={};['ml','spread','total'].forEach(m=>{bins[m]=cpBins(rows.filter(r=>r.m===m),best.w);});return{w:best.w,bins,hold:{brier:best.brier,cur:best.cur,n:hold.length}};}
function cpEval(rows,M){let n=0,a=0,b=0,say=0,hit=0;rows.forEach(r=>{const p=cpApply(M.bins&&M.bins[r.m],cpRaw(r,M.w));if(p==null)return;n++;a+=(p-r.hit)**2;b+=(r.cur-r.hit)**2;say+=p;hit+=r.hit;});
  return n?{n,brier:+(a/n).toFixed(4),cur:+(b/n).toFixed(4),gain:+((b-a)/n).toFixed(4),say:+(say/n).toFixed(3),hit:+(hit/n).toFixed(3)}:null;}
/* ── ONE RETREAT STEP for every character, as of day d. Pure: the old state, the index and the league in; the new state out. ── */
function rtStep(S0,I,L,d,opt){opt=opt||{};const name=opt.name||(v=>v);const S=JSON.parse(JSON.stringify(S0||{v:1,by:{}}));S.by=S.by||{};S.d=d;
  const ch=(o,k,t)=>{o.story=o.story||[];o.story.push({d,k,t});if(o.story.length>RT_STORY_MAX)o.story.splice(0,o.story.length-RT_STORY_MAX);};
  Object.keys(I.byV).forEach(v=>{const o=S.by[v]||(S.by[v]={story:[],tried:{}});o.tried=o.tried||{};const R=I.byV[v];const M=rtMirror(I,v,d,name);o.mirror=M;
    const tw=M.twin&&M.twin.pct>=0.6?M.twin.name:null;
    /* an adopted outlook: reverts if what it skipped would have won 5 units */
    if(o.adopted){const E=rtEval(R,o.adopted.ver,dayShiftR(o.adopted.since,1),d);o.adopted.live=E;
      if(E.pass&&E.delta<=RT_REVERT_U){ch(o,'revert',`I went back to my old ways. The calls I'd been skipping would have won ${(-E.delta).toFixed(1)} units, so ${rtLabel(o.adopted.ver)} wasn't me.`);o.tried[o.adopted.ver]=d;o.adopted=null;}}
    /* a trial: 14 days forward, nothing live changes */
    if(o.trial){const E=rtEval(R,o.trial.ver,dayShiftR(o.trial.since,1),d);o.trial.fw=E;const days=rtDays(o.trial.since,d);
      if(E.pass&&E.delta<=RT_DROP_U){ch(o,'drop',`The trial didn't hold. Skipping those calls cost me ${(-E.delta).toFixed(1)} units in ${days} days, so I'm dropping ${rtLabel(o.trial.ver)}.`);o.tried[o.trial.ver]=d;o.trial=null;}
      else if(days>=RT_TRIAL_DAYS&&E.pass>=RT_MIN_PASS&&E.delta>=RT_ADOPT_U&&!(E.ktwin!=null&&E.twin!=null&&E.ktwin>E.twin+RT_TWIN_TOL)){
        if(RT_WATCH.has(v)){ch(o,'pass',`My trial of ${rtLabel(o.trial.ver)} beat my old self by ${E.delta.toFixed(1)} units, but I'm winning as I am, so I'm only taking notes.`);o.tried[o.trial.ver]=d;o.trial=null;}
        else{o.adopted={ver:o.trial.ver,since:d,proof:E};ch(o,'adopt',`New walk in life: ${rtMe(o.trial.ver,tw).join('. ')}. In ${days} days the calls I would have skipped lost ${E.delta.toFixed(1)} units${E.twin!=null&&E.ktwin!=null&&E.ktwin<E.twin?`, and I stopped copying ${tw||'my twin'} as much (${Math.round(E.twin*100)}% to ${Math.round(E.ktwin*100)}%)`:''}.`);o.trial=null;}}
      /* v3.5.112 · Dec 24 audit: a trial that neither cleared the bar nor fell through it ran on forever (the Commissioner since Dec 6
         at −1.7u, the Oracle at +2.9u, the Underdog Spotter on 8 skipped calls: "day 18 of 14"), and while one ran the character could
         try nothing else. Past day 14, a trial that's behind or level ends with the old self kept; one that's ahead but short of the
         bar (or of skipped calls to judge it on) gets until day 28, then ends the same way. It goes on the tried list like a drop. */
      else if(days>=RT_TRIAL_DAYS&&(days>=RT_TRIAL_MAX||!(E.delta>0))){const dl=+E.delta||0;
        ch(o,'keep',`My trial of ${rtLabel(o.trial.ver)} ran ${days} days and didn't beat my old self by enough (${dl>=0?'+':'−'}${Math.abs(dl).toFixed(1)} units on the ${E.pass||0} calls it would have skipped), so I'm keeping my way.`);o.tried[o.trial.ver]=d;o.trial=null;}}
    /* the mirror: weekly, or sooner on a slide or when it has turned into a copy */
    const LB=(L&&L.by)||(S.league&&S.league.top)||{};
    const cand=!o.trial&&!o.adopted?((LB[v]||[]).find(x=>!(o.tried[x.ver]&&rtDays(o.tried[x.ver],d)<RT_COOL))||null):null;
    const weekly=!o.lastLook||rtDays(o.lastLook,d)>=7,early=!!cand&&!!o.lastLook&&rtDays(o.lastLook,d)>=3&&((M.slide<=RT_SLIDE&&M.slideN>=10)||(M.twin&&M.twin.pct>RT_TWIN));
    if(weekly||early){o.lastLook=d;const seen=[];if(M.twin&&M.twin.pct>=0.6)seen.push(`I pick like ${M.twin.name} ${Math.round(M.twin.pct*100)}% of the time`);
      if(M.weak.length)seen.push(`${M.weak[0].k.replace(/\|/g,' ')} keeps costing me (${M.weak[0].w}-${M.weak[0].l}, ${M.weak[0].u}u)`);
      if(M.fav!=null&&M.fav>=0.7)seen.push(`${Math.round(M.fav*100)}% of my sides are favorites`);if(M.slideN>=10&&M.slide<=RT_SLIDE)seen.push(`I'm ${M.slide}u over 21 days`);
      if(M.snipers.length)seen.push(`my best lane is ${M.snipers[0].k.replace(/\|/g,' ')} (${M.snipers[0].w}-${M.snipers[0].l}), and that one stays locked`);
      if(cand){o.trial={ver:cand.ver,since:d,league:cand};seen.push(`I'm trying ${rtLabel(cand.ver)} for ${RT_TRIAL_DAYS} days, quietly`);}
      if(seen.length)ch(o,'look',seen.join('. ')+'.');}
    /* the Confidence Protocol · v3.5.135: a recipe of Simulator and price. While each character's own number is the one on its picks there's
       nothing for it to set, so nothing new goes on trial or takes over (what's there stands, on the old number only) */
    const cp=o.cp||(o.cp={});if(opt&&opt.cpOff)return;
    if(cp.trial){const E=cpEval(cpRows(R,dayShiftR(cp.trial.since,1),d),cp.trial.m);cp.trial.fw=E;const days=rtDays(cp.trial.since,d);
      if(E&&E.n>=RT_CP_MIN&&E.gain<=RT_CP_DROP){cp.trial=null;cp.last=d;ch(o,'cpdrop',`My new way of setting my confidence was off by more than the old one, so I kept the old one.`);}
      else if(E&&days>=RT_TRIAL_DAYS&&E.n>=RT_CP_MIN&&E.gain>=RT_CP_GAIN){cp.adopted={...cp.trial.m,since:d,proof:E};cp.trial=null;
        ch(o,'cpadopt',`I set my own confidence now: ${Math.round(cp.adopted.w*100)}% the Sim's chance and ${Math.round((1-cp.adopted.w)*100)}% the price, checked against how often my own calls hit.`);}
      /* v3.5.112 · the same for the confidence recipe: past day 14 a recipe that isn't closer ends; one closer but short of the bar
         (or short of graded calls) gets until day 28 */
      else if(days>=RT_TRIAL_DAYS&&(days>=RT_TRIAL_MAX||!(E&&E.gain>0))){cp.trial=null;cp.last=d;ch(o,'cpkeep',`I tried setting my own confidence for ${days} days and it wasn't closer than the shared recipe by enough, so I kept the shared one.`);}}
    else if(!cp.adopted&&(!cp.last||rtDays(cp.last,d)>=7)){const F=cpFit(R,d);cp.last=d;if(F&&F.hold.brier<F.hold.cur){cp.trial={since:d,m:{w:F.w,bins:F.bins},hold:F.hold};}}
    if(cp.adopted){const E=cpEval(cpRows(R,dayShiftR(cp.adopted.since,1),d),cp.adopted);cp.adopted.live=E;if(E&&E.n>=RT_CP_MIN&&E.gain<=RT_CP_DROP){cp.adopted=null;cp.last=d;ch(o,'cprevert',`My own confidence recipe slipped, so I'm back on the shared one.`);}}});
  S.league=L?{d,n:L.n,top:Object.fromEntries(Object.entries(L.by).map(([v,a])=>[v,a.slice(0,3)]))}:S.league;return S;}

/* ───────────────────────── the machine side ───────────────────────── */
let RT_IDX=null,RT_BUSY=false;
function rtState(){try{return(typeof roGet==='function'?roGet(RT_KEY,null,60e3):get(RT_KEY,null))||null;}catch(e){return null;}}
function rtIsChar(v){return!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid&&v!=='Blend');}
function rtBuildIndex(){const V=(typeof roGet==='function'?roGet(VOICES_KEY,[],30e3):get(VOICES_KEY,[]))||[];let sims=null;try{if(typeof confSims==='function')sims=confSims(V);}catch(e){}
  const simOf=x=>sims?sims.get(x.sp+'|'+x.game+'|'+rtDay(x.date)+'|'+x.market):null;
  const I=rtIndex(V,{isChar:rtIsChar,conf:x=>{try{return typeof numOld==='function'?numOld(x):typeof confOf==='function'?confOf(x):null;}catch(e){return null;}},
    base:x=>{try{return x.cfb!=null?+x.cfb:typeof confBase==='function'?confBase(x,simOf(x)):null;}catch(e){return null;}}});
  /* the protocol's two ingredients for every call: the Sim's chance for its side and the price's */
  const byId=new Map(V.map(x=>[x.id,x]));I.C.forEach(r=>{const x=byId.get(r.id);if(!x)return;try{r.simS=typeof confSideP==='function'?confSideP(x,simOf(x)):null;}catch(e){r.simS=null;}
    try{r.mkt=typeof confMkt==='function'?confMkt(x.price):null;}catch(e){r.mkt=null;}});
  RT_IDX={at:Date.now(),n:V.length,I};return I;}
/* once a day the Desk is open: index, league, step. Idle slices, never on a relay page, never while the master evaluation runs */
async function rtTick(force){if(RT_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(RT_KEY,null);if(!force&&S0&&S0.d===d)return S0;RT_BUSY=true;
  try{const idle=async()=>{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}};await idle();const I=rtBuildIndex();await idle();
    const vers=rtVersions(),L={n:0,by:{}};for(const v of Object.keys(I.byV)){await idle();const one=rtLeague({byV:{[v]:I.byV[v]}},{versions:vers,to:dayBefore(d)});L.n+=one.n;if(one.by[v])L.by[v]=one.by[v];}
    await idle();const S=rtStep(S0,I,L,d,{name:v=>{try{return charName(v);}catch(e){return v;}},cpOff:typeof accordOn==='function'&&accordOn()});set(RT_KEY,S);
    try{if(typeof healLog==='function')healLog('Retreat',`${L.n.toLocaleString()} versions tested; ${Object.values(S.by).filter(o=>o.trial).length} on trial, ${Object.values(S.by).filter(o=>o.adopted).length} adopted`);}catch(e){}
    return S;}catch(e){console.warn('retreat',e);return null;}finally{RT_BUSY=false;}}
/* the live gate: an adopted outlook keeps a call off the official card, the parlays and Draft Night. Only calls dated after the day it was
   adopted; Sniper lanes locked; the Brain never. Returns the reason, or null. */
const RT_GATE_C={sig:'',m:null};
function rtTodayMap(){const V=(typeof roGet==='function'?roGet(VOICES_KEY,[],30e3):get(VOICES_KEY,[]))||[];const sig=V.length+'|'+(V.length?V[V.length-1].id:'');if(RT_GATE_C.sig===sig)return RT_GATE_C.m;
  const from=dayShiftR(typeof today==='function'?today():new Date().toISOString(),-3),M=new Map();for(let i=V.length-1;i>=0;i--){const x=V[i];if(!x)continue;if(rtDay(x.date)<from)continue;
    const m=x.market==='moneyline'?'ml':x.market;const k=x.sp+'|'+x.game+'|'+rtDay(x.date)+'|'+m;let o=M.get(k);if(!o)M.set(k,o=new Map());if(!o.has(x.voice))o.set(x.voice,x.side);}
  RT_GATE_C.sig=sig;RT_GATE_C.m=M;return M;}
function rtGate(c){try{if(!c||c.seat||RT_WATCH.has(c.voice))return null;const S=rtState();const o=S&&S.by&&S.by[c.voice];if(!o||!o.adopted)return null;
    const d=rtDay(c.date);if(!d||d<=rtDay(o.adopted.since))return null;const m=c.market==='moneyline'?'ml':c.market;if(m!=='ml'&&m!=='spread'&&m!=='total')return null;
    const ln=typeof sigLaneOf==='function'?sigLaneOf(c.voice,c):null;const T=o.mirror&&o.mirror.twin;const G=rtTodayMap().get(c.sp+'|'+c.game+'|'+d+'|'+m);
    let mentor=false;if(G&&ln&&(ln.badge==='noise'||ln.badge==='trap')&&typeof sigTable==='function'){const ST=sigTable();G.forEach((sd,w)=>{if(w===c.voice||sd!==c.side)return;const z=(ST[w]||[]).find(y=>y.k===ln.k);if(z&&z.badge==='sniper')mentor=true;});}
    const pdog=c.sp==='nhl'&&m==='spread'&&rtLane({sp:c.sp,m,side:c.side,price:c.price,line:c.line})==='nhl|spread|dog';let own=false;
    if(pdog&&typeof sigTable==='function'){let b=null;Object.entries(sigTable()).forEach(([w,a])=>{const z=a.find(y=>y.k==='nhl|spread|dog');if(z&&z.n>=10&&(!b||z.u>b.u))b={w,u:z.u};});own=!!(b&&b.u>0&&b.w===c.voice);}
    const r={badge:ln?ln.badge:null,price:c.price!=null&&isFinite(+c.price)?+c.price:null,tsame:!!(T&&G&&G.get(T.with)===c.side),tp:T?T.pct:0,mentor,pdog,owner:own};
    const p=rtPass(r,rtParse(o.adopted.ver));return p?`its new outlook (${RT_OUT[p].lab})`:null;}catch(e){return null;}}
/* the protocol, live: replaces a character's % only once adopted, and only for calls dated after that day (records never move) */
function cpAdjust(x,sim,base,cf){try{if(!x||RT_WATCH.has(x.voice)||base==null||cf==null)return null;const S=rtState();const o=S&&S.by&&S.by[x.voice];const A=o&&o.cp&&o.cp.adopted;if(!A)return null;
    if(rtDay(x.date)<=rtDay(A.since))return null;const m=x.market==='moneyline'?'ml':x.market;
    const r={cur:cf,base,simS:typeof confSideP==='function'?confSideP(x,sim):null,mkt:typeof confMkt==='function'?confMkt(x.price):null,m};
    const p=cpApply(A.bins&&A.bins[m],cpRaw(r,A.w));return p==null?null:+p.toFixed(4);}catch(e){return null;}}
/* "why this %": the shared start and the two biggest nudges from its own record, in plain words */
const RT_MK={ml:'moneyline',spread:'spread',total:'total'},RT_ROLE={fav:'favorites',dog:'dogs',over:'overs',under:'unders',home:'at home',road:'on the road',tot:''};
function cpWhy(c){try{
    /* v3.5.135 · says what the number is really made of: a spot's rate, the character's own read and record, or (no own number yet) the old start */
    if(c&&c.seat&&typeof SEATS!=='undefined'&&SEATS[c.seat])return[`its spot: ${SEATS[c.seat].long}`];
    if(c&&c.cfown&&typeof ownNow==='function'&&ownNow(c)){if(c.voice==='Banker')return[`the average of ${c.cast||'the'} characters' own numbers on this bet`];const o=['its own read, and how often reads like it have won for it'];
      if(typeof seatCls==='function'&&seatCls(c.sp,c.market,c.price))o.push('held close to a coin flip until this kind of bet earns more');if(Array.isArray(c.cff)&&c.cff.some(f=>/^blacklisted/.test(f)))o.push('capped: blacklisted');return o;}
    const out=[];if(c.cfb!=null)out.push(`starts at ${Math.round(c.cfb*100)}% from the Sim and the price`);
    (Array.isArray(c.cfw)?c.cfw:[]).slice(0,2).forEach(w=>{const m=String(w).match(/^(.*?)\s*([+-]?\d*\.?\d+)$/);if(!m)return;const p=m[1].trim().split(/\s+/),d=+m[2];if(!isFinite(d)||!d)return;
      const sp=(p[0]||'').toUpperCase(),mk=RT_MK[p[1]]||'',rl=p[2]&&p[2].startsWith('t:')?'on '+p[2].slice(2):p[2]&&p[2].startsWith('f:')?'('+p[2].slice(2)+')':RT_ROLE[p[2]]||'';
      const what=[sp,mk,rl].filter(Boolean).join(' ')||'overall';out.push(`its ${what} record ${d>0?'adds':'takes off'} a little`);});
    if(Array.isArray(c.cff)&&c.cff.length)out.push('capped: '+String(c.cff[0]).split(':')[0]);return out.slice(0,3);}catch(e){return[];}}
/* the public cut, for the Cast card */
function retreatPub(v){try{const S=rtState();const o=S&&S.by&&S.by[v];if(!o)return null;const M=o.mirror||{};const tw=M.twin&&M.twin.pct>=0.6?M.twin:null;const cp=o.cp||{};
    return{twin:tw?{with:tw.name,pct:tw.pct}:null,trying:o.trial?{lab:rtLabel(o.trial.ver),day:Math.min(RT_TRIAL_MAX,rtDays(o.trial.since,S.d)),of:rtDays(o.trial.since,S.d)>RT_TRIAL_DAYS?RT_TRIAL_MAX:RT_TRIAL_DAYS}:null,
      walk:o.adopted?{lab:rtLabel(o.adopted.ver),since:o.adopted.since,me:rtMe(o.adopted.ver,tw?tw.name:null)}:null,watch:RT_WATCH.has(v)||undefined,
      conf:typeof accordOn==='function'&&accordOn()?null:cp.adopted?{own:true,w:cp.adopted.w,since:cp.adopted.since}:cp.trial?{own:false,w:cp.trial.m.w,day:Math.min(RT_TRIAL_MAX,rtDays(cp.trial.since,S.d)),of:rtDays(cp.trial.since,S.d)>RT_TRIAL_DAYS?RT_TRIAL_MAX:RT_TRIAL_DAYS}:null,
      story:(o.story||[]).slice(-3).reverse().map(x=>({d:x.d,t:x.t}))};}catch(e){return null;}}
/* the Command Deck's Retreat log and a character's own page */
function retreatLogHtml(){try{const S=rtState();const e=typeof txtEsc==='function'?txtEsc:String;const nm=v=>{try{return charName(v);}catch(x){return v;}};
    const rows=S&&S.by?Object.entries(S.by).filter(([v])=>rtIsChar(v)):[];
    return`<div class="tkt" id="retreatLog" style="border-left:3px solid var(--gold)"><h3 style="margin:0 0 4px">🧘 The Retreat</h3>
    <div class="sub" style="font-size:10.5px">${S?`Last look ${e(S.d)}. ${S.league?`${(S.league.n||0).toLocaleString()} versions tested in the Shadow League. `:''}Shadow first: an outlook changes live picks only after a 14-day forward trial, and never in a Sniper lane.`:'The first look in the mirror runs the first time the Desk sits idle today.'}</div>
    ${rows.map(([v,o])=>{const M=o.mirror||{},t=M.twin;return`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${e(nm(v))}</b>${t?` · twin: ${e(t.name)} ${Math.round(t.pct*100)}%`:''}${o.adopted?` · <span style="color:var(--win)">walks: ${e(rtLabel(o.adopted.ver))}</span>`:''}${o.trial?` · trying: ${e(rtLabel(o.trial.ver))} (day ${rtDays(o.trial.since,S.d)} of ${rtDays(o.trial.since,S.d)>RT_TRIAL_DAYS?RT_TRIAL_MAX+', ahead but short of the bar':RT_TRIAL_DAYS})`:''}${o.cp&&o.cp.adopted?' · own confidence':o.cp&&o.cp.trial?' · confidence on trial':''}
      ${(o.story||[]).length?`<div style="color:var(--mute);font-size:9.5px">${e(o.story[o.story.length-1].d)} · ${e(o.story[o.story.length-1].t)}</div>`:''}</div>`;}).join('')}</div>`;}catch(e){return'';}}
function retreatHtml(v){try{const P=retreatPub(v);if(!P)return'';const e=typeof txtEsc==='function'?txtEsc:String;
    return`<div class="card"><div style="font:800 14px system-ui">🧘 The Retreat <span class="muted">(shadow first)</span></div>
      <div class="mono" style="font-size:12px;line-height:1.7">${P.twin?`Twin meter: ${Math.round(P.twin.pct*100)}% with ${e(P.twin.with)}<br>`:''}${P.walk?`Walks: ${e(P.walk.lab)} since ${e(P.walk.since)}<br>`:''}${P.trying?`Trying: ${e(P.trying.lab)} · day ${P.trying.day} of ${P.trying.of}<br>`:''}
      ${P.story.map(x=>`<div style="color:var(--mute);font-size:11px">${e(x.d)} · ${e(x.t)}</div>`).join('')}</div></div>`;}catch(e){return'';}}
if(typeof window!=='undefined'&&!window.__RT_WIRED__){window.__RT_WIRED__=1;
  /* the live gate rides on the official card: same answer as before unless an adopted outlook skips the call */
  if(typeof isOfficial==='function'){const IO0=isOfficial;isOfficial=function(x){const ok=IO0(x);if(!ok)return ok;return rtGate(x)?false:ok;};}
  if(typeof engineRoomHtml==='function'){const ER1=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=retreatLogHtml();}catch(e){}return ER1()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_RETREAT__){window.addEventListener('load',()=>setTimeout(()=>{rtTick().catch(()=>{});},150e3));setInterval(()=>{rtTick().catch(()=>{});},45*60e3);}}
