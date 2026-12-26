/* TheDesk public app · v130 · THE RESTART CATCHER. Dec 13, 7:23 PM, Chris: "I was on my friends phone on his account and it kept
   restarting … same problem we used to have on the machine". The app has no code that reloads itself (only the ↻ Restart button), so a
   page that comes back on its own is the phone closing it and opening it again; an iPhone does that when a page runs out of memory.
   This file runs before everything else, as a plain script in the page's head:
   · every open page notes it's alive every 2 seconds; leaving, reloading or switching away notes a clean exit;
   · a page that stopped noting without a clean exit was closed by the phone: that's a restart, kept on this phone (last 20, 7 days),
     with the screen it was on and how long it had been open;
   · two restarts inside 5 minutes turn on light mode for 30 minutes: no blur, no foil, no particles, no animations (app.css .lite,
     fx.js calm), so the page needs far less memory. ?lite=1 turns it on by hand.
   The app's footer shows this phone's restarts (tdpRestartLine), so a restart can be traced to its screen. Nothing leaves the phone. */
(function () {
  var ls; try { ls = window.localStorage; ls.getItem('x'); } catch (e) { return; }
  var HB = 'tdp.hb', RS = 'tdp.restarts', LT = 'tdp.lite', BEAT = 2000, FRESH = window.__TDP_FRESH_MS || 20000, GONE = 3000;
  var rd = function (k) { try { return JSON.parse(ls.getItem(k)); } catch (e) { return null; } };
  var wr = function (k, v) { try { ls.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var S = document.currentScript, B = (S && S.src && (S.src.match(/[?&]v=([^&]+)/) || [])[1]) || '';
  var now = Date.now(), id = Math.random().toString(36).slice(2, 9), root = document.documentElement;
  var tabOf = function () { return String(location.hash || '').slice(1).split(/[/?&]/)[0] || 'today'; };
  var G = window.TDP_GUARD = { lite: false, until: 0, restarts: [], id: id };
  var keep = function (L) { var t = Date.now(); return (L || []).filter(function (x) { return x && t - x.ts < 7 * 864e5; }).slice(-20); };
  G.restarts = keep(rd(RS));
  function liteCheck() { var t = Date.now(), L = rd(LT); if (G.restarts.filter(function (x) { return t - x.ts < 5 * 60e3; }).length >= 2 && !(L && L.until > t)) { L = { until: t + 30 * 60e3, at: t }; wr(LT, L); G.fresh = true; }
    var on = !!(L && L.until > t) || /[?&]lite=1/.test(location.search); G.lite = on; G.until = on && L ? L.until : 0; root.classList.toggle('lite', on); if (on && G.fresh) note(); }
  function dead(e) { G.restarts = keep(G.restarts.concat([{ ts: Date.now(), tab: e.tab || '', up: Math.max(0, Math.round(((e.t || 0) - (e.s || e.t || 0)) / 1000)), b: e.b || '' }])); wr(RS, G.restarts); liteCheck(); }
  /* the pages that were open: a fresh one that didn't leave cleanly is dead now, or is checked again once it should have noted */
  var M = rd(HB); M = M && typeof M === 'object' && !Array.isArray(M) ? M : {}; var later = [];
  Object.keys(M).forEach(function (k) { var e = M[k]; if (!e || e.clean || !e.t || now - e.t >= FRESH || e.t > now + 5000) { delete M[k]; return; }
    if (now - e.t >= GONE) { dead(e); delete M[k]; } else later.push([k, e.t]); });
  var me = { s: now, t: now, tab: tabOf(), b: B, clean: 0 };
  function put(fn) { var X = rd(HB); X = X && typeof X === 'object' && !Array.isArray(X) ? X : {}; fn(X); wr(HB, X); }
  function beat() { if (document.hidden) return; me.t = Date.now(); me.tab = tabOf(); me.clean = 0; put(function (X) { X[id] = me; }); }
  function bye() { me.t = Date.now(); me.clean = 1; put(function (X) { X[id] = me; }); }
  wr(HB, M); liteCheck(); beat(); setInterval(beat, BEAT);
  if (later.length) setTimeout(function () { var X = rd(HB) || {}, hit = false; later.forEach(function (p) { var e = X[p[0]]; if (e && !e.clean && e.t <= p[1]) { dead(e); delete X[p[0]]; hit = true; } }); if (hit) { X[id] = me; wr(HB, X); } }, BEAT + GONE);
  document.addEventListener('visibilitychange', function () { if (document.hidden) bye(); else beat(); });
  addEventListener('pagehide', bye); addEventListener('beforeunload', bye);
  /* one line for the app's footer */
  var clk = function (t) { try { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  window.tdpRestartLine = function () { var L = G.restarts, x = L[L.length - 1]; if (!x && !G.lite) return '';
    var a = x ? 'This phone closed and reopened the app ' + L.length + (L.length === 1 ? ' time' : ' times') + ' this week (last at ' + clk(x.ts) + ' on ' + esc(x.tab || 'today') + ', after ' + x.up + ' s).' : '';
    return '<p class="small-note restarts">' + a + (G.lite ? ' Light mode is on' + (G.until ? ' until ' + clk(G.until) : '') + ': effects are off so the app uses less memory.' : '') + '</p>'; };
  function note() { var go = function () { if (!document.body || document.getElementById('tdp-lite')) return; var d = document.createElement('div'); d.id = 'tdp-lite'; d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(10px + var(--edge-top,env(safe-area-inset-top)));z-index:9999;background:#2b2106;color:#fde68a;border:1px solid #f2d067;border-radius:12px;padding:10px 12px;font:600 13px/1.35 system-ui,sans-serif';
      d.textContent = 'The app kept restarting on this phone, so light mode is on for 30 minutes: effects are off to save memory. Picks, scores and your account work as usual.';
      d.addEventListener('click', function () { d.remove(); }); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 12000); };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go); }
})();
