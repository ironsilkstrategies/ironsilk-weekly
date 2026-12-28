/* ══ machine v3.5.92 · THE MARKET CHECK, A SHADOW BEST 3 (desk-mkc.js) ══
   Dec 22, Chris: "we have been losing consistently the past 7 days on the best 3 and I'm looking for a calibration or new already
   proven ideology that works better for the best 3".
   What the replay of his synced history found (Nov 20 to Dec 21, 8,147 graded calls with a market price):
   · A character's confidence adds nothing the market price doesn't already know: hit ~ market chance + character chance gives the
     market a weight of 1.01 and the characters -0.01 (±0.08). The card says 68% on average; its picks win at the market's 55-57%.
   · The one large-sample signal is where the market moved between the open and the lock. Spreads and totals the market moved
     against lost about 9% a call (1,261 sides); the rest ran near break-even. It held in both halves of the month.
   · On the live Best 3 since Nov 20: picks the market moved against went 11-10, -2.97u; picks it moved toward went 8-6, +0.26u.
   · Replay of this rule, Nov 20 to Dec 21: 63 picks, 38-25, +3.72u (+5.9%) against the live Best 3's 67 picks, 39-28, -0.82u on the
     same days; ahead in both halves (+8.7% vs +5.4%, then +1.3% vs -15.8%). 63 picks is far too few to call that an edge.
   The rule tested here: a seat goes only to a character call at 62%+ whose price the market moved toward since the open by at
   least MKC_MOVE chance points (half a point of spread or total ≈ 1.5 to 4 points by sport), best confidence first, one per game,
   at most 3. A seat with no such pick stays empty; nothing fills it.
   It is read after the fact from the ledger and the open/close lines the Desk already captures at each final, so it needs no new
   feed and can't see the result: it uses only the open and the lock price, both known before the game. It changes no pick, no
   confidence and no record. Forward record from MKC_FROM, judged at MKC_JUDGE graded picks against the live Best 3 on the same
   days. To put it on the live card the Desk would have to read the opening line before the lock (a later build). */
const MKC_KEY='d4.mkc',MKC_FROM='2026-12-23',MKC_JUDGE=40,MKC_VER='3.5.92',MKC_FLOOR=0.62,MKC_MOVE=1,MKC_LO=-200,MKC_HI=400,MKC_SEATS=3;
const MKC_PER_PT={nfl:3,ncaaf:3,nba:3,ncaab:3,nhl:8,mlb:6};
function mkcFrom(){try{return(typeof window!=='undefined'&&window.__MKC_FROM__)||MKC_FROM;}catch(e){return MKC_FROM;}}
const mkcImp=p=>{p=+p;if(!isFinite(p)||Math.abs(p)<100)return null;return p<0?-p/(-p+100):100/(p+100);};
const mkcWin=p=>{p=+p;return p>0?p/100:100/-p;};
const mkcMk=m=>{m=String(m||'').toLowerCase();return m==='moneyline'?'ml':m==='runline'||m==='puckline'?'spread':m;};
/* chance points the market moved toward this side between the open and this call's lock price (+ = toward); null = no open on file */
function mkcMove(c,CL){try{const d=String(c.date).slice(0,10);const g=((CL||{})[d]||{})[c.sp+'|'+c.game];if(!g)return null;const m=mkcMk(c.market);
    const o=(g[m]||{})[c.side];if(!o||o.open==null)return null;const line=c.line==null?null:+c.line;
    if(m!=='ml'&&o.ol!=null&&line!=null&&isFinite(line)&&Math.abs(+o.ol-line)>0.01){
      const pts=m==='total'?(c.side==='over'?line-(+o.ol):(+o.ol)-line):(+o.ol)-line;return +(pts*(MKC_PER_PT[c.sp]||3)).toFixed(2);}
    const a=mkcImp(c.price),b=mkcImp(o.open);if(a==null||b==null)return null;return +((a-b)*100).toFixed(2);}catch(e){return null;}}
