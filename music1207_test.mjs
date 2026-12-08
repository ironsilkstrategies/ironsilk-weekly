/* Dec 7, 5:57 PM, Chris: "the videos the worker delivers to Facebook etc all used the same instrumental today instead of going one by one
   thru them". Each video now takes the next track in the turn; the count rides in the worker's state across runs. */
import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 300)}`);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';
const St = await import(path.join(W, 'autopilot/soundtrack.mjs')); const Wk = await import(path.join(W, 'autopilot/worker.mjs'));
const tr = ['a', 'b', 'c', 'd', 'e'].map((x, i) => ({ name: x, title: x.toUpperCase(), added: 0 })); const day = '2026-12-07';
const seqs = [0, 1, 2, 3, 4, 5].map(k => St.pickTrack(tr, day, '', Math.random, k).name);
T('one video after another goes one by one through the shelf, then around again', new Set(seqs.slice(0, 5)).size === 5 && seqs[5] === seqs[0], seqs);
T('no place in line: one track for the day, as before', St.pickTrack(tr, day).name === seqs[0]);
T('the daily video sits half the shelf away from the first post', St.pickTrack(tr, day, '', Math.random, 'daily').name !== seqs[0]);
const fresh = tr.map(t => ({ ...t })); fresh[3].added = Date.parse('2026-12-07T15:00:00Z');
const fs2 = [0, 1, 2].map(k => St.pickTrack(fresh, day, '', Math.random, k).name);
T('a new track premieres on the day\'s first video, then the turn goes on', fs2[0] === 'd' && fs2[1] !== 'd' && fs2[1] !== fs2[2], fs2);
T('a chosen track or "off" still wins', St.pickTrack(tr, day, 'c', Math.random, 3).name === 'c' && St.pickTrack(tr, day, 'off', Math.random, 3) === null);
const st = {}; const now = Date.parse('2026-12-07T23:00:00Z'); const n = [Wk.musicSeq(st, now), Wk.musicSeq(st, now), Wk.musicSeq(st, now)];
T('the worker counts the day\'s videos in its saved state, across runs', n.join() === '0,1,2' && st.music.n === 3 && st.music.d === '2026-12-07');
T('a new day starts the count over', Wk.musicSeq(st, Date.parse('2026-12-08T23:00:00Z')) === 0 && st.music.d === '2026-12-08');
T('no state (a test or the daily job): nothing counted', Wk.musicSeq(null) === undefined);
const Mg = Wk.mergeState({ posts: {}, music: { d: '2026-12-07', n: 4 } }, { posts: {}, music: { d: '2026-12-07', n: 2 } });
T('two runs saving at once keep the further count', Mg.music && Mg.music.n === 4);
const p = out.filter(x => x.startsWith('PASS')).length; console.log(out.join('\n')); console.log(`${p} pass / ${out.length - p} fail`); process.exit(out.length - p ? 1 : 0);
