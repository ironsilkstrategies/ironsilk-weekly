/* machine v3.5.62 · NEW BUILDS LAND ON THEIR OWN. Dec 6, 8:14 PM, Chris: "Ok my machine is stuck on .58 version so what's the issue".
   The header's BUILD tag was typed into each sport page and stayed at v3.5.58 through 3.5.59, .60 and .61, and nothing told an open
   home-screen app that a newer build was out. This checks the tag now comes from DESK_VER, build.json matches shared.js, the update
   check moves a just-opened page and offers a bar on one in use, stays out of relay hops and background frames, never loops, and that
   Hard reload no longer wipes the public app's caches or its alert service worker. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 400))); };
const SH = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
const VER = (SH.match(/PAGE_BUILD='(\d{8}[a-z]+)',DESK_VER='([\d.]+)'/) || []).slice(1);
const i0 = SH.indexOf('/* ══ v3.5.62 · NEW BUILDS LAND ON THEIR OWN'), i1 = SH.indexOf('function doSportSwitch(');
const BLOCK = SH.slice(i0, i1);
const h0 = SH.indexOf('async function hardReload(){'), h1 = SH.indexOf('function saveGhSettings(');
const HARD = SH.slice(h0, h1);

function el(id) { return { id, textContent: '', style: {}, innerHTML: '', remove() { this.removed = true; }, listeners: {}, addEventListener(t, f) { this.listeners[t] = f; } }; }
function box(o) {
  o = o || {};
  const store = Object.assign({}, o.store || {}), timers = [], intervals = [], docL = {}, winL = {}, nav = [], fetched = [];
  const tag = el('buildTag'), appended = [];
  const document = { readyState: 'complete', hidden: false, getElementById: id => id === 'buildTag' ? tag : appended.find(d => d.id === id && !d.removed) || null,
    createElement: () => el(''), body: { appendChild: d => appended.push(d) }, addEventListener: (t, f) => { docL[t] = f; } };
  const location = { protocol: 'https:', pathname: '/nfl.html', search: o.search == null ? '?b=20261206c&deck=1&snap=1' : o.search,
    replace: u => nav.push(u) };
  const window = { addEventListener: (t, f) => { winL[t] = f; } }; window.top = window;
  const ctx = { console, Math, JSON, Date, Object, Array, String, Number, RegExp, Promise, encodeURIComponent,
    PAGE_BUILD: o.page || VER[0], DESK_VER: VER[1], deskTyping: () => !!o.typing, document, location, window,
    navigator: { onLine: true }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, setInterval: (f, ms) => { intervals.push({ f, ms }); return intervals.length; },
    fetch: async u => { fetched.push(u); return { ok: true, json: async () => (o.remote || { build: VER[0], ver: VER[1] }) }; } };
  vm.createContext(ctx);
  const src = BLOCK.replace(/^const /gm, 'var ').replace(/\bconst (BUILDCHK|buildNewer)=/g, 'var $1=');
  vm.runInContext(src, ctx);
  if (o.age) vm.runInContext('BUILDCHK.t0=Date.now()-' + o.age, ctx);
  return { ctx, store, timers, intervals, docL, winL, nav, fetched, tag, appended };
}
/* v3.5.63 · the next build after whatever shared.js carries now (b → c, z → za), so a version bump never turns "newer" into "the same" */
const bumpB = b => { const m = String(b).match(/^(\d{8})([a-z]+)$/); if (!m) return b + 'a'; const s = m[2], z = s.slice(-1); return m[1] + (z === 'z' ? s + 'a' : s.slice(0, -1) + String.fromCharCode(z.charCodeAt(0) + 1)); };
const NEXT = { build: bumpB(VER[0]), ver: '9.9.9' };

