/* ── desk-draft.js · v3.5.57 · CHARACTER PARLAYS, WAVE 3 ─────────────────────────
   Dec 6, Chris: "Yes" (to Wave 3 of the Dec 6 blueprint: Draft Night, then the Signature Game SGP).

   DRAFT NIGHT. Before this, five characters could post the same prop (Ryan Beasley 6+ REB+AST went out five times on Dec 6) and two
   could post the same side (FLA +1.5 by the Coach and Most Common). Now the characters draft their plays before they publish:
   · the order: best form first (each one's official game record over 60 days, shrunk 30 picks toward break-even), set once a day,
     then a snake (1-2-3…, then …3-2-1);
   · each turn a character takes its best call nobody has taken on that side. One that another character already owns is a co-sign:
     it rides on the owner's card, costs no slot, and the slot goes to its next call (five characters, one prop, one owner);
   · taking the other side of a claimed play is a Duel: both keep it and both cards say so;
   · props: six rounds, six slots a character, like the six locked props before (a prop is one player and one stat, any line);
     games: every official game pick still goes out, so the rounds run until each list is done (a 5-round cap would hide picks).
   Claims stick for the day (d4.pubproplock, next to the locked props), so a later publish never reshuffles who owns what.
   Records don't change: a co-signed call is still that character's call and still grades in its record.

   THE SIGNATURE GAME SGP. Each character's one game it can call all the way: its own calls on that game, sides and props, 5 to 7 legs,
   the chance from its numbers (each leg's chance multiplied, as if the legs were separate games) against the book's price (each leg's
   price multiplied). Legs inside one game move together in ways those numbers only partly see, so the page says so. Chosen once a day.

   Pure parts (draftRun, draftSideOf, draftForm, draftSgpPick) take no machine state; the rest reads the machine. Loaded after desk-sig.js. */
const DRAFT_PRIOR=0.524,DRAFT_K=30,DRAFT_PROPS=6,SGP_MIN=5,SGP_MAX=7;

/* its form, shrunk toward break-even at −110 (52.4%) by 30 picks */
function draftForm(rec){const w=+(rec&&rec.w)||0,l=+(rec&&rec.l)||0;return+((w+DRAFT_PRIOR*DRAFT_K)/(w+l+DRAFT_K)).toFixed(4);}
/* the side of a game call: over / under for a total, the team for a moneyline or spread (FLA +1.5 and FLA +2.5 are the same side) */
function draftSideOf(m,pick){const t=String(pick||'').trim();if(m==='total')return/^u(nder)?\b/i.test(t)||/\bunder\b/i.test(t)?'under':'over';return(t.split(/\s+/)[0]||'').toUpperCase();}

/* the draft. Q[v]: its calls best first, each {key, side, …}. claims: {key: [{v, s, r}]} from earlier publishes today (changed in place).
   cap[v]: slots it has left (none: no limit). maxR: most rounds (0: until every list is done).
   Returns {took:{v:[call+{r}]}, co:{v:[call+{owner}]}, n} where n counts new claims. */
function draftRun(Q,order,claims,cap,maxR){const took={},co={},q={};let n=0;cap=cap||{};
  order.forEach(v=>{took[v]=[];co[v]=[];q[v]=(Q[v]||[]).slice();});
  for(let r=1;!maxR||r<=maxR;r++){const seq=r%2?order:order.slice().reverse();let any=false;
    for(const v of seq){if(cap[v]!=null&&cap[v]<=0)continue;const L=q[v];
      while(L.length){const x=L.shift(),C=claims[x.key]||(claims[x.key]=[]),same=C.find(c=>c.s===x.side);
        if(same&&same.v!==v){co[v].push({...x,owner:same.v});continue;}   /* somebody owns it: a co-sign, and the turn goes on */
        if(same)continue;                                                    /* its own from an earlier publish */
        C.push({v,s:x.side,r});took[v].push({...x,r});n++;if(cap[v]!=null)cap[v]--;any=true;break;}}
    if(!any)break;}
  return{took,co,n};}
