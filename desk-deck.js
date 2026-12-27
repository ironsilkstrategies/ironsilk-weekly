/* ═══════════════════════════════════════════════════════════════════════════
   v3.6 · Nov 30, Chris: "Build the Command Deck". THE MORNING COMMAND DECK.
   One screen for the 8 AM run, on every sport page (☀ Deck in the header, or ?deck=1):
     · ONE DROP ZONE. Every screenshot, paste or file, for any sport, in any order, filed for every
       sport at once. Root cause of the old wait: the line reader (shared.js intakeCanResolve) can only
       read a sport whose engine is on the page, and each page loads only its own engine, so NHL lines
       dropped on the NBA page sat in d4.intakepending until the NHL page was opened. The deck loads the
       other in-season sports' engines first (deckEnsureEngines), then files through the same reader
       (intakeText / intakeFile → intakeSave), then files whatever was still waiting (deckDrainPending).
     · ⚡ BetOnline lines: one pull, filed for every sport here (the pull itself filed only this page's).
     · ▶ Run every sport: the existing loadAllSports (sims, characters, Today's card for each board), every
       in-season sport, lined boards first (v3.5.58: a board with no lines yet still goes and pulls ESPN's).
     · A LANE PER IN-SEASON SPORT: lines · sims · characters · card, and its official count.
       No lines reads 0 and "no line, no pick".
     · THE OFFICIAL BOARD, all sports, tier first (SUPREME, STRONG, LEAN, CONFLICT): every official
       character call that has a price (isOfficial, the machine's own floors), labeled sport and game,
       both sides of a split flagged red. New characters show up on their own (CHARS comes from data).
     · 🎟 TICKET FORGE under the board (desk-forge.js, v3.6.1): Safe, Balanced and Swing tickets from it.
   Nothing on the sport pages is removed; the deck is an overlay over them.
   The pure parts (deckLinesToday, deckLaneFrom, deckBoardFrom) take plain data so Node can test them.
   ═══════════════════════════════════════════════════════════════════════════ */
const DECK_SPORTS=['nfl','ncaaf','mlb','nhl','nba','ncaab'];
const DECK_ENG={nfl:'football-engine',ncaaf:'football-engine',nhl:'nhl-engine',nba:'bball-engine',ncaab:'bball-engine'};
const DECK_STORE={mlb:'d4.bookshots',nfl:'d4.nflshots',ncaaf:'d4.ncaafshots',nhl:'d4.nhlshots',nba:'d4.nbashots',ncaab:'d4.ncaabshots'};
const DECK_LAB={mlb:'MLB',nfl:'NFL',ncaaf:'CFB',nhl:'NHL',nba:'NBA',ncaab:'CBB'};
const DECK_TIERS=['supreme','strong','lean','conflict'];
const DECK_TIER_LAB={supreme:'SUPREME',strong:'STRONG',lean:'LEAN',conflict:'CONFLICT'};
const DECK_RETURN='d4.deckreturn';
const deckEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const deckMk=m=>m==='moneyline'?'ml':m==='pl'||m==='rl'?'spread':m==='ou'||m==='totals'?'total':m;
const deckSgn=x=>x==null||!isFinite(+x)?'':(+x>0?'+':'')+(+x);

/* ── pure: what each sport has today ── */
/* distinct games with a priced line under day d, in any line store shape {day:[{game,price}]} */
function deckLinesToday(store,d){const rows=(store&&store[d])||[];const g=new Set();
  rows.forEach(r=>{if(r&&r.game&&r.price!=null&&!r.player)g.add(r.game);});return g.size;}
/* one sport's lane. V = the character call ledger, TC = Today's card, lines = deckLinesToday, board = deckBoardFrom rows */
function deckLaneFrom(o){const {sp,d}=o;const V=o.V||[],meta=o.meta||new Set();
  const mine=V.filter(c=>c&&c.sp===sp&&String(c.date||'').slice(0,10)===d);
  const simG=new Set(mine.filter(c=>c.voice==='Sim').map(c=>c.game)).size;
  const chars=new Set(mine.filter(c=>c.voice!=='Sim'&&!meta.has(c.voice)&&(!o.isChar||o.isChar(c.voice))).map(c=>c.voice)).size;
  const TC=o.TC||{};const B=TC.d===d&&TC.by&&TC.by[sp];const card=B?(B.picks||[]).length:null;
  const cardG=B?(typeof B.games==='number'?B.games:Array.isArray(B.games)?B.games.length:0):0;
  const sims=simG||(B?cardG:0);
  const rows=(o.board||[]).filter(r=>r.sp===sp);const official=rows.filter(r=>r.tier!=='conflict').length;const conflicts=rows.filter(r=>r.tier==='conflict').length;
  const lines=o.lines||0,running=!!o.running,pending=o.pending||0;
  const st=(n,done)=>running&&!done?'run':n>0||done?'ok':'empty';
  return{sp,lines,sims,chars,card,official,conflicts,pending,running,noLine:!lines,
    steps:[{k:'lines',lab:'lines',n:lines,state:lines?'ok':'empty'},{k:'sims',lab:'sims',n:sims,state:st(sims)},
      {k:'chars',lab:'characters',n:chars,state:st(chars)},{k:'card',lab:'card',n:card||0,state:st(card||0,B&&card!=null)}]};}
