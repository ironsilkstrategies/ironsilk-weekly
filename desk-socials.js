/* ══ 🎬 SHARE: EVERY VIDEO THE ROBOTS MAKE, WHERE IT ALREADY WENT, AND ONE TAP FOR THE REST (desk-socials.js) ══
   Dec 24, Chris: "a feature that allows me to share directly to all the platforms like TikTok etc without costing us… this shouldn't
   be difficult to do and it should be very clear and visible ui to make that happen".
   Dec 25, Chris: "where are my options to share them to other platforms… I can't find that menu and I need it readily available all the
   time". It only had a tab in the header, and phones don't show the header's tabs. Now:
     · THE DOCK has a 🎬 Share button that is always there (desk-dock.js), on every sport page and over the Command Deck and the Sweat
       Board, with the number of today's videos nobody has shared by hand yet. Wide screens keep the 🎬 Share tab beside ☀ Deck. The
       front door (TheDesk.html), the Social Kit (kit.html) and the public app when the owner is signed in (desk/ownshare.js) open the
       same screen. ?socials=1 opens it too.
     · THE SCREEN: the day's videos in a strip, then the one you picked: LEFT TO SHARE (one tap each) and ALREADY OUT (what the robot
       posted by itself, and what you sent), so what's left is never a guess. A send can be taken back, and "Mark done" clears the rest.
     · THE FILE: the picked video starts coming down when the screen opens, so a tap hands the finished file straight to the phone's
       share sheet. Two things kept that from working on an iPhone: a share asked for after a long download is refused (the tap has
       expired), and TikTok leaves the sheet when words travel with the video. So the video goes alone and the caption is copied.
     · A SEALED PICK: a video made before its pick opens (the shelf's `opens`, or 30 minutes before a Best 3 game) says when it opens, is never the one picked for you, and asks for a second tap.
   The videos and the status come from the clip shelf (the repo's `clips` branch, served by raw.githubusercontent.com, open to anyone:
   everything there is already public; autopilot/clips.mjs says what each entry holds). Sends are remembered in d4.socsent. No pick changes. */
const SOC_VER='3.5.118',SOC_REPO='ironsilkstrategies/ironsilk-weekly',SOC_RAW=`https://raw.githubusercontent.com/${SOC_REPO}/clips/`,SOC_MINE='d4.socsent';
const socEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* what the robot posts by itself: [key in the status file, name, color, icon] */
const SOC_AUTO=[['fb','Facebook feed','#1877F2','f'],['fbStory','Facebook Story','#1877F2','f'],['tg','Telegram','#2AABEE','tg'],['ig','Instagram Reel','#C13584','ig'],['igStory','Instagram Story','#C13584','ig']];
const SOC_SITE='https://ironsilkweekly.com/desk/';
/* what you send: [key, name, color, icon, upload page on a computer, direct link (or null), icon text color, the app's name in the sheet] */
const SOC_TAP=[['tiktok','TikTok','#111111','tt','https://www.tiktok.com/upload',null,'','TikTok'],['yt','YouTube','#FF0000','yt','https://www.youtube.com/upload',null,'','YouTube'],
  ['x','X','#000000','X','https://x.com/compose/post',it=>`https://x.com/intent/post?text=${encodeURIComponent(socCaption(it,true))}&url=${encodeURIComponent(SOC_SITE)}`,'','X'],
  ['snap','Snapchat','#FFFC00','👻',null,()=>`https://www.snapchat.com/scan?attachmentUrl=${encodeURIComponent(SOC_SITE)}`,'#111111','Snapchat']];
const SOC_SPORT={nba:'NBA',nfl:'NFL',nhl:'NHL',mlb:'MLB',ncaaf:'CFB',ncaab:'CBB'};
const SOC_KIND={game:'Breakdown',daily:'Daily video',family:'Family news',post:'Card video'};
/* ── pure: days and times, always Central ── */
const socDay=t=>{try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));}catch(e){return'';}};
function socWhen(ts){try{return new Date(ts).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'});}catch(e){return'';}}
function socDayLab(d,now){const T=socDay(now);if(d===T)return'Today';if(d===socDay(now-864e5))return'Yesterday';try{return new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});}catch(e){return d||'';}}
/* a video whose pick members still have to themselves: when it opens, else 0. The shelf's own time when the entry carries one (a lead read's
   is the moment the robot posts it); a Best 3 read without one opens 30 minutes before its game. Once the robot has posted it, it's out */
