/* ══ machine v3.5.75 · SNIPER FIRST + THE SNIPER CONSENSUS TALLY (desk-snp.js) ══
   Dec 13, 1:39 AM, Chris: "all official picks for the free best 3 should come from a character that's surgical in the calls lane",
   then "Not just surgical they need sniper status on said lane", then "Sniper first, fill the rest".
   1 · THE BEST 3. Every gate in best3Pool stays as it was. From SNB_FROM, a pick whose official callers include a character with
       Sniper status in that pick's own lane (desk-sig.js) is Sniper-backed: those go on the card first and count on the Best 3
       record. Seats left over fill from today's card the old way, marked fill: shown as not Sniper-backed.
       v3.5.87 · Dec 15, Chris: "Count fills on the record". A fill now counts on the Best 3 record and the results calendar like any
       main pick (Dec 13 to 15 included); it is still marked fill, so the card says no Sniper is behind it.
   Then: "the confidence of picks should be affected by multiple good in their lanes all saying the same thing … Not by influence but
   by proxy", and "Build the tally". The replay (4,440 game sides, Nov 7 to Dec 12): the old Unanimous tag (5+ voices, none against)
   won 65.2% where its prices needed 67.0%; agreement alone adds nothing. Two or more Snipers in the lane on one side, none on the
   other: 27 sides, 20-7, 74.1% vs 55.0% needed, +9.4u. One Sniper alone: 209 sides, 45.9%, -26.1u.
   2 · THE TALLY (shadow). Each character still picks on its own; agreement is read afterwards. A side with 2+ Sniper-in-lane callers
       and no Sniper against is written before its game starts, frozen at the start, graded from the ledger. One-Sniper sides are kept
       beside it for contrast. It changes no pick, no confidence and no record. */
const SNB_FROM='2026-12-13',SNC_KEY='d4.snc',SNC_JUDGE=30,SNC_VER='3.5.75';
function snbFrom(){try{return(typeof window!=='undefined'&&window.__SNB_FROM__)||SNB_FROM;}catch(e){return SNB_FROM;}}
function snbOn(d){d=String(d||(typeof today==='function'?today():'')).slice(0,10);return!!d&&d>=snbFrom();}
function snpBadge(v,c){try{const L=sigLaneOf(v,c);return L&&L.badge||null;}catch(e){return null;}}
/* the official callers of a pick who are Snipers in its lane */
function snpOf(x,sp){const c={sp:x.sp||sp,m:x.m||x.market,sd:x.sd||x.side,price:x.price,line:x.line};
  return[...new Set(x.confBy||[])].filter(v=>snpBadge(v,c)==='sniper');}
/* best3Pool hands its ranked pool here; null keeps the old pick (before SNB_FROM) */
function snpSelect(pool,rk){if(!snbOn())return null;pool.forEach(x=>{x.snp=x.sns?[...new Set([...(x.snp||[]),...snpOf(x)])]:snpOf(x);x.fill=!x.snp.length;});
  const u=new Set(),per=new Set(),out=[];
  const take=(L,one)=>{for(const x of L){if(out.length===3)break;const k=x.sp+'|'+x.game;if(u.has(k)||one&&per.has(x.sp))continue;u.add(k);per.add(x.sp);out.push(x);}};
  /* v3.5.107 · a 🎯🎯 Sniper pair seats first, then a single Sniper, then the fill */
  const P=pool.filter(x=>x.sns),S=pool.filter(x=>!x.fill&&!x.sns),F=pool.filter(x=>x.fill&&!x.sns);take(P,true);take(P,false);take(S,true);take(S,false);take(F,true);take(F,false);
  out.sort((a,b)=>(!!b.sns-!!a.sns)||(a.fill-b.fill)||rk(a,b));return out;}
/* a main pick that came in another way (the 🌐 spread, a kept seat) and has no Sniper is a fill */
function snpMark(L,d){if(!snbOn(d))return L;(L||[]).forEach(x=>{if(!Array.isArray(x.snp))x.snp=snpOf(x);x.fill=!x.snp.length;});return L;}

