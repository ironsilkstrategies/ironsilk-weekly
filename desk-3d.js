/* ══ machine v3.5.115 · THE 3D BUTTON ON EVERY GAME CARD (desk-3d.js) ══
   Dec 25, 10:42 AM, Chris: "How do I get to the 3d predicted scores gamecast feature and section you created yesterday… I can't find it on
   the machine or the public app". Then: "Add the 3D button".
   Why he couldn't find it here: each character's box sat behind a tab inside an opened card, and that tab asked for its drawing from the
   wrong folder (min/desk/pbox.js), so it quietly kept showing the old one-box view; the 3D gamecast only had a way in once a game had
   started, from the live lists. Now every game card, every sport, carries one gold 3D button under its power line. Before the start it
   opens the predictions (desk/pre3d.js: basketball's box scores on the home floor, everyone's final standing on the home field, court or
   ice), and once it's on it opens the 3D gamecast. The public app draws the same room from the same files.
   Display only: no pick, %, record or card changes. */
const G3M_VER='3.5.115',G3M_HOOP={nba:1,ncaab:1},G3M_EMO={nfl:'🏈',ncaaf:'🏈',nba:'🏀',ncaab:'🏀',nhl:'🏒',mlb:'⚾'};
const g3mTz=()=>typeof APP_TZ!=='undefined'&&APP_TZ?APP_TZ:'America/Chicago';
/* its start (basketball and hockey call it start, football calls it date), and its own day, the way the ledger dates it */
const g3mAt=g=>{const s=String((g&&(g.start||g.gameDate||g.date))||'');return /T\d/.test(s)?Date.parse(s)||0:0;};
function g3mDay(g){if(!g)return'';if(g.__date)return String(g.__date).slice(0,10);const t=g3mAt(g);if(t)try{return new Intl.DateTimeFormat('en-CA',{timeZone:g3mTz()}).format(new Date(t));}catch(e){}return typeof today==='function'?today():'';}
const g3mFlip=x=>String(x).split('@').reverse().join('@');
/* everyone's locked final-score call, filed by game: {'nfl|GB@CHI|2026-12-25': [call…]} (built again only when the calls change) */
let G3M_IX={src:null,at:0,M:new Map()};
function g3mIndex(){let L=null;try{L=roGet(SCORECALL_KEY,{},30e3)||{};}catch(e){L={};}if(G3M_IX.src===L&&Date.now()-G3M_IX.at<6e4)return G3M_IX.M;const M=new Map();
  Object.values(L).forEach(x=>{if(!x||!x.sp||!isFinite(+x.a)||!isFinite(+x.h))return;if(typeof shownV==='function'&&!shownV(x.voice))return;const k=x.sp+'|'+x.game+'|'+String(x.date).slice(0,10);const a=M.get(k);if(!a)M.set(k,[x]);else if(!a.some(y=>y.voice===x.voice))a.push(x);});
  G3M_IX={src:L,at:Date.now(),M};return M;}
function g3mCalls(sp,game,d){const M=g3mIndex(),k=sp+'|'+game+'|'+d,r=sp+'|'+g3mFlip(game)+'|'+d;if(M.has(k))return M.get(k).map(x=>({v:x.voice,sc:[+x.a,+x.h]}));if(M.has(r))return M.get(r).map(x=>({v:x.voice,sc:[+x.h,+x.a]}));return[];}
/* enough players on file on both sides to fill a box (counted once a minute; the box itself is built when the room opens) */
let G3M_PN={};
function g3mBoxes(sp,game){if(!G3M_HOOP[sp]||typeof pbxGame!=='function')return false;let c=G3M_PN[sp];if(!c||Date.now()-c.at>6e4){const n={};try{Object.values(pstDb(sp).p||{}).forEach(p=>{if(p&&p.team&&p.s&&p.s.min&&p.s.min.gp>=1)n[p.team]=(n[p.team]||0)+1;});}catch(e){}c=G3M_PN[sp]={at:Date.now(),n};}
  return String(game).split('@').every(t=>(c.n[t]||0)>=5);}
