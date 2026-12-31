/* v3.5.51 · THE VIP LOUNGE (Chris, Dec 1: "Yeah start all 6"). The Yearly plan already sells "the VIP lounge on Telegram and in the app";
   this is the app half, and the door to the Telegram half. Loaded the first time the room opens.
     · the lounge room: a private chat only Yearly members and the owner can read or post in (the chat server's "vip" room)
     · Desk Drops: the owner's pinned posts, the five newest, on top
     · the Telegram seat: one tap for a one-person invite to the Telegram VIP lounge (or the ask lands in the owner's inbox)
     · the priority line: the member's inbox thread with the desk, answered first (it sits at the top of Admin → Inbox)
     · the Yearly crown beside a member's name, here and in the members' chat
   Everyone else sees the door, what's behind it, and the way in. Words only, never picks for sale. */
let A = null;
const LG = { list: [], pins: [], ws: null, tries: 0, poll: null, err: '', busy: false, who: '', seatBusy: false };
export const CROWN = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.2l4.6 3.6L12 5l4.4 6.8L21 8.2l-1.9 9.3H4.9z" fill="currentColor"/><rect x="4.6" y="18.6" width="14.8" height="2.2" rx="1" fill="currentColor"/></svg>';
const ROPE = `<svg class="vl-rope" viewBox="0 0 320 96" aria-hidden="true"><defs><linearGradient id="vlBr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFF2BD"/><stop offset=".45" stop-color="#F2D067"/><stop offset="1" stop-color="#8a6512"/></linearGradient>
  <linearGradient id="vlRp" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d4374a"/><stop offset="1" stop-color="#6e0f1d"/></linearGradient></defs>
  <path d="M46 30 C110 92 210 92 274 30" fill="none" stroke="url(#vlRp)" stroke-width="9" stroke-linecap="round"/><path d="M46 30 C110 92 210 92 274 30" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-linecap="round" transform="translate(0,-2.5)"/>
  <g fill="url(#vlBr)"><circle cx="40" cy="16" r="9"/><rect x="35" y="22" width="10" height="62" rx="4"/><ellipse cx="40" cy="88" rx="22" ry="6"/><circle cx="280" cy="16" r="9"/><rect x="275" y="22" width="10" height="62" rx="4"/><ellipse cx="280" cy="88" rx="22" ry="6"/></g></svg>`;
const PERKS = [['The lounge room', 'A private room in the app for Yearly members and the desk. Nobody else can read it.'],
  ['Desk Drops', 'The desk’s own notes and early reads, pinned at the top before the card locks.'],
  ['Your Telegram seat', 'One tap for your personal invite to the Telegram VIP lounge.'],
  ['The priority line', 'A direct line to the desk. Yearly messages get answered first.'],
  ['The crown', 'A gold crown beside your name, here and in the members’ chat.']];
