/* ══ machine v3.5.94 · THE CONTEXT CHECK, A SHADOW READ ON PROPS (desk-ctx.js) ══
   Dec 22, Chris: "there are many factors in the game that no one talks about that we want to incorporate into how we predict games…
   Injuries, how much time a player plays per game… who's the matchup… how Steph and the warriors blow people out so bad that he
   misses some of his props due to sitting most every 4th quarter".
   What the replay found (his synced prop ledger Dec 3–21, one row per player, stat and line; NBA.com box scores Nov 1–Dec 21,
   7,562 player lines; the market line each game was judged against):
   · College props on a big underdog are the one clear leak. NCAAB, the player's team a dog by 10+: 61-31 (66.3%) against the
     model's 80.7%; every other NCAAB prop 81.1% against 79.7%. It's below the model at every cut from 8 to 16 points and in both
     halves of the month, though two blowouts carry part of it (36 games). NCAAF dogs by 14+: 7-8, too few to judge.
   · NBA blowout risk is real but rare: players who average 32+ minutes lost 2.9 minutes (±0.8) when the line was 13+ points, in
     both halves (43 games); a 20-point final cost 3.8 minutes. Props in 13+ games ran 72% vs the model's 78%, but the halves flip.
   · An NBA teammate from the top 3 in minutes out: scoring overs went 64-5 (92.8%) vs the model's 78.4%; the stars played
     +0.7 minutes and scored +1.25 points more than usual (129 games). A lean, both halves the same way.
   · The opponent's top-3 player out: stars played 1.5 fewer minutes and scored 1.9 fewer points (159 games, both halves);
     props 81.6% vs 84.6% on the rest. A lean.
   · What the market already prices: NBA sides with a top-3 player out went 48-48 against the spread; back-to-backs moved
     minutes by nothing that beats chance; minutes trends were noise; no free feed says who guards whom.
   This module tagged calls and kept a record per tag; since 3.5.104 the situations that held move the live prop reads (below). Live tags are taken
   from today's injury report and the market line the judge stored, both known before the game, and frozen the first time a call
   is seen. The NCAAB dog tag is also replayed after the fact for the days before CCH_FROM (the line was known before the game).
   Prop calls carry no price, so every record here is the hit rate against the model's own %, not units. */
const CCH_KEY='d4.ctx',CCH_FROM='2026-12-23',CCH_VER='3.5.104',CCH_JUDGE=60;
/* the player's team is an underdog by at least this many points → "dog" (skip); NBA a 13+ line either way → "blowout" (caution) */
const CCH_DOG={ncaab:10,ncaaf:14},CCH_BLOW={nba:13},CCH_STAR_MIN=30,CCH_TOP=3;
const CCH_SCORING=new Set(['pts','pra','pr','pa','fg3']);
const CCH_TAGS={dog:{lab:'Big underdog (college)',verdict:'skip'},blowout:{lab:'Blowout line 13+ (NBA starter)',verdict:'caution'},
  mate:{lab:'Teammate top-3 out, new (NBA scoring)',verdict:'boost'},oppout:{lab:'Opponent top-3 out (NBA starter)',verdict:'caution'},
  mateold:{lab:'Teammate top-3 out 2+ weeks (NBA scoring)',verdict:'none'}};
/* v3.5.102 · Dec 24, Chris: "Anthony Edward's is out so you'd think everybody on the team especially lamelo would have to step up".
   Edwards played Oct 21–26 and has been out since, so LaMelo's 24 games are already the stepped-up version. On Dec 23 the old rule
   tagged 204 of 559 NBA props "teammate out": when the teammate had played in the last two weeks they hit 76.8% vs the model's 75.9%,
   when he'd been out longer (Edwards, Chet, Jalen Williams, Cade, Dame) 64.4% vs 75.5%. So "mate" now means a new absence (played in
   the last CCH_FRESH days); an older one gets its own tag, "mateold", and its own record. Rows already tagged stay as they were. */
