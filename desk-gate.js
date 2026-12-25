/* machine v3.5.72 · THE CHECKPOINTS (shadow); v3.5.73 adds THE CLOCK, the start-time tally (shadow, at the end).
   Dec 12, Chris: "let's get some new checkpoints that can help ensure better insight and data points we can use to become more effective and
   successful… evaluate how we would've been able to put together 5-10 team parlay winners… and how we should've changed things to make sure
   I'd hit parlays more regularly". 12:13 PM, on the top four from the Situational edge map: "Stage it".

   WHY (18,657 graded character calls, Nov 3 to Dec 11; his 204 tickets, Nov 3 to Dec 7):
   · the characters win 56.5% of calls against the 59.0% their prices need (ROI −4.6%).
   · seven spots lose far more than the rest. Return on a character call, and in brackets with one call per game:
     home dog −18.6% (−17.5%), favorite that power ranks lower −20.3% (−14.4%), team whose rank fell this week −18.9% (−13.8%),
     against a top-10% team −14.1%, opponent off a blowout win −15.3% (−13.1%), team off a blowout loss −14.1% (−15.8%),
     the line moved against the side from open to close −8.1% (−10.7%).
   · two spots win: an underdog that power ranks above the favorite +8.5% (+13.8%), the line moved toward the side +2.9% (+1.7%).
   · on his tickets, red-flag legs won 54.1% against 60.9% needed; clean legs 59.3%. 152 of 203 losing tickets carried a red leg, the one
     winner carried none. 0 of 197 tickets with 6+ legs won. Even 66% legs only hit a 6-leg slip 1 time in 12.

   WHAT, all of it shadow. Nothing here changes a live pick, a record, the official card, a parlay or Draft Night:
   1 · THE RED-FLAG GATE: every character call gets its flags; a call with a red flag is marked "would cut".
   2 · THE LINE CHECK AT LOCK: the side's implied chance from open to the latest number. 2 points against is a red flag, 2 toward a green.
   3 · THE GREEN FLAG: an underdog that power ranks above the favorite is marked "would boost".
   4 · THE SLIP RULES: one leg per game, no same-game pairs, no more than half the legs from one sport, the leg count set by how strong the
       legs are (the most legs whose true hit odds stay at 1 in 12 or better, 2 to 10), and the true hit odds printed on the slip.
       Every day it checks the character parlays against the rules, builds one shadow Checkpoint slip from the clean and boosted calls, and
       grades it from the finals.
   THE LEDGER: backtest (before Dec 12) and forward (from Dec 12) records for cut / keep / boost, so the gate earns its way live on calls it
   could not have seen. THE AUTOPSY: each of his losing tickets, the legs that lost and whether a checkpoint would have flagged them.
   Pure parts (gtImp, gtRole, gtTeamLog, gtFlags, gtVerdict, gtLedger, gtSlipCheck, gtLegCount, gtBuild, gtGradeLeg, gtParseLeg, gtAutopsy)
   take no machine state; the rest reads the machine. */
const GT_KEY='d4.gate',GT_FROM='2026-12-12',GT_MOVE=0.02,GT_POWER=0.05,GT_FALL=0.08,GT_ODDS=12,GT_MIN_LEGS=2,GT_MAX_LEGS=10,GT_SPORT_CAP=0.5;
const GT_BLOW={nba:15,ncaab:15,nhl:3,nfl:17,ncaaf:21,cfb:21,mlb:5};
const GT_RED={homedog:'Home dog',favLower:'Favorite ranks lower',falling:'Rank fell this week',vsTop:'Facing a top-10% team',
  oppBlowW:'Opponent off a blowout win',blowL:'Off a blowout loss',moveAgainst:'Line moved against'};
const GT_GREEN={dogHigher:'Dog ranks higher',moveToward:'Line moved toward'};
let GT_BUSY=false;
/* ---------- pure parts ---------- */
function gtImp(p){p=+p;if(p==null||!isFinite(p)||p===0||(p>-100&&p<100))return null;return p>0?100/(p+100):-p/(-p+100);}
function gtDay(d){return String(d||'').slice(0,10);}
function gtDays(a,b){return Math.round((Date.parse(gtDay(a)+'T12:00:00Z')-Date.parse(gtDay(b)+'T12:00:00Z'))/864e5);}
function gtMkt(m){return m==='moneyline'?'ml':m;}
/* side, role and teams of one call: role is fav/dog for ml and spread, over/under for totals */
function gtRole(x){if(!x||!x.game)return null;const m=gtMkt(x.market);const g=String(x.game).split('@');if(g.length!==2)return null;const[a,h]=g;
  if(m==='total')return{m,role:x.side==='over'||x.side==='under'?x.side:null,team:null,opp:null,a,h};
  if(m!=='ml'&&m!=='spread')return null;const team=x.side==='home'?h:x.side==='away'?a:null,opp=x.side==='home'?a:x.side==='away'?h:null;if(!team)return null;
  let role=null;if(m==='spread'&&x.line!=null&&isFinite(+x.line))role=+x.line<0?'fav':+x.line>0?'dog':(+x.price<0?'fav':'dog');
  else if(x.price!=null&&isFinite(+x.price))role=+x.price<0?'fav':'dog';return{m,role,team,opp,a,h,home:x.side==='home'};}
