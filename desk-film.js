/* ═══════════════════════════════════════════════════════════════════════════
   machine v3.5.64 · THE FILM ROOM (part of the Retreat) and THE LINE CHECK (testing quietly).
   Dec 7, 12:54 AM, Chris: "It should've been able to research the data history and records and scores etc to create their best versions of
   themselves in a very in depth generative critical think way…". Then: "Build it" (the Film Room) and "Test it quietly first" (the line check).

   The Retreat picks a walk from six written rules. The Film Room has each character study its own film instead and write its own rules:
     · SITUATIONS: every lane it plays (sport, bet type, favorite/dog, over/under, home/road), every moneyline price band, every confidence
       band, how far the Sim sat from the market, and every situation the machine tags at lock time (back-to-backs, rest, 3-in-4s, goalies,
       quarterbacks, talent, mismatches, head-to-head, key numbers, altitude, weather), alone and in pairs.
     · ITS SCORES: its own predicted finals against the real ones (does it run high on totals, does it overrate home teams), and whether it
       loses when it picks against its own score call.
     · THE MARKET: what happened when the line moved against it before game time, and when it moved its way.
     · ITS CONFIDENCE: what it said against what hit, band by band.
   CRITICAL, NOT CREDULOUS: every idea is found on the older 70% of its graded days and must hold on the newest 30%, which it never saw.
   Before that it has to clear a false-discovery bar across everything it tried (Benjamini–Hochberg at 10%: test a hundred spots and a few
   look brilliant by luck), 30+ calls and a 5% return either way. An idea that flips or fades on the new days is written down as noise, not
   used. What survives becomes its BEST VERSION: the fixes added one at a time only while they help on the older days, never in a Sniper or
   Steady lane, never skipping more than half its calls, never making it copy its twin more than 3 points more. Then the Retreat's own
   lines decide: 14 days forward with nothing live changing; adopted only if the calls it would have skipped lost 3+ units over 12+ calls;
   dropped at −3u; reverted at −5u after adoption; a dropped fix rests 28 days. The Brain takes notes only. Records never move: an adopted
   fix only touches calls dated after the day it was adopted.

   THE LINE CHECK: a cast-wide idea from the same study. On Nov 2–Dec 6, calls the market moved against before game time lost 9.6% (−517u
   on 5,377); calls that beat the close made +43u. From the Dec 7 card every official pick gets a quiet verdict once its close is in:
   passed (the line held or came its way) or failed (it moved against it). Nothing on the card changes; the Observatory keeps the score.

   State: d4.film (local, like d4.retreat). Pure parts (frRow, frSpecs, frMatch, frPockets, frScoreStudy, frMarket, frConf, frBest,
   frEvalSet, frStep, frWriteUp, lcSplit, frBH) take plain data so Node can test them.
   ═══════════════════════════════════════════════════════════════════════════ */

const FR_KEY='d4.film',FR_SPLIT=0.7,FR_MIN_N=30,FR_HOLD_N=10,FR_HOLD_ROI=0.03,FR_Q=0.10,FR_ROI=0.05,FR_MAX_SHARE=0.5,FR_TWIN_TOL=0.03,FR_STORY_MAX=12,FR_COOL=28;
const FR_TRIAL_DAYS=14,FR_ADOPT_U=3,FR_DROP_U=-3,FR_REVERT_U=-5,FR_MIN_PASS=12,FR_SC_MIN=60,FR_SC_PTS=1.5,FR_FILM_EVERY=7,FR_LEAD_P=0.01,FR_LEAD_ROI=0.10;
const FR_WATCH=new Set(['Brain']),LC_FROM='2026-12-07';
const FR_SP={nba:'NBA',ncaab:'NCAAB',nhl:'NHL',nfl:'NFL',ncaaf:'college football',mlb:'MLB',wnba:'WNBA'};
const FR_MK={ml:'moneylines',spread:'spreads',total:'totals'},FR_MK1={ml:'moneyline',spread:'spread',total:'total'};
const FR_ROLE={fav:'favorites',dog:'dogs',over:'overs',under:'unders',pk:"pick'ems"},FR_VENUE={home:'at home',road:'on the road'};
const FR_BASIC=new Set(['home','road','fav','dog','over','under']);
/* a totals call has no "my team", so only the game's own situations count there */
const FR_GAME_TAGS=new Set(['hitot','lotot','dome','wind15','cold32','altitude','divgame','confgame','nonconf']);
/* the situations, in the words desk-voice.js uses for them, from the picked side's point of view */
const FR_TAG={b2b:'my team played last night',oppb2b:'the other team played last night',restedge:'my team is rested and theirs isn\'t','3in4':'my team is on its 3rd game in 4 nights',
  opp3in4:'the other team is on its 3rd game in 4 nights',road3:'my team is on its 3rd straight road game',shortweek:'my team is on a short week',oppshort:'the other team is on a short week',
  offbye:'my team is off a bye',oppoffbye:'the other team is off a bye',restplus:'my team has 3+ extra days of rest',hot5:'my team has won 4 of its last 5',cold5:'my team has won 1 or fewer of its last 5',
  divgame:'it\'s a division game',confgame:'it\'s a conference game',nonconf:'it\'s a non-conference game',homedog:'my team is a home dog',roadfav:'my team is a road favorite',
  westearly:'my team is a West Coast team in an early start',westnight:'my team is a West Coast team at night in the East',eastnight:'my team is an East Coast team at night out West',
  'talent+':'my team has the talent edge','talent-':'the other team has the talent edge','mismatch+':'my team owns a mismatch','mismatch-':'the other team owns a mismatch',
  qbstar:'my quarterback is top 5%',qbbust:'my quarterback is bottom 5%',oppqbstar:'their quarterback is top 5%',oppqbbust:'their quarterback is bottom 5%',qbfading:'my quarterback is fading',
  goaliestar:'my goalie is top 20%',goaliebust:'my goalie is bottom 20%',oppgoaliestar:'their goalie is top 20%',oppgoaliebust:'their goalie is bottom 20%',
  pythlucky:'my team has won more than its scoring says',pythunlucky:'my team has won less than its scoring earned',h2hedge:'my team leads the head-to-head',h2hfade:'my team trails the head-to-head',
  wind15:'the wind is 15+ mph',cold32:'it\'s 32° or colder',dome:'it\'s indoors',key3:'the spread sits on the 3',key7:'the spread sits on the 7',bigline:'the spread is 10+',hitot:'the total is high',lotot:'the total is low',
  bigfav:'my team is −200 or shorter',longdog:'my team is +200 or longer',altitude:'it\'s played at altitude',defedge:'my team has the defensive edge',offedge:'my team has the offensive edge'};