const CCH_FRESH=14;
/* the last day a player played (yymmdd as a number) from his game log, or null when the log isn't on file */
function cchLast(p){try{const r=p&&p.r;if(!Array.isArray(r)||!r.length)return p&&p.gl?+p.gl:null;let m=0;r.forEach(x=>{if(Array.isArray(x)&&+x[0]>m)m=+x[0];});return m||null;}catch(e){return null;}}
const cchYmd=d=>{const m=String(d||'').match(/^\d{2}(\d{2})-(\d{2})-(\d{2})/);return m?+(m[1]+m[2]+m[3]):null;};
function cchFreshCut(td){try{const t=new Date(String(td).slice(0,10)+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-CCH_FRESH);return cchYmd(t.toISOString());}catch(e){return null;}}
/* the player's team's expected margin from a stored judge day ({gid:{game:'A@H',w:[{src:'market',a,h}]}}) or a closes day
   ({'sp|A@H':{spread:{home:{cl}}}}); + = favored. null = no line on file */
function cchMargin(sp,team,J,CLd){try{for(const g of Object.values(J||{})){if(!g||!g.game)continue;const [a,h]=String(g.game).split('@');if(team!==a&&team!==h)continue;
      const w=(g.w||[]).find(x=>x&&x.src==='market');if(w&&isFinite(+w.h)&&isFinite(+w.a)){const mh=(+w.h)-(+w.a);return +(team===h?mh:-mh).toFixed(2);}}
    for(const [k,g] of Object.entries(CLd||{})){const [s,game]=k.split('|');if(s!==sp||!game)continue;const [a,h]=game.split('@');if(team!==a&&team!==h)continue;
      const cl=g&&g.spread&&g.spread.home&&g.spread.home.cl;if(cl==null||!isFinite(+cl))continue;const mh=-(+cl);return +(team===h?mh:-mh).toFixed(2);}
  }catch(e){}return null;}
/* a team's top players by minutes a game from the player numbers ({id:{name,team,s:{min:{sum,gp}}}}), most first */
function cchTopMin(P,team,k){const L=[];Object.values(P||{}).forEach(x=>{if(!x||x.team!==team)return;const m=x.s&&x.s.min;if(!m||!(m.gp>=3))return;L.push({name:x.name,mpg:m.sum/m.gp,p:x});});
  return L.sort((a,b)=>b.mpg-a.mpg).slice(0,k||CCH_TOP);}
const cchNm=s=>String(s||'').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
/* the tags for one call. c = {sp,player,team,k,side}; x = {mm, mpg, mateOut:[names], oppOut:[names]} */
function cchTags(c,x){x=x||{};const T=[];const over=(c.side||'over')!=='under';const mm=x.mm;
  if(CCH_DOG[c.sp]&&mm!=null&&mm<=-CCH_DOG[c.sp])T.push('dog');
  if(c.sp==='nba'){const star=(x.mpg||0)>=CCH_STAR_MIN;
    if(CCH_BLOW.nba&&mm!=null&&Math.abs(mm)>=CCH_BLOW.nba&&star&&over)T.push('blowout');
    if(over&&CCH_SCORING.has(c.k)&&(x.mateOut||[]).length)T.push('mate');
    else if(over&&CCH_SCORING.has(c.k)&&(x.mateOld||[]).length)T.push('mateold');
    if(star&&over&&(x.oppOut||[]).length)T.push('oppout');}
  return T;}
/* everything cchTags needs for one call today, from the live feeds (each argument is a reader so tests can stand in) */
function cchContext(c,R){const x={mm:null,mpg:null,mateOut:[],mateOld:[],oppOut:[]};try{x.mm=cchMargin(c.sp,c.team,R.judge(c.sp),R.closes());
    if(c.sp!=='nba')return x;const P=R.players(c.sp);const me=Object.values(P||{}).find(p=>p&&cchNm(p.name)===cchNm(c.player));
    if(me&&me.s&&me.s.min&&me.s.min.gp)x.mpg=+(me.s.min.sum/me.s.min.gp).toFixed(1);
    const outs=cchTopMin(P,c.team,CCH_TOP+1).filter(p=>cchNm(p.name)!==cchNm(c.player)).slice(0,CCH_TOP).filter(p=>R.out(c.sp,p.name));
    const cut=R.day?cchFreshCut(R.day):null;const fresh=p=>{if(cut==null)return true;const l=cchLast(p.p);return l==null||l>=cut;};
    x.mateOut=outs.filter(fresh).map(p=>p.name);x.mateOld=outs.filter(p=>!fresh(p)).map(p=>p.name);
    const opp=R.opp(c.sp,c.team);if(opp)x.oppOut=cchTopMin(P,opp,CCH_TOP).filter(p=>R.out(c.sp,p.name)).map(p=>p.name);}catch(e){}return x;}
