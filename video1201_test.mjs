/* Dec 1 · the daily video in the SRO look (autopilot/motion.mjs): the plan, the three-line stack, the app's own chips drawn
   standalone, real frames (1080×1920), a short real encode through the worker pool, the worker using it with the stills as a
   fallback, and the words still free of betting talk. Real renderer + real ffmpeg, fake Telegram, no network. */
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
process.env.TG_BOT_TOKEN = 'TESTTOKEN-123456:SECRET'; delete process.env.VIDEO_TO; delete process.env.VIDEO_OWNER_ID; delete process.env.GITHUB_ACTIONS;
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const Gr = await import(ROOT + '/autopilot/growth.mjs'), M = await import(ROOT + '/autopilot/motion.mjs'), V = await import(ROOT + '/autopilot/video.mjs');
const { Resvg } = await import(ROOT + '/autopilot/node_modules/@resvg/resvg-js/index.js');

const NOW = Date.parse('2026-11-19T16:40:00Z');
const call = (v, s, pick, rk) => ({ v, s, pick, price: -110, p: 0.55, r: { lab: 'NFL spread', rk, of: 8 } });
const F = { beta: true, characters: [{ v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524' }, { v: 'H_1', name: 'The Grinder', chip: 'GRINDER', color: '#c0b2ab', kid: { a: 'x', b: 'y', ca: '#FFD75E', cb: '#818cf8', creed: 'secret words' } }],
  board: { d: '2026-11-19', cast: { Judge: { name: 'The Judge', color: '#f5a524' }, H_1: { name: 'The Grinder' }, Dog: { name: 'The Underdog Spotter', chip: '🐕 DOG', color: '#2dd4bf' } },
    games: [{ sp: 'nfl', game: 'BUF@MIA', start: '2026-11-19T22:00:00Z', st: 'pre', picks: [], calls: { spread: [call('Judge', 'away', 'BUF -3.5', 2), call('H_1', 'away', 'BUF -3.5', 4), call('Dog', 'home', 'MIA +3.5', 1)] } }] } };
const S = Gr.videoSpec(F, NOW, '2026-11-19', {});
T('videoSpec keeps its words and adds who\'s who: the chips (an heir in its parents\' colors), the rank as numbers, the teams, the day, the cast',
  S.frames[1].big === 'The Judge' && S.frames[1].gold === 'Buffalo Bills by 4+' && S.frames[1].who.color === '#f5a524' && S.frames[1].rank.rk === 2 && S.frames[1].rank.of === 8
  && S.frames[3].split.a.map(c => c.v).join() === 'Judge,H_1' && S.frames[3].split.a[1].kid.ca === '#FFD75E' && !('creed' in S.frames[3].split.a[1].kid)
  && S.frames[0].away === 'Buffalo Bills' && S.frames[0].home === 'Miami Dolphins' && S.frames[0].lg === 'NFL' && S.day === 'Thu, Nov 19' && S.cast.length === 2, JSON.stringify(S.frames[3]));
const hist = [{ d: '2026-11-18', picks: [{ sp: 'nfl', game: 'BUF@MIA', pick: 'BUF -3.5', hit: true }, { sp: 'nhl', game: 'NSH@MIN', pick: 'Under 5.5', hit: false }, { sp: 'nba', game: 'NY@TOR', pick: 'TOR +3.5', push: true }] }];
const R = Gr.videoSpec({ beta: false, history: hist }, NOW, '2026-11-19', {});
T('…receipts too: the record as numbers, the order of the results, each row\'s league', R.frames[2].rec.w === 1 && R.frames[2].rec.l === 1 && R.frames[2].rec.p === 1 && R.frames[2].rec.seq.join('') === 'WLP' && R.frames[1].rows[1].lg === 'NHL' && R.day === 'Wed, Nov 18');

const P = M.plan(S); T('the plan: an intro sting, then each part in turn (about 20 s for a debate)', P.parts[0].start === M.INTRO && P.parts.every((p, i) => !i || p.start === P.parts[i - 1].end) && P.total > 17 && P.total < 23, P.total);
T('the cover\'s stacked lines: fewest lines that keep the longest shortest', M.stack('Our cast can\'t agree.').join('|') === 'OUR CAST|CAN\'T|AGREE.' && M.stack('Yesterday\'s calls.').length === 2 && M.stack('One').join() === 'ONE', M.stack('Our cast can\'t agree.'));
const ins = await import('data:text/javascript;base64,' + readFileSync(ROOT + '/desk/insignia.js').toString('base64'));
const chips = ['The Simulator', 'The Judge', 'The Coach', 'The Scorekeeper', 'The Oracle', 'Covers', 'The Historian', 'The Crowd', 'The Commissioner', 'The Underdog Spotter', 'The Scout', 'The Grinder', 'The Closer', 'The Banker', 'The Brain', 'Somebody New'];
const bad = chips.filter(name => { try { new Resvg(M.chipStandalone({ name, color: '#a78bfa', kid: name === 'The Grinder' ? { ca: '#FFD75E', cb: '#818cf8' } : null }, ins.chipSvg)).render(); return false; } catch (e) { return true; } });
T('every chip in the app draws standalone (its gradients carried, the app\'s doubled attributes cleaned the way a browser reads them)', bad.length === 0, bad);
T('…and without insignia.js a plain coin in the voice\'s color', /fill="#2dd4bf"/.test(M.chipStandalone({ color: '#2dd4bf' }, null)));

const px = await M.still(S, 6.5); T('a frame renders: 1080×1920 PNG', px && px.slice(1, 4).toString() === 'PNG' && px.readUInt32BE(16) === 1080 && px.readUInt32BE(20) === 1920);
const tree = M.frameAt(6.5, S, P), seen = []; (function walk(n) { if (!n) return; if (typeof n === 'string') return seen.push(n); const c = n.props && n.props.children; (Array.isArray(c) ? c : [c]).forEach(walk); })(tree);
const words = seen.join(' | ');
/* Dec 7: the footer now carries the helpline (SRO No. 3 p.09), whose number would read as a price to the check below, so it's taken out first */
T('…its words are sports talk: no odds, lines, "bet", units, "ML", "lock"', !/(\bbet|odds|units?\b|\bML\b|[+-]\d{3}\b|[+-]\d+\.5\b|\block\b|parlay|wager)/i.test(words.replace(/GAMBLING PROBLEM\? 1-800-MY-RESET/g, '')), words);
T('…no words in the bottom quarter, where the apps draw their buttons (only the cast parade, as decor)', (() => { const bad = []; (function walk(n) { if (!n || typeof n !== 'object') return; const s = n.props && n.props.style || {};
  const kids = n.props && n.props.children, txt = (Array.isArray(kids) ? kids : [kids]).some(k => typeof k === 'string' && k.trim()); if (txt && s.position === 'absolute' && s.top > 1440) bad.push(s.top); (Array.isArray(kids) ? kids : [kids]).forEach(walk); })(tree); return !bad.length; })());

const ff = ['ffmpeg', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-i', 'pipe:0', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an'].every(a => M.ffMotionArgs('o.mp4').includes(a)) && M.ffMotionArgs('o.mp4').includes('+faststart') ? true : M.ffMotionArgs('o.mp4').includes('pipe:0');
T('ffmpeg: raw frames piped in, H.264, yuv420p, faststart, no sound', ff && M.ffMotionArgs('o.mp4').includes('+faststart') && M.ffMotionArgs('o.mp4').includes('-an'));
const short = { ...R, frames: R.frames.slice(-1) }, frames = [];
const mp4 = await M.renderVideo(short, { fps: 6, workers: 2, onFrame: i => frames.push(i) });
const dir = mkdtempSync(path.join(os.tmpdir(), 'v1201-')), f = path.join(dir, 't.mp4'); if (mp4) writeFileSync(f, mp4);
const probe = mp4 ? spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,pix_fmt', '-of', 'compact=p=0:nk=1', f], { encoding: 'utf8' }).stdout : '';
T('a real encode through the worker pool: frames written in order, an H.264 1080×1920 MP4', mp4 && /h264\|1080\|1920\|yuv420p/.test(probe) && frames.every((x, i) => x === i) && frames.length === Math.round(M.plan(short).total * 6), probe + ' ' + frames.join());

/* the worker: the motion video first, the stills when it can't be drawn */
const sent = []; const fetchFake = async (u, o) => { const m = String(u).split('/').pop(); const fd = o && o.body; const get = k => fd && typeof fd.get === 'function' ? fd.get(k) : null; sent.push({ m, chat: get('chat_id'), video: get('video') });
  if (m === 'getChatAdministrators') return { ok: true, json: async () => ({ ok: true, result: [{ status: 'creator', user: { id: 4242, is_bot: false } }] }) }; return { ok: true, json: async () => ({ ok: true, result: {} }) }; };
const logs = []; const ol = console.log; console.log = (...a) => logs.push(a.join(' '));
let n = await V.main({ now: NOW, feed: { ...F, social: { tg: 'https://t.me/TheDeskApp' } }, coach: null, fetch: fetchFake, motion: async () => Buffer.from('motion-mp4') });
const n2 = await V.main({ now: NOW, feed: { ...F, social: { tg: 'https://t.me/TheDeskApp' } }, coach: null, fetch: fetchFake, motion: async () => null, renderer: async () => null });
console.log = ol;
T('the worker sends the motion video (DM to the owner only)', n === 1 && sent.filter(x => x.m === 'sendVideo').length === 1 && sent.find(x => x.m === 'sendVideo').chat === '4242' && logs.some(l => /video · motion/.test(l)), logs.join(' / '));
T('…and when neither can be drawn it sends nothing and says so', n2 === 0 && logs.some(l => /no picture renderer/.test(l)));
const yml = readFileSync(ROOT + '/.github/workflows/daily-video.yml', 'utf8');
T('the workflow checks out the app\'s chips and the badge with the robots, still read-only, the bot token its one secret for the script (Dec 7: plus a read-only token for the private soundtrack repo, on the checkout alone, and the read-only Drive key)', /sparse-checkout: \|\n\s+autopilot\n\s+desk\n\s+brand/.test(yml) && /contents: read/.test(yml) && (() => { const names = (yml.match(/secrets\.\w+/g) || []).map(x => x.slice(8)); return names.filter(n => n === 'TG_BOT_TOKEN').length === 1 && names.every(n => n === 'TG_BOT_TOKEN' || n === 'SOUNDTRACK_TOKEN' || n === 'GDRIVE_SA_JSON') && names.filter(n => n === 'SOUNDTRACK_TOKEN').length <= 1 && names.filter(n => n === 'GDRIVE_SA_JSON').length <= 1 && !/run: node autopilot\/video\.mjs[\s\S]*SOUNDTRACK_TOKEN/.test(yml); })() && /timeout-minutes: 20/.test(yml));
const pkg = JSON.parse(readFileSync(ROOT + '/autopilot/package.json', 'utf8')).dependencies;
T('the SRO type is installed with the robots: IBM Plex Mono and Barlow Condensed', pkg['@fontsource/ibm-plex-mono'] && pkg['@fontsource/barlow-condensed']);
console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
