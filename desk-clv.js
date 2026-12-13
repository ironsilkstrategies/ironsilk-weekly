/* ══ machine v3.5.77 · STRATEGY RESEARCH, STAGE 1 (desk-clv.js) · SHADOW ONLY ══
   Dec 13, Chris: "forensic audit the master eval and explore 1000 strategies … that can improve" it, then "I want that executed now".
   The research (17,784 graded character calls, Nov 7 to Dec 12, plus outside work on betting markets) found four things the Desk can
   start measuring today without moving a single pick. Stage 1 is that measuring. Nothing in this file changes a pick, a confidence,
   a seat, a badge or a record; Stage 2 (using any of it to pick) waits on its forward record and on Chris's yes.
   1 · BEAT THE CLOSE. A call that got a better number than the closing line won 60.3% and made +208u; one that didn't won 52.5% and
       lost 779u. The closing price is the sharpest read there is, so beating it is the earliest honest sign of skill (results need
       hundreds of calls to say the same). Each character and each lane gets a beat-the-close rate. Shadow mark: 150+ calls with a
       close and 55%+ beating it.
   2 · A CALIBRATED CHANCE. The price alone forecast results better than any character's own confidence (Brier .2332 vs .2452), and
       every blend of the two did worse than the price. So the calibrated chance starts at the no-vig price and lets each character
       move it only as far as its own history earned: p = σ(logit(price) + a + b·(logit(own) − logit(price))), a and b fit per
       character and pulled toward 0 (the price) by a prior worth 30 calls. b is shown as "keeps N% of its lean". Each day's fit is
       frozen on that day's first read, so the forward record grades a forecast made before the games.
   3 · SHRUNK LANE RECORDS. The Sniper badge shrinks 30 calls toward a flat 52.4%. For a lane of -400 favorites that is the wrong
       anchor (they need 80% just to break even). Here every lane is shrunk 30 calls toward the break-even of its own prices, and the
       edge left over is what gets shown.
   4 · THE TEST LOG. Every idea the Desk has been tested on is written down with its sample and result. With enough tries, 1 in 20
       will look like an edge by luck alone; the log keeps that count in plain view. */
const STG_FROM='2026-12-13',STG_KEY='d4.clvb',STG_LOG_KEY='d4.trials',STG_VER='3.5.77',STG_START='2026-11-07';
const STG_K=30,STG_SN_N=150,STG_SN_BEAT=0.55,STG_LANE_N=40,STG_FIT_N=150,STG_RIDGE=30;
/* the tests run before this module existed (Dec 12-13 research), so the count starts honest */
const STG_SEED=[
 {d:'2026-12-12',name:'Game start time by team (totals and sides)',n:1701,res:'no split beats chance',pass:false},
 {d:'2026-12-13',name:'Old Unanimous tag (5+ voices, none against)',n:4440,res:'won 65.2% vs 67.0% needed',pass:false},
 {d:'2026-12-13',name:'2+ Snipers in lane on one side',n:27,res:'20-7, +9.4u (thin; shadow tally)',pass:null},
 {d:'2026-12-13',name:'One Sniper alone',n:209,res:'45.9%, -26.1u',pass:false},
 {d:'2026-12-13',name:'Cap seats by own confidence vs biggest favorite',n:312,res:'-15.8u vs -22.1u (own confidence live)',pass:null},
 {d:'2026-12-13',name:'Blend own confidence into the price (7 weights)',n:17784,res:'every blend scored worse than the price',pass:false},
 {d:'2026-12-13',name:'Calls rated 10+ points over the price',n:null,res:'50.8% vs 53.4% implied, -18.7u',pass:false},
 {d:'2026-12-13',name:'Beat the closing line',n:16340,res:'60.3% won, +208u vs 52.5%, -779u',pass:true}];