/* every team's games from the finals, oldest first: {d, me, op, home, opp} */
function gtTeamLog(finals,ab){const L=new Map(),A=ab||((sp,t)=>String(t||'').toUpperCase());
  Object.entries(finals||{}).forEach(([k,v])=>{if(!v||v.a==null||v.h==null)return;const sp=v.sport||k.split(':')[0];const g=(k.split(':')[1]||'').split('@');if(g.length!==2)return;
    const a=A(sp,g[0]),h=A(sp,g[1]),d=gtDay(v.d||v.st);if(!d)return;const put=(t,o)=>{const kk=sp+'|'+t;if(!L.has(kk))L.set(kk,[]);L.get(kk).push(o);};
    put(a,{d,me:+v.a,op:+v.h,home:false,opp:h});put(h,{d,me:+v.h,op:+v.a,home:true,opp:a});});
  L.forEach(arr=>arr.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0));return L;}
function gtPrev(log,sp,t,d){const arr=log.get(sp+'|'+t);if(!arr)return null;let r=null;for(const x of arr){if(x.d<d)r=x;else break;}return r;}
/* ranks on or before d, and the latest ranks at least 6 days older (for "fell this week") */
function gtRanks(hist,sp,d){const S=hist&&hist[sp];if(!S)return null;const ds=Object.keys(S).filter(x=>x<=d).sort();if(!ds.length)return null;const now=ds[ds.length-1];
  const old=ds.filter(x=>gtDays(d,x)>=6);return{R:S[now],O:old.length?S[old[old.length-1]]:null};}
/* the line check: change in the side's implied chance, open to latest. Spreads and totals move by the number when both lines are known */
function gtMove(x,closes,r){const C=closes&&closes[gtDay(x.date)];const e=C&&C[x.sp+'|'+x.game];const m=r.m;const s=e&&e[m]&&e[m][x.side];if(!s)return null;
  const o=s.open!=null?s.open:x.price,c=s.close;if(o==null||c==null)return null;
  if(m!=='ml'&&s.ol!=null&&s.cl!=null&&isFinite(+s.ol)&&isFinite(+s.cl)&&+s.ol!==+s.cl)return m==='spread'?(+s.cl-+s.ol)*-0.03:(+s.cl-+s.ol)*(x.side==='over'?0.03:-0.03);
  const a=gtImp(o),b=gtImp(c);return a==null||b==null?null:b-a;}
/* flags for one call. ctx: {log, hist, closes, ab} */
function gtFlags(x,ctx){const out={red:[],green:[],mv:null};const r=gtRole(x);if(!r)return out;const d=gtDay(x.date),sp=x.sp,ab=ctx.ab||((s,t)=>String(t||'').toUpperCase());
  if(r.m!=='total'&&r.team){const t=ab(sp,r.team),o=ab(sp,r.opp);
    if(r.home&&r.role==='dog')out.red.push('homedog');
    const K=gtRanks(ctx.hist,sp,d);if(K&&K.R&&K.R[t]!=null&&K.R[o]!=null){const n=Object.keys(K.R).length,gap=(K.R[o]-K.R[t])/n;
      if(r.role==='fav'&&gap<-GT_POWER)out.red.push('favLower');if(r.role==='dog'&&gap>GT_POWER)out.green.push('dogHigher');
      if(K.R[o]<=Math.max(5,Math.floor(n/10)))out.red.push('vsTop');if(K.O&&K.O[t]!=null&&(K.O[t]-K.R[t])/n<=-GT_FALL)out.red.push('falling');}
    const B=GT_BLOW[sp];if(B&&ctx.log){const L=gtPrev(ctx.log,sp,t,d);if(L&&L.me-L.op<=-B)out.red.push('blowL');const O=gtPrev(ctx.log,sp,o,d);if(O&&O.me-O.op>=B)out.red.push('oppBlowW');}}
  const mv=gtMove(x,ctx.closes,r);if(mv!=null){out.mv=+mv.toFixed(4);if(mv<=-GT_MOVE)out.red.push('moveAgainst');else if(mv>=GT_MOVE)out.green.push('moveToward');}
  return out;}
