/* ══ machine v3.5.114 · EARNED CONFIDENCE (desk-earn.js) ══
   Dec 25, Chris: "I'm not a huge fan of capping the confidence in characters… confidence should be naturally selected and when a
   character understands it's not the best at one genre it might be great with specific teams and players… the cap is too broad in how
   it works". Then "Deep research these".
   What the cap did (desk-womb.js §10, Nov 23 on): it only ever cut a number, by bet type and price, for every sport and team alike.
   Since Nov 26 it had the cast saying 49.6% on calls that hit 54.8%.
   WHAT THIS DOES. From EARN_FROM a character's confidence is its own number, moved up or down by what its own graded calls have
   earned, each day from the days before it, on the log-odds scale:
     · at the numbers it says (does its 70 hit 70?)          · in that sport          · in that kind of bet (sport × bet × side)
     · at that price (moneylines)          · with that team (sides), or on those two teams' games (that side of the total)
   Each record speaks only for what it proves: a thin one leans on the wider one above it (partial pooling, one fit for the whole desk),
   so 3-0 with a team moves a number a point or two, never to 90%. No ceiling, no floor, no level: a strong record breaks free on its own.
   HOW LOUD A TEAM RECORD SPEAKS IS EARNED TOO. Every character has its own dial for its team book, from 0 (its team records have told
   us nothing about its next call) to 1.5, moved only by whether listening to them would have helped on calls it hadn't made yet.
   POSTED DAYS STAND. Every day before EARN_FROM keeps the number and the cap it was graded under. From EARN_FROM a call's number is
   stamped on it once its game starts (x.ec, tenths of a percent), so a posted day never moves.
   EVOLUTION. With no cap to tighten, a Legacy level is a fresh book: every call from before it evolved counts half as much as one since
   (half again for each later level), so its new results move its confidence about twice as fast, up or down.
   Why it's built this way (read Dec 25): Brown 2008 (raw records predict worse than ignoring them; records shrunk toward the group cut
   the miss by a third or more), Pericchi & Perez 2025 (one equal shrink for all buries the truly exceptional), Niculescu-Mizil &
   Caruana 2005 (bins, which the cap used, need thousands of cases; a two-number curve wins under that).
   REPLAY, each day read only from the days before it, the settings chosen on Nov 26 to Dec 7, judged on Dec 8 to 24 (10,750 calls that
   hit 54.3%): the cap said 49.7%, no cap 55.1%, earned 54.6%, and earned came closer than the cap (z 2.3) and than no cap (z 3.5); the
   price alone (54.6%) is still closest of all. The official card under today's rules, Nov 26 to Dec 24, three a day each: with the cap
   463-128 (+44.1u), with no cap 557-190 (+43.3u), earned 484-118 (+67.5u); as different picks 156-46 (+12.0u), 190-97 (-5.9u) and
   156-49 (+10.7u). So taking the cap off and putting nothing in its place would hurt; earning it holds the card and tells the truth. */
const EARN_FROM='2026-12-26',EARN_KEY='d4.earn',EARN_VER=1,EARN_LAG=2;
/* the layers, in the order they're read: λ = how many calls' worth of doubt a record has to overcome */
const EARN_L=[{id:'me',lam:20},{id:'tilt',lam:20,slope:1},{id:'sport',lam:40},{id:'lane',lam:40},{id:'price',lam:40},{id:'team',lam:20},{id:'tot',lam:20}];
const EARN_DESK=20,EARN_IT=12,EARN_DIAL={w0:0.5,k:1,max:1.5},EARN_LO=0.02,EARN_HI=0.98;
/* what each team dial had learned from Nov 21 to Dec 24 (the machine keeps adding to the same sums) */
const EARN_SEED={thru:'2026-12-24',S:{Sim:{a:-0.2065,b:1.4644},Coach:{a:0.089,b:0.3878},Power:{a:1.1252,b:0.6946},Scout:{a:-0.1234,b:0.9499},Banker:{a:0.9319,b:0.5705},Judge:{a:0.1666,b:1.4315},Covers:{a:-0.164,b:0.7852},'Most common':{a:0.4499,b:0.2288},Pred:{a:0.1593,b:0.0451},H_L2e1:{a:-0.3457,b:1.0427},H_L3e1:{a:-0.1397,b:0.5872},Brain:{a:-0.0161,b:0.0125},Dog:{a:-0.0107,b:0.0169},Trends:{a:-0.0399,b:0.0004},H_L5e2:{a:0.1225,b:0.1767}}};
const earnClamp=(x,a,b)=>x<a?a:x>b?b:x;
const earnLg=p=>{p=earnClamp(+p,EARN_LO,EARN_HI);return Math.log(p/(1-p));};
const earnSg=z=>1/(1+Math.exp(-z));

