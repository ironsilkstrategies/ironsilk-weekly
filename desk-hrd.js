/* ══ machine v3.5.109 · THE HISTORY READ: TWO NUMBERS ON EVERY PICK (desk-hrd.js) ══
   Dec 24, Chris: "Why do the confidence of character picks seem to be unnaturally numbers based… just because something is -110 that
   the characters can still have a great confidence in it because of all the variable situational circumstances… based on their
   history of their own picks and wins and mistakes". Then "Stage all three".
   Why it reads that way: from Dec 12 (his "Go!") the number on an official pick is the MARKET's no-vig chance, because the cast's own
   numbers ran hot. They still do, on every graded call since Nov 21: called 70 to 79%, hit 66.8% (the market said 69.9%, 647 calls);
   called 80 to 89%, hit 78.6% (market 79.0%, 262). And a lane's record didn't carry forward: lanes that were Sniper on Dec 12 went
   70-62, -15.4u after it.
   So every pick now shows three numbers: the MARKET (what the official bar tests), the character's OWN number, and its HISTORY read,
   the market's chance bent by what that character has actually made in this exact lane (sport · bet type · fav/dog/over/under):
   history = market × (1 + its shrunk return per call there), the same shrunk return that ranks Sniper, Steady and Trap. A -110 call
   from a character up 15u on 80 calls in the lane reads about 57%, not 50%; one down 10u reads about 45%.
   SHADOW. The history read changes no pick, no bar and no record. Every priced character call is written with its three numbers
   until its game starts, then graded: the panel scores each number (how close it came, Brier) on the same calls, forward from
   HRD_FROM. Judged at HRD_JUDGE graded calls; only if the history read beats the market there can it move the official bar, and
   that takes your yes. */
const HRD_FROM='2026-12-25',HRD_KEY='d4.hrd',HRD_JUDGE=300,HRD_VER='3.5.109';
function hrdFrom(){try{return(typeof window!=='undefined'&&window.__HRD_FROM__)||HRD_FROM;}catch(e){return HRD_FROM;}}
const hrdClamp=p=>Math.max(0.03,Math.min(0.97,p));
/* v3.5.109 · Dec 24, 11:37 AM, Chris: "no character should have duplicated any other character because each character has its own
   outcomes for their picks with each team… if the commissioner has went 5-11 with said team and the scorekeeper is 12-4… there
   confidence and reads should surely vary". So the history read takes TWO records of that character: its lane (above) and its own
   book with THIS team: every graded call it made backing the team (moneyline and spread together), or on that team's games for a total
   (same side, over or under). Each is the shrunk return per call (lane toward 30 calls, team toward 15), and both bend the market:
   history = market × (1 + lane) × (1 + team). Two characters on the same side now carry different numbers whenever their books differ. */
const HRD_TEAM_K=15;let HRD_TIX=null;
const hrdUnits=c=>{const p=+c.price;if(!isFinite(p)||Math.abs(p)<100)return null;return c.hit?(p>0?p/100:100/-p):-1;};
function hrdTeamIdx(){const V=roGet(VOICES_KEY,[],30e3)||[];const last=V.length?V[V.length-1]:null;const sig=V.length+'|'+(last?last.id:'');if(HRD_TIX&&HRD_TIX.sig===sig)return HRD_TIX.M;
  const M=new Map();const put=(k,c,u)=>{const o=M.get(k)||{n:0,w:0,u:0};o.n++;if(c.hit)o.w++;o.u+=u;M.set(k,o);};
  V.forEach(c=>{if(!c||!CHARS[c.voice]||!c.graded||c.push||c.hit==null)return;const m=mkNorm(c.market);if(!['ml','spread','total'].includes(m))return;const u=hrdUnits(c);if(u==null)return;
    const g=String(c.game||'').split('@');if(m==='total'){g.forEach(t=>t&&put(c.voice+'|'+c.sp+'|tot|'+t+'|'+c.side,c,u));return;}
    const t=c.side==='home'?g[1]:g[0];if(t)put(c.voice+'|'+c.sp+'|side|'+t,c,u);});
  HRD_TIX={sig,M};return M;}
/* its book with this pick's team: {n,w,l,u,team} */
function hrdTeamRec(c){try{const m=mkNorm(c.market),g=String(c.game||'').split('@');const M=hrdTeamIdx();const d=String(c.date||'').slice(0,10);
    if(m==='total'){let n=0,w=0,u=0;g.forEach(t=>{const o=M.get(c.voice+'|'+c.sp+'|tot|'+t+'|'+c.side);if(o){n+=o.n;w+=o.w;u+=o.u;}});return n?{n,w,l:n-w,u:+u.toFixed(2),team:g.join(' & ')}:null;}
    const t=c.side==='home'?g[1]:g[0];const o=t&&M.get(c.voice+'|'+c.sp+'|side|'+t);return o?{n:o.n,w:o.w,l:o.n-o.w,u:+o.u.toFixed(2),team:t}:null;}catch(e){return null;}}
