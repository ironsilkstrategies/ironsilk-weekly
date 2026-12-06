/* v112 · machine v3.5.56 · CHARACTER PARLAYS, WAVES 1 AND 2 (Dec 6, Chris: "Build Waves 1 and 2"). Loaded only when the Cast tab opens.
   On the Cast list: the Surgical Slip, one leg from each character's sharpest lane, one leg per game, 5 to 10 legs, with its true chance,
   its price, its expected return, a round robin by 3s and 4s and a small stake. On a character's page: its Signature Strengths (Sniper,
   Steady, Noise, Trap), its Leg License (how many legs it has earned on each kind of ticket and what the next rung takes) and its Top 5
   picks and Top 5 props of the day, official or not. Everything here comes from the feed; sealed rows stay sealed (the machine decides). */
const CSS = `.sg-b{display:inline-block;font-size:.72em;font-weight:700;letter-spacing:.04em;text-transform:uppercase;padding:.1em .45em;border-radius:.4em;margin-left:.35em;vertical-align:.1em}
.sg-sniper{background:rgba(22,163,74,.16);color:#15803d}.sg-steady{background:rgba(37,99,235,.13);color:#1d4ed8}.sg-noise{background:rgba(120,120,120,.16);color:#666}.sg-trap{background:rgba(220,38,38,.13);color:#b91c1c}
.sg-x{text-decoration:line-through;opacity:.7}.sg-sum{display:flex;flex-wrap:wrap;gap:.4em 1em;margin:.4em 0 .6em}.sg-sum b{font-variant-numeric:tabular-nums}
.sg-dot{display:inline-block;width:.7em;height:.7em;border-radius:50%;margin-right:.4em;vertical-align:-.05em}.sg-lic{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em}
.sg-lic>div{padding:.55em .6em}.sg-lic b{display:block;font-size:1.35em}.sg-lic small{display:block;opacity:.75;line-height:1.3}
#sigx .pc{font-variant-numeric:tabular-nums;font-weight:700;text-align:right}#sigx .pc small{display:block;font-weight:400;opacity:.7;font-size:.75em}`;
let styled = false;
const pctS = p => Math.round((+p || 0) * 100) + '%';
const signed = (x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(+x || 0).toFixed(d);
const BADGE = { sniper: 'Sniper', steady: 'Steady', noise: 'Noise', trap: 'Trap' };
const KIND = { game: 'Game tickets', suit: 'Skill tickets', props: 'Props tickets' };
const mk = p => (p.push ? '<span class="mk p">=</span>' : p.hit === true ? '<span class="mk w">✓</span>' : p.hit === false ? '<span class="mk l">✗</span>' : '<span class="mk o">•</span>');

function sealedRow(p, H, who) {
  const u = p.unlockAt;
  return `<div class="leg"><div class="li"><span class="mk h">•</span><span class="pk">Sealed ${p.kind === 'prop' ? 'prop' : who ? 'leg' : 'pick'}<small>${H.esc([who, H.LEAGUE[p.sp], u ? 'opens ' + H.clock(u) : 'members only until it’s graded'].filter(Boolean).join(' · '))}</small></span></div></div>`;
}
function pickRow(p, H, extra) {
  if (!p || p.hidden) return sealedRow(p || {}, H);
  const sub = [H.LEAGUE[p.sp], p.gl, p.off ? 'official' : 'not official', p.lane ? p.lane + (p.b ? ' · ' + BADGE[p.b] : '') : '', p.rec ? p.rec + ' on him before' : ''].filter(Boolean).join(' · ');
  return `<div class="leg"><div class="li">${mk(p)}<span class="pk">${H.esc(p.pick)}${p.price != null ? ' ' + H.esc(H.odds(p.price)) : ''}<small>${H.esc(sub)}${extra || ''}</small></span><span class="pc">${pctS(p.p)}</span></div></div>`;
}

function sigHtml(c, H) {
  const L = c.sig || []; if (!L.length) return '';
  const n = k => L.filter(x => x.b === k).length, sn = n('sniper'), tr = n('trap');
  const row = x => `<div class="leg"><div class="li"><span class="mk o">${x.b === 'sniper' ? '🎯' : '•'}</span><span class="pk${x.b === 'noise' ? ' sg-x' : ''}">${H.esc(x.lab)}<span class="sg-b sg-${x.b}">${BADGE[x.b]}</span><small>${x.w}–${x.l} · ${pctS(x.hr)} hit · ${signed(x.u)}u${x.rank ? ` · #${x.rank} of ${x.of}` : ''}</small></span><span class="pc">${signed(x.roi * 100, 0)}%<small>a call</small></span></div></div>`;
  return `<h2 class="h2">Signature strengths</h2><p class="note">${sn ? `<b>${sn}</b> Sniper lane${sn === 1 ? '' : 's'}` : 'No Sniper lane yet'}${tr ? `, <b>${tr}</b> trap` : ''}. Ranked by units after shrinking each record toward break-even, not by hit rate. A Noise lane wins often at short prices and still loses money, so it never goes in a slip.</p><div class="paper tix">${L.map(row).join('')}</div>`;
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
  return `${P.length ? `<h2 class="h2">Top 5 picks today</h2><p class="note">Its five best calls of the day, official or not.</p><div class="paper tix">${P.map(p => pickRow(p, H)).join('')}</div>` : ''}${Q.length ? `<h2 class="h2">Top 5 props today</h2><div class="paper tix">${Q.map(p => pickRow(p, H)).join('')}</div>` : ''}`;
}

function slipHtml(F, H) {
  const S = F.surgical; if (!S) return '';
  const head = `<h2 class="h2">The Surgical Slip</h2>`;
  if (!S.ok) return `${head}<p class="note">No slip today: ${H.esc(S.why || 'not enough Sniper-lane calls')}.${(S.noLane || []).length ? ` Still earning a Sniper lane: ${H.esc(S.noLane.join(', '))}.` : ''}</p>`;
  const done = S.result === 'win' ? ' · <b>Cashed</b>' : S.result === 'loss' ? ' · Lost' : '';
  const rr = (S.rr3 ? `Round robin by 3s: ${S.rr3.n} tickets, and at least one cashes ${pctS(S.rr3.any)} of the time. ` : '') + (S.rr4 ? `By 4s: ${S.rr4.n} tickets, ${pctS(S.rr4.any)}.` : '');
  const leg = l => l.hidden ? sealedRow(l, H, l.name) : `<div class="leg"><div class="li">${mk(l)}<span class="pk"><span class="sg-dot" style="background:${H.esc(l.color || '#888')}"></span>${H.esc(l.pick)}${l.price != null ? ' ' + H.esc(H.odds(l.price)) : ''}<small>${H.esc([l.name, l.lane, l.lrec, l.gl].filter(Boolean).join(' · '))}</small></span><span class="pc">${pctS(l.p)}</span></div></div>`;
  return `${head}<p class="note">One leg from each character’s sharpest lane, one leg per game. Big slips hit rarely, so the stake stays small.</p>
    <div class="sg-sum"><span><b>${S.n}</b> legs</span><span><b>${H.esc(H.odds(S.price))}</b></span><span>True chance <b>1 in ${S.oneIn}</b></span><span>Expected return <b>${signed(S.ev * 100, 0)}%</b></span><span>Stake <b>${S.stake}u</b>${done}</span></div>
    <div class="paper tix">${S.legs.map(leg).join('')}</div>${rr ? `<p class="note">${rr}</p>` : ''}${(S.noLane || []).length ? `<p class="note">Sitting out until they earn a Sniper lane: ${H.esc(S.noLane.join(', '))}.</p>` : ''}`;
}

export function paint(H) {
  const el = H.el; if (!el) return;
  if (!styled) { styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  el.innerHTML = H.c ? sigHtml(H.c, H) + licHtml(H.c, H) + topHtml(H.c, H) : slipHtml(H.F || {}, H);
}
