/* v3.5.101b · Dec 24, Chris: "the outside picks from other platforms not showing up or not being pulled consistently… I'd like to be able
   to proof check the platforms". The robot's wire (oracle.json) now keeps a source's last read of a game through a run where that source
   answered nothing (held, at most 6 hours), the grading memory keeps every source's last read, and oracle.json carries `wire`: each
   source's page, games this run per sport, held games, last good pull, misses in a row and its last 24 pulls. Saved responses, no network. */
let pass=0,fail=0;const T=(n,c,x)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':'  — '+String(x||'').slice(0,500)));};
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const W=__dirname;
/* the Nov 8 fixtures of feedsoracle1108_test.js: two NFL games, ESPN, Kalshi, Polymarket, the public */
const src=fs.readFileSync(path.join(W,'feedsoracle1108_test.js'),'utf8');const head=src.slice(src.indexOf('const NOW='),src.indexOf('const dir='));
const {fx1,NOW}=new Function(head+';return{fx1,NOW};')();
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'wire-'));
const run=(fx,now)=>{fs.writeFileSync(dir+'.fx.json',JSON.stringify(fx));execFileSync('node',[path.join(W,'feeds/build.mjs'),dir],{env:{...process.env,FEEDS_FIXTURES:dir+'.fx.json',FEEDS_ORACLE:'1',FEEDS_NOW:String(now)}});
  return JSON.parse(fs.readFileSync(path.join(dir,'oracle.json'),'utf8'));};
const KX=Object.keys(fx1).find(u=>u.includes('kalshi.com')&&u.includes('KXNFLGAME'));const K1='nfl|CLE@NO|2026-11-08';
const O1=run(fx1,NOW);
T('run 1: Kalshi reads CLE@NO', O1.g[K1]&&O1.g[K1].s.kalshi&&O1.g[K1].s.kalshi.wp>0.6, JSON.stringify(O1.g[K1]));
const w1=O1.wire&&O1.wire.src;
T('the wire lists every source the robot reads, the Prediction Tracker too', w1&&['espn','kalshi','poly','dr','os','pw','cbs','covers','public','pt'].every(k=>w1[k]), Object.keys(w1||{}));
T('each source names the page it reads, so it can be opened and checked', w1&&w1.os.page.nfl==='https://www.oddsshark.com/nfl/computer-picks'&&w1.dr.page.nfl.startsWith('https://www.dratings.com/predictor/')&&w1.kalshi.page.all==='https://kalshi.com/sports'&&w1.pt.page.nfl.endsWith('nflpredictions.csv'), JSON.stringify(w1&&w1.os));
T('run 1: Kalshi brought 2 NFL games this run, none held, a last good pull and one pull in its history', w1.kalshi.games.nfl===2&&!w1.kalshi.held.nfl&&w1.kalshi.last&&w1.kalshi.hist.length===1&&w1.kalshi.hist[0][1]===2, JSON.stringify(w1.kalshi));
/* run 2, an hour later: Kalshi answers nothing */
const fx2={...fx1,[KX]:{markets:[]}};const O2=run(fx2,NOW+36e5);const w2=O2.wire.src;
T('run 2: Kalshi answered nothing, so CLE@NO keeps its last Kalshi read (no gap for the hour)', O2.g[K1].s.kalshi&&O2.g[K1].s.kalshi.wp===O1.g[K1].s.kalshi.wp, JSON.stringify(O2.g[K1].s));
T('run 2: the wire says those games are held, not pulled, and counts the miss', w2.kalshi.n===0&&w2.kalshi.held.nfl===2&&!w2.kalshi.games.nfl&&w2.kalshi.miss===1&&w2.kalshi.hist.length===2&&w2.kalshi.hist[1][1]===0, JSON.stringify(w2.kalshi));
T('run 2: ESPN, which did answer, shows its games as pulled this run', w2.espn.games.nfl>=1&&!w2.espn.held.nfl, JSON.stringify(w2.espn));
const C2=JSON.parse(fs.readFileSync(path.join(dir,'oraclecache.json'),'utf8'));
T('the grading memory keeps Kalshi\'s last read of CLE@NO, with when it was read', C2.p[K1]&&C2.p[K1].s.kalshi&&C2.p[K1].at&&C2.p[K1].at.kalshi===NOW, JSON.stringify(C2.p[K1]));
/* run 3, seven hours after Kalshi's last read: too old to hold */
const O3=run(fx2,NOW+7*36e5);
T('run 3: a read older than 6 hours is not held', !O3.g[K1].s.kalshi&&!O3.wire.src.kalshi.held.nfl, JSON.stringify(O3.g[K1].s));
T('run 3: Kalshi shows 2 misses in a row and its last good pull is still run 1', O3.wire.src.kalshi.miss===2&&O3.wire.src.kalshi.last===new Date(NOW).toISOString(), JSON.stringify(O3.wire.src.kalshi));
T('…but the grading memory still has it for the final', JSON.parse(fs.readFileSync(path.join(dir,'oraclecache.json'),'utf8')).p[K1].s.kalshi);
T('the pull history keeps at most 24 pulls', (()=>{let O;for(let i=0;i<26;i++)O=run(fx1,NOW+(8+i)*36e5);return O.wire.src.espn.hist.length===24;})());
T('the wire carries no pick of the Desk\'s own', !/"official"|"pick":"/.test(fs.readFileSync(path.join(dir,'oracle.json'),'utf8')));
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
