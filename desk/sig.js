/* v165 · Every official pick, on a character's page (record.js).
   v121 · The Retreat on a character's page (twin meter, its new walk in life, its confidence recipe, its life story) and "Why 66%" on its Top 5.
   v116 · live score, clock, live chance, 📺 Gamecast and the final on every open row (see liveOf below).
   v113 · machine v3.5.57 · WAVE 3 (Dec 6, Chris: "Yes"): Draft Night on the Cast list (the order, who claimed what each round, co-signs
   and Duels) and on each character's page (the calls it co-signs, its Duels, its Signature Game SGP).
   v112 · machine v3.5.56 · CHARACTER PARLAYS, WAVES 1 AND 2 (Dec 6, Chris: "Build Waves 1 and 2"). Loaded only when the Cast tab opens.
   On the Cast list: the Surgical Slip, one leg from each character's sharpest lane, one leg per game, 5 to 10 legs, with its true chance,
   its price, its expected return, a round robin by 3s and 4s and a small stake. On a character's page: its Signature Strengths (Sniper,
   Steady, Noise, Trap), its Leg License (how many legs it has earned on each kind of ticket and what the next rung takes) and its Top 5
   picks and Top 5 props of the day, official or not. Everything here comes from the feed; sealed rows stay sealed (the machine decides). */
