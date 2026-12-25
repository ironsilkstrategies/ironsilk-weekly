/* ══ machine v3.5.93 · THE POWER TIER TALLY, A SHADOW RECORD (desk-ptier.js) ══
   Dec 22, Chris: "I'm talking about shit like #3 vs #15 and under …. Like are the power rankings actually ranking teams correctly
   and it's proven behind stats". He said yes to tracking it in shadow.
   What the replay of his synced history found (Dec 2 to 21, each team's rank from the day before, graded at closing prices):
   · The ranks put teams in the right order (better-ranked team won 57% NBA, 59% NHL, 59% NFL, 69% NCAAB; bigger gap, bigger
     margin) and match ESPN's NBA BPI closely, but the betting favorite still picked more winners on the same games.
   · Top 5 vs #15 or lower (NBA, NHL, NFL together, 58 games): the top team went 45-12 on the moneyline, +6.4u, ahead in both
     halves; against the spread 22-35, -10.7u; overs 35-22, +9.1u; unders 22-35, -15.3u. Widen it to the top 10 and the
     moneyline drops to -5.5u over 116 games, so the top-5 edge may be luck.
   What this file does: every game in those sports where one team is ranked in the top PTR_TOP and the other PTR_LOW or lower is
   saved with both ranks AS THEY STOOD BEFORE THE GAME, then graded after the final: the top team's moneyline and the over, at
   the closing price the Desk captures at each final. Ranks come from the live board while the game hasn't started (src 'live');
   a game the Desk never saw before it started takes the ranks saved the day before (src 'hist'), never the same day's. The
   ranks are kept in d4.ptier itself, because d4.pwrhist drops days older than 21.
   It changes no pick, no confidence, no record and nothing in Quick Pick. Forward record from PTR_FROM, judged at PTR_JUDGE
   graded games; until then nothing here is an edge. A Quick Pick filter would be a later build on its own yes. */
