/* v3.5.113 · Dec 25, Chris: "Characters have been born yet they aren't currently listed in courtship … can we enable that". The courtship
   board shows every born character: a graduate courts like anyone, a rookie is matched but can't pair until it graduates, nobody pairs
   with its own family, and the board's "first in line" is the pair the womb really conceives next. WB_HEIR_SLOT (1: Chris, "Board and
   fourth slot") keeps a womb slot for a pair with a born character in it. With it at 0, who can pair is exactly as it was. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
const page = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, x) => `<script>${fs.readFileSync(path.join(W, x), 'utf8')}</script>`);
const wait = ms => new Promise(r => setTimeout(r, ms));
function boot(file, store, now, fetcher) { return new JSDOM(page(file), { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/' + file, pretendToBeVisual: true, beforeParse(w){w.__CAP_FROM__=w.__CAP_FROM__||"2099-12-31";/* v3.5.73 · a card written before the three-a-day cap; runs under the rule it was written for */ 
  w.__NOW = now; const RD = w.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [w.__NOW])); } static now() { return w.__NOW; } } w.Date = FD;
  w.__NO_GRADELOOP__ = true; w.__NO_REOPEN__ = true; w.__NO_BACKFILL__ = true; w.__NO_SYNC_LOOP__ = true;
  w.fetch = fetcher || (() => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') })); w.scrollTo = () => { }; w.alert = () => { }; w.confirm = () => true;
  w.localStorage.setItem('d4.setupDone', '1'); Object.entries(store).forEach(([k, v]) => w.localStorage.setItem(k, JSON.stringify(v))); } }).window; }
