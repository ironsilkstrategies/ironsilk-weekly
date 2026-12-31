/* TheDesk public app — offline shell. Pages and assets: network first, so a new deploy shows up at once; the cached
   copy only answers when the network can't. The picks feed, the slate and live scores always go to the network
   (the page keeps its own last good copy). */
const V = 'thedesk-shell-v174';
const SW = {picks:0,plans:0,founder:0,lines:0,logos:0,copies:0,early:0}; /*switches*/
const SHELL = ['./', 'index.html', 'guard.js?v=2', 'edge.js?v=3', 'app.css?v=97', 'app.js?v=166', 'pause.js?v=1', 'gates.js?v=1', 'plain.js?v=1', 'words.js?v=1', 'home.js?v=1', 'calls.js?v=1', 'story.js?v=1', 'pre3d-app.js?v=1', 'clean.js?v=1', 'pay.js?v=1', 'qpx.js?v=1', 'rooms.js?v=10', 'review.js?v=6', 'review.css?v=1', 'sweat.js?v=11', 'gl.js?v=1', 'gcgo.js?v=7', 'gcgo-app.js?v=1', 'late.js?v=1', 'lounge.js?v=2', 'merch.js?v=1', 'merch.css?v=1', 'sig.js?v=4', 'shadow.js?v=3', 'insignia.js?v=1', 'card.js?v=16', 'door.js?v=6', 'rec.js?v=2', 'studio.js?v=9', 'cotd.js?v=2', 'cotd-pick.js?v=2', 'bank.js?v=4', 'vip.js?v=5', 'member.js?v=10', 'fx.js?v=7', 'widget.html', 'widget.js?v=3', 'gamecast.js?v=9', 'gamecast-app.js?v=1', 'house-app.js?v=1', 'pre3d.js?v=2', 'marks.js?v=1', 'field3d.js?v=4', 'arena3d.js?v=3', 'house.js?v=2', 'floors.js?v=1', 'gamecast.css?v=1', 'pbox.js?v=3', 'wire.js?v=10', 'voice.js?v=5', 'chal-lib.js?v=1', 'privacy.html', 'terms.html', 'manifest.webmanifest', 'fonts/big-shoulders.woff2', 'fonts/franklin.woff2', 'fonts/franklin-italic.woff2', '../brand/badge-112.png', '../brand/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('thedesk-shell-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => widgetsAll())); });
/* v158 · a page always asks the site for its newest copy. The site lets a phone reuse a saved one for 10 minutes, so a fix could stay unseen even after
   closing the app and opening it again (Dec 26, 3:10 PM). Files with a version in their name don't need it. */
const fresh = r => r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }) : fetch(r);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname.endsWith('.json')) return;
  e.respondWith(fresh(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)).catch(() => {}); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

/* ── v88 · device alerts. The push service hands over the declarative message: Safari (iOS 18.4+) shows it by itself, even when iOS
   has put this worker away; everywhere else it lands here and is shown the same way. A tap opens the room it's about. ── */
const API = 'https://thedesk-chat.ironsilkstrategies.workers.dev';
const mine = async k => { try { const c = await caches.open('thedesk-mydesk'), r = await c.match(k); return r ? r.json() : null; } catch (e) { return null; } };
self.addEventListener('push', e => { let d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { d = { notification: { title: 'TheDesk', body: e.data ? e.data.text() : '' } }; }
  const n = d.notification || {}; if (!n.title) return;
  e.waitUntil((async () => {
    await self.registration.showNotification(n.title, { body: n.body || '', tag: n.tag || undefined, renotify: !!n.tag, icon: '../brand/icon-192.png', lang: n.lang || 'en-US', dir: n.dir || 'ltr', silent: !!n.silent, data: { url: n.navigate || './#today' } });
    if (n.app_badge != null && self.navigator && self.navigator.setAppBadge) { try { const b = +n.app_badge; if (b > 0) await self.navigator.setAppBadge(b); else await self.navigator.clearAppBadge(); } catch (er) { } }
    for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'push', kind: d.kind || '' });
    await widgetsAll(); })()); });
self.addEventListener('notificationclick', e => { e.notification.close(); const url = new URL((e.notification.data && e.notification.data.url) || './#today', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ type: 'go', url }); return c.focus(); } return self.clients.openWindow(url); })); });
/* the push service rotated this device's address: subscribe again with the same switches (the page left them in the cache) */
self.addEventListener('pushsubscriptionchange', e => { e.waitUntil((async () => { try { const A = (await mine('alerts.json')) || {}, base = A.api || API;
  const k = (await (await fetch(base + '/push/key')).json()).key, raw = Uint8Array.from(atob((k + '='.repeat((4 - k.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sub = e.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  await fetch(base + '/push/sub', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON(), prefs: A.prefs, tz: A.tz, desk: A.desk }) });
  if (e.oldSubscription) await fetch(base + '/push/unsub', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: e.oldSubscription.endpoint }) }); } catch (er) { } })()); });
