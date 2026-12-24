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
const PBX_VER='3.5.102',PBX_SP={nba:{tot:240,cap:40},ncaab:{tot:200,cap:38}},PBX_FRESH=14,PBX_GONE=21,PBX_KEYS=['pts','reb','ast','fg3','stl','blk','to'];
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
    const v=k=>{let x=null;try{x=R.proj?R.proj(p.name,k):null;}catch(e){}if(x==null||!isFinite(+x)){const S=p.s[k];x=S&&S.gp?S.sum/S.gp:0;}return pbxR1(Math.max(0,+x));};
    rows.push([p.name,pbxR1(mpg),...PBX_KEYS.map(v),m.gp,/^(questionable|day-to-day|probable|game-time)/i.test(st)?'q':'',String(p.pos||'').slice(0,2)]);});
  rows.sort((a,b)=>b[1]-a[1]);f.sort((a,b)=>b[1]-a[1]);o.sort((a,b)=>b[1]-a[1]);
  return{t:team,r:rows.slice(0,13),...(f.length?{f:f.slice(0,4)}:{}),...(o.length?{o:o.slice(0,3)}:{})};}
/* a game's base from the live machine: 'A@H' → {v, sp, a:{…}, h:{…}} (null when either side has fewer than 5 players on file) */
function pbxGame(sp,game,day,R0){if(!PBX_SP[sp])return null;const [A,H]=String(game||'').split('@');if(!A||!H)return null;
  const R=R0||{players:()=>{try{return pstDb(sp).p;}catch(e){return{};}},proj:(n,k)=>{try{const J=pstProj(sp,n,k);return J?J.mu:null;}catch(e){return null;}},
    status:n=>{try{return rsInjury(sp,n)||'';}catch(e){return'';}}};
  const P=R.players(sp),RR={proj:R.proj,status:R.status};const a=pbxTeam(sp,A,P,RR,day),h=pbxTeam(sp,H,P,RR,day);
  if(!a||!h||a.r.length<5||h.r.length<5)return null;return{v:1,sp,a,h};}
/* the board's games get their base (basketball games only) */
function pbxBoardAdd(B){try{if(!B||!Array.isArray(B.games))return B;const memo={};
    B.games.forEach(g=>{if(!g||!PBX_SP[g.sp]||g.pb||!g.sc)return;   /* only games a character called a score on: the box is that character's */const k=g.sp+'|'+g.game+'|'+g.day;if(!(k in memo))memo[k]=pbxGame(g.sp,g.game,g.day||B.d);if(memo[k])g.pb=memo[k];});}
  catch(e){console.warn('box base',e);}return B;}
/* ---------- the machine's Proj. Box: every character's own box, drawn by desk/pbox.js ---------- */
let PBX_MOD=null;
async function pbxMod(){if(!PBX_MOD)PBX_MOD=import('./desk/pbox.js?v=1').catch(e=>{PBX_MOD=null;throw e;});return PBX_MOD;}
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
  const M=await pbxMod();const chars=pbxCalls(sp,g,s);
  return M.pbxHtml({sp,id:'m'+String(g.id||'').replace(/\W/g,''),a:{ab:g.away.abbr,nick:g.away.name||g.away.abbr},h:{ab:g.home.abbr,nick:g.home.name||g.home.abbr},base,chars,props:pbxProps(sp,g)});}
if(typeof window!=='undefined'&&!window.__PBX_WIRED__){window.__PBX_WIRED__=1;
  if(typeof BB_PANELS!=='undefined'&&BB_PANELS&&BB_PANELS.box){const OLD=BB_PANELS.box;BB_PANELS.box=async(C,g,s)=>{try{return await pbxPanel(C,g,s);}catch(e){console.warn('character boxes',e);return OLD(C,g,s);}};}
  if(typeof pubBoard0==='function'){const PB0=pubBoard0;pubBoard0=function(V,d){return pbxBoardAdd(PB0(V,d));};}}
if(typeof module!=='undefined'&&module.exports)module.exports={pbxTeam,pbxGame,pbxBoardAdd,pbxLast,pbxYmd,pbxShift,PBX_SP};
