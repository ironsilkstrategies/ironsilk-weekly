/* v3.5.127 · Dec 26, Chris: "I don't want to wait til 12am… I want to start now". From 9 PM Central, Today offers the next day; a tap moves
   the whole desk to it before midnight. Nothing moves without the tap, midnight and 5 AM change nothing after it, and tonight still grades as tonight. */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const W=process.env.DESK_DIR||__dirname;
const out=[];const T=(n,ok,d)=>out.push(`${ok?'PASS':'FAIL'}  ${n}${d&&!ok?'  — '+d:''}`);
let html=fs.readFileSync(path.join(W,'nba.html'),'utf8');html=html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(W,process.env.SRC?f.replace(/^min\//,''):f),'utf8').replace(/<\/script/g,'<\\/script')}</script>`);
let NOW=Date.parse('2026-12-27T01:30:00Z');   /* 7:30 PM CT Saturday Dec 26 */
const asked=[];const FILE='SOURCE: SportsBetting.ag\nBOS @ NYK\nML: BOS -120 / NYK +100\nOU: 221.5 -110/-110\n';
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nba.html',pretendToBeVisual:true,beforeParse(x){const RD=x.Date;class FD extends RD{constructor(...a){super(...(a.length?a:[NOW]))}static now(){return NOW}}x.Date=FD;
  x.__NO_GRADELOOP__=true;x.__NO_FLIP_RELOAD__=true;x.__NO_REOPEN__=true;x.fetch=u=>{asked.push(String(u));return Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('')});};x.scrollTo=()=>{};x.alert=()=>{};x.confirm=()=>true;x.localStorage.setItem('d4.setupDone','1');}}).window;
const at=iso=>{NOW=Date.parse(iso);w.eval('TODAY_T=0');};const td=()=>w.eval('today()');const flip=()=>w.localStorage.getItem('d4.slateflip');
setTimeout(async()=>{try{
  T('7:30 PM: Saturday, and no offer yet',td()==='2026-12-26'&&!/Building|still up/.test(w.eval('slateBannerHtml()')));
  T('…and the tap does nothing',w.eval('slateFlipNow()')===false&&flip()===null&&td()==='2026-12-26');
  at('2026-12-27T02:59:00Z');T('8:59 PM: still no offer',w.eval('slateBannerHtml()')==='');
  at('2026-12-27T03:00:00Z');T('9:00 PM: Today offers Sunday',/Start Sunday now/.test(w.eval('deskProcessHtml()')));
  at('2026-12-27T05:15:00Z');   /* 11:15 PM CT */
  T('11:15 PM, not tapped: still Saturday',td()==='2026-12-26',td());
  const h=w.eval('deskProcessHtml()');
  T('…and an 11:15 PM evaluation of Saturday is not held as early',w.eval('deskTooEarly()')===false);
  T('Today says what the tap does',/Building Sunday tonight\?/.test(h)&&/Saturday's games still grade on their own night/.test(h)&&/Start Sunday now/.test(h),h.slice(0,300));
  const oc=(h.match(/onclick="(if\(confirm\('Start Sunday[^"]*)"/)||[])[1];let js=false;try{new Function(oc);js=!!oc;}catch(e){}T('the button is valid JS',js,String(oc));
  asked.length=0;const r0=await w.eval('slateFlipCheck()');T('the automatic check never turns the day before midnight',r0&&r0.flipped===false&&!asked.length&&flip()===null&&td()==='2026-12-26',JSON.stringify(r0));
  w.eval(`localStorage.setItem('d4.slateflip',JSON.stringify('2026-12-26'))`);w.eval('TODAY_T=0');
  T('last night\'s own turnover leaves tonight alone',td()==='2026-12-26'&&w.eval('slateOvernight().cal')==='2026-12-27',td());
  w.eval(`localStorage.setItem('d4.slateflip',JSON.stringify('2026-12-28'))`);w.eval('TODAY_T=0');T('a date two days out is ignored',td()==='2026-12-26',td());
  w.localStorage.removeItem('d4.slateflip');w.eval('TODAY_T=0');
  w.eval(oc);T('tap at 11:15 PM: the desk is on Sunday',td()==='2026-12-27'&&flip()==='"2026-12-27"',td()+' '+flip());
  T('…and the offer is gone',!/Start (Sunday|Monday) now|still up/.test(w.eval('deskProcessHtml()')));
  T('…Today says to hold the publish until midnight',/You're on Sunday early/.test(w.eval('deskProcessHtml()'))&&/until midnight Central/.test(w.eval('deskProcessHtml()')));
  T('tomorrow is now Monday',w.eval('tomorrowStr()')==='2026-12-28',w.eval('tomorrowStr()'));
  asked.length=0;try{await w.eval('intakeAutoDrop()');}catch(e){}
  T('the lines file it opens is Sunday\'s',asked.some(u=>/intake\/2026-12-27\.txt/.test(u))&&!asked.some(u=>/intake\/2026-12-26\.txt/.test(u)),asked.filter(u=>/intake/.test(u)).join(' '));
  T('evaluating tonight waits for his freeze, even with the review box off',w.eval(`(()=>{delete window.__NO_EARLY_HOLD__;return deskTooEarly();})()`)===true);
  T('a tap again does nothing',w.eval('slateFlipNow()')===false&&td()==='2026-12-27');
  for(const [iso,lab] of [['2026-12-27T05:59:59Z','11:59:59 PM'],['2026-12-27T06:00:00Z','midnight'],['2026-12-27T06:30:00Z','12:30 AM'],['2026-12-27T10:59:00Z','4:59 AM'],['2026-12-27T11:00:00Z','5:00 AM'],['2026-12-28T00:00:00Z','Sunday evening, 6:00']]){
    at(iso);const k=await w.eval('slateFlipCheck()');w.eval('TODAY_T=0');T(lab+': still Sunday, nothing turns twice',td()==='2026-12-27'&&k.flipped===false&&!/still up/.test(w.eval('slateBannerHtml()'))&&/early/.test(w.eval('slateBannerHtml()'))===/PM$/.test(lab),td()+' '+JSON.stringify(k));}
  at('2026-12-28T04:00:00Z');T('Sunday 10 PM: Sunday until he taps, then Monday',td()==='2026-12-27'&&/Start Monday now/.test(w.eval('slateBannerHtml()'))&&w.eval('slateFlipNow()')===true&&td()==='2026-12-28',td());
  /* the clock change: 9 PM to midnight on the two switch days */
  w.localStorage.removeItem('d4.slateflip');for(const [iso,d,n] of [['2027-03-14T03:30:00Z','2027-03-13','2027-03-14'],['2027-03-15T03:30:00Z','2027-03-14','2027-03-15'],['2026-11-01T02:30:00Z','2026-10-31','2026-11-01'],['2026-11-02T03:30:00Z','2026-11-01','2026-11-02']]){at(iso);T('clock change '+d+': the offer is the next day',td()===d&&w.eval('(slateOvernight()||{}).cal')===n,td()+' '+JSON.stringify(w.eval('slateOvernight()')));}
  /* another device: the date arrives by sync, stored quoted */
  at('2026-12-27T05:15:00Z');w.eval(`_syncSetRaw('d4.slateflip','2026-12-27')`);w.eval('TODAY_T=0');T('a tap on one device moves the others',td()==='2026-12-27',td());
}catch(e){T('crashed',false,String(e&&e.stack||e).slice(0,400));}
  console.log(out.join('\n'));const f=out.filter(x=>x.startsWith('FAIL')).length;console.log(`${out.length-f} pass / ${f} fail`);process.exit(f?1:0);},2500);
