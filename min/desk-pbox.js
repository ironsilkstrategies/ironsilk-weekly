/* ══ machine v3.5.102 · EVERY CHARACTER'S OWN BOX SCORE, THE MACHINE SIDE (desk-pbox.js) ══
   Dec 24, Chris: "Why is it so hard to read the predicted box score … why can't each character have a predicted box score with each
   players predicted stat lines showing up to back their predictions… at this point it all seems like guess work when we have the
   tools to make it very realistic". And: "Anthony Edward's is out so you'd think everybody on the team especially lamelo would have
   to step up to cover his absence and should be reflected in the props and game final overall".
   What the old Proj. Box did: one box a game, for nobody in particular; points scaled to the Sim's score, rebounds, assists and threes
   left at season averages, no minutes, and nothing about who's out or a blowout.
   This file reads what the machine knows about each team before tip (each player's projection, his minutes, the last day he played,
   today's injury report) into a small "base" per game. desk/pbox.js (shared with the public app) turns a base and one character's
   final score into that character's box: minutes first (a new absence hands its minutes to the rotation, a 13+ NBA margin sits the
   starters about 3 minutes, as the Dec 22 replay measured), then each line from the player's own per-minute rates, then the points made
   to add up to the character's score exactly. An absence older than two weeks is already in everyone's averages, so it moves nothing
   and is only named. The base rides on the public board (game.pb) so the app draws the same boxes. Display only: no pick, %, record or
   card changes. */
const PBX_VER='3.5.121',PBX_SP={nba:{tot:240,cap:40},ncaab:{tot:200,cap:38}},PBX_FRESH=14,PBX_GONE=21,PBX_KEYS=['pts','reb','ast','fg3','stl','blk','to'],PBX_OWN=['pts','reb','ast','fg3','stl','blk'];
const pbxYmd=d=>{const m=String(d||'').match(/^\d{2}(\d{2})-(\d{2})-(\d{2})/);return m?+(m[1]+m[2]+m[3]):null;};
function pbxShift(d,n){try{const t=new Date(String(d).slice(0,10)+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);}catch(e){return d;}}
/* the last day he played (yymmdd as a number), from his game log */
function pbxLast(p){try{const r=p&&p.r;if(Array.isArray(r)&&r.length){let m=0;r.forEach(x=>{if(Array.isArray(x)&&+x[0]>m)m=+x[0];});if(m)return m;}return p&&p.gl?+p.gl:null;}catch(e){return null;}}
const pbxR1=x=>Math.round(x*10)/10;
/* one team's base. P: the player numbers ({id:{name,team,s:{min:{sum,gp,ema}},r}}); R: {proj(name,k) → mean or null, status(name) → '' |
   'Out' | 'Doubtful' | 'Questionable' | 'Day-To-Day'…}; day: the game's day. Rows: [name, minutes a game, pts, reb, ast, 3s, stl, blk, to,
   games, 'q' when questionable, position]. f: new absences [name, minutes, last day, position]; o: older ones (top minutes only) [name, minutes, last day]. */
