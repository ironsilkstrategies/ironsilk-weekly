/* Dec 7 · the Reel Desk: 20-30 videos a day with overnight posts, quiet 2–6 AM Central, a "Today" video before 10 AM, and
   paid picks public only once graded ("N members' picks just locked" at their start, never the pick). Plus Instagram's hold.
   Invented feeds and cards, fake Telegram/Facebook/Instagram, no network. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
process.env.AUTOPILOT_KEY='k';process.env.TG_BOT_TOKEN='t';for(const k of ['FB_PAGE_ID','FB_PAGE_TOKEN','IG_USER_ID','IG_TOKEN','IG_KINDS','THREADS_TOKEN','MEGAPHONE','MEGA_HOURS','MEGA_EVERY','MEGA_GOAL','REELS','REELS_QUIET','REELS_EVERY','REELS_MAX','IG_HOLD_HOURS'])delete process.env[k];
const Wk=await import('/home/claude/work/autopilot/worker.mjs');const R=await import('/home/claude/work/autopilot/reels.mjs');const Soc=await import('/home/claude/work/autopilot/social.mjs');
const fs=await import('node:fs');
/* Central time is UTC-6 in December */
const ct=(d,hm)=>Date.parse(`${d}T${hm}:00-06:00`);const today='2026-12-07',yest='2026-12-06',tmrw='2026-12-08';
/* ── a season (for the Power Rankings) and the Oracle's schedule ── */
const season={g:{}};let id=0;const add=(sp,d,a,h,as,hs)=>{season.g[++id]=[sp,d,a,h,as,hs,0,0,0,0,0,0];};
const NBA=['LAL','BOS','DEN','MIL','NYK','PHX','DAL','ATL'];for(let r=0;r<6;r++)NBA.forEach((t,i)=>{const o=NBA[(i+r+1)%8];add('nba',`2026-11-${String(10+r).padStart(2,'0')}`,o,t,100+i,110-r+i*2);});
const NHL=['BOS','TOR','NYR','EDM','VGK','DAL','COL','FLA'];for(let r=0;r<6;r++)NHL.forEach((t,i)=>{const o=NHL[(i+r+1)%8];add('nhl',`2026-11-${String(10+r).padStart(2,'0')}`,o,t,2+(i%2),3+(r%3));});
const G=(sp,a,h,d,hm,ln)=>[`${sp}|${a}@${h}|${d}`,{sp,st:new Date(ct(d,hm)).toISOString(),a,h,ln:ln||{spH:-3.5,mlA:140,mlH:-160,tot:220.5},op:{spH:-3,tot:221},s:{}}];
const oracle={g:Object.fromEntries([
  G('nba','LAL','BOS',today,'18:30'),G('nba','DEN','MIL',today,'19:00'),G('nba','NYK','PHX',today,'20:00'),G('nba','DAL','ATL',today,'18:00'),
  G('nhl','TOR','BOS',today,'18:00',{spH:-1.5,mlA:120,mlH:-140,tot:6.5}),G('nhl','EDM','VGK',today,'21:00',{spH:-1.5,mlA:110,mlH:-130,tot:6.5}),G('nhl','COL','FLA',today,'18:30',{spH:-1.5,mlA:105,mlH:-125,tot:6}),
  G('nfl','KC','BUF',today,'19:15',{spH:-2.5,mlA:115,mlH:-135,tot:47.5}),
  G('nba','BOS','NYK',tmrw,'18:30'),G('nba','PHX','LAL',tmrw,'21:00'),G('nba','ATL','DEN',tmrw,'20:00'),
  G('nhl','BOS','TOR',tmrw,'18:00',{spH:-1.5,mlA:100,mlH:-120,tot:6.5}),G('nhl','FLA','COL',tmrw,'20:00',{spH:-1.5,mlA:100,mlH:-120,tot:6})])};
