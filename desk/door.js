/* TheDesk · the front door (v107, Dec 1, Chris: "Yeah start all 6", item 6 of the Next Level Kit: card-first).
   A first visit opens on the Best 3, never under the install sheet or a four-step welcome. The welcome (v3.1.4, Chris, Nov 15:
   "it doesn't explain the site or what we do … make sure it's public friendly") is a 20-word strip above the card; "How it works"
   opens the full explainer in a sheet, and the footer keeps a way back to it once the strip is put away.
   The install offer waits: a slim pill from the second visit (a new one after 30 minutes away) or the first tracked pick, then the
   old sheet's rule ("Not now" brings it back a week later; twice and it lives behind "Get the app" for good).
   Nothing here touches the picks: each plan sees exactly what it saw before. The app hands its helpers over once with doorApi(). */
import { SOFT } from './clean.js?v=1';
import { PAUSED } from './gates.js?v=1';
const HELP = 'If gambling ever stops being fun, call or text 1-800-MY-RESET';
let A = null, VISITS = 0, FROM = null;
export const doorApi = a => { A = a;
  const v = A.store.get('vis') || { n: 0, at: 0 }; if (Date.now() - (+v.at || 0) > 30 * 60e3) v.n = (+v.n || 0) + 1; v.at = Date.now(); A.store.set('vis', v); VISITS = v.n; ageGate(); };
const $ = s => document.querySelector(s), nCast = () => ((A.S.feed && A.S.feed.characters) || []).length || 13;

export function introHtml() { if (A.store.get('intro') === 1) return '';
  return `<div class="hello" role="note" aria-label="New to TheDesk"><span class="hl-seal" aria-hidden="true">D</span>
    <p class="hl-t"><b>New here?</b> ${slim() ? `${nCast()} software characters call every game their own way. When it’s final, see who was right.` : `${nCast()} software characters read every game. When they agree, the pick lands here, graded in public.`}</p>
    <button type="button" class="hl-how" data-act="doorhow">How it works<em aria-hidden="true">›</em></button><button type="button" class="hl-x" data-act="introok" aria-label="Hide this note">×</button></div>`; }

/* How it works, for the app as it stands: finals, predictions, live games, characters and play money (gates.js) */
const slim = () => PAUSED;
function slimHow(nC) { return `<small class="in-k">How TheDesk works</small><h1 id="howT">${nC} characters.<br><span>Every game, called their way.</span></h1>
    <p class="in-l">${SOFT} Each one reads NFL, college football, NBA, college hoops, NHL and MLB games its own way: one plays the game out thousands of times, one follows the numbers, one watches the players, one remembers history. Each calls the final before the game starts, and all of those calls open here once it’s over, right or wrong.</p>
    <div class="in-steps">
      <div><i>1</i><b>See the finals</b><span>Last night’s games and two weeks back: the score, what every character predicted, and how close each one came.</span></div>
      <div><i>2</i><b>Follow the games</b><span>Live scores and the 3D gamecast on every game.</span></div>
      <div><i>3</i><b>Meet the characters</b><span>Each one has its own story, its own way of seeing a game and its own record.</span></div>
      <div><i>4</i><b>Play for free</b><span>Sign up for D$1,000 in play money, call the winners on the Slate and take on challenges.</span></div></div>
    <div class="in-trust"><span>📊 Every past result on the record</span><span>🔴 Live scores, no app needed</span><span>🆓 Free</span></div>
    <div class="row"><button type="button" class="btn foil" data-go="finals">See the finals</button><button type="button" class="btn line" data-go="cast">Meet the characters</button></div>
    <p class="in-fine">For entertainment, 21 and over. Desk Dollars are play money: never sold here, never cash. ${HELP} · <a href="terms.html">Terms</a></p>`; }
function howHtml() { const F = A.S.feed || {}, nC = nCast();
  if (slim()) return `<div class="scrim howscrim" data-act="doorclose"><section class="intro howsheet" role="dialog" aria-modal="true" aria-labelledby="howT" tabindex="-1"><div class="in-glow"></div>
    <button type="button" class="how-x" data-act="doorclose" aria-label="Close">×</button>${slimHow(nC)}</section></div>`;
  return `<div class="scrim howscrim" data-act="doorclose"><section class="intro howsheet" role="dialog" aria-modal="true" aria-labelledby="howT" tabindex="-1"><div class="in-glow"></div>
    <button type="button" class="how-x" data-act="doorclose" aria-label="Close">×</button>
    <small class="in-k">How TheDesk works</small><h1 id="howT">${nC} sharp minds read every game,<br><span>so you don’t have to.</span></h1>
    <p class="in-l">TheDesk is a betting desk you can carry in your pocket. ${SOFT} ${nC} of them study tonight’s NFL, college football, NBA, college hoops, NHL and MLB games, each its own way: one simulates, one follows the money, one watches the players, one remembers history. When they agree, you see it here. Every pick shows its chance of winning, why it was made, and how it’s doing live. Every result stays on the record, wins and losses.</p>
    <div class="in-steps">
      <div><i>1</i><b>Start with the Best 3</b><span>Top of Today: up to three picks, each in a spot with years of results behind it, with the odds and how often bets like it have won.</span></div>
      <div><i>2</i><b>Follow it live</b><span>Once games start, scores and each pick’s live chance update on their own. A ✓ or ✗ lands the second it’s decided.</span></div>
      <div><i>3</i><b>Go deeper when you want</b><span><b>Slate</b> for every game, <b>Props</b> for players, <b>LongShots</b> for the founder’s big tickets, <b>Cast</b> to meet the characters.</span></div>
      <div><i>4</i><b>Play for free</b><span>Sign up for D$1,000 in play money. Bet the slate, take on challenges, and join the desk’s leagues for D$ prizes.</span></div></div>
    <div class="in-trust"><span>📊 Every pick graded in public</span><span>🔴 Live tracking, no app needed</span><span>${F.beta ? '🆓 Free during the open beta' : '🆓 The Best 3 free, at least 30 minutes before each game'}</span></div>
    <div class="row"><button type="button" class="btn foil" data-act="doorok">Got it, show me the picks</button><button type="button" class="btn line" data-go="cast">Meet the characters</button></div>
    <p class="in-fine">For entertainment and information, 21+. TheDesk doesn’t take bets; Desk Dollars are play money and never cash. Bet responsibly · call or text 1-800-MY-RESET · <a href="terms.html">Terms</a></p></section></div>`; }