function pbxTeam(sp,team,P,R,day){const cfg=PBX_SP[sp];if(!cfg)return null;const fresh=pbxYmd(pbxShift(day,-PBX_FRESH)),gone=pbxYmd(pbxShift(day,-PBX_GONE));
  const rows=[],f=[],o=[];
  Object.values(P||{}).forEach(p=>{if(!p||p.team!==team||!p.s)return;const m=p.s.min;if(!m||!(m.gp>=1)||!(m.sum>0))return;
    const mean=m.sum/m.gp,mpg=m.ema!=null&&m.gp>=4?0.5*mean+0.5*m.ema:mean;if(mpg<3)return;
    const st=String((R.status&&R.status(p.name))||''),out=/^(out|doubtful|injured reserve|ir|suspended)/i.test(st),last=pbxLast(p);
    if(out){if(last==null||last>=fresh){if(mpg>=10)f.push([p.name,pbxR1(mpg),last,String(p.pos||'').slice(0,2)]);}else if(mpg>=20)o.push([p.name,pbxR1(mpg),last]);return;}
    if(last!=null&&gone!=null&&last<gone)return;   /* not in the rotation lately and not on the report: traded, hurt off the list, or benched */
    const avg=k=>{const S=p.s[k];return S&&S.gp?S.sum/S.gp:0;};
    const v=k=>{let x=null;try{x=R.proj?R.proj(p.name,k):null;}catch(e){}if(x==null||!isFinite(+x))x=avg(k);return pbxR1(Math.max(0,+x));};
    /* v3.5.108 · each character's own player read rides too: the season alone (the Scorekeeper) and the form-heavy trend (the Historian) */
    const rd=(k,f)=>{let J=null;try{J=R.reads?R.reads(p.name,k):null;}catch(e){}const x=J&&J[f]!=null&&isFinite(+J[f])?+J[f]:avg(k);return pbxR1(Math.max(0,x));};
    /* v3.5.108 · Dec 24, 2:23 PM, Chris: "I'd like every character to do this". The other characters' reads come from his game log and
       his season spread: the last 5 games, the last 10, his median night of the last 10, and his ceiling (season plus half a standard deviation) */
    const L=(Array.isArray(p.r)?p.r:[]).filter(x=>Array.isArray(x)&&x.length>=7).sort((a,b)=>+b[0]-+a[0]),LI={pts:1,reb:2,ast:3,fg3:4,stl:5,blk:6};
    const lg=(k,n,med)=>{const xs=L.slice(0,n).map(x=>+x[LI[k]]||0);if(xs.length<3)return rd(k,'season');if(!med)return pbxR1(xs.reduce((a,b)=>a+b,0)/xs.length);
      xs.sort((a,b)=>a-b);const h=xs.length>>1;return pbxR1(xs.length%2?xs[h]:(xs[h-1]+xs[h])/2);};
    const hi=k=>{const S=p.s[k];if(!S||!S.gp)return rd(k,'season');const mu=S.sum/S.gp,sd=S.sq!=null&&S.gp>1?Math.sqrt(Math.max(0,S.sq/S.gp-mu*mu)):0;return pbxR1(mu+0.5*sd);};
    rows.push([p.name,pbxR1(mpg),...PBX_KEYS.map(v),m.gp,/^(questionable|day-to-day|probable|game-time)/i.test(st)?'q':'',String(p.pos||'').slice(0,2),
      ...PBX_OWN.map(k=>rd(k,'season')),...PBX_OWN.map(k=>rd(k,'trend')),...PBX_OWN.map(k=>lg(k,5)),...PBX_OWN.map(k=>lg(k,10)),...PBX_OWN.map(k=>lg(k,10,1)),...PBX_OWN.map(hi)]);});
  rows.sort((a,b)=>b[1]-a[1]);f.sort((a,b)=>b[1]-a[1]);o.sort((a,b)=>b[1]-a[1]);
  let cm=1;try{const M=R.match?R.match(team):null;if(M&&isFinite(+M))cm=+(+M).toFixed(3);}catch(e){}   /* the Coach's matchup for this team tonight */
  return{t:team,r:rows.slice(0,13).map((r,i)=>i<10?r:r.slice(0,12)),   /* the deep bench (rows 11-13) shows only as "Rest of the bench", so it carries the machine's numbers alone */
    ...(f.length?{f:f.slice(0,4)}:{}),...(o.length?{o:o.slice(0,3)}:{}),...(cm!==1?{cm}:{})};}
/* a game's base from the live machine: 'A@H' → {v, sp, a:{…}, h:{…}} (null when either side has fewer than 5 players on file) */
function pbxGame(sp,game,day,R0){if(!PBX_SP[sp])return null;const [A,H]=String(game||'').split('@');if(!A||!H)return null;
  const R=R0||{players:()=>{try{return pstDb(sp).p;}catch(e){return{};}},proj:(n,k)=>{try{const J=pstProj(sp,n,k);return J?J.mu:null;}catch(e){return null;}},
    reads:(n,k)=>{try{return pstProj(sp,n,k);}catch(e){return null;}},status:n=>{try{return rsInjury(sp,n)||'';}catch(e){return'';}},
    match:t=>{try{return cpropMatch(sp,t,'pts').m;}catch(e){return 1;}},kids:()=>{try{return typeof wombAll==='function'?wombAll():null;}catch(e){return null;}},brier:()=>{try{return cpropBrier();}catch(e){return null;}},hist:()=>pbxHist()};
  const P=R.players(sp),RR={proj:R.proj,reads:R.reads,status:R.status,match:R.match};const a=pbxTeam(sp,A,P,RR,day),h=pbxTeam(sp,H,P,RR,day);
  if(!a||!h||a.r.length<5||h.r.length<5)return null;
  /* the Judge's weights (each prop character's accuracy) and each prop character's record on these players: [won, graded, the % it expected in all] */
  let br=null;try{const B=R.brier?R.brier():null;if(B)br=Object.fromEntries(['Sim','Most common','Trends','Coach'].map(v=>[v,+(+(B[v]!=null?B[v]:0.2)).toFixed(3)]));}catch(e){}
  const hx={};try{const H0=R.hist?R.hist():null;if(H0){const names=new Set([...a.r,...h.r].map(r=>pbxNm(r[0])));Object.entries(H0).forEach(([k,o])=>{const [v,s0,id]=k.split('|');if(s0!==sp||!names.has(id)||o.n<3)return;
      (hx[v]=hx[v]||{})[id]=[o.w,o.n,+o.p.toFixed(2)];});}}catch(e){}
  /* the heirs read players the way their two parents do: {heir: [parent, parent]} */
  let kids=null;try{const W=R.kids?R.kids():(typeof wombAll==='function'?wombAll():null);(W&&W.kids||[]).forEach(K=>{if(K&&K.key&&K.a&&K.b)(kids=kids||{})[K.key]=[K.a,K.b];});}catch(e){}
  return{v:3,sp,a,h,...(br?{br}:{}),...(Object.keys(hx).length?{hx}:{}),...(kids?{kids}:{})};}
