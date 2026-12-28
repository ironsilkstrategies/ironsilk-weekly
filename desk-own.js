/* ══ machine v3.5.129 · OWN NUMBER: EACH CHARACTER'S CHANCE FROM ITS OWN SCHOOL (desk-own.js) ══
   Dec 27, Chris (1:23 AM): "the whole premise of this app is we don't care what the market feels … those numbers don't dictate our app or
   characters approach". 1:24 AM: "confidence should never be connected to price". 1:26 AM: "can we find a much better way than every
   character looking to the simulators thoughts and create their own ideologies". 1:32 AM: "Run the test".
   Why: every character's live number starts as half the Simulator's chance and half the price's (confBase), the official bar reads the
   market's no-vig chance (Dec 12), and the earned layer has a price band. So even Covers' 72% is half the Simulator's opinion.
   WHAT THIS DOES. Each character's OWN number is its own read only, turned into a chance by its own graded record:
     · its read: the Simulator's runs, the Commissioner's power gap, the Scout's talent edge, the Underdog Spotter's chance, an heir's own
       read (a chance), or a predicted score against the line (Covers, the Scorekeeper, the Judge's witnesses, the Coach, the Oracle,
       the Historian), plus its gauge where it has one
     · how often reads that size have won FOR THAT CHARACTER: in that sport and bet, as favorite, dog, over or under (who's favored comes
       from the line), and with that team. No Simulator for anyone but the Simulator, no price, no market.
   Each day's fit reads only the graded calls before that day (one ridge fit per character: lane and size of read, then the team on top,
   shrunk toward 25 calls). Replay Dec 3 to 26, 12,663 calls: its 60s hit 62%, its 70s 74%; three a day each at 62%+ went 489-155,
   +18.4u, while today's market bar went 341-78, -8.4u from Dec 12; on the same calls since Dec 12, +3.3u to -8.4u. Close enough to
   luck that it has to prove itself forward.
   SHADOW. Nothing here changes a pick, a number, a bar or a record. Every priced character call from OWN_FROM is stamped with its own
   number, the live number and the market's chance until its game starts, then graded. The Engine Room panel scores all three (Brier)
   and runs the two cards side by side: three a day each at 62%+ on the own number, and today's official bar. Judged at OWN_JUDGE graded
   calls. From Dec 27 (his "Run the card anyway") the own number is in charge: see below. */
const OWN_FROM='2026-12-27',OWN_KEY='d4.own',OWN_VER='3.5.131',OWN_JUDGE=500,OWN_ROWS=6000,OWN_BAR=0.62,OWN_TEAM_K=25;
const OWN_SKIP=new Set(['Books','Banker','Brain','Best','Blend','Consensus','Lab']);
const OWN_PROB={Sim:c=>c.simP,Power:c=>c.pP,Scout:c=>c.sP,Dog:c=>c.dP};
const OWN_GAUGE={Trends:'hG',Coach:'cG',Pred:'oG','Most common':'kG'};
function ownFrom(){try{return(typeof window!=='undefined'&&window.__OWN_FROM__)||OWN_FROM;}catch(e){return OWN_FROM;}}
const ownMk=m=>m==='moneyline'?'ml':m;
/* ---------- PURE: one call's own read ---------- */
function ownScore(c){let pa=c.pa,ph=c.ph;if(c.voice==='Judge'){pa=c.ja;ph=c.jh;}
  if((pa==null||ph==null)&&c.score){const m=String(c.score).match(/(-?[\d.]+)\s*-\s*(-?[\d.]+)/);if(m){pa=+m[1];ph=+m[2];}}
  return pa!=null&&ph!=null&&isFinite(+pa)&&isFinite(+ph)?[+pa,+ph]:null;}
function ownSig(c){if(!c||OWN_SKIP.has(c.voice))return null;const m=ownMk(c.market);if(!['ml','spread','total'].includes(m))return null;
  const price=+c.price;if(c.price==null||c.price===''||!isFinite(price))return null;
  let x=null;const pf=OWN_PROB[c.voice]||(c.kid||/^H_/.test(c.voice)?(z=>z.kp):null);const p0=pf?pf(c):null;
  if(p0!=null&&isFinite(+p0)&&+p0>0&&+p0<1){const p=Math.min(0.97,Math.max(0.03,+p0));x=Math.log(p/(1-p));}
  else{const s=ownScore(c);if(!s)return null;const [pa,ph]=s;
    if(m==='total'){if(c.line==null||!isFinite(+c.line))return null;x=(pa+ph-(+c.line))*(c.side==='over'?1:-1);}
    else{const mg=c.side==='home'?ph-pa:pa-ph;if(m==='spread'){if(c.line==null||!isFinite(+c.line))return null;x=mg+(+c.line);}else x=mg;}}
  if(x==null||!isFinite(x))return null;
  const gk=OWN_GAUGE[c.voice];const g0=gk?c[gk]:null;const g=g0!=null&&isFinite(+g0)?(+g0-50)/50:null;
  const role=m==='total'?c.side:m==='spread'?(+c.line<0?'fav':'dog'):(price<0?'fav':'dog');
  const gm=String(c.game||'').split('@');const team=m==='total'?null:c.sp+'|'+(c.side==='home'?gm[1]:gm[0]);
  return{v:c.voice,sp:c.sp,m,role,x,g,team};}