/* who is on the other side of a play */
function draftDuel(claims,key,side){return((claims||{})[key]||[]).filter(c=>c.s!==side).map(c=>c.v);}

/* the order for the day: best form first, from its official game picks over the 60 days before today */
function draftOrder(V,d,vs){const L=draftLock(d);if(Array.isArray(L.ord)&&vs.every(v=>L.ord.includes(v)))return L.ord;
  const from=dayShift(d,-60),rec={};(V||[]).forEach(c=>{const day=String(c.date||'').slice(0,10);if(day<from||day>=d||c.push||c.hit==null)return;let off=false;try{off=pubOff(c);}catch(e){}if(!off)return;
    const o=rec[c.voice]||(rec[c.voice]={w:0,l:0});c.hit?o.w++:o.l++;});
  const old=Array.isArray(L.ord)?L.ord:[],add=vs.filter(v=>!old.includes(v)).sort((a,b)=>draftForm(rec[b])-draftForm(rec[a])||CHAR_ORDER.indexOf(a)-CHAR_ORDER.indexOf(b));
  L.ord=[...old,...add];L.f=L.f||{};add.forEach(v=>{L.f[v]=draftForm(rec[v]);});L.dirty=true;return L.ord;}
/* the day's draft lives with the locked props (one store, one save) */
function draftLock(d){const L=pubPropLock(d);if(!L.g)L.g={};if(!L.pc)L.pc={};if(!L.co)L.co={};if(!L.sg)L.sg={};return L;}
const draftPropKey=x=>[x.sp,x.player,x.k].join('|'),draftPropSide=x=>x.side==='under'?'under':'over';

/* PROPS: fills each character's six before the card is built (pubCharacters0 then only reads them) */
function draftProps(V,d){const L=draftLock(d);let todayProps=[];try{todayProps=typeof cpropToday==='function'?cpropToday():[];}catch(e){}
  const vs=CHAR_ORDER.filter(v=>v!=='Blend'&&todayProps.some(x=>x.voice===v));if(!vs.length){L.dr=1;return null;}
  const order=draftOrder(V,d,vs),key=x=>[x.sp,x.player,x.k,x.thr,draftPropSide(x)].join('|');
  /* the six already locked count as claims (the first publish of the day before this version kept its six) */
  vs.forEach(v=>(L.by[v]||[]).forEach(m=>{const C=L.pc[draftPropKey(m)]||(L.pc[draftPropKey(m)]=[]);if(!C.some(c=>c.v===v))C.push({v,s:draftPropSide(m),r:m.r||0});}));
  const cap={},Q={},seen=new Set(vs.flatMap(v=>(L.co[v]||[]).map(c=>v+'|'+c.key)));
  const NP=typeof capPropsN==='function'?capPropsN(d):DRAFT_PROPS;   /* v3.5.73 · three a character from Dec 14 (desk-cap.js) */
  vs.forEach(v=>{const mine=L.by[v]||[];cap[v]=Math.max(0,NP-mine.length);
    const one={};todayProps.filter(x=>x.voice===v&&x.fav!=='fade').sort((a,b)=>(b.cal||b.p)-(a.cal||a.p)).forEach(x=>{const k=draftPropKey(x);if(!one[k])one[k]=x;});   /* its best line on each player and stat */
    Q[v]=Object.values(one).sort((a,b)=>(b.cal||b.p)-(a.cal||a.p)).filter(x=>!mine.some(m=>draftPropKey(m)===draftPropKey(x))&&!seen.has(v+'|'+key(x))).map(x=>({key:draftPropKey(x),side:draftPropSide(x),x}));});
  const R=draftRun(Q,order,L.pc,cap,NP);
  vs.forEach(v=>{const mine=L.by[v]=L.by[v]||[];
    R.took[v].forEach(t=>{const x=t.x;mine.push({key:key(x),sp:x.sp,player:x.player,k:x.k,thr:x.thr,side:x.side||'over',team:x.team,p:+(+(x.cal||x.p)).toFixed(3),note:x.rec?`${x.rec} on him before`:'',r:t.r});L.dirty=true;});});
  vs.forEach(v=>{R.co[v].forEach(t=>{const x=t.x,o=(L.by[t.owner]||[]).find(m=>draftPropKey(m)===t.key&&draftPropSide(m)===t.side);
      (L.co[v]=L.co[v]||[]).push({key:key(x),owner:t.owner,okey:o?o.key:null,sp:x.sp,player:x.player,k:x.k,thr:x.thr,side:x.side||'over',team:x.team,p:+(+(x.cal||x.p)).toFixed(3)});L.dirty=true;});});
  L.dr=1;return R;}