/* the three numbers for one call: {mkt, own, hist, lane, team} (null when the market's chance isn't known) */
function hrdOf(c){try{if(!c||!CHARS[c.voice])return null;const m=mkNorm(c.market);if(!['ml','spread','total'].includes(m))return null;
    const q=typeof confMktOf==='function'?confMktOf(c):null;if(q==null)return null;let L=null;try{L=sigLaneOf(c.voice,{sp:c.sp,m,sd:c.side,price:c.price,line:c.line});}catch(e){}
    const roi=L&&L.n>0?L.u/(L.n+30):0;const own=confOf(c);const Tm=hrdTeamRec(c);const rt=Tm&&Tm.n>0?Math.max(-0.5,Math.min(0.5,Tm.u/(Tm.n+HRD_TEAM_K))):0;
    return{mkt:+q.toFixed(4),own:own!=null?+(+own).toFixed(4):null,hist:+hrdClamp(q*(1+roi)*(1+rt)).toFixed(4),lane:L?{n:L.n,w:L.w,l:L.l,u:L.u,b:L.badge||null}:null,team:Tm};}catch(e){return null;}}
/* the lead character's call on a Best 3 row */
function hrdRowCall(x){try{const d=String(x.d||x.date||today()).slice(0,10);const V=roGet(VOICES_KEY,[],30e3)||[];const who=(x.snp&&x.snp.length?x.snp:x.confBy)||[];
    const on=V.filter(c=>c&&CHARS[c.voice]&&c.sp===x.sp&&c.game===x.game&&String(c.date).slice(0,10)===d&&mkNorm(c.market)===mkNorm(x.m||x.market)&&c.side===(x.sd||x.side));
    return on.find(c=>who.includes(c.voice))||on.sort((a,b)=>(confOf(b)||0)-(confOf(a)||0))[0]||null;}catch(e){return null;}}
const hrdPct=p=>p==null?'—':Math.round(p*100)+'%';
function hrdChips(c){const H=hrdOf(c);if(!H)return'';const nm=(()=>{try{return charName(c.voice).replace(/^The /,'');}catch(e){return c.voice;}})();
  const up=H.hist-H.mkt;const tone=up>=0.02?'up':up<=-0.02?'dn':'';
  return`<div class="hrd-row"><span class="hrd-c mk" title="the market's no-vig chance${typeof ownNow==='function'&&ownNow(c)?', beside the pick: its own number is what the bar tests':': what the official bar tests'}">MARKET <b>${hrdPct(H.mkt)}</b></span><span class="hrd-c own" title="${txtEsc(nm)}'s own number">${txtEsc(nm.toUpperCase())} <b>${hrdPct(H.own)}</b></span><span class="hrd-c hi ${tone}" title="the market bent by ${txtEsc(nm)}'s record in this lane${H.lane?`: ${H.lane.w}-${H.lane.l}, ${H.lane.u>=0?'+':''}${(+H.lane.u).toFixed(1)}u`:''}${H.team?` and with ${txtEsc(H.team.team)}: ${H.team.w}-${H.team.l}`:''}">HISTORY <b>${hrdPct(H.hist)}</b></span>${H.team&&H.team.n>=3?`<span class="hrd-c tm" title="${txtEsc(nm)}'s own book with ${txtEsc(H.team.team)}">WITH ${txtEsc(String(H.team.team).toUpperCase())} <b>${H.team.w}-${H.team.l}</b></span>`:''}</div>`;}