const stgSig=z=>1/(1+Math.exp(-z));
const stgLogit=p=>{p=Math.min(.98,Math.max(.02,+p));return Math.log(p/(1-p));};
function stgDec(p){p=+p;if(!isFinite(p)||Math.abs(p)<100)return null;return p>0?1+p/100:1+100/-p;}
/* the no-vig chance of a call: the stored market chance, else the price with a typical 2.4% hold taken out */
function stgNv(x){const q=+x.mq;if(isFinite(q)&&q>0&&q<1)return q;const d=stgDec(x.price);return d?Math.min(.97,(1/d)/1.024):null;}
function stgOwn(x){try{const c=typeof coachOk==='function'?coachOk(x):(x.cf!=null?x.cf:x.cfr);return c!=null&&isFinite(+c)&&+c>0&&+c<1?+c:null;}catch(e){return null;}}
function stgLane(x){try{const K=specKeys(x.sp,mkNorm(x.market),x.side,x.price,x.line);return K.type||null;}catch(e){return null;}}
function stgUnits(x){if(x.units!=null&&isFinite(+x.units))return+x.units;const d=stgDec(x.price);return d?(x.hit?d-1:-1):0;}
/* fit a, b by Newton steps on the log loss plus a ridge pull of strength r toward (0,0), i.e. toward the price */
function stgFit(R,r){let a=0,b=0;if(!R.length)return{a,b,n:0};for(let it=0;it<12;it++){let ga=r*a,gb=r*b,haa=r,hab=0,hbb=r;
    R.forEach(o=>{const p=stgSig(o.l+a+b*o.z),g=p-o.y,h=p*(1-p);ga+=g;gb+=g*o.z;haa+=h;hab+=h*o.z;hbb+=h*o.z*o.z;});
    const det=haa*hbb-hab*hab;if(!(det>1e-9))break;const da=(hbb*ga-hab*gb)/det,db=(haa*gb-hab*ga)/det;a-=da;b-=db;if(Math.abs(da)+Math.abs(db)<1e-6)break;}
  return{a:+a.toFixed(4),b:+b.toFixed(4),n:R.length};}
function stgRow(x){const nv=stgNv(x),own=stgOwn(x);if(nv==null||own==null)return null;const l=stgLogit(nv);
  return{l,z:Math.max(-3,Math.min(3,stgLogit(own)-l)),y:x.hit?1:0,nv,own};}
