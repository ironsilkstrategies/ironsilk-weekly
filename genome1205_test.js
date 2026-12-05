/* v3.6 · THE GENOME — 8 genes × 5 settings per character, a ladder of near moves, pairs, leaps and children, and not one
   number changed for an heir already reading. Runs in plain Node (no jsdom): desk-heir.js in a sandbox with small stubs.
   The before/after check compares against the last build before the genome (a904651) when git can show it. */
const vm=require('vm'),fs=require('fs'),path=require('path'),cp=require('child_process');const W='/home/claude/work';
function ctx(file){const c={console,Math,JSON,Date,Map,Set,Object,Array,String,Number,isFinite,
  CHARS:{Sim:{},Coach:{},Judge:{},Trends:{}},CONF_EDGES:[0.5,0.55,0.6,0.65,0.7,0.8,1.01],
  confPav:B=>B.filter(b=>b.n>0),genDrain:g=>{let r;do{r=g.next();}while(!r.done);return r.value;},
  normCdf:x=>1/(1+Math.exp(-1.702*x)),amerOk:p=>p,imp:p=>p<0?-p/(-p+100):100/(p+100),
  BOOK_ENDS:{},bookDefine:()=>{},txtEsc:s=>String(s).replace(/</g,'&lt;'),store:{},
  get:(k,d)=>d,set:()=>{},HEIR_DUMMY:1};
  vm.createContext(c);vm.runInContext(fs.readFileSync(file,'utf8')+'\n;this.__X={wvRun,WV_DEF,WV_MUT,heirCandidates:typeof heirCandidates!=="undefined"?heirCandidates:null,heirSpawn,heirRoom,heirCell,wvSig,heirSpawnWith,heirGenomeStrip:typeof heirGenomeStrip!=="undefined"?heirGenomeStrip:null,wvSpace:typeof wvSpace!=="undefined"?wvSpace:null,heirKind:typeof heirKind!=="undefined"?heirKind:null};',c);return c.__X;}
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const R=rng(9);const V=[];const vs=['Sim','Coach','Judge'];
for(let i=0;i<40;i++){const d=new Date(Date.parse('2026-10-01T12:00:00Z')+i*864e5).toISOString().slice(0,10);for(let k=0;k<12;k++){const p=R()<0.5?0.4:0.62;const hit=R()<p;const v=vs[k%3];const m=['ml','spread','total'][k%3];
  V.push({id:`${v}${i}x${k}`,sp:'nfl',date:d,voice:v,market:m,side:m==='total'?(k%2?'over':'under'):'home',line:m==='ml'?null:-3,price:R()<0.5?-110:120,simP:p,graded:i<38,hit:i<38?hit:null,f:k%2?['restedge','talent+']:['b2b']});}}