/* ───────────── PURE: the fit ───────────── */
/* a row: {v,sp,m,sd,role,band,tm,h,a,d,x,y}; its key in every layer (a total sits in both teams' books) */
function earnKeys(r){const t=r.m==='total',V=r.v+'|';return[r.v,r.v,V+r.sp,V+r.sp+'|'+r.m+'|'+r.role,r.m==='ml'?V+r.band:null,!t&&r.tm?V+r.sp+'|'+r.tm:null,t&&r.h&&r.a?[V+r.sp+'|'+r.h+'|'+r.sd,V+r.sp+'|'+r.a+'|'+r.sd]:null];}
/* the rows as columns, in day order (a day's model reads the front of them) */
function earnPrep(rows){const R=rows.slice().sort((p,q)=>p.d<q.d?-1:p.d>q.d?1:0),n=R.length,K=R.map(earnKeys);
  const C=EARN_L.map((L,j)=>{const M=new Map(),A=new Int32Array(n).fill(-1);let B=null;const id=k=>{let i=M.get(k);if(i===undefined){i=M.size;M.set(k,i);}return i;};
    for(let i=0;i<n;i++){const k=K[i][j];if(k==null)continue;if(Array.isArray(k)){if(!B)B=new Int32Array(n).fill(-1);A[i]=id(k[0]);B[i]=id(k[1]);}else A[i]=id(k);}return{M,A,B};});
  return{R,n,C,x:Float64Array.from(R,r=>r.x),y:Float64Array.from(R,r=>r.y),d:R.map(r=>r.d)};}
/* one penalized logistic fit on the first N rows, layer by layer until it settles. w: a row's weight (the fresh book), or null */
function earnFit(P,N,w){const x=P.x,y=P.y;let a0=0,b0=0;const beta=P.C.map(c=>new Float64Array(c.M.size)),cnt=P.C.map(c=>new Int32Array(c.M.size)),win=P.C.map(c=>new Int32Array(c.M.size));
  const z=new Float64Array(N);for(let i=0;i<N;i++)z[i]=x[i];const mx=Math.max(1,...beta.map(b=>b.length)),g=new Float64Array(mx),h=new Float64Array(mx);
  P.C.forEach((c,j)=>{for(let i=0;i<N;i++){const a=c.A[i];if(a<0)continue;cnt[j][a]++;if(y[i])win[j][a]++;if(c.B){const b=c.B[i];cnt[j][b]++;if(y[i])win[j][b]++;}}});
  const desk=s=>{let G=0,H=0;for(let i=0;i<N;i++){const p=earnSg(z[i]),q=s?x[i]:1,W=w?w[i]:1;G+=W*(y[i]-p)*q;H+=W*p*(1-p)*q*q;}const d=(G-EARN_DESK*(s?a0:b0))/(H+EARN_DESK);if(s)a0+=d;else b0+=d;for(let i=0;i<N;i++)z[i]+=s?d*x[i]:d;};
  for(let t=0;t<EARN_IT&&N;t++){desk(1);desk(0);P.C.forEach(({A,B},j)=>{const L=EARN_L[j],be=beta[j],m=be.length;g.fill(0,0,m);h.fill(0,0,m);
      for(let i=0;i<N;i++){const a=A[i];if(a<0)continue;const p=earnSg(z[i]),q=L.slope?x[i]:1,W=w?w[i]:1,e=W*(y[i]-p)*q,v=W*p*(1-p)*q*q;g[a]+=e;h[a]+=v;if(B){g[B[i]]+=e;h[B[i]]+=v;}}
      for(let k=0;k<m;k++){g[k]=(g[k]-L.lam*be[k])/(h[k]*(B?2:1)+L.lam);be[k]+=g[k];}
      for(let i=0;i<N;i++){const a=A[i];if(a<0)continue;z[i]+=(L.slope?x[i]:1)*g[a]+(B?g[B[i]]:0);}});}
  return{a0,b0,beta,cnt,win,maps:P.C.map(c=>c.M),n:N};}
/* what each layer says about one call: parts in log-odds, with the record behind it */
function earnParts(M,r){const K=earnKeys(r),x=r.x;const parts=EARN_L.map((L,j)=>{const ks=K[j]==null?[]:Array.isArray(K[j])?K[j]:[K[j]];let v=0,n=0,w=0;
    ks.forEach(k=>{const i=M.maps[j].get(k);if(i===undefined)return;v+=M.beta[j][i];n+=M.cnt[j][i];w+=M.win[j][i];});return{id:L.id,z:L.slope?v*x:v,n,w};});
  return{x,desk:x*M.a0+M.b0,parts};}
