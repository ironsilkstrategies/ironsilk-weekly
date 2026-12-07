/* v3.5.66 · Dec 7, Chris: "Deep research with firecrawl to grade December 3rd". Dec 3 never got its finals: the sweep only asked for days a
   ticket, the Telegram card or a live game needed. Now a day in the last 10 with a hole in the character ledger is asked for too (and the
   next day), at most once per 30 minutes; stragglers and today don't count. Dec 3 was graded from ESPN's finals with this sweep. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,400)}`);
const NOW=Date.parse('2026-12-07T18:00:00Z');let id=0;
const c=(sp,date,game,graded)=>({id:'t'+(++id),sp,date,game,voice:'Judge',market:'total',side:'under',line:140,price:-110,pick:'Under 140',cf:0.6,...(graded?{graded:true,hit:true,units:0.91}:{})});
const V=[];for(let i=0;i<20;i++)V.push(c('ncaab','2026-12-03','AAA@BBB',false));for(let i=0;i<40;i++)V.push(c('nhl','2026-12-05','VAN@EDM',i>0));
for(let i=0;i<12;i++)V.push(c('nba','2026-12-07','LAL@DEN',false));for(let i=0;i<12;i++)V.push(c('nba','2026-11-20','LAL@DEN',false));
const EV={events:[{id:'1',date:'2026-12-04T00:00Z',status:{type:{state:'post',name:'STATUS_FINAL'}},competitions:[{competitors:[{homeAway:'away',score:'70',team:{abbreviation:'AAA'}},{homeAway:'home',score:'65',team:{abbreviation:'BBB'}}]}]}]};
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.voices',JSON.stringify(V));}}).window;
setTimeout(async()=>{try{
  const H=w.eval('mgHoleDays(0)').map(x=>x.join('|'));
  T('a day with a hole is asked for (Dec 3 NCAAB: 20 of 20 waiting)',H.includes('ncaab|2026-12-03'),H);
  T('stragglers don\'t count (Dec 5 NHL: 1 of 40), nor today, nor 11+ days back',!H.includes('nhl|2026-12-05')&&!H.some(x=>/2026-12-07|2026-11-20/.test(x)),H);
  T('at most once per 30 minutes',w.eval('mgHoleDays().length')===0&&w.eval(`mgHoleDays(${NOW}+31*60e3).length`)===1);
  w.eval('MG_HOLE_TS=0');w.__EV=EV;w.eval(`mgFetchJSON=async u=>{(window.__ASK=window.__ASK||[]).push(u);return /mens-college-basketball\\/scoreboard\\?dates=20261203/.test(u)?window.__EV:{events:[]};}`);
  await w.eval('mgRefresh(true)');const A=w.eval('window.__ASK||[]');
  T('the sweep asks ESPN for Dec 3 and Dec 4',A.some(u=>/mens-college-basketball\/scoreboard\?dates=20261203/.test(u))&&A.some(u=>/mens-college-basketball\/scoreboard\?dates=20261204/.test(u)),A.slice(0,6));
  w.eval('gradeVoices()');const g=w.eval(`get(VOICES_KEY,[]).filter(x=>x.date==='2026-12-03').map(x=>x.graded?(x.hit?'W':'L'):'-').join('')`);
  T('…and Dec 3 grades: 135 points under 140',g==='W'.repeat(20),g);
  const v=fs.readFileSync(path.join(W,'shared.js'),'utf8').match(/DESK_VER='3\.5\.(\d+)'/);T('machine 3.5.66 or later',v&&+v[1]>=66);
}catch(e){T('no crash',false,e.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);},3500);