/* GAMES and the cards: after pubCharacters0. Moves co-signed game picks to c.cosign, marks Duels, adds prop co-signs and the
   Signature SGP, and leaves the recap for the feed (DRAFT_PUB). C: the characters; V: the calls. */
let DRAFT_PUB=null;
function draftNight(C,d,V){if(!Array.isArray(C)||!C.length)return C;const L=draftLock(d),by={};C.forEach(c=>{by[c.v]=c;});
  const G=c=>(c.picks||[]).filter(p=>p.kind!=='prop'&&p.m),vs=C.filter(c=>G(c).length).map(c=>c.v);
  const order=draftOrder(V,d,C.map(c=>c.v)),Q={};
  vs.forEach(v=>{Q[v]=G(by[v]).slice().sort((a,b)=>(b.p||0)-(a.p||0)).map(p=>({key:[p.sp,p.game,p.m].join('|'),side:draftSideOf(p.m,p.pick),p}));});
  const R=draftRun(Q,order.filter(v=>vs.includes(v)),L.g,null,0);if(R.n)L.dirty=true;
  const nm=v=>{try{return charName(v);}catch(e){return v;}},CP=(()=>{try{return(roGet(CPROP_KEY,[],30e3)||[]).filter(x=>String(x.d).slice(0,10)===d);}catch(e){return[];}})();
  const rows=[];
  C.forEach(c=>{const co=new Set((R.co[c.v]||[]).map(t=>t.p)),own={};(R.co[c.v]||[]).forEach(t=>{own[t.key+'|'+t.side]=t.owner;});
    c.cosign=[];c.picks=(c.picks||[]).filter(p=>{if(!co.has(p))return true;const k=[p.sp,p.game,p.m].join('|');c.cosign.push({...p,owner:nm(own[k+'|'+draftSideOf(p.m,p.pick)])});return false;});
    c.picks.forEach(p=>{if(p.kind==='prop'||!p.m)return;const k=[p.sp,p.game,p.m].join('|'),s=draftSideOf(p.m,p.pick),me=(L.g[k]||[]).find(x=>x.v===c.v&&x.s===s),du=draftDuel(L.g,k,s);
      if(du.length)p.duel=du.map(nm);if(me)p.r=me.r;rows.push({kind:'game',v:c.v,name:c.name,sp:p.sp,game:p.game,gl:p.gl,pick:p.pick,price:p.price,p:p.p,start:p.start,hit:p.hit,push:p.push,r:me?me.r:null,duel:p.duel,
        co:Object.keys(R.co).filter(v=>(R.co[v]||[]).some(t=>t.key===k&&t.side===s&&t.owner===c.v)).map(nm)});});
    /* its prop co-signs (the owner's line; graded with the owner's call) */
    (L.co[c.v]||[]).forEach(m=>{const g=CP.find(x=>x.voice===m.owner&&[x.sp,x.player,x.k,x.thr,draftPropSide(x)].join('|')===m.okey)||CP.find(x=>x.voice===c.v&&[x.sp,x.player,x.k,x.thr,draftPropSide(x)].join('|')===m.key);
      const o=m.okey?(L.by[m.owner]||[]).find(z=>z.key===m.okey)||m:m;
      c.cosign.push({kind:'prop',sp:m.sp,pick:(()=>{try{return cpropPick(o);}catch(e){return m.player;}})(),team:m.team,side:o.side,p:m.p,owner:nm(m.owner),hit:g&&g.hit!=null?g.hit:null,push:!!(g&&g.push)});});
    (L.by[c.v]||[]).forEach(m=>{const pk=draftPropKey(m),s=draftPropSide(m),pick=(()=>{try{return cpropPick(m);}catch(e){return m.player;}})(),pp=c.picks.find(p=>p.kind==='prop'&&p.pick===pick),du=draftDuel(L.pc,pk,s).filter(v=>v!==c.v);
      if(pp&&du.length)pp.duel=du.map(nm);
      rows.push({kind:'prop',v:c.v,name:c.name,sp:m.sp,pick,p:m.p,hit:pp?pp.hit:null,push:pp?pp.push:false,r:m.r||null,duel:du.length?du.map(nm):undefined,
        co:Object.entries(L.co).filter(([v,A])=>v!==c.v&&(A||[]).some(z=>z.owner===c.v&&z.okey===m.key)).map(([v])=>nm(v))});});
    if(!c.cosign.length)delete c.cosign;
    try{c.sgp=draftSgp(c.v,d,V);}catch(e){c.sgp=null;}if(!c.sgp)delete c.sgp;});
  const co=C.reduce((n,c)=>n+((c.cosign||[]).length),0),duels=new Set(rows.filter(x=>x.duel).map(x=>x.kind+'|'+x.sp+'|'+(x.game||x.pick.replace(/ .*/,'')))).size;
  DRAFT_PUB={d,order:order.filter(v=>by[v]).map(v=>({v,name:by[v].name,f:L.f&&L.f[v]!=null?L.f[v]:null})),co,duels,
    picks:rows.sort((a,b)=>(a.r||99)-(b.r||99)||order.indexOf(a.v)-order.indexOf(b.v)||(a.kind==='prop')-(b.kind==='prop'))};
  return C;}
