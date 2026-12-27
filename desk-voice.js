/* ═══ THE VOICES (v2.44) — every character explains its pick like a person ═════════════
   Loaded on every sport page after desk-mind.js.

   A read has five beats, in the character's own voice and in plain English:
     the take  — one line, in character
     the story — the people and the situation: players, injuries, rest, form, history
     the proof — two or three numbers that back the story, said plainly
     the worry — what beats us tonight (an honest read always has one)
     the price — why this number is still worth it
   The rules: every fact comes from a data row the app holds (no row, no sentence); a small
   sample is called small; the machine's words stay in "show the math" underneath. The brain
   picks the side, the heart explains it — a story never changes a pick. */

const VX_CACHE=new Map();let VX_SIG='';const VX_FROM='2026-10-18';
const vxSp=sp=>(typeof CONF_SP_LAB!=='undefined'&&CONF_SP_LAB[sp])||String(sp||'').toUpperCase();
const vxPct=p=>Math.round(p*100)+'%';
const vxPrice=p=>p==null?'':(+p>0?'+':'')+(+p);
const vxN=(v,d)=>{v=+v;return Math.abs(v)<10?v.toFixed(d==null?1:d).replace(/\.0$/,''):Math.round(v).toString();};
const vxR=v=>{v=+v;return Math.abs(v)<10?v.toFixed(1):Math.round(v).toString();};
/* a team as people say it — "Dallas", "Ohio State", "Tampa Bay": its display name minus the nickname,
   read from the games the app holds; the abbreviation when it has nothing better */