/* the all-sports official board: official, priced character calls on day d, one row per sport|game|market|side */
function deckBoardFrom(o){const d=o.d,V=o.V||[],meta=o.meta||new Set(),isOff=o.isOfficial||(()=>false),cfOf=o.confOf||(c=>c&&c.cf);
  const isChar=o.isChar||(()=>true);const G=new Map();
  V.forEach(c=>{if(!c||String(c.date||'').slice(0,10)!==d||!c.sp||!c.game||meta.has(c.voice)||!isChar(c.voice))return;
    if(c.price==null||c.price==='')return;   /* no line, no pick */
    let ok=false;try{ok=!!isOff(c);}catch(e){}if(!ok)return;
    const mk=deckMk(c.market);const k=c.sp+'|'+c.game+'|'+mk+'|'+c.side;const cf=+cfOf(c)||0;let g=G.get(k);
    if(!g){g={k,sp:c.sp,game:c.game,mk,side:c.side,cf:0,who:[],best:c};G.set(k,g);}
    if(!g.who.includes(c.voice))g.who.push(c.voice);if(cf>g.cf){g.cf=cf;g.best=c;}});
  const sides=new Map();G.forEach(g=>{const k=g.sp+'|'+g.game+'|'+g.mk;(sides.get(k)||sides.set(k,new Set()).get(k)).add(String(g.side));});
  const TC=o.TC||{};const tierOf=g=>{if(sides.get(g.sp+'|'+g.game+'|'+g.mk).size>1)return'conflict';
    const B=TC.d===d&&TC.by&&TC.by[g.sp];const p=B&&(B.picks||[]).find(x=>x.game===g.game&&deckMk(x.m||x.market)===g.mk&&String(x.sd||x.side)===String(g.side));
    const col=String(p&&p.color||'').trim();return col==='supreme'?'supreme':col==='strong'?'strong':'lean';};
  const out=[...G.values()].map(g=>{const b=g.best;const tier=tierOf(g);
    return{sp:g.sp,game:g.game,mk:g.mk,side:g.side,tier,cf:g.cf,who:g.who,price:b.price,line:b.line!=null?b.line:null,pick:deckPickText(g.mk,g.side,b)};});
  out.sort((a,b)=>DECK_TIERS.indexOf(a.tier)-DECK_TIERS.indexOf(b.tier)||(a.tier==='conflict'?(a.sp+a.game).localeCompare(b.sp+b.game):0)||b.cf-a.cf);
  return out;}
function deckPickText(mk,side,c){if(c&&c.pick)return String(c.pick);const s=String(side||'');
  if(mk==='total')return(/^o/i.test(s)?'Over ':'Under ')+(c&&c.line!=null?c.line:'');
  if(mk==='spread')return s+' '+deckSgn(c&&c.line);return s+' ML';}
/* the floor this sport stands at today (the machine's own rule: 70, then 65 if none hit 70; before Nov 30 a third step to 60) */
function deckFloorFor(sp,d){try{if(typeof conf62From==='function'&&String(d||'')>=conf62From())return 62;   /* v3.5.48 · Chris's 62 from Dec 1 */
  if(typeof confHas70!=='function')return null;if(confHas70().has(sp+'|'+d))return 70;
    if(typeof CONF_7065_FROM!=='undefined'&&d>=CONF_7065_FROM)return 65;
    if(typeof confHas65==='function'&&confHas65().has(sp+'|'+d))return 65;return typeof CONF_FALLBACK2_FROM!=='undefined'&&d>=CONF_FALLBACK2_FROM?60:65;}catch(e){return null;}}

/* ── the sports this deck runs, and the engines they need ── */
function deckSports(){try{const L=typeof liveSports==='function'?liveSports():DECK_SPORTS;return L.length?L:DECK_SPORTS.filter(sp=>typeof sportOn!=='function'||sportOn(sp));}catch(e){return DECK_SPORTS;}}
const DECK_HAVE={'football-engine':()=>typeof parseNFLSlateText==='function','nhl-engine':()=>typeof parseNHLSlateText==='function','bball-engine':()=>typeof parseNBASlateText==='function'};
const DECK_LOADING={};
function deckEngineSrc(eng){try{const tpl=document.getElementById('d4s');const s=tpl&&(tpl.content||tpl).querySelector('script[src*="shared.js"]');const src=s&&s.getAttribute('src');
    if(src)return src.replace(/shared\.js/,eng+'.js');}catch(e){}return'min/'+eng+'.js';}
function deckLoadEngine(eng){if(DECK_HAVE[eng]&&DECK_HAVE[eng]())return Promise.resolve(true);if(DECK_LOADING[eng])return DECK_LOADING[eng];
  return DECK_LOADING[eng]=new Promise(res=>{try{const s=document.createElement('script');
      /* the test harness hands the engine's code in (its pages run inline, with no network) */
      const inl=typeof window!=='undefined'&&typeof window.__DECK_INLINE==='function'?window.__DECK_INLINE(eng):null;
      if(inl){s.text=inl;document.body.appendChild(s);res(DECK_HAVE[eng]());return;}
      s.src=deckEngineSrc(eng);s.async=false;s.onload=()=>res(DECK_HAVE[eng]());s.onerror=()=>{delete DECK_LOADING[eng];res(false);};document.body.appendChild(s);
      setTimeout(()=>res(DECK_HAVE[eng]()),20000);}catch(e){console.warn('deck engine',eng,e);res(false);}});}
