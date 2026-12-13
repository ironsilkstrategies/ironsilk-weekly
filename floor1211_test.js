/* machine v3.5.71 · THE 62% FLOOR READS THE MARKET'S NUMBER. Dec 11, 9:24 PM, Chris: "Go!" (on: switch to the market's number at 62%,
   without the −150 rule). From Dec 12 a founder's call through the bar, and a born heir's, is official when the market's no-vig chance for
   its side is 62%+; no −150 rule, no EV check; the card shows that chance. Dec 1–11 stays as posted, the heavy lane and every other door
   keep their own rules, the ghosts still rank by a character's own number, and the Observatory judges the floor since the switch.
   This checks: the switch date; founders and heirs on the market's number; the old rule before it; the heavy lane and the own doors
   untouched; where the chance comes from (stamped, the closes, the line watcher, none); the number the card shows; the stamp on every
   call as the ledger logs it; and the Observatory's door, claim, light and journal. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${ok||d==null?'':'  — '+String(d).slice(0,500)}`);
let NOW=Date.parse('2026-12-12T18:00:00Z');const TD='2026-12-12';
(async()=>{try{
const closes={[TD]:{'nhl|C1@D1':{src:'DraftKings',ml:{home:{open:-180,close:-180},away:{open:150,close:150}}}}};
const clv={[TD]:{'nhl|E1@F1|ml|home':{open:{line:null,price:-200},close:{line:null,price:-210}},'nhl|E1@F1|ml|away':{open:{line:null,price:165},close:{line:null,price:175}}}};
let html=fs.readFileSync(path.join(W,'nhl.html'),'utf8');
html=html.replace(/<script src="(?:min\/)?([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nhl.html',pretendToBeVisual:true,beforeParse(w){w.__CAP_FROM__=w.__CAP_FROM__||"2099-12-31";/* v3.5.73 · a card written before the three-a-day cap; runs under the rule it was written for */ 
  const RD=w.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}w.Date=FD;w.__NO_GRADELOOP__=true;w.__NO_REOPEN__=true;w.__NO_BACKFILL__=true;
  w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;
  w.localStorage.setItem('d4.setupDone','1');w.localStorage.setItem('d4.closes',JSON.stringify(closes));w.localStorage.setItem('d4.clv',JSON.stringify(clv));}}).window;
await new Promise(r=>setTimeout(r,3500));
const E=s=>w.eval(s);const J=o=>JSON.stringify(o);
const call=(o)=>J({id:'x|'+Math.random(),sp:'nhl',date:TD,game:'A1@B1',voice:'Covers',market:'ml',side:'home',line:null,price:-180,pick:'B1 ML',cf:0.75,cfb:0.75,...o});
T('the switch: from Dec 12, not before; the heavy lane is not part of it',E(`CONF_MKT_FROM`)==='2026-12-12'&&E(`confMktOn(${call({})})`)===true&&E(`confMktOn(${call({date:'2026-12-11'})})`)===false&&E(`confMktOn(${call({voice:'Sim',price:-600})})`)===false);
T('a founder\'s call on the market\'s number: 64% no-vig at −180 is official (no −150 rule, no EV check)',E(`isOfficial(${call({mq:0.64})})`)===true,E(`JSON.stringify({q:confMktOf(${call({mq:0.64})}),f:confFloorFor(${call({mq:0.64})})})`));
T('…60% isn\'t, however sure the caller is (80%)',E(`isOfficial(${call({mq:0.60,cf:0.80,cfb:0.80})})`)===false);
T('…and a caller who isn\'t sure (40%) on a 66% market side is: the market\'s number decides',E(`isOfficial(${call({mq:0.66,cf:0.40,cfb:0.40})})`)===true);
T('before Dec 12 the old rule stands: the market\'s 95% means nothing on a 40% call',E(`isOfficial(${call({date:'2026-12-11',mq:0.95,cf:0.40,cfb:0.40})})`)===false);
T('…lanes you switched off stay off; an unpriced call can\'t go on',E(`isOfficial(${call({mq:0.70,kof:1})})`)===false&&E(`isOfficial(${call({mq:0.70,price:null})})`)===false);
T('the own doors are untouched: the Simulator\'s 80%, the Underdog Spotter, the Lab, the gut voices',E(`confFloorPath(${call({voice:'Sim'})})`)===false&&E(`confFloorPath(${call({voice:'Dog'})})`)===false&&E(`confFloorPath(${call({voice:'Lab'})})`)===false
  &&E(`confFloorPath(${call({voice:'Trends',hG:1})})`)===false&&E(`confFloorPath(${call({voice:'Brain',bG:0.6})})`)===false&&E(`confFloorPath(${call({})})`)===true
  &&E(`isOfficial(${call({voice:'Sim',mq:0.90,cf:0.50,cfb:0.50})})`)===false);
