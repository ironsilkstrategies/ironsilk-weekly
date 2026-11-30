/* v3.5.46 · Snap Intake: Android's share target. Scoped to /snap/ only, so it never touches the pages or their caches.
   The manifest's share_target posts shared screenshots (or text) to /snap/in. This keeps them in IndexedDB (not Cache
   Storage, which hardReload and desk/sw.js may clear) and opens TheDesk, where desk-snap.js files them in the Command Deck. */
const SNAP_IDB='thedesk-snap';
function snapIdb(){return new Promise((res,rej)=>{const q=indexedDB.open(SNAP_IDB,1);
  q.onupgradeneeded=()=>{try{q.result.createObjectStore('shots',{keyPath:'id',autoIncrement:true});}catch(e){}};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});}
function snapPut(db,items){return new Promise(res=>{if(!items.length)return res();const tx=db.transaction('shots','readwrite');const st=tx.objectStore('shots');
  items.forEach(x=>st.add(x));tx.oncomplete=()=>res();tx.onerror=()=>res();});}
async function snapTake(request){try{const fd=await request.formData();const now=Date.now();const items=[];
    fd.getAll('shots').forEach((f,i)=>{if(f&&typeof f==='object'&&f.size)items.push({name:f.name||('shared-'+(i+1)),type:f.type||'',blob:f,ts:now});});
    const text=[fd.get('title'),fd.get('text'),fd.get('url')].filter(x=>typeof x==='string'&&x.trim()).join('\n');
    if(!items.length&&text)items.push({name:'shared-text',type:'text/plain',text,ts:now});
    if(items.length){const db=await snapIdb();await snapPut(db,items);try{db.close();}catch(e){}}}
  catch(e){console.warn('snap share',e);}
  return Response.redirect('/TheDesk.html?snap=1',303);}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='POST'&&u.pathname==='/snap/in')e.respondWith(snapTake(e.request));});
if(typeof module!=='undefined'&&module.exports)module.exports={snapTake};