/* ---------- PURE: the fit ---------- */
function ownSolve(A,b){const n=b.length;const M=A.map((r,i)=>r.concat([b[i]]));
  for(let k=0;k<n;k++){let p=k;for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i;if(p!==k){const t=M[k];M[k]=M[p];M[p]=t;}
    const d=M[k][k];if(Math.abs(d)<1e-12)continue;for(let i=k+1;i<n;i++){const f=M[i][k]/d;if(!f)continue;for(let j=k;j<=n;j++)M[i][j]-=f*M[k][j];}}
  const x=new Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=M[i][n];for(let j=i+1;j<n;j++)s-=M[i][j]*x[j];x[i]=Math.abs(M[i][i])<1e-12?0:s/M[i][i];}return x;}
const ownSig1=z=>1/(1+Math.exp(-z));
function ownFeats(r,sc){const s=sc[r.sp+'|'+r.m]||1,z=r.x/s,F=[['b0',1],['z',z],['a|'+r.sp+'|'+r.m+'|'+r.role,1],['a|'+r.sp+'|'+r.m,1],['z|'+r.sp+'|'+r.m,z]];
  if(r.g!=null)F.push(['g',r.g],['g|'+r.sp+'|'+r.m,r.g]);return F;}
const ownPen=k=>k==='b0'?0:k==='z'||k==='g'?1:k.startsWith('a|')?8:6;
/* rows: [{...ownSig, y}] → model {sc, w:{feature:weight}, t:{team:offset}} */
function ownFit(rows){if(!rows||rows.length<80)return null;const sc={};const by={};rows.forEach(r=>{(by[r.sp+'|'+r.m]=by[r.sp+'|'+r.m]||[]).push(r.x);});
  Object.entries(by).forEach(([k,L])=>{if(L.length<6){sc[k]=1;return;}const mu=L.reduce((a,b)=>a+b,0)/L.length;const sd=Math.sqrt(L.reduce((a,b)=>a+(b-mu)*(b-mu),0)/L.length);sc[k]=sd>1e-6?sd:1;});
  const idx=new Map();const pen=[];const X=rows.map(r=>ownFeats(r,sc).map(([k,v])=>{if(!idx.has(k)){idx.set(k,idx.size);pen.push(ownPen(k));}return[idx.get(k),v];}));
  const n=idx.size;let w=new Array(n).fill(0);
  for(let it=0;it<20;it++){const g=w.map((wi,i)=>pen[i]*wi);const H=Array.from({length:n},(_,i)=>{const r=new Array(n).fill(0);r[i]=pen[i]+1e-6;return r;});
    X.forEach((f,i)=>{let z=0;f.forEach(([j,v])=>{z+=w[j]*v;});const p=ownSig1(z),e=p-rows[i].y,q=p*(1-p);
      f.forEach(([j,v])=>{g[j]+=e*v;const Hj=H[j];f.forEach(([k,u])=>{Hj[k]+=q*v*u;});});});
    const st=ownSolve(H,g);let mx=0;w=w.map((wi,i)=>{mx=Math.max(mx,Math.abs(st[i]));return wi-st[i];});if(mx<1e-6)break;}
  const W={};idx.forEach((j,k)=>{W[k]=+w[j].toFixed(5);});
  /* the team on top: one shrunk step on what the lane and the read left unexplained */
  const T={};X.forEach((f,i)=>{const r=rows[i];if(!r.team)return;let z=0;f.forEach(([j,v])=>{z+=w[j]*v;});const p=ownSig1(z);const o=T[r.team]||(T[r.team]={e:0,q:0});o.e+=r.y-p;o.q+=p*(1-p);});
  const t={};Object.entries(T).forEach(([k,o])=>{const d=o.e/(o.q+OWN_TEAM_K);if(Math.abs(d)>=0.005)t[k]=+d.toFixed(4);});
  return{sc,w:W,t,n:rows.length};}
function ownPredict(M,r){if(!M||!r)return null;let z=0;ownFeats(r,M.sc).forEach(([k,v])=>{const w=M.w[k];if(w)z+=w*v;});if(r.team&&M.t[r.team])z+=M.t[r.team];
  return Math.min(0.97,Math.max(0.03,ownSig1(z)));}