/* one row per player, stat, line and side for a day (the characters call the same prop many times) */
const cchKey=c=>[c.sp,cchNm(c.player),c.k,c.thr,c.side||'over'].join('|');
/* fold today's calls into the state: a prop is tagged the first time it's seen and never re-tagged */
function cchSnap(S,calls,td,R){const D=S.days[td]||(S.days[td]={rows:{}});(calls||[]).forEach(c=>{if(!c||!c.player)return;const k=cchKey(c);const r=D.rows[k];
    if(r){if(r.ps.length<12&&!r.vs.includes(c.voice)){r.ps.push(+c.p);r.vs.push(c.voice);}return;}
    const x=cchContext(c,R);D.rows[k]={sp:c.sp,player:c.player,team:c.team,k:c.k,thr:c.thr,side:c.side||'over',ps:[+c.p],vs:[c.voice],mm:x.mm,mpg:x.mpg,
      mateOut:x.mateOut,...(x.mateOld&&x.mateOld.length?{mateOld:x.mateOld}:{}),oppOut:x.oppOut,tags:cchTags(c,x),at:Date.now()};});return D;}
/* after-the-fact replay of the line-based tags for days before the forward record (the line was known before tip) */
function cchReplay(L,d,J,CLd){const rows={};(L||[]).forEach(c=>{if(!c||c.d!==d||!CCH_DOG[c.sp])return;const k=cchKey(c);const r=rows[k];
    if(r){r.ps.push(+c.p);return;}const mm=cchMargin(c.sp,c.team,(J||{})[c.sp],CLd);rows[k]={sp:c.sp,player:c.player,team:c.team,k:c.k,thr:c.thr,side:c.side||'over',
      ps:[+c.p],mm,tags:cchTags(c,{mm}),replay:1};});return{rows};}
/* grade rows from the graded prop ledger (any voice: the prop's outcome is the same) */
function cchGrade(D,L,d){const H={};(L||[]).forEach(c=>{if(c&&c.d===d&&(c.hit===true||c.hit===false))H[cchKey(c)]=c.hit;});
  Object.entries(D.rows||{}).forEach(([k,r])=>{if(r.hit==null&&k in H)r.hit=H[k];});return D;}
function cchRec(rows){const a={n:0,w:0,p:0};(rows||[]).forEach(r=>{if(r.hit!==true&&r.hit!==false)return;const p=(r.ps||[]).reduce((s,v)=>s+v,0)/Math.max(1,(r.ps||[]).length);
    a.n++;a.p+=p;if(r.hit)a.w++;});return a;}
function cchRecTxt(a){if(!a||!a.n)return'no graded props yet';const gap=(a.w-a.p)/a.n*100;
  return`${a.w}-${a.n-a.w} · hit ${(a.w/a.n*100).toFixed(1)}% vs the model's ${(a.p/a.n*100).toFixed(1)}% (${gap>=0?'+':''}${gap.toFixed(1)})`;}
/* records per tag (and untagged) over days from..to; replay=true counts only replayed days, false only forward days */
function cchTally(S,from,to,replay){const by={none:[]};Object.keys(CCH_TAGS).forEach(t=>by[t]=[]);
  Object.entries(S&&S.days||{}).forEach(([d,D])=>{if(d<from||(to&&d>to))return;Object.values(D.rows||{}).forEach(r=>{if(!!r.replay!==!!replay)return;
      if(!r.tags||!r.tags.length)by.none.push(r);else r.tags.forEach(t=>{if(by[t])by[t].push(r);});});});
  const out={};Object.entries(by).forEach(([t,L])=>out[t]=cchRec(L));return out;}
/* one pass: replay the old days once, snapshot today, grade everything */
function cchStep(S0,L,J,CL,calls,td,R,o){o=o||{};const S={from:o.from||CCH_FROM,ver:CCH_VER,at:Date.now(),days:Object.assign({},S0&&S0.days||{})};
  const days=[...new Set((L||[]).map(c=>c&&c.d).filter(Boolean))].sort();
  days.forEach(d=>{if(d>=S.from||d>=td)return;if(S.days[d]&&S.days[d].replayed)return;const JJ={};Object.keys(CCH_DOG).forEach(sp=>JJ[sp]=((J||{})[sp]||{})[d]);
    const r=cchReplay(L,d,JJ,(CL||{})[d]);r.replayed=1;S.days[d]=r;});
  if(td>=S.from&&R)cchSnap(S,calls,td,R);
  Object.entries(S.days).forEach(([d,D])=>cchGrade(D,L,d));
  const keep=Object.keys(S.days).sort();while(keep.length>45)delete S.days[keep.shift()];return S;}