/* ---------- THE TALLY ---------- */
const sncMk=m=>{try{return mkNorm(m);}catch(e){return m;}};
function sncOpp(m,s){return m==='total'?(s==='over'?'under':'over'):(s==='home'?'away':'home');}
/* the Sniper-in-lane callers on every side of one day: key sp|game|m|side → {who, off, price, line} */
function sncScan(V,d,o){const M=new Map();(V||[]).forEach(c=>{if(!c||String(c.date).slice(0,10)!==d||!o.isChar(c.voice))return;const m=sncMk(c.market);
    if(!['ml','spread','total'].includes(m))return;if(o.badge(c.voice,{sp:c.sp,m,sd:c.side,price:c.price,line:c.line})!=='sniper')return;
    const k=c.sp+'|'+c.game+'|'+m+'|'+c.side;let e=M.get(k);if(!e){e={sp:c.sp,game:c.game,m,side:c.side,line:c.line,price:c.price,who:[],off:[]};M.set(k,e);}
    if(e.who.includes(c.voice))return;e.who.push(c.voice);let of=false;try{of=!!(o.isOff&&o.isOff(c));}catch(x){}if(of)e.off.push(c.voice);});
  return M;}
function sncGrade(e,V){if(e.hit!=null||e.push)return;const c=(V||[]).find(y=>y&&y.graded&&String(y.date).slice(0,10)===e.d&&y.sp===e.sp&&y.game===e.game&&sncMk(y.market)===e.m&&y.side===e.side&&e.who.includes(y.voice));
  if(!c)return;if(c.push){e.push=true;return;}if(c.hit===true||c.hit===false)e.hit=c.hit;}
/* one step: today's sides written until their game starts, then frozen; every open side graded */
function sncStep(S0,d,V,o){o=o||{};const from=o.from||snbFrom();const S={from,d,at:Date.now(),ver:SNC_VER,sides:Object.assign({},S0&&S0.sides||{})};
  const started=o.started||(()=>false);
  Object.values(S.sides).forEach(e=>{if(!e.frz&&(e.d<d||started(e.sp,e.game)))e.frz=true;});
  if(d>=from){const M=sncScan(V,d,o);const live=new Set();
    M.forEach((e,k)=>{const opp=M.get(e.sp+'|'+e.game+'|'+e.m+'|'+sncOpp(e.m,e.side));if(opp&&opp.who.length)return;const K=d+'|'+k;live.add(K);
      const was=S.sides[K];if(was&&was.frz)return;if(started(e.sp,e.game)){if(was)was.frz=true;return;}
      S.sides[K]={d,...e,n:e.who.length};});
    /* a side that lost its Snipers (or met one against) before the start is taken off */
    Object.keys(S.sides).forEach(K=>{const e=S.sides[K];if(e.d===d&&!e.frz&&!live.has(K))delete S.sides[K];});}
  Object.values(S.sides).forEach(e=>sncGrade(e,V));return S;}
function sncPrice(p){p=+p;if(!isFinite(p)||Math.abs(p)<100)return null;return p;}
/* the record of the sides a filter keeps: won, lost, pushed, units at the first Sniper's price, and the chance those prices need */
function sncRec(S,f){const a={n:0,w:0,l:0,p:0,u:0,need:0,open:0};Object.values(S&&S.sides||{}).forEach(e=>{if(!f(e))return;
    if(e.push){a.p++;return;}if(e.hit==null){a.open++;return;}const p=sncPrice(e.price);if(p==null)return;a.n++;a.need+=p>0?100/(p+100):-p/(-p+100);
    if(e.hit){a.w++;a.u+=p>0?p/100:100/-p;}else{a.l++;a.u-=1;}});return a;}
function sncRecTxt(a){if(!a||!a.n)return`no graded sides yet${a&&a.open?` · ${a.open} open`:''}`;
  return`${a.w}-${a.l}${a.p?'-'+a.p:''} · won ${(a.w/a.n*100).toFixed(1)}% vs ${(a.need/a.n*100).toFixed(1)}% needed · ${a.u>=0?'+':''}${a.u.toFixed(1)}u${a.open?` · ${a.open} open`:''}`;}