function gtVerdict(F){return F&&F.red.length?'cut':F&&F.green.length?'boost':'keep';}
/* records by verdict and by flag: all calls and one per game-side, split backtest / forward at GT_FROM */
function gtLedger(V,ctx,o){o=o||{};const from=o.from||GT_FROM,isChar=o.isChar||(()=>true);const mk=()=>({n:0,w:0,need:0,u:0});
  const blank=()=>({all:{cut:mk(),keep:mk(),boost:mk()},one:{cut:mk(),keep:mk(),boost:mk()},flags:{}});const L={back:blank(),fwd:blank(),n:0};const seen={back:new Set(),fwd:new Set()};
  const add=(a,x,ip)=>{a.n++;if(x.hit)a.w++;a.need+=ip;a.u+=+x.units||0;};
  for(const x of V||[]){if(!x||!x.graded||x.push||x.hit==null||x.price==null||!isChar(x.voice))continue;const ip=gtImp(x.price);if(ip==null)continue;const r=gtRole(x);if(!r)continue;
    const F=gtFlags(x,ctx),v=gtVerdict(F),side=gtDay(x.date)<from?'back':'fwd',B=L[side];L.n++;add(B.all[v],x,ip);
    const k=x.sp+'|'+x.game+'|'+gtDay(x.date)+'|'+r.m+'|'+x.side;if(!seen[side].has(k)){seen[side].add(k);add(B.one[v],x,ip);}
    F.red.concat(F.green).forEach(f=>{if(!B.flags[f])B.flags[f]=mk();add(B.flags[f],x,ip);});}
  return L;}
/* the slip rules: what breaks them, the true hit odds, the leg count the legs can carry */
function gtLegP(l){const c=+l.p;if(isFinite(c)&&c>0.3&&c<0.99)return c;return gtImp(l.price);}
function gtLegCount(ps){const q=(ps||[]).filter(p=>p!=null&&p>0&&p<1);if(!q.length)return 0;const avg=q.reduce((s,p)=>s+p,0)/q.length;let k=GT_MIN_LEGS;
  for(let i=GT_MIN_LEGS;i<=GT_MAX_LEGS;i++){if(Math.pow(avg,i)>=1/GT_ODDS)k=i;else break;}return Math.pow(avg,GT_MIN_LEGS)>=1/GT_ODDS?k:0;}
function gtSlipCheck(legs){const L=(legs||[]).filter(Boolean),n=L.length,games=new Map(),sports={};const why=[];
  L.forEach(l=>{const g=(l.sp||'')+'|'+(l.game||l.g||'');games.set(g,(games.get(g)||0)+1);sports[l.sp]=(sports[l.sp]||0)+1;});
  const dup=[...games.values()].filter(c=>c>1).length;if(dup)why.push(`${dup} game${dup>1?'s':''} with two legs`);
  const top=Object.entries(sports).sort((a,b)=>b[1]-a[1])[0];if(top&&n>=4&&top[1]>Math.ceil(n*GT_SPORT_CAP))why.push(`${top[1]} of ${n} legs from ${String(top[0]).toUpperCase()}`);
  const ps=L.map(gtLegP),hit=ps.every(p=>p!=null)?ps.reduce((s,p)=>s*p,1):null,best=gtLegCount(ps);
  if(best&&n>best)why.push(`${n} legs where these can carry ${best}`);if(hit!=null&&hit<1/GT_ODDS&&!(best&&n>best))why.push(`true odds 1 in ${Math.round(1/hit)}`);
  return{n,ok:!why.length,why,hit,oneIn:hit?Math.round(1/hit):null,best};}
/* the shadow Checkpoint slip: boosted calls first, then the strongest clean ones, one per game, sport cap, leg count by strength */
function gtBuild(cands){const C=(cands||[]).filter(c=>c&&gtLegP(c)!=null).sort((a,b)=>(b.v==='boost')-(a.v==='boost')||gtLegP(b)-gtLegP(a));
  const pick=k=>{const out=[],g=new Set(),sp={};for(const c of C){if(out.length>=k)break;const gk=c.sp+'|'+c.game;if(g.has(gk))continue;if(k>=4&&(sp[c.sp]||0)+1>Math.ceil(k*GT_SPORT_CAP))continue;
      g.add(gk);sp[c.sp]=(sp[c.sp]||0)+1;out.push(c);}return out;};
  let k=GT_MAX_LEGS,legs=pick(k);while(k>=GT_MIN_LEGS){const best=gtLegCount(legs.map(gtLegP));if(best&&best>=legs.length)break;k=Math.max(GT_MIN_LEGS-1,Math.min(k-1,best||k-1));legs=pick(k);}
  if(legs.length<GT_MIN_LEGS)return null;const hit=legs.reduce((s,l)=>s*gtLegP(l),1);return{legs,hit,oneIn:Math.round(1/hit)};}
/* a leg graded from the finals: true / false / 'push' / null (not final) */
function gtGradeLeg(l,finals){const f=finals&&finals[l.sp+':'+l.game];if(!f||f.a==null||f.h==null)return null;const a=+f.a,h=+f.h,m=gtMkt(l.market||l.m);
  if(m==='total'){const t=a+h,ln=+l.line;if(!isFinite(ln))return null;return t===ln?'push':l.side==='over'?t>ln:t<ln;}
  const me=l.side==='home'?h-a:a-h;if(m==='ml')return me===0?'push':me>0;if(m==='spread'){const ln=+l.line;if(!isFinite(ln))return null;const s=me+ln;return s===0?'push':s>0;}return null;}