function cchState(){try{return(typeof roGet==='function'?roGet(CCH_KEY,null,60e3):get(CCH_KEY,null))||null;}catch(e){return null;}}
let CCH_BUSY=false;
function cchReaders(td){const J={};return{day:td,judge:sp=>{if(!(sp in J)){try{J[sp]=((roGet('d4.'+sp+'judge',{},60e3)||{})[td])||{};}catch(e){J[sp]={};}}return J[sp];},
  closes:()=>{try{return((roGet(typeof CLOSES_KEY!=='undefined'?CLOSES_KEY:'d4.closes',{},60e3)||{})[td])||{};}catch(e){return{};}},
  players:sp=>{try{return pstDb(sp).p;}catch(e){return{};}},
  out:(sp,name)=>{try{return rsOut(rsInjury(sp,name));}catch(e){return false;}},
  opp:(sp,team)=>{try{const o=cpropOpp(sp,team);return o&&o.opp;}catch(e){return null;}}};}
async function cchTick(force){if(CCH_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const td=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(CCH_KEY,null);if(!force&&S0&&S0.td===td&&Date.now()-(S0.at||0)<30*60e3)return S0;CCH_BUSY=true;
  try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}
    const L=roGet(typeof CPROP_KEY!=='undefined'?CPROP_KEY:'d4.charprops',[],30e3)||[];const J={};Object.keys(CCH_DOG).forEach(sp=>{try{J[sp]=roGet('d4.'+sp+'judge',{},60e3)||{};}catch(e){J[sp]={};}});
    const CL=roGet(typeof CLOSES_KEY!=='undefined'?CLOSES_KEY:'d4.closes',{},30e3)||{};
    let calls=[];try{calls=typeof cpropToday==='function'?cpropToday():[];}catch(e){}
    const S=cchStep(S0,L,J,CL,calls,td,cchReaders(td));S.td=td;set(CCH_KEY,S);return S;}
  catch(e){console.warn('context check',e);return null;}finally{CCH_BUSY=false;}}
/* ══ v3.5.104 · Dec 24, 11:24 AM, Chris: "I don't want to wait… we are mid season… if it's got a working situation then it should be live".
   The situations the replay measured in the real box scores now move the live prop reads (every character's %, the Judge's blend too):
   · NCAAB, the player's team a 10+ point underdog in the market line the Judge stored: the model said 80.7%, they hit 66.3% (61-31), so
     the % is pulled most of the way back toward even (×0.55 of its distance from 50%). Almost none of those clear 70% any more: skipped.
   · NBA, a player who plays 30+ minutes:
       a top-3 teammate out NEW (played in the last 14 days): +0.7 minutes, +1.25 points (129 games);
       a 13+ point line: −2.9 minutes, and the points those minutes carry (43 games, both halves);
       the opponent's top-3 player out: −1.5 minutes, −1.9 points (159 games, both halves).
     Points move the points (and the points inside pts+reb, pts+ast, pts+reb+ast; threes with them); minutes move everything else.
   Not used, because they don't hold: NBA sides with a star out (48-48 against the spread: the market has it), back-to-backs, minutes
   trends, foul trouble, NCAAF dogs (7-8, too few). The Context check above keeps its tag record, now on props that already carry this. */
