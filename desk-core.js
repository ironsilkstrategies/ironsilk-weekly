/* ═══ THEDESK CORE (v2.31) ════════════════════════════════════════════════════
   Loaded on every page after shared.js and the sport engine. Holds the rules
   that decide what is OFFICIAL, who gets which pick, the one bankroll, and the
   daily process (grade → intake → master eval/freeze → publish → results).

   1. CONFIDENCE METER — every character call gets a calibrated % to win.
   2. THE 70% RULE — only calls at or above the floor are official: graded in
      the records, eligible for parlays, the Best card and the VIP card.
      Everything else is still graded quietly so the characters keep learning.
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── 1 · CONFIDENCE ──────────────────────────────────────────────────────────
   base  = the side's chance from the Sim (its calibrated, market-blended number)
           averaged with the book price's no-vig chance.
   skill = the character's own record AGAINST that base, in this exact genre:
           sport × market × favorite/dog (or over/under), sport × market, home or
           road, the team it's on, the situations it's in (rest, travel, weather,
           head-to-head, talent…), and overall — each shrunk by 30 games and
           learned only from earlier days.
   cal   = a calibration map per market, fit on graded history with monotone
           bins, so "70%" has to have actually hit 70%.
   caps  = a blocked lane or a blacklisted spot caps it at 55% (never official). */
const CONF_KEY='d4.conf',CONF_FLOOR_KEY='d4.conffloor',CONF_K=30;
const CONF_FLOOR_DEF={ml:0.70,spread:0.70,total:0.60};   /* v2.72 · totals: the book prices both sides near 52%, so a 70% total almost never exists — 60% is their bar */
const CONF_TAGS=new Set(['b2b','oppb2b','restedge','3in4','opp3in4','road3','shortweek','offbye','oppshort','oppoffbye','restplus','hot5','cold5','divgame','westearly','westnight','eastnight',
  'talent+','talent-','mismatch+','mismatch-','qbstar','qbbust','oppqbstar','oppqbbust','qbfading','goaliestar','goaliebust','oppgoaliestar','oppgoaliebust','offedge','defedge',
  'homedog','roadfav','key3','key7','bigline','hitot','lotot','pythlucky','pythunlucky','wind15','cold32','dome','h2hedge','h2hfade','bigfav','longdog']);
/* v3.5.43 · Nov 30: CHRIS'S 70/65. From Nov 30 on, every market starts at 70% (totals too: the 60% totals bar is gone, and a
   floor saved in Settings can't sit under 70), a sport with no 70% call that day drops to 65%, and it stops there: the
   second step down to 60% is retired. Earlier days keep the floors their calls were graded under, so past records don't move. */
const CONF_7065_FROM='2026-11-30',CONF_7065_MIN=0.70;
/* v3.5.48 · Nov 30, 3:46 PM, CHRIS: "62". From the Dec 1 card the official bar is 62% on the honest number (the confidence after the
   honest standard and the gut-call cap) in every market, with no step-down: 70/65 plus the cap left 31 official picks in week one's
   replay; this rule, replayed on the same week as shipped, 71 (41-23, +5.17u, claimed 65.8%, hit 64.1%). Under 70% a call still has to be priced -150 or longer
   and worth its price (confPays, on the same honest number). Nov 30 and earlier keep the floors they were graded under. A floor dialed
   in Settings from Dec 1 on counts at 62% or higher (each market remembers the day it was set); one saved before Dec 1 doesn't. */
const CONF_62_FROM='2026-12-01',CONF_62=0.62;
const conf62From=()=>(typeof window!=='undefined'&&window.__F62_FROM__)||CONF_62_FROM;
function confFloor(m,d){m=m==='moneyline'?'ml':m;const F=roGet(CONF_FLOOR_KEY,null)||{};const v=+F[m];
  if(d==null){try{d=today();}catch(e){d='';}}const dd=String(d||'').slice(0,10);
  if(dd>=conf62From())return v>=CONF_62-1e-9&&v<=0.95&&String(F[m+'_d']||'')>=conf62From()?v:CONF_62;
  const f=v>=0.5&&v<=0.95?v:(CONF_FLOOR_DEF[m]||0.70);return dd>=CONF_7065_FROM?Math.max(f,CONF_7065_MIN):f;}
/* v3.5.52 · Dec 4: the cards still said "70%+" after the bar moved to 62% on Dec 1. Every label now reads the day's own floor. */
function floorPct(d){try{return Math.round(confFloor('ml',d)*100);}catch(e){return 62;}}
function confRole(x){if(x.market==='total')return x.side==='over'?'over':'under';const p=x.price!=null&&isFinite(+x.price)?+x.price:null;if(p!=null)return p<0?'fav':'dog';
  const l=x.line!=null&&isFinite(+x.line)?+x.line:null;return l!=null?(l<0?'fav':'dog'):'na';}
function confTeam(x){if(x.market==='total')return null;const g=String(x.game||'').split('@');return x.side==='home'?g[1]:x.side==='away'?g[0]:null;}
const confVenue=x=>x.market==='total'?'tot':x.side==='home'?'home':'road';
const confMkt=p=>p==null||!isFinite(+p)||+p===0?null:imp(+p)*0.955+0.0225;
/* the Sim's chance for THIS call's side, only when it priced the same line */
function confSideP(x,sim){if(!sim||sim.market!==x.market)return null;const ps=sim.pUsed!=null?sim.pUsed:sim.simP;if(ps==null||!isFinite(ps))return null;
  if(x.market==='spread'&&sim.line!=null&&x.line!=null){const sl=sim.side===x.side?+sim.line:-(+sim.line);if(Math.abs(sl-(+x.line))>0.01)return null;}
  if(x.market==='total'&&sim.line!=null&&x.line!=null&&Math.abs(+sim.line-(+x.line))>0.01)return null;
  return sim.side===x.side?ps:1-ps;}
function confBase(x,sim){const p0=confSideP(x,sim),pm=confMkt(x.price);const b=p0!=null&&pm!=null?0.5*p0+0.5*pm:p0!=null?p0:pm;return b==null?null:Math.max(0.03,Math.min(0.97,b));}
function confKeys(x){const v=x.voice,sp=x.sp,m=x.market,t=confTeam(x);
  const K=[[v+'|'+sp+'|'+m+'|'+confRole(x),1],[v+'|'+sp+'|'+m,0.5],[v,0.25],[v+'|'+sp+'|'+m+'|'+confVenue(x),0.5]];
  if(t)K.push([v+'|'+sp+'|t:'+t,0.5]);(Array.isArray(x.f)?x.f:[]).forEach(f=>{if(CONF_TAGS.has(f))K.push([v+'|'+sp+'|f:'+f,0.25]);});return K;}
function confRaw(x,base,skill){let z=logit(base);const why=[];
  confKeys(x).forEach(([k,w])=>{const o=skill[k];if(!o||!o[1])return;const r=o[0]/(o[1]+CONF_K);const d=Math.max(-0.6,Math.min(0.6,w*r/(base*(1-base))));z+=d;
    if(o[1]>=8&&Math.abs(r)>=0.025)why.push({k,r:+r.toFixed(3),n:o[1],d:+d.toFixed(3)});});
  return{raw:sigm(z),why:why.sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))};}
/* monotone calibration bins (pool-adjacent-violators), shrunk toward the raw number */
const CONF_EDGES=[0,0.4,0.45,0.5,0.55,0.6,0.65,0.7,0.75,0.8,0.85,0.9,0.95,1.0001];
const confFreshBins=()=>CONF_EDGES.slice(0,-1).map((lo,i)=>({lo,hi:CONF_EDGES[i+1],w:0,n:0,s:0}));
function confPav(bins){const B=bins.filter(b=>b.n>0).map(b=>({...b}));let i=0;
  while(i<B.length-1){if(B[i].w/B[i].n>B[i+1].w/B[i+1].n){B[i]={lo:B[i].lo,hi:B[i+1].hi,w:B[i].w+B[i+1].w,n:B[i].n+B[i+1].n,s:B[i].s+B[i+1].s};B.splice(i+1,1);if(i)i--;}else i++;}
  return B.map(b=>({lo:b.lo,hi:b.hi,w:b.w,n:b.n,s:+b.s.toFixed(3)}));}
function confCalApply(B,raw){if(!B||!B.length)return raw;const b=B.find(b=>raw>=b.lo&&raw<b.hi)||(raw<B[0].lo?B[0]:B[B.length-1]);return(b.w+40*raw)/(b.n+40);}
function confSims(V){const M=new Map();V.forEach(x=>{if(x.voice==='Sim'&&(x.simP!=null||x.pUsed!=null))M.set(x.sp+'|'+x.game+'|'+String(x.date).slice(0,10)+'|'+x.market,x);});return M;}
/* rebuild the model from every graded call (time-ordered), and give older calls a
   retro confidence ("cfr") computed only from what was known before their day */
function confRebuild(force){return genDrain(confRebuildG(force));}
/* v2.80 · a generator so the autopilot and the master evaluation can run it sliced; the ledger is written back by id at
   the end (re-read fresh), so calls logged while it was working are never overwritten */
function* confRebuildG(force){const C0=get(CONF_KEY,null);const V=roGet(VOICES_KEY,[])||[];let gN=0;V.forEach(x=>{if(x.graded)gN++;});const sig=V.length+'|'+gN;
  if(!force&&C0&&C0.sig===sig&&Date.now()-C0.ts<6*36e5)return C0;const CFR=new Map();
  const sims=confSims(V);const rows=[];
  V.forEach(x=>{if(!CHARS[x.voice]||!x.graded||x.hit==null||x.push||confPre(x)||(typeof inputsBroken==='function'&&inputsBroken(x)))return;const d=String(x.date).slice(0,10);const base=confBase(x,sims.get(x.sp+'|'+x.game+'|'+d+'|'+x.market));if(base==null)return;rows.push({x,d,base,hit:x.hit?1:0});});
  rows.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const skill={},bins={ml:confFreshBins(),spread:confFreshBins(),total:confFreshBins()};let changed=0,j=0;
  while(j<rows.length){yield;const d=rows[j].d,day=[];while(j<rows.length&&rows[j].d===d)day.push(rows[j++]);
    const cal={ml:confPav(bins.ml),spread:confPav(bins.spread),total:confPav(bins.total)};
    day.forEach(r=>{r.raw=confRaw(r.x,r.base,skill).raw;if(r.x.cf==null){const c=+confCalApply(cal[r.x.market],r.raw).toFixed(4);if(r.x.cfr!==c){CFR.set(r.x.id,c);changed++;}}});
    day.forEach(r=>{confKeys(r.x).forEach(([k])=>{const o=skill[k]||(skill[k]=[0,0]);o[0]+=r.hit-r.base;o[1]++;});
      const B=bins[r.x.market];if(B){const b=B.find(b=>r.raw>=b.lo&&r.raw<b.hi);if(b){b.w+=r.hit;b.n++;b.s+=r.raw;}}});}
  const sk={};Object.entries(skill).forEach(([k,o])=>{sk[k]=[+o[0].toFixed(3),o[1]];});
  const M={v:1,rule:2,ts:Date.now(),sig,n:rows.length,skill:sk,cal:{ml:confPav(bins.ml),spread:confPav(bins.spread),total:confPav(bins.total)}};
  set(CONF_KEY,M);CONF_M=null;if(changed){const V2=get(VOICES_KEY,[])||[];let w=0;V2.forEach(x=>{if(x&&x.cf==null&&CFR.has(x.id)){const c=CFR.get(x.id);if(x.cfr!==c){x.cfr=c;w++;}}});if(w)set(VOICES_KEY,V2);}return M;}
let CONF_M=null;
function confModel(){if(!CONF_M||Date.now()-CONF_M.t>60e3){let M=get(CONF_KEY,null);if(!M||!M.skill||M.rule!==2)M=confRebuild(true);CONF_M={t:Date.now(),M};}return CONF_M.M;}
/* ideology knobs: a character can be switched off per sport/market (see IDEOLOGY) */
function confKnobOk(x){try{const K=get('d4.ideoknobs',null)||{};const o=K[x.voice];if(!o)return true;if(o.off)return false;
  if(o.mk&&o.mk[x.market]===false)return false;if(o.sp&&o.sp[x.sp]===false)return false;return true;}catch(e){return true;}}
function confFor(x,sim){const M=confModel();const base=confBase(x,sim);if(base==null)return null;const R=confRaw(x,base,M.skill||{});
  let cf=confCalApply((M.cal||{})[x.market],R.raw);const flags=[];
  try{if(typeof cpAdjust==='function'){const a=cpAdjust(x,sim,base,cf);if(a!=null){cf=a;flags.push('its own confidence recipe');}}}catch(e){}   /* v3.5.61 · the Confidence Protocol (desk-retreat.js): only once adopted, only for calls after that day */
  try{const lk=laneKey(x.sp,x.market,x.side,x.price,x.line);if(lk&&laneStatus(lk,x.voice)==='blocked'){cf=Math.min(cf,0.55);flags.push('lane blocked: '+laneName(lk));}}catch(e){}
  try{const F=charFeel(x);if(F&&F.black){cf=Math.min(cf,0.55);flags.push('blacklisted: '+F.black.lab+' '+F.black.rec);}}catch(e){}
  if(!confKnobOk(x))flags.push('switched off in its ideology');
  return{cf:+cf.toFixed(4),base:+base.toFixed(4),raw:+R.raw.toFixed(4),why:R.why.slice(0,4),flags};}
/* stamp every pre-game call as it's logged (frozen with the master evaluation) */
function confStamp(calls){const sim={};calls.forEach(c=>{if(c.voice==='Sim')sim[c.market]=c;});
  calls.forEach(c=>{if(!CHARS[c.voice])return;let r=null;try{r=confFor(c,sim[c.market]);}catch(e){}if(!r)return;c.cf=r.cf;c.cfb=r.base;if(r.cfl!=null){c.cfl=r.cfl;c.cfown=1;}else{delete c.cfl;delete c.cfown;}if(r.cfu!=null)c.cfu=r.cfu;else delete c.cfu;
    c.cfw=r.why.map(w=>w.k.split('|').slice(1).join(' ')+' '+(w.d>0?'+':'')+Math.round(w.d*100)/100);if(r.flags.length)c.cff=r.flags;else delete c.cff;if(!confKnobOk(c))c.kof=1;else delete c.kof;});}
const confOf=x=>x&&x.cf!=null?x.cf:x&&x.cfr!=null?x.cfr:null;
/* OFFICIAL = at or above the floor for its market, not capped, not switched off —
   v2.32 · and a real bet: it carries a book price (a sim-only lean can't be taken),
   and it isn't a preseason / exhibition game (tracked for learning only) */
const confPre=x=>!!(x&&(x.pre||(typeof seasonPre==='function'&&seasonPre(x.sp,x.date))));
const confPriced=x=>x&&x.price!=null&&x.price!==''&&(typeof amerOk==='function'?amerOk(x.price)!=null:isFinite(+x.price)&&Math.abs(+x.price)>=100);
/* v2.43 · SPORT FALLBACK FLOOR — the 70% rule stands. On a day a sport has NO 70% call
   (priced, not preseason, not switched off), that sport's floor drops to 65% for that day.
   Counted from Oct 17 on: every earlier day keeps the floor its calls were graded under,
   so past records don't move. Props keep their own 70% rule. */
const CONF_FALLBACK=0.65,CONF_FALLBACK_FROM='2026-10-17';let CONF_FB_C=null;
function confHas70(){const V=roGet(VOICES_KEY,[],30e3)||[];const last=V.length?V[V.length-1]:null;const sig=V.length+'|'+(last?last.id+'|'+(last.cf==null?'':last.cf):'');
  if(CONF_FB_C&&CONF_FB_C.sig===sig&&Date.now()-CONF_FB_C.ts<30e3)return CONF_FB_C.S;const S=new Set();
  V.forEach(c=>{if(!c||!CHARS[c.voice]||META_VOICES.has(c.voice))return;const d=String(c.date||'').slice(0,10);if(d<CONF_FALLBACK_FROM)return;const cf=confOf(c);
    if(cf==null||cf<confFloor(c.market,d)-1e-9||c.kof||!confPriced(c)||confPre(c)||!confPays(c))return;S.add(c.sp+'|'+d);});
  CONF_FB_C={sig,ts:Date.now(),S};return S;}
/* v2.47.2 · a second step down, from Oct 18: a sport with no 65% call either plays its 60% calls that day */
const CONF_FALLBACK2=0.60,CONF_FALLBACK2_FROM='2026-10-18';let CONF_FB2_C=null;
function confHas65(){const V=roGet(VOICES_KEY,[],30e3)||[];const sig=V.length+'|'+(V.length?V[V.length-1].id+'|'+V[V.length-1].cf:'');if(CONF_FB2_C&&CONF_FB2_C.sig===sig&&Date.now()-CONF_FB2_C.ts<30e3)return CONF_FB2_C.S;const S=new Set();
  V.forEach(c=>{if(!c||!CHARS[c.voice]||META_VOICES.has(c.voice))return;const d=String(c.date||'').slice(0,10);if(d<CONF_FALLBACK2_FROM)return;const cf=confOf(c);
    if(cf==null||cf<CONF_FALLBACK-1e-9||c.kof||!confPriced(c)||confPre(c)||!confPays(c))return;S.add(c.sp+'|'+d);});CONF_FB2_C={sig,ts:Date.now(),S};return S;}
function confFloorFor(x){const d=String((x&&x.date)||'').slice(0,10);const base=confFloor(x&&x.market,d||undefined);if(!x||!x.sp||!d||d<CONF_FALLBACK_FROM)return base;
  if(d>=conf62From())return base;   /* v3.5.48 · 62% everywhere from Dec 1: no sport has to find a 70% call first */
  if(confHas70().has(x.sp+'|'+d))return base;if(d>=CONF_7065_FROM)return Math.min(base,CONF_FALLBACK);   /* v3.5.43 · 65% is the last step from Nov 30 */
  if(d<CONF_FALLBACK2_FROM||confHas65().has(x.sp+'|'+d))return Math.min(base,CONF_FALLBACK);return Math.min(base,CONF_FALLBACK2);}
/* v2.53 · UNDER 70%, A CALL HAS TO PAY. From Oct 24, an official call below 70% must be priced -150 or longer.
   The graded ledger (Oct 2-21, walk-forward confidences): calls at 60-70% priced -150 or shorter went
   57-47 for -18.3 units — a winning record that loses money, because each win pays half a unit. The
   fallback floors (65%, then 60%) were letting exactly that chalk in. 70%+ calls are unchanged. */
const CONF_PAY_FROM='2026-10-24',CONF_PAY_MIN=-150;
/* v2.56 · …and from Oct 25, at ANY confidence, no call is official at a price its own number says loses
   (confidence × payout has to reach 1). On the ledger, official calls priced above their own confidence
   went 85-20 — an 81% record — for -4.8 units. Without them: 256-109, +5.2u instead of +0.4u. */
const CONF_EV_FROM='2026-10-25';
const confEvOk=(x,c,d)=>{const p=+x.price;if(!d||d<CONF_EV_FROM||!isFinite(p)||Math.abs(p)<100)return true;return c*americanToDecimal(p)-1>=-1e-9;};
function confPays(x,c0){const d=String((x&&x.date)||'').slice(0,10);if(!d||d<CONF_PAY_FROM)return true;const c=c0!=null&&isFinite(+c0)&&d>=conf62From()?+c0:confOf(x);if(c==null)return true;   /* v3.5.48 · from Dec 1 the caller's honest number */
  if(!confEvOk(x,c,d))return false;if(c>=0.70-1e-9)return true;
  const p=+x.price;return isFinite(p)&&p>=CONF_PAY_MIN;}
/* ══ v3.5.71 · Dec 11, 9:24 PM, Chris: "Go!" — THE 62% FLOOR READS THE MARKET'S NUMBER ══════════════════════════════════════════════
   The replay of Dec 1–10 (one bet per pick, no heavy moneylines, every other gate the same): on the cast's own number the floor's picks
   said 66%, the market said 60%, and they hit 52.5% (101 picks, 53–48, −16.9u; the born heirs put on 90 of them, 45–45, −19.4u). On the
   market's no-vig number they said 69% and hit 70.4% (179 picks, 126–53, −2.9u). So from Dec 12 a call through the bar (a founder's)
   or the heirs' door is official when the MARKET's no-vig chance for its side is 62% or more: no −150 rule and no EV check (no honest
   number pays the vig; an edge has to come through the Lab's door), and the number the card shows for it is that chance. The heavy
   lane (−500 or shorter, the Simulator's) and every other door keep their own rules; Dec 1–11 stays as it was posted.
   The chance: stamped on the call as it's logged (x.mq, the sharp books' fair price or the book's own two sides without the vig, kept
   current until the game starts), else the day's closing prices, else the line watcher's. No chance, no official pick. */
const CONF_MKT_FROM='2026-12-12';
/* a replay can hold the old rule in place (window.__CONF_MKT_FROM__, like the gut cap's __GUT_FROM__) */
const confMktFrom=()=>{try{const o=typeof window!=='undefined'?window.__CONF_MKT_FROM__:null;return o||CONF_MKT_FROM;}catch(e){return CONF_MKT_FROM;}};
const confMktOn=x=>!!x&&String(x.date||'').slice(0,10)>=confMktFrom()&&!isHeavyML(x);
function confMktOf(x){try{if(!x)return null;const q0=+x.mq;if(x.mq!=null&&isFinite(q0)&&q0>0&&q0<1)return q0;
    const d=String(x.date||'').slice(0,10),m=x.market==='moneyline'?'ml':x.market,sd=x.side,o={home:'away',away:'home',over:'under',under:'over'}[sd];if(!d||!o||!['ml','spread','total'].includes(m))return null;
    const pair=(a,b)=>{const f=typeof fairPair==='function'?fairPair(a,b):null;return f&&f[0]>0&&f[0]<1?f[0]:null;};
    const C=(roGet('d4.closes',null,60e3)||{})[d],g=C&&C[x.sp+'|'+x.game],M=g&&g[m];if(M&&M[sd]&&M[o]){const q=pair(M[sd].close,M[o].close);if(q!=null)return q;}
    const W=(roGet('d4.clv',null,60e3)||{})[d];if(W){const a=W[[x.sp,x.game,m,sd].join('|')],b=W[[x.sp,x.game,m,o].join('|')];if(a&&b&&a.close&&b.close){const q=pair(a.close.price,b.close.price);if(q!=null)return q;}}
    return null;}catch(e){return null;}}
/* which calls the floor decides: a born heir's, and a founder's that no door of its own takes (the Simulator under the heavy lane,
   the Brain on his edge, the gut voices on theirs, the Underdog Spotter, the Lab) */
function confFloorPath(x){try{if(!x||!CHARS[x.voice])return false;if(CHARS[x.voice].kid)return true;if(x.voice==='Lab'||x.voice==='Dog')return false;const hv=String(x.date||'').slice(0,10)>=HV_FROM;
    if(hv&&x.voice==='Brain'&&x.bG!=null)return false;if(hv&&x.voice==='Sim'&&!isHeavyML(x))return false;
    if(x.voice==='Trends'&&x.hG!=null||x.voice==='Coach'&&x.cG!=null||x.voice==='Pred'&&x.oG!=null||x.voice==='Most common'&&x.kG!=null)return false;return true;}catch(e){return false;}}
/* v2.95 · THE HEAVY LANE (Nov 8: "anyone can call a -10000 bet"): a moneyline priced -500 or shorter. From Nov 8 it is never a
   character's official call except the Simulator's — now the heavy-moneyline specialist — and it never counts on a headline
   record (it keeps its own lane). The Simulator's other calls go official only at 80%+: between -350 and +350 its 70%+
   calls went 59-32 (-6.1u), because its confidence is mostly the market's. The Brain goes official on his edge, once proven. */
const HEAVY_ML=-500,HV_FROM='2026-11-08';
const isHeavyML=x=>!!x&&(x.market==='ml'||x.market==='moneyline')&&x.price!=null&&x.price!==''&&isFinite(+x.price)&&Math.abs(+x.price)>=100&&+x.price<=HEAVY_ML;
/* v2.93 · the Coach's clipboard decides how much confidence each call may carry (desk-coach.js) */
/* v3.5.132 · Dec 27 · ONE NUMBER. From the four spots' first day a call judged on its character's own number (or its own spot's rate) is shown,
   ranked and put in tickets on that same number. Since 3.5.130 the bar read the own number while every screen, the three-a-day ranking and the
   public page still went through the older layers on top of it (the market's chance, the earned cap, Memory's nudge), so an official pick at 68%
   could print as 60% or 78% */
const ownNow=x=>{try{return!!(x&&x.cf!=null&&typeof seatOn==='function'&&seatOn(x.date)&&(x.seat||(x.cfown&&typeof ownLiveOn==='function'&&ownLiveOn(x))));}catch(e){return false;}};
const coachOk=x=>ownNow(x)?confOf(x):typeof coachConf==='function'?coachConf(x):confOf(x);
/* ══ v3.5.109 · Dec 24, Chris: "Why are some characters sitting from making predictions on certain games" / "Why do some characters only
   pick props". The Historian, the Underdog Spotter and the Brain only logged a game call when their gut cleared its bar (since Nov 21:
   the Historian 16 game calls and 2,034 props, the Spotter 141, the Brain 170; the Judge 2,571). From LEAN_FROM each of them also logs
   a LEAN on every game it reads where it stays under its bar: graded, in its lanes (Sniper, Steady, Trap read every call) and its book,
   never official, never on a headline record. A lean says so (x.lean). */
const LEAN_FROM='2026-12-25';
const leanOn=d=>{const f=(typeof window!=='undefined'&&window.__LEAN_FROM__)||LEAN_FROM;d=String(d||(typeof today==='function'?today():'')).slice(0,10);return!!d&&d>=f;};
function isOfficial(x){if(x&&x.lean)return false;if(x&&(x.seat||x.sb)&&typeof seatGate==='function'){const z=seatGate(x);if(z!=null)return z;}   /* v3.5.132 · the four spots and their gates (desk-seat.js) */
  if(x&&x.cfown&&typeof ownLiveOn==='function'&&ownLiveOn(x)){if(isHeavyML(x)&&x.voice!=='Sim')return false;const c=confOf(x);return c!=null&&c>=confFloorFor(x)-1e-9&&!x.kof&&confPriced(x)&&!confPre(x);}   /* v3.5.130 · Dec 27, Chris: "Run the card anyway": the character's own number at the floor (desk-own.js) */
  if(x&&typeof accordOn==='function'&&(x.voice==='Banker'&&accordOut(x.date)||CHARS[x.voice]&&CHARS[x.voice].kid&&accordOn(x.date)))return false;   /* v3.5.135 · got this far = no number of its own on this bet: the market's chance no longer opens the door for the Banker, or for a born character its parents gave no read (desk-own.js) */
  if(x&&CHARS[x.voice]&&CHARS[x.voice].kid)return typeof wbOffOk==='function'&&wbOffOk(x);   /* v3.3.0 · a born heir: its own chance at the floor (desk-womb.js) */
  if(x&&String(x.date||'').slice(0,10)>=HV_FROM){if(isHeavyML(x)&&x.voice!=='Sim')return false;
    if(x.voice==='Brain'&&x.bG!=null)return typeof brainOfficial==='function'?brainOfficial(x):false;
    if(x.voice==='Sim'&&!isHeavyML(x)){const c=coachOk(x);return c!=null&&c>=0.80-1e-9&&!x.kof&&confPriced(x)&&!confPre(x)&&confPays(x,c);}}
  if(x&&(x.voice==='Trends'&&x.hG!=null||x.voice==='Coach'&&x.cG!=null||x.voice==='Pred'&&x.oG!=null||x.voice==='Most common'&&x.kG!=null))return coachOk(x)*100>=(x.market==='ml'?75:70)-1e-9&&!x.kof&&confPriced(x)&&!confPre(x);   /* v2.91/v2.93 · the Historian's and the Coach's gut */
  if(x&&x.voice==='Dog'){if(x.dG!=null)return coachOk(x)*100>=(x.market==='ml'?78:70)-1e-9&&!x.kof&&confPriced(x)&&!confPre(x);   /* v2.90 · his gut, not the price */
    return!!(typeof PROB_OK!=='undefined'&&PROB_OK.Dog)&&+x.dEdge>=DOG_ML_EDGE-1e-9&&!x.kof&&confPriced(x)&&!confPre(x);}
  if(confMktOn(x)){const q=confMktOf(x);if(q!=null&&q>=confFloorFor(x)-1e-9&&!x.kof&&confPriced(x)&&!confPre(x))return true;return isCounterPunch(x);}   /* v3.5.71 · from Dec 12, the market's number */
  const c=coachOk(x);if(c!=null&&c>=confFloorFor(x)-1e-9&&!x.kof&&confPriced(x)&&!confPre(x)&&confPays(x,c))return true;
  return isCounterPunch(x);}
/* ══ v2.73 · 🥊 THE COUNTER-PUNCH — conservative by default, aggressive when everything lines up ══════════
   A call under the bar still goes official when ALL of these hit (judged pre-game, then remembered):
     · confidence 64%+ on a side (56%+ on a total)  · the price pays: chance × payout beats the book by 4%+
     · 3+ PROVEN characters (proven record in that sport + bet type) on the same side, none against
     · sharp money isn't on the other side
   Every counter-punch is logged with its own record, so we can see if the aggression earns its keep. */
const CP_KEY='d4.counterpunch',CP_RULE={side:0.64,total:0.56,ev:0.04,proven:3};
const cpId=x=>[x.sp,x.game,String(x.date).slice(0,10),x.voice,x.market].join('|');
function isCounterPunch(x){try{if(!x||!CHARS[x.voice]||META_VOICES.has(x.voice)&&x.voice!=='Brain'||x.kof||!confPriced(x)||confPre(x))return false;
  const L=roGet(CP_KEY,{},20e3)||{};const id=cpId(x);const d=String(x.date).slice(0,10);if(d!==today())return !!L[id];if(L[id])return true;
  const c=confOf(x);if(c==null||c>=confFloorFor(x)-1e-9)return false;if(c<(x.market==='total'?CP_RULE.total:CP_RULE.side))return false;
  if(c*americanToDecimal(x.price)-1<CP_RULE.ev)return false;
  const S=legStrength({sp:x.sp,game:x.game,market:x.market,side:x.side});if(S.on.length<CP_RULE.proven||S.fade.length)return false;
  const V=roGet(VOICES_KEY,[],30e3)||[];const opp={home:'away',away:'home',over:'under',under:'over'}[x.side];
  if(V.some(v=>v.voice==='Consensus'&&v.sp===x.sp&&v.game===x.game&&String(v.date).slice(0,10)===d&&v.market===x.market&&v.side===opp&&/sharp/.test(v.why||'')))return false;
  const g=x.start||(typeof deskGameStart==='function'?deskGameStart(x.sp,x.game):null);if(g&&Date.parse(g)<Date.now())return false;
  const M=get(CP_KEY,{})||{};M[id]={d,sp:x.sp,game:x.game,voice:x.voice,market:x.market,side:x.side,pick:x.pick,price:x.price,cf:c,on:S.on};set(CP_KEY,M);return true;}catch(e){return false;}}
function cpRecordHtml(){const M=get(CP_KEY,{})||{};const V=get(VOICES_KEY,[])||[];const ix={};V.forEach(v=>{if(v&&v.graded)ix[cpId(v)]=v;});let w=0,l=0,u=0;const td=[];
  Object.entries(M).forEach(([id,x])=>{const g=ix[id];if(g&&g.hit!=null){g.hit?w++:l++;u+=g.units||0;}if(x.d===today())td.push(x);});
  return`<div class="tkt"><h3>🥊 Counter-punches</h3><div class="sub">Under the bar, but ${CP_RULE.proven}+ proven characters agree, the price pays ${Math.round(CP_RULE.ev*100)}%+ and sharp money isn't against it.</div>
    <div style="margin-top:4px">Record: <b>${w}-${l}</b> (${u>=0?'+':''}${u.toFixed(1)}u)</div>${td.length?`<div class="mono" style="font-size:10.5px;margin-top:4px">Today: ${td.map(x=>`🥊 ${txtEsc(pkShow(x))} ${tcSgn(x.price)} (${Math.round(x.cf*100)}% · ${x.on.length} proven)`).join(' · ')}</div>`:''}</div>`;}
const confPct=c=>c==null?'—':Math.round(c*100)+'%';
/* calls logged before the meter existed (or locked before it loaded) get their
   confidence once, from what's known now — the pick itself never changes */
function confBackfill(d){d=d||today();const V=get(VOICES_KEY,[])||[];const sims=confSims(V);let n=0;const LT=new Set();
  V.forEach(x=>{if(!CHARS[x.voice]||x.graded||String(x.date).slice(0,10)<dayShift(d,-1))return;let r=null;
    /* v3.5.135 · a call logged before its book posted a price kept the old number for good: once the price is in, it gets its own (never one that's locked or under way) */
    const late=x.cf!=null;if(late){if(x.cfown||x.seat||x.lk||x.kp!=null||typeof accordOn!=='function'||!accordOn(x.date)||!confPriced(x)||typeof ownOf!=='function'||(typeof deskStarted==='function'&&deskStarted(x))||ownOf(x)==null)return;}
    try{r=confFor(x,sims.get(x.sp+'|'+x.game+'|'+String(x.date).slice(0,10)+'|'+x.market));}catch(e){}if(!r)return;
    x.cf=r.cf;x.cfb=r.base;if(r.cfl!=null){x.cfl=r.cfl;x.cfown=1;if(r.cfu!=null)x.cfu=r.cfu;}x.cfw=r.why.map(w=>w.k.split('|').slice(1).join(' ')+' '+(w.d>0?'+':'')+Math.round(w.d*100)/100);if(r.flags.length)x.cff=r.flags;if(!confKnobOk(x))x.kof=1;n++;if(late)LT.add(x.sp+'|'+x.game+'|'+x.date);});
  if(LT.size&&typeof seatMark==='function')try{seatMark(V.filter(x=>x&&!x.graded&&!x.lk&&LT.has(x.sp+'|'+x.game+'|'+x.date)));}catch(e){}   /* (and the gates every own number goes through) */
  if(n)set(VOICES_KEY,V);return n;}
/* every call on a pick today, indexed by sport|game|market|side: the most
   confident OFFICIAL character on it, how many are official, and the best
   confidence of any character (official or not) */
let PCI_C=null,PCI_B=null;
/* v3.5.75 · base: count the calls that were official before the three a day (capBase), so the free Best 3 sees the
   priced official calls it always took, while the characters' own records and the game-row badges keep the cap */
function pickConfIdx(d,base){d=d||today();const OFF=base&&typeof capBase==='function'?capBase:isOfficial;const V=roGet(VOICES_KEY,[],30e3)||[];const sig=d+'|'+V.length+'|'+(V.length?V[V.length-1].id+(V[V.length-1].cf||''):'');
  const PC=OFF===isOfficial?PCI_C:PCI_B;if(PC&&PC.sig===sig&&Date.now()-PC.ts<30e3)return PC.M;const M=new Map();
  V.forEach(c=>{if(String(c.date).slice(0,10)!==d||!CHARS[c.voice]||META_VOICES.has(c.voice)&&!(typeof SHOWN_META!=='undefined'&&SHOWN_META.has(c.voice)))return;const cf=confOf(c);if(cf==null)return;   /* v3.5.70 · a shown meta voice (the Lab) counts: its official picks carry its proven number */
    const k=c.sp+'|'+c.game+'|'+c.market+'|'+c.side;let o=M.get(k);if(!o){o={cf:0,n:0,who:[],mx:0,best:null,mk:0,mkBy:null};M.set(k,o);}if(cf>o.mx)o.mx=cf;
    if(!c.kof&&cf>o.mk&&confPriced(c)&&!confPre(c)){o.mk=cf;o.mkBy=c.voice;}   /* v2.81 · best priced, switched-on confidence (the 📏 floor admission) */
    if(OFF(c)){o.n++;o.who.push(c.voice);if(cf>o.cf){o.cf=cf;o.best=c.voice;}}});
  if(OFF===isOfficial)PCI_C={sig,ts:Date.now(),M};else PCI_B={sig,ts:Date.now(),M};return M;}
const pickConfKey=(x,sp)=>(x.sp||sp)+'|'+x.game+'|'+mkNorm(x.m||x.market)+'|'+(x.sd||x.side);
function pickConf(x,sp,base){const o=pickConfIdx(null,base).get(pickConfKey(x,sp));return o&&o.n?o:null;}
function pickConfAny(x,sp){const o=pickConfIdx().get(pickConfKey(x,sp));return o?o.mx:null;}

/* ── 1b · SELF-SCOUTING: strengths, weak spots, and why the losses happened ── */
const CONF_SP_LAB={mlb:'MLB',nfl:'NFL',ncaaf:'CFB',nhl:'NHL',nba:'NBA',ncaab:'CBB'};
function confKeyLabel(k){const p=k.split('|');if(p.length===1)return'overall';const sp=CONF_SP_LAB[p[1]]||p[1];
  if(p[2]&&p[2].startsWith('t:'))return`${sp} games on ${p[2].slice(2)}`;if(p[2]&&p[2].startsWith('f:'))return`${sp} · ${(typeof FAC_LAB!=='undefined'&&FAC_LAB[p[2].slice(2)])||p[2].slice(2)}`;
  const m={ml:'moneyline',spread:'spread',total:'total'}[p[2]]||p[2];const r={fav:'favorites',dog:'underdogs',over:'overs',under:'unders',home:'home sides',road:'road sides',tot:'',na:''}[p[3]]||'';
  return`${sp} ${m}${r?' '+r:''}`;}
function confScout(v){const M=confModel();const out={strong:[],weak:[]};Object.entries(M.skill||{}).forEach(([k,o])=>{if(!k.startsWith(v+'|')&&k!==v)return;if(o[1]<10)return;
    const r=o[0]/(o[1]+CONF_K);if(Math.abs(r)<0.03)return;(r>0?out.strong:out.weak).push({k,lab:confKeyLabel(k),r,n:o[1]});});
  out.strong.sort((a,b)=>b.r-a.r);out.weak.sort((a,b)=>a.r-b.r);out.strong=out.strong.slice(0,5);out.weak=out.weak.slice(0,5);return out;}
/* why the official losses happened: close (variance) vs. clear misses, and which situations show up more in losses */
function confLosses(v,days){const V=roGet(VOICES_KEY,[],30e3)||[];const from=days?dayShift(today(),-days):'0000';const F=(()=>{try{return allFinals();}catch(e){return{};}})();
  const L=V.filter(x=>x.voice===v&&x.graded&&x.hit===false&&isOfficial(x)&&String(x.date)>=from),W=V.filter(x=>x.voice===v&&x.graded&&x.hit===true&&isOfficial(x)&&String(x.date)>=from);
  const close={nfl:3,ncaaf:3,nba:4,ncaab:4,nhl:1,mlb:1};let near=0,miss=0;const tags={};
  L.forEach(x=>{const R=(()=>{try{return finalsFor(x.sp,x.game,String(x.date).slice(0,10),false);}catch(e){return null;}})();
    if(R){const a=+R.a,h=+R.h;let gap=null;if(x.market==='ml')gap=Math.abs(h-a);else if(x.market==='spread'&&x.line!=null)gap=Math.abs((x.side==='home'?h-a:a-h)+(+x.line));else if(x.market==='total'&&x.line!=null)gap=Math.abs(a+h-(+x.line));
      if(gap!=null){if(gap<=(close[x.sp]||2))near++;else miss++;}}
    (x.f||[]).forEach(f=>{if(CONF_TAGS.has(f))(tags[f]=tags[f]||{l:0,w:0}).l++;});});
  W.forEach(x=>(x.f||[]).forEach(f=>{if(CONF_TAGS.has(f))(tags[f]=tags[f]||{l:0,w:0}).w++;}));
  const bad=Object.entries(tags).filter(([f,o])=>o.l>=3&&o.l>o.w).map(([f,o])=>({f,lab:(typeof FAC_LAB!=='undefined'&&FAC_LAB[f])||f,l:o.l,w:o.w})).sort((a,b)=>(b.l-b.w)-(a.l-a.w)).slice(0,4);
  return{losses:L.length,wins:W.length,near,miss,bad};}

/* ── 2 · RECORDS — official only, colored, split by league and by market ─────
   Colors everywhere a record shows: under 50% red · 50–59% white · 60–69% green ·
   70%+ gold. "Official" = the 70% rule; "All calls" shows the quiet shadow record. */
function recColor(p,n){if(!n||p==null)return'var(--mute)';return p>=0.70?'var(--gold)':p>=0.60?'var(--win)':p>=0.50?'var(--chalk)':'var(--rust)';}
function recStats(a){let w=0,n=0,u=0;(a||[]).forEach(x=>{if(x.hit==null||x.push)return;n++;if(x.hit)w++;u+=+x.units||0;});return{w,l:n-w,n,p:n?w/n:null,u};}
function recCell(a,minN){const R=recStats(a);if(!R.n)return'<td style="color:var(--mute)">—</td>';const col=R.n>=(minN||1)?recColor(R.p,R.n):'var(--mute)';
  return`<td style="color:${col};text-align:center"><b>${R.w}-${R.l}</b><div style="font-size:9px;opacity:.85">${Math.round(R.p*100)}% · ${R.u>=0?'+':''}${R.u.toFixed(1)}u</div></td>`;}
let REC_SP='all',REC_SCOPE='off';
const REC_SPORTS=[['all','All'],['mlb','MLB'],['nfl','NFL'],['ncaaf','CFB'],['nhl','NHL'],['nba','NBA'],['ncaab','CBB']];
const REC_MK=[['ml','ML'],['spread','ATS'],['total','O/U']];
/* v3.5.52 · Dec 4 freezes log ("tab: today 3292ms"): every Today and Records render re-checked every graded call in the ledger against
   the official rule, several times over. The answer only changes when the ledger does (or the day turns), so it's kept until then. */
const REC_POOL_C=new WeakMap();
function recPool(sp,scope){const V=roGet(VOICES_KEY,[],30e3)||[];let M=REC_POOL_C.get(V);let d='';try{d=today();}catch(e){}
  if(!M||M.d!==d){M={d,m:new Map()};REC_POOL_C.set(V,M);}const k=sp+'|'+scope;let r=M.m.get(k);
  if(!r){r=V.filter(x=>CHARS[x.voice]&&x.graded&&x.hit!=null&&!x.push&&(sp==='all'||x.sp===sp)&&(scope==='all'||isOfficial(x)));M.m.set(k,r);}return r.slice();}
/* strength lanes: character × sport × market hitting 60%+ on enough official calls */
function recLanes(V,minN){const by={};(V||recPool('all','off')).forEach(x=>{const k=x.voice+'|'+x.sp+'|'+x.market;(by[k]=by[k]||[]).push(x);});
  return Object.entries(by).map(([k,a])=>{const[v,sp,m]=k.split('|');return{v,sp,m,...recStats(a)};}).filter(o=>o.n>=(minN||8)&&o.p>=0.60).sort((a,b)=>b.p-a.p||b.u-a.u);}
function recChips(){return`<div class="chipset">${REC_SPORTS.map(([k,l])=>`<button class="msg-chip${REC_SP===k?' on':''}" onclick="REC_SP='${k}';recRefresh()">${l}</button>`).join('')}</div>
  <div class="chipset" style="margin-top:4px"><button class="msg-chip${REC_SCOPE==='off'?' on':''}" onclick="REC_SCOPE='off';recRefresh()">✅ Official (${Math.round(confFloor('ml')*100)}%+)</button><button class="msg-chip${REC_SCOPE==='all'?' on':''}" onclick="REC_SCOPE='all';recRefresh()">All calls (learning)</button></div>`;}
function recRefresh(){try{const v=document.getElementById('v-grades');if(v&&v.classList.contains('on'))renderRecordsHub();}catch(e){}try{const t=document.getElementById('v-today');if(t&&t.classList.contains('on'))renderToday(true);}catch(e){}}
function recLegend(){return`<div class="mono" style="font-size:9.5px;margin:6px 0 2px;display:flex;gap:10px;flex-wrap:wrap"><span style="color:var(--gold)">■ 70%+</span><span style="color:var(--win)">■ 60–69%</span><span style="color:var(--chalk)">■ 50–59%</span><span style="color:var(--rust)">■ under 50%</span></div>`;}
/* "Who to listen to" — every character, ML / ATS / O/U, for the chosen league */
function voicesReportCore(sp0){const sp=REC_SP!=='all'?REC_SP:(sp0&&sp0!=='all'?'all':'all');const V=recPool(sp,REC_SCOPE);
  const rows=CHAR_ORDER.map(v=>{const a=V.filter(x=>x.voice===v);
    return`<tr><td style="white-space:nowrap"><b style="color:${CHARS[v].color}">${txtEsc(charName(v).replace(/^The /,''))}</b></td>${REC_MK.map(([m])=>recCell(a.filter(x=>x.market===m),5)).join('')}${recCell(a,5)}</tr>`;}).join('');
  const L=recLanes(V,8).slice(0,8);
  return`<div class="tkt hi"><h3>Who to listen to</h3><div class="sub" style="font-size:10.5px">${REC_SCOPE==='off'?'Only official calls count — the ones a character made at '+Math.round(confFloor('ml')*100)+'%+ confidence.':'Every call, including the ones under the confidence floor (graded quietly so the characters keep learning).'}</div>
    ${recChips()}${recLegend()}
    <div style="overflow-x:auto"><table class="rec-tbl"><tr><td></td>${REC_MK.map(([,l])=>`<td>${l}</td>`).join('')}<td>All</td></tr>${rows||'<tr><td colspan="5" style="color:var(--mute)">No graded official calls here yet.</td></tr>'}</table></div>
    ${L.length?`<div class="mktlab" style="margin-top:8px">⭐ Strength lanes (60%+ on 8+ calls)</div><div class="chipset">${L.map(o=>`<span class="lane-chip" style="border-color:${recColor(o.p,o.n)};color:${recColor(o.p,o.n)}">${txtEsc(charName(o.v).replace(/^The /,''))} · ${CONF_SP_LAB[o.sp]||o.sp} ${({ml:'ML',spread:'ATS',total:'O/U'})[o.m]} <b>${o.w}-${o.l}</b></span>`).join('')}</div>`:''}</div>`;}
/* one character: every league × market it has called */
function charGridHtml(v,scope){const V=recPool('all',scope||REC_SCOPE).filter(x=>x.voice===v);const sps=REC_SPORTS.map(s=>s[0]).filter(s=>s!=='all'&&V.some(x=>x.sp===s));
  if(!sps.length)return'<div class="sub" style="font-size:10px">No graded '+(scope==='all'?'':'official ')+'calls yet.</div>';
  return`<table class="rec-tbl"><tr><td></td>${REC_MK.map(([,l])=>`<td>${l}</td>`).join('')}<td>All</td></tr>${sps.map(s=>{const a=V.filter(x=>x.sp===s);return`<tr><td>${CONF_SP_LAB[s]}</td>${REC_MK.map(([m])=>recCell(a.filter(x=>x.market===m),3)).join('')}${recCell(a,3)}</tr>`;}).join('')}
    <tr style="border-top:1px solid var(--rule)"><td><b>All</b></td>${REC_MK.map(([m])=>recCell(V.filter(x=>x.market===m),3)).join('')}${recCell(V,3)}</tr></table>`;}

/* ── 3 · IDEOLOGY — what each character believes, its dials, and how it's doing ──
   Every character's school of thought in plain words, the dials that shape its
   calls (saved per character; defaults are the built-in values), its official
   record by league × market, what it's best and worst at, and why it loses. */
const IDEO_TXT={
  Sim:{how:'Plays every game 10,000 times from team strength, injuries, rest and weather, then takes the side its simulation favors against the line.',reads:'team power and form · injuries · weather (football) · rest and schedule'},
  Judge:{how:'Weighs every witness — the Sim, predicted scores, trends, sharp money, outside picks — by how accurate each has actually been, and builds one projected score from them.',reads:'every other read, weighted by its graded record'},
  Coach:{how:'Takes or fades the model\'s side on the situation: matchup, rest, recent form. Calls a total only when the situation clearly points one way.',reads:'matchup · rest · form · totals situations'},
  'Most common':{how:'Builds every final from its parts off the season\'s box scores — touchdowns and field goals, possessions and each kind of make, shots and the goalie — and bets what his own distribution says about the side, spread and total.',reads:'the simulation\'s most frequent final score'},
  Pred:{how:'Uses the predicted scores you upload from outside sources (not Covers) and bets what they imply.',reads:'your uploaded predicted scores'},
  Covers:{how:'Takes the computer\'s predicted final, Covers when you upload one and OddsShark\'s computer (pulled every hour) when you don\'t, and bets what it implies.',reads:'Covers predicted scores from your intake, OddsShark\'s computer scores from the feeds robot'},
  Trends:{how:'Adds up every uploaded trend on the game — each one shrunk by its sample size, so a 5-1 counts like ~54%, not 83% — and leans the way they point.',reads:'uploaded trends',params:[['lean','Smallest net lean that makes a call',0.05,0.01,0.3,0.01]]},
  Consensus:{how:'Fades a lopsided public, and follows the money when money runs well ahead of the tickets (that\'s sharp action).',reads:'public ticket % and money %',params:[['fade','Fade the public at (% on one side)',65,55,90,1],['sharp','Sharp money gap (money % minus tickets %)',10,5,30,1]]},
  Power:{how:'TheDesk Power Index — who\'s better and by how much — plus program prestige and the head-to-head series. Moneyline when it has an edge; spread only when the edge clears the number. No totals (it never proved skill there).',reads:'power ratings · prestige · all-time series',
    params:[['edge_nfl','NFL: spread edge needed (points)',1,0.5,7,0.5],['edge_ncaaf','CFB: spread edge needed (points)',1.5,0.5,10,0.5],['edge_nhl','NHL: puck-line edge needed (goals)',0.2,0.05,1,0.05],['edge_nba','NBA: spread edge needed (points)',1.5,0.5,8,0.5]]},
  Scout:{how:'Reads talent as matchups: superstars against busts — QB efficiency, the pass rush, ball hawks, shooters, goalies. It only votes once its own record proves it.',reads:'the Stars & Busts ledger',
    params:[['ml_nfl','NFL: talent edge for a side',0.12,0.05,0.5,0.01],['ml_ncaaf','CFB: talent edge for a side',0.15,0.05,0.5,0.01],['ml_nhl','NHL: talent edge for a side',0.12,0.05,0.5,0.01],['total','Talent edge for a total',0.3,0.1,0.8,0.05]]},
  Dog:{how:'Only ever takes a dog — the moneyline side priced plus money, or the spread side getting points — and only when the Sim gives it clearly more chance than the price does. On probation: graded on units, it votes once its dogs pay.',reads:'the Sim\'s chance against the dog\'s price',
    params:[['ml_edge','Moneyline: chance over the price (0.05 = 5 pts)',0.05,0.02,0.15,0.005],['spr_edge','Spread: cover chance over the price',0.04,0.02,0.15,0.005],['max','Longest price it will take',350,150,600,10]]},
  Banker:{how:'Only bets a price the calibrated chance beats — a minimum expected value or no bet — and never shorter than -300. Built from the Blend, so it never votes.',reads:'the Blend\'s calibrated chance against the book price',params:[['ev','Minimum expected value (0.03 = +3%)',0.03,0.01,0.2,0.01]]},
  Brain:{how:'Starts from the Sim and the market, then lets every character\'s graded vote move it — the better a character\'s record, the bigger its say.',reads:'the Sim, the market and every character\'s vote'},
  Blend:{how:'The Sim\'s chance blended with the market\'s, weighted by which has predicted better lately, plus any situation adjustments that have proven real.',reads:'the Sim and the market'}};
function ideoKnobs(){return get('d4.ideoknobs',null)||{};}
function ideoSaveKnob(v,path,val){const K=ideoKnobs();const o=K[v]=K[v]||{};
  if(path==='off')o.off=!!val;else if(path.startsWith('mk.')){o.mk=o.mk||{};o.mk[path.slice(3)]=!!val;}else if(path.startsWith('sp.')){o.sp=o.sp||{};o.sp[path.slice(3)]=!!val;}
  else if(path.startsWith('p.')){o.p=o.p||{};if(val===''||val==null)delete o.p[path.slice(2)];else o.p[path.slice(2)]=+val;}
  set('d4.ideoknobs',K);try{Object.keys(CHAR_CACHE).forEach(k=>delete CHAR_CACHE[k]);}catch(e){}deskToast('Saved — '+charName(v)+'\'s new setting applies to its next calls',2600);}
function ideoReset(v){const K=ideoKnobs();delete K[v];set('d4.ideoknobs',K);try{Object.keys(CHAR_CACHE).forEach(k=>delete CHAR_CACHE[k]);}catch(e){}try{renderRecordsHub();}catch(e){}}
function ideoCardHtml(v){const C=CHARS[v];const T=IDEO_TXT[v]||{};const K=ideoKnobs()[v]||{};const S=confScout(v);const LZ=confLosses(v);
  const V=recPool('all','off').filter(x=>x.voice===v),A=recPool('all','all').filter(x=>x.voice===v);const Ro=recStats(V),Ra=recStats(A);
  const share=A.length?Math.round(V.length/A.length*100):0;
  const tog=(path,on,lab)=>`<label class="ideo-tog"><input type="checkbox" ${on?'checked':''} onchange="ideoSaveKnob('${v}','${path}',this.checked)"> ${lab}</label>`;
  const params=(T.params||[]).map(([k,lab,def,lo,hi,st])=>{const cur=K.p&&K.p[k]!=null?K.p[k]:'';return`<div class="ideo-p"><span>${txtEsc(lab)}</span><input type="number" min="${lo}" max="${hi}" step="${st}" placeholder="${def}" value="${cur}" onchange="ideoSaveKnob('${v}','p.${k}',this.value)"></div>`;}).join('');
  return`<details class="ideo-card" style="border-left:3px solid ${C.color}"><summary><b style="color:${C.color}">${txtEsc(C.chip)}</b> ${txtEsc(charName(v))} <span class="mono" style="font-size:10px;color:${recColor(Ro.p,Ro.n)}">${Ro.n?`${Ro.w}-${Ro.l} official`:'no official calls yet'}</span>${K.off?' <span class="mono" style="color:var(--rust);font-size:10px">OFF</span>':''}</summary>
    <div class="ideo-body"><div style="font-size:12.5px;line-height:1.5">${txtEsc(T.how||C.school)}</div><div class="sub" style="font-size:10px;margin-top:3px">Reads: ${txtEsc(T.reads||C.school)}</div>
      <div class="mktlab">Official record by league</div>${charGridHtml(v,'off')}
      <div class="sub mono" style="font-size:10px">${share}% of its calls clear the ${Math.round(confFloor('ml')*100)}% bar · all calls ${Ra.w}-${Ra.l}${Ra.n?' ('+Math.round(Ra.p*100)+'%)':''}</div>
      ${S.strong.length?`<div class="mktlab">💪 Best at</div>${S.strong.map(o=>`<div class="mono" style="font-size:10.5px;color:var(--win)">▲ ${txtEsc(o.lab)} — beats the odds by ${Math.round(o.r*100)} pts over ${o.n} calls</div>`).join('')}`:''}
      ${S.weak.length?`<div class="mktlab">⚠️ Weak spots</div>${S.weak.map(o=>`<div class="mono" style="font-size:10.5px;color:var(--rust)">▼ ${txtEsc(o.lab)} — trails the odds by ${Math.round(-o.r*100)} pts over ${o.n} calls</div>`).join('')}`:''}
      ${LZ.losses?`<div class="mktlab">🔎 Why it loses (official)</div><div class="mono" style="font-size:10.5px">${LZ.near} of ${LZ.near+LZ.miss} losses were close (variance) · ${LZ.miss} were clear misses${LZ.bad.length?`<br>Shows up more in its losses: ${LZ.bad.map(b=>`${txtEsc(b.lab)} (${b.l} L / ${b.w} W)`).join(' · ')}`:''}</div>`:''}
      <div class="mktlab">🎛 Dials</div><div class="ideo-togs">${tog('off',!K.off?false:true,'Switch this character off')}</div>
      <div class="ideo-togs">${['ml','spread','total'].map(m=>tog('mk.'+m,!(K.mk&&K.mk[m]===false),({ml:'Moneyline',spread:'Spreads',total:'Totals'})[m])).join('')}</div>
      <div class="ideo-togs">${['mlb','nfl','ncaaf','nhl','nba','ncaab'].map(s=>tog('sp.'+s,!(K.sp&&K.sp[s]===false),CONF_SP_LAB[s])).join('')}</div>
      ${params}<div class="bar"><button onclick="ideoReset('${v}')">Reset to defaults</button></div></div></details>`;}
function ideologyHtml(){const n62=today()>=conf62From();const fl=['ml','spread','total'].map(m=>`<div class="ideo-p"><span>Confidence floor — ${({ml:'moneyline',spread:'spread',total:'total'})[m]}</span><input type="number" min="${n62?'0.62':'0.70'}" max="0.95" step="0.01" value="${confFloor(m)}" onchange="(()=>{const F=get(CONF_FLOOR_KEY,null)||{};F['${m}']=+this.value;F['${m}_d']=today();set(CONF_FLOOR_KEY,F);deskToast('Saved',1500);})()"></div>`).join('');
  return`<div class="tkt"><h3>🧠 Ideology — why each character picks what it picks</h3><div class="sub" style="font-size:10.5px">Tap a character to see its school of thought, its official record by league, what it's best and worst at, why it loses, and the dials that shape its calls. Changes apply to its next calls; nothing already locked moves.</div>
    <details style="margin-top:6px"><summary class="mono" style="font-size:10.5px;color:var(--gold)">${n62?'The 62% rule':'The 70% rule'} (applies to every character)</summary><div class="sub" style="font-size:10px">${n62?`A call is official only when its honest number (its confidence after the honest standard and the gut-call cap) clears 62%, in every market and every sport (Chris, Nov 30). Under 70% it also has to be priced ${CONF_PAY_MIN} or longer and worth its price. A floor set here from Dec 1 on can raise a market's bar, never lower it under 62%.`:`A call is official only when its calibrated confidence clears the floor. Books price spreads and totals close to 50/50, so most official calls are moneylines and +1.5 lines; the floor can be set per market here. On a day a sport has no call at the floor, that sport drops to ${Math.round(CONF_FALLBACK*100)}% for the day.`}</div>${fl}</details></div>
    ${CHAR_ORDER.map(ideoCardHtml).join('')}`;}

/* ── 4 · THE BANKER'S ALLOCATION — no pick on more than 3 tickets ─────────────
   At the freeze the Banker places the day's OFFICIAL picks (70%+, priced -300 or
   longer, game not started):
   · the Best 3, the rest of the Top 10 and the props of the day are singles —
     one placement each;
   · then every parlay competes for each pick — the Banker's own ticket first, then
     each character's ticket, then the props tickets. A pick lands only in the 3
     places it fits best: the character most confident in it AND best at that kind
     of pick (its official record in that league × market);
   · a character whose best picks are taken plays its next-best official calls;
     one with fewer than 2 official legs sits the day out;
   · ticket length is the Banker's call: 2–4 legs by Kelly growth, never under a
     30% chance to cash. */
const EXPO_CAP=3,DESK_KEY='d4.deskplan',DESK_MAXLEG=4,DESK_CASH_MIN=0.30,DESK_PROP_MIN=0.70,DESK_SKILL_MIN=0.55;
const deskKey=x=>x.sp+'|'+x.game+'|'+mkNorm(x.m||x.market)+'|'+(x.sd||x.side);
const deskPropKey=c=>'prop|'+c.sp+'|'+pstId(c.player)+'|'+c.k+'|'+c.thr;
const deskStarted=x=>{try{return typeof cbStarted==='function'&&cbStarted(x.sp,x.game);}catch(e){return false;}};
/* how well a character fits a pick: its confidence × its official record in that lane */
function deskLaneMult(v,sp,m,R){const k=v+'|'+sp+'|'+m;const o=(R||{})[k]||{w:0,n:0};const q=(o.w+10*0.5)/(o.n+10);return 0.8+0.4*q;}
let DLR_C=null;
function deskLaneRec(){const V=roGet(VOICES_KEY,[],30e3)||[];const sig=V.length;if(DLR_C&&DLR_C.sig===sig&&Date.now()-DLR_C.ts<60e3)return DLR_C.R;
  const R={};recPool('all','off').forEach(x=>{const k=x.voice+'|'+x.sp+'|'+x.market;const o=R[k]=R[k]||{w:0,n:0};o.n++;if(x.hit)o.w++;});DLR_C={sig,ts:Date.now(),R};return R;}
function deskCands(V,d){const R=deskLaneRec();const out=[];
  (V||[]).forEach(c=>{if(String(c.date).slice(0,10)!==d||!CHARS[c.voice]||c.graded||!['ml','spread','total'].includes(c.market))return;
    if(c.price==null||!bkPriceOk(c.price)||!isOfficial(c)||deskStarted(c))return;
    const cf=coachOk(c);out.push({v:c.voice,sp:c.sp,game:c.game,gd:String(c.date||'').slice(0,10)||null,m:c.market,sd:c.side,line:c.line,pick:charPickText(c),price:+c.price,p:cf,cf,
      fit:cf*deskLaneMult(c.voice,c.sp,c.market,R),key:deskKey(c),start:deskGameStart(c.sp,c.game)});});
  return out;}
function deskSize(legs,kMax,cmin){const L=legs.slice(0,Math.min(kMax||DESK_MAXLEG,legs.length));if(L.length<2)return 0;
  const sz=bkSize(L.map(x=>({p:x.p,dec:americanToDecimal(x.price)})),2,L.length);let k=sz?sz.k:2;const floor=cmin!=null?cmin:DESK_CASH_MIN;
  while(k>2&&L.slice(0,k).reduce((a,x)=>a*x.p,1)<floor)k--;return k;}
/* v3.5.56 · the Leg License (desk-sig.js): how many legs this character has earned on this kind of ticket, and the cash floor that goes with it */
function deskLic(v,kind,d){try{if(typeof licFor==='function'){const L=licFor(v,kind,d);return{cap:L.cap,cash:L.cash};}}catch(e){}return{cap:DESK_MAXLEG,cash:DESK_CASH_MIN};}
function deskTicket(legs,v){const dec=legs.reduce((a,x)=>a*americanToDecimal(x.price),1),p=legs.reduce((a,x)=>a*(+(+x.p).toFixed(4)),1);
  return{voice:v,legs:legs.map(x=>({kind:x.kind||'game',sp:x.sp,game:x.game,gd:x.gd,start:x.start||'',pick:x.pick,price:x.price,m:x.m,sd:x.sd,line:x.line,p:+(+x.p).toFixed(4),score:+(+(x.fit!=null?x.fit:x.p)).toFixed(4),v:x.v,why:x.why||[],
    ...(x.kind==='prop'?{player:x.player,team:x.team,k:x.k,thr:x.thr,side:x.side||'over',est:true}:{}),...(x.skill?{skill:true}:{})})),dec:+dec.toFixed(4),p,alloc:true};}
/* the character props the desk can use: official (70%+ calibrated), never a player the character fades */
function deskPropCands(){let C=[];try{C=cpropToday();}catch(e){}
  return C.filter(c=>c.cal>=DESK_PROP_MIN&&c.fav!=='fade'&&(c.side!=='under'||(typeof CPROP_UNDERS_ON!=='undefined'&&CPROP_UNDERS_ON))).map(c=>({...c,kind:'prop',game:cpxPropGame(c.sp,c.team),pick:cpropLine(c),price:cpxPropPrice(c.cal),p:c.cal,fit:c.cal+(c.fav==='fav'?0.03:0),key:deskPropKey(c),
    why:[`${Math.round(c.cal*100)}% calibrated`+(c.rec?` · ${c.rec} on this player`:'')+(c.why?` · ${c.why}`:'')]})).filter(c=>c.game&&!deskStarted(c));}
function deskAllocate(V,d){V=V||roGet(VOICES_KEY,[],30e3)||[];d=d||today();const C=deskCands(V,d);const use={},where={};
  const take=(k,place)=>{use[k]=(use[k]||0)+1;(where[k]=where[k]||[]).push(place);};
  const free=k=>(use[k]||0)<EXPO_CAP;
  /* 1 · singles: the Best 3, then the rest of the Top 10, then the props of the day */
  let best=[],top10=[];try{const S=best5State();best=(S.top3||[]).map(x=>deskKey({...x,m:mkNorm(x.m||x.market)}));}catch(e){}
  try{top10=subTop10().map(x=>deskKey({...x,m:mkNorm(x.m||x.market)}));}catch(e){}
  [...new Set([...best,...top10])].forEach(k=>take(k,best.includes(k)?'Best 3':'Top 10'));
  /* each props character's best official prop — one character per player, the most confident */
  const PC=deskPropCands().sort((a,b)=>b.fit-a.fit);const props=[];const seenPl=new Set(),seenV=new Set();
  for(const c of PC){if(props.length>=5)break;if(seenPl.has(c.player)||seenV.has(c.voice))continue;seenPl.add(c.player);seenV.add(c.voice);props.push(c);take(c.key,'Props of the day');}
  /* 2 · the Banker's own: picks 2+ characters made officially, pooled */
  const pool={};C.forEach(x=>{if(META_VOICES.has(x.v))return;const o=pool[x.key]||(pool[x.key]={...x,by:[],fits:[]});o.by.push(x.v);o.fits.push(x.fit);o.p=Math.max(o.p,x.p);});
  const ranked=Object.values(pool).filter(o=>o.by.length>=2).map(o=>({...o,fit:o.fits.reduce((a,b)=>a+b,0)/o.fits.length+0.01*Math.min(4,o.by.length-1)})).sort((a,b)=>b.fit-a.fit);
  const LB=deskLic('Banker','game',d);const ownL=[];for(const o of ranked){if(!free(o.key))continue;if(ownL.some(y=>y.sp===o.sp&&y.game===o.game))continue;ownL.push(o);if(ownL.length===LB.cap)break;}
  let own=null;const ko=deskSize(ownL,LB.cap,LB.cash);if(ko>=2){const legs=ownL.slice(0,ko);legs.forEach(x=>take(x.key,'The Banker'));own=deskTicket(legs.map(x=>({...x,v:x.by[0],why:['🏦 '+x.by.length+' characters on it']})),'Banker');own.by=legs.map(x=>x.by);}
  /* 3 · each character's target length from its own best official legs */
  const byV={};C.forEach(x=>{(byV[x.v]=byV[x.v]||[]).push(x);});const target={};
  Object.entries(byV).forEach(([v,a])=>{a.sort((p,q)=>q.fit-p.fit);const LC=deskLic(v,'game',d);const u=[],L=[];for(const x of a){if(u.includes(x.sp+'|'+x.game))continue;u.push(x.sp+'|'+x.game);L.push(x);if(L.length===LC.cap)break;}target[v]=deskSize(L,LC.cap,LC.cash);});
  /* 4 · every (character, pick) pair competes on fit; a pick fills its best-fit places first */
  const tix={};C.slice().sort((a,b)=>b.fit-a.fit).forEach(x=>{const T=target[x.v]||0;if(T<2)return;const t=tix[x.v]=tix[x.v]||[];if(t.length>=T)return;
    if(!free(x.key))return;if(t.some(y=>y.sp===x.sp&&y.game===x.game))return;t.push(x);take(x.key,charName(x.v));});
  /* no ticket may repeat another: a character whose legs are all already on one other ticket swaps
     its weakest shared leg for its next-best official leg that still has room — or sits out */
  const release=(x,v)=>{use[x.key]--;const w=where[x.key]||[];const i=w.indexOf(charName(v));if(i>=0)w.splice(i,1);};
  const issued=own?[{v:'Banker',keys:new Set(own.legs.map(l=>deskKey(l)))}]:[];const chars={},dupOut={};
  const meanFit=t=>t.reduce((a,x)=>a+x.fit,0)/Math.max(1,t.length);
  Object.entries(tix).sort((a,b)=>meanFit(b[1])-meanFit(a[1])).forEach(([v,t])=>{if(t.length<2){t.forEach(x=>release(x,v));return;}
    for(let n=0;n<6;n++){const dup=issued.find(I=>t.every(x=>I.keys.has(x.key)));if(!dup)break;
      const rep=(byV[v]||[]).filter(c=>!t.some(y=>y.key===c.key)&&free(c.key)&&!dup.keys.has(c.key)).sort((a,b)=>b.fit-a.fit)
        .find(c=>{const i=t.map((y,j)=>[y,j]).filter(([y])=>dup.keys.has(y.key)).sort((a,b)=>a[0].fit-b[0].fit)[0];return i&&!t.some((y,j)=>j!==i[1]&&y.sp===c.sp&&y.game===c.game);});
      if(!rep)break;const i=t.map((y,j)=>[y,j]).filter(([y])=>dup.keys.has(y.key)).sort((a,b)=>a[0].fit-b[0].fit)[0][1];release(t[i],v);t[i]=rep;take(rep.key,charName(v));}
    if(issued.some(I=>t.every(x=>I.keys.has(x.key)))){t.forEach(x=>release(x,v));dupOut[v]=1;return;}
    issued.push({v,keys:new Set(t.map(x=>x.key))});chars[v]=deskTicket(t.sort((a,b)=>b.fit-a.fit),v);});
  /* 4b · v2.43 · SKILL TICKETS — a character with no official ticket still plays: its most
     confident priced calls today, ranked by its own record in that lane (its skill set).
     Never a lane blocked for it, never priced shorter than -300 or longer than +400, never a
     leg it would bet at negative value, never a pick the sim reads wildly off the market
     unless that lane is proven for it. Same 2–4 legs / 30%-to-cash sizing and the same
     3-ticket cap. Labeled as under the 70% rule, graded on its own record, and kept off
     the VIP card (whose promise is 70%+). */
  Object.assign(chars,deskSkillTickets(V,d,{free,take,issued,chars}));
  /* 5 · props tickets: a character's best official props plus its official game legs that still have room */
  /* v3.5.30 · a prop goes into a parlay only under 85% sure (CPX_PROP_MAXP, shared.js has the record behind it); the singles above keep the best */
  const px={};CPROP_VOICES.forEach(v=>{const LP=deskLic(v,'props',d);const mine=PC.filter(c=>c.voice===v&&c.cal<CPX_PROP_MAXP);if(!mine.length)return;const legs=[],games=new Set();
    for(const c of mine){if(legs.filter(l=>l.kind==='prop').length>=2)break;if(!free(c.key)||games.has(c.sp+'|'+c.game))continue;games.add(c.sp+'|'+c.game);legs.push({...c,v});}
    if(!legs.length)return;
    for(const x of (byV[v]||[]).slice().sort((a,b)=>b.fit-a.fit)){if(legs.length>=LP.cap)break;if(!free(x.key)||games.has(x.sp+'|'+x.game))continue;games.add(x.sp+'|'+x.game);legs.push({...x,kind:'game'});}
    legs.sort((a,b)=>b.fit-a.fit);const k=deskSize(legs,LP.cap,LP.cash);if(k<2)return;let pick=legs.slice(0,k);if(!pick.some(l=>l.kind==='prop')){const pr=legs.find(l=>l.kind==='prop');pick=pick.slice(0,k-1).concat(pr);}
    pick.forEach(l=>take(l.key,charName(v)+' (props)'));px[v]=deskTicket(pick,v);px[v].props=pick.filter(l=>l.kind==='prop').length;});
  return{d,ts:Date.now(),own,chars,px,props:props.map(c=>({v:c.voice,sp:c.sp,player:c.player,team:c.team,k:c.k,thr:c.thr,cal:c.cal,fav:c.fav,rec:c.rec,why:c.why,game:c.game,start:deskTeamStart(c.sp,c.team)})),
    use,where,cands:C.length,skill:Object.keys(chars).filter(v=>chars[v].skill),sat:Object.keys(byV).filter(v=>!chars[v]).map(v=>({v,why:(target[v]||0)<2?'fewer than 2 official legs today':dupOut[v]?'its ticket would have copied another one':'its picks were already on 3 tickets'}))};}
/* v2.43 · SKILL TICKETS — a character with no official ticket still plays: its most confident
   priced calls today, ranked by its own record in that lane (its skill set). Never a lane
   blocked for it, never priced shorter than -300 or longer than +400, never a leg it would bet
   at negative value, never a pick the sim reads wildly off the market unless that lane is
   proven. Same 2–4 legs / 30%-to-cash sizing and the same 3-ticket cap. Labeled as under the
   70% rule, graded on their own record, kept off the VIP card (its promise is 70%+) and off
   the public cashed showcase. */
/* the line on YOUR book for a market/side (your uploads outrank the API feeds; newest capture wins) */
function deskBookRow(sp,game,m,side,d){const K={ncaaf:'d4.ncaafshots',nfl:'d4.nflshots',nhl:'d4.nhlshots'}[sp];if(!K)return null;const all=roGet(K,{},60e3)||{};let best=null;
  [dayShift(d,-1),d,dayShift(d,1)].forEach(dd=>(all[dd]||[]).forEach(r=>{if((r.game||(r.away+'@'+r.home))!==game)return;const mk=r.market==='moneyline'?'ml':r.market;if(mk!==m||r.side!==side||r.price==null)return;
    const api=/^(espn|odds|oddsapi|sharp|rundown|oddspapi|api)/i.test(r.src||'');const sc=[api?0:1,+r.capturedAt||0];if(!best||sc[0]>best.sc[0]||(sc[0]===best.sc[0]&&sc[1]>=best.sc[1]))best={r,sc};}));
  return best?best.r:null;}
function deskSkillTickets(V,d,ctx){const {free,take,issued,chars}=ctx;
  const BYV=(()=>{try{return laneTable().BYV||{};}catch(e){return{};}})();const G=(()=>{try{return laneTable().G||{};}catch(e){return{};}})();
  const TCd=(()=>{try{const T=roGet(TC_KEY,{},30e3)||{};return T.d===d?T.by||{}:{};}catch(e){return{};}})();
  const cardPick=c=>{const B=TCd[c.sp]||{};return(B.picks||[]).find(y=>y.game===c.game&&mkNorm(y.m||y.market)===c.market&&(y.sd||y.side)===c.side)||null;};
  const skillCands=v=>V.filter(c=>c.voice===v&&String(c.date).slice(0,10)===d&&!c.graded&&['ml','spread','total'].includes(c.market)&&c.price!=null&&!c.kof&&!confPre(c)&&!deskStarted(c))
    .map(c=>{const cf=confOf(c);if(cf==null||cf<DESK_SKILL_MIN)return null;
      /* priced off YOUR book: a call made at another line is skipped; at the same line it takes your price */
      const row=deskBookRow(c.sp,c.game,c.market,c.side,d);if(row&&c.market!=='ml'&&row.line!=null&&c.line!=null&&Math.abs(+row.line-(+c.line))>0.01)return null;
      const price=row?+row.price:+c.price;if(!bkPriceOk(price)||price>400)return null;if(cf*americanToDecimal(price)-1<0)return null;
      const lk=laneKey(c.sp,c.market,c.side,c.price,c.line);const st=lk?laneStatus(lk,v):'thin';if(st==='blocked')return null;
      const x=cardPick(c);if(x&&x.suspect&&(st!=='proven'||(x.mp!=null&&x.mkt!=null&&Math.abs(x.mp-x.mkt)>0.25)))return null;
      const o=(BYV[v]||{})[lk]||{n:0,w:0};const q=(o.w+5)/(o.n+10);const g=G[lk];
      const rec=lk?[o.n?`${charName(v).replace(/^The /,'')} ${o.w}-${o.n-o.w} here`:'',g&&g.st==='proven'?`lane ✓ proven (${g.w}-${g.n-g.w} all characters)`:''].filter(Boolean).join(' · '):'';
      return{v,sp:c.sp,game:c.game,gd:String(c.date||'').slice(0,10)||null,m:c.market,sd:c.side,line:c.line,pick:charPickText(c),price,p:cf,cf,fit:cf*(0.8+0.4*q),key:deskKey(c),start:deskGameStart(c.sp,c.game),skill:true,
        why:[`skill pick · ${Math.round(cf*100)}%`+(lk?` · ${laneName(lk)}`:'')+(rec?` · ${rec}`:'')]};}).filter(Boolean).sort((a,b)=>b.fit-a.fit);
  const out={};
  CHAR_ORDER.filter(v=>v!=='Banker'&&!chars[v]).forEach(v=>{const L=[],games=new Set();const LS=deskLic(v,'suit',d);
    for(const x of skillCands(v)){if(!free(x.key)||games.has(x.sp+'|'+x.game))continue;games.add(x.sp+'|'+x.game);L.push(x);if(L.length===LS.cap)break;}
    const k=deskSize(L,LS.cap,LS.cash);if(k<2)return;const t=L.slice(0,k);
    if(issued.some(I=>t.every(x=>I.keys.has(x.key))))return;   /* never a copy of another ticket */
    t.forEach(x=>take(x.key,charName(v)+' (skill)'));issued.push({v,keys:new Set(t.map(x=>x.key))});
    const T=deskTicket(t,v);T.skill=true;out[v]=T;});
  return out;}
/* a day frozen before skill tickets existed gets them once, added only: games not started,
   the frozen official tickets, Best 3, Banker and VIP card untouched */
function deskSkillAddOn(S){try{if(!S||S.skillDone||!S.locked)return S;const d=S.d;const V=roGet(VOICES_KEY,[],30e3)||[];
    const use={...(S.use||{})},where={...(S.where||{})};const take=(k,place)=>{use[k]=(use[k]||0)+1;(where[k]=where[k]||[]).push(place);};const free=k=>(use[k]||0)<EXPO_CAP;
    const issued=[];if(S.own)issued.push({v:'Banker',keys:new Set((S.own.legs||[]).map(l=>deskKey(l)))});Object.entries(S.chars||{}).forEach(([v,T])=>issued.push({v,keys:new Set((T.legs||[]).map(l=>deskKey(l)))}));
    const add=deskSkillTickets(V,d,{free,take,issued,chars:S.chars||{}});
    S.chars={...(S.chars||{}),...add};S.use=use;S.where=where;S.skillDone=Date.now();S.skill=Object.keys(S.chars).filter(v=>S.chars[v].skill);set(DESK_KEY,S);
    const C=get(CPAR_KEY,{})||{};const D=C[d];if(D&&D.locked){Object.entries(add).forEach(([v,T])=>{if(D.by[v])return;D.by[v]=cparFromDesk(v,d,T);});D.skillDone=S.skillDone;set(CPAR_KEY,C);}}catch(e){console.warn('skill add-on',e);}
  return S;}
function cparFromDesk(v,d,T){return{voice:v,d,legs:T.legs.map(l=>({sp:l.sp,game:l.game,gd:l.gd,start:l.start||'',pick:l.pick,price:l.price,m:l.m,sd:l.sd,line:l.line,p:l.p,score:l.score,why:l.why||[],...(l.skill?{skill:true}:{})})),dec:T.dec,p:T.p,
    size:{k:T.legs.length,why:T.skill?`${T.legs.length} legs — ${Math.round(T.p*100)}% to cash · skill ticket: its most confident picks in its best lanes (under the 70% rule)`:`${T.legs.length} legs — ${Math.round(T.p*100)}% to cash, every leg official and on no more than 3 tickets`},alloc:true,...(T.skill?{skill:true}:{})};}
/* the day's plan: a live preview until the master evaluation, frozen from then on */
let DESK_MEM=null;
function deskPlan(){const d=today();const S=get(DESK_KEY,{})||{};if(S.d===d&&S.locked)return S.skillDone?S:deskSkillAddOn(S);
  const locked=evalRanToday();if(!locked&&DESK_MEM&&DESK_MEM.d===d&&Date.now()-DESK_MEM.t<60e3)return DESK_MEM.P;
  const P=deskAllocate(null,d);P.locked=locked;if(locked){P.lockedAt=Date.now();P.skillDone=P.lockedAt;set(DESK_KEY,P);}DESK_MEM={d,t:Date.now(),P};return P;}
/* how many tickets a pick is on today (the frozen plan + your own tickets) */
function deskExposure(x){const P=deskPlan();const k=deskKey({...x,m:mkNorm(x.m||x.market)});let n=(P.use||{})[k]||0;
  try{(roGet(LS.locked,[],5e3)||[]).forEach(t=>{if(t.archived||String(t.date||'').slice(0,10)!==today())return;(t.legs||[]).forEach(l=>{if((l.sport||'mlb')!==x.sp||l.game!==x.game)return;
      const [a,h]=String(l.game).split('@');const q=sqKey(l.sport||'mlb',{away:{abbr:a},home:{abbr:h}},l.pick);if(q&&q.market===mkNorm(x.m||x.market)&&q.side===(x.sd||x.side))n++;});});}catch(e){}
  return n;}
/* a game's start, for the 30-minute public unlock: today's card, the board, then the live scoreboard */
function deskGameStart(sp,game){try{const T=roGet(TC_KEY,{},30e3)||{};const B=((T.by||{})[sp]||{});const x=(B.picks||[]).find(y=>y.game===game&&y.start);if(x)return x.start;}catch(e){}
  try{const g=(sportGames(sp)||[]).find(z=>(z.away.abbr+'@'+z.home.abbr)===game);if(g&&(g.start||g.date||g.gameDate))return g.start||g.date||g.gameDate;}catch(e){}
  try{const e=mgEventFor(sp,game,today(),true);if(e&&e.start)return e.start;}catch(e){}return'';}
function deskTeamStart(sp,team){try{const T=roGet(TC_KEY,{},30e3)||{};const B=((T.by||{})[sp]||{});const x=(B.picks||[]).find(y=>String(y.game).split('@').includes(team)&&y.start);if(x)return x.start;}catch(e){}
  try{const g=(sportGames(sp)||[]).find(z=>z.away.abbr===team||z.home.abbr===team);if(g)return g.start||g.date||g.gameDate||'';}catch(e){}return'';}

/* the plan's tickets become the character parlays (game lines, and with props) —
   a day that already locked is never rebuilt */
function cparState(){const d=today();const S=get(CPAR_KEY,{})||{};if(S[d]&&S[d].locked){if(!S[d].skillDone){try{deskPlan();}catch(e){}const S2=get(CPAR_KEY,{})||{};if(S2[d])return S2[d];}return S[d];}
  const P=deskPlan();const day={locked:!!P.locked,by:{},floor:BK_FLOOR,alloc:true,...(P.skillDone?{skillDone:P.skillDone}:{})};
  Object.entries(P.chars||{}).forEach(([v,T])=>{day.by[v]=cparFromDesk(v,d,T);});
  if(P.locked){S[d]=day;Object.keys(S).sort().slice(0,-60).forEach(k=>delete S[k]);set(CPAR_KEY,S);}
  return day;}
function cpxState(){const d=today();const S=get(CPX_KEY,{})||{};if(S[d]&&S[d].locked)return S[d];
  const P=deskPlan();const day={locked:!!P.locked,by:{},alloc:true};
  Object.entries(P.px||{}).forEach(([v,T])=>{day.by[v]={voice:v,d,legs:T.legs,dec:T.dec,p:T.p,props:T.props||T.legs.filter(l=>l.kind==='prop').length,alloc:true};});
  if(P.locked){S[d]=day;Object.keys(S).sort().slice(0,-60).forEach(k=>delete S[k]);set(CPX_KEY,S);}
  return day;}

/* ── 5 · THE 70% RULE ON THE CARDS — Best 3, Top 10, props, Today ─────────────
   A pick makes a card only when at least one character made it officially (70%+
   calibrated confidence). Its % is that confidence. Ranked by fit: the most
   confident character's confidence × its official record in that league ×
   market. Priced -300 to +400 and the confidence has to beat the price.
   v2.56 · the Best 3 lays -200 at most again (the original window; v2.31 widened it to -300). Its picks
   shorter than -200 went 2-4 for -3.2 units; everything lighter went 16-9 for +3.7. At -250 one loss
   erases two and a half wins, and the calls priced there beat the closing line by the least. */
const DESK_B3_LO=-200;
function pickFit(x,sp,o,R){o=o||pickConf(x,sp);if(!o)return 0;return o.cf*deskLaneMult(o.best,x.sp||sp,mkNorm(x.m||x.market),R||deskLaneRec());}
/* v3.5.38 · THE PROVEN LANES. Nov 27, Chris: "is there a way with all this data we've collected to find a new ideology for the free 3
   picks that may give us better results going into next month?" The Best 3 keeps every gate it has (an official call, priced −200 to
   +400, worth its price, lane open, model not fighting the market, one sport each first) but it ranked by confidence × the top
   character's league-and-market record, and that confidence mostly tracks the price: over its life the card's published near-even picks
   (−114 to +114) went 29-15 for +11.5u while its favorites at −150 or shorter went 21-20 for −8.6u. From Nov 28 (set for Dec 1; Chris, Nov 28: "Yes I want it on now") it ranks by WHO HAS BEEN PAYING
   IN EXACTLY THIS BET: for every character on the pick, its last 21 days in that sport × market × role (college hoops spread dogs,
   college football unders…), units per call shrunk toward zero (20 calls of nothing in front, 15 calls at least), the best two added.
   Replayed walk-forward on the ledger (each day only from the days before it) with the same gates: 31-16, +11.7% from Oct 28 to Nov 26
   (+9.2% through Nov 13, +13.3% after) where the old ranking went −5.9%, and positive under all 81 settings tried (14/21/30 days, three
   shrinks, three minimums, the best one, two or three characters). The old ranking stays one switch away (d4.b3lane = false). */
const B3_LANE_FROM='2026-11-28',B3_LANE_KEY='d4.b3lane',B3_LANE_DAYS=21,B3_LANE_K=20,B3_LANE_N=15;
function b3LaneOn(){try{return today()>=B3_LANE_FROM&&get(B3_LANE_KEY,true)!==false;}catch(e){return false;}}
const b3LaneRole=(m,side,line,price)=>m==='total'?(/under/i.test(String(side))?'under':'over'):m==='spread'?(line!=null&&line!==''&&+line<0?'fav':'dog'):(+price<0?'fav':'dog');
let B3LT_C=null;
function b3LaneTable(){const d=today();const V=roGet(VOICES_KEY,[],30e3)||[];const sig=d+'|'+V.length+'|'+(V.length?V[V.length-1].id:'');if(B3LT_C&&B3LT_C.sig===sig)return B3LT_C;
  const from=dayShift(d,-B3_LANE_DAYS),U=new Map(),B=new Map();
  V.forEach(c=>{if(!c||!CHARS[c.voice]||META_VOICES.has(c.voice)||CHARS[c.voice].kid)return;const m=mkNorm(c.market);if(m!=='ml'&&m!=='spread'&&m!=='total')return;
    const p=+c.price;if(c.price==null||c.price===''||!isFinite(p)||Math.abs(p)<100)return;const cd=String(c.date||'').slice(0,10);
    if(cd===d){const k=c.sp+'|'+c.game+'|'+m+'|'+c.side;let s=B.get(k);if(!s){s=new Set();B.set(k,s);}s.add(c.voice);return;}
    if(cd<from||cd>=d||!c.graded||c.hit==null)return;
    const k=c.voice+'|'+c.sp+'|'+m+'|'+b3LaneRole(m,c.side,c.line,p),o=U.get(k)||{n:0,u:0};o.n++;o.u+=c.push?0:c.hit?americanToDecimal(p)-1:-1;U.set(k,o);});
  B3LT_C={sig,U,B};return B3LT_C;}
function b3LaneScore(x,s0){const T=b3LaneTable(),m=mkNorm(x.m||x.market),sd=x.sd||x.side,sp=x.sp||s0,who=T.B.get(sp+'|'+x.game+'|'+m+'|'+sd);if(!who)return{s:0,by:[]};
  const role=b3LaneRole(m,sd,x.line,x.price),L=[];who.forEach(v=>{const o=T.U.get(v+'|'+sp+'|'+m+'|'+role);if(o&&o.n>=B3_LANE_N)L.push({v,n:o.n,u:+o.u.toFixed(2),s:o.u/(o.n+B3_LANE_K)});});
  L.sort((a,b)=>b.s-a.s);return{s:+(L.slice(0,2).reduce((t,o)=>t+o.s,0)+0.001*who.size).toFixed(4),by:L.slice(0,2).map(o=>({v:o.v,n:o.n,u:o.u})),role};}
/* a card locked by a pre-v1.73 build keeps the rules it was locked under */
function best3PoolLegacy(by,sp){const pool=[];Object.entries(by).forEach(([s0,B])=>{if(sp&&s0!==sp)return;(B.picks||[]).forEach(x0=>{const x={...x0,sp:x0.sp||s0};const p=best5Prob(x);const ev=best3Ev(x);
    if(x.price==null||x.price<-200||x.price>BEST3_HI||x.incoherent||x.suspect||best3Tier(x)<1||p==null||p<0.45||ev==null||ev<1)return;pool.push({...x,p,ev});});});
  pool.sort((a,b)=>best3Tier(b)-best3Tier(a)||b.ev-a.ev);const u=new Set(),out=[];for(const x of pool){const k=x.sp+'|'+x.game;if(u.has(k))continue;u.add(k);out.push(x);if(out.length===3)break;}out.why={};return out;}
function best3Pool(by,sp,opts){opts=opts||{};if(opts.ignoreTime)return best3PoolLegacy(by,sp);if(typeof seatOn==='function'&&seatOn())return seatPool(by,sp);   /* v3.5.132 · from Dec 27 only the four spots take a seat */
  const pool=[],why={total:0,price:0,day:0,started:0,flag:0,ev:0,tier:0,prob:0,conf:0};const R=deskLaneRec();
  const LO=ruleNow('b3lo');   /* v2.81 · 📏 the price limit the rule audit has in force (default -200) */
  Object.entries(by).forEach(([s0,B])=>{if(sp&&s0!==sp)return;(B.picks||[]).forEach(x0=>{const x={...x0,sp:x0.sp||s0};why.total++;
    if(x.price==null||+x.price<LO||+x.price>BEST3_HI){why.price++;return;}
    if(!opts.ignoreTime&&!tcIsToday(x)){why.day++;return;}
    if(!opts.ignoreTime&&best5Started(x)){why.started++;return;}
    if(x.incoherent||x.suspect){why.flag++;return;}
    if(laneStatus(pickLane(x,s0))==='blocked'){why.lane=(why.lane||0)+1;return;}
    if(pickDisagrees(x,s0)){why.flag++;return;}
    const o=pickConf(x,s0,true)||ruleFloorAdmit(x,s0);if(!o){why.conf++;return;}
    const p=o.cf,ev=(p*americanToDecimal(+x.price)-1)*100;if(ev<0.5){why.ev++;return;}
    pool.push({...x,p,ev,cf:p,conf:o.n,confBy:o.who,fit:pickFit(x,s0,o,R),...(o.tuned?{tuned:true}:{})});});});
  /* v3.5.109 · from Dec 25: a side with 2+ Snipers in their lane, none against, joins under the 62% bar (desk-snp.js) */
  try{if(typeof snsJoin==='function')snsJoin(pool,by,sp,why);}catch(e){}
  /* v3.5.38 · from Dec 1: ranked by the proven lanes of the characters on it (the gates above are unchanged) */
  const LN=b3LaneOn();if(LN)pool.forEach(x=>{const o=b3LaneScore(x,x.sp);x.lane=o.s;x.laneBy=o.by;});
  const rk=LN?(a,b)=>b.lane-a.lane||b.fit-a.fit||b.ev-a.ev:(a,b)=>b.fit-a.fit||b.ev-a.ev;
  pool.sort(rk);
  /* v3.5.75 · from Dec 13: Sniper-backed picks first, the rest fill (desk-snp.js) */
  if(typeof snpSelect==='function'){const Q=snpSelect(pool,rk);if(Q){Q.why=why;if(LN)Q.rank='lane';return Q;}}
  /* v2.50 · one sport can't take all three while another has a qualifying pick: each sport's best first, then the best of the rest */
  const u=new Set(),per=new Set(),out=[];for(const x of pool){if(out.length===3)break;const k=x.sp+'|'+x.game;if(u.has(k)||per.has(x.sp))continue;u.add(k);per.add(x.sp);out.push(x);}
  for(const x of pool){if(out.length===3)break;const k=x.sp+'|'+x.game;if(u.has(k))continue;u.add(k);out.push(x);}
  out.sort(rk);out.why=why;if(LN)out.rank='lane';return out;}
/* v2.80.5 · OPTIONAL — spread the Best 3 across sports (the 🌐 switch on the Best tab). Off by default: the card never
   forces a pick. On: when a sport with games still to play today has no pick that clears the full bar, its best
   near-miss can take the slot of the weakest pick from a sport holding two. The near-miss must pass every safety rule
   the card has (priced -200 to +400, today, not started, not flagged, lane open, model not fighting the market,
   EV +0.5%+) and a character must have it at 55%+ — it just lacks the official 70% call. Marked 🌐 everywhere it shows. */
const B3_SPREAD_KEY='d4.b3spread';
function b3SpreadOn(){try{return get(B3_SPREAD_KEY,false)===true;}catch(e){return false;}}
function b3SpreadToggle(){set(B3_SPREAD_KEY,!b3SpreadOn());try{const S=best5State();if(!S.locked&&typeof renderBest==='function')renderBest();}catch(e){}
  try{if(typeof deskToast==='function')deskToast(b3SpreadOn()?'🌐 Best 3 spread ON — a sport with no qualifying play can take a slot with its best near-miss (marked 🌐)':'Best 3 spread OFF — strict card, no forced picks');}catch(e){}}
function best3Spread(by,top){const out=(top||[]).slice();const have=new Set(out.map(x=>x.sp));const cands=[];
  Object.entries(by||{}).forEach(([s0,B])=>{if(have.has(s0))return;let best=null;
    (B.picks||[]).forEach(x0=>{const x={...x0,sp:x0.sp||s0};
      if(x.price==null||+x.price<ruleNow('b3lo')||+x.price>BEST3_HI)return;
      if(!tcIsToday(x)||best5Started(x)||x.incoherent||x.suspect)return;
      try{if(laneStatus(pickLane(x,s0))==='blocked'||pickDisagrees(x,s0))return;}catch(e){return;}
      const p=pickConfAny(x,s0);if(p==null||p<0.55)return;
      const ev=(p*americanToDecimal(+x.price)-1)*100;if(ev<0.5)return;
      const c={...x,p,ev,cf:p,conf:0,confBy:[],fit:0,spread:true};if(!best||c.p>best.p||(c.p===best.p&&c.ev>best.ev))best=c;});
    if(best)cands.push(best);});
  cands.sort((a,b)=>b.p-a.p||b.ev-a.ev);
  for(const c of cands){if(out.length<3){out.push(c);continue;}
    const cnt={};out.forEach(x=>{cnt[x.sp]=(cnt[x.sp]||0)+1;});const donors=out.filter(x=>!x.spread&&cnt[x.sp]>=2);if(!donors.length)break;
    const weak=donors.reduce((a,b)=>((a.fit||0)<=(b.fit||0)?a:b));out.splice(out.indexOf(weak),1,c);}
  const real=out.filter(x=>!x.spread).sort((a,b)=>b.fit-a.fit||b.ev-a.ev),sp=out.filter(x=>x.spread);const r=real.concat(sp);r.why=top&&top.why;return r;}
/* ══ v2.81 · 📏 THE RULE AUDIT — your history decides the blocking rules ════════════════════════════════════
   Every graded pick the desk ever had (one per game · market · side, rebuilt from the ledger: its price, its best
   character confidence, whether it was official, the model's chance and the market's) is checked against each rule
   that keeps picks off the Best 3. The picks a rule ALONE kept off are scored at their own prices. A rule loosens only
   when those picks made money — 30+ of them, in profit, winning at least 2 points above their break-even — and only as
   far as each loosened band holds up on its own. Hard limits: never past 20 points off the market, never laying more
   than −300, never under 65% confidence (60% until Nov 30). Re-judged once a day from graded games only (today never counts). */
const RULE_KEY='d4.ruletune',RULE_DEF={disagree:0.08,b3lo:-200,floor:0.70};
const RULE_BANDS={disagree:[0.08,0.10,0.12,0.15,0.20],b3lo:[-200,-250,-300],floor:[0.70,0.65]};   /* v3.5.43 · Nov 30: the audit can loosen the floor to 65%, never 60% (his 70/65) */
const RULE_LAB={disagree:'Model vs market gap',b3lo:'Best 3 price limit',floor:'Confidence floor'};
const RULE_MIN_N=30,RULE_BAND_MIN=10,RULE_MIN_EDGE=0.02,RULE_OFF_KEY='d4.ruleoff';
const RULE_CHK={b3lo:'price',floor:'conf',disagree:'disagree'};
let RULE_NOW_C=null,RULE_BUSY=false;
function ruleOn(){try{return get(RULE_OFF_KEY,false)!==true;}catch(e){return true;}}
/* the rule in force right now: re-judged the first time it's asked each day (so a card never changes rules mid-day) */
function ruleNow(k){try{const td=today();
    if(!RULE_NOW_C||RULE_NOW_C.d!==td||Date.now()-RULE_NOW_C.ts>60e3){let T=roGet(RULE_KEY,null,30e3);
      if((!T||T.d!==td)&&!RULE_BUSY){RULE_BUSY=true;try{T=ruleTuneCompute();}catch(e){}RULE_BUSY=false;}
      RULE_NOW_C={d:td,ts:Date.now(),v:ruleOn()&&T&&T.v?T.v:RULE_DEF};}
    const v=RULE_NOW_C.v[k];return v!=null&&isFinite(v)?v:RULE_DEF[k];}catch(e){return RULE_DEF[k];}}
const ruleSnap=()=>({disagree:ruleNow('disagree'),b3lo:ruleNow('b3lo'),floor:ruleNow('floor')});
function ruleCands(){const V=roGet(VOICES_KEY,[],30e3)||[];const td=today();const G=new Map(),SIM=new Map();
  for(const c of V){if(!c||!c.graded||(c.hit==null&&!c.push))continue;const d=String(c.date||'').slice(0,10);if(!d||d>=td)continue;
    if(c.market!=='ml'&&c.market!=='spread'&&c.market!=='total')continue;
    if(c.voice==='Sim'&&c.simP>0&&c.simP<1&&c.mktP>0&&c.mktP<1)SIM.set(d+'|'+c.sp+'|'+c.game+'|'+c.market,c);
    if(!CHARS[c.voice]||META_VOICES.has(c.voice)||confPre(c)||!confPriced(c))continue;
    const k=d+'|'+c.sp+'|'+c.game+'|'+c.market+'|'+c.side;let o=G.get(k);
    if(!o){o={d,sp:c.sp,game:c.game,m:c.market,sd:c.side,pr:[],hit:!!c.hit,push:!!c.push,ocf:0,kcf:0,off:false};G.set(k,o);}
    o.pr.push(+c.price);if(c.voice==='Sim')o.simPr=+c.price;const cf=confOf(c);if(cf==null)continue;
    if(!c.kof&&cf>o.kcf)o.kcf=cf;let off=false;try{off=isOfficial(c);}catch(e){}if(off){o.off=true;if(cf>o.ocf)o.ocf=cf;}}
  const out=[];G.forEach(o=>{const s=SIM.get(o.d+'|'+o.sp+'|'+o.game+'|'+o.m);if(s){const same=s.side===o.sd;o.mp=same?s.simP:1-s.simP;o.mkt=same?s.mktP:1-s.mktP;}
    const P=o.pr.filter(isFinite).sort((a,b)=>a-b);o.price=o.simPr!=null&&isFinite(o.simPr)?o.simPr:P[Math.floor(P.length/2)];delete o.pr;
    if(isFinite(o.price)&&Math.abs(o.price)>=100)out.push(o);});
  return out;}
function ruleScore(L){let w=0,l=0,p=0,u=0,be=0;L.forEach(o=>{const dec=americanToDecimal(o.price);be+=1/dec;if(o.push){p++;return;}if(o.hit){w++;u+=dec-1;}else{l++;u-=1;}});
  const n=w+l;return{n:L.length,w,l,p,u:+u.toFixed(2),be:L.length?+(be/L.length).toFixed(4):null,wr:n?+(w/n).toFixed(4):null};}
/* does a pick clear each rule (at the thresholds given)? — mirrors best3Pool: price window, model vs market,
   an official call (or, loosened, a character at the tuned floor that still pays), and value at that confidence */
function ruleChecks(o,t){const gap=o.mp!=null&&o.mkt!=null?Math.abs(o.mp-o.mkt):null;const dec=americanToDecimal(o.price);
  const fl=t.fl?t.fl[o.m]:confFloor(o.m),k=o.kcf||0,tunedIn=!o.off&&t.floor<fl-1e-9&&k>=t.floor-1e-9&&!(o.d>=CONF_PAY_FROM&&k<0.70-1e-9&&o.price<CONF_PAY_MIN)&&k*dec-1>=-1e-9;
  const p=o.off?o.ocf:tunedIn?k:0;
  return{price:o.price>=t.b3lo&&o.price<=BEST3_HI,disagree:gap==null||gap<t.disagree-1e-9,conf:o.off||tunedIn,value:(p*dec-1)*100>=0.5,gap};}
function ruleTuneCompute(){const C=ruleCands();const t0={...RULE_DEF,fl:{ml:confFloor('ml'),spread:confFloor('spread'),total:confFloor('total')}};const R={d:today(),ts:Date.now(),n:C.length,v:{...RULE_DEF},ev:{},on:true};
  const passAll=C.filter(o=>{const k=ruleChecks(o,t0);return k.price&&k.disagree&&k.conf&&k.value;});R.base=ruleScore(passAll);
  Object.keys(RULE_BANDS).forEach(rk=>{const B=RULE_BANDS[rk],key=RULE_CHK[rk];const rows=[];let cum=[],stop=false,best=RULE_DEF[rk];
    for(let i=1;i<B.length;i++){const t={...t0,[rk]:B[i]},tPrev={...t0,[rk]:B[i-1]};
      /* the picks this band lets in: blocked by this rule alone at the step before, cleared at this one, every other rule passed */
      const band=C.filter(o=>{const a=ruleChecks(o,tPrev),b=ruleChecks(o,t);if(a[key]||!b[key])return false;
        return['price','disagree','conf','value'].every(x=>x===key||b[x]);});
      cum=cum.concat(band);const sb=ruleScore(band),sc=ruleScore(cum);
      /* loosen one band only when that band holds up on its own (10+ picks, not losing) AND everything let in so far is
         30+ picks, in profit, winning 2+ points over its break-even. The first band that fails stops the loosening. */
      const ok=!stop&&sb.n>=RULE_BAND_MIN&&sb.u>=0&&sc.n>=RULE_MIN_N&&sc.u>0&&sc.wr!=null&&sc.be!=null&&sc.wr>=sc.be+RULE_MIN_EDGE;
      rows.push({to:B[i],band:sb,cum:sc,ok});if(ok)best=B[i];else stop=true;}
    R.ev[rk]=rows;R.v[rk]=best;});
  try{set(RULE_KEY,R);}catch(e){}RULE_NOW_C=null;return R;}
function ruleTune(force){try{const T=get(RULE_KEY,null);if(!force&&T&&T.d===today())return T;}catch(e){}return ruleTuneCompute();}
function ruleToggle(){try{set(RULE_OFF_KEY,ruleOn());}catch(e){}RULE_NOW_C=null;try{const S=best5State();if(!S.locked&&typeof renderBest==='function')renderBest();}catch(e){}
  try{if(typeof deskToast==='function')deskToast(ruleOn()?'📏 Rule audit ON — rules loosen only where your history says the blocked picks made money':'📏 Rule audit OFF — every rule back at its default');}catch(e){}}
/* a pick with no official call still makes the Best 3 when the floor has been loosened by the audit:
   a character at the tuned floor (not switched off), and the price pays — under 70% it has to be -150 or longer, and
   confidence × payout must reach 1. Marked 📏 everywhere it shows. */
function ruleFloorAdmit(x,s0){try{let f=ruleNow('floor');if(today()>=CONF_7065_FROM)f=Math.max(f,CONF_FALLBACK);   /* v3.5.43 · never under 65% from Nov 30, even on a card tuned earlier */const mk=mkNorm(x.m||x.market);if(f>=confFloor(mk)-1e-9)return null;
    const I=pickConfIdx().get(pickConfKey(x,s0));if(!I||!(I.mk>=f-1e-9))return null;const p=+x.price,c=I.mk;if(!isFinite(p)||Math.abs(p)<100)return null;
    if(c<0.70-1e-9&&p<CONF_PAY_MIN)return null;if(c*americanToDecimal(p)-1<-1e-9)return null;
    return{cf:c,n:0,who:[I.mkBy],best:I.mkBy,mx:I.mx,tuned:true};}catch(e){return null;}}
const ruleFmt={disagree:v=>Math.round(v*100)+' pts',b3lo:v=>String(v),floor:v=>Math.round(v*100)+'%'};
function ruleBandLab(rk,i,rows){const B=RULE_BANDS[rk];const a=B[i],b=rows[i].to;
  return rk==='disagree'?`${Math.round(a*100)}–${Math.round(b*100)} pts off the market`:rk==='b3lo'?`priced ${b} to ${a-1}`:`${Math.round(b*100)}–${Math.round(a*100)}% confidence`;}
function ruleAuditHtml(){let T=null;try{T=ruleTune(false);}catch(e){return'<div class="tkt"><div class="sub">Rule audit failed: '+txtEsc(String(e&&e.message||e))+'</div></div>';}
  const rec=s=>s&&s.n?`${s.w}-${s.l}${s.p?'-'+s.p:''} · <b style="color:${s.u>=0?'var(--win)':'var(--rust)'}">${s.u>=0?'+':''}${s.u.toFixed(1)}u</b>${s.be!=null?` · needs ${Math.round(s.be*100)}%, hit ${s.wr!=null?Math.round(s.wr*100):'—'}%`:''}`:'none yet';
  const blocks=Object.keys(RULE_BANDS).map(rk=>{const rows=T.ev[rk]||[];const cur=T.v[rk],def=RULE_DEF[rk];
    return`<div class="tkt" style="margin-top:8px"><h3 style="margin:0 0 2px">${RULE_LAB[rk]}: <span style="color:${cur!==def?'var(--win)':'var(--chalk)'}">${ruleFmt[rk](cur)}</span>${cur!==def?` <span class="mono" style="font-size:10px;color:var(--mute)">(was ${ruleFmt[rk](def)})</span>`:''}</h3>
      <div class="sub" style="font-size:10.5px">${cur!==def?'Loosened by your history — the picks it used to block made money.':'Holding — the picks it blocks haven\'t proven they make money.'}</div>
      ${rows.map((r,i)=>`<div class="mono" style="font-size:10px;padding:3px 0;border-top:1px solid var(--rule)">${r.ok?'✅':'⛔'} ${ruleBandLab(rk,i,rows)}: ${rec(r.band)}</div>`).join('')}</div>`;}).join('');
  return`<div class="tkt"><h3 style="margin:0 0 4px">📏 The rule audit — your history decides</h3>
    <div class="sub" style="font-size:10.5px">${T.n} graded picks rebuilt from the ledger (one per game, market and side). Each rule below shows the picks it alone kept off the Best 3, scored at their prices. A rule loosens only when those picks made money (${RULE_MIN_N}+ picks, in profit, ${Math.round(RULE_MIN_EDGE*100)}+ points over break-even), one band at a time. Re-judged daily; today's games never count.</div>
    <div class="mono" style="font-size:10.5px;margin-top:6px">Picks that cleared every rule: ${rec(T.base)}</div>
    <div class="mono" style="font-size:10.5px;margin-top:3px">Audit: <b style="color:${ruleOn()?'var(--win)':'var(--rust)'}">${ruleOn()?'ON — loosened rules are in force':'OFF — every rule at its default'}</b> · judged ${T.ts?new Date(T.ts).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'—'}</div>
    <div class="bar" style="margin-top:6px"><button onclick="ruleTune(true);try{renderRecordsHub()}catch(e){}">↻ Re-judge now</button><button onclick="ruleToggle();try{renderRecordsHub()}catch(e){}">${ruleOn()?'Turn the audit off':'Turn the audit on'}</button></div></div>${blocks}`;}
/* ══ v2.81.3 · 🩺 SYSTEM HEALTH — every loop that keeps the picks honest: its last good run, what's wrong, and a
   self-healing pass. A loop that failed re-runs on its own (one per 15 minutes, while a page is open); the rule audit
   and the autopilot are re-run when they go stale. Everything shows in Records → 🛠 Engine Room, with a one-line chip
   on the Best tab. Nothing here can run while every page is closed — the app has no server; the robots on GitHub
   (Telegram posts, the data feeds) are the only parts that run on their own. */
const AP_STEPS_KEY='d4.apsteps',HEAL_KEY='d4.heallog';let HEAL_BUSY=false,HEAL_TS=0;
function apStepsNote(steps){try{const M=get(AP_STEPS_KEY,{})||{};const t=Date.now();
  (steps||[]).forEach(x=>{if(!x||!x.k)return;const o=M[x.k]||(M[x.k]={});if(x.ok)o.ok={ts:t,n:x.n,ms:x.ms};else o.fail={ts:t,err:String(x.err||'').slice(0,160)};});set(AP_STEPS_KEY,M);}catch(e){}}
async function apStepRun(k,why){const S=(typeof AP_STEPS!=='undefined'?AP_STEPS:[]).find(x=>x[0]===k);if(!S)return null;const t=Date.now();let r;
  try{let v=S[3]();if(v&&typeof v.then==='function')v=await v;r={k,ok:1,n:typeof apNum==='function'?apNum(v):null,ms:Date.now()-t};}catch(e){r={k,ok:0,err:String(e&&e.message||e).slice(0,160),ms:Date.now()-t};}
  apStepsNote([r]);healLog(why||'rerun '+k,r.ok?'ok':'failed: '+r.err);return r;}
function healLog(what,res){try{const L=get(HEAL_KEY,[])||[];L.unshift({ts:Date.now(),what,res});set(HEAL_KEY,L.slice(0,30));}catch(e){}}
const hAgo=ts=>{if(!ts)return'never';const m=Math.round((Date.now()-ts)/60e3);return m<1?'just now':m<60?m+' min ago':m<48*60?Math.round(m/60)+' h ago':Math.round(m/1440)+' days ago';};
const ctHour=()=>{try{return+new Intl.DateTimeFormat('en-US',{timeZone:APP_TZ,hour:'numeric',hour12:false}).format(new Date())%24;}catch(e){return 12;}};
/* every check: st = ok | warn | bad | info, with the fix that heals it (when one exists) */
function healthChecks(deep){const C=[];const add=(k,lab,st,note,fix,last)=>C.push({k,lab,st,note,fix:fix||null,last:last||null});
  /* the autopilot and each of its loops */
  let L=[];try{L=roGet(AP_KEY,[],10e3)||[];}catch(e){}const last=L[0];const age=last?(Date.now()-last.ts)/36e5:1e9;
  add('ap','Autopilot (every learning loop)',!last?'bad':age<8?'ok':age<24?'warn':'bad',last?`last full run ${hAgo(last.ts)} (${last.why}) — ${last.steps.filter(x=>x.ok).length}/${last.steps.length} loops ok`:'has not run on this device',age>=8?"apRunSoft('health').then(()=>healthRepaint())":null,last&&last.ts);
  const M=get(AP_STEPS_KEY,{})||{};(typeof AP_STEPS!=='undefined'?AP_STEPS:[]).forEach(([k,lab])=>{const o=M[k];if(!o)return;
    if(o.fail&&(!o.ok||o.fail.ts>o.ok.ts))add('ap:'+k,'Loop · '+lab,'bad',`failed ${hAgo(o.fail.ts)}: ${o.fail.err||'error'}${o.ok?` · last good ${hAgo(o.ok.ts)}`:''}`,`apStepRun('${k}','manual').then(()=>healthRepaint())`,o.fail.ts);});
  /* today's evaluation and card */
  let ran=false,frozen=false,S=null;try{ran=evalRanToday();frozen=deskFrozen();S=roGet(BEST5_KEY,null,5e3);if(S&&S.d!==today())S=null;}catch(e){}   /* read, never rebuild, the card */
  const anyToday=(()=>{try{const T=roGet(TC_KEY,{},10e3)||{};return T.d===today()&&Object.values(T.by||{}).some(B=>(B.picks||[]).length);}catch(e){return false;}})();
  add('eval','Master evaluation',ran?'ok':anyToday&&ctHour()>=11?'warn':'info',ran?(frozen?'ran and frozen today':'ran today — waiting for your 🔒 freeze'):anyToday?'has not run today — tap 🧠 Master evaluation (the card still locks itself 30 min before the first game)':'no games on today\'s boards yet',null);
  if(S)add('best','Best 3 card',S.locked?((S.top3||[]).length?'ok':'info'):'info',S.locked?((S.top3||[]).length?`locked with ${(S.top3||[]).length} pick${(S.top3||[]).length===1?'':'s'}`:'locked empty — no play cleared the bar (Best → why)'):'building — locks at the master evaluation or 30 min before the first game',null);
  /* grading */
  try{const G=get(GHEALTH_KEY,null);const left=(G&&G.left||[]).length;add('grade','Grading (tickets & legs)',left?'warn':'ok',left?`${left} leg${left===1?'':'s'} can't settle yet: ${txtEsc(String((G.left[0]||{}).msg||(G.left[0]||{}).why||'see My Tickets'))}`:'every finished leg is graded',left?"gradeSweep({force:true,user:true}).then(()=>healthRepaint())":null,G&&G.ts);}catch(e){}
  if(deep){try{const H=learnHealth();const stuck=LEARN_SPS.reduce((a,sp)=>a+((H[sp]||{}).stuck||0),0);add('learn','Characters learn every final',stuck?'bad':'ok',stuck?`${stuck} graded results are waiting to be learned`:'nothing stuck',stuck?"brainLearnAll(true);healthRepaint()":null);}catch(e){}}
  /* calibration, confidence, rules */
  try{const H=roGet(CAL_HIST,{},60e3)||{};add('cal','Calibration snapshot',H[today()]?'ok':'warn',H[today()]?'taken today':'not taken today',H[today()]?null:"calSnapshot();healthRepaint()");}catch(e){}
  try{const M2=roGet(CONF_KEY,null,60e3);const a=M2&&M2.ts?(Date.now()-M2.ts)/36e5:1e9;add('conf','Confidence meter (is 70% really 70%?)',a<24?'ok':a<72?'warn':'bad',M2&&M2.ts?`re-learned ${hAgo(M2.ts)} from ${(M2.n||0).toLocaleString()} graded calls`:'not built yet',a>=24?"genSlice(confRebuildG(true)).then(()=>healthRepaint())":null,M2&&M2.ts);}catch(e){}
  try{const R=roGet(RULE_KEY,null,30e3);add('rules','📏 Rule audit',R&&R.d===today()?'ok':'warn',R&&R.d===today()?`judged today from ${R.n} graded picks${ruleOn()?'':' (audit switched off)'}`:'not judged today',R&&R.d===today()?null:"ruleTune(true);healthRepaint()",R&&R.ts);}catch(e){}
  /* lines in */
  try{const B=roGet('d4.bolcache',null,30e3);const f=typeof papiKey==='function'&&!!papiKey(),k=f||(typeof theOddsApiKey==='function'&&!!theOddsApiKey());const fr=B&&B.fr,cl=B&&B.cr&&B.cr.left!=null?+B.cr.left:null;
    add('bol',f?'⚡ Your book\'s lines (free pull)':'⚡ BetOnline lines',!k?'info':B&&B.d===today()?'ok':'info',!k?'no lines key — a free OddsPapi key in Settings reads your book; screenshots and the intake file still work':B&&B.ts?`last pull ${hAgo(B.ts)}${f&&fr&&fr.left!=null?` · ${fr.left} of ${fr.limit} free pulls left`:''}${cl!=null?` · ${cl} ${f?'paid-feed ':''}credits left`:''}${typeof bolAutoOn==='function'&&bolAutoOn()?' · auto ON':''}`:`not pulled yet — tap ⚡ BetOnline lines on Games`,null,B&&B.ts);
    if(f&&fr&&fr.left!=null&&fr.left<25)add('freepulls','Free pulls','warn',`only ${fr.left} left this month, about one a tap; they reset on the 1st`,null);
    if(cl!=null&&cl<30&&!f)add('credits','Odds API credits','warn',`only ${cl} credits left — each pull costs 3 a sport`,null);}catch(e){}
  try{const D=get(DROP_KEY,{})||{};const n=Object.keys(D).filter(h=>h.startsWith(today())).length;if(n)add('drop','Intake file (site drop)','ok',`today's file filed (${n} version${n===1?'':'s'})`,null);}catch(e){}
  try{if(typeof feedHealth==='function'){const F=feedHealth();add('feeds','📡 Closing-line feed (robot)',F.st==='ok'?'ok':F.st==='stale'?'warn':F.st==='down'?'bad':'info',F.lab,F.st==='ok'?null:"feedsTick(true).then(()=>healthRepaint())");}}catch(e){}
  /* sync, publish, freezes */
  try{const has=!!(get(SYNC.repo,'')&&get(SYNC.token,''));const ls=+get(SYNC.last,0)||0;const a=ls?(Date.now()-ls)/36e5:1e9;
    add('sync','Private sync',!has?'info':a<12?'ok':a<48?'warn':'bad',!has?'not set up on this device':`last sync ${hAgo(ls)}`,has&&a>=12?"syncNow().then(()=>healthRepaint())":null,ls);}catch(e){}
  try{const P=get('d4.pubstate',{})||{};if(P.d===today())add('pub','Public page / Telegram handoff',P.ok?'ok':'bad',P.ok?`updated ${hAgo(P.ts)}`:`publish failed: ${txtEsc(String(P.reason||''))}`,P.ok?null:"publishAuto&&publishAuto();setTimeout(healthRepaint,3000)",P.ts);}catch(e){}
  try{const F=(frzList()||[]).filter(x=>x&&x.ts&&Date.now()-x.ts<24*36e5);const rs=F.filter(x=>x.kind==='restart').length;const W=F.filter(x=>x.kind!=='restart').sort((a,b)=>(+b.ms||0)-(+a.ms||0))[0];
    const lab=x=>`${x.kind==='boot'?'slow load':'stuck'} ${((+x.ms||0)/1000).toFixed(1)} s on ${txtEsc(String(x.page||''))}${x.step?' · '+txtEsc(String(x.step)):''}`;
    add('frz','Freeze recorder (last 24 h)',!F.length?'ok':rs||(W&&+W.ms>=5000)?'bad':'warn',!F.length?'no stalls or restarts':`${F.length} event${F.length===1?'':'s'}${rs?` · ${rs} restart${rs===1?'':'s'}`:''}${W?` · worst: ${lab(W)}`:''} — details in Settings → storage`,null);}catch(e){}
  return C;}
const HEALTH_ICO={ok:'🟢',warn:'🟡',bad:'🔴',info:'⚪'};
function healthSummary(){let C=[];try{C=healthChecks(false);}catch(e){}const bad=C.filter(x=>x.st==='bad').length,warn=C.filter(x=>x.st==='warn').length;return{bad,warn,n:C.length,C};}
function healthChipHtml(){const H=healthSummary();const lab=H.bad?`🔴 ${H.bad} need${H.bad===1?'s':''} attention`:H.warn?`🟡 ${H.warn} to check`:'🟢 all systems go';
  return`<a href="#" onclick="REC_VIEW='engine';tab('grades',document.querySelector('nav button[onclick*=grades]'));return false" style="color:${H.bad?'var(--rust)':H.warn?'var(--gold)':'var(--win)'};text-decoration:none">🩺 ${lab}</a>`;}
function healthBoardHtml(){let C=[];try{C=healthChecks(true);}catch(e){return'';}const rank={bad:0,warn:1,info:2,ok:3};C.sort((a,b)=>rank[a.st]-rank[b.st]);
  const H=get(HEAL_KEY,[])||[];const bad=C.filter(x=>x.st==='bad').length,warn=C.filter(x=>x.st==='warn').length;
  return`<div class="tkt" id="healthBoard" style="border-left:3px solid ${bad?'var(--rust)':warn?'var(--gold)':'var(--win)'}"><h3 style="margin:0 0 4px">🩺 System health</h3>
    <div class="sub" style="font-size:10.5px">${bad?`${bad} need${bad===1?'s':''} attention.`:warn?`${warn} to check.`:'Everything that feeds the picks ran when it should.'} A loop that fails re-runs on its own every 15 minutes while a page is open; tap ↻ to run one now.</div>
    ${C.map(x=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule);display:flex;gap:6px;align-items:flex-start"><span>${HEALTH_ICO[x.st]}</span><div style="flex:1"><b>${txtEsc(x.lab)}</b><div style="color:var(--mute);font-size:9.5px">${x.note}</div></div>${x.fix?`<button style="font-size:9.5px;padding:2px 8px" onclick="${x.fix.replace(/"/g,'&quot;')}">↻</button>`:''}</div>`).join('')}
    ${H.length?`<details style="margin-top:6px"><summary class="mono" style="font-size:10px;color:var(--mute)">Self-healing log (${H.length})</summary>${H.slice(0,12).map(h=>`<div class="mono" style="font-size:9.5px;color:var(--mute)">${new Date(h.ts).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} · ${txtEsc(h.what)} → ${txtEsc(h.res)}</div>`).join('')}</details>`:''}</div>`;}
function healthRepaint(){try{const el=document.getElementById('healthBoard');if(el)el.outerHTML=healthBoardHtml();}catch(e){}}
/* the self-healing pass: one fix per tick, idle time only, never on a relay page */
async function healthTick(force){if(HEAL_BUSY)return null;if(!force&&(Date.now()-HEAL_TS<14*60e3||(typeof document!=='undefined'&&document.hidden)))return null;
  if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;
  HEAL_BUSY=true;HEAL_TS=Date.now();try{
    const M=get(AP_STEPS_KEY,{})||{};const failed=Object.entries(M).filter(([k,o])=>o.fail&&(!o.ok||o.fail.ts>o.ok.ts)&&Date.now()-o.fail.ts>10*60e3).sort((a,b)=>a[1].fail.ts-b[1].fail.ts);
    if(failed.length){await deskIdle();return await apStepRun(failed[0][0],'self-heal: '+failed[0][0]);}
    const R=get(RULE_KEY,null);if(!R||R.d!==today()){await deskIdle();try{ruleTune(true);healLog('self-heal: rule audit','ok');}catch(e){healLog('self-heal: rule audit','failed: '+e.message);}return{k:'rules'};}
    const L=get(AP_KEY,[])||[];if(!L[0]||Date.now()-L[0].ts>8*36e5){const r=await apRunSoft('self-heal');if(r)healLog('self-heal: autopilot',`${r.steps.filter(x=>x.ok).length}/${r.steps.length} loops ok`);return{k:'ap'};}
    return null;}finally{HEAL_BUSY=false;}}
if(typeof window!=='undefined'&&!window.__NO_BACKFILL__&&!window.__NO_HEAL__){window.addEventListener('load',()=>setTimeout(()=>{healthTick(true).catch(()=>{});},90e3));setInterval(()=>{healthTick().catch(()=>{});},5*60e3);}
if(typeof engineRoomHtml==='function'&&typeof window!=='undefined'&&!window.__HEALTH_ER__){window.__HEALTH_ER__=1;const ER0=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=healthBoardHtml();}catch(e){}return h+ER0();};}
/* v2.86.6 · why a pick missed the Best 3, in plain words — the audit grouped them by swapping numbers for "#" ("model # vs market #") */
function whyLabel(w){w=String(w||'qualifies');let m;
  if(/^no book price/.test(w))return'no book price yet';
  if((m=w.match(/^priced \S+ — the Best 3 lays (\S+) at most/)))return`priced past ${m[1]} — too expensive for the Best 3`;
  if(/^longer than \+400/.test(w))return'longer than +400 — too long a shot';
  if(/^flagged: model \d+% vs market \d+%/.test(w))return'flagged — the model and the market are far apart';
  if((m=w.match(/^flagged: (.*)/)))return'flagged — '+m[1].replace(/-?\d+(\.\d+)?%?/g,'').replace(/\s+/g,' ').trim();
  if((m=w.match(/^model \d+% vs the market's \d+% — \d+ pts apart; (\d+)\+/)))return`model and market ${m[1]}+ pts apart — treated as a likely model miss`;
  if(/^no character confidence/.test(w))return'no character has a read on it yet';
  if(/sure, but \S+ needs \d+% — never official/.test(w))return'the price asks for more certainty than the model has';
  if((m=w.match(/^most confident character: \d+% — under the (\d+)% rule/)))return`no character is ${m[1]}%+ sure`;
  if((m=w.match(/^the market's chance: \d+% — under the (\d+)% bar/)))return`the market under ${m[1]}%`;
  if(/sure, but the price needs \d+% — no value/.test(w))return'no value at this price';
  return w.replace(/-?\d+(\.\d+)?%?/g,'#').replace(/\s*\(.*?\)\s*/g,' ').slice(0,64).trim();}
/* v2.86.6 · a cloud backup that stopped saving says so on Today, with the reason and a button (Nov 6: the phone's last save was 2:41 PM and nothing showed it) */
function syncWarnHtml(){try{if(typeof grdBannerHtml==='function'){const g=grdBannerHtml();if(g!==null)return g;}if(typeof syncOn!=='function'||!syncOn())return'';const last=+localStorage.getItem(SYNC.last)||0;let F=null;try{F=JSON.parse(localStorage.getItem('d4.syncfail')||'null');}catch(e){}
  if(!F||!(F.ts>last)||Date.now()-last<2*36e5)return'';const when=last?deskT(last)+' '+new Date(last).toLocaleDateString([],{month:'short',day:'numeric'}):'—';
  return`<div class="sub" style="color:var(--rust);margin-top:6px">☁️ The cloud backup hasn't saved since ${when} — ${txtEsc(String(F.msg||'unknown error').slice(0,160))} <button onclick="syncNow(true).then(()=>{try{deskRerender();}catch(e){}})">↻ Sync now</button></div>`;}catch(e){return'';}}
function best3Near(n){if(typeof seatOn==='function'&&seatOn())return seatNearList(n||5);const T=get(TC_KEY,{})||{};if(T.d!==today())return[];const out=[];
  const LO=ruleNow('b3lo'),DIS=ruleNow('disagree');
  Object.entries(T.by||{}).filter(([s0])=>typeof sportOn!=='function'||sportOn(s0)).forEach(([s0,B])=>(B.picks||[]).forEach(x0=>{const x={...x0,sp:x0.sp||s0};if(!tcIsToday(x)||best5Started(x))return;const o=pickConf(x,s0,true)||ruleFloorAdmit(x,s0);const p=o?o.cf:pickConfAny(x,s0);
    const ev=p!=null&&x.price!=null?(p*americanToDecimal(+x.price)-1)*100:null;let why=null;
    try{if(x.price==null)why='no book price';else if(+x.price<LO)why=`priced ${x.price} — the Best 3 lays ${LO} at most${LO!==RULE_DEF.b3lo?' (📏 loosened by the rule audit)':''}`;else if(+x.price>BEST3_HI)why='longer than +400';
      else if(x.incoherent||x.suspect)why='flagged: '+(x.suspect||'incoherent with its other markets');else if(laneStatus(pickLane(x,s0))==='blocked')why='lane blocked: '+laneName(pickLane(x,s0));
      else if(pickDisagrees(x,s0))why=`model ${Math.round(x.mp*100)}% vs the market's ${Math.round(x.mkt*100)}% — ${Math.round(Math.abs(x.mp-x.mkt)*100)} pts apart; ${Math.round(DIS*100)}+ is treated as a likely model miss unless that lane is ✓ proven${DIS!==RULE_DEF.disagree?' (📏 loosened by the rule audit)':''}`;
      else if(!o){const fl=confFloorFor({sp:s0,market:mkNorm(x.m),date:today()});
        why=p==null?'no character confidence on it yet':p>=fl-1e-9&&!confEvOk(x,p,today())?`${Math.round(p*100)}% sure, but ${x.price} needs ${Math.round(imp(+x.price)*100)}% — never official at a price its own number says loses`
          :p>=fl-1e-9&&p<0.70&&+x.price<CONF_PAY_MIN&&today()>=CONF_PAY_FROM?`${Math.round(p*100)}% sure at ${x.price} — under 70%, a pick has to pay ${CONF_PAY_MIN} or better`
          :(()=>{const own=typeof ownLiveOn==='function'&&ownLiveOn({date:today(),voice:'Covers'});const q=x.mkt!=null&&isFinite(+x.mkt)?+x.mkt:null;   /* v3.5.130 · the line names the number the bar really reads */
            return!own&&confMktOn({date:today(),price:x.price,market:mkNorm(x.m)})&&q!=null?`the market's chance: ${Math.round(q*100)}% — under the ${Math.round(fl*100)}% bar (most confident character: ${Math.round(p*100)}%)`:`most confident character: ${Math.round(p*100)}% — under the ${Math.round(fl*100)}% rule`;})();}
      else if(ev<0.5)why=`${Math.round(p*100)}% sure, but the price needs ${Math.round(imp(+x.price)*100)}% — no value`;}catch(e){}
    if(why)out.push({sp:s0,game:x.game,pick:x.pick,price:x.price,p,ev,why,tier:best3Tier(x)});}));
  return out.sort((a,b)=>(b.p||0)-(a.p||0)).slice(0,n||5);}
/* the Best card's 3 props: 70%+ only — your pasted prop lines first, then the characters' calibrated calls, then game-log lines */
function best3Props(){let props=[];const TT={};const plays=(sp,t)=>{const s=TT[sp]||(TT[sp]=teamsToday(sp));return!!t&&s.has(t);};
  try{props=propBoard(null,null).filter(x=>x.matched&&x.best&&x.n>=4&&plays(x.sp,x.team)).map(x=>{const pO=x.pOver,side=pO>=0.5?'over':'under',p=side==='over'?pO:1-pO;
      return{sp:x.sp,player:x.player,team:x.team,stat:x.stat,keys:x.keys,thr:x.thr,side,price:side==='over'?x.over:x.under,p,ev:side==='over'?x.evO:x.evU,mu:x.mu,n:x.n};})
    .filter(x=>x.p>=DESK_PROP_MIN&&(x.ev==null||x.ev>=0)&&(x.price==null||x.price>=DESK_B3_LO)).sort((a,b)=>b.p-a.p).slice(0,3);}catch(e){}
  if(props.length<3){try{const C=cpropToday().filter(c=>c.cal>=DESK_PROP_MIN&&c.fav!=='fade').sort((a,b)=>b.cal-a.cal);
    for(const c of C){if(props.length>=3)break;if(props.some(y=>y.player===c.player))continue;
      props.push({sp:c.sp,player:c.player,team:c.team,stat:CPROP_LAB[c.k]||c.k,keys:[c.k],thr:c.thr-0.5,side:'over',price:null,p:c.cal,ev:null,mu:c.mu,n:null,likely:true,voice:c.voice});}}catch(e){}}
  if(props.length<3){try{const lab={pts:'PTS',reb:'REB',ast:'AST',fg3:'3PM',py:'PASS YDS',ry:'RUSH YDS',wy:'REC YDS',rec:'REC',td:'ATD',h:'H',tb:'TB',hr:'HR',k:'K',s:'SOG',g:'G'};
    const L=['nfl','ncaaf','nba','ncaab','nhl','mlb'].flatMap(sp=>{try{return propLikely(sp,8);}catch(e){return[];}}).filter(x=>x.p>=DESK_PROP_MIN).sort((a,b)=>b.p-a.p);
    for(const x of L){if(props.length>=3)break;if(props.some(y=>y.player===x.player))continue;
      props.push({sp:x.sp,player:x.player,team:x.team,stat:lab[x.k]||x.k,keys:[x.k],thr:x.thr-0.5,side:'over',price:null,p:x.p,ev:null,mu:x.mu,n:x.n,likely:true});}}catch(e){}}
  props.forEach(x=>{if(!x.start)x.start=deskTeamStart(x.sp,x.team);});
  return props;}
/* v3.5.132 · Dec 27: a blocked lane doesn't keep an official pick off the Top 10 or the Official filter any more. Since Dec 3 the picks in blocked
   lanes went 167-92 and the ones in proven lanes 97-74, and with the lanes in charge the paid Top 10 had come up empty */
const laneShut=(x,sp)=>!(typeof seatOn==='function'&&seatOn())&&laneStatus(pickLane(x,sp))==='blocked';
/* the rest of the Top 10 (the Best 3 aren't repeated) */
function subTop10(){const T=get(TC_KEY,{})||{};if(T.d!==today())return[];let best=[];try{best=(best5State().top3||[]).map(x=>deskKey({...x,m:mkNorm(x.m||x.market)}));}catch(e){}
  const R=deskLaneRec();const out=[];
  Object.entries(T.by||{}).forEach(([sp,B])=>{if(typeof sportOn==='function'&&!sportOn(sp))return;   /* v2.80.8 · hidden for its off-season */
    (B.picks||[]).forEach(x0=>{const x={...x0,sp:x0.sp||sp};
    if(x.price==null||amerOk(x.price)==null||+x.price<BK_FLOOR||+x.price>400)return;if(!tcIsToday(x)||best5Started(x))return;if(x.incoherent||x.suspect)return;
    if(laneShut(x,sp)||pickDisagrees(x,sp))return;const o=pickConf(x,sp)||ruleFloorAdmit(x,sp);if(!o)return;const p=o.cf;const ev=(p*americanToDecimal(+amerOk(x.price))-1)*100;if(ev<0)return;
    if(best.includes(deskKey({...x,m:mkNorm(x.m)})))return;out.push({...x,p,ev,cf:p,play:true,fit:pickFit(x,sp,o,R),confBy:o.who,...(o.tuned?{tuned:true}:{})});});});
  const seen=new Set();return out.sort((a,b)=>b.fit-a.fit||b.ev-a.ev).filter(x=>{const k=x.sp+'|'+x.game+'|'+x.m;if(seen.has(k))return false;seen.add(k);return true;}).slice(0,Math.max(0,10-best.length));}
/* v2.82.1 · when the rest of the Top 10 comes up empty, why — counted, never named (the same tests as subTop10, first one that fails) */
function subTop10Why(){const T=get(TC_KEY,{})||{};const W={n:0,best:0,started:0,price:0,flag:0,lane:0,market:0,off:0,ev:0,sports:[]};if(T.d!==today())return W;
  let best=[];try{best=(best5State().top3||[]).map(x=>deskKey({...x,m:mkNorm(x.m||x.market)}));}catch(e){}
  Object.entries(T.by||{}).forEach(([sp,B])=>{if(typeof sportOn==='function'&&!sportOn(sp))return;const P=(B.picks||[]).filter(x=>tcIsToday({...x,sp:x.sp||sp}));if(P.length)W.sports.push(sp);
    P.forEach(x0=>{const x={...x0,sp:x0.sp||sp};W.n++;
      if(best.includes(deskKey({...x,m:mkNorm(x.m)}))){W.best++;return;}if(best5Started(x)){W.started++;return;}
      if(x.price==null||amerOk(x.price)==null||+x.price<BK_FLOOR||+x.price>400){W.price++;return;}if(x.incoherent||x.suspect){W.flag++;return;}
      let bl=false;try{bl=laneShut(x,sp);}catch(e){}if(bl){W.lane++;return;}
      let dis=false;try{dis=pickDisagrees(x,sp);}catch(e){}if(dis){W.market++;return;}
      let o=null;try{o=pickConf(x,sp)||ruleFloorAdmit(x,sp);}catch(e){}if(!o){W.off++;return;}
      if((o.cf*americanToDecimal(+amerOk(x.price))-1)*100<0){W.ev++;return;}});});
  return W;}
/* Today's "Official" filter: the 70% rule + the price + the flags. Frozen at the master evaluation. */
function tfPlayable(x,sp){if(x&&x.fz)return!!x.fz.play;try{if(x.incoherent||x.suspect)return false;if(x.price==null||amerOk(x.price)==null||+x.price<BK_FLOOR)return false;
    if(laneShut(x,sp))return false;if(pickDisagrees(x,sp))return false;const o=pickConf(x,sp);if(!o)return false;return o.cf*americanToDecimal(+amerOk(x.price))-1>=0;}catch(e){return false;}}
function tcFreeze(){const T=(typeof tcHeal==='function'?tcHeal(false):get(TC_KEY,{}))||{};if(T.d!==today())return 0;let n=0;
  Object.entries(T.by||{}).forEach(([sp,B])=>(B.picks||[]).forEach(x=>{if(x.fz)return;const o=pickConf(x,sp);x.fz={play:tfPlayable(x,sp),cf:o?o.cf:pickConfAny(x,sp),off:!!o,by:o?o.who:[],ts:Date.now()};n++;}));
  T.frozen=T.frozen||Date.now();set(TC_KEY,T);return n;}
/* the confidence chip on a pick (Today, game cards) */
function tcConfChip(sp,x){try{const fz=x.fz;const o=fz?{cf:fz.cf,n:fz.off?1:0}:(pickConf(x,sp)||{cf:pickConfAny(x,sp),n:0});if(o.cf==null)return'';
  const off=fz?fz.off:o.n>0;const c=off?(o.cf>=0.8?'var(--gold)':'var(--win)'):'var(--mute)';
  return`<span class="cf-chip${off?' on':''}" style="color:${c};border-color:${c}" title="${off?'Official — a character is '+Math.round(o.cf*100)+'% sure':'Not official — under the 70% rule'}">${off?'✅ ':''}${Math.round(o.cf*100)}%</span>`;}catch(e){return'';}}

/* ── 6 · ONE BANKROLL — the same number on every screen ─────────────────────────
   Starts from the balance you had (the Money tab's, which tracked your staked
   tickets) and moves only with real things: a staked ticket settling, money you
   add or take out, or you setting it to what your book says. No daily cap and no
   ticket cap anymore. "In play" = stakes on tickets that haven't settled.
   Challenges are earmarked slices of this same money, never a second balance. */
const BANK_KEY='d4.bank';
function bankCfg(){let B=get(BANK_KEY,null);if(B&&B.v===1)return B;
  let b=null;try{b=get('d4.bankroll',null);}catch(e){}
  const money=b?BR_BASELINE+(+b.profit||0):BR_BASELINE;const deb=b&&b.debited?Object.values(b.debited).reduce((a,x)=>a+(+x||0),0):0;
  let chal=0;try{chal=msAll().filter(m=>m.status==='active').reduce((a,m)=>a+(+m.balance||0),0);}catch(e){}
  B={v:1,start:+(money+deb).toFixed(2),since:Date.now(),sinceD:today(),adj:[],migr:{money:+money.toFixed(2),banker:parseFloat(get('d4.brAmount',''))||null,challenges:+chal.toFixed(2)},fresh:true};
  set(BANK_KEY,B);return B;}
function bankOpen(){const b=getBankroll();const H=new Set((b.history||[]).map(h=>String(h.id)));const W=getWagers()||{};let open=0;const ids=[];
  (roGet(LS.locked,[],5e3)||[]).forEach(t=>{if(!t||t.archived||TRACKED_ONLY_SOURCES.has(t.source))return;const w=+W[t.id]||0;if(w<=0||H.has(String(t.id)))return;open+=w;ids.push(t.id);});
  return{open:+open.toFixed(2),ids};}
function bankState(){const B=bankCfg();const b=getBankroll();const H=(b.history||[]).filter(h=>(h.ts||0)>=B.since);
  const settled=H.reduce((a,h)=>a+(+h.profit||0),0),adj=(B.adj||[]).reduce((a,x)=>a+(+x.amt||0),0);const O=bankOpen();
  const avail=B.start+adj+settled-O.open;const ws=bkWeekStart();const wk=H.filter(h=>String(h.date)>=ws).reduce((a,h)=>a+(+h.profit||0),0);
  let ear=0;try{ear=ch2All().filter(c=>c.status==='active').reduce((a,c)=>a+Math.max(0,c.pot),0);}catch(e){}
  return{start:B.start,adj,settled:+settled.toFixed(2),open:O.open,openN:O.ids.length,avail:+avail.toFixed(2),total:+(avail+O.open).toFixed(2),week:+wk.toFixed(2),ws,
    w:H.filter(h=>h.won===true).length,l:H.filter(h=>h.won===false).length,pu:H.filter(h=>h.won==='push').length,hist:H,cfg:B,ear:+ear.toFixed(2)};}
function bankBalance(){try{return bankState().avail;}catch(e){return 0;}}
function bankSetBalance(target){target=parseFloat(String(target).replace(/[$,]/g,''));if(!isFinite(target)||target<0)return false;const S=bankState();const B=bankCfg();
  B.adj=(B.adj||[]).concat({ts:Date.now(),d:today(),amt:+(target-S.avail).toFixed(2),note:'set to $'+target.toFixed(2)});delete B.fresh;set(BANK_KEY,B);return true;}
function bankMove(amt,note){amt=parseFloat(String(amt).replace(/[$,]/g,''));if(!isFinite(amt)||!amt)return false;const B=bankCfg();
  B.adj=(B.adj||[]).concat({ts:Date.now(),d:today(),amt:+amt.toFixed(2),note:note||(amt>0?'added':'taken out')});delete B.fresh;set(BANK_KEY,B);return true;}
/* the old monthly ledger keeps settling tickets; it just no longer drops open stakes at a new month */
function getBankroll(){const b=get('d4.bankroll',null);const m=currentMonth();
  if(!b||b.month!==m){const fresh={month:m,profit:0,limitMult:b&&b.limitMult?Math.max(1,b.limitMult):1.0,carriedMult:b&&b.limitMult>1?b.limitMult:null,history:b?b.history||[]:[],debited:b&&b.debited?b.debited:{}};
    set('d4.bankroll',fresh);return fresh;}
  return b;}
function checkStakeAllowed(ticketId,newStake){const w=getWagers()||{};const mine=+w[ticketId]||0;const avail=bankBalance()+mine;
  if(newStake>avail+0.001)return{ok:false,reason:`Only ${deskMoney(Math.max(0,avail))} available in your bankroll.`};return{ok:true};}
function dailyLimit(){return Math.max(0,bankBalance());}
function ticketLimit(){return Math.max(0,bankBalance());}
/* the Banker never puts more than 10% of the bankroll on one day's desk */
function bkBudget(){const B=Math.max(0,bankBalance());return{B,cap:+(B*0.10).toFixed(2),fromLimit:false};}
/* a stake that wins at least $1 (the house rule), ¼-Kelly of the bankroll, capped 2% a ticket */
function deskMinStake(dec){return dec>1?Math.ceil(100/(dec-1)-1e-6)/100:0;}
function deskStake(t,B){const p=t.p,D=t.dec;if(!(D>1)||!(p>0))return 0;const ev=p*D-1;if(ev<=0)return 0;const f=Math.min(0.02,ev/(D-1)/4);
  const s=Math.max(deskMinStake(D),Math.round(B*f*100)/100);return s>B?0:+s.toFixed(2);}
const deskMoney=x=>(x<0?'-$':'$')+Math.abs(+x||0).toFixed(2);

/* ── 7 · THE CHARACTER LEAGUE — $100 a week each, Tuesday to Tuesday ──────────
   Every character starts the week (Tuesday, when the college week starts and the
   NFL week is done) with $100. Each OFFICIAL call it makes is a bet: 2% of its
   current roll, but never a bet that pays under $1 — a -130 favorite needs $1.30
   to win $1. Its locked parlay rides at 1% (same $1 rule). A roll that can't cover
   the next bet is busted for the week. Most units ($1 = 1u) on Monday night wins. */
const LG_START=100;
function lgStake(br,dec,frac){if(!(dec>1))return 0;const st=Math.max(1,Math.round(br*(frac||0.02)*100)/100,Math.ceil(100/(dec-1)-1e-6)/100);return st>br+1e-9?0:+st.toFixed(2);}
function bkRunWeek(ws,V,CP,BYV,CPX){const we=dayShift(ws,6);const out={};
  CHAR_ORDER.forEach(v=>{const calls=(BYV?BYV[v]||[]:V).filter(x=>x.voice===v&&x.graded&&x.date>=ws&&x.date<=we&&isOfficial(x)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    let br=LG_START,peak=LG_START,dd=0,w=0,l=0,p=0,staked=0,bust=0;const byM={};
    const bet=(dec,hit,m,frac)=>{if(hit==null){p++;return;}const st=lgStake(br,dec,frac);if(!st){bust++;return;}staked+=st;const pnl=hit?st*(dec-1):-st;br=+(br+pnl).toFixed(2);
      if(hit)w++;else l++;const M=byM[m]=byM[m]||{pnl:0,n:0};M.pnl+=pnl;M.n++;peak=Math.max(peak,br);dd=Math.max(dd,(peak-br)/peak);};
    calls.forEach(c=>{if(c.push){p++;return;}bet(americanToDecimal(c.price!=null?c.price:-110),c.hit,c.sp+' '+c.market,0.02);});
    /* v2.59 · every parlay counts: the game ticket and the prop ticket (1% each, $1 rule) */
    let pw=0,pL=0,pp=0;[[CP,'parlay'],[typeof CPX!=='undefined'?CPX:null,'prop parlay']].forEach(([M,lab])=>Object.entries(M||{}).forEach(([d,D])=>{if(d<ws||d>we||!D||!D.locked)return;const P=(D.by||{})[v];if(!P||!P.done)return;
      const dec=P.legs.filter(x=>!x.push).reduce((a,x)=>a*americanToDecimal(x.price),1);const b0=br;bet(dec,P.won,lab,0.01);if(br!==b0){if(P.won)pw++;else pL++;pp+=br-b0;}}));
    const ms=Object.entries(byM).filter(([k,x])=>x.n>=3).sort((a,b)=>b[1].pnl-a[1].pnl);
    out[v]={v,br,w,l,p,n:w+l,par:{w:pw,l:pL,pnl:+pp.toFixed(2)},u:+(br-LG_START).toFixed(2),roi:staked?(br-LG_START)/staked:0,dd,bust,best:ms[0]?ms[0][0]:null,worst:ms.length>1?ms[ms.length-1][0]:null};});
  return out;}
function lgLabel(ws){const f=d=>new Date(d+'T12:00:00').toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});return`${f(ws)} → ${f(dayShift(ws,7))}`;}
function leagueHtml(compact){let L;try{L=bkLedger(true);}catch(e){return'';}const W=L.weeks[0];const rows=Object.values(W.R).filter(x=>x.n||!compact).sort((a,b)=>b.br-a.br||b.n-a.n);
  const medal=i=>['🥇','🥈','🥉'][i]||`<span class="mono" style="color:var(--mute)">${i+1}</span>`;
  const body=rows.length?rows.map((x,i)=>{const C=CHARS[x.v]||{};const col=x.u>0?'var(--win)':x.u<0?'var(--rust)':'var(--chalk)';
    return`<div class="lg-row"><div class="lg-rank">${medal(i)}</div><div class="lg-who"><b style="color:${C.color}">${txtEsc(charName(x.v).replace(/^The /,''))}</b><div class="mono lg-sub">${x.w}-${x.l}${x.p?'-'+x.p:''}${x.par&&(x.par.w+x.par.l)?` · 🎟 parlays ${x.par.w}-${x.par.l}, staked $${(x.par.cost||0).toFixed(2)}, ${x.par.pnl>=0?'+':'-'}$${Math.abs(x.par.pnl).toFixed(2)}`:''}${x.best?' · best: '+txtEsc(x.best):''}${x.bust?' · <span style="color:var(--rust)">busted</span>':''}</div></div>
      <div class="lg-roll"><b style="color:${col}">${deskMoney(x.br)}</b><div class="mono lg-sub" style="color:${col}">${x.u>=0?'+':''}${x.u.toFixed(2)}u</div></div></div>`;}).join('')
    :'<div class="sub" style="font-size:11px">No official calls graded yet this week — the race starts with the first one.</div>';
  const hist=L.weeks.slice(1).filter(x=>x.leader).slice(0,4).map(x=>`<span class="mono" style="font-size:10px;margin-right:10px">${new Date(x.ws+'T12:00:00').toLocaleDateString([],{month:'short',day:'numeric'})}: <b style="color:${(CHARS[x.leader.v]||{}).color}">${txtEsc(charName(x.leader.v).replace(/^The /,''))}</b> ${deskMoney(x.leader.br)}</span>`).join('');
  return`<div class="tkt lg-card"><div class="lg-head"><h3>🏁 Character League</h3><span class="mono" style="font-size:10px;color:var(--mute)">${lgLabel(W.ws)}</span></div>
    <div class="sub" style="font-size:10.5px">$100 each, Tuesday to Tuesday — the money resets, so they play to win the week: official calls 5–8%, 60%+ leans 2.5%, every parlay 4% (game and prop tickets), pressing when behind late, protecting a lead. Every bet pays at least $1. Most money Monday night wins.</div>${body}
    ${hist?`<div style="margin-top:6px"><span class="sub" style="font-size:10px">Past winners: </span>${hist}</div>`:''}</div>`;}

/* ── 8 · CHALLENGES — rebuilt: one goal, one pot, one move a day ──────────────
   A challenge earmarks part of your bankroll (the pot) and gives it a goal and a
   deadline. Each day it shows exactly what to play from the frozen card and how
   much — tap Lock it and the ticket lands on My Tickets with the stake. When the
   ticket settles, the pot moves. One copy of each challenge at a time. */
const CH2_KEY='d4.challenges';
const CH2_PRESETS=[
  {id:'climb',ico:'🪜',name:'Steady Climb',pct:0.10,mult:2,start:20,goal:40,days:14,src:'best3',frac:0.12,desc:'The Best 3 as singles. 10% of the pot on each.'},
  {id:'table',ico:'🏦',name:"The Banker's Table",pct:0.05,mult:5,start:25,goal:75,days:21,src:'banker',frac:0.20,desc:"The Banker's own parlay, every day. 8% of the pot."},
  {id:'leader',ico:'🔥',name:'Ride the Leader',pct:0.05,mult:4,start:20,goal:50,days:14,src:'leader',frac:0.20,desc:"The league leader's ticket, every day. 8% of the pot."},
  {id:'grind',ico:'✅',name:'Official Grind',pct:0.20,mult:1.5,start:30,goal:60,days:14,src:'official',frac:0.06,desc:'Every official single in the Top 10. 5% of the pot on each.'}];
const CH2_SRC={best3:'the Best 3 (singles)',banker:"the Banker's parlay",leader:"the league leader's ticket",official:'the official Top 10 (singles)',
  b3lock:"the Best 3's #1 pick",b3par2:"the Best 3's top two (one parlay)",b3par3:'the Best 3 (one parlay)',dog:"the Underdog Spotter's dogs",
  'price:chalk':'official favorites -150 or shorter','price:value':'official picks from -149 to even','price:plus':'official plus-money picks'};
function ch2SrcLab(src){if(src==='road')return'the roadmap (official picks, sized each day)';if(CH2_SRC[src])return CH2_SRC[src];const[k,v]=String(src).split(':');
  if(k==='char')return`${charName(v)}'s ticket`;if(k==='sp')return`official ${(SP_LAB[v]||v).replace(/^\S+\s/,'')} singles`;if(k==='mk')return`official ${v==='ml'?'moneyline':v} singles`;return src;}
function ch2All(){return get(CH2_KEY,[])||[];}
function ch2Save(A){set(CH2_KEY,A);}
function ch2Start(id,custom){const T=ch2Tpl(id);if(!T)return;const A=ch2All();
  if(A.some(c=>c.status==='active'&&c.preset===id)){deskToast(`${T.ico} ${T.name} is already running — one at a time.`,3000);return;}
  const o=custom||{};const start=+(o.start||T.start),goal=+(o.goal||T.goal),days=+(o.days||T.days);
  if(!(start>0&&goal>start&&days>0))return;const avail=bankBalance()-ch2Earmarked();
  if(start>avail+0.001&&!confirm(`Your bankroll has ${deskMoney(Math.max(0,avail))} free (not already in a challenge). Start with a ${deskMoney(start)} pot anyway?`))return;
  A.push({id:Date.now(),preset:id,ico:T.ico,name:T.name,start,goal,days,startDate:today(),src:T.src,frac:T.frac,pot:start,steps:[],status:'active'});ch2Save(A);deskRerender();}
function ch2Earmarked(){return ch2All().filter(c=>c.status==='active').reduce((a,c)=>a+Math.max(0,c.pot),0);}
function ch2Stop(id){const A=ch2All();const c=A.find(x=>x.id===id);if(!c)return;if(!confirm(`End "${c.name}"? The pot (${deskMoney(c.pot)}) stays in your bankroll — it was always part of it.`))return;
  c.status='ended';c.endDate=today();ch2Save(A);deskRerender();}
/* today's plays for a challenge, straight from the frozen card */
function ch2Plays(c){if(c.road)return ch2RoadPlays(c);const out=[];const P=deskPlan();const pot=Math.max(0,c.pot);const single=x=>({label:x.pick,legs:[{sp:x.sp,game:x.game,pick:x.pick,price:+x.price,gd:String(x.start||'').slice(0,10)||today()}],dec:americanToDecimal(+x.price),p:x.p});
  const par=(L,label)=>{if(!L.length)return;const legs=L.map(x=>single(x).legs[0]);out.push({label,legs,dec:L.reduce((a,x)=>a*americanToDecimal(+x.price),1),p:L.reduce((a,x)=>a*(x.p||0.5),1)});};
  const offToday=()=>[...(best5State().top3||[]),...subTop10()];const src=String(c.src||'');
  try{if(c.src==='best3')(best5State().top3||[]).forEach(x=>out.push(single(x)));
    else if(c.src==='official'){(best5State().top3||[]).forEach(x=>out.push(single(x)));subTop10().forEach(x=>out.push(single(x)));}
    else if(src==='b3lock'){const x=(best5State().top3||[])[0];if(x)out.push(single(x));}
    else if(src==='b3par2'){const L=(best5State().top3||[]).slice(0,2);if(L.length===2)par(L,"The Best 3's top two");}
    else if(src==='b3par3'){const L=(best5State().top3||[]).slice(0,3);if(L.length===3)par(L,'The Best 3 parlay');}
    else if(src.startsWith('char:')){const v=src.slice(5);const T=(P.chars||{})[v];if(T&&T.legs&&T.legs.length)out.push({label:`${charName(v)}'s ticket`,legs:T.legs,dec:T.dec,p:T.p});}
    else if(src.startsWith('sp:')){const sp=src.slice(3);offToday().filter(x=>x.sp===sp).forEach(x=>out.push(single(x)));}
    else if(src.startsWith('mk:')){const m=src.slice(3);offToday().filter(x=>mkNorm(x.m||x.market)===m).forEach(x=>out.push(single(x)));}
    else if(src==='price:chalk')offToday().filter(x=>+x.price<=-150).forEach(x=>out.push(single(x)));
    else if(src==='price:value')offToday().filter(x=>+x.price>-150&&(+x.price<0||+x.price===100)).forEach(x=>out.push(single(x)));
    else if(src==='price:plus')offToday().filter(x=>+x.price>0).forEach(x=>out.push(single(x)));
    else if(src==='dog'){const V=roGet(VOICES_KEY,[],30e3)||[];const d=today();V.filter(x=>x.voice==='Dog'&&String(x.date).slice(0,10)===d&&!x.graded&&x.price!=null).sort((a,b)=>(+b.dEdge||0)-(+a.dEdge||0)).slice(0,3)
      .forEach(x=>{let st='';try{const g=(sportGames(x.sp)||[]).find(z=>z.away&&z.home&&z.away.abbr+'@'+z.home.abbr===x.game);st=(g&&(g.start||g.date))||'';}catch(e){}out.push(single({...x,p:+x.dP,start:st}));});}
    else if(c.src==='banker'&&P.own)out.push({label:"The Banker's parlay",legs:P.own.legs,dec:P.own.dec,p:P.own.p});
    else if(c.src==='leader'){const L=bkLedger();const R=Object.values(L.weeks[0].R).filter(x=>x.n).sort((a,b)=>b.br-a.br);const lead=R.find(x=>(P.chars||{})[x.v]);
      if(lead){const T=P.chars[lead.v];out.push({label:`${charName(lead.v)}'s ticket (league leader)`,legs:T.legs,dec:T.dec,p:T.p});}}}catch(e){}
  const done=new Set(c.steps.filter(s=>s.d===today()).map(s=>s.sig));
  return out.filter(o=>o.legs&&o.legs.length&&o.legs.every(l=>!deskStarted(l))).map(o=>{const sig=o.legs.map(l=>l.sp+':'+l.game+':'+l.pick).join('¦');
    const st=Math.max(deskMinStake(o.dec),Math.round(pot*c.frac*100)/100);return{...o,sig,stake:st>pot?0:+st.toFixed(2),taken:done.has(sig)};});}
function ch2Lock(id,i){const A=ch2All();const c=A.find(x=>x.id===id);if(!c||c.status!=='active')return;const o=ch2Plays(c)[i];if(!o||o.taken||!o.stake)return;
  if(o.stake>bankBalance()+0.001){alert(`Not enough in the bankroll for ${deskMoney(o.stake)}.`);return;}
  const L=get(LS.locked,[])||[];const tid=Date.now();const d0=today();
  L.unshift({id:tid,date:d0,name:`${c.ico} ${c.name}`,source:'mine',challenge:c.id,stake:String(o.stake),toWin:String(+(o.stake*(o.dec-1)).toFixed(2)),
    legs:o.legs.map(l=>({id:'ch'+tid+'|'+l.game+'|'+l.pick,game:l.game,pick:l.pick,price:l.price!=null?+l.price:null,sport:l.sp,gameDate:String(l.gd||d0).slice(0,10),date:String(l.gd||d0).slice(0,10),p:l.p||0.5})),p:o.p});
  set(LS.locked,L);saveWager(tid,o.stake);c.steps.push({tid,d:d0,sig:o.sig,stake:o.stake,label:o.label});ch2Save(A);
  deskToast(`🔒 Locked — ${deskMoney(o.stake)} on ${o.label}. It's on My Tickets.`,3200);deskRerender();}
/* settle: a ticket that settled moves the pot by exactly what the bankroll booked */
function ch2Sync(){const A=ch2All();if(!A.length)return A;const L=roGet(LS.locked,[],5e3)||[];const H={};try{(getBankroll().history||[]).forEach(h=>{H[String(h.id)]=h;});}catch(e){}let ch=false;
  A.forEach(c=>{if(c.status!=='active')return;c.steps.forEach(s=>{if(s.done)return;const h=H[String(s.tid)];const t=L.find(x=>String(x.id)===String(s.tid));
      if(h){s.done=true;s.profit=+h.profit||0;s.won=h.won;c.pot=+(c.pot+s.profit).toFixed(2);ch=true;return;}
      if(!t){s.done=true;s.void=true;s.profit=0;ch=true;}});
    const open=c.steps.some(s=>!s.done);const end=dayShift(c.startDate,c.days);
    if(c.pot>=c.goal){c.status='won';c.endDate=today();ch=true;}
    else if(!open&&c.pot<1){c.status='busted';c.endDate=today();ch=true;}
    else if(!open&&today()>=end){c.status='expired';c.endDate=today();ch=true;}});
  if(ch)ch2Save(A);return A;}
function ch2Card(c){const pct=Math.max(0,Math.min(100,(c.pot-0)/(c.goal)*100));const left=Math.max(0,c.days-Math.floor((Date.parse(today())-Date.parse(c.startDate))/864e5));
  const col=c.status==='won'?'var(--gold)':c.status==='active'?(c.pot>=c.start?'var(--win)':'var(--rust)'):'var(--mute)';
  const plays=c.status==='active'?ch2Plays(c):[];const open=c.steps.filter(s=>!s.done);
  const playHtml=c.status!=='active'?'':plays.length?plays.map((o,i)=>`<div class="ch-play"><div style="min-width:0;flex:1"><b>${txtEsc(o.label)}</b> <span class="mono" style="color:var(--gold);font-size:11px">${decimalToAmerican(o.dec)}</span>
        <div class="mono" style="font-size:9.5px;color:var(--mute)">${o.legs.length>1?o.legs.map(l=>txtEsc(pkShow(l))).join(' · ')+' · ':''}${Math.round((o.p||0)*100)}% · stake ${deskMoney(o.stake)} → wins ${deskMoney(o.stake*(o.dec-1))}</div></div>
        ${o.taken?'<span class="mono" style="color:var(--win);font-size:10px">✓ locked</span>':o.stake?`<button class="primary" onclick="ch2Lock(${jsArg(c.id)},${i})">Lock it</button>`:'<span class="mono" style="font-size:10px;color:var(--mute)">pot too small</span>'}</div>`).join('')
      :`<div class="sub" style="font-size:10.5px">${deskFrozen()?'Nothing from '+ch2SrcLab(c.src)+' today — no play is a play.':'Today\'s move shows up after the master evaluation.'}</div>`;
  return`<div class="tkt ch-card" style="border-left:3px solid ${col}"><div class="ch-top"><b>${c.ico} ${txtEsc(c.name)}</b><span class="mono" style="font-size:10px;color:${col}">${c.status==='active'?left+' day'+(left===1?'':'s')+' left':c.status.toUpperCase()}</span></div>
    <div class="ch-nums"><span><b style="color:${col}">${deskMoney(c.pot)}</b> pot</span><span>goal <b>${deskMoney(c.goal)}</b></span><span class="mono" style="font-size:10px;color:var(--mute)">from ${deskMoney(c.start)} · ${ch2SrcLab(c.src)}</span></div>
    <div class="ch-bar"><div style="width:${pct}%;background:${col}"></div></div>
    <div class="mono" style="font-size:9.5px;margin:3px 0">${ch2Miles(c.start,c.goal).map(m=>`<span style="margin-right:8px;color:${c.pot>=m?'var(--win)':'var(--mute)'}">${c.pot>=m?'✓':'○'} ${deskMoney(m)}</span>`).join('')}</div>
    ${c.road&&c.status==='active'?ch2RoadHtml(c):''}
    ${c.status==='active'?`<div class="mktlab">Today's move</div>${playHtml}`:''}
    ${open.length?`<div id="ch2Live_${c.id}">${ch2LiveHtml(c)}</div>`:''}
    ${open.length?`<div class="mono" style="font-size:9.5px;color:var(--mute);margin-top:4px">${open.length} ticket${open.length===1?'':'s'} riding: ${open.map(s=>txtEsc(s.label)+' '+deskMoney(s.stake)).join(' · ')}</div>`:''}
    ${c.status==='active'?`<div class="bar" style="margin-top:6px"><button onclick="ch2Stop(${jsArg(c.id)})">End it</button></div>`:''}</div>`;}
function ch2Html(){const A=ch2Sync();const act=A.filter(c=>c.status==='active'),done=A.filter(c=>c.status!=='active').slice(-4).reverse();
  let board='';try{board=ch2BoardHtml(act);}catch(e){console.warn('challenge board',e);}
  return`<div class="sbar"><h2>Challenges</h2><div class="ln"></div></div>
    ${act.length?act.map(ch2Card).join(''):'<div class="sub" style="font-size:11px;margin:0 3px 6px">No challenge running. Pick one — it earmarks a slice of your bankroll and tells you the move each day.</div>'}
    ${board}
    ${done.length?`<details style="margin-top:6px"><summary class="mono" style="font-size:10.5px;color:var(--mute)">Finished (${done.length})</summary>${done.map(ch2Card).join('')}</details>`:''}`;}
/* ── 8b · THE CHALLENGE BOARD (v2.55) — every source the desk plays from, in every bankroll shape it suits ──
   The four originals stay; around them, a challenge for each source × shape: the Best 3 (singles, the lock,
   two- and three-teamers), every official play, each sport, each market, each price lane, the Banker, the
   league leader, every character's own ticket, and the Underdog Spotter's dogs — warm-ups to moonshots.
   Each card carries the record behind its source (last 30 days, from the graded ledger) and what the same
   plan would have done with the last 14 days of real plays. Same rules as always: one copy of each at a
   time, plays come only from the frozen card, and a challenge with no play today sits out. */
/* v2.61 · MILESTONE CHALLENGES — sized off YOUR bankroll, built to multiply: double in a week, 4X in a week,
   10X in three weeks, 20X in a month. Each shape takes a slice of the bankroll as its pot (the bigger the
   multiple, the smaller the slice) and rides a bigger share of the pot per play. Every card shows the honest
   odds — 1,000 replays of the real plays behind it — and a milestone ladder. */
const CH2_SHAPES={x2:{ico:'🪜',name:'Double Up',pct:0.20,mult:2,days:7,frac:0.20},x3:{ico:'🎯',name:'Triple Threat',pct:0.10,mult:3,days:10,frac:0.25},
  x4:{ico:'⚡',name:'4X Sprint',pct:0.20,mult:4,days:7,frac:0.35},x5:{ico:'💎',name:'Five-Bagger',pct:0.08,mult:5,days:14,frac:0.25},
  x10:{ico:'🔟',name:'Ten-Bagger',pct:0.04,mult:10,days:21,frac:0.30},x20:{ico:'🚀',name:'Moonshot',pct:0.01,mult:20,days:30,frac:0.40}};
const CH2_FOR={single:['x2','x3','x5','x10'],parlay:['x2','x4','x10','x20']};
/* the bankroll the board sizes from (free money only); a round pot ($5s under $100, $25s under $1,000, $100s above) */
function ch2Roll(){let b=0;try{b=bankBalance()-ch2Earmarked();}catch(e){}return b>=20?b:500;}
function ch2Round(x){const u=x<100?5:x<1000?25:100;return Math.max(10,Math.round(x/u)*u);}
function ch2Size(pct,mult){const start=ch2Round(ch2Roll()*pct);return{start,goal:+(start*mult).toFixed(2)};}
const CH2_CATS=[['hot','🔥 Hot right now'],['classic','⭐ Classics'],['best3','⭐ Best 3'],['parlay','🏦 Parlays'],['chars','🎭 Characters'],['sport','🏟 By sport'],['market','🎯 By market'],['price','💲 By price'],['dogs','🐕 Dogs']];
let CH2_CAT='hot',CH2_LIB_C=null;
function ch2Sources(){const S=[['best3','The Best 3','best3','single'],['b3lock','The Lock','best3','single'],['official','Every Official Play','best3','single'],
    ['b3par2','Best 3 Two-Teamer','parlay','parlay'],['b3par3','Best 3 Three-Teamer','parlay','parlay'],['banker',"The Banker's Table",'parlay','parlay'],['leader','Ride the Leader','parlay','parlay']];
  CHAR_ORDER.filter(v=>(!META_VOICES.has(v)||liveKidV(v))&&!PROBATION.has(v)).forEach(v=>S.push(['char:'+v,`${charName(v).replace(/^The /,'')}'s Ticket`,'chars','parlay']));
  ['nfl','ncaaf','nba','ncaab','nhl','mlb'].forEach(sp=>S.push(['sp:'+sp,`${(SP_LAB[sp]||sp).replace(/^\S+\s/,'')} Only`,'sport','single']));
  [['ml','Moneylines Only'],['spread','Spreads Only'],['total','Totals Only']].forEach(([m,l])=>S.push(['mk:'+m,l,'market','single']));
  [['price:chalk','Chalk Walk'],['price:value','Value Lane'],['price:plus','Plus Money']].forEach(([k,l])=>S.push([k,l,'price','single']));
  S.push(['dog','The Dog Pound','dogs','single']);return S;}
function ch2Lib(){const rk=Math.round(ch2Roll());if(CH2_LIB_C&&CH2_LIB_C.rk===rk)return CH2_LIB_C.L;const L=CH2_PRESETS.map(T=>({...T,...ch2Size(T.pct,T.mult),cat:'classic'}));
  ch2Sources().forEach(([src,label,cat,kind])=>CH2_FOR[kind].forEach(sh=>{const H=CH2_SHAPES[sh];if(src==='best3'&&sh==='x2'&&false)return;
    const pct=Math.round(H.frac*100);const Z=ch2Size(H.pct,H.mult);L.push({id:'g:'+src+':'+sh,ico:H.ico,name:`${H.name} · ${label}`,cat,kind,shape:sh,mult:H.mult,start:Z.start,goal:Z.goal,days:H.days,src,frac:H.frac,
      desc:`${kind==='parlay'?'One ticket a day — ':''}${ch2SrcLab(src)}${kind==='single'&&!/single/.test(ch2SrcLab(src))?' as singles':''}. ${pct}% of the pot on each.${src==='dog'?' (The Spotter is on probation — tracked, not official.)':''}`});}));
  CH2_LIB_C={rk,L};return L;}
function ch2Tpl(id){return ch2Lib().find(x=>x.id===id)||null;}
/* the record behind a source: its graded plays by day (singles: each pick; parlays: one ticket a day) */
let CH2_HIST_C=null;
function ch2History(){const V=roGet(VOICES_KEY,[],30e3)||[];const log=roGet('d4.best5log',{},30e3)||{};const CP=roGet(CPAR_KEY,{},30e3)||{};const BK=roGet(BKDAYS_KEY,{},30e3)||{};
  const sig=V.length+'|'+(V.length?V[V.length-1].id:'')+'|'+Object.keys(log).length+'|'+Object.keys(CP).length+'|'+Object.keys(BK).length+'|'+today();
  if(CH2_HIST_C&&CH2_HIST_C.sig===sig)return CH2_HIST_C.H;const from=dayShift(today(),-30);const H={};const add=(src,d,dec,res)=>{if(!(dec>1)||res==null)return;((H[src]||(H[src]={}))[d]||(H[src][d]=[])).push({dec,res});};
  const R=x=>x.push?'p':x.hit===true?1:x.hit===false?0:null;const D=p=>americanToDecimal(+p);
  /* the Best 3, from its log */
  Object.keys(log).filter(d=>d>=from&&d<today()).forEach(d=>{const M=(log[d].picks||[]).filter(x=>x.main);
    M.forEach((x,i)=>{const r=R(x);if(r==null)return;add('best3',d,D(x.price),r);if(i===0)add('b3lock',d,D(x.price),r);});
    [[2,'b3par2'],[3,'b3par3']].forEach(([k,src])=>{const L=M.slice(0,k);if(L.length<k)return;const t=tixDone(L);if(t==null)return;add(src,d,L.filter(x=>!x.push).reduce((a,x)=>a*D(x.price),1),t?1:0);});});
  /* the Banker and every character's ticket */
  Object.entries(BK).forEach(([d,S])=>{if(d<from||!S||!S.own)return;const t=tixDone(S.own.legs||[]);if(t==null)return;add('banker',d,(S.own.legs||[]).filter(x=>!x.push).reduce((a,x)=>a*D(x.price),1)||S.own.dec,t?1:0);});
  Object.entries(CP).forEach(([d,S])=>{if(d<from||!S||!S.locked)return;Object.entries(S.by||{}).forEach(([v,T])=>{if(!T||T.skill||!T.done)return;add('char:'+v,d,(T.legs||[]).filter(x=>!x.push).reduce((a,x)=>a*D(x.price),1),T.won?1:0);});});
  /* official singles by sport, market and price, and the Spotter's dogs — one entry per pick */
  const seen=new Set();V.forEach(x=>{if(!x||!x.graded||x.price==null)return;const d=String(x.date).slice(0,10);if(d<from||d>=today())return;const r=R(x);if(r==null)return;
    if(x.voice==='Dog'){add('dog',d,D(x.price),r);return;}if(!shownV(x.voice))return;let off=false;try{off=isOfficial(x);}catch(e){}if(!off)return;
    const k=d+'|'+x.sp+'|'+x.game+'|'+x.market+'|'+x.side;if(seen.has(k))return;seen.add(k);const dec=D(x.price);
    add('official',d,dec,r);add('sp:'+x.sp,d,dec,r);add('mk:'+x.market,d,dec,r);const p=+x.price;add(p<=-150?'price:chalk':p>0&&p!==100?'price:plus':'price:value',d,dec,r);});
  CH2_HIST_C={sig,H};return H;}
function ch2Record(src){const H=ch2History()[src];if(!H)return null;let w=0,l=0,u=0;Object.values(H).forEach(P=>P.forEach(o=>{if(o.res==='p')return;if(o.res){w++;u+=o.dec-1;}else{l++;u-=1;}}));return w+l?{w,l,u}:null;}
/* what the plan would have done with the last 14 days of real plays */
function ch2Replay(T){const H=ch2History()[T.src];if(!H)return null;const days=Object.keys(H).filter(d=>d>=dayShift(today(),-14)).sort();if(!days.length)return null;
  let pot=T.start,hit=null,n=0;for(const d of days){if(pot<1)break;const P=H[d];let st=P.map(o=>Math.max(deskMinStake(o.dec),Math.round(pot*T.frac*100)/100));const tot=st.reduce((a,x)=>a+x,0);
    if(tot>pot)st=st.map(x=>x*pot/tot);let ch=0;P.forEach((o,i)=>{if(o.res==='p')return;ch+=o.res?st[i]*(o.dec-1):-st[i];});pot=Math.max(0,+(pot+ch).toFixed(2));n++;if(hit==null&&pot>=T.goal)hit=n;}
  return{end:pot,days:n,hit};}
/* the honest odds: 1,000 runs of the plan over its days, each day drawn from the real graded days behind the source */
let CH2_ODDS_C={};
function ch2Odds(T){const H=ch2History()[T.src];if(!H)return null;const days=Object.values(H);if(days.length<3)return null;const k=T.id+'|'+T.start+'|'+days.length;if(CH2_ODDS_C[k])return CH2_ODDS_C[k];
  let seed=days.length*7919+T.days;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};let hit=0,bust=0;const N=1000;
  for(let r=0;r<N;r++){let pot=T.start;for(let i=0;i<T.days;i++){if(pot<1)break;const P=days[Math.floor(rnd()*days.length)];let st=P.map(o=>Math.max(deskMinStake(o.dec),Math.round(pot*T.frac*100)/100));const tot=st.reduce((a,x)=>a+x,0);
      if(tot>pot)st=st.map(x=>x*pot/tot);let ch=0;P.forEach((o,j)=>{if(o.res==='p')return;ch+=o.res?st[j]*(o.dec-1):-st[j];});pot=Math.max(0,pot+ch);if(pot>=T.goal)break;}
    if(pot>=T.goal)hit++;else if(pot<Math.max(1,T.start*0.1))bust++;}
  return(CH2_ODDS_C[k]={hit:hit/N,bust:bust/N});}
function ch2Miles(start,goal){const m=[1.5,2,3,5,10,20].map(x=>+(start*x).toFixed(2)).filter(x=>x<goal-0.01);m.push(goal);return m;}
function ch2BoardHtml(act){const L=ch2Lib();const running=new Set(act.map(c=>c.preset));
  const scored=L.map(T=>({T,R:ch2Record(T.src),P:ch2Replay(T)}));
  const hot=scored.map(o=>({...o,O:ch2Odds(o.T)})).filter(o=>o.O&&o.P&&o.P.days>=3).sort((a,b)=>(b.O.hit*(b.T.mult||2))-(a.O.hit*(a.T.mult||2))).slice(0,12);
  const cat=CH2_CAT==='hot'&&hot.length<3?'classic':CH2_CAT;   /* nothing graded yet → open on the classics, never an empty board */
  const list=cat==='hot'?hot:scored.filter(o=>o.T.cat===cat);
  const chips=`<div class="subnav" style="flex-wrap:wrap;margin:4px 0 6px">${CH2_CATS.map(([k,l])=>`<button class="${cat===k?'on':''}" onclick="CH2_CAT='${k}';deskRerender()">${l}</button>`).join('')}</div>`;
  const card=({T,R,P})=>{const run=running.has(T.id);const pr=P?`<div class="mono" style="font-size:9.5px;color:${P.end>=T.start?'var(--win)':'var(--rust)'}">Last ${P.days} play-day${P.days===1?'':'s'}: ${deskMoney(T.start)} → ${deskMoney(P.end)}${P.hit?` · goal hit on day ${P.hit}`:''}</div>`:'<div class="mono" style="font-size:9.5px;color:var(--mute)">No graded plays in the last 14 days yet</div>';
    const rec=R?`<div class="mono" style="font-size:9.5px;color:var(--mute)">Record behind it (30 days): ${R.w}-${R.l} · ${R.u>=0?'+':''}${R.u.toFixed(1)}u</div>`:'';
    return`<div class="ch-preset" style="cursor:default"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px"><b>${T.ico} ${txtEsc(T.name)}</b></div>
      <div class="mono" style="font-size:11px;color:var(--gold)"><b>${deskMoney(T.start)} → ${deskMoney(T.goal)}</b> · ${T.days} days${T.mult?` · ${T.mult}X`:''}</div>${(()=>{const O=ch2Odds(T);return O?`<div class="mono" style="font-size:9.5px">Odds it gets there: <b style="color:${O.hit>=0.3?'var(--win)':O.hit>=0.1?'var(--gold)':'var(--rust)'}">${Math.round(O.hit*100)}%</b> · busts ${Math.round(O.bust*100)}%</div>`:'';})()}<div class="sub" style="font-size:10px;margin:2px 0">${txtEsc(T.desc)}</div>${rec}${pr}
      <div style="margin-top:6px">${run?'<span class="mono" style="font-size:10px;color:var(--win)">✓ running</span>':`<button class="primary" style="font-size:10.5px" onclick="ch2Start('${T.id}')">Start</button>`}</div></div>`;};
  return`<div class="sbar" style="margin-top:10px"><h2>Challenge board · ${L.length}</h2><div class="ln"></div></div>
    <div class="sub" style="font-size:10px;margin:0 3px">Sized off your bankroll (${deskMoney(ch2Roll())} free). Double in a week, 4X in a week, 10X in three, 20X in a month. Every card shows the odds it gets there and how often it busts — 1,000 replays of the real plays behind it.</div>
    ${chips}<div class="ch-grid">${list.map(card).join('')||'<div class="sub" style="font-size:10.5px">Nothing here yet.</div>'}</div>`;}

/* ── 9 · THE BANKER'S DESK — his own parlay, the tickets he placed, the exposure ── */
function bkDayBuild(){const d=today();const P=deskPlan();const{B,cap}=bkBudget();
  const legOut=l=>({sp:l.sp,game:l.game,gd:l.gd||null,start:l.start||'',m:l.m,sd:l.sd,line:l.line,pick:l.pick,price:l.price,p:+(+l.p).toFixed(4),score:+(+(l.score!=null?l.score:l.p)).toFixed(4),v:l.v,by:l.by||[l.v]});
  let OWN=null;if(P.own){const L=P.own.legs;const sz=bkSize(L.map(x=>({p:x.p,dec:americanToDecimal(x.price)})),L.length,L.length);
    OWN={legs:L.map((l,i)=>legOut({...l,by:(P.own.by||[])[i]||[l.v]})),dec:P.own.dec,p:P.own.p,f:sz?sz.f:0,g:sz?sz.g:0,ev:sz?sz.ev:0,k:L.length,why:`${L.length} legs · ${Math.round(P.own.p*100)}% to cash · official picks 2+ characters made`};}
  const used=new Set((OWN?OWN.legs:[]).map(l=>l.sp+'|'+l.game));const slate=[];
  Object.values(P.chars||{}).map(T=>{const D0=T.dec,p=T.p,ev=p*D0-1,fk=ev>0?ev/(D0-1):0,f=Math.min(0.02,fk/4),g=f>0?p*Math.log(1+f*(D0-1))+(1-p)*Math.log(1-f):0;return{v:T.voice,legs:T.legs,dec:D0,p,f,g,ev};})
    .sort((a,b)=>b.g-a.g||b.ev-a.ev).forEach(o=>{if(slate.length>=3||o.g<=0)return;if(o.legs.some(l=>used.has(l.sp+'|'+l.game)))return;o.legs.forEach(l=>used.add(l.sp+'|'+l.game));
      slate.push({v:o.v,legs:o.legs.map(l=>legOut({...l,v:o.v})),dec:+o.dec.toFixed(4),p:+o.p.toFixed(4),f:o.f,g:o.g,ev:o.ev});});
  const tix=[...(OWN?[OWN]:[]),...slate];tix.forEach(t=>{t.stake=deskStake(t,B);});
  const tot=tix.reduce((a,t)=>a+t.stake,0);if(tot>cap&&tot>0){const sc=cap/tot;tix.forEach(t=>{if(!t.stake)return;const s=Math.round(t.stake*sc*100)/100;t.stake=s>=deskMinStake(t.dec)?s:0;});}
  tix.forEach(t=>{t.toWin=t.stake?+(t.stake*(t.dec-1)).toFixed(2):0;});
  return{d,own:OWN,slate,roll:null,B,cap,fromLimit:false,floor:BK_FLOOR,spent:+tix.reduce((a,t)=>a+t.stake,0).toFixed(2),ts:Date.now(),alloc:true};}
function deskExpoHtml(P){const W=Object.entries(P.where||{}).filter(([k,w])=>w.length>=2).sort((a,b)=>b[1].length-a[1].length);
  if(!W.length)return'<div class="sub" style="font-size:10.5px">No pick is on more than one ticket today.</div>';
  return W.slice(0,12).map(([k,w])=>{const[sp,game,m,sd]=k.split('|');const lab=k.startsWith('prop|')?k.split('|').slice(2).join(' '):`${(SP_LAB[sp]||'').split(' ')[0]} ${gameLabel(sp,game)} · ${({ml:'ML',spread:'spread',total:'total'})[m]||m} ${sd}`;
    return`<div class="mono expo-row"><span class="expo-n${w.length>=EXPO_CAP?' full':''}">${w.length}/${EXPO_CAP}</span> ${txtEsc(lab)} <span style="color:var(--mute)">— ${w.map(txtEsc).join(' · ')}</span></div>`;}).join('');}
function renderBankerTab(){const el=document.getElementById('bankerBody');if(!el)return;try{bkDayGrade();cparGrade();cpxGrade();}catch(e){}
  let S,P;try{S=bkDayState();P=deskPlan();}catch(e){el.innerHTML='<div class="tkt"><div class="sub">'+txtEsc(e.message)+'</div></div>';return;}
  const D=S.locked?S:S.preview;const R=bkDayRecord();const u=o=>`${o.w}-${o.l} · ${o.u>=0?'+':''}${o.u.toFixed(1)}u`;
  const head=`<div class="desk-hero ${S.locked?'locked':''}"><div><div class="desk-k">${S.locked?'🔒 Locked '+new Date(S.lockedAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Preview — locks at the master evaluation'}</div>
      <div class="desk-t">The Banker's desk</div><div class="sub" style="font-size:10.5px">Official picks only (70%+). No pick on more than ${EXPO_CAP} tickets — each lands where it fits best. Ticket length is his call: 2–4 legs.</div></div>
      <div class="desk-rec"><div class="mono">his parlays</div><b>${u(R.own)}</b></div></div>`;
  if(!D){el.innerHTML=head+'<div class="empty">Nothing yet — open today\'s boards so the characters make their calls.</div>';return;}
  BK_SHARE_T=D.own||null;
  const own=D.own?bkTicketHtml('🏦 The Banker\'s parlay',D.own,txtEsc(D.own.why)+(D.own.stake?` · stake <b style="color:var(--win)">${deskMoney(D.own.stake)}</b>`:''),D.d)+(()=>{try{return bkShareHtml(D.own,D.d);}catch(e){return'';}})()
    :`<div class="tkt"><h3>🏦 The Banker's parlay</h3><div class="sub">Needs 2+ games where at least two characters are officially (70%+) on the same side. ${S.locked?'Not today — sitting out is a position.':'Open more boards.'}</div></div>`;
  const CP=cparState();const vs=Object.keys(CP.by||{});
  const chars=vs.length?vs.map(v=>{const T=CP.by[v];const st=(D.slate||[]).find(t=>t.v===v);return bkTicketHtml(`${(CHARS[v]||{}).chip||''} ${txtEsc(charName(v))}`,{...T,legs:T.legs.map(l=>({...l,v}))},st&&st.stake?`🏦 on his slate · stake <b style="color:var(--win)">${deskMoney(st.stake)}</b>`:'',D.d);}).join('')
    :'<div class="sub" style="font-size:11px">No character has 2+ official legs left after the Banker placed the day.</div>';
  const sat=(P.sat||[]).length?`<div class="mono" style="font-size:9.5px;color:var(--mute);margin-top:4px">Sitting out: ${P.sat.map(o=>txtEsc(charName(o.v).replace(/^The /,''))+' ('+txtEsc(o.why)+')').join(' · ')}</div>`:'';
  const budget=`<div class="tkt"><div class="desk-stats"><div><b>${deskMoney(D.B)}</b><span>bankroll</span></div><div><b>${deskMoney(D.cap)}</b><span>10% day cap</span></div><div><b style="color:var(--gold)">${deskMoney(D.spent)}</b><span>on the desk</span></div>
    <div><b style="color:${R.money>=0?'var(--win)':'var(--rust)'}">${R.money>=0?'+':'-'}${deskMoney(Math.abs(R.money)).slice(1)}</b><span>desk P/L</span></div></div>
    <div class="mono" style="font-size:9.5px;color:var(--mute);text-align:center;margin-top:6px">His own ${u(R.own)} · his slate ${u(R.slate)} · stakes are ¼-Kelly, capped 2% a ticket, and every bet wins at least $1</div></div>`;
  el.innerHTML=head+budget+own+`<div class="sbar"><h2>Character tickets · placed by the Banker</h2><div class="ln"></div></div>${chars}${sat}
    <details class="tkt" style="margin-top:8px"><summary><b>🧭 Exposure — where each pick landed</b> <span class="mono" style="font-size:10px;color:var(--mute)">max ${EXPO_CAP} per pick</span></summary>${deskExpoHtml(P)}</details>
    ${(()=>{try{return leagueHtml(true);}catch(e){return'';}})()}`;}

/* ── 10 · BANKROLL (the old Money tab, rebuilt) ─────────────────────────────── */
function bankrollSetHtml(){return'';}
function riskHtml(){return'';}
function missionsHtml(){return'';}
function msFitChip(){return'';}
function bankPrompt(kind){const S=bankState();
  if(kind==='set'){const v=prompt('What is your bankroll right now? (what your book shows, $)',S.avail.toFixed(2));if(v==null)return;if(!bankSetBalance(v))alert('That doesn\'t look like an amount.');}
  else{const v=prompt(kind==='add'?'How much are you adding? ($)':'How much are you taking out? ($)','');if(v==null)return;const a=parseFloat(String(v).replace(/[$,]/g,''));if(!(a>0)){alert('That doesn\'t look like an amount.');return;}bankMove(kind==='add'?a:-a);}
  deskRerender();}
function renderMoneyTab(){const S=bankState();const col=S.avail>=S.start+S.adj?'var(--win)':'var(--rust)';const B=S.cfg;
  let h=`<div class="bank-hero"><div class="bank-k">Your bankroll</div><div class="bank-v" style="color:${col}">${deskMoney(S.avail)}</div>
    <div class="bank-s">${S.open?`${deskMoney(S.open)} in play on ${S.openN} ticket${S.openN===1?'':'s'} · `:''}this week ${S.week>=0?'+':'-'}${deskMoney(Math.abs(S.week)).slice(1)}${S.ear?` · ${deskMoney(S.ear)} earmarked for challenges`:''}</div>
    <div class="bar" style="justify-content:center;margin-top:10px"><button onclick="bankPrompt('set')">Set balance</button><button onclick="bankPrompt('add')">＋ Add</button><button onclick="bankPrompt('out')">－ Take out</button></div></div>`;
  if(B.fresh&&B.migr)h+=`<div class="note" style="border-left:3px solid var(--gold);padding-left:10px"><b style="color:var(--gold)">One bankroll now.</b> It starts at ${deskMoney(B.migr.money)} — your old Money balance. ${B.migr.banker?`The Banker used to size stakes off a separate ${deskMoney(B.migr.banker)}, and the old challenges kept their own pots; `:''}every screen now reads this one number. If your book says something else, tap <b>Set balance</b>. The $5-a-day and $1-a-ticket limits are gone.</div>`;
  /* today's plan from the Banker */
  let D=null;try{const st=bkDayState();D=st.locked?st:st.preview;}catch(e){}
  const best=(()=>{try{return best5State().top3||[];}catch(e){return[];}})();
  const bRow=x=>{const dec=americanToDecimal(+x.price);const t={p:x.p,dec};const s=deskStake(t,Math.max(0,S.avail));return`<div class="plan-row"><div><b>${txtEsc(pkShow(x,true))}</b> <span class="mono" style="color:var(--gold);font-size:11px">${sgnP(x.price)}</span><div class="mono" style="font-size:9.5px;color:var(--mute)">${(SP_LAB[x.sp]||'').split(' ')[0]} ${txtEsc(gameLabel(x.sp,x.game))}${gameWhenHtml(x.sp,x.game,x.start)} · ${Math.round(x.p*100)}% sure</div></div><div class="plan-st">${s?deskMoney(s):'—'}</div></div>`;};
  h+=`<div class="sbar"><h2>Today's plan · from the Banker</h2><div class="ln"></div></div><div class="tkt">
    ${deskFrozen()?'':'<div class="sub" style="font-size:10.5px;margin-bottom:4px">Preview — it locks at the master evaluation.</div>'}
    ${best.length?`<div class="mktlab">⭐ Best 3 — singles</div>${best.map(bRow).join('')}`:'<div class="sub" style="font-size:10.5px">No Best 3 today.</div>'}
    ${D&&D.own?`<div class="mktlab">🏦 The Banker's parlay · ${decimalToAmerican(D.own.dec)} · ${Math.round(D.own.p*100)}% to cash</div><div class="plan-row"><div class="mono" style="font-size:10.5px">${D.own.legs.map(l=>txtEsc(pkShow(l))).join(' · ')}</div><div class="plan-st">${D.own.stake?deskMoney(D.own.stake):'—'}</div></div>`:''}
    <div class="mono" style="font-size:9.5px;color:var(--mute);margin-top:6px">Stakes: ¼-Kelly of ${deskMoney(S.avail)}, max 2% a play, every bet wins at least $1. Nothing forced — if it isn't official, it isn't here.</div></div>`;
  h+=leagueHtml(false);
  h+=ch2Html();
  /* the risk check replays your history 2,000 times — it runs when you open it (or reuses the last run) */
  h+=`<details class="tkt" style="margin-top:8px" ontoggle="if(this.open){const b=this.querySelector('.rr');if(b&&!b.__done){b.__done=1;b.innerHTML=deskRiskHtml(true);}}"><summary><b>🛡 Risk check</b> <span class="mono" style="font-size:10px;color:var(--mute)">risk of ruin, from your own tickets</span></summary><div class="rr">${(typeof ROR_C!=='undefined'&&ROR_C)?deskRiskHtml(true):'<div class="sub mono" style="font-size:10px">Running…</div>'}</div></details>`;
  /* history */
  const H=S.hist.slice().sort((a,b)=>b.ts-a.ts).slice(0,25);const adj=(B.adj||[]).slice().reverse().slice(0,10);
  h+=`<details class="tkt" style="margin-top:10px"><summary><b>History</b> <span class="mono" style="font-size:10px;color:var(--mute)">${S.w}-${S.l}${S.pu?'-'+S.pu:''} since ${fmtDate(new Date(B.sinceD+'T12:00:00'))} · ${S.settled>=0?'+':'-'}${deskMoney(Math.abs(S.settled)).slice(1)}</span></summary>
    ${H.length?H.map(r=>{const c=r.won==='push'?'var(--mute)':r.won?'var(--win)':'var(--rust)';return`<div class="mono hist-row"><span>${txtEsc(r.date)} · ${r.won==='push'?'push':r.won?'won':'lost'} · ${deskMoney(r.stake)} staked</span><b style="color:${c}">${r.profit>=0?'+':'-'}${deskMoney(Math.abs(r.profit)).slice(1)}</b></div>`;}).join(''):'<div class="sub" style="font-size:10.5px">No settled tickets since the bankroll started.</div>'}
    ${adj.length?`<div class="mktlab">Adjustments</div>${adj.map(a=>`<div class="mono hist-row"><span>${txtEsc(a.d)} · ${txtEsc(a.note||'')}</span><b>${a.amt>=0?'+':'-'}${deskMoney(Math.abs(a.amt)).slice(1)}</b></div>`).join('')}`:''}
    <div class="mono" style="font-size:9.5px;color:var(--mute);margin-top:4px">Started at ${deskMoney(S.start)} on ${fmtDate(new Date(B.sinceD+'T12:00:00'))}.</div></details>`;
  return h;}

function deskRiskHtml(){try{const X=riskOfRuin();if(X.need)return`<div class="sub" style="font-size:11px;color:var(--mute)">${txtEsc(X.need)}.</div>`;const c=X.ruin>0.25?'var(--rust)':X.ruin>0.08?'var(--gold)':'var(--win)';
  return`<div class="sub" style="font-size:11px">At your typical stake (${(X.f*100).toFixed(1)}% of bankroll) and your real results (${X.roi>=0?'+':''}${(X.roi*100).toFixed(0)}% per ticket over ${X.n} — ${X.wl.w}-${X.wl.l}${X.wl.p?'-'+X.wl.p:''}): chance of losing 90% within 300 tickets <b style="color:${c}">${(X.ruin*100).toFixed(1)}%</b> · of halving it at some point <b>${(X.half*100).toFixed(0)}%</b>.</div>
    <div class="sub mono" style="font-size:9.5px;color:var(--mute)">Risk of ruin — replays your own ticket history 2,000 times. Under 5% is comfortable; above 25% means the stakes are too big for the edge.</div>`;}catch(e){return'';}}
/* ── 11 · THE VIP CARD — built from the Banker's placed tickets ────────────────
   Best 3 → the rest of the Top 10 → the Banker's parlay → each character's placed
   ticket (2–4 legs, never the old 5-leg dumps) → the props of the day. */
function subCharParlay(v,T){const P=deskPlan();T=T||(P.chars||{})[v];if(!T)return null;return{v,skill:!!T.skill,legs:T.legs.map(l=>({sp:l.sp,game:l.game,pick:l.pick,price:l.price,p:l.p,m:l.m,sd:l.sd,line:l.line,kind:l.kind,player:l.player,team:l.team,k:l.k,thr:l.thr,spec:''})),dec:T.dec,p:T.p};}
function subCard(){let best=null;try{best=best5State();}catch(e){}const R=(()=>{try{return best3Record();}catch(e){return null;}})();const P=deskPlan();
  /* v2.59 · every character's parlay goes on the VIP card — the 70%+ tickets first, then the strong-suit (skill) tickets, then the prop parlays */
  const chars=Object.keys(P.chars||{}).map(v=>subCharParlay(v)).filter(Boolean).sort((a,b)=>(a.skill-b.skill)||b.p-a.p);
  const px=Object.entries(P.px||{}).map(([v,T])=>subCharParlay(v,T)).filter(Boolean).map(x=>({...x,px:true})).sort((a,b)=>b.p-a.p);
  const props=(P.props||[]).map(c=>({...c,cal:c.cal}));
  return{d:today(),best:(best&&best.top3)||[],locked:!!(best&&best.locked),record:R,top10:subTop10(),banker:subBanker(),chars,px,props,alloc:true};}
function subTelegramText(C,mk){mk=mk||(()=>'');const pm=P=>{if(mk.tpl)return`⟦p:${(P.legs||[]).map(tgLegKey).join('¦')}⟧`;try{return tgParlayMark(P.legs,mk);}catch(err){return'';}};
  const mb=l=>mk.tpl?`⟦b:${tgLegKey(l)}⟧`:(mk(l)||'• ');const e=txtEsc,day=new Date(C.d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
  const sp=x=>e((SP_LAB[x.sp]||'').split(' ')[0]);const pc=x=>subPct(x.p!=null?x.p:best5Prob(x));
  const head=`<b>🏆 TheDesk — ${e(day)}</b>${C.record&&(C.record.w+C.record.l)?`\nBest 3 record: <b>${C.record.w}-${C.record.l}${C.record.pu?'-'+C.record.pu:''}</b> (${C.record.u>=0?'+':''}${C.record.u.toFixed(1)}u)`:''}\n<i>${C.best.some(x=>x.seat)||(!C.best.length&&typeof seatOn==='function'&&seatOn(C.d))?`The Best 3 come only from spots with years of results behind them: no filler. The Top 10 are official: a character is ${typeof floorPct==='function'?floorPct(C.d):62}%+ sure.`:'The Best 3 and Top 10 are official: a character is 70%+ sure.'} No pick rides more than ${EXPO_CAP} tickets.</i>`;
  const blocks=[head];
  if(C.best.length)blocks.push(`<b>⭐ TODAY'S BEST ${C.best.length}</b>${C.locked?' 🔒':''}\n`+C.best.map((x,i)=>`${i+1}. ${mk(x)}${x.spread?'🌐 ':''}${x.tuned?'📏 ':''}<b>${e(x.pick)}</b> ${e(tcSgn(x.price))} · ${sp(x)} ${e(gameLabel(x.sp,x.game))} · ${pc(x)}${x.seat&&typeof seatSay==='function'?`\n   <i>${e(seatTag(x))}: ${e(seatSay(x))}</i>`:''}`).join('\n')+(C.best.some(x=>x.spread)?`\n<i>🌐 = spread pick: below the official bar, on the card so every sport gets a play</i>`:'')+(C.best.some(x=>x.tuned)?`\n<i>📏 = history-tuned: under the 70% bar, in because picks like it have made money</i>`:''));
  if(C.top10.length)blocks.push(`<b>🔟 THE REST OF THE TOP 10</b>\n`+C.top10.map((x,i)=>`${i+1+C.best.length}. ${mk(x)}<b>${e(x.pick)}</b> ${e(tcSgn(x.price))} · ${sp(x)} ${e(gameLabel(x.sp,x.game))} · ${subPct(x.p)}`).join('\n'));
  if(C.banker)blocks.push(`${pm(C.banker)}<b>🏦 THE BANKER'S PARLAY</b> ${e(decimalToAmerican(C.banker.dec))} · ${subPct(C.banker.p)} to cash\n`+C.banker.legs.map(l=>mb(l)+e(subLeg(l))).join('\n'));
  const pl=l=>mb(l)+e(l.player?`${cpropLine(l)}${propWhere(l)}`:subLeg(l))+e(subStrength(l));
  const par=(P,tag)=>`${pm(P)}<b>${tag} ${e(charName(P.v))} — ${P.legs.length}-leg</b> ${e(decimalToAmerican(P.dec))} · ${subPct(P.p)} to cash\n`+P.legs.map(pl).join('\n');
  const C70=(C.chars||[]).filter(P=>!P.skill),CSK=(C.chars||[]).filter(P=>P.skill);
  if(C70.length||CSK.length||(C.px||[]).length)blocks.push(`<b>🎭 EVERY CHARACTER'S PARLAY</b>\n<i>Under each leg: 💪 = characters with a PROVEN record in that sport and bet type who are on it · 🚫 = proven characters who are on the other side. More 💪, fewer 🚫 = stronger leg.</i>`);
  C70.forEach(P=>blocks.push(par(P,'🎭')));
  if(CSK.length)blocks.push(`<b>💪 STRONG-SUIT PARLAYS</b>\n<i>Built only from each character's best lanes (where its record is proven). Not every leg is 70%+ — these ride the character's track record.</i>`);
  CSK.forEach(P=>blocks.push(par(P,'💪')));
  (C.px||[]).forEach(P=>blocks.push(par(P,'🎯')));
  if((C.props||[]).length)blocks.push(`<b>🎯 PROPS OF THE DAY</b>\n`+C.props.map(c=>`${mb(c)}${e(charName(c.v))}: <b>${e(cpropLine(c))}</b>${e(propWhere(c))} · ${subPct(c.cal)}${c.fav==='fav'?' ⭐ '+e(c.rec||''):''}`).join('\n'));
  blocks.push('<i>For entertainment. 21+. Gambling problem? Call or text 1-800-MY-RESET.</i>');
  const out=[];let cur='';blocks.forEach(b=>{if((cur+'\n\n'+b).length>3800){if(cur)out.push(cur);cur=b;}else cur=cur?cur+'\n\n'+b:b;});if(cur)out.push(cur);return out;}

/* ── 12 · THE DAILY PROCESS — grade → intake → MASTER EVALUATION (freeze) → publish ──
   One tap runs every sport's evaluation (each sport's page loads in a hidden frame,
   absorbs, re-sims and locks its calls), then freezes the whole day at once: the
   Best 3, the Banker's placement, every character ticket, the Today card's
   official flags. Nothing frozen is ever rebuilt. Then it publishes: the public
   page, the VIP card, the public channel's "card is locked" note.
   The slate day turns over at 5 AM Central, so a game that ends after midnight
   still belongs to the day it started. */
const FREEZE_KEY='d4.freeze';let DESK_EVAL_BUSY=false;
const DESK_BG_EVAL=typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||'')&&/[?&]eval=1/.test(location.search||'');
function deskFrozen(d){const F=roGet(FREEZE_KEY,null,3e3);return!!(F&&F.d===(d||today()));}
function evalRanToday(){if(deskFrozen())return true;if(DESK_EVAL_BUSY||DESK_BG_EVAL)return false;try{const C=evalChainNext();if(C&&C.mode!=='load')return false;}catch(e){}   /* v2.82.1 · mid-relay the evaluation hasn't run yet: Nov 1 the Best 3 locked at 8:18 with one sport read, before NFL */const d=today();const E=roGet(LS_EVAL,{},10e3)||{};if(E.date===d)return true;
  const L=roGet(EVAL_LOCK_KEY,{},10e3)||{};return L.date===d&&Object.keys(L.by||{}).length>0;}
/* one sport's evaluation, without touching the screen */
function deskRunSportEval(sp){
  if(sp==='mlb'){if(typeof masterEvaluation!=='function'||typeof GAMES==='undefined'||!GAMES.length)return false;try{evalPrep('mlb');}catch(e){}const evals=masterEvaluation();const d=today();
    set(LS_EVAL,{date:d,ts:Date.now(),fingerprint:evalInputFingerprint(),evals,sourceCount:(getExt()[d]||[]).length+(get(LS.exttrends,{})[d]||[]).length+(get(LS.extconsensus,{})[d]||[]).length+(get(LS.bookshots,{})[d]||[]).length});
    evalLockMark('mlb');return true;}
  if(sp==='nfl'||sp==='ncaaf'){if(typeof runFootballEval!=='function')return false;runFootballEval(sp);return true;}
  if(sp==='nhl'){if(typeof runNHLMasterEval!=='function')return false;runNHLMasterEval();return true;}
  if(sp==='nba'||sp==='ncaab'){if(typeof runBasketballEval!=='function')return false;runBasketballEval(sp);return true;}
  return false;}
/* the hidden frame: once its board is ready, evaluate and say so */
/* v2.82.1 · …and the page puts its own board on today's card when the board is up (games in, sims done or 15 s), instead of
   waiting for a paint hook that can miss on a relay page — then once more right before it evaluates, like the home page does */
function tcKickBoard(sp,t0){try{const g=(sportGames(sp)||[]).length;if(!g||Date.now()-t0<3000)return false;const k=window.__TC_KICK||0;if(k&&k>=(window.__FB_WEEK_DONE||0))return false;
  let sims=0;try{sims=Object.keys(sportSims(sp)||{}).length;}catch(e){}if(!(sims>=g||sp==='nhl'||Date.now()-t0>15000))return false;
  window.__TC_KICK=Date.now();todaySnapshot(true);return true;}catch(e){return false;}}
/* v2.85.3 · 'load' waits for every image on the page — on a phone, hundreds of team logos and player headshots on the NBA board —
   so a relay page could sit for over a minute before it even started evaluating ("stuck on 4 of 5"). Start when the page's code is in. */
function deskOnReady(fn){if(typeof window==='undefined')return;let done=false;const go=()=>{if(done)return;done=true;try{fn();}catch(e){console.warn('ready',e);}};
  window.addEventListener('load',go);const dcl=()=>setTimeout(go,2500);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',dcl);else dcl();}
if(DESK_BG_EVAL&&typeof window!=='undefined')deskOnReady(()=>{const sp=window.__PAGE_SPORT__||ACTIVE_SPORT;const t0=Date.now(),r0=relayNow();
  const iv=setInterval(()=>{if(window.__CHAIN_SKIP||(typeof CHAIN_LEAVING!=='undefined'&&CHAIN_LEAVING)){clearInterval(iv);return;}   /* v2.86.5 · skipped, or already handing off: don't start an evaluation now */
    let ready=false;try{const W=window.__FB_WEEK_LOADING;if(W&&Date.now()-W<30000&&Date.now()-t0<40000)return;   /* v2.81.5 · the football week is still loading */
    const T=get(TC_KEY,{})||{};const B=T.d===today()&&T.by&&T.by[sp];ready=!!(B&&B.ts>=Math.max(t0-1000,window.__FB_WEEK_DONE||0))||(sportGames(sp)||[]).length===0&&relayNow()-r0>8000;
    if(!ready&&tcKickBoard(sp,t0))return;}catch(e){}
    if(!ready&&relayNow()-r0<40000)return;clearInterval(iv);const g=(()=>{try{return(sportGames(sp)||[]).length;}catch(e){return-1;}})();try{relayLog('board',{sp,games:g,ready:ready?1:0,ms:Date.now()-t0});}catch(e){}
    let ok=false,err='';const te=Date.now();try{if(g>0)todaySnapshot(true);}catch(e){}try{ok=deskRunSportEval(sp);}catch(e){err=String(e&&e.message||e);}
    set('d4.bgeval.'+sp,{ts:Date.now(),ok,err,d:today(),ms:Date.now()-te,games:g});},700);});
function deskSay(h){try{document.querySelectorAll('.deskStatus').forEach(e=>e.innerHTML=h);}catch(e){}}
async function masterEvalAll(){if(DESK_EVAL_BUSY)return;if(deskFrozen()&&!confirm('Today is already frozen. Run the evaluations again? (Nothing frozen will change — only the eval reports refresh.)'))return;
  DESK_EVAL_BUSY=true;evalBackClear();const t0=Date.now();const here=window.__PAGE_SPORT__||ACTIVE_SPORT;const done=[],miss=[];
  try{if(typeof bolAutoMaybe==='function'&&bolAutoOn()){deskSay(`⓪ Pulling ${typeof papiKey==='function'&&papiKey()?'your book\'s':'BetOnline'} lines…`);try{await bolAutoMaybe('master evaluation',2);}catch(e){}}   /* v2.81.2 · fresh book lines first (auto mode) */
    deskSay('① Grading yesterday and calibrating…');await new Promise(r=>setTimeout(r,30));
    try{await apRunAsync(true,'master evaluation');}catch(e){}try{await genSlice(confRebuildG(true));}catch(e){}
    const others=liveSports().filter(sp=>sp!==here&&SPORT_PAGE[sp]);const hereLive=liveSports().includes(here);const N=others.length+(hereLive?1:0);
    relayLog('start',{here,others:others.join(',')});
    deskSay(`② Evaluating ${SP_LAB[here]||here}${hereLive?` here — sport 1 of ${N}`:''}…`);await new Promise(r=>setTimeout(r,30));try{todaySnapshot(true);}catch(e){}
    /* v2.86.6 · the sport evaluated on this page writes its own result too — only relay pages did, so the audit read "not evaluated
       today" for whichever sport you started from (Nov 7, 3:18 AM: CBB, run from the CBB page) */
    {const te=Date.now();let ok=false,err='';try{ok=!!deskRunSportEval(here);if(ok)done.push(here);else err='no games or lines';}catch(e){err=String(e&&e.message||e);console.warn('eval',here,e);miss.push(here);}
      if(hereLive)try{set('d4.bgeval.'+here,{ts:Date.now(),ok,err,d:today(),ms:Date.now()-te,home:1});}catch(e){}}
    /* v2.67.6 · RELAY, not frames. Each sport page is ~2 MB of script; loading one inside another (a hidden iframe) doubled
       the memory and iOS killed the tab — the grey screen, then white, then "A problem repeatedly occurred". Now the app
       walks page to page: evaluate here, open the next sport's page, evaluate, … and come back to freeze. One page alive at a time. */
    if(others.length&&!window.__EVAL_FRAMES__){window.__CHAIN_MINE=1;set(EVAL_CHAIN_KEY,{ts:Date.now(),d:today(),todo:others,order:[...(hereLive?[here]:[]),...others],done,miss,back:location.pathname.split('/').pop()||'TheDesk.html'});
      DESK_EVAL_BUSY=false;deskSay(`${done.includes(here)?'✓ '+(SP_LAB[here]||here)+' done · ':''}② Next: ${SP_LAB[others[0]]||others[0]} — sport ${N-others.length+1} of ${N} (the app hops through each sport, then comes back here)`);relayLog('evaluated',{sp:here,ok:done.includes(here)?1:0});
      setTimeout(()=>evalChainGo(),400);
      /* v2.86.5 · still on this page 12 s later: the hop didn't start — say so, with a button that goes straight there */
      setTimeout(()=>{try{if(document.visibilityState==='visible'&&evalChainNext()){relayLog('hop-stuck');deskSay(`⏸ The hop to the next sport didn't start. <button class="primary" onclick="evalChainResume()">▶ Continue</button>`);}
        /* v3.5.133 · the phone refused to save the run's place, so there is nowhere to hop from: it used to sit on "Next: …" for good */
        else if(document.visibilityState==='visible'&&!CHAIN_LEAVING){relayLog('no-place');deskSay(`⏸ Your phone couldn't save the run's place, so it stopped after ${SP_LAB[here]||here}. <button class="primary" onclick="masterEvalAll()">↻ Run it again</button>`);}}catch(e){}},12000);
      return{done,miss,relay:true};}
    for(const sp of others){deskSay(`② Evaluating ${SP_LAB[sp]||sp} in the background… (${done.length+1} of ${others.length+1})`);
      wbBeforeFrame();const ts=Date.now();const f=document.createElement('iframe');f.src=SPORT_PAGE[sp]+'?bg=1&eval=1&v='+Date.now();f.setAttribute('aria-hidden','true');f.style.cssText='position:absolute;width:1px;height:1px;left:-9999px;border:0;opacity:0';
      document.body.appendChild(f);const got=await new Promise(res=>{const iv=setInterval(()=>{const R=get('d4.bgeval.'+sp,null);if(R&&R.ts>=ts){clearInterval(iv);res(R);}else if(Date.now()-ts>60000){clearInterval(iv);res(null);}},600);});
      try{f.remove();}catch(e){}wbBeforeFrame();if(got&&got.ok)done.push(sp);else miss.push(sp);}
    await masterEvalFinish(done,miss);
  }finally{DESK_EVAL_BUSY=false;}
  try{renderToday(true);}catch(e){}deskRerender();return{done,miss,ms:Date.now()-t0};}
/* v2.67.8 · review mode: the master evaluation stops short of the freeze so the picks can be checked first */
const deskReviewOn=()=>get('d4.reviewFreeze',true)!==false;
function deskEvalReady(){const R=get('d4.evalready',null);return !!(R&&R.d===today()&&!deskFrozen()&&!(typeof seatUnread==='function'&&seatUnread().length));}   /* v3.5.132 · an evaluation the four spots weren't part of isn't ready to freeze: it asks for a new run */
async function deskReviewFreeze(){const R=get('d4.evalready',null)||{};
  try{const U=typeof seatUnread==='function'?seatUnread():[];if(U.length){deskToast(`The four spots haven't read ${U.map(s=>SP_LAB[s]||s).join(', ')} yet: running the master evaluation first`,4500);return masterEvalAll();}}catch(e){}
  if(!confirm('Freeze today\'s picks and publish them?'))return;
  localStorage.removeItem('d4.evalready');DESK_EVAL_BUSY=true;try{await masterEvalFinish(R.done||[],R.miss||[],true);}finally{DESK_EVAL_BUSY=false;}
  try{renderToday(true);}catch(e){}try{deskRerender();}catch(e){}}
function deskFirstStart(){try{const T=get(TC_KEY,{})||{};return Math.min(...Object.values(T.by||{}).flatMap(B=>(B.picks||[]).map(x=>Date.parse(x.start||''))).filter(v=>isFinite(v)&&v>Date.now()-6*36e5&&v<Date.now()+30*36e5),Infinity);}catch(e){return Infinity;}}
function deskTooEarly(){try{if(window.__NO_EARLY_HOLD__)return false;const h=+new Intl.DateTimeFormat('en-US',{timeZone:APP_TZ,hour:'numeric',hourCycle:'h23'}).format(new Date())%24;const eve=h>=21&&today()>bolDayOf(new Date().toISOString());   /* v3.5.127 · tomorrow started tonight counts as early: his look first, never a freeze by itself */
  if(h>=9&&!eve)return false;const f=deskFirstStart();return!(isFinite(f)&&f-Date.now()<2*36e5);}catch(e){return false;}}
async function masterEvalFinish(done,miss,force){
  try{if(typeof tcHeal==='function')tcHeal();}catch(e){}   /* v2.82.2 · every board the relay read is on the card before anything is reviewed or frozen */
  /* v2.86.6 · YOU decide when to freeze. An early run (before 9 AM CT, 2+ hours before the first game) is never frozen on its own —
     a 3 AM run once froze a card with no NBA and no college-basketball prices — it waits for your OK like any review, and
     🔒 Looks good — freeze & publish works at any hour (weekends: lock early, games run all day). */
  const early=!force&&deskTooEarly();
  if(!force&&(deskReviewOn()||early)){const why=window.__RELAY_WHY||{};set('d4.evalready',{d:today(),ts:Date.now(),done,miss,why,early:early||undefined});relayLog('finish',{done:done.join(','),miss:miss.join(','),early:early?1:0});
    deskSay(`<span style="color:var(--gold)">✓ ${done.length} sport${done.length===1?'':'s'} evaluated${done.length?' ('+done.map(s=>SP_LAB[s]||s).join(' · ')+')':''}${miss.length?` · ✗ not evaluated: ${miss.map(s=>(SP_LAB[s]||s)+(why[s]?' ('+txtEsc(why[s])+')':'')).join(', ')} <button onclick='masterEvalOnly(${jsArg(miss)})'>↻ Try ${miss.length===1?SP_LAB[miss[0]]||miss[0]:'them'} again</button>`:''}. ${early?'It\'s early — some books haven\'t posted today\'s lines yet, so prices can still move. ':''}Review the Best card, then tap 🔒 Looks good — freeze &amp; publish whenever you\'re ready.</span>`);
    try{deskToast('Evaluation done — review the picks, then freeze whenever you\'re ready',4000);}catch(e){}return;}
  {
    deskSay('③ Freezing the day…');await new Promise(r=>setTimeout(r,30));DESK_EVAL_BUSY=false;
    const F=await deskFreezeAll('master evaluation · '+done.map(s=>(SP_LAB[s]||s).split(' ').pop()).join(', '));
    /* v2.44 · the Book can hold the freeze (a sport missing from the card, broken inputs) — say so instead of "Frozen" */
    if(!deskFrozen()){let H=null;try{H=typeof bookHold==='function'?bookHold():null;}catch(e){}deskSay(`<span style="color:var(--gold)">⏳ Not frozen yet — the Book is holding it: ${txtEsc((H&&H.why)||'see Records → 📖 The Book')}</span>`);}
    else deskSay(`<span style="color:var(--win)">✓ Frozen ${deskT(F&&F.ts)} — ${done.length} sport${done.length===1?'':'s'} evaluated${miss.length?` · couldn't load ${miss.map(s=>SP_LAB[s]||s).join(', ')} (no games or no lines yet)`:''}. Publishing…</span>`);
  }}
const EVAL_CHAIN_KEY='d4.evalchain';
/* v2.86.5 · the relay's clock runs from its LAST step, not its first: a slow phone walking five boards could pass 15 minutes, and
   every page after that found no relay and sat on its overlay for good. */
function evalChainNext(){const C=get(EVAL_CHAIN_KEY,null);if(!C||C.d!==today()||Date.now()-(C.at||C.ts)>15*60e3)return null;return C;}
function evalChainSave(C){C.at=Date.now();set(EVAL_CHAIN_KEY,C);}
/* v3.5.133 · A RUN THAT STOPPED ISN'T A RUN THAT'S GONE. Dec 28, 2:58 PM, Chris: "Why is master eval glitching?" The screen read
   "Evaluating NFL — sport 0 of 0". His phone's relay log: the 2:50 run had finished at 2:55:29 with all five sports; three minutes later
   the iPhone brought back an old NFL page of that run. The run was over, so the page found no place, and it drew "0 of 0", evaluated NFL
   again for nobody, and after up to 55 seconds left him on the plain NFL page. Same dead end for a run the phone slept through: past
   15 minutes its place read as lost, though every finished sport was still on file. Now a relay page knows which of these it is:
     · its run is still going                      → it does its sport (or, an old page of the run, moves on to the next one)
     · the run stopped under an hour ago           → it carries on from where it stopped
     · the run is over, or older, or another day's → no evaluation: straight back to Today, with a plain line and a button
   …and Today keeps a stopped run (Resume / Finish) for six hours, not 15 minutes. evalChainNext() keeps its 15 minutes:
   the Best 3, the reopen and the sync still stop waiting on a stopped run then, exactly as before. */
const EVAL_CHAIN_CARRY=60*60e3,EVAL_CHAIN_KEEP=6*3600e3;
function evalChainRaw(){const C=get(EVAL_CHAIN_KEY,null);return C&&typeof C==='object'&&[C.todo,C.done,C.miss].every(Array.isArray)?C:null;}
/* a run of today's that went quiet more than 15 minutes ago. A frozen day has nothing left to evaluate. */
function evalChainPaused(){const C=evalChainRaw();if(!C||evalChainNext()||C.d!==today()||Date.now()-(C.at||C.ts)>EVAL_CHAIN_KEEP||deskFrozen())return null;return C;}
/* a relay page (or the page the run comes home to) picks a recent one up again */
function evalChainCarry(){const C=evalChainPaused();if(!C)return null;const q=Date.now()-(C.at||C.ts);if(q>EVAL_CHAIN_CARRY)return null;
  relayLog('carry-on',{quiet:Math.round(q/60e3),todo:C.todo.join(',')});evalChainSave(C);return C;}
/* v2.86.5 · FLIGHT RECORDER — every step of the relay leaves one line in d4.relaylog. It syncs with the cloud copy (the stall log
   stays on the phone), so a relay that stops can be read afterwards: which page, how long it took, whether a page died. */
const RELAY_LOG='d4.relaylog';
function relayLog(ev,x){try{const L=get(RELAY_LOG,[])||[];const o={t:Date.now(),pg:String((typeof location!=='undefined'&&location.pathname.split('/').pop())||'').replace(/\.html$/,''),ev};if(x)Object.assign(o,x);L.push(o);set(RELAY_LOG,L.slice(-120));}catch(e){}}
/* the relay's sports in order, each with its mark: ✓ done · ✗ missed · ⏳ now · ○ still to go */
function evalChainLine(C,me){if(!C)return'';const all=[...(C.order||[]),...(C.done||[]),...(C.miss||[]),...(C.todo||[])];const seen=new Set();const L=[];
  all.forEach(s=>{if(!s||seen.has(s))return;seen.add(s);const m=(C.done||[]).includes(s)?'✓':s===me?'⏳':(C.miss||[]).includes(s)&&!(C.todo||[]).includes(s)?'✗':'○';L.push(m+' '+(SP_LAB[s]||s));});return L.join('  ');}
let CHAIN_LEAVING=false;
function evalChainGo(now){const C=evalChainNext();if(!C||CHAIN_LEAVING)return;CHAIN_LEAVING=true;try{window.__RELAY_LEAVING=Date.now();}catch(e){}try{wbBeforeFrame();}catch(e){}
  /* v2.80.7 · mode 'load' (Load all sports on a phone) walks the same way, without evaluating */
  const ld=C.mode==='load';const sp=C.todo[0];
  const url=sp?SPORT_PAGE[sp]+(ld?'?bg=1&chain=1&v=':'?bg=1&eval=1&chain=1&v=')+Date.now():C.back+(ld?'?loaddone=1&v=':'?evaldone=1&v=')+Date.now();
  relayLog('hop',{to:sp||'home',done:(C.done||[]).join(','),miss:(C.miss||[]).join(','),todo:(C.todo||[]).join(',')});
  /* v2.86.5 · location.replace, not a new history entry: Safari can keep a page you left alive in its back-forward cache, so a relay
     walking five boards could hold several whole copies of the app in memory at once — the opposite of "one page alive at a time".
     And a hop never waits more than 4 s on the storage flush: one IndexedDB write that never answers held the relay forever. */
  let went=false;const go=()=>{if(went)return;went=true;try{location.replace(url);}catch(e){location.href=url;}};
  try{if(typeof wbFlushNow==='function')wbFlushNow();}catch(e){}
  setTimeout(()=>{CHAIN_LEAVING=false;},15000);   /* still here 15 s later (a navigation that didn't take): a later step can try again */
  /* v3.5.133 · …and a relay page still here at 30 s (no signal, or the phone slept on the hop) tries the hop again by itself, three times at most */
  if(EVAL_CHAIN_HOP&&(window.__CHAIN_REHOP=(window.__CHAIN_REHOP||0)+1)<=3)setTimeout(()=>{if(CHAIN_LEAVING||window.__CHAIN_GONE||document.hidden)return;relayLog('hop-again',{to:sp||'home'});evalChainGo();},30000);
  if(now===true){go();return;}
  setTimeout(()=>{if(!went){relayLog('flush-slow');go();}},4000);
  (window.D4_FLUSH?window.D4_FLUSH():Promise.resolve()).then(go,go);}
/* one relay step: this page's sport is done (ok), or not — a first miss gets one more try at the end of the relay */
function evalChainStep(ok,why){if(CHAIN_LEAVING||window.__CHAIN_GONE)return;const C=evalChainNext()||evalChainCarry();const me=window.__PAGE_SPORT__;
  if(!C){relayLog('lost',{sp:me,why:why||''});evalChainGone();return;}
  /* v3.5.133 · this page's sport isn't on the list: an old page of the run came back. It used to take the NEXT sport off the list and mark
     that one missed; now it just moves on to it. */
  const ld=C.mode==='load';const i=(C.todo||[]).indexOf(me);if(i<0){relayLog('old-page',{sp:me,why:why||''});evalChainSave(C);evalChainGo();return;}
  const sp=C.todo.splice(i,1)[0];
  if(ok)C.done.push(sp);
  else if(!ld&&why!=='skipped'&&!(C.retried||[]).includes(sp)){(C.retried=C.retried||[]).push(sp);C.todo.push(sp);}
  else{C.miss.push(sp);(C.why=C.why||{})[sp]=why||'no result';}
  relayLog(ok?'done':'miss',{sp,why:why||'',ms:Date.now()-(window.__CHAIN_T0||Date.now())});evalChainSave(C);evalChainGo();}
/* the page a run goes home to: where it started (its own note, or the last run in the relay log), else this one */
function evalChainHome(){const own=(location.pathname.split('/').pop()||'nfl.html');const ok=f=>Object.values(SPORT_PAGE).includes(f)&&!(typeof sportOn==='function'&&!sportOn(Object.keys(SPORT_PAGE).find(k=>SPORT_PAGE[k]===f)));
  try{const C=evalChainRaw();if(C&&ok(C.back))return C.back;const L=(get(RELAY_LOG,[])||[]).filter(x=>x&&(x.ev==='finish'||x.ev==='back'||x.ev==='start'));const x=L[L.length-1];if(x&&ok(x.pg+'.html'))return x.pg+'.html';}catch(e){}return own;}
/* v3.5.133 · a relay page with no run behind it (finished, cleared, frozen, another day's, or stopped too long ago): nothing is evaluated,
   and it goes straight to Today, which says what happened (evalBackHtml) and has the button. It used to print "0 of 0", evaluate the
   sport anyway, and land on the plain sport page. `from` is when this page was opened (the hop's own time, in its address). */
const EVAL_BACK_K='td.evalback';
function evalChainGone(stop){if(window.__CHAIN_GONE)return;window.__CHAIN_GONE=true;window.__CHAIN_SKIP=1;CHAIN_LEAVING=true;try{window.__RELAY_LEAVING=Date.now();}catch(e){}
  const from=+((location.search.match(/[?&]v=(\d+)/)||[])[1]||0)||0,ld=!/[?&]eval=1/.test(location.search||''),home=typeof stop==='string'?stop:evalChainHome();
  const C=evalChainRaw();const why=stop?'stop':deskFrozen()?'frozen':C&&C.d!==today()?'day':C?'old':'none';
  let nav='';try{nav=(performance.getEntriesByType('navigation')[0]||{}).type||'';}catch(e){}
  relayLog(stop?'stopped':'gone',{sp:window.__PAGE_SPORT__,why,from:from||undefined,nav,hl:history.length,home:home.replace(/\.html$/,'')});
  evalBackSet({why,from,ld:ld?1:0});
  try{localStorage.setItem(LASTTAB_KEY,JSON.stringify({n:'today',p:location.pathname.replace(/[^/]*$/,'')+home,ts:Date.now(),y:0}));}catch(e){}   /* the tab the page reopens on */
  const url=home+'?b='+PAGE_BUILD+'&evalback=1';let went=false;const go=()=>{if(went)return;went=true;try{location.replace(url);}catch(e){location.href=url;}};
  evalChainGoneScreen(url);
  setTimeout(go,1500);(window.D4_FLUSH?window.D4_FLUSH():Promise.resolve()).then(go,go);
  /* still here (no signal, or the phone ignored it): say so, with the way out in his hands */
  setTimeout(()=>evalChainGoneScreen(url,true),8000);}
function evalChainGoneScreen(url,stuck){try{const ov=document.getElementById('chainOv');if(!ov)return;
  ov.innerHTML=`<div style="font-size:34px">↩</div><div style="margin-top:10px">Taking you back to Today</div><div style="color:#cbd5e1;margin-top:6px;font-weight:400">${stuck?'The page didn\'t open. Check your signal, then tap below.':'Nothing is running on this screen.'}</div>`+(stuck?`<button id="chainHome" style="margin-top:18px;padding:12px 20px;border-radius:10px;border:0;background:#f5c542;color:#000;font:700 15px system-ui">Open Today</button>`:'');
  const b=document.getElementById('chainHome');if(b)b.onclick=()=>{location.href=url;};}catch(e){}}
/* a page opened by the relay: show where we are, evaluate when the board is ready, then hop on */
const EVAL_CHAIN_HOP=typeof location!=='undefined'&&/[?&]chain=1/.test(location.search||'');
/* v3.5.133 · a relay page's own clock leaves out the time the phone was asleep: a page that slept used to wake up "out of time" and count
   its sport as missed. Only a gap that began with the page hidden counts as sleep, so a page that is stuck still runs out of time. */
let RELAY_SLEPT=0,RELAY_TICK=Date.now(),RELAY_HID=0;
function relayNow(){const n=Date.now(),g=n-RELAY_TICK;if(RELAY_HID&&g>5000)RELAY_SLEPT+=g;RELAY_TICK=n;if(!(typeof document!=='undefined'&&document.hidden))RELAY_HID=0;return n-RELAY_SLEPT;}
if(EVAL_CHAIN_HOP&&typeof window!=='undefined'){window.__CHAIN_T0=Date.now();
  /* v2.86.5 · a page that died and came back: iOS reloads the same address (same v=), so seeing this address a second time means the
     last attempt never finished. It isn't run a third time — it takes its one retry at the end of the relay, or is skipped.
     v3.5.133 · …unless the phone was asleep when it closed the page (C.nap): that isn't a crash, so the sport gets its real run right here. */
  try{const C=evalChainNext()||evalChainCarry();const me=window.__PAGE_SPORT__;const v=(location.search.match(/[?&]v=(\d+)/)||[])[1]||'';
    if(!C)evalChainGone();
    else{C.seen=C.seen||[];const again=!!v&&C.seen.includes(v);if(v&&!again)C.seen=C.seen.concat(v).slice(-20);const old=!C.todo.includes(me);
      C.naps=C.naps||{};const nap=!old&&again&&C.nap===v&&(C.naps[v]||0)<3;if(nap)C.naps[v]=(C.naps[v]||0)+1;delete C.nap;
      C.tries=C.tries||{};if(!again&&!old)C.tries[me]=(C.tries[me]||0)+1;   /* a reload isn't a new try: the retry at the end still gets its real run */
      let nav='';try{nav=(performance.getEntriesByType('navigation')[0]||{}).type||'';}catch(e){}
      relayLog('arrive',{sp:me,try:C.tries[me],again:again?1:0,store:window.D4_STORE&&window.D4_STORE.on()?1:0,nap:nap?1:undefined,old:old?1:undefined,nav:nav&&nav!=='navigate'?nav:undefined});evalChainSave(C);
      if(old)setTimeout(()=>evalChainGo(),300);   /* an old page of this run came back: its sport is done, so on to the next one */
      else if(C.mode!=='load'&&((again&&!nap)||C.tries[me]>=3))setTimeout(()=>evalChainStep(false,again?'page died and reloaded':'third try'),300);}}catch(e){console.warn('relay arrive',e);}
  /* the phone locks or the app goes to the back mid-sport: the run's place says so, and on waking the page carries on, or goes to Today */
  document.addEventListener('visibilitychange',()=>{try{if(document.hidden){if(!RELAY_HID)RELAY_HID=Date.now();if(CHAIN_LEAVING||window.__CHAIN_GONE)return;
        const C=evalChainNext(),v=(location.search.match(/[?&]v=(\d+)/)||[])[1]||'';if(C&&v){C.nap=v;evalChainSave(C);}return;}
      const q=RELAY_HID?Date.now()-RELAY_HID:0;if(CHAIN_LEAVING||window.__CHAIN_GONE)return;
      const C=evalChainNext()||evalChainCarry();if(!C){evalChainGone();return;}if(q>15000)relayLog('awake',{sp:window.__PAGE_SPORT__,slept:Math.round(q/1000)});delete C.nap;evalChainSave(C);}catch(e){}});
  /* brought back whole by the back gesture: what it holds is from when it was left, so it opens again and reads where the run is now */
  window.addEventListener('pageshow',e=>{if(e&&e.persisted)try{location.reload();}catch(_){}});}
if(EVAL_CHAIN_HOP&&typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>{const C=window.__CHAIN_GONE?null:evalChainNext();const me=window.__PAGE_SPORT__;
  const N=C?new Set([...(C.order||[]),...C.done,...C.miss,...C.todo]).size:0,n=C?C.done.length+C.miss.filter(s=>!C.todo.includes(s)).length+1:0;
  const d=document.createElement('div');d.id='chainOv';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#0b1220;color:#f5c542;display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 16px system-ui;text-align:center;padding:24px';
  /* v3.5.133 · no run behind this page: never a count ("0 of 0") — it is already on its way to Today */
  if(!C){document.body.appendChild(d);evalChainGoneScreen('');if(!window.__CHAIN_GONE)evalChainGone();return;}
  const ld=C.mode==='load',old=!C.todo.includes(me),nx=C.todo[0];
  d.innerHTML=`<div style="font-size:34px">${ld?'⟳':'🔒'}</div><div style="margin-top:10px">${ld?'Loading every board':'Master evaluation'}</div><div id="chainAt" style="color:#cbd5e1;margin-top:6px;font-weight:400">${old?(nx?`Moving on to ${SP_LAB[nx]||nx}…`:'Every sport is done. Heading back…'):`${ld?'Loading':'Evaluating'} ${SP_LAB[me]||''} — sport ${n} of ${N}${(C.retried||[]).includes(me)?' (second try)':''}`}</div><div style="color:#94a3b8;margin-top:10px;font-weight:400;font-size:13px;line-height:1.6">${evalChainLine(C,me)}</div><div style="color:#64748b;margin-top:14px;font-size:12px;font-weight:400">Hang tight — the app comes back on its own.</div><button id="chainSkip" style="margin-top:18px;padding:10px 18px;border-radius:10px;border:1px solid #f5c542;background:transparent;color:#f5c542;font:600 14px system-ui">Skip this sport →</button><button id="chainStop" style="margin-top:12px;padding:10px 14px;border:0;background:transparent;color:#94a3b8;font:600 13px system-ui;text-decoration:underline">Stop and go to Today</button>`;document.body.appendChild(d);
  /* v2.86.5 · Skip goes now — it used to set a flag for a timer that might never look again */
  try{const b=document.getElementById('chainSkip');if(b)b.onclick=()=>{window.__CHAIN_SKIP=1;b.textContent='Skipping…';relayLog('skip',{sp:me});evalChainStep(false,'skipped');};}catch(e){}
  /* v3.5.133 · the way out: an evaluation keeps its place, so Today offers Resume; a board load has nothing to keep */
  try{const b=document.getElementById('chainStop');if(b)b.onclick=()=>{b.textContent='Going to Today…';const R=evalChainRaw(),home=evalChainHome();if(R&&R.mode==='load')localStorage.removeItem(EVAL_CHAIN_KEY);else if(R)evalChainSave(R);evalChainGone(home);};}catch(e){}});
if(EVAL_CHAIN_HOP&&typeof window!=='undefined'){const sp0=window.__PAGE_SPORT__;const t0=Date.now(),r0=relayNow();
  /* v2.86.5 · WATCHDOG — whatever happens on this page, it hands off within 3 minutes (of awake time) */
  setTimeout(function wd(){if(CHAIN_LEAVING||window.__CHAIN_GONE)return;const left=180e3-(relayNow()-r0);if(left>1000){setTimeout(wd,left);return;}relayLog('watchdog',{sp:window.__PAGE_SPORT__||sp0});evalChainStep(false,'page took over 3 minutes');},180e3);
  const iv=setInterval(()=>{if(window.__CHAIN_GONE){clearInterval(iv);return;}const rn=relayNow()-r0;if(CHAIN_LEAVING){clearInterval(iv);return;}const C0=evalChainNext()||evalChainPaused();const ld=C0&&C0.mode==='load';const me=window.__PAGE_SPORT__||sp0;
  let ok=false,ready=false;
  if(ld){const W=window.__FB_WEEK_LOADING;if(W&&Date.now()-W<30000&&rn<45000)return;   /* v2.81.5 · wait for the football week */
    const T=get(TC_KEY,{})||{};const B=T.d===today()&&T.by&&T.by[me];ready=!!(B&&B.ts>=Math.max(t0,window.__FB_WEEK_DONE||0));ok=ready;if(!ready&&tcKickBoard(me,t0))return;if(!ready&&rn<45000)return;}   /* the board is on Today's card */
  else{const R=get('d4.bgeval.'+me,null);ready=!!(R&&R.ts>=t0);ok=ready&&!!R.ok;if(!ready&&rn<((C0&&(C0.retried||[]).includes(me))?40000:55000))return;
    if(ready)relayLog('evaluated',{sp:me,ok:ok?1:0,err:R&&R.err?String(R.err).slice(0,80):'',ms:Date.now()-t0});}
  clearInterval(iv);evalChainStep(ok,ready?(ok?'':((get('d4.bgeval.'+me,null)||{}).err||'no games or lines')):'no result in time');},700);}
/* back home after "Load all sports" */
if(typeof location!=='undefined'&&/[?&]loaddone=1/.test(location.search||'')&&!DESK_BG_EVAL)setTimeout(()=>{const R=evalChainRaw();const C=R&&R.mode!=='load'?null:evalChainNext();if(!R||R.mode==='load')localStorage.removeItem(EVAL_CHAIN_KEY);   /* v3.5.133 · an old "loaded" page brought back mid-evaluation used to throw the evaluation's place away */
  try{history.replaceState(null,'',location.pathname);}catch(e){}
  try{const have=tcSportsLoaded();const msg=`✓ Today's card: ${have.length?have.map(x=>SP_LAB[x]).join(' · '):'no picks yet (upload today\'s lines first)'}${C&&C.miss.length?` · couldn't load ${C.miss.map(x=>SP_LAB[x]||x).join(', ')}`:''}`;
    document.querySelectorAll('.lasStatus').forEach(e=>e.innerHTML=`<span style="color:var(--win)">${msg}</span>`);if(typeof deskToast==='function')deskToast(msg);}catch(e){}
  try{renderToday(true);}catch(e){}},1500);
/* back home: freeze with what the relay gathered */
if(typeof location!=='undefined'&&/[?&]evaldone=1/.test(location.search||'')&&!DESK_BG_EVAL)setTimeout(async()=>{
  /* v3.5.133 · the phone slept on the last hop: the run still finishes. With the review step switched off, finishing is a freeze, so a late one waits for a tap on Today. */
  let C=evalChainNext()||(deskReviewOn()?evalChainCarry():null);if(C&&C.mode==='load')C=null;
  if(!C){const from=+((location.search.match(/[?&]v=(\d+)/)||[])[1]||0)||0;try{history.replaceState(null,'',location.pathname);}catch(e){}
    if(!evalChainStalled())evalBackSet({why:'none',from});try{deskRerender();}catch(e){}return;}
  localStorage.removeItem(EVAL_CHAIN_KEY);
  try{history.replaceState(null,'',location.pathname);}catch(e){}relayLog('back',{done:C.done.join(','),miss:C.miss.join(',')});window.__RELAY_WHY=C.why||{};
  DESK_EVAL_BUSY=true;try{await masterEvalFinish(...evalChainMerge(C));}catch(e){console.warn('eval finish',e);}finally{DESK_EVAL_BUSY=false;}
  try{renderToday(true);}catch(e){}try{deskRerender();}catch(e){}},2500);
/* v2.86.5 · "Try CBB again" re-runs only the sports that missed; the finish then counts them with the ones already evaluated */
function evalChainMerge(C){let done=C.done.slice(),miss=C.miss.slice();
  if(C.only){const P=get('d4.evalready',null);if(P&&P.d===today()){done=[...new Set([...(P.done||[]),...done])];miss=[...new Set([...(P.miss||[]).filter(s=>!done.includes(s)),...miss])];}}
  return[done,miss];}
function masterEvalOnly(list){list=(Array.isArray(list)?list:[list]).filter(sp=>SPORT_PAGE[sp]);if(!list.length||DESK_EVAL_BUSY)return;
  evalBackClear();window.__CHAIN_MINE=1;set(EVAL_CHAIN_KEY,{ts:Date.now(),d:today(),todo:list.slice(),order:list.slice(),done:[],miss:[],only:1,back:location.pathname.split('/').pop()||'TheDesk.html'});
  relayLog('start',{only:list.join(',')});deskSay(`Evaluating ${list.map(s=>SP_LAB[s]||s).join(', ')} again…`);setTimeout(()=>evalChainGo(),300);}
/* v2.86.5 · a relay that stopped (the phone closed a page, the app was shut mid-run) says so on Today, with the two ways out */
function evalChainStalled(){try{if(EVAL_CHAIN_HOP||DESK_BG_EVAL||DESK_EVAL_BUSY||CHAIN_LEAVING)return null;if(/[?&](evaldone|loaddone)=1/.test(location.search||''))return null;
  if(window.__CHAIN_MINE)return null;   /* this page started the relay and is handing it off */
  const C=evalChainNext()||evalChainPaused();if(!C||C.mode==='load')return null;return C;}catch(e){return null;}}   /* v3.5.133 · up to six hours, and a run whose last hop home never landed */
function evalChainResume(){const C=evalChainNext()||evalChainPaused();if(!C)return;evalBackClear();window.__CHAIN_MINE=1;CHAIN_LEAVING=false;relayLog('resume',{todo:C.todo.join(',')});evalChainSave(C);evalChainGo(true);}
async function evalChainFinishNow(){const C=evalChainNext()||evalChainPaused();if(!C)return;evalBackClear();localStorage.removeItem(EVAL_CHAIN_KEY);relayLog('finish-now',{done:C.done.join(','),left:C.todo.join(',')});
  const [done,miss]=evalChainMerge({...C,miss:[...C.miss,...C.todo.filter(s=>!C.miss.includes(s))]});
  DESK_EVAL_BUSY=true;try{await masterEvalFinish(done,miss);}catch(e){console.warn('eval finish',e);}finally{DESK_EVAL_BUSY=false;}try{renderToday(true);}catch(e){}try{deskRerender();}catch(e){}}
function evalChainStalledHtml(){const C=evalChainStalled();if(!C)return'';const at=(C.todo||[])[0];const last=C.at||C.ts,q=Date.now()-last;const N=new Set([...(C.order||[]),...C.done,...C.miss,...C.todo]).size;
  if(!at)return`<div class="sub" style="color:var(--gold);margin-top:6px">⏸ The master evaluation read ${C.done.length} of ${N} sports, but the last step back here didn't run · last step ${deskT(last)}<div class="mono" style="margin-top:3px">${evalChainLine(C,'')}</div></div><div class="bar" style="margin-top:6px"><button class="primary" onclick="evalChainFinishNow()">✓ Finish it</button></div>`;
  return`<div class="sub" style="color:var(--gold);margin-top:6px">⏸ The master evaluation stopped at ${SP_LAB[at]||at} — ${C.done.length} of ${N} sports done · last step ${deskT(last)}.<div class="mono" style="margin-top:3px">${evalChainLine(C,'')}</div>${q>EVAL_CHAIN_CARRY?'<div style="margin-top:3px">The finished sports were read over an hour ago. If the lines have moved, run it again from the top instead.</div>':''}</div><div class="bar" style="margin-top:6px"><button class="primary" onclick="evalChainResume()">▶ Resume from ${SP_LAB[at]||at}</button><button onclick="evalChainFinishNow()">Finish with what's done</button></div>`;}
/* v3.5.133 · the plain line on Today after a leftover relay page sent him back: what that screen was, what happened to its run, one button.
   Kept for this tab only, ten minutes, until he taps OK or starts a run. */
function evalBackGet(){try{const N=JSON.parse(sessionStorage.getItem(EVAL_BACK_K)||'null');return N&&Date.now()-N.ts<10*60e3?N:null;}catch(e){return null;}}
function evalBackSet(o){try{sessionStorage.setItem(EVAL_BACK_K,JSON.stringify({ts:Date.now(),...o}));}catch(e){}}
function evalBackClear(){try{sessionStorage.removeItem(EVAL_BACK_K);}catch(e){}}
function evalBackHtml(){if(EVAL_CHAIN_HOP||DESK_BG_EVAL||DESK_EVAL_BUSY)return'';const N=evalBackGet();if(!N||N.why==='stop')return'';if(!N.ld&&evalChainStalled())return'';   /* a stopped run has its own box, with Resume */
  const at=N.from?' from '+deskT(N.from):'';const R=get('d4.evalready',null);const fin=R&&R.d===today()&&(R.done||[]).length?R:null;const fz=deskFrozen();
  const names=L=>{const a=L.map(s=>txtEsc(String(SP_LAB[s]||s).split(' ').pop()));return a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a.join('');};
  let t,b='';
  if(N.ld){t=`That was a leftover screen${at}, from loading the boards. Nothing was lost.`;b=`<button onclick="evalBackClear();loadAllSports()">⟳ Load every board</button>`;}
  else if(fz)t=`That was a leftover evaluation screen${at}. Today is already frozen, so there is nothing to redo.`;
  else if(fin){t=`That was a leftover evaluation screen${at}. ${fin.ts>=(N.from||0)?'The run itself finished':'Nothing was running behind it, and your last evaluation finished'} at ${deskT(fin.ts)} with ${names(fin.done)}, so nothing was lost.`;b=`<button onclick="masterEvalAll()">↻ Run it again</button>`;}
  else{t=N.why==='day'?'That evaluation screen was from an earlier day, so there was nothing left to finish.':`That was a leftover evaluation screen${at}. Nothing was running behind it.`;b=`<button class="primary" onclick="masterEvalAll()">▶ Run the master evaluation</button>`;}
  return`<div class="eval-back" role="status" style="border:1px solid rgba(245,197,66,.45);border-radius:10px;padding:10px 12px;margin-bottom:10px"><div class="sub" style="color:var(--gold)">↩ ${t}</div><div class="bar" style="margin-top:6px">${b}<button onclick="evalBackClear();deskRerender()">OK</button></div></div>`;}
/* sent back here by a leftover relay page: open on Today */
if(typeof window!=='undefined'&&!EVAL_CHAIN_HOP&&!DESK_BG_EVAL&&/[?&]evalback=1/.test(location.search||'')){try{history.replaceState(null,'',location.pathname);}catch(e){}
  window.addEventListener('load',()=>setTimeout(()=>{try{const g=document.getElementById('v-games');if(g&&g.classList.contains('on')&&document.getElementById('v-today'))tab('today',[...document.querySelectorAll('nav button')].find(x=>/tab\('today'/.test(x.getAttribute('onclick')||''))||null);}catch(e){}},1100));
  /* v3.5.136 · The Forecast sits above the day's steps and fills the screen, so the line (or Resume) was a scroll away: bring it into view, twice while
     the page settles, and never once he has touched the screen */
  let mine=true;['touchstart','wheel','keydown','pointerdown'].forEach(t=>window.addEventListener(t,()=>{mine=false;},{once:true,passive:true}));
  const see=()=>{try{if(!mine)return;const v=document.getElementById('v-today'),c=v&&v.classList.contains('on')&&v.querySelector('.ps-card');if(!c)return;
    /* v3.5.137 · below the header, which stays on top of the page: at 12 px from the top it sat over the line's own words */
    const h=document.querySelector('header'),hb=h&&/sticky|fixed/.test(getComputedStyle(h).position)?h.getBoundingClientRect().height:0;
    window.scrollTo(0,Math.max(0,c.getBoundingClientRect().top+window.scrollY-hb-12));}catch(e){}};
  window.addEventListener('load',()=>[1300,2600,4500].forEach(ms=>setTimeout(see,ms)));}
if(typeof window!=='undefined'&&!EVAL_CHAIN_HOP)setTimeout(()=>{try{const C=evalChainStalled();if(C&&(evalChainNext()||!C.told)){relayLog('stalled-seen',{todo:C.todo.join(',')});if(!evalChainNext()){C.told=1;set(EVAL_CHAIN_KEY,C);}if(typeof deskToast==='function')deskToast(C.todo.length?'⏸ The master evaluation stopped at '+(SP_LAB[C.todo[0]]||C.todo[0])+' — Today has Resume':'⏸ The master evaluation has one step left — Today has Finish',5000);try{deskRerender();}catch(e){}}}catch(e){}},4000);
const deskT=ts=>ts?new Date(ts).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
async function deskFreezeAll(why){const d=today();if(deskFrozen(d))return get(FREEZE_KEY,null);
  try{confBackfill(d);}catch(e){console.warn('conf backfill',e);}PCI_C=null;PCI_B=null;
  set(FREEZE_KEY,{d,ts:Date.now(),why:why||'master evaluation'});
  try{const S=best5State();if(!S.locked){S.locked=true;S.lockedAt=Date.now();S.why=(S.top3||[]).length?'master evaluation ran':typeof seatOn==='function'&&seatOn(S.d)?'master evaluation — none of the four spots today':'master evaluation — nothing cleared the 70% rule';set(BEST5_KEY,S);}}catch(e){console.warn('freeze best',e);}
  try{DESK_MEM=null;deskPlan();}catch(e){console.warn('freeze plan',e);}
  try{cparState();}catch(e){}try{cpxState();}catch(e){}try{bkDayState();}catch(e){}try{tcFreeze();}catch(e){}
  setTimeout(()=>{deskPublishAll('freeze').catch(e=>console.warn('publish',e));},300);
  return get(FREEZE_KEY,null);}
/* any single sport's evaluation still freezes the day (the old buttons keep working) */
function evalLockMark(sp){try{evalFreeze(sp);}catch(e){console.warn('eval freeze',e);}const L=get(EVAL_LOCK_KEY,{})||{};if(L.date!==today())Object.assign(L,{date:today(),by:{}});L.by=L.by||{};L.by[sp]=Date.now();set(EVAL_LOCK_KEY,L);
  /* v2.67.7 · one sport's evaluation no longer freezes the day — only the full master evaluation does, after every sport has run */}
/* the process bar at the top of Today: where the day stands */
/* v2.85.5 · one tap to the audit (it lived at the end of a row of tabs you had to scroll to) */
function deskAuditGo(){try{tfSet('view','edge');}catch(e){}setTimeout(()=>{try{const h=[...document.querySelectorAll('h3')].find(x=>/Evaluation audit/.test(x.textContent));if(h)h.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}},250);}
function deskProcessHtml(){const d=today();let graded=0,cal=null;try{const A=get(AP_KEY,[])||[];cal=A[0]&&A[0].ts;}catch(e){}
  let intake=0;try{intake=(getExt()[d]||[]).length+(get(LS.exttrends,{})[d]||[]).length+(get(LS.extconsensus,{})[d]||[]).length;}catch(e){}
  let odds=0;try{const T=get(TC_KEY,{})||{};odds=T.d===d?Object.values(T.by||{}).reduce((a,B)=>a+(B.picks||[]).filter(x=>x.price!=null).length,0):0;}catch(e){}
  const F=get(FREEZE_KEY,null);const fz=F&&F.d===d;let pub=null;try{pub=get('d4.pubstate',null);}catch(e){}const posted=get('d4.tgposted',null);
  const step=(n,ok,t,s,half)=>`<div class="ps-step ${ok?'ok':half?'half':''}"><div class="ps-n">${ok?'✓':half?'…':n}</div><div><b>${t}</b><div class="mono">${s}</div></div></div>`;
  /* v2.82.4 · step 3 says where the day stands: evaluated and waiting for your OK, held by the Book, or frozen (Nov 1: "no light"
     after a finished evaluation read as a failure — the light only comes on at the freeze, which waits for you) */
  let held=null;try{held=!fz&&typeof bookHold==='function'?bookHold(d):null;}catch(e){}const ER=(()=>{try{return deskEvalReady()?get('d4.evalready',null):null;}catch(e){return null;}})();
  let night='';try{night=typeof slateBannerHtml==='function'?slateBannerHtml():'';}catch(e){}
  let back='';try{back=evalBackHtml();}catch(e){}
  return`${night}<div class="tkt ps-card">${back}<div class="ps-row">
    ${step(1,cal&&Date.now()-cal<18*36e5,'Grade & calibrate',cal?'last '+deskT(cal):'runs when the app opens')}
    ${step(2,intake>0||odds>0,'Intake',`${odds} priced pick${odds===1?'':'s'}${intake?' · '+intake+' outside reads':''}`)}
    ${step(3,fz,'Master evaluation',fz?'🔒 frozen '+deskT(F.ts):evalChainStalled()?(evalChainStalled().todo.length?'⏸ stopped mid-run — Resume below':'⏸ one step left — Finish below'):held?'⏳ held by the Book — see below':ER?('✓ evaluated '+deskT(ER.ts)+(ER.early?' — early run · freeze whenever you\'re ready':' — waiting for your OK')):'not yet — freezes everything',!fz&&(held||ER))}
    ${step(4,fz&&pub&&pub.d===d&&pub.ok,'Published',fz?((pub&&pub.d===d&&pub.ok?'page ✓':'page …')+' · '+(posted&&posted.d===d?'VIP ✓':'VIP …')):'after the freeze')}</div>
    ${!fz&&ER&&(ER.miss||[]).length?`<div class="sub" style="margin-top:6px">✗ Not evaluated: ${ER.miss.map(x=>(SP_LAB[x]||x)+((ER.why||{})[x]?' ('+txtEsc(ER.why[x])+')':'')).join(', ')} <button onclick="masterEvalOnly(${jsArg(ER.miss)})">↻ Try ${ER.miss.length===1?SP_LAB[ER.miss[0]]||ER.miss[0]:'them'} again</button></div>`:''}
    ${fz?'':`<label class="sub" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" ${deskReviewOn()?'checked':''} onchange="set('d4.reviewFreeze',this.checked);deskRerender()"> Let me review the picks before freezing</label>${deskEvalReady()?`<div class="sub" style="color:var(--gold);margin-top:4px">${ER&&(ER.miss||[]).length?`✓ ${(ER.done||[]).length} of ${(ER.done||[]).length+ER.miss.length} sports evaluated`:'✓ Every sport evaluated'} — check the Best card below, then freeze whenever you're ready. Nothing posts until you do.</div>`:''}`}
    ${fz?'':evalChainStalledHtml()}
    ${syncWarnHtml()}
    <div class="bar" style="margin-top:8px">${fz?`<button onclick="deskPublishAll('manual').then(r=>deskToast(r&&r.msg||'Published',2600))">↻ Publish again</button><button onclick="deskUnfreezeNow()">🔓 Unfreeze &amp; re-run</button><button onclick="deskAuditGo()">🔎 Evaluation audit</button>`:(deskEvalReady()?`<button class="primary" onclick="deskReviewFreeze()">🔒 Looks good — freeze &amp; publish</button><button onclick="masterEvalAll()">↻ Re-run the evaluation</button>`:`<button class="primary" onclick="masterEvalAll()">🔍 Run the master evaluation — all sports</button>`)}<button onclick="vipCardPhotos(this)">📸 VIP card → photos</button><button onclick="deskChatOpen()">💬 Members' chat</button><button onclick="fbpOpen()">📣 Facebook post</button><button onclick="genOpen()">🧬 Bloodlines</button><button onclick="bcComposer()">📣 Post a slate update</button><button onclick="shareHub()">📤 Share — X · Facebook · links</button></div>
    <div class="deskStatus sub mono" style="font-size:10px;margin-top:4px"></div></div>`;}

/* v2.98 · the members' chatroom, inside the desk: the public app's Chat tab in a sheet (same room, same pass; the owner's tools work here) */
function deskChatOpen(){let v=document.getElementById('deskChat');if(v){v.remove();return;}v=document.createElement('div');v.id='deskChat';
  v.style.cssText='position:fixed;inset:0;z-index:9998;background:#06190F;display:flex;flex-direction:column;padding-top:var(--edge-top,env(safe-area-inset-top))';
  v.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;padding:6px max(14px,env(safe-area-inset-right)) 6px max(14px,env(safe-area-inset-left));background:#0F0D09;color:#F2D067;font:800 15px system-ui;border-bottom:1px solid rgba(242,208,103,.4)">💬 Members\' chat<button type="button" class="edge-x wide" onclick="deskChatOpen()" style="border-color:#F2D067;color:#F2D067">Close</button></div><iframe src="desk/?embed=1#chat" title="Members\' chat" style="flex:1;border:0;width:100%;background:#06190F"></iframe>';
  document.body.appendChild(v);}
/* ── 13 · THE PUBLIC PAGE — premium, honest, and live ──────────────────────────
   Today's Best 3, the Best 3 props and the Banker's parlay stay locked on the
   public page until 30 minutes before each game, then open by themselves. Results
   land as each game grades (this app, the 24/7 worker and the page itself all
   grade them). Slate updates you post show up in their own feed. */
const PUB_UNLOCK_MS=30*60e3,PUBUPD_KEY='d4.pubupdates';
const pubOpenAt=x=>{const t=Date.parse(x&&x.start||'');return isFinite(t)?t-PUB_UNLOCK_MS:null;};
const pubIsOpen=(x,now)=>{const t=pubOpenAt(x);return t!=null&&(now||Date.now())>=t;};
function deskPropResult(x,d){try{if(x.hit!=null||x.push)return x;const g=(get('d4.pstlast.'+x.sp,{})||{})[pstId(x.player)];const k=(x.keys||[x.k])[0];
  const gv=g&&g.v?(typeof pstVal==='function'?pstVal(g.v,k):g.v[k]):null;if(g&&g.d>=d&&g.d<=dayShift(d,1)&&gv!=null){const a=+gv;return{...x,actual:a,hit:x.side==='under'?a<+x.thr:a>+x.thr};}}catch(e){}return x;}
/* v3.0 · THE PUBLIC FACE OF EACH CHARACTER (Nov 13). Who they are, where their eye comes from, what they're best at — told like a
   person, never like a machine. How each one actually reads a game stays in this app: no methods, no math, nothing to copy. */
const PUB_BIOS={
  Sim:{title:'The Visionary',bio:'He has watched more football, hockey and hoops than anyone alive, and it shows: by the time the anthem ends he has already seen every way the night can go. Quiet, unflappable, allergic to hype. When a favorite is supposed to roll, he is the one who knows whether it actually will. And some nights he wants a basketball total the minute it opens.',origin:'Grew up in a film room with the lights off. Learned early that the game tells you what it is going to do if you have watched it enough times.'},
  Judge:{title:'The Gavel',bio:'Nobody talks over the Judge. She lets every voice in the room make its case, then rules, and her rulings stick. Patient, fair and impossible to rush, she is at her best when the desk is split and somebody has to decide.',origin:'Spent years listening to experts argue and keeping score of who was actually right. Trusts a track record over a loud voice, every time.'},
  Coach:{title:'The Sideline General',bio:'Twenty seasons of road trips, red-eyes and locker rooms taught the Coach one thing: talent is half the story, the other half is whether a team is ready to play tonight. He keeps everyone on the desk honest and calls out the spots where a good team is due to stumble. When the wind gets up on a football Sunday, he wants the under.',origin:'Came up as a grinder, not a star. Knows what a long week on the road does to legs, and what a team looks like when it has something to prove.'},
  'Most common':{title:'The Scorekeeper',bio:'Give her a game and she will hand you the final before kickoff. She does not care about stories or streaks, only how points actually get scored, possession by possession. Deadly on totals and on games where everyone else is guessing.',origin:'Kept the official book in a press box for years. Watched every point go up on the board and learned exactly where they come from.'},
  Pred:{title:'The Oracle',bio:'The Oracle has ears everywhere. Markets, insiders, the sharpest minds in the business: she hears it all, sorts the signal from the noise and tells you what the smart world really thinks. When the room is quiet, she is the one who already knows.',origin:'Built a network before she built a following. Believes the crowd of the best is smarter than any one genius, and has the receipts.'},
  Covers:{title:'The Outsider',bio:'A sharp outside voice the desk keeps in the room to hear what the rest of the industry is projecting. Useful as a second opinion, never the final word.',origin:'Comes from outside the building, and that is the point: a fresh set of eyes on every game.'},
  Trends:{title:'The Historian',bio:'He has read every box score back to the leather-helmet days and he remembers all of them. Dynasties, pretenders, the rivalry that always goes the same way: if history has an opinion about tonight, the Historian will tell you. Best when the past keeps repeating itself.',origin:'Raised on old almanacs and grainy tape. Swears history does not repeat, but it rhymes, and he can hear the rhyme.'},
  Consensus:{title:'The Crowd',bio:'The voice of the people. The Crowd knows where the public is leaning and how hard, and sometimes the smartest move is knowing which way everyone else is going.',origin:'Lives in the stands, the group chats and the betting lines at the window. Feels the room before the room knows it.'},
  Power:{title:'The Commissioner',bio:'The Commissioner runs the pecking order. Who is better, by how much, and whether the number on the board respects it. Cool, decisive, never swayed by a hot week. Strongest when a line does not match who the teams really are, and never happier than with a rested favorite against a tired team.',origin:'Spent a career ranking teams for people who make decisions. Believes every team has a true level, and the scoreboard always finds it eventually.'},
  Dog:{title:'The Underdog Spotter',bio:'Grew up rooting for the little guy and never stopped. The Spotter finds the dog with teeth: the team nobody believes in that keeps games close and steals a few. When the favorite is too comfortable, the Spotter smells blood. His favorite place on the board: points on the road in a rivalry game.',origin:'Was the undersized kid who kept getting picked last and kept winning anyway. Knows an upset is coming before the favorite does.'},
  Scout:{title:'The Talent Hunter',bio:'The Scout watches players, not teams. Stars who take over, matchups a defense cannot handle, the one guy who swings a game by himself. When tonight comes down to who has the better players on the floor or the ice, the Scout is the voice to hear.',origin:'Spent years on the road in empty gyms and cold rinks, finding players before anyone knew their names. Trusts his eyes on talent over any headline.'},
  Banker:{title:'The Money Man',bio:'The Banker keeps the books for the whole desk and only backs where the strongest accounts are. Calm, disciplined, never chasing. His parlays are built the way he runs money: carefully, and only with the pieces that have earned it.',origin:'Ran the money before he ever made a pick. Learned that discipline beats brilliance over a long season.'},
  Brain:{title:'The Strategist',bio:'The Brain lives in the gray zone between favorite and underdog, where the prices are fair and most people guess. He only steps in when the number is wrong, and he is patient enough to wait for it.',origin:'Studied the game behind the game. Believes the edge is not in picking winners, it is in knowing when the price is off.'}};
/* the public never reads a method: any sentence that names one is left out of what goes to the page */
const PUB_SCRUB=/10[, ]?000|simulat|monte carlo|played \\d[\\d,]* times|run \\d|model|calibrat|algorithm|regression|poisson|binomial|logit|exponential|weighs? every|witness|graded accuracy|power index|engine|sample|z-score|σ|sigma|walk-forward/i;
function pubScrub(t){if(t==null)return t;const s=String(t);return s.split(/(?<=[.!?])\s+/).filter(x=>!PUB_SCRUB.test(x)).join(' ').trim();}
/* a pick's reasons, cleaned of any method talk (the Best 3 read, its bullets) */
function pubWhy(W){if(!W)return W;const o={...W};try{if(o.bullets)o.bullets=o.bullets.map(pubScrub).filter(Boolean);if(o.script)o.script=pubScrub(o.script);
  if(o.read)o.read={...o.read,take:pubScrub(o.read.take),text:String(o.read.text||'').split(/\n+/).map(pubScrub).filter(Boolean).join('\n')};}catch(e){}return o;}
const PUB_SPN={nfl:'NFL',ncaaf:'College football',nba:'NBA',ncaab:'College hoops',nhl:'NHL',mlb:'MLB'};
function pubLaneName(k){const[sp,m,t]=String(k).split('|');const T={fav:'favorites',dog:'underdogs',over:'overs',under:'unders',heavy:'heavy favorites'}[t]||t||'';
  return`${PUB_SPN[sp]||String(sp||'').toUpperCase()} ${T}${m==='total'?'':m==='ml'?' on the moneyline':m==='spread'?' on the spread':''}`.trim();}
/* v2.98 · THE OPEN BETA (Nov 13). While the beta switch is on (Settings → Public page), the public page carries the whole card
   the minute it locks: the Best 3, the rest of the Top 10, the Banker's parlay, every character's parlay and the props, every
   character's official picks with each character's own breakdown, the characters' bios and records, and the bloodlines.
   Switch it off and the page goes back to free vs VIP: picks open 30 minutes before each game and the VIP parts drop out.
   Only results and plain-words reasons leave this app — never an engine, a weight or a key. */
/* v3.5.42 · Chris, Nov 29: "the app needs to close off beta on December 1st". From Dec 1 the open beta is over, switch or no switch. */
const PUB_BETA_KEY='d4.pubbeta',PUB_BETA_END='2026-12-01';const pubBeta=()=>get(PUB_BETA_KEY,true)!==false&&today()<PUB_BETA_END;
const PUB_PLANS=[{id:'month',name:'Monthly',price:50,per:'month',note:'Everything, every day'},{id:'year',name:'Yearly',price:300,per:'year',note:'Everything, plus the VIP lounge on Telegram and in the app',best:true},
  {id:'league',name:'League pass',price:100,per:'league, per season',note:'Everything for one league, all season'},{id:'pass',name:'2-day pass',price:20,per:'2 days',note:'Everything for 48 hours'},
  {id:'single',name:'Single pick',price:2,per:'pick',note:'One pick from a game the characters are on'}];
const PUB_NOTE_SKIP=new Set(['fav','dog','home','road','over','under','bigfav','longdog']);
/* v3.5.19 · Nov 24, 9:42 PM, Chris: "this character and all characters need a way more vast vocabulary instead of saying the same
   thing about every game". A call's note was its three situation tags at most, often the same two for a whole card, cut mid-word at
   the end ("as a dog: 2-", "the line s"). Now: its own reasons, then what its own book says about these teams (the team book), then
   the game's own numbers (each team's scoring, record, last five, how often its games clear this total), joined whole reasons at a
   time, with the desk's housekeeping ("still learning these sources") left out. The public voices turn these into sentences. */
const PUB_NOTE_DROP=/still learning these sources|too few graded/i;
function pubNoteJoin(parts,max){const out=[];let n=0;for(const p0 of parts){const p=String(p0||'').trim();if(!p||PUB_NOTE_DROP.test(p)||out.includes(p))continue;const add=(out.length?3:0)+p.length;if(n+add>max)continue;out.push(p);n+=add;}return out.join(' · ');}
function pubCallNote(c,opt){try{opt=opt||{};const max=opt.max||240;const w0=typeof c.why==='string'?c.why:Array.isArray(c.why)?c.why.join(' · '):'';const w=pubScrub(w0);
    const base=w?w.split(/\s*·\s*/):(Array.isArray(c.f)?c.f:[]).filter(t=>!PUB_NOTE_SKIP.has(t)).map(t=>(typeof FAC_LAB!=='undefined'&&FAC_LAB[t])||'').filter(Boolean).slice(0,3);
    let tb=[];if(opt.tb!==false){try{tb=tbTell(c,opt.tbN||2,opt.tbGap||0).slice(0,2).map(tbTok);}catch(e){}}
    const gf=opt.gf?String(opt.gf).split(/\s*·\s*/):[];
    return pubNoteJoin([...base.slice(0,2),...tb.slice(0,1),...base.slice(2),...tb.slice(1),...gf],max);}catch(e){return'';}}
/* the game's own numbers, for the voices: each team's points for and against a game this season, its record, its last five, and how
   many of its last eight cleared this total (totals only). Tags: "avg PFW 78.2-71.5 SEMO 69.1-74.3", "rec WYO 18-4 KENT 9-12",
   "last5 WYO 4-1 KENT 1-4", "past 149: PFW 5/8 SEMO 3/7". Nothing here is a pick. */
let PUB_GF=null;
function pubGameFacts(sp,game,line){try{const[a,h]=String(game||'').split('@');if(!a||!h)return'';const ln=line!=null&&line!==''&&isFinite(+line)?+line:null;
    const k=sp+'|'+game+'|'+(ln==null?'':ln);if(!PUB_GF||Date.now()-PUB_GF.ts>10*60e3)PUB_GF={ts:Date.now(),m:new Map()};if(PUB_GF.m.has(k))return PUB_GF.m.get(k);
    const out=[],f1=x=>(+x).toFixed(1).replace(/\.0$/,'');
    const sa=typeof seasonTeam==='function'?seasonTeam(sp,a):null,sh=typeof seasonTeam==='function'?seasonTeam(sp,h):null;
    if(sa&&sh&&sa.gp>=3&&sh.gp>=3){if(sa.pf>0&&sh.pf>0)out.push(`avg ${a} ${f1(sa.pf/sa.gp)}-${f1(sa.pa/sa.gp)} ${h} ${f1(sh.pf/sh.gp)}-${f1(sh.pa/sh.gp)}`);out.push(`rec ${a} ${sa.w}-${sa.l} ${h} ${sh.w}-${sh.l}`);}
    let I=null;try{I=typeof facIndex==='function'?facIndex()[sp]:null;}catch(e){}
    const tg=t=>((I&&I.tg[t])||[]).slice().sort((x,y)=>String(x.d).localeCompare(String(y.d))),ga=tg(a),gh=tg(h);
    const l5=G=>{const L=G.slice(-5);return L.length>=3?[L.filter(x=>x.me>x.op).length,L.filter(x=>x.me<x.op).length]:null;},fa=l5(ga),fh=l5(gh);
    if(fa&&fh)out.push(`last5 ${a} ${fa[0]}-${fa[1]} ${h} ${fh[0]}-${fh[1]}`);
    if(ln!=null){const pa=G=>{const L=G.slice(-8);return L.length>=4?[L.filter(x=>x.me+x.op>ln).length,L.length]:null;},xa=pa(ga),xh=pa(gh);if(xa&&xh)out.push(`past ${ln}: ${a} ${xa[0]}/${xa[1]} ${h} ${xh[0]}/${xh[1]}`);}
    const s=out.join(' · ');PUB_GF.m.set(k,s);return s;}catch(e){return'';}}
const pubLineOf=c=>{const l=c&&c.line!=null&&c.line!==''&&isFinite(+c.line)?+c.line:null;if(l!=null)return Math.abs(l);const m=String((c&&c.pick)||'').match(/(?:over|under|o|u)\s*(\d+(?:\.\d+)?)/i);return m?+m[1]:null;};
const pubOff=c=>{try{return!!isOfficial(c);}catch(e){return false;}};
/* v3.0.2 · the number shown is the character's OWN confidence — the one that made the call official: its own read, scaled by its own record
   in that lane, moved by its own chemistry with the others (desk-coach.js). Nov 13: the Coach's 70%+ under showed 51%, a different number. */
const pubConfRaw=c=>{try{const v=typeof coachOk==='function'?coachOk(c):confOf(c);return v!=null&&isFinite(+v)?+(+v).toFixed(3):null;}catch(e){return null;}};
/* v3.5.71 · from Dec 12, a pick the floor puts on the card shows the number that put it there: the market's no-vig chance */
let PUBCONF_IN=false;
const pubConf=c=>{if(ownNow(c))return pubConfRaw(c);try{if(c&&!PUBCONF_IN&&confMktOn(c)&&confFloorPath(c)){PUBCONF_IN=true;let off=false;try{off=!!isOfficial(c);}finally{PUBCONF_IN=false;}
      if(off){const q=confMktOf(c);if(q!=null)return+(+q).toFixed(3);}}}catch(e){PUBCONF_IN=false;}return pubConfRaw(c);};
const pubUnits=(price,hit)=>hit?(+price>0?+price/100:100/Math.abs(+price||100)):-1;
/* every character's call on a pick's game and bet type: with it or against it, how sure, and why */
function pubVoicesOn(x,V){try{const m=mkNorm(x.m||x.market),sd=x.sd||x.side,d=String(x.date||x.d0||x.d||today()).slice(0,10);
    const gf=pubGameFacts(x.sp,x.game,m==='total'?pubLineOf(x):null);
    return V.filter(c=>c.sp===x.sp&&c.game===x.game&&c.market===m&&String(c.date).slice(0,10)===d&&CHARS[c.voice]&&c.voice!=='Blend')
      .map(c=>({who:charName(c.voice),v:c.voice,with:c.side===sd,pick:c.pick,p:pubConf(c),official:pubOff(c),note:pubCallNote(c,{max:300,gf})}))
      .sort((a,b)=>(b.with-a.with)||(b.official-a.official)||((b.p||0)-(a.p||0)));}catch(e){return[];}}
/* the roster: bio, record on official calls, today's official picks with the reasons */
let PUB_CHAR_MEMO=null;
function pubCharacters(V,d){const k=d+'|'+V.length;if(PUB_CHAR_MEMO&&PUB_CHAR_MEMO.k===k&&Date.now()-PUB_CHAR_MEMO.ts<10*60e3)return PUB_CHAR_MEMO.val;try{if(typeof draftProps==='function')draftProps(V,d);}catch(e){console.warn('draft props',e);}const val=pubCharacters0(V,d);try{if(typeof draftNight==='function')draftNight(val,d,V);}catch(e){console.warn('draft night',e);}val.forEach(c=>(c.picks||[]).forEach(p=>{delete p.m;}));(val.forEach(c=>(c.cosign||[]).forEach(p=>{delete p.m;})));pubPropLockSave();PUB_CHAR_MEMO={k,ts:Date.now(),val};return val;}
const PUB_PROPLOCK='d4.pubproplock';let _PPL=null;
function pubPropLock(d){if(_PPL&&_PPL.d===d)return _PPL;let L=null;try{L=get(PUB_PROPLOCK,null);}catch(e){}_PPL=L&&L.d===d?{...L,dirty:false}:{d,by:{},dirty:true};return _PPL;}
function pubPropLockSave(){try{if(_PPL&&_PPL.dirty){const{dirty,...keep}=_PPL;set(PUB_PROPLOCK,keep);_PPL.dirty=false;}}catch(e){}}
/* v3.5.14 · Nov 23, 11:41 PM, Chris: "I want the cast section to show players parlay records and if they are up or down units in the
   parlay lane". Each character's own tickets over the same 60 days as its record: its game parlay (the 70%+ calls), its strong-suit
   ticket and its prop parlay. A unit a ticket: a cash pays the ticket's price, a miss costs the unit, every leg pushed is a push.
   Plus its last six settled tickets. Graded where they always are (cparGrade / cpxGrade); this only reads them. */
/* v3.5.26 · Nov 25, 2:57 PM, Chris: "I want them in the actual character menu when you click the character… so I can see the record it
   carries with parlays and its parlay history". hist: every ticket from the days before today (settled or still waiting on a leg), newest
   first, with its legs — what it picked, the price, how each leg went — and the ticket's price, chance to cash and what it paid. Graded
   tickets only (today's ride in vip.parlays); short keys, ~75 KB for every character's 60 days. */
function pubParRec(v,from,d,CPA,CPXA){const z=()=>({w:0,l:0,p:0,u:0,lw:0,ll:0}),o={game:z(),suit:z(),props:z(),last:[],hist:[]};
  const add=(S,kindOf)=>Object.entries(S||{}).forEach(([day,D])=>{if(day<from||day>d||!D||!D.locked)return;const P=(D.by||{})[v];if(!P||!Array.isArray(P.legs)||!P.legs.length)return;const k=kindOf(P),R=o[k];
    P.legs.forEach(x=>{if(x.hit===true)R.lw++;else if(x.hit===false)R.ll++;});
    const live=P.legs.filter(x=>!x.push),dec=live.reduce((a,x)=>a*(americanToDecimal(+x.price)||1.91),1),am=live.length?(dec>=2?Math.round((dec-1)*100):-Math.round(100/(dec-1))):null;
    if(day<d){const r0=!P.done?null:!live.length?'push':P.won?'win':'loss';
      o.hist.push({d:day,k,r:r0,price:am,u:r0==='win'?+(dec-1).toFixed(2):r0==='loss'?-1:0,p:P.p!=null&&isFinite(+P.p)?+(+P.p).toFixed(3):null,
        legs:P.legs.map(x=>({sp:x.sp,g:x.game||'',pk:x.pick||(x.player?(()=>{try{return cpropPick(x);}catch(e){return x.player;}})():''),pr:x.price!=null&&isFinite(+x.price)?+x.price:null,h:x.push?2:x.hit===true?1:x.hit===false?0:null,...(x.player&&x.team?{pl:x.player,tm:x.team}:{})}))});}
    if(!P.done)return;
    const r=!live.length?'push':P.won?'win':'loss';
    if(r==='push')R.p++;else if(r==='win'){R.w++;R.u+=dec-1;}else{R.l++;R.u-=1;}
    o.last.push({d:day,k,r,n:P.legs.length,hit:P.legs.filter(x=>x.hit===true).length,price:live.length?(dec>=2?Math.round((dec-1)*100):-Math.round(100/(dec-1))):null});});
  add(CPA,P=>P.skill?'suit':'game');add(CPXA,()=>'props');
  ['game','suit','props'].forEach(k=>{o[k].u=+o[k].u.toFixed(2);});o.last=o.last.sort((a,b)=>String(b.d).localeCompare(String(a.d))).slice(0,6);
  o.hist=o.hist.sort((a,b)=>String(b.d).localeCompare(String(a.d))||(a.k==='props')-(b.k==='props')).slice(0,60);return o;}
function pubCharacters0(V,d){const from=dayShift(d,-60);try{const by={};V.forEach(c=>{if(!CHARS[c.voice]||c.voice==='Blend')return;(by[c.voice]=by[c.voice]||[]).push(c);});
    const CPA=(typeof CPAR_KEY!=='undefined'?roGet(CPAR_KEY,{},30e3):null)||{},CPXA=(typeof CPX_KEY!=='undefined'?roGet(CPX_KEY,{},30e3):null)||{};
    const CP=(roGet(CPROP_KEY,[],30e3)||[]).filter(x=>x&&x.d>=from);let todayProps=[];try{todayProps=typeof cpropToday==='function'?cpropToday():[];}catch(e){}
    const res=x=>x.push?'push':x.hit===true?'win':x.hit===false?'loss':null;
    return CHAR_ORDER.filter(v=>(by[v]||CP.some(x=>x.voice===v))&&v!=='Blend').map(v=>{const C=CHARS[v],L=by[v]||[],B=PUB_BIOS[v]||{};let w=0,l=0,pu=0,u=0,ww=0,wl=0,wu=0;const picks=[],recent=[],teams={},wk0=dayShift(d,-7),wkB={};
      L.forEach(c=>{const day=String(c.date).slice(0,10);if(day<from||day>d)return;if(day<d&&c.hit==null&&!c.push)return;if(!pubOff(c))return;
        /* v3.5.14 · Nov 23, Chris (the Grinder's profile read "Official game picks —" under "Today 3–0"): a pick from today counts in
           the record the moment it's graded, not the next morning. It stays in today's list; the recent results start with yesterday. */
        if(day===d){if(!pubHeavy({m:mkNorm(c.market),price:c.price,pick:c.pick}))picks.push({kind:'game',sp:c.sp,game:c.game,m:mkNorm(c.market),gl:gameLabel(c.sp,c.game),pick:c.pick,price:c.price,p:pubConf(c),start:(()=>{try{return deskGameStart(c.sp,c.game)||'';}catch(e){return'';}})(),hit:c.hit==null?null:c.hit,push:!!c.push,note:pubCallNote(c,{max:320,gf:pubGameFacts(c.sp,c.game,c.market==='total'?pubLineOf(c):null)})});if(c.hit==null&&!c.push)return;}
        if(c.push)pu++;else if(c.hit===true){w++;u+=pubUnits(c.price,true);}else if(c.hit===false){l++;u-=1;}
        if(day<d&&day>=wk0){if(c.hit===true){ww++;wu+=pubUnits(c.price,true);}else if(c.hit===false){wl++;wu-=1;}   /* v3.5.42 · its week, for the Character of the Day */
          if(!pubHeavy({m:mkNorm(c.market),price:c.price,pick:c.pick}))(wkB[day]||(wkB[day]=[])).push({p:pubConf(c),price:c.price,hit:c.hit,push:!!c.push});}
        /* v3.5.86 · Dec 15 audit: a heavy moneyline (-1000 or shorter, PUB_HEAVY) stays off Recent results the same way it stays off
           today's list and the week board (the Simulator's ILST ML -1025 on Dec 13 showed there). It still counts in the record above. */
        if(day<d&&!pubHeavy({m:mkNorm(c.market),price:c.price,pick:c.pick}))recent.push({d:day,kind:'game',sp:c.sp,pick:c.pick,price:c.price,gl:gameLabel(c.sp,c.game),r:res(c)});
        });
      /* props: its record, the players it backs (overs) and goes against (unders), today's calls */
      const pr={w:0,l:0},players={};CP.filter(x=>x.voice===v&&x.hit!=null&&(typeof capPropCounts!=='function'||capPropCounts(x))).forEach(x=>{   /* v3.5.73 · from Dec 14 the prop record is its official three (desk-cap.js) */
        x.hit?pr.w++:pr.l++;const o=players[x.sp+'|'+x.player]||(players[x.sp+'|'+x.player]={sp:x.sp,player:x.player,team:x.team||'',over:{w:0,l:0},under:{w:0,l:0}});
        const k=x.side==='under'?'under':'over';x.hit?o[k].w++:o[k].l++;if(String(x.d).slice(0,10)===d&&(pubPropLock(d).by[v]||[]).some(m=>m.key===[x.sp,x.player,x.k,x.thr,x.side==='under'?'under':'over'].join('|')))return;recent.push({d:x.d,kind:'prop',sp:x.sp,pick:(()=>{try{return cpropLine(x);}catch(e){return x.player;}})(),r:x.hit?'win':'loss'});});
      /* v3.1.3 · today's official props are LOCKED once published (Chris, Nov 15: "it re-booked props after it had already had props locked
         in as official picks"). The first publish of the day fixes each character's six; they stay on its card all day and grade in place.
         A free slot (fewer than six) can still fill with a new call. Before this, the six were re-picked every publish, so a graded prop fell
         off and a fresh one took its seat. */
      {const PL=pubPropLock(d),key=x=>[x.sp,x.player,x.k,x.thr,x.side==='under'?'under':'over'].join('|'),mine=PL.by[v]=PL.by[v]||[];
        const cands=todayProps.filter(x=>x.voice===v&&x.fav!=='fade').sort((a,b)=>(b.cal||b.p)-(a.cal||a.p));
        const NP=typeof capPropsN==='function'?capPropsN(d):6;   /* v3.5.73 · three official props a day from Dec 14 (desk-cap.js) */
        for(const x of cands){if(PL.dr||mine.length>=NP)break;   /* v3.5.57 · once Draft Night has run (desk-draft.js) the six are its picks */
         const k=key(x);if(mine.some(m=>m.key===k))continue;
          mine.push({key:k,sp:x.sp,player:x.player,k:x.k,thr:x.thr,side:x.side||'over',team:x.team,p:+(+(x.cal||x.p)).toFixed(3),note:x.rec?`${x.rec} on him before`:''});PL.dirty=true;}
        const logged=new Map(CP.filter(x=>x.voice===v&&String(x.d).slice(0,10)===d).map(x=>[key(x),x]));
        mine.slice(0,NP).forEach(m=>{const g=logged.get(m.key);picks.push({kind:'prop',sp:m.sp,pick:(()=>{try{return cpropPick(m);}catch(e){return m.player;}})(),team:m.team,side:m.side,p:m.p,hit:g&&g.hit!=null?g.hit:null,push:!!(g&&g.push),note:m.note});});}
      let best=[],still=[];try{const P=charProfile(v);best=(P.strong||[]).map(x=>({lane:pubLaneName(x.k),w:x.w,l:x.n-x.w,u:+(+x.u).toFixed(1)}));still=(P.weak||[]).slice(0,1).map(x=>({lane:pubLaneName(x.k),w:x.w,l:x.n-x.w}));}catch(e){}
      const top=(o,n)=>Object.values(o).map(x=>({...x,n:(x.for?x.for.w+x.for.l+x.vs.w+x.vs.l:x.over.w+x.over.l+x.under.w+x.under.l)})).sort((a,b)=>b.n-a.n).slice(0,n).map(x=>{delete x.n;return x;});
      /* v3.5.31 · Nov 26, Chris: "give the subscribers a chance to pick their fav characters per sport per option… the scorekeeper on nba ml's
         and judge for nhl overs and the grinder for underdog ml picks in NCAAB". Every lane it's ranked in (12+ graded): [key, W, L, units, rank, of] */
      let lanes=[];try{Object.entries(prTable()).forEach(([k,L])=>{if(k.split('|').length!==3)return;const i=L.findIndex(x=>x.v===v);if(i<0)return;const x=L[i];lanes.push([k,x.w,x.n-x.w,+(+x.u).toFixed(1),i+1,L.length]);});lanes.sort((a,b)=>b[3]-a[3]);}catch(e){}
      /* v3.5.56 · Signature Strengths, the Leg License and the day's Top 5 picks and props (desk-sig.js) */
      let sig=[],lic=null,top5=[],top5p=[];if(typeof sigPub==='function'){try{sig=sigPub(v);}catch(e){}try{lic=licPub(v,d);}catch(e){}try{top5=top5Picks(v,L,d);}catch(e){}try{top5p=top5Props(v,d,todayProps,CP);}catch(e){}}
      /* v3.5.61 · The Retreat (desk-retreat.js): its twin meter, the outlook it's trying or walks by, its confidence recipe, its last chapters */
      let retreat=null;try{retreat=typeof retreatPub==='function'?retreatPub(v):null;}catch(e){}
      return{v,name:C.label,chip:C.chip,color:C.color,title:B.title||'',bio:B.bio||'',origin:B.origin||'',best,still,lanes,sig,lic,top5,top5p,retreat,
        record:{w,l,pu,u:+u.toFixed(2)},week:{w:ww,l:wl,u:+wu.toFixed(2),br:pubBookWeek(wkB)},props:pr,par:(()=>{try{return pubParRec(v,from,d,CPA,CPXA);}catch(e){return null;}})(),picks:picks.sort((a,b)=>(a.kind===b.kind?0:a.kind==='game'?-1:1)||(b.p||0)-(a.p||0)).slice(0,16),
        recent:recent.sort((a,b)=>String(b.d).localeCompare(String(a.d))).slice(0,12),teams:pubTeamRows(v,new Set(picks.filter(x=>x.kind==='game'&&x.game).flatMap(x=>String(x.game).split('@').map(t=>x.sp+'|'+t))),10),players:top(players,8)};});}catch(e){console.warn('pub characters',e);return[];}}
/* v3.5.19 · the teams it backs and fades, now every sport and three ways (Nov 24, Chris: "who they hit over unders with or against… who
   they hit spreads with or against… all sports for all characters"): its team book (every call it has made, official or not; the
   record above it stays its official picks). The teams on its card today first, then the ones its book is most lopsided on, no more
   than four from one sport while another sport has a story. ml/ats [with W, with L, against W, against L], ou [over W-L, under W-L];
   for/vs (moneyline and spread together) stay for older copies of the app. */
function pubTeamRows(v,now,max){try{const rows=[];['nfl','ncaaf','nba','ncaab','nhl','mlb'].forEach(sp=>{Object.entries(tbBook(v,sp)).forEach(([t,o])=>{
      const ml=o.ml||[0,0,0,0],ats=o.ats||[0,0,0,0],ou=o.ou||[0,0,0,0],P=[[ml[0],ml[1]],[ml[2],ml[3]],[ats[0],ats[1]],[ats[2],ats[3]],[ou[0],ou[1]],[ou[2],ou[3]]];
      const n=P.reduce((s,c)=>s+c[0]+c[1],0);if(!n)return;rows.push({sp,team:t,n,tell:Math.max(...P.map(c=>c[0]+c[1]>=2?Math.abs(c[0]-c[1]):0)),now:now.has(sp+'|'+t),ml,ats,ou});});});
    const out=[],per={},take=r=>{out.push(r);per[r.sp]=(per[r.sp]||0)+1;};
    rows.filter(r=>r.now).sort((a,b)=>b.tell-a.tell||b.n-a.n).slice(0,4).forEach(take);
    const rest=rows.filter(r=>!r.now&&r.tell>0).sort((a,b)=>b.tell-a.tell||b.n-a.n),sps=new Set(rest.map(r=>r.sp));
    for(const r of rest){if(out.length>=max)break;if(sps.size>1&&(per[r.sp]||0)>=4)continue;take(r);}
    for(const r of rest){if(out.length>=max)break;if(!out.includes(r))take(r);}
    const z=a=>a.some(Boolean)?a:undefined;
    return out.map(r=>({sp:r.sp,team:r.team,...(r.now?{now:1}:{}),ml:z(r.ml),ats:z(r.ats),ou:z(r.ou),for:{w:r.ml[0]+r.ats[0],l:r.ml[1]+r.ats[1]},vs:{w:r.ml[2]+r.ats[2],l:r.ml[3]+r.ats[3]}}));}catch(e){return[];}}
/* the bloodlines: each character × bet type, its generation, its heirs and how close the best one is to the chair (labels only) */
function pubBloodlines(){try{if(typeof heirsAll!=='function')return null;const H=heirsAll(),R=typeof HEIR_MEMO!=='undefined'?HEIR_MEMO:null;
    const cells=Object.entries(H.cells||{}).map(([k,C])=>{const c=R&&R.cells&&R.cells[k],bar=+(((c&&c.ctx)||{}).bar||HEIR_BAR).toFixed(2);
      const sh=((c&&c.heirs)||[]).filter(h=>h.st==='shadow').sort((a,b)=>(b.z||0)-(a.z||0)),b=sh[0];
      return{who:charName(C.v),v:C.v,m:C.m,gen:C.gen||1,champ:(C.champ||{}).lab||'',heirs:(C.heirs||[]).filter(h=>h.st==='shadow').length,retired:(C.heirs||[]).filter(h=>h.st==='retired').length,
        best:b?{lab:b.lab||'',n:b.n||0,days:b.days||0,z:+(+(b.z||0)).toFixed(2),bar}:null,hist:(C.hist||[]).slice(-4).map(h=>({gen:h.gen,lab:h.lab,to:h.to,why:h.why}))};});
    return{need:{n:HEIR_MIN_N,days:HEIR_MIN_DAYS},cells};}catch(e){return null;}}
/* v3.0.34 · each leg's live chance for the public page (Chris, Nov 15: "make the public site do these features for the picks, parlays and
   longshots so people can follow easily"): the same live model as the Tickets tab, only once the game has started; null before */
function pubLiveQ(l,st,d){try{if(!l||!l.game||!st||Date.parse(st)>Date.now())return null;const x={id:'pq',sport:l.sp,game:l.game,pick:l.pick,price:l.price,p:l.p,gameDate:d||today(),start:st,
    ...(l.player?{bbProp:1}:{})};let r=null;try{r=gradeLeg(x,d||today());}catch(e){}const q=liveLegProb(x,r,d||today());return q==null?null:+(+q).toFixed(3);}catch(e){return null;}}
function pubLeg(l,V){const st=l.start||(()=>{try{return deskGameStart(l.sp,l.game)||'';}catch(e){return'';}})();
  /* v3.5.27 · the leg's own text: rebuilt from a leg that had lost its side, every under read as an over ("under 9.5 REB" → "10+ REB") */
  const pick=l.player?(l.pick||(()=>{try{return cpropPick(l);}catch(e){return'';}})()):l.pick;
  return{sp:l.sp,game:l.game||'',gl:l.game?gameLabel(l.sp,l.game):'',pick,price:l.price,p:l.p!=null?+(+l.p).toFixed(3):null,q:l.player?null:pubLiveQ({...l,pick},st),start:st,hit:l.hit==null?null:l.hit,push:!!l.push,
    by:l.by?(Array.isArray(l.by)?l.by:[l.by]).map(charName):l.v?[charName(l.v)]:[],voices:l.player?[]:pubVoicesOn(l,V)};}
function pubVip(V){try{const C=subCard();const par=P=>({who:charName(P.v),v:P.v,skill:!!P.skill,px:!!P.px,price:decimalToAmerican(P.dec),p:+(+P.p).toFixed(3),legs:P.legs.map(l=>pubLeg({...l,v:P.v},V))});
    return{top10:(C.top10||[]).filter(x=>!pubHeavy(x)).map(x=>({...pubLeg(x,V),ev:x.ev!=null?+(+x.ev).toFixed(1):null,voicesBy:(x.confBy?[].concat(x.confBy):[]).map(charName)})),
      banker:C.banker&&!C.banker.legs.some(pubHeavy)?{price:decimalToAmerican(C.banker.dec),p:+(+C.banker.p).toFixed(3),legs:C.banker.legs.map(l=>pubLeg(l,V))}:null,
      parlays:[...(C.chars||[]),...(C.px||[])].filter(P=>!(P.legs||[]).some(pubHeavy)).map(par),
      props:(C.props||[]).map(c=>({who:charName(c.v),v:c.v,sp:c.sp,pick:(()=>{try{return cpropLine(c)+propWhere(c);}catch(e){return c.player||'';}})(),price:c.price,p:c.cal!=null?+(+c.cal).toFixed(3):null,star:c.fav==='fav'}))};}catch(e){console.warn('pub vip',e);return null;}}
/* v3.0.3 · the board: every game on today's card by start time, its colored picks (★ unanimous, ◆ supreme, strong, value, outside),
   every character's call on each bet with its confidence, and where that character ranks in that kind of bet: 👑 #1 has the say,
   🧊 the worst shouldn't have one. Records and tiers only; no reasons, no method. */
/* v3.0.4 · no heavy moneylines (-1000 or shorter; was -500 until v3.0.5) on the public site: they pay nothing and don't help a parlay. Forward-looking picks only;
   graded records stay whole (taking losses or wins out after the fact would bend the record). */
const PUB_HEAVY=-1000;
function pubHeavy(x){if(!x)return false;const pr=x.price;if(pr==null||pr===''||!isFinite(+pr)||+pr>PUB_HEAVY)return false;
  const m=btMarket(x.m||x.market||'');return m==='ml'||(!m&&/\bML$/i.test(String(x.pick||'').trim()));}
/* v3.0.16 · Founder Parlays (Nov 14: "when I put tickets in for intake… a section for tailing our parlays on the public side"):
   every ticket Chris pastes into intake shows on the public site, live, with a Tail button — unless he switches that ticket off
   (🌐 on the ticket). Picks, odds and results only: never the ticket number or the stake. A ticket with a moneyline at -1000 or
   shorter stays off, like every other public parlay. Records count every settled ticket from the last 30 days, cashed or lost. */
/* v3.0.20 · the Props board (Chris, Nov 14: Linemate-style prop tools on the public app, in our look). Every prop the characters
   call today: the player, the stat and line, his last 10 games at that stat (the bars), L5 / L10 hit rates, his current streak,
   tonight's opponent and home/road, the characters with it (each one's own chance), and the fair odds of their average read.
   Records and numbers only — no method. Capped at 150 props. */
let PUB_PROPS_MEMO=null;
/* v3.5.34 · Nov 26, Chris: "Can we get live updates here" (Props) — cards went out as "NFL · KC" with no game when that sport's page
   hadn't loaded its games on this phone, so the public page could never follow them live. Other places this phone knows tonight's games:
   today's card (every pick's game and start) and the My Games scoreboard. */
function pubPropOpp(sp,team){let o=null;try{o=typeof cpropOpp==='function'?cpropOpp(sp,team):null;}catch(e){}if(o)return o;
  const mk=(gl,start)=>{const [a,h]=String(gl).split('@');if(!a||!h)return null;const home=h===team;if(!home&&a!==team)return null;return{opp:home?a:h,home,start:start||null};};
  try{const T=roGet(TC_KEY,{},30e3)||{};const B=((T.by||{})[sp]||{});for(const x of (B.picks||[])){const r=x&&x.game&&mk(x.game,x.start);if(r)return r;}}catch(e){}
  try{const L=(typeof MG_LIVE!=='undefined'&&MG_LIVE[sp])||{};const d=today();for(const [k,ev] of Object.entries(L)){const e=(ev||[]).find(z=>z.date===d);if(!e)continue;const r=mk(k,e.start);if(r)return r;}}catch(e){}
  return null;}
function pubPropVal(sp,row,k){const K=Object.keys(PST_STATS[sp]||{});const one=x=>{const i=K.indexOf(x);return i<0?null:row[i+1];};
  const parts=PST_COMBO[k];if(!parts)return one(k);let t=0;for(const x of parts){const v=one(x);if(v==null)return null;t+=+v;}return t;}
function pubProps(){try{const k=today()+'|'+Math.floor(Date.now()/120e3);if(PUB_PROPS_MEMO&&PUB_PROPS_MEMO.k===k)return PUB_PROPS_MEMO.val;
  let C=[];try{C=typeof cpropToday==='function'?cpropToday():[];}catch(e){}
  const G=new Map();C.forEach(c=>{if(!c||!c.player||c.thr==null)return;const key=[c.sp,pstId(c.player),c.k,c.thr,c.side||'over'].join('|');
    const o=G.get(key)||{sp:c.sp,player:c.player,team:c.team,k:c.k,thr:+c.thr,side:c.side||'over',by:[]};
    if(!o.by.some(b=>b.v===c.voice))o.by.push({v:c.voice,p:+(+(c.cal!=null?c.cal:c.p)).toFixed(3)});G.set(key,o);});
  const out=[];G.forEach(o=>{try{const P=pstDb(o.sp).p[pstId(o.player)];if(!P||!P.r||!P.r.length)return;
    const L=P.r.map(r=>({d:String(r[0]),v:pubPropVal(o.sp,r,o.k)})).filter(x=>x.v!=null).slice(-10);if(L.length<3)return;
    const hit=v=>o.side==='under'?v<o.thr:v>=o.thr;const h=a=>a.filter(x=>hit(x.v)).length;const l5=L.slice(-5);
    let st=0;const first=hit(L[L.length-1].v);for(let i=L.length-1;i>=0;i--){if(hit(L[i].v)===first)st++;else break;}
    const opp=pubPropOpp(o.sp,o.team);const g=opp&&opp.g;const start=(g&&(g.date||g.start))||(opp&&opp.start)||null;
    const avg=o.by.reduce((a,b)=>a+b.p,0)/o.by.length;const fair=avg>=0.5?-Math.round(100*avg/(1-avg)):Math.round(100*(1-avg)/avg);
    out.push({id:[o.sp,pstId(o.player),o.k,o.thr,o.side].join('|'),sp:o.sp,player:o.player,team:o.team,k:o.k,lab:(typeof CPROP_LAB!=='undefined'&&CPROP_LAB[o.k])||o.k,thr:o.thr,side:o.side,
      opp:opp?opp.opp:null,home:opp?!!opp.home:null,start,last:L.map(x=>+(+x.v).toFixed(1)),dates:L.map(x=>x.d),l5:[h(l5),l5.length],l10:[h(L),L.length],streak:first?st:-st,
      avg10:+(L.reduce((a,x)=>a+x.v,0)/L.length).toFixed(1),by:o.by.sort((a,b)=>b.p-a.p),votes:o.by.length,p:+avg.toFixed(3),fair});}catch(e){}});
  out.sort((a,b)=>b.votes-a.votes||b.p-a.p);const val=out.length?{d:today(),props:out.slice(0,150)}:null;PUB_PROPS_MEMO={k,val};return val;}catch(e){console.warn('props',e);return null;}}
let PUB_FOUNDER_MEMO=null;
function pubFounder(){try{const L=get(LS.locked,[])||[];const k=JSON.stringify(L.map(t=>[t.id,t.pubHide?1:0,(t.legs||[]).length]))+'|'+Math.floor(Date.now()/60e3);
    if(PUB_FOUNDER_MEMO&&PUB_FOUNDER_MEMO.k===k)return PUB_FOUNDER_MEMO.val;const val=pubFounder0(L);PUB_FOUNDER_MEMO={k,val};return val;}catch(e){console.warn('founder',e);return null;}}
function pubFounder0(L){const d=today(),lo7=dayShift(d,-7),lo30=dayShift(d,-30);const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[^0-9.\-]/g,''));return isFinite(n)?n:null;};
  const hash=x=>{let h=5381;for(const c of String(x))h=((h<<5)+h+c.charCodeAt(0))>>>0;return'f'+h.toString(36);};
  const mine=t=>t&&!t.pubHide&&(t.imported||t.source==='mine')&&Array.isArray(t.legs)&&t.legs.length&&!t.legs.some(l=>pubHeavy({m:/\bML$/i.test(String(l.pick||'').trim())?'ml':'',price:l.price,pick:l.pick}));
  const read=t=>{const legs=t.legs.map(l=>{let r=null;try{r=gradeLeg(l,t.date);}catch(e){}const st=r?(r.push?'push':r.hit===true?'hit':r.hit===false?'miss':r.live?'live':'open'):'open';
      const pr=r&&r.prog&&!r.prog.kind&&isFinite(+r.prog.val)&&isFinite(+r.prog.thr)&&+r.prog.thr>0?{v:+r.prog.val,t:+r.prog.thr,d:r.prog.dir||null}:null;
      let p0=null,q=null;try{p0=l.p>0&&l.p<1?+(+l.p).toFixed(3):l.price!=null&&Math.abs(+l.price)>=100?+imp(+l.price).toFixed(3):null;const qq=liveLegProb(l,r,t.date);q=qq==null?null:+(+qq).toFixed(3);}catch(e){}
      return{sp:l.sport||null,game:l.game||null,pick:String(l.pick||'').slice(0,90),price:l.price!=null&&Math.abs(+l.price)>=100?+l.price:null,start:l.start||null,day:l.gameDate||t.date||null,st,p:p0,q,
        detail:r&&r.detail&&st!=='open'?String(r.detail).slice(0,80):null,prog:pr,prop:!!(l.isProp||l.bbProp||l.fbProp||l.nhlProp||l.mlbProp)};});
    const stake=num(t.stake),win=num(t.toWin);let dec=stake&&win&&stake>0?1+win/stake:null;
    if(!dec&&legs.every(l=>l.price!=null))dec=legs.reduce((a,l)=>a*(l.price>0?1+l.price/100:1+100/-l.price),1);
    const miss=legs.some(l=>l.st==='miss'),done=legs.every(l=>l.st==='hit'||l.st==='miss'||l.st==='push');
    const res=miss?'lost':done?'cashed':legs.some(l=>l.st==='live'||l.st==='hit')?'live':'open';
    let p0=t.p>0&&t.p<1?+t.p:legs.every(l=>l.p!=null)?legs.reduce((a,l)=>a*l.p,1):null,now=null;try{const L=liveTicketChance(t);if(L&&L.any)now=+L.p.toFixed(5);}catch(e){}
    return{id:hash(t.id),name:t.name&&!/^Ticket\s*#/i.test(t.name)?String(t.name).slice(0,40):null,date:t.date,legs,dec:dec?+dec.toFixed(3):null,res,hit:legs.filter(l=>l.st==='hit').length,p0:p0!=null?+(+p0).toFixed(5):null,now};};
  const pool=L.filter(mine).filter(t=>String(t.date||'')>=lo30);const all=pool.map(read);
  /* v3.5.36 · Chris, Nov 27: "I'd rather it not show the record … just how many times it's hit". The public card carries the founder's
     hits only, no losses: every LongShot that cashed since his first. They come from where a result is frozen (the settled ledger, and a
     ticket's own finalRecord), not from grading again: LS.locked keeps archived tickets only a few days and an old ticket whose finals are
     gone re-grades to "open" (the Nov 23 3-for-3 had dropped out that way), plus any that cashed since the ledger's last pass. Tickets
     switched off and ones carrying a -1000 moneyline stay out, like the cards. */
  const won=new Set();pool.forEach((t,i)=>{if(all[i].res==='cashed'||(t.finalRecord&&t.finalRecord.won===true))won.add(String(t.id));});
  try{const hid=new Set(L.filter(t=>t&&t.pubHide).map(t=>String(t.id))),SA=typeof settledAll==='function'?settledAll():{};
    L.filter(mine).forEach(t=>{if(t.finalRecord&&t.finalRecord.won===true)won.add(String(t.id));});
    for(const id in SA){const e=SA[id];if(!e||e.won!==true||e.src!=='mine'||hid.has(String(id)))continue;
      if(Array.isArray(e.legs)&&e.legs.some(l=>l&&pubHeavy({m:/\bML$/i.test(String(l.pk||'').trim())?'ml':'',price:l.pr,pick:l.pk})))continue;won.add(String(id));}}catch(e){}
  const rec={hits:won.size};
  const ord={live:0,open:1,cashed:2,lost:3};
  /* v3.0.29 · Chris, Nov 15: "always archive yesterday's longshots when the new slate is froze in the machine after master eval… keep
     the record". Once today's card is frozen, only tickets from today on stay on the page; before the freeze (overnight), the latest
     day's tickets stay up. The hit count above still counts every one. */
  let fd=null;try{const Fz=roGet(FREEZE_KEY,null,3e3);if(Fz&&Fz.d===d)fd=d;}catch(e){}
  /* v3.0.36 · a ticket's day is its LAST game's day, not the day it was placed: a slip placed last night for tonight's games stays up */
  const tday=t=>t.legs.reduce((m,l)=>{const g=String(l.day||'').slice(0,10);return g>m?g:m;},String(t.date||''));
  const latest=all.reduce((m,t)=>tday(t)>m?tday(t):m,'');const show=fd||latest;
  const tix=all.filter(t=>tday(t)>=show&&tday(t)>=dayShift(d,-1)).sort((a,b)=>(ord[a.res]-ord[b.res])||String(b.date).localeCompare(String(a.date))).slice(0,40);   /* v3.0.33 · every ticket of the day (it was capped at 8 — Chris had 9) */
  return{tix,rec,at:Date.now()};}   /* v3.5.85 · at: when this list was built, so the server keeps the newest list (chat/worker.mjs cardStore) */
let PUB_BOARD_MEMO=null;
function pubBoard(V){try{const d=today();const T=roGet(TC_KEY,{})||{};const k=d+'|'+ledgerSig(V)+'|'+(T.ts||T.at||'')+'|'+((T.by&&Object.values(T.by).reduce((n,B)=>n+((B&&B.picks)||[]).length,0))||0);
    if(PUB_BOARD_MEMO&&PUB_BOARD_MEMO.k===k&&Date.now()-PUB_BOARD_MEMO.ts<5*60e3)return PUB_BOARD_MEMO.val;const val=pubBoard0(V,d);PUB_BOARD_MEMO={k,ts:Date.now(),val};return val;}catch(e){console.warn('pub board',e);return null;}}
/* v3.5.80 · Dec 13, Chris: Quick Pick filters for "co-sign characters who do well together" and the "best characters in respective lanes
   over the last week… their best picks". bx rides on the board: pr, the pairs that won together when they agreed on a side over the last
   60 days ([a,b,w,l,u]: 10+ such calls, 55%+, up units, best 12 by units; a split result counts for neither); wk, each lane's best
   character over the last 7 days ({lane:[v,w,l,u]}: 3+ graded, up units). Graded calls only; no pick, record or freeze moves. */
function pubBx(V,d){const lo60=dayShift(d,-60),lo7=dayShift(d,-7),G=new Map(),W={};const ok=v=>CHARS[v]&&!META_VOICES.has(v)&&shownV(v);
  (V||[]).forEach(c=>{if(!c||!c.graded||c.hit==null||c.push||!ok(c.voice))return;const day=String(c.date).slice(0,10);if(!(day>=lo60&&day<d))return;const m=mkNorm(c.market);if(m!=='ml'&&m!=='spread'&&m!=='total')return;
    const u=isFinite(+c.units)?+c.units:0,key=c.sp+'|'+c.game+'|'+day+'|'+m+'|'+c.side;const a=G.get(key);if(a)a.push({v:c.voice,h:!!c.hit,u});else G.set(key,[{v:c.voice,h:!!c.hit,u}]);
    if(day>=lo7){const k=specKeys(c.sp,m,c.side,c.price!=null?+c.price:null,c.line!=null?+c.line:null).type;if(!k)return;const L=W[k]||(W[k]={}),o=L[c.voice]||(L[c.voice]=[0,0,0]);o[c.hit?0:1]++;o[2]+=u;}});
  const P=new Map();G.forEach(L=>{const by=new Map();L.forEach(x=>{if(!by.has(x.v))by.set(x.v,x);});const A=[...by.values()].sort((x,y)=>x.v<y.v?-1:1);
    for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const x=A[i],y=A[j];if(x.h!==y.h)continue;const k=x.v+'|'+y.v,o=P.get(k)||[x.v,y.v,0,0,0];o[x.h?2:3]++;o[4]+=(x.u+y.u)/2;P.set(k,o);}});
  const pr=[...P.values()].filter(o=>o[2]+o[3]>=10&&o[2]/(o[2]+o[3])>=0.55&&o[4]>0).sort((x,y)=>y[4]-x[4]||y[2]-x[2]).slice(0,12).map(o=>[o[0],o[1],o[2],o[3],+o[4].toFixed(1)]);
  const wk={};Object.entries(W).forEach(([k,L])=>{const b=Object.entries(L).filter(([,o])=>o[0]+o[1]>=3&&o[2]>0).sort((x,y)=>y[1][2]-x[1][2]||y[1][0]-x[1][0])[0];if(b)wk[k]=[b[0],b[1][0],b[1][1],+b[1][2].toFixed(1)];});
  const nm={};pr.forEach(o=>{nm[o[0]]=charName(o[0]);nm[o[1]]=charName(o[1]);});Object.values(wk).forEach(o=>{nm[o[0]]=charName(o[0]);});
  return{pr,wk,nm};}
/* v3.5.81 · Dec 13, 1:26 PM: the machine showed a blank screen after 3.5.80. pubBx reads up to 60 days of the ledger (about 3 s on a phone
   with a big ledger), so it never runs while the board is built: it runs 20 s later, off to the side, once every 30 minutes, and the board
   carries the last result (none until the first run). */
/* v3.5.101b · Dec 24, Chris: "Why is there never any games in the this weeks lane leaders". The list lived only in memory: a board built
   in the first 20 s after the machine opened carried none, a failed run cleared the last good one, and the board's 5-minute memo kept a
   leader-less board even after the run finished. Now the day's last good list is saved on the phone (d4.pubbx) and read back at once
   after a reopen, a failed run keeps the last good list, and the board rebuilds as soon as a new list lands. */
const PUB_BX_KEY='d4.pubbx';
let PUB_BX=(()=>{try{const o=JSON.parse(localStorage.getItem(PUB_BX_KEY)||'null');if(o&&o.d&&o.v&&typeof o.v==='object')return{d:o.d,ts:+o.ts||0,v:o.v,busy:0};}catch(e){}return{d:'',ts:0,v:null,busy:0};})();
function pubBxLater(V,d){const fresh=PUB_BX.d===d&&Date.now()-PUB_BX.ts<30*60e3;
  if(!fresh&&!PUB_BX.busy){PUB_BX.busy=1;setTimeout(()=>{let v=null;try{v=pubBx(V,d);}catch(e){console.warn('pub bx',e);}
      if(v){PUB_BX.v=v;PUB_BX.d=d;try{localStorage.setItem(PUB_BX_KEY,JSON.stringify({d,ts:Date.now(),v}));}catch(e){}}
      else if(PUB_BX.d!==d){PUB_BX.v=null;PUB_BX.d=d;}
      PUB_BX.ts=Date.now();PUB_BX.busy=0;PUB_BOARD_MEMO=null;},20e3);}
  return PUB_BX.d===d?PUB_BX.v:null;}
function pubBoard0(V,d){const R=slotGames();const last=dayShift(d,6);const VI=new Map(),cast={};const r3=x=>x!=null&&isFinite(+x)?+(+x).toFixed(3):null;
  V.forEach(c=>{if(!c||!shownV(c.voice))return;const day=String(c.date).slice(0,10);if(day<d||day>last)return;const m=mkNorm(c.market);if(m!=='ml'&&m!=='spread'&&m!=='total')return;   /* v3.5.6 · heirs too (they show; they don't vote) */
    const key=c.sp+'|'+c.game+'|'+day;const a=VI.get(key);if(a)a.push(c);else VI.set(key,[c]);});
  /* v3.5.31 · each call carries its lane key (k: 'nba|ml|fav'), so the app can match a member's ⭐ favorite lanes exactly */
  const rankOf=(c,m)=>{try{const P=prFor(c.sp,m,c.side,c.price!=null?+c.price:null,c.line!=null?+c.line:null);if(!P)return null;const i=P.list.findIndex(x=>x.v===c.voice);if(i<0)return{k:P.k,lab:P.lab,of:P.list.length};const x=P.list[i];
      return{k:P.k,lab:P.lab,rk:i+1,of:P.list.length,w:x.w,l:x.n-x.w,u:+(+x.u).toFixed(1),say:P.king&&P.king.v===c.voice?'top':P.goat&&P.goat.v===c.voice?'worst':''};}catch(e){return null;}};
  const use=v=>{if(!cast[v]){const L=CHARS[v]||{};cast[v]={name:charName(v),chip:L.chip||'',color:L.color||''};}return v;};
  /* v3.1.6 · Nov 20: "all the characters have predicted scores for every game… I need them reflected next to their picks." Each
     character's locked final-score call (d4.scorecalls) rides with its calls on the public board: [away, home], a third 1 once it
     graded dead on. */
  const SCI=new Map();try{Object.values(roGet(SCORECALL_KEY,{},30e3)||{}).forEach(x=>{if(!x||!shownV(x.voice))return;const day=String(x.date).slice(0,10);if(day<d||day>last)return;
    if(!isFinite(+x.a)||!isFinite(+x.h))return;const k=x.sp+'|'+x.game+'|'+day;let o=SCI.get(k);if(!o)SCI.set(k,o={});o[x.voice]=x.graded&&x.exact?[+x.a,+x.h,1]:[+x.a,+x.h];});}catch(e){}
  /* v3.5.23 · Nov 25, Chris: "All of it… X1000." Every character's 1st-half (1st-period) call rides with the game too: pick, price,
     the % at that price (market-anchored), its record in that sport and market, official only once proven, ✓/✗ once graded. */
  const HI=new Map();try{Object.values(roGet(HALF_KEY,{},30e3)||{}).forEach(x=>{if(!x||!shownV(x.voice))return;const day=String(x.date).slice(0,10);if(day<d||day>last)return;
    const k=x.sp+'|'+x.game+'|'+day;const a=HI.get(k);if(a)a.push(x);else HI.set(k,[x]);});}catch(e){}
  const games=R.all.filter(g=>g.day>=d&&g.day<=last).sort((a,b)=>a.t-b.t||a.sp.localeCompare(b.sp)).map(g=>{
    const picks=g.picks.filter(x=>x&&x.pick&&!x.suspect&&!x.incoherent&&!pubHeavy({m:btMarket(x.m),price:x.price,pick:x.pick})).map(x=>({m:btMarket(x.m),sd:x.sd,pick:x.pick,price:x.price!=null?+x.price:null,
        p:r3(x.fz&&x.fz.cf!=null?x.fz.cf:slotPickP(x)),tier:String(x.color||'').trim(),unan:!!x.unan,off:(()=>{try{return!!tfPlayable(x,g.sp);}catch(e){return false;}})(),
        by:[...new Set((x.fz&&x.fz.by&&x.fz.by.length?x.fz.by:x.chars||[]).filter(v=>CHARS[v]&&!META_VOICES.has(v)))].map(use)}))
      .sort((a,b)=>(b.unan-a.unan)||((PUB_TIER_RANK[b.tier]||0)-(PUB_TIER_RANK[a.tier]||0))||((b.p||0)-(a.p||0)));
    const calls={};(VI.get(g.sp+'|'+g.game+'|'+g.day)||[]).forEach(c=>{const m=mkNorm(c.market);if(pubHeavy({m,price:c.price}))return;let txt='';try{txt=charPickText(c);}catch(e){txt=c.pick||c.side;}
      /* v3.5.13 · Nov 23, Chris: "make sure … the characters reasoning is quoted inside their pick box along with their predicted final
         exact score". Each call carries its own reason in its own words (q), cleaned of any method talk like the Best 3's notes. */
      const q=(()=>{try{return pubCallNote(c,{max:180,tbN:3,tbGap:2})||'';}catch(e){return'';}})();
      (calls[m]=calls[m]||[]).push({v:use(c.voice),s:c.side,pick:txt,price:c.price!=null?+c.price:null,p:pubConf(c),o:pubOff(c)?1:0,r:rankOf(c,m),hit:c.hit==null?null:c.hit,...(q?{q}:{})});});
    const S0=SCI.get(g.sp+'|'+g.game+'|'+g.day),sc={};if(S0)Object.values(calls).forEach(L=>L.forEach(c=>{if(S0[c.v])sc[c.v]=S0[c.v];}));   /* only the characters with a call here */
    /* v3.5.19 · the game's own numbers once a game, for every character's quote to draw on (the total's line from its total calls) */
    const tl=(()=>{const L=(VI.get(g.sp+'|'+g.game+'|'+g.day)||[]).find(c=>mkNorm(c.market)==='total'&&pubLineOf(c)!=null);return L?pubLineOf(L):null;})();
    const fx=(()=>{try{return pubGameFacts(g.sp,g.game,tl);}catch(e){return'';}})();
    const half={};(HI.get(g.sp+'|'+g.game+'|'+g.day)||[]).forEach(x=>{const m=String(x.mk||'').slice(2);if(m!=='ml'&&m!=='spread'&&m!=='total')return;let R=null;try{R=halfRecord(x.sp,x.voice,x.mk);}catch(e){}
      (half[m]=half[m]||[]).push({v:use(x.voice),s:x.side,pick:x.pick,price:x.price!=null?+x.price:null,p:x.q!=null?r3(x.q):null,o:(()=>{try{return halfOfficial(R,x)?1:0;}catch(e){return 0;}})(),w:R?R.w:0,l:R?R.l:0,u:R&&isFinite(+R.u)?+(+R.u).toFixed(1):0,hit:x.graded?(x.hit==null?null:x.hit):null});});   /* v3.5.24 · u: the public Slate's 💰 Winning & up reads it */
    return{sp:g.sp,game:g.game,gl:gameLabel(g.sp,g.game),start:g.start,day:g.day,st:g.st,picks,calls,...(Object.keys(sc).length?{sc}:{}),...(fx?{fx}:{}),...(Object.keys(half).length?{half}:{})};}).filter(g=>g.picks.length||Object.keys(g.calls).length||g.half);
  const fc=pubForecast();
  const bx=pubBxLater(V,d);
  return{d,games,cast,heavy:typeof BT_HEAVY!=='undefined'?BT_HEAVY:-500,...(fc?{fc}:{}),...(bx?{bx}:{})};}
/* v3.1.7 · Nov 21, Chris: "can the forecast emoji be on game picks on the slate so I know if I should stay away or it's working?"
   The Forecast's weather (desk-fcst.js) for every game lane (sport · bet type · side) rides on the public board, keyed the way the
   app reads a pick: 'ncaab|total|under'. lv: 2 ☀️ working · 1 🌤 warm · 0 ⛅ even · −1 🌥 cooling · −2 🌧 not working · −3 ⛈ broken,
   null 💤 too few picks; the last 7 days (w, l, units) and 30 (w30, l30, u30); tr ±1 when the week runs 5%+ off the month.
   Graded history only, each pick counted once: nothing in it is a pick. */
function pubForecast(){try{if(typeof fcData!=='function'||typeof fcIcon!=='function')return null;const D=fcData(),out={};const PUB_FC_LV={'☀️':2,'🌤':1,'⛅':0,'🌥':-1,'🌧':-2,'⛈':-3};
    (D.lanes||[]).forEach(o=>{const k=String(o.k||''),p=k.split('|');if(p.length!==3||!['ml','spread','total'].includes(p[1]))return;const ic=fcIcon(o)[0];
      const tr=o.n>=8&&o.n30>=15?(o.edge-o.edge30>=0.05?1:o.edge-o.edge30<=-0.05?-1:0):0;
      out[k]={lv:ic in PUB_FC_LV?PUB_FC_LV[ic]:null,w:o.w7,l:o.l7,u:+(+o.u7).toFixed(1),w30:o.w30,l30:o.l30,u30:+(+o.u30).toFixed(1),...(tr?{tr}:{})};});
    return Object.keys(out).length?out:null;}catch(e){console.warn('pub forecast',e);return null;}}
const PUB_TIER_RANK={supreme:4,strong:3,value:2,source:1};
/* v3.5.10 · Nov 23, Chris ("I love that calendar… somewhere in the public app"): every Best card day since the first, as
   [day, won, lost, pushed, units, picks] — the public app's month calendar. Same count as the record (best3Record): one unit
   a pick at the posted price. Today stays out (it rides in "today", gated, like the history). */
function pubCal(log,d0){try{const out=[];let first=null;Object.keys(log||{}).sort().forEach(d=>{const M=((log[d]||{}).picks||[]).filter(x=>x.main);if(!M.length)return;if(!first)first=d;if(d0&&d>=d0)return;
  let w=0,l=0,p=0,u=0;M.forEach(x=>{if(x.push)p++;else if(x.hit===true){w++;u+=_vProfit(x.price);}else if(x.hit===false){l++;u-=1;}});out.push([d,w,l,p,+u.toFixed(2),M.length]);});
  return first?{first,d:out}:null;}catch(e){return null;}}
/* ══ v3.5.15 · GHOST RUNS ══
   Nov 23, 11:26 PM, Chris: "if you can activate the ghost runs where you can run the challenge side by side with the top character in
   the particular lane the challenge focuses on". A lane is a challenge's rule and sport (Dog pound × NHL, Over party × any sport…).
   Its ghost is the character with the most units on single calls in that lane over 60 days (8+ graded). The ghost's ticket each day:
   its most confident calls that day that fit the lane, one leg a game, k legs (k = what the run's route plays: 1, 2, 3 or 4). Every day
   of the last 31: no ticket (null), or [result, decimal] — 1 cashed, 0 missed, 2 every leg pushed, 9 still open. The app stakes those
   tickets on the run's own route from the run's own start, so the ghost races the same challenge side by side. Published only while
   the open beta publishes the board (the same calls are already on it), as public/ghost.json. */
const GH_RULE={any:()=>true,singles:()=>true,two:()=>true,three:()=>true,world:()=>true,chalk:x=>x.pr<=-130,dogs:x=>x.pr>0,overs:x=>x.m==='total'&&x.sd==='over',unders:x=>x.m==='total'&&x.sd==='under',ml:x=>x.m==='ml',spreads:x=>x.m==='spread',totals:x=>x.m==='total'};
const GH_SP=['any','nfl','ncaaf','nba','ncaab','nhl','mlb'];
const GH_KS=r=>r==='singles'?[1]:r==='two'?[2]:r==='three'?[3,4]:r==='world'?[2,4]:[1,2,4];
function ghostBuild(V,d){const from=dayShift(d,-60),from31=dayShift(d,-30),days=[];for(let i=30;i>=0;i--)days.push(dayShift(d,-i));const DI=new Map(days.map((x,i)=>[x,i]));
  const by={};(V||[]).forEach(c=>{if(!c||!CHARS[c.voice]||c.voice==='Blend')return;const day=String(c.date||'').slice(0,10);if(day<from||day>d)return;const pr=+c.price;if(!isFinite(pr)||pr===0)return;
    const m=mkNorm(c.market);if(m!=='ml'&&m!=='spread'&&m!=='total')return;const p=pubConfRaw(c);   /* v3.5.71 · its own number, so the ghosts rank as before */
    (by[c.voice]=by[c.voice]||[]).push({day,sp:c.sp,g:c.game,m,sd:c.side,pr,p:p!=null?p:0.5,pick:c.pick,r:c.push?2:c.hit===true?1:c.hit===false?0:null});});
  /* each character's record in every lane it plays: one pass over its calls */
  const rec={};Object.entries(by).forEach(([v,L])=>L.forEach(x=>{if(x.r==null||x.r===2)return;for(const sp of ['any',x.sp])for(const rule in GH_RULE){if(!GH_RULE[rule](x))continue;const k=rule+'|'+sp,R=(rec[k]=rec[k]||{}),o=(R[v]=R[v]||{w:0,l:0,u:0});if(x.r===1){o.w++;o.u+=pubUnits(x.pr,true);}else{o.l++;o.u-=1;}}}));
  const dec=pr=>pr>0?1+pr/100:1+100/Math.abs(pr),lanes={};
  /* one character's ghost in one lane: a ticket a day from its own most confident calls that fit the lane */
  const runOf=(v,rule,sp)=>{const mine=(by[v]||[]).filter(x=>x.day>=from31&&(sp==='any'||x.sp===sp)&&GH_RULE[rule](x));
    const perDay=new Map();mine.forEach(x=>{const a=perDay.get(x.day)||[];a.push(x);perDay.set(x.day,a);});
    const K={},T={};
    for(const kk of GH_KS(rule)){const row=days.map(()=>null);
      for(const [day,L0] of perDay){const L=L0.slice().sort((a,b)=>b.p-a.p||a.pr-b.pr),pick=[],gs=new Set();
        for(const x of L){if(pick.length>=kk)break;if(gs.has(x.g))continue;gs.add(x.g);pick.push(x);}
        if(rule==='world'&&pick.length>=2&&new Set(pick.map(x=>x.sp)).size<2){const alt=L.find(x=>x.sp!==pick[0].sp&&!gs.has(x.g));if(alt)pick[pick.length-1]=alt;else continue;}
        if(pick.length<kk)continue;
        const res=pick.some(x=>x.r===0)?0:pick.some(x=>x.r==null)?9:pick.every(x=>x.r===2)?2:1,dd=pick.filter(x=>x.r!==2).reduce((a,x)=>a*dec(x.pr),1);
        row[DI.get(day)]=[res,+dd.toFixed(3)];
        if(day===d)T[kk]=pick.map(x=>[x.pick,x.pr,x.r,x.sp,x.g]);}
      K[kk]=row;}
    return{K,T};};
  /* v3.5.34 · Nov 26, 7:30 PM, Chris: "the option to also tail a separate character ghost than the one you're going against… where you are
     on the challenge vs all characters… I also want to see what the character record was in the challenge". Every character with 8+
     graded calls in a lane rides along now (all), its days packed small: "1:2.596" a cashed 2.596 ticket, "" no ticket, comma-separated. */
  const pack=K=>{const o={};for(const kk in K)o[kk]=K[kk].map(x=>x?x[0]+':'+x[1]:'').join(',').replace(/,+$/,'');return o;};
  for(const rule in GH_RULE)for(const sp of GH_SP){if(rule==='world'&&sp!=='any')continue;const k=rule+'|'+sp,R=rec[k];if(!R)continue;   /* (a world tour crosses sports: it has no one-sport lane) */
    const ranked=Object.entries(R).filter(([,o])=>o.w+o.l>=8).sort((a,b)=>b[1].u-a[1].u||b[1].w-a[1].w);if(!ranked.length)continue;
    const all=ranked.map(([v,o])=>{const C=CHARS[v]||{},{K,T}=runOf(v,rule,sp);return{v,n:C.label||v,c:C.color||'#999',w:o.w,l:o.l,u:+o.u.toFixed(2),r:pack(K),...(Object.keys(T).length?{t:T}:{})};});
    const top=ranked[0];if(!(top[1].u>0)){lanes[k]={all};continue;}   /* nobody up in the lane: no default ghost, but every character can still be raced */
    const v=top[0],o=top[1],C=CHARS[v]||{},{K,T}=runOf(v,rule,sp);
    lanes[k]={v,n:C.label||v,c:C.color||'#999',w:o.w,l:o.l,u:+o.u.toFixed(2),k:K,...(Object.keys(T).length?{t:T}:{}),all};}
  return{v:1,d,gen:Date.now(),days,lanes};}
/* a fingerprint of what the ghosts are built from: a new graded call, a new day */
function ghostSig(V,d){let n=0,g=0;const from=dayShift(d,-60);(V||[]).forEach(c=>{const day=String(c&&c.date||'').slice(0,10);if(day<from||day>d)return;n++;if(c.hit!=null||c.push)g++;});return d+'|'+n+'|'+g;}
/* v3.5.52 · Dec 4, Chris: "unable to… see everything from my founder account… my quick pick and build a ticket features were unavailable".
   The members' card is the open-beta page (the VIP blocks, the board of every call, the founder's tickets, the prop board), but the
   hand-off built it only while the beta was on, so from Dec 1 every member's card, the founder's included, came without those blocks:
   no board meant no Quick Pick and no ticket builder in the app. The hand-off now always builds the members' form (member=true); the
   public page is unchanged (the phone's own publish still passes no member flag, and the worker strips these blocks off the public copy). */
function publicFeedCore(full,member){const beta=!!member||pubBeta();const S=best5State();try{best5Grade();}catch(e){}const log=get('d4.best5log',{})||{};const R=best3Record();const now=Date.now();const VB=beta?(roGet(VOICES_KEY,[],30e3)||[]):null;
  const slim=x=>({sp:x.sp,game:x.game,gl:gameLabel(x.sp,x.game),pick:x.pick,price:x.price,p:+(+(x.spread&&typeof b3ShowP==='function'?b3ShowP({...x,d:x.d0||x.d}):x.p)).toFixed(3),ev:x.ev!=null&&!x.seat?+(+x.ev).toFixed(1):null,start:x.start||'',
    tier:x.unan?'UNANIMOUS':((TC_COL[x.color]||[])[1]||''),voices:(x.confBy||x.chars||[]).map(charName),calls:beta&&x.whyOn&&VB?pubVoicesOn({...x,d0:x.d0},VB):undefined,hit:x.hit==null?null:x.hit,push:!!x.push,spread:x.spread?true:undefined,seat:x.seat&&typeof seatPub==='function'?seatPub(x):undefined,sns:x.sns?true:undefined,three:(()=>{try{if(x.seat||typeof hrdRowCall!=='function'||!x.d0)return undefined;const c=hrdRowCall({...x,d:x.d0||x.d});const H=c&&hrdOf(c);return H?{mkt:H.mkt,own:H.own,hist:H.hist,who:charName(c.voice)}:undefined;}catch(e){return undefined;}})(),tuned:x.tuned?true:undefined,snp:x.snp&&x.snp.length?x.snp.map(charName):undefined,fill:x.fill?true:undefined,
    why:(()=>{if(!x.whyOn)return undefined;try{const W=pickWhy({...x,date:x.d0});return pubWhy({bullets:W.bullets.slice(0,6),script:W.script,read:W.read});}catch(e){return undefined;}})()});
  const hist=Object.keys(log).sort().reverse().slice(0,30).map(d=>({d,picks:(log[d].picks||[]).filter(x=>x.main).map(slim)})).filter(x=>x.picks.length);
  const logOf=x=>(log[S.d]&&log[S.d].picks||[]).find(y=>y.main&&y.game===x.game&&y.pick===x.pick);
  const gate=(x,body)=>{const at=pubOpenAt(x);const L=logOf(x);const graded=!!(L&&(L.hit!=null||L.push));const open=full||beta||graded||(at!=null&&now>=at);
    return open?{...body,unlockAt:at}:{hidden:true,sp:x.sp,start:x.start||'',unlockAt:at};};
  const today_=S.locked?{d:S.d,lockedAt:S.lockedAt,unlockMin:30,picks:(S.top3||[]).map(x=>{const L=logOf(x);return gate(x,{...slim({...x,hit:L?L.hit:null,push:L?L.push:false,whyOn:true,d0:S.d}),q:pubLiveQ(x,x.start,S.d)});}),
    props:(S.props||[]).slice(0,3).map(x0=>{const x=deskPropResult({...x0,start:x0.start||deskTeamStart(x0.sp,x0.team)},S.d);const lab=`${x.player} ${x.side==='under'?'under':'over'} ${x.thr} ${x.stat}`;
      return gate(x,{sp:x.sp,player:x.player,team:x.team,label:lab,stat:x.stat,k:(x.keys||[x.k])[0]||null,thr:x.thr,side:x.side,price:x.price,p:+(+x.p).toFixed(3),start:x.start||'',hit:x.hit==null?null:x.hit,push:!!x.push,actual:x.actual});}),
    allStarted:(S.top3||[]).every(x=>pubIsOpen(x,now)||!!(logOf(x)&&(logOf(x).hit!=null||logOf(x).push)))}:null;
  let parlay=null,prec=null;try{const B=get(BKDAY_KEY,{})||{};if(B.locked&&B.d===today()&&B.own&&B.own.legs.length){const O=B.own;
      parlay={d:B.d,lockedAt:B.lockedAt,price:decimalToAmerican(O.dec),p:O.p,result:tixDone(O.legs),legs:O.legs.map(l=>{const st=l.start||deskGameStart(l.sp,l.game)||'';
        const x={...l,start:st};if(!full&&!beta&&!pubIsOpen(x,now)&&l.hit==null&&!l.push)return{hidden:true,sp:l.sp,start:st,unlockAt:pubOpenAt(x)};let W=null;try{W=pickWhy({...l,date:B.d});}catch(e){}
        return{sp:l.sp,game:l.game,gl:gameLabel(l.sp,l.game),pick:l.pick,price:l.price,p:l.p,q:pubLiveQ(l,st,B.d),start:st,unlockAt:pubOpenAt(x),by:(l.by||[l.v]).map(charName).join(' + '),hit:l.hit==null?null:l.hit,push:!!l.push,why:W?{bullets:W.bullets.slice(0,5),script:W.script}:null};})};}
    const RR=bkDayRecord().own;prec={w:RR.w,l:RR.l,u:+RR.u.toFixed(2)};}catch(e){}
  let cashed=[];try{cashed=cashedList(14).filter(c=>c.units>=1).slice(0,12);}catch(e){}
  const updates=(get(PUBUPD_KEY,[])||[]).filter(u=>u.pub!==false&&now-u.ts<3*864e5).slice(-12).reverse().map(u=>({ts:u.ts,text:u.text,kind:u.kind||'update'}));
  return{v:4,generated:now,cashed,brand:'TheDesk',price:typeof subPriceText==='function'?subPriceText():'$50/mo · $300/yr',social:{fb:THEDESK_SOCIAL.fb||'',tg:THEDESK_SOCIAL.tg||'',ig:THEDESK_SOCIAL.ig||'',x:THEDESK_SOCIAL.x||''},handle:get(LS.handle,''),
    subscribe:get('d4.sublink',''),record:R,cal:pubCal(log,S&&S.d),today:today_,parlay,parlayRecord:prec,updates,
    /* v2.51.1 · today's card never rides in the history list — it showed every locked pick there (with its price) before
       its 30-minute unlock. Today lives in "today" (gated); it joins the history once the day turns. */
    history:hist.filter(h=>!S||!S.d||h.d<S.d),unlockMin:30,plans:PUB_PLANS,
    ...(beta?(()=>{const d=S&&S.d||today();const vip=S.locked?pubVip(VB):null,characters=pubCharacters(VB,d),cotd=cotdOf(characters,d,!!(S&&S.locked)),bloodlines=pubBloodlines(),board=pubBoard(VB),founder=pubFounder(),propsb=pubProps();
      let surgical=null;try{if(typeof surgToday==='function')surgical=surgPub(surgToday(VB,d,!!(S&&S.locked)),true);}catch(e){}
      let draft=null;try{if(typeof draftPub==='function')draft=draftPub(d,true,now);}catch(e){}
      return{beta:true,vip,characters,cotd,bloodlines,board,founder,props:propsb,surgical,draft,betaSig:JSON.stringify([propsb?propsb.props.map(x=>x.id+x.votes):0,founder?[founder.rec&&founder.rec.hits,...founder.tix.map(t=>t.res+':'+t.legs.map(l=>l.st[0]+(l.prog?l.prog.v:'')+(l.st==='live'&&l.q!=null?'~'+Math.round(l.q*10):'')).join(''))]:0,board?board.games.map(g=>[g.picks.length,g.picks.map(p=>p.tier+(p.unan?'*':'')+(p.off?'!':'')),Object.values(g.calls).reduce((n,a)=>n+a.length,0)]):0,vip?[(vip.top10||[]).length,(vip.parlays||[]).length,vip.banker&&vip.banker.legs.map(l=>l.hit)]:0,characters.map(c=>[c.picks.length,c.picks.map(p=>p.hit),c.par?['game','suit','props'].map(k=>c.par[k].w+'-'+c.par[k].l+'-'+c.par[k].p):0]),bloodlines&&bloodlines.cells.map(c=>c.gen)])};})():(()=>{const d=S&&S.d||today();let characters=[],cotd=null,surgical=null,draft=null;try{const V0=roGet(VOICES_KEY,[],30e3)||[];const C0=pubCharacters(V0,d);cotd=cotdOf(C0,d,!!(S&&S.locked));characters=pubCharSealed(C0,full,now);
        try{if(typeof surgToday==='function')surgical=surgPub(surgToday(V0,d,!!(S&&S.locked)),full);}catch(e){}try{if(typeof draftPub==='function')draft=draftPub(d,full,now);}catch(e){}}catch(e){}
      return{beta:false,characters,cotd,surgical,draft,pbSig:JSON.stringify(characters.map(c=>[c.picks.length,c.picks.map(p=>p.hidden?'h':p.hit),c.record&&c.record.w+'-'+c.record.l,c.par?['game','suit','props'].map(k=>c.par[k].w+'-'+c.par[k].l):0]))};})())};}
function publicFeed(){return publicFeedCore(false);}
/* v3.5.38 · AFTER THE BETA THE CAST STAYS UP. Switching the beta off used to empty the Cast tab (the roster rode with the VIP blocks).
   Now every character's record, lanes, recent results, parlays, teams and players stay public (all graded, all in the past); today's
   calls stay sealed until 30 minutes before their games, like the card (a prop carries no start here: sealed until it's graded), and
   its team rows lose the "on today's card" marks and order, which would point at today's games. */
/* v3.5.42 · THE CHARACTER OF THE DAY. Chris, Nov 29: "pick a character that is hot and the top choice for the day by what kind of week it's
   having… valuing his confidence heavy as well as his bankroll.. but it should be the official picks". Among characters with an official game
   pick today, in the green over the last 7 days of official picks (3+ graded): today's confidence weighted heavy (each 0.05 counts like a unit)
   plus the week's units. Named once the card locks and kept all day (d4.cotd). The app and the autopilot use the same rule (desk/cotd-pick.js).
   Its picks stay sealed on the page like everyone's; with an account they're free (the chat worker hands them over). */
/* v3.5.46 · Nov 30, Chris (yes): the Character of the Day's bankroll side is the character's own D$ book, not flat units. A character's
   week replayed on the books' rule (chat/bank-lib.mjs: D$1,000, a quarter of the Kelly stake on its confidence, 1-5% a bet, 15% of the
   day's open in all, spread surest-first when a slate wants more, graded at the price): the return in %, published as week.br. */
const BK_FRAC=0.25,BK_MIN=0.01,BK_MAX=0.05,BK_DAY=0.15;
const bkDec=p=>(+p>0?1+ +p/100:1+100/Math.abs(+p||110));
function bkFrac(p,price){const b=bkDec(price)-1,q=+p;if(!(b>0)||!(q>0&&q<1))return BK_MIN;const k=(q*b-(1-q))/b;return Math.min(BK_MAX,Math.max(BK_MIN,BK_FRAC*k));}
function pubBookWeek(byDay){let bal=1000;const r2=x=>Math.round(x*100)/100;
  for(const day of Object.keys(byDay||{}).sort()){const open=bal;let room=Math.round(open*BK_DAY);const W=byDay[day].map(x=>({x,w:open*bkFrac(x.p,x.price)})).sort((a,b)=>(+b.x.p||0)-(+a.x.p||0));
    const sum=W.reduce((a,o)=>a+o.w,0),sc=sum>room?room/sum:1;let pnl=0;
    for(const o of W){const st=Math.min(room,sc<1?Math.floor(o.w*sc+1e-9):Math.round(o.w));if(!(st>=1))continue;room-=st;if(o.x.push)continue;pnl+=o.x.hit?r2(st*(bkDec(o.x.price)-1)):-st;}
    bal=r2(open+pnl);}
  return+((bal/1000-1)*100).toFixed(2);}
const COTD_KEY='d4.cotd',COTD_W=20,COTD_MIN=3,COTD_CF0=0.6,COTD_BW=0.5;
function cotdScore(c){const G=(c&&c.picks||[]).filter(p=>p&&p.kind!=='prop'),wk=c&&c.week;if(!G.length||!wk||(+wk.w||0)+(+wk.l||0)<COTD_MIN)return null;
  const bank=wk.br!=null&&isFinite(+wk.br)?COTD_BW*(+wk.br):+wk.u;if(!(bank>0))return null;   /* (each 2% of its book's week counts like a unit; an older page without one reads its units) */
  const P=G.map(p=>+p.p).filter(x=>isFinite(x)&&x>0),cf=P.length?P.reduce((a,b)=>a+b,0)/P.length:null;return{s:COTD_W*((cf==null?COTD_CF0:cf)-0.5)+bank,cf,n:G.length};}
function cotdOf(C,d,locked){try{if(!Array.isArray(C)||!C.length)return null;const out=c=>{const s=cotdScore(c)||{cf:null,n:(c.picks||[]).filter(p=>p&&p.kind!=='prop').length};return{d,v:c.v,name:c.name,cf:s.cf!=null?+s.cf.toFixed(3):null,week:c.week||null,n:s.n};};
    const prev=get(COTD_KEY,null);if(prev&&prev.d===d&&prev.v){const c=C.find(x=>x.v===prev.v);if(c&&(c.picks||[]).some(p=>p&&p.kind!=='prop'))return out(c);}
    let best=null,bs=null;C.forEach(c=>{const s=cotdScore(c);if(!s)return;if(!best||s.s>bs.s+1e-9||(Math.abs(s.s-bs.s)<1e-9&&(+c.week.u>+best.week.u||(+c.week.u===+best.week.u&&String(c.name)<String(best.name)))))best=c,bs=s;});
    if(!best)return null;if(locked)set(COTD_KEY,{d,v:best.v});return out(best);}catch(e){return null;}}
function pubSeal(p,now){if(!p||p.hit!=null||p.push)return p;now=now||Date.now();const at=p.kind!=='prop'?pubOpenAt(p):null;
  if(at!=null&&now>=at)return{...p,unlockAt:at};return{hidden:true,kind:p.kind||'game',sp:p.sp,start:p.kind!=='prop'?(p.start||''):'',unlockAt:at};}
function pubCharSealed(C,full,now){if(full||!Array.isArray(C))return C;now=now||Date.now();
  const seal=p=>pubSeal(p,now);
  /* v3.5.56 · the Top 5 picks and props are today's calls too, official or not: the same seal */
  /* v3.5.57 · co-signs (another character's call it backs) and the Signature SGP are today's calls too: sealed the same way */
  return C.map(c=>({...c,picks:(c.picks||[]).map(seal),top5:(c.top5||[]).map(seal),top5p:(c.top5p||[]).map(seal),...(c.cosign?{cosign:c.cosign.map(seal)}:{}),...(c.sgp&&typeof draftSgpSeal==='function'?{sgp:draftSgpSeal(c.sgp,now)}:{}),
    teams:(c.teams||[]).map(t=>{const o={...t};delete o.now;return o;}).sort((a,b)=>{const n=t=>[t.ml,t.ats,t.ou,t.for,t.vs].reduce((s,x)=>s+(Array.isArray(x)?x.reduce((q,v)=>q+(+v||0),0):x&&typeof x==='object'?(+x.w||0)+(+x.l||0):0),0);return n(b)-n(a)||String(a.team).localeCompare(String(b.team));})}));}
function pubSig(F){return JSON.stringify([F.beta?F.betaSig:(F.pbSig||''),F.surgical&&F.surgical.ok?F.surgical.legs.map(l=>l.hidden?'h':l.hit):F.surgical?0:null,(F.characters||[]).map(c=>[(c.top5||[]).map(p=>p.hidden?'h':p.hit),(c.top5p||[]).map(p=>p.hidden?'h':p.hit),(c.cosign||[]).map(p=>p.hidden?'h':p.hit),c.sgp?(c.sgp.hidden?'h':c.sgp.legs.map(l=>l.hit)):0]),F.draft?F.draft.picks.map(p=>p.hidden?'h':p.hit):0,F.today&&F.today.picks.map(x=>x.hidden?'h':x.hit),F.today&&(F.today.props||[]).map(x=>x.hidden?'h':x.hit),F.parlay&&F.parlay.legs.map(l=>l.hidden?'h':l.hit),(F.cashed||[]).map(c=>c.id),(F.updates||[]).map(u=>u.ts),F.cal?F.cal.d.length:0,typeof founderKey==='function'?founderKey():'']);}   /* (the calendar's day count: the first load of v3.5.10 publishes it once) */

/* ── 14 · BROADCAST — the public page, the channels and the lounges ─────────────
   v3.0.6 · Nov 13 ("free picks to the free channel… full slate to the VIP channel and the public lounge"):
   VIP channel    — the full card at the freeze, every result, every cash, the recap
   VIP lounge     — (v3.0.8) the public lounge, renamed when it hits 100 members: the full card at the freeze, results, the recap.
                    The first 100 keep their seats free; after that, VIP invites only (the owner DMs the bot /vipinvite)
   Public channel — the free picks: the lock post (in the beta it lists them), each one again 30 min
     before its game, their results, the public recap, cashes, the character spotlights and drops
   Public lounge  — the full card at the freeze while the beta is on (a "card is locked" pointer once it
     ends), plus everything that goes to Facebook (v3.0.7: unlocks, results, recap, cashes, spotlights, drops)
   Slate updates you write go wherever you tick. The 24/7 worker carries all of it
   after the post, with every device off. */
const BCAST_KEY='d4.bcast';
function bcCfg(){const B=get(BCAST_KEY,null)||{};return{pub:B.pub!=null?B.pub:tgChatNorm(String(THEDESK_SOCIAL.tg||'').replace(/^https?:\/\/t\.me\//,'')),vipLounge:B.vipLounge||'',pubLounge:B.pubLounge||'',
  autoPost:B.autoPost!==false,siteByWorker:B.siteByWorker!==false};}
function bcSave(k,v){const B=get(BCAST_KEY,null)||{};B[k]=typeof v==='string'?(v.trim()?tgChatNorm(v):''):v;set(BCAST_KEY,B);deskToast('Saved',1400);}
function bcSettingsHtml(){const B=bcCfg();const inp=(k,lab,ph)=>`<div class="mono" style="font-size:10px;color:var(--mute);margin:8px 0 3px">${lab}</div><input value="${txtEsc(B[k]||'')}" placeholder="${ph}" onchange="bcSave('${k}',this.value)">`;
  return`<div class="tkt" style="margin:8px 0"><h3 style="margin:0">📣 Where everything goes</h3>
    <div class="sub" style="font-size:10.5px;margin:4px 0">VIP channel: the full card at the master evaluation, every result, the recap. Public channel: the free picks (at lock, and again 30 min before each game), their results, the recap. Public lounge: the full card too during the beta, plus everything the channel and Facebook get; the socials only hint at it now and then, and at 100 members it locks and becomes the VIP lounge (the full card, results, the recap). VIP lounge: people only (the bot just moderates). The bot must be an admin wherever it posts.</div>
    ${inp('pub','Public channel','@TheDeskApp')}${inp('vipLounge','VIP lounge (group chat id, -100…)','-100…')}${inp('pubLounge','Public lounge (group chat id, -100…)','-100…')}
    <label class="mono" style="font-size:10px;display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" ${B.autoPost?'checked':''} onchange="bcSave('autoPost',this.checked)"> post the VIP card by itself at the master evaluation</label>
    <label class="mono" style="font-size:10px;display:flex;gap:6px;align-items:center;margin-top:4px"><input type="checkbox" ${B.siteByWorker?'checked':''} onchange="bcSave('siteByWorker',this.checked)"> let the 24/7 worker update the public page (sends it your site token, encrypted)</label>
    <div class="mono" style="font-size:10px;color:var(--mute);margin:10px 0 3px">Lounge rules, one per line (blank = TheDesk's default six). New members get them with an "I agree" button; admins reply /warn (3 = ban) or /ban.</div><textarea rows="4" style="width:100%;box-sizing:border-box" placeholder="Respect everyone…" onchange="tgRulesSave(this.value)">${txtEsc(((get('d4.tgrules',[])||[]).filter(x=>typeof x==='string')).join('\n'))}</textarea>
    <div class="bar" style="margin-top:6px"><button onclick="bcComposer()">📣 Post a slate update</button><button onclick="shareHub()">📤 Share hub</button></div></div>`;}
function tgRulesSave(v){const L=String(v||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,15);set('d4.tgrules',L);deskToast(L.length?'Rules saved: they go to the robot with the next hand-off (🛰️ Re-send to push them now)':'Back to the default rules',2600);}
if(typeof subCardHtml==='function'){const SUBCARD0=subCardHtml;subCardHtml=function(){return SUBCARD0()+bcSettingsHtml();};}
/* a slate update: weather, injuries, a line move — to the places you tick */
function bcComposer(){let ov=document.getElementById('bcComp');if(ov){ov.remove();return;}const B=bcCfg();const vip=tgChatNorm(get('d4.tgchat',''));
  const box=(id,lab,on,ok)=>`<label class="mono bc-opt${ok?'':' off'}"><input type="checkbox" id="${id}" ${on&&ok?'checked':''} ${ok?'':'disabled'}> ${lab}</label>`;
  ov=document.createElement('div');ov.id='bcComp';ov.className='desk-modal';ov.onclick=e=>{if(e.target===ov&&!(window.TDEdge&&TDEdge.dirty(ov)))ov.remove();};   /* a tap beside it doesn't throw away what you've typed; ✕ and Cancel do */
  ov.innerHTML=`<div class="desk-sheet"><div class="edge-bar s"><button type="button" class="edge-x" aria-label="Close" onclick="document.getElementById('bcComp').remove()">✕</button></div><h3 style="margin:0 0 6px">📣 Slate update</h3>
    <div class="chipset">${[['update','📣 Update'],['weather','🌧 Weather'],['injury','🚑 Injury'],['line','🔁 Line move'],['result','🏁 Result']].map(([k,l],i)=>`<button class="msg-chip${i?'':' on'}" data-k="${k}" onclick="this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${l}</button>`).join('')}</div>
    <textarea id="bcText" rows="4" style="width:100%;margin-top:8px" placeholder="e.g. Wind 20 mph in Chicago — we're off the over. Nothing else changes."></textarea>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${box('bcPage','Public page',true,true)}${box('bcVip','VIP channel',true,!!vip)}${box('bcVipL','VIP lounge',true,!!B.vipLounge)}${box('bcPub','Public channel',true,!!B.pub)}${box('bcPubL','Public lounge',true,!!B.pubLounge)}</div>
    <div class="bar" style="margin-top:10px"><button class="primary" onclick="bcPost()">Post it</button><button onclick="document.getElementById('bcComp').remove()">Cancel</button></div><div id="bcStat" class="sub mono" style="font-size:10px"></div></div>`;
  document.body.appendChild(ov);setTimeout(()=>{const t=document.getElementById('bcText');if(t)t.focus();},50);}
const BC_ICO={update:'📣',weather:'🌧',injury:'🚑',line:'🔁',result:'🏁'};
async function bcPost(){const t=(document.getElementById('bcText')||{}).value||'';if(!t.trim())return;const ck=id=>{const e=document.getElementById(id);return!!(e&&e.checked&&!e.disabled);};
  const kb=document.querySelector('#bcComp .chipset .on');const kind=kb?kb.getAttribute('data-k'):'update';const st=document.getElementById('bcStat');const say=h=>{if(st)st.innerHTML=h;};
  const R=await bcSend(t.trim(),kind,{page:ck('bcPage'),vip:ck('bcVip'),vipL:ck('bcVipL'),pub:ck('bcPub'),pubL:ck('bcPubL')});
  say(`<span style="color:var(--win)">✓ Sent to ${R.sent.join(', ')||'nowhere'}</span>${R.fail.length?` · <span style="color:var(--rust)">failed: ${R.fail.join(', ')}</span>`:''}`);setTimeout(()=>{const o=document.getElementById('bcComp');if(o)o.remove();},1800);}
async function bcSend(text,kind,to){const B=bcCfg();const sent=[],fail=[];const html=`${BC_ICO[kind]||'📣'} <b>${kind==='update'?'Slate update':({weather:'Weather',injury:'Injury news',line:'Line move',result:'Result'})[kind]||'Update'}</b>\n${txtEsc(text)}\n<i>— TheDesk · ${new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</i>`;
  if(to.page){const U=get(PUBUPD_KEY,[])||[];U.push({ts:Date.now(),text,kind,pub:true});set(PUBUPD_KEY,U.slice(-40));
    const r=await deskPublishPage('Slate update').catch(()=>null);(r&&r.ok?sent:fail).push('public page');}
  const chats=[['VIP channel',to.vip&&tgChatNorm(get('d4.tgchat',''))],['VIP lounge',to.vipL&&B.vipLounge],['public channel',to.pub&&B.pub],['public lounge',to.pubL&&B.pubLounge]];
  for(const[lab,c]of chats){if(!c)continue;const j=await tgApi('sendMessage',{chat_id:c,text:html,parse_mode:'HTML',disable_web_page_preview:'true'});(j&&j.ok!==false?sent:fail).push(lab);await new Promise(z=>setTimeout(z,300));}
  return{sent,fail};}
/* publish the public page now (the card doesn't need to be locked — updates and cashes go out any time) */
async function deskPublishPage(msg){if(!(get(LS.ghtoken,'')||get(SYNC.token,'')))return{ok:false,reason:'no GitHub token'};const S=best5State();
  if(S.locked)return publishPicks(false);const F=publicFeed();const a=await ghPut('public/picks.json',JSON.stringify(F),(msg||'Update')+' — '+today());
  if(a.ok&&pubRepo()!==LEGACY_PUB_REPO){try{await ghPut('public/picks.json',JSON.stringify(F),(msg||'Update')+' — '+today(),LEGACY_PUB_REPO);}catch(e){}}
  if(a.ok){const P=get('d4.pubstate',{})||{};set('d4.pubstate',{...P,csig:pubSig(F),cts:Date.now(),held:''});}else if(a.held){const P=get('d4.pubstate',{})||{};set('d4.pubstate',{...P,held:a.reason,heldAt:Date.now()});}return a;}
/* the VIP card, posted without any pop-ups (the master evaluation does this by itself) */
async function deskTgPostCard(force){if(typeof PG_PAUSED!=='undefined'&&PG_PAUSED)return{ok:false,reason:PG_SAY};   /* Dec 31 · the pause */
 const tok=String(get('d4.tgbot','')||'').trim(),chat=tgChatNorm(get('d4.tgchat',''));
  const P0=get('d4.tgposted',null);if(!force&&P0&&P0.d===today())return{ok:false,reason:'already posted today'};
  /* v3.2 · no bot token on this phone (Nov 17: iOS wiped the app and the VIP card never went out for two days) — when the 24/7 worker
     is on, the card goes to it anyway and the worker posts it with its own token (a GitHub secret, safe from wipes) */
  if(!tok&&chat&&typeof tgwOn==='function'&&tgwOn()&&(get(LS.ghtoken,'')||get(SYNC.token,''))){const card=subCard();const parts=subTelegramText(card);
    set('d4.tgposted',{d:today(),ts:Date.now(),n:parts.length,unconfirmed:true,auto:!force,by:'worker'});
    try{tgTrackPost(card,chat,[],{worker:true});}catch(e){console.warn('tg track',e);}return{ok:true,n:parts.length,card,byWorker:true};}
  if(!tok||!chat)return{ok:false,reason:'Telegram not set up'};
  const card=subCard();const parts=subTelegramText(card);const ids=[];let unconfirmed=false;
  for(const text of parts){const j=await tgApi('sendMessage',{chat_id:chat,text,parse_mode:'HTML',disable_web_page_preview:'true'});
    if(j&&j.ok===false)return{ok:false,reason:'Telegram refused it: '+(j.description||'error')};if(j&&j.ok&&j.result&&j.result.message_id)ids.push(j.result.message_id);else unconfirmed=true;await new Promise(z=>setTimeout(z,450));}
  set('d4.tgposted',{d:today(),ts:Date.now(),n:parts.length,unconfirmed,auto:!force});try{tgTrackPost(card,chat,ids.length===parts.length?ids:[]);}catch(e){console.warn('tg track',e);}
  return{ok:true,n:parts.length,card};}
/* the public channel's lock post: in the beta it lists the free picks (each comes back 30 min before its game) */
function pubLockText(day,n,beta){const head=`🔒 <b>TheDesk — ${day}</b>`;if(!n)return`${head}\nNo play cleared the bar today — we don't force picks.\n<i>Every pick locked before the games, graded at the final.</i>`;
  if(!beta)return`${head}\nToday's Best ${n} are locked. Each one unlocks here and on the public page <b>at least 30 minutes before its game</b>.${get('d4.sublink','')?`\nVIP has every pick now → ${txtEsc(get('d4.sublink',''))}`:''}\n<i>Every pick locked before the games, graded at the final.</i>`;
  let L=[];try{const T=(publicFeedCore(true).today)||{};const tm=t=>{try{return new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'})+' CT';}catch(e){return'';}};
    L=(T.picks||[]).filter(x=>x&&!x.hidden&&x.pick).map((x,i)=>`⭐ #${i+1} <b>${txtEsc(pkShow(x,true))}</b> (${tcSgn(x.price)})${x.game?' · '+txtEsc(String(x.game).replace('@',' at ')):''}${x.start?' · '+tm(x.start):''}`)
      .concat((T.props||[]).filter(x=>x&&!x.hidden&&x.label).map(x=>`🎯 <b>${txtEsc(x.label)}</b>`));}catch(e){}
  return`${head}\n${L.length?`Today's free picks:\n${L.join('\n')}`:`Today's Best ${n} are locked`}\n\nEach one comes back here 30 minutes before its game. The full card is on the public page → ironsilkweekly.com/desk/\n<i>Every pick locked before the games, graded at the final.</i>`;}
/* v3.0.8 · Nov 13: "once the public lounge hits 100 members the public lounge will be locked and renamed the VIP lounge". The worker
   counts it and does the lock (it renames the room); the app follows the room's name: once it reads "VIP Lounge", that chat moves
   from the public lounge slot to the VIP lounge slot for good. A lounge that was set up by its @name follows the same way. */
async function loungeFollow(B){try{if(!B.pubLounge)return B;const j=await tgApi('getChat',{chat_id:B.pubLounge});const t=(j&&j.result&&j.result.title)||'';
    if(/VIP Lounge/i.test(t)){const C=get(BCAST_KEY,{})||{};C.vipLounge=B.pubLounge;C.pubLounge='';set(BCAST_KEY,C);return bcCfg();}}catch(e){}return B;}
/* the freeze's publishing: page, VIP card, and the "card is locked" notes — each once a day */
async function deskPublishAll(why){const out=[];const B=await loungeFollow(bcCfg());const d=today();const sent=get('d4.bcsent',{})||{};if(sent.d!==d){sent.d=d;sent.k={};}
  try{const r=await deskPublishPage('Publish picks');out.push(r&&r.ok?'public page ✓':'public page: '+((r&&r.reason)||'not set up'));}catch(e){out.push('public page failed');}
  /* v3.5.52 · the members' card goes with every publish of a locked card, Telegram or not */
  try{const S0=best5State();if(S0&&S0.locked&&S0.d===d){const r=await deskCardPut(true);out.push(r&&r.ok?'members\' card on the server ✓':'members\' card: '+((r&&r.why)||'not sent'));}}catch(e){}
  try{const S0=best5State();if(S0&&S0.locked&&S0.d===d&&typeof tgwOn==='function'&&tgwOn()){const r=await deskWorkerSync();out.push(r&&r.ok?'members\' card ✓':'members\' card: '+((r&&r.reason)||'not handed over'));}}catch(e){out.push('members\' card failed');}
  let card=null;if(B.autoPost||why==='manual'){try{const r=await deskTgPostCard(false);card=r.card||null;out.push(r.ok?(r.byWorker?'VIP card → the 24/7 worker posts it (no bot token on this phone)':`VIP card ✓ (${r.n} message${r.n>1?'s':''})`):'VIP card: '+r.reason);}catch(e){out.push('VIP card failed');}}
  const S=(()=>{try{return best5State();}catch(e){return{};}})();const n=(S.top3||[]).length;let P=null;try{P=deskPlan();}catch(e){}
  const day=new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
  /* v3.0.6 · the public channel gets the free picks; the public lounge gets the full card (beta).
     v3.0.8 · the VIP lounge (the public lounge after it locked at 100) gets the full card at the freeze, every day. */
  const beta=typeof pubBeta==='function'&&pubBeta();
  if(typeof PG_PAUSED!=='undefined'&&PG_PAUSED){sent.k={...sent.k,vipL:1,pub:1,pubL:1};set('d4.bcsent',sent);out.push('Telegram: '+PG_SAY);return{msg:out.join(' · '),out};}   /* Dec 31 · no lock post, and none later for today */
  const fullCard=async(chat,lab)=>{const C=card||(()=>{try{return subCard();}catch(e){return null;}})();if(!C)return false;let ok=true;
    try{for(const text of subTelegramText(C)){const j=await tgApi('sendMessage',{chat_id:chat,text,parse_mode:'HTML',disable_web_page_preview:'true'});if(!j||j.ok===false){ok=false;break;}await new Promise(z=>setTimeout(z,450));}}catch(e){ok=false;}
    out.push(ok?lab+': full card ✓':lab+': full card failed');return ok;};
  if(B.vipLounge&&!sent.k.vipL&&S.locked){if(await fullCard(B.vipLounge,'VIP lounge'))sent.k.vipL=1;}
  if(B.pub&&!sent.k.pub&&S.locked){const j=await tgApi('sendMessage',{chat_id:B.pub,text:pubLockText(day,n,beta),parse_mode:'HTML',disable_web_page_preview:'true'});if(j)sent.k.pub=1;}
  if(B.pubLounge&&!sent.k.pubL&&S.locked){let ok=false;
    if(beta)ok=await fullCard(B.pubLounge,'public lounge');
    else{const j=await tgApi('sendMessage',{chat_id:B.pubLounge,text:`🔒 <b>TheDesk — ${day}</b>\n${n?`Today's Best ${n} are locked. They unlock in the channel at least 30 minutes before each game.`:'No play cleared the bar today — we don\'t force picks.'}\n<i>Every pick locked before the games, graded at the final.</i>`,parse_mode:'HTML',disable_web_page_preview:'true'});ok=!!j;}
    if(ok)sent.k.pubL=1;}
  set('d4.bcsent',sent);return{msg:out.join(' · '),out};}
/* the worker gets the public side too: who's where, what unlocks when, and the full page to publish */
if(typeof tgwPayload==='function'){const TGW_PAYLOAD0=tgwPayload;tgwPayload=function(p){const o=TGW_PAYLOAD0(p);try{const B=bcCfg();o.bc={pub:B.pub||'',vipLounge:B.vipLounge||'',pubLounge:B.pubLounge||''};
    const F=publicFeedCore(true,true);o.feed=F;const pubLegs=[];const T=F.today||{};
    (T.picks||[]).forEach((x,i)=>pubLegs.push({k:tgLegKey(x),kind:'Best 3',n:i+1,label:`${x.pick}${/^(Over|Under)\b/i.test(x.pick||'')&&x.game?' · '+String(x.game).replace('@',' at '):''} (${tcSgn(x.price)})`,sp:x.sp,game:x.game,pick:x.pick,price:x.price,start:x.start,unlockAt:x.unlockAt}));
    (T.props||[]).forEach((x,i)=>pubLegs.push({k:'pprop|'+x.sp+'|'+x.player+'|'+x.stat+'|'+x.thr,kind:'Prop',n:i+1,label:x.label,sp:x.sp,player:x.player,team:x.team,stat:x.k||'',thr:x.thr,side:x.side,start:x.start,unlockAt:x.unlockAt,prop:true}));
    ((F.parlay||{}).legs||[]).forEach((l,i)=>pubLegs.push({k:tgLegKey(l),kind:"Banker's parlay",n:i+1,label:`${l.pick}${/^(Over|Under)\b/i.test(l.pick||'')&&l.game?' · '+String(l.game).replace('@',' at '):''} (${tcSgn(l.price)})`,sp:l.sp,game:l.game,pick:l.pick,price:l.price,start:l.start,unlockAt:l.unlockAt}));
    if(!p.feedOnly)o.pub={legs:pubLegs,parlay:F.parlay?{price:F.parlay.price,keys:F.parlay.legs.map(l=>tgLegKey(l))}:null,day:o.recapPlan&&o.recapPlan.day};
    const tok=B.siteByWorker?(get(LS.ghtoken,'')||get(SYNC.token,'')):'';o.site={repo:pubRepo(),path:'public/picks.json',tok:tok||''};o.feedTs=Date.now();}catch(e){console.warn('worker public payload',e);}return o;};}
/* keep the worker's copy of the page current whenever the app publishes */
async function deskWorkerSync(){try{if(!tgwOn())return;const P=tgPosts();const d=today();const p=P[d];   /* v3.5.51 · Chris, Dec 1 ("Yes"): no VIP post today still hands the published card over, so the members' card reaches the chat */
  const R=await tgwHandOff(p&&p.worker?p:{d,feedOnly:true});
    /* v2.33 · wake the worker now — GitHub's schedule can sit for hours; the worker then relays itself through the slate */
    if(R&&R.ok&&typeof tgwRunNow==='function'){try{tgwRunNow().catch(()=>{});}catch(e){}}return R;}catch(e){}}
/* v3.5.52 · the locked card was published (at the freeze, or by Publish again) but never handed to the worker: the members' card then
   waited for the first pick to unlock or grade, and the founder's account showed the sealed public page until then. Hand it over once
   for the day, retried at most every 5 minutes while it doesn't go through. */
function deskCardDue(d){try{if(typeof tgwOn!=='function'||!tgwOn())return;const L=get('d4.tgwlast',null);if(L&&L.d===d&&(+L.ts||0)>=(+(best5State()||{}).lockedAt||0))return;   /* v3.5.54 · a hand-off from before the lock doesn't count */
  const t=+get('d4.tgwtry',0)||0;if(Date.now()-t<5*60e3)return;set('d4.tgwtry',Date.now());deskWorkerSync();}catch(e){}}
/* v3.5.54 · Dec 5, Chris: "I'm on my founder profile but games are locked for me … I need a permanent fix". The members' card reached
   the chat server only through GitHub: the phone's encrypted hand-off, then a GitHub Actions run of the robot. On Dec 5 the card locked
   and published at 9:02 AM, but no hand-off landed and no robot run came after 7:44 AM, so the server still had no card for the day
   and every member, the founder too, saw the sealed page. Now the machine hands the members' card straight to the chat server when it
   publishes, and checks again every 2 minutes that the server holds today's card as it stands. It signs in as the owner (the app's
   owner sign-in on this phone) or with the GitHub key that already publishes the site. The GitHub route stays as a second path. */
const DESK_CHAT='https://thedesk-chat.ironsilkstrategies.workers.dev';
function deskCardSig(s){let h=5381;for(let i=0;i<s.length;i+=7)h=((h<<5)+h+s.charCodeAt(i))|0;return s.length+':'+(h>>>0).toString(36);}
async function deskCardPut(force,late){try{if(typeof pubStoreOff==='function'&&pubStoreOff())return{ok:false,why:PUB_OFF_SAY};   /* v3.5.130 */
  const S=best5State();const d0=today();if(!S||!S.locked||(S.d!==d0&&!(late&&S.d===dayShift(d0,-1))))return null;const d=S.d;   /* v3.5.82 · late: last night's card, still the one up before the morning freeze */
  const L=get('d4.cardput',null)||{};if(!force&&Date.now()-(+L.at||0)<2*60e3)return null;
  const F=publicFeedCore(true,true);const card={};['today','parlay','vip','characters','board','founder','props','bloodlines','surgical','draft'].forEach(k=>{if(F[k]!=null)card[k]=F[k];});   /* v3.5.60 · the Surgical Slip and Draft Night ride the members' card too */
  if(!card.today||!card.today.d)return null;const fk=typeof founderKey==='function'?founderKey():'';const js=JSON.stringify(card),sig=deskCardSig(js);
  if(!force&&L.ok&&L.d===d&&L.sig===sig&&Date.now()-(+L.at||0)<30*60e3)return{ok:true,same:true};
  let own=null;try{const a=JSON.parse(localStorage.getItem('tdp.acct')||'null');if(a&&a.owner&&a.token)own=a.token;}catch(e){}
  const toks=[...new Set([get(LS.ghtoken,''),get(SYNC.token,'')].filter(Boolean))];const tries=[...(own?[{token:own}]:[]),...toks.map(t=>({gh:t}))];
  let why=tries.length?'':'no owner sign-in or GitHub key on this phone';
  for(const a of tries){try{const r=await fetch(DESK_CHAT+'/acct/card/own',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...a,sig,card})});
      if(r.ok){const R={ok:true,d,sig,at:Date.now(),by:a.token?'owner':'github'};set('d4.cardput',R);if(typeof founderMark==='function')founderMark(fk);return R;}why=r.status===403?'the server didn\'t take this phone\'s sign-in':'the server said '+r.status;}catch(e){why='no connection';}}
  const R={ok:false,d,sig,at:Date.now(),why};set('d4.cardput',R);return R;}catch(e){return{ok:false,why:String(e&&e.message||e)};}}
/* auto-publish: as each pick unlocks (30 min before its game) and as each one grades */
/* v3.5.82 · Dec 13, Chris: "the machine not instantly sending my long shots to the public app". Since the open beta ended (Dec 1) the
   LongShots reach the app only on the members' card, and the machine handed that card over on its 15-minute publish tick (and only once
   the day's card was frozen). Now a LongShot you paste, edit, hide or show goes out a few seconds later: the members' card straight to
   the server (the founder's app looks every minute) and the public page with it, so members' apps pick the card up on their next look.
   Before the morning freeze it rides last night's card, which is the one up then. Grading and live scores keep the regular tick. */
let FOUNDER_NUDGE={k:null,t:0,last:0,n:0};
/* v3.5.141 · Dec 30, 8:28 PM, Chris: "a glitch where they didn't go to the app". Four tickets pasted at 7:50, the send dropped at 7:51 ("no
   connection": the whole 1.2 MB card on cellular while the app was being put away), and they reached the app at 8:39. Two holes: the tickets
   had to ride the whole card, and what still had to go was kept only on that page, so opening the machine again counted everything on it as
   sent and left it to the publish, a minute in. Now the LongShots go by themselves (about 7 KB, and the phone finishes a send that small
   even when the app is put away), and what the server last took is written down (d4.founderok): the machine checks it on open and sends
   what's missing first, before anything else it publishes. */
const FOUNDER_OK='d4.founderok';
function founderMark(k){try{if(!k)return;FOUNDER_NUDGE.k=k;const L=get(FOUNDER_OK,null);if(!L||L.k!==k)set(FOUNDER_OK,{k,at:Date.now()});}catch(e){}}
/* has the app got this one? null when nothing is known yet */
function founderHas(t){try{const k=FOUNDER_NUDGE.k;if(k==null)return null;return k.indexOf(JSON.stringify([t.id,t.pubHide?1:0,(t.legs||[]).length,t.name||'']))>=0;}catch(e){return null;}}
/* {ok:true} the server took them · {ok:false,why} it didn't answer · {ok:false,full:1} it wants the whole card (a new day, or an older server) · null no card day */
async function founderPut(){try{if(typeof pubStoreOff==='function'&&pubStoreOff())return{ok:false,why:PUB_OFF_SAY};
  const S=best5State();const d0=today();if(!S||!S.locked||(S.d!==d0&&S.d!==dayShift(d0,-1)))return null;if(typeof pubFounder!=='function')return{ok:false,full:1};
  const founder=pubFounder();if(!founder||!Array.isArray(founder.tix))return{ok:false,full:1};
  let own=null;try{const a=JSON.parse(localStorage.getItem('tdp.acct')||'null');if(a&&a.owner&&a.token)own=a.token;}catch(e){}
  const toks=[...new Set([get(LS.ghtoken,''),get(SYNC.token,'')].filter(Boolean))],tries=[...(own?[{token:own}]:[]),...toks.map(t=>({gh:t}))];
  let why=tries.length?'':'no owner sign-in or GitHub key on this phone',full=0;
  const put=async(body,keep)=>{const c=typeof AbortController!=='undefined'?new AbortController():null,stop=c?setTimeout(()=>c.abort(),20e3):0;
    try{return await fetch(DESK_CHAT+'/acct/card/founder',{method:'POST',headers:{'content-type':'application/json'},body,...(keep?{keepalive:true}:{}),...(c?{signal:c.signal}:{})});}catch(e){return null;}finally{clearTimeout(stop);}};
  for(const a of tries){const body=JSON.stringify({...a,d:S.d,founder});let r=await put(body,body.length<60000);if(!r&&body.length<60000)r=await put(body,false);
    if(r&&r.ok)return{ok:true};if(!r)why='no connection';else if([400,401,404,409].includes(r.status)){full=1;why='the server wants the whole card';}
    else why=r.status===403?'the server didn\'t take this phone\'s sign-in':'the server said '+r.status;}
  return{ok:false,why,...(full?{full:1}:{})};}catch(e){return{ok:false,full:1,why:String(e&&e.message||e)};}}
function founderKey(){try{const L=get(LS.locked,[])||[];return JSON.stringify(L.filter(t=>t&&(t.imported||t.source==='mine')).map(t=>[t.id,t.pubHide?1:0,(t.legs||[]).length,t.name||'']));}catch(e){return'';}}
function founderNudge(){try{if(typeof window==='undefined'||/[?&](bg|eval|chain)=/.test(location.search||''))return;
  const k=founderKey();if(FOUNDER_NUDGE.k===null){founderBoot();return;}if(k===FOUNDER_NUDGE.k)return;
  clearTimeout(FOUNDER_NUDGE.t);FOUNDER_NUDGE.t=setTimeout(founderSend,3000);}catch(e){}}
/* v3.5.85 · Dec 14, Chris: "I got 6 open tickets on the machine but on the public app it's only showing 5". The send above marked the
   tickets as sent before the server answered: one dropped send (a weak signal with a ~0.8 MB card) and the app waited for the 15-minute
   publish, which runs only while the machine is on screen. Now a LongShot counts as sent only when the server takes the card; until then
   it tries again (20 s, 1 min, 3 min, then every 5 min) and right away when the machine comes back on screen. */
async function founderSend(){try{FOUNDER_NUDGE.t=0;const k=founderKey();if(k===FOUNDER_NUDGE.k){FOUNDER_NUDGE.n=0;return;}FOUNDER_NUDGE.last=Date.now();
  if(typeof PUB_FOUNDER_MEMO!=='undefined')PUB_FOUNDER_MEMO=null;
  let r=await founderPut();if(r&&!r.ok&&(r.full||FOUNDER_NUDGE.n>=2))r=await deskCardPut(true,true);   /* the tickets by themselves; the whole members' card when the server asks for it, or after two misses */
  if(r&&r.ok){founderMark(k);try{if(typeof mgPaintSoon==='function')mgPaintSoon();}catch(e){}const again=FOUNDER_NUDGE.n>0;FOUNDER_NUDGE.n=0;try{deskToast(again?'🎟 LongShot reached the app':'🎟 LongShot sent to the app',2200);}catch(e){}}
  else if(!r){founderMark(k);FOUNDER_NUDGE.n=0;}   /* no card to ride (not frozen yet, or an old card day): the page publish below is the whole job */
  else{const n=FOUNDER_NUDGE.n=(FOUNDER_NUDGE.n||0)+1;clearTimeout(FOUNDER_NUDGE.t);FOUNDER_NUDGE.t=setTimeout(founderSend,[20e3,60e3,180e3][n-1]||300e3);
    if(n===1)try{deskToast('🎟 LongShot didn’t reach the app yet ('+(r.why||'no answer')+'). Trying again.',3200);}catch(e){}}
  publishAuto();}catch(e){}}
if(typeof document!=='undefined'&&document.addEventListener&&typeof location!=='undefined'&&!/[?&](bg|eval|chain)=/.test(location.search||''))
  document.addEventListener('visibilitychange',()=>{try{if(document.visibilityState==='visible'&&FOUNDER_NUDGE.n>0){clearTimeout(FOUNDER_NUDGE.t);FOUNDER_NUDGE.t=setTimeout(founderSend,1500);}}catch(e){}});
/* on open: what the app is known to have, against what's saved here. Never recorded before = taken as sent, once, and written down */
function founderBoot(){try{if(FOUNDER_NUDGE.k!==null)return;const L=get(FOUNDER_OK,null),k=founderKey();
  if(typeof pubStoreOff==='function'&&pubStoreOff()||k==='[]'&&L&&L.k!=='[]'){FOUNDER_NUDGE.k=k;return;}   /* opened without its saved tickets: say nothing, send nothing, write nothing down */
  if(!L||typeof L.k!=='string'){founderMark(k);return;}
  FOUNDER_NUDGE.k=L.k;if(L.k!==k){clearTimeout(FOUNDER_NUDGE.t);FOUNDER_NUDGE.t=setTimeout(founderSend,1200);}}catch(e){}}
if(typeof window!=='undefined'&&!/[?&]bg=1/.test(location.search||''))setTimeout(founderBoot,0);
async function publishAuto(){try{if(typeof pubStoreOff==='function'&&pubStoreOff()){pubHeldSay(PUB_OFF_SAY);return;}   /* v3.5.130 · no saved history on this page: publish nothing */
  try{cparGrade();cpxGrade();bkDayGrade();}catch(e){}
  if(!(get(LS.ghtoken,'')||get(SYNC.token,'')))return;const S=get(BEST5_KEY,{});const P=get('d4.pubstate',{})||{};
  const F=publicFeed();const sig=pubSig(F);if(S.locked&&S.d===today()){if(P.d===S.d&&P.ok&&P.sig===sig){deskCardDue(S.d);deskCardPut();return;}await publishPicks(false);deskCardPut(true);deskWorkerSync();return;}
  if(P.csig===sig)return;await deskPublishPage('Update');}catch(e){}}

/* ── 15 · RECORDS — clean up front, the deep data one tap away ─────────────────── */
let STR_V='all',STR_SP='all',STR_M='all';
function recViewBar(){const V=[['overview','📊 Records'],['strengths','⭐ Strengths'],['ideology','🧠 Ideology'],['rules','📏 Rules'],['tickets','🎟 My tickets'],['eval','🧪 Model eval'],['chars','🔬 Deep dive'],['engine','🛠 Engine Room']];
  return'<div class="subnav rec-nav">'+V.map(([k,l])=>'<button class="'+(REC_VIEW===k||(k==='engine'&&REC_VIEW==='deep')?'on':'')+'" onclick="REC_VIEW=\''+k+'\';renderRecordsHub()">'+l+'</button>').join('')+'</div>';}
function recTile(lab,R,sub){const n=R.w+R.l,p=n?R.w/n:null;return`<div class="rec-tile"><div class="rt-k">${lab}</div><div class="rt-v" style="color:${recColor(p,n)}">${R.w}-${R.l}</div><div class="rt-s">${n?Math.round(p*100)+'%':'—'} · ${R.u>=0?'+':''}${(+R.u||0).toFixed(1)}u${sub?' · '+sub:''}</div></div>`;}
function recOverviewHtml(){const V=recPool(REC_SP,REC_SCOPE);const all=recStats(V);let b3={w:0,l:0,u:0},bk={w:0,l:0,u:0};const cp={w:0,l:0,u:0};
  try{b3=best3Record();}catch(e){}try{bk=bkDayRecord().own;}catch(e){}try{CHAR_ORDER.forEach(v=>{const r=cparRecord(v);cp.w+=r.w;cp.l+=r.l;cp.u+=r.u;});}catch(e){}
  const sps=REC_SPORTS.filter(([k])=>k!=='all'&&V.some(x=>x.sp===k));
  const grid=sps.length?`<div style="overflow-x:auto"><table class="rec-tbl"><tr><td></td>${REC_MK.map(([,l])=>`<td>${l}</td>`).join('')}<td>All</td></tr>${sps.map(([s,l])=>{const a=V.filter(x=>x.sp===s);return`<tr><td>${l}</td>${REC_MK.map(([m])=>recCell(a.filter(x=>x.market===m),5)).join('')}${recCell(a,5)}</tr>`;}).join('')}
    <tr class="tot"><td><b>All</b></td>${REC_MK.map(([m])=>recCell(V.filter(x=>x.market===m),5)).join('')}${recCell(V,5)}</tr></table></div>`:'<div class="sub" style="font-size:10.5px">No graded official calls here yet.</div>';
  return`${recChips()}${recLegend()}<div class="rec-tiles">${recTile(REC_SCOPE==='off'?'Official calls':'All calls',all)}${recTile('Best 3',b3)}${recTile("Banker's parlays",bk)}${recTile('Character tickets',cp)}</div>
    <div class="tkt"><h3>The desk — league × bet</h3><div class="sub" style="font-size:10.5px">Every character's ${REC_SCOPE==='off'?'official ':''}calls together. Gold 70%+, green 60s, white 50s, red under 50.</div>${grid}</div>
    ${voicesReportCore()}<div class="sub mono" style="font-size:9.5px;color:var(--mute);margin:6px 3px">Luck vs skill, calibration, CLV and the old per-sport tables live in 🛠 Engine Room → Deep stats.</div>`;}
/* today's plays inside each character's proven strength lanes, and a parlay across them */
function deskSlipAdd(sp,game,pick,price,p,gd){const id='str|'+sp+'|'+game+'|'+pick;const i=SLIP.findIndex(x=>x.id===id||(x.game===game&&x.pick===pick));
  if(i>=0){SLIP.splice(i,1);}else{const [a,h]=String(game).split('@');let n=0;try{n=deskExposure({sp,game,m:(sqKey(sp,{away:{abbr:a},home:{abbr:h}},pick)||{}).market,sd:(sqKey(sp,{away:{abbr:a},home:{abbr:h}},pick)||{}).side});}catch(e){}
    if(n>=EXPO_CAP&&!confirm(`${pick} is already on ${n} tickets today — the cap is ${EXPO_CAP}. Add it anyway?`))return;
    SLIP.push({id,game,pick,price:price!=null?+price:null,sport:sp,date:gd||today(),gameDate:gd||today(),p:p||0.5});}
  set(LS.slip,SLIP);try{paintSlip();}catch(e){}try{renderRecordsHub();}catch(e){}try{const v=document.getElementById('v-today');if(v&&v.classList.contains('on'))renderToday(true);}catch(e){}}
function strengthPlays(){const lanes=recLanes(recPool('all','off'),8);const LS2=new Map(lanes.map(o=>[o.v+'|'+o.sp+'|'+o.m,o]));const V=roGet(VOICES_KEY,[],30e3)||[];const d=today();
  return{lanes,plays:V.filter(c=>String(c.date).slice(0,10)===d&&CHARS[c.voice]&&!META_VOICES.has(c.voice)&&!c.graded&&isOfficial(c)&&LS2.has(c.voice+'|'+c.sp+'|'+c.market)&&c.price!=null&&bkPriceOk(c.price)&&!deskStarted(c))
    .map(c=>({c,lane:LS2.get(c.voice+'|'+c.sp+'|'+c.market),cf:confOf(c)})).sort((a,b)=>b.cf*b.lane.p-a.cf*a.lane.p)};}
function strengthRow(o){const c=o.c;const C=CHARS[c.voice]||{};const pick=charPickText(c);const inSlip=SLIP.some(x=>x.game===c.game&&x.pick===pick);let ex=0;try{ex=deskExposure({sp:c.sp,game:c.game,m:c.market,sd:c.side});}catch(e){}
  return`<div class="str-row"><div style="flex:1;min-width:0"><b>${txtEsc(pick)}</b> <span class="mono" style="color:var(--gold);font-size:11px">${sgnP(c.price)}</span> <span class="cf-chip on" style="color:${recColor(o.cf,9)};border-color:${recColor(o.cf,9)}">${Math.round(o.cf*100)}%</span>
      <div class="mono" style="font-size:9.5px;color:var(--mute)">${(SP_LAB[c.sp]||'').split(' ')[0]} ${txtEsc(gameLabel(c.sp,c.game))}${gameWhenHtml(c.sp,c.game,c.start)} · <b style="color:${C.color}">${txtEsc(charName(c.voice).replace(/^The /,''))}</b> is <b style="color:${recColor(o.lane.p,o.lane.n)}">${o.lane.w}-${o.lane.l}</b> on ${CONF_SP_LAB[c.sp]} ${({ml:'ML',spread:'ATS',total:'O/U'})[c.market]}${ex?` · on ${ex} ticket${ex===1?'':'s'}`:''}</div></div>
    <button class="${inSlip?'primary':''}" onclick="deskSlipAdd('${c.sp}','${esc(c.game)}','${esc(pick)}',${c.price!=null?+c.price:'null'},${(+o.cf).toFixed(3)},'${String(c.date).slice(0,10)}')">${inSlip?'✓ on slip':'＋ slip'}</button></div>`;}
function recStrengthsHtml(){const{lanes,plays}=strengthPlays();const ch=(cur,k,v,lab,fn)=>`<button class="msg-chip${cur===v?' on':''}" onclick="${k}='${v}';renderRecordsHub()">${lab}</button>`;
  const vs=[...new Set(plays.map(o=>o.c.voice))];const P=plays.filter(o=>(STR_V==='all'||o.c.voice===STR_V)&&(STR_SP==='all'||o.c.sp===STR_SP)&&(STR_M==='all'||o.c.market===STR_M));
  const slipLegs=SLIP.filter(x=>String(x.id||'').startsWith('str|'));const dec=slipLegs.reduce((a,x)=>a*(x.price!=null?americanToDecimal(x.price):1.91),1),pc=slipLegs.reduce((a,x)=>a*(x.p||0.5),1);
  return`<div class="tkt hi"><h3>⭐ Today's strength plays</h3><div class="sub" style="font-size:10.5px">Official calls (${floorPct()}%+) made inside a lane where that character has proven itself — 60%+ on 8 or more official calls in that league × bet. Build a parlay across characters' strengths: tap ＋ slip.</div>
    <div class="chipset" style="margin-top:6px">${ch(STR_V,'STR_V','all','Every character')}${vs.map(v=>ch(STR_V,'STR_V',v,txtEsc(charName(v).replace(/^The /,'')))).join('')}</div>
    <div class="chipset">${ch(STR_SP,'STR_SP','all','All leagues')}${[...new Set(plays.map(o=>o.c.sp))].map(s=>ch(STR_SP,'STR_SP',s,CONF_SP_LAB[s])).join('')}</div>
    <div class="chipset">${ch(STR_M,'STR_M','all','All bets')}${REC_MK.map(([m,l])=>ch(STR_M,'STR_M',m,l)).join('')}</div>
    ${P.length?P.slice(0,30).map(strengthRow).join(''):`<div class="sub" style="font-size:11px;margin-top:6px">${plays.length?'Nothing matches the filter.':'No strength plays today yet — they show up once the boards are loaded and the characters have made their calls.'}</div>`}
    ${slipLegs.length?`<div class="str-slip"><b>Your strengths parlay:</b> ${slipLegs.length} leg${slipLegs.length===1?'':'s'} · ${decimalToAmerican(dec)} · ${(pc*100).toFixed(1)}% to cash <button class="primary" onclick="try{toggleSlipSheet()}catch(e){}">Open the slip →</button></div>`:''}</div>
    <details class="tkt"><summary><b>Every strength lane</b> <span class="mono" style="font-size:10px;color:var(--mute)">${lanes.length}</span></summary>${lanes.length?lanes.map(o=>`<div class="mono" style="font-size:10.5px;padding:3px 0"><b style="color:${(CHARS[o.v]||{}).color}">${txtEsc(charName(o.v).replace(/^The /,''))}</b> · ${CONF_SP_LAB[o.sp]} ${({ml:'ML',spread:'ATS',total:'O/U'})[o.m]} <b style="color:${recColor(o.p,o.n)}">${o.w}-${o.l}</b> (${Math.round(o.p*100)}%) ${o.u>=0?'+':''}${o.u.toFixed(1)}u</div>`).join(''):'<div class="sub" style="font-size:10.5px">No lane has 8+ official calls at 60%+ yet.</div>'}</details>`;}
if(typeof renderRecordsHub==='function'){const REC_HUB0=renderRecordsHub;renderRecordsHub=function(){const el=document.getElementById('recordsHub');if(!el)return;
  try{const gv=document.getElementById('v-grades');if(gv)gv.classList.toggle('rec-clean',!['deep','chars'].includes(REC_VIEW));}catch(e){}
  try{if(REC_VIEW==='overview'){el.innerHTML=recViewBar()+recOverviewHtml();return;}
    if(REC_VIEW==='strengths'){el.innerHTML=recViewBar()+recStrengthsHtml();return;}
    if(REC_VIEW==='ideology'){el.innerHTML=recViewBar()+ideologyHtml();return;}
    if(REC_VIEW==='rules'){el.innerHTML=recViewBar()+ruleAuditHtml();return;}
    if(REC_VIEW==='engine'){REC_HUB0();el.insertAdjacentHTML('beforeend',`<div class="bar" style="margin:8px 3px"><button onclick="REC_VIEW='deep';renderRecordsHub()">📚 Deep stats — luck vs skill, calibration, CLV, every table</button></div>`);return;}}
  catch(e){console.warn('records',e);el.innerHTML=recViewBar()+'<div class="tkt"><div class="sub">'+txtEsc(e.message)+'</div></div>';return;}
  return REC_HUB0();};}

/* ── 16 · TODAY — the day at a glance: where the process stands, the official card,
   the strength plays. The board's full list is still there, under the filters. */
function todayTopHtml(){let h='';try{h+=deskProcessHtml();}catch(e){}
  try{h+=todayBestHero();}catch(e){console.warn('best hero',e);}
  try{h+=b5CheckHtml();}catch(e){}
  try{const S=best5State();if(!(S.top3||[]).length&&deskFrozen())h+=`<div class="tkt"><b>⭐ No Best 3 today</b><div class="sub" style="font-size:10.5px">${typeof seatOn==='function'&&seatOn(S.d)?'None of the four spots is on the board today. We don\'t force picks.':`Nothing cleared the ${floorPct()}% rule at a fair price. We don't force picks.`}</div></div>`;}catch(e){}
  try{const{plays}=strengthPlays();const G=strengthGroups(plays);if(G.length)h+=`<details class="tkt"${G.length<=4?' open':''}><summary><b>💪 Strength plays</b> <span class="mono" style="font-size:10px;color:var(--mute)">${G.length} pick${G.length===1?'':'s'} — characters inside their proven lanes</span></summary>${G.slice(0,6).map(strengthGroupRow).join('')}
      ${G.length>6||plays.length>G.length?`<div class="bar"><button onclick="REC_VIEW='strengths';tab('grades',document.querySelector('nav button[onclick*=grades]'))">Every character's strength plays + the parlay builder →</button></div>`:''}</details>`;}catch(e){}
  return h;}
/* v3.5.52 · Best 3 results that disagree with the final now on file (last two weeks), listed for Chris before anything changes */
let B5CHK=null;
function b5CheckHtml(){if(typeof best5Recheck!=='function')return'';if(!B5CHK||Date.now()-B5CHK.ts>5*60e3)B5CHK={ts:Date.now(),L:best5Recheck(14)};const L=B5CHK.L;if(!L.length)return'';
  const lab={W:'won',L:'lost',P:'push'};
  return`<div class="tkt" id="b5Check" style="border-color:var(--rust)"><b>⚠ Grade check: ${L.length} Best 3 result${L.length===1?'':'s'} disagree${L.length===1?'s':''} with the final on file</b>
    <div class="sub" style="font-size:10.5px">${L.map(c=>`${txtEsc(c.d)} · ${txtEsc(pkShow(c))} ${c.price!=null?tcSgn(c.price):''}: marked ${lab[c.was]}, the final says ${lab[c.now]}`).join('<br>')}</div>
    <div class="bar"><button onclick="(()=>{const n=best5RecheckFix();B5CHK=null;deskToast(n?'Fixed '+n+' result'+(n===1?'':'s')+'. Publish again to update the public page.':'Nothing to fix');renderToday(true);})()">Fix ${L.length===1?'it':'these'}</button></div></div>`;}
/* v3.5.79 · HOW EACH PICK GOT ON THE CARD. The header said "every one official (a character 62%+ sure)" over a 56% pick: since Dec 12
   a call is official on the market's number at 62%+, or as a 🥊 Counter-punch (56%+ on a total, 64%+ on a side, the price pays, 3+
   proven characters on it and none against), and a 🌐 spread pick is a near-miss under the bar. The header now says which of those
   are on today's card, and each row carries its own tag. Display only: nothing here picks, ranks or locks. */
function b3How(x){try{if(x.seat)return'seat';if(x.sns)return'sns';if(x.spread)return'spread';if(x.fill&&!(x.confBy||[]).length)return'fill';const who=new Set(x.confBy||[]);if(!who.size)return'';
    const V=roGet(VOICES_KEY,[],30e3)||[];const d=String(x.d||today()).slice(0,10);let floor=false,cp=false;
    V.forEach(c=>{if(!who.has(c.voice)||String(c.date).slice(0,10)!==d||c.sp!==x.sp||c.game!==x.game||mkNorm(c.market)!==mkNorm(x.m||x.market)||c.side!==(x.sd||x.side))return;
      const f=confFloorFor(c);let plain=false;try{if(typeof confMktOn==='function'&&confMktOn(c)){const q=confMktOf(c);plain=q!=null&&q>=f-1e-9;}else{const k=coachOk(c);plain=k!=null&&k>=f-1e-9;}}catch(e){}
      if(plain)floor=true;else{try{if(isCounterPunch(c))cp=true;}catch(e){}}});
    return floor?'floor':cp?'cp':'';}catch(e){return'';}}
/* v3.5.109 · Dec 24, Chris: "Why does the machine call such a big percentage a near miss". The 🌐 row showed the most confident
   character's own number (UNLV ML -164: the Commissioner's 84%) while the bar tests the MARKET's no-vig chance (60.7%, under 62%).
   A near-miss row now shows the number the bar tests, the bar, and the character's own number beside it. Display only. */
function b3Mkt(x){try{const q=+x.mkt;if(x.mkt!=null&&isFinite(q)&&q>0&&q<1)return q;const d=String(x.d||x.date||today()).slice(0,10);
    const V=roGet(VOICES_KEY,[],30e3)||[];const c=V.find(c=>c&&c.sp===x.sp&&c.game===x.game&&String(c.date).slice(0,10)===d&&mkNorm(c.market)===mkNorm(x.m||x.market)&&c.side===(x.sd||x.side));
    return c?confMktOf(c):null;}catch(e){return null;}}
function b3TopVoice(x){try{const d=String(x.d||x.date||today()).slice(0,10);const V=roGet(VOICES_KEY,[],30e3)||[];let b=null;
    V.forEach(c=>{if(!c||!CHARS[c.voice]||c.sp!==x.sp||c.game!==x.game||String(c.date).slice(0,10)!==d||mkNorm(c.market)!==mkNorm(x.m||x.market)||c.side!==(x.sd||x.side))return;
      const f=confOf(c);if(f!=null&&(!b||f>b.cf))b={v:c.voice,cf:f};});return b;}catch(e){return null;}}
/* the % a Best 3 row shows: the number that put it on the card (a 🌐 near-miss: the market's chance the bar tested) */
function b3ShowP(x){if(x&&(x.spread||x.sns)){const q=b3Mkt(x);if(q!=null)return q;}return x.cf!=null?x.cf:x.p!=null?x.p:best5Prob(x);}
function b3SpreadTxt(x){let fp=62;try{fp=floorPct(x.d);}catch(e){}const q=b3Mkt(x),T=b3TopVoice(x);
  const nm=T?(()=>{try{return charName(T.v).replace(/^The /,'');}catch(e){return T.v;}})():'';
  return`🌐 near-miss · market ${q!=null?Math.round(q*100)+'%':'—'} vs the ${fp}% bar${T?` · ${nm} says ${Math.round(T.cf*100)}%`:''}`;}
function b3TagHtml(x){const h=b3How(x);if(h==='seat')return` · <span class="b3-seat" style="color:var(--gold)">${txtEsc(seatTag(x))}</span>`;if(h==='sns')return` · <span class="b3-sns" style="color:var(--gold)">${txtEsc(typeof snsTag==='function'?snsTag(x):'🎯🎯 Sniper pair')}</span>`;const t=h==='cp'?'<span style="color:#f59e0b">🥊 Counter-punch</span>':h==='spread'?`<span class="b3-nm" style="color:#7dd3fc">${txtEsc(b3SpreadTxt(x))}</span>`:h==='fill'?'<span style="color:var(--mute)">fill · no Sniper in its lane</span>':'';
  const sn=(x.snp||[]).length?'<span style="color:var(--gold)">🎯 Sniper</span>':'';return[sn,t].filter(Boolean).map(z=>' · '+z).join('');}
function b3HeadTxt(S,top){if((top||[]).some(x=>x.seat))return(top||[]).some(x=>x.seat&&x.seat.r==='first')?'each one is a spot tested on years of games, no filler':'each one is a spot with years of results behind it, no filler';let fp=62;try{fp=floorPct(S.d);}catch(e){}let cap='';try{cap=S.d>=conf62From()?', after the gut-call cap':'';}catch(e){}
  const H=(top||[]).map(b3How);const cp=H.includes('cp'),sp=H.includes('spread'),fl=H.includes('fill'),sn=H.includes('sns');
  const R=(typeof CP_RULE!=='undefined'&&CP_RULE)||{total:0.56,side:0.64};
  let t=cp||sp||fl||sn?`official means a character ${fp}%+ sure${cap}`:`every one official (a character ${fp}%+ sure${cap})`;
  if(cp)t+=`, or a 🥊 Counter-punch: ${Math.round(R.total*100)}%+ on a total or ${Math.round(R.side*100)}%+ on a side, the price pays, 3+ proven characters on it and none against`;
  if(sn)t+=` · 🎯🎯 = 2+ Snipers in their own lane on one side, none against (seated under the bar, the number is the market's)`;if(sp)t+=` · 🌐 = near-miss under the bar (the spread switch)`;if(fl)t+=` · fill = no Sniper in its lane, still on the record`;return t;}
/* the Best 3 on Today: each pick's % is the confidence that made it official, and who's behind it */
function todayBestHero(){let S=null;try{S=best5State();}catch(e){return'';}const top=(S&&S.top3)||[];if(!top.length)return'';
  const R=best3Record();const rec=R.w+R.l?`${R.w}-${R.l}${R.pu?'-'+R.pu:''} · ${R.u>=0?'+':''}${R.u.toFixed(1)}u`:'new';
  const res=x=>{try{if(best5NotYet(x))return'';const g=gradeLeg({sport:x.sp,game:x.game,pick:x.pick,gameDate:S.d,gid:x.gid},S.d);if(g&&!g.live){if(g.push)return'<span style="color:var(--mute)">PUSH</span>';if(g.hit===true)return'<span style="color:var(--win)">✓ WON</span>';if(g.hit===false)return'<span style="color:var(--rust)">✗ LOST</span>';}if(g&&g.live)return'<span style="color:#ff4b5c">● live</span>';}catch(e){}return'';};
  return`<div class="tkt today-best" id="todayBestHero"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><h3 style="margin:0">🏆 Today's Best ${top.length}</h3><span class="mono" style="font-size:10.5px;color:${R.u>=0?'var(--win)':'var(--rust)'}">${rec}</span></div>
    <div class="sub mono" style="font-size:9.5px;margin:2px 0 6px">Straight bets${S.locked?' · 🔒 locked '+deskT(S.lockedAt):' · building'} — ${b3HeadTxt(S,top)}.</div>
    ${top.map((x,i)=>{const p=b3ShowP({...x,d:S.d});return`<div class="tb-row"><div class="tb-n">${i+1}</div>
      <div style="flex:1;min-width:0"><b style="font-size:14px">${txtEsc(pkShow(x))}</b> <span class="mono" style="font-size:11px;color:var(--gold)">${x.price!=null?tcSgn(x.price):''}</span>
      <div class="mono" style="font-size:9.5px;color:var(--mute)">${(SP_LAB[x.sp]||'').split(' ')[0]} ${txtEsc(gameLabel(x.sp,x.game))}${gameWhenHtml(x.sp,x.game,x.start)}${(x.confBy||[]).length?' · '+x.confBy.map(v=>txtEsc(charName(v).replace(/^The /,''))).join(', '):x.unan?' · <span style="color:#ff6fae">★ unanimous</span>':''}${b3TagHtml(x)}</div>${x.seat?`<div class="b3-say">${txtEsc(seatSay(x))}</div>`:(()=>{try{return typeof hrdRowHtml==='function'?hrdRowHtml({...x,d:S.d}):'';}catch(e){return'';}})()}</div>
      <div style="text-align:right"><div class="tb-p" style="color:${recColor(p,9)}">${Math.round((p||0)*100)}%</div><div class="mono" style="font-size:10px">${res(x)}</div></div></div>`;}).join('')}</div>`;}
if(typeof renderToday==='function'){const RT0=renderToday;renderToday=function(noSnap){const r=RT0(noSnap);try{const el=document.getElementById('todayBody');if(el)el.insertAdjacentHTML('afterbegin',`<div id="todayTop">${todayTopHtml()}</div>`);}catch(e){console.warn('today top',e);}return r;};}

/* ── 17 · BOOT ─────────────────────────────────────────────────────────────── */
function deskRerender(){try{const on=id=>{const v=document.getElementById(id);return v&&v.classList.contains('on');};
  if(on('v-money')){const el=document.getElementById('moneyBody');if(el)el.innerHTML=renderMoneyTab();}
  if(on('v-banker'))renderBankerTab();if(on('v-today'))renderToday(true);if(on('v-grades'))renderRecordsHub();}catch(e){console.warn('rerender',e);}}
const DESK_CSS=`
.cf-chip{display:inline-block;font-family:'IBM Plex Mono',monospace;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:20px;border:1px solid;margin-left:4px;vertical-align:1px}
.cf-chip.on{background:rgba(61,220,132,.07)}
.chipset{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0}
.lane-chip{display:inline-block;font-family:'IBM Plex Mono',monospace;font-size:10px;padding:3px 8px;border-radius:20px;border:1px solid;margin:2px 4px 2px 0}
.rec-tbl{width:100%;border-collapse:collapse;font-family:'IBM Plex Mono',monospace;font-size:10.5px;margin-top:6px}
.rec-tbl td{padding:6px 4px;border-top:1px solid var(--rule);text-align:center}.rec-tbl tr:first-child td{color:var(--mute);border-top:0;font-size:9.5px;letter-spacing:.08em}
.rec-tbl td:first-child{text-align:left;white-space:nowrap}.rec-tbl tr.tot td{border-top:1px solid rgba(255,255,255,.18)}
.rec-tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:8px 0}
.rec-tile{background:var(--grad-card);border:1px solid var(--hair);border-radius:14px;padding:12px;text-align:center;box-shadow:var(--sh-sm)}
.rt-k{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}.rt-v{font-family:'Archivo';font-weight:900;font-size:26px;line-height:1.15}.rt-s{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--mute)}
.rec-nav{flex-wrap:wrap;margin-bottom:8px}#v-grades.rec-clean>*:not(#recordsHub){display:none}
.ideo-card{background:var(--grad-card);border:1px solid var(--hair);border-radius:14px;padding:10px 12px;margin:8px 0}.ideo-card summary{cursor:pointer;font-size:13px}
.ideo-body{padding-top:6px}.ideo-togs{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0}.ideo-tog{font-family:'IBM Plex Mono',monospace;font-size:10.5px;display:flex;gap:4px;align-items:center}
.ideo-p{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;margin:4px 0}.ideo-p input{width:84px}
.desk-hero{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:14px;border-radius:16px;margin-bottom:8px;background:linear-gradient(140deg,#1d1a10,#121820 70%);border:1px solid rgba(201,162,39,.35)}
.desk-hero.locked{border-color:rgba(61,220,132,.4)}.desk-k{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--gold);letter-spacing:.06em}.desk-t{font-family:'Archivo';font-weight:900;font-size:22px}
.desk-rec{text-align:right}.desk-rec .mono{font-size:9.5px;color:var(--mute)}.desk-rec b{font-family:'Archivo';font-size:15px}
.desk-stats{display:flex;justify-content:space-around;text-align:center;flex-wrap:wrap;gap:10px}.desk-stats b{display:block;font-family:'Archivo';font-weight:900;font-size:18px}.desk-stats span{font-family:'IBM Plex Mono',monospace;font-size:9.5px;color:var(--mute)}
.expo-row{font-size:10px;padding:4px 0;border-top:1px solid var(--rule)}.expo-n{display:inline-block;min-width:30px;text-align:center;border-radius:6px;background:rgba(255,255,255,.06);padding:0 4px;color:var(--chalk)}.expo-n.full{background:rgba(255,180,61,.18);color:var(--gold)}
.bank-hero{text-align:center;padding:22px 14px 16px;border-radius:18px;margin-bottom:8px;background:radial-gradient(400px 160px at 50% 0%,rgba(61,220,132,.10),transparent 70%),var(--grad-card-hi);border:1px solid var(--hair);box-shadow:var(--sh-md)}
.bank-k{font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute)}.bank-v{font-family:'Archivo';font-weight:900;font-size:46px;line-height:1.1;margin:4px 0}.bank-s{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--mute)}
.plan-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--rule)}.plan-st{font-family:'Archivo';font-weight:900;font-size:16px;color:var(--win);white-space:nowrap}
.hist-row{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)}
.lg-card .lg-head{display:flex;justify-content:space-between;align-items:baseline}.lg-head h3{margin:0}
.lg-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--rule)}.lg-rank{width:26px;text-align:center;font-size:17px}.lg-who{flex:1;min-width:0}.lg-roll{text-align:right}.lg-roll b{font-family:'Archivo';font-size:17px}.lg-sub{font-size:9.5px;color:var(--mute)}
.ch-card .ch-top{display:flex;justify-content:space-between;align-items:baseline}.ch-nums{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin:4px 0;font-size:13px}
.ch-bar{height:8px;border-radius:4px;background:var(--rule);overflow:hidden;margin:6px 0}.ch-bar>div{height:100%;border-radius:4px}
.ch-play{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--rule)}
.ch-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0}.ch-preset{text-align:left;background:var(--grad-card);border:1px solid var(--hair);border-radius:14px;padding:12px;color:var(--chalk);cursor:pointer}.ch-ico{font-size:22px}
.str-row{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--rule)}.str-slip{margin-top:8px;padding:10px;border-radius:12px;border:1px solid rgba(61,220,132,.4);background:rgba(61,220,132,.06);font-size:12px}
.ps-card .ps-row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.ps-step{display:flex;gap:6px;align-items:flex-start;padding:6px;border-radius:10px;background:rgba(255,255,255,.025);font-size:11px;line-height:1.3}
.ps-step .mono{font-size:9px;color:var(--mute)}.ps-n{flex:none;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;background:var(--rule);color:var(--mute)}
.ps-step.ok .ps-n{background:var(--win);color:#06120a}@media(max-width:560px){.ps-card .ps-row{grid-template-columns:1fr 1fr}}
.ps-step.half .ps-n{background:var(--gold);color:#000}.ps-step.half .mono{color:var(--gold)}.ps-card .deskStatus{font-size:12px!important;color:var(--gold)}   /* v2.82.4 · evaluated, waiting for your OK; the freeze's progress line readable */
.ps-card .bar{flex-wrap:wrap}.ps-card .bar button{flex:1 1 calc(50% - 6px);min-width:0}.ps-card .bar button.primary{flex-basis:100%}   /* v2.82.1 · seven buttons in one row ran off a phone screen: the main action gets its own row, the tools two by two */
.today-best .tb-row{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--rule)}.tb-n{font-family:'Archivo';font-weight:900;font-size:20px;color:var(--gold);width:20px;text-align:center}.tb-p{font-family:'Archivo';font-weight:900;font-size:18px}
.desk-modal{position:fixed;inset:0;z-index:1200;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.desk-sheet{width:100%;max-width:560px;max-height:min(90vh,calc(100dvh - var(--edge-top,0px) - 8px));overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--panel);border:1px solid var(--hair);border-radius:18px 18px 0 0;padding:16px 16px calc(16px + var(--edge-bot,env(safe-area-inset-bottom)));box-shadow:var(--sh-lg)}
.desk-sheet>h3{display:flex;align-items:center;min-height:42px;padding-right:54px}
.bc-opt{display:flex;gap:5px;align-items:center;font-size:10.5px;padding:5px 8px;border:1px solid var(--rule);border-radius:20px}.bc-opt.off{opacity:.4}
/* v2.36 · a checkbox is never a full-width input — the page-wide input{width:100%} rule stretched every checkbox and crushed its label into a sliver */
input[type=checkbox],input[type=radio]{width:18px;height:18px;min-width:18px;max-width:18px;flex:0 0 18px;margin:0;padding:0;border-radius:4px;accent-color:#F0A01E;vertical-align:middle}
label:has(>input[type=checkbox]),label:has(>input[type=radio]){line-height:1.35}
.pub-row{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;margin-top:6px;font-size:10.5px}.pub-row a{color:var(--cold);white-space:nowrap}
.ros-wrap{display:flex;gap:12px;flex-wrap:wrap}.ros-team{flex:1 1 160px;min-width:0}.ros-hd{font-size:11.5px;margin-bottom:2px}
.ros-grp{font-family:'IBM Plex Mono',monospace;font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin:8px 0 2px}
.ros-row{padding:4px 0;border-top:1px solid var(--rule);font-size:11.5px;line-height:1.35}.ros-row.out{opacity:.55}.ros-nm{overflow-wrap:anywhere}.ros-j{color:var(--mute);font-size:10px}.ros-pos{color:var(--mute);font-size:10px}
.ros-inj{font-size:9px;border:1px solid;border-radius:4px;padding:0 3px;white-space:nowrap}
.ros-st{display:flex;flex-wrap:wrap;gap:2px 10px;font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--chalk)}.ros-st i{font-style:normal;color:var(--mute)}.ros-gp{color:var(--mute)}
.ros-sw{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--win)}
`;
function deskBoot(){try{if(!document.getElementById('deskCss')){const st=document.createElement('style');st.id='deskCss';st.textContent=DESK_CSS;document.head.appendChild(st);}}catch(e){}
  /* Money → Bankroll */
  try{document.querySelectorAll('nav button').forEach(b=>{if(/tab\('money'/.test(b.getAttribute('onclick')||'')&&!/Bankroll/.test(b.textContent))b.childNodes.forEach(n=>{if(n.nodeType===3&&/Money/.test(n.textContent))n.textContent=n.textContent.replace('Money','Bankroll');});});}catch(e){}
  try{if(typeof BN_ICO!=='undefined')BN_ICO.money='💰';}catch(e){}
  /* the old missions: retired once (their XP is kept) — challenges are rebuilt */
  try{if(!get('d4.msRetired',null)){const A=msAll();let n=0;A.forEach(m=>{if(m.status==='active'){m.status='retired';m.retiredOn=today();n++;}});if(n)msSave(A);set('d4.msRetired',{d:today(),n});}}catch(e){}
  try{bankCfg();}catch(e){}}
if(typeof window!=='undefined'){deskOnReady(()=>{deskBoot();setTimeout(()=>{try{confBackfill();}catch(e){}},4000);});}
/* the autopilot learns the confidence meter right after grading */
try{if(typeof AP_STEPS!=='undefined'&&!AP_STEPS.some(s=>s[0]==='conf')){const i=AP_STEPS.findIndex(s=>s[0]==='voices');AP_STEPS.splice(i>=0?i+1:AP_STEPS.length,0,['conf','Confidence meter','Re-learns every character\'s confidence from its graded calls (time-ordered, calibrated per market) so 70% has to have actually hit 70%.',()=>genSlice(confRebuildG(true)).then(M=>{try{confBackfill();}catch(e){}PCI_C=null;PCI_B=null;return M.n;})]);}}catch(e){}
/* hidden frames never post to Telegram */
if(typeof tgAutoTick==='function'&&typeof BG_MODE!=='undefined'&&BG_MODE){tgAutoTick=async function(){return 0;};}
try{if(typeof SPORT_PAGE!=='undefined'&&!SPORT_PAGE.ncaab)SPORT_PAGE.ncaab='ncaab.html';}catch(e){}

/* ── 18 · CARD PARITY (v2.33) ──────────────────────────────────────────────────
   Every sport's card carries the same set: Coach · Trends · A–G · Alt Lines ·
   Proj. Box (with the players — season, last 5, last 10) · Props · Take/Fade ·
   Live/Final Box · My Bets · Analysis once it's final. Per-period projections
   match across sports: MLB innings ↔ hockey periods ↔ football and NBA quarters
   ↔ college halves. */
const PAR_KEYS={mlb:[['h','H'],['hr','HR'],['rbi','RBI'],['tb','TB'],['k','K (P)']],nfl:[['py','Pass'],['ry','Rush'],['rec','Rec'],['wy','Rec yds'],['td','TD']],
  nhl:[['g','G'],['a','A'],['pts','PTS'],['s','SOG']],nba:[['pts','PTS'],['reb','REB'],['ast','AST'],['fg3','3PM']]};
PAR_KEYS.ncaaf=PAR_KEYS.nfl;PAR_KEYS.ncaab=PAR_KEYS.nba;
const parEsc=s=>typeof txtEsc==='function'?txtEsc(s):String(s==null?'':s);
const parSgn=x=>x==null||!isFinite(+x)?'—':(+x>0?'+':'')+(+x);
function parLines(sp,g){try{return sportLinesFor(sp,g)||[];}catch(e){return[];}}
const parF=(L,m,sd)=>L.find(x=>(x.market===m||(m==='spread'&&(x.market==='runline'||x.market==='puckline'))||(m==='moneyline'&&x.market==='ml'))&&x.side===sd);
function parProj(s){if(!s)return null;const a=s.awayProj!=null?+s.awayProj:s.aR!=null?+s.aR:null,h=s.homeProj!=null?+s.homeProj:s.hR!=null?+s.hR:null;return a==null||h==null||!isFinite(a)||!isFinite(h)?null:{a,h};}
const parTable=(head,rows)=>`<div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table class="par-t"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
const parEV=(p,price)=>{const a=amerOk(price);if(p==null||a==null)return null;const d=a>0?a/100+1:100/(-a)+1;return(p*(d-1)-(1-p))*100;};
/* the players behind the projection: season average · last 5 (green hot / red cold) · last 10 */
function parPlayersHtml(sp,g){const K=PAR_KEYS[sp];if(!K||typeof pstTeam!=='function'||typeof pstForm!=='function')return'';
  const fmt=v=>v==null||!isFinite(v)?'—':v.toFixed(v<10?1:0);
  const side=ab=>{const P=pstTeam(sp,ab,sp==='nfl'||sp==='ncaaf'?6:8);if(!P.length)return`<div class="sub" style="font-size:10px;margin:4px 0">${parEsc(ab)}: no player logs yet — they fill in as box scores arrive.</div>`;
    const rows=P.map(x=>{const cells=K.map(([k])=>{const S=x.s[k];if(!S||!S.gp)return'<span style="color:var(--mute)">—</span>';const J=pstProj(sp,x.name,k);const mu=J?J.mu:S.sum/S.gp;const f5=pstForm(sp,x.name,k,5);
        const col=f5?(f5.avg>=mu*1.15&&f5.avg-mu>=0.3?'var(--win)':f5.avg<=mu*0.8&&mu-f5.avg>=0.3?'var(--rust)':'var(--mute)'):'';
        return`${fmt(mu)}${f5?`<span style="color:${col}"> · ${fmt(f5.avg)}</span>`:''}`;});
      const hk=K.find(([k])=>x.s[k]&&x.s[k].gp&&x.s[k].sum);const f10=hk?pstForm(sp,x.name,hk[0],10):null;
      return[`${parEsc(x.name)} <span style="color:var(--mute)">${x.n}G</span>`,...cells,f10?`${fmt(f10.avg)} <span style="color:var(--mute)">${hk[1]}</span>`:'—'];});
    return parTable([parEsc(ab),...K.map(k=>k[1]),'L10'],rows);};
  return`<div class="mktlab" style="margin-top:10px">Players — season avg · last 5 (green = hot, red = cold) · last 10</div>`+side(g.away.abbr)+side(g.home.abbr);}
/* A–G for any sport: A my line · B outside range · C vs the market · D my picks · E props · F props vs the market · G confidence */
function parAG(sp,g,s){const A=g.away.abbr,H=g.home.abbr,game=A+'@'+H;const P=parProj(s);if(!P)return'<div class="sub">No projection yet.</div>';const L=parLines(sp,g);const f=(m,sd)=>parF(L,m,sd);
  const pc=x=>Math.round(x*100)+'%';const dg=sp==='mlb'||sp==='nhl'?2:1;const unit=sp==='mlb'?'runs':sp==='nhl'?'goals':'pts';
  let J=null;try{J=brainJudge(g,s,sp);}catch(e){}let pred=null;try{pred=predFor(sp,game);}catch(e){}
  const out=[];const hw=s.hw!=null?s.hw:null;
  out.push(`<b>A) My line:</b> ${A} ${P.a.toFixed(dg)} – ${P.h.toFixed(dg)} ${H} · margin ${H} ${parSgn(+(P.h-P.a).toFixed(1))} · total ${(P.a+P.h).toFixed(dg)} ${unit}${hw!=null?` · ${H} ${pc(hw)} to win`:''}`);
  const rng=[['Model',P.a,P.h]];if(J)rng.push(['Judge',J.a,J.h]);if(pred)rng.push(['Prediction',+pred.a,+pred.h]);
  out.push(`<b>B) Outside range:</b> ${rng.map(([n,a,h])=>`${n} ${(+a).toFixed(dg)}–${(+h).toFixed(dg)}`).join(' · ')}${rng.length>1?` → ${H} margin ${Math.min(...rng.map(x=>x[2]-x[1])).toFixed(1)} to ${Math.max(...rng.map(x=>x[2]-x[1])).toFixed(1)}`:''}`);
  const cand=[],cm=[];const imp0=pr=>{const a=amerOk(pr);return a==null?null:(a>0?100/(a+100):-a/(-a+100));};
  const mA=f('moneyline','away'),mH=f('moneyline','home');if(mA&&mH&&hw!=null){cand.push({lab:`${A} ML`,p:1-hw,price:mA.price},{lab:`${H} ML`,p:hw,price:mH.price});const ka=imp0(mA.price),kh=imp0(mH.price);if(ka&&kh)cm.push(`moneyline: book ${H} ${pc(kh/(ka+kh))} vs my ${pc(hw)}`);}
  const sA=f('spread','away'),sH=f('spread','home');if(sA&&sH&&typeof s.homeCover==='function'){const ph=s.homeCover(+sH.line),pa=s.awayCover(+sA.line);cand.push({lab:`${A} ${parSgn(sA.line)}`,p:pa,price:sA.price},{lab:`${H} ${parSgn(sH.line)}`,p:ph,price:sH.price});
    cm.push(`spread ${H} ${parSgn(sH.line)}: I have ${H} covering ${pc(ph)} (book ${pc(imp0(sH.price)||0.5)})`);}
  const oV=f('total','over'),uN=f('total','under');if(oV&&uN&&typeof s.over==='function'){const po=s.over(+oV.line);cand.push({lab:`Over ${oV.line}`,p:po,price:oV.price},{lab:`Under ${uN.line}`,p:typeof s.under==='function'?s.under(+uN.line):1-po,price:uN.price});
    cm.push(`total ${oV.line} vs my ${(P.a+P.h).toFixed(dg)} → <b>${P.a+P.h>+oV.line?'Over':'Under'}</b> (${pc(Math.max(po,1-po))})`);}
  out.push(`<b>C) Vs the market:</b> ${cm.join(' · ')||'no book line yet'}`);
  const best=cand.map(x=>({...x,ev:parEV(x.p,x.price)})).filter(x=>x.ev!=null&&isFinite(x.ev)).sort((a,b)=>b.ev-a.ev).slice(0,2);
  out.push(`<b>D) My picks:</b> ${best.length?best.map(x=>`${parEsc(x.lab)} (${parSgn(amerOk(x.price))}) ${pc(x.p)} · ${x.ev>=0?'+':''}${x.ev.toFixed(1)}% EV`).join(' · '):'no line to price'}`);
  let pr=[];try{pr=propLikely(sp,60).filter(x=>x.team===A||x.team===H).slice(0,4);}catch(e){}
  out.push(`<b>E) Props:</b> ${pr.length?pr.map(x=>{let f5=null;try{f5=pstForm(sp,x.player,x.k,5);}catch(e){}return`${parEsc(x.player)} ${x.thr}+ ${x.k} ${pc(x.p)}${f5?` (L5 ${f5.avg.toFixed(1)})`:''}`;}).join(' · '):'no player logs yet'}`);
  let pb=[];try{pb=propBoard(sp,game).slice(0,3);}catch(e){}
  out.push(`<b>F) Props vs the market:</b> ${pb.length?pb.map(x=>`${parEsc(x.player)} ${x.thr} ${parEsc(x.stat)} → model ${pc(x.pOver>=0.5?x.pOver:1-x.pOver)} ${x.pOver>=0.5?'over':'under'}`).join(' · '):'no prop lines uploaded'}`);
  let cf=null,who=[];try{pickConfIdx().forEach((o,k)=>{if(k.startsWith(sp+'|'+game+'|')&&o.n&&(cf==null||o.cf>cf)){cf=o.cf;who=o.who;}});}catch(e){}
  out.push(`<b>G) Confidence:</b> ${g.pre||g.preseason?'preseason — tracked for learning, never official':cf!=null?`<span style="color:var(--win)">${pc(cf)} — official</span> (${who.map(v=>parEsc(String(charName(v)).replace(/^The /,''))).join(', ')})`:'nothing on this game clears the '+floorPct()+'% rule'}`);
  return`<div class="sub" style="line-height:1.75">${out.join('<br>')}</div>`;}
/* after the final: what the model, the book and the characters said — and what happened */
function parPostGame(sp,g,s,opt){opt=opt||{};const A=g.away.abbr,H=g.home.abbr,game=A+'@'+H;const a=+g.awayScore,h=+g.homeScore;if(!isFinite(a)||!isFinite(h)||g.awayScore==null||g.awayScore==='')return'<div class="empty">No final score yet.</div>';
  const P=parProj(s);const L=parLines(sp,g);const f=(m,sd)=>parF(L,m,sd);const dg=sp==='mlb'||sp==='nhl'?1:0;const row=(lab,ok,det)=>`<div class="par-row"><div><div class="g">${lab}</div><div class="p">${det||''}</div></div><div class="r" style="color:${ok===true?'var(--win)':ok===false?'var(--rust)':'var(--mute)'}">${ok===true?'✓ HIT':ok===false?'✗ MISS':'—'}</div></div>`;
  const out=[];const W=h>a?H:a>h?A:null;
  if(P){const mw=P.h>=P.a?H:A;out.push(row(`Model winner: ${mw}`,W?mw===W:null,`model ${P.a.toFixed(dg)}–${P.h.toFixed(dg)} · actual ${a}–${h} · margin off by ${Math.abs((P.h-P.a)-(h-a)).toFixed(1)}`));
    out.push(row(`Model total: ${(P.a+P.h).toFixed(dg)}`,null,`actual ${a+h} · off by ${Math.abs(P.a+P.h-(a+h)).toFixed(1)}`));}
  const mH=f('moneyline','home'),mA=f('moneyline','away');if(mH&&mA){const fav=amerOk(mH.price)<amerOk(mA.price)?H:A;out.push(row(`Book favorite: ${fav} (${parSgn(amerOk(fav===H?mH.price:mA.price))})`,W?fav===W:null,''));}
  const sH=f('spread','home');if(sH&&sH.line!=null){const m=(h-a)+(+sH.line);out.push(row(`Spread: ${H} ${parSgn(sH.line)}`,m===0?null:m>0,m===0?'push':`${m>0?H:A} covered by ${Math.abs(m).toFixed(1)}`));}
  const oV=f('total','over');if(oV&&oV.line!=null){const t=a+h;out.push(row(`Total ${oV.line}`,null,t===+oV.line?'push':`went ${t>+oV.line?'OVER':'UNDER'} (${t})`+(P?` · model said ${P.a+P.h>+oV.line?'Over':'Under'} — ${(P.a+P.h>+oV.line)===(t>+oV.line)?'right':'wrong'}`:'')));}
  /* every character's call on this game, graded */
  let V=[];try{const d=String(g.__date||tdDay(g.start||g.date||g.gameDate||'')||today()).slice(0,10);V=(roGet(VOICES_KEY,[],30e3)||[]).filter(x=>x.sp===sp&&x.game===game&&String(x.date).slice(0,10)===d&&CHARS[x.voice]);}catch(e){}
  const vc=V.length?`<div class="mktlab" style="margin-top:8px">The characters on this game</div>`+V.sort((x,y)=>(isOfficial(y)?1:0)-(isOfficial(x)?1:0)).map(x=>{const res=x.graded?(x.push?'push':x.hit?'✓':'✗'):'…';
      return`<div class="mono" style="font-size:10.5px;padding:2px 0;color:${x.graded&&!x.push?(x.hit?'var(--win)':'var(--rust)'):'var(--mute)'}">${res} ${parEsc(String(charName(x.voice)).replace(/^The /,''))}: ${parEsc(charPickText(x))}${isOfficial(x)?' <span style="color:var(--gold)">· official '+confPct(confOf(x))+'</span>':''}</div>`;}).join(''):'';
  if(opt.charsOnly)return vc;
  return`<div class="par-post"><div class="mktlab">Post-game breakdown</div>${out.join('')}${vc}</div>`;}
/* MLB's projected box: runs by inning (↔ periods / quarters / halves elsewhere), F5, hits, the players */
const MLB_INN=[0.12,0.10875,0.10875,0.10875,0.10875,0.11125,0.11125,0.11125,0.11125];
function mlbProjBoxHtml(g,s){const P=parProj(s);if(!P)return'<div class="empty">No projection yet — it needs both lineups.</div>';const A=g.away.abbr,H=g.home.abbr;
  let J=null;try{J=brainJudge(g,s,'mlb');}catch(e){}const hits=J&&J.box&&J.box.away?[J.box.away.hits,J.box.home.hits]:[null,null];
  const row=(ab,r,hh)=>[`<b>${parEsc(ab)}</b>`,...MLB_INN.map(f=>(r*f).toFixed(2)),`<b>${(r*0.555).toFixed(1)}</b>`,`<b>${r.toFixed(1)}</b>`,hh!=null?hh:'—'];
  return`<div class="sub">Projected runs by inning — the 1st inning runs a little hot (top of the order), F5 = innings 1–5.${J?` Judge ${A} ${J.final[0]}–${J.final[1]} ${H}.`:''}</div>`+
    parTable(['',1,2,3,4,5,6,7,8,9,'F5','R','H≈'],[row(A,P.a,hits[0]),row(H,P.h,hits[1])])+parPlayersHtml('mlb',g);}
/* the shared table look */
/* ── §20 · ROSTERS — every sport, one panel (v2.36) ─────────────────────────────────────────
   Straight from ESPN's team roster (the one team endpoint a phone can read): who's on it, who's hurt, each player's
   key numbers (projection · last 5) and the line our model gives him 70%+ on. Opening it loads the top players'
   game logs in the background and redraws when they land. */
const ROS_KEYS={nba:['pts','reb','ast','fg3'],ncaab:['pts','reb','ast','fg3'],nhl:['g','a','s'],mlb:['h','tb','hr','k'],nfl:['py','ry','rec','wy','td'],ncaaf:['py','ry','rec','wy','td']};
const ROS_LAB={pts:'PTS',reb:'REB',ast:'AST',fg3:'3PM',g:'G',a:'A',s:'SOG',h:'H',tb:'TB',hr:'HR',k:'K',py:'Pass',ry:'Rush',rec:'Rec',wy:'RecYd',td:'TD'};
const ROS_GRP={nfl:p=>p==='QB'?'Quarterbacks':/^(RB|FB)$/.test(p)?'Running backs':p==='WR'?'Receivers':p==='TE'?'Tight ends':'Kickers',
  nhl:p=>p==='D'?'Defense':p==='G'?'Goalies':'Forwards',mlb:p=>/P$/.test(p)?'Pitchers':'Hitters',nba:p=>/C/.test(p)?'Bigs':/F/.test(p)?'Forwards':'Guards'};
ROS_GRP.ncaaf=ROS_GRP.nfl;ROS_GRP.ncaab=ROS_GRP.nba;
const rosEsc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function rosInjChip(s){if(!s)return'';const c=rsOut(s)?'var(--rust)':/question|day|probable/i.test(s)?'var(--gold)':'var(--mute)';return` <span class="mono ros-inj" style="color:${c};border-color:${c}">${rosEsc(s)}</span>`;}
/* his best 70%+ line in the model (the Sim read) — the same ladder the characters call from */
function rosSweet(sp,name){try{const L=(typeof LIKELY_LADDER!=='undefined'&&LIKELY_LADDER[sp])||{};let out=null;
    Object.entries(L).forEach(([k,ths])=>{let b=null;ths.forEach(t=>{const r=pstProb(sp,name,k,t,'over');if(r&&r.proj.n>=5&&r.p>=0.70)b={k,t,p:r.p};});if(b&&(!out||b.p>out.p))out=b;});return out;}catch(e){return null;}}
function rosRow(sp,a){const K=ROS_KEYS[sp]||[];const pit=sp==='mlb'&&/P$/.test(a.pos);const keys=sp==='mlb'?(pit?['k','ha','er']:['h','tb','hr']):K;
  const cells=keys.map(k=>{const J=pstProj(sp,a.name,k);if(!J||!J.n||(!J.mean&&!J.ema))return'';const f=pstForm(sp,a.name,k,5);const d=v=>v.toFixed(v<10?1:0);
    return`<span>${(ROS_LAB[k]||k.toUpperCase())} <b>${d(J.mu)}</b>${f?`<i> L5 ${d(f.avg)}</i>`:''}</span>`;}).filter(Boolean);
  const sw=rsOut(a.inj)?null:rosSweet(sp,a.name);const n=(()=>{try{const P=pstDb(sp).p[pstId(a.name)];return P?P.n||0:0;}catch(e){return 0;}})();
  return`<div class="ros-row${rsOut(a.inj)?' out':''}"><div class="ros-nm">${a.jer?`<span class="ros-j">#${rosEsc(a.jer)}</span> `:''}<b>${rosEsc(a.name)}</b> <span class="ros-pos">${rosEsc(a.pos)}</span>${rosInjChip(a.inj)}</div>
    ${cells.length?`<div class="ros-st">${cells.join('')}<span class="ros-gp">${n}G</span></div>`:''}${sw?`<div class="ros-sw">🎯 ${sw.t}+ ${rosEsc(ROS_LAB[sw.k]||sw.k)} · <b>${Math.round(sw.p*100)}%</b></div>`:''}</div>`;}
async function rosterPanelHtml(sp,g){const side=async t=>{let R=[];try{R=await rsRoster(sp,t.abbr,t.tid||null);}catch(e){}
    if(!R.length)return`<div class="ros-team"><div class="sub"><b>${rosEsc(t.abbr)}</b> · roster unavailable right now — try again in a minute</div></div>`;
    const grp=ROS_GRP[sp]||(()=>'Roster');const pri=rsPriority(sp,R);const seen=new Set(pri.map(a=>a.id));const order=pri.concat(R.filter(a=>!seen.has(a.id)));const G={};
    order.forEach(a=>{(G[grp(a.pos)]=G[grp(a.pos)]||[]).push(a);});const outN=R.filter(a=>rsOut(a.inj)).length;
    return`<div class="ros-team"><div class="ros-hd"><b>${rosEsc(t.abbr)}</b> · ${R.length} players${outN?` · <span style="color:var(--rust)">${outN} out</span>`:''}</div>
      ${Object.entries(G).map(([k,arr])=>`<div class="ros-grp">${rosEsc(k)}</div>${arr.slice(0,sp==='nfl'||sp==='ncaaf'?7:16).map(a=>rosRow(sp,a)).join('')}`).join('')}</div>`;};
  const [a,h]=await Promise.all([side(g.away),side(g.home)]);return`<div class="ros-wrap">${a}${h}</div>`;}
/* the panel: draw now, load the top players' logs, redraw once they're in */
let ROS_SEQ=0;
async function rosterPanel(sp,g){const id='ros'+(++ROS_SEQ);const html=await rosterPanelHtml(sp,g);
  setTimeout(async()=>{let n=0;try{RS_EXTRA=Math.min(240,(RS_EXTRA||0)+40);n=(await rsLoadTeam(sp,g.away.abbr,8,g.away.tid||null))+(await rsLoadTeam(sp,g.home.abbr,8,g.home.tid||null));}catch(e){}
    const el=document.getElementById(id);if(!el)return;try{if(n>0)el.innerHTML=await rosterPanelHtml(sp,g);}catch(e){}
    const st=document.getElementById(id+'s');if(st)st.textContent=n>0?`Updated — ${n} games of history just loaded.`:'Numbers are current (each player refreshes once a day).';},30);
  return`<div id="${id}">${html}</div><div class="sub mono" id="${id}s" style="font-size:9.5px;margin-top:6px">Loading each starter's game log…</div>`;}

try{if(typeof document!=='undefined'&&!document.getElementById('parCss')){const st=document.createElement('style');st.id='parCss';
  st.textContent=`.par-t{width:100%;border-collapse:collapse;font-family:'IBM Plex Mono',monospace;font-size:10px;margin:4px 0}.par-t th{text-align:left;color:var(--mute);padding:3px 4px;border-bottom:1px solid var(--rule);white-space:nowrap;font-weight:600}
.par-t td{padding:3px 4px;border-bottom:1px solid var(--rule);white-space:nowrap}.par-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--rule)}
.par-row .g{font-weight:700;font-size:12.5px}.par-row .p{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--mute)}.par-row .r{font-weight:800;font-size:11px;white-space:nowrap}`;
  (document.head||document.documentElement).appendChild(st);}}catch(e){}
function parVerdictHtml(sp,g,s){let v=null;try{v=takeFadeVerdict(g,s,sp)}catch(e){}if(!v)return'<div class="sub">No take/fade read yet.</div>';
  return`<div class="sub"><b>${parEsc(v.verdict)}</b>${!(v.reasons||[]).length?' — no strong take or fade signals on this game.':''}</div>`+(v.reasons||[]).map(x=>`<div class="sub">• ${parEsc(typeof x==='string'?x:(x.text||''))}</div>`).join('');}

/* ── 19 · GAMECAST FOR BASKETBALL + HOCKEY (v2.33) ─────────────────────────────
   Football has the field and baseball the diamond; basketball now gets the court
   and hockey the rink — with the current run, the momentum of the last ten
   scores, the score by period, and shots on goal in hockey. Everything is read
   from ESPN's play-by-play scores, so it never guesses. */
function gcScoring(j,T){const P=((j&&j.plays)||[]).filter(p=>p&&p.awayScore!=null&&p.homeScore!=null);const out=[];let pa=0,ph=0;
  P.forEach(p=>{const a=+p.awayScore,h=+p.homeScore;if(!isFinite(a)||!isFinite(h))return;if(a>pa||h>ph){const side=a-pa>=h-ph?'away':'home';const pts=side==='away'?a-pa:h-ph;
      out.push({side,pts,a,h,text:p.text||'',per:(p.period||{}).number||0,clk:(p.clock||{}).displayValue||''});}pa=Math.max(pa,a);ph=Math.max(ph,h);});
  return out;}
function gcRun(S){if(!S.length)return null;const last=S[S.length-1].side;let pts=0,n=0;for(let i=S.length-1;i>=0;i--){if(S[i].side!==last)break;pts+=S[i].pts;n++;}return{side:last,pts,n};}
function gcCourtSvg(a,h,run,sp){const W=940,H=500;const col=c=>c||'#445';const side=(left)=>{const x0=left?0:W,s=left?1:-1,bx=x0+s*52.5;
    return`<rect x="${left?0:W-190}" y="170" width="190" height="160" fill="${col(left?a.color:h.color)}" opacity=".55"/>
    <circle cx="${x0+s*190}" cy="250" r="60" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M${x0},30 L${x0+s*140},30 A237.5,237.5 0 0,${left?1:0} ${x0+s*140},470 L${x0},470" fill="none" stroke="#fff" stroke-width="4"/>
    <line x1="${x0+s*40}" y1="220" x2="${x0+s*40}" y2="280" stroke="#fff" stroke-width="6"/><circle cx="${bx}" cy="250" r="9" fill="none" stroke="#ff7a1a" stroke-width="4"/>
    <text x="${x0+s*120}" y="150" font-size="36" font-weight="900" fill="#fff" stroke="rgba(0,0,0,.45)" stroke-width="7" paint-order="stroke" text-anchor="middle" font-family="Archivo,Inter,sans-serif">${parEsc(left?a.abbr:h.abbr)}</text>`;};
  const banner=run&&run.pts>=6?`<g><rect x="${run.side==='away'?80:530}" y="360" width="330" height="80" rx="16" fill="${col(run.side==='away'?a.color:h.color)}" stroke="#fff" stroke-width="3" opacity=".95"/>
    <text x="${run.side==='away'?245:695}" y="412" font-size="36" font-weight="900" fill="#fff" text-anchor="middle" font-family="Archivo,Inter,sans-serif">${parEsc(run.side==='away'?a.abbr:h.abbr)} ${run.pts}-0 RUN</text></g>`:'';
  return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block;border-radius:10px;border:2px solid #8a5a2b" role="img" aria-label="court">
    <defs><linearGradient id="gcWood" x1="0" x2="1"><stop offset="0" stop-color="#d4a26a"/><stop offset=".5" stop-color="#c9935a"/><stop offset="1" stop-color="#d4a26a"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#gcWood)"/>${Array.from({length:12},(_,i)=>`<line x1="0" y1="${i*42}" x2="${W}" y2="${i*42}" stroke="rgba(120,70,30,.18)" stroke-width="2"/>`).join('')}
    <rect x="3" y="3" width="${W-6}" height="${H-6}" fill="none" stroke="#fff" stroke-width="5"/><line x1="470" y1="0" x2="470" y2="${H}" stroke="#fff" stroke-width="4"/><circle cx="470" cy="250" r="60" fill="none" stroke="#fff" stroke-width="4"/>
    ${side(true)}${side(false)}${banner}</svg>`;}
function gcRinkSvg(a,h,run){const W=1000,H=425;const col=c=>c||'#445';
  const circ=(x,y)=>`<circle cx="${x}" cy="${y}" r="70" fill="none" stroke="#d33" stroke-width="4"/><circle cx="${x}" cy="${y}" r="6" fill="#d33"/>`;
  const end=(left)=>{const gx=left?60:W-60;return`<line x1="${gx}" y1="40" x2="${gx}" y2="${H-40}" stroke="#d33" stroke-width="4"/><path d="M${gx},180 A45,45 0 0,${left?1:0} ${gx},245" fill="rgba(80,150,230,.35)" stroke="#d33" stroke-width="3"/>
    <rect x="${left?gx-22:gx}" y="192" width="22" height="41" fill="none" stroke="#333" stroke-width="3"/>
    <text x="${left?150:W-150}" y="222" font-size="34" font-weight="900" fill="${col(left?a.color:h.color)}" opacity=".85" text-anchor="middle" dominant-baseline="central" font-family="Archivo,Inter,sans-serif">${parEsc(left?a.abbr:h.abbr)}</text>`;};
  const banner=run&&run.n>=2?`<g><rect x="${run.side==='away'?60:520}" y="20" width="420" height="70" rx="14" fill="${col(run.side==='away'?a.color:h.color)}" opacity=".92"/>
    <text x="${run.side==='away'?270:730}" y="64" font-size="30" font-weight="900" fill="#fff" text-anchor="middle" font-family="Archivo,Inter,sans-serif">${parEsc(run.side==='away'?a.abbr:h.abbr)} · ${run.n} UNANSWERED</text></g>`:'';
  return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block" role="img" aria-label="rink">
    <rect x="4" y="4" width="${W-8}" height="${H-8}" rx="150" fill="#eef5fa" stroke="#9fb3c4" stroke-width="8"/>
    <line x1="500" y1="10" x2="500" y2="${H-10}" stroke="#d33" stroke-width="8"/><line x1="335" y1="10" x2="335" y2="${H-10}" stroke="#2b5fd9" stroke-width="12"/><line x1="665" y1="10" x2="665" y2="${H-10}" stroke="#2b5fd9" stroke-width="12"/>
    <circle cx="500" cy="212" r="70" fill="none" stroke="#2b5fd9" stroke-width="4"/><circle cx="500" cy="212" r="7" fill="#2b5fd9"/>
    ${circ(190,105)}${circ(190,320)}${circ(810,105)}${circ(810,320)}${end(true)}${end(false)}${banner}</svg>`;}
function gcPulse(sp,j,T,G){const a=T.away||{},h=T.home||{};const S=gcScoring(j,T);const run=gcRun(S);const hockey=sp==='nhl';
  const surf=hockey?gcRinkSvg(a,h,run):gcCourtSvg(a,h,run,sp);
  /* the last ten scores, oldest → newest */
  const last=S.slice(-10);const mom=last.length?`<div style="display:flex;gap:3px;align-items:flex-end;height:${hockey?18:34}px;margin:6px 0 2px">${last.map(x=>`<div title="${parEsc(x.text)}" style="flex:1;height:${hockey?100:Math.min(100,34*x.pts)}%;min-height:6px;border-radius:3px;border:1px solid rgba(255,255,255,.28);box-sizing:border-box;background:${(x.side==='away'?a.color:h.color)||'var(--gold)'}"></div>`).join('')}</div>
    <div class="mono" style="display:flex;justify-content:space-between;font-size:9.5px;color:var(--mute)"><span>last ${last.length} ${hockey?'goals':'scores'} →</span><span>${run?`${parEsc(run.side==='away'?a.abbr:h.abbr)} ${hockey?(run.n+' straight'):(run.pts+'-0 run')}`:''}</span></div>`:'';
  /* score by period */
  const c=(((j||{}).header||{}).competitions||[])[0]||{};const cs=c.competitors||[];const A=cs.find(x=>x.homeAway==='away')||{},Hh=cs.find(x=>x.homeAway==='home')||{};
  const la=(A.linescores||[]).map(x=>x.displayValue!=null?x.displayValue:x.value),lh=(Hh.linescores||[]).map(x=>x.displayValue!=null?x.displayValue:x.value);const np=Math.max(la.length,lh.length);
  const lab=i=>hockey?(i<3?'P'+(i+1):i===3?'OT':'SO'):sp==='ncaab'?(i<2?(i?'2H':'1H'):'OT'):(i<4?'Q'+(i+1):'OT'+(i>4?i-3:''));
  const per=np?parTable(['',...Array.from({length:np},(_,i)=>lab(i)),'T'],[[parEsc(a.abbr),...la,`<b>${parEsc(a.score)}</b>`],[parEsc(h.abbr),...lh,`<b>${parEsc(h.score)}</b>`]]):'';
  /* hockey: shots on goal from the box */
  let sog='';if(hockey){try{const bt=((j.boxscore||{}).teams)||[];const v=t=>{const s=(t.statistics||[]).find(x=>/^(shotsTotal|shots)$/i.test(x.name||'')||/^(SOG|S)$/i.test(x.abbreviation||x.label||''));return s?(s.displayValue||s.value):null;};
      const sa=bt.find(t=>String((t.team||{}).id)===a.id),sh=bt.find(t=>String((t.team||{}).id)===h.id);if(sa&&sh&&v(sa)!=null)sog=`<div class="mono" style="font-size:11px;margin-top:4px">Shots on goal · <b>${parEsc(a.abbr)} ${parEsc(v(sa))}</b> – <b>${parEsc(v(sh))} ${parEsc(h.abbr)}</b></div>`;}catch(e){}}
  const lp=S.length?S[S.length-1]:null;const lpH=lp&&G.state==='in'?`<div style="font-size:12px;padding:6px 8px;border-left:3px solid ${(lp.side==='away'?a.color:h.color)||'var(--gold)'};margin:6px 0;background:rgba(255,255,255,.03)">${hockey?'🚨 ':'🏀 '}${parEsc(lp.text)}${lp.clk?` <span class="mono" style="color:var(--mute);font-size:10px">${hockey?'P':sp==='ncaab'?'H':'Q'}${lp.per} · ${parEsc(lp.clk)}</span>`:''}</div>`:'';
  return`<div class="gcpulse" style="margin:8px 0">${surf}${mom}${lpH}${sog}${per}</div>`;}
/* one row per pick on Today, every character that backs it inside its proven lane listed together */
function strengthGroups(plays){const M=new Map();(plays||[]).forEach(o=>{const c=o.c;const k=c.sp+'|'+c.game+'|'+c.market+'|'+c.side;let g=M.get(k);if(!g){g={k,c,cf:o.cf,who:[]};M.set(k,g);}
    g.who.push(o);if(o.cf>g.cf){g.cf=o.cf;g.c=c;}});return[...M.values()].sort((a,b)=>b.cf*b.who.length-a.cf*a.who.length||b.cf-a.cf);}
function strengthGroupRow(g){const c=g.c;const pick=charPickText(c);const inSlip=SLIP.some(x=>x.game===c.game&&x.pick===pick);let ex=0;try{ex=deskExposure({sp:c.sp,game:c.game,m:c.market,sd:c.side});}catch(e){}
  const who=g.who.map(o=>{const C=CHARS[o.c.voice]||{};return`<b style="color:${C.color}">${txtEsc(charName(o.c.voice).replace(/^The /,''))}</b> <b style="color:${recColor(o.lane.p,o.lane.n)}">${o.lane.w}-${o.lane.l}</b>`;}).join(' · ');
  return`<div class="str-row"><div style="flex:1;min-width:0"><b>${txtEsc(pick)}</b> <span class="mono" style="color:var(--gold);font-size:11px">${sgnP(c.price)}</span> <span class="cf-chip on" style="color:${recColor(g.cf,9)};border-color:${recColor(g.cf,9)}">${Math.round(g.cf*100)}%</span>
      <div class="mono" style="font-size:9.5px;color:var(--mute)">${(SP_LAB[c.sp]||'').split(' ')[0]} ${txtEsc(gameLabel(c.sp,c.game))}${gameWhenHtml(c.sp,c.game,c.start)} · ${who} on ${CONF_SP_LAB[c.sp]} ${({ml:'ML',spread:'ATS',total:'O/U'})[c.market]}${ex?` · on ${ex} ticket${ex===1?'':'s'}`:''}</div></div>
    <button class="${inSlip?'primary':''}" onclick="deskSlipAdd('${c.sp}','${esc(c.game)}','${esc(pick)}',${c.price!=null?+c.price:'null'},${(+g.cf).toFixed(3)},'${String(c.date).slice(0,10)}')">${inSlip?'✓ on slip':'＋ slip'}</button></div>`;}

/* ══ v2.41 · REOPEN A FROZEN DAY ════════════════════════════════════════════
   A day frozen on bad inputs (Saturday's CFB card priced off Thursday's lines,
   with a sim that rated Ohio State as Ohio) can be reopened from outside the
   phone: a d4.reopen {d, ts, why} arrives by sync, and the first page that sees
   it clears that day's frozen state — the freeze, the eval locks, the Best 3,
   the Today card's unstarted picks, the Banker, the plan and the character
   parlays — then re-runs the master evaluation on its own. Started games keep
   their picks. Each reopen runs once (by ts); a day that already went out on
   Telegram is never reopened. */
const REOPEN_KEY='d4.reopen',REOPEN_DONE='d4.reopendone';
function deskReopenCheck(){let R=null;try{R=get(REOPEN_KEY,null);}catch(e){}if(!R||!R.d||R.d!==today()||!R.ts)return false;
  const done=+(String(localStorage.getItem(REOPEN_DONE)||'0').replace(/"/g,''))||0;if(done>=+R.ts)return false;
  localStorage.setItem(REOPEN_DONE,String(R.ts));const d=R.d;
  try{const P=get('d4.tgposts',{})||{};if(P[d]&&(P[d].ids||[]).length)return false;}catch(e){}   /* already posted: never reopen */
  try{const F=get(FREEZE_KEY,null);if(F&&F.d===d)set(FREEZE_KEY,{d:null,ts:Date.now(),why:'reopened · '+(R.why||'')});}catch(e){}
  try{const L=get(EVAL_LOCK_KEY,{})||{};if(L.date===d)set(EVAL_LOCK_KEY,{});}catch(e){}
  try{const E=get(LS_EVAL,{})||{};if(E.date===d)set(LS_EVAL,{});}catch(e){}
  try{const S=get(BEST5_KEY,{})||{};if(S.d===d){if((S.top3||[]).length)set('d4.b3keep',{d,keys:S.top3.map(x=>x.sp+'|'+x.game+'|'+x.pick),early:S.top3.filter(x=>x.seat&&(x.seat.r==='open'||x.seat.r==='first'))});set(BEST5_KEY,{d,locked:false});}}catch(e){}   /* v2.85.2 · remember the card so a re-run keeps what still qualifies */
  /* v2.85.3 · each sport's board stays on Today's card until that sport is re-evaluated and replaces it — wiping them meant a sport
     that didn't come back in the re-run lost every pick ("picks that were on the Best 3 just vanished") */
  try{const T=get(TC_KEY,{})||{};if(T.d===d){delete T.frozen;set(TC_KEY,T);}}catch(e){}
  try{const B=get(BKDAY_KEY,{})||{};if(B.d===d)set(BKDAY_KEY,{});}catch(e){}
  try{const P=get(DESK_KEY,{})||{};if(P.d===d)set(DESK_KEY,{});}catch(e){}
  /* date-keyed stores merge by union across devices, so the day is overwritten with an
     unlocked marker rather than deleted (a deletion would come back from the other copy) */
  [CPAR_KEY,CPX_KEY].forEach(k=>{try{const M=get(k,{})||{};if(M[d]){M[d]={locked:false,reopened:+R.ts};set(k,M);}}catch(e){}});
  try{const L=get('d4.best5log',{})||{};if(L[d]){L[d]={picks:[],reopened:+R.ts};set('d4.best5log',L);}}catch(e){}
  try{DESK_MEM=null;CPAR_MEM=null;CPX_MEM=null;}catch(e){}
  return true;}
let DESK_REOPEN_RUN=false;
function deskReopenRun(){if(DESK_REOPEN_RUN||DESK_BG_EVAL||(typeof BG_MODE!=='undefined'&&BG_MODE))return false;
  /* v2.86.5 · never on a relay page or the page the relay comes home to, and never on top of a relay that is still walking */
  try{if(/[?&](evaldone|loaddone|chain)=1/.test(location.search||'')||evalChainNext())return false;}catch(e){}
  if(!deskReopenCheck())return false;DESK_REOPEN_RUN=true;
  try{deskToast('🔁 Today was reopened — re-running the master evaluation…',4000);}catch(e){}
  const t0=Date.now();const iv=setInterval(()=>{const sp=window.__PAGE_SPORT__||ACTIVE_SPORT;let ready=false;try{ready=(sportGames(sp)||[]).length>0;}catch(e){}
    if(!ready&&Date.now()-t0<45000)return;clearInterval(iv);try{const r=masterEvalAll();if(r&&r.catch)r.catch(e=>console.warn('reopen eval',e));}catch(e){console.warn('reopen eval',e);}},1500);
  return true;}
if(typeof window!=='undefined'&&!window.__NO_REOPEN__)setTimeout(()=>{try{deskReopenRun();}catch(e){}},2500);

/* ══ v2.57 · 🔓 UNFREEZE & RE-EVALUATE — the reopen above, from a button on the Best card. Clears today's
   freeze (eval locks, Best 3, unstarted Today picks, Banker, plan, character parlays) and re-runs the
   master evaluation across every sport. Started games keep their picks. A day already posted to VIP asks
   first: the new card goes out as a fresh post. */
function deskUnfreezeNow(){const d=today();let posted=false;try{const P=get('d4.tgposts',{})||{};posted=!!(P[d]&&(P[d].ids||[]).length);}catch(e){}
  if(!confirm('Unfreeze today and re-evaluate every sport for a new Best 3?\n\nGames already started keep their picks.'+(posted?'\n\n⚠️ Today\'s card already went to VIP — the new one will post as an update.':'')))return false;
  if(posted){try{const P=get('d4.tgposts',{})||{};P[d]={...P[d],ids:[],reopenedFrom:P[d].ids||[]};set('d4.tgposts',P);}catch(e){}}
  try{localStorage.removeItem(EVAL_CHAIN_KEY);}catch(e){}   /* v2.86.5 · a stale relay must not block the re-run */
  set(REOPEN_KEY,{d,ts:Date.now(),why:'manual unfreeze'});DESK_REOPEN_RUN=false;
  const ok=deskReopenRun();if(!ok){try{deskToast('Nothing to unfreeze for today.',3000);}catch(e){}}return ok;}
function deskUnfreezeBtn(){return`<button class="primary" style="width:100%;margin:8px 0 2px" onclick="deskUnfreezeNow()">🔓 Unfreeze &amp; re-evaluate every sport</button>`;}
if(typeof window!=='undefined'&&typeof renderBest==='function'&&!window.__UNFRZ__){window.__UNFRZ__=1;const _rbU=renderBest;
  renderBest=function(){const r=_rbU.apply(this,arguments);try{const el=document.getElementById('bestCard');if(el&&!el.querySelector('.unfrz')){const w=document.createElement('div');w.className='unfrz';w.innerHTML=deskUnfreezeBtn();el.appendChild(w);}if(el&&!el.querySelector('.halfc')){try{const hc=halfCardHtml();if(hc){const w2=document.createElement('div');w2.className='halfc';w2.innerHTML=hc;el.appendChild(w2);}}catch(e){}}}catch(e){}return r;};}

/* v2.58 · a prop says whose player it is and which game: "Jalen Hurts 200+ pass yds (PHI · PHI@NYG 3:25 PM)" */
function propWhere(c){if(!c)return'';let g=c.game||'';try{if(!g&&typeof cpxPropGame==='function')g=cpxPropGame(c.sp,c.team)||'';}catch(e){}
  let t='';try{const st=c.start||(typeof deskTeamStart==='function'?deskTeamStart(c.sp,c.team):'');if(st){const d=new Date(st);if(isFinite(d))t=d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'})+' CT';}}catch(e){}
  const bits=[c.team&&!c.player?c.team:'',g&&g!==c.team?g:'',t].filter(Boolean);   /* v3.5.33 · a player's team sits beside his name now (cpropLine) */return bits.length?` (${bits.join(' · ')})`:'';}

/* v2.59 · who of the PROVEN characters (their lane in this sport and bet type is proven) is on this leg, and who is on the other side */
function legStrength(l){const on=[],fade=[];if(!l||l.player||!l.game)return{on,fade};try{const V=roGet(VOICES_KEY,[],30e3)||[];const d=today();const m=l.m||l.market;
    let sd=l.sd||l.side;if(!sd){const ab=String(l.pick||'').split(' ')[0];const[a,h]=String(l.game).split('@');sd=/^over/i.test(l.pick)?'over':/^under/i.test(l.pick)?'under':ab===a?'away':ab===h?'home':null;}
    if(!m||!sd)return{on,fade};const opp={away:'home',home:'away',over:'under',under:'over'}[sd];const seen=new Set();
    V.forEach(c=>{if(!c||String(c.date).slice(0,10)!==d||c.game!==l.game||c.sp!==l.sp||(c.market!==m)||!CHARS[c.voice]||META_VOICES.has(c.voice)||seen.has(c.voice))return;
      const lk=laneKey(c.sp,c.market,c.side,c.price,c.line);if(!lk||laneStatus(lk,c.voice)!=='proven')return;seen.add(c.voice);
      const nm=charName(c.voice).replace(/^The /,'');if(c.side===sd)on.push(nm);else if(c.side===opp)fade.push(nm);});}catch(e){}return{on,fade};}
function subStrength(l){const S=legStrength(l);if(!S.on.length&&!S.fade.length)return'';return'\n    '+(S.on.length?'💪 '+S.on.join(', '):'💪 none')+(S.fade.length?' · 🚫 '+S.fade.join(', '):'');}

/* ══ v2.62 · ROADMAP CHALLENGES — a choose-your-path trail, not a flat stake ════════════════════════════
   $100 over 20 days means $5 a day is the most the day can risk. Every morning the roadmap works out what it
   takes from here: the profit still needed ÷ the days left, against the day's budget, gives the price the
   ticket has to pay. Behind the pace → it reaches for a longer ticket (2-, 3-, 4-teamer) with the same capped
   stake. Ahead of the pace (an early win) → it does NOT double down: it shrinks the stake and drops to the
   shortest ticket that still keeps it on pace. Each card shows the trail ("on pace", "ahead", "behind") and
   both branches — what tomorrow looks like if today wins, and if it loses — so you watch the game knowing
   exactly what's next. */
const CH2_ROADS=[
  {id:'road:trail',ico:'🗺️',name:'The Trail',pct:0.04,mult:3,days:20,desc:'3X in 20 days. Never more than 1/20th of the starting pot on a day.'},
  {id:'road:week',ico:'🧭',name:'Week Quest',pct:0.10,mult:2,days:7,desc:'Double in 7 days. A day risks at most 1/7th of the start.'},
  {id:'road:climb',ico:'⛰️',name:'The Summit',pct:0.05,mult:5,days:14,desc:'5X in 14 days. Small steps, longer tickets when it falls behind.'},
  {id:'road:heist',ico:'🦹',name:'The Heist',pct:0.02,mult:10,days:10,desc:'10X in 10 days. Starts on 2-teamers, goes to 4-teamers if it has to.'}];
const CH2_SHAPE_TXT=D=>D<=1.95?'a single favorite':D<=2.7?'a single or a 2-teamer':D<=4.2?'a 2-teamer':D<=7.5?'a 3-teamer':D<=13?'a 4-teamer':'a 5-leg longshot';
function ch2RoadDays(c){return Math.max(1,c.days-Math.floor((Date.parse(today())-Date.parse(c.startDate))/864e5));}
function ch2RoadPace(c,daysIn){return c.start*Math.pow(c.goal/c.start,Math.min(1,daysIn/c.days));}
/* what one day needs: the capped budget, the profit to find, the price that makes it in one win */
function ch2RoadNeed(c,pot,left){const cap=Math.min(pot,Math.max(1,+(c.start/c.days).toFixed(2)));   /* the day's budget never grows with a win — the win buys an easier path, not a bigger bet */
  const daysIn=c.days-left;const pace=ch2RoadPace(c,daysIn+1);const pn=ch2RoadPace(c,daysIn);const want=Math.max(0,Math.min(c.goal-pot,(c.goal-pot)/left*(pot<pn*0.92?1.25:pot>=pn*1.08?0.5:1)));   /* behind → reach; ahead → ask half as much */
  if(want<=0.01)return{cap:0,want:0,D:1,stake:0,pace};let stake=cap,D=1+want/stake;
  if(D<1.55){D=1.55;stake=Math.max(1,Math.min(cap,+(want/(D-1)).toFixed(2)));}   /* ahead: don't double down — a smaller stake on a short price */
  return{cap,want,D,stake:+stake.toFixed(2),pace};}
/* the candidates: official picks ranked by confidence, as singles and 2-4-teamers (one leg per game) */
function ch2RoadCands(){let L=[];try{L=[...(best5State().top3||[]),...subTop10()];}catch(e){}const seen=new Set();
  L=L.filter(x=>x&&x.price!=null&&!deskStarted(x)&&!seen.has(x.sp+x.game)&&seen.add(x.sp+x.game)).sort((a,b)=>(b.p||0)-(a.p||0)).slice(0,8);
  const leg=x=>({sp:x.sp,game:x.game,pick:x.pick,price:+x.price,gd:String(x.start||'').slice(0,10)||today(),p:x.p||0.5});
  const C=L.map(x=>({legs:[leg(x)],dec:americanToDecimal(+x.price),p:x.p||0.5}));
  for(let k=2;k<=Math.min(4,L.length);k++){const S=L.slice(0,k);C.push({legs:S.map(leg),dec:S.reduce((a,x)=>a*americanToDecimal(+x.price),1),p:S.reduce((a,x)=>a*(x.p||0.5),1)});}
  return C;}
function ch2RoadPick(C,D){const ok=C.filter(o=>o.dec>=D-0.05).sort((a,b)=>b.p-a.p);if(ok.length)return{o:ok[0],stretch:false};const top=[...C].sort((a,b)=>b.dec-a.dec)[0];return top?{o:top,stretch:true}:null;}
function ch2RoadPlays(c){const pot=Math.max(0,c.pot);const left=ch2RoadDays(c);const N=ch2RoadNeed(c,pot,left);if(!N.stake||pot<1)return[];
  const pk=ch2RoadPick(ch2RoadCands(),N.D);if(!pk)return[];const o=pk.o;const stake=Math.max(deskMinStake(o.dec),N.stake);if(stake>pot)return[];
  const sig=o.legs.map(l=>l.sp+':'+l.game+':'+l.pick).join('¦');const done=new Set(c.steps.filter(s=>s.d===today()).map(s=>s.sig));
  return[{label:o.legs.length>1?`${o.legs.length}-teamer`:o.legs[0].pick,legs:o.legs,dec:o.dec,p:o.p,stake:+stake.toFixed(2),sig,taken:done.has(sig),stretch:pk.stretch}];}
function ch2RoadHtml(c){const pot=Math.max(0,c.pot),left=ch2RoadDays(c),daysIn=c.days-left;const pace=ch2RoadPace(c,daysIn);
  const st=pot>=pace*1.08?['🟢 AHEAD of pace','var(--win)']:pot>=pace*0.92?['🟡 ON pace','var(--gold)']:['🔴 BEHIND pace','var(--rust)'];
  const N=ch2RoadNeed(c,pot,left);const play=(ch2RoadPlays(c)||[])[0];
  const branch=(p2,lab)=>{if(p2>=c.goal)return`<b>${lab}</b>: 🏁 <b>finish line</b> — ${deskMoney(p2)} clears the ${deskMoney(c.goal)} goal.`;if(p2<1||left<=1)return`<b>${lab}</b>: ${p2<1?'💀 busted':'⏱ out of days at '+deskMoney(p2)}.`;
    const N2=ch2RoadNeed(c,p2,left-1);return`<b>${lab}</b>: pot ${deskMoney(p2)} → tomorrow ${deskMoney(N2.stake)} on ${CH2_SHAPE_TXT(N2.D)} (≈${decimalToAmerican(N2.D)})${p2>=ch2RoadPace(c,daysIn+1)*1.08?' · ahead, so it eases off':p2<ch2RoadPace(c,daysIn+1)*0.92?' · behind, so it reaches':''}.`;};
  const tree=play?`<div class="mono" style="font-size:10px;line-height:1.5;margin-top:4px">✅ ${branch(pot+play.stake*(play.dec-1),'If today wins')}<br>❌ ${branch(pot-play.stake,'If today loses')}</div>`:'';
  return`<div style="margin:6px 0;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,.03)"><div class="mono" style="font-size:10.5px"><b style="color:${st[1]}">${st[0]}</b> · pace says ${deskMoney(pace)} by today · day ${daysIn+1} of ${c.days}</div>
    <div class="mono" style="font-size:10px;color:var(--mute)">Needs ${deskMoney(Math.max(0,c.goal-pot))} more in ${left} day${left===1?'':'s'} · today's budget ${deskMoney(N.cap)} → ${N.want>0?`a ticket around ${decimalToAmerican(N.D)} (${CH2_SHAPE_TXT(N.D)})`:'nothing — sit tight'}${play&&play.stretch?' · <span style="color:var(--rust)">stretch: the card has nothing that long, so it takes the longest it has</span>':''}</div>${tree}</div>`;}
/* the tickets riding on a challenge, live: score, clock and each leg's chance, without leaving the screen */
function ch2LiveHtml(c){const L=roGet(LS.locked,[],5e3)||[];return c.steps.filter(s=>!s.done).map(s=>{const t=L.find(x=>String(x.id)===String(s.tid));if(!t)return'';
    let lc='';try{lc=liveTicketHtml(t);}catch(e){}return`<div class="mktlab" style="margin-top:6px">📺 Live · ${txtEsc(s.label)} · ${deskMoney(s.stake)}</div>${lc}${(t.legs||[]).map(l=>{try{return legLiveCard(t,l);}catch(e){return'';}}).join('')}`;}).join('');}
let CH2_LIVE_T=null;
function ch2LiveLoop(){if(CH2_LIVE_T||typeof window==='undefined'||window.__NO_GRADELOOP__)return;CH2_LIVE_T=setInterval(async()=>{if(document.hidden)return;const act=ch2All().filter(c=>c.status==='active'&&c.steps.some(s=>!s.done));if(!act.length)return;
    const els=act.map(c=>[c,document.getElementById('ch2Live_'+c.id)]).filter(x=>x[1]);if(!els.length)return;try{await mgRefresh(false);}catch(e){}els.forEach(([c,el])=>{el.innerHTML=ch2LiveHtml(c);});},30000);}
if(typeof window!=='undefined')setTimeout(()=>{try{ch2LiveLoop();}catch(e){}},4000);
/* the roadmaps join the board (their own category) and start like any challenge */
if(!window.__CH2ROAD__){window.__CH2ROAD__=1;CH2_CATS.splice(1,0,['road','🗺️ Roadmaps']);const _lib=ch2Lib;
  ch2Lib=function(){const L=_lib();if(!L.some(x=>x.road))CH2_ROADS.forEach(R=>{const Z=ch2Size(R.pct,R.mult);L.push({...R,...Z,road:true,cat:'road',src:'road',frac:0,kind:'single'});});return L;};
  const _start=ch2Start;ch2Start=function(id,custom){_start(id,custom);const T=ch2Tpl(id);if(!T||!T.road)return;const A=ch2All();const c=A.filter(x=>x.preset===id&&x.status==='active').pop();if(c&&!c.road){c.road=true;ch2Save(A);deskRerender();}};}

/* ══ v2.68 · VIP CARD → PHOTOS ════════════════════════════════════════════════
   The VIP card drawn straight onto a canvas (no screenshot library — that one choked on long pages
   and on iPhone). 1080 px wide, Facebook-friendly portrait pages: ① Best + Top 10 ② the Banker and every
   character's parlay (split across pages when long) ③ props. Shares through the phone's share sheet
   (Save Image / Facebook / Messages); falls back to a viewer you can long-press to save. */
const VIPIMG={W:1080,PAD:56,MAXH:1920,bg0:'#070b14',bg1:'#111a2e',gold:'#f5c542',gold2:'#ffde7a',ink:'#f8fafc',mute:'#94a3b8',dim:'#475569',win:'#22c55e',line:'rgba(245,197,66,.22)'};
function vipImgFont(w,px){return`${w} ${px}px "Helvetica Neue",Helvetica,Arial,system-ui,sans-serif`;}
function vipImgWrap(ctx,text,maxW){const words=String(text||'').split(/\s+/);const out=[];let cur='';words.forEach(w=>{const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>maxW&&cur){out.push(cur);cur=w;}else cur=t;});if(cur)out.push(cur);return out.length?out:[''];}
/* v2.68.1 · the photo is drawn from the SAME text the VIP Telegram post sends (subTelegramText), so every line in the
   group — the intro note, the Best 3, Top 10, Banker, every character's parlay with its 💪/🚫 lines, the strong-suit and
   prop parlays, props of the day and the disclaimer — is on the picture. Each paragraph becomes a block. */
const vipStrip=t=>String(t||'').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"');
function vipImgBlocks(C){const txt=subTelegramText(C).join('\n\n');const paras=txt.split(/\n\n+/);const out=[];
  paras.forEach((P,pi)=>{const L=P.split('\n');
    if(pi===0){/* the header paragraph: title + record go in the page header; keep the italic rule note */
      L.forEach(l=>{if(/^<i>/.test(l))out.push({kind:'note',t:vipStrip(l)});});return;}
    if(/^<i>For entertainment/.test(L[0]))return;   /* the footer carries it */
    const first=L[0];const sec=/^<b>(⭐|🔟|🎭 EVERY|💪 STRONG|🎯 PROPS)/.test(first);
    if(sec){const m=first.match(/^<b>(.*?)<\/b>(.*)$/);out.push({kind:'section',t:vipStrip(m?m[1]:first),tag:vipStrip(m?m[2]:'').trim()});
      L.slice(1).forEach(l=>{if(/^<i>/.test(l))out.push({kind:'note',t:vipStrip(l)});else{const r=l.match(/^(\d+)\.\s*(?:<b>)?(.*?)(?:<\/b>)?\s+([+\-]\d+)?\s*·\s*(.*)$/);
        if(r){const parts=r[4].split(' · ');const pct=/%$/.test(parts[parts.length-1])?parts.pop():'';out.push({kind:'row',n:+r[1],pick:vipStrip(r[2]),price:r[3]||'',sub:vipStrip(parts.join(' · ')),pct,hero:/⭐/.test(first)});}
        else out.push({kind:'line',t:vipStrip(l)});}});return;}
    /* a parlay paragraph: "<b>🏦 THE BANKER'S PARLAY</b> +160 · 44% to cash" then "• leg" lines, each maybe followed by "    💪 … · 🚫 …" */
    const m=first.match(/^(?:⟦[^⟧]*⟧)?(?:<b>)?(.*?)<\/b>\s*(.*)$/);const legs=[];
    L.slice(1).forEach(l=>{if(/^\s{2,}/.test(l)&&legs.length){legs[legs.length-1].str=vipStrip(l).trim();return;}
      const t=vipStrip(l).replace(/^•\s*/,'');const k=t.match(/^(.*?)\s*\(([+\-]\d+)\)\s*·\s*(.*)$/);
      legs.push(k?{pick:k[1],price:k[2],sub:k[3]}:{pick:t.split(' · ')[0],price:'',sub:t.split(' · ').slice(1).join(' · ')});});
    if(legs.length)out.push({kind:'parlay',t:vipStrip(m?m[1]:first),odds:vipStrip(m?m[2]:''),pct:'',legs});
    else out.push({kind:'line',t:vipStrip(P)});});
  return [out];}
function vipImgMeasure(ctx,b){const V=VIPIMG,IW=V.W-V.PAD*2;
  if(b.kind==='section')return 96+(b.tag?0:0);
  if(b.kind==='note'||b.kind==='line'){ctx.font=vipImgFont(b.kind==='note'?'italic 500':'600',b.kind==='note'?26:30);return 16+vipImgWrap(ctx,b.t,IW).length*(b.kind==='note'?34:40)+10;}
  if(b.kind==='row'){ctx.font=vipImgFont(800,b.hero?46:38);const L=vipImgWrap(ctx,b.pick+'  '+b.price,IW-(b.n?84:0)-170);ctx.font=vipImgFont(500,26);const S=vipImgWrap(ctx,b.sub,IW-(b.n?84:0)-170);return 30+L.length*(b.hero?54:46)+S.length*32+14+(b.hero?14:6);}
  if(b.kind==='parlay'){let h=40+48+16;ctx.font=vipImgFont(800,32);h+=(vipImgWrap(ctx,b.t,IW-56-(b.odds?0:0)).length-1)*40;if(b.odds)h+=40;
    b.legs.forEach(l=>{ctx.font=vipImgFont(600,32);h+=vipImgWrap(ctx,l.pick+'  '+l.price,IW-80).length*40;ctx.font=vipImgFont(500,24);h+=vipImgWrap(ctx,l.sub,IW-80).length*30+8;if(l.str)h+=vipImgWrap(ctx,l.str,IW-80).length*30+4;h+=14;});return h+30;}
  return 60;}
function vipImgDraw(ctx,b,y){const V=VIPIMG,X=V.PAD,IW=V.W-V.PAD*2;
  if(b.kind==='section'){ctx.fillStyle=V.gold;ctx.font=vipImgFont(900,34);ctx.fillText(b.t,X,y+58);if(b.tag){ctx.font=vipImgFont(800,24);const w=ctx.measureText(b.tag).width+28;ctx.fillStyle='rgba(245,197,66,.14)';vipImgRR(ctx,V.W-X-w,y+28,w,42,21);ctx.fill();ctx.fillStyle=V.gold;ctx.fillText(b.tag,V.W-X-w+14,y+57);}
    ctx.fillStyle=V.line;ctx.fillRect(X,y+78,IW,2);return;}
  if(b.kind==='note'||b.kind==='line'){const n=b.kind==='note';ctx.font=vipImgFont(n?'italic 500':'600',n?26:30);ctx.fillStyle=n?V.mute:V.ink;vipImgWrap(ctx,b.t,IW).forEach((ln,i)=>ctx.fillText(ln,X,y+16+(i+1)*(n?34:40)-8));return;}
  if(b.kind==='row'){const fs=b.hero?46:38,lh=b.hero?54:46;let tx=X;
    if(b.n){ctx.font=vipImgFont(900,b.hero?56:40);ctx.fillStyle=b.hero?V.gold:V.dim;ctx.fillText(String(b.n),X,y+30+lh-8);tx=X+84;}
    ctx.font=vipImgFont(800,fs);const L=vipImgWrap(ctx,b.pick+'  '+b.price,IW-(tx-X)-170);
    L.forEach((ln,i)=>{const yy=y+30+(i+1)*lh-8;const pi=ln.lastIndexOf(b.price);ctx.fillStyle=V.ink;
      if(b.price&&pi>0&&i===L.length-1){const a=ln.slice(0,pi);ctx.fillText(a,tx,yy);ctx.fillStyle=V.gold2;ctx.fillText(b.price,tx+ctx.measureText(a).width,yy);}else ctx.fillText(ln,tx,yy);});
    ctx.font=vipImgFont(500,26);ctx.fillStyle=V.mute;vipImgWrap(ctx,b.sub,IW-(tx-X)-170).forEach((ln,i)=>ctx.fillText(ln,tx,y+30+L.length*lh+26+i*32));
    if(b.pct){ctx.font=vipImgFont(900,b.hero?40:32);const w=ctx.measureText(b.pct).width+36,h=b.hero?64:54;ctx.fillStyle='rgba(34,197,94,.14)';vipImgRR(ctx,V.W-X-w,y+28,w,h,h/2);ctx.fill();ctx.strokeStyle='rgba(34,197,94,.55)';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=V.win;ctx.fillText(b.pct,V.W-X-w+18,y+28+h/2+(b.hero?14:11));}
    ctx.fillStyle='rgba(148,163,184,.12)';ctx.fillRect(X,y+vipImgMeasure(ctx,b)-2,IW,1);return;}
  if(b.kind==='parlay'){const h=vipImgMeasure(ctx,b);ctx.fillStyle='rgba(255,255,255,.035)';vipImgRR(ctx,X,y+14,IW,h-24,26);ctx.fill();ctx.strokeStyle=V.line;ctx.lineWidth=2;ctx.stroke();
    ctx.font=vipImgFont(800,32);ctx.fillStyle=V.ink;const TL=vipImgWrap(ctx,b.t,IW-56);TL.forEach((ln,i)=>ctx.fillText(ln,X+28,y+70+i*40));let yy=y+70+(TL.length-1)*40;
    if(b.odds){ctx.font=vipImgFont(900,30);ctx.fillStyle=V.gold;yy+=40;ctx.fillText(b.odds,X+28,yy);}
    yy+=34;b.legs.forEach(l=>{ctx.font=vipImgFont(600,32);const L=vipImgWrap(ctx,l.pick+'  '+l.price,IW-80);
      ctx.fillStyle=V.gold;ctx.beginPath();ctx.arc(X+40,yy+22,6,0,7);ctx.fill();
      L.forEach((ln,i)=>{ctx.fillStyle=V.ink;ctx.fillText(ln,X+60,yy+(i+1)*40-6);});yy+=L.length*40;
      ctx.font=vipImgFont(500,24);ctx.fillStyle=V.mute;const S=vipImgWrap(ctx,l.sub,IW-80);S.forEach((ln,i)=>ctx.fillText(ln,X+60,yy+22+i*30));yy+=S.length*30+8;
      if(l.str){const SL=vipImgWrap(ctx,l.str,IW-80);SL.forEach((ln,i)=>{const k=ln.indexOf('🚫');const yl=yy+22+i*30;if(k<0){ctx.fillStyle='#86efac';ctx.fillText(ln,X+60,yl);}else{const a=ln.slice(0,k);ctx.fillStyle='#86efac';ctx.fillText(a,X+60,yl);ctx.fillStyle='#f87171';ctx.fillText(ln.slice(k),X+60+ctx.measureText(a).width,yl);}});yy+=SL.length*30+4;}
      yy+=14;});return;}}
function vipImgRR(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function vipImgPage(blocks,meta){const V=VIPIMG;const c=document.createElement('canvas');const m=c.getContext('2d');const HEAD=260,FOOT=150;
  const H=Math.max(1350,HEAD+blocks.reduce((a,b)=>a+vipImgMeasure(m,b),0)+FOOT+20);c.width=V.W;c.height=H;const ctx=c.getContext('2d');ctx.textBaseline='alphabetic';
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,V.bg1);g.addColorStop(1,V.bg0);ctx.fillStyle=g;ctx.fillRect(0,0,V.W,H);
  const rg=ctx.createRadialGradient(V.W*.85,0,20,V.W*.85,0,620);rg.addColorStop(0,'rgba(245,197,66,.20)');rg.addColorStop(1,'rgba(245,197,66,0)');ctx.fillStyle=rg;ctx.fillRect(0,0,V.W,700);
  ctx.fillStyle=V.gold;ctx.fillRect(0,0,V.W,10);
  ctx.font=vipImgFont(900,84);ctx.fillStyle=V.ink;ctx.fillText('THE',V.PAD,128);const tw=ctx.measureText('THE').width;ctx.fillStyle=V.gold;ctx.fillText('DESK',V.PAD+tw,128);
  ctx.font=vipImgFont(800,28);ctx.fillStyle=V.gold2;ctx.fillText('VIP CARD',V.PAD,174);ctx.fillStyle=V.mute;ctx.font=vipImgFont(600,28);ctx.fillText(meta.day+(meta.pages>1?`  ·  ${meta.i}/${meta.pages}`:''),V.PAD+150,174);
  if(meta.rec){ctx.font=vipImgFont(900,30);const w=ctx.measureText(meta.rec).width+40;ctx.fillStyle='rgba(34,197,94,.14)';vipImgRR(ctx,V.W-V.PAD-w,88,w,56,28);ctx.fill();ctx.strokeStyle='rgba(34,197,94,.5)';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=V.win;ctx.fillText(meta.rec,V.W-V.PAD-w+20,126);
    ctx.font=vipImgFont(600,20);ctx.fillStyle=V.mute;const s='BEST 3 RECORD';ctx.fillText(s,V.W-V.PAD-ctx.measureText(s).width,74);}
  ctx.font=vipImgFont(500,24);ctx.fillStyle=V.dim;ctx.fillText('Official picks: a character is '+floorPct()+'%+ sure.',V.PAD,218);
  let y=HEAD-30;blocks.forEach(b=>{vipImgDraw(ctx,b,y);y+=vipImgMeasure(ctx,b);});
  ctx.fillStyle=V.line;ctx.fillRect(V.PAD,H-FOOT+20,V.W-V.PAD*2,2);
  ctx.font=vipImgFont(800,30);ctx.fillStyle=V.gold;const hd=meta.handle||'';ctx.fillText(hd?('Follow '+hd):'TheDesk',V.PAD,H-FOOT+78);
  ctx.font=vipImgFont(500,22);ctx.fillStyle=V.dim;ctx.fillText('For entertainment. 21+. Gambling problem? Call or text 1-800-MY-RESET.',V.PAD,H-FOOT+120);
  return c;}
function vipImgCanvases(){const C=subCard();const pages=vipImgBlocks(C);if(!pages.length)return[];
  const m=document.createElement('canvas').getContext('2d');const budget=VIPIMG.MAXH-260-150;const out=[];
  pages.forEach(bl=>{let cur=[],h=0;bl.forEach(b=>{const bh=vipImgMeasure(m,b);if(cur.length&&h+bh>budget&&!(cur.length===1&&cur[0].kind==='section')){const carry=[];while(cur.length&&/section|note/.test(cur[cur.length-1].kind))carry.unshift(cur.pop());if(cur.length)out.push(cur);cur=carry;h=carry.reduce((a,x)=>a+vipImgMeasure(m,x),0);}cur.push(b);h+=bh;});if(cur.length)out.push(cur);});
  const day=new Date(C.d+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
  const R=C.record;const rec=R&&(R.w+R.l)?`${R.w}-${R.l}${R.pu?'-'+R.pu:''}  ${R.u>=0?'+':''}${R.u.toFixed(1)}u`:'';let handle='';try{handle=get(LS.handle,'')||'';}catch(e){}
  return out.map((bl,i)=>vipImgPage(bl,{day,rec,handle,i:i+1,pages:out.length}));}
async function vipCardPhotos(btn){const o=btn?btn.textContent:'';if(btn){btn.textContent='Drawing…';btn.disabled=true;}
  try{const cs=vipImgCanvases();if(!cs.length){alert('Nothing on the VIP card yet — run the master evaluation first.');return;}
    const blobs=await Promise.all(cs.map(c=>new Promise(r=>c.toBlob(r,'image/png'))));const d=today();
    const files=blobs.map((b,i)=>new File([b],`TheDesk-VIP-${d}-${i+1}.png`,{type:'image/png'}));
    vipImgViewer(cs,files);
  }catch(e){console.warn('vip photos',e);alert("Couldn't draw the card: "+(e&&e.message||e));}
  finally{if(btn){btn.textContent=o;btn.disabled=false;}}}
/* a full-screen viewer: every page, a Share button (Save Image / Facebook), and long-press to save */
function vipImgViewer(cs,files){const old=document.getElementById('vipImgView');if(old)old.remove();
  const v=document.createElement('div');v.id='vipImgView';v.style.cssText='position:fixed;inset:0;z-index:99998;background:rgba(3,6,12,.96);overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 max(14px,env(safe-area-inset-right)) 90px max(14px,env(safe-area-inset-left))';
  const urls=cs.map(c=>c.toDataURL('image/png'));
  v.innerHTML=`<div style="display:flex;gap:8px;align-items:stretch;position:sticky;top:0;z-index:2;padding:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px))) 0 10px;background:#03060c">
    <button class="primary" style="flex:1" id="vipImgShare">📤 Share / Save ${files.length>1?`all ${files.length} photos`:'photo'}</button><button type="button" class="edge-x wide" onclick="document.getElementById('vipImgView').remove()">✕ Close</button></div>
    <div class="sub" style="color:#94a3b8;margin:0 0 10px">Tip: Share → "Save ${files.length>1?files.length+' Images':'Image'}" puts them in Photos for Facebook groups. Or long-press any page to save it.</div>
    ${urls.map((u,i)=>`<img src="${u}" alt="VIP card page ${i+1}" style="width:100%;border-radius:14px;margin-bottom:14px;display:block;box-shadow:0 10px 40px rgba(0,0,0,.6)">`).join('')}`;
  document.body.appendChild(v);
  v.querySelector('#vipImgShare').onclick=async()=>{try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title:'TheDesk VIP card'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
    files.forEach((f,i)=>{const a=document.createElement('a');a.href=urls[i];a.download=f.name;document.body.appendChild(a);a.click();a.remove();});};}

/* ══ v2.69 · FACEBOOK POST — the day's best picks + parlays in one message, with real reasons ══════════════
   Reasons come from the published intake for today (predicted score, the teams' own trends, consensus/money),
   matched to each pick's game and side — so a pick reads "Lakers 6-1 O/U after scoring 100+… projected 116.9–115.6",
   not just "the Simulator likes it". Available from every sport page (📣 button) and the Today panel. */
let FBP_INTEL=null;
async function fbpIntel(){const d=today();if(FBP_INTEL&&FBP_INTEL.d===d)return FBP_INTEL;const I={d,g:{}};
  const SPH={NFL:'nfl',NCAAF:'ncaaf',CFB:'ncaaf',MLB:'mlb',NHL:'nhl',NBA:'nba',NCAAB:'ncaab'};
  const rd=async f=>{try{return(typeof intakeDayText==='function'?await intakeDayText(d,f):null)||'';}catch(e){return'';}};
  const ab=(sp,n)=>{try{return intakeAbbr(sp,n)||null;}catch(e){return null;}};
  let sp=null,G=null;(await rd('.txt')).split('\n').forEach(l=>{l=l.trim();if(SPH[l]){sp=SPH[l];return;}if(!sp||!l||l[0]==='#')return;
    const g=l.match(/^(.+?)\s+@\s+(.+)$/);if(g&&!/:/.test(l)){const a=ab(sp,g[1]),h=ab(sp,g[2]);G=a&&h?(I.g[sp+'|'+a+'@'+h]={sp,a,h,an:g[1],hn:g[2],tr:[],pred:null,cons:null,tot:null}):null;return;}
    if(!G)return;let m;
    if((m=l.match(/^PRED:\s*(.+?)\s+([\d.]+)\s*\/\s*(.+?)\s+([\d.]+)$/)))G.pred={a:+m[2],h:+m[4]};
    else if((m=l.match(/^TREND\s+(.+?):\s*(.+)$/)))G.tr.push({team:ab(sp,m[1]),name:m[1],t:m[2]});});
  sp=null;let tot=false;(await rd('.cons.txt')).split('\n').forEach(l=>{l=l.trim();if(SPH[l]){sp=SPH[l];tot=false;return;}if(l==='TOTALS'){tot=true;return;}if(!sp)return;let m;
    const find=(x,y)=>{const a=ab(sp,x),h=ab(sp,y);return a&&h?I.g[sp+'|'+a+'@'+h]:null;};
    if(!tot&&(m=l.match(/^(\S+)\s+(\d+)%\s*\/\s*(\S+)\s+(\d+)%$/))){const g=find(m[1],m[3]);if(g)g.cons={a:+m[2],h:+m[4]};}
    else if(tot&&(m=l.match(/^(\S+)\/(\S+):\s*(\d+)%\s*(Over|Under)/i))){const g=find(m[1],m[2]);if(g)g.tot={pct:+m[3],dir:m[4].toLowerCase()};}});
  FBP_INTEL=I;return I;}
const fbpNick=n=>String(n||'').split(' ').pop();
/* up to 3 short, real reasons for one pick */
function fbpReasons(x,I){const out=[];const g=I.g[(x.sp||'')+'|'+x.game];const pk=String(x.pick||'');
  const tm=pk.match(/^Over|^Under/i)?null:pk.split(' ')[0];const isTot=!tm;const dir=isTot?pk.split(' ')[0].toLowerCase():null;const line=parseFloat((pk.match(/([+\-]?\d+(?:\.\d+)?)\s*$/)||[])[1]);
  if(g){const myName=tm===g.a?g.an:tm===g.h?g.hn:null,opName=tm===g.a?g.hn:g.an;
    if(g.pred){const P=g.pred,tot=P.a+P.h;
      if(isTot){const rt=Math.round(P.a)+Math.round(P.h);if(!isNaN(line)&&((dir==="over"&&rt>line)||(dir==="under"&&rt<line)))out.push(`📐 Projected ${fbpNick(g.an)} ${Math.round(P.a)} – ${fbpNick(g.hn)} ${Math.round(P.h)} (${Math.round(P.a)+Math.round(P.h)} total vs the ${line} line)`);}
      else if(myName){const mine=tm===g.a?P.a:P.h,theirs=tm===g.a?P.h:P.a,mg=mine-theirs;
        if(/ML$/.test(pk)?mg>0:(!isNaN(line)&&mg+line>0))out.push(`📐 Projected ${fbpNick(myName)} ${Math.round(mine)} – ${Math.round(theirs)} ${fbpNick(opName)}`);}}
    const tr=g.tr.map(t=>{let d=null;try{d=intelTrendDir(t.t);}catch(e){}return{...t,d};}).filter(t=>t.d);
    const sup=tr.filter(t=>{if(isTot)return t.d.kind===dir&&!t.d.fade;if(t.d.kind==='over'||t.d.kind==='under')return false;return t.team===tm?!t.d.fade:t.d.fade;})
      .sort((a,b)=>(b.d.W-b.d.L)/b.d.n-(a.d.W-a.d.L)/a.d.n||b.d.n-a.d.n);
    sup.slice(0,2).forEach(t=>out.push('📈 '+t.t.replace(/\.$/,'')));
    if(isTot&&g.tot&&g.tot.dir===dir)out.push(`💰 ${g.tot.pct}% of sharp money on the ${dir}`);
    if(!isTot&&g.cons&&myName){const p=tm===g.a?g.cons.a:g.cons.h;if(p>=60)out.push(`💰 ${p}% of the sharp side is with ${fbpNick(myName)}`);else if(p<=35)out.push(`🧠 Contrarian: fading the ${100-p}% on ${fbpNick(opName)}`);}}
  if(!out.length&&x.p!=null)out.push(`🎯 Our model makes this a ${Math.round(x.p*100)}% shot at this price`);
  return out.slice(0,3);}
const FBP_SP={nfl:'🏈',ncaaf:'🏈',nba:'🏀',ncaab:'🏀',nhl:'🏒',mlb:'⚾'};
const FBP_N=['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];
async function fbpText(){const C=subCard();const I=await fbpIntel();const day=new Date(C.d+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'}).toUpperCase();
  const pc=x=>{try{return Math.round((x.p!=null?x.p:best5Prob(x))*100)+'%';}catch(e){return'';}};const gl=x=>{try{return gameLabel(x.sp,x.game).replace(/#\d+\s*/g,'');}catch(e){return x.game;}};
  const L=[];const R=C.record;
  L.push(`🔥🔥 THEDESK — ${day} 🔥🔥`);
  if(R&&(R.w+R.l))L.push(`📊 Best Bets record: ${R.w}-${R.l}${R.pu?'-'+R.pu:''} (${R.u>=0?'+':''}${R.u.toFixed(1)}u) — every pick graded in public`);
  L.push('━━━━━━━━━━━━━━━');
  const picks=[...C.best,...(C.top10||[])].slice(0,5);
  if(picks.length){L.push(`⭐ TODAY'S BEST BETS ⭐`,'');
    picks.forEach((x,i)=>{L.push(`${FBP_N[i]} ${FBP_SP[x.sp]||'🎯'} ${x.pick} (${tcSgn(x.price)}) — ${gl(x)}${i<C.best.length?'  🔒':''}`);
      L.push(`   ✅ Confidence: ${pc(x)}`);fbpReasons(x,I).forEach(r=>L.push('   '+r));L.push('');});}
  const pars=[];if(C.banker)pars.push({t:'🏦 THE BANKER',P:C.banker});(C.chars||[]).filter(P=>!P.skill).slice(0,2).forEach(P=>pars.push({t:'🎭 '+charName(P.v).toUpperCase()+"'S PARLAY",P}));
  if(pars.length){L.push('━━━━━━━━━━━━━━━',`💸 PARLAYS OF THE DAY 💸`,'');
    pars.forEach(({t,P})=>{L.push(`${t} — ${P.legs.length} legs @ ${decimalToAmerican(P.dec)} (${Math.round(P.p*100)}% to cash)`);
      P.legs.forEach(l=>L.push(`   ▫️ ${l.player?cpropLine(l):l.pick+' ('+tcSgn(l.price)+')'} ${FBP_SP[l.sp]||''}`));L.push('');});}
  L.push('━━━━━━━━━━━━━━━');
  let handle='';try{handle=get(LS.handle,'')||'';}catch(e){}
  L.push(`📲 Full card, live tracking + every parlay in the VIP${handle?' → '+handle:''}`,`👇 Tail or fade — drop your picks below`,'',`#SportsBetting #GamblingTwitter #NBA #NHL #CFB #Parlay #BestBets #TheDesk`,`21+ · For entertainment · Gambling problem? Call or text 1-800-MY-RESET`);
  return L.join('\n');}
async function fbpOpen(){const old=document.getElementById('fbpView');if(old)old.remove();let t='';try{t=await fbpText();}catch(e){t='Could not build the post: '+(e&&e.message||e);}
  const v=document.createElement('div');v.id='fbpView';v.style.cssText='position:fixed;inset:0;z-index:99998;background:rgba(3,6,12,.97);overflow-y:auto;padding:0 max(14px,env(safe-area-inset-right)) 90px max(14px,env(safe-area-inset-left))';
  v.innerHTML=`<div style="display:flex;gap:8px;align-items:stretch;position:sticky;top:0;z-index:2;padding:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px))) 0 10px;background:#03060c"><button class="primary" style="flex:1" id="fbpCopy">📋 Copy post</button><button id="fbpShare">📤 Share</button><button id="fbpImg">📸 + photos</button><button type="button" class="edge-x" aria-label="Close" onclick="document.getElementById('fbpView').remove()">✕</button></div>
    <div class="sub" style="color:#94a3b8;margin:0 0 8px">Edit anything below before copying. Paste into Facebook, then add the 📸 card photos for max reach.</div>
    <textarea id="fbpTxt" style="width:100%;min-height:70vh;background:#0b1220;color:#f8fafc;border:1px solid #334155;border-radius:12px;padding:12px;font:15px/1.45 system-ui">${txtEsc(t)}</textarea>`;
  document.body.appendChild(v);const tx=()=>document.getElementById('fbpTxt').value;
  v.querySelector('#fbpCopy').onclick=async()=>{try{await navigator.clipboard.writeText(tx());deskToast('Copied — paste it into Facebook',2500);}catch(e){const a=document.getElementById('fbpTxt');a.select();document.execCommand('copy');deskToast('Copied',2000);}};
  v.querySelector('#fbpShare').onclick=async()=>{try{await navigator.share({text:tx()});}catch(e){}};
  v.querySelector('#fbpImg').onclick=()=>{try{vipCardPhotos();}catch(e){}};}
/* a 📣 button on every sport page */
if(typeof document!=='undefined'&&!DESK_BG_EVAL&&!(typeof BG_MODE!=='undefined'&&BG_MODE)&&!EVAL_CHAIN_HOP)document.addEventListener('DOMContentLoaded',()=>{if(document.getElementById('fbpFab'))return;const b=document.createElement('button');b.id='fbpFab';b.textContent='📣';b.title='Facebook post — best picks + parlays';
  /* v2.86.4 · the 📣 button floats ABOVE the bottom bars, never over them. It used to sit on the slip bar's LOCK IN
     (a thumb on the top of LOCK IN opened the Facebook sheet), on Chat's Send, and over every open sheet (z 9000).
     Now: z 70 — under the slip bar (79), the nav (80), the More menu (85) and every sheet (95+); lifted clear of the
     slip bar while it shows; hidden in Chat, where Send lives in that corner. */
  if(!document.getElementById('fbpFabCss')){const st=document.createElement('style');st.id='fbpFabCss';
    st.textContent='#fbpFab{position:fixed;right:14px;bottom:calc(var(--bnh,60px) + 36px);z-index:70;width:52px;height:52px;border-radius:26px;border:2px solid #f5c542;background:#111a2e;font-size:24px;box-shadow:0 6px 20px rgba(0,0,0,.5)}'+
      'body.slipon #fbpFab{bottom:calc(var(--bnh,60px) + 88px)}body:has(#v-chat.on) #fbpFab{display:none}';document.head.appendChild(st);}
  b.onclick=fbpOpen;document.body.appendChild(b);});


/* ══ v2.86.9 · ⏰ ALL SPORTS BY TIME — a second mode on every sport's Games tab, and a view on Today ═════════════════════════════════
   Nov 7: "a by-time-slot option where I can see all games across all sports … and all the stats we give". Every game on today's card,
   every sport, grouped by the minute it starts. Each pick is the exact row Today draws (tcRowHtml: tier, price, brain %, edge, blend,
   EV, stake, live win %, characters, hot line, rules, ✓ on a ticket) plus ＋ to the slip; each game adds its predicted score, how the
   characters split, and its prop calls. Some bettors spread tickets across the day, some stack a whole parlay inside one slot: every
   slot has "＋ Slot parlay". Built from today's card (which now carries every board's schedule) and the shared ledgers — never one
   page's board — so it reads the same on every page. */
const SLOT_MODE_K='d4.gmmode',SLOT_F_K='d4.slotf';
const SLOT_TIER={supreme:0,strong:1,value:2,source:3};
const SLOT_WINS=[['up','⏭ Not over yet'],['all','Any time'],['early','Before 1 PM'],['afternoon','1–5 PM'],['evening','5–8 PM'],['late','8 PM +']];
const SLOT_DUR={nfl:3.6,ncaaf:3.9,nba:2.6,ncaab:2.3,nhl:2.8,mlb:3.3};   /* hours a game runs, when the live feed hasn't said */
let SLOT_FORCE_BOARD=false;   /* "Open ›" on one game shows this sport's board for this visit, whatever mode is saved */
function slotMode(){if(SLOT_FORCE_BOARD)return false;try{return localStorage.getItem(SLOT_MODE_K)==='slots';}catch(e){return false;}}
function slotModeSet(on){SLOT_FORCE_BOARD=false;if(on){SLOT_BACK=null;slotBackClean();}try{localStorage.setItem(SLOT_MODE_K,on?'slots':'sport');}catch(e){}slotApply();try{slotBackPill();}catch(e){}}
function slotF(){let F={};try{F=JSON.parse(localStorage.getItem(SLOT_F_K)||'{}')||{};}catch(e){}F=Object.assign({win:'up',tier:'all',sp:'all',ch:'all',day:'today',legs:'4',bt:'all'},F);if(F.ch!=='all'&&!CHARS[F.ch])F.ch='all';if(!BT_LIST.some(x=>x[0]===F.bt))F.bt='all';
  if(F.day!=='today'&&F.day!=='all'&&!(String(F.day)>=today()))F.day='today';return F;}
function slotFSet(k,v){const F=slotF();F[k]=v;try{localStorage.setItem(SLOT_F_K,JSON.stringify(F));}catch(e){}slotRefresh();}
function slotFReset(){try{localStorage.removeItem(SLOT_F_K);}catch(e){}slotRefresh();}
function slotHour(st){try{return +new Intl.DateTimeFormat('en-US',{hour:'numeric',hourCycle:'h23',timeZone:APP_TZ}).format(new Date(st))%24;}catch(e){return 12;}}
function slotWin(st){const h=slotHour(st);return h<13?'early':h<17?'afternoon':h<20?'evening':'late';}
function slotTime(t){try{return new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:APP_TZ});}catch(e){return'';}}
function slotDayLab(d){const t=today();return d===t?'Today':d===dayShift(t,1)?'Tomorrow':new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});}
function slotIn(t){const m=Math.round((t-Date.now())/60000);return m<=0?'':m<60?`in ${m}m`:m<24*60?`in ${Math.floor(m/60)}h${m%60?' '+(m%60)+'m':''}`:'';}
function slotPickP(x){return x.brainP!=null?x.brainP:x.blend!=null?x.blend:x.mp!=null?x.mp:0.5;}
function slotTierOf(x){const v=SLOT_TIER[String(x&&x.color||'').trim()];return v==null?9:v;}
function slotPass(x,sp,F){return tfPass(x,sp,{sp:'all',tier:F.tier,ch:'all'})&&btPass(F.bt||'all',x.m,x.price);}
function slotSetCh(v){slotFSet('ch',v);}
/* v2.87.0 · a character picked: the games it called (through the bet type and tier), and what it would do in each */
function slotChIdx(F){const M=new Map();if(F.ch==='all'||!CHARS[F.ch])return M;try{charCallsFor(F.ch,{sp:'all',bt:F.bt,tier:F.tier}).forEach(o=>{if(!o.game)return;const k=o.sp+'|'+o.game;const a=M.get(k);if(a)a.push(o);else M.set(k,[o]);});}catch(e){}return M;}
function slotHalfIdx(){const M=new Map();try{(halfToday()||[]).forEach(x=>{const k=x.sp+'|'+x.game;const a=M.get(k);if(a)a.push(x);else M.set(k,[x]);});}catch(e){}return M;}
function slotSort(a,b){return slotTierOf(a)-slotTierOf(b)||slotPickP(b)-slotPickP(a);}
function slotOnSlip(sp,game){try{return SLIP.some(y=>y.game===game&&(y.sport||sp)===sp);}catch(e){return false;}}
/* every game: today's card (every sport's schedule, picks and props) + this page's own board, each with a start time and a state */
function slotGames(){const d=today();const T=roGet(TC_KEY,{})||{};const by=T.d===d?T.by||{}:{};
  const on=sp=>typeof sportOn!=='function'||sportOn(sp);const G=new Map();
  const add=(sp,game,st,gid)=>{if(!sp||!game)return null;const k=sp+'|'+game;let g=G.get(k);
    if(!g){g={sp,game,gid:gid!=null?String(gid):null,start:null,picks:[],props:[]};G.set(k,g);}
    if(!g.start&&st&&isFinite(Date.parse(st)))g.start=st;if(g.gid==null&&gid!=null)g.gid=String(gid);return g;};
  Object.entries(by).forEach(([sp,B])=>{if(!B||!on(sp))return;
    (B.games||[]).forEach(x=>{if(!x)return;const g=add(sp,x.g,x.s,x.id);if(g&&x.w===0)g.unworked=true;});
    (B.picks||[]).forEach(p=>{if(!p||!p.game)return;const g=add(sp,p.game,p.start,p.gid);if(g)g.picks.push(p);});
    (B.props||[]).forEach(p=>{if(!p||!p.game)return;const g=add(sp,p.game,p.start,null);if(g)g.props.push(p);});});
  const here=typeof window!=='undefined'&&window.__PAGE_SPORT__;if(here&&on(here))try{tcSched(here,[]).forEach(x=>{const g=add(here,x.g,x.s,x.id);if(g)g.unworked=x.w===0;});}catch(e){}
  const out=[],now=Date.now();G.forEach(g=>{if(!g.start)g.start=gameStart(g.sp,g.game)||null;
    if(!g.start)try{const e=mgEventFor(g.sp,g.game,d,false);if(e&&e.start)g.start=e.start;}catch(x){}
    const t=Date.parse(g.start||'');if(!isFinite(t))return;g.t=t;g.day=tdDay(g.start);if(g.day<d)return;
    g.st='pre';if(t<=now){let e=null;try{e=mgEventFor(g.sp,g.game,g.day,false)||mgEventFor(g.sp,g.game.split('@').reverse().join('@'),g.day,false);}catch(x){}
      if(e&&e.state){g.ev=e;g.st=e.state==='post'?'post':e.state==='in'?'in':'pre';}else g.st=now-t>(SLOT_DUR[g.sp]||3)*36e5?'post':'in';}
    out.push(g);});
  return{all:out,by};}
function slotBest(g,F){return g.picks.filter(x=>x.price!=null&&!x.suspect&&!x.incoherent&&slotPass(x,g.sp,F)).sort(slotSort)[0]||null;}
/* a slot's parlay: each open game's strongest pick (never a flagged one, never a game already on the slip), strongest first, up to the size you picked */
function slotLegs(s,F){const cap=F.legs==='all'?99:Math.max(2,+F.legs||4);if(s.st==='post')return[];
  return s.games.filter(g=>g.st==='pre'&&!slotOnSlip(g.sp,g.game)).map(g=>({g,p:slotBest(g,F)})).filter(o=>o.p).sort((a,b)=>slotSort(a.p,b.p)).slice(0,cap);}
function slotOdds(legs){let pr=1,dec=1;legs.forEach(o=>{pr*=slotPickP(o.p);const a=+o.p.price;dec*=a>0?1+a/100:1+100/Math.abs(a);});
  const am=dec>=2?Math.round((dec-1)*100):Math.round(-100/(dec-1));return{p:pr,am};}
/* the filtered view: games → slots (same day, same minute) */
function slotView(F){const R=slotGames(),all=R.all,d=today();
  const dayOk=g=>F.day==='all'||(F.day==='today'?g.day===d:g.day===F.day);
  const winOk=(g,w)=>w==='all'||(w==='up'?g.st!=='post':slotWin(g.start)===w);
  const spOk=(g,s)=>s==='all'||g.sp===s;
  /* a pick filter shows only the games with a pick that passes it; a bet type, the games that have one; a character, the games it called */
  const CHI=slotChIdx(F),HI=slotHalfIdx();const lineBt=BT_LINES.includes(F.bt);const picky=F.tier!=='all'||(lineBt&&F.bt!=='all');
  const typeOk=g=>F.bt==='half'?(HI.get(g.sp+'|'+g.game)||[]).some(x=>F.tier!=='play'||x.official):F.bt==='props'?(g.props.length>0||slotHasCProps(g)):(!picky||g.picks.some(x=>slotPass(x,g.sp,F)));
  const pickOk=g=>F.ch!=='all'&&CHARS[F.ch]?CHI.has(g.sp+'|'+g.game):typeOk(g);
  const base=all.filter(g=>dayOk(g));
  const games=base.filter(g=>winOk(g,F.win)&&spOk(g,F.sp)&&pickOk(g));
  const S=new Map();games.forEach(g=>{const k=g.day+'-'+g.t;let s=S.get(k);if(!s){s={key:k,t:g.t,day:g.day,games:[]};S.set(k,s);}s.games.push(g);});
  const slots=[...S.values()].sort((a,b)=>a.t-b.t);
  slots.forEach(s=>{s.games.sort((a,b)=>a.sp.localeCompare(b.sp)||(slotBest(b,F)?1:0)-(slotBest(a,F)?1:0)||a.game.localeCompare(b.game));
    s.st=s.games.every(g=>g.st==='post')?'post':s.games.some(g=>g.st==='in')?'in':s.games.some(g=>g.st==='pre')?'pre':'in';});
  return{all,base,games,slots,by:R.by,days:[...new Set(all.map(g=>g.day))].sort(),dayOk,winOk,spOk,pickOk,CHI,HI};}
function slotHasCProps(g){try{const[a,h]=g.game.split('@');const d=g.day;return(roGet(CPROP_KEY,[],30e3)||[]).some(x=>x&&x.sp===g.sp&&(x.team===a||x.team===h)&&String(x.d).slice(0,10)===d);}catch(e){return false;}}
/* ── the pieces of a game card ── */
function slotScoreHtml(g,SC){const f=v=>{for(const dd of [g.day,today()]){const x=SC[`${g.sp}|${g.game}|${dd}|${v}`];if(x&&x.a!=null&&x.h!=null)return x;}return null;};
  const s=f('Sim'),m=f('Most common'),j=f('Judge');const[a,h]=g.game.split('@');const e=txtEsc;const P=[];
  if(s)P.push(`Sim <b>${e(a)} ${s.a}–${s.h} ${e(h)}</b>`);
  if(m&&(!s||m.a!==s.a||m.h!==s.h))P.push(`most common ${m.a}–${m.h}`);
  if(j&&(!s||j.a!==s.a||j.h!==s.h))P.push(`Judge ${j.a}–${j.h}`);
  return P.length?`<div class="mono" style="font-size:10.5px;margin-top:3px">🎯 Predicted ${P.join(' · ')}</div>`:'';}
function slotAgreeHtml(g,VI){const C=VI.get(g.sp+'|'+g.game)||[];if(!C.length)return'';const M={};
  C.forEach(c=>{const m=c.market==='moneyline'?'ml':c.market;if(m!=='ml'&&m!=='spread'&&m!=='total')return;const s=(M[m]=M[m]||{});(s[c.side]=s[c.side]||[]).push(c);});
  const lab={ml:'ML',spread:'Spread',total:'Total'};
  const P=['ml','spread','total'].filter(m=>M[m]).map(m=>{const S=M[m];const sides=Object.keys(S).sort((a,b)=>S[b].length-S[a].length);const top=S[sides[0]];const tot=sides.reduce((n,k)=>n+S[k].length,0);
    let txt='';try{txt=charPickText(top[0]);}catch(e){txt=sides[0];}const all=sides.length===1;const col=all?'var(--win)':top.length/tot>=0.75?'var(--gold)':'var(--rust)';
    return`${lab[m]} <b>${txtEsc(txt)}</b> <span style="color:${col}">${all?`all ${tot}`:`${top.length}–${tot-top.length}`}</span>`;});
  return P.length?`<div class="mono" style="font-size:10.5px;margin-top:3px">🗣 Characters: ${P.join(' · ')}</div>`:'';}
function slotPropsHtml(g,CPI){const[a,h]=g.game.split('@');const tc=g.props.slice().sort((x,y)=>(y.p||0)-(x.p||0));
  const out=n=>{try{return typeof rsOut==='function'&&rsOut(rsInjury(g.sp,n));}catch(e){return false;}};   /* v3.5.27 · ruled out → off the card */
  const M=new Map();[a,h].forEach(t=>(CPI.get(g.sp+'|'+t)||[]).forEach(x=>{if(String(x.d).slice(0,10)!==g.day||out(x.player))return;if(x.side==='under'&&!(typeof CPROP_UNDERS_ON!=='undefined'&&CPROP_UNDERS_ON))return;   /* v3.5.28 · overs only (the day's earlier unders too) */
const k=x.player+'|'+x.k+'|'+x.thr+'|'+(x.side||'over');
    const o=M.get(k)||{player:x.player,k:x.k,thr:x.thr,side:x.side||'over',p:0,n:0};o.p=Math.max(o.p,+x.p||0);o.n++;M.set(k,o);}));
  const cp=[...M.values()].sort((x,y)=>y.p-x.p||y.n-x.n);if(!tc.length&&!cp.length)return'';
  const cpl=o=>`${txtEsc(cpropLine(o))} <b style="color:var(--win)">${Math.round(o.p*100)}%</b>${o.n>1?` <span style="color:var(--mute)">(${o.n} characters)</span>`:''}`;
  const more=tc.length>3||cp.length>3;
  const top=(tc.length?`<div class="mktlab" style="margin-top:6px">Props ≥70%</div>`+tc.slice(0,3).map(x=>tcPropRowHtml(g.sp,x,{inGame:true})).join(''):'')
    +(cp.length?`<div class="mono" style="font-size:10.5px;margin-top:4px">🎭 Character prop calls: ${cp.slice(0,3).map(cpl).join(' · ')}</div>`:'');
  const rest=more?`<details style="margin-top:2px"><summary class="sub" style="font-size:10px">＋ ${Math.max(0,tc.length-3)+Math.max(0,cp.length-3)} more prop calls</summary>${tc.slice(3).map(x=>tcPropRowHtml(g.sp,x,{inGame:true})).join('')}${cp.length>3?`<div class="mono" style="font-size:10.5px;margin-top:4px">${cp.slice(3,15).map(cpl).join(' · ')}</div>`:''}</details>`:'';
  return top+rest;}
function slotGameHtml(g,F,X){const e=txtEsc;
  const P=g.picks.filter(x=>slotPass(x,g.sp,F)).sort(slotSort);const hid=g.picks.length-P.length;
  const ev=g.ev;const live=g.st!=='pre'&&ev&&ev.a!=null&&!P.length?` <span class="mono" style="font-size:10.5px;font-weight:800;color:${g.st==='in'?'#ff4b5c':'var(--mute)'}">${g.st==='in'?'● LIVE':'FINAL'} ${ev.a}–${ev.h}${g.st==='in'&&ev.detail?' · '+e(ev.detail):''}</span>`:'';
  const lineBt=BT_LINES.includes(F.bt||'all');
  const rows=lineBt?P.map(x=>{let L=null;try{L=tcLive(g.sp,x);}catch(err){}return tcRowHtml(g.sp,x,L,{inGame:true,slip:g.st==='pre'});}).join(''):'';
  /* the character you picked: what it would do in this game */
  const CC=F.ch!=='all'&&CHARS[F.ch]?(X.CHI.get(g.sp+'|'+g.game)||[]):[];const C=CHARS[F.ch]||{};
  const chHtml=CC.length?`<div class="mono" style="font-size:10px;margin-top:5px;color:${C.color}">🎭 ${e(C.label||F.ch)} would:</div>${CC.sort((a,b)=>(b.off-a.off)||((b.conf||0)-(a.conf||0))).map(o=>charCallRowHtml(o,{inGame:true})).join('')}`:'';
  /* 1st half: every character's half read for this game */
  const HH=X.HI.get(g.sp+'|'+g.game)||[];let halfHtml='';
  if(HH.length&&(F.bt==='half'||F.bt==='all')){const G={};HH.forEach(x=>{(G[x.pick]=G[x.pick]||{x,v:[],off:false}).v.push(x.voice);if(x.official)G[x.pick].off=true;});
    const H=Object.values(G).filter(o=>F.bt!=='half'||F.tier!=='play'||o.off).sort((a,b)=>(b.off-a.off)||(b.v.length-a.v.length));
    halfHtml=F.bt==='half'?H.map(o=>`<div style="padding:5px 8px;margin:4px 0;border-radius:9px;border:1.5px solid ${o.off?'var(--win)':'var(--rule)'}"><b style="font-size:12.5px">${e(o.x.pick)}</b> ${o.x.price!=null?`<span class="mono" style="font-size:11px;color:var(--gold)">${tcSgn(o.x.price)}</span>`:''} <span class="mono" style="font-size:9px;font-weight:800;color:${o.off?'var(--win)':'var(--mute)'}">${o.off?'✅ OFFICIAL':'LEARNING'}</span>
      <div class="hs-row" style="justify-content:flex-start">${o.v.map(v=>{const c=CHARS[v];return c?`<span class="hs-chip" style="color:${c.color};border-color:${c.color}">${c.chip}</span>`:'';}).join('')}</div></div>`).join('')
      :H.length?`<div class="mono" style="font-size:10.5px;margin-top:3px">🕐 1st half: <b>${e(H[0].x.pick)}</b>${H[0].x.price!=null?' '+tcSgn(H[0].x.price):''} <span style="color:var(--mute)">· ${H[0].v.length} character${H[0].v.length===1?'':'s'}${H[0].off?' · ✅ official':''}</span></div>`:'';}
  return`<div class="slot-game" style="padding:9px 0 8px;border-top:1px solid var(--rule)">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="min-width:0"><span class="mono" style="font-size:10px;color:var(--mute)">${e(SP_LAB[g.sp]||g.sp)}</span>
      <div style="font-weight:800;font-size:14px">${gameLabelHtml(g.sp,g.game)}${gameWhenHtml(g.sp,g.game,g.start)}${live}</div></div>
      <button onclick="slotOpen(${jsArg(g.sp)},${jsArg(g.gid)},${jsArg(g.day+'-'+g.t)})" style="flex:none;font-size:11px;padding:5px 10px" title="This game's full card — every tab — on the ${e(SP_LAB[g.sp]||g.sp)} board; ⏰ Back to time slots brings you right back">Full card ›</button></div>
    ${slotScoreHtml(g,X.SC)}
    ${lineBt?(rows||`<div class="sub" style="font-size:10.5px;margin-top:4px">${g.picks.length?`${hid} pick${hid===1?'':'s'} on today's card for this game — none pass this filter.`:g.unworked?'The characters aren\'t working this one — college basketball works your Intake lines, ranked teams and 25 more spread across the day. Paste its line in Intake to add it, or Full card › for the board\'s read.':'No pick on today\'s card for this game — Full card › for the board\'s read.'}</div>`):''}
    ${rows&&hid?`<div class="sub mono" style="font-size:9.5px">＋${hid} more pick${hid===1?'':'s'} outside this filter</div>`:''}
    ${chHtml}${halfHtml}${lineBt?slotAgreeHtml(g,X.VI):''}${F.bt==='all'||F.bt==='props'?slotPropsHtml(g,X.CPI):''}</div>`;}
function slotHeadHtml(pfx,s,F){const picks=s.games.flatMap(g=>g.picks.filter(x=>slotPass(x,g.sp,F)));
  const n=c=>picks.filter(p=>String(p.color||'').trim()===c).length,un=picks.filter(p=>p.unan).length;
  const L=slotLegs(s,F),legs=L.length,od=legs>=2?slotOdds(L):null;
  const sps=[...new Set(s.games.map(g=>g.sp))].map(sp=>txtEsc(SP_LAB[sp]||sp)).join(' · ');const inn=slotIn(s.t);
  const tag=s.st==='in'?' <span style="color:#ff4b5c;font-weight:800">● LIVE</span>':s.st==='post'?' <span style="color:var(--mute)">· final</span>':inn?` <span style="color:var(--gold)">· ${inn}</span>`:' <span style="color:var(--mute)">· starting</span>';
  return`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
    <div style="min-width:0"><div style="font-size:17px;font-weight:800">🕒 ${s.day!==today()?slotDayLab(s.day)+' · ':''}${slotTime(s.t)}<span class="mono" style="font-size:11px;font-weight:600">${tag}</span></div>
      <div class="mono" style="font-size:10px;color:var(--mute);margin-top:1px">${s.games.length} game${s.games.length===1?'':'s'} · ${sps}</div>
      ${!BT_LINES.includes(F.bt||'all')?`<div class="mono" style="font-size:10px;margin-top:1px">${F.bt==='half'?'1st-half calls':'props'} on ${s.games.length} game${s.games.length===1?'':'s'}</div>`:`<div class="mono" style="font-size:10px;margin-top:1px">${picks.length} pick${picks.length===1?'':'s'}${n('supreme')?` · <span style="color:${TC_COL[' supreme'][0]}">${n('supreme')} SUPREME</span>`:''}${n('strong')?` · <span style="color:${TC_COL[' strong'][0]}">${n('strong')} STRONG</span>`:''}${n('value')?` · <span style="color:${TC_COL.value[0]}">${n('value')} VALUE</span>`:''}${n('source')?` · <span style="color:${TC_COL.source[0]}">${n('source')} OUTSIDE</span>`:''}${un?` · <span style="color:#ff6fae">★ ${un} unanimous</span>`:''}</div>`}</div>
    ${od?`<button class="primary" onclick="slotParlay(${jsArg(s.key)})" style="flex:none;font-size:11.5px;padding:7px 10px;line-height:1.2" title="Adds the ${legs} strongest picks in this slot (one per game, passing your filter) to the slip — the model's chance all hit, and what it pays">＋ Slot parlay<br><span style="font-size:10px;font-weight:600">${legs} legs · ${tcSgn(od.am)} · ${od.p>=0.095?Math.round(od.p*100):(od.p*100).toFixed(1)}%</span></button>`:''}</div>`;}
/* ── the board ── */
function slotBoardHtml(pfx){pfx=pfx||'sg';const F=slotF();const V=slotView(F);const d=today();
  const fb=(k,v,lab,n,col)=>`<button class="msg-chip${F[k]===v?' on':''}" style="${col&&F[k]!==v?`color:${col};`:''}" onclick="slotFSet('${k}',${jsArg(v)})">${lab}${n!=null?` <span style="opacity:.6">${n}</span>`:''}</button>`;
  /* chip counts: each row counts what the other rows let through */
  const inWin=V.base.filter(g=>V.winOk(g,F.win)),inSp=V.base.filter(g=>V.spOk(g,F.sp));
  const sports=[...new Set(V.base.map(g=>g.sp))];const spCnt=s=>inWin.filter(g=>V.spOk(g,s)&&V.pickOk(g)).length;
  const winCnt=w=>inSp.filter(g=>V.winOk(g,w)&&V.pickOk(g)).length;
  const pool=V.base.filter(g=>V.winOk(g,F.win)&&V.spOk(g,F.sp)).flatMap(g=>g.picks.map(x=>({sp:g.sp,x})));
  const tCnt=t=>pool.filter(o=>tfPass(o.x,o.sp,{sp:'all',tier:t,ch:'all'})&&btPass(F.bt,o.x.m,o.x.price)).length;
  const lineN=k=>pool.filter(o=>tfPass(o.x,o.sp,{sp:'all',tier:F.tier,ch:'all'})&&btPass(k,o.x.m,o.x.price)).length;
  const btN=k=>k==='half'?V.base.filter(g=>V.winOk(g,F.win)&&V.spOk(g,F.sp)&&(V.HI.get(g.sp+'|'+g.game)||[]).length).length:k==='props'?V.base.filter(g=>V.winOk(g,F.win)&&V.spOk(g,F.sp)&&(g.props.length||slotHasCProps(g))).length:lineN(k);
  const later=V.days.filter(x=>x>d);
  const bar=`<div style="margin:6px 0 2px">
    ${later.length?`<div class="slot-row">${fb('day','today','Today',V.all.filter(g=>g.day===d).length)}${later.map(x=>fb('day',x,slotDayLab(x),V.all.filter(g=>g.day===x).length)).join('')}${fb('day','all','All days',V.all.length)}</div>`:''}
    <div class="slot-row">${SLOT_WINS.map(([w,l])=>fb('win',w,l,winCnt(w))).join('')}</div>
    ${sports.length>1?`<div class="slot-row">${fb('sp','all','All sports',inWin.filter(V.pickOk).length)}${sports.map(s=>fb('sp',s,txtEsc(SP_LAB[s]||s),spCnt(s))).join('')}</div>`:''}
    <div class="slot-row">${fb('tier','all','Every pick',tCnt('all'))}${fb('tier','play','✅ Official ('+floorPct()+'%+)',tCnt('play'),'#3DDC84')}${fb('tier','unan','★ Unanimous',tCnt('unan'),'#ff6fae')}${Object.entries(TC_COL).map(([k,[c,l]])=>fb('tier',k.trim(),l,tCnt(k.trim()),c)).join('')}</div>
    <div class="slot-row">${BT_LIST.map(([k,l])=>fb('bt',k,l,btN(k))).join('')}</div>
    ${charChipRow({sp:F.sp,bt:F.bt},'slotSetCh',F.ch)}
    <div class="slot-row" style="align-items:center"><span class="mono" style="font-size:9.5px;color:var(--mute);flex:none;margin:0 4px 0 2px">SLOT PARLAY</span>${['2','3','4','5','6','all'].map(n=>fb('legs',n,n==='all'?'every game':n+' legs')).join('')}</div></div>`;
  /* where the games come from, and who's missing */
  const by=V.by;const cnt={};V.all.forEach(g=>{if(g.day===d)cnt[g.sp]=(cnt[g.sp]||0)+1;});
  const live=typeof liveSports==='function'?liveSports():[];const miss=live.filter(sp=>!by[sp]);
  const src=`<div class="sub mono" style="font-size:9.5px;color:var(--mute);margin-top:4px">${Object.keys(cnt).length?'Today: '+Object.entries(cnt).map(([sp,n])=>`${txtEsc(SP_LAB[sp]||sp)} ${n}`).join(' · ')+' games':''}${miss.length?`${Object.keys(cnt).length?' · ':''}<span style="color:var(--gold)">not on today's card yet: ${miss.map(sp=>txtEsc(SP_LAB[sp]||sp)).join(', ')} — open its Games board once</span>`:''}</div>`;
  const head=`<div class="tkt" style="margin-bottom:8px"><h3 style="margin:0 0 3px">⏰ All sports by start time</h3>
    <div class="sub" style="font-size:10.5px">Every game on today's card, every sport, by the minute it starts — each pick shows what Today shows. Spread your tickets across the day, or stack a parlay inside one slot: <b>＋ Slot parlay</b> adds each game's strongest pick that passes your filter.</div>
    ${bar}${src}</div>`;
  if(!V.all.length)return head+`<div class="empty">Nothing on today's card yet — open each sport's Games board once (or run the master evaluation) and every game lands here by start time.</div>`;
  if(!V.slots.length)return head+`<div class="empty">No games match these filters${F.win==='up'?' — everything today may be over (try “All day”)':''}. <button class="msg-chip" onclick="slotFReset()">Show everything</button></div>`;
  const hh=(()=>{try{const h=document.querySelector('header');return h?Math.round(h.getBoundingClientRect().height):0;}catch(e){return 0;}})();
  const strip=V.slots.length>1?`<div class="subnav" style="margin:0 0 8px;position:sticky;top:${hh}px;z-index:30;background:var(--ink,#080B10);padding:6px 0">${V.slots.map(s=>`<button onclick="slotGo(${jsArg(pfx+'-'+s.key)})" style="flex:none;font-size:11px;padding:5px 9px;${s.st==='in'?'border-color:#ff4b5c;':s.st==='post'?'opacity:.55;':''}">${s.day!==d?slotDayLab(s.day).slice(0,3)+' ':''}${slotTime(s.t)} <span style="opacity:.6">${s.games.length}</span></button>`).join('')}</div>`:'';
  const X={SC:roGet(SCORECALL_KEY,{},30e3)||{},VI:new Map(),CPI:new Map(),CHI:V.CHI,HI:V.HI};
  try{(roGet(VOICES_KEY,[],30e3)||[]).forEach(c=>{if(!c||!(String(c.date).slice(0,10)>=d)||!shownV(c.voice))return;const k=c.sp+'|'+c.game;const a=X.VI.get(k);if(a)a.push(c);else X.VI.set(k,[c]);});}catch(e){}
  /* v3.5.27 · the cards' character prop calls: today's straight from the characters (the ledger dropped the day's early ones — the Bulls left
     CHI@CHA between two looks), plus whatever the ledger kept for games already under way */
  try{const seen=new Set(),add=c=>{if(!c||!(String(c.d).slice(0,10)>=d)||seen.has(c.id))return;seen.add(c.id);const k=c.sp+'|'+c.team;const a=X.CPI.get(k);if(a)a.push(c);else X.CPI.set(k,[c]);};
    (typeof cpropToday==='function'?cpropToday():[]).forEach(add);(roGet(CPROP_KEY,[],30e3)||[]).forEach(add);}catch(e){}
  let prof='';if(F.ch!=='all'&&CHARS[F.ch])try{prof=charProfileHtml(F.ch,{sp:F.sp,bt:F.bt});}catch(e){}
  return head+prof+strip+V.slots.map(s=>`<div class="tkt slot" id="${pfx}-${s.key}" style="margin-bottom:8px;scroll-margin-top:${hh+50}px;${s.st==='post'?'opacity:.78;':''}${s.st==='in'?'border-color:#ff4b5c;':''}">
    ${slotHeadHtml(pfx,s,F)}${s.games.map(g=>slotGameHtml(g,F,X)).join('')}</div>`).join('');}
function slotGo(id){try{const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}}
/* ── actions ── */
function slotAdd(sp,game,pick,price,p,gd){try{deskSlipAdd(sp,game,pick,price,p,gd);}catch(e){console.warn('slot add',e);}slotRender0();}
function slotParlay(key){const F=slotF();const s=slotView(F).slots.find(x=>x.key===key);if(!s)return;
  const legs=slotLegs(s,F);
  if(!legs.length){try{deskToast('Nothing left to add from this slot — every game is on your slip or has started',3200);}catch(e){}return;}
  let n=0;legs.forEach(o=>{try{const b=SLIP.length;deskSlipAdd(o.g.sp,o.g.game,o.p.pick,o.p.price,slotPickP(o.p),o.g.day);if(SLIP.length>b)n++;}catch(e){}});
  try{deskToast(`＋ ${n} leg${n===1?'':'s'} from the ${slotTime(s.t)} slot on your slip — Review ▲ to lock it in`,3800);}catch(e){}slotRefresh();}
function slotJump(sp,gid){if(gid==null||gid==='')return;const ids=[sp+'-card-'+gid,'g'+gid];let n=0,rev=false;
  try{const nb=[...document.querySelectorAll('nav>button')].find(b=>b.textContent.trim()==='Games');const v=document.getElementById('v-games');if(v&&!v.classList.contains('on'))tab('games',nb);}catch(e){}
  const tick=()=>{let c=null;for(const id of ids){c=document.getElementById(id);if(c)break;}
    if(c){try{const hd=document.querySelector('header');const hh=hd?hd.getBoundingClientRect().height:0;   /* clear of the sticky header, so the card's names and time show */
      window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+(window.scrollY||0)-hh-8),behavior:'smooth'});c.style.transition='box-shadow .3s';c.style.boxShadow='0 0 0 2px var(--gold)';setTimeout(()=>{c.style.boxShadow='';},2200);}catch(e){}return;}
    /* the board shows a window at a time (CFB/NFL kickoff windows, CBB's lined games ten at a time): bring this game's into view */
    if(!rev){try{if((sportGames(sp)||[]).some(g=>String(g.id)===String(gid))){rev=true;slotReveal(sp,gid);}}catch(e){}}
    if(++n<40)setTimeout(tick,500);else try{deskToast('That game isn\'t on the board right now — check the day picker above it',3500);}catch(e){}};tick();}
/* v2.87.2 · "Full card ›" — the board's own card, every tab, then ⏰ Back to time slots, right where you were */
let SLOT_BACK=null,SLOT_BBV=null;
function slotReveal(sp,gid){try{const G=(sportGames(sp)||[]).find(g=>String(g.id)===String(gid));if(!G)return;
  if(sp==='ncaaf'&&typeof ncaafWindowOf==='function'&&typeof ncaafPickSlate==='function'){const k=ncaafWindowOf(G).key;if(typeof NCAAF_SLATE==='undefined'||NCAAF_SLATE!==k)ncaafPickSlate(k);}
  else if(sp==='nfl'&&typeof nflWindowOf==='function'&&typeof nflPickSlate==='function'){const k=nflWindowOf(G).key;if(typeof NFL_SLATE==='undefined'||NFL_SLATE!==k)nflPickSlate(k);}
  else if((sp==='ncaab'||sp==='nba')&&typeof BB_VIEW!=='undefined'&&BB_VIEW[sp]&&typeof bbRender==='function'){if(!SLOT_BBV)SLOT_BBV={sp,v:Object.assign({},BB_VIEW[sp])};BB_VIEW[sp].q=G.home.abbr;BB_VIEW[sp].n=10;bbRender(sp);}}catch(e){console.warn('slot reveal',e);}}
function slotBackPill(){if(typeof document==='undefined')return;let b=document.getElementById('slotBackPill');
  if(!SLOT_BACK||slotMode()){if(b)b.remove();return;}
  if(!b){b=document.createElement('button');b.id='slotBackPill';b.className='primary';b.onclick=slotBack;
    b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--bnh,60px) + 16px);z-index:9000;padding:10px 16px;border-radius:999px;font-weight:800;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.55);white-space:nowrap';document.body.appendChild(b);}
  let lab='';try{const t=+String(SLOT_BACK.key||'').split('-').pop();if(isFinite(t)&&t>0)lab=' · '+slotTime(t);}catch(e){}b.textContent='⏰ Back to time slots'+lab;}
function slotBackClean(){if(SLOT_BBV){try{BB_VIEW[SLOT_BBV.sp]=SLOT_BBV.v;if(typeof bbRender==='function')bbRender(SLOT_BBV.sp);}catch(e){}SLOT_BBV=null;}try{sessionStorage.removeItem('d4.slotback');}catch(e){}}
function slotBack(){const key=SLOT_BACK&&SLOT_BACK.key;SLOT_BACK=null;slotBackClean();SLOT_FORCE_BOARD=false;try{localStorage.setItem(SLOT_MODE_K,'slots');}catch(e){}
  try{const nb=[...document.querySelectorAll('nav>button')].find(b=>b.textContent.trim()==='Games');const v=document.getElementById('v-games');if(v&&!v.classList.contains('on'))tab('games',nb);}catch(e){}
  slotApply();slotBackPill();if(key)setTimeout(()=>{const el=document.getElementById('sg-'+key)||document.getElementById('slotBoard');if(el)try{el.scrollIntoView({block:'start'});}catch(e){}},60);}
function slotOpen(sp,gid,key){const here=window.__PAGE_SPORT__;
  if(sp===here){SLOT_BACK={key};SLOT_FORCE_BOARD=true;slotApply();slotJump(sp,gid);slotBackPill();return;}
  try{sessionStorage.setItem('d4.slotback',JSON.stringify({key,t:Date.now()}));}catch(e){}
  try{const u=(typeof pageUrl==='function'&&pageUrl(sp))||SPORT_PAGE[sp];if(u)location.href=u+(gid!=null&&gid!==''?(u.indexOf('?')<0?'?':'&')+'game='+encodeURIComponent(gid):'');}catch(e){}}
/* ── wiring ── */
function slotRender0(){const el=document.getElementById('slotBoard');if(!el||!slotMode())return;
  try{el.innerHTML=slotBoardHtml('sg');}catch(e){el.innerHTML='<div class="empty">Couldn\'t build the by-time view — '+txtEsc(e.message||String(e))+'</div>';console.warn('by time',e);}}
function slotRender(){slotRender0();if(!slotMode())return;
  try{if(typeof mgRefresh==='function'&&!MG_BUSY&&Date.now()-MG_TS>40e3)mgRefresh(false).then(()=>{try{slotRender0();}catch(e){}}).catch(()=>{});}catch(e){}}
function slotRefresh(){slotRender0();try{const v=document.getElementById('v-today');if(v&&v.classList.contains('on')&&tfGet().view==='slots')renderToday(true);}catch(e){}}
function slotApply(){const v=document.getElementById('v-games');if(!v)return;const on=slotMode();v.classList.toggle('slots-on',on);
  const bar=document.getElementById('gmMode');const here=window.__PAGE_SPORT__;
  if(bar)bar.innerHTML=`<button class="${on?'':'on'}" onclick="slotModeSet(false)" style="flex:1">${txtEsc(SP_LAB[here]||'This sport')} board</button><button class="${on?'on':''}" onclick="slotModeSet(true)" style="flex:1">⏰ All sports by time</button>`;
  if(on)slotRender();}
let SLOT_TIMER=null,SLOT_MO_T=null;
if(typeof document!=='undefined'&&!(typeof DESK_BG_EVAL!=='undefined'&&DESK_BG_EVAL))document.addEventListener('DOMContentLoaded',()=>{try{const v=document.getElementById('v-games');if(!v||document.getElementById('gmMode'))return;
  const ta=document.getElementById('intakePaste'),itk=ta&&ta.closest('.tkt');
  const anchor=(itk&&itk.parentNode===v?itk:null)||document.getElementById('dayPicker')||document.getElementById('slate');if(!anchor)return;
  const st=document.createElement('style');st.textContent='#v-games.slots-on #dayPicker,#v-games.slots-on #previewBanner,#v-games.slots-on #slate,#v-games.slots-on>.note{display:none!important}#slotBoard{display:none}#v-games.slots-on #slotBoard{display:block}'
    +'.slot-row{display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding:1px 0}.slot-row::-webkit-scrollbar{display:none}.slot-row>.msg-chip{flex:none;white-space:nowrap}';document.head.appendChild(st);
  const bar=document.createElement('div');bar.id='gmMode';bar.className='subnav';bar.style.cssText='margin:8px 0 6px';anchor.parentNode.insertBefore(bar,anchor);
  const box=document.createElement('div');box.id='slotBoard';anchor.parentNode.insertBefore(box,anchor);
  try{const dl=new URLSearchParams(location.search||'').get('game');if(dl){SLOT_FORCE_BOARD=true;let sb=null;try{sb=JSON.parse(sessionStorage.getItem('d4.slotback')||'null');}catch(e){}
    if(sb&&Date.now()-(+sb.t||0)<2*36e5)SLOT_BACK={key:sb.key};setTimeout(()=>{slotJump(window.__PAGE_SPORT__,dl);slotBackPill();},700);}}catch(e){}
  slotApply();
  /* the view follows the board: when this page's board repaints, today's card catches up and the slots repaint */
  const sl=document.getElementById('slate');
  if(sl&&typeof MutationObserver!=='undefined')new MutationObserver(()=>{if(!slotMode())return;clearTimeout(SLOT_MO_T);SLOT_MO_T=setTimeout(()=>{
    try{const here=window.__PAGE_SPORT__;if(here&&(sportGames(here)||[]).length)todaySnapshot();}catch(e){}slotRender0();},900);}).observe(sl,{childList:true});
  /* live: scores and states every 45 s while the view is on screen */
  if(!SLOT_TIMER)SLOT_TIMER=setInterval(()=>{try{if(document.hidden||!slotMode()||(typeof deskTyping==='function'&&deskTyping()))return;const g=document.getElementById('v-games');if(g&&g.classList.contains('on'))slotRender();}catch(e){}},45000);
}catch(e){console.warn('slot mode',e);}});
