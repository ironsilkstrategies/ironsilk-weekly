/* ═══════════════════════════════════════════════════════════════════════════
   v3.6.1 · Nov 30, Chris: "Build Ticket Forge". THE TICKET FORGE, inside the Morning Command Deck.
   Three ready tickets from today's board, across every sport, with the guards already run:
     · THE POOL. Every row on the deck's official board (deckBoardFrom: isOfficial, so the 70/65 floor,
       priced, today) plus the characters' player props at 70%+ (desk-sgp.js sgpLegs: calibrated, 4+
       characters behind it). Nothing new decides what a good pick is; the Forge only arranges them.
     · THE GUARDS, run before a ticket shows:
         split call   both sides of a game/market official → held off every ticket
         started      the game is under way → held
         no line      a prop with no book price → held (no line, no pick)
         exposure     the game already rides on open tickets so one more makes 3 (CONCENTRATION_WARN_AT)
         correlation  one leg per game on a ticket (the same-game rule legalToAdd enforces outside SGP)
         spread       no game on two of today's tickets while the pool allows it; when it's short, a game
                      may sit on two, never three, and the checks row says so
       Every held leg is listed with its reason under the tickets.
     · THE TICKETS. Safe: the 2 most confident legs. Balanced: 4 legs, confidence × payout.
       Swing: 6 legs, the biggest prices on the board. Each needs its minimum (2 / 3 / 4) on different
       games or it says what's missing instead of padding.
     · 📋 Copy legs: the legs in game-time order, with prices, ready for the book. 🔒 Track it: files the ticket
       on My Tickets (no stake; set it there), like the Banker's locks.
   Hit chance multiplies the legs' confidence as if the legs are independent. Payout is the product of the prices.
   The pure parts (forgePool, forgeTickets, forgeChecks, forgeCopyText) take plain data so Node can test them.
   ═══════════════════════════════════════════════════════════════════════════ */

const FORGE_TIERS={safe:{lab:'Safe',n:2,min:2,how:'the two most confident legs'},
  bal:{lab:'Balanced',n:4,min:3,how:'confidence times payout'},
  swing:{lab:'Swing',n:6,min:4,how:'the biggest prices on the board'}};
const FORGE_KEYS=['safe','bal','swing'];
const FORGE_EXPO_AT=3,FORGE_PROP_MIN=0.70;
const FORGE_TRACK='d4.forgetracked',FORGE_TAB='d4.forgetab';
const FORGE_LAB={mlb:'MLB',nfl:'NFL',ncaaf:'CFB',nhl:'NHL',nba:'NBA',ncaab:'CBB'};
const fgEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fgSgn=x=>x==null||!isFinite(+x)?'':(+x>0?'+':'')+(+x);
/* American price → decimal; null when it isn't a real price (−100 to +100 aren't) */
function fgDec(p){if(p==null||p==='')return null;const n=+p;if(!isFinite(n)||Math.abs(n)<100)return null;return n>0?1+n/100:1+100/Math.abs(n);}
function fgAm(dec){if(!(dec>1))return null;return dec>=2?Math.round((dec-1)*100):-Math.round(100/(dec-1));}

/* ── pure: the pool and what was held out ──
   o.board   deckBoardFrom rows · o.props sgpLegs prop legs {sp,game,player,k,thr,p,dk|price,by,pick}
   o.started (sp,game)→bool · o.open {game: open tickets on it} · o.startOf (sp,game)→ISO or null */
