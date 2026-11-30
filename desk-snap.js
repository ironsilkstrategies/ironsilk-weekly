/* ═══════════════════════════════════════════════════════════════════════════
   v3.5.46 · Nov 30, Chris: "Build Snap Intake" (item 5 of the Next Level Kit). THE SCREENSHOT HOP, CUT TO ONE ACTION.
   Before: screenshot, open TheDesk, find Intake, pick the type, file picker, choose photos, Read it, Save all (about eight steps).
   Every path below lands in the Command Deck's drop zone (desk-deck.js deckFile), so it uses the same reader (intakeFile /
   intakeText) and files every sport on the spot (the deck loads the other sports' engines first). No new brain.
     · 📋 PASTE on every sport page's header, beside ☀ Deck: opens the deck and reads the clipboard in the same tap
       (screenshots and copied lines). Copy the shots in Photos (Share → Copy), open TheDesk, tap 📋 Paste.
     · iPHONE SHARE INBOX. iOS won't let a home-screen web app take a share, so an iPhone Shortcut on the share sheet ("Send to
       TheDesk") uploads the shots to a `snaps` branch of the PRIVATE sync repo (the one Settings → Sync already uses; sync only
       ever moves `main`, so it never touches this branch). When a sport page opens or comes back to the front, it checks that
       inbox (at most every 30 s), opens the deck, files the shots and deletes them from the inbox. Shots older than 36 hours are
       cleared without filing (yesterday's lines). A shot that fails to read stays in the inbox; after 3 tries it waits for
       "Check now". Off until Chris turns it on in the deck (📥 Share from iPhone).
     · ANDROID SHARE TARGET. The manifest's share_target posts shared screenshots (or text) to /snap/in; snap-sw.js (a service
       worker scoped to /snap/ only, so it never touches the pages) keeps them in IndexedDB and opens TheDesk, which files them.
   ═══════════════════════════════════════════════════════════════════════════ */
const SNAP_BRANCH='snaps',SNAP_DIR='snaps',SNAP_FLAG='d4.snapinbox',SNAP_LOCK='thedesk.snaplock',SNAP_TRIES='thedesk.snaptries',SNAP_CHK='thedesk.snapchk';
const SNAP_MAXAGE=36*3600e3,SNAP_EVERY=30e3,SNAP_LOCK_MS=3*60e3,SNAP_IDB='thedesk-snap',SNAP_MAXTRY=3;
const SNAP={busy:false,setup:false,last:null,say:null};
const SNAP_EXT={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',heic:'image/heic',heif:'image/heif',webp:'image/webp',gif:'image/gif',pdf:'application/pdf',txt:'text/plain'};
const snapEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ── pure (Node tests these) ── */
function snapMime(name){const e=String(name||'').toLowerCase().split('.').pop();return SNAP_EXT[e]||null;}
/* the Shortcut names each shot yyyyMMdd-HHmmss-N.jpg in the phone's own time; anything else has no known age */
function snapWhen(name){const m=String(name||'').match(/(20\d\d)(\d\d)(\d\d)[-_T]?(\d\d)(\d\d)(\d\d)/);if(!m)return null;
  const t=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]).getTime();return isFinite(t)?t:null;}
/* what to do with an inbox listing: file it, clear it (too old), or hold it (failed 3 times, waits for Check now) */
function snapSort(list,now,tries,manual){tries=tries||{};const take=[],old=[],held=[];
  (Array.isArray(list)?list:[]).filter(f=>f&&f.type==='file'&&snapMime(f.name)).forEach(f=>{const t=snapWhen(f.name);
    if(t&&now-t>SNAP_MAXAGE)old.push(f);else if(!manual&&(tries[f.sha]||0)>=SNAP_MAXTRY)held.push(f);else take.push(f);});
  take.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);return{take,old,held};}
