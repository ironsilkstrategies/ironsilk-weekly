/* Dec 25, Chris: "I want to be able to review the days games after they finish… on the public app they just disappear after they are over".
   finals.json: the last 14 days of finished games for the app's Finals (desk/review.js), one short row a game, grouped by TheDesk's day
   (Central; a start before 5 AM belongs to the night before): [id, sport, away, home, away score, home score, start ms, favorite, line,
   total, away ML, home ML, away name, home name] — the closing line, public scores only. Names ride along for college teams (the app has
   the pros). */
const FIN_DAYS=14;
export function finalsOf(games,now){const dayOf=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago'}).format(new Date(t-5*36e5));const lo=dayOf(now-FIN_DAYS*864e5),days={};
  const v=(x,c,o)=>x?(x[c]!=null?x[c]:x[o]!=null?x[o]:null):null,nm=n=>Array.isArray(n)?String(n[1]||n[0]||''):'';
  for(const g of Object.values(games||{})){const t=Date.parse(g&&g.st||'');if(!isFinite(t)||!isFinite(+g.as)||!isFinite(+g.hs)||g.as==null||g.hs==null)continue;const d=dayOf(t);if(d<lo)continue;
    const pc=g.pc||{},hl=v((pc.spread||{}).home,'cl','ol'),tot=v((pc.total||{}).over,'cl','ol');
    (days[d]=days[d]||[]).push([String(g.id),g.sp,g.a,g.h,+g.as,+g.hs,t,hl==null?'':hl<0?g.h:hl>0?g.a:'',hl==null?null:Math.abs(hl),tot,v((pc.ml||{}).away,'c','o'),v((pc.ml||{}).home,'c','o'),...(g.n?[nm(g.n.a),nm(g.n.h)]:[])]);}
  for(const d of Object.keys(days))days[d].sort((a,b)=>a[6]-b[6]||(a[0]<b[0]?-1:1));
  return{v:1,ts:now,days:Object.fromEntries(Object.keys(days).sort().map(d=>[d,days[d]]))};}
