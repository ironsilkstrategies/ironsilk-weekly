/* TheDesk · THE TOP EDGE, shared by the public app and the machine. Dec 26, 1:38 PM, Chris: "the top of the screen on certain menus where
   the close x is blurred … require me to turn my screen sideways to close them … I need a fix that stops that from happening".
   What the phone does: iOS 27 draws its own blur over the top of an app opened from the Home Screen. It covers the clock's strip and about
   44 points BELOW it, and only while the phone is upright (WebKit bug 301994; his screenshot shows it ending about 90 points down, where the
   clock's strip is 47). No page can blur-proof a button in there, and under the clock itself a tap never reaches the page.
   So one rule for every menu in both apps, and this file holds it:
   · --edge-top  how far down the phone's strip and its blur reach. Nothing you tap starts above it. (0 in a browser tab, on a computer, sideways.)
   · --edge-pad  the same with a little air, never less than 14 px: the top padding of a full-screen room, and where its ✕ rests.
   · --edge-bot  what covers the bottom: the home bar, and the machine's dock where it shows (desk-dock.js sets that).
   · .edge-bar   holds a ✕ that stays put while the room scrolls under it.   · .edge-x  the ✕ itself: 44 px, solid, sharp.
   A second way out of every sheet and room: pull it down from its top (or Esc on a keyboard). Neither closes one that holds something
   you've typed. Nothing here can switch the phone's blur off: iOS lets a page do that only when its icon was added with another status-bar
   style than ours, and our icons keep the style they were added with. Apple shrank the blur in iOS 27.3 (Dec 14, 2026).
   · the plain strip  (3:24 PM the same day) since the blur stays, nothing is left in it to smear: whatever scrolls up there goes behind a strip in the
   page's own colour. The public app's Slate and Today have .statusband, every full-screen room .edge-bar::before,
   the other pages #edgeCap (the machine's header starts below it). It fades in with the first 28 px of scrolling, so nothing changes until you scroll.
   A phone can hold a page that's older than the scripts it loads (3:10 PM the same day: his page came from before this file, the share screen from
   after it, and the ✕ landed small in the corner). So shared.js and desk-socials.js bring this file in themselves when the page didn't.
   edge1226_test.mjs fails when a menu is added that doesn't follow this. */
