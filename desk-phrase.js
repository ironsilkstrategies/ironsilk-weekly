/* ═══════════════════════════════════════════════════════════════════════════
   v3.5.78 · THE PHRASE FORGE. Wave 4 of the character parlay blueprint, the free voice engine (Dec 13, Chris: "Free").
   No paid model, no network, no cost. It runs on top of the composer in desk-voice.js and the Memory in desk-mem.js (loaded right after desk-lab.js).
     1. THE FACTS SHEET. Every number and every team a read is allowed to say: the pick's own facts (vxFacts), the
        character's Memory for today, the rival's Memory, and the counts the line itself uses.
     2. THE CHECKER. A Forge line that says a number or names a team that isn't on the sheet never goes out; the next
        line in the bank is tried instead. The older template lines are checked too, but only counted (their numbers are
        often worked out, like a cushion or a gap, so a plain check would cut good sentences); the count sits in
        window.__PHX_AUDIT__ for later.
     3. THE COMPOSER. Three new beats, each in the character's own voice:
          memory   what it owns or can't read on this team, market or lane, or its standing (benched, on notice, back);
                   on some reads, last week's record or the read that still stings
          rival    a character on the other side of tonight's game, with both weeks (only one whose call is off the card,
                   so a paid pick's side never leaks), or "everybody else went the other way" when it stands alone
          sign-off its own last word, on about half its reads
        Memory lines speak only from the Memory built for that same day (a posted read never changes under you).
     4. BATCH 1. The lines below: slots only, no digits, no literal team names (the lint at load drops any line that
        breaks that, and the test fails on it). A line comes back by the day, so a character's three picks today and
        tomorrow's three don't share wording until its bank turns over.
   Starts with the Dec 14 card; before that every read stays exactly as it was. ═══════════════════════════════════════════ */