function socSealed(it,now){if(!it)return 0;if(it.st&&SOC_AUTO.some(([k])=>it.st[k]===true||it.st[k]==='posted'))return 0;let un=+it.opens||0;if(!un&&!it.kind){const st=Date.parse(it.start||'');un=isFinite(st)?st-30*60e3:0;}return un&&now<un?un:0;}
function socItems(index,status){return((index&&index.items)||[]).filter(x=>x&&x.path&&x.key).map(x=>({...x,st:(status&&status[x.key])||null})).sort((a,b)=>String(b.d||'').localeCompare(String(a.d||''))||(b.made||0)-(a.made||0));}
/* ── pure: one video's two lists. mine = {tiktok: when, …, done: when} from this device ── */
function socSplit(it,mine,now){mine=mine||{};const st=(it&&it.st)||null,left=[],out=[],soon=[];
  SOC_TAP.forEach(([k,n])=>{if(mine[k])out.push({k,n,by:'you',at:mine[k]});else if(!mine.done)left.push({k,n});});
  SOC_AUTO.forEach(([k,n])=>{const v=st?st[k]:undefined;if(v===true||v==='posted')out.push({k,n,by:'robot',at:st.at||0});else if(mine[k])out.push({k,n,by:'you',at:mine[k]});
    else if(v===false||v==='skip'){if(!mine.done)left.push({k,n,why:v===false?'The robot\'s post didn\'t take':'The robot skips it here'});}
    else soon.push({k,n});});
  if(mine.more)out.push({k:'more',n:'Another app',by:'you',at:mine.more});return{left,out,soon};}
/* when the robot will post a video it hasn't yet: its own post time, or a sealed read's unlock, else 0 */
function socSoonAt(it,now){if(!it||it.st)return 0;const at=+it.postAt||socSealed(it,now);return at>now?at:0;}
/* today's open videos nobody has sent anywhere by hand: the number on the dock's Share button */
function socLeft(items,sent,now){const T=socDay(now);return(items||[]).filter(it=>it.d===T&&!socSealed(it,now)&&!Object.keys((sent||{})[it.key]||{}).length).length;}
/* the one to open on: today's newest open video still to share, else the newest open one, else the first */
function socFirst(items,sent,now){const open=(items||[]).map((x,i)=>[x,i]).filter(([x])=>!socSealed(x,now)),T=socDay(now);const f=open.find(([x])=>x.d===T&&!Object.keys((sent||{})[x.key]||{}).length)||open[0];return f?f[1]:0;}
/* the caption for one video. The robot's own when the shelf carries one, except where it won't fit: X (short) takes 280 characters */
function socCaption(it,noUrl,short){it=it||{};const url=noUrl?'':' ironsilkweekly.com/desk',tag=SOC_SPORT[it.sp]?' #'+SOC_SPORT[it.sp]:'';
  if(it.caption&&!((noUrl||short)&&String(it.caption).length>240))return noUrl?String(it.caption).replace(/[:\s]*(https?:\/\/)?ironsilkweekly\.com\/\S*/g,''):String(it.caption);
  if(it.kind==='game')return`${it.pick||it.title}: ${String(it.title||'the breakdown').replace(/^The /,'the ')}. Who's in, who's out and where it swings, told by ${it.narrator||'the desk'}. Follow us and get the app${noUrl?'.':':'+url} #TheDesk${tag}`;
  if(it.kind)return`${it.title||'TheDesk'}. Follow us and get the app${noUrl?'.':':'+url} #TheDesk${tag}`;
  return`${it.title||'The read'}: ${it.pick||''}. Who, what, when, where and why, read by ${it.narrator||'the desk'}. Free picks at least 30 minutes before every game${noUrl?'':': ironsilkweekly.com/desk'} #TheDesk #sportspicks`;}
/* the free direct link for a row (X's post page, Snapchat's share page), or null */
function socLink(k,it){const r=SOC_TAP.find(x=>x[0]===k);return r&&r[5]?r[5](it||{}):null;}
/* the sends worth keeping: the newest 60 videos' */
function socPrune(M,n){const at=v=>Math.max(0,...Object.values(v||{}).map(Number).filter(isFinite));return Object.fromEntries(Object.entries(M||{}).sort((a,b)=>at(b[1])-at(a[1])).slice(0,n||60));}

/* ── the shelf ── */
const SOC={index:null,status:null,at:0,blob:{},busy:{},pct:{},shown:[],key:'',msg:'',faces:null,arm:null,play:null,n:null};
const socOpenNow=()=>typeof document!=='undefined'&&!!document.getElementById('socLayer');
async function socLoad(force){if(!force&&SOC.index&&Date.now()-SOC.at<60e3)return;const bust='?t='+Math.floor(Date.now()/60e3);
  try{const [a,b]=await Promise.all([fetch(SOC_RAW+'reads/index.json'+bust).then(r=>r.ok?r.json():null),fetch(SOC_RAW+'reads/status.json'+bust).then(r=>r.ok?r.json():null)]);SOC.index=a||(SOC.index&&!SOC.index.err?SOC.index:{items:[]});SOC.status=b||SOC.status||{};SOC.at=Date.now();}
  catch(e){SOC.index=SOC.index||{items:[],err:1};}socCount();}