(function () {
  if (window.TDEdge) return;
  var root = document.documentElement, sub = false, app = false;
  try { sub = window.top !== window; } catch (e) { sub = true; }
  try { app = navigator.standalone === true && !sub; } catch (e) { }
  if (app) root.classList.add('ios-app'); if (sub) root.classList.add('edge-sub');
  var st = document.createElement('style'); st.id = 'edgeCss';
  st.textContent = ':root{--edge-top:env(safe-area-inset-top,0px);--edge-bot:env(safe-area-inset-bottom,0px);--edge-pad:max(14px,calc(var(--edge-top) + 4px))}' +
    'html.ios-app{--edge-top:calc(env(safe-area-inset-top,0px) + min(env(safe-area-inset-top,0px),44px))}' +
    'html.edge-sub{--edge-top:0px}' +   /* a page inside another page: the outer one already keeps clear */
    '.edge-bar{position:sticky;top:var(--edge-pad);z-index:60;height:0;margin:0;padding:0;display:flex;justify-content:flex-end;align-items:flex-start;pointer-events:none}' +
    '.edge-bar.s{top:8px}.edge-bar>*{pointer-events:auto}' +
    'button.edge-x{-webkit-appearance:none;appearance:none;box-sizing:border-box;flex:none;display:grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;margin:0;padding:0;' +
    'border-radius:50%;border:1px solid rgba(255,255,255,.26);background:#171c23;color:#fff;font:700 17px/1 system-ui,sans-serif;letter-spacing:0;text-transform:none;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.5);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    'button.edge-x.wide{width:auto;padding:0 16px;border-radius:22px;font-size:14px}' +
    'button.edge-x:focus-visible{outline:2px solid #F2D067;outline-offset:2px}' +
    '@media (orientation:portrait){html.ios-app .statusband{height:var(--edge-top)}html.ios-app .statusband::after{background-position:0 calc(-1 * var(--edge-top))}}' +
    '@keyframes edgeCap{from{opacity:0}to{opacity:1}}' +
    '@supports (animation-timeline:scroll()){@media (orientation:portrait){html.ios-app .edge-bar:not(.s)::before,html.ios-app #edgeCap{content:"";display:block;pointer-events:none;height:calc(var(--edge-top) + 22px);' +
    'background:linear-gradient(var(--edge-cap,#0a0e13) calc(100% - 22px),transparent);opacity:0;animation:edgeCap linear both;animation-timeline:scroll(nearest);animation-range:0 28px}' +
    'html.ios-app .edge-bar:not(.s)::before{position:absolute;z-index:-1;left:50%;margin-left:-50vw;width:100vw;top:calc(-1 * var(--edge-pad))}' +
    '#obsLayer{--edge-cap:#060a12}#deckLayer,#sweatLayer{--edge-cap:#0b0f14}' +
    'html.ios-app #edgeCap{position:fixed;left:0;right:0;top:0;z-index:35;animation-timeline:scroll(root)}html.ios-app #edgeCap.hd{z-index:1000;height:var(--edge-top);background:var(--edge-cap)}}}';
  (document.head || root).appendChild(st);

  /* every close button in both apps wears one of these */
  var X = '.edge-x,.cs-x,.fs-x,.how-x,.st-x';
  var vis = function (e) { return !!(e && e.isConnected && e.getClientRects().length); };
  /* something typed and not sent yet: only its own buttons may close it */
  function dirty(el) { return [].some.call(el.querySelectorAll('textarea,input,[contenteditable="true"]'), function (f) {
    if (f.tagName === 'INPUT' && !/^(text|search|url|tel|email|number|password|)$/.test(f.getAttribute('type') || '')) return false;
    if (f.isContentEditable) return !!f.textContent.trim() && f === document.activeElement;
    return f.type !== 'search' && f.value !== f.defaultValue && !!f.value.trim(); }); }
  /* the sheet or room a point is in: the nearest pinned box that has a ✕ of its own */
  function layer(n) { for (; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) { if (getComputedStyle(n).position !== 'fixed') continue; var x = n.querySelector(X); if (vis(x)) return { el: n, x: x }; } return null; }
  function top() { var best = null, bz = -1; [].forEach.call(document.querySelectorAll(X), function (x) { if (!vis(x)) return; var L = layer(x); if (!L) return; var z = +getComputedStyle(L.el).zIndex || 0; if (z >= bz) { bz = z; best = L; } }); return best; }
  function close(L) { if (!L) return false; if (!vis(L.x)) L.x = L.el.querySelector(X);   /* the room repainted meanwhile */
    if (!vis(L.x) || dirty(L.el)) return false; L.x.click(); return true; }

  /* pull down to close: only from its top row (a flick up to the start of a long room must not close it), only when nothing under the finger is scrolled, never on a control that drags */
  var T = null;
  document.addEventListener('touchstart', function (e) { T = null; if (!e.touches || e.touches.length !== 1) return; var t = e.touches[0], n = e.target; if (!n || !n.closest) return;
    if (n.closest('textarea,input,select,canvas,video,iframe,[contenteditable="true"],[data-noswipe],.st-stage')) return; var L = layer(n); if (!L || t.clientY > L.x.getBoundingClientRect().bottom + 40) return;
    for (var p = n, S = []; p && p !== L.el.parentElement; p = p.parentElement) { if (p.scrollTop > 0) return; if (p.scrollHeight > p.clientHeight + 1) S.push(p); }
    T = { L: L, S: S, x: t.clientX, y: t.clientY, at: Date.now() }; }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (T && (!e.touches || e.touches.length !== 1)) T = null; }, { passive: true });
  document.addEventListener('touchcancel', function () { T = null; }, { passive: true });
  document.addEventListener('touchend', function (e) { var G = T; T = null; if (!G || !e.changedTouches || !e.changedTouches.length) return; var t = e.changedTouches[0], dy = t.clientY - G.y, dx = Math.abs(t.clientX - G.x);
    if (dy < 110 || dx > dy * .5 || Date.now() - G.at > 1200 || G.S.some(function (s) { return s.scrollTop > 0; })) return; close(G.L); }, { passive: true });

  /* Esc: the room on top, unless its own Esc already closed it */
  var K = null;
  document.addEventListener('keydown', function (e) { K = e.key === 'Escape' ? top() : null; }, true);
  window.addEventListener('keydown', function (e) { var L = K; K = null; if (e.key !== 'Escape' || !L || e.defaultPrevented || !L.el.isConnected || !L.x.matches('.edge-x')) return; close(L); });

  /* every page but the public app's (it has its band) gets a strip in the page's own colour. On the machine's it lies over the header's empty top, so the
     sport tabs go behind it too */
  function cap() { if (!app || document.getElementById('edgeCap') || document.querySelector('.statusband')) return; var h = document.querySelector('body>header');
    var c = ''; [document.body, root].forEach(function (e) { var k = getComputedStyle(e).backgroundColor; if (!c && k && !/, 0\)$|^transparent$/.test(k)) c = k; });
    var d = document.createElement('div'); d.id = 'edgeCap'; if (h && getComputedStyle(h).position === 'sticky') d.className = 'hd'; d.setAttribute('aria-hidden', 'true'); d.style.setProperty('--edge-cap', c || '#000'); document.body.appendChild(d); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cap); else cap();

  window.TDEdge = { app: app, dirty: dirty, close: function () { return close(top()); } };
})();