const earnTeamZ=q=>q.parts[5].z+q.parts[6].z;
/* the number: its own read, the desk's lesson, its record, and its team book at its own dial */
function earnNum(q,dial){let z=q.x+q.desk;q.parts.forEach((o,j)=>{z+=j>=5?dial*o.z:o.z;});return earnClamp(earnSg(z),EARN_LO,EARN_HI);}
/* a character's dial: how much listening to its team book would have helped so far (Newton step on calls it hadn't made yet) */
const earnDialOf=s=>earnClamp((EARN_DIAL.k*EARN_DIAL.w0+(s?s.a:0))/(EARN_DIAL.k+(s?s.b:0)),0,EARN_DIAL.max);
function earnDialAdd(S,v,q,y){const t=earnTeamZ(q);if(!t)return;let z=q.x+q.desk;q.parts.forEach((o,j)=>{if(j<5)z+=o.z;});const p=earnSg(z),s=S[v]||(S[v]={a:0,b:0});s.a+=(y-p)*t;s.b+=p*(1-p)*t*t;}
/* a call's weight on day D: half for every time its character has evolved since (evo: {voice:[days it evolved, first day of the new book]}) */
function earnW(r,D,evo){const E=evo&&evo[r.v];if(!E)return 1;let w=1;E.forEach(e=>{if(r.d<e&&e<=D)w/=2;});return w;}
function earnFitDay(P,D,evo){let lo=0,hi=P.n;while(lo<hi){const m=(lo+hi)>>1;if(P.d[m]<D)lo=m+1;else hi=m;}
  let w=null;if(evo&&Object.keys(evo).length){w=new Float64Array(lo);for(let i=0;i<lo;i++)w[i]=earnW(P.R[i],D,evo);}return earnFit(P,lo,w);}
/* the whole season, day by day, each call read only from the days before it (the replay and the tests) */
function earnWalk(rows,o){o=o||{};const P=earnPrep(rows),days=[...new Set(P.d)],S={},out=[];
  days.forEach(D=>{if(o.from&&D<o.from)return;const M=earnFitDay(P,D,o.evo),day=[];for(let i=0;i<P.n;i++)if(P.d[i]===D)day.push(P.R[i]);
    day.forEach(r=>{const q=earnParts(M,r),dial=earnDialOf(S[r.v]);out.push({r,q,dial,p:earnNum(q,dial)});});
    out.slice(-day.length).forEach(e=>{if(e.r.y!=null&&!e.r.heavy)earnDialAdd(S,e.r.v,e.q,e.r.y);});});
  return{out,S,P};}

/* ───────────── the machine ───────────── */
const earnFrom=()=>{try{return(typeof window!=='undefined'&&window.__EARN_FROM__)||EARN_FROM;}catch(e){return EARN_FROM;}};
const earnOn=d=>!!d&&!(typeof window!=='undefined'&&window.__NO_STANDARD__)&&String(d).slice(0,10)>=earnFrom();   /* (a test of something else sets __NO_STANDARD__) */
const earnMk=x=>x.market==='moneyline'?'ml':x.market;
/* its own number: a founder's after the Coach, the chemistry, the weather and memory; an heir's its own measured chance */
/* v3.5.135 · from the accord's first card it learns and speaks on the old number on every day, own numbers in charge or not (numOld) */
function earnOwn(x){try{if(x&&(x.cfown||x.seat)&&typeof accordPast==='function'&&accordPast()){x={...x,cf:numOld(x)};delete x.cfown;delete x.seat;}
  const kid=CHARS[x.voice]&&CHARS[x.voice].kid;const c=kid?confOf(x):typeof WB_CC0==='function'?WB_CC0(x):confOf(x);return c==null||c===''||!isFinite(+c)?null:+c;}catch(e){return null;}}
function earnRowOf(x,c){if(!x||!CHARS[x.voice]||x.voice==='Lab'||x.voice==='Blend')return null;const m=earnMk(x);if(m!=='ml'&&m!=='spread'&&m!=='total'||!x.side)return null;if(c==null||!isFinite(+c))return null;
  const g=String(x.game||'').split('@'),pr=x.price!=null&&x.price!==''&&isFinite(+x.price)?+x.price:null,ln=x.line!=null&&x.line!==''&&isFinite(+x.line)?+x.line:null;
  return{v:x.voice,sp:x.sp,m,sd:x.side,role:wbRole(m,x.side,ln,pr),band:pr==null?'na':pr<=-500?'heavy':wbBand(pr),heavy:m==='ml'&&pr!=null&&pr<=-500,tm:m==='total'?null:(x.side==='home'?g[1]:g[0])||null,a:g[0]||null,h:g[1]||null,d:String(x.date||'').slice(0,10),x:earnLg(c)};}
