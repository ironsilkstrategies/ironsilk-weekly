/* ── desk-post.js · v3.5.139 · THE POSTED RECORD ─────────────────────────────────────────────────────────
   Dec 29, Chris: "Fix the character pages". The Oracle's page read 6-1 while the investor report counted 11-8.

   What was wrong: a character's record was worked out from scratch on every render, by asking today's official rule about every old
   call. Change the rule and yesterday's picks change with it: on Dec 9 the Grinder's page went from 55-26 to 28-23 inside a minute.
   Losses fell off, wins that were never posted came on, and nothing older than 60 days (or than the trimmed ledger) counted at all.

   Now a pick's record is what went out, not what the rules say later:
   · POSTED: every time the public page goes out, each character's official game picks on it (its own and the ones it co-signs) are
     written to d4.offlog with the side, the line, the price and the confidence shown. Until the game starts, the next page updates the
     row, or marks it taken off when the pick is gone.
   · LOCKED: once the game starts the row can't be added, changed or taken off. It only gets its result.
   · Everything before the log (Nov 13 on) comes from desk-postseed.js, rebuilt from the saved copies of the public page.
   · SHOWN from here: the character pages and their recent results (both apps), Records, Ideology ("why it loses"), Telegram's character
     records and leaders, the North Star, the nursery and evolution tallies, and the official tag on a finished game.
   · NOT TOUCHED: anything that chooses. Which calls are official, the three a day, tickets, strength plays, the Banker's weights and the
     Character League, Draft Night's order, births and evolutions, the Character of the Day and the videos' lead character still read
     the calls the way they did (the page hands the robot that older number as "form"). Changing those is a separate decision.
   · PARLAYS too (Dec 30, Chris: "I want it to display the record but the official picks and the parlay records… with unit count"). The saved
     tickets are trimmed to 60 days, so an old ticket fell off a character's parlay record. Every settled ticket since Nov 13 is now kept in
     d4.offpar, a unit each. 50 prop tickets from Nov 13 to 25 are left out: the page had written their unders as overs.
   · BEST LANES: where a character's official picks made their units, by league and bet, most units first.
   Loaded last on every sport page, so it wraps the finished feed. */
const POST_KEY='d4.offlog',POST_FROM='2026-11-13',POST_GUARD_FROM='2026-12-31',POST_PAGE='public/picks.json',POST_FILE='public/records.json';
const postTs=s=>{const t=Date.parse(s||'');return isFinite(t)?t:null;};
const postU=(price,h)=>h===1?(+price>0?+price/100:100/Math.abs(+price||100)):h===0?-1:0;

/* PURE · what a posted pick is, from its own words: {m,s,l} (market, side, line) */
function postParse(pick,game){const t=String(pick||'').trim(),[a,h]=String(game||'').split('@');let q;
  if((q=/^(.+?)\s+ML$/i.exec(t))){const T=q[1].trim();return{m:'ml',s:T===h?'home':T===a?'away':null,l:null};}
  if((q=/^(Over|Under)\s+([\d.]+)/i.exec(t)))return{m:'total',s:/^o/i.test(q[1])?'over':'under',l:+q[2]};
  if((q=/^(.+?)\s+([+-]?[\d.]+|PK)$/i.exec(t))){const T=q[1].trim();return{m:'spread',s:T===h?'home':T===a?'away':null,l:/pk/i.test(q[2])?0:+q[2]};}
  return{m:null,s:null,l:null};}
/* PURE · win 1, loss 0, push 'p' from a final score (away a, home h); null when it can't be told */
function postRes(r,a,h){a=+a;h=+h;if(!isFinite(a)||!isFinite(h)||!r.s)return null;
  if(r.m==='ml')return a===h?'p':(h>a)===(r.s==='home')?1:0;
  const z=r.m==='spread'?(r.s==='home'?h-a:a-h)+(+r.l):r.m==='total'?a+h-(+r.l):NaN;if(!isFinite(z))return null;
  return z===0?'p':r.m==='total'?((z>0)===(r.s==='over')?1:0):z>0?1:0;}
const postId=r=>[r.sp,r.g||r.game,r.m].join('|');

