/* ── desk-cap.js · v3.5.74 · THREE A DAY ─────────────────────────────────────────────
   Dec 12, Chris: "can we make it to where even the characters only make 3 official picks a day just like the best 3… that way we can
   potentially stop the volatility of characters going from snipers to traps so quickly". Then: "the three official picks can be regular
   and if anything then give them a best 3 official props… after that it's all sgp same games so it's buildable from my books".

   · GAME PICKS: from CAP_FROM, a character's official game picks (sides and totals, never props) are its best 3 of the day: the ones the
     gate rated highest (the same confidence that made them official), one per game. Every other call stays in the ledger as a lean: it
     still grades, still feeds the lanes (Sniper, Steady, Noise, Trap read every call, official or not) and its Signature Game SGP, but it
     is not an official pick and never counts on the headline record. The heavy lane (moneylines -500 or shorter) is its own lane and sits
     outside the three, as before.
   · CHOSEN ONCE: until the card freezes, the three are a preview, re-read each minute. Once the day's card freezes (deskFrozen) they are
     written to d4.cap3 and never bumped: a later, stronger call can only take an empty seat, and only before its game starts. A seat
     empties only when its call stops being official (a quarantined book, a benched call), never because a better one came along.
   · PROPS: from CAP_FROM, each character's official props are its Best 3 (the card's lock and Draft Night take three, not six), written
     to d4.proplog each day, and its prop record counts those three only. The rest stay on the Prop tab.
   Replay on the real ledger (Nov 7 to Dec 12, today's rules, 838 graded official picks): 359 picks, 60.7% (was 58.8%), -32.9u (was
   -85.5u), the average character's worst slide 4.2u (was 7.7u), the worst 9.1u (was 21.8u). Loaded last on every sport page, so it
   wraps every other gate on isOfficial. */
const CAP_FROM='2026-12-13',CAP_N=3,CAP_PROPS=3,CAP_KEY='d4.cap3',CAP_PROPLOG='d4.proplog',CAP_KEEP=60;
/* a test or a replay can move the start (window.__CAP_FROM__, like __CONF_MKT_FROM__) */
const capFrom=()=>{try{const o=typeof window!=='undefined'?window.__CAP_FROM__:null;return o||CAP_FROM;}catch(e){return CAP_FROM;}};
const capOn=d=>!!d&&String(d).slice(0,10)>=capFrom();
/* one call: a character makes one call per game and market */
const capId=x=>[x.sp,x.game,String(x.date||'').slice(0,10),x.voice,x.market==='moneyline'?'ml':x.market].join('|');
const capGame=x=>x.sp+'|'+x.game;
/* the number the gate went by: the market's from Dec 12, else the Coach's clipboard, else the call's own */
/* v3.5.75 · Dec 13 audit: the seats go by the character's OWN confidence (coachOk, then confOf), the market's no-vig chance only
   when it has none. Ranked by the market chance, every character took the same three biggest favorites (SEA, HOU, UCLA at
   about -400 on Dec 13), and over Nov 7-Dec 12 picking each character's biggest favorites came out -22.1u against -15.8u
   for its own confidence (312 seats each). */
function capRank(x){if(x&&x.seat)return 2;   /* v3.5.132 · a character's own spot is always one of its three (desk-seat.js) */
  try{const c=typeof coachOk==='function'?coachOk(x):null;if(c!=null&&isFinite(c))return+c;}catch(e){}
  try{const c=typeof confOf==='function'?confOf(x):null;if(c!=null&&isFinite(c))return+c;}catch(e){}
  try{if(typeof confMktOn==='function'&&confMktOn(x)){const q=confMktOf(x);if(q!=null&&isFinite(q))return+q;}}catch(e){}return 0;}
const capStarted=x=>{if(!x)return false;if(x.graded||x.hit!=null||x.push)return true;try{return typeof deskStarted==='function'&&!!deskStarted(x);}catch(e){return false;}};
/* PURE · C: the day's official calls for one character. kept: the seats already taken (ids), or null. Returns up to n ids:
   the kept ones that are still official first, then the best of the rest, one per game, skipping any whose game has started. */
function capChoose(C,kept,o){o=o||{};const n=o.n||CAP_N,rank=o.rank||capRank,started=o.started||null;const by=new Map((C||[]).map(x=>[capId(x),x]));
  const out=[],games=new Set();(kept||[]).forEach(id=>{const x=by.get(id);if(!x||out.length>=n||games.has(capGame(x)))return;out.push(id);games.add(capGame(x));});
  const R=(C||[]).filter(x=>!out.includes(capId(x))&&!(started&&started(x))).map(x=>({x,r:rank(x)}))
    .sort((a,b)=>(b.r-a.r)||capId(a.x).localeCompare(capId(b.x)));
  for(const{x}of R){if(out.length>=n)break;if(games.has(capGame(x)))continue;out.push(capId(x));games.add(capGame(x));}return out;}