function forgePool(o){const pool=[],held=[];const started=o.started||(()=>false),open=o.open||{},startOf=o.startOf||(()=>null);
  const hold=(l,why,k)=>held.push({sp:l.sp,game:l.game,pick:l.pick,price:l.price,cf:l.cf,why,k});
  const take=l=>{if(started(l.sp,l.game))return hold(l,'Game has started','started');
    const n=+open[l.game]||0;if(n+1>=FORGE_EXPO_AT)return hold(l,`Already on ${n} open ticket${n===1?'':'s'}; one more puts ${n+1} on one game`,'exposure');
    pool.push({...l,start:startOf(l.sp,l.game)||null});};
  (o.board||[]).forEach(r=>{const l={id:[r.sp,r.game,r.mk,r.side].join('|'),sp:r.sp,game:r.game,mk:r.mk,side:r.side,pick:r.pick,price:r.price,dec:fgDec(r.price),cf:+r.cf||0,tier:r.tier,who:r.who||[],line:r.line};
    if(r.tier==='conflict')return hold(l,'Split call: both sides are official, so neither goes on a ticket','split');
    if(l.dec==null)return hold(l,'No usable price','noprice');take(l);});
  const seen=new Set();
  (o.props||[]).forEach(x=>{if(!x||+x.p<FORGE_PROP_MIN)return;const price=x.price!=null?x.price:x.dk;
    const l={id:[x.sp,x.game,'prop',x.player,x.k,x.thr].join('|'),sp:x.sp,game:x.game,mk:'prop',side:x.player,pick:x.pick,price:price!=null?price:null,dec:fgDec(price),cf:+x.p,tier:'prop',who:x.by||[],prop:true,player:x.player,k:x.k,thr:x.thr};
    if(seen.has(l.id))return;seen.add(l.id);
    if(l.dec==null)return hold(l,'No book price on this prop yet (no line, no pick)','noprice');take(l);});
  return{pool,held};}

/* ── pure: Safe, Balanced, Swing from one pool ── */
const FORGE_RANK={safe:(a,b)=>b.cf-a.cf||a.dec-b.dec,bal:(a,b)=>b.cf*b.dec-a.cf*a.dec||b.cf-a.cf,swing:(a,b)=>b.dec-a.dec||b.cf-a.cf};
function forgeTickets(pool,o){o=o||{};const open=o.open||{};const use={};const out={};
  FORGE_KEYS.forEach(k=>{const T=FORGE_TIERS[k];const rank=pool.slice().sort(FORGE_RANK[k]);const legs=[];const games=new Set();
    for(const pass of [0,1])for(const l of rank){if(legs.length>=T.n)break;const g=l.sp+'|'+l.game;if(games.has(g))continue;const u=use[g]||0;
      if(pass===0&&u>0)continue;
      if(pass===1&&(u===0||u>=2||(+open[l.game]||0)+u+1>=FORGE_EXPO_AT))continue;
      legs.push(l);games.add(g);}
    if(legs.length<T.min){out[k]={k,lab:T.lab,legs:[],short:`Needs ${T.min} legs on different games; ${legs.length?'only '+legs.length:'none'} left after the tickets above.`};return;}
    legs.forEach(l=>{const g=l.sp+'|'+l.game;use[g]=(use[g]||0)+1;});
    legs.sort((a,b)=>(a.start?Date.parse(a.start):9e15)-(b.start?Date.parse(b.start):9e15)||a.sp.localeCompare(b.sp)||a.game.localeCompare(b.game));
    const hit=legs.reduce((a,l)=>a*l.cf,1),dec=legs.reduce((a,l)=>a*l.dec,1);
    out[k]={k,lab:T.lab,legs,hit,dec,am:fgAm(dec),pays10:+(10*dec).toFixed(2),sig:legs.map(l=>l.id).join('¦')};});
  return out;}

/* ── pure: the checks row, worked out from the tickets themselves ── */
function forgeChecks(tickets,board){const T=tickets||{};const sides=new Map();(board||[]).forEach(r=>{const k=r.sp+'|'+r.game+'|'+r.mk;(sides.get(k)||sides.set(k,new Set()).get(k)).add(String(r.side));});
  const seen=new Set();const out={};   /* a repeat is charged to the later ticket, the one that reused the game */
  FORGE_KEYS.forEach(k=>{const t=T[k];if(!t||!t.legs||!t.legs.length){out[k]=[];return;}
    const games=[...new Set(t.legs.map(l=>l.sp+'|'+l.game))];const rep=games.filter(g=>seen.has(g)).length;games.forEach(g=>seen.add(g));
    const cf=t.legs.filter(l=>!l.prop&&(sides.get(l.sp+'|'+l.game+'|'+l.mk)||new Set()).size>1).length;
    const official=t.legs.every(l=>l.prop?l.cf>=FORGE_PROP_MIN:l.tier&&l.tier!=='conflict');
    const priced=t.legs.every(l=>l.dec!=null);
    const one=new Set(t.legs.map(l=>l.sp+'|'+l.game)).size===t.legs.length;
    out[k]=[{ok:cf===0,txt:cf?`${cf} split call${cf>1?'s':''}`:'0 split calls'},
      {ok:official,txt:official?'every leg official (70/65)':'a leg below the floor'},
      {ok:one,txt:one?'1 leg per game':'2 legs on one game'},
      {ok:priced,txt:priced?'every leg has a line':'a leg has no line'},
      {ok:!rep,txt:rep?`${rep} game${rep>1?'s':''} also on ${k==='swing'?'an earlier':'the Safe'} ticket`:'no game on 2+ tickets'}];});
  return out;}

