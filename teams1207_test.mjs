/* Dec 7, 10:03 AM, Chris: "When it grades over unders it sometimes leaves off the teams that were playing when the results come in… I noticed
   it first on the calendar… I noticed it on the worker videos as well". A total's label was just "Over 7 (+108)". Now every over/under leg
   carries its matchup: on the worker's stored cards (healed once, idempotent), on new cards from the machine, and on the app's calendar. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 400)}`);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
const Wk = await import(path.join(W, 'autopilot/worker.mjs')); const Rl = await import(path.join(W, 'autopilot/reels.mjs'));
const legs = () => [{ k: 'a', label: 'Over 7 (+108)', game: 'VAN@EDM', sp: 'nhl', price: 108, kind: 'Top 10' }, { k: 'b', label: 'Under 140 (−110)', game: 'FDU@FOR', sp: 'ncaab', price: -110, kind: 'Top 10' },
  { k: 'c', label: 'BOS ML (−140)', game: 'BOS@NYR', sp: 'nhl', price: -140, kind: 'Top 10' }, { k: 'd', label: 'Over 24.5 pts', game: 'LAL@DEN', player: 'X', price: -115, kind: 'Prop' },
  { k: 'e', label: 'Under 6.5 · VAN at EDM (−110)', game: 'VAN@EDM', sp: 'nhl', price: -110, kind: 'Top 10' }];
const S = { posts: { '2026-12-06': { legs: legs(), pub: { legs: legs().slice(0, 2) } } } };
Wk.teamsOnCards(S); Wk.teamsOnCards(S); const L = S.posts['2026-12-06'].legs;
T('an over/under gets its matchup', L[0].label === 'Over 7 (+108) · VAN at EDM' && L[1].label === 'Under 140 (−110) · FDU at FOR', L.map(l => l.label));
T('the free card\'s legs too', S.posts['2026-12-06'].pub.legs[0].label === 'Over 7 (+108) · VAN at EDM');
T('twice is the same as once; a side, a prop and a total that already names its teams stay as they were', L[2].label === 'BOS ML (−140)' && L[3].label === 'Over 24.5 pts' && L[4].label === 'Under 6.5 · VAN at EDM (−110)');
const st = { a: 'W', b: 'L', c: 'W', e: 'P' }; const nc = Rl.nightcapPost({ d: '2026-12-06', legs: L.filter(l => !l.player), st }, { late: true });
T('the nightcap video rows name the teams', nc && nc.card.rows.some(r => /VAN at EDM/.test(r.label)) && nc.card.rows.some(r => /FDU at FOR/.test(r.label)), nc && JSON.stringify(nc.card.rows));
const core = fs.readFileSync(path.join(W, 'desk-core.js'), 'utf8'), sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
T('the machine words new cards\' totals with the matchup (Best 3, the Banker\'s legs, the Telegram card)', (core.match(/\(Over\|Under\)\\b\/i\.test\([xl]\.pick\|\|''\)&&[xl]\.game\?' · '\+String\([xl]\.game\)\.replace\('@',' at '\)/g) || []).length === 2 && /\(Over\|Under\)\\b\/i\.test\(x\.pick\|\|''\)&&x\.game\?' · '/.test(sh));
const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8');
T('the calendar row carries the matchup under every graded pick', /const mu = String\(x\.gl \|\| x\.game \|\| ''\)\.replace\('@', ' at '\)/.test(app) && /\[LEAGUE\[x\.sp\] \|\| '', mu(, x\.fill && 'off the record')?\]/.test(app));
T('a new app build (v124 or later)', +(idx.match(/app\.js\?v=(\d+)/) || [])[1] >= 124 && +(sw.match(/thedesk-shell-v(\d+)/) || [])[1] >= 128);
const p = out.filter(x => x.startsWith('PASS')).length; console.log(out.join('\n')); console.log(`${p} pass / ${out.length - p} fail`); process.exit(out.length - p ? 1 : 0);
