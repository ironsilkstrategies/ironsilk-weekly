/* Dec 1, Chris: "Yeah start all 6" (kit item #8, the Proof Vault). One public page (desk/proof.html) that shows every card was locked
   before its games: the day's SHA-256 fingerprint, the first GitHub commit that already held it (GitHub's clock, not ours), the
   first game's start, and the key once every game has started so anyone can recompute it. autopilot/proof.mjs builds public/proof.json
   from the site's own archives; the worker refreshes it every 10 minutes. These checks hold the gating (a pick never shows on the
   vault before it is open on the free page, 30 minutes before its game), the fingerprint text (byte for byte the phone's), the
   honest statuses (sealed / late / pass), and the seed itself (every published key verifies, every sealed day beat its first game). */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createHash } from 'node:crypto';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
const PV = await import(path.join(W, 'autopilot/proof.mjs'));
const Wk = await import(path.join(W, 'autopilot/worker.mjs'));
const rd = f => fs.readFileSync(path.join(W, f), 'utf8');
const shared = rd('shared.js'), page = rd('desk/proof.html'), worker = rd('autopilot/worker.mjs'), wf = rd('.github/workflows/tg-autopilot.yml');
const sha = s => createHash('sha256').update(s, 'utf8').digest('hex');

/* ── 1 · the fingerprint text is the phone's own, byte for byte ── */
const phoneText = Function(shared.match(/function pickCommitText\(top3,salt\)\{[^\n]*?\}/)[0] + '; return pickCommitText;')();
const P3 = [{ sp: 'nba', game: 'BOS@SA', pick: 'SA ML', price: -140 }, { sp: 'nhl', game: 'TOR@MTL', pick: 'Under 6.5', price: '-110' }, { sp: 'ncaaf', game: 'Ohio St@Michigan', pick: 'Ohio St -7', price: -110, extra: 'ignored' }];
T('proofText equals the phone\'s pickCommitText exactly', PV.proofText(P3, 'k3y') === phoneText(P3, 'k3y'), PV.proofText(P3, 'k3y'));
T('…including an empty card', PV.proofText([], 's') === phoneText([], 's'));
T('proofHash is SHA-256 of that text', PV.proofHash(P3, 'k3y') === sha(phoneText(P3, 'k3y')));
T('archDay reads only daily archive names', PV.archDay('picks-2026-11-30.json') === '2026-11-30' && PV.archDay('picks.json') === null && PV.archDay('proof.json') === null);

/* ── 2 · one day's entry: honest status, no early picks, no early key ── */
const D = '2026-12-01', G1 = Date.parse('2026-12-02T00:00:00Z'), G2 = Date.parse('2026-12-02T03:00:00Z');
const A = { today: { lockedAt: '2026-12-01T17:00:00Z', commit: { hash: PV.proofHash(P3, 'salt1'), salt: 'salt1' },
  picks: [{ ...P3[0], start: new Date(G1).toISOString() }, { ...P3[1], start: new Date(G2).toISOString() }, { ...P3[2], start: new Date(G2).toISOString() }] } };