/* the rebuilt part, read once */
let POST_SEED_R=null;
function postSeedRows(){if(POST_SEED_R)return POST_SEED_R;const out=[];try{const S=typeof POST_SEED!=='undefined'?POST_SEED:null;if(S){let d='';
    S.rows.split('\n').forEach(z=>{if(z[0]==='#'){d=z.slice(1);return;}const f=z.split('|');if(f.length<8)return;const q=postParse(f[3],f[2]);
      out.push(postRow({d,v:S.ch[parseInt(f[0],36)],sp:S.sp[+f[1]],g:f[2],k:f[3],p:+f[4],c:f[5]===''?null:+f[5]/1000,st:f[6]===''?null:parseInt(f[6],36)*6e4,m:q.m,s:q.s,l:q.l,h:f[7]==='w'?1:f[7]==='l'?0:'p'}));});}}catch(e){console.warn('posted record: the rebuilt part',e);}
  return POST_SEED_R=out;}
/* one row in the shape every record reader on the desk already knows (recStats, recCell, …) */
function postRow(r){const g=r.h!=null;return{posted:1,voice:r.v,sp:r.sp,game:r.g,date:r.d,market:r.m,side:r.s,line:r.l,pick:r.k,price:r.p,conf:r.c!=null?r.c:null,start:r.st||null,graded:g,hit:r.h===1?true:r.h===0?false:null,push:r.h==='p',units:g?postU(r.p,r.h):0};}

/* ── the log: {v:1, from, days:{day:{n: pages stamped, r:{voice:{id:{s,l,k,p,c,st,t0,t,x,h}}}}}} · x = taken off before the start ── */
const postLog=()=>{let L=null;try{L=get(POST_KEY,null);}catch(e){}return L&&L.v===1&&L.days?L:{v:1,days:{}};};
/* PURE · one page out the door at time `at`: C = [{v, picks:[{sp,game,pick,price,p,start}]}] for day d. Rows whose game has started stay as they are. */
function postStep(L,d,C,at,began){const go=(st,sp,g)=>st?at>=st:!!(began&&began(sp,g));const D=L.days[d]||(L.days[d]={n:0,r:{}});D.n++;D.t=at;D.t0=D.t0||at;
  (C||[]).forEach(c=>{const R=D.r[c.v]||(D.r[c.v]={}),on=new Set();
    (c.picks||[]).forEach(p=>{const q=postParse(p.pick,p.game);if(!q.m||!q.s||p.price==null||!isFinite(+p.price))return;const id=postId({sp:p.sp,g:p.game,m:q.m}),o=R[id],st=postTs(p.start);on.add(id);
      if(o&&(o.h!=null||go(o.st,p.sp,p.game)))return;                   /* locked */
      if(!o&&(go(st,p.sp,p.game)||p.hit!=null||p.push))return;          /* first shown after its start: never posted, never counted */
      R[id]={s:q.s,l:q.l,k:String(p.pick),p:+p.price,c:p.p!=null&&isFinite(+p.p)?+(+p.p).toFixed(3):null,st:st||(o&&o.st)||null,t0:(o&&o.t0)||at,t:at};});
    Object.entries(R).forEach(([id,o])=>{const[sp,g]=id.split('|');if(on.has(id)||o.x||o.h!=null||go(o.st,sp,g))return;o.x=at;});
    if(!Object.keys(R).length)delete D.r[c.v];});
  return L;}
/* PURE · two devices: every row either copy holds; a result beats none, and before the start the later page wins */
function postMerge(a,b){if(!a||a.v!==1||!a.days)return b||a;if(!b||b.v!==1||!b.days)return a;const out={...b,...a,days:{}};
  new Set([...Object.keys(a.days),...Object.keys(b.days)]).forEach(d=>{const A=a.days[d],B=b.days[d];if(!A||!B){out.days[d]=A||B;return;}
    const D=out.days[d]={n:Math.max(A.n||0,B.n||0),t:Math.max(A.t||0,B.t||0),t0:Math.min(A.t0||Infinity,B.t0||Infinity),r:{}};if(!isFinite(D.t0))delete D.t0;
    new Set([...Object.keys(A.r||{}),...Object.keys(B.r||{})]).forEach(v=>{const x=(A.r||{})[v]||{},y=(B.r||{})[v]||{},R=D.r[v]={};
      new Set([...Object.keys(x),...Object.keys(y)]).forEach(id=>{const p=x[id],q=y[id];if(!p||!q){R[id]=p||q;return;}
        const tp=Math.max(p.t||0,p.x||0),tq=Math.max(q.t||0,q.x||0),w=tp>=tq?p:q,o=w===p?q:p;R[id]=w.h==null&&o.h!=null&&!w.x?{...w,h:o.h}:w;});});});
  return out;}

