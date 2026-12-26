/* v3.5.50 · THE MEMBERS' CARD in the app. Chris, Dec 1 ("Build it"): each Whop plan opens only what it pays for. The public page seals the
   Best 3 and every character's calls until 30 minutes before their games and carries no VIP blocks. A signed-in member's account reads its
   plan's part of the members' card from TheDesk (chat/card-lib.mjs) and it lays over the public page: Monthly, Yearly and a 2-Day Pass get
   all of it, a League Pass its own league. It's never saved on the phone, and signing out takes it away. */
export const CARD = { c: null, srv: 0, at: 0, on: false, busy: false, why: '', last: '', t: 0 };
const KEYS = ['today', 'parlay', 'vip', 'characters', 'board', 'founder', 'props', 'bloodlines', 'surgical', 'draft'];   /* v3.5.60 · Dec 6, Chris: "I’m the founder nothing should be locked from me": the Surgical Slip and Draft Night came after this list */
/* the public page with the member's card over it, only for the same card day */
export function withCard(F) { const C = CARD.c; if (!F || !C || !C.today || !F.today || C.today.d !== F.today.d) return F;
  const o = { ...F }; for (const k of KEYS) if (C[k] != null) o[k] = C[k]; o.member = C.member || { all: false, sp: [] }; return o; }
export const entitled = me => !!(me && (me.owner || me.member || (me.access && ((me.access.sp || []).length || me.access.all))));
/* D: { pass, me, api, refeed } from the app.
   v110 · Dec 5, Chris: "I'm on my founder profile but games are locked for me … I need a permanent fix". The owner's view no longer
   waits on anything quietly: when today's card isn't on the server (or the server can't be reached), CARD.why says so, the Today tab
   shows the owner why (ownerNote) instead of the free page's paywall, and it looks again every minute until the card is there. */
export async function cardLoad(D) { const P = D.pass, own = !!(D.me && D.me.owner), drop = () => { if (CARD.c) { CARD.c = null; D.refeed(); } };
  if (own) import('./ownshare.js?v=2').then(m => m.mount(), () => { });   /* v152 · the owner's Share button (the machine's video share screen); nobody else downloads it */
  if (!P || !entitled(D.me)) { CARD.on = false; CARD.why = ''; clearTimeout(CARD.t); CARD.t = 0; drop(); return; }
  if (CARD.busy) return; CARD.busy = true; CARD.on = true; const w0 = CARD.why;
  try { const j = await D.api('/acct/card', { token: P.token }); CARD.at = Date.now(); const c = j && j.card; CARD.why = c ? '' : 'none'; CARD.last = (j && j.last) || (c && c.d) || '';
    /* v130 · a full-access card is the same while the server's copy is (j.at): no copying a multi-MB card twice every refresh */
    const full = !!(c && j.at && j.access && j.access.all), moved = c && (full ? !CARD.c || j.at !== CARD.srv || c.d !== CARD.c.d : JSON.stringify(c) !== JSON.stringify(CARD.c));
    if (moved) { CARD.c = c; CARD.srv = j.at || 0; D.refeed(); } else if (c) CARD.srv = j.at || 0; else drop(); }
  catch (e) { if (e.status === 403) { CARD.on = false; drop(); } CARD.why = 'err'; } finally { CARD.busy = false; }
  if (own && CARD.why !== w0) D.refeed(); if (own && !CARD.t) CARD.t = setTimeout(() => { CARD.t = 0; cardLoad(D); }, 60e3); }   /* the owner's card: looked at every minute */
/* the owner never sees the free page's locks without a reason: which card day the server holds, and what fixes it */
export function ownerNote(F, me) { if (!me || !me.owner || !F || !F.today) return ''; const T = F.today, d = T.d, C = CARD.c;
  if (!(T.picks || []).some(x => x && x.hidden)) return '';
  const day = x => { const t = Date.parse(x + 'T12:00:00'); return isFinite(t) ? new Date(t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : x; };
  const why = CARD.why === 'err' ? 'The members’ card server didn’t answer.' : C && C.today && C.today.d !== d ? `The server holds the card for ${day(C.today.d)}, not ${day(d)}.`
    : `Today’s full card (${day(d)}) hasn’t reached the server yet${CARD.last ? ` (the last one was ${day(CARD.last)})` : ''}.`;
  return `<div class="vipstrip ownernote" role="status"><div><h3>Owner view: picks still sealed</h3><p>${why} Open the machine and tap Publish: the card now goes straight to your account. This checks again every minute.</p></div></div>`; }
/* the chatroom's join form for a signed-in account: a name, no invite code */
export const joinForm = (name, esc) => `<form class="joinchat" data-form="chat-join"><p><b>You’re signed in.</b> Pick the name you’ll post under.</p>
        <div class="jc-row"><label><span>Your name</span><input name="name" maxlength="20" autocomplete="nickname" placeholder="Hoops Fan" value="${esc(name || '')}"></label><input type="hidden" name="code" value=""></div>
        <button type="submit" class="btn foil">Join the chat</button><p class="chat-err" id="joinErr" role="alert"></p></form>`;
/* v3.5.61 · Chris, Dec 6: "even if you sign up without a paid subscription you can use the regular chat". No invite code: any signed-in
   account posts, free ones too; the owner's own account posts as TheDesk (with the owner tools); everyone else is told to sign in.
   The VIP lounge keeps its own Yearly-only door. */
export const chatForm = (me, P, esc) => (me ? me.owner : P && P.owner) ? `<form class="joinchat" data-form="chat-join"><p><b>You’re the owner.</b> You post as TheDesk, with the owner tools.</p>
        <input type="hidden" name="name" value="TheDesk"><input type="hidden" name="code" value=""><button type="submit" class="btn foil">Post as TheDesk</button><p class="chat-err" id="joinErr" role="alert"></p></form>`
  : me || P ? joinForm((me || P).name, esc)
  : `<div class="joinchat"><p><b>Want to post?</b> Sign in to post. A free account works, no invite code.</p>
        <div class="row"><button type="button" class="btn foil" data-go="me">Sign in or sign up</button></div></div>`;