function socMine(){try{return{...((typeof get==='function'?get(SOC_MINE,{}):JSON.parse(localStorage.getItem(SOC_MINE)||'{}'))||{})};}catch(e){return{};}}
function socKeep(M){M=socPrune(M);try{if(typeof set==='function')set(SOC_MINE,M);else localStorage.setItem(SOC_MINE,JSON.stringify(M));}catch(e){}socCount();}
function socMark(key,where){const M=socMine();M[key]={...(M[key]||{}),[where]:Date.now()};socKeep(M);}
function socUnmark(where){const it=socCur();if(!it)return;const M=socMine(),v={...(M[it.key]||{})};delete v[where];if(Object.keys(v).length)M[it.key]=v;else delete M[it.key];socKeep(M);socRender();}
function socDone(){const it=socCur();if(!it)return;socMark(it.key,'done');socSay('');socRender();}
/* the number on the dock's button */
function socCount(){let n=0;try{n=SOC.index?socLeft(socItems(SOC.index,SOC.status),socMine(),Date.now()):0;}catch(e){n=0;}if(n===SOC.n)return;SOC.n=n;if(typeof window!=='undefined'){window.SOC_LEFT=n;try{if(typeof dockSoon==='function')dockSoon();}catch(e){}}}
/* the narrators' portraits for the strip: brand/narrators/registry.json, once, only when the screen opens */
const socRoot=()=>(typeof window!=='undefined'&&window.SOC_ROOT)||'';
/* v3.5.123 · the page that opens this can be older than this file (a phone keeps a page open, or a saved copy of it). The ✕'s looks are in the styles below,
   and desk/edge.js, which adds pulling down to close, comes along when the page didn't bring it */
const socEdge=()=>{if(window.TDEdge||document.getElementById('socEdge'))return;const s=document.createElement('script');s.id='socEdge';s.src=socRoot()+'desk/edge.js?v=3';document.head.appendChild(s);};
async function socFaces(){if(SOC.faces)return;SOC.faces={};try{const r=await fetch(socRoot()+'brand/narrators/registry.json');if(!r.ok)return;const j=await r.json();(j.teams||[]).forEach(t=>{if(t&&t.alias&&t.portrait)SOC.faces[String(t.league).toLowerCase()+'|'+t.alias]=socRoot()+t.portrait;});if(socOpenNow())socRender();}catch(e){}}
const socFace=it=>(SOC.faces&&SOC.faces[`${it.sp}|${it.narrator}`])||'';

