/* v3.5.90 · Dec 20, Chris: "Can you double check the audit on bloodlines and make sure everything is working correctly… been a lot of ups
   and downs on the bars and I'm not sure it's completely working correctly". The replay of Dec 6–20 on his synced ledger found two faults
   in the Money bar (the rest of the swings were real results, mostly Smarts moving on big slates):
   1 · a baby's or an heir's shadow call went to the gate without its game. From Dec 12 the gate reads the market's no-vig chance off the
       game's closing line, so it found none, and no shadow call was official from Dec 12 on: the baby's official picks froze (The Closer at
       +2.94u on 50 since Dec 10) while its parents' kept counting, and the Money bar could only fall. Its picks now carry the game, and from
       Dec 13 they're seated like every character's card: the best 3 of the day by its own number, one per game.
   2 · the evolution race's Money bar was all or nothing (The Closer vs The Scout: 0% → 100% → 0% on Dec 14–16, its card 57% → 83% → 56%).
       It fades over the 2 units past the line like the womb's and the rookie year's (v3.5.55); the rule to evolve is unchanged. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
const page = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, x) => `<script>${fs.readFileSync(path.join(W, x), 'utf8')}</script>`);
const wait = ms => new Promise(r => setTimeout(r, ms));
/* two parents call 5 NBA favorites a day at -200 (no-vig about 65%, over the 62% floor), all winners, closing lines on file */
const V = [], CL = {}, days = ['2026-12-12', '2026-12-14'];
days.forEach(d => { CL[d] = {}; for (let i = 1; i <= 5; i++) { const game = `A${i}@H${i}`; CL[d]['nba|' + game] = { ml: { home: { close: -200 }, away: { close: 170 } } };
  ['Sim', 'Power'].forEach(v => V.push({ id: `nba|${game}|${d}|${v}|ml`, sp: 'nba', date: d, game, voice: v, market: 'ml', side: 'home', line: null, price: -200, pick: `H${i} ML`, cf: 0.66 + i / 100, graded: true, hit: true, push: false }));
  ['Sim', 'Power'].forEach(v => V.push({ id: `nba|${game}|${d}|${v}|ml|a`, sp: 'nba', date: d, game, voice: v, market: 'ml', side: 'away', line: null, price: 170, pick: `A${i} ML`, cf: 0.3, graded: true, hit: false, push: false, sideOnly: 1 })); } });