function stgBrier(R,f){if(!R.length)return null;let s=0;R.forEach(o=>{const p=f(o);s+=(p-o.y)*(p-o.y);});return+(s/R.length).toFixed(4);}
function stgApply(F,o){return F?stgSig(o.l+F.a+F.b*o.z):stgSig(o.l);}
function stgAddDays(d,n){const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);}
/* one read of the ledger: o = {isChar(v), isOff(x), badgeOf(v,laneKey), d (today)} → the whole Stage 1 board */
function stgBuild(V,o,prev){const d=o.d;const G=[];(V||[]).forEach(x=>{if(!x||!o.isChar(x.voice)||x.push||x.hit==null)return;
    const dd=String(x.date||'').slice(0,10);if(!dd||dd<STG_START||dd>=d)return;G.push(x);});
  /* 1 · beat the close */
  const nz=()=>({n:0,beat:0,clv:0,u:0,w:0});const add=(a,x)=>{const c=+x.clv;if(!isFinite(c))return;a.n++;if(c>0)a.beat++;a.clv+=c;a.u+=stgUnits(x);if(x.hit)a.w++;};
  const BC={},BL={},ALL=nz(),OFF=nz();G.forEach(x=>{if(x.clv==null)return;add(ALL,x);let off=false;try{off=!!(o.isOff&&o.isOff(x));}catch(e){}if(off)add(OFF,x);
    add(BC[x.voice]=BC[x.voice]||nz(),x);const k=stgLane(x);if(k){const B=BL[x.voice]=BL[x.voice]||{};add(B[k]=B[k]||nz(),x);}});
  const fin=a=>({n:a.n,beat:a.n?+(a.beat/a.n).toFixed(3):null,clv:a.n?+(a.clv/a.n).toFixed(3):null,u:+a.u.toFixed(1),hr:a.n?+(a.w/a.n).toFixed(3):null,
    mark:a.n>=STG_SN_N&&a.beat/a.n>=STG_SN_BEAT?'beats':a.n>=STG_SN_N?'not yet':'thin'});
  const chars={};Object.keys(BC).forEach(v=>{const c=fin(BC[v]);const lanes=Object.entries(BL[v]||{}).filter(([,a])=>a.n>=STG_LANE_N)
      .map(([k,a])=>Object.assign({k,badge:o.badgeOf?o.badgeOf(v,k):null},fin(a))).sort((p,q)=>q.beat-p.beat);chars[v]=Object.assign(c,{lanes});});
  /* 2 · the calibrated chance: a fit per character (pooled for thin ones), checked on the last 7 days it never saw */
  const rows={},pool=[];G.forEach(x=>{const r=stgRow(x);if(!r)return;r.d=String(x.date).slice(0,10);(rows[x.voice]=rows[x.voice]||[]).push(r);pool.push(r);});
  const cut=stgAddDays(d,-7);const fitOf=R=>stgFit(R,STG_RIDGE);
  const poolTr=fitOf(pool.filter(r=>r.d<cut)),test=[],fits={};
  Object.entries(rows).forEach(([v,R])=>{const tr=R.filter(r=>r.d<cut);const Ft=tr.length>=STG_FIT_N?fitOf(tr):poolTr;R.filter(r=>r.d>=cut).forEach(r=>test.push({r,F:Ft}));
    fits[v]=R.length>=STG_FIT_N?fitOf(R):null;});
  const poolF=fitOf(pool);const T=test.map(t=>t.r);
  const check={n:T.length,from:cut,price:stgBrier(T,r=>r.nv),own:stgBrier(T,r=>r.own),cal:test.length?+(test.reduce((s,t)=>{const p=stgApply(t.F,t.r);return s+(p-t.r.y)*(p-t.r.y);},0)/test.length).toFixed(4):null};
  Object.keys(chars).concat(Object.keys(fits)).forEach(v=>{const F=fits[v];const c=chars[v]=chars[v]||fin(nz());c.fit=F?{a:F.a,b:F.b,n:F.n}:null;
    c.keep=F?Math.round(Math.max(-1,Math.min(1.5,F.b))*100):null;});
  /* 3 · lanes shrunk toward the break-even of their own prices */
  const LR={};G.forEach(x=>{const k=stgLane(x),dd=stgDec(x.price);if(!k||!dd)return;const B=LR[x.voice]=LR[x.voice]||{};const a=B[k]=B[k]||{n:0,w:0,u:0,need:0};
    a.n++;if(x.hit)a.w++;a.u+=stgUnits(x);a.need+=1/dd;});
  Object.entries(LR).forEach(([v,B])=>{const L=Object.entries(B).map(([k,a])=>{const need=a.need/a.n,sw=(a.w+STG_K*need)/(a.n+STG_K);
      return{k,n:a.n,w:a.w,u:+a.u.toFixed(1),need:+need.toFixed(3),hr:+(a.w/a.n).toFixed(3),edge:+((sw-need)*100).toFixed(1),badge:o.badgeOf?o.badgeOf(v,k):null};})
      .filter(x=>x.n>=10).sort((p,q)=>q.edge-p.edge);const c=chars[v]=chars[v]||fin(nz());c.shrunk=L;});
  /* the forward record: each day's fits are frozen on that day's first read and graded against the price */
  const P=prev&&prev.v===STG_VER?prev:null;const frozen=Object.assign({},P&&P.frozen||{});
  if(d>=stgFrom()&&!frozen[d]){const f={};Object.entries(fits).forEach(([v,F])=>{if(F)f[v]=[F.a,F.b];});f['*']=[poolF.a,poolF.b];frozen[d]=f;}
  Object.keys(frozen).forEach(k=>{if(k<stgAddDays(d,-60))delete frozen[k];});
  const fw={n:0,price:0,cal:0,off:{n:0,price:0,cal:0}};(V||[]).forEach(x=>{if(!x||!o.isChar(x.voice)||x.push||x.hit==null)return;const dd=String(x.date||'').slice(0,10);
    const F=frozen[dd];if(!F||dd>=d)return;const r=stgRow(x);if(!r)return;const c=F[x.voice]||F['*'];const p=stgSig(r.l+c[0]+c[1]*r.z);
    fw.n++;fw.price+=(r.nv-r.y)**2;fw.cal+=(p-r.y)**2;let off=false;try{off=!!(o.isOff&&o.isOff(x));}catch(e){}if(off){fw.off.n++;fw.off.price+=(r.nv-r.y)**2;fw.off.cal+=(p-r.y)**2;}});
  const fz=a=>({n:a.n,price:a.n?+(a.price/a.n).toFixed(4):null,cal:a.n?+(a.cal/a.n).toFixed(4):null});
  return{v:STG_VER,d,at:Date.now(),from:stgFrom(),graded:G.length,all:fin(ALL),off:fin(OFF),chars,pool:{a:poolF.a,b:poolF.b,n:poolF.n},check,frozen,
    fwd:Object.assign(fz(fw),{off:fz(fw.off)})};}
