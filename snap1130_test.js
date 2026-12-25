/* v3.5.46 · Nov 30, Chris: "Build Snap Intake". The screenshot hop cut to one action, every path landing in the Command Deck:
   📋 Paste on every sport page (deck + clipboard in one tap), an iPhone share inbox (a Shortcut puts shots on the `snaps` branch of
   the private sync repo; the machine files and empties it when it opens), and Android's share target (snap-sw.js → IndexedDB).
   GitHub is a fake here: an in-memory repo that only knows the calls the inbox makes. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,600)}`);
const NOW='2026-11-30T15:00:00Z',DAY='2026-11-30',NOWMS=Date.parse(NOW);
const S=require(path.join(W,'desk-snap.js'));

/* ── 1 · the pure parts ── */
{T('mime: a Shortcut JPEG, a PNG, an iPhone HEIC, a PDF; a .zip or the README is not a shot',
    S.snapMime('20261130-085900-1.jpg')==='image/jpeg'&&S.snapMime('a.PNG')==='image/png'&&S.snapMime('x.heic')==='image/heic'&&S.snapMime('x.pdf')==='application/pdf'&&!S.snapMime('x.zip')&&!S.snapMime('README.md'));
  const t=S.snapWhen('20261130-085900-2.jpg'),d=new Date(t);
  T('when: the Shortcut\'s yyyyMMdd-HHmmss name is read as the phone\'s own clock',d.getFullYear()===2026&&d.getMonth()===10&&d.getDate()===30&&d.getHours()===8&&d.getMinutes()===59&&d.getSeconds()===0,d.toString());
  T('when: a name with no timestamp has no known age',S.snapWhen('IMG_4411.jpg')===null);
  const now=new Date(2026,10,30,15,0,0).getTime();
  const L=[{type:'file',name:'20261130-090000-2.jpg',sha:'b'},{type:'file',name:'20261130-090000-1.jpg',sha:'a'},{type:'file',name:'README.md',sha:'r'},
    {type:'file',name:'20261128-090000-1.jpg',sha:'old'},{type:'dir',name:'20261130-090000-9.jpg',sha:'d'},{type:'file',name:'20261130-100000-1.jpg',sha:'bad'},{type:'file',name:'IMG_1.png',sha:'n'}];
  const A=S.snapSort(L,now,{bad:3},false);
  T('sort: today\'s shots filed in the order they were taken (1 before 2), README and folders skipped',A.take.map(f=>f.sha).join(',')==='a,b,n',A.take.map(f=>f.sha).join(','));
  T('sort: a shot over 36 hours old is cleared, not filed',A.old.map(f=>f.sha).join(',')==='old');
  T('sort: a shot that failed 3 times waits for Check now',A.held.map(f=>f.sha).join(',')==='bad');
  const M=S.snapSort(L,now,{bad:3},true);T('sort: Check now retries it',M.take.some(f=>f.sha==='bad')&&!M.held.length);
  T('address: the Contents API folder in the sync repo',S.snapAddress(' chris/thedesk-data ')==='https://api.github.com/repos/chris/thedesk-data/contents/snaps/');
  const J=S.snapJobs([{id:1,blob:{size:1},ts:now-60e3},{id:2,text:'NHL lines',ts:now},{id:3,text:'  ',ts:now},{id:4,blob:{size:1},ts:now-40*3600e3}],now);
  T('android: a shared picture and shared text become deck jobs; blank text skipped; 40-hour-old share cleared',J.jobs.length===2&&J.jobs[0].file&&J.jobs[1].text==='NHL lines'&&J.old.length===1&&J.old[0].id===4,JSON.stringify(J));
  const st=S.snapSteps('https://api.github.com/repos/x/y/contents/snaps/');
  T('setup: six Shortcut steps (share sheet, repeat, JPEG + Base64, URL with date and index, PUT with key on branch snaps, notify)',
    st.length===6&&/Show in Share Sheet/.test(st[0])&&/yyyyMMdd-HHmmss/.test(st[3])&&/PUT/.test(st[4])&&/branch/.test(st[4])&&/snaps/.test(st[4])&&/never share/.test(st[5]));
  T('setup: the steps never carry a key, only where to paste it',!st.some(s=>/ghp_|github_pat_/.test(s)));
  const man=JSON.parse(fs.readFileSync(path.join(W,'brand/thedesk.webmanifest'),'utf8'));const sh=man.share_target||{};
  T('manifest: Android share target posts files to /snap/in (multipart), images and PDFs',sh.action==='/snap/in'&&sh.method==='POST'&&sh.enctype==='multipart/form-data'&&sh.params.files[0].name==='shots'&&sh.params.files[0].accept.includes('image/*'));
  T('manifest: the share target sits inside the service worker\'s /snap/ scope and nothing else changed',man.start_url==='/TheDesk.html'&&man.scope==='/'&&man.display==='standalone');}