/* ── pure: the legs for the book ── */
function forgeCopyText(t,gameName){if(!t||!t.legs||!t.legs.length)return'';const nm=gameName||((sp,g)=>String(g).replace('@',' at '));
  return`TheDesk · ${t.lab} · ${t.legs.length} legs · ${fgSgn(t.am)}\n`+t.legs.map((l,i)=>`${i+1}. ${l.pick} ${fgSgn(l.price)} · ${FORGE_LAB[l.sp]||l.sp} · ${nm(l.sp,l.game)}${fgWhen(l)?' '+fgWhen(l):''}`).join('\n');}
/* v3.5.96 · Dec 23, Chris: every total names its game AND its start — a leg's start time, from the leg or the boards */
function fgWhen(l){try{return typeof gameWhen==='function'&&l&&l.game?gameWhen(l.sp,l.game,l.start||null)||'':'';}catch(e){return'';}}

/* ── v3.5.102 · Dec 24, Chris: "What happened to the filters we created this week and why aren't they on the public app". The five character
   filters (Dec 13, the public app's ⚡ Quick Pick, desk/qpx.js) come to the Forge too, as a row of chips over the tickets. Each one only
   narrows the pool the three tickets are built from; no pick, guard, record or freeze moves. More than one on means a leg passes them all.
     🧩 Character parlays   the leg rides on a character's game parlay, strong-suit ticket or the Banker's today
     🤝 Proven pairs        two characters on it won together when they agreed (the board's bx.pr: 60 days, 10+, 55%+, up units)
     🔥 Top confidence      the 10 most confident legs in the pool (ties at the 10th stay in)
     🎯 Sniper calls only   a character on it holds Sniper status in that lane
     📅 Week's lane leaders the lane's best character over the last 7 days is on it (bx.wk: 3+ graded, up units)
   Pure (forgeFx takes plain data) so Node tests it: forgefx1224_test.js. ── */
const FORGE_FX=[['cp','🧩 Character parlays'],['pr','🤝 Proven pairs'],['hi','🔥 Top confidence'],['sn','🎯 Sniper calls only'],['wk','📅 Week’s lane leaders']],FORGE_FX_KEY='d4.forgefx',FORGE_FX_TOP=10;
const fxKey=l=>[l.sp,l.game,l.mk,l.side].join('|');
/* ctx: par Set of 'sp|game|mk|side' on a character's parlay · pr [[a,b,w,l,u]] · wk {lane:[v,w,l,u]} · lane(l)→lane key · sn(v,l)→bool */
function forgeFx(pool,F,ctx){F=F||{};ctx=ctx||{};const on=FORGE_FX.filter(([k])=>F[k]).map(([k])=>k);if(!on.length)return pool.slice();
  const par=ctx.par||new Set(),pr=ctx.pr||[],wk=ctx.wk||{},lane=ctx.lane||(()=>null),sn=ctx.sn||(()=>false);
  let cut=-1;if(F.hi){const cf=pool.map(l=>+l.cf||0).sort((a,b)=>b-a);cut=cf.length>FORGE_FX_TOP?cf[FORGE_FX_TOP-1]:(cf.length?cf[cf.length-1]:1);}
  return pool.filter(l=>{const who=l.who||[];
    if(F.cp&&(l.prop||!par.has(fxKey(l))))return false;
    if(F.pr&&!pr.some(r=>who.includes(r[0])&&who.includes(r[1])))return false;
    if(F.hi&&!((+l.cf||0)>=cut-1e-9))return false;
    if(F.sn&&(l.prop||!who.some(v=>sn(v,l))))return false;
    if(F.wk){const k=l.prop?null:lane(l),L=k&&wk[k];if(!L||!who.includes(L[0]))return false;}
    return true;});}