T('…the heavy lane keeps its own rule (a −600 Simulator call isn\'t read on the market\'s number)',E(`confMktOn(${call({voice:'Sim',price:-600,mq:0.86})})`)===false);
E(`CHARS.H_T1={chip:'🧬 T1',color:'#999',label:'Test Heir',school:'x',quiet:'x',kid:1};META_VOICES.add('H_T1')`);
T('a born heir\'s pick on the market\'s number too: 63% official, 55% not',E(`isOfficial(${call({voice:'H_T1',mq:0.63,cf:0.50,cfb:0.50})})`)===true&&E(`isOfficial(${call({voice:'H_T1',mq:0.55,cf:0.90,cfb:0.90})})`)===false&&E(`confFloorPath(${call({voice:'H_T1'})})`)===true);
/* where the chance comes from */
const fp=E(`fairPair(-180,150)[0]`),fp2=E(`fairPair(-210,175)[0]`);
T('the chance: stamped first; else the day\'s closing prices; else the line watcher\'s; else none (and then no official pick)',
  E(`confMktOf(${call({mq:0.71})})`)===0.71&&Math.abs(E(`confMktOf(${call({game:'C1@D1'})})`)-fp)<1e-9&&Math.abs(E(`confMktOf(${call({game:'E1@F1'})})`)-fp2)<1e-9&&E(`confMktOf(${call({game:'Z9@Y9'})})`)===null
  &&E(`isOfficial(${call({game:'Z9@Y9',cf:0.9,cfb:0.9})})`)===false&&E(`isOfficial(${call({game:'C1@D1'})})`)===(fp>=0.62),J({fp,fp2}));
