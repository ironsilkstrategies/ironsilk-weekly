/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   machine v3.5.68 · THE LAB. Dec 8, Chris (4:16 PM): "Do a forensic and surgical audit with the focus being how you can create a
   generative system that can take our complete history and data and see an ideology that has worked over 2+ months that our app
   hasn't grasped due to lack of inquiring…. This is where we take things to the stratosphere!!"

   THE AUDIT (Dec 8 sync; every game the market priced since Oct 29, 13,830 graded bets; every bet the cast backed since Oct 15):
     · Every engine so far asks the cast about itself (its floors, its records, its memory). The market was never asked anything.
     · The market has been right: betting every side of every game at the close lost −4.5% on spreads and totals (the house's cut,
       to the decimal), more on moneylines (long shots cost the most: college hoops road dogs −19.5%).
     · The cast knows nothing the price doesn't: fit on the older weeks, its edge, agreement and opposition added +0.2 points of
       Brier to the market's own chance on the 5,292 backed bets of the newest two weeks (−0.4 with all three).
     · Copying what worked is a trap: a search that took the ten best-looking patterns each week and bet them the next week went
       −9.7% a bet (569 bets). Shrinking every pattern toward the market first: −13.6%. Ask enough questions and luck always answers.
     · So luck has a number here: the Lab simulates the market being exactly right (each market drawn from its own no-vig chance),
       asks every question again, and keeps the best answer luck gave. Over 7,522 questions luck's best is t 3.16 at the median,
       3.99 one time in twenty. The best real answer was 3.47. By family (fewer questions, lower bars): only the Scout's college
       football totals (80–39, +28.6%, 5 of 6 weeks) cleared its family's bar, and it faded after it would have been found (33–26).
     · What looks alive: NHL road favorites on the moneyline (65–25, +20.2%, up 6 of 7 weeks, 34–12 from Nov 16 on); NFL favorites
       against the spread (54–31, up 7 of 7 weeks); college hoops road dogs with the points (587–502, +2.7%). Replayed with only the
       weeks it could have seen, the Lab named NHL road sides most of the cast backs and NFL favorites on Nov 16: +19.2% and +10.0% a
       bet on the games after.
     · The app throws its history away: the market's open/close keeps 40 days, the finals book about 2,000 games, the ledger 22,000
       calls (college hoops before Dec 2 already gone). Nothing older than six weeks can be asked about the market. The Lab keeps a
       compact copy of every priced game (120 days, about 75,000 characters of storage for the first six weeks), so the 2+ months
       Chris asked about exists from here on.

   WHAT IT DOES:
     · THE ARCHIVE (d4.labarc, one entry per day): every game the market priced, its open and close on all six sides, its final, who
       in the cast backed each side, the Sim's picks, the Judge's projection, the situations the cast tagged.
     · THE QUESTIONS (generated, not hand-picked): every lane (sport × bet), crossed with five families of evidence: market structure
       (side, favorite/dog, price, spread size, total level, day), line moves (open → close), the cast (how many back it or fade it,
       each character), the models (the Sim, the Judge), situations (rest, back-to-backs, travel, luck, goalies, QBs…), alone and
       with a side or a role. Each answered at the closing price.
     · LUCK'S BAR, per family: the 95th percentile of the best answer when the market is exactly right (200 simulated seasons, the
       extreme fitted as a Gumbel so the bar doesn't wobble; 1,000 seasons in the audit agreed within ±0.1).
     · CANDIDATES, every Monday: per family, the three best answers that were up in 60%+ of their weeks (4+ weeks, 60+ bets), plus
       anything over luck's bar. From that day on each one has a FORWARD RECORD: its frozen rule on games it never saw.
     · PROVEN at 50+ forward bets, +2% a bet or better, z ≥ 1.65; BUSTED at 50+ and −5% or worse (or z ≤ −1.65); RETIRED after 60
       days without proof. v3.5.70 (Chris, Dec 11: "Auto but let me know if a change"): a proven ideology goes on the card through
       the Lab's own voice (LAB_DOOR_MAX picks a day), comes off the day its forward record slips, and every change is told.
     · YOUR PICKS (v3.5.70): every game-line leg Chris has played (the settled ledger, d4.settled, keeps them all since Nov 3) is a
       sixth family. Dec 11: 1,226 bets since Nov 3, 661–564 at the close (−6.9%, the cut and a little); his college hoops spreads
       92–64 (+12.9% a bet) were named for trial in a preview run on the Dec 11 store (the phone first asks on Monday, Dec 14).
     · THE PROCESS'S OWN RECORD: every candidate's forward bets together, each bet once. Replayed weekly since Nov 9, it went
       631–597, −5.8% (the cut): naming candidates proves nothing, the forward record does.
   Pure parts (lab*) take plain data so Node can test them; state d4.lab, d4.labarc, d4.labdict.
   ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
const LAB_KEY='d4.lab',LAB_ARC='d4.labarc',LAB_DICT='d4.labdict',LAB_V=1,LAB_KEEP=120,LAB_SIMS=200,LAB_MINN=60,LAB_TOP=3,LAB_WEEKS=4,LAB_CONS=0.6;
const LAB_PROVE={n:50,roi:0.02,z:1.65},LAB_BUST={n:50,roi:-0.05,z:-1.65},LAB_RETIRE=60;
/* v3.5.70 · Dec 11, Chris: "1. Auto but let me know if a change.. 2. Yes 3. Yes". The door: a proven ideology's bets go on the card
   through the Lab's own voice, at most LAB_DOOR_MAX a day, and come off the day its forward record slips; every change is told
   (a toast, the heal log, the Observatory's journal). Your picks: every leg you've played (the settled ledger keeps them all since
   Nov 3) is a sixth family of questions. */
const LAB_DOOR_MAX=3,LAB_REFRESH=60*60e3,LAB_EVENTS=80,LAB_SEEN='d4.labseen';
const LAB_FAMS=[['structure','Market structure'],['moves','Line moves'],['cast','The cast'],['models','The models'],['situations','Situations'],['yours','Your picks']];
const LAB_SIDES={ml:['home','away'],spread:['home','away'],total:['over','under']};
const LAB_OTHER={home:'away',away:'home',over:'under',under:'over'};
const LAB_SPREAD_B={nba:[4.5,8.5],ncaab:[4.5,13.5],nfl:[3.5,6.5],ncaaf:[4.5,10.5]};
const LAB_TOTAL_B={nba:[222.5,228.5],ncaab:[144.5,153.5],nfl:[41.5,46.5],ncaaf:[47.5,53.5],nhl:[6,6.5]};
const LAB_CHANCE=[0,0.25,0.35,0.45,0.55,0.65,0.75,1.01];
const LAB_TAG_SKIP=new Set(['home','road','fav','dog','over','under','roadfav','homedog','bigfav','longdog','confgame','nonconf','divgame']);
const LAB_EPOCH=Date.parse('2026-01-05T12:00:00Z');   /* a Monday: weeks run Monday–Sunday */
/* the cast's situation tags, in words */
const LAB_TAGW={'talent+':'the more talented side','talent-':'the less talented side',h2hedge:'the side that owns the head-to-head',h2hfade:'the side the head-to-head is against',
  pythlucky:'luckier than its point differential',pythunlucky:'unluckier than its point differential','mismatch+':'the side with the matchup edge','mismatch-':'the side on the wrong end of the matchup',
  hot5:'hot over its last five',cold5:'cold over its last five',bigline:'a big number',hitot:'a high total',lotot:'a low total',defedge:'the better defense',offedge:'the better offense',
  b2b:'on a back-to-back',oppb2b:'against a team on a back-to-back','3in4':'its third game in four nights',opp3in4:'against a team on its third game in four nights',road3:'its third straight road game',
  restedge:'the rest edge',restplus:'extra rest',altitude:'altitude',goaliestar:'a star in goal',oppgoaliestar:'against a star goalie',goaliebust:'a struggling goalie',oppgoaliebust:'against a struggling goalie',
  dome:'a dome',key3:'off a 3',key7:'off a 7',qbstar:'a star QB',oppqbstar:'against a star QB',qbbust:'a struggling QB',oppqbbust:'against a struggling QB',qbfading:'a fading QB',
  offbye:'off a bye',oppoffbye:'against a team off a bye',shortweek:'on a short week',oppshort:'against a team on a short week',westearly:'a West team playing early',eastnight:'an East team playing late',westnight:'a West team playing late'};