const VX_NAMES={},VX_REC={};let VX_NAMES_TS=0;
const VX_MASCOT2=/\s+(Crimson Tide|Fighting Irish|Blue Devils|Yellow Jackets|Tar Heels|Sun Devils|Horned Frogs|Red Raiders|Nittany Lions|Golden Gophers|Golden Eagles|Mean Green|Demon Deacons|Scarlet Knights|Golden Bears|Black Knights|Golden Flashes|Green Wave|Ragin' Cajuns|Rainbow Warriors|Golden Hurricane|Red Wolves|Thundering Herd|Blue Raiders|Fighting Illini|Black Bears|Blue Hens|Mountain Hawks|Red Storm|Golden Griffins|Fighting Hawks|Golden Lions|Delta Devils|Big Red|Big Green|Wolf Pack|Maple Leafs|Blue Jackets|Golden Knights|Red Wings|Trail Blazers|Red Sox|White Sox|Blue Jays|Golden Hurricanes|Golden Panthers|Mountain Lions|Red Hawks|Blue Demons|Golden Grizzlies|Purple Eagles|River Hawks|Sea Wolves)$/;
function vxNameIdx(){if(Date.now()-VX_NAMES_TS<60e3)return VX_NAMES;VX_NAMES_TS=Date.now();
  const put=(sp,t)=>{if(!t||!t.abbr)return;const dn=t.displayName||'',nm=t.name||t.shortDisplayName||'';let loc=t.location||'';
    if(!loc&&dn&&nm&&dn.endsWith(' '+nm))loc=dn.slice(0,-nm.length-1);if(!loc&&dn&&!nm)loc=dn;
    if(!loc&&nm&&!dn){const full=nm.trim();loc=VX_MASCOT2.test(full)?full.replace(VX_MASCOT2,''):(full.split(' ').length>1?full.split(' ').slice(0,-1).join(' '):full);}   /* college boards carry the full name only */
    if(loc)VX_NAMES[sp+'|'+t.abbr]=loc;if(t.record&&/^\d+-\d+/.test(String(t.record)))VX_REC[sp+'|'+t.abbr]=String(t.record).match(/^\d+-\d+/)[0];};
  try{['nfl','ncaaf','nhl','nba','ncaab','mlb'].forEach(sp=>{(sportGames(sp)||[]).forEach(g=>{put(sp,g.away);put(sp,g.home);});});}catch(e){}
  [['nhl','d4.nhlgames'],['nba','d4.nbasched'],['ncaab','d4.ncaabsched'],['nfl','d4.nflgames'],['ncaaf','d4.ncaafgames']].forEach(([sp,k])=>{try{const S=roGet(k,{},120e3)||{};const L=[...(S.games||[]),...(S.up||[])];
      Object.values(S).forEach(w=>{if(w&&Array.isArray(w.games))L.push(...w.games);});L.forEach(g=>{put(sp,g.away);put(sp,g.home);});}catch(e){}});
  return VX_NAMES;}
function vxName(sp,ab){try{const n=vxNameIdx()[sp+'|'+ab];if(n)return n;const S=pwrStandings(sp);const d=S&&S.meta&&S.meta[ab]&&S.meta[ab].n;if(d){const full=String(d).trim();if(VX_MASCOT2.test(full))return full.replace(VX_MASCOT2,'');const w=full.split(' ');return w.length>1?w.slice(0,-1).join(' '):full;}}catch(e){}return ab;}
const vxLane=k=>{const[sp,m,t]=String(k||'').split('|');const L={fav:'favorites',dog:'underdogs',over:'overs',under:'unders',side:'sides'}[t]||t;return`${vxSp(sp)} ${L}${m==='spread'?' against the spread':m==='ml'?' on the moneyline':''}`;};
function vxTeams(x){const[A,H]=String(x.game||'').split('@');const m=mkNorm(x.m||x.market),sd=x.sd||x.side;const T=m==='total'?null:(sd==='home'?H:A),O=m==='total'?null:(sd==='home'?A:H);return{A,H,T,O,m,sd};}
function vxGame(sp,game){try{return(sportGames(sp)||[]).find(z=>z.away.abbr+'@'+z.home.abbr===game)||null;}catch(e){return null;}}
/* the players behind a team's numbers: season average, recent form (from the box scores the app has read) */
function vxPlayers(sp,team,n){const K={nfl:[['py','passing yards'],['ry','rushing yards'],['wy','receiving yards']],ncaaf:[['py','passing yards'],['ry','rushing yards'],['wy','receiving yards']],
    nhl:[['pts','points'],['g','goals'],['s','shots']],nba:[['pts','points'],['reb','rebounds'],['ast','assists']],ncaab:[['pts','points']],mlb:[['tb','total bases'],['h','hits']]}[sp]||[];
  const out=[];try{const D=pstDb(sp);K.forEach(([k,lab])=>{const P=Object.values(D.p).filter(p=>p.team===team&&p.s&&p.s[k]&&p.s[k].gp>=3&&(typeof propShown!=='function'||propShown(sp,p.name,team,{k}))).sort((a,b)=>(b.s[k].sum/b.s[k].gp)-(a.s[k].sum/a.s[k].gp))[0];
      if(!P||out.some(o=>o.name===P.name))return;const S=P.s[k];const mean=S.sum/S.gp,ema=S.ema;if(!(mean>0))return;
      out.push({name:P.name,k,lab,mean,ema:isFinite(ema)?ema:null,gp:S.gp,hot:isFinite(ema)&&ema>=mean*1.2&&ema-mean>=(sp==='nhl'?0.25:sp==='nfl'||sp==='ncaaf'?12:1.5),cold:isFinite(ema)&&ema<=mean*0.8&&mean-ema>=(sp==='nhl'?0.25:sp==='nfl'||sp==='ncaaf'?12:1.5)});});}catch(e){}
  return out.slice(0,n||3);}
const VX_SIT={oppb2b:(T,O)=>`${O} played last night — tonight is the second night of a back-to-back`,restedge:(T,O)=>`${T} is rested and ${O} isn't`,b2b:(T,O)=>`${T} played last night`,
  '3in4':(T,O)=>`${T} is playing its third game in four nights`,opp3in4:(T,O)=>`${O} is playing its third game in four nights`,road3:(T,O)=>`${T} is on its third straight road game`,
  shortweek:(T,O)=>`${T} is on a short week`,oppshort:(T,O)=>`${O} is on a short week`,offbye:(T,O)=>`${T} is coming off a bye`,oppoffbye:(T,O)=>`${O} is coming off a bye`,restplus:(T,O)=>`${T} has three or more extra days of rest`,
  hot5:(T,O)=>`${T} has won four of its last five`,cold5:(T,O)=>`${T} has won one or fewer of its last five`,divgame:()=>`it's a division game — they know each other`,
  homedog:(T)=>`${T} is a home underdog`,roadfav:(T)=>`${T} is favored on the road`,westearly:(T)=>`${T} is a West Coast team in an early kickoff — its body clock says 10 a.m.`,westnight:(T)=>`${T} is a West Coast team in a night game against an Eastern team`,
  'talent+':(T)=>`${T} has the clear talent edge`,'talent-':(T,O)=>`${O} has the clear talent edge`,'mismatch+':(T)=>`${T} owns a top-vs-bottom mismatch somewhere on the field`,'mismatch-':(T,O)=>`${O} owns a top-vs-bottom mismatch`,
  qbstar:(T)=>`${T}'s quarterback is in the top 5% in passer rating`,qbbust:(T)=>`${T}'s quarterback is in the bottom 5%`,oppqbstar:(T,O)=>`${O}'s quarterback is in the top 5%`,oppqbbust:(T,O)=>`${O}'s quarterback is in the bottom 5%`,qbfading:(T)=>`${T}'s quarterback has faded over his last three games`,
  goaliestar:(T)=>`${T}'s goalie is in the top 20% in save percentage`,goaliebust:(T)=>`${T}'s goalie is in the bottom 20%`,oppgoaliestar:(T,O)=>`${O}'s goalie is in the top 20% in save percentage`,oppgoaliebust:(T,O)=>`${O}'s goalie is in the bottom 20%`,
  pythlucky:(T)=>`${T} has won more than its scoring says it should`,pythunlucky:(T)=>`${T} has won fewer than its scoring has earned`,
  h2hedge:(T)=>`${T} leads the head-to-head series`,h2hfade:(T)=>`${T} trails the head-to-head series`,wind15:()=>`the wind is blowing 15+ mph`,cold32:()=>`it's freezing — 32° or colder`,dome:()=>`it's indoors, so no weather`};
/* the spots people actually talk about come first: rest and travel, then talent, then the price's role */
const VX_SIT_ORDER=['restedge','oppb2b','opp3in4','oppshort','offbye','restplus','westearly','westnight','qbstar','oppqbbust','goaliestar','oppgoaliebust','talent+','mismatch+','hot5','pythunlucky','h2hedge','divgame','homedog','roadfav','wind15','cold32','dome'];
const vxSitRank=k=>{const i=VX_SIT_ORDER.indexOf(k);return i<0?99:i;};
const VX_BAD=new Set(['b2b','3in4','road3','shortweek','oppoffbye','cold5','talent-','mismatch-','qbbust','oppqbstar','qbfading','goaliebust','oppgoaliestar','pythlucky','h2hfade']);
/* every fact the app holds about this pick — each one a sentence it can stand behind */
function vxFacts(x){const sp=x.sp,d=String(x.date||x.d||today()).slice(0,10);const{A,H,T,O,m,sd}=vxTeams(x);const F={x,sp,d,A,H,T,O,m,sd,Tn:T?vxName(sp,T):null,On:O?vxName(sp,O):null,An:vxName(sp,A),Hn:vxName(sp,H)};
  const V=roGet(VOICES_KEY,[],30e3)||[];const calls=V.filter(c=>c.sp===sp&&c.game===x.game&&c.market===m&&String(c.date).slice(0,10)===d&&CHARS[c.voice]);F.calls=calls;
  F.on=calls.filter(c=>c.side===sd);F.off=calls.filter(c=>c.side!==sd);
  /* the Sim's read and the projected final */
  try{const s=calls.find(c=>c.voice==='Sim'&&(c.simP!=null||c.pUsed!=null));if(s){const p=s.pUsed!=null?s.pUsed:s.simP;F.sim=s.side===sd?p:1-p;}}catch(e){}
  try{const L=simLockFor(sp,x.game,d);if(L&&L.a!=null&&L.h!=null)F.proj={a:+L.a,h:+L.h};else{const g=vxGame(sp,x.game);const S=g?sportSims(sp)[g.id]:null;if(S&&S.awayProj!=null)F.proj={a:+S.awayProj,h:+S.homeProj};}}catch(e){}
  /* power, standing, form, luck */
  try{const R=pwrRank(sp);if(R&&R.by[A]&&R.by[H]){const a=R.by[A],h=R.by[H];F.pw={a,h,hfa:R.h||0,unit:(PWR_CFG[sp]||{}).unit||'pts',n:R.teams.length};
    const mH=h.r-a.r+(R.h||0);F.pw.marginH=mH;
    if(T){const me=T===H?h:a,op=T===H?a:h;F.pw.me=me;F.pw.op=op;F.pw.mT=T===H?mH:-mH;
      const odr=[...R.teams].sort((p,q)=>q.def-p.def).findIndex(t=>t.abbr===op.abbr)+1,tor=[...R.teams].sort((p,q)=>q.off-p.off).findIndex(t=>t.abbr===me.abbr)+1;F.pw.tor=tor;F.pw.odr=odr;}}}catch(e){}
  /* players and injuries */
  try{if(T){F.pl=vxPlayers(sp,T,3);F.plO=vxPlayers(sp,O,2);}else{F.pl=[...vxPlayers(sp,A,2),...vxPlayers(sp,H,2)];}}catch(e){}
  try{const g={id:x.gid,espnId:x.gid};const I=x.gid?injFor(sp,g):null;if(I){const take=ab=>(I[ab]||[]).filter(i=>INJ_W(i.st)>=0.5).slice(0,2);F.injO=O?take(O):[];F.injT=T?take(T):[];if(!T){F.injA=take(A);F.injH=take(H);}}}catch(e){}
  try{const G=scoutGame(sp,A,H);if(G){F.flags=(G.flags||[]).map(f=>({...f,mine:T?f.team===T:null}));}}catch(e){}
  /* the situation tags on this call, and which of them have proven real */
  try{const c=F.on.find(c=>Array.isArray(c.f))||calls.find(c=>Array.isArray(c.f));const fs=(c&&c.f)||[];const FT=factorTable(sp);
    F.sit=fs.filter(k=>VX_SIT[k]).map(k=>({k,bad:VX_BAD.has(k),proven:!!(FT[k]&&FT[k].adj),adj:FT[k]&&FT[k].adj||0,n:FT[k]&&FT[k].n||0}));}catch(e){F.sit=[];}
  /* this season's meetings */
  try{F.met=pwrGames(sp).filter(q=>(q[1]===A&&q[2]===H)||(q[1]===H&&q[2]===A)).slice(-3);}catch(e){}
  /* outside reads: predicted scores, trends, the public */
  try{const p=predFor(sp,x.game);if(p&&p.a!=null)F.pred={a:+p.a,h:+p.h,src:/covers|oddsshark/i.test(p.src||'')?'the Covers computer':'the outside projection'};}catch(e){}
  try{const I=roGet(INTEL_KEY,[],30e3)||[];const Tr=I.filter(t=>t.sp===sp&&t.kind==='trend'&&t.game===x.game&&String(t.date||'').slice(0,10)===d);F.trPro=Tr.filter(t=>trendBacks(t.text,{m,sd})>0).map(t=>t.text);F.trCon=Tr.filter(t=>trendBacks(t.text,{m,sd})<0).map(t=>t.text);
    const R=I.filter(t=>t.sp===sp&&t.kind==='cons'&&t.game===x.game&&(typeof consFresh!=='function'||consFresh(t,d)));const mk=m==='ml'?'moneyline':m;const r=R.filter(t=>t.market===mk).pop()||R.filter(t=>t.market==='moneyline').pop();
    if(r){const k=m==='total'?'overPct':'homePct';const v=r[k]!=null?+r[k]:null;if(v!=null)F.pub={pct:m==='total'?(sd==='over'?v:100-v):(sd==='home'?v:100-v),metric:r.metric==='money'?'the money':'the tickets'};}}catch(e){}
  /* the price */
  try{const pr=x.price!=null?amerOk(x.price):null;if(pr!=null)F.imp=imp(pr);F.price=pr;}catch(e){}
  try{const sq=squadOn(sp,x.game,d,m,sd);if(sq&&sq.best)F.squad={name:squadName(sq.best),w:sq.best.w,l:sq.best.n-sq.best.w};}catch(e){}
  return F;}
/* one character's record where this pick lives */
function vxRecord(v,F,c){const out={};try{const lk=laneKey(F.sp,F.m,F.sd,F.x.price,F.x.line);const L=lk&&(laneTable().BYV[v]||{})[lk];if(L&&L.n>=6)out.lane={w:L.w,l:L.n-L.w,lab:vxLane(lk),u:L.u};}catch(e){}
  try{if(c){const H=charHist(roGet(VOICES_KEY,[],30e3)||[],c);const t=H&&H.H&&H.H.team;if(t&&t.n>=4)out.team={w:t.w,l:t.l};const h=H&&H.H&&H.H.h2h;if(h&&h.n>=3)out.h2h={w:h.w,l:h.l};}}catch(e){}
  try{const s=statusOf(v,F.sp,F.d);if(s)out.status=s;const o=((statusSnap(F.d)||{}).by||{})[v+'|'+F.sp];if(o)out.st=o;}catch(e){}
  return out;}
const vxSmall=n=>n<10?` — only ${n} game${n===1?'':'s'}, so it's a footnote, not the reason`:'';
/* the beats, as sentences, from the facts (each returns null when the data isn't there) */
const VXS={
  proj:F=>F.proj?`My projected final is ${F.An} ${vxN(F.proj.a)}, ${F.Hn} ${vxN(F.proj.h)}${F.m==='total'&&F.x.line!=null?` — ${vxN(F.proj.a+F.proj.h)} total against a line of ${F.x.line}`:''}.`:null,
  sim:F=>F.sim!=null&&F.T?`Played 10,000 times, ${F.Tn} ${F.m==='ml'?'wins':'covers'} ${vxPct(F.sim)} of them.`:F.sim!=null?`Played 10,000 times, the ${F.sd} hits ${vxPct(F.sim)} of them.`:null,
  power:F=>{if(!F.pw||!F.T)return null;const rec=ab=>{try{vxNameIdx();const r=VX_REC[F.sp+'|'+ab];if(r)return` (${r})`;if(F.sp==='ncaaf'||F.sp==='ncaab')return'';const t=seasonTeam(F.sp,ab);return t&&t.gp>=3?` (${t.w}-${t.l})`:'';}catch(e){return'';}};   /* the board's own record first; college standings can be conference-only, so no guess there */
    return`${F.Tn} is No. ${F.pw.me.rank} in our power index${rec(F.T)}; ${F.On} is No. ${F.pw.op.rank}${rec(F.O)}.`;},
  powerLine:F=>{if(!F.pw||!F.T)return null;const dp=F.sp==='nhl'||F.sp==='mlb'?1:1;const mT=F.pw.mT;
    if(F.m==='spread'&&F.x.line!=null){const cov=mT+(+F.x.line);return`On ratings alone ${F.Tn} ${mT>=0?'wins by '+vxN(mT,dp):'loses by '+vxN(-mT,dp)}, and the line gives ${vxPrice(F.x.line)} — ${cov>0?`a ${vxN(cov,dp)}-${F.pw.unit==='pts'?'point':F.pw.unit.replace(/s$/,'')} cushion`:`short by ${vxN(-cov,dp)}`}.`;}
    if(F.m==='ml')return mT>0?`On ratings ${F.Tn} is the better team by ${vxN(mT,dp)} ${F.pw.unit}.`:null;return null;},
  matchup:F=>F.pw&&F.T&&F.pw.tor&&F.pw.odr&&(F.pw.tor<=8||F.pw.odr>=F.pw.n-7)?`${F.Tn}'s offense ranks No. ${F.pw.tor} and runs into a defense ranked No. ${F.pw.odr}.`:null,
  form:F=>{if(!F.pw||!F.T)return null;const f=s=>{const t=String(s||'');const w=(t.match(/W/g)||[]).length,l=(t.match(/L/g)||[]).length;return w+l?`${w}-${l}`:null;};const a=f(F.pw.me.last5),b=f(F.pw.op.last5);return a&&b?`Over the last five, ${F.Tn} is ${a} and ${F.On} is ${b}.`:null;},
  luck:F=>{if(!F.pw||!F.T)return null;if(F.pw.op.luck>=1.5)return`${F.On} has won about ${vxN(F.pw.op.luck)} more games than its scoring says it should — that tends to even out.`;if(F.pw.me.luck<=-1.5)return`${F.Tn} has about ${vxN(-F.pw.me.luck)} fewer wins than its scoring has earned — it's better than its record.`;return null;},
  players:F=>{const P=(F.pl||[]).filter(p=>p.gp>=3);if(!P.length)return null;const p=P.find(q=>q.hot)||P[0];
    return`${p.name} averages ${vxR(p.mean)} ${p.lab} a game${p.hot&&p.ema!=null?`, and ${vxR(p.ema)} over his recent games — he's hot`:''}${vxSmall(p.gp)}.`;},
  injO:F=>F.injO&&F.injO.length?`${F.On} is without ${F.injO.map(i=>`${i.n} (${i.pos}, ${String(i.st).toLowerCase()})`).join(' and ')}.`:null,
  flags:F=>{const f=(F.flags||[]).find(z=>z.mine===true)||(F.T?null:(F.flags||[])[0]);return f?`The matchup to watch: ${f.txt.replace(/^\S+\s/,F.T&&f.team===F.T?F.Tn+' ':'')}.`:null;},
  sit:F=>{const S=(F.sit||[]).filter(s=>!s.bad).sort((a,b)=>(b.proven?1:0)-(a.proven?1:0)||vxSitRank(a.k)-vxSitRank(b.k));if(!S.length||!F.T)return null;const s=S[0];
    return`${VX_SIT[s.k](F.Tn,F.On).replace(/^./,c=>c.toUpperCase())}${s.proven?` — and that spot has proven real on our graded games (${s.adj>0?'+':''}${(s.adj*100).toFixed(1)} points)`:s.n?` — a spot we're still testing (${s.n} graded games)`:''}.`;},
  met:F=>F.met&&F.met.length?`They already met this season: ${F.met.map(q=>`${q[1]} ${q[3]}–${q[4]} ${q[2]}`).join(', ')}${vxSmall(F.met.length)}.`:null,
  pred:F=>F.pred?`${F.pred.src.replace(/^./,c=>c.toUpperCase())} has it ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}.`:null,
  trend:F=>F.trPro&&F.trPro.length?`${String(F.trPro[0]).replace(/\.$/,'')}.`:null,
  pub:F=>F.pub?(F.pub.pct<=35?`Only ${Math.round(F.pub.pct)}% of ${F.pub.metric} is on this side — we're fading the crowd.`:F.pub.pct>=65?`${Math.round(F.pub.pct)}% of ${F.pub.metric} is on this side too — popular, so the price already knows.`:`The public is split (${Math.round(F.pub.pct)}% on this side).`):null,
  others:F=>{const v=F.on.filter(c=>isVoter(c.voice)&&c.voice!=='Sim');const all=F.calls.filter(c=>isVoter(c.voice)&&c.voice!=='Sim');if(all.length<3||v.length*2<all.length)return null;
    return v.length===all.length?`All ${all.length} characters reading this game agree.`:`${v.length} of the ${all.length} characters reading this game are on the same side${v.length===all.length-1?' — one holdout':''}.`;},
  squad:F=>F.squad?`${F.squad.name} are all on it — they're ${F.squad.w}-${F.squad.l} when they agree.`:null};
/* what beats us — the honest part */
function vxWorry(F,v,rec){const W=[];
  if(F.injT&&F.injT.length)W.push(`${F.Tn} is missing ${F.injT.map(i=>`${i.n} (${i.pos})`).join(' and ')} — that's the hole.`);
  const hotO=(F.plO||[]).find(p=>p.hot);if(hotO)W.push(`${hotO.name} is hot for ${F.On} — ${vxR(hotO.ema)} ${hotO.lab} a game lately. He can beat this on his own.`);
  const badS=(F.sit||[]).find(s=>s.bad);if(badS&&F.T)W.push(`${VX_SIT[badS.k](F.Tn,F.On).replace(/^./,c=>c.toUpperCase())}.`);
  const fl=(F.flags||[]).find(z=>z.mine===false);if(fl)W.push(`${fl.txt.replace(/^\S+\s/,F.On+' ')} — the matchup working against us.`);
  const off=F.off.filter(c=>isVoter(c.voice));if(off.length>=2){const nm=off.slice(0,3).map(c=>charName(c.voice).replace(/^The /,'the '));const list=nm.length>1?nm.slice(0,-1).join(', ')+' and '+nm[nm.length-1]:nm[0];
    W.push(`${list.replace(/^./,c=>c.toUpperCase())}${off.length>3?', and others,':''} see it the other way.`);}
  if(F.trCon&&F.trCon.length)W.push(`One trend fights it: ${String(F.trCon[0]).replace(/\.$/,'')}.`);
  if(rec.status==='YELLOW'||rec.status==='ORANGE')W.push(`Full disclosure: I've been cold in ${vxSp(F.sp)} lately (${rec.st?rec.st.w+'-'+(rec.st.n-rec.st.w):''} over four weeks).`);
  if(F.sim!=null&&F.imp!=null&&Math.abs(F.sim-F.imp)>0.12)W.push(`My number is ${Math.round(Math.abs(F.sim-F.imp)*100)} points away from the market's. When the model and the market disagree that much, the model is usually the one that's wrong.`);
  if(W[0])return W[0];const sp=F.sp;
  return F.m==='total'?`${sp==='nhl'?'One empty-net goal':sp==='mlb'?'One big inning':sp==='nba'||sp==='ncaab'?'A late foul-fest':'One garbage-time score'} can swing a total like this — nothing here is a lock.`
    :F.m==='spread'?`${sp==='nhl'?'An empty-net goal':sp==='mlb'?'One run':sp==='nba'||sp==='ncaab'?'Late free throws':'A late field goal or a backdoor cover'} can decide a number like this — nothing here is a lock.`
    :`${sp==='nhl'?'A hot goalie':sp==='mlb'?'One swing':sp==='nba'||sp==='ncaab'?'One cold shooting night':'A turnover or two'} can flip a game like this — nothing here is a lock.`;}
function vxPriceLine(F,cf,rec){if(F.imp==null)return null;const ev=cf!=null&&F.price!=null?cf*americanToDecimal(F.price)-1:null;
  const gap=cf!=null&&F.sim!=null&&Math.abs(cf-F.sim)>=0.05;const L=rec&&rec.lane;
  const why=!gap?'':L&&((cf>F.sim&&L.w>L.l)||(cf<F.sim&&L.w<L.l))?` The simulation alone says ${vxPct(F.sim)}; my ${L.w}-${L.l} record on ${L.lab} is why my confidence ${cf>F.sim?'runs higher':'runs lower'}.`
    :` The simulation alone says ${vxPct(F.sim)}; my confidence also weighs the market's price and my record in spots like this.`;
  return`At ${vxPrice(F.price)} the book needs this to hit ${vxPct(F.imp)} of the time. ${cf!=null?`I have it at ${vxPct(cf)}${ev!=null?(ev>0.005?` — the price pays more than the risk.`:ev<-0.005?` — I like the side more than the price.`:` — about fair.`):'.'}`:''}${why}`;}
/* each character's voice: what it leads with, how it opens, and how it talks */
const VOICES={
  Sim:{story:['proj','injO','players','flags'],proof:['sim','powerLine'],take:F=>F.sim!=null?`I ran this game 10,000 times. ${F.T?F.Tn+' wins':'The '+F.sd+' hits'} ${vxPct(F.sim)} of them.`:null},
  Judge:{story:['pred','trend','players','injO'],proof:['others','sim','powerLine'],take:F=>{const v=F.on.filter(c=>isVoter(c.voice)&&c.voice!=='Sim').length,n=F.calls.filter(c=>isVoter(c.voice)&&c.voice!=='Sim').length;
    return n>=3?`I weigh every witness by how often they've been right — and ${v>=n-1?'nearly all of them':'the ones I trust most'} point to ${F.T?F.Tn:'the '+F.sd}.`:`The evidence points to ${F.T?F.Tn:'the '+F.sd}.`;}},
  Coach:{story:['sit','form','injO','players'],proof:['sit','powerLine'],take:F=>{const s=(F.sit||[]).find(z=>!z.bad);return s&&F.T?`This is a spot game, and the spot belongs to ${F.Tn}.`:F.T?`I like ${F.Tn}'s matchup and form tonight.`:`The situation says ${F.sd}.`;}},
  'Most common':{story:['players','injO','sit'],proof:['sim'],take:(F,c)=>{const m=String((c&&c.score)||'').match(/(\d+)\D+(\d+)/);return m?`My single most likely final: ${F.An} ${m[1]}, ${F.Hn} ${m[2]}.`:null;}},
  Pred:{story:['players','injO'],proof:['sim','powerLine'],take:F=>F.pred?`The outside projection has it ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)} — and I go where it points.`:null},
  Covers:{story:['players','injO'],proof:['sim'],take:F=>F.pred?`The Covers computer has it ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}.`:null},
  Trends:{story:['trend','met','sit'],proof:['others'],take:F=>F.trPro&&F.trPro.length?`History is on ${F.T?F.Tn+"'s":'the '+F.sd+"'s"} side tonight.`:`The trends lean ${F.T?F.Tn:'the '+F.sd}.`},
  Consensus:{story:['pub'],proof:['others'],take:F=>F.pub?(F.pub.pct<=35?`The crowd is on the other side. I'm not.`:`Follow the money — it's on ${F.T?F.Tn:'the '+F.sd}.`):`I read the crowd, and the crowd tells me ${F.T?F.Tn:'the '+F.sd}.`},
  Power:{story:['power','matchup','met','form','luck'],proof:['powerLine'],take:F=>F.pw&&F.T?(F.pw.mT>0?`On paper, ${F.Tn} is the better team — No. ${F.pw.me.rank} against No. ${F.pw.op.rank}.`:`${F.Tn} is the lower-rated team, but the number gives it enough room.`):null},
  Scout:{story:['players','flags','injO'],proof:['sim'],take:F=>{const p=(F.pl||[]).find(q=>q.hot);return p?`This one comes down to players, and ${p.name} is hot.`:F.T?`I watch the talent, and the talent edge is ${F.Tn}'s.`:`I watch the talent — and the talent says ${F.sd}.`;}},
  Banker:{story:['sim'],proof:['others'],take:F=>`I don't care who wins. I care about the price — and this price is wrong.`},
  Dog:{story:['sim','pub','sit'],proof:['others'],take:(F,c)=>c&&c.dP!=null&&F.T?`Everybody wants the favorite. At this price ${F.Tn} only has to win ${vxPct(+c.dP-(+c.dEdge||0))} — I have it at ${vxPct(+c.dP)}.`:F.T?`The dog is the value here, and the dog is ${F.Tn}.`:null},
  Brain:{story:['others','squad','players'],proof:['sim','powerLine'],take:F=>`Everyone has had their say. When I weigh them by who's been right, it comes out ${F.T?F.Tn:'the '+F.sd}.`},
  Blend:{story:['sim','pub'],proof:['others'],take:F=>F.sim!=null&&F.imp!=null?`The Sim says ${vxPct(F.sim)}, the market says ${vxPct(F.imp)}. I blend them by who's been sharper lately, and it still comes out ${F.T?F.Tn:'the '+F.sd}.`:null}};
/* one character's read on one pick */
function charRead(v,x,c){try{const k=v+'|'+x.sp+'|'+x.game+'|'+mkNorm(x.m||x.market)+'|'+(x.sd||x.side)+'|'+(x.price||'')+'|'+String(x.date||x.d||today()).slice(0,10);
    const V=roGet(VOICES_KEY,[],30e3)||[];const sig=V.length+'|'+(V.length?V[V.length-1].id:'');if(sig!==VX_SIG){VX_CACHE.clear();VX_SIG=sig;}if(VX_CACHE.has(k))return VX_CACHE.get(k);
    const F=vxFacts(x);c=c||F.on.find(z=>z.voice===v)||null;const P=VOICES[v]||VOICES.Judge;const rec=vxRecord(v,F,c);const cf=c?confOf(c):x.cf!=null?x.cf:x.p!=null?x.p:null;
    const used=new Set();const pick=keys=>{for(const key of keys){if(used.has(key))continue;const s=VXS[key]&&VXS[key](F);if(s){used.add(key);return s;}}return null;};
    const take=(P.take&&P.take(F,c))||(F.T?`I'm on ${F.Tn}.`:`I'm on the ${F.sd}.`);
    const story=[pick(P.story),pick(['players','injO','sit','form','met','flags','luck'])].filter(Boolean).slice(0,2);
    const proof=[pick(P.proof)].filter(Boolean);
    if(rec.lane)proof.push(`I'm ${rec.lane.w}-${rec.lane.l} on ${rec.lane.lab}${vxSmall(rec.lane.w+rec.lane.l)}.`);else if(rec.team&&F.T)proof.push(`I'm ${rec.team.w}-${rec.team.l} picking ${F.Tn} games${vxSmall(rec.team.w+rec.team.l)}.`);
    const R={v,name:charName(v),pick:x.pick||charPickText(c||{...x,market:mkNorm(x.m||x.market),side:x.sd||x.side}),price:F.price,cf,take,story,proof:proof.slice(0,2),worry:vxWorry(F,v,rec),priceLine:vxPriceLine(F,cf),status:rec.status||null,skill:!!x.skill,
      under:cf!=null&&!(c&&isOfficial(c))};R.priceLine=vxPriceLine(F,cf,rec);
    VX_CACHE.set(k,R);return R;}catch(e){return null;}}
/* who speaks for a pick: the ticket's own character, else the most confident official one, then up to two more */
/* ══ v3.5.109 · Dec 24, Chris: "Why when I look at character reads are there characters with major losing records represented in
   those reads… they should be able to bet but their insight should be shot… even if their confidence is high on it". From Dec 24 a
   read (the lead line on the Best 3, the VIP card, "Why we like it", the public page) only goes to a character whose record in THAT
   lane (sport · bet type · favorite/dog/over/under, the same lanes as Sniper/Steady/Trap) is not losing money once it has 20+ graded
   calls there, and never to one marked Trap or Noise there. A lane with fewer than 20 graded calls can still speak (no verdict yet).
   The character still bets: its call, its confidence and its official status don't change. Ranked: proven lanes first (Sniper,
   then Steady), then official, then confidence. On Dec 24 at 10 AM, 4 of 16 lead reads came from a character losing money in that lane. */
const VX_PROVEN_FROM='2026-12-24',VX_PROVEN_N=20;
function vxSigLane(c){try{return typeof sigLaneOf==='function'?sigLaneOf(c.voice,{sp:c.sp,m:mkNorm(c.market),sd:c.side,price:c.price,line:c.line}):null;}catch(e){return null;}}
function vxReadOk(c){const L=vxSigLane(c);if(!L)return true;if(L.badge==='trap'||L.badge==='noise')return false;return!(L.n>=VX_PROVEN_N&&L.u<0);}
function vxProvenRank(c){const L=vxSigLane(c);return L&&L.badge==='sniper'?2:L&&L.badge==='steady'?1:0;}
function pickReads(x,max){try{const sp=x.sp,m=mkNorm(x.m||x.market),sd=x.sd||x.side,d=String(x.date||x.d||today()).slice(0,10);
    const V=roGet(VOICES_KEY,[],30e3)||[];let on=V.filter(c=>c.sp===sp&&c.game===x.game&&c.market===m&&c.side===sd&&String(c.date).slice(0,10)===d&&CHARS[c.voice]);
    if(d>=VX_PROVEN_FROM){if(x.v){const own=on.find(c=>c.voice===x.v);if(own&&!own.seat&&!vxReadOk(own))return[];}on=on.filter(c=>c.seat||vxReadOk(c));}   /* v3.5.109 · only a character not losing money in this lane speaks */
    const rank=c=>(c.seat?1000:0)+(d>=VX_PROVEN_FROM?vxProvenRank(c)*100:0)+(isOfficial(c)?1:0)*10+(confOf(c)||0);on.sort((a,b)=>rank(b)-rank(a));
    const lead=x.v&&on.find(c=>c.voice===x.v)?on.find(c=>c.voice===x.v):on[0];if(!lead&&(!x.v||d>=VX_PROVEN_FROM))return[];
    const who=[lead?lead.voice:x.v,...on.filter(c=>!lead||c.voice!==lead.voice).map(c=>c.voice)].filter((v,i,a)=>v&&a.indexOf(v)===i).slice(0,max||3);
    return who.map(v=>{const c=on.find(c=>c.voice===v);const R=charRead(v,{...x,sp,m,sd,date:d},c);if(R&&c&&d>=VX_PROVEN_FROM){const L=vxSigLane(c);if(L)R.slane={w:L.w,l:L.l,u:L.u,b:L.badge||null,lab:L.lab};}return R;}).filter(Boolean);}catch(e){return[];}}
/* the lane chip on a read: its record where it's speaking (glows gold for a Sniper lane) */
function vxLaneChip(R){const L=R&&R.slane;if(!L||!(L.w+L.l))return'';const sn=L.b==='sniper';
  return` <span class="vx-lane${sn?' sn':''}" title="${txtEsc(L.lab||'')}">${sn?'🎯 ':''}${L.w}-${L.l} · ${L.u>=0?'+':''}${(+L.u).toFixed(1)}u in this lane</span>`;}
if(typeof document!=='undefined'&&!document.getElementById('vxLaneCss')){try{const st=document.createElement('style');st.id='vxLaneCss';
  st.textContent='.vx-lane{display:inline-block;margin-left:4px;padding:1px 7px;border-radius:999px;font:600 9.5px/1.6 ui-monospace,monospace;color:#9fe7c4;background:rgba(52,211,153,.08);border:1px solid rgba(52,211,153,.35);letter-spacing:.02em;vertical-align:1px}'
   +'.vx-lane.sn{color:#ffe08a;background:linear-gradient(90deg,rgba(255,215,94,.16),rgba(255,215,94,.04));border-color:rgba(255,215,94,.55);box-shadow:0 0 10px rgba(255,215,94,.25)}'
   +'.b3-nm{text-shadow:0 0 8px rgba(125,211,252,.35)}';(document.head||document.documentElement).appendChild(st);}catch(e){}}
/* as text (the public page, Telegram, the reel) and as a card (the app) */
function readText(R,short){if(!R)return'';if(short)return R.take;return[R.take,...R.story,...R.proof,'The worry: '+R.worry,R.priceLine].filter(Boolean).join(' ');}
function readHtml(R,lead){if(!R)return'';const C=CHARS[R.v]||{};const st=R.status&&BOOK_ENDS[R.status]?`<span title="${txtEsc(BOOK_ENDS[R.status].lab)}">${BOOK_ENDS[R.status].ico}</span>`:'';
  if(!lead)return`<div class="vx-one"><b style="color:${C.color||'var(--chalk)'}">${txtEsc(R.name)}</b>${st}${vxLaneChip(R)} <span>“${txtEsc(R.take)}”</span></div>`;
  return`<div class="vx-read" style="border-left:3px solid ${C.color||'var(--gold)'}"><div class="vx-who"><b style="color:${C.color||'var(--gold)'}">${txtEsc(R.name)}</b>${st}${vxLaneChip(R)}${R.cf!=null?` <span class="mono" style="font-size:10px;color:var(--mute)">${vxPct(R.cf)}${R.under?' · under the 70% bar':''}</span>`:''}</div>
    <div class="vx-take">“${txtEsc(R.take)}”</div>${R.story.length?`<div class="vx-b">${R.story.map(txtEsc).join(' ')}</div>`:''}${R.proof.length?`<div class="vx-b">${R.proof.map(txtEsc).join(' ')}</div>`:''}
    <div class="vx-b vx-w"><b>The worry:</b> ${txtEsc(R.worry)}</div>${R.priceLine?`<div class="vx-b vx-p">${txtEsc(R.priceLine)}</div>`:''}</div>`;}
/* "Why we like it": the characters speak first; the numbers sit under "Show the math" */
/* the panel is written when you open it (a board with 40 picks shouldn't compute 40 reads it never shows) */
const VX_LAZY=new Map();
function vxWhyInner(x,WHY0){let Rs=[];try{Rs=pickReads(x,3);}catch(e){}if(!Rs.length)return null;
  let W=null;try{W=pickWhy(x);}catch(e){}const id='w'+Math.abs(simHash(x.sp+x.game+x.pick)).toString(36);const script=readText(Rs[0]);
  return`<div style="font-size:11.5px;line-height:1.45;padding:4px 2px">${readHtml(Rs[0],true)}${Rs.slice(1).map(R=>readHtml(R,false)).join('')}
      ${W&&W.bullets.length?`<details class="vx-math"><summary class="mono" style="font-size:9.5px;color:var(--mute);cursor:pointer">🔢 Show the math</summary>${W.bullets.map(b=>`<div style="padding:1px 0">• ${txtEsc(b)}</div>`).join('')}</details>`:''}
      <div style="margin-top:6px;padding:7px 9px;border-radius:8px;background:var(--panel2)"><div class="mono" style="font-size:9px;color:var(--mute)">🎬 REEL SCRIPT — in ${txtEsc(Rs[0].name)}'s voice</div><div id="${id}">${txtEsc(script)}</div>
      <button style="font-size:10px;margin-top:4px" onclick="copyText(document.getElementById('${id}').textContent,'Script copied.')">Copy script</button></div></div>`;}
let VX_WHY0=null;
function vxWhyFill(el,key){try{if(!el||!el.open||el.__vx)return;el.__vx=1;const x=VX_LAZY.get(key);if(!x)return;const box=el.querySelector('.vx-lazy');if(!box)return;
  const inner=vxWhyInner(x);if(inner){box.outerHTML=inner;return;}const tmp=document.createElement('div');tmp.innerHTML=VX_WHY0(x,true);const d=tmp.querySelector('details');box.outerHTML=d?d.innerHTML.replace(/^[\s\S]*?<\/summary>/,''):'';}catch(e){}}
if(typeof whyHtml==='function'&&typeof window!=='undefined'&&!window.__VX_WHY__){window.__VX_WHY__=1;const WHY0=whyHtml;VX_WHY0=WHY0;
  whyHtml=function(x,open){if(open){const inner=vxWhyInner(x);if(!inner)return WHY0(x,open);
      return`<details class="why" open style="margin:4px 0 2px"><summary class="mono" style="font-size:10px;color:var(--gold);cursor:pointer">📝 Why we like it</summary>${inner}</details>`;}
    const key=[x.sp,x.game,x.pick||'',mkNorm(x.m||x.market||''),x.sd||x.side||'',x.price||'',String(x.date||x.d||'').slice(0,10),x.v||''].join('|');if(VX_LAZY.size>800)VX_LAZY.clear();VX_LAZY.set(key,{...x});
    return`<details class="why" style="margin:4px 0 2px" ontoggle="vxWhyFill(this,${txtEsc(JSON.stringify(key))})"><summary class="mono" style="font-size:10px;color:var(--gold);cursor:pointer">📝 Why we like it</summary><div class="vx-lazy sub mono" style="font-size:10px">…</div></details>`;};}
/* the reads ride along wherever the app hands out "why" (the public page, the worker's copy) */
if(typeof pickWhy==='function'&&typeof window!=='undefined'&&!window.__VX_PW__){window.__VX_PW__=1;const PW0=pickWhy;
  pickWhy=function(x0){const W=PW0(x0);try{if(String(x0.date||x0.d||today()).slice(0,10)<VX_FROM)return W;const Rs=pickReads({...x0,m:mkNorm(x0.m||x0.market),sd:x0.sd||x0.side},2);if(Rs.length){W.read={who:Rs[0].name,v:Rs[0].v,take:Rs[0].take,text:readText(Rs[0]),also:Rs.slice(1).map(R=>({who:R.name,take:R.take}))};}}catch(e){}return W;};}
if(typeof publicFeedCore==='function'&&typeof window!=='undefined'&&!window.__VX_PF__){window.__VX_PF__=1;const PF0=publicFeedCore;
  publicFeedCore=function(full,member){const F=PF0(full,member);   /* v3.5.52 · pass the members' flag through, or the hand-off lost the board and founder blocks */
  try{const S=best5State();const add=x=>{if(!x||x.hidden||!x.why)return;const src=(S.top3||[]).find(y=>y.game===x.game&&y.pick===x.pick)||x;const W=pickWhy({...src,date:S.d});if(W&&W.read)x.why.read=W.read;};
      ((F.today||{}).picks||[]).forEach(add);((F.parlay||{}).legs||[]).forEach(l=>{if(!l||l.hidden||!l.why)return;try{const W=pickWhy({...l,date:(F.parlay||{}).d});if(W&&W.read)l.why.read=W.read;}catch(e){}});}catch(e){}return F;};}
/* Today's Best 3: each pick's lead character, in one line */
if(typeof todayBestHero==='function'&&typeof window!=='undefined'&&!window.__VX_TB__){window.__VX_TB__=1;const TBH0=todayBestHero;
  todayBestHero=function(){const h=TBH0();if(!h)return h;try{const S=best5State();const top=(S.top3||[]);const L=top.map((x,i)=>{const R=pickReads({...x,date:S.d},1)[0];return R?`<div class="vx-tb"><span class="mono" style="color:var(--gold)">${i+1}</span> ${readHtml(R,false)}</div>`:'';}).filter(Boolean);
      if(!L.length)return h;const j=h.lastIndexOf('</div>');return h.slice(0,j)+`<div class="vx-tbs"><div class="mono" style="font-size:9px;color:var(--mute);margin:6px 0 2px">🗣 WHY, IN THEIR WORDS — tap a pick's "Why we like it" for the full read</div>${L.join('')}</div>`+h.slice(j);}catch(e){return h;}};}
/* the VIP card: each Best 3 pick carries its lead character's one line — written once, when the card is built for
   posting (it rides on the card), so every later edit of the post (✅/❌ results) replays the same words */
if(typeof subCard==='function'&&typeof window!=='undefined'&&!window.__VX_SC__){window.__VX_SC__=1;const SC1=subCard;
  subCard=function(){const C=SC1.apply(this,arguments);try{if(C&&C.d&&String(C.d)>=VX_FROM&&!C.vxTakes){const T={};(C.best||[]).forEach(x=>{const R=pickReads({...x,date:C.d},1)[0];if(R)T[vxPickKey(x)]={take:R.take,name:R.name};});C.vxTakes=T;}}catch(e){}return C;};}
function vxPickKey(x){return[x.sp,x.game,mkNorm(x.m||x.market||''),x.sd||x.side||'',x.pick||''].join('|');}
if(typeof subTelegramText==='function'&&typeof window!=='undefined'&&!window.__VX_TG__){window.__VX_TG__=1;const STT1=subTelegramText;
  subTelegramText=function(C,mk){const parts=STT1(C,mk);try{if(!C||String(C.d||'')<VX_FROM)return parts;
      /* by position in the TODAY'S BEST block ("1. …", "2. …"), never by searching the pick's text */
      const j=parts.findIndex(p=>p.indexOf("<b>⭐ TODAY'S BEST")>=0);if(j<0)return parts;
      (C.best||[]).forEach((x,n)=>{const R=C.vxTakes?C.vxTakes[vxPickKey(x)]:pickReads({...x,date:C.d},1)[0];if(!R||!R.take)return;
        const s0=parts[j].indexOf("<b>⭐ TODAY'S BEST");const a=parts[j].indexOf('\n'+(n+1)+'. ',s0);if(a<0)return;const e=parts[j].indexOf('\n',a+1);
        const line=`\n   <i>“${txtEsc(R.take)}” — ${txtEsc(R.name)}</i>`;if(parts[j].length+line.length>4000)return;   /* never past Telegram's 4,096 */
        parts[j]=e<0?parts[j]+line:parts[j].slice(0,e)+line+parts[j].slice(e);});}catch(e){}return parts;};}
const VX_CSS=`.vx-read{padding:6px 8px;margin:2px 0 6px;border-radius:8px;background:rgba(255,255,255,.025)}.vx-who{font-size:11.5px}.vx-take{font-size:13px;font-weight:700;margin:2px 0 3px;line-height:1.35}
.vx-b{font-size:11.5px;line-height:1.5;margin:2px 0}.vx-w{color:var(--chalk)}.vx-p{color:var(--gold)}.vx-one{font-size:11px;line-height:1.4;padding:2px 0}.vx-math{margin-top:4px}.vx-tbs{border-top:1px solid var(--rule);margin-top:6px;padding-top:2px}.vx-tb{display:flex;gap:6px;align-items:baseline}`;
if(typeof window!=='undefined'&&!window.__VX_BOOT__){window.__VX_BOOT__=1;window.addEventListener('load',()=>{try{if(!document.getElementById('vxCss')){const st=document.createElement('style');st.id='vxCss';st.textContent=VX_CSS;document.head.appendChild(st);}}catch(e){}});}

/* ═══ v3.0.27 · REAL VOICES (Chris, Nov 15: "I see the same characters lay out the edges with the same language over and over, just the
   players' names change… I don't want robot vibes… very humanized when they explain why they picked what they picked")
   The facts stay exactly the facts (every line still comes from a row the app holds). What changes is the PERSON saying them:
   · each character has its own personality — words, rhythm, habits, how it opens and how it admits doubt;
   · every beat has several ways to be said, and a character ROTATES through them across its picks that day (its 1st pick, 2nd,
     3rd… each get a different wording and a different shape), so two of its reads side by side never sound alike;
   · the order of the read changes too (sometimes the worry comes first, sometimes the story);
   · it's deterministic: the same pick reads the same every time you open it, and posted cards keep their words. */
const VX2_FROM='2026-11-15';
const vxH=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
/* where this pick sits among the character's calls that day: 0, 1, 2… — the rotation that keeps its reads from repeating */
const VX2_RANK=new Map();
function vx2Rank(v,F){const d=F.d;const k=v+'|'+d;let L=VX2_RANK.get(k);
  if(!L||Date.now()-L.t>30e3){const V=roGet(VOICES_KEY,[],30e3)||[];const ks=V.filter(c=>c.voice===v&&String(c.date).slice(0,10)===d).map(c=>c.sp+'|'+c.game+'|'+c.market+'|'+c.side).filter((x,i,a)=>a.indexOf(x)===i).sort();
    L={t:Date.now(),ks};VX2_RANK.set(k,L);if(VX2_RANK.size>200)VX2_RANK.clear();}
  const i=L.ks.indexOf(F.sp+'|'+F.x.game+'|'+F.m+'|'+F.sd);return i>=0?i:vxH(F.x.game+F.m+F.sd)%7;}
/* choose one of the ways to say it: the character's rotation plus a per-beat offset, so the beats don't all turn together */
function vx2Pick(list,v,F,beat){const all=list.map(f=>{try{return f();}catch(e){return null;}});const n=all.length;if(!n||!all.some(Boolean))return null;
  /* walk forward from this pick's slot to the next way that fits, so neighbours in the rotation stay different */
  const st=(vx2Rank(v,F)+vxH(v+'|'+beat+'|'+F.d))%n;for(let i=0;i<n;i++){const s=all[(st+i)%n];if(s)return s;}return null;}
const vxCap=s=>s?s.replace(/^./,c=>c.toUpperCase()):s;
/* v3.5.56 · a worry that already opens with its own label ("Full disclosure: …") takes no second label */
const vxLabeled=s=>/^[A-Z][^.!?]{0,40}:\s/.test(String(s||''));
/* v3.5.56 · drop a sentence that says what an earlier one in the same read already said (same record, same facts, other words) */
const VX_STOP=new Set('the a an and or but of on in to at for with my me i im is it its this that these those be been was are as by so from have has had not no just than then they them their our we you your all one two more most here there what when how'.split(' '));
function vxWords(t){return(String(t).toLowerCase().replace(/[\u2019']s\b/g,'').replace(/[\u2019']/g,'').match(/[a-z0-9.+-]+/g)||[]).map(x=>x.replace(/^[.+-]+|[.+-]+$/g,'')).filter(Boolean);}
function vxDedupe(parts){const out=[],seen=[];for(const p of parts){const ss=String(p).replace(/([.!?]\)?)\s+/g,'$1\u0001').split('\u0001').filter(Boolean);const keep=[];
    for(const t of ss){const w=new Set(vxWords(t).filter(x=>!VX_STOP.has(x)&&x.length>1));let dup=false;
      for(const q of seen){let c=0;w.forEach(x=>{if(q.has(x))c++;});const u=w.size+q.size-c;if(c>=3&&u&&c/u>=0.6){dup=true;break;}}
      if(!dup){keep.push(t.trim());if(w.size)seen.push(w);}}
    if(keep.length)out.push(keep.join(' '));}return out;}
const vxWho=F=>F.T?F.Tn:F.sd==='over'?'the over':F.sd==='under'?'the under':'this side';
const vxLn=F=>F.m==='spread'&&F.x.line!=null?`${F.Tn} ${vxPrice(F.x.line)}`:F.m==='total'&&F.x.line!=null?`${F.sd==='over'?'over':'under'} ${F.x.line}`:F.m==='ml'&&F.T?`${F.Tn} on the moneyline`:vxWho(F);
/* the people — how each one talks */
const PERSONA={
  Sim:{lead:['Ran it.','Okay.','Numbers first.','I don\'t do feelings.',''],aside:['That\'s not a hunch, that\'s a count.','The machine doesn\'t care about the narrative.','I just count what happens.'],worry:['What breaks my model:','Where I could be wrong:','The thing ten thousand runs can\'t see:'],price:['Price check:','Now the number.','And the market?']},
  Judge:{lead:['Let the record show:','I\'ve heard the arguments.','Order in the court.','Here\'s my ruling.',''],aside:['I don\'t take a side until the witnesses talk.','The evidence, not the noise.','I weigh testimony, not volume.'],worry:['The case against:','For the defense:','I\'ll allow the objection:'],price:['As for the price:','On the matter of the number:','Weighing the price:']},
  Coach:{lead:['Listen.','Here\'s what I see from the sideline.','I\'ve been in this spot.','Look, kid.',''],aside:['Legs matter. Schedules matter.','You don\'t win on paper, you win in the spot.','Bodies get tired. That\'s football, that\'s hockey, that\'s life.'],worry:['What keeps me up:','What scares me:','Where this gets ugly:'],price:['And the number?','Price-wise:','On the line:']},
  'Most common':{lead:['I keep the book.','Final score first.','Write this one down.',''],aside:['Most nights it lands right around there.','I\'m not here for the fireworks, just the final.'],worry:['How the score gets away from me:','What blows up my number:'],price:['Against the line:','The price on it:']},
  Pred:{lead:['I listen to everyone outside these walls.','The room outside is talking.','I hear a lot of voices.',''],aside:['When the outside world agrees, I pay attention.','The best forecasters in the world are leaning one way.'],worry:['Where the outside world disagrees:','The quiet voice on the other side:'],price:['What the market charges:','The price of listening:']},
  Covers:{lead:['I don\'t trust the building, I trust the computer.','Outside opinion, straight up.','Somebody else\'s computer, my call.',''],aside:['I don\'t need the noise in here.','An honest outside number beats a loud inside one.'],worry:['Where I could be fooled:','The catch:'],price:['On the price:','The number they want:']},
  Trends:{lead:['We\'ve seen this movie before.','History doesn\'t repeat, but it rhymes.','Pull up a chair.','I remember games like this.',''],aside:['The past isn\'t a promise, but it\'s a pretty good hint.','Old habits die hard in this league.'],worry:['Where history might lie to me:','The chapter that doesn\'t fit:'],price:['And what it costs us:','The price on history:']},
  Consensus:{lead:['I read the room.','Follow the people — or don\'t.','The crowd is loud tonight.',''],aside:['Sometimes you ride with the crowd. Sometimes you stand alone.','The crowd isn\'t always wrong. Just usually overpriced.'],worry:['Where the crowd bites back:','What I\'m nervous about:'],price:['What the crowd costs:','On the price:']},
  Power:{lead:['Rankings don\'t lie for long.','By the standings,','Order matters.','The table says it plainly.',''],aside:['Good teams beat bad teams more than people think.','Talent rises over a season.'],worry:['What could upset the order:','The exception to the rule:'],price:['The number vs. the ratings:','As priced:']},
  Scout:{lead:['Watch the players, not the logos.','I\'ve been watching tape.','Eyes on the field.','It\'s about who\'s out there.',''],aside:['Games are won by people, not spreadsheets.','The guy with the hot hand changes everything.'],worry:['The player who could ruin it:','What I don\'t love on tape:'],price:['What it costs:','The price on talent:']},
  Banker:{lead:['I don\'t care who wins.','Business, not feelings.','Follow the money.',''],aside:['I\'m paid to find mistakes in prices. That\'s it.','A good team at a bad price is a bad bet.'],worry:['The risk on the books:','Where I lose money:'],price:['The ledger:','Bottom line:','The math on the money:']},
  Dog:{lead:['Everybody wants the favorite.','Here\'s a dog with a bite.','I love a team nobody believes in.','Don\'t sleep on this.',''],aside:['The underdog only has to be good enough tonight.','Plus money cures a lot of worries.'],worry:['Where the dog gets put down:','The ugly truth:'],price:['And the payout?','What they\'re paying us:']},
  Brain:{lead:['I\'ve heard everyone out.','Let me put it together.','All the voices are in.',''],aside:['I don\'t have one idea, I have all of them, weighted.','When the sharp voices line up, I listen.'],worry:['What doesn\'t fit:','The piece I can\'t make go away:'],price:['Weighing the price:','Against the market:']},
  Blend:{lead:['Two opinions, one answer.',''],aside:['The model and the market, mixed by who\'s been sharper.'],worry:['Where the blend could miss:'],price:['On the price:']}};
/* v3.5.56 · an heir talks like its two parents, not like the Judge (Dec 6, Chris: "characters need a way deeper generative speech"):
   its lines alternate between the parents' lines; each parent's own calling-card lines stay with that parent */
const VX_OWN=new Set(['Order in the court.','Let the record show:','Here\'s my ruling.','Ran it.','I don\'t do feelings.','Look, kid.','I keep the book.','Two opinions, one answer.']);
const VX_HP=new Map();
function vxHeirP(v,d){try{if(VX_HP.has(v))return VX_HP.get(v);if(typeof wbKid!=='function'||(d||0)>3)return null;const K=wbKid(v);if(!K||!K.a||!K.b)return null;
    const A=PERSONA[K.a]||vxHeirP(K.a,(d||0)+1)||PERSONA.Judge,B=PERSONA[K.b]||vxHeirP(K.b,(d||0)+1)||PERSONA.Judge;
    const mix=k=>{const x=A[k]||[],y=B[k]||[],o=[];for(let i=0;i<Math.max(x.length,y.length);i++){if(i<x.length)o.push(x[i]);if(i<y.length)o.push(y[i]);}
      const r=o.filter((t,i,a)=>!VX_OWN.has(t)&&a.indexOf(t)===i);return r.length?r:o.slice(0,1);};
    const P={lead:mix('lead'),aside:mix('aside'),worry:mix('worry'),price:mix('price')};VX_HP.set(v,P);return P;}catch(e){return null;}}
const vxP=v=>PERSONA[v]||vxHeirP(v)||PERSONA.Judge;
/* each character's opening line — five or six ways each, all from the facts */
const TAKES={
  Sim:F=>F.sim==null?[]:[()=>`I ran this game 10,000 times. ${F.T?F.Tn+(F.m==='ml'?' wins ':' covers '):'The '+F.sd+' hits '}${vxPct(F.sim)} of them.`,
    ()=>`Ten thousand simulations. ${vxCap(vxLn(F))} comes through in ${vxPct(F.sim)}.`,
    ()=>`${vxPct(F.sim)}. That's how often ${vxLn(F)} cashes when I play it out. That's the whole pitch.`,
    ()=>`Play it 10,000 times and ${vxLn(F)} wins the argument ${vxPct(F.sim)} of the time. I'll take that.`,
    ()=>`I don't guess. I replay. ${vxCap(vxLn(F))}: ${vxPct(F.sim)} of 10,000 runs.`],
  Judge:F=>{const v=F.on.filter(c=>isVoter(c.voice)&&c.voice!=='Sim').length,n=F.calls.filter(c=>isVoter(c.voice)&&c.voice!=='Sim').length;
    return[()=>n>=3?`I weigh every witness by how often they've been right, and ${v>=n-1?'nearly all of them':'the ones I trust most'} point to ${vxWho(F)}.`:null,
      ()=>n>=3?`${v} of ${n} witnesses testify for ${vxLn(F)}. I've checked their records. The ruling is ${vxWho(F)}.`:null,
      ()=>`After hearing every side, I'm ruling for ${vxLn(F)}.`,
      ()=>n>=3?`The testimony stacks up for ${vxWho(F)}: ${v} of ${n}, and the reliable ones lead the way.`:null,
      ()=>`Case closed, for now: ${vxLn(F)}.`];},
  Coach:F=>{const s=(F.sit||[]).find(z=>!z.bad);return[()=>s&&F.T?`This is a spot game, and the spot belongs to ${F.Tn}.`:null,
      ()=>s&&F.T?`I'd want to be ${F.Tn} tonight. Here's why: ${VX_SIT[s.k](F.Tn,F.On).replace(/^./,c=>c.toLowerCase())}.`:null,
      ()=>F.T?`Give me ${F.Tn}. I like how they're set up for this one.`:null,
      ()=>F.T?`Situations win games, and ${F.Tn} has the better situation.`:`The game script says ${F.sd}. I'm riding it.`,
      ()=>F.T?`${F.Tn} walks in with the edge that doesn't show up in the box score.`:null];},
  'Most common':(F,c)=>{const m=String((c&&c.score)||'').match(/(\d+)\D+(\d+)/);if(!m)return[];return[()=>`My single most likely final: ${F.An} ${m[1]}, ${F.Hn} ${m[2]}.`,
      ()=>`If you made me write one score down, it's ${F.An} ${m[1]}, ${F.Hn} ${m[2]}.`,
      ()=>`${F.An} ${m[1]}, ${F.Hn} ${m[2]}. That's the score that comes up more than any other.`,
      ()=>`Put ${m[1]}–${m[2]} on the board. ${vxCap(vxLn(F))} follows from there.`];},
  Pred:F=>!F.pred?[]:[()=>`The outside projection has it ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}, and I go where it points.`,
      ()=>`Out there, the sharpest forecasts land on ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}. I'm listening.`,
      ()=>`Everyone outside these walls is whispering ${vxWho(F)}. The projection: ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}.`,
      ()=>`I don't make the noise, I collect it. And it says ${vxLn(F)}.`],
  Covers:F=>!F.pred?[]:[()=>`The computer has it ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}. That's ${vxLn(F)} to me.`,
      ()=>`An outside machine with no stake in this says ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}. I trust that more than the chatter.`,
      ()=>`${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}, per the computer. So: ${vxLn(F)}.`,
      ()=>`I'm the outsider here. The outside number points to ${vxWho(F)}, and I'm not overthinking it.`],
  Trends:F=>[()=>F.trPro&&F.trPro.length?`History is on ${F.T?F.Tn+"'s":'the '+F.sd+"'s"} side tonight.`:null,
      ()=>F.trPro&&F.trPro.length?`I've seen this setup a hundred times. It usually ends with ${vxWho(F)}.`:null,
      ()=>`The pattern's there if you look for it: ${vxLn(F)}.`,
      ()=>F.met&&F.met.length?`These two have history this season, and it tilts toward ${vxWho(F)}.`:null,
      ()=>`Old story, new names. I'm on ${vxLn(F)}.`],
  Consensus:F=>[()=>F.pub&&F.pub.pct<=35?`The crowd is on the other side. I'm not.`:null,
      ()=>F.pub&&F.pub.pct<=35?`Only ${Math.round(F.pub.pct)}% of ${F.pub.metric} is here. Lonely spot. I like it.`:null,
      ()=>F.pub&&F.pub.pct>=60?`Follow the money. It's on ${vxWho(F)}, and for once I'm following.`:null,
      ()=>`I read the crowd, and the crowd tells me ${vxWho(F)}.`,
      ()=>F.pub?`${Math.round(F.pub.pct)}% of ${F.pub.metric} on this side. I've done the reading, I'm on ${vxLn(F)}.`:null],
  Power:F=>!(F.pw&&F.T)?[]:[()=>F.pw.mT>0?`On paper, ${F.Tn} is the better team: No. ${F.pw.me.rank} against No. ${F.pw.op.rank}.`:`${F.Tn} is the lower-rated team, but the number gives it enough room.`,
      ()=>`No. ${F.pw.me.rank} versus No. ${F.pw.op.rank}. The table already told you what to do.`,
      ()=>F.pw.mT>0?`There's a gap between these teams, and it favors ${F.Tn}.`:`${F.Tn} ranks lower, sure. The points cover that gap.`,
      ()=>`My index has ${F.Tn} at No. ${F.pw.me.rank}. ${F.On}? No. ${F.pw.op.rank}. Order holds more often than it breaks.`],
  Scout:F=>{const p=(F.pl||[]).find(q=>q.hot);return[()=>p?`This one comes down to players, and ${p.name} is hot.`:null,
      ()=>p?`Watch ${p.name}. He's been running at ${vxR(p.ema)} ${p.lab} a game lately, way above his ${vxR(p.mean)}.`:null,
      ()=>F.T?`I watch the talent, and the talent edge is ${F.Tn}'s.`:`I watch the talent, and the talent says ${F.sd}.`,
      ()=>F.injO&&F.injO.length?`${F.On} is short-handed tonight, and I noticed.`:null,
      ()=>F.T?`Put the rosters side by side. I'd rather have ${F.Tn}'s guys.`:null];},
  Banker:F=>[()=>`I don't care who wins. I care about the price, and this price is wrong.`,
      ()=>F.price!=null?`${vxPrice(F.price)}? That number's off, and I'm happy to take it.`:null,
      ()=>`Somebody priced ${vxLn(F)} wrong. I'm collecting.`,
      ()=>`This isn't about the teams. It's about a mistake in the number.`,
      ()=>F.imp!=null?`The book is charging like it hits ${vxPct(F.imp)}. It hits more than that.`:null],
  Dog:(F,c)=>[()=>c&&c.dP!=null&&F.T?`Everybody wants the favorite. At this price ${F.Tn} only has to win ${vxPct(+c.dP-(+c.dEdge||0))} of the time, and I have it at ${vxPct(+c.dP)}.`:null,
      ()=>F.T?`The dog is the value here, and the dog is ${F.Tn}.`:null,
      ()=>F.T?`Nobody's talking about ${F.Tn}. Good. More for us.`:null,
      ()=>F.T&&F.price!=null&&F.price>0?`${vxPrice(F.price)} on ${F.Tn}. They don't have to be better, just better tonight.`:null,
      ()=>F.T?`I'll take the team getting disrespected: ${F.Tn}.`:null],
  Brain:F=>[()=>`Everyone has had their say. When I weigh them by who's been right, it comes out ${vxWho(F)}.`,
      ()=>`I took every opinion in the building, weighted by track record. The answer is ${vxLn(F)}.`,
      ()=>`Not one reason, a stack of them, weighed. ${vxCap(vxLn(F))}.`,
      ()=>`When the reliable voices line up, I don't argue. ${vxCap(vxLn(F))}.`],
  Blend:F=>F.sim!=null&&F.imp!=null?[()=>`The Sim says ${vxPct(F.sim)}, the market says ${vxPct(F.imp)}. I blend them by who's been sharper lately, and it still comes out ${vxWho(F)}.`]:[]};
/* the facts, said several ways each (the same data, never more) */
const BEATS={
  proj:F=>!F.proj?[]:[()=>`My projected final is ${F.An} ${vxN(F.proj.a)}, ${F.Hn} ${vxN(F.proj.h)}${F.m==='total'&&F.x.line!=null?`. That's ${vxN(F.proj.a+F.proj.h)} total against a line of ${F.x.line}`:''}.`,
    ()=>`I've got it ending ${F.An} ${vxN(F.proj.a)}, ${F.Hn} ${vxN(F.proj.h)}${F.m==='total'&&F.x.line!=null?`, about ${vxN(F.proj.a+F.proj.h)} combined, and the line's ${F.x.line}`:''}.`,
    ()=>`Projected: ${F.An} ${vxN(F.proj.a)}–${F.Hn} ${vxN(F.proj.h)}.${F.m==='total'&&F.x.line!=null?` Add it up and you're at ${vxN(F.proj.a+F.proj.h)} against ${F.x.line}.`:''}`],
  sim:F=>F.sim==null?[]:[()=>`Played 10,000 times, ${vxLn(F)} hits ${vxPct(F.sim)} of them.`,()=>`The sims land on ${vxWho(F)} ${vxPct(F.sim)} of the time.`,()=>`Run it back over and over and it's ${vxPct(F.sim)} for ${vxWho(F)}.`],
  power:F=>!(F.pw&&F.T)?[]:[()=>VXS.power(F),()=>`In our power index it's No. ${F.pw.me.rank} ${F.Tn} against No. ${F.pw.op.rank} ${F.On}.`,()=>`${F.Tn} sits No. ${F.pw.me.rank} in our ratings. ${F.On} is down at No. ${F.pw.op.rank}.`],
  powerLine:F=>{const s=VXS.powerLine(F);if(!s||!F.pw)return[];const mT=F.pw.mT;if(F.m==='spread'&&F.x.line!=null){const cov=mT+(+F.x.line);
      return[()=>s,()=>`Ratings say ${F.Tn} ${mT>=0?'by '+vxN(mT,1):'loses by '+vxN(-mT,1)}. With ${vxPrice(F.x.line)} in hand, ${cov>0?`that's ${vxN(cov,1)} of breathing room`:`we're ${vxN(-cov,1)} short, so it's tight`}.`,
        ()=>`Strip the names off and it's ${mT>=0?'a '+vxN(mT,1)+'-point edge':'a '+vxN(-mT,1)+'-point hole'} for ${F.Tn}, against a line of ${vxPrice(F.x.line)}.`];}
    return[()=>s,()=>`By the ratings, ${F.Tn} is ${vxN(mT,1)} ${F.pw.unit} better on a neutral night, and that's before anything else.`];},
  matchup:F=>{const s=VXS.matchup(F);return s?[()=>s,()=>`It's the No. ${F.pw.tor} offense into the No. ${F.pw.odr} defense. That's the matchup I keep coming back to.`,()=>`${F.Tn} can score (No. ${F.pw.tor} offense) and ${F.On} can't stop much (No. ${F.pw.odr} defense).`]:[];},
  form:F=>{const s=VXS.form(F);if(!s)return[];const f=t=>{t=String(t||'');return`${(t.match(/W/g)||[]).length}-${(t.match(/L/g)||[]).length}`;};const a=f(F.pw.me.last5),b=f(F.pw.op.last5);
    return[()=>s,()=>`${F.Tn} is ${a} in its last five. ${F.On}? ${b}.`,()=>`Recent form: ${F.Tn} ${a}, ${F.On} ${b} over the last five.`];},
  luck:F=>{const s=VXS.luck(F);return s?[()=>s,()=>F.pw.op.luck>=1.5?`${F.On}'s record is flattering it by about ${vxN(F.pw.op.luck)} wins. That catches up with you.`:`${F.Tn} is better than its record by about ${vxN(-F.pw.me.luck)} wins. The scoreboard knows it even if the standings don't.`]:[];},
  players:F=>{const P=(F.pl||[]).filter(p=>p.gp>=3);if(!P.length)return[];const p=P.find(q=>q.hot)||P[0];const hot=p.hot&&p.ema!=null;
    return[()=>VXS.players(F),
      ()=>`${p.name} is putting up ${vxR(p.mean)} ${p.lab} a game${hot?`, and lately it's ${vxR(p.ema)}`:''}${vxSmall(p.gp)}.`,
      ()=>hot?`${p.name} is on a heater: ${vxR(p.ema)} ${p.lab} a game recently, against a season mark of ${vxR(p.mean)}.`:`${p.name} gives you ${vxR(p.mean)} ${p.lab} a night${vxSmall(p.gp)}.`,
      ()=>`Keep an eye on ${p.name}: ${vxR(hot?p.ema:p.mean)} ${p.lab} a game${hot?' over his recent stretch':''}.`];},
  injO:F=>!(F.injO&&F.injO.length)?[]:[()=>VXS.injO(F),()=>`${F.On} won't have ${F.injO.map(i=>i.n).join(' or ')} (${F.injO.map(i=>String(i.st).toLowerCase()).join(', ')}).`,()=>`No ${F.injO.map(i=>`${i.n}, ${i.pos}`).join(', no ')} for ${F.On}. That matters.`],
  flags:F=>{const s=VXS.flags(F);return s?[()=>s,()=>s.replace(/^The matchup to watch: /,'Here\'s the one that jumps off the page: ')]:[];},
  sit:F=>{const s=VXS.sit(F);if(!s)return[];const S=(F.sit||[]).filter(z=>!z.bad).sort((a,b)=>(b.proven?1:0)-(a.proven?1:0)||vxSitRank(a.k)-vxSitRank(b.k))[0];const base=VX_SIT[S.k](F.Tn,F.On);
    return[()=>s,()=>`${vxCap(base)}.${S.proven?` We've tracked that spot, and it's been real for us (${S.adj>0?'+':''}${(S.adj*100).toFixed(1)} points).`:''}`,()=>`Don't skip past this: ${base}.`];},
  met:F=>{const s=VXS.met(F);return s?[()=>s,()=>`They've seen each other already this year: ${F.met.map(q=>`${q[1]} ${q[3]}–${q[4]} ${q[2]}`).join(', ')}${vxSmall(F.met.length)}.`]:[];},
  pred:F=>{const s=VXS.pred(F);return s?[()=>s,()=>`Even ${F.pred.src} sees it ${F.An} ${vxN(F.pred.a)}, ${F.Hn} ${vxN(F.pred.h)}.`]:[];},
  trend:F=>{const s=VXS.trend(F);return s?[()=>s,()=>`Here's a trend for you: ${String(F.trPro[0]).replace(/\.$/,'').replace(/^./,c=>c.toLowerCase())}.`,()=>`The book on this spot: ${String(F.trPro[0]).replace(/\.$/,'')}.`]:[];},
  pub:F=>{const s=VXS.pub(F);return s?[()=>s,()=>F.pub.pct<=35?`The public wants the other side, ${Math.round(100-F.pub.pct)}% of ${F.pub.metric}. Fine by me.`:F.pub.pct>=65?`Everybody's on it, ${Math.round(F.pub.pct)}% of ${F.pub.metric}, so don't expect a bargain.`:`The public can't decide: ${Math.round(F.pub.pct)}% this way.`]:[];},
  others:F=>{const s=VXS.others(F);if(!s)return[];const v=F.on.filter(c=>isVoter(c.voice)&&c.voice!=='Sim').length,n=F.calls.filter(c=>isVoter(c.voice)&&c.voice!=='Sim').length;
    return[()=>s,()=>v===n?`Not one character in the room disagrees. That's rare.`:`${v} of the ${n} of us landed here on our own.`,()=>v===n?`Everybody's on the same page, all ${n} of us.`:(v/n>0.6?`Most of the room agrees: ${v} of ${n}.`:v/n>=0.5?`The room splits down the middle: ${v} of ${n} with me.`:`Only ${v} of the ${n} of us are here.`)];},
  squad:F=>{const s=VXS.squad(F);return s?[()=>s,()=>`When ${F.squad.name} line up like this, they're ${F.squad.w}-${F.squad.l}.`]:[];}};
function vx2Beat(key,v,F){const f=BEATS[key];if(f){const s=vx2Pick(f(F),v,F,key);if(s)return s;}try{return VXS[key]?VXS[key](F):null;}catch(e){return null;}}
/* the honest part, in the character's own mouth */
function vx2Worry(F,v,rec){const base=vxWorry(F,v,rec);const P=vxP(v);const lead=vx2Pick(P.worry.map(w=>()=>w),v,F,'wlead');
  const generic=/nothing here is a lock\.$/.test(base);
  if(generic){const sp=F.sp,alt=F.m==='total'?[()=>base,()=>`${sp==='nhl'?'One empty-netter':sp==='mlb'?'One crooked inning':sp==='nba'||sp==='ncaab'?'A late parade to the free-throw line':'One garbage-time touchdown'} and this total is somebody else's. That's the deal with totals.`,()=>`Totals are fragile. ${sp==='nhl'?'A late empty-net goal':sp==='mlb'?'A bullpen meltdown':sp==='nba'||sp==='ncaab'?'Intentional fouling at the end':'A meaningless late score'} can wreck it.`]
      :F.m==='spread'?[()=>base,()=>`Spreads die in the last minute. ${sp==='nhl'?'An empty net':sp==='mlb'?'One run':sp==='nba'||sp==='ncaab'?'A couple of late free throws':'A backdoor cover'} is all it takes.`,()=>`I'd sweat the number at the end. ${sp==='nhl'?'Empty-net goals':sp==='mlb'?'Late runs':sp==='nba'||sp==='ncaab'?'Free throws in the final minute':'Late field goals'} are where spreads go to die.`]
      :[()=>base,()=>`${sp==='nhl'?'A goalie standing on his head':sp==='mlb'?'One swing of the bat':sp==='nba'||sp==='ncaab'?'One team going ice-cold from three':'A couple of turnovers'} and none of this matters.`,()=>`No such thing as a sure thing. ${sp==='nhl'?'Hockey bounces':sp==='mlb'?'Baseball is weird':sp==='nba'||sp==='ncaab'?'Shooters go cold':'The ball bounces funny'} sometimes.`];
    return vx2Pick(alt,v,F,'wgen');}
  return base;}
function vx2Price(F,cf,rec,v){const base=vxPriceLine(F,cf,rec);if(!base||F.imp==null)return base;const P=vxP(v);const ev=cf!=null&&F.price!=null?cf*americanToDecimal(F.price)-1:null;
  const verdict=ev==null?'':ev>0.005?'the price pays more than the risk':ev<-0.005?'I like the side more than the price':'about fair';
  const tail=base.match(/ The simulation alone says[^]*$/);let t=tail?tail[0]:'';
  if(t&&F.sim!=null){const L=rec&&rec.lane,up=cf>F.sim;const tails=[()=>t,
      ()=>` Pure simulation has it at ${vxPct(F.sim)}${L?`; my ${L.w}-${L.l} on ${L.lab} ${up?'pushes me higher':'pulls me back'}`:'; the rest is the price and how I do in spots like this'}.`,
      ()=>` (The sim by itself: ${vxPct(F.sim)}.)`,()=>''];t=(cf!=null&&Math.abs(cf-F.sim)>=0.08?tails[1]():vx2Pick(tails,v,F,'ptail'))||'';}
  const alts=[()=>base,
    ()=>cf!=null?`${vx2Pick(P.price.map(w=>()=>w),v,F,'plead')} ${vxPrice(F.price)} needs ${vxPct(F.imp)}. I'm at ${vxPct(cf)}${verdict?`, so ${verdict}`:''}.${t}`:null,
    ()=>cf!=null?`The book is pricing this like it happens ${vxPct(F.imp)} of the time. I say ${vxPct(cf)}${verdict?`. Translation: ${verdict}`:''}.${t}`:null,
    ()=>cf!=null?`Break-even at ${vxPrice(F.price)} is ${vxPct(F.imp)}. My number: ${vxPct(cf)}${verdict?`. ${vxCap(verdict)}`:''}.${t}`:null];
  return vx2Pick(alts,v,F,'price')||base;}
/* v3.5.19 · its team book in its own words (Nov 24, Chris: "aware of … who they hit over unders with or against… who they hit spreads
   with or against… all sports for all characters"): the most lopsided line it holds on these two teams in this bet type, 3+ calls */
function vxBookLine(v,F,c){try{if(typeof tbTell!=='function')return null;const x=c?{...c,voice:v}:{voice:v,sp:F.sp,game:F.x.game,market:F.m,side:F.sd};const b=tbTell(x,3,1)[0];if(!b)return null;
    const nm=vxName(F.sp,b.t)||b.t,n=b.w+b.l,good=b.w>b.l,mkn=b.mk==='ml'?'moneyline':'spread',to=b.mk==='ml'?'to win':'on the spread';
    const L=b.mk==='ou'?(b.rel==='over'?[()=>`I've hit ${b.w} of ${n} overs in ${nm} games`,()=>`${nm} games and the over: ${b.w}-${b.l} for me`,()=>good?`${nm} games keep going over for me, ${b.w}-${b.l}`:`overs in ${nm} games have cost me, ${b.w}-${b.l}`]
        :[()=>`I've hit ${b.w} of ${n} unders in ${nm} games`,()=>`${nm} games and the under: ${b.w}-${b.l} for me`,()=>good?`${nm} games stay under for me, ${b.w}-${b.l}`:`unders in ${nm} games have burned me, ${b.w}-${b.l}`])
      :b.rel==='with'?[()=>`I'm ${b.w}-${b.l} backing ${nm} ${to}`,()=>`my book on ${nm} ${to}: ${b.w}-${b.l}`,()=>good?`${nm} has been good to me on the ${mkn}, ${b.w}-${b.l}`:`${nm} has let me down on the ${mkn}, ${b.w}-${b.l}`]
      :[()=>`I'm ${b.w}-${b.l} going against ${nm} on the ${mkn}`,()=>`fading ${nm} on the ${mkn}: ${b.w}-${b.l} for me`,()=>good?`betting against ${nm} has paid, ${b.w}-${b.l}`:`going against ${nm} has hurt me, ${b.w}-${b.l}`];
    const s=vx2Pick(L,v,F,'tbook');return s?vxCap(s)+vxSmall(n)+'.':null;}catch(e){return null;}}
/* the read, assembled in one of a few shapes, so it never runs the same order every time */
if(typeof window!=='undefined'&&!window.__VX2__){window.__VX2__=1;const CR1=charRead;
  charRead=function(v,x,c){const d=String(x.date||x.d||today()).slice(0,10);if(d<VX2_FROM)return CR1(v,x,c);
    try{const k='2|'+v+'|'+x.sp+'|'+x.game+'|'+mkNorm(x.m||x.market)+'|'+(x.sd||x.side)+'|'+(x.price||'')+'|'+d;
      const V=roGet(VOICES_KEY,[],30e3)||[];const sig=V.length+'|'+(V.length?V[V.length-1].id:'');if(sig!==VX_SIG){VX_CACHE.clear();VX_SIG=sig;}if(VX_CACHE.has(k))return VX_CACHE.get(k);
      const F=vxFacts({...x,date:d});c=c||F.on.find(z=>z.voice===v)||null;const P0=VOICES[v]||VOICES.Judge,P=vxP(v);const rec=vxRecord(v,F,c);const cf=c?confOf(c):x.cf!=null?x.cf:x.p!=null?x.p:null;
      const used=new Set();const pick=keys=>{for(const key of keys){if(used.has(key))continue;const s=vx2Beat(key,v,F);if(s){used.add(key);return s;}}return null;};
      if(v==='Sim'||v==='Blend')used.add('sim');if(v==='Most common')used.add('proj');if(v==='Pred'||v==='Covers')used.add('pred');if(v==='Power')used.add('power');
      const T=TAKES[v]?TAKES[v](F,c):[];let take=vx2Pick(T,v,F,'take')||(P0.take&&P0.take(F,c))||(F.T?`I'm on ${F.Tn}.`:`I'm on the ${F.sd}.`);
      const lead=vx2Pick(P.lead.map(w=>()=>w||null),v,F,'lead');if(lead&&vxH(v+F.x.game+F.m)%3!==0&&!take.startsWith(lead))take=`${lead} ${take}`;
      const story=[pick(P0.story),pick(['players','injO','sit','form','met','flags','luck'])].filter(Boolean).slice(0,2);
      const aside=vx2Pick(P.aside.map(w=>()=>w),v,F,'aside');if(aside&&story.length&&(vx2Rank(v,F)+vxH(v))%3===1)story.push(aside);
      const proof=[pick(P0.proof)].filter(Boolean);const bk=vxBookLine(v,F,c);
      if(rec.lane){const L=rec.lane;proof.push(vx2Pick([()=>`I'm ${L.w}-${L.l} on ${L.lab}${vxSmall(L.w+L.l)}.`,()=>`My record on ${L.lab}: ${L.w}-${L.l}${vxSmall(L.w+L.l)}.`,()=>`${L.lab.replace(/^./,c=>c.toUpperCase())} is ${L.w>L.l?'a lane I know':'not my best lane'}: ${L.w}-${L.l}${vxSmall(L.w+L.l)}.`],v,F,'lane'));}
      else if(rec.team&&F.T&&!bk)proof.push(vx2Pick([()=>`I'm ${rec.team.w}-${rec.team.l} picking ${F.Tn} games${vxSmall(rec.team.w+rec.team.l)}.`,()=>`I've called ${F.Tn} games ${rec.team.w}-${rec.team.l}${vxSmall(rec.team.w+rec.team.l)}.`],v,F,'team'));
      if(bk)proof.push(bk);
      const R={v,name:charName(v),pick:x.pick||charPickText(c||{...x,market:mkNorm(x.m||x.market),side:x.sd||x.side}),price:F.price,cf,take,story,proof:proof.filter(Boolean).slice(0,bk?3:2),worry:vx2Worry(F,v,rec),worryLab:vx2Pick(vxP(v).worry.map(w=>()=>w).concat([()=>'The worry:',()=>'Where it goes wrong:']),v,F,'wlab'),priceLine:null,
        status:rec.status||null,skill:!!x.skill,under:cf!=null&&!(c&&isOfficial(c)),shape:(vx2Rank(v,F)+vxH(v+'shape'))%3};R.priceLine=vx2Price(F,cf,rec,v);
      VX_CACHE.set(k,R);return R;}catch(e){return CR1(v,x,c);}};
  /* the read as one paragraph, in that read's shape: take-first, worry-early, or story-first */
  const RT0=readText;readText=function(R,short){if(!R||short||R.shape==null)return RT0(R,short);const W=vxLabeled(R.worry)?R.worry:(R.worryLab||'The worry:')+' '+R.worry;
    const S=R.shape===1?[R.take,W,...R.story,...R.proof,R.priceLine]:R.shape===2?[...R.story.slice(0,1),R.take,...R.story.slice(1),...R.proof,R.priceLine,W]:[R.take,...R.story,...R.proof,W,R.priceLine];
    return vxDedupe(S.filter(Boolean)).join(' ');};}
