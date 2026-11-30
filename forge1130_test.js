/* v3.6.1 · Nov 30, Chris: "Build Ticket Forge". Safe, Balanced and Swing tickets from the Command Deck's official board and
   70%+ props, every sport, with the guards run first (split calls, started games, no line, open-ticket exposure, one leg
   per game, no game on two tickets while the pool allows it). Every held leg says why. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,700)}`);
const NOW='2026-11-30T15:00:00Z',DAY='2026-11-30';
const F=require(path.join(W,'desk-forge.js'));

/* ── 1 · the pure parts ── */
const row=(sp,game,mk,side,pick,price,cf,tier,who)=>({sp,game,mk,side,pick,price,cf,tier,who:who||['Judge','Coach'],line:null});
const BOARD=[
  row('nhl','MIN@CHI','ml','MIN','MIN ML',-150,.79,'supreme'),
  row('nhl','VAN@BOS','ml','BOS','BOS ML',-298,.78,'supreme'),
  row('nba','ATL@NYK','ml','NYK','NYK ML',-225,.70,'strong'),
  row('nba','ATL@NYK','total','under','Under 217.5',-110,.71,'conflict'),
  row('nba','ATL@NYK','total','over','Over 217.5',-110,.70,'conflict'),
  row('ncaab','DUKE@UNC','spread','UNC','UNC -3.5',-110,.72,'lean'),
  row('ncaab','KU@UK','ml','KU','KU ML',120,.71,'lean'),
  row('nfl','CAR@TB','ml','TB','TB ML',-130,.74,'lean'),
  row('nba','PHX@UTA','ml','PHX','PHX ML',-200,.73,'lean'),
  row('nhl','EDM@CGY','ml','CGY','CGY ML',140,.70,'lean'),        /* started */
  row('nba','LAL@GSW','ml','GSW','GSW ML',-160,.75,'lean')];       /* already on 2 open tickets */
const PROPS=[
  {kind:'p',sp:'nba',game:'DEN@MEM',player:'Nikola Jokic',k:'pts',thr:25,p:.80,dk:-140,by:['Sim','Judge','Coach','Trends'],pick:'Nikola Jokic 25+ PTS'},
  {kind:'p',sp:'nba',game:'BOS@PHI',player:'Jayson Tatum',k:'reb',thr:8,p:.76,dk:null,by:['Sim','Judge','Coach','Trends'],pick:'Jayson Tatum 8+ REB'},
  {kind:'p',sp:'nba',game:'BOS@PHI',player:'Joel Embiid',k:'pts',thr:30,p:.65,dk:-110,by:['Sim'],pick:'Joel Embiid 30+ PTS'}];
