/* v103 · VIP in the account room, and the owner's numbers in Admin. Loaded only for a signed-in account or the Admin room.
   Chris, Nov 30 ("Yes to all"): buying VIP on Whop unlocks VIP and Back a Character in the app by itself, until the plan renews. The member
   pastes the license key from their orders on Whop; TheDesk checks it with Whop (never in the app) and the account unlocks for as long as the
   plan runs. The owner's numbers: free to paid, the Character of the Day's readers, phones with alerts on, the books members back. */
import { JOIN_OFF } from './gates.js?v=1';
const D = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' });
const N = n => (n == null ? '—' : Number(n).toLocaleString('en-US'));
const KEY = /^[A-Za-z0-9_-]{8,80}$/;

/* v3.5.50 · each plan on the account, one line: "NFL League Pass · through Feb 25" (an account can hold a monthly and league passes) */
const LIVE = new Set(['active', 'trialing', 'past_due', 'completed']);
export function plans(me, A) {
  const L = ((me && me.whops) || []).filter(w => w && LIVE.has(w.st) && (w.until || 0) > Date.now()); if (!L.length) return '';
  return `<ul class="vc-plans">${L.map(w => `<li><b>${A.esc(w.label || 'VIP')}</b> · ${w.plan === 'pass' ? 'until ' + D(w.until) : w.plan === 'league' ? 'through ' + D(w.end || w.until) : w.cancel && w.end ? 'ends ' + D(w.end) : w.end ? 'renews ' + D(w.end) : 'on'}</li>`).join('')}</ul>`;
}
/* the box that takes a key (a free account, or a League Pass holder adding a plan) */
const box = (me, A, sub, more) => `<form data-form="vipclaim" autocomplete="off" novalidate><label>Whop license key<input name="key" maxlength="80" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="WHOP-XXXX-XXXX-XXXX"></label><button class="btn" type="submit">${more ? 'Add this plan' : 'Unlock VIP'}</button></form>
    <p class="chat-err" id="vipErr" role="alert"></p>`;