function stgFrom(){try{return(typeof window!=='undefined'&&window.__STG_FROM__)||STG_FROM;}catch(e){return STG_FROM;}}
/* the calibrated chance of one call (shadow; nothing reads it to pick) */
function stgCal(x,S){S=S||stgState();const r=stgRow(x);if(!r)return null;const c=S&&S.chars&&S.chars[x.voice]&&S.chars[x.voice].fit||S&&S.pool;
  return c?+stgSig(r.l+c.a+c.b*r.z).toFixed(3):+r.nv.toFixed(3);}
/* 4 · the test log */
function trialAll(){let L=[];try{L=(typeof get==='function'?get(STG_LOG_KEY,[]):[])||[];}catch(e){}const seen=new Set(L.map(t=>t.name));return STG_SEED.filter(t=>!seen.has(t.name)).concat(L);}
function trialLog(name,n,res,pass){try{if(!name)return false;const L=(get(STG_LOG_KEY,[])||[]).filter(t=>t.name!==name);
    L.push({d:typeof today==='function'?today():new Date().toISOString().slice(0,10),name:String(name).slice(0,90),n:n==null?null:+n,res:String(res||'').slice(0,120),pass:pass==null?null:!!pass});
    set(STG_LOG_KEY,L.slice(-200));return true;}catch(e){return false;}}
