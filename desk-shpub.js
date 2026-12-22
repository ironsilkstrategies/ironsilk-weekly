/* ══ machine v3.5.95 · THE SHADOW TRACKERS ON THE PUBLIC APP (desk-shpub.js) ══
   Dec 22, Chris: "those changes we just did for the machine I don't see the power tier tally on the public app and I'm not sure if
   the context should be over there as well but do what you need to do to incorporate what needs to go on the public app".
   Today's three shadow reads (Market check 3.5.92, Power tier tally 3.5.93, Context check 3.5.94) lived only in the Command Deck.
   This file hands the public page what's safe to show, and nothing that reads like a pick:
   · F.shadow (everyone, the public page included): each tracker's forward record, its sample so far and the count it's judged at,
     plus results already graded (the Market check's last graded day, the Power tier tally's last graded games). All in the past.
   · board.pt (members only: the board never reaches the public page once the beta is off): tonight's Power tier games, the two
     ranks and which team is the top team. No price and no side to bet; the app labels them "tracked, not a pick".
   · cx on a prop (Today's Best 3 props and the prop board): the Context check's tag in plain words. It rides on the prop itself,
     so it's sealed whenever the prop is (a sealed prop carries no player, so no tag can be matched to it).
   It wraps publicFeedCore and pubSig (the same way the Command Deck panels wrap engineRoomHtml) and changes no pick, no %, no
   record and nothing a tracker counts. */
const SHP_VER='3.5.95';
/* the Context check's tags in public words (the Command Deck's skip / caution / boost stay on the machine: they read like advice) */
const SHP_CX={dog:'College player on a big underdog',blowout:'NBA starter, 13+ point line',mate:'NBA teammate (top 3 in minutes) out',oppout:'NBA opponent’s top-3 player out'};
const shpR=(x,n)=>x==null||!isFinite(+x)?null:+(+x).toFixed(n==null?2:n);
const shpDay=()=>{try{return typeof today==='function'?today():new Date().toISOString().slice(0,10);}catch(e){return'';}};
function shpMkc(){try{if(typeof mkcState!=='function'||typeof mkcCompare!=='function')return null;const S=mkcState();const from=(S&&S.from)||(typeof mkcFrom==='function'?mkcFrom():'2026-12-23');
    const base={from,judge:typeof MKC_JUDGE!=='undefined'?MKC_JUDGE:40,floor:typeof MKC_FLOOR!=='undefined'?MKC_FLOOR:0.62};if(!S)return{...base,n:0,w:0,l:0,p:0,u:0,need:null,open:0,live:null,last:null};
    let log={};try{log=get('d4.best5log',{})||{};}catch(e){}const c=mkcCompare(S,log,from);const a=c.shadow,b=c.live;
    /* the last day read that is in the forward record and fully graded: the shadow's own picks, already over */
    const days=Object.keys(S.days||{}).filter(d=>d>=from).sort();let last=null;
    for(let i=days.length-1;i>=0&&!last;i--){const P=(S.days[days[i]].picks||[]);if(P.some(p=>p.hit==null&&!p.push))continue;
      last={d:days[i],picks:P.map(p=>({sp:p.sp,game:p.game,m:p.m,side:p.side,line:p.line==null?null:+p.line,price:+p.price,hit:p.hit==null?null:!!p.hit,push:!!p.push}))};}
    return{...base,n:a.n,w:a.w,l:a.l,p:a.p,u:shpR(a.u),need:a.n?shpR(a.need/a.n,3):null,open:a.open,live:{n:b.n,w:b.w,l:b.l,p:b.p,u:shpR(b.u)},last};}catch(e){return null;}}
function shpPtr(){try{if(typeof ptrState!=='function'||typeof ptrRec!=='function')return null;const S=ptrState();const from=(S&&S.from)||(typeof ptrFrom==='function'?ptrFrom():'2026-12-23');
    const base={from,judge:typeof PTR_JUDGE!=='undefined'?PTR_JUDGE:100,top:typeof PTR_TOP!=='undefined'?PTR_TOP:5,low:typeof PTR_LOW!=='undefined'?PTR_LOW:15};
    if(!S)return{...base,ml:{n:0,w:0,l:0,u:0,need:null},ov:{n:0,w:0,l:0,p:0,u:0},open:0,recent:[]};const r=ptrRec(S,from);
    const recent=Object.values(S.games||{}).filter(x=>x&&x.d>=from&&x.g).sort((a,b)=>(b.d+b.game).localeCompare(a.d+a.game)).slice(0,5)
      .map(x=>({d:x.d,sp:x.sp,game:x.game,ra:+x.ra,rh:+x.rh,top:x.top,ml:x.mlHit==null?null:!!x.mlHit,ov:x.ovRes||null}));
    return{...base,ml:{n:r.ml.n,w:r.ml.w,l:r.ml.l,u:shpR(r.ml.u),need:r.ml.n?shpR(r.ml.need/r.ml.n,3):null},ov:{n:r.ov.n,w:r.ov.w,l:r.ov.l,p:r.ov.p,u:shpR(r.ov.u)},open:r.open,recent};}catch(e){return null;}}
