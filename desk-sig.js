/* ── desk-sig.js · v3.5.56 · CHARACTER PARLAYS, WAVES 1 AND 2 ─────────────────────
   Dec 5, Chris: "take the stats of the gen 1 characters… readily identify a 5-10 leg parlay build from only using characters very
   pinpointed and surgical strengths and getting one pick from each character… once a character nails so many 2-3 leg parlays… set a
   new bar for 4-5 legs until it is too many losses and then it scales back down… every character should showcase their best 5 picks
   of the day separately (even if not official picks)… also seperately showcase their best 5 prop picks of the day". Dec 6: "Build
   Waves 1 and 2". Four pieces live here:
   · SIGNATURE STRENGTHS — every lane a character is ranked in, badged by shrunk units and price beaten, never by hit rate alone:
       Sniper  · 25+ calls, units up, and after shrinking 30 calls toward break-even it still beats the price by 8%+ a call and 3u+
       Steady  · units up, still thin or a small edge per call
       Noise   · a 55%+ hit rate that loses money (short prices); shown crossed out, never used in a slip
       Trap    · 20+ calls and 3u+ down; the lane to stay out of
   · LEG LICENSE — how many legs each character has earned, per kind of ticket (game, skill, props). Everybody starts at 2-3 legs.
       It moves up a rung after 20+ tickets on its rung with units above zero and a per-leg edge over the real leg prices that clears
       the next rung's bar (+2.6, +4.6, +6.6 points: what 55%, 57%, 59% legs are at -110). It drops a rung on an 8-unit slide from its
       best point on the rung, or when its last 20 tickets fall under the bar of the rung it holds. Longer tickets also take a lower
       floor on the chance to cash (30% → 20% → 14% → 10%) and are sized by the same Kelly rule, so a 5-leg ticket is a small stake.
   · TOP 5 — each character's five best game calls and five best props of the day, official or not; sealed like every pick.
   · THE SURGICAL SLIP — once a day, 5 to 10 legs: one call from each character, only from its Sniper lanes, one leg per game, each leg
       worth more than its price. Shown with its true chance, its price, its expected return, a round robin by 3s and 4s and a small
       stake. Frozen once a leg's game starts (or the card locks); graded leg by leg from the ledger. */
const SIG_K=30,SIG_P0=0.524,SIG_SN_N=25,SIG_SN_ROI=0.08,SIG_SN_U=3,SIG_NOISE_HR=0.55,SIG_TRAP_U=-3,SIG_TRAP_N=20;
function sigBadge(n,w,u){if(!(n>0))return null;const roi=u/(n+SIG_K),shU=u*n/(n+SIG_K);
  if(u>0&&n>=SIG_SN_N&&roi>=SIG_SN_ROI&&shU>=SIG_SN_U)return'sniper';if(u>0)return'steady';
  if(w/n>=SIG_NOISE_HR)return'noise';if(n>=SIG_TRAP_N&&u<=SIG_TRAP_U)return'trap';return null;}
let SIG_T=null,SIG_TSRC=null;
/* every character's lanes, best first: {k,lab,n,w,l,u,hr,shr,roi,badge,rank,of} */
function sigTable(){let P;try{P=prTable();}catch(e){return{};}if(SIG_T&&SIG_TSRC===P)return SIG_T;const T={};
  Object.entries(P||{}).forEach(([k,L])=>{if(k.split('|').length!==3)return;L.forEach((x,i)=>{const b=sigBadge(x.n,x.w,x.u);
    (T[x.v]=T[x.v]||[]).push({k,lab:(()=>{try{return prCatLab(k);}catch(e){return k;}})(),n:x.n,w:x.w,l:x.n-x.w,u:+(+x.u).toFixed(1),hr:+(x.w/x.n).toFixed(3),
      shr:+((x.w+SIG_K*SIG_P0)/(x.n+SIG_K)).toFixed(3),roi:+(x.u/(x.n+SIG_K)).toFixed(3),badge:b,rank:i+1,of:L.length});});});
  const ord={sniper:0,steady:1,noise:2,trap:3};Object.values(T).forEach(a=>a.sort((p,q)=>((ord[p.badge]??4)-(ord[q.badge]??4))||(q.roi-p.roi)));SIG_T=T;SIG_TSRC=P;return T;}