const PHX_FROM='2026-12-14';
const PHX_SLOTS=new Set(['team','mk','rec','lane','pts','wk','pick','by','rival','rwk','side','n','ou','heir','oside']);
const phxH=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const phxDay=d=>Math.floor(Date.parse(String(d).slice(0,10)+'T12:00:00Z')/864e5)||0;
/* ── batch 1: each character's own lines ── */
const PHX_BANK={
  Sim:{own:['{team} {mk}: {rec} for me. The runs have this team figured out.','I keep getting {team} {mk} right, {rec}. That\'s not luck, that\'s a count.','{team} {mk} are a clean read in my model: {rec}.'],
    weak:['My runs miss on {team} {mk}, {rec}. I\'m flagging my own blind spot.','Fair warning: {team} {mk} have beaten my model, {rec}.'],
    up:['Last week: {wk}. The count held.','I went {wk} last week. Same machine, same process.'],
    down:['Last week: {wk}. Variance is real, and so is that record.','I went {wk} last week. I don\'t rebuild the model over one week.'],
    sting:['I still have {pick} in the logs: off by {by}. Ten thousand runs and that one got through.','For the record, {pick} missed by {by} last week. I logged it.'],
    rival:['{rival} is on {side} and went {rwk} last week. I went {wk}. Let the runs settle it.','{rival} sees it the other way. Fine. One of us is wrong by morning.'],
    sign:['That\'s the count.','Run it again, same answer.','Numbers, not vibes.','The machine has spoken.','Logged.','Next simulation.']},
  Judge:{own:['On {team} {mk} my record is {rec}. The court has heard this case before.','Precedent favors me here: {team} {mk}, {rec}.','The record on {team} {mk} is {rec}, and it\'s mine.'],
    weak:['I\'ll enter it into evidence myself: {team} {mk} have gone {rec} against me.','In fairness to the defense, I\'m {rec} on {team} {mk}.'],
    up:['Last week\'s rulings went {wk}. The record speaks.','The docket last week: {wk}.'],
    down:['Last week\'s rulings went {wk}. Some were overturned, and I noted why.','I went {wk} last week. A judge who never gets reversed isn\'t ruling.'],
    sting:['I ruled for {pick} last week and missed by {by}. Overturned, and fairly.','The record also shows {pick}: off by {by}. I don\'t strike that from the transcript.'],
    rival:['{rival} argues the other side: {side}. It went {rwk} last week to my {wk}.','Opposing counsel tonight is {rival}, arguing {side}.'],
    sign:['So ordered.','The court is adjourned.','The ruling stands.','Next case.','Entered into the record.','Dismissed.']},
  Coach:{own:['I know {team} {mk}, kid. {rec} on my clipboard.','{team} {mk} and me go back: {rec}.','Ask around about me and {team} {mk}: {rec}.'],
    weak:['Truth? {team} {mk} have burned me, {rec}. I\'m back out there anyway.','{team} {mk} keep beating me, {rec}. The film doesn\'t lie.'],
    up:['We went {wk} last week. Don\'t get comfortable.','{wk} last week. Good. Now do it again.'],
    down:['{wk} last week. That\'s on me. We fix it in practice.','Rough week, {wk}. Nobody quits on my sideline.'],
    sting:['I still watch the tape on {pick}. Off by {by}. Never again.','{pick} last week, off by {by}. I ran sprints for that one.'],
    rival:['{rival} likes {side}. It went {rwk} last week, I went {wk}. See you at the final whistle.','{rival} is on the other sideline tonight, with {side}.'],
    sign:['Now go win the spot.','Hit the showers.','Play to the whistle.','That\'s the game plan.','Back to work.','Eyes up, kid.']},
  'Most common':{own:['The book says {team} {mk} go my way: {rec}.','Write it down again: {team} {mk}, {rec}.','Check the book on {team} {mk}: {rec}.'],
    weak:['The book has me at {rec} on {team} {mk}. I don\'t tear out pages.','My worst page: {team} {mk}, {rec}.'],
    up:['Last week\'s page: {wk}.','The book closed last week at {wk}.'],
    down:['Last week\'s page: {wk}. Ink doesn\'t erase.','The book closed last week at {wk}. I wrote every loss down.'],
    sting:['There\'s a page for {pick}: the final missed me by {by}. It stays in the book.','{pick} last week. Off by {by}. Written in ink.'],
    rival:['{rival} has {side}. Its page last week: {rwk}. Mine: {wk}.','{rival} wrote down {side}. We\'ll compare finals.'],
    sign:['The final goes in the book.','Pencils down.','That\'s the number I\'m writing.','See you at the final.','Book it.','Page closed.']},
  Pred:{own:['When the outside world talks about {team} {mk}, I\'ve listened well: {rec}.','The voices out there have been right on {team} {mk} for me, {rec}.','On {team} {mk} my sources have earned it: {rec}.'],
    weak:['The outside voices have misled me on {team} {mk}, {rec}. I\'m listening closer this time.','{team} {mk} have fooled the forecasters I trust: {rec}.'],
    up:['Last week the voices were clear: {wk}.','I went {wk} last week by listening.'],
    down:['Last week the voices were loud and wrong: {wk}.','I went {wk} last week. I\'m choosing my sources more carefully.'],
    sting:['I heard {pick} from every direction last week. Missed by {by}. I remember who said it.','{pick}, off by {by}. The voices outside were wrong, and so was I.'],
    rival:['{rival} hears {side}. Its week: {rwk}. Mine: {wk}.','{rival} is listening to someone else tonight: {side}.'],
    sign:['I\'ll keep listening.','The room outside has spoken.','That\'s what I\'m hearing.','Ears open.','Heard and noted.','Still listening.']},
  Covers:{own:['That outside computer and I own {team} {mk}: {rec}.','{team} {mk} have been clean for me, {rec}.','On {team} {mk} the outside number has been honest: {rec}.'],
    weak:['The outside computer has steered me wrong on {team} {mk}, {rec}. I still don\'t trust the building.','{team} {mk} are my weak spot: {rec}.'],
    up:['{wk} last week. Outside numbers, honest results.','Last week: {wk}. No noise needed.'],
    down:['{wk} last week. The computer had a bad week. So did I.','Last week: {wk}. I own it.'],
    sting:['{pick} last week, off by {by}. The computer swore by it.','I trusted the outside number on {pick}. Off by {by}.'],
    rival:['{rival} took {side}. Its week: {rwk}. Mine: {wk}.','{rival} trusts the building on this one: {side}.'],
    sign:['Straight up.','No noise.','Outside number, my call.','That\'s it.','Done.','Take it or leave it.']},
  Trends:{own:['History and I agree on {team} {mk}: {rec}.','I\'ve written this chapter before: {team} {mk}, {rec}.','The old pages on {team} {mk} read {rec} for me.'],
    weak:['{team} {mk} keep rewriting my history: {rec}.','My history on {team} {mk} is {rec}. Not my best chapter.'],
    up:['Last week\'s chapter: {wk}.','I went {wk} last week. The old patterns held.'],
    down:['Last week\'s chapter: {wk}. Even history has bad weeks.','I went {wk} last week. Some rhymes didn\'t land.'],
    sting:['There\'s a footnote I can\'t erase: {pick}, off by {by}.','I\'ll tell you about {pick} someday. Off by {by}.'],
    rival:['{rival} reads a different history: {side}. Its week: {rwk}.','{rival} has {side}. We\'ll see which story the night writes.'],
    sign:['History will judge.','Another page.','It rhymes.','File it with the rest.','We\'ll write it down tomorrow.','That\'s the chapter.']},
  Consensus:{own:['The room and I have read {team} {mk} right: {rec}.','{team} {mk} have been my crowd: {rec}.','When the room talks {team} {mk}, I\'ve been right to listen: {rec}.'],
    weak:['The crowd keeps leading me wrong on {team} {mk}: {rec}.','{team} {mk} have made me look like a tourist: {rec}.'],
    up:['Last week the room was right: {wk}.','{wk} last week. Good crowd.'],
    down:['Last week the room let me down: {wk}.','{wk} last week. The crowd got loud and got it wrong.'],
    sting:['Everybody loved {pick}. Me too. Off by {by}.','{pick} was the crowd\'s pick last week, and mine. Off by {by}.'],
    rival:['{rival} is with the other crowd: {side}. Its week: {rwk}.','{rival} stands with {side}. Let\'s see whose room was right.'],
    sign:['Read the room.','That\'s the vibe in here.','The crowd is in.','Follow or fade.','Noise noted.','The room has voted.']},
  Power:{own:['The table and I agree on {team} {mk}: {rec}.','In my rankings, {team} {mk} have held: {rec}.','{team} {mk} sit where I put them: {rec}.'],
    weak:['{team} {mk} keep breaking my order: {rec}.','My rankings miss on {team} {mk}: {rec}.'],
    up:['Last week the order held: {wk}.','{wk} last week. Good teams beat bad teams.'],
    down:['{wk} last week. Upsets happen, and the table adjusts.','Last week: {wk}. The order got shaken.'],
    sting:['{pick} last week, off by {by}. An upset I still don\'t accept.','The table said {pick}. Missed by {by}.'],
    rival:['{rival} ranks it the other way: {side}. Its week: {rwk}.','{rival} has {side}. The standings decide.'],
    sign:['Order restored.','The table stands.','The standings will sort it.','By the standings.','Next.','The order holds.']},
  Scout:{own:['I\'ve watched a lot of {team} tape: {rec} on their {mk}.','{team} {mk}: {rec}. I know these players.','My eyes on {team} {mk}: {rec}.'],
    weak:['{team} {mk} fool my eyes: {rec}.','The tape on {team} lies to me: {rec} on their {mk}.'],
    up:['{wk} last week. The tape was right.','Last week: {wk}. I watched every snap.'],
    down:['{wk} last week. Back to the film room.','Last week: {wk}. I missed things on tape.'],
    sting:['I watched {pick} back. Off by {by}. I saw it after.','{pick}, off by {by}. Wrong read on the people out there.'],
    rival:['{rival} likes {side}. Its week: {rwk}. Mine: {wk}.','{rival} is watching different tape: {side}.'],
    sign:['Back to the tape.','Watch who\'s out there.','That\'s the tape.','See it live.','Film doesn\'t lie.','Trust your eyes.']},
  Banker:{own:['My ledger on {team} {mk}: {rec}. A profitable account.','{team} {mk} have paid me: {rec}.','The {team} {mk} account is in the black: {rec}.'],
    weak:['The ledger on {team} {mk}: {rec}. A losing account I keep auditing.','{team} {mk} have cost me: {rec}.'],
    up:['Last week closed at {wk}. In the black.','The books for last week: {wk}.'],
    down:['Last week closed at {wk}. In the red, and noted.','The books for last week: {wk}. I audit losses first.'],
    sting:['{pick} is still on my books: off by {by}. An expensive lesson.','I priced {pick} wrong last week, off by {by}.'],
    rival:['{rival} is buying {side}. Its week: {rwk}. Mine: {wk}.','{rival} took the other side of my trade: {side}.'],
    sign:['Closing the books.','Ledger closed.','The price is the pick.','That\'s the trade.','Bottom line.','Books balanced.']},
  Dog:{own:['{team} {mk}: {rec}. My kind of bite.','I keep cashing {team} {mk}: {rec}.','{team} {mk} and me: {rec}. Nobody saw it coming.'],
    weak:['{team} {mk} keep putting me down: {rec}. I bark anyway.','{team} {mk} bit back: {rec}.'],
    up:['{wk} last week. Nobody believed in me either.','Last week: {wk}. Still hungry.'],
    down:['{wk} last week. Dogs lose. Dogs come back.','Last week: {wk}. Got kicked. Still here.'],
    sting:['{pick} last week, off by {by}. I got put down.','I barked for {pick}. Missed by {by}.'],
    rival:['{rival} went with {side}. Its week: {rwk}. Mine: {wk}.','{rival} took {side}. Let it.'],
    sign:['Bark.','Nobody\'s safe.','Plus money, chin up.','Let them doubt it.','Bite.','Still hungry.']},
  Brain:{own:['Everything I weigh agrees on {team} {mk}: {rec}.','{team} {mk} have been my clearest read: {rec}.','On {team} {mk} the weights have worked: {rec}.'],
    weak:['{team} {mk} keep confusing me: {rec}. I weighted that in.','My weakest read: {team} {mk}, {rec}.'],
    up:['{wk} last week. The sharp voices lined up.','Last week: {wk}. The weights worked.'],
    down:['{wk} last week. I\'m reweighing who I listen to.','Last week: {wk}. Some voices lost my trust.'],
    sting:['{pick} last week, off by {by}. I weighed it wrong.','All my voices liked {pick}. Off by {by}.'],
    rival:['{rival} weighs it differently: {side}. Its week: {rwk}.','{rival} has {side}. I heard it out. I disagree.'],
    sign:['All weighed.','That\'s the sum.','Everything considered.','Put together.','Final weight.','Weighed and settled.']}};
