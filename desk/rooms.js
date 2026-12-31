/* TheDesk · Rooms (v88, the calm pass). The dock holds four rooms the member chooses; this sheet holds every room, live badges,
   a Jump search across rooms, today's games and the characters, and the dock editor. Loaded the first time Rooms is tapped. */
let A = null, S, ROOMS, store, esc, toast, $, acctPass, cTitle, deskDay, teamName, LEAGUE, fin, clock, dockPaint, settle;
const ROOM_LIST = [['today', 'Today', 'The day at the desk'], ['slate', 'Slate', 'Every game and the desk’s colored picks'], ['finals', 'Finals', 'Last night’s games and two weeks back, graded'], ['props', 'Props', 'Player props the characters like'],
  ['longshots', 'LongShots', 'The founder’s big-odds tickets'], ['challenges', 'Compete', 'Challenges and leagues for D$'], ['cast', 'Characters', 'Who makes the picks, and their records'], ['bank', 'Back a Character', 'Give one D$1,000 and watch its bankroll'],
  ['chat', 'Chat', 'The members’ chat'], ['lounge', 'VIP Lounge', 'Yearly members only'], ['receipts', 'Receipts', 'Every result on the record'], ['tix', 'My tickets', 'Tickets you’re tracking'], ['sweat', 'Sweat Board', 'Your open tickets, live'], ['me', 'Account', 'Your wallet, record and sign-in'], ['join', 'Join', 'What members get'], ['shop', 'Shop & Monthly Drop', 'TheDesk merch, and a free merch drawing']];
const DOCK_OK = ['today', 'slate', 'props', 'longshots', 'challenges', 'cast', 'chat', 'receipts'];
const OFF = k => !!(A && A.off && A.off(k));   /* Dec 31 · rooms that are off (pause.js) aren't listed, pinned or found */
export function init(api) { if (A) return; A = api; ({ S, ROOMS, store, esc, toast, $, acctPass, cTitle, deskDay, teamName, LEAGUE, fin, clock, dockPaint, settle } = api);
  document.addEventListener('input', e => { if (e.target.id !== 'jumpQ') return; ROOMS.q = e.target.value; const h = $('#jumpHits'); if (h) h.innerHTML = jumpHtml(ROOMS.q); });
  document.addEventListener('keydown', e => { if (e.target.id === 'jumpQ' && e.key === 'Enter') { const f = $('#jumpHits .jh'); if (f) { e.preventDefault(); f.click(); } } }); }
const roomIc = k => { const s = document.querySelector(`.tabs [data-go="${k}"] svg`) || (k === 'tix' ? document.querySelector('#tixBtn svg') : null);
  if (k === 'sweat') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>';
  if (k === 'finals') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 21V4M5.5 4.8c4-2 6.5 2 13 0v9c-6.5 2-9-2-13 0"/><path d="M9.3 9.6l2 2 3.6-4"/></svg>';
  if (k === 'shop') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 3.8 4 6.2l1.6 4 1.9-.8V20h9V9.4l1.9.8 1.6-4-4.5-2.4c-.6 1.7-2 2.7-3.5 2.7s-2.9-1-3.5-2.7Z"/></svg>';
  if (k === 'lounge') return '<svg viewBox="0 0 24 24" aria-hidden="true" class="rm-crown"><path d="M3 8.2l4.6 3.6L12 5l4.4 6.8L21 8.2l-1.9 9.3H4.9z" fill="currentColor"/><rect x="4.6" y="18.6" width="14.8" height="2.2" rx="1" fill="currentColor"/></svg>';
  return s ? s.outerHTML : k === 'bank' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><ellipse cx="12" cy="6.5" rx="6.5" ry="2.6"/><path d="M5.5 6.5v4.2c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6V6.5M5.5 10.7v4.2c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6v-4.2M5.5 14.9v2.6c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6v-2.6"/></svg>' : k === 'me' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" stroke-linejoin="round"/></svg>'; };
const roomBadge = k => { const b = document.querySelector(`.tabs [data-go="${k}"]`); if (b && b.classList.contains('live')) return '<b class="rm-live">● Live</b>';
  if (k === 'tix') { const n = ($('#tixBtn .tx-n') || {}).textContent; return n && +n ? `<b class="rm-n">${esc(n)}</b>` : ''; } return ''; };
/* Dec 31 · what a room holds while picks are paused */
const NOW = { slate: 'Every game, its line and the live scores', props: 'Paused for now' }, sub = (k, d) => ((S.feed || {}).paused && NOW[k]) || d;
function roomsBody() { const pinned = S.dock, tile = ([k, t, d]) => { d = sub(k, d); const p = pinned.indexOf(k), canPin = DOCK_OK.includes(k) && !OFF(k);
    return `<button type="button" class="rm${S.tab === k || (k === 'challenges' && S.tab === 'leagues') ? ' here' : ''}${ROOMS.edit && p >= 0 ? ' pinned' : ''}" ${ROOMS.edit ? (canPin ? `data-act="dockpin" data-k="${k}" aria-pressed="${p >= 0}"` : 'disabled') : `data-go="${k}"`}>
      <span class="rm-ic">${roomIc(k)}</span><span class="rm-t"><b>${esc(t)}</b><small>${esc(d)}</small></span>${ROOMS.edit ? (canPin ? `<span class="rm-pin">${p >= 0 ? p + 1 : '+'}</span>` : '') : roomBadge(k)}</button>`; };
  return `<div class="rm-grid">${ROOM_LIST.filter(([k]) => !OFF(k) && (k !== 'join' || !acctPass())).map(tile).join('')}</div>`; }