/* graded calls before day d, by character. KS (from the accord's first card, below): the born characters' reads built from their parents' own */
function ownTrain(V,d,KS){const by={};(V||[]).forEach(c=>{if(!c||!c.graded||c.push||c.hit==null||String(c.date).slice(0,10)>=d)return;const r=KS&&KS.kids[c.voice]?ownKidSig(c,KS):ownSig(c);if(!r)return;r.y=c.hit?1:0;(by[r.v]=by[r.v]||[]).push(r);});return by;}
let OWN_MODELS=null;
function ownModels(V,d){if(OWN_MODELS&&OWN_MODELS.V===V&&OWN_MODELS.d===d)return OWN_MODELS.M;const g=(V||[]).reduce((n,c)=>n+(c&&c.graded?1:0),0);const sig=d+'|'+g;if(OWN_MODELS&&OWN_MODELS.sig===sig){OWN_MODELS.V=V;OWN_MODELS.d=d;return OWN_MODELS.M;}
  const KS=accordOn(d)?ownKids(V,d):null;const by=ownTrain(V,d,KS);const M={};Object.entries(by).forEach(([v,rows])=>{const f=ownFit(rows);if(f)M[v]=f;});OWN_MODELS={sig,M,V,d,KS};return M;}
/* one call's read, as the day's fit takes it (ownModels first: a born character's needs its parents' scales) */
function ownRead(c,V,d){const M=ownModels(V,d);const KS=OWN_MODELS&&OWN_MODELS.KS;return{M,r:KS&&KS.kids[c.voice]?ownKidSig(c,KS):ownSig(c)};}
/* one call's own number (null when its character has no read or not enough record yet) */
function ownOf(c,V,d){try{if(!c||OWN_SKIP.has(c.voice))return null;V=V||(typeof roGet==='function'?roGet(VOICES_KEY,[],30e3):[])||[];const{M,r}=ownRead(c,V,d||String(c.date).slice(0,10));return r?ownPredict(M[r.v],r):null;}catch(e){return null;}}
/* ---------- the shadow ---------- */
function ownStep(S0,d,V,started){const S={from:S0&&S0.from||ownFrom(),d,at:Date.now(),ver:OWN_VER,open:Object.assign({},S0&&S0.open||{}),rows:(S0&&S0.rows||[]).slice()};
  if(d>=S.from){const M=ownModels(V,d);
    (V||[]).forEach(c=>{if(!c||String(c.date).slice(0,10)!==d||!CHARS[c.voice]||c.graded)return;if(typeof confPriced==='function'&&!confPriced(c))return;if(typeof confPre==='function'&&confPre(c))return;
      const o=S.open[c.id];if(o&&o.f)return;if(started&&started(c.sp,c.game)){if(o)o.f=1;return;}
      /* v3.5.135 · the number it was posted with is the number that's graded and learned from: a call that carries its own (cfu, before the hold)
         logs that one, however its line or price has moved since it locked */
      const pst=c.cfu!=null&&c.cfown&&accordOn(d)?+c.cfu:null;let own=pst;if(own==null){const r=ownRead(c,V,d).r;if(!r||!M[r.v])return;own=ownPredict(M[r.v],r);}if(own==null)return;
      const cap=(c.cff||[]).some(f=>/^blacklisted/.test(f));
      let q=null;try{q=typeof confMktOf==='function'?confMktOf(c):null;}catch(e){}const live=c.cfl!=null?c.cfl:typeof confOf==='function'?confOf(c):c.cf;   /* the old number, even while the own number is in charge */
      S.open[c.id]={o:+own.toFixed(4),c:live!=null&&isFinite(+live)?+(+live).toFixed(4):null,q:q!=null?+q.toFixed(4):null,...(typeof seatHold==='function'&&seatOn(d)?{h:+(pst!=null&&!c.seat&&!cap?+c.cf:seatHold(c,own)).toFixed(4)}:{})};});}   /* v3.5.132 · h: the number the card really shows (held to its record) */
  (V||[]).forEach(c=>{if(!c||!c.graded||!S.open[c.id])return;const r=S.open[c.id];delete S.open[c.id];if(c.push||c.hit==null)return;
    S.rows.push({id:c.id,d:String(c.date).slice(0,10),v:c.voice,sp:c.sp,o:r.o,c:r.c,q:r.q,...(r.h!=null?{h:r.h}:{}),pr:+c.price,y:c.hit?1:0,u:+(+c.units||0).toFixed(3)});});
  if(S.rows.length>OWN_ROWS)S.rows=S.rows.slice(-OWN_ROWS);
  Object.keys(S.open).forEach(id=>{const dd=String(id).match(/\d{4}-\d{2}-\d{2}/);if(dd&&typeof dayShift==='function'&&dd[0]<dayShift(d,-5))delete S.open[id];});
  return S;}
/* three a day per character at the bar, ranked by the number the rule reads */
function ownCard(rows,key){const g={};(rows||[]).forEach(r=>{const p=r[key];if(p==null||p<OWN_BAR)return;(g[r.d+'|'+r.v]=g[r.d+'|'+r.v]||[]).push(r);});
  let w=0,l=0,u=0;Object.values(g).forEach(L=>L.sort((a,b)=>b[key]-a[key]).slice(0,3).forEach(r=>{if(r.y)w++;else l++;u+=r.u;}));return{w,l,u:+u.toFixed(1)};}