/* ── the look ── */
function socCss(){if(document.getElementById('socCss'))return;const s=document.createElement('style');s.id='socCss';s.textContent=`
#socLayer{position:fixed;inset:0;z-index:9001;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;color:#F4F6F8;background:radial-gradient(120% 60% at 50% 0%,#1f1807 0%,#0A0E13 55%) fixed,#0A0E13;font-family:'IBM Plex Sans',Inter,system-ui,sans-serif}
#socLayer *{box-sizing:border-box}#socLayer .sc{max-width:640px;margin:0 auto;padding:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px))) 16px calc(40px + env(safe-area-inset-bottom))}
#socLayer .edge-bar{position:sticky;top:var(--edge-pad,max(14px,calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px) + 4px)));z-index:60;height:0;margin:0;padding:0;display:flex;justify-content:flex-end;align-items:flex-start;pointer-events:none}#socLayer .edge-bar>*{pointer-events:auto}
#socLayer button.edge-x{-webkit-appearance:none;appearance:none;flex:none;display:grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.26);background:#171c23;color:#fff;font:700 17px/1 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.5);cursor:pointer;touch-action:manipulation}
body.bnav.mdock-on #socLayer .sc{padding-bottom:calc(116px + env(safe-area-inset-bottom))}
#socLayer button{-webkit-appearance:none;appearance:none;cursor:pointer;margin:0;-webkit-tap-highlight-color:transparent;text-transform:none;letter-spacing:0}
#socLayer .scTop{display:flex;align-items:flex-start;gap:10px;min-height:44px;padding-right:54px}#socLayer .scK{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11px;letter-spacing:.22em;color:#F2C94C;text-transform:uppercase}
#socLayer h2{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:30px;line-height:1.05;margin:4px 0 4px;color:#F4F6F8;text-transform:none;letter-spacing:-.01em}#socLayer .scSub{color:rgba(244,246,248,.68);font-size:14px;line-height:1.4}
#socLayer .scStrip{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin:14px -16px 0;padding:2px 16px 6px;scroll-snap-type:x proximity}#socLayer .scStrip::-webkit-scrollbar{display:none}
#socLayer .scV{position:relative;flex:none;width:104px;height:146px;border-radius:16px;overflow:hidden;padding:0;border:2px solid rgba(255,255,255,.12);background:linear-gradient(170deg,#1D5F47,#0B2A20);text-align:left;color:#fff;scroll-snap-align:center}
#socLayer .scV img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 12%}
#socLayer .scV::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,transparent 30%,rgba(5,8,12,.94) 88%)}
#socLayer .scV.on{border-color:#F2C94C;box-shadow:0 0 0 3px rgba(242,201,76,.22),0 10px 24px -8px rgba(242,201,76,.45)}
#socLayer .scV b,#socLayer .scV i,#socLayer .scV em{position:absolute;z-index:1;left:9px;right:9px;font-style:normal}
#socLayer .scV i{top:8px;font:700 10px/1.1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:#FFE9A8}
#socLayer .scV b{bottom:25px;font:800 13px/1.12 Archivo,Inter,sans-serif;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
#socLayer .scV em{bottom:8px;font:600 11px/1.1 'IBM Plex Sans',Inter,sans-serif;color:rgba(244,246,248,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#socLayer .scV em.ok{color:#4ADE8F}#socLayer .scV em.go{color:#F2C94C}
#socLayer .scHero{margin-top:12px;border:1.5px solid rgba(242,201,76,.55);border-radius:20px;background:linear-gradient(180deg,#171f29,#10161d);padding:12px;display:flex;gap:14px;align-items:stretch}
#socLayer .scVid{width:118px;flex:none;aspect-ratio:9/16;border-radius:14px;background:linear-gradient(180deg,#1D5F47,#0E3B2C) center/cover;overflow:hidden;position:relative;display:flex;align-items:center;justify-content:center;border:0;padding:0}
#socLayer .scVid img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 10%;opacity:.75}#socLayer .scVid video{position:relative;width:100%;height:100%;object-fit:cover;background:#000}
#socLayer .scPlay{position:relative;width:52px;height:52px;border-radius:50%;background:rgba(8,10,14,.72);border:2px solid #F2C94C;display:grid;place-items:center}#socLayer .scPlay::after{content:"";border-top:10px solid transparent;border-bottom:10px solid transparent;border-left:16px solid #F2C94C;margin-left:4px}
#socLayer .scT{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:20px;line-height:1.12;margin-top:4px;overflow-wrap:anywhere}#socLayer .scMeta{color:rgba(244,246,248,.66);font-size:13px;line-height:1.35;margin-top:5px}
#socLayer .scBar{height:5px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:10px}#socLayer .scBar i{display:block;height:100%;background:linear-gradient(90deg,#A97A1F,#F2D067);width:0;transition:width .2s}
#socLayer .scBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:11px}
#socLayer .scB{border-radius:999px;padding:0 14px;min-height:40px;font-family:Archivo,Inter,sans-serif;font-weight:800;font-size:14px;line-height:1;color:#F4F6F8;background:#1A222C;border:1.5px solid rgba(255,255,255,.2)}
#socLayer .scB.gold{color:#15130F;border:0;background:linear-gradient(90deg,#C9962B,#F2D067 45%,#FFF2BD 58%,#E2B54A)}#socLayer .scB.link{background:none;border-color:transparent;color:#F2C94C;padding:0 4px;text-decoration:underline;text-underline-offset:3px}
#socLayer .scSeal{margin-top:10px;border:1.5px solid rgba(242,201,76,.5);border-radius:14px;background:rgba(242,201,76,.08);padding:10px 12px;font-size:13.5px;line-height:1.4;color:#FFE9A8}
#socLayer .scMsg{font-size:14px;line-height:1.4;color:#FFE9A8;min-height:0}#socLayer .scMsg:not(:empty){margin-top:10px;border-left:3px solid #F2C94C;padding:6px 0 6px 11px}
#socLayer .scH{display:flex;align-items:center;gap:10px;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11.5px;font-weight:600;letter-spacing:.16em;margin:20px 0 8px;text-transform:uppercase}#socLayer .scH button{margin-left:auto}
#socLayer .scGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
#socLayer .scTile{display:flex;align-items:center;gap:11px;min-height:66px;padding:9px 11px;border-radius:16px;border:1.5px solid rgba(242,201,76,.45);background:linear-gradient(160deg,#1b232d,#12181f);color:#F4F6F8;text-align:left;transition:transform .15s}#socLayer .scTile:active{transform:scale(.97)}
#socLayer .scTile.hot{border-color:#F2C94C;box-shadow:0 0 0 3px rgba(242,201,76,.25)}
#socLayer .scIc{width:42px;height:42px;flex:none;border-radius:12px;display:flex;align-items:center;justify-content:center;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:16px;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
#socLayer .scN{display:block;font-family:Archivo,Inter,sans-serif;font-weight:800;font-size:15.5px;line-height:1.12}#socLayer .scD{display:block;color:rgba(244,246,248,.62);font-size:12.5px;line-height:1.3;margin-top:2px}
#socLayer .scRow{display:flex;align-items:center;gap:11px;padding:8px 2px;border-bottom:1px solid rgba(255,255,255,.08)}#socLayer .scRow:last-child{border-bottom:0}#socLayer .scRow .scIc{width:32px;height:32px;border-radius:9px;font-size:13px}
#socLayer .scChip{margin-left:auto;font-size:13px;font-weight:600;white-space:nowrap;color:#4ADE8F;text-align:right}#socLayer .scChip.mute{color:rgba(244,246,248,.6)}#socLayer .scRow .scB{min-height:34px;font-size:13px;padding:0 6px}
#socLayer button:focus-visible{outline:2px solid #F2C94C;outline-offset:2px}
@media (max-width:350px){#socLayer .scGrid{grid-template-columns:1fr}#socLayer .scVid{width:96px}}
@media (min-width:600px){#socLayer .scGrid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){#socLayer .scTile,#socLayer .scBar i{transition:none}}
.socTabBtn{white-space:nowrap}`;document.head.appendChild(s);}