/* is there anything predicted to open on? (baseball has no 3D park, so its button before the first pitch needs finals to show) */
function g3mOn(sp,game,d){return g3mCalls(sp,game,d).length>0;}

/* ── the button ── */
const g3mState=g=>{const a=String(g.abstract||(typeof g.state==='string'?g.state:'')||'').toLowerCase();if(/^(in|live)$/.test(a))return'in';if(/^(post|final)$/.test(a))return'post';if(a==='pre'||a==='preview')return'pre';
  const s=String(g.status||'').toLowerCase();return/final|completed|game over/.test(s)?'post':/in progress|live|halftime|^q\d|period|\b(top|bot|mid|end) /.test(s)?'in':'pre';};
function g3mBtn(sp,g,small){try{if(!g||!g.away||!g.home||!g.away.abbr||!g.home.abbr||!G3M_EMO[sp])return'';const game=g.away.abbr+'@'+g.home.abbr,d=g3mDay(g),st=g3mState(g),n=g3mCalls(sp,game,d).length;
    if(sp==='mlb'&&st==='pre'&&!n)return'';
    /* the hockey and baseball boards carry their own leagues' ids, so only an ESPN id is passed on; the room finds the rest */
    const id=g.espnId||(sp==='nhl'||sp==='mlb'?'':g.id)||'',q=x=>String(x).replace(/[^\w@.&-]/g,'');
    const say=st==='in'?'📺 Gamecast · live':st==='post'?'📺 Gamecast · every play':n&&g3mBoxes(sp,game)?`${G3M_EMO[sp]} ${n} predicted box scores`:n?`${G3M_EMO[sp]} ${n} predicted finals`:`${G3M_EMO[sp]} Game preview`;
    const at=`onclick="event.stopPropagation();openGamecast('${sp}','${q(game)}','${q(d)}','${q(id)}')" onkeydown="event.stopPropagation()"`,tag=sp==='mlb'?'':'<i>3D</i>';
    if(small)return`<button type="button" class="g3m sm${st==='in'?' live':''}" ${at} aria-label="${say.replace(/^\S+\s/,'')}, in 3D">${tag||'📺'}</button>`;
    return`<div class="g3m-r"><button type="button" class="g3m${st==='in'?' live':''}" ${at}>${tag}<span>${say}</span></button></div>`;}catch(e){return'';}}

/* ── what the room opens on ── */
/* the book's line and total, from the calls made at them (the number most of them carry) */
function g3mLine(game,V){const [A,H]=game.split('@'),top=L=>{const n={};L.forEach(x=>{n[x]=(n[x]||0)+1;});const k=Object.keys(n).sort((a,b)=>n[b]-n[a])[0];return k==null?null:+k;},num=x=>x!=null&&x!==''&&isFinite(+x);
  const sp=top(V.filter(c=>c.m==='spread'&&num(c.line)).map(c=>c.side==='home'?+c.line:-c.line)),tot=top(V.filter(c=>c.m==='total'&&num(c.line)).map(c=>+c.line)),ml=s=>top(V.filter(c=>c.m==='ml'&&c.side===s&&num(c.price)).map(c=>+c.price));
  if(sp==null&&tot==null)return null;return{fav:sp==null?'':sp<0?H:sp>0?A:'',line:sp==null?null:Math.abs(sp),tot,mlA:ml('away'),mlH:ml('home')};}