/* one day's shadow card from the ledger V and the captured lines CL. o.isChar(voice) decides who counts. */
function mkcDay(V,CL,d,o){o=o||{};const isChar=o.isChar||(()=>true);const M=new Map();
  (V||[]).forEach(c=>{if(!c||String(c.date).slice(0,10)!==d||!isChar(c.voice))return;const m=mkcMk(c.market);if(!['ml','spread','total'].includes(m))return;
    const pr=+c.price,cf=+(typeof numOld==='function'?numOld(c):c.cf);if(!isFinite(pr)||Math.abs(pr)<100||pr<MKC_LO||pr>MKC_HI||!isFinite(cf)||cf<MKC_FLOOR)return;
    const k=c.sp+'|'+c.game+'|'+m+'|'+c.side+'|'+(c.line==null?'':+c.line);let e=M.get(k);
    if(!e){e={sp:c.sp,game:c.game,m,side:c.side,line:c.line==null?null:+c.line,price:pr,pick:c.pick||null,who:[],cfs:[],mv:null};M.set(k,e);}
    if(e.who.includes(c.voice))return;e.who.push(c.voice);e.cfs.push(cf);const mv=mkcMove(c,CL);if(mv!=null&&(e.mv==null||e.who.length===1))e.mv=mv;});
  const L=[...M.values()].map(e=>({...e,cf:+(e.cfs.reduce((a,b)=>a+b,0)/e.cfs.length).toFixed(4)}));
  const ok=L.filter(e=>e.mv!=null&&e.mv>=MKC_MOVE).sort((a,b)=>(b.cf-a.cf)||(b.mv-a.mv)||String(a.game).localeCompare(String(b.game)));
  const seen=new Set(),out=[];for(const e of ok){if(out.length>=MKC_SEATS)break;const g=e.sp+'|'+e.game;if(seen.has(g))continue;seen.add(g);
    const{cfs,...r}=e;out.push({d,...r,n:e.who.length});}
  return{d,picks:out,cands:L.length,noOpen:L.filter(e=>e.mv==null).length};}
/* graded from any graded call on the same side and number */
function mkcGrade(p,V){if(p.hit!=null||p.push)return;const c=(V||[]).find(y=>y&&y.graded&&String(y.date).slice(0,10)===p.d&&y.sp===p.sp&&y.game===p.game&&mkcMk(y.market)===p.m&&y.side===p.side&&
    (p.line==null||y.line==null||Math.abs(+y.line-p.line)<0.01));if(!c)return;if(c.push){p.push=true;return;}if(c.hit===true||c.hit===false)p.hit=c.hit;}
/* every day the ledger holds, read once its games are over (the lines are captured at each final): day before today or older */
function mkcStep(S0,V,CL,td,o){o=o||{};const S={from:o.from||mkcFrom(),at:Date.now(),ver:MKC_VER,days:Object.assign({},S0&&S0.days||{})};
  const days=[...new Set((V||[]).map(x=>x&&String(x.date).slice(0,10)).filter(Boolean))].sort();
  days.forEach(d=>{if(d>=td)return;const was=S.days[d];const old=o.dayShift?d<=o.dayShift(td,-3):false;
    if(was&&was.frz)return;const r=mkcDay(V,CL,d,o);r.frz=old||r.noOpen===0;S.days[d]=r;});
  Object.values(S.days).forEach(D=>(D.picks||[]).forEach(p=>mkcGrade(p,V)));return S;}
function mkcRec(picks){const a={n:0,w:0,l:0,p:0,u:0,need:0,open:0,days:new Set()};(picks||[]).forEach(x=>{if(x.push){a.p++;return;}if(x.hit==null){a.open++;return;}
    const q=mkcImp(x.price);if(q==null)return;a.n++;a.need+=q;a.days.add(x.d);if(x.hit){a.w++;a.u+=mkcWin(x.price);}else{a.l++;a.u-=1;}});a.days=a.days.size;return a;}
function mkcRecTxt(a){if(!a||!a.n)return`no graded picks yet${a&&a.open?` · ${a.open} open`:''}`;
  return`${a.w}-${a.l}${a.p?'-'+a.p:''} · won ${(a.w/a.n*100).toFixed(1)}% vs ${(a.need/a.n*100).toFixed(1)}% needed · ${a.u>=0?'+':''}${a.u.toFixed(2)}u (${a.u>=0?'+':''}${(a.u/a.n*100).toFixed(1)}% a pick)${a.open?` · ${a.open} open`:''}`;}
/* the shadow's picks and the live Best 3's main picks on the same days, from (inclusive) */
function mkcCompare(S,log,from,to){const sh=[],live=[];Object.entries(S&&S.days||{}).forEach(([d,D])=>{if(d<from||(to&&d>to))return;(D.picks||[]).forEach(p=>sh.push(p));
    ((log||{})[d]&&log[d].picks||[]).forEach(x=>{if(x&&x.main!==false)live.push({d,price:x.price,hit:x.hit,push:x.push});});});
  return{shadow:mkcRec(sh),live:mkcRec(live)};}
