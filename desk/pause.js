/* TheDesk · the pause (Dec 31). Three switches, each on its own:
     PAUSED       live picks: nothing on a game that isn't over shows in the app. Finals, graded results, the characters and the free games stay.
     JOIN_OFF     the paid plans: no checkout link, no price, no Join button. A key somebody already has still unlocks its account.
     FOUNDER_OFF  the founder's tickets: no room, no card, nothing to copy.
   The robots carry the same rule (autopilot/pause.mjs) and so does the machine (shared.js, pgHeld): pause1231_test runs all three on one page.
   The owner's own signed-in view keeps today's card; nobody else sees it. To switch one back on, set it to false in each place.
   The app's older browser tests run on a .test address with the switches off; __DESK_PAUSE__ sets them for the pause's own tests. */
const T0 = typeof globalThis !== 'undefined' && globalThis.__DESK_PAUSE__, HOST = (typeof location !== 'undefined' && location.hostname) || '';
const on = (v, k) => (T0 ? !!T0[k] : v && HOST !== '' && !/\.test$/.test(HOST));
export const PAUSED = on(true, 'picks'), JOIN_OFF = on(true, 'join'), FOUNDER_OFF = on(true, 'founder');

/* a pick shows once it's graded or its game is long over (a character's own calls carry no grade on the page, so the clock decides: five
   hours after the start, or the card's day is behind us) */
const DAY = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t - 5 * 36e5));
export function pastPick(x, d, now) { if (!x || x.hidden) return false; if (x.hit != null || x.push === true || x.result != null) return true;
  const t = Date.parse(x.start || ''); return isFinite(t) ? now - t > 5 * 36e5 : !!d && d < DAY(now); }
export function heldView(V, now = Date.now()) { if (!V || !V.today) return V; const T = V.today, d = T.d, ok = x => pastPick(x, d, now), keep = L => (L || []).filter(ok), F = { ...V, paused: true };
  F.today = { ...T, picks: keep(T.picks), props: keep(T.props), allStarted: true };
  if (F.parlay && !(F.parlay.legs || []).every(ok)) F.parlay = null;
  if (F.surgical && F.surgical.legs) { const L = keep(F.surgical.legs); if (L.length) F.surgical = { ...F.surgical, legs: L }; else delete F.surgical; }
  if (F.draft && F.draft.picks) { const L = keep(F.draft.picks); if (L.length) F.draft = { ...F.draft, picks: L, claims: L.length }; else delete F.draft; }
  for (const k of ['vip', 'board', 'props', 'bloodlines', 'founder', 'subscribe', 'plans', 'price']) delete F[k];
  if (Array.isArray(F.characters)) F.characters = F.characters.map(c => ({ ...c, picks: keep(c.picks), ...(c.top5 ? { top5: keep(c.top5) } : {}), ...(c.top5p ? { top5p: keep(c.top5p) } : {}), ...(c.cosign ? { cosign: keep(c.cosign) } : {}), ...(c.sgp && !ok(c.sgp) ? { sgp: null } : {}) }));
  return F; }
/* what the app may show: the page for everybody; the owner's own card for the owner, with the plans and the pause still marked */
export function gate(F, own) { if (!F) return F;
  if (PAUSED) F = own ? { ...F, paused: true, mineOnly: true } : heldView(F);
  if (FOUNDER_OFF && !own && F.founder) { F = { ...F }; delete F.founder; }
  if (JOIN_OFF) { F = { ...F, closed: true }; for (const k of ['subscribe', 'plans', 'price']) delete F[k]; }
  return F; }
/* the checkout links come out of the app's own list, so no button anywhere can open one */
export function shut(CFG) { if (JOIN_OFF) { CFG.whop = { league: [] }; CFG.plans = []; } }

/* paused, for everybody but the owner */
export const quiet = F => !!(F && F.paused && !F.mineOnly);
export const SAY = { t: 'Live picks are paused', l: 'No new picks for now. Every final, every graded result, the characters and the free games stay open.' };
const BTN = (go, t, c) => `<button type="button" class="btn ${c || 'line'}" data-go="${go}">${t}</button>`;
/* in place of "members get this": what's open while it's paused */
export const gateHtml = () => `<div class="vipstrip vipgate" id="held"><div><h3>${SAY.t}</h3><p>${SAY.l}</p></div><div class="row">${BTN('finals', 'See the finals', 'foil')}${BTN('receipts', 'Every result')}${BTN('cast', 'The characters')}</div></div>`;
export const ownNote = F => (F && F.mineOnly ? `<div class="vipstrip ownernote" role="status"><div><h3>Owner view: only you see this card</h3><p>Live picks are paused. Everyone else sees finals, past results, the characters and the free games.</p></div></div>` : '');
/* the Join room and the LongShots room, for anyone holding an old link */
export function joinHtml() { return `<h1 class="title">Memberships are closed</h1><p class="lede">Nothing is for sale here right now. The finals, the full record, the characters, the chat and Desk Dollars are free.</p>
    <div class="paper blank"><b>Already have a membership key?</b><p>It still unlocks your account for as long as your plan runs. Cancelling and refunds: <a href="terms.html">Terms</a>.</p><div class="row" style="justify-content:center;margin-top:12px"><button type="button" class="btn ink" data-act="vipkey">Unlock with your key</button></div></div>
    <div class="row" style="margin-top:18px">${BTN('finals', 'See the finals', 'foil')}${BTN('cast', 'Meet the characters')}</div>`; }
export function shotsHtml() { return `<h1 class="title">This room is closed</h1><p class="lede">The founder’s tickets aren’t posted here anymore.</p><div class="row" style="margin-top:18px">${BTN('finals', 'See the finals', 'foil')}${BTN('receipts', 'Every result')}${BTN('cast', 'The characters')}</div>`; }

/* rooms that are off: no button to them anywhere, on the dock, the menus or a card */
export const roomOff = k => (k === 'join' && JOIN_OFF) || (k === 'longshots' && FOUNDER_OFF);
export function hideDoors(doc) { const q = [JOIN_OFF ? '[data-go="join"]' : '', FOUNDER_OFF ? '[data-go="longshots"],[data-act="tail"]' : ''].filter(Boolean).join(','); if (!q || !doc || !doc.head) return;
  const s = doc.createElement('style'); s.id = 'offdoors'; s.textContent = `${q}{display:none!important}`; doc.head.appendChild(s); }