/* ── the screen ── */
function socIcon(k){const a=SOC_AUTO.find(r=>r[0]===k),t=SOC_TAP.find(r=>r[0]===k);const c=a?a[2]:t?t[2]:'#3A4651',ic=a?a[3]:t?t[3]:'+',fg=t&&t[6];return`<span class="scIc" aria-hidden="true" style="background:${c}${fg?';color:'+fg:''}">${ic}</span>`;}
function socRender(){const box=document.getElementById('socLayer');if(!box)return;const now=Date.now(),items=SOC.shown=socItems(SOC.index,SOC.status),sent=socMine(),it=items.find(x=>x.key===SOC.key)||items[0],N=socLeft(items,sent,now),T=socDay(now),nT=items.filter(x=>x.d===T).length;
  const line=!SOC.index?'Getting the videos…':nT?`${nT} video${nT===1?'':'s'} today${N?` · ${N} you haven't shared yet`:' · nothing left to share'}`:'No new videos yet today';
  const head=`<div class="edge-bar"><button type="button" class="edge-x scX" aria-label="Close" onclick="socClose()">✕</button></div><div class="scTop"><div style="min-width:0"><div class="scK">Socials</div><h2>Share the videos</h2><div class="scSub">${line}</div></div></div>`;
  const pos=(box.querySelector('.scStrip')||{}).scrollLeft||0;
  if(!it){box.innerHTML=`<div class="sc">${head}<div class="scHero"><div class="scSub">${SOC.index?(SOC.index.err?'Couldn\'t reach the videos just now.':'No narrated videos on the shelf yet. The robot adds each one as soon as it\'s made.'):'Loading…'}${SOC.index?'<div class="scBtns"><button type="button" class="scB" onclick="socLoad(true).then(socReady)">Look again</button></div>':''}</div></div></div>`;return;}
  const strip=items.length>1?`<div class="scStrip" role="list" aria-label="Videos">${items.map((x,i)=>{const S=socSealed(x,now),P=socSplit(x,sent[x.key],now),me=P.out.filter(o=>o.by==='you').length,f=socFace(x),n=SOC_TAP.length;
      const tag=S?`<em>Opens ${socWhen(S)}</em>`:(sent[x.key]||{}).done||me>=n?'<em class="ok">✓ Done</em>':me?`<em class="go">${me} sent by you</em>`:`<em class="go">Ready to share</em>`;
      return`<button type="button" role="listitem" class="scV${x===it?' on':''}" onclick="socPick(${i})" aria-label="${socEsc((x.pick||x.title)+', '+socDayLab(x.d,now))}"${x===it?' aria-current="true"':''}>${f?`<img src="${socEsc(f)}" alt="" loading="lazy">`:''}<i>${socEsc(socDayLab(x.d,now))} · ${socEsc(SOC_SPORT[x.sp]||'TheDesk')}</i><b>${S?'🔒 ':''}${socEsc(x.kind==='game'||!x.kind?String(x.game||x.pick||x.title).replace('@',' at '):x.title)}</b>${tag}</button>`;}).join('')}</div>`:'';
  const S=socSealed(it,now),mine=sent[it.key]||{},P=socSplit(it,mine,now),B=SOC.blob[it.path],pct=SOC.pct[it.path],f=socFace(it),soon=socSoonAt(it,now);
  const kind=(it.kind==='game'&&it.title?String(it.title).replace(/^The /i,''):SOC_KIND[it.kind])||(it.n?`Best 3 · pick ${it.n}`:'Best 3 read');
  const tiles=P.left.map(r=>{const hot=SOC.arm&&SOC.arm.k===r.k&&SOC.arm.key===it.key;return`<button type="button" class="scTile${hot?' hot':''}" data-send="${r.k}" onclick="socSend('${r.k}')">${socIcon(r.k)}<span style="min-width:0"><span class="scN">${r.n}</span><span class="scD">${hot?(SOC.blob[it.path]||SOC.arm.seal?'Tap again to share':'Getting the video…'):r.why||'Not sent yet'}</span></span></button>`;}).join('')
    +`<button type="button" class="scTile" data-send="any" style="border-color:rgba(255,255,255,.2)" onclick="socSend('any')">${socIcon('more')}<span style="min-width:0"><span class="scN">Any other app</span><span class="scD">Messages, WhatsApp…</span></span></button>`;
  const outs=P.out.sort((a,b)=>(b.at||0)-(a.at||0)).map(r=>`<div class="scRow">${socIcon(r.k)}<span class="scN">${r.n}</span><span class="scChip">✓ ${r.by==='you'?'You':'Robot'}${r.at?', '+socWhen(r.at):''}</span>${r.by==='you'?`<button type="button" class="scB link" onclick="socUnmark('${r.k}')" aria-label="Take back ${r.n}">Undo</button>`:''}</div>`).join('');
  const waits=P.soon.length?`<div class="scRow" style="align-items:flex-start"><span class="scSub">${soon?`The robot posts it to ${P.soon.map(r=>r.n).join(', ')} at about ${socWhen(soon)}.`:it.st?`Nothing back yet from ${P.soon.map(r=>r.n).join(', ')}.`:it.d===T?`The robot hasn't posted it to ${P.soon.map(r=>r.n).join(', ')} yet.`:`The robot never posted it to ${P.soon.map(r=>r.n).join(', ')}.`}</span></div>`:'';
  box.innerHTML=`<div class="sc">${head}${strip}
    <div class="scHero"><div class="scVid" id="socVid">${B&&SOC.play===it.path?`<video src="${B.url}" controls playsinline autoplay></video>`:`${f?`<img src="${socEsc(f)}" alt="">`:''}<button type="button" class="scPlay" onclick="socPreview()" aria-label="Play the video"></button>`}</div>
      <div style="flex:1;min-width:0"><div class="scK" style="letter-spacing:.1em">${socEsc(kind)}</div><div class="scT">${socEsc(it.kind==='game'||!it.pick?it.pick||it.title:`${it.pick}`)}</div>
        <div class="scMeta">${[it.kind?'':socEsc(String(it.game||'').replace('@',' at ')),it.len?Math.round(it.len)+' seconds':'',it.narrator?'told by '+socEsc(it.narrator):'',it.made?`made ${socDay(it.made)===T?'':socDayLab(socDay(it.made),now)+' '}${socWhen(it.made)}`:''].filter(Boolean).join(' · ')}</div>
        ${B?'':`<div class="scBar" role="progressbar" aria-label="Getting the video"><i id="socBar" style="width:${Math.round((pct||0)*100)}%"></i></div>`}
        <div class="scBtns"><button type="button" class="scB" onclick="socCopy()">Copy caption</button><button type="button" class="scB" onclick="socSave()">Save video</button></div></div></div>
    ${S?`<div class="scSeal">🔒 This pick opens to everyone at <b>${socWhen(S)}</b>. Members see it first, so a share before then asks for a second tap.</div>`:''}
    <div class="scMsg" id="socMsg" role="status" aria-live="polite">${socEsc(SOC.msg)}</div>
    <div class="scH" style="color:#F2C94C">${P.left.length?`Left to share · ${P.left.length}`:'All shared'}${P.left.length?'<button type="button" class="scB link" onclick="socDone()">Mark done</button>':mine.done?'<button type="button" class="scB link" onclick="socUnmark(\'done\')">Undo</button>':''}</div><div class="scGrid">${tiles}</div>
    ${outs||waits?`<div class="scH" style="color:#4ADE8F">Already out${P.out.length?' · '+P.out.length:''}</div>${outs}${waits}`:''}
    <div class="scH" style="color:rgba(244,246,248,.6)">Just a link instead</div><div class="scBtns" style="margin-top:0"><button type="button" class="scB" onclick="socGo('x')">Post a link on X</button><button type="button" class="scB" onclick="socGo('snap')">Link on Snapchat</button><button type="button" class="scB" onclick="socLoad(true).then(socReady)">Refresh</button></div></div>`;
  const st=box.querySelector('.scStrip');if(st){const on=st.querySelector('.scV.on');st.scrollLeft=pos;if(on&&(SOC.jump||on.offsetLeft+on.offsetWidth>st.scrollLeft+st.clientWidth||on.offsetLeft<st.scrollLeft))st.scrollLeft=Math.max(0,on.offsetLeft-(st.clientWidth-on.offsetWidth)/2);SOC.jump=false;}}