const Pin = { sha: 'abc', at: Date.parse('2026-12-01T17:01:00Z'), repo: 'site' };
let e = PV.proofEntry(D, A, Pin, G1 - 3 * 3600e3);
T('locked before the first game → sealed', e.st === 'sealed' && e.n === 3 && e.first === G1, JSON.stringify(e));
T('three hours out: no picks and no key on the vault', e.picks.length === 0 && e.salt === null && e.hash === A.today.commit.hash, JSON.stringify(e));
e = PV.proofEntry(D, A, Pin, G1 - 20 * 60e3);
T('20 minutes before the first game, later games still sealed → still no picks (a card opens only when every pick is open)', e.picks.length === 0 && e.salt === null);
e = PV.proofEntry(D, A, Pin, G2 - 30 * 60e3);
T('30 minutes before the last game → picks and key open', e.picks.length === 3 && e.salt === 'salt1' && e.picks[0].pick === 'SA ML');
const hid = { today: { ...A.today, picks: A.today.picks.map((p, i) => i === 1 ? { ...p, hidden: true, pick: '' } : p) } };
T('a pick still hidden in the archive keeps the whole card sealed, whatever the clock says', PV.proofEntry(D, hid, Pin, G2 + 9e6).picks.length === 0);
T('first commit after the first game → late', PV.proofEntry(D, A, { ...Pin, at: G1 + 60e3 }, G2).st === 'late');
T('no commit found yet → pending', PV.proofEntry(D, A, null, G1).st === 'pending');
T('no picks that day → pass', PV.proofEntry(D, { today: { picks: [] } }, null, G1).st === 'pass');
const nost = { today: { commit: { hash: 'h', salt: 's' }, picks: [{ sp: 'nba', game: 'A@B', pick: 'A ML', price: -110 }] } };
T('a pick with no start on file opens only once its day is well over (noon UTC + 36h)', PV.proofEntry(D, nost, Pin, Date.parse('2026-12-02T23:00:00Z')).picks.length === 0 && PV.proofEntry(D, nost, Pin, Date.parse('2026-12-03T00:00:00Z')).picks.length === 1);

/* ── 3 · grades are the public page's own, never invented ── */
const open = PV.proofEntry(D, A, Pin, G2 + 6 * 3600e3);
const feed = { generated: G2 + 7 * 3600e3, history: [{ d: D, picks: [{ game: 'BOS@SA', pick: 'SA ML', hit: true }, { game: 'TOR@MTL', pick: 'Under 6.5', hit: false }] }] };
let g = PV.proofGrade([open], feed)[0];
T('page grades land on the matching picks', g.picks[0].hit === true && g.picks[1].hit === false && g.picks[2].hit === null, JSON.stringify(g.picks));
const sealedArch = { ...open, picks: [], salt: null };
const feed3 = { generated: G2 + 7 * 3600e3, history: [{ d: D, picks: [{ sp: 'nba', game: 'BOS@SA', pick: 'SA ML', hit: true }, { sp: 'nhl', game: 'TOR@MTL', pick: 'Under 6.5', hit: false }, { sp: 'ncaaf', game: 'Ohio St@Michigan', pick: 'Ohio St -7', push: true }] }] };
g = PV.proofGrade([sealedArch], feed3)[0];
T('an archive last written sealed takes the page\'s card, marked as the page\'s', g.src === 'page' && g.picks.length === 3 && g.picks[2].push === true && g.picks[2].hit === null);
T('…but never before the page itself was generated after the first game', PV.proofGrade([sealedArch], { ...feed3, generated: G1 - 1 })[0].picks.length === 0);
T('…and never when the page shows a different number of picks', PV.proofGrade([sealedArch], { ...feed3, history: [{ d: D, picks: feed3.history[0].picks.slice(0, 2) }] })[0].picks.length === 0);
const tot = PV.proofTotals([PV.proofGrade([open], feed)[0], { d: '2026-11-30', st: 'pass', picks: [] }, { d: '2026-11-29', st: 'late', n: 1, picks: [{ hit: false }] }]);
T('totals count cards, statuses and grades from the entries', tot.cards === 2 && tot.sealed === 1 && tot.late === 1 && tot.pass === 1 && tot.w === 1 && tot.l === 2 && tot.open === 1, JSON.stringify(tot));

/* ── 4 · which days the worker rebuilds ── */
const old = { days: [{ d: '2026-11-29', bsha: 'x1', st: 'sealed', n: 3, picks: [{}, {}, {}] }, { d: '2026-11-30', bsha: 'x2', st: 'pending', n: 3, picks: [] },
  { d: '2026-12-01', bsha: 'x3', st: 'sealed', n: 3, picks: [], first: G1 }] };