function stgState(){try{return(typeof roGet==='function'?roGet(STG_KEY,null,60e3):get(STG_KEY,null))||null;}catch(e){return null;}}
function stgIsChar(v){try{return!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid&&!(typeof META_VOICES!=='undefined'&&META_VOICES.has(v)));}catch(e){return false;}}
function stgBadgeOf(v,k){try{const L=(sigTable()[v]||[]).find(x=>x.k===k);return L&&L.badge||null;}catch(e){return null;}}
let STG_BUSY=false;
async function stgTick(force){if(STG_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(STG_KEY,null);if(!force&&S0&&S0.v===STG_VER&&S0.d===d&&Date.now()-(S0.at||0)<60*60e3)return S0;STG_BUSY=true;
  try{try{if(typeof deskIdle==='function')await deskIdle(800);}catch(e){}const V=roGet(typeof VOICES_KEY!=='undefined'?VOICES_KEY:'d4.voices',[],30e3)||[];
    const S=stgBuild(V,{d,isChar:stgIsChar,isOff:typeof isOfficial==='function'?isOfficial:null,badgeOf:stgBadgeOf},S0);set(STG_KEY,S);return S;}
  catch(e){console.warn('strategy stage 1',e);return null;}finally{STG_BUSY=false;}}
/* ---------- the Command Deck panel ---------- */
/* b as words: how much of a character's lean over the price its own history backs (a negative b means the lean has pointed the wrong way) */
function stgKeepTxt(k){if(k==null)return'';if(k<=-5)return` · its lean over the price has run backwards (${k}%)`;if(k<5)return' · its lean over the price adds nothing yet';return` · keeps ${k}% of its lean`;}
/* today's official calls: the price's chance beside the calibrated chance (read only) */
function stgToday(S,V,d,isOff){const out=[];(V||[]).forEach(x=>{if(!x||String(x.date||'').slice(0,10)!==d||!stgIsChar(x.voice))return;let off=false;try{off=!!(isOff&&isOff(x));}catch(e){}if(!off)return;
    const r=stgRow(x);if(!r)return;out.push({x,nv:r.nv,cal:stgCal(x,S),own:r.own});});return out.sort((a,b)=>(b.cal-b.nv)-(a.cal-a.nv));}
function stgPct(x){return x==null?'–':(x*100).toFixed(1)+'%';}
function stgHtml(){try{const S=stgState();const e=typeof txtEsc==='function'?txtEsc:String;const nm=v=>{try{return charName(v);}catch(x){return v;}};
    const lab=k=>{try{return prCatLab(k);}catch(x){return k;}};
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    const head=`<h3 style="margin:0 0 4px">📐 Strategy research, Stage 1 <span style="color:var(--mute);font-size:11px">(shadow)</span></h3>`;
    if(!S)return`<div class="tkt" id="stgBoard" style="border-left:3px solid var(--gold)">${head}<div class="sub" style="font-size:10.5px">The first read runs the next time the Desk sits idle.</div></div>`;
    const bc=a=>a&&a.n?`${stgPct(a.beat)} beat the close · ${a.n} calls · won ${stgPct(a.hr)} · ${a.u>=0?'+':''}${a.u}u`:'no calls with a closing line yet';
    const C=Object.entries(S.chars||{}).filter(([,c])=>c.n>=20).sort((p,q)=>(q[1].beat||0)-(p[1].beat||0));
    const mk=c=>c.mark==='beats'?' <b style="color:var(--green,#2e7d32)">beats the close</b>':c.mark==='not yet'?' · not yet':` · thin (${c.n}/${STG_SN_N})`;
    const chars=C.map(([v,c])=>{const L=(c.lanes||[]).slice(0,2).map(l=>`${e(lab(l.k))} ${stgPct(l.beat)} (${l.n})${l.badge==='sniper'&&l.beat<.5?' · Sniper on results, not on price':''}`).join('; ');
        const sh=(c.shrunk||[]).filter(l=>l.n>=25)[0];
        return`${e(nm(v))}: ${stgPct(c.beat)} of ${c.n}${mk(c)}${stgKeepTxt(c.keep)}${L?`<br>&nbsp;&nbsp;best lanes by close: ${L}`:''}${sh?`<br>&nbsp;&nbsp;best lane after shrinking to its own prices: ${e(lab(sh.k))} ${sh.w}-${sh.n-sh.w}, ${sh.edge>=0?'+':''}${sh.edge} pts over the ${stgPct(sh.need)} it needs`:''}`;}).join('<br>');
    let tod='';try{const V=roGet(typeof VOICES_KEY!=='undefined'?VOICES_KEY:'d4.voices',[],30e3)||[];const L=stgToday(S,V,typeof today==='function'?today():S.d,typeof isOfficial==='function'?isOfficial:null);
      tod=L.slice(0,8).map(t=>{const x=t.x,g=String(x.game).split('@');const pk=mkNorm(x.market)==='total'?`${e(x.side)} ${e(x.line)}`:`${e(x.side==='home'?g[1]:g[0])}${mkNorm(x.market)==='spread'?' '+e(x.line):' ML'}`;
        return`${e(nm(x.voice))} · ${String(x.sp).toUpperCase()} ${e(x.game)} ${pk}: price ${stgPct(t.nv)}, own ${stgPct(t.own)}, calibrated ${stgPct(t.cal)}`;}).join('<br>')+(L.length>8?`<br>and ${L.length-8} more`:'');}catch(err){}
    const ck=S.check||{};const fw=S.fwd||{};const T=trialAll();const tn=T.length,lucky=(tn/20).toFixed(1);
    const fwTxt=a=>a&&a.n?`price ${a.price} · calibrated ${a.cal} over ${a.n} calls (lower is better)`:'no graded calls yet';
    return`<div class="tkt" id="stgBoard" style="border-left:3px solid var(--gold)">${head}
    <div class="sub" style="font-size:10.5px">Last read ${e(S.d)} over ${S.graded} graded calls. Nothing here changes a pick, a seat, a badge or a record. Using any of it to pick waits on its forward record from ${e(S.from)}.</div>
    ${row('Beat the close, every character call',bc(S.all))}${row('Official calls',bc(S.off))}
    ${row('By character (mark: '+STG_SN_N+'+ calls, '+Math.round(STG_SN_BEAT*100)+'%+ beating the close)',chars||'no character has 20 calls with a close yet')}
    ${row('Today\'s official calls, read only',tod||'none yet')}
    ${row('Calibrated chance, last 7 days it never saw',ck.n?`price ${ck.price} · characters' own ${ck.own} · calibrated ${ck.cal} over ${ck.n} calls (Brier, lower is better)`:'not enough calls yet')}
    ${row('Calibrated chance, forward from '+e(S.from),fwTxt(fw)+(fw.off&&fw.off.n?`<br>Official only: ${fwTxt(fw.off)}`:''))}
    ${row('Test log',`${tn} ideas tested so far; at that count about ${lucky} would look like an edge by luck alone.<br>`+T.slice(-6).map(t=>`${e(t.d)} · ${e(t.name)}${t.n?` (${t.n})`:''}: ${e(t.res)}${t.pass===true?' ✓':t.pass===false?' ✗':' ·'}`).join('<br>'))}</div>`;}catch(err){return'';}}
if(typeof window!=='undefined'&&!window.__STG_WIRED__){window.__STG_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER4=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=stgHtml();}catch(e){}return ER4()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{stgTick().catch(()=>{});},240e3));setInterval(()=>{stgTick().catch(()=>{});},60*60e3);}}
