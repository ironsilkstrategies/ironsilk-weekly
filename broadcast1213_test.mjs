/* Dec 13 · The Broadcast (autopilot/broadcast.mjs): every Facebook / Telegram post video as an 18-20 s piece in the SRO look,
   per Chris: "lack pop… feel rushed… 15-20 secs at least… intrigue random people… more like the SRO style and secondarily
   should look like the public app". Checks: the length, the hook written from the card (no new claims), the guardrails on
   every frame, the cue sheet, the old build still there as the fallback, and real frames drawn quickly. Real renderer, no network. */
import { existsSync } from 'node:fs';
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const B = await import(ROOT + '/autopilot/broadcast.mjs'), Cl = await import(ROOT + '/autopilot/clip.mjs'), K = await import(ROOT + '/autopilot/look.mjs'), Fx = await import(ROOT + '/autopilot/soundfx.mjs');

const res = (w, l, p = 0) => [...Array(w).fill('W'), ...Array(l).fill('L'), ...Array(p).fill('P')].map((r, i) => ({ label: 'Pick ' + (i + 1), meta: 'Best 3 · NBA', res: r }));
const results = { kicker: 'Results · Sun, Dec 7', title: 'Free card results', big: { value: '4-1', label: 'on the day' }, rows: res(4, 1) };
const power = { kicker: 'TheDesk Power Rankings · NBA', title: "Who's actually good?", sub: 'Margins, adjusted for who they played.', rows: [1, 2, 3, 4, 5, 6].map(i => ({ label: `${i}. Team ${i}`, meta: '6-6' })) };
const bare = { kicker: 'Welcome', title: 'Welcome to TheDesk' };

/* the length: 15 to about 20 s whatever the card */
const lens = [0, 1, 3, 6, 9].map(n => B.plan({ kicker: 'k', title: 't', rows: res(n, 0) }).total);
T('every post video runs 15-20 s (was about 7 s): no rows to a full card', lens.every(x => x >= 15 && x <= 20.5), lens.join());
T('…a long card shows six slips and counts the rest', B.plan({ kicker: 'k', title: 't', rows: res(7, 2) }).more === 3);

/* the hook, written from the card */
T('results hook: "4 WON. / 1 LOST. / ALL POSTED."', B.hookOf(results).join('|') === '4 WON.|1 LOST.|ALL POSTED.', B.hookOf(results).join('|'));
T('…a clean card: "5 FOR 5. / CLEAN / SWEEP."', B.hookOf({ rows: res(5, 0) }).join('|') === '5 FOR 5.|CLEAN|SWEEP.');
T('…pushes are counted, never hidden', /PUSHED/.test(B.hookOf({ rows: res(3, 1, 1) }).join(' ')));
T('…anything else: its own title in three lines', B.hookOf(power).join(' ') === "WHO'S ACTUALLY GOOD?", B.hookOf(power).join('|'));
T('…a builder can set its own hook', B.hookOf({ hook: ['a', 'b', 'c'] }).join() === 'A,B,C');
const pr = B.proofOf(results);
T('the proof tiles only use what the card says (4-1, 80% hit rate, 5 picks)', pr.tiles.map(x => x.v).join() === '4-1,80%,5', pr.tiles.map(x => x.v).join());
T('…and graded cards get the receipts rows (locked, graded at the final, every result posted)', pr.checks.length === 3 && /final/i.test(pr.checks[1][0]));
T('counters keep their shape (records never count, units and percents do)', B.countUp('6-2', 0.5) === '6-2' && B.countUp('+4.6u', 0.5) === '+2.3u' && B.countUp('80%', 1) === '80%');

/* the cue sheet the machine sounds play from */
for (const [n, c] of [['results', results], ['power', power], ['bare', bare]]) { const P = B.plan(c), cues = B.cuesOf(P);
  T(`${n}: every cue is a known machine sound inside the video`, cues.length > 8 && cues.every(q => Fx.KINDS.includes(q.kind) && q.t >= 0 && q.t < P.total), JSON.stringify(cues.find(q => !Fx.KINDS.includes(q.kind) || q.t < 0 || q.t >= P.total))); }
