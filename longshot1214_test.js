/* v3.5.85 · Dec 14, Chris: "I got 6 open tickets on the machine but on the public app it's only showing 5". A LongShot counts as sent
   only once the server takes the card; a send that doesn't land tries again, and again when the machine comes back on screen. */
const fs=require('fs'),vm=require('vm');let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;}else{fail++;console.log('FAIL',m);}};
const core=fs.readFileSync(__dirname+'/desk-core.js','utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a);if(i<0)throw new Error('missing '+a);return s.slice(i,s.indexOf(b,i));};
const nudge=cut(core,'let FOUNDER_NUDGE','async function publishAuto(');
const put=cut(core,'async function deskCardPut(','\n/* auto-publish');
const sig=cut(core,'function deskCardSig(','\nasync function deskCardPut(');
function world(o){const store={'d4.locked':o.locked||[]};const calls={put:[],pub:0,toast:[]};let timers=[];const net={mode:'ok'};const L={};
  const doc={visibilityState:'visible',addEventListener:(e,f)=>{L[e]=f;}};
  const W={console,JSON,Date,Math,Set,Array,String,Promise,localStorage:{getItem:()=>null},LS:{locked:'d4.locked',ghtoken:'d4.gh'},SYNC:{token:'d4.sync'},
    location:{search:o.search||''},window:{},document:doc,get:(k,d)=>k in store?store[k]:d,set:(k,v)=>{store[k]=v;return true;},
    today:()=>o.today,dayShift:(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);},
    best5State:()=>o.S,PUB_FOUNDER_MEMO:{x:1},DESK_CHAT:'https://chat.test',
    publicFeedCore:()=>({today:o.S&&o.S.locked?{d:o.S.d}:null,founder:{tix:(store['d4.locked']||[]).map(t=>({id:t.id}))}}),
    fetch:async(u,i)=>{calls.put.push(JSON.parse(i.body));if(net.mode==='down')throw new Error('offline');if(net.mode==='500')return{ok:false,status:500};return{ok:true,status:200};},
    publishAuto:async()=>{calls.pub++;},deskToast:m=>calls.toast.push(m),
    setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimeout:()=>{timers=[];}};
  store['d4.gh']='tok';vm.createContext(W);vm.runInContext(sig+put+nudge,W);
  const run=async()=>{const T=timers;timers=[];for(const t of T)await t.f();return T.map(t=>t.ms);};
  return{W,store,calls,run,net,doc,L,timers:()=>timers};}
const tk=(id,legs=3)=>({id,imported:true,source:'mine',legs:Array.from({length:legs},(_,i)=>({pick:'L'+i,price:150}))});
const S={locked:true,d:'2026-12-14'};
(async()=>{
  /* 1 · the send drops (no signal): it is NOT marked sent, and tries again until it lands */
  { const w=world({today:'2026-12-14',S,locked:[tk('a'),tk('b'),tk('c'),tk('d'),tk('e')]});await w.run();
    w.net.mode='down';w.store['d4.locked']=[tk('f',13),...w.store['d4.locked']];w.W.founderNudge();
    let ms=await w.run();ok(ms[0]===3000,'first send a few seconds after the paste');
    ok(w.calls.put.length===1,'the send went out once');ok(!vm.runInContext('FOUNDER_NUDGE.k',w.W).includes('"f"'),'a dropped send is not counted as sent');
    ok(w.calls.toast.some(m=>/didn’t reach the app yet \(no connection\)\. Trying again/.test(m)),'the founder is told it didn\'t land and why');
    ok(w.calls.pub===1,'the page publish still runs');
    ms=w.timers().map(t=>t.ms);ok(ms.length===1&&ms[0]===20e3,'tries again in 20 seconds');
    w.net.mode='500';ms=await w.run();ok(w.calls.put.length===2,'second try');ok(w.timers()[0]&&w.timers()[0].ms===60e3,'then a minute');
    ok(w.calls.toast.filter(m=>/Trying again/.test(m)).length===1,'one warning, not one per try');
    await w.run();ok(w.timers()[0]&&w.timers()[0].ms===180e3,'then 3 minutes');await w.run();ok(w.timers()[0]&&w.timers()[0].ms===300e3,'then every 5 minutes');
    w.net.mode='ok';await w.run();ok(w.calls.put.length===5,'the fifth try goes out');
    ok(w.calls.put[4].card.founder.tix.length===6,'with all 6 LongShots');
    ok(vm.runInContext('FOUNDER_NUDGE.k',w.W).includes('"f"')&&vm.runInContext('FOUNDER_NUDGE.n',w.W)===0,'now counted as sent');
    ok(w.calls.toast.some(m=>/LongShot reached the app/.test(m)),'the founder sees it landed');ok(w.timers().length===0,'no more tries');
    w.W.founderNudge();await w.run();ok(w.calls.put.length===5,'no resend once it landed'); }
  /* 2 · the machine goes off screen mid-retry: back on screen, it tries right away */
  { const w=world({today:'2026-12-14',S,locked:[tk('a')]});await w.run();
    w.net.mode='down';w.store['d4.locked']=[tk('f',13),tk('a')];w.W.founderNudge();await w.run();ok(w.calls.put.length===1,'dropped');
    ok(typeof w.L.visibilitychange==='function','listens for the machine coming back on screen');
    w.net.mode='ok';w.L.visibilitychange();const ms=w.timers().map(t=>t.ms);ok(ms.length===1&&ms[0]===1500,'back on screen: tries in a second and a half (the 20 s wait is replaced)');
    await w.run();ok(w.calls.put.length===2&&vm.runInContext('FOUNDER_NUDGE.n',w.W)===0,'landed');
    w.L.visibilitychange();ok(w.timers().length===0,'nothing pending: coming on screen sends nothing'); }
  /* 3 · a newer paste during a retry: the newest list goes, once */
  { const w=world({today:'2026-12-14',S,locked:[tk('a')]});await w.run();
    w.net.mode='down';w.store['d4.locked']=[tk('f'),tk('a')];w.W.founderNudge();await w.run();
    w.net.mode='ok';w.store['d4.locked']=[tk('g'),tk('f'),tk('a')];w.W.founderNudge();const ms=w.timers().map(t=>t.ms);ok(ms.length===1&&ms[0]===3000,'a new paste replaces the pending retry');
    await w.run();ok(w.calls.put.length===2&&w.calls.put[1].card.founder.tix.length===3,'the newest list goes');ok(w.timers().length===0,'and stops'); }
  /* 4 · nothing to ride (two-day-old card): marked done, no retries */
  { const w=world({today:'2026-12-16',S,locked:[tk('a')]});await w.run();w.store['d4.locked']=[tk('h'),tk('a')];w.W.founderNudge();await w.run();
    ok(w.calls.put.length===0&&w.timers().length===0&&w.calls.pub===1,'no card to ride: page only, no retry loop'); }
  /* 5 · bg frames don't listen */
  { const w=world({today:'2026-12-14',S,locked:[],search:'?bg=1'});ok(!w.L.visibilitychange,'bg frame adds no listener'); }
  /* the list is stamped when it is built */
  ok(/return\{tix,rec,at:Date\.now\(\)\};\}/.test(core),'the LongShot list carries when it was built');
  const mc=fs.readFileSync(__dirname+'/min/desk-core.js','utf8');ok(mc.includes('LongShot reached the app')&&mc.includes('visibilitychange'),'min/desk-core.js rebuilt');
  console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();