const CCH_LIVE={dogShrink:0.55,mate:{dm:0.7,dp:1.25},blow:{dm:-2.9},opp:{dm:-1.5,dp:-1.9}};
const CCH_PTS=new Set(['pts','pra','pr','pa']);
/* what a call's context does to it: {dm, dp, shrink, why[]} (pure: tests call it) */
function cchAdjust(sp,k,x,mpg){const A={dm:0,dp:0,shrink:1,why:[]};x=x||{};
  if(sp==='ncaab'&&x.mm!=null&&x.mm<=-CCH_DOG.ncaab){A.shrink=CCH_LIVE.dogShrink;A.why.push(`team a ${Math.abs(x.mm)}-pt dog`);}
  if(sp==='nba'&&(mpg||0)>=CCH_STAR_MIN){
    if((x.mateOut||[]).length&&(CCH_PTS.has(k)||k==='fg3')){A.dm+=CCH_LIVE.mate.dm;A.dp+=CCH_LIVE.mate.dp;A.why.push(`${x.mateOut[0]} out`);}
    if(x.mm!=null&&Math.abs(x.mm)>=CCH_BLOW.nba){A.dm+=CCH_LIVE.blow.dm;A.blow=1;A.why.push(`${Math.abs(x.mm)}-pt line, starters sit late`);}
    if((x.oppOut||[]).length){A.dm+=CCH_LIVE.opp.dm;A.dp+=CCH_LIVE.opp.dp;A.why.push(`${x.oppOut[0]} out for them`);}}
  return A;}
/* one mean under that context. ptsMu: his points projection; mpg: his minutes */
function cchMean(k,mean,A,ptsMu,mpg){if(mean==null||!isFinite(mean))return mean;const fm=mpg>0?Math.max(0.5,(mpg+A.dm)/mpg):1;
  let dp=A.dp;if(A.blow&&ptsMu>0&&mpg>0)dp+=CCH_LIVE.blow.dm*ptsMu/mpg;   /* a blowout's lost minutes take their points with them */
  if(k==='pts')return Math.max(0,mean+dp);
  if(k==='fg3')return Math.max(0,mean*(ptsMu>0?Math.max(0.5,1+dp/ptsMu):1));
  if(CCH_PTS.has(k)){const sh=ptsMu>0&&mean>0?Math.min(1,ptsMu/mean):0.6;return Math.max(0,mean*(1-sh)*fm+mean*sh+dp);}
  return Math.max(0,mean*fm);}
let CCH_LV={ts:0,td:'',R:null,m:new Map()};
function cchLiveCtx(sp,name,team,k){const td=typeof today==='function'?today():'';if(CCH_LV.td!==td||Date.now()-CCH_LV.ts>60e3)CCH_LV={ts:Date.now(),td,R:cchReaders(td),m:new Map()};
  const key=sp+'|'+name;if(CCH_LV.m.has(key))return CCH_LV.m.get(key);let x=null;try{x=cchContext({sp,player:name,team,k:'pts'},CCH_LV.R);}catch(e){}CCH_LV.m.set(key,x);return x;}
function cchApply(sp,name,k,thr,BR,R){if(!R||!R.J||(sp!=='nba'&&sp!=='ncaab'))return R;const J=R.J;const x=cchLiveCtx(sp,name,J.team,k);if(!x)return R;
  const A=cchAdjust(sp,k,x,x.mpg);if(A.shrink===1&&!A.dm&&!A.dp)return R;
  let ptsMu=null;try{const P=pstProj(sp,name,'pts');ptsMu=P?P.mu:null;}catch(e){}const mpg=x.mpg||0;const r=R.r,M=J.match||{m:1};
  if(A.dm||A.dp){const at=mean=>{const m2=cchMean(k,mean,A,ptsMu,mpg);return m2==null?null:cpropPAt(J,m2,thr);};
    r.Sim=at(J.mu);r['Most common']=at(J.season);r.Trends=at(J.trend);if(r.Coach!=null)r.Coach=at(J.mu*(M.m||1));
    BR=BR||cpropBrier();let sw=0,s_=0;['Sim','Most common','Trends','Coach'].forEach(v=>{if(r[v]==null)return;const w=1/(BR[v]+0.02);sw+=w;s_+=w*r[v];});r.Judge=sw?s_/sw:null;}
  if(A.shrink!==1)Object.keys(r).forEach(v=>{if(r[v]!=null)r[v]=0.5+(r[v]-0.5)*A.shrink;});
  Object.keys(r).forEach(v=>{if(r[v]!=null)r[v]=Math.max(0.001,Math.min(0.999,r[v]));});
  J.ctx={why:A.why,dm:A.dm,dp:A.dp,shrink:A.shrink};if(J.match&&A.why.length)J.match={...J.match,why:[J.match.why,...A.why].filter(Boolean).join(' · ')};return R;}