function socSay(m){SOC.msg=m;const el=document.getElementById('socMsg');if(el)el.textContent=m;}
function socCur(){const items=socItems(SOC.index,SOC.status);return items.find(x=>x.key===SOC.key)||items[0]||null;}

/* ── the video file: brought down ahead of the tap ── */
async function socFile(it){if(SOC.blob[it.path])return SOC.blob[it.path];if(SOC.busy[it.path])return SOC.busy[it.path];
  const go=(async()=>{const r=await fetch(SOC_RAW+it.path);if(!r.ok)throw new Error('The video couldn\'t be read ('+r.status+'). Tap Refresh and try again.');
    const total=+((r.headers&&r.headers.get&&r.headers.get('content-length'))||0)||+it.size||0;let parts=[],n=0;
    if(r.body&&r.body.getReader){const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;SOC.pct[it.path]=total?Math.min(1,n/total):0;const bar=document.getElementById('socBar'),c=socCur();if(bar&&c&&c.path===it.path)bar.style.width=Math.round(SOC.pct[it.path]*100)+'%';}}
    else parts=[await r.arrayBuffer()];
    const b=new Blob(parts,{type:'video/mp4'}),name=`TheDesk-${String(it.kind==='game'?it.game||it.pick:it.pick||it.title||'video').replace(/[^A-Za-z0-9.+-]+/g,'-').replace(/^-+|-+$/g,'')}.mp4`,file=new File([b],name,{type:'video/mp4'});
    /* three videos at most held at once: a phone's memory isn't the place for a day of them */
    const held=Object.keys(SOC.blob);if(held.length>=3){const c=socCur(),old=held.find(p=>!c||p!==c.path);if(old){try{URL.revokeObjectURL(SOC.blob[old].url);}catch(e){}delete SOC.blob[old];delete SOC.pct[old];}}
    SOC.blob[it.path]={blob:b,file,url:URL.createObjectURL(b),name};return SOC.blob[it.path];})();
  SOC.busy[it.path]=go;try{return await go;}finally{delete SOC.busy[it.path];}}
