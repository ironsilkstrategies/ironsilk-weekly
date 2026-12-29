/* TheDesk · Studio Mode (v98, Nov 30, Chris: "Build Studio Mode", item 4 of the Next Level Kit).
   For the reels where Chris reads each pick on camera. One screen, framed 9:16:
     · a teleprompter that scrolls a short script written from the day's Best 3 (the pick said the way a bettor says it, how many
       characters are with it, the lead character's take and a line or two of the read, the confidence against the 70% bar), with
       the pauses marked. Speed and text size are his to set; tap or Space pauses; drag to scrub; arrows jump pick to pick.
     · a lower third in the felt-and-foil look of Pick Card 2.0: the lead character's insignia, the pick and price, the game, how
       many are with it, the confidence, and the 21+ line. It follows the script: the pick at the cue line is the one on screen.
     · Record: the front camera (or a green screen, or the felt) with the lower third burned in, at 1080×1920, saved or shared from
       the phone. The prompter and the buttons are never in the video.
   It only uses what the public app already shows: sealed picks stay sealed, and every line of the script passes the Copy Guard
   (tidy()) on its way to the screen, so no method leaves the machine and no seam reaches the camera. The app hands its helpers over
   in open(api). Opened from ?studio=1 (the Command Deck's 🎬 Studio button) or the owner's button on Today. */
import { chipSvg } from './insignia.js?v=1';

export const BAR = 0.70;
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORD = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const LG = { nfl: 'NFL', nba: 'NBA', nhl: 'NHL', mlb: 'MLB', ncaaf: 'College football', ncaab: 'College hoops' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/* ── numbers, the way they're said out loud ── */
export function words(n) {
  n = Math.round(Math.abs(+n)); if (!Number.isFinite(n)) return '';
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + words(n % 100) : '');
  if (n < 1e6) return words(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + words(n % 1000) : '');
  return String(n);
}
/* 190 → "one-ninety", 145 → "one forty-five", 105 → "one-oh-five", 200 → "two hundred", 1200 → "twelve hundred" */
export function pairs(n) {
  n = Math.round(Math.abs(+n)); if (!Number.isFinite(n)) return '';
  if (n < 100) return words(n);
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; if (!r) return words(h) + ' hundred'; if (r < 10) return words(h) + '-oh-' + ONES[r]; return words(h) + (r < 20 || r % 10 === 0 ? '-' : ' ') + words(r); }
  if (n < 10000 && n % 100 === 0 && n % 1000) return words(n / 100) + ' hundred';
  return words(n);
}
/* units: 1.47 → "one point four seven units", 1 → "one unit", 0.5 → "half a unit" */
export function sayUnits(u) {
  u = Math.abs(+u || 0); const r = Math.round(u * 100) / 100; if (r === 1) return 'one unit'; if (r === 0.5) return 'half a unit';
  const [w, d] = r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').split('.');
  return (+w ? words(+w) : 'zero') + (d ? ' point ' + d.split('').map(c => ONES[+c]).join(' ') : '') + ' units';
}
/* a price: −190 → "minus one-ninety", +100 → "even money" */
export function sayOdds(p) {
  if (p == null || p === '' || !Number.isFinite(+p)) return '';
  p = Math.round(+p); if (Math.abs(p) === 100) return 'even money';
  return (p > 0 ? 'plus ' : 'minus ') + pairs(p);
}
/* a line: 217.5 → "two seventeen and a half", 1.5 → "one and a half", 0.5 → "a half", 44 → "forty-four" */
export function sayNum(v) {
  v = Math.abs(+v); if (!Number.isFinite(v)) return '';
  const whole = Math.floor(v + 1e-9), half = Math.abs(v - whole - 0.5) < 1e-6;
  if (!half && Math.abs(v - whole) > 1e-6) return String(v);
  const w = whole >= 100 ? pairs(whole).replace(/-/g, ' ') : words(whole);
  return half ? (whole ? w + ' and a half' : 'a half') : w;
}
/* the pick the way a bettor says it: "Spurs ML" → "Spurs moneyline", "Bruins −1.5" → "Bruins minus one and a half",
   "Under 217.5" → "Under two seventeen and a half". A prop's line reads the same way. */
export function sayPick(label) {
  let s = String(label || '').replace(/−/g, '-').trim();
  s = s.replace(/\bML\b/g, 'moneyline').replace(/\b(Over|Under|over|under)\s+(\d+(?:\.\d+)?)/g, (m, w, n) => `${w} ${sayNum(n)}`)
    .replace(/(^|\s)([+-])(\d+(?:\.\d+)?)(?=\s|$)/g, (m, sp, sg, n) => `${sp}${sg === '+' ? 'plus' : 'minus'} ${sayNum(n)}`)
    .replace(/(\d+)\+(?=\s|$)/g, (m, n) => `${sayNum(n)} plus`);
  return s.replace(/\s{2,}/g, ' ').trim();
}

