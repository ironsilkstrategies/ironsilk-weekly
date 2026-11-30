/* v99 · Nov 30, Chris: "I don't see it" (the 🎬 Studio button on Today). Today drew before the account answered, so the owner's button
   never showed until something else redrew the page. Now the saved sign-in remembers owner, and Today redraws once the account says
   so. Real browser, the repo's files, the account answering late. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const AT = Date.parse('2026-11-29T20:00:00Z'), H = 36e5;
const pk = { sp: 'nba', game: 'PHX@UTAH', pick: 'PHX ML', price: -200, p: 0.702, start: new Date(AT + 2 * H).toISOString(), calls: [] };
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: AT - 30 * 60e3, record: { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: '2026-11-29', lockedAt: AT - 5 * H, unlockMin: 30, props: [], picks: [pk] }, characters: [], founder: { tix: [] } };
async function open(b, acct, me, q) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block', permissions: ['camera', 'microphone'] }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message)));
  await p.addInitScript(a => { try { localStorage.setItem('tdp.intro', '1'); localStorage.setItem('tdp.guide', '1'); if (a) localStorage.setItem('tdp.acct', JSON.stringify(a)); } catch (e) { } }, acct);
  let meCalls = 0;
  await p.route('**/*', async r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(FEED) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') { const H0 = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H0, body: '' });
      if (u.pathname === '/acct/me' && me) { meCalls++; await new Promise(z => setTimeout(z, 1500)); return r.fulfill({ status: 200, headers: H0, contentType: 'application/json', body: JSON.stringify(me) }); }
      return r.fulfill({ status: 404, headers: H0, body: '{}' }); }
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + (q || '') + '#today', { waitUntil: 'load' });
  return { p, errs, ctx, calls: () => meCalls };
}
const ME = (owner, name) => ({ name, owner, tickets: [], wallet: { bal: 0 }, inbox: { unread: 0, list: [] } });
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  try {
    /* an owner signed in before the sign-in remembered owner: the account answers late, and the button still shows */
    const a = await open(b, { token: 't1', name: 'Tru', owner: false }, ME(true, 'Tru'));
    await a.p.waitForSelector('#v-today .title', { timeout: 10000 });
    const early = !!(await a.p.$('[data-act="studio"]'));
    const late = await a.p.waitForSelector('#v-today [data-act="studio"]', { timeout: 8000 }).then(() => true, () => false);
    const saved = await a.p.evaluate(() => JSON.parse(localStorage.getItem('tdp.acct') || '{}').owner);
    T('an owner whose saved sign-in predates the owner flag: the 🎬 Studio button shows once the account answers', !early && late && a.calls() >= 1, `early ${early} late ${late} calls ${a.calls()}`);
    T('and the saved sign-in now remembers owner', saved === true, saved);
    await a.p.click('#v-today [data-act="studio"]'); const opened = await a.p.waitForSelector('#studio', { timeout: 8000 }).then(() => true, () => false);
    T('the button opens Studio', opened);
    T('no page errors (late account)', !a.errs.length, a.errs.join(' | ')); await a.ctx.close();
    /* next visit: the saved sign-in says owner, so the button is there right away, before the account answers */
    const c = await open(b, { token: 't1', name: 'Tru', owner: true }, ME(true, 'Tru'));
    await c.p.waitForSelector('#v-today .title', { timeout: 10000 });
    T('the next visit shows the button right away, before the account answers', !!(await c.p.$('#v-today [data-act="studio"]')));
    await c.ctx.close();
    /* a member who isn't the owner never sees it, even with a stale owner flag the account corrects */
    const d = await open(b, { token: 't2', name: 'Sam', owner: true }, ME(false, 'Sam'));
    await d.p.waitForSelector('#v-today .title', { timeout: 10000 });
    const gone = await d.p.waitForFunction(() => !document.querySelector('#v-today [data-act="studio"]'), null, { timeout: 8000 }).then(() => true, () => false);
    T('a member the account says isn’t the owner loses the button once it answers', gone && (await d.p.evaluate(() => JSON.parse(localStorage.getItem('tdp.acct')).owner)) === false);
    await d.ctx.close();
    /* the camera (studio.js v2, Nov 30, Chris: "it still says felt and green"): with the microphone refused the camera still opens, silent;
       with the camera refused the message names it and says to reload */
    const cam = async (mode) => { const x = await open(b, { token: 't1', name: 'Tru', owner: true }, ME(true, 'Tru'));
      await x.p.evaluate(m => { const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__gum = [];
        navigator.mediaDevices.getUserMedia = c => { window.__gum.push(!!c.audio); const deny = m === 'nocam' || (m === 'nomic' && c.audio);
          if (deny) { const e = new Error('denied'); e.name = 'NotAllowedError'; return Promise.reject(e); }
          const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; cv.getContext('2d').fillRect(0, 0, 64, 64); return Promise.resolve(cv.captureStream(5)); }; }, mode);
      await x.p.click('#v-today [data-act="studio"]'); await x.p.waitForSelector('#studio .st-bgb', { timeout: 8000 });
      for (let i = 0; i < 3 && !(await x.p.evaluate(() => window.__gum.length)); i++) { await x.p.click('#studio .st-bgb'); await x.p.waitForTimeout(400); }
      await x.p.waitForTimeout(500);
      const r = await x.p.evaluate(() => ({ bg: document.querySelector('#studio .st-bgb').textContent, toast: document.querySelector('#studio .st-toast').textContent, cam: document.getElementById('studio').classList.contains('cam'), gum: window.__gum }));
      await x.ctx.close(); return r; };
    const m1 = await cam('nomic');
    T('microphone refused: the camera still opens, and Studio says the takes will be silent', m1.bg === 'Camera' && m1.cam && /no sound/.test(m1.toast) && m1.gum.includes(false), JSON.stringify(m1));
    const m2 = await cam('nocam');
    T('camera refused: Studio stays on felt and says the phone blocked it and to reload after allowing it', m2.bg === 'Felt' && !m2.cam && /blocked the camera/.test(m2.toast) && /reload/.test(m2.toast), JSON.stringify(m2));
    /* v100 · Studio is the owner's only (Nov 30, Chris: "solely used by me ... not the subscribers") */
    const g1 = await open(b, { token: 't2', name: 'Sam', owner: false }, ME(false, 'Sam'), '?studio=1');
    await g1.p.waitForSelector('#v-today .title', { timeout: 10000 }); await g1.p.waitForTimeout(2500);
    T('a subscriber opening ?studio=1 gets no Studio, and the link is cleaned up', !(await g1.p.$('#studio')) && !/studio=1/.test(g1.p.url()), g1.p.url()); await g1.ctx.close();
    const g2 = await open(b, null, null, '?studio=1'); await g2.p.waitForSelector('#v-today .title', { timeout: 10000 }); await g2.p.waitForTimeout(800);
    T('signed out, ?studio=1 opens nothing', !(await g2.p.$('#studio'))); await g2.ctx.close();
    const g3 = await open(b, { token: 't1', name: 'Tru', owner: false }, ME(true, 'Tru'), '?studio=1');
    T('the owner on an older sign-in: ?studio=1 opens once the account says owner', await g3.p.waitForSelector('#studio', { timeout: 8000 }).then(() => true, () => false)); await g3.ctx.close();
    const g4 = await open(b, { token: 't1', name: 'Tru', owner: true }, ME(true, 'Tru'));
    await g4.p.waitForSelector('#v-today .title', { timeout: 10000 });
    await g4.ctx.close();
    /* v3 mic (Nov 30, Chris: the take "played back with no audio"): every take records the voice, felt included; the playback isn't muted */
    const take = async (mode) => { const x = await open(b, { token: 't1', name: 'Tru', owner: true }, ME(true, 'Tru'), '?studio=1');
      /* the iPhone (v4, Chris's screenshot: "InvalidStateError"): the effects leave the audio session on 'ambient', and Safari refuses the
         microphone in that mode; 'split' also refuses a microphone asked for on its own beside a live camera */
      if (mode === 'ios' || mode === 'split') await x.p.evaluate((md) => { const S = { type: 'ambient', log: [] }; window.__as = S;
        Object.defineProperty(navigator, 'audioSession', { configurable: true, value: { get type() { return S.type; }, set type(v) { S.type = v; S.log.push(v); } } });
        const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__gum2 = [];
        navigator.mediaDevices.getUserMedia = c => { window.__gum2.push(`${c.video ? 'v' : ''}${c.audio ? 'a' : ''}:${S.type}`);
          const camLive = md === 'split' && window.__camLive;
          if (c.audio && (['ambient', 'playback', 'transient'].includes(S.type) || (camLive && !c.video))) { const e = new Error('bad state'); e.name = 'InvalidStateError'; return Promise.reject(e); }
          return real(c).then(st => { if (md === 'split' && c.video && !c.audio) window.__camLive = true; return st; }); }; }, mode);
      if (mode === 'split') { await x.p.waitForSelector('#studio [data-st="bg"]', { timeout: 8000 });
        await x.p.evaluate(() => { window.__as.type = 'auto'; const real = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = c => c.video && c.audio && !window.__camLive ? Promise.reject(Object.assign(new Error('x'), { name: 'NotReadableError' })) : real(c); });
        for (let i = 0; i < 3; i++) { const lab = await x.p.$eval('#studio [data-st="bg"]', e => e.textContent); if (/Camera/.test(lab)) break; await x.p.click('#studio [data-st="bg"]'); await x.p.waitForTimeout(400); } }
      if (mode === 'nomic') await x.p.evaluate(() => { const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = c => { if (c.audio) { const e = new Error('denied'); e.name = 'NotAllowedError'; return Promise.reject(e); } return real(c); }; });
      await x.p.waitForSelector('#studio [data-st="rec"]', { timeout: 8000 });
      await x.p.click('#studio [data-st="rec"]'); await x.p.waitForSelector('#studio.recording', { timeout: 8000 });
      const mic = await x.p.$eval('#studio .st-mic', e => ({ text: e.textContent, shown: getComputedStyle(e).display !== 'none' }));
      await x.p.waitForTimeout(2500); await x.p.click('#studio [data-st="rec"]');
      await x.p.waitForSelector('#studio .st-sheet.on video', { timeout: 10000 });
      const r = await x.p.evaluate(async () => { const sh = document.querySelector('#studio .st-sheet'), v = sh.querySelector('video'); v.muted = false;
        try { await v.play(); } catch (e) { } await new Promise(z => setTimeout(z, 1500));
        return { audio: sh.dataset.audio, mutedAttr: v.hasAttribute('muted'), decoded: v.webkitAudioDecodedByteCount || 0, text: sh.textContent, toast: document.querySelector('#studio .st-toast').textContent,
          as: window.__as ? window.__as.type : null, gum: window.__gum2 || [], bg: (document.querySelector('#studio [data-st="bg"]') || {}).textContent || '' }; });
      let after = null; if (mode === 'ios') { await x.p.click('#studio [data-st="close"]'); await x.p.waitForTimeout(300); after = await x.p.evaluate(() => window.__as.type); }
      await x.ctx.close(); return { mic, after, ...r }; };
    const k1 = await take('felt');
    T('a take on the felt now records the microphone: MIC ON shows while recording, and the saved take has sound', k1.mic.shown && k1.mic.text === 'MIC ON' && k1.audio === '1' && k1.decoded > 0, JSON.stringify(k1));
    T('the take’s playback on the sheet isn’t muted', !k1.mutedAttr);
    const k2 = await take('nomic');
    T('microphone refused: MIC OFF shows, the message says so, and the sheet says the take has no sound', k2.mic.text === 'MIC OFF' && /microphone is blocked/.test(k2.toast + k2.text) && /no sound/.test(k2.text) && k2.audio === '0', JSON.stringify(k2));
    const k3 = await take('ios');
    T('iPhone with the effects on (audio session ambient): Studio switches it to auto, the mic opens, and the take has sound', k3.mic.text === 'MIC ON' && k3.audio === '1' && k3.decoded > 0 && k3.as === 'auto' && k3.gum.every(g => !/a:ambient/.test(g)), JSON.stringify(k3));
    T('closing Studio puts the effects’ audio setting back', k3.after === 'ambient', k3.after);
    const k4 = await take('split');
    T('camera already on with no sound, and the mic refused on its own: camera and mic are asked for together and the take has sound', /Camera/.test(k4.bg) && k4.mic.text === 'MIC ON' && k4.audio === '1' && k4.decoded > 0 && k4.gum.includes('va:auto'), JSON.stringify(k4));
    /* signed out: no button */
    const e = await open(b, null, null); await e.p.waitForSelector('#v-today .title', { timeout: 10000 });
    T('signed out: no Studio button', !(await e.p.$('[data-act="studio"]'))); await e.ctx.close();
  } catch (err) { T('test ran', false, err.stack); }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
