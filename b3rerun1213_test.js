const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const WD='/home/claude/work';let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+(x||'')));};
let html=fs.readFileSync(path.join(WD,'nfl.html'),'utf8');html=html.replace(/<script src="min\/([^"?]+)\?v=[^"]+"><\/script>/g,(m,f)=>`<script>${fs.readFileSync(path.join(WD,f),'utf8')}</script>`);
const w=new JSDOM(html,{runScripts:'dangerously',url:'https://ironsilkweekly.com/nfl.html',pretendToBeVisual:true,virtualConsole:new (require('jsdom').VirtualConsole)(),beforeParse(w){w.__NO_GRADELOOP__=true;w.__NO_BACKFILL__=true;w.__NO_SYNC_LOOP__=true;w.fetch=()=>Promise.resolve({ok:false,status:404,json:()=>Promise.resolve({}),text:()=>Promise.resolve('{}')});w.scrollTo=()=>{};w.alert=()=>{};w.confirm=()=>true;w.localStorage.setItem('d4.setupDone','1');}}).window;
setTimeout(()=>{try{
  const src=fs.readFileSync(path.join(WD,'desk-book.js'),'utf8');
  T('build 3.5.79 or later',+String(w.eval('DESK_VER')).split('.')[2]>=79&&String(w.eval('DESK_VER')).startsWith('3.5.'),w.eval('DESK_VER'));   /* v3.5.80 · a later build passes too */
  T('the master evaluation is wrapped to clear the early lock first',/b3RerunUnlock\(\)/.test(w.eval('masterEvalAll.toString()')));
  const top=[{sp:'nfl',game:'CHI@MIA',pick:'Over 39.5',m:'total',sd:'over',start:'2099-01-01T18:00Z',confBy:['Covers'],snp:['Covers']},{sp:'ncaab',game:'NE@UVM',pick:'UVM ML',m:'ml',sd:'home',start:'2099-01-01T21:00Z',spread:true,confBy:[]}];
  const prep=(why,extra)=>w.eval(`localStorage.removeItem('d4.b3keep');set(FREEZE_KEY,{d:null});set('d4.tgposts',{});set('d4.best5log',{[today()]:{picks:[{pick:'x',main:true}]}});set(BEST5_KEY,{d:today(),locked:true,lockedAt:1,why:${JSON.stringify(why)},top3:${JSON.stringify(top)}});${extra||''}`);
  const st=()=>w.eval('get(BEST5_KEY,{})');
  prep('master evaluation ran');let r=w.eval('b3RerunUnlock()');
  T('a card locked by the last evaluation is cleared before a re-run',r===true&&st().locked===false,JSON.stringify(st()).slice(0,200));
  T('…and remembered, so what still qualifies keeps its seat',JSON.stringify(w.eval("get('d4.b3keep',{})").keys)===JSON.stringify(['nfl|CHI@MIA|Over 39.5','ncaab|NE@UVM|UVM ML']));
  T('…and its log entry is reset the way the freeze resets it',(w.eval("get('d4.best5log',{})")[w.eval('today()')]||{}).picks.length===0);
  prep('locked by you');r=w.eval('b3RerunUnlock()');T('a card you locked yourself stays locked',r===false&&st().locked===true);
  prep('master evaluation ran','set(FREEZE_KEY,{d:today(),ts:Date.now()});');r=w.eval('b3RerunUnlock()');T('a frozen day is never touched',r===false&&st().locked===true);
  prep('master evaluation ran',"set('d4.tgposts',{[today()]:{ids:[5]}});");r=w.eval('b3RerunUnlock()');T('a card already posted to VIP is never touched',r===false&&st().locked===true);
  w.eval(`best5Started=x=>x.game==='CHI@MIA';`);prep('master evaluation ran');r=w.eval('b3RerunUnlock()');T('a card with a started pick is never touched',r===false&&st().locked===true);
  w.eval(`best5Started=()=>false;`);
  prep('master evaluation ran','DESK_EVAL_BUSY=true;');r=w.eval('b3RerunUnlock()');T('nothing is cleared while an evaluation is already running',r===false&&st().locked===true);w.eval('DESK_EVAL_BUSY=false;');
  /* the header and the tags */
  T('a plain card keeps the old wording',/^every one official \(a character \d+%\+ sure/.test(w.eval(`b3HeadTxt({d:today()},[{sp:'nfl',game:'A@B',pick:'A ML',confBy:[]}])`)));
  const sp=w.eval(`b3HeadTxt({d:today()},${JSON.stringify([top[1]])})`);T('a 🌐 pick on the card is named in the header',/🌐 = near-miss under the bar/.test(sp)&&/^official means/.test(sp),sp);
  /* a counter-punch: Covers 56% on a total, the market 50% — under the floor, official as a counter-punch */
  w.eval(`(()=>{const d=today();const V=get(VOICES_KEY,[])||[];V.push({id:'t1',voice:'Covers',date:d,sp:'nfl',game:'CHI@MIA',market:'total',side:'over',line:39.5,price:-112,cf:0.5609,mq:0.5046});set(VOICES_KEY,V);
    const L=get(CP_KEY,{})||{};L[cpId({sp:'nfl',game:'CHI@MIA',date:d,voice:'Covers',market:'total'})]=true;set(CP_KEY,L);})()`);
  const how=w.eval(`b3How(${JSON.stringify(top[0])})`);T('the 56% total reads as a 🥊 Counter-punch',how==='cp',how);
  const hd=w.eval(`b3HeadTxt({d:today()},${JSON.stringify(top)})`);T('the header says what a Counter-punch is',/🥊 Counter-punch: 56%\+ on a total or 64%\+ on a side/.test(hd)&&/🌐/.test(hd),hd);
  const tg=w.eval(`b3TagHtml(${JSON.stringify(top[0])})`);T('its row carries 🎯 Sniper and 🥊 Counter-punch',/🎯 Sniper/.test(tg)&&/🥊 Counter-punch/.test(tg),tg);
  T('the 🌐 row says it is below the bar',/🌐 near-miss · market (\d+%|—) vs the \d+% bar/.test(w.eval(`b3TagHtml(${JSON.stringify(top[1])})`)));
  w.eval(`set(BEST5_KEY,{d:today(),locked:true,lockedAt:Date.now(),why:'master evaluation ran',top3:${JSON.stringify(top.map(x=>({...x,cf:x.spread?0.715:0.5609,price:-112})))}})`);
  const hero=w.eval('todayBestHero()');T('Today\'s Best shows the new header and tags',/Counter-punch/.test(hero)&&/near-miss/.test(hero)&&!/every one official/.test(hero),hero.slice(0,300));
  const pub=w.eval('bestPublicCardHtml(best5State())');T('the public Best card tags the Counter-punch too',/🥊 Counter-punch/.test(pub));
  T('nothing in the header changes the picks',w.eval('best5State().top3.length')===2);
}catch(e){T('crashed',false,e.stack)}console.log(pass+' pass / '+fail+' fail');process.exit(0);},1500);