function snapAddress(repo){return`https://api.github.com/repos/${String(repo||'').trim()}/contents/${SNAP_DIR}/`;}
/* a shared item from the Android share target or the clipboard → a deck job */
function snapJobs(items,now){const jobs=[],old=[];(items||[]).forEach((x,i)=>{if(x.ts&&now-x.ts>SNAP_MAXAGE){old.push(x);return;}
    if(x.blob)jobs.push({file:x.blob,label:'Shared shot '+(i+1),src:x});else if(x.text&&String(x.text).trim())jobs.push({text:String(x.text),label:'Shared text',src:x});});
  return{jobs,old};}
function snapSteps(addr){return[
  'Shortcuts app → + → name it <b>Send to TheDesk</b>. In its ⓘ details, turn on <b>Show in Share Sheet</b> and set it to receive <b>Images</b>.',
  'Add <b>Repeat with Each</b> → Shortcut Input.',
  'Inside the repeat: <b>Convert Image</b> (Repeat Item) to JPEG, then <b>Base64 Encode</b> it with Line Breaks set to <b>None</b>.',
  `Still inside: <b>Get Contents of URL</b>. URL: the address (Copy address below, ${snapEsc(addr)}) then <b>Current Date</b> (Custom format <b>yyyyMMdd-HHmmss</b>), a dash, <b>Repeat Index</b>, then <b>.jpg</b>.`,
  'Method <b>PUT</b>. Header <b>Authorization</b> = <b>Bearer </b> and your key (Copy key below). Request Body <b>JSON</b>: <b>message</b> = snap, <b>content</b> = Base64 Encoded, <b>branch</b> = snaps.',
  'After End Repeat: <b>Show Notification</b> "Sent to TheDesk". The Shortcut holds your sync key, so never share it.'];}

/* ── the inbox on GitHub (the private sync repo, branch snaps) ── */
function snapOn(){try{return get(SNAP_FLAG,'')==='on'&&typeof syncOn==='function'&&syncOn();}catch(e){return false;}}
function snapUrl(path,q){return'https://api.github.com/repos/'+String(get(SYNC.repo,'')).trim()+'/'+path+(q||'');}
function snapGh(path,o){o=o||{};const h=Object.assign(o.body?{'Content-Type':'application/json'}:{},o.h||{});
  return syncFetch(snapUrl(path,o.q),{method:o.m||'GET',headers:syncHeaders(h),body:o.body?JSON.stringify(o.body):undefined,cache:'no-store'});}
const snapPath=p=>String(p).split('/').map(encodeURIComponent).join('/');
async function snapList(){const r=await snapGh('contents/'+SNAP_DIR,{q:'?ref='+SNAP_BRANCH+'&t='+Date.now()});
  if(r.status===404)return null;if(!r.ok)throw new Error('GitHub said HTTP '+r.status+' reading the inbox');const j=await r.json();return Array.isArray(j)?j:[];}
async function snapGet(f){const r=await snapGh('contents/'+snapPath(f.path),{q:'?ref='+SNAP_BRANCH,h:{Accept:'application/vnd.github.raw'}});
  if(!r.ok)throw new Error('HTTP '+r.status+' downloading '+f.name);const b=await r.blob();const type=snapMime(f.name)||b.type||'image/jpeg';
  try{return new File([b],f.name,{type});}catch(e){b.name=f.name;return b;}}
async function snapDel(f){try{const r=await snapGh('contents/'+snapPath(f.path),{m:'DELETE',body:{message:'TheDesk filed a snap',sha:f.sha,branch:SNAP_BRANCH}});return r.ok||r.status===404;}catch(e){return false;}}
/* the snaps branch: one parentless commit holding snaps/README.md, so the folder exists for the Shortcut to write into */
async function snapEnsureBranch(){const have=await snapGh('git/ref/heads/'+SNAP_BRANCH,{q:'?t='+Date.now()});if(have.ok)return true;
  if(have.status!==404)throw new Error('GitHub said HTTP '+have.status+' looking for the inbox');
  const post=async(p,body)=>{const r=await snapGh('git/'+p,{m:'POST',body});if(!r.ok)throw new Error('GitHub said HTTP '+r.status+' making the inbox ('+p+')');return r.json();};
  const blob=await post('blobs',{content:'TheDesk snap inbox. The iPhone Shortcut "Send to TheDesk" puts screenshots here; TheDesk files them and deletes them. Sync never touches this branch.\n',encoding:'utf-8'});
  const tree=await post('trees',{tree:[{path:SNAP_DIR+'/README.md',mode:'100644',type:'blob',sha:blob.sha}]});
  const commit=await post('commits',{message:'TheDesk snap inbox',tree:tree.sha,parents:[]});
  await post('refs',{ref:'refs/heads/'+SNAP_BRANCH,sha:commit.sha});return true;}