function ownSummary(S){const R=(S&&S.rows)||[];const A={n:R.length,w:0,o:0,c:0,q:0,nc:0,nq:0,bins:{}};
  R.forEach(r=>{A.w+=r.y;A.o+=(r.o-r.y)**2;const b=String(Math.min(9,Math.floor(r.o*10)));const B=A.bins[b]=A.bins[b]||{n:0,w:0,s:0};B.n++;B.w+=r.y;B.s+=r.o;});
  const both=R.filter(r=>r.c!=null&&r.q!=null);const s={n:both.length,o:0,c:0,q:0};both.forEach(r=>{s.o+=(r.o-r.y)**2;s.c+=(r.c-r.y)**2;s.q+=(r.q-r.y)**2;});
  const H=R.filter(r=>r.h!=null),hd={n:H.length,h:0,o:0};H.forEach(r=>{hd.h+=(r.h-r.y)**2;hd.o+=(r.o-r.y)**2;});   /* held against not held, on the same calls */
  return{A,s,own:ownCard(R,'o'),mkt:ownCard(R,'q'),held:hd.n?{...hd,card:ownCard(R,'h')}:null};}
function ownState(){try{return(typeof roGet==='function'?roGet(OWN_KEY,null,60e3):null)||null;}catch(e){return null;}}
let OWN_BUSY=false;
async function ownTick(){if(OWN_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;
  OWN_BUSY=true;try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}const V=roGet(VOICES_KEY,[],30e3)||[];
    const S=ownStep(get(OWN_KEY,null),today(),V,typeof sncStarted==='function'?sncStarted:null);set(OWN_KEY,S);return S;}
  catch(e){console.warn('own number',e);return null;}finally{OWN_BUSY=false;}}
function ownLogHtml(){try{const S=ownState();const esc=typeof txtEsc==='function'?txtEsc:(x=>String(x));
    const head=`<h3 style="margin:0 0 4px">🧬 Own number${ownLiveOn({date:today()})?'':' <span style="color:var(--mute);font-size:11px">(shadow)</span>'}</h3>`;
    const intro=`<div class="sub" style="font-size:10.5px">Each character's chance from its own read and its own record only: no Simulator for the others, no price, no market. Graded forward from ${esc((S&&S.from)||ownFrom())} beside the live number and today's official bar; judged at ${OWN_JUDGE} calls. The own number is the live number on every call; the old one is kept beside it.</div>`;
    const open=S&&S.open?Object.keys(S.open).length:0;
    const on=ownLiveOn({date:today()});const sw=`<div class="mono" style="font-size:10.5px;margin-top:4px">${on?'<b style="color:#a3e635">In charge</b> of official picks and the Best 3 since '+OWN_LIVE_FROM+' · <button class="mini" onclick="ownLiveSet(false)">Switch back to the old rule</button>':'<b>Old rule in charge</b> · <button class="mini" onclick="ownLiveSet(true)">Put the own number back in charge</button>'} (from the next master evaluation)</div>`;
    if(!S||!(S.rows||[]).length)return`<div class="tkt" id="ownLog" style="border-left:3px solid #a3e635">${head}${intro}<div class="mono" style="font-size:10.5px;margin-top:4px">No graded calls yet${open?` · ${open} waiting`:''}.</div>${sw}</div>`;
    const X=ownSummary(S),A=X.A,s=X.s;const f=(v,n)=>n?(v/n).toFixed(4):'—';
    const bins=Object.entries(A.bins).sort().map(([b,B])=>`${b*10}s: said ${(B.s/B.n*100).toFixed(0)}%, hit ${(B.w/B.n*100).toFixed(0)}% (${B.n})`).join(' · ');
    const cd=(nm,C)=>`${nm} ${C.w}-${C.l} <b style="color:${C.u>=0?'#6ee7b7':'#fca5a5'}">${C.u>=0?'+':''}${C.u}u</b>`;
    return`<div class="tkt" id="ownLog" style="border-left:3px solid #a3e635">${head}${intro}<div class="mono" style="font-size:10.5px;margin-top:4px">${A.n} graded${A.n<OWN_JUDGE?` (${A.n}/${OWN_JUDGE})`:''}${open?` · ${open} waiting`:''} · miss score on ${s.n} shared calls: own ${f(s.o,s.n)} · live ${f(s.c,s.n)} · market ${f(s.q,s.n)}</div>`
      +`<div class="mono" style="font-size:10.5px;margin-top:3px">3 a day at 62%+: ${cd('own number',X.own)} · ${cd("today's bar",X.mkt)}${X.held?` · ${cd('held to its record',X.held.card)}`:''}</div>${X.held?`<div class="mono" style="font-size:10px;margin-top:2px">Held to its record against not held, ${X.held.n} calls: ${f(X.held.h,X.held.n)} · ${f(X.held.o,X.held.n)} (lower is closer)</div>`:''}<div class="mono" style="font-size:10px;color:var(--mute);margin-top:3px">${bins}</div>${sw}</div>`;}
  catch(e){return'';}}