function mkcState(){try{return(typeof roGet==='function'?roGet(MKC_KEY,null,60e3):get(MKC_KEY,null))||null;}catch(e){return null;}}
function mkcIsChar(v){try{return!!(typeof CHARS!=='undefined'&&CHARS[v]&&!CHARS[v].kid&&!(typeof META_VOICES!=='undefined'&&META_VOICES.has(v)));}catch(e){return false;}}
let MKC_BUSY=false;
async function mkcTick(force){if(MKC_BUSY)return null;if(typeof location!=='undefined'&&/[?&]bg=1/.test(location.search||''))return null;
  if(typeof DESK_EVAL_BUSY!=='undefined'&&DESK_EVAL_BUSY)return null;const td=typeof today==='function'?today():new Date().toISOString().slice(0,10);
  const S0=get(MKC_KEY,null);if(!force&&S0&&S0.td===td&&Date.now()-(S0.at||0)<60*60e3)return S0;MKC_BUSY=true;
  try{try{if(typeof deskIdle==='function')await deskIdle(600);}catch(e){}const V=roGet(typeof VOICES_KEY!=='undefined'?VOICES_KEY:'d4.voices',[],30e3)||[];
    const CL=roGet(typeof CLOSES_KEY!=='undefined'?CLOSES_KEY:'d4.closes',{},30e3)||{};
    const S=mkcStep(S0,V,CL,td,{isChar:mkcIsChar,dayShift:typeof dayShift==='function'?dayShift:null});S.td=td;set(MKC_KEY,S);return S;}
  catch(e){console.warn('market check',e);return null;}finally{MKC_BUSY=false;}}
/* ---------- the Command Deck panel ---------- */
function mkcLogHtml(){try{const S=mkcState();const e=typeof txtEsc==='function'?txtEsc:String;
    const row=(t,b)=>`<div class="mono" style="font-size:10.5px;padding:4px 0;border-top:1px solid var(--rule)"><b>${t}</b> ${b}</div>`;
    const head=`<h3 style="margin:0 0 4px">📈 Market check <span style="color:var(--mute);font-size:11px">(shadow Best 3)</span></h3>`;
    const rule=`A seat goes only to a character call at ${Math.round(MKC_FLOOR*100)}%+ that the market moved toward between the open and the lock. Best confidence first, one per game, at most ${MKC_SEATS}. No fills: a seat with no such pick stays empty. It changes no pick and no record.`;
    const back=row('Replay, Nov 20 to Dec 21 (not proof)','Market check: 63 picks on 27 of 32 days · 38-25 · +3.72u (+5.9% a pick)<br>Live Best 3, same days: 67 picks · 39-28 · -0.82u (-1.2% a pick)<br>Nov 20 to Dec 7: +8.7% vs +5.4% · Dec 8 to 21: +1.3% vs -15.8%. Too few picks to call it an edge yet.');;
    if(!S)return`<div class="tkt" id="marketCheck" style="border-left:3px solid var(--gold)">${head}<div class="sub" style="font-size:10.5px">${rule} The first read runs the next time the Desk sits idle.</div>${back}</div>`;
    let log={};try{log=get('d4.best5log',{})||{};}catch(x){}
    const fw=mkcCompare(S,log,S.from);const sideTxt=x=>{const g=String(x.game).split('@');return`${String(x.sp).toUpperCase()} ${e(x.game)} ${x.m==='total'?e(x.side)+' '+e(x.line):e(x.side==='home'?g[1]:g[0])+(x.m==='spread'?' '+e(x.line):' ML')} ${x.price>0?'+':''}${e(x.price)}`;};
    const last=Object.keys(S.days||{}).sort().pop();const L=last?(S.days[last].picks||[]):[];
    const lastTxt=last?(L.length?L.map(x=>`${sideTxt(x)} · moved +${e(x.mv)} · ${Math.round(x.cf*100)}%${x.hit===true?' ✓':x.hit===false?' ✗':x.push?' ↔':''}`).join('<br>'):'no seat cleared the check (empty card)'):'';
    return`<div class="tkt" id="marketCheck" style="border-left:3px solid var(--gold)">${head}
    <div class="sub" style="font-size:10.5px">${rule} Read after each day's finals from lines the Desk already keeps. Forward record from ${e(S.from)}, judged at ${MKC_JUDGE} graded picks; until then nothing here is an edge.</div>
    ${row('Market check',mkcRecTxt(fw.shadow)+(fw.shadow.n&&fw.shadow.n<MKC_JUDGE?` (${fw.shadow.n}/${MKC_JUDGE})`:''))}${row('Live Best 3, same days',mkcRecTxt(fw.live))}
    ${last?row('Last day read, '+e(last),lastTxt):''}${back}</div>`;}catch(err){return'';}}
if(typeof window!=='undefined'&&!window.__MKC_WIRED__){window.__MKC_WIRED__=1;
  if(typeof engineRoomHtml==='function'){const ER4=engineRoomHtml;engineRoomHtml=function(){let h='';try{h=mkcLogHtml();}catch(e){}return ER4()+h;};}
  if(!window.__NO_BACKFILL__&&!window.__NO_GATE__){window.addEventListener('load',()=>setTimeout(()=>{mkcTick().catch(()=>{});},200e3));setInterval(()=>{mkcTick().catch(()=>{});},60*60e3);}}
if(typeof module!=='undefined'&&module.exports)module.exports={mkcMove,mkcDay,mkcGrade,mkcStep,mkcRec,mkcCompare,MKC_FLOOR,MKC_MOVE};