function hrdRowHtml(x){if(x&&x.seat)return'';const c=hrdRowCall(x);return c?hrdChips(c):'';}
/* ---------- the shadow ---------- */
function hrdStep(S0,d,V,started){const S={from:S0&&S0.from||hrdFrom(),d,at:Date.now(),ver:HRD_VER,open:Object.assign({},S0&&S0.open||{}),agg:Object.assign({n:0,w:0,mk:0,own:0,hi:0,bins:{}},S0&&S0.agg||{})};
  if(d>=S.from)(V||[]).forEach(c=>{if(!c||String(c.date).slice(0,10)!==d||!CHARS[c.voice]||c.graded||!confPriced(c)||confPre(c))return;
    const o=S.open[c.id];if(o&&o.f)return;if(started&&started(c.sp,c.game)){if(o)o.f=1;return;}const H=hrdOf(c);if(!H||H.own==null)return;S.open[c.id]={q:H.mkt,o:H.own,h:H.hist};});
  const A=S.agg;A.bins=Object.assign({},A.bins);
  (V||[]).forEach(c=>{if(!c||!c.graded||!S.open[c.id])return;const r=S.open[c.id];delete S.open[c.id];if(c.push||c.hit==null)return;const y=c.hit?1:0;
    A.n++;A.w+=y;A.mk+=(r.q-y)**2;A.own+=(r.o-y)**2;A.hi+=(r.h-y)**2;const b=String(Math.min(9,Math.floor(r.h*10)));const B=A.bins[b]=Object.assign({n:0,w:0,s:0},A.bins[b]);B.n++;B.w+=y;B.s+=r.h;});
  /* a call that never grades within 5 days is dropped */
  Object.keys(S.open).forEach(id=>{const dd=String(id).match(/\d{4}-\d{2}-\d{2}/);if(dd&&dd[0]<dayShift(d,-5))delete S.open[id];});
  return S;}
function hrdState(){try{return roGet(HRD_KEY,null,60e3)||null;}catch(e){return null;}}
let HRD_BUSY=false;
async function hrdTick(){if(HRD_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;
  HRD_BUSY=true;try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}const V=roGet(VOICES_KEY,[],30e3)||[];const S=hrdStep(get(HRD_KEY,null),today(),V,typeof sncStarted==='function'?sncStarted:null);set(HRD_KEY,S);return S;}
  catch(e){console.warn('history read',e);return null;}finally{HRD_BUSY=false;}}
function hrdLogHtml(){try{const S=hrdState();const A=S&&S.agg;const head=`<h3 style="margin:0 0 4px">📈 History read <span style="color:var(--mute);font-size:11px">(shadow)</span></h3>`;
    const intro=`<div class="sub" style="font-size:10.5px">Every pick carries three numbers: the market's chance, the character's own (${typeof ownLiveOn==='function'&&ownLiveOn({date:today()})?'what the bar tests since Dec 27':'the bar tests the market'}), and the history read (the market bent by that character's units in that exact lane). Graded forward from ${txtEsc((S&&S.from)||hrdFrom())}; judged at ${HRD_JUDGE} calls. The lower the miss score, the closer the number. Nothing here changes a pick.</div>`;
    if(!A||!A.n)return`<div class="tkt" id="hrdLog" style="border-left:3px solid #7dd3fc">${head}${intro}<div class="mono" style="font-size:10.5px;margin-top:4px">No graded calls yet${S&&S.open?` · ${Object.keys(S.open).length} waiting`:''}.</div></div>`;
    const sc=v=>(v/A.n).toFixed(4);const best=[['market',A.mk],['own',A.own],['history',A.hi]].sort((a,b)=>a[1]-b[1])[0][0];
    const bins=Object.entries(A.bins).sort().map(([b,B])=>`${b*10}s: said ${(B.s/B.n*100).toFixed(0)}%, hit ${(B.w/B.n*100).toFixed(0)}% (${B.n})`).join(' · ');
    return`<div class="tkt" id="hrdLog" style="border-left:3px solid #7dd3fc">${head}${intro}<div class="mono" style="font-size:10.5px;margin-top:4px">${A.n} graded${A.n<HRD_JUDGE?` (${A.n}/${HRD_JUDGE})`:''} · miss score: market ${sc(A.mk)} · own ${sc(A.own)} · history ${sc(A.hi)} · closest so far: <b>${best}</b></div><div class="mono" style="font-size:10px;color:var(--mute);margin-top:3px">${bins}</div></div>`;}catch(e){return'';}}
/* ══ v3.5.109 · THE SNIPER PAIR SEAT (Dec 24, Chris: "Stage all three") ══
   Why no Sniper ever reached the Best 3: from Dec 12 a call is official only at a 62%+ market chance, and 12 of the 13 Sniper lanes
   are spreads, totals and dogs near -110 (about 50%), so their calls are never official, and the Best 3 takes official calls only.
   Dec 13 to 23: 351 calls in Sniper lanes, 17 official, 5 the Best 3 could use. Lanes that were Sniper on Dec 12 went 70-62 (-15.4u)
   after it, but the tally above (2+ Snipers in their own lane on one side, none against) went 23-15, +4.9u, past its 30-side judging.
   From SNS_FROM, such a side takes a Best 3 seat even under the 62% bar: every other safety rule of the card stands (priced -200 to
   +400, today, not started, not flagged, lane not blocked); the bar and the value check don't, because the pair is the evidence.
   It is marked 🎯🎯 Sniper pair, shows the market's chance as its number, and counts on the Best 3 record like any main pick. */