function snapTries(){try{return JSON.parse(localStorage.getItem(SNAP_TRIES)||'{}')||{};}catch(e){return{};}}
function snapTriesSave(t){try{localStorage.setItem(SNAP_TRIES,JSON.stringify(t));}catch(e){}}
/* one device-local lock (not a d4.* key, so sync never carries it) keeps two open pages from filing the same shots */
function snapLock(now){try{const t=+localStorage.getItem(SNAP_LOCK)||0;if(now-t<SNAP_LOCK_MS)return false;localStorage.setItem(SNAP_LOCK,String(now));return true;}catch(e){return true;}}
function snapUnlock(){try{localStorage.removeItem(SNAP_LOCK);}catch(e){}}
function snapRepaint(){try{if(document.getElementById('deckLayer'))deckRender();}catch(e){}}
async function snapPull(manual){if(SNAP.busy||!snapOn())return null;const now=Date.now();
  if(!manual){let c=0;try{c=+localStorage.getItem(SNAP_CHK)||0;}catch(e){}if(now-c<SNAP_EVERY)return null;}
  try{localStorage.setItem(SNAP_CHK,String(now));}catch(e){}
  if(typeof DECK!=='undefined'&&DECK.busy)return null;if(!snapLock(now))return null;SNAP.busy=true;if(manual)snapRepaint();
  let out=null;
  try{const safe=await syncRepoSafe();if(!safe.ok){out={ts:now,err:safe.why};return out;}
    const list=await snapList();if(list===null){out={ts:now,n:0,missing:true};return out;}
    const tries=snapTries();const S=snapSort(list,now,tries,manual);for(const f of S.old)await snapDel(f);
    if(!S.take.length){out={ts:now,n:0,old:S.old.length,held:S.held.length};return out;}
    const got=[],errs=[];for(const f of S.take){try{got.push({f,file:await snapGet(f)});}catch(e){errs.push(String(e&&e.message||e));tries[f.sha]=(tries[f.sha]||0)+1;}}
    if(!got.length){snapTriesSave(tries);out={ts:now,n:0,kept:errs.length,held:S.held.length,errs};return out;}
    if(!document.getElementById('deckLayer'))deckOpen();
    SNAP.busy=false;const L=await deckFile(got.map((x,i)=>({file:x.file,label:'iPhone shot '+(i+1)+(got.length>1?' of '+got.length:'')})));SNAP.busy=true;
    if(!L){out=null;return out;}   /* the deck was busy: nothing deleted, the next check files them */
    let n=0,kept=errs.length;for(let i=0;i<got.length;i++){const o=(L.out||[])[i];
      if(o&&o.ok&&await snapDel(got[i].f)){n++;delete tries[got[i].f.sha];}else{kept++;tries[got[i].f.sha]=(tries[got[i].f.sha]||0)+1;}}
    snapTriesSave(tries);out={ts:now,n,kept,old:S.old.length,held:S.held.length,errs};return out;}
  catch(e){out={ts:now,err:String(e&&e.message||e)};return out;}
  finally{SNAP.busy=false;snapUnlock();if(out)SNAP.last=out;snapRepaint();}}