const CSS = `.sg-b{display:inline-block;font-size:.72em;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:.1em .45em;border-radius:.4em;margin-left:.35em;vertical-align:.1em}
.sg-sniper{background:rgba(22,163,74,.16);color:#15803d}.sg-steady{background:rgba(37,99,235,.13);color:#1d4ed8}.sg-noise{background:rgba(120,120,120,.16);color:#666}.sg-trap{background:rgba(220,38,38,.13);color:#b91c1c}
.sg-x{text-decoration:line-through;opacity:.7}.sg-sum{display:flex;flex-wrap:wrap;gap:.4em 1em;margin:.4em 0 .6em}.sg-sum b{font-variant-numeric:tabular-nums}
.sg-dot{display:inline-block;width:.7em;height:.7em;border-radius:50%;margin-right:.4em;vertical-align:-.05em}.sg-lic{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em}
.sg-lic>div{padding:.55em .6em}.sg-lic b{display:block;font-size:1.35em}.sg-lic small{display:block;opacity:.75;line-height:1.3}
#sigx .sg-gc{width:100%;margin:2px 0 8px}#sigx .sg-why{display:block;font-size:.85em;opacity:.8;margin-top:2px}.sg-tw{margin:.3em 0 .6em}.sg-twl{font-size:.95em}.sg-twb{height:.5em;border-radius:.25em;background:rgba(127,127,127,.18);overflow:hidden;margin:.3em 0}.sg-twb i{display:block;height:100%}.sg-tw small{opacity:.75}#sigx .sg-on{color:#d93025}#sigx .pc{font-variant-numeric:tabular-nums;font-weight:700;text-align:right}#sigx .pc small{display:block;font-weight:400;opacity:.7;font-size:.75em}`;
let styled = false;
const pctS = p => Math.round((+p || 0) * 100) + '%';
const signed = (x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(+x || 0).toFixed(d);
const BADGE = { sniper: 'Sniper', steady: 'Steady', noise: 'Noise', trap: 'Trap' };
const KIND = { game: 'Game tickets', suit: 'Skill tickets', props: 'Props tickets' };
const mk = p => (p.push ? '<span class="mk p">=</span>' : p.hit === true ? '<span class="mk w">✓</span>' : p.hit === false ? '<span class="mk l">✗</span>' : '<span class="mk o">•</span>');
/* v116 · Dec 6, 2:26 PM, Chris: "Make sure we have live updates on the newest features with score and gamecast options" (and 2:27 PM,
   on Draft Night's round-by-round list: "Even these features as well"). Every open row here now reads its game the way LongShot legs and
   the Sweat Board do: the live score, clock and live chance while it plays, a 📺 Gamecast button once it starts, ✓/✗ the moment it's
   decided, then the final. It's the app's own live reader (passed in from app.js), so the grades match every other page. */
function liveOf(p, H, ctx) {
  if (!p || p.hidden || !H.legState) return null;
  const q = ctx && !p.game ? { ...p, sp: p.sp || ctx.sp, game: ctx.game } : p, g = H.withGame ? H.withGame(q) : q;
  if (!g || !g.game || !g.sp) return null;
  let X; try { X = H.legState(g); } catch (e) { return null; }
  const L = X.lv, gc = L && L.id && L.state !== 'pre' ? `<button type="button" class="g-gc sg-gc${L.state === 'in' ? ' live' : ''}" data-go="gc=${H.esc(g.sp)}:${H.esc(L.id)}">📺 Gamecast${L.state === 'in' ? ' · live' : ' · every play'}</button>` : '';
  let line = ''; try { line = H.liveLine(g) || ''; } catch (e) { }
  return { st: X.st, line, gc };
}
const mkL = (p, N) => !N ? mk(p) : N.st === 'w' ? '<span class="mk w">✓</span>' : N.st === 'l' ? '<span class="mk l">✗</span>' : N.st === 'p' ? '<span class="mk p">=</span>' : N.st === 'live' ? '<span class="mk o sg-on">●</span>' : mk(p);
const legCls = N => 'leg' + (N && N.st === 'live' ? ' is-live' : '');
/* how a ticket stands right now, from its rows: hit, missed, push, live */
function tally(rows, H, ctx) { const n = { w: 0, l: 0, p: 0, live: 0 }; (rows || []).forEach(r => { const N = liveOf(r, H, ctx), st = N ? N.st : r.push ? 'p' : r.hit === true ? 'w' : r.hit === false ? 'l' : 'o'; if (n[st] != null) n[st]++; });
  return n.w + n.l + n.p + n.live ? `<span>${[n.w ? `<b>✓ ${n.w}</b> hit` : '', n.l ? `<b>✗ ${n.l}</b> missed` : '', n.p ? `<b>= ${n.p}</b> push` : '', n.live ? `<b class="sg-on">● ${n.live}</b> live` : ''].filter(Boolean).join(' · ')}</span>` : ''; }
let draftOpen = false, RX = null;

function sealedRow(p, H, who, noun) {
  const u = p.unlockAt;
  return `<div class="leg"><div class="li"><span class="mk h">•</span><span class="pk">Sealed ${noun || (p.kind === 'prop' ? 'prop' : who ? 'leg' : 'pick')}<small>${H.esc([who, H.LEAGUE[p.sp], u ? 'opens ' + H.clock(u) : 'members only until it’s graded'].filter(Boolean).join(' · '))}</small></span></div></div>`;
}
function pickRow(p, H, extra, ctx) {
  if (!p || p.hidden) return sealedRow(p || {}, H);
  const N = liveOf(p, H, ctx);
  const sub = [H.LEAGUE[p.sp], p.gl, p.off == null ? '' : p.off ? 'official' : 'not official', p.lane ? p.lane + (p.b ? ' · ' + BADGE[p.b] : '') : '', p.rec ? p.rec + ' on him before' : ''].filter(Boolean).join(' · ');
  return `<div class="${legCls(N)}"><div class="li">${mkL(p, N)}<span class="pk">${H.esc(p.pick)}${p.price != null ? ' ' + H.esc(H.odds(p.price)) : ''}<small>${H.esc(sub)}${extra || ''}</small>${N ? N.line : ''}</span><span class="pc">${pctS(p.p)}</span></div>${N ? N.gc : ''}</div>`;
}

function sigHtml(c, H) {
  const L = c.sig || []; if (!L.length) return '';
  const n = k => L.filter(x => x.b === k).length, sn = n('sniper'), tr = n('trap');
  const row = x => `<div class="leg"><div class="li"><span class="mk o">${x.b === 'sniper' ? '🎯' : '•'}</span><span class="pk${x.b === 'noise' ? ' sg-x' : ''}">${H.esc(x.lab)}<span class="sg-b sg-${x.b}">${BADGE[x.b]}</span><small>${x.w}–${x.l} · ${pctS(x.hr)} hit · ${signed(x.u)}u${x.rank ? ` · #${x.rank} of ${x.of}` : ''}</small></span><span class="pc">${signed(x.roi * 100, 0)}%<small>a call</small></span></div></div>`;
  return `<h2 class="h2">Signature strengths</h2><p class="note">${sn ? `<b>${sn}</b> Sniper lane${sn === 1 ? '' : 's'}` : 'No Sniper lane yet'}${tr ? `, <b>${tr}</b> trap` : ''}. Ranked by units after shrinking each record toward break-even, not by hit rate. A Noise lane wins often at short prices and still loses money, so it never goes in a slip.</p><div class="paper tix">${L.map(row).join('')}</div>`;
}

/* v121 · machine v3.5.61 · THE RETREAT (Dec 6, Chris: "a life coach simulator… a new walk in life meets mid life crisis resolved"; "All 3 of
   them!"; and the confidence %). Its twin meter (how often it lands where its closest twin does), the outlook it is trying or now walks by,
   how it sets its own confidence, and the last chapters of its life story in its own words. Shadow first: the machine decides. */
function retreatHtml(c, H) {
  const R = c.retreat; if (!R || (!R.twin && !R.trying && !R.walk && !(R.story || []).length)) return '';
  const tw = R.twin ? Math.round(R.twin.pct * 100) : null;
  const meter = tw == null ? '' : `<div class="sg-tw"><div class="sg-twl">Twin meter <b>${tw}%</b> with ${H.esc(R.twin.with)}</div><div class="sg-twb"><i style="width:${Math.max(4, Math.min(100, tw))}%;background:${tw > 85 ? '#d93025' : tw > 70 ? '#e8a33d' : '#16a34a'}"></i></div><small>${tw > 85 ? 'Close to a copy. The Retreat is working on it.' : tw > 70 ? 'Leans the same way often.' : 'Thinks for itself.'}</small></div>`;
  const now = R.walk ? `<p class="note"><b>New walk in life:</b> ${H.esc(R.walk.lab)} since ${H.esc(R.walk.since)}.</p>` : R.trying ? `<p class="note"><b>Trying quietly:</b> ${H.esc(R.trying.lab)}, day ${R.trying.day} of ${R.trying.of}. Its live picks don't change unless the trial holds.</p>` : R.watch ? `<p class="note">Winning as it is, so it only takes notes.</p>` : '';
  const cf = R.conf ? `<p class="note"><b>Its confidence:</b> ${R.conf.own ? 'its own recipe' : `testing its own recipe (day ${R.conf.day} of ${R.conf.of})`}, ${Math.round(R.conf.w * 100)}% the Sim's chance and ${Math.round((1 - R.conf.w) * 100)}% the price, checked against how often its own calls hit.</p>` : '';
  const st = (R.story || []).map(x => `<div class="leg"><div class="li"><span class="mk o">📖</span><span class="pk">${H.esc(x.t)}<small>${H.esc(x.d)}</small></span></div></div>`).join('');
  return `<h2 class="h2">The Retreat</h2>${meter}${now}${cf}${st ? `<div class="paper tix">${st}</div>` : ''}`;
}

function licHtml(c, H) {
  const A = c.lic; if (!A) return '';
  const box = k => { const L = A[k]; if (!L) return ''; const N = L.next;
    const how = !L.all ? 'No tickets graded yet' : N ? `To earn ${N.cap}: ${N.needN ? N.needN + ' more ticket' + (N.needN === 1 ? '' : 's') + ', ' : ''}units above zero${L.n ? ` (now ${signed(L.u, 2)}u)` : ''}, legs beating their prices by ${(N.bar * 100).toFixed(1)} points${L.n ? ` (now ${signed(L.edge * 100)})` : ''}` : 'Top rung';
    const last = (L.moves || []).slice(-1)[0];
    return `<div class="paper"><span>${KIND[k]}</span><b>${L.cap === 3 ? '2–3' : 'up to ' + L.cap} legs</b><small>${H.esc(how)}${last ? ` · ${last.why === 'earned' ? 'moved up' : 'moved down'} to ${last.to} on ${H.esc(String(last.d).slice(5))}` : ''}</small></div>`; };
  return `<h2 class="h2">Leg license</h2><p class="note">Everybody starts on 2–3 legs. It moves up a rung after 20 tickets with units above zero and legs that beat their real prices by the next bar. An 8-unit slide or a failed bar drops it a rung.</p><div class="sg-lic">${['game', 'suit', 'props'].map(box).join('')}</div>`;
}

function topHtml(c, H) {
  const P = c.top5 || [], Q = c.top5p || []; if (!P.length && !Q.length) return '';
  const why = p => (p && !p.hidden && (p.why || []).length ? `<span class="sg-why">Why ${pctS(p.p)}: ${H.esc(p.why.join(', '))}</span>` : '');
  return `${P.length ? `<h2 class="h2">Top 5 picks today</h2><p class="note">Its five best calls of the day, official or not.</p><div class="paper tix">${P.map(p => pickRow(p, H, why(p))).join('')}</div>` : ''}${Q.length ? `<h2 class="h2">Top 5 props today</h2><div class="paper tix">${Q.map(p => pickRow(p, H)).join('')}</div>` : ''}`;
}

function slipHtml(F, H) {
  const S = F.surgical; if (!S) return '';
  const head = `<h2 class="h2">The Surgical Slip</h2>`;
  if (!S.ok) return `${head}<p class="note">No slip today: ${H.esc(S.why || 'not enough Sniper-lane calls')}.${(S.noLane || []).length ? ` Still earning a Sniper lane: ${H.esc(S.noLane.join(', '))}.` : ''}</p>`;
  const done = S.result === 'win' ? ' · <b>Cashed</b>' : S.result === 'loss' ? ' · Lost' : '';
  const rr = (S.rr3 ? `Round robin by 3s: ${S.rr3.n} tickets, and at least one cashes ${pctS(S.rr3.any)} of the time. ` : '') + (S.rr4 ? `By 4s: ${S.rr4.n} tickets, ${pctS(S.rr4.any)}.` : '');
  const leg = l => { if (l.hidden) return sealedRow(l, H, l.name); const N = liveOf(l, H);
    return `<div class="${legCls(N)}"><div class="li">${mkL(l, N)}<span class="pk"><span class="sg-dot" style="background:${H.esc(l.color || '#888')}"></span>${H.esc(l.pick)}${l.price != null ? ' ' + H.esc(H.odds(l.price)) : ''}<small>${H.esc([l.name, l.lane, l.lrec, l.gl].filter(Boolean).join(' · '))}</small>${N ? N.line : ''}</span><span class="pc">${pctS(l.p)}</span></div>${N ? N.gc : ''}</div>`; };
  const now = tally(S.legs, H);
  return `${head}<p class="note">One leg from each character’s sharpest lane, one leg per game. Big slips hit rarely, so the stake stays small.</p>
    <div class="sg-sum"><span><b>${S.n}</b> legs</span><span><b>${H.esc(H.odds(S.price))}</b></span><span>True chance <b>1 in ${S.oneIn}</b></span><span>Expected return <b>${signed(S.ev * 100, 0)}%</b></span><span>Stake <b>${S.stake}u</b>${done}</span>${now}</div>
    <div class="paper tix">${S.legs.map(leg).join('')}</div>${rr ? `<p class="note">${rr}</p>` : ''}${(S.noLane || []).length ? `<p class="note">Sitting out until they earn a Sniper lane: ${H.esc(S.noLane.join(', '))}.</p>` : ''}`;
}

function coHtml(c, H) {
  const A = c.cosign || [], D = (c.picks || []).filter(p => p && !p.hidden && (p.duel || []).length); if (!A.length && !D.length) return '';
  const row = p => p.hidden ? sealedRow(p, H, 'co-sign', p.kind === 'prop' ? 'prop' : 'pick') : pickRow({ ...p, off: 1 }, H, ' · backs ' + H.esc(p.owner || ''));
  const du = p => pickRow(p, H, ' · Duel with ' + H.esc(p.duel.join(', ')));
  return `<h2 class="h2">Draft Night</h2>${A.length ? `<p class="note">Calls it backs that another character claimed first. They ride on the owner’s card, free a slot for its next call and still count in its record.</p><div class="paper tix">${A.map(row).join('')}</div>` : ''}${D.length ? `<p class="note">Duels: it took the other side of a play another character claimed.</p><div class="paper tix">${D.map(du).join('')}</div>` : ''}`;
}

function sgpHtml(c, H) {
  const S = c.sgp; if (!S) return '';
  const head = `<h2 class="h2">Signature Game SGP</h2>`;
  if (S.hidden) return `${head}<div class="paper tix">${sealedRow({ kind: 'sgp', sp: S.sp, unlockAt: S.unlockAt }, H, S.n + ' legs', 'ticket')}</div>`;
  const done = S.result === 'win' ? ' · <b>Cashed</b>' : S.result === 'loss' ? ' · Lost' : S.result === 'push' ? ' · Push' : '';
  const book = S.book != null ? `<span>Book <b>${H.esc(H.odds(S.book))}</b></span><span>Expected return <b>${signed(S.edge * 100, 0)}%</b></span>` : '<span>No book price on every leg</span>';
  return `${head}<p class="note">The one game it can call all the way: ${H.esc(S.gl || S.game)}, ${S.n} of its own calls.</p>
    <div class="sg-sum"><span>Its numbers <b>1 in ${S.oneIn}</b> (${H.esc(H.odds(S.fair))})</span>${book}${done}${tally(S.legs, H, S)}</div>
    <div class="paper tix">${S.legs.map(l => pickRow(l, H, '', S)).join('')}</div>
    <p class="note">Its chance multiplies each leg’s chance as if they were separate games. Legs inside one game move together in ways those numbers only partly see, so read it as a guide, not a promise.</p>`;
}

function draftHtml(F, H) {
  const D = F.draft; if (!D || !(D.picks || []).length) return '';
  const order = (D.order || []).map((o, i) => `${i + 1}. ${H.esc(o.name)}`).join(' · ');
  const by = {}; D.picks.forEach(p => { const r = p.r || 0; (by[r] = by[r] || []).push(p); });
  const leg = p => p.hidden ? sealedRow(p, H, p.name, p.kind === 'prop' ? 'prop' : 'pick') : pickRow({ ...p, off: 1 }, H, ' · ' + H.esc(p.name) + ((p.co || []).length ? ' · co-signed by ' + H.esc(p.co.join(', ')) : '') + ((p.duel || []).length ? ' · Duel with ' + H.esc(p.duel.join(', ')) : ''));
  const rounds = Object.keys(by).sort((a, b) => (+a || 99) - (+b || 99)).map(r => `<p class="note"><b>${+r ? 'Round ' + r : 'Earlier today'}</b></p><div class="paper tix">${by[r].map(leg).join('')}</div>`).join('');
  return `<h2 class="h2">Draft Night</h2><p class="note">Before the card goes out, the characters draft their plays: best form picks first, then a snake. One owner per play. The rest co-sign it, which frees their slot for another call. Taking the other side makes a Duel.</p>
    <div class="sg-sum"><span><b>${D.claims}</b> claims</span><span><b>${D.co}</b> co-sign${D.co === 1 ? '' : 's'}</span><span><b>${D.duels}</b> Duel${D.duels === 1 ? '' : 's'}</span>${tally(D.picks, H)}</div>
    <p class="note">Order: ${order}</p><details class="sg-rounds"${draftOpen ? ' open' : ''}><summary class="note">Every claim, round by round</summary>${rounds}</details>`;
}

export function paint(H) {
  const el = H.el; if (!el) return;
  if (!styled) { styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  el.innerHTML = H.c ? sigHtml(H.c, H) + retreatHtml(H.c, H) + licHtml(H.c, H) + topHtml(H.c, H) + sgpHtml(H.c, H) + coHtml(H.c, H) : slipHtml(H.F || {}, H) + draftHtml(H.F || {}, H);
  /* the live scores repaint this page every few seconds: the round-by-round list stays open (or shut) the way it was left */
  const d = el.querySelector && el.querySelector('details.sg-rounds'); if (d) d.addEventListener('toggle', () => { draftOpen = d.open; });
  /* v165 · every official pick it has posted, by day (record.js). Once loaded it draws in the same breath, so a live repaint never blinks */
  H.st = p => (liveOf(p, H) || {}).st; const rx = m => (H.c ? m.mount(H) : document.querySelector('#v-cast .castgrid') && m.grid(H)); if (RX) rx(RX); else import('./record.js?v=1').then(m => { RX = m; if (el.isConnected) rx(m); }).catch(() => { });
}