/* the account room: how long VIP runs, or the box that unlocks it */
export function slot(el, me, A, sub) {
  if (!el) return; if (!me || me.owner) { el.innerHTML = ''; return; }
  const w = me.whop, lg = me.access && !me.access.all && (me.access.sp || []).length;
  if (JOIN_OFF && !me.member && !lg && !w && !/[?&]key=1/.test(location.search)) { el.innerHTML = ''; return; }   /* nothing on this account to show; terms.html has the way in for a key somebody already bought */
  if (me.member) {
    const viaWhop = w && w.st && w.until >= (me.vip || 0) - 1000;
    const why = !viaWhop ? 'The desk switched it on for you.'
      : w.st === 'past_due' ? 'Whop couldn’t take the last payment. Update it on Whop to keep VIP.'
      : w.cancel ? `Your Whop plan is set to end${w.end ? ' on ' + D(w.end) : ''}. Renew it on Whop to keep VIP.`
      : w.st === 'completed' ? 'Paid once on Whop. Nothing to renew.'
      : `Your Whop plan renews${w.end ? ' on ' + D(w.end) : ''}, and this account keeps up with it.`;
    const head = !viaWhop ? `You’re a member${me.vip ? ' through ' + D(me.vip) : ''}` : w.cancel && w.end ? `You’re a member through ${D(w.end)}` : 'You’re a member';
    el.innerHTML = `<div class="paper vipcard on"><span class="vc-tag" aria-hidden="true">VIP</span><div class="vc-b"><b>${head}</b><p>${why}</p>
      ${plans(me, A)}<div class="row"><button type="button" class="btn sm" data-go="bank">Back a Character</button>${me.access && me.access.year ? '<button type="button" class="btn sm vl-open" data-go="lounge">👑 The VIP Lounge</button>' : ''}</div></div></div>`;
    return; }
  if (lg) { el.innerHTML = `<div class="paper vipcard on" id="vipClaim"><span class="vc-tag" aria-hidden="true">PASS</span><div class="vc-b"><b>Your League Pass is on</b>
    <p>Your league’s picks, parlays and props open the minute the card locks, and you can post in the members’ chat. Every other league opens at least 30 minutes before its games, like the free card.</p>${plans(me, A)}
    ${me.checkout ? `<p class="note">Bought another plan on Whop? Paste its license key to add it.</p>${box(me, A, sub, true)}` : ''}</div></div>`; return; }
  if (!me.checkout) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="paper vipcard" id="vipClaim"><span class="vc-tag" aria-hidden="true">VIP</span><div class="vc-b"><b>Bought VIP on Whop?</b>
    <p>Paste the license key from your orders on Whop (it starts with WHOP-). This account unlocks right away, for as long as your plan runs: VIP and Back a Character on Monthly, Yearly or a 2-Day Pass, your league on a League Pass.</p>
    ${box(me, A, sub, false)}
    ${w && w.st ? `<p class="note">Your last plan (key ending ${A.esc(w.k4 || '')}) is ${A.esc(w.st.replace('_', ' '))} on Whop. A new key unlocks it again.</p>` : ''}
    ${sub ? `<p class="note">Not a member yet? <a href="${A.esc(sub)}" target="_blank" rel="noopener">Join on Whop</a>, then paste your key here.</p>` : ''}</div></div>`;
}

/* the box's Unlock button */
export async function claim(f, A) {
  const P = A.acctPass(), n = document.getElementById('vipErr'), key = String((f.key && f.key.value) || '').trim(), say = t => { if (n) n.textContent = t; };
  say(''); if (!P) { A.go('me', true); return; }
  if (!KEY.test(key)) { say(key ? 'That doesn’t look like a Whop key. Copy it from your orders on Whop: it starts with WHOP-.' : 'Paste your Whop license key first.'); return; }
  const b = f.querySelector('button[type="submit"]'); if (b) { b.dataset.was = b.textContent; b.disabled = true; b.textContent = 'Checking with Whop…'; }
  try { const j = await A.acctApi('/acct/vip/claim', { token: P.token, key }); A.toast(`${j.plan === 'league' || j.plan === 'pass' ? (j.label || 'Your pass') : 'VIP'} is on${j.until ? ' through ' + D(j.until) : ''}`); await A.reload(); }
  catch (e) { say(/fetch|network|load failed/i.test(e.message) ? 'Couldn’t reach TheDesk. Check your connection and try again.' : e.message); if (b) { b.disabled = false; b.textContent = /Add/.test(b.dataset.was || '') ? 'Add this plan' : 'Unlock VIP'; } }
}

/* "Unlock it with your key" on Join and in Back a Character: to the box, ready to paste */
export function act(k, a, A) {
  if (k !== 'vipkey') return;
  const P = A.acctPass(); A.go('me', true);
  if (!P) { A.toast('Sign in, then paste your Whop key in your account'); return; }
  let t = 0; const find = () => { const i = document.querySelector('#vipClaim input[name="key"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); } else if (++t < 20) setTimeout(find, 150); };
  find();
}

/* Admin → Overview: the business */
export function numbers(el, St, A) {
  if (!el || !St || !St.k) return; const K = St.k, L = St.days || [];
  const tile = (v, l, sub, cls) => `<div class="adt ${cls || ''}"><b>${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const wk = f => L.slice(-7).reduce((a, x) => a + (+f(x) || 0), 0), mx = Math.max(1, ...L.map(x => +x.cv || 0));
  el.innerHTML = `<h3 class="adh">The business</h3><div class="adgrid">
    ${tile(K.conv == null ? '—' : K.conv + '%', 'Free to paid', `${N(K.paid)} paying of ${N(K.free)} accounts · ${N(wk(x => x.pd))} new this week`, K.paid ? 'gold' : '')}
    ${tile(N(K.cotd1), 'Read the Character of the Day', `today · ${N(wk(x => x.cv))} reads this week`)}
    ${tile(N(K.alerts), 'Phones with alerts on', K.alerts == null ? 'alerts can’t be reached' : `${N(K.alertsSent)} sent today`)}
    ${tile(N(K.backed), 'Books backed', `${N(K.backers)} member${K.backers === 1 ? '' : 's'} backing a character`)}</div>
    <div class="adrd">${L.map(x => `<div title="${A.esc(x.d)}: ${+x.cv || 0} read the Character of the Day${x.pd ? `, ${x.pd} new paid` : ''}"><span class="a" style="height:${((+x.cv || 0) / mx) * 100}%"></span>${x.pd ? `<b class="pd">${x.pd}</b>` : ''}<em>${A.esc(String(x.d).slice(8))}</em></div>`).join('')}</div>
    <p class="adkey"><i class="a"></i>Read the Character of the Day <i class="pd"></i>New paid members that day</p>
    ${K.checkout ? '' : '<p class="note">Whop isn’t connected yet, so paid members are the ones marked by hand. Once the Whop key is in the chat server’s secrets, buying VIP unlocks accounts by itself.</p>'}`;
}