let G3M_PD={};
function g3mPred(sp,game,d){const [a,h]=String(game||'').split('@');if(!a||!h)return null;const raw=g3mCalls(sp,game,d),sig0=raw.map(c=>c.v+c.sc).join(),key=sp+'|'+game+'|'+d,was=G3M_PD[key];
  let W=[];try{W=roGet(VOICES_KEY,[],30e3)||[];}catch(e){}
  if(was&&was.sig0===sig0&&(was.W===W||Date.now()-was.at<3e5)&&Date.now()-was.at<6e5)return was.pd;
  const nm=t=>{try{const n=typeof vxName==='function'?vxName(sp,t):'';return n||t;}catch(e){return t;}},CH=typeof CHARS!=='undefined'?CHARS:{},name=v=>{try{return charName(v);}catch(e){return v;}};
  const rev=g3mFlip(game),mk=m=>{try{return mkNorm(m);}catch(e){return m==='moneyline'?'ml':m;}},V=[];
  W.forEach(c=>{if(!c||c.sp!==sp||(c.game!==game&&c.game!==rev)||String(c.date).slice(0,10)!==d)return;const m=mk(c.market);if(m==='ml'||m==='spread'||m==='total')V.push({c,m,v:c.voice,side:c.game===game||m==='total'?c.side:c.side==='home'?'away':'home',line:c.line,price:c.price});});
  let kids={};try{(wombAll().kids||[]).forEach(K=>{if(K&&K.key)kids[K.key]={ca:wbCol(K.a),cb:wbCol(K.b)};});}catch(e){}
  const chars=raw.map(({v,sc})=>{const L=CH[v]||{};return{v,name:name(v),color:L.color||'#d8c690',chip:L.chip||'',...(kids[v]?{kid:kids[v]}:{}),sc,
      calls:V.filter(x=>x.v===v).sort((x,y)=>['ml','spread','total'].indexOf(x.m)-['ml','spread','total'].indexOf(y.m)).map(x=>({m:x.m,pick:(()=>{try{return charPickText(x.c);}catch(e){return x.c.pick||'';}})(),price:x.c.price!=null?+x.c.price:null,
        p:(()=>{try{return pubConf(x.c);}catch(e){return x.c.cf!=null?+x.c.cf:null;}})(),hit:x.c.hit==null?null:x.c.hit,...(typeof pbxLane==='function'?pbxLane(x.c,x.m):{}),
        /* its own words, read only when its chip is tapped; a character losing in that lane bets but isn't quoted (his Dec 24 rule) */
        get q(){try{if(typeof vxReadOk==='function'&&!vxReadOk(x.c))return'';const R=charRead(v,{...x.c,m:x.m,sd:x.c.side},x.c);return R?[R.take,...(R.story||[]).slice(0,1),...(R.proof||[]).slice(0,1)].filter(Boolean).join(' '):'';}catch(e){return'';}}}))};})
    .sort((x,y)=>(y.v==='Sim')-(x.v==='Sim')||String(x.name).localeCompare(String(y.name)));
  let base=null,props={};if(chars.length&&G3M_HOOP[sp]&&typeof pbxGame==='function'){try{base=pbxGame(sp,game,d);}catch(e){}if(base)try{props=pbxProps(sp,{away:{abbr:a},home:{abbr:h}});}catch(e){}}
  let g=null;try{g=(sportGames(sp)||[]).find(z=>z.away.abbr+'@'+z.home.abbr===game&&g3mDay(z)===d)||null;}catch(e){}
  const tm=(t,k)=>({ab:t,nick:(g&&g[k]&&g[k].name)||nm(t)});
  const pd={sp,key:(a+h+d).replace(/\W/g,''),a:tm(a,'away'),h:tm(h,'home'),t:g3mAt(g),state:g?g3mState(g):'',chars,base,props,ln:g3mLine(game,V),read:null,cast:name,sig:sig0+'|'+(base?1:0)+'|'+V.length,
    msg:chars.length?null:d<(typeof today==='function'?today():'')||(g&&g3mState(g)!=='pre')?{h:'No character called a final on this game',p:'The Live side has the whole game.'}:{h:'No character has called a final on this game yet',p:`Every character’s final${G3M_HOOP[sp]?' and its 3D box score':''} lands here once the machine runs this game’s picks.`}};
  G3M_PD[key]={pd,sig0,W,at:Date.now()};return pd;}

