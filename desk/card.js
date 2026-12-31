/* TheDesk · Pick Card 2.0 (v97, Nov 30, Chris: "Build Pick Card 2.0", item 3 of the Next Level Kit).
   The public card investors read. The pick is the loudest thing on it; beside it a confidence ring with a notch at the desk's
   70% bar, so "over the line" reads at a glance. Under it the consensus rail: one insignia chip per character, lit when it's
   with the pick, greyed when it's against, and a with/against meter. One lead read stays on the card; the whole case and every
   character's say fold behind one tap. A grade stamps right across the ring, so the pick and its receipt are one image.
   Every word still goes through the Copy Guard: the read through tidy(), each character's say through say().
   It shows who agrees, never how they got there. The app hands its helpers over once with cardApi(). */
import { chipSvg } from './insignia.js?v=1';
import { gcAttr } from './gcgo.js?v=7';

export const BAR = 0.62;   /* the desk's bar for an official pick: 62% on the honest number from the Dec 1 card (Chris, Nov 30: "62") */
const BARP = Math.round(BAR * 100);
let A = null;
export const cardApi = a => { A = a; };
/* app v109 · Dec 5, Chris (iPhone): reading the reads on the Best 3, the screen jumped and he had to keep tapping back in. The live scores redraw the whole card every 10 to 60 seconds, and the fold under each pick ("All 7 reads")
   came back shut every time. The card now remembers which folds you opened, by the card's own key, and draws them open again. */
const OPEN = new Set();
if (typeof document !== 'undefined') document.addEventListener('toggle', e => { const d = e.target;
  if (!d || !d.classList || !d.classList.contains('pc-more') || !d.dataset.k) return; if (d.open) OPEN.add(d.dataset.k); else OPEN.delete(d.dataset.k); }, true);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = p => Math.round((+p || 0) * 100);
const RC = 2 * Math.PI * 39;   /* the ring's length (r 39 on a 92 grid) */
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>';

/* the ring: fills to the pick's confidence; the notch marks the desk's bar. Gold over the bar, slate under it.
   v162 · Dec 27: a Best 3 pick now comes from one of four spots (feed seat), and its number is how often that spot has hit. The ring says
   so, and the 62% bar, which tests one character's confidence, stays off it. */
export function ringHtml(p, spot) {
  if (p == null || p === '' || !Number.isFinite(+p)) return '';
  const v = Math.max(0, Math.min(1, +p)), on = v >= BAR;
  /* v164 · Dec 29: a spot whose number is an estimate, not a record (feed seat.est), says so */
  if (spot) return `<div class="pc-gauge"><div class="pc-ring on spot" role="img" aria-label="${spot.est ? `An estimate puts bets in this spot at ${pct(v)}%` : `Bets in this spot have hit ${pct(v)}% of the time`}">
    <svg viewBox="0 0 92 92" aria-hidden="true" focusable="false"><circle class="tr" cx="46" cy="46" r="39"/><circle class="fl" cx="46" cy="46" r="39" stroke-dasharray="${RC.toFixed(1)}" stroke-dashoffset="${(RC * (1 - v)).toFixed(1)}"/></svg>
    <div class="v"><b>${pct(v)}%</b><small>${spot.est ? 'Estimate' : 'Hit rate'}</small></div></div><small class="pc-bar on" aria-hidden="true">In this spot</small></div>`;
  return `<div class="pc-gauge"><div class="pc-ring${on ? ' on' : ''}" role="img" aria-label="${pct(v)}% confidence, ${on ? 'over' : 'under'} the desk’s ${BARP}% bar">
    <svg viewBox="0 0 92 92" aria-hidden="true" focusable="false"><circle class="tr" cx="46" cy="46" r="39"/><circle class="fl" cx="46" cy="46" r="39" stroke-dasharray="${RC.toFixed(1)}" stroke-dashoffset="${(RC * (1 - v)).toFixed(1)}"/><line class="nt" x1="90" y1="46" x2="77" y2="46" transform="rotate(${Math.round(BAR * 360)} 46 46)"/></svg>
    <div class="v"><b>${pct(v)}%</b><small>Confidence</small></div></div><small class="pc-bar${on ? ' on' : ''}" aria-hidden="true">${on ? `✓ Over ${BARP}%` : `Under ${BARP}%`}</small></div>`;
}

