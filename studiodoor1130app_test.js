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
async function open(b, acct, me) {
  const ctx = await b.newContext({ ...pw.devices['iPhone 14'], serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = [];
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
  await p.goto('https://desk.test/desk/#today', { waitUntil: 'load' });
  return { p, errs, ctx, calls: () => meCalls };
}
const ME = (owner, name) => ({ name, owner, tickets: [], wallet: { bal: 0 }, inbox: { unread: 0, list: [] } });
(async () => {
  const b = await pw.chromium.launch();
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
    /* signed out: no button */
    const e = await open(b, null, null); await e.p.waitForSelector('#v-today .title', { timeout: 10000 });
    T('signed out: no Studio button', !(await e.p.$('[data-act="studio"]'))); await e.ctx.close();
  } catch (err) { T('test ran', false, err.stack); }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
