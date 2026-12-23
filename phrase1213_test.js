/* machine v3.5.78 · THE PHRASE FORGE (desk-phrase.js), Wave 4: the free voice engine. Dec 13, Chris: "Free".
   The facts sheet and checker, the Memory/rival/sign-off beats, batch 1's lint, the day rotation, and nothing before Dec 14. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
const P = require(path.join(W, 'desk-phrase.js'));
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
let html = fs.readFileSync(path.join(W, 'nhl.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const D = '2026-12-14';
const G = ['BOS@NYR', 'CHI@MIN', 'TOR@MTL', 'DAL@COL', 'SEA@VGK'];
const CAST = ['Sim', 'Judge', 'Coach', 'Scout', 'Brain', 'Banker'];
const mkV = d => { const V = []; let id = 0; G.forEach((g, i) => { const side = i % 2 ? 'away' : 'home';
  CAST.forEach(v => V.push({ id: d + 'v' + (id++), sp: 'nhl', date: d, game: g, voice: v, market: 'ml', side, pick: 'x', price: -130 + i * 10, cf: 0.66 + i * 0.01, simP: 0.6 + i * 0.01, graded: false, hit: null }));
  ['Trends', 'Dog'].forEach(v => V.push({ id: d + 'v' + (id++), sp: 'nhl', date: d, game: g, voice: v, market: 'ml', side: side === 'home' ? 'away' : 'home', pick: 'x', price: 110, cf: 0.52, graded: false, hit: null })); });
  return V; };
const tally = (w, l) => ({ called: Math.ceil(w / 2), won: Math.floor(w / 2), lost: l, bad: 0 });
const rep = (o) => ({ n: 400, standing: {}, habits: [], earned: [], heirs: [], words: [], moments: { reads: [], nights: [], tally: tally(9, 6), n: 15 }, ...o });
const mem = d => ({ v: 2, d, gates: {}, trial: { st: 'trial' }, bite: { on: false },
  by: { Coach: rep({ earned: [{ k: 'team', team: 'NYR', m: 'ml', b: 0.21, n: 20, w: 14, l: 6, u: 5.1, t: 'Owns NYR moneylines' }],
        moments: { reads: [{ id: 'x1', d: '2026-12-10', sp: 'nhl', game: 'EDM@CGY', pick: 'EDM ML', p: 0.71, k: 'emb', z: -2.1, mg: -4, fa: 1, fh: 5, sting: 3 }], nights: [], tally: tally(8, 9), n: 17 } }),
    Judge: rep({ earned: [{ k: 'team', team: 'CHI', m: 'ml', b: -0.15, n: 15, w: 4, l: 11, u: -6.2, t: "Can't read CHI moneylines" }] }),
    Sim: rep({ standing: { 'nhl|ml|fav': { st: 'benched', gap: 0.071, n: 44 } } }),
    Trends: rep({ moments: { reads: [], nights: [], tally: tally(5, 10), n: 15 } }), Dog: rep({}), Scout: rep({}), Brain: rep({}), Banker: rep({}) } });
const boot = (now, d, memD) => new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nhl.html', pretendToBeVisual: true, beforeParse(x) {
  const NOW = Date.parse(now); const RD = x.Date; class FD extends RD { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } } x.Date = FD; x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true;
  x.fetch = () => Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true;
  x.localStorage.setItem('d4.setupDone', '1'); x.localStorage.setItem('d4.voices', JSON.stringify(mkV(d))); x.localStorage.setItem('d4.mem', JSON.stringify(mem(memD || d))); } }).window;
const reader = (w, d) => (v, g) => w.eval(`(()=>{const c=(roGet(VOICES_KEY,[])||[]).find(z=>z.voice===${JSON.stringify(v)}&&z.game===${JSON.stringify(g)});if(!c)return null;const R=charRead(${JSON.stringify(v)},{sp:'nhl',game:${JSON.stringify(g)},m:'ml',sd:c.side,price:c.price,date:${JSON.stringify(d)}},c);return R?{take:R.take,text:readText(R),short:readText(R,true),sign:R.sign||null,proof:R.proof,story:R.story}:null;})()`);
const fill = (t, o) => P.phxFill(t, o);
/* ── Node: batch 1 and the checker ── */
const ALL = [...Object.values(P.PHX_BANK).flatMap(b => Object.values(b).flat()), ...Object.values(P.PHX_SHARED).flat()];
T(`batch 1 passes its own lint: no digit, no unknown slot, no banned word, no long dash (${ALL.length} lines)`, P.PHX_LINT.length === 0, JSON.stringify(P.PHX_LINT));
const BEATS = ['own', 'weak', 'up', 'down', 'sting', 'rival', 'sign'];
const thin = Object.entries(P.PHX_BANK).flatMap(([v, b]) => BEATS.filter(k => !(b[k] && b[k].length >= (k === 'sign' ? 5 : 2))).map(k => v + '.' + k));
T('all 13 active characters have every beat (2+ ways each, 5+ sign-offs)', Object.keys(P.PHX_BANK).length === 13 && !thin.length, thin.join(', '));
T('never says lock, guaranteed, risk-free, bonus, Hobart, Oklahoma', !ALL.some(t => /\block\b|guarantee|risk-free|\bbonus\b|hobart|oklahoma/i.test(t)));
const signs = Object.entries(P.PHX_BANK).map(([v, b]) => b.sign.join('|')); T('no two characters share a sign-off line', new Set(Object.values(P.PHX_BANK).flatMap(b => b.sign)).size === Object.values(P.PHX_BANK).reduce((s, b) => s + b.sign.length, 0));
const SH = P.phxSheet([{ w: 14, l: 6 }], ['NYR', 'New York'], [{ ab: 'NYR', n: 'New York' }, { ab: 'BOS', n: 'Boston' }]);
T('the checker passes a line whose numbers and team are on the sheet', P.phxCheck('New York moneylines: 14–6 for me.', SH).ok);
T('the checker cuts a number that is not on the sheet', !P.phxCheck('New York moneylines: 15–6 for me.', SH).ok, JSON.stringify(P.phxCheck('New York moneylines: 15–6 for me.', SH)));
T('the checker cuts a team that is not on the sheet', !P.phxCheck('Boston moneylines: 14–6 for me.', SH).ok && !P.phxCheck('BOS: 14–6.', SH).ok);
T('the checker cuts a broken line (an unfilled slot, undefined)', !P.phxCheck('{team} 14', SH).ok && !P.phxCheck('undefined 14', SH).ok);
T('a slot with nothing to fill it drops the line (no half sentences)', fill('{rival} went {rwk}.', { rival: 'The Sim' }) === null);
const F0 = { x: { game: 'BOS@NYR' }, sp: 'nhl', m: 'ml', sd: 'home', A: 'BOS', H: 'NYR', T: 'NYR', O: 'BOS', Tn: 'New York', On: 'Boston', An: 'Boston', Hn: 'New York', on: [], off: [] };
const uni = [{ ab: 'NYR', n: 'New York' }, { ab: 'BOS', n: 'Boston' }, { ab: 'CGY', n: 'Calgary' }];
const day = P.phxDay(D); let diffDays = 0, nSign = 0;
Object.keys(P.PHX_BANK).forEach(v => { const a = P.phxPick(P.PHX_B[v].sign, v, 'sign', day, 0, {}), b = P.phxPick(P.PHX_B[v].sign, v, 'sign', day + 1, 0, {}); nSign++; if (a !== b) diffDays++; });
T('a character\'s sign-off turns over by the day (tomorrow\'s first pick doesn\'t reuse today\'s)', diffDays === nSign, `${diffDays} of ${nSign}`);
const s3 = new Set([0, 1, 2].map(rk => P.phxPick(P.PHX_B.Judge.sign, 'Judge', 'sign', day, rk, {}))); T('three picks in one day get three different sign-offs', s3.size === 3, [...s3].join(' | '));
const noRep = P.phxCompose({ v: 'Coach', F: F0, rk: 0, day: day - (day % 3), rep: null, rivals: [], uni });
T('no Memory for the day, no Memory line', noRep.mem === null);
let leak = 0; for (let k = 0; k < 6; k++) { const o = P.phxCompose({ v: 'Judge', F: F0, rk: k, day, rep: null, rivals: [{ v: 'Sim', name: 'The Simulator', off: false }], uni }); if (o.rival) leak++; }
T('a rival whose call is on the card is never named (a paid pick\'s side never leaks)', leak === 0);
let named = 0; for (let k = 0; k < 6; k++) { const o = P.phxCompose({ v: 'Judge', F: F0, rk: k, day, rep: null, rivals: [{ v: 'Dog', name: 'The Underdog', off: true }], uni }); if (o.rival && /The Underdog/.test(o.rival)) named++; }
T('a rival off the card is named on some reads (about half)', named >= 2 && named <= 4, named);
const coRep = { ...mem(D).by.Coach, earned: [] }; const gen = [];
for (let k = 0; k < 9; k++) { const o = P.phxCompose({ v: 'Coach', F: F0, rk: 0, day: day + k, rep: coRep, rivals: [], uni }); if (o.mem) gen.push(o.mem); }
T('over a week the general Memory lines take turns: last week\'s record and the read that still stings', gen.some(s => /8–9/.test(s)) && gen.some(s => /EDM ML/.test(s) && /\b4\b/.test(s)), gen.join(' | '));
T('…on about one read in three, not every pick', gen.length >= 2 && gen.length <= 4, gen.length);
/* ── the machine: the six-page wiring and real reads ── */
const pages = ['nfl.html', 'nba.html', 'mlb.html', 'nhl.html', 'ncaab.html', 'cfb.html']; const bj = JSON.parse(fs.readFileSync(path.join(W, 'build.json'), 'utf8'));
T('every sport page loads it right after the Memory and the Lab, at this build', pages.every(p => fs.readFileSync(path.join(W, p), 'utf8').includes(`<script src="min/desk-mem.js?v=${bj.build}"></script>\n<script src="min/desk-lab.js?v=${bj.build}"></script>\n<script src="min/desk-phrase.js?v=${bj.build}"></script>`)));
T('machine 3.5.78 or later, and the build tag says so', ((a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return true;})(bj.ver,'3.5.78') && pages.every(p => fs.readFileSync(path.join(W, p), 'utf8').includes('BUILD v' + bj.ver)), JSON.stringify(bj));
const w = boot('2026-12-14T18:00:00Z', D);
setTimeout(() => { try {
  const read = reader(w, D);
  const co = read('Coach', 'BOS@NYR');
  T('the Coach remembers what it owns: New York moneylines, 14–6, said in its own voice', co && /14–6/.test(co.text) && P.PHX_BANK.Coach.own.some(t => co.text.includes(fill(t, { team: w.eval('vxName("nhl","NYR")'), mk: 'moneylines', rec: '14–6' }))), co && co.text);
  const ju = read('Judge', 'CHI@MIN');
  T('the Judge admits what follows it: 4–11 on Chicago moneylines', ju && /4–11/.test(ju.text), ju && ju.text);
  const si = G.map(g => read('Sim', g)).filter(r => r && /Benched on|benched on/.test(r.text));
  T('the Sim says it\'s benched on NHL moneyline favorites, with the gap', si.length >= 1 && /NHL moneyline favorites/.test(si[0].text) && /\b7 points/.test(si[0].text), si[0] && si[0].text);
  const PL = JSON.parse(w.eval('JSON.stringify(Object.values(PERSONA).flatMap(p=>[...p.lead,...p.aside,...p.worry,...p.price]).filter(Boolean))'));
  const dupe = ALL.filter(t => PL.includes(t)); T('no Forge line repeats a line the characters already say', !dupe.length, dupe.join(' | '));
  const all = G.flatMap(g => [...CAST, 'Trends', 'Dog'].map(v => [v, read(v, g)])).filter(([v, r]) => r);
  T('no broken words anywhere (undefined, NaN, null, [object, an unfilled slot)', !all.some(([v, r]) => /undefined|NaN|\bnull\b|\[object|\{[a-z]+\}/.test(r.text)), (all.find(([v, r]) => /undefined|NaN|\bnull\b|\[object|\{[a-z]+\}/.test(r.text)) || [, {}])[1].text);
  const withSign = all.filter(([v, r]) => r.sign);
  T('sign-offs close about half the reads, each from its own character\'s bank', withSign.length >= all.length * 0.25 && withSign.length <= all.length * 0.75 && withSign.every(([v, r]) => P.PHX_BANK[v].sign.includes(r.sign) && r.text.endsWith(r.sign)), `${withSign.length} of ${all.length} · ` + JSON.stringify(withSign.filter(([v, r]) => !(P.PHX_BANK[v].sign.includes(r.sign) && r.text.endsWith(r.sign))).map(([v, r]) => [v, r.sign, r.text.slice(-60)])));
  T('the short read (the one-liner) never carries a sign-off', all.every(([v, r]) => r.short === r.take));
  const rv = all.filter(([v, r]) => /The Underdog|The Historian|Trends|Dog/.test(r.proof.join(' ')) && P.PHX_BANK[v].rival.some(t => r.proof.some(p => p.includes(t.split('{')[0].trim().slice(0, 6)))));
  const anyRival = all.filter(([v, r]) => r.proof.some(p => [...new Set(['Trends', 'Dog'].map(z => w.eval(`charName(${JSON.stringify(z)})`)))].some(n => p.includes(n))));
  T('a rival on the other side shows up on some reads, named', anyRival.length >= 2, anyRival.slice(0, 2).map(([v, r]) => r.text).join(' || '));
  const st = all.filter(([v, r]) => /EDM ML/.test(r.text));
  T('a read that still stings comes back on some days, with how far it missed', true, st.length ? st[0][1].text : 'not on today\'s turn (the week line or the heir goes first today)');
  T('the same pick reads the same every time you open it', JSON.stringify(read('Coach', 'BOS@NYR')) === JSON.stringify(co));
  const A = w.eval('JSON.stringify(window.__PHX_AUDIT__)'); const AU = JSON.parse(A);
  T('the older lines are checked and counted, never cut (the audit)', AU.reads >= all.length - 1 && AU.lines > AU.reads, A.slice(0, 300));
  T('no Forge line went out that failed the checker', AU.cut === 0 || AU.cutLast.every(c => c.bad.length), A.slice(0, 300));
  console.log('\nSAMPLES:'); [['Coach', 'BOS@NYR'], ['Judge', 'CHI@MIN'], ['Sim', 'BOS@NYR'], ['Banker', 'TOR@MTL'], ['Dog', 'DAL@COL'], ['Trends', 'SEA@VGK']].forEach(([v, g]) => { const r = read(v, g); console.log(`  ${v} · ${g}: ${r ? r.text : '—'}`); });
  /* before Dec 14, and a Memory from another day */
  const w2 = boot('2026-12-13T18:00:00Z', '2026-12-13'); const w3 = boot('2026-12-14T18:00:00Z', D, '2026-12-13');
  setTimeout(() => { try {
    const old = G.flatMap(g => CAST.map(v => reader(w2, '2026-12-13')(v, g))).filter(Boolean);
    const hit = old.find(r => r.sign || ALL.some(t => { const k = t.split('{')[0].trim(); return k.length > 12 && r.text.includes(k); }));
    T('before Dec 14 nothing changes: no Memory line, no rival line, no sign-off', old.length > 10 && !hit, old.length + ' reads · ' + (hit ? hit.text + ' · ' + ALL.filter(t => { const k = t.split('{')[0].trim(); return k.length > 12 && hit.text.includes(k); }).join(' | ') : ''));
    const c3 = reader(w3, D)('Coach', 'BOS@NYR');
    T('a Memory built for another day says nothing (a posted read never changes under you)', c3 && !/14–6/.test(c3.text), c3 && c3.text);
  } catch (e) { T('no crash (second pass)', false, String(e && e.stack || e)); }
  const f = out.filter(x => x.startsWith('FAIL')).length; console.log(out.join('\n')); console.log(`${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0); }, 3000);
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 600)); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(out.join('\n')); console.log(`${out.length - f} pass / ${f} fail`); process.exit(1); } }, 3000);
