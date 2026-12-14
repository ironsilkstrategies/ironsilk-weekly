/* v3.5.82 · a LongShot goes to the app a few seconds after it's pasted (Dec 13, Chris: "the machine not instantly sending my long shots to the public app") */
const fs=require('fs'),vm=require('vm');let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;}else{fail++;console.log('FAIL',m);}};
const core=fs.readFileSync(__dirname+'/desk-core.js','utf8'),sh=fs.readFileSync(__dirname+'/shared.js','utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a);if(i<0)throw new Error('missing '+a);return s.slice(i,s.indexOf(b,i));};
const nudge=cut(core,'let FOUNDER_NUDGE','async function publishAuto(');
const put=cut(core,'async function deskCardPut(','\n/* auto-publish');
const sig=cut(core,'function deskCardSig(','\nasync function deskCardPut(');
function world(o){const store={'d4.locked':o.locked||[]};const calls={put:[],pub:0,toast:[]};let timers=[];
  const W={console,JSON,Date,Math,Set,Array,String,Promise,localStorage:{getItem:()=>null},LS:{locked:'d4.locked',ghtoken:'d4.gh'},SYNC:{token:'d4.sync'},
    location:{search:o.search||''},window:{},get:(k,d)=>k in store?store[k]:d,set:(k,v)=>{store[k]=v;return true;},
    today:()=>o.today,dayShift:(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);},
    best5State:()=>o.S,PUB_FOUNDER_MEMO:{x:1},DESK_CHAT:'https://chat.test',
    publicFeedCore:()=>({today:o.S&&o.S.locked?{d:o.S.d}:null,founder:{tix:(store['d4.locked']||[]).map(t=>({id:t.id}))}}),
    fetch:async(u,i)=>{calls.put.push(JSON.parse(i.body));return{ok:true,status:200};},
    publishAuto:async()=>{calls.pub++;},deskToast:m=>calls.toast.push(m),
    setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length;},clearTimeout:()=>{}};
  store['d4.gh']='tok';vm.createContext(W);vm.runInContext(sig+put+nudge,W);
  const run=async()=>{const T=timers;timers=[];for(const t of T)await t.f();};
  return{W,store,calls,run};}
const tk=(id,legs=3,extra={})=>({id,imported:true,source:'mine',legs:Array.from({length:legs},(_,i)=>({pick:'L'+i,price:150})),...extra});
(async()=>{
  /* 1 · card frozen today: a new LongShot puts the members' card within seconds and publishes the page */
  { const w=world({today:'2026-12-13',S:{locked:true,d:'2026-12-13'},locked:[tk('ext1')]});await w.run();   /* load: remembers what's there */
    ok(vm.runInContext('FOUNDER_NUDGE.k',w.W).includes('ext1'),'load remembers the tickets');
    w.W.founderNudge();ok(w.calls.put.length===0,'nothing sent when nothing changed');
    w.store['d4.locked']=[tk('ext2'),tk('ext1')];w.W.founderNudge();ok(w.calls.put.length===0,'waits a moment (more legs may still be coming)');
    await w.run();ok(w.calls.put.length===1,'members\' card put once');ok(w.calls.put[0]&&w.calls.put[0].card.founder.tix.length===2,'the card carries the new LongShot');
    ok(w.calls.put[0]&&w.calls.put[0].card.today.d==='2026-12-13','today\'s card');ok(w.calls.pub===1,'public page publish runs too');
    ok(w.calls.toast.some(m=>/LongShot sent/.test(m)),'the founder sees it went');ok(w.W.PUB_FOUNDER_MEMO===null,'founder memo dropped');
    w.W.founderNudge();await w.run();ok(w.calls.put.length===1,'no second send for the same tickets'); }
  /* 2 · before the morning freeze: rides last night's card */
  { const w=world({today:'2026-12-14',S:{locked:true,d:'2026-12-13'},locked:[tk('ext1')]});await w.run();
    w.store['d4.locked']=[tk('ext3'),tk('ext1')];w.W.founderNudge();await w.run();
    ok(w.calls.put.length===1&&w.calls.put[0].card.today.d==='2026-12-13','before the freeze it goes on last night\'s card');
    ok((w.store['d4.cardput']||{}).d==='2026-12-13','the hand-off is noted for that card day'); }
  /* 3 · an older card (two days back) is never re-sent */
  { const w=world({today:'2026-12-15',S:{locked:true,d:'2026-12-13'},locked:[tk('ext1')]});await w.run();
    w.store['d4.locked']=[tk('ext4'),tk('ext1')];w.W.founderNudge();await w.run();ok(w.calls.put.length===0,'two-day-old card not re-sent');ok(w.calls.pub===1,'the page still publishes'); }
  /* 4 · hiding one from the public goes out too; grading a leg doesn't */
  { const w=world({today:'2026-12-13',S:{locked:true,d:'2026-12-13'},locked:[tk('ext1')]});await w.run();
    const L=[tk('ext1')];L[0].legs[0].st='won';w.store['d4.locked']=L;w.W.founderNudge();await w.run();ok(w.calls.put.length===0,'a graded leg waits for the regular tick');
    w.store['d4.locked']=[tk('ext1',3,{pubHide:true})];w.W.founderNudge();await w.run();ok(w.calls.put.length===1,'hide/show goes out now'); }
  /* 5 · background relay frames never send */
  { const w=world({today:'2026-12-13',S:{locked:true,d:'2026-12-13'},locked:[tk('ext1')],search:'?bg=1'});await w.run();vm.runInContext("FOUNDER_NUDGE.k='[]'",w.W);
    w.store['d4.locked']=[tk('ext5')];w.W.founderNudge();await w.run();ok(w.calls.put.length===0,'bg frame stays quiet'); }
  /* 6 · not frozen at all yet (first day): only the page */
  { const w=world({today:'2026-12-13',S:{locked:false,d:'2026-12-12'},locked:[]});await w.run();
    w.store['d4.locked']=[tk('ext6')];w.W.founderNudge();await w.run();ok(w.calls.put.length===0&&w.calls.pub===1,'unlocked card: page only'); }
  /* wiring */
  ok(/k===LS\.locked&&typeof founderNudge==='function'/.test(sh),'set() nudges on a ticket save');
  ok(/F\.cal\?F\.cal\.d\.length:0,typeof founderKey==='function'\?founderKey\(\):''\]\);\}/.test(core),'pubSig carries the LongShots, so members\' apps re-read the card');
  ok(/deskCardPut\(true,true\)/.test(nudge),'sends the card first');
  const b=JSON.parse(fs.readFileSync(__dirname+'/build.json','utf8'));const m=sh.match(/PAGE_BUILD='(\w+)',DESK_VER='([\d.]+)'/);
  ok(m&&b.build===m[1]&&b.ver===m[2],'build.json matches shared.js');ok(+m[2].split('.')[2]>=82,'machine 3.5.82 or later');
  const mc=fs.readFileSync(__dirname+'/min/desk-core.js','utf8');ok(mc.includes('founderNudge')&&mc.includes('LongShot sent to the app'),'min/desk-core.js rebuilt');
  ok(fs.readFileSync(__dirname+'/min/shared.js','utf8').includes('founderNudge'),'min/shared.js rebuilt');
  console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();
