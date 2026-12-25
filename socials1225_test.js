/* v3.5.118 · Dec 25, Chris: "where are my options to share them to other platforms… I can't find that menu and I need it readily available
   all the time". The share screen (desk-socials.js): what's left and what's already out for each video, the sealed pick's second tap, the
   file alone in the share sheet, and the ways in: the phone dock, the wide screen's tab, the front door and the Social Kit. */
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const path=require('path');const crypto=require('crypto');const WD=fs.existsSync('/home/claude/work')?'/home/claude/work':__dirname;
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(typeof x==='object'?JSON.stringify(x):x||'').slice(0,400)));};
const rd=f=>fs.readFileSync(path.join(WD,f),'utf8'),B=(rd('shared.js').match(/PAGE_BUILD='([0-9a-z]+)'/)||[])[1];const S=require(path.join(WD,'desk-socials.js'));
['nba.html','nfl.html','nhl.html','mlb.html','cfb.html','ncaab.html'].forEach(p=>T(`${p} loads the share screen at this build`,rd(p).includes('min/desk-socials.js?v='+B)));
T('the front door opens it, at this build',/id="tdShare"/.test(rd('TheDesk.html'))&&rd('TheDesk.html').includes('min/desk-socials.js?v='+B));
const H=crypto.createHash('sha1').update(fs.readFileSync(path.join(WD,'min/desk-socials.js'))).digest('hex').slice(0,8);
T('the Social Kit and the public app ask for this very copy (its content hash)',rd('kit.html').includes('min/desk-socials.js?v='+H)&&rd('desk/ownshare.js').includes(`const V = '${H}'`),H);

