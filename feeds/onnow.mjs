/* Dec 25, Chris: "Fix the visitor gap". The sheet (slate.json) is built from the outside sources, and those only list games still to come,
   so every game left the sheet at the first hourly run after it started. A member's Slate put it back from the board; a visitor's lost it,
   and its gamecast with it. Now a game that was on the sheet when it started stays on its day with the last line it had, and wears fin:1
   once its final is in, so the app moves it to Finals even on a phone that can't reach the scoreboard. A game still going when the day
   turns over at midnight Central rides along in `late` until it ends.
   Same public schedule and line as before it started: never a pick, never a character's call. */
const HR=36e5;export const LATE_MAX=8*HR;   /* no game runs this long: a final that never came can't hold a late game on the sheet */
export function keepStarted(S,prev,finals,now){const F=new Map();
  for(const f of Object.values(finals||{})){const t=Date.parse(f&&f.st||'');if(!isFinite(t)||now-t>3*24*HR)continue;const k=f.sp+'|'+f.a+'@'+f.h;(F.get(k)||F.set(k,[]).get(k)).push(t);}
  const over=g=>[g.k,g.sp+'|'+g.h.ab+'@'+g.a.ab].some(k=>(F.get(k)||[]).some(t=>Math.abs(t-g.t)<6*HR));
  const was=!prev||prev.v!==1?[]:[...(prev.late||[]).map(g=>[g.d,g]),...(prev.days||[]).flatMap(D=>(D.games||[]).map(g=>[D.d,g]))];
  const on=new Set(S.days.flatMap(D=>D.games.map(g=>D.d+'|'+g.k))),late=[];let kept=0;
  for(const [d,g] of was){if(!d||!g||!g.k||!g.a||!g.h||!(g.t<=now)||on.has(d+'|'+g.k))continue;const D=S.days.find(x=>x.d===d),fin=!!g.fin||over(g);
    if(D)D.games.push(fin?{...g,fin:1}:g);else if(d<S.days[0].d&&!fin&&now-g.t<LATE_MAX)late.push({...g,d});else continue;on.add(d+'|'+g.k);kept++;}
  if(kept)for(const D of S.days)D.games.sort((x,y)=>x.t-y.t||String(x.k).localeCompare(String(y.k)));
  if(late.length)S.late=late.sort((x,y)=>x.t-y.t);
  return kept;}