const frDay=d=>String(d||'').slice(0,10);
const frDays=(a,b)=>Math.round((Date.parse(frDay(b)+'T12:00:00Z')-Date.parse(frDay(a)+'T12:00:00Z'))/864e5);
const frShift=(d,n)=>{const x=new Date(frDay(d)+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const frShort=d=>{const x=new Date(frDay(d)+'T12:00:00Z');return isFinite(x)?x.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';};
const frDec=p=>+p>0?1+p/100:1+100/Math.abs(+p);
const frU=u=>(u>0?'+':u<0?'−':'')+Math.abs(+u||0).toFixed(1)+'u';
const frPct=p=>p==null||!isFinite(+p)?'—':Math.round(+p*100)+'%';
const frPB=p=>p<=-200?'m200':p<=-150?'m150':p<=-111?'m111':p<=110?'even':p<=150?'p111':p<=250?'p151':'p251';
const FR_PB={m200:'priced −200 or shorter',m150:'priced −150 to −199',m111:'priced −111 to −149',even:'priced −110 to +110',p111:'priced +111 to +150',p151:'priced +151 to +250',p251:'priced +251 or longer'};
const frCB=c=>c<0.5?'c00':c<0.55?'c50':c<0.6?'c55':c<0.65?'c60':c<0.7?'c65':'c70';
const FR_CB={c00:'when I\'m under 50% sure',c50:'when I\'m 50–55% sure',c55:'when I\'m 55–60% sure',c60:'when I\'m 60–65% sure',c65:'when I\'m 65–70% sure',c70:'when I\'m 70%+ sure'};
const frEB=e=>e<0?'e0':e<0.03?'e3':e<0.06?'e6':e<0.1?'e10':'e99';
const FR_EB={e0:'when the Sim sits below the market',e3:'when the Sim sits 0–3 points above the market',e6:'when the Sim sits 3–6 points above the market',e10:'when the Sim sits 6–10 points above the market',e99:'when the Sim sits 10+ points above the market'};

/* ───────────────────────── pure parts ───────────────────────── */
/* one call → the facts the study reads. r: its row from the Retreat's index (the lane's badge and its twin, as known the day before) */
function frRow(x,r){if(!x||!x.side)return null;const m=x.market==='moneyline'?'ml':x.market==='pl'?'spread':x.market;if(m!=='ml'&&m!=='spread'&&m!=='total')return null;
  const price=x.price!=null&&isFinite(+x.price)?+x.price:null,line=x.line!=null&&x.line!==''&&isFinite(+x.line)?+x.line:null;
  const lt=r&&r.lane?String(r.lane).split('|')[2]:null;
  const role=lt||(m==='total'?(x.side==='over'?'over':x.side==='under'?'under':null):m==='ml'?(price!=null&&price!==0?(price<0?'fav':'dog'):null):(line!=null?(line<0?'fav':line>0?'dog':'pk'):price!=null?(price<0?'fav':'dog'):null));
  const venue=m==='total'?null:x.side==='home'?'home':x.side==='away'?'road':null;
  const tags=[...new Set((Array.isArray(x.f)?x.f:[]).filter(t=>t&&!FR_BASIC.has(t)&&FR_TAG[t]&&(m!=='total'||FR_GAME_TAGS.has(t))))].sort();
  const g=!!x.graded,push=!!(x.push||(g&&x.hit==null));const cf=x.cf!=null&&isFinite(+x.cf)?+x.cf:null;
  let cb0=cf;try{if(cf!=null&&typeof numOld==='function'){const o=numOld(x);cb0=o!=null&&isFinite(+o)?+o:null;}}catch(e){}   /* v3.5.135 · a fix by how sure it was reads one scale on every day: the old number, kept beside the own one */
  return{id:x.id,v:x.voice,d:frDay(x.date),sp:x.sp,game:x.game,m,side:x.side,price,line,role,venue,pb:m==='ml'&&price!=null?frPB(price):null,cb:cb0!=null?frCB(cb0):null,
    eb:x.simP!=null&&x.mktP!=null&&isFinite(+x.simP)&&isFinite(+x.mktP)?frEB(+x.simP-(+x.mktP)):null,tags,cf,
    u:g?(push?0:(+x.units||0)):null,hit:g&&!push?(x.hit?1:0):null,push,clv:x.clv!=null&&isFinite(+x.clv)&&x.clvs!=='mkt'?+x.clv:null,clvs:x.clvs||null,
    badge:r?r.badge||null:null,lane:r?r.lane||null:null,tsh:!!(r&&r.tsh),tsame:!!(r&&r.tsame)};}
/* the spots a call sits in. A spot is a plain spec, so the same test can run on a live call later */
const frSpecId=s=>[s.sp,s.m,s.role||'',s.venue||'',s.pb||'',s.cb||'',s.eb||'',(s.tags||[]).join('+')].join('|');
function frSpecs(R){const b={sp:R.sp,m:R.m},S=[];if(R.role)S.push({...b,role:R.role});if(R.venue)S.push({...b,venue:R.venue});if(R.pb)S.push({...b,pb:R.pb});
  if(R.cb)S.push({...b,cb:R.cb});if(R.eb)S.push({...b,eb:R.eb});R.tags.forEach(t=>S.push(R.role?{...b,role:R.role,tags:[t]}:{...b,tags:[t]}));
  for(let i=0;i<R.tags.length;i++)for(let j=i+1;j<R.tags.length;j++)S.push({...b,tags:[R.tags[i],R.tags[j]]});S.forEach(s=>{s.id=frSpecId(s);});return S;}
function frMatch(s,R){if(!s||!R||s.sp!==R.sp||s.m!==R.m)return false;if(s.role&&s.role!==R.role)return false;if(s.venue&&s.venue!==R.venue)return false;if(s.pb&&s.pb!==R.pb)return false;
  if(s.cb&&s.cb!==R.cb)return false;if(s.eb&&s.eb!==R.eb)return false;if(s.tags&&s.tags.length&&!s.tags.every(t=>R.tags.includes(t)))return false;return true;}
function frSpecLabel(s){if(!s)return'';const sp=FR_SP[s.sp]||String(s.sp||'').toUpperCase();let what=s.role?(s.m==='total'?FR_ROLE[s.role]:`${FR_MK1[s.m]} ${FR_ROLE[s.role]}`):FR_MK[s.m];
  let t=`${sp} ${what}`;if(s.venue)t+=' '+FR_VENUE[s.venue];if(s.pb)t+=' '+FR_PB[s.pb];if(s.cb)t+=' '+FR_CB[s.cb];if(s.eb)t+=' '+FR_EB[s.eb];
  if(s.tags&&s.tags.length)t+=' when '+s.tags.map(k=>FR_TAG[k]||k).join(' and ');return t;}
/* a record that also carries how much luck could swing it: the variance of a 1-unit bet at its price if it were a coin at that price */
const frStat=()=>({n:0,w:0,l:0,p:0,u:0,v:0});
function frAdd(o,R){o.n++;if(R.push)o.p++;else if(R.hit)o.w++;else o.l++;o.u+=+R.u||0;if(!R.push&&R.price!=null){const D=frDec(R.price),q=1/D;o.v+=q*(D-1)*(D-1)+(1-q);}}
const frZ=o=>o.v>0?o.u/Math.sqrt(o.v):0;
function frPhi(z){z=Math.abs(z);const t=1/(1+0.2316419*z),d=0.3989423*Math.exp(-z*z/2);return 1-d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));}
const frP=z=>Math.max(0,Math.min(1,2*(1-frPhi(z))));
const frPack=(o,z)=>({n:o.n,w:o.w,l:o.l,p:o.p,u:+o.u.toFixed(2),roi:o.n?+(o.u/o.n).toFixed(3):0,...(z!=null?{z:+z.toFixed(2)}:{})});
/* Benjamini–Hochberg: which of many tries are still real once you count how many you tried */
function frBH(items,q){const m=items.length;if(!m)return new Set();const s=items.slice().sort((a,b)=>a.p-b.p);let k=-1;s.forEach((x,i)=>{if(x.p<=q*(i+1)/m)k=i;});return new Set(s.slice(0,k+1).map(x=>x.id));}
function frVerdict(dz,h,o){o=o||{};const hn=o.holdN||FR_HOLD_N,hr=o.holdRoi==null?FR_HOLD_ROI:o.holdRoi,base=o.base||0;if(h.n<hn)return'too few';const roi=h.u/h.n;
  if(dz<0){if(roi>=0)return'died';return roi<=Math.min(-hr,base-hr)?'held':'faded';}
  if(roi<=0)return'died';return roi>=hr?'held':'faded';}
/* SITUATIONS: each spot is found on its own older 70% of calls and judged on its own newest 30% (a market that opened in December has
   its film on both sides of its own line). Two tiers: proven (past the false-discovery bar across every spot it tried) and strong leads
   (p < 0.01, 10%+ either way); both have to hold on the newer calls, measured against its own usual return there. */
function frSpotCut(L){const n=L.length;if(n<2)return null;let c=L[Math.min(n-1,Math.floor(n*FR_SPLIT))].d;if(c<=L[0].d){const nx=L.find(R=>R.d>L[0].d);c=nx?nx.d:null;}return c;}
function frPockets(rows,cut,o){o=o||{};const L=new Map(),spec=new Map();const G=rows.filter(R=>R.u!=null).slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  G.forEach(R=>{frSpecs(R).forEach(s=>{if(!spec.has(s.id))spec.set(s.id,s);let a=L.get(s.id);if(!a)L.set(s.id,a=[]);a.push(R);});});
  const base=o.base!=null?o.base:(()=>{const c=cut||frCut(G);const F=G.filter(R=>R.d>=c);return F.length?F.reduce((s,R)=>s+R.u,0)/F.length:0;})();
  const tried=[];L.forEach((rs,id)=>{if(rs.length<(o.minN||FR_MIN_N))return;const c=o.perSpot===false?cut:frSpotCut(rs);if(!c)return;const A=frStat(),B=frStat();rs.forEach(R=>frAdd(R.d<c?A:B,R));
    if(A.n<(o.minN||FR_MIN_N))return;const z=frZ(A);tried.push({id,x:A,h:B,c,z,p:frP(z)});});
  const real=frBH(tried,o.q||FR_Q);const roi=t=>Math.abs(t.x.u/t.x.n);
  const ideas=tried.filter(t=>(real.has(t.id)&&roi(t)>=(o.roi||FR_ROI))||(t.p<(o.leadP||FR_LEAD_P)&&roi(t)>=(o.leadRoi||FR_LEAD_ROI))).map(t=>
    ({kind:'spot',id:t.id,spec:spec.get(t.id),flaw:t.x.u<0,tier:real.has(t.id)?'proven':'lead',cut:t.c,d:frPack(t.x,t.z),h:frPack(t.h),verdict:frVerdict(t.x.u,t.h,{...o,base})})).sort((a,b)=>Math.abs(b.d.z)-Math.abs(a.d.z));
  return{tried:tried.length,ideas,base:+base.toFixed(3)};}
/* THE TEAM FILM: the whole cast's unique picks (one vote per game, day, bet type and side), studied the same way. A cast-wide pattern
   only becomes a character's fix if its own calls in that spot lost on both sides of the spot's line too. */
function frTeamRows(rowsByV){const U=new Map();Object.values(rowsByV).forEach(rs=>rs.forEach(R=>{if(R.u==null)return;const k=R.sp+'|'+R.game+'|'+R.d+'|'+R.m+'|'+R.side;const o=U.get(k);
    if(!o)U.set(k,{...R,v:'cast',cb:null,eb:null,badge:null,tsh:false,tsame:false,n:1});else{o.n++;o.tags=[...new Set([...o.tags,...R.tags])].sort();}}));return[...U.values()];}
function frTeamFilm(rowsByV,o){const T=frTeamRows(rowsByV);const P=frPockets(T,null,o);return{n:T.length,tried:P.tried,ideas:P.ideas.filter(i=>i.verdict==='held'||i.verdict==='too few')};}
function frTeamFixes(rows,team,o){o=o||{};const out=[];(team&&team.ideas||[]).forEach(i=>{if(!i.flaw||i.verdict!=='held')return;const A=frStat(),B=frStat();
    rows.forEach(R=>{if(R.u==null||!frMatch(i.spec,R))return;frAdd(R.d<i.cut?A:B,R);});
    if(A.n>=(o.teamOld||15)&&B.n>=(o.teamNew||5)&&A.u<0&&B.u<0)out.push({kind:'spot',id:i.id,spec:i.spec,flaw:true,tier:'team',cut:i.cut,d:frPack(A,frZ(A)),h:frPack(B),verdict:'held',cast:{d:i.d,h:i.h}});});
  return out;}
/* ITS SCORES: its predicted finals against the real ones, and its picks against its own score calls.
   sc: its score calls [{sp,game,d,a,h}]; fin: finals by 'sp|game|day' → {a,h}; rows: its calls (graded or not) */
const frProj=(R,s)=>{if(!s)return null;const a=+s.a,h=+s.h;if(!isFinite(a)||!isFinite(h))return null;
  if(R.m==='total')return R.line==null?null:(R.side==='over'?a+h-R.line:R.line-(a+h));
  if(R.m==='spread')return R.line==null?null:(R.side==='home'?h-a:a-h)+R.line;return R.side==='home'?h-a:a-h;};
function frScoreStudy(rows,sc,fin,o){o=o||{};const out={biases:[],coh:null,fixes:[],tried:0,n:0};if(!sc||!sc.length)return out;
  const S=new Map();sc.forEach(s=>{S.set(s.sp+'|'+s.game+'|'+frDay(s.d),s);});
  /* the bias, by sport */
  const by={};sc.forEach(s=>{const f=fin&&fin[s.sp+'|'+s.game+'|'+frDay(s.d)];if(!f||!isFinite(+f.a)||!isFinite(+f.h)||!isFinite(+s.a)||!isFinite(+s.h))return;
    const b=by[s.sp]||(by[s.sp]={n:0,m:0,m2:0,t:0,t2:0,am:0,at:0});const em=(s.h-s.a)-(f.h-f.a),et=(+s.a+ +s.h)-(+f.a+ +f.h);b.n++;b.m+=em;b.m2+=em*em;b.t+=et;b.t2+=et*et;b.am+=Math.abs(em);b.at+=Math.abs(et);});
  Object.entries(by).forEach(([sp,b])=>{out.n+=b.n;if(b.n<(o.scMin||FR_SC_MIN))return;const mm=b.m/b.n,mt=b.t/b.n,sm=Math.sqrt(Math.max(1e-9,b.m2/b.n-mm*mm)/b.n),st=Math.sqrt(Math.max(1e-9,b.t2/b.n-mt*mt)/b.n);
    out.biases.push({sp,n:b.n,home:+mm.toFixed(1),homeReal:Math.abs(mm)>=FR_SC_PTS&&Math.abs(mm)>=2*sm,total:+mt.toFixed(1),totalReal:Math.abs(mt)>=FR_SC_PTS&&Math.abs(mt)>=2*st,missM:+(b.am/b.n).toFixed(1),missT:+(b.at/b.n).toFixed(1)});});
  /* its picks against its own score calls, split by the days the score calls cover */
  const G=rows.filter(R=>R.u!=null&&S.has(R.sp+'|'+R.game+'|'+R.d));if(G.length<2*(o.minN||FR_MIN_N))return out;
  const ds=[...new Set(G.map(R=>R.d))].sort(),cut=frCut(G);
  const ideas=[];const judge=(id,label,test,spec)=>{const A=frStat(),B=frStat();G.forEach(R=>{const s=S.get(R.sp+'|'+R.game+'|'+R.d);if(!test(R,s))return;frAdd(R.d<cut?A:B,R);});
    out.tried++;if(A.n<(o.minN||FR_MIN_N))return null;const z=frZ(A);const it={kind:spec.kind,id,label,spec,flaw:A.u<0,d:frPack(A,z),h:frPack(B),p:frP(z)};it.verdict=frVerdict(A.u,B,o);ideas.push(it);return it;};
  /* picking against its own score call: most characters never do (their picks and finals come from the same read), so it rarely has the calls to judge */
  /* against its own score call: the pick says one thing, its own final says the other */
  const coh=judge('coh','picks my own score call disagrees with',(R,s)=>{const p=frProj(R,s);return p!=null&&p<0;},{kind:'coh'});out.coh=coh;
  /* leaning on its bias: the pick only agrees with its score call because of how far off that call runs */
  out.biases.forEach(b=>{if(b.totalReal)judge('biasT|'+b.sp,`${FR_SP[b.sp]||b.sp} ${b.total>0?'overs':'unders'} that only clear the line because my totals run ${Math.abs(b.total)} points ${b.total>0?'high':'low'}`,
      (R,s)=>{if(R.sp!==b.sp||R.m!=='total')return false;const p=frProj(R,s);if(p==null||p<0)return false;return R.side==='over'?(b.total>0&&p<b.total):(b.total<0&&p<-b.total);},{kind:'bias',sp:b.sp,m:'total',adj:b.total});
    if(b.homeReal)judge('biasM|'+b.sp,`${FR_SP[b.sp]||b.sp} sides that only clear because I rate home teams ${Math.abs(b.home)} points too ${b.home>0?'high':'low'}`,
      (R,s)=>{if(R.sp!==b.sp||R.m==='total')return false;const p=frProj(R,s);if(p==null||p<0)return false;const sh=R.side==='home'?b.home:-b.home;return sh>0&&p<sh;},{kind:'bias',sp:b.sp,m:'side',adj:b.home});});
  const real=frBH(ideas,o.q||FR_Q);out.ideas=ideas.map(i=>({...i,real:real.has(i.id),tier:real.has(i.id)?'proven':i.p<(o.leadP||FR_LEAD_P)&&Math.abs(i.d.roi)>=(o.leadRoi||FR_LEAD_ROI)?'lead':null}));
  out.fixes=out.ideas.filter(i=>i.tier&&i.flaw&&i.verdict==='held'&&Math.abs(i.d.roi)>=(o.roi||FR_ROI));out.cut=cut;out.days=ds.length;return out;}
/* the line between its older calls and its newer ones: 70% of its graded calls by date, so a season that started late (college hoops in
   December) still has its film on both sides of the line */
function frCut(G){const D=G.filter(R=>R.u!=null).map(R=>R.d).sort();if(!D.length)return null;let c=D[Math.min(D.length-1,Math.floor(D.length*FR_SPLIT))];if(c<=D[0]){const u=[...new Set(D)];c=u[1]||u[0];}return c;}
/* would this fix skip the call? A spot by its spec; a score fix by the call's own score call (sc) */
function frHit(f,R,sc){if(!f||!R)return false;if(f.kind==='spot')return frMatch(f.spec,R);const p=frProj(R,sc);if(p==null)return false;
  if(f.kind==='coh')return p<0;const S=f.spec||{};if(R.sp!==S.sp)return false;
  if(S.m==='total'){if(R.m!=='total'||p<0)return false;return R.side==='over'?(S.adj>0&&p<S.adj):(S.adj<0&&p<-S.adj);}
  if(R.m==='total'||p<0)return false;const sh=R.side==='home'?S.adj:-S.adj;return sh>0&&p<sh;}
const frLocked=R=>R.badge==='sniper'||R.badge==='steady';
/* a set of fixes over a character's graded calls: units kept, units of what it skipped, and the twin score before and after */
function frEvalSet(rows,fixes,scOf,from,to){const s={n:0,base:0,kept:0,pass:0,passU:0,tsh:0,tsame:0,ksh:0,ksame:0};
  rows.forEach(R=>{if(R.u==null)return;if(from&&R.d<from)return;if(to&&R.d>to)return;s.n++;s.base+=R.u;if(R.tsh){s.tsh++;if(R.tsame)s.tsame++;}
    const sc=scOf?scOf(R):null;const hit=!frLocked(R)&&fixes.some(f=>frHit(f,R,sc));if(hit){s.pass++;s.passU+=R.u;}else{s.kept+=R.u;if(R.tsh){s.ksh++;if(R.tsame)s.ksame++;}}});
  s.delta=+(s.kept-s.base).toFixed(2);s.base=+s.base.toFixed(2);s.kept=+s.kept.toFixed(2);s.passU=+s.passU.toFixed(2);
  s.twin=s.tsh?+(s.tsame/s.tsh).toFixed(3):null;s.ktwin=s.ksh?+(s.ksame/s.ksh).toFixed(3):s.twin;s.share=s.n?+(s.pass/s.n).toFixed(3):0;return s;}
/* THE MARKET and ITS CONFIDENCE */
function frMarket(rows){const A=frStat(),B=frStat(),E=frStat();rows.forEach(R=>{if(R.u==null||R.clv==null)return;frAdd(R.clv<0?A:R.clv>0?B:E,R);});return{against:frPack(A),toward:frPack(B),even:frPack(E)};}
function frConf(rows){const K=['c00','c50','c55','c60','c65','c70'],B={};K.forEach(k=>{B[k]={...frStat(),s:0};});
  rows.forEach(R=>{if(R.u==null||R.cf==null||R.push)return;const b=B[frCB(R.cf)];frAdd(b,R);b.s+=R.cf;});
  return K.map(k=>{const b=B[k];return{k,lab:FR_CB[k].replace(/^when I'm /,'').replace(/ sure$/,''),n:b.n,said:b.n?+(b.s/b.n).toFixed(3):null,hit:b.w+b.l?+(b.w/(b.w+b.l)).toFixed(3):null,u:+b.u.toFixed(1)};}).filter(b=>b.n);}
/* ITS BEST VERSION: every fix already held on calls it never saw; here they're stacked strongest first, each kept only if the calls it adds
   (the ones no stronger fix already sits out) are 10+ and losing, so two names for one leak don't both count. Then the locks. */
function frBest(rows,fixes,cut,scOf){const G=rows.filter(R=>R.u!=null);const chosen=[];
  fixes.slice().sort((a,b)=>Math.abs((b.d&&b.d.z)||0)-Math.abs((a.d&&a.d.z)||0)).forEach(f=>{const m=frStat();
    G.forEach(R=>{if(frLocked(R))return;const sc=scOf?scOf(R):null;if(!frHit(f,R,sc)||chosen.some(c=>frHit(c,R,sc)))return;frAdd(m,R);});
    if(m.n>=FR_HOLD_N&&m.u<0&&frEvalSet(G,[...chosen,f],scOf).share<=FR_MAX_SHARE)chosen.push(f);});
  const ok=F=>{const A=frEvalSet(G,F,scOf);return A.share<=FR_MAX_SHARE&&!(A.ktwin!=null&&A.twin!=null&&A.ktwin>A.twin+FR_TWIN_TOL);};
  while(chosen.length&&!ok(chosen)){let best=null;chosen.forEach((f,i)=>{const F=chosen.filter((_,j)=>j!==i);const A=frEvalSet(G,F,scOf);const sc=(A.ktwin||0)-(A.twin||0)+A.share;if(!best||sc<best.sc)best={i,sc};});chosen.splice(best.i,1);}
  return{fixes:chosen,old:frEvalSet(G,chosen,scOf,null,cut?frShift(cut,-1):null),fresh:frEvalSet(G,chosen,scOf,cut,null),all:frEvalSet(G,chosen,scOf)};}
const frFixKey=f=>f.kind+':'+f.id;
const frFixLabel=f=>f.kind==='spot'?frSpecLabel(f.spec):f.label||'';
/* the whole film session for one character */
function frStudy(rows,cut,o){o=o||{};const G=rows.filter(R=>R.u!=null);const days=new Set(G.map(R=>R.d)).size;cut=cut||frCut(G);
  const P=frPockets(G,cut,o);const SC=frScoreStudy(rows,o.sc||[],o.fin||{},o);const scOf=o.scOf||null;
  const own=P.ideas.filter(i=>i.flaw&&i.verdict==='held');const team=frTeamFixes(G,o.team).filter(t=>!own.some(i=>i.id===t.id));
  const fixes=[...own,...team,...SC.fixes];const best=frBest(G,fixes,cut,scOf);
  return{n:G.length,days,cut,tried:P.tried+SC.tried,spots:P.ideas,team,scores:SC,market:frMarket(G),conf:frConf(G),best};}
/* what goes in the state: the evidence, compact */
const frIdeaOut=i=>({kind:i.kind,id:i.id,lab:i.kind==='spot'?frSpecLabel(i.spec):i.label,flaw:i.flaw,tier:i.tier||null,cut:i.cut||null,d:i.d,h:i.h,verdict:i.verdict,...(i.cast?{cast:i.cast}:{})});
const frFixOut=f=>({kind:f.kind,id:f.id,spec:f.spec,label:frFixLabel(f),tier:f.tier||null,cut:f.cut||null,d:f.d,h:f.h,...(f.cast?{cast:f.cast}:{})});
function frCompact(st){const sp=st.spots||[];return{n:st.n,days:st.days,cut:st.cut,tried:st.tried,
  held:sp.filter(i=>i.verdict==='held').length+(st.scores.ideas||[]).filter(i=>i.real&&i.verdict==='held').length,died:sp.filter(i=>i.verdict==='died').length,faded:sp.filter(i=>i.verdict==='faded').length,
  flaws:[...sp.filter(i=>i.flaw&&i.verdict==='held'),...(st.team||[])].slice(0,6).map(frIdeaOut),strengths:sp.filter(i=>!i.flaw&&i.verdict==='held').slice(0,4).map(frIdeaOut),noise:sp.filter(i=>i.verdict==='died').slice(0,4).map(frIdeaOut),
  scores:{biases:st.scores.biases,coh:st.scores.coh?frIdeaOut(st.scores.coh):null,ideas:(st.scores.ideas||[]).map(i=>({...frIdeaOut(i),real:i.real}))},market:st.market,conf:st.conf,
  best:{fixes:st.best.fixes.map(frFixOut),old:st.best.old,fresh:st.best.fresh}};}
/* ONE FILM ROOM STEP for every character, as of day d. Pure: the old state and the studies in (P[v] = {study, rows, scOf}); the new state out */
function frStep(S0,P,d,o){o=o||{};const name=o.name||(v=>v);const S=JSON.parse(JSON.stringify(S0||{v:1,by:{}}));S.v=1;S.by=S.by||{};S.d=d;
  const ch=(x,k,t)=>{x.story=x.story||[];x.story.push({d,k,t});if(x.story.length>FR_STORY_MAX)x.story.splice(0,x.story.length-FR_STORY_MAX);};
  Object.keys(P).forEach(v=>{const p=P[v];if(!p||!p.study)return;const x=S.by[v]||(S.by[v]={story:[],tried:{}});x.tried=x.tried||{};const st=p.study;x.film=frCompact(st);x.film.d=d;
    const G=p.rows||[],scOf=p.scOf||null;const watch=FR_WATCH.has(v);
    if(x.adopted){const E=frEvalSet(G,x.adopted.fixes,scOf,frShift(x.adopted.since,1),d);x.adopted.live=E;
      if(E.pass&&E.delta<=FR_REVERT_U){ch(x,'frrevert',`My film study was wrong about me: the calls I'd been sitting out would have won ${(-E.delta).toFixed(1)} units, so I'm back to playing them.`);x.adopted.fixes.forEach(f=>{x.tried[frFixKey(f)]=d;});x.adopted=null;}}
    if(x.trial){const E=frEvalSet(G,x.trial.fixes,scOf,frShift(x.trial.since,1),d);x.trial.fw=E;const days=frDays(x.trial.since,d);
      if(E.pass&&E.delta<=FR_DROP_U){ch(x,'frdrop',`My best version didn't hold up live: sitting those calls out cost me ${(-E.delta).toFixed(1)} units in ${days} days, so I'm dropping it.`);x.trial.fixes.forEach(f=>{x.tried[frFixKey(f)]=d;});x.trial=null;}
      else if(days>=FR_TRIAL_DAYS&&E.pass>=FR_MIN_PASS&&E.delta>=FR_ADOPT_U&&!(E.ktwin!=null&&E.twin!=null&&E.ktwin>E.twin+FR_TWIN_TOL)){
        if(watch){ch(x,'frpass',`My best version would have saved ${E.delta.toFixed(1)} units in ${days} days, but I'm winning as I am, so I'm only taking notes.`);x.trial.fixes.forEach(f=>{x.tried[frFixKey(f)]=d;});x.trial=null;}
        else{x.adopted={fixes:x.trial.fixes,since:d,proof:E};ch(x,'fradopt',`My best version is me now. In ${days} days the calls I would have sat out lost ${E.delta.toFixed(1)} units, so from tomorrow I stop making them: ${x.adopted.fixes.map(frFixLabel).join('; ')}.`);x.trial=null;}}}
    /* a new best version starts its trial; the weekly film session is a chapter */
    const fresh=st.best.fixes.filter(f=>!(x.tried[frFixKey(f)]&&frDays(x.tried[frFixKey(f)],d)<FR_COOL)&&!(x.adopted&&x.adopted.fixes.some(a=>frFixKey(a)===frFixKey(f))));
    const session=!x.lastFilm||frDays(x.lastFilm,d)>=FR_FILM_EVERY;
    if(!x.trial&&fresh.length&&(!x.adopted||session)){x.trial={fixes:fresh.map(frFixOut),since:d,proof:{old:st.best.old,fresh:st.best.fresh}};
      ch(x,'frtrial',`I watched my film: ${st.n.toLocaleString('en-US')} graded calls over ${st.days} days, ${st.tried} ideas tested. ${fresh.length===1?'One thing holds up':`${fresh.length} things hold up`}, so I'm trying my best version quietly for ${FR_TRIAL_DAYS} days: ${fresh.map(frFixLabel).join('; ')}.`);x.lastFilm=d;}
    else if(session){x.lastFilm=d;const dead=x.film.noise[0];
      ch(x,'film',`I watched my film: ${st.n.toLocaleString('en-US')} graded calls over ${st.days} days, ${st.tried} ideas tested. ${x.trial||x.adopted?'My best version is already on the clock.':'Nothing held up on the days I never saw, so I\'m not changing.'}${dead?` I thought ${dead.lab} was a leak, but it flipped after, so it was noise.`:''}`);}});
  return S;}
/* the character's own words on its film session */
function frWriteUp(F,o){o=o||{};if(!F)return[];const L=[],cutPrev=F.cut?frShort(frShift(F.cut,-1)):'',cut=F.cut?frShort(F.cut):'';
  L.push(`I watched every call I've made: ${F.n.toLocaleString('en-US')} graded over ${F.days} days. I tested ${F.tried} ideas about myself, each found on its older calls and checked on its newest ones, which it never saw.`);
  const thru=i=>i.cut?frShort(frShift(i.cut,-1)):cutPrev;
  (F.flaws||[]).slice(0,3).forEach(i=>L.push(i.tier==='team'?`The whole cast bleeds on ${i.lab} (${i.cast.d.w+i.cast.h.w}–${i.cast.d.l+i.cast.h.l}, ${frU(i.cast.d.u+i.cast.h.u)} on our unique picks), and so do I: ${i.d.w}–${i.d.l}, ${frU(i.d.u)} through ${thru(i)}, then ${i.h.w}–${i.h.l}, ${frU(i.h.u)}.`
    :`Keeps costing me: ${i.lab}. ${i.d.w}–${i.d.l}, ${frU(i.d.u)} through ${thru(i)}, and still ${i.h.w}–${i.h.l}, ${frU(i.h.u)} after${i.tier==='proven'?'. That one is proven.':'. A strong lead, not proven yet: the next 14 days decide.'}`));
  (F.strengths||[]).slice(0,2).forEach(i=>L.push(`I'm good at: ${i.lab}. ${i.d.w}–${i.d.l}, ${frU(i.d.u)} through ${thru(i)}, and ${i.h.w}–${i.h.l} after. I keep that.`));
  (F.noise||[]).slice(0,2).forEach(i=>L.push(`I thought ${i.lab} ${i.flaw?'was a leak':'was a strength'} (${i.d.w}–${i.d.l}, ${frU(i.d.u)} through ${thru(i)}), but it went ${i.h.w}–${i.h.l} after. That was noise, so I'm leaving it alone.`));
  const B=(F.scores&&F.scores.biases)||[];B.filter(b=>b.totalReal).slice(0,2).forEach(b=>L.push(`My score calls run ${b.total>0?'high':'low'} on ${FR_SP[b.sp]||b.sp} totals: ${Math.abs(b.total)} points ${b.total>0?'over':'under'} the finals across ${b.n} games.`));
  B.filter(b=>b.homeReal).slice(0,1).forEach(b=>L.push(`I rate ${FR_SP[b.sp]||b.sp} home teams ${Math.abs(b.home)} points too ${b.home>0?'high':'low'} (${b.n} games).`));
  const C=F.scores&&F.scores.coh;if(C&&C.d&&C.d.n)L.push(`When my own score call disagrees with my pick, I'm ${C.d.w+C.h.w}–${C.d.l+C.h.l} (${frU(C.d.u+C.h.u)}).`);
  const M=F.market;if(M&&M.against&&M.against.n>=20&&M.toward&&M.toward.n>=20)L.push(`When the line moved against me before game time I went ${M.against.w}–${M.against.l} (${frU(M.against.u)}); when it moved my way, ${M.toward.w}–${M.toward.l} (${frU(M.toward.u)}).`);
  const top=(F.conf||[]).find(b=>b.k==='c70');if(top&&top.n>=30)L.push(`When I say 70% or more I hit ${frPct(top.hit)} (it averages ${frPct(top.said)}).`);
  const BF=F.best&&F.best.fixes||[];
  if(BF.length)L.push(`My best version sits out ${BF.length===1?'one kind of call':`${BF.length} kinds of calls`}: ${BF.map(f=>f.label).join('; ')}. Since ${frShort(F.cut)} that's ${F.best.fresh.pass} calls worth ${frU(F.best.fresh.passU)} I wouldn't have played.`);
  else L.push('Nothing about me held up strongly enough on the days I never saw to change how I pick. My losses aren\'t one bad habit.');
  return L;}
/* THE LINE CHECK: official picks split by where the line went before game time (rows carry u, hit, push, clv) */
function lcSplit(rows){const F=frStat(),P=frStat(),E=frStat(),N=frStat();rows.forEach(R=>{if(R.u==null)return;frAdd(R.clv==null?N:R.clv<0?F:R.clv>0?P:E,R);});
  const fail=frPack(F),pass=frPack(P),even=frPack(E),none=frPack(N),checked=F.n+P.n+E.n;
  return{fail,pass,even,none,checked,card:+(F.u+P.u+E.u+N.u).toFixed(2),ifOn:+(P.u+E.u+N.u).toFixed(2)};}

/* ───────────────────────── the machine side ───────────────────────── */
let FR_BUSY=false;
function frState(){try{return(typeof roGet==='function'?roGet(FR_KEY,null,60e3):get(FR_KEY,null))||null;}catch(e){return null;}}
const frIsChar=v=>{try{return typeof rtIsChar==='function'?rtIsChar(v):!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid&&v!=='Blend');}catch(e){return false;}};
const frName=v=>{try{return typeof charName==='function'?charName(v):v;}catch(e){return v;}};
/* its score calls and the finals, keyed for the study and the live check */
function frScoreBook(){let SC={},F={};try{SC=(typeof roGet==='function'?roGet(typeof SCORECALL_KEY!=='undefined'?SCORECALL_KEY:'d4.scorecalls',{},30e3):get('d4.scorecalls',{}))||{};}catch(e){}
  try{F=typeof allFinals==='function'?allFinals():(get('d4.allfinals',{})||{});}catch(e){}
  const by={},key=new Map();Object.values(SC).forEach(s=>{if(!s||!s.voice)return;const r={sp:s.sp,game:s.game,d:frDay(s.date),a:s.a,h:s.h};(by[s.voice]=by[s.voice]||[]).push(r);key.set(s.voice+'|'+s.sp+'|'+s.game+'|'+r.d,r);});
  const fin={};Object.entries(F).forEach(([k,o])=>{if(!o||o.a==null||o.h==null)return;const sp=o.sport||String(k).split(':')[0];const g=String(k).split(':').slice(1).join(':');fin[sp+'|'+g+'|'+frDay(o.d)]={a:+o.a,h:+o.h};});
  return{by,key,fin};}
/* every character's film session, in idle slices */
async function frStudyAll(d,idle){const V=(typeof roGet==='function'?roGet(VOICES_KEY,[],30e3):get(VOICES_KEY,[]))||[];
  let I=null;try{if(typeof rtIndex==='function')I=rtIndex(V,{isChar:frIsChar});}catch(e){I=null;}const ix=new Map();if(I&&I.C)I.C.forEach(r=>ix.set(r.id,r));
  const rows={};V.forEach(x=>{if(!x||!frIsChar(x.voice)||frDay(x.date)>d)return;const R=frRow(x,ix.get(x.id));if(R)(rows[x.voice]=rows[x.voice]||[]).push(R);});
  const SB=frScoreBook();const P={};let team=null;try{if(idle)await idle();team=frTeamFilm(rows);}catch(e){team=null;}
  for(const v of Object.keys(rows)){if(idle)await idle();const scOf=R=>SB.key.get(v+'|'+R.sp+'|'+R.game+'|'+R.d)||null;
    try{if(!rows[v].some(R=>R.u!=null))continue;const st=frStudy(rows[v],null,{sc:SB.by[v]||[],fin:SB.fin,scOf,team});P[v]={study:st,rows:rows[v],scOf};}catch(e){console.warn('film room',v,e);}}
  return{P,team};}
/* once a day the Desk is open, after the Retreat's own pass */
async function frTick(force){if(FR_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof BG_MODE!=='undefined'&&BG_MODE)return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(FR_KEY,null);if(!force&&S0&&S0.d===d)return S0;FR_BUSY=true;
  try{const idle=async()=>{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}};await idle();const A=await frStudyAll(d,idle);await idle();
    const S=frStep(S0,A.P,d,{name:frName});if(A.team)S.team={d,n:A.team.n,tried:A.team.tried,ideas:A.team.ideas.slice(0,8).map(frIdeaOut)};set(FR_KEY,S);
    try{const by=Object.values(S.by);if(typeof healLog==='function')healLog('Film Room',`${by.length} characters studied their film: ${by.reduce((s,x)=>s+((x.film&&x.film.tried)||0),0)} ideas tested, ${by.reduce((s,x)=>s+((x.film&&x.film.held)||0),0)} held; ${by.filter(x=>x.trial).length} best versions on trial, ${by.filter(x=>x.adopted).length} adopted`);}catch(e){}
    return S;}catch(e){console.warn('film room',e);return null;}finally{FR_BUSY=false;}}
/* the live gate: an adopted fix keeps a call off the official card. Only calls dated after the adoption; Sniper and Steady lanes locked */
function frGate(c){try{if(!c||c.seat||FR_WATCH.has(c.voice)||!frIsChar(c.voice))return null;const S=frState();const x=S&&S.by&&S.by[c.voice];if(!x||!x.adopted)return null;
    const d=frDay(c.date);if(!d||d<=frDay(x.adopted.since))return null;const R=frRow(c,null);if(!R)return null;
    const ln=typeof sigLaneOf==='function'?sigLaneOf(c.voice,c):null;if(ln&&(ln.badge==='sniper'||ln.badge==='steady'))return null;
    let sc=null;const fx=x.adopted.fixes||[];if(fx.some(f=>f.kind!=='spot')){try{const SC=roGet(typeof SCORECALL_KEY!=='undefined'?SCORECALL_KEY:'d4.scorecalls',{},30e3)||{};const s=SC[c.sp+'|'+c.game+'|'+d+'|'+c.voice];if(s)sc={a:s.a,h:s.h};}catch(e){}}
    const f=fx.find(f=>frHit(f,R,sc));return f?`its film study (${frFixLabel(f)})`:null;}catch(e){return null;}}
/* the public cut, for the Cast card: its own words and its best version */
function filmPub(v){try{const S=frState();const x=S&&S.by&&S.by[v];if(!x||!x.film)return null;const F=x.film;
    return{n:F.n,days:F.days,tried:F.tried,held:F.held,died:F.died,lines:frWriteUp(F).slice(0,6),best:(F.best.fixes||[]).map(f=>f.label),
      trial:x.trial?{day:Math.max(1,Math.min(FR_TRIAL_DAYS,frDays(x.trial.since,S.d)+1)),of:FR_TRIAL_DAYS,decide:frShift(x.trial.since,FR_TRIAL_DAYS),fixes:x.trial.fixes.map(frFixLabel)}:null,
      adopted:x.adopted?{since:x.adopted.since,fixes:x.adopted.fixes.map(frFixLabel)}:null,watch:FR_WATCH.has(v)||undefined};}catch(e){return null;}}
/* a character's own page (the Bloodlines' DNA tab): its film session under the Retreat */
function filmHtml(v){try{const S=frState();const x=S&&S.by&&S.by[v];if(!x||!x.film)return'';const e=typeof txtEsc==='function'?txtEsc:String;const P=filmPub(v);
    return`<div class="card"><div style="font:800 14px system-ui">🎞 The Film Room <span class="muted">(its own study, shadow first)</span></div>
      <div class="mono" style="font-size:12px;line-height:1.7">${P.trial?`Best version on trial: day ${P.trial.day} of ${P.trial.of}, decides ${e(P.trial.decide)}<br>`:''}${P.adopted?`Adopted ${e(P.adopted.since)}: ${e(P.adopted.fixes.join('; '))}<br>`:''}</div>
      ${frWriteUp(x.film).map(t=>`<div style="font-size:12px;line-height:1.5;margin:4px 0">${e(t)}</div>`).join('')}</div>`;}catch(e){return'';}}
if(typeof window!=='undefined'&&!window.__FR_WIRED__){window.__FR_WIRED__=1;
  /* the live gate rides on the official card after the Retreat's: same answer as before unless an adopted fix skips the call */
  if(typeof isOfficial==='function'){const IO1=isOfficial;isOfficial=function(x){const ok=IO1(x);if(!ok)return ok;return frGate(x)?false:ok;};}
  if(typeof retreatHtml==='function'){const RH0=retreatHtml;retreatHtml=function(v){let h='';try{h=filmHtml(v);}catch(e){}return RH0(v)+h;};}
  if(typeof retreatPub==='function'){const RP0=retreatPub;retreatPub=function(v){const P=RP0(v);let F=null;try{F=filmPub(v);}catch(e){}if(!F)return P;return{...(P||{twin:null,trying:null,walk:null,conf:null,story:[]}),film:F};};}
  if(!window.__NO_BACKFILL__&&!window.__NO_FILM__){window.addEventListener('load',()=>setTimeout(()=>{frTick().catch(()=>{});},170e3));setInterval(()=>{frTick().catch(()=>{});},45*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={frCut,frSpotCut,frTeamRows,frTeamFilm,frTeamFixes,frRow,frSpecs,frSpecId,frMatch,frSpecLabel,frStat,frAdd,frZ,frP,frBH,frVerdict,frPockets,frProj,frScoreStudy,frHit,frEvalSet,frMarket,frConf,frBest,frStudy,frCompact,frStep,frWriteUp,lcSplit,frFixKey,frFixLabel,FR_TAG,LC_FROM};
