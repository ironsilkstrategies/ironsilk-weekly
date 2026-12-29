/* machine v3.5.138 · Dec 29, 2:41 PM, Chris: "I don't know why I have to have the opening line for these picks to be eligible but I want to
   modify it in some way that it's not taken off just because we don't have the opening lines". A basketball total with no opening line goes by
   the first number any of his books showed (desk-seat.js, spot 'first'), under its own record and called an estimate; a game with no opener gets
   a plain line in the Evaluation audit; everything with an opener, and the other three spots, is as it was. */
const fs=require('fs'),path=require('path');const WD=process.env.DESK_DIR||__dirname;let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x==null?'':x).slice(0,700)));};const J=x=>JSON.stringify(x);
/* ══ 1 · the rule (plain Node) ══ */
const S=require(path.join(WD,'desk-seat.js'));const B=(price,line)=>({price,line});
const sim=p=>({over:()=>p,mg:0});const base={sp:'nba',a:'MIA',h:'LAL',L:{ov:B(-110,221),un:B(-110,221)},ln:{tot:221},sim:sim(0.70),fc:{tot:229.5,mg:0,n:20},hrs:20};
const op=o=>S.seatSpots({...base,op:{tot:220.5},...o}),fst=o=>S.seatSpots({...base,op:{},fst:{line:220.5,h:22},...o});const miss=(R,r)=>(R.near.find(x=>x.r===r)||{}).miss||'';
{ const R=op({fst:{line:215,h:30}});T('an opening line on file is what counts, whatever the first number was: same seat, same words, no stand-in',J(R)===J({seats:[{r:'open',m:'total',sd:'over',line:221,price:-110,p:0.57,ev:6,x:{o:220.5,g:19,mv:0.5}}],near:[],trial:[]}),J(R));
  T('no opening line: the first number out takes its place, as its own spot at its own estimate',J(fst({}))===J({seats:[{r:'first',m:'total',sd:'over',line:221,price:-110,p:0.54,ev:1.5,x:{o:220.5,g:19,mv:0.5}}],near:[],trial:[],noop:'seat'}),J(fst({})));
  T('…it ranks behind every other spot',S.seatPick([{sp:'nba',game:'a@b',ev:1.5,on:9,price:-105},...[3,3.5,4].map((ev,i)=>({sp:'nhl',game:'g'+i+'@h',ev,on:0,price:-150}))]).length===3&&fst({}).seats[0].ev<3);
  T('…and still needs both forecasts 15+ off it: 13 is a near miss that says so',/no opening line, and both forecasts are 13 points off the first number out \(220\.5\): the spot starts at 15/.test(miss(fst({sim:sim(0.63)}),'first'))&&fst({sim:sim(0.63)}).noop==='near',miss(fst({sim:sim(0.63)}),'first'));
  T('…14+ hours out, like the opener',!fst({hrs:9}).seats.length&&/no opening line, so it goes by the first number out \(220\.5\): too late for this one/.test(miss(fst({hrs:9}),'first'))&&!fst({hrs:null}).seats.length);
  const mv=fst({L:{ov:B(-110,222),un:B(-110,222)},ln:{tot:222}});T('…with the number still within a point of it',!mv.seats.length&&/first number out 220\.5, now 222: this one only counts at that first number/.test(miss(mv,'first')),miss(mv,'first'));
  T('…a book far from the feed is a wrong number here too',/one of them is wrong/.test(miss(fst({ln:{tot:230}}),'first')));
  T('…forecasts that disagree: no spot, and the game is counted as checked',!fst({sim:sim(0.3)}).seats.length&&fst({sim:sim(0.3)}).noop==='far');
  T('…a team with under 3 games on file has no forecast, and that is said',!fst({fc:{tot:229.5,mg:0,n:2}}).seats.length&&fst({fc:{tot:229.5,mg:0,n:2}}).noop==='thin');
  T('…no first number either: nothing to go by',J(S.seatSpots({...base,op:{},fst:null}))===J({seats:[],near:[],trial:[],noop:'none'}));
  T('the first number means nothing to football and hockey',J(S.seatSpots({sp:'nfl',a:'CLE',h:'BAL',div:false,L:{ov:B(-110,44),un:B(-110,44)},fst:{line:30,h:40}}))===J({seats:[],near:[],trial:[]}));
  const F=S.SEATS.first;T('its record is its own estimate, never the opener\'s 967-699',F.est===1&&F.kin==='open'&&/750-646/.test(F.long)&&/estimate/i.test(F.long)&&!/967|699/.test(F.rec+F.long)&&Math.round(750/1396*100)===54&&/967-699/.test(S.SEATS.open.rec));
  const bad=Array.from({length:42},(_,i)=>({k:'k'+i,d:'2026-12-01',r:'first',h:i%3===0?1:0,u:i%3===0?0.8:-1}));T('it benches on its own record, and that never benches the opener\'s spot',S.seatBenched(bad,'first','2026-12-29')&&!S.seatBenched(bad,'open','2026-12-29')); }
