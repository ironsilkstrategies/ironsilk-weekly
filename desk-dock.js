/* ═══════════════════════════════════════════════════════════════════════════
   v3.6.2 · Dec 1, Chris: "Yeah start all 6" (Next Level Kit #10). THE MACHINE DOCK.
   The public app's dock, brought to the machine's phone layout:
     · A floating glass dock with FOUR ROOMS YOU CHOOSE plus ROOMS. Defaults: ☀ Run (the Command Deck),
       Games, 🎟 Forge (Ticket Forge), Tickets. A gold pill slides to the room you're in.
     · ROOMS is a sheet with everything else: every header tab (Today, Banker, My Games, Record, Bankroll,
       Best, Coach, Chat, Settings…), the morning tools (Command Deck, Ticket Forge, 📋 Paste shots,
       ↻ Refresh everything, ⚡ BetOnline lines, 🎬 Studio), a sport switcher and a Jump search.
       "Edit dock" picks which four rooms sit on the dock (saved in d4.dockpins).
     · NOTHING IS REMOVED. On phones (≤760px, the same line as the old bottom bar, body.bnav) the dock takes
       the old bar's place; its buttons stay in the page and the dock drives them (tab(name, button)), so every
       tab behaves exactly as before. Wider screens keep the header tabs untouched.
     · The dock rides over the Command Deck too, so you can leave the deck for any room in one tap.
     · Other modules can add a room: window.D4_DOCK_ROOMS.push({id,lab,sub,ico,run,group}) before or after load
       (a Sweat Board that defines sweatOpen() shows up on its own).
     · Dec 25, Chris: "I can't find that menu and I need it readily available all the time". 🎬 SHARE (desk-socials.js: every video, one tap
       to TikTok, YouTube, X, Snapchat and more) has its own place on the dock, between your four and Rooms. It isn't one of the four, so a
       dock you already chose keeps all of its rooms, and it can't be taken off. Its number is today's videos you haven't shared yet.
   The pure parts (dockPinsFrom, dockActive, dockMatch) take plain data so Node can test them.
   ═══════════════════════════════════════════════════════════════════════════ */
const DOCK_PINS_KEY='d4.dockpins';
const DOCK_DEFAULT=['deck','games','forge','tickets'];
const DOCK_N=4;
const DOCK_MQ='(max-width: 760px)';
const dockEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ── icons: one line-drawn set, 24 grid, so the dock reads as one family (no emoji on the dock itself) ── */
const DOCK_SVG=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const DOCK_ICO={
  deck:DOCK_SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
  forge:DOCK_SVG('<path d="M4.5 9.5h9.5l2.5-2.5h3v4h-3l-1.5 1.5v1.2a3 3 0 0 1-3 3H9.5a3 3 0 0 1-3-3V12L4.5 9.5Z"/><path d="M9 20h6M12 16.2V20"/><path d="M6.5 4.5l1 1.6M11 3.3v1.9M15.3 4.4l-.9 1.6"/>'),
  games:DOCK_SVG('<ellipse cx="12" cy="12" rx="9" ry="6.2"/><ellipse cx="12" cy="12" rx="4.6" ry="2.7"/><path d="M12 5.8v12.4"/>'),
  tickets:DOCK_SVG('<path d="M3.5 8.5v-2a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2a2.5 2.5 0 0 0 0 5v4a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-4a2.5 2.5 0 0 0 0-5Z"/><path d="M14.5 6v2.2m0 3v1.6m0 3V18"/>'),
  today:DOCK_SVG('<path d="M13.5 2.8 5 13.5h6l-1 7.7 8.5-10.7h-6l1-7.7Z"/>'),
  banker:DOCK_SVG('<path d="M3.5 9.5 12 4l8.5 5.5"/><path d="M5 10v7.5M9.7 10v7.5M14.3 10v7.5M19 10v7.5M3.5 20.5h17"/>'),
  mine:DOCK_SVG('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.2"/><path d="m12 12 5.5-5.5"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>'),
  grades:DOCK_SVG('<path d="M4 20V11M10 20V5M16 20v-6M21.5 20h-19"/><path d="m19 8.5 1.5-1.5 1 1"/>'),
  money:DOCK_SVG('<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5"/><path d="M5 11.5v5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-5"/>'),
  best:DOCK_SVG('<path d="M7.5 4.5h9v4.2a4.5 4.5 0 0 1-9 0V4.5Z"/><path d="M7.5 6.5H4.8a.8.8 0 0 0-.8.9c.3 2.3 1.6 3.6 3.9 3.9M16.5 6.5h2.7a.8.8 0 0 1 .8.9c-.3 2.3-1.6 3.6-3.9 3.9"/><path d="M12 13.2v3.3M8.5 20h7M9.5 16.5h5l.5 3.5h-6l.5-3.5Z"/>'),
  coach:DOCK_SVG('<path d="M9 4.5a3.5 3.5 0 0 0-3.4 4.3A3.6 3.6 0 0 0 4 12a3.6 3.6 0 0 0 2.4 3.4A3.4 3.4 0 0 0 12 18V5.6A3.4 3.4 0 0 0 9 4.5Z"/><path d="M15 4.5a3.5 3.5 0 0 1 3.4 4.3A3.6 3.6 0 0 1 20 12a3.6 3.6 0 0 1-2.4 3.4A3.4 3.4 0 0 1 12 18"/><path d="M12 18v2.5"/>'),
  chat:DOCK_SVG('<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4.5 3.5V16.5h-1a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Z"/><path d="M8 10h8M8 13h5"/>'),
  settings:DOCK_SVG('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M4.1 7.4l2.3 1.3M17.6 15.3l2.3 1.3M4.1 16.6l2.3-1.3M17.6 8.7l2.3-1.3"/><circle cx="12" cy="12" r="7"/>'),
  paste:DOCK_SVG('<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3.5h6v1M9 3.5h6v2.5H9z"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>'),
  studio:DOCK_SVG('<rect x="3" y="6.5" width="13" height="11" rx="2.2"/><path d="m16 10.5 5-3v9l-5-3"/><circle cx="7" cy="10" r="1" fill="currentColor"/>'),
  refresh:DOCK_SVG('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/>'),
  bol:DOCK_SVG('<path d="M3.5 7h9M3.5 12h6M3.5 17h8"/><path d="M17.5 4 14 12.5h4L16.5 20"/>'),
  sweat:DOCK_SVG('<path d="M2.5 12.5h4l2-5 3.5 10 2.5-7 1.5 2h5.5"/>'),
  recap:DOCK_SVG('<path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5v-17Z"/><path d="m9 11 2.2 2.2L15.5 9"/>'),
  rooms:DOCK_SVG('<rect x="4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.8"/><circle cx="16.7" cy="16.7" r="3.5"/>'),
  share:DOCK_SVG('<path d="M12 15.5V3.8M7.8 7.6 12 3.4l4.2 4.2"/><path d="M8 10.5H6.2a1.7 1.7 0 0 0-1.7 1.7v6.6a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7v-6.6a1.7 1.7 0 0 0-1.7-1.7H16"/>'),
  dot:DOCK_SVG('<circle cx="12" cy="12" r="3.5"/>')
};
/* what each header tab is, in a few words (a tab this list doesn't know still shows, with its own name) */
const DOCK_TAB_META={
  games:{lab:'Games',sub:'Today\'s board, sims, intake'},today:{lab:'Today',sub:'The official card'},banker:{lab:'Banker',sub:'Banker picks and parlays'},
  mine:{lab:'My Games',sub:'Games you\'re on, live'},tickets:{lab:'Tickets',sub:'Build, track, grade'},grades:{lab:'Record',sub:'Every graded call'},
  money:{lab:'Bankroll',sub:'Stakes, units, the bank'},best:{lab:'Best',sub:'Best plays, share card'},coach:{lab:'Coach',sub:'What the record says'},
  chat:{lab:'Chat',sub:'Ask the desk'},settings:{lab:'Settings',sub:'Keys, sync, look'},recap:{lab:'Recap',sub:'Yesterday in one page'},
  sharp:{lab:'Sharp',sub:'Sharp money'},intel:{lab:'Intel',sub:'Injuries, news, weather'}};