/* what stands behind today's numbers: how many calls were graded on days before today, how many hit, and who has evolved. While that
   holds, so does the model; a call graded today waits for tomorrow's. Looked at once per read of the ledger, without working out a single number */
let EARN_P=null,EARN_OWN=new Map(),EARN_M=new Map(),EARN_D=new Map(),EARN_K=null,EARN_T=null,EARN_BUSY=false;
const earnUse=x=>!!x&&!!x.graded&&!x.push&&x.hit!=null&&!!CHARS[x.voice]&&!(typeof confPre==='function'&&confPre(x));
function earnKey(){const V=roGet(VOICES_KEY,[],30e3)||[],t=today(),lg=typeof WB_LEGM!=='undefined'?WB_LEGM:null;
  if(EARN_K&&EARN_K.V===V&&EARN_K.t===t&&EARN_K.lg===lg)return EARN_K;let n=0,w=0;for(let i=0;i<V.length;i++){const x=V[i];if(!earnUse(x)||String(x.date||'').slice(0,10)>=t)continue;n++;if(x.hit)w++;}
  const evo=earnEvo();return EARN_K={V,t,lg,evo,k:[EARN_VER,t,n,w,JSON.stringify(evo)].join('|')};}
/* the graded calls before today as rows (its own number on a graded call never changes, so it's read once) */
function earnTable(){const K=earnKey();if(EARN_P&&EARN_P.k===K.k)return EARN_P;if(typeof wbLegHook==='function')wbLegHook();if(EARN_OWN.size>6e4)EARN_OWN.clear();const rows=[];
  K.V.forEach(x=>{if(!earnUse(x)||String(x.date||'').slice(0,10)>=K.t)return;const id=x.id+'|'+x.price+(typeof accordPast==='function'&&accordPast()?'|a':'');let c=EARN_OWN.get(id);if(c===undefined){c=earnOwn(x);EARN_OWN.set(id,c);}
    const r=earnRowOf(x,c);if(!r)return;r.y=x.hit?1:0;rows.push(r);});
  const P=earnPrep(rows);P.k=K.k;P.evo=K.evo;P.mm=new Map();EARN_P=P;EARN_D.clear();return P;}
/* the days each character's book starts fresh: the day after it evolved */
function earnEvo(){const o={};try{Object.entries(typeof WB_LEGM!=='undefined'&&WB_LEGM||{}).forEach(([v,L])=>{const D=new Set();(L.hist||[]).forEach(h=>{if(h&&h.at)D.add(dayShift(h.at,1));});if(L.n>=2&&L.from)D.add(String(L.from).slice(0,10));if(D.size)o[v]=[...D].sort();});}catch(e){}return o;}
/* today's model is kept for the tab, so the next page opens with it instead of working it out again */
const EARN_SS='earn.today';
function earnPack(M){return{a0:M.a0,b0:M.b0,n:M.n,L:M.maps.map((m,j)=>[...m].map(([k,i])=>[k,+M.beta[j][i].toFixed(5),M.cnt[j][i],M.win[j][i]]))};}
function earnUnpack(o){const maps=[],beta=[],cnt=[],win=[];o.L.forEach(l=>{const m=new Map(),b=new Float64Array(l.length),c=new Int32Array(l.length),w=new Int32Array(l.length);l.forEach((e,i)=>{m.set(e[0],i);b[i]=e[1];c[i]=e[2];w[i]=e[3];});maps.push(m);beta.push(b);cnt.push(c);win.push(w);});return{a0:o.a0,b0:o.b0,n:o.n,maps,beta,cnt,win};}
function earnToday(){const K=earnKey();if(EARN_T&&EARN_T.k===K.k)return EARN_T;
  try{const o=JSON.parse(sessionStorage.getItem(EARN_SS)||'null');if(o&&o.k===K.k&&o.f===earnFrom())return EARN_T={k:K.k,M:earnUnpack(o.M),D:o.D};}catch(e){}
  const P=earnTable();const M=earnFitDay(P,K.t,P.evo);EARN_T={k:K.k,M,D:null};P.mm.set(K.t,M);EARN_T.D=earnDials0(K.t);
  try{sessionStorage.setItem(EARN_SS,JSON.stringify({k:K.k,f:earnFrom(),M:earnPack(M),D:EARN_T.D}));}catch(e){}return EARN_T;}