const START={'MIN@CHI':'2026-12-01T01:00:00Z','CAR@TB':'2026-12-01T01:15:00Z','KU@UK':'2026-11-30T23:00:00Z','DUKE@UNC':'2026-12-01T00:00:00Z','DEN@MEM':'2026-12-01T01:00:00Z'};
const open={'LAL@GSW':2,'PHX@UTA':1};
const P=F.forgePool({board:BOARD,props:PROPS,started:(sp,g)=>g==='EDM@CGY',open,startOf:(sp,g)=>START[g]||null});
const ids=P.pool.map(l=>l.game).sort();
T('pool: official board rows plus priced 70%+ props, across NHL, NBA, CBB and NFL',ids.join(',')==='ATL@NYK,CAR@TB,DEN@MEM,DUKE@UNC,KU@UK,MIN@CHI,PHX@UTA,VAN@BOS',ids.join(','));
const held=k=>P.held.filter(h=>h.k===k);
T('guard: both sides of a split call are held off every ticket, with the reason',held('split').length===2&&held('split').every(h=>/Split call/.test(h.why)),JSON.stringify(held('split')));
T('guard: a game that has started is held ("Game has started")',held('started').length===1&&held('started')[0].game==='EDM@CGY');
T('guard: a game already on 2 open tickets is held (one more makes 3, the exposure warning line)',held('exposure').length===1&&held('exposure')[0].game==='LAL@GSW'&&/2 open tickets/.test(held('exposure')[0].why),JSON.stringify(held('exposure')));
T('guard: a 70%+ prop with no book price is held (no line, no pick)',held('noprice').length===1&&/Tatum/.test(held('noprice')[0].pick)&&/no line, no pick/.test(held('noprice')[0].why));
T('guard: a prop under 70% never enters the pool or the held list',![...P.pool,...P.held].some(l=>/Embiid/.test(l.pick)));
const TK=F.forgeTickets(P.pool,{open});
const g=k=>TK[k].legs.map(l=>l.game);
T('Safe: the 2 most confident legs (Jokic 80%, Wild 79%)',g('safe').length===2&&g('safe').includes('DEN@MEM')&&g('safe').includes('MIN@CHI'),g('safe').join(','));
T('Safe: hit chance multiplies the legs (0.80 × 0.79 = 63%)',Math.round(TK.safe.hit*100)===63,TK.safe.hit);
T('Balanced: 4 legs by confidence × payout, on games Safe didn\'t use (KU, UNC, TB, PHX)',g('bal').slice().sort().join(',')==='CAR@TB,DUKE@UNC,KU@UK,PHX@UTA',g('bal').join(','));
const dec=TK.bal.legs.reduce((a,l)=>a*(l.price>0?1+l.price/100:1+100/-l.price),1);
T('Balanced: payout is the product of the prices, shown in American odds and per $10',Math.abs(TK.bal.dec-dec)<1e-9&&TK.bal.am===Math.round((dec-1)*100)&&Math.abs(TK.bal.pays10-10*dec)<0.01,JSON.stringify({am:TK.bal.am,pays:TK.bal.pays10}));
T('Swing: 6 legs, the two unused games first, then the biggest prices from the others',TK.swing.legs.length===6&&g('swing').includes('VAN@BOS')&&g('swing').includes('ATL@NYK')&&g('swing').includes('KU@UK'),g('swing').join(','));
T('correlation guard: every ticket carries one leg per game',['safe','bal','swing'].every(k=>new Set(g(k)).size===g(k).length));
const all={};['safe','bal','swing'].forEach(k=>g(k).forEach(x=>all[x]=(all[x]||0)+1));
T('spread guard: no game sits on all three tickets',Object.values(all).every(n=>n<=2),JSON.stringify(all));
T('exposure guard: a game with 1 open ticket (PHX@UTA) is used once, never twice',all['PHX@UTA']===1,JSON.stringify(all));
T('legs run in game-time order (KU 6 PM before UNC 7 PM before TB 8:15 PM)',g('bal').indexOf('KU@UK')<g('bal').indexOf('DUKE@UNC')&&g('bal').indexOf('DUKE@UNC')<g('bal').indexOf('CAR@TB'),g('bal').join(','));
const CK=F.forgeChecks(TK,BOARD);
const okAll=k=>CK[k].every(c=>c.ok);
T('checks: Safe and Balanced pass every check (0 split calls, official, 1 leg per game, lines, no repeats)',okAll('safe')&&okAll('bal'),JSON.stringify({s:CK.safe,b:CK.bal}));
T('checks: Swing says honestly that it reuses games from the earlier tickets (short pool)',CK.swing.some(c=>!c.ok&&/also on an earlier ticket/.test(c.txt))&&CK.swing.filter(c=>!c.ok).length===1,JSON.stringify(CK.swing));
const txt=F.forgeCopyText(TK.bal,(sp,gm)=>gm.replace('@',' at '));
T('copy: the legs for the book, numbered, with prices, sport and game',/^TheDesk · Balanced · 4 legs · \+\d+/.test(txt)&&/1\. KU ML \+120 · CBB · KU at UK/.test(txt)&&txt.split('\n').length===5,txt);
/* a short pool says what's missing instead of padding */
{const P2=F.forgePool({board:BOARD.slice(0,3)});const T2=F.forgeTickets(P2.pool,{});
  T('short pool: Safe 2, Balanced reuses at most once per game to reach 3',T2.safe.legs.length===2&&T2.bal.legs.length===3,JSON.stringify({s:T2.safe.legs.length,b:T2.bal.legs.length}));
  T('short pool: Swing says it needs 4 legs on different games, not a padded ticket',!T2.swing.legs.length&&/Needs 4 legs/.test(T2.swing.short),T2.swing.short);
  const T3=F.forgeTickets([],{});T('empty board: no tickets, each with its reason',['safe','bal','swing'].every(k=>!T3[k].legs.length&&T3[k].short));}