/* ── 2 · the share target's service worker ── */
{const src=fs.readFileSync(path.join(W,'snap-sw.js'),'utf8');const H={};const stored=[];
  const self={addEventListener:(k,f)=>{H[k]=f;},skipWaiting(){},clients:{claim:()=>Promise.resolve()}};
  const store={add:x=>stored.push(x)};
  const indexedDB={open:()=>{const q={result:{createObjectStore(){},close(){},transaction:()=>{const tx={objectStore:()=>store};setTimeout(()=>tx.oncomplete&&tx.oncomplete(),0);return tx;}}};setTimeout(()=>q.onsuccess&&q.onsuccess(),0);return q;}};
  const Response={redirect:(u,s)=>({url:u,status:s})};
  new Function('self','indexedDB','Response','URL','module',src)(self,indexedDB,Response,URL,undefined);
  const file=(n,t)=>({name:n,type:t,size:10});
  const fd=(F,txt)=>({getAll:k=>k==='shots'?F:[],get:k=>k==='text'?txt||null:null});
  let resp=null;const got=[];
  H.fetch({request:{method:'GET',url:'https://ironsilkweekly.com/snap/in'},respondWith:p=>got.push(p)});
  H.fetch({request:{method:'POST',url:'https://ironsilkweekly.com/nba.html'},respondWith:p=>got.push(p)});
  T('sw: leaves every request alone except the POST to /snap/in',got.length===0);
  H.fetch({request:{method:'POST',url:'https://ironsilkweekly.com/snap/in',formData:()=>Promise.resolve(fd([file('Screenshot 1.png','image/png'),file('Screenshot 2.png','image/png')]))},respondWith:p=>{resp=p;}});
  (async()=>{const r=await resp;await new Promise(z=>setTimeout(z,5));
    T('sw: two shared screenshots are kept for TheDesk, then it opens TheDesk with ?snap=1 (303)',stored.length===2&&stored[0].blob&&stored[0].name==='Screenshot 1.png'&&r.url==='/TheDesk.html?snap=1'&&r.status===303,JSON.stringify({n:stored.length,r}));
    let r2=null;H.fetch({request:{method:'POST',url:'https://ironsilkweekly.com/snap/in',formData:()=>Promise.resolve(fd([],'Bruins -130'))},respondWith:p=>{r2=p;}});await r2;await new Promise(z=>setTimeout(z,5));
    T('sw: shared text (copied lines) is kept too',stored.length===3&&stored[2].text==='Bruins -130');})();}

