/* v3.5.111 · Dec 25: the 🎬 Socials panel loads on every sport page, opens, and lists the free direct links (X, Snapchat) beside the robot's automatic posts */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const WD='/home/claude/work';let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
const pages=['nba.html','nfl.html','nhl.html','mlb.html','cfb.html','ncaab.html'];
pages.forEach(p=>T(`${p} loads the Socials panel at this build`,new RegExp('min/desk-socials\\.js\\?v='+(fs.readFileSync(path.join(WD,'shared.js'),'utf8').match(/PAGE_BUILD='([0-9a-z]+)'/)||[])[1]).test(fs.readFileSync(path.join(WD,p),'utf8'))));
let html=fs.readFileSync(path.join(WD,'nba.html'),'utf8');html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,virtualConsole:new (require('jsdom').VirtualConsole)(),beforeParse(w){w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;
  w.fetch=u=>{u=String(u);const IX={items:[{key:'k1',d:'2026-12-25',path:'reads/k1.mp4',made:Date.now(),len:47,sp:'nfl',game:'GB@CHI',pick:'CHI -3.5',title:'The read: Packers at Bears',narrator:'Marrow'}]};const j=/reads\/index\.json/.test(u)?IX:/reads\/status\.json/.test(u)?{k1:{fb:'posted'}}:null;return Promise.resolve({ok:!!j,status:j?200:404,json:()=>Promise.resolve(j||{}),text:()=>Promise.resolve(JSON.stringify(j||{}))});};w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');}}).window;
setTimeout(async()=>{try{
  T('the header has a 🎬 Socials tab',!!w.document.querySelector('.socTabBtn'));
  await w.eval('socOpen()');await new Promise(r=>setTimeout(r,300));
  const box=w.document.getElementById('socLayer'),tx=box?box.textContent:'';
  T('the panel opens',!!box);
  ['TikTok','X','Snapchat','Instagram Story','Facebook Story'].forEach(k=>T(`it lists ${k}`,tx.includes(k),tx.slice(0,300)));
  const x=w.eval(`socLink('x',{title:'The read: Thunder at Timberwolves'})`)||'',s=w.eval(`socLink('snap',{title:'x'})`)||'';
  T('X gets the free post link with the desk page',/^https:\/\/x\.com\/intent\/post\?/.test(x)&&x.includes(encodeURIComponent('https://ironsilkweekly.com/desk/')),x);
  T('Snapchat gets its free share page',/^https:\/\/www\.snapchat\.com\/scan\?attachmentUrl=/.test(s),s);
  w.eval('socClose()');T('it closes',!w.document.getElementById('socLayer'));
  /* an empty shelf (first day: the index file isn't there yet) says so instead of loading forever */
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});await w.eval('SOC.index=null;socOpen()');await new Promise(r=>setTimeout(r,200));
  T('an empty shelf says no videos yet, not loading',/No narrated videos on the shelf yet/.test(w.document.getElementById('socLayer').textContent));
}catch(e){T('no error',false,e.stack);}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},1500);