function jumpHits(q) { q = String(q || '').toLowerCase().trim(); if (!q) return []; const H = [], has = s => String(s || '').toLowerCase().includes(q);
  for (const [k, t, d] of ROOM_LIST) if (OFF(k)) continue; else if (has(t) || has(d) || has(k)) H.push({ ic: '🚪', t, d, go: k });
  for (const c of ((S.feed || {}).characters || [])) if (has(c.name) || has(cTitle(c))) H.push({ ic: '🎭', t: c.name, d: cTitle(c) || 'Character', act: 'jumpcast', v: c.v });
  const days = (S.slate && S.slate.days) || [], d0 = days.find(d => d.d >= deskDay());
  if (d0) for (const g of d0.games) { const a = g.a || {}, h = g.h || {}; if (has(a.nick) || has(h.nick) || has(a.name) || has(h.name) || has(a.ab) || has(h.ab) || has(teamName(g.sp, a.ab)) || has(teamName(g.sp, h.ab)))
    H.push({ ic: '🏟', t: `${a.nick || teamName(g.sp, a.ab) || a.ab} at ${h.nick || teamName(g.sp, h.ab) || h.ab}`, d: `${LEAGUE[g.sp] || g.sp} · ${fin(g.t) ? clock(g.t) : ''}`, act: 'jumpgame', v: g.k }); }
  const ACTS = [['quick pick', '⚡', 'Quick Pick', 'The desk builds a D$ ticket', 'qpjump'], ['sound haptics motion settings alerts notifications', '🔔', 'Alerts & settings', 'Notifications, sound, haptics, motion', 'cc'],
    ['widget my desk pop out overlay home screen', '🧩', 'My Desk widget', 'Your picks on your home screen or desktop', 'ccwidget'], ['install app home screen', '📲', 'Get the app', 'Put TheDesk on your home screen', 'guide']];
  for (const [kw, ic, t, d, act] of ACTS) if (kw.includes(q) || has(t)) H.push({ ic, t, d, act });
  return H.slice(0, 12); }
const jumpHtml = q => { const H = jumpHits(q); if (!String(q || '').trim()) return '';
  return H.length ? `<div class="jump-hits" role="listbox" aria-label="Jump to">${H.map(h => `<button type="button" class="jh" role="option" ${h.go ? `data-go="${h.go}"` : `data-act="${h.act}"${h.v != null ? ` data-v="${esc(String(h.v))}"` : ''}`}><i aria-hidden="true">${h.ic}</i><span><b>${esc(h.t)}</b><small>${esc(h.d)}</small></span></button>`).join('')}</div>` : `<p class="jump-none">Nothing called “${esc(q)}”. Try a team, a character or a room.</p>`; };
export function open(focusSearch) { ROOMS.open = true; ROOMS.edit = false; let n = $('#roomsLayer'); if (!n) { n = document.createElement('div'); n.id = 'roomsLayer'; document.body.appendChild(n); }
  n.innerHTML = `<div class="sheet-bg" data-act="roomsclose"></div><section class="csheet fsheet roomsheet" role="dialog" aria-modal="true" aria-label="Rooms">
    <div class="fs-h"><h2>Rooms</h2><button type="button" class="fs-x" data-act="roomsclose" aria-label="Close">✕</button></div>
    <label class="jump"><span class="sr">Jump to a room, team or character</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" id="jumpQ" placeholder="Jump to a team, character or room" autocomplete="off" enterkeyhint="go" value="${esc(ROOMS.q)}"></label>
    <div id="jumpHits">${jumpHtml(ROOMS.q)}</div><div id="roomsBody">${roomsBody()}</div>
    <div class="rm-foot"><button type="button" class="btn line sm" data-act="dockedit" aria-pressed="false">Choose your dock</button><button type="button" class="btn line sm" data-act="cc">🔔 Alerts &amp; settings</button><a class="btn line sm" href="sources.html">🛰 The Source Wire</a></div></section>`;
  dockPaint(); settle(); const f = focusSearch ? $('#jumpQ') : n.querySelector('.fs-x'); try { f && f.focus({ preventScroll: true }); } catch (e) { } }
export function repaint() { const b = $('#roomsBody'); if (b) b.innerHTML = roomsBody(); const e = $('[data-act="dockedit"]'); if (e) { e.setAttribute('aria-pressed', String(ROOMS.edit)); e.textContent = ROOMS.edit ? 'Done' : 'Choose your dock'; }
  const h = $('.roomsheet h2'); if (h) h.textContent = ROOMS.edit ? 'Your dock: pick up to 4' : 'Rooms'; }