/* every in-season sport's engine on this page, so the reader can read all of them */
async function deckEnsureEngines(sports){const need=[...new Set((sports||deckSports()).map(sp=>DECK_ENG[sp]).filter(Boolean))];
  const got={};for(const e of need)got[e]=await deckLoadEngine(e);return got;}

/* ── filing ── */
const DECK={busy:false,last:null,timer:null,files:[]};
function deckSportsIn(r){return Object.keys(r||{}).filter(sp=>{const b=r[sp];return b&&(b.picks.length||(b.props||[]).length||b.trends.length||b.consensus.length||b.preds.length||(b.xpicks||[]).length||b.raw.length);});}
/* file every sport's waiting lines that can now be read here (same as intakeReplay, every sport) */
function deckDrainPending(){const p=get('d4.intakepending',{})||{};const acc={};const done=[];
  Object.keys(p).forEach(sp=>{if(!p[sp]||!p[sp].length||!intakeCanResolve(sp))return;
    const fresh=p[sp].filter(x=>!x.ts||Date.now()-x.ts<36*3600e3);fresh.forEach(x=>intakeMerge(acc,intakeParseGrammar(x.t,sp)));delete p[sp];done.push(sp);});
  if(!done.length)return{done,acc:{}};set('d4.intakepending',p);
  /* anything still unreadable goes back on the queue by itself (intakeSave re-queues raw lines) */
  if(intakeCount(acc))deckSave(acc,'pending');return{done,acc};}
/* intakeSave, without touching the page's own paste box */
function deckSave(r,src){const ta=document.getElementById('intakePaste');const keep=ta?ta.value:null;const keepR=INTAKE.result,keepS=INTAKE.source;
  INTAKE.result=r;INTAKE.source=src||'upload';try{intakeSave();}finally{INTAKE.result=keepR;INTAKE.source=keepS;if(ta&&keep!=null)ta.value=keep;}}
/* the receipt: what landed where */
function deckReceipt(r){return Object.keys(r||{}).map(sp=>{const b=r[sp];const games=new Set((b.picks||[]).map(p=>p.game)).size;
  return{sp,lines:b.picks.length,games,props:(b.props||[]).length,intel:b.trends.length+b.consensus.length+b.preds.length+(b.xpicks||[]).length,waiting:b.raw.length,unread:(b.unread||[]).length};}).filter(x=>x.lines||x.props||x.intel||x.waiting||x.unread);}
async function deckFile(jobs){if(DECK.busy)return null;DECK.busy=true;deckSay('Reading…','run');
  const acc={};const errs=[];const out=[];try{await deckEnsureEngines();
    for(const j of jobs){const nm=j.label||(j.file?(j.file.name||'screenshot'):'paste');try{deckSay('Reading '+(j.label||(j.file?j.file.name||'a screenshot':'the paste'))+'…','run');
        const res=j.file?await intakeFile(j.file,null):await intakeText(j.text,null,'auto','');if(res&&res.r)intakeMerge(acc,res.r);out.push({name:nm,ok:true});}
      catch(e){const m=String(e&&e.message||e);errs.push(nm+': '+m);out.push({name:nm,ok:false,err:m});}}
    const rc=deckReceipt(acc),tix=typeof intakeTix==='function'?intakeTix(acc):[],tkOk=tix.some(x=>x.ok);if(intakeCount(acc))deckSave(acc,'upload');const dr=deckDrainPending();
    DECK.last={ts:Date.now(),rc,drained:dr.done,errs,out,tix};deckSay(tix.some(x=>!x.ok)?'A ticket was NOT saved. See below.':tkOk&&!rc.length?'Ticket saved.':rc.length||dr.done.length?'Filed.':errs.length?'Nothing filed.':'Nothing recognized in that.',tix.some(x=>!x.ok)?'bad':tkOk||rc.length||dr.done.length?'ok':'bad');
    try{if(typeof todaySnapshot==='function')todaySnapshot(true);}catch(e){}return DECK.last;}
  finally{DECK.busy=false;deckRender();}}
/* ⚡ one pull, every sport filed here */
function deckBolFileAll(){const C=get(BOL_CACHE,null);const F=get(BOL_FILED,{})||{};const out=[];if(!C)return out;
  Object.keys(BOL_HDR).forEach(sp=>{const E=C[sp];if(!bolFresh(E)||F[sp]===E.ts||!intakeCanResolve(sp))return;
    const {picks,miss}=bolPicks(sp,E);bolHalves(sp,E);F['h.'+sp]=E.ts+'|'+today();   /* v3.5.128 · the same reader every page uses */
    F[sp]=E.ts;if(picks.length||miss.length){if(picks.length)saveBookOdds(picks,null,sp);out.push({sp,lines:picks.length,games:new Set(picks.map(p=>p.game)).size,miss});}});
  set(BOL_FILED,F);return out;}