/* ── batch 1: the lines every character shares (standing, lanes, totals, standing alone, an heir) ── */
const PHX_SHARED={
  bench:['I\'m benched on {lane}: I read them {pts} points higher than they hit. I\'d rather say it than have you find it.','Benched on {lane}, {pts} points too high. This is how I earn it back.'],
  notice:['I\'m on notice on {lane}: {pts} points higher than they hit. I know.','On notice on {lane}, {pts} points too high. Watch me fix it.'],
  back:['Back on {lane} after two honest weeks.','I earned {lane} back.'],
  laneOwn:['Sharp on {lane}: {rec}.','{lane} is my lane: {rec}.'],
  laneWeak:['Snake-bit on {lane}: {rec}.','{lane} has been rough on me: {rec}.'],
  totOwn:['I read {ou} in {team} games: {rec}.','{ou} in {team} games have been mine: {rec}.'],
  totWeak:['{ou} in {team} games keep fooling me: {rec}.','I can\'t read {ou} in {team} games: {rec}. Noted.'],
  alone:['Everybody else reading this game went the other way. I\'m fine with that.','I\'m alone on this side: {n} others went the other way.'],
  heir:['{heir} is coming for my seat on {lane}. Not tonight.','{heir} wants my seat on {lane}. It has to take it.']};
