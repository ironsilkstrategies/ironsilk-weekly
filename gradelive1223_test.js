/* v3.5.100 · Dec 23, 5:10 PM, Chris: "And there's still ungraded games popping up" — ticket 1025889379's 8 game lines (SA@NO and OKC@ATL,
   played Dec 20, the book's ticket dated Dec 21). The stored finals were right, but once the phone's live cache held the same Dec 20 finals
   the grader skipped the stored one and searched only the ticket's own day and later, never the night before (and the box-score
   index had filed both games under Dec 21 too, so the night-before heal never moved the legs): no grade, and the doctor
   showed "ESPN lists SA@NO on 2026-12-20 — the ticket says SA@NO". Held: with the live cache holding the matching final, every game line grades. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
const fs=require('fs'),path=require('path');const W=process.env.WORKDIR||'/home/claude/work';const {JSDOM}=require('jsdom');
const NOW=Date.parse('2026-12-23T23:00:00Z'),SH=NOW-Date.now();const pin=D=>{class PD extends D{constructor(...a){if(!a.length)super(D.now()+SH);else super(...a);}static now(){return D.now()+SH;}}return PD;};
const page=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,x)=>`<script>${fs.readFileSync(path.join(W,x),'utf8')}</script>`);
const leg=(i,game,pick)=>({p:0.5,sport:'nba',gameDate:'2026-12-21',price:null,book:'external',game,pick,id:'ext1025889379_'+i,gdApprox:1});
const TK={id:'ext1025889379',date:'2026-12-21',name:'Ticket #1025889379',source:'mine',imported:true,stake:'2',status:'Pending',legs:[leg(1,'SA@NO','Over 215.5'),leg(2,'SA@NO','NO +15.5'),leg(4,'SA@NO','SA -1.5'),
  leg(5,'SA@NO','Under 235.5'),leg(12,'OKC@ATL','ATL +7.5'),leg(13,'OKC@ATL','Under 239.5'),leg(15,'OKC@ATL','OKC +6.5'),leg(17,'OKC@ATL','Over 219.5')]};
const FIN={'nba:SA@NO':{sport:'nba',d:'2026-12-20',a:109,h:96,h1a:53,h1h:47,src:'espn',st:'2026-12-21T00:00Z'},'nba:OKC@ATL':{sport:'nba',d:'2026-12-20',a:120,h:110,h1a:54,h1h:52,src:'espn',st:'2026-12-21T00:00Z'}};
const want=['L','W','W','W','L','W','W','W'];   /* 109-96: 205 total, NO +15.5 covers, SA -1.5 covers · 120-110: 230 total, ATL +7.5 lost by 10, OKC +6.5 */
(async()=>{const w=new JSDOM(page('nba.html'),{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,beforeParse(x){x.Date=pin(x.Date);x.__NO_GRADELOOP__=true;x.__NO_REOPEN__=true;x.__NO_BACKFILL__=true;x.__NO_SYNC_LOOP__=true;
    x.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});x.scrollTo=()=>{};x.console.warn=x.console.log=x.console.error=()=>{};
    x.localStorage.setItem('d4.setupDone','1');x.localStorage.setItem('d4.locked',JSON.stringify([TK]));x.localStorage.setItem('d4.allfinals',JSON.stringify(FIN));
    /* the phone's box-score index also filed each game under the ticket's Dec 21 (a prop leg looked it up by that date), so the
       night-before heal believed the game was on Dec 21 and never moved the leg */
    x.localStorage.setItem('d4.fbevidx',JSON.stringify({'nba:SA@NO:20261220':'401910155','nba:SA@NO:20261221':'401910155','nba:OKC@ATL:20261220':'401910156','nba:OKC@ATL:20261221':'401910156'}));}}).window;
  await new Promise(r=>setTimeout(r,2500));
  const run=live=>JSON.parse(w.eval(`(()=>{MG_LIVE.nba=MG_LIVE.nba||{};${live?`MG_LIVE.nba[mgKey('nba','SA@NO')]=[{date:'2026-12-20',start:'2026-12-21T00:00Z',state:'post',detail:'Final',a:109,h:96,h1a:53,h1h:47}];
      MG_LIVE.nba[mgKey('nba','OKC@ATL')]=[{date:'2026-12-20',start:'2026-12-21T00:00Z',state:'post',detail:'Final',a:120,h:110,h1a:54,h1h:52}];`:`delete MG_LIVE.nba[mgKey('nba','SA@NO')];delete MG_LIVE.nba[mgKey('nba','OKC@ATL')];`}
    const t=get(LS.locked,[])[0];return JSON.stringify(t.legs.map(l=>{const r=gradeLeg(l,t.date);return r?(r.push?'P':r.hit===true?'W':r.hit===false?'L':'?'):'-';}));})()`));
  let g=run(true);T('live cache holding the same Dec 20 finals as the stored ones: all 8 game lines grade (the bug: none did)',JSON.stringify(g)===JSON.stringify(want),JSON.stringify(g));
  const od=JSON.parse(w.eval(`JSON.stringify(sweepOverdue().filter(x=>String(x.t.id)==='ext1025889379').length)`));
  T('the sweeper lists none of them as ungraded',od===0,String(od));
  const e=JSON.parse(w.eval(`JSON.stringify(mgEventFor('nba','SA@NO','2026-12-21',true))`));
  T('the game it grades off is the Dec 20 final',e&&e.date==='2026-12-20'&&e.a===109&&e.h===96,JSON.stringify(e));
  T('a game on the ticket\'s own day still wins over the night before',(()=>{w.eval(`MG_LIVE.nba[mgKey('nba','SA@NO')].push({date:'2026-12-21',start:'2026-12-22T00:00Z',state:'post',detail:'Final',a:100,h:101});`);
    const e2=JSON.parse(w.eval(`JSON.stringify(mgEventFor('nba','SA@NO','2026-12-21',true))`));return e&&e.date==='2026-12-20'&&e2&&e2.date==='2026-12-21';})(),JSON.stringify(e));
  w.close();console.log(`${pass} pass / ${fail} fail`);process.exit(fail?1:0);})();