/* ESPN's id for a game the live scores haven't loaded yet (a later day's game): its league's scoreboard for that day, asked once a minute */
let G3M_ID={};
async function g3mId(sp,game,d){let id=null;try{id=gcEventId(sp,game,d);}catch(e){}if(id)return String(id);const url=typeof FBP_ESPN!=='undefined'&&FBP_ESPN[sp];if(!url)return'';
  const k=sp+'|'+d;let c=G3M_ID[k];if(!c||Date.now()-c.at>6e4){c=G3M_ID[k]={at:Date.now(),L:[]};try{const r=await fetch(url+'/scoreboard?dates='+d.replace(/-/g,'')+'&limit=300'+(sp==='ncaaf'?'&groups=80':sp==='ncaab'?'&groups=50':''));const j=await r.json();
      c.L=(j.events||[]).map(ev=>{const T={};((((ev.competitions||[])[0]||{}).competitors)||[]).forEach(x=>{T[x.homeAway]=(x.team||{}).abbreviation||'';});return{id:String(ev.id),g:T.away+'@'+T.home};});}catch(e){}}
  const n=x=>{try{return mgKey(sp,x);}catch(e){return x;}},w=n(game),r=n(g3mFlip(game)),hit=c.L.find(x=>n(x.g)===w||n(x.g)===r);return hit?hit.id:'';}

/* ── on every card ── the power strip opens every card in every sport, so the button rides under it; basketball's one-line rows and
   hockey's coming days have no strip, so they get their own */
if(typeof window!=='undefined'&&!window.__G3M_WIRED__){window.__G3M_WIRED__=1;
  if(typeof pwrStrip==='function'){const P0=pwrStrip;pwrStrip=function(sp,g){return P0(sp,g)+g3mBtn(sp,g);};}
  if(typeof bbRow==='function'){const R0=bbRow;bbRow=function(C,g){const h=R0(C,g),b=g3mBtn(C.sp,g,1),i=h.lastIndexOf('<div class="mono"');return b&&i>0?h.slice(0,i)+b+h.slice(i):h;};}
  if(typeof nhlUpcomingHtml==='function'&&typeof nhlCard==='function'){let up=0;const U0=nhlUpcomingHtml,C0=nhlCard;nhlCard=function(g,...r){return(up?g3mBtn('nhl',g):'')+C0(g,...r);};nhlUpcomingHtml=function(){up=1;try{return U0();}finally{up=0;}};}
  if(typeof document!=='undefined'){const s=document.createElement('style');s.id='g3m-css';s.textContent=`.g3m-r{margin:9px 0 8px}button.g3m.g3m{appearance:none;display:flex;align-items:center;justify-content:center;gap:9px;width:100%;box-sizing:border-box;min-height:44px;margin:0;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,199,44,.5);background:linear-gradient(180deg,#1a4a31,#0d2519);color:#f6dc86;font-weight:800;font-size:14px;line-height:1.1;cursor:pointer;text-transform:none;letter-spacing:0;touch-action:manipulation}
.g3m i{flex:none;font-style:normal;font-weight:900;font-size:12.5px;line-height:1;padding:4px 6px 3px;border-radius:5px;color:#1a1405;background:linear-gradient(160deg,#fbe9a6,#d9a937 60%,#b9862a);box-shadow:1.5px 1.5px 0 #6d4d12;transform:skewY(-3deg)}
button.g3m.g3m.live{background:linear-gradient(180deg,#b3261e,#7c140e);border-color:#ff8f80;color:#fff}button.g3m.g3m.sm{width:auto;flex:0 0 auto;min-height:40px;min-width:44px;padding:8px}.g3m:focus-visible{outline:2px solid #f6dc86;outline-offset:2px}
#gcIn:has(#gc3Host .g3-sw [data-v="box"][aria-pressed="true"]) #gcBody,#gcIn:has(#gc3Host .g3-sw [data-v="all"][aria-pressed="true"]) #gcBody{display:none}`;(document.head||document.documentElement).appendChild(s);}}
if(typeof module!=='undefined'&&module.exports)module.exports={g3mDay,g3mCalls,g3mBoxes,g3mBtn,g3mLine,g3mPred,g3mState,g3mOn};