/* ── the pure parts. Now = Dec 25, 3:55 PM Central ── */
const NOW=Date.parse('2026-12-25T21:55:00Z'),G={key:'g',kind:'game',d:'2026-12-25',path:'a.mp4',made:3,sp:'nba',game:'PHI@LAL',pick:'76ers at Lakers',title:'The breakdown',narrator:'Majesty',start:'2026-12-25T22:00Z'},R={key:'r',d:'2026-12-25',path:'b.mp4',made:2,sp:'nfl',game:'LAR@SEA',pick:'Over 39',title:'The read: Rams at Seahawks',narrator:'Sounder',start:'2026-12-26T01:15Z',n:1},O={key:'o',d:'2026-12-24',path:'c.mp4',made:1,sp:'nba',game:'GB@CHI',pick:'CHI',title:'The read'};
const st={g:{tg:true,fb:true,ig:true,fbStory:true,igStory:false,at:5}},L=S.socItems({items:[O,R,G,{key:'x'},{path:'y'}]},st);
T('the videos: newest day first, broken entries dropped',L.map(x=>x.key).join()==='g,r,o',L.map(x=>x.key));
{const a=S.socSplit(L[0],{},NOW);T('left: the four by hand, plus the one the robot couldn\'t post, with why',a.left.map(x=>x.k).join()==='tiktok,yt,x,snap,igStory'&&/didn't take/.test(a.left[4].why),a.left);
 T('already out: everything the robot posted',a.out.map(x=>x.k).join()==='fb,fbStory,tg,ig'&&a.out.every(x=>x.by==='robot'&&x.at===5));
 const b=S.socSplit(L[0],{tiktok:9,igStory:8},NOW);T('a send moves over, by you, with its time',!b.left.some(x=>x.k==='tiktok'||x.k==='igStory')&&b.out.filter(x=>x.by==='you').length===2);
 T('Mark done empties what\'s left and keeps what went out',!S.socSplit(L[0],{done:1},NOW).left.length&&S.socSplit(L[0],{done:1},NOW).out.length===4);
 T('not posted yet: neither left nor out',S.socSplit(L[1],{},NOW).soon.length===5&&S.socSplit(L[1],{},NOW).left.length===4);
 T('a place the robot skips is left for you',S.socSplit({st:{ig:'skip'}},{},NOW).left.some(x=>x.k==='ig'&&/skips/.test(x.why)));}
T('a Best 3 read is sealed until 30 minutes before its game, a breakdown never',S.socSealed(R,NOW)===Date.parse('2026-12-26T00:45Z')&&!S.socSealed(R,Date.parse('2026-12-26T00:46Z'))&&!S.socSealed(G,NOW)&&S.socSealed({...R,opens:NOW+5},NOW)===NOW+5);
T('a lead read is sealed until the time the robot posts it, and open the moment it has',S.socSealed({...G,opens:NOW+9e5,postAt:NOW+9e5},NOW)===NOW+9e5&&!S.socSealed({...G,opens:NOW+9e5,st:{fb:true}},NOW)&&!S.socSealed({...R,st:{tg:true,ig:false}},NOW)&&S.socSoonAt({...R,postAt:NOW+5e5},NOW)===NOW+5e5);
T('the count: today\'s open videos nobody sent by hand',S.socLeft(L,{},NOW)===1&&S.socLeft(L,{g:{x:1}},NOW)===0&&S.socLeft(L,{g:{x:1}},Date.parse('2026-12-26T01:00Z'))===1&&S.socLeft(L,{},NOW+30*36e5)===0);
T('it opens on the open video still to share, never the sealed one',S.socFirst([L[1],L[0],L[2]],{},NOW)===1&&S.socFirst([L[1]],{},NOW)===0);
T('a breakdown\'s caption names no pick and points to the socials and the app',/Follow us and get the app: ironsilkweekly\.com\/desk #TheDesk #NBA/.test(S.socCaption(G))&&!/pick/i.test(S.socCaption(G)),S.socCaption(G));
T('the shelf\'s own caption wins when it carries one',S.socCaption({caption:'Hello ironsilkweekly.com/desk',kind:'daily'})==='Hello ironsilkweekly.com/desk'&&S.socCaption({caption:'Hello ironsilkweekly.com/desk'},true)==='Hello');
{const C='The lead read. '.repeat(30)+'Follow us: ironsilkweekly.com/desk',x=S.socCaption({...G,title:'The lead read',caption:C},false,true);T('a caption too long for X gives way to a short one there, and only there',x.length<280&&/76ers at Lakers: the lead read\./.test(x)&&S.socCaption({...G,caption:C})===C&&decodeURIComponent(S.socLink('x',{...G,caption:C})).length<420,x);}
T('old sends are trimmed, newest kept',Object.keys(S.socPrune(Object.fromEntries([...Array(80)].map((_,i)=>['k'+i,{x:i}])))).length===60&&!!S.socPrune(Object.fromEntries([...Array(80)].map((_,i)=>['k'+i,{x:i}]))).k79);

/* ── the screen, on a real page ── */
let html=rd('nba.html');html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${rd(f)}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.scrollTo=()=>{};
  const D=w.Date;w.Date=class extends D{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}};w.__sh=[];w.navigator.canShare=x=>!!x.files;w.navigator.share=x=>{w.__sh.push(x);return Promise.resolve();};w.URL.createObjectURL=()=>'blob:x';w.URL.revokeObjectURL=()=>{};
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:t=>{w.__clip=t;return Promise.resolve();}},configurable:true});
  w.fetch=u=>{u=String(u);if(/\.mp4/.test(u))return Promise.resolve({ok:true,headers:{get:()=>null},arrayBuffer:()=>Promise.resolve(new w.ArrayBuffer(8))});const j=/reads\/index\.json/.test(u)?{items:[R,G,O]}:/reads\/status\.json/.test(u)?st:null;
    return Promise.resolve({ok:!!j,status:j?200:404,headers:{get:()=>null},json:()=>Promise.resolve(j||{}),text:()=>Promise.resolve('')});};}}).window;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{try{
  T('wide screen: the header has a 🎬 Share tab',/Share/.test((w.document.querySelector('header nav .socTabBtn')||{}).textContent||''));
  await w.eval('socOpen()');await sleep(200);const box=()=>w.document.getElementById('socLayer'),tx=()=>box()?box().textContent:'';
  T('the screen opens on the breakdown',/76ers at Lakers/.test(w.document.querySelector('#socLayer .scHero').textContent));
  ['TikTok','YouTube','X','Snapchat','Instagram Story','Facebook Story','Telegram'].forEach(k=>T(`it lists ${k}`,tx().includes(k)));
  T('the video is already down before any tap',w.eval('!!SOC.blob[socCur().path]'));
  await w.eval(`socSend('tiktok')`);await sleep(30);const s=w.__sh[0]||{};
  T('Send hands over the mp4 alone: no words, no title (TikTok leaves an iPhone\'s list when they come along)',w.__sh.length===1&&s.files.length===1&&s.files[0].type==='video/mp4'&&s.text===undefined&&s.title===undefined);
  T('and the caption is on the clipboard',/76ers at Lakers: the breakdown/.test(w.__clip||''));
  T('the send is remembered',!!w.eval(`socMine().g.tiktok`)&&!w.document.querySelector('[data-send="tiktok"]'));
  w.eval('socPick(1)');await sleep(60);T('the sealed read says when it opens',/6:45 PM/.test((w.document.querySelector('#socLayer .scSeal')||{}).textContent||''));
  await w.eval(`socSend('x')`);T('one tap on a sealed pick shares nothing',w.__sh.length===1);await w.eval(`socSend('x')`);T('the second tap does',w.__sh.length===2);
  const x=w.eval(`socLink('x',{title:'The read: Thunder at Timberwolves'})`)||'',s2=w.eval(`socLink('snap',{title:'x'})`)||'';
  T('X gets the free post link with the desk page',/^https:\/\/x\.com\/intent\/post\?/.test(x)&&x.includes(encodeURIComponent('https://ironsilkweekly.com/desk/')),x);
  T('Snapchat gets its free share page',/^https:\/\/www\.snapchat\.com\/scan\?attachmentUrl=/.test(s2),s2);
  w.navigator.share=()=>Promise.reject(Object.assign(new Error('x'),{name:'AbortError'}));await w.eval(`socSend('yt')`);await w.eval(`socSend('yt')`);T('closing the share sheet marks nothing',!w.eval(`(socMine().r||{}).yt`));
  w.eval('socClose()');T('it closes',!box());
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});await w.eval('SOC.index=null;SOC.status=null;socOpen()');await sleep(200);
  T('an empty shelf says no videos yet, not loading',/No narrated videos on the shelf yet/.test(tx()));
}catch(e){T('no error',false,e.stack);}console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},1500);