const pbxNm=s=>String(s||'').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
/* every prop character's graded record on every player it has called, with the % it expected in all (for "it reads him lower") */
let PBX_HX=null;
function pbxHist(){if(PBX_HX&&Date.now()-PBX_HX.ts<60e3)return PBX_HX.H;const H={};try{(roGet(typeof CPROP_KEY!=='undefined'?CPROP_KEY:'d4.charprops',[],30e3)||[]).forEach(x=>{
      if(!x||x.hit==null||x.side==='under'||(typeof cpropNew==='function'&&!cpropNew(x)))return;const k=x.voice+'|'+x.sp+'|'+pbxNm(x.player);const o=H[k]||(H[k]={w:0,n:0,p:0});o.n++;o.p+=+x.p||0;if(x.hit)o.w++;});}catch(e){}
  PBX_HX={ts:Date.now(),H};return H;}
/* the board's games get their base (basketball games only) */
function pbxBoardAdd(B){try{if(!B||!Array.isArray(B.games))return B;const memo={};
    B.games.forEach(g=>{if(!g||!PBX_SP[g.sp]||g.pb||!g.sc)return;   /* only games a character called a score on: the box is that character's */const k=g.sp+'|'+g.game+'|'+g.day;if(!(k in memo))memo[k]=pbxGame(g.sp,g.game,g.day||B.d);if(memo[k])g.pb=memo[k];});}
  catch(e){console.warn('box base',e);}return B;}
/* ---------- the machine's Proj. Box: every character's own box, drawn by desk/pbox.js ---------- */
let PBX_MOD=null;
/* v3.5.115 · Dec 25: a page script's import() is read from the script's own folder, so './desk/…' asked for min/desk/pbox.js, which isn't
   there: the characters' boxes never drew here and the tab fell back to the old one box. The address is the page's now. */
async function pbxMod(){if(!PBX_MOD)PBX_MOD=import(new URL('desk/pbox.js?v=3',location.href).href).catch(e=>{PBX_MOD=null;throw e;});return PBX_MOD;}
/* v3.5.121 · Dec 26, Chris: "any character with sniper status in said games or has a crown for said games to be identified as I scroll thru
   the predictions from this screen". A call's kind of bet with this character's rank there, the way the public board sends it (r: the 👑 is
   say 'top'), and its Sniper lane when it has one (sn, desk-sig.js). desk/marks.js draws the marks from these. Reads only. */
function pbxLane(c,m){const o={};const px=c.price!=null?+c.price:null,ln=c.line!=null?+c.line:null;
  try{const P=prFor(c.sp,m,c.side,px,ln),i=P?P.list.findIndex(x=>x.v===c.voice):-1;if(i>=0){const x=P.list[i];o.r={k:P.k,lab:P.lab,rk:i+1,of:P.list.length,w:x.w,l:x.n-x.w,u:+(+x.u).toFixed(1),say:P.king&&P.king.v===c.voice?'top':P.goat&&P.goat.v===c.voice?'worst':''};}}catch(e){}
  try{const L=sigLaneOf(c.voice,{sp:c.sp,m,sd:c.side,price:px,line:ln});if(L&&L.badge==='sniper')o.sn={k:L.k,lab:L.lab,w:L.w,l:L.l,u:L.u,rank:L.rank,of:L.of};}catch(e){}
  return o;}