/* ── the synthetic world (womb1122's, run to Dec 30) ── */
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dayAt = (d0, i) => new Date(Date.parse(d0 + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
const OTH = { home: 'away', away: 'home', over: 'under', under: 'over' };
function world(seed, { from = '2026-10-20', to = '2026-12-30', per = 12 } = {}) {
  const R = rng(seed); const V = [];
  for (let i = 0; ; i++) { const d = dayAt(from, i); if (d > to) break;
    for (let k = 0; k < per; k++) {
      const game = `A${i}x${k}@H${i}x${k}`; const t = 0.1 + 0.8 * R(), s = 0.1 + 0.8 * R(); const homeWin = R() < t, over = R() < s;
      const mlFav = t >= 0.5 ? 'home' : 'away', mm = Math.max(t, 1 - t), toFav = s >= 0.5 ? 'over' : 'under', ms = Math.max(s, 1 - s);
      const add = (v, m, side, cf) => { const price = m === 'ml' ? (side === 'home' ? -110 : 100) : -110; const hit = m === 'ml' ? (side === 'home') === homeWin : (side === 'over') === over;
        V.push({ id: `nhl|${game}|${d}|${v}|${m}`, sp: 'nhl', date: d, game, voice: v, market: m, side, line: m === 'total' ? 5.5 : null, price,
          pick: m === 'ml' ? `${side === 'home' ? 'H' : 'A'}${i}x${k} ML` : `${side === 'over' ? 'Over' : 'Under'} 5.5`, cf: +cf.toFixed(3), lk: Date.parse(d + 'T15:00:00Z'),
          graded: true, hit, push: false, units: hit ? (price < 0 ? 100 / -price : price / 100) : -1, f: [] }); };
      const sharp = m => Math.min(0.97, 0.5 + 1.3 * (m - 0.5));
      add('Sim', 'ml', mlFav, sharp(mm)); add('Sim', 'total', R() < 0.72 ? OTH[toFav] : toFav, 0.5);
      add('Judge', 'total', toFav, sharp(ms)); add('Judge', 'ml', R() < 0.72 ? OTH[mlFav] : mlFav, 0.5);
      add('Coach', 'ml', R() < 0.8 ? mlFav : OTH[mlFav], 0.6); add('Coach', 'total', R() < 0.5 ? 'over' : 'under', 0.5);
      add('Trends', 'total', R() < 0.8 ? toFav : OTH[toFav], 0.6); add('Trends', 'ml', R() < 0.5 ? 'home' : 'away', 0.5);
    } }
  return V; }
const WORLD = world(13);
const snap = D => WORLD.filter(x => x.date <= D).map(x => x.date === D ? { ...x, graded: false, hit: null, units: null } : x);
const at = D => Date.parse(D + 'T18:00:00Z');
const KEY = 'H_L1e1';
function harness(w) { const E = s => w.eval(s), J = s => JSON.parse(w.eval(`JSON.stringify(${s})`));
  const go = D => { w.__NOW = at(D); w.__VJ = JSON.stringify(snap(D)); E('set(VOICES_KEY,JSON.parse(window.__VJ));WB_IX=null;WOMB_MEMO=null;'); };
  return { E, J, go, kid: () => J(`(wombAll().kids||[]).find(K=>K.key==='${KEY}')||null`) }; }


const GR = 'H_GR1', RK = 'H_RK1', RT = 'H_RT1';
const kidOf = (key, name, a, b, st, o) => ({ key, id: key.slice(2), litter: 'LX', a, b, arch: 'Steady All-rounder', temper: 'Steady', craft: 'All-rounder', name, chip: name, title: 'The Steady Hand', color: '#22d3ee', crest: { g: '⚙️', t: '⚓' }, creed: 'x', pub: { bio: 'x', origin: 'x' }, gen: 2,
  born: '2026-11-10', liveFrom: '2026-11-11', since: '2026-10-28', recipe: { P: { b: 0.45, T: 1, contrast: 1 }, lanes: {}, vacc: [], fade: [], hot: [], mut: 'none' }, domA: [], domB: [], n: 1, st, womb: { days: 12 }, cal: [], ...o });
const D0 = '2026-12-05';
/* the graduate and the rookie call what the Simulator (moneylines) and the Judge (totals) call, on their own chance */
const heir = (key, from) => WORLD.filter(x => x.date >= from && ((x.voice === 'Sim' && x.market === 'ml') || (x.voice === 'Judge' && x.market === 'total')))
  .map(x => ({ ...x, id: x.id.replace(/\|(Sim|Judge)\|/, `|${key}|`), voice: key, cf: +Math.min(0.9, 0.5 + (x.cf - 0.5) / 1.3).toFixed(3), kp: +Math.min(0.9, 0.5 + (x.cf - 0.5) / 1.3).toFixed(3) }));
const cut = (V, D) => V.filter(x => x.date <= D).map(x => x.date === D ? { ...x, graded: false, hit: null, units: null } : x);
const LED = D => cut(WORLD.concat(heir(GR, '2026-11-10'), heir(RK, '2026-11-25')), D);
/* the founders' two families hold two slots; `third` fills the last one */
const lit = (id, a, b) => ({ id, v: 3, st: 'live', a, b, conceived: '2026-12-04', arch: { temper: 'Steady', craft: 'All-rounder', label: 'Steady All-rounder', why: 'x' }, court: { score: 1, gain: 1, lift: 0, split: 0, ag: 1, sp: 1, right: a }, dna: {}, domA: [], domB: [], mix: 1,
  embryos: [{ id: id + 'e1', st: 'womb', conceived: '2026-12-04', since: '2026-12-05', arch: 'Steady All-rounder', n: 1, recipe: { P: { b: 0.45, T: 1, contrast: 1 }, lanes: {}, vacc: [], fade: [], hot: [], mut: 'none', temper: 'Steady', craft: 'All-rounder' } }] });
const womb = o => ({ v: 1, tried: 9, firstDone: 1, lastConceived: '2026-12-04', litters: [], kids: [kidOf(GR, 'The Grad', 'Sim', 'Judge', 'grad', { gradAt: '2026-12-01' }), kidOf(RK, 'The Rook', 'Sim', 'Judge', 'rookie', { born: '2026-11-25', liveFrom: '2026-11-26' })], ...o });
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
(async () => { try {
  const w = boot('nhl.html', { 'd4.voices': LED(D0), 'd4.womb': womb() }, at(D0)); await wait(1500); const E = s => w.eval(s), J = s => JSON.parse(w.eval(`JSON.stringify(${s})`));
  const put = (W, D, slot) => { if (D) { w.__NOW = at(D); w.__VJ = JSON.stringify(LED(D)); E('set(VOICES_KEY,JSON.parse(window.__VJ))'); } w.__HEIR_SLOT__ = slot || 0; w.__WJ = JSON.stringify(W); E('set(WOMB_KEY,JSON.parse(window.__WJ));WB_IX=null;WB_BOARD=null;WOMB_MEMO=null;wbRegisterKids();'); };
  const has = (P, v) => P.a === v || P.b === v, live = () => J(`wombAll().litters.filter(L=>L.st==='live').map(L=>[L.a,L.b])`);
  put(womb());
  /* ── who's on it ── */
  const B = J(`wbBoard().P.map(P=>({a:P.a,b:P.b,busy:P.busy,wait:P.wait}))`), C0 = J(`wbCourt(dayShift(today(),1),wbIndex()).P.map(P=>({a:P.a,b:P.b,wait:P.wait}))`);
  T('every living born character is matched on the board: the graduate and the rookie', B.some(P => has(P, GR)) && B.some(P => has(P, RK)), JSON.stringify(B));
  T('…the rookie is marked: it can\'t pair until it graduates; the graduate isn\'t', B.filter(P => has(P, RK)).every(P => P.wait.includes(RK)) && B.filter(P => has(P, GR) && !has(P, RK)).every(P => !P.wait.length));
  T('…never with its own family (its parents, or its brother)', !B.some(P => (has(P, GR) || has(P, RK)) && (has(P, 'Sim') || has(P, 'Judge'))) && !B.some(P => has(P, GR) && has(P, RK)));
  T('the womb\'s own list still has no rookie in it, and every pair it had is on the board in the same order', !C0.some(P => has(P, RK)) && !J('wbEligible()').includes(RK) && JSON.stringify(C0.map(P => P.a + P.b)) === JSON.stringify(B.filter(P => !P.wait.length).map(P => P.a + P.b)), JSON.stringify(C0));
  /* ── the card ── */
  const html0 = E('wbBoardHtml(wombAll())'), t0 = text(html0);
  T('the card opens with the pairs free to go and says who is first in line', /💘 Free to pair/.test(t0) && /first in line/.test(t0), t0.slice(0, 500));
  T('…each born character has its line: graduated, and the rookie with its day, its best match and its graduation day', /The Grad · 🎓 graduated Best match free today/.test(t0) && /The Rook · 🍼 rookie, day 11 Best match: .*It can pair once it graduates \(Dec 15 at the earliest\)/.test(t0), t0);
  T('…the parents of a rookie aren\'t offered as a free pair (they\'re raising it)', !J(`wbBoard().P.some(P=>P.free&&wbPairKey(P.a,P.b)==='Judge×Sim')`) && (!B.some(P => has(P, 'Sim') && has(P, 'Judge')) || /raising a rookie/.test(t0)));
  /* ── first in line = the next family ── */
  const next = J(`(()=>{const P=wbBoard().P.find(P=>P.free);return[P.a,P.b];})()`); E('wombRun(true)');
  T('the first in line is the pair the womb conceives', JSON.stringify(live()[0]) === JSON.stringify(next), JSON.stringify([next, live()]));
  /* ── a full womb ── */
  const full = womb({ litters: [lit('L1', 'Pred', 'Dog'), lit('L2', 'Covers', 'Consensus'), lit('L3', 'Power', 'Scout')] });
  put(full); const tF = text(E('wbBoardHtml(wombAll())')); E('wombRun(true)');
  T('with the womb full nobody new pairs, and the board says so', live().length === 3 && /The womb is full \(3 of 3\): the first in line pairs when a spot opens/.test(tF), tF.slice(0, 420));
  /* ── the heirs' slot ── */
  T('one slot is kept for the heirs (and with none, the womb is full at three)', E('WB_HEIR_SLOT') === 1 && J('wbSlots(wombAll())').heir === false);
  E('delete window.__HEIR_SLOT__');T('…on by itself: with three founder families expecting, a born character can still pair', J('wbSlots(wombAll())').heir === true && J('wbSlots(wombAll())').any === false && J('wbSlots(wombAll())').max === 4);
  put(full, null, 1); const p1 = J(`(()=>{wbBoardHtml(wombAll());const S=wbSlots(wombAll()),P=wbBoard().P.find(P=>P.free&&S.fits(P.a,P.b));return P?[P.a,P.b]:null;})()`); E('wombRun(true)'); const L4 = live();
  T('a fourth family, with a born character in it, the board\'s first in line; the three others untouched', L4.length === 4 && L4[3].includes(GR) && !L4[3].includes(RK) && JSON.stringify(L4[3]) === JSON.stringify(p1) && JSON.stringify(L4.slice(0, 3)) === JSON.stringify(full.litters.map(L => [L.a, L.b])), JSON.stringify([p1, L4]));
  put(J('wombAll()'), '2026-12-06', 1); E('wombRun(true)'); T('…one born-character family at a time: no fifth the next day', live().length === 4, JSON.stringify(live()));
  put({ ...full, kids: [] }, D0, 1); E('wombRun(true)'); T('…and founders never take it', live().length === 3, JSON.stringify(live()));
  put(womb({ litters: [lit('L1', 'Pred', 'Dog'), lit('L2', 'Covers', 'Consensus'), { ...lit('L3', 'Coach', GR) }] }), D0, 1);
  T('…a born character\'s family sits in its own slot, so the founders keep all three of theirs', J('wbSlots(wombAll())').any === true && J('wbSlots(wombAll())').heir === false);
  /* ── a graduation shows at once; a retired heir leaves ── */
  put(womb()); E('wbBoard()'); E(`(()=>{const W=wombAll();W.kids[1].st='grad';W.kids[1].gradAt=today();set(WOMB_KEY,W);})()`);
  T('a rookie that graduates is free to pair on the same ledger (the board isn\'t kept from before)', J(`wbBoard().P.some(P=>(P.a==='${RK}'||P.b==='${RK}')&&!P.wait.length)`));
  E(`(()=>{const W=wombAll();W.kids[1].st='retired';set(WOMB_KEY,W);})()`);
  T('a retired heir is off the board', !J(`wbBoard().P.some(P=>P.a==='${RK}'||P.b==='${RK}')`) && !/The Rook/.test(text(E('wbBoardHtml(wombAll())'))));
  /* ── a graduate with a thin record says what it's short of ── */
  put(womb({ kids: [kidOf(RT, 'The New', 'Coach', 'Sim', 'grad', { gradAt: '2026-12-01' })] })); const tN = text(E('wbBoardHtml(wombAll())'));
  T('a born character with no record yet still has its line (and breaks nothing)', /The New · 🎓 graduated/.test(tN), tN.slice(0, 600));
  /* ── the child of a born character: Gen 3, born, calling games from its parent's calls ── */
  put(womb({ kids: [kidOf(GR, 'The Grad', 'Sim', 'Judge', 'grad', { gradAt: '2026-12-01' })] }));
  const g3 = J(`(()=>{const W=wombAll(),IX=wbIndex(),C=wbCourt(dayShift(today(),1),IX,new Set()),P=C.P.find(P=>P.a==='${GR}'||P.b==='${GR}');const L=wbConceive(W,P,dayShift(today(),1),C.D,IX,today());const K=wbBirth(W,L,L.embryos[0],null,today());set(WOMB_KEY,W);wbRegisterKids();
    const oth=P.a==='${GR}'?P.b:P.a,d=today(),calls=[{sp:'nhl',date:d,game:'A@B',voice:'Sim',market:'ml',side:'home',cf:0.7},{sp:'nhl',date:d,game:'A@B',voice:oth,market:'ml',side:'home',cf:0.62}];
    const add=(v,m,s,x)=>calls.push({sp:'nhl',date:d,game:'A@B',voice:v,market:m,side:s,...x});wbKidCalls('nhl',{a:'A',h:'B'},calls,{mlH:{price:-130},mlA:{price:110}},add);
    return{gen:K.gen,key:K.key,name:K.name,kin:wbKin(K.key,'Sim',W),calls:calls.map(c=>[c.voice,c.side,c.kp])};})()`);
  T('a born character\'s child is Gen 3, kin to its grandparents, and calls the game its parents call (its parent heir speaks first)', g3.gen === 3 && g3.kin && g3.calls.length === 4 && g3.calls[2][0] === GR && g3.calls[3][0] === g3.key && g3.calls[3][2] > 0.5, JSON.stringify(g3));
  T('nothing here touches the ledger', E('localStorage.getItem(VOICES_KEY)') === w.__VJ || J('get(VOICES_KEY,[]).length') === LED(D0).length);
  w.close();
} catch (e) { T('no crash', false, e.stack); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`${out.length - f}/${out.length} pass`); process.exit(f ? 1 : 0); })();