/* the number the card shows */
T('the card shows the number that put a pick on it: the market\'s 64%',E(`pubConf(${call({mq:0.64})})`)===0.64);
T('…a pick that isn\'t on the card keeps its caller\'s own number; so does everything before Dec 12',E(`pubConf(${call({mq:0.60})})`)===E(`pubConfRaw(${call({mq:0.60})})`)&&E(`pubConf(${call({date:'2026-12-11',mq:0.64})})`)===E(`pubConfRaw(${call({date:'2026-12-11',mq:0.64})})`));
T('…and the ghosts still rank a character\'s calls by its own number',/pubConfRaw\(c\)/.test(E('String(ghostBuild)'))&&!/=pubConf\(c\)/.test(E('String(ghostBuild)')));
/* the ledger stamps the market's chance on every call it logs, and keeps it current until the start */
E(`voicesLines=function(sp,g){return g&&g.away&&g.away.abbr==='S1'?{mlH:{price:-190},mlA:{price:160},spH:{line:-1.5,price:150},spA:{line:1.5,price:-180},ov:{line:6.5,price:-110},un:{line:6.5,price:-110}}:{};}`);
E(`(()=>{const g={id:'gS1',away:{abbr:'S1',name:'S1'},home:{abbr:'T1',name:'T1'},abstract:'pre',date:'${TD}T23:00:00Z',__date:'${TD}'};NHL_GAMES.length=0;NHL_GAMES.push(g);NHL_SIMS['gS1']={aw:0.42,hw:0.58,awayProj:2.7,homeProj:3.2};})()`);
const n=E(`voicesLog0('nhl')`);const L=JSON.parse(E(`JSON.stringify((get(VOICES_KEY,[])||[]).filter(c=>c.game==='S1@T1'))`));
const fpH=E(`fairPair(-190,160)[0]`);const ml=L.filter(c=>c.market==='ml');
T('the ledger stamps the market\'s chance on every call as it logs it (each side\'s own)',n>0&&L.length>0&&L.every(c=>c.mq>0&&c.mq<1)&&ml.length>0&&ml.every(c=>Math.abs(c.mq-(c.side==='home'?fpH:1-fpH))<0.002),J(L.map(c=>[c.voice,c.market,c.side,c.mq])).slice(0,400));
E(`voicesLines=function(sp,g){return g&&g.away&&g.away.abbr==='S1'?{mlH:{price:-250},mlA:{price:205},spH:{line:-1.5,price:150},spA:{line:1.5,price:-180},ov:{line:6.5,price:-110},un:{line:6.5,price:-110}}:{};}`);
E(`voicesLog0('nhl')`);const L2=JSON.parse(E(`JSON.stringify((get(VOICES_KEY,[])||[]).filter(c=>c.game==='S1@T1'&&c.market==='ml'&&c.side==='home'))`));const fpH2=E(`fairPair(-250,205)[0]`);
T('…and keeps it current while the game hasn\'t started',L2.length>0&&L2.every(c=>Math.abs(c.mq-fpH2)<0.002),J(L2.map(c=>c.mq)));
/* the Observatory */
T('the Observatory names the door by the market\'s number from Dec 12 (62%+: the bar; under it: a counter-punch\'s)',E(`obsPath(${call({mq:0.64})})`)==='bar'&&E(`obsPath(${call({mq:0.58})})`)==='cp'&&E(`obsPath(${call({voice:'H_T1',mq:0.64})})`)==='heir');
T('…and what a floor pick claimed is the market\'s number (founder or heir)',E(`obsClaim(${call({mq:0.64})},'bar')`)===0.64&&E(`obsClaim(${call({voice:'H_T1',mq:0.66})},'heir')`)===0.66);
T('…the light judges the picks since the switch',(()=>{const B=E(`JSON.stringify(obsBar('${TD}',{from:'2026-12-01',mktFrom:'2026-12-12',all:{w:70,l:65,u:-23.2,say:0.66,hit:0.52},b62:{w:0,l:0,u:0},mkt:{w:3,l:1,u:0.4,say:0.7,hit:0.75},mktb62:{w:1,l:0,u:0.5}}).light)`);return/Too early: 4 picks under the 62% floor graded since Dec 12/.test(B);})(),
  E(`JSON.stringify(obsBar('${TD}',{from:'2026-12-01',mktFrom:'2026-12-12',all:{w:70,l:65,u:-23.2,say:0.66,hit:0.52},b62:{w:0,l:0,u:0},mkt:{w:3,l:1,u:0.4,say:0.7,hit:0.75},mktb62:{w:1,l:0,u:0.5}}).light)`));
T('…before the switch it still reads Dec 1 on',/hitting 52% against the 66% they claimed/.test(E(`JSON.stringify(obsBar('2026-12-11',{from:'2026-12-01',mktFrom:'2026-12-12',all:{w:70,l:65,u:-23.2,say:0.66,hit:0.52},b62:{w:0,l:0,u:0},mkt:{w:0,l:0,u:0},mktb62:{w:0,l:0,u:0}}).light)`)));
E('obsOpen()');await new Promise(r=>setTimeout(r,400));const jr=w.document.getElementById('ob-journal');
T('…and the engine journal marks the day',!!jr&&/From this card the 62% floor reads the market's no-vig number/.test(jr.textContent),jr&&jr.textContent.slice(0,300));
}catch(err){T('no crash',false,err.stack);}
const p=out.filter(x=>x.startsWith('PASS')).length;console.log(out.join('\n'));console.log(`${p} pass / ${out.length-p} fail`);process.exit(out.length-p?1:0);})();