/* results: the desk's finals first, then the ledger's own grade for the same side and line. A result is written once. */
let POST_GT=0;
function postGrade(force){if(!force&&Date.now()-POST_GT<45e3)return 0;POST_GT=Date.now();let n=0;const L=postLog(),now=Date.now();let V=null;const lo=(()=>{try{return dayShift(today(),-10);}catch(e){return'';}})();
  Object.entries(L.days).forEach(([d,D])=>{if(lo&&d<lo&&!force)return;Object.entries(D.r||{}).forEach(([v,R])=>Object.entries(R).forEach(([id,o])=>{if(o.x||o.h!=null||(o.st&&now<o.st))return;
      const[sp,g,m]=id.split('|');let h=null;
      try{const F=typeof finalsFor==='function'?finalsFor(sp,g,d,false,o.st||undefined):null;if(F&&F.a!=null&&F.h!=null)h=postRes({m,s:o.s,l:o.l},F.a,F.h);}catch(e){}
      if(h==null){try{V=V||(roGet(VOICES_KEY,[],30e3)||[]);const c=V.find(x=>x.graded&&x.voice===v&&x.sp===sp&&x.game===g&&String(x.date).slice(0,10)===d&&(x.market==='moneyline'?'ml':x.market)===m&&x.side===o.s&&(m==='ml'||+x.line===+o.l));
          if(c)h=c.push||c.hit==null?'p':c.hit?1:0;}catch(e){}}
      if(h!=null){o.h=h;n++;}}));});
  if(n){try{set(POST_KEY,L);}catch(e){n=0;}POST_C=null;}return n;}

/* every pick that was up at its start, oldest first (graded or not) */
let POST_C=null;
function postAll(){try{postGrade(false);}catch(e){}const L=postLog(),now=Date.now();const sig=JSON.stringify(Object.entries(L.days).map(([d,D])=>[d,D.t||0,D.n||0]))+'|'+Math.floor(now/6e4);
  if(POST_C&&POST_C.sig===sig)return POST_C.R;
  const seed=postSeedRows(),thru=typeof POST_SEED!=='undefined'?POST_SEED.thru:'',R=seed.slice(),have=new Set();
  if(thru)seed.forEach(x=>{if(x.date===thru)have.add(x.voice+'|'+postId({sp:x.sp,g:x.game,m:x.market}));});
  Object.keys(L.days).sort().forEach(d=>{if(thru&&d<thru)return;const D=L.days[d];Object.entries(D.r||{}).forEach(([v,M])=>Object.entries(M).forEach(([id,o])=>{
      if(o.x||(o.h==null&&!(o.st&&now>=o.st)))return;if(d===thru&&have.has(v+'|'+id))return;const[sp,g,m]=id.split('|');R.push(postRow({d,v,sp,g,k:o.k,p:o.p,c:o.c,st:o.st,m,s:o.s,l:o.l,h:o.h}));}));});
  POST_C={sig,R,by:null,ids:null};return R;}
/* the pool every "official" record on the desk shows: graded, no pushes (they move nothing), one league or all */
function postPool(sp){return postAll().filter(x=>CHARS[x.voice]&&x.graded&&!x.push&&(!sp||sp==='all'||x.sp===sp));}
const postOf=v=>{const R=postAll();if(!POST_C.by){const M=POST_C.by=new Map();R.forEach(x=>(M.get(x.voice)||M.set(x.voice,[]).get(x.voice)).push(x));}return POST_C.by.get(v)||[];};
function postRec(v,o){o=o||{};let w=0,l=0,pu=0,u=0,n=0;postOf(v).forEach(x=>{if(!x.graded||(o.from&&x.date<o.from)||(o.to&&x.date>o.to))return;n++;if(x.push)pu++;else if(x.hit){w++;u+=x.units;}else{l++;u-=1;}});return{w,l,pu,u:+u.toFixed(2),n};}
/* was this call up as an official pick when its game started? (before Nov 13 there was no page to be on: today's rule, as before) */
function postWas(x){try{if(!x)return false;const d=String(x.date||'').slice(0,10);if(d<POST_FROM)return!!isOfficial(x);const R=postAll();
    if(!POST_C.ids){const S=POST_C.ids=new Map();R.forEach(r=>S.set(r.voice+'|'+r.date+'|'+postId({sp:r.sp,g:r.game,m:r.market}),r));}
    const r=POST_C.ids.get(x.voice+'|'+d+'|'+postId({sp:x.sp,g:x.game,m:x.market==='moneyline'?'ml':x.market}));return!!(r&&r.side===x.side);}catch(e){return false;}}