/* the consensus rail: who's with it and who's against, as chips */
const castOf = c => { const R = (A.feed() || {}).characters || []; return R.find(r => r.v && r.v === c.v) || R.find(r => r.name === c.who) || { name: c.who, color: '#8A8272' }; };
export function railHtml(calls) {
  const L = (calls || []).filter(c => c && c.who); if (!L.length) return '';
  const w = L.filter(c => c.with), a = L.filter(c => !c.with), chip = (c, on) => `<span class="pc-chip${on ? '' : ' off'}" title="${esc(c.who)}${on ? '' : ': against'}">${chipSvg(castOf(c), 32)}</span>`;
  return `<div class="pc-rail"><div class="pc-lab"><span>The desk</span><b class="${w.length > a.length ? 'up' : a.length > w.length ? 'dn' : ''}">${w.length} with · ${a.length} against</b></div>
    <div class="pc-chips" role="img" aria-label="${w.length} of the desk’s characters with this pick, ${a.length} against">${w.map(c => chip(c, 1)).join('')}${a.map(c => chip(c, 0)).join('')}</div>
    <div class="pc-meter" aria-hidden="true"><i style="width:${Math.round(w.length / L.length * 100)}%"></i></div></div>`;
}

/* the stub: one lead read on the card; the whole case and every character's say behind one tap */
function stubHtml(x, key) {
  const td = t => A.td(t, x), W = x.why, R = W && W.read, B = ((W && W.bullets) || []).map(td).filter(Boolean).slice(0, 6);
  const L = (x.calls || []).filter(c => c && c.who), w = L.filter(c => c.with), ag = L.filter(c => !c.with);
  let paras = R ? String(R.text || '').split(/\n{2,}|\n/).map(t => td(t.trim())).filter(Boolean) : [];
  const tk = R && R.take ? td(String(R.take).trim()) : '';
  if (tk && paras[0] && paras[0].startsWith(tk)) { paras[0] = paras[0].slice(tk.length).trim(); if (!paras[0]) paras.shift(); }
  let lead = tk, quote = !!tk; if (!lead && paras.length) { lead = paras.shift(); quote = false; }
  const head = R ? `${esc(R.who || 'The desk')}<i> · lead read</i>` : B.length ? 'Why the desk likes it' : '';
  const row = (c, i) => `<li class="${c.with ? 'on' : 'off'}"><span class="who">${esc(c.who)}${c.official ? ' <em>official</em>' : ''}</span><span class="cp">${c.p != null ? pct(c.p) + '%' : ''}</span>
    <span class="nt">${c.with ? '' : `On ${esc(c.pick ? A.big(x.sp, x.game, c.pick) : 'the other side')}. `}${esc(A.voice(c, i, x))}</span></li>`;
  const body = paras.map(t => `<p>${esc(t)}</p>`).join('') + (B.length ? `<ul>${B.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : '');
  const all = L.length ? `<div class="calls pc-calls"><p class="pc-ch">Every character on it <small>${w.length} with · ${ag.length} against</small></p><ul>${[...w, ...ag].map(row).join('')}</ul></div>` : '';
  if (!lead && !body && !all) return '';
  const more = body || all ? `<details class="pc-more"${key ? ` data-k="${esc(key)}"${OPEN.has(String(key)) ? ' open' : ''}` : ''}><summary><span>${L.length ? `All ${L.length} read${L.length === 1 ? '' : 's'}` : 'Read the whole case'}</span><em aria-hidden="true">›</em></summary>${body ? `<div class="body">${body}</div>` : ''}${all}</details>` : '';
  return `<div class="slip-stub pc-stub"><div class="read">${lead || head ? `<div class="pc-lead">${head ? `<b>${head}</b>` : ''}${lead ? `<p class="${quote ? 'take' : 'pc-first'}">${quote ? `“${esc(lead)}”` : esc(lead)}</p>` : ''}</div>` : ''}${more}</div></div>`;
}

function stampHtml(x, key) {
  const S = A.S, now = A.stateOf(x), was = S.seen[key], land = !S.first && was && was !== now && was !== 'h' ? ' land' : '';
  if (x.push) return `<div class="stamp push${land}">Push<small>stake back</small></div>`;
  if (x.hit === true) return `<div class="stamp${land}">Win<small>${A.signed(A.unitsWon(x.price))}u</small></div>`;
  if (x.hit === false) return `<div class="stamp loss${land}">Loss<small>−1.00u</small></div>`;
  return '';
}

/* v162 · Dec 27, Chris: "I want it live and yes turn off filler". Why this pick has a seat: the spot it's in and what that spot has done */
function spotHtml(s) {
  if (!s || !s.lab) return '';
  return `<div class="pc-spot"><b>${s.ico ? esc(s.ico) + ' ' : ''}${esc(s.lab)}</b>${s.txt ? `<span>${esc(s.txt)}.</span>` : ''}${s.rec ? `<small>${esc(s.rec)}.</small>` : ''}</div>`;
}
/* one card. opt: no, mini, noRead, label, plain, sub, vip, cta */
/* v135+ · Dec 24: three numbers on a pick: the market's chance (what the bar tests), the lead character's own, and its history read */
function threeHtml(t) {
  if (!t || t.mkt == null) return '';
  const pc = p => (p == null ? '—' : Math.round(p * 100) + '%'), up = t.hist - t.mkt, tone = up >= 0.02 ? ' up' : up <= -0.02 ? ' dn' : '';
  /* v147 · Dec 24 audit ("understandable for subscribers"): each number says what it is on a long press or hover, and one plain line
     says what History means, the one of the three nobody can guess */
  const who = String(t.who || '').replace(/^The /, ''), whoT = esc(t.who || who);
  return `<div class="pc-three" role="group" aria-label="Three numbers on this pick"><span class="t3 mk" title="The book’s own chance with the juice taken out. The desk’s ${BARP}% bar tests this one.">Market <b>${pc(t.mkt)}</b></span><span class="t3 own" title="${whoT}’s own read on this pick">${esc(who)} <b>${pc(t.own)}</b></span><span class="t3 hi${tone}" title="The book’s chance, bent by ${whoT}’s record on bets like this one">History <b>${pc(t.hist)}</b></span>${t.hist != null ? `<small class="t3-why">History is the book’s ${pc(t.mkt)} bent by ${whoT}’s record on bets like this one.</small>` : ''}</div>`;
}
export function pickCard(x0, i, key, opt = {}) {
  const no = opt.no || `No. ${i + 1}`, lg = A.LEAGUE[x0.sp] || String(x0.sp || '').toUpperCase();
  if (x0.hidden) {
    const u = x0.unlockAt || (A.fin(A.ms(x0.start)) ? A.ms(x0.start) - 30 * 60e3 : null);
    return `<article class="slip locked${opt.mini ? ' mini' : ''}" data-key="${esc(key)}"><div class="slip-back">
      <span class="corner l">${esc(no)}</span><span class="corner r">${esc(lg)}</span>
      <div class="plate">${LOCK}${u ? 'Opens ' + esc(A.clock(u)) : 'Opens 30+ min before'}</div>
      ${u ? `<div class="count" data-until="${u}">${esc(A.left(u - Date.now()))}</div>` : ''}
      <p>${A.fin(A.ms(x0.start)) ? `The game starts <b>${esc(A.whenLabel(x0.start).replace(/^(Today|Tonight|Started) /, 'at '))}</b>. ` : ''}${opt.vip || ''}</p>
      ${opt.cta ? `<button type="button" class="btn foil sm getnow" data-go="join">Get it now</button>` : ''}
    </div></article>`;
  }
  const S = A.S, x = A.liveGrade(x0), L = A.liveOf(x), R = A.readPick(x), graded = x.hit != null || x.push, was = S.seen[key];
  const turn = !S.first && was === 'h' ? ' turn' : '', [ga, gh] = String(x.game || '').split('@'), tn = t => esc(A.teamName(x.sp, t));
  const ga0 = gcAttr(x.sp, L, x.pick), scP = h => `<p class="score${ga0 ? ' gcgo' : ''}"${ga0}>${h}</p>`;   /* v144 · the score opens its Gamecast */
  let when = `<div class="when">${esc(A.whenLabel(x.start))}</div>`, score = '';
  if (L && L.state === 'in') { const q = A.qBit(x, true); when = `<div class="when live"><span class="dot"></span>Live${L.detail ? ', ' + esc(L.detail) : ''}</div>`; score = `${scP(`${tn(ga)} ${L.a}, ${tn(gh)} ${L.h}`)}${q ? `<p class="score-q">${q}</p>` : ''}`; }
  else if (graded || (L && L.state === 'post')) { when = `<div class="when">Final</div>`; if (L && L.state === 'post') score = scP(`${tn(ga)} ${L.a}, ${tn(gh)} ${L.h}<small class="score-m">${L.a === L.h ? 'Tied' : `${tn(L.a > L.h ? ga : gh)} by ${Math.abs(L.a - L.h)}`} · total ${+L.a + +L.h}</small>`); }
  const sub = opt.sub || A.matchup(x), plain = opt.plain || R.plain, label = opt.label || R.big;
  const n = Math.max(6, Math.min(16, Array.from(label).length));   /* the pick sizes itself to its length: as big as fits beside the ring */
  /* v82 · "spread" is the desk's every-sport slot, not a point spread. v97 · the history-tuned line only when the pick really is under the bar
     (a 70.2% pick read "under the 70% bar" on Nov 29) */
  const under = x.p != null && x.p < BAR;
  const fine = x.spread ? `🌐 Every-sport pick: ${A.LEAGUE[x.sp] ? A.LEAGUE[x.sp] + '’s' : 'this league’s'} best read today${under ? `, under the desk’s ${BARP}% bar,` : ''} on the card so every league gets a play.` : x.tuned && under ? `History-tuned: under the ${BARP}% bar, in because picks like it have made money.` : '';
  const stub = opt.noRead ? '' : stubHtml(x, key), priced = x.price != null && x.price !== '';
  const track = !graded && x.pick && x.game ? `<button type="button" class="pc-track" data-act="trackpick" data-sp="${esc(x.sp)}" data-game="${esc(x.game)}" data-pick="${esc(x.pick)}" data-price="${priced ? esc(String(x.price)) : ''}" data-start="${esc(x.start || '')}" aria-label="Track ${esc(label)}">Track it ›</button>` : '';
  const foot = !graded && (priced || track) ? `<div class="pc-foot">${priced ? `<span>To win 1u <b>${A.unitsWon(+x.price).toFixed(2)}u</b></span>` : '<span></span>'}${track}</div>` : '';
  return `<article class="slip pc2${stub ? '' : ' nostub'}${opt.mini ? ' mini' : ''}${turn}" data-key="${esc(key)}"><div class="ghost"></div>
    <div class="slip-head"><span>${esc(no)}</span><span class="pc-sp">${esc(lg)}${sub ? `<i> · ${esc(sub)}</i>` : ''}</span></div>
    <div class="slip-main pc-main${graded ? ' stamped' : ''}">${when}
      <div class="pc-top"><div class="pc-pk"><h3 class="pick" style="--n:${n}">${esc(label)}${priced ? ` <span class="price">${esc(A.odds(x.price))}</span>` : ''}</h3>${plain ? `<p class="plain">${esc(plain)}</p>` : ''}</div>${ringHtml(x.p, x.seat)}${stampHtml(x, key)}</div>
      ${score}${spotHtml(x.seat)}${railHtml(x.calls)}${x.tier === 'UNANIMOUS' ? '<span class="tag">Unanimous: every voice agreed</span>' : ''}${x.sns ? `<span class="tag">🎯🎯 Sniper pair: ${esc((x.snp || []).join(' + '))} in their lane, none against</span>` : x.snp && x.snp.length ? `<span class="tag">Sniper pick: ${esc(x.snp.join(' + '))}</span>` : ''}${threeHtml(x.three)}${x.fill ? '<p class="fine">No Sniper in this lane is behind it today. It fills the card and counts on the record like the rest.</p>' : ''}${fine ? `<p class="fine">${fine}</p>` : ''}${foot}
    </div>${stub}</article>`;
}