function sigLanes(v){return(sigTable()[v]||[]).slice();}
/* the lane a call sits in, for this character (null when it isn't ranked there) */
function sigLaneOf(v,c){try{const m=mkNorm(c.m||c.market),K=specKeys(c.sp,m,c.sd||c.side,c.price,c.line);if(!K.type)return null;return(sigTable()[v]||[]).find(x=>x.k===K.type)||null;}catch(e){return null;}}
/* the public cut: badged lanes only, Snipers first, at most 8 */
function sigPub(v){return sigLanes(v).filter(x=>x.badge).slice(0,8).map(x=>({k:x.k,lab:x.lab,w:x.w,l:x.l,u:x.u,hr:x.hr,shr:x.shr,roi:x.roi,b:x.badge,rank:x.rank,of:x.of}));}

/* ── LEG LICENSE ── */
const LIC_RUNGS=[{cap:3,bar:0,cash:0.30},{cap:4,bar:0.026,cash:0.20},{cap:5,bar:0.046,cash:0.14},{cap:6,bar:0.066,cash:0.10}],LIC_N=20,LIC_SLIDE=8;
const LIC_KINDS=['game','suit','props'];
/* its graded tickets of one kind, oldest first, before day d */
function licTickets(v,kind,d,CPA,CPXA){const S=kind==='props'?CPXA:CPA,out=[];
  Object.keys(S||{}).sort().forEach(day=>{if(day>=d)return;const D=S[day];if(!D||!D.locked)return;const P=(D.by||{})[v];if(!P||!P.done||!Array.isArray(P.legs)||!P.legs.length)return;
    if(kind!=='props'&&(kind==='suit')!==!!P.skill)return;const live=P.legs.filter(x=>!x.push);if(!live.length)return;
    let lw=0,ll=0,imp=0;live.forEach(x=>{if(x.hit!==true&&x.hit!==false)return;x.hit?lw++:ll++;const dc=americanToDecimal(+x.price)||1.91;imp+=1/dc;});
    const dec=live.reduce((a,x)=>a*(americanToDecimal(+x.price)||1.91),1);out.push({d:day,n:P.legs.length,lw,ll,imp,u:P.won?dec-1:-1});});
  return out;}
const licEdge=W=>{let lw=0,ll=0,imp=0;W.forEach(t=>{lw+=t.lw;ll+=t.ll;imp+=t.imp;});const n=lw+ll;return n?{e:(lw-imp)/n,hr:lw/n,n}:{e:0,hr:0,n:0};};
/* walk its tickets from the start: one rung at a time, up on earned edge, down on a slide or a failed bar */
function licReplay(T){let r=0,W=[],cum=0,peak=0;const moves=[];
  for(const t of T){W.push(t);cum+=t.u;peak=Math.max(peak,cum);const wu=W.reduce((a,x)=>a+x.u,0);
    if(r>0){const last=licEdge(W.slice(-LIC_N));if(peak-cum>=LIC_SLIDE||(W.length>=LIC_N&&last.e<LIC_RUNGS[r].bar)){moves.push({d:t.d,from:r,to:r-1,why:peak-cum>=LIC_SLIDE?'slide':'bar'});r--;W=[];cum=0;peak=0;continue;}}
    if(r<LIC_RUNGS.length-1&&W.length>=LIC_N&&wu>0&&licEdge(W).e>=LIC_RUNGS[r+1].bar){moves.push({d:t.d,from:r,to:r+1,why:'earned'});r++;W=[];cum=0;peak=0;}}
  const E=licEdge(W),wu=W.reduce((a,x)=>a+x.u,0),R=LIC_RUNGS[r],N=LIC_RUNGS[r+1]||null;
  return{rung:r,cap:R.cap,cash:R.cash,n:W.length,u:+wu.toFixed(2),edge:+E.e.toFixed(3),legHr:+E.hr.toFixed(3),legs:E.n,slide:+(peak-cum).toFixed(2),
    next:N?{cap:N.cap,bar:N.bar,needN:Math.max(0,LIC_N-W.length),upOk:wu>0,edgeOk:E.e>=N.bar}:null,moves:moves.slice(-4),all:T.length};}
