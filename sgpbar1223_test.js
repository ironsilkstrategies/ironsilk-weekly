/* v3.5.109 / app v142 (staged as 3.5.101 / v135) · Dec 23, 7:17 PM, Chris (Tickets, his SGP on CHA@ORL and CLE@WSH at halftime): "I want when on sgp games that the
   regular beta bar shows up on those respective picks on the machine and on the public app". The props filled a live bar (N. Reid 17/20);
   Over 198.5, CHA +10.5, ORL +3.5, Over 217.5 and WSH +15.5 on the same ticket read only "total 115 so far" / "margin +5".
   Held here: every full-game line carries a bar off the score it grades from (a total against its line, a spread or moneyline either side of
   the cover point, the same way for a dog and a favorite), on the machine's Tickets rows, leg cards and Sweat Board, and on the public app's
   LongShot legs and Sweat Board; halves keep their own line; props draw exactly as before; the publish to the public page doesn't change. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x||'').slice(0,500)));};
const fs=require('fs'),path=require('path'),vm=require('vm');const W=process.env.WORKDIR||__dirname;const {JSDOM}=require('jsdom');
const NOW=Date.parse('2026-12-24T01:16:00Z'),SH=NOW-Date.now();const pin=D=>{class PD extends D{constructor(...a){if(!a.length)super(D.now()+SH);else super(...a);}static now(){return D.now()+SH;}}return PD;};
const page=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,x)=>`<script>${fs.readFileSync(path.join(W,x),'utf8')}</script>`);
const txt=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const leg=(i,game,pick,x)=>({p:0.5,sport:'nba',gameDate:'2026-12-23',price:null,book:'external',game,pick,id:'sgp_'+i,...(x||{})});
const TK={id:'sgp1223',date:'2026-12-23',name:'Ticket #sgp1223',source:'mine',imported:true,stake:'5',status:'Pending',legs:[
  leg(1,'CHA@ORL','Over 198.5'),leg(2,'CHA@ORL','CHA +10.5'),leg(3,'CHA@ORL','ORL +3.5'),leg(4,'CLE@WSH','Over 217.5'),leg(5,'CLE@WSH','WSH +15.5'),
  leg(6,'CLE@WSH','CLE ML',{price:-400,p:0.8}),leg(7,'CLE@WSH','Under 240.5'),leg(8,'CLE@WSH','CLE -12.5'),leg(9,'CLE@WSH','WSH 1H +8.5')]};
(async()=>{const w=new JSDOM(page('nba.html'),{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,beforeParse(x){x.Date=pin(x.Date);x.__NO_GRADELOOP__=true;x.__NO_REOPEN__=true;x.__NO_BACKFILL__=true;x.__NO_SYNC_LOOP__=true;
    x.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({})});x.scrollTo=()=>{};x.console.warn=x.console.log=x.console.error=()=>{};
    x.localStorage.setItem('d4.setupDone','1');x.localStorage.setItem('d4.locked',JSON.stringify([TK]));}}).window;
  await new Promise(r=>setTimeout(r,2500));
  const setLive=(st,a1,h1,a2,h2)=>w.eval(`MG_LIVE.nba=MG_LIVE.nba||{};MG_LIVE.nba[mgKey('nba','CHA@ORL')]=[{date:'2026-12-23',start:'2026-12-24T00:00Z',state:'${st}',detail:'${st==='in'?'Halftime':'Final'}',period:${st==='in'?2:4},a:${a1},h:${h1},h1a:${a1},h1h:${h1}}];
    MG_LIVE.nba[mgKey('nba','CLE@WSH')]=[{date:'2026-12-23',start:'2026-12-24T00:00Z',state:'${st}',detail:'${st==='in'?'Halftime':'Final'}',period:${st==='in'?2:4},a:${a2},h:${h2},h1a:${a2},h1h:${h2}}];`);
  const G=()=>JSON.parse(w.eval(`JSON.stringify((()=>{const t=get(LS.locked,[])[0];return t.legs.map(l=>{const r=gradeLeg(l,t.date);return{r,pct:legPctHtml(l,r),card:legLiveCard(t,l,{})};});})())`));
  setLive('in',60,55,69,61);let g=G();
  const P=i=>g[i].r.prog||{};
  T('Over 198.5 at 60–55 carries a total bar: 115 of 198.5, still climbing',P(0).kind==='tot'&&P(0).val===115&&P(0).thr===198.5&&P(0).dir==='over'&&P(0).hit===null,JSON.stringify(g[0].r));
  T('…drawn on the Tickets row like the prop bars: 115/198.5',/glbar/.test(g[0].pct)&&/115\/198\.5/.test(txt(g[0].pct)),g[0].pct);
  T('CHA +10.5 (the dog, up 5) is covering by 15.5',P(1).kind==='side'&&P(1).cush===15.5&&/covering by 15\.5/.test(txt(g[1].pct)),JSON.stringify(P(1))+txt(g[1].pct));
  T('ORL +3.5 (down 5) is short by 1.5, the bar left of the cover mark',P(2).cush===-1.5&&/short by 1\.5/.test(txt(g[2].pct))&&/width:4[0-9]%/.test(g[2].pct)&&/left:50%/.test(g[2].pct),txt(g[2].pct)+g[2].pct);
  T('WSH +15.5 down 8 is covering by 7.5; CLE −12.5 up 8 (the favorite) is short by 4.5',/covering by 7\.5/.test(txt(g[4].pct))&&/short by 4\.5/.test(txt(g[7].pct)),txt(g[4].pct)+' | '+txt(g[7].pct));
  T('CLE ML up 8 reads "up 8", with its live chance beside it (it has a price)',/up 8/.test(txt(g[5].pct))&&/\d+%/.test(txt(g[5].pct)),txt(g[5].pct));
  T('Under 240.5 at 130 is a blue bar, still under',P(6).kind==='tot'&&P(6).dir==='under'&&/var\(--cold\)/.test(g[6].pct)&&/130\/240\.5/.test(txt(g[6].pct)),g[6].pct);
  T('the 1st-half leg keeps its own line (no full-game bar)',!g[8].r.prog,JSON.stringify(g[8].r));
  T('the leg cards (tap a leg, the Sweat pop-up) draw the same bar',/covering by 15\.5/.test(txt(g[1].card))&&/115\/198\.5/.test(txt(g[0].card)),txt(g[1].card));
  /* the whole Tickets list, the way the screenshot reads it */
  const list=w.eval(`(()=>{try{TICKETTAB='mine';MINE_VIEW='pending';}catch(e){}let err='';try{renderTickets();}catch(e){err+='R:'+e.message;}try{genTickets('mine');}catch(e){err+='G:'+e.message;}const e=document.getElementById('tickets');return e?e.innerHTML:'no #tickets '+err;})()`);
  T('the Tickets list shows a bar on every game line of the ticket (8 of them, not the half)',(list.match(/class="glbar"/g)||[]).length===8,(list.match(/class="glbar"/g)||[]).length+' bars '+list.slice(0,300));
  const sw=w.eval(`(()=>{const t=get(LS.locked,[])[0];return t.legs.map(l=>sweatLaneHtml(sweatLeg(t,l))).join('|');})()`);
  T('the Sweat Board lanes carry the bars too (cover mark on the spreads)',(sw.match(/swBar/g)||[]).length>=8&&/swMid/.test(sw)&&/covering by 15\.5/.test(txt(sw))&&/115 of 198\.5/.test(txt(sw)),txt(sw).slice(0,400));
  const pub=JSON.parse(w.eval(`JSON.stringify((()=>{const L=get(LS.locked,[]);const f=pubFounder0(L);return f&&f.tix?f.tix.flatMap(t=>t.legs.map(l=>l.prog)):'none';})())`));
  T('the publish to the public page carries no game-line bar data (the phone draws its own off the live score)',pub==='none'||(Array.isArray(pub)&&pub.every(x=>x==null)),JSON.stringify(pub));
  /* clinched and busted while live */
  setLive('in',100,101,121,121);g=G();
  T('Over 198.5 past the line mid-game turns green with a ✓',P(0).hit===true&&/var\(--win\)/.test(g[0].pct)&&/✓/.test(g[0].pct),g[0].pct);
  T('Under 240.5 past the line mid-game turns red with a ✕',P(6).hit===false&&/var\(--rust\)/.test(g[6].pct)&&/✕/.test(g[6].pct),g[6].pct);
  T('CLE ML tied reads "tied"',/tied/.test(txt(g[5].pct)),txt(g[5].pct));
  /* finals */
  setLive('post',110,104,124,118);g=G();
  T('final: CHA +10.5 lost by 6 still covered, green ✓; ORL +3.5 won by... (ORL lost by 6) red ✕',P(1).hit===true&&/✓/.test(g[1].pct)&&P(2).hit===false&&/✕/.test(g[2].pct),txt(g[1].pct)+' | '+txt(g[2].pct));
  T('final: Over 217.5 at 242 green ✓; WSH +15.5 lost by 6 covered',P(3).hit===true&&P(4).hit===true,JSON.stringify([P(3),P(4)]));
  /* pre-game: no bar */
  w.eval(`MG_LIVE.nba[mgKey('nba','CHA@ORL')]=[{date:'2026-12-23',start:'2026-12-24T03:00Z',state:'pre',detail:'9:00 PM',a:null,h:null}];`);
  const pre=JSON.parse(w.eval(`JSON.stringify((()=>{const t=get(LS.locked,[])[0];return gradeLeg(t.legs[1],t.date);})())`));
  T('before tip-off there is no bar',!pre.prog,JSON.stringify(pre));
  /* props draw exactly as before */
  const pb=w.eval(`legProgressBarHtml({val:17,thr:20,dir:'atleast'})`);
  T('a prop bar is unchanged (17/20, gold)',/17\/20/.test(pb)&&/var\(--gold\)/.test(pb)&&!/glbar/.test(pb),pb);
  T('the machine is 3.5.109+ (a later PR may take the next number)',(()=>{const v=String(w.eval('DESK_VER')).split('.').map(Number);return v[0]>3||(v[0]===3&&(v[1]>5||(v[1]===5&&v[2]>=109)));})(),w.eval('DESK_VER'));
  w.close();

  /* ── the public app: founderLeg + glNow straight from desk/app.js, the phone's live score stubbed ── */
  const src=fs.readFileSync(path.join(W,'desk/app.js'),'utf8');const cut=(from,to)=>{const a=src.indexOf(from),b=src.indexOf(to,a+from.length);if(a<0||b<0)throw new Error('missing '+from);return src.slice(a,b);};
  let LIVE={};const ctx={esc:s=>String(s),odds:p=>(p>0?'+'+p:'−'+Math.abs(p)),matchup:l=>l.game.replace('@',' at '),whenLabel:()=>'Tonight',legText:l=>l.pick,nmShort:()=>'',qBit:()=>'',
    liveOf:l=>LIVE[l.game]||null,parseProp:()=>null,fin:Number.isFinite,ab:(sp,x)=>String(x||'').toUpperCase()};
  const glsrc=fs.readFileSync(path.join(W,'desk/gl.js'),'utf8').replace(/^export /gm,'');
  /* v144 · a score opens its Gamecast (desk/gcgo.js); each module in its own scope, so two files' helpers can share a name */
  const inScope=(src,names)=>`const {${names}}=(()=>{${src}\nreturn {${names}};})();`,gosrc=inScope(fs.readFileSync(path.join(W,'desk/gcgo.js'),'utf8').replace(/^import [^\n]+\n/gm,'').replace(/^export /gm,''),'gcSpan');
  vm.createContext(ctx);vm.runInContext([glsrc,gosrc,'const glNow=l=>gl(l,liveOf,ab),glBarHtml=glBar;',cut('const FST =','const nmShort'),cut('function founderLeg(l)','function founderSum('),cut('const finTail =','function qBit('),'this.founderLeg=founderLeg;this.glNow=glNow;'].join('\n'),ctx);
  LIVE={'CHA@ORL':{a:60,h:55,state:'in',detail:'Halftime'},'CLE@WSH':{a:69,h:61,state:'in',detail:'Halftime'}};
  const fl=(game,pick,st,x)=>ctx.founderLeg({sp:'nba',game,pick,price:null,st:st||'live',...(x||{})});
  let h=fl('CHA@ORL','Over 198.5');T('public LongShot leg: Over 198.5 gets a bar, 115 of 198.5',/fl-bar gl run/.test(h)&&/115 of 198\.5/.test(txt(h)),h);
  h=fl('CHA@ORL','CHA +10.5');T('public: CHA +10.5 covering by 15.5, with the cover mark',/fl-bar gl run/.test(h)&&/<b><\/b>/.test(h)&&/covering by 15\.5/.test(txt(h)),h);
  h=fl('CHA@ORL','ORL +3.5');T('public: ORL +3.5 short by 1.5 (red, left of the mark)',/fl-bar gl cold/.test(h)&&/short by 1\.5/.test(txt(h))&&/width:4[0-9]%/.test(h),h);
  h=fl('CLE@WSH','WSH ML');T('public: WSH ML down 8',/down 8/.test(txt(h)),h);
  h=fl('CLE@WSH','WSH 1H +8.5');T('public: a half leg gets no full-game bar',!/fl-bar/.test(h),h);
  h=fl('CHA@ORL','N. Reid 20+ points + assists + rebounds','live',{prop:true,prog:{v:17,t:20,d:'atleast'}});T('public: a prop keeps its own bar (85%)',/fl-bar"><i style="width:85%/.test(h)&&!/fl-bar gl/.test(h),h);
  LIVE={'CHA@ORL':{a:110,h:104,state:'post',detail:'Final'},'CLE@WSH':{a:124,h:118,state:'post',detail:'Final'}};
  h=fl('CHA@ORL','ORL +3.5','miss');T('public final: ORL +3.5 red ✕',/fl-bar gl cold/.test(h)&&/✕/.test(h),h);
  h=fl('CLE@WSH','Over 217.5','open');T('public final read before the grade lands: Over 217.5 at 242 green ✓',/fl-bar gl ok/.test(h)&&/✓/.test(h),h);

  /* ── the public Sweat Board lanes (desk/sweat.js) ── */
  let ss=fs.readFileSync(path.join(W,'desk/sweat.js'),'utf8').replace(/^import \{ entitled \}.*$/m,'const entitled=()=>true;').replace(/^import \{ gl \}.*$/m,()=>inScope(glsrc,'gl')).replace(/^import \{ gcSpan \}.*$/m,()=>gosrc).replace(/^import \{ LINES_OFF, legX.*$/m,'const LINES_OFF=false,legX=(l,o)=>o(l.price),tixX=(d,a)=>a(d),nm=s=>s;').replace(/^import \{ PLAIN \}.*$/m,'const PLAIN=false;').replace(/^export /gm,'');
  const c2={console,Date,Math,Number,String,JSON,Object,Array,isFinite,parseFloat,setTimeout,clearTimeout,setInterval,clearInterval};vm.createContext(c2);vm.runInContext(ss+'\nthis.legOf=legOf;this.laneHtml=laneHtml;',c2);
  LIVE={'CHA@ORL':{a:60,h:55,state:'in',detail:'Halftime'},'CLE@WSH':{a:69,h:61,state:'in',detail:'Halftime'}};
  const A={liveOf:x=>LIVE[x.game]||null,liveQ:()=>null,propNow:()=>null,whenLabel:()=>'',ab:(sp,x)=>String(x||'').toUpperCase()};
  const lane=pick=>c2.laneHtml(c2.legOf(A,{sp:'nba',game:pick[0],pick:pick[1],start:'',day:'2026-12-23',price:null},null));
  h=lane(['CHA@ORL','CHA +10.5']);T('public Sweat lane: CHA +10.5 covering by 15.5 with the cover mark',/sw-bar mid/.test(h)&&/covering by 15\.5/.test(txt(h)),h);
  h=lane(['CLE@WSH','Over 217.5']);T('public Sweat lane: Over 217.5 at 130, 130 of 217.5',/sw-bar/.test(h)&&/130 of 217\.5/.test(txt(h)),h);

  const ix=fs.readFileSync(path.join(W,'desk/index.html'),'utf8'),swj=fs.readFileSync(path.join(W,'desk/sw.js'),'utf8'),v=+((ix.match(/app\.js\?v=(\d+)/)||[])[1]);
  T('phones load it: app.js v143+, app.css and sweat.js bumped, new shell cache',v>=143&&swj.includes(`'app.js?v=${v}'`)&&/app\.css\?v=(8[6-9]|9\d|\d{3})/.test(ix)&&/'sweat\.js\?v=([2-9]|\d\d)'/.test(swj)&&swj.includes("'gl.js?v=1'")&&/from '\.\/gl\.js\?v=1'/.test(src)&&src.length<460000&&/import\('\.\/sweat\.js\?v=([2-9]|\d\d)'\)/.test(src)&&+((swj.match(/thedesk-shell-v(\d+)/)||[])[1])>=146,v);
  console.log(`${pass} pass / ${fail} fail`);process.exit(fail?1:0);})();
