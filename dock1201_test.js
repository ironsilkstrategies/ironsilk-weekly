/* v3.6.2 · Dec 1, Chris: "Yeah start all 6" (Next Level Kit #10, the machine dock). On a phone the machine gets the public app's
   dock: four rooms he picks + Rooms (everything else). The old bottom bar's buttons stay in the page and the dock drives them. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W='/home/claude/work';
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,600)}`);
const NOW='2026-12-01T15:00:00Z';
const D=require(path.join(W,'desk-dock.js'));
const PINS=['deck','games','forge','tickets'];

/* ── 1 · the pure parts ── */
{const av=['deck','forge','paste','games','today','tickets','grades','money'];
  T('pins: nothing saved gives Run, Games, Forge, Tickets',D.dockPinsFrom(null,av).join()==='deck,games,forge,tickets');
  T('pins: saved order kept, unknown and repeated ids dropped, filled back to four from the defaults',D.dockPinsFrom(['money','gone','money','today'],av).join()==='money,today,deck,games');
  T('pins: Rooms can never be pinned (it always sits last)',!D.dockPinsFrom(['rooms','today'],av.concat('rooms')).includes('rooms'));
  T('pins: Share can never be one of the four (it has its own place)',!D.dockPinsFrom(['share','today'],av.concat('share')).includes('share'));
  T('active: the open share screen lights Share, whatever is under it',D.dockActive({share:true,deck:true,tab:'games',pins:PINS})==='share');
  T('pins: a page without the deck still gets four',D.dockPinsFrom(null,['games','today','tickets','money','best']).join()==='games,tickets,today,money');
  T('active: the open Rooms sheet lights Rooms',D.dockActive({sheet:true,tab:'games',pins:PINS})==='rooms');
  T('active: the open deck lights Run, or Forge when Forge was tapped',D.dockActive({deck:true,pins:PINS})==='deck'&&D.dockActive({deck:true,deckRoom:'forge',pins:PINS})==='forge');
  T('active: a pinned tab lights itself; a tab that lives in Rooms lights Rooms',D.dockActive({tab:'tickets',pins:PINS})==='tickets'&&D.dockActive({tab:'today',pins:PINS})==='rooms');
  const R=[{id:'money',lab:'Bankroll',sub:'Stakes, units'},{id:'deck',lab:'Run',sub:'The morning run',words:'command deck'}];
  T('active: the open Sweat Board lights Sweat when pinned, Rooms when not',D.dockActive({sweat:true,deck:true,pins:['sweat','games']})==='sweat'&&D.dockActive({sweat:true,tab:'games',pins:PINS})==='rooms');
  T('jump: matches a room by its name, its words or its id',D.dockMatch(R,'bank')[0].id==='money'&&D.dockMatch(R,'command')[0].id==='deck'&&D.dockMatch(R,'').length===2&&!D.dockMatch(R,'zzz').length);}

/* ── 2 · the real pages ── */
function page(file,{phone,search,setup}={}){let html=fs.readFileSync(path.join(W,file),'utf8');
  html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
  return new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/'+file+(search||''),pretendToBeVisual:true,beforeParse(w){
    const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[RD.parse(NOW)]))}static now(){return RD.parse(NOW)}}w.Date=FD;
    w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__DECK_INLINE=eng=>fs.readFileSync(path.join(W,'min',eng+'.js'),'utf8');
    w.fetch=()=>Promise.resolve({ok:false,status:404,headers:{get:()=>null},json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});
    w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');
    if(phone)w.matchMedia=q=>({matches:/max-width/.test(q),media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
    if(setup)setup(w);}}).window;}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dockIds=w=>[...w.document.querySelectorAll('#mDock button[data-room]')].map(b=>b.getAttribute('data-room'));
const cur=w=>{const b=w.document.querySelector('#mDock button[aria-current="page"]');return b&&b.getAttribute('data-room');};