/* one leg of his ticket ("BOS -3.5", "BOS ML", "Over 220.5") into a call-shaped object */
function gtParseLeg(l,d){if(!l||!l.g||!l.pk)return null;const pk=String(l.pk).trim(),g=String(l.g).split('@');if(g.length!==2)return null;const[a,h]=g;const base={sp:l.sp,game:l.g,date:gtDay(l.gd||d),price:l.pr};
  if(/^(over|under)\b/i.test(pk)){const ln=parseFloat(pk.split(/\s+/).pop());return isFinite(ln)?Object.assign(base,{market:'total',side:/^over/i.test(pk)?'over':'under',line:ln}):null;}
  const t=pk.split(/\s+/)[0].toUpperCase(),side=t===String(h).toUpperCase()?'home':t===String(a).toUpperCase()?'away':null;if(!side)return null;
  if(/\bML\b/i.test(pk))return Object.assign(base,{market:'ml',side,line:null});const ln=parseFloat(pk.split(/\s+/).pop());return isFinite(ln)?Object.assign(base,{market:'spread',side,line:ln}):null;}
/* his losing tickets: the legs that lost, and the flags a checkpoint would have shown on them */
function gtAutopsy(T,ctx,o){o=o||{};const S={lost:0,lostRed:0,won:0,wonRed:0,oneOff:0,oneOffRed:0,big:0,bigWon:0,breaks:0,recent:[]};
  const rows=(Array.isArray(T)?T:Object.values(T||{})).filter(t=>t&&(o.all||t.src==='mine')&&Array.isArray(t.legs)).sort((a,b)=>gtDay(a.d)<gtDay(b.d)?-1:1);
  for(const t of rows){const legs=t.legs.map(l=>{const x=gtParseLeg(l,t.d);const F=x?gtFlags(x,ctx):{red:[],green:[]};return{l,x,F};});
    const red=legs.some(z=>z.F.red.length),lost=legs.filter(z=>z.l.h==='L');if(legs.length>=6){S.big++;if(t.won)S.bigWon++;}
    const chk=gtSlipCheck(legs.filter(z=>z.x).map(z=>Object.assign({p:null},z.x)));if(!chk.ok)S.breaks++;
    if(t.won){S.won++;if(red)S.wonRed++;continue;}S.lost++;if(red)S.lostRed++;
    if(lost.length===1){S.oneOff++;if(lost[0].F.red.length)S.oneOffRed++;}
    S.recent.push({d:gtDay(t.d),n:legs.length,lost:lost.length,killers:lost.filter(z=>z.F.red.length).map(z=>({pk:z.l.pk,g:z.l.g,flags:z.F.red})).slice(0,3),rules:chk.why.slice(0,2)});}
  S.recent=S.recent.slice(-8).reverse();return S;}
/* ---------- machine side ---------- */
function gtRead(k,dflt){try{return(typeof roGet==='function'?roGet(k,dflt,60e3):get(k,dflt))||dflt;}catch(e){return dflt;}}
function gtState(){return gtRead(GT_KEY,null);}
function gtAb(){return(sp,x)=>{try{return typeof pwrAbbr==='function'?pwrAbbr(sp,x):String(x||'').toUpperCase();}catch(e){return String(x||'').toUpperCase();}};}
const GT_CTX={at:0,c:null};
function gtCtx(){if(GT_CTX.c&&Date.now()-GT_CTX.at<10*60e3)return GT_CTX.c;const ab=gtAb(),finals=gtRead('d4.allfinals',{});
  const c={ab,finals,log:gtTeamLog(finals,ab),hist:gtRead(typeof PWR_HIST_KEY!=='undefined'?PWR_HIST_KEY:'d4.pwrhist',{}),closes:gtRead('d4.closes',{}),startOf:gtBoardStart};GT_CTX.c=c;GT_CTX.at=Date.now();return c;}
/* v3.5.112 · a call's start from the live board: its game on today's board, within a day of the call's date */
function gtBoardStart(x){try{if(typeof sportGames!=='function'||!x||!x.game)return null;const G=sportGames(x.sp)||[];
    const g=G.find(g=>g&&g.away&&g.home&&g.away.abbr+'@'+g.home.abbr===x.game);const st=g&&(g.start||g.date);if(!st||!/T\d/.test(String(st)))return null;
    const d=typeof tdDay==='function'?tdDay(st):String(st).slice(0,10);return Math.abs(gtDays(d,x.date))<=1?String(st):null;}catch(e){return null;}}
