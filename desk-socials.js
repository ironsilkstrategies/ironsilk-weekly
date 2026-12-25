/* ══ machine v3.5.111 · 🎬 SOCIALS: EVERY NARRATED VIDEO, WHERE IT WENT, AND ONE TAP FOR THE REST (desk-socials.js) ══
   Dec 24, Chris: "a feature that allows me to share directly to all the platforms like TikTok etc without costing us… this shouldn't
   be difficult to do and it should be very clear and visible ui to make that happen".
   A 🎬 Socials tab in every sport page's header (beside ☀ Deck), or ?socials=1, opens one screen:
     · the newest narrated pick video (the robot makes them, autopilot/reads-run.mjs), playing right there, with Share to any app
       and Save video, and the older ones under it
     · AUTOMATIC: Facebook feed, Facebook Story, Telegram, Instagram Reel, Instagram Story, each with what the robot reported
       (posted, resting, off), read from the clip shelf's status file the robot writes after each post
     · ONE TAP: TikTok, YouTube Shorts, X, Snapchat, WhatsApp/Messages/more. X and Snapchat also get a Link button (X's free post
       link with the caption, Snapchat's free share page with TheDesk attached, no app review either way). Each opens the phone's share sheet with the video file in it
       (TikTok's own editor, X's composer…), so it costs nothing and needs no app review. On a computer that can't share files the
       video downloads and the platform's own upload page opens.
   The videos and the status come from the clip shelf (the repo's `clips` branch, served by raw.githubusercontent.com, open to
   anyone: everything there is already public). A tap is remembered on this device so the row reads "Sent". Changes no pick. */
const SOC_VER='3.5.109',SOC_REPO='ironsilkstrategies/ironsilk-weekly',SOC_RAW=`https://raw.githubusercontent.com/${SOC_REPO}/clips/`,SOC_MINE='d4.socsent';
const socEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SOC_AUTO=[['fb','Facebook feed','Page video post','#1877F2','f'],['fbStory','Facebook Story','Page story, 24 hours','#1877F2','f'],['tg','Telegram','Channel and lounge','#2AABEE','tg'],
  ['ig','Instagram Reel','Through the Facebook page','#C13584','ig'],['igStory','Instagram Story','Through the Facebook page, 24 hours','#C13584','ig']];
const SOC_SITE='https://ironsilkweekly.com/desk/';
/* [key, name, what it does, color, icon, upload page on a computer, direct link (or null), icon text color] */
const SOC_TAP=[['tiktok','TikTok','Opens TikTok with the video in it','#111111','tt','https://www.tiktok.com/upload',null],['yt','YouTube Shorts','Opens YouTube with the video in it','#FF0000','yt','https://www.youtube.com/upload',null],
  ['x','X','Video: pick X in the sheet. Link: opens a new post with the caption','#000000','X','https://x.com/compose/post',it=>`https://x.com/intent/post?text=${encodeURIComponent(socCaption(it,true))}&url=${encodeURIComponent(SOC_SITE)}`],
  ['snap','Snapchat','Video: pick Snapchat in the sheet. Link: opens Snapchat with TheDesk attached','#FFFC00','👻',null,()=>`https://www.snapchat.com/scan?attachmentUrl=${encodeURIComponent(SOC_SITE)}`,'#111111'],
  ['more','WhatsApp, Messages, more','Your phone\'s share sheet','#3A4651','+',null,null]];