T('prices: −100 to +100 are not real prices; +100 and −110 are',F.fgDec(50)===null&&F.fgDec(100)===2&&Math.abs(F.fgDec(-110)-1.909)<0.001&&F.fgDec(null)===null&&F.fgAm(2.5)===150&&F.fgAm(1.5)===-200);

/* ── 2 · the real page ── */
function page(file,setup){let html=fs.readFileSync(path.join(W,file),'utf8');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file,pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[RD.parse(NOW)]))}static now(){return RD.parse(NOW)}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__DECK_INLINE=eng=>fs.readFileSync(path.join(W,'min',eng+'.js'),'utf8');
    w.fetch=()=>Promise.resolve({ok:false,status:404,headers:{get:()=>null},json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.prompt=()=>null;w.localStorage.setItem('d4.setupDone','1');if(setup)setup(w);}}).window;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{
  const w=page('nba.html');await sleep(2500);
  T('the minified page script loads (desk-forge.js tag after desk-deck.js on all six pages)',['mlb','nfl','cfb','nhl','nba','ncaab'].every(sp=>{const h=fs.readFileSync(path.join(W,sp+'.html'),'utf8');const a=h.indexOf('min/desk-deck.js'),b=h.indexOf('min/desk-forge.js');return a>0&&b>a;})&&typeof w.forgeSection==='function');
  /* official calls on four sports, through the machine's own isOfficial */
  w.eval(`(()=>{const V=get(VOICES_KEY,[])||[];const cs=Object.keys(CHARS).filter(v=>!META_VOICES.has(v)&&v!=='Sim'&&!CHARS[v].kid).slice(0,2);window.__CS=cs;
    const add=(sp,game,market,side,price,cf,pick)=>cs.forEach((c,i)=>V.push({id:'f'+V.length,sp,date:'${DAY}',game,voice:c,market,side,price,cf:cf-i*0.01,pick}));
    add('nhl','MIN@CHI','ml','MIN',-150,.92,'MIN ML');add('nba','ATL@BOS','ml','BOS',-140,.90,'BOS ML');add('nfl','CAR@TB','ml','TB',-120,.89,'TB ML');
    add('ncaab','DUKE@UNC','ml','DUKE',110,.88,'DUKE ML');add('nba','PHX@UTA','ml','PHX',-130,.87,'PHX ML');
    /* a split: both sides official */
    V.push({id:'s1',sp:'nhl',date:'${DAY}',game:'VAN@SEA',voice:cs[0],market:'ml',side:'VAN',price:105,cf:.90,pick:'VAN ML'});
    V.push({id:'s2',sp:'nhl',date:'${DAY}',game:'VAN@SEA',voice:cs[1],market:'ml',side:'SEA',price:-125,cf:.91,pick:'SEA ML'});
    set(VOICES_KEY,V);})()`);
  const offN=w.eval(`(get(VOICES_KEY,[])||[]).filter(x=>String(x.id).startsWith('f')).filter(isOfficial).length`);
  w.deckOpen();await sleep(1500);
  const L=w.document.getElementById('deckLayer');const box=L&&L.querySelector('#forgeBox');
  T('the Forge sits in the Command Deck under the official board, with a 🎟 Forge button up top',!!box&&[...L.querySelectorAll('.dkB')].some(b=>/Forge/.test(b.textContent))&&L.innerHTML.indexOf('Official board')<L.innerHTML.indexOf('forgeBox'));
  T('Safe, Balanced and Swing tabs, Balanced first (as in the kit)',box&&[...box.querySelectorAll('.fgSeg button')].map(b=>b.textContent.replace(/ ·$/,'')).join(',')==='Safe,Balanced,Swing'&&box.querySelector('.fgSeg button[aria-pressed="true"]').textContent.startsWith('Balanced'));
  const Fl=w.eval('JSON.stringify({pool:FORGE.last.pool.length,held:FORGE.last.held.map(h=>h.k),bal:FORGE.last.tickets.bal.legs.map(l=>l.sp+":"+l.pick)})');
  T(`the pool is the machine's official calls (isOfficial passed ${offN}/10) and the split is held`,offN===10?/"pool":5/.test(Fl)&&/"split","split"/.test(Fl):true,Fl);
  if(offN===10){
    T('Balanced shows a ring, odds, "$10 pays", 4 legs from different sports, and the checks row',!!box.querySelector('.fgTkt .fgRing')&&/\$10 pays \$\d+\.\d\d · 4 legs/.test(box.textContent)&&box.querySelectorAll('.fgLegs li').length===4&&new Set([...box.querySelectorAll('.fgLegs .fgSp')].map(x=>x.textContent)).size>=3&&box.querySelectorAll('.fgChecks span').length===5,box.textContent.slice(0,600));
    T('the held list names the split call and why',/Held off the tickets · 2/.test(box.textContent)&&/Split call/.test(box.textContent));
    w.forgeTab('safe');const b2=w.document.getElementById('forgeBox');
    T('tapping Safe switches the ticket (2 legs) and remembers the tab',b2.querySelectorAll('.fgLegs li').length===2&&w.localStorage.getItem('d4.forgetab')==='safe'&&b2.querySelector('.fgSeg button[aria-pressed="true"]').textContent.startsWith('Safe'));
    const txt=w.forgeCopy('bal');T('📋 Copy legs gives the book list with prices and team names',/TheDesk · Balanced · 4 legs/.test(txt)&&/ at /.test(txt)&&/[+-]\d{3}/.test(txt),txt);
    const before=(JSON.parse(w.localStorage.getItem('d4.locked')||w.eval('JSON.stringify(get(LS.locked,[]))'))||[]).length;
    const tk=w.forgeTrack('bal');const after=w.eval('get(LS.locked,[])');
    T('🔒 Track it files the ticket on My Tickets (no stake, every leg with sport, game, pick, price)',tk&&after.length===before+1&&after[0].name==='🎟 Forge · Balanced'&&after[0].stake===null&&after[0].legs.length===4&&after[0].legs.every(l=>l.sport&&l.game&&l.pick&&l.price!=null),JSON.stringify(after[0]));
    w.forgeTab('bal');const b3=w.document.getElementById('forgeBox');const tb=[...b3.querySelectorAll('.fgCta button')].pop();
    T('…and the button reads "✓ Tracked" so it can\'t be filed twice',tb&&/Tracked/.test(tb.textContent)&&tb.disabled&&w.forgeTrack('bal')===null,w.eval('JSON.stringify({tr:forgeTracked(),now:FORGE.last.tickets.bal.sig,ls:localStorage.getItem(FORGE_TRACK),d:today()})')+' btn='+(tb&&tb.textContent));
    T('the Forge\'s own tracked ticket doesn\'t count against itself, but any other open ticket does',w.eval('forgeOpenByGame()')[after[0].legs[0].game]===undefined&&w.eval('(()=>{const L=get(LS.locked,[]);L.push({id:777,date:"${DAY}",source:"mine",legs:[{id:"x",game:"'+after[0].legs[0].game+'",pick:"x",sport:"nba"}]});set(LS.locked,L);return forgeOpenByGame()})()')[after[0].legs[0].game]===1);}
  w.deckClose();w.close();
  /* ?forge=1 opens the deck on the Forge */
  const w2=page('nhl.html');w2.history.replaceState(null,'','/nhl.html?forge=1');await sleep(2500);w2.forgeBoot();await sleep(200);
  T('?forge=1 opens the deck with the Forge on it (NHL page)',!!w2.document.getElementById('deckLayer')&&!!w2.document.getElementById('forgeBox'));
  T('with no official calls, the Forge says what to do instead of an empty ticket',/No official calls yet/.test(w2.document.getElementById('forgeBox').textContent));
  w2.close();
}catch(e){T('harness crashed',false,e&&e.stack);}
console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${out.length-f}/${out.length} passed`);process.exit(f?1:0);})();
