import { say, tidy } from './voice.js?v=5';
import { library, get as chal, checkpoints, paceAt, orderFor, simulate, ROUTES, RULES, SPORTS, TIERS as CTIERS, rankOf } from './chal-lib.js?v=1';
import { insignia } from './insignia.js?v=1';
import { CARD, withCard, cardLoad as memberCard, chatForm, ownerNote } from './member.js?v=5';
import { pickCard, cardApi } from './card.js?v=4';
import { cotdHtml, cotdAct, cotdOf } from './cotd.js?v=2';
import { ddRecord, recTxt, ddRecHtml, tixByTxt, tkSig as tkSig0, tixTally, tkDup, tixMine, tkDelHtml, tkDec } from './rec.js?v=2';
import { QX, qx, qxWhy } from './qpx.js?v=1';
import { pbxSection } from './pbox.js?v=2';
import { gl } from './gl.js?v=1';
import { doorApi, doorAct, doorTracked, introHtml, footHow, howClose, pillShow, pillHide } from './door.js?v=2';
/* TheDesk — the public app.
   It shows what the desk publishes and nothing else: the day's Best 3 (each one sealed until 30 minutes before its
   game), every graded result, and the day's slate from public sports data. There are no models, keys or settings in
   here; nothing on this page can make a pick. */
const CFG = {
  feeds: ['../public/picks.json', 'https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly-site/main/public/picks.json'],
  slates: ['https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly/feeds/slate.json'],
  ghosts: ['../public/ghost.json', 'https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly-site/main/public/ghost.json'],
  social: { tg: 'https://t.me/TheDeskApp', fb: 'https://www.facebook.com/share/1FCDFdUvRp/' },
  home: 'https://ironsilkweekly.com/desk/',
  chat: 'https://thedesk-chat.ironsilkstrategies.workers.dev',
  /* the price list, until the desk's feed carries its own (and the beta is on unless the feed says otherwise) */
  plans: [{ id: 'month', name: 'Monthly', price: 50, per: 'month', note: 'Everything, every day' }, { id: 'year', name: 'Yearly', price: 300, per: 'year', note: 'Everything, plus the VIP lounge on Telegram and in the app', best: true },
    { id: 'league', name: 'League pass', price: 100, per: 'league, per season', note: 'Everything for one league, all season' }, { id: 'pass', name: '2-day pass', price: 20, per: '2 days', note: 'Everything for 48 hours' }, { id: 'single', name: 'Single pick', price: 2, per: 'pick', note: 'One pick from a game the characters are on' }],
  deskTz: 'America/Chicago',
  /* v104 · Dec 1, Chris: a Whop checkout per plan and pass (new tab; Telegram's browser in the Mini App). Monthly is "Join VIP". */
  whop: { month: 'https://whop.com/thedesk-app/thedesk-vip-monthly/', year: 'https://whop.com/thedesk-app/thedesk-vip-yearly/', pass: 'https://whop.com/thedesk-app/thedesk-2-day-pass/',
    single: 'https://whop.com/thedesk-app/thedesk-single-pick/',
    league: [['nfl', 'NFL', 'https://whop.com/thedesk-app/thedesk-league-pass-nfl/'], ['ncaaf', 'College football', 'https://whop.com/thedesk-app/thedesk-league-pass-ncaa-football/'],
      ['ncaab', 'College hoops', 'https://whop.com/thedesk-app/thedesk-league-pass-ncaa-basketball/'], ['nba', 'NBA', 'https://whop.com/thedesk-app/thedesk-league-pass-nba/'], ['nhl', 'NHL', 'https://whop.com/thedesk-app/thedesk-league-pass-nhl/']] },
};

/* ── small tools ── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okUrl = u => { try { const x = new URL(String(u)); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const joinUrl = F => okUrl(CFG.whop.month) || okUrl((F || {}).subscribe);   /* v104 · "Join VIP" = the monthly checkout */
const planUrl = id => (id === 'league' ? '' : okUrl(CFG.whop[id]));
const NEWTAB = 'target="_blank" rel="noopener"';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('tdp.' + k)); } catch { return null; } },
  /* v82 audit · the saved card is most of what the app keeps (1.5 MB on a full board). When storage fills, a sign-in or a setting must never
     be the write that's lost: drop the saved card and Slate (they reload in a second) and write again. A card too big to save is dropped
     rather than left days old for the next first paint. */
  set(k, v) { try { localStorage.setItem('tdp.' + k, JSON.stringify(v)); } catch {
    try { if (k === 'feed' || k === 'slate') { localStorage.removeItem('tdp.' + k); return; } localStorage.removeItem('tdp.feed'); localStorage.removeItem('tdp.slate'); localStorage.setItem('tdp.' + k, JSON.stringify(v)); } catch { /* private mode: fine */ } } },
};
const fin = x => typeof x === 'number' && Number.isFinite(x);
const ms = t => (typeof t === 'number' ? t : Date.parse(t || ''));
const deskDay = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: CFG.deskTz }).format(new Date(t));
const noon = d => new Date(d + 'T12:00:00');
const weekday = d => noon(d).toLocaleDateString('en-US', { weekday: 'long' });
const shortDay = d => noon(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const monthDay = d => noon(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
/* Dec 18 launch fix · one record, said plainly: what the headline counts (Best 3, fills in since v131) and where the vault starts */
const recWhy = R => R && R.first ? `<span class="recwhy">Counts every Best 3 pick graded since ${esc(monthDay(R.first))}, fill days included. The <a href="proof.html">Proof Vault</a> seals each card from ${esc(monthDay('2026-10-11'))} on.</span>` : '';
const clock = t => new Date(ms(t)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
function whenLabel(t) {
  const x = ms(t); if (!fin(x)) return '';
  const now = Date.now();
  if (sameDay(x, now)) return (new Date(x).getHours() >= 17 ? 'Tonight ' : 'Today ') + clock(x);
  if (sameDay(x, now + 864e5)) return 'Tomorrow ' + clock(x);
  return new Date(x).toLocaleDateString('en-US', { weekday: 'short' }) + ' ' + clock(x);
}
function left(msLeft) {
  if (msLeft <= 0) return 'Opening now';
  const s = Math.floor(msLeft / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `in ${h}h ${p(m)}m ${p(r)}s` : `in ${m}m ${p(r)}s`;
}
const odds = p => (p == null || p === '' ? '' : (p > 0 ? '+' : '−') + Math.abs(p));
const unitsWon = price => (price > 0 ? price / 100 : 100 / Math.abs(price || 100));
const signed = (u, d = 2) => (u >= 0 ? '+' : '−') + Math.abs(u).toFixed(d);
const pct = p => Math.round((+p || 0) * 100);

/* ── leagues and teams (public knowledge; the feeds carry abbreviations) ─── */
const LEAGUE = { nfl: 'NFL', nba: 'NBA', nhl: 'NHL', mlb: 'MLB', ncaaf: 'College football', ncaab: 'College hoops' };
const ORDER = ['nfl', 'nba', 'nhl', 'mlb', 'ncaaf', 'ncaab'];
const UNIT = { nhl: 'goals', mlb: 'runs' };
const ESPN = { nfl: 'football/nfl', ncaaf: 'football/college-football', nhl: 'hockey/nhl', mlb: 'baseball/mlb', nba: 'basketball/nba', ncaab: 'basketball/mens-college-basketball' };
const ALIAS = {
  mlb: { CHW: 'CWS', ARI: 'AZ', OAK: 'ATH', WAS: 'WSH' },
  nfl: { WAS: 'WSH', JAC: 'JAX', LA: 'LAR', LVR: 'LV', OAK: 'LV', ARZ: 'ARI' },
  nhl: { LAK: 'LA', NJD: 'NJ', SJS: 'SJ', TBL: 'TB', VEG: 'VGK', LV: 'VGK', MON: 'MTL', UTAH: 'UTA', WAS: 'WSH' },
  nba: { GSW: 'GS', NYK: 'NY', NOP: 'NO', SAS: 'SA', UTA: 'UTAH', WAS: 'WSH', BRK: 'BKN', PHO: 'PHX', CHO: 'CHA' },
};
const ab = (sp, x) => { x = String(x || '').toUpperCase(); return (ALIAS[sp] || {})[x] || x; };
const NICK = {
  nfl: 'ARI Cardinals,ATL Falcons,BAL Ravens,BUF Bills,CAR Panthers,CHI Bears,CIN Bengals,CLE Browns,DAL Cowboys,DEN Broncos,DET Lions,GB Packers,HOU Texans,IND Colts,JAX Jaguars,KC Chiefs,LAC Chargers,LAR Rams,LV Raiders,MIA Dolphins,MIN Vikings,NE Patriots,NO Saints,NYG Giants,NYJ Jets,PHI Eagles,PIT Steelers,SEA Seahawks,SF 49ers,TB Buccaneers,TEN Titans,WSH Commanders',
  nba: 'ATL Hawks,BKN Nets,BOS Celtics,CHA Hornets,CHI Bulls,CLE Cavaliers,DAL Mavericks,DEN Nuggets,DET Pistons,GS Warriors,HOU Rockets,IND Pacers,LAC Clippers,LAL Lakers,MEM Grizzlies,MIA Heat,MIL Bucks,MIN Timberwolves,NO Pelicans,NY Knicks,OKC Thunder,ORL Magic,PHI 76ers,PHX Suns,POR Trail Blazers,SA Spurs,SAC Kings,TOR Raptors,UTAH Jazz,WSH Wizards',
  nhl: 'ANA Ducks,BOS Bruins,BUF Sabres,CAR Hurricanes,CBJ Blue Jackets,CGY Flames,CHI Blackhawks,COL Avalanche,DAL Stars,DET Red Wings,EDM Oilers,FLA Panthers,LA Kings,MIN Wild,MTL Canadiens,NJ Devils,NSH Predators,NYI Islanders,NYR Rangers,OTT Senators,PHI Flyers,PIT Penguins,SEA Kraken,SJ Sharks,STL Blues,TB Lightning,TOR Maple Leafs,UTA Mammoth,VAN Canucks,VGK Golden Knights,WPG Jets,WSH Capitals',
};
const NAMES = {};
for (const [sp, list] of Object.entries(NICK)) NAMES[sp] = Object.fromEntries(list.split(',').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; }));
const teamName = (sp, a) => (NAMES[sp] || {})[ab(sp, a)] || String(a || '');
const matchup = x => { const [a, h] = String(x.game || '').split('@'); return a && h ? `${teamName(x.sp, a)} at ${teamName(x.sp, h)}` : ''; };

/* a pick, the way a bettor says it — and the same thing in plain words */
/* v79 · Nov 26, Chris: "when it's a prop can we label what team they play for next to their names" — display only: the pick text
   itself stays as is (the live box score reads the name out of it) */
function propTeamTxt(l) { const t = l && l.team, pk = String((l && l.pick) || ''); if (!t || !pk) return null; const P = parseProp(pk), nm = (l.player && pk.startsWith(l.player) ? l.player : P && P.name) || '';
  if (!nm || !pk.startsWith(nm) || /^\s*\(/.test(pk.slice(nm.length))) return null; return `${nm} (${t})${pk.slice(nm.length)}`; }
function readPick(x) {
  { const pt = (x.prop || x.player || x.kind === 'prop') ? propTeamTxt(x) : null; if (pt) return { big: pt, plain: pt }; }
  const p = String(x.pick || '').trim(); let m;
  if ((m = p.match(/^(Over|Under)\s+([\d.]+)$/i))) {
    const over = /over/i.test(m[1]);
    return { big: `${over ? 'Over' : 'Under'} ${m[2]}`, plain: `${over ? 'More' : 'Fewer'} than ${m[2]} total ${UNIT[x.sp] || 'points'} in the game` };
  }
  if ((m = p.match(/^(\S+)\s+ML$/i))) return { big: `${teamName(x.sp, m[1])} ML`, plain: `${teamName(x.sp, m[1])} to win the game` };
  if ((m = p.match(/^(\S+)\s+([+-])(\d+(?:\.\d+)?)$/))) {
    const t = teamName(x.sp, m[1]), n = +m[3], half = n % 1 !== 0;
    const plain = m[2] === '+'
      ? (half ? `${t} to win, or lose by ${Math.floor(n)} or fewer` : `${t} to win, or lose by fewer than ${n}`)
      : (half ? `${t} to win by ${Math.ceil(n)} or more` : `${t} to win by more than ${n}`);
    return { big: `${t} ${m[2] === '+' ? '+' : '−'}${m[3]}`, plain };
  }
  return { big: p, plain: '' };
}

/* ── state ── */
const S = { feed: null, feedErr: false, slate: null, slateErr: false, live: {}, liveD: {}, tab: 'today', seen: {}, first: true,
  slateDay: 0, slateSp: 'all', rankSp: '', rankAll: false, openGame: '', guide: null, canPrompt: null,
  bf: Object.assign({ win: 'up', tier: 'all', bt: 'all', ch: 'all', view: 'time', cf: 0, say: 'all', lane: '', fc: 'all' }, store.get('bf') || {}) };
const TABS = ['today', 'slate', 'props', 'me', 'tix', 'sweat', 'gc', 'live', 'longshots', 'challenges', 'leagues', 'cast', 'bank', 'chat', 'lounge', 'receipts', 'join', 'admin', 'u', 'shop'];

/* ── data ── */
async function getJSON(url, wait = 9000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), wait);
  try {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store', signal: c.signal });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); }
}
const stateOf = x => (!x ? '' : x.hidden ? 'h' : x.push ? 'p' : x.hit === true ? 'w' : x.hit === false ? 'l' : 'o');
/* v82 audit · every 2 minutes the app pulled the whole card from both copies (the site and GitHub's raw file): ~340 KB a refresh, ~10 MB an
   hour on a phone left open on a game. Opening the app, coming back to it and an unlocking slip still read both (the freshest wins); the
   2-minute refresh takes turns, one copy each time. */
let feedTurn = 0;
async function loadFeed(force, one) {
  const urls = one && CFG.feeds.length > 1 ? [CFG.feeds[feedTurn++ % CFG.feeds.length]] : CFG.feeds;
  const got = (await Promise.all(urls.map(u => getJSON(u)))).filter(j => j && typeof j === 'object' && fin(j.generated));
  if (!got.length) { S.feedErr = !S.feed; if (S.tab === 'today' || S.tab === 'receipts') whenFree(render); return; }
  const F = got.sort((a, b) => b.generated - a.generated)[0];
  if (S.feed && S.feed.generated >= F.generated) { if (force) whenFree(render); if (!S.liveAt) liveTick(); return; }
  S.pub = F; S.feed = noHeavy(withCard(F)); S.feedErr = false; (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => store.set('feed', noHeavy(F)));
  whenFree(render); liveTick(); if (CARD.on && Date.now() - CARD.at > 60e3) cardLoad();
}
const cardRefeed = () => { if (!S.pub) return; S.feed = noHeavy(withCard(S.pub)); whenFree(render); };
const cardLoad = () => memberCard({ pass: acctPass(), me: AC.me, api: acctApi, refeed: cardRefeed });   /* v3.5.50 · the members' card (member.js) */
async function loadSlate() {
  const got = (await Promise.all(CFG.slates.map(u => getJSON(u)))).filter(j => j && j.v === 1 && Array.isArray(j.days));
  if (!got.length) { S.slateErr = !S.slate; if (S.tab === 'slate') whenFree(render); return; }
  const SL = got.sort((a, b) => b.ts - a.ts)[0];
  if (S.slate && S.slate.ts >= SL.ts) return;
  S.slate = SL; S.slateErr = false; store.set('slate', SL);
  if (S.tab === 'slate') { whenFree(render); slateLive(); }
}
/* live scores for open picks and the slate, straight from ESPN's public scoreboard */
async function scores(sps, ymd) {
  await Promise.all(sps.filter(sp => ESPN[sp]).map(async sp => {
    try {
      /* never a cached copy: no-store for the browser, and a marker that changes every 15 s so ESPN's edge can't hand back an old one either
         (iPhone kept showing the first scores it got) */
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 8000); /* one slow league never holds up the others */
      const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${ESPN[sp]}/scoreboard?dates=${ymd}&limit=300${sp === 'ncaaf' ? '&groups=80' : sp === 'ncaab' ? '&groups=50' : ''}&_=${Math.floor(Date.now() / 15e3)}`, { cache: 'no-store', signal: ac.signal }).finally(() => clearTimeout(to));
      if (!r.ok) return;
      for (const ev of (await r.json()).events || []) {
        const c = (ev.competitions || [])[0] || {}, cs = c.competitors || [];
        const A = cs.find(z => z.homeAway === 'away'), H = cs.find(z => z.homeAway === 'home'); if (!A || !H) continue;
        const st = (c.status || ev.status || {}).type || {};
        const num = z => +(z.score && z.score.value != null ? z.score.value : z.score);
        { const lk = `${sp}|${ab(sp, A.team && A.team.abbreviation)}@${ab(sp, H.team && H.team.abbreviation)}`, prev = S.live[lk];
        /* v45 · several days load at once (an old LongShot's legs): each day keeps its own copy, and the shared key only ever moves FORWARD in time —
           a finished game from an earlier day must never stand in for tonight's (POR@MIN graded at 0-2 in the 1st, Nov 17) */
        const row = { a: num(A), h: num(H), state: st.state === 'post' || st.completed ? 'post' : st.state === 'in' ? 'in' : 'pre', detail: st.shortDetail || st.detail || '', ymd, id: ev.id || c.id || null, period: +((c.status || ev.status || {}).period) || 0, clock: (c.status || ev.status || {}).clock != null ? +((c.status || ev.status || {}).clock) : null };
        S.liveD[lk + '#' + ymd] = row; if (!prev || !prev.ymd || prev.ymd <= ymd) S.live[lk] = row; }
      }
      S.liveAt = Date.now(); liveRepaint(); /* each league paints as soon as it lands */
    } catch { /* scores are a nicety */ }
  }));
  S.liveAt = Date.now();
}
const legYmd = x => { const s = x.start && Date.parse(x.start); const d = s ? deskDay(s) : x.day; return d ? String(d).slice(0, 10).replace(/-/g, '') : ''; };
/* a game that starts just after midnight Central (late West Coast, Hawaii) is often filed under the day before — that day counts too */
const ymdBack = d => { const t = Date.parse(d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6) + 'T12:00:00Z') - 864e5; return new Date(t).toISOString().slice(0, 10).replace(/-/g, ''); };
const liveAt = (x, k, d) => {
  if (d) { const D = S.liveD[k + '#' + d]; if (D) return D; const s0 = x.start && Date.parse(x.start), early = s0 && +new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: CFG.deskTz }).format(new Date(s0)) < 5;
    const p = early ? S.liveD[k + '#' + ymdBack(d)] : null; if (p) return p; const L = S.live[k]; return L && L.ymd && L.ymd !== d && !(early && L.ymd === ymdBack(d)) ? null : L || null; }
  return S.live[k] || null; };
/* v61 · Nov 23, Chris: "Why didn't these get graded?!" NEV ML and Over 142.5 sat at "Today 3:30 PM" all night: the card says NEV@SF,
   and ESPN re-filed that neutral-site game as SF@NEV, so its score never found the pick. The same game on the same day, filed the
   other way round, now answers — its scores turned back to the way the pick reads its game. */
const liveOf = x => { const [a, h] = String(x.game || x.k || '').replace(/^[a-z]+\|/, '').split('@'), A = ab(x.sp, a), H = ab(x.sp, h), d = legYmd(x);
  const r = liveAt(x, `${x.sp}|${A}@${H}`, d); if (r || !d || !A || !H || A === H) return r;
  const f = liveAt(x, `${x.sp}|${H}@${A}`, d); return f ? { ...f, a: f.h, h: f.a, flip: 1 } : null; };
/* a character's prop names its team, not its game: find the team's game on today's scoreboard */
function withGame(p) { if (!p || p.game || !p.team || !p.sp) return p; const t = ab(p.sp, p.team), td = deskDay().replace(/-/g, '');
  /* today's game only: yesterday's scoreboard can still be in memory, and a team that played then must not grade today's prop */
  const K = Object.keys(S.live).filter(k => { if (!k.startsWith(p.sp + '|')) return false; const [a, h] = k.slice(p.sp.length + 1).split('@'); return a === t || h === t; });
  /* the team's game on today's scoreboard first; otherwise one that hasn't finished (never yesterday's final) */
  const k = K.find(k => S.live[k].ymd === td) || K.find(k => S.live[k].state !== 'post');
  return k ? { ...p, game: k.slice(p.sp.length + 1) } : p; }
const castPicks = () => ((S.feed && S.feed.characters) || []).flatMap(c => (c.picks || []).filter(p => p && p.sp && !p.hidden && p.hit == null && !p.push));
/* v67 · Nov 24, 7:34 PM, Chris: "Trying to put a price on the box". Every score refresh repainted the whole tab (every 30 s during
   games, and again as each league's scores landed), the slip's stake box with it: the box being typed in was swapped for a fresh one
   mid-number, the keyboard dropped and the number went back. A repaint the page makes on its own now waits while a box on the page has
   the keyboard and runs the moment the box lets go. (Taps and tab changes still repaint at once.) */
const typing = () => { const a = document.activeElement; if (!a || a === document.body || a === document.documentElement) return false; const t = a.tagName;
  return t === 'TEXTAREA' || t === 'SELECT' || !!a.isContentEditable || (t === 'INPUT' && !/^(button|submit|reset|checkbox|radio|range|file|color|image)$/i.test(a.type || '')); };
/* v109–v120 · Dec 5–6, Chris (iPhone): the Today reads jumped. A redraw of its own (scores, feed, live box) waits out a finger, keeps
   folds open (card.js) and holds the read at the top of the screen still in the same frame (no smooth glide back). */
const mono = () => (self.performance && performance.now ? performance.now() : Date.now());
let TOUCH_AT = -1e9; const TOUCH_HOLD = 1500;
['touchstart', 'touchmove', 'pointerdown', 'wheel', 'scroll'].forEach(ev => addEventListener(ev, () => { TOUCH_AT = mono(); }, { passive: true, capture: true }));
const touching = () => mono() - TOUCH_AT < TOUCH_HOLD;
const PLACE = '[data-key], .pc-more[data-k], h1, h2, .memo, .li, .onrec';
function keepPlace(fn) {
  const tab = S.tab, v = document.getElementById('v-' + tab), y = window.scrollY || document.documentElement.scrollTop || 0;
  if (!v || v.hidden || y < 1) return fn();
  const L = v.querySelectorAll(PLACE), eye = innerHeight / 3; let at = -1, top = 0, key = '', ka = 'key';
  for (let i = 0; i < L.length; i++) { const e = L[i], r = e.getBoundingClientRect(); if (!r.height || r.bottom <= 0) continue;
    if (at >= 0 && !(L[at].contains(e) && r.top <= eye)) break; at = i; top = r.top; ka = e.dataset.key ? 'key' : 'k'; key = e.dataset[ka] || ''; }
  const out = fn(); if (at < 0 || S.tab !== tab) return out;
  let el = key ? [...v.querySelectorAll(`[data-${ka}]`)].find(e => e.dataset[ka] === key) : null;
  if (!el) { const L2 = v.querySelectorAll(PLACE); el = L2.length === L.length ? L2[at] : null; }
  if (el) { const d = el.getBoundingClientRect().top - top, h = document.documentElement.style; if (Math.abs(d) >= 1) { h.scrollBehavior = 'auto'; scrollBy(0, d); h.scrollBehavior = ''; } }
  return out;
}
const HELD = new Set(); let HELD_T = 0;
const heldLater = () => { clearTimeout(HELD_T); HELD_T = setTimeout(heldRun, TOUCH_HOLD); };
function heldRun() { if (!HELD.size || typing()) return; if (touching()) { heldLater(); return; } const F = [...HELD]; HELD.clear(); F.forEach(f => { try { keepPlace(f); } catch (e) { /* a repaint that failed waits for the next one */ } }); }
const whenFree = fn => { if (typing() || touching()) { HELD.add(fn); if (!typing()) heldLater(); return false; } HELD.delete(fn); keepPlace(fn); return true; };
document.addEventListener('focusout', () => setTimeout(heldRun, 160), true);
/* …and an iPhone zooms the whole page in when a box under 16px gets the keyboard (the stake box zoomed the Slate in). On iOS only, the
   page keeps its own scale while typing; pinching to zoom still works there, iOS ignores the cap for fingers. */
try { if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) { const m = document.querySelector('meta[name="viewport"]'); if (m && !/maximum-scale/.test(m.content)) m.content += ',maximum-scale=1'; } } catch (e) { /* no viewport tag: nothing to hold */ }
const repaintLive = () => { if (WIRE) WIRE.tick(); if (S.tab === 'live' && WIRE) viewLive(); else if (S.tab === 'today' || S.tab === 'longshots' || S.tab === 'props' || S.tab === 'slate' || S.tab === 'cast') render(); else if (S.tab === 'challenges') runsRepaint(); else if (S.tab === 'tix') tixRepaint(); else if (S.tab === 'sweat') viewSweat(); else if (S.tab === 'receipts') rcLive(); };
let rpT = 0; const liveRepaint = () => { clearTimeout(rpT); rpT = setTimeout(() => { whenFree(repaintLive); runDot(); }, 120); };
/* v62 · the run cards follow the scores on their own (the rest of the Challenges page — its search box, its filters — stays put) */
function runsRepaint() { const g = $('#v-challenges .rgrid'); if (!g) return; const f = document.activeElement, sel = f && f.closest && f.closest('.runcard') ? f.dataset.change && f.dataset.rid : null; if (sel) return; g.innerHTML = liveRuns().map(runCard).join(''); }
/* …and the Compete tab wears a live dot while a run's ticket is in play */
function runDot() { const t = document.querySelector('.tabs [data-go="challenges"]'); if (!t) return; const on = liveRuns().some(r => runBets(r).some(b => b.status === 'open' && ddTicketNow(b).live)); t.classList.toggle('live', on); }
async function liveTick() {
  const F = S.feed, T = F && F.today; if (!F) return;
  /* every leg the page shows live: Today's picks and parlay, the VIP Top 10 / Banker / character parlays, and the LongShots (whose legs can
     sit on another day — a ticket the book dated the next morning) */
  const V = F.vip || {}, td = String((T && T.d) || deskDay()), legsOf = a => (a || []).filter(x => x && !x.hidden && x.game && x.hit == null && !x.push);
  const items = [...legsOf(T && T.picks), ...legsOf((F.parlay || {}).legs), ...legsOf(V.top10), ...legsOf((V.banker || {}).legs), ...(V.parlays || []).flatMap(P => legsOf(P.legs)).map(x => x),
    ...((F.founder || {}).tix || []).flatMap(t => (t.legs || []).filter(l => l.sp && l.game && l.st !== 'hit' && l.st !== 'miss' && l.st !== 'push').map(l => ({ sp: l.sp, game: l.game, pick: l.pick, day: l.day || t.date })))];
  /* v127 · Dec 12 audit: the Cast tab's Slip, Draft Night, co-sign, Top 5 and SGP legs ask for their boards too */
  const cast = [...castPicks(), ...[...((F.surgical || {}).legs || []), ...((F.draft || {}).picks || []), ...(F.characters || []).flatMap(c => [...(c.cosign || []), ...(c.top5 || []), ...(c.top5p || []), ...((c.sgp && !c.sgp.hidden && c.sgp.legs) || []).map(l => ({ sp: c.sgp.sp, game: c.sgp.game, ...l }))])].filter(p => p && p.sp && !p.hidden && p.hit == null && !p.push)]; items.push(...cast.map(p => ({ sp: p.sp, game: p.game, pick: p.pick, day: td })));
  { const PB = propsAll(); PB.forEach(x => { const L2 = propLeg(x); if (L2.game) items.push({ ...L2, day: x.start ? deskDay(Date.parse(x.start)) : td }); });
    (V.props || []).forEach(c => { const L2 = vipPropLeg(c); if (L2.game) items.push({ ...L2, day: td }); });
    const B = F.board; if (B && B.games) B.games.forEach(g => { if (g.picks && g.picks.length) items.push({ sp: g.sp, game: g.game, day: g.day || td }); }); }
  /* v62 · finals for what already settled too (every settled leg shows its final, margin and total), and every D$ ticket's legs — the
     challenge runs' among them — so a run follows live like a ticket. A game already final on this phone isn't asked for again. */
  const fresh = x => { const r = liveOf(x); return !(r && r.state === 'post'); };
  const extra = [...((T && T.picks) || []).filter(x => x && !x.hidden && x.game && (x.hit != null || x.push)).map(x => ({ sp: x.sp, game: x.game, start: x.start, day: x.start ? deskDay(Date.parse(x.start)) : td })),
    ...((F.founder || {}).tix || []).flatMap(t => (t.legs || []).filter(l => l.sp && l.game && (l.st === 'hit' || l.st === 'miss' || l.st === 'push')).map(l => ({ sp: l.sp, game: l.game, start: l.start, day: l.day || t.date }))),
    ...((AC.me && AC.me.tickets) || []).flatMap(t => (t.legs || []).filter(l => !l.res && l.sp && l.game && l.src !== 'prop').map(l => ({ sp: l.sp, game: l.game, start: l.start || '', day: tkLegDay(l, t) }))).filter(x => x.day && x.day <= deskDay()),
    ...((AC.me && AC.me.bets) || []).filter(b => b.status === 'open' || (b.done || b.ts) > Date.now() - 36 * 36e5).flatMap(b => (b.legs || []).filter(l => l.sp && l.game && l.t && l.t < Date.now() + 15 * 60e3).map(l => ({ sp: l.sp, game: l.game, start: new Date(l.t).toISOString(), day: deskDay(l.t) })))].filter(fresh);
  const by = new Map(); [...items, ...extra].forEach(x => { const d = String(x.day || td).slice(0, 10).replace(/-/g, ''); const k = d; const set = by.get(k) || new Set(); set.add(x.sp); by.set(k, set); });
  if (!by.size) return;
  await Promise.all([...by].map(([d, sps]) => scores([...sps], d)));
  try { await tkAutoSave(); } catch (e) { }
  liveRepaint();
  await boxes([...items, ...cast.map(withGame)]); /* player props: their box scores, now that the scoreboard has each game's id (the cast's props find their game by team) */
  if (S.tab === 'today' || S.tab === 'longshots' || S.tab === 'props' || S.tab === 'slate' || S.tab === 'cast') whenFree(render);
}
async function slateLive() {
  const SL = S.slate, D = SL && SL.days[S.slateDay]; if (!D || D.d !== deskDay()) return;
  const now = Date.now(), sps = [...new Set(D.games.filter(g => g.t <= now + 5 * 60e3).map(g => g.sp))]; if (!sps.length) return;
  await scores(sps, D.d.replace(/-/g, ''));
  if (S.tab === 'slate') whenFree(render);
}
/* the page grades a finished game itself, so a result never waits on the next publish */
/* once this phone has graded a pick, it stays graded (the feed's own grade always wins). Without this, a grade made from a live
   scoreboard could vanish after a reload, when that game's scoreboard isn't fetched again. */
S.gm = store.get('gmem') || {}; { const cut = Date.now() - 4 * 864e5; for (const k in S.gm) if (S.gm[k].t < cut) delete S.gm[k]; }
const gmKey = x => [x.sp, x.game || x.team || '', x.pick, String(x.start || x.day || deskDay()).slice(0, 10)].join('|');
function liveGrade(x) { if (!x || x.hidden || x.hit != null || x.push) return x; const g = liveGrade0(x);
  if (g.hit != null || g.push) { const k = gmKey(x); if (!S.gm[k] || S.gm[k].hit !== g.hit || !!S.gm[k].push !== !!g.push) { S.gm[k] = { hit: g.hit == null ? null : g.hit, push: !!g.push, t: Date.now() }; store.set('gmem', S.gm); } return g; }
  const k = gmKey(x), m = S.gm[k]; if (!m) return g;
  /* a remembered grade can't stand while its own game is still pre-game or mid-game — only an over already past its line is decided early */
  const L = !parseProp(x.pick) && liveOf(x);
  if (L && L.state !== 'post' && !(m.hit === true && /^Over\s/i.test(String(x.pick || '').trim())) && !(m.hit === false && /^Under\s/i.test(String(x.pick || '').trim()))) { delete S.gm[k]; store.set('gmem', S.gm); return g; }
  return { ...x, hit: m.push ? null : m.hit, push: m.push }; }
function liveGrade0(x) {
  if (parseProp(x.pick)) { const P = propNow(x); return P && P.st !== 'live' ? { ...x, hit: P.st === 'hit' } : x; }
  const L = liveOf(x); if (!L || !fin(L.a) || !fin(L.h)) return x;
  /* an over that's already past its line has won (an under past it has lost) the moment the score gets there — no waiting for the final */
  if (L.state === 'in') { const m0 = String(x.pick || '').trim().match(/^(Over|Under)\s+([\d.]+)$/i); return m0 && L.a + L.h > +m0[2] ? { ...x, hit: /over/i.test(m0[1]) } : x; }
  if (L.state !== 'post') return x;
  const [ga, gh] = String(x.game).split('@'), A = L.a, H = L.h, p = String(x.pick || '').trim(); let m;
  if ((m = p.match(/^(Over|Under)\s+([\d.]+)$/i))) { const t = A + H, ln = +m[2]; return t === ln ? { ...x, push: true } : { ...x, hit: /over/i.test(m[1]) ? t > ln : t < ln }; }
  if ((m = p.match(/^(\S+)\s+ML$/i))) { if (A === H) return { ...x, push: true }; const home = ab(x.sp, m[1]) === ab(x.sp, gh); return { ...x, hit: home ? H > A : A > H }; }
  if ((m = p.match(/^(\S+)\s+([+-]\d+(?:\.\d+)?)$/))) { const home = ab(x.sp, m[1]) === ab(x.sp, gh), mar = (home ? H - A : A - H) + +m[2]; return mar === 0 ? { ...x, push: true } : { ...x, hit: mar > 0 }; }
  return x;
}
function tally(picks) {
  let w = 0, l = 0, p = 0, u = 0;
  for (const x of picks) { if (x.push) p++;   /* v131 · Dec 15, Chris: "Count fills on the record" (a fill counts like any main pick) */
    else if (x.hit === true) { w++; u += unitsWon(x.price); } else if (x.hit === false) { l++; u -= 1; } }
  return { w, l, p, u, n: w + l + p };
}

/* ── pieces ── */
/* v97 · Pick Card 2.0 lives in card.js (pick first, the 70% ring, the consensus rail, one lead read); it gets the app's helpers here */
const CARD_API = { S, feed: () => S.feed, LEAGUE, esc, fin, ms, clock, left, whenLabel, liveGrade, liveOf, readPick, stateOf, teamName, matchup, qBit, odds, unitsWon, signed,
  td: (t, x) => tidy(t, x, a => nickOf(x.sp, x.game, a)), big: (sp, g, p) => bigOf(sp, g, p), voice: (c, i, x) => voiceOf(vOfName(c.who), { sp: x.sp, ...c, game: c.game || x.game || '' }, i) };
cardApi(CARD_API);
/* v107 · the card-first front door (welcome strip, How it works, the install pill) lives in door.js */
doorApi({ S, store, standalone: () => isStandalone(), openGuide, go, today: () => viewToday() });
/* v98 · Studio Mode (teleprompter + 9:16 overlay for reels) loads only when it's opened: ?studio=1 or the owner's button on Today */
/* v100 · Nov 30, Chris: "I want the studio feature solely used by me the dev/founder/admin not the subscribers". Studio opens only for the
   owner's account: ?studio=1 waits for the account to answer and does nothing for anyone else. */
let STM = null, STUDIO_WAIT = false; const stripStudio = () => { try { const u = new URL(location.href); if (u.searchParams.has('studio')) { u.searchParams.delete('studio'); history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash); } } catch (e) { } };
const studioOpen = () => !isOwner() ? (stripStudio(), Promise.resolve()) : (STM || (STM = import('./studio.js?v=4').catch(e => { STM = null; throw e; }))).then(m => m.open({ ...CARD_API, deskDay }), () => toast('Studio needs a connection: try again in a moment'));
const slipHtml = pickCard;
function remember(pairs) { for (const [k, x] of pairs) S.seen[k] = stateOf(liveGrade(x)); }

/* ── Today ── */
function viewToday() {
  const el = $('#v-today'), F = S.feed;
  if (!F) {
    el.innerHTML = S.feedErr
      ? `<h1 class="title">Can’t reach the desk</h1><p class="lede">The card didn’t load. Check your connection and try again.</p><div class="row" style="margin-top:18px"><button class="btn foil" data-act="retry">Try again</button></div>`
      : `<h1 class="title">Today’s card</h1><div class="slips"><div class="shimmer"></div></div>`;
    return;
  }
  const T0 = F.today, today = deskDay(), T = T0 && T0.d === today ? T0 : null, R = liveRec(F);
  const picks = (T && T.picks) || [], graded = picks.map(liveGrade), sub = joinUrl(F);
  const anyHidden = picks.some(x => x.hidden), done = picks.length && graded.every(x => !x.hidden && (x.hit != null || x.push));
  let title, lede;
  if (T && picks.length) {
    title = `${weekday(T.d)}’s ${picks.length === 1 ? 'best play' : 'Best ' + picks.length}`;
    if (done) { const t = tally(graded); lede = `Final. The card went <b>${t.w}–${t.l}${t.p ? '–' + t.p : ''}</b> for <b>${signed(t.u)} units</b>.`; }
    else lede = F.beta ? `Locked at <b>${esc(clock(T.lockedAt))}</b>. Open to everyone during the beta, and graded at the final.` : `Locked at <b>${esc(clock(T.lockedAt))}</b>. Each pick opens 30 minutes before its game and is graded at the final.`;
  } else if (T) { title = `${weekday(T.d)}: no play`; lede = 'Nothing cleared the bar today. The desk doesn’t force picks.'; }
  else { title = 'Today’s card isn’t locked yet'; lede = 'The desk locks the card before the first game. Some days the answer is pass.'; }

  const n = (R.w || 0) + (R.l || 0);
  const onrec = n ? `<p class="onrec"><span>On the record: <b>${R.w}–${R.l}${R.pu ? '–' + R.pu : ''}</b>, <b>${signed(+R.u || 0, 1)} units</b>${R.first ? ' since ' + esc(monthDay(R.first)) : ''}</span><button type="button" data-go="receipts">Every result</button>${recWhy(R)}</p>` : '<p class="onrec"></p>';
  const vipLine = anyHidden && T ? `VIP has had it since ${esc(clock(T.lockedAt))}.` : '';
  const keys = picks.map((x, i) => `${T.d}|${i}`);
  const slips = picks.length ? `<div class="slips${S.first ? ' deal' : ''}${picks.length < 3 ? ' few' : ''}">${picks.map((x, i) => slipHtml(x, i, keys[i], { vip: vipLine, cta: F.beta === false })).join('')}</div>` : '';

  /* props and the Banker's parlay ride along when the desk publishes them */
  const props = (T && T.props) || [];
  const propsHtml = props.length ? `<h2 class="h2">Best ${props.length} props</h2><div class="slips${props.length < 3 ? ' few' : ''}">${props.map((x, i) => slipHtml({ ...x, game: '' }, i, `${T.d}|p${i}`, { mini: true, noRead: true, label: x.label || `${x.player || ''} ${x.side || 'over'} ${x.thr} ${x.stat || ''}`, plain: x.actual != null ? `Finished with ${x.actual}` : '', sub: [x.team, x.cx].filter(Boolean).join(' · '), vip: vipLine })).join('')}</div>` : '';
  const P = F.vip && F.vip.banker ? null : F.parlay;
  const parlayHtml = P && (P.legs || []).length ? `<h2 class="h2">The Banker’s parlay</h2><div class="slips few"><article class="slip nostub"><div class="slip-head"><span>${P.legs.length} legs</span><span>${esc(P.price || '')}</span></div><div class="slip-main">${tkSum(P.legs, P.p)}
      ${P.legs.map((l0, i) => { if (l0.hidden) { const u = l0.unlockAt; return `<div class="li"><span class="mk">•</span><span class="pk">Sealed leg<small>${esc(LEAGUE[l0.sp] || '')}</small></span><span class="u"${u ? ` data-until="${u}"` : ''}>${u ? esc(left(u - Date.now())) : ''}</span></div>`; }
        const l = liveGrade(l0), c = stateOf(l), N = legNow(l0); return `<div class="li"><span class="mk ${c}">${c === 'w' ? '✓' : c === 'l' ? '✗' : c === 'p' ? '=' : N.live ? '●' : '•'}</span><span class="pk">${esc(readPick(l).big)} ${esc(odds(l.price))}<small>${esc(matchup(l))}</small>${N.lv && N.lv.state !== 'pre' ? `<small class="lv">${scoreBit(l, N.lv)}${N.live ? ' · ' + qBit(l, true) : ''}</small>` : ''}</span><span class="u">${pct(l.p)}%</span></div>`; }).join('')}
      ${P.result === true ? '<div class="stamp">Cashed</div>' : P.result === false ? '<div class="stamp loss">Lost</div>' : ''}</div></article></div>` : '';

  const ups = (F.updates || []).slice(0, 5);
  const upsHtml = ups.length ? `<h2 class="h2">From the desk</h2>${ups.map(u => `<div class="memo"><time>${esc(new Date(u.ts).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }))}</time>${esc(u.text)}</div>`).join('')}` : '';

  /* before the morning lock: the last graded card stays on the felt */
  let last = '';
  if (!T) {
    const H = T0 && T0.d < today && (T0.picks || []).length ? { d: T0.d, picks: T0.picks } : (F.history || [])[0];
    if (H && (H.picks || []).length) {
      const t = tally(H.picks.map(liveGrade));
      last = `<h2 class="h2">Last card: ${esc(shortDay(H.d))}</h2><p class="note">${t.n ? `Went ${t.w}–${t.l}${t.p ? '–' + t.p : ''} for ${signed(t.u)} units.` : ''}</p>
        <div class="slips${S.first ? ' deal' : ''}${H.picks.length < 3 ? ' few' : ''}">${H.picks.map((x, i) => slipHtml(x, i, `${H.d}|${i}`, {})).join('')}</div>`;
      remember(H.picks.map((x, i) => [`${H.d}|${i}`, x]));
    }
  }
  const price = '$50/mo';
  const vip = F.beta ? `<div class="vipstrip beta"><div><h3>Open beta: the whole card is free</h3>
      <p>Every pick, every character’s breakdown, the Top 10, the Banker and every parlay, free while the desk is in beta.</p></div>
      <div class="row"><button type="button" class="btn foil" data-go="cast">Meet the characters</button><button type="button" class="btn line" data-go="join">See the plans</button></div></div>` : F.member && F.member.all ? '' : sub && F.beta === false ? `<div class="vipstrip"><div><h3>${anyHidden ? 'VIP already has all ' + (picks.length === 3 ? 'three' : 'of them') : 'Get the card the minute it locks'}</h3>
      <p>Members get the Best 3 at lock time, the Top 10 plays and every character’s parlay, right here in the app.</p></div>
      <div class="row"><a class="btn foil" href="${esc(sub)}" target="_blank" rel="noopener">Join VIP${price ? ', ' + esc(price) : ''}</a><button type="button" class="btn line" data-go="join">What you get</button></div></div>` : '';

  el.innerHTML = `<div id="wtick">${WIRE ? WIRE.ticker() : ''}</div>${introHtml()}${isOwner() ? '<div class="row stdoor" style="justify-content:flex-end;margin:4px 0 -6px"><button type="button" class="btn line sm" data-act="studio" aria-label="Open Studio Mode: teleprompter and reel overlay">🎬 Studio</button></div>' : ''}${ownerNote(F, AC.me)}<h1 class="title">${esc(title)}</h1><p class="lede">${lede}</p>${onrec}${slips}${cotdHtml(F, CAPI())}${acctPass() && boardOf() ? qpDoor() : ''}${favTodayHtml()}<div id="wbox">${WIRE ? WIRE.box() : ''}</div>${founderHtml()}${strongHtml()}${last}${propsHtml}${parlayHtml}${T ? vipHtml(F) : ''}${upsHtml}
    <div id="seal"></div>${vip}
    ${T && picks.length ? `<div class="row" style="margin-top:22px"><button type="button" class="btn line" data-act="share">Share today’s card</button></div>` : ''}${footHtml()}`;
  if (T) { remember(picks.map((x, i) => [keys[i], x])); remember(props.map((x, i) => [`${T.d}|p${i}`, x])); seal(T); }
  S.first = false;
}
/* ── Founder LongShot Parlays: the founder's own tickets, live, to tail ── */
const decAm = d => !d || d <= 1 ? '' : d >= 2 ? '+' + Math.round((d - 1) * 100).toLocaleString('en-US') : '−' + Math.round(100 / (d - 1));
const FST = { hit: ['✓', 'hit'], miss: ['✗', 'miss'], push: ['↺', 'push'], live: ['●', 'live'], open: ['·', 'open'] };
const nmShort = pk => (parseProp(pk) || {}).name || '';
const legText = l => l.prop || l.player || !l.game ? (propTeamTxt(l) || l.pick) : (readPick({ sp: l.sp, game: l.game, pick: l.pick }).big || l.pick);
function founderLeg(l) {
  const [ic, cls] = FST[l.st] || FST.open, bar = l.prog && l.st !== 'open' ? Math.max(0, Math.min(100, l.prog.d === 'under' ? (l.prog.v <= l.prog.t ? 100 : 0) : (l.prog.v / l.prog.t) * 100)) : null;
  return `<li class="fl ${cls}"><span class="fl-ic">${ic}</span><span class="fl-pk">${esc(legText(l))}${l.price != null ? ` <small>${esc(odds(l.price))}</small>` : ''}
    <small class="fl-g">${esc([l.game ? matchup(l) : '', l.st === 'open' && l.start ? whenLabel(l.start) : ''].filter(Boolean).join(' · '))}</small>
    ${(() => { const lv = l.game ? liveOf(l) : null; const on = lv && lv.state === 'in' && (l.st === 'live' || l.st === 'open'), done = lv && lv.state === 'post' && !l.prop && !l.ph;
      /* one score line: while ESPN's live score is on the leg, the grade line from the last publish (a step behind) stays off — props keep theirs (the stat + bar).
         v62 · once the game is final, every game leg shows the final, the margin and the total — hit, miss or push */
      if (done) return `<small class="fl-d">${scoreBit(l, lv)}</small>`;
      /* v111 · decided mid-game: live score, not the old publish */
      const set = l.st === 'hit' || l.st === 'miss' || l.st === 'push';
      if (set && lv && lv.state === 'in' && !l.prop && !l.ph && lv.a >= 0) return `<small class="fl-d">${scoreBit(l, lv)}${/^\s*(over|under)\s/i.test(l.pick) ? ` · total ${+lv.a + +lv.h}` : ''}</small>`;
      const stale = set && /\(live\)|so far/i.test(l.detail);
      const dt = l.detail && !stale && !(on && (!l.prop || l.ph)) && !(l.ph && l.ph.st !== 'live') ? `<small class="fl-d">${esc(l.detail)}</small>` : '';
      const qb = on && (!l.prop || l.ph) ? qBit(l, true) : '', fin = l.ph && l.ph.st !== 'live' ? `<small class="fl-d">${esc(nmShort(l.pick))} ${l.ph.v} · ${(liveOf(l) || {}).state === 'post' ? 'final' : l.ph.st === 'hit' ? 'cleared it' : 'went over'}</small>` : '';
      return (on ? `<small class="lv">${scoreBit(l, lv)}${qb ? ' · ' + qb : ''}</small>` : '') + (fin || dt); })()}${bar != null ? `<span class="fl-bar"><i style="width:${bar.toFixed(0)}%"></i></span>` : gl(l, liveOf, ab, 1)}</span></li>`;
}
function founderSum(t) { const L = t.legs || []; if (L.length < 2) return ''; const lv = l => { const x = l.game ? liveOf(l) : null; return l.st === 'live' || (l.st === 'open' && x && x.state === 'in'); };
  const live = L.filter(lv).length, togo = L.filter(l => l.st === 'open' && !lv(l)).length, lost = t.res === 'lost', started = L.some(l => l.st !== 'open') || live;
  const nx = L.filter(l => l.st === 'open' && !lv(l) && l.start && Date.parse(l.start) > Date.now()).map(l => Date.parse(l.start)).sort((a, b) => a - b)[0];
  const p0 = t.p0, anyLv = L.some(l => { const x = l.game ? liveOf(l) : null; return x && x.state === 'in'; });
  /* the phone's own number while games are live (moves with every score refresh); the desk's when nothing's live to read */
  const now = lost ? 0 : anyLv ? L.reduce((a, l) => a * (l.st === 'hit' || l.st === 'push' ? 1 : l.st === 'miss' ? 0 : (liveQ(l) ?? 1)), 1) : t.now;
  const hm = hitMiss(L.map(l => (l.st === 'hit' ? 'w' : l.st === 'miss' ? 'l' : l.st === 'push' ? 'p' : 'o')));
  return `<div class="tk-sum">${p0 != null ? `<b>${fmtP(p0)}</b> · 1 in ${p1in(p0)} · ` : ''}${L.length} legs${hm ? ' · ' + hm : ''}${live ? ` · <span class="lv-on">● ${live} live</span>` : ''}${togo ? ` · ${togo} to go` : ''}${nx ? ` · next ${esc(clock(new Date(nx).toISOString()))}` : ''}</div>
    ${started && p0 != null && now != null ? `<div class="tk-live ${lost ? 'dn' : now >= p0 ? 'up' : ''}">📡 ${live ? 'Live' : 'Now'} cash chance ${lost ? '0% · busted' : `${fmtP(now)} · 1 in ${p1in(now)} <small>(was 1 in ${p1in(p0)} pre-game)</small>`}</div>` : ''}${live && S.liveAt ? `<div class="tk-upd">Scores updated ${esc(new Date(S.liveAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }))}</div>` : ''}`; }
/* v83 · Chris, Nov 27: "I'd rather it not show the record … just how many times it's hit". The LongShots page shows the founder's hits only:
   how many have cashed since his first (the machine counts them from his frozen ledger). No losses, and no line at all before the first hit.
   An older feed still carrying the 30-day cashed/lost pair shows its cashed count the same way, never the losses. */
const lsHits = R => { const n = R && fin(+R.hits) ? +R.hits : R && fin(+R.cashed) ? +R.cashed : 0; return n > 0 ? Math.round(n) : 0; };
/* v76 · the founder's LongShot tickets, one card each (the LongShots tab, Today, and his own profile and My tickets) */
/* v87 · after the beta a members-only room says so, and how to get in, instead of an empty page that reads like it's broken */
function vipGate(title, body, alt) {
  const sub = joinUrl(S.feed);
  return `<div class="vipstrip vipgate"><div><h3>${esc(title)}</h3><p>${esc(body)}</p></div>
    <div class="row">${sub ? `<a class="btn foil" href="${esc(sub)}" target="_blank" rel="noopener">Join VIP</a>` : ''}<button type="button" class="btn line" data-go="join">What you get</button>${alt === 'today' ? '<button type="button" class="btn line" data-go="today">Today’s card</button>' : ''}</div></div>`;
}
/* v87 · the machine decides what goes public (after the beta it stops publishing VIP blocks); the app shows whatever the feed carries */
const founderTix = () => { const F = S.feed && S.feed.founder; return F && Array.isArray(F.tix) ? F.tix : []; };
function founderCard(t0) { const t = effTicket(t0); const n = t.legs.length, done = t.legs.filter(l => l.st === 'hit' || l.st === 'miss' || l.st === 'push').length;
  const chip = t.res === 'cashed' ? '<span class="fchip win">Cashed</span>' : t.res === 'lost' ? '<span class="fchip loss">Lost</span>' : t.res === 'live' ? `<span class="fchip live">● Live · ${t.hit} of ${n} hit</span>` : '<span class="fchip">Pending</span>';
  return `<article class="slip founder nostub ${t.res}"><div class="slip-head"><span>${esc(t.name || 'LongShot')} · ${n} legs</span>${chip}</div><div class="slip-main">
    <div class="f-odds">${t.dec ? `<b>${esc(decAm(t.dec))}</b><span>$10 pays <b>$${(10 * t.dec).toLocaleString('en-US', { maximumFractionDigits: 0 })}</b></span>` : ''}<span class="f-prog">${done} of ${n} settled</span></div>
    ${founderSum(t)}${n > 4 ? `<details class="fl-fold" data-fold="${esc(t.id)}"${FOLD.has(String(t.id)) ? ' open' : ''}><summary>${legStrip(t.legs)}<span class="fl-more">All ${n} legs</span></summary><ol class="fl-list">${t.legs.map(founderLeg).join('')}</ol></details>` : `<ol class="fl-list">${t.legs.map(founderLeg).join('')}</ol>`}
    ${t.res === 'open' || t.res === 'live' ? `<div class="row"><button type="button" class="btn foil" data-act="tail" data-id="${esc(t.id)}">📋 Tail this</button></div>` : ''}</div></article>`; }
function founderHtml(page) {
  const F = S.feed && S.feed.founder; if (!F || !Array.isArray(F.tix) || !F.tix.length) return '';
  const R = F.rec || {}, card = founderCard;
  if (!page) return `<section class="vsec" id="founder"><div class="vh"><h2 class="h2">Founder LongShot Parlays</h2>${vipBadge()}</div><p class="note">The founder’s live tickets are on the <button type="button" class="link" data-go="longshots">LongShots tab</button>.</p><div class="fgrid">${F.tix.filter(t => t.res === 'live' || t.res === 'open').slice(0, 1).map(card).join('')}</div></section>`;
  return `<section class="vsec" id="founders"><div class="vh">${vipBadge()}${lsHits(R) ? `<span class="f-rec">🎯 <b>${lsHits(R)}</b> LongShot${lsHits(R) === 1 ? '' : 's'} cashed</span>` : ''}</div>
    <div class="fgrid">${F.tix.map(card).join('')}</div></section>`;
}
/* ── Desk Dollars (v3.0.22). D$1,000 on sign-up, play money only. Open a game on the Slate → tap a line → it lands on your
   D$ slip; place it and the server prices it from the slate and grades it from the finals. Bought D$ shows in its own color;
   the leaderboard ranks earned D$. */
S.dd = store.get('ddslip') || []; S.ddMode = store.get('ddmode') || 'parlay'; S.ddFrom = store.get('ddfrom') || '';
/* same pricing as the server: parlay multiplies; SGP folds a team's ML + own spread and pays 80% of each game's profit; cap 10,000x */
function ddTicketDec(legs, mode) { const G = new Map(); legs.forEach(l => { const a = G.get(l.k) || []; a.push(l); G.set(l.k, a); }); let dec = 1;
  for (const L of G.values()) { if (mode !== 'sgp' || L.length < 2) { dec *= L.reduce((x, l) => x * ddDec(l.price), 1); continue; } let eff = L.slice(); const ml = eff.find(l => l.mk === 'ml'), sp = eff.find(l => l.mk === 'spread');
    if (ml && sp && ml.side === sp.side) eff = eff.filter(l => l !== (sp.line < 0 ? ml : sp)); const prod = eff.reduce((x, l) => x * ddDec(l.price), 1); dec *= eff.length > 1 ? 1 + (prod - 1) * 0.8 : prod; } return dec; }
const slateGameOf = k => { for (const d of ((S.slate && S.slate.days) || [])) for (const g of (d.games || [])) if (g.k === k) return g; return null; };
const DDJ = -110, ddDec = p => (p > 0 ? 1 + p / 100 : 1 + 100 / -p), dd$ = n => { const v = Math.round(n * 100) / 100; return 'D$' + v.toLocaleString('en-US', v % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }); };   /* v59 · cents always in pairs: D$931.90, not D$931.9 */
function ddLegOf(g, mk, side) { const ln = g.ln || {}; if (mk === 'ml') { const p = side === 'away' ? ln.mlA : ln.mlH; return fin(p) ? { price: p, pick: `${side === 'away' ? g.a.ab : g.h.ab} ML` } : null; }
  if (mk === 'spread') { if (!fin(ln.line) || !ln.fav) return null; const team = side === 'away' ? g.a.ab : g.h.ab; const line = team === ln.fav ? -Math.abs(ln.line) : Math.abs(ln.line); return { price: fin(side === 'home' ? ln.spH : ln.spA) ? (side === 'home' ? ln.spH : ln.spA) : DDJ, line, pick: `${team} ${line > 0 ? '+' : ''}${line}` }; }
  if (mk === 'total') return fin(ln.tot) ? { price: fin(side === 'over' ? ln.ov : ln.un) ? (side === 'over' ? ln.ov : ln.un) : DDJ, pick: `${side === 'over' ? 'Over' : 'Under'} ${ln.tot}` } : null; return null; }
function ddGrid(g) { if (!(g.t > Date.now() + 60e3) || !g.ln) return ''; const on = (mk, sd) => S.dd.some(l => l.k === g.k && l.mk === mk && l.side === sd);
  const btn = (mk, sd) => { const L = ddLegOf(g, mk, sd); return L ? `<button type="button" class="ddb${on(mk, sd) ? ' on' : ''}" data-act="ddpick" data-k="${esc(g.k)}" data-mk="${mk}" data-side="${sd}"><b>${esc(L.pick)}</b><small>${esc(odds(L.price))}</small></button>` : '<span></span>'; };
  /* v82 audit · a market the book hasn't posted (college games often have a spread and no moneyline) left a header over two blank cells:
     only the markets with a price get a column */
  const M = [['ml', 'Moneyline', 'away', 'home'], ['spread', 'Spread', 'away', 'home'], ['total', 'Total', 'over', 'under']].filter(m => ddLegOf(g, m[0], m[2]) || ddLegOf(g, m[0], m[3])); if (!M.length) return '';
  return `<div class="ddgrid"${M.length < 3 ? ` style="grid-template-columns:repeat(${M.length},minmax(0,1fr))"` : ''}>${M.map(m => `<span class="ddh">${m[1]}</span>`).join('')}${M.map(m => btn(m[0], m[2])).join('')}${M.map(m => btn(m[0], m[3])).join('')}</div>`; }
/* v71 · Nov 25, 2:02 PM, Chris: "all open games … with the odds already ready to pick before you click the game". Every game that hasn't
   started carries its D$ prices on its row; the open card keeps them with the rules, and the sheet says the rules once up top. */
const DD_RULE = 'Per game: moneyline or spread, plus the total. An SGP needs both picks in every game. No ticket pays over 10,000x.';
function ddBtns(g) { const G = ddGrid(g); return G ? `<div class="g-sec"><h4>Play it with Desk Dollars</h4><p class="g-note">${g.sp === 'nhl' ? DD_RULE.replace('total. ', 'total. Hockey parlays: moneyline + total, or the puck line alone (puck line + total takes an SGP). ') : DD_RULE}</p>${G}</div>` : ''; }
const ddRow = g => { const G = ddGrid(g); return G ? `<div class="g-dd">${G}</div>` : ''; };
function ddSlipBar() { if (!S.dd.length) return ''; const sgp = S.ddMode === 'sgp', dec = ddTicketDec(S.dd, S.ddMode), st = +(store.get('ddstake') || 25); const W = AC.me && AC.me.wallet;
  const per = {}; S.dd.forEach(l => { per[l.k] = (per[l.k] || 0) + 1; }); const thin = sgp && Object.values(per).some(n => n < 2), over = dec > 10000;
  const nhlPair = !sgp && S.dd.some(l => l.sp === 'nhl' && l.mk === 'spread' && per[l.k] > 1);
  const warn = over ? `Pays ${Math.round(dec).toLocaleString('en-US')}x: the most any ticket can pay is 10,000x the stake. Drop a leg.` : thin ? 'An SGP needs two picks in every game on it: its side and its total.' : nhlPair ? 'Hockey parlay: puck line + total takes an SGP. Switch to SGP or drop one.' : '';
  return `<div class="pslipbar ddslip"><div><div class="ddmode">${['parlay', 'sgp'].map(m => `<button type="button" class="${S.ddMode === m ? 'on' : ''}" data-act="ddmode" data-v="${m}">${m === 'sgp' ? 'SGP' : 'Parlay'}</button>`).join('')}</div>
    <b>${S.dd.length} leg${S.dd.length > 1 ? 's' : ''} · ${esc(decAm(dec))}</b><small>${S.dd.map(l => esc(l.pick)).join(' · ')}</small>
    ${liveRuns().length || liveLgs().length ? `<small class="ddfrom">From <select id="ddFrom" data-change="ddfrom" aria-label="Bet from"><option value="">Wallet · ${dd$(W ? W.bal : 0)}</option>${liveRuns().map(r => `<option value="run:${esc(r.rid)}"${fromKey() === 'run:' + r.rid ? ' selected' : ''}>🎯 ${esc(CHN(r.cid))} · ${dd$(r.bal)}</option>`).join('')}${liveLgs().map(g => `<option value="lg:${esc(g.lid)}"${fromKey() === 'lg:' + g.lid ? ' selected' : ''}>🏆 ${esc(g.name)} · ${dd$(g.bal)}</option>`).join('')}</select></small>` : ''}
    ${warn ? `<small class="ddwarn">${esc(warn)}</small>` : `<small>${W && !fromKey() ? `You have ${dd$(W.bal)}. ` : ''}Stake <input id="ddStake" inputmode="decimal" value="${st}" aria-label="Stake in Desk Dollars"> pays <span id="ddPays">${dd$(st * dec)}</span></small>`}</div>
    <button type="button" class="btn sm" data-act="ddplace"${warn ? ' disabled' : ''}>Place it</button><button type="button" class="btn ghost sm" data-act="ddclear">✕</button></div>`; }
const ddRec = M => { M = M || AC.me || {}; return M.rec && Number.isFinite(M.rec.w) ? M.rec : ddRecord(M.bets); };
function walletHtml(W) { if (!W) return ''; const R = ddRec(); const inRuns = Math.round(liveRuns().filter(r => r.buyIn).reduce((a, r) => a + (+r.bal || 0), 0) * 100) / 100, bought = Math.max(0, Math.min(W.bought || 0, W.bal)), earned = W.bal - bought, net = W.bal + inRuns - (W.bought || 0) - 1000;
  return `<div class="wallet"><div class="w-top"><span class="w-lab">Desk Dollars</span><b class="w-bal">${dd$(W.bal)}</b><span class="w-net ${net >= 0 ? 'up' : 'dn'}">${net >= 0 ? '+' : '−'}${dd$(Math.abs(net)).replace('D$', 'D$')} earned since your D$1,000</span></div>
    <div class="w-bar"><i class="e" style="flex:${Math.max(earned, 0.0001)}"></i>${bought ? `<i class="b" style="flex:${bought}"></i>` : ''}</div>
    <div class="w-key"><span><i class="e"></i>Earned ${dd$(earned)}</span>${W.bought ? `<span><i class="b"></i>Bought ${dd$(W.bought)}</span>` : ''}${inRuns ? `<span><i class="r"></i>${dd$(inRuns)} riding in challenge runs</span>` : ''}${ddRecHtml(R)}
    <p class="note">Play money for bragging rights, never cashed out. D$ won in challenges and leagues lands here as earned D$. Bought D$ shows in its own color and never counts on the leaderboard. ${AC.me && AC.me.store ? '' : '<b>The D$ store opens soon.</b>'}</p></div>`; }
let LB = null;
async function lbLoad() { try { const r = await fetch(CFG.chat + '/acct/board'); if (r.ok) { LB = await r.json(); if (S.tab === 'me') { const n = $('#lb'); if (n) n.outerHTML = lbHtml(); } } } catch (e) { } }
function lbHtml() { const P = acctPass(); if (!LB) return '<section id="lb" class="vsec"><h2 class="h2">The leaderboard</h2><div class="shimmer"></div></section>';
  return `<section id="lb" class="vsec"><h2 class="h2">The leaderboard</h2><p class="note">Ranked by Desk Dollars earned from the D$1,000 everyone starts with. Bought D$ shows in blue and never counts.</p>
    <div class="psheet lb"><div class="ps-h"><span>#</span><span>Player</span><span>Earned</span><span>Record</span></div>${LB.rows.map((r, i) => `<div class="ps-r${P && P.name === r.name ? ' on' : ''}"><span>${i + 1}</span><span>${r.pub ? `<button type="button" class="link" data-act="prof" data-name="${esc(r.name)}"><b>${esc(r.name)}</b></button>` : `<b>${esc(r.name)}</b>`}${r.cap ? ' <span title="Verified capper">✔</span>' : ''}${r.bought ? `<small class="lb-b">+${dd$(r.bought)} bought</small>` : ''}</span><span class="ps-s">${dd$(r.earned)}</span><span>${r.w}-${r.l}${r.roi != null ? `<small>${r.roi > 0 ? '+' : ''}${r.roi}% ROI</small>` : ''}</span></div>`).join('') || '<div class="ps-r"><span></span><span>Be the first on the board.</span></div>'}</div></section>`; }
/* ── Accounts + My Tickets (v3.0.21, Chris, Nov 15). Sign up with a username and a password (21+), kept on our Cloudflare.
   Track tickets from the Props slip, from the board, or by typing your own legs; they follow you to any device. Legs on the
   desk's picks grade themselves from the board; your own legs you mark as they settle. */
const AC = { me: null, busy: false, err: '', open: false };
const acctPass = () => store.get('acct');
/* v99 · Nov 30, Chris: "I don't see it" (the Studio button): Today drew before the account answered, so the owner's button never showed. The
   saved sign-in remembers owner now, and Today redraws once the account says so. */
const isOwner = () => (AC.me ? !!AC.me.owner : !!(acctPass() || {}).owner);
async function acctApi(path, body) { const r = await fetch(CFG.chat + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch { /* empty */ } if (!r.ok) { const e = new Error(j.error || 'the server didn’t answer'); e.status = r.status; throw e; } return j; }
async function acctLoad() { const P = acctPass(); if (!P) { AC.me = null; cardLoad(); return; } try { AC.me = await acctApi('/acct/me', { token: P.token }); AC.err = ''; AC.at = Date.now(); cardLoad(); }
  catch (e) { if (e.status === 401) { store.set('acct', null); AC.me = null; } else AC.err = 'Your tickets can’t be reached right now.'; } if (AC.me && !!P.owner !== !!AC.me.owner) store.set('acct', { ...P, owner: !!AC.me.owner }); acctBadge(); if (S.tab === 'today' && !!$('.stdoor') !== isOwner()) whenFree(render); if (STUDIO_WAIT) { STUDIO_WAIT = false; if (isOwner()) studioOpen(); else stripStudio(); } if (AC.me && (AC.me.tickets || []).some(t => (t.legs || []).some(l => l.src === 'pick' && !l.res))) setTimeout(() => { try { liveTick(); } catch (e) { } }, 50);   /* v80 · tracked picks from past days look up their finals now */ if (S.tab === 'me') viewMe(); else if (S.tab === 'tix') viewTix(); else if (S.tab === 'challenges') viewChallenges(); else if (S.tab === 'leagues') viewLeagues(); else if (S.tab === 'admin') viewAdmin(); }
function acctBadge() { const b = $('#acctBtn'); if (!b) return; const P = acctPass(); b.classList.toggle('dot', !!(AC.me && AC.me.inbox && AC.me.inbox.unread)); document.body.classList.toggle('is-owner', !!(AC.me && AC.me.owner)); b.textContent = P ? P.name.slice(0, 1).toUpperCase() : ''; b.classList.toggle('in', !!P); b.setAttribute('aria-label', P ? `Your account (${P.name})` : 'Sign in'); tixBadge(); }
const tid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/* v80 · Nov 26, Chris: "Those singles were from last week and just never got graded" — a tracked desk pick only looked itself up on
   TODAY's board, so once its day passed nothing could grade it. Now its game's own ESPN final grades it (the day it was played: its
   start, or the day it was tracked when the start wasn't kept), and the grade is saved to the account so it stays on every device. */
const tkLegDay = (l, t) => (l.start && fin(Date.parse(l.start)) ? deskDay(Date.parse(l.start)) : t && t.ts ? deskDay(t.ts) : '');
function legAuto(l, t) { const gp = l.src === 'own' && /^m:/.test(l.ref) && l.ref.slice(2); if ((l.src !== 'pick' && !gp) || l.res) return l.res; const B = boardOf(), g = B && (B.games || []).find(x => x.sp === l.sp && x.game === l.game);
  if (g) for (const a of Object.values(g.calls || {})) for (const c of a) if (c.pick === l.pick && c.hit != null) return c.hit === true ? 'hit' : c.hit === false ? 'miss' : null;
  if (!l.sp || !l.game || !l.pick) return null; const x = { sp: l.sp, game: l.game, pick: gp || l.pick, start: l.start || '', day: tkLegDay(l, t) }, L = liveOf(x);
  if (!L || L.state !== 'post') return null; const r = liveGrade0(x); return r.push ? 'push' : r.hit === true ? 'hit' : r.hit === false ? 'miss' : null; }
let TK_SAVING = false;
async function tkAutoSave() { if (TK_SAVING) return; const L = (AC.me && AC.me.tickets) || []; const todo = [];
  L.forEach(t => { let ch = false; const legs = (t.legs || []).map(l => { if (l.res) return l; const r = legAuto(l, t); if (!r) return l; ch = true; return { ...l, res: r, auto: 1 }; }); if (ch) todo.push({ ...t, legs }); });
  if (!todo.length) return; TK_SAVING = true; try { for (const t of todo) await tkSave(t); } finally { TK_SAVING = false; } try { if (S.tab === 'tix') viewTix(); else if (S.tab === 'me') viewMe(); } catch (e) { } }
function tkState(t) { const R = t.legs.map(l => l.res || legAuto(l, t)); const miss = R.includes('miss'), done = R.every(Boolean);
  return { R, res: miss ? 'lost' : done ? (R.includes('hit') ? 'cashed' : 'push') : R.some(Boolean) ? 'live' : 'open', hit: R.filter(x => x === 'hit').length }; }
const tkSig = t => tkSig0(t, tkLegDay);
async function tkSave(t, msg) { const P = acctPass(); if (!P) { AC.open = true; go('me', true); toast('Sign in to track tickets'); return false; }
  if (tkDup((AC.me && AC.me.tickets) || [], t, tkSig)) { toast('You’re already tracking that'); return false; }
  try { const j = await acctApi('/acct/save', { token: P.token, ticket: t }); const L = (AC.me && AC.me.tickets) || []; const i = L.findIndex(x => x.id === t.id);
    if (i >= 0) L[i] = j.ticket; else L.unshift(j.ticket); if (AC.me) AC.me.tickets = L; if (msg) toast(msg); doorTracked(); return true; } catch (e) { toast(e.message); return false; } }
function slipTicket() { const all = propsAll(); const L = S.slip.map(id => all.find(x => x.id === id)).filter(Boolean); if (!L.length) return null;
  return { id: tid(), ts: Date.now(), title: `${L.length}-leg prop slip`, legs: L.map(x => ({ src: 'prop', ref: x.id, sp: x.sp, game: x.opp ? (x.home ? x.opp + '@' + x.team : x.team + '@' + x.opp) : '', pick: `${x.player} (${x.team}) ${pLine(x)}`, price: null, start: x.start || '' })) }; }
function myTicketHtml(t, x) { const st = tkState(t), dec = tkDec(t), chip = { cashed: '✓ Cashed', lost: '✗ Lost', push: '↺ Push', live: `● Live · ${st.hit} of ${t.legs.length}`, open: 'Open' }[st.res], ids = (x && x.ids) || [t.id];
  return `<article class="slip mytk nostub ${st.res}"><div class="slip-head"><span>${esc(t.title || `${t.legs.length}-leg ticket`)}</span><span class="fchip ${st.res}">${chip}</span></div><div class="slip-main">
    ${dec ? `<div class="f-odds"><b>${esc(decAm(dec))}</b>${t.stake ? `<span>$${t.stake} to win $${(t.stake * (dec - 1)).toFixed(2)}</span>` : ''}</div>` : ''}
    <ul class="fl-list">${t.legs.map((l, i) => { const r = st.R[i]; return `<li class="fl ${r || 'open'}"><span class="fl-ic">${r === 'hit' ? '✓' : r === 'miss' ? '✗' : r === 'push' ? '↺' : '○'}</span><div class="fl-b"><b>${esc(l.pick)}${l.price != null ? ' ' + esc(odds(l.price)) : ''}</b>
      <small>${esc([LEAGUE[l.sp], l.game ? l.game.replace('@', ' at ') : '', l.src === 'pick' || /^m:/.test(l.ref) ? 'grades itself' : ''].filter(Boolean).join(' · '))}</small>
      ${l.src !== 'pick' ? `<span class="mk">${['hit', 'miss', 'push'].map(v => `<button type="button" class="${l.res === v ? 'on' : ''}" data-act="tkmark" data-id="${esc(t.id)}" data-i="${i}" data-v="${v}">${v === 'hit' ? '✓ Hit' : v === 'miss' ? '✗ Miss' : 'Push'}</button>`).join('')}</span>` : ''}</div></li>`; }).join('')}</ul>
    ${tkDelHtml(ids, esc)}</div></article>`; }
function viewMe() {
  const el = $('#v-me'), P = acctPass();
  if (!P) { el.innerHTML = `<h1 class="title">Your account</h1><p class="lede">Sign in to track your own tickets on any device: build them from the Props slip, add the desk's picks, or type your own legs.</p>
    <div class="paper acctbox"><div class="pview">${['login', 'signup'].map(v => `<button type="button" class="${(AC.mode || 'login') === v ? 'on' : ''}" data-act="acmode" data-v="${v}">${v === 'login' ? 'Sign in' : 'Create account'}</button>`).join('')}</div>
      <form data-form="acct" autocomplete="on" novalidate><label>Username<input name="name" maxlength="20" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      ${AC.mode === 'signup' ? '<small class="fhint">2–20 letters or numbers (spaces, _ . - are fine after the first letter)</small>' : ''}
      <label>Password<span class="pw"><input name="pass" type="password" autocomplete="${AC.mode === 'signup' ? 'new-password' : 'current-password'}"><button type="button" class="link" data-act="pwshow">Show</button></span></label>
      ${AC.mode === 'signup' ? '<small class="fhint">At least 8 characters. Any letters, numbers or symbols.</small><label class="chk"><input name="age21" type="checkbox"> I’m 21 or older</label>' : ''}
      <p class="chat-err" id="acctErr" role="alert"></p><button class="btn" type="submit">${AC.mode === 'signup' ? 'Create account' : 'Sign in'}</button></form>
      <p class="note">Your password is never stored, only a scrambled copy of it. <a href="terms.html">Terms</a> · <a href="privacy.html">Privacy</a></p>
      ${isStandalone() ? '' : '<p class="note"><b>Tip:</b> <button type="button" class="link" data-act="guide">save TheDesk as an app</button> and you stay signed in for good.</p>'}</div>
    <div class="paper ddpitch"><b>D$1,000 the moment you sign up</b><p>Desk Dollars are play money: bet them on any game on the Slate, flip them, and climb the leaderboard for bragging rights.</p></div>${lbHtml()}${footHtml()}`; if (!LB) lbLoad(); return; }
  const TX = tixItems(), nA = TX.filter(x => x.on).length, R = tixStats(TX);
  el.innerHTML = `<h1 class="title">Your account</h1><p class="lede">Signed in as <b>${esc(P.name)}</b>. <button type="button" class="link" data-act="aclogout">Sign out</button></p>
    ${AC.me && AC.me.owner ? '<div class="row"><button type="button" class="btn foil" data-go="admin">🛠 Admin dashboard</button></div>' : ''}${myInbox()}${AC.me ? walletHtml(AC.me.wallet) : ''}<div id="vipSlot"></div>
    <button type="button" class="paper tixgo" data-go="tix"><span class="tg-i" aria-hidden="true">🎟</span><span class="tg-t"><b>My tickets</b><small>${AC.me ? `${nA} active · ${R.c + R.l + R.p} graded · ${R.c} cashed, ${R.l} lost${R.p ? `, ${R.p} push${R.p > 1 ? 'es' : ''}` : ''}` : 'Loading…'}</small></span><span class="tg-a">Open →</span></button>
    ${AC.me && AC.me.owner ? `<div class="paper owner ddown"><b>Owner tools</b><form data-form="ddgrant"><label>Give D$ to<input name="who" required maxlength="20" placeholder="username"></label><label>Amount<input name="amt" inputmode="numeric" required placeholder="500"></label><button class="btn sm" type="submit">Add D$</button></form><p class="note">Added D$ counts as bought: it shows in blue and never counts on the leaderboard.</p></div>` : ''}
    ${AC.me && !AC.me.owner ? pubRecHtml(P) : ''}${lbHtml()}
    <p class="chat-err" role="alert">${esc(AC.err)}</p>
    ${AC.me && AC.me.owner ? '' : `<details class="closeacct"><summary>Delete my account</summary><form data-form="acclose"><p class="note">This deletes your account and every ticket on it, for good.</p><label>Your password<input name="pass" type="password" required autocomplete="current-password"></label><button class="btn ghost sm" type="submit">Delete it</button></form></details>`}${footHtml()}`;
  if (AC.me && !AC.me.owner) vipLoad().then(m => m.slot($('#vipSlot'), AC.me, CAPI(), (S.feed || {}).beta === false ? joinUrl(S.feed) : ''), () => { });
  if (!LB) lbLoad();
}
/* ── v76 · Nov 26 (HISTORY.md): ‘my tickets’ from the top bar: Active and Graded, your tracked tickets, D$ bets, the founder's LongShots ── */
S.tixTab = store.get('tixtab') === 'graded' ? 'graded' : 'active';
function tixItems() { const M = AC.me || {}, out = tixMine(M.tickets, t => tkState(t).res, tkSig);
  (M.bets || []).forEach(b => out.push({ k: 'dd', t: b, on: b.status === 'open', ts: +b.ts || 0, r: b.status === 'won' ? 'cashed' : b.status }));
  if (M.owner) founderTix().forEach(t => { const r = effTicket(t).res; out.push({ k: 'ls', t, on: r !== 'cashed' && r !== 'lost', ts: Date.parse(t.date || t.day || '') || 0, r }); });
  return out.sort((a, b) => b.ts - a.ts); }
/* v81 · Nov 26, 7:13 PM, Chris: "these statistics is off" — the tiles counted only the tickets you typed in (4 cashed, 0 lost, 100% legs
   hit) while the Graded tab counted everything (6 cashed, 22 lost). One count for the whole page now: every ticket kind, every leg. */
const tixStats = all => tixTally(all || tixItems(), x => x.k === 'mine' ? tkState(x.t).R : x.k === 'dd' ? (x.t.legs || []).map(z => z.res) : effTicket(x.t).legs.map(z => z.st), AC.me && ddRec());
function tixBadge() { const b = $('#tixBtn .tx-n'); if (!b) return; const n = acctPass() && AC.me ? tixItems().filter(x => x.on).length : 0; b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n); }
const TIX_K = { ls: ['Your LongShot picks', 'Your tickets as the founder: posted on the LongShots tab, graded live.'], mine: ['Tickets you track', ''], dd: ['Your D$ bets', 'Desk Dollars are play money, never cashed out.'] };
const tixCard = x => (x.k === 'ls' ? founderCard(x.t) : x.k === 'dd' ? rtkHtml(x.t, x.t.run ? liveRuns().find(r => r.rid === x.t.run) || null : null, betTag(x.t)) : myTicketHtml(x.t, x));
function tixListHtml() { const on = S.tixTab === 'active', L = tixItems().filter(x => x.on === on);
  if (!L.length) return on ? '<div class="paper blank"><b>Nothing active</b><p>Build a slip on the <button type="button" class="link" data-go="props">Props</button> tab, tap ＋ on any pick or bet D$ on a game on the <button type="button" class="link" data-go="slate">Slate</button>, or type your own legs below.</p></div>'
    : '<div class="paper blank"><b>Nothing graded yet</b><p>A ticket moves here the moment it settles.</p></div>';
  return Object.keys(TIX_K).map(k => { const G = L.filter(x => x.k === k); if (!G.length) return ''; const [h, n] = TIX_K[k];
    return `<h2 class="h2 tix-h">${h} <small>${G.length}</small></h2>${n ? `<p class="note">${n}</p>` : ''}<div class="fgrid">${G.map(tixCard).join('')}</div>`; }).join(''); }
const newTkHtml = open => `<details class="paper newtk"${open ? ' open' : ''}><summary>＋ New ticket</summary><form data-form="newtk"><label>Name it (optional)<input name="title" maxlength="40" placeholder="Sunday 3-leg"></label>
      <label>Legs, one per line<textarea name="legs" rows="4" required placeholder="Bills -3 -110&#10;Kaprizov 3+ SOG&#10;Over 221.5 -105"></textarea></label>
      <div class="row2"><label>Stake $<input name="stake" inputmode="decimal" placeholder="5"></label><label>Ticket odds<input name="odds" inputmode="numeric" placeholder="+600"></label></div>
      <button class="btn" type="submit">Track it</button></form><p class="note">Tip: build a slip on the Props tab and tap “Track it” — or tap ＋ on any pick on the Slate.</p></details>`;
function viewTix() {
  const el = $('#v-tix'), P = acctPass(); tixBadge();
  if (!P) { el.innerHTML = `<h1 class="title">My tickets</h1><p class="lede">Sign in and every ticket you track lands here: <b>Active</b> while it plays, <b>Graded</b> once it settles.</p><div class="row"><button type="button" class="btn" data-go="me">Sign in or create an account</button></div>${footHtml()}`; return; }
  const all = tixItems(), nA = all.filter(x => x.on).length, R = tixStats(all);
  el.innerHTML = `<h1 class="title">My tickets</h1>${AC.me && (R.c + R.l || R.n) ? `<div class="mystats m3"><span><b>${R.c}</b>cashed</span><span><b>${R.l}</b>lost</span><span><b>${R.legs != null ? R.legs + '%' : '—'}</b>legs hit</span></div>${R.rate != null ? `<p class="tix-sum">${R.rate}% of your graded tickets cashed${R.p ? ` · ${R.p} push${R.p > 1 ? 'es' : ''}` : ''} · ${R.h} of ${R.n} legs hit</p>` : ''}${tixByTxt(R.by) ? `<p class="note tix-by">${tixByTxt(R.by)}</p>` : ''}` : ''}
    <div class="pview tixtabs" role="tablist" aria-label="My tickets">${[['active', 'Active', nA], ['graded', 'Graded', all.length - nA]].map(([v, l, n]) => `<button type="button" role="tab" aria-selected="${S.tixTab === v}" class="${S.tixTab === v ? 'on' : ''}" data-act="tixtab" data-v="${v}">${l} <b>${n}</b></button>`).join('')}</div>
    <p class="chat-err" role="alert">${esc(AC.err)}</p>${S.tixTab === 'active' && AC.me && boardOf() ? qpDoor() : ''}${S.tixTab === 'active' && nA ? `<button type="button" class="paper tixgo" data-go="sweat"><span class="tg-i">📡</span><span class="tg-t"><b>Sweat Board</b><small>Your ${nA} open live</small></span><span class="tg-a">Open →</span></button>` : ''}<div id="tixList">${AC.me ? tixListHtml() : '<div class="shimmer"></div>'}</div>${S.tixTab === 'active' ? newTkHtml(AC.open) : ''}${footHtml()}`;
  AC.open = false; }
function tixRepaint() { const g = $('#tixList'); if (g && AC.me) g.innerHTML = tixListHtml(); tixBadge(); }
function parseLegs(txt) { return String(txt || '').split(/\n+/).map(x => x.trim()).filter(Boolean).slice(0, 15).map(line => { const m = line.match(/\s([+-−]\d{3,5})\s*$/);
  const price = m ? +m[1].replace('−', '-') : null; return { src: 'own', pick: (m ? line.slice(0, m.index) : line).trim().slice(0, 80), price }; }).filter(l => l.pick); }
/* ── Props (v3.0.20, Chris, Nov 14: "better than them… way more modern"). The Desk Score (0–100 from his last 10, last 5, the room's
   confidence and how many characters are on it), the run strip (last 10 games as stubs against the line), lenses (smart presets), the
   room (every character's read), whispers (a ticker) and the slip (stack props, see the combined chance and fair odds, copy it). */
const PL = { all: 'Everything', live: '● Live now', room: 'The room agrees', heat: 'On a heater', bounce: 'Bounce-back', home: 'Home cooking', road: 'Road trip' };
S.pf = store.get('pf') || { lens: 'all', sp: 'all', stat: 'all', min: 0, sort: 'score', view: 'cards' };
S.slip = store.get('pslip') || [];
/* v82 audit · the Props page drew every card the desk published (150 on a busy night) and drew them all again on every live tick:
   a slow phone stalls. It shows the best 24 through the lens, "Show more" adds 24, and a new lens starts over at the top. */
const P_STEP = 24; S.pN = P_STEP;
const pRate = a => (a && a[1] ? a[0] / a[1] : 0);
const pScore = x => Math.round(100 * (0.35 * pRate(x.l10) + 0.2 * pRate(x.l5) + 0.3 * (x.p || 0) + 0.15 * Math.min((x.votes || 0) / 5, 1)));
const pLine = x => `${x.side === 'under' ? 'Under ' : ''}${x.side === 'under' ? x.thr : x.thr + '+'} ${x.lab}`;
const pCast = v => { const C = (S.feed && S.feed.characters) || []; const c = C.find(z => z.v === v); const k = castOf(v); return { name: (c && c.name) || k.name, color: k.color }; };
/* v81 · Nov 26, 7:14 PM, Chris: "Can we get live updates here" (Props). A prop the desk published without its game ("NFL · KC") could never
   find a score or a box score. Its game now comes from tonight's Slate by the player's team (or the scoreboard), so every card follows
   its game: the stat so far against the line, the clock, HIT the moment he clears it. */
function propFill(x) { if (!x || (x.opp && x.start) || !x.team || !x.sp) return x; const t = ab(x.sp, x.team), td = deskDay();
  const D = S.slate && (S.slate.days || []).find(d => d.d === td), g = D && (D.games || []).find(z => z.sp === x.sp && z.a && z.h && (ab(x.sp, z.a.ab) === t || ab(x.sp, z.h.ab) === t));
  if (g) { const home = ab(x.sp, g.h.ab) === t; return { ...x, opp: x.opp || (home ? g.a.ab : g.h.ab), home: x.opp ? x.home : home, start: x.start || (g.t ? new Date(g.t).toISOString() : '') }; }
  const w = withGame({ sp: x.sp, team: x.team }); if (w && w.game) { const [a, h] = w.game.split('@'), home = ab(x.sp, h) === t; return { ...x, opp: x.opp || (home ? a : h), home: x.opp ? x.home : home }; }
  return x; }
function propsAll() { const P = S.feed && S.feed.props; return P && Array.isArray(P.props) ? P.props.map(x => { const y = propFill(x); return { ...y, score: pScore(y) }; }) : []; }
function lensOk(x, l) { const r10 = pRate(x.l10), lastHit = x.streak > 0;
  if (l === 'live') { const PL2 = propLeg(x), lv = PL2.game ? liveOf(PL2) : null; return !!(lv && lv.state === 'in'); }
  return l === 'room' ? x.votes >= 3 : l === 'heat' ? x.streak >= 4 : l === 'bounce' ? !lastHit && r10 >= 0.6 : l === 'home' ? x.home === true : l === 'road' ? x.home === false : true; }
function propsShown() { const f = S.pf; let L = propsAll().filter(x => lensOk(x, f.lens) && (f.sp === 'all' || x.sp === f.sp) && (f.stat === 'all' || x.lab === f.stat) && x.score >= (f.min || 0));
  const by = { score: x => x.score, l10: x => pRate(x.l10), streak: x => x.streak, votes: x => x.votes * 10 + x.p };
  return L.sort((a, b) => (by[f.sort] || by.score)(b) - (by[f.sort] || by.score)(a)); }
/* who and where, every time: "Kirill Kaprizov (MIN vs CHI)" — a line with no game means nothing */
const pWho = x => `${x.player} (${[x.team, x.opp ? (x.home === false ? 'at ' : 'vs ') + x.opp : ''].filter(Boolean).join(' ')}${x.start && Date.parse(x.start) > Date.now() ? ', ' + whenLabel(x.start) : ''})`;
function whispers(L) { const out = [];
  /* live first: who just cleared his line, who's close, who's in a game right now */
  L.forEach(x => { const PL = propLeg(x); if (!PL.game) return; const P = propNow(PL), PP = parseProp(PL.pick); if (!P || !PP) return;
    if (P.st === 'hit') out.push(`✅ ${x.player} (${x.team}) has ${P.v} — ${pLine(x)} cashed`); else if (P.st === 'miss') out.push(`✗ ${x.player} (${x.team}) ${pLine(x)} missed with ${P.v}`);
    else if (!PP.under && PP.t - P.v === 1) out.push(`⚡ ${x.player} (${x.team}) is one away: ${P.v} of ${pLine(x)}`); });
  L.filter(x => x.streak >= 5).slice(0, 4).forEach(x => out.push(`🔥 ${pWho(x)} has cleared ${pLine(x)} ${x.streak} straight`));
  L.filter(x => x.l10[0] === x.l10[1] && x.l10[1] >= 8).slice(0, 3).forEach(x => out.push(`💯 ${pWho(x)}: ${pLine(x)} in all of his last ${x.l10[1]}`));
  L.filter(x => x.votes >= 4).slice(0, 3).forEach(x => out.push(`🪑 ${x.votes} characters at the table on ${pWho(x)} ${pLine(x)}`));
  L.filter(x => x.streak < 0 && pRate(x.l10) >= 0.7).slice(0, 3).forEach(x => out.push(`↩︎ ${pWho(x)} missed last time, but clears ${pLine(x)} ${x.l10[0]} of 10`));
  return out; }
function runStrip(x) { const mx = Math.max(x.thr * 1.6, ...x.last, 1); const lineY = Math.min(100, (x.thr / mx) * 100);
  return `<div class="pstrip" role="img" aria-label="Last ${x.last.length} games: ${x.last.join(', ')}; line ${x.thr}">${x.last.map(v => { const hit = x.side === 'under' ? v < x.thr : v >= x.thr;
    return `<span class="pst ${hit ? 'y' : 'n'}" style="--h:${Math.max(6, Math.min(100, (v / mx) * 100))}%"><i>${v % 1 ? v.toFixed(1) : v}</i></span>`; }).join('')}<b class="pline" style="bottom:${lineY}%"></b></div>`; }
function scoreRing(n) { const c = n >= 75 ? 'var(--foil)' : n >= 60 ? 'var(--win)' : 'var(--cream-3)';
  return `<div class="pring" style="--n:${n};--c:${c}"><b>${n}</b><small>Desk</small></div>`; }
function propCard(x) { const inSlip = S.slip.includes(x.id), PL = propLeg(x), PX = PL.game ? legState(PL) : { st: 'o' }, ll = PL.game ? liveLine(PL) : '';
  const room = x.by.map(b => { const k = pCast(b.v); return `<span class="seat" style="--c:${k.color}" title="${esc(k.name)}: ${Math.round(b.p * 100)}%"><i></i>${esc(k.name.replace(/^The /, ''))} <b>${Math.round(b.p * 100)}%</b></span>`; }).join('');
  return `<article class="pcard${inSlip ? ' on' : ''} ps-${PX.st}">${PX.st !== 'o' ? `<span class="pstamp ${PX.st}">${PX.st === 'w' ? 'HIT' : PX.st === 'l' ? 'MISS' : PX.st === 'p' ? 'PUSH' : '● LIVE'}</span>` : ''}<div class="pc-top">${scoreRing(x.score)}<div class="pc-who"><h3>${esc(x.player)}${x.team ? ` <span class="pc-tm">${esc(x.team)}</span>` : ''}</h3><p class="pc-line">${esc(pLine(x))}</p>
      <small>${esc([LEAGUE[x.sp], x.opp ? (x.home ? 'vs ' : 'at ') + x.opp : x.team, x.start && PX.st === 'o' ? whenLabel(x.start) : '', x.cx].filter(Boolean).join(' · '))}</small>${ll ? `<div class="plive">${ll}</div>` : ''}</div></div>
    ${propProg(x, PL)}${runStrip(x)}
    <div class="pchips"><span class="pchip ${pRate(x.l5) >= 0.8 ? 'hot' : ''}">L5 <b>${x.l5[0]}/${x.l5[1]}</b></span><span class="pchip ${pRate(x.l10) >= 0.7 ? 'hot' : ''}">L10 <b>${x.l10[0]}/${x.l10[1]}</b></span>
      <span class="pchip">${x.streak > 0 ? '🔥' : '🧊'} <b>${Math.abs(x.streak)}</b> ${x.streak > 0 ? 'straight' : 'missed'}</span><span class="pchip">avg <b>${x.avg10}</b></span><span class="pchip">fair <b>${esc(odds(x.fair))}</b></span></div>
    <div class="proom"><span class="proom-l">At the table</span>${room}</div>
    <button type="button" class="pslip-btn" data-act="pslip" data-id="${esc(x.id)}">${inSlip ? '✓ On your slip' : '＋ Add to slip'}</button></article>`; }
/* the live meter: his stat tonight against the line, filling as he goes (gold while live, green once he's cleared it, red if it's gone) */
function propProg(x, PL) { if (!PL.game) return ''; const P = propNow(PL), PP = parseProp(PL.pick); if (!P || !PP) return ''; const goal = PP.under ? PP.show : PP.t, w = Math.max(3, Math.min(100, goal ? (P.v / goal) * 100 : 0)), lv = liveOf(PL);
  const st = P.st === 'hit' ? 'hit' : P.st === 'miss' ? 'miss' : 'live', clk = lv && lv.state === 'in' ? esc(lv.detail || '') : lv && lv.state === 'post' ? 'Final' : '';
  return `<div class="pprog ${st}" role="img" aria-label="${esc(`${x.player}: ${P.v} ${x.lab} so far, line ${pLine(x)}`)}"><div class="pp-bar"><i style="width:${w}%"></i>${P.under ? '' : `<b class="pp-line" style="left:100%"></b>`}</div>
    <div class="pp-t"><b>${P.v}</b> ${esc(x.lab)} ${PP.under ? `· needs to stay under ${PP.show}` : `of ${PP.t}`}${clk ? ` <small>${clk}</small>` : ''}</div></div>`; }
function propSheet(L) { const th = (k, t) => `<button type="button" class="${S.pf.sort === k ? 'on' : ''}" data-act="psort" data-v="${k}">${t}</button>`;
  return `<div class="psheet"><div class="ps-h"><span>Prop</span>${th('score', 'Desk')}${th('l10', 'L10')}${th('streak', 'Run')}${th('votes', 'Room')}</div>${L.map(x => `<div class="ps-r${S.slip.includes(x.id) ? ' on' : ''}" data-act="pslip" data-id="${esc(x.id)}">
    <span><b>${(() => { const st = legState(propLeg(x)).st; return st === 'o' ? '' : `<em class="mkk ${st}">${markOf(st)}</em> `; })()}${esc(x.player)}${x.team ? ` <span class="pc-tm">${esc(x.team)}</span>` : ''}</b><small>${esc(pLine(x))} · ${esc(x.opp ? (x.home ? 'vs ' : '@') + x.opp : LEAGUE[x.sp])}</small>${(() => { const l = liveLine(propLeg(x)); return l; })()}</span><span class="ps-s">${x.score}</span><span>${x.l10[0]}/${x.l10[1]}</span><span>${x.streak > 0 ? '🔥' + x.streak : '🧊' + -x.streak}</span><span>${x.votes}🪑</span></div>`).join('')}</div>`; }
function slipBar() { const all = propsAll(); const L = S.slip.map(id => all.find(x => x.id === id)).filter(Boolean); if (!L.length) return '';
  const p = L.reduce((a, x) => a * (x.p || 0.5), 1); const am = p >= 0.5 ? -Math.round(100 * p / (1 - p)) : Math.round(100 * (1 - p) / p);
  return `<div class="pslipbar"><div><b>Your slip · ${L.length} leg${L.length > 1 ? 's' : ''}</b><small>The room gives it ${(p * 100).toFixed(p < 0.1 ? 1 : 0)}% · fair ${esc(odds(am))}</small></div>
    <button type="button" class="btn sm" data-act="psliptrack">Track it</button><button type="button" class="btn ghost sm" data-act="pslipcopy">📋</button><button type="button" class="btn ghost sm" data-act="pslipclear">Clear</button></div>`; }
function slipText() { const all = propsAll(); return 'TheDesk · my prop slip\n' + S.slip.map(id => all.find(x => x.id === id)).filter(Boolean).map(x => `• ${pWho(x)} ${pLine(x)}`).join('\n') + '\n' + (CFG.home || 'https://ironsilkweekly.com/desk/'); }
const pfPills = f => { const P = []; if (f.sp !== 'all') P.push(fsPill('pfx', 'sp', esc(LEAGUE[f.sp] || f.sp))); if (f.stat !== 'all') P.push(fsPill('pfx', 'stat', esc(f.stat))); if (+f.min) P.push(fsPill('pfx', 'min', `Desk Score ${+f.min}+`)); return P; };
function viewProps() {
  const el = $('#v-props'), F = S.feed, all = propsAll(), f = S.pf;
  if (!F) { el.innerHTML = '<div class="shimmer"></div>'; return; }
  const L = propsShown(), W = whispers(all);
  const chip = (k, v, t, n) => `<button type="button" class="lens${f[k] === v ? ' on' : ''}" data-act="pf" data-k="${k}" data-v="${esc(String(v))}">${t}${n != null ? ` <small>${n}</small>` : ''}</button>`;
  const sps = [...new Set(all.map(x => x.sp))], stats = [...new Set(all.filter(x => f.sp === 'all' || x.sp === f.sp).map(x => x.lab))];
  el.innerHTML = `<h1 class="title">Props</h1><p class="lede">Every prop the characters like today: his last 10 against the line, the run he's on, who's at the table, and one Desk Score to read it all.</p>
    ${howTo('props', 'How to read a prop card', ['<b>The Desk Score</b> (0–100) sums it all up: higher is stronger.', '<b>Gold bars</b> are his last 10 games: gold means he cleared the line that night. During his game a meter shows his number live.', 'Tap <b>＋ Add to slip</b> on a few cards to build your own ticket, then track it.'])}
    ${W.length ? (() => { const W2 = W.slice(0, 14), sec = Math.max(30, Math.round(W2.reduce((s, t) => s + String(t).length * 7.4 + 36, 0) / 38));   /* v90 · Chris, Nov 27: “the props scroll is going a million miles a minute”: a fixed 48 s for any number of whispers ran 250+ px a second on a big night; now about 38 px a second, however many there are */
      return `<div class="whisper" aria-label="Whispers"><div class="wh-track" style="animation-duration:${sec}s">${[...W2, ...W2].map(t => `<span>${esc(t)}</span>`).join('')}</div></div>`; })() : ''}
    ${all.length ? `<div class="lenses" role="toolbar" aria-label="Lenses">${Object.entries(PL).map(([k, t]) => { const n = all.filter(x => lensOk(x, k)).length; return k === 'live' && !n && f.lens !== 'live' ? '' : chip('lens', k, t, n); }).join('')}</div>
    ${fsBar('props', pfPills(f), `<div class="pview">${['cards', 'sheet'].map(v => `<button type="button" class="${f.view === v ? 'on' : ''}" data-act="pf" data-k="view" data-v="${v}">${v === 'cards' ? 'Cards' : 'Sheet'}</button>`).join('')}</div>`)}
    ${fsSheet('props', 'Filter the props', `<h4 class="fs-k">Sport</h4><div class="lenses sub wrap">${chip('sp', 'all', 'All sports')}${sps.map(s => chip('sp', s, LEAGUE[s] || s)).join('')}</div>
      <h4 class="fs-k">Stat</h4><div class="lenses sub wrap">${chip('stat', 'all', 'Every stat')}${stats.map(t => chip('stat', t, t)).join('')}</div>
      <h4 class="fs-k">Desk Score floor</h4><div class="ptools"><label class="pmin">Desk Score <b>${f.min || 0}+</b><input type="range" min="0" max="90" step="5" value="${f.min || 0}" data-act="pmin" aria-label="Minimum Desk Score"></label></div>`, `Show ${L.length} prop${L.length === 1 ? '' : 's'}`)}
    ${L.length ? (f.view === 'sheet' ? propSheet(L.slice(0, S.pN)) : `<div class="pgrid">${L.slice(0, S.pN).map(propCard).join('')}</div>`) + (L.length > S.pN ? `<div class="pmore"><button type="button" class="btn line" data-act="pmore">Show ${Math.min(P_STEP, L.length - S.pN)} more <small>${S.pN} of ${L.length}</small></button></div>` : '') : `<div class="paper blank"><b>Nothing through this lens</b><p>Try another lens, or lower the Desk Score.</p></div>`}`
    : F.beta === false && !F.props ? vipGate('Today’s prop board is for members', `Members get every prop the characters like, the minute the card locks. The Best ${((F.today || {}).props || []).length || 3} props on Today open 30 minutes before their games.`, 'today')
    : `<div class="paper blank"><b>Props post when the desk publishes today’s card</b><p>Check back closer to game time.</p></div>`}
    ${slipBar()}${footHtml()}`;
}
/* the LongShots tab: every founder ticket from the last week, live */
function viewLongshots() {
  const el = $('#v-longshots'), F = S.feed;
  const body = F ? founderHtml(true) : '', R = (F && F.founder && F.founder.rec) || {};
  /* v82 audit · the empty page said only "No LongShots up right now": yesterday's tickets come down when today's card locks (Chris, Nov 15),
     so say that. v83: and how many have cashed, never the losses (lsHits) */
  el.innerHTML = `<h1 class="title">Founder LongShot Parlays</h1><p class="lede">Real tickets the founder placed: big odds, posted as he plays them, graded live leg by leg. Tap “Tail this” to copy one, then paste it into your book.</p>
    ${body || (F && F.beta === false && !F.founder ? vipGate('The founder’s LongShots are for members now', 'Members get every LongShot ticket the moment it’s placed, graded live leg by leg.') : '') || (F || S.feedErr ? `<div class="paper blank"><b>No LongShot ticket up yet today</b><p>The founder’s next ticket lands here the moment it’s in. Yesterday’s tickets come down when today’s card locks.</p>${lsHits(R) ? `<p class="f-rec">🎯 <strong>${lsHits(R)}</strong> LongShot${lsHits(R) === 1 ? '' : 's'} cashed so far</p>` : ''}</div>` : '<div class="shimmer"></div>')}${footHtml()}`;
}
function tailText(t) { return [`TheDesk · ${t.name || 'Founder LongShot Parlay'} (${t.legs.length} legs${t.dec ? ', ' + decAm(t.dec) : ''})`, ...t.legs.map((l, i) => `${i + 1}. ${legText(l)}${l.price != null ? ' (' + odds(l.price) + ')' : ''}${l.game ? ' · ' + matchup(l) : ''}`), CFG.home || 'https://ironsilkweekly.com/desk/'].join('\n'); }
async function copyText(txt, ok) { try { await navigator.clipboard.writeText(txt); toast(ok); return; } catch (e) { }
  try { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast(ok); } catch (e) { toast('Couldn’t copy on this device'); } }
async function tailCopy(id) { const t = ((S.feed && S.feed.founder && S.feed.founder.tix) || []).find(x => x.id === id); if (!t) return; const txt = tailText(t);
  try { await navigator.clipboard.writeText(txt); toast('Copied — paste it into your book'); return; } catch (e) { }
  try { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Copied — paste it into your book'); } catch (e) { toast('Couldn’t copy on this device'); } }
/* the strongest of the board on the front page: unanimous, supreme and strong, games not over yet */
function strongHtml() {
  const B = boardOf(); if (!B) return '';
  const today = deskDay(), P = [];
  for (const b of B.games) { if (b.day !== today) continue;
    for (const p of b.picks || []) if (p.unan || p.tier === 'supreme' || p.tier === 'strong') P.push({ b, p }); }
  if (!P.length) return '';
  P.sort((x, y) => (y.p.unan - x.p.unan) || ((TIER_RANK[y.p.tier] || 0) - (TIER_RANK[x.p.tier] || 0)) || ((y.p.p || 0) - (x.p.p || 0)));
  const bl = ({ b, p }) => ({ sp: b.sp, game: b.game, pick: p.pick, price: p.price, p: p.p, start: b.start, hit: p.hit, push: p.push }), stOf = x => legState(bl(x)).st, rk = { live: 0, o: 1, w: 2, p: 2, l: 2 };
  P.sort((x, y) => rk[stOf(x)] - rk[stOf(y)]);
  const n = f => P.filter(f).length, shown = P.slice(0, 12), stt = P.map(stOf);
  const row = x => { const { b, p } = x, st = stOf(x); return `<div class="leg${st === 'live' ? ' is-live' : ''}"><div class="li"><span class="mk ${st}">${st === 'o' ? (p.unan ? '★' : p.tier === 'supreme' ? '◆' : '•') : markOf(st)}</span><span class="pk">${esc(bigOf(b.sp, b.game, p.pick))}${p.price != null ? ' ' + esc(odds(p.price)) : ''}${fcBadge(pickFc(b, p))}
      <small>${esc([LEAGUE[b.sp], matchup(b), st === 'o' ? whenLabel(b.start) : ''].filter(Boolean).join(' · '))}</small>${liveLine(bl(x))}<span class="tbs">${tierTag(p)}</span>${(p.by || []).length ? `<small>by ${p.by.map(v => esc(castOf(v).name)).join(', ')}</small>` : ''}</span><span class="u">${p.p != null ? pct(p.p) + '%' : ''}</span></div></div>`; };
  return `<section class="vsec"><div class="vh"><h2 class="h2">Unanimous, Supreme &amp; Strong</h2>${vipBadge()}</div>${hitMiss(stt) ? `<p class="tk-sum hmrow">Today: ${hitMiss(stt)}${stt.filter(x => x === 'live').length ? ` · <span class="lv-on">● ${stt.filter(x => x === 'live').length} live</span>` : ''}</p>` : ''}
    <p class="note">${[n(x => x.p.unan) ? `<b>${n(x => x.p.unan)} unanimous</b> (every character on the same side)` : '', n(x => x.p.tier === 'supreme') ? `<b>${n(x => x.p.tier === 'supreme')} supreme</b> (every read lines up)` : '', n(x => x.p.tier === 'strong') ? `<b>${n(x => x.p.tier === 'strong')} strong</b> (two reads line up)` : ''].filter(Boolean).join(', ')} today.</p>
    <div class="paper tix">${shown.map(row).join('')}</div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn line" data-act="gobf" data-tier="top">${P.length > shown.length ? `All ${P.length} by start time` : 'See them by start time'}</button><button type="button" class="btn line" data-act="gobf" data-tier="all">Every game, every pick</button></div></section>`;
}
/* proof the card wasn't touched after lock: the fingerprint goes out at lock time, the key once every game has started */
async function seal(T) {
  const el = $('#seal'), C = T && T.commit; if (!el || !C || !C.hash) return;
  const short = C.hash.slice(0, 12) + '…' + C.hash.slice(-6);
  const ico = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="24" cy="24" r="21" stroke-dasharray="3 3.4"/><circle cx="24" cy="24" r="15"/><path d="m17.5 24.5 4.5 4.5 9-10" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if (!C.salt) { el.innerHTML = `<div class="seal">${ico}<div>Fingerprint of today’s sealed picks: <code>${esc(short)}</code>. It was published at lock time. Once every game has started the key is posted here, and anyone can check the picks were never changed.</div></div>`; return; }
  try {
    const txt = JSON.stringify(T.picks.map(x => [x.sp, x.game, x.pick, x.price])) + '|' + C.salt;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    const h = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    el.innerHTML = `<div class="seal">${ico}<div>${h === C.hash ? `<span class="ok">Verified.</span> These are exactly the picks sealed at ${esc(clock(T.lockedAt))}.` : '<span class="bad">The fingerprint does not match.</span>'} Fingerprint <code>${esc(short)}</code>, key <code>${esc(C.salt)}</code>.</div></div>`;
  } catch { el.innerHTML = ''; }
}
function footHtml() {
  return `<footer class="foot"><p>For entertainment. 21 and over. Bet only what you can afford to lose. If betting stops being fun, call or text 1-800-MY-RESET.</p>
    <p>TheDesk is published by IronSilk Strategies. ${footHow()} · <a href="terms.html">Terms</a> · <a href="privacy.html">Privacy</a></p>
    <p><button type="button" class="btn line restart" data-act="restart">↻ Restart the app</button> <span class="small-note">Not seeing the latest? This loads the newest version.</span></p>${window.tdpRestartLine ? tdpRestartLine() : ''}</footer>`;
}

/* ── Receipts ── */
/* v60 · Nov 23, Chris: "I love that calendar". The month on a black-and-gold board: green won, red lost, deeper the bigger the day,
   the month's units up top; tap a day for its slip. Every day since the first rides in feed.cal (older feeds: the last 30 cards). */
const ymOf = d => String(d || '').slice(0, 7);
const ymAdd = (m, k) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)).toISOString().slice(0, 7);
const ymName = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 15)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
const tapeMark = x => (x.push ? ['p', '='] : x.hit === true ? ['w', '✓'] : x.hit === false ? ['l', '✗'] : ['', '•']);
function liRow(x) {
  if (x.hidden) return `<div class="li"><span class="mk">•</span><span class="pk">Sealed pick<small>${esc(LEAGUE[x.sp] || '')}</small></span><span class="u">${x.unlockAt ? 'opens ' + esc(clock(x.unlockAt)) : ''}</span></div>`;
  const [c, m] = tapeMark(x);
  const mu = String(x.gl || x.game || '').replace('@', ' at ');
  return `<div class="li"><span class="mk ${c}">${m}</span><span class="pk">${esc(readPick(x).big)} ${esc(odds(x.price))}<small>${esc([LEAGUE[x.sp] || '', mu, x.fill && 'no Sniper'].filter(Boolean).join(' · '))}</small></span><span class="u">${x.hit === true ? signed(unitsWon(x.price)) : x.hit === false ? '−1.00' : x.push ? '0.00' : ''}</span></div>`;
}
function calData(F) {
  const M = new Map(), C = F.cal && Array.isArray(F.cal.d) ? F.cal : null;
  if (C) for (const r of C.d) if (Array.isArray(r) && isDay(r[0]) && (+r[1] || +r[2] || +r[3] || +r[5])) M.set(r[0], { w: +r[1] || 0, l: +r[2] || 0, p: +r[3] || 0, u: +r[4] || 0, n: +r[5] || 0 });
  for (const h of F.history || []) if (h && isDay(h.d) && (h.picks || []).length) M.set(h.d, { ...tally(h.picks), n: h.picks.length, picks: h.picks });
  const T = F.today;
  if (T && isDay(T.d) && (T.picks || []).length) { const P = T.picks.map(liveGrade); M.set(T.d, { ...tally(P), n: P.length, picks: P, open: P.filter(x => x.hidden || (x.hit == null && !x.push)).length }); }
  const ks = [...M.keys()].sort(), from = (C && isDay(C.first) && C.first) || ks[0] || null, r1 = F.record && isDay(F.record.first) ? F.record.first : null;
  /* from: the first day this page can vouch for; first: the first card on the record (an older feed knows less than the record) */
  return { M, from, first: from && r1 && r1 < from ? r1 : from, last: ks[ks.length - 1] || null };
}
const CHEV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
function calHtml(anim) {
  const F = S.feed; if (!F) return '';
  const D = calData(F); if (!D.first) return '';
  const now = deskDay(), lo = ymOf(D.first), hi = [ymOf(now), ymOf(D.last || now)].sort().pop();
  const m = S.calM && S.calM >= lo && S.calM <= hi ? S.calM : hi, y = +m.slice(0, 4), name = ymName(m), cur = m === ymOf(now);
  const N = new Date(Date.UTC(y, +m.slice(5, 7), 0)).getUTCDate(), lead = new Date(Date.UTC(y, +m.slice(5, 7) - 1, 1)).getUTCDay();
  const days = Array.from({ length: N }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`), done = e => e.w + e.l + e.p;
  let w = 0, l = 0, p = 0, u = 0, g = 0, up = 0, best = null, mx = 1;
  for (const d of days) { const e = D.M.get(d); if (!e || !done(e)) continue; w += e.w; l += e.l; p += e.p; u += e.u; g++; mx = Math.max(mx, Math.abs(e.u));
    if (e.u > 0.004) { up++; if (!best || e.u > best.u) best = { d, u: e.u }; } }
  let sel = S.calM === m && ymOf(S.calD) === m && D.M.has(S.calD) ? S.calD : '';
  if (!sel) { const t = F.today && F.today.d; sel = t && ymOf(t) === m && D.M.has(t) ? t : days.filter(d => D.M.has(d)).pop() || ''; }
  const fresh = anim === true && S.calShown !== m; S.calM = m; S.calD = sel; S.calShown = m;
  const rec = e => `${e.w}–${e.l}${e.p ? '–' + e.p : ''}`;
  const cells = days.map((d, i) => {
    const e = D.M.get(d), cls = ['cd'], num = `<i>${i + 1}</i>`;
    if (d === now) cls.push('t');
    if (!e) { cls.push(d > now ? 'f' : d < D.first ? 'q' : D.from && d < D.from ? 'u' : 'x'); return `<span class="${cls.join(' ')}" style="--i:${i}">${num}</span>`; }
    const k = !done(e) ? 'o' : e.u > 0.004 ? 'w' : e.u < -0.004 ? 'l' : 'e'; cls.push(k); if (d === sel) cls.push('s');
    const h = k === 'w' || k === 'l' ? `;--h:${(0.42 + 0.58 * Math.min(1, Math.abs(e.u) / mx)).toFixed(2)}` : '';
    const say = `${shortDay(d)}: ${done(e) ? `${e.w} won, ${e.l} lost${e.p ? `, ${e.p} pushed` : ''}, ${signed(e.u)} units` : `${e.n} pick${e.n === 1 ? '' : 's'}`}${e.open ? `, ${e.open} still to play` : ''}${best && best.d === d ? ', best day of the month' : ''}`;
    return `<button type="button" class="${cls.join(' ')}" data-act="calday" data-d="${d}" style="--i:${i}${h}" aria-pressed="${d === sel}" aria-label="${esc(say)}">${num}${e.open ? '<em class="cpip"></em>' : best && best.d === d ? '<em class="cbest">★</em>' : ''}<b>${done(e) ? signed(e.u) : '·'}</b><small>${done(e) ? rec(e) : d < now ? 'no result' : e.n + ' to play'}</small></button>`;
  }).join('');
  /* the day you tapped, as a paper slip */
  const e = sel && D.M.get(sel);
  const slip = e ? `<div class="calday${anim === 'day' ? ' in' : ''}"><div class="day-h"><span>${esc(sel === now ? 'Today' : shortDay(sel))}</span><span>${done(e) ? rec(e) : ''}</span><span class="${e.u >= 0 ? 'pos' : 'neg'}">${done(e) ? signed(e.u) + 'u' : ''}</span></div>
      ${e.picks ? e.picks.map(liRow).join('') : `<p class="calnote">${e.n} pick${e.n === 1 ? '' : 's'} on the card. The pick-by-pick slips go back 30 cards.</p>`}${e.open ? `<p class="calnote">${e.open} still to play.</p>` : ''}</div>`
    : `<div class="calday"><p class="calnote">${cur ? 'No cards yet this month.' : 'No cards this month.'}</p></div>`;
  const part = D.from && D.first < D.from && ymOf(D.first) <= m && m <= ymOf(D.from) && D.from > `${m}-01`;   /* (an older feed: this month has days on the record this page can't show) */
  const gap = part ? ` Days before ${esc(monthDay(D.from))} fill in with the desk’s next update.` : '';
  const foot = (best ? `<b>★</b> Best day: ${esc(shortDay(best.d))}, ${signed(best.u)}u.` : '') + gap;
  return `<div class="calh"><button type="button" class="calnv" data-act="calmo" data-v="-1" aria-label="Previous month"${m <= lo ? ' disabled' : ''}>${CHEV('M15 5l-7 7 7 7')}</button>
      <h2 class="calm">${esc(name)} <span>${y}</span></h2>
      <button type="button" class="calnv" data-act="calmo" data-v="1" aria-label="Next month"${m >= hi ? ' disabled' : ''}>${CHEV('M9 5l7 7-7 7')}</button></div>
    <p class="calsum">${g ? `<b class="calu ${u >= 0 ? 'pos' : 'neg'}">${signed(u)}u</b><span class="calr">${rec({ w, l, p })} ${part ? 'from ' + esc(monthDay(D.from)) + ' on' : cur ? 'so far' : 'in ' + esc(name)}, ${up} winning day${up === 1 ? '' : 's'} of ${g}</span>` : `<b class="calu">—</b><span class="calr">${part ? 'These days aren’t on this page yet' : cur ? 'No graded cards yet this month' : 'No graded cards this month'}</span>`}</p>
    <div class="calw" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
    <div class="calg${fresh ? ' anim' : ''}" role="group" aria-label="${esc(name)} ${y}, day by day">${'<span class="cd pad"></span>'.repeat(lead)}${cells}</div>
    ${slip}${foot ? `<p class="calf">${foot}</p>` : ''}`;
}
function calPaint(anim, focus) {
  const c = $('#cal'); if (!c) return; c.innerHTML = calHtml(anim);
  const f = focus && c.querySelector(focus), t = f && !f.disabled ? f : focus && c.querySelector('.calnv:not([disabled])');
  if (t) try { t.focus({ preventScroll: true }); } catch { /* an older browser: fine */ }
}
/* v92 · Chris: the ledger moves live like the calendar. liveRec: the record with today's finals in it (the desk's grades are in it
   already; this page's own are added), on the ledger, its chart's end, Today and Join. rcLive repaints the receipts with the scores. */
function liveRec(F) {
  const R = F.record || {}, H = (F.history || []).filter(h => h && (h.picks || []).length), T = F.today;
  const P = T && isDay(T.d) && !H.some(h => h.d === T.d) ? T.picks || [] : [], L = P.map(liveGrade), f = tally(P), g = tally(L);
  return { ...R, H, L, g, d: T && T.d, w: (R.w || 0) + g.w - f.w, l: (R.l || 0) + g.l - f.l, pu: (R.pu || 0) + g.p - f.p, u: (+R.u || 0) + g.u - f.u };
}
function tapeTop(F) {
  const Q = liveRec(F), { H, L, g, w, l, pu } = Q, U = Q.u, n = w + l, lv = g.n && L.some(x => x.hidden || (x.hit == null && !x.push));
  /* units over time: the window we have, then today's card, ending on the all-time number */
  const days = [...H].reverse().map(h => ({ d: h.d, t: tally(h.picks) })); if (g.n) days.push({ d: Q.d, t: g });
  let run = U - days.reduce((a, x) => a + x.t.u, 0), chart = ''; const pts = [run];
  for (const x of days) { run += x.t.u; pts.push(run); }
  if (pts.length > 2) {
    const W = 320, Hh = 120, lo = Math.min(...pts, 0), hi = Math.max(...pts, 0), span = hi - lo || 1, X = i => (i / (pts.length - 1)) * W, Y = v => 8 + (1 - (v - lo) / span) * (Hh - 16);
    const path = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' '), end = pts[pts.length - 1], dot = `cx="${W}" cy="${Y(end).toFixed(1)}" r="4.5" fill="${end >= 0 ? '#16734A' : '#C23A2B'}"`;
    chart = `<figure class="chart"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Units won over the last ${days.length} cards, now ${signed(end, 1)}${lv ? ', today’s card still playing' : ''}">
      <line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="rgba(21,19,15,.45)" stroke-width="1" stroke-dasharray="3 4"/>
      <path d="${path} L${W} ${Y(0).toFixed(1)} L0 ${Y(0).toFixed(1)} Z" fill="rgba(21,19,15,.07)"/><path d="${path}" fill="none" stroke="#15130F" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${lv ? `<circle class="lvr" ${dot}/>` : ''}<circle ${dot}/></svg>
      <figcaption>Units, card by card, over the last ${days.length} cards. The dashed line is break-even.${lv ? ' The end moves as today’s games go final.' : ''}</figcaption></figure>`;
  }
  return `<dl class="sum"><dt>Record</dt><dd class="big">${w}–${l}${pu ? '–' + pu : ''}</dd>
        <dt>Hit rate</dt><dd>${n ? Math.round((w / n) * 100) + '%' : '—'}</dd>
        <dt>Units</dt><dd class="${U >= 0 ? 'pos' : 'neg'}">${signed(U)}u</dd></dl><p class="note">${recWhy(Q)}</p>${chart}`;
}
function rcLive() { const t = $('#tapetop'), a = document.activeElement; if (!t || !S.feed) return; t.innerHTML = tapeTop(S.feed); if (!(a && a.closest && a.closest('#cal'))) calPaint(); }
function viewReceipts() {
  const el = $('#v-receipts'), F = S.feed;
  if (!F) { el.innerHTML = `<h1 class="title">Every result</h1>${S.feedErr ? '<p class="lede">The record didn’t load. Check your connection.</p><div class="row" style="margin-top:18px"><button class="btn foil" data-act="retry">Try again</button></div>' : '<div class="shimmer"></div>'}`; return; }
  const R = F.record || {}, H = (F.history || []).filter(h => h && (h.picks || []).length);
  const by = {}; for (const h of H) for (const x of h.picks) { const b = by[x.sp] || (by[x.sp] = []); b.push(x); }
  const lgs = ORDER.filter(sp => by[sp]).map(sp => { const t = tally(by[sp]); return `<b>${esc(LEAGUE[sp])}</b><span>${t.w}–${t.l}${t.p ? '–' + t.p : ''}</span><span class="${t.u >= 0 ? 'pos' : 'neg'}">${signed(t.u, 1)}u</span>`; }).join('');
  const rows = H.map(h => { const t = tally(h.picks); return `<div class="day"><div class="day-h"><span>${esc(shortDay(h.d))}</span><span>${t.w}–${t.l}${t.p ? '–' + t.p : ''}</span><span class="${t.u >= 0 ? 'pos' : 'neg'}">${signed(t.u)}u</span></div>
      ${h.picks.map(liRow).join('')}</div>`; }).join('');
  const cal = calHtml(true);
  const cashed = (F.cashed || []).slice(0, 8);
  const cashHtml = cashed.length ? `<h2 class="h2">Cashed parlays</h2><p class="note">Every winning parlay from the last two weeks.</p>${cashed.map(c => `<div class="memo"><time>${esc(shortDay(c.d))}, ${c.legs.length} legs</time><b>${esc((c.who || []).join(' + '))}</b> cashed at ${esc(c.price)} for ${signed(+c.units)}u</div>`).join('')}` : '';
  el.innerHTML = `<h1 class="title">Every result on the record</h1>
    <p class="lede">Each card is sealed before the games and graded at the final. Wins and losses both stay up. One unit is risked on every pick.</p>
    <div class="two rc">${cal ? `<section class="calx" id="cal" aria-label="Results by day">${cal}</section>` : ''}<div class="tape"><div class="tape-h"><b>TheDesk</b><span>Best 3 ledger${R.first ? ', since ' + esc(shortDay(R.first)) : ''}</span></div>
      <div id="tapetop">${tapeTop(F)}</div>${rows || '<div class="blank"><b>No graded cards yet</b><p>The ledger starts with the first final.</p></div>'}
      <div class="tape-f">Showing the last ${H.length} cards. The record above counts every card since the first, today’s as each game goes final.</div></div>
    <div class="rside">${lgs ? `<h2 class="h2">By league</h2><p class="note">Over the last ${H.length} cards.</p><div class="lgs">${lgs}</div>` : ''}${cashHtml}<div id="shx"></div></div></div>${footHtml()}`; shX();
}

/* ── Slate ── */
const pips = s => `<span class="pips" role="img" aria-label="last five: ${esc(String(s).split('').join(' '))}">${String(s || '').split('').map(c => `<i${c === 'W' ? ' class="w"' : ''}></i>`).join('')}</span>`;
function openPickOn(g) {
  const T = S.feed && S.feed.today; if (!T || T.d !== deskDay()) return null;
  return (T.picks || []).find(x => !x.hidden && x.sp === g.sp && x.game && ab(x.sp, x.game.split('@')[0]) === ab(g.sp, g.a.ab) && ab(x.sp, x.game.split('@')[1]) === ab(g.sp, g.h.ab)) || null;
}
/* ── the board: the desk's colored picks on every game, by start time, and every character's say ── */
const TIER = { supreme: ['◆ Supreme', 'supreme'], strong: ['Strong', 'strong'], value: ['Value', 'value'], source: ['Outside', 'source'] };
const TIER_RANK = { supreme: 4, strong: 3, value: 2, source: 1 };
const WINS = [['up', 'Not over yet'], ['all', 'Any time'], ['early', 'Before 1 PM'], ['afternoon', '1–5 PM'], ['evening', '5–8 PM'], ['late', '8 PM +']];
const BTS = [['all', 'All bets'], ['ml', 'Moneyline'], ['spread', 'Spreads'], ['total', 'O/U']];
const TIERS = [['all', 'Every pick'], ['top', 'Unanimous, Supreme & Strong'], ['play', '✓ Official'], ['unan', '★ Unanimous'], ['supreme', '◆ Supreme'], ['strong', 'Strong'], ['value', 'Value'], ['source', 'Outside']];
const RUNS = { nfl: 3.6, ncaaf: 3.9, nba: 2.6, ncaab: 2.3, nhl: 2.8, mlb: 3.3 };
const MK_LAB = { ml: 'Moneyline', spread: 'Spread', total: 'Total' };
const hourCT = t => { try { return +new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: CFG.deskTz }).format(new Date(ms(t))) % 24; } catch { return 12; } };
const winOf = t => { const h = hourCT(t); return h < 13 ? 'early' : h < 17 ? 'afternoon' : h < 20 ? 'evening' : 'late'; };
/* no heavy moneylines (−1000 or shorter) on the public site, even if an older feed still carries one */
const HEAVY = -1000, isHeavy = (m, price) => m === 'ml' && price != null && isFinite(+price) && +price <= HEAVY;
let BOARD_SRC = null, BOARD_CLEAN = null;
const boardOf = () => { const B = S.feed && S.feed.board && Array.isArray(S.feed.board.games) ? S.feed.board : null; if (!B) return null; if (B === BOARD_SRC) return BOARD_CLEAN;
  /* v50 · no line, no listing: a pick or a call without a real price never shows (an older card may still carry one) */
  const games = B.games.map(g => { const calls = {}; for (const [m, L] of Object.entries(g.calls || {})) { const k = (L || []).filter(c => fin(c.price) && !isHeavy(m, c.price)); if (k.length) calls[m] = k; }
    return { ...g, picks: (g.picks || []).filter(p => fin(p.price) && !isHeavy(p.m, p.price)), calls }; }).filter(g => g.picks.length || Object.keys(g.calls).length);
  BOARD_SRC = B; BOARD_CLEAN = { ...B, games }; return BOARD_CLEAN; };
const castOf = v => { const B = boardOf(), c = (B && B.cast && B.cast[v]) || {}; return { name: c.name || v, color: okColor(c.color) }; };
const bKey = (sp, a, h) => `${sp}|${ab(sp, a)}|${ab(sp, h)}`;
function boardIndex() { const B = boardOf(), M = new Map(); if (B) for (const b of B.games) { const [a, h] = String(b.game).split('@'); M.set(bKey(b.sp, a, h) + '|' + b.day, b); } return M; }
function overOf(sp, game, t, st) { const L = liveOf({ sp, game }); if (L && L.state) return L.state === 'post'; if (st === 'post') return true; return fin(t) && Date.now() - t > (RUNS[sp] || 3) * 36e5; }
function btOk(bt, p) { if (bt === 'all' || !BTS.some(([k]) => k === bt)) return true; return p.m === bt; }
function pickOk(p, F, heavy) { if (!btOk(F.bt, p, heavy)) return false; if (F.tier === 'all') return true; if (F.tier === 'play') return !!p.off; if (F.tier === 'top') return !!p.unan || p.tier === 'supreme' || p.tier === 'strong'; if (F.tier === 'unan') return !!p.unan; return p.tier === F.tier; }
/* v53 · Nov 21 (HISTORY.md): the desk's Forecast on game picks (board.fc) */
const FCW = { 2: ['☀️', 'working'], 1: ['🌤', 'warm'], 0: ['⛅', 'even'], '-1': ['🌥', 'cooling'], '-2': ['🌧', 'not working'], '-3': ['⛈', 'broken'] };
const FC_SPN = { nfl: 'NFL', ncaaf: 'CFB', nba: 'NBA', ncaab: 'CBB', nhl: 'NHL', mlb: 'MLB' };
const FC_LN = { 'ml|fav': 'ML favorites', 'ml|dog': 'ML dogs', 'ml|heavy': 'heavy ML favorites', 'spread|fav': 'spread favorites', 'spread|dog': 'spread dogs', 'total|over': 'overs', 'total|under': 'unders' };
function laneOf(sp, m, sd, pick, price) { if (!sp) return null;
  if (m === 'total') return `${sp}|total|${/under/i.test(`${sd || ''} ${pick || ''}`) ? 'under' : 'over'}`;
  if (m === 'spread') { const x = String(pick || '').match(/([+\-−]?\d+(?:\.\d+)?)\s*$/), v = x ? +x[1].replace('−', '-') : NaN;
    return `${sp}|spread|${fin(v) && v !== 0 ? (v < 0 ? 'fav' : 'dog') : (fin(price) && price < 0 ? 'fav' : 'dog')}`; }
  if (m === 'ml') return fin(price) && Math.abs(price) >= 100 ? `${sp}|ml|${price <= -500 ? 'heavy' : price < 0 ? 'fav' : 'dog'}` : null;
  return null; }
const fcLab = k => { const [sp, m, r] = String(k || '').split('|'); return `${FC_SPN[sp] || String(sp || '').toUpperCase()} ${FC_LN[m + '|' + r] || r || ''}`.trim(); };
function fcAt(sp, m, sd, pick, price) { const B = boardOf(), k = laneOf(sp, m, sd, pick, price), f = k && B && B.fc ? B.fc[k] : null; return f && typeof f === 'object' ? { ...f, k } : null; }
const fcW = f => (f && f.lv != null && FCW[f.lv]) || null;
const u1 = u => (+u >= 0 ? '+' : '−') + Math.abs(+u || 0).toFixed(1) + 'u';
const fcWk = f => `last 7 days ${+f.w || 0}–${+f.l || 0}, ${u1(f.u)}`;
function fcBadge(f) { const W = fcW(f); if (!W) return ''; return `<span class="fcx" role="img" aria-label="Forecast for ${esc(fcLab(f.k))}: ${W[1]}" title="${esc(fcLab(f.k))}: ${W[1]} · ${fcWk(f)}">${W[0]}</span>`; }
/* ☀️ Working keeps ☀️ and 🌤; "Skip 🌧 ⛈" drops the kinds of bet that aren't paying (a lane with too few picks to say stays) */
const FCF = [['sun', '☀️ Working'], ['dry', 'Skip 🌧 ⛈']];
const fcPass = (f, v) => (v === 'sun' ? !!(f && f.lv != null && f.lv >= 1) : v === 'dry' ? !(f && f.lv != null && f.lv <= -2) : true);
const pickFc = (b, p) => fcAt(b.sp, p.m, p.sd, p.pick, p.price);
const pickOkB = (b, p, F, heavy) => pickOk(p, F, heavy) && fcPass(pickFc(b, p), F.fc);
/* v53 · Nov 21: "filter from characters the confidence rating… then also have a filter for when #1 on a pick category I can see all
   their picks inside that scope." The characters' own calls, filtered by how sure each one is (the % it shows), by who is ranked
   #1 in that kind of bet (👑, it has the say), and down to one #1's category; any of these turns the rows to the characters' calls. */
const CONF = [[0, 'Any confidence'], [55, '55%+'], [60, '60%+'], [65, '65%+'], [70, '70%+'], [80, '80%+']];
/* v66 · Nov 24, Chris: "Can we add a filter that's 'confidence' where it shows the highest confidence picks… the top 10%". 🎯 Top 10%:
   the most confident tenth of the characters' calls on the sheet as it's filtered (day, league, start time, bet type, character, #1s,
   Forecast), cut at the % the tenth reaches; calls tied at that % come with it. */
const TOP_CF = 'top10';
/* v70 · Nov 25, Chris: "a filter for only characters with winning + units on a bet". 💰 Winning & up: a winning record AND up units
   in that kind of bet (its badge's record, 12+ graded); a half call by its own half record */
const UP_MIN = 12, upRec = r => !!r && fin(r.w) && fin(r.l) && r.w + r.l >= UP_MIN && r.w > r.l && fin(r.u) && r.u > 0;
/* v77 · Nov 26, Chris: favorite characters per sport and bet type ("the scorekeeper on nba ml’s… judge for nhl overs"), starred from a
   profile or a game's "who's with it" list; ⭐ My favs on the Slate shows only those calls with their combined record. Kept on this device. */
const LSP = { mlb: 'MLB', nfl: 'NFL', ncaaf: 'CFB', nhl: 'NHL', nba: 'NBA', ncaab: 'CBB' }, LSPR = Object.fromEntries(Object.entries(LSP).map(([k, v]) => [v, k]));
const laneLabK = k => { const [sp, m, t] = String(k).split('|'); return `${LSP[sp] || String(sp).toUpperCase()} ${m === 'total' ? (t === 'under' ? 'unders' : 'overs') : (m === 'ml' ? 'ML' : 'spread') + ' ' + (t === 'fav' ? 'favorites' : t === 'dog' ? 'dogs' : 'sides')}`; };
/* a call's lane: the key the desk sends, or read off its label ("CBB ML favorites") for a feed from before it sent one */
const laneKeyOf = (sp, r) => { if (!r) return ''; if (r.k) return r.k; const L = String(r.lab || ''), s2 = LSPR[L.split(' ')[0]] || sp, m = /\bML\b/.test(L) ? 'ml' : /spread/i.test(L) ? 'spread' : /overs|unders/i.test(L) ? 'total' : '';
  const t = m === 'total' ? (/unders/i.test(L) ? 'under' : 'over') : /favorites/i.test(L) ? 'fav' : /dogs/i.test(L) ? 'dog' : /sides/i.test(L) ? 'side' : ''; return m && t ? `${s2}|${m}|${t}` : ''; };
S.favs = new Set(Array.isArray(store.get('favs')) ? store.get('favs') : []);
const isFav = (v, k) => !!k && S.favs.has(v + '#' + k), favOk = (sp, c) => isFav(c.v, laneKeyOf(sp, c.r));
function favToggle(v, k) { if (!v || !k) return; const id = v + '#' + k, on = !S.favs.has(id); if (on) S.favs.add(id); else S.favs.delete(id); store.set('favs', [...S.favs]);
  toast(on ? `⭐ ${castOf(v).name} · ${laneLabK(k)} is a fav` : `Unstarred ${castOf(v).name} · ${laneLabK(k)}`); }
function favRec() { const seen = new Map(), B = boardOf();
  for (const c of ((S.feed && S.feed.characters) || [])) for (const L of c.lanes || []) { const id = c.v + '#' + L[0]; if (S.favs.has(id)) seen.set(id, { w: L[1], l: L[2], u: L[3] }); }
  if (B) for (const g of B.games || []) for (const m of ['ml', 'spread', 'total']) for (const c of (g.calls || {})[m] || []) { const id = c.v + '#' + laneKeyOf(g.sp, c.r); if (S.favs.has(id) && !seen.has(id) && c.r && fin(c.r.w)) seen.set(id, { w: c.r.w, l: c.r.l, u: c.r.u }); }
  let w = 0, l = 0, u = 0; for (const o of seen.values()) { w += +o.w || 0; l += +o.l || 0; u += +o.u || 0; } return seen.size ? { w, l, u } : null; }
function favNote(games, F) {
  if (!S.favs.size) return '⭐ <b>No favs yet.</b> Star a character in a lane from its profile on the <button type="button" class="link" data-go="cast">Cast</button> tab, or tap ☆ beside any call in a game’s “Who’s with it” list: the Scorekeeper on NBA moneylines, the Judge on NHL overs.';
  const n = games.reduce((a, g) => a + callsOf(g.b, F).length, 0), R = favRec();
  return `⭐ Your <b>${S.favs.size}</b> starred lane${S.favs.size === 1 ? '' : 's'}: <b>${n}</b> pick${n === 1 ? '' : 's'} on this sheet.${R ? ` Together they’re <b>${R.w}–${R.l}, ${u1(R.u)}</b> in those lanes.` : ''} Open a game and tap ★ to drop one.`; }
function lanesHtml(c) {
  let L = (c.lanes || []).map(x => ({ k: x[0], w: x[1], l: x[2], u: x[3], rk: x[4], of: x[5] }));
  if (!L.length) { const M = new Map(), B = boardOf(); if (B) for (const g of B.games || []) for (const m of ['ml', 'spread', 'total']) for (const x of (g.calls || {})[m] || []) { if (x.v !== c.v || !x.r || !fin(x.r.w)) continue; const k = laneKeyOf(g.sp, x.r); if (k && !M.has(k)) M.set(k, { k, w: x.r.w, l: x.r.l, u: x.r.u, rk: x.r.rk, of: x.r.of }); } L = [...M.values()]; }
  if (!L.length) return ''; L.sort((a, b) => isFav(c.v, b.k) - isFav(c.v, a.k) || b.u - a.u);
  const n = L.filter(x => isFav(c.v, x.k)).length, row = x => `<li class="ln${isFav(c.v, x.k) ? ' on' : ''}">${favBtn(c.v, x.k)}<span class="ln-t"><b>${esc(laneLabK(x.k))}</b>${x.rk ? `<small>${x.rk === 1 ? '👑 #1' : '#' + x.rk} of ${x.of}</small>` : ''}</span><span class="ln-r">${x.w}–${x.l}</span><span class="ln-u ${uCls(x.u)}">${u1(x.u)}</span></li>`;
  return `<h2 class="h2">Star its lanes</h2><p class="note">Star a lane and the Slate’s <b>⭐ My favs</b> filter shows every pick it makes there, across the board.${n ? ` <b>${n}</b> starred.` : ''}</p><ul class="paper lanes-x">${L.slice(0, 6).map(row).join('')}</ul>${L.length > 6 ? `<details class="lanes-more"><summary>All ${L.length} of its lanes</summary><ul class="paper lanes-x">${L.slice(6).map(row).join('')}</ul></details>` : ''}`; }
function favTodayHtml() { const B = boardOf(); if (!S.favs.size || !B) return ''; const d = B.d; let n = 0; const who = new Set();
  for (const g of B.games || []) { if (g.day && d && g.day !== d) continue; for (const { c } of callsOf(g, { ...BF0, fav: 'on' })) { n++; who.add(c.v); } }
  return n ? `<button type="button" class="paper favtoday" data-act="favgo"><span aria-hidden="true">⭐</span><span><b>Your favs: ${n} pick${n === 1 ? '' : 's'} today</b><small>From ${[...who].slice(0, 3).map(v => castOf(v).name).join(', ')}${who.size > 3 ? ` +${who.size - 3}` : ''}, in the lanes you starred</small></span><span class="ft-a">See them →</span></button>` : ''; }
const favBtn = (v, k, sm) => k ? `<button type="button" class="favb${sm ? ' sm' : ''}${isFav(v, k) ? ' on' : ''}" data-act="fav" data-v="${esc(v)}" data-k="${esc(k)}" aria-pressed="${isFav(v, k)}" aria-label="${isFav(v, k) ? 'Unstar' : 'Star'} ${esc(castOf(v).name)} in ${esc(laneLabK(k))}">${isFav(v, k) ? '★' : '☆'}</button>` : '';
function cfCutOf(gs, F) { const P = []; for (const g of gs) for (const { c } of callsOf(g.b, { ...F, cf: 0 })) if (fin(c.p)) P.push(+c.p); if (!P.length) return null; P.sort((a, b) => b - a); return P[Math.max(0, Math.ceil(P.length * 0.1) - 1)]; }
const callsMode = F => F.ch !== 'all' || +F.cf > 0 || F.cf === TOP_CF || F.say === 'top' || F.up === 'win' || F.fav === 'on';
function callOk(b, m, c, F, skip = '') {
  if (skip !== 'bt' && F.bt !== 'all' && BTS.some(([k]) => k === F.bt) && m !== F.bt) return false;
  if (skip !== 'ch' && F.ch !== 'all' && c.v !== F.ch) return false;
  if (skip !== 'cf' && +F.cf > 0 && !(fin(c.p) && pct(c.p) >= +F.cf)) return false;
  if (skip !== 'cf' && F.cf === TOP_CF && !(fin(c.p) && S.cfCut != null && +c.p >= S.cfCut - 1e-9)) return false;
  if (skip !== 'say' && F.say === 'top' && !(c.r && c.r.say === 'top')) return false;
  if (skip !== 'say' && skip !== 'lane' && F.say === 'top' && F.lane && !(c.r && c.r.lab === F.lane)) return false;
  if (skip !== 'fc' && F.fc && F.fc !== 'all' && !fcPass(fcAt(b.sp, m, c.s, c.pick, c.price), F.fc)) return false;
  if (skip !== 'up' && F.up === 'win' && !upRec(c.r)) return false;
  if (skip !== 'fav' && F.fav === 'on' && !favOk(b.sp, c)) return false;
  return true; }
const callsOf = (b, F, skip) => { const out = []; if (b) for (const m of ['ml', 'spread', 'total']) for (const c of (b.calls || {})[m] || []) if (callOk(b, m, c, F, skip)) out.push({ m, c }); return out; };
const tierTag = p => `${p.unan ? '<span class="tb unan">★ Unanimous</span>' : ''}${TIER[p.tier] ? `<span class="tb ${TIER[p.tier][1]}">${TIER[p.tier][0]}</span>` : ''}${p.off ? '<span class="tb off">✓ Official</span>' : ''}`;
const bigOf = (sp, game, pick) => readPick({ sp, game, pick }).big;
function sayBadge(r) {
  if (!r) return '<span class="say none">Not ranked yet</span>';
  const rec = r.w != null ? ` <small>${r.w}–${r.l}, ${r.u >= 0 ? '+' : '−'}${Math.abs(r.u).toFixed(1)}u</small>` : '';
  /* (v62 · "sy-top", not "top": the page header's own .top class gave the #1's badge the header's padding — the empty gap in its box) */
  if (r.say === 'top') return `<span class="say sy-top">👑 #1 in ${esc(r.lab)}: has the say${rec}</span>`;
  if (r.say === 'worst') return `<span class="say sy-low">🧊 Worst in ${esc(r.lab)}: no say${rec}</span>`;
  return r.rk ? `<span class="say">#${r.rk} of ${r.of} in ${esc(r.lab)}${rec}</span>` : `<span class="say none">Not ranked in ${esc(r.lab)} yet</span>`;
}
/* one bet on one game: each side, who's on it, how sure, and where they rank in that kind of bet */
/* v51 · Nov 20: "all the characters have predicted scores for every game… reflected next to their picks." Each character's locked
   final-score call rides on the board (b.sc[voice] = [away, home], a third 1 once it graded dead on). */
function scoreCall(b, v) { const x = b && b.sc && b.sc[v]; if (!Array.isArray(x) || !fin(x[0]) || !fin(x[1])) return ''; const [A, H] = String(b.game || '').split('@'), [a, h] = x;
  const s = a === h ? `${esc(A)} ${a}–${h} ${esc(H)}` : a > h ? `${esc(A)} ${a}–${h}` : `${esc(H)} ${h}–${a}`;
  return `<span class="scc">Calls it ${s}${x[2] ? ' · 🎯 dead on' : ''}</span>`; }
function whoOnHtml(b) {
  const out = [];
  for (const m of ['ml', 'spread', 'total']) {
    const C = (b.calls || {})[m]; if (!C || !C.length) continue;
    const by = {}; for (const c of C) (by[c.s] = by[c.s] || []).push(c);
    const sides = Object.keys(by).sort((x, y) => by[y].length - by[x].length), tot = C.length;
    const top = C.find(c => c.r && c.r.say === 'top'), low = C.find(c => c.r && c.r.say === 'worst');
    const say = [top ? `👑 <b>${esc(castOf(top.v).name)}</b> has the say, on ${esc(bigOf(b.sp, b.game, top.pick))}${top.r.lab ? ` <button type="button" class="scope" data-act="bfscope" data-lab="${esc(top.r.lab)}">All its ${esc(top.r.lab)} picks →</button>` : ''}` : '', low ? `🧊 <b>${esc(castOf(low.v).name)}</b> shouldn’t, on ${esc(bigOf(b.sp, b.game, low.pick))}` : ''].filter(Boolean).join(' · ');
    /* v62 · Nov 23, Chris: "the characters reasoning is quoted inside their pick box along with their predicted final exact score" —
       its exact final, then its own reasons in its own voice (only the reasons the desk gave it; no reason, no quote).
       v68 · Nov 24, "a way more vast vocabulary": the game's own numbers ride on the board once a game (fx) and every character can
       draw on them in its own words, with its own book on these teams in its note. */
    let qi = 0;
    const row = c => { const k = castOf(c.v), mk = c.hit === true ? '<b class="hitw">✓</b> ' : c.hit === false ? '<b class="hitl">✗</b> ' : '';
      const q = c.q || b.fx ? voiceOf(c.v, { sp: b.sp, game: b.game, pick: c.pick, price: c.price, note: c.q || '', gf: b.fx || '' }, qi++) : '';
      return `<li style="--c:${k.color}"><span class="who">${mk}${esc(k.name)}${c.o ? ' <em>official</em>' : ''}</span><span class="cp">${c.p != null ? pct(c.p) + '%' : ''}</span>${scoreCall(b, c.v)}${q ? `<q class="cq">${esc(q)}</q>` : ''}${sayBadge(c.r)}${favBtn(c.v, laneKeyOf(b.sp, c.r), true)}</li>`; };
    out.push(`<div class="won"><div class="won-h"><b>${MK_LAB[m]}</b><span>${sides.length === 1 ? `All ${tot} agree` : `${by[sides[0]].length}–${tot - by[sides[0]].length} split`}</span></div>
      ${say ? `<p class="won-say">${say}</p>` : ''}
      ${sides.map((sd, i) => { const L = by[sd].sort((x, y) => (y.o - x.o) || ((y.p || 0) - (x.p || 0))); const pr = L.find(c => c.price != null);
        return `<div class="won-side${i ? ' vs' : ''}"><div class="won-pk">${esc(bigOf(b.sp, b.game, L[0].pick))}${pr ? ' ' + esc(odds(pr.price)) : ''}${fcBadge(fcAt(b.sp, m, sd, L[0].pick, pr ? pr.price : null))} <small>${L.length} ${i ? 'against' : sides.length === 1 ? 'on it' : 'with'}</small></div><ul>${L.map(row).join('')}</ul></div>`; }).join('')}</div>`);
  }
  return out.join('');
}
/* v69 · Nov 25, Chris: "All of it… X1000." Every character's 1st-half call (1st period in hockey) on the Slate: the pick and price,
   who's on it with its record on that kind of half bet, ✓/✗ once the half is graded. Official only once a character proves it. */
const HALF_MK = { ml: 'Moneyline', spread: 'Spread', total: 'Total' }, halfTag = sp => sp === 'nhl' ? '1st period' : '1st half', hpk = k => String(k).replace(/(^|\s)-(\d)/g, '$1−$2');
function halfOnHtml(b) {
  const H = b && b.half; if (!H) return ''; const out = [];
  for (const m of ['ml', 'spread', 'total']) {
    const C = H[m]; if (!C || !C.length) continue; const by = {}; for (const c of C) (by[c.pick] = by[c.pick] || []).push(c);
    const pk = Object.keys(by).sort((x, y) => by[y].length - by[x].length), n0 = by[pk[0]].length;
    out.push(`<div class="won"><div class="won-h"><b>${b.sp === 'nhl' && m === 'spread' ? 'Puck line' : HALF_MK[m]}</b><span>${pk.length === 1 ? `All ${C.length} agree` : `${n0}–${C.length - n0} split`}</span></div>${pk.map((k, i) => {
      const L = by[k].sort((x, y) => (y.o - x.o) || ((y.w - y.l) - (x.w - x.l))), pr = L.find(c => c.price != null), r = L[0].hit;
      return `<div class="won-side${i ? ' vs' : ''}"><div class="won-pk">${r === true ? '<b class="hitw">✓</b> ' : r === false ? '<b class="hitl">✗</b> ' : ''}${esc(hpk(k))}${pr ? ' ' + esc(odds(pr.price)) : ''} <small>${L.length} ${i ? 'against' : pk.length === 1 ? 'on it' : 'with'}</small></div><ul>${L.map(c => { const q = castOf(c.v);
        return `<li style="--c:${q.color}"><span class="who">${esc(q.name)}${c.o ? ' <em>official</em>' : ''}</span><span class="cp">${c.w + c.l ? `${c.w}-${c.l}` : 'new'}</span></li>`; }).join('')}</ul></div>`; }).join('')}</div>`);
  }
  return out.join('');
}
/* the row before it opens: each half market's most-backed call that passes the filters on; none under 👑 #1s or the top 10% (unranked) */
const halfPass = (c, F) => !F || ((F.ch === 'all' || c.v === F.ch) && !(+F.cf > 0 && !(fin(c.p) && pct(c.p) >= +F.cf)) && (F.up !== 'win' || upRec(c)));
function halfRowHtml(b, F) {
  const H = b && b.half; if (!H) return ''; const P = [];
  if (F && (F.say === 'top' || F.cf === TOP_CF || F.fav === 'on')) return '';
  for (const m of ['ml', 'spread', 'total']) { if (F && F.bt !== 'all' && BTS.some(([k]) => k === F.bt) && m !== F.bt) continue; const C = (H[m] || []).filter(c => halfPass(c, F)); if (!C.length) continue; const by = {}; for (const c of C) (by[c.pick] = by[c.pick] || []).push(c);
    const k = Object.keys(by).sort((x, y) => by[y].length - by[x].length)[0], L = by[k], r = L[0].hit;
    P.push(`${r === true ? '✓ ' : r === false ? '✗ ' : ''}<b>${esc(hpk(k.replace(/^(1H|P1) /, '')))}</b> <small>${L.length} on it${L.some(c => c.o) ? ', official' : ''}</small>`); }
  return P.length ? `<div class="g-half">🕐 ${halfTag(b.sp)}: ${P.join(' · ')}</div>` : '';
}
function boardPicksHtml(b, F, heavy, all) {
  const P = (b.picks || []).filter(p => all || pickOkB(b, p, F, heavy)); if (!P.length) return '';
  return `<div class="bpicks">${P.map(p => { const L2 = { sp: b.sp, game: b.game, pick: p.pick, price: p.price, p: p.p, start: b.start, hit: p.hit, push: p.push }, X = legState(L2), q = X.st === 'live' ? liveQ(L2) : null; return `<div class="bp bp-${X.st} t-${p.unan ? 'unan' : TIER[p.tier] ? p.tier : 'none'}">${X.st !== 'o' ? `<span class="mkk ${X.st}">${markOf(X.st)}</span>` : ''}${tierTag(p)}<span class="bp-pk">${esc(bigOf(b.sp, b.game, p.pick))}${p.price != null ? ' ' + esc(odds(p.price)) : ''}</span>${fcBadge(pickFc(b, p))}${q != null ? `<span class="bp-p lvq ${q >= (p.p || 0) ? 'up' : 'dn'}">${pct(q)}% live</span>` : X.st === 'w' ? '<span class="bp-p g w">Hit</span>' : X.st === 'l' ? '<span class="bp-p g l">Missed</span>' : p.p != null ? `<span class="bp-p">${pct(p.p)}%</span>` : ''}<button type="button" class="bp-tk" data-act="trackpick" data-sp="${esc(b.sp)}" data-game="${esc(b.game)}" data-pick="${esc(p.pick)}" data-price="${p.price != null ? esc(String(p.price)) : ''}" data-start="${esc(b.start || '')}" aria-label="Track ${esc(p.pick)}" title="Track it">＋</button>${all && (p.by || []).length ? `<small class="bp-by">by ${p.by.map(v => esc(castOf(v).name)).join(', ')}</small>` : ''}</div>`; }).join('')}</div>`;
}
/* the characters' own calls on one game, through the filters: one line per pick, everyone on it beside it with how sure it is
   (👑 the #1 in that kind of bet, 🧊 the worst), and the Forecast for that kind of bet */
function callRowsHtml(b, F) {
  const L = callsOf(b, F); if (!L.length) return '';
  const G = new Map(); for (const x of L) { const k = x.m + '|' + x.c.pick; if (!G.has(k)) G.set(k, []); G.get(k).push(x); }
  const tag = ({ c }) => { const k = castOf(c.v), say = c.r && c.r.say === 'top' ? '👑 ' : c.r && c.r.say === 'worst' ? '🧊 ' : '';
    return `<span class="tb ch" style="--c:${k.color}">${say}${esc(k.name)}${fin(c.p) ? ` <b>${pct(c.p)}%</b>` : ''}${(F.up === 'win' || F.fav === 'on') && c.r && fin(c.r.w) ? ` <small class="rec">${c.r.w}–${c.r.l}, ${u1(c.r.u)}</small>` : ''}${favOk(b.sp, c) ? ' ⭐' : ''}</span>${c.o ? '<span class="tb off">✓ Official</span>' : ''}`; };
  return `<div class="bpicks">${[...G.values()].map(xs => { xs.sort((x, y) => ((y.c.o || 0) - (x.c.o || 0)) || ((y.c.p || 0) - (x.c.p || 0)));
    const { m, c } = xs[0], top = Math.max(...xs.map(x => (fin(x.c.p) ? x.c.p : 0))), L2 = { sp: b.sp, game: b.game, pick: c.pick, price: c.price, p: top, start: b.start, hit: c.hit }, X = legState(L2), q = X.st === 'live' ? liveQ(L2) : null;
    return `<div class="bp bp-${X.st}">${X.st !== 'o' ? `<span class="mkk ${X.st}">${markOf(X.st)}</span>` : ''}<span class="bp-pk">${esc(bigOf(b.sp, b.game, c.pick))}${c.price != null ? ' ' + esc(odds(c.price)) : ''}</span>${fcBadge(fcAt(b.sp, m, c.s, c.pick, c.price))}${q != null ? `<span class="bp-p lvq ${q >= top ? 'up' : 'dn'}">${pct(q)}% live</span>` : X.st === 'w' ? '<span class="bp-p g w">Hit</span>' : X.st === 'l' ? '<span class="bp-p g l">Missed</span>' : ''}${xs.map(tag).join('')}</div>`; }).join('')}</div>`;
}
/* the Forecast for every kind of bet on one game (the open game): what each emoji on its picks means, with the week behind it */
function fcGameHtml(b) {
  if (!b) return ''; const seen = new Map();
  const add = f => { if (f && !seen.has(f.k)) seen.set(f.k, f); };
  for (const p of b.picks || []) add(pickFc(b, p));
  for (const m of ['ml', 'spread', 'total']) for (const c of (b.calls || {})[m] || []) add(fcAt(b.sp, m, c.s, c.pick, c.price));
  const L = [...seen.values()].sort((x, y) => (y.lv ?? -9) - (x.lv ?? -9)); if (!L.length) return '';
  return `<div class="g-sec"><h4>🌦 The Forecast</h4><p class="g-note">How each kind of bet on this game has paid the last 7 days at the real prices, every character’s picks counted once.</p><ul class="fcl">${L.map(f => { const W = fcW(f);
    return `<li class="${W ? (f.lv >= 1 ? 'up' : f.lv <= -2 ? 'dn' : '') : 'zz'}"><span class="fci">${W ? W[0] : '💤'}</span><span><b>${esc(fcLab(f.k))}</b> ${W ? W[1] : 'too few picks this week to say'}${f.tr ? (f.tr > 0 ? ' · ↑ rising' : ' · ↓ sliding') : ''}<small>${fcWk(f)} · 30 days ${+f.w30 || 0}–${+f.l30 || 0}, ${u1(f.u30)}</small></span></li>`; }).join('')}</ul></div>`;
}
const BF0 = { win: 'up', tier: 'all', bt: 'all', ch: 'all', cf: 0, say: 'all', lane: '', fc: 'all', up: 'all', fav: 'all' };
const okWin = (g, w) => w === 'all' || (w === 'up' ? !g.over : winOf(g.t) === w);
/* a saved filter that no longer fits the board (an old value, a character not on it, a #1 category not on this sheet) drops back */
function bfFix(B, games, F) {
  if (!BTS.some(([k]) => k === F.bt)) F.bt = 'all';
  F.cf = F.cf === TOP_CF ? TOP_CF : CONF.some(([k]) => k === +F.cf) ? +F.cf : 0;
  if (F.say !== 'top') { F.say = 'all'; F.lane = ''; }
  if (F.up !== 'win') F.up = 'all';
  if (F.fav !== 'on') F.fav = 'all';
  if (!B || !B.fc || !FCF.some(([k]) => k === F.fc)) F.fc = 'all';
  if (F.ch !== 'all' && !(B && B.cast && Object.prototype.hasOwnProperty.call(B.cast, F.ch))) F.ch = 'all';
  if (F.lane && !games.filter(g => okWin(g, F.win)).some(g => callsOf(g.b, F, 'lane').some(({ c }) => c.r.lab === F.lane))) F.lane = '';
  return F; }
function filterBarHtml(B, games, F) {
  bfFix(B, games, F);
  const heavy = B.heavy || -500, cnt = f => games.filter(f).length, cm = callsMode(F);
  const passT = (g, t) => (g.b ? g.b.picks : []).some(p => pickOkB(g.b, p, { ...F, tier: t }, heavy));
  const chip = (k, v, lab, n, cls = '', tog = false) => `<button type="button" class="${cls}" data-act="bf" data-k="${k}" data-v="${esc(v)}"${tog ? ' data-tog="1"' : ''} aria-pressed="${String(F[k]) === String(v)}">${lab}${n != null ? ` <span class="n">${n}</span>` : ''}</button>`;
  const okW = okWin;
  const inW = games.filter(g => okW(g, F.win));
  const nCalls = F2 => inW.filter(g => callsOf(g.b, F2).length).length, nPicks = F2 => inW.filter(g => (g.b ? g.b.picks : []).some(p => pickOkB(g.b, p, F2, heavy))).length;
  const cut10 = F.cf === TOP_CF ? S.cfCut : cfCutOf(inW, F), nTop = cut10 == null ? 0 : inW.filter(g => callsOf(g.b, { ...F, cf: 0 }).some(({ c }) => fin(c.p) && +c.p >= cut10 - 1e-9)).length, topTxt = cut10 == null ? '' : ` in the <b>top 10% most confident</b> (${Math.round(cut10 * 100)}%+ sure)`;
  const cast = Object.entries(B.cast || {}).sort((a, b) => String(a[1].name).localeCompare(b[1].name));
  /* 👑 today's #1s on this sheet: who leads which kind of bet and how many calls it has in it; tap one for every one of them */
  let tops = '', note = '';
  if (F.say === 'top') { const M = new Map(); for (const g of inW) for (const { c } of callsOf(g.b, F, 'lane')) { const o = M.get(c.r.lab) || { v: c.v, lab: c.r.lab, r: c.r, n: 0 }; o.n++; M.set(c.r.lab, o); }
    const L = [...M.values()].sort((x, y) => (y.lab === F.lane) - (x.lab === F.lane) || y.n - x.n || x.lab.localeCompare(y.lab));   /* the one you picked sits up front, in view */
    if (L.length) tops = `<div class="seg tight tops" role="group" aria-label="Today’s number ones">${chip('lane', '', 'All #1s', L.reduce((s, o) => s + o.n, 0))}${L.map(o => chip('lane', o.lab, `👑 ${esc(castOf(o.v).name)} · ${esc(o.lab)}`, o.n)).join('')}</div>`;
    const o = F.lane && M.get(F.lane);
    if (o) note = `👑 <b>${esc(castOf(o.v).name)}</b> is #1 in ${esc(o.lab)}${o.r.w != null ? ` (${o.r.w}–${o.r.l}, ${u1(o.r.u)})` : ''}. Every ${esc(o.lab)} call it has on this sheet${+F.cf ? ` at ${+F.cf}%+` : ''}: ${o.n}.`; }
  const upTxt = F.up === 'win' ? `, only from characters with a <b>winning record and up units</b> in that kind of bet (${UP_MIN}+ graded there)` : '';
  if (cm && !note) note = F.say === 'top' ? `Only the calls from the character ranked #1 in each kind of bet (it has the say)${F.ch !== 'all' ? `, from <b>${esc(castOf(F.ch).name)}</b>` : ''}${+F.cf ? `, at <b>${+F.cf}%+</b> sure` : ''}${F.cf === TOP_CF ? ',' + topTxt : ''}${upTxt}. Tap a 👑 above for every pick it has in that kind of bet.`
    : `The characters’ own calls${F.ch !== 'all' ? ` from <b>${esc(castOf(F.ch).name)}</b>` : ''}${+F.cf ? ` at <b>${+F.cf}%+</b> sure` : ''}${F.cf === TOP_CF ? topTxt : ''}${upTxt}.${F.up === 'win' ? ' Each one’s record in that kind of bet rides with its name.' : ''} 👑 #1 in that kind of bet · 🧊 the worst.`;
  if (F.fav === 'on') note = favNote(inW, F);
  if (cm && !F.lane) note += ' Strength chips are for the desk’s colored picks.';
  S.bfNote = note;
  return `<div class="bf">
    <div class="seg tight" role="group" aria-label="View">${chip('view', 'time', '🕒 By time')}${chip('view', 'league', 'By league')}</div>
    <div class="seg tight" role="group" aria-label="Start time">${WINS.map(([w, l]) => chip('win', w, l, cnt(g => okW(g, w)))).join('')}</div>
    <div class="seg tight${cm ? ' dim' : ''}" role="group" aria-label="Pick strength">${TIERS.map(([t, l]) => chip('tier', t, l, t === 'all' ? inW.length : inW.filter(g => passT(g, t)).length, 't-' + t)).join('')}</div>
    <div class="seg tight" role="group" aria-label="Bet type">${BTS.map(([k, l]) => chip('bt', k, l, k === 'all' ? null : cm ? nCalls({ ...F, bt: k }) : inW.filter(g => (g.b ? g.b.picks : []).some(p => btOk(k, p, heavy) && pickOkB(g.b, p, { ...F, bt: 'all' }, heavy))).length)).join('')}</div>
    ${cast.length ? `<div class="bf-ch2"><label class="bf-sel${F.ch !== 'all' ? ' on' : ''}"><span class="sr">Character</span><select data-change="bfch"><option value="all">Every character</option>${cast.map(([v, c]) => `<option value="${esc(v)}"${F.ch === v ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="bf-sel${+F.cf || F.cf === TOP_CF ? ' on' : ''}"><span class="sr">How sure the character is</span><select data-change="bfcf">${CONF.map(([v, l]) => `<option value="${v}"${F.cf !== TOP_CF && +F.cf === v ? ' selected' : ''}>${v ? `${l} sure · ${nCalls({ ...F, cf: v })}` : l}</option>`).join('')}<option value="${TOP_CF}"${F.cf === TOP_CF ? ' selected' : ''}>🎯 Top 10% most confident · ${nTop}</option></select></label></div>` : ''}
    <div class="seg tight" role="group" aria-label="Number ones, winning and up, the most confident and the Forecast">${chip('say', 'top', '👑 #1s only', nCalls({ ...F, say: 'top', lane: '' }), 't-say', true)}${chip('up', 'win', '💰 Winning & up', nCalls({ ...F, up: 'win' }), 't-up', true)}${chip('fav', 'on', '⭐ My favs', nCalls({ ...F, fav: 'on' }), 't-fav', true)}${chip('cf', TOP_CF, '🎯 Top 10% sure', nTop, 't-top', true)}${B.fc ? FCF.map(([v, l]) => chip('fc', v, l, cm ? nCalls({ ...F, fc: v }) : nPicks({ ...F, fc: v }), 'f-' + v, true)).join('') : ''}</div>
    ${tops}${note ? `<p class="bf-note">${note}</p>` : ''}
    ${Object.keys(BF0).some(k => String(F[k] ?? BF0[k]) !== String(BF0[k])) ? '<button type="button" class="bf-reset" data-act="bfreset">Show everything</button>' : ''}</div>`;
}
/* the VIP lists, character pages and parlays: no heavy moneyline goes on screen (graded records stay as they are) */
function noHeavy(F) {
  if (!F || F.beta === false) return F;
  const hv = x => x && !x.hidden && x.price != null && isFinite(+x.price) && +x.price <= HEAVY && (x.m === 'ml' || /\bML$/i.test(String(x.pick || '').trim()));
  const live = x => x && x.hit == null;
  try {
    const V = F.vip ? { ...F.vip } : null;
    if (V) { if (Array.isArray(V.top10)) V.top10 = V.top10.filter(x => !(live(x) && hv(x)));
      if (V.banker && (V.banker.legs || []).some(x => live(x) && hv(x))) V.banker = null;
      if (Array.isArray(V.parlays)) V.parlays = V.parlays.filter(P => !(P.legs || []).some(x => live(x) && hv(x))); }
    const C = Array.isArray(F.characters) ? F.characters.map(c => ({ ...c, picks: (c.picks || []).filter(x => !(x.kind !== 'prop' && live(x) && hv(x))) })) : F.characters;
    return { ...F, vip: V || F.vip, characters: C };
  } catch { return F; }
}
/* v50 · a game the daily sheet skipped (it keeps the 14 likeliest college games a sport) still shows its line on the right: rebuilt
   from the prices on the desk's own calls, the same book lines the picks use. Display only — D$ still needs the sheet's full line. */
function lnFromBoard(b) { if (!b || !b.calls) return null; const [A, H] = String(b.game || '').split('@'); const C = b.calls; let mlA = null, mlH = null, fav = '', line = null, tot = null;
  for (const c of C.ml || []) { const m = String(c.pick || '').match(/^(\S+) ML$/); if (!m || !fin(c.price)) continue; if (m[1] === A) mlA = c.price; else if (m[1] === H) mlH = c.price; }
  for (const c of C.spread || []) { const m = String(c.pick || '').match(/^(\S+)\s+([+\-−]?\d+(?:\.\d+)?)$/); if (!m) continue; const v = +m[2].replace('−', '-'); if (!fin(v)) continue;
    if (v === 0) { line = 0; fav = ''; } else { line = Math.abs(v); fav = v < 0 ? m[1] : (m[1] === A ? H : A); } break; }
  for (const c of C.total || []) { const m = String(c.pick || '').match(/^(?:Over|Under)\s+(\d+(?:\.\d+)?)$/i); if (m) { tot = +m[1]; break; } }
  if (line == null && tot == null && mlA == null && mlH == null) return null;
  return { fav, line, tot, mlA, mlH }; }
function lnText(L, g) { if (!L) return ''; let s = '';
  if (L.line != null && L.fav) s = `${esc(L.fav)} −${L.line}`; else if (L.line === 0) s = 'Pick’em';
  else if (fin(L.mlH) && fin(L.mlA)) s = `${esc(L.mlH < L.mlA ? g.h.ab : g.a.ab)} ${esc(odds(Math.min(L.mlH, L.mlA)))}`;
  else if (fin(L.mlH) || fin(L.mlA)) { const home = fin(L.mlH), p = home ? L.mlH : L.mlA; s = `${esc(home ? g.h.ab : g.a.ab)} ${esc(odds(p))}`; }
  return s + (L.tot != null ? `<small>O/U ${L.tot}</small>` : ''); }
/* v65 · Nov 24, Chris ("Something is off", next to Kent State–Wyoming and EMU–Kennesaw State hoops lines): the 6 PM KENT @ EMU row was
   tonight's MAC football game, but a row sorted by time never said which sport it was, and both schools also played basketball that
   night. In the time view every row carries its sport under the clock. */
const SP_TAG = { nfl: '🏈 NFL', ncaaf: '🏈 CFB', nba: '🏀 NBA', ncaab: '🏀 CBB', nhl: '🏒 NHL', mlb: '⚾ MLB' };
function gameHtml(g, i) {
  const L = liveOf({ sp: g.sp, game: `${g.a.ab}@${g.h.ab}` }), open = S.openGame === g.k, on = openPickOn(g), b = g.b, F = S.bf, heavy = (boardOf() || {}).heavy || -500;
  const spt = S.slTime && SP_TAG[g.sp] ? `<span class="g-sp" title="${esc(LEAGUE[g.sp] || '')}">${SP_TAG[g.sp]}</span>` : '';
  const t = L && L.state === 'in' ? `<div class="g-t live">Live<br>${esc(L.detail || '')}${spt}</div>` : L && L.state === 'post' ? `<div class="g-t">Final${spt}</div>` : `<div class="g-t">${esc(clock(g.t)).replace(' ', '<br>')}${spt}</div>`;
  const side = (x, sc) => `<div class="tm"><span class="rk">${x.rk ? x.rk : ''}</span><span class="nm">${esc(x.nick || x.ab)}</span><span class="rc">${x.w + x.l ? `${x.w}-${x.l}` : ''}</span>${sc != null ? `<span class="sc">${sc}</span>` : ''}</div>`;
  const live = L && L.state !== 'pre';
  const LN = g.ln || lnFromBoard(g.b), ln = `<div class="g-ln">${lnText(LN, g)}</div>`;
  let more = '';
  if (open) {
    const nm = x => esc(x.nick || x.ab), rows = [];
    if (g.a.l5 || g.h.l5) rows.push(['Last five', [g.a, g.h].filter(x => x.l5).map(x => `<span class="l5">${nm(x)} ${pips(x.l5)}</span>`).join('')]);
    const stk = [g.a, g.h].filter(x => x.st).map(x => `${nm(x)} ${x.st[0] === 'W' ? 'won' : 'lost'} ${esc(x.st.slice(1))} straight`); if (stk.length) rows.push(['Streaks', stk.join(', ')]);
    if (fin(g.a.pf) && fin(g.h.pf)) rows.push(['Scoring', `${nm(g.a)} ${g.a.pf} for, ${g.a.pa} against. ${nm(g.h)} ${g.h.pf} for, ${g.h.pa} against.`]);
    if (LN && fin(LN.mlA) && fin(LN.mlH)) rows.push(['Moneyline', `${nm(g.a)} ${esc(odds(LN.mlA))}, ${nm(g.h)} ${esc(odds(LN.mlH))}`]);
    if (g.mkt) rows.push([g.mkt.src === 'markets' ? 'Prediction markets' : 'Public model', `${g.mkt.pct}% ${esc(g.mkt.ab === g.h.ab ? g.h.nick || g.h.ab : g.a.nick || g.a.ab)}`]);
    if (g.read) rows.push(['Projected score', `${nm(g.a)} ${g.read.a}, ${nm(g.h)} ${g.read.h}`]);
    if ((g.mv || []).length) rows.push(['Line moves', esc(g.mv.join('; ').replace(/-/g, '−'))]);
    if (g.venue) rows.push(['Where', esc(g.venue)]);
    if (g.note) rows.push(['In the news', esc(g.note)]);
    const bp = b ? boardPicksHtml(b, F, heavy, true) : '', wo = b ? whoOnHtml(b) : '';
    more = `<div class="g-more">${ddBtns(g)}${bp ? `<div class="g-sec"><h4>The desk’s colored picks</h4>${bp}</div>` : ''}${wo ? `<div class="g-sec"><h4>Who’s with it, who’s against it</h4><p class="g-note">Every character’s call, how sure it is${g.b && g.b.sc ? ' and the final score it calls' : ''}. 👑 marks the character ranked #1 in that kind of bet (it has the say); 🧊 marks the worst (it shouldn’t have one).</p>${wo}</div>` : ''}${pbxSection(g, b, castOf, propsAll)}${b && b.half ? `<div class="g-sec"><h4>The ${halfTag(b.sp)}</h4><p class="g-note">Every character’s ${halfTag(b.sp)} call from its own read, with its record on that kind of bet. None is official until a character proves it there: 20+ graded, 57%+, in profit and 70% sure.</p>${halfOnHtml(b)}</div>` : ''}${fcGameHtml(b)}${rows.length ? `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : ''}
      ${g.q && g.q.title ? `<div class="ask"><b>${esc(g.q.title)}</b><span>${esc((g.q.opts || []).join(' or '))}? Make your case in the members’ chat.</span><button type="button" class="btn foil" data-go="chat">Open the chat</button></div>` : ''}</div>`;
  }
  return `<div class="game ${(i || 0) % 2 ? 'zb' : 'za'}${open ? ' g-open' : ''}${b && b.picks && b.picks.length ? ' g-has' : ''}"><button type="button" data-act="game" data-k="${esc(g.k)}" aria-expanded="${open}">${t}
    <div class="g-teams">${side(g.a, live ? L.a : null)}${side(g.h, live ? L.h : null)}${on ? `<span><span class="star">On today’s card: ${esc(readPick(on).big)} ${esc(odds(on.price))}</span></span>` : ''}</div>${ln}</button>${b && !open ? `<div class="g-bp" data-act="game" data-k="${esc(g.k)}">${callsMode(F) ? callRowsHtml(b, F) : boardPicksHtml(b, rowF(F), heavy, false)}${halfRowHtml(b, F)}</div>` : ''}${L && L.id && L.state !== 'pre' ? `<button type="button" class="g-gc${L.state === 'in' ? ' live' : ''}" data-go="gc=${esc(g.sp)}:${esc(L.id)}">📺 Gamecast${L.state === 'in' ? ' · live' : ' · every play'}</button>` : ''}${open ? '' : ddRow(g)}${more}</div>`;
}
/* the rows with no filter on show the strongest colored picks (unanimous, supreme, strong); any strength, bet type or Forecast filter shows what passes it */
/* v64 · Nov 23, Chris: "I also think the pick bars should be visible before a game expands". Every colored pick shows on its game's row
   (the filters still narrow them); the row used to show only unanimous, supreme and strong until the game was opened. */
const rowF = F => F;
function viewSlate() {
  const el = $('#v-slate'), SL = S.slate;
  if (!SL) { el.innerHTML = `<h1 class="title">The sheet</h1>${S.slateErr ? '<div class="paper blank"><b>The sheet isn’t in yet</b><p>Lines and rankings refresh every hour. Check back in a bit.</p></div>' : '<div class="shimmer"></div>'}${footHtml()}`; return; }
  const today = deskDay(), days = SL.days.filter(d => d.d >= today); const list = days.length ? days : SL.days;
  if (S.slateDay >= list.length) S.slateDay = 0;
  const D = list[S.slateDay], label = d => (d === today ? 'Today' : d === deskDay(Date.now() + 864e5) ? 'Tomorrow' : shortDay(d));
  const sps = ORDER.filter(sp => D.games.some(g => g.sp === sp)); if (S.slateSp !== 'all' && !sps.includes(S.slateSp)) S.slateSp = 'all';
  /* the board rides on top of the sheet: each game gets the desk's picks and calls, and board games the sheet skipped join it */
  /* v52 · a LITE sheet entry (a college game past the 14 worth a look) isn't listed on its own: it hands its real line to the board's row
     for that game, so its spread and total play in D$ even when the moneyline is off the board */
  const B = boardOf(), BF = S.bf, heavy = (B && B.heavy) || -500; let all = D.games.filter(g => !g.lite).map(g => ({ ...g }));
  const LITE = new Map(D.games.filter(g => g.lite).map(g => [bKey(g.sp, g.a.ab, g.h.ab) + '|' + D.d, g]));
  if (B) {
    const M = boardIndex(), used = new Set();
    /* (v61 · a board game filed the other way round from the slate's — ESPN re-filed a neutral-site game — is still that game) */
    for (const g of all) { const k = bKey(g.sp, g.a.ab, g.h.ab) + '|' + D.d, kr = bKey(g.sp, g.h.ab, g.a.ab) + '|' + D.d, kk = M.has(k) ? k : !used.has(kr) && M.has(kr) && !all.some(o => o !== g && bKey(o.sp, o.a.ab, o.h.ab) + '|' + D.d === kr) ? kr : null;
      if (kk) { g.b = M.get(kk); used.add(kk); } }
    for (const [k, b] of M) { if (used.has(k) || b.day !== D.d) continue; const L = LITE.get(k); if (L) { all.push({ ...L, a: { ...L.a, nick: L.a.nick || teamName(b.sp, L.a.ab) }, h: { ...L.h, nick: L.h.nick || teamName(b.sp, L.h.ab) }, b }); continue; }
      const [a, h] = String(b.game).split('@'), tm = x => ({ ab: x, nick: teamName(b.sp, x), w: 0, l: 0 });
      all.push({ sp: b.sp, k: 'b|' + k, t: ms(b.start), a: tm(a), h: tm(h), b }); }
    for (const g of all) g.over = overOf(g.sp, `${g.a.ab}@${g.h.ab}`, g.t, g.b && g.b.st);
    for (const sp of ORDER) if (!sps.includes(sp) && all.some(g => g.sp === sp)) sps.push(sp);
    sps.sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y));
  }
  const bOn = !!(B && all.some(g => g.b));
  const inSp = all.filter(g => S.slateSp === 'all' || g.sp === S.slateSp);
  if (bOn) bfFix(B, inSp, BF);
  S.cfCut = bOn && BF.cf === TOP_CF ? cfCutOf(inSp.filter(g => okWin(g, BF.win)), BF) : null;
  const cm = bOn && callsMode(BF);
  const okG = g => { if (!bOn) return true;
    if (!okWin(g, BF.win)) return false;
    if (cm) return callsOf(g.b, BF).length > 0;
    if (BF.tier !== 'all' || BF.bt !== 'all' || BF.fc !== 'all') return !!(g.b && g.b.picks.some(p => pickOkB(g.b, p, BF, heavy)));
    return true; };
  const games = inSp.filter(okG).sort((x, y) => x.t - y.t || ORDER.indexOf(x.sp) - ORDER.indexOf(y.sp));
  const slotHead = gs => { const P = cm ? [] : gs.flatMap(g => g.b ? g.b.picks.filter(p => pickOkB(g.b, p, BF, heavy)) : []), n = t => P.filter(p => p.tier === t).length, u = P.filter(p => p.unan).length;
    const nc = cm ? gs.reduce((s, g) => s + callsOf(g.b, BF).length, 0) : 0, crowns = cm ? gs.reduce((s, g) => s + callsOf(g.b, BF).filter(({ c }) => c.r && c.r.say === 'top').length, 0) : 0;
    const st = gs.every(g => g.over) ? ' · final' : gs.some(g => { const L = liveOf({ sp: g.sp, game: `${g.a.ab}@${g.h.ab}` }); return L && L.state === 'in'; }) ? ' · live' : '';
    return `<div class="lg slot"><span>🕒 ${esc(clock(gs[0].t))}${st}</span><small>${gs.length} game${gs.length === 1 ? '' : 's'} · ${[...new Set(gs.map(g => LEAGUE[g.sp]))].join(' · ')}${u ? ` · <b class="c-unan">★ ${u} unanimous</b>` : ''}${n('supreme') ? ` · <b class="c-supreme">${n('supreme')} supreme</b>` : ''}${n('strong') ? ` · <b class="c-strong">${n('strong')} strong</b>` : ''}${nc ? ` · <b>${nc} call${nc === 1 ? '' : 's'}</b>` : ''}${crowns && BF.say !== 'top' ? ` · <b class="c-say">👑 ${crowns}</b>` : ''}</small></div>`; };
  let body;
  if (bOn && BF.view === 'time') { const T = new Map(); for (const g of games) { const k = fin(g.t) ? g.t : 0; if (!T.has(k)) T.set(k, []); T.get(k).push(g); }
    S.slTime = true; body = [...T.values()].map(gs => slotHead(gs) + gs.map(gameHtml).join('')).join(''); S.slTime = false; }
  else body = sps.filter(sp => S.slateSp === 'all' || sp === S.slateSp).map(sp => { const gs = games.filter(g => g.sp === sp); return gs.length ? `<div class="lg">${esc(LEAGUE[sp])}, ${gs.length} game${gs.length === 1 ? '' : 's'}</div>${gs.map(gameHtml).join('')}` : ''; }).join('');
  if (bOn && !body) body = `<div class="blank"><b>No games match these filters</b><p><button type="button" class="btn line" data-act="bfreset">Show everything</button></p></div>`;
  const stale = Date.now() - SL.ts > 6 * 36e5;
  /* rankings */
  const rsps = ORDER.filter(sp => (SL.ranks[sp] || []).length); if (!rsps.includes(S.rankSp)) S.rankSp = rsps[0] || '';
  const RK = SL.ranks[S.rankSp] || [], shown = S.rankAll ? RK : RK.slice(0, 10);
  const ranks = rsps.length ? `<h2 class="h2">TheDesk Power Rankings</h2><p class="note">Margin of victory with the home edge taken out, adjusted for who each team has played. Updated every hour.</p>
    <div class="seg" role="group" aria-label="League">${rsps.map(sp => `<button type="button" data-act="ranksp" data-sp="${sp}" aria-pressed="${sp === S.rankSp}">${esc(LEAGUE[sp])}</button>`).join('')}</div>
    <div class="paper">${shown.map(x => `<div class="rank"><span class="n">${x.rk}</span><span class="t">${esc(x.name || x.ab)}<small>${x.w}-${x.l}${x.st ? `, ${x.st[0] === 'W' ? 'won' : 'lost'} ${esc(x.st.slice(1))} straight` : ''}</small></span><span>${pips(x.l5)}</span><span class="r">${x.rt > 0 ? '+' : x.rt < 0 ? '−' : ''}${Math.abs(x.rt).toFixed(1)}</span></div>`).join('')}
      ${RK.length > 10 ? `<button type="button" class="more-btn" data-act="rankall">${S.rankAll ? 'Show the top 10' : `Show all ${RK.length}`}</button>` : ''}</div>` : '';
  const FBH = bOn ? filterBarHtml(B, inSp, BF) : '', BFP = bOn ? bfPills(BF) : [];
  el.innerHTML = `<h1 class="title">${esc(label(D.d) === 'Today' ? weekday(D.d) + '’s sheet' : label(D.d) === 'Tomorrow' ? 'Tomorrow’s sheet' : shortDay(D.d))}</h1>
    <p class="lede">${bOn ? 'Every game by start time, with the desk’s colored picks. Tap a game to see which characters are with it, which are against it, and who has earned a say.' : 'Every game on the board with its line, the market’s odds and where each team sits in TheDesk Power Rankings. Tap a game for the details.'}</p>
    ${bOn && games.some(g => g.t > Date.now() + 5 * 60e3 && g.ln) ? qpDoor('Not sure what to play? The desk builds a D$ ticket from tonight’s games in one tap.') : ''}
    <div class="cols"><div><div class="seg" role="group" aria-label="Day and league">${list.map((d, i) => `<button type="button" data-act="slateday" data-i="${i}" aria-pressed="${i === S.slateDay}">${esc(label(d.d))}</button>`).join('')}
      ${sps.length > 1 ? `<button type="button" data-act="slatesp" data-sp="all" aria-pressed="${S.slateSp === 'all'}">All leagues</button>${sps.map(sp => `<button type="button" data-act="slatesp" data-sp="${sp}" aria-pressed="${sp === S.slateSp}">${esc(LEAGUE[sp])}</button>`).join('')}` : ''}</div>
    ${bOn ? fsBar('slate', BFP.length > 1 ? BFP.concat('<button type="button" class="fs-pill clear" data-act="bfclear">Clear all</button>') : BFP) + (BFP.length && S.bfNote ? `<p class="fs-note">${S.bfNote}</p>` : '') + fsSheet('slate', 'Filter the sheet', FBH, `Show ${games.length} game${games.length === 1 ? '' : 's'}`) : ''}
    <div class="paper"><div class="sheet-h"><b>${esc(shortDay(D.d))}</b><span>Lines as of ${esc(clock(SL.ts))}${stale ? ', waiting on a refresh' : ''}</span></div>
      ${bOn && B.fc ? '<p class="fc-key">🌦 <b>The Forecast</b> on each pick, that kind of bet over the last 7 days: ☀️ working · 🌤 warm · ⛅ even · 🌥 cooling · 🌧 not working · ⛈ broken</p>' : ''}
      ${games.some(g => g.t > Date.now() + 60e3 && g.ln) ? `<p class="fc-key dd-key">🎟 <b>Desk Dollars</b>: tap a price on any game that hasn’t started to put it on a ticket. ${DD_RULE}</p>` : ''}
      ${body || '<div class="blank"><b>Nothing on the board</b><p>No games with lines for this day yet.</p></div>'}
      <div class="sheet-f">The number beside a team is its Power Rank.${D.more ? ` ${D.more} more college games are on the full board; these are the ones worth a look.` : ''} Lines can move. This sheet never shows the desk’s sealed picks.</div></div></div>
    <div>${ranks}</div></div>${ddSlipBar()}${footHtml()}`;
}

/* ── character voices (v3.1.4): each call's reasons, said the way that character talks (voice.js) ── */
const cap1 = t => String(t || '').charAt(0).toUpperCase() + String(t || '').slice(1);
const nickOf = (sp, game, a) => { try { return String(bigOf(sp, game, a + ' ML')).replace(/\s+ML$/, '') || a; } catch (e) { return a; } };
const vOfName = n => { const C = (S.feed && S.feed.characters) || []; const c = C.find(x => x.name === n || x.v === n); return c ? c.v : n; };
/* v68 · an heir talks like its family (its kind and its parents), so the voice gets them from the roster */
let VMETA = null;
const voiceMeta = v => { const F = S.feed; if (!VMETA || VMETA.f !== F) VMETA = { f: F, m: new Map(((F && F.characters) || []).filter(c => c.kid).map(c => [c.v, { arch: c.kid.arch, a: c.kid.a, b: c.kid.b, creed: c.kid.creed }])) }; return VMETA.m.get(v) || null; };
const voiceOf = (v, p, idx) => { try { return say(v, p, idx, deskDay(), a => nickOf(p.sp, p.game, a), voiceMeta(v)); } catch (e) { return p.note || ''; } };
/* ── the open beta: the whole card, and every character's say on each pick ── */
const vipBadge = () => (S.feed && S.feed.beta ? '<span class="vipbadge">VIP · free in beta</span>' : '<span class="vipbadge">VIP</span>');
function callsHtml(calls, x = {}) {
  const L = (calls || []).filter(c => c && c.who); if (!L.length) return '';
  const w = L.filter(c => c.with), a = L.filter(c => !c.with);
  const row = (c, i) => `<li class="${c.with ? 'on' : 'off'}"><span class="who">${esc(c.who)}${c.official ? ' <em>official</em>' : ''}</span><span class="cp">${c.p != null ? pct(c.p) + '%' : ''}</span>
    <span class="nt">${c.with ? '' : `On ${esc(c.pick ? bigOf(x.sp, x.game, c.pick) : 'the other side')}. `}${esc(voiceOf(vOfName(c.who), { sp: x.sp, ...c, game: c.game || x.game || '' }, i))}</span></li>`;
  return `<details class="calls"><summary><span>Every character on it</span><small>${w.length} with · ${a.length} against</small></summary><ul>${[...w, ...a].map(row).join('')}</ul></details>`;
}
/* ── player props live on the phone too (Chris, Nov 15: "Do that!"): the page pulls ESPN's box score for every game with a prop on it,
   reads the player's line, grades the leg the moment it clears (or the game ends), and moves the chance with what's left of the game */
S.box = {};
const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[.'’]/g, '').replace(/\b(jr|sr|ii|iii|iv)\b/g, '').replace(/\s+/g, ' ').trim();
function parseProp(pick) {
  const s = String(pick || '').replace(/\s*\([^)]*\)\s*$/, '').trim(); let m;
  if ((m = s.match(/^(.+?)\s+(\d+(?:\.\d+)?)\+\s+(.+)$/))) { const t = Math.ceil(+m[2]); return { name: m[1], stat: m[3], t, show: +m[2], under: false }; }
  if ((m = s.match(/^(.+?)\s+(over|under|o|u)\s+(\d+(?:\.\d+)?)\s+(.+)$/i))) { const L = +m[3], under = /^u/i.test(m[2]); return { name: m[1], stat: m[4], t: Math.floor(L) + 1, u: Math.ceil(L) - 1 + (L % 1 ? 0 : 1), show: L, under }; }
  return null; }
/* the stat a prop names → the box-score key(s) it sums; null when the page can't read it (the desk's number stays) */
function statKeys(sp, stat) {
  let parts = String(stat).toLowerCase().split(/\s*\+\s*/).filter(Boolean); const unit = (parts[parts.length - 1].match(/\b(yds|yards|td|tds|touchdowns?)\b/) || [])[0];
  if (unit) parts = parts.map(c => /\b(yds|yards|td|tds|touchdowns?)\b/.test(c) ? c : c + ' ' + unit);
  const one = c => {
    if (/^nba|^ncaab/.test(sp)) return /three|3pm|3-pt|3pt/.test(c) ? 'threePointFieldGoalsMade' : /point|pts/.test(c) ? 'points' : /reb/.test(c) ? 'rebounds' : /ast|assist/.test(c) ? 'assists' : /stl|steal/.test(c) ? 'steals' : /blk|block/.test(c) ? 'blocks' : /turnover/.test(c) ? 'turnovers' : null;
    if (/^nfl|^ncaaf/.test(sp)) return /pass.*(td|touch)/.test(c) ? 'passingTouchdowns' : /rush.*(td|touch)/.test(c) ? 'rushingTouchdowns' : /(rec|receiv).*(td|touch)/.test(c) ? 'receivingTouchdowns' : /pass.*(yd|yard)/.test(c) ? 'passingYards' : /rush.*(yd|yard)/.test(c) ? 'rushingYards' : /(rec|receiv).*(yd|yard)/.test(c) ? 'receivingYards' : /rush.*att|carries/.test(c) ? 'rushingAttempts' : /complet/.test(c) ? 'completions' : /recept|^rec$|catches/.test(c) ? 'receptions' : /intercep/.test(c) ? 'interceptions' : null;
    if (sp === 'nhl') return /shot|sog/.test(c) ? 'shots' : /goal/.test(c) ? 'goals' : /assist/.test(c) ? 'assists' : /point/.test(c) ? 'pts' : /save/.test(c) ? 'saves' : /block/.test(c) ? 'blockedShots' : /hit/.test(c) ? 'hits' : null;
    if (sp === 'mlb') return /home run|\bhr/.test(c) ? 'homeRuns' : /rbi/.test(c) ? 'RBIs' : /strikeout|\bks?\b/.test(c) ? 'p_strikeouts' : /walk/.test(c) ? 'walks' : /\bruns?\b/.test(c) ? 'runs' : /\bhits?\b/.test(c) ? 'hits' : null;
    return null; };
  const ks = parts.map(one); return ks.every(Boolean) ? ks : null; }
/* ESPN summary → {players by name}; keys like "made-attempted" split, pitchers' stats kept apart (p_) */
function readBox(j) {
  const rows = [];
  for (const tm of ((j && j.boxscore && j.boxscore.players) || [])) for (const g of tm.statistics || []) {
    const keys = g.keys || [], pre = /pitch/i.test(g.name || g.type || '') ? 'p_' : '';
    for (const a of g.athletes || []) { const ath = a.athlete || {}, nm = nrm(ath.displayName || ath.fullName); if (!nm) continue;
      let r = rows.find(x => x.nm === nm); if (!r) rows.push(r = { nm, sh: nrm(ath.shortName), v: {} });
      const o = {}; keys.forEach((k, i) => { const val = (a.stats || [])[i]; if (val == null) return; const ks = String(k).split(/[-/]/), vs = String(val).split(/[-/]/);
        ks.forEach((kk, n) => { const x = parseFloat(vs[n]); if (isFinite(x)) o[pre + kk] = x; }); }); /* one group: set (MLB lists hits twice); across groups: add */
      for (const k in o) r.v[k] = (r.v[k] || 0) + o[k]; } }
  rows.forEach(r => { const v = r.v; if (v.shots == null) { const sh = v.shotsTotal != null ? v.shotsTotal : v.shotsOnGoal; if (sh != null) v.shots = sh; } if (v.goals != null || v.assists != null) v.pts = (v.goals || 0) + (v.assists || 0); });
  return rows; }
function findPlayer(rows, name) {
  const n = nrm(name), tk = n.split(' '), last = tk[tk.length - 1];
  let hit = rows.filter(r => r.nm === n || r.sh === n); if (hit.length === 1) return hit[0];
  if (tk.length >= 2 && tk[0].length <= 2) { hit = rows.filter(r => { const t = r.nm.split(' '); return t[t.length - 1] === last && t[0].startsWith(tk[0][0]); }); if (hit.length === 1) return hit[0]; }
  hit = rows.filter(r => r.nm.split(' ').slice(-1)[0] === last && r.nm.split(' ')[0] === tk[0]); return hit.length === 1 ? hit[0] : null; }
const pois = (k, mu) => { let t = Math.exp(-mu), s = 0; for (let i = 0; i <= k; i++) { s += t; t *= mu / (i + 1); } return Math.min(1, s); }; /* P(X ≤ k) */
function paceQ(sp, keys, v, P, p0, f) {
  const big = keys.some(k => /Yards$/.test(k)) || (/^nba|^ncaab/.test(sp) && (keys.length > 1 || keys[0] === 'points'));
  if (big) { const cv = keys.includes('passingYards') ? 0.3 : /^nba|^ncaab/.test(sp) ? 0.3 : 0.55;
    if (!P.under) { const mu = (P.t - 0.5) / Math.max(0.25, 1 + cv * probit(1 - p0)), Rm = mu * f, Rs = Math.max(0.5, cv * mu * Math.sqrt(f)); return 1 - ncdf((P.t - 0.5 - v - Rm) / Rs); }
    const mu = (P.u + 0.5) / Math.max(0.25, 1 + cv * probit(p0)), Rm = mu * f, Rs = Math.max(0.5, cv * mu * Math.sqrt(f)); return ncdf((P.u + 0.5 - v - Rm) / Rs); }
  /* counting stats (catches, TDs, shots, hits…): Poisson, the full-game rate backed out of the pre-game chance */
  const tail = mu => P.under ? pois(P.u, mu) : 1 - pois(P.t - 1, mu); let lo = 0.01, hi = 80;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; ((tail(mid) < p0) !== P.under) ? lo = mid : hi = mid; }
  const mu = (lo + hi) / 2 * f; return P.under ? pois(P.u - v, mu) : 1 - pois(P.t - 1 - v, mu); }
/* where a prop stands right now on this phone: {v, show, under, q, st: hit | miss | live}; null → the desk's numbers */
function propNow(l) {
  const P = parseProp(l.pick); if (!P || !l.game) return null; const lv = liveOf(l); if (!lv || lv.state === 'pre' || !lv.id) return null;
  const B = S.box[`${l.sp}|${lv.id}`], keys = B && statKeys(l.sp, P.stat); if (!B || !keys) return null;
  if (!keys.every(k => B.rows.some(x => x.v[k] != null))) return null; /* a stat this box doesn't carry: never read it as a zero */
  const r = findPlayer(B.rows, P.name); if (!r) return null; const v = keys.reduce((a, k) => a + (r.v[k] || 0), 0), o = { v, show: P.show, under: P.under, plus: /\+/.test(String(l.pick)) };
  if (!P.under && v >= P.t) return { ...o, q: 1, st: 'hit' }; if (P.under && v > P.u) return { ...o, q: 0, st: 'miss' };
  if (lv.state === 'post' && B.final) return { ...o, q: P.under ? 1 : 0, st: P.under ? 'hit' : 'miss' };
  const p0 = l.p > 0 && l.p < 1 ? l.p : impP(l.price); if (p0 == null) return { ...o, q: l.q != null ? l.q : null, st: 'live' };
  return { ...o, q: Math.max(0.01, Math.min(0.99, paceQ(l.sp, keys, v, P, Math.min(0.97, Math.max(0.03, p0)), lv.state === 'post' ? 0.01 : keys.some(k => /^p_/.test(k)) ? Math.max(0.02, (fracLeft(lv, l.sp) * 9 - 3) / 6) : fracLeft(lv, l.sp)))), st: 'live' }; } /* a starter's line: about six innings, not nine */
async function boxes(legs) {
  const want = new Map(); for (const l of legs) { if (!parseProp(l.pick) || !l.game) continue; const lv = liveOf(l); if (!lv || !lv.id || lv.state === 'pre' || !ESPN[l.sp]) continue;
    const k = `${l.sp}|${lv.id}`, B = S.box[k], sig = [lv.a, lv.h, lv.period, lv.clock, lv.detail, lv.state].join('|');
    /* a new box only when the game moved (score, clock, inning) or a minute passed — finals once */
    if (B && (B.final || (B.sig === sig && Date.now() - B.at < 60e3))) continue; want.set(k, { sp: l.sp, id: lv.id, post: lv.state === 'post', sig }); }
  await Promise.all([...want].map(async ([k, w]) => { try {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 8000); const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${ESPN[w.sp]}/summary?event=${encodeURIComponent(w.id)}&_=${Math.floor(Date.now() / 15e3)}`, { cache: 'no-store', signal: ac.signal }).finally(() => clearTimeout(to)); if (!r.ok) return;
    S.box[k] = { at: Date.now(), final: w.post, sig: w.sig, rows: readBox(await r.json()) }; } catch { /* box scores are a nicety */ } })); }
/* a ticket leg as this phone sees it: graded the moment ESPN says so, props carrying their live stat */
function effLeg(l) {
  if (!l || !l.game || l.st === 'hit' || l.st === 'miss' || l.st === 'push') return l;
  const P = propNow(l); if (P) return { ...l, st: P.st === 'live' ? 'live' : P.st, prog: { v: P.v, t: P.show, d: P.under ? 'under' : 'atleast' }, ph: P };
  if (!parseProp(l.pick)) { const g = liveGrade({ sp: l.sp, game: l.game, pick: l.pick }); if (g.push) return { ...l, st: 'push' }; if (g.hit != null) return { ...l, st: g.hit ? 'hit' : 'miss' }; }
  return l; }
function effTicket(t) { const legs = (t.legs || []).map(effLeg), miss = legs.some(l => l.st === 'miss'), done = legs.every(l => l.st === 'hit' || l.st === 'push');
  return { ...t, legs, hit: legs.filter(l => l.st === 'hit').length, res: miss ? 'lost' : done && legs.length ? 'cashed' : legs.some(l => l.st !== 'open') ? 'live' : t.res }; }
/* ── live chances on the viewer's own phone (Chris, Nov 15: "I need that incorporated where it doesn't rely on my app to update it").
   The desk publishes each leg's pre-game chance; the page moves it with the live score: the margin (or the total so far) against what's
   left of the game, the usual win-probability way — so the % updates with every score refresh, app open or not. */
const LIVE_SD = { nfl: [13.5, 13.5], ncaaf: [16, 17], nba: [12, 18.5], ncaab: [10.8, 15.5], nhl: [2.3, 2.3], mlb: [4.3, 4.3] };
const GAME_Q = { nfl: [4, 15], ncaaf: [4, 15], nba: [4, 12], ncaab: [2, 20], nhl: [3, 20] };
const ncdf = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; };
function probit(p) { p = Math.min(0.999, Math.max(0.001, p)); const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742], pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
function fracLeft(lv, sp) { if (!lv || lv.state === 'pre') return 1; if (lv.state === 'post') return 0.001; const per = Math.max(1, lv.period || 1), Q = GAME_Q[sp];
  if (Q) { const [np, len] = Q; if (per > np) return 0.03; const left = lv.clock != null ? lv.clock / 60 : len / 2; return Math.max(0.01, Math.min(1, ((np - per) * len + left) / (np * len))); }
  if (sp === 'mlb') { const d = String(lv.detail || '').toLowerCase(); let half = (per - 1) * 2 + (/bot/.test(d) ? 1.5 : /mid/.test(d) ? 1 : /end/.test(d) ? 2 : 0.5); return Math.max(0.01, Math.min(1, (18 - Math.min(17.9, half)) / 18)); }
  return 0.5; }
const impP = pr => (pr == null || !isFinite(+pr) ? null : +pr < 0 ? -pr / (-pr + 100) : 100 / (+pr + 100));
/* a leg's chance right now: settled → 1/0, live → moved by the score, not started → the pre-game number; props keep the desk's */
function liveQ(l) {
  const p0 = l.p > 0 && l.p < 1 ? l.p : impP(l.price); if (p0 == null) return l.q != null ? l.q : null;
  const lv = l.game ? liveOf(l) : null; if (!lv || lv.state !== 'in' || lv.a == null || isNaN(lv.a)) return l.q != null ? l.q : p0;
  if (l.prop || l.player || parseProp(l.pick)) { const P = propNow(l); return P && P.q != null ? P.q : l.q != null ? l.q : p0; }
  if (/\b(1H|2H|Q[1-4]|P[1-3]|F5|1st|2nd|first|half|period|inning)\b/i.test(String(l.pick || '') + ' ' + String(l.mkt || ''))) return l.q != null ? l.q : p0; /* part-game legs: the desk's number */
  const sp = l.sp, S = LIVE_SD[sp] || [10, 10], f = fracLeft(lv, sp), pc = Math.min(0.99, Math.max(0.01, p0)), A = +lv.a, H = +lv.h, pick = String(l.pick || '').trim(); let m;
  if ((m = pick.match(/^(over|under)\s+([\d.]+)/i))) { const X = +m[2], over = /over/i.test(m[1]), T = A + H; if (T > X) return over ? 1 : 0;
    const tau = X + S[1] * probit(over ? pc : 1 - pc), po = ncdf((T + tau * f - X) / (S[1] * Math.sqrt(f))); return over ? po : 1 - po; }
  if ((m = pick.match(/^(\S+)\s+(ML|[+-]?\d+(?:\.\d+)?)\b/i))) { const [aw, hm] = String(l.game).split('@'), tm = m[1].toUpperCase();
    const side = tm === String(hm).toUpperCase() ? 'home' : tm === String(aw).toUpperCase() ? 'away' : null; if (!side) return l.q != null ? l.q : p0;
    const L = /ml/i.test(m[2]) ? 0 : +m[2], Mnow = side === 'home' ? H - A : A - H, mu = S[0] * probit(pc) - L; return ncdf((Mnow + mu * f + L) / (S[0] * Math.sqrt(f))); }
  return l.q != null ? l.q : p0; }
/* ── following a ticket live (v3.0.34, Chris, Nov 15: "make the public site do these features for the picks, parlays and longshots so
   people can follow easily"): every multi-leg ticket gets a summary — its chance, "1 in N", legs live, legs to go, the next start, and a
   📡 live cash chance against the pre-game number; every leg shows its live score and clock and its live chance (was X% pre-game). */
const p1in = p => { if (!(p > 0)) return p === 0 ? '20,000+' : '—'; const n = 1 / p; return n >= 1e12 ? 'a trillion+' : n >= 1e9 ? Math.round(n / 1e9).toLocaleString('en-US') + ' billion' : Math.max(1, Math.round(n)).toLocaleString('en-US'); };   /* v88 · a ten-leg live ticket read “1 in 195,919,970,295,837,400,000,…” */ /* a 0 from the feed is a long shot rounded away, not a sure loser */
const fmtP = p => (p == null ? '—' : p < 0.0001 ? '<0.01%' : p * 100 < 1 ? (p * 100).toFixed(2) + '%' : (p * 100).toFixed(1) + '%');
function legNow(l0) { const l = l0.game ? liveGrade(l0) : l0, c = stateOf(l), lv = l.game ? liveOf(l) : null; return { l, c, lv, live: c === 'o' && !!lv && lv.state === 'in' }; }
/* v62 · Nov 23, Chris: "the final score should be displayed no matter what the final results are with the final margin of victory
   and what the team totals equaled up to" — every final reads: the score, who won and by how much, and the combined total */
const finTail = (A, H, a, h) => `${a === h ? 'tied' : `${esc(a > h ? A : H)} by ${Math.abs(a - h)}`} · total ${a + h}`;
function scoreBit(l, lv) { if (!lv || lv.state === 'pre' || lv.a == null || isNaN(lv.a)) return ''; const [A, H] = String(l.game || '').split('@');
  return lv.state === 'in' ? `<span class="lv-on">● LIVE ${esc(A)} ${lv.a}–${lv.h} ${esc(H)}${lv.detail ? ' · ' + esc(lv.detail) : ''}</span>` : `<span class="lv-fin">Final ${esc(A)} ${lv.a}–${lv.h} ${esc(H)} · ${finTail(A, H, +lv.a, +lv.h)}</span>`; }
function qBit(l, live) { if (!live) return ''; const P = parseProp(l.pick) ? propNow(l) : null, q = liveQ(l); if (q == null) return '';
  const stat = P ? `<b class="lv-stat">${P.v} ${P.under ? `(under ${P.show})` : `of ${P.plus ? P.show + '+' : P.show}`}</b> · ` : ''; const p = l.p > 0 && l.p < 1 ? l.p : impP(l.price); return `${stat}<span class="lv-q ${p == null || q >= p ? 'up' : 'dn'}">${pct(q)}% live</span>${p != null ? ` <span class="lv-was">(was ${pct(p)}%)</span>` : ''}`; }
/* ── one live/graded line for anything on the page that has a game (v3.1.2, Chris, Nov 15: "any place a game can be graded
   afterwards or is live anywhere on the app… it should be displayed what's going on"). Picks, props, board calls, parlay legs. */
function legState(l0) { const l = l0.game ? liveGrade(l0) : l0, c = stateOf(l), lv = l.game ? liveOf(l) : null;
  return { st: c === 'w' || c === 'l' || c === 'p' ? c : lv && lv.state === 'in' ? 'live' : 'o', lv, l }; }
const markOf = st => (st === 'w' ? '✓' : st === 'l' ? '✗' : st === 'p' ? '=' : st === 'live' ? '●' : '•');
function liveLine(l0) { const X = legState(l0), l = X.l, lv = X.lv; if (X.st === 'o') return '';
  if (X.st === 'live') return `<small class="lv">${scoreBit(l, lv)}${qBit(l, true) ? ' · ' + qBit(l, true) : ''}</small>`;
  const P = parseProp(l.pick) ? propNow(l) : null;
  return `<small class="lvg ${X.st}">${X.st === 'w' ? '✓ Hit' : X.st === 'l' ? '✗ Missed' : '↺ Push'}${P ? ` · ${esc((parseProp(l.pick) || {}).name || '')} had ${P.v}` : ''}${lv && lv.state === 'post' ? ' · ' + scoreBit(l, lv) : ''}</small>`; }
/* a prop off the Props board as a leg: its game from team/opponent, its line in words the box-score reader knows */
function propLeg(x) { const game = x.opp ? (x.home ? x.opp + '@' + x.team : x.team + '@' + x.opp) : '', ln = x.side === 'under' ? (Number.isInteger(+x.thr) ? +x.thr - 0.5 : +x.thr) : null;
  return { sp: x.sp, game, start: x.start, p: x.p, prop: true, player: x.player, team: x.team, pick: x.side === 'under' ? `${x.player} under ${ln} ${x.lab}` : `${x.player} ${x.thr}+ ${x.lab}` }; }
/* a VIP "prop of the day" names its game inside the text: "… (SEA · SEA@LV · 3:05 PM CT)" */
const vipPropLeg = c => { const m = String(c.pick || '').match(/\b([A-Z0-9&]{2,6}@[A-Z0-9&]{2,6})\b/); return { sp: c.sp, game: m ? m[1] : '', pick: c.pick, p: c.p, price: c.price, prop: true }; };
/* how a ticket stands: hit / missed / live / to go */
function hitMiss(states) { const n = k => states.filter(x => x === k).length, h = n('w'), m = n('l'), pu = n('p');
  return h || m || pu ? `<span class="hm"><b class="h">✓ ${h} hit</b> · <b class="m">✗ ${m} missed</b>${pu ? ` · ↺ ${pu} push` : ''}</span>` : ''; }
function tkSum(legs, pFallback, machine) {
  const N = (legs || []).filter(x => !x.hidden).map(legNow); if (N.length < 2) return '';
  const live = N.filter(x => x.live).length, lost = N.some(x => x.c === 'l'), started = N.some(x => x.c !== 'o' || x.live);
  const togo = N.filter(x => x.c === 'o' && !x.live).length, nexts = N.filter(x => x.c === 'o' && !x.live && x.l.start && Date.parse(x.l.start) > Date.now()).map(x => Date.parse(x.l.start)).sort((a, b) => a - b);
  const p0 = machine && machine.p0 != null ? machine.p0 : N.every(x => x.l.p != null) ? N.reduce((a, x) => a * x.l.p, 1) : pFallback;
  const pNow = lost ? 0 : N.reduce((a, x) => a * (x.c === 'w' || x.c === 'p' ? 1 : x.live ? (liveQ(x.l) ?? 1) : x.l.p != null ? x.l.p : 1), 1);
  const hm = hitMiss(N.map(x => x.c === 'w' || x.c === 'l' || x.c === 'p' ? x.c : 'o'));
  const head = `<div class="tk-sum">${p0 != null ? `<b>${fmtP(p0)}</b> · 1 in ${p1in(p0)} · ` : ''}${N.length} legs${hm ? ' · ' + hm : ''}${live ? ` · <span class="lv-on">● ${live} live</span>` : ''}${togo ? ` · ${togo} to go` : ''}${nexts.length ? ` · next ${esc(clock(new Date(nexts[0]).toISOString()))}` : ''}</div>`;
  const lc = started && p0 != null ? `<div class="tk-live ${lost ? 'dn' : pNow >= p0 ? 'up' : ''}">📡 ${live ? 'Live' : 'Now'} cash chance ${lost ? '0% · busted' : `${fmtP(pNow)} · 1 in ${p1in(pNow)} <small>(was 1 in ${p1in(p0)} pre-game)</small>`}</div>${live && S.liveAt ? `<div class="tk-upd">Scores updated ${esc(new Date(S.liveAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }))}</div>` : ''}` : '';
  return head + lc; }
function legRow(l0) {
  const l = l0.game ? liveGrade(l0) : l0, c = stateOf(l), big = l.game ? readPick(l).big : l.pick;
  const meta = [LEAGUE[l.sp], l.gl || (l.game ? matchup(l) : ''), c === 'o' && l.start ? whenLabel(l.start) : '', (l.by || []).length ? 'by ' + l.by.join(' + ') : ''].filter(Boolean).join(' · ');
  const N = l.game ? legNow(l0) : { live: false, lv: null };
  return `<div class="leg${N.live ? ' is-live' : ''}"><div class="li"><span class="mk ${c}">${c === 'w' ? '✓' : c === 'l' ? '✗' : c === 'p' ? '=' : N.live ? '●' : '•'}</span><span class="pk">${esc(big)} ${esc(odds(l.price))}<small>${esc(meta)}</small>${N.lv && N.lv.state !== 'pre' ? `<small class="lv">${scoreBit(l, N.lv)}${N.live ? ' · ' + qBit(l, true) : ''}</small>` : ''}</span><span class="u">${l.p != null ? pct(l.p) + '%' : ''}</span></div>${callsHtml(l.voices)}</div>`;
}
function vipHtml(F) {
  const V = F.vip; if (!V) return '';
  const sec = (title, body, note) => `<section class="vsec"><div class="vh"><h2 class="h2">${title}</h2>${vipBadge()}</div>${note ? `<p class="note">${note}</p>` : ''}${body}</section>`;
  const tix = (head, legs, p) => `<div class="paper tix">${head ? `<div class="tix-h">${head}</div>` : ''}${head ? tkSum(legs, p) : ''}${legs.map(legRow).join('')}</div>`;
  const top = (V.top10 || []).length ? sec('The rest of the Top 10', tix('', V.top10), 'Official singles: a character is 70%+ sure and the price pays.') : '';
  const bank = V.banker && (V.banker.legs || []).length ? sec('The Banker’s parlay', tix(`<b>${V.banker.legs.length} legs · ${esc(V.banker.price || '')}</b><span>${pct(V.banker.p)}% to cash</span>`, V.banker.legs, V.banker.p), 'Backs the side the strongest books are on.') : '';
  /* v75 · Nov 26, 12:00 PM, Chris: "Also the character parlays weren’t in there profile today they were on the main page … fix that!" —
     the Today page no longer lists every character's parlay; each character's tickets open its profile (Cast). */
  const props = (V.props || []).length ? sec('Props of the day', `<div class="paper tix">${V.props.map(c => { const L2 = vipPropLeg(c), X = L2.game ? legState(L2) : { st: 'o' }; return `<div class="leg${X.st === 'live' ? ' is-live' : ''}"><div class="li"><span class="mk ${X.st}">${X.st === 'o' ? (c.star ? '★' : '•') : markOf(X.st)}</span><span class="pk">${esc(c.pick)}${c.price != null ? ' ' + esc(odds(c.price)) : ''}<small>${esc([LEAGUE[c.sp], c.who].filter(Boolean).join(' · '))}</small>${L2.game ? liveLine(L2) : ''}</span><span class="u">${c.p != null ? pct(c.p) + '%' : ''}</span></div></div>`; }).join('')}</div>`) : '';
  return top + bank + props;
}

/* ── the characters: bios, records, today's official picks, bloodlines ── */
const okColor = c => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : '#F2D067');
/* v94 · what the Character of the Day card borrows from the app (desk/cotd.js) */
const CAPI = () => ({ esc, signed, legRow, acctPass, acctApi, insignia, go, toast, copyText, tkSave, tid, render, clock, cTitle, LEAGUE, odds, okColor, shortDay, tab: () => S.tab, see: v => { S.castPick = v; store.set('castpick', v); go('cast', true); } });
const MKT = { ml: 'Moneylines', spread: 'Spreads', total: 'Totals' };
function crownPct(b, need) { if (!b) return 0; const z = b.bar > 0 ? Math.max(0, Math.min(1, b.z / b.bar)) : 0; return (Math.min(1, b.n / need.n) + Math.min(1, b.days / need.days) + 2 * z) / 4; }
function blRow(c, need) {
  const b = c.best, p = Math.round(crownPct(b, need) * 100);
  return `<div class="bl"><div class="bl-t"><b>${esc(MKT[c.m] || c.m)}</b><span>Generation ${c.gen} · ${c.heirs} heir${c.heirs === 1 ? '' : 's'} reading</span></div>
    ${b ? `<div class="bl-bar" role="img" aria-label="${p}% of the way to a new generation"><i style="width:${p}%"></i></div><div class="bl-s">${p}% of the way to a new generation · ${Math.min(b.n, need.n)}/${need.n} games watched</div>` : ''}
    ${(c.hist || []).length ? `<div class="bl-s">Generation ${c.gen} took over ${esc(shortDay(c.hist[c.hist.length - 1].to || deskDay()))}</div>` : ''}</div>`;
}
/* v54–v57 · Bloodlines, Nov 22 (HISTORY.md) */
const KID_G = new Set(['🔮', '📐', '🎯', '⚙️', '⭐']), KID_T = new Set(['✨', '⚡', '🌗', '⚓']);
function crestSvg(k, px, cls) { const a = okColor(k.ca), b = okColor(k.cb), g = KID_G.has(k.g) ? k.g : '⭐', t = KID_T.has(k.t) ? k.t : '⚓';
  return `<svg class="crest${cls ? ' ' + cls : ''}" viewBox="0 0 64 72" width="${px}" height="${Math.round(px * 1.125)}" aria-hidden="true"><path d="M32 3 L5 11 V35 C5 52 18 63 32 69 Z" fill="${a}"/><path d="M32 3 L59 11 V35 C59 52 46 63 32 69 Z" fill="${b}"/><path d="M32 3 L59 11 V35 C59 52 46 63 32 69 C18 63 5 52 5 35 V11 Z" fill="none" stroke="#F2D067" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="38" r="14" fill="#06190F" stroke="#F2D067" stroke-width="1.5"/><text x="32" y="43.5" font-size="15" text-anchor="middle">${g}</text><text x="32" y="22" font-size="9" text-anchor="middle">${t}</text></svg>`; }
const lvl = (x, lo, hi) => { const n = Math.round(+x); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };
const kidGen = k => (k && k.genAt && k.st !== 'retired' ? lvl(k.gen, 2, 99) : null);
const kidSt = k => (kidGen(k) ? `⚡ Gen ${kidGen(k)}` : k.st === 'grad' ? '🎓 Graduated' : k.st === 'retired' ? '🚪 Retired' : '🍼 Rookie');
const kidTag = c => (c.kid ? `<span class="kidtag">${kidSt(c.kid)}</span>` : '');
const legN = c => (c && c.legacy ? lvl(c.legacy.n, 2, 9) : null);
const legTag = c => (legN(c) ? `<span class="legtag">Legacy ${legN(c)}</span>` : '');
function legacyHtml(c) { const n = legN(c); if (!n) return ''; const L = c.legacy;
  return `<div class="legacy"><b>Legacy ${n}</b><span>${L.since ? `Since ${esc(shortDay(String(L.since).slice(0, 10)))}` : 'Evolved'}${L.by ? `, when its child ${esc(L.by)} outdid it` : ''}. It plays to a higher standard now: it can only claim what its own record proves, so its 80% has to be the real thing.</span></div>`; }
const kidAge = k => Math.round((noon(deskDay()) - noon(String(k.born || '').slice(0, 10))) / 864e5);
function familyHtml(c) { const k = c.kid;
  return `<div class="family">${crestSvg(k, 64)}<div><b>Child of ${esc(k.a)} and ${esc(k.b)}</b><span>Born ${esc(shortDay(String(k.born || '').slice(0, 10)))}${k.arch ? ' · ' + esc(k.arch) : ''} · ${kidSt(k)}</span>${k.creed ? `<q>${esc(k.creed)}</q>` : ''}${kidGen(k) ? `<span class="genline">⚡ Gen ${kidGen(k)} since ${esc(shortDay(String(k.genAt).slice(0, 10)))}${k.genBy ? `, when it outdid ${esc(k.genBy)}` : ''}</span>` : ''}${k.st === 'rookie' ? '<small>A rookie keeps its own record from its first day. It graduates once it keeps beating both of its parents for three straight weeks.</small>' : ''}${Array.isArray(k.family) && k.family.length ? `<div class="famlife"><b>Family life</b>${k.family.slice(0, 5).map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${Array.isArray(k.lessons) && k.lessons.length ? `<div class="famlife lessons"><b>What it’s learned</b>${k.lessons.slice(0, 4).map(t => `<span>“${esc(t)}”</span>`).join('')}</div>` : ''}</div></div>`; }
/* v56 · the North Star and the family's news (Bloodlines 2.0, Phase 4) */
function northSec(N) { if (!N || !(+N.n > 0)) return ''; const r = Number.isFinite(+N.rate) ? Math.max(0, Math.min(1, +N.rate)) : null;
  const pc = x => (x == null || x === '' || !Number.isFinite(+x) ? '—' : Math.round(Math.max(0, Math.min(1, +x)) * 100) + '%'), n = lvl(N.n, 0, 1e6), d = lvl(N.days, 1, 365) || 30;
  const top = (Array.isArray(N.top) ? N.top : []).filter(t => t && t.who).slice(0, 5);
  return `<section class="crown north"><div class="vh"><h2 class="h2">The North Star</h2></div><p class="note">When a character says 80% or more on an official pick, it should hit 9 in 10. ${/^\d{4}-\d\d-\d\d$/.test(String(N.std || '')) ? `Since ${esc(shortDay(N.std))}, no character can claim more than its own record proves. ` : ''}Every time a parent has to evolve, the bar goes up, until the whole desk gets there.</p>
    <div class="paper race ns"><div class="ns-big"><b>${pc(r)}</b><span>of ${n} official pick${n === 1 ? '' : 's'} at 80% or more hit · last ${d} days · goal 90%</span></div>
      <div class="bl-bar" role="img" aria-label="${pc(r)} against a 90% goal"><i style="width:${r == null ? 0 : Math.round(Math.min(1, r / 0.9) * 100)}%"></i></div>
      ${top.length ? `<div class="tix-h"><b>Closest to it</b></div>${top.map((t, i) => `<div class="rcr"><span class="n">${t.star === true ? '⭐' : i + 1}</span><span class="t">${esc(t.who)}<small>${lvl(t.n, 0, 1e6)} official picks at 80%+</small></span><span class="wst">${pc(t.rate)}</span></div>`).join('')}` : ''}</div></section>`; }
const FEV = { born: '👶', grad: '🎓', evolve: '⚡', north: '⭐', retired: '🚪' };
function famNews(E) { const L = (Array.isArray(E) ? E : []).filter(e => e && FEV[e.t] && e.who).slice(0, 8); if (!L.length) return '';
  const line = e => (e.t === 'born' ? `${esc(e.who)} was born, the child of ${esc(e.a)} and ${esc(e.b)}` : e.t === 'grad' ? `${esc(e.who)} graduated: it kept beating ${esc(e.a)} and ${esc(e.b)}`
    : e.t === 'evolve' ? `${esc(e.who)} evolved into Legacy ${lvl(e.n, 2, 9) || 2}${e.by ? `: ${esc(e.by)} outdid it` : ''}${lvl(e.gen, 2, 99) ? ` and became Gen ${lvl(e.gen, 2, 99)}` : ''}` : e.t === 'north' ? `${esc(e.who)} reached the North Star` : `${esc(e.who)} retired`);
  return `<section class="crown famnews"><div class="vh"><h2 class="h2">Family news</h2></div><div class="paper race">${L.map(e => `<div class="rcr"><span class="n">${FEV[e.t]}</span><span class="t">${line(e)}<small>${esc(shortDay(String(e.d || '').slice(0, 10)))}</small></span><span></span></div>`).join('')}</div></section>`; }
/* ── v63 · Nov 23, 11:41 PM, Chris: "I want the cast section to show players parlay records and if they are up or down units in the
   parlay lane". Every character builds its own tickets: a game parlay from its 70%+ calls, a strong-suit ticket and a prop parlay.
   A unit a ticket over the last 60 days (feed: characters[].par). ── */
const PAR_K = { game: ['🎟', 'Game parlay', 'from its 70%+ calls'], suit: ['💪', 'Strong-suit ticket', 'from its best lanes'], props: ['🎯', 'Prop parlay', 'player props'] };
const parN = x => (x ? (+x.w || 0) + (+x.l || 0) + (+x.p || 0) : 0);
function parSum(P) { const o = { w: 0, l: 0, p: 0, u: 0, lw: 0, ll: 0 }; if (!P) return o; for (const k of Object.keys(PAR_K)) { const x = P[k] || {}; for (const f of Object.keys(o)) o[f] += Number.isFinite(+x[f]) ? +x[f] : 0; } o.u = Math.round(o.u * 100) / 100; return o; }
const parRec = o => (parN(o) ? `${o.w}–${o.l}${o.p ? '–' + o.p : ''}` : '—');
const uCls = u => (u > 0 ? 'up' : u < 0 ? 'dn' : '');
const parU = o => (o.w + o.l ? `${signed(+o.u || 0, 1)}u` : '—');
/* v72 · Nov 25 (HISTORY.md): each character's parlay lane shows its own tickets, graded live */
const parKind = P => (P.skill ? 'suit' : P.px ? 'props' : 'game');
const parToday = (F, v) => ((F && F.vip && F.vip.parlays) || []).filter(P => P && Array.isArray(P.legs) && P.legs.length && PAR_K[parKind(P)] && (v == null || P.v === v));
/* v94 · Nov 29, Chris (the Grinder's profile read 5–0 under "Today 1–1"): "Why isn't these records being updated live?" A character's
   record counts today's finals as they land (the desk's grades are in it already; the page's own are added), and its parlay record a
   ticket of today's the page has seen decided, unless the desk's record already has that day's ticket (par.last). */
function liveCRec(c) { const R = c.record || {}, G = (c.picks || []).filter(p => p.kind !== 'prop' && !p.hidden), f = tally(G), t = tally(G.map(p => { const g = withGame(p); return g.game ? liveGrade(g) : g; }));
  return { ...R, w: (R.w || 0) + t.w - f.w, l: (R.l || 0) + t.l - f.l, pu: (R.pu || 0) + t.p - f.p, u: +((+R.u || 0) + t.u - f.u).toFixed(2) }; }
function liveCPar(c, F) { const P = JSON.parse(JSON.stringify(c.par || {})), d = F && F.today && F.today.d;
  for (const T of parToday(F, c.v)) { const k = parKind(T); if ((P.last || []).some(x => x.d === d && x.k === k)) continue;
    const S = T.legs.map(l => legState(l).st), n = T.legs.filter((l, i) => S[i] !== 'p'), r = S.includes('l') ? 'l' : S.every(x => x === 'w' || x === 'p') ? (n.length ? 'w' : 'p') : '';
    if (!r) continue; const o = P[k] = P[k] || { w: 0, l: 0, p: 0, u: 0, lw: 0, ll: 0 };
    o[r]++; o.u = +((+o.u || 0) + (r === 'l' ? -1 : r === 'w' ? n.reduce((a, l) => a * (1 + unitsWon(+l.price || -110)), 1) - 1 : 0)).toFixed(2); }
  return P; }
function parTixHtml(P) { const [ic, lab] = PAR_K[parKind(P)];
  return `<div class="paper tix ptk"><div class="tix-h"><b>${ic} ${lab}</b><span>${P.legs.length} legs · ${esc(P.price != null && P.price !== '' && isFinite(+P.price) ? odds(+P.price) : P.price || '')} · ${pct(P.p)}% to cash</span></div>${tkSum(P.legs, P.p)}${P.legs.map(legRow).join('')}</div>`; }
/* v75 · today's parlays come first in the lane, above its record, and a character with none today says so (once the desk has
   locked its card); the Cast roster marks who has one today. */
function parHtml(P, T0, locked) { P = P || {}; const T = parSum(P), tod = (T0 || []).map(x => parTixHtml(x)).join(''), hist = parN(T) || T.lw + T.ll, H = parHist(P); if (!hist && !tod && !H) return '';
  const todH = tod ? `<h3 class="pl-th">Today’s parlays</h3><div class="pargrid pl-tix">${tod}</div>` : locked ? '<p class="pl-none">No parlay from it today.</p>' : '';
  const rows = Object.keys(PAR_K).filter(k => P[k] && (parN(P[k]) || P[k].lw + P[k].ll)).map(k => { const x = P[k], [ic, lab, sub] = PAR_K[k];
    return `<div class="pl-row"><span class="pl-i" aria-hidden="true">${ic}</span><span class="pl-t"><b>${lab}</b><small>${sub} · legs ${x.lw || 0}–${x.ll || 0}</small></span><span class="pl-r">${parRec(x)}</span><span class="pl-u ${uCls(x.u)}">${parU(x)}</span></div>`; }).join('');
  const last = (H ? [] : P.last || []).filter(t => t && PAR_K[t.k]).map(t => `<span class="pl-tk ${t.r === 'win' ? 'w' : t.r === 'loss' ? 'l' : 'p'}">${t.r === 'win' ? '✓' : t.r === 'loss' ? '✗' : '='} ${esc(shortDay(t.d))} · ${PAR_K[t.k][0]} ${+t.hit || 0}/${+t.n || 0} legs${t.price != null ? ' · ' + esc(odds(t.price)) : ''}</span>`).join('');
  return `<h2 class="h2">The parlay lane</h2>${todH}${hist ?`<div class="paper parlane"><div class="pl-top"><div><b>${parRec(T)}</b><small>${parN(T)} ticket${parN(T) === 1 ? '' : 's'} settled · legs ${T.lw}–${T.ll}</small></div><span class="pl-big ${uCls(T.u)}">${T.w + T.l ? `${T.u > 0 ? 'Up' : T.u < 0 ? 'Down' : 'Even'} <b>${signed(Math.abs(T.u) ? T.u : 0, 1)}u</b>` : 'No result yet'}</span></div>${rows}${last ? `<div class="pl-last"><small>Last tickets</small>${last}</div>` : ''}</div>` : ''}
    ${H ? parHistHtml(H) : ''}<p class="note">A unit on every ticket it builds, last 60 days. A cash pays the ticket’s price; a miss costs the unit.</p>`; }
/* v73 · Nov 25, 2:57 PM, Chris: "I want them in the actual character menu when you click the character… so I can see the record it carries
   with parlays and its parlay history". Every ticket from the last 60 days (feed: par.hist, newest first): the day, the kind, how many legs
   hit, its price, its chance to cash and what it paid; tap one for its legs — each pick, its price, ✓ / ✗. A chip row narrows it by kind. */
const parHist = P => (Array.isArray(P && P.hist) ? P.hist.filter(t => t && PAR_K[t.k] && Array.isArray(t.legs) && t.legs.length) : []).length ? P.hist.filter(t => t && PAR_K[t.k] && Array.isArray(t.legs) && t.legs.length) : null;
const PH_MK = { 1: ['w', '✓'], 0: ['l', '✗'], 2: ['p', '='] }, PH_R = { win: ['w', '✓'], loss: ['l', '✗'], push: ['p', '='] };
function parHistHtml(H) {
  const kf = H.some(t => t.k === S.phK) ? S.phK : 'all', HK = H.filter(t => kf === 'all' || t.k === kf), kinds = Object.keys(PAR_K).filter(k => H.some(t => t.k === k));
  const sum = HK.reduce((o, t) => { if (t.r === 'win') o.w++; else if (t.r === 'loss') o.l++; if (t.r) o.u += +t.u || 0; return o; }, { w: 0, l: 0, u: 0 });
  const leg = l => { const L = { sp: l.sp, game: l.g, pick: l.pk, price: l.pr, ...(l.pl ? { player: l.pl, team: l.tm, prop: true } : {}) }, [c, mk] = PH_MK[l.h] || ['o', '•'];
    return `<div class="leg"><div class="li"><span class="mk ${c}">${mk}</span><span class="pk">${esc(l.g || l.pl ? readPick(L).big : l.pk)}${l.pr != null ? ' ' + esc(odds(l.pr)) : ''}<small>${esc([LEAGUE[l.sp], l.g ? matchup(L) : ''].filter(Boolean).join(' · '))}</small></span><span class="u"></span></div></div>`; };
  const row = t => { const [ic, lab] = PAR_K[t.k], [c, mk] = PH_R[t.r] || ['o', '•'], hit = t.legs.filter(l => l.h === 1).length;
    return `<details class="ph ${c}"><summary><span class="mk ${c}">${mk}</span><span class="ph-t"><b>${esc(shortDay(t.d))} · ${ic} ${lab}</b><small>${hit}/${t.legs.length} legs hit${t.price != null ? ' · ' + esc(odds(t.price)) : ''}${t.p != null ? ` · ${pct(t.p)}% to cash` : ''}</small></span><span class="ph-u ${t.r ? uCls(t.u) : ''}">${t.r === 'push' ? 'Push' : t.r ? `${signed(+t.u || 0, 2)}u` : 'Waiting'}</span></summary><div class="ph-legs">${t.legs.map(leg).join('')}</div></details>`; };
  return `<h3 class="pl-th">Parlay history</h3>${kinds.length > 1 ? `<div class="seg tight ph-k" role="group" aria-label="Kind of ticket">${['all', ...kinds].map(k => `<button type="button" data-act="phk" data-v="${k}" aria-pressed="${kf === k}">${k === 'all' ? 'Every ticket' : PAR_K[k][0] + ' ' + PAR_K[k][1]} <span class="n">${k === 'all' ? H.length : H.filter(t => t.k === k).length}</span></button>`).join('')}</div>` : ''}
    <div class="paper ph-list"><p class="ph-sum">${HK.length} ticket${HK.length === 1 ? '' : 's'} · <b>${sum.w}–${sum.l}</b> · <b class="${uCls(sum.u)}">${signed(Math.round(sum.u * 100) / 100, 2)}u</b> <small>· tap one for its legs</small></p>${HK.map(row).join('')}</div>`;
}
/* v82 audit · "The Oracle · The Oracle": a character whose title only repeats its name shows the name once */
const cTitle = c => (c && c.title && c.title.toLowerCase() !== String(c.name || '').toLowerCase() ? c.title : '');
function viewCast() {
  const el = $('#v-cast'), F = S.feed || {}, C = F.characters || [], B = F.bloodlines, need = (B && B.need) || { n: 100, days: 10 };
  if (!C.length) { el.innerHTML = `<h1 class="title">The characters</h1><p class="lede">The roster shows up here once the desk publishes it.</p>${footHtml()}`; return; }
  const cells = (B && B.cells) || [], pick = S.castPick && C.some(c => c.v === S.castPick) ? S.castPick : '';
  const sel = `<div class="castpick"><label for="castSel">Pick a character</label><select id="castSel" data-change="castpick"><option value="">All characters</option>${C.map(c => `<option value="${esc(c.v)}"${c.v === pick ? ' selected' : ''}>${esc(c.name)}${cTitle(c) ? ' · ' + esc(cTitle(c)) : ''}</option>`).join('')}</select></div>`;
  const rec = r => r && r.w + r.l ? `${r.w}–${r.l}${r.pu ? '–' + r.pu : ''}` : '—';
  const todayLive = c => { let w = 0, l = 0, on = 0; for (const p0 of c.picks || []) { const g = withGame(p0), p = g.game ? liveGrade(g) : g, st = stateOf(p), lv = p.game ? liveOf(p) : null;
    if (st === 'w') w++; else if (st === 'l') l++; else if (st === 'o' && lv && lv.state === 'in') on++; } return { w, l, on }; };
  const todayTxt = c => { const T = todayLive(c); return T.w + T.l || T.on ? `Today ${T.w}–${T.l}${T.on ? ` · <span class="lv-on">● ${T.on} live</span>` : ''}` : ''; };
  const mark = r => (r === 'win' ? '<span class="mk w">✓</span>' : r === 'loss' ? '<span class="mk l">✗</span>' : r === 'push' ? '<span class="mk p">=</span>' : '<span class="mk">•</span>');
  if (!pick) {
    const race = cells.filter(c => c.best).map(c => ({ c, p: crownPct(c.best, need) })).sort((a, b) => b.p - a.p).slice(0, 5);
    const fresh = C.filter(c => c.kid && c.kid.born && kidAge(c.kid) >= 0 && kidAge(c.kid) <= 7), wl = (B && B.womb && B.womb.litters) || [];
    const lane = C.filter(c => c.par).map(c => ({ c, T: parSum(liveCPar(c, F)) })).filter(x => x.T.w + x.T.l).sort((a, b) => b.T.u - a.T.u || b.T.w - a.T.w);
    /* v74 · Nov 25, 3:24 PM, Chris: "Now that the parlays are in the characters profile.. can we take them off this main cast page?!" — today's
       tickets live in each profile's parlay lane only (with its record and history); the Cast page is the roster again. */
    el.innerHTML = `<h1 class="title">The characters</h1><p class="lede">Every pick on TheDesk comes from these voices. Each one sees the game its own way and keeps its own record. Pick one to see everything it’s called.</p>${sel}<div id="sigx"></div>
      ${fresh.length ? `<div class="newheir">${fresh.map(c => `<button type="button" class="nh" style="--cc:${okColor(c.color)}" data-act="castpick" data-v="${esc(c.v)}">${crestSvg(c.kid, 40)}<span><b>👶 New on the desk: ${esc(c.name)}</b><small>Child of ${esc(c.kid.a)} and ${esc(c.kid.b)} · born ${esc(shortDay(String(c.kid.born).slice(0, 10)))}</small></span><i>Meet →</i></button>`).join('')}</div>` : ''}
      <div class="castgrid">${C.map(c => { const g = liveCRec(c), pr = c.props || {}, today = (c.picks || []).length, PS = parSum(liveCPar(c, F)), KD = cotdOf(F);
        return `<button type="button" class="castcard mini${c.kid ? ' kid' : ''}" style="--cc:${okColor(c.color)}" data-act="castpick" data-v="${esc(c.v)}"><div class="cc-h">${insignia(c)}${kidTag(c)}${legTag(c)}${KD && KD.c.v === c.v ? '<span class="chd-tag">★ Character of the Day</span>' : ''}<span class="cc-rec">${todayTxt(c) || (today ? `${today} pick${today === 1 ? '' : 's'} today` : 'No pick today')}</span></div>
          <h3>${c.kid ? crestSvg(c.kid, 30, 'cc-crest') : ''}${esc(c.name)}</h3>${cTitle(c) ? `<p class="cc-title">${esc(cTitle(c))}</p>` : ''}<div class="cc-stats"><span><b>${rec(g)}</b>games${g.w + g.l ? `, ${signed(g.u)}u` : ''}</span><span><b>${rec(pr)}</b>props</span><span class="ccp"><b>${parRec(PS)}</b>parlays${PS.w + PS.l ? `, <em class="${uCls(PS.u)}">${signed(PS.u, 1)}u</em>` : ''}</span></div>${(n => n ? `<span class="cc-par">🎟 ${n} parlay${n === 1 ? '' : 's'} today</span>` : '')(parToday(F, c.v).length)}${(n => n ? `<span class="cc-par cc-fav">⭐ ${n} lane${n === 1 ? '' : 's'} starred</span>` : '')([...S.favs].filter(id => id.startsWith(c.v + '#')).length)}<span class="cc-more">See profile →</span></button>`; }).join('')}</div>
      ${lane.length ? `<section class="crown parboard"><div class="vh"><h2 class="h2">The parlay lane</h2></div><p class="note">Every character builds its own tickets: a game parlay from its 70%+ calls, a strong-suit ticket and a prop parlay. A unit a ticket, last 60 days. Who’s up and who’s down:</p>
        <div class="paper race">${lane.map(({ c, T }, i) => `<button type="button" class="rcr pl-b" data-act="castpick" data-v="${esc(c.v)}"><span class="n">${i + 1}</span><span class="t"><i style="background:${okColor(c.color)}"></i>${esc(c.name)} <em>${parRec(T)}</em><small>${Object.keys(PAR_K).filter(k => c.par[k] && parN(c.par[k])).map(k => `${PAR_K[k][0]} ${parRec(c.par[k])}`).join(' · ')}</small></span><span class="wst ${uCls(T.u)}">${signed(T.u, 1)}u</span></button>`).join('')}</div></section>` : ''}
      ${race.length ? `<section class="crown"><div class="vh"><h2 class="h2">Bloodlines</h2>${vipBadge()}</div><p class="note">Every character has heirs learning in the background. When one proves it’s better, it takes over: a new generation.</p>
        <div class="paper race"><div class="tix-h"><b>Closest to a new generation</b></div>${race.map(({ c, p }, i) => `<div class="rcr"><span class="n">${i + 1}</span><span class="t">${esc(c.who)}<small>${esc(MKT[c.m] || c.m)}</small></span><span class="bl-bar"><i style="width:${Math.round(p * 100)}%"></i></span></div>`).join('')}</div></section>` : ''}
      ${wl.length ? `<section class="crown womb"><div class="vh"><h2 class="h2">The womb</h2></div><p class="note">Two characters whose strengths cover each other are expecting. A child is born only if it beats both of its parents on games it never saw.</p>
        <div class="paper race">${wl.map(L => `<div class="rcr"><span class="n">🥚</span><span class="t">${esc(L.a)} × ${esc(L.b)}<small>${L.arch ? 'a ' + esc(L.arch) : ''}${L.conceived ? ' · since ' + esc(shortDay(String(L.conceived).slice(0, 10))) : ''}</small></span><span class="wst">${L.due ? 'Due' : 'Expecting'}</span></div>`).join('')}</div></section>` : ''}${famNews(B && B.womb && B.womb.events)}${northSec(B && B.north)}${footHtml()}`;
    sigX(null); return;
  }
  const c = C.find(x => x.v === pick), g = liveCRec(c), pr = c.props || {}, lines = cells.filter(x => x.v === c.v), LP = liveCPar(c, F), PS = parSum(LP);
  const games = (c.picks || []).filter(p => p.kind !== 'prop'), props = (c.picks || []).filter(p => p.kind === 'prop');
  /* graded live on the phone, like every ticket: score + clock + live chance while it plays, ✓/✗ the moment it's decided */
  const pickRow = (p0, pi) => { if (p0 && p0.hidden) { const u = p0.unlockAt; return `<div class="leg"><div class="li"><span class="mk h">•</span><span class="pk">Sealed ${p0.kind === 'prop' ? 'prop' : 'pick'}<small>${esc([LEAGUE[p0.sp], u ? 'opens ' + clock(u) : 'members only until it’s graded'].filter(Boolean).join(' · '))}</small></span><span class="u"${u ? ` data-until="${u}"` : ''}>${u ? esc(left(u - Date.now())) : ''}</span></div></div>`; }
    const cv = pick, g = withGame(p0), p = g.game ? liveGrade(g) : g, c = stateOf(p), lv = p.game ? liveOf(p) : null, on = c === 'o' && lv && lv.state === 'in';
    return `<div class="leg${on ? ' is-live' : ''}"><div class="li"><span class="mk ${c}">${c === 'w' ? '✓' : c === 'l' ? '✗' : c === 'p' ? '=' : on ? '●' : '•'}</span><span class="pk">${esc(p.kind === 'prop' ? p.pick : readPick(p).big)}${p.price != null ? ' ' + esc(odds(p.price)) : ''}<small>${esc([LEAGUE[p.sp], p.gl || p.team, p.kind !== 'prop' && c === 'o' && !on && p.start ? whenLabel(p.start) : ''].filter(Boolean).join(' · '))}</small>${lv && lv.state !== 'pre' ? `<small class="lv">${scoreBit(p, lv)}${on ? ' · ' + qBit(p, true) : ''}</small>` : ''}</span><span class="u">${p.p != null ? pct(p.p) + '%' : ''}</span></div>${`<p class="why1 vq" title="${esc(p.note || '')}">“${esc(voiceOf(cv, p, pi))}”</p>`}</div>`; };
  const wl = o => (o && o.w + o.l ? `${o.w}–${o.l}` : '—');
  el.innerHTML = `<button type="button" class="link back" data-act="castpick" data-v="">← All characters</button>${sel}
    <article class="profile" style="--cc:${okColor(c.color)}"><div class="cc-h">${insignia(c, 1)}${vipBadge()}</div>
      <h1 class="title">${esc(c.name)}</h1>${cTitle(c) ? `<p class="cc-title big">${esc(cTitle(c))}</p>` : ''}${c.kid ? familyHtml(c) : ''}${legacyHtml(c)}<p class="lede">${esc(c.bio || '')}</p>
      ${c.origin ? `<div class="origin"><b>Where the eye comes from</b><p>${esc(c.origin)}</p></div>` : ''}
      <div class="statrow"><div><b>${rec(g)}</b><span>Official game picks${g.w + g.l ? `, ${signed(g.u)}u` : ''}</span></div><div><b>${rec(pr)}</b><span>Props</span></div><div class="sr-par"><b>${parRec(PS)}</b><span>Parlays${PS.w + PS.l ? `, <em class="${uCls(PS.u)}">${signed(PS.u, 1)}u</em>` : ''}</span></div><div><b>${(c.picks || []).length}</b><span>Picks today</span></div></div><button type="button" class="btn line sm bk-go" data-act="bankgo" data-v="${esc(c.v)}">Back it with D$1,000</button>
      ${(c.best || []).length ? `<h2 class="h2">Best at</h2><div class="lanes">${c.best.map(x => `<span class="lane good">${esc(x.lane)} <b>${x.w}–${x.l}</b>${x.u ? ` ${x.u > 0 ? '+' : ''}${x.u}u` : ''}</span>`).join('')}${(c.still || []).map(x => `<span class="lane meh">Still learning: ${esc(x.lane)} <b>${x.w}–${x.l}</b></span>`).join('')}</div>` : ''}
      <div id="sigx"></div>${lanesHtml(c)}
      ${c.par || parToday(F, c.v).length ? parHtml(LP, parToday(F, c.v), parToday(F).length > 0) : ''}
      <h2 class="h2">Today’s official picks</h2>${todayTxt(c) ? `<p class="tk-sum castday">${todayTxt(c)}${S.liveAt && todayLive(c).on ? ` · <span class="tk-upd">Scores updated ${esc(new Date(S.liveAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))}</span>` : ''}</p>` : ''}${games.length || props.length ? `<div class="paper tix">${games.map(pickRow).join('')}${props.length ? `<div class="tix-h sub"><b>Props</b></div>${props.map((p, i) => pickRow(p, i + games.length)).join('')}` : ''}</div>` : '<p class="note">Nothing official today. It only speaks when it’s sure.</p>'}
      ${(c.recent || []).length ? `<h2 class="h2">Recent results</h2><div class="paper tix">${c.recent.map(r => `<div class="leg"><div class="li">${mark(r.r)}<span class="pk">${esc(r.kind === 'prop' ? r.pick : readPick(r).big)}${r.price != null ? ' ' + esc(odds(r.price)) : ''}<small>${esc([LEAGUE[r.sp], r.gl, shortDay(r.d)].filter(Boolean).join(' · '))}</small></span><span class="u"></span></div></div>`).join('')}</div>` : ''}
      ${(c.teams || []).length ? teamsHtml(c.teams, wl) : ''}
      ${(c.players || []).length ? `<h2 class="h2">Players it rides and fades</h2><div class="paper tbl"><table><thead><tr><th scope="col">Player</th><th scope="col">Overs</th><th scope="col">Unders</th></tr></thead><tbody>${c.players.map(t => `<tr><th scope="row">${esc(t.player)}<small>${esc([LEAGUE[t.sp], t.team].filter(Boolean).join(' · '))}</small></th><td>${wl(t.over)}</td><td>${wl(t.under)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${lines.length ? `<h2 class="h2">Bloodlines</h2>${lines.map(x => blRow(x, need)).join('')}` : ''}</article>${footHtml()}`; sigX(c);
}

/* v68 · Nov 24 (HISTORY.md): its book on each team three ways (moneyline, spread, overs/unders, with and against), today's teams first */
function teamsHtml(T, wl) {
  if (!T.some(t => t.ml || t.ats || t.ou)) return `<h2 class="h2">Teams it backs and fades</h2><div class="paper tbl"><table><thead><tr><th scope="col">Team</th><th scope="col">Backed</th><th scope="col">Against</th></tr></thead><tbody>${T.map(t => `<tr><th scope="row">${esc(teamName(t.sp, t.team))}<small>${esc(LEAGUE[t.sp] || '')}</small></th><td>${wl(t.for)}</td><td>${wl(t.vs)}</td></tr>`).join('')}</tbody></table></div>`;
  const one = (lab, w, l, tip) => (w + l ? `<span class="tbc ${w > l ? 'up' : w < l ? 'dn' : ''}" title="${esc(tip)}"><em>${lab}</em> ${w}–${l}</span>` : '');
  const cell = (a, labs, tips) => { const s = a ? one(labs[0], a[0], a[1], tips[0]) + one(labs[1], a[2], a[3], tips[1]) : ''; return `<td>${s || '<span class="tbc none">—</span>'}</td>`; };
  return `<h2 class="h2">Teams it backs and fades</h2><p class="tb-sub">Its record with and against each team, on the moneyline and the spread, and on overs and unders in their games. Every call it has made, official or not, every sport.</p>
    <div class="paper tbl tb3"><table><thead><tr><th scope="col">Team</th><th scope="col">Money&shy;line</th><th scope="col">Spread</th><th scope="col">Over/<wbr>under</th></tr></thead><tbody>${T.map(t => { const nm = teamName(t.sp, t.team);
      return `<tr${t.now ? ' class="now"' : ''}><th scope="row">${esc(nm)}<small>${esc([LEAGUE[t.sp] || '', t.now ? 'on today’s card' : ''].filter(Boolean).join(' · '))}</small></th>${cell(t.ml, ['with', 'vs'], [`Picking ${nm} to win`, `Picking against ${nm}`])}${cell(t.ats, ['with', 'vs'], [`${nm} on the spread`, `Against ${nm} on the spread`])}${cell(t.ou, ['over', 'under'], [`Overs in ${nm} games`, `Unders in ${nm} games`])}</tr>`; }).join('')}</tbody></table></div>`;
}

/* ── the members' chatroom (the one thing that talks back: words only, never picks) ── */
const CH = { list: [], ws: null, tries: 0, poll: null, invite: '', err: '' };
S.castPick = store.get('castpick') || '';
const chatPass = () => { const p = store.get('chat'); return p && p.token && p.exp > Date.now() ? p : null; };
async function chatApi(path, body) {
  const r = await fetch(CFG.chat + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  let j = {}; try { j = await r.json(); } catch { /* empty */ } if (!r.ok) throw new Error(j.error || 'the chat didn’t answer'); return j;
}
/* v82 audit · a message from another day showed only its time ("12:44 AM" above "7:31 PM", ten days apart): older ones carry the date */
function msgHtml(m, owner) {
  return `<div class="msg${m.owner ? ' own' : ''}${m.yr ? ' yr' : ''}" data-id="${esc(m.id)}"><div class="msg-h"><b>${esc(m.name)}</b>${m.owner ? '<span class="msg-tag">The desk</span>' : ''}<time>${esc(!fin(ms(m.ts)) || sameDay(ms(m.ts), Date.now()) ? clock(m.ts) : new Date(ms(m.ts)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + clock(m.ts))}</time>
    ${owner && !m.owner ? `<span class="msg-mod"><button type="button" data-act="chat-del" data-id="${esc(m.id)}">Delete</button><button type="button" data-act="chat-mute" data-name="${esc(m.name)}">Mute 1h</button><button type="button" data-act="chat-ban" data-name="${esc(m.name)}">Ban</button></span>` : owner ? `<span class="msg-mod"><button type="button" data-act="chat-del" data-id="${esc(m.id)}">Delete</button></span>` : ''}</div><p>${esc(m.text)}</p></div>`;
}
function paintChat(stick) {
  const box = $('#msgs'); if (!box) return; const P = chatPass(), near = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.innerHTML = CH.list.length ? CH.list.map(m => msgHtml(m, P && P.owner)).join('') : '<p class="chat-empty">No messages yet. Say the first word.</p>';
  if (stick || near) box.scrollTop = box.scrollHeight;
}
function chatConnect() {
  if (CH.ws && CH.ws.readyState <= 1) return;
  try {
    const ws = new WebSocket(CFG.chat.replace(/^http/, 'ws') + '/chat/live'); CH.ws = ws;
    ws.onopen = () => { CH.tries = 0; };
    ws.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch { return; }
      if (o.type === 'msg' && o.m && !CH.list.some(m => m.id === o.m.id)) { CH.list.push(o.m); CH.list = CH.list.slice(-200); paintChat(); }
      else if (o.type === 'del') { CH.list = CH.list.filter(m => m.id !== o.id); paintChat(); } };
    ws.onclose = () => { CH.ws = null; if (S.tab === 'chat') setTimeout(chatConnect, Math.min(30e3, 2000 * 2 ** CH.tries++)); };
  } catch { /* no live updates: the poll below still runs */ }
  clearInterval(CH.poll); CH.poll = setInterval(() => { if (S.tab === 'chat' && !(CH.ws && CH.ws.readyState === 1)) chatLoad(); }, 20e3);
}
async function chatLoad() { try { const j = await chatApi('/chat/history'); CH.list = j.messages || []; CH.err = ''; } catch (e) { CH.err = 'The chat can’t be reached right now.'; } paintChat(true); const n = $('#chatErr'); if (n) n.textContent = CH.err; }
function viewChat() {
  const el = $('#v-chat'), P = chatPass(), key = P ? P.name + (P.owner ? '*' : '') : '-';
  if (el.dataset.who !== key) {
    el.dataset.who = key;
    const form = P ? `<form class="compose" data-form="chat-send"><label class="sr" for="chatText">Message</label><textarea id="chatText" maxlength="500" rows="2" placeholder="Talk sports, ${esc(P.name)}…"></textarea><button type="submit" class="btn foil">Send</button></form>
        <p class="chat-me">Posting as <b>${esc(P.name)}</b>${P.owner ? ' (owner)' : ''}. <button type="button" class="link" data-act="chat-leave">Sign out</button></p>`
      : chatForm(AC.me, acctPass(), esc);
    const tools = P && P.owner ? `<div class="owner"><b>Owner tools</b><div class="row"><button type="button" class="btn line" data-act="chat-invite">Make an invite code (25 uses)</button></div><p class="chat-inv" id="chatInv">${CH.invite ? `New code: <code>${esc(CH.invite)}</code>` : ''}</p></div>` : '';
    el.innerHTML = `<h1 class="title">Members’ chat</h1><p class="lede">Talk sports with the desk and everyone on it. Anyone can read. Anyone signed in posts, free accounts too.</p>
      <button type="button" class="vl-strip" data-go="lounge">The VIP Lounge</button>
      <div class="paper chatbox"><div class="msgs" id="msgs" aria-live="polite"></div></div><p class="chat-err" id="chatErr" role="alert">${esc(CH.err)}</p>${form}${tools}
      <p class="note" style="margin-top:14px">Keep it about sports. No picks for sale, no spam, no slurs. The desk removes anything that crosses the line.</p>${footHtml()}`;
  }
  paintChat(true); if (!CH.loaded) { CH.loaded = true; chatLoad(); } chatConnect();
}
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  if (f.dataset.form === 'drcode') { const P = acctPass(), code = String(f.code.value || '').trim(); if (!P) { go('me', true); return; } if (!code) return; try { const j = await acctApi('/acct/dr/join', { token: P.token, code }); if (AC.me) { AC.me.drafts = [j.room, ...drMine().filter(x => x.did !== j.room.did)]; if (j.wallet) AC.me.wallet = j.wallet; } viewLeagues(); toast(`You’re in ${j.room.name}`); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'admoney') { const k = f.kind.value, amt = +f.amt.value; try { await adApi(k === 'take' ? 'take' : 'grant', { name: AD.sel, amount: amt, kind: k }); toast(k === 'take' ? `Took ${dd$(amt)}` : `Gave ${dd$(amt)}`); AD.user = await adApi('user', { name: AD.sel }); adLoad(true); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'adxp') { try { const j = await adApi('xp', { name: AD.sel, amount: +f.amt.value }); toast(`XP now ${j.xp}`); AD.user = await adApi('user', { name: AD.sel }); viewAdmin(); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'adnote') { try { await adApi('note', { name: AD.sel, note: f.note.value }); toast('Note saved'); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'adfree') { const nm = f.name.value.trim(); if (!nm) return; try { const j = await adApi('chat', { sub: 'free', name: nm }); toast(j.had ? `“${nm}” is free — the next phone to join with it claims it` : `No one holds “${nm}”`); f.reset(); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'adreply') { try { AD.thread = (await adApi('reply', { name: AD.thread.name, text: f.text.value })).thread; viewAdmin(); toast('Sent'); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'adbcast') { if (!confirm('Send this to every member?')) return; try { const j = await adApi('broadcast', { text: f.text.value }); toast(`Sent to ${j.n} members`); AD.inbox = null; viewAdmin(); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'mymsg') { const P = acctPass(); if (!P) return; try { const j = await acctApi('/acct/inbox/send', { token: P.token, text: f.text.value }); if (AC.me) AC.me.inbox = j.inbox; viewMe(); toast('Sent to the desk'); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'lgsnew') { const P = acctPass(); if (!P) return; try { const j = await acctApi('/acct/lgs/create', { token: P.token, name: f.name.value.trim(), blurb: f.blurb.value.trim(), starts: Date.parse(f.starts.value), ends: Date.parse(f.ends.value), bank: +f.bank.value, max: +f.max.value, fee: f.fee.value === '' ? 25 : +f.fee.value,
      prizes: f.prizes.value.split(/[,\s]+/).map(Number).filter(x => x > 0), sports: [...f.querySelectorAll('input[name="sp"]:checked')].map(x => x.value), late: f.late.checked }); LGX.at = 0; lgsLoad(true); toast(`${j.league.name} is open`); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'acct') { const n = $('#acctErr'); n.textContent = ''; const signup = AC.mode === 'signup';
    /* say what's wrong in words: in Telegram and some phone browsers the built-in form bubbles never show, so the button just looked dead */
    { const nm = f.name.value.trim(), pw = f.pass.value, bad = !nm ? 'Type a username.' : signup && !/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,19}$/.test(nm) ? 'Usernames are 2–20 letters or numbers (spaces, _ . - are OK after the first letter).' : !pw ? 'Type a password.' : signup && pw.length < 8 ? `Passwords need at least 8 characters (that one has ${pw.length}).` : signup && !(f.age21 && f.age21.checked) ? 'Tick the box to confirm you’re 21 or older.' : '';
      if (bad) { n.textContent = bad; return; } }
    try { const j = await acctApi(signup ? '/acct/signup' : '/acct/login', { name: f.name.value.trim(), pass: f.pass.value, ...(signup ? { age21: !!(f.age21 && f.age21.checked), src: (store.get('src') || {}).s || undefined } : {}) });
      try { if (window.PasswordCredential && navigator.credentials) navigator.credentials.store(new PasswordCredential({ id: f.name.value.trim(), password: f.pass.value, name: j.name })).catch(() => { }); } catch (e2) { }
      store.set('acct', { token: j.token, name: j.name, owner: !!j.owner }); acctBadge(); toast(signup ? `Welcome to TheDesk, ${j.name}` : `Welcome back, ${j.name}`); viewMe(); acctLoad(); if (!isStandalone()) setTimeout(() => openGuide(false), 1400); } catch (err) { n.textContent = /fetch|network|load failed/i.test(err.message) ? 'Couldn’t reach TheDesk. Check your connection and try again.' : cap1(err.message); } return; }
  if (f.dataset.form === 'vipclaim') { vipLoad().then(m => m.claim(f, { ...CAPI(), reload: async () => { await acctLoad(); if (S.tab !== 'me') viewMe(); } }), () => toast('Check your connection')); return; }
  if (f.dataset.form === 'ddgrant') { const P = acctPass(); if (!P) return; try { await acctApi('/acct/grant', { token: P.token, name: f.who.value.trim(), amount: +f.amt.value }); toast(`Added D$${(+f.amt.value).toLocaleString('en-US')} to ${f.who.value.trim()}`); f.reset(); LB = null; lbLoad(); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'acclose') { const P = acctPass(); if (!P) return; try { await acctApi('/acct/close', { token: P.token, pass: f.pass.value }); store.set('acct', null); AC.me = null; acctBadge(); viewMe(); toast('Your account is deleted'); } catch (err) { toast(err.message); } return; }
  if (f.dataset.form === 'newtk') { const legs = parseLegs(f.legs.value); if (!legs.length) return toast('Add at least one leg');
    const od = +String(f.odds.value).replace(/[^\d+-]/g, ''); const t = { id: tid(), ts: Date.now(), title: f.title.value.trim(), stake: +f.stake.value || null, odds: Math.abs(od) >= 100 ? od : null, legs };
    try { if (!S.slate) await loadSlate(); (await swLoad()).matchTicket(t, S.slate); } catch (e) { }
    if (await tkSave(t, 'Tracking it')) render(); return; }
  if (f.dataset.form === 'chat-join') { const n = $('#joinErr'); n.textContent = '';
    /* v3.2 · the name's key stays on this phone (kept apart from the chat pass, so leaving the chat never loses the name) */
    const nm = f.name.value.trim(), K = store.get('chatnk', {}) || {};
    try { const AP = acctPass(), j = await chatApi('/chat/join', { name: nm, code: f.code.value.trim(), nameKey: K[nm.toLowerCase()] || '', ...(AP && !f.code.value.trim() ? { acct: AP.token } : {}) }); if (j.nameKey) { K[String(j.name).toLowerCase()] = j.nameKey; store.set('chatnk', K); } const { nameKey: _nk, ...pass } = j; store.set('chat', pass); viewChat(); toast(`You’re in, ${j.name}`); } catch (err) { n.textContent = err.message; } }
  if (f.dataset.form === 'chat-send') { const t = $('#chatText'), P = chatPass(); if (!t || !t.value.trim() || !P) return;
    try { const j = await chatApi('/chat/send', { token: P.token, text: t.value }); t.value = ''; if (!CH.list.some(m => m.id === j.message.id)) { CH.list.push(j.message); paintChat(true); } }
    catch (err) { toast(err.message); if (/join the chat/.test(err.message)) { store.set('chat', null); viewChat(); } } }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'chatText') { e.preventDefault(); e.target.form.requestSubmit(); } });
async function chatMod(body, done) { const P = chatPass(); if (!P || !P.owner) return; try { const j = await chatApi('/chat/mod', { token: P.token, ...body }); done && done(j); } catch (err) { toast(err.message); } }

/* ── Join ── */
/* how long members had the latest card before the public saw its first pick (all from public timestamps) */
function headStart(T) {
  if (!T || !fin(ms(T.lockedAt))) return null;
  const opens = (T.picks || []).map(x => fin(ms(x.unlockAt)) ? ms(x.unlockAt) : fin(ms(x.start)) ? ms(x.start) - 30 * 60e3 : NaN).filter(fin);
  if (!opens.length) return null;
  const lock = ms(T.lockedAt), first = Math.min(...opens);
  return first - lock >= 30 * 60e3 ? { lock, first, lead: first - lock } : null;
}
const hm = d => { const m = Math.round(d / 60e3), h = Math.floor(m / 60); return h ? `${h}h ${m % 60}m` : `${m}m`; };
const YES = '<svg class="y" viewBox="0 0 24 24" role="img" aria-label="Included"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NO = '<svg class="n" viewBox="0 0 24 24" role="img" aria-label="Not included"><path d="M7 12h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
/* v104 · after the beta every plan card carries its own Whop checkout; the league pass opens per league */
function planBuy(x) {
  if (x.id === 'league') return `<div class="pl-lg" role="group" aria-label="League pass by league">${CFG.whop.league.map(([k, n, u]) => okUrl(u) ? `<a class="btn paper sm" href="${esc(okUrl(u))}" ${NEWTAB} data-plan="league" data-lg="${esc(k)}">${esc(n)}</a>` : '').join('')}</div>`;
  const u = planUrl(x.id), verb = { month: 'Go monthly', year: 'Go yearly', pass: 'Get 2 days', single: 'Buy a pick' }[x.id] || 'Get it';
  return u ? `<a class="btn ${x.best ? 'foil' : 'line'} sm block pl-go" href="${esc(u)}" ${NEWTAB} data-plan="${esc(x.id)}">${esc(verb)}</a>` : '';
}
function viewJoin() {
  const el = $('#v-join'), F = S.feed || {}, beta = F.beta !== false, sub = beta ? '' : joinUrl(F), yr = beta ? '' : planUrl('year'), soc = { ...CFG.social, ...(F.social || {}) }, tg = okUrl(soc.tg), fb = okUrl(soc.fb), ig = okUrl(soc.ig), xx = okUrl(soc.x);
  const price = '$50/mo or $300/yr', R = liveRec(F), n = (R.w || 0) + (R.l || 0);
  const T = F.today, H = beta ? null : headStart(T), isToday = T && T.d === deskDay(), when = isToday ? 'today' : T ? 'on ' + weekday(T.d) : '';
  const lead = H ? `<div class="headstart"><div class="hs-n">${esc(hm(H.lead))}</div><b class="hs-l">Head start ${esc(when)}</b><span class="hs-s">${isToday && Date.now() < H.first
      ? `Members have had the card since ${esc(clock(H.lock))}. The public’s first look is at ${esc(clock(H.first))}.`
      : `Members had the card at ${esc(clock(H.lock))}. The public saw its first pick at ${esc(clock(H.first))}.`}</span></div>` : '';
  const proof = n ? `<p class="proof">On the record: <b>${R.w}–${R.l}${R.pu ? '–' + R.pu : ''}</b>, <b>${signed(+R.u || 0)} units</b>${R.first ? ' since ' + esc(monthDay(R.first)) : ''}. <button type="button" class="link" data-go="receipts">See every result</button> ${recWhy(R)}</p>` : '';
  const rows = [['The Best 3', '30 min before each game', 'The minute it locks'], ['The Top 10 plays of the day', 0, 1], ['Every character’s official picks, with each one’s breakdown', 0, 1], ['Every character’s parlay, plus the Banker’s', 0, 1],
    ['The members’ chatroom', 0, 1], ['The VIP lounge on Telegram and in the app', 0, 'Yearly plan'], ['Every result, graded in public', 1, 1], ['The slate, Power Rankings, bios and bloodlines', 1, 1], ['The free lounge', 1, 1]];
  const cell = (v, cls) => `<td${cls ? ` class="${cls}"` : ''}>${v === 1 ? YES : v === 0 ? NO : esc(v)}</td>`;
  const plans = ((F.plans || []).length ? F.plans : CFG.plans).filter(x => x && x.name && isFinite(+x.price));
  const plansHtml = plans.length ? `<h2 class="h2">${beta ? 'Plans after the beta' : 'Plans'}</h2>${beta ? '<p class="note">Nothing to buy yet. These open when the beta ends.</p>' : ''}
    <div class="plans">${plans.map(x => `<div class="plan${x.best ? ' best' : ''}${x.id === 'league' ? ' wide' : ''}">${x.best ? '<span class="pl-tag">Best value</span>' : ''}<b>${esc(x.name)}</b><div class="pl-p">$${esc(String(+x.price))}<small>/ ${esc(x.per || '')}</small></div><span>${esc(x.note || '')}</span>${beta ? '' : planBuy(x)}</div>`).join('')}</div>
    ${beta ? '' : '<p class="note">Checkout runs on Whop and opens in a new window. Bought VIP? Your account unlocks with the key from your Whop orders. Cancelling and refunds: <a href="terms.html">Terms</a>.</p>'}` : '';
  const pass = beta ? `<div class="pass"><div class="vip" aria-hidden="true">VIP</div><h3>All access</h3>
      <ul><li>The Best 3 the minute the card locks</li><li>The Top 10 plays of the day</li><li>Every character’s official picks, with each one’s breakdown</li><li>Every character’s parlay, plus the Banker’s</li><li>The members’ chatroom, and on the yearly plan the VIP lounge</li></ul>
      <div class="cost">Free during the beta</div><button type="button" class="btn foil block" data-go="today">See today’s full card</button>
      ${proof}<p class="small">Memberships open when the beta ends. Free stays free.</p></div>`
    : sub ? `<div class="pass"><div class="vip" aria-hidden="true">VIP</div><h3>All access</h3>${lead}
      <ul><li>The Best 3 at lock time, hours before the public</li><li>The Top 10 plays of the day</li><li>Every character’s official picks, with each one’s breakdown</li><li>Every character’s parlay, plus the Banker’s</li><li>The members’ chatroom, and on the yearly plan the VIP lounge</li></ul>
      ${price ? `<div class="cost">${esc(price)}</div>` : ''}<a class="btn foil block" href="${esc(sub)}" ${NEWTAB} data-plan="month">Join VIP, $50 a month</a>${yr ? `<a class="btn line block pl-yr" href="${esc(yr)}" ${NEWTAB} data-plan="year">Go yearly, $300, with the VIP lounge</a>` : ''}
      ${proof}<p class="small">Checkout runs on Whop. Cancel there any time. Bought it already? <button type="button" class="link" data-act="vipkey">Unlock it with your key</button></p></div>` : '';
  const faq = beta ? [['Where do the picks show up?', 'Right here, the minute the card locks, free for everyone during the beta.'], ['Do you guarantee wins?', 'No, and nobody honest can. Every pick is graded in public, losses included, and the full record is on Receipts.'],
      ['What happens after the beta?', 'Memberships open: $50 a month, $300 a year, $100 per league for a season, a $20 two-day pass, or $2 for a single pick. Free stays free.']]
    : [['Where do the picks show up?', 'Right here in the app, the minute the card locks, once your Whop key unlocks your account. The public sees each pick 30 minutes before its game.'], ['Do you guarantee wins?', 'No, and nobody honest can. Every pick is graded in public, losses included, and the full record is on Receipts.'], ['Can I cancel?', 'Any time, in your Whop orders. No contract, and you keep access to the end of what you paid for. How refunds work is in the Terms, linked at the bottom of every page.']];
  el.innerHTML = `<h1 class="title">${beta ? 'Everything’s free during the beta' : 'Get the card before the games'}</h1>
    <p class="lede">${beta ? 'Every pick, every character and every stat line is open while the desk is in beta.' : 'The public sees each pick 30 minutes before its game. Members see the whole card the minute it locks.'}</p>
    <div class="cols join"><div>${pass}
    <article class="slip stubcard"><div class="slip-head"><span>Admit all</span><span>Free</span></div><div class="slip-main"><h3>Follow the desk</h3>
      <p>The free picks before every game, every result and the nightly recap, wherever you scroll. Keep an eye out… now and then we leave something hidden.</p></div>
      <div class="slip-stub"><div class="row">${tg ? `<a class="btn ink" href="${esc(tg)}" target="_blank" rel="noopener">Telegram channel</a>` : ''}${fb ? `<a class="btn paper" href="${esc(fb)}" target="_blank" rel="noopener">Facebook</a>` : ''}${ig ? `<a class="btn paper" href="${esc(ig)}" target="_blank" rel="noopener">Instagram</a>` : ''}${xx ? `<a class="btn paper" href="${esc(xx)}" target="_blank" rel="noopener">X</a>` : ''}</div></div></article>
    </div><div>
    ${plansHtml}
    <h2 class="h2">Free or VIP</h2>${beta ? '<p class="note">During the beta the VIP column is free for everyone.</p>' : ''}
    <div class="paper cmp"><table><thead><tr><th scope="col"><span class="sr">What you get</span></th><th scope="col">Free</th><th scope="col" class="v">VIP</th></tr></thead>
      <tbody>${rows.map(([k, f, v]) => `<tr><th scope="row">${esc(k)}</th>${cell(f)}${cell(v, 'v')}</tr>`).join('')}</tbody></table></div>
    <h2 class="h2">How the desk works</h2>
    <ol class="steps"><li><div><b>Locked every morning</b><span>The card is sealed and time-stamped before the first game. A fingerprint of it goes public right then.</span></div></li>
      <li><div><b>${beta ? 'Open the minute it locks' : 'Opened 30 minutes before each game'}</b><span>${beta ? 'During the beta everyone sees the whole card at once.' : 'Each slip turns over on its own clock. Members have it from the lock.'}</span></div></li>
      <li><div><b>Graded at the final</b><span>Win or lose, the stamp goes on and the result stays on the record.</span></div></li></ol>
    <h2 class="h2">Questions</h2>
    <div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    ${isStandalone() ? '' : `<h2 class="h2">Keep it on your phone</h2><p class="note">TheDesk installs like an app from your browser. No app store, nothing to update.</p><div class="row" style="margin-top:12px"><button type="button" class="btn line" data-act="guide">Show me how</button></div>`}
    </div></div>${F.handle ? `<p class="note" style="margin-top:34px">Run by ${esc(F.handle)}.</p>` : ''}${footHtml()}`;
}

/* ── install guide ── */
const UA = navigator.userAgent || '';
/* ── Inside Telegram (Chris, Nov 15: "facilitate it into a TG app that I'll run in the lounge"). The same public app, opened as a
   Telegram Mini App from the lounge's pinned button: full screen in our colors, Telegram's own back button, no "save to home screen"
   (it already lives in Telegram), swipe-down doesn't close it (pull to refresh keeps working), links open the Telegram way, and
   t.me/<bot>/desk?startapp=props opens straight on that tab. */
const TG = (() => { try { const t = window.Telegram && window.Telegram.WebApp; return t && (t.initData || (t.platform && t.platform !== 'unknown')) ? t : null; } catch (e) { return null; } })();
if (TG) { try { document.documentElement.classList.add('tg'); TG.ready(); TG.expand(); if (TG.disableVerticalSwipes) TG.disableVerticalSwipes();
    if (TG.setHeaderColor) TG.setHeaderColor('#0e1712'); if (TG.setBackgroundColor) TG.setBackgroundColor('#0e1712'); if (TG.setBottomBarColor) TG.setBottomBarColor('#0e1712');
    TG.BackButton && TG.BackButton.onClick(() => go('today', true));
    document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a) return; const h = a.getAttribute('href') || ''; if (!/^https?:/i.test(h) || a.closest('[data-go]')) return;
      e.preventDefault(); try { if (/^https?:\/\/t\.me\//i.test(h) && TG.openTelegramLink) TG.openTelegramLink(h); else TG.openLink(h); } catch (er) { location.href = h; } }, true); } catch (e) { } }
const isStandalone = () => !!TG || (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function device() {
  const ios = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/i.test(UA);
  const named = /FBAN|FBAV|FB_IAB/i.test(UA) ? 'Facebook' : /Instagram/i.test(UA) ? 'Instagram' : /Barcelona|Threads/i.test(UA) ? 'Threads' : /TikTok|musical_ly|Bytedance/i.test(UA) ? 'TikTok' : /Snapchat/i.test(UA) ? 'Snapchat' : /Twitter/i.test(UA) ? 'X' : /Line\//i.test(UA) ? 'Line' : '';
  const webview = named || (ios && !/Safari\//.test(UA)) || (android && /; wv\)/.test(UA));
  const safari = ios ? /Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS/.test(UA) : /Safari\//.test(UA) && !/Chrome|Chromium|Edg\//.test(UA);
  return { kind: ios ? 'iphone' : android ? 'android' : 'computer', inapp: webview ? named || 'this app' : '', safari, mac: /Macintosh/.test(UA) && !ios };
}
const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5m0 0L8 7.5m4-4 4 4"/><path d="M7 11H5.5v9.5h13V11H17"/></svg>';
function guideHtml() {
  const G = S.guide, dv = device(), tab = G.tab, can = !!S.canPrompt;
  const steps = {
    iphone: [dv.kind === 'iphone' && (dv.inapp || !dv.safari) ? 'Open this page in <b>Safari</b>.' : '', `Tap <span class="key">${SHARE}Share</span> at the bottom of Safari.`, 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>. TheDesk is on your home screen.'],
    android: can && dv.kind === 'android' ? ['Tap <b>Install TheDesk</b> below.', 'Tap <b>Install</b> when Android asks. It lands on your home screen.'] : [dv.kind === 'android' && dv.inapp ? 'Open this page in <b>Chrome</b>.' : '', 'Tap <span class="key">⋮</span> at the top right of Chrome.', 'Tap <b>Add to Home screen</b>, then <b>Install</b>.', 'Open TheDesk from your home screen.'],
    computer: can && dv.kind === 'computer' ? ['Click <b>Install TheDesk</b> below.', 'Click <b>Install</b>. It opens in its own window and sits with your other apps.'] : ['In <b>Chrome</b> or <b>Edge</b>, click the install icon at the right end of the address bar.', 'Click <b>Install</b>.', 'On a Mac with <b>Safari</b>: open the <b>File</b> menu and choose <b>Add to Dock</b>.'],
  }[tab].filter(Boolean);
  const warn = dv.inapp && tab === dv.kind ? `<p class="warn"><b>You’re inside ${esc(dv.inapp === 'this app' ? 'an app’s built-in browser' : dv.inapp + '’s browser')}.</b> It can’t add apps to your phone. Tap the ••• menu and choose <b>Open in ${dv.kind === 'iphone' ? 'Safari' : 'Chrome'}</b>, or copy the link and paste it there.</p>` : '';
  const main = can && tab === dv.kind ? '<button type="button" class="btn ink" data-act="install">Install TheDesk</button>' : dv.inapp && tab === dv.kind ? '<button type="button" class="btn ink" data-act="copylink">Copy the link</button>' : '';
  return `<div class="scrim" data-act="guide-close"><div class="guide" role="dialog" aria-modal="true" aria-labelledby="gT" tabindex="-1">
    <div class="guide-top"><img src="../brand/icon-192.png" width="60" height="60" alt=""><div><h2 id="gT">Put TheDesk on your home screen</h2><p class="sub">The best way to use TheDesk. Saved as an app, you stay signed in, so your D$ and your tickets are one tap away and you never have to log in again. No app store, nothing to update.</p></div></div>
    <div class="dev" role="group" aria-label="Your device">${[['iphone', 'iPhone'], ['android', 'Android'], ['computer', 'Computer']].map(([k, l]) => `<button type="button" data-act="guide-tab" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div>
    ${warn}<ol class="how">${steps.map(s => `<li><span>${s}</span></li>`).join('')}</ol>
    <div class="row">${main}<button type="button" class="btn paper" data-act="guide-done">${G.first ? 'Go to today’s card' : 'Done'}</button></div></div></div>`;
}
function openGuide(first) {
  pillHide(); S.guide = { tab: device().kind, first: !!first }; $('#guideRoot').innerHTML = guideHtml();
  const g = $('.guide'); if (g && !first) g.focus();
}
function closeGuide() { const g = store.get('guide') || {}; S.guide = null; $('#guideRoot').innerHTML = ''; store.set('guide', { at: Date.now(), n: (g.n || 0) + 1 }); }
function chip() { $('#installChip').hidden = isStandalone(); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.canPrompt = e; if (S.guide) $('#guideRoot').innerHTML = guideHtml(); });
window.addEventListener('appinstalled', () => { S.canPrompt = null; closeGuide(); $('#installChip').hidden = true; toast('TheDesk is installed'); });

/* ── shell ── */
function toast(msg) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--tabs) + 22px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:96;background:#15130F;color:#F6F1E4;padding:11px 16px;border-radius:10px;font-weight:650;font-size:14.5px;box-shadow:0 10px 24px rgba(0,0,0,.45);max-width:88vw;text-align:center'; document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600);
}
async function share() {
  const T = S.feed && S.feed.today; if (!T) return;
  const lines = (T.picks || []).map((x, i) => (x.hidden ? `${i + 1}. Sealed until 30 minutes before the game` : `${i + 1}. ${readPick(x).big} ${odds(x.price)}${x.game ? ` (${[matchup(x), x.start && x.hit == null && !x.push ? whenLabel(x.start) : ''].filter(Boolean).join(', ')})` : ''}${x.hit === true ? ' (won)' : x.hit === false ? ' (lost)' : x.push ? ' (push)' : ''}`));
  const text = `TheDesk, ${shortDay(T.d)}\n${lines.join('\n')}`;
  try { if (navigator.share) { await navigator.share({ title: 'TheDesk', text, url: CFG.home }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(`${text}\n${CFG.home}`); toast('Card copied'); } catch { toast('Couldn’t copy the card'); }
}
/* ── Challenges + Leagues (v3.1.0, Chris, Nov 15: "evolve them both to the 10th power"). The 1,000-challenge library lives in
   chal-lib.js (the same file the server enforces). Runs climb six checkpoints on a road map, pay XP on the way and D$ + XP at the
   finish. Leagues are run by the desk: it opens them, members join, the podium is paid in D$. Play money only. */
const CX = { board: null, at: 0, f: store.get('cxf') || { d: 0, t: '', r: '', s: '', q: '', sort: 'feat' }, show: 24, open: '' }, LGX = { list: null, at: 0, one: {}, open: '', focus: '', lit: null };
const CHN = id => { const c = chal(id); return c ? c.name : id; };
const cxLeft = ms => { if (ms <= 0) return 'time’s up'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 60e3); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };
const cxTook = ms => { const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d ? `${d}d ${h}h` : `${Math.max(1, h)}h`; };
const runPct = r => Math.max(0, Math.min(1, Math.log(Math.max(r.bal, 1) / r.start) / Math.log(r.goal / r.start)));
const liveRuns = () => ((AC.me && AC.me.runs) || []).filter(r => r.status === 'live' && r.ends > Date.now());
const liveLgs = () => ((AC.me && AC.me.leagues) || []).filter(g => g.status === 'live');
const tierOfId = id => CTIERS.find(t => t.id === id) || CTIERS[0];
const tierChip = c => `<span class="tchip" style="--tc:${c.color}">${esc(c.tierName)}</span>`;
const fromKey = () => { const v = S.ddFrom || ''; if (v.startsWith('run:') && liveRuns().some(r => 'run:' + r.rid === v)) return v; if (v.startsWith('lg:') && liveLgs().some(g => 'lg:' + g.lid === v)) return v; return ''; };
async function chalLoad(force) { if (!force && CX.board && Date.now() - CX.at < 30e3) return; try { const r = await fetch(CFG.chat + '/acct/chal', { cache: 'no-store' }); if (r.ok) { CX.board = await r.json(); CX.at = Date.now(); if (S.tab === 'challenges') viewChallenges(); } } catch (e) { } }
async function lgsLoad(force) { if (!force && LGX.list && Date.now() - LGX.at < 30e3) return; try { const r = await fetch(CFG.chat + '/acct/lgs', { cache: 'no-store' }); if (r.ok) { LGX.list = await r.json(); LGX.at = Date.now(); if (S.tab === 'leagues') viewLeagues(); } } catch (e) { } }
async function lgOneLoad(lid) { try { const r = await fetch(CFG.chat + '/acct/lgs/one?id=' + encodeURIComponent(lid), { cache: 'no-store' }); if (r.ok) { LGX.one[lid] = await r.json(); if (S.tab === 'leagues') viewLeagues(); } } catch (e) { } }
const compSwitch = on => `<div class="compsw" role="tablist">${[['challenges', '🎯 Challenges'], ['leagues', '🏆 Leagues']].map(([t, l]) => `<button type="button" role="tab" aria-selected="${on === t}" class="${on === t ? 'on' : ''}" data-go="${t}">${l}</button>`).join('')}</div>`;
const signCta = what => `<div class="paper ddpitch"><b>Sign in to ${what}</b><p>Free: an account comes with D$1,000 of play money. It buys you into challenges and leagues and backs your own tickets. Finish challenges and win leagues for D$ prizes and XP.</p><div class="row"><button type="button" class="btn sm" data-go="me">Sign in or sign up</button></div></div>`;
/* the player card: rank, XP to the next rank, trophies by tier, prizes won */
function playerCard() { const M = AC.me; if (!M) return ''; const R = M.rank || rankOf(M.xp || 0), T = M.trophies || {}, W = M.wallet || {};
  return `<section class="xpcard"><div class="xc-top"><div class="xc-rank"><small>Rank</small><b>${esc(R.name)}</b></div><div class="xc-xp"><b>${(M.xp || 0).toLocaleString('en-US')}</b><small>XP</small></div></div>
    <div class="xc-bar"><i style="width:${Math.round((R.pct || 0) * 100)}%"></i></div><p class="xc-next">${R.next ? `${(R.next - (M.xp || 0)).toLocaleString('en-US')} XP to <b>${esc(R.nextName)}</b>` : 'Top rank. Legend status.'}</p>
    <div class="xc-tr">${CTIERS.map(t => `<span style="--tc:${t.color}"><b>${T[t.id] || 0}</b>${esc(t.name)}</span>`).join('')}</div>
    <div class="xc-st"><span><b>${dd$(W.bal || 0)}</b> in your wallet</span><span><b>${liveRuns().length}</b>/3 runs live</span><span><b>${dd$(W.prize || 0)}</b> in prizes</span></div>
    ${(M.xplog || []).length ? `<details class="xc-log"><summary>Recent XP</summary>${M.xplog.slice(0, 8).map(x => `<p><span>${esc(x.why)}</span><b>+${x.xp} XP${x.dd ? ` · +${dd$(x.dd)}` : ''}</b></p>`).join('')}</details>` : ''}</section>`; }
/* the road map: six checkpoints on a track, the pace marker, and where the run stands */
function roadmap(c, r, proj, gh) { const cps = checkpoints(c), bal = r ? r.bal : c.start, day = r ? (Date.now() - r.ts) / 864e5 : 0, pace = paceAt(c, day), p = r ? runPct(r) : 0;
  const pacePct = Math.max(0, Math.min(1, Math.log(pace / c.start) / Math.log(c.goal / c.start)));
  /* v62 · where the run lands if its open tickets cash: a ghost on the track, and the stop it would reach */
  const pp = r && proj > bal ? runPct({ ...r, bal: proj }) : 0, nx = cps.find(x => bal < x.amt) || null, reach = r && proj > bal ? cps.filter(x => bal < x.amt && proj >= x.amt).pop() : null;
  return `<div class="road"><div class="rd-track"><i class="rd-fill" style="width:${(p * 100).toFixed(1)}%"></i>${pp > p ? `<i class="rd-ghost" style="left:${(p * 100).toFixed(1)}%;width:${((pp - p) * 100).toFixed(1)}%"></i>` : ''}${r ? `<i class="rd-pace" style="left:${(pacePct * 100).toFixed(1)}%" title="pace"></i>` : ''}${r && gh != null ? `<i class="rd-gh" style="left:${(runPct({ ...r, bal: gh }) * 100).toFixed(1)}%" title="the ghost: ${esc(dd$(gh))}" aria-label="the ghost, ${esc(dd$(gh))}">👻</i>` : ''}
    ${cps.map((x, i) => { const at = (i + 1) / cps.length * 100, hit = bal >= x.amt; return `<button type="button" class="rd-cp${hit ? ' hit' : ''}${i === cps.length - 1 ? ' vault' : ''}${nx === x ? ' nx' : ''}" style="left:${at}%" data-act="stepopen" data-cid="${esc(c.id)}" data-rid="${r ? esc(r.rid) : ''}" data-i="${i}" aria-label="Step ${i + 1}, ${esc(x.name)}, ${esc(dd$(x.amt))}: what it takes"><em>${i === cps.length - 1 ? '🏆' : hit ? '✓' : i + 1}</em></button>`; }).join('')}</div>
    <div class="rd-names">${cps.map((x, i) => `<button type="button" class="${bal >= x.amt ? 'hit' : ''}${nx === x ? ' nx' : ''}" data-act="stepopen" data-cid="${esc(c.id)}" data-rid="${r ? esc(r.rid) : ''}" data-i="${i}"><b>${esc(x.name)}</b>${dd$(x.amt)}</button>`).join('')}</div>
    <p class="rd-tap">Tap any step to see what it takes from here.</p>
    ${r ? `<p class="rd-pacetxt ${bal >= pace ? 'up' : 'dn'}">${bal >= pace ? '▲ Ahead of pace' : '▼ Behind pace'}: the plan wants ${dd$(pace)} by now.${nx && r && r.status === 'live' ? ` <span class="rd-next">${dd$(nx.amt - bal)} to ${esc(nx.name)}${reach ? ` · a cash takes you past <b>${esc(reach.name)}</b>` : ''}</span>` : ''}</p>` : ''}</div>`; }
/* ── v64 · Nov 23, Chris: tap every roadmap step to see what it takes, recalibrated when the step before cashed a little longer or
   shorter. Each checkpoint opens a sheet worked from the live balance: the pace, the straight cashes each route needs with their chances,
   the route's tickets, the one-ticket shot and what comes after. ── */
const SX = { cid: '', rid: '', i: -1 };
const sxRng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const sxHash = s0 => { let h = 2166136261; for (const ch of String(s0)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const routeK = (c, route) => { const R = ROUTES[route] || ROUTES.stairs; return c.rule === 'singles' ? 1 : c.rule === 'two' ? 2 : c.rule === 'three' ? Math.max(3, R.k) : R.k; };
const legDec = c => (RULES[c.rule] || {}).dec || 1.909, legFair = c => (RULES[c.rule] || {}).fair || 0.515;
const amOf = d => (d >= 2 ? '+' + Math.round((d - 1) * 100) : '−' + Math.round(100 / Math.max(0.01, d - 1)));
/* every ticket on the route cashes at the rule's usual price: the tickets from here to the step (one a day), what each stakes and where it leaves the run */
function stepPath(c, route, bal, target, max = 40) { const dec = legDec(c), k = routeK(c, route), cps = checkpoints(c).map(x => x.amt), out = []; let b = bal, safe = 0, cp = cps.filter(x => x <= bal).length;
  while (b + safe < target - 0.004 && out.length < max && b >= 1) { const st = Math.min(b, orderFor(route, b, c.start).stake); let back;
    if (route === 'twolane') { back = st * 0.6 * dec * dec; b = b - st + back; }
    else { back = st * Math.pow(dec, k); if (route === 'heist') { const prof = back - st; safe += prof * 0.25; b = b - st + back - prof * 0.25; } else b = b - st + back; }
    if (route === 'elevator') while (cp < cps.length && b + safe >= cps[cp]) { safe += b / 2; b /= 2; cp++; }
    out.push({ st: Math.round(st * 100) / 100, k: route === 'twolane' ? 2 : k, after: Math.round((b + safe) * 100) / 100 }); }
  return { steps: out, ok: b + safe >= target - 0.004 }; }
/* the chance of getting there in the days left, on the route (the same coin the finish odds use, stopping at this step) */
const SXM = new Map();
function stepSim(c, route, bal, target, days, runs = 400) { const key = [c.id, route, Math.round(bal * 100), target, days].join('|'); if (SXM.has(key)) return SXM.get(key); if (SXM.size > 400) SXM.clear();
  const dec = legDec(c), p = legFair(c), k = routeK(c, route), cps = checkpoints(c).map(x => x.amt), cp0 = cps.filter(x => x <= bal).length, rnd = sxRng(sxHash(key)); let ok = 0;
  for (let n = 0; n < runs; n++) { let b = bal, safe = 0, cp = cp0;
    for (let d = 0; d < days && b + safe < target && b >= 1; d++) { const st = Math.min(b, orderFor(route, b, c.start).stake);
      if (route === 'twolane') { const a = st * 0.6, m = st * 0.4; b -= st; if (rnd() < p && rnd() < p) b += a * dec * dec; let w = 1; for (let i = 0; i < 4; i++) if (rnd() >= p) w = 0; if (w) b += m * Math.pow(dec, 4); }
      else { let w = 1; for (let i = 0; i < k; i++) if (rnd() >= p) { w = 0; break; } b -= st; if (w) { const ret = st * Math.pow(dec, k); if (route === 'heist') { const prof = ret - st; safe += prof * 0.25; b += ret - prof * 0.25; } else b += ret; } }
      if (route === 'elevator') while (cp < cps.length && b + safe >= cps[cp]) { safe += b / 2; b /= 2; cp++; } }
    if (b + safe >= target) ok++; }
  const v = ok / runs; SXM.set(key, v); return v; }
function stepSheet() { const c = chal(SX.cid); if (!c) return ''; const cps = checkpoints(c), i = Math.max(0, Math.min(cps.length - 1, SX.i)), cp = cps[i], nm = esc(cp.name);
  const r = SX.rid ? ((AC.me && AC.me.runs) || []).find(x => x.rid === SX.rid) || null : null, live = !!(r && r.status === 'live' && r.ends > Date.now());
  const bal = r ? +r.bal || 0 : c.start, route = r ? r.route : CX.route && CX.route[0] === c.id ? CX.route[1] : c.route, daysLeft = live ? Math.max(1, Math.ceil((r.ends - Date.now()) / 864e5)) : r ? 0 : c.days;
  const day = r ? Math.max(0, (Date.now() - r.ts) / 864e5) : 0, pace = paceAt(c, day), hit = bal >= cp.amt;
  let planDay = c.days; for (let d = 0; d <= c.days; d++) if (paceAt(c, d) >= cp.amt - 0.005) { planDay = d; break; }
  const OPEN = r ? runBets(r).filter(b => b.status === 'open') : [], proj = bal + OPEN.reduce((a, b) => a + (ddTicketNow(b).q > 0 ? b.stake * b.dec : 0), 0);
  const nav = (j, t) => `<button type="button" class="btn ghost sm" data-act="stepopen" data-cid="${esc(c.id)}" data-rid="${esc(SX.rid)}" data-i="${j}">${t}</button>`;
  const head = `<div class="cs-hero sx-hero"><span class="cs-n">${esc(c.name)} · step ${i + 1} of ${cps.length}${i === cps.length - 1 ? ', the goal' : ''}</span><h2>${i === cps.length - 1 ? '🏆 ' : ''}${nm}</h2><p class="sx-amt"><b>${dd$(cp.amt)}</b>${hit ? '<span class="sx-hit">✓ Reached</span>' : ''}</p></div>`;
  if (r && !live && !hit) return `<div class="sheet-bg" data-act="stepclose"></div><section class="csheet sxs" role="dialog" aria-label="${nm}" style="--tc:${c.color}"><button type="button" class="cs-x" data-act="stepclose" aria-label="Close">✕</button>${head}<div class="sx-box"><p>This run is over: it ended at ${dd$(bal)}, ${dd$(cp.amt - bal)} short of ${nm}.</p></div><div class="sx-nav">${i ? nav(i - 1, '← ' + esc(cps[i - 1].name)) : '<span></span>'}${i < cps.length - 1 ? nav(i + 1, esc(cps[i + 1].name) + ' →') : ''}</div></section>`;
  const sims = hit ? [] : Object.keys(ROUTES).map(k => { const P = stepPath(c, k, bal, cp.amt); return { k, n: P.steps.length, ok: P.ok, p: stepSim(c, k, bal, cp.amt, daysLeft || 1) }; }).sort((a, b) => b.p - a.p || a.n - b.n);
  const best = sims[0], mine = sims.find(x => x.k === route), path = hit ? null : stepPath(c, route, bal, cp.amt), dec = legDec(c), R = ROUTES[route] || ROUTES.stairs, RU = RULES[c.rule];
  const stand = hit ? `<div class="sx-box ok"><p><b>Reached.</b> The run holds ${dd$(bal)}: past ${nm} by ${dd$(bal - cp.amt)}.${i < cps.length - 1 ? ` Next up is ${esc(cps[i + 1].name)} at ${dd$(cps[i + 1].amt)}.` : ''}</p></div>`
    : `<div class="sx-box"><div class="sx-big"><span><small>${r ? 'The run now' : 'You start with'}</small><b>${dd$(bal)}</b></span><i aria-hidden="true">→</i><span><small>${nm}</small><b>${dd$(cp.amt)}</b></span><span class="sx-x"><small>It takes</small><b>×${(cp.amt / Math.max(0.01, bal)).toFixed(2)}</b></span></div>
      <p>${dd$(cp.amt - bal)} to go.${r ? ` Worked out from the run’s ${dd$(bal)} as it stands, so every ticket that cashes at a longer or shorter price than planned resets this.` : ''}${OPEN.length && proj > bal ? ` If your open ticket${OPEN.length > 1 ? 's cash' : ' cashes'}, the run goes to ${dd$(proj)}${proj >= cp.amt ? `, past ${nm}.` : `: then ${dd$(cp.amt - proj)} to go.`}` : ''}</p></div>`;
  const plan = r ? `<p class="sx-plan ${bal >= pace ? 'up' : 'dn'}">${bal >= pace ? '▲' : '▼'} The plan wants ${dd$(pace)} by now, so you’re ${bal >= pace ? 'ahead' : 'behind'} by ${dd$(Math.abs(bal - pace))}. On pace, ${nm} comes on day ${planDay} of ${c.days}${hit ? '' : `; you’ve got ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}.</p>` : `<p class="sx-plan">On pace, ${nm} comes on day ${planDay} of ${c.days}.</p>`;
  const rowsHtml = hit ? '' : `<h3 class="sx-h">The best way there</h3><p class="note">Each route from ${dd$(bal)}: how many straight cashes it takes, and the chance of getting there in the ${daysLeft || c.days} day${(daysLeft || c.days) === 1 ? '' : 's'}${r ? ' left' : ''} at a ticket a day.${live ? ' Tap one to switch the run to it.' : ''}</p>
    <div class="sx-routes">${sims.map(x => { const Rk = ROUTES[x.k], tag = [x.k === route ? '<em>your route</em>' : '', x === best ? '<em class="g">best odds</em>' : ''].join('');
      return `<button type="button" class="csr sx-r${x.k === route ? ' on' : ''}" data-act="${live ? 'steproute' : 'stepsetroute'}" data-route="${x.k}" aria-pressed="${x.k === route}"><span class="csr-i">${Rk.icon}</span><span class="csr-b"><b>${esc(Rk.name)} ${tag}</b><small>${x.ok ? `${x.n} straight cash${x.n === 1 ? '' : 'es'} at a ticket a day` : 'cashing alone won’t get there in time'}</small></span><span class="csr-p"><b>${runOddsTxt(x.p)}</b>${x.p > 0 && x.p < 0.5 ? `<small class="sx-1in">1 in ${p1in(x.p)}</small>` : ''}</span></button>`; }).join('')}</div>
    ${best && mine && best.k !== route && best.p > mine.p * 1.25 + 0.01 ? `<p class="sx-tip">💡 ${esc(ROUTES[best.k].name)} gets there ${runOddsTxt(best.p)} of the time against ${runOddsTxt(mine.p)} on ${esc(R.name)}.</p>` : ''}`;
  const pathHtml = hit || !path ? '' : `<h3 class="sx-h">${esc(R.icon)} ${esc(R.name)}, ticket by ticket</h3><p class="note">${esc(R.desc)} Every order is sized from the balance the last ticket left, at the rule’s usual price (${esc(amOf(dec))} a leg).</p>
    <ol class="sx-path">${path.steps.slice(0, 6).map((x, j) => `<li><span class="sx-n">${j + 1}</span><span>${dd$(x.st)} on a ${x.k === 1 ? 'single' : x.k + '-leg ticket'} <small>(${esc(amOf(Math.pow(dec, x.k)))})</small> → <b>${dd$(x.after)}</b>${x.after >= cp.amt - 0.004 ? ` <em>✓ ${nm}</em>` : ''}</span></li>`).join('')}${path.steps.length > 6 ? `<li class="more"><span class="sx-n">…</span><span>${path.steps.length - 6} more cash${path.steps.length - 6 === 1 ? '' : 'es'} after that</span></li>` : ''}${!path.ok ? '<li class="more"><span class="sx-n">!</span><span>At these stakes the route runs out of days before it gets there. A faster route, or a bigger ticket, closes the gap.</span></li>' : ''}</ol>`;
  let shot = '';
  if (!hit && bal >= 1) { const need = cp.amt / bal; let k1 = Math.max(1, Math.ceil(Math.log(need) / Math.log(dec) - 1e-9)); if (c.rule === 'singles') k1 = 1; else if (c.rule === 'two') k1 = 2; else if (c.rule === 'three') k1 = Math.max(3, k1); else if (c.rule === 'world') k1 = Math.max(2, k1);
    const d1 = c.rule === 'singles' ? need : Math.pow(dec, k1), p1 = c.rule === 'singles' ? Math.min(0.9, 0.95 / need) : Math.pow(legFair(c), k1), can = c.rule === 'singles' || d1 >= need - 1e-9;
    shot = can ? `<div class="sx-shot"><b>Or one ticket.</b> Everything (${dd$(bal)}) on ${k1 === 1 ? `a single at ${esc(amOf(d1))}` : `a ${k1}-leg parlay, about ${esc(amOf(d1))}`} gets to ${nm} in one go${d1 > need * 1.05 ? `, landing at ${dd$(bal * d1)}` : ''}. It hits about ${runOddsTxt(p1)} of the time${p1 < 0.5 ? ` (1 in ${p1in(p1)})` : ''}, and a miss ends the run.</div>`
      : `<div class="sx-shot">No single ticket gets there under this rule (${esc(RU.desc)}). It takes the steps above.</div>`; }
  const after = i < cps.length - 1 ? `<p class="sx-next">Then <b>${esc(cps[i + 1].name)}</b> at ${dd$(cps[i + 1].amt)}: another ×${(cps[i + 1].amt / cp.amt).toFixed(2)}.</p>` : `<p class="sx-next">This is the goal: hit ${dd$(c.goal)} and the run pays <b>+${c.xp} XP and a ${dd$(c.prize)} prize</b>.</p>`;
  const acts = live && !hit ? `<div class="cs-go sx-go"><button type="button" class="btn foil" data-act="qpopen" data-rid="${esc(r.rid)}">⚡ Quick Pick</button><button type="button" class="btn line" data-act="qpown" data-rid="${esc(r.rid)}">✍️ Pick my own</button></div>` : '';
  return `<div class="sheet-bg" data-act="stepclose"></div><section class="csheet sxs" role="dialog" aria-label="${nm}: what it takes" style="--tc:${c.color}">
    <button type="button" class="cs-x" data-act="stepclose" aria-label="Close">✕</button>${head}
    <div class="sx-dots" aria-hidden="true">${cps.map((x, j) => `<i class="${bal >= x.amt ? 'hit' : ''}${j === i ? ' on' : ''}"></i>`).join('')}</div>
    ${stand}${plan}${rowsHtml}${pathHtml}${shot}${after}${acts}
    <div class="sx-nav">${i ? nav(i - 1, '← ' + esc(cps[i - 1].name)) : '<span></span>'}${i < cps.length - 1 ? nav(i + 1, esc(cps[i + 1].name) + ' →') : ''}</div>
    <p class="note">Desk Dollars, play money. The chances are a quick simulation at the rule’s usual prices; real tickets cash at their own prices, and the sheet works it out again from the balance they leave.</p></section>`; }
function stepPaint() { const n = $('#cxSheet'); if (!n) return; const c0 = n.querySelector('.csheet'), y = c0 ? c0.scrollTop : 0, same = n.dataset.sx === SX.cid + '|' + SX.i + '|' + SX.rid;
  n.innerHTML = SX.i >= 0 ? stepSheet() : CX.open ? chalSheet(CX.open) : ''; n.dataset.sx = SX.cid + '|' + SX.i + '|' + SX.rid; const c2 = n.querySelector('.csheet'); if (c2 && same) { c2.classList.add('still'); c2.scrollTop = y; }
  document.body.classList.toggle('sheet-on', !!n.innerHTML.trim()); }
/* ── v64 · Nov 23, 11:26 PM, Chris: "if you can activate the ghost runs where you can run the challenge side by side with the top character
   in the particular lane the challenge focuses on". 👻 Race a ghost: the character with the most units in the run's lane (its rule and
   sport) runs the same challenge from the same start on the same route, a ticket a day from its own most confident calls in the lane
   (the desk publishes those tickets as ghost.json). Side by side on the run card, and a ghost on the road map. ── */
const GH = { data: null, at: 0, busy: false, err: '' };
const ghOn = rid => { try { return localStorage.getItem('tdp.ghost.' + rid) === '1'; } catch (e) { return false; } };
const ghSet = (rid, v) => { try { if (v) localStorage.setItem('tdp.ghost.' + rid, '1'); else localStorage.removeItem('tdp.ghost.' + rid); } catch (e) { } };
async function ghLoad(force) { if (GH.busy || (!force && GH.data && Date.now() - GH.at < 10 * 60e3)) return GH.data; GH.busy = true;
  try { const got = (await Promise.all(CFG.ghosts.map(u => getJSON(u)))).filter(j => j && j.lanes && Array.isArray(j.days)); GH.data = got.sort((a, b) => (b.gen || 0) - (a.gen || 0))[0] || GH.data; GH.at = Date.now(); GH.err = GH.data ? '' : 'The ghosts aren’t published yet. The desk posts them with its picks.'; }
  catch (e) { GH.err = 'Couldn’t load the ghosts.'; } finally { GH.busy = false; } return GH.data; }
const ghLane = c => (GH.data && GH.data.lanes && GH.data.lanes[`${c.rule}|${c.sport}`]) || null;
/* the ghost's run: its tickets staked on the run's route from the run's start, day by day from the day the run began */
function ghostPath(c, r, L) { const G = GH.data, days = (G && G.days) || [], route = r.route, ks = Object.keys(L.k || {}).map(Number).filter(Boolean); if (!ks.length) return null;
  const near = k => (L.k[k] ? k : ks.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a), ks[0])), kA = near(route === 'twolane' ? 2 : routeK(c, route)), kB = route === 'twolane' ? near(4) : null;
  const d0 = deskDay(r.ts), dEnd = r.status === 'live' ? deskDay() : deskDay(r.done || r.ends || Date.now()), today = deskDay(), cps = checkpoints(c).map(x => x.amt), out = { b: c.start, safe: 0, w: 0, l: 0, p: 0, open: 0, done: 0, bust: false, strip: [], kA, kB };
  let cp = 0;
  days.forEach((d, i) => { if (d < d0 || d > dEnd || out.done || out.bust) return; const tA = (L.k[kA] || [])[i], tB = kB ? (L.k[kB] || [])[i] : null; if (!tA && !tB) { out.strip.push({ d, r: '' }); return; }
    const st = Math.min(out.b, orderFor(route, out.b, c.start).stake); if (st < 0.01) return; let res = '';
    const one = (t, stake) => { if (!t) return 0; const [x, dec] = t; if (x === 9) { if (d === today) { out.open += stake * dec; res = res || 'o'; return -stake; } return 0; } if (x === 0) { out.l++; res = res === 'w' ? 'w' : 'l'; return -stake; } if (x === 2) { out.p++; res = res || 'p'; return 0; } out.w++; res = 'w'; return stake * (dec - 1); };
    let delta = route === 'twolane' ? one(tA, st * 0.6) + one(tB, st * 0.4) : one(tA, st);
    if (route === 'heist' && delta > 0) { out.safe += delta * 0.25; delta *= 0.75; }
    out.b = Math.max(0, out.b + delta);
    if (route === 'elevator') while (cp < cps.length && out.b + out.safe >= cps[cp]) { out.safe += out.b / 2; out.b /= 2; cp++; }
    out.strip.push({ d, r: res });
    if (out.b + out.safe >= c.goal) out.done = Math.round((Date.parse(d) - Date.parse(d0)) / 864e5) + 1; else if (out.b + out.safe < 1 && !out.open) out.bust = true; });
  out.bal = Math.round((out.b + out.safe) * 100) / 100; out.proj = Math.round((out.b + out.safe + out.open) * 100) / 100; return out; }
/* ── v81 · Nov 26 (HISTORY.md): every character with 8+ graded calls in the run's lane has a ghost: race one, tail another, see the field ── */
const ghUnpack = s0 => String(s0 || '').split(',').map(x => { if (!x) return null; const i = x.indexOf(':'); return [+x.slice(0, i), +x.slice(i + 1)]; });
const GHC = new Map();
function ghChars(c) { const G = GH.data, L = ghLane(c); if (!G || !L) return []; const key = (G.gen || 0) + '|' + c.rule + '|' + c.sport; if (GHC.has(key)) return GHC.get(key);
  const A = Array.isArray(L.all) && L.all.length ? L.all.map(x => (x.k ? x : { ...x, k: Object.fromEntries(Object.entries(x.r || {}).map(([kk, s1]) => [kk, ghUnpack(s1)])) })) : L.k ? [{ v: L.v, n: L.n, c: L.c, w: L.w, l: L.l, u: L.u, k: L.k, t: L.t }] : [];
  if (GHC.size > 40) GHC.clear(); GHC.set(key, A); return A; }
const ghPref = (rid, kind) => { try { return localStorage.getItem(`tdp.gh${kind}.${rid}`) || ''; } catch (e) { return ''; } };
const ghPrefSet = (rid, kind, v) => { try { if (v) localStorage.setItem(`tdp.gh${kind}.${rid}`, v); else localStorage.removeItem(`tdp.gh${kind}.${rid}`); } catch (e) { } };
/* the ghost you race: the one you picked, else the best in the lane (the desk's default) */
function ghRival(c, r) { const A = ghChars(c); if (!A.length) return null; const v = ghPref(r.rid, 'v'), L = ghLane(c); return A.find(x => x.v === v) || A.find(x => L && x.v === L.v) || A[0]; }
function ghTail(c, r) { const v = ghPref(r.rid, 't'); return v ? ghChars(c).find(x => x.v === v) || null : null; }
const ghShort = n => String(n || '').replace(/^The /, '');
const ghRec = P => `${P.w}–${P.l}${P.p ? '–' + P.p : ''}`;
const ghStatus = (P, live) => P.done ? `Finished · day ${P.done}` : P.bust ? 'Busted' : P.open ? `In play → ${dd$(P.proj)}` : live ? 'Running' : 'Out of time';
/* the whole field: every character's run in this challenge from your start, plus you, richest first */
function ghField(c, r) { const rows = ghChars(c).map(x => { const P = ghostPath(c, r, x); return P ? { x, P, bal: P.bal } : null; }).filter(Boolean);
  rows.push({ me: true, bal: +r.bal || 0 }); rows.sort((a, b) => b.bal - a.bal || (a.me ? -1 : b.me ? 1 : 0)); return rows; }
function ghTicketHtml(x, P, lab) { const tk = x.t && (x.t[P.kA] || (P.kB && x.t[P.kB])); if (!tk) return '';
  return `<div class="gh-tk"><small>${lab}</small>${tk.map(([pk, pr, rr]) => `<span class="${rr === 1 ? 'w' : rr === 0 ? 'l' : rr === 2 ? 'p' : ''}">${rr === 1 ? '✓ ' : rr === 0 ? '✗ ' : ''}${esc(pk)} ${esc(odds(pr))}</span>`).join('')}</div>`; }
function ghostHtml(c, r) { if (!ghOn(r.rid)) return r.status === 'live' ? `<button type="button" class="gh-btn" data-act="ghoston" data-rid="${esc(r.rid)}"><span aria-hidden="true">👻</span> Race a ghost <small>a character runs this same challenge beside you, from your start. Pick any of them.</small></button>` : '';
  if (!GH.data) { if (!GH.busy) ghLoad().then(() => runsRepaint(), () => runsRepaint()); return `<div class="gh-box"><p class="gh-wait">${GH.err ? esc(GH.err) : '👻 Calling up the ghosts…'}</p><button type="button" class="gh-x" data-act="ghostoff" data-rid="${esc(r.rid)}">Hide</button></div>`; }
  const A = ghChars(c), X = ghRival(c, r); if (!X) return `<div class="gh-box"><p class="gh-wait">👻 No character has 8+ graded picks in this lane yet (${esc(RULES[c.rule].lab)}${c.sport !== 'any' ? ', ' + esc(SPORTS[c.sport]) : ''}). The ghosts show up once one does.</p><button type="button" class="gh-x" data-act="ghostoff" data-rid="${esc(r.rid)}">Hide</button></div>`;
  const P = ghostPath(c, r, X); if (!P) return '';
  const you = +r.bal || 0, diff = Math.round((you - P.bal) * 100) / 100, col = okColor(X.c), live = r.status === 'live', L = ghLane(c), best = L && X.v === L.v;
  const lead = Math.abs(diff) < 0.005 ? 'Dead even' : diff > 0 ? `You’re ahead by ${dd$(diff)}` : `${ghShort(X.n)} leads by ${dd$(-diff)}`;
  const F = ghField(c, r), myRank = F.findIndex(z => z.me) + 1, TX = ghTail(c, r), TP = TX && TX.v !== X.v ? ghostPath(c, r, TX) : null;
  const opts = sel => A.map(x => `<option value="${esc(x.v)}"${x.v === sel ? ' selected' : ''}>${esc(ghShort(x.n))} · ${x.w}–${x.l}, ${x.u >= 0 ? '+' : '−'}${Math.abs(x.u).toFixed(1)}u</option>`).join('');
  const field = `<details class="gh-field"${ghPref(r.rid, 'f') === '1' ? ' open' : ''} data-toggle="ghfield" data-rid="${esc(r.rid)}"><summary><b>Where you stand: ${myRank === 1 ? '1st' : myRank === 2 ? '2nd' : myRank === 3 ? '3rd' : myRank + 'th'} of ${F.length}</b><small>every character running this challenge from your start</small></summary>
    <ol class="ghf">${F.map((z, i) => z.me ? `<li class="me"><span class="ghf-n">${i + 1}</span><span class="ghf-w"><b>You</b><small>${r.w || 0}–${r.l || 0}${r.p ? '–' + r.p : ''} in this challenge</small></span><span class="ghf-b">${dd$(z.bal)}</span><span class="ghf-a"></span></li>`
      : `<li style="--gc:${okColor(z.x.c)}"><span class="ghf-n">${i + 1}</span><span class="ghf-w"><b><i></i>${esc(ghShort(z.x.n))}${z.x.v === X.v ? ' <em>racing</em>' : TX && z.x.v === TX.v ? ' <em>tailing</em>' : ''}</b><small>${ghRec(z.P)} in this challenge · ${esc(ghStatus(z.P, live))}</small></span><span class="ghf-b">${dd$(z.bal)}</span>
        <span class="ghf-a">${z.x.v !== X.v ? `<button type="button" data-act="ghrace" data-rid="${esc(r.rid)}" data-v="${esc(z.x.v)}">Race</button>` : ''}${live && !(TX && z.x.v === TX.v) && z.x.v !== X.v ? `<button type="button" data-act="ghtail" data-rid="${esc(r.rid)}" data-v="${esc(z.x.v)}">Tail</button>` : ''}</span></li>`).join('')}</ol>
    <p class="note">Each character plays this challenge its own way: its most confident calls in the lane, staked on your route from the day you started. “In this challenge” is its record since your start; the lane record is its last 60 days.</p></details>`;
  const tail = TP ? `<div class="gh-tail" style="--gc:${okColor(TX.c)}"><div class="gh-tail-h"><b>⚡ Tailing ${esc(ghShort(TX.n))}</b><small>${dd$(TP.bal)} · ${ghRec(TP)} in this challenge · ${esc(ghStatus(TP, live))}</small></div>${live ? ghTicketHtml(TX, TP, 'Its ticket today') : ''}
      <div class="gh-tail-a">${live ? `<button type="button" class="btn foil sm" data-act="qptail" data-rid="${esc(r.rid)}" data-v="${esc(TX.v)}">⚡ Play its picks</button>` : ''}<button type="button" class="gh-x" data-act="ghtail" data-rid="${esc(r.rid)}" data-v="">Stop tailing</button></div></div>` : '';
  return `<div class="gh-box" style="--gc:${col}"><div class="gh-h"><b>👻 Ghost run</b><small>Racing ${esc(X.n)}${best ? ', the best in ' + esc(RULES[c.rule].lab.toLowerCase()) + (c.sport !== 'any' ? ' · ' + esc(SPORTS[c.sport]) : '') : ''}. Last 60 days in this lane: ${X.w}–${X.l}, ${X.u >= 0 ? '+' : '−'}${Math.abs(X.u).toFixed(1)}u</small></div>
    <div class="gh-vs"><div class="gh-me"><small>You</small><b>${dd$(you)}</b><em>${r.w || 0}–${r.l || 0}${r.p ? '–' + r.p : ''} in this challenge</em></div><div class="gh-it"><small>${esc(ghShort(X.n))}</small><b>${dd$(P.bal)}</b><em>${ghRec(P)} in this challenge${P.open ? ` · in play → ${dd$(P.proj)}` : ''}</em></div></div>
    <p class="gh-lead ${diff > 0 ? 'up' : diff < 0 ? 'dn' : ''}">${P.done ? `👻 ${esc(ghShort(X.n))} finished on day ${P.done}. ` : P.bust ? `👻 ${esc(ghShort(X.n))} busted. ` : ''}${lead}.</p>
    ${P.strip.length ? `<div class="gh-strip" aria-label="${esc(ghShort(X.n))}'s days">${P.strip.map(x => `<i class="${x.r}" title="${esc(shortDay(x.d))}">${x.r === 'w' ? '✓' : x.r === 'l' ? '✗' : x.r === 'p' ? '=' : x.r === 'o' ? '●' : '·'}</i>`).join('')}</div>` : ''}
    ${live ? ghTicketHtml(X, P, 'Its ticket today') : ''}
    ${A.length > 1 ? `<div class="gh-pick"><label>Race<select data-change="ghrace" data-rid="${esc(r.rid)}" aria-label="Which character to race">${opts(X.v)}</select></label>${live ? `<label>Tail<select data-change="ghtail" data-rid="${esc(r.rid)}" aria-label="Which character to tail"><option value="">No one</option>${opts(TX ? TX.v : '')}</select></label>` : ''}</div>` : ''}
    ${tail}${A.length > 1 ? field : ''}
    <button type="button" class="gh-x" data-act="ghostoff" data-rid="${esc(r.rid)}">Hide the ghost</button></div>`; }
const ghostBal = (c, r) => { if (!ghOn(r.rid) || !GH.data) return null; const X = ghRival(c, r); if (!X) return null; const P = ghostPath(c, r, X); return P ? P.bal : null; };
/* ── v62 · Nov 23, Chris: follow a challenge "the same way I'd follow a ticket", auto-build its parlay, "10000x more epic". The run card is
   the run's live board: what's in play, where it lands if it cashes, every ticket with live legs, finals, its cash chance moving with the
   scores. ⚡ Quick Pick fills today's order in one tap. ── */
const ddLeg = l => ({ sp: l.sp, game: l.game, pick: l.pick, price: l.price, start: l.t ? new Date(l.t).toISOString() : '', hit: l.res === 'hit' ? true : l.res === 'miss' ? false : null, push: l.res === 'push' });
const runBets = r => ((AC.me && AC.me.bets) || []).filter(b => b.run === r.rid);
/* a D$ ticket right now: each leg settled, live or to come, and its cash chance (settled legs count as decided) */
function ddTicketNow(b) { const L = (b.legs || []).map(l0 => { const l = ddLeg(l0), X = legState(l); return { l0, l: X.l, st: l0.res === 'hit' ? 'w' : l0.res === 'miss' ? 'l' : l0.res === 'push' ? 'p' : X.st, lv: X.lv }; });
  const p0 = (b.legs || []).reduce((a, l) => a * (impP(l.price) || 0.5), 1), busted = b.status === 'lost' || L.some(x => x.st === 'l');
  const q = b.status === 'won' || b.status === 'push' ? 1 : busted ? 0 : L.reduce((a, x) => a * (x.st === 'w' || x.st === 'p' ? 1 : x.st === 'l' ? 0 : (liveQ(x.l) ?? impP(x.l0.price) ?? 0.5)), 1);
  return { L, p0, q, live: L.filter(x => x.st === 'live').length, hit: L.filter(x => x.st === 'w').length, started: L.some(x => x.st !== 'o') }; }
const runOddsTxt = p => (p <= 0 ? '<0.2%' : p < 0.1 ? (p * 100).toFixed(1) + '%' : Math.round(p * 100) + '%');
const RSIM = new Map(); const runSim = (c, route, bal, days) => { const k = [c.id, route, Math.round(bal * 100), days].join('|'); if (!RSIM.has(k)) { if (RSIM.size > 200) RSIM.clear(); RSIM.set(k, simulate(c, route, bal, days, 500)); } return RSIM.get(k); };
function rtkHtml(b, r, tag) { const N = ddTicketNow(b), open = b.status === 'open', legsN = (b.legs || []).length;
  const chip = open ? (N.q === 0 ? '<span class="fchip lost">✗ Busted</span>' : N.live ? `<span class="fchip live">● Live · ${N.hit} of ${legsN} hit</span>` : N.started ? `<span class="fchip">${N.hit} of ${legsN} hit</span>` : `<span class="fchip">Open · ${esc(clock(new Date(Math.min(...b.legs.map(l => l.t || Infinity))).toISOString()))}</span>`)
    : { won: `<span class="fchip cashed">✓ Cashed ${dd$(b.back)}</span>`, lost: '<span class="fchip lost">✗ Lost</span>', push: '<span class="fchip">↺ Push</span>' }[b.status] || '';
  const legs = N.L.map(({ l0, l, st, lv }) => { const ic = st === 'w' ? '✓' : st === 'l' ? '✗' : st === 'p' ? '↺' : st === 'live' ? '●' : '·', cls = st === 'w' ? 'hit' : st === 'l' ? 'miss' : st === 'p' ? 'push' : st === 'live' ? 'live' : 'open';
    const line = lv && (lv.state === 'post' || lv.state === 'in') ? `<small class="fl-d">${scoreBit(l, lv)}${st === 'live' && qBit(l, true) ? ' · ' + qBit(l, true) : ''}</small>` : `<small class="fl-g">${esc([matchup(l), whenLabel(l.start)].filter(Boolean).join(' · '))}</small>`;
    return `<li class="fl ${cls}"><span class="fl-ic">${ic}</span><span class="fl-pk">${esc(legText(l))} <small>${esc(odds(l0.price))}</small>${lv && (lv.state === 'post' || lv.state === 'in') ? `<small class="fl-g">${esc(matchup(l))}</small>` : ''}${line}</span></li>`; }).join('');
  const after = open && N.q > 0 ? `<div class="rtk-f">Cashes for <b>${dd$(b.stake * b.dec)}</b>${r ? ` → the run goes to <b>${dd$(r.bal + b.stake * b.dec)}</b>` : ''}</div>` : '';
  const ch = p => (p >= 0.5 ? fmtP(p) : `${fmtP(p)} · 1 in ${p1in(p)}`), was = p => (p >= 0.4 ? fmtP(p) : '1 in ' + p1in(p));   /* ("1 in 1" says nothing: odds-on chances read as a percent) */
  const qline = open && N.started && N.q > 0 && N.q < 1 ? `<div class="tk-live ${N.q >= N.p0 ? 'up' : 'dn'}">📡 ${N.live ? 'Live' : 'Now'} cash chance ${ch(N.q)} <small>(was ${was(N.p0)} when placed)</small></div>` : open && !N.started ? `<div class="tk-sum">${ch(N.p0)} at the posted prices</div>` : '';
  return `<article class="rtk ${open ? (N.q === 0 ? 'lost' : N.live ? 'live' : 'open') : b.status}">${tag ? `<div class="rtk-src">${tag}</div>` : ''}<div class="rtk-h"><span><b>${dd$(b.stake)}</b> · ${b.mode === 'sgp' ? 'SGP · ' : ''}${legsN > 1 ? legsN + ' legs' : 'single'} · ${esc(decAm(b.dec))}</span>${chip}</div>${qline}<ul class="fl-list">${legs}</ul>${after}</article>`; }
/* v62 · the Me tab's D$ tickets follow live the same way: legs live, finals with margins, the cash chance — and where each one came from */
const betTag = b => { if (b.run) { const r = ((AC.me && AC.me.runs) || []).find(x => x.rid === b.run); return `🎯 ${esc(CHN(b.cid || (r && r.cid)))}`; } if (b.lg) { const g = ((AC.me && AC.me.leagues) || []).find(x => x.lid === b.lg); return `🏆 ${esc((g && g.name) || 'League')}`; } if (b.dr) { const R = drMine().find(x => x.did === b.dr); return `🧩 ${esc((R && R.name) || 'Draft league')}${b.auto === 'single' ? ' · single' : b.auto === 'parlay' ? ' · team parlay' : ''}`; } return '💵 Wallet'; };
function betsRepaint() { if (S.tab === 'tix') tixRepaint(); }
function runCard(r) { const c = chal(r.cid); if (!c) return ''; const live = r.status === 'live' && r.ends > Date.now(), daysLeft = Math.max(1, Math.ceil((r.ends - Date.now()) / 864e5));
  const chip = live ? `<span class="fchip live">● ${cxLeft(r.ends - Date.now())} left</span>` : { won: `<span class="fchip cashed">🏆 +${dd$(r.paid || c.prize)}</span>`, busted: '<span class="fchip lost">Busted</span>', expired: '<span class="fchip">Time ran out</span>', quit: '<span class="fchip">Quit</span>' }[r.status] || '<span class="fchip">Settling</span>';
  const O = live ? orderFor(r.route, r.bal, r.start) : null, odds2 = live ? runSim(c, r.route, r.bal, daysLeft) : null, R = ROUTES[r.route] || ROUTES[c.route], RU = RULES[c.rule];
  const B = runBets(r), OPEN = B.filter(b => b.status === 'open'), done = B.filter(b => b.status !== 'open').slice(0, 3), inPlay = OPEN.reduce((a, b) => a + b.stake, 0), proj = r.bal + OPEN.reduce((a, b) => a + (ddTicketNow(b).q > 0 ? b.stake * b.dec : 0), 0);
  const anyLive = OPEN.some(b => ddTicketNow(b).live), legsK = c.rule === 'singles' ? 1 : c.rule === 'three' ? Math.max(3, O ? O.k : 3) : c.rule === 'two' ? 2 : O ? Math.max(c.rule === 'world' ? 2 : 1, O.k) : 1;
  return `<article class="runcard ${r.status}${anyLive ? ' is-live' : ''}" style="--tc:${c.color}" data-rid="${esc(r.rid)}"><div class="rc-h"><div><b>${esc(c.name)}</b><small>${tierChip(c)} ${esc(RU.icon)} ${esc(RU.lab)}${c.sport !== 'any' ? ' · ' + esc(SPORTS[c.sport]) : ''}</small></div>${chip}</div>
    <div class="rc-n"><b>${dd$(r.bal)}</b><span>of ${dd$(r.goal)}</span><em>${r.w || 0}-${r.l || 0}${r.p ? '-' + r.p : ''}${OPEN.length ? ` · ${OPEN.length} open` : ''}</em></div>
    ${r.buyIn ? `<p class="rc-buy">${r.cashed != null ? `↩︎ <b>${dd$(r.cashed + (r.late || 0))}</b> went back to your wallet${r.late ? ` (${dd$(r.late)} from tickets that cashed after it ended)` : ''} · bought in for ${dd$(r.buyIn)}` : live ? `💵 Bought in for ${dd$(r.buyIn)} from your wallet. Whatever the run holds when it ends goes back.` : ''}</p>` : ''}
    ${OPEN.length ? `<div class="rc-live"><span>${anyLive ? '<i class="rc-dot"></i>' : ''}In play <b>${dd$(inPlay)}</b> · ${OPEN.length} ticket${OPEN.length > 1 ? 's' : ''}</span>${proj > r.bal ? `<span>If it cashes → <b>${dd$(proj)}</b></span>` : ''}</div>` : ''}
    ${roadmap(c, r, OPEN.length ? proj : null, ghostBal(c, r))}
    ${ghostHtml(c, r)}
    ${live ? `<div class="rc-order"><div><small>Today’s order · ${esc(R.icon)} ${esc(R.name)}</small><b>${dd$(O.stake)} on a ${legsK === 1 ? 'single' : legsK + '-leg ticket'}</b><span>${esc(RU.desc)}${c.sport !== 'any' ? ', ' + esc(SPORTS[c.sport]) + ' only' : ''}</span></div>
      <div class="rc-odds"><b>${runOddsTxt(odds2.p)}</b><small>finish odds</small><em>${odds2.p > 0 ? '1 in ' + p1in(odds2.p) : '1 in 500+'}</em></div></div>
      <div class="rc-acts"><button type="button" class="btn foil sm" data-act="qpopen" data-rid="${esc(r.rid)}">⚡ Quick Pick</button><button type="button" class="btn line sm" data-act="runuse" data-rid="${esc(r.rid)}">Build my own</button><label class="rc-route">Route <select data-change="runroute" data-rid="${esc(r.rid)}">${Object.entries(ROUTES).map(([k, v]) => `<option value="${k}"${k === r.route ? ' selected' : ''}>${v.icon} ${esc(v.name)}</option>`).join('')}</select></label><button type="button" class="btn ghost sm" data-act="runquit" data-rid="${esc(r.rid)}">Quit</button></div>`
      : `<p class="rc-m">${r.status === 'won' ? `Finished in ${cxTook(r.done - r.ts)} · +${r.xp || c.xp} XP` : `${r.bets || 0} bets · peak ${dd$(r.peak || r.start)}`}</p>`}
    ${OPEN.length || done.length ? `<div class="rc-tix"><h4>${OPEN.length ? `${anyLive ? '<i class="rc-dot"></i>' : ''}On the board · ${OPEN.length} open` : 'Latest tickets'}${S.liveAt && anyLive ? `<small>scores ${esc(new Date(S.liveAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))}</small>` : ''}</h4>${[...OPEN, ...done].map(b => rtkHtml(b, r)).join('')}</div>` : live ? `<p class="rc-empty">No tickets from this run yet. ⚡ Quick Pick builds today’s order from the desk’s picks, or build your own on the Slate. Every ticket from the run shows up here, live.</p>` : ''}</article>`; }
/* ── ⚡ Quick Pick: today's order, filled from the desk. Three ways to pick: what the characters agree on, who's hot right now, or the
   best of the board in one sport. Every leg fits the run's rule and sport, one per game, priced off the Slate like any D$ ticket. ── */
const QP = { rid: '', wal: false, lg: '', dr: '', src: 'agree', sp: '', who: '', off: 0, busy: false, own: [], ownRid: '', ownAll: false, k: 0, aim: 0, held: [], base: [], f: null, more: false, tune: false, filt: false };
/* v83 · Chris, Nov 27: "I want it to have an option for up to 10 legs" (it stopped at 8) */
const QP_KMAX = 10;
/* ── v81 · ⚡ Quick Pick: a ticket for a run, the wallet, a league or a draft room in a tap (HISTORY.md) ── */
/* where the ticket comes from: a challenge run, your wallet, a league or a draft room — each its own bankroll, rules and place to bet */
function qpCtx() { const M = AC.me || {};
  if (QP.rid) { const r = liveRuns().find(x => x.rid === QP.rid), c = r && chal(r.cid); if (!r || !c) return null; const O = orderFor(r.route, r.bal, r.start);
    const k0 = c.rule === 'singles' ? 1 : c.rule === 'three' ? Math.max(3, O.k) : c.rule === 'two' ? 2 : Math.max(c.rule === 'world' ? 2 : 1, O.k);
    return { kind: 'run', key: 'run:' + r.rid, r, c, name: c.name, color: c.color, bal: r.bal, rule: c.rule, sport: c.sport, k0, kMin: c.rule === 'three' ? 3 : c.rule === 'world' ? 2 : 1, kMax: c.rule === 'singles' ? 1 : c.rule === 'two' ? 2 : QP_KMAX, stake: Math.min(r.bal, O.stake), order: O, body: { run: r.rid }, from: 'this run' }; }
  if (QP.lg) { const e = (M.leagues || []).find(x => x.lid === QP.lg); if (!e) return null; const sps = Array.isArray(e.sports) && e.sports.length ? e.sports : null;
    return { kind: 'lg', key: 'lg:' + e.lid, name: e.name, color: '#E9C25A', bal: e.bal, rule: 'any', sport: sps && sps.length === 1 ? sps[0] : 'any', sports: sps, k0: 2, kMin: 1, kMax: QP_KMAX, stake: Math.max(1, Math.min(e.bal, Math.round(e.bal * 0.05))), body: { league: e.lid }, from: e.name }; }
  if (QP.dr) { const X = drQpCtx(QP.dr); if (X) return X; return null; }
  if (QP.wal) { const W = M.wallet; if (!W) return null; return { kind: 'wal', key: 'wal', name: 'Your wallet', color: '#E9C25A', bal: W.bal, rule: 'any', sport: 'any', k0: 2, kMin: 1, kMax: QP_KMAX, stake: Math.max(1, Math.min(W.bal, +(store.get('qpstake') || 10))), body: {}, from: 'your wallet' }; }
  return null; }
const qpOpen = () => !!(QP.rid || QP.wal || QP.lg || QP.dr);
const qpDoor = (sub) => `<button type="button" class="qpdoor" data-act="qpopen" data-ctx="wal"><i aria-hidden="true">⚡</i><span><b>Quick Pick</b><small>${sub || 'Let the desk build you a D$ ticket in one tap: safest, what the room agrees on, or a bigger payout.'}</small></span><span class="qd-go">Build it →</span></button>`;
function qpReset(o) { const same = (o.rid || '') === QP.rid && !!o.wal === QP.wal && (o.lg || '') === QP.lg && (o.dr || '') === QP.dr; QP.rid = o.rid || ''; QP.wal = !!o.wal; QP.lg = o.lg || ''; QP.dr = o.dr || ''; QP.off = 0; QP.busy = false; if (!same) { QP.held = []; QP.k = 0; QP.aim = 0; QP.base = []; } }
const qpLegId = l => l.k + '|' + l.mk + '|' + l.side;
/* ── v64 · Nov 23, 11:26 PM, Chris: "even though you can quick pick you need to be able to manually pick your own ticket". ✍️ Pick my own:
   every line on the Slate that fits the run (its rule and sport, games that haven't started), the desk's own picks marked, tap to
   build the ticket, placed from the run like any other. ── */
const QPO_MK = [['ml', 'away'], ['ml', 'home'], ['spread', 'away'], ['spread', 'home'], ['total', 'over'], ['total', 'under']];
function qpOwnGames(c, raw) { const now = Date.now(), out = [], seen = new Set(), F = QP.f; for (const d of (S.slate && S.slate.days) || []) for (const g of d.games || []) { if (g.lite || !g.ln || seen.has(g.k) || !(g.t > now + 5 * 60e3) || g.t > now + 56 * 36e5) continue; if (c.sport !== 'any' && g.sp !== c.sport) continue; if (c.sports && !c.sports.includes(g.sp)) continue;
    const lines = QPO_MK.map(([mk, side]) => { const L = ddLegOf(g, mk, side); if (!L) return null; const l = { k: g.k, mk, side, sp: g.sp, t: g.t, game: `${g.a.ab}@${g.h.ab}`, ...L }; return qpRuleOk(c, l) && (raw || qpPass(l, F)) ? l : null; }).filter(Boolean);
    if (lines.length) { seen.add(g.k); out.push({ g, lines }); } }
  return out.sort((x, y) => x.g.t - y.g.t || ORDER.indexOf(x.g.sp) - ORDER.indexOf(y.g.sp)); }
/* the ticket as built, priced fresh off the Slate (a line that moved shows its new price; a game that started drops off) */
const qpOwnLegs = () => QP.own.map(o => { const g = slateGameOf(o.k); if (!g || !(g.t > Date.now() + 60e3)) return null; const L = ddLegOf(g, o.mk, o.side); return L ? { k: g.k, mk: o.mk, side: o.side, sp: g.sp, t: g.t, game: `${g.a.ab}@${g.h.ab}`, ...L, why: '' } : null; }).filter(Boolean);
function qpOwnBad(c, legs) { const RU = RULES[c.rule]; if (!legs.length) return 'Tap a line to start the ticket.'; if (c.sport !== 'any' && legs.some(l => l.sp !== c.sport)) return `${c.name} is ${SPORTS[c.sport]} only.`;
  if (RU && !RU.ok(legs)) return `${RU.lab}: ${RU.desc}.`; return ''; }
const QP_TIER = { supreme: 3, strong: 2, value: 1 };
function hotChars() { const C = (S.feed && S.feed.characters) || [];
  for (const days of [7, 14]) { const cut = deskDay(Date.now() - days * 864e5);
    const L = C.map(c => { let w = 0, l = 0, u = 0; for (const x of c.recent || []) { if (x.kind !== 'game' || !x.d || x.d < cut) continue; if (x.r === 'win') { w++; u += unitsWon(x.price); } else if (x.r === 'loss') { l++; u -= 1; } }
      return { v: c.v, name: c.name, color: c.color, w, l, u, days }; }).filter(x => x.w + x.l >= 4 && x.u > 0).sort((a, b) => b.u - a.u || b.w - a.w);
    if (L.length) return L; } return []; }
/* the Slate's game for a board game (the same game even when one of them lists it the other way round) */
function qpSlateGame(b) { const [a, h] = String(b.game).split('@'), A = ab(b.sp, a), H = ab(b.sp, h);
  for (const d of (S.slate && S.slate.days) || []) for (const g of d.games || []) { if (g.sp !== b.sp || g.lite || !g.ln) continue; const ga = ab(g.sp, g.a.ab), gh = ab(g.sp, g.h.ab); if ((ga === A && gh === H) || (ga === H && gh === A)) { if (b.day && deskDay(g.t) !== b.day) continue; return g; } } return null; }
function qpLegOf(g, m, pick) { const mk = m === 'ml' || m === 'spread' || m === 'total' ? m : null; if (!mk) return null; let side;
  if (mk === 'total') side = /^over/i.test(pick) ? 'over' : /^under/i.test(pick) ? 'under' : null; else { const t = ab(g.sp, String(pick).split(/\s+/)[0]); side = t === ab(g.sp, g.a.ab) ? 'away' : t === ab(g.sp, g.h.ab) ? 'home' : null; }
  if (!side) return null; const L = ddLegOf(g, mk, side); return L ? { k: g.k, mk, side, sp: g.sp, t: g.t, game: `${g.a.ab}@${g.h.ab}`, ...L } : null; }
const qpRuleOk = (c, l) => { if (c.sport !== 'any' && l.sp !== c.sport) return false; switch (c.rule) { case 'chalk': return l.price <= -130; case 'dogs': return l.price > 0; case 'overs': return l.mk === 'total' && l.side === 'over'; case 'unders': return l.mk === 'total' && l.side === 'under'; case 'ml': return l.mk === 'ml'; case 'spreads': return l.mk === 'spread'; case 'totals': return l.mk === 'total'; default: return true; } };
/* v84 · locked legs and 🎛 Filters (HISTORY.md); v129 · the characters' row (qpx.js) */
const QPF0 = { sn: true, cp: false, pr: false, hi: false, wk: false, day: 'both', lg: [], win: 'any', tier: 'all', mk: ['ml', 'spread', 'total'], side: [], odds: [], cf: 0, n: 0, ch: 'all', top: false, up: false, fav: false, fc: 'all', mix: false, skip: false, sort: 'best' };
const qpF0 = () => JSON.parse(JSON.stringify(QPF0)); QP.f = qpF0();
const QPF_DAY = [['both', 'Today + tomorrow'], ['today', 'Today'], ['tomorrow', 'Tomorrow']];
const QPF_WIN = [['any', 'Any time'], ['early', 'Before 1 PM'], ['afternoon', '1–5 PM'], ['evening', '5–8 PM'], ['late', '8 PM +']];
const QPF_SIDE = [['fav', 'Favorites'], ['dog', 'Underdogs'], ['home', 'Home'], ['away', 'Away'], ['over', 'Overs'], ['under', 'Unders']];
const QPF_ODDS = [['heavy', '−300 or shorter'], ['fav', '−299 to −131'], ['even', '−130 to +130'], ['dog', '+131 to +300'], ['long', '+301 and up']];
const QPF_N = [[0, 'Any'], [2, '2+'], [3, '3+'], [4, '4+'], [5, '5+'], ['all', 'Every one']];
const QPF_SORT = [['best', 'Best for this build'], ['sure', 'Most sure'], ['room', 'Most characters'], ['pay', 'Biggest payout'], ['safe', 'Safest price'], ['soon', 'Soonest start']];
const QPF_MK = [['ml', 'Moneyline'], ['spread', 'Spread'], ['total', 'Total']];
const QPF_TOG = [['top', '👑 #1s only'], ['up', '💰 Winning & up'], ['fav', '⭐ My favs'], ['mix', '🌐 Mix the leagues'], ['skip', '🎟 Skip games I’m on']];
const QPF_MULTI = ['lg', 'side', 'odds', 'mk'], QPF_LINE = ['day', 'lg', 'win', 'mk', 'side', 'odds'];
const qpOdds = p => p <= -300 ? 'heavy' : p <= -131 ? 'fav' : p <= 130 ? 'even' : p <= 300 ? 'dog' : 'long';
const qpSideCls = x => x.mk === 'total' ? x.side : x.mk === 'spread' && fin(x.line) && x.line !== 0 ? (x.line < 0 ? 'fav' : 'dog') : (x.price < 0 ? 'fav' : 'dog');
/* every leg this ticket could take off the board: each side of each market on every game still to start, today and tomorrow, with what the
   filters read — the desk's colored pick on that side, who's on it and how sure, who's against it, the Forecast */
let QP_POOL = null;
function qpPool(c) { const B = boardOf(), now = Date.now(), key = [B && B.d, S.feed && S.feed.generated, S.slate && S.slate.ts, c.key, c.rule, c.sport, (c.sports || []).join(','), Math.floor(now / 60e3)].join('|');
  if (QP_POOL && QP_POOL.key === key) return QP_POOL.v;
  const out = [], opp = { away: 'home', home: 'away', over: 'under', under: 'over' };
  if (B && S.slate) for (const b of B.games || []) { const g = qpSlateGame(b); if (!g || !(g.t > now + 5 * 60e3) || g.t > now + 56 * 36e5) continue; if (c.sports && !c.sports.includes(g.sp)) continue;
    for (const m of ['ml', 'spread', 'total']) { const C = (b.calls || {})[m] || [], by = {}, P = {};
      for (const cl of C) { const l = qpLegOf(g, m, cl.pick); if (l) (by[l.side] = by[l.side] || []).push(cl); }
      for (const pk of b.picks || []) { if (pk.m !== m) continue; const l = qpLegOf(g, m, pk.pick); if (l && !P[l.side]) P[l.side] = pk; }
      const sides = new Set([...Object.keys(by), ...Object.keys(P)]); if (C.length >= 3) Object.keys(by).forEach(sd => sides.add(opp[sd]));
      for (const sd of sides) { const L0 = ddLegOf(g, m, sd); if (!L0) continue; const l = { k: g.k, mk: m, side: sd, sp: g.sp, t: g.t, game: `${g.a.ab}@${g.h.ab}`, ...L0 }; if (!qpRuleOk(c, l)) continue;
        const calls = by[sd] || [], ps = calls.map(x => +x.p).filter(fin), pk = P[sd] || null;
        out.push({ ...l, b, pk, calls, against: by[opp[sd]] || [], all: C.length, on: calls.length, p: pk && fin(pk.p) ? +pk.p : ps.length ? Math.max(...ps) : null, fc: fcAt(g.sp, m, sd, l.pick, l.price) }); } } }
  QP_POOL = { key, v: out }; return out; }
/* each way to build it: which legs it takes, how it ranks them, what each leg says */
function qpElig(pool, src, who, sp) { const out = [], callWhy = cl => [`${castOf(cl.v).name}${cl.o ? ' · official' : ''}`, cl.p != null ? pct(cl.p) + '% sure' : ''].filter(Boolean).join(' · ');
  for (const x of pool) { const pk = x.pk, ip = impP(x.price) || 0.5; let score = null, why = '', pp = x.p, v;
    if (src === 'hot' || src === 'char') { const cl = x.calls.find(c => c.v === who); if (!cl) continue; score = (cl.o ? 1 : 0) + (+cl.p || 0); why = callWhy(cl); pp = fin(+cl.p) ? +cl.p : null; v = cl.v; }
    else if (src === 'fav') { const F = x.calls.filter(c => favOk(x.sp, c)).sort((a, b) => (b.o ? 1 : 0) + (+b.p || 0) - (a.o ? 1 : 0) - (+a.p || 0)); if (!F.length) continue; const cl = F[0]; score = (cl.o ? 1 : 0) + (+cl.p || 0); why = callWhy(cl) + ' · ⭐ your favorite'; pp = fin(+cl.p) ? +cl.p : null; v = cl.v; }
    else if (src === 'fade') { const n = x.against.length; if (!(x.all >= 3 && n / x.all >= 0.6)) continue; score = n / x.all; why = `${n} of ${x.all} characters are on the other side`; }
    else if (src === 'value') { if (!(x.price >= 100)) continue; const off = x.calls.some(c => c.o); if (!pk && x.on < 2 && !off) continue;
      const p = pk && pk.p != null ? +pk.p : x.calls.length ? x.calls.reduce((a, c) => a + (+c.p || 0.5), 0) / x.calls.length : ip; score = p * (x.price / 100 + 1) - 1 + 0.03 * x.on + (pk ? 0.05 : 0); if (score < -0.12) continue;
      why = pk ? [pk.unan ? '★ Unanimous' : TIER[pk.tier] ? TIER[pk.tier][0] : '', x.all ? `${x.on} of ${x.all} characters` : '', `pays ${odds(x.price)}`].filter(Boolean).join(' · ') : `${x.on} character${x.on === 1 ? '' : 's'} on it${off ? ' · official' : ''} · pays ${odds(x.price)}`; }
    else { if (!pk) continue; if (src === 'sport' && sp && x.sp !== sp) continue; const p = pk.p != null ? +pk.p : ip;
      if (src === 'agree') score = (pk.unan ? 2 : 0) + 2 * x.on / (x.all || 1) + (x.on >= 3 ? 0.4 : 0) + (pk.p || 0);
      else if (src === 'safe') { if (!(x.price <= -105 && x.price >= -600)) continue; score = 0.55 * ip + 0.45 * p + (pk.unan ? 0.05 : 0); }
      else score = (QP_TIER[pk.tier] || 0) + (pk.unan ? 1.5 : 0) + (pk.p || 0);
      why = [pk.unan ? '★ Unanimous' : TIER[pk.tier] ? TIER[pk.tier][0] : '', x.all ? `${x.on} of ${x.all} characters` : '', src === 'safe' ? pct(ip) + '% by the price' : pk.p != null ? pct(pk.p) + '%' : ''].filter(Boolean).join(' · '); }
    out.push({ ...x, score, why, pp, v }); }
  return out; }
/* the games already on your open D$ tickets (🎟 Skip games I'm on) */
const qpMine = () => { const M = new Set(); for (const b of (AC.me && AC.me.bets) || []) if (b && b.status === 'open') for (const l of b.legs || []) if (l && l.k) M.add(l.k); return M; };
/* does a leg pass the filters (skip = one filter left out, for its own chips' counts) */
/* v125 · Dec 7, Chris: "make the filter on create a ticket look for nothing but sniper calls": a call in one of its Sniper lanes (feed sig) */
let QSN = null; const qpSN = () => { const F = S.feed; if (QSN && QSN.f === F) return QSN.s; let s = new Set(), any = 0; for (const c of (F && F.characters) || []) for (const x of c.sig || []) { any = 1; if (x.b === 'sniper') s.add(c.v + '|' + x.k); } if (!any) s = null; QSN = { f: F, s }; return s; };
function qpPass(x, F, mine) { const d = deskDay(x.t), t0 = deskDay();
  if (F.day === 'today' && d !== t0) return false; if (F.day === 'tomorrow' && d <= t0) return false;
  if (F.lg.length && !F.lg.includes(x.sp)) return false; if (F.win !== 'any' && winOf(x.t) !== F.win) return false; if (!F.mk.includes(x.mk)) return false;
  if (F.side.length && !F.side.some(sd => sd === 'home' || sd === 'away' || sd === 'over' || sd === 'under' ? x.side === sd : qpSideCls(x) === sd)) return false;
  if (F.odds.length && !F.odds.includes(qpOdds(x.price))) return false;
  if (!x.calls) return true;   /* a line off the Slate (✍️ Pick my own): the line filters only */
  if (!qx(x, F, S.feed, boardOf(), QP_POOL && QP_POOL.v)) return false;
  const N = F.sn && qpSN(); if (N) { const on = c => c.r && N.has(c.v + '|' + c.r.k); if (!(x.v ? x.calls.some(c => c.v === x.v && on(c)) : x.calls.some(on))) return false; }
  const pk = x.pk; if (F.tier !== 'all') { if (!pk) return false; if (F.tier === 'top' ? !(pk.unan || pk.tier === 'supreme' || pk.tier === 'strong') : F.tier === 'play' ? !pk.off : F.tier === 'unan' ? !pk.unan : pk.tier !== F.tier) return false; }
  const pp = x.pp !== undefined ? x.pp : x.p; if (+F.cf && !(fin(pp) && pp >= F.cf / 100 - 1e-9)) return false;
  if (F.n === 'all' ? !(x.on >= 2 && x.on === x.all) : +F.n && x.on < +F.n) return false;
  if (F.ch !== 'all' && !x.calls.some(c => c.v === F.ch)) return false;
  if (F.top && !x.calls.some(c => c.r && c.r.say === 'top')) return false; if (F.up && !x.calls.some(c => upRec(c.r))) return false; if (F.fav && !x.calls.some(c => favOk(x.sp, c))) return false;
  if (F.fc !== 'all' && !fcPass(x.fc, F.fc)) return false; if (F.skip && (mine || qpMine()).has(x.k)) return false;
  return true; }
/* what the free seats go by: one leg a game (the best of each by that order), and 🌐 mixed across the leagues if asked */
function qpRank(L, F) { const cmp = { best: (a, b) => b.score - a.score, sure: (a, b) => (fin(b.pp) ? b.pp : -1) - (fin(a.pp) ? a.pp : -1) || b.score - a.score, room: (a, b) => b.on - a.on || b.score - a.score, pay: (a, b) => b.price - a.price || b.score - a.score, safe: (a, b) => a.price - b.price || b.score - a.score, soon: (a, b) => a.t - b.t || b.score - a.score }[F.sort] || ((a, b) => b.score - a.score);
  const seen = new Set(), out = []; for (const x of L.slice().sort((a, b) => cmp(a, b) || a.t - b.t)) { if (seen.has(x.k)) continue; seen.add(x.k); out.push(x); }
  if (!F.mix) return out; const by = new Map(); for (const x of out) { if (!by.has(x.sp)) by.set(x.sp, []); by.get(x.sp).push(x); } const Q = [...by.values()], mix = [];
  for (let i = 0; mix.length < out.length; i++) for (const q of Q) if (q[i]) mix.push(q[i]);
  return mix; }
/* the filters that are on, in words (the closed panel says them) */
function qpFWords(F) { const w = [], lab = (L, v) => (L.find(x => String(x[0]) === String(v)) || [])[1] || v;
  if (F.day !== 'both') w.push(lab(QPF_DAY, F.day)); if (F.lg.length) w.push(F.lg.map(x => LEAGUE[x] || x).join(', ')); if (F.win !== 'any') w.push(lab(QPF_WIN, F.win));
  if (F.tier !== 'all') w.push(lab(TIERS, F.tier)); if (F.mk.length < 3) w.push(F.mk.map(m => lab(QPF_MK, m)).join(' + ')); if (F.side.length) w.push(F.side.map(x => lab(QPF_SIDE, x)).join(' or '));
  if (F.odds.length) w.push(F.odds.map(x => lab(QPF_ODDS, x)).join(' or ')); if (+F.cf) w.push(F.cf + '%+ sure'); if (F.n) w.push(F.n === 'all' ? 'every character on it' : F.n + '+ characters on it');
  if (F.ch !== 'all') w.push('with ' + castOf(F.ch).name); [...QX, ...QPF_TOG].forEach(([k, l]) => { if (F[k] && (k !== 'sn' || qpSN())) w.push(l); }); if (F.fc !== 'all') w.push(lab(FCF, F.fc)); if (F.sort !== 'best') w.push('by ' + lab(QPF_SORT, F.sort).toLowerCase());
  return w; }
const qpFOn = F => qpFWords(F).length;
/* the ticket: held legs stay put, the best of the rest fill it; v83 shuffle swaps every unlocked seat (HISTORY.md) */
function qpFree(rest, need, off) { if (!off || rest.length <= need) return rest.slice(0, need);
  if (need === 1) return [rest[off % rest.length]];
  /* a window of the best that reaches one pick deeper with each press; a seeded draw from it, never the same set twice in a row */
  const draw = (o, salt) => { const W = rest.slice(0, Math.min(rest.length, need + 1 + o)); let x = (Math.imul(o + 1, 2654435761) ^ Math.imul(need + salt, 40503)) >>> 0; const rnd = () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = W.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [W[i], W[j]] = [W[j], W[i]]; } const P = new Set(W.slice(0, need)); return rest.filter(l => P.has(l)); };
  const prev = new Set(qpFree(rest, need, off - 1)); let got = draw(off, 0);
  for (let salt = 1; salt < 8 && got.every(l => prev.has(l)); salt++) got = draw(off, salt);
  return got; }
function qpTicket(c, k, C, off, aim, H) { const kMin = c.kMin || 1, kMax = c.kMax || QP_KMAX; H = (H || []).slice(0, kMax); if (!C.length && !H.length) return [];
  const used = new Set(H.map(l => l.k)); let rest = C.filter(l => !used.has(l.k)), legs = H.slice();
  if (QP.base.length) { const at = new Map(QP.base.map((id, i) => [id, i])), o = new Map(rest.map((l, i) => [l, i])), rk = l => at.has(qpLegId(l)) ? at.get(qpLegId(l)) : 1e4 + o.get(l); rest = rest.slice().sort((a, b) => rk(a) - rk(b)); }
  if (aim > 1) { const n = rest.length, R = n ? [...rest.slice(off % n), ...rest.slice(0, off % n)] : []; for (const l of R) { if (legs.length >= kMax) break; if (legs.length >= kMin && ddTicketDec(legs, 'parlay') >= aim) break; legs.push(l); } }
  else { const need = Math.max(0, k - legs.length); if (need && rest.length) legs = [...legs, ...qpFree(rest, need, off)]; }
  if (c.rule === 'world' && legs.length >= 2 && new Set(legs.map(l => l.sp)).size < 2) { const i0 = legs.map((l, i) => H.includes(l) ? -1 : i).filter(i => i >= 0).pop(), other = rest.find(l => l.sp !== legs[0].sp && !legs.includes(l)); if (i0 != null && other) legs = legs.map((l, i) => i === i0 ? other : l); }
  /* a wallet, league or draft ticket takes what the board has (one game fits: a single); a challenge run's order is the order — unless
     legs are locked: they always stay on screen, and a ticket that's short says so */
  return H.length || legs.length >= (c.kind && c.kind !== 'run' ? kMin : Math.max(kMin, aim > 1 ? kMin : k)) ? legs : []; }
/* the locked legs, priced fresh off the Slate (one whose game has started comes off, and the sheet says so) */
function qpHeld(kMax) { const legs = [], gone = []; for (const o of QP.held) { const g = slateGameOf(o.k), L = g && g.t > Date.now() + 60e3 ? ddLegOf(g, o.mk, o.side) : null;
    if (!L) { gone.push(o); continue; } legs.push({ k: g.k, mk: o.mk, side: o.side, sp: g.sp, t: g.t, game: `${g.a.ab}@${g.h.ab}`, ...L, why: o.why || '', v: o.v }); }
  return { legs: legs.slice(0, kMax), gone }; }
/* every character with a call on the board that could go on this ticket (for 👤 Tail a character), best record first */
function qpCharsOn(pool) { const C = (S.feed && S.feed.characters) || [], n = new Map(); for (const x of pool) for (const cl of x.calls) n.set(cl.v, (n.get(cl.v) || new Set()).add(x.k));
  return C.map(x => ({ v: x.v, name: x.name, color: x.color, n: (n.get(x.v) || new Set()).size, rec: x.record || {} })).filter(x => x.n).sort((a, b) => (b.rec.u || 0) - (a.rec.u || 0)); }
function qpState() { const X = qpCtx(); if (!X) return null; const c = X, F = QP.f, H = X.kind === 'dr' ? { legs: [], gone: [] } : qpHeld(X.kMax);
  const k = Math.max(X.kMin, Math.min(X.kMax, Math.max(QP.k || X.k0, H.legs.length))), pool = X.kind === 'dr' ? [] : qpPool(c);
  const hot = hotChars().filter(h => pool.some(x => x.calls.some(cl => cl.v === h.v))), chars = QP.src === 'char' ? qpCharsOn(pool) : [];
  const who = QP.src === 'char' ? chars.find(h => h.v === QP.who) || chars[0] : hot.find(h => h.v === QP.who) || hot[0];
  const sps = [...new Set(pool.filter(x => x.pk).map(x => x.sp))].filter(x => (c.sport === 'any' || x === c.sport) && (!F.lg.length || F.lg.includes(x))).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const sp = c.sport !== 'any' ? c.sport : sps.includes(QP.sp) ? QP.sp : sps[0] || '';
  const base = { X, r: X.r, c, O: X.order, k, hot, chars, who, sps, sp, aim: QP.aim > 0 ? 1 + QP.aim / 100 : 0, F, gone: H.gone, held: H.legs };
  if (X.kind === 'dr') { if (QP.ownRid !== X.key) { QP.own = []; QP.ownRid = X.key; } const legs = QP.own.map(o => { const g = slateGameOf(o.k); if (!g || !(g.t > Date.now() + 60e3)) return null; const L = ddLegOf(g, o.mk, o.side); return L ? { k: g.k, mk: o.mk, side: o.side, sp: g.sp, t: g.t, game: `${g.a.ab}@${g.h.ab}`, ...L, v: o.v, why: drName(X.R, o.v) + '’s pick' } : null; }).filter(Boolean);
    return { ...base, C: [], E: [], legs, own: true, dr: true, bad: drBad(X, legs) }; }
  if (QP.src === 'own') { if (QP.ownRid !== X.key) { QP.own = []; QP.ownRid = X.key; } const legs = qpOwnLegs(); return { ...base, C: [], E: [], legs, own: true, bad: qpOwnBad(c, legs) }; }
  const mine = F.skip ? qpMine() : null, E = qpElig(pool, QP.src, who ? who.v : '', QP.src === 'sport' ? sp : ''), C = qpRank(E.filter(x => qpPass(x, F, mine)), F), legs = qpTicket(c, k, C, QP.off, base.aim, H.legs);
  const RU = RULES[c.rule], bad = H.legs.length && X.kind === 'run' && legs.length && RU && !RU.ok(legs) ? `${RU.lab}: ${RU.desc}.` : H.legs.length && legs.length < X.kMin ? `This ticket needs at least ${X.kMin} legs.` : '';
  return { ...base, C, E, legs, own: false, bad, mine }; }
function qpOwnHtml(c, legs) { const G = qpOwnGames(c), B = boardOf(), BM = new Map(); for (const b of (B && B.games) || []) { const g = qpSlateGame(b); if (g) BM.set(g.k, b); }
  if (!S.slate) return '<div class="qp-empty">Loading the lines…</div>'; if (!G.length) { const w = qpFWords(QP.f); return `<div class="qp-empty">No line on the Slate fits right now (${c.kind === 'run' ? esc(RULES[c.rule].lab) + ': ' + esc(RULES[c.rule].desc) + (c.sport !== 'any' ? ', ' + esc(SPORTS[c.sport]) + ' only' : '') + ', ' : ''}games that haven’t started${w.length ? ', ' + esc(w.join(', ')) : ''}).${w.length ? ' <button type="button" class="btn ghost sm" data-act="qpfclear">Clear the filters</button>' : ''}</div>`; }
  const on = l => legs.some(x => x.k === l.k && x.mk === l.mk && x.side === l.side), shown = QP.ownAll ? G : G.slice(0, 14);
  const desk = (g, l) => { const b = BM.get(g.k); if (!b) return ''; const pk = (b.picks || []).find(p => { if (p.m !== l.mk) return false; const q = qpLegOf(g, p.m, p.pick); return q && q.side === l.side; }); const n = ((b.calls || {})[l.mk] || []).filter(x => { const q = qpLegOf(g, l.mk, x.pick); return q && q.side === l.side; }).length;
    return `${pk ? `<i class="qpo-dk t-${pk.unan ? 'unan' : TIER[pk.tier] ? pk.tier : 'none'}" title="The desk’s pick${TIER[pk.tier] ? ': ' + TIER[pk.tier][0] : ''}"></i>` : ''}${n ? `<small class="qpo-n">${n} on it</small>` : ''}`; };
  return `<div class="qpo">${shown.map(({ g, lines }) => `<div class="qpo-g"><div class="qpo-h"><b>${esc(matchup({ sp: g.sp, game: `${g.a.ab}@${g.h.ab}` }) || `${g.a.ab} at ${g.h.ab}`)}</b><small>${esc([LEAGUE[g.sp], whenLabel(new Date(g.t).toISOString())].filter(Boolean).join(' · '))}</small></div>
      <div class="qpo-ls">${lines.map(l => `<button type="button" class="qpo-l${on(l) ? ' on' : ''}" data-act="qpownpick" data-k="${esc(g.k)}" data-mk="${l.mk}" data-side="${l.side}" aria-pressed="${on(l)}"><span>${esc(readPick({ sp: g.sp, game: `${g.a.ab}@${g.h.ab}`, pick: l.pick }).big || l.pick)}</span><b>${esc(odds(l.price))}</b>${desk(g, l)}</button>`).join('')}</div></div>`).join('')}
    ${G.length > shown.length ? `<button type="button" class="more-btn" data-act="qpownall">Show ${G.length - shown.length} more game${G.length - shown.length === 1 ? '' : 's'}</button>` : ''}</div>
    <p class="qpo-key"><i class="qpo-dk t-supreme"></i> the desk’s colored pick · “3 on it” = characters on that side</p>`; }
const QP_SRC = { safe: ['🛡️', 'Safest', 'The likeliest winners'], agree: ['🤝', 'The room agrees', 'Most characters, one side'], value: ['💰', 'Bigger payout', 'Plus money the desk still likes'],
  hot: ['🔥', 'Who’s hot', 'The character on the best run'], char: ['👤', 'Tail a character', 'Any character’s own calls'], fav: ['⭐', 'My favorites', 'Your saved characters'], sport: ['🏟', 'Best in a sport', 'The desk’s top picks in one sport'],
  fade: ['🔄', 'Go against the room', 'The side most characters fade'], own: ['✍️', 'Pick my own', 'Any line that fits'] };
const QP_MAIN = ['safe', 'agree', 'value'], QP_AIMS = [0, 100, 250, 500, 1000];
function qpSheet() { const Q = qpState(); if (!Q) return ''; const { X, c, k, hot, chars, who, sps, sp, C, legs, F } = Q, RU = RULES[c.rule], heldId = new Set(QP.held.map(qpLegId)), isHeld = l => heldId.has(qpLegId(l));
  const dec = legs.length ? ddTicketDec(legs, 'parlay') : 0, st = Math.min(X.bal, X.stake), rule = X.kind === 'run' ? `${esc(RU.icon)} ${esc(RU.desc)}${c.sport !== 'any' ? ' · ' + esc(SPORTS[c.sport]) + ' only' : ''}` : X.sports ? esc(X.sports.map(x => LEAGUE[x] || x).join(' / ')) + ' only' : 'any game on the Slate';
  const favN = S.favs.size, why = { own: `Every line on the Slate that fits: ${RU.desc}${c.sport !== 'any' ? ', ' + SPORTS[c.sport] + ' only' : ''}, games that haven’t started. Tap to add, tap again to take it off: one side a game, the moneyline or the spread plus the total.`,
    safe: 'Favorites the price and the desk both like most. They win more often and pay less: steady, not flashy.', agree: 'The picks most of the room is on: unanimous calls first, then the widest agreement.',
    value: 'Underdogs and plus-money sides the desk still gives a real shot. Fewer wins, bigger tickets.', hot: who ? `${who.name} is ${who.w}–${who.l} over the last ${who.days} days (${who.u >= 0 ? '+' : '−'}${Math.abs(who.u).toFixed(1)}u). These are its own calls, official ones first.` : 'Nobody is running hot with picks on the board right now.',
    char: who ? `${who.name}’s own calls on today’s board, most confident first. Pick any character below.` : 'No character has a call on the board that fits this ticket right now.', fav: favN ? 'Calls from your ⭐ favorite characters, in the lanes you saved them for.' : 'You haven’t saved a favorite yet: tap ☆ Store as fav on any character’s page (Cast tab), then come back.',
    sport: 'The desk’s best colored picks in one sport: unanimous and supreme first.', fade: 'The other side of the room’s biggest leans: when 60% or more of the characters are on one side, this takes the side they’re fading. For fun, not a strategy.' }[QP.src];
  const big = v => { const [ic, t, sub] = QP_SRC[v]; return `<button type="button" role="tab" aria-selected="${QP.src === v}" class="qp-s${QP.src === v ? ' on' : ''}" data-act="qpsrc" data-v="${v}"><i>${ic}</i><b>${t}</b><small>${sub}</small></button>`; };
  const chip = v => { const [ic, t] = QP_SRC[v]; return `<button type="button" class="qp-m${QP.src === v ? ' on' : ''}" data-act="qpsrc" data-v="${v}" aria-pressed="${QP.src === v}">${ic} ${t}</button>`; };
  const moreOn = QP.more || !QP_MAIN.includes(QP.src);
  const empty = !S.slate ? 'Loading the lines…' : !boardOf() ? 'The board isn’t out yet. Quick Pick works off the characters’ calls once the desk publishes them.' : `${(QP.src === 'hot' || QP.src === 'char') && !who ? 'Nobody with a pick on the board fits right now.' : QP.src === 'fav' && !favN ? 'No favorites saved yet.' : `Only ${C.length} game${C.length === 1 ? '' : 's'} on the board fit${C.length === 1 ? 's' : ''} right now`} (${rule}${QP.src === 'sport' && sp ? ', ' + esc(LEAGUE[sp] || sp) : ''}${qpFOn(F) ? ', ' + esc(qpFWords(F).join(', ')) : ''}). Try another way to build it, ${qpFOn(F) ? 'loosen 🎛 Filters' : 'open 🎛 Filters'}, or pick your own.${qpFOn(F) ? ' <button type="button" class="btn ghost sm" data-act="qpfclear">Clear the filters</button>' : ''}`;
  const kLocked = X.kMin === X.kMax, tuneN = (QP.k && QP.k !== X.k0 ? 1 : 0) + (QP.aim ? 1 : 0);
  const tune = QP.src === 'own' || X.kind === 'dr' ? '' : `<details class="qp-tune"${QP.tune ? ' open' : ''} data-toggle="qptune"><summary>⚙️ Fine-tune${tuneN ? ` <small>${tuneN} changed</small>` : ''}</summary>
      ${kLocked ? `<p class="qp-tl">Legs <b>${k === 1 ? 'a single' : k + ' legs'}</b> <small>(${esc(RU.lab)} sets it)</small></p>` : `<div class="qp-tl"><span>Legs</span><div class="qp-step"><button type="button" data-act="qpk" data-d="-1" aria-label="One leg fewer"${k <= X.kMin || QP.aim ? ' disabled' : ''}>−</button><b>${QP.aim ? 'auto' : k}</b><button type="button" data-act="qpk" data-d="1" aria-label="One leg more"${k >= X.kMax || QP.aim ? ' disabled' : ''}>+</button></div>${X.kind === 'run' && !QP.aim ? `<small>today’s order says ${X.k0}</small>` : ''}</div>`}
      ${!kLocked ? `<div class="qp-tl"><span>Aim for</span><div class="qp-mks">${QP_AIMS.map(a => `<button type="button" class="${QP.aim === a ? 'on' : ''}" data-act="qpaim" data-v="${a}" aria-pressed="${QP.aim === a}">${a ? '≈ +' + a : 'Any payout'}</button>`).join('')}</div></div>` : ''}
      <p class="qp-tn">🔒 Tap the lock on a leg to keep it: it stays through any way to build it, any filter and any leg count, and 🔀 Shuffle swaps only the others.</p></details>`;
  const filt = X.kind === 'dr' ? '' : qpFiltHtml(Q);
  const pickers = QP.src === 'hot' && hot.length > 1 ? `<div class="qp-chips">${hot.slice(0, 5).map(h => `<button type="button" class="${who && h.v === who.v ? 'on' : ''}" data-act="qpwho" data-v="${esc(h.v)}" style="--c:${okColor(h.color)}">${esc(h.name)} <small>${h.w}–${h.l}, ${h.u >= 0 ? '+' : '−'}${Math.abs(h.u).toFixed(1)}u</small></button>`).join('')}</div>`
    : QP.src === 'char' && chars.length ? `<div class="qp-chips">${chars.map(h => `<button type="button" class="${who && h.v === who.v ? 'on' : ''}" data-act="qpwho" data-v="${esc(h.v)}" style="--c:${okColor(h.color)}">${esc(String(h.name).replace(/^The /, ''))} <small>${h.n} pick${h.n === 1 ? '' : 's'}</small></button>`).join('')}</div>`
    : QP.src === 'sport' && c.sport === 'any' && sps.length ? `<div class="qp-chips">${sps.map(x => `<button type="button" class="${x === sp ? 'on' : ''}" data-act="qpsp" data-v="${x}">${esc(LEAGUE[x] || x)}</button>`).join('')}</div>` : '';
  const head = X.kind === 'run' ? `<p>Today’s order: <b>${dd$(st)} on a ${k === 1 ? 'single' : k + '-leg ticket'}</b> · ${rule}</p><div class="qp-bank"><span>Run <b>${dd$(X.bal)}</b></span><span>Goal <b>${dd$(X.r.goal)}</b></span><span>${cxLeft(X.r.ends - Date.now())} left</span></div>`
    : `<p>${X.kind === 'wal' ? 'A D$ ticket from your wallet, built in a tap.' : X.kind === 'lg' ? `A ticket from your ${esc(X.name)} bankroll · ${rule}` : esc(X.sub || '')}</p><div class="qp-bank"><span>${X.kind === 'wal' ? 'Wallet' : 'Bankroll'} <b>${dd$(X.bal)}</b></span>${X.kind === 'dr' && X.left ? `<span>${esc(X.left)}</span>` : ''}</div>`;
  return `<div class="sheet-bg" data-act="qpclose"></div><section class="csheet qps" role="dialog" aria-label="Quick Pick for ${esc(X.name)}" style="--tc:${X.color}">
    <button type="button" class="cs-x" data-act="qpclose" aria-label="Close">✕</button>
    <div class="cs-hero qp-hero"><span class="cs-n">⚡ Quick Pick</span><h2>${esc(X.name)}</h2>${head}</div>
    ${X.kind === 'dr' ? (X.note ? `<p class="qp-why">${esc(X.note)}</p>` : '') : `<p class="qp-q">How do you want it built?</p>
    <div class="qp-src" role="tablist" aria-label="How to build it">${QP_MAIN.map(big).join('')}</div>
    <div class="qp-more"><button type="button" class="qp-mt" data-act="qpmore" aria-expanded="${moreOn}">${moreOn ? 'Fewer ways ▴' : 'More ways ▾'}</button>${moreOn ? `<div class="qp-ms">${['hot', 'char', 'fav', 'sport', 'fade', 'own'].map(chip).join('')}</div>` : ''}</div>
    ${pickers}<p class="qp-why">${esc(why)}</p>`}
    ${filt}${Q.gone.length ? `<p class="qp-bad soft">🔒 ${Q.gone.length === 1 ? 'A locked leg is' : Q.gone.length + ' locked legs are'} off the ticket: ${Q.gone.length === 1 ? 'its game has' : 'their games have'} started.</p>` : ''}
    ${legs.length ? `<div class="qp-tk"><div class="qp-tkh"><span>${legs.length === 1 ? 'Single' : legs.length + '-leg parlay'}</span><b>${esc(decAm(dec))}</b></div>
      <ol class="qp-legs">${legs.map((l, i) => { const held = !Q.own && isHeld(l); return `<li class="${held ? 'held' : ''}"><span class="qp-n">${i + 1}</span><span class="qp-b"><b>${esc(readPick({ sp: l.sp, game: l.game, pick: l.pick }).big || l.pick)} <small>${esc(odds(l.price))}</small></b><small>${esc([LEAGUE[l.sp], matchup({ sp: l.sp, game: l.game }), whenLabel(new Date(l.t).toISOString())].filter(Boolean).join(' · '))}</small>${(w => w ? `<em>${esc(w)}</em>` : '')(qxWhy(l, l.why, F))}</span>${Q.own ? `<button type="button" class="qp-x" data-act="qpownx" data-i="${i}" aria-label="Take ${esc(l.pick)} off">✕</button>` : `<button type="button" class="qp-h${held ? ' on' : ''}" data-act="qphold" data-id="${esc(qpLegId(l))}" aria-pressed="${held}" aria-label="${held ? 'Unlock' : 'Keep'} ${esc(l.pick)}">${held ? '🔒' : '🔓'}</button>`}</li>`; }).join('')}</ol>
      ${Q.bad ? `<p class="qp-bad">${esc(Q.bad)}</p>` : ''}${!Q.own && Q.held.length && legs.length < k && !QP.aim ? `<p class="qp-bad soft">${legs.length - Q.held.length ? `Only ${legs.length - Q.held.length} more game${legs.length - Q.held.length === 1 ? '' : 's'} fit` : 'Nothing else fits'} beside your 🔒 locked leg${Q.held.length === 1 ? '' : 's'}: loosen 🎛 Filters or try another way to build it.</p>` : ''}
      <div class="qp-sum"><label>Stake <input id="qpStake" inputmode="decimal" value="${st}" aria-label="Stake in Desk Dollars"></label><span>Pays <b id="qpPays">${dd$(st * dec)}</b></span><span>${X.kind === 'run' ? 'Run after a cash' : 'Balance after a cash'} <b id="qpAfter">${dd$(X.bal - st + st * dec)}</b></span></div></div>
      <div class="qp-go"><button type="button" class="btn foil" data-act="qpplace"${QP.busy || Q.bad ? ' disabled' : ''}>${QP.busy ? 'Placing…' : `Place it from ${esc(X.from)}`}</button>${Q.own ? '' : (() => { const hg = new Set(Q.held.map(l => l.k)), held = legs.filter(isHeld).length, free = legs.length - held, more = C.filter(l => !hg.has(l.k)).length, can = QP.aim ? more > 1 : free > 0 && more > free;
        return `<button type="button" class="btn line sm" data-act="qpshuf"${can ? '' : ` disabled title="${free ? 'Every pick that fits is already on it' : 'Every leg is locked: unlock one to shuffle'}"`}>🔀 Shuffle</button>`; })()}${Q.own ? '<button type="button" class="btn ghost sm" data-act="qpownclear">Clear</button>' : ''}${X.kind !== 'dr' ? '<button type="button" class="btn ghost sm" data-act="qpslip">Edit on the Slate</button>' : ''}</div>`
      : Q.own ? `<div class="qp-empty sm">${esc(Q.bad)}</div>` : `<div class="qp-empty">${empty}</div>`}
    ${tune}${Q.dr ? drQpBody(X, legs) : Q.own ? qpOwnHtml(c, legs) : ''}
    <p class="note">Desk Dollars, play money. Lines are the Slate’s; the server prices the ticket again the moment you place it.${X.kind === 'run' ? ' The ticket comes off this run’s bankroll and shows on the run card, live.' : X.kind === 'wal' ? ' It shows in My tickets, live.' : ''}</p></section>`; }
/* 🎛 Filters: the Slate's, and then some. Every chip counts the games it would leave; ✍️ Pick my own takes the line filters (day, league,
   time, bet type, side, odds). A build you like (the way, the filters, the legs, the aim) saves as a chip under "My builds". */
const QP_BUILDS_MAX = 8, qpBuilds = () => { const B = store.get('qpbuilds'); return Array.isArray(B) ? B.filter(b => b && b.n).slice(0, QP_BUILDS_MAX) : []; };
function qpFiltHtml(Q) { const F = Q.F, own = !!Q.own, E = own ? qpOwnGames(Q.c, true).flatMap(G => G.lines) : Q.E, mine = Q.mine || (F.skip ? qpMine() : null);
  const n = F2 => { const G = new Set(); for (const x of E) if (qpPass(x, F2, mine)) G.add(x.k); return G.size; };
  const on = (k, v) => QPF_MULTI.includes(k) ? F[k].includes(v) : typeof F[k] === 'boolean' ? F[k] : String(F[k]) === String(v);
  const chip = (k, v, lab, cnt = true) => { const a = on(k, v), F2 = QPF_MULTI.includes(k) ? { ...F, [k]: a ? F[k] : k === 'mk' ? [...F.mk, v] : [v] } : typeof F[k] === 'boolean' ? { ...F, [k]: true } : { ...F, [k]: v };
    return `<button type="button" class="${a ? 'on' : ''}" data-act="qpf" data-k="${k}" data-v="${esc(String(v))}" aria-pressed="${a}">${lab}${cnt ? ` <small>${n(F2)}</small>` : ''}</button>`; };
  const row = (lab, html, hint) => `<div class="qp-tl qp-fr"><span>${lab}</span><div class="qp-mks">${html}</div>${hint ? `<small class="qp-fh">${hint}</small>` : ''}</div>`;
  const lgs = [...new Set(E.map(x => x.sp))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)), cast = Object.entries((boardOf() || {}).cast || {}).sort((a, b) => String(a[1].name).localeCompare(b[1].name));
  const words = qpFWords(F), B = qpBuilds(), nOn = words.length;
  const rows = [row('Day', QPF_DAY.map(([v, l]) => chip('day', v, l)).join('')),
    lgs.length > 1 ? row('Leagues', lgs.map(x => chip('lg', x, esc(LEAGUE[x] || x))).join(''), 'Tap more than one to mix them') : '',
    row('Start time', QPF_WIN.map(([v, l]) => chip('win', v, l)).join('')),
    row('Bet types', QPF_MK.map(([v, l]) => chip('mk', v, l)).join('')),
    row('Side', QPF_SIDE.map(([v, l]) => chip('side', v, l)).join(''), 'Any you tap counts'),
    row('Odds', QPF_ODDS.map(([v, l]) => chip('odds', v, l)).join(''), 'Any you tap counts'),
    ...(own ? [] : [row('Strength', TIERS.map(([v, l]) => chip('tier', v, esc(l))).join(''), 'The desk’s colored pick on that side'),
      row('How sure', CONF.map(([v, l]) => chip('cf', v, v ? l : 'Any')).join('')),
      row('Characters on it', QPF_N.map(([v, l]) => chip('n', v, l)).join('')),
      cast.length ? `<div class="qp-tl qp-fr"><span>With</span><label class="qp-fsel${F.ch !== 'all' ? ' on' : ''}"><span class="sr">Only picks this character is on</span><select data-change="qpfch"><option value="all">Any character</option>${cast.map(([v, c0]) => `<option value="${esc(v)}"${F.ch === v ? ' selected' : ''}>${esc(c0.name)} · ${n({ ...F, ch: v })}</option>`).join('')}</select></label></div>` : '',
      row('The characters', QX.map(([k, l]) => chip(k, k, l)).join(''), 'Their parlays, pairs that win together, top confidence, Snipers, this week’s lane leaders' + ((boardOf() || {}).bx ? '' : ' · pairs and lane leaders fill in with the machine’s next publish')),   /* v136 · Dec 24: no board.bx yet, so say why those two read 0 */
      row('Only', QPF_TOG.map(([k, l]) => chip(k, k, l)).join('') + ((boardOf() || {}).fc ? FCF.map(([v, l]) => chip('fc', v, l)).join('') : '')),
      row('Fill by', QPF_SORT.map(([v, l]) => chip('sort', v, l, false)).join(''), 'What the free seats go by: one leg a game')])].join('');
  return `<details class="qp-filt"${QP.filt ? ' open' : ''} data-toggle="qpfilt"><summary>🎛 Filters${nOn ? ` <small>${nOn} on</small>` : ''}${nOn ? `<em class="qp-fw">${esc(words.join(' · '))}</em>` : ''}</summary>
    ${B.length ? `<div class="qp-tl qp-fr"><span>My builds</span><div class="qp-mks qp-bld">${B.map((b, i) => `<span class="qp-bc"><button type="button" data-act="qpbuild" data-i="${i}">⚡ ${esc(b.n)}</button><button type="button" class="qp-bx" data-act="qpbuilddel" data-i="${i}" aria-label="Delete the build ${esc(b.n)}">✕</button></span>`).join('')}</div></div>` : ''}
    ${rows}
    <div class="qp-tl qp-fend"><span>${n(F)} game${n(F) === 1 ? '' : 's'} fit</span>${nOn ? '<button type="button" class="btn ghost sm" data-act="qpfclear">Clear the filters</button>' : ''}${own ? '' : `<span class="qp-save"><input id="qpBuildName" maxlength="28" placeholder="Name this build" aria-label="Name this build"><button type="button" class="btn line sm" data-act="qpbuildsave">💾 Save</button></span>`}</div></details>`; }
/* Quick Pick opens from any tab (a run, the Slate, a league, a draft room): its own layer on the page */
/* v86 · Chris, Nov 27: "Something's glitchy that makes the screen jump when I click + to add legs". Every tap repaints the sheet: a new leg
   grows the ticket above the button (and a short sheet grows from the bottom), so the button slid out from under the finger. The control you
   tapped is the anchor now: after the repaint the sheet scrolls so it sits exactly where it was. */
let QP_ANCHOR = null;
const qpAnchor = el => { if (!el || !el.closest || !el.closest('.qps')) { QP_ANCHOR = null; return; } const D = el.dataset || {}, keys = ['act', 'change', 'k', 'v', 'd', 'id', 'i'].filter(k => D[k] != null);
  QP_ANCHOR = keys.length ? { sel: keys.map(k => `[data-${k}="${CSS.escape(String(D[k]))}"]`).join(''), top: el.getBoundingClientRect().top } : null; };
function qpPaint() { let n = $('#qpLayer'); if (!n) { n = document.createElement('div'); n.id = 'qpLayer'; document.body.appendChild(n); } const c1 = n.querySelector('.csheet'), y = (c1 || {}).scrollTop || 0, A = QP_ANCHOR; QP_ANCHOR = null; n.innerHTML = qpOpen() ? qpSheet() : ''; const c2 = n.querySelector('.csheet');
  /* the sheet slid up 40px and faded in on every repaint (its opening animation replayed with each tap): only the first open moves now */
  if (c2) { if (c1) c2.classList.add('still'); c2.scrollTop = y; const e2 = A && c2.querySelector('.qps ' + A.sel); if (e2) c2.scrollTop += e2.getBoundingClientRect().top - A.top; }
  const cx = $('#cxSheet'); document.body.classList.toggle('sheet-on', qpOpen() || !!(cx && cx.innerHTML.trim())); }
function chalFiltered() { const F = CX.f, q = (F.q || '').toLowerCase().trim(), by = (CX.board && CX.board.by) || {};
  let L = library().filter(c => (!F.d || c.days === F.d) && (!F.t || c.tier === F.t) && (!F.r || c.rule === F.r) && (!F.s || c.sport === F.s) && (!q || (c.name + ' ' + c.why + ' ' + RULES[c.rule].lab + ' ' + SPORTS[c.sport]).toLowerCase().includes(q)));
  const ti = c => CTIERS.findIndex(t => t.id === c.tier);
  if (F.sort === 'feat') L = L.slice().sort((a, b) => ((a.n * 7919) % 1009) - ((b.n * 7919) % 1009));
  else if (F.sort === 'easy') L = L.slice().sort((a, b) => ti(a) - ti(b) || a.x - b.x); else if (F.sort === 'hard') L = L.slice().sort((a, b) => ti(b) - ti(a) || b.x - a.x); else if (F.sort === 'prize') L = L.slice().sort((a, b) => b.prize - a.prize);
  else if (F.sort === 'pop') L = L.slice().sort((a, b) => ((by[b.id] || {}).live || 0) + ((by[b.id] || {}).tries || 0) - ((by[a.id] || {}).live || 0) - ((by[a.id] || {}).tries || 0));
  return L; }
const dayPick = () => { const L = library(), d = deskDay(); let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return L[h % L.length]; };
function chalCard(c) { const st = ((CX.board && CX.board.by) || {})[c.id], RU = RULES[c.rule], mine = liveRuns().some(r => r.cid === c.id);
  return `<button type="button" class="cc2" style="--tc:${c.color}" data-act="chalopen" data-id="${esc(c.id)}"><span class="cc2-x">${c.x}<small>×</small></span><span class="cc2-b"><b>${esc(c.name)}</b>
    <small>${dd$(c.start)} → ${dd$(c.goal)} · ${c.days} days</small><span class="cc2-tags">${tierChip(c)}<span>${esc(RU.icon)} ${esc(RU.lab)}</span>${c.sport !== 'any' ? `<span>${esc(SPORTS[c.sport])}</span>` : ''}</span>
    <span class="cc2-r"><span class="xp">+${c.xp} XP</span><span class="pz">🏆 ${dd$(c.prize)}</span>${mine ? '<span class="live">● running</span>' : st && (st.live || st.won) ? `<span>${st.live ? st.live + ' running' : ''}${st.live && st.won ? ' · ' : ''}${st.won ? st.won + ' done' : ''}</span>` : ''}</span></span></button>`; }
/* the full sheet for one challenge: why, the road map, the routes with their finish odds, the rules, the prize */
function chalSheet(id) { const c = chal(id); if (!c) return ''; const RU = RULES[c.rule], st = ((CX.board && CX.board.by) || {})[c.id], pick = CX.route && CX.route[0] === id ? CX.route[1] : c.route;
  const sims = Object.keys(ROUTES).map(k => ({ k, ...simulate(c, k, c.start, c.days, 700) })).sort((a, b) => b.p - a.p), best = sims[0].k, days = [];
  for (let d = 1; d <= c.days; d++) if (c.days <= 7 || d === 1 || d % Math.ceil(c.days / 7) === 0 || d === c.days) days.push(d);
  const running = liveRuns().find(r => r.cid === c.id), W = acctPass() && AC.me && AC.me.wallet, short = !!W && W.bal < c.start, full = liveRuns().length >= 3;
  return `<div class="sheet-bg" data-act="chalclose"></div><section class="csheet" role="dialog" aria-label="${esc(c.name)}" style="--tc:${c.color}">
    <button type="button" class="cs-x" data-act="chalclose" aria-label="Close">✕</button>
    <div class="cs-hero"><span class="cs-n">#${c.n} of 1,000</span><h2>${esc(c.name)}</h2><p>${dd$(c.start)} → <b>${dd$(c.goal)}</b> in ${c.days} days</p>
      <div class="cs-tags">${tierChip(c)}<span>${esc(RU.icon)} ${esc(RU.lab)}</span><span>${esc(SPORTS[c.sport])}</span></div>
      <div class="cs-rew"><div><b>+${c.xp}</b><small>XP</small></div><div><b>${dd$(c.prize)}</b><small>prize for finishing</small></div><div><b>×${c.perDay.toFixed(2)}</b><small>a day, on pace</small></div></div></div>
    <h3>Why this one</h3><p class="cs-why">${esc(c.why)}</p>
    <h3>The road map</h3>${roadmap(c, null)}
    <div class="cs-pace"><div class="cs-ph"><span>Day</span><span>Pace</span></div>${days.map(d => `<div><span>Day ${d}</span><span>${dd$(paceAt(c, d))}</span></div>`).join('')}</div>
    <h3>Pick your route</h3><p class="note">Finish odds from 700 simulated runs of each route over ${c.days} days, with legs priced to the rule.</p>
    <div class="cs-routes">${sims.map(s => { const R = ROUTES[s.k]; return `<button type="button" class="csr${s.k === pick ? ' on' : ''}" data-act="chalroute" data-id="${esc(c.id)}" data-route="${s.k}"><span class="csr-i">${R.icon}</span><span class="csr-b"><b>${esc(R.name)}${s.k === c.route ? ' <em>road map</em>' : ''}${s.k === best ? ' <em class="g">best odds</em>' : ''}</b><small>${esc(R.desc)}</small></span><span class="csr-p"><b>${Math.round(s.p * 100)}%</b><small>${Math.round(s.bust * 100)}% bust</small></span></button>`; }).join('')}</div>
    <h3>The rules</h3><ul class="cs-rules"><li>${esc(RU.icon)} <b>${esc(RU.lab)}</b>: ${esc(RU.desc)}.</li>${c.sport !== 'any' ? `<li>🏟 <b>${esc(SPORTS[c.sport])} only.</b></li>` : ''}<li>💵 The buy-in is <b>${dd$(c.start)}</b> from your wallet. It becomes the run’s bankroll, and whatever the run holds when it ends goes back to your wallet.</li><li>🚩 Every checkpoint you pass pays XP. Hit ${dd$(c.goal)} and you get <b>+${c.xp} XP and a ${dd$(c.prize)} prize</b> on top of the run’s ${dd$(c.goal)}+.</li><li>⏱ ${c.days} days. Under D$1 with nothing open, the run is busted.</li></ul>
    ${st ? `<p class="note">${st.live} running now · ${st.won} of ${st.tries} finished${st.fast ? ` · fastest: <b>${esc(st.fast.name)}</b> in ${cxTook(st.fast.took)}` : ''}</p>` : ''}
    <div class="cs-go">${running ? '<span class="fchip live">● You’re running this one</span>' : `<button type="button" class="btn foil" data-act="chaljoin" data-id="${esc(c.id)}" data-route="${pick}"${short || full ? ' disabled' : ''}>Buy in ${dd$(c.start)} · ${esc(ROUTES[pick].icon)} ${esc(ROUTES[pick].name)} route</button>${short ? `<small class="cs-wal no">Your wallet has ${dd$(W.bal)}. This one costs ${dd$(c.start)}.</small>` : full ? '<small class="cs-wal no">Three runs are live. Finish or quit one first.</small>' : W ? `<small class="cs-wal">Wallet ${dd$(W.bal)} → ${dd$(W.bal - c.start)} after the buy-in</small>` : ''}`}</div></section>`; }
const cxPills = F => { const P = [], so = { easy: 'Easiest first', hard: 'Hardest first', prize: 'Biggest prize', pop: 'Most played' };
  if (+F.d) P.push(fsPill('cxfx', 'd', `${+F.d} days`)); if (F.t) P.push(fsPill('cxfx', 't', esc((CTIERS.find(t => t.id === F.t) || {}).name || F.t)));
  if (F.r && RULES[F.r]) P.push(fsPill('cxfx', 'r', `${RULES[F.r].icon} ${esc(RULES[F.r].lab)}`)); if (F.s && SPORTS[F.s]) P.push(fsPill('cxfx', 's', esc(SPORTS[F.s]))); if (F.sort && F.sort !== 'feat' && so[F.sort]) P.push(fsPill('cxfx', 'sort', so[F.sort])); return P; };
function viewChallenges() {
  const el = $('#v-challenges'), B = CX.board, P = acctPass(), mine = (AC.me && AC.me.runs) || [], live = liveRuns(), done = mine.filter(r => !live.includes(r)).slice(0, 6), F = CX.f, L = chalFiltered(), D = dayPick();
  const chips = (k, opts) => opts.map(([v, l, col]) => `<button type="button" class="${F[k] === v ? 'on' : ''}" data-act="cxf" data-k="${k}" data-v="${v}"${col ? ` style="--tc:${col}"` : ''}>${l}</button>`).join('');
  el.innerHTML = `${compSwitch('challenges')}<h1 class="title">Challenges</h1><p class="lede">1,000 of them. Buy in from your wallet, climb six checkpoints on the road map and beat the clock to win XP and a D$ prize. Whatever the run holds when it ends goes back to your wallet.</p>
    ${howTo('chal', 'How challenges work', ['<b>Pick one.</b> New? Start with a <b>Cakewalk</b> or <b>Easy</b> challenge: its buy-in comes from your free D$.', '<b>Play a ticket a day.</b> Tap <b>⚡ Quick Pick</b> and the desk builds it for you, or build your own.', '<b>Hit the goal before time runs out.</b> You win XP and a D$ prize, and whatever the run holds goes back to your wallet.'])}
    ${P ? playerCard() : signCta('take a challenge')}
    ${live.length ? `<h2 class="h2">Your runs</h2><div class="rgrid">${live.map(runCard).join('')}</div>` : ''}
    <section class="cotd" style="--tc:${D.color}"><small>Challenge of the day</small><b>${esc(D.name)}</b><span>${dd$(D.start)} → ${dd$(D.goal)} · ${D.days} days · ${esc(D.tierName)} · +${D.xp} XP · ${dd$(D.prize)}</span><button type="button" class="btn foil sm" data-act="chalopen" data-id="${esc(D.id)}">See the road map</button></section>
    <h2 class="h2">Find your challenge</h2>
    <div class="cxf-top"><input class="cxf-q" type="search" placeholder="Search: heist, puck, dogs, moonshot…" value="${esc(F.q || '')}" data-input="cxq" aria-label="Search challenges">${fsBtn('challenges', cxPills(F).length)}</div>
    ${cxPills(F).length ? `<div class="fs-pills solo" role="group" aria-label="Filters that are on">${cxPills(F).join('')}</div>` : ''}
    ${fsSheet('challenges', 'Filter challenges', `<div class="cxf"><h4 class="fs-k">How long</h4><div class="cxf-row wrap">${chips('d', [[0, 'All'], [3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days']])}</div>
      <h4 class="fs-k">Tier and rules</h4><div class="cxf-row tiers wrap">${chips('t', [['', 'Every tier'], ...CTIERS.map(t => [t.id, t.name, t.color])])}</div>
      <div class="cxf-sel"><select data-change="cxf" data-k="r" aria-label="Leg rule"><option value="">Every rule</option>${Object.entries(RULES).map(([k, v]) => `<option value="${k}"${F.r === k ? ' selected' : ''}>${v.icon} ${esc(v.lab)}</option>`).join('')}</select>
        <select data-change="cxf" data-k="s" aria-label="Sport"><option value="">Every sport</option>${Object.entries(SPORTS).map(([k, v]) => `<option value="${k}"${F.s === k ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>
        <select data-change="cxf" data-k="sort" aria-label="Sort">${[['feat', 'Featured'], ['easy', 'Easiest first'], ['hard', 'Hardest first'], ['prize', 'Biggest prize'], ['pop', 'Most played']].map(([k, v]) => `<option value="${k}"${F.sort === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div></div>`, `Show ${L.length.toLocaleString('en-US')} challenge${L.length === 1 ? '' : 's'}`)}
    <p class="cx-count"><b>${L.length.toLocaleString('en-US')}</b> of 1,000</p>
    <div class="cxgrid">${L.slice(0, CX.show).map(chalCard).join('') || '<div class="paper blank"><b>Nothing matches</b><p>Loosen a filter.</p></div>'}</div>
    ${L.length > CX.show ? `<div class="row" style="justify-content:center"><button type="button" class="btn line" data-act="cxmore">Show more (${(L.length - CX.show).toLocaleString('en-US')} left)</button></div>` : ''}
    ${B && B.leaders.length ? `<h2 class="h2">Closest to the vault</h2><div class="paper lead-l">${B.leaders.map((r, i) => `<div class="ll"><span class="n">${i + 1}</span><span class="w"><b>${esc(r.name)}</b><small>${esc(CHN(r.cid))} · ${cxLeft(r.ends - Date.now())} left</small></span><span class="bar"><i style="width:${Math.max(2, r.pct)}%"></i></span><span class="v">${dd$(r.bal)}<small>of ${dd$(r.goal)}</small></span></div>`).join('')}</div>` : ''}
    ${B && B.recent.length ? `<h2 class="h2">Just finished</h2><div class="paper lead-l fin">${B.recent.slice(0, 10).map(x => `<div class="ll"><span class="n">${x.status === 'won' ? '🏆' : '✗'}</span><span class="w"><b>${esc(x.name)}</b><small>${esc(x.cname || CHN(x.cid))}</small></span><span class="v v-${x.status}">${x.status === 'won' ? `+${dd$(x.prize || 0)} · ${cxTook(x.took)}` : x.status === 'busted' ? 'busted' : 'time ran out'}</span></div>`).join('')}</div>` : ''}
    ${B && B.xp.length ? `<h2 class="h2">The XP board</h2><div class="psheet lb xpb"><div class="ps-h"><span>#</span><span>Player</span><span>XP</span><span>Done</span></div>${B.xp.map((u, i) => `<div class="ps-r${P && P.name === u.name ? ' on' : ''}"><span>${i + 1}</span><span><b>${esc(u.name)}</b><small>${esc(u.rank)}</small></span><span class="ps-s">${u.xp.toLocaleString('en-US')}</span><span>${u.won}</span></div>`).join('')}</div>` : ''}
    ${done.length ? `<h2 class="h2">Your past runs</h2><div class="rgrid">${done.map(runCard).join('')}</div>` : ''}
    <p class="note">Desk Dollars are play money. Prizes are paid in D$ to your wallet, never in cash. A run’s buy-in comes from your wallet and its balance goes back when the run ends. Three runs at a time.</p>${footHtml()}<div id="cxSheet">${SX.i >= 0 ? stepSheet() : CX.open ? chalSheet(CX.open) : ''}</div>`;
  chalLoad(); }
/* ── leagues ── */
/* v63 · Nov 23, Chris: "to sign up for leagues there should be a signup fee (D$25 for starters)". Each league says its entry; it comes out of the wallet. */
const lgFee = g => (g && g.fee != null && Number.isFinite(+g.fee) ? Math.max(0, +g.fee) : 25);
const lgWhen = g => { const now = Date.now(); return g.status === 'open' ? `Starts in ${cxLeft(g.starts - now)}` : g.status === 'live' ? `${cxLeft(g.ends - now)} left` : g.status === 'settling' ? 'Settling the last bets' : `Final · ${monthDay(new Date(g.ends).toISOString().slice(0, 10))}`; };
const lgDates = g => `${monthDay(new Date(g.starts).toISOString().slice(0, 10))} – ${monthDay(new Date(g.ends).toISOString().slice(0, 10))}`;
const medal = i => ['🥇', '🥈', '🥉'][i] || `#${i + 1}`;
function lgCard(g) { const mine = ((AC.me && AC.me.leagues) || []).find(x => x.lid === g.lid), canJoin = !mine && (g.status === 'open' || (g.status === 'live' && g.late)) && g.n < g.max, open = LGX.open === g.lid, D = LGX.one[g.lid];
  const lit = LGX.lit && LGX.lit.lid === g.lid && Date.now() < LGX.lit.until, W = acctPass() && AC.me && AC.me.wallet, short = canJoin && !!W && W.bal < lgFee(g);
  return `<article class="lgc ${g.status}${open ? ' open' : ''}${lit ? ' lit' : ''}" data-lgc="${esc(g.lid)}"><div class="lgc-top"><span class="lgc-st">${{ open: 'Open · join now', live: '● Live', settling: 'Settling', final: 'Final' }[g.status]}</span>${g.official ? '<span class="lgc-off">Official</span>' : ''}</div>
    <h3>${esc(g.name)}</h3>${g.blurb ? `<p class="lgc-bl">${esc(g.blurb)}</p>` : ''}
    <div class="lgc-pool"><div><small>Prize pool</small><b>${dd$(g.pool)}</b></div><div class="lgc-pz">${g.prizes.slice(0, 3).map((p, i) => `<span>${medal(i)} ${dd$(p)}</span>`).join('')}${g.prizes.length > 3 ? `<span>+${g.prizes.length - 3} more</span>` : ''}</div></div>
    <div class="lgc-meta"><span><b>${lgDates(g)}</b>${esc(lgWhen(g))}</span><span><b>${lgFee(g) ? dd$(lgFee(g)) + ' entry' : 'Free entry'}</b>${dd$(g.bank)} bankroll each</span><span><b>${g.n}${g.max < 5000 ? '/' + g.max : ''}</b>players</span><span><b>${g.sports ? g.sports.map(x => LEAGUE[x] || x).join(' · ') : 'Every sport'}</b>${g.late ? 'late joins OK' : 'no late joins'}</span></div>
    ${g.top && g.top.length ? `<div class="lgc-top3">${g.top.map((t, i) => `<span>${medal(i)} <b>${esc(t.name)}</b> ${dd$(t.bal)}</span>`).join('')}</div>` : ''}
    ${mine ? `<div class="lgc-me"><span>You: <b>${dd$(mine.bal)}</b> <small>${mine.bal >= mine.start ? '+' : '−'}${dd$(Math.abs(mine.bal - mine.start))}${mine.open ? ` · ${mine.open} open` : ''}</small></span>${g.status === 'live' ? `<button type="button" class="btn foil sm" data-act="qpopen" data-lg="${esc(g.lid)}">⚡ Quick Pick</button><button type="button" class="btn line sm" data-act="lguse" data-lid="${esc(g.lid)}">Bet from this league</button>` : ''}</div>` : ''}
    <div class="row">${canJoin ? (short ? `<button type="button" class="btn foil sm" disabled>Entry ${dd$(lgFee(g))} · you have ${dd$(W.bal)}</button>` : `<button type="button" class="btn foil sm" data-act="lgjoin" data-lid="${esc(g.lid)}">${lgFee(g) ? `Join · ${dd$(lgFee(g))} from your wallet` : 'Join free'}</button>`) : ''}<button type="button" class="btn line sm" data-act="lgopen" data-lid="${esc(g.lid)}">${open ? 'Hide standings' : 'Standings'}</button><button type="button" class="btn line sm" data-act="lgshare" data-lid="${esc(g.lid)}" aria-label="Share ${esc(g.name)}">↗ ${g.status === 'final' ? 'Share' : 'Invite'}</button>${AC.me && AC.me.owner && g.status === 'open' ? `<button type="button" class="btn ghost sm" data-act="lgcancel" data-lid="${esc(g.lid)}">Cancel</button>` : ''}</div>
    ${open ? (D ? lgTable(D) : '<div class="shimmer"></div>') : ''}</article>`; }
/* v58 · Nov 23, Chris: "Can we have a share option for the leagues". The phone's share sheet (Messages, Facebook, Telegram…), or the
   text copied where there's none. The link opens this league on the public app (#lg=<id>). Desk Dollars are play money: it says so. */
function lgShareText(g) { const top = (g.top || [])[0], url = CFG.home + '#lg=' + encodeURIComponent(g.lid);
  const head = g.status === 'final' ? `${g.name} is final on TheDesk${top ? `: ${top.name} took the crown with ${dd$(top.bal)}` : ''}.` : g.status === 'live' || g.status === 'settling' ? `${g.name} is live on TheDesk${g.status === 'live' && g.late && g.n < g.max ? ', and you can still get in' : ''}.` : `Join me in ${g.name} on TheDesk.`;
  return { title: `${g.name} · TheDesk`, url, text: [head, g.blurb || '', `${dd$(g.bank)} bankroll each · ${dd$(g.pool)} prize pool · ${lgDates(g)}`, lgFee(g) ? `${dd$(lgFee(g))} to join, in Desk Dollars: play money, never cash. 21+.` : 'Free to join. Desk Dollars are play money, never cash. 21+.'].filter(Boolean).join('\n') }; }
async function lgShare(lid) { const g = ((LGX.list && LGX.list.leagues) || []).find(x => x.lid === lid); if (!g) return; const T = lgShareText(g);
  try { if (navigator.share) { await navigator.share(T); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${T.text}\n${T.url}`); toast('Invite copied: paste it anywhere'); } catch { toast('Couldn’t copy the invite'); } }
function lgTable(D) { const G = D.league, R = D.rows || [], me = acctPass() && acctPass().name, fin = G.status === 'final';
  if (!R.length) return `<p class="note">No players yet. Be the first in.</p>`;
  const pod = fin && R.length ? `<div class="podium">${[1, 0, 2].filter(i => R[i]).map(i => `<div class="pd p${i + 1}"><span>${medal(i)}</span><b>${esc(R[i].name)}</b><em>${dd$(R[i].bal)}</em>${R[i].prize ? `<small>+${dd$(R[i].prize)}</small>` : ''}<i></i></div>`).join('')}</div>` : '';
  return pod + `<div class="psheet lb lgt"><div class="ps-h"><span>#</span><span>Player</span><span>Bankroll</span><span>Record</span></div>${R.map((r, i) => { const roi = (r.bal - r.start) / r.start * 100, pz = G.prizes[i];
    return `<div class="ps-r${me === r.name ? ' on' : ''}"><span>${i < 3 ? medal(i) : i + 1}</span><span><b>${esc(r.name)}</b><small>${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%${r.open ? ` · ${r.open} open` : ''}${pz ? ` · ${fin ? 'won' : 'in line for'} ${dd$(pz)}` : ''}</small></span><span class="ps-s ${roi > 0 ? 'up' : roi < 0 ? 'dn' : ''}">${dd$(r.bal)}</span><span>${r.w}-${r.l}${r.p ? '-' + r.p : ''}</span></div>`; }).join('')}</div>`; }
function lgForm() { const now = new Date(), iso = d => new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16), s0 = new Date(now.getTime() + 864e5), e0 = new Date(now.getTime() + 8 * 864e5);
  return `<details class="paper lgnew"><summary>👑 Open a league</summary><form data-form="lgsnew"><label>Name<input name="name" required minlength="3" maxlength="40" placeholder="Thanksgiving Week Classic"></label>
    <label>One-line pitch<input name="blurb" maxlength="160" placeholder="Turkey, football and D$5,000 for the top bankroll."></label>
    <div class="row2"><label>Starts<input name="starts" type="datetime-local" required value="${iso(s0)}"></label><label>Ends<input name="ends" type="datetime-local" required value="${iso(e0)}"></label></div>
    <div class="row2"><label>Bankroll each (D$)<input name="bank" inputmode="numeric" value="1000"></label><label>Max players<input name="max" inputmode="numeric" value="500"></label></div>
    <label>Entry fee from each player’s wallet (D$)<input name="fee" inputmode="numeric" value="25"></label>
    <label>Prizes in D$, 1st to last (comma separated)<input name="prizes" required value="5000, 2500, 1000"></label>
    <fieldset class="lgsp"><legend>Sports (none checked = every sport)</legend>${Object.entries(LEAGUE).map(([k, v]) => `<label><input type="checkbox" name="sp" value="${k}"> ${esc(v)}</label>`).join('')}</fieldset>
    <label class="chk"><input type="checkbox" name="late" checked> Let people join after it starts</label><button class="btn foil" type="submit">Open it</button></form>
    <p class="note">Prizes are D$ paid automatically when the league ends and its bets settle. Only players with at least one bet are ranked. Cancel a league before it starts and every entry fee goes back.</p></details>`; }
function viewLeagues() {
  const el = $('#v-leagues'), P = acctPass(), D = LGX.list, LS2 = (D && D.leagues) || [], grp = st => LS2.filter(g => (Array.isArray(st) ? st : [st]).includes(g.status));
  const sec = (h, a, note) => a.length ? `<h2 class="h2">${h}</h2>${note ? `<p class="note">${note}</p>` : ''}<div class="lggrid">${a.map(lgCard).join('')}</div>` : '';
  const hall = grp('final').filter(g => g.top && g.top[0]);
  el.innerHTML = `${compSwitch('leagues')}<h1 class="title">Leagues</h1><p class="lede">Two kinds: <b>draft leagues</b>, you against friends with characters you draft, and the <b>desk’s leagues</b>, everyone against everyone for a D$ prize pool.</p>
    ${drSection()}<h2 class="h2 lg-h">🏆 The desk’s leagues</h2><p class="note">Each one has its own dates, its own bankroll for every player and a real D$ prize pool. The entry fee comes out of your wallet. Top bankroll at the final whistle takes the crown.</p>
    ${P ? '' : signCta('play in the desk’s leagues')}${AC.me && AC.me.lgOpen ? lgForm() : ''}
    ${!D ? '<div class="shimmer"></div>' : LS2.length ? sec('Live now', grp(['live', 'settling'])) + sec('Open for sign-ups', grp('open'), 'Join before it starts and you’re in from the first game.') + sec('Final', grp('final').slice(0, 6))
      : `<div class="lgsoon"><span>🏟</span><b>The first league opens soon</b><p>The desk is setting up the first season: its dates, a bankroll for every player and a D$ prize pool. When it opens you’ll see it here, and in the lounge.</p></div>`}
    ${hall.length ? `<h2 class="h2">Hall of champions</h2><div class="paper lead-l">${hall.slice(0, 10).map(g => `<div class="ll"><span class="n">👑</span><span class="w"><b>${esc(g.top[0].name)}</b><small>${esc(g.name)}</small></span><span class="v v-won">${g.top[0].prize ? '+' + dd$(g.top[0].prize) : dd$(g.top[0].bal)}</span></div>`).join('')}</div>` : ''}
    <p class="note">Desk Dollars are play money. Entry fees and league prizes are D$ in your wallet, never cash. ${D && !D.open ? 'The desk runs its own leagues; a draft league is yours to start and invite anyone to.' : ''}</p>${footHtml()}`;
  lgsLoad(); drLoad(); if (LGX.open && !LGX.one[LGX.open]) lgOneLoad(LGX.open);
  if (DRX.focus) { const c = $(`[data-drc="${DRX.focus}"]`, el); if (c) { DRX.focus = ''; requestAnimationFrame(() => { try { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { c.scrollIntoView(); } }); } }
  if (LGX.focus) { const lid = LGX.focus, c = $(`[data-lgc="${lid}"]`, el); if (c) { LGX.focus = ''; LGX.lit = { lid, until: Date.now() + 4000 }; c.classList.add('lit');   /* (lit through the re-renders while its standings load) */
    requestAnimationFrame(() => { try { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { c.scrollIntoView(); } });
    setTimeout(() => { LGX.lit = null; const x = $(`[data-lgc="${lid}"]`); if (x) x.classList.remove('lit'); }, 4000); } } }
/* ── v81 · DRAFT LEAGUES (Chris, Nov 26: a mirror of the machine's draft, "dumbed down so that a novice could jump right on"). You and
   1–3 others draft the desk's characters (snake order), then play from the room's bankroll. Head-to-head: one ticket a day from your
   characters' calls, up to 2 from each. Team draft: your characters' 2 best calls play themselves daily. Most D$ at the end takes the pot. ── */
const DRX = { list: null, at: 0, form: false, f: { fmt: 'pick', size: 2, days: 7, fee: 0, priv: false, legs: 'per' }, busy: false, focus: '' };
async function drLoad(force) { if (!force && DRX.list && Date.now() - DRX.at < 30e3) return; try { const r = await fetch(CFG.chat + '/acct/dr', { cache: 'no-store' }); if (r.ok) { DRX.list = await r.json(); DRX.at = Date.now(); if (S.tab === 'leagues') viewLeagues(); } } catch (e) { } }
const drMine = () => (AC.me && AC.me.drafts) || [];
const drName = (R, v) => String((R.names || {})[v] || (castOf(v) || {}).name || v).replace(/^The /, '');
const drChip = (R, v) => `<span class="drc" style="--c:${okColor((R.colors || {})[v] || (castOf(v) || {}).color || '#999')}"><i></i>${esc(drName(R, v))}</span>`;
const DR_HOW = { pick: ['Draft 3 characters', 'Each day, build one ticket from their picks: up to 2 from each of them', 'Most D$ when time’s up wins'], auto: ['Draft 4 characters', 'Every day their 2 best picks play themselves: D$2 on each and D$5 on the parlay', 'Most D$ when time’s up wins'] };
function drForm() { const f = DRX.f, opt = (k, v, t, sub) => `<button type="button" class="dro${String(f[k]) === String(v) ? ' on' : ''}" data-act="drf" data-k="${k}" data-v="${v}" aria-pressed="${String(f[k]) === String(v)}"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<div class="paper drnew"><h3>Start a draft league</h3>
    <p class="drq">1 · How do you want to play?</p><div class="drrow two">${opt('fmt', 'pick', '🎯 Head-to-head', 'You build a ticket a day from your characters’ picks')}${opt('fmt', 'auto', '🤝 Team draft', 'Your characters’ picks play themselves, like the machine’s Team Parlay Challenge')}</div>
    <p class="drq">2 · How many players?</p><div class="drrow">${[2, 3, 4].map(n => opt('size', n, n === 2 ? '2 · one on one' : n + ' players')).join('')}</div>
    <p class="drq">3 · How long?</p><div class="drrow">${[3, 7, 14].map(n => opt('days', n, n + ' days')).join('')}</div>
    <p class="drq">4 · Entry fee? <small>(the winner takes the pot)</small></p><div class="drrow">${[0, 25, 50, 100].map(n => opt('fee', n, n ? dd$(n) : 'Free')).join('')}</div>
    ${f.fmt === 'pick' ? `<p class="drq">Ticket size</p><div class="drrow two">${opt('legs', 'per', 'Up to 2 from each character', '2 to 6 picks a ticket')}${opt('legs', 'two', 'Exactly 2 picks', 'a 2-leg parlay a day')}</div>` : ''}
    <label class="chk drpriv"><input type="checkbox" data-act="drpriv"${f.priv ? ' checked' : ''}> Private: friends join with a code</label>
    <label class="drnm">Name it (optional)<input id="drName" maxlength="32" placeholder="Turkey Bowl"></label>
    <div class="row"><button type="button" class="btn foil" data-act="drcreate"${DRX.busy ? ' disabled' : ''}>${DRX.busy ? 'Starting…' : `Start it${f.fee ? ' · ' + dd$(f.fee) + ' from your wallet' : ''}`}</button><button type="button" class="btn ghost sm" data-act="drform">Cancel</button></div>
    <ol class="drhow">${DR_HOW[f.fmt].map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`; }
function drCard(R) { const me = R.rows.find(x => x.me) || {}, st = R.status, left = R.ends ? cxLeft(R.ends - Date.now()) : '', lit = DRX.focus === R.did;
  const head = `<div class="drh"><span class="drfmt">${R.fmt === 'auto' ? '🤝 Team draft' : '🎯 Head-to-head'}</span><span class="drst ${st}">${{ open: 'Waiting for players', draft: R.myTurn ? '● Your pick' : 'Drafting', live: '● Live', settling: 'Settling', final: 'Final', cancelled: 'Called off' }[st] || st}</span></div><h3>${esc(R.name)}</h3>
    <p class="drm">${R.size === 2 ? 'One on one' : R.size + ' players'} · ${R.days} days · ${R.fee ? dd$(R.fee) + ' entry · ' + dd$(R.pot) + ' pot' : 'free'}${st === 'live' ? ' · ' + left + ' left' : ''}</p>`;
  let body = '';
  if (st === 'open') body = `<div class="drwait"><b>${R.players.length} of ${R.size} in</b><span>${R.players.map(p => esc(p.name)).join(' · ')}</span></div>${R.code ? `<p class="drcode">Invite code <b>${esc(R.code)}</b></p>` : ''}
      <div class="row"><button type="button" class="btn foil sm" data-act="drshare" data-id="${esc(R.did)}">📣 Invite someone</button><button type="button" class="btn ghost sm" data-act="drleave" data-id="${esc(R.did)}">${R.players[0] && R.players[0].me ? 'Call it off' : 'Leave'}</button></div><p class="note">The draft starts the moment the room is full. Everyone gets the room’s own bankroll: your wallet is only touched by the entry fee.</p>`;
  else if (st === 'draft') { const taken = new Set(R.picks.map(x => x.v)), avail = (R.pool || []).filter(x => !taken.has(x.v)), mine = R.players.find(p => p.me) || {};
    const byWho = {}; R.picks.forEach(x => { (byWho[x.who] = byWho[x.who] || []).push(x.v); });
    body = `<div class="drboard">${R.players.map(p => `<div class="drteam${p.me ? ' me' : ''}"><b>${p.me ? 'You' : esc(p.name)}</b>${(byWho[p.name] || []).map(v => drChip(R, v)).join('') || '<small>no picks yet</small>'}</div>`).join('')}</div>
      <p class="drturn">${R.myTurn ? `<b>Your pick</b> (${R.picks.length + 1} of ${R.order.length}). Tap a character: the best recent form is first.` : `Pick ${R.picks.length + 1} of ${R.order.length}: waiting on <b>${esc(R.turn)}</b>${R.turnAt ? ` · made for them in ${esc(cxLeft(R.turnAt - Date.now()))} if they don’t` : ''}.`}</p>
      ${R.myTurn ? `<div class="drpool">${avail.map(x => `<button type="button" class="drp" data-act="drpick" data-id="${esc(R.did)}" data-v="${esc(x.v)}" style="--c:${okColor(x.color)}"><i></i><b>${esc(String(x.name).replace(/^The /, ''))}</b><small>${x.n ? `${x.w}–${x.n - x.w} last 4 weeks` : 'new'}</small></button>`).join('')}</div>` : `<div class="drpool dim">${avail.slice(0, 8).map(x => `<span class="drp"><i style="background:${okColor(x.color)}"></i><b>${esc(String(x.name).replace(/^The /, ''))}</b><small>${x.n ? `${x.w}–${x.n - x.w}` : ''}</small></span>`).join('')}</div>`}
      <label class="chk drauto"><input type="checkbox" data-act="drauto" data-id="${esc(R.did)}"${mine.auto ? ' checked' : ''}> Auto-draft for me (the best form left, the moment it’s my turn)</label>`; }
  else { const rows = st === 'final' && R.results ? R.results : R.rows;
    body = `<div class="drstand">${rows.map((x, i) => `<div class="drrowp${x.me || (st === 'final' && acctPass() && x.name === acctPass().name) ? ' me' : ''}"><span class="drn">${st === 'final' ? medal((x.place || i + 1) - 1) : i + 1}</span><span class="drw"><b>${x.me ? 'You' : esc(x.name)}</b><span class="drros">${(x.roster || []).map(v => drChip(R, v)).join('')}</span></span><span class="drb"><b>${dd$(x.bal)}</b><small>${x.w || 0}–${x.l || 0}${x.p ? '–' + x.p : ''}${x.open ? ` · ${x.open} open` : ''}${x.prize ? ` · won ${dd$(x.prize)}` : ''}</small></span></div>`).join('')}</div>`;
    if (st === 'live' && R.fmt === 'pick') body += me.played ? `<p class="drtoday">✓ Today’s ticket is in. It’s live on <button type="button" class="link" data-go="tix">My tickets</button>; the next one opens tomorrow.</p>` : `<button type="button" class="qpdoor sm" data-act="qpopen" data-dr="${esc(R.did)}"><i aria-hidden="true">⚡</i><span><b>Build today’s ticket</b><small>${R.legs === 'two' ? 'Pick 2 of your characters’ picks' : 'Up to 2 picks from each of your characters'}, stake it from your ${dd$(me.bal)}</small></span><span class="qd-go">Go →</span></button>`;
    if (st === 'live' && R.fmt === 'auto') { const T = ((AC.me && AC.me.bets) || []).filter(b => b.dr === R.did && b.auto === 'parlay').slice(0, 1)[0];
      body += T ? `<p class="drtoday">Today’s team ticket: <b>${T.legs.length} legs · ${esc(decAm(T.dec))}</b> plus ${T.legs.length} singles. Live on <button type="button" class="link" data-go="tix">My tickets</button>.</p>` : `<p class="drtoday">Your characters’ picks go on by themselves once the desk’s board is out each morning.</p>`; } }
  return `<article class="drcard ${st}${lit ? ' lit' : ''}" data-drc="${esc(R.did)}">${head}${body}</article>`; }
function drOpenList() { const L = ((DRX.list && DRX.list.rooms) || []).filter(x => x.status === 'open' && !drMine().some(m => m.did === x.did)); if (!L.length) return '';
  return `<h3 class="h3">Open rooms to join</h3><div class="drlist">${L.slice(0, 8).map(x => `<div class="drli"><span><b>${esc(x.name)}</b><small>${x.fmt === 'auto' ? '🤝 Team draft' : '🎯 Head-to-head'} · ${x.n}/${x.size} · ${x.days} days · ${x.fee ? dd$(x.fee) + ' entry' : 'free'}</small></span><button type="button" class="btn foil sm" data-act="drjoin" data-id="${esc(x.did)}">Join${x.fee ? ' · ' + dd$(x.fee) : ''}</button></div>`).join('')}</div>`; }
function drSection() { const P = acctPass(), M = drMine(), live = M.filter(R => R.status !== 'final' && R.status !== 'cancelled'), done = M.filter(R => R.status === 'final').slice(0, 3);
  return `<section class="drsec"><h2 class="h2">🧩 Draft leagues</h2><p class="note">You against friends (or anyone): take turns drafting the desk’s characters, then ride their picks. Most D$ wins.</p>
    ${P ? (DRX.form ? drForm() : `<div class="row"><button type="button" class="btn foil" data-act="drform">＋ Start a draft league</button><form class="drcodef" data-form="drcode"><input name="code" maxlength="8" placeholder="Have a code?" aria-label="Invite code" autocapitalize="characters"><button class="btn line sm" type="submit">Join</button></form></div>`) : signCta('start a draft league')}
    ${live.length ? `<div class="drgrid">${live.map(drCard).join('')}</div>` : ''}${drOpenList()}${done.length ? `<h3 class="h3">Your finished draft leagues</h3><div class="drgrid">${done.map(drCard).join('')}</div>` : ''}</section>`; }
/* the draft room as a Quick Pick: only your own characters' calls, up to 2 from each */
function drQpCtx(did) { const R = drMine().find(x => x.did === did); if (!R || R.status !== 'live') return null; const me = R.rows.find(x => x.me); if (!me) return null; const two = R.legs === 'two';
  return { kind: 'dr', key: 'dr:' + did, R, name: R.name, color: '#E9C25A', bal: me.bal, rule: 'any', sport: 'any', roster: me.roster || [], two, k0: 2, kMin: 2, kMax: two ? 2 : (me.roster || []).length * 2, stake: Math.max(1, Math.min(me.bal, Math.round(me.bal * 0.05))), body: { dr: did }, from: R.name,
    sub: `Your characters: ${(me.roster || []).map(v => drName(R, v)).join(' · ')}.`, left: R.ends ? cxLeft(R.ends - Date.now()) + ' left' : '', note: two ? 'Pick exactly 2 of your characters’ picks below — or ⚡ Auto-pick takes the best 2.' : 'Tap up to 2 picks from each of your characters below (2 picks at least) — or ⚡ Auto-pick takes each one’s best 2.' }; }
/* every call your characters made on games still to play, as Slate legs (one leg can belong to more than one of your characters) */
function drCalls(X) { const B = boardOf(), now = Date.now(), by = {}; if (!B || !S.slate) return by; X.roster.forEach(v => { by[v] = []; });
  for (const b of B.games || []) { const g = qpSlateGame(b); if (!g || !(g.t > now + 5 * 60e3) || g.t > now + 40 * 36e5) continue;
    for (const m of ['ml', 'spread', 'total']) for (const cl of (b.calls || {})[m] || []) { if (!X.roster.includes(cl.v)) continue; const l = qpLegOf(g, m, cl.pick); if (!l) continue; if (by[cl.v].some(x => qpLegId(x) === qpLegId(l))) continue; by[cl.v].push({ ...l, v: cl.v, p: cl.p || 0 }); } }
  X.roster.forEach(v => by[v].sort((a, b) => b.p - a.p || a.t - b.t)); return by; }
const drPicked = () => QP.own.filter(o => o.v);
function drBad(X, legs) { if (!legs.length) return X.two ? 'Pick 2 picks to make the ticket.' : 'Pick at least 2 to make the ticket.'; const n = {}; legs.forEach(l => { n[l.v] = (n[l.v] || 0) + 1; });
  if (Object.values(n).some(x => x > 2)) return 'Up to 2 picks from each character.'; if (X.two && legs.length !== 2) return 'This room plays exactly 2 picks.'; if (legs.length < 2) return 'Pick at least 2 to make the ticket.'; return ''; }
function drAutoFill(X) { const by = drCalls(X), out = [], games = new Set(); const take = (l) => { if (games.has(l.k)) return false; games.add(l.k); out.push({ k: l.k, mk: l.mk, side: l.side, v: l.v }); return true; };
  if (X.two) { const all = Object.values(by).flat().sort((a, b) => b.p - a.p); for (const l of all) { if (out.length >= 2) break; take(l); } }
  else X.roster.forEach(v => { let n = 0; for (const l of by[v] || []) { if (n >= 2) break; if (take(l)) n++; } });
  QP.own = out; }
function drQpBody(X, legs) { const by = drCalls(X), on = l => QP.own.some(o => o.k === l.k && o.mk === l.mk && o.side === l.side && o.v === l.v), cnt = v => QP.own.filter(o => o.v === v).length;
  if (!S.slate || !boardOf()) return '<div class="qp-empty">Loading the board…</div>';
  return `<div class="drq-act"><button type="button" class="btn line sm" data-act="drqauto">⚡ Auto-pick the best</button>${QP.own.length ? '<button type="button" class="btn ghost sm" data-act="qpownclear">Clear</button>' : ''}</div>
    ${X.roster.map(v => { const L = by[v] || []; return `<div class="drq-c" style="--c:${okColor((X.R.colors || {})[v] || (castOf(v) || {}).color || '#999')}"><div class="drq-h"><b><i></i>${esc(drName(X.R, v))}</b><small>${cnt(v)} of 2 picked</small></div>
      ${L.length ? `<div class="drq-ls">${L.slice(0, 8).map(l => `<button type="button" class="qpo-l${on(l) ? ' on' : ''}" data-act="drqpick" data-k="${esc(l.k)}" data-mk="${l.mk}" data-side="${l.side}" data-v="${esc(v)}" aria-pressed="${on(l)}"><span>${esc(readPick({ sp: l.sp, game: l.game, pick: l.pick }).big || l.pick)}</span><b>${esc(odds(l.price))}</b><small class="qpo-n">${esc([LEAGUE[l.sp], whenLabel(new Date(l.t).toISOString())].filter(Boolean).join(' · '))}${l.p ? ' · ' + pct(l.p) + '%' : ''}</small></button>`).join('')}</div>` : '<p class="note">No calls on games still to play.</p>'}</div>`; }).join('')}`; }
/* v81 · "dumbed down so that a novice could jump right on and feel comfortable… last thing I want is people saying it's too confusing":
   each busy page opens with three plain steps; one tap folds them away for good on this phone */
const howSeen = k => { try { return localStorage.getItem('tdp.how.' + k) === '1'; } catch (e) { return false; } };
const howTo = (k, title, steps) => { INFO['how-' + k] = { title, html: `<ol class="how-ol">${steps.map(x => `<li>${x}</li>`).join('')}</ol>` };
  return howSeen(k) ? `<button type="button" class="howre" data-act="info" data-k="how-${k}">❓ ${esc(title)}</button>`
    : `<div class="howto mini"><button type="button" class="howto-open" data-act="info" data-k="how-${k}" aria-haspopup="dialog"><i aria-hidden="true">📖</i><b>${esc(title)}</b><span>${steps.length} quick tips</span></button><button type="button" class="howx" data-act="howx" data-k="${k}" aria-label="Got it, hide this">✕</button></div>`; };
/* v88 · the calm pass: one quick row per room, the rest in a Filters sheet, a dock of four plus Rooms (HISTORY.md) */
const ROOMS = { open: false, edit: false, q: '' };
const FS_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.4"/><circle cx="9.5" cy="17" r="2.4"/></svg>';
const fsBtn = (k, n) => `<button type="button" class="fs-btn${n ? ' on' : ''}" data-act="fsopen" data-k="${k}" aria-haspopup="dialog" aria-expanded="${S.fs === k}">${FS_IC}<span>Filters</span>${n ? `<b class="fs-n">${n}</b>` : ''}</button>`;
const fsPill = (act, k, lab) => `<button type="button" class="fs-pill" data-act="${act}" data-k="${esc(k)}" aria-label="Turn off ${esc(String(lab).replace(/<[^>]+>/g, ''))}">${lab}<i aria-hidden="true">✕</i></button>`;
const fsBar = (k, pills, right = '') => `<div class="fs-bar" data-fsbar="${k}">${fsBtn(k, pills.length)}${pills.length ? `<div class="fs-pills" role="group" aria-label="Filters that are on">${pills.join('')}</div>` : '<span class="fs-none">Showing everything</span>'}${right}</div>`;
/* the sheet sits inside its room (so the room's own buttons work in it as they always have); it shows while S.fs names that room */
function fsSheet(k, title, body, done) {
  const on = S.fs === k;
  return `<div class="fs-wrap${on ? ' open' : ''}" data-fs="${k}"${on ? '' : ' hidden'}><div class="sheet-bg" data-act="fsclose"></div>
    <section class="csheet fsheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="fs-h"><h2>${esc(title)}</h2><button type="button" class="fs-x" data-act="fsclose" aria-label="Close">✕</button></div>
    <div class="fs-body">${body}</div><div class="fs-f"><button type="button" class="btn foil fs-done" data-act="fsclose">${done}</button></div></section></div>`;
}
/* a room redraws on every tap in its sheet: the new sheet keeps the old one's scroll and focus, and doesn't slide in again */
let FS_WAS = false, FS_Y = 0, FS_FOCUS = '';
document.addEventListener('scroll', e => { const t = e.target; if (t && t.classList && t.classList.contains('fsheet')) FS_Y = t.scrollTop; }, true);
function fsSettle() { const n = document.querySelector('.fs-wrap.open .fsheet');
  if (n && !n.dataset.seen) { n.dataset.seen = '1';
    if (FS_WAS) { n.classList.add('still'); n.scrollTop = FS_Y; const f = FS_FOCUS && n.querySelector(FS_FOCUS); if (f) try { f.focus({ preventScroll: true }); } catch (e) { } }
    else { FS_Y = 0; const f = n.querySelector('.fs-x'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { } } }
  FS_WAS = !!n; document.body.classList.toggle('fs-on', !!n || !!(($('#infoLayer') || {}).innerHTML || '').trim() || ROOMS.open); }
new MutationObserver(fsSettle).observe(document.getElementById('main'), { childList: true, subtree: true });
const fsKey = el => { const D = (el && el.dataset) || {}; const ks = ['act', 'change', 'k', 'v'].filter(k => D[k] != null); return ks.length ? ks.map(k => `[data-${k}="${CSS.escape(String(D[k]))}"]`).join('') : ''; };
let FS_RET = null;
function fsOpen(k, from) { FS_RET = from || null; S.fs = k; FS_WAS = false; VIEWS[S.tab](); }
function fsClose() { const k = S.fs; if (!k) return; S.fs = ''; FS_WAS = false; VIEWS[S.tab](); const b = document.querySelector(`[data-act="fsopen"][data-k="${k}"]`) || FS_RET; try { b && b.isConnected && b.focus({ preventScroll: true }); } catch (e) { } }
/* the Slate's pills: each filter that's on, tap to turn just that one off */
function bfPills(F) { const L = (A, v) => ((A.find(([k]) => String(k) === String(v)) || [])[1]) || esc(String(v)), P = [];
  if (F.win !== BF0.win) P.push(fsPill('bfx', 'win', L(WINS, F.win)));
  if (F.tier !== 'all') P.push(fsPill('bfx', 'tier', L(TIERS, F.tier)));
  if (F.bt !== 'all') P.push(fsPill('bfx', 'bt', L(BTS, F.bt)));
  if (F.ch !== 'all') P.push(fsPill('bfx', 'ch', esc((castOf(F.ch) || {}).name || F.ch)));
  if (F.cf === TOP_CF) P.push(fsPill('bfx', 'cf', '🎯 Top 10% sure')); else if (+F.cf) P.push(fsPill('bfx', 'cf', `${+F.cf}%+ sure`));
  if (F.say === 'top') P.push(fsPill('bfx', 'say', F.lane ? `👑 ${esc(F.lane)}` : '👑 #1s only'));
  if (F.up === 'win') P.push(fsPill('bfx', 'up', '💰 Winning &amp; up'));
  if (F.fav === 'on') P.push(fsPill('bfx', 'fav', '⭐ My favs'));
  if (F.fc !== 'all') P.push(fsPill('bfx', 'fc', L(FCF, F.fc)));
  return P; }
/* ⓘ: what a room's explainer says, in a sheet, so the room itself stays the picks */
const INFO = {}; let INFO_RET = null;
function infoOpen(k, from) { const o = INFO[k]; if (!o) return; let n = $('#infoLayer'); if (!n) { n = document.createElement('div'); n.id = 'infoLayer'; document.body.appendChild(n); }
  INFO_RET = from || document.activeElement;
  n.innerHTML = `<div class="sheet-bg" data-act="infoclose"></div><section class="csheet infosheet" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><button type="button" class="cs-x" data-act="infoclose" aria-label="Close">✕</button><h2>${esc(o.title)}</h2><div class="info-b">${o.html}</div><button type="button" class="btn line info-ok" data-act="infoclose">Got it</button></section>`;
  fsSettle(); const x = n.querySelector('.cs-x'); try { x && x.focus({ preventScroll: true }); } catch (e) { } }
function infoClose() { const n = $('#infoLayer'); if (n) n.innerHTML = ''; fsSettle(); try { INFO_RET && INFO_RET.isConnected && INFO_RET.focus({ preventScroll: true }); } catch (e) { } }

/* ── the dock: four rooms you choose + Rooms (everything else, a Jump search and the dock editor, rooms.js, loaded on first tap). All eight tab buttons stay in the page. ── */
const DOCK0 = ['today', 'slate', 'props', 'cast'], DOCK_OK = ['today', 'slate', 'props', 'longshots', 'challenges', 'cast', 'chat', 'receipts'];
S.dock = (() => { const d = store.get('dock'); return Array.isArray(d) && d.length >= 1 && d.length <= 4 && d.every(k => DOCK_OK.includes(k)) && new Set(d).size === d.length ? d : DOCK0.slice(); })();
function dockPaint() { const bar = $('.tabs'); if (!bar) return; const pinned = S.dock;
  for (const b of bar.querySelectorAll('[data-go]')) { const i = pinned.indexOf(b.dataset.go); b.classList.toggle('unpin', i < 0); b.style.order = i < 0 ? 99 : i; }
  const r = bar.querySelector('.rooms-btn'); if (r) { const here = !pinned.some(k => k === S.tab || (k === 'challenges' && S.tab === 'leagues')); r.classList.toggle('here', here); r.setAttribute('aria-expanded', String(ROOMS.open));
    const hot = [...bar.querySelectorAll('.unpin.live')].length; r.classList.toggle('live', hot > 0); }
  const pill = bar.querySelector('.dock-pill'), cur = bar.querySelector('[data-go][aria-current="page"]:not(.unpin)') || bar.querySelector('.rooms-btn.here');
  if (pill) { if (!cur || !bar.offsetParent) { pill.style.opacity = '0'; return; } const B = bar.getBoundingClientRect(), C = cur.getBoundingClientRect();
    pill.style.opacity = '1'; pill.style.width = C.width + 'px'; pill.style.transform = `translateX(${(C.left - B.left).toFixed(1)}px)`; requestAnimationFrame(() => pill.classList.add('ready')); } }
addEventListener('resize', () => dockPaint());
let RM = null; const roomsLoad = () => RM || (RM = import('./rooms.js?v=7').then(m => { m.init(RMAPI); return m; }, e => { RM = null; throw e; }));
const RMAPI = { S, ROOMS, store, esc, toast, $, acctPass: () => acctPass(), cTitle: c => cTitle(c), deskDay, teamName: (sp, ab) => teamName(sp, ab), LEAGUE, fin, clock, dockPaint: () => dockPaint(), settle: () => fsSettle() };
function roomsOpen(f) { roomsLoad().then(m => m.open(f), () => toast('Rooms need a connection: try again in a moment')); }
function roomsClose() { if (!ROOMS.open) return; ROOMS.open = false; ROOMS.edit = false; const n = $('#roomsLayer'); if (n) n.innerHTML = ''; dockPaint(); fsSettle(); try { const r = $('.tabs .rooms-btn'); r && r.offsetParent && r.focus({ preventScroll: true }); } catch (e) { } }
/* keys: Esc closes the top sheet; ⌘K / Ctrl+K or "/" opens Jump; Tab stays inside an open sheet */
document.addEventListener('keydown', e => {
  const sheet = () => document.querySelector('#infoLayer .csheet') || document.querySelector('#roomsLayer .csheet') || document.querySelector('.fs-wrap.open .fsheet');
  if (e.key === 'Escape') { if ((($('#infoLayer') || {}).innerHTML || '').trim()) infoClose(); else if (ROOMS.open) roomsClose(); else if (S.fs) fsClose(); else return; e.preventDefault(); return; }
  if (e.key === 'Tab') { const s = sheet(); if (!s) return; const F = [...s.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null); if (!F.length) return;
    const i = F.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); F[F.length - 1].focus(); } else if (!e.shiftKey && (i < 0 || i === F.length - 1)) { e.preventDefault(); F[0].focus(); } return; }
  if (((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable)) { e.preventDefault(); if (!ROOMS.open) roomsOpen(true); else { const q = $('#jumpQ'); q && q.focus(); } } });
/* a folded ticket remembers it's open through the live repaints */
const FOLD = new Set(); document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.dataset || !d.dataset.fold) return; if (d.open) FOLD.add(d.dataset.fold); else FOLD.delete(d.dataset.fold); }, true);
const legStrip = L => `<span class="fl-strip" aria-hidden="true">${L.map(l => `<i class="${l.st === 'open' && l.game && (liveOf(l) || {}).state === 'in' ? 'live' : (FST[l.st] || FST.open)[1]}"></i>`).join('')}</span>`;
/* the effects layer (sound, haptics, foil, the alerts and widget sheets) loads on its own once the page is up: if it can't, the app is the same app */
let FX = null; const fxLoad = () => FX || (FX = import('./fx.js?v=4').then(m => { try { m.boot && m.boot(FXAPI); } catch (e) { } return m; }, e => { FX = null; throw e; }));
const FXAPI = { S, store, toast, go: (t) => go(t, true), esc, deskDay, LEAGUE, teamName, clock, roomsClose, feed: () => S.feed, slate: () => S.slate, acct: () => acctPass(), cfg: () => CFG };
const confirmQuit = (b, msg) => { if (b.dataset.sure === '1') return true; b.dataset.sure = '1'; b.textContent = msg || 'Tap again to quit'; return false; };
/* ── The owner's dashboard (v3.1.1, Chris, Nov 15: "an admin dashboard … stats on users and names and balances … a subscriber
   inbox … how can I moderate without a moderate dashboard"). Owner only: the server refuses everyone else. */
const AD = { tab: store.get('adtab') || 'overview', st: null, at: 0, sel: '', user: null, inbox: null, thread: null, chat: null, q: '', sort: 'seen', busy: false };
const ago = t => { if (!t) return 'never'; const s = (Date.now() - t) / 1000; return s < 90 ? 'just now' : s < 3600 ? Math.round(s / 60) + 'm ago' : s < 86400 ? Math.round(s / 3600) + 'h ago' : Math.round(s / 86400) + 'd ago'; };
async function adApi(act, extra) { const P = acctPass(); return acctApi('/acct/admin', { token: P && P.token, act, ...(extra || {}) }); }
async function adLoad(force) { if (AD.busy || (!force && AD.st && Date.now() - AD.at < 20e3)) return; AD.busy = true; try { AD.st = await adApi('stats'); AD.at = Date.now(); } catch (e) { AD.err = e.message; } AD.busy = false; if (S.tab === 'admin') viewAdmin(); }
const adTile = (v, l, sub, cls) => `<div class="adt ${cls || ''}"><b>${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
function adOverview(St) { const K = St.k, D = St.days, mx = Math.max(1, ...D.map(x => Math.max(x.n, x.act)));
  const top = St.users.filter(u => !u.owner).slice().sort((a, b) => b.bal - a.bal).slice(0, 5);
  return `<div class="adgrid">${adTile(K.members.toLocaleString('en-US'), 'Members', `+${K.new1} today · +${K.new7} this week`, 'gold')}${adTile(K.act1, 'Active today', `${K.act7} this week`)}
    ${adTile(K.paid == null ? '—' : K.paid, 'Paid subscribers', K.checkout ? `${K.whop} through Whop` : 'Whop isn’t connected yet', K.paid ? '' : 'dim')}${adTile(`<span class="${K.unread ? 'hot' : ''}">${K.unread}</span>`, 'Unread messages', `${K.threads} threads`, K.unread ? 'alert' : '')}
    ${adTile(dd$(K.dd), 'D$ in wallets', `${dd$(K.prizes)} paid in prizes`)}${adTile(dd$(K.bought), 'D$ bought / added', 'store off')}
    ${adTile(K.open, 'Open bets', `${K.settled} settled · ${dd$(K.staked)} staked`)}${adTile(K.runs, 'Challenge runs live', `${K.runsWon} finished`)}
    ${adTile(K.lgLive, 'Leagues live', `${K.lgAll} total`)}${adTile(K.chatDay == null ? '—' : K.chatDay, 'Chat messages today', K.chatTotal == null ? 'chat unreachable' : `${K.chatTotal} kept · ${K.bans} banned`)}
    ${adTile(K.sus, 'Suspended', '', K.sus ? 'alert' : 'dim')}</div><div id="adNum"></div>
    <h3 class="adh">Last 14 days</h3><div class="adchart">${D.map(x => `<div title="${x.d}: ${x.n} sign-ups, ${x.act} active"><span class="a" style="height:${(x.act / mx) * 100}%"></span><span class="n" style="height:${(x.n / mx) * 100}%"></span><em>${x.d.slice(8)}</em></div>`).join('')}</div>
    <p class="adkey"><i class="n"></i>Sign-ups <i class="a"></i>Active (last seen that day)</p>
    ${K.bySrc ? `<h3 class="adh">Where members came from</h3><div class="adlist">${Object.entries(K.bySrc).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<p><b>${esc(SRC_LAB[t] || t)}</b><span>${n}${(K.src7 || {})[t] ? ` · +${K.src7[t]} this week` : ''}</span></p>`).join('') || '<p class="note">No members yet.</p>'}</div><p class="note">Tag every link you post with ?src= (x, ig, fb, th, tt, yt, rd). The first tagged link a visitor taps is kept and counted when they sign up.</p>` : ''}
    <h3 class="adh">Biggest bankrolls</h3><div class="adlist">${top.map((u, i) => `<button type="button" data-act="aduser" data-name="${esc(u.name)}"><span>${i + 1}</span><b>${esc(u.name)}</b><em>${dd$(u.bal)}</em></button>`).join('') || '<p class="note">No members yet.</p>'}</div>`; }
function adMembers(St) { const q = AD.q.toLowerCase(); let U = St.users.filter(u => !q || u.name.toLowerCase().includes(q));
  const key = { seen: u => -u.seen, new: u => -u.at, bal: u => -u.bal, xp: u => -u.xp, name: u => u.name.toLowerCase() }[AD.sort]; U = U.slice().sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  return `<div class="adbar"><input type="search" placeholder="Search members" value="${esc(AD.q)}" data-input="adq" aria-label="Search members"><select data-change="adsort" aria-label="Sort">${[['seen', 'Last seen'], ['new', 'Newest'], ['bal', 'Balance'], ['xp', 'XP'], ['name', 'Name']].map(([k, v]) => `<option value="${k}"${AD.sort === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    <p class="note">${U.length} of ${St.users.length}</p><div class="adtable"><div class="adtr h"><span>Member</span><span>Balance</span><span>Record</span><span>Seen</span></div>
    ${U.map(u => `<button type="button" class="adtr${u.sus ? ' sus' : ''}${AD.sel === u.name ? ' on' : ''}" data-act="aduser" data-name="${esc(u.name)}"><span><b>${esc(u.name)}</b>${u.owner ? ' <em class="own">owner</em>' : ''}${u.sus ? ' <em class="sus">suspended</em>' : ''}<small>${esc(u.rank)} · ${u.xp} XP · joined ${ago(u.at)}${u.src ? ' · from ' + esc(SRC_LAB[u.src] || u.src) : ''}${u.cap ? ' · ✔ capper' : ''}${u.note ? ' · 📝' : ''}</small></span>
      <span>${dd$(u.bal)}${u.prize ? `<small>+${dd$(u.prize)} prizes</small>` : ''}${u.bought ? `<small class="b">+${dd$(u.bought)} added</small>` : ''}</span><span>${u.w}-${u.l}<small>${u.runs ? u.runs + ' runs · ' : ''}${u.lgs ? u.lgs + ' lgs' : ''}</small></span><span>${ago(u.seen)}<small>${u.visits} visits</small></span></button>`).join('')}</div>`; }
function adUserPanel() { const D = AD.user; if (!AD.sel) return ''; if (!D) return '<div class="adpanel"><div class="shimmer"></div></div>'; const u = D.user, w = u.wallet;
  return `<div class="sheet-bg" data-act="adclose"></div><section class="adpanel" role="dialog" aria-label="${esc(u.name)}"><button type="button" class="cs-x" data-act="adclose" aria-label="Close">✕</button>
    <h2>${esc(u.name)} ${u.sus ? '<em class="sus">suspended</em>' : ''}</h2><p class="note">Joined ${new Date(u.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · last seen ${ago(u.seen)} · ${u.visits} visits · ${u.sessions} signed-in device${u.sessions === 1 ? '' : 's'}${u.src ? ' · came from ' + esc(SRC_LAB[u.src] || u.src) : ''}${u.pub || u.cap ? ' · record public' : ''}</p>
    <div class="adgrid sm">${adTile(dd$(w.bal), 'Balance')}${adTile(recTxt(u.rec || w), 'Record')}${adTile(u.xp, u.rank.name + ' · XP')}${adTile(dd$(w.prize || 0), 'Prizes')}${adTile(dd$(w.bought || 0), 'Added')}${adTile(dd$(w.staked || 0), 'Staked')}</div>
    <h3 class="adh">Actions</h3>
    <form class="adact" data-form="admoney"><input name="amt" inputmode="decimal" placeholder="D$ amount" required><select name="kind"><option value="prize">Give as a prize (earned)</option><option value="bought">Add (counts as bought)</option><option value="take">Take away</option></select><button class="btn sm" type="submit">Apply</button></form>
    <form class="adact" data-form="adxp"><input name="amt" inputmode="numeric" placeholder="XP (use − to remove)" required><button class="btn sm" type="submit">Give XP</button></form>
    <form class="adact" data-form="adnote"><input name="note" maxlength="300" placeholder="Private note (only you see it)" value="${esc(u.note)}"><button class="btn ghost sm" type="submit">Save note</button></form>
    <div class="row">${u.owner ? '' : u.sus ? `<button type="button" class="btn sm" data-act="adsus" data-v="0">Unsuspend</button>` : `<button type="button" class="btn ghost sm warn" data-act="adsus" data-v="1">Suspend</button>`}<button type="button" class="btn ghost sm" data-act="adsignout">Sign out everywhere</button><button type="button" class="btn ghost sm" data-act="admsg">Message</button>${u.owner ? '' : `<button type="button" class="btn ghost sm" data-act="advip" data-v="${u.vip > Date.now() ? 0 : 31}">${u.vip > Date.now() ? 'End membership (' + esc(shortDay(deskDay(u.vip))) + ')' : '★ Member for 31 days'}</button>`}${u.owner ? '' : `<button type="button" class="btn ghost sm" data-act="adcap" data-v="${u.cap ? '0' : '1'}">${u.cap ? 'Remove verified capper' : '✔ Verify capper'}</button>`}${u.owner ? '' : '<button type="button" class="btn ghost sm warn" data-act="addel">Delete account</button>'}</div>${(u.whops && u.whops.length ? u.whops : u.whop ? [u.whop] : []).map(w => `<p class="note">Whop${w.label ? ' ' + esc(w.label) : ''}: ${esc(w.st)}${w.until ? ' · paid through ' + esc(shortDay(deskDay(w.until))) : ''}${w.cancel ? ' · set to cancel' : ''} · key ending ${esc(w.k4 || '')} <button type="button" class="link" data-act="adwhopfree" data-id="${esc(w.id || '')}">Free it from this account</button></p>`).join('')}
    ${D.runs.length ? `<h3 class="adh">Challenge runs</h3><div class="adlist">${D.runs.slice(0, 8).map(r => `<p><b>${esc(CHN(r.cid))}</b><span>${r.status} · ${dd$(r.bal)} of ${dd$(r.goal)}</span></p>`).join('')}</div>` : ''}
    ${D.leagues.length ? `<h3 class="adh">Leagues</h3><div class="adlist">${D.leagues.map(g => `<p><b>${esc(g.name)}</b><span>${g.status} · ${dd$(g.bal)} · ${g.w}-${g.l}</span></p>`).join('')}</div>` : ''}
    ${D.bets.length ? `<h3 class="adh">Recent bets</h3><div class="adlist">${D.bets.slice(0, 12).map(x => `<p><b>${dd$(x.stake)} · ${x.legs.map(l => esc(l.pick)).join(' + ')}</b><span>${x.status}${x.run ? ' · challenge' : x.lg ? ' · league' : ''}</span></p>`).join('')}</div>` : ''}
    ${u.xplog.length ? `<h3 class="adh">XP and prize log</h3><div class="adlist">${u.xplog.slice(0, 10).map(x => `<p><b>${esc(x.why)}</b><span>${x.xp ? (x.xp > 0 ? '+' : '') + x.xp + ' XP ' : ''}${x.dd ? (x.dd > 0 ? '+' : '') + dd$(x.dd) : ''}</span></p>`).join('')}</div>` : ''}</section>`; }
const adMsgs = (M, mine) => `<div class="admsgs">${M.map(m => `<div class="adm ${m.from === 'desk' ? 'desk' : 'them'}"><p>${esc(m.text)}</p><small>${mine ? (m.from === 'desk' ? (m.all ? 'The desk · to everyone' : 'The desk') : 'You') : m.from === 'desk' ? (m.all ? 'You · to everyone' : 'You') : 'Them'} · ${ago(m.t)}</small></div>`).join('') || '<p class="note">No messages yet. Say hi.</p>'}</div>`;
function adInbox() { const I = AD.inbox; if (!I) { adApi('inbox').then(j => { AD.inbox = j; viewAdmin(); }).catch(e => toast(e.message)); return '<div class="shimmer"></div>'; }
  if (AD.thread) { const T = AD.thread; return `<button type="button" class="link back" data-act="adthreadx">← All messages</button><h3 class="adh">${esc(T.name)}</h3>${adMsgs(T.msgs)}<form class="adreply" data-form="adreply"><textarea name="text" rows="3" maxlength="2000" required placeholder="Reply to ${esc(T.name)}…"></textarea><button class="btn foil sm" type="submit">Send reply</button></form>`; }
  return `<details class="paper adbc"><summary>📣 Message every member</summary><form data-form="adbcast"><textarea name="text" rows="3" maxlength="2000" required placeholder="Leagues open Friday at noon…"></textarea><button class="btn sm" type="submit">Send to everyone</button></form><p class="note">It lands in every member’s inbox on the app.</p></details>
    <div class="adthreads">${I.threads.map(t => `<button type="button" class="${t.unread ? 'unread' : ''}${t.vip ? ' yr' : ''}" data-act="adthread" data-name="${esc(t.name)}"><b>${esc(t.name)}${t.unread ? ` <em>${t.unread}</em>` : ''}</b><span>${t.from === 'desk' ? 'You: ' : ''}${esc(t.preview.slice(0, 90))}</span><small>${ago(t.last)}</small></button>`).join('') || '<div class="paper blank"><b>Inbox zero</b><p>When members write the desk from the app, it lands here.</p></div>'}</div>`; }
function adChat() { const C = AD.chat; if (!C) { adApi('chat').then(j => { AD.chat = j; viewAdmin(); }).catch(e => toast(e.message)); return '<div class="shimmer"></div>'; }
  return `<div class="row"><button type="button" class="btn sm" data-act="adinvite">New invite code</button><button type="button" class="btn ghost sm" data-act="adchatr">Refresh</button></div>
    ${C.invites && C.invites.length ? `<h3 class="adh">Invite codes</h3><div class="adlist">${C.invites.map(i => `<p><b>${esc(i.code)}</b><span>${i.used}/${i.uses} used <button type="button" class="link" data-act="aduninv" data-code="${esc(i.code)}">remove</button></span></p>`).join('')}</div>` : ''}
    ${(C.mutes || []).length || (C.bans || []).length ? `<h3 class="adh">Muted and banned</h3><div class="adlist">${C.mutes.map(m => `<p><b>${esc(m.name)}</b><span>muted ${cxLeft(m.until - Date.now())} <button type="button" class="link" data-act="adunban" data-name="${esc(m.name)}">lift</button></span></p>`).join('')}${C.bans.map(n => `<p><b>${esc(n)}</b><span>banned <button type="button" class="link" data-act="adunban" data-name="${esc(n)}">unban</button></span></p>`).join('')}</div>` : ''}
    <h3 class="adh">Free a name</h3><form class="row" data-form="adfree"><input name="name" maxlength="20" placeholder="member's chat name" autocomplete="off" required><button class="btn ghost sm">Free it</button></form><p class="note">A name belongs to the phone that claimed it. A member on a new phone can't get theirs back until you free it here.</p>
    <h3 class="adh">Latest messages</h3><div class="adchat">${C.messages.slice().reverse().map(m => `<div class="adcm"><p><b>${esc(m.name)}</b> ${esc(m.text)}</p><small>${ago(m.ts || m.t)}</small>${m.name === 'TheDesk' ? '' : `<span><button type="button" data-act="adcdel" data-id="${esc(m.id)}">Delete</button><button type="button" data-act="adcmute" data-name="${esc(m.name)}" data-mins="60">Mute 1h</button><button type="button" data-act="adcmute" data-name="${esc(m.name)}" data-mins="1440">24h</button><button type="button" class="warn" data-act="adcban" data-name="${esc(m.name)}">Ban</button></span>`}</div>`).join('') || '<p class="note">Quiet in there.</p>'}</div>`; }
function adSettings(St) { const C = St.cfg;
  return `<div class="adset"><div><b>Members can open their own leagues</b><p>Off: only you open leagues. On: members can open free leagues (no D$ prizes, only you put those up).</p></div><button type="button" class="adsw${C.lgOpen || C.envOpen ? ' on' : ''}" data-act="adlgopen" aria-pressed="${C.lgOpen || C.envOpen}"><i></i></button></div>
    <div class="adset"><div><b>D$ store</b><p>${C.store ? 'On.' : 'Off, until a lawyer signs off. Bought D$ can only be added by you from a member’s page.'}</p></div><span class="fchip">${C.store ? 'On' : 'Off'}</span></div>
    <div class="adset"><div><b>Open a league</b><p>The league form lives on the Leagues tab.</p></div><button type="button" class="btn sm" data-go="leagues">Go</button></div>`; }
/* v3.2 · System: the 24/7 worker's own report (health.json on its desk-health branch — times and counts, no secrets), so the desk can be
   checked from any phone, even one where TheDesk was wiped. The worker also answers /health on Telegram. */
const HEALTH_URL = 'https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly/desk-health/health.json';
async function adHealthLoad(force) { if (AD.hBusy || (!force && AD.health && Date.now() - (AD.hAt || 0) < 60e3)) return; AD.hBusy = true; try { const H = await getJSON(HEALTH_URL, 9000); if (H && H.v === 1) AD.health = H; else AD.hErr = 'The worker hasn’t written its report yet.'; AD.hAt = Date.now(); } catch { AD.hErr = 'Couldn’t reach GitHub.'; } AD.hBusy = false; if (S.tab === 'admin' && AD.tab === 'system') viewAdmin(); }
function adSystem() { const H = AD.health; if (!H) { adHealthLoad(); return AD.hErr ? `<p class="note">${esc(AD.hErr)}</p>` : '<div class="shimmer"></div>'; }
  const now = Date.now(), F = S.feed, P = H.phone || {}, C = H.card || {}, V = H.vault, Wk = H.worker || {}, sy = P.sync;
  const tile = (good, v, l, sub) => adTile(good ? '✓' : '!', l, `${esc(v)}${sub ? ' · ' + esc(sub) : ''}`, good ? '' : 'alert');
  return `<div class="adgrid">${tile(Wk.lastRun && now - Wk.lastRun < 3 * 36e5, 'last run ' + ago(Wk.lastRun), '24/7 worker', Wk.version || '')}
    ${tile(!!C.today, C.day ? `${C.day} · ${C.graded}/${C.legs} graded` : 'no card', 'Card with the worker', C.posted ? 'posted by ' + C.posted : '')}
    ${tile(P.seen && now - P.seen < 24 * 36e5, P.seen ? 'checked in ' + ago(P.seen) : 'no check-in yet', 'Your phone', P.build || '')}
    ${tile(!!(sy && sy.ok), sy ? (sy.on ? 'saved ' + ago(sy.last) : 'not connected') : 'unknown', 'Cloud backup', '')}
    ${tile(!!(V && now - V.ts < 48 * 36e5), V ? 'newest ' + ago(V.ts) : 'no copy yet', 'Vault', V ? (V.gens || []).length + ' day(s) kept' : '')}
    ${tile(!(H.site && H.site.err), H.site && H.site.err ? 'refused (HTTP ' + H.site.err + ')' : 'working', 'Publish token', '')}
    ${tile(P.keysMissing === 0 && !!P.xfer, P.keysMissing == null ? 'unknown' : P.keysMissing ? P.keysMissing + ' missing' : 'all there', 'Keys on the phone', P.xfer ? 'transfer code saved' : 'no transfer code saved')}
    ${tile(!!(F && now - F.generated < 30 * 36e5), F ? 'updated ' + ago(F.generated) : 'not loaded', 'Public page', F && F.by === 'worker' ? 'by the worker' : '')}</div>
    <p class="note">${(H.alerts || []).length ? `Needs you: <b>${H.alerts.map(esc).join(', ')}</b>. ` : 'All quiet. '}Send <b>/health</b> to the bot on Telegram for the details. Report written ${ago(H.at)}.</p>`; }
function viewAdmin() { const el = $('#v-admin'), M = AC.me;
  if (!M || !M.owner) { el.innerHTML = `<h1 class="title">Admin</h1><p class="lede">This page is for the desk only.</p>${acctPass() ? '' : '<div class="row"><button type="button" class="btn" data-go="me">Sign in</button></div>'}${footHtml()}`; return; }
  const St = AD.st, tabs = [['overview', 'Overview'], ['members', 'Members'], ['inbox', `Inbox${St && St.k.unread ? ` (${St.k.unread})` : ''}`], ['chat', 'Chat'], ['system', 'System'], ['settings', 'Settings']];
  el.innerHTML = `<div class="adhead"><h1 class="title">Admin</h1><button type="button" class="btn line sm" data-act="adrefresh">↻ Refresh</button></div><div class="adtabs">${tabs.map(([k, l]) => `<button type="button" class="${AD.tab === k ? 'on' : ''}" data-act="adtab" data-v="${k}">${l}</button>`).join('')}</div>
    ${!St ? (AD.err ? `<p class="chat-err">${esc(AD.err)}</p>` : '<div class="shimmer"></div>') : AD.tab === 'overview' ? adOverview(St) : AD.tab === 'members' ? adMembers(St) : AD.tab === 'inbox' ? adInbox() : AD.tab === 'chat' ? adChat() : AD.tab === 'system' ? adSystem() : adSettings(St)}
    <div id="adPanel">${adUserPanel()}</div>${footHtml()}`;
  if (St && AD.tab === 'overview') vipLoad().then(m => m.numbers($('#adNum'), St, CAPI()), () => { });
  adLoad(); }
async function adOpenUser(name) { AD.sel = name; AD.user = null; document.body.classList.add('sheet-on'); viewAdmin(); try { AD.user = await adApi('user', { name }); } catch (e) { toast(e.message); AD.sel = ''; document.body.classList.remove('sheet-on'); } viewAdmin(); }
/* the member's side of the inbox: on Your tickets */
function myInbox() { const I = AC.me && AC.me.inbox; if (!I || (AC.me && AC.me.owner)) return '';
  return `<details class="paper myinbox"${AC.inboxOpen ? ' open' : ''}><summary>✉️ Message the desk${I.unread ? ` <em>${I.unread} new</em>` : ''}</summary>${adMsgs(I.msgs, true)}<form data-form="mymsg"><textarea name="text" rows="3" maxlength="1000" required placeholder="Questions, ideas, problems: the desk reads every one."></textarea><button class="btn sm" type="submit">Send</button></form></details>`; }
/* ── v3.3 · THE OPEN SCOREBOARD (Nov 19, the growth playbook): a member's record at ironsilkweekly.com/desk/#u=<name>. Every settled
   D$ bet with when it was placed and when its games started (the server takes no bet on a game that has started), so anyone can
   check it was in before kickoff. Private until the member switches it on, or the desk verifies them as a capper (✔). ── */
const SRC_LAB = { x: 'X', ig: 'Instagram', fb: 'Facebook', th: 'Threads', tt: 'TikTok', yt: 'YouTube', rd: 'Reddit', tg: 'Telegram', direct: 'Direct or unknown' };
const PROF = { name: '', data: null, err: '', at: 0 };
const profUrl = n => CFG.home + '#u=' + encodeURIComponent(n);
async function profLoad(name) { if (!name) return; if (PROF.name !== name) { PROF.name = name; PROF.data = null; PROF.err = ''; }
  try { const r = await fetch(CFG.chat + '/acct/u?name=' + encodeURIComponent(name)); let j = {}; try { j = await r.json(); } catch { /* empty */ } if (!r.ok) throw Object.assign(new Error(j.error || 'not found'), { st: r.status });
    if (PROF.name === name) { PROF.data = j; PROF.err = ''; PROF.at = Date.now(); } }
  catch (e) { if (PROF.name === name && !PROF.data) PROF.err = e.st === 404 ? 'No member by that name.' : 'Couldn’t reach TheDesk. Try again in a minute.'; }
  if (S.tab === 'u' && S.profile === name) viewProfile(); }
const ctStamp = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: CFG.deskTz });
function lockGap(b) { const t0 = Math.min(...(b.legs || []).map(l => +l.t || Infinity)); if (!isFinite(t0) || !b.ts) return ''; const m = Math.round((t0 - b.ts) / 60e3); if (m < 1) return 'right at the start';
  return (m >= 2880 ? Math.round(m / 1440) + ' days' : m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min') + ' before the first game'; }
function profBetHtml(b) { const chip = { won: `✓ Won ${dd$(b.back)}`, lost: '✗ Lost', push: '↺ Push', open: 'Open' }[b.status] || esc(b.status);
  return `<article class="slip mytk nostub ${b.status === 'won' ? 'cashed' : b.status}"><div class="slip-head"><span>${dd$(b.stake)} · ${b.mode === 'sgp' ? 'SGP · ' + b.legs.length + ' legs' : b.legs.length > 1 ? b.legs.length + '-leg' : 'single'}${b.ctx && b.ctx !== 'wallet' ? ' · ' + esc(b.ctx) : ''}</span><span class="fchip ${b.status === 'won' ? 'cashed' : b.status}">${chip}</span></div><div class="slip-main">
    <ul class="fl-list">${b.legs.map(l => `<li class="fl ${l.res || 'open'}"><span class="fl-ic">${l.res === 'hit' ? '✓' : l.res === 'miss' ? '✗' : l.res === 'push' ? '↺' : '○'}</span><div class="fl-b"><b>${esc(l.pick)} ${esc(odds(l.price))}</b><small>${esc([LEAGUE[l.sp], String(l.game || '').replace('@', ' at '), l.t ? 'started ' + ctStamp(l.t) + ' CT' : ''].filter(Boolean).join(' · '))}</small></div></li>`).join('')}</ul>
    <p class="note">🔒 Placed ${esc(ctStamp(b.ts))} CT · ${esc(lockGap(b))}</p></div></article>`; }
/* v76 · the founder's own record page carries his LongShots: the picks he made, graded live (the TheDesk account is the owner's) */
const fdProf = D => { const T = String((D && D.name) || '').toLowerCase() === 'thedesk' ? founderTix() : []; return T.length ? `<h2 class="h2">Founder LongShot picks</h2><p class="note">Real tickets the founder placed, posted on the LongShots tab and graded live.</p><div class="fgrid">${T.slice(0, 6).map(founderCard).join('')}</div>` : ''; };
function viewProfile() { const el = $('#v-u'); if (!el) return; const n = S.profile || '', P = acctPass(), mine = !!(P && P.name.toLowerCase() === n.toLowerCase()), D = PROF.name === n ? PROF.data : null;
  if (!D) { el.innerHTML = `<h1 class="title">${esc(n || 'A member')}</h1>${PROF.err && PROF.name === n ? `<p class="lede">${esc(PROF.err)}</p><div class="row"><button type="button" class="btn ghost sm" data-go="me">See the leaderboard</button></div>` : '<div class="shimmer"></div>'}${footHtml()}`; return; }
  const rec = `${D.w}-${D.l}${D.p ? '-' + D.p : ''}`;
  el.innerHTML = `<h1 class="title">${esc(D.name)}${D.cap ? ' <span class="fchip cashed" style="font-size:.42em;vertical-align:middle" title="Verified by TheDesk">✔ Verified capper</span>' : ''}</h1>
    <p class="lede">${esc(D.rank)} · ${(+D.xp || 0).toLocaleString('en-US')} XP · on TheDesk since ${new Date(D.since).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</p>
    <div class="mystats"><span><b>${rec}</b>record</span><span><b>${D.roi == null ? '—' : (D.roi > 0 ? '+' : '') + D.roi + '%'}</b>ROI</span><span><b>${dd$(D.earned)}</b>D$ earned</span></div>${fdProf(D)}
    ${D.private ? `<div class="paper blank"><b>This record is private</b><p>${mine ? 'Switch it on in <button type="button" class="link" data-go="me">Your account</button> and anyone with your link can check every bet.' : 'Only the totals show until they make it public.'}</p></div>`
      : `<div class="row"><button type="button" class="btn sm" data-act="proflink" data-name="${esc(D.name)}">Copy the link to this record</button></div>
    <p class="note">Every bet here went in before its games started: the server stamps the moment it arrived and takes nothing on a game that has begun. Desk Dollars are play money, never cashed out.</p>
    ${D.open && D.open.length ? `<h2 class="h2">Open now</h2><div class="fgrid">${D.open.map(profBetHtml).join('')}</div>` : D.openHidden ? '<p class="note">Open bets stay hidden until they settle.</p>' : ''}
    <h2 class="h2">Settled</h2>${(D.settled || []).length ? `<div class="fgrid">${D.settled.map(profBetHtml).join('')}</div>` : '<div class="paper blank"><b>Nothing settled yet</b><p>The first graded bet shows up here.</p></div>'}`}${footHtml()}`; }
function pubRecHtml(P) { const M = AC.me || {};
  return `<div class="paper pubrec"><b>Your public record</b><p class="note">Switch it on and anyone with your link sees every settled D$ bet, stamped with when you placed it. Post picks? This is your proof.</p>
    <label class="chk"><input type="checkbox" data-act="pubtoggle" data-k="pub"${M.pub || M.cap ? ' checked' : ''}${M.cap ? ' disabled' : ''}> Make my record public${M.cap ? ' (✔ verified capper: always public)' : ''}</label>
    <label class="chk"><input type="checkbox" data-act="pubtoggle" data-k="open"${M.pubOpen ? ' checked' : ''}${M.pub || M.cap ? '' : ' disabled'}> Show my open bets too</label>
    ${M.pub || M.cap ? `<div class="row"><button type="button" class="btn sm" data-act="proflink" data-name="${esc(P.name)}">Copy my link</button><button type="button" class="btn ghost sm" data-act="prof" data-name="${esc(P.name)}">See it</button></div>` : ''}</div>`; }
let GCM = null, GC_ON = '', WIRE = null, WIRE_P = null;
/* v78 · the Live feed (its own file, loaded right after the first paint): the score ticker and social box on Today, and the Live page */
const wirePut = () => { if (S.tab !== 'today' || !WIRE) return; const t = $('#wtick'), b = $('#wbox'); if (t) t.innerHTML = WIRE.ticker(); if (b) b.innerHTML = WIRE.box(); };
function wireLoad() { if (WIRE) return Promise.resolve(WIRE); return WIRE_P || (WIRE_P = import('./wire.js?v=2').then(m => { WIRE = m.init({ S, chatUrl: CFG.chat, foot: footHtml, put: () => whenFree(wirePut) }); whenFree(wirePut); return WIRE; }).catch(() => { WIRE_P = null; return null; })); }
async function viewLive() { const el = $('#v-live'), W = await wireLoad(); if (S.tab !== 'live') return; if (!W) { el.innerHTML = '<div class="paper blank"><b>The live feed didn’t load</b><p>Check your connection, then <button type="button" class="link" data-go="today">go back</button>.</p></div>'; return; } W.mount(el); }
/* the game's own entry on the Slate: its ESPN id rides on the live scores */
const gcGame = g => { const k = Object.keys(S.live || {}).find(x => x.startsWith(g.sp + '|') && String((S.live[x] || {}).id) === String(g.id)); return k ? k.slice(g.sp.length + 1) : ''; };
function gcPicks(g) { const B = boardOf(), gm = gcGame(g), b = B && gm ? (B.games || []).find(x => x.sp === g.sp && x.game === gm) : null; if (!b) return '';
  const h = boardPicksHtml(b, { ...BF0 }, B.heavy || -500, true); return h ? `<h2 class="h2 gc-h">The desk’s picks on this game</h2>${h}` : ''; }
function gcBack() { if (S.gcFrom) history.back(); else go('slate', true); }
async function viewGc() {
  const el = $('#v-gc'), g = S.gc; if (!g) return; const key = g.sp + ':' + g.id; if (GC_ON === key && el.querySelector('.gc-top')) return;
  if (!GCM) { el.innerHTML = '<div class="shimmer"></div>'; try { GCM = await import('./gamecast.js?v=4'); } catch (e) { el.innerHTML = '<div class="paper blank"><b>Gamecast didn’t load</b><p>Check your connection, then <button type="button" class="link" data-go="slate">go back to the Slate</button>.</p></div>'; return; } }
  if (S.tab !== 'gc' || S.gc !== g) return; GC_ON = key; GCM.mount(el, { sp: g.sp, id: g.id, back: gcBack, picksHtml: () => gcPicks(g), picks: () => gcPk(g), others: () => gcOthers(g), swap: id => { S.gc = { sp: g.sp, id: String(id) }; history.replaceState(null, '', `#gc=${g.sp}:${id}`); viewGc(); } }); }
/* v115 · the football field view: the desk's picks on the game (graded live on the field), and the league's other games today to hop to */
const gcPk = g => { const B = boardOf(), gm = gcGame(g), b = B && gm ? (B.games || []).find(x => x.sp === g.sp && x.game === gm) : null; return b ? (b.picks || []).map(p => ({ pick: p.pick, by: (p.by || []).map(n => ((B.cast || {})[n] || {}).name || n) })) : []; };
const gcOthers = g => { const me = Object.values(S.live).find(r => String(r.id) === String(g.id)); return Object.entries(S.live).filter(([k, r]) => k.startsWith(g.sp + '|') && r.id && (!me || r.ymd === me.ymd)).map(([k, r]) => ({ ...r, id: String(r.id), g: k.slice(g.sp.length + 1) })); };
/* v95 · Back a Character (bank.js, lazy): every character's D$1,000 book, and a member's backing */
let BKM = null; const bankLoad = () => BKM || (BKM = import('./bank.js?v=2').catch(e => { BKM = null; throw e; }));
let VPM = null; const vipLoad = () => VPM || (VPM = import('./vip.js?v=3').catch(e => { VPM = null; throw e; }));   /* v103 · Whop checkout, owner numbers */
/* v116 · the Cast tab's parlays and showcases read their games live with the same reader as every other page (Dec 6, Chris: live scores + Gamecast) */
const shX = () => import('./shadow.js?v=1').then(m => m.paint({ el: $('#shx'), F: S.feed || {}, esc, odds })).catch(() => { });
const sigX = c => import('./sig.js?v=4').then(m => m.paint({ el: $('#sigx'), c, F: S.feed || {}, esc, odds, clock, LEAGUE, withGame, legState, liveLine })).catch(() => { });
function viewLounge() { import('./lounge.js?v=1').then(m => m.view($('#v-lounge'), { ...CAPI(), chat: CFG.chat, me: () => AC.me, yr: (S.feed || {}).beta === false && planUrl('year') })); }
async function viewBank() { const el = $('#v-bank'); if (!el.childElementCount) el.innerHTML = '<div class="shimmer"></div>'; try { const m = await bankLoad(); if (S.tab === 'bank') m.view(el, S.feed, CAPI()); } catch (e) { el.innerHTML = '<p class="note">Back a Character didn’t load. Check your connection.</p>'; } }
const VIEWS = { bank: viewBank, today: viewToday, slate: viewSlate, props: viewProps, me: viewMe, tix: viewTix, gc: viewGc, live: viewLive, longshots: viewLongshots, challenges: viewChallenges, leagues: viewLeagues, admin: viewAdmin, cast: viewCast, chat: viewChat, lounge: viewLounge, sweat: viewSweat, receipts: viewReceipts, join: viewJoin, u: viewProfile , shop: () => import('./merch.js?v=1').then(m => m.view(CAPI())) };
let SWM = null; const swLoad = () => import('./sweat.js?v=2').then(m => (SWM = m));
function viewSweat() { swLoad().then(m => m.mount($('#v-sweat'), { S, AC, CFG, liveOf, liveQ, propNow, boxes, scores, legAuto, tkLegDay, tixItems, ddLeg, effTicket, tkSave, acctPass, joinUrl, whenFree, ab, loadSlate, deskDay, whenLabel }), () => toast('The Sweat Board needs a connection')); }
function render() { VIEWS[S.tab](); }
/* v91 · Chris, Nov 27 (iPhone): the bar went pale and the gold buttons lost their fill during a page turn, and a tab's room came in
   late behind its sound. The page turn (a view transition) is gone: a tap shows the room at once, and the room fades in over 0.16 s. */
function go(tab, push) {
  if (ROOMS.open) roomsClose(); if ((($('#infoLayer') || {}).innerHTML || '').trim()) infoClose(); S.fs = '';
  goNow(tab, push); dockPaint();
}
let GO_RAF = 0;
function goNow(tab, push) {
  /* v3.3 · #u=<name> opens a member's public record (the Open Scoreboard) */
  if (typeof tab === 'string' && tab.startsWith('u=')) { try { S.profile = decodeURIComponent(tab.slice(2)); } catch { S.profile = tab.slice(2); } tab = 'u'; }
  /* v58 · #lg=<id>: a shared league opens on the Leagues tab, its standings open, scrolled to and lit up */
  if (typeof tab === 'string' && tab.startsWith('dr=')) { DRX.focus = String(tab.slice(3)).replace(/[^a-z0-9]/gi, '').slice(0, 24); tab = 'leagues'; }
  if (typeof tab === 'string' && tab.startsWith('lg=')) { const lid = String(tab.slice(3)).replace(/[^a-z0-9]/gi, '').slice(0, 24); tab = 'leagues'; if (lid) { LGX.open = lid; LGX.focus = lid; } }
  /* v78 · #gc=<sport>:<ESPN game id> opens the Gamecast; Back (the button, the phone's back gesture) returns to where it was opened */
  if (typeof tab === 'string' && tab.startsWith('gc=')) { const [sp, id] = tab.slice(3).split(':'); if (sp && /^\d+$/.test(id || '')) S.gc = { sp, id }; tab = 'gc'; }
  if (!TABS.includes(tab) || (tab === 'u' && !S.profile) || (tab === 'gc' && !S.gc)) tab = 'today';
  if (tab === 'gc' && S.tab !== 'gc') S.gcFrom = push ? S.tab : ''; if (S.tab === 'gc' && tab !== 'gc' && GCM) { GCM.unmount(); GC_ON = ''; } if (S.tab === 'live' && tab !== 'live' && WIRE) WIRE.unmount(); if (S.tab === 'sweat' && tab !== 'sweat' && SWM) SWM.stop();
  S.tab = tab;
  for (const t of TABS) $('#v-' + t).hidden = t !== tab;
  for (const b of $$('[data-go]')) { if (b.closest('.tabs,.nav-top') || b.id === 'tixBtn') { if (b.dataset.go === tab || (b.dataset.also || '').split(' ').includes(tab)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } }
  const hash = '#' + (tab === 'u' ? 'u=' + encodeURIComponent(S.profile) : tab === 'gc' ? `gc=${S.gc.sp}:${S.gc.id}` : tab); if (push && location.hash !== hash) history.pushState(null, '', hash);
  /* v91 · a room that's been open before shows at once (its last look), and redraws a frame later: the tap answers in one frame
     instead of after a full redraw (a quarter to half a second on a phone) */
  const VW = $('#v-' + tab); window.scrollTo(0, 0);
  if (VW && VW.childElementCount > 1 && typeof requestAnimationFrame === 'function') { cancelAnimationFrame(GO_RAF); GO_RAF = requestAnimationFrame(() => setTimeout(() => { if (S.tab === tab) { render(); window.scrollTo(0, 0); } }, 0)); }
  else render();
  try { if (TG && TG.BackButton) { if (tab === 'today') TG.BackButton.hide(); else TG.BackButton.show(); } } catch (e) { }
  if (tab === 'slate') { if (!S.slate) loadSlate(); else slateLive(); }
  if (tab === 'props') { if (!S.slate) loadSlate().then(() => { if (S.tab === 'props') whenFree(render); }, () => { }); if (Date.now() - (S.liveAt || 0) > 20e3) liveTick(); }   /* v81 · the cards find their games and follow them */
  if (tab === 'u') profLoad(S.profile);
  document.title = { today: 'TheDesk — today’s Best 3, locked before the games', slate: 'The sheet — TheDesk', props: 'Props — TheDesk', me: 'Your account — TheDesk', tix: 'My tickets — TheDesk', sweat: 'Sweat Board — TheDesk', gc: 'Gamecast — TheDesk', live: 'Live — TheDesk', longshots: 'Founder LongShot Parlays — TheDesk', challenges: 'Challenges — TheDesk', leagues: 'Leagues — TheDesk', admin: 'Admin — TheDesk', cast: 'The characters — TheDesk', bank: 'Back a Character — TheDesk', chat: 'Chat — TheDesk', receipts: 'Every result — TheDesk', join: 'Join — TheDesk', u: `${S.profile || 'A member'}: the record — TheDesk` }[tab];
}
document.addEventListener('click', async e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); if (g.closest('#howRoot')) howClose(true); go(g.dataset.go, true); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act; qpAnchor(a);
  if (S.fs && a.closest('.fsheet')) FS_FOCUS = fsKey(a);
  if (act === 'fsopen') { fsOpen(a.dataset.k, a); return; }
  if (act === 'fsclose') { fsClose(); return; }
  if (act === 'bfclear') { S.bf = { ...BF0, view: S.bf.view || 'time' }; store.set('bf', S.bf); S.openGame = ''; render(); return; }
  if (act === 'bfx') { const k = a.dataset.k; S.bf[k] = BF0[k]; if (k === 'say') S.bf.lane = ''; store.set('bf', S.bf); S.openGame = ''; render(); return; }
  if (act === 'pfx') { const k = a.dataset.k; S.pf[k] = k === 'min' ? 0 : 'all'; if (k === 'sp') S.pf.stat = 'all'; S.pN = P_STEP; store.set('pf', S.pf); render(); return; }
  if (act === 'cxfx') { const k = a.dataset.k; CX.f[k] = k === 'd' ? 0 : k === 'sort' ? 'feat' : ''; CX.show = 24; store.set('cxf', CX.f); viewChallenges(); return; }
  if (act === 'info') { infoOpen(a.dataset.k, a); return; }
  if (act === 'infoclose') { infoClose(); return; }
  if (act === 'rooms') { if (ROOMS.open) roomsClose(); else roomsOpen(false); return; }
  if (act === 'roomsclose') { roomsClose(); return; }
  if (act === 'dockedit') { ROOMS.edit = !ROOMS.edit; roomsLoad().then(m => m.repaint(), () => { }); return; }
  if (act === 'dockpin') { const k = a.dataset.k, i = S.dock.indexOf(k);
    if (i >= 0) { if (S.dock.length === 1) { toast('Keep at least one room on your dock'); return; } S.dock.splice(i, 1); }
    else if (S.dock.length >= 4) { toast('Your dock holds 4: tap one to take it off first'); return; } else S.dock.push(k);
    store.set('dock', S.dock); dockPaint(); roomsLoad().then(m => m.repaint(), () => { }); return; }
  if (act === 'jumpcast') { S.castPick = a.dataset.v || ''; store.set('castpick', S.castPick); go('cast', true); return; }
  if (act === 'jumpgame') { S.slateDay = 0; S.slateSp = 'all'; S.openGame = a.dataset.v; go('slate', true); setTimeout(() => { const n = document.querySelector(`#v-slate [data-act="game"][data-k="${CSS.escape(a.dataset.v)}"]`); if (n) n.scrollIntoView({ block: 'center' }); }, 420); return; }
  if (act === 'qpjump') { roomsClose(); const q = document.createElement('button'); q.type = 'button'; q.hidden = true; q.dataset.act = 'qpopen'; q.dataset.ctx = 'wal'; document.body.appendChild(q); q.click(); q.remove(); return; }
  if (act === 'cc' || act === 'ccwidget') { roomsClose(); fxLoad().then(m => m.openCC && m.openCC(act === 'ccwidget' ? 'widget' : ''), () => toast('Settings need a connection: try again in a moment')); return; }
  if (doorAct(act, a, e)) return;
  if (act === 'guide-close') { if (e.target === a) closeGuide(); return; }
  if (act === 'guide') openGuide(false);
  else if (act === 'guide-done') closeGuide();
  else if (act === 'guide-tab') { S.guide.tab = a.dataset.tab; $('#guideRoot').innerHTML = guideHtml(); }
  else if (act === 'install') { const p = S.canPrompt; if (p) { p.prompt(); try { await p.userChoice; } catch { /* dismissed */ } S.canPrompt = null; closeGuide(); } }
  else if (act === 'copylink') { try { await navigator.clipboard.writeText(CFG.home); toast('Link copied. Paste it in ' + (device().kind === 'iphone' ? 'Safari' : 'Chrome')); } catch { toast(CFG.home); } }
  else if (act === 'share') share();
  else if (act === 'retry') { S.feedErr = false; render(); loadFeed(); }
  else if (act === 'game') { S.openGame = S.openGame === a.dataset.k ? '' : a.dataset.k; render(); }
  else if (act === 'slateday') { S.slateDay = +a.dataset.i; S.openGame = ''; render(); slateLive(); }
  else if (act === 'slatesp') { S.slateSp = a.dataset.sp; render(); }
  else if (act === 'tail') { tailCopy(a.dataset.id); }
  else if (act === 'pf') { S.pf[a.dataset.k] = a.dataset.v; if (a.dataset.k === 'sp') S.pf.stat = 'all'; if (a.dataset.k !== 'view') S.pN = P_STEP; store.set('pf', S.pf); render(); }
  else if (act === 'psort') { S.pf.sort = a.dataset.v; S.pN = P_STEP; store.set('pf', S.pf); render(); }
  else if (act === 'pmore') { S.pN += P_STEP; render(); }
  else if (act === 'pslip') { const id = a.dataset.id; S.slip = S.slip.includes(id) ? S.slip.filter(x => x !== id) : [...S.slip, id].slice(-12); store.set('pslip', S.slip); render(); }
  else if (act === 'pslipclear') { S.slip = []; store.set('pslip', S.slip); render(); }
  else if (act === 'psliptrack') { const t = slipTicket(); if (t && await tkSave(t, 'Tracking it — see Your tickets')) { S.slip = []; store.set('pslip', S.slip); render(); } }
  else if (act === 'ddpick') { const g = slateGameOf(a.dataset.k); if (g) { const mk = a.dataset.mk, sd = a.dataset.side, sgp = S.ddMode === 'sgp', hockey = g.sp === 'nhl';
      const i0 = S.dd.findIndex(l => l.k === g.k && l.mk === mk && l.side === sd);
      if (i0 >= 0) S.dd.splice(i0, 1); else {
        /* what this pick pushes out: the same market; ML ↔ spread; on a hockey parlay the puck line stands alone */
        const clash = l => l.k === g.k && (l.mk === mk || (mk !== 'total' && l.mk !== 'total') || (hockey && !sgp && (mk === 'spread' || l.mk === 'spread')));
        const out = S.dd.filter(clash); S.dd = S.dd.filter(l => !clash(l));
        if (out.length && out.some(l => l.mk !== mk)) toast(hockey && !sgp && (mk === 'spread' || out.some(l => l.mk === 'spread')) ? 'Hockey parlay: moneyline + total, or the puck line alone (switch to SGP for puck line + total)' : 'Swapped it: moneyline or spread, plus the total');
        const L = ddLegOf(g, mk, sd); if (L) S.dd.push({ k: g.k, mk, side: sd, sp: g.sp, ...L }); }
      store.set('ddslip', S.dd); render(); } }
  else if (act === 'ghoston') { ghSet(a.dataset.rid, true); runsRepaint(); if (!GH.data) ghLoad().then(() => runsRepaint(), () => runsRepaint()); }
  else if (act === 'ghostoff') { ghSet(a.dataset.rid, false); runsRepaint(); }
  else if (act === 'ghrace') { try { document.activeElement.blur(); } catch (err) { } ghPrefSet(a.dataset.rid, 'v', a.dataset.v); if (ghPref(a.dataset.rid, 't') === a.dataset.v) ghPrefSet(a.dataset.rid, 't', ''); runsRepaint(); }
  else if (act === 'ghtail') { try { document.activeElement.blur(); } catch (err) { } ghPrefSet(a.dataset.rid, 't', a.dataset.v || ''); runsRepaint(); if (a.dataset.v) toast('Tailing ' + ghShort((castOf(a.dataset.v) || {}).name || a.dataset.v) + ': ⚡ Play its picks fills your ticket from its calls'); }
  else if (act === 'stepopen') { SX.cid = a.dataset.cid; SX.rid = a.dataset.rid || ''; SX.i = +a.dataset.i || 0; QP.rid = ''; stepPaint(); if (SX.rid && !S.slate) loadSlate().then(stepPaint, () => { }); }
  else if (act === 'stepclose') { SX.i = -1; stepPaint(); }
  else if (act === 'stepsetroute') { CX.route = [SX.cid, a.dataset.route]; stepPaint(); }
  else if (act === 'steproute') { const P = acctPass(), r0 = liveRuns().find(x => x.rid === SX.rid); if (!P || !r0 || r0.route === a.dataset.route) return;
    try { const j = await acctApi('/acct/chal/route', { token: P.token, rid: r0.rid, route: a.dataset.route }); if (AC.me) AC.me.runs = (AC.me.runs || []).map(r => (r.rid === j.run.rid ? j.run : r)); runsRepaint(); stepPaint(); toast(`Route: ${ROUTES[a.dataset.route].name}. Today’s order is sized from it now.`); } catch (e) { toast(e.message); } }
  else if (act === 'qpown') { qpReset({ rid: a.dataset.rid }); QP.src = 'own'; SX.i = -1; qpPaint(); if (!S.slate) loadSlate().then(qpPaint, qpPaint); }
  else if (act === 'chalopen') { CX.open = a.dataset.id; const n = $('#cxSheet'); if (n) { n.innerHTML = chalSheet(CX.open); document.body.classList.add('sheet-on'); } }
  else if (act === 'chalclose') { CX.open = ''; const n = $('#cxSheet'); if (n) n.innerHTML = ''; document.body.classList.remove('sheet-on'); }
  else if (act === 'chalroute') { CX.route = [a.dataset.id, a.dataset.route]; const n = $('#cxSheet'); if (n) { const y = (n.querySelector('.csheet') || {}).scrollTop || 0; n.innerHTML = chalSheet(CX.open); const c2 = n.querySelector('.csheet'); if (c2) { c2.classList.add('still'); c2.scrollTop = y; } } }
  else if (act === 'chaljoin') { const P = acctPass(); if (!P) { CX.open = ''; document.body.classList.remove('sheet-on'); go('me', true); toast('Sign in to take a challenge'); return; }
    try { const j = await acctApi('/acct/chal/join', { token: P.token, id: a.dataset.id, route: a.dataset.route }); if (AC.me) { AC.me.runs = [j.run, ...(AC.me.runs || [])]; if (j.wallet) AC.me.wallet = j.wallet; } S.ddFrom = 'run:' + j.run.rid; store.set('ddfrom', S.ddFrom); CX.open = ''; document.body.classList.remove('sheet-on'); CX.at = 0; viewChallenges(); window.scrollTo(0, 0); toast(`${CHN(j.run.cid)} is live: ${dd$(j.run.start)} from your wallet, ${dd$(j.run.goal)} to hit. Your slip now bets from it.`); } catch (e) { toast(e.message); } }
  else if (act === 'runuse') { S.ddFrom = 'run:' + a.dataset.rid; store.set('ddfrom', S.ddFrom); go('slate', true); toast(`Tap any line on the Slate: the slip bets from ${CHN((liveRuns().find(r => r.rid === a.dataset.rid) || {}).cid) || 'this run'}`); }
  else if (act === 'qpopen') { if (!acctPass()) { go('me', true); toast('Sign in to play Desk Dollars: D$1,000 free to start'); return; }
    qpReset({ rid: a.dataset.rid || '', wal: a.dataset.ctx === 'wal', lg: a.dataset.lg || '', dr: a.dataset.dr || '' }); SX.i = -1; if (QP.src === 'own') QP.src = 'agree';
    const r = QP.rid && liveRuns().find(x => x.rid === QP.rid), c = r && chal(r.cid); if (c && c.sport !== 'any') QP.sp = c.sport; qpPaint(); if (!S.slate) { loadSlate().then(qpPaint, qpPaint); } }
  else if (act === 'qptail') { qpReset({ rid: a.dataset.rid }); QP.src = 'char'; QP.who = a.dataset.v; QP.more = true; SX.i = -1; qpPaint(); if (!S.slate) loadSlate().then(qpPaint, qpPaint); }
  else if (act === 'qpclose') { qpReset({}); qpPaint(); }
  else if (act === 'qpsrc') { const to = a.dataset.v, from = QP.src, X = qpCtx();
    /* v84 · your locked legs ride along: into ✍️ Pick my own as your picks, and back out of it locked */
    if (to === 'own' && from !== 'own' && X) { QP.own = QP.held.map(o => ({ k: o.k, mk: o.mk, side: o.side })); QP.ownRid = X.key; QP.held = []; }
    else if (from === 'own' && to !== 'own') { const games = new Set(); QP.held = []; for (const o of QP.own) if (!games.has(o.k)) { QP.held.push({ k: o.k, mk: o.mk, side: o.side, why: 'Your pick' }); games.add(o.k); } QP.own = []; }
    QP.src = to; QP.off = 0; QP.base = []; if (QP.src === 'char' || QP.src === 'hot') QP.who = QP.src === 'char' ? QP.who : ''; qpPaint(); }
  else if (act === 'qpmore') { QP.more = !(QP.more || !QP_MAIN.includes(QP.src)); if (!QP.more && !QP_MAIN.includes(QP.src)) QP.src = 'agree'; qpPaint(); }
  else if (act === 'qpk') { const Q = qpState(); if (!Q) return; QP.base = Q.legs.map(qpLegId); QP.k = Math.max(Q.X.kMin, Math.min(Q.X.kMax, Q.k + (+a.dataset.d || 0))); QP.off = 0; QP.tune = true; qpPaint(); }
  else if (act === 'qpf') { const k = a.dataset.k, v0 = a.dataset.v, F = QP.f; if (!F || !(k in QPF0)) return; const v = k === 'cf' ? +v0 : k === 'n' ? (v0 === 'all' ? 'all' : +v0) : v0;
    if (QPF_MULTI.includes(k)) { const on = F[k].includes(v); if (k === 'mk' && on && F.mk.length === 1) { toast('Keep at least one bet type'); return; } F[k] = on ? F[k].filter(x => x !== v) : [...F[k], v]; }
    else if (typeof QPF0[k] === 'boolean') F[k] = !F[k];
    else F[k] = k === 'fc' && F.fc === v ? 'all' : v;
    QP.off = 0; QP.base = []; QP.filt = true; qpPaint(); }
  else if (act === 'qpfclear') { QP.f = qpF0(); QP.off = 0; QP.base = []; qpPaint(); }
  else if (act === 'qpbuild') { const b = qpBuilds()[+a.dataset.i]; if (!b) return; QP.src = QP_SRC[b.src] ? b.src : 'agree'; QP.who = b.who || ''; QP.sp = b.sp || ''; QP.f = { ...qpF0(), ...(b.f || {}) }; QP.k = +b.k || 0; QP.aim = +b.aim || 0; QP.off = 0; QP.base = []; if (!QP_MAIN.includes(QP.src)) QP.more = true; qpPaint(); toast(`⚡ ${b.n}: your locked legs stay`); }
  else if (act === 'qpbuilddel') { const B = qpBuilds(), i0 = +a.dataset.i; if (!B[i0]) return; const nm = B[i0].n; B.splice(i0, 1); store.set('qpbuilds', B); qpPaint(); toast(`Deleted ${nm}`); }
  else if (act === 'qpbuildsave') { const Q = qpState(); if (!Q) return; const inp = $('#qpBuildName'), w = qpFWords(QP.f), nm = String((inp && inp.value) || '').trim().slice(0, 28) || (QP_SRC[QP.src] ? QP_SRC[QP.src][1] : 'My build') + (w.length ? ' · ' + w.slice(0, 2).join(' · ') : '');
    const B = qpBuilds().filter(b => b.n.toLowerCase() !== nm.toLowerCase()); B.unshift({ n: nm, src: QP.src, who: QP.who, sp: QP.sp, f: JSON.parse(JSON.stringify(QP.f)), k: QP.k, aim: QP.aim }); store.set('qpbuilds', B.slice(0, QP_BUILDS_MAX)); QP.filt = true; qpPaint(); toast(`Saved: ⚡ ${nm}`); }
  else if (act === 'qpaim') { QP.aim = +a.dataset.v || 0; QP.off = 0; QP.base = []; QP.tune = true; qpPaint(); }
  else if (act === 'drqpick') { const Q = qpState(); if (!Q || !Q.dr) return; const o = { k: a.dataset.k, mk: a.dataset.mk, side: a.dataset.side, v: a.dataset.v }, same = x => x.k === o.k && x.mk === o.mk && x.side === o.side, i0 = QP.own.findIndex(x => same(x) && x.v === o.v);
    if (i0 >= 0) QP.own.splice(i0, 1); else { if (QP.own.some(same)) { toast('That pick is already on your ticket'); return; } if (QP.own.filter(x => x.v === o.v).length >= 2) { toast('Up to 2 picks from each character'); return; } if (Q.X.two && QP.own.length >= 2) { toast('This room plays exactly 2 picks: take one off first'); return; }
      const clash = QP.own.findIndex(x => x.k === o.k); if (clash >= 0) { QP.own.splice(clash, 1); toast('One pick a game: swapped it'); } QP.own.push(o); }
    qpPaint(); }
  else if (act === 'howx') { try { localStorage.setItem('tdp.how.' + a.dataset.k, '1'); } catch (e) { } render(); }
  else if (act === 'howopen') { try { localStorage.removeItem('tdp.how.' + a.dataset.k); } catch (e) { } render(); }
  else if (act === 'drqauto') { const Q = qpState(); if (!Q || !Q.dr) return; drAutoFill(Q.X); qpPaint(); if (!QP.own.length) toast('Your characters have no calls on games still to play'); }
  else if (act === 'drform') { if (!acctPass()) { go('me', true); toast('Sign in to start a draft league'); return; } DRX.form = !DRX.form; viewLeagues(); }
  else if (act === 'drf') { const k = a.dataset.k, v = a.dataset.v; DRX.f[k] = k === 'size' || k === 'days' || k === 'fee' ? +v : v; const nm = ($('#drName') || {}).value || ''; viewLeagues(); const n2 = $('#drName'); if (n2) n2.value = nm; }
  else if (act === 'drpriv') { DRX.f.priv = !!a.checked; }
  else if (act === 'drcreate') { const P = acctPass(); if (!P || DRX.busy) return; const nm = (($('#drName') || {}).value || '').trim(); DRX.busy = true; viewLeagues();
    try { const j = await acctApi('/acct/dr/create', { token: P.token, ...DRX.f, name: nm }); if (AC.me) { AC.me.drafts = [j.room, ...drMine()]; if (j.wallet) AC.me.wallet = j.wallet; } DRX.form = false; DRX.busy = false; DRX.list = null; viewLeagues(); toast(j.room.code ? `Started. Invite code ${j.room.code}: send it to your friends` : 'Started: invite someone, or wait for a player to join from the list'); }
    catch (err) { DRX.busy = false; viewLeagues(); toast(err.message); } }
  else if (act === 'drjoin') { const P = acctPass(); if (!P) { go('me', true); toast('Sign in to join a draft league'); return; } try { const j = await acctApi('/acct/dr/join', { token: P.token, id: a.dataset.id }); if (AC.me) { AC.me.drafts = [j.room, ...drMine().filter(x => x.did !== j.room.did)]; if (j.wallet) AC.me.wallet = j.wallet; } DRX.list = null; viewLeagues(); toast(j.room.status === 'draft' ? 'You’re in, and the draft is on' : 'You’re in: the draft starts when the room is full'); } catch (err) { toast(err.message); } }
  else if (act === 'drleave') { const P = acctPass(); if (!P || !confirmQuit(a, 'Tap again to confirm')) return; try { await acctApi('/acct/dr/leave', { token: P.token, id: a.dataset.id }); if (AC.me) AC.me.drafts = drMine().filter(x => x.did !== a.dataset.id); DRX.list = null; acctLoad(); viewLeagues(); toast('Done: any entry fee is back in your wallet'); } catch (err) { toast(err.message); } }
  else if (act === 'drpick') { const P = acctPass(); if (!P) return; a.disabled = true; try { const j = await acctApi('/acct/dr/pick', { token: P.token, id: a.dataset.id, v: a.dataset.v }); if (AC.me) AC.me.drafts = drMine().map(x => (x.did === j.room.did ? j.room : x)); viewLeagues(); const R = j.room; toast(R.status === 'live' ? 'Draft done: the room is live. Good luck.' : `Got ${drName(R, a.dataset.v)}`); } catch (err) { a.disabled = false; toast(err.message); } }
  else if (act === 'drauto') { const P = acctPass(); if (!P) return; try { const j = await acctApi('/acct/dr/auto', { token: P.token, id: a.dataset.id, on: !!a.checked }); if (AC.me) AC.me.drafts = drMine().map(x => (x.did === j.room.did ? j.room : x)); viewLeagues(); } catch (err) { toast(err.message); } }
  else if (act === 'drshare') { const R = drMine().find(x => x.did === a.dataset.id); if (!R) return; const url = CFG.home + '#dr=' + encodeURIComponent(R.did), text = [`Draft against me on TheDesk: ${R.name}.`, `${R.fmt === 'auto' ? 'Team draft' : 'Head-to-head'} · ${R.size === 2 ? 'one on one' : R.size + ' players'} · ${R.days} days${R.fee ? ` · ${dd$(R.fee)} entry, winner takes the pot` : ' · free'}.`, R.code ? `Join code: ${R.code}` : '', 'Desk Dollars are play money, never cash. 21+.'].filter(Boolean).join('\n');
    try { if (navigator.share) { await navigator.share({ title: R.name + ' · TheDesk', text, url }); return; } } catch (err) { if (err && err.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + '\n' + url); toast('Invite copied: paste it anywhere'); } catch (err) { toast('Couldn’t copy the invite'); } }
  else if (act === 'qphold') { const id = a.dataset.id, Q = qpState(); if (!Q) return; QP.base = Q.legs.map(qpLegId); QP.off = 0;
    if (QP.held.some(o => qpLegId(o) === id)) QP.held = QP.held.filter(o => qpLegId(o) !== id); else { const l = Q.legs.find(x => qpLegId(x) === id); if (l) QP.held.push({ k: l.k, mk: l.mk, side: l.side, why: l.why || '', v: l.v }); }
    qpPaint(); }
  else if (act === 'qpwho') { QP.who = a.dataset.v; QP.off = 0; QP.base = []; qpPaint(); }
  else if (act === 'qpsp') { QP.sp = a.dataset.v; QP.off = 0; QP.base = []; qpPaint(); }
  else if (act === 'qpshuf') { QP.off++; qpPaint(); }
  else if (act === 'qpownpick') { const g = slateGameOf(a.dataset.k), Q = qpState(); if (!g || !Q) return; const mk = a.dataset.mk, sd = a.dataset.side, hockey = g.sp === 'nhl', i0 = QP.own.findIndex(l => l.k === g.k && l.mk === mk && l.side === sd);
    if (i0 >= 0) QP.own.splice(i0, 1); else { const clash = l => l.k === g.k && (l.mk === mk || (mk !== 'total' && l.mk !== 'total') || (hockey && (mk === 'spread' || l.mk === 'spread')));
      const out = QP.own.filter(clash); QP.own = QP.own.filter(l => !clash(l)); if (Q.c.rule === 'singles') QP.own = []; QP.own.push({ k: g.k, mk, side: sd });
      if (out.some(l => l.mk !== mk)) toast(hockey && (mk === 'spread' || out.some(l => l.mk === 'spread')) ? 'Hockey parlay: the moneyline plus the total, or the puck line alone' : 'Swapped it: the moneyline or the spread, plus the total'); }
    qpPaint(); }
  else if (act === 'qpownx') { QP.own.splice(+a.dataset.i, 1); qpPaint(); }
  else if (act === 'qpownclear') { QP.own = []; qpPaint(); }
  else if (act === 'qpownall') { QP.ownAll = true; qpPaint(); }
  else if (act === 'qpslip') { const Q = qpState(); if (Q && Q.legs.length) { S.dd = Q.legs.map(l => ({ k: l.k, mk: l.mk, side: l.side, sp: l.sp, price: l.price, pick: l.pick, ...(l.line != null ? { line: l.line } : {}) })); S.ddMode = 'parlay'; store.set('ddslip', S.dd); store.set('ddmode', 'parlay');
      S.ddFrom = Q.X.kind === 'run' ? 'run:' + Q.r.rid : Q.X.kind === 'lg' ? 'lg:' + QP.lg : ''; store.set('ddfrom', S.ddFrom); store.set('ddstake', +(($('#qpStake') || {}).value || Q.X.stake)); qpReset({}); qpPaint(); go('slate', true); toast('On your slip, from ' + Q.X.name + ': change anything, then place it'); } }
  else if (act === 'qpplace') { const P = acctPass(), Q = qpState(); if (!P || !Q || !Q.legs.length || QP.busy) return; if (Q.bad) { toast(Q.bad); return; } const st = Math.round(+(($('#qpStake') || {}).value || 0) * 100) / 100;
    QP.busy = true; qpPaint();
    try { if (Q.X.kind === 'wal') store.set('qpstake', st); const j = await acctApi('/acct/bet', { token: P.token, stake: st, mode: 'parlay', ...Q.X.body, legs: Q.legs.map(l => ({ k: l.k, mk: l.mk, side: l.side })) });
      if (AC.me) { AC.me.wallet = j.wallet; AC.me.bets = [j.bet, ...(AC.me.bets || [])]; if (j.run) AC.me.runs = (AC.me.runs || []).map(r => (r.rid === j.run.rid ? j.run : r)); if (j.entry) AC.me.leagues = (AC.me.leagues || []).map(e => (e.lid === j.entry.lid ? { ...e, bal: j.entry.bal, open: j.entry.open } : e)); if (j.dentry && AC.me.drafts) AC.me.drafts = AC.me.drafts.map(d => (d.did === j.dentry.did ? { ...d, me: { ...d.me, ...j.dentry } } : d)); }
      CX.at = 0; QP.busy = false; const nm = Q.X.name; if (Q.own) QP.own = []; qpReset({}); qpPaint(); render(); toast(`Placed from ${nm}: ${dd$(j.bet.stake)} on ${j.bet.legs.length > 1 ? j.bet.legs.length + ' legs' : 'a single'}, pays ${dd$(j.bet.stake * j.bet.dec)}`); liveTick(); tixBadge();
    } catch (e) { QP.busy = false; qpPaint(); toast(e.message); } }
  else if (act === 'runquit') { const P = acctPass(), r0 = liveRuns().find(r => r.rid === a.dataset.rid); if (!P || !confirmQuit(a, r0 && r0.buyIn ? `Tap again: ${dd$(r0.bal)} back to your wallet` : '')) return; try { const j = await acctApi('/acct/chal/quit', { token: P.token, rid: a.dataset.rid }); if (AC.me) { AC.me.runs = (AC.me.runs || []).map(r => (r.rid === j.run.rid ? j.run : r)); if (j.wallet) AC.me.wallet = j.wallet; } CX.at = 0; viewChallenges(); toast(j.run.cashed != null ? `Quit ${CHN(j.run.cid)}: ${dd$(j.run.cashed)} back in your wallet` : `Quit ${CHN(j.run.cid)}`); } catch (e) { toast(e.message); } }
  else if (act === 'cxf') { const k = a.dataset.k; CX.f[k] = k === 'd' ? +a.dataset.v : a.dataset.v; CX.show = 24; store.set('cxf', CX.f); viewChallenges(); }
  else if (act === 'cxmore') { CX.show += 48; viewChallenges(); }
  else if (act === 'lgopen') { LGX.open = LGX.open === a.dataset.lid ? '' : a.dataset.lid; if (LGX.open) lgOneLoad(LGX.open); viewLeagues(); }
  else if (act === 'lgjoin') { const P = acctPass(); if (!P) { go('me', true); toast('Sign in to join a league'); return; }
    try { const j = await acctApi('/acct/lgs/join', { token: P.token, id: a.dataset.lid }); await acctLoad(); LGX.at = 0; delete LGX.one[a.dataset.lid]; lgsLoad(true); toast(`You’re in ${j.league.name}: ${j.entry.fee ? dd$(j.entry.fee) + ' entry paid, ' : ''}${dd$(j.entry.bal)} to play with`); } catch (e) { toast(e.message); } }
  else if (act === 'lgshare') lgShare(a.dataset.lid);
  else if (act === 'lguse') { S.ddFrom = 'lg:' + a.dataset.lid; store.set('ddfrom', S.ddFrom); go('slate', true); toast('Tap any line on the Slate: the slip bets from your league bankroll'); }
  else if (act === 'lgcancel') { const P = acctPass(); if (!P || !confirmQuit(a)) return; try { const j = await acctApi('/acct/lgs/cancel', { token: P.token, id: a.dataset.lid }); lgsLoad(true); toast(`League cancelled${j.refunded ? `: ${j.refunded} entry fee${j.refunded === 1 ? '' : 's'} refunded` : ''}`); } catch (e) { toast(e.message); } }
  else if (act === 'adtab') { AD.tab = a.dataset.v; store.set('adtab', AD.tab); AD.thread = null; if (AD.tab === 'inbox') AD.inbox = null; if (AD.tab === 'chat') AD.chat = null; viewAdmin(); }
  else if (act === 'adrefresh') { AD.inbox = null; AD.chat = null; AD.thread = null; AD.health = null; AD.hErr = ''; await adLoad(true); toast('Refreshed'); }
  else if (act === 'aduser') adOpenUser(a.dataset.name);
  else if (act === 'adclose') { AD.sel = ''; AD.user = null; document.body.classList.remove('sheet-on'); viewAdmin(); }
  else if (act === 'advip') { try { const j = await adApi('vip', { name: AD.sel, days: +a.dataset.v }); toast(+a.dataset.v ? 'A member for 31 days' : j.whop ? 'Hand grant ended. Their Whop plan still runs' : 'Membership ended'); AD.user = await adApi('user', { name: AD.sel }); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'adwhopfree') { if (!confirm('Free this Whop membership from the account? Its owner can then claim it on their own account.')) return; try { await adApi('whopfree', { name: AD.sel, ...(a.dataset.id ? { id: a.dataset.id } : {}) }); toast('Freed'); AD.user = await adApi('user', { name: AD.sel }); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'adsus') { if (a.dataset.v === '1' && !confirmQuit(a)) return; try { await adApi(a.dataset.v === '1' ? 'suspend' : 'unsuspend', { name: AD.sel }); toast(a.dataset.v === '1' ? 'Suspended, signed out and banned from the chat' : 'Unsuspended'); AD.user = await adApi('user', { name: AD.sel }); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'adcap') { try { const j = await adApi('cap', { name: AD.sel, on: a.dataset.v === '1' }); toast(j.cap ? 'Verified: their record is public with the ✔' : 'Verified badge removed'); AD.user = await adApi('user', { name: AD.sel }); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'prof') go('u=' + encodeURIComponent(a.dataset.name || ''), true);
  else if (act === 'proflink') { const u = profUrl(a.dataset.name || ''); try { await navigator.clipboard.writeText(u); toast('Link copied'); } catch { toast(u); } }
  else if (act === 'pubtoggle') { const P = acctPass(); if (!P || !AC.me) return; const k = a.dataset.k; const on = k === 'pub' ? a.checked : !!AC.me.pub, open = k === 'open' ? a.checked : on && !!AC.me.pubOpen;
    try { const j = await acctApi('/acct/pub', { token: P.token, on, open }); AC.me.pub = j.pub; AC.me.pubOpen = j.open; toast(k === 'pub' ? (j.pub ? 'Your record is public' : 'Your record is private again') : (j.open ? 'Open bets show on your record' : 'Open bets stay hidden until they settle')); } catch (err) { toast(err.message); } viewMe(); }
  else if (act === 'adsignout') { try { const j = await adApi('signout', { name: AD.sel }); toast(`Signed out of ${j.n} device${j.n === 1 ? '' : 's'}`); } catch (e) { toast(e.message); } }
  else if (act === 'addel') { if (!confirmQuit(a)) return; try { await adApi('delete', { name: AD.sel }); toast('Account deleted'); AD.sel = ''; AD.user = null; document.body.classList.remove('sheet-on'); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'admsg') { const n = AD.sel; AD.sel = ''; AD.user = null; document.body.classList.remove('sheet-on'); AD.tab = 'inbox'; try { AD.thread = (await adApi('thread', { name: n })).thread; AD.inbox = AD.inbox || { threads: [] }; } catch (e) { toast(e.message); } viewAdmin(); }
  else if (act === 'adthread') { try { AD.thread = (await adApi('thread', { name: a.dataset.name })).thread; viewAdmin(); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'adthreadx') { AD.thread = null; AD.inbox = null; viewAdmin(); }
  else if (act === 'adchatr') { AD.chat = null; viewAdmin(); }
  else if (act === 'adinvite') { try { const j = await adApi('chat', { sub: 'invite', uses: 25 }); copyText(j.code, `Invite ${j.code} copied (25 uses)`); AD.chat = null; viewAdmin(); } catch (e) { toast(e.message); } }
  else if (act === 'aduninv') { try { await adApi('chat', { sub: 'uninvite', code: a.dataset.code }); AD.chat = null; viewAdmin(); } catch (e) { toast(e.message); } }
  else if (act === 'adcdel') { try { await adApi('chat', { sub: 'del', id: a.dataset.id }); AD.chat = null; viewAdmin(); toast('Deleted'); } catch (e) { toast(e.message); } }
  else if (act === 'adcmute') { try { await adApi('chat', { sub: 'mute', name: a.dataset.name, mins: +a.dataset.mins }); AD.chat = null; viewAdmin(); toast(`${a.dataset.name} muted`); } catch (e) { toast(e.message); } }
  else if (act === 'adcban') { if (!confirmQuit(a)) return; try { await adApi('chat', { sub: 'ban', name: a.dataset.name }); AD.chat = null; viewAdmin(); toast(`${a.dataset.name} banned from the chat`); } catch (e) { toast(e.message); } }
  else if (act === 'adunban') { try { await adApi('chat', { sub: 'unban', name: a.dataset.name }); AD.chat = null; viewAdmin(); } catch (e) { toast(e.message); } }
  else if (act === 'adlgopen') { try { const on = a.getAttribute('aria-pressed') !== 'true'; await adApi('cfg', { lgOpen: on }); toast(on ? 'Members can now open leagues' : 'Only the desk opens leagues'); adLoad(true); } catch (e) { toast(e.message); } }
  else if (act === 'calmo') { S.calM = ymAdd(S.calM || ymOf(deskDay()), +a.dataset.v || 0); S.calD = ''; calPaint(true, `.calnv[data-v="${a.dataset.v}"]`); }
  else if (act === 'calday') { S.calD = a.dataset.d; calPaint('day', `.cd[data-d="${a.dataset.d}"]`); }
  else if (act === 'studio') studioOpen();
  else if (act === 'pwshow') { const i = a.parentElement.querySelector('input'); const on = i.type === 'password'; i.type = on ? 'text' : 'password'; a.textContent = on ? 'Hide' : 'Show'; }
  else if (act === 'ddmode') { S.ddMode = a.dataset.v; store.set('ddmode', S.ddMode); render(); }
  else if (act === 'ddclear') { S.dd = []; store.set('ddslip', S.dd); render(); }
  else if (act === 'ddplace') { const P = acctPass(); if (!P) { AC.open = false; go('me', true); toast('Sign in to get your D$1,000'); return; }
    const st = +(($('#ddStake') || {}).value || 0);
    /* v62 · "I don't know if it's registering a ticket to attach to the challenge": a slip set to bet from a run never quietly falls back to
       the wallet because the account hadn't loaded yet — it loads first; and the toast says where the ticket went */
    if (/^(run|lg):/.test(S.ddFrom || '') && !AC.me) await acctLoad();
    if (/^(run|lg):/.test(S.ddFrom || '') && !fromKey()) { S.ddFrom = ''; store.set('ddfrom', ''); render(); toast('That run or league is over: this slip now bets from your wallet. Tap Place it again to go ahead.'); return; }
    try { const fk = fromKey(), run = fk.startsWith('run:') ? fk.slice(4) : undefined, league = fk.startsWith('lg:') ? fk.slice(3) : undefined, src = run ? CHN((liveRuns().find(r => r.rid === run) || {}).cid) : league ? ((liveLgs().find(g => g.lid === league) || {}).name || 'your league') : 'your wallet'; const j = await acctApi('/acct/bet', { token: P.token, stake: st, mode: S.ddMode, run, league, legs: S.dd.map(l => ({ k: l.k, mk: l.mk, side: l.side })) });
      if (AC.me) { AC.me.wallet = j.wallet; AC.me.bets = [j.bet, ...(AC.me.bets || [])]; if (j.run) AC.me.runs = (AC.me.runs || []).map(r => (r.rid === j.run.rid ? j.run : r)); if (j.entry) AC.me.leagues = (AC.me.leagues || []).map(g => (g.lid === j.entry.lid ? { ...g, bal: j.entry.bal, open: j.entry.open } : g)); } CX.at = 0; LGX.at = 0; LGX.one = {}; S.dd = []; store.set('ddslip', S.dd); store.set('ddstake', st); render(); toast(`Placed${j.bet.mode === 'sgp' ? ' (SGP)' : ''} from ${src}: ${dd$(j.bet.stake)} to win ${dd$(j.bet.toWin)}${run ? ' · follow it on the run card' : ''}`); LB = null; liveTick(); } catch (e) { toast(e.message); } }
  else if (act === 'acmode') { AC.mode = a.dataset.v; viewMe(); }
  else if (act === 'tixtab') { S.tixTab = a.dataset.v === 'graded' ? 'graded' : 'active'; store.set('tixtab', S.tixTab); viewTix(); }
  else if (act === 'aclogout') { const P = acctPass(); store.set('acct', null); AC.me = null; cardLoad(); acctBadge(); viewMe(); if (P) acctApi('/acct/logout', { token: P.token }).catch(() => { }); }
  else if (act === 'tkmark') { const t = ((AC.me && AC.me.tickets) || []).find(x => x.id === a.dataset.id); if (t) { const l = t.legs[+a.dataset.i]; l.res = l.res === a.dataset.v ? null : a.dataset.v; render(); tkSave(t); } }
  else if (act === 'tkdel') { const P = acctPass(); if (P && AC.me) { const ids = String(a.dataset.ids || a.dataset.id).split(',').filter(Boolean); AC.me.tickets = AC.me.tickets.filter(x => !ids.includes(x.id)); render(); ids.forEach(id => acctApi('/acct/del', { token: P.token, id }).catch(e => toast(e.message))); } }
  else if (act === 'trackpick') { const d = a.dataset; tkSave({ id: tid(), ts: Date.now(), title: '', legs: [{ src: 'pick', sp: d.sp, game: d.game, pick: d.pick, price: d.price ? +d.price : null, start: d.start || '' }] }, 'Tracking it — see Your tickets'); }
  else if (act === 'pslipcopy') { copyText(slipText(), 'Slip copied — paste it into your book'); }
  else if (act === 'bf') { const k = a.dataset.k, v = a.dataset.v;
    /* 👑 #1s only and the Forecast chips switch on and off; a strength chip goes back to the desk's colored picks */
    S.bf[k] = a.dataset.tog && String(S.bf[k]) === v ? BF0[k] : k === 'cf' ? (v === TOP_CF ? TOP_CF : +v || 0) : v;
    if (k === 'say' && S.bf.say !== 'top') S.bf.lane = '';
    if (k === 'tier') Object.assign(S.bf, { ch: 'all', cf: 0, say: 'all', lane: '', up: 'all', fav: 'all' });
    store.set('bf', S.bf); S.openGame = ''; render(); }
  else if (act === 'bfscope') { /* from a game's 👑 line: every pick that #1 has in its kind of bet, across the sheet */
    S.bf = { ...S.bf, tier: 'all', bt: 'all', ch: 'all', cf: 0, fc: 'all', up: 'all', fav: 'all', say: 'top', lane: a.dataset.lab || '' }; store.set('bf', S.bf); S.openGame = ''; render();
    const f = $('#v-slate .fs-bar'); if (f) f.scrollIntoView({ block: 'start' }); }
  else if (act === 'bfreset') { S.bf = { ...BF0, view: S.bf.view || 'time' }; store.set('bf', S.bf); render(); }
  else if (act === 'fav') { favToggle(a.dataset.v, a.dataset.k); render(); }
  else if (act === 'favgo') { S.bf = { ...S.bf, tier: 'all', fav: 'on' }; store.set('bf', S.bf); S.openGame = ''; go('slate', true); }
  else if (act === 'gobf') { S.bf = { ...S.bf, ...BF0, tier: a.dataset.tier || 'all', view: 'time' }; store.set('bf', S.bf); S.slateDay = 0; go('slate', true); }
  else if (act === 'ranksp') { S.rankSp = a.dataset.sp; S.rankAll = false; render(); }
  else if (act === 'rankall') { S.rankAll = !S.rankAll; render(); }
  else if (act.startsWith('cotd')) cotdAct(act, S.feed, CAPI()); else if (act.startsWith('bank')) bankLoad().then(m => m.act(act, a, S.feed, CAPI()), () => toast('Check your connection')); else if (act === 'vipkey') vipLoad().then(m => m.act(act, a, CAPI()), () => toast('Check your connection'));
  else if (act === 'castpick') { S.castPick = a.dataset.v || ''; store.set('castpick', S.castPick); viewCast(); window.scrollTo(0, 0); }
  else if (act === 'phk') { S.phK = a.dataset.v || 'all'; viewCast(); }
  else if (act === 'restart') restartApp();
  else if (act === 'chat-leave') { store.set('chat', null); viewChat(); }
  else if (act === 'chat-del') chatMod({ act: 'del', id: a.dataset.id }, () => { CH.list = CH.list.filter(m => m.id !== a.dataset.id); paintChat(); });
  else if (act === 'chat-mute') chatMod({ act: 'mute', name: a.dataset.name, mins: 60 }, () => toast(`${a.dataset.name} is muted for an hour`));
  else if (act === 'chat-ban') chatMod({ act: 'ban', name: a.dataset.name }, () => toast(`${a.dataset.name} is banned`));
  else if (act === 'chat-invite') chatMod({ act: 'invite', uses: 25 }, j => { CH.invite = j.code; const n = $('#chatInv'); if (n) n.innerHTML = `New code: <code>${esc(j.code)}</code> (25 uses)`; });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#howRoot')) { howClose(); return; } if (e.key === 'Escape' && S.guide) closeGuide(); });
/* v67 · the stake keeps every keystroke: a repaint (a leg added, the score refresh after you leave the box) shows what you typed */
document.addEventListener('input', e => { if (e.target.id === 'ddStake') { const v = +e.target.value || 0, dec = ddTicketDec(S.dd, S.ddMode), n = $('#ddPays'); if (n) n.textContent = dd$(v * dec); if (v > 0) store.set('ddstake', v); } });
/* v62 · Quick Pick: the stake moves what it pays and where the run lands */
document.addEventListener('input', e => { if (e.target.id !== 'qpStake') return; const Q = qpState(); if (!Q || !Q.legs.length) return; const v = Math.max(0, +e.target.value || 0), dec = ddTicketDec(Q.legs, 'parlay');
  const a = $('#qpPays'), b = $('#qpAfter'); if (a) a.textContent = dd$(v * dec); if (b) b.textContent = dd$(Q.X.bal - v + v * dec); });
let adT = 0; document.addEventListener('input', e => { const q = e.target.closest('[data-input="adq"]'); if (!q) return; clearTimeout(adT); adT = setTimeout(() => { AD.q = q.value; viewAdmin(); const n = document.querySelector('[data-input="adq"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 200); });
let cxT = 0; document.addEventListener('input', e => { const q = e.target.closest('[data-input="cxq"]'); if (!q) return; clearTimeout(cxT); cxT = setTimeout(() => { CX.f.q = q.value; CX.show = 24; store.set('cxf', CX.f); const pos = q.selectionStart; viewChallenges(); const n = document.querySelector('[data-input="cxq"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) { } } }, 220); });
document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.toggle === 'ghfield') ghPrefSet(d.dataset.rid, 'f', d.open ? '1' : ''); if (d.dataset && d.dataset.toggle === 'qptune') QP.tune = d.open; if (d.dataset && d.dataset.toggle === 'qpfilt') QP.filt = d.open; if (d.classList && d.classList.contains('myinbox')) AC.inboxOpen = d.open; if (d.classList && d.classList.contains('myinbox') && d.open && AC.me && AC.me.inbox && AC.me.inbox.unread) { const P = acctPass(); AC.me.inbox.unread = 0; acctBadge(); if (P) acctApi('/acct/inbox/read', { token: P.token }).catch(() => { }); } }, true);
document.addEventListener('change', async e => { const df = e.target.closest('[data-change="ddfrom"]'); if (df) { S.ddFrom = df.value; store.set('ddfrom', S.ddFrom); render(); return; }
  const qf = e.target.closest('[data-change="qpfch"]'); if (qf) { qpAnchor(qf); QP.f.ch = qf.value || 'all'; QP.off = 0; QP.base = []; QP.filt = true; qpPaint(); return; }
  const cf = e.target.closest('[data-change="cxf"]'); if (cf) { CX.f[cf.dataset.k] = cf.value; CX.show = 24; store.set('cxf', CX.f); viewChallenges(); return; }
  const as = e.target.closest('[data-change="adsort"]'); if (as) { AD.sort = as.value; viewAdmin(); return; }
  const gr = e.target.closest('[data-change="ghrace"]'); if (gr) { gr.blur(); ghPrefSet(gr.dataset.rid, 'v', gr.value); if (ghPref(gr.dataset.rid, 't') === gr.value) ghPrefSet(gr.dataset.rid, 't', ''); runsRepaint(); return; }
  const gt = e.target.closest('[data-change="ghtail"]'); if (gt) { gt.blur(); ghPrefSet(gt.dataset.rid, 't', gt.value); runsRepaint(); return; }
  const rr = e.target.closest('[data-change="runroute"]'); if (rr) { const P = acctPass(); if (!P) return; try { const j = await acctApi('/acct/chal/route', { token: P.token, rid: rr.dataset.rid, route: rr.value }); if (AC.me) AC.me.runs = (AC.me.runs || []).map(r => (r.rid === j.run.rid ? j.run : r)); viewChallenges(); toast(`Route: ${ROUTES[rr.value].name}`); } catch (er) { toast(er.message); } return; } const pm = e.target.closest('[data-act="pmin"]'); if (pm) { S.pf.min = +pm.value; S.pN = P_STEP; store.set('pf', S.pf); render(); return; } const f = e.target.closest('[data-change="bfch"]'); if (f) { S.bf.ch = f.value; store.set('bf', S.bf); S.openGame = ''; render(); return; } const fcf = e.target.closest('[data-change="bfcf"]'); if (fcf) { S.bf.cf = fcf.value === TOP_CF ? TOP_CF : +fcf.value || 0; store.set('bf', S.bf); S.openGame = ''; render(); return; } const t = e.target.closest('[data-change="castpick"]'); if (t) { S.castPick = t.value; store.set('castpick', S.castPick); viewCast(); } });
/* "Restart the app": drop this app's saved copy (its offline files and its service worker) and load the newest version. Nothing you saved is touched. */
async function restartApp() {
  toast('Restarting with the newest version…');
  try { const R = navigator.serviceWorker && navigator.serviceWorker.getRegistrations ? await navigator.serviceWorker.getRegistrations() : []; await Promise.all(R.filter(r => /\/desk\//.test(r.scope)).map(r => r.unregister())); } catch { /* none */ }
  try { const K = window.caches ? await caches.keys() : []; await Promise.all(K.filter(k => /^thedesk-shell/.test(k)).map(k => caches.delete(k))); } catch { /* none */ }
  setTimeout(() => location.replace(location.pathname + '?fresh=' + Date.now() + location.hash), 400);
}
window.addEventListener('popstate', () => go((location.hash || '#today').slice(1), false));
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (d.type === 'go' && d.url) { try { const h = new URL(d.url).hash.slice(1); if (h) go(h, true); } catch (er) { } } });   /* v88 · a tapped alert opens its room */

/* the clocks on sealed slips; when one runs out, ask the desk for the opened slip */
let fast = 0;
setInterval(() => {
  let due = false;
  for (const el of $$('[data-until]')) { const l = +el.dataset.until - Date.now(); el.textContent = left(l); if (l <= 0) due = true; }
  if (due && Date.now() - fast > 30e3) { fast = Date.now(); loadFeed(); }
}, 1000);
setInterval(() => { if (!document.hidden) loadFeed(false, true); }, 120e3);
/* live scores: every 30 s while a game on the page is live, every 60 s otherwise */
(function liveLoop() { const anyLive = Object.values(S.live || {}).some(v => v && v.state === 'in');
  setTimeout(() => { if (!document.hidden) { liveTick(); if (S.tab === 'slate') slateLive();
    /* v62 · a run with a ticket out: the account refreshes every 2 minutes while you watch, so a settled ticket moves the run's bankroll */
    if ((S.tab === 'challenges' || S.tab === 'me' || S.tab === 'tix') && AC.me && (AC.me.bets || []).some(b => b.status === 'open') && Date.now() - (AC.at || 0) > 120e3 && !typing()) acctLoad();
    /* v81 · a draft on (or a room filling): the Leagues tab follows it every 30 seconds — the other side's picks land on their own */
    else if (S.tab === 'leagues' && AC.me && !DRX.form && !typing() && drMine().some(R => R.status === 'draft' || R.status === 'open') && Date.now() - (AC.at || 0) > 25e3) acctLoad(); } liveLoop(); }, anyLive || (S.tab === 'leagues' && drMine().some(R => R.status === 'draft')) ? 30e3 : S.liveAt ? 60e3 : 10e3); })();
setInterval(() => { if (!document.hidden && S.tab === 'slate') loadSlate(); }, 600e3);

/* ── Pull to refresh (Chris, Nov 15: "the pull down refresh is not available yet on the public app"). A home-screen app on iPhone
   has none of its own, so: pull down from the top of any tab, let go past the line, and everything reloads — the card, the slate,
   live scores, your tickets and the leaderboard. */
(function () {
  let y0 = null, dy = 0, busy = false; const TH = 70;
  const ind = document.createElement('div'); ind.className = 'ptr'; ind.setAttribute('aria-hidden', 'true'); ind.innerHTML = '<span class="ptr-ic">↓</span><span class="ptr-t">Pull to refresh</span>'; document.body.appendChild(ind);
  const set = (h, txt, cls) => { ind.style.transform = `translate(-50%, ${Math.min(h, 90) - 56}px)`; ind.style.opacity = String(Math.min(1, h / TH)); if (txt) ind.querySelector('.ptr-t').textContent = txt; ind.querySelector('.ptr-ic').textContent = cls === 'spin' ? '↻' : cls === 'done' ? '✓' : '↓'; ind.className = 'ptr' + (cls ? ' ' + cls : ''); };
  const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
  const skip = t => t && t.closest && t.closest('input, textarea, select, .lenses, .ddslip, .pslipbar, #guideRoot, .wh-track, .chat-log, [data-noptr]');
  addEventListener('touchstart', e => { if (busy || !atTop() || e.touches.length !== 1 || skip(e.target)) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy <= 0 || !atTop()) { set(0); return; } const h = dy * 0.5; set(h, h >= TH ? 'Let go to refresh' : 'Pull to refresh', h >= TH ? 'ready' : ''); }, { passive: true });
  addEventListener('touchend', async () => { if (y0 == null) return; const h = dy * 0.5; y0 = null; if (h < TH || busy) { set(0); return; }
    busy = true; set(TH, 'Refreshing…', 'spin');
    try { await Promise.all([loadFeed(true), loadSlate(), (async () => { try { liveTick(); } catch (e) { } })(), (async () => { try { if (acctPass()) await acctLoad(); LB = null; if (S.tab === 'me') lbLoad(); } catch (e) { } })()]); } catch (e) { }
    render(); set(TH, 'Up to date', 'done'); setTimeout(() => { set(0); busy = false; }, 700); });
})();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { loadFeed(); liveTick(); if (S.tab === 'slate') { loadSlate(); slateLive(); } } });

/* start: last good copy first (instant, works offline), then the live feed */
S.pub = store.get('feed'); S.feed = noHeavy(S.pub); S.slate = store.get('slate');
if (S.slate && !(S.slate.v === 1 && Array.isArray(S.slate.days))) S.slate = null;
chip();
/* v3.3 · where a visitor came from: ?src=x on a bio link (or utm_source), kept from the first tagged visit for 30 days and sent with
   the sign-up, so Admin can count members by platform. Inside Telegram with no tag: "tg". Nothing else about the visitor is kept. */
try { const q = new URLSearchParams(location.search), t = String(q.get('src') || q.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24), had = store.get('src');
  if (t && (!had || Date.now() - (had.t || 0) > 30 * 864e5)) store.set('src', { s: t, t: Date.now() });
  else if (!t && !had && TG && TG.initDataUnsafe && TG.initDataUnsafe.user) store.set('src', { s: 'tg', t: Date.now() }); } catch (e) { /* storage off: fine */ }
/* ?embed=1 · the chat inside the desk's own app: no header, no tabs */
if (/[?&]embed=1/.test(location.search)) document.body.classList.add('embed');
go((() => { try { const sp = TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param; if (sp && TABS.includes(sp)) return sp; if (sp && /^lg_[a-z0-9]{1,24}$/i.test(sp)) return 'lg=' + sp.slice(3); } catch (e) { } return (location.hash || '#today').slice(1); })(), false);
{ const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2500 }) : f => setTimeout(f, 1200); if (!/[?&]fx=0/.test(location.search)) idle(() => fxLoad().catch(() => { })); }
loadFeed(); liveTick(); /* scores straight away off the saved card: live legs shouldn't wait for a new publish or the minute loop */
acctBadge(); acctLoad();
(window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => { loadSlate(); wireLoad(); });
/* v107 · card-first: a first visit opens on the Best 3, never under the install sheet. From the second visit (or right after the first
   tracked pick) a slim pill offers the app; "Not now" twice and it lives behind "Get the app" for good, as the sheet did before. */
const STUDIO = /[?&]studio=1/.test(location.search); if (STUDIO) { if (isOwner()) studioOpen(); else if (acctPass()) STUDIO_WAIT = true; else stripStudio(); }
if (!STUDIO && !document.body.classList.contains('embed')) setTimeout(pillShow, 2600);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* the app works without it */ });