let LIC_C=null;
function licAll(d,CPA,CPXA){d=d||today();CPA=CPA||(typeof CPAR_KEY!=='undefined'?roGet(CPAR_KEY,{},30e3):null)||{};CPXA=CPXA||(typeof CPX_KEY!=='undefined'?roGet(CPX_KEY,{},30e3):null)||{};
  const sig=d+'|'+Object.keys(CPA).length+'|'+Object.keys(CPXA).length+'|'+JSON.stringify(Object.keys(CPA).sort().slice(-3).map(k=>Object.values((CPA[k]||{}).by||{}).map(P=>P&&P.done?1:0)));
  if(LIC_C&&LIC_C.sig===sig&&Date.now()-LIC_C.ts<10*60e3)return LIC_C.val;const val={};
  const vs=new Set();[CPA,CPXA].forEach(S=>Object.values(S).forEach(D=>Object.keys((D&&D.by)||{}).forEach(v=>vs.add(v))));
  vs.forEach(v=>{val[v]={};LIC_KINDS.forEach(k=>{const T=licTickets(v,k,d,CPA,CPXA);val[v][k]=licReplay(T);});});
  LIC_C={sig,ts:Date.now(),val};return val;}
/* the cap and the cash floor a character's ticket of this kind may use today (a character with no tickets yet starts on 2-3 legs) */
function licFor(v,kind,d){try{const A=licAll(d)[v];const L=A&&A[kind];if(L)return L;}catch(e){}const R=LIC_RUNGS[0];return{rung:0,cap:R.cap,cash:R.cash,n:0,u:0,edge:0,legHr:0,legs:0,slide:0,next:{cap:LIC_RUNGS[1].cap,bar:LIC_RUNGS[1].bar,needN:LIC_N,upOk:false,edgeOk:false},moves:[],all:0};}
function licPub(v,d){const o={};LIC_KINDS.forEach(k=>{const L=licFor(v,k,d);o[k]={rung:L.rung,cap:L.cap,n:L.n,u:L.u,edge:L.edge,hr:L.legHr,all:L.all,next:L.next?{cap:L.next.cap,bar:L.next.bar,needN:L.next.needN}:null,moves:L.moves.map(m=>({d:m.d,to:LIC_RUNGS[m.to].cap,why:m.why}))};});return o;}

/* ── TOP 5 ── */
const top5Res=c=>c.push?'push':c.hit===true?'win':c.hit===false?'loss':null;
function top5Picks(v,V,d){const out=[];(V||[]).forEach(c=>{if(c.voice!==v||String(c.date).slice(0,10)!==d||!['ml','spread','total'].includes(mkNorm(c.market)))return;if(c.price==null||!bkPriceOk(c.price)||+c.price>400)return;
    const cf=confOf(c);if(cf==null)return;try{if(typeof pubHeavy==='function'&&pubHeavy({m:mkNorm(c.market),price:c.price,pick:c.pick}))return;}catch(e){}
    const ln=sigLaneOf(v,c),b=ln&&ln.badge;const sc=cf+(b==='sniper'?0.03:b==='steady'?0.01:b==='noise'||b==='trap'?-0.02:0);
    out.push({kind:'game',sp:c.sp,game:c.game,gl:(()=>{try{return gameLabel(c.sp,c.game);}catch(e){return c.game;}})(),pick:c.pick||charPickText(c),price:+c.price,p:+(+(typeof pubConf==='function'?pubConf(c):cf)).toFixed(3),
      off:(()=>{try{return!!isOfficial(c);}catch(e){return false;}})(),why:(()=>{try{return typeof cpWhy==='function'?cpWhy(c):[];}catch(e){return[];}})(),lane:ln?ln.lab:null,b:b||null,start:(()=>{try{return deskGameStart(c.sp,c.game)||'';}catch(e){return'';}})(),hit:c.hit==null?null:c.hit,push:!!c.push,sc});});
  const seen=new Set();return out.sort((a,b)=>b.sc-a.sc).filter(x=>{const k=x.sp+'|'+x.game+'|'+x.pick;if(seen.has(k))return false;seen.add(k);return true;}).slice(0,5).map(x=>{delete x.sc;return x;});}