(async () => {
  try {
    T('shared.js carries PAGE_BUILD and DESK_VER', VER.length === 2, VER);
    T('the build-check block and hardReload are found', i0 > 0 && i1 > i0 && h0 > 0 && h1 > h0);
    /* 1 · the tag comes from DESK_VER */
    { const B = box(); T('the header tag is written from DESK_VER on load', B.tag.textContent === 'BUILD v' + VER[1], B.tag.textContent);
      T('it checks on open, on coming back to the screen, and every 15 minutes', B.timers.some(t => t.ms === 1500) && typeof B.docL.visibilitychange === 'function' && typeof B.winL.pageshow === 'function' && B.intervals.some(t => t.ms === 15 * 60e3)); }
    /* 2 · build order */
    { const B = box(), n = B.ctx.buildNewer;
      T('a later day is newer', n('20261207a', '20261206f') && !n('20261206f', '20261207a'));
      T('a later letter is newer, and aa follows z', n('20261207b', '20261207a') && n('20261207aa', '20261207z'));
      T('the same build is not newer, nor is junk', !n('20261207a', '20261207a') && !n('<script>', '20261207a') && !n(null, '20261207a') && !n(42, '20261207a')); }
    /* 3 · same build: nothing happens */
    { const B = box(); const r = await B.ctx.buildCheck('load');
      T('same build: no move, no bar', r === null && !B.nav.length && !B.appended.length && B.fetched.length === 1 && /^build\.json\?t=\d+$/.test(B.fetched[0]), B.fetched); }
    /* 4 · a just-opened page moves at once, to the same sport, fresh tag, extras kept */
    { const B = box({ remote: NEXT }); await B.ctx.buildCheck('load');
      T('a page opened seconds ago moves to the new build', B.nav.length === 1 && B.nav[0] === '/nfl.html?b=' + NEXT.build + '&deck=1', B.nav);
      const J = JSON.parse(B.store['d4.buildjump'] || 'null'); T('…and notes the jump so it never loops', J && J.to === NEXT.build && J.from === VER[0]); }
    /* 5 · a page in use gets the bar, never a surprise reload */
    { const B = box({ remote: NEXT, age: 5 * 60e3 }); await B.ctx.buildCheck('wake');
      const bar = B.appended.find(d => d.id === 'buildBar');
      T('a page in use gets the gold bar, no reload', !B.nav.length && !!bar && /Build v9\.9\.9 is ready/.test(bar.innerHTML) && /data-a="go"/.test(bar.innerHTML) && /data-a="later"/.test(bar.innerHTML));
      await B.ctx.buildCheck('tick'); T('a second check inside a minute doesn\'t ask again', B.fetched.length === 1);
      bar.listeners.click({ target: { getAttribute: () => 'later' } });
      T('Later hides it', bar.removed === true && !B.nav.length);
      vm.runInContext('BUILDCHK.last=0', B.ctx); await B.ctx.buildCheck('wake');
      T('…and it stays hidden for that build', B.appended.filter(d => d.id === 'buildBar').length === 1);
      const B2 = box({ remote: NEXT, age: 5 * 60e3 }); await B2.ctx.buildCheck('wake'); B2.appended[0].listeners.click({ target: { getAttribute: () => 'go' } });
      T('Update moves to the new build', B2.nav[0] === '/nfl.html?b=' + NEXT.build + '&deck=1', B2.nav); }
    /* 6 · while typing: bar, not reload */
    { const B = box({ remote: NEXT, typing: true }); await B.ctx.buildCheck('load');
      T('a box with the keyboard: no reload even on a fresh page', !B.nav.length && B.appended.length === 1); }
    /* 7 · tried this build minutes ago and still old (stale copy): no loop */
    { const B = box({ remote: NEXT, store: { 'd4.buildjump': JSON.stringify({ to: NEXT.build, ts: Date.now() - 60e3 }) } }); await B.ctx.buildCheck('load');
      T('just tried that build and still here: no second jump, the bar instead', !B.nav.length && B.appended.length === 1); }
    /* 8 · relay hops and background frames stay out of it */
    for (const q of ['?bg=1&eval=1&chain=1&v=1', '?evaldone=1&v=1', '?loaddone=1&v=1']) {
      const B = box({ remote: NEXT, search: q }); const r = await B.ctx.buildCheck('load');
      T('relay ' + q.slice(0, 14) + ': no check, no move', r === null && !B.nav.length && !B.fetched.length); }
    { const B = box({ remote: NEXT, search: '?bg=1' }); T('a background frame never sets up the check', !B.timers.length && !B.intervals.length); }
    { const B = box({ remote: NEXT }); vm.runInContext('window.__RELAY_LEAVING=Date.now()', B.ctx); await B.ctx.buildCheck('load');
      T('a page already leaving on a relay hop: no move', !B.nav.length && !B.fetched.length); }
    { const B = box({ remote: NEXT }); B.ctx.document.hidden = true; await B.ctx.buildCheck('load'); T('a hidden page waits', !B.fetched.length); }
    { const B = box({ remote: { build: 'evil', ver: '<img src=x onerror=alert(1)>' }, age: 5 * 60e3 }); await B.ctx.buildCheck('wake');
      T('a bad build.json is ignored', !B.nav.length && !B.appended.length); }
    { const B = box({ remote: { build: NEXT.build, ver: '3.5.<b>99' }, age: 5 * 60e3 }); await B.ctx.buildCheck('wake');
      T('the version shown is digits and dots only', /Build v3\.5\.99 is ready/.test(B.appended[0].innerHTML) && !/<b>/.test(B.appended[0].innerHTML)); }
    /* 9 · hardReload keeps the public app's things */
    { const deleted = [], unreg = []; let went = '';
      const ctx = { PAGE_BUILD: VER[0], buildNewer: box().ctx.buildNewer, encodeURIComponent, JSON, Date, Promise, window: {}, location: { pathname: '/nfl.html', set href(u) { went = u; } },
        caches: { keys: async () => ['thedesk-shell-v125', 'thedesk-mydesk', 'machine-old'], delete: async k => deleted.push(k) },
        navigator: { serviceWorker: { getRegistrations: async () => [{ scope: 'https://ironsilkweekly.com/desk/', unregister: async () => unreg.push('desk') }, { scope: 'https://ironsilkweekly.com/snap/', unregister: async () => unreg.push('snap') }] } },
        fetch: async () => ({ ok: true, json: async () => NEXT }) };
      ctx.window.caches = ctx.caches; ctx.caches = ctx.caches; vm.createContext(ctx); vm.runInContext(HARD.replace("'caches' in window", 'true').replace("'serviceWorker' in navigator", 'true'), ctx); await ctx.hardReload();
      T('Hard reload keeps the public app\'s caches', JSON.stringify(deleted) === '["machine-old"]', deleted);
      T('…and its service worker (device alerts); only the machine\'s own goes', JSON.stringify(unreg) === '["snap"]', unreg);
      T('…and lands on the newest build with a fresh tag', new RegExp('^/nfl\\.html\\?b=' + NEXT.build + '&refresh=\\d+$').test(went), went); }
    /* 10 · the files agree */
    const bj = JSON.parse(fs.readFileSync(path.join(W, 'build.json'), 'utf8'));
    T('build.json names this build', bj.build === VER[0] && bj.ver === VER[1], JSON.stringify(bj));
    T('build.sh writes build.json from shared.js', /> build\.json/.test(fs.readFileSync(path.join(W, 'build.sh'), 'utf8')));
    const fd = fs.readFileSync(path.join(W, 'TheDesk.html'), 'utf8');
    T('the front door routes with this build', (fd.match(/var BUILD='(\w+)'/) || [])[1] === VER[0] && !fd.includes("'20261206f'"));
    ['nfl', 'cfb', 'nba', 'ncaab', 'nhl', 'mlb'].forEach(p => { const h = fs.readFileSync(path.join(W, p + '.html'), 'utf8');
      const vs = [...new Set((h.match(/\?v=(\d{8}[a-z]+)/g) || []).map(x => x.slice(3)))];
      T(p + '.html: one build on every script, the tag has an id and reads this version', vs.length === 1 && vs[0] === VER[0] && h.includes('id="buildTag">BUILD v' + VER[1] + '<'), vs); });
    const mn = fs.readFileSync(path.join(W, 'min/shared.js'), 'utf8');
    T('min/shared.js carries the check and this version', /buildCheck/.test(mn) && (mn.includes('DESK_VER="' + VER[1] + '"') || mn.includes("DESK_VER='" + VER[1] + "'")));
  } catch (e) { T('ran', false, e.stack); }
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