/* why a leg made the cut, for the filters that are on */
function forgeFxWhy(l,F,ctx){F=F||{};ctx=ctx||{};const w=[];const who=l.who||[],nm=ctx.name||(v=>v);
  if(F.pr){const r=(ctx.pr||[]).find(r=>who.includes(r[0])&&who.includes(r[1]));if(r)w.push(`🤝 ${nm(r[0])} + ${nm(r[1])} ${r[2]}–${r[3]} together`);}
  if(F.wk){const k=ctx.lane&&ctx.lane(l),L=k&&(ctx.wk||{})[k];if(L)w.push(`📅 ${nm(L[0])} leads this lane this week ${L[1]}–${L[2]}`);}
  if(F.sn){const v=who.find(v=>ctx.sn&&ctx.sn(v,l));if(v)w.push(`🎯 ${nm(v)} is a Sniper here`);}
  if(F.cp)w.push('🧩 on a character parlay');
  return w.join(' · ');}
function forgeFxNow(){try{const o=JSON.parse(localStorage.getItem(FORGE_FX_KEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return{};}}
function forgeFxTap(k){if(!FORGE_FX.some(([x])=>x===k))return;const F=forgeFxNow();F[k]=!F[k];try{localStorage.setItem(FORGE_FX_KEY,JSON.stringify(F));}catch(e){}if(typeof deckRender==='function')deckRender();}
/* what the filters read on the machine: today's character parlays and the Banker, the board's bx (desk-core.js PUB_BX), Sniper lanes */
function forgeFxCtx(){const ctx={par:new Set(),pr:[],wk:{},lane:()=>null,sn:()=>false,name:v=>{try{return typeof charName==='function'?charName(v):v;}catch(e){return v;}}};
  try{const C=typeof subCard==='function'?subCard():null;const add=l=>{if(!l||!l.game)return;const mk=typeof deckMk==='function'?deckMk(l.market||l.m):(l.market||l.m);const sd=l.side||l.sd;if(l.sp&&mk&&sd)ctx.par.add([l.sp,l.game,mk,sd].join('|'));};
    if(C){[...(C.chars||[])].forEach(P=>(P.legs||[]).forEach(add));if(C.banker)(C.banker.legs||[]).forEach(add);}}catch(e){}
  try{const B=typeof PUB_BX!=='undefined'&&PUB_BX&&PUB_BX.v;if(B){ctx.pr=(B.pr||[]).filter(r=>Array.isArray(r)&&r.length>=5);ctx.wk=B.wk||{};}}catch(e){}
  ctx.lane=l=>{try{return typeof specKeys==='function'?specKeys(l.sp,l.mk,l.side,l.price!=null?+l.price:null,l.line!=null?+l.line:null).type:null;}catch(e){return null;}};
  ctx.sn=(v,l)=>{try{const L=typeof sigLaneOf==='function'?sigLaneOf(v,{sp:l.sp,market:l.mk,side:l.side,price:l.price,line:l.line}):null;return!!(L&&L.badge==='sniper');}catch(e){return false;}};
  return ctx;}

/* ── reading the machine ── */
const FORGE={last:null};
/* games on open tickets, not counting the Forge's own tickets from today (those are spread across its three tickets already) */
function forgeOpenByGame(){const out={};try{if(typeof pendingLegExposure!=='function')return out;const by={};const mine=new Set(forgeTrackedIds());
    pendingLegExposure().forEach(r=>{if(!r.game||mine.has(String(r.ticketId)))return;(by[r.game]=by[r.game]||new Set()).add(r.ticketId);});Object.keys(by).forEach(g=>out[g]=by[g].size);}catch(e){}return out;}
function forgeProps(){try{if(typeof sgpLegs!=='function')return[];const f=typeof sgpF==='function'?{...sgpF(),th:FORGE_PROP_MIN,dk:0}:undefined;
    return sgpLegs(f).flatMap(G=>(G.legs||[]).filter(x=>x.kind==='p'));}catch(e){console.warn('forge props',e);return[];}}
function forgeData(board){const d=typeof today==='function'?today():new Date().toISOString().slice(0,10);const open=forgeOpenByGame();
  const started=(sp,game)=>{try{return typeof deskStarted==='function'&&!!deskStarted({sp,game});}catch(e){return false;}};
  const startOf=(sp,game)=>{try{return typeof boardStart==='function'?boardStart(sp,game,d):null;}catch(e){return null;}};
  const P=forgePool({board,props:forgeProps(),started,open,startOf});const FX=forgeFxNow(),fxOn=FORGE_FX.some(([k])=>FX[k]);
  let ctx=null,pool=P.pool;if(fxOn){ctx=forgeFxCtx();pool=forgeFx(P.pool,FX,ctx).map(l=>({...l,fxWhy:forgeFxWhy(l,FX,ctx)}));}
  const tickets=forgeTickets(pool,{open});
  FORGE.last={d,board,pool,all:P.pool,held:P.held,tickets,checks:forgeChecks(tickets,board),fx:FX,fxOn,bx:!!(ctx&&(ctx.pr.length||Object.keys(ctx.wk).length))};return FORGE.last;}
function forgeTabNow(){let k='bal';try{k=localStorage.getItem(FORGE_TAB)||'bal';}catch(e){}return FORGE_KEYS.includes(k)?k:'bal';}
function forgeTrackRec(){try{const T=JSON.parse(localStorage.getItem(FORGE_TRACK)||'null');const d=typeof today==='function'?today():'';return T&&T.d===d?T:{d,sig:{},ids:[]};}catch(e){return{d:'',sig:{},ids:[]};}}
function forgeTracked(){return forgeTrackRec().sig||{};}
function forgeTrackedIds(){return(forgeTrackRec().ids||[]).map(String);}
const fgName=(sp,g)=>typeof deckGame==='function'?deckGame(sp,g):String(g).replace('@',' at ');

/* ── the screen ── */
function forgeCss(){if(typeof document==='undefined'||document.getElementById('forgeCss'))return;const s=document.createElement('style');s.id='forgeCss';s.textContent=`
#deckLayer .fgBox{scroll-margin-top:12px}
#deckLayer .fgLede{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#8e9baa;margin:-4px 0 10px;line-height:1.45}
#deckLayer .fgSeg{display:flex;padding:4px;border-radius:14px;background:#141a22;border:1px solid rgba(255,255,255,.06);margin-bottom:12px}
#deckLayer .fgSeg button{flex:1;border:0;background:none;color:#9aa6b2;font:800 14px Inter,sans-serif;padding:11px 4px;border-radius:10px;cursor:pointer}
#deckLayer .fgSeg button[aria-pressed="true"]{background:linear-gradient(135deg,#FFC93C,#F0A01E);color:#1a1205}
#deckLayer .fgSeg button:focus-visible{outline:2px solid #F2D067;outline-offset:2px}
#deckLayer .fgTkt{position:relative;overflow:hidden;border-radius:20px;padding:16px;border:1px solid rgba(242,208,103,.28);
  background:linear-gradient(160deg,rgba(242,208,103,.16),rgba(242,208,103,0) 45%),#121820}
#deckLayer .fgTkt:after{content:"";position:absolute;inset:-40% -60%;background:linear-gradient(110deg,transparent 42%,rgba(255,242,189,.08) 50%,transparent 58%);animation:fgSheen 6s ease-in-out infinite;pointer-events:none}
@keyframes fgSheen{0%{transform:translateX(-30%)}60%,100%{transform:translateX(40%)}}
#deckLayer .fgTop{display:flex;align-items:center;gap:14px;position:relative;z-index:1}
#deckLayer .fgRing{width:88px;height:88px;flex:none;position:relative}
#deckLayer .fgRing svg{width:100%;height:100%;transform:rotate(-90deg)}
#deckLayer .fgRing circle.arc{transition:stroke-dashoffset .7s cubic-bezier(.2,.9,.2,1)}
#deckLayer .fgRing .v{position:absolute;inset:0;display:grid;place-items:center;text-align:center}
#deckLayer .fgRing .v b{display:block;font:900 26px/0.9 Archivo,Inter,sans-serif}
#deckLayer .fgRing .v small{display:block;font:600 8.5px/1 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#9aa6b2;margin-top:3px}
#deckLayer .fgOdds{font:900 42px/0.9 Archivo,Inter,sans-serif;background:linear-gradient(180deg,#FFF2BD,#F2D067 55%,#C9962A);-webkit-background-clip:text;background-clip:text;color:transparent;font-variant-numeric:tabular-nums}
#deckLayer .fgPay{font:12px/1.4 'IBM Plex Mono',monospace;color:#9aa6b2;margin-top:4px}
#deckLayer .fgHow{font:10px/1.3 'IBM Plex Mono',monospace;color:#7d8a97;letter-spacing:.06em;text-transform:uppercase;margin-top:3px}
#deckLayer .fgLegs{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:6px;position:relative;z-index:1}
#deckLayer .fgLegs li{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:9px 10px;border-radius:11px;background:rgba(255,255,255,.035)}
#deckLayer .fgSp{font:800 9.5px/1 'IBM Plex Mono',monospace;padding:5px 6px;border-radius:5px;letter-spacing:.06em;color:#0b0f14;min-width:34px;text-align:center}
#deckLayer .fgSp.nba{background:#ff9d5c}#deckLayer .fgSp.nhl{background:#9fd3ff}#deckLayer .fgSp.ncaab{background:#c7a6ff}
#deckLayer .fgSp.nfl{background:#8fe39b}#deckLayer .fgSp.ncaaf{background:#ffd27a}#deckLayer .fgSp.mlb{background:#ff8a9a}
#deckLayer .fgLegs b{display:block;font:700 14px/1.25 Inter,sans-serif}
#deckLayer .fgLegs small{display:block;font:10.5px/1.35 'IBM Plex Mono',monospace;color:#8c97a3;margin-top:2px}
#deckLayer .fgLegs .p{font:900 18px/1 Archivo,Inter,sans-serif;color:#FFF2BD}
#deckLayer .fgChecks{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;position:relative;z-index:1}
#deckLayer .fgChecks span{font:600 10px/1 'IBM Plex Mono',monospace;padding:6px 8px;border-radius:999px;background:rgba(47,163,107,.14);color:#8fe0b5;border:1px solid rgba(47,163,107,.35)}
#deckLayer .fgChecks span.warn{background:rgba(255,179,138,.12);color:#ffb38a;border-color:rgba(255,179,138,.4)}
#deckLayer .fgCta{display:flex;gap:8px;margin-top:12px}
#deckLayer .fgCta .dkB{flex:1}
#deckLayer .fgShort{padding:16px;border:1px dashed #2a323c;border-radius:16px;color:#8e9baa;font-size:13px;line-height:1.5}
#deckLayer .fgShort b{color:#e6edf3}
#deckLayer .fgHeld{margin-top:12px;border:1px solid #1f2731;border-radius:12px;background:rgba(255,255,255,.02)}
#deckLayer .fgHeld summary{cursor:pointer;padding:10px 12px;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:#c9d4de}
#deckLayer .fgHeld ul{list-style:none;margin:0;padding:0 12px 10px;display:grid;gap:6px}
#deckLayer .fgHeld li{font-size:12.5px;line-height:1.35;color:#c9d4de}
#deckLayer .fgHeld li small{display:block;font:10.5px 'IBM Plex Mono',monospace;color:#ffb38a}
#deckLayer .fgHeld li.split small{color:#ff8a7a}
#deckLayer .fgNote{font:10px/1.45 'IBM Plex Mono',monospace;color:#6f7b88;margin-top:8px}
#deckLayer .fgFxRow{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#deckLayer .fgFxRow::-webkit-scrollbar{display:none}
#deckLayer .fgFx{flex:none;display:flex;align-items:center;gap:6px;border:1px solid rgba(242,208,103,.22);background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.01));color:#d6dee6;
  font:700 12.5px Inter,sans-serif;padding:8px 11px;border-radius:999px;cursor:pointer;transition:transform .15s,box-shadow .2s}
#deckLayer .fgFx small{font:700 10.5px 'IBM Plex Mono',monospace;color:#9aa6b2;background:rgba(0,0,0,.35);border-radius:999px;padding:2px 6px}
#deckLayer .fgFx.on{background:linear-gradient(135deg,#FFE58A,#E0A82E);color:#1a1205;border-color:transparent;box-shadow:0 6px 20px rgba(242,208,103,.28)}
#deckLayer .fgFx.on small{background:rgba(26,18,5,.18);color:#1a1205}
#deckLayer .fgFx:active{transform:scale(.97)}
#deckLayer .fgFxOn{font:10.5px/1.4 'IBM Plex Mono',monospace;color:#c9b56a;margin:-2px 0 10px}
@media (prefers-reduced-motion:reduce){#deckLayer .fgTkt:after{animation:none}#deckLayer .fgRing circle.arc{transition:none}}`;document.head.appendChild(s);}
function forgeLegHtml(l){const who=(l.who||[]).slice(0,4).join(', ')+((l.who||[]).length>4?' +'+((l.who||[]).length-4):'');
  return`<li><span class="fgSp ${fgEsc(l.sp)}">${FORGE_LAB[l.sp]||fgEsc(l.sp)}</span><div><b>${fgEsc(l.pick)} ${fgEsc(fgSgn(l.price))}</b><small>${fgEsc(fgName(l.sp,l.game))}${fgWhen(l)?' · '+fgEsc(fgWhen(l)):''}${l.prop?' · prop':''}${who?' · '+fgEsc(who):''}${l.fxWhy?'<br>'+fgEsc(l.fxWhy):''}</small></div><span class="p">${Math.round(l.cf*100)}</span></li>`;}
function forgeTicketHtml(F,k){const t=F.tickets[k];
  if(!t||!t.legs.length){const why=!F.pool.length?(F.board.length?'Every official call today was held by a guard. The reasons are below.':'No official calls yet. Lines first, then ▶ Run every sport, and the Forge builds itself.'):t&&t.short||'';
    return`<div class="fgShort"><b>No ${fgEsc(FORGE_TIERS[k].lab)} ticket yet.</b><br>${fgEsc(why)}</div>`;}
  const C=226.2,off=+(C*(1-Math.max(0,Math.min(1,t.hit)))).toFixed(1);const tracked=forgeTracked()[k]===t.sig;
  const chk=(F.checks[k]||[]).map(c=>`<span class="${c.ok?'':'warn'}">${c.ok?'✓':'!'} ${fgEsc(c.txt)}</span>`).join('');
  return`<div class="fgTkt" data-k="${k}"><div class="fgTop"><div class="fgRing" aria-hidden="true"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="none" stroke="#2a323d" stroke-width="7"/>
      <circle class="arc" cx="42" cy="42" r="36" fill="none" stroke="url(#fgGold)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${off}"/>
      <defs><linearGradient id="fgGold" x1="0" x2="1"><stop offset="0" stop-color="#FFE58A"/><stop offset="1" stop-color="#E0A82E"/></linearGradient></defs></svg>
      <div class="v"><div><b>${Math.round(t.hit*100)}%</b><small>HIT CHANCE</small></div></div></div>
    <div><div class="fgOdds">${fgEsc(fgSgn(t.am))}</div><div class="fgPay">$10 pays $${t.pays10.toFixed(2)} · ${t.legs.length} legs</div><div class="fgHow">${fgEsc(FORGE_TIERS[k].how)}</div></div></div>
    <ul class="fgLegs">${t.legs.map(forgeLegHtml).join('')}</ul><div class="fgChecks">${chk}</div></div>
  <div class="fgCta"><button class="dkB gold" type="button" onclick="forgeCopy('${k}')">📋 Copy legs for the book</button>
    <button class="dkB" type="button" onclick="forgeTrack('${k}')"${tracked?' disabled':''}>${tracked?'✓ Tracked':'🔒 Track it'}</button></div>`;}
function forgeHeldHtml(F){if(!F.held.length)return'';const ord={split:0,exposure:1,started:2,noprice:3};const H=F.held.slice().sort((a,b)=>(ord[a.k]??9)-(ord[b.k]??9)||(b.cf||0)-(a.cf||0));
  return`<details class="fgHeld"><summary>Held off the tickets · ${H.length}</summary><ul>${H.map(h=>`<li class="${h.k}">${fgEsc(h.pick)}${h.price!=null?' '+fgEsc(fgSgn(h.price)):''} · ${FORGE_LAB[h.sp]||fgEsc(h.sp)} · ${fgEsc(fgName(h.sp,h.game))}${h.cf?' · '+Math.round(h.cf*100)+'%':''}<small>${fgEsc(h.why)}</small></li>`).join('')}</ul></details>`;}
/* the five character filters, one chip each; the count is what that chip alone would leave, the strip says what's on */
function forgeFxRow(F){const all=F.all||F.pool,ctx=forgeFxCtx();
  const chips=FORGE_FX.map(([k,lab])=>{const a=!!(F.fx||{})[k];const n=forgeFx(all,{[k]:true},ctx).length;
    return`<button type="button" class="fgFx${a?' on':''}" aria-pressed="${a}" onclick="forgeFxTap('${k}')">${lab}<small>${n}</small></button>`;}).join('');
  const none=!ctx||(!ctx.pr.length&&!Object.keys(ctx.wk).length);
  return`<div class="fgFxRow" role="group" aria-label="The characters">${chips}</div>${F.fxOn?`<div class="fgFxOn">${F.pool.length} of ${all.length} legs pass ${FORGE_FX.filter(([x])=>F.fx[x]).map(([,l])=>l).join(' + ')}</div>`:''}${none?'<div class="fgFxOn">Proven pairs and lane leaders fill in about 20 seconds after the machine opens.</div>':''}`;}
/* the section the deck draws under its board */
function forgeSection(D){try{forgeCss();const F=forgeData((D&&D.board)||[]);const k=forgeTabNow();
    const seg=FORGE_KEYS.map(x=>{const t=F.tickets[x];return`<button type="button" aria-pressed="${x===k}" onclick="forgeTab('${x}')">${FORGE_TIERS[x].lab}${t&&t.legs.length?'':' ·'}</button>`;}).join('');
    return`<div class="fgBox" id="forgeBox"><div class="dkH">🎟 Ticket Forge · ${F.pool.length} leg${F.pool.length===1?'':'s'} in play</div>
      <div class="fgLede">Built from today's official board and props at 70%+, every sport. Guards run first.</div>
      <div class="fgSeg" role="group" aria-label="Ticket style">${seg}</div>${forgeFxRow(F)}${forgeTicketHtml(F,k)}${forgeHeldHtml(F)}
      <div class="fgNote">Hit chance multiplies each leg's confidence as if the legs are independent. Payout is the product of the prices shown.</div></div>`;}
  catch(e){console.warn('forge',e);return'';}}
function forgeTab(k){if(!FORGE_KEYS.includes(k))return;try{localStorage.setItem(FORGE_TAB,k);}catch(e){}if(typeof deckRender==='function')deckRender();}
function forgeJump(){const el=typeof document!=='undefined'&&document.getElementById('forgeBox');if(el&&el.scrollIntoView)try{el.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){el.scrollIntoView();}}
function forgeCopy(k){const t=FORGE.last&&FORGE.last.tickets[k];const txt=forgeCopyText(t,fgName);if(!txt)return'';
  const done=()=>{try{deskToast('📋 Legs copied. Paste them at the book.',1800);}catch(e){}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done).catch(()=>forgeCopyOld(txt,done));}else forgeCopyOld(txt,done);}catch(e){forgeCopyOld(txt,done);}
  return txt;}