/* the recap card for the feed: today's calls stay sealed like every card (a game 30 minutes before it starts, a prop until it's graded) */
function draftPub(d,full,now){const D=DRAFT_PUB;if(!D||D.d!==d)return null;const seal=p=>full?p:pubSeal(p,now);
  return{d:D.d,order:D.order,co:D.co,duels:D.duels,claims:D.picks.length,picks:D.picks.map(p=>{const s=seal(p);return s.hidden?{...s,name:p.name,r:p.r}:s;})};}

/* THE SIGNATURE GAME SGP */
/* legs: its calls on one game, best first; one per market, two per player at most, one line per player and stat, and no game Under
   against a stack of its own scoring overs. Returns the legs (5 to 7) or null. */
const DRAFT_SCORING=new Set(['pts','py','ry','wy','rec','fg3','s','tb','h','g']);
function draftSgpPick(legs){const L=legs.slice().sort((a,b)=>b.p-a.p),out=[],per={},stat=new Set(),mk=new Set();
  const overs=L.filter(x=>x.kind==='prop'&&x.side!=='under'&&DRAFT_SCORING.has(x.k)).length;
  for(const x of L){if(out.length>=SGP_MAX)break;
    if(x.kind==='prop'){const k=x.player+'|'+x.k;if(stat.has(k)||(per[x.player]||0)>=2)continue;stat.add(k);per[x.player]=(per[x.player]||0)+1;out.push(x);continue;}
    if(mk.has(x.m))continue;if(x.m==='total'&&draftSideOf('total',x.pick)==='under'&&overs>=2)continue;mk.add(x.m);out.push(x);}
  return out.length>=SGP_MIN?out:null;}
const draftDec=a=>(+a>0?1+ +a/100:1+100/Math.abs(+a||110)),draftAm=dec=>dec>=2?Math.round((dec-1)*100):-Math.round(100/(dec-1));
/* the price: every leg's chance multiplied (from its numbers), every leg's price multiplied (the book), null where a leg has no price */
function draftSgpMath(legs){const p=legs.reduce((a,x)=>a*x.p,1),pr=legs.map(x=>x.price);const book=pr.every(a=>a!=null&&isFinite(+a)&&+a!==0)?pr.reduce((a,b)=>a*draftDec(b),1):null;
  return{p:+p.toFixed(5),oneIn:p>0?Math.max(1,Math.round(1/p)):null,fair:p>0&&p<1?draftAm(1/p):null,book:book?draftAm(book):null,bookP:book?+(1/book).toFixed(5):null,edge:book?+(p*book-1).toFixed(3):null};}