/* the tag on a game's list of calls: what was posted once it has started, today's rule until then */
function postTag(x){try{if(x&&(x.graded||x.hit!=null||x.push||(typeof deskStarted==='function'&&deskStarted(x))))return postWas(x);return!!isOfficial(x);}catch(e){return false;}}
/* each different bet once, however many characters made it (the first one's price) */
function postOnce(R){const S=new Set();return(R||[]).filter(x=>{const k=[x.date,x.sp,x.game,x.market,x.side].join('|');if(S.has(k))return false;S.add(k);return true;});}
const postStats=R=>{let w=0,l=0,pu=0,u=0;(R||[]).forEach(x=>{if(!x.graded)return;if(x.push)pu++;else if(x.hit){w++;u+=x.units;}else{l++;u-=1;}});return{w,l,pu,u:+u.toFixed(2)};};

/* ── PARLAYS · d4.offpar = {v:1, r:{'day|voice|kind':[result w l p, units, legs won, legs lost]}} · kind g game, s strong suit, p props ── */
const POST_PKEY='d4.offpar',POST_KIND={g:'game',s:'suit',p:'props'};
/* PURE · one saved ticket as a row, null while it's still waiting (priced the way the ticket room prices it) */
function postParRow(P){if(!P||!P.done||!Array.isArray(P.legs)||!P.legs.length)return null;const L=P.legs.filter(x=>!x.push),pr=x=>{const n=+x.price;return n>0?1+n/100:n<0?1+100/-n:1.91;};
  const n=h=>P.legs.filter(x=>x.hit===h).length,dec=L.reduce((a,x)=>a*pr(x),1);return[!L.length?'p':P.won?'w':'l',!L.length?0:P.won?+(dec-1).toFixed(3):-1,n(true),n(false)];}
const postParLog=()=>{let L=null;try{L=get(POST_PKEY,null);}catch(e){}return L&&L.v===1&&L.r?L:{v:1,r:{}};};
let POST_PSEED=null,POST_PC=null;
function postParSeed(){if(POST_PSEED)return POST_PSEED;const M=new Map();try{const S=typeof POST_SEED!=='undefined'?POST_SEED:null;if(S&&S.par){let d='';S.par.split('\n').forEach(z=>{if(z[0]==='#'){d=z.slice(1);return;}const f=z.split('|');if(f.length>2)M.set([d,S.ch[parseInt(f[0],36)],f[1]].join('|'),f[2]==='x'?['x',0,0,0]:[f[2],+f[3],+f[4],+f[5]]);});}}catch(e){console.warn('posted parlays: the rebuilt part',e);}return POST_PSEED=M;}
/* every settled ticket since Nov 13: the rebuilt ones, the log's, then whatever has settled since (never written over) */
const POST_NONE={};
function postParAll(){let A=null,X=null;try{A=roGet(CPAR_KEY,POST_NONE,30e3)||POST_NONE;X=roGet(CPX_KEY,POST_NONE,30e3)||POST_NONE;}catch(e){A=A||POST_NONE;X=X||POST_NONE;}if(POST_PC&&POST_PC.A===A&&POST_PC.X===X&&Date.now()-POST_PC.ts<30e3)return POST_PC.M;
  const M=new Map(postParSeed()),L=postParLog(),fresh={};Object.entries(L.r).forEach(([k,r])=>{if(!M.has(k))M.set(k,r);});
  const add=(S,kindOf)=>Object.entries(S).forEach(([d,D])=>{if(d<POST_FROM||!D||!D.locked)return;Object.entries(D.by||{}).forEach(([v,P])=>{const r=postParRow(P);if(!r)return;const k=[d,v,kindOf(P)].join('|');if(!M.has(k)){M.set(k,r);fresh[k]=r;}});});
  add(A,P=>P.skill?'s':'g');add(X,()=>'p');POST_PC={A,X,ts:Date.now(),M,fresh};return M;}
