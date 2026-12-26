/* ═══════════════════════════════════════════════════════════════════════════
   v3.6.2 · Dec 1, Chris: "Yeah start all 6" (Next Level Kit #9). THE SWEAT BOARD.
   A full-screen live view of every open ticket, on every sport page (📡 Sweat in the header, the Deck's button,
   ?sweat=1 or #sweat). Before this, live tickets and the hedge note sat inside each ticket's row on My Games.
     · THE HEDGE CHECK, up front. A ticket with one leg left gets a banner at the top: the existing hedgeInfo math
       (lock profit, protect the stake, ride it) plus what riding is worth on the leg's live chance. It turns loud
       (red edge, one buzz) the moment that last leg goes live. It informs only: no button places, sends or links
       to a bet. A ticket with no stake set says so and points to My Tickets.
     · ONE CARD PER TICKET. A big cash-chance dial (liveTicketChance: the live model, same-game legs correlated,
       pre-game number until a leg starts) with the move from pre-game, the stake and payout, and one lane per leg:
       pick and price, score and clock or start time, the leg's live chance to hit (liveLegProb) or the prop's
       count toward its line, and the result once it's in.
     · WHAT SHOWS. Your tickets (not the tracked systems/markets, which stay one tap away) that are still alive and
       have a game today, live, or coming up. Tickets that settled in the last day sit under them, stamped. Older
       tickets still waiting on a grade are counted, not shown.
     · LIVE. Scores pull every 30 seconds while it's open (mgRefresh, the same ESPN pull My Games uses), the
       screen repaints every 5, and the phone is asked to keep the screen awake. Nothing is fetched while it's shut.
   Pure parts (sweatPre, sweatTone, sweatHedgeState, sweatOrder, sweatTotals, sweatHedgeEV) take plain data so Node can test them.
   ═══════════════════════════════════════════════════════════════════════════ */

const SWEAT={timer:null,pull:null,lastPull:0,pulling:false,all:false,prev:{},buzzed:{},exp:{},lock:null,sig:''};
const SWEAT_LAB={mlb:'MLB',nfl:'NFL',ncaaf:'CFB',nhl:'NHL',nba:'NBA',ncaab:'CBB'};
const SWEAT_PULL_MS=30e3,SWEAT_PAINT_MS=5e3;
const swEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const swSgn=x=>x==null||!isFinite(+x)?'':(+x>0?'+':'')+Math.round(+x);
const swMoney=x=>{if(x==null||!isFinite(+x))return'';const n=Math.abs(+x);return(+x<0?'−':'')+'$'+(n>=1000?n.toLocaleString('en-US',{maximumFractionDigits:0}):n.toFixed(2));};
const swPct=p=>p==null?'—':p>=1?'100':p<=0?'0':p<0.01?'<1':p>0.99?'>99':String(Math.round(p*100));

/* ── pure ── */
/* the pre-game chance: the ticket's own number, else the legs' numbers multiplied; null when a leg has none */
function sweatPre(t){if(t&&t.p>0&&t.p<=1)return+t.p;let p=1;for(const l of (t&&t.legs)||[]){
    const q=l.p>0&&l.p<1?+l.p:(l.price!=null&&Math.abs(+l.price)>=100?(+l.price>0?100/(+l.price+100):-l.price/(-l.price+100)):null);if(q==null)return null;p*=q;}
  return(t&&t.legs&&t.legs.length)?p:null;}
/* the dial's colour band */
function sweatTone(p,cashed){if(cashed||p===1)return'cash';if(p===0)return'bust';if(p==null)return'none';return p>=0.6?'hot':p>=0.3?'warm':'cold';}
/* legs: [{st:'won'|'lost'|'push'|'live'|'pre'}] → the hedge state of a ticket */
function sweatHedgeState(legs){legs=legs||[];if(legs.length<2||legs.some(l=>l.st==='lost'))return{window:false};
  const open=legs.map((l,i)=>({l,i})).filter(x=>x.l.st==='live'||x.l.st==='pre');
  if(open.length!==1)return{window:false,open:open.length};return{window:true,last:open[0].i,live:open[0].l.st==='live'};}
/* expected profit of riding: chance × payout − stake */
function sweatHedgeEV(q,P,S){if(q==null||!(P>0)||!(S>0))return null;return q*P-S;}
/* hedge window with the last leg live first, then a hedge window waiting on its start, then live tickets by chance, then the rest by first start */
function sweatOrder(V){const rank=v=>v.hedge&&v.hedge.window?(v.hedge.live?0:1):v.live?2:3;
  return V.slice().sort((a,b)=>rank(a)-rank(b)||(rank(a)===2?(b.chance==null?-1:b.chance)-(a.chance==null?-1:a.chance):0)||String(a.next||'9').localeCompare(String(b.next||'9'))||String(a.id).localeCompare(String(b.id)));}
/* the strip on top */
function sweatTotals(V){let riding=0,collect=0,staked=0,live=0;V.forEach(v=>{if(v.money){riding+=v.money.stake;collect+=v.money.payout;staked++;}live+=v.legs.filter(l=>l.st==='live').length;});
  return{open:V.length,riding,collect,staked,live};}

/* ── reading the machine ── */
function sweatLeg(t,l){let g=null;try{g=gradeLeg(l,t.date);}catch(e){}
  const sp=l.sport||'mlb',d=typeof legDay==='function'?legDay(l,t.date):String(l.gameDate||t.date||'').slice(0,10);
  let e=null;try{e=mgEventFor(sp,l.game,d,!!l.gdApprox||!l.gameDate,l.start);}catch(err){}
  const done=!!(g&&!g.live&&(g.hit===true||g.hit===false||g.push));
  const st=done?(g.push?'push':g.hit?'won':'lost'):g&&g.live?'live':(e&&e.state==='in'?'live':'pre');
  let start=null;try{start=(e&&e.start)||(typeof legStartOf==='function'?legStartOf(l,t.date):null)||l.start||null;}catch(err){start=l.start||null;}
  const p0=l.p>0&&l.p<1?+l.p:(l.price!=null&&typeof imp==='function'?imp(+l.price):null);
  let q=null;if(st==='won'||st==='push')q=1;else if(st==='lost')q=0;else if(st==='live'){try{q=liveLegProb(l,g,d);}catch(err){}}else q=p0;
  const[aw,hm]=String(l.game||'').split('@');let when='';try{when=start&&typeof gameWhen==='function'?gameWhen(sp,l.game,start):'';}catch(err){}
  let pick=String(l.pick||'');try{if(typeof pkShow==='function')pick=pkShow(l,true);}catch(err){}
  return{sp,game:l.game,aw,hm,pick,price:l.price!=null&&isFinite(+l.price)?+l.price:null,st,q,p0,
    a:e&&e.a!=null?e.a:null,h:e&&e.h!=null?e.h:null,clock:e&&e.state==='in'?(e.detail||''):'',start,when,
    late:st==='pre'&&start&&Date.parse(start)<Date.now(),prog:g&&g.prog&&(g.prog.thr||g.prog.kind)?g.prog:null,
    detail:g&&g.detail?String(g.detail):''};}
