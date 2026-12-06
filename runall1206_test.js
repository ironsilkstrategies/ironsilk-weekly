/* v3.5.58 · Dec 6, Chris: "The command center got clutches because when I click run all sports it only did two".
   Run every sport queued only the sports that already had lines stored on the phone. NFL and NBA did; NHL, CBB and CFB
   fill their own lines from ESPN when their board opens, so a board nobody had opened yet that day was never sent and
   stayed at "no lines". And the board you start on was left out of the count, so the relay read "NBA — sport 1 of 1".
   This proves: every in-season sport is queued (lined ones first), the start board counts, and a board with no lines
   gets ESPN's lines when the relay opens it. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,600)}`);
const NOW='2026-12-06T15:00:00Z',DAY='2026-12-06';
const D=require(path.join(W,'desk-deck.js'));

/* ── 1 · the order, plain data ── */
{const lines={nfl:14,nba:7};const R=D.deckRunOrder(['nfl','ncaaf','nhl','nba','ncaab'],sp=>lines[sp]||0);
  T('every in-season sport is queued, not only the two with lines',R.want.length===5,R.want.join(','));
  T('the sports with lines go first (NFL, NBA), then the rest (CFB, NHL, CBB)',R.want.join(',')==='nfl,nba,ncaaf,nhl,ncaab',R.want.join(','));
  T('the ones still without lines are named so the deck can say so',R.rest.join(',')==='ncaaf,nhl,ncaab'&&R.lined.join(',')==='nfl,nba');
  const R2=D.deckRunOrder(['nhl','nba'],sp=>{if(sp==='nhl')throw new Error('bad store');return 3;});
  T('a lines count that throws still sends that sport (last in line)',R2.want.join(',')==='nba,nhl',R2.want.join(','));}

/* ── 2 · the real page ── */
const ESPN_NHL={season:{year:2027},events:[{id:'401900001',date:'2026-12-07T00:00:00Z',status:{type:{state:'pre',shortDetail:'6:00 PM'}},
  competitions:[{competitors:[
    {homeAway:'home',team:{id:'4',displayName:'Chicago Blackhawks',abbreviation:'CHI'},records:[{summary:'10-14-3'}]},
    {homeAway:'away',team:{id:'30',displayName:'Minnesota Wild',abbreviation:'MIN'},records:[{summary:'17-8-2'}]}],
    odds:[{details:'MIN -150',overUnder:6,overOdds:-110,underOdds:-110,awayTeamOdds:{moneyLine:-150,spreadOdds:160},homeTeamOdds:{moneyLine:130,spreadOdds:-190},
      pointSpread:{away:{close:{line:'-1.5',odds:'+160'}},home:{close:{line:'+1.5',odds:'-190'}}}}]}]}]};
function page(file,q,setup){let html=fs.readFileSync(path.join(W,file),'utf8');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file+(q||''),pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[RD.parse(NOW)]))}static now(){return RD.parse(NOW)}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__FETCH=[];
    w.__DECK_INLINE=eng=>fs.readFileSync(path.join(W,'min',eng+'.js'),'utf8');
    w.fetch=(u)=>{u=String(u);w.__FETCH.push(u);
      if(/site\.api\.espn\.com\/apis\/site\/v2\/sports\/hockey\/nhl\/scoreboard/.test(u))return Promise.resolve({ok:true,status:200,headers:{get:()=>null},json:()=>Promise.resolve(JSON.parse(JSON.stringify(ESPN_NHL)))});
      return Promise.resolve({ok:false,status:404,headers:{get:()=>null},json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});};
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');if(setup)setup(w);}}).window;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const row=(game,away,home,price)=>({game,away,home,market:'moneyline',side:'away',line:null,price,src:'mine',capturedAt:Date.parse(NOW)});
(async()=>{try{
  /* Chris's morning: NFL and NBA lines on the phone, nothing yet for CFB, NHL or CBB, Run every sport tapped on the NFL page */
  const w=page('nfl.html','',w=>{w.localStorage.setItem('d4.nflshots',JSON.stringify({[DAY]:[row('WSH@LAR','WSH','LAR',170),row('KC@BUF','KC','BUF',120)]}));
    w.localStorage.setItem('d4.nbashots',JSON.stringify({[DAY]:[row('ATL@BOS','ATL','BOS',155)]}));});
  await sleep(3000);
  const live=JSON.parse(w.eval('JSON.stringify(liveSports())'));
  T('test day (Sun Dec 6): the in-season sports are NFL, CFB, NHL, NBA and CBB',['nfl','nhl','nba','ncaab'].every(sp=>live.includes(sp))&&!live.includes('mlb'),live.join(','));
  w.eval(`window.__HOPS=0;deskFramesOK=()=>false;evalChainGo=()=>{window.__HOPS++;};`);   /* a phone: the relay walks page to page */
  w.deckOpen();await sleep(800);w.deckRunAll();await sleep(600);
  const C=JSON.parse(w.localStorage.getItem('d4.evalchain')||'null');
  T('Run every sport starts the relay',!!C&&C.mode==='load'&&w.__HOPS===1,JSON.stringify(C));
  const others=live.filter(sp=>sp!=='nfl');
  T('the relay carries every other in-season sport, CFB, NHL and CBB included (was NBA only)',C&&others.every(sp=>C.todo.includes(sp))&&C.todo.length===others.length,C&&C.todo.join(','));
  T('NBA (has lines) is first; the boards that pull ESPN lines on open come after',C&&C.todo[0]==='nba',C&&C.todo.join(','));
  T('the NFL board you tapped on is refreshed here and counted done, not walked to again',C&&C.done.join(',')==='nfl'&&!C.todo.includes('nfl'));
  const N=C?new Set([...(C.order||[]),...C.done,...C.miss,...C.todo]).size:0,n=C?C.done.length+C.miss.filter(s=>!C.todo.includes(s)).length+1:0;
  T(`the loading screen on the NBA hop reads "sport 2 of ${live.length}", not "1 of 1"`,n===2&&N===live.length,`sport ${n} of ${N}`);
  const say=w.document.querySelector('#deckLayer .dkSay');
  T('the deck names every sport it is running and says which ones pick up ESPN lines',say&&/NFL/.test(say.textContent)&&/NHL/.test(say.textContent)&&/CBB/.test(say.textContent)&&/ESPN/.test(say.textContent),say&&say.textContent);
  w.close();
  /* the NHL hop: no NHL lines on the phone until the board opens and reads ESPN's */
  const w2=page('nhl.html','?bg=1&chain=1&v=1',w2=>{w2.localStorage.setItem('d4.evalchain',JSON.stringify({ts:Date.parse(NOW),d:DAY,todo:['nhl','ncaab'],done:['nfl','nba'],order:['nfl','nba','nhl','ncaab'],miss:[],back:'nfl.html',mode:'load'}));});
  await sleep(4000);
  const nl=((JSON.parse(w2.localStorage.getItem('d4.nhlshots')||'{}')||{})[DAY]||[]).filter(r=>r.price!=null);
  T('the NHL board, opened by the relay with no lines on the phone, files ESPN\'s lines for the game',nl.some(r=>r.game==='MIN@CHI'&&r.src==='espn'),JSON.stringify(nl).slice(0,300)+' fetches='+w2.__FETCH.filter(u=>/espn/.test(u)).length);
  T('…so the deck lane counts NHL lines after the hop (no more "no lines yet")',w2.eval(`deckLinesToday(get('d4.nhlshots',{}),today())`)>=1);
  w2.close();
}catch(e){T('harness crashed',false,e&&e.stack);}
console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${out.length-f}/${out.length} passed`);process.exit(f?1:0);})();