const F={oracle,season,coach:{g:{}}};
/* ── the cards: yesterday graded, today's members' card (paid legs) and its free card ── */
const pubY=[{k:'f1',kind:'Best 3',label:'BOS -3 (-110)',price:-110},{k:'f2',kind:'Best 3',label:'DEN ML (-140)',price:-140},{k:'f3',kind:'Best 3',label:'Over 6.5 TOR-BOS',price:-110}];
const paidY=[{k:'v1',kind:'Top 10',label:'NYK +4.5 (-110)',sp:'nba',game:'NYK@PHX',price:-110},{k:'v2',kind:'Banker',label:'MIL ML (-180)',sp:'nba',game:'DEN@MIL',price:-180},{k:'v3',kind:'Longshot',label:'ATL ML (+260)',sp:'nba',game:'DAL@ATL',price:260},{k:'v4',kind:'Prop',label:'Tatum O 27.5 pts',sp:'nba',team:'BOS',price:-115}];
const chars=[{name:'The Sharp',keys:['v1','v2']},{name:'The Underdog Spotter',keys:['v3']},{name:'The Grinder',keys:['f1','f2']},{name:'The Sharp (props)',keys:['v4']}];
const SECRET_TODAY=[{k:'t1',kind:'Top 10',label:'LAL +2.5 (-110)',sp:'nba',game:'LAL@BOS',pick:'LAL +2.5',price:-110},{k:'t2',kind:'Longshot',label:'EDM ML (+150)',sp:'nhl',game:'EDM@VGK',pick:'EDM ML',price:150},
  {k:'t3',kind:'Prop',label:'Jokic O 11.5 reb',sp:'nba',team:'DEN',price:-120},{k:'t4',kind:'Banker',label:'BUF ML (-135)',sp:'nfl',game:'KC@BUF',pick:'BUF ML',price:-135}];
const pubT=[{k:'p1',kind:'Best 3',label:'DAL +3.5',sp:'nba',game:'DAL@ATL',price:-110,start:new Date(ct(today,'18:00')).toISOString(),unlockAt:ct(today,'17:30')}];
const mkState=()=>({posts:{
  [yest]:{d:yest,legs:[...pubY,...paidY],st:{f1:'W',f2:'W',f3:'L',v1:'W',v2:'W',v3:'L',v4:'W'},sent:{},pub:{day:'Sun, Dec 6',legs:pubY},recapPlan:{day:'Sun, Dec 6',chars},bc:{pub:'@TheDeskApp',pubLounge:'-100888'}},
  [today]:{d:today,legs:[...pubT,...SECRET_TODAY],st:{},sent:{},pub:{day:'Mon, Dec 7',legs:pubT},recapPlan:{day:'Mon, Dec 7',chars:[]},bc:{pub:'@TheDeskApp',pubLounge:'-100888'}}}});