/* ── v88 · the Windows 11 Widgets Board (installed from Edge): today's card through My Desk, refreshed on install, on resume and with each push ── */
const LG = { nfl: 'NFL', ncaaf: 'CFB', nba: 'NBA', ncaab: 'CBB', nhl: 'NHL', mlb: 'MLB' };
const clk = t => { const d = new Date(typeof t === 'number' ? t : Date.parse(t)); return isFinite(d) ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''; };
/* without a card (SW.picks off) the board shows the latest finals and the character that came closest on each */
const cday = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date(t));
async function finalsData(SP) { for (const ago of [0, 1, 2]) { const d = cday(Date.now() - ago * 864e5); let j = null; try { j = await (await fetch(API + '/acct/past?d=' + d)).json(); } catch (e) { } const G = ((j && j.games) || []).filter(g => g.fin && (!SP.length || SP.includes(g.sp))); if (G.length < (ago ? 1 : 3)) continue;
    const L = G.map(g => { const F = g.fin, b = Object.entries(g.sc || {}).filter(([, s]) => (s[0] > s[1]) === (F[0] > F[1])).map(([v, s]) => ({ v, s, off: Math.abs(s[0] - F[0]) + Math.abs(s[1] - F[1]) })).sort((x, y) => x.off - y.off)[0]; return b && { g, F, ...b }; }).filter(Boolean).sort((x, y) => x.off - y.off).slice(0, 3);
    return { title: ago ? 'Last night’s finals' : 'Today’s finals', rows: L.map((x, i) => { const [a, h] = x.g.game.split('@'); return { n: String(i + 1), line: `${a} ${x.F[0]}, ${h} ${x.F[1]}`, sub: `${LG[x.g.sp] || ''} · ${((j.cast || {})[x.v] || {}).name || x.v} called ${a} ${x.s[0]}, ${h} ${x.s[1]}`, tag: x.off ? `${x.off} OFF` : 'DEAD ON', color: 'Good' }; }), rec: '' }; }
  return { title: 'TheDesk', rows: [{ n: '', line: 'Open TheDesk for the finals and the characters', sub: '', tag: '', color: 'Default' }], rec: '' }; }
async function widgetData() { const D = (await mine('mydesk.json')) || {}, SP = D.sp || [], CH = D.ch || []; if (!SW.picks) return finalsData(SP); let P = null; try { P = await (await fetch(API + '/pulse')).json(); } catch (e) { }
  if (!P || !P.day) return { title: 'TheDesk · Today', rows: [{ n: '', line: 'The desk is getting today’s card ready', sub: '', tag: '', color: 'Default' }], rec: '' };
  const now = Date.now(), L = (P.picks || []).filter(x => (!SP.length || SP.includes(x.sp)) && (!CH.length || x.sealed || !(x.who || []).length || x.who.some(v => CH.includes(v))));
  const rows = L.map(x => x.sealed ? { n: 'No. ' + (x.i + 1), line: 'Sealed', sub: (LG[x.sp] || '') + ' · opens ' + clk(x.opens || (Date.parse(x.start) - 30 * 60e3)), tag: '🔒', color: 'Accent' }
    : { n: 'No. ' + (x.i + 1), line: x.pick + (x.price ? ' ' + (x.price > 0 ? '+' + x.price : '−' + Math.abs(x.price)) : ''), sub: String(x.game || '').replace('@', ' at ') + ' · ' + (LG[x.sp] || ''),
        tag: x.res === 'win' ? 'WIN' : x.res === 'loss' ? 'LOSS' : x.res === 'push' ? 'PUSH' : Date.parse(x.start) <= now ? 'LIVE' : clk(x.start), color: x.res === 'win' ? 'Good' : x.res === 'loss' ? 'Attention' : 'Default' });
  const R = P.rec || {}, day = new Date(P.day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return { title: `${day}’s Best ${(P.picks || []).length || 3}`, rows: rows.length ? rows : [{ n: '', line: 'No picks in your sports today', sub: '', tag: '', color: 'Default' }], rec: R.w || R.l ? `On the record: ${R.w}–${R.l}${R.pu ? '–' + R.pu : ''}, ${(R.u >= 0 ? '+' : '−') + Math.abs(+R.u || 0).toFixed(1)}u` : '' }; }
async function widgetPaint(w) { try { const t = await (await fetch(w.definition.msAcTemplate || 'widget/today.json')).text(); await self.widgets.updateByTag(w.definition.tag, { template: t, data: JSON.stringify(await widgetData()) }); } catch (e) { } }
async function widgetsAll() { if (!self.widgets || !self.widgets.matchAll) return; try { for (const w of await self.widgets.matchAll()) if (w.instances && w.instances.length) await widgetPaint(w); } catch (e) { } }
self.addEventListener('widgetinstall', e => e.waitUntil(widgetPaint(e.widget)));
self.addEventListener('widgetresume', e => e.waitUntil(widgetPaint(e.widget)));
self.addEventListener('widgetclick', e => { if (e.action === 'open') e.waitUntil(self.clients.openWindow('./#today')); });
self.addEventListener('periodicsync', e => { if (e.tag === 'widgets') e.waitUntil(widgetsAll()); });