const PTR_KEY='d4.ptier',PTR_FROM='2026-12-23',PTR_JUDGE=100,PTR_VER='3.5.93',PTR_SP=['nba','nhl','nfl'],PTR_TOP=5,PTR_LOW=15,PTR_CAP=3000;
function ptrFrom(){try{return(typeof window!=='undefined'&&window.__PTR_FROM__)||PTR_FROM;}catch(e){return PTR_FROM;}}
const ptrImp=p=>{p=+p;if(!isFinite(p)||Math.abs(p)<100)return null;return p<0?-p/(-p+100):100/(p+100);};
const ptrWin=p=>{p=+p;return p>0?p/100:100/-p;};
const ptrPx=p=>{p=p==null?NaN:+p;return isFinite(p)&&Math.abs(p)>=100?p:null;};
function ptrDay(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
/* 'home' / 'away' when the game is a tier game (one side top PTR_TOP, the other PTR_LOW or lower), else null */
function ptrTop(ra,rh){ra=+ra;rh=+rh;if(!(ra>0)||!(rh>0))return null;if(rh<=PTR_TOP&&ra>=PTR_LOW)return'home';if(ra<=PTR_TOP&&rh>=PTR_LOW)return'away';return null;}
function ptrK(d,sp,game){return d+'|'+sp+'|'+game;}
/* 1 · live: games on the board that haven't started, ranks from the live power board. o.games(sp), o.rank(sp,abbr). */
function ptrSnap(S,td,o){let n=0;PTR_SP.forEach(sp=>{let G=[];try{G=o.games(sp)||[];}catch(e){}
  G.forEach(g=>{try{if(!g||!g.away||!g.home)return;const st=String(g.abstract||'pre').toLowerCase();if(!(st==='pre'||st==='preview'||st==='scheduled'))return;
    const game=g.away.abbr+'@'+g.home.abbr;
    /* v3.5.112 · Dec 24 audit: the NFL board lists the whole week, and every game on it was filed under the day it was SEEN
       ("2026-12-23|nfl|JAX@DAL" for a game played days later), so the grader, which looks for the final on that day or the next,
       never found it and the game dropped out after 4 days. A game is filed under its own day now, and an NFL copy filed under an
       earlier day that never graded moves over to it. */
    let gd=td;try{const gs=g.date||g.start||'';const x=gs&&o.day?o.day(gs):'';if(/^\d{4}-\d{2}-\d{2}$/.test(x)&&x>td)gd=x;}catch(e){}
    const k=ptrK(gd,sp,game);if(sp==='nfl')for(let i=1;i<=7;i++){const k0=ptrK(ptrDay(gd,-i),sp,game),e0=S.games[k0];if(e0&&!e0.g&&e0.src==='live')delete S.games[k0];}
    const was=S.games[k];if(was&&was.g)return;
    const ra=o.rank(sp,g.away.abbr),rh=o.rank(sp,g.home.abbr);const top=ptrTop(ra,rh);
    if(!top){if(was&&was.src==='live')delete S.games[k];return;}
    let ml=null,ov=null;try{const L=o.lines?o.lines(sp,g):null;if(L){const m=top==='home'?L.mlH:L.mlA;ml=m?ptrPx(m.price):null;
      if(L.ov&&L.ov.line!=null&&isFinite(+L.ov.line))ov={line:+L.ov.line,price:ptrPx(L.ov.price)};}}catch(e){}
    S.games[k]={d:gd,sp,game,ra:+ra,rh:+rh,top,src:'live',at:Date.now(),ml,ov};n++;}catch(e){}});});return n;}
/* 2 · catch-up from the finals: a tier game the board never saw takes the ranks saved the day before */
function ptrBack(S,F,H,td,from){let n=0;Object.entries(F||{}).forEach(([key,f])=>{try{const sp=f&&f.sport;if(!PTR_SP.includes(sp))return;const d=String(f.d||'').slice(0,10);
    if(!d||d<from||d>=td)return;const game=String(key).split(':').slice(1).join(':');if(!/@/.test(game))return;const k=ptrK(d,sp,game);if(S.games[k]||S.games[ptrK(ptrDay(d,-1),sp,game)])return;
    const R=((H||{})[sp]||{})[ptrDay(d,-1)];if(!R)return;const [a,h]=game.split('@');const top=ptrTop(R[a],R[h]);if(!top)return;
    S.games[k]={d,sp,game,ra:+R[a],rh:+R[h],top,src:'hist',at:Date.now(),ml:null,ov:null};n++;}catch(e){}});return n;}
/* 3 · grade after the final: the top team's moneyline and the over, at the captured closing price (the snapshot's if none) */
function ptrGrade(e,F,CL){if(e.g)return;const f=(F||{})[e.sp+':'+e.game];if(!f||f.a==null||f.h==null)return;const fd=String(f.d||'').slice(0,10);
  if(fd!==e.d&&fd!==ptrDay(e.d,1)&&fd!==ptrDay(e.d,-1))return;const a=+f.a,h=+f.h;if(!isFinite(a)||!isFinite(h))return;
  const c=(((CL||{})[e.d]||{})[e.sp+'|'+e.game])||(((CL||{})[fd]||{})[e.sp+'|'+e.game])||null;
  const mlc=c&&c.ml&&c.ml[e.top]?ptrPx(c.ml[e.top].close):null;const tc=c&&c.total&&c.total.over;
  const ovl=tc&&tc.cl!=null&&isFinite(+tc.cl)?+tc.cl:(e.ov?e.ov.line:null);const ovp=tc&&tc.cl!=null?ptrPx(tc.close):(e.ov?e.ov.price:null);
  const topS=e.top==='home'?h:a,oppS=e.top==='home'?a:h;
  e.fa=a;e.fh=h;e.g=1;e.mlPx=mlc!=null?mlc:e.ml;e.mlHit=topS===oppS?null:topS>oppS;
  e.ovLine=ovl;e.ovPx=ovp;e.ovRes=ovl==null?null:(a+h>ovl?'w':a+h<ovl?'l':'p');}
function ptrStep(S0,F,H,CL,td,o){o=o||{};const S={from:o.from||ptrFrom(),ver:PTR_VER,at:Date.now(),games:Object.assign({},S0&&S0.games||{})};
  if(o.games)ptrSnap(S,td,o);ptrBack(S,F,H,td,S.from);Object.values(S.games).forEach(e=>{if(e.d<td)ptrGrade(e,F,CL);if(!e.g&&e.d<=ptrDay(td,-4))e.miss=1;});
  const ks=Object.keys(S.games).sort();if(ks.length>PTR_CAP)ks.slice(0,ks.length-PTR_CAP).forEach(k=>delete S.games[k]);return S;}
/* records: moneyline (top team) and the over, from (inclusive) */
function ptrRec(S,from,to){const ml={w:0,l:0,u:0,need:0,n:0},ov={w:0,l:0,p:0,u:0,n:0},un={w:0,l:0,u:0,n:0};let open=0,games=0;
  Object.values(S&&S.games||{}).forEach(e=>{if(e.d<from||(to&&e.d>to))return;if(e.miss&&!e.g)return;games++;if(!e.g){open++;return;}
    if(e.mlHit!=null&&e.mlPx!=null){ml.n++;ml.need+=ptrImp(e.mlPx)||0;if(e.mlHit){ml.w++;ml.u+=ptrWin(e.mlPx);}else{ml.l++;ml.u-=1;}}
    if(e.ovRes==='p')ov.p++;else if(e.ovRes&&e.ovPx!=null){ov.n++;if(e.ovRes==='w'){ov.w++;ov.u+=ptrWin(e.ovPx);}else{ov.l++;ov.u-=1;}}});
  return{ml,ov,open,games};}
const ptrU=u=>(u>=0?'+':'')+u.toFixed(2)+'u';
function ptrRecTxt(r){if(!r.ml.n&&!r.ov.n)return`no graded games yet${r.open?` · ${r.open} open`:''}`;
  const m=r.ml,v=r.ov;return`Top team moneyline ${m.w}-${m.l} · won ${m.n?(m.w/m.n*100).toFixed(1):'0'}% vs ${m.n?(m.need/m.n*100).toFixed(1):'0'}% priced in · ${ptrU(m.u)}${m.n?` (${m.u>=0?'+':''}${(m.u/m.n*100).toFixed(1)}% a bet)`:''}<br>`+
    `Over ${v.w}-${v.l}${v.p?'-'+v.p:''} · ${ptrU(v.u)}${v.n?` (${v.u>=0?'+':''}${(v.u/v.n*100).toFixed(1)}% a bet)`:''}${r.open?` · ${r.open} open`:''}`;}
function ptrState(){try{return(typeof roGet==='function'?roGet(PTR_KEY,null,60e3):get(PTR_KEY,null))||null;}catch(e){return null;}}
function ptrLiveRank(sp,ab){try{if(typeof pwrRank!=='function')return null;const R=pwrRank(sp);if(!R||!R.by)return null;
  const x=R.by[ab]||(typeof pwrAbbr==='function'?R.by[pwrAbbr(sp,ab)]:null);return x&&x.rank?x.rank:null;}catch(e){return null;}}
let PTR_BUSY=false;
async function ptrTick(force){if(PTR_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const td=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(PTR_KEY,null);if(!force&&S0&&S0.td===td&&Date.now()-(S0.at||0)<30*60e3)return S0;PTR_BUSY=true;
  try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}
    const F=roGet('d4.allfinals',{},30e3)||{};const H=roGet(typeof PWR_HIST_KEY!=='undefined'?PWR_HIST_KEY:'d4.pwrhist',{},30e3)||{};
    const CL=roGet(typeof CLOSES_KEY!=='undefined'?CLOSES_KEY:'d4.closes',{},30e3)||{};
    const S=ptrStep(S0,F,H,CL,td,{games:sp=>typeof sportGames==='function'?sportGames(sp):[],rank:ptrLiveRank,lines:typeof voicesLines==='function'?voicesLines:null,day:typeof tdDay==='function'?tdDay:null});
    S.td=td;set(PTR_KEY,S);return S;}catch(e){console.warn('power tier',e);return null;}finally{PTR_BUSY=false;}}