/* ── pure: the four pinned rooms. Saved ids that still exist, in order, no repeats, then defaults, then whatever's left. ── */
function dockPinsFrom(saved,avail,n){n=n||DOCK_N;const ok=new Set(avail||[]);const out=[];
  const add=id=>{if(out.length<n&&ok.has(id)&&!out.includes(id)&&id!=='rooms'&&id!=='share')out.push(id);};
  (Array.isArray(saved)?saved:[]).forEach(add);DOCK_DEFAULT.forEach(add);(avail||[]).forEach(add);return out;}
/* ── pure: which dock slot lights. s={sheet, share, deck, deckRoom, tab, pins} ── */
function dockActive(s){s=s||{};const pins=s.pins||[];if(s.sheet)return'rooms';if(s.share)return'share';
  if(s.sweat)return pins.includes('sweat')?'sweat':'rooms';
  if(s.deck){const r=s.deckRoom==='forge'&&pins.includes('forge')?'forge':'deck';return pins.includes(r)?r:'rooms';}
  if(s.tab&&pins.includes(s.tab))return s.tab;return s.tab?'rooms':null;}
/* ── pure: Jump search over rooms (name, words, sub) ── */
function dockMatch(rooms,q){q=String(q||'').trim().toLowerCase();if(!q)return rooms.slice();
  const words=q.split(/\s+/);return rooms.filter(r=>{const hay=(r.lab+' '+(r.sub||'')+' '+(r.words||'')+' '+r.id).toLowerCase();return words.every(w=>hay.includes(w));});}

/* ── state ── */
const DOCK={on:false,sheet:false,edit:false,deckRoom:'deck',q:'',raf:0,mo:null,pinsCache:null};
if(typeof window!=='undefined'){window.D4_DOCK_ROOMS=window.D4_DOCK_ROOMS||[];}

