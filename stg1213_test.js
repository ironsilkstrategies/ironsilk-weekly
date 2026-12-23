/* machine v3.5.77 · STRATEGY RESEARCH, STAGE 1 (desk-clv.js), shadow only. Dec 13, Chris: "I want that executed now".
   Beat-the-close scoreboard, a price-anchored calibrated chance, lanes shrunk to their own prices, and the test log. Synthetic fixtures. */
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const W = '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
const SRC = fs.readFileSync(path.join(W, 'desk-clv.js'), 'utf8');
const mem = {};
const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, window: { __NO_GATE__: 1 }, today: () => '2026-12-14',
  mkNorm: m => m === 'moneyline' ? 'ml' : m, specKeys: (sp, m, sd, price) => ({ type: `${sp}|${m}|${m === 'total' ? sd : (+price < 0 ? 'fav' : 'dog')}` }),
  get: (k, d) => k in mem ? JSON.parse(mem[k]) : d, set: (k, v) => { mem[k] = JSON.stringify(v); }, CHARS: { Sim: {}, Scout: {}, Judge: {}, Kid: { kid: 1 } } };
vm.createContext(ctx); vm.runInContext(SRC, ctx);
/* a seeded random so the fixtures are the same every run */
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const day = i => { const t = new Date('2026-11-07T12:00:00Z'); t.setUTCDate(t.getUTCDate() + i); return t.toISOString().slice(0, 10); };
function mkCalls(voice, n, opt) { const V = []; for (let i = 0; i < n; i++) { const nv = .35 + rnd() * .3; const lean = opt.lean(nv); const truth = opt.truth(nv, lean);
    const hit = rnd() < truth; const price = nv >= .5 ? -Math.round(100 * nv / (1 - nv) * 1.024) : Math.round(100 * (1 - nv) / nv / 1.024);
    V.push({ voice, sp: opt.sp || 'nba', date: day(i % 36), game: 'G' + i + '@H' + i, market: opt.m || 'total', side: opt.side || 'over', line: 220.5, price, mq: +nv.toFixed(4), cf: +lean.toFixed(4),
      hit, graded: true, units: hit ? (price > 0 ? price / 100 : 100 / -price) : -1, clv: opt.clv ? opt.clv(i) : null }); } return V; }