/* ── 3 · the real pages, with a fake private sync repo ── */
const REPO='chris/thedesk-data';
function fakeGitHub(w){const G={files:{},branch:false,calls:[],dels:[],blobs:{},trees:{},commits:{},refs:{},bad:[]};let n=0;
  const res=(status,body,raw)=>Promise.resolve({ok:status>=200&&status<300,status,headers:{get:()=>null},json:()=>Promise.resolve(body),text:()=>Promise.resolve(raw!=null?raw:JSON.stringify(body)),
    blob:()=>Promise.resolve(new w.Blob([raw!=null?raw:''],{type:'image/jpeg'}))});
  G.put=(name,text)=>{G.files[name]={name,path:'snaps/'+name,sha:'s'+(++n),type:'file',text};};
  G.fetch=(u,o)=>{u=String(u);o=o||{};const m=(o.method||'GET').toUpperCase();const base='https://api.github.com/repos/'+REPO;
    if(!u.startsWith('https://api.github.com/'))return null;G.calls.push(m+' '+u.replace(base,''));
    const auth=(o.headers||{}).Authorization||(o.headers||{}).authorization||'';if(!/TOKEN123/.test(auth))G.bad.push('no token on '+u);
    if(u===base)return res(200,{private:true,full_name:REPO});
    const p=u.slice(base.length).split('?')[0],q=u.split('?')[1]||'';
    if(p==='/git/ref/heads/snaps')return G.branch?res(200,{ref:'refs/heads/snaps'}):res(404,{});
    if(m==='POST'&&p.startsWith('/git/')){const b=JSON.parse(o.body||'{}');const sha='g'+(++n);
      if(p==='/git/blobs'){if(!/snap inbox/.test(b.content))return res(422,{});G.blobs[sha]=b;}
      else if(p==='/git/trees'){if(!(b.tree||[]).every(x=>x.path==='snaps/README.md'&&G.blobs[x.sha]))return res(422,{});G.trees[sha]=b;}
      else if(p==='/git/commits'){if(!G.trees[b.tree]||(b.parents||[]).length)return res(422,{});G.commits[sha]=b;}
      else if(p==='/git/refs'){if(b.ref!=='refs/heads/snaps'||!G.commits[b.sha])return res(422,{});G.refs[b.ref]=b.sha;G.branch=true;}
      else return res(422,{});return res(201,{sha});}
    if(p==='/contents/snaps'&&m==='GET'){if(!G.branch||!/ref=snaps/.test(q))return res(404,{});
      return res(200,[{name:'README.md',path:'snaps/README.md',sha:'rm',type:'file'}].concat(Object.values(G.files).map(f=>({name:f.name,path:f.path,sha:f.sha,type:'file'}))));}
    const fm=p.match(/^\/contents\/snaps\/(.+)$/);if(fm){const name=decodeURIComponent(fm[1]);const f=G.files[name];
      if(m==='GET'){if(!f||!/ref=snaps/.test(q))return res(404,{});return res(200,null,f.text);}
      if(m==='DELETE'){const b=JSON.parse(o.body||'{}');if(!f)return res(404,{});if(b.sha!==f.sha||b.branch!=='snaps')return res(409,{});delete G.files[name];G.dels.push(name);return res(200,{});}}
    return res(404,{});};
  return G;}