const now = Date.parse('2026-12-15T18:00:00Z');
(async () => { try {
  const w = new JSDOM(page('nhl.html'), { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nhl.html', pretendToBeVisual: true, beforeParse(w) {
    const RD = w.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } } w.Date = FD;
    w.__NO_GRADELOOP__ = true; w.__NO_REOPEN__ = true; w.__NO_BACKFILL__ = true; w.__NO_SYNC_LOOP__ = true;
    w.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); w.scrollTo = () => { }; w.alert = () => { }; w.confirm = () => true;
    w.localStorage.setItem('d4.setupDone', '1'); w.localStorage.setItem('d4.voices', JSON.stringify(V.filter(x => !x.sideOnly))); w.localStorage.setItem('d4.closes', JSON.stringify(CL)); } }).window;
  await wait(2500); const E = s => w.eval(s);
  const R = JSON.parse(E(`(()=>{const V=roGet(VOICES_KEY,[]);const IX=wbIndex(true);const rec={lanes:{},P:{b:0.5,T:1},craft:'All-rounder',vacc:[]};
    const r1=wbEval({a:'Sim',b:'Power',domA:[],domB:[]},{since:'2026-12-12',recipe:rec},IX,'2026-12-13',1,'2026-12-13',{});
    const r2=wbEval({a:'Sim',b:'Power',domA:[],domB:[]},{since:'2026-12-14',recipe:rec},IX,'2026-12-15',1,null,{});
    const offA0=V.filter(x=>x.voice==='Sim'&&x.date>='2026-12-14').filter(x=>isOfficial(x)).length;const q=wbOffOk({voice:'',sp:'nba',game:'A1@H1',market:'ml',side:'home',price:-200,line:null,date:'2026-12-14',cf:0.7}),q0=wbOffOk({voice:'',sp:'nba',market:'ml',side:'home',price:-200,line:null,date:'2026-12-14',cf:0.7});
    return JSON.stringify({r1:{off:r1.off,me:r1.me},r2:{off:r2.off,me:r2.me,offA:r2.offA},q,q0,offA0});})()`));
  T('the gate reads a shadow call\'s market chance off its game\'s closing line (and finds none without the game)', R.q === true && R.q0 === false, JSON.stringify(R));
  T('Dec 12, before the cap: every shadow call that cleared the gate is official (5 of 5, +2.5u)', R.r1.off.n === 5 && Math.abs(R.r1.off.u - 2.5) < 1e-9, JSON.stringify(R.r1));
  T('Dec 14, under the cap: its best 3 of the day, one per game (3 of 5 calls, +1.5u)', R.r2.off.n === 3 && R.r2.off.w === 3 && Math.abs(R.r2.off.u - 1.5) < 1e-9 && R.r2.me.n === 5, JSON.stringify(R.r2));
  T('its parents\' official picks are read the same way as before (their own card, the desk\'s isOfficial)', R.r2.offA.n === R.offA0, JSON.stringify(R.r2.offA));
  /* the source: the call carries its game, and the seats are chosen once the day is over */
  const src = fs.readFileSync(path.join(W, 'desk-womb.js'), 'utf8');
  T('the shadow call passes its game to the gate', /wbOffOk\(\{voice:'',sp:g\.sp,game:g\.game,market:g\.m/.test(src));
  T('min/desk-womb.js is built from the source with both fixes', (m => /game:\w+\.game,market:/.test(m) && /mGap:Math\.max\(0,-\w+\.du\)\+\.02/.test(m))(fs.readFileSync(path.join(W, 'min/desk-womb.js'), 'utf8')));
  /* 2 · the evolution card's Money bar fades; it's full only once its picks made more money than the parent's */
  const money = du => { const h = E(`(()=>{const K={key:'H_T',st:'grad',a:'Sim',b:'Power',name:'Test Heir',crest:{g:'⭐',t:'⚓'},color:'#a78bfa',born:'2026-11-20',liveFrom:'2026-11-21',since:'2026-11-20',gradAt:'2026-12-14',title:'x',arch:'Steady Grinder',fam:{}};
      WOMB_MEMO={d:today(),ts:Date.now(),emb:{},kid:{},evo:{H_T:{Sim:{p:'Sim',side:'A',from:'2026-11-21',start:'2026-11-21',days:25,n:900,z:1.2,du:${du},off:3,offP:+(3-(${du})).toFixed(2),resp:true,lvl:1,ok:false,need:[]}}}};
      return wbKidCard(K,{kids:[K],litters:[]},true);})()`); const m = /💰 Money<\/span><b[^>]*>(\d+)%/.exec(h); const r = /<div class="rd"[^>]*>(\d+)%/.exec(h); return [m ? +m[1] : null, r ? +r[1] : null]; };
  const a = money(-0.38), b = money(-2.5), c = money(0.4), z = money(0);
  T('evolution Money: 0.38u behind reads 80%, not 0% (its card 80%, not 60%)', a[0] === 80 && a[1] === 80, JSON.stringify(a));
  T('evolution Money: 2.5u behind reads 0%', b[0] === 0, JSON.stringify(b));
  T('evolution Money: ahead reads 100%; dead even (not yet more money) reads 99%', c[0] === 100 && z[0] === 99, JSON.stringify([c, z]));
  w.close();
} catch (e) { T('no crash', false, e.stack); }
  console.log(out.join('\n')); const p = out.filter(x => x.startsWith('PASS')).length; console.log(`${p}/${out.length} passed`); process.exit(p === out.length ? 0 : 1); })();