function top5Props(v,d,todayProps,CP){const key=x=>[x.sp,x.player,x.k,x.thr,x.side==='under'?'under':'over'].join('|');const logged=new Map((CP||[]).filter(x=>x.voice===v&&String(x.d).slice(0,10)===d).map(x=>[key(x),x]));
  return(todayProps||[]).filter(x=>x.voice===v&&x.fav!=='fade').sort((a,b)=>(b.cal||b.p)-(a.cal||a.p)).slice(0,5).map(x=>{const g=logged.get(key(x));const p=+(+(x.cal||x.p)).toFixed(3);
    return{kind:'prop',sp:x.sp,pick:(()=>{try{return cpropPick(x);}catch(e){return x.player;}})(),team:x.team||'',side:x.side||'over',p,price:(()=>{try{return cpxPropPrice(p);}catch(e){return null;}})(),
      off:p>=(typeof DESK_PROP_MIN!=='undefined'?DESK_PROP_MIN:0.7),rec:x.rec||null,hit:g&&g.hit!=null?g.hit:null,push:!!(g&&g.push)};});}

/* ── THE SURGICAL SLIP ── */
const SURG_KEY='d4.surgical',SURG_MIN=5,SURG_MAX=10,SURG_STAKE_MAX=0.25,SURG_STAKE_MIN=0.05;
const surgCallKey=c=>[c.v||c.voice,c.sp,c.game,mkNorm(c.m||c.market),c.sd||c.side].join('|');
/* each character's candidates: today's calls in its Sniper lanes, priced, not started, worth more than the price */
function surgCands(V,d){const out=[];(V||[]).forEach(c=>{const v=c.voice;if(!CHARS[v]||v==='Blend'||String(c.date).slice(0,10)!==d||c.graded||c.hit!=null||c.push)return;const m=mkNorm(c.market);if(!['ml','spread','total'].includes(m))return;
    if(c.price==null||!bkPriceOk(c.price)||+c.price>400)return;try{if(typeof deskStarted==='function'&&deskStarted(c))return;}catch(e){}
    const ln=sigLaneOf(v,c);if(!ln||ln.badge!=='sniper')return;const dec=americanToDecimal(+c.price);if(!(dec>1))return;
    const pL=Math.min(0.9,(1+ln.roi)/dec),cf=confOf(c);let p=cf!=null?(pL+cf)/2:pL;p=Math.max(0.05,Math.min(0.9,p));const ev=p*dec-1;if(ev<=0)return;
    out.push({v,sp:c.sp,game:c.game,gd:d,m,sd:c.side,line:c.line,pick:c.pick||charPickText(c),price:+c.price,dec,p:+p.toFixed(4),cf:cf!=null?+(+cf).toFixed(3):null,ev:+ev.toFixed(4),lane:ln.lab,lk:ln.k,lw:ln.w,ll:ln.l,lu:ln.u,
      start:(()=>{try{return deskGameStart(c.sp,c.game)||'';}catch(e){return'';}})()});});
  return out;}
/* one leg per character and per game, best value first */
function surgPick(C){const usedV=new Set(),usedG=new Set(),legs=[];C.slice().sort((a,b)=>b.ev-a.ev||b.p-a.p).forEach(x=>{if(legs.length>=SURG_MAX||usedV.has(x.v)||usedG.has(x.sp+'|'+x.game))return;usedV.add(x.v);usedG.add(x.sp+'|'+x.game);legs.push(x);});return legs;}
function surgCombos(n,k){const out=[],c=[];(function go(s){if(c.length===k){out.push(c.slice());return;}for(let i=s;i<n;i++){c.push(i);go(i+1);c.pop();}})(0);return out;}
/* chance at least k of these legs hit (legs independent: one per game) */
function surgAtLeast(ps,k){let D=[1];ps.forEach(p=>{const N=new Array(D.length+1).fill(0);D.forEach((x,i)=>{N[i]+=x*(1-p);N[i+1]+=x*p;});D=N;});return D.slice(k).reduce((a,b)=>a+b,0);}
function surgMath(legs){const P=legs.reduce((a,x)=>a*x.p,1),D=legs.reduce((a,x)=>a*x.dec,1),ev=P*D-1;const kelly=ev>0?ev/(D-1)/4:0;
  const stake=ev>0?Math.min(SURG_STAKE_MAX,Math.max(SURG_STAKE_MIN,Math.round(kelly*100/0.05)*0.05)):0;
  const rr=k=>{if(legs.length<=k)return null;const cs=surgCombos(legs.length,k);const e=cs.reduce((a,c)=>a+c.reduce((q,i)=>q*legs[i].p,1)*c.reduce((q,i)=>q*legs[i].dec,1)-1,0)/cs.length;
    return{k,n:cs.length,each:+Math.max(0.01,stake/cs.length*2).toFixed(2),any:+surgAtLeast(legs.map(x=>x.p),k).toFixed(4),ev:+e.toFixed(3)};};
  return{p:+P.toFixed(5),dec:+D.toFixed(2),price:+decimalToAmerican(D),ev:+ev.toFixed(3),stake:+stake.toFixed(2),oneIn:P>0?Math.round(1/P):null,rr3:rr(3),rr4:rr(4)};}