/* ── the lint: no digit, no slot it can't fill, no word the house never says ── */
const PHX_NEVER=/\block\b|guarantee|risk-free|\bbonus\b|hobart|oklahoma|claude|\bduet\b/i;
const PHX_LINT=[];
function phxLint(bank,who){const out={};Object.entries(bank||{}).forEach(([beat,L])=>{out[beat]=(L||[]).filter(t=>{let why=null;
    if(/\d/.test(t))why='digit';else if(PHX_NEVER.test(t))why='banned word';else if(/[—]/.test(t))why='dash';
    else{const s=(t.match(/\{([a-z]+)\}/gi)||[]).map(x=>x.slice(1,-1));if(s.some(x=>!PHX_SLOTS.has(x)))why='unknown slot';}
    if(why){PHX_LINT.push({who,beat,t,why});return false;}return true;});});return out;}
const PHX_B={};Object.keys(PHX_BANK).forEach(v=>{PHX_B[v]=phxLint(PHX_BANK[v],v);});const PHX_S=phxLint(PHX_SHARED,'shared');
/* an heir talks like its two parents (alternating their lines), as in desk-voice.js */
const PHX_HB=new Map();
function phxBankOf(v,d){if(PHX_B[v])return PHX_B[v];if(PHX_HB.has(v))return PHX_HB.get(v);try{if(typeof wbKid!=='function'||(d||0)>3)return null;const K=wbKid(v);if(!K||!K.a||!K.b)return null;
    const A=phxBankOf(K.a,(d||0)+1)||{},B=phxBankOf(K.b,(d||0)+1)||{},out={};
    new Set([...Object.keys(A),...Object.keys(B)]).forEach(k=>{const x=A[k]||[],y=B[k]||[],o=[];for(let i=0;i<Math.max(x.length,y.length);i++){if(i<x.length)o.push(x[i]);if(i<y.length)o.push(y[i]);}out[k]=o;});
    PHX_HB.set(v,out);return out;}catch(e){return null;}}