const need = PV.proofNeeds(old, [{ d: '2026-11-28', sha: 'n' }, { d: '2026-11-29', sha: 'x1' }, { d: '2026-11-30', sha: 'x2' }, { d: '2026-12-01', sha: 'x3' }], G1 - 3600e3).map(x => x.d);
T('rebuilds new and pending days, skips settled ones, newest first', JSON.stringify(need) === '["2026-11-30","2026-11-28"]', JSON.stringify(need));
T('a sealed day comes back once its first game is 30 minutes out', PV.proofNeeds(old, [{ d: '2026-12-01', sha: 'x3' }], G1 - 29 * 60e3).length === 1);
T('a changed archive (new blob) is rebuilt', PV.proofNeeds(old, [{ d: '2026-11-29', sha: 'changed' }], G1).length === 1);

/* ── 5 · the worker's pass end to end, against a fake GitHub ── */
const REPO = 'o/site', blobs = {}; const day = '2026-12-01';
const early = { today: { ...A.today, commit: { hash: PV.proofHash(P3.slice(0, 2), 'old'), salt: null } } };   /* a first lock, re-locked later */
const sealedNow = { today: { ...A.today, commit: { hash: A.today.commit.hash, salt: null } } };
const commits = [{ sha: 'c3', commit: { committer: { date: '2026-12-01T18:30:00Z' } } }, { sha: 'c2', commit: { committer: { date: '2026-12-01T17:01:00Z' } } }, { sha: 'c1', commit: { committer: { date: '2026-12-01T16:00:00Z' } } }];
blobs.c1 = early; blobs.c2 = sealedNow; blobs.c3 = sealedNow; blobs.main = sealedNow;
let wrote = null, calls = [];
const fake = async (u, o) => { calls.push(u); const r = (s, body) => ({ ok: s === 200, status: s, json: async () => body, text: async () => JSON.stringify(body) });
  if (/contents\/public\?ref=main$/.test(u)) return r(200, [{ name: `picks-${day}.json`, sha: 'b1' }, { name: 'picks.json', sha: 'zz' }]);
  if (/contents\/public\/proof\.json/.test(u)) return r(404, {});
  let m = /contents\/public\/picks-(\d{4}-\d{2}-\d{2})\.json\?ref=(\w+)/.exec(u); if (m) return r(200, blobs[m[2]]);
  if (/\/commits\?path=/.test(u)) return r(200, commits);
  return r(404, {}); };
let res = await PV.runProof({ fetch: fake, tok: 't', repo: REPO, now: G1 - 3 * 3600e3, feed: { history: [] }, commit: async (files, msg) => { wrote = { files, msg }; return { ok: true }; } });
const doc = wrote && JSON.parse(wrote.files[PV.PV_PATH]);
T('runProof writes public/proof.json with the day built', res.ok && res.built === 1 && doc && doc.days.length === 1 && doc.repo === REPO, JSON.stringify(res));
T('…stamped by the FIRST commit that held the final fingerprint (re-locks counted), not the newest', doc.days[0].sha === 'c2' && doc.days[0].at === Date.parse('2026-12-01T17:01:00Z') && doc.days[0].changes === 1, JSON.stringify(doc.days[0]));
T('…sealed, with no picks or key three hours out', doc.days[0].st === 'sealed' && !doc.days[0].picks.length && !doc.days[0].salt);
T('…and the archive blob sha kept for the next pass', doc.days[0].bsha === 'b1');
/* the same pass again with that doc in place changes nothing and writes nothing */
const fake2 = async (u, o) => /contents\/public\/proof\.json/.test(u) ? { ok: true, status: 200, text: async () => JSON.stringify(doc) } : fake(u, o);
wrote = null; res = await PV.runProof({ fetch: fake2, tok: 't', repo: REPO, now: G1 - 2 * 3600e3, feed: { history: [] }, commit: async (files) => { wrote = files; return { ok: true }; } });
T('a second pass with nothing new writes nothing', res.ok && res.built === 0 && wrote === null, JSON.stringify(res));
T('no site token → no work', (await PV.runProof({ fetch: fake, repo: REPO })).ok === false);