export const footHow = () => '<button type="button" class="foot-how" data-act="doorhow">How TheDesk works</button>';

function howOpen(from) { howClose(true); FROM = from || null; const d = document.createElement('div'); d.id = 'howRoot'; d.innerHTML = howHtml(); document.body.appendChild(d);
  document.documentElement.classList.add('howon'); const s = d.querySelector('.howsheet'); if (s) s.focus(); }
export function howClose(quiet) { const d = $('#howRoot'); if (!d) return; d.remove(); document.documentElement.classList.remove('howon');
  if (!quiet && FROM && document.contains(FROM)) FROM.focus(); FROM = null; }

function pillDue() { if (A.standalone() || A.S.guide || $('#howRoot')) return false; const g = A.store.get('guide');
  if (g && ((g.n || 1) >= 2 || Date.now() - (+g.at || 0) < 7 * 864e5)) return false; return VISITS >= 2 || !!A.store.get('tracked'); }
export function pillShow() { if (!pillDue() || $('#installPill')) return; const d = document.createElement('div'); d.id = 'installPill'; d.className = 'ipill';
  d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Get the app');
  d.innerHTML = `<img src="../brand/icon-192.png" width="38" height="38" alt=""><span class="ip-t"><b>Keep TheDesk on your home screen</b><small>One tap and you’re in. No app store.</small></span><button type="button" class="ip-go" data-act="pillgo">Show me</button><button type="button" class="ip-x" data-act="pillx" aria-label="Not now">×</button>`;
  document.body.appendChild(d); }
export function pillHide() { const d = $('#installPill'); if (d) d.remove(); }
/* the first pick tracked on this phone earns the pill too */
export function doorTracked() { if (A.store.get('tracked')) return; A.store.set('tracked', 1); setTimeout(pillShow, 2900); }

/* Dec 18 launch fix · 21 and over. Every phone confirms its age once before the card (kept on the phone, like the welcome strip).
   "I'm under 21" closes nothing: the sheet says TheDesk isn't for them and gives the help line. Automated test browsers skip it. */
function ageGate() { if (A.store.get('age21') === 1 || (typeof navigator !== 'undefined' && navigator.webdriver) || $('#ageRoot')) return;
  const d = document.createElement('div'); d.id = 'ageRoot';
  d.innerHTML = `<div class="scrim howscrim agescrim"><section class="intro howsheet agesheet" role="dialog" aria-modal="true" aria-labelledby="ageT" tabindex="-1"><div class="in-glow"></div>
    <small class="in-k">Before you come in</small><h1 id="ageT">TheDesk is for adults<br><span>21 and over.</span></h1>
    <p class="in-l">${slim() ? 'TheDesk is for entertainment: games, scores, software characters and play money. Desk Dollars are never cash.' : 'Picks here are information and entertainment. TheDesk doesn’t take bets, and Desk Dollars are play money. Betting is legal in some places and not in others, so follow the law where you are.'}</p>
    <div class="row age-row"><button type="button" class="btn foil" data-act="ageyes">I’m 21 or older</button><button type="button" class="btn line" data-act="ageno">I’m under 21</button></div>
    <p class="in-l age-fine">${HELP}. <a href="terms.html">Terms</a> · <a href="privacy.html">Privacy</a></p></section></div>`;
  document.body.appendChild(d); document.documentElement.classList.add('howon'); const s = d.querySelector('.agesheet'); if (s) s.focus(); }
function ageAct(act) { const d = $('#ageRoot'); if (!d) return;
  if (act === 'ageyes') { A.store.set('age21', 1); d.remove(); if (!$('#howRoot')) document.documentElement.classList.remove('howon'); }
  else { const s = d.querySelector('.agesheet'); if (s) s.innerHTML = `<div class="in-glow"></div><small class="in-k">Thanks for being straight with us</small><h1 id="ageT">TheDesk isn’t<br><span>for you yet.</span></h1>
    <p class="in-l">Come back when you’re 21. If gambling is a problem for you or someone you know, call or text 1-800-MY-RESET.</p>`; } }

/* the door's buttons; true when the click was one of them */
export function doorAct(act, a, e) {
  if (act === 'doorhow') howOpen(a);
  else if (act === 'doorclose') { if (e.target === a || a.classList.contains('how-x')) howClose(); }
  else if (act === 'doorok') { howClose(true);
    if (A.store.get('intro') !== 1) { A.store.set('intro', 1); const h = $('#v-today .hello'); if (h) h.remove(); }
    if (A.S.tab !== 'today') A.go('today', true); else { const t = $('#v-today .title'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  else if (act === 'introok') { A.store.set('intro', 1); const h = a.closest('.hello'); if (h) h.remove(); else A.today(); }
  else if (act === 'ageyes' || act === 'ageno') ageAct(act);
  else if (act === 'pillgo') { pillHide(); A.openGuide(false); }
  else if (act === 'pillx') { pillHide(); const g = A.store.get('guide') || {}; A.store.set('guide', { at: Date.now(), n: (g.n || 0) + 1 }); }
  else return false;
  return true; }
