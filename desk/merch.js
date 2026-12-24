/* v139 · THE DESK SHOP and THE MONTHLY DROP (Chris, Dec 24: "I want to get merch available … subscribers should be entered into raffles (no
   cost to apply …) where we give away free merch … coffee mugs, t shirts, hoodies, keychains … also available for purchase directly thru the app").
     · the Shop: TheDesk's own designs, printed when ordered and shipped by the merch partner (Fourthwall: no inventory, no monthly fee,
       it is the seller of record, so it collects the sales tax and answers order questions). Checkout happens on the partner's secure page.
     · the Monthly Drop: a free merch drawing. One entry per person, the same for a free account and a paid one, so paying never buys a better
       chance; the official rules add a free entry by email. Winners hear it in their inbox and claim with a free link: pick a size, enter an
       address, pay nothing. Kept apart from picks, bets and D$, always.
   One room (#shop) with two sides, the Shop and the Drop. Loaded the first time it opens. Until the owner turns the shop on (SHOP.url), every button reads "Opens soon". */
let A = null, SUB = 'shop'; const $ = s => document.querySelector(s);
const CHAT = 'https://thedesk-chat.ironsilkstrategies.workers.dev';
const isOwner = () => { const P = A.acctPass(); return !!(P && P.owner); };
const subSw = () => `<div class="compsw mx-sw" role="tablist">${[['shop', '🛍 Shop'], ['drop', '🎁 Monthly Drop']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${SUB === k}" class="${SUB === k ? 'on' : ''}" data-act="mxsub" data-k="${k}">${l}</button>`).join('')}</div>`;
export const SHOP = {
  url: '',   /* the Fourthwall shop's address (e.g. https://shop.thedesk.app); empty = the shop isn't open yet */
  rules: 'drop-rules.html',
  items: [
    { k: 'tee-locked', name: 'LOCKED. tee', line: 'The face-down slip. Locked before the games, graded at the final.', price: 32, slug: 'locked-tee', tag: 'Tee' },
    { k: 'hoodie-best3', name: 'The Best 3 hoodie', line: 'The crest: crown, three, and the record it stands on.', price: 58, slug: 'best-3-hoodie', tag: 'Hoodie', hot: true },
    { k: 'mug-noline', name: 'No Line. No Pick. mug', line: 'House rule No. 1, for the 8 AM line check.', price: 22, slug: 'no-line-no-pick-mug', tag: 'Mug' },
    { k: 'tee-sniper', name: 'Sniper Status tee', line: 'Earned in the lane, never given.', price: 32, slug: 'sniper-status-tee', tag: 'Tee' },
    { k: 'key-badge', name: 'The Badge keychain', line: 'TheDesk badge in clear acrylic, on a brass ring.', price: 12, slug: 'badge-keychain', tag: 'Keychain' }] };
const GW = { d: null, busy: false, err: '', at: 0, adm: null, mine: null };
const img = k => `img/merch/${k}.jpg`;
const money = n => '$' + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0);
const imgFor = item => { const s = String(item || '').toLowerCase(); return img(/hood/.test(s) ? 'hoodie-best3' : /mug/.test(s) ? 'mug-noline' : /key/.test(s) ? 'key-badge' : /sniper/.test(s) ? 'tee-sniper' : 'tee-locked'); };
const left = ms => { if (ms <= 0) return 'closed'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };
const when = t => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(t)) + ' CT';
function css() { if ($('#merchCss')) return; const l = document.createElement('link'); l.id = 'merchCss'; l.rel = 'stylesheet'; l.href = 'merch.css?v=1'; document.head.appendChild(l); }
async function gwLoad(force) { if (!force && GW.d && Date.now() - GW.at < 30e3) return GW.d; const P = A.acctPass();
  try { GW.d = P ? await A.acctApi('/acct/gw', { token: P.token }) : await (await fetch(CHAT + '/acct/gw', { cache: 'no-store' })).json(); GW.err = ''; }
  catch (e) { GW.err = 'The drawing can’t be reached right now.'; } GW.at = Date.now(); return GW.d; }

/* ── the Shop ── */
function shopHtml() {
  const open = !!SHOP.url, D = GW.d, live = D && D.open;
  const card = it => `<article class="mx-card${it.hot ? ' hot' : ''}"><div class="mx-shot"><img src="${img(it.k)}" alt="${A.esc(it.name)} in TheDesk’s gold and black" loading="lazy" width="800" height="800">${it.hot ? '<span class="mx-hot">Best seller pick</span>' : ''}<span class="mx-tag">${A.esc(it.tag)}</span></div>
    <div class="mx-body"><h3>${A.esc(it.name)}</h3><p>${A.esc(it.line)}</p><div class="mx-buy"><b class="num">${money(it.price)}</b>${open ? `<a class="btn foil sm" href="${A.esc(SHOP.url.replace(/\/$/, '') + '/products/' + it.slug)}" target="_blank" rel="noopener">Get it</a>` : '<span class="btn line sm" aria-disabled="true">Opens soon</span>'}</div></div></article>`;
  return `<div class="mx-hero"><p class="mx-kick">TheDesk · Merch</p><h1 class="title mx-foil">The Desk Shop</h1>
    <p class="lede">Gear from the counter, in the desk’s own gold and black. <b>Printed when you order</b> and shipped to your door, so nothing sits in a warehouse.</p></div>
    <button type="button" class="mx-dropstrip" data-act="mxsub" data-k="drop"><span class="mx-gift" aria-hidden="true">🎁</span><span><b>Win it free: ${A.esc(D && !D.none && D.title || 'The Monthly Drop')}</b><small>${live ? `Closes in ${left(D.closes - Date.now())} · free to enter, one entry each` : 'Free to enter, one entry each. The next drawing opens soon.'}</small></span><span class="mx-go">Enter →</span></button>
    <div class="mx-grid">${SHOP.items.map(card).join('')}</div>
    <p class="note mx-fine">Checkout, shipping and sales tax happen on our merch partner’s secure page, and its team answers order questions. Merch never touches your picks, tickets or D$.</p>`;
}

/* ── the Monthly Drop ── */
function dropHtml() {
  const D = GW.d, P = A.acctPass(), owner = isOwner(), now = Date.now();
  const has = D && !D.none && D.status !== 'off', live = has && D.open;
  const prizes = has ? `<div class="mx-prizes">${D.prizes.map(p => `<div class="mx-prize"><img src="${imgFor(p.item)}" alt="" width="800" height="800" loading="lazy"><div><b>${p.n > 1 ? p.n + ' × ' : ''}${A.esc(p.item)}</b><small>Retail value ${money(p.arv)}${p.n > 1 ? ' each' : ''}</small></div></div>`).join('')}</div>` : '';
  const clockHtml = has ? `<div class="mx-clock"><div><span>${live ? 'Closes in' : D.status === 'drawn' ? 'Drawn' : now < D.opens ? 'Opens' : 'Closed'}</span><b class="num">${live ? left(D.closes - now) : D.status === 'drawn' ? when(D.drawnAt || D.closes) : now < D.opens ? when(D.opens) : when(D.closes)}</b></div><div><span>Entries</span><b class="num">${D.n}</b></div><div><span>Prizes</span><b class="num">${D.prizes.reduce((s, p) => s + p.n, 0)}</b></div></div>` : '';
  let enter = '';
  if (live && !owner) enter = !P ? `<div class="paper mx-enter"><b>Enter free with a free account</b><p>Signing up costs nothing and takes a minute. A free account and a paid one get the same single entry.</p><div class="row"><button type="button" class="btn" data-go="me">Sign up or sign in</button></div></div>`
    : D.mine ? `<div class="paper mx-enter in"><b>✓ You’re in ${A.esc(D.title)}</b><p>Winners are drawn ${A.esc(when(D.closes))} and hear it in their inbox here.</p><label class="mx-chk"><input type="checkbox" data-act="gwauto" ${GW.d.auto ? 'checked' : ''}> Keep me in every month’s drawing</label></div>`
      : `<div class="paper mx-enter"><b>One tap, one entry</b><label class="mx-chk"><input type="checkbox" id="gwOk"> I’m 21 or older, I live in the US, and I’ve read the <a href="${SHOP.rules}" target="_blank" rel="noopener">official rules</a></label><label class="mx-chk"><input type="checkbox" id="gwAuto" ${GW.d.auto ? 'checked' : ''}> Keep me in every month’s drawing</label><div class="row"><button type="button" class="btn foil" data-act="gwenter" ${GW.busy ? 'disabled' : ''}>Enter the drawing</button></div></div>`;
  const won = has && D.won && D.won.length ? `<div class="mx-won">🎉 <b>You won ${A.esc(D.won.join(' and '))}.</b> Your claim message is in your <button type="button" class="link" data-go="me">inbox</button>.</div>` : '';
  const winners = has && D.winners && D.winners.length ? `<h2 class="h2">This drawing’s winners</h2><div class="mx-wins">${D.winners.map(w => `<div><b>${A.esc(w.name)}</b><small>${A.esc(w.prize)}</small></div>`).join('')}</div>` : '';
  const past = (D && D.hist || []).filter(h => h.winners && h.winners.length).slice(0, 3).map(h => `<div class="mx-past"><b>${A.esc(h.title)}</b><span>${h.winners.map(w => A.esc(w.name)).join(' · ')}</span></div>`).join('');
  return `<div class="mx-hero drop"><p class="mx-kick">Free merch · every month</p><h1 class="title mx-foil">The Monthly Drop</h1>
    <p class="lede"><b>No purchase necessary.</b> One entry per person: a free account and a paid one get the exact same chance. Winners are drawn at random and get their merch free, shipping included.</p></div>
    ${GW.err ? `<p class="chat-err" role="alert">${A.esc(GW.err)}</p>` : ''}${won}
    ${has ? `<h2 class="h2">${A.esc(D.title)}</h2>${clockHtml}${prizes}${enter}` : `<div class="paper mx-enter"><b>The next drawing opens soon</b><p>Turn on “Keep me in” and you’re entered the moment it opens.</p>${P && !owner ? `<label class="mx-chk"><input type="checkbox" data-act="gwauto" ${D && D.auto ? 'checked' : ''}> Keep me in every month’s drawing</label>` : ''}</div>`}
    ${winners}${past ? `<h2 class="h2">Past drops</h2>${past}` : ''}
    <p class="note mx-fine">No account? Enter free by email, as the <a href="${SHOP.rules}" target="_blank" rel="noopener">official rules</a> explain. 21+, US residents, void where prohibited. The Monthly Drop has nothing to do with picks, tickets, D$ or any bet.</p>
    <div class="row"><button type="button" class="btn line" data-act="mxsub" data-k="shop">See the shop</button></div>
    ${owner ? ownerHtml() : ''}`;
}
function ownerHtml() { const D = GW.d, has = D && !D.none, live = has && D.status === 'open', a = GW.adm;
  return `<section class="paper mx-own"><b>🛠 Owner · the drawing</b>
    ${!live ? `<p>Open a drawing: one prize per line as <i>item | retail value | how many</i>. The whole drawing stays under $500.</p>
      <input id="gwTitle" class="mx-in" placeholder="The Monthly Drop · January" maxlength="60"><label class="mx-lbl">Closes (Central)<input id="gwClose" type="datetime-local" class="mx-in"></label>
      <textarea id="gwPrizes" class="mx-in" rows="4">The Best 3 hoodie | 58 | 1\nLOCKED. tee | 32 | 2\nNo Line. No Pick. mug | 22 | 1</textarea><div class="row"><button type="button" class="btn foil sm" data-act="gwopen">Open the drawing</button></div>`
    : `<p>${D.n} entries · closes ${A.esc(when(D.closes))}</p><div class="row"><input id="gwEmail" class="mx-in" placeholder="Email entry: address" type="email"><input id="gwEname" class="mx-in" placeholder="Name"><button type="button" class="btn sm" data-act="gwadd">Add email entry</button></div>
      <div class="row"><button type="button" class="btn line sm" data-act="gwlist">List entries</button><button type="button" class="btn foil sm" data-act="gwdraw" ${Date.now() < D.closes ? 'disabled' : ''}>Draw the winners</button><button type="button" class="btn line sm" data-act="gwcancel">Call it off</button></div>`}
    ${a ? `<div class="mx-adm">${a}</div>` : ''}</section>`; }

function paint() { const el = $('#v-shop'); if (!el) return; document.title = (SUB === 'drop' ? 'The Monthly Drop: free merch' : 'The Desk Shop') + ' — TheDesk'; el.innerHTML = subSw() + (SUB === 'drop' ? dropHtml() : shopHtml()); }
export function view(api, sub) { A = api; css(); if (sub) SUB = sub; paint(); gwLoad(true).then(() => { if (A.tab() === 'shop') paint(); }); if (!view.bound) { view.bound = true; bind(); } }
function bind() {
  const re = async () => { await gwLoad(true); if (A.tab() === 'shop') paint(); };
  const adm = async (body, show) => { const P = A.acctPass(); try { const j = await A.acctApi('/acct/gw/admin', { token: P.token, ...body }); GW.adm = show ? show(j) : ''; await re(); A.toast('Done'); } catch (e) { A.toast(e.message); } };
  document.addEventListener('change', async e => { const c = e.target.closest('[data-act="gwauto"]'); if (!c) return; const P = A.acctPass(); if (!P) return;
    try { await A.acctApi('/acct/gw/enter', { token: P.token, ok: true, auto: c.checked }).catch(x => { if (x.status !== 404 && x.status !== 409) throw x; }); A.toast(c.checked ? 'You’re in every month' : 'Monthly entry is off'); await re(); } catch (x) { A.toast(x.message); c.checked = !c.checked; } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-act="mxsub"]'); if (!b) return; SUB = b.dataset.k === 'drop' ? 'drop' : 'shop'; paint(); window.scrollTo(0, 0); });
  document.addEventListener('click', async e => { const b = e.target.closest('[data-act^="gw"]'); if (!b || b.matches('input')) return; const act = b.dataset.act, P = A.acctPass(); if (!P) return;
    if (act === 'gwenter') { if (!($('#gwOk') || {}).checked) { A.toast('Tick the box to confirm first'); return; } GW.busy = true;
      try { await A.acctApi('/acct/gw/enter', { token: P.token, ok: true, auto: !!($('#gwAuto') || {}).checked }); A.toast('You’re in. Good luck'); } catch (x) { A.toast(x.message); } GW.busy = false; await re(); }
    if (act === 'gwopen') { const lines = String(($('#gwPrizes') || {}).value || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(x => x[0]);
      const v = ($('#gwClose') || {}).value; const closes = v ? new Date(v + ':00-06:00').toISOString() : '';
      await adm({ op: 'open', title: ($('#gwTitle') || {}).value || '', closes, prizes: lines.map(([item, arv, n]) => ({ item, arv: +arv || 0, n: +n || 1 })) }); }
    if (act === 'gwadd') await adm({ op: 'add', email: ($('#gwEmail') || {}).value || '', name: ($('#gwEname') || {}).value || '' }, j => `${j.already ? 'Already entered.' : 'Added.'} ${j.n} entries.`);
    if (act === 'gwlist') await adm({ op: 'list' }, j => `<ol>${j.entries.map(x => `<li>${A.esc(x.who)} <small>${x.src}</small></li>`).join('')}</ol>`);
    if (act === 'gwdraw' && confirm('Draw the winners now? It can’t be undone.')) await adm({ op: 'draw' }, j => `<b>${j.pool} entries. Winners:</b><ol>${j.winners.map(w => `<li>${A.esc(w.name)}${w.email ? ' · ' + A.esc(w.email) : ''} → ${A.esc(w.prize)}</li>`).join('')}</ol><p>App winners have a message in their inbox. Reply there with each one’s Fourthwall giveaway link; email winners need an email from you.</p>`);
    if (act === 'gwcancel' && confirm('Call off this drawing?')) await adm({ op: 'cancel' }); });
}