function forgeCopyOld(txt,done){try{const ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();
    const ok=document.execCommand&&document.execCommand('copy');ta.remove();if(ok)done();else prompt('Copy these legs:',txt);}catch(e){}}
/* files the ticket on My Tickets, no stake (set it there), the same shape the Banker's locks use */
function forgeTrack(k){const F=FORGE.last;const t=F&&F.tickets[k];if(!t||!t.legs.length||forgeTracked()[k]===t.sig)return null;
  const L=get(LS.locked,[])||[];const id=Date.now();const d=F.d;
  const tk={id,date:d,name:'🎟 Forge · '+FORGE_TIERS[k].lab,source:'mine',forge:k,stake:null,p:+t.hit.toFixed(4),
    legs:t.legs.map(l=>{const o={id:'fg'+id+'|'+l.game+'|'+l.pick,game:l.game,pick:l.pick,price:l.price!=null?+l.price:null,sport:l.sp,gameDate:d,date:d,p:l.cf};
      if(l.prop){o.isProp=1;o.ptype=l.k;o.thr=l.thr;o.pname=l.player;}return o;})};
  L.unshift(tk);set(LS.locked,L);
  try{const R=forgeTrackRec();const S=R.sig||{};S[k]=t.sig;localStorage.setItem(FORGE_TRACK,JSON.stringify({d,sig:S,ids:[...(R.ids||[]),String(id)]}));}catch(e){}
  try{deskToast(`🔒 ${FORGE_TIERS[k].lab} ticket tracked. Set the stake on My Tickets.`,2600);}catch(e){}
  if(typeof deckRender==='function')deckRender();return tk;}
/* ?forge=1 opens the deck on the Forge */
function forgeBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&]bg=1/.test(location.search||''))return;
  if(!/[?&]forge=1/.test(location.search||'')&&location.hash!=='#forge')return;
  if(typeof deckOpen==='function'&&!document.getElementById('deckLayer'))deckOpen();setTimeout(forgeJump,60);}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(forgeBoot,0));else setTimeout(forgeBoot,0);}
if(typeof module!=='undefined'&&module.exports)module.exports={forgePool,forgeTickets,forgeChecks,forgeCopyText,fgDec,fgAm,FORGE_TIERS,FORGE_EXPO_AT,forgeFx,forgeFxWhy,FORGE_FX};