const store = { get(k) { try { return JSON.parse(localStorage.getItem('tdp.' + k)); } catch { return null; } }, set(k, v) { try { if (v == null) localStorage.removeItem('tdp.' + k); else localStorage.setItem('tdp.' + k, JSON.stringify(v)); } catch { } } };
const vPass = () => { const p = store.get('vlpass'), P = A && A.acctPass(); return p && p.token && p.exp > Date.now() && P && p.acct === P.name ? p : null; };
async function api(path, body) {
  const r = await fetch(A.chat + '/chat/vip' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  let j = {}; try { j = await r.json(); } catch { } if (!r.ok) throw Object.assign(new Error(j.error || 'the lounge didn’t answer'), { status: r.status }); return j;
}
const isYear = me => !!(me && (me.owner || (me.access && me.access.year)));
const when = ts => { const t = +ts, d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? A.clock(t) : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + A.clock(t); };
const day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' });

/* ── the locked door: what's behind it, and the way in ── */
function door(me, P) {
  const e = A.esc, yr = (A.yr || ''), monthly = !!(me && me.access && me.access.all);
  const cta = !P ? `<button type="button" class="btn foil block" data-go="me">Sign in to open it</button>${yr ? `<a class="btn line block" href="${e(yr)}" target="_blank" rel="noopener" data-plan="year">Go yearly, $300</a>` : ''}`
    : yr ? `<a class="btn foil block" href="${e(yr)}" target="_blank" rel="noopener" data-plan="year">${monthly ? 'Upgrade to Yearly, $300' : 'Go yearly, $300'}</a><button type="button" class="btn line block" data-act="vipkey">Already yearly? Add your key</button>`
    : `<button type="button" class="btn line block" data-act="vipkey">Bought Yearly on Whop? Add your key</button>`;
  return `<div class="vl-door"><div class="vl-hero"><span class="vl-mark">${CROWN}</span><p class="vl-kick">Yearly members only</p><h1 class="title vl-t">The VIP Lounge</h1>
      <p class="lede">${monthly ? 'You’re on Monthly. The lounge comes with the Yearly plan, along with everything you already have.' : 'The room behind the rope. It comes with the Yearly plan, along with everything VIP opens every day.'}</p>${ROPE}</div>
    <ol class="vl-perks">${PERKS.map(([t, d], i) => `<li><span class="vl-n">${String(i + 1).padStart(2, '0')}</span><span><b>${e(t)}</b><small>${e(d)}</small></span></li>`).join('')}</ol>
    <div class="vl-cta">${cta}</div>${!yr && P ? '<p class="vl-fine">' + (A.closed ? 'Yearly isn’t for sale right now.' : 'Yearly opens for sale when the beta ends.') + '</p>' : ''}</div>`;
}

/* ── inside ── */
function msgHtml(m, owner) { const e = A.esc;
  return `<div class="vl-msg${m.owner ? ' desk' : ''}${m.pin ? ' pinned' : ''}" data-id="${e(m.id)}"><div class="vl-mh"><b>${m.owner ? '' : CROWN}${e(m.name)}</b>${m.owner ? '<span class="vl-tag">The desk</span>' : ''}${m.pin ? '<span class="vl-tag drop">Desk Drop</span>' : ''}<time>${e(when(m.ts))}</time>
    ${owner ? `<span class="vl-mod">${m.owner ? `<button type="button" data-act="${m.pin ? 'vlunpin' : 'vlpinit'}" data-id="${e(m.id)}">${m.pin ? 'Unpin' : 'Pin'}</button>` : ''}<button type="button" data-act="vldel" data-id="${e(m.id)}">Delete</button></span>` : ''}</div><p>${e(m.text)}</p></div>`; }
function dropsHtml(owner) { const e = A.esc, D = LG.pins;
  if (!D.length) return `<div class="vl-drops empty"><div class="vl-drop ghost"><span class="vl-dk">Desk Drop</span><p>${owner ? 'Post with “Pin as a Desk Drop” ticked and it sits here for every Yearly member.' : 'The desk pins its notes and early reads here. The next one shows up the moment it’s posted.'}</p></div></div>`;
  return `<div class="vl-drops" role="list">${D.map((m, i) => `<article class="vl-drop${i === 0 ? ' newest' : ''}" role="listitem"><span class="vl-dk">${i === 0 ? 'Newest drop' : 'Desk Drop'}</span><p>${e(m.text)}</p><time>${e(when(m.ts))}</time>${owner ? `<button type="button" class="vl-x" data-act="vlunpin" data-id="${e(m.id)}" aria-label="Unpin this drop">✕</button>` : ''}</article>`).join('')}</div>`; }
function seatHtml(me) { const e = A.esc, s = me && me.seat;
  if (me && me.owner) return `<div class="vl-perk"><span class="vl-pi">✈</span><div><b>Telegram seats</b><p>Members ask here. When TG_VIP_CHAT is set on the chat server, Telegram makes their one-person link by itself; until then each ask lands at the top of your inbox, and <code>/vipinvite</code> to the bot answers it.</p></div></div>`;
  const body = s && s.link ? `<p>Your personal invite is ready. It lets one person in and works until ${e(day(s.exp))}.</p><a class="btn foil sm" href="${e(s.link)}" target="_blank" rel="noopener">Open in Telegram</a>`
    : me && me.seatAsk && Date.now() - me.seatAsk < 864e5 ? `<p>Asked ${e(when(me.seatAsk))}. The desk sends your personal invite to your inbox here, usually the same day.</p><button type="button" class="btn line sm" disabled>Seat requested</button>`
    : `<p>Your personal invite to the Telegram VIP lounge: the full card, results and the recap where you already chat.</p><button type="button" class="btn foil sm" data-act="vlseat"${LG.seatBusy ? ' disabled' : ''}>${LG.seatBusy ? 'Asking…' : 'Get my seat'}</button>`;
  return `<div class="vl-perk"><span class="vl-pi">✈</span><div><b>Your Telegram seat</b>${body}</div></div>`; }
function lineHtml(me) { const e = A.esc;
  if (me && me.owner) return `<div class="vl-perk"><span class="vl-pi">☎</span><div><b>The priority line</b><p>Yearly members’ messages sit at the top of Admin → Inbox, marked with the crown.</p><button type="button" class="btn line sm" data-go="admin">Open the inbox</button></div></div>`;
  const I = (me && me.inbox) || { msgs: [] }, L = I.msgs.slice(-3);
  return `<div class="vl-perk"><span class="vl-pi">☎</span><div><b>The priority line</b><p>Straight to the desk. Yearly messages are answered first.</p>
    ${L.length ? `<div class="vl-thread">${L.map(m => `<p class="${m.from === 'desk' ? 'in' : 'out'}"><span>${e(m.text)}</span><small>${m.from === 'desk' ? 'The desk' : 'You'} · ${e(when(m.t))}</small></p>`).join('')}</div>` : ''}
    <form data-form="vl-line" class="vl-lf"><label class="sr" for="vlLine">Message the desk</label><textarea id="vlLine" name="text" rows="2" maxlength="1000" required placeholder="A question, a request, a problem…"></textarea><button class="btn foil sm" type="submit">Send</button></form></div></div>`; }

function shell(me) { const e = A.esc, P = vPass(), owner = !!(me && me.owner), y = me && me.whops && me.whops.find(w => w.plan === 'year');
  return `<div class="vl-in"><div class="vl-hero in"><span class="vl-mark">${CROWN}</span><p class="vl-kick">${owner ? 'You run the room' : `Yearly member${y && y.end ? ' · renews ' + e(day(y.end)) : ''}`}</p><h1 class="title vl-t">The VIP Lounge</h1>
      <p class="lede">The room behind the rope. Yearly members and the desk only.</p></div>
    <h2 class="vl-h"><span>Desk Drops</span><i></i></h2><div id="vlDrops">${dropsHtml(owner)}</div>
    <h2 class="vl-h"><span>The room</span><i></i><em id="vlLive" class="vl-live${LG.ws && LG.ws.readyState === 1 ? ' on' : ''}">● Live</em></h2>
    <div class="vl-box"><div class="vl-msgs" id="vlMsgs" aria-live="polite"><div class="shimmer"></div></div></div><p class="chat-err" id="vlErr" role="alert">${e(LG.err)}</p>
    <form class="vl-compose" data-form="vl-send"><label class="sr" for="vlText">Message the lounge</label><textarea id="vlText" maxlength="500" rows="2" placeholder="${P ? `Say something, ${e(P.name)}…` : 'Opening the lounge…'}"></textarea><button type="submit" class="btn foil">Send</button>
      ${owner ? '<label class="vl-pin"><input type="checkbox" name="pin"> Pin as a Desk Drop</label>' : ''}</form>
    <div class="vl-perks2">${seatHtml(me)}${lineHtml(me)}</div>
    <p class="vl-fine">Keep it about sports. No picks for sale, no spam. What’s said in the lounge stays in the lounge.</p></div>`; }
function paint(stick) { const box = document.getElementById('vlMsgs'); if (!box) return; const P = vPass(), near = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.innerHTML = LG.list.length ? LG.list.map(m => msgHtml(m, P && P.owner)).join('') : `<p class="vl-empty">${CROWN}<span>The room’s quiet. Say the first word.</span></p>`;
  if (stick || near) box.scrollTop = box.scrollHeight; }
function paintDrops() { const d = document.getElementById('vlDrops'), P = vPass(); if (d) d.innerHTML = dropsHtml(!!(P && P.owner)); }
function live(on) { const n = document.getElementById('vlLive'); if (n) n.classList.toggle('on', !!on); }
function connect() { const P = vPass(); if (!P || (LG.ws && LG.ws.readyState <= 1)) return;
  try { const ws = new WebSocket(A.chat.replace(/^http/, 'ws') + '/chat/vip/live?t=' + encodeURIComponent(P.token)); LG.ws = ws;
    ws.onopen = () => { LG.tries = 0; live(true); };
    ws.onmessage = ev => { let o; try { o = JSON.parse(ev.data); } catch { return; }
      if (o.type === 'msg' && o.m && !LG.list.some(m => m.id === o.m.id)) { LG.list.push(o.m); LG.list = LG.list.slice(-200); paint(); }
      else if (o.type === 'del') { LG.list = LG.list.filter(m => m.id !== o.id); paint(); }
      else if (o.type === 'pins' && Array.isArray(o.pins)) { LG.pins = o.pins; const ids = new Set(o.pins.map(x => x.id)); LG.list = LG.list.map(m => ({ ...m, pin: ids.has(m.id) })); paintDrops(); paint(); } };
    ws.onclose = () => { LG.ws = null; live(false); if (A.tab() === 'lounge') setTimeout(connect, Math.min(30e3, 2000 * 2 ** LG.tries++)); };
  } catch { }
  clearInterval(LG.poll); LG.poll = setInterval(() => { if (A.tab() === 'lounge' && !(LG.ws && LG.ws.readyState === 1)) load(); }, 20e3); }
async function enter() { const P = A.acctPass(); if (!P) return null; let v = vPass(); if (v) return v;
  const j = await api('/join', { acct: P.token }); v = { ...j, acct: P.name }; store.set('vlpass', v); return v; }
async function load() { try { const v = await enter(); if (!v) return; const j = await api('/history', { token: v.token }); LG.list = j.messages || []; LG.pins = j.pins || []; LG.err = ''; }
  catch (e) { if (e.status === 401) store.set('vlpass', null); LG.err = e.status === 403 ? 'The lounge is for Yearly members.' : 'The lounge can’t be reached right now.'; }
  paint(true); paintDrops(); const n = document.getElementById('vlErr'); if (n) n.textContent = LG.err; }

/* the room: A = the app's CAPI() plus { chat, me(), foot, yearUrl() } */
let EL = null;
const MEX = { me: null, who: '' };   /* the account, when the app hasn't loaded it yet: asked for once */
const meOf = () => A.me() || (MEX.me && MEX.me.name === (A.acctPass() || {}).name ? MEX.me : null);
export function view(el, api) { if (api.tab() !== 'lounge') return; A = api; EL = el; if (!el.dataset.wired) { el.dataset.wired = 1;   /* the lounge handles its own forms and buttons */
    el.addEventListener('submit', e => { const f = e.target.closest('[data-form^="vl-"]'); if (f) { e.preventDefault(); submit(f); } });
    el.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a && /^vl[a-z]+$/.test(a.dataset.act)) act(a.dataset.act, a); }); } A.rerender = () => { if (A.tab() === 'lounge') view(EL, A); }; const me = meOf(), P = A.acctPass();
  if (!P || (me && !isYear(me))) { LG.who = ''; el.innerHTML = door(me, P); return; }
  if (!me) { el.innerHTML = '<div class="vl-hero"><span class="vl-mark">' + CROWN + '</span><h1 class="title vl-t">The VIP Lounge</h1></div><div class="shimmer"></div>'; if (MEX.who !== P.name) { MEX.who = P.name; A.acctApi('/acct/me', { token: P.token }).then(j => { MEX.me = j; A.rerender(); }, () => { el.innerHTML = door(null, P); }); } return; }
  const key = P.name + (me.owner ? '*' : '') + '|' + (me.seat ? me.seat.link : '') + '|' + (me.seatAsk || 0) + '|' + ((me.inbox && me.inbox.msgs.length) || 0);
  if (el.dataset.who !== key || !document.getElementById('vlMsgs')) { el.dataset.who = key; el.innerHTML = shell(me); }
  paint(true); if (LG.who !== P.name) { LG.who = P.name; LG.list = []; LG.pins = []; load(); } else load(); connect(); }