function draftSgp(v,d,V){const L=draftLock(d),G={},add=(sp,game,start,x)=>{const k=sp+'|'+game;(G[k]||(G[k]={sp,game,start:start||'',legs:[]})).legs.push(x);if(!G[k].start&&start)G[k].start=start;};
  (V||[]).forEach(x=>{if(x.voice!==v||String(x.date||'').slice(0,10)!==d)return;const m=mkNorm(x.market);if(!['ml','spread','total'].includes(m)||!x.game)return;
    const p=x.cf!=null?+x.cf:x.pUsed!=null?+x.pUsed:x.simP!=null?+x.simP:null;if(!(p>0&&p<1))return;if(pubHeavy({m,price:x.price,pick:x.pick}))return;
    let st='';try{st=deskGameStart(x.sp,x.game)||'';}catch(e){}add(x.sp,x.game,st,{kind:'game',m,pick:x.pick,price:x.price!=null?+x.price:null,p,hit:x.hit==null?null:x.hit,push:!!x.push});});
  let CP=[];try{CP=(roGet(CPROP_KEY,[],30e3)||[]).filter(x=>x.voice===v&&String(x.d).slice(0,10)===d&&x.fav!=='fade');}catch(e){}
  CP.forEach(x=>{const o=pubPropOpp(x.sp,x.team);if(!o||!o.opp)return;const game=o.home?o.opp+'@'+x.team:x.team+'@'+o.opp,p=+(x.cal||x.p);if(!(p>0&&p<1))return;
    let price=x.price!=null&&isFinite(+x.price)?+x.price:null;if(price==null&&x.side!=='under'){try{const f=typeof feedPropPrice==='function'?feedPropPrice(x.sp,x.player,x.k,x.thr):null;if(f&&f.price!=null)price=+f.price;}catch(e){}}
    let pick='';try{pick=cpropPick(x);}catch(e){pick=x.player;}add(x.sp,game,o.start||'',{kind:'prop',sp:x.sp,player:x.player,k:x.k,thr:x.thr,side:x.side==='under'?'under':'over',pick,price,p,hit:x.hit==null?null:x.hit,push:!!x.push});});
  /* the game: chosen once a day, the one where its best five legs are surest */
  const score=g=>{const l=draftSgpPick(g.legs);return l?l.slice(0,SGP_MIN).reduce((a,x)=>a*x.p,1):-1;};
  let g=L.sg[v]&&G[L.sg[v]];if(!g||!draftSgpPick(g.legs)){g=Object.values(G).filter(x=>score(x)>0).sort((a,b)=>score(b)-score(a))[0];if(!g)return null;L.sg[v]=g.sp+'|'+g.game;L.dirty=true;}
  const legs=draftSgpPick(g.legs),M=draftSgpMath(legs),done=legs.every(x=>x.hit!=null||x.push);
  return{sp:g.sp,game:g.game,gl:(()=>{try{return gameLabel(g.sp,g.game);}catch(e){return g.game;}})(),start:g.start,n:legs.length,...M,
    result:done?(legs.some(x=>x.hit===false)?'loss':legs.every(x=>x.push)?'push':'win'):null,
    legs:legs.map(x=>({kind:x.kind,pick:x.pick,price:x.price,p:+(+x.p).toFixed(3),hit:x.hit,push:x.push}))};}
/* sealed with its game: hidden until 30 minutes before the start, unless every leg is graded */
function draftSgpSeal(S,now){if(!S||S.result)return S;const at=pubOpenAt(S);if(at!=null&&now>=at)return{...S,unlockAt:at};return{hidden:true,kind:'sgp',sp:S.sp,start:S.start||'',unlockAt:at,n:S.n};}
