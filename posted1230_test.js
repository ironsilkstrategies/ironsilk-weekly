/* machine v3.5.139 · THE POSTED RECORD (desk-post.js, desk-postseed.js). Dec 29, Chris: "Fix the character pages": The Oracle's page read
   6-1 while the investor report counted 11-8. A character's record is what was posted before its games started, and no later rule moves it.
   1 · the pure pieces: reading a pick, grading it, one page going out, two devices.  2 · the rebuilt part (Nov 13 to Dec 28), character by
   character.  3 · the real machine (nhl.html in jsdom): pages go out, a pick is pulled before its game, the rule changes after another one
   starts, a late call shows up, finals land. The record, the recent results, the list and the records file say what was posted, and every
   list that chooses reads the calls the way it did. */
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');const W=__dirname;
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x===undefined?'':x).slice(0,600)));};
const J=x=>JSON.stringify(x);
/* 1 · pure */
const P=require('./desk-post.js');
T('a moneyline reads its side',J(P.postParse('TOR ML','BOS@TOR'))===J({m:'ml',s:'home',l:null})&&P.postParse('BOS ML','BOS@TOR').s==='away');
T('a spread reads its side and line, pick\'em included',J(P.postParse('BOS +1.5','BOS@TOR'))===J({m:'spread',s:'away',l:1.5})&&P.postParse('TOR -3','BOS@TOR').l===-3&&P.postParse('TOR PK','BOS@TOR').l===0);
T('a total reads over and under',J(P.postParse('Over 6.5','BOS@TOR'))===J({m:'total',s:'over',l:6.5})&&P.postParse('Under 141','A@B').s==='under');
T('school names with symbols read too',P.postParse('W&M +4.5','BGSU@W&M').s==='home'&&P.postParse('TA&M ML','PV@TA&M').s==='home');
T('grades: moneyline, spread, total, push',P.postRes({m:'ml',s:'home'},2,5)===1&&P.postRes({m:'ml',s:'away'},2,5)===0&&P.postRes({m:'spread',s:'away',l:3},20,23)==='p'&&P.postRes({m:'spread',s:'home',l:-1.5},2,3)===0&&P.postRes({m:'total',s:'over',l:59.5},38,10)===0&&P.postRes({m:'total',s:'under',l:48},24,24)==='p');
{const H=36e5,st=new Date(10*H).toISOString(),st2=new Date(20*H).toISOString(),p=(g,k,o)=>({sp:'nhl',game:g,pick:k,price:-120,p:.7,start:st,...o});let L={v:1,days:{}};
  P.postStep(L,'2026-12-31',[{v:'Judge',picks:[p('A@B','B ML'),p('C@D','Over 6'),p('E@F','F -1.5',{start:st2})]}],1*H);
  P.postStep(L,'2026-12-31',[{v:'Judge',picks:[p('A@B','B ML',{price:-135}),p('E@F','F -1.5',{start:st2})]}],2*H);const R=L.days['2026-12-31'].r.Judge;
  T('before the start the newest page wins: the price moves',R['nhl|A@B|ml'].p===-135);T('a pick gone from the page before its game is marked taken off',!!R['nhl|C@D|total'].x);
  P.postStep(L,'2026-12-31',[{v:'Judge',picks:[p('A@B','A ML',{price:200}),p('G@H','H ML')]}],11*H);
  T('after the start nothing about it changes: not the side, not the price',R['nhl|A@B|ml'].k==='B ML'&&R['nhl|A@B|ml'].p===-135&&!R['nhl|A@B|ml'].x);
  T('a call first shown after its game began is never written',!R['nhl|G@H|ml']);T('a later game dropped from the page is taken off',!!R['nhl|E@F|spread'].x);
  P.postStep(L,'2026-12-31',[{v:'Judge',picks:[p('E@F','F -1.5',{start:st2})]}],12*H);T('and comes back if the page puts it back before the start',!R['nhl|E@F|spread'].x);
  const nos={v:1,days:{}};P.postStep(nos,'d',[{v:'V',picks:[p('A@B','B ML',{start:''})]}],1,()=>false);P.postStep(nos,'d',[{v:'V',picks:[]}],2,()=>true);
  T('a pick with no start time on file locks when the desk sees the game begin',!nos.days.d.r.V['nhl|A@B|ml'].x);
  const a={v:1,days:{d:{n:2,t:5,r:{V:{x:{t:5,p:-110},y:{t:3,h:1}}}}}},b={v:1,days:{d:{n:1,t:6,r:{V:{x:{t:4,p:-105},y:{t:4},z:{t:6}}}},e:{n:1,t:1,r:{}}}};const M=P.postMerge(a,b),M2=P.postMerge(b,a);
  T('two devices: every row kept, the later page wins, a result is never lost',M.days.d.r.V.x.p===-110&&M.days.d.r.V.y.h===1&&!!M.days.d.r.V.z&&!!M.days.e&&J(M.days.d.r.V)===J(M2.days.d.r.V)||(M2.days.d.r.V.x.p===-110&&M2.days.d.r.V.y.h===1&&!!M2.days.d.r.V.z&&!!M.days.e),J([M,M2]));}