if(typeof window!=='undefined'&&!window.__OWN_WIRED__){window.__OWN_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER5=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=ownLogHtml();}catch(e){}return ER5()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{ownTick().catch(()=>{});},210e3));setInterval(()=>{ownTick().catch(()=>{});},30*60e3);}}
/* ══ v3.5.130 · THE OWN NUMBER IN CHARGE (Dec 27, 1:58 AM, Chris: "Run the card anyway") ══
   He read the Best 3 replay (own numbers 26-19, +0.1u against today's rule 22-10, +1.6u since Dec 12) and chose to run the card on them.
   From OWN_LIVE_FROM, a character call's number IS its own number (confFor below), the old number rides along as x.cfl, and a call is
   official when its own number reaches the floor (isOfficial, desk-core.js), priced and switched on; the heavy-moneyline rule, the
   three a day, the retreat and every other gate still stand, and the Best 3 keeps its -200 limit and its value check.
   ONE SWITCH BACK: the Engine Room's "Switch back to the old rule" (d4.ownlive = 'off') returns every call to the old number from the
   next master evaluation. Past days keep the number they were graded on. The shadow above keeps scoring the own number, the old
   number and the market's on every call, so the two rules can be compared on games neither has seen. */
const OWN_LIVE_FROM='2026-12-27',OWN_LIVE_KEY='d4.ownlive';
function ownLiveOn(x){try{const d=String((x&&x.date)||'').slice(0,10);if(!d||d<((typeof window!=='undefined'&&window.__OWN_LIVE_FROM__)||OWN_LIVE_FROM))return false;
    if(typeof window!=='undefined'&&window.__OWN_LIVE_OFF__)return false;return(typeof get==='function'?get(OWN_LIVE_KEY,'on'):'on')!=='off';}catch(e){return false;}}
function ownLiveSet(on){try{set(OWN_LIVE_KEY,on?'on':'off');try{if(typeof healLog==='function')healLog('Own number',on?'back in charge from the next master evaluation':'switched back to the old rule from the next master evaluation');}catch(e){}
    try{const el=document.getElementById('ownLog');if(el&&typeof ownLogHtml==='function')el.outerHTML=ownLogHtml();}catch(e){}}catch(e){}}
if(typeof window!=='undefined'&&!window.__OWN_LIVE_WIRED__){window.__OWN_LIVE_WIRED__=1;
  if(typeof confFor==='function'){const CF0=confFor;confFor=function(x,sim){const r=CF0(x,sim);try{if(!r||!x||!ownLiveOn(x))return r;const o=ownOf(x);if(o==null)return r;
      /* v3.5.132 · Dec 27, Chris: "adjust any characters ideology and confidence accordingly to the new system": the number is held to what that
         kind of bet has really hit (seatHold: spreads, close-game moneylines and totals called 62%+ hit 38%, 42% and 54%), and a blocked lane no longer caps it (blocked lanes
         did no worse than proven ones after they were blocked: 167-92 against 97-74 on different bets since Dec 3) */
      const seats=typeof seatOn==='function'&&seatOn(x.date);let cf=seats?seatHold(x,o):o;if((r.flags||[]).some(f=>(seats?/^blacklisted/:/^(lane blocked|blacklisted)/).test(f)))cf=Math.min(cf,0.55);
      return{...r,cf:+cf.toFixed(4),cfl:r.cf,...(accordOn(x.date)?{cfu:+o.toFixed(4)}:{}),why:[{k:'own|its own read and record',d:0}]};}catch(e){return r;}};}
  /* v3.5.132 · the heirs too. The header above always said an heir's read becomes its own number, but an heir is stamped by the womb, not by
     confFor, so all three were still going official on the market's chance. From the four spots' first day their number is their own read held
     to their own record, like everyone's (an heir with under 80 graded calls keeps the old rule until it has them). Since Dec 3, three a day
     each at 62%+: 122-51, +4.8u */
  if(typeof confStamp==='function'){const CS9=confStamp;confStamp=function(calls){const r=CS9(calls);try{(calls||[]).forEach(c=>{if(!c||c.kp==null||!CHARS[c.voice]||!CHARS[c.voice].kid||!ownLiveOn(c)||typeof seatOn!=='function'||!seatOn(c.date))return;
        const o=ownOf(c);if(o==null){delete c.cfl;delete c.cfown;delete c.cfu;return;}c.cfl=c.kp;c.cf=+seatHold(c,o).toFixed(4);c.cfown=1;if(accordOn(c.date))c.cfu=+o.toFixed(4);});
        /* v3.5.135 · the Banker, off the market's chance: his number is the cast's */
        (calls||[]).forEach(c=>{if(!c||c.voice!=='Banker'||!accordOut(c.date))return;const k=castOf(c,calls);if(!k||c.cf==null)return;c.cfl=c.cf;c.cf=k.p;c.cfown=1;c.cast=k.n;c.cfw=['the cast\'s own numbers, all '+k.n+' of them'];});}catch(e){}return r;};}
  if(typeof coachConf==='function'){const CC0=coachConf;coachConf=function(x){try{if(x&&x.cfown&&ownLiveOn(x))return confOf(x);}catch(e){}return CC0(x);};}}