function sweatView(t){const legs=(t.legs||[]).map(l=>sweatLeg(t,l));
  const pre=sweatPre(t);let L=null;try{L=liveTicketChance({...t,p:pre||t.p});}catch(e){}
  const chance=L?(L.any?L.p:(pre!=null?pre:L.p)):pre;
  let money=null;try{money=ticketMoney(t);}catch(e){}
  const hs=sweatHedgeState(legs);let info=null;if(hs.window){try{info=hedgeInfo(t);}catch(e){}}
  const nx=legs.filter(l=>l.st==='pre'&&l.start).map(l=>l.start).sort()[0]||null;
  const dec=(t.legs||[]).reduce((a,l)=>a*(l.price!=null&&Math.abs(+l.price)>=100?(+l.price>0?1+l.price/100:1+100/Math.abs(l.price)):1),1);
  return{id:String(t.id),t,name:t.name||('Ticket #'+t.id),legs,pre,chance,corr:!!(L&&L.corr),live:legs.some(l=>l.st==='live'),
    money,hedge:hs.window?{...hs,info,q:legs[hs.last].q,leg:legs[hs.last]}:null,next:nx,
    odds:dec>1&&(t.legs||[]).length>1?Math.round(dec>=2?(dec-1)*100:-100/(dec-1)):null,
    won:legs.filter(l=>l.st==='won').length,lost:legs.filter(l=>l.st==='lost').length,push:legs.filter(l=>l.st==='push').length};}
function sweatMine(t){return!(typeof TRACKED_ONLY_SOURCES!=='undefined'&&TRACKED_ONLY_SOURCES.has(t.source));}
/* still in play and about today: a live leg, a leg still to start, or a leg dated today or yesterday */
function sweatRecent(t){const d0=typeof dayShift==='function'?dayShift(today(),-1):'';return(t.legs||[]).some(l=>String(l.gameDate||t.date||'').slice(0,10)>=d0);}
function sweatData(){const all=(get(LS.locked,[])||[]).filter(t=>t&&(t.legs||[]).length);
  const open=[],settled=[];let stale=0,systems=0;
  /* the grader files a ticket away the moment its last leg is decided, so a filed ticket still counts as settled for a day */
  all.forEach(t=>{let alive=true;try{alive=!t.archived&&mgTicketOpen(t);}catch(e){}
    if(!sweatMine(t)){if(alive&&sweatRecent(t))systems++;if(!SWEAT.all)return;}
    if(alive){if(sweatRecent(t)||(t.legs||[]).some(l=>{try{return gradeLeg(l,t.date).live;}catch(e){return false;}}))open.push(sweatView(t));else stale++;}
    else if(sweatRecent(t))settled.push(sweatView(t));});
  const last=v=>(v.t.legs||[]).map(l=>String(l.gameDate||v.t.date||'')).sort().pop()||'';
  settled.sort((a,b)=>last(b).localeCompare(last(a))||String(b.id).localeCompare(String(a.id)));
  return{open:sweatOrder(open),settled:settled.slice(0,6),stale,systems,tot:sweatTotals(open)};}

/* ── drawing ── */
const SW_R=46,SW_C=2*Math.PI*SW_R;
function sweatDialHtml(v,big){const tone=sweatTone(v.chance);const p=v.chance==null?0:Math.max(0,Math.min(1,v.chance));
  const to=(SW_C*(1-p)).toFixed(1),from=SWEAT.prev[v.id]!=null?SWEAT.prev[v.id]:SW_C.toFixed(1);
  const mv=v.pre!=null&&v.chance!=null&&v.chance!==v.pre&&(v.live||v.won)&&v.chance>0&&v.chance<1?Math.round((v.chance-v.pre)*100):null;
  return`<div class="swDial ${tone}${big?' big':''}" aria-label="Cash chance ${swPct(v.chance)} percent">
    <svg viewBox="0 0 108 108"><defs><linearGradient id="swg-${swEsc(v.id)}" x1="0" y1="0" x2="1" y2="1">${{hot:'<stop offset="0" stop-color="#7CF0B4"/><stop offset="1" stop-color="#2FA36B"/>',warm:'<stop offset="0" stop-color="#FFF2BD"/><stop offset=".6" stop-color="#F2D067"/><stop offset="1" stop-color="#C9962A"/>',cold:'<stop offset="0" stop-color="#FFB38A"/><stop offset="1" stop-color="#E05A47"/>',cash:'<stop offset="0" stop-color="#FFF2BD"/><stop offset="1" stop-color="#2FA36B"/>',bust:'<stop offset="0" stop-color="#555"/><stop offset="1" stop-color="#333"/>',none:'<stop offset="0" stop-color="#3a4450"/><stop offset="1" stop-color="#2a323c"/>'}[tone]}</linearGradient></defs>
      <circle cx="54" cy="54" r="${SW_R}" class="swTrack"/>
      <circle cx="54" cy="54" r="${SW_R}" class="swArc" stroke="url(#swg-${swEsc(v.id)})" stroke-dasharray="${SW_C.toFixed(1)}" style="stroke-dashoffset:${from}" data-to="${to}" data-id="${swEsc(v.id)}"/></svg>
    <div class="swDialV"><b>${swPct(v.chance)}<i>%</i></b><small>CASH CHANCE</small>${mv?`<em class="${mv>0?'up':'dn'}">${mv>0?'▲':'▼'}${Math.abs(mv)} from ${Math.round(v.pre*100)}</em>`:''}</div></div>`;}