async function snapTurnOn(){if(typeof syncOn!=='function'||!syncOn()){SNAP.say={t:'Turn on Sync first (Settings → Sync). The inbox lives in your private sync repo.',cls:'bad'};snapRepaint();return false;}
  SNAP.say={t:'Making the inbox…',cls:'run'};snapRepaint();
  try{const safe=await syncRepoSafe(true);if(!safe.ok)throw new Error(safe.why);await snapEnsureBranch();set(SNAP_FLAG,'on');SNAP.setup=true;
    SNAP.say={t:'Inbox is on. Build the Shortcut below once; after that, share shots to it.',cls:'ok'};snapRepaint();return true;}
  catch(e){SNAP.say={t:'Couldn\'t make the inbox: '+(e&&e.message||e),cls:'bad'};snapRepaint();return false;}}
function snapTurnOff(){set(SNAP_FLAG,'');SNAP.say={t:'Inbox is off. Shots already in it stay there until you turn it back on.',cls:''};snapRepaint();}
async function snapCopy(what){let t='';try{t=what==='key'?String(get(SYNC.token,'')||''):snapAddress(get(SYNC.repo,''));}catch(e){}
  if(!t){SNAP.say={t:'Nothing to copy yet: set up Sync first.',cls:'bad'};snapRepaint();return;}
  try{await navigator.clipboard.writeText(t);SNAP.say={t:what==='key'?'Key copied. Paste it after "Bearer " in the Shortcut.':'Address copied.',cls:'ok'};}
  catch(e){SNAP.say={t:'Your phone kept the clipboard closed. Try the button again.',cls:'bad'};}snapRepaint();}

/* ── Android's share target: snap-sw.js keeps the shared files in IndexedDB; this files them ── */
function snapIdb(){return new Promise(res=>{try{if(typeof indexedDB==='undefined'||!indexedDB)return res(null);const q=indexedDB.open(SNAP_IDB,1);
    q.onupgradeneeded=()=>{try{q.result.createObjectStore('shots',{keyPath:'id',autoIncrement:true});}catch(e){}};q.onsuccess=()=>res(q.result);q.onerror=()=>res(null);q.onblocked=()=>res(null);}catch(e){res(null);}});}
function snapIdbAll(db){return new Promise(res=>{try{const r=db.transaction('shots','readonly').objectStore('shots').getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>res([]);}catch(e){res([]);}});}
function snapIdbDel(db,ids){return new Promise(res=>{if(!ids.length)return res();try{const tx=db.transaction('shots','readwrite');const st=tx.objectStore('shots');ids.forEach(id=>st.delete(id));tx.oncomplete=()=>res();tx.onerror=()=>res();}catch(e){res();}});}
async function snapShared(){if(SNAP.busy||(typeof DECK!=='undefined'&&DECK.busy))return null;const db=await snapIdb();if(!db)return null;
  const items=await snapIdbAll(db);if(!items.length){try{db.close();}catch(e){}return null;}
  SNAP.busy=true;let out=null;
  try{const {jobs,old}=snapJobs(items,Date.now());await snapIdbDel(db,old.map(x=>x.id));if(!jobs.length)return null;
    if(!document.getElementById('deckLayer'))deckOpen();SNAP.busy=false;const L=await deckFile(jobs);SNAP.busy=true;if(!L)return null;
    const done=jobs.filter((j,i)=>{const o=(L.out||[])[i];return o&&o.ok;}).map(j=>j.src.id);await snapIdbDel(db,done);
    out={ts:Date.now(),n:done.length,kept:jobs.length-done.length,shared:true};return out;}
  finally{SNAP.busy=false;try{db.close();}catch(e){}if(out){SNAP.last=out;snapRepaint();}}}