const secretWords=['LAL +2.5','EDM ML','Jokic','BUF ML','LAL@BOS','EDM@VGK','KC@BUF'];
const leaks=s=>secretWords.filter(w=>String(s).includes(w));
/* ── the clock ── */
T('slots: 1 AM night, 2:30 AM quiet, 5:59 AM quiet, 6 AM morning, noon day, 11:30 PM night',R.slot(ct(today,'01:00'))==='night'&&R.slot(ct(today,'02:30'))==='quiet'&&R.slot(ct(today,'05:59'))==='quiet'&&R.slot(ct(today,'06:00'))==='morning'&&R.slot(ct(today,'12:00'))==='day'&&R.slot(ct(today,'23:30'))==='night');
T('REELS_QUIET moves the quiet hours ("1-5")',R.slot(ct(today,'01:30'),{quiet:'1-5'})==='quiet'&&R.slot(ct(today,'05:30'),{quiet:'1-5'})==='morning');
T('the relay stays up overnight and early morning (1 AM, 6:30 AM), rests in quiet hours (3 AM)',Wk.relayPending({posts:{}},ct(today,'01:00'))&&Wk.relayPending({posts:{}},ct(today,'06:30'))&&!Wk.relayPending({posts:{}},ct(today,'03:00')));
T('due: nothing in quiet hours; overnight paced 40 minutes from the last post (the Megaphone\'s too); game-time posts need 15',R.due({},{},ct(today,'03:00'))===null&&R.due({last:ct(today,'00:30')},{},ct(today,'01:00')).paced===false&&R.due({last:ct(today,'00:20')},{},ct(today,'01:00')).paced===true&&R.due({},{last:ct(today,'00:50')},ct(today,'01:00')).game===false&&R.due({},{last:ct(today,'00:40')},ct(today,'01:00')).game===true);
T('the daily cap (REELS_MAX, 16 by default)',R.due({n:16},{},ct(today,'01:00'))===null&&R.due({n:3},{},ct(today,'01:00'),{max:3})===null&&!!R.due({n:15},{},ct(today,'01:00')));
/* ── the posts ── */
const S2=(await import('/home/claude/work/autopilot/megaphone.mjs')).slateOf(F,ct(today,'07:45'),2);const st0=mkState();
const td=R.todayPost(st0.posts[yest],S2,today);
T('☀️ Today: yesterday\'s free card record, the members\' card record, today\'s slate by sport with the first game, two to watch',td&&/TODAY AT THEDESK — Mon, Dec 7/.test(td.text)&&/free card: <b>2-1<\/b>/.test(td.text)&&/members' card: <b>5-2<\/b>/.test(td.text)&&/NBA · 4 games · first at 6:00 PM CT/.test(td.text)&&/NHL · 3 games/.test(td.text)&&/NFL · 1 game/.test(td.text)&&td.card.big.value==='2-1',td&&td.text);
T('…it names no members\' pick, yesterday\'s or today\'s (records only)',!/NYK \+4\.5|MIL ML|Tatum/.test(td.text)&&!leaks(td.text+JSON.stringify(td.card)).length);
const sl=R.slatePost(S2.days[1],'nba','Tomorrow');T('📅 slate: tomorrow\'s NBA, with each team\'s Power Rank, time and line',sl&&/TOMORROW'S NBA SLATE — Tue, Dec 8/.test(sl.text)&&sl.card.rows.length===3&&/#\d/.test(sl.card.rows[0].label)&&/CT/.test(sl.card.rows[0].meta),sl&&sl.text);
const pw=R.powerPost(S2,'nba',today);T('🏆 power: one league\'s top 6 with records and form',pw&&pw.card.rows.length===6&&/^1\. /.test(pw.card.rows[0].label)&&/\d+-\d+/.test(pw.card.rows[0].meta),pw&&pw.text);
const tab=Wk.castTable(st0,today);const ld=R.leadersPost([...tab,{name:'The Closer',u:1.2,n:3,w:2,days:2},{name:'The Fader',u:-2,n:2,w:0,days:2}],today);
T('🔥 hot hands: the cast from graded parlays (props tickets left out), best first',tab.some(x=>x.name==='The Sharp'&&x.n===1)&&!tab.some(x=>/props/.test(x.name))&&ld===null||(ld&&/HOT HANDS/.test(ld.text)),JSON.stringify(tab));
const ld2=R.leadersPost([{name:'A',u:3,n:4,w:3,days:3},{name:'B',u:1,n:2,w:1,days:2},{name:'C',u:-1,n:3,w:1,days:3}],today);T('…three or more characters with two graded tickets each, sorted by units',ld2&&ld2.card.rows[0].label==='1. A'&&ld2.card.rows[2].res==='L');
const nc=R.nightcapPost(st0.posts[yest]);T('🌙 nightcap: the whole members\' card graded, record and units, winners first',nc&&/NIGHTCAP/.test(nc.text)&&nc.card.big.value==='5-2'&&nc.card.rows[0].res==='W'&&/NYK \+4\.5/.test(nc.text),nc&&nc.text);
const half={...st0.posts[today],st:{t1:'W',p1:'L'}};T('…not while most of the card is ungraded, and never with an ungraded pick named',R.nightcapPost(half)===null&&R.nightcapPost(half,{late:true})===null);
const mr=R.mresultPost({...st0.posts[today],st:{t1:'W'}},['t1','t2','p1']);T('📣 members\' results: only graded paid picks (the free card and ungraded picks stay out)',mr&&mr.keys.join()==='t1'&&/LAL \+2\.5/.test(mr.text)&&!/EDM/.test(mr.text)&&!/DAL \+3\.5/.test(mr.text)&&mr.card.title==='Winner');
const lk=R.lockedPost([{k:'t1',sp:'nba'},{k:'t3',sp:'nba'},{k:'t2',sp:'nhl'}],today);T('🔒 locked: a count and the sports, nothing else',lk&&/3 MEMBERS' PICKS JUST LOCKED/.test(lk.text)&&/NBA, 🏒 NHL/.test(lk.text)&&lk.card.rows.every(r=>r.lock)&&!leaks(lk.text+JSON.stringify(lk.card)).length,lk&&lk.text);
T('a prop\'s start comes from its team\'s game that day; a game\'s from its own',R.startOf(SECRET_TODAY[2],today,oracle)===ct(today,'19:00')&&R.startOf(SECRET_TODAY[0],today,oracle)===ct(today,'18:30')&&isNaN(R.startOf({sp:'nba',team:'ZZZ'},today,oracle)));
/* ── the candidates through a day: no members' pick before it's graded ── */
let Rs={},st=mkState();const seen=[];
const run=(hm,day=today)=>{R.roll(Rs,day);const c=R.candidates({state:st,R:Rs,M:{},now:ct(day,hm),today:day,F,table:Wk.castTable(st,day)});seen.push(...c);if(c[0])R.mark(Rs,c[0],ct(day,hm),day);return c[0]||null;};
const c1=run('01:00');T('1 AM: an overnight post goes (yesterday\'s members\' results/nightcap or today\'s slate)',!!c1,'none');
T('3 AM: quiet',run('03:00')===null);
const morning=[];for(const hm of ['06:10','06:55','07:40','08:25'])morning.push(run(hm));
T('the morning: "Today" goes in the 7:30 window, once',morning.filter(x=>x&&x.kind==='today').length===1&&morning[2]&&morning[2].kind==='today',morning.map(x=>x&&x.kind).join());
const lk1=run('18:31');T('6:31 PM: LAL@BOS just started → "1 members\' pick just locked", nothing named',lk1&&lk1.kind==='locked'&&lk1.keys.join()==='t1'&&!leaks(lk1.text).length,lk1&&lk1.kind);
T('…and not again for the same pick',!run('18:50')||!seen.slice(-1)[0]||seen.slice(-1)[0].kind!=='locked'||!seen.slice(-1)[0].keys.includes('t1'));
st.posts[today].st.t1='W';const mr1=run('21:25');T('once graded, the pick posts as a members\' result',mr1&&mr1.kind==='mresult'&&mr1.keys.includes('t1'),mr1&&mr1.kind);
T('no members\' pick appears anywhere before its grade (every candidate checked)',seen.every(c=>{const g=st.posts[today].st;return secretWords.every(w=>!(c.text+JSON.stringify(c.card)).includes(w)||(w.startsWith('LAL')&&g.t1));}),seen.map(c=>c.kind).join());
/* ── the worker, end to end ── */
const PH=[];const tgPhoto=async(chat,im,cap)=>{PH.push({chat,cap,card:im.card});return true;};const tg=async()=>({ok:true});
const render=async c=>({png:Buffer.from('p'),jpg:Buffer.from('j'),card:c});
const D={tg,tgPhoto,render,feeds:F,fetch:async()=>({ok:false,status:404,json:async()=>({})}),fb:{page:''},th:{tok:''},ig:{user:''}};
let S={mega:{}};st=mkState();
let a=await Wk.runReels(st,S,today,{...D,now:ct(today,'07:45')});
T('7:45 AM: the worker sends "Today" to the channel and lounge as a card (a video where clips render)',a===1&&PH.length===2&&PH.every(x=>/TODAY AT THEDESK/.test(x.cap))&&PH[0].card.title==='Today at TheDesk'&&S.reels.n===1,PH.map(x=>x.cap.slice(0,30)).join('|'));
a=await Wk.runReels(st,S,today,{...D,now:ct(today,'08:00')});T('8:00 AM: nothing (40 minutes between morning posts)',a===0&&PH.length===2);
a=await Wk.runReels(st,S,today,{...D,now:ct(today,'08:30')});T('8:30 AM: the next one (yesterday\'s members\' results, a slate or the rankings)',a===1&&PH.length===4&&/SLATE|POWER|MEMBERS' RESULTS|NIGHTCAP/.test(PH[2].cap),PH[2]&&PH[2].cap.slice(0,60));
S={mega:{}};PH.length=0;a=await Wk.runReels(st,S,today,{...D,now:ct(today,'03:15')});T('3:15 AM: quiet hours, nothing',a===0&&PH.length===0);
a=await Wk.runReels(st,S,today,{...D,now:ct(today,'07:45'),reels:'off'});T('REELS=off stops it',a===0&&PH.length===0);
/* ── Instagram's hold ── */
const IGC=[];let mode='limit';const fetchIG=async(u,o={})=>{u=String(u);IGC.push(u);
  if(/\/media$/.test(u))return mode==='limit'?{ok:false,status:403,json:async()=>({error:{message:'Application request limit reached',code:4}})}:{ok:true,status:200,json:async()=>({id:'C1'})};
  if(/status_code/.test(u))return{ok:true,status:200,json:async()=>({status_code:IGC.filter(x=>/status_code/.test(x)).length>=3?'FINISHED':'IN_PROGRESS'})};
  if(/media_publish/.test(u))return{ok:true,status:200,json:async()=>({id:'M1'})};return{ok:false,status:404,json:async()=>({})};};
const mem={};Soc.igMem(mem);const now0=Date.parse('2026-12-07T15:00:00Z');const ig={user:'IG1',tok:'TOK',v:'v24.0'};const wait=async()=>{};
let ok=await Soc.igSend('<b>hi</b>',null,{fetch:fetchIG,wait,now:now0,ig},{},'https://x/v.mp4');
T('Meta\'s "Application request limit reached" puts Instagram on a 3-hour hold, kept in the social memory',ok===false&&mem.igHold===now0+3*36e5,JSON.stringify(mem));
IGC.length=0;mode='ok';ok=await Soc.igSend('<b>hi</b>',null,{fetch:fetchIG,wait,now:now0+36e5,ig},{},'https://x/v.mp4');T('…during the hold, Instagram is skipped without a single call',ok===false&&IGC.length===0);
ok=await Soc.igSend('<b>hi</b>',null,{fetch:fetchIG,wait,now:now0+3*36e5+60e3,ig},{},'https://x/v.mp4');T('after it, posts go again, with fewer status checks (3 here, at most 10 for a Reel)',ok===true&&IGC.filter(x=>/status_code/.test(x)).length===3);
mem.igHold=0;IGC.length=0;const fetchSlow=async(u)=>{u=String(u);IGC.push(u);if(/\/media$/.test(u))return{ok:true,status:200,json:async()=>({id:'C2'})};if(/status_code/.test(u))return{ok:true,status:200,json:async()=>({status_code:'IN_PROGRESS'})};return{ok:true,status:200,json:async()=>({})};};
ok=await Soc.igSend('x',null,{fetch:fetchSlow,wait,now:now0,ig},{},'https://x/v.mp4');T('a Reel still processing gives up after 10 checks (it was 18)',ok===false&&IGC.filter(x=>/status_code/.test(x)).length===10);
T('IG_HOLD_HOURS changes the hold',(Soc.setIgHold(0),true)&&(await Soc.igSend('x',null,{fetch:fetchIG,wait,now:now0,ig,igHoldHours:1},{},'https://x/v.mp4'),true)&&(mode='limit',true));
mode='limit';mem.igHold=0;await Soc.igSend('x',null,{fetch:fetchIG,wait,now:now0,ig,igHoldHours:1},{},'https://x/v.mp4');T('…(1 hour)',mem.igHold===now0+36e5,String(mem.igHold-now0));
T('Instagram gets the Today and Nightcap videos by default',Soc.igWants('today',{ig:{}})&&Soc.igWants('nightcap',{ig:{}})&&!Soc.igWants('locked',{ig:{}}));
/* ── the wiring ── */
const W=fs.readFileSync('/home/claude/work/autopilot/worker.mjs','utf8');
T('the worker runs the Reel Desk right after the Megaphone and saves the social memory, and gives Instagram the memory',/runMegaphone\(state, SOCMEM\.S\.mega, today\)[^\n]*\n\s*if \(SOCMEM\) try \{ const a = await runReels\(state, SOCMEM\.S, today\)/.test(W)&&/Soc\.igMem\(S\)/.test(W));
T('weekLeader is unchanged (Player of the Week still needs a winning record)',/const L = Object\.values\(U\)\.filter\(x => x\.n >= 2 && x\.u > 0\)/.test(W));
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