function page(file,setup,search){let html=fs.readFileSync(path.join(W,file),'utf8');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  let G=null;
  const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file+(search||''),pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[RD.parse(NOW)]))}static now(){return RD.parse(NOW)}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;G=fakeGitHub(w);w.__GH=G;
    w.__DECK_INLINE=eng=>fs.readFileSync(path.join(W,'min',eng+'.js'),'utf8');
    w.fetch=(u,o)=>G.fetch(u,o)||Promise.resolve({ok:false,status:404,headers:{get:()=>null},json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');if(setup)setup(w,G);}}).window;
  /* a shot is read the same way the paste is (no vision key in tests): its text goes through intakeText; one marked UNREADABLE fails */
  w.eval(`intakeFile=async(f)=>{const t=await f.text();if(/UNREADABLE/.test(t))throw new Error('could not read that picture');return intakeText(t,null,'auto','');};`);
  return w;}
const sync=(w)=>{w.localStorage.setItem('d4.syncrepo',JSON.stringify(REPO));w.localStorage.setItem('d4.synctoken',JSON.stringify('TOKEN123'));};
const shot=(sp,a,h,ml)=>`${sp}\n\n${a} @ ${h}\nML: ${a} ${ml[0]} / ${h} ${ml[1]}\n`;
const NHL=shot('NHL','Minnesota Wild','Chicago Blackhawks',['-150','+130']),NBA=shot('NBA','Atlanta Hawks','Boston Celtics',['+155','-180']),NFL=shot('NFL','Washington Commanders','Los Angeles Rams',['+170','-200']);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const linesFor=(w,k)=>((JSON.parse(w.localStorage.getItem(k)||'{}')||{})[DAY]||[]).filter(r=>r.price!=null);
const nm=(hhmmss,i)=>`20261130-${hhmmss}-${i}.jpg`;

(async()=>{try{await sleep(50);
  /* 📋 Paste, and the deck's setup row, with sync off */
  {const w=page('nba.html');await sleep(2600);const nav=w.document.querySelector('header nav');const b=nav.querySelector('.snapTabBtn');
    /* v3.5.111 · 🎬 Socials sits beside ☀ Deck, so Paste is one further along */
    const pv=b&&b.previousElementSibling,pv2=pv&&pv.previousElementSibling;
    T('📋 Paste sits in every sport page\'s header, after ☀ Deck and 🎬 Socials',!!pv2&&pv.classList.contains('socTabBtn')&&pv2.classList.contains('deckTabBtn')&&/Paste/.test(b.textContent),[...nav.querySelectorAll('button')].slice(0,4).map(x=>x.textContent).join(' | '));
    T('nothing on the page was removed (the header tabs and intake box are still there)',nav.querySelectorAll('button').length>=10&&!!w.document.getElementById('intakePaste'));
    let read=0;Object.defineProperty(w.navigator,'clipboard',{value:{read:async()=>{read++;return[{types:['text/plain'],getType:async()=>new w.Blob([NHL+'\n'+NFL],{type:'text/plain'})}];}},configurable:true});
    b.click();T('one tap opens the deck and reads the clipboard in the same tap',!!w.document.getElementById('deckLayer')&&read===1);await sleep(2500);
    T('…and what was copied files for every sport, here on the NBA page (NHL and NFL)',linesFor(w,'d4.nhlshots').some(r=>r.game==='MIN@CHI')&&linesFor(w,'d4.nflshots').some(r=>r.game==='WSH@LAR'),w.document.querySelector('#deckLayer .dkSay').textContent);
    const row=w.document.querySelector('#deckLayer .snRow');T('the deck shows 📥 Share from iPhone (off until Chris turns it on)',!!row&&/Share from iPhone/.test(row.textContent));
    w.eval(`SNAP.setup=true;deckRender()`);const sheet=w.document.querySelector('#deckLayer .snSheet');
    T('setup with sync off: says to turn on Sync first, and Turn on is disabled',!!sheet&&/Sync is off/.test(sheet.textContent)&&sheet.querySelector('button.gold').disabled);
    T('setup shows the copy-in-Photos path and the six Shortcut steps',/Share → Copy/.test(sheet.textContent)&&sheet.querySelectorAll('.snSteps li').length===6);
    T('with the inbox off, nothing calls GitHub',w.__GH.calls.filter(c=>/snaps/.test(c)).length===0,w.__GH.calls.join(' | '));
    w.close();}

  /* on a phone the bottom bar keeps only its five tabs: ☀ Deck and 📋 Paste get a row under Refresh everything */
  {const w=page('ncaab.html',w=>{w.matchMedia=q=>({matches:/max-width/.test(q),addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});});await sleep(2600);
    w.skinSetup();const deckB=w.document.querySelector('.deckTabBtn'),pasteB=w.document.querySelector('.snapTabBtn');
    T('root cause: on a phone the bottom bar hides the header\'s ☀ Deck and 📋 Paste',w.document.body.classList.contains('bnav')&&deckB.classList.contains('bn-hide')&&pasteB.classList.contains('bn-hide'));
    const q=w.document.getElementById('snapQuick');const cs=q&&w.getComputedStyle(q).display;
    T('phone: a row under Refresh everything shows ☀ Command Deck and 📋 Paste shots',!!q&&cs==='flex'&&/Command Deck/.test(q.textContent)&&/Paste shots/.test(q.textContent)&&q.previousElementSibling&&!!q.previousElementSibling.querySelector('[onclick^="refreshEverything"]'),cs);
    let read=0;Object.defineProperty(w.navigator,'clipboard',{value:{read:async()=>{read++;return[{types:['text/plain'],getType:async()=>new w.Blob([NHL],{type:'text/plain'})}];}},configurable:true});
    q.querySelector('.snapQPaste').click();T('phone: 📋 Paste shots opens the deck and reads the clipboard in the same tap',!!w.document.getElementById('deckLayer')&&read===1);await sleep(2500);
    T('…and files it (NHL from the college basketball page)',linesFor(w,'d4.nhlshots').some(r=>r.game==='MIN@CHI'));
    w.deckClose();q.querySelector('.snapQDeck').click();T('phone: ☀ Command Deck opens the deck',!!w.document.getElementById('deckLayer'));
    w.close();}
  {const w=page('nhl.html');await sleep(2600);const q=w.document.getElementById('snapQuick');
    T('wide screen: the row stays hidden (the header has both buttons)',!!q&&w.getComputedStyle(q).display==='none'&&!w.document.body.classList.contains('bnav'));w.close();}

  /* turning the inbox on makes the snaps branch, never touching main */
  {const w=page('nhl.html',w=>sync(w));await sleep(2600);const G=w.__GH;w.deckOpen();await sleep(1200);w.eval(`SNAP.setup=true;deckRender()`);
    const ok=await w.eval('snapTurnOn()');
    T('Turn on makes the inbox: a snaps branch with one parentless commit holding snaps/README.md',ok&&G.branch&&G.refs['refs/heads/snaps']&&Object.values(G.commits).every(c=>!c.parents.length),JSON.stringify({ok,refs:G.refs,say:w.eval('SNAP.say&&SNAP.say.t')}));
    T('…the flag is synced, so every device of his checks the same inbox',JSON.parse(w.localStorage.getItem('d4.snapinbox'))==='on');
    T('…and no snap call wrote to main (sync only ever moves main)',!G.calls.some(c=>/heads\/main|ref=main|branch.*main/.test(c)));
    T('every GitHub call carries the sync key',G.bad.length===0,G.bad.join(' | '));
    const again=await w.eval('snapEnsureBranch()');T('turning it on again keeps the branch (no second commit)',again&&Object.keys(G.commits).length===1);
    let clip='';Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async t=>{clip=t;}},configurable:true});
    await w.eval(`snapCopy('addr')`);T('Copy address puts the inbox address on the clipboard',clip==='https://api.github.com/repos/'+REPO+'/contents/snaps/');
    await w.eval(`snapCopy('key')`);T('Copy key puts the key on his clipboard and never on the screen',clip==='TOKEN123'&&!/TOKEN123/.test(w.document.getElementById('deckLayer').innerHTML));
    /* three shots from the Shortcut: two sports, one picture it can't read, one from Friday */
    G.put(nm('085900',1),NBA);G.put(nm('085900',2),NFL);G.put(nm('090100',1),'UNREADABLE');G.put('20261127-090000-1.jpg',NHL);
    const R=await w.eval('snapPull(true)');
    T('Check now files the iPhone shots for every sport here on the NHL page (NBA, NFL)',linesFor(w,'d4.nbashots').some(r=>r.game==='ATL@BOS')&&linesFor(w,'d4.nflshots').some(r=>r.game==='WSH@LAR'),JSON.stringify(R));
    T('…and empties the inbox of what it filed (sha and branch checked)',G.dels.includes(nm('085900',1))&&G.dels.includes(nm('085900',2)));
    T('the picture it couldn\'t read stays in the inbox for another try',!!G.files[nm('090100',1)]&&R&&R.kept===1);
    T('Friday\'s shot is cleared, not filed',!G.files['20261127-090000-1.jpg']&&R.old===1&&!linesFor(w,'d4.nhlshots').some(r=>r.game==='MIN@CHI'));
    T('the deck says what came in (2 filed, 1 still in the inbox)',/2 shots filed/.test(w.document.querySelector('#deckLayer .snRow').textContent)&&/1 couldn.t be read/.test(w.document.querySelector('#deckLayer .snRow').textContent),w.document.querySelector('#deckLayer .snRow').textContent);
    T('the deck\'s receipt names each shot ("iPhone shot 3 of 3: could not read…")',/iPhone shot 3 of 3/.test(JSON.stringify(w.eval('DECK.last.errs'))),JSON.stringify(w.eval('DECK.last.errs')));
    await w.eval('snapPull(true)');await w.eval('snapPull(true)');
    const R4=await w.eval(`localStorage.removeItem('thedesk.snapchk');snapPull(false)`);
    T('after 3 failed tries the unreadable shot waits for Check now (no endless retries)',R4&&R4.held===1&&R4.n===0,JSON.stringify(R4));
    T('the lock is released after every check',!w.localStorage.getItem('thedesk.snaplock'));
    w.close();}

  /* the everyday path: a Shortcut share, then open TheDesk */
  {let G0=null;const w=page('nfl.html',(w,G)=>{sync(w);w.localStorage.setItem('d4.snapinbox',JSON.stringify('on'));G.branch=true;G.put(nm('083000',1),NHL+'\n'+NBA);G0=G;});
    await sleep(7000);
    T('opening TheDesk files what the Shortcut sent: the deck opens by itself and NHL and NBA are filed from the NFL page',!!w.document.getElementById('deckLayer')&&linesFor(w,'d4.nhlshots').some(r=>r.game==='MIN@CHI')&&linesFor(w,'d4.nbashots').some(r=>r.game==='ATL@BOS'),G0.calls.filter(c=>/snaps/.test(c)).join(' | '));
    T('…and the inbox is empty after',!Object.keys(G0.files).length);
    const before=G0.calls.length;await w.eval('snapPull(false)');T('a second check inside 30 seconds doesn\'t call GitHub',G0.calls.length===before);
    w.close();}

  /* a locked inbox (another open page is filing) is left alone */
  {const w=page('mlb.html',(w,G)=>{sync(w);w.localStorage.setItem('d4.snapinbox',JSON.stringify('on'));G.branch=true;G.put(nm('083000',1),NHL);w.localStorage.setItem('thedesk.snaplock',String(NOWMS));});
    await sleep(3200);const r=await w.eval('snapPull(true)');T('two open pages never file the same shots (a fresh lock is respected)',r===null&&!!w.__GH.files[nm('083000',1)]);w.close();}

  /* the relay pages never pull */
  {const w=page('nba.html',(w,G)=>{sync(w);w.localStorage.setItem('d4.snapinbox',JSON.stringify('on'));G.branch=true;G.put(nm('083000',1),NHL);},'?chain=1');
    await sleep(3500);T('a relay page (?chain=1) adds no 📋 button and leaves the inbox alone',!w.document.querySelector('.snapTabBtn')&&!!w.__GH.files[nm('083000',1)]);w.close();}

  /* Android: what snap-sw.js kept is filed when TheDesk opens */
  {const w=page('nhl.html');await sleep(2600);
    w.eval(`snapIdb=async()=>({close(){},__fake:true});window.__ITEMS=[{id:1,name:'Screenshot.png',blob:new File([${JSON.stringify(NBA)}],'Screenshot.png',{type:'image/png'}),ts:Date.now()},{id:2,text:${JSON.stringify(NFL)},ts:Date.now()}];
      window.__DELS=[];snapIdbAll=async()=>window.__ITEMS;snapIdbDel=async(db,ids)=>{window.__DELS.push(...ids);};`);
    const r=await w.eval('snapShared()');
    T('Android share: a shared screenshot and shared lines are filed for every sport (NBA, NFL on the NHL page)',linesFor(w,'d4.nbashots').some(x=>x.game==='ATL@BOS')&&linesFor(w,'d4.nflshots').some(x=>x.game==='WSH@LAR')&&r&&r.n===2,JSON.stringify(r));
    T('…and they are removed from the hand-off store once filed',JSON.stringify(w.eval('window.__DELS'))==='[1,2]');
    w.close();}

  /* the front door carries Android's ?snap=1 to a sport page with the deck open */
  {const html=fs.readFileSync(path.join(W,'TheDesk.html'),'utf8');const js=(html.match(/<script>([\s\S]*?var BUILD=[\s\S]*?)<\/script>/)||[])[1];const b=(html.match(/var BUILD='([^']+)'/)||[])[1];
    const door=search=>{const where=[];const ls={getItem:k=>({'d4.activeSport':'nhl'})[k]||null};
      new Function('location','localStorage','document',js)({search,replace:u=>where.push(u)},ls,{addEventListener(){}});return where[0];};
    T('TheDesk.html?snap=1 opens the last sport with the deck and the snap check',door('?snap=1')==='nhl.html?b='+b+'&deck=1&snap=1',door('?snap=1'));
    T('…and the plain front door is unchanged',door('')==='nhl.html?b='+b,door(''));}
}catch(e){T('harness crashed',false,e&&e.stack);}
await sleep(20);console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${out.length-f}/${out.length} passed`);process.exit(f?1:0);})();