const o = { d: '2026-12-14', isChar: v => !!ctx.CHARS[v] && !ctx.CHARS[v].kid, isOff: x => x.off === 1, badgeOf: () => null };
/* 1 · the calibrated chance */
{ const V = mkCalls('Sim', 900, { lean: nv => Math.min(.95, nv + .12), truth: nv => nv });             // a lean with nothing behind it
  V.push(...mkCalls('Scout', 900, { lean: nv => nv + (rnd() - .5) * .3, truth: (nv, l) => nv + (l - nv) * .8 })); // a lean the results back
  const S = ctx.stgBuild(V, o, null);
  T('a lean the results don\'t back keeps about none of it', Math.abs(S.chars.Sim.fit.b) < .25, JSON.stringify(S.chars.Sim.fit));
  T('a lean the results back keeps most of it', S.chars.Scout.fit.b > .5, JSON.stringify(S.chars.Scout.fit));
  T('the check on the 7 days the fit never saw: calibrated is no worse than the price', S.check.n > 0 && S.check.cal <= S.check.price + .002, JSON.stringify(S.check));
  T('the plain own confidence scores worse than the price when its lean is empty', S.check.own > S.check.price, JSON.stringify(S.check));
  const few = ctx.stgFit(V.slice(0, 12).map(ctx.stgRow).filter(Boolean), ctx.STG_RIDGE !== undefined ? 30 : 30);
  T('a dozen calls barely move the forecast off the price (pull worth 30 calls)', Math.abs(few.a) < .5 && Math.abs(few.b) < .5, JSON.stringify(few));
  T('a character with too few calls gets no fit of its own and the calibrated chance falls back on the pooled fit',
    ctx.stgCal({ voice: 'Judge', price: -110, mq: .5, cf: .7 }, S) !== null && !S.chars.Judge);
  T('with no read at all the calibrated chance is the price', ctx.stgCal({ voice: 'Judge', price: -110, mq: .5, cf: .7 }, { chars: {}, pool: null }) === .5);
  T('the words for a backwards lean, an empty one and a kept one', ctx.stgKeepTxt(-20).includes('backwards') && ctx.stgKeepTxt(2).includes('nothing') && ctx.stgKeepTxt(60).includes('keeps 60%'));
}
/* 2 · beat the close */
{ const V = mkCalls('Sim', 200, { lean: nv => nv, truth: nv => nv, clv: i => i % 10 < 6 ? .5 : -.5 });
  V.push(...mkCalls('Scout', 200, { lean: nv => nv, truth: nv => nv, clv: i => i % 2 ? .5 : -.5 }));
  V.push(...mkCalls('Judge', 40, { lean: nv => nv, truth: nv => nv, clv: () => .5 }));
  V.push(...mkCalls('Kid', 40, { lean: nv => nv, truth: nv => nv, clv: () => .5 }));
  const S = ctx.stgBuild(V, o, null);
  T('60% beating the close over 200 calls earns the shadow mark', S.chars.Sim.mark === 'beats' && S.chars.Sim.beat === .6, JSON.stringify(S.chars.Sim).slice(0, 200));
  T('50% over 200 calls does not', S.chars.Scout.mark === 'not yet');
  T('100% over 40 calls is still thin (needs 150)', S.chars.Judge.mark === 'thin');
  T('a kid is not a character here', !S.chars.Kid);
  T('lanes with 40+ calls carry their own beat-the-close rate', (S.chars.Sim.lanes || []).length === 1 && S.chars.Sim.lanes[0].k === 'nba|total|over');
  const S2 = ctx.stgBuild(V.map(x => Object.assign({}, x, { date: '2026-12-14' })), o, null);
  T('today\'s calls (ungraded day) are never counted', S2.graded === 0);
}
/* 3 · lanes shrunk to their own prices */
{ const V = []; for (let i = 0; i < 10; i++) V.push({ voice: 'Sim', sp: 'nhl', date: day(i), game: 'F' + i, market: 'ml', side: 'home', price: -400, hit: true, units: .25, mq: .78, cf: .8 });
  for (let i = 0; i < 10; i++) V.push({ voice: 'Sim', sp: 'nba', date: day(i), game: 'D' + i, market: 'ml', side: 'away', price: 150, hit: i < 7, units: i < 7 ? 1.5 : -1, mq: .39, cf: .4 });
  const L = ctx.stgBuild(V, o, null).chars.Sim.shrunk; const fav = L.find(x => x.k === 'nhl|ml|fav'), dog = L.find(x => x.k === 'nba|ml|dog');
  T('a 10-0 run of -400 favorites is shrunk toward the 80% those prices need', fav && fav.need === .8 && fav.edge === 5, JSON.stringify(fav));
  T('a 7-3 run of +150 dogs ranks above it (more won over what its prices needed)', dog && dog.edge > fav.edge && L[0].k === 'nba|ml|dog', JSON.stringify(L));
}
/* 4 · the forward record: each day's fit is frozen on its first read and graded the next day */
{ ctx.window.__STG_FROM__ = '2026-12-13';
  const V = mkCalls('Sim', 400, { lean: nv => nv + .1, truth: nv => nv });
  const S13 = ctx.stgBuild(V, Object.assign({}, o, { d: '2026-12-13' }), null);
  T('the first read of a day freezes that day\'s fits', S13.frozen['2026-12-13'] && S13.frozen['2026-12-13'].Sim && S13.fwd.n === 0);
  const again = ctx.stgBuild(V, Object.assign({}, o, { d: '2026-12-13' }), Object.assign({}, S13, { frozen: { '2026-12-13': { Sim: [9, 9], '*': [9, 9] } } }));
  T('a later read the same day keeps the frozen fit', again.frozen['2026-12-13'].Sim[0] === 9);
  const g = [{ voice: 'Sim', sp: 'nba', date: '2026-12-13', game: 'X@Y', market: 'total', side: 'over', price: -110, mq: .5, cf: .6, hit: true, units: .91 }];
  const S14 = ctx.stgBuild(V.concat(g), o, S13);
  T('the next day grades it against the price', S14.fwd.n === 1 && S14.fwd.price === .25 && S14.fwd.cal != null, JSON.stringify(S14.fwd));
  T('before Dec 13 nothing is frozen', Object.keys(ctx.stgBuild(V, Object.assign({}, o, { d: '2026-12-12' }), null).frozen).length === 0);
  delete ctx.window.__STG_FROM__;
}
/* 5 · the test log */
{ const n0 = ctx.trialAll().length;
  T('the log starts with the tests already run (start-time split, Unanimous tag, blends, beat the close…)', n0 >= 8 && ctx.trialAll().some(t => /Unanimous/.test(t.name)));
  ctx.trialLog('NFL wind over 15 mph unders', 212, '54.2%, +3.1u', null);
  T('a new test is added once, and a rerun replaces it', ctx.trialAll().length === n0 + 1 && (ctx.trialLog('NFL wind over 15 mph unders', 230, '53%', false), ctx.trialAll().length === n0 + 1));
}
/* 6 · shadow only: nothing here touches a pick, a seat, a badge or a record */
{ const writes = ['pickConf', 'capRank', 'best3Pool', 'isOfficial', 'confOf', 'coachOk', 'sigTable', 'sigBadge', 'snpSelect', 'deskFreezeAll', 'VOICES_KEY'];
  T('it never reassigns a picking function or the ledger', writes.every(w => !new RegExp('(^|[^.\\w])' + w + '\\s*=[^=]').test(SRC)), writes.filter(w => new RegExp('(^|[^.\\w])' + w + '\\s*=[^=]').test(SRC)).join());
  T('the only things it writes are its own two keys', [...SRC.matchAll(/\bset\(([A-Z_]+)/g)].every(m => ['STG_KEY', 'STG_LOG_KEY'].includes(m[1])) && /STG_KEY='d4\.clvb'/.test(SRC));
  T('it only adds to the Command Deck panel', /engineRoomHtml=function\(\)\{let h='';try\{h=stgHtml\(\);\}catch\(e\)\{\}return ER4\(\)\+h;\}/.test(SRC));
}
/* 7 · no name clashes with any other script on the page, and the build is wired */
{ const pages = ['nfl.html', 'nba.html', 'nhl.html', 'mlb.html', 'cfb.html', 'ncaab.html']; const bj = JSON.parse(fs.readFileSync(path.join(W, 'build.json'), 'utf8'));
  const mine = new Set([...SRC.matchAll(/^(?:let|function|async function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]));
  SRC.replace(/^const ([^;]+);/gm, (m, g) => { g.split(/,(?![^(]*\))/).forEach(p => { const k = p.trim().split('=')[0].trim(); if (/^[A-Za-z_$][\w$]*$/.test(k)) mine.add(k); }); });
  const others = [...new Set(pages.flatMap(p => [...fs.readFileSync(path.join(W, p), 'utf8').matchAll(/src="min\/([a-z0-9-]+\.js)/g)].map(m => m[1])))].filter(f => f !== 'desk-clv.js');
  const clash = []; others.forEach(f => { const s = fs.readFileSync(path.join(W, f), 'utf8'); mine.forEach(n => { if (new RegExp('(?:^|[;\\s])(?:const|let|var|function)\\s+' + n + '\\b').test(s) || new RegExp('(?:^|[,;{}\\s])' + n + '\\s*=[^=>]').test(s)) clash.push(n + ' in ' + f); }); });
  T('none of its ' + mine.size + ' names is already taken on the page', clash.length === 0, clash.join(', '));
  T('every sport page loads it right after the Sniper module, at this build', pages.every(p => fs.readFileSync(path.join(W, p), 'utf8').includes(`<script src="min/desk-snp.js?v=${bj.build}"></script>\n<script src="min/desk-clv.js?v=${bj.build}"></script>`)));
  const min = fs.readFileSync(path.join(W, 'min/desk-clv.js'), 'utf8');
  T('the minified copy is current', min.includes('d4.clvb') && min.includes('stgHtml') && min.includes('beats the close') && min.length < SRC.length);
  T('build 20261213e or later, machine 3.5.77 or later', bj.build >= '20261213e' && ((a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return true;})(bj.ver,'3.5.77') && /STG_VER='3\.5\.77'/.test(SRC), JSON.stringify(bj));
}
console.log(out.join('\n')); const f = out.filter(l => l.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