/* ── the read, cut down to what reads well out loud ── */
const ABBR = /\b(Jr|Sr|St|Mr|Mrs|Dr|vs|No)\./g;
export function sentences(text) {
  const t = String(text || '').replace(ABBR, '$1․').replace(/\s+/g, ' ').trim(); if (!t) return [];
  return t.split(/(?<=[.!?])\s+(?=[“"A-Z0-9])/).map(s => s.replace(/․/g, '.').trim()).filter(Boolean);
}
/* spoken: no parentheticals ("(C)", "(out, out)"), dashes become commas */
export const spoken = s => String(s || '').replace(/\s*\([^)]*\)/g, '').replace(/(\d)\s*[–—]\s*(?=[A-Za-z])/g, '$1, ').replace(/\s+[—–]\s+/g, ', ').replace(/\s+([,.;:!?])/g, '$1').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').trim();
const FIRST = /\b(I|I['’]m|I['’]ll|I['’]ve|I['’]d|my|me|mine|we|we['’]re|our|us)\b/i;
const MATH = /break-?even|book needs|price pays|pays more than|my number|short, so|in hand/i;
const WORRY = /^(?:the worry|the risk|i['’]ll allow the objection|objection|what beats us|the catch)\s*[:,]\s*/i;
export function readBits(read) {
  if (!read) return { take: '', story: [], worry: '' };
  const take = String(read.take || '').trim(), S = sentences(read.text);
  let body = S; const T = sentences(take); if (T.length && S.slice(0, T.length).join(' ') === T.join(' ')) body = S.slice(T.length);
  let worry = ''; const story = [];
  for (const s0 of body) { const s = spoken(s0);
    if (!worry && WORRY.test(s)) { const w = s.replace(WORRY, '').replace(/,\s*that['’]s the hole\.?$/i, '.').trim(); if (w && !FIRST.test(w)) worry = cap(w); continue; }
    if (story.length < 2 && !FIRST.test(s) && !MATH.test(s) && s.length > 12 && s.length < 170) story.push(s); }
  return { take: spoken(take), story, worry };
}

/* ── one pick, ready for the camera ── */
export function pickOf(A, x0, i) {
  const lg = (A.LEAGUE || LG)[x0.sp] || String(x0.sp || '').toUpperCase();
  if (x0.hidden) { const u = x0.unlockAt || (Number.isFinite(Date.parse(x0.start || '')) ? Date.parse(x0.start) - 30 * 60e3 : null);
    return { i, sealed: true, sp: x0.sp, lg, unlockAt: u, opens: u ? A.clock(u) : '' }; }
  const x = A.liveGrade ? A.liveGrade(x0) : x0, R = A.readPick(x), calls = (x.calls || []).filter(c => c && c.who);
  const w = calls.filter(c => c.with), a = calls.filter(c => !c.with), roster = ((A.feed() || {}).characters) || [];
  const read = x.why && x.why.read, leadName = (read && read.who) || (w.slice().sort((p, q) => (q.p || 0) - (p.p || 0))[0] || {}).who || '';
  const cast = roster.find(r => r.name === leadName) || (calls.find(c => c.who === leadName) ? roster.find(r => r.v === calls.find(c => c.who === leadName).v) : null) || (leadName ? { name: leadName, color: '#8A8272' } : null);
  const res = x.push ? 'P' : x.hit === true ? 'W' : x.hit === false ? 'L' : null;
  const B = readBits(read), td = t => (t ? A.td(t, x) : '');
  const priced = x.price != null && x.price !== '' && Number.isFinite(+x.price);
  return { i, sp: x.sp, lg, game: x.game, label: R.big, plain: R.plain, price: priced ? +x.price : null, oddsTxt: priced ? A.odds(+x.price) : '', matchup: A.matchup(x),
    p: x.p != null && Number.isFinite(+x.p) ? +x.p : null, w: w.length, a: a.length, lead: cast, leadName,
    take: td(B.take), story: B.story.map(td).filter(Boolean), worry: td(B.worry), res, units: res === 'W' && priced ? A.unitsWon(+x.price) : null, x };
}

/* the script: a list of sections, each a list of lines. A line is { t, k }: k = 'say' (read it), 'gold' (the pick), 'cue' (a beat) */
export function scriptOf(A, card, F) {
  const day = card.d, wd = new Date(day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' }), P = card.picks.map((x, i) => pickOf(A, x, i));
  const open = P.filter(p => !p.sealed), graded = open.filter(p => p.res), all = P.length && graded.length === P.length;
  const S = [];
  /* the open */
  const intro = [];
  if (all) { const wn = graded.filter(p => p.res === 'W').length, ls = graded.filter(p => p.res === 'L').length, u = graded.reduce((s, p) => s + (p.res === 'W' ? p.units || 0 : p.res === 'L' ? -1 : 0), 0);
    intro.push({ t: `${wd}’s card from TheDesk is in.`, k: 'say' }, { t: `${cap(words(wn))} and ${words(ls)}, ${u >= 0 ? 'plus' : 'minus'} ${sayUnits(u)}.`, k: 'gold' }); }
  else intro.push({ t: `${card.last ? 'The last card' : wd + '’s card'} from TheDesk.`, k: 'say' }, { t: `${P.length === 1 ? 'One pick' : cap(words(P.length)) + ' picks'}, posted before the games.`, k: 'say' });
  intro.push({ t: '(look up)', k: 'cue' });
  S.push({ i: -1, lines: intro });
  for (const p of P) {
    const L = [], no = `Number ${ORD[p.i] || words(p.i + 1)}.`;
    if (p.sealed) { L.push({ t: `${no} ${p.lg}, sealed${p.opens ? ' until ' + p.opens : ''}.`, k: 'say' }, { t: 'It opens at least thirty minutes before the game. Check back.', k: 'say' }, { t: '(beat)', k: 'cue' }); S.push({ i: p.i, lines: L }); continue; }
    L.push({ t: `${no} ${p.lg}${p.matchup ? ', ' + p.matchup : ''}.`, k: 'say' });
    L.push({ t: `${cap(sayPick(p.label))}${p.price != null ? ', ' + sayOdds(p.price) : ''}.`, k: 'gold' }, { t: '(pause)', k: 'cue' });
    if (p.w || p.a) L.push({ t: `${cap(words(p.w))} character${p.w === 1 ? '' : 's'} with it, ${p.a ? words(p.a) : 'zero'} against.`, k: 'say' }, { t: '(look up)', k: 'cue' });
    if (p.take && p.leadName) L.push({ t: `${p.leadName}’s take: “${p.take}”`, k: 'say' });
    for (const s of p.story) L.push({ t: s, k: 'say' });
    if (p.worry) L.push({ t: `The worry: ${p.worry.replace(/^the worry:\s*/i, '')}`, k: 'say' });
    const sp = p.x && p.x.seat;   /* v162 · Dec 27: a pick from one of the four spots says what the spot has done, not a confidence */
    if (sp && sp.lab && p.p != null) { if (sp.txt) L.push({ t: `${sp.txt}.`, k: 'say' }); if (sp.rec) L.push({ t: `${sp.rec}.`, k: 'say' }); L.push({ t: sp.est ? `The estimate for this spot is ${words(Math.round(p.p * 100))} percent.` : `This spot has hit ${words(Math.round(p.p * 100))} percent of the time.`, k: 'gold' }); }
    else if (p.p != null) { const n = Math.round(p.p * 100);
      L.push({ t: `${cap(words(n))} percent confidence.`, k: 'gold' }); if (n >= 70) L.push({ t: n >= 72 ? 'Over the desk’s seventy percent bar.' : 'Right on the desk’s seventy percent bar.', k: 'say' }); }
    if (p.res === 'W') L.push({ t: `Final: it cashed, plus ${sayUnits(p.units || 0)}.`, k: 'gold' });
    else if (p.res === 'L') L.push({ t: 'Final: it lost, minus one unit.', k: 'say' });
    else if (p.res === 'P') L.push({ t: 'Final: a push, stake back.', k: 'say' });
    L.push({ t: '(beat)', k: 'cue' });
    S.push({ i: p.i, lines: L });
  }
  S.push({ i: -2, lines: [{ t: F && F.beta ? 'The whole card is free on TheDesk during the beta. Link’s in the bio.' : 'The full card is on TheDesk. Link’s in the bio.', k: 'say' },
    { t: 'For entertainment, twenty-one and over. Bet responsibly, 1-800-MY-RESET.', k: 'say' }] });
  return { d: day, picks: P, sections: S };
}
/* which card: today's when it's locked, else the last one (said as "the last card") */
export function cardOf(F, today) {
  if (!F) return null; const T0 = F.today;
  if (T0 && T0.d === today && (T0.picks || []).length) return { d: T0.d, picks: T0.picks };
  const H = T0 && (T0.picks || []).length ? T0 : (F.history || []).find(h => (h.picks || []).length);
  return H ? { d: H.d, picks: H.picks, last: true } : null;
}

/* ── the screen ── */
const ST = { A: null, el: null, sc: null, card: null, pos: 0, play: false, raf: 0, t0: 0, cur: -9, cam: null, rec: null, chunks: [], timer: 0, wake: null, sig: '', poll: 0,
  o: { speed: 42, size: 30, mirror: false, bg: 'felt', guides: true } };
const OPT = 'tdp.studio';
const load = () => { try { Object.assign(ST.o, JSON.parse(localStorage.getItem(OPT)) || {}); } catch (e) { } ST.o.speed = Math.max(10, Math.min(160, +ST.o.speed || 42)); ST.o.size = Math.max(18, Math.min(56, +ST.o.size || 30)); if (ST.o.bg === 'cam') ST.o.bg = 'felt'; };
const save = () => { try { localStorage.setItem(OPT, JSON.stringify({ ...ST.o, bg: ST.o.bg === 'cam' ? 'felt' : ST.o.bg })); } catch (e) { } };
const $ = s => ST.el && ST.el.querySelector(s);

function css() {
  if (document.getElementById('studioCss')) return; const s = document.createElement('style'); s.id = 'studioCss'; s.textContent = `
#studio{position:fixed;inset:0;z-index:2147483000;background:#000;display:grid;place-items:center;color:#fff;font-family:Franklin,'Libre Franklin',system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}
#studio *{box-sizing:border-box}
/* --st-t: where the top row starts. The 9:16 stage sits in the middle of a taller screen, so only the part of the phone's strip that reaches into it counts */
.st-stage{--st-t:max(10px,calc(var(--edge-top,env(safe-area-inset-top)) - max(0px,(100dvh - 100vw * 16 / 9) / 2)));position:relative;width:min(100vw,calc(100dvh * 9 / 16));height:min(100dvh,calc(100vw * 16 / 9));overflow:hidden;background:#050505;container-type:inline-size}
.st-bg{position:absolute;inset:0;background:radial-gradient(60% 40% at 50% 38%,rgba(255,214,150,.22),transparent 70%),radial-gradient(90% 70% at 50% 110%,rgba(29,95,71,.65),transparent 70%),linear-gradient(180deg,#12100c,#050505)}
.st-bg.green{background:#00B140}
.st-cam{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none}
#studio.cam .st-cam{display:block}#studio.cam .st-bg{display:none}#studio.mir .st-cam{transform:scaleX(-1)}
.st-safe{position:absolute;inset:0;pointer-events:none;display:none}
#studio.guides .st-safe{display:block}
.st-safe i{position:absolute;left:0;right:0;border:0 dashed rgba(255,255,255,.28)}
.st-safe .t{top:0;height:10%;border-bottom-width:1px;background:rgba(0,0,0,.18)}
.st-safe .b{bottom:0;height:19%;border-top-width:1px;background:rgba(0,0,0,.18)}
.st-safe .r{right:0;left:auto;top:10%;bottom:19%;width:13%;border-left-width:1px;background:rgba(0,0,0,.12)}
.st-top{position:absolute;top:var(--st-t);left:12px;right:12px;display:flex;align-items:center;gap:8px;z-index:6;font:700 12px/1 'IBM Plex Mono',ui-monospace,monospace}
.st-recd{display:none;align-items:center;gap:6px;padding:6px 9px;border-radius:999px;background:rgba(0,0,0,.55)}
.st-recd i{width:10px;height:10px;border-radius:50%;background:#E5484D;animation:stPulse 1s infinite}
#studio.recording .st-recd{display:inline-flex}
.st-mic{display:none;padding:6px 9px;border-radius:999px;background:rgba(0,0,0,.55);color:#4ED38E}
.st-mic.off{color:#FF7A66}
#studio.recording .st-mic{display:inline-flex}
.st-tag{font:600 9.5px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:rgba(255,255,255,.62);text-transform:uppercase;margin-left:auto}
.st-x{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.45);color:#fff;font:700 16px/1 system-ui;cursor:pointer}
.st-pr{position:absolute;left:12px;right:12px;top:calc(var(--st-t) + 52px);height:31%;overflow:hidden;border-radius:18px;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);z-index:4;cursor:grab;touch-action:none;
  -webkit-mask-image:linear-gradient(180deg,transparent,#000 18%,#000 78%,transparent);mask-image:linear-gradient(180deg,transparent,#000 18%,#000 78%,transparent)}
.st-roll{padding:0 16px;will-change:transform;font-weight:800;line-height:1.34;letter-spacing:.005em}
#studio.mirp .st-roll{transform-origin:center}
.st-sec{padding-bottom:1.1em}
.st-l{margin:0 0 .5em}
.st-l.st-gold{color:#F2D067}
.st-l.st-cue{font-style:normal;font-weight:600;color:rgba(255,255,255,.45);font-size:.72em;letter-spacing:.04em}
.st-sec.on .st-l.st-say{color:#fff}
.st-sec:not(.on) .st-l:not(.st-cue){opacity:.62}
.st-end{color:rgba(255,255,255,.45);font-size:.7em;text-align:center;padding:1em 0 60%}
.st-cueln{position:absolute;left:12px;right:12px;height:2px;z-index:5;pointer-events:none;background:linear-gradient(90deg,transparent,#F2D067,transparent);opacity:.7}
.st-cueln::before,.st-cueln::after{content:"";position:absolute;top:-5px;border:6px solid transparent}
.st-cueln::before{left:2px;border-left-color:#F2D067}.st-cueln::after{right:2px;border-right-color:#F2D067}
.st-paused{position:absolute;right:20px;z-index:5;font:700 10px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#F2D067;background:rgba(0,0,0,.6);padding:5px 7px;border-radius:6px;pointer-events:none}
#studio.playing .st-paused{display:none}
.st-lw{position:absolute;left:12px;right:12px;bottom:calc(19% + 8px);z-index:3;border-radius:20px;padding:14px;background:linear-gradient(135deg,rgba(14,59,44,.95),rgba(6,25,15,.96));border:1px solid rgba(242,208,103,.55);box-shadow:0 0 0 1px rgba(0,0,0,.3),0 20px 40px rgba(0,0,0,.5);overflow:hidden;color:#F3EEDF;transition:opacity .25s}
.st-lw::before{content:"";position:absolute;inset:0;pointer-events:none;background:conic-gradient(from 210deg at 80% 0%,rgba(255,242,189,0),rgba(255,242,189,.2),rgba(140,220,255,.1),rgba(255,180,220,.1),rgba(255,242,189,0) 40%);mix-blend-mode:screen;animation:stSheen 6s ease-in-out infinite}
.st-lw.out{opacity:0}
.st-r1{display:flex;align-items:center;gap:10px;position:relative}
.st-r1 .ins-chip{flex:none;width:44px;height:44px}
.st-who b{display:block;font:900 20px/1 'Big Shoulders','Arial Narrow',Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase}
.st-who small{font:600 10px/1 'IBM Plex Mono',ui-monospace,monospace;color:rgba(243,238,223,.74);letter-spacing:.1em;text-transform:uppercase}
.st-cf{margin-left:auto;text-align:right}
.st-cf b{display:block;font:900 34px/.85 'Big Shoulders','Arial Narrow',Impact,sans-serif;color:#F2D067}
.st-cf b.un{color:#F3EEDF}
.st-cf small{font:600 8.5px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:rgba(243,238,223,.74)}
.st-pk{position:relative;margin-top:10px;font:900 34px/.92 'Big Shoulders','Arial Narrow',Impact,sans-serif;text-transform:uppercase;overflow-wrap:anywhere}
.st-pk span{color:#F2D067}
.st-pk small{display:block;font:600 11px/1.3 'IBM Plex Mono',ui-monospace,monospace;color:rgba(243,238,223,.74);margin-top:5px;text-transform:none}
.st-legal{position:relative;margin-top:8px;font:600 9px/1 'IBM Plex Mono',ui-monospace,monospace;color:rgba(243,238,223,.55);letter-spacing:.06em}
.st-stamp{position:absolute;right:14px;top:62px;transform:rotate(-11deg);font:900 24px/1 'Big Shoulders','Arial Narrow',Impact,sans-serif;letter-spacing:.08em;border:3px solid currentColor;border-radius:8px;padding:3px 9px;opacity:.9;color:#4ED38E}
.st-stamp.loss{color:#FF7A66}.st-stamp.push{color:#F3EEDF}
.st-seal{position:relative;margin-top:8px;font:900 28px/1 'Big Shoulders','Arial Narrow',Impact,sans-serif;text-transform:uppercase}
.st-tools{position:absolute;left:12px;right:12px;top:calc(var(--st-t) + 60px + 31%);z-index:6;display:grid;gap:6px;transition:opacity .3s}
#studio.playing .st-tools,#studio.recording .st-tools{opacity:0;pointer-events:none}
.st-tools .st-row{justify-content:space-between;flex-wrap:nowrap;gap:6px}
.st-gap{flex:1}
.st-dots{display:flex;gap:6px}
.st-dots button,.st-s{min-width:34px;height:32px;border-radius:16px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.5);color:rgba(255,255,255,.88);font:800 11px/1 'IBM Plex Mono',ui-monospace,monospace;cursor:pointer;padding:0 9px;display:inline-flex;align-items:center;justify-content:center}
.st-dots button[aria-current="true"]{background:#F2D067;color:#000;border-color:#F2D067}
.st-s[aria-pressed="true"]{background:rgba(242,208,103,.18);border-color:#F2D067;color:#F2D067}
.st-s:disabled{opacity:.4;cursor:default}
.st-ctl{position:absolute;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));z-index:6;display:grid;gap:6px;justify-items:center;padding:0 10px}
.st-row{display:flex;justify-content:center;align-items:center;gap:14px}
.st-b{text-decoration:none;min-width:44px;height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.5);color:#fff;font:700 13px/1 'IBM Plex Mono',ui-monospace,monospace;cursor:pointer;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.st-b[aria-pressed="true"]{background:rgba(242,208,103,.18);border-color:#F2D067;color:#F2D067}
.st-b:disabled{opacity:.4;cursor:default}
.st-play{width:58px;height:58px;border-radius:50%;background:linear-gradient(135deg,#FFC93C,#F0A01E);color:#000;border:0;font-size:20px}
.st-recb{width:58px;height:58px;border-radius:50%;border:4px solid #fff;background:transparent;display:grid;place-items:center;cursor:pointer;padding:0}
.st-recb i{width:26px;height:26px;border-radius:50%;background:#E5484D;transition:border-radius .2s,width .2s,height .2s}
#studio.recording .st-recb i{border-radius:6px;width:24px;height:24px}
.st-read{font:600 10px/1 'IBM Plex Mono',ui-monospace,monospace;color:rgba(255,255,255,.75);letter-spacing:.06em;text-align:center;white-space:nowrap}
.st-b:focus-visible,.st-s:focus-visible,.st-recb:focus-visible,.st-x:focus-visible,.st-dots button:focus-visible{outline:2px solid #F2D067;outline-offset:2px}
.st-count{position:absolute;inset:0;display:none;place-items:center;z-index:8;font:900 140px/1 'Big Shoulders','Arial Narrow',Impact,sans-serif;color:#F2D067;text-shadow:0 10px 40px rgba(0,0,0,.6);pointer-events:none}
.st-count.on{display:grid}
.st-sheet{position:absolute;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:9;border-radius:20px;padding:16px;background:#0E1218;border:1px solid rgba(242,208,103,.4);display:none;gap:10px}
.st-sheet.on{display:grid}
.st-sheet h3{margin:0;font:900 24px/1 'Big Shoulders','Arial Narrow',Impact,sans-serif;text-transform:uppercase}
.st-sheet p{margin:0;font:13px/1.45 Franklin,system-ui,sans-serif;color:rgba(255,255,255,.75)}
.st-sheet video{width:42%;max-height:34vh;border-radius:12px;justify-self:center;background:#000}
.st-sheet .st-row a,.st-sheet .st-row button{flex:1}
.st-msg{position:absolute;left:16px;right:16px;top:42%;z-index:7;text-align:center;font:600 15px/1.45 Franklin,system-ui,sans-serif;color:rgba(255,255,255,.85)}
.st-toast{position:absolute;left:50%;top:calc(var(--st-t) + 56px);transform:translateX(-50%);z-index:9;background:rgba(0,0,0,.8);border:1px solid rgba(242,208,103,.4);border-radius:12px;padding:8px 12px;font:600 12px/1.3 Franklin,system-ui,sans-serif;max-width:86%;text-align:center;opacity:0;transition:opacity .25s;pointer-events:none}
.st-toast.on{opacity:1}
.st-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@keyframes stPulse{50%{opacity:.4}}@keyframes stSheen{50%{transform:translateX(-18%)}}
@media (prefers-reduced-motion:reduce){.st-lw::before,.st-recd i{animation:none}}
@container (max-width:340px){.st-pk{font-size:28px}.st-cf b{font-size:28px}.st-s,.st-dots button{min-width:30px;padding:0 6px}.st-tools .st-row{gap:4px}}`;
  document.head.appendChild(s);
}

const pctOf = p => (p == null ? '' : Math.round(p * 100) + '%');
function lowerHtml(P) {
  const legal = '<div class="st-legal">21+ · FOR ENTERTAINMENT · 1-800-MY-RESET</div>';
  if (!P) return `<div class="st-r1"><div class="st-who"><b>TheDesk</b><small>Every pick posted before the games</small></div></div>${legal}`;
  if (P.sealed) return `<div class="st-r1"><div class="st-who"><b>No. ${P.i + 1} · ${esc(P.lg)}</b><small>Sealed until it opens</small></div></div><div class="st-seal">Opens ${esc(P.opens || '30+ min before')}</div>${legal}`;
  const chip = P.lead ? chipSvg(P.lead, 44) : '', n = P.p != null ? Math.round(P.p * 100) : null;
  const stamp = P.res === 'W' ? `<div class="st-stamp">WIN${P.units != null ? ' +' + P.units.toFixed(2) + 'U' : ''}</div>` : P.res === 'L' ? '<div class="st-stamp loss">LOSS</div>' : P.res === 'P' ? '<div class="st-stamp push">PUSH</div>' : '';
  return `<div class="st-r1">${chip}<div class="st-who"><b>${esc(P.leadName || 'The desk')}</b><small>${P.leadName ? 'Lead read' : 'The card'} · ${esc(P.lg)}</small></div>${n != null ? `<div class="st-cf"><b class="${n >= 70 || (P.x && P.x.seat) ? '' : 'un'}">${n}%</b><small>${P.x && P.x.seat ? 'IN THIS SPOT' : 'CONFIDENCE'}</small></div>` : ''}</div>
    <div class="st-pk">${esc(P.label)}${P.oddsTxt ? ` <span>${esc(P.oddsTxt)}</span>` : ''}<small>${esc([P.matchup, `${P.w} with · ${P.a} against`].filter(Boolean).join(' · '))}</small></div>${stamp}${legal}`;
}
function rollHtml(sc) {
  return sc.sections.map(s => `<section class="st-sec" data-i="${s.i}">${s.lines.map(l => `<p class="st-l st-${l.k}">${esc(l.t)}</p>`).join('')}</section>`).join('') + '<p class="st-end">— end of script —</p>';
}
function shell() {
  const P = ST.sc ? ST.sc.picks : [];
  return `<div class="st-stage" role="dialog" aria-modal="true" aria-label="Studio Mode: teleprompter and 9:16 overlay">
    <div class="st-bg${ST.o.bg === 'green' ? ' green' : ''}"></div><video class="st-cam" playsinline muted autoplay></video>
    <div class="st-safe" aria-hidden="true"><i class="t"></i><i class="b"></i><i class="r"></i></div>
    <div class="st-top"><span class="st-recd"><i></i><span class="st-clock">REC 00:00</span></span><span class="st-mic off" aria-live="polite" data-on="false">MIC OFF</span><span class="st-tag">9:16 · ${ST.card && ST.card.last ? 'last card' : 'Studio'}</span><button type="button" class="st-x" data-st="close" aria-label="Close Studio Mode">✕</button></div>
    <div class="st-pr" aria-label="Teleprompter. Tap to pause or play, drag to scrub."><div class="st-roll" style="font-size:${ST.o.size}px">${ST.sc ? rollHtml(ST.sc) : ''}</div></div>
    <div class="st-cueln" aria-hidden="true"></div><div class="st-paused" aria-hidden="true">PAUSED</div>
    ${ST.sc ? '' : `<p class="st-msg">${ST.A && ST.A.feed() ? 'There’s no card to read yet. The desk posts the card before the first game.' : 'Getting today’s card…'}</p>`}
    <div class="st-lw" aria-live="polite">${lowerHtml(null)}</div>
    <div class="st-tools">
      <div class="st-row">${P.length ? `<div class="st-dots" role="group" aria-label="Jump to a pick">${P.map(p => `<button type="button" data-st="jump" data-i="${p.i}" aria-current="false">No.${p.i + 1}</button>`).join('')}</div>` : '<span></span>'}<button type="button" class="st-s" data-st="top" aria-label="Back to the top">⤒</button></div>
      <div class="st-row">
        <button type="button" class="st-s" data-st="smaller" aria-label="Smaller text">A−</button><span class="st-read st-sz" aria-live="polite"></span><button type="button" class="st-s" data-st="bigger" aria-label="Bigger text">A+</button>
        <span class="st-gap"></span>
        <button type="button" class="st-s" data-st="mirror" aria-pressed="${ST.o.mirror}" aria-label="Mirror the script for a teleprompter glass">⇋</button>
        <button type="button" class="st-s" data-st="guides" aria-pressed="${ST.o.guides}" aria-label="Show the reel safe zones">▦</button>
        <button type="button" class="st-s st-bgb" data-st="bg" aria-label="Background: felt, green screen or camera">${bgLab()}</button>
      </div>
    </div>
    <div class="st-ctl">
      <span class="st-read st-spd" aria-live="polite"></span>
      <div class="st-row">
        <button type="button" class="st-b" data-st="slower" aria-label="Slower">−</button>
        <button type="button" class="st-b st-play" data-st="play" aria-label="Play the teleprompter">▶</button>
        <button type="button" class="st-recb" data-st="rec" aria-label="Record a take"><i></i></button>
        <button type="button" class="st-b" data-st="faster" aria-label="Faster">+</button>
      </div>
    </div>
    <div class="st-count" aria-hidden="true"></div>
    <div class="st-sheet" role="dialog" aria-label="Your take"></div>
    <div class="st-toast" role="status"></div><p class="st-sr" aria-live="assertive"></p>
  </div>`;
}
const bgLab = () => ({ felt: 'Felt', green: 'Green', cam: 'Camera' })[ST.o.bg] || 'Felt';
function toast(t, ms) { const el = $('.st-toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms || 2200); }

/* the cue line sits a third of the way down the prompter: the line under it is the one being read */
const cueY = () => { const pr = $('.st-pr'); return pr ? pr.clientHeight * 0.36 : 60; };
function place() {
  const pr = $('.st-pr'), roll = $('.st-roll'), ln = $('.st-cueln'), pz = $('.st-paused'); if (!pr || !roll) return;
  const max = Math.max(0, roll.scrollHeight - cueY() - 40); ST.pos = Math.max(-cueY() + 8, Math.min(max, ST.pos));
  roll.style.transform = `translateY(${(cueY() - ST.pos).toFixed(1)}px)${ST.o.mirror ? ' scaleX(-1)' : ''}`;
  const top = pr.offsetTop + cueY(); if (ln) ln.style.top = top + 'px'; if (pz) pz.style.top = (pr.offsetTop + 8) + 'px';
  /* which section is at the cue line */
  let at = null; for (const s of roll.querySelectorAll('.st-sec')) { if (s.offsetTop <= ST.pos + 4) at = s; else break; }
  const i = at ? +at.dataset.i : -1; if (i !== ST.cur) setCur(i, at);
  if (ST.play && ST.pos >= max) { setPlay(false); toast('End of the script'); }
}
function setCur(i, sec) {
  ST.cur = i; const roll = $('.st-roll'); if (roll) roll.querySelectorAll('.st-sec').forEach(s => s.classList.toggle('on', s === sec));
  const P = ST.sc && i >= 0 ? ST.sc.picks[i] : null, lw = $('.st-lw');
  if (lw) { lw.innerHTML = lowerHtml(P); lw.dataset.i = String(i); }
  ST.el.querySelectorAll('.st-dots button').forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === i)));
}
function tick(t) {
  if (!ST.play) return; const dt = ST.t0 ? Math.min(0.1, (t - ST.t0) / 1000) : 0; ST.t0 = t;
  ST.pos += ST.o.speed * (ST.o.size / 30) * dt; place(); ST.raf = requestAnimationFrame(tick);
}
function setPlay(on) {
  ST.play = !!on && !!ST.sc; ST.el.classList.toggle('playing', ST.play); cancelAnimationFrame(ST.raf); ST.t0 = 0;
  const b = $('[data-st="play"]'); if (b) { b.textContent = ST.play ? '❚❚' : '▶'; b.setAttribute('aria-label', ST.play ? 'Pause the teleprompter' : 'Play the teleprompter'); }
  if (ST.play) ST.raf = requestAnimationFrame(tick);
}
function readouts() { const a = $('.st-spd'), b = $('.st-sz'); if (a) a.textContent = `SPEED ${Math.round(ST.o.speed)}`; if (b) b.textContent = `TEXT ${ST.o.size}`; }
function jump(i) { const s = ST.el.querySelector(`.st-sec[data-i="${i}"]`); if (!s) return; ST.pos = s.offsetTop; place(); }
function step(d) { const L = ST.sc ? ST.sc.picks.map(p => p.i) : []; if (!L.length) return; const k = L.indexOf(ST.cur); const n = k < 0 ? (d > 0 ? L[0] : L[L.length - 1]) : L[Math.max(0, Math.min(L.length - 1, k + d))]; jump(n); }
function size(d) { const keep = ST.pos / Math.max(1, ($('.st-roll') || {}).scrollHeight || 1); ST.o.size = Math.max(18, Math.min(56, ST.o.size + d)); const r = $('.st-roll'); if (r) { r.style.fontSize = ST.o.size + 'px'; ST.pos = keep * r.scrollHeight; } save(); readouts(); place(); }
function speed(d) { ST.o.speed = Math.max(10, Math.min(160, ST.o.speed + d)); save(); readouts(); }

/* ── the camera and the recorder ── */
/* v2 · Nov 30, Chris: the camera "says set them to allow and try again" even after allowing it. Now: the camera alone is tried when the
   microphone is what fails (the take is silent and says so), and the message names what the phone refused. */
export const CAM_TRIES = [
  { video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: { echoCancellation: true, noiseSuppression: true } },
  { video: { facingMode: 'user' }, audio: true }, { video: { facingMode: 'user' }, audio: false }, { video: true, audio: false }];
export function camWhy(name) {
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Your phone blocked the camera for this page. If you just allowed it in Settings, reload the page, then pick Camera again.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device. Felt and green screen still record.';
  if (name === 'NotReadableError' || name === 'AbortError') return 'Another app is using the camera. Close it, then pick Camera again.';
  return 'The camera didn’t open' + (name ? ` (${name})` : '') + '. Felt and green screen still record.';
}
async function camOn() {
  if (ST.cam) return true; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('This browser can’t open the camera. Open the page in Safari or Chrome. Felt and green screen still record.', 4200); return false; }
  let err = null; ST.mute = false; sessionRec();
  for (const c of CAM_TRIES) { try { ST.cam = await navigator.mediaDevices.getUserMedia(c); ST.mute = !c.audio; break; } catch (e) { ST.cam = null; err = e; if (e && e.name === 'NotAllowedError' && c.audio === false) break; } }
  if (!ST.cam) { toast(camWhy(err && err.name), 4600); return false; }
  if (ST.mute) toast('Camera on. The microphone didn’t open, so takes will have no sound.', 3600);
  const v = $('.st-cam'); if (v) { v.srcObject = ST.cam; try { await v.play(); } catch (e) { } } return true;
}
function camOff() { if (ST.cam) ST.cam.getTracks().forEach(t => t.stop()); ST.cam = null; const v = $('.st-cam'); if (v) v.srcObject = null; micShow(); }
/* v3 · Nov 30, Chris: the take "saved and played back with no audio". Every take now asks for the microphone on its own (felt and green
   included, which had none), records the picture and the voice as one fresh stream, shows MIC ON or MIC OFF while you record, and the
   playback on the sheet is no longer muted. */
const live = t => t && t.readyState === 'live';
/* v4 · Nov 30, Chris's iPhone: "The microphone didn't open (InvalidStateError)". TheDesk's sound effects set the iPhone's audio session to
   'ambient' (so they mix under music and obey the silent switch), and Safari refuses the microphone in that mode, though the camera still
   opens. Studio hands the session back to the phone ('auto') before it asks for the camera or the microphone, keeps it there while it
   records, and restores the effects' setting when Studio closes. If the mic still won't open beside a live camera, the camera and the mic
   are asked for together once more. */
export function sessionRec() { try { const s = typeof navigator !== 'undefined' && navigator.audioSession; if (!s) return;
  if (s.type !== 'auto' && s.type !== 'play-and-record') { if (ST.prevType == null) ST.prevType = s.type; s.type = 'auto'; } } catch (e) { } }
export function sessionBack() { try { const s = typeof navigator !== 'undefined' && navigator.audioSession; if (s && ST.prevType != null) s.type = ST.prevType; } catch (e) { } ST.prevType = null; }
async function micOn() {
  const ca = ST.cam && ST.cam.getAudioTracks().find(live); if (ca) return ca;
  const ma = ST.mic && ST.mic.getAudioTracks().find(live); if (ma) return ma;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { ST.micErr = 'unsupported'; return null; }
  sessionRec();
  for (const a of [{ echoCancellation: true, noiseSuppression: true }, true]) {
    try { ST.mic = await navigator.mediaDevices.getUserMedia({ audio: a, video: false }); ST.micErr = ''; const t = ST.mic.getAudioTracks().find(live); if (t) return t; } catch (e) { ST.micErr = (e && e.name) || 'error'; } }
  /* a live camera with no sound: ask for both together, and swap the new camera in */
  if (ST.cam && ST.cam.getVideoTracks().some(live)) {
    try { const both = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true }); const t = both.getAudioTracks().find(live);
      if (t) { const old = ST.cam; ST.cam = both; ST.mute = false; const v = $('.st-cam'); if (v) { v.srcObject = both; try { await v.play(); } catch (e) { } } old.getTracks().forEach(x => x.stop()); ST.micErr = ''; return t; }
      both.getTracks().forEach(x => x.stop()); } catch (e) { ST.micErr = ST.micErr || (e && e.name) || 'error'; } }
  return null;
}
function micOff() { if (ST.mic) ST.mic.getTracks().forEach(t => t.stop()); ST.mic = null; }
function micShow(t) {
  const el = $('.st-mic'); if (!el) return; const on = !!(t && live(t) && !t.muted);
  el.textContent = on ? 'MIC ON' : 'MIC OFF'; el.classList.toggle('off', !on); el.dataset.on = String(on);
}
export const micWhy = n => n === 'NotAllowedError' || n === 'SecurityError' ? 'The microphone is blocked for this page, so this take has no sound. Allow it in Settings, then reload.'
  : n === 'NotReadableError' || n === 'AbortError' ? 'Another app is using the microphone, so this take has no sound.'
  : n === 'InvalidStateError' ? 'The microphone didn’t open (InvalidStateError), so this take has no sound. If a call or a screen recording is running, stop it and try again.'
  : 'The microphone didn’t open' + (n && n !== 'error' ? ` (${n})` : '') + ', so this take has no sound.';
async function setBg(bg) {
  if (ST.rec) return; if (bg === 'cam' && !(await camOn())) bg = 'felt'; if (bg !== 'cam') camOff();
  ST.o.bg = bg; save(); ST.el.classList.toggle('cam', bg === 'cam'); ST.el.classList.toggle('mir', bg === 'cam');
  const g = $('.st-bg'); if (g) g.classList.toggle('green', bg === 'green'); if (bg !== 'green') { const t = $('.st-toast'); if (t) t.classList.remove('on'); } const b = $('[data-st="bg"]'); if (b) b.textContent = bgLab();
}
const MIMES = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const pickMime = can => MIMES.find(m => { try { return can(m); } catch (e) { return false; } }) || '';
/* the lower third, painted for the video at the same place and size it sits on screen */
const RR = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const chipImg = new Map();
export function chipFor(P) {
  if (!P || !P.lead) return null; const k = P.leadName; if (chipImg.has(k)) return chipImg.get(k);
  let im = null; try { const defs = (document.querySelector('svg defs #insRing') || {}).parentNode; const d = defs ? defs.innerHTML : '';
    const svg = chipSvg(P.lead, 128).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" `).replace(/(<svg[^>]*>)/, `$1<defs>${d}</defs>`);
    im = new Image(); im.decoding = 'async'; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); } catch (e) { im = null; }
  chipImg.set(k, im); return im;
}
export function paintLower(c, r, s, P) {
  /* r: the box in canvas pixels; s: canvas px per screen px */
  const { x, y, w, h } = r, F = (wt, px, fam) => `${wt} ${Math.round(px * s)}px ${fam}`, BS = "'Big Shoulders','Arial Narrow',Impact,sans-serif", MO = "'IBM Plex Mono',ui-monospace,monospace";
  c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 40 * s; c.shadowOffsetY = 20 * s;
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(14,59,44,.95)'); g.addColorStop(1, 'rgba(6,25,15,.96)');
  RR(c, x, y, w, h, 20 * s); c.fillStyle = g; c.fill(); c.restore();
  c.save(); RR(c, x, y, w, h, 20 * s); c.lineWidth = 1.5 * s; c.strokeStyle = 'rgba(242,208,103,.6)'; c.stroke(); c.clip();
  const sh = c.createLinearGradient(x + w * .5, y, x + w, y + h * .6); sh.addColorStop(0, 'rgba(255,242,189,0)'); sh.addColorStop(.5, 'rgba(255,242,189,.12)'); sh.addColorStop(1, 'rgba(255,242,189,0)'); c.fillStyle = sh; c.fillRect(x, y, w, h);
  const px = x + 14 * s, py = y + 14 * s; c.textBaseline = 'alphabetic'; c.fillStyle = '#F3EEDF';
  if (!P || P.sealed) {
    c.font = F(900, 20, BS); c.fillText(P ? `NO. ${P.i + 1} · ${String(P.lg).toUpperCase()}` : 'THEDESK', px, py + 18 * s);
    c.font = F(600, 10, MO); c.fillStyle = 'rgba(243,238,223,.74)'; c.fillText(P ? 'SEALED UNTIL IT OPENS' : 'EVERY PICK POSTED BEFORE THE GAMES', px, py + 34 * s);
    if (P) { c.font = F(900, 28, BS); c.fillStyle = '#F3EEDF'; c.fillText(`OPENS ${String(P.opens || '30+ MIN BEFORE').toUpperCase()}`, px, py + 70 * s); }
  } else {
    let tx = px; const im = chipFor(P);
    if (im && im.complete && im.naturalWidth) { try { c.drawImage(im, px, py, 44 * s, 44 * s); } catch (e) { } tx = px + 54 * s; }
    else if (P.lead) { c.beginPath(); c.arc(px + 22 * s, py + 22 * s, 21 * s, 0, Math.PI * 2); c.fillStyle = P.lead.color || '#8A8272'; c.fill(); c.lineWidth = 2 * s; c.strokeStyle = '#F2D067'; c.stroke();
      c.fillStyle = '#FFF2BD'; c.font = F(900, 18, BS); c.textAlign = 'center'; c.fillText(String(P.leadName || '?').replace(/^the\s+/i, '').charAt(0).toUpperCase(), px + 22 * s, py + 29 * s); c.textAlign = 'left'; tx = px + 54 * s; }
    c.fillStyle = '#F3EEDF'; c.font = F(900, 20, BS); c.fillText(String(P.leadName || 'The desk').toUpperCase(), tx, py + 19 * s);
    c.font = F(600, 10, MO); c.fillStyle = 'rgba(243,238,223,.74)'; c.fillText(`${P.leadName ? 'LEAD READ' : 'THE CARD'} · ${String(P.lg).toUpperCase()}`, tx, py + 35 * s);
    if (P.p != null) { const n = Math.round(P.p * 100); c.textAlign = 'right'; c.font = F(900, 34, BS); c.fillStyle = n >= 70 ? '#F2D067' : '#F3EEDF'; c.fillText(n + '%', x + w - 14 * s, py + 26 * s);
      c.font = F(600, 8.5, MO); c.fillStyle = 'rgba(243,238,223,.74)'; c.fillText('CONFIDENCE', x + w - 14 * s, py + 40 * s); c.textAlign = 'left'; }
    /* the pick, shrunk to fit one line */
    const pk = String(P.label).toUpperCase(), od = P.oddsTxt ? ' ' + P.oddsTxt : ''; let fs = 34;
    for (; fs > 18; fs -= 2) { c.font = F(900, fs, BS); if (c.measureText(pk + od).width <= w - 28 * s) break; }
    c.font = F(900, fs, BS); c.fillStyle = '#F3EEDF'; const ly = py + 44 * s + 10 * s + fs * 0.85 * s; c.fillText(pk, px, ly);
    if (od) { c.fillStyle = '#F2D067'; c.fillText(od, px + c.measureText(pk).width, ly); }
    c.font = F(600, 11, MO); c.fillStyle = 'rgba(243,238,223,.74)'; c.fillText([P.matchup, `${P.w} with · ${P.a} against`].filter(Boolean).join(' · '), px, ly + 18 * s);
    if (P.res) { c.save(); c.translate(x + w - 70 * s, py + 78 * s); c.rotate(-11 * Math.PI / 180); const col = P.res === 'W' ? '#4ED38E' : P.res === 'L' ? '#FF7A66' : '#F3EEDF', t = P.res === 'W' ? `WIN${P.units != null ? ' +' + P.units.toFixed(2) + 'U' : ''}` : P.res === 'L' ? 'LOSS' : 'PUSH';
      c.font = F(900, 24, BS); const tw = c.measureText(t).width; c.strokeStyle = col; c.lineWidth = 3 * s; RR(c, -tw / 2 - 9 * s, -22 * s, tw + 18 * s, 30 * s, 8 * s); c.stroke(); c.fillStyle = col; c.textAlign = 'center'; c.fillText(t, 0, 0); c.restore(); }
  }
  c.font = F(600, 9, MO); c.fillStyle = 'rgba(243,238,223,.55)'; c.textAlign = 'left'; c.fillText('21+ · FOR ENTERTAINMENT · 1-800-MY-RESET', px, y + h - 13 * s);
  c.restore();
}
function paintFrame(c, W, H) {
  const st = $('.st-stage'), lw = $('.st-lw'); if (!st) return; const s = W / st.clientWidth;
  if (ST.o.bg === 'cam' && ST.cam) { const v = $('.st-cam'), vw = v.videoWidth || 1, vh = v.videoHeight || 1, k = Math.max(W / vw, H / vh), dw = vw * k, dh = vh * k;
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh); c.restore(); }
  else if (ST.o.bg === 'green') { c.fillStyle = '#00B140'; c.fillRect(0, 0, W, H); }
  else { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12100c'); g.addColorStop(1, '#050505'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r1 = c.createRadialGradient(W / 2, H * 1.1, 0, W / 2, H * 1.1, H * .7); r1.addColorStop(0, 'rgba(29,95,71,.65)'); r1.addColorStop(1, 'rgba(29,95,71,0)'); c.fillStyle = r1; c.fillRect(0, 0, W, H);
    const r2 = c.createRadialGradient(W / 2, H * .38, 0, W / 2, H * .38, W * .6); r2.addColorStop(0, 'rgba(255,214,150,.22)'); r2.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = r2; c.fillRect(0, 0, W, H); }
  if (lw) { const i = +lw.dataset.i, P = ST.sc && i >= 0 ? ST.sc.picks[i] : null; paintLower(c, { x: lw.offsetLeft * s, y: lw.offsetTop * s, w: lw.offsetWidth * s, h: lw.offsetHeight * s }, s, P); }
}
async function recStart() {
  if (ST.rec || !ST.sc) return; if (typeof MediaRecorder === 'undefined') { toast('This browser can’t record video here. Use your phone’s screen recorder with the guides on.', 3600); return; }
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const c = cv.getContext('2d'); if (!cv.captureStream) { toast('This browser can’t record video here.'); return; }
  try { await Promise.all(["900 20px 'Big Shoulders'", "600 11px 'IBM Plex Mono'", "800 16px Franklin"].map(f => document.fonts && document.fonts.load(f))); } catch (e) { }
  (ST.sc.picks || []).forEach(chipFor);
  sessionRec(); const mic = await micOn(); ST.noSound = !mic; micShow(mic); if (!mic) toast(micWhy(ST.micErr), 4200);
  if (mic) { mic.onmute = () => micShow(mic); mic.onunmute = () => micShow(mic); mic.onended = () => micShow(mic); }
  /* 3, 2, 1 */
  const cd = $('.st-count'); setPlay(false); for (const n of ['3', '2', '1']) { cd.textContent = n; cd.classList.add('on'); await new Promise(r => setTimeout(r, 800)); if (!ST.el) return; } cd.classList.remove('on');
  const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...(mic && live(mic) ? [mic] : [])]); ST.recAudio = stream.getAudioTracks().length;
  const mime = pickMime(m => MediaRecorder.isTypeSupported(m));
  let R; try { R = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8e6 } : { videoBitsPerSecond: 8e6 }); } catch (e) { try { R = new MediaRecorder(stream); } catch (e2) { toast('The recorder didn’t start on this browser.'); return; } }
  ST.rec = R; ST.chunks = []; const t0 = Date.now(); ST.recAt = t0;
  R.ondataavailable = e => { if (e.data && e.data.size) ST.chunks.push(e.data); };
  R.onstop = () => { const type = R.mimeType || mime || 'video/webm'; const blob = new Blob(ST.chunks, { type }); ST.chunks = []; done(blob, type, Date.now() - t0); };
  const loop = () => { if (ST.rec !== R) return; paintFrame(c, cv.width, cv.height); ST.recRaf = requestAnimationFrame(loop); };
  paintFrame(c, cv.width, cv.height); loop(); R.start(1000); ST.el.classList.add('recording');
  const clk = $('.st-clock'); ST.timer = setInterval(() => { const sx = Math.floor((Date.now() - t0) / 1000); if (clk) clk.textContent = `REC ${String(Math.floor(sx / 60)).padStart(2, '0')}:${String(sx % 60).padStart(2, '0')}`; }, 250);
  const b = $('[data-st="rec"]'); if (b) b.setAttribute('aria-label', 'Stop recording'); ST.el.querySelectorAll('[data-st="bg"]').forEach(x => { x.disabled = true; });
  setPlay(true);
}
function recStop() {
  const R = ST.rec; if (!R) return; ST.rec = null; cancelAnimationFrame(ST.recRaf); clearInterval(ST.timer); setPlay(false);
  ST.el.classList.remove('recording'); const b = $('[data-st="rec"]'); if (b) b.setAttribute('aria-label', 'Record a take'); ST.el.querySelectorAll('[data-st="bg"]').forEach(x => { x.disabled = false; });
  try { R.stop(); } catch (e) { }
}
function done(blob, type, ms) {
  if (!ST.el) return; const ext = /mp4/.test(type) ? 'mp4' : 'webm', name = `thedesk-${ST.sc ? ST.sc.d : 'take'}-${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}.${ext}`;
  if (ST.url) URL.revokeObjectURL(ST.url); ST.url = URL.createObjectURL(blob); ST.file = typeof File === 'function' ? new File([blob], name, { type }) : null;
  const canShare = ST.file && navigator.canShare && (() => { try { return navigator.canShare({ files: [ST.file] }); } catch (e) { return false; } })();
  const sh = $('.st-sheet'); sh.innerHTML = `<h3>Your take is ready</h3><p>${Math.max(1, Math.round(ms / 1000))} seconds, 1080×1920, lower third burned in. The prompter and buttons aren’t in it.${ST.noSound ? ' This take has no sound: the microphone didn’t open.' : ''}${ext === 'webm' ? ' Saved as WebM: CapCut and Instagram on a computer take it.' : ''}</p>
    <video src="${ST.url}" controls playsinline></video>
    <div class="st-row">${canShare ? '<button type="button" class="st-b" data-st="share">⤴ Share or save</button>' : ''}<a class="st-b" href="${ST.url}" download="${esc(name)}">⬇ Download</a><button type="button" class="st-b" data-st="retake">↺ Retake</button></div>`;
  sh.classList.add('on'); sh.dataset.size = String(blob.size); sh.dataset.type = type; sh.dataset.audio = String(ST.recAudio || 0);
}

