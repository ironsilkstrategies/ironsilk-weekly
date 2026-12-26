/* Dec 7 · "check for new mp3s in that folder and instead of photos I want everything he post to be in video form".
   The Drive store (drive.mjs: the service account's token, the folder list, one download per run, the size cap, tracks.json),
   the premiere of a new track, the store merge with the soundtrack branch, the card plan and its machine cues (clip.mjs), the
   print-in poster video with real ffmpeg, and every outlet taking the video with the photo as its fallback (social.mjs):
   Telegram, the Facebook page video and its public copy, Instagram Reels, Threads, X still words. Then the worker: every
   picture post goes through the video, and a test without a clip still posts photos. Fake Google, fake Meta, fake Telegram. */
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { writeFileSync, mkdtempSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
process.env.AUTOPILOT_KEY = 'k'; process.env.TG_BOT_TOKEN = 'TESTTOKEN-1:SECRET';
for (const k of ['GITHUB_ACTIONS', 'GDRIVE_SA_JSON', 'GDRIVE_FOLDER', 'GDRIVE_MAX_MB', 'POST_VIDEO', 'VIDEO_BUDGET_S', 'VIDEO_TRACK', 'VIDEO_SFX', 'MUSIC_DIR', 'FB_PAGE_ID', 'FB_PAGE_TOKEN', 'IG_USER_ID', 'THREADS_TOKEN', 'X_API_KEY']) delete process.env[k];
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const Dr = await import(ROOT + '/autopilot/drive.mjs'), St = await import(ROOT + '/autopilot/soundtrack.mjs'), Cl = await import(ROOT + '/autopilot/clip.mjs'), Soc = await import(ROOT + '/autopilot/social.mjs');
const tmp = mkdtempSync(path.join(os.tmpdir(), 'v1207-')), quiet = async f => { const ol = console.log, logs = []; console.log = (...a) => logs.push(a.join(' ')); try { return [await f(), logs]; } finally { console.log = ol; } };
const FF = process.env.FFMPEG_PATH || 'ffmpeg', ff = a => spawnSync(FF, ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', ...a], { encoding: 'utf8' });
const probe = f => String(spawnSync(FF, ['-hide_banner', '-i', f], { encoding: 'utf8' }).stderr || '');

/* ── the Drive store ── */
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const KEYJSON = JSON.stringify({ type: 'service_account', client_email: 'thedesk-music@thedesk-promo.iam.gserviceaccount.com', private_key_id: 'abc123keyid', private_key: privateKey, token_uri: 'https://oauth2.googleapis.com/token' });
const sa = Dr.saOf(KEYJSON);
T('the key: the JSON Google hands out, pasted whole (or base64)', sa && sa.email.startsWith('thedesk-music@') && Dr.saOf(Buffer.from(KEYJSON).toString('base64')).email === sa.email && Dr.saOf('nope') === null && Dr.saOf('') === null);
const j = Dr.jwt(sa, Date.parse('2026-12-07T12:00:00Z')).split('.'), claims = JSON.parse(Buffer.from(j[1], 'base64url').toString());
T('the token request is signed RS256 with the key, read-only, an hour long', createVerify('RSA-SHA256').update(j[0] + '.' + j[1]).verify(publicKey, Buffer.from(j[2], 'base64url')) && claims.scope === 'https://www.googleapis.com/auth/drive.readonly' && claims.exp - claims.iat === 3600 && claims.aud === 'https://oauth2.googleapis.com/token');
const ml = Dr.maskLines(KEYJSON); T('every line of the key (and its id) is masked in the logs', ml.length > 10 && ml.includes('abc123keyid') && ml.every(l => privateKey.includes(l) || l === 'abc123keyid'));
/* a tone that sounds like a track (8 s, a quiet build then a jump) and a fake folder */
const tone = path.join(tmp, 'tone.mp3'); ff(['-f', 'lavfi', '-i', 'sine=frequency=220:duration=3', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=5', '-filter_complex', '[0:a]volume=0.05[a];[1:a]volume=0.9[b];[a][b]concat=n=2:v=0:a=1', '-ac', '2', '-b:a', '128k', tone]);
const TONE = readFileSync(tone);
const added = (iso) => iso;
const FILES = [
  { id: 'f1', name: 'The Formula.mp3', mimeType: 'audio/mpeg', size: String(TONE.length), createdTime: added('2026-11-20T02:31:15Z') },
  { id: 'f2', name: 'SMURFIN & SURFIN.mp3', mimeType: 'audio/mpeg', size: String(TONE.length), createdTime: added('2026-11-20T02:30:19Z') },
  { id: 'f3', name: 'Brand New.mp3', mimeType: 'audio/mpeg', size: String(TONE.length), createdTime: added('2026-12-06T23:10:00Z') },   /* dropped in yesterday evening, Chicago */
  { id: 'f4', name: 'Master.wav', mimeType: 'audio/wav', size: String(90e6), createdTime: added('2026-11-01T00:00:00Z') },
  { id: 'f5', name: 'session.als', mimeType: 'application/octet-stream', size: '50000', createdTime: added('2026-11-01T00:00:00Z') },
  { id: 'f6', name: 'tracks.json', mimeType: 'application/json', size: '80', createdTime: added('2026-11-01T00:00:00Z') }];
const CALLS = []; let refuse = false;
const google = async (u, o = {}) => { u = String(u); CALLS.push(u);
  const R = (code, body, buf) => ({ ok: code < 300, status: code, json: async () => body, arrayBuffer: async () => buf });
  if (u.startsWith('https://oauth2.googleapis.com/token')) { if (refuse) return R(400, { error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }); const a = new URLSearchParams(o.body).get('assertion'); return R(200, { access_token: 'ya29.TESTACCESS', expires_in: 3599, a }); }
  if (!/Bearer ya29\.TESTACCESS/.test(o.headers && o.headers.Authorization)) return R(401, { error: { message: 'no auth' } });
  if (u.includes('/drive/v3/files?')) { const q = new URL(u).searchParams.get('q'); return R(200, { files: q.includes("'FOLDERX' in parents") ? FILES : [] }); }
  const m = u.match(/\/files\/([^?]+)\?alt=media/); if (m) { if (m[1] === 'f6') return R(200, { tracks: { 'SMURFIN & SURFIN.mp3': { title: 'Smurfin & Surfin' } } }); return R(200, null, TONE); }
  return R(404, {}); };
const env = { GDRIVE_SA_JSON: KEYJSON, GDRIVE_FOLDER: 'FOLDERX', RUNNER_TEMP: tmp };
Dr.reset(); const [list, dl] = await quiet(() => Dr.tracks({ env, fetch: google }));
T('the folder: its audio files only, the 90 MB master skipped (and said so), nothing downloaded yet', list.length === 3 && list.map(t => t.name).sort().join('|') === 'Brand New.mp3|SMURFIN & SURFIN.mp3|The Formula.mp3' && list.every(t => t.file === null) && !CALLS.some(u => /alt=media/.test(u) && !/f6/.test(u)) && dl.some(l => /skipped \(over 40 MB\): Master\.wav/.test(l)), dl.join(' / '));
T('…tracks.json in the folder is read for titles', list.notes && list.notes.tracks['SMURFIN & SURFIN.mp3'].title === 'Smurfin & Surfin');
const n0 = CALLS.length; const again = await Dr.tracks({ env, fetch: google }); T('…listed once a run (memoised)', again === list && CALLS.length === n0);
const fp = await list.find(t => t.id === 'f1').fetch(); T('a track comes down only when it plays, once', existsSync(fp) && readFileSync(fp).length === TONE.length && CALLS.filter(u => /f1\?alt=media/.test(u)).length === 1 && (await list.find(t => t.id === 'f1').fetch()) === fp && CALLS.filter(u => /f1\?alt=media/.test(u)).length === 1);
Dr.reset(); refuse = true; const [none, rl] = await quiet(() => Dr.tracks({ env, fetch: google })); refuse = false;
T('a refused key: no tracks, said once, never the key itself', none.length === 0 && rl.some(l => /Google refused the key: 400/.test(l)) && !rl.join(' ').includes('PRIVATE'));
Dr.reset(); T('no key at all: no tracks, no calls', (await Dr.tracks({ env: {}, fetch: async () => { throw new Error('called'); } })).length === 0);
Dr.reset(); const [, ml2] = await quiet(() => Dr.tracks({ env: { ...env, GITHUB_ACTIONS: 'true' }, fetch: google })); T('on Actions the key lines and the access token are masked before anything else', ml2.filter(l => l.startsWith('::add-mask::')).length > 10 && ml2.some(l => l === '::add-mask::ya29.TESTACCESS'));

/* ── the store merge and the premiere ── */
const branch = path.join(tmp, 'branch'); mkdirSync(branch); writeFileSync(path.join(branch, 'The Formula.mp3'), TONE); writeFileSync(path.join(branch, 'Old Branch Only.mp3'), TONE);
Dr.reset(); const all = await St.storeTracks({ env, dir: branch, fetch: google });
T('the store: the Drive folder first, then branch tracks the folder doesn\'t have, in name order', all.map(t => t.name + ':' + t.source).join('|') === 'Brand New.mp3:drive|Old Branch Only.mp3:branch|SMURFIN & SURFIN.mp3:drive|The Formula.mp3:drive', all.map(t => t.name + ':' + t.source).join('|'));
T('…the folder\'s tracks.json titles them, credits stay RickeyTru', all.find(t => t.name === 'SMURFIN & SURFIN.mp3').title === 'Smurfin & Surfin' && St.creditLine(all.find(t => t.name === 'SMURFIN & SURFIN.mp3')) === 'Music: Smurfin & Surfin (Instrumental) · Produced by RickeyTru');
T('a new track gets its premiere: dropped in yesterday, it plays today', St.pickTrack(all, '2026-12-07').name === 'Brand New.mp3' && St.pickTrack(all, '2026-12-06').name === 'Brand New.mp3');
T('…then it joins the turn (two days on, the rotation picks)', St.pickTrack(all, '2026-12-09').name === all[St.dayNumber('2026-12-09') % all.length].name);
T('…a pinned track or "off" still wins over a premiere', St.pickTrack(all, '2026-12-07', 'formula').name === 'The Formula.mp3' && St.pickTrack(all, '2026-12-07', 'off') === null);
T('…the newest of two new drops goes first', St.newest([{ name: 'a', added: Date.parse('2026-12-06T15:00:00Z') }, { name: 'b', added: Date.parse('2026-12-07T15:00:00Z') }], '2026-12-07').name === 'b');

/* ── score() with a Drive track (real ffmpeg) ── */
const silentV = path.join(tmp, 'v.mp4'); ff(['-f', 'lavfi', '-i', 'color=c=0x0A0D12:s=540x676:r=30:d=7', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-an', silentV]);
Dr.reset(); const [sc] = await quiet(() => St.score(readFileSync(silentV), { day: '2026-12-07', cues: [{ t: 0, kind: 'boot', d: 0.75 }], credit: false, env, dir: branch, fetch: google }));
const out1 = path.join(tmp, 'scored.mp4'); writeFileSync(out1, sc.mp4);
T('the day\'s Drive track is brought down and laid under the video, marked as its premiere', sc.track && sc.track.name === 'Brand New.mp3' && sc.track.source === 'drive' && sc.track.premiere === true && /Audio: aac/.test(probe(out1)) && sc.sfx === true, JSON.stringify(sc.track));

/* ── new tracks land on this repo's soundtrack branch (Chris: "just put the music in the public repo", no keys or tokens) ── */
const Sy = await import(ROOT + '/autopilot/synctracks.mjs');
let REPO = { default_branch: 'main' }, PUTS = [], HAVE = ['The Formula.mp3', 'tracks.json'];
const ghf = async (u, o = {}) => { u = String(u); if (!u.startsWith('https://api.github.com')) return google(u, o);
  const R = (code, body) => ({ ok: code < 300, status: code, json: async () => body });
  if (!/Bearer ghs_BUILTIN/.test(o.headers && o.headers.Authorization)) return R(401, {});
  if (/\/repos\/ironsilkstrategies\/ironsilk-weekly$/.test(u)) return R(200, { full_name: 'ironsilkstrategies/ironsilk-weekly', ...REPO });
  if (/\/contents\?ref=soundtrack$/.test(u)) return R(200, HAVE.map(n => ({ type: 'file', name: n })));
  if (/\/contents\?ref=nobranch$/.test(u)) return R(404, { message: 'No commit found for the ref nobranch' });
  if (o.method === 'PUT') { const b = JSON.parse(o.body); PUTS.push({ path: decodeURIComponent(u.split('/contents/')[1]), ...b, content: b.content.length }); return R(201, {}); }
  return R(404, {}); };
const senv = { ...env, GITHUB_TOKEN: 'ghs_BUILTIN', GITHUB_REPOSITORY: 'ironsilkstrategies/ironsilk-weekly' };
Dr.reset(); let [sy, syl] = await quiet(() => Sy.sync({ env: senv, fetch: ghf }));
T('a new track in the folder is added to this repo\'s soundtrack branch with the built-in token; one already there is left alone', sy.added.sort().join('|') === 'Brand New.mp3|SMURFIN & SURFIN.mp3' && sy.had.join() === 'The Formula.mp3' && PUTS.length === 2 && PUTS.every(p => p.branch === 'soundtrack' && p.content > 100 && !p.sha) && PUTS.some(p => p.path === 'SMURFIN & SURFIN.mp3'), JSON.stringify(sy) + syl.join(' / '));
PUTS = []; Dr.reset();
for (const ref of ['main', 'MASTER', '']) { [sy] = await quiet(() => Sy.sync({ env: { ...senv, SOUNDTRACK_REF: ref || ' ' }, fetch: ghf })); }
T('…never to main or master', PUTS.length === 0 && /won't write tracks/.test(sy.why));
Dr.reset(); REPO = { default_branch: 'soundtrack' }; [sy] = await quiet(() => Sy.sync({ env: senv, fetch: ghf })); REPO = { default_branch: 'main' };
T('…nor to whatever the default branch is', PUTS.length === 0 && /default branch/.test(sy.why));
T('…no token or an unreachable repo copies nothing', PUTS.length === 0 && /no GITHUB_TOKEN/.test((await quiet(() => Sy.sync({ env: { ...senv, GITHUB_TOKEN: '' }, fetch: ghf })))[0].why) && /can't reach/.test((await quiet(() => Sy.sync({ env: { ...senv, SOUNDTRACK_REPO: 'someone/else' }, fetch: ghf })))[0].why));
Dr.reset(); [sy] = await quiet(() => Sy.sync({ env: { ...senv, SOUNDTRACK_REF: 'nobranch' }, fetch: ghf }));
T('…no branch yet: says so, copies nothing', PUTS.length === 0 && /no "nobranch" branch/.test(sy.why));
Dr.reset(); [sy] = await quiet(() => Sy.sync({ env: { ...senv, GDRIVE_SA_JSON: '' }, fetch: ghf }));
T('…no Drive key: says so, copies nothing', PUTS.length === 0 && /no tracks in the Production folder/.test(sy.why));
Dr.reset(); HAVE = ['the formula.mp3', 'smurfin & surfin.mp3', 'brand new.mp3']; [sy] = await quiet(() => Sy.sync({ env: senv, fetch: ghf }));
T('…everything already there: nothing written, nothing overwritten', PUTS.length === 0 && sy.had.length === 3 && sy.added.length === 0);
const syw = readFileSync(ROOT + '/.github/workflows/sync-tracks.yml', 'utf8');
T('the copy job: every 6 hours, write only for the soundtrack branch, the built-in token and the Drive key, no other secret', /cron: '17 \*\/6 \* \* \*'/.test(syw) && /contents: write/.test(syw) && /GITHUB_TOKEN: \$\{\{ github\.token \}\}/.test(syw) && [...new Set(syw.match(/secrets\.\w+/g))].sort().join() === 'secrets.GDRIVE_SA_JSON');

/* ── the card plan and its machine ── */
const card = { kicker: 'Results · Sun, Dec 7', title: 'Results', big: { value: '4-1', label: 'on the day' }, rows: [1, 2, 3, 4, 5].map(i => ({ label: 'Pick ' + i, meta: 'Best 3', res: i === 3 ? 'L' : 'W' })) };
const P = Cl.plan(card);
T('the card builds itself: the headline, then the number, then each row, the last row landing as the whole card holds to be read', P.steps.map(s => s.stage).join(',') === '0,1,2,3,4,5,' && P.steps[1].how === 'wipedown' && P.steps.slice(2).every(s => s.how === 'wiperight') && P.steps[P.steps.length - 1].stage === null && P.steps[P.steps.length - 1].d === Cl.T.hold, JSON.stringify(P.steps.map(s => [s.stage, s.how])));
T('…each part lands on time (crossfades overlap) and the whole runs 6 to 10 seconds', P.steps.every((s, i) => i === 0 || Math.abs(s.at - (P.steps[i - 1].at + P.steps[i - 1].d - Cl.T.fade)) < 1e-6) && P.total >= 6 && P.total <= 10, P.total);
const many = Cl.plan({ ...card, rows: Array.from({ length: 13 }, (_, i) => ({ label: 'Row ' + i })) });
T('a long card lands its rows in at most six steps', many.steps.filter(s => s.how === 'wiperight').length <= 6 && many.total <= 10.5, many.steps.length + ' ' + many.total);
const bare = Cl.plan({ kicker: 'k', title: 'Just words' }); T('a card with no rows or number still moves (fade in, hold)', bare.steps.length === 2 && bare.total > 4);
const cues = Cl.cuesOf(P); T('the machine: a boot, a counter on the number, a stamp on every graded row, a chime to close', cues[0].kind === 'boot' && cues.some(c => c.kind === 'count') && cues.filter(c => c.kind === 'stamp').length === 5 && cues.some(c => c.kind === 'chime') && cues.every(c => c.t < P.total));
const ngames = Cl.cuesOf(Cl.plan({ kicker: 'Unlocked', title: 'Picks unlocked', rows: [{ label: 'A' }, { label: 'B' }] })); T('…ungraded rows slide in instead', ngames.filter(c => c.kind === 'slide').length === 2 && !ngames.some(c => c.kind === 'stamp'));
const fa = Cl.ffArgs(P.steps.map((_, i) => 's' + i + '.png'), P.steps, 'o.mp4').join(' ');
T('ffmpeg: every part an input, chained crossfades and wipes, faded in from the card\'s ground, 1080 wide H.264 for every feed', (fa.match(/-loop 1/g) || []).length === P.steps.length && /xfade=transition=wiperight/.test(fa) && /fade=t=in:st=0/.test(fa) && /libx264/.test(fa) && /yuv420p/.test(fa) && /\+faststart/.test(fa));
T('the stages hide parts without moving anything (opacity, same layout)', Soc.seen({ __stage: 0 }, 'top') === 0 && Soc.seen({ __stage: 1 }, 'top') === 1 && Soc.seen({ __stage: 2 }, 'row', 0) === 1 && Soc.seen({ __stage: 2 }, 'row', 1) === 0 && Soc.seen({}, 'row', 9) === 1 && JSON.stringify(Soc.layout({ ...card, __stage: 0 })) === JSON.stringify(Soc.layout(card)));
T('switches: POST_VIDEO=off goes back to photos; a run past its budget stops drawing videos', Cl.wanted({}) && Cl.wanted({ POST_VIDEO: 'on' }) && !Cl.wanted({ POST_VIDEO: 'off' }) && !Cl.wanted({ POST_VIDEO: 'photos' }) && Cl.inBudget({}) && !Cl.inBudget({ VIDEO_BUDGET_S: '0.001' }, Date.now() + 5000) && Cl.budget({}) === 300);

/* ── the poster video (the Free 3's art, or any finished picture), real ffmpeg ── */
const png = path.join(tmp, 'poster.png'); ff(['-f', 'lavfi', '-i', 'testsrc=s=1080x1350:d=1', '-frames:v', '1', png]);
Dr.reset(); const [pv, pl] = await quiet(() => Cl.posterClip(readFileSync(png), { env: { ...env, MUSIC_DIR: path.join(tmp, 'nothing') }, fetch: google, day: '2026-12-09', what: 'free 3' }));
const pf = path.join(tmp, 'poster.mp4'); if (pv) writeFileSync(pf, pv.mp4); const pp = pv ? probe(pf) : '';
T('the poster prints in and holds: 1080×1350, about 7 s, with a sound track', pv && /1080x1350/.test(pp) && /Audio: aac/.test(pp) && Math.abs(St.parseDuration(pp) - 6.7) < 0.4, pp.slice(-400) + pl.join(' / '));
T('…scored with the day\'s track from Drive', pv && pv.music && pv.music.source === 'drive' && /Produced by RickeyTru/.test(pv.music.line), JSON.stringify(pv && pv.music));
const [pvOff] = await quiet(() => Cl.posterClip(readFileSync(png), { env: { POST_VIDEO: 'off' } })); T('POST_VIDEO=off: no video drawn', pvOff === null);
const [silentOnly] = await quiet(() => Cl.posterClip(readFileSync(png), { env: { MUSIC_DIR: path.join(tmp, 'nothing') }, score: async m => ({ mp4: m, track: null, sfx: false }) }));
const sf = path.join(tmp, 'silent.mp4'); writeFileSync(sf, silentOnly.mp4); T('…if even the machine sounds fail, a silent sound track goes under it (Reels and Threads want one)', /Audio: aac/.test(probe(sf)) && silentOnly.music === null);

/* ── the outlets ── */
const MP4 = Buffer.from('MP4BYTES'), music = { line: 'Music: SMURFIN & SURFIN (Instrumental) · Produced by RickeyTru', label: 'SMURFIN & SURFIN (Instrumental)' };
const img = () => ({ png: Buffer.from('PNG'), jpg: Buffer.from('JPG'), mp4: MP4, music });
let TG = [], tgFail = new Set();
const tgFetch = async (u, o) => { const m = String(u).split('/').pop(); const f = o && o.body; const get = k => f && f.get ? f.get(k) : null; TG.push({ m, cap: get('caption') || get('text'), w: get('width'), h: get('height'), file: f && f.get && (f.get('video') || f.get('photo')) });
  return { ok: !tgFail.has(m), status: tgFail.has(m) ? 400 : 200, json: async () => tgFail.has(m) ? { ok: false, description: 'Bad Request: wrong file' } : { ok: true, result: {} } }; };
let r = await Soc.tgPhoto('TOK', '@TheDeskApp', img(), '📣 <b>Results</b>\nA & B', { fetch: tgFetch });
T('Telegram: the video, the words as its caption, the credit under them (escaped for HTML)', r && TG.length === 1 && TG[0].m === 'sendVideo' && TG[0].cap === '📣 <b>Results</b>\nA & B\n\n🎵 Music: SMURFIN &amp; SURFIN (Instrumental) · Produced by RickeyTru' && TG[0].w === '1080' && TG[0].h === '1350', JSON.stringify(TG));
TG = []; tgFail = new Set(['sendVideo']); const [r2, l2] = await quiet(() => Soc.tgPhoto('TOK', '@x', img(), 'hello', { fetch: tgFetch })); tgFail = new Set();
T('…Telegram won\'t take the video: the photo goes, no credit', r2 && TG.map(x => x.m).join(',') === 'sendVideo,sendPhoto' && TG[1].cap === 'hello' && l2.some(l => /video didn't take/.test(l)));
TG = []; await Soc.tgPhoto('TOK', '@x', img(), 'x'.repeat(990), { fetch: tgFetch }); T('…a long post: the video with its first line, then the words with the credit', TG.map(x => x.m).join(',') === 'sendVideo,sendMessage' && /Produced by RickeyTru$/.test(TG[1].cap));
TG = []; await Soc.tgPhoto('TOK', '@x', { png: Buffer.from('P'), jpg: Buffer.from('J') }, 'photo only', { fetch: tgFetch }); T('…a picture with no video: the photo, exactly as before', TG.map(x => x.m).join(',') === 'sendPhoto' && TG[0].cap === 'photo only');

let META = [], bad = {}, vStatus = 'ready', reelStatus = 'FINISHED';
const meta = async (u, o = {}) => { u = String(u); const b = o.body, get = k => b && b.get ? b.get(k) : null; META.push({ u: u.replace(/access_token=[^&]+/, 'access_token=…'), body: b && b.get ? Object.fromEntries([...b.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : '[file]'])) : null });
  const R = (code, body) => ({ ok: code < 300, status: code, json: async () => body }); const key = Object.keys(bad).find(k => u.includes(k) && (!bad[k].when || bad[k].when(b))); if (key) return R(400, { error: { message: 'nope' } });
  if (u.includes('graph-video.facebook.com') && u.endsWith('/videos')) return R(200, { id: 'VID1' });
  if (/\/VID1\?fields=source,status/.test(u)) return R(200, vStatus === 'ready' ? { source: 'https://video.xx.fbcdn.net/v/VID1.mp4', status: { video_status: 'ready' } } : { status: { video_status: 'processing' } });
  if (/\/PAGE\/photos$/.test(u)) return R(200, get('published') === 'false' ? { id: 'PHOTOX' } : { id: 'PHOTO1', post_id: 'PAGE_P1' });
  if (/\/PHOTO(X|1)\?fields=images/.test(u)) return R(200, { images: [{ source: 'https://scontent.xx.fbcdn.net/PHOTO.jpg' }] });
  if (/\/IGU\/media$/.test(u)) return R(200, { id: get ? 'IGC' : 'IGC' });
  if (/rupload\.facebook\.com/.test(u)) return R(200, { success: true });
  if (/\/IGC\?fields=status_code/.test(u)) return R(200, { status_code: reelStatus });
  if (/\/IGU\/media_publish$/.test(u)) return R(200, { id: 'IGP' });
  if (/threads\.net\/v1\.0\/me\/threads$/.test(u)) return R(200, { id: 'THC' });
  if (/THC\?fields=status/.test(u)) return R(200, { status: 'FINISHED' });
  if (/threads_publish$/.test(u)) return R(200, { id: 'THP' });
  if (/api\.x\.com/.test(u)) return R(201, { data: { id: 'X1' } });
  return R(404, { error: { message: 'unknown ' + u } }); };
const D0 = { fetch: meta, wait: async () => {}, fb: { page: 'PAGE', tok: 'FBTOK', v: 'v24.0' }, ig: { user: 'IGU', tok: 'FBTOK', v: 'v24.0', kinds: '' }, th: { user: 'me', tok: 'THTOK' }, x: { key: 'a', secret: 'b', tok: 'c', tsec: 'd', kinds: 'recap' }, app: 'https://ironsilkweekly.com/desk/' };
let m = await Soc.mirror('📣 <b>Results</b>\nA &amp; B', img(), D0, { kind: 'recap' });
const vid = META.find(x => /graph-video/.test(x.u)), reel = META.find(x => /\/IGU\/media$/.test(x.u)), th = META.find(x => /me\/threads$/.test(x.u));
T('Facebook: a page video, the words and the credit as its description (the photo is not posted)', m.fb === true && m.video === true && m.fbId === 'VID1' && vid && vid.body.description.includes('📣 Results\nA & B') && /🎵 Music: SMURFIN & SURFIN \(Instrumental\) · Produced by RickeyTru$/.test(vid.body.description) && !META.some(x => /\/PAGE\/photos$/.test(x.u)), JSON.stringify(META.map(x => x.u)));
T('Instagram: a Reel from the file itself (Dec 25; it was Facebook\'s copy), shared to the feed, credit in the caption', m.ig === true && reel && reel.body.media_type === 'REELS' && reel.body.upload_type === 'resumable' && !reel.body.video_url && META.some(x => /rupload\.facebook\.com/.test(x.u)) && reel.body.share_to_feed === 'true' && /Produced by RickeyTru/.test(reel.body.caption) && !reel.body.image_url, JSON.stringify(reel));
T('Threads: the video, credit on the end, inside 500 characters', m.th === true && th && th.body.media_type === 'VIDEO' && th.body.video_url === 'https://video.xx.fbcdn.net/v/VID1.mp4' && /Produced by RickeyTru$/.test(th.body.text) && th.body.text.length <= 500, JSON.stringify(th));
T('X: still the words alone (it bills per post)', m.x === true);
META = []; reelStatus = 'ERROR'; m = await Soc.mirror('hello', img(), D0, { kind: 'recap' }); reelStatus = 'FINISHED';
const igPosts = META.filter(x => /\/IGU\/media$/.test(x.u));
T('…a refused Reel: Instagram gets the photo instead, from an unpublished page photo', m.ig === false || m.ig === true ? (igPosts.length === 4 && igPosts[0].body.media_type === 'REELS' && igPosts[0].body.upload_type === 'resumable' && igPosts[1].body.upload_type === 'resumable' /* Dec 25: the file once more, in a new box */ && igPosts[2].body.video_url === 'https://video.xx.fbcdn.net/v/VID1.mp4' && igPosts[3].body.image_url === 'https://scontent.xx.fbcdn.net/PHOTO.jpg' && META.some(x => /\/PAGE\/photos$/.test(x.u) && x.body.published === 'false')) : false, JSON.stringify(igPosts));
META = []; vStatus = 'processing'; const [m3, l3] = await quiet(() => Soc.mirror('hello', img(), D0, { kind: 'recap' })); vStatus = 'ready';
T('…the video\'s public copy not ready in time: Facebook keeps its video, Instagram still gets the file, Threads the photo', m3.fb === true && m3.video && m3.ig === true && m3.th === true && META.filter(x => /\/IGU\/media$/.test(x.u))[0].body.upload_type === 'resumable' && META.find(x => /me\/threads$/.test(x.u)).body.media_type === 'IMAGE' && l3.some(l => /public copy wasn't ready/.test(l)));
META = []; bad = { 'graph-video': {} }; const [m4] = await quiet(() => Soc.mirror('hello', img(), D0, { kind: 'recap' })); bad = {};
T('…Facebook won\'t take the video: the photo post, and Instagram and Threads from it, as before (no credit: no music in a photo)', m4.fb === true && !m4.video && META.some(x => /\/PAGE\/photos$/.test(x.u) && x.body.published === 'true' && !/Music:/.test(x.body.message)) && META.filter(x => /\/IGU\/media$/.test(x.u))[0].body.image_url && !/Music:/.test(META.find(x => /me\/threads$/.test(x.u)).body.text));
META = []; m = await Soc.mirror('goal', img(), D0, { kind: 'goal', only: 'fb' }); T('the reactions goal (Facebook only) goes up as a video too, and its id is the video\'s', m.fb === true && m.fbId === 'VID1' && !META.some(x => /IGU|threads/.test(x.u)) && !META.some(x => /fields=source/.test(x.u)));
META = []; m = await Soc.mirror('plain', { png: Buffer.from('P'), jpg: Buffer.from('J') }, D0, { kind: 'recap' });
T('a photo post (no video) goes exactly as before', m.fb && !m.video && META.some(x => /\/PAGE\/photos$/.test(x.u) && x.body.published === 'true') && META.filter(x => /\/IGU\/media$/.test(x.u))[0].body.image_url && !META.some(x => /graph-video|REELS/.test(JSON.stringify(x))));

/* ── the worker: every picture post through the video ── */
const Wk = await import(ROOT + '/autopilot/worker.mjs');
let clips = 0; const clip = async (im, c) => { clips++; return Object.assign(im, { mp4: MP4, music, card: c }); };
META = []; const pn = await Wk.postNow('welcome', { ...D0, render: async c => ({ png: Buffer.from('P'), jpg: Buffer.from('J'), card: c }), clip });
T('the worker hands every picture to the video maker (the welcome post went up as a video)', clips === 1 && pn && pn.fb === true && META.some(x => /graph-video/.test(x.u)), JSON.stringify(pn));
META = []; clips = 0; const pn2 = await Wk.postNow('welcome', { ...D0, render: async c => ({ png: Buffer.from('P'), jpg: Buffer.from('J'), card: c }) });
T('…a run with no video maker posts the photo, exactly as before', clips === 0 && pn2.fb === true && !META.some(x => /graph-video/.test(x.u)) && META.some(x => /\/PAGE\/photos$/.test(x.u)));
META = []; const pn3 = await Wk.postNow('welcome', { ...D0, render: async c => ({ png: Buffer.from('P'), jpg: Buffer.from('J'), card: c }), clip: async () => { throw new Error('ffmpeg exploded'); } });
T('…a video maker that blows up still leaves the photo to post', pn3.fb === true && META.some(x => /\/PAGE\/photos$/.test(x.u)));
const wsrc = readFileSync(ROOT + '/autopilot/worker.mjs', 'utf8');
T('…the Free 3 poster goes through it too, and the owner\'s X kit says "attach this video"', /img = await vidOf\(img, null, deps\)/.test(wsrc) && /attach this \$\{img && img\.mp4 \? 'video' : 'picture'\}/.test(wsrc));

/* ── the workflows ── */
const wf = readFileSync(ROOT + '/.github/workflows/tg-autopilot.yml', 'utf8'), sp = readFileSync(ROOT + '/.github/workflows/social-post.yml', 'utf8'), dv = readFileSync(ROOT + '/.github/workflows/daily-video.yml', 'utf8');
T('the autopilot gets ffmpeg (cached, never failing the run) and the video and music switches', /ffmpeg-static@5\.2\.0/.test(wf) && /actions\/cache@v4/.test(wf) && /continue-on-error: true\n\s+run: \|\n\s+D="\$HOME\/\.cache\/thedesk-ffmpeg"/.test(wf) && /POST_VIDEO: \$\{\{ vars\.POST_VIDEO \}\}/.test(wf) && /GDRIVE_SA_JSON: \$\{\{ secrets\.GDRIVE_SA_JSON \}\}/.test(wf) && /GDRIVE_FOLDER: \$\{\{ vars\.GDRIVE_FOLDER \}\}/.test(wf));
T('the welcome post and the daily video read the same Drive folder', /GDRIVE_SA_JSON/.test(sp) && /ffmpeg-static/.test(sp) && /GDRIVE_SA_JSON: \$\{\{ secrets\.GDRIVE_SA_JSON \}\}/.test(dv));
const stk = y => /- uses: actions\/checkout@v5\n\s+continue-on-error: true\n\s+with:\n\s+repository: \$\{\{ vars\.SOUNDTRACK_REPO \|\| github\.repository \}\}\n\s+ref: \$\{\{ vars\.SOUNDTRACK_REF \|\| 'soundtrack' \}\}\n\s+path: soundtrack\n\s+persist-credentials: false/.test(y);
T('the post videos read Chris\'s tracks from the soundtrack branch like the daily video: built-in token, no secret, never failing the run', stk(wf) && stk(sp) && stk(dv) && !/SOUNDTRACK_TOKEN|SOUNDTRACK_SYNC_TOKEN/.test(wf + sp));
T('the key never lands in a log line in the code', !/log\([^)]*(sa\.key|private_key|GDRIVE_SA_JSON)/.test(readFileSync(ROOT + '/autopilot/drive.mjs', 'utf8')));
console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
