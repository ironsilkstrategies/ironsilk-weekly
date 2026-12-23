/* v3.5.99 · Dec 23, Chris: "Is there a way to manually force the worker to pull draft king prop lines ?" — 🎯 Pull props now (Today →
   Tools, and The Book → The feeds) starts the feeds robot on GitHub right away with the phone's saved GitHub token, waits for the run,
   then reads the new props.json past the cache. No token: it says why and re-reads the robot's newest board at once. No network. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
const fs=require('fs'),path=require('path');const W=process.env.WORKDIR||'/home/claude/work';const { JSDOM } = require('jsdom');
const page=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,x)=>`<script>${fs.readFileSync(path.join(W,x),'utf8')}</script>`);
const props=ts=>({v:1,ts,ev:{'401874413':{sp:'ncaaf',a:'UTSA',h:'AF',d:'2026-12-23',p:[['AJ Wilson','wy',40,110,'m'],['Brandon High','ry',50,-120,'m']]}}});
async function run(tok,afterRuns){let dispatched=null,started=false,propsUrls=[];
  const w=new JSDOM(page('nba.html'),{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,beforeParse(x){x.__NO_GRADELOOP__=true;x.__NO_REOPEN__=true;x.__NO_BACKFILL__=true;x.__NO_SYNC_LOOP__=true;
    x.fetch=(u,o)=>{u=String(u);if(/actions\/workflows\/feeds\.yml\/dispatches/.test(u)){dispatched={u,o};started=true;return Promise.resolve({ok:true,status:204,json:()=>Promise.resolve({})});}
      if(/\/feeds\/props\.json/.test(u)){propsUrls.push(u);const d=started&&propsUrls.length>afterRuns?props('2026-12-23T21:40:00Z'):props('2026-12-23T21:09:00Z');return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve(d)});}
      return Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});};
    x.scrollTo=()=>{};x.console.warn=x.console.log=x.console.error=()=>{};x.localStorage.setItem('d4.setupDone','1');}}).window;
  await new Promise(r=>setTimeout(r,2500));
  w.eval(`feedStoreProps(${JSON.stringify(props('2026-12-23T21:09:00Z'))});set(FEED_KEY('props'),{at:Date.now(),ts:'2026-12-23T21:09:00Z',n:0});${tok?`set(LS.ghtoken,'tok123');`:`set(LS.ghtoken,'');try{set(SYNC.token,'');}catch(e){}`}window.__toasts=[];deskToast=(m)=>window.__toasts.push(m);`);
  const r=await w.eval(`feedsPullNow(null,{wait:5,tries:6})`);const toasts=[...w.__toasts];const html=w.eval(`(typeof feedBoardHtml==='function'?feedBoardHtml():'')`);
  const today=(w.document.getElementById('v-today')||{}).innerHTML||'';w.close();return{r,dispatched,propsUrls,toasts,html,today};}
(async()=>{let o=await run(true,1);
  T('the button starts the feeds robot (feeds.yml, main) with the saved token',o.dispatched&&/repos\/ironsilkstrategies\/ironsilk-weekly\/actions\/workflows\/feeds\.yml\/dispatches/.test(o.dispatched.u)&&JSON.parse(o.dispatched.o.body).ref==='main'&&/Bearer tok123/.test(o.dispatched.o.headers.Authorization),JSON.stringify(o.dispatched));
  T('it waits for the run and comes back with the fresh board',o.r&&o.r.ok&&o.r.ts==='2026-12-23T21:40:00Z',JSON.stringify(o.r));
  T('each read skips the 30-minute cache (a fresh ?t= every time)',o.propsUrls.length>=2&&new Set(o.propsUrls).size===o.propsUrls.length,JSON.stringify(o.propsUrls));
  T('it says the props came in, with the count',o.toasts.some(t=>/Fresh DraftKings props in: \d+ player ladders/.test(t)),JSON.stringify(o.toasts));
  T('the button sits on The feeds card and in Today → Tools',/feedsPullNow\(this\)/.test(o.html)&&/Pull props now/.test(o.html)&&/feedsPullNow\(this\)/.test(o.today),o.today.slice(0,200));
  o=await run(false,1);
  T('no saved token: it never calls GitHub, says why, and still re-reads the newest board',!o.dispatched&&o.r&&!o.r.ok&&/no GitHub token saved/.test(o.r.why)&&o.propsUrls.length===1&&o.toasts.some(t=>/Couldn't start the robot: no GitHub token saved on this phone/.test(t)),JSON.stringify({r:o.r,t:o.toasts}));
  o=await run(true,99);
  T('a slow run: it stops waiting and says the next background read brings them',o.r&&!o.r.ok&&o.r.why==='slow'&&o.toasts.some(t=>/within 30 minutes/.test(t)),JSON.stringify({r:o.r,t:o.toasts}));
  console.log(`${pass} pass / ${fail} fail`);process.exit(fail?1:0);})();