/* keep what has settled (once: a ticket already in the log stays as it is) */
function postParSave(){try{postParAll();const F=POST_PC.fresh,t=today(),K=Object.keys(F).filter(k=>k.slice(0,10)<t);if(!K.length)return 0;const L=postParLog();let n=0;K.forEach(k=>{if(!L.r[k]){L.r[k]=F[k];n++;}});if(n){set(POST_PKEY,L);POST_PC=null;}return n;}catch(e){console.warn('posted parlays',e);return 0;}}
const postParMerge=(a,b)=>(!a||!a.r?b:!b||!b.r?a:{...b,...a,r:{...b.r,...a.r}});
/* a character's parlay record, by kind of ticket, in the shape the page already reads */
function postPar(v){const z=()=>({w:0,l:0,p:0,u:0,lw:0,ll:0}),o={game:z(),suit:z(),props:z()};postParAll().forEach((r,k)=>{const[,w,kd]=k.split('|');if(w!==v||r[0]==='x')return;const R=o[POST_KIND[kd]];if(!R)return;R[r[0]]++;R.u+=r[1];R.lw+=r[2];R.ll+=r[3];});Object.values(o).forEach(x=>{x.u=+x.u.toFixed(2);});return o;}
function postParSum(v){const P=postPar(v),o={w:0,l:0,p:0,u:0,lw:0,ll:0};Object.values(P).forEach(x=>Object.keys(o).forEach(k=>{o[k]+=x[k];}));o.u=+o.u.toFixed(2);return o;}
/* the feed's parlay block: the totals from here, its list of tickets as it was (without the ones that aren't counted) */
function postParFeed(v,par){const P=postPar(v),n=Object.values(P).reduce((a,x)=>a+x.w+x.l+x.p,0);if(!par&&!n)return par;const M=postParAll(),kd={game:'g',suit:'s',props:'p'},ok=t=>t&&t.d>=POST_FROM&&(M.get([t.d,v,kd[t.k]].join('|'))||[])[0]!=='x',out={...(par||{}),...P,since:POST_FROM};['last','hist'].forEach(k=>{out[k]=((par||{})[k]||[]).filter(ok);});return out;}

/* PURE · the lane a posted pick was in: league | bet | favorite, underdog, over or under */
const postLane=x=>[x.sp,x.market,x.market==='total'?x.side:x.market==='ml'?(+x.price<0?'fav':'dog'):(+x.line<0||(+x.line===0&&+x.price<0)?'fav':'dog')].join('|');
/* a character's lanes on its official picks, most units first */
function postLanes(v){const M={};postOf(v).forEach(x=>{if(!x.graded)return;const k=postLane(x),o=M[k]||(M[k]={k,w:0,l:0,p:0,u:0});if(x.push)o.p++;else if(x.hit){o.w++;o.u+=x.units;}else{o.l++;o.u-=1;}});return Object.values(M).map(o=>({...o,u:+o.u.toFixed(2)})).sort((a,b)=>b.u-a.u||b.w-a.w);}

