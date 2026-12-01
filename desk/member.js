/* v3.5.50 · THE MEMBERS' CARD in the app. Chris, Dec 1 ("Build it"): each Whop plan opens only what it pays for. The public page seals the
   Best 3 and every character's calls until 30 minutes before their games and carries no VIP blocks. A signed-in member's account reads its
   plan's part of the members' card from TheDesk (chat/card-lib.mjs) and it lays over the public page: Monthly, Yearly and a 2-Day Pass get
   all of it, a League Pass its own league. It's never saved on the phone, and signing out takes it away. */
export const CARD = { c: null, at: 0, on: false, busy: false };
const KEYS = ['today', 'parlay', 'vip', 'characters', 'board', 'founder', 'props', 'bloodlines'];
/* the public page with the member's card over it, only for the same card day */
export function withCard(F) { const C = CARD.c; if (!F || !C || !C.today || !F.today || C.today.d !== F.today.d) return F;
  const o = { ...F }; for (const k of KEYS) if (C[k] != null) o[k] = C[k]; o.member = C.member || { all: false, sp: [] }; return o; }
export const entitled = me => !!(me && (me.owner || me.member || (me.access && ((me.access.sp || []).length || me.access.all))));
/* D: { pass, me, api, refeed } from the app */
export async function cardLoad(D) { const P = D.pass, drop = () => { if (CARD.c) { CARD.c = null; D.refeed(); } };
  if (!P || !entitled(D.me)) { CARD.on = false; drop(); return; }
  if (CARD.busy) return; CARD.busy = true; CARD.on = true;
  try { const j = await D.api('/acct/card', { token: P.token }); CARD.at = Date.now(); const c = j && j.card;
    if (c && JSON.stringify(c) !== JSON.stringify(CARD.c)) { CARD.c = c; D.refeed(); } else if (!c) drop(); }
  catch (e) { if (e.status === 403) { CARD.on = false; drop(); } } finally { CARD.busy = false; } }
/* the chatroom's join form for a paid account: a name, no invite code */
export const joinForm = (name, esc) => `<form class="joinchat" data-form="chat-join"><p><b>You’re a member.</b> Pick the name you’ll post under.</p>
        <div class="jc-row"><label><span>Your name</span><input name="name" maxlength="20" autocomplete="nickname" placeholder="Hoops Fan" value="${esc(name || '')}"></label><input type="hidden" name="code" value=""></div>
        <button type="submit" class="btn foil">Post as a member</button><p class="chat-err" id="joinErr" role="alert"></p></form>`;