/* ---------- the Command Deck panel ---------- */
function cchLogHtml(){try{const S=cchState();const e=typeof txtEsc==='function'?txtEsc:String;
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    const head=`<h3 style="margin:0 0 4px">🧭 Context check <span style="color:var(--mute);font-size:11px">(shadow, props)</span></h3>`;
    const rule=`Live since 3.5.104: a college player on a ${CCH_DOG.ncaab}+ point underdog has his % pulled back toward even, and an NBA 30-minute player's projection moves for a new top-3 teammate absence (+0.7 min, +1.25 pts), a ${CCH_BLOW.nba}+ point line (−2.9 min) and the opponent's top-3 player out (−1.5 min, −1.9 pts). Tags each prop call with what the box score hides: a college player on a ${CCH_DOG.ncaab}+ point underdog (skip), an NBA starter in a ${CCH_BLOW.nba}+ point line (caution), an NBA teammate from the top ${CCH_TOP} in minutes newly out, played in the last ${CCH_FRESH} days (boost on scoring overs; out longer is already in his averages and keeps its own record), the opponent's top-${CCH_TOP} player out (caution). The tags themselves keep a record.`;
    const back=row('Replay, Dec 3 to 21 (not proof)','College props, team a big dog (NCAAB 10+, NCAAF 14+): 68-39 (63.6%) vs the model\'s 80.0% · every other college prop 80.1% vs 79.3%<br>NBA scoring overs with a top-3 teammate out: 64-5 (92.8%) vs 78.4%<br>NBA starters, 13+ line: 2.9 fewer minutes (43 games) · opponent top-3 out: 1.5 fewer minutes, 1.9 fewer points');
    if(!S)return`<div class="tkt" id="ctxCheck" style="border-left:3px solid var(--teal,#2dd4bf)">${head}<div class="sub" style="font-size:10.5px">${rule} The first read runs the next time the Desk sits idle.</div>${back}</div>`;
    const fw=cchTally(S,S.from,null,false),rp=cchTally(S,'0000',null,true);
    const lines=Object.entries(CCH_TAGS).map(([t,m])=>row(`${m.lab} · ${m.verdict}`,cchRecTxt(fw[t])+(fw[t].n&&fw[t].n<CCH_JUDGE?` (${fw[t].n}/${CCH_JUDGE})`:''))).join('');
    const td=S.td&&S.days[S.td];const tagged=td?Object.values(td.rows||{}).filter(r=>r.tags&&r.tags.length):[];
    const todayTxt=td?(tagged.length?tagged.slice(0,8).map(r=>`${e(r.player)} (${e(r.team)}) ${e(r.thr)}+ ${e(r.k)} · ${r.tags.map(t=>CCH_TAGS[t].verdict).join(', ')}${r.hit===true?' ✓':r.hit===false?' ✗':''}`).join('<br>')+(tagged.length>8?`<br>+${tagged.length-8} more`:''):'no prop carries a tag'):'';
    return`<div class="tkt" id="ctxCheck" style="border-left:3px solid var(--teal,#2dd4bf)">${head}
    <div class="sub" style="font-size:10.5px">${rule} Forward record from ${e(S.from)}, one row per player, stat and line, judged at ${CCH_JUDGE} graded props a tag. Props carry no price, so this is hit rate against the model's %, not units.</div>
    ${lines}${row('No tag',cchRecTxt(fw.none))}${rp.dog.n?row('College big underdog, replayed on this device',cchRecTxt(rp.dog)+' · rest '+cchRecTxt(rp.none)):''}
    ${td?row('Today, '+e(S.td),todayTxt):''}${back}</div>`;}catch(err){return'';}}
if(typeof window!=='undefined'&&!window.__CCH_WIRED__){window.__CCH_WIRED__=1;
  if(typeof cpropReads==='function'){const CR0=cpropReads;cpropReads=function(sp,name,k,thr,BR){const R=CR0(sp,name,k,thr,BR);try{return cchApply(sp,name,k,thr,BR,R);}catch(e){return R;}};}
  if(typeof engineRoomHtml==='function'){const ER5=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=cchLogHtml();}catch(e){}return ER5()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{cchTick().catch(()=>{});},230e3));setInterval(()=>{cchTick().catch(()=>{});},30*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={cchAdjust,cchMean,cchApply,CCH_LIVE,cchMargin,cchTopMin,cchTags,cchLast,cchFreshCut,cchContext,cchSnap,cchReplay,cchGrade,cchRec,cchTally,cchStep,CCH_DOG,CCH_BLOW};