/* ── the facts sheet ── */
function phxNum(S,v){const a=Math.abs(+v);if(!isFinite(a))return;[a,Math.round(a),+a.toFixed(1),Math.floor(a)].forEach(z=>S.add(String(z)));
  if(a<=1){S.add(String(Math.round(a*100)));S.add(String(+(a*100).toFixed(1)));}}
function phxNums(o,S,dep,seen){if(o==null||dep>5)return;if(typeof o==='number'){phxNum(S,o);return;}
  if(typeof o==='string'){(o.match(/\d[\d,]*(?:\.\d+)?/g)||[]).forEach(t=>phxNum(S,+t.replace(/,/g,'')));return;}
  if(typeof o!=='object'||seen.has(o))return;seen.add(o);
  if(Array.isArray(o)){o.slice(0,60).forEach(z=>phxNums(z,S,dep+1,seen));return;}
  for(const k in o){if(dep===0&&(k==='calls'||k==='on'||k==='off'))continue;phxNums(o[k],S,dep+1,seen);}}
/* src: the objects the read may quote; names: the teams it may name; uni: every team in the sport, [{ab,n}] */
function phxSheet(src,names,uni){const nums=new Set(),seen=new Set();(src||[]).forEach(o=>phxNums(o,nums,0,seen));
  const ok=new Set((names||[]).filter(Boolean).map(s=>String(s).toLowerCase()));
  const bad=(uni||[]).filter(t=>t&&!ok.has(String(t.ab||'').toLowerCase())&&!ok.has(String(t.n||'').toLowerCase()));return{nums,ok,bad};}