function sncState(){try{return(typeof roGet==='function'?roGet(SNC_KEY,null,60e3):get(SNC_KEY,null))||null;}catch(e){return null;}}
function sncIsChar(v){try{return!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid&&!(typeof META_VOICES!=='undefined'&&META_VOICES.has(v)));}catch(e){return false;}}
function sncStarted(sp,game){try{const t=Date.parse(deskGameStart(sp,game)||'');return isFinite(t)&&Date.now()>=t;}catch(e){return false;}}
let SNC_BUSY=false;
async function sncTick(force){if(SNC_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(SNC_KEY,null);if(!force&&S0&&S0.d===d&&Date.now()-(S0.at||0)<30*60e3)return S0;SNC_BUSY=true;
  try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}const V=roGet(typeof VOICES_KEY!=='undefined'?VOICES_KEY:'d4.voices',[],30e3)||[];
    const S=sncStep(S0,d,V,{isChar:sncIsChar,badge:snpBadge,isOff:typeof isOfficial==='function'?isOfficial:null,started:sncStarted});set(SNC_KEY,S);return S;}
  catch(e){console.warn('sniper tally',e);return null;}finally{SNC_BUSY=false;}}
/* ---------- the Command Deck panel ---------- */
function sncLogHtml(){try{const S=sncState();const e=typeof txtEsc==='function'?txtEsc:String;const nm=v=>{try{return charName(v);}catch(x){return v;}};
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    const head=`<h3 style="margin:0 0 4px">🎯 Sniper consensus <span style="color:var(--mute);font-size:11px">(shadow)</span></h3>`;
    const back=row('Backtest, Nov 7 to Dec 12 (not proof)','2+ Snipers, none against: 20-7 · won 74.1% vs 55.0% needed · +9.4u<br>One Sniper alone: 96-113 · 45.9% · -26.1u<br>Old Unanimous tag (5+ voices): won 65.2% vs 67.0% needed');
    if(!S)return`<div class="tkt" id="sniperTally" style="border-left:3px solid var(--gold)">${head}<div class="sub" style="font-size:10.5px">The first read runs the next time the Desk sits idle.</div>${back}</div>`;
    const sideTxt=x=>{const g=String(x.game).split('@');return`${String(x.sp).toUpperCase()} ${e(x.game)} ${x.m==='total'?e(x.side)+' '+e(x.line):e(x.side==='home'?g[1]:g[0])+(x.m==='spread'?' '+e(x.line):' ML')}`;};
    const tod=Object.values(S.sides||{}).filter(x=>x.d===S.d&&x.n>=2).map(x=>`${sideTxt(x)} · ${x.who.map(v=>e(nm(v))).join(' + ')}${x.off.length?` (${x.off.length} official)`:''}${x.hit===true?' ✓':x.hit===false?' ✗':x.push?' ↔':''}`).join('<br>');
    const two=sncRec(S,x=>x.n>=2),twoOff=sncRec(S,x=>x.n>=2&&x.off.length>=2),one=sncRec(S,x=>x.n===1);
    return`<div class="tkt" id="sniperTally" style="border-left:3px solid var(--gold)">${head}
    <div class="sub" style="font-size:10.5px">Last read ${e(S.d)}. Each character picks on its own; this only reads where Snipers in their own lane land on the same side. Nothing here changes a pick or a record. Forward record from ${e(S.from)}, judged at ${SNC_JUDGE} graded sides; until then nothing here is an edge.</div>
    ${row('2+ Snipers, none against',sncRecTxt(two)+(two.n&&two.n<SNC_JUDGE?` (${two.n}/${SNC_JUDGE} sides)`:''))}${row('Both calls official',sncRecTxt(twoOff))}${row('One Sniper alone',sncRecTxt(one))}
    ${tod?row('Today',tod):row('Today','no side has 2 Snipers on it yet')}${back}</div>`;}catch(err){return'';}}
if(typeof window!=='undefined'&&!window.__SNC_WIRED__){window.__SNC_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER3=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=sncLogHtml();}catch(e){}return ER3()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{sncTick().catch(()=>{});},190e3));setInterval(()=>{sncTick().catch(()=>{});},30*60e3);}}