/* a day's model: every call graded on the days before it (a day still to come reads today's) */
function earnModel(D){if(D>=today())return earnToday().M;const P=earnTable();let M=P.mm.get(D);if(M)return M;let lo=0,hi=P.n;while(lo<hi){const m=(lo+hi)>>1;if(P.d[m]<D)lo=m+1;else hi=m;}let s=0;for(let i=0;i<lo;i++)s+=P.y[i]*(1+i%97);
  const k=[D,lo,s,JSON.stringify(P.evo)].join('|');M=EARN_M.get(k);if(!M){if(EARN_M.size>80)EARN_M.clear();M=earnFitDay(P,D,P.evo);EARN_M.set(k,M);}P.mm.set(D,M);return M;}
/* the dials on day D: the kept sum, plus the days since that have been graded (two days back, so late finals are in) */
function earnState(){try{return roGet(EARN_KEY,null,60e3)||null;}catch(e){return null;}}
function earnBase(){try{if(typeof window!=='undefined'&&window.__EARN_NOSEED__)return{thru:'',S:{}};const s=earnState();if(s&&s.v===EARN_VER&&s.dial&&s.dial.thru>EARN_SEED.thru)return s.dial;}catch(e){}return EARN_SEED;}
function earnDials(D){return D>=today()?earnToday().D:earnDials0(D);}
function earnDials0(D){const B=earnBase(),to=dayShift(D,-EARN_LAG+1),k=B.thru+'|'+to;if(B.thru&&dayShift(B.thru,1)>=to)return{S:B.S,thru:B.thru,base:B.thru};   /* (nothing new since the kept sum) */
  const P=earnTable();let R=EARN_D.get(k);if(R)return R;
  const S=JSON.parse(JSON.stringify(B.S||{}));let thru=B.thru,todo=[...new Set(P.d)].filter(d=>d>B.thru&&d<to);
  /* walked from the nearest day already worked out */
  let near=null;EARN_D.forEach(v=>{if(v.base===B.thru&&v.thru<to&&(!near||v.thru>near.thru))near=v;});
  if(near){Object.keys(S).forEach(v=>delete S[v]);Object.assign(S,JSON.parse(JSON.stringify(near.S)));todo=todo.filter(d=>d>near.thru);thru=near.thru;}
  todo.forEach(d=>{const M=earnModel(d);for(let i=0;i<P.n;i++){const r=P.R[i];if(r.d!==d||r.heavy)continue;earnDialAdd(S,r.v,earnParts(M,r),r.y);}thru=d;});
  R={S,thru,base:B.thru};EARN_D.set(k,R);return R;}
/* one call, read in full: {own, p, dial, q} (c: the number it would carry otherwise) */
function earnRead(x,c){const d=String(x&&x.date||'').slice(0,10);if(c==null)c=earnOwn(x);const r=earnRowOf(x,c);if(!r||!d)return null;const M=earnModel(d),q=earnParts(M,r),dial=earnDialOf(earnDials(d).S[x.voice]);
  return{own:+c,p:+earnNum(q,dial).toFixed(4),dial,q,r};}
/* the number this call carries, in place of the cap (null: not one of these calls, or a day before EARN_FROM) */
function earnOf(x,c){if(!x||!earnOn(x.date)||!CHARS[x.voice])return null;if(x.ec!=null&&isFinite(+x.ec))return +x.ec/1000;const R=earnRead(x,c);return R?R.p:null;}
/* why it says that number: [{k, d: points, t: words}] in reading order */
const EARN_SP={nfl:'NFL',ncaaf:'CFB',nba:'NBA',ncaab:'CBB',nhl:'NHL',mlb:'MLB'};
function earnWhy(x){try{const R=earnRead(x);if(!R)return null;const q=R.q,z0=q.x;let z=z0;const out=[];const step=(k,dz,t)=>{const a=earnSg(z);z+=dz;const d=Math.round((earnSg(z)-a)*1000)/10;if(Math.abs(d)>=0.1)out.push({k,d,t});};
    const rec=o=>o.n?`${o.w}-${o.n-o.w}`:'';const by=Object.fromEntries(q.parts.map(o=>[o.id,o]));const sp=EARN_SP[x.sp]||String(x.sp||'').toUpperCase();
    step('say',q.desk+by.me.z+by.tilt.z,'at the numbers it says');step('sport',by.sport.z,`${sp} ${rec(by.sport)}`);
    step('lane',by.lane.z,`${wbLaneLab([x.sp,R.r.m,R.r.role].join('|'))} ${rec(by.lane)}`);step('price',by.price.z,`at that price ${rec(by.price)}`);
    const T=R.r.m==='total'?by.tot:by.team;step('team',R.dial*T.z,`${R.r.m==='total'?`${R.r.a} & ${R.r.h} ${R.r.sd}s`:`with ${R.r.tm}`} ${rec(T)}`);
    return{own:Math.round(R.own*100),p:R.p,dial:R.dial,parts:out,team:T.n?{n:T.n,w:T.w,t:R.r.tm}:null};}catch(e){return null;}}