async function deckBol(){if(DECK.busy)return;DECK.busy=true;deckSay(`Pulling ${papiKey()?'your book\'s':'BetOnline'} lines for every sport…`,'run');let R=null;
  try{await deckEnsureEngines();R=await bolPull({why:'deck'});
    if(R&&typeof R.err==='string'){deckSay(R.err,'bad');return;}if(R&&R.busy){deckSay('A pull is already running.','run');return;}
    const here=R&&R.here&&(R.here.n||(R.here.miss||[]).length)?[{sp:R.here.sp,lines:R.here.n,games:R.here.games||0,miss:R.here.miss}]:[];const rest=deckBolFileAll();const all=here.concat(rest);
    const errs=Object.entries((R&&R.err)||{}).map(([sp,e])=>DECK_LAB[sp]+': '+e).concat(all.filter(x=>(x.miss||[]).length).map(x=>DECK_LAB[x.sp]+": couldn't match "+x.miss.slice(0,3).join(', ')+(x.miss.length>3?` and ${x.miss.length-3} more`:'')),(R&&R.note)||[]);const got=all.filter(x=>x.lines),bk=R&&R.via&&Object.values(R.via).includes('papi')?bolFrom(get(BOL_CACHE,null),Object.keys(R.via).find(k=>R.via[k]==='papi')):'BetOnline';
    DECK.last={ts:Date.now(),rc:got.map(x=>({sp:x.sp,lines:x.lines,games:x.games,props:0,intel:0,waiting:0,unread:0})),drained:[],errs,bol:true};
    deckSay(got.length?`${bk} lines filed.${R&&R.fr&&R.fr.left!=null?` ${R.fr.left} of ${R.fr.limit} free pulls left this month.`:''}`:`No ${bk} lines came back for today.`,got.length?'ok':'bad');
    try{if(typeof todaySnapshot==='function')todaySnapshot(true);}catch(e){}}
  catch(e){deckSay('BetOnline pull failed: '+(e&&e.message||e),'bad');}finally{DECK.busy=false;deckRender();}}
/* ▶ every sport with lines runs its board (sims, characters, Today's card) */
/* v3.5.58 · Dec 6, Chris: "when I click run all sports it only did two". Root cause: Run every sport queued only the sports that
   already had lines stored on this phone (deckLinesToday > 0). NHL, CBB and CFB fill their own lines from ESPN when their board
   opens (nhlStoreEspnLines, bbStoreEspnLines, fbIngestEspnOdds), so a board nobody had opened yet today read "no lines" and was
   never sent, which kept it at "no lines". Now every in-season sport goes: the ones with lines first, then the rest, which pull
   ESPN's lines when the relay opens them. A board that still has no lines after that makes no picks (no line, no pick). */
function deckRunOrder(sports,linesOf){const n=sp=>{try{return+linesOf(sp)||0;}catch(e){return 0;}};
  const lined=sports.filter(sp=>n(sp)>0),rest=sports.filter(sp=>!(n(sp)>0));return{want:lined.concat(rest),lined,rest};}
function deckRunAll(){const here=window.__PAGE_SPORT__;const sports=deckSports();
  if(!sports.length){deckSay('No sport is in season and shown.','bad');return;}
  const R=deckRunOrder(sports,sp=>deckLinesToday(get(DECK_STORE[sp],{}),today()));const want=R.want;
  try{set(DECK_RETURN,Date.now());}catch(e){}
  try{if(here&&want.includes(here)&&typeof todaySnapshot==='function')todaySnapshot(true);}catch(e){}
  if(typeof loadAllSports==='function'){deckSay('Running '+want.map(sp=>DECK_LAB[sp]).join(' · ')+'…'+(R.rest.length?' '+R.rest.map(sp=>DECK_LAB[sp]).join(', ')+' pick'+(R.rest.length===1?'s':'')+' up ESPN lines when the board opens.':''),'run');
    loadAllSports({sports:want,force:true}).then(()=>deckRender()).catch(()=>{});}
  deckRender();}

/* ── reading the machine for the screen ── */
function deckRelay(){try{const R=get(typeof EVAL_CHAIN_KEY!=='undefined'?EVAL_CHAIN_KEY:'d4.evalchain',null);return R&&R.d===today()&&R.todo&&R.todo.length?R.todo:[];}catch(e){return[];}}
function deckData(){const d=today();const V=(typeof roGet==='function'?roGet(VOICES_KEY,[],5e3):get('d4.voices',[]))||[];const TC=(typeof TC_KEY!=='undefined'?get(TC_KEY,{}):get('d4.todaycard',{}))||{};
  const meta=typeof META_VOICES!=='undefined'?META_VOICES:new Set();const isChar=v=>typeof CHARS==='undefined'||!!CHARS[v];
  const board=deckBoardFrom({d,V,TC,meta,isChar,isOfficial:typeof isOfficial==='function'?isOfficial:null,confOf:typeof confOf==='function'?confOf:null});
  const pend=get('d4.intakepending',{})||{};const relay=deckRelay();
  const lanes=deckSports().map(sp=>deckLaneFrom({sp,d,V,TC,meta,isChar,board,lines:deckLinesToday(get(DECK_STORE[sp],{})||{},d),pending:(pend[sp]||[]).length,running:relay.includes(sp)}));
  return{d,board,lanes};}