/* ── the feed: records and recent results as posted, on the public page, the members' card and the robot's copy alike ── */
function postChars(){try{return PUB_CHAR_MEMO&&Array.isArray(PUB_CHAR_MEMO.val)?PUB_CHAR_MEMO.val.map(c=>({v:c.v,picks:[...(c.picks||[]),...(c.cosign||[])].filter(p=>p&&p.kind!=='prop'&&p.game&&p.pick).map(p=>({sp:p.sp,game:p.game,pick:p.pick,price:p.price,p:p.p,start:p.start,hit:p.hit,push:p.push}))})):null;}catch(e){return null;}}
const postCanPublish=()=>{try{return!!(get(LS.ghtoken,'')||get(SYNC.token,''));}catch(e){return false;}};
/* today's list once games start: what was posted stays, and nothing joins after its game began */
function postHold(c,d,now,guard){const M=((postLog().days[d]||{}).r||{})[c.v]||{},idOf=p=>{const q=postParse(p.pick,p.game);return postId({sp:p.sp,g:p.game,m:q.m});};
  const game=p=>p&&p.kind!=='prop'&&!p.hidden&&p.game,started=p=>{const t=postTs(p.start);return t!=null&&now>=t;};
  const keep=L=>(L||[]).filter(p=>!guard||!game(p)||!started(p)||(M[idOf(p)]&&!M[idOf(p)].x));let picks=keep(c.picks),cos=c.cosign?keep(c.cosign):null;
  const on=new Set([...picks,...(cos||[])].filter(game).map(idOf)),put=[];
  Object.entries(M).forEach(([id,o])=>{if(o.x||!o.st||now<o.st||on.has(id))return;const[sp,g]=id.split('|');
    put.push({kind:'game',sp,game:g,gl:(()=>{try{return gameLabel(sp,g);}catch(e){return g;}})(),pick:o.k,price:o.p,p:o.c,start:new Date(o.st).toISOString(),hit:o.h===1?true:o.h===0?false:null,push:o.h==='p',note:''});});
  if(put.length){const i=picks.findIndex(p=>p&&p.kind==='prop');picks=i<0?[...picks,...put]:[...picks.slice(0,i),...put,...picks.slice(i)];}
  return{...c,picks,...(cos?{cosign:cos}:{})};}
function postDecorate(F){try{if(!F||!Array.isArray(F.characters)||!F.characters.length)return F;const d=(F.today&&F.today.d)||today(),now=Date.now(),wk=dayShift(d,-7),guard=d>=POST_GUARD_FROM&&postCanPublish(),sig=[];
    const week=v=>{const R=postOf(v).filter(x=>x.graded&&x.date<d&&x.date>=wk),s=postStats(R),by={};R.forEach(x=>(by[x.date]=by[x.date]||[]).push({p:x.conf,price:x.price,hit:x.hit,push:x.push}));return{w:s.w,l:s.l,u:s.u,br:(()=>{try{return pubBookWeek(by);}catch(e){return 0;}})()};};
    F.characters=F.characters.map(c0=>{const c={...postHold(c0,d,now,guard)},r=postRec(c.v),first=postOf(c.v)[0];sig.push(r.w+'-'+r.l+'-'+r.pu);
      const G=postOf(c.v).filter(x=>x.graded&&x.date<d).slice(-24).reverse().map(x=>({d:x.date,kind:'game',sp:x.sp,pick:x.pick,price:x.price,gl:(()=>{try{return gameLabel(x.sp,x.game);}catch(e){return x.game;}})(),r:x.push?'push':x.hit?'win':'loss'}));
      const P=c.recentp||(c.recent||[]).filter(x=>x&&x.kind==='prop');delete c.recentp;
      c.form=c0.record||null;c.par=postParFeed(c.v,c0.par);{const q=postParSum(c.v);sig.push('t'+q.w+'-'+q.l);}c.record={w:r.w,l:r.l,pu:r.pu,u:r.u,since:first&&first.date>POST_FROM&&CHARS[c.v]&&CHARS[c.v].kid?first.date:POST_FROM};
      c.wk=week(c.v);c.recent=[...G,...P].map((x,i)=>[x,i]).sort((a,b)=>String(b[0].d).localeCompare(String(a[0].d))||a[1]-b[1]).slice(0,12).map(x=>x[0]);return c;});
    if(F.cotd&&F.cotd.v){const c=F.characters.find(x=>x.v===F.cotd.v);if(c)F.cotd={...F.cotd,week:c.wk};}
    const z='|rec:'+sig.join(',');if(typeof F.pbSig==='string')F.pbSig+=z;if(typeof F.betaSig==='string')F.betaSig+=z;}catch(e){console.warn('posted record on the page',e);}return F;}