/* ── 6 · the worker hook ── */
T('worker imports proof.mjs and runs the pass in its loop, behind PROOF=off', /import \* as PV from '\.\/proof\.mjs'/.test(worker) && /await runProofPass\(\)/.test(worker) && /env\.PROOF/.test(worker));
T('the workflow hands the PROOF switch to the worker', /PROOF: \$\{\{ vars\.PROOF \}\}/.test(wf));
T('PROOF=off stops it', (await Wk.runProofPass({ proof: 'off', siteTok: 't' })) === null);
T('no token → nothing', (await Wk.runProofPass({ siteTok: '', pubFeed: null })) === null);
wrote = null; calls = [];
res = await Wk.runProofPass({ siteTok: 't', repo: REPO, now: G1 - 3 * 3600e3, pubFeed: { history: [] }, fetch: async (u, o) => {
  if (/git\/ref\/heads\/main/.test(u)) return { ok: true, status: 200, json: async () => ({ object: { sha: 'h' } }) };
  if (/git\/commits\/h/.test(u)) return { ok: true, status: 200, json: async () => ({ tree: { sha: 't0' } }) };
  if (/git\/trees/.test(u)) { wrote = JSON.parse(o.body); return { ok: true, status: 201, json: async () => ({ sha: 't1' }) }; }
  if (/git\/commits$/.test(u)) return { ok: true, status: 201, json: async () => ({ sha: 'c9' }) };
  if (/git\/refs\/heads\/main/.test(u)) return { ok: true, status: 200, json: async () => ({}) };
  return fake(u, o); } });
T('the worker\'s pass commits proof.json to the site through siteCommit', res && res.ok && wrote && wrote.tree.some(x => x.path === 'public/proof.json'), JSON.stringify(res));

/* ── 7 · the seed on file ── */
const S = JSON.parse(rd('public/proof.json'));
T('seed is a v1 vault doc, newest day first', S.v === 1 && S.open === 30 && S.days.length > 30 && S.days.every((x, i) => i === 0 || S.days[i - 1].d > x.d));
const bad = S.days.filter(x => x.salt).filter(x => PV.proofHash(x.picks, x.salt) !== x.hash);
T('every published key in the seed recomputes its fingerprint', bad.length === 0 && S.days.filter(x => x.salt).length >= 30, bad.map(x => x.d).join(','));
T('every sealed day was stamped before its first game; every late day after', S.days.every(x => x.st !== 'sealed' || (x.at && x.first && x.at < x.first)) && S.days.every(x => x.st !== 'late' || (x.at && x.first && x.at >= x.first)));
T('no pick on file before it was open on the free page (T−30) as of the seed time', S.days.every(x => !x.picks.length || x.picks.every(p => !p.start || Date.parse(p.start) - 30 * 60e3 <= S.generated)));
T('seed totals match its own days', JSON.stringify(PV.proofTotals(S.days)) === JSON.stringify(S.totals), JSON.stringify(S.totals));
T('every stamp names its repo (the first two days live in the old app repo)', S.days.filter(x => x.st !== 'pass').every(x => x.repo === 'site' || x.repo === 'legacy'));

/* ── 8 · the page ── */
T('page reads the vault and the public card, nothing else', /getJSON\(['"`]\.\.\/public\/proof\.json/.test(page) && /\.\.\/public\/picks\.json/.test(page));
T('page re-checks fingerprints in the visitor\'s browser (WebCrypto SHA-256)', /crypto\.subtle\.digest\(['"]SHA-256['"]/.test(page));
T('page states the official bar honestly, both eras', page.includes('70% on a side and 65% on a total through Nov 30') && page.includes('62% with the gut-call cap from Dec 1'));
T('page carries the responsible-gaming line', page.includes('1-800-MY-RESET') && page.includes('21 and over'));
T('page loads no outside script', !/<script[^>]+src=["']https?:/.test(page));
T('page shows late days as late, not hidden', /Late filing/.test(page));

console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`${out.length - f}/${out.length} passed`); process.exit(f ? 1 : 0);