/* ── the deck's 📥 row and setup sheet (desk-deck.js deckRender calls snapSection) ── */
function snapClock(ts){try{return new Date(ts).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}catch(e){return'';}}
function snapStatus(){const L=SNAP.last;if(SNAP.busy)return'checking…';if(!L)return'checks when TheDesk opens';
  if(L.err)return'couldn\'t check at '+snapClock(L.ts)+': '+L.err;const bits=['checked '+snapClock(L.ts)];
  if(L.missing)bits.push('inbox not made yet: tap Turn on');if(L.n)bits.push(L.n+' shot'+(L.n>1?'s':'')+' filed'+(L.shared?' from a share':''));else if(!L.missing)bits.push('empty');
  if(L.kept)bits.push(L.kept+' couldn\'t be read, still in the inbox');if(L.held)bits.push(L.held+' waiting for Check now');if(L.old)bits.push(L.old+' over 36 hours old, cleared');return bits.join(' · ');}
function snapSection(){const on=snapOn();const sync=typeof syncOn==='function'&&syncOn();let repo='';try{repo=String(get(SYNC.repo,'')||'');}catch(e){}
  const say=SNAP.say?`<div class="dkSay ${SNAP.say.cls||''}">${snapEsc(SNAP.say.t)}</div>`:'';
  const row=`<div class="snRow"><span class="snIc">📥</span><div class="snTx"><b>${on?'iPhone inbox on':'Share from iPhone'}</b><small>${on?snapEsc(snapStatus()):'one share from Photos, filed for every sport'}</small></div>
    ${on?`<button class="dkB" onclick="snapPull(true)"${SNAP.busy?' disabled':''}>Check now</button>`:''}<button class="dkB" onclick="SNAP.setup=!SNAP.setup;deckRender()">${SNAP.setup?'Hide':on?'Setup':'Set up'}</button></div>`;
  if(!SNAP.setup)return`<div class="snWrap">${row}${say}</div>`;
  const steps=snapSteps(repo?snapAddress(repo):'your sync repo').map((s,i)=>`<li><span>${i+1}</span><div>${s}</div></li>`).join('');
  return`<div class="snWrap">${row}<div class="snSheet">
    <p><b>Fastest, no setup:</b> select the shots in Photos → Share → <b>Copy</b>, open TheDesk, tap <b>📋 Paste shots</b> (under Refresh everything on a phone).</p>
    <p><b>One share, nothing to open:</b> an iPhone Shortcut sends the shots to an inbox in your private sync repo (its own <b>snaps</b> branch; sync never touches it). Next time TheDesk opens, it files them for every sport and empties the inbox.</p>
    ${sync?'':'<p class="snWarn">Sync is off on this phone. Turn it on in Settings → Sync first; the inbox lives in that repo.</p>'}
    <div class="dkBtns">${on?'<button class="dkB" onclick="snapTurnOff()">Turn off</button>':`<button class="dkB gold" onclick="snapTurnOn()"${sync?'':' disabled'}>Turn on the inbox</button>`}
      <button class="dkB" onclick="snapCopy('addr')"${sync?'':' disabled'}>Copy address</button><button class="dkB" onclick="snapCopy('key')"${sync?'':' disabled'}>Copy key</button></div>
    <ol class="snSteps">${steps}</ol>
    <p class="snFine">Android: share screenshots straight to TheDesk (it's on the share sheet once TheDesk is installed). Shots over 36 hours old are cleared, not filed.</p></div>${say}</div>`;}