/* every posted pick whose game has started, for the public app's "Every official pick" (desk/record.js). Nothing that's still sealed. */
function postFile(){const R=postAll(),vs=[...new Set([...CHAR_ORDER,...R.map(x=>x.voice)])].filter(v=>R.some(x=>x.voice===v)),nm=v=>CHARS[v]?charName(v):((typeof POST_SEED!=='undefined'&&POST_SEED.nm)||{})[v]||v;   /* (an heir the family tree hasn't loaded yet still keeps its picks and its name) */
  const par=[];postParAll().forEach((r,k)=>{const[d,v,kd]=k.split('|'),i=vs.indexOf(v);if(i>=0&&r[0]!=='x')par.push([d,i,kd,r[0],r[1],r[2],r[3]]);});par.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]);
  return{v:1,at:Date.now(),from:POST_FROM,ch:vs.map(v=>[v,nm(v),(CHARS[v]||{}).color||'']),par,
  rows:R.map(x=>[x.date,vs.indexOf(x.voice),x.sp,x.game,x.pick,+x.price,x.conf!=null?Math.round(x.conf*100):null,x.push?'p':x.hit===true?'w':x.hit===false?'l':''])};}
let POST_PB=false;
async function postPublish(force){if(POST_PB||!postCanPublish()||(typeof pubStoreOff==='function'&&pubStoreOff()))return null;const F=postFile(),sig=F.rows.length+':'+F.rows.filter(x=>x[7]).length+':'+F.par.length,st=get('d4.offlogpub',{})||{};
  if(!force&&(st.sig===sig||(st.ok&&Date.now()-(+st.ts||0)<20*60e3)))return{ok:true,same:1};POST_PB=true;
  try{const r=await ghPut(POST_FILE,JSON.stringify(F),'Every official pick — '+today());set('d4.offlogpub',{ts:Date.now(),sig,ok:!!(r&&r.ok),n:F.rows.length});return r;}finally{POST_PB=false;}}

/* ── the machine: every official pick, by day, with the running count (Records → Ideology, inside each character) ── */
const postDay=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});}catch(e){return d;}};
const postTxt=s=>`${s.w}-${s.l}${s.pu?'-'+s.pu:''}`,postUt=u=>`${u>0?'+':u<0?'-':''}${Math.abs(+u||0).toFixed(1)}u`;
function postListHtml(v){const R=postOf(v),by={};let run=0;const U={};R.forEach(x=>{(by[x.date]=by[x.date]||[]).push(x);if(x.graded)run+=x.units;U[x.date]=run;});const ds=Object.keys(by).sort().reverse();
  if(!ds.length)return'<div class="sub" style="font-size:10.5px">No official picks posted yet.</div>';
  return`<div class="mono" style="font-size:10.5px;max-height:340px;overflow:auto;-webkit-overflow-scrolling:touch">${ds.map(d=>{const s=postStats(by[d]);return`<div style="margin-top:7px;color:var(--gold)">${postDay(d)} · ${postTxt(s)} · ${postUt(s.u)} <span style="color:var(--mute)">· running ${postUt(U[d])}</span></div>${by[d].map(x=>`<div style="padding:2px 0;border-bottom:1px solid var(--rule);color:${x.push||!x.graded?'var(--mute)':x.hit?'var(--win)':'var(--rust)'}">${x.push?'=':!x.graded?'…':x.hit?'✓':'✗'} ${txtEsc(x.pick)} ${txtEsc(sgnP(x.price))} <span style="color:var(--mute)">${txtEsc((CONF_SP_LAB||{})[x.sp]||x.sp)} ${txtEsc(x.game)}${x.conf!=null?' · said '+Math.round(x.conf*100)+'%':''}</span></div>`).join('')}`;}).join('')}</div>`;}