/* ══ 2 · on the machine: the real NBA page, no openers on the feed ══ */
const {JSDOM,VirtualConsole}=require('jsdom');let html=fs.readFileSync(path.join(WD,'nba.html'),'utf8').replace(/<script defer src="https[^"]*"[^>]*><\/script>/g,'').replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8').replace(/<\/script/g,'<\\/script')}</script>`);
const at=s=>Date.parse(s);let NOW=at('2026-12-29T12:00:00-06:00');
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}}w.Date=FD;
  w.__NO_GRADELOOP__=w.__NO_BACKFILL__=w.__NO_SYNC_LOOP__=w.__NO_REOPEN__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');}}).window;
setTimeout(()=>{try{const E=s=>w.eval(s),P=s=>JSON.parse(E(`JSON.stringify(${s})`)),D='2026-12-30',fresh=()=>E(`try{RO_CACHE.clear?RO_CACHE.clear():Object.keys(RO_CACHE).forEach(k=>delete RO_CACHE[k]);}catch(e){}'ok'`);
  /* lines on file: the newest number is the one to bet, the first one is remembered */
  const put=(rows)=>{E(`bbPutLines(bbC('nba'),${J(rows)})`);fresh();},row=(line,src,t,o)=>['over','under'].map(side=>({away:'MIA',home:'LAL',game:'MIA@LAL',gid:'9',date:D,market:'total',side,line,price:-110,src,capturedAt:at(t),...o}));const lines=()=>P(`bbLinesOn(bbC('nba'),'${D}').filter(x=>x.market==='total'&&x.side==='over')`);
  put(row(220.5,'mine','2026-12-29T09:00:00-06:00'));put(row(221.5,'mine','2026-12-29T10:00:00-06:00'));put(row(221,'mine','2026-12-29T11:00:00-06:00'));
  { const L=lines();T('three pastes of one total: one row at the newest number, with the first one and its time beside it',L.length===1&&L[0].line===221&&L[0].l0===220.5&&L[0].t0===at('2026-12-29T09:00:00-06:00'),J(L)); }
  put(row(222,'espn','2026-12-29T10:30:00-06:00'));T('the first number is the earliest any source showed',J(P(`seatFirst('nba','MIA@LAL','${D}')`))===J({op:null,first:{line:220.5,ts:at('2026-12-29T09:00:00-06:00')}}),E(`JSON.stringify(seatFirst('nba','MIA@LAL','${D}'))`));
  put([{away:'MIA',home:'LAL',game:'MIA@LAL',gid:'9',date:D,market:'spread',side:'home',line:-3,price:-110,src:'mine',capturedAt:at('2026-12-29T09:00:00-06:00')}]);put([{away:'MIA',home:'LAL',game:'MIA@LAL',gid:'9',date:D,market:'spread',side:'home',line:-4,price:-110,src:'mine',capturedAt:at('2026-12-29T10:00:00-06:00')}]);
  T('…only totals carry it',P(`bbLinesOn(bbC('nba'),'${D}').filter(x=>x.market==='spread')`).every(x=>x.l0===undefined&&x.t0===undefined&&x.line===-4));
  T('ESPN\'s own listing carries the opening total too, and it is read when it\'s there',E(`(bbOddsFromEspn({odds:[{overUnder:221.5,overOdds:-110,underOdds:-110,total:{over:{open:{line:'o219.5'},close:{line:'o221.5',odds:'-110'}},under:{close:{odds:'-110'}}}}]})||{}).openTot`)===219.5&&E(`(bbOddsFromEspn({odds:[{overUnder:221.5,overOdds:-110,underOdds:-110}]})||{}).openTot`)==null);
  /* the board, the night before: run at 9:05 PM on the 29th for the 30th */
  NOW=at('2026-12-29T21:05:00-06:00');E(`localStorage.setItem('d4.slateflip',JSON.stringify('${D}'));TODAY_T=0`);fresh();
  E(`(()=>{const tm=a=>({abbr:a,name:a});const g=(id,a,h,st)=>({id,espnId:id,start:st||'2026-12-31T02:00Z',__date:'${D}',away:tm(a),home:tm(h),abstract:'pre',status:'Scheduled'});
    const G=[g('9','MIA','LAL'),g('8','BOS','NYK'),g('7','CHI','ATL'),g('6','DEN','UTAH')];window.sportGames=sportGames=sp=>sp==='nba'?G:[];const V=l=>({ov:{price:-110,line:l},un:{price:-110,line:l}});window.__LN__={'MIA@LAL':V(221),'BOS@NYK':V(230),'CHI@ATL':V(225)};
    voicesLines=(sp,g)=>window.__LN__[g.away.abbr+'@'+g.home.abbr]||{};const s=(id,p)=>({id,over:()=>p,margin:0});window.sportSims=sportSims=sp=>sp==='nba'?{9:s('9',0.70),8:s('8',0.55),7:s('7',0.70)}:{};window.characterCalls=characterCalls=()=>[];
    seatRate=()=>({});seatForecast=(R,a)=>({tot:a==='MIA'?229.5:a==='BOS'?231:234,mg:0,n:a==='CHI'?2:20});
    oracleStore({ts:Date.now(),g:{'nba|MIA@LAL|${D}':{sp:'nba',a:'MIA',h:'LAL',st:'2026-12-31T02:00Z',ln:{tot:221}}}});})()`);
  put(row(230.5,'mine','2026-12-29T09:00:00-06:00',{away:'BOS',home:'NYK',game:'BOS@NYK',gid:'8'}));put(row(225,'mine','2026-12-29T09:00:00-06:00',{away:'CHI',home:'ATL',game:'CHI@ATL',gid:'7'}));
  const snap=()=>{E(`(()=>{const Z=seatSnap('nba',null);const T={d:today(),by:{nba:{ts:Date.now(),picks:[],games:[],seats:Z.seats,seatNear:Z.near,seatTrial:Z.trial,seatg:Z.g,seatNo:Z.no}}};set(TC_KEY,T);})()`);fresh();return P(`get(TC_KEY,{}).by.nba`);};
  let N=snap();T('the night before, no openers on the feed: the total that fits takes a seat off the first number',E(`today()`)===D&&N.seats.length===1&&N.seats[0].r==='first'&&N.seats[0].pick==='Over 221'&&N.seats[0].x.o===220.5,J(N));
  T('…and every game with no opener is accounted for: fits, checked, too few games, no number up',J(N.seatNo)===J([['MIA@LAL','seat'],['BOS@NYK','far'],['CHI@ATL','thin'],['DEN@UTAH','noline']]),J(N.seatNo));
  const audit=()=>{const el=w.document.createElement('div');el.innerHTML=E('evalAuditHtml()');return el.textContent.replace(/\s+/g,' ');};const A=audit();
  T('the audit says so in one plain line',/No opening total on 4 games: 2 go by the first number out instead; 1 isn't forecast, a team has under 3 games on file; 1 has no total up on any of your books yet\./.test(A),A);
  { const K=P(`(()=>{const G=sportGames;window.sportGames=sportGames=()=>[];const Z=seatSnap('nba',get(TC_KEY,{}).by.nba);window.sportGames=sportGames=G;return Z;})()`);T('…a page that hasn\'t loaded the slate keeps it',K.no.length===4&&K.seats.length===1,J(K.no)); }
  const b=P(`best5Build()`);T('the Best 3 is that one pick at the estimate, no filler',b.top3.length===1&&b.top3[0].pick==='Over 221'&&b.top3[0].seat.r==='first'&&b.top3[0].p===0.54&&!b.top3[0].fill,J(b.top3));
  const x=J({sp:'nba',game:'MIA@LAL',price:-110,p:0.54,seat:{r:'first',x:{o:220.5}}}),say=E(`seatSay(${x})+' '+seatNeed(${x})+' '+SEAT_TAKE.Sim.map(f=>f(${x})).join(' ')`),pub=P(`seatPub(${x})`);
  T('every line about it says first number and estimate, never opener or a hit rate',/first number out on this total was 220\.5/.test(say)&&/The estimate for this spot is 54%/.test(say)&&!/opened|opening|has hit|967/.test(say),say);
  T('…and gets past the public word filter',E(`PUB_SCRUB.test(${J(say+pub.txt+pub.rec)})`)===false&&!/15 points|two separate forecasts|14\+/.test(J(pub)));
  T('the public feed marks it an estimate; the other spots carry no such mark',pub.est===true&&pub.k==='first'&&P(`seatPub({sp:'nba',game:'MIA@LAL',seat:{r:'open',x:{o:220.5}}})`).est===undefined&&/750-646/.test(pub.rec),J(pub));
  T('the card\'s heading only claims a record for spots that have one',E(`b3HeadTxt({d:today()},[{seat:{r:'first'}}])`)==='each one is a spot tested on years of games, no filler'&&E(`b3HeadTxt({d:today()},[{seat:{r:'open'}}])`)==='each one is a spot with years of results behind it, no filler');
  /* the real opener lands: it takes over */
  E(`(()=>{const F=oracleIdx();F.g['nba|MIA@LAL|${D}'].op={tot:225.5};oracleStore(F);})()`);fresh();N=snap();T('once the opening line is on file, it decides again',!N.seats.some(q=>q.r==='first')&&!N.seatNo.some(q=>q[0]==='MIA@LAL'),J(N));
  E(`(()=>{const F=oracleIdx();delete F.g['nba|MIA@LAL|${D}'].op;oracleStore(F);})()`);put(row(221,'espn','2026-12-29T20:00:00-06:00',{op:220.5}));N=snap();T('…and so does ESPN\'s own opener on the phone, before the feed has it',N.seats.length===1&&N.seats[0].r==='open'&&N.seats[0].p===0.57,J(N.seats));
  E(`(()=>{const A=get(bbC('nba').shots,{});A['${D}'].forEach(r=>{delete r.op;});set(bbC('nba').shots,A);})()`);fresh();N=snap();T('(back to no opener)',N.seats.length===1&&N.seats[0].r==='first',J(N.seats));
  /* its own switch, and the spot it stands in for */
  E(`seatSet('first',false)`);T('switched off by itself: the stand-in sits, the opener\'s spot plays on',E(`seatLive('first')`)===false&&E(`seatLive('open')`)===true&&!P(`best5Build()`).top3.length);
  E(`seatSet('first',true);seatSet('open',false)`);T('switch the opener\'s spot off and its stand-in sits too',E(`seatLive('first')`)===false&&E(`seatLive('open')`)===false);E(`seatSet('open',true)`);T('…back on, both play',E(`seatLive('first')`)&&E(`seatLive('open')`));
  const Hh=E(`seatTableHtml()+seatLogHtml()`);T('the panel lists it under the spot it stands in for, with its own switch',/↳ Off the first number/.test(Hh.replace(/<[^>]+>/g,''))&&/seatSet\('first'/.test(Hh)&&/an estimate on 2007 to 2022 games/.test(Hh));
  /* taken the night before, it outlives the next day's run like the opener's spot */
  E(`(()=>{const T=get(TC_KEY,{});const S=best5Build();set(BEST5_KEY,{...S,d:today(),locked:false});const x=S.top3[0];T.by.nba.seats=[];set(TC_KEY,T);set('d4.b3keep',{d:today(),keys:['nba|MIA@LAL|Over 221'],early:[x]});})()`);fresh();
  { const k=P(`best5Build()`);T('taken the night before, a re-run in the morning keeps it',k.top3.length===1&&k.top3[0].seat.r==='first',J(k.top3)); }
  E(`seatSet('first',false)`);T('…unless it was switched off since',!P(`best5Build()`).top3.length);E(`seatSet('first',true)`);
}catch(e){T('no crash',false,e.stack);}
(async()=>{ /* ══ 3 · the public card ══ */
  const C=await import(path.join(WD,'desk/card.js'));const est=C.ringHtml(0.54,{est:true}),rec=C.ringHtml(0.57,{});
  T('the public ring reads Estimate for this spot and Hit rate for the others',/<small>Estimate<\/small>/.test(est)&&/An estimate puts bets in this spot at 54%/.test(est)&&!/Hit rate|have hit/.test(est)&&/<small>Hit rate<\/small>/.test(rec)&&/have hit 57% of the time/.test(rec));
  T('the video says estimate too',/sp\.est \? `The estimate for this spot is/.test(fs.readFileSync(path.join(WD,'desk/studio.js'),'utf8')));
  console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();},3500);
