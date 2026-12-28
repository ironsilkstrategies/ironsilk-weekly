/* machine v3.5.136 · Dec 28, 4:30 PM, Chris: "It says it ran the master eval but there are certainly games on today and it says no picks today?"
   The Evaluation audit printed the length of the Best 3's near-miss list as "N picks today", and since the four spots took the Best 3 over
   (3.5.132) that list is nearly always empty: 71 priced picks read as 0 in all five sports. This pins the real count, near misses named as
   near misses, the plain line when nothing fits a spot, the old rule's list when it's in charge, and that the audit only reads.
   The real machine (nhl.html in jsdom), on the numbers of his 4:28 PM card. */
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');const W=process.env.DESK_DIR||__dirname;
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x==null?'':x).slice(0,700)));};
const NOW=Date.parse('2026-12-28T16:29:00-06:00'),D='2026-12-28';
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8').replace(/<script defer src="https[^"]*"[^>]*><\/script>/g,'').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;
  w.__NO_GRADELOOP__=w.__NO_REOPEN__=w.__NO_BACKFILL__=w.__NO_SYNC_LOOP__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>false;w.prompt=()=>null;w.localStorage.setItem('d4.setupDone','1');}}).window;
const pk=(sp,game,pick,price,m,start)=>({sp,gid:game,game,start:start||'2026-12-29T01:00Z',m,sd:'home',pick,price,line:m==='spread'?-3.5:m==='total'?220.5:null});
const many=(sp,n,start)=>Array.from({length:n},(_,i)=>pk(sp,'A'+(i>>1)+'@B'+(i>>1),'B'+(i>>1)+(i%2?' -3.5':' ML'),i%2?-110:-150,i%2?'spread':'ml',start));
const gm=(L)=>[...new Set(L.map(x=>x.game))].map(g=>({g,id:g,s:'2026-12-29T01:00:00.000Z'}));
const nba=many('nba',8),cbb=many('ncaab',21),nhl=many('nhl',6),nfl=many('nfl',1),cfb=[...many('ncaaf',2,'2026-12-28T22:00Z'),...many('ncaaf',33,'2027-01-01T18:00Z')];
const near={sp:'ncaab',gid:'z',game:'A3@B3',start:'2026-12-29T01:00Z',r:'open',m:'total',sd:'over',line:145.5,price:-110,p:null,ev:0,x:{},miss:'both forecasts are 13 points off the opening 144.5: the spot starts at 15',pick:'Over 145.5',chars:[]};
const seat={sp:'nhl',gid:'s',game:'EDM@WSH',start:'2026-12-29T00:00Z',r:'rest',m:'ml',sd:'home',line:null,price:-167,p:0.65,ev:3,x:{tm:'WSH',opp:'EDM',k:'clear'},pick:'WSH ML',chars:['Power']};
const B=(L,o)=>({ts:NOW-60e3,picks:L,props:[],standout:null,games:gm(L),seats:[],seatNear:[],seatTrial:[],seatg:gm(L).map(x=>x.g),...o});
const CARD={d:D,by:{nba:B(nba),ncaab:B(cbb,{seatNear:[near]}),nfl:B(nfl),nhl:B(nhl,{seats:[seat]}),ncaaf:B(cfb,{games:[],seatg:[]})}};
setTimeout(()=>{try{const Ev=c=>w.eval(c);
  Ev(`set(TC_KEY,${JSON.stringify(CARD)});set(BEST5_KEY,{d:'${D}',locked:true,lockedAt:Date.now(),why:'master evaluation ran',top3:[${JSON.stringify({...seat,main:true,seat:{r:'rest',x:seat.x}})}],bySport:{},picks:[],props:[]});set(EVAL_LOCK_KEY,{date:'${D}',by:{nba:Date.now(),nfl:Date.now(),nhl:Date.now(),ncaab:Date.now(),ncaaf:Date.now()}});`);
  const rows=()=>{const el=w.document.createElement('div');el.innerHTML=Ev('evalAuditHtml()');const t=el.textContent.replace(/\s+/g,' ');const R={};[...el.querySelectorAll('.tkt>div')].filter(x=>x.querySelector('b')&&/evaluat/.test(x.textContent)).forEach(x=>{R[x.querySelector('b').textContent.replace(/[^A-Z]/g,'')]=x.textContent.replace(/\s+/g,' ');});return{t,R};};
  T('the four spots are in charge (the case he saw)',Ev('seatOn()')===true);
  const before=Ev('JSON.stringify([get(TC_KEY),get(BEST5_KEY),get("d4.seats"),get("d4.freeze")])');const A=rows();
  T('all five sports are in the audit, each evaluated',['NFL','CFB','NHL','NBA','CBB'].every(k=>/✓ evaluated/.test(A.R[k]||'')),JSON.stringify(A.R));
  T('no sport with picks says "0 picks today"',!/\b0 picks today/.test(A.t),A.t);
  T('each count is the card\'s own picks for today: NBA 8, CBB 21, NHL 6, NFL 1',/\b8 picks today/.test(A.R.NBA)&&/\b21 picks today/.test(A.R.CBB)&&/\b6 picks today/.test(A.R.NHL)&&/\b1 pick today/.test(A.R.NFL),JSON.stringify(A.R));
  T('…CFB counts today\'s 2 and says 33 more are for later days, so the five add up to the 71 in Intake',/\b2 picks today/.test(A.R.CFB)&&/33 more for later days/.test(A.R.CFB)&&8+21+6+1+2+33===71&&Object.values(Ev('get(TC_KEY)').by).reduce((n,b)=>n+b.picks.filter(x=>x.price!=null).length,0)===71,A.R.CFB);
  T('the Best 3 count is its own number: NHL has Washington on it, the rest have none',/1 on the Best 3/.test(A.R.NHL)&&/On the Best 3: WSH ML/.test(A.R.NHL)&&['NBA','CBB','NFL','CFB'].every(k=>/0 on the Best 3/.test(A.R[k])),A.R.NHL);
  T('a near miss is called a near miss, with the word that kept it off, and never counted as the picks',/1 near miss for the Best 3/.test(A.R.CBB)&&/Over 145\.5/.test(A.R.CBB)&&/13 points off the opening/.test(A.R.CBB),A.R.CBB);
  T('picks but nothing in a spot: it says so in plain words',/None of these picks fits the four spots today \(4 games checked\), so none took a Best 3 seat\./.test(A.R.NBA)&&/This pick doesn't fit the four spots today \(1 game checked\), so it didn't take a Best 3 seat\./.test(A.R.NFL),A.R.NBA+' '+A.R.NFL);
  T('college football says the four spots don\'t cover it',/four spots don't cover this sport/.test(A.R.CFB),A.R.CFB);
  T('each sport shows its picks, four at most, and how many more there are',/B0 ML -150/.test(A.R.NBA)&&/\+ 4 more on the card/.test(A.R.NBA)&&/\+ 17 more on the card/.test(A.R.CBB)&&!/more on the card/.test(A.R.NFL),A.R.NBA);
  T('the intro no longer promises "the rule that kept it off" for every pick',!/the rule that kept it off/.test(A.t)&&/its picks on today's card/.test(A.t),A.t.slice(0,300));
  T('reading the audit changes nothing: the card, the Best 3, the spots\' record and the freeze are as they were',Ev('JSON.stringify([get(TC_KEY),get(BEST5_KEY),get("d4.seats"),get("d4.freeze")])')===before);
  /* a board saved before the spots read it, and one with nothing on it */
  Ev(`(()=>{const C=${JSON.stringify(CARD)};delete C.by.nba.seats;delete C.by.nba.seatNear;delete C.by.nba.seatg;C.by.nfl.picks=[];set(TC_KEY,C);try{RO_CACHE[TC_KEY]=null;}catch(e){}})()`);const Z=rows();
  T('a board the spots haven\'t read says that, not that nothing fits',/Not checked against the four spots yet/.test(Z.R.NBA)&&!/None of these/.test(Z.R.NBA),Z.R.NBA);
  T('a sport with no picks still says 0, and nothing about spots',/\b0 picks today · 1 game/.test(Z.R.NFL)&&!/four spots/.test(Z.R.NFL),Z.R.NFL);
  /* the old rule in charge: the same true count, and its list of what each pick missed */
  Ev(`set(TC_KEY,${JSON.stringify(CARD)});set(SEAT_OFF_KEY,{all:'${D}'});try{Object.keys(RO_CACHE).forEach(k=>delete RO_CACHE[k]);}catch(e){}`);const O=rows();
  T('with the old Best 3 rule back on: the true counts too, and what kept each pick off',Ev('seatOn()')===false&&/\b8 picks today/.test(O.R.NBA)&&/\b21 picks today/.test(O.R.CBB)&&/\d+ × /.test(O.R.NBA)&&/the rule that kept it off the Best 3/.test(O.t),JSON.stringify([Ev('seatOn()'),O.R.NBA]));
  T('…and no word of the four spots',!/four spots/.test(O.t));
}catch(e){T('no crash',false,e.stack);}console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);},3000);