/* 3 · the machine */
let CLOCK=Date.parse('2026-12-31T10:00:00-06:00');const D='2026-12-31',PUTS=[];
const START={'BOS@TOR':'2026-12-31T18:00:00-06:00','NYR@NJ':'2026-12-31T18:00:00-06:00','CHI@DET':'2026-12-31T19:00:00-06:00','VAN@SEA':'2026-12-31T21:00:00-06:00','LA@ANA':'2026-12-31T13:00:00-06:00'};
const call=(g,v,m,o)=>({id:`nhl|${g}|${D}|${v}|${m}`,sp:'nhl',date:D,game:g,voice:v,market:m,side:'home',line:m==='spread'?-1.5:null,price:-140,pick:g.split('@')[1]+(m==='ml'?' ML':' -1.5'),cf:.72,graded:false,hit:null,...o});
const LED=[call('BOS@TOR','Judge','ml'),call('NYR@NJ','Judge','ml',{price:-150}),call('VAN@SEA','Judge','ml'),call('CHI@DET','Pred','spread',{price:180}),call('LA@ANA','Pred','ml')];
function boot(){let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8').replace(/<script defer src="https[^"]*"[^>]*><\/script>/g,'').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[CLOCK]))}static now(){return CLOCK}}w.Date=FD;
    w.__NO_GRADELOOP__=w.__NO_REOPEN__=w.__NO_BACKFILL__=w.__NO_SYNC_LOOP__=true;
    w.fetch=(u,o)=>{u=String(u);if(/api\.github\.com\/repos\/[^/]+\/[^/]+\/contents\//.test(u)){if(o&&o.method==='PUT'){const b=JSON.parse(o.body);PUTS.push([u.replace(/.*contents\//,''),Buffer.from(b.content,'base64').toString('utf8')]);return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});}
        return Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});}
      if(/api\.github\.com\/repos\//.test(u))return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});
      return Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});};
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>false;w.prompt=()=>null;w.console.warn=()=>{};w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.voices',J(LED));}}).window;}
const w=boot();const E=s=>w.eval(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await wait(2500);try{
  /* 2 · the rebuilt part */
  T('both modules are on every sport page, after the four spots',['nba','nfl','cfb','mlb','nhl','ncaab'].every(p=>{const h=fs.readFileSync(path.join(W,p+'.html'),'utf8');return h.indexOf('min/desk-seat.js')<h.indexOf('min/desk-postseed.js')&&h.indexOf('min/desk-postseed.js')<h.indexOf('min/desk-post.js');}));
  const SEED=JSON.parse(E('JSON.stringify(postSeedRows())')),st=a=>{const r=[a.filter(x=>x.hit===true).length,a.filter(x=>x.hit===false).length,a.filter(x=>x.push).length,+a.reduce((t,x)=>t+x.units,0).toFixed(2)];return r;};
  T('1,121 picks from Nov 13 to Dec 28, every one read and graded',SEED.length===1121&&SEED[0].date==='2026-11-13'&&SEED[SEED.length-1].date==='2026-12-28'&&SEED.every(x=>x.side&&x.graded&&x.voice&&['ml','spread','total'].includes(x.market)),SEED.length);
  T('since Nov 13: 704-416-1, -75.77u',J(st(SEED))===J([704,416,1,-75.77]),J(st(SEED)));
  const X=SEED.filter(x=>x.date>='2026-12-13');T('Dec 13 to 28: 279-76-1, +23.35u',J(st(X))===J([279,76,1,23.35]),J(st(X)));
  const WANT={Sim:[29,7,0,.53],Judge:[78,44,0,-11.08],Coach:[19,23,0,-5.91],'Most common':[22,9,0,5.32],Pred:[11,3,0,5.94],Covers:[51,23,0,-2.48],Trends:[1,3,0,-2.05],Power:[77,50,0,-17.5],Dog:[17,29,1,-13.56],Scout:[100,58,0,-2.34],H_L2e1:[109,57,0,-10.92],H_L3e1:[90,50,0,-.27],H_L5e2:[56,20,0,-.83],Banker:[37,21,0,-5.9],Brain:[7,19,0,-14.73]};
  Object.entries(WANT).forEach(([v,a])=>{const g=st(SEED.filter(x=>x.voice===v));T(`${v}: ${a.join(' / ')}`,J(g)===J(a),J(g));});
  T('each different bet once: 378-267-1, -51.22u over 646 bets',E('(()=>{const O=postOnce(postSeedRows()),s=postStats(O);return[O.length,s.w,s.l,s.pu,s.u].join()})()')==='646,378,267,1,-51.22',E('(()=>{const O=postOnce(postSeedRows()),s=postStats(O);return[O.length,s.w,s.l,s.pu,s.u].join()})()'));

  /* the day: Judge has three official picks up, the Oracle two */
  E(`window.__OK__=['Judge|BOS@TOR','Judge|NYR@NJ','Judge|VAN@SEA','Pred|CHI@DET','Pred|LA@ANA'];isOfficial=x=>window.__OK__.includes(x.voice+'|'+x.game)||(x.date<'${D}');deskGameStart=(sp,g)=>(${J(START)})[g]||'';cbStarted=(sp,g)=>Date.now()>=Date.parse((${J(START)})[g]||'2099-01-01');
    set(LS.ghtoken,'tok');draftNight=()=>{};`);
  const rec0=JSON.parse(E('JSON.stringify([postRec("Judge"),postRec("Pred")])'));
  const pub=async t=>{CLOCK=Date.parse(t);E('PUB_CHAR_MEMO=null;POST_C=null;POST_GT=0');const r=await E('deskPublishPage("Update")');await wait(60);const p=PUTS.filter(x=>x[0].startsWith('public/picks.json')).pop();return{r,F:p?JSON.parse(p[1]):null};};
  const log=v=>JSON.parse(E(`JSON.stringify(((postLog().days['${D}']||{r:{}}).r||{})['${v}']||{})`)),ch=(F,v)=>F.characters.find(c=>c.v===v);
  let o=await pub('2026-12-31T10:00:00-06:00');
  T('the page went out',o.r&&o.r.ok&&!!o.F,J(o.r));
  T('what was on it is written down: three for the Judge, two for the Oracle',Object.keys(log('Judge')).length===3&&Object.keys(log('Pred')).length===2,J([log('Judge'),log('Pred')]));
  T('the page itself keeps them sealed, and the records file never names one',ch(o.F,'Judge').picks.filter(p=>p.hidden).length===3);
  T('the record on the page is the posted one, with its start date, and the older number rides as "form"',ch(o.F,'Judge').record.w===78&&ch(o.F,'Judge').record.l===44&&ch(o.F,'Judge').record.since==='2026-11-13'&&!!ch(o.F,'Judge').form,J(ch(o.F,'Judge').record));
  T('no helper field leaks onto the page',!('recentp' in ch(o.F,'Judge')));
  T('its recent results are the last posted ones',ch(o.F,'Judge').recent.length===12&&ch(o.F,'Judge').recent[0].d==='2026-12-28',J(ch(o.F,'Judge').recent.slice(0,2)));
  /* the Judge drops SEA before its game; the page goes out again */
  E(`window.__OK__=window.__OK__.filter(x=>x!=='Judge|VAN@SEA')`);o=await pub('2026-12-31T12:00:00-06:00');
  T('a pick pulled before its game is taken off',!!log('Judge')['nhl|VAN@SEA|ml'].x&&!log('Judge')['nhl|BOS@TOR|ml'].x);
  /* LA@ANA starts at 1 PM. At 2 PM the rule changes: the Oracle's started pick stops being official, a new call on a started game turns official */
  E(`set(VOICES_KEY,[...get(VOICES_KEY,[]),${J(call('LA@ANA','Judge','ml'))}]);window.__OK__=['Judge|BOS@TOR','Judge|NYR@NJ','Pred|CHI@DET','Judge|LA@ANA'];`);o=await pub('2026-12-31T14:00:00-06:00');
  T('a rule change after the start takes nothing off: ANA stays the Oracle\'s posted pick',log('Pred')['nhl|LA@ANA|ml']&&!log('Pred')['nhl|LA@ANA|ml'].x);
  T('and it stays on the Oracle\'s list for the day',ch(o.F,'Pred').picks.some(p=>p.game==='LA@ANA'&&p.pick==='ANA ML'),J(ch(o.F,'Pred').picks));
  T('a call that turned official after its game began is not on the list and not in the log',!ch(o.F,'Judge').picks.some(p=>p.game==='LA@ANA')&&!log('Judge')['nhl|LA@ANA|ml'],J(ch(o.F,'Judge').picks));
  /* finals: ANA loses 4-1, TOR wins, NJ loses, DET -1.5 wins by two */
  E(`(()=>{const F=allFinals();const put=(g,a,h)=>{F[finalsKey('nhl',g)]={sport:'nhl',a,h,d:'${D}',ts:Date.now()};};put('LA@ANA',4,1);put('BOS@TOR',2,3);put('NYR@NJ',5,2);put('CHI@DET',1,3);put('VAN@SEA',0,6);try{set(LS.finals,F);}catch(e){}window.__F__=F;allFinals=()=>window.__F__;})()`);
  o=await pub('2026-12-31T23:30:00-06:00');const r1=JSON.parse(E('JSON.stringify([postRec("Judge"),postRec("Pred")])'));
  T('the Judge: one win, one loss since this morning; the pulled winner and the late loser count for nothing',r1[0].w-rec0[0].w===1&&r1[0].l-rec0[0].l===1&&Math.abs(r1[0].u-rec0[0].u-(100/140-1))<.011,J([rec0,r1]));
  T('the Oracle: the pick the new rule dropped is still its loss, and DET -1.5 its win at +180',r1[1].w-rec0[1].w===1&&r1[1].l-rec0[1].l===1&&Math.abs(r1[1].u-rec0[1].u-.8)<.011,J([rec0,r1]));
  T('the page says the same',ch(o.F,'Pred').record.w===r1[1].w&&ch(o.F,'Pred').record.l===r1[1].l);
  /* any rule at all, a month later */
  E(`isOfficial=()=>false;POST_C=null;`);T('switch every official rule off and the records don\'t move',E('JSON.stringify([postRec("Judge"),postRec("Pred")])')===J(r1));
  E(`isOfficial=()=>true;POST_C=null;`);T('or call everything official: they still don\'t',E('JSON.stringify([postRec("Judge"),postRec("Pred")])')===J(r1));
  T('was it posted? the started pick yes, the pulled one no, the late one no',E(`(()=>{const V=get(VOICES_KEY,[]),f=(v,g)=>postWas(V.find(x=>x.voice===v&&x.game===g));return[f('Pred','LA@ANA'),f('Judge','VAN@SEA'),f('Judge','LA@ANA')].join()})()`)==='true,false,false');
  /* the readers */
  T('Records, Ideology and Telegram read it',E(`(()=>{const a=recStats(recShown('all','off').filter(x=>x.voice==='Pred')),b=cmdRec([],'Pred',60);return[a.w,a.l,b.w,b.l].join()})()`)===[r1[1].w,r1[1].l,r1[1].w,r1[1].l].join(),E(`JSON.stringify([recStats(recShown('all','off').filter(x=>x.voice==='Pred')),cmdRec([],'Pred',60)])`));
  T('the character card lists every one of its picks, by day, with the running count',E(`/Every official pick, as posted \\(16\\)/.test(ideoCardHtml('Pred'))&&/LA@ANA/.test(postListHtml('Pred'))&&/running/.test(postListHtml('Pred'))`),E(`postCardHtml('Pred')`));
  T('what chooses still asks today\'s rule: the lane records tickets are built on come from the ledger, not the log',/recPool\(.all.,.off.\)\.forEach/.test(E('deskLaneRec.toString()'))&&/recPool\(.all.,.off.\)/.test(E('strengthPlays.toString()'))&&/isOfficial\(\w+\)/.test(E('bkRunWeek.toString()')));
  /* the records file */
  E(`set('d4.offlogpub',{})`);await E('postPublish(true)');const rf=PUTS.filter(x=>x[0].startsWith('public/records.json')).pop(),RF=rf&&JSON.parse(rf[1]);
  T('the records file goes out for the public app: 1,125 picks, all from games that have started',!!RF&&RF.rows.length===1125&&RF.from==='2026-11-13'&&RF.rows.every(x=>x.length===8)&&RF.ch.length===15&&RF.ch.some(c=>c[1]==='The Grinder'),RF&&J([RF.rows.length,RF.ch]));
  T('the pulled pick is not in it',!!RF&&!RF.rows.some(x=>x[0]===D&&x[3]==='VAN@SEA'));
  {const at=Date.parse('2026-12-31T10:05:00-06:00'),c=CLOCK;CLOCK=at;E(`POST_C=null`);const n=E(`(()=>{const L=postLog(),K=JSON.parse(JSON.stringify(L));Object.values(K.days['${D}'].r).forEach(R=>Object.values(R).forEach(o=>{delete o.h;}));const G=get;let r;try{get=function(k,d){return k===POST_KEY?K:G.apply(this,arguments);};POST_C=null;POST_GT=Date.now();r=postFile().rows.filter(x=>x[0]==='${D}').length;}finally{get=G;POST_C=null;}return r;})()`);CLOCK=c;T('and in the morning, before any of them starts, today isn\'t in it at all',n===0,n);}
  /* sync */
  T('the synced log merges row by row',E(`(()=>{const L=postLog(),O={v:1,days:{'2027-01-01':{n:1,t:1,r:{Judge:{'nhl|A@B|ml':{s:'home',k:'B ML',p:-110,t:1}}}}}};const M=syncMergeVal(POST_KEY,{t:5,v:L},{t:9,v:O},{});return!!M.days['${D}']&&!!M.days['2027-01-01'];})()`));
  /* ── parlays (Dec 30): every settled ticket since Nov 13, a unit each, kept after the saved list lets go of it ── */
  {const P=require('./desk-post.js');T('a ticket as a row: the price is its legs\' product, a push drops its leg, a waiting one is no row',J(P.postParRow({done:true,won:true,legs:[{price:-110,hit:true},{price:150,hit:true},{price:-200,push:true}]}))==='["w",3.773,2,0]'&&J(P.postParRow({done:true,won:false,legs:[{price:-110,hit:true},{price:-110,hit:false}]}))==='["l",-1,1,1]'&&P.postParRow({legs:[{price:-110}]})===null&&P.postParRow({done:true,legs:[{price:-110,push:true}]})[0]==='p');
   T('two devices keep every ticket, and the one written first stays',J(P.postParMerge({v:1,r:{a:['w',1,2,0]}},{v:1,r:{a:['l',-1,1,1],b:['l',-1,0,2]}}).r)==='{"a":["w",1,2,0],"b":["l",-1,0,2]}');
   T('the lane of a pick: league, bet, favorite or underdog by the price or the line, over or under',P.postLane({sp:'nhl',market:'ml',price:-120})==='nhl|ml|fav'&&P.postLane({sp:'nhl',market:'ml',price:130})==='nhl|ml|dog'&&P.postLane({sp:'nba',market:'spread',line:3.5,price:-110})==='nba|spread|dog'&&P.postLane({sp:'nba',market:'total',side:'under',price:-110})==='nba|total|under');}
  const tot=E(`JSON.stringify([...new Set([...postParAll().keys()].map(k=>k.split('|')[1]))].reduce((o,v)=>{const q=postParSum(v);o.w+=q.w;o.l+=q.l;o.u+=q.u;return o;},{w:0,l:0,u:0}))`);T('the rebuilt tickets: 171–276 since Nov 13, −62.1u, the 50 shown on the wrong side left out',(x=>x.w===171&&x.l===276&&Math.abs(x.u+62.1)<0.1)(JSON.parse(tot))&&E(`[...postParAll().values()].filter(r=>r[0]==='x').length`)===50,tot);
  const tick=(won)=>`{legs:[{sp:'nhl',game:'A@B',pick:'B ML',price:-110,hit:true},{sp:'nhl',game:'C@D',pick:'D ML',price:-110,hit:${won}}],done:true,won:${won}}`;
  const b0=JSON.parse(E(`JSON.stringify(postParSum('Pred'))`)),j0=E(`JSON.stringify(postPar('Judge'))`);E(`set(CPAR_KEY,{'2026-11-13':{locked:true,by:{Judge:${tick(true)}}},'2026-12-29':{locked:true,by:{Pred:${tick(true)}}},'2026-12-30':{locked:true,by:{Pred:{legs:[{price:-110}]}}}});POST_PC=null;`);await wait(50);
  const b1=JSON.parse(E(`JSON.stringify(postParSum('Pred'))`)),jq=E(`JSON.stringify(postPar('Judge'))`);T('a ticket that has settled since counts right away, a waiting one doesn\'t, and an old one can\'t be written over',b1.w===b0.w+1&&b1.l===b0.l&&j0===jq&&Math.abs(b1.u-b0.u-2.645)<0.02,J([b0,b1,jq]));
  T('it is written to the log once, and stays when the saved list drops the day',E(`postParSave()`)===1&&E(`(()=>{set(CPAR_KEY,{});POST_PC=null;return postParSum('Pred').w;})()`)===b1.w&&E(`postParSave()`)===0,E(`JSON.stringify(postParLog())`));
  T('the page gets both records since Nov 13, and the ticket rooms count the same tickets',E(`(()=>{const F=publicFeedCore(false),c=F.characters.find(x=>x.v==='Pred'),q=postPar('Pred');return c&&c.par&&c.par.since==='2026-11-13'&&c.par.game.w===q.game.w&&c.par.suit.l===q.suit.l&&cparRecord('Pred').w===q.game.w&&cparRecord('Pred',true).w===q.suit.w&&cpxRecord('Judge').w===postPar('Judge').props.w;})()`)===true);
  T('best lanes: most units first, and the lanes add up to the record',E(`(()=>{const L=postLanes('H_L3e1'),r=postRec('H_L3e1'),s=L.reduce((a,x)=>[a[0]+x.w,a[1]+x.l,a[2]+x.u],[0,0,0]);return L[0].k==='ncaaf|total|over'&&L.every((x,i)=>!i||L[i-1].u>=x.u)&&s[0]===r.w&&s[1]===r.l&&Math.abs(s[2]-r.u)<0.1;})()`)===true,E(`JSON.stringify(postLanes('H_L3e1').slice(0,3))`));
  T('the character\'s card on the machine has both records with units and its best lanes',E(`/Official picks[^]*?🎟 Parlays[^]*?Best lanes, by units on official picks/.test(postCardHtml('Scout'))&&/🎟/.test(ideoCardHtml('Scout').split('</summary>')[0])`)===true,E(`postCardHtml('Scout').slice(0,400)`));
  }catch(e){T('no exception',false,e.stack);}
  console.log(`\n${pass} pass / ${fail} fail`);process.exit(fail?1:0);})();