T('a stamp lands on every graded slip', B.cuesOf(B.plan(results)).filter(q => q.kind === 'stamp' && q.small).length >= 5);

/* the guardrails and the house lines on every frame */
const walk = (n, out = []) => { if (n == null) return out; if (typeof n === 'string' || typeof n === 'number') out.push(String(n)); else if (Array.isArray(n)) n.forEach(k => walk(k, out)); else if (n.props) walk(n.props.children, out); return out; };
const words = await (async () => { await B.still(results, 0); return t => walk(B.frameAt(t, results, B.plan(results))).join(' | '); })();
const P1 = B.plan(results), ts = [0, 1, P1.at.board + 2, P1.at.proof + 2, P1.at.close + 3, P1.total - 0.05];
T('21+ and 1-800-MY-RESET on every frame', ts.every(t => words(t).includes(K.LEGAL)), ts.find(t => !words(t).includes(K.LEGAL)));
T('the first frame already carries the kicker and the first line (it is the thumbnail)', /RESULTS · SUN, DEC 7/.test(words(0)) && /4 WON\./.test(words(0)));
T('the close sends people to the app and keeps the house line', words(P1.total - 0.05).includes(K.APP_HOST) && /JUST PRESSURE/.test(words(P1.total - 0.05)));
T('no AI builder named anywhere on screen', !ts.some(t => /claude|duet|anthropic/i.test(words(t))));
T('the app\'s real screens ship with it', ['receipts', 'backing', 'cotd', 'cast'].every(k => existsSync(`${ROOT}/brand/app-${k}.jpg`)));

/* frames draw quickly (no blur, no filters) */
let worst = 0; for (const t of [2, P1.at.board + 3, P1.at.proof + 2, P1.at.close + 3]) { const t0 = Date.now(); const png = await B.still(results, t); worst = Math.max(worst, Date.now() - t0); if (!png || png.length < 20000) worst = 1e9; }
T('a frame draws in well under a second', worst < 900, worst + ' ms');

/* wired into the post videos, with the old build as the fallback */
T('The Broadcast is the default look; POST_VIDEO_LOOK=classic brings the old build back', Cl.broadcastOn({}) && !Cl.broadcastOn({ POST_VIDEO_LOOK: 'classic' }) && !Cl.broadcastOn({}, { renderer: () => null }));
T('the day tag reads like the SRO\'s ("SUN · DEC 13")', Cl.dayTag('2026-12-13') === 'SUN · DEC 13');
if (Cl.ffmpegOk()) {
  const fake = { mp4: Buffer.from('x'), P: B.plan(results) }; let seen = null;
  const r = await Cl.cardClip(results, { broadcast: async c => { seen = c; return fake; }, score: async (m, o) => ({ mp4: m, track: { label: 'The Formula' }, sfx: !!(o.cues && o.cues.length) }), now: Date.parse('2026-12-13T18:00:00Z') });
  T('a post card goes out as The Broadcast, scored on its own cues', r && r.look === 'broadcast' && r.music && r.sfx && r.len === fake.P.total, JSON.stringify(r && { look: r.look, len: r.len }));
  T('…dated for the card day', seen && seen.__day === 'SUN · DEC 13', seen && seen.__day);
  const r2 = await Cl.cardClip(results, { broadcast: async () => null, score: async m => ({ mp4: m, track: null, sfx: true }) });
  T('if it can\'t be drawn, the old 7-second build still goes out', r2 && r2.look !== 'broadcast' && r2.len > 4 && r2.len < 12, JSON.stringify(r2 && { look: r2.look, len: r2.len }));
} else console.log('SKIP cardClip wiring checks (no ffmpeg here)');

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