(async()=>{try{await sleep(50);
  {const w=page('nba.html',{phone:true});await sleep(2600);w.skinSetup&&w.skinSetup();w.dockApply();await sleep(60);const doc=w.document;
    T('phone: the dock is on, with Run, Games, Forge, Tickets, Share and Rooms',doc.body.classList.contains('mdock-on')&&dockIds(w).join()==='deck,games,forge,tickets,share,rooms',dockIds(w).join());
    T('phone: the old bottom bar is hidden by the dock\'s rule, but every one of its buttons is still in the page',
      /body\.bnav\.mdock-on nav\{display:none!important\}/.test(doc.getElementById('dockCss').textContent)&&doc.querySelectorAll('nav button').length>=12&&!!doc.querySelector('.deckTabBtn')&&!!doc.querySelector('.snapTabBtn'));
    T('phone: the 📋 Paste shots / ☀ Command Deck row under Refresh everything is still there',!!doc.getElementById('snapQuick'));
    T('phone: Games lights on load',cur(w)==='games',cur(w));
    doc.querySelector('#mDock [data-room="tickets"]').click();await sleep(80);
    T('phone: Tickets on the dock opens the Tickets tab, through the same tab() the bar used',doc.querySelector('nav button.on')&&w.dockNavName(doc.querySelector('nav button.on'))==='tickets'&&cur(w)==='tickets');
    doc.querySelector('#mDock [data-room="deck"]').click();await sleep(120);
    T('phone: Run opens the Command Deck and lights Run',!!doc.getElementById('deckLayer')&&cur(w)==='deck',cur(w));
    T('phone: the dock sits above the deck (so you can leave it in one tap)',/#mDock\{display:flex;position:fixed;z-index:9700/.test(doc.getElementById('dockCss').textContent));
    doc.querySelector('#mDock [data-room="forge"]').click();await sleep(150);T('phone: Forge keeps the deck open and lights Forge',!!doc.getElementById('deckLayer')&&cur(w)==='forge',cur(w));
    doc.querySelector('#mDock [data-room="games"]').click();await sleep(120);
    T('phone: a tab from inside the deck closes the deck and goes there',!doc.getElementById('deckLayer')&&cur(w)==='games');
    doc.querySelector('#mDock [data-room="rooms"]').click();await sleep(60);const sh=doc.getElementById('mdSheet');const ids=[...sh.querySelectorAll('[data-go]')].map(b=>b.getAttribute('data-go'));
    T('Rooms: opens a sheet and lights Rooms',!!sh&&sh.getAttribute('role')==='dialog'&&doc.querySelector('#mDock .md-rooms').getAttribute('aria-expanded')==='true');
    const navIds=[...doc.querySelectorAll('nav button')].map(b=>w.dockNavName(b)).filter(Boolean);
    T('Rooms: every header tab is in it (nothing lost)',navIds.every(n=>ids.includes(n)),navIds.filter(n=>!ids.includes(n)).join());
    T('Rooms: and every morning tool: Command Deck, Ticket Forge, Paste shots, Refresh everything, BetOnline lines, Studio',['deck','forge','paste','refresh','bol','studio'].every(x=>ids.includes(x)),ids.join());
    T('Rooms: the sport switcher lists the sports, this one lit',sh.querySelectorAll('.md-sp').length>=4);
    const q=sh.querySelector('#mdQ');q.value='bankroll';q.dispatchEvent(new w.Event('input',{bubbles:true}));
    const hits=[...doc.querySelectorAll('#mdSheet [data-go]')].map(b=>b.getAttribute('data-go'));T('Rooms: Jump narrows to Bankroll',hits.join()==='money',hits.join());
    doc.querySelector('#mdSheet [data-go="money"]').click();await sleep(80);
    T('Rooms: tapping a room goes there and closes the sheet',!doc.getElementById('mdSheet')&&w.dockNavName(doc.querySelector('nav button.on'))==='money'&&cur(w)==='rooms');
    /* edit the dock */
    doc.querySelector('#mDock [data-room="rooms"]').click();await sleep(40);doc.querySelector('#mdSheet [data-act="edit"]').click();
    doc.querySelector('#mdSheet [data-go="forge"]').click();
    T('edit: taking Forge off leaves three, saved',JSON.parse(w.localStorage.getItem('d4.dockpins')).join()==='deck,games,tickets');
    doc.querySelector('#mdSheet [data-go="today"]').click();
    T('edit: adding Today puts it on the dock',JSON.parse(w.localStorage.getItem('d4.dockpins')).join()==='deck,games,tickets,today'&&dockIds(w).join()==='deck,games,tickets,today,share,rooms',dockIds(w).join());
    doc.querySelector('#mdSheet [data-go="paste"]').click();
    T('edit: a fifth is refused (the dock holds four)',JSON.parse(w.localStorage.getItem('d4.dockpins')).length===4&&!dockIds(w).includes('paste'));
    doc.querySelector('#mdSheet [data-act="reset"]').click();T('edit: Reset puts back Run, Games, Forge, Tickets',dockIds(w).join()==='deck,games,forge,tickets,share,rooms');
    doc.querySelector('#mdSheet [data-go="share"]').click();T('edit: tapping Share leaves it on the dock and the four alone',dockIds(w).join()==='deck,games,forge,tickets,share,rooms'&&JSON.parse(w.localStorage.getItem('d4.dockpins')).join()==='deck,games,forge,tickets');
    doc.querySelector('#mdSheet [data-go="games"]').click();doc.querySelector('#mdSheet [data-act="done"]').click();
    T('edit: Done with only three fills the fourth back from the defaults',JSON.parse(w.localStorage.getItem('d4.dockpins')).join()==='deck,forge,tickets,games');
    w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));await sleep(30);
    T('Esc closes Rooms',!doc.getElementById('mdSheet'));
    doc.querySelector('#mDock [data-room="rooms"]').click();await sleep(40);
    T('Rooms: the Sweat Board is in the morning run',!!doc.querySelector('#mdSheet [data-go="sweat"]'));
    doc.querySelector('#mdSheet [data-go="sweat"]').click();await sleep(120);
    T('Sweat: opens the Sweat Board and lights Rooms (it isn\'t pinned)',!!doc.getElementById('sweatLayer')&&cur(w)==='rooms',cur(w));
    T('Sweat: the board leaves room for the dock at the bottom',/#sweatLayer \.sw\{padding-bottom/.test(doc.getElementById('dockCss').textContent));
    doc.querySelector('#mDock [data-room="tickets"]').click();await sleep(120);
    T('Sweat: a dock tab closes the board and goes there',!doc.getElementById('sweatLayer')&&cur(w)==='tickets',cur(w));
    let read=0;Object.defineProperty(w.navigator,'clipboard',{value:{read:async()=>{read++;return[];}},configurable:true});
    doc.querySelector('#mDock [data-room="rooms"]').click();await sleep(40);doc.querySelector('#mdSheet [data-go="paste"]').click();
    T('Rooms: 📋 Paste shots opens the deck and reads the clipboard in the same tap',!!doc.getElementById('deckLayer')&&read===1);
    w.close();}
  {const w=page('nfl.html',{phone:true,setup:w=>w.localStorage.setItem('d4.dockpins',JSON.stringify(['money','best']))});await sleep(2600);w.skinSetup&&w.skinSetup();w.dockApply();await sleep(60);
    T('a saved dock comes back (Bankroll, Best, then the defaults)',dockIds(w).join()==='money,best,deck,games,share,rooms',dockIds(w).join());w.close();}
  {const w=page('nhl.html');await sleep(2600);
    T('wide screen: no dock, the header tabs as they were',!w.document.body.classList.contains('mdock-on')&&!w.document.querySelector('#mDock button'));w.close();}
  {const w=page('nhl.html',{phone:true,search:'?bg=1'});await sleep(2600);
    T('a relay page (?bg=1) gets no dock',!w.document.getElementById('mDock')&&!w.document.getElementById('dockCss'));w.close();}
  ['nba','nfl','cfb','mlb','nhl','ncaab'].forEach(s=>T(`${s}.html loads the dock after Snap Intake`,/desk-snap\.js[^\n]*\n<script src="min\/desk-dock\.js\?v=/.test(fs.readFileSync(path.join(W,s+'.html'),'utf8'))));
}catch(e){T('no crash',false,e.stack);}
console.log(out.join('\n'));const f=out.filter(l=>l.startsWith('FAIL')).length;console.log(`\n${out.length-f}/${out.length} passed`);process.exit(f?1:0);})();