function sweatLaneHtml(l){const badge={won:['WON','won'],lost:['LOST','lost'],push:['PUSH','push'],live:['LIVE','live'],pre:[l.when||'PREGAME','pre']}[l.st];
  const score=l.a!=null&&(l.st!=='pre')?`<span class="swSc">${swEsc(l.aw)} <b>${l.a}</b> – <b>${l.h}</b> ${swEsc(l.hm)}</span>${l.st==='live'&&l.clock?` <span class="swClk">${swEsc(l.clock)}</span>`:l.st!=='live'?' <span class="swFin">FINAL</span>':''}`
    :`<span class="swSc">${swEsc(l.aw)} @ ${swEsc(l.hm)}</span>${l.late?' <span class="swLate">should be under way, waiting on the score</span>':''}`;
  let bar='';
  /* v3.5.101 · a game line's bar (glBarState in shared.js): a total fills toward its line, a spread or ML sits either side of the cover point */
  let G=null;if(l.prog&&l.prog.kind){try{G=glBarState(l.prog);}catch(e){}}
  if(G){const cls={ok:'ok',run:'run',cold:'cold',cool:'cool',push:'cool'}[G.tone]||'run';
    bar=`<div class="swBar${G.mark!=null?' swMid':''}"><i class="${cls}" style="width:${G.fill.toFixed(0)}%"></i></div><div class="swBarT">${l.prog.kind==='tot'?`${l.prog.val} of ${l.prog.thr}`:swEsc(G.txt)}${G.mk}${l.st==='live'&&l.q!=null?` · <b>${swPct(l.q)}%</b> to hit`:''}</div>`;}
  else if(l.prog&&l.prog.thr){const P=l.prog,over=P.dir!=='under',fill=Math.max(0,Math.min(100,P.val/P.thr*100));const ok=over?(P.dir==='atleast'?P.val>=P.thr:P.val>P.thr):P.val<=P.thr;
    bar=`<div class="swBar"><i class="${ok?'ok':over?'run':'cool'}" style="width:${fill.toFixed(0)}%"></i></div><div class="swBarT">${P.val} of ${P.thr}${ok&&over?' · cleared':''}</div>`;}
  else if(l.st==='live'&&l.q!=null){const c=l.q>=0.6?'ok':l.q>=0.4?'run':'cold';const mv=l.p0!=null?Math.round((l.q-l.p0)*100):0;
    bar=`<div class="swBar"><i class="${c}" style="width:${Math.round(l.q*100)}%"></i></div><div class="swBarT"><b>${swPct(l.q)}%</b> to hit${mv?` · <span class="${mv>0?'up':'dn'}">${mv>0?'▲':'▼'}${Math.abs(mv)}</span> from ${Math.round(l.p0*100)}%`:''}</div>`;}
  else if(l.st==='pre'&&l.q!=null)bar=`<div class="swBarT dim">${swPct(l.q)}% before it starts</div>`;
  return`<div class="swLane ${l.st}"><span class="swSpt sp-${l.sp}">${SWEAT_LAB[l.sp]||swEsc(l.sp).toUpperCase()}</span>
    <div class="swLegM"><div class="swPick">${swEsc(l.pick)}${l.price!=null?` <span class="swPr">${swSgn(l.price)}</span>`:''}</div><div class="swGame">${score}</div>${bar}</div>
    <span class="swBadge ${badge[1]}">${badge[1]==='live'?'<i></i>':''}${swEsc(badge[0])}</span></div>`;}
function sweatCardHtml(v,settled){const rec=v.lost?'bust':v.won+v.push===v.legs.length&&v.won>0?'cash':'';
  const meta=[v.legs.length+' leg'+(v.legs.length>1?'s':''),v.odds!=null?swSgn(v.odds):'',v.corr?'same-game legs move together':''].filter(Boolean).join(' · ');
  const money=v.money?`<div class="swMoney"><span>Stake <b>${swMoney(v.money.stake)}</b></span><span class="arw">→</span><span>Pays <b class="gold">${swMoney(v.money.payout)}</b>${v.money.real?'':' <small>est.</small>'}</span></div>`
    :`<div class="swMoney none">No stake set · <a href="#" onclick="sweatToTickets();return false">set it on My Tickets</a></div>`;
  const tally=v.won||v.lost||v.push?`<div class="swTally">${v.won?`<span class="w">${v.won} in</span>`:''}${v.lost?`<span class="l">${v.lost} lost</span>`:''}${v.push?`<span>${v.push} push</span>`:''}${v.legs.length-v.won-v.lost-v.push>0?`<span>${v.legs.length-v.won-v.lost-v.push} to go</span>`:''}</div>`:'';
  return`<article class="swCard${v.live?' live':''}${v.hedge&&v.hedge.window?' hw':''}${settled?' done '+rec:''}" data-id="${swEsc(v.id)}">
    ${settled&&rec?`<div class="swStamp ${rec}">${rec==='cash'?'CASHED':'BUSTED'}</div>`:''}
    <div class="swHead"><div class="swHL"><div class="swName">${swEsc(v.name)}</div><div class="swMeta">${swEsc(meta)}</div>${money}${tally}</div>${sweatDialHtml(v,!settled)}</div>
    ${settled?'':`<div class="swLanes">${v.legs.map(sweatLaneHtml).join('')}</div>`}
    <button class="swOpen" onclick="sweatOpenTicket(${JSON.stringify(v.id).replace(/"/g,'&quot;')})">Whole ticket ↗</button></article>`;}