/* ---------- the Command Deck panel ---------- */
function ptrLogHtml(){try{const S=ptrState();const e=typeof txtEsc==='function'?txtEsc:String;
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    const head=`<h3 style="margin:0 0 4px">🏆 Power tier tally <span style="color:var(--mute);font-size:11px">(shadow, Top ${PTR_TOP} vs #${PTR_LOW} or lower)</span></h3>`;
    const rule=`Every NBA, NHL and NFL game where a top ${PTR_TOP} team plays a team ranked #${PTR_LOW} or lower is saved with both ranks as they stood before the game, then graded after the final: the top team's moneyline and the over, at closing prices. It changes no pick, no record and nothing in Quick Pick.`;
    const back=row('Replay, Dec 2 to 21 (not proof)','58 games · top team moneyline 45-12, +6.4u (ahead in both halves) · overs 35-22, +9.1u · spread 22-35, -10.7u · unders 22-35, -15.3u<br>Top 10 vs #15 or lower: moneyline -5.5u over 116 games, so the top-5 edge may be luck.');
    if(!S)return`<div class="tkt" id="powerTier" style="border-left:3px solid var(--gold)">${head}<div class="sub" style="font-size:10.5px">${rule} The first read runs the next time the Desk sits idle.</div>${back}</div>`;
    const r=ptrRec(S,S.from);const n=Math.max(r.ml.n,r.ov.n);
    const L=Object.values(S.games||{}).filter(x=>x.d>=S.from).sort((a,b)=>(b.d+b.game).localeCompare(a.d+a.game)).slice(0,6);
    const nm=x=>{const g=String(x.game).split('@');return x.top==='home'?`#${x.rh} ${e(g[1])} vs #${x.ra} ${e(g[0])}`:`#${x.ra} ${e(g[0])} at #${x.rh} ${e(g[1])}`;};
    const recent=L.length?L.map(x=>`${e(x.d)} ${String(x.sp).toUpperCase()} ${nm(x)}${x.g?` · ML ${x.mlHit===true?'✓':x.mlHit===false?'✗':'–'} · over ${x.ovRes==='w'?'✓':x.ovRes==='l'?'✗':x.ovRes==='p'?'↔':'–'}`:' · open'}${x.src==='hist'?' · ranks from the day before':''}`).join('<br>'):'none yet';
    return`<div class="tkt" id="powerTier" style="border-left:3px solid var(--gold)">${head}
    <div class="sub" style="font-size:10.5px">${rule} Forward record from ${e(S.from)}, judged at ${PTR_JUDGE} graded games; until then nothing here is an edge.</div>
    ${row('Forward record'+(n&&n<PTR_JUDGE?` (${n}/${PTR_JUDGE})`:''),ptrRecTxt(r))}${row('Latest games',recent)}${back}</div>`;}catch(err){return'';}}
if(typeof window!=='undefined'&&!window.__PTR_WIRED__){window.__PTR_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER5=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=ptrLogHtml();}catch(e){}return ER5()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{ptrTick().catch(()=>{});},215e3));setInterval(()=>{ptrTick().catch(()=>{});},30*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={ptrTop,ptrSnap,ptrBack,ptrGrade,ptrStep,ptrRec,PTR_TOP,PTR_LOW};