export async function submit(f) {
  if (f.dataset.form === 'vl-send') { const t = document.getElementById('vlText'); if (!t || !t.value.trim()) return; const pin = !!(f.pin && f.pin.checked);
    try { const v = await enter(); if (!v) { A.go('me', true); return; } const j = await api('/send', { token: v.token, text: t.value, pin }); t.value = ''; if (f.pin) f.pin.checked = false;
      if (!LG.list.some(m => m.id === j.message.id)) { LG.list.push(j.message); paint(true); } if (pin) { LG.pins = [j.message, ...LG.pins.filter(x => x.id !== j.message.id)].slice(0, 5); paintDrops(); A.toast('Pinned as a Desk Drop'); } }
    catch (e) { A.toast(e.message); if (e.status === 401) store.set('vlpass', null); } return true; }
  if (f.dataset.form === 'vl-line') { const P = A.acctPass(); if (!P) return true; const b = f.querySelector('button'); if (b) b.disabled = true;
    try { const j = await A.acctApi('/acct/inbox/send', { token: P.token, text: f.text.value }); const me = meOf(); if (me) me.inbox = j.inbox; f.text.value = ''; A.toast('Sent on the priority line'); A.rerender(); }
    catch (e) { A.toast(e.message); } finally { if (b) b.disabled = false; } return true; }
  return false; }
