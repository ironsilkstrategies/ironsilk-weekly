/* v3.5.133 · the same fix as relay1228app_test.mjs, read without a browser: which run a relay page has behind it, what Today says about a stopped
   one, and the lines that must stay in the code. Dec 28: a leftover NFL page of a finished run read "sport 0 of 0". */
const fs=require('fs');const path=require('path');const {JSDOM,VirtualConsole}=require('jsdom');const W=process.env.RELAY_ROOT||'/home/claude/work';
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
function page(file,q,seed){let html=fs.readFileSync(path.join(W,file),'utf8');html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  const vc=new VirtualConsole();const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file+(q||''),pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.__NO_REOPEN__=true;w.__NO_EARLY_HOLD__=true;
    w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.prompt=()=>null;w.localStorage.setItem('d4.setupDone','1');if(seed)seed(w);}}).window;return w;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const M=60e3;
(async()=>{try{
  /* a leftover relay page: nothing behind it */
  const old=page('nfl.html','?bg=1&eval=1&chain=1&v='+(Date.now()-8*M));await sleep(2500);const ov=()=>old.document.getElementById('chainOv');
  T('a relay page with no run behind it never prints a count ("0 of 0")',!!ov()&&!/sport \d+ of \d+/.test(ov().textContent)&&/Taking you back to Today/.test(ov().textContent),ov()&&ov().textContent);
  await sleep(6500);   /* the page never opens here (no navigation in this harness), which is what no signal looks like */
  T('…and when the next page won\'t open, it says so and hands over the button',/Check your signal/.test(ov().textContent)&&!!old.document.getElementById('chainHome'),ov().textContent);
  T('…with nothing evaluated and the reason in the relay log',old.localStorage.getItem('d4.bgeval.nfl')==null&&old.eval(`get(RELAY_LOG,[]).filter(x=>x.ev==='gone'&&x.why==='none').length`)===1,old.localStorage.getItem('d4.relaylog'));old.close();
  /* where a run stands */
  const w=page('nba.html');await sleep(2500);const E=s=>w.eval(s);
  E(`window.__put=(min,x)=>set(EVAL_CHAIN_KEY,{ts:Date.now()-300*60e3,at:Date.now()-min*60e3,d:today(),order:['nba','nfl','nhl'],todo:['nfl','nhl'],done:['nba'],miss:[],back:'nba.html',...(x||{})});`);
  const st=()=>E(`(evalChainNext()?'on ':'')+(evalChainPaused()?'paused ':'')+(evalChainStalled()?'shown':'')`).trim();
  E('__put(5)');T('5 minutes quiet: still the live run',st()==='on shown',st());E('__put(20)');T('20 minutes: paused, and still on Today (it used to vanish at 15)',st()==='paused shown',st());
  T('…while the Best 3 stops waiting on it at 15 minutes, as before',E(`(()=>{set(EVAL_LOCK_KEY,{date:today(),by:{nba:Date.now()}});return evalRanToday();})()`)===true);
  E('__put(300)');T('5 hours: Today still has it',st()==='paused shown',st());E('__put(400)');T('past 6 hours it is let go',st()==='',st());
  E(`__put(20,{d:'2026-01-01'})`);T('another day\'s run is never shown or resumed',st()==='',st());E(`__put(20);set(FREEZE_KEY,{d:today(),ts:Date.now(),why:'x'})`);T('nor one on a frozen day',st()==='',st());E(`localStorage.removeItem(FREEZE_KEY)`);
  E(`__put(20,{mode:'load'})`);T('a stopped board load isn\'t called an evaluation',E('evalChainStalled()')===null);
  E('__put(50)');T('a relay page picks up a run under an hour quiet',!!E('evalChainCarry()')&&!!E('evalChainNext()')&&E(`get(RELAY_LOG,[]).slice(-1)[0].ev`)==='carry-on');E('__put(70)');T('…and leaves an older one for a tap on Today',E('evalChainCarry()')===null&&!E('evalChainNext()'));
  const h=E('evalChainStalledHtml()');T('Today: where it stopped, when, Resume and Finish',/stopped at .*NFL — 1 of 3 sports done · last step \d+:\d\d/.test(h)&&/evalChainResume\(\)/.test(h)&&/evalChainFinishNow\(\)/.test(h)&&/over an hour ago/.test(h),h.replace(/<[^>]+>/g,' '));
  E('__put(20,{todo:[],done:["nba","nfl","nhl"]})');T('a run whose last hop home never landed: Finish it',/3 of 3 sports/.test(E('evalChainStalledHtml()'))&&/✓ Finish it/.test(E('evalChainStalledHtml()'))&&/one step left/.test(E('deskProcessHtml()')));
  await w.eval('evalChainFinishNow()');T('…and the tap finishes it, for his review',E(`(get('d4.evalready',null)||{done:[]}).done.join()`)==='nba,nfl,nhl'&&!E('evalChainRaw()')&&!E('deskFrozen()'));
  /* the line on Today */
  E(`evalBackSet({why:'none',from:Date.now()-9*60e3})`);const b=E('evalBackHtml()');T('Today\'s line names the run\'s finish and its sports',/leftover evaluation screen from .*The run itself finished at .* with NBA, NFL and NHL, so nothing was lost/.test(b)&&/masterEvalAll\(\)/.test(b),b.replace(/<[^>]+>/g,' '));
  E(`evalBackSet({why:'none',from:Date.now()+60e3})`);T('…and never credits a screen to a run that finished before it opened',/Nothing was running behind it, and your last evaluation finished at/.test(E('evalBackHtml()')),E('evalBackHtml()').replace(/<[^>]+>/g,' '));
  E(`evalBackSet({ts:Date.now()-11*60e3,why:'none'})`);T('…and is gone after ten minutes',E('evalBackHtml()')==='');
  /* a page's clock leaves out sleep, and only sleep */
  T('time asleep isn\'t counted against a page, time stuck is',E(`(()=>{const a=relayNow();RELAY_TICK-=600e3;RELAY_HID=1;const asleep=relayNow()-a;RELAY_TICK-=600e3;RELAY_HID=0;const c=relayNow();return asleep<1000&&RELAY_SLEPT>599e3&&RELAY_SLEPT<602e3&&c>0;})()`)===true);
  w.close();
}catch(e){T('crashed',false,e.stack);}console.log(pass+' pass / '+fail+' fail');process.exit(0);})();