function dockGet(k,d){try{if(typeof get==='function')return get(k,d);const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function dockSet(k,v){try{if(typeof set==='function')return set(k,v);localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function dockNavName(b){return((b.getAttribute('onclick')||'').match(/tab\('(\w+)'/)||[])[1]||'';}
function dockNavBtns(){const nav=document.querySelector('nav');return nav?[...nav.querySelectorAll('button')].filter(b=>dockNavName(b)):[];}
function dockTabBtn(n){return dockNavBtns().find(b=>dockNavName(b)===n)||null;}
function dockBtnLab(b){const c=b.cloneNode(true);c.querySelectorAll('.n').forEach(x=>x.remove());return(c.textContent||'').replace(/\s+/g,' ').trim();}
function dockCount(b){const n=b&&b.querySelector('.n');const t=n?String(n.textContent||'').trim():'';return t&&t!=='0'?t:'';}
function dockDeckOpen(){return!!document.getElementById('deckLayer');}
function dockSweatOpen(){return!!document.getElementById('sweatLayer');}
function dockShareOpen(){return!!document.getElementById('socLayer');}

/* every room on this page: the morning tools, then each header tab, then anything another module added */
function dockRooms(){const R=[];const has=f=>typeof window[f]==='function';
  if(has('deckOpen'))R.push({id:'deck',lab:'Run',name:'Command Deck',sub:'The morning run, every sport',words:'deck morning command sun',group:'run',run:()=>dockGoDeck()});
  if(has('socOpen'))R.push({id:'share',lab:'Share',name:'Share the videos',sub:'TikTok, YouTube, X, Snapchat',words:'socials social video videos send post tiktok youtube shorts instagram reels facebook x twitter snapchat platforms',group:'run',fixed:true,
    count:window.SOC_LEFT>0?String(window.SOC_LEFT):'',run:()=>{dockSheetClose(true);window.socOpen();dockPaint();}});
  if(has('deckOpen')&&has('forgeJump'))R.push({id:'forge',lab:'Forge',name:'Ticket Forge',sub:'Safe, Balanced, Swing tickets',words:'ticket forge build parlay',group:'run',run:()=>dockGoForge()});
  if(has('snapPasteNow')||has('deckPasteShots'))R.push({id:'paste',lab:'Paste',name:'Paste shots',sub:'File the clipboard, any sport',words:'snap intake screenshot clipboard',group:'run',
    run:()=>{dockSheetClose(true);dockLeaveShare();if(has('snapPasteNow'))return window.snapPasteNow();window.deckOpen();return window.deckPasteShots();}});
  if(has('refreshEverything'))R.push({id:'refresh',lab:'Refresh',name:'Refresh everything',sub:'Odds, scores, sims for this page',words:'reload update pull',group:'run',
    run:()=>{dockSheetClose(true);dockLeaveDeck();const b=dockTabBtn('games');if(b&&!b.classList.contains('on')&&typeof tab==='function')tab('games',b);window.refreshEverything();}});
  if(has('pullLiveOdds'))R.push({id:'bol',lab:'BetOnline',name:'BetOnline lines',sub:'Your book\'s board, every sport',words:'lines odds book sportsbetting',group:'run',
    run:()=>{dockSheetClose(true);dockLeaveShare();window.pullLiveOdds();}});
  if(has('sweatOpen'))R.push({id:'sweat',lab:'Sweat',name:'Sweat Board',sub:'Every open ticket, live',words:'live sweat hedge',group:'run',
    run:()=>{dockSheetClose(true);dockLeaveShare();const box=document.getElementById('sweatLayer');if(box){try{box.scrollTo({top:0,behavior:'smooth'});}catch(e){box.scrollTop=0;}}else window.sweatOpen();dockPaint();}});
  if(has('deckStudio'))R.push({id:'studio',lab:'Studio',name:'Studio',sub:'Reels: prompter + lower third',words:'reel video camera record',group:'run',ext:true,run:()=>{dockSheetClose(true);window.deckStudio();}});
  dockNavBtns().forEach(b=>{const n=dockNavName(b);if(R.some(r=>r.id===n))return;const M=DOCK_TAB_META[n]||{};const lab=M.lab||dockBtnLab(b)||n;
    R.push({id:n,lab,name:lab,sub:M.sub||'',words:dockBtnLab(b),group:'desk',tab:true,count:dockCount(b),run:()=>dockGoTab(n)});});
  (window.D4_DOCK_ROOMS||[]).forEach(x=>{if(!x||!x.id||typeof x.run!=='function'||R.some(r=>r.id===x.id))return;
    R.push({id:String(x.id),lab:String(x.lab||x.id),name:String(x.name||x.lab||x.id),sub:String(x.sub||''),words:String(x.words||''),group:x.group==='desk'?'desk':'run',icoHtml:x.ico,
      run:()=>{dockSheetClose(true);dockLeaveShare();x.run();}});});
  return R;}
function dockIco(r){if(!r)return DOCK_ICO.dot;if(r.icoHtml&&/^<svg[\s>]/.test(String(r.icoHtml)))return r.icoHtml;return DOCK_ICO[r.id]||DOCK_ICO.dot;}
function dockPins(R){R=R||dockRooms();const ids=R.map(r=>r.id);
  /* while editing, the dock shows exactly what's chosen (so one can come off before another goes on); Done fills it back to four */
  if(DOCK.edit&&DOCK.draft)return DOCK.draft.filter(id=>ids.includes(id)).slice(0,DOCK_N);
  return dockPinsFrom(dockGet(DOCK_PINS_KEY,null),ids);}
function dockEditEnd(){if(!DOCK.edit)return;const R=dockRooms();const fill=dockPinsFrom(DOCK.draft||[],R.map(r=>r.id));DOCK.edit=false;DOCK.draft=null;dockSet(DOCK_PINS_KEY,fill);}
function dockCurTab(){const b=dockNavBtns().find(x=>x.classList.contains('on'));return b?dockNavName(b):'';}

/* ── going places ── */
function dockLeaveShare(){if(dockShareOpen()&&typeof socClose==='function')socClose();}
function dockLeaveSweat(){dockLeaveShare();if(dockSweatOpen()&&typeof sweatClose==='function')sweatClose();}
function dockLeaveDeck(){dockLeaveSweat();if(dockDeckOpen()&&typeof deckClose==='function')deckClose();}
function dockGoTab(n){dockSheetClose(true);dockLeaveDeck();const b=dockTabBtn(n);if(!b||typeof tab!=='function')return;
  if(b.classList.contains('on')){try{window.scrollTo({top:0,behavior:'smooth'});}catch(e){window.scrollTo(0,0);}}else{tab(n,b);try{window.scrollTo(0,0);}catch(e){}}
  dockPaint();}
function dockGoDeck(){dockSheetClose(true);dockLeaveSweat();DOCK.deckRoom='deck';const box=document.getElementById('deckLayer');
  if(box){try{box.scrollTo({top:0,behavior:'smooth'});}catch(e){box.scrollTop=0;}}else window.deckOpen();dockPaint();}
function dockGoForge(){dockSheetClose(true);dockLeaveSweat();DOCK.deckRoom='forge';if(!dockDeckOpen())window.deckOpen();setTimeout(()=>{try{window.forgeJump();}catch(e){}},60);dockPaint();}

/* ── the look: warm black glass, the machine's gold, a sliding pill ── */
function dockCss(){if(document.getElementById('dockCss'))return;const s=document.createElement('style');s.id='dockCss';s.textContent=`
:root{--md-gold:#FFC72C;--md-gold2:#F2A51E;--md-cream:rgba(240,234,218,.78);--md-mute:rgba(240,234,218,.5);
  --md-spring:linear(0,.05,.168,.317,.472,.617,.742,.843,.92,.975,1.012,1.033,1.044,1.046,1.043,1.038,1.031,1.023,1.017,1.011,1.007,1.003,1.001,.999,.998,.998,1)}
#mDock{display:none}
body.bnav.mdock-on nav{display:none!important}
body.bnav.mdock-on #mDock{display:flex;position:fixed;z-index:9700;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));
  bottom:calc(10px + env(safe-area-inset-bottom));align-items:stretch;gap:2px;padding:6px;border-radius:26px;margin:0;
  background:#0c0b08;background:linear-gradient(180deg,rgba(40,33,16,.9),rgba(7,7,8,.96));-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);
  border:1px solid rgba(255,214,120,.2);box-shadow:0 18px 40px -10px rgba(0,0,0,.85),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,236,190,.2),inset 0 -1px 0 rgba(0,0,0,.45);
  font-family:"Barlow Semi Condensed",Barlow,Archivo,Inter,system-ui,sans-serif}
#mDock::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(104deg,transparent 28%,rgba(255,226,150,.08) 44%,transparent 58%)}
#mDock .md-pill{position:absolute;z-index:0;top:6px;bottom:6px;left:0;width:0;border-radius:20px;pointer-events:none;opacity:0;
  background:radial-gradient(120% 140% at 50% 0%,rgba(255,214,100,.34),rgba(255,199,44,.1) 60%,transparent);box-shadow:inset 0 0 0 1px rgba(255,199,44,.5),0 6px 18px -6px rgba(255,199,44,.5)}
#mDock .md-pill.ready{transition:transform .55s var(--md-spring),width .55s var(--md-spring),opacity .2s}
#mDock button{-webkit-appearance:none;appearance:none;position:relative;z-index:1;flex:1 1 0;min-width:0;display:grid;justify-items:center;align-content:center;gap:4px;
  margin:0;padding:8px 0 6px;border:0!important;border-radius:20px;background:none!important;box-shadow:none!important;color:var(--md-cream);cursor:pointer;
  font:700 11px/1 "Barlow Semi Condensed",Barlow,Archivo,Inter,sans-serif;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;-webkit-tap-highlight-color:transparent;transition:color .2s}
#mDock button svg{width:24px;height:24px;transition:transform .35s var(--md-spring)}
#mDock button span.md-l{max-width:100%;overflow:hidden;text-overflow:ellipsis;padding:0 2px}
#mDock button[aria-current="page"],#mDock button.md-rooms[aria-expanded="true"]{color:var(--md-gold)}
#mDock button[aria-current="page"] svg{transform:translateY(-1px) scale(1.06)}
#mDock button:active svg{transform:scale(.9)}
#mDock button:focus-visible{outline:2px solid var(--md-gold);outline-offset:-2px}
#mDock .md-n{position:absolute;top:3px;left:calc(50% + 7px);min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--md-gold);color:#120d02;
  font:800 10.5px/17px "Barlow Semi Condensed",Barlow,sans-serif;letter-spacing:0;text-align:center;box-shadow:0 0 0 2px #0c0b08}
#mDock .md-dot{position:absolute;top:5px;left:calc(50% + 9px);width:8px;height:8px;border-radius:50%;background:#E5484D;box-shadow:0 0 0 2px #0c0b08;animation:mdPulse 1.6s infinite}
@keyframes mdPulse{50%{opacity:.35}}
/* what sat over the old bar moves up to clear the dock */
body.bnav.mdock-on main{padding-bottom:calc(104px + env(safe-area-inset-bottom))!important}
body.bnav.mdock-on .slip{bottom:calc(86px + env(safe-area-inset-bottom))!important;border-radius:16px!important;left:10px!important;right:10px!important;width:auto!important}
body.bnav.mdock-on #dToastBox,body.bnav.mdock-on #deskToast{bottom:calc(98px + env(safe-area-inset-bottom))!important}
body.bnav.mdock-on #fbpFab{bottom:calc(96px + env(safe-area-inset-bottom))!important}
body.bnav.mdock-on #deckLayer .dk,body.bnav.mdock-on #sweatLayer .sw{padding-bottom:calc(112px + env(safe-area-inset-bottom))}
/* v3.5.122 · every sheet that rises from the bottom ends above the dock: Review ticket's Clear all / Lock in, a slate update's Post it / Cancel,
   the Share sheets' Close, the radio's last Save and its player bar all sat under it */
body.bnav.mdock-on{--edge-bot:calc(104px + env(safe-area-inset-bottom,0px))}
body.bnav.mdock-on .slip-sheet{padding-bottom:0}body.bnav.mdock-on .slip-sheet-foot,body.bnav.mdock-on .setup{padding-bottom:var(--edge-bot)}
body.bnav.mdock-on #radioBar,body.bnav.mdock-on #legPop{bottom:var(--edge-bot)!important}
/* Rooms: a dark glass sheet that rises over the page; the dock stays put under the thumb */
#mdScrim{position:fixed;inset:0;z-index:9600;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:mdFade .25s ease-out}
@keyframes mdFade{from{opacity:0}}
#mdSheet{position:fixed;z-index:9650;left:0;right:0;bottom:0;max-height:min(84vh,760px,calc(100dvh - var(--edge-top,0px) - 8px));overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
  padding:0 16px calc(104px + env(safe-area-inset-bottom));border-radius:26px 26px 0 0;color:#efe9da;
  background:#0d0c09;background:linear-gradient(180deg,rgba(34,29,15,.97),rgba(8,8,9,.985) 40%);-webkit-backdrop-filter:blur(24px) saturate(1.4);backdrop-filter:blur(24px) saturate(1.4);
  border-top:1px solid rgba(255,214,120,.22);box-shadow:0 -24px 70px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,236,190,.16);
  font-family:Barlow,Inter,system-ui,sans-serif;animation:mdUp .5s var(--md-spring)}
@keyframes mdUp{from{transform:translateY(40%);opacity:.4}}
#mdSheet *{box-sizing:border-box}
#mdSheet .md-h{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;margin:0 -16px 6px;padding:22px 16px 12px;
  background:linear-gradient(180deg,#1e1a0e,#16130b);border-bottom:1px solid rgba(255,214,120,.1)}
#mdSheet .md-h::before{content:"";position:absolute;left:50%;top:8px;width:38px;height:5px;margin-left:-19px;border-radius:3px;background:rgba(240,234,218,.28)}
#mdSheet .md-h h2{flex:1;margin:0;font:italic 900 28px/1 "Barlow Condensed","Barlow Semi Condensed",Archivo,sans-serif;letter-spacing:.02em;text-transform:uppercase;
  background:linear-gradient(180deg,#FFF2BD,#FFC72C 55%,#C98A12);-webkit-background-clip:text;background-clip:text;color:transparent}
#mdSheet .md-h small{display:block;margin-top:4px;font:500 12.5px/1.2 Barlow,sans-serif;color:var(--md-mute);-webkit-text-fill-color:var(--md-mute)}
#mdSheet .md-x{-webkit-appearance:none;appearance:none;flex:none;width:44px;height:44px;border-radius:50%;border:0;box-shadow:none;background:rgba(255,255,255,.09);color:#efe9da;font-size:16px;cursor:pointer}
#mdSheet .md-jump{display:flex;align-items:center;gap:10px;margin:8px 0 6px;padding:0 14px;min-height:48px;border-radius:16px;background:rgba(0,0,0,.4);box-shadow:inset 0 0 0 1.5px rgba(255,199,44,.32)}
#mdSheet .md-jump:focus-within{box-shadow:inset 0 0 0 2px var(--md-gold)}
#mdSheet .md-jump svg{flex:none;width:20px;height:20px;color:var(--md-gold)}
#mdSheet .md-jump input{flex:1;min-width:0;border:0!important;background:none!important;box-shadow:none!important;color:#efe9da;font:600 16px Barlow,sans-serif;outline:none;padding:0;margin:0}
#mdSheet .md-k{display:flex;align-items:center;gap:8px;margin:16px 2px 8px;font:800 12px/1 "Barlow Semi Condensed",Barlow,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#d9a92a}
#mdSheet .md-k::after{content:"";flex:1;height:1px;background:rgba(217,169,42,.28)}
#mdSheet .md-sports{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:2px 16px}
#mdSheet .md-sports::-webkit-scrollbar{display:none}
#mdSheet .md-sp{-webkit-appearance:none;appearance:none;flex:none;min-height:38px;padding:0 14px;border-radius:99px;border:1px solid rgba(240,234,218,.16);background:rgba(255,255,255,.05);
  color:#efe9da;font:800 13.5px/1 "Barlow Semi Condensed",Barlow,sans-serif;letter-spacing:.03em;cursor:pointer;white-space:nowrap}
#mdSheet .md-sp.on{background:linear-gradient(135deg,#FFD84D,#F5B000);border-color:transparent;color:#120d02;box-shadow:0 6px 16px -8px rgba(255,199,44,.9)}
#mdSheet .md-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media (min-width:560px){#mdSheet .md-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
#mdSheet .md-rm{-webkit-appearance:none;appearance:none;position:relative;display:flex;align-items:center;gap:10px;min-height:66px;padding:10px 12px;margin:0;border:0;border-radius:16px;text-align:left;cursor:pointer;
  background:linear-gradient(160deg,rgba(255,255,255,.08),rgba(255,255,255,.02));box-shadow:inset 0 0 0 1px rgba(255,236,190,.1);color:#efe9da;-webkit-tap-highlight-color:transparent;transition:transform .2s var(--md-spring)}
#mdSheet .md-rm:active{transform:scale(.97)}
#mdSheet .md-ic{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:rgba(0,0,0,.42);color:var(--md-gold);box-shadow:inset 0 0 0 1px rgba(255,199,44,.18)}
#mdSheet .md-ic svg{width:21px;height:21px}
#mdSheet .md-t{min-width:0}
#mdSheet .md-t b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:800 15px/1.12 Barlow,sans-serif;padding-right:14px}
#mdSheet .md-t small{display:block;margin-top:3px;font:500 11.5px/1.3 Barlow,sans-serif;color:var(--md-mute)}
#mdSheet .md-rm.here{box-shadow:inset 0 0 0 1.5px rgba(255,199,44,.65)}
#mdSheet .md-c{position:absolute;top:8px;right:10px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--md-gold);color:#120d02;font:800 11px/18px Barlow,sans-serif;text-align:center}
#mdSheet .md-ext{position:absolute;top:9px;right:11px;font:700 11px/1 Barlow,sans-serif;color:var(--md-mute)}
#mdSheet .md-pin{position:absolute;top:8px;right:8px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.12);color:rgba(240,234,218,.7);font:800 12px/1 Barlow,sans-serif}
#mdSheet.editing .md-rm.pinned{box-shadow:inset 0 0 0 2px var(--md-gold)}
#mdSheet.editing .md-rm.pinned .md-pin{background:var(--md-gold);color:#120d02}
#mdSheet .md-none{margin:4px 2px 10px;font:500 14px/1.4 Barlow,sans-serif;color:var(--md-mute)}
#mdSheet .md-note{margin:2px 2px 0;font:500 13px/1.4 Barlow,sans-serif;color:var(--md-cream)}
#mdSheet .md-note b{color:var(--md-gold)}
#mdSheet .md-foot{display:flex;gap:8px;margin:18px 0 0}
#mdSheet .md-foot button{-webkit-appearance:none;appearance:none;flex:1;min-height:48px;border-radius:14px;cursor:pointer;font:800 14px/1 Barlow,sans-serif;letter-spacing:.02em;
  border:1px solid rgba(255,199,44,.4);background:rgba(20,16,6,.9);color:var(--md-gold)}
#mdSheet .md-foot button.gold{background:linear-gradient(135deg,#FFD84D,#F5B000);color:#120d02;border-color:transparent}
@media (prefers-reduced-motion:reduce){#mDock .md-pill.ready,#mDock button svg,#mdSheet .md-rm{transition:none}#mdSheet,#mdScrim{animation:none}#mDock .md-dot{animation:none}}
@media (prefers-reduced-transparency:reduce),(prefers-contrast:more){#mDock,#mdSheet{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;background:#0c0b08!important}#mDock::before{display:none}}
`;document.head.appendChild(s);}

/* ── the dock ── */
function dockPending(){try{const p=dockGet('d4.intakepending',{})||{};return Object.keys(p).some(k=>{const v=p[k];return Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length:!!v;});}catch(e){return false;}}
function dockBuild(){let d=document.getElementById('mDock');if(d)return d;d=document.createElement('div');d.id='mDock';d.setAttribute('role','navigation');d.setAttribute('aria-label','Rooms dock');
  document.body.appendChild(d);d.addEventListener('click',ev=>{const b=ev.target.closest('button[data-room]');if(!b)return;const id=b.getAttribute('data-room');
    if(id==='rooms'){DOCK.sheet?dockSheetClose():dockSheetOpen();return;}const r=dockRooms().find(x=>x.id===id);if(r)r.run();});return d;}
function dockPaint(){if(!DOCK.on)return;const d=dockBuild();const R=dockRooms();const pins=dockPins(R);const by=Object.fromEntries(R.map(r=>[r.id,r]));
  const act=dockActive({sheet:DOCK.sheet,share:dockShareOpen(),sweat:dockSweatOpen(),deck:dockDeckOpen(),deckRoom:DOCK.deckRoom,tab:dockCurTab(),pins});
  const sig=pins.join(',')+'|'+act+'|'+DOCK.sheet+'|'+pins.map(id=>(by[id]&&by[id].count)||'').join(',')+'|'+dockPending()+'|'+(by.share?'s'+by.share.count:'');
  if(d.__sig!==sig){d.__sig=sig;
    d.innerHTML='<span class="md-pill" aria-hidden="true"></span>'+pins.concat(by.share?['share']:[]).map(id=>{const r=by[id];const cur=act===id;
      const badge=id==='deck'&&dockPending()?'<i class="md-dot" title="Lines waiting to file"></i>':r.count?`<i class="md-n">${dockEsc(r.count)}</i>`:'';
      return`<button type="button" data-room="${dockEsc(id)}"${cur?' aria-current="page"':''} aria-label="${dockEsc(r.name||r.lab)}">${dockIco(r)}<span class="md-l">${dockEsc(r.lab)}</span>${badge}</button>`;}).join('')+
      `<button type="button" class="md-rooms" data-room="rooms" aria-haspopup="dialog" aria-expanded="${DOCK.sheet?'true':'false'}"${act==='rooms'&&!DOCK.sheet?' aria-current="page"':''}>${DOCK_ICO.rooms}<span class="md-l">Rooms</span></button>`;}
  dockPill();}
function dockPill(){const d=document.getElementById('mDock');if(!d)return;const pill=d.querySelector('.md-pill');if(!pill)return;
  const on=d.querySelector('button[aria-current="page"],button.md-rooms[aria-expanded="true"]');
  if(!on||!d.offsetWidth){pill.style.opacity='0';return;}
  const x=on.offsetLeft,w=on.offsetWidth;const first=!pill.classList.contains('ready');
  pill.style.width=w+'px';pill.style.transform=`translateX(${x}px)`;pill.style.opacity='1';
  if(first)requestAnimationFrame(()=>requestAnimationFrame(()=>pill.classList.add('ready')));}
function dockSoon(){if(DOCK.raf)return;DOCK.raf=(typeof requestAnimationFrame==='function'?requestAnimationFrame:setTimeout)(()=>{DOCK.raf=0;dockPaint();});}

/* ── Rooms ── */
function dockSports(){return[...document.querySelectorAll('[id^="sportBtn-"]')].map(b=>({sp:b.id.replace('sportBtn-',''),lab:(b.textContent||'').trim()}));}
function dockHereSport(){return String((typeof window!=='undefined'&&(window.__PAGE_SPORT__||window.ACTIVE_SPORT))||'');}
function dockSheetHtml(){const R=dockRooms();const pins=dockPins(R);const act=dockActive({share:dockShareOpen(),sweat:dockSweatOpen(),deck:dockDeckOpen(),deckRoom:DOCK.deckRoom,tab:dockCurTab(),pins:R.map(r=>r.id)});
  const hits=dockMatch(R,DOCK.q);const tile=r=>{const pi=pins.indexOf(r.id);const corner=DOCK.edit?`<i class="md-pin">${r.fixed?'✓':pi>=0?pi+1:'＋'}</i>`:r.count?`<i class="md-c">${dockEsc(r.count)}</i>`:r.ext?'<i class="md-ext">↗</i>':'';
    return`<button type="button" class="md-rm${act===r.id?' here':''}${pi>=0||(DOCK.edit&&r.fixed)?' pinned':''}" data-go="${dockEsc(r.id)}"><span class="md-ic">${dockIco(r)}</span><span class="md-t"><b>${dockEsc(r.name||r.lab)}</b>${r.sub?`<small>${dockEsc(r.sub)}</small>`:''}</span>${corner}</button>`;};
  const run=hits.filter(r=>r.group==='run'),desk=hits.filter(r=>r.group!=='run');const sports=dockSports(),here=dockHereSport();
  const q=DOCK.q.trim();
  return`<div class="md-h"><div style="flex:1;min-width:0"><h2 id="mdTitle">${DOCK.edit?'Edit dock':'Rooms'}</h2><small>${DOCK.edit?'Tap a room to put it on or take it off. Four fit; Share and Rooms always stay.':'Every room on the machine, one tap away'}</small></div>
      <button type="button" class="edge-x md-x" data-act="close" aria-label="Close">✕</button></div>
    <label class="md-jump">${DOCK_SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>')}<input id="mdQ" type="search" enterkeyhint="go" autocomplete="off" spellcheck="false" placeholder="Jump to a room…" value="${dockEsc(DOCK.q)}" aria-label="Jump to a room"></label>
    ${DOCK.edit?`<p class="md-note">On the dock now: <b>${pins.map(id=>dockEsc((R.find(r=>r.id===id)||{}).lab||id)).join(' · ')}</b></p>`:''}
    ${!q&&!DOCK.edit&&sports.length>1?`<div class="md-k">Sport</div><div class="md-sports">${sports.map(s=>`<button type="button" class="md-sp${s.sp===here?' on':''}" data-sp="${dockEsc(s.sp)}">${dockEsc(s.lab)}</button>`).join('')}</div>`:''}
    ${run.length?`<div class="md-k">Morning run</div><div class="md-grid">${run.map(tile).join('')}</div>`:''}
    ${desk.length?`<div class="md-k">The desk</div><div class="md-grid">${desk.map(tile).join('')}</div>`:''}
    ${!hits.length?`<p class="md-none">No room called “${dockEsc(q)}”.</p>`:''}
    <div class="md-foot">${DOCK.edit?'<button type="button" data-act="reset">Reset to default</button><button type="button" class="gold" data-act="done">Done</button>':'<button type="button" data-act="edit">Edit dock</button>'}</div>`;}
function dockSheetRender(){const sh=document.getElementById('mdSheet');if(!sh)return;const hadQ=document.activeElement&&document.activeElement.id==='mdQ';const pos=hadQ?document.activeElement.selectionStart:null;
  sh.classList.toggle('editing',DOCK.edit);sh.innerHTML=dockSheetHtml();
  const spOn=sh.querySelector('.md-sp.on');if(spOn&&spOn.parentNode){const r=spOn.parentNode;r.scrollLeft=Math.max(0,spOn.offsetLeft-r.clientWidth/2+spOn.offsetWidth/2);}
  if(hadQ){const q=document.getElementById('mdQ');if(q){q.focus();try{q.setSelectionRange(pos,pos);}catch(e){}}}}
function dockTogglePin(id){const R=dockRooms();let p=dockPins(R);
  if((R.find(r=>r.id===id)||{}).fixed){try{if(typeof deskToast==='function')deskToast('Share always stays on the dock.',2600);}catch(e){}return;}if(p.includes(id)){p=p.filter(x=>x!==id);}
  else{if(p.length>=DOCK_N){try{if(typeof deskToast==='function')deskToast('The dock holds four. Take one off first.',2600);}catch(e){}return;}p.push(id);}
  /* a dock with fewer than four fills back from the defaults, so save exactly what's chosen plus the fill */
  DOCK.draft=p;dockSet(DOCK_PINS_KEY,p);dockSheetRender();dockPaint();}
function dockSheetOpen(){if(DOCK.sheet)return;DOCK.sheet=true;DOCK.q='';DOCK.edit=false;
  const sc=document.createElement('div');sc.id='mdScrim';sc.onclick=()=>dockSheetClose();document.body.appendChild(sc);
  const sh=document.createElement('div');sh.id='mdSheet';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-labelledby','mdTitle');document.body.appendChild(sh);
  sh.addEventListener('click',ev=>{const t=ev.target.closest('button');if(!t)return;
    const act=t.getAttribute('data-act');if(act==='close')return dockSheetClose();if(act==='edit'){DOCK.draft=dockPins();DOCK.edit=true;DOCK.q='';dockSheetRender();return dockPaint();}
    if(act==='done'){dockEditEnd();dockSheetRender();return dockPaint();}if(act==='reset'){DOCK.draft=DOCK_DEFAULT.slice();dockSet(DOCK_PINS_KEY,DOCK.draft.slice());dockSheetRender();return dockPaint();}
    const sp=t.getAttribute('data-sp');if(sp){if(sp!==dockHereSport()&&typeof doSportSwitch==='function'){dockSheetClose(true);doSportSwitch(sp);}return;}
    const id=t.getAttribute('data-go');if(!id)return;if(DOCK.edit)return dockTogglePin(id);const r=dockRooms().find(x=>x.id===id);if(r)r.run();});
  sh.addEventListener('input',ev=>{if(ev.target&&ev.target.id==='mdQ'){DOCK.q=ev.target.value;dockSheetRender();}});
  sh.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target&&ev.target.id==='mdQ'){const h=dockMatch(dockRooms(),DOCK.q);if(h.length===1||(h.length&&DOCK.q.trim())){ev.preventDefault();h[0].run();}}});
  dockSheetRender();dockPaint();}
function dockSheetClose(quiet){if(!DOCK.sheet)return;DOCK.sheet=false;dockEditEnd();['mdSheet','mdScrim'].forEach(id=>{const e=document.getElementById(id);if(e)e.remove();});if(!quiet)dockPaint();else dockSoon();}

/* ── on and off with the phone layout ── */
function dockApply(){const phone=!!(window.matchMedia&&window.matchMedia(DOCK_MQ).matches);DOCK.on=phone;document.body.classList.toggle('mdock-on',phone);
  if(phone){dockBuild();dockPaint();}else{dockSheetClose(true);}}
function dockBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&](bg|chain)=1/.test(location.search||''))return;
  if(!document.querySelector('nav'))return;dockCss();dockApply();
  /* repaint when a tab changes, a count changes, or the deck opens or closes, whoever did it */
  try{DOCK.mo=new MutationObserver(muts=>{if(muts.every(m=>m.target&&m.target.closest&&(m.target.closest('#mDock')||m.target.closest('#mdSheet'))))return;
      if(!dockDeckOpen())DOCK.deckRoom='deck';dockSoon();});
    const nav=document.querySelector('nav');if(nav)DOCK.mo.observe(nav,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
    DOCK.mo.observe(document.body,{childList:true});}catch(e){}
  window.addEventListener('resize',()=>{clearTimeout(DOCK.rt);DOCK.rt=setTimeout(()=>{dockApply();dockPill();},220);});
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&DOCK.sheet)dockSheetClose();});
  window.addEventListener('load',()=>setTimeout(()=>{dockApply();},400));}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(dockBoot,60));else setTimeout(dockBoot,60);}
if(typeof module!=='undefined'&&module.exports)module.exports={dockPinsFrom,dockActive,dockMatch,DOCK_DEFAULT,DOCK_PINS_KEY,DOCK_ICO};