function deckTeam(sp,ab){let n=null;try{n=typeof teamFull==='function'?teamFull(sp,ab):null;}catch(e){}if(!n)return ab;const w=String(n).trim().split(/\s+/);
  return sp==='ncaaf'||sp==='ncaab'?n:w.length>1&&!/^(Red|White|Blue|Golden|Maple|Trail)$/i.test(w[w.length-2])?w[w.length-1]:n;}
function deckGame(sp,game){const[a,h]=String(game||'').split('@');return a&&h?deckTeam(sp,a)+' at '+deckTeam(sp,h):String(game||'');}

/* ── the screen ── */
function deckCss(){if(document.getElementById('deckCss'))return;const s=document.createElement('style');s.id='deckCss';s.textContent=`
#deckLayer{position:fixed;inset:0;z-index:9000;overflow-y:auto;-webkit-overflow-scrolling:touch;color:#e6edf3;
  background:radial-gradient(120% 60% at 50% 0%,#1a1406 0%,#0B0F14 55%) fixed,#0B0F14;font-family:Inter,system-ui,sans-serif}
#deckLayer *{box-sizing:border-box}
#deckLayer .dk{max-width:640px;margin:0 auto;padding:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px))) 16px 60px}
#deckLayer .dkTop{display:flex;align-items:center;gap:10px;margin-bottom:14px;min-height:44px;padding-right:54px}
#deckLayer .dkTitle{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:30px;letter-spacing:.02em;text-transform:uppercase;line-height:1;flex:1}
#deckLayer .dkTitle span{background:linear-gradient(180deg,#FFF2BD,#F2D067 55%,#C9962A);-webkit-background-clip:text;background-clip:text;color:transparent}
#deckLayer .dkClock{font-family:'IBM Plex Mono',monospace;font-size:12px;color:#9aa7b4;text-align:right;line-height:1.3}
#deckLayer .dkDrop{position:relative;overflow:hidden;border:1.5px dashed #F2D067;border-radius:16px;padding:14px;background:rgba(242,208,103,.04)}
#deckLayer .dkDrop.over{background:rgba(242,208,103,.12)}
#deckLayer .dkDrop:before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,242,189,.10) 50%,transparent 70%);transform:translateX(-100%);animation:dkSweep 4.5s ease-in-out infinite;pointer-events:none}
@keyframes dkSweep{0%,40%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
#deckLayer .dkHint{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.08em;color:#F2D067;text-transform:uppercase;margin-bottom:8px}
#deckLayer textarea{width:100%;min-height:64px;background:rgba(0,0,0,.35);color:#e6edf3;border:1px solid #2a323c;border-radius:10px;padding:10px;font:13px 'IBM Plex Mono',monospace;resize:vertical}
#deckLayer .dkBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#deckLayer .dkB{border:0;border-radius:11px;padding:11px 14px;font:800 14px Inter,sans-serif;cursor:pointer;color:#e6edf3;background:#161d26;border:1px solid #2a323c}
#deckLayer .dkB.gold{background:linear-gradient(180deg,#FFC93C,#F0A01E);color:#1a1205;border:0}
#deckLayer .dkB:disabled{opacity:.5}
#deckLayer .dkSay{margin-top:10px;font-family:'IBM Plex Mono',monospace;font-size:12px;color:#9aa7b4;min-height:16px}
#deckLayer .dkSay.ok{color:#2FA36B}#deckLayer .dkSay.bad{color:#ff8a7a}#deckLayer .dkSay.run{color:#F2D067}
#deckLayer .dkRc{margin-top:8px;font-size:13px;line-height:1.5}
#deckLayer .dkRc b{color:#FFF2BD}
#deckLayer .dkH{display:flex;align-items:center;gap:10px;margin:22px 0 10px;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#F2D067}
#deckLayer .dkH:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,rgba(242,208,103,.5),transparent)}
#deckLayer .dkLane{display:grid;grid-template-columns:54px 1fr 64px;gap:10px;align-items:center;padding:10px 12px;border:1px solid #1f2731;border-radius:12px;background:rgba(255,255,255,.02);margin-bottom:8px}
#deckLayer .dkSp{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:17px;letter-spacing:.03em}
#deckLayer .dkSteps{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#deckLayer .dkStep i{display:block;height:5px;border-radius:3px;background:#222a33}
#deckLayer .dkStep.ok i{background:linear-gradient(90deg,#2FA36B,#45c487)}
#deckLayer .dkStep.run i{background:linear-gradient(90deg,#F2D067,#FFF2BD,#F2D067);background-size:200% 100%;animation:dkRun 1.2s linear infinite}
@keyframes dkRun{0%{background-position:0 0}100%{background-position:-200% 0}}
#deckLayer .dkStep span{display:block;margin-top:4px;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#7d8a97;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#deckLayer .dkStep.ok span{color:#b9c6d2}
#deckLayer .dkNote{grid-column:2/4;font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:#7d8a97;margin-top:-4px}
#deckLayer .dkNote.warn{color:#ffb38a}
#deckLayer .dkCount{text-align:right;line-height:1}
#deckLayer .dkCount b{display:block;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:26px}
#deckLayer .dkCount small{font-family:'IBM Plex Mono',monospace;font-size:9px;letter-spacing:.1em;color:#7d8a97}
#deckLayer .dkRow{display:grid;grid-template-columns:84px 1fr auto;gap:10px;align-items:center;padding:11px 12px;border:1px solid #1f2731;border-radius:12px;margin-bottom:8px;background:rgba(255,255,255,.02)}
#deckLayer .dkRow.conflict{border-color:#ff8a7a;background:rgba(255,90,70,.07)}
#deckLayer .dkTier{font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:10px;letter-spacing:.08em;text-align:center;padding:5px 4px;border-radius:7px;color:#1a1205}
#deckLayer .dkTier.supreme{background:linear-gradient(180deg,#FFE58A,#E0A82E)}
#deckLayer .dkTier.strong{background:#7fd1a8}
#deckLayer .dkTier.lean{background:#2a323c;color:#c9d4de}
#deckLayer .dkTier.conflict{background:#ff8a7a}
#deckLayer .dkPick{font-weight:800;font-size:15px}
#deckLayer .dkSub{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#8e9baa;margin-top:3px}
#deckLayer .dkWho{font-size:11px;color:#7d8a97;margin-top:2px}
#deckLayer .dkPct{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px;color:#FFF2BD}
#deckLayer .dkRow.conflict .dkPct{color:#ff8a7a}
#deckLayer .dkEmpty{padding:14px;border:1px dashed #2a323c;border-radius:12px;color:#8e9baa;font-size:13px}
#deckLayer .dkFloor{font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:#7d8a97;margin-top:6px}
.deckTabBtn{background:linear-gradient(180deg,#FFC93C,#F0A01E)!important;color:#1a1205!important;font-weight:800!important}
@media (prefers-reduced-motion:reduce){#deckLayer .dkDrop:before,#deckLayer .dkStep.run i{animation:none}}`;document.head.appendChild(s);}
function deckSay(t,cls){DECK.say={t,cls};const el=document.querySelector('#deckLayer .dkSay');if(el){el.textContent=t;el.className='dkSay '+(cls||'');}}
function deckLaneHtml(L){const steps=L.steps.map(s=>`<div class="dkStep ${s.state}"><i></i><span>${s.n?s.n+' ':''}${s.lab}</span></div>`).join('');
  const lab=L.running?'RUNNING':L.official?'OFFICIAL':L.noLine?'NO LINE':'WAITING';
  const notes=[];if(L.noLine)notes.push('no lines yet · no line, no pick');if(L.pending)notes.push(L.pending+' waiting to file');if(L.conflicts)notes.push(L.conflicts+' split call'+(L.conflicts>1?'s':''));
  return`<div class="dkLane" data-sp="${L.sp}"><div class="dkSp">${DECK_LAB[L.sp]}</div><div class="dkSteps">${steps}</div><div class="dkCount"><b>${L.official}</b><small>${lab}</small></div>${notes.length?`<div class="dkNote${L.noLine||L.pending?' warn':''}">${deckEsc(notes.join(' · '))}</div>`:''}</div>`;}