/* ══ v3.5.135 · ONE ACCORD (Dec 28, 4:43 PM, Chris: "Considering we have new rules is the calibration system understanding of how to
   calibrate with new rules… I need everything working together on one accord so nothing is getting lost in translation") ══
   What the trace found on his own saved results since Dec 27: the pick, the grade and the next day's own number already followed the new rules.
   Around them, older parts still read or wrote the number the desk used before (half the Simulator, half the price):
     · a Generation Book champion wrote its number OVER the own number: the Judge's and Covers' spreads and the Scorekeeper's totals,
       101 of 135 calls off, by up to 17 points (desk-heir.js). Replayed on those lanes, 788 graded calls: log loss .6928 as shown, .6828 on
       their own numbers
     · a born character's read was its parents' numbers mixed with 35 to 50% of the price, so when the parents' numbers changed on Dec 27 its
       read changed scale under a fit learned on the old one. From the accord's first card its read is its parents' own reads, no price
       (ownKidSig). Replayed Dec 12 to 28, 3,436 graded calls: .6552 against .6540, three a day each 86-32, +4.4u against 86-39, -5.0u
     · the layers that learn on the old number (the confidence meter, the earned layer, the clipboard, the generation races, the womb, the
       Film Room's bands, the master calibration) were handed the own number on the days since: numOld keeps each of them on one scale
   THE LAST TWO PLACES THE MARKET'S NUMBER WAS IN CHARGE, on one switch of their own (accordOut): the Banker went official on the
   market's chance, and the Perfect SGPs and his sheet read every side at it. Out of charge, both read THE CAST'S NUMBER: every founder
   with an own number on that bet, for it or against it, averaged. The market stays the closer number and the desk says so (Dec 12 to 28:
   the Banker .6753 market, .6798 cast on 802 calls; every side .6576 and .6658 on 2,280): this is his rule, not an upgrade.
   Nothing before ACCORD_FROM moves: posted days keep the number they were graded under. */
const ACCORD_FROM='2026-12-29',ACCORD_KEY='d4.accordout';
function accordFrom(){try{return(typeof window!=='undefined'&&window.__ACCORD_FROM__)||ACCORD_FROM;}catch(e){return ACCORD_FROM;}}
/* with a day: that day's card. Without one: today's learning */
function accordPast(d){try{const x=String(d||(typeof today==='function'?today():'')).slice(0,10);return!!x&&x>=accordFrom();}catch(e){return false;}}   /* (the learners' one scale holds even with the old rule switched back on) */
function accordOn(d){return accordPast(d)&&ownLiveOn({date:d||today()});}
function accordOut(d){try{return accordOn(d)&&(typeof get==='function'?get(ACCORD_KEY,'on'):'on')!=='off';}catch(e){return false;}}
function accordOutSet(on){try{set(ACCORD_KEY,on?'on':'off');try{if(typeof healLog==='function')healLog('One accord',on?'the Banker and the Perfect SGPs read the cast\'s number from the next master evaluation':'the Banker and the Perfect SGPs read the market\'s chance again from the next master evaluation');}catch(e){}
    try{const el=document.getElementById('accordLog');if(el)el.outerHTML=accordHtml();}catch(e){}}catch(e){}}
/* THE OLD NUMBER, on every call: what the layers built on it learn from. A call before Dec 27 carries it; one since keeps it beside its own (cfl) */
function numOld(x){if(!x)return null;const c=typeof confOf==='function'?confOf(x):x.cf;try{if(!(x.cfown||x.seat)||!accordPast())return c;return x.cfl!=null&&isFinite(+x.cfl)?+x.cfl:x.cfb!=null?+x.cfb:c;}catch(e){return c;}}
/* its own number, even on a call an old champion wrote over (Dec 27 and 28) or one that carries its spot's rate */
function numOwn(x){if(!x||!x.cfown)return null;if(x.cfg!=null&&x.cfo!=null&&!accordOn(x.date))return +x.cfo;return x.seat?null:x.cf!=null?+x.cf:null;}
/* THE CAST'S NUMBER on one side: every founder's own number on that bet, for it and against it, averaged in log-odds (a born character's is
   its parents' again). x: {sp,game,date,market,
   side}; L: the calls to read (else the ledger). null under two of them */