function shpCch(){try{if(typeof cchState!=='function'||typeof cchTally!=='function')return null;const S=cchState();const from=(S&&S.from)||(typeof CCH_FROM!=='undefined'?CCH_FROM:'2026-12-23');
    const T=S?cchTally(S,from,null,false):{};const tags={};['dog','blowout','mate','oppout','none'].forEach(t=>{const a=T[t]||{n:0,w:0,p:0};tags[t]={lab:SHP_CX[t]||'No context tag',n:a.n,w:a.w,pm:a.n?shpR(a.p/a.n,3):null};});
    return{from,judge:typeof CCH_JUDGE!=='undefined'?CCH_JUDGE:60,tags};}catch(e){return null;}}
function pubShadow(){const o={v:1,ver:SHP_VER,mkc:shpMkc(),ptr:shpPtr(),cch:shpCch()};
  o.sig=JSON.stringify([o.mkc&&[o.mkc.n,o.mkc.p,o.mkc.open,o.mkc.live&&o.mkc.live.n,o.mkc.last&&o.mkc.last.d],o.ptr&&[o.ptr.ml.n,o.ptr.ov.n,o.ptr.ov.p,o.ptr.open],o.cch&&Object.values(o.cch.tags).map(t=>t.n)]);return o;}
/* tonight's Power tier games, for the members' board: ranks and the top team only */
function shpTonight(d){try{if(typeof ptrState!=='function')return[];const S=ptrState();if(!S)return[];
    return Object.values(S.games||{}).filter(x=>x&&x.d===d&&!x.g&&x.src==='live').sort((a,b)=>(a.sp+a.game).localeCompare(b.sp+b.game))
      .map(x=>({sp:x.sp,game:x.game,ra:+x.ra,rh:+x.rh,top:x.top}));}catch(e){return[];}}
/* the Context check's tags for one prop, in public words; '' when it has none (or the check never saw it) */
function shpCx(x,d,S){try{if(!x||x.hidden||!x.player||x.thr==null||typeof cchNm!=='function')return'';S=S||(typeof cchState==='function'?cchState():null);
    const D=S&&S.days&&S.days[d];if(!D||!D.rows)return'';const k=[x.sp,cchNm(x.player),x.k,x.thr,x.side||'over'].join('|');const r=D.rows[k];
    if(!r||!r.tags||!r.tags.length)return'';return'Context: '+r.tags.map(t=>SHP_CX[t]||t).join(', ');}catch(e){return'';}}
/* the page: F.shadow always; members' blocks get board.pt and each open prop its cx. Copies, never the memoized objects. */
function shpDecorate(F){try{if(!F||typeof F!=='object')return F;F.shadow=pubShadow();const d=(F.today&&F.today.d)||shpDay();
    const S=typeof cchState==='function'?cchState():null;const tag=x=>{const c=shpCx(x,d,S);return c?{...x,cx:c}:x;};
    if(F.today&&Array.isArray(F.today.props))F.today={...F.today,props:F.today.props.map(tag)};
    if(F.props&&Array.isArray(F.props.props))F.props={...F.props,props:F.props.props.map(tag)};
    if(F.board&&typeof F.board==='object'){const pt=shpTonight(d);F.board={...F.board,pt};}}catch(e){console.warn('shadow on the page',e);}return F;}
if(typeof window!=='undefined'&&!window.__SHP_WIRED__){window.__SHP_WIRED__=1;
  if(typeof publicFeedCore==='function'){const PFC0=publicFeedCore;publicFeedCore=function(full,member){return shpDecorate(PFC0(full,member));};}
  if(typeof pubSig==='function'){const PSG0=pubSig;pubSig=function(F){return PSG0(F)+'|'+(F&&F.shadow?F.shadow.sig:'')+'|'+(F&&F.board&&F.board.pt?F.board.pt.length:'');};}}
if(typeof module!=='undefined'&&module.exports)module.exports={pubShadow,shpCx,shpTonight,shpDecorate,SHP_CX};