/* the stamp: a call's number is written on it once its game starts, and stands from then on */
function earnStarted(x){try{if(x.graded||x.hit!=null||x.push)return true;return typeof deskStarted==='function'?!!deskStarted(x):typeof sncStarted==='function'&&!!sncStarted(x.sp,x.game);}catch(e){return false;}}
const earnOwed=(x,f)=>!!x&&x.ec==null&&!!CHARS[x.voice]&&String(x.date||'').slice(0,10)>=f&&!(typeof confPre==='function'&&confPre(x))&&earnStarted(x)&&!!earnRowOf(x,0.5);
function earnStamp(V){let n=0;const f=earnFrom();for(let i=V.length-1;i>=0;i--){const x=V[i];if(!earnOwed(x,f))continue;const R=earnRead(x);if(!R)continue;x.ec=Math.round(R.p*1000);n++;}return n;}
/* the tally: on every call graded since EARN_FROM, how close the earned number came, against what the cap would have said and the price */
const earnLoss=(p,y)=>{p=earnClamp(p,0.02,0.98);return-(y?Math.log(p):Math.log(1-p));};
function earnTally(T0,V,cap,mkt){const T=Object.assign({n:0,w:0,e:0,c:0,m:0,se:0,sc:0,sm:0,by:{},seen:{}},T0||{});T.by=Object.assign({},T.by);T.seen=Object.assign({},T.seen);const f=earnFrom();let lo='9';
  V.forEach(x=>{if(!x||x.ec==null||!x.graded||x.push||x.hit==null||String(x.date||'').slice(0,10)<f)return;const d=String(x.date).slice(0,10);if(T.done&&d<=T.done)return;const id=x.id;if((T.seen[d]||[]).includes(id))return;const c=cap(x),q=mkt(x);if(c==null||q==null)return;const y=x.hit?1:0,e=+x.ec/1000;
    (T.seen[d]=(T.seen[d]||[]).slice()).push(id);T.n++;T.w+=y;T.e+=earnLoss(e,y);T.c+=earnLoss(c,y);T.m+=earnLoss(q,y);T.se+=e;T.sc+=c;T.sm+=q;
    const B=T.by[x.voice]=Object.assign({n:0,w:0,e:0,c:0,m:0,se:0,sc:0},T.by[x.voice]);B.n++;B.w+=y;B.e+=earnLoss(e,y);B.c+=earnLoss(c,y);B.m+=earnLoss(q,y);B.se+=e;B.sc+=c;if(d<lo)lo=d;});
  /* (which calls are counted is kept a week, then the day is closed) */
  const td=typeof today==='function'?today():'';if(td){const cut=dayShift(td,-7);Object.keys(T.seen).forEach(d=>{if(d<cut){delete T.seen[d];if(!T.done||d>T.done)T.done=d;}});}
  return T;}
async function earnTick(){if(EARN_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof BG_MODE!=='undefined'&&BG_MODE)return null;if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;
  if(!earnOn(today()))return null;EARN_BUSY=true;const idle=async()=>{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}};
  try{await idle();earnModel(today());await idle();const D=earnDials(today());await idle();
    /* (looked at on the shared read first: the ledger is only opened for writing when a call is owed its stamp) */
    const f=earnFrom();let V=roGet(VOICES_KEY,[],10e3)||[];if(V.some(x=>earnOwed(x,f))){V=get(VOICES_KEY,[])||[];if(earnStamp(V))set(VOICES_KEY,V);await idle();}
    const S0=get(EARN_KEY,null);const S={v:EARN_VER,d:today(),dial:{thru:D.thru,S:Object.fromEntries(Object.entries(D.S).map(([v,s])=>[v,{a:+s.a.toFixed(5),b:+s.b.toFixed(5)}]))}};
    S.tally=earnTally(S0&&S0.tally,V,x=>typeof wbLegCap0==='function'?wbLegCap0(x,earnOwn(x)):null,x=>typeof confMktOf==='function'?confMktOf(x):null);
    if(S0&&S0.v===EARN_VER&&S0.d===S.d&&S0.tally&&S0.tally.n===S.tally.n&&S0.dial&&S0.dial.thru===S.dial.thru)return S0;set(EARN_KEY,S);return S;}
  catch(e){console.warn('earned confidence',e);return null;}finally{EARN_BUSY=false;}}