function sweatHedgeHtml(v){const H=v.hedge,I=H.info,l=H.leg;
  const head=`<div class="swHwTop"><span class="swHwTag">${H.live?'<i></i>HEDGE CHECK · LAST LEG LIVE':'HEDGE CHECK · ONE LEG LEFT'}</span><span class="swHwName">${swEsc(v.name)}</span></div>
    <div class="swHwLeg"><span class="swSpt sp-${l.sp}">${SWEAT_LAB[l.sp]||''}</span><b>${swEsc(l.pick)}${l.price!=null?' '+swSgn(l.price):''}</b>
      <span class="swHwNow">${l.st==='live'&&l.a!=null?`${swEsc(l.aw)} ${l.a}–${l.h} ${swEsc(l.hm)}${l.clock?' · '+swEsc(l.clock):''}`:(l.aw&&l.hm?swEsc(l.aw)+' @ '+swEsc(l.hm)+' · ':'')+(l.when?'Starts '+swEsc(l.when):'Not started')}${H.q!=null?` · <b>${swPct(H.q)}%</b> to hit`:''}</span></div>`;
  if(!I)return`<section class="swHw${H.live?' hot':''}">${head}<div class="swHwNo">${v.money?'The ticket\'s price is missing, so the hedge math can\'t run.':'Set the stake on My Tickets and the hedge math shows here.'}
      ${v.money?'':' <a href="#" onclick="sweatToTickets();return false">Open My Tickets</a>'}</div><div class="swHwFoot">TheDesk shows the math only. It places nothing.</div></section>`;
  const ev=sweatHedgeEV(H.q,I.P,I.S);const op=`${swEsc(I.oppLabel)} at ${swSgn(I.opp)}`;
  const opts=[I.lock>0?`<div class="swOpt lock"><small>LOCK PROFIT</small><b>+${swMoney(I.lock)}</b><span>either way</span><em>Bet ${swMoney(I.Heq)} on ${op}</em></div>`:'',
    I.ifWin>0?`<div class="swOpt prot"><small>PROTECT THE STAKE</small><b>+${swMoney(I.ifWin)}</b><span>if it hits, $0 if not</span><em>Bet ${swMoney(I.Hbe)} on ${op}</em></div>`:'',
    `<div class="swOpt ride"><small>RIDE IT</small><b>+${swMoney(I.P-I.S)}</b><span>or −${swMoney(I.S)} if it misses</span><em>${ev!=null?`Worth ${ev>=0?'+':''}${swMoney(ev)} on average at ${swPct(H.q)}%`:'No hedge bet'}</em></div>`].join('');
  const foot=`<div class="swHwFoot">${I.assumed?'Other side assumed at −110. Use the real number from your book.':'Other side priced from your uploaded lines.'} Ticket pays ${swMoney(I.P)}${I.real?'':' (est.)'}. TheDesk shows the math only. It places nothing.</div>`;
  if(!H.live&&!SWEAT.exp[v.id])return`<section class="swHw mini" onclick="sweatExpand(${JSON.stringify(v.id).replace(/"/g,'&quot;')})">${head}<div class="swMini">${I.lock>0?`<span>Lock <b class="g">+${swMoney(I.lock)}</b></span>`:''}${I.ifWin>0?`<span>Protect <b>+${swMoney(I.ifWin)}</b></span>`:''}<span>Ride <b>+${swMoney(I.P-I.S)}</b></span><button class="swMore" aria-label="Show the hedge math">Bets ▾</button></div>${I.ifWin>0?'':'<div class="swHwNote">Covering the stake would cost more than this ticket wins.</div>'}
    <div class="swHwFoot">Goes full screen when the leg tips. TheDesk shows the math only. It places nothing.</div></section>`;
  return`<section class="swHw${H.live?' hot':''}"${H.live?'':` onclick="sweatExpand(${JSON.stringify(v.id).replace(/"/g,'&quot;')})"`}>${head}<div class="swOpts n${(I.lock>0)+(I.ifWin>0)+1}">${opts}</div>${I.ifWin>0?'':'<div class="swHwNote">Covering the stake would cost more than this ticket wins, so riding it is the only play.</div>'}
    ${foot}</section>`;}
function sweatExpand(id){SWEAT.exp[id]=!SWEAT.exp[id];sweatRender(true);}
function sweatCss(){if(typeof document==='undefined'||document.getElementById('sweatCss'))return;const s=document.createElement('style');s.id='sweatCss';s.textContent=`
#sweatLayer{position:fixed;inset:0;z-index:9100;overflow-y:auto;-webkit-overflow-scrolling:touch;color:#e6edf3;font-family:Inter,system-ui,sans-serif;
  background:radial-gradient(110% 50% at 50% -8%,rgba(229,72,77,.20),transparent 62%),radial-gradient(120% 70% at 50% 0%,#141016 0%,#0B0F14 58%) fixed,#0B0F14}
#sweatLayer *{box-sizing:border-box}
#sweatLayer .sw{max-width:640px;margin:0 auto;padding:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px))) 14px max(40px,env(safe-area-inset-bottom))}
#sweatLayer .swTop{display:flex;align-items:center;gap:10px;margin-bottom:12px;min-height:44px;padding-right:54px}
#sweatLayer .swTitle{flex:1;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:30px;line-height:.92;letter-spacing:.01em;text-transform:uppercase}
#sweatLayer .swTitle span{background:linear-gradient(180deg,#FFF2BD,#F2D067 55%,#C9962A);-webkit-background-clip:text;background-clip:text;color:transparent}
#sweatLayer .swLive{display:inline-flex;align-items:center;gap:6px;font:700 10.5px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#ff6b72;margin-top:6px}
#sweatLayer .swLive i,#sweatLayer .swBadge.live i,#sweatLayer .swHwTag i{width:8px;height:8px;border-radius:50%;background:#ff4b5c;box-shadow:0 0 0 0 rgba(255,75,92,.7);animation:swPing 1.4s ease-out infinite;display:inline-block}
#sweatLayer .swLive.calm{color:#7d8a97}#sweatLayer .swLive.calm i{background:#3a4450;animation:none}
@keyframes swPing{0%{box-shadow:0 0 0 0 rgba(255,75,92,.65)}80%,100%{box-shadow:0 0 0 9px rgba(255,75,92,0)}}
#sweatLayer .swClock{font:12px/1.3 'IBM Plex Mono',monospace;color:#9aa7b4;text-align:right}
#sweatLayer .swStrip{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
#sweatLayer .swStat{border:1px solid #1f2731;border-radius:14px;padding:10px 11px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01))}
#sweatLayer .swStat small{display:block;font:600 9.5px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#7d8a97;text-transform:uppercase}
#sweatLayer .swStat b{display:block;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px;margin-top:4px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sweatLayer .swStat b.gold{color:#FFF2BD}#sweatLayer .swStat b.red{color:#ff6b72}
#sweatLayer .swH{display:flex;align-items:center;gap:10px;margin:18px 0 10px;font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:#F2D067}
#sweatLayer .swH:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(242,208,103,.5),transparent)}
#sweatLayer .swHw{position:relative;overflow:hidden;border-radius:18px;padding:14px;margin-bottom:12px;border:1.5px solid #F2D067;
  background:linear-gradient(160deg,rgba(242,208,103,.16),rgba(242,208,103,.03) 55%),#121820;box-shadow:0 10px 30px rgba(0,0,0,.35)}
#sweatLayer .swHw:before{content:"";position:absolute;inset:-40% -60%;background:linear-gradient(110deg,transparent 42%,rgba(255,242,189,.14) 50%,transparent 58%);animation:swSweep 5s ease-in-out infinite;pointer-events:none}
@keyframes swSweep{0%{transform:translateX(-30%)}60%,100%{transform:translateX(40%)}}
#sweatLayer .swHw.hot{border-color:#ff4b5c;box-shadow:0 0 0 1px rgba(255,75,92,.35),0 0 28px rgba(255,75,92,.28),0 10px 30px rgba(0,0,0,.35);
  background:linear-gradient(160deg,rgba(255,75,92,.14),rgba(242,208,103,.06) 50%),#141218}
#sweatLayer .swHwTop{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:space-between}
#sweatLayer .swHwTag{display:inline-flex;align-items:center;gap:7px;font:800 11px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#1a1205;background:linear-gradient(180deg,#FFC93C,#F0A01E);padding:6px 9px;border-radius:8px}
#sweatLayer .swHw.hot .swHwTag{background:#ff4b5c;color:#fff}#sweatLayer .swHw.hot .swHwTag i{background:#fff}
#sweatLayer .swHwName{font:600 11px 'IBM Plex Mono',monospace;color:#c9d4de}
#sweatLayer .swHwLeg{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 10px}
#sweatLayer .swHwLeg>b{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:24px;line-height:1;text-transform:uppercase}
#sweatLayer .swHwNow{flex-basis:100%;font:12px 'IBM Plex Mono',monospace;color:#c9d4de}#sweatLayer .swHwNow b{color:#FFF2BD}
#sweatLayer .swOpts{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
#sweatLayer .swOpt{border-radius:13px;padding:10px 11px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.08);display:grid;gap:2px;min-width:0}
#sweatLayer .swOpt small{font:700 9.5px 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#9aa7b4}
#sweatLayer .swOpt b{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:24px;line-height:1.05;font-variant-numeric:tabular-nums}
#sweatLayer .swOpt span{font-size:11.5px;color:#9aa7b4}
#sweatLayer .swOpt em{font-style:normal;font:11px/1.35 'IBM Plex Mono',monospace;color:#e6edf3;margin-top:4px}
#sweatLayer .swOpt.lock{border-color:rgba(47,163,107,.55);background:rgba(47,163,107,.10)}#sweatLayer .swOpt.lock b{color:#7CF0B4}
#sweatLayer .swOpt.prot b{color:#FFF2BD}#sweatLayer .swOpt.ride b{color:#e6edf3}
#sweatLayer .swHwNo{position:relative;font-size:13.5px;line-height:1.45;color:#e6edf3}#sweatLayer .swHwNo a,#sweatLayer .swMoney a{color:#F2D067}
#sweatLayer .swOpts.n2,#sweatLayer .swOpts.n3{grid-template-columns:repeat(2,minmax(0,1fr))}
#sweatLayer .swOpts.n3 .swOpt.ride{grid-column:1/-1;grid-template-columns:auto 1fr;column-gap:14px;align-items:baseline}
#sweatLayer .swOpts.n3 .swOpt.ride small,#sweatLayer .swOpts.n3 .swOpt.ride em{grid-column:1/-1}
#sweatLayer .swHw.mini{cursor:pointer}
#sweatLayer .swMini{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:9px 11px;border-radius:12px;background:rgba(0,0,0,.30);border:1px solid rgba(255,255,255,.08);font:600 11px 'IBM Plex Mono',monospace;letter-spacing:.04em;color:#9aa7b4}
#sweatLayer .swMini b{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:16px;letter-spacing:0;color:#FFF2BD;margin-left:4px}#sweatLayer .swMini b.g{color:#7CF0B4}
#sweatLayer .swMore{margin-left:auto;background:none;border:1px solid rgba(242,208,103,.5);color:#F2D067;border-radius:8px;padding:4px 9px;font:700 10.5px 'IBM Plex Mono',monospace;letter-spacing:.08em;cursor:pointer}
#sweatLayer .swOpts.n1{grid-template-columns:1fr}
#sweatLayer .swHwNote{position:relative;margin-top:8px;font-size:12.5px;line-height:1.4;color:#c9d4de}
#sweatLayer .swHwFoot{position:relative;margin-top:10px;font:10.5px/1.45 'IBM Plex Mono',monospace;color:#8e9baa}
#sweatLayer .swCard{position:relative;overflow:hidden;border:1px solid #1f2731;border-radius:18px;padding:14px;margin-bottom:12px;background:linear-gradient(180deg,#121820,#0e131a)}
#sweatLayer .swCard.live{border-color:rgba(255,75,92,.45);box-shadow:0 0 22px rgba(255,75,92,.12)}
#sweatLayer .swCard.hw{border-color:rgba(242,208,103,.55)}
#sweatLayer .swHead{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}
#sweatLayer .swHL{min-width:0}
#sweatLayer .swName{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:19px;line-height:1.1;overflow-wrap:anywhere}
#sweatLayer .swMeta{font:11px 'IBM Plex Mono',monospace;color:#8e9baa;margin-top:4px}
#sweatLayer .swMoney{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;margin-top:9px;font-size:13px;color:#9aa7b4}
#sweatLayer .swMoney b{color:#e6edf3;font-variant-numeric:tabular-nums}#sweatLayer .swMoney b.gold{color:#FFF2BD;font-size:16px}#sweatLayer .swMoney .arw{color:#4a5562}
#sweatLayer .swMoney.none{font:11.5px 'IBM Plex Mono',monospace}
#sweatLayer .swTally{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#sweatLayer .swTally span{font:700 10px 'IBM Plex Mono',monospace;letter-spacing:.06em;padding:4px 7px;border-radius:999px;background:#1a212a;color:#9aa7b4}
#sweatLayer .swTally .w{background:rgba(47,163,107,.16);color:#7CF0B4}#sweatLayer .swTally .l{background:rgba(224,90,71,.16);color:#ff8a7a}
#sweatLayer .swDial{position:relative;width:96px;height:96px;flex:none}#sweatLayer .swDial.big{width:118px;height:118px}
#sweatLayer .swDial svg{width:100%;height:100%;transform:rotate(-90deg)}
#sweatLayer .swTrack{fill:none;stroke:#1f2731;stroke-width:9}
#sweatLayer .swArc{fill:none;stroke-width:9;stroke-linecap:round;transition:stroke-dashoffset 1s cubic-bezier(.2,.9,.2,1)}
#sweatLayer .swDial.hot .swArc{filter:drop-shadow(0 0 5px rgba(124,240,180,.45))}#sweatLayer .swDial.warm .swArc{filter:drop-shadow(0 0 5px rgba(242,208,103,.4))}
#sweatLayer .swDialV{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
#sweatLayer .swDialV b{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:30px;line-height:.9;font-variant-numeric:tabular-nums}#sweatLayer .swDial.big .swDialV b{font-size:36px}
#sweatLayer .swDialV b i{font-style:normal;font-size:.5em;margin-left:1px;color:#9aa7b4}
#sweatLayer .swDialV small{font:700 7.5px 'IBM Plex Mono',monospace;letter-spacing:.14em;color:#7d8a97;margin-top:3px}
#sweatLayer .swDialV em{font-style:normal;font:700 9.5px 'IBM Plex Mono',monospace;margin-top:3px}
#sweatLayer .up{color:#7CF0B4}#sweatLayer .dn{color:#ff8a7a}
#sweatLayer .swDial.cash .swDialV b{color:#7CF0B4}#sweatLayer .swDial.bust .swDialV b{color:#6b7682}
#sweatLayer .swLanes{display:grid;gap:7px;margin-top:12px}
#sweatLayer .swLane{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:start;padding:10px 11px;border-radius:12px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.05);border-left:3px solid #2a323c}
#sweatLayer .swLane.live{border-left-color:#ff4b5c;background:rgba(255,75,92,.06)}#sweatLayer .swLane.won{border-left-color:#2FA36B}
#sweatLayer .swLane.lost{border-left-color:#E05A47;opacity:.75}#sweatLayer .swLane.push{border-left-color:#7d8a97}#sweatLayer .swLane.pre{opacity:.86}
#sweatLayer .swSpt{font:800 9.5px 'IBM Plex Mono',monospace;letter-spacing:.06em;padding:5px 0;border-radius:6px;color:#0b0f14;text-align:center;display:inline-block;min-width:40px}
#sweatLayer .swHwLeg .swSpt{min-width:0;padding:5px 7px}
.sp-nba{background:#ff9d5c}.sp-nhl{background:#9fd3ff}.sp-ncaab{background:#c7a6ff}.sp-nfl{background:#8fe39b}.sp-ncaaf{background:#ffd27a}.sp-mlb{background:#ff8fa3}
#sweatLayer .swLegM{min-width:0}
#sweatLayer .swPick{font-weight:800;font-size:14.5px;line-height:1.25;overflow-wrap:anywhere}#sweatLayer .swPr{font:600 12px 'IBM Plex Mono',monospace;color:#F2D067}
#sweatLayer .swGame{font:11px 'IBM Plex Mono',monospace;color:#8e9baa;margin-top:3px}
#sweatLayer .swLane.live .swGame{color:#e6edf3}#sweatLayer .swSc b{color:#FFE066;font-size:1.12em}#sweatLayer .swClk{color:#7FDBFF;font-weight:700}#sweatLayer .swFin{color:#c9d4de;font-weight:700}
#sweatLayer .swLate{color:#ffb38a}
#sweatLayer .swBar{height:6px;border-radius:3px;background:#1f2731;overflow:hidden;margin-top:7px}
#sweatLayer .swBar i{display:block;height:100%;border-radius:3px;transition:width .8s ease}
#sweatLayer .swBar.swMid{position:relative}#sweatLayer .swBar.swMid:after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:#e6edf3;opacity:.7}
#sweatLayer .swBar i.ok{background:linear-gradient(90deg,#2FA36B,#7CF0B4)}#sweatLayer .swBar i.run{background:linear-gradient(90deg,#C9962A,#F2D067)}#sweatLayer .swBar i.cold{background:linear-gradient(90deg,#b8432f,#ff8a7a)}#sweatLayer .swBar i.cool{background:#7FDBFF}
#sweatLayer .swBarT{font:10.5px 'IBM Plex Mono',monospace;color:#9aa7b4;margin-top:4px}#sweatLayer .swBarT b{color:#e6edf3}#sweatLayer .swBarT.dim{color:#6b7682}
#sweatLayer .swBadge{font:800 10px 'IBM Plex Mono',monospace;letter-spacing:.06em;padding:5px 7px;border-radius:7px;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
#sweatLayer .swBadge.won{background:rgba(47,163,107,.18);color:#7CF0B4}#sweatLayer .swBadge.lost{background:rgba(224,90,71,.18);color:#ff8a7a}
#sweatLayer .swBadge.push{background:#1a212a;color:#9aa7b4}#sweatLayer .swBadge.live{background:rgba(255,75,92,.16);color:#ff6b72}#sweatLayer .swBadge.pre{background:#1a212a;color:#F2D067}
#sweatLayer .swOpen{margin-top:10px;background:none;border:0;color:#7FDBFF;font:600 11px 'IBM Plex Mono',monospace;cursor:pointer;padding:4px 0}
#sweatLayer .swCard.done{padding:12px 14px}#sweatLayer .swCard.done .swDial{width:78px;height:78px}#sweatLayer .swCard.done .swDialV b{font-size:22px}
#sweatLayer .swCard.done.bust{filter:saturate(.35)}
#sweatLayer .swStamp{position:absolute;right:104px;top:14px;transform:rotate(-9deg);font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px;letter-spacing:.08em;padding:2px 9px;border:3px solid;border-radius:7px;opacity:.9;pointer-events:none}
#sweatLayer .swStamp.cash{color:#2FA36B;border-color:#2FA36B}#sweatLayer .swStamp.bust{color:#E05A47;border-color:#E05A47}
#sweatLayer .swEmpty{padding:22px 16px;border:1px dashed #2a323c;border-radius:16px;color:#9aa7b4;font-size:14px;line-height:1.5;text-align:center}
#sweatLayer .swEmpty b{display:block;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px;color:#e6edf3;margin-bottom:4px}
#sweatLayer .swNote{font:11px/1.5 'IBM Plex Mono',monospace;color:#7d8a97;margin:6px 0}#sweatLayer .swNote a{color:#7FDBFF}
#sweatLayer .swFoot{margin-top:16px;font:10.5px/1.6 'IBM Plex Mono',monospace;color:#6b7682;text-align:center}
.sweatTabBtn,.sweatQBtn{position:relative}.sweatTabBtn .swDot,.sweatQBtn .swDot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff4b5c;margin-left:5px;vertical-align:1px;box-shadow:0 0 6px #ff4b5c}
@media (max-width:380px){#sweatLayer .swStat b{font-size:18px}#sweatLayer .swDial.big{width:104px;height:104px}#sweatLayer .swDial.big .swDialV b{font-size:31px}}
@media (prefers-reduced-motion:reduce){#sweatLayer .swHw:before,#sweatLayer .swLive i,#sweatLayer .swBadge.live i,#sweatLayer .swHwTag i{animation:none}#sweatLayer .swArc,#sweatLayer .swBar i{transition:none}}`;document.head.appendChild(s);}
function sweatAgo(ts){if(!ts)return'not yet';const s=Math.max(0,Math.round((Date.now()-ts)/1000));return s<60?s+'s ago':Math.round(s/60)+' min ago';}
function sweatHtml(D){const now=new Date(),tz=typeof APP_TZ!=='undefined'?APP_TZ:undefined;const clock=now.toLocaleTimeString('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'})+'<br>'+now.toLocaleDateString('en-US',{timeZone:tz,weekday:'short',month:'short',day:'numeric'});
  const T=D.tot;const hw=D.open.filter(v=>v.hedge&&v.hedge.window);
  const live=T.live?`<div class="swLive"><i></i>${T.live} LEG${T.live>1?'S':''} IN PLAY</div>`:`<div class="swLive calm"><i></i>${D.open.length?'NOTHING LIVE RIGHT NOW':'QUIET'}</div>`;
  const strip=`<div class="swStrip"><div class="swStat"><small>Open</small><b>${T.open}</b></div><div class="swStat"><small>Riding</small><b>${T.staked?swMoney(T.riding):'—'}</b></div><div class="swStat"><small>Could collect</small><b class="gold">${T.staked?swMoney(T.collect):'—'}</b></div></div>`;
  const notes=[];if(D.stale)notes.push(`${D.stale} older ticket${D.stale>1?'s are':' is'} still waiting on a grade. <a href="#" onclick="sweatToTickets();return false">My Tickets</a>`);
  if(D.systems&&!SWEAT.all)notes.push(`${D.systems} tracked system ticket${D.systems>1?'s are':' is'} live too. <a href="#" onclick="sweatShowAll(true);return false">Show them</a>`);
  if(SWEAT.all)notes.push(`Showing tracked systems too. <a href="#" onclick="sweatShowAll(false);return false">Just mine</a>`);
  return`<div class="sw"><div class="edge-bar"><button type="button" class="edge-x swX" aria-label="Close the Sweat Board" onclick="sweatClose()">✕</button></div><div class="swTop"><div style="flex:1"><div class="swTitle">Sweat <span>Board</span></div>${live}</div><div class="swClock">${clock}</div></div>
  ${strip}${hw.length?hw.map(sweatHedgeHtml).join(''):''}
  <div class="swH">Open tickets · ${D.open.length}</div>
  ${D.open.length?D.open.map(v=>sweatCardHtml(v,false)).join(''):`<div class="swEmpty"><b>Nothing to sweat</b>Track a ticket from the Forge or paste one into Intake, and it shows up here live.</div>`}
  ${notes.map(n=>`<div class="swNote">${n}</div>`).join('')}
  ${D.settled.length?`<div class="swH">Settled · last day</div>${D.settled.map(v=>sweatCardHtml(v,true)).join('')}`:''}
  <div class="swFoot">Scores refresh every 30 seconds while this is open · last pull ${sweatAgo(SWEAT.lastPull)}<br>For tracking only. TheDesk places no bets. 21+</div></div>`;}
function sweatRender(force){if(typeof document==='undefined')return;const box=document.getElementById('sweatLayer');if(!box)return;let D;
  try{D=sweatData();}catch(e){console.warn('sweat data',e);D={open:[],settled:[],stale:0,systems:0,tot:sweatTotals([])};}
  const html=sweatHtml(D);if(!force&&html===SWEAT.sig)return D;SWEAT.sig=html;const y=box.scrollTop;box.innerHTML=html;box.scrollTop=y;
  /* each dial sweeps from where it last stood to where it is now */
  const arcs=[...box.querySelectorAll('.swArc[data-to]')];const go=()=>arcs.forEach(a=>{a.style.strokeDashoffset=a.getAttribute('data-to');SWEAT.prev[a.getAttribute('data-id')]=a.getAttribute('data-to');});
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(go));else go();
  /* one buzz the first time a ticket's last leg goes live */
  D.open.forEach(v=>{if(v.hedge&&v.hedge.window&&v.hedge.live&&!SWEAT.buzzed[v.id]){SWEAT.buzzed[v.id]=1;try{if(navigator.vibrate)navigator.vibrate([90,60,90]);}catch(e){}}});
  return D;}
/* one pull at a time: a second caller waits on the pull already running instead of skipping it */
function sweatPull(){if(SWEAT.pulling)return SWEAT.pulling;
  SWEAT.pulling=(async()=>{try{if(typeof mgRefresh==='function')await mgRefresh(true);
      /* a pull the page already had running makes mgRefresh return at once: wait for that one to land */
      for(let i=0;i<40&&typeof MG_BUSY!=='undefined'&&MG_BUSY;i++)await new Promise(r=>setTimeout(r,250));SWEAT.lastPull=Date.now();}catch(e){console.warn('sweat pull',e);}
    finally{SWEAT.pulling=null;}sweatRender(true);sweatBadge();})();return SWEAT.pulling;}
async function sweatWake(){try{if(navigator.wakeLock&&navigator.wakeLock.request&&!SWEAT.lock){SWEAT.lock=await navigator.wakeLock.request('screen');}}catch(e){SWEAT.lock=null;}}
function sweatVis(){if(!document.getElementById('sweatLayer'))return;if(document.visibilityState==='visible'){SWEAT.lock=null;sweatWake();if(Date.now()-SWEAT.lastPull>SWEAT_PULL_MS)sweatPull();}}
function sweatOpen(){if(typeof document==='undefined')return;sweatCss();let box=document.getElementById('sweatLayer');
  if(!box){box=document.createElement('div');box.id='sweatLayer';box.setAttribute('role','dialog');box.setAttribute('aria-label','Sweat Board');document.body.appendChild(box);}
  SWEAT.sig='';sweatRender(true);sweatPull();sweatWake();document.addEventListener('visibilitychange',sweatVis);
  clearInterval(SWEAT.timer);clearInterval(SWEAT.pull);
  SWEAT.timer=setInterval(()=>{if(document.visibilityState!=='hidden'&&!(typeof deskTyping==='function'&&deskTyping()))sweatRender();},SWEAT_PAINT_MS);
  SWEAT.pull=setInterval(()=>{if(document.visibilityState!=='hidden')sweatPull();},SWEAT_PULL_MS);
  try{if(history.replaceState&&!/[?&]sweat=1/.test(location.search))history.replaceState(null,'',location.pathname+(location.search?location.search+'&':'?')+'sweat=1'+location.hash);}catch(e){}
  return box;}
function sweatClose(){const box=document.getElementById('sweatLayer');if(box)box.remove();clearInterval(SWEAT.timer);clearInterval(SWEAT.pull);SWEAT.timer=SWEAT.pull=null;SWEAT.sig='';
  document.removeEventListener('visibilitychange',sweatVis);try{if(SWEAT.lock&&SWEAT.lock.release)SWEAT.lock.release();}catch(e){}SWEAT.lock=null;
  try{if(history.replaceState)history.replaceState(null,'',location.pathname+location.search.replace(/([?&])sweat=1(&|$)/,(m,a,b)=>b?a:'').replace(/\?$/,'')+location.hash);}catch(e){}}
function sweatShowAll(on){SWEAT.all=!!on;sweatRender(true);}
function sweatToTickets(){sweatClose();try{if(typeof deckClose==='function'&&document.getElementById('deckLayer'))deckClose();}catch(e){}
  try{const b=[...document.querySelectorAll('nav button')].find(x=>/tab\('tickets'/.test(x.getAttribute('onclick')||''));if(typeof tab==='function')tab('tickets',b||null);}catch(e){}}
function sweatOpenTicket(id){if(typeof openTicketSheet==='function')openTicketSheet(id);}
/* the 📡 Sweat tab: a red dot while a leg is live */
function sweatBadge(){if(typeof document==='undefined')return;const bs=[...document.querySelectorAll('.sweatTabBtn,.sweatQBtn')];if(!bs.length)return;let live=0,open=0;
  try{(get(LS.locked,[])||[]).forEach(t=>{if(!t||t.archived||!sweatMine(t)||!sweatRecent(t))return;let alive=true;try{alive=mgTicketOpen(t);}catch(e){}if(!alive)return;open++;
    (t.legs||[]).forEach(l=>{try{if(gradeLeg(l,t.date).live)live++;}catch(e){}});});}catch(e){}
  const tip=open?open+' open ticket'+(open>1?'s':'')+(live?', '+live+' leg'+(live>1?'s':'')+' live':''):'No open tickets';
  bs.forEach(b=>{b.innerHTML='📡 Sweat'+(live?'<span class="swDot" aria-label="live"></span>':'');b.title=tip;});}
/* on a phone the header's extra buttons are hidden (only the bottom bar's five tabs show), so the board also rides in the
   quick row under Refresh everything, next to ☀ Command Deck and 📋 Paste shots, which desk-snap.js shows on phones only */
function sweatQuick(n){const q=document.getElementById('snapQuick');
  if(!q){if((n||0)<6)setTimeout(()=>sweatQuick((n||0)+1),500);return;}
  if(q.querySelector('.sweatQBtn'))return;const b=document.createElement('button');b.type='button';b.className='sweatQBtn';b.textContent='📡 Sweat';b.onclick=()=>sweatOpen();
  q.insertBefore(b,q.querySelector('.snapQPaste'));sweatBadge();}
function sweatBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&]bg=1/.test(location.search||''))return;sweatCss();
  try{const nav=document.querySelector('header nav');if(nav&&!nav.querySelector('.sweatTabBtn')){const b=document.createElement('button');b.className='sweatTabBtn';b.type='button';b.textContent='📡 Sweat';b.onclick=()=>sweatOpen();
      const after=nav.querySelector('.snapTabBtn')||nav.querySelector('.deckTabBtn');nav.insertBefore(b,after?after.nextSibling:nav.firstChild);}}catch(e){}
  try{sweatQuick(0);}catch(e){}sweatBadge();setInterval(()=>{if(document.visibilityState!=='hidden')sweatBadge();},60e3);
  if(/[?&]sweat=1/.test(location.search||'')||location.hash==='#sweat')sweatOpen();}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(sweatBoot,0));else setTimeout(sweatBoot,0);}
if(typeof module!=='undefined'&&module.exports)module.exports={sweatPre,sweatTone,sweatHedgeState,sweatHedgeEV,sweatOrder,sweatTotals};