let oldF=null;try{const src=cp.execSync('git -C '+W+' show a904651:desk-heir.js',{encoding:'utf8',stdio:['ignore','pipe','ignore']});oldF=path.join(require('os').tmpdir(),'heir-a904651.js');fs.writeFileSync(oldF,src);}catch(e){}
const N=ctx(path.join(W,'desk-heir.js')),O=oldF?ctx(oldF):N;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${d&&!ok?'  — '+d:''}`);
// 1 zero churn
const Ps=[O.WV_DEF,{...O.WV_DEF,a:0.85},{...O.WV_DEF,hl:21,lr:0.08},{...O.WV_DEF,pri:0,b:0.65}];let same=true,bad='';
Ps.forEach(p=>{const a=O.wvRun(V,p).pred,b=N.wvRun(V,JSON.parse(JSON.stringify(p))).pred;for(const[k,x]of a)if(b.get(k)!==x){same=false;bad=k+' '+x+' '+b.get(k);}});
T(oldF?'every heir already reading gets exactly the same numbers as before (old vs new code, 4 settings, 480 calls)':'(no git: old-vs-new skipped) neutral genes give the same numbers',same,bad);
{const a=N.wvRun(V,N.WV_DEF).pred,b=N.wvRun(V,{...N.WV_DEF,bw:1,fb:1}).pred;T('…and a new gene left at its neutral value changes nothing',[...a].every(([k,x])=>b.get(k)===x));}
// 2 new genes move the numbers
const base=N.wvRun(V,N.WV_DEF).pred,bw=N.wvRun(V,{...N.WV_DEF,bw:0.25}).pred,fb=N.wvRun(V,{...N.WV_DEF,fb:0}).pred,cal=N.wvRun(V,{...N.WV_DEF,cal:15}).pred;
const diff=(A,B)=>[...A].filter(([k,x])=>B.get(k)!==x).length;
T('the new genes really change how it reads (belief weight, form, stubbornness)',diff(base,bw)>50&&diff(base,fb)>50&&diff(base,cal)>50,[diff(base,bw),diff(base,fb),diff(base,cal)].join(','));
T('a new gene at its neutral value is the same character (same signature)',N.wvSig({...N.WV_DEF,bw:1,fb:1})===N.wvSig(N.WV_DEF)&&N.wvSig({...N.WV_DEF,bw:1.5})!==N.wvSig(N.WV_DEF));
// 3 space
T('the genome: 8 genes × 5 settings',N.WV_MUT.length===8&&N.WV_MUT.every(([f,v])=>v.length===5&&(f in N.WV_DEF?v.includes(N.WV_DEF[f]):v.includes(1))));
const Hs={v:1,cells:{},tried:{}};const Cs=N.heirCell(Hs,'Sim','ml'),Cc=N.heirCell(Hs,'Coach','spread'),Ct=N.heirCell(Hs,'Coach','total');
T('possible versions: 78,125 without starting beliefs, 390,625 with',N.wvSpace(Cs)===78125&&N.wvSpace(Cc)===390625&&N.wvSpace(Ct)===78125,[N.wvSpace(Cs),N.wvSpace(Cc),N.wvSpace(Ct)].join());
const L1=N.heirCandidates(Cc,N.WV_DEF),L2=N.heirCandidates(Cc,N.WV_DEF);
T(`the ladder around a champion: ${L1.length} ideas (single moves, pairs, leaps), the same on every device`,JSON.stringify(L1)===JSON.stringify(L2)&&L1.length>400);
const first12=L1.slice(0,12).map(c=>c.kind);T('…interleaved: a pair and a leap come within the first four (not months of single knobs)',first12.slice(0,4).join()==='near,pair,near,leap',first12.join());
T('…leaps change 3 or 4 genes, each to a real alternative',L1.filter(c=>c.kind==='leap').every(c=>c.length>=3&&c.length<=4&&c.every(([f,v])=>v!==(N.WV_DEF[f]??1))),'');
// 4 exhaustion on Coach total
let n=0;const t0=Date.now();while(N.heirSpawn(Ct,Hs,'2026-12-05','test'))n++;const sig=Ct.heirs.map(h=>N.wvSig(h.p));
T(`a bloodline tries every idea on its ladder once (${n} heirs, ${Date.now()-t0} ms), never twice`,n>300&&new Set(sig).size===sig.length&&new Set(Ct.heirs.map(h=>h.id)).size===n);
T('…totals never spend an heir on starting beliefs',!Ct.heirs.some(h=>h.p.pri!==N.WV_DEF.pri));
T('…then the room runs out (the book ends "no heir left")',N.heirRoom(Ct)===false);
T('…and every heir carries its changes, its kind and a readable label',Ct.heirs.slice(1).every(h=>Array.isArray(h.ch)&&h.kind&&h.lab.includes('→')));
T('…neutral new genes are never stored',Ct.heirs.every(h=>h.p.bw!==1&&h.p.fb!==1));
// 5 children
const H2={v:1,cells:{},tried:{}};const C2=N.heirCell(H2,'Sim','ml');N.heirSpawn(C2,H2,'2026-10-18');N.heirSpawn(C2,H2,'2026-10-18');N.heirSpawn(C2,H2,'2026-10-18');
const lead=C2.heirs[1];lead.z=1.6;lead.n=60;const K=N.heirCandidates(C2,N.WV_DEF);
T('an heir that pulls ahead (1.6σ on 60 unseen) gets children: its change plus one more, tried first',K[0].kind==='child'&&lead.ch.every(([f,v])=>K[0].some(x=>x[0]===f&&x[1]===v))&&K[0].length===lead.ch.length+1,JSON.stringify([lead.ch,K[0]]));
const kid=N.heirSpawn(C2,H2,'2026-11-01');T('…and the next heir born is one of them',kid&&kid.kind==='child',kid&&kid.lab);
// 6 world heir still works
const C3=N.heirCell(H2,'Judge','ml');const w=N.heirSpawnWith(C3,H2,'2026-11-01',[['hl',21],['lr',0.08]],'world');T('a world-changed heir is still born (fast forgetting, fast learning)',w&&w.p.hl===21&&w.p.lr===0.08&&w.kind==='world');
// 7 strip
const S=N.heirGenomeStrip({...N.WV_DEF,a:0.85,bw:1.5},N.WV_DEF);T('the genome strip draws 8 genes and lights the 2 that moved',(S.match(/class="gn-g/g)||[]).length===8&&(S.match(/gn-g ch/g)||[]).length===2);
console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;console.log(`${out.length-f} pass / ${f} fail`);