function gtIsChar(v){try{return!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid);}catch(e){return false;}}
/* for any other part of the machine that wants to show a call's flags; never used to gate */
function gtFlagsFor(x){try{const F=gtFlags(x,gtCtx());return{red:F.red.map(f=>GT_RED[f]),green:F.green.map(f=>GT_GREEN[f]),verdict:gtVerdict(F),mv:F.mv};}catch(e){return null;}}
function gtStep(S0,d,ctx,V,CP,T){const S={d,at:Date.now(),from:GT_FROM,ver:'3.5.73',slips:Object.assign({},S0&&S0.slips||{})};
  S.ledger=gtLedger(V,ctx,{isChar:gtIsChar});
  /* today's character calls through the gate */
  const day=V.filter(x=>x&&gtDay(x.date)===d&&gtIsChar(x.voice)&&gtRole(x)),T0={n:0,cut:0,keep:0,boost:0,flags:{}},cands=new Map();
  day.forEach(x=>{const F=gtFlags(x,ctx),v=gtVerdict(F),r=gtRole(x);T0.n++;T0[v]++;F.red.concat(F.green).forEach(f=>{T0.flags[f]=(T0.flags[f]||0)+1;});
    if(v==='cut')return;const k=x.sp+'|'+x.game+'|'+r.m+'|'+x.side;const p=x.cf!=null&&isFinite(+x.cf)?+x.cf:null;const o=cands.get(k);
    if(!o)cands.set(k,{sp:x.sp,game:x.game,market:r.m,side:x.side,line:x.line,price:x.price,p,v,by:[x.voice],flags:F.green});else{o.by.push(x.voice);if(p!=null&&(o.p==null||p>o.p))o.p=p;}});
  S.today=T0;
  /* the shadow Checkpoint slip: built once a day, graded from the finals */
  if(!S.slips[d]){const b=gtBuild([...cands.values()].filter(c=>c.by.length>=2||c.v==='boost'));if(b)S.slips[d]={legs:b.legs.map(l=>({sp:l.sp,game:l.game,market:l.market,side:l.side,line:l.line,price:l.price,p:l.p,v:l.v,by:l.by.length})),oneIn:b.oneIn};}
  Object.values(S.slips).forEach(s=>{if(s.done)return;let all=true,won=true;s.legs.forEach(l=>{if(l.hit==null||l.hit===undefined){const g=gtGradeLeg(l,ctx.finals);if(g!=null)l.hit=g;}
    if(l.hit==null)all=false;else if(l.hit===false)won=false;});if(all){s.done=true;s.won=won;}});
  const ks=Object.keys(S.slips).sort();ks.slice(0,Math.max(0,ks.length-30)).forEach(k=>delete S.slips[k]);
  /* the character parlays against the slip rules */
  const P=(CP&&CP[d]&&CP[d].by)||{};S.parlays=Object.values(P).map(o=>{const c=gtSlipCheck((o.legs||[]).map(l=>({sp:l.sp,game:l.game,p:l.p,price:l.price})));
    const red=(o.legs||[]).filter(l=>{const x={sp:l.sp,game:l.game,date:l.gd||d,market:l.m,side:l.sd,line:l.line,price:l.price};return gtFlags(x,ctx).red.length;}).length;
    return{voice:o.voice,n:c.n,oneIn:c.oneIn,ok:c.ok&&!red,why:c.why.concat(red?[`${red} red-flag leg${red>1?'s':''}`]:[])};});
  S.autopsy=gtAutopsy(T,ctx);
  /* v3.5.73 · the start-time tally (shadow) */
  try{S.clock=gtClockStep(S0&&S0.clock,d,ctx,V);}catch(e){S.clock=S0&&S0.clock||null;}return S;}
async function gtTick(force){if(GT_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(GT_KEY,null);if(!force&&S0&&S0.d===d&&Date.now()-(S0.at||0)<6*3600e3)return S0;GT_BUSY=true;
  try{const idle=async()=>{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}};await idle();GT_CTX.c=null;const ctx=gtCtx();await idle();
    const V=gtRead(typeof VOICES_KEY!=='undefined'?VOICES_KEY:'d4.voices',[]);const S=gtStep(S0,d,ctx,V,gtRead('d4.charparlays',{}),gtRead('d4.settled',{}));await idle();set(GT_KEY,S);
    try{if(typeof healLog==='function')healLog('Checkpoints',`${S.today.n} calls checked today: ${S.today.cut} would cut, ${S.today.boost} would boost (shadow)`);}catch(e){}
    return S;}catch(e){console.warn('checkpoints',e);return null;}finally{GT_BUSY=false;}}