const SNS_FROM='2026-12-25';
function snsFrom(){try{return(typeof window!=='undefined'&&window.__SNS_FROM__)||SNS_FROM;}catch(e){return SNS_FROM;}}
function snsOn(d){d=String(d||(typeof today==='function'?today():'')).slice(0,10);return!!d&&d>=snsFrom();}
/* today's pair sides: sp|game|m|side → {who, price, line, call} */
function snsPairs(d,V){d=d||today();V=V||roGet(VOICES_KEY,[],30e3)||[];const M=sncScan(V,d,{isChar:sncIsChar,badge:snpBadge});const out=new Map();
  M.forEach((e,k)=>{if(e.who.length<2)return;const opp=M.get(e.sp+'|'+e.game+'|'+e.m+'|'+sncOpp(e.m,e.side));if(opp&&opp.who.length)return;
    const call=V.find(c=>c&&String(c.date).slice(0,10)===d&&c.sp===e.sp&&c.game===e.game&&sncMk(c.market)===e.m&&c.side===e.side&&e.who.includes(c.voice));out.set(k,{...e,call});});
  return out;}
/* best3Pool hands its pool and the board here; the pair sides join it (or mark the board pick already in it) */
function snsJoin(pool,by,sp,why){if(!snsOn())return pool;let P;try{P=snsPairs();}catch(e){return pool;}if(!P.size)return pool;const LO=ruleNow('b3lo');
  P.forEach((e,k)=>{if(sp&&e.sp!==sp)return;const B=(by||{})[e.sp];if(!B)return;const c=e.call;if(!c)return;
    const have=pool.find(x=>x.sp===e.sp&&x.game===e.game&&mkNorm(x.m||x.market)===e.m&&(x.sd||x.side)===e.side);
    if(have){have.sns=true;have.snp=[...new Set([...(have.snp||[]),...e.who])];return;}
    const bp=(B.picks||[]).find(x=>x.game===e.game&&mkNorm(x.m)===e.m&&x.sd===e.side);
    const x={...(bp||{}),sp:e.sp,gid:(bp&&bp.gid)||c.gid,game:e.game,start:(bp&&bp.start)||(()=>{try{return deskGameStart(e.sp,e.game)||'';}catch(z){return'';}})(),
      m:e.m,sd:e.side,pick:(bp&&bp.pick)||c.pick,price:+((bp&&bp.price)!=null?bp.price:c.price),line:(bp&&bp.line)!=null?bp.line:c.line};
    if(!isFinite(x.price)||x.price<LO||x.price>BEST3_HI)return;if(!tcIsToday(x)||best5Started(x)||x.incoherent||x.suspect)return;
    try{if(laneStatus(pickLane(x,e.sp))==='blocked')return;}catch(z){}
    const q=confMktOf(c);const p=q!=null?q:imp(+x.price);
    pool.push({...x,p,cf:p,ev:(p*americanToDecimal(+x.price)-1)*100,conf:0,confBy:[],fit:0,mkt:q,sns:true,snp:e.who.slice()});if(why)why.sns=(why.sns||0)+1;});
  return pool;}
/* the tag on its row */
function snsTag(x){const nm=v=>{try{return charName(v).replace(/^The /,'');}catch(e){return v;}};return`🎯🎯 Sniper pair · ${(x.snp||[]).map(nm).join(' + ')} in their lane, none against`;}

/* ══ v3.5.109 · EACH CHARACTER'S PROP % CARRIES ITS OWN BOOK (Dec 24, Chris: "no character should have duplicated any other character") ══
   The prop reads all start from one projection (Sim: season + form, Scorekeeper: season, Historian: form, Coach: × the matchup, Judge:
   the blend), so on 386 of 526 props since Dec 20 two characters showed the same whole %. From PRB_FROM each character's % is bent by
   its OWN graded book: with this player (any stat, shrunk toward 10 calls) and with his team (half weight, shrunk toward 20), by how far
   its hits ran above or below what it said. A character 12-4 above its numbers on a player reads higher there; one 5-11 below reads lower.
   No book yet: no bend. The bend is capped (±0.8 on the log-odds scale). */