/* the picked video starts coming down on its own; when it lands, a tap that was waiting is offered again */
function socReady(){socRender();const it=socCur();if(!it||SOC.blob[it.path])return;socFile(it).then(()=>{if(!socOpenNow())return;const c=socCur();if(!c||c.path!==it.path)return;socRender();}).catch(e=>{if(socOpenNow())socSay(e.message||'The video couldn\'t be read.');});}
const socCanShare=f=>{try{return!!(navigator.canShare&&navigator.share&&navigator.canShare({files:[f.file]}));}catch(e){return false;}};
/* copies the caption; true when the browser took it (asked for inside the tap, not waited on: the share sheet needs the same tap) */
function socClip(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){const p=navigator.clipboard.writeText(t);if(p&&p.then){p.then(()=>{},()=>{});}return true;}}catch(e){}return false;}
function socCopy(){const it=socCur();if(!it)return;const t=socCaption(it);if(socClip(t))socSay('Caption copied.');else socSay(t);}
async function socPreview(){const it=socCur();if(!it)return;SOC.play=it.path;try{if(!SOC.blob[it.path])socSay('Getting the video…');await socFile(it);socSay('');socRender();}catch(e){SOC.play=null;socSay(e.message);}}
function socDown(f){const a=document.createElement('a');a.href=f.url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();}
/* a phone saves from its own share sheet (Save Video puts it in Photos); a computer downloads it */
async function socSave(){const it=socCur();if(!it)return;let f=SOC.blob[it.path];try{if(!f){socSay('Getting the video…');f=await socFile(it);socRender();}}catch(e){socSay(e.message);return;}
  if(socCanShare(f)&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent||'')){try{const p=navigator.share({files:[f.file]});socSay('Pick Save Video in the sheet and it lands in Photos.');await p;}catch(e){socSay(e&&e.name==='NotAllowedError'?'It\'s ready now. Tap Save video once more.':'');}return;}
  socDown(f);socSay('Saved to your downloads.');}
/* one tap: the finished file goes to the share sheet inside the same tap, alone, with the caption copied beside it */
async function socSend(where){const it=socCur();if(!it)return;const now=Date.now(),row=SOC_TAP.find(r=>r[0]===where),auto=SOC_AUTO.find(r=>r[0]===where),name=row?row[7]:auto?auto[1].split(' ')[0]:'an app',key=where==='any'?'more':where,seal=socSealed(it,now);
  if(seal&&!(SOC.arm&&SOC.arm.key===it.key&&SOC.arm.k===where&&SOC.arm.seal&&now-SOC.arm.at<20e3)){SOC.arm={k:where,key:it.key,at:now,seal:1};SOC.msg=`This pick is members-only until ${socWhen(seal)}. Tap again to share it now.`;socRender();return;}
  let f=SOC.blob[it.path];if(!f){SOC.arm={k:where,key:it.key,at:now,seal:seal?1:0};SOC.msg='Getting the video…';socRender();try{f=await socFile(it);}catch(e){SOC.arm=null;SOC.msg=e.message;socRender();return;}const c=socCur();if(!socOpenNow()||!c||c.path!==it.path)return;}
  const cap=socCaption(it,false,where==='x');
  if(socCanShare(f)){const copied=socClip(cap);let p;try{p=navigator.share({files:[f.file]});}catch(e){p=Promise.reject(e);}
    socSay(`Pick ${name} in the sheet.${copied?' The caption is copied: paste it in.':''} If it isn't there, tap Save Video, then post it from the app.`);
    try{await p;SOC.arm=null;socMark(it.key,key);SOC.msg=`Marked as sent${where==='any'?'':' to '+(row||auto)[1]}.${copied?' The caption is still copied.':''}`;socRender();}
    catch(e){const n=e&&e.name;if(n==='AbortError'){SOC.arm=null;SOC.msg='';socRender();}
      else if(n==='NotAllowedError'){SOC.arm={k:where,key:it.key,at:Date.now(),seal:1};SOC.msg='The video is ready now. Tap once more.';socRender();}
      else{SOC.arm=null;SOC.msg='The share sheet didn\'t open. Tap Save video and post it from the app.';socRender();}}return;}
  /* a computer: the file downloads, the caption is copied, the platform's upload page opens */
  SOC.arm=null;socDown(f);const copied=socClip(cap);const up=row?row[4]:auto?(/^ig/.test(where)?'https://www.instagram.com/':'https://www.facebook.com/'):null;if(up)window.open(up,'_blank','noopener');socMark(it.key,key);
  SOC.msg=`The video is in your downloads${copied?' and the caption is copied':''}.${up?` ${(row||auto)[1]} is open in a new tab.`:''}`;socRender();}