const labWho=v=>{try{return String(typeof charName==='function'?charName(v):v).replace(/^The /,'the ');}catch(e){return v;}};
const LAB_SPN={nba:'NBA',ncaab:'college hoops',ncaaf:'college football',nfl:'NFL',nhl:'NHL',mlb:'MLB'};
const LAB_MKN={ml:'moneyline',spread:'spread',total:'total'};
const labWk=d=>Math.floor((Date.parse(String(d).slice(0,10)+'T12:00:00Z')-LAB_EPOCH)/(7*864e5));
const labShift=(d,n)=>{const x=new Date(String(d).slice(0,10)+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const labDays=(a,b)=>Math.round((Date.parse(String(b).slice(0,10)+'T12:00:00Z')-Date.parse(String(a).slice(0,10)+'T12:00:00Z'))/864e5);
const labImp=p=>p==null||!isFinite(+p)||Math.abs(+p)<100?null:(+p>0?100/(+p+100):-p/(-p+100));
const labWin=p=>+p>0?+p/100:100/Math.abs(+p);
const labN=x=>x==null||x===''||!isFinite(+x)?null:+x;
const labShort=d=>{const x=new Date(String(d).slice(0,10)+'T12:00:00Z');return isFinite(x)?x.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';};
/* a deterministic random stream (the same simulated seasons on every phone, every run) */
function labRng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
/* how a bet came out: 1 win, 0 push, −1 loss */
function labGrade(mk,side,line,fa,fh){if(fa==null||fh==null)return null;const a=+fa,h=+fh;
  if(mk==='total'){if(line==null)return null;const t=a+h;const r=t>line?1:t<line?-1:0;return side==='over'?r:-r;}
  const s=side==='away'?a:h,o=side==='away'?h:a;if(mk==='ml')return s>o?1:s<o?-1:0;if(line==null)return null;const m=s-o+(+line);return m>0?1:m<0?-1:0;}

/* ───────────────────────── the archive: one compact row per game ─────────────────────────
   [sp, game, fa, fh, ja, jh, mlH(po,pc), mlA(po,pc), spH(lo,lc,po,pc), spA(po,pc), tot(lo,lc), ov(po,pc), un(po,pc),
    cast ×6 (voice index lists 'a.b.c'), sim ×6 (the Sim's ev, null = not its pick), tags ×6 (tag index lists)]
   side order: mlH mlA spH spA ov un */
const LAB_SIX=[['ml','home'],['ml','away'],['spread','home'],['spread','away'],['total','over'],['total','under']];
function labIdx(list,name){let i=list.indexOf(name);if(i<0){list.push(name);i=list.length-1;}return i;}
function labRowOf(sp,game,G,fin,jud,castOf,simOf,tagOf,dict){const n=labN;const M=k=>G&&G[k]||{};const ml=M('ml'),spr=M('spread'),tot=M('total');
  const r=[sp,game,fin?n(fin[0]):null,fin?n(fin[1]):null,jud?n(jud[0]):null,jud?n(jud[1]):null,
    n((ml.home||{}).open),n((ml.home||{}).close),n((ml.away||{}).open),n((ml.away||{}).close),
    n((spr.home||{}).ol),n((spr.home||{}).cl),n((spr.home||{}).open),n((spr.home||{}).close),n((spr.away||{}).open),n((spr.away||{}).close),
    n((tot.over||{}).ol),n((tot.over||{}).cl),n((tot.over||{}).open),n((tot.over||{}).close),n((tot.under||{}).open),n((tot.under||{}).close)];
  LAB_SIX.forEach(([mk,side])=>{const v=castOf(mk,side)||[];r.push(v.map(x=>labIdx(dict.v,x)).sort((a,b)=>a-b).join('.'));});
  LAB_SIX.forEach(([mk,side])=>{const s=simOf(mk,side);r.push(s==null?null:+(+s).toFixed(2));});
  LAB_SIX.forEach(([mk,side])=>{const t=tagOf(mk,side)||[];r.push([...new Set(t)].filter(x=>!LAB_TAG_SKIP.has(x)).map(x=>labIdx(dict.t,x)).sort((a,b)=>a-b).join('.'));});
  return r;}
const labList=s=>s===''||s==null?[]:String(s).split('.').map(Number);
/* the bets: six per game, each with what was known at the close and how it came out at the close */
function labBets(days,dict,o){o=o||{};const B={n:0,sp:[],mk:[],side:[],d:[],wk:[],game:[],pc:[],po:[],lc:[],lo:[],qc:[],qo:[],res:[],u:[],cast:[],opp:[],sim:[],jedge:[],tags:[],key:[],mine:[]};const MI=o.mine||null;
  (days||[]).forEach(D=>{if(!D||!D.d||(o.from&&D.d<o.from)||(o.to&&D.d>o.to))return;(D.g||[]).forEach(r=>{
    const [sp,game,fa,fh,ja,jh,mhO,mhC,maO,maC,shLo,shLc,shO,shC,saO,saC,tLo,tLc,ovO,ovC,unO,unC]=r;
    const P={'ml|home':[mhO,mhC,null,null],'ml|away':[maO,maC,null,null],'spread|home':[shO,shC,shLo,shLc],'spread|away':[saO,saC,shLo==null?null:-shLo,shLc==null?null:-shLc],
      'total|over':[ovO,ovC,tLo,tLc],'total|under':[unO,unC,tLo,tLc]};
    LAB_SIX.forEach(([mk,side],j)=>{const [po,pc,lo,lc]=P[mk+'|'+side];if(pc==null||(mk!=='ml'&&lc==null))return;
      const op=P[mk+'|'+LAB_OTHER[side]];const ic=labImp(pc),io=labImp(po),ico=labImp(op[1]),ioo=labImp(op[0]);if(ic==null)return;
      const qc=ico!=null?ic/(ic+ico):null,qo=io!=null&&ioo!=null?io/(io+ioo):null;const res=labGrade(mk,side,mk==='ml'?null:lc,fa,fh);
      if(o.graded&&res==null)return;
      let je=null;if(ja!=null&&jh!=null){if(mk==='spread')je=(side==='away'?ja-jh:jh-ja)+lc;else if(mk==='total')je=side==='over'?(ja+jh)-lc:lc-(ja+jh);else je=side==='away'?ja-jh:jh-ja;}
      const jo=LAB_SIX.findIndex(([m2,s2])=>m2===mk&&s2===LAB_OTHER[side]);
      B.sp.push(sp);B.mk.push(mk);B.side.push(side);B.d.push(D.d);B.wk.push(labWk(D.d));B.game.push(game);B.pc.push(+pc);B.po.push(po==null?null:+po);B.lc.push(lc==null?null:+lc);B.lo.push(lo==null?null:+lo);
      B.qc.push(qc);B.qo.push(qo);B.res.push(res);B.u.push(res==null?null:res>0?labWin(pc):res<0?-1:0);B.cast.push(labList(r[22+j]));B.opp.push(labList(r[22+jo]));B.sim.push(r[28+j]);B.jedge.push(je);B.tags.push(labList(r[34+j]));
      B.key.push(sp+'|'+D.d+'|'+game+'|'+mk);B.mine.push(MI?(MI.get(sp+'|'+D.d+'|'+game+'|'+mk+'|'+side)||0):0);B.n++;});});});
  return B;}
/* the atoms: one yes/no fact per bet, by family */
function labFam(a){const p=a.split(':')[0];return p==='side'||p==='role'||p==='chance'||p==='spread'||p==='total'||p==='day'?'structure':p==='move'?'moves':p==='cast'||p==='backs'||p==='against'?'cast':p==='sim'||p==='judge'?'models':p==='mine'?'yours':'situations';}
function labAtoms(B,dict,minAtom){minAtom=minAtom||30;const N=B.n,A=new Map();
  const add=(name,f)=>{const m=new Uint8Array(N);let c=0;for(let i=0;i<N;i++)if(f(i)){m[i]=1;c++;}if(c>=minAtom)A.set(name,m);};
  const role=i=>B.mk[i]==='total'?'tot':B.mk[i]==='spread'?(B.lc[i]<0?'fav':B.lc[i]>0?'dog':'pk'):(B.qc[i]!=null&&B.qc[i]>0.5?'fav':'dog');
  const R=new Array(N);for(let i=0;i<N;i++)R[i]=role(i);
  ['home','away','over','under'].forEach(v=>add('side:'+v,i=>B.side[i]===v));
  add('role:fav',i=>R[i]==='fav');add('role:dog',i=>R[i]==='dog');
  add('role:home fav',i=>R[i]==='fav'&&B.side[i]==='home');add('role:road fav',i=>R[i]==='fav'&&B.side[i]==='away');
  add('role:home dog',i=>R[i]==='dog'&&B.side[i]==='home');add('role:road dog',i=>R[i]==='dog'&&B.side[i]==='away');
  for(let k=0;k<LAB_CHANCE.length-1;k++){const a=LAB_CHANCE[k],b=LAB_CHANCE[k+1];add(`chance:${Math.round(a*100)}–${Math.round(Math.min(b,1)*100)}%`,i=>B.qc[i]!=null&&B.qc[i]>=a&&B.qc[i]<b);}
  Object.entries(LAB_SPREAD_B).forEach(([sp,[x,y]])=>{const s=i=>B.sp[i]===sp&&B.mk[i]==='spread';
    add(`spread:${sp} small (≤${x})`,i=>s(i)&&Math.abs(B.lc[i])<=x);add(`spread:${sp} mid`,i=>s(i)&&Math.abs(B.lc[i])>x&&Math.abs(B.lc[i])<=y);add(`spread:${sp} big (>${y})`,i=>s(i)&&Math.abs(B.lc[i])>y);});
  Object.entries(LAB_TOTAL_B).forEach(([sp,[x,y]])=>{const s=i=>B.sp[i]===sp&&B.mk[i]==='total';
    add(`total:${sp} low (≤${x})`,i=>s(i)&&B.lc[i]<=x);add(`total:${sp} mid`,i=>s(i)&&B.lc[i]>x&&B.lc[i]<=y);add(`total:${sp} high (>${y})`,i=>s(i)&&B.lc[i]>y);});
  /* the move toward this side: moneylines in points of no-vig chance, spreads and totals in points of line */
  const mv=new Float64Array(N);for(let i=0;i<N;i++){if(B.mk[i]==='ml')mv[i]=B.qo[i]!=null&&B.qc[i]!=null?(B.qc[i]-B.qo[i])*100:0;else if(B.lo[i]==null)mv[i]=0;
    else if(B.mk[i]==='spread')mv[i]=-(B.lc[i]-B.lo[i]);else mv[i]=(B.side[i]==='over'?1:-1)*(B.lc[i]-B.lo[i]);}
  const ml=i=>B.mk[i]==='ml';
  add('move:toward it',i=>ml(i)?mv[i]>=2:mv[i]>=0.5);add('move:away from it',i=>ml(i)?mv[i]<=-2:mv[i]<=-0.5);add('move:none',i=>ml(i)?Math.abs(mv[i])<2:Math.abs(mv[i])<0.5);
  add('move:steam toward it',i=>ml(i)?mv[i]>=5:mv[i]>=1.5);add('move:steam away',i=>ml(i)?mv[i]<=-5:mv[i]<=-1.5);
  add('cast:none back it',i=>B.cast[i].length===0);add('cast:1–2 back it',i=>B.cast[i].length>=1&&B.cast[i].length<=2);add('cast:3–5 back it',i=>B.cast[i].length>=3&&B.cast[i].length<=5);add('cast:6+ back it',i=>B.cast[i].length>=6);
  add('cast:none against',i=>B.opp[i].length===0);add('cast:3+ against',i=>B.opp[i].length>=3);add('cast:fade (3+ on the other side, none on it)',i=>B.opp[i].length>=3&&B.cast[i].length===0);
  add('cast:majority on it',i=>B.cast[i].length>B.opp[i].length);add('cast:majority against',i=>B.opp[i].length>B.cast[i].length);
  (dict.v||[]).forEach((v,j)=>{if(v==='Blend')return;add('backs:'+v,i=>B.cast[i].includes(j));add('against:'+v,i=>B.opp[i].includes(j));});
  add('sim:picks it',i=>B.sim[i]!=null);add('sim:ev 10+',i=>B.sim[i]!=null&&B.sim[i]>=10);
  add('judge:edge 0+',i=>B.jedge[i]!=null&&B.jedge[i]>0);add('judge:edge 2+',i=>B.jedge[i]!=null&&B.jedge[i]>=(B.sp[i]==='nhl'?0.3:2));add('judge:against it',i=>B.jedge[i]!=null&&B.jedge[i]<0);
  add('day:weekend',i=>{const w=new Date(B.d[i]+'T12:00:00Z').getUTCDay();return w===0||w===6;});add('day:weekday',i=>{const w=new Date(B.d[i]+'T12:00:00Z').getUTCDay();return w>0&&w<6;});
  (dict.t||[]).forEach((t,j)=>{if(LAB_TAG_SKIP.has(t))return;add('tag:'+t,i=>B.tags[i].includes(j));});
  if(B.mine){add('mine:you played it',i=>B.mine[i]>0);add('mine:on 2+ tickets',i=>B.mine[i]>=2);}
  return A;}
const LAB_STRUCT=['side:home','side:away','side:over','side:under','role:fav','role:dog','role:home fav','role:road fav','role:home dog','role:road dog'];
/* the questions: every lane × one atom, and × one atom and a side or role (structure crosses itself), deduped by the bets they pick */
function labQuestions(B,A,minn,upto){minn=minn||LAB_MINN;const lanes=new Map();for(let i=0;i<B.n;i++){if(upto&&B.d[i]>=upto)continue;const k=B.sp[i]+' '+B.mk[i];(lanes.get(k)||lanes.set(k,[]).get(k)).push(i);}
  const out=[],seen=new Set(),names=[...A.keys()],struct=LAB_STRUCT.filter(k=>A.has(k));
  const sig=ix=>{let h=ix.length*2654435761>>>0,s=0;for(let k=0;k<ix.length;k++){s=(s+ix[k]*(k+1))%2147483647;h=Math.imul(h^ix[k],16777619)>>>0;}return ix.length+':'+s+':'+h;};
  const push=(lane,cond,ix,fam)=>{if(ix.length<minn)return;const g=sig(ix);if(seen.has(g))return;seen.add(g);out.push({lane,cond,ix:Int32Array.from(ix),fam});};
  lanes.forEach((L,lane)=>{if(L.length<minn)return;const one=new Map();
    names.forEach(a=>{const m=A.get(a);const ix=L.filter(i=>m[i]);if(ix.length<minn||ix.length>=L.length)return;one.set(a,ix);push(lane,[a],ix,labFam(a));});
    one.forEach((ix,a)=>{const fam=labFam(a);const crosses=fam==='structure'?names.filter(b=>labFam(b)==='structure'&&b>a):struct.filter(b=>b!==a);
      crosses.forEach(b=>{const mb=A.get(b);const jx=ix.filter(i=>mb[i]);if(jx.length>=minn&&jx.length<ix.length)push(lane,[a,b],jx,fam);});});});
  return out;}
/* one question's answer: bets, wins, profit at the close, its t (profit a bet over its standard error), its weeks */
function labStat(ix,B){let n=0,s=0,s2=0,w=0,l=0;const wk=new Map();for(const i of ix){const u=B.u[i];if(u==null)continue;n++;s+=u;s2+=u*u;if(B.res[i]>0)w++;else if(B.res[i]<0)l++;wk.set(B.wk[i],(wk.get(B.wk[i])||0)+u);}
  const m=n?s/n:0,v=n>1?Math.max(1e-9,s2/n-m*m):1,t=n?m/Math.sqrt(v/n):0;let wp=0;wk.forEach(x=>{if(x>0)wp++;});return{n,w,l,u:+s.toFixed(2),roi:+m.toFixed(4),t:+t.toFixed(2),wpos:wp,wtot:wk.size};}
/* luck: the market exactly right, many times over. Each two-way market drawn once from its own no-vig chance; a push stays a push */
function labNull(B,S,seed){const N=B.n,P=new Float32Array(N*S),rng=labRng(seed||20261208);const pairs=new Map();
  for(let i=0;i<N;i++){const k=B.key[i];(pairs.get(k)||pairs.set(k,[]).get(k)).push(i);}
  const u=new Float64Array(S);pairs.forEach(ix=>{for(let s=0;s<S;s++)u[s]=rng();ix.forEach(i=>{const q=B.qc[i]==null?0.5:B.qc[i],first=B.side[i]==='home'||B.side[i]==='over',win=labWin(B.pc[i]),push=B.res[i]===0;
      for(let s=0;s<S;s++){const hit=first?u[s]<q:u[s]>=1-q;P[i*S+s]=push?0:hit?win:-1;}});});
  return P;}
/* the bar per family: the 95th percentile, across simulated seasons, of the family's best t */
function labFloors(Q,B,P,S,upto){const best={};[...new Set(Q.map(q=>q.fam))].forEach(f=>{best[f]=new Float64Array(S).fill(-99);});const s1=new Float64Array(S),s2=new Float64Array(S);
  Q.forEach(q=>{s1.fill(0);s2.fill(0);let n=0;for(const i of q.ix){if(B.u[i]==null||(upto&&B.d[i]>=upto))continue;n++;const o=i*S;for(let s=0;s<S;s++){const p=P[o+s];s1[s]+=p;s2[s]+=p*p;}}
    if(n<2)return;const b=best[q.fam];for(let s=0;s<S;s++){const m=s1[s]/n,v=Math.max(1e-9,s2[s]/n-m*m),t=m/Math.sqrt(v/n);if(t>b[s])b[s]=t;}});
  const F={};Object.entries(best).forEach(([f,b])=>{F[f]=labGumbel95(Array.from(b).filter(x=>x>-99));});return F;}
/* the 95th percentile of a maximum, from a Gumbel fitted by its mean and spread (steadier than counting the top 5%) */
function labGumbel95(a){if(a.length<10)return null;const m=a.reduce((s,x)=>s+x,0)/a.length,sd=Math.sqrt(a.reduce((s,x)=>s+(x-m)*(x-m),0)/(a.length-1));
  const beta=sd*Math.sqrt(6)/Math.PI,mu=m-0.5772156649*beta;return+(mu-beta*Math.log(-Math.log(0.95))).toFixed(2);}
const labKey=q=>q.lane+' · '+q.cond.join(' & ');
/* the bets a frozen rule picks, from any set of bets (its atoms recomputed there) */
function labPick(rule,B,A){const [sp,mk]=rule.lane.split(' ');const ms=rule.cond.map(c=>A.get(c));if(ms.some(m=>!m))return[];const out=[];for(let i=0;i<B.n;i++)if(B.sp[i]===sp&&B.mk[i]===mk&&ms.every(m=>m[i]))out.push(i);return out;}
/* Monday: ask everything (only the days before d), name the candidates, set luck's bars */
async function labDiscover(B,A,d,o){o=o||{};const idle=o.idle||(async()=>{});const upto=d;const Bt=labSub(B,i=>B.d[i]<upto);const At=labSubAtoms(A,Bt._ix);await idle();
  const Q=labQuestions(Bt,At,o.minn||LAB_MINN);await idle();const S=o.sims||LAB_SIMS;const P=labNull(Bt,S,o.seed);const F={};
  for(const [f] of LAB_FAMS){await idle();Object.assign(F,labFloors(Q.filter(q=>q.fam===f),Bt,P,S));}const fam={};
  LAB_FAMS.forEach(([f])=>{fam[f]={q:0,floor:F[f],best:null,beyond:0,cands:[]};});
  const scored=Q.map(q=>({q,st:labStat(q.ix,Bt)}));
  scored.forEach(({q,st})=>{const F2=fam[q.fam];F2.q++;if(!F2.best||st.t>F2.best.t)F2.best={key:labKey(q),...st};if(F2.floor!=null&&st.t>F2.floor)F2.beyond++;});
  LAB_FAMS.forEach(([f])=>{const mine=scored.filter(x=>x.q.fam===f).sort((a,b)=>b.st.t-a.st.t);const fl=fam[f].floor;
    const ok=x=>x.st.wtot>=(o.weeks||LAB_WEEKS)&&x.st.wpos>=Math.ceil(LAB_CONS*x.st.wtot)&&x.st.roi>0;
    const pick=[...mine.filter(ok).slice(0,o.top||LAB_TOP),...mine.filter(x=>fl!=null&&x.st.t>fl&&x.st.roi>0)];const seen=new Set();
    pick.forEach(x=>{const k=labKey(x.q);if(seen.has(k))return;seen.add(k);fam[f].cands.push({key:k,fam:f,lane:x.q.lane,cond:x.q.cond,found:d,t0:x.st.t,floor0:fl,beyond:fl!=null&&x.st.t>fl,n0:x.st.n,w0:x.st.w,l0:x.st.l,roi0:x.st.roi,wk0:`${x.st.wpos}/${x.st.wtot}`});});});
  return{d,n:Bt.n,questions:Q.length,fam};}
/* subsets keep their own index so frozen rules can be re-asked anywhere */
function labSub(B,keep){const ix=[];for(let i=0;i<B.n;i++)if(keep(i))ix.push(i);const S={n:ix.length,_ix:ix};Object.keys(B).forEach(k=>{if(Array.isArray(B[k]))S[k]=ix.map(i=>B[k][i]);});return S;}
function labSubAtoms(A,ix){const out=new Map();A.forEach((m,k)=>{const s=new Uint8Array(ix.length);let c=0;for(let j=0;j<ix.length;j++){s[j]=m[ix[j]];c+=s[j];}if(c>=30)out.set(k,s);});return out;}
/* forward: the frozen rule on games dated on or after the day it was named */
function labForward(c,B,A){const ix=labPick(c,B,A).filter(i=>B.d[i]>=c.found&&B.u[i]!=null);const st=labStat(ix,B);let s=0,s2=0;ix.forEach(i=>{s+=B.u[i];s2+=B.u[i]*B.u[i];});
  const n=ix.length,m=n?s/n:0,z=n>2?m/Math.sqrt(Math.max(1e-9,s2/n-m*m)/n):0;return{n:st.n,w:st.w,l:st.l,u:st.u,roi:st.roi,z:+z.toFixed(2),ix};}
/* busted and retired are for good; proven holds only while its forward record does (it slips back to trial, or busts) */
function labStatus(fw,found,d,prev){if(prev==='busted'||prev==='retired')return prev;
  if(fw.n>=LAB_PROVE.n&&fw.roi>=LAB_PROVE.roi&&fw.z>=LAB_PROVE.z)return'proven';if(fw.n>=LAB_BUST.n&&(fw.roi<=LAB_BUST.roi||fw.z<=LAB_BUST.z))return'busted';
  if(prev!=='proven'&&labDays(found,d)>=LAB_RETIRE)return'retired';return'trial';}
/* in plain words */
function labSay(c){const [sp,mk]=String(c.lane).split(' ');const parts=(c.cond||[]).map(labAtomSay).filter(Boolean);
  return`${LAB_SPN[sp]||sp} ${LAB_MKN[mk]||mk}s${parts.length?': '+parts.join(', '):''}`;}
function labAtomSay(a){const [p,v]=[a.slice(0,a.indexOf(':')),a.slice(a.indexOf(':')+1)];
  if(p==='side')return v==='home'?'the home side':v==='away'?'the road side':v==='over'?'the over':'the under';
  if(p==='role')return v==='fav'?'favorites':v==='dog'?'underdogs':v==='home fav'?'home favorites':v==='road fav'?'road favorites':v==='home dog'?'home underdogs':'road underdogs';
  if(p==='chance')return`priced ${v} to win`;if(p==='spread')return`${v.replace(/^\S+ /,'')} spreads`;if(p==='total')return`${v.replace(/^\S+ /,'')} totals`;
  if(p==='move')return v==='toward it'?'the line moved toward it':v==='away from it'?'the line moved away from it':v==='none'?'the line held':v==='steam toward it'?'steam toward it':'steam away from it';
  if(p==='cast')return v==='none back it'?'nobody in the cast backs it':v==='none against'?'nobody in the cast fades it':v.startsWith('fade')?'the cast is all on the other side':v==='majority on it'?'most of the cast backs it':v==='majority against'?'most of the cast fades it':`${v.replace('back it','in the cast back it').replace('against','in the cast fade it')}`;
  if(p==='backs')return`${labWho(v)} backs it`;if(p==='against')return`${labWho(v)} fades it`;
  if(p==='sim')return v==='picks it'?'the Simulator picks it':'the Simulator sees 10+ points of value';
  if(p==='judge')return v==='against it'?'the Judge\'s projection is against it':v==='edge 0+'?'the Judge\'s projection is with it':'the Judge projects a clear edge';
  if(p==='day')return v==='weekend'?'weekends':'weekdays';if(p==='tag')return LAB_TAGW[v]||`tagged “${v}”`;
  if(p==='mine')return v==='you played it'?'you played it':'on 2+ of your tickets';return a;}
/* the state for a day: candidates carry their found date; forward records and statuses are recomputed from the archive every run */
/* the day the questions were last asked. 3.5.68 kept it only on days the questions ran, so the next day's run thought they never had
   and asked again (Dec 11, a Friday); the runs list holds it too */
const labLastRun=L=>L?(L.lastRun||((L.runs||[]).length?L.runs[L.runs.length-1].d:null)):null;
/* the questions are asked on Mondays (or when a week has gone by without them, or when told to) */
const labDue=(L0,d,force)=>{const last=labLastRun(L0);return force==='run'||!last||(new Date(d+'T12:00:00Z').getUTCDay()===1&&last!==d)||labDays(last,d)>=7;};
function labStep(L0,B,A,d,disc){const L={v:LAB_V,d,runs:(L0&&L0.runs||[]).slice(-12),cands:{...(L0&&L0.cands||{})},events:(L0&&Array.isArray(L0.events)?L0.events:[]).slice(-LAB_EVENTS)};
  const last=labLastRun(L0);if(last)L.lastRun=last;
  if(disc){L.runs.push({d:disc.d,n:disc.n,q:disc.questions,fam:Object.fromEntries(Object.entries(disc.fam).map(([f,x])=>[f,{q:x.q,floor:x.floor,beyond:x.beyond,best:x.best}]))});let named=0;
    Object.values(disc.fam).forEach(x=>x.cands.forEach(c=>{if(!L.cands[c.key]){L.cands[c.key]=c;named++;}}));L.lastRun=disc.d;L.events.push({d,e:'run',q:disc.questions,n:named});}
  const all=new Set();let pn=0;
  /* every change of status is dated (c.hist), so the door can ask what an ideology was on any day, and is told (L.events) */
  Object.keys(L.cands).forEach(k=>{const c=L.cands[k]={...L.cands[k]};const fw=labForward(c,B,A);const st=labStatus(fw,c.found,d,c.st);
    if(st!==c.st){const from=c.st||null;c.st=st;c.stAt=d;c.hist=[...(c.hist||[]),[d,st]];if(from)L.events.push({d,e:'st',k,from,to:st});}
    const {ix,...rec}=fw;c.fw=rec;const now=labStat(labPick(c,B,A),B);c.now={n:now.n,w:now.w,l:now.l,roi:now.roi,t:now.t,wk:`${now.wpos}/${now.wtot}`};if(c.st!=='retired')ix.forEach(i=>all.add(i));});
  let s=0,w=0,l=0;all.forEach(i=>{s+=B.u[i];if(B.res[i]>0)w++;else if(B.res[i]<0)l++;});L.process={n:all.size,w,l,u:+s.toFixed(2),roi:all.size?+(s/all.size).toFixed(4):0};
  L.events=L.events.slice(-LAB_EVENTS);return L;}
/* what an ideology was on a day: its dated changes, else (named before 3.5.70, never changed) what it is */
function labStOn(c,d){if(!c)return null;const H=c.hist;if(!Array.isArray(H)||!H.length)return c.st||'trial';let st='trial';for(const [hd,x] of H){if(hd<=d)st=x;else break;}return st;}
/* THE DOOR: today's bets of proven ideologies, at most LAB_DOOR_MAX a day. A pick once through stays for the day (no flip-flopping as
   lines move); two proven ideologies on opposite sides of one market cancel; the strongest forward record goes first. */
function labDoorFill(prev,L,d){const picks=prev&&prev.d===d&&Array.isArray(prev.picks)?prev.picks.slice():[];if(!L||L.d!==d)return{d,picks};
  const have=new Set(picks.map(p=>p.sp+'|'+p.game+'|'+p.mk)),want=new Map();
  (L.today||[]).forEach(x=>{const c=L.cands&&L.cands[x.key];if(!c||labStOn(c,d)!=='proven')return;const sp=String(c.lane).split(' ')[0],z=c.fw&&isFinite(+c.fw.z)?+c.fw.z:0;
    (x.picks||[]).forEach(p=>{const k=sp+'|'+p.game+'|'+p.mk,w=want.get(k);if(!w){want.set(k,{sp,game:p.game,mk:p.mk,side:p.side,keys:[x.key],z,line:p.line,price:p.price});return;}
      if(w.conflict)return;if(w.side!==p.side){w.conflict=true;return;}if(!w.keys.includes(x.key)){if(z>w.z){w.keys.unshift(x.key);w.z=z;}else w.keys.push(x.key);}});});   /* the strongest record speaks for the pick */
  const pool=[...want.entries()].filter(([k,w])=>!w.conflict&&!have.has(k)).map(([,w])=>w).sort((a,b)=>b.z-a.z||(a.game<b.game?-1:a.game>b.game?1:0)||(a.mk<b.mk?-1:a.mk>b.mk?1:0));
  for(const w of pool){if(picks.length>=LAB_DOOR_MAX)break;picks.push({sp:w.sp,game:w.game,mk:w.mk,side:w.side,keys:w.keys,z:+w.z.toFixed(2),line:w.line,price:w.price});}
  return{d,picks};}
/* YOUR PICKS: every game-line leg you've played, from the settled ledger (kept for good) and the tickets still open */
const LAB_LEG_RX={tot:/^(Over|Under)\s+([\d.]+)$/i,ml:/^([A-Z0-9]{2,5})\s+ML$/,sp:/^([A-Z0-9]{2,5})\s+([+-][\d.]+)$/};
function labLegBet(sp,game,pick,gd){const g=String(game||''),p=String(pick||'').trim(),d=String(gd||'').slice(0,10);if(!sp||!/^[^@]+@[^@]+$/.test(g)||!/^\d{4}-\d\d-\d\d$/.test(d))return null;
  const [a,h]=g.split('@');let m;const k=(mk,side)=>[sp,d,g,mk,side].join('|');
  if((m=p.match(LAB_LEG_RX.tot)))return k('total',m[1].toLowerCase());
  if((m=p.match(LAB_LEG_RX.ml)))return m[1]===h?k('ml','home'):m[1]===a?k('ml','away'):null;
  if((m=p.match(LAB_LEG_RX.sp)))return m[1]===h?k('spread','home'):m[1]===a?k('spread','away'):null;return null;}
const LAB_NOT_MINE=new Set(['system','market','specialty','outside']);
function labMineIdx(settled,locked){const M=new Map();const tick=(k,seen)=>{if(!k||seen.has(k))return;seen.add(k);M.set(k,(M.get(k)||0)+1);};
  Object.values(settled||{}).forEach(e=>{if(!e||e.deleted||e.src!=='mine')return;const seen=new Set();(e.legs||[]).forEach(l=>{if(l)tick(labLegBet(l.sp,l.g,l.pk,l.gd||e.d),seen);});});
  (Array.isArray(locked)?locked:[]).forEach(t=>{if(!t||!Array.isArray(t.legs)||LAB_NOT_MINE.has(t.source)||(settled&&settled[String(t.id)]))return;const seen=new Set();
    t.legs.forEach(l=>{if(l)tick(labLegBet(l.sport||'mlb',l.game,l.pick,l.gameDate||t.date),seen);});});
  return M;}
/* the honest number on a Lab pick: the price's own chance, plus half the edge its ideology has proven on games it never saw */
function labConfOf(x){try{const p=+x.price;if(!isFinite(p)||Math.abs(p)<100)return null;const dec=1+labWin(p);const roi=x.labx&&x.labx.fw&&isFinite(+x.labx.fw.roi)?+x.labx.fw.roi:0;
  return+Math.max(0.02,Math.min(0.97,(1+0.5*roi)/dec)).toFixed(3);}catch(e){return null;}}
/* in words, for the toast, the heal log and the journal */
const labEid=e=>[e.d,e.e,e.k||'',e.from||'',e.to||''].join('|');
function labEventSay(e,L){const c=L&&L.cands&&e.k?L.cands[e.k]:null;const say=c?labSay(c):String(e.k||'');const fw=c&&c.fw;
  const rec=fw&&fw.n?` (${fw.w}–${fw.l}, ${fw.u>=0?'+':''}${(+fw.u).toFixed(1)}u on games it never saw)`:'';
  if(e.e==='run')return`asked ${(+e.q||0).toLocaleString('en-US')} questions; ${e.n||0} new ideolog${e.n===1?'y':'ies'} on trial`;
  if(e.to==='proven')return`${say} proved itself${rec}. It goes on the card through the Lab's door`;
  if(e.from==='proven')return`${say} lost its proof${rec}. It comes off the card${e.to==='busted'?' (busted)':''}`;
  if(e.to==='busted')return`${say} busted${rec}`;if(e.to==='retired')return`${say} retired, ${LAB_RETIRE} days without proof`;return`${say}: ${e.from} to ${e.to}`;}
const labDoorEvent=e=>e&&e.e==='st'&&(e.to==='proven'||e.from==='proven');

/* ───────────────────────── the machine ───────────────────────── */
let LAB_BUSY=false;
const labToday=()=>{try{return typeof today==='function'?today():new Date().toISOString().slice(0,10);}catch(e){return new Date().toISOString().slice(0,10);}};
function labState(){try{return(typeof roGet==='function'?roGet(LAB_KEY,null,60e3):get(LAB_KEY,null))||null;}catch(e){return null;}}
function labDict(){return get(LAB_DICT,null)||{v:[],t:[]};}
/* what the machine knows about one day's games: finals (the book, then the archives), the cast (the ledger while it has the day,
   else the calibration rows), the Sim's picks and the Judge (the sport archives), the cast's tags (the ledger) */
function labSources(){const S={fin:{},cast:{},tags:{},sim:{},jud:{}};
  try{const F=typeof frScoreBook==='function'?frScoreBook().fin:{};Object.entries(F||{}).forEach(([k,v])=>{if(v&&v.a!=null)S.fin[k]=[v.a,v.h];});}catch(e){}
  ['nba','ncaab','nhl','nfl','ncaaf'].forEach(sp=>{let A=null;try{A=get('d4.'+sp+'arc',null);}catch(e){}if(!A)return;
    Object.entries(A).forEach(([d,o])=>{if(!/^\d{4}-\d\d-\d\d$/.test(d))return;if(Array.isArray(o)){o.forEach(r=>{if(r&&r.graded&&r.awayScore!=null&&!S.fin[sp+'|'+r.game+'|'+d])S.fin[sp+'|'+r.game+'|'+d]=[r.awayScore,r.homeScore];});return;}
      ((o&&o.rows)||[]).forEach(r=>{if(!r||!r.game)return;const f=r.final;if(f&&f.a!=null&&!S.fin[sp+'|'+r.game+'|'+d])S.fin[sp+'|'+r.game+'|'+d]=[f.a,f.h];
        (Array.isArray(r.picks)?r.picks:[]).forEach(p=>{if(p&&p.m&&p.side)S.sim[[sp,d,r.game,p.m,p.side].join('|')]=p.ev!=null?p.ev:0;});const j=r.judge;if(j&&j.a!=null)S.jud[sp+'|'+r.game+'|'+d]=[j.a,j.h];});});});
  try{const R=(get('d4.mcalrows',null)||{}).rows||{};Object.values(R).forEach(r=>{if(!r||r.t!=='s')return;const k=[r.sp,r.d,r.game,r.mk,r.side].join('|');const s=S.cast[k]||(S.cast[k]=new Set());String(r.v||'').split(',').forEach(v=>{if(v&&v!=='Lab')s.add(v);});});}catch(e){}
  try{const V=(typeof roGet==='function'?roGet(VOICES_KEY,[],30e3):get(VOICES_KEY,[]))||[];const live=new Map();
    V.forEach(x=>{if(!x||!['ml','spread','total'].includes(x.market)||!x.side||x.voice==='Blend'||x.voice==='Lab')return;   /* the Lab's own voice never counts as the cast it studies */const k=[x.sp,x.date,x.game,x.market,x.side].join('|');
      (live.get(k)||live.set(k,new Set()).get(k)).add(x.voice);if(x.f&&x.f.length){const t=S.tags[k]||(S.tags[k]=new Set());x.f.forEach(f=>t.add(f));}});
    live.forEach((s,k)=>{const c=S.cast[k]||(S.cast[k]=new Set());s.forEach(v=>c.add(v));});}catch(e){}
  return S;}
function labDayRows(d,G,S,dict){const out=[];Object.entries(G||{}).forEach(([gk,g])=>{const i=gk.indexOf('|');const sp=gk.slice(0,i),game=gk.slice(i+1);
    const k=(mk,side)=>[sp,d,game,mk,side].join('|');
    out.push(labRowOf(sp,game,g,S.fin[sp+'|'+game+'|'+d]||null,S.jud[sp+'|'+game+'|'+d]||null,(mk,side)=>[...(S.cast[k(mk,side)]||[])],(mk,side)=>S.sim[k(mk,side)],(mk,side)=>[...(S.tags[k(mk,side)]||[])],dict));});
  return out;}
/* keep every priced game: days the market data still has, re-done while a final is missing, kept 180 days */
function labArchive(force){const C=get('d4.closes',null)||{};const arc=get(LAB_ARC,[])||[];const by=new Map(arc.map(x=>[x.d,x]));const dict=labDict();const S=labSources();const t=labToday();let ch=0;
  Object.keys(C).sort().forEach(d=>{if(d>=t)return;const have=by.get(d);if(have&&!force&&have.done)return;const g=labDayRows(d,C[d],S,dict);if(!g.length)return;
    const done=g.every(r=>r[2]!=null)||labDays(d,t)>=4;by.set(d,{d,g,done});ch++;});
  if(!ch)return{days:by.size,changed:0};const out=[...by.values()].sort((a,b)=>a.d<b.d?-1:1).filter(x=>labDays(x.d,t)<=LAB_KEEP);set(LAB_ARC,out);set(LAB_DICT,dict);return{days:out.length,changed:ch};}
/* today's games as the market has them right now (open → latest), for the shadow board */
function labClvGames(X){const G={};Object.entries(X||{}).forEach(([k,v])=>{const p=k.split('|');if(p.length<4||!v)return;const gk=p[0]+'|'+p[1],mk=p[2],side=p[3];
    const g=G[gk]||(G[gk]={});const m=g[mk]||(g[mk]={});const o=v.open||{},c=v.close||{};m[side]={open:o.price,close:c.price,ol:o.line,cl:c.line};});return G;}
function labTodayBets(mine){const t=labToday();const C=(get('d4.closes',null)||{})[t]||labClvGames((get('d4.clv',null)||{})[t]);if(!C||!Object.keys(C).length)return null;const dict=labDict();const S=labSources();const rows=labDayRows(t,C,S,dict);return labBets([{d:t,g:rows}],dict,{mine:mine||labMine()});}
function labMine(){try{return labMineIdx(get(typeof SETTLED_KEY!=='undefined'?SETTLED_KEY:'d4.settled',{})||{},get('d4.locked',[])||[]);}catch(e){return new Map();}}
/* today's shadow list (every ideology on trial or proven) and the door, from the board as it stands */
function labTodayOf(L,mine){const T=labTodayBets(mine);if(!T||!T.n)return[];const At=labAtoms(T,labDict(),1);
  return Object.values(L.cands).filter(c=>c.st==='trial'||c.st==='proven').map(c=>({key:c.key,st:c.st,picks:labPick(c,T,At).map(i=>({game:T.game[i],mk:T.mk[i],side:T.side[i],line:T.lc[i],price:T.pc[i]}))})).filter(x=>x.picks.length);}
function labRefresh(L,mine){try{L.today=labTodayOf(L,mine);}catch(e){}L.todayAt=Date.now();L.door=labDoorFill(L.door,L,L.d);return L;}
async function labTick(force){if(LAB_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;if(typeof BG_MODE!=='undefined'&&BG_MODE)return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const d=labToday();const L0=get(LAB_KEY,null);
  const idle=async()=>{try{if(typeof deskIdle==='function')await deskIdle(800);}catch(e){}};
  /* already ran today: the board moves, so today's list and the door are read again every hour (the archive and the records wait for tomorrow) */
  if(!force&&L0&&L0.d===d){if(Date.now()-(+L0.todayAt||0)<LAB_REFRESH)return L0;LAB_BUSY=true;
    try{await idle();const L=labRefresh({...L0},labMine());set(LAB_KEY,L);labNotify(L);return L;}catch(e){console.warn('lab',e);return L0;}finally{LAB_BUSY=false;}}
  LAB_BUSY=true;
  try{await idle();const ar=labArchive(false);await idle();const days=get(LAB_ARC,[])||[];const dict=labDict();const mine=labMine();const B=labBets(days,dict,{graded:true,mine});if(!B.n){LAB_BUSY=false;return null;}
    await idle();const A=labAtoms(B,dict);await idle();
    let disc=null;if(labDue(L0,d,force)){await idle();disc=await labDiscover(B,A,d,{idle});}await idle();
    const L=labStep(L0,B,A,d,disc);L.arc={days:ar.days,from:days.length?days[0].d:null,to:days.length?days[days.length-1].d:null,bets:B.n,mine:B.mine.filter(x=>x>0).length};
    L.door=L0&&L0.door||null;labRefresh(L,mine);
    set(LAB_KEY,L);
    try{const C=Object.values(L.cands),pr=C.filter(c=>c.st==='proven').length,tr=C.filter(c=>c.st==='trial').length;
      if(typeof healLog==='function')healLog('Lab',`${L.arc.bets.toLocaleString('en-US')} bets on file since ${L.arc.from}; ${disc?`asked ${disc.questions.toLocaleString('en-US')} questions, `:''}${tr} ideologies on trial, ${pr} proven; the process ${L.process.w}–${L.process.l}, ${L.process.u>=0?'+':''}${L.process.u}u${L.door&&L.door.picks.length?`; ${L.door.picks.length} on today's card`:''}`);}catch(e){}
    labNotify(L);
    return L;}catch(e){console.warn('lab',e);return null;}finally{LAB_BUSY=false;}}
/* "let me know if a change": every door change (proven: on the card; proof lost: off it) is told once, on whichever phone sees it first */
function labNotify(L){try{if(!L)return 0;const d=labToday();const seen=new Set(get(LAB_SEEN,[])||[]);
    const E=(L.events||[]).filter(e=>labDoorEvent(e)&&labDays(e.d,d)<=3&&!seen.has(labEid(e)));if(!E.length)return 0;
    const say=E.map(e=>labEventSay(e,L));E.forEach(e=>seen.add(labEid(e)));set(LAB_SEEN,[...seen].slice(-60));
    say.forEach(t=>{try{if(typeof healLog==='function')healLog('Lab door',t);}catch(_){}});
    try{if(typeof deskToast==='function')deskToast('🔬 The Lab: '+say.join(' · '),12000);}catch(_){}
    return E.length;}catch(e){return 0;}}

/* ───────────────────────── the Lab's voice and its door ─────────────────────────
   A character like the others (locked, graded, recorded, shown; last in the order), but derived from the board itself, so it never votes (a meta voice:
   not in the squares' counts, the Banker's books or the womb). It is silent until an ideology proves itself; then it calls that
   ideology's bets on today's board (LAB_DOOR_MAX a day), and those calls are official through its own door, judged by what the
   ideology was on the day of the call. No final scores, no halves, no props: it speaks only for what it has proven. */
const LAB_CHAR={chip:'🔬 LAB',color:'#7dd3fc',label:'The Lab',school:'asks the whole board every question it can, makes luck answer the same questions, and speaks only for an ideology that has won on games it never saw (50+ bets, +2% a bet, beyond luck); its picks go on the card through its own door',quiet:'silent until an ideology proves itself on games it never saw'};
const LAB_BIO={title:'The Proof',bio:'The Lab never guesses out loud. It files every game the market prices, asks every question the board allows, and makes luck answer the same questions first. It speaks only when an idea has won on games it never saw, so when it talks there is a record behind every word.',origin:'Built from the history the desk used to throw away.'};
function labVoiceOn(){try{if(typeof CHARS==='undefined'||typeof CHAR_ORDER==='undefined')return false;
    if(!CHARS.Lab)CHARS.Lab={...LAB_CHAR};if(!CHAR_ORDER.includes('Lab'))CHAR_ORDER.push('Lab');   /* last, so no other character's place (or anything keyed on it) moves */
    if(typeof META_VOICES!=='undefined')META_VOICES.add('Lab');if(typeof SHOWN_META!=='undefined')SHOWN_META.add('Lab');
    if(typeof PUB_BIOS!=='undefined'&&PUB_BIOS&&!PUB_BIOS.Lab)PUB_BIOS.Lab={...LAB_BIO};return true;}catch(e){return false;}}
/* its calls on one game: today's door picks, at the board's own line and price */
function labVoiceCalls(sp,g,calls){try{const L=labState(),t=labToday();if(!L||!L.door||L.door.d!==t||!L.door.picks.length||!g||!g.away||!g.home)return[];
    const gl=g.away.abbr+'@'+g.home.abbr,P=L.door.picks.filter(p=>p.sp===sp&&p.game===gl);if(!P.length)return[];
    const c0=(calls||[]).find(c=>c&&c.date),d=c0?String(c0.date).slice(0,10):t;if(d!==t)return[];
    const Ln=typeof voicesLines==='function'?voicesLines(sp,g)||{}:{};const hl=Ln.spH&&Ln.spH.line!=null?+Ln.spH.line:null,tl=Ln.ov&&Ln.ov.line!=null?+Ln.ov.line:null;
    const A=g.away.abbr,H=g.home.abbr,out=[];
    P.forEach(p=>{const mk=p.mk,side=p.side;const line=mk==='spread'?(side==='home'?hl:hl!=null?-hl:null):mk==='total'?tl:null;if(mk!=='ml'&&line==null)return;
      const pr=mk==='ml'?(side==='home'?Ln.mlH:Ln.mlA):mk==='spread'?(side==='home'?Ln.spH:Ln.spA):(side==='over'?Ln.ov:Ln.un);const price=pr?(typeof amerOk==='function'?amerOk(pr.price):labN(pr.price)):null;if(price==null)return;
      const c=L.cands[p.keys[0]]||{};const fw=c.fw||{};let mf=null;try{mf=typeof marketFair==='function'?marketFair(sp,g,mk,side,line):null;}catch(e){}
      const pick=mk==='ml'?(side==='home'?H:A)+' ML':mk==='spread'?(side==='home'?H:A)+' '+(line>0?'+':'')+line:(side==='over'?'Over ':'Under ')+line;
      out.push({id:[sp,gl,d,'Lab',mk].join('|'),sp,date:d,game:gl,gid:g.id,voice:'Lab',market:mk,side,line,simLine:false,price,pick,
        labx:{k:p.keys[0],ks:p.keys.slice(0,4),st:'proven',fw:{n:fw.n||0,w:fw.w||0,l:fw.l||0,u:fw.u||0,roi:fw.roi||0,z:fw.z||0}},
        why:[`${c.lane?labSay(c):p.keys[0]}: ${fw.w||0}–${fw.l||0} on games it never saw, ${(fw.roi||0)>=0?'+':''}${((fw.roi||0)*100).toFixed(1)}% a bet`],
        ...(mf&&mf.p>0?{mktP:+(+mf.p).toFixed(4),mktSrc:mf.src}:{})});});
    return out;}catch(e){return[];}}
/* the door: a Lab call is official when its ideology was proven on the day of the call (and it's a real, priced, in-season bet,
   not a heavy moneyline, not in a lane you switched off, not in a quarantined market) */
function labOfficial(x){try{if(!x||x.voice!=='Lab'||!x.labx||!x.labx.k)return false;if(x.kof)return false;
    if(typeof isHeavyML==='function'&&isHeavyML(x))return false;if(typeof confPriced==='function'&&!confPriced(x))return false;if(typeof confPre==='function'&&confPre(x))return false;
    if(typeof bookIsQuarantined==='function'&&bookIsQuarantined(x.sp,x.date,x.market))return false;
    const L=labState(),c=L&&L.cands&&L.cands[x.labx.k];if(!c)return x.labx.st==='proven';return labStOn(c,String(x.date).slice(0,10))==='proven';}catch(e){return false;}}
if(typeof window!=='undefined'&&!window.__LAB_WIRED__){window.__LAB_WIRED__=1;
  labVoiceOn();
  /* its calls join the others inside characterCalls itself (shared.js calls labVoiceCalls), so they're cached and retired with the rest */
  if(typeof confStamp==='function'){const CS0=confStamp;confStamp=function(calls){CS0(calls);try{(calls||[]).forEach(c=>{if(!c||c.voice!=='Lab'||!c.labx)return;const p=labConfOf(c);if(p==null)return;
      c.cf=p;c.cfb=p;const f=c.labx.fw||{};c.cfw=[`proven ${f.w||0}–${f.l||0} on games it never saw, ${(f.roi||0)>=0?'+':''}${((f.roi||0)*100).toFixed(1)}% a bet`];delete c.cff;});}catch(e){}};}
  if(typeof isOfficial==='function'){const IO3=isOfficial;isOfficial=function(x){if(x&&x.voice==='Lab')return labOfficial(x);return IO3(x);};}
  /* its number is its record: no Coach scaling, no memory (they wrap on DOMContentLoaded, so this wraps last) */
  window.addEventListener('DOMContentLoaded',()=>{try{if(typeof coachConf==='function'){const CC1=coachConf;coachConf=function(x){if(x&&x.voice==='Lab')return typeof confOf==='function'?confOf(x):x.cf;return CC1.apply(this,arguments);};}}catch(e){}});
  if(!window.__NO_BACKFILL__&&!window.__NO_LAB__){window.addEventListener('load',()=>setTimeout(()=>{labTick().catch(()=>{});},230e3));setInterval(()=>{labTick().catch(()=>{});},90*60e3);
    window.addEventListener('load',()=>setTimeout(()=>{try{labNotify(labState());}catch(e){}},9e3));}}
if(typeof module!=='undefined'&&module.exports)module.exports={labLastRun,labDue,labStOn,labDoorFill,labLegBet,labMineIdx,labConfOf,labEventSay,labDoorEvent,labEid,LAB_DOOR_MAX,labGumbel95,labClvGames,labWk,labImp,labWin,labGrade,labRowOf,labBets,labAtoms,labFam,labQuestions,labStat,labNull,labFloors,labPick,labDiscover,labSub,labSubAtoms,labForward,labStatus,labSay,labAtomSay,labStep,labRng,labKey,LAB_SIX,LAB_FAMS,LAB_PROVE,LAB_BUST};