function deckRowHtml(r){const price=r.price!=null?' '+deckSgn(r.price):'';
  return`<div class="dkRow ${r.tier}" data-sp="${r.sp}"><div class="dkTier ${r.tier}">${DECK_TIER_LAB[r.tier]}</div><div><div class="dkPick">${deckEsc(r.pick)}${deckEsc(price)}</div>
    <div class="dkSub">${DECK_LAB[r.sp]} · ${deckEsc(deckGame(r.sp,r.game))}${(()=>{try{const w=typeof gameWhen==='function'?gameWhen(r.sp,r.game,r.start||null):'';return w?' · '+deckEsc(w):'';}catch(e){return'';}})()}${r.mk==='total'?' · total':''}</div><div class="dkWho">${deckEsc(r.who.join(', '))}</div></div><div class="dkPct">${Math.round(r.cf*100)}%</div></div>`;}
function deckReceiptHtml(){const L=DECK.last;if(!L)return'';const parts=L.rc.map(x=>{const bits=[];if(x.lines)bits.push(`<b>${x.games}</b> game${x.games===1?'':'s'} (${x.lines} lines)`);if(x.props)bits.push(x.props+' props');if(x.intel)bits.push(x.intel+' trends/preds');
    if(x.waiting)bits.push(x.waiting+' still waiting');if(x.unread)bits.push(x.unread+' unread');return`${DECK_LAB[x.sp]}: ${bits.join(', ')}`;});
  if(L.drained.length)parts.push('Filed what was waiting for '+L.drained.map(sp=>DECK_LAB[sp]).join(', '));
  L.errs.forEach(e=>parts.push(`<span style="color:#ff8a7a">${deckEsc(e)}</span>`));const tk=(L.tix||[]).length?ticketReceiptHtml(L.tix):'';return parts.length||tk?`<div class="dkRc">${tk}${parts.join('<br>')}</div>`:'';}