/* ---------- the Command Deck panel ---------- */
function gtRec(a){if(!a||!a.n)return'no calls yet';const roi=a.u/a.n*100;return`${a.w}-${a.n-a.w} · won ${(a.w/a.n*100).toFixed(1)}% vs ${(a.need/a.n*100).toFixed(1)}% needed · ${roi>=0?'+':''}${roi.toFixed(1)}% a call`;}
function checkpointsLogHtml(){try{const S=gtState();const e=typeof txtEsc==='function'?txtEsc:String;const nm=v=>{try{return charName(v);}catch(x){return v;}};
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    if(!S)return`<div class="tkt" id="checkpointsLog" style="border-left:3px solid var(--gold)"><h3 style="margin:0 0 4px">🚦 Checkpoints <span style="color:var(--mute);font-size:11px">(shadow)</span></h3><div class="sub" style="font-size:10.5px">The first check runs the next time the Desk sits idle.</div></div>`;
    const L=S.ledger||{},B=L.back||{},F=L.fwd||{},T=S.today||{},A=S.autopsy||{};const sd=S.slips&&S.slips[S.d];
    const legTxt=l=>`${String(l.sp).toUpperCase()} ${e(l.game)} ${l.market==='total'?e(l.side)+' '+e(l.line):(l.side==='home'?e(String(l.game).split('@')[1]):e(String(l.game).split('@')[0]))+(l.market==='spread'?' '+e(l.line):' ML')}${l.v==='boost'?' 🟢':''}${l.hit===true?' ✓':l.hit===false?' ✗':''}`;
    const done=Object.values(S.slips||{}).filter(s=>s.done),wonN=done.filter(s=>s.won).length;
    return`<div class="tkt" id="checkpointsLog" style="border-left:3px solid var(--gold)"><h3 style="margin:0 0 4px">🚦 Checkpoints <span style="color:var(--mute);font-size:11px">(shadow)</span></h3>
    <div class="sub" style="font-size:10.5px">Last check ${e(S.d)}. Nothing here changes a live pick or a record. The gate earns its way live on calls dated from ${e(S.from)}.</div>
    ${row('Today',`${T.n||0} character calls · ${T.cut||0} would cut · ${T.boost||0} would boost · ${T.keep||0} clean`)}
    ${row('Would cut, forward',gtRec(F.all&&F.all.cut))}${row('Clean, forward',gtRec(F.all&&F.all.keep))}${row('Would boost, forward',gtRec(F.all&&F.all.boost))}
    ${row('Backtest',`cut ${gtRec(B.all&&B.all.cut)}<br>clean ${gtRec(B.all&&B.all.keep)}<br>boost ${gtRec(B.all&&B.all.boost)}`)}
    ${sd?row('Checkpoint slip',`${sd.legs.length} legs · true odds 1 in ${sd.oneIn}${sd.done?(sd.won?' · <span style="color:var(--win)">won</span>':' · lost'):''}<div style="color:var(--mute);font-size:9.5px">${sd.legs.map(legTxt).join('<br>')}</div>`):''}
    ${done.length?row('Checkpoint slips',`${wonN} of ${done.length} won`):''}
    ${(S.parlays||[]).length?row('Character parlays vs the slip rules',(S.parlays||[]).map(p=>`${e(nm(p.voice))}: ${p.ok?'passes':e(p.why.join('; '))}${p.oneIn?` (1 in ${p.oneIn})`:''}`).join('<br>')):''}
    ${A.lost!=null?row('Your tickets',`${A.lostRed} of ${A.lost} losing tickets had a red-flag leg · ${A.oneOffRed} of ${A.oneOff} one-leg-off losses died on one · ${A.bigWon} of ${A.big} tickets with 6+ legs won
      ${(A.recent||[]).slice(0,3).map(t=>`<div style="color:var(--mute);font-size:9.5px">${e(t.d)} · ${t.n} legs, ${t.lost} lost${t.killers.length?' · flagged: '+t.killers.map(k=>e(k.pk)+' ('+k.flags.map(f=>GT_RED[f]).join(', ')+')').join('; '):''}</div>`).join('')}`):''}
    ${clockLogHtml(S)}
    </div>`;}catch(e){return'';}}
/* ---------- THE CLOCK (shadow) · machine v3.5.73 ----------
   Dec 12, 8:22 PM, Chris: "maybe a scan on how times of games effect over unders totals with certain teams and even the sides too if there's
   data that makes it make sense". The scan (1,701 games with closing lines, Nov 2 to Dec 12; 19,836 character calls with a start time):
   no time slot, team-by-time or side-by-time split beat chance against the closing line, and the character gaps by time were no bigger than
   shuffled start times give. The one stand-out is the characters' own NBA totals at night: overs 198-238 (−58.9 units), unders 142-126
   (about break-even). Dec 13, on "Should I add a shadow tally of the characters' record by game start time?": "Add the tally".
   WHAT, all shadow, nothing changes a pick: every graded character call gets its start slot (Central time) from the finals, and the tally
   keeps a backtest (before Dec 13) and a forward record (from Dec 13) per sport · market · side · slot, for all calls and for official calls
   (whatever isOfficial says, so a cap of 3 official picks a day flows straight in). A lane is judged only on its forward record: under 100
   games it is "watching"; at 100+ games it "holds up" only past 2.5 standard errors from what its prices needed (many lanes are tested at
   once), otherwise "chance". Slots are cached per game, so the record does not shrink when the finals keep only a matchup's latest meeting. */
const GT_CLOCK_FROM='2026-12-13',GT_CLOCK_GAMES=100,GT_CLOCK_Z=2.5,GT_CLOCK_KEEP=150;
const GT_SLOTS={early:'before 2 PM CT',aft:'2 to 6 PM CT',prime:'6 to 8:30 PM CT',late:'8:30 PM CT on'};
const GT_ROLE_TXT={over:'overs',under:'unders',fav:'favorites',dog:'underdogs'};
const GT_MKT_TXT={total:'totals',ml:'moneyline',spread:'spread'};
/* the lanes the scan pointed at: shown first, judged like the rest */
const GT_WATCH=[{k:'nba|total|over|prime',why:'backtest 198-238, −58.9 units'},{k:'nba|total|under|prime',why:'backtest 142-126, about even'},
  {k:'nba|total|over|late',why:'backtest 38-51, −16.2 units'},{k:'nba|total|under|aft',why:'backtest 8-37, −29.8 units'}];