function postFill(el,v){try{if(!el||!el.open||el.__post)return;el.__post=1;const b=el.querySelector('.post-l');if(b)b.innerHTML=postListHtml(v);}catch(e){console.warn('posted list',e);}}
function postCardHtml(v){const s=postRec(v),q=postParSum(v),L=postLanes(v).filter(x=>x.u>0).slice(0,3),nm=k=>{try{return pubLaneName(k);}catch(e){return k;}};if(!s.n&&!(q.w+q.l))return'';
  return`<div class="sub mono post-r" style="font-size:10.5px;margin-top:4px;line-height:1.6">📜 Official picks <b style="color:var(--chalk)">${postTxt(s)}</b> · ${postUt(s.u)}<br>🎟 Parlays <b style="color:var(--chalk)">${postTxt({...q,pu:q.p})}</b> · ${postUt(q.u)}</div>${L.length?`<div class="mktlab">📈 Best lanes, by units on official picks</div>${L.map(x=>`<div class="mono" style="font-size:10.5px;color:var(--win)">▲ ${txtEsc(nm(x.k))} · ${postTxt({...x,pu:x.p})} · ${postUt(x.u)}</div>`).join('')}`:''}`+(!s.n?'':`<details class="post-d" ontoggle="postFill(this,'${v}')"><summary class="mono" style="font-size:10.5px;color:var(--gold)">📜 Every official pick, as posted (${s.n})</summary><div class="post-l sub" style="font-size:10.5px">…</div></details>`);}
/* the desk together: every character's picks, and each different bet once */
function postDeskHtml(){const R=postAll().filter(x=>CHARS[x.voice]),a=postStats(R),b=postStats(postOnce(R)),d=dayShift(today(),-14),c=postStats(R.filter(x=>x.date>=d));if(!R.length)return'';
  return`<div class="sub mono" id="postDesk" style="font-size:10px;margin:4px 3px 6px;line-height:1.55">📜 Counted as posted since ${postDay(POST_FROM)}: a pick is in only if it was on the public page when its game started, and no rule change moves it. All characters ${postTxt(a)} · ${postUt(a.u)} · last 14 days ${postTxt(c)} · ${postUt(c.u)} · each different bet once ${postTxt(b)} · ${postUt(b.u)}</div>`;}

/* ── wiring ── */
if(typeof window!=='undefined'&&!window.__POST_WIRED__){window.__POST_WIRED__=1;
  if(typeof publicFeedCore==='function'){const PFC9=publicFeedCore;publicFeedCore=function(full,member){return postDecorate(PFC9(full,member));};}
  /* the page is out: write down what was on it. The list is taken before the write starts and only kept when the write lands. */
  if(typeof ghPut==='function'){const GP9=ghPut;ghPut=async function(path,text,msg,repoOver,replace){if(path!==POST_PAGE||repoOver)return GP9.apply(this,arguments);
      let d='',C=null;try{C=postChars();d=C?String(PUB_CHAR_MEMO.k).split('|')[0]:'';}catch(e){}const r=await GP9.apply(this,arguments);
      try{if(r&&r.ok&&C&&C.length&&d&&!(typeof storeDegraded==='function'&&storeDegraded())){set(POST_KEY,postStep(postLog(),d,C,Date.now(),(sp,game)=>{try{return typeof deskStarted==='function'&&!!deskStarted({sp,game});}catch(e){return false;}}));POST_C=null;postParSave();setTimeout(()=>{postPublish(false).catch(e=>console.warn('records file',e));},2500);}}catch(e){console.warn('posted record',e);}
      return r;};}
  /* the ticket rooms count the same tickets (their own saved list only reaches back 60 days) */
  if(typeof cparRecord==='function'){const CR9=cparRecord;cparRecord=function(v,skill){const o=CR9.apply(this,arguments);try{const x=postPar(v)[skill?'suit':'game'];return{...o,w:x.w,l:x.l,u:x.u,lw:x.lw,ll:x.ll};}catch(e){return o;}};}
  if(typeof cpxRecord==='function'){const XR9=cpxRecord;cpxRecord=function(v){const o=XR9.apply(this,arguments);try{const x=postPar(v).props;return{...o,w:x.w,l:x.l,u:x.u,lw:x.lw,ll:x.ll};}catch(e){return o;}};}
  /* two devices keep one log */
  if(typeof syncMergeVal==='function'){const SM9=syncMergeVal;syncMergeVal=function(k,L,R,tomb){if((k===POST_KEY||k===POST_PKEY)&&L&&R){try{const N=L.t>=R.t?L:R,O=N===L?R:L;return(k===POST_KEY?postMerge:postParMerge)(N.v,O.v);}catch(e){}}return SM9.apply(this,arguments);};}}
if(typeof module!=='undefined'&&module.exports)module.exports={postParse,postRes,postStep,postMerge,postOnce,postStats,postParRow,postParMerge,postLane,POST_KEY,POST_PKEY,POST_FROM};