function snapCss(){if(typeof document==='undefined'||document.getElementById('snapCss'))return;const s=document.createElement('style');s.id='snapCss';s.textContent=`
#deckLayer .snWrap{margin-top:12px;border-top:1px solid rgba(242,208,103,.25);padding-top:10px}
#deckLayer .snRow{display:flex;align-items:center;gap:10px}
#deckLayer .snIc{font-size:22px;line-height:1}
#deckLayer .snTx{flex:1;min-width:0}#deckLayer .snTx b{display:block;font-size:14px}
#deckLayer .snTx small{display:block;font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:#9aa7b4;margin-top:2px;overflow-wrap:anywhere}
#deckLayer .snRow .dkB{padding:8px 11px;font-size:12.5px}
#deckLayer .snSheet{margin-top:10px;padding:12px;border-radius:12px;background:rgba(0,0,0,.35);border:1px solid #2a323c;font-size:13px;line-height:1.5}
#deckLayer .snSheet p{margin:0 0 8px}#deckLayer .snSheet b{color:#FFF2BD}
#deckLayer .snWarn{color:#ffb38a}#deckLayer .snFine{font-size:11.5px;color:#8e9baa;margin-top:10px!important}
#deckLayer .snSteps{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}
#deckLayer .snSteps li{display:grid;grid-template-columns:24px 1fr;gap:8px;align-items:start;overflow-wrap:anywhere}
#deckLayer .snSteps li span{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:linear-gradient(180deg,#FFC93C,#F0A01E);color:#1a1205;font:800 12px Inter,sans-serif}
#snapQuick{display:none;gap:6px;margin:0 0 6px}body.bnav #snapQuick{display:flex}
#snapQuick button{flex:1;padding:10px 8px;border-radius:12px;font:800 12.5px Inter,sans-serif;background:#16130a;color:#F2D067;border:1px solid rgba(255,197,0,.4)}
.snapTabBtn{background:#16130a!important;color:#F2D067!important;border:1px solid rgba(255,197,0,.4)!important;font-weight:800!important}`;document.head.appendChild(s);}

/* ── boot: the 📋 button, Android's share hand-off, the inbox check on open and on coming back ── */
function snapPasteNow(){deckOpen();return deckPasteShots();}   /* same tap: iOS only opens the clipboard inside a tap */
function snapRelay(){return typeof location!=='undefined'&&/[?&](bg|chain)=1/.test(location.search||'');}
function snapBoot(){if(typeof document==='undefined'||(typeof BG_MODE!=='undefined'&&BG_MODE)||snapRelay())return;snapCss();
  try{const nav=document.querySelector('header nav');if(nav&&!nav.querySelector('.snapTabBtn')){const b=document.createElement('button');b.className='snapTabBtn';b.type='button';b.textContent='📋 Paste';
      b.title='Open the Command Deck and file whatever is on the clipboard: screenshots or copied lines, any sport';b.onclick=()=>snapPasteNow();
      const deckB=nav.querySelector('.deckTabBtn');if(deckB&&deckB.nextSibling)nav.insertBefore(b,deckB.nextSibling);else if(deckB)nav.appendChild(b);else nav.insertBefore(b,nav.firstChild);}}catch(e){}
  /* v3.5.48 · on a phone the header's tabs become the bottom bar, which keeps only its five tabs, so ☀ Deck and 📋 Paste were hidden
     there. A row under Refresh everything carries both on phones (body.bnav); the header buttons stay for wider screens. */
  try{const refresh=document.querySelector('#v-games button[onclick^="refreshEverything"]');const bar=refresh&&refresh.closest('.bar');
    if(bar&&!document.getElementById('snapQuick')){const q=document.createElement('div');q.id='snapQuick';
      q.innerHTML='<button type="button" class="snapQDeck">☀ Command Deck</button><button type="button" class="snapQPaste">📋 Paste shots</button>';
      q.querySelector('.snapQDeck').onclick=()=>deckOpen();q.querySelector('.snapQPaste').onclick=()=>snapPasteNow();bar.parentNode.insertBefore(q,bar.nextSibling);}}catch(e){}
  try{if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('/snap-sw.js',{scope:'/snap/'}).catch(()=>{});}catch(e){}
  const check=()=>{snapShared().catch(e=>console.warn('snap shared',e)).then(()=>snapPull(false)).catch(e=>console.warn('snap inbox',e));};
  setTimeout(check,/[?&]snap=1/.test(location.search||'')?0:2500);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();});}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',snapBoot);else setTimeout(snapBoot,0);}
if(typeof module!=='undefined'&&module.exports)module.exports={snapMime,snapWhen,snapSort,snapAddress,snapJobs,snapSteps,SNAP_MAXAGE,SNAP_BRANCH};