function castOf(x,L){try{const m=ownMk(x.market),d=String(x.date||'').slice(0,10);const pick=A=>{let z=0,n=0;(A||[]).forEach(c=>{if(!c||c.voice==='Banker'||c.sp!==x.sp||c.game!==x.game||ownMk(c.market)!==m||String(c.date).slice(0,10)!==d||!CHARS[c.voice]||CHARS[c.voice].kid)return;
        const p=numOwn(c);if(p==null||!(p>0&&p<1))return;const q=Math.log(p/(1-p));z+=c.side===x.side?q:-q;n++;});return n>=2?{p:+ownSig1(z/n).toFixed(4),n}:null;};
    return(L&&pick(L))||pick(roGet(VOICES_KEY,[],30e3)||[]);}catch(e){return null;}}
/* A BORN CHARACTER'S READ: its parents' own reads on that bet, each on its own scale, weighed the way its bloodline weighs them there. No price,
   no market, and the same on every day it has played. KS: {kids: its parents and weights, sc: each parent's scale, ix: the parents' calls} */
function ownKids(V,d){try{const W=typeof wombAll==='function'?wombAll():null;const kids={},P=new Set();((W&&W.kids)||[]).forEach(K=>{if(!K||!K.key||!K.a||!K.b)return;kids[K.key]={a:K.a,b:K.b,lanes:(K.recipe&&K.recipe.lanes)||{}};P.add(K.a);P.add(K.b);});
    if(!P.size)return null;const ix=new Map(),X={};(V||[]).forEach(c=>{if(!c||!P.has(c.voice)||kids[c.voice])return;const r=ownSig(c);if(!r)return;ix.set([c.sp,c.game,String(c.date).slice(0,10),r.m,c.voice].join('|'),{x:r.x,side:c.side});
      if(c.graded&&String(c.date).slice(0,10)<d){const k=c.voice+'|'+r.sp+'|'+r.m;(X[k]=X[k]||[]).push(r.x);}});
    const sc={};Object.entries(X).forEach(([k,L])=>{if(L.length<6)return;const mu=L.reduce((a,b)=>a+b,0)/L.length,sd=Math.sqrt(L.reduce((a,b)=>a+(b-mu)*(b-mu),0)/L.length);if(sd>1e-6)sc[k]=sd;});return{kids,sc,ix};}catch(e){return null;}}
function ownKidSig(c,KS){const K=KS&&KS.kids[c.voice];if(!K)return ownSig(c);const m=ownMk(c.market);if(!['ml','spread','total'].includes(m)||c.price==null||c.price===''||!isFinite(+c.price))return null;const d=String(c.date).slice(0,10);
  const role=m==='total'?c.side:m==='spread'?(+c.line<0?'fav':'dog'):(+c.price<0?'fav':'dog'),w=K.lanes[c.sp+'|'+m+'|'+role]||{a:0.8,b:0.8};let z=0,n=0;
  [[K.a,'a','ka'],[K.b,'b','kb']].forEach(([v,q,f])=>{let x=c[f]!=null&&isFinite(+c[f])?+c[f]:null;if(x==null){const p=KS.ix.get([c.sp,c.game,d,m,v].join('|'));if(p)x=p.side===c.side?p.x:-p.x;}
    if(x==null||!w[q])return;z+=w[q]*x/(KS.sc[v+'|'+c.sp+'|'+m]||1);n+=Math.abs(w[q]);});
  if(!n)return null;const gm=String(c.game||'').split('@');return{v:c.voice,sp:c.sp,m,role,x:z/n,g:null,team:m==='total'?null:c.sp+'|'+(c.side==='home'?gm[1]:gm[0])};}
/* THE CHECK, on the ledger as it stands: is every pick since the new rules graded under the number it was posted with, does every own number
   on a card still stand as its record made it, and what did the days since teach the numbers. Read only */
function accordCheck(){const V=roGet(VOICES_KEY,[],30e3)||[],S=ownState(),R=(S&&S.rows)||[],by=new Map(R.map(r=>[r.id,r])),from=ownFrom(),fx=accordFrom();const o={n:0,graded:0,same:0,off:[],pre:0,preSame:0,overOld:0,rows:R.length,days:[...new Set(R.map(r=>r.d))].length,hold:null};
  V.forEach(x=>{if(!x||!x.cfown||String(x.date).slice(0,10)<from)return;o.n++;const over=x.cfg!=null&&x.cfo!=null&&!accordOn(x.date);if(over)o.overOld++;if(!x.graded||x.push||x.hit==null||x.seat||x.voice==='Banker')return;const r=by.get(x.id);if(!r||r.h==null||over)return;const capd=(x.cff||[]).some(f=>/^blacklisted/.test(f)),ok=Math.abs(+x.cf-(capd?Math.min(r.h,0.55):r.h))<=0.006;
    if(!accordOn(x.date)){o.pre++;if(ok)o.preSame++;return;}o.graded++;if(ok)o.same++;else o.off.push({id:x.id,cf:x.cf,h:r.h});});
  try{o.hold=typeof seatHolds==='function'?seatHolds():null;}catch(e){}o.from=fx;return o;}