/* the direct link: X's new post with the caption, or Snapchat with TheDesk attached. Free, no file, no sign-in from us */
function socGo(k){const it=socCur(),u=socLink(k,it);if(!u||!it)return;const S=socSealed(it,Date.now());
  if(S&&k==='x'&&!(SOC.arm&&SOC.arm.key===it.key&&SOC.arm.k==='xlink'&&Date.now()-SOC.arm.at<20e3)){SOC.arm={k:'xlink',key:it.key,at:Date.now(),seal:1};socSay(`This pick is members-only until ${socWhen(S)}, and the post names it. Tap again to go on.`);return;}
  SOC.arm=null;window.open(u,'_blank','noopener');socMark(it.key,k);SOC.msg=k==='x'?'X opens a new post with the caption and the link to TheDesk.':'Snapchat opens with TheDesk attached.';socRender();}
function socPick(i){const x=SOC.shown[i];if(!x)return;SOC.key=x.key;SOC.msg='';SOC.arm=null;SOC.play=null;socReady();}
async function socOpen(){if(typeof document==='undefined')return;socEdge();socCss();let box=document.getElementById('socLayer');
  if(box){try{box.scrollTo({top:0,behavior:'smooth'});}catch(e){box.scrollTop=0;}return;}
  box=document.createElement('div');box.id='socLayer';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Share the videos');document.body.appendChild(box);
  SOC.msg='';SOC.arm=null;SOC.play=null;SOC.jump=true;const at=()=>{const L=socItems(SOC.index,SOC.status),x=L[socFirst(L,socMine(),Date.now())];SOC.key=x?x.key:'';};at();socRender();
  try{if(history.replaceState&&!/[?&]socials=1/.test(location.search))history.replaceState(history.state,'',location.pathname+(location.search?location.search+'&':'?')+'socials=1'+location.hash);}catch(e){}
  await socLoad(true);if(!socOpenNow())return;at();SOC.jump=true;socReady();socFaces();}
function socClose(){const box=document.getElementById('socLayer');if(box)box.remove();SOC.play=null;SOC.arm=null;
  try{if(history.replaceState)history.replaceState(history.state,'',location.pathname+location.search.replace(/([?&])socials=1(&|$)/,(m,a,b)=>b?a:'').replace(/\?$/,'')+location.hash);}catch(e){}}
function socBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&](bg|chain)=1/.test(location.search||''))return;
  if(window.SOC_HOST)return;   /* another page brought this in for its own button (the front door, the Social Kit, the public app): no tab, no count */
  /* wide screens: a tab beside ☀ Deck. On a phone the header's tabs live at the end of <body> and the dock stands in for them; the tab still goes in, for when the phone turns sideways */
  try{const nav=document.querySelector('header nav')||document.querySelector('body > nav');if(nav&&!nav.querySelector('.socTabBtn')){socCss();const b=document.createElement('button');b.className='socTabBtn';b.type='button';b.textContent='🎬 Share';b.title='Share the videos: TikTok, YouTube, X, Snapchat and more';b.onclick=()=>socOpen();
      if(document.body.classList.contains('bnav'))b.classList.add('bn-hide');const deck=nav.querySelector('.deckTabBtn');nav.insertBefore(b,deck?deck.nextSibling:nav.firstChild);}}catch(e){}
  /* the count on the dock's button: a first look once the page has settled, then every ten minutes while it's on screen */
  if(!window.__NO_SYNC_LOOP__){setTimeout(()=>socLoad(),7000);setInterval(()=>{if(!document.hidden)socLoad(true).then(()=>{if(socOpenNow()&&!SOC.arm&&!SOC.play)socRender();});},600e3);}
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&socOpenNow()&&!document.getElementById('mdSheet'))socClose();});
  if(/[?&]socials=1/.test(location.search||'')||location.hash==='#socials')socOpen();}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(socBoot,50));else setTimeout(socBoot,50);}
if(typeof module!=='undefined'&&module.exports)module.exports={socItems,socCaption,socLink,socSplit,socSealed,socLeft,socFirst,socPrune,socSoonAt,socDay,SOC_AUTO,SOC_TAP,SOC_VER};