/* every character's bets on one game with those ranks: {voice: [{m, pick, price, hit, r, sn}]} */
function pbxBets(sp,game,d){const by={},rev=String(game).split('@').reverse().join('@');try{(roGet(VOICES_KEY,[],30e3)||[]).forEach(c=>{if(!c||c.sp!==sp||(c.game!==game&&c.game!==rev)||String(c.date).slice(0,10)!==d)return;const m=mkNorm(c.market);if(m!=='ml'&&m!=='spread'&&m!=='total')return;
    (by[c.voice]=by[c.voice]||[]).push({m,pick:(()=>{try{return charPickText(c);}catch(e){return c.pick||'';}})(),price:c.price!=null?+c.price:null,hit:c.hit==null?null:c.hit,...pbxLane(c,m)});});}catch(e){}return by;}
/* each character's final score on this game today (d4.scorecalls), the Sim's projection first */
function pbxCalls(sp,g,s){const key=g.away.abbr+'@'+g.home.abbr,d=g.__date||(typeof today==='function'?today():'');const out=[];
  try{Object.values(roGet(SCORECALL_KEY,{},30e3)||{}).forEach(x=>{if(!x||x.sp!==sp||x.game!==key||String(x.date).slice(0,10)!==d)return;if(typeof shownV==='function'&&!shownV(x.voice))return;
      if(!isFinite(+x.a)||!isFinite(+x.h)||out.some(o=>o.v===x.voice))return;const L=(typeof CHARS!=='undefined'&&CHARS[x.voice])||{};
      out.push({v:x.voice,name:typeof charName==='function'?charName(x.voice):x.voice,color:L.color||'',sc:[+x.a,+x.h]});});}catch(e){}
  if(!out.some(o=>o.v==='Sim')&&s&&s.awayProj!=null){const L=(typeof CHARS!=='undefined'&&CHARS.Sim)||{};out.unshift({v:'Sim',name:typeof charName==='function'?charName('Sim'):'The Sim',color:L.color||'',sc:[Math.round(s.awayProj),Math.round(s.homeProj)]});}
  return out.sort((a,b)=>(b.v==='Sim')-(a.v==='Sim'));}
function pbxProps(sp,g){const T=new Set([g.away.abbr,g.home.abbr]),by={};try{(typeof cpropToday==='function'?cpropToday():[]).forEach(c=>{if(!c||c.sp!==sp||!T.has(c.team))return;
    (by[c.voice]=by[c.voice]||[]).push({player:c.player,team:c.team,k:c.k,thr:+c.thr,side:c.side||'over',p:c.cal!=null?+c.cal:+c.p});});}catch(e){}return by;}
async function pbxPanel(C,g,s){const sp=C.sp;const base=pbxGame(sp,g.away.abbr+'@'+g.home.abbr,g.__date||today());
  if(!base)return'<div class="sub">Not enough player numbers on file for these teams yet. The boxes fill in as box scores and game logs arrive.</div>';
  const M=await pbxMod();const bets=pbxBets(sp,g.away.abbr+'@'+g.home.abbr,g.__date||today()),chars=pbxCalls(sp,g,s).map(c=>({...c,calls:bets[c.v]||[]}));
  return M.pbxHtml({sp,id:'m'+String(g.id||'').replace(/\W/g,''),a:{ab:g.away.abbr,nick:g.away.name||g.away.abbr},h:{ab:g.home.abbr,nick:g.home.name||g.home.abbr},base,chars,props:pbxProps(sp,g),cast:v=>typeof charName==='function'?charName(v):v});}
if(typeof window!=='undefined'&&!window.__PBX_WIRED__){window.__PBX_WIRED__=1;
  /* v3.5.112 · Dec 24 audit: the projected score by quarter and half rides on top of the character boxes again (it left with 3.5.102) */
  if(typeof BB_PANELS!=='undefined'&&BB_PANELS&&BB_PANELS.box){const OLD=BB_PANELS.box;BB_PANELS.box=async(C,g,s)=>{let top='';try{top=typeof bbPeriodBox==='function'?bbPeriodBox(C,g,s,true):'';}catch(e){}
    try{return top+await pbxPanel(C,g,s);}catch(e){console.warn('character boxes',e);return OLD(C,g,s);}};}
  if(typeof pubBoard0==='function'){const PB0=pubBoard0;pubBoard0=function(V,d){return pbxBoardAdd(PB0(V,d));};}}
if(typeof module!=='undefined'&&module.exports)module.exports={pbxLane,pbxBets,pbxNm,pbxHist,pbxTeam,pbxGame,pbxBoardAdd,pbxLast,pbxYmd,pbxShift,PBX_SP};