/* who learns from what: one row a part. st: 'on' in line · 'side' runs beside the pick on the old number, never on it · 'off' waits, not used */
function accordParts(){const out=accordOut();const seat=typeof seatOn==='function'&&seatOn(today());return[
  ['Each character\'s number','own','its own read and every graded call of its own before today','the pick, the parlays and the page','on'],
  ['The hold','own','own numbers graded since Dec 27, spreads, close games and totals','the next day\'s numbers','on'],
  ['The four spots','spot','each spot\'s own finals','the Best 3',seat?'on':'off'],
  ['The born characters','own','their parents\' own reads and their own record, no price','their picks','on'],
  ['The Banker',out?'cast':'market',out?'the cast\'s own numbers on that bet':'the market\'s chance','his picks',out?'on':'side'],
  ['Perfect SGPs and the Banker\'s sheet',out?'cast':'market',out?'the cast\'s own numbers on each side; props from their own record':'the market on each side; props from their own record','which legs they take',out?'on':'side'],
  ['Lanes, Snipers, the Retreat\'s outlooks, the spots each character sits out','results','wins, losses and units only','what stays off a card','on'],
  ['Health and the Memory\'s standings','posted','each call against the number it was posted with','a warning; nothing is benched','on'],
  ['The confidence meter, the earned number, the clipboard','old','the old number, on every day','the old number kept beside each pick, and calls with no own number yet','side'],
  ['The Generation Book and the womb\'s races','old','the old number for both sides of each race','who is born; never a pick\'s number','side'],
  ['The Confidence Protocol, the Memory\'s nudge, the Best 3 limits audit','old','nothing new while own numbers are in charge','nothing','off']];}
function accordHtml(){try{const esc=typeof txtEsc==='function'?txtEsc:(x=>String(x));const C=accordCheck(),H=C.hold||{},on=accordOn(),out=accordOut();const dot={on:'#6ee7b7',side:'#fcd34d',off:'#94a3b8'},w={on:'in line',side:'beside it',off:'waiting'};
    const ok=!C.off.length;const k=c=>H[c]&&H[c].n?`${Math.round(H[c].k*100)}% (${H[c].n})`:'—';
    return`<div class="tkt" id="accordLog" style="border-left:3px solid #6ee7b7"><h3 style="margin:0 0 4px">🧭 One accord</h3><div class="sub" style="font-size:10.5px">Who learns from which number, and whether the chain holds: the pick, the number it was posted with, its grade, and the next day's number.${on?'':` Starts with the ${esc(C.from)} card.`}</div>
      <div class="mono" style="font-size:10.5px;margin-top:4px">${C.graded?`<b style="color:${ok?'#6ee7b7':'#fca5a5'}">${ok?'✓':'✗'} ${C.same} of ${C.graded}</b> graded picks since ${esc(C.from)} learned from at the number they were posted with`:`No graded picks since ${esc(C.from)} yet`}${C.pre?` · before it: ${C.preSame} of ${C.pre}`:''}${C.overOld?`, and ${C.overOld} picks that carried an old champion's number`:''}</div>
      <div class="mono" style="font-size:10px;margin-top:3px">How much of an own number stands today: spreads ${k('spread')} · close games ${k('close')} · totals ${k('total')}, the rest pulled to a coin flip until the record says otherwise</div>
      ${accordParts().map(([a,,b,c,s])=>`<div style="padding:5px 0;border-top:1px solid var(--rule);font-size:11px;line-height:1.4;margin-top:4px"><b>${esc(a)}</b> <span class="mono" style="color:${dot[s]};font-size:9.5px">${w[s]}</span><div style="color:var(--mute)">from ${esc(b)} → ${esc(c)}</div></div>`).join('')}
      ${on?`<div class="mono" style="font-size:10.5px;margin-top:6px">${out?'<b style="color:#6ee7b7">The market is out of charge</b> of the Banker and the Perfect SGPs · <button class="mini" onclick="accordOutSet(false)">Give them the market\'s chance back</button>':'<b>The market\'s chance</b> runs the Banker and the Perfect SGPs · <button class="mini" onclick="accordOutSet(true)">Use the cast\'s number</button>'} (from the next master evaluation)</div>`:''}</div>`;}catch(e){return'';}}
if(typeof window!=='undefined'&&!window.__ACCORD_WIRED__){window.__ACCORD_WIRED__=1;if(typeof engineRoomHtml==='function'){const ER9=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=accordHtml();}catch(e){}return ER9()+h;};}}
if(typeof module!=='undefined'&&module.exports)module.exports={ownLiveOn,ownSig,ownFit,ownPredict,ownTrain,ownStep,ownCard,ownSummary,ownModels,ownKidSig,ownKids};