/* ───────────── what you see ───────────── */
const earnPt=d=>(d>0?'+':d<0?'−':'±')+Math.abs(d).toFixed(Math.abs(d)<9.95?1:0);
/* on a pick: the earned number, and what moved it */
function earnChip(c){if(!c||!earnOn(c.date))return'';const p=(()=>{const e=earnOf(c,earnOwn(c));return e;})();if(p==null)return'';const W=earnWhy(c);if(!W)return'';
  const T=W.parts.map(o=>`${o.t.trim()} ${earnPt(o.d)}`).join(' · ');const up=p*100-W.own,tone=up>=2?'up':up<=-2?'dn':'';
  return`<span class="hrd-c er ${tone}" title="its own ${W.own}%, moved by its own record: ${txtEsc(T||'nothing yet')}">EARNED <b>${hrdPct(p)}</b></span>`;}
/* one character's book, layer by layer, at an even call: what each sport, bet and team has earned it, in points */
function earnBook(v,D){try{D=D||today();const M=earnModel(D),dial=earnDialOf(earnDials(D).S[v]);const out={dial,sport:[],lane:[],team:[],tot:[]};
    EARN_L.forEach((L,j)=>{if(!out[L.id])return;M.maps[j].forEach((i,k)=>{const p=k.split('|');if(p[0]!==v||!M.cnt[j][i])return;const z=M.beta[j][i]*(j>=5?dial:1);
        out[L.id].push({k:p.slice(1),d:(earnSg(z)-0.5)*100,n:M.cnt[j][i],w:M.win[j][i]});});out[L.id].sort((a,b)=>b.d-a.d);});return out;}catch(e){return null;}}
const earnDialTxt=w=>w>=0.8?'its team records speak loud: they have been telling the truth':w>=0.4?'its team records get a fair hearing':w>=0.15?'its team records barely move it':'its team records are ignored: they have told us nothing';
function earnRowHtml(o,lab){return`<div class="er-r"><span>${txtEsc(lab)}</span><i>${o.w}-${o.n-o.w}</i><b class="${o.d>=0?'up':'dn'}">${earnPt(o.d)}</b></div>`;}
function earnBookHtml(v){try{if(!earnOn(dayShift(today(),1)))return'';const B=earnBook(v);if(!B||!B.sport.length)return'';const sp=k=>EARN_SP[k]||String(k).toUpperCase();
    const ln=o=>wbLaneLab(o.k.join('|')),tm=o=>`${o.k[1]} (${sp(o.k[0])})`,ends=(L,n)=>{const G=L.filter(o=>Math.abs(o.d)>=0.05);return[G.filter(o=>o.d>0).slice(0,n),G.filter(o=>o.d<0).slice(-n).reverse()];};
    const box=(t,L,f,n)=>{const[a,b]=ends(L,n);return a.length||b.length?`<div class="er-b"><h5>${t}</h5>${a.map(o=>earnRowHtml(o,f(o))).join('')}${b.map(o=>earnRowHtml(o,f(o))).join('')}</div>`:'';};
    return`<div class="card er-card"><div style="font:800 14px system-ui">🎚 Earned confidence</div><div class="muted" style="margin-top:3px;font-size:12px">Its number is its own read, moved by what its own record has earned. Points on an even call; a thin record barely moves it.</div>
      <div class="er-dial"><span style="width:${Math.min(100,B.dial/1.5*100).toFixed(0)}%"></span></div><div class="mono" style="font-size:11px">Team dial ${B.dial.toFixed(2)}: ${earnDialTxt(B.dial)}</div>
      <div class="er-g">${box('Sports',B.sport,o=>sp(o.k[0]),6)}${box('Kinds of bet',B.lane,ln,4)}${B.dial>=0.05?box('Teams',B.team,tm,5):''}</div></div>`;}catch(e){return'';}}