function surgBuild(V,d){const legs=surgPick(surgCands(V,d));const who=new Set(legs.map(x=>x.v));
  const shy=CHAR_ORDER.filter(v=>v!=='Blend'&&v!=='Lab'&&CHARS[v]&&!who.has(v)&&!(sigTable()[v]||[]).some(x=>x.badge==='sniper'));
  if(legs.length<SURG_MIN)return{d,ok:false,n:legs.length,why:`only ${legs.length} character${legs.length===1?' has':'s have'} a Sniper-lane call worth its price today (it takes ${SURG_MIN})`,noLane:shy};
  return{d,ok:true,legs,...surgMath(legs),noLane:shy,builtAt:Date.now()};}
/* grade its legs from the ledger; a slip is frozen once any leg's game has started or the card has locked */
function surgGrade(S,V){if(!S||!S.ok)return S;const by=new Map((V||[]).filter(c=>String(c.date).slice(0,10)===S.d).map(c=>[surgCallKey({...c,v:c.voice}),c]));
  S.legs.forEach(l=>{const c=by.get(surgCallKey(l));if(c){l.hit=c.hit==null?null:c.hit;l.push=!!c.push;}});
  const live=S.legs.filter(l=>!l.push);const lost=live.some(l=>l.hit===false),all=live.length&&live.every(l=>l.hit===true);S.result=lost?'loss':all?'win':!live.length?'push':null;return S;}
function surgToday(V,d,locked){V=V||roGet(VOICES_KEY,[],30e3)||[];d=d||today();let S=get(SURG_KEY,null);
  const started=x=>{try{return typeof deskStarted==='function'&&deskStarted(x);}catch(e){return false;}};
  if(!S||S.d!==d||!S.ok||(!S.frozen&&!S.legs.some(started)&&!locked))S=surgBuild(V,d);
  if(S.ok&&!S.frozen&&(locked||S.legs.some(started)))S.frozen=Date.now();surgGrade(S,V);try{set(SURG_KEY,S);}catch(e){}return S;}
/* the feed's cut: sealed legs carry only their sport and unlock time (full: the machine itself or the free beta) */
function surgPub(S,open){if(!S)return null;if(!S.ok)return{d:S.d,ok:false,why:S.why,noLane:(S.noLane||[]).map(charName)};const now=Date.now();
  return{d:S.d,ok:true,frozen:!!S.frozen,n:S.legs.length,price:S.price,p:S.p,oneIn:S.oneIn,ev:S.ev,stake:S.stake,rr3:S.rr3,rr4:S.rr4,result:S.result||null,noLane:(S.noLane||[]).map(charName),
    legs:S.legs.map(l=>{const at=(()=>{try{return pubOpenAt(l);}catch(e){return null;}})();const C=CHARS[l.v]||{};const graded=l.hit!=null||l.push;
      const head={v:l.v,name:charName(l.v),chip:C.chip||'',color:C.color||'',sp:l.sp};
      if(!(open||graded||(at!=null&&now>=at)))return{...head,hidden:true,start:l.start||'',unlockAt:at};   /* (sealed: not even its lane, which would tell the side) */
      return{...head,lane:l.lane,lrec:`${l.lw}-${l.ll} ${l.lu>=0?'+':''}${l.lu}u`,game:l.game,gl:(()=>{try{return gameLabel(l.sp,l.game);}catch(e){return l.game;}})(),pick:l.pick,price:l.price,p:l.p,cf:l.cf,start:l.start||'',unlockAt:at,hit:l.hit==null?null:l.hit,push:!!l.push};})};}
