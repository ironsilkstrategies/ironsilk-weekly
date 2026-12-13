/* Dec 13 (evening) · Chris: "my Facebook post that go to my stories… It cuts them off in the stories". Facebook's share to Story
   keeps the middle 9:16 slice of a 4:5 video, so the sides were cut. The Broadcast is now drawn 1080×1920: the 4:5 scene in the
   middle band (the feed's own 4:5 window, so the feed looks as before), the Story gets the whole frame. Also, his: "it says 15
   characters currently but the architect was born this week which should've pushed the number of characters to 16": the
   characters tile now counts the live cast. Real renderer, no network. */
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
const ROOT = path.dirname(new URL(import.meta.url).pathname);
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 't'; process.env.GITHUB_REPOSITORY = 'o/r'; process.env.GITHUB_TOKEN = 'g';   /* the worker's import guard */
const B = await import(ROOT + '/autopilot/broadcast.mjs'), Cl = await import(ROOT + '/autopilot/clip.mjs'), K = await import(ROOT + '/autopilot/look.mjs'), Wk = await import(ROOT + '/autopilot/worker.mjs');
const res = (w, l) => [...Array(w).fill('W'), ...Array(l).fill('L')].map((r, i) => ({ label: 'Pick ' + (i + 1), meta: 'Best 3 · NBA', res: r }));
const results = { kicker: 'Results · Sun, Dec 7', title: 'Free card results', big: { value: '4-1', label: 'on the day' }, rows: res(4, 1), __day: 'SUN · DEC 13' };
const today = { kicker: 'Today at TheDesk', title: 'Tonight on the desk' };

/* the shape */
T('the post video is 9:16 by default (Facebook Stories keep it whole)', B.shapeOf({}) === 'tall' && B.dims('tall').w === 1080 && B.dims('tall').h === 1920);
T('POST_VIDEO_SHAPE=feed draws the old 4:5', B.shapeOf({ POST_VIDEO_SHAPE: 'feed' }) === 'feed' && B.dims('feed').h === 1350);
T('the 4:5 scene sits exactly in the middle band (the feed\'s 4:5 window)', B.TALL.top * 2 + B.H === B.TALL.H && B.TALL.W === B.W);
const png = await B.still(results, 6, 'tall'); const sz = png && [png.readUInt32BE(16), png.readUInt32BE(20)];
T('a tall frame really draws at 1080×1920', sz && sz[0] === 1080 && sz[1] === 1920, sz);
const walk = (n, out = []) => { if (n == null) return out; if (typeof n === 'string' || typeof n === 'number') out.push(String(n)); else if (Array.isArray(n)) n.forEach(k => walk(k, out)); else if (n.props) walk(n.props.children, out); return out; };
const P = B.plan(results), words = t => walk(B.frameAt(t, results, P, 'tall')).join(' | ');
const ts = [0, 1, P.at.board + 2, P.at.proof + 2, P.at.close + 3, P.total - 0.05];
T('21+ and 1-800-MY-RESET still on every tall frame', ts.every(t => words(t).includes(K.LEGAL)));
T('the Story band carries the address on every frame', ts.every(t => words(t).includes(K.APP_HOST)));
T('…and the live strip with the day', /LIVE ON THE DESK  ·  SUN · DEC 13/.test(words(1)));
T('the scene itself is unchanged inside the tall frame', /4 WON\./.test(words(0)) && /RESULTS · SUN, DEC 7/.test(words(0)));
T('still no AI builder named on screen', !ts.some(t => /claude|duet|anthropic/i.test(words(t))));
T('the ffmpeg input is sized to the shape', B.ffArgs('o.mp4', 30, 1080, 1920).includes('1080x1920') && B.ffArgs('o.mp4').includes('1080x1350'));

/* the cast count */
const tiles = c => B.proofOf(c).tiles.map(x => `${x.v} ${x.l}`).join(' / ');
T('no hand-set "15 characters" anymore', !/^15 characters|\/ 15 characters/.test(tiles(today)), tiles(today));
T('the tile shows the live cast (16 the moment a 16th is born)', /16 characters/.test(tiles({ ...today, __cast: 16 })), tiles({ ...today, __cast: 16 }));
T('…three tiles either way', B.proofOf(today).tiles.length === 3 && B.proofOf({ ...today, __cast: 16 }).tiles.length === 3);
const cast = n => Array(n).fill(0).map((_, i) => ({ v: 'c' + i, name: 'C' + i }));
const st = { posts: { '2026-12-09': { feed: { characters: cast(14) } }, '2026-12-13': { feed: { characters: [...cast(14), { v: 'arch', name: 'The Architect', kid: { born: '2026-12-10' } }] } } } };
T('the worker counts the newest page\'s cast, born heirs included (15 with The Architect)', Wk.castCount(st) === 15, Wk.castCount(st));
T('…and none when it has no page', Wk.castCount({}) === 0);

/* the size reaches Telegram */
if (Cl.ffmpegOk()) { const fake = { mp4: Buffer.from('x'), P, w: 1080, h: 1920 };
  const r = await Cl.cardClip(results, { broadcast: async () => fake, score: async m => ({ mp4: m, track: null, sfx: true }) });
  T('the clip reports its size (1080×1920) for the Telegram upload', r && r.w === 1080 && r.h === 1920, JSON.stringify(r && { w: r.w, h: r.h }));
  const img = await Cl.withVideo({ png: Buffer.from('p') }, results, { broadcast: async () => fake, score: async m => ({ mp4: m, track: null, sfx: true }) });
  T('…and the post carries it', img.w === 1080 && img.h === 1920, JSON.stringify({ w: img.w, h: img.h }));
} else console.log('SKIP clip checks (no ffmpeg here)');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