/* ── open, close, keys ── */
function build() {
  const A = ST.A, F = A.feed(); const card = cardOf(F, A.deskDay()); ST.card = card; ST.sc = card ? scriptOf(A, card, F) : null;
  ST.sig = F ? String(F.generated || '') + '|' + (card ? card.d : '') : '';
  const keep = ST.el; ST.el.innerHTML = shell(); keep.classList.toggle('guides', !!ST.o.guides); keep.classList.toggle('mirp', !!ST.o.mirror);
  if (ST.cam) { const v = $('.st-cam'); v.srcObject = ST.cam; v.play().catch(() => { }); }
  ST.cur = -9; ST.pos = 0; readouts(); requestAnimationFrame(() => { place(); });
}
function onClick(e) {
  const b = e.target.closest('[data-st]'); if (!b || !ST.el.contains(b)) return; const k = b.dataset.st;
  if (k === 'close') close(); else if (k === 'play') setPlay(!ST.play); else if (k === 'faster') speed(+6); else if (k === 'slower') speed(-6);
  else if (k === 'bigger') size(+2); else if (k === 'smaller') size(-2); else if (k === 'top') { ST.pos = 0; place(); }
  else if (k === 'jump') jump(+b.dataset.i);
  else if (k === 'mirror') { ST.o.mirror = !ST.o.mirror; save(); b.setAttribute('aria-pressed', String(ST.o.mirror)); ST.el.classList.toggle('mirp', ST.o.mirror); place(); toast(ST.o.mirror ? 'Script mirrored for a teleprompter glass' : 'Script reads normally'); }
  else if (k === 'guides') { ST.o.guides = !ST.o.guides; save(); b.setAttribute('aria-pressed', String(ST.o.guides)); ST.el.classList.toggle('guides', ST.o.guides); }
  else if (k === 'bg') { const n = { felt: 'green', green: 'cam', cam: 'felt' }[ST.o.bg] || 'felt'; setBg(n).then(() => { if (n === 'green' && ST.o.bg === 'green') toast('Green screen: record the overlay, then key it over your own video in CapCut', 3200); }); }
  else if (k === 'rec') { if (ST.rec) recStop(); else recStart(); }
  else if (k === 'retake') { $('.st-sheet').classList.remove('on'); ST.pos = 0; place(); }
  else if (k === 'share') { navigator.share({ files: [ST.file], title: 'TheDesk' }).catch(() => { }); }
}
function onKey(e) {
  if (!ST.el) return; const k = e.key; if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
  if (k === ' ' || k === 'k') { e.preventDefault(); setPlay(!ST.play); } else if (k === 'Escape') { e.preventDefault(); if (ST.rec) recStop(); else close(); }
  else if (k === 'ArrowUp') { e.preventDefault(); speed(+6); } else if (k === 'ArrowDown') { e.preventDefault(); speed(-6); }
  else if (k === 'ArrowRight') { e.preventDefault(); step(1); } else if (k === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (k === '+' || k === '=') size(+2); else if (k === '-' || k === '_') size(-2);
}
function wireDrag() {
  ST.el.addEventListener('pointerdown', e => { const pr = e.target.closest('.st-pr'); if (!pr) return; let y = e.clientY, moved = 0, was = ST.play;
    const mv = ev => { const d = ev.clientY - y; y = ev.clientY; moved += Math.abs(d); if (moved > 6) { if (ST.play) setPlay(false); ST.pos -= d; place(); } };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (moved <= 6) setPlay(!was); else if (was) setPlay(true); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
}
export function open(A) {
  if (typeof document === 'undefined') return; ST.A = A; load(); css();
  if (ST.el) { build(); return; }
  const el = document.createElement('div'); el.id = 'studio'; ST.el = el; document.body.appendChild(el);
  ST.bodyOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
  el.addEventListener('click', onClick); addEventListener('keydown', onKey); addEventListener('resize', onResize); wireDrag();
  build(); if (ST.o.bg === 'green') setBg('green');
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { ST.wake = w; }, () => { }); } catch (e) { }
  /* the card can change while Studio is open (it locks, a sealed pick opens): rebuild then, but never mid-read or mid-take */
  ST.poll = setInterval(() => { const F = A.feed(); const c = cardOf(F, A.deskDay()), sig = F ? String(F.generated || '') + '|' + (c ? c.d : '') : '';
    if (sig !== ST.sig && !ST.play && !ST.rec && !($('.st-sheet') || {}).classList?.contains('on')) build(); }, 4000);
  const btn = $('[data-st="play"]'); if (btn) btn.focus({ preventScroll: true });
}
const onResize = () => { if (ST.el) place(); };
export function close() {
  if (!ST.el) return; if (ST.rec) recStop(); setPlay(false); camOff(); micOff(); sessionBack(); clearInterval(ST.poll); removeEventListener('keydown', onKey); removeEventListener('resize', onResize);
  try { ST.wake && ST.wake.release(); } catch (e) { } ST.wake = null; if (ST.url) { URL.revokeObjectURL(ST.url); ST.url = null; }
  ST.el.remove(); ST.el = null; document.body.style.overflow = ST.bodyOv || '';
  try { const u = new URL(location.href); if (u.searchParams.has('studio')) { u.searchParams.delete('studio'); history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash); } } catch (e) { }
  if (ST.A && ST.A.onClose) ST.A.onClose();
}
export const isOpen = () => !!ST.el;