export async function act(k, a) { const P = vPass();
  if (k === 'vlseat') { const AP = A.acctPass(); if (!AP) { A.go('me', true); return; } LG.seatBusy = true; A.rerender();
    try { const j = await A.acctApi('/acct/vip/seat', { token: AP.token }); const me = meOf(); if (me) { if (j.link) me.seat = { link: j.link, exp: j.exp }; if (j.asked) me.seatAsk = j.at; }
      A.toast(j.link ? 'Your seat is ready' : 'Asked the desk for your seat'); } catch (e) { A.toast(e.message); } finally { LG.seatBusy = false; A.rerender(); } return; }
  if (!P || !P.owner) return; const id = a.dataset.id;
  try { if (k === 'vldel') { if (!confirm('Delete this message from the lounge?')) return; await api('/del', { token: P.token, id }); LG.list = LG.list.filter(m => m.id !== id); LG.pins = LG.pins.filter(m => m.id !== id); }
    else if (k === 'vlunpin') { const j = await api('/unpin', { token: P.token, id }); LG.pins = j.pins || []; LG.list = LG.list.map(m => (m.id === id ? { ...m, pin: false } : m)); }
    else if (k === 'vlpinit') { const j = await api('/pin', { token: P.token, id }); LG.pins = j.pins || []; LG.list = LG.list.map(m => (m.id === id ? { ...m, pin: true } : m)); }
    paint(); paintDrops(); } catch (e) { A.toast(e.message); } }