/* ── pure: what a status value says ── */
function socState(v){if(v===true)return{t:'Posted',c:'ok'};if(v==='skip')return{t:'Not this kind',c:'mute'};if(v===false)return{t:'Didn\'t take',c:'warn'};return{t:'Not yet',c:'mute'};}
function socWhen(ts){try{return new Date(ts).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'});}catch(e){return'';}}
function socItems(index,status){return((index&&index.items)||[]).filter(x=>x&&x.path).map(x=>({...x,st:(status&&status[x.key])||null}));}
/* the caption that rides along on a one-tap share */
function socCaption(it,noUrl){return`${it.title||'The read'}: ${it.pick||''}. Who, what, when, where and why, read by ${it.narrator||'the desk'}. Free picks 30 minutes before every game${noUrl?'':': ironsilkweekly.com/desk'} #TheDesk #sportspicks`;}
/* the free direct link for a row (X's post page, Snapchat's share page), or null */
function socLink(k,it){const r=SOC_TAP.find(x=>x[0]===k);return r&&r[6]?r[6](it||{}):null;}

/* ── the screen ── */
const SOC={index:null,status:null,at:0,blob:{},cur:0,msg:''};
function socCss(){if(document.getElementById('socCss'))return;const s=document.createElement('style');s.id='socCss';s.textContent=`
#socLayer{position:fixed;inset:0;z-index:9001;overflow-y:auto;-webkit-overflow-scrolling:touch;color:#F4F6F8;background:radial-gradient(120% 60% at 50% 0%,#1a1406 0%,#0A0E13 55%) fixed,#0A0E13;font-family:'IBM Plex Sans',Inter,system-ui,sans-serif}
#socLayer *{box-sizing:border-box}#socLayer .sc{max-width:640px;margin:0 auto;padding:max(14px,env(safe-area-inset-top)) 16px 70px}
#socLayer .scTop{display:flex;align-items:center;gap:10px}#socLayer .scK{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.3em;color:#F2C94C}
#socLayer h2{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:34px;line-height:1.05;margin:4px 0 6px}#socLayer .scSub{color:rgba(244,246,248,.62);font-size:14px;line-height:1.4}
#socLayer .scX{margin-left:auto;background:none;border:1px solid #2a323c;color:#F4F6F8;border-radius:10px;width:38px;height:38px;font-size:18px}
#socLayer .scHero{margin-top:16px;border:2px solid #F2C94C;border-radius:20px;background:#141B23;padding:14px;display:flex;gap:14px;align-items:flex-start}
#socLayer .scVid{width:132px;flex:none;aspect-ratio:9/16;border-radius:14px;background:linear-gradient(180deg,#1D5F47,#0E3B2C);overflow:hidden;position:relative;display:flex;align-items:center;justify-content:center;border:0;padding:0}
#socLayer .scVid video{width:100%;height:100%;object-fit:cover}#socLayer .scPlay{width:0;height:0;border-top:20px solid transparent;border-bottom:20px solid transparent;border-left:32px solid #F2C94C}
#socLayer .scT{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:22px;line-height:1.1}#socLayer .scMeta{color:rgba(244,246,248,.6);font-size:13px;margin-top:6px}
#socLayer .scBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
#socLayer .scB{border:0;border-radius:999px;padding:11px 18px;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:15px;color:#F4F6F8;background:#1A222C;border:1.5px solid rgba(255,255,255,.22)}
#socLayer .scB.gold{color:#15130F;border:0;background:linear-gradient(90deg,#A97A1F,#F2D067 40%,#FFF2BD 55%,#E2B54A)}#socLayer .scB:disabled{opacity:.5}
#socLayer .scH{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.28em;margin:24px 0 4px}
#socLayer .scRow{display:flex;align-items:center;gap:12px;border:1.5px solid rgba(255,255,255,.10);background:#10151C;border-radius:16px;padding:10px 12px;margin-top:8px}
#socLayer .scIc{width:44px;height:44px;flex:none;border-radius:12px;display:flex;align-items:center;justify-content:center;font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:16px;color:#fff}
#socLayer .scN{font-family:Archivo,Inter,sans-serif;font-weight:900;font-size:17px}#socLayer .scD{color:rgba(244,246,248,.58);font-size:12.5px;margin-top:1px}
#socLayer .scChip{margin-left:auto;border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:600;white-space:nowrap;border:1.5px solid}
#socLayer .scChip.ok{color:#2FD67B;border-color:#2FD67B;background:rgba(47,214,123,.08)}#socLayer .scChip.warn{color:#F2C94C;border-color:#F2C94C;background:rgba(242,201,76,.08)}#socLayer .scChip.mute{color:rgba(244,246,248,.55);border-color:rgba(255,255,255,.2)}
#socLayer .scAct{margin-left:auto;display:flex;gap:6px;flex:none}#socLayer .scAct .scB{padding:9px 14px}#socLayer .scMsg{margin-top:12px;font-size:13px;color:#F2C94C;min-height:18px}
#socLayer .scOld{display:flex;gap:10px;overflow-x:auto;padding:4px 0 8px}#socLayer .scOld button{flex:none;width:150px;text-align:left;border:1.5px solid rgba(255,255,255,.12);background:#10151C;border-radius:14px;padding:10px;color:#F4F6F8}
#socLayer .scOld button.on{border-color:#F2C94C}#socLayer .scOld b{display:block;font-family:Archivo,Inter,sans-serif;font-size:14px;line-height:1.15}#socLayer .scOld span{font-size:11.5px;color:rgba(244,246,248,.55)}
.socTabBtn{white-space:nowrap}`;document.head.appendChild(s);}
async function socLoad(force){if(!force&&SOC.index&&Date.now()-SOC.at<60e3)return;const bust='?t='+Math.floor(Date.now()/60e3);
  try{const [a,b]=await Promise.all([fetch(SOC_RAW+'reads/index.json'+bust).then(r=>r.ok?r.json():null),fetch(SOC_RAW+'reads/status.json'+bust).then(r=>r.ok?r.json():null)]);SOC.index=a||{items:[]};SOC.status=b||{};SOC.at=Date.now();}
  catch(e){SOC.index=SOC.index||{items:[],err:1};}}
function socMine(){try{return(typeof get==='function'?get(SOC_MINE,{}):JSON.parse(localStorage.getItem(SOC_MINE)||'{}'))||{};}catch(e){return{};}}
function socMark(key,where){const M=socMine();M[key]={...(M[key]||{}),[where]:Date.now()};try{if(typeof set==='function')set(SOC_MINE,M);else localStorage.setItem(SOC_MINE,JSON.stringify(M));}catch(e){}}
function socRender(){const box=document.getElementById('socLayer');if(!box)return;const items=socItems(SOC.index,SOC.status),it=items[SOC.cur]||items[0],mine=it?(socMine()[it.key]||{}):{};
  const head=`<div class="scTop"><div><div class="scK">COMMAND · SOCIALS</div></div><button class="scX" aria-label="Close" onclick="socClose()">✕</button></div>
    <h2>Send it everywhere</h2><div class="scSub">Every narrated pick video the robot makes, where it already went, and one tap for the rest. Free, every platform.</div>`;
  if(!it){box.innerHTML=`<div class="sc">${head}<div class="scHero"><div class="scSub">${SOC.index?(SOC.index.err?'Couldn\'t reach the shelf just now. Close this and open it again to retry.':'No narrated videos on the shelf yet. The robot makes one for each Best 3 pick before its unlock.'):'Loading the shelf…'}</div></div></div>`;return;}
  const auto=SOC_AUTO.map(([k,n,d,c,ic])=>{const v=it.st?it.st[k]:undefined,S=socState(v);return`<div class="scRow"><div class="scIc" style="background:${c}">${ic}</div><div><div class="scN">${n}</div><div class="scD">${d}</div></div><div class="scChip ${S.c}">${S.t}${v===true&&it.st.at?' '+socWhen(it.st.at):''}</div></div>`;}).join('');
  const tap=SOC_TAP.map(([k,n,d,c,ic,up,lk,fg])=>`<div class="scRow"><div class="scIc" style="background:${c}${fg?';color:'+fg:''}">${ic}</div><div style="min-width:0"><div class="scN">${n}</div><div class="scD">${mine[k]?'Sent '+socWhen(mine[k])+' · ':''}${d}</div></div><div class="scAct">${lk?`<button class="scB" onclick="socGo('${k}')">Link</button>`:''}<button class="scB${k==='more'?'':' gold'}" onclick="socSend('${k}')">${mine[k]?'Again':lk?'Video':'Send'}</button></div></div>`).join('');
  const old=items.length>1?`<div class="scH" style="color:rgba(244,246,248,.6)">EARLIER VIDEOS</div><div class="scOld">${items.map((x,i)=>`<button class="${i===SOC.cur?'on':''}" onclick="socPick(${i})"><b>${socEsc(x.pick||x.title)}</b><span>${socEsc(x.game||'')} · ${socEsc(x.d||'')}</span></button>`).join('')}</div>`:'';
  box.innerHTML=`<div class="sc">${head}
    <div class="scHero"><button class="scVid" id="socVid" onclick="socPreview()" aria-label="Play">${SOC.blob[it.path]?`<video src="${SOC.blob[it.path].url}" controls playsinline autoplay></video>`:'<div class="scPlay"></div>'}</button>
      <div style="flex:1;min-width:0"><div class="scK">NEWEST${it.made?' · '+socWhen(it.made):''}</div><div class="scT">${socEsc(it.title)}</div>
        <div class="scMeta">${socEsc(it.pick||'')} · ${it.len||'?'} s · read by ${socEsc(it.narrator||'the desk')}${it.out?` · ${it.out} out`:''}</div>
        <div class="scBtns"><button class="scB gold" onclick="socSend('any')">Share to any app</button><button class="scB" onclick="socSave()">Save video</button><button class="scB" onclick="socLoad(true).then(socRender)">Refresh</button></div></div></div>
    <div class="scMsg" id="socMsg">${socEsc(SOC.msg)}</div>
    <div class="scH" style="color:#2FD67B">AUTOMATIC · FREE · NOTHING TO TAP</div>${auto}
    <div class="scH" style="color:#F2C94C">ONE TAP FROM YOUR PHONE · FREE</div>${tap}${old}</div>`;}
function socSay(m){SOC.msg=m;const el=document.getElementById('socMsg');if(el)el.textContent=m;}
async function socFile(it){if(SOC.blob[it.path])return SOC.blob[it.path];socSay('Bringing the video down…');
  const r=await fetch(SOC_RAW+it.path);if(!r.ok)throw new Error('the video couldn\'t be read ('+r.status+')');const b=new Blob([await r.arrayBuffer()],{type:'video/mp4'});
  const name=`TheDesk-${String(it.pick||'read').replace(/[^A-Za-z0-9.+-]+/g,'-')}.mp4`,file=new File([b],name,{type:'video/mp4'});SOC.blob[it.path]={blob:b,file,url:URL.createObjectURL(b),name};socSay('');return SOC.blob[it.path];}
function socCur(){const items=socItems(SOC.index,SOC.status);return items[SOC.cur]||items[0]||null;}
async function socPreview(){const it=socCur();if(!it)return;try{await socFile(it);socRender();}catch(e){socSay(e.message);}}
async function socSave(){const it=socCur();if(!it)return;try{const f=await socFile(it);const a=document.createElement('a');a.href=f.url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();socSay('Saved to your downloads.');}catch(e){socSay(e.message);}}
async function socSend(where){const it=socCur();if(!it)return;let f;try{f=await socFile(it);}catch(e){socSay(e.message);return;}
  const row=SOC_TAP.find(r=>r[0]===where),cap=socCaption(it);
  if(navigator.canShare&&navigator.canShare({files:[f.file]})){try{await navigator.share({files:[f.file],text:cap,title:it.title});socMark(it.key,where==='any'?'more':where);
      socSay(where==='tiktok'?'Pick TikTok in the sheet: the video lands in TikTok\'s editor, ready to post.':where==='x'?'Pick X in the sheet: the video lands in a new post.':where==='snap'?'Pick Snapchat in the sheet: the video lands in a new Snap.':where==='yt'?'Pick YouTube in the sheet and post it as a Short.':'Shared.');socRender();}
    catch(e){if(e&&e.name!=='AbortError')socSay('The share sheet didn\'t open: '+e.message);}return;}
  /* a computer: the file downloads, the caption is copied, the platform's upload page opens */
  await socSave();try{await navigator.clipboard.writeText(cap);}catch(e){}if(row&&row[5])window.open(row[5],'_blank','noopener');socMark(it.key,where==='any'?'more':where);
  socSay(row&&row[5]?`The video is in your downloads and the caption is copied. ${row[1]}'s upload page is open in a new tab.`:'The video is in your downloads and the caption is copied.');socRender();}
/* the direct link: X's new post with the caption, or Snapchat with TheDesk attached. Free, no file, no sign-in from us */
function socGo(k){const it=socCur(),u=socLink(k,it);if(!u||!it)return;window.open(u,'_blank','noopener');socMark(it.key,k);
  socSay(k==='x'?'X opens a new post with the caption and the TheDesk link. Post it from your account.':'Snapchat opens with TheDesk attached. Add it to a Snap or send it.');socRender();}
function socPick(i){SOC.cur=i;socRender();}
async function socOpen(){if(typeof document==='undefined')return;socCss();let box=document.getElementById('socLayer');
  if(!box){box=document.createElement('div');box.id='socLayer';box.setAttribute('role','dialog');box.setAttribute('aria-label','Socials');document.body.appendChild(box);}
  SOC.cur=0;SOC.msg='';socRender();await socLoad(true);socRender();
  try{if(history.replaceState&&!/[?&]socials=1/.test(location.search))history.replaceState(null,'',location.pathname+(location.search?location.search+'&':'?')+'socials=1'+location.hash);}catch(e){}}
function socClose(){const box=document.getElementById('socLayer');if(box)box.remove();
  try{if(history.replaceState)history.replaceState(null,'',location.pathname+location.search.replace(/([?&])socials=1(&|$)/,(m,a,b)=>b?a:'').replace(/\?$/,'')+location.hash);}catch(e){}}
function socBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||/[?&]bg=1/.test(location.search||''))return;
  try{const nav=document.querySelector('header nav');if(nav&&!nav.querySelector('.socTabBtn')){socCss();const b=document.createElement('button');b.className='socTabBtn';b.type='button';b.textContent='🎬 Socials';b.onclick=()=>socOpen();
      const deck=nav.querySelector('.deckTabBtn');nav.insertBefore(b,deck?deck.nextSibling:nav.firstChild);}}catch(e){}
  if(/[?&]socials=1/.test(location.search||'')||location.hash==='#socials')socOpen();}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(socBoot,50));else setTimeout(socBoot,50);}
if(typeof module!=='undefined'&&module.exports)module.exports={socState,socItems,socCaption,socLink,SOC_AUTO,SOC_TAP,SOC_VER};