/* the running tally in the Engine Room: is it still telling the truth better than the cap would have? */
function earnLogHtml(){try{const S=earnState(),T=S&&S.tally;const head='<h3 style="margin:0 0 4px">🎚 Earned confidence</h3>';
    const intro=`<div class="sub" style="font-size:10.5px">From ${txtEsc(earnFrom())} a character's number is its own, moved up or down by its own record in that sport, bet, price and with that team. No cap. The tally scores it on every graded call against what the old cap would have said and against the price: lower miss = closer to the truth.${typeof ownLiveOn==='function'&&ownLiveOn({date:today()})?' Since Dec 27 a pick carries its character\'s own number instead: this one runs beside it, and stands in only for a call with no own number yet.':''}</div>`;
    const wrap=b=>`<div class="tkt" id="earnLog" style="border-left:3px solid #f5c542">${head}${intro}${b}</div>`;
    if(!T||!T.n)return wrap(`<div class="mono" style="font-size:10.5px;margin-top:4px">${earnOn(today())?'No graded calls yet.':'Starts with the '+txtEsc(earnFrom())+' card.'}</div>`);
    const pc=x=>(x/T.n*100).toFixed(1)+'%',ms=x=>(x/T.n).toFixed(4);const who=Object.entries(T.by).sort((a,b)=>b[1].n-a[1].n).map(([v,b])=>{const g=(b.c-b.e)/b.n*1e4;return`<tr><td>${txtEsc(charName(v))}</td><td>${b.n}</td><td>${(b.w/b.n*100).toFixed(0)}%</td><td>${(b.se/b.n*100).toFixed(0)}%</td><td>${(b.sc/b.n*100).toFixed(0)}%</td><td style="color:${g>=0?'#6ee7b7':'#fca5a5'}">${g>=0?'closer':'further'}</td></tr>`;}).join('');
    return wrap(`<div class="mono" style="font-size:10.5px;margin-top:4px">${T.n} graded, hit ${pc(T.w)} · said: earned ${pc(T.se)} · cap ${pc(T.sc)} · price ${pc(T.sm)} · miss: earned ${ms(T.e)} · cap ${ms(T.c)} · price ${ms(T.m)}</div>
      <table class="er-t"><tr><th>Character</th><th>Calls</th><th>Hit</th><th>Earned</th><th>Cap</th><th>vs cap</th></tr>${who}</table>`);}catch(e){return'';}}
if(typeof document!=='undefined'&&!document.getElementById('earnCss')){try{const st=document.createElement('style');st.id='earnCss';
  st.textContent='.hrd-c.er{border-color:rgba(245,197,66,.65);background:linear-gradient(90deg,rgba(245,197,66,.16),rgba(245,197,66,.03))}.hrd-c.er b{color:#ffd75e}.hrd-c.er.up{border-color:rgba(52,211,153,.6)}.hrd-c.er.dn{border-color:rgba(248,113,113,.5)}'
   +'.er-dial{height:7px;border-radius:9px;background:rgba(255,255,255,.08);margin:9px 0 5px;overflow:hidden}.er-dial span{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#7c5b12,#f5c542)}'
   +'.er-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:9px}.er-b h5{margin:0 0 4px;font:700 10px/1.4 ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;opacity:.65}'
   +'.er-r{display:flex;gap:8px;align-items:baseline;font-size:12px;line-height:1.75}.er-r span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.er-r i{font:500 10.5px ui-monospace,monospace;opacity:.6}.er-r b{font:700 11.5px ui-monospace,monospace;min-width:42px;text-align:right}.er-r .up{color:#6ee7b7}.er-r .dn{color:#fca5a5}'
   +'.er-t{width:100%;border-collapse:collapse;margin-top:7px;font-size:11px}.er-t th{text-align:left;font-weight:600;opacity:.6}.er-t td,.er-t th{padding:3px 6px 3px 0;border-bottom:1px solid rgba(255,255,255,.07)}';
  (document.head||document.documentElement).appendChild(st);}catch(e){}}
if(typeof window!=='undefined'&&!window.__EARN_WIRED__){window.__EARN_WIRED__=1;
  if(typeof hrdChips==='function'){const HC0=hrdChips;hrdChips=function(c){const h=HC0(c);if(!h)return h;let e='';try{e=earnChip(c);}catch(z){}return e?h.replace(/<\/div>$/,e+'</div>'):h;};}
  if(typeof engineRoomHtml==='function'){const ER5=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=earnLogHtml();}catch(e){}return ER5()+h;};}
  if(typeof retreatHtml==='function'){const RH2=retreatHtml;retreatHtml=function(v){let h='';try{h=earnBookHtml(v);}catch(e){}return RH2(v)+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{earnTick().catch(()=>{});},150e3));setInterval(()=>{earnTick().catch(()=>{});},20*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={EARN_L,EARN_DIAL,earnLg,earnSg,earnKeys,earnPrep,earnFit,earnFitDay,earnParts,earnNum,earnDialOf,earnDialAdd,earnTeamZ,earnW,earnWalk,earnTally,earnLoss};
