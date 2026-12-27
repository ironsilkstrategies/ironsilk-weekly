/* Dec 27 · the record lock (machine 3.5.130): a page without its saved history never publishes, and nothing, the machine or the robot,
   writes a public page that would lose the record. Replays Dec 26, 11:51 PM: 91-68 on the page, 0-0 on the device. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { JSDOM } = require('jsdom'); const W = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const T = (n, ok, d) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); };
const hist = n => Array.from({ length: n }, (_, i) => ({ d: '2026-12-' + String(i + 1).padStart(2, '0'), picks: [], note: 'é · −' }));
const REAL = process.env.GOOD_FEED ? JSON.parse(fs.readFileSync(process.env.GOOD_FEED, 'utf8')) : null, REALBAD = process.env.BAD_FEED ? JSON.parse(fs.readFileSync(process.env.BAD_FEED, 'utf8')) : null;
const GOOD = REAL || { v: 4, record: { w: 91, l: 68, pu: 0, u: -1.37, first: '2026-10-06' }, history: hist(29) };
const BAD = REALBAD || { v: 4, record: { w: 0, l: 0, pu: 0, u: 0, first: null }, history: [] };
const b64 = o => Buffer.from(JSON.stringify(o), 'utf8').toString('base64'), un = s => JSON.parse(Buffer.from(s, 'base64').toString('utf8'));
const P = 'public/picks.json', files = {}; let puts = [], big = false; const alerts = [], prompts = []; let answer = '';
function gh(u, o) { o = o || {}; u = String(u); const m = (o.method || 'GET').toUpperCase(), H = o.headers || {};
  const J = (st, b, raw) => Promise.resolve({ ok: st < 300, status: st, json: () => Promise.resolve(b), text: () => Promise.resolve(raw != null ? raw : JSON.stringify(b)) });
  const r = u.match(/repos\/([^/]+\/[^/?]+)(?:\/contents\/([^?]+))?/); if (!r) { if (m === 'POST') puts.push('POST ' + u); return J(404, {}); } const k = (/-site$/.test(r[1]) ? '' : 'LEGACY:') + (r[2] || ''); if (!r[2]) return J(200, {});
  if (m === 'GET') { if (!files[k]) return J(404, {}); if (/raw/.test(H.Accept || '')) return J(200, {}, Buffer.from(files[k], 'base64').toString('utf8')); return J(200, big ? { sha: 's', content: '' } : { sha: 's', content: files[k].replace(/(.{60})/g, '$1\n') }); }
  if (m === 'PUT') { files[k] = JSON.parse(o.body).content; puts.push(k); return J(200, {}); } return J(404, {}); }
let html = fs.readFileSync(path.join(W, 'nfl.html'), 'utf8').replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nfl.html', pretendToBeVisual: true, beforeParse(w) { w.__NO_GRADELOOP__ = true; w.__NO_SYNC_LOOP__ = true; w.fetch = gh; w.scrollTo = () => { }; w.alert = m => alerts.push(m); w.confirm = () => true; w.prompt = m => { prompts.push(m); return answer; }; w.localStorage.setItem('d4.setupDone', '1'); } }).window;
await new Promise(r => setTimeout(r, 2600));
try {
  w.eval(`set(LS.ghtoken,'github_pat_GOOD');window.__F=null;publicFeed=()=>JSON.parse(window.__F);pubSig=F=>JSON.stringify(F.record)+(F.history||[]).length;`);
  const dev = F => { w.__F = JSON.stringify(F); }, live = F => { files[P] = b64(F); puts = []; }, rec = () => { const R = un(files[P]).record; return R.w + '-' + R.l; };
  w.eval(`set(BEST5_KEY,{d:'x',locked:false,top3:[]})`);
  live(GOOD); dev(BAD); const a = await w.eval(`deskPublishPage('Update')`);
  T('Dec 26 replayed: the empty page is held', a.ok === false && a.held === true && rec() === '91-68', a.reason); T('…nothing was written at all', !puts.length, puts.join());
  T('…it says so on screen and in the health record', /Public page kept/.test((w.document.getElementById('deskToast') || {}).textContent || '') && /91-68/.test(w.eval(`(get('d4.pubstate',{})||{}).held`)));
  live(GOOD); await w.eval('publishAuto()'); T('the automatic publish is held the same way', rec() === '91-68' && !puts.length);
  const plus = JSON.parse(JSON.stringify(GOOD)); plus.record.w = 92; live(GOOD); dev(plus); const b = await w.eval(`deskPublishPage('Update')`); T('a normal publish goes through (92-68)', b.ok && rec() === '92-68'); T('…and the held note clears', !w.eval(`(get('d4.pubstate',{})||{}).held`));
  const less = JSON.parse(JSON.stringify(GOOD)); less.record.w = 90; less.record.l = 67; live(GOOD); dev(less); T('a corrected grade or two still publishes (90-67)', (await w.eval(`deskPublishPage('Update')`)).ok && rec() === '90-67');
  const old = JSON.parse(JSON.stringify(GOOD)); old.record.w = 70; live(GOOD); dev(old); T('a device far behind is held (70-68)', !(await w.eval(`deskPublishPage('Update')`)).ok && rec() === '91-68');
  const cut = JSON.parse(JSON.stringify(GOOD)); cut.history = cut.history.slice(0, 3); live(GOOD); dev(cut); T('the record right but the history gone: held', !(await w.eval(`deskPublishPage('Update')`)).ok);
  big = true; live(GOOD); dev(BAD); T('a page over 1 MB (GitHub leaves its content out) is still read and kept', !(await w.eval(`deskPublishPage('Update')`)).ok && rec() === '91-68'); dev(plus); T('…and a good one still goes out', (await w.eval(`deskPublishPage('Update')`)).ok); big = false;
  delete files[P]; puts = []; dev(BAD); T('a brand-new page (none live yet) can be published', (await w.eval(`deskPublishPage('Update')`)).ok);
  w.eval(`set(BEST5_KEY,{d:today(),locked:true,lockedAt:Date.now(),top3:[{sp:'nfl',game:'DEN@LAC',pick:'Over 41.5',price:-115,blend:.55,p:.55}],bySport:{},picks:[]})`);
  live(GOOD); dev(BAD); answer = ''; const c = await w.eval('publishPicks(true)'); T('the Publish button: held, says why, no archive page either', !c.ok && rec() === '91-68' && !puts.length && /Not published: the live page shows 91-68/.test(alerts.at(-1) || ''), alerts.at(-1));
  answer = 'yes'; await w.eval('publishPicks(true)'); T('…anything but REPLACE keeps the page', rec() === '91-68'); answer = 'REPLACE'; const e = await w.eval('publishPicks(true)'); T('…typing REPLACE puts it up on purpose', e.ok && rec() === '0-0');
  const n0 = prompts.length; live(GOOD); await w.eval('publishPicks(false)'); T('an automatic publish never asks', prompts.length === n0 && rec() === '91-68');
  w.D4_STORE = { ...(w.D4_STORE || {}), degraded: () => true }; live(GOOD); dev(plus); await w.eval('publishAuto()'); const d1 = await w.eval(`deskPublishPage('Update')`), d2 = await w.eval('deskCardPut(true)'), d3 = await w.eval('tgwHandOff({})');
  T('a page without its saved history publishes nothing: page, members\' card, robot', !d1.ok && d1.off && !d2.ok && d3.held && !puts.length, JSON.stringify([d1.ok, d1.off, d2.ok, d3.held, puts]));
  answer = 'REPLACE'; const n1 = prompts.length; await w.eval('publishPicks(true)'); T('…not even with REPLACE', prompts.length === n1 && rec() === '91-68');
} catch (e) { T('harness', false, e.stack); }
/* the robot */
process.env.TG_BOT_TOKEN = process.env.TG_BOT_TOKEN || 'x'; process.env.AUTOPILOT_KEY = process.env.AUTOPILOT_KEY || Buffer.alloc(32, 1).toString('base64');
const K = await import('./autopilot/worker.mjs'); const day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
const feed = R => ({ v: 4, today: { d: day, picks: [], props: [] }, record: R.record, history: R.history, characters: [] });
const st = R => ({ posts: { [day]: { d: day, feed: feed(R), st: {}, site: { repo: 'ironsilkstrategies/ironsilk-weekly-site', path: P, tok: 'x' } } } });
files[P] = b64(GOOD); puts = []; const r1 = await K.publishPublic(st(BAD), { fetch: gh }); T('robot: an empty copy is held', r1 === 0 && un(files[P]).record.w === 91 && !puts.includes(P));
const up = JSON.parse(JSON.stringify(GOOD)); up.record.w = 92; const r2 = await K.publishPublic(st(up), { fetch: gh }); T('robot: a normal update goes out', r2 === 1 && un(files[P]).record.w === 92);
T('build: the minified files carry the lock', /this page opened without your saved history/.test(fs.readFileSync(path.join(W, 'min/shared.js'), 'utf8')) && /pubStoreOff/.test(fs.readFileSync(path.join(W, 'min/desk-core.js'), 'utf8')) && /pubStoreOff/.test(fs.readFileSync(path.join(W, 'min/desk-guard.js'), 'utf8')));
console.log(`\n${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