function deckRender(){const box=document.getElementById('deckLayer');if(!box)return;let D;try{D=deckData();}catch(e){console.warn('deck data',e);D={d:today(),board:[],lanes:[]};}
  const now=new Date();const clock=now.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'<br>'+now.toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'});
  const floors=D.lanes.map(L=>{const f=deckFloorFor(L.sp,D.d);return f?DECK_LAB[L.sp]+' '+f+'%':null;}).filter(Boolean);
  const keepTa=box.querySelector('textarea');const taVal=keepTa?keepTa.value:'';
  const html=`<div class="dk"><div class="edge-bar"><button type="button" class="edge-x dkX" aria-label="Close the deck" onclick="deckClose()">✕</button></div><div class="dkTop"><div class="dkTitle">Morning <span>Run</span></div><div class="dkClock">\u0000CLOCK\u0000</div></div>
  <div class="dkDrop" id="deckDrop"><div class="dkHint">Drop every sport here · shots, pastes, files</div>
    <textarea id="deckPaste" placeholder="Paste lines for any sport, in any order. NHL, NBA, CFB, all at once."></textarea>
    <input type="file" id="deckFiles" accept="image/*,application/pdf,.txt,.csv,.docx" multiple hidden onchange="deckPick(this)">
    <div class="dkBtns"><button class="dkB gold" onclick="deckPasteShots()"${DECK.busy?' disabled':''}>📋 Paste shots</button><button class="dkB" onclick="document.getElementById('deckFiles').click()"${DECK.busy?' disabled':''}>📁 Files</button>
      <button class="dkB" onclick="deckBol()"${DECK.busy?' disabled':''}>⚡ BetOnline lines</button><button class="dkB" onclick="deckFileText()"${DECK.busy?' disabled':''}>File it</button></div>
    <div class="dkSay ${DECK.say?DECK.say.cls||'':''}">${deckEsc(DECK.say?DECK.say.t:'')}</div>${deckReceiptHtml()}${typeof snapSection==='function'?snapSection():''}</div>
  <div class="dkBtns"><button class="dkB gold" onclick="deckRunAll()">▶ Run every sport</button><button class="dkB" onclick="deckClose();if(typeof masterEvalAll==='function')masterEvalAll()">Evaluate all</button>${typeof forgeSection==='function'?'<button class="dkB" onclick="forgeJump()">🎟 Forge</button>':''}${typeof sweatOpen==='function'?'<button class="dkB" onclick="sweatOpen()" title="Every open ticket, live, with the hedge check up front">📡 Sweat</button>':''}${typeof obsOpen==='function'?'<button class="dkB" onclick="obsOpen()" title="Every engine behind the picks: did it run, is it helping">🔭 Observatory</button>':''}<button class="dkB" onclick="deckStudio()" title="Teleprompter and 9:16 reel overlay from the day's picks">🎬 Studio</button><button class="dkB" onclick="deckKit()" title="Story, feed post and Telegram square from the day's card, sealed picks kept sealed">📸 Social Kit</button></div>
  <div class="lasStatus dkSay"></div>
  <div class="dkH">Sports · today</div>${D.lanes.map(deckLaneHtml).join('')||'<div class="dkEmpty">No sport is in season and shown.</div>'}
  <div class="dkH">Official board · ${D.board.filter(r=>r.tier!=='conflict').length}</div>
  ${D.board.length?D.board.map(deckRowHtml).join(''):'<div class="dkEmpty">No official calls yet. Lines first, then ▶ Run every sport.</div>'}
  ${floors.length?`<div class="dkFloor">Floor today: ${deckEsc(floors.join(' · '))}</div>`:''}
  ${typeof forgeSection==='function'?forgeSection(D):''}</div>`;
  /* v3.5.52 · Dec 4, Chris: "when I try to use command deck it gets glitchy". The deck rebuilt itself from scratch every 5 seconds:
     a tap landing mid-rebuild hit a button that no longer existed, the scroll jumped, the status line went blank and the gold sweep
     restarted. Now nothing is rebuilt when nothing changed (only the clock ticks), and the scroll stays where it was when it is. */
  const lst=box.querySelector('.lasStatus');const lstH=lst?lst.innerHTML:'';
  if(box.__dkHtml===html&&box.querySelector('.dk')){const c=box.querySelector('.dkClock');if(c&&c.innerHTML!==clock)c.innerHTML=clock;return;}
  const top=box.scrollTop;box.__dkHtml=html;box.innerHTML=html.replace('\u0000CLOCK\u0000',clock);box.scrollTop=top;
  const l2=box.querySelector('.lasStatus');if(l2&&lstH)l2.innerHTML=lstH;
  const ta=box.querySelector('textarea');if(ta&&taVal)ta.value=taVal;deckWire();}
/* the timer's refresh waits while a finger is on the deck, it's scrolling, or a box inside it is being typed in */
function deckIdle(box){if(!box)return false;if(Date.now()-(DECK.touch||0)<12e3)return false;const a=document.activeElement;
  return!(a&&box.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));}
function deckWire(){const z=document.getElementById('deckDrop');if(!z||z.__wired)return;z.__wired=1;
  z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('over');});z.addEventListener('dragleave',()=>z.classList.remove('over'));
  z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('over');const fs=[...((e.dataTransfer&&e.dataTransfer.files)||[])];const t=e.dataTransfer&&e.dataTransfer.getData&&e.dataTransfer.getData('text');
    const jobs=fs.map(file=>({file}));if(!fs.length&&t&&t.trim())jobs.push({text:t});if(jobs.length)deckFile(jobs);});}
function deckFileText(){const ta=document.getElementById('deckPaste');const t=ta&&ta.value||'';if(!t.trim()){deckSay('Paste some lines first, or tap 📋 Paste shots.','bad');return;}
  return deckFile([{text:t}]).then(r=>{const t2=document.getElementById('deckPaste');if(t2&&r&&(r.rc.length||r.drained.length||(r.tix||[]).length)&&!(r.tix||[]).some(x=>!x.ok))t2.value='';return r;});}