let GT_TZF=null;
function gtCTHour(iso){const t=Date.parse(iso);if(!isFinite(t))return null;
  try{if(!GT_TZF&&typeof Intl!=='undefined')GT_TZF=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'numeric',hourCycle:'h23'});
    if(GT_TZF){const P=GT_TZF.formatToParts(new Date(t));const h=+(P.find(p=>p.type==='hour')||{}).value,m=+(P.find(p=>p.type==='minute')||{}).value;if(isFinite(h))return(h%24)+(m||0)/60;}}catch(e){}
  const d=new Date(t-6*3600e3);return d.getUTCHours()+d.getUTCMinutes()/60;}
function gtSlot(iso){const h=gtCTHour(iso);if(h==null)return null;return h<14?'early':h<18?'aft':h<20.5?'prime':'late';}
/* the start of a call's game: the final of that matchup within a day of the call, else the call's own start, else the board's */
function gtStartFor(x,ctx){const f=ctx&&ctx.finals&&ctx.finals[x.sp+':'+x.game];
  if(f&&f.st&&Math.abs(gtDays(f.d||String(f.st).slice(0,10),x.date))<=1)return f.st;if(x.start)return x.start;
  if(ctx&&typeof ctx.startOf==='function'){try{return ctx.startOf(x)||null;}catch(e){}}return null;}
function gtLaneKey(x,slot){const r=gtRole(x);if(!r||!r.role||!slot)return null;return x.sp+'|'+r.m+'|'+r.role+'|'+slot;}
function gtLaneTxt(k){const[sp,m,role,slot]=String(k).split('|');return`${String(sp).toUpperCase()} ${GT_MKT_TXT[m]||m} ${GT_ROLE_TXT[role]||role}, ${GT_SLOTS[slot]||slot}`;}
/* pure: the tally. cache maps "sp|game|day" to a slot and is returned grown, never shrunk except by age */
function gtClock(V,ctx,o){o=o||{};const from=o.from||GT_CLOCK_FROM,isChar=o.isChar||(()=>true),isOff=o.isOfficial||null,cache=Object.assign({},o.cache||{});
  const mk=()=>({n:0,w:0,need:0,vr:0,u:0,g:0});const T={back:{all:{},off:{}},fwd:{all:{},off:{}},chars:{back:{},fwd:{}},n:0,noStart:0};const seen=new Set();
  const add=(B,k,x,ip,gk)=>{const a=B[k]||(B[k]=mk());a.n++;if(x.hit)a.w++;a.need+=ip;a.vr+=ip*(1-ip);a.u+=+x.units||0;if(!seen.has(k+'|'+gk+'|'+B.__id)){seen.add(k+'|'+gk+'|'+B.__id);a.g++;}};
  ['back','fwd'].forEach(s=>{T[s].all.__id=s+'a';T[s].off.__id=s+'o';T.chars[s].__id=s+'c';});
  /* v3.5.112 · Dec 24 audit: a call's start came only from its matchup's final, and 403 graded calls had none (college hoops finals
     never stored, rematches that wrote over an older final). A call still waiting on its game now takes the start from the live
     board and its slot goes in the cache, so the slot is on file when the call grades. */
  if(ctx&&typeof ctx.startOf==='function')for(const x of V||[]){if(!x||x.graded||!isChar(x.voice))continue;const gk=x.sp+'|'+x.game+'|'+gtDay(x.date);if(cache[gk])continue;
    let st=null;try{st=ctx.startOf(x);}catch(e){}const sl=st?gtSlot(st):null;if(sl)cache[gk]=sl;}
  for(const x of V||[]){if(!x||!x.graded||x.push||x.hit==null||x.price==null||!isChar(x.voice))continue;const ip=gtImp(x.price);if(ip==null)continue;
    const gk=x.sp+'|'+x.game+'|'+gtDay(x.date);let slot=cache[gk];if(!slot){slot=gtSlot(gtStartFor(x,ctx));if(slot)cache[gk]=slot;}
    if(!slot){T.noStart++;continue;}const k=gtLaneKey(x,slot);if(!k)continue;const side=gtDay(x.date)<from?'back':'fwd';T.n++;
    add(T[side].all,k,x,ip,gk);let off=false;if(isOff){try{off=!!isOff(x);}catch(e){}}if(off)add(T[side].off,k,x,ip,gk);add(T.chars[side],x.voice+'~'+k,x,ip,gk);}
  ['back','fwd'].forEach(s=>{delete T[s].all.__id;delete T[s].off.__id;delete T.chars[s].__id;});
  if(o.today){const cut=new Date(Date.parse(o.today+'T12:00:00Z')-GT_CLOCK_KEEP*864e5).toISOString().slice(0,10);Object.keys(cache).forEach(gk=>{if(gk.slice(-10)<cut)delete cache[gk];});}
  T.cache=cache;return T;}
/* pure: a lane's verdict on its forward record */
function gtJudge(a){if(!a||!a.n)return{v:'watching',z:null};const z=a.vr>0?(a.w-a.need)/Math.sqrt(a.vr):0;
  if(a.g<GT_CLOCK_GAMES)return{v:'watching',z};return{v:Math.abs(z)>=GT_CLOCK_Z?(z>0?'holds up, wins':'holds up, loses'):'chance',z};}