const PRB_FROM='2026-12-25',PRB_KP=10,PRB_KT=20,PRB_CAP=0.8;let PRB_IX=null;
const prbOn=()=>{try{const f=(typeof window!=='undefined'&&window.__PRB_FROM__)||PRB_FROM;return today()>=f;}catch(e){return false;}};
function prbIdx(){const L=roGet(typeof CPROP_KEY!=='undefined'?CPROP_KEY:'d4.charprops',[],60e3)||[];const last=L.length?L[L.length-1]:null;const sig=L.length+'|'+(last?last.id+'|'+last.hit:'');
  if(PRB_IX&&PRB_IX.sig===sig)return PRB_IX.M;const M=new Map();const put=(k,y,p)=>{const o=M.get(k)||{n:0,w:0,r:0};o.n++;o.w+=y;o.r+=y-p;M.set(k,o);};
  L.forEach(x=>{if(!x||x.hit==null||!x.voice||!(x.p>0&&x.p<1))return;try{if(typeof cpropJunk==='function'&&cpropJunk(x))return;}catch(e){}const y=x.hit?1:0;
    put(x.voice+'|'+x.sp+'|p|'+String(x.player||'').toLowerCase(),y,x.p);if(x.team)put(x.voice+'|'+x.sp+'|t|'+x.team,y,x.p);});
  PRB_IX={sig,M};return M;}
/* the bend for one character on one player: {dz, p:{n,w,l}, t:{n,w,l}} */
function prbBend(v,sp,name,team,p){const M=prbIdx();const P=M.get(v+'|'+sp+'|p|'+String(name||'').toLowerCase()),T=team?M.get(v+'|'+sp+'|t|'+team):null;if(!P&&!T)return null;
  const q=Math.max(0.05,Math.min(0.95,p)),den=q*(1-q);let dz=0;if(P)dz+=P.r/(P.n+PRB_KP)/den;if(T)dz+=0.5*T.r/(T.n+PRB_KT)/den;dz=Math.max(-PRB_CAP,Math.min(PRB_CAP,dz));
  return{dz,p:P?{n:P.n,w:P.w,l:P.n-P.w}:null,t:T?{n:T.n,w:T.w,l:T.n-T.w}:null};}
function prbApply(sp,name,R){if(!R||!R.r||!prbOn())return R;const team=R.J&&R.J.team;const B={};
  Object.keys(R.r).forEach(v=>{const p=R.r[v];if(p==null)return;const b=prbBend(v,sp,name,team,p);if(!b||!b.dz)return;const z=Math.log(p/(1-p))+b.dz;R.r[v]=Math.max(0.001,Math.min(0.999,1/(1+Math.exp(-z))));B[v]=b;});
  if(R.J)R.J.book=B;return R;}
if(typeof window!=='undefined'&&!window.__PRB_WIRED__&&typeof cpropReads==='function'){window.__PRB_WIRED__=1;const CR1=cpropReads;cpropReads=function(sp,name,k,thr,BR){const R=CR1(sp,name,k,thr,BR);try{return prbApply(sp,name,R);}catch(e){return R;}};}

if(typeof document!=='undefined'&&!document.getElementById('hrdCss')){try{const st=document.createElement('style');st.id='hrdCss';
  st.textContent='.hrd-row{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}.hrd-c{font:600 9px/1.7 ui-monospace,monospace;letter-spacing:.06em;padding:1px 7px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:var(--mute)}'
   +'.hrd-c b{color:var(--chalk);font-size:10.5px;letter-spacing:0;margin-left:2px}.hrd-c.mk{border-color:rgba(125,211,252,.45);box-shadow:inset 0 0 8px rgba(125,211,252,.12)}.hrd-c.mk b{color:#7dd3fc}'
   +'.hrd-c.hi{border-color:rgba(255,215,94,.5);background:linear-gradient(90deg,rgba(255,215,94,.12),rgba(255,215,94,.02))}.hrd-c.hi b{color:#ffe08a}.hrd-c.hi.up{box-shadow:0 0 10px rgba(52,211,153,.35);border-color:rgba(52,211,153,.6)}.hrd-c.hi.up b{color:#6ee7b7}.hrd-c.hi.dn b{color:#fca5a5}.hrd-c.tm{border-color:rgba(167,139,250,.5)}.hrd-c.tm b{color:#c4b5fd}';
  (document.head||document.documentElement).appendChild(st);}catch(e){}}
if(typeof window!=='undefined'&&!window.__HRD_WIRED__){window.__HRD_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER4=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=hrdLogHtml();}catch(e){}return ER4()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{hrdTick().catch(()=>{});},200e3));setInterval(()=>{hrdTick().catch(()=>{});},30*60e3);}}