function deckPick(inp){const fs=[...(inp.files||[])];inp.value='';if(fs.length)return deckFile(fs.map(file=>({file})));}
/* 📋 whatever is on the clipboard: screenshots and text */
async function deckPasteShots(){const jobs=[];try{if(navigator.clipboard&&navigator.clipboard.read){const items=await navigator.clipboard.read();
      for(const it of items){const img=it.types.find(t=>/^image\//.test(t));if(img){const b=await it.getType(img);jobs.push({file:new File([b],'pasted-shot.'+(img.split('/')[1]||'png'),{type:img})});}
        else if(it.types.includes('text/plain')){const t=await(await it.getType('text/plain')).text();if(t.trim())jobs.push({text:t});}}}
    else if(navigator.clipboard&&navigator.clipboard.readText){const t=await navigator.clipboard.readText();if(t&&t.trim())jobs.push({text:t});}}
  catch(e){deckSay('Your phone kept the clipboard closed. Long-press the box and Paste, or tap 📁 Files.','bad');return;}
  if(!jobs.length){deckSay('Nothing on the clipboard. Copy a screenshot or the lines first.','bad');return;}return deckFile(jobs);}
function deckOnPaste(e){if(!document.getElementById('deckLayer'))return;const fs=[...((e.clipboardData&&e.clipboardData.files)||[])];if(!fs.length)return;e.preventDefault();deckFile(fs.map(file=>({file})));}
function deckOpen(){if(typeof document==='undefined')return;deckCss();let box=document.getElementById('deckLayer');
  if(!box){box=document.createElement('div');box.id='deckLayer';box.setAttribute('role','dialog');box.setAttribute('aria-label','Morning Command Deck');document.body.appendChild(box);}
  if(!box.__dkTouch){box.__dkTouch=1;const t=()=>{DECK.touch=Date.now();};['pointerdown','touchstart','scroll','wheel','keydown','input'].forEach(ev=>box.addEventListener(ev,t,{passive:true,capture:true}));}
  box.__dkHtml='';deckRender();document.addEventListener('paste',deckOnPaste);clearInterval(DECK.timer);DECK.timer=setInterval(()=>{if(!DECK.busy&&document.visibilityState!=='hidden'&&deckIdle(document.getElementById('deckLayer')))deckRender();},10000);
  /* the other sports' engines start loading now, so the first drop doesn't wait on them */
  deckEnsureEngines().then(()=>{try{const dr=deckDrainPending();if(dr.done.length){DECK.last={ts:Date.now(),rc:deckReceipt(dr.acc),drained:dr.done,errs:[]};deckRender();}}catch(e){console.warn('deck drain',e);}});
  try{if(history.replaceState&&!/[?&]deck=1/.test(location.search))history.replaceState(null,'',location.pathname+(location.search?location.search+'&':'?')+'deck=1'+location.hash);}catch(e){}}
function deckClose(){const box=document.getElementById('deckLayer');if(box)box.remove();clearInterval(DECK.timer);DECK.timer=null;document.removeEventListener('paste',deckOnPaste);
  try{if(history.replaceState)history.replaceState(null,'',location.pathname+location.search.replace(/([?&])deck=1(&|$)/,(m,a,b)=>b?a:'').replace(/\?$/,'')+location.hash);}catch(e){}}
/* the ☀ Deck tab in every sport page's header; opens itself for ?deck=1 or after a Run-every-sport relay comes back */
function deckBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&]bg=1/.test(location.search||''))return;
  try{const nav=document.querySelector('header nav');if(nav&&!nav.querySelector('.deckTabBtn')){const b=document.createElement('button');b.className='deckTabBtn';b.type='button';b.textContent='☀ Deck';b.onclick=()=>deckOpen();nav.insertBefore(b,nav.firstChild);}}catch(e){}
  let back=false;try{const t=+get(DECK_RETURN,0)||0;back=/[?&]loaddone=1/.test(location.search||'')&&Date.now()-t<30*60e3;if(back)set(DECK_RETURN,0);}catch(e){}
  if(/[?&]deck=1/.test(location.search||'')||location.hash==='#deck'||back)deckOpen();}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',deckBoot);else setTimeout(deckBoot,0);}
if(typeof module!=='undefined'&&module.exports)module.exports={deckRunOrder,deckLinesToday,deckLaneFrom,deckBoardFrom,deckPickText,deckMk,DECK_STORE,DECK_ENG};

/* v3.5.45 · Studio Mode (Nov 30): the reel studio lives in the public app (desk/studio.js) so it only ever reads what the public card shows,
   sealed picks stay sealed and every line passes the Copy Guard. The Deck opens it in a new tab. */
function deckStudio(){try{window.open('desk/?studio=1','_blank','noopener')}catch(e){location.href='desk/?studio=1'}}
/* the Social Kit (Dec 1): the day's story, feed post and Telegram square from the public card, in the Status Report's look
   (kit.html + desk/kit.js). It reads only the public page, so sealed picks stay sealed; it makes pictures and words and posts nothing. */
function deckKit(){try{window.open('kit.html','_blank','noopener')}catch(e){location.href='kit.html'}}