/* pure: today's calls by lane, with each lane's backtest */
function gtClockToday(V,d,ctx,T,o){o=o||{};const isChar=o.isChar||(()=>true),cache=(T&&T.cache)||{};const out={};
  for(const x of V||[]){if(!x||gtDay(x.date)!==d||!isChar(x.voice))continue;const gk=x.sp+'|'+x.game+'|'+d;const slot=cache[gk]||gtSlot(gtStartFor(x,ctx));const k=gtLaneKey(x,slot);if(!k)continue;
    (out[k]||(out[k]={n:0,by:new Set()})).n++;out[k].by.add(x.voice);}
  return Object.entries(out).map(([k,v])=>({k,n:v.n,chars:v.by.size,back:T&&T.back.all[k]||null})).sort((a,b)=>b.n-a.n);}
function gtClockStep(C0,d,ctx,V){const T=gtClock(V,ctx,{isChar:gtIsChar,isOfficial:(typeof isOfficial)==='function'?isOfficial:null,cache:C0&&C0.cache,today:d});
  T.today=gtClockToday(V,d,ctx,T,{isChar:gtIsChar});T.d=d;T.from=GT_CLOCK_FROM;return T;}
function gtRoi(a){return a&&a.n?a.u/a.n*100:null;}
function gtClockRec(a){if(!a||!a.n)return'no calls yet';const r=gtRoi(a);return`${a.w}-${a.n-a.w} in ${a.g} game${a.g===1?'':'s'} · ${r>=0?'+':''}${r.toFixed(1)}% a call`;}
function clockLogHtml(S){try{const C=S&&S.clock;const e=typeof txtEsc==='function'?txtEsc:String;const nm=v=>{try{return charName(v);}catch(x){return v;}};
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    if(!C)return row('🕰 Start-time tally','The first tally runs with the next check.');
    const F=C.fwd.all,FO=C.fwd.off,B=C.back.all;const vtag=j=>j.v==='watching'?'watching':j.v==='chance'?'chance so far':`<span style="color:${j.v.includes('wins')?'var(--win)':'var(--loss,#c0392b)'}">${j.v}</span>`;
    const watch=GT_WATCH.map(w=>{const a=F[w.k],j=gtJudge(a);return`${e(gtLaneTxt(w.k))}: ${gtClockRec(a)} · ${vtag(j)}${a&&a.g<GT_CLOCK_GAMES?` (${a.g}/${GT_CLOCK_GAMES} games)`:''}<div style="color:var(--mute);font-size:9.5px">${e(w.why)}${FO[w.k]?' · official calls '+gtClockRec(FO[w.k]):''}</div>`;}).join('');
    const other=Object.entries(F).filter(([k,a])=>!GT_WATCH.some(w=>w.k===k)&&a.n>=10).sort((x,y)=>Math.abs(gtJudge(y[1]).z||0)-Math.abs(gtJudge(x[1]).z||0)).slice(0,5)
      .map(([k,a])=>`${e(gtLaneTxt(k))}: ${gtClockRec(a)} · ${vtag(gtJudge(a))}`).join('<br>');
    const tod=(C.today||[]).slice(0,5).map(t=>{const r=gtRoi(t.back);return`${t.n} call${t.n===1?'':'s'} in ${e(gtLaneTxt(t.k))}${r!=null&&t.back.n>=30?` · backtest ${r>=0?'+':''}${r.toFixed(1)}% a call`:''}`;}).join('<br>');
    const ch=Object.entries(C.chars.back).filter(([k,a])=>a.n>=30).map(([k,a])=>({k,a,r:gtRoi(a)})).sort((x,y)=>Math.abs(y.r)-Math.abs(x.r)).slice(0,3)
      .map(o=>{const[v,lk]=o.k.split('~');const f=C.chars.fwd[o.k];return`${e(nm(v))} · ${e(gtLaneTxt(lk))}: backtest ${gtClockRec(o.a)}${f?' · forward '+gtClockRec(f):''}`;}).join('<br>');
    return row('🕰 Start-time tally',`Forward record from ${e(C.from)}, Central time. A lane is judged at ${GT_CLOCK_GAMES} games; until then nothing here is an edge.${C.noStart?` ${C.noStart} graded calls had no start time.`:''}`)
      +row('Lanes to watch',watch)+(other?row('Other forward lanes, furthest from their prices',other):'')+(tod?row('Today by start time',tod):'')
      +(ch?row('Biggest character gaps by start time (backtest, not proof)',ch):'');}catch(err){return'';}}
if(typeof window!=='undefined'&&!window.__GT_WIRED__){window.__GT_WIRED__=1;
  /* shadow only: the panel and the daily check. No live gate is wired here on purpose. */
  if(typeof engineRoomHtml==='function'){const ER2=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=checkpointsLogHtml();}catch(e){}return ER2()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{gtTick().catch(()=>{});},170e3));setInterval(()=>{gtTick().catch(()=>{});},60*60e3);}}
