/* v3.5.96 · the thedesk-data snapshot rebuilt into a localStorage map (the same join as sy3Join), for the audit tests that read the real store */
/* rebuild TheDesk's localStorage from a thedesk-data checkout (same join as sy3Join) */
const fs=require('fs'),path=require('path');
function join(ord,parts){
  if(Array.isArray(ord)){const isMap=parts.some(p=>p.id.startsWith('m.'));const Q=new Map();
    parts.forEach(p=>Q.set(p.id,{i:0,a:isMap?Object.entries(p.v||{}):(Array.isArray(p.v)?p.v:[])}));
    const outA=[],outM={};const put=x=>{if(isMap)outM[x[0]]=x[1];else outA.push(x);};
    ord.forEach(([id,n])=>{const q=Q.get(id);if(!q)return;for(let c=0;c<n&&q.i<q.a.length;c++)put(q.a[q.i++]);});
    Q.forEach(q=>{while(q.i<q.a.length)put(q.a[q.i++]);});return isMap?outM:outA;}
  if(ord==='m'){const o={};parts.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).forEach(p=>Object.assign(o,p.v));return o;}
  if(ord==='a'||ord==='d'){const dated=parts.filter(p=>p.id!=='a._').sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);if(ord==='d')dated.reverse();
    const out=[];dated.concat(parts.filter(p=>p.id==='a._')).forEach(p=>{(Array.isArray(p.v)?p.v:[]).forEach(x=>out.push(x));});return out;}
  const p=parts.find(x=>x.id==='all');return p?p.v:undefined;}
module.exports=function load(dir){const meta=JSON.parse(fs.readFileSync(path.join(dir,'meta.json'),'utf8'));const out={};
  for(const k of fs.readdirSync(path.join(dir,'k'))){const kd=path.join(dir,'k',k);const parts=fs.readdirSync(kd).map(id=>{try{return{id,v:JSON.parse(fs.readFileSync(path.join(kd,id),'utf8'))};}catch(e){return null;}}).filter(Boolean);
    const ord=(meta.ord&&meta.ord[k]!=null?meta.ord[k]:null)??(parts.some(p=>p.id.startsWith('m.'))?'m':parts.some(p=>p.id.startsWith('a.'))?'d':'');
    const v=join(ord,parts);if(v!==undefined)out[k]=v;}
  return out;};