let CAP_IDX=null,CAP_ISIG='',CAP_V=null,CAP_M=new Map(),CAP_IN=false;
/* rebuilt whenever the ledger is re-read (a new array), so an edited call (a price pulled, a call benched) is seen at once */
function capIndex(V){const sig=V.length+'|'+(V.length?capId(V[V.length-1]):'');if(CAP_IDX&&CAP_V===V&&CAP_ISIG===sig)return CAP_IDX;const I=new Map();
  V.forEach(x=>{if(!x||!CHARS[x.voice])return;const d=String(x.date||'').slice(0,10);if(!capOn(d))return;const k=x.voice+'|'+d;(I.get(k)||I.set(k,[]).get(k)).push(x);});
  CAP_IDX=I;CAP_ISIG=sig;CAP_V=V;CAP_M=new Map();return I;}
/* the seats for one character on one day (a Set of ids). OFF0: isOfficial before the cap. */
function capSeats(v,d,OFF0){const V=roGet(VOICES_KEY,[],30e3)||[];const I=capIndex(V);const td=today();
  const fz=d<td||(typeof deskFrozen==='function'&&deskFrozen(d));const mk=v+'|'+d,stamp=(fz?'F':'P')+Math.floor(Date.now()/6e4);
  const m=CAP_M.get(mk);if(m&&m.stamp===stamp)return m.set;
  CAP_IN=true;let ids=[];try{const C=(I.get(mk)||[]).filter(x=>!isHeavyML(x)&&(()=>{try{return!!OFF0(x);}catch(e){return false;}})());
    let S=null;try{S=get(CAP_KEY,{})||{};}catch(e){S={};}const kept=S[d]&&Array.isArray(S[d][v])?S[d][v]:null;
    if(!fz&&!kept)ids=capChoose(C,null);   /* before the freeze: a preview, nothing written */
    else{ids=capChoose(C,kept,{started:d<td&&!kept?null:capStarted});
      if(fz&&(!kept||kept.join()!==ids.join())){const lo=typeof dayShift==='function'?dayShift(td,-CAP_KEEP):'';Object.keys(S).forEach(k=>{if(lo&&k<lo)delete S[k];});
        (S[d]=S[d]||{})[v]=ids;try{set(CAP_KEY,S);}catch(e){}}}}finally{CAP_IN=false;}
  const set_=new Set(ids);CAP_M.set(mk,{stamp,set:set_});return set_;}
/* is this call one of the character's three? (true before CAP_FROM, for the heavy lane, and for anything that isn't a character) */
function capKeep(x,OFF0){if(!x||CAP_IN)return true;const d=String(x.date||'').slice(0,10);if(!capOn(d)||!CHARS[x.voice]||isHeavyML(x))return true;
  return capSeats(x.voice,d,OFF0).has(capId(x));}
/* capBase: isOfficial as every other gate left it, before the three (the Lab's test reads it) */
let capBase=null;
if(typeof isOfficial==='function'&&typeof window!=='undefined'&&!window.__CAP_OFF__){window.__CAP_OFF__=1;const OFF0=isOfficial;capBase=OFF0;
  isOfficial=function(x){const ok=OFF0(x);if(!ok)return ok;try{return capKeep(x,OFF0)?ok:false;}catch(e){return ok;}};}
/* the day's seats for every character, for the Command Deck and the tests: {voice: [calls]} */
function capToday(d){d=d||today();const V=roGet(VOICES_KEY,[],30e3)||[];const out={};
  V.forEach(x=>{if(!x||!CHARS[x.voice]||String(x.date||'').slice(0,10)!==d)return;let o=false;try{o=isOfficial(x);}catch(e){}if(o&&!isHeavyML(x))(out[x.voice]=out[x.voice]||[]).push(x);});return out;}

/* PROPS · how many official props a character takes on day d (the card's lock and Draft Night read this) */
const capPropsN=d=>capOn(d)?CAP_PROPS:6;
/* the day's official props, kept day by day so the prop record can count them alone */
function capPropLogSave(L){try{if(!L||!L.d||!capOn(L.d))return;const P=get(CAP_PROPLOG,{})||{};const day={};let ch=!P[L.d];
    Object.entries(L.by||{}).forEach(([v,a])=>{day[v]=(a||[]).slice(0,capPropsN(L.d)).map(m=>m.key);});
    if(!ch)ch=JSON.stringify(P[L.d])!==JSON.stringify(day);if(!ch)return;P[L.d]=day;
    const lo=typeof dayShift==='function'?dayShift(today(),-CAP_KEEP):'';Object.keys(P).forEach(k=>{if(lo&&k<lo)delete P[k];});set(CAP_PROPLOG,P);}catch(e){}}
/* does this graded prop count on its character's prop record? (every prop before CAP_FROM; from then, only the official three) */
function capPropCounts(x){try{const d=String(x.d||x.date||'').slice(0,10);if(!capOn(d))return true;const P=(get(CAP_PROPLOG,{})||{})[d];if(!P)return false;
    const k=[x.sp,x.player,x.k,x.thr,x.side==='under'?'under':'over'].join('|');return(P[x.voice]||[]).includes(k);}catch(e){return true;}}
if(typeof pubPropLockSave==='function'&&typeof window!=='undefined'&&!window.__CAP_PPL__){window.__CAP_PPL__=1;const PPS0=pubPropLockSave;
  pubPropLockSave=function(){const r=PPS0.apply(this,arguments);try{if(typeof _PPL!=='undefined'&&_PPL)capPropLogSave(_PPL);}catch(e){}return r;};}