const phxRx=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/* the checker: every number on the sheet, no team that isn't on it */
function phxCheck(s,SH){const out=[];if(!s)return{ok:false,bad:['empty']};if(/undefined|NaN|\bnull\b|\[object|\{[a-z]+\}/.test(s))return{ok:false,bad:['broken']};
  (String(s).match(/\d[\d,]*(?:\.\d+)?/g)||[]).forEach(t=>{const k=String(+t.replace(/,/g,''));if(!SH.nums.has(k))out.push(t);});
  (SH.bad||[]).forEach(t=>{const n=String(t.n||'');if(n.length>=4&&new RegExp('\\b'+phxRx(n)+'\\b').test(s))out.push(n);
    const ab=String(t.ab||'');if(ab.length>=2&&new RegExp('\\b'+phxRx(ab)+'\\b').test(s))out.push(ab);});
  return{ok:!out.length,bad:out};}
function phxFill(t,o){let miss=false;const s=String(t).replace(/\{([a-z]+)\}/gi,(m,k)=>{const v=o[k];if(v==null||v==='')miss=true;return v==null?'':String(v);});return miss?null:s.replace(/^./,c=>c.toUpperCase());}
/* the rotation: by the day (3 picks a day, so the next day starts 3 lines on), then this pick's place in the character's day */
function phxPick(list,v,beat,day,rk,o,SH,A){const n=(list||[]).length;if(!n)return null;const st=((day*3+rk+phxH(v+'|'+beat))%n+n)%n;
  for(let i=0;i<n;i++){const s=phxFill(list[(st+i)%n],o);if(!s)continue;const c=SH?phxCheck(s,SH):{ok:true};if(c.ok)return s;if(A){A.cut++;if(A.cutLast.length<20)A.cutLast.push({v,beat,s,bad:c.bad});}}return null;}
const phxRec=(w,l)=>`${w}–${l}`;
const phxWeek=t=>{t=t||{};return{w:(t.called||0)+(t.won||0)+(t.ugly||0),l:(t.beat||0)+(t.lost||0)+(t.bad||0)+(t.emb||0)};};
/* ── the composer: one read's new lines, from its facts and its Memory (pure, so Node can test it) ──
   o: {v,F,rk,day,rep (its Memory for this day or null),rivals:[{v,name,off:bool,rep}],lk (this pick's lane key),laneLab,teamName(ab),bite,uni,isHeir} */
function phxCompose(o){const{v,F}=o;const B=phxBankOf(v)||{},S=PHX_S,day=o.day,rk=o.rk||0,A=o.audit||null;const nm=o.teamName||(x=>x);
  const out={mem:null,memAt:null,rival:null,sign:null};if(!F)return out;const m=F.m==='moneyline'?'ml':F.m;
  const mk={ml:'moneylines',spread:'spreads',total:'totals'}[m]||'bets';const rep=o.rep||null;
  const src=[F,{x:F.x}],names=[F.A,F.H,F.An,F.Hn,F.Tn,F.On];
  const vals={team:F.Tn,mk};
  /* the Memory: pick-specific first (standing, team, total, lane), then the general (last week, the sting, an heir) */
  let mem=null,memAt=null;
  if(rep){const E=rep.earned||[],St=rep.standing||{},Mo=rep.moments||{};src.push(rep);
    const s=o.lk?St[o.lk]:null;
    const team=E.find(e=>e.k==='team'&&e.team===F.T&&e.m===m);
    const tot=m==='total'?E.find(e=>e.k==='tot'&&(e.team===F.A||e.team===F.H)&&e.side===F.sd):null;
    const lane=o.lk?E.find(e=>e.k==='lane'&&e.lane===o.lk):null;
    const SHt=(extra)=>phxSheet(src.concat(extra||[]),names.concat(extra&&extra.names||[]),o.uni);
    if(s&&(s.st==='benched'||s.st==='notice')){const pts=s.st==='notice'?Math.floor(s.gap*100):Math.round(s.gap*100);const x={...vals,lane:o.laneLab,pts};
      mem=phxPick(S[s.st==='benched'?'bench':'notice'],v,'std',day,rk,x,SHt([{pts}]),A);memAt='proof';}
    if(!mem&&team){const x={...vals,rec:phxRec(team.w,team.l)};mem=phxPick(team.b>0?B.own:B.weak,v,'team',day,rk,x,SHt(),A);memAt='proof';}
    if(!mem&&tot){const tn=nm(tot.team);const x={...vals,team:tn,ou:tot.side==='over'?'overs':'unders',rec:phxRec(tot.w,tot.l)};mem=phxPick(tot.b>0?S.totOwn:S.totWeak,v,'tot',day,rk,x,SHt({names:[tn,tot.team]}),A);memAt='proof';}
    if(!mem&&lane){const x={...vals,lane:o.laneLab,rec:phxRec(lane.w,lane.l)};mem=phxPick(lane.b>0?S.laneOwn:S.laneWeak,v,'lane',day,rk,x,SHt(),A);memAt='proof';}
    if(!mem&&s&&s.st==='back'){mem=phxPick(S.back,v,'back',day,rk,{...vals,lane:o.laneLab},SHt(),A);memAt='proof';}
    /* the general lines: on about one read in three, so a character doesn't say its week on every pick */
    if(!mem&&(rk+day)%3===0){const W=phxWeek(Mo.tally);const wk=phxRec(W.w,W.l);const worst=(Mo.reads||[]).find(r=>(r.k==='emb'||r.k==='bad')&&r.game!==(F.x&&F.x.game));
      const H=(rep.heirs||[])[0];const turn=Math.floor((day+rk)/3)%3;
      const tryH=()=>H?phxPick(S.heir,v,'heir',day,rk,{heir:H.name,lane:o.heirLab?o.heirLab(H.lane):null},SHt(),A):null;
      const tryS=()=>{if(!worst||worst.mg==null)return null;const g=String(worst.game||'').split('@');const ns=g.concat(g.map(nm));return phxPick(B.sting,v,'sting',day,rk,{pick:worst.pick,by:Math.abs(+worst.mg)},SHt({names:ns,by:worst.mg}),A);};
      const tryW=()=>Mo.n>=5?phxPick(W.w>=W.l?B.up:B.down,v,'week',day,rk,{wk},SHt([W]),A):null;
      const order=turn===0?[tryW,tryS,tryH]:turn===1?[tryS,tryH,tryW]:[tryH,tryW,tryS];for(const f of order){mem=f();if(mem)break;}if(mem)memAt='story';}}
  out.mem=mem;out.memAt=memAt;
  /* the rival: a character on the other side whose call is off the card; or standing alone */
  if((rk+day+phxH(v))%2===0){const R=(o.rivals||[]).filter(r=>r&&r.v!==v&&r.off);const r=R.length?R[(day+rk)%R.length]:null;
    if(r){const side=m==='total'?(F.sd==='over'?'the under':'the over'):F.On;const x={rival:r.name,side};const ex=[];
      if(rep&&r.rep){const a=phxWeek((rep.moments||{}).tally),b=phxWeek((r.rep.moments||{}).tally);if((rep.moments||{}).n>=5&&(r.rep.moments||{}).n>=5){x.wk=phxRec(a.w,a.l);x.rwk=phxRec(b.w,b.l);ex.push(a,b);}}
      out.rival=phxPick(B.rival,v,'rival',day,rk,x,phxSheet(src.concat(ex),names,o.uni),A);}
    else if(o.alone>=2)out.rival=phxPick(S.alone,v,'alone',day,rk,{n:o.alone},phxSheet(src.concat([o.alone]),names,o.uni),A);}
  /* the sign-off: on the other half of its reads */
  if((rk+day+phxH(v+'sign'))%2===1)out.sign=phxPick(B.sign,v,'sign',day,rk,{},phxSheet(src,names,o.uni),A);
  return out;}
/* ── the machine ── */
const PHX_AUDIT={reads:0,lines:0,flagged:0,flagLast:[],cut:0,cutLast:[],added:0};
function phxUni(sp){try{const R=pwrRank(sp);return(R&&R.teams||[]).map(t=>({ab:t.abbr,n:vxName(sp,t.abbr)}));}catch(e){return[];}}
const PHX_UNI=new Map();const phxUniOf=sp=>{const c=PHX_UNI.get(sp);if(c&&Date.now()-c.t<600e3)return c.u;const u=phxUni(sp);PHX_UNI.set(sp,{t:Date.now(),u});return u;};
function phxIsOff(c){try{return!(typeof isOfficial==='function'&&isOfficial(c));}catch(e){return false;}}
if(typeof window!=='undefined'&&typeof charRead==='function'&&typeof vxFacts==='function'&&!window.__PHX__){window.__PHX__=1;window.__PHX_AUDIT__=PHX_AUDIT;
  const CR=charRead;
  charRead=function(v,x,c){const R=CR(v,x,c);try{if(!R||R.__phx||window.__NO_PHRASE__)return R;R.__phx=1;const d=String(x.date||x.d||today()).slice(0,10);if(d<PHX_FROM||v==='Blend')return R;
      const F=vxFacts({...x,date:d});const uni=phxUniOf(F.sp);
      /* the audit: the older lines, checked and counted, never cut */
      const SH0=phxSheet([F,{x:F.x},{cf:R.cf}],[F.A,F.H,F.An,F.Hn,F.Tn,F.On],uni);PHX_AUDIT.reads++;
      [R.take,...(R.story||[]),...(R.proof||[]),R.worry,R.priceLine].filter(Boolean).forEach(s=>{PHX_AUDIT.lines++;const k=phxCheck(s,SH0);if(!k.ok){PHX_AUDIT.flagged++;if(PHX_AUDIT.flagLast.length<20)PHX_AUDIT.flagLast.push({v,game:F.x.game,s,bad:k.bad});}});
      let S=null;try{S=typeof memState==='function'?memState():null;}catch(e){}const live=S&&S.d===d&&S.by?S.by:null;
      const m=F.m==='moneyline'?'ml':F.m;const lk=typeof memLane==='function'?memLane({sp:F.sp,m,side:F.sd,price:x.price!=null?x.price:F.price,line:x.line}):null;
      const rivals=(F.off||[]).filter(z=>CHARS[z.voice]&&z.voice!=='Blend').map(z=>({v:z.voice,name:charName(z.voice),off:phxIsOff(z),rep:live?live[z.voice]:null}))
        .filter((r,i,a)=>a.findIndex(q=>q.v===r.v)===i);
      const alone=F.on.filter(z=>CHARS[z.voice]&&z.voice!=='Blend').length<=1?F.off.filter(z=>CHARS[z.voice]&&z.voice!=='Blend').length:0;
      const o=phxCompose({v,F,rk:vx2Rank(v,F),day:phxDay(d),rep:live?live[v]:null,rivals,alone,lk,laneLab:lk&&typeof memLaneLab==='function'?memLaneLab(lk):null,
        heirLab:typeof memLaneLab==='function'?memLaneLab:null,teamName:ab=>vxName(F.sp,ab),uni,audit:PHX_AUDIT});
      if(o.mem){if(o.memAt==='proof')R.proof=[o.mem,...(R.proof||[])].slice(0,3);else R.story=[...(R.story||[]),o.mem].slice(0,4);PHX_AUDIT.added++;}
      if(o.rival){R.proof=[...(R.proof||[]),o.rival];PHX_AUDIT.added++;}
      if(o.sign){R.sign=o.sign;PHX_AUDIT.added++;}}catch(e){}return R;};
  const RT=readText;readText=function(R,short){const t=RT(R,short);return!short&&R&&R.sign&&t?t+' '+R.sign:t;};}
if(typeof module!=='undefined'&&module.exports)module.exports={PHX_BANK,PHX_SHARED,PHX_B,PHX_S,PHX_LINT,PHX_FROM,phxLint,phxSheet,phxCheck,phxFill,phxPick,phxCompose,phxDay,phxWeek};
