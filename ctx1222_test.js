/* machine v3.5.94 · THE CONTEXT CHECK, A SHADOW READ ON PROPS (desk-ctx.js). Dec 22, Chris: injuries, minutes, matchups and
   blowouts that bench stars ("Steph… sitting most every 4th quarter") should count in how we predict games. Plain Node (vm).
   Synthetic fixtures, plus an optional replay of his synced history when a thedesk-data checkout sits beside the repo. */
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + String(d).slice(0, 400) : ''}`);
const SRC = fs.readFileSync(path.join(__dirname, 'desk-ctx.js'), 'utf8');
const mk = (extra) => { const store = {}; const ctx = { console, Math, JSON, Date, Object, Array, Set, Map, String, Number, isFinite, Promise, setTimeout, setInterval,
    window: { __NO_GATE__: 1 }, today: () => '2026-12-23', get: (k, d) => k in store ? store[k] : d, set: (k, v) => { store[k] = v; }, roGet: (k, d) => k in store ? store[k] : d, ...(extra || {}) };
  vm.createContext(ctx); vm.runInContext(SRC, ctx); ctx.__store = store; return ctx; };
const ctx = mk();
/* 1 · the team's expected margin, from the judge's market read or a captured closing spread */
{ const J = { g1: { game: 'DUKE@UNC', w: [{ src: 'sim', a: 70, h: 80 }, { src: 'market', a: 66, h: 78 }] } };
  T('home team favored by the market read (+12)', ctx.cchMargin('ncaab', 'UNC', J, {}) === 12);
  T('away team is the 12-point dog (-12)', ctx.cchMargin('ncaab', 'DUKE', J, {}) === -12);
  const CL = { 'ncaaf|ARMY@NAVY': { spread: { home: { cl: -14.5 } } } };
  T('closing spread home -14.5 → home +14.5, away -14.5', ctx.cchMargin('ncaaf', 'NAVY', {}, CL) === 14.5 && ctx.cchMargin('ncaaf', 'ARMY', {}, CL) === -14.5);
  T('no line on file → null (never tagged)', ctx.cchMargin('ncaab', 'KU', J, CL) === null); }
/* 2 · the tags */
{ const t = (c, x) => ctx.cchTags(c, x).join(',');
  T('NCAAB player on a 10-point dog → dog', t({ sp: 'ncaab', k: 'pts', side: 'over' }, { mm: -10 }) === 'dog');
  T('NCAAB 9.5-point dog → no tag', t({ sp: 'ncaab', k: 'pts' }, { mm: -9.5 }) === '');
  T('NCAAB big favorite → no tag (the leak was on the dogs)', t({ sp: 'ncaab', k: 'pts' }, { mm: 18 }) === '');
  T('NCAAF needs a 14-point dog', t({ sp: 'ncaaf', k: 'ry' }, { mm: -13.5 }) === '' && t({ sp: 'ncaaf', k: 'ry' }, { mm: -14 }) === 'dog');
  T('NBA starter (34 mpg) over in a 13-point line → blowout', t({ sp: 'nba', k: 'reb', side: 'over' }, { mm: 13, mpg: 34 }) === 'blowout');
  T('NBA bench player in the same game → no blowout tag', t({ sp: 'nba', k: 'reb' }, { mm: -14, mpg: 22 }) === '');
  T('NBA 12.5 line → no blowout tag', t({ sp: 'nba', k: 'pts' }, { mm: 12.5, mpg: 36 }) === '');
  T('NBA teammate out → mate on scoring overs only', t({ sp: 'nba', k: 'pts' }, { mpg: 25, mateOut: ['X'] }) === 'mate' && t({ sp: 'nba', k: 'stl' }, { mpg: 25, mateOut: ['X'] }) === '');
  T('NBA opponent top-3 out → oppout for a starter', t({ sp: 'nba', k: 'ast' }, { mpg: 33, oppOut: ['Y'] }) === 'oppout' && t({ sp: 'nba', k: 'ast' }, { mpg: 24, oppOut: ['Y'] }) === '');
  T('unders never take NBA tags', t({ sp: 'nba', k: 'pts', side: 'under' }, { mm: 15, mpg: 36, mateOut: ['X'], oppOut: ['Y'] }) === '');
  T('NHL and NFL props are never tagged', t({ sp: 'nhl', k: 's' }, { mm: -20 }) === '' && t({ sp: 'nfl', k: 'ry' }, { mm: -20 }) === ''); }
/* 3 · the live context: top-3 by minutes, the injury report, accents in names */
{ const P = { a: { name: 'Nikola Jokić', team: 'DEN', s: { min: { sum: 350, gp: 10 } } }, b: { name: 'Jamal Murray', team: 'DEN', s: { min: { sum: 340, gp: 10 } } },
    c: { name: 'Aaron Gordon', team: 'DEN', s: { min: { sum: 300, gp: 10 } } }, d: { name: 'Bench Guy', team: 'DEN', s: { min: { sum: 120, gp: 10 } } },
    e: { name: 'Michael Porter', team: 'DEN', s: { min: { sum: 290, gp: 10 } } },
    f: { name: 'Shai Gilgeous-Alexander', team: 'OKC', s: { min: { sum: 340, gp: 10 } } }, g: { name: 'Chet Holmgren', team: 'OKC', s: { min: { sum: 300, gp: 10 } } } };
  const OUT = new Set(['Jamal Murray', 'Chet Holmgren', 'Bench Guy']);
  const R = { judge: () => ({ x: { game: 'OKC@DEN', w: [{ src: 'market', a: 118, h: 114 }] } }), closes: () => ({}), players: () => P,
    out: (sp, n) => OUT.has(n), opp: (sp, t) => t === 'DEN' ? 'OKC' : 'DEN' };
  const x = ctx.cchContext({ sp: 'nba', player: 'Nikola Jokic', team: 'DEN', k: 'pts' }, R);
  T('his minutes read through the accent (35.0 mpg)', x.mpg === 35, JSON.stringify(x));
  T('a top-3 teammate out is found; a bench player out is not', JSON.stringify(x.mateOut) === '["Jamal Murray"]', JSON.stringify(x.mateOut));
  T('the opponent\'s top-3 player out is found', JSON.stringify(x.oppOut) === '["Chet Holmgren"]');
  T('DEN a 4-point home dog', x.mm === -4);
  T('Jokic scoring over → mate and oppout', ctx.cchTags({ sp: 'nba', k: 'pts', side: 'over' }, x).join(',') === 'mate,oppout'); }
/* 4 · snapshot, freeze, grade, tally */
{ const R = { judge: sp => sp === 'ncaab' ? { g: { game: 'IONA@KU', w: [{ src: 'market', a: 60, h: 75 }] } } : {}, closes: () => ({}), players: () => ({}), out: () => false, opp: () => null };
  const calls = [{ sp: 'ncaab', player: 'Iona Star', team: 'IONA', k: 'pts', thr: 15, side: 'over', p: 0.8, voice: 'Sim' },
    { sp: 'ncaab', player: 'Iona Star', team: 'IONA', k: 'pts', thr: 15, side: 'over', p: 0.7, voice: 'Coach' },
    { sp: 'ncaab', player: 'KU Star', team: 'KU', k: 'pts', thr: 15, side: 'over', p: 0.75, voice: 'Sim' }];
  const L = [{ sp: 'ncaab', player: 'Iona Star', team: 'IONA', k: 'pts', thr: 15, side: 'over', p: 0.8, d: '2026-12-23', hit: false },
    { sp: 'ncaab', player: 'KU Star', team: 'KU', k: 'pts', thr: 15, side: 'over', p: 0.75, d: '2026-12-23', hit: true },
    { sp: 'ncaab', player: 'Old Dog', team: 'IONA', k: 'reb', thr: 6, side: 'over', p: 0.8, d: '2026-12-20', hit: false },
    { sp: 'ncaab', player: 'Old Fav', team: 'KU', k: 'reb', thr: 6, side: 'over', p: 0.8, d: '2026-12-20', hit: true }];
  const J = { ncaab: { '2026-12-20': { g: { game: 'IONA@KU', w: [{ src: 'market', a: 58, h: 76 }] } } } };
  let S = ctx.cchStep(null, L, J, {}, calls, '2026-12-23', R, { from: '2026-12-23' });
  const D = S.days['2026-12-23'];
  T('two calls on the same prop are one row, both % kept', Object.keys(D.rows).length === 2 && D.rows[Object.keys(D.rows)[0]].ps.length === 2);
  T('the dog is tagged, the favorite is not', Object.values(D.rows).filter(r => r.tags.includes('dog')).map(r => r.player).join() === 'Iona Star');
  T('graded from the ledger', Object.values(D.rows).every(r => r.hit === true || r.hit === false));
  T('older day replayed after the fact and marked replay', S.days['2026-12-20'] && S.days['2026-12-20'].replayed === 1 && Object.values(S.days['2026-12-20'].rows).every(r => r.replay === 1));
  const R2 = { ...R, judge: () => ({}) };
  S = ctx.cchStep(S, L, J, {}, calls, '2026-12-23', R2, { from: '2026-12-23' });
  T('a tag is frozen once seen (the line disappearing later changes nothing)', Object.values(S.days['2026-12-23'].rows).find(r => r.player === 'Iona Star').tags.join() === 'dog');
  const fw = ctx.cchTally(S, '2026-12-23', null, false), rp = ctx.cchTally(S, '0000', null, true);
  T('forward tally: dog 0-1, no tag 1-0', fw.dog.n === 1 && fw.dog.w === 0 && fw.none.n === 1 && fw.none.w === 1, JSON.stringify(fw));
  T('replay tally kept apart from the forward record', rp.dog.n === 1 && rp.none.n === 1 && fw.dog.n === 1);
  T('it changes no call (the calls array is untouched)', calls.length === 3 && !('tags' in calls[0])); }
/* 5 · optional: replay his synced ledger (thedesk-data beside the repo) */
{ const dir = [path.join(__dirname, '..', 'thedesk-data'), '/home/claude/thedesk-data'].find(d => fs.existsSync(path.join(d, 'meta.json')));
  if (!dir) T('replay of the synced ledger (skipped: no thedesk-data checkout)', true);
  else { const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
    const rd = k => { const kd = path.join(dir, 'k', k); if (!fs.existsSync(kd)) return null; const parts = fs.readdirSync(kd).map(id => ({ id, v: JSON.parse(fs.readFileSync(path.join(kd, id), 'utf8')) }));
      if (parts.some(p => p.id.startsWith('a.'))) return parts.filter(p => p.id !== 'a._').sort((a, b) => a.id < b.id ? 1 : -1).concat(parts.filter(p => p.id === 'a._')).flatMap(p => Array.isArray(p.v) ? p.v : []);
      if (parts.some(p => p.id.startsWith('m.'))) return Object.assign({}, ...parts.sort((a, b) => a.id < b.id ? -1 : 1).map(p => p.v)); const a = parts.find(p => p.id === 'all'); return a ? a.v : null; };
    const L = (rd('d4.charprops') || []).filter(c => c.hit === true || c.hit === false); const J = { ncaab: rd('d4.ncaabjudge') || {}, ncaaf: {} }; const CL = rd('d4.closes') || {};
    const S = ctx.cchStep(null, L, J, CL, [], '2026-12-22', null, { from: '2099-01-01' }); const rp = ctx.cchTally(S, '0000', null, true);
    const gap = a => a.n ? (a.w - a.p) / a.n : 0;
    T(`replay on his ledger: college dogs below the model (${rp.dog.w}-${rp.dog.n - rp.dog.w}, gap ${(gap(rp.dog) * 100).toFixed(1)}) and the rest not (gap ${(gap(rp.none) * 100).toFixed(1)})`,
      rp.dog.n >= 30 && gap(rp.dog) < -0.05 && gap(rp.none) > -0.02, JSON.stringify(rp)); void meta; } }
console.log(out.join('\n')); const bad = out.filter(x => x.startsWith('FAIL')); console.log(`\n${out.length - bad.length}/${out.length} pass`); if (bad.length) process.exit(1);
