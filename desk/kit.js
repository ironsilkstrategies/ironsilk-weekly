/* TheDesk · the Social Kit (Dec 1, Chris: "Yeah start all 6", item 11 of the Next Level Kit; and the same morning: our social
   visuals "need to get stylings comparable to that SRO visual").
   One tap makes the whole day's set from the card, in the Status Report's look (Noah's SRO No. 3):
     · a 9:16 story (1080×1920), a 4:5 feed post (1080×1350) and a square for the Telegram channel and lounge (1080×1080)
     · the page: near-black with the faint drafting grid, a gold glow top right and a green one bottom left, the gold foil bar across
       the top; Archivo Black headlines stacked white, gold, green; IBM Plex Mono kickers spaced wide; dark slips with thin rules, a
       confidence ring notched at the desk's bar, the cast's die-struck chips (the app's own insignia.js), outlined result stamps,
       the felt panel for the Character of the Day, and the outlined address stamp
     · the same tokens as the daily video (autopilot/motion.mjs), so the posts and the video read as one set
   Sealed stays sealed. The kit reads the PUBLIC page only (the same picks.json the public app reads), and seals again on top of it:
   a pick the page hides stays a gold seal with its opening time, and once the beta is over any pick more than the unlock window
   (30 minutes) before its start is drawn sealed even if its words are present. The Character of the Day shows its name and week,
   never its picks. Every image carries 21+ · 1-800-MY-RESET. No logos, no player photos, no "lock" or "guaranteed".
   The kit only makes pictures and words: it posts nothing. Sharing goes through the phone's own share sheet, saving, or copying.
   Pure parts (dayOf, captions, draw) run anywhere a Canvas 2D context exists; open() is the page (kit.html). */
import { chipSvg } from './insignia.js?v=1';
import { BAR } from './card.js?v=16';
import { PAUSED } from './pause.js?v=1';

export { BAR };
export const SIZES = { story: [1080, 1920], feed: [1080, 1350], square: [1080, 1080] };
export const KINDS = ['story', 'feed', 'square'];
export const LEGAL = '21+ · FOR ENTERTAINMENT · 1-800-MY-RESET';
export const SITE = 'IRONSILKWEEKLY.COM/DESK';
export const APP_URL = 'https://ironsilkweekly.com/desk/';
const FEEDS = ['public/picks.json', 'https://raw.githubusercontent.com/ironsilkstrategies/ironsilk-weekly-site/main/public/picks.json'];

/* ── the SRO palette (the same values as autopilot/motion.mjs) ── */
export const C = { bg: '#0A0D12', card: '#10151D', card2: '#141B26', rule: '#243042', rule2: '#2E3B50', ink: '#F2F4F8', soft: '#C9D2DE', mute: '#8D9AAE', dim: '#5B6678',
  gold: '#F2C94C', gold2: '#C9A227', goldHi: '#FFE8A3', green: '#3DDC84', green2: '#22B864', felt: '#123A26', felt2: '#0A2117', loss: '#FF6B5B', push: '#8D9AAE' };
export const F_DISPLAY = 'KitDisplay', F_MONO = 'KitMono';
const LG = { nfl: 'NFL', nba: 'NBA', nhl: 'NHL', mlb: 'MLB', ncaaf: 'CFB', ncaab: 'CBB' };
/* team nicknames for the pro leagues (the public app's own list); college teams keep their short names */
const NICK = {
  nfl: 'ARI Cardinals,ATL Falcons,BAL Ravens,BUF Bills,CAR Panthers,CHI Bears,CIN Bengals,CLE Browns,DAL Cowboys,DEN Broncos,DET Lions,GB Packers,HOU Texans,IND Colts,JAX Jaguars,KC Chiefs,LAC Chargers,LAR Rams,LV Raiders,MIA Dolphins,MIN Vikings,NE Patriots,NO Saints,NYG Giants,NYJ Jets,PHI Eagles,PIT Steelers,SEA Seahawks,SF 49ers,TB Buccaneers,TEN Titans,WSH Commanders',
  nba: 'ATL Hawks,BKN Nets,BOS Celtics,CHA Hornets,CHI Bulls,CLE Cavaliers,DAL Mavericks,DEN Nuggets,DET Pistons,GS Warriors,HOU Rockets,IND Pacers,LAC Clippers,LAL Lakers,MEM Grizzlies,MIA Heat,MIL Bucks,MIN Timberwolves,NO Pelicans,NY Knicks,OKC Thunder,ORL Magic,PHI 76ers,PHX Suns,POR Trail Blazers,SA Spurs,SAC Kings,TOR Raptors,UTAH Jazz,WSH Wizards',
  nhl: 'ANA Ducks,BOS Bruins,BUF Sabres,CAR Hurricanes,CBJ Blue Jackets,CGY Flames,CHI Blackhawks,COL Avalanche,DAL Stars,DET Red Wings,EDM Oilers,FLA Panthers,LA Kings,MIN Wild,MTL Canadiens,NJ Devils,NSH Predators,NYI Islanders,NYR Rangers,OTT Senators,PHI Flyers,PIT Penguins,SEA Kraken,SJ Sharks,STL Blues,TB Lightning,TOR Maple Leafs,UTA Mammoth,VAN Canucks,VGK Golden Knights,WPG Jets,WSH Capitals'
};
const ALIAS = {
  mlb: { CHW: 'CWS', ARI: 'AZ', OAK: 'ATH', WAS: 'WSH' },
  nfl: { WAS: 'WSH', JAC: 'JAX', LA: 'LAR', LVR: 'LV', OAK: 'LV', ARZ: 'ARI' },
  nhl: { LAK: 'LA', NJD: 'NJ', SJS: 'SJ', TBL: 'TB', VEG: 'VGK', LV: 'VGK', MON: 'MTL', UTAH: 'UTA', WAS: 'WSH' },
  nba: { GSW: 'GS', NYK: 'NY', NOP: 'NO', SAS: 'SA', UTA: 'UTAH', WAS: 'WSH', BRK: 'BKN', PHO: 'PHX', CHO: 'CHA' }
};
const NAMES = {}; for (const [sp, list] of Object.entries(NICK)) NAMES[sp] = Object.fromEntries(list.split(',').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; }));
export const team = (sp, a) => { a = String(a || '').trim(); const up = a.toUpperCase(), N = NAMES[sp] || {}; return N[(ALIAS[sp] || {})[up] || up] || a; };

/* ── numbers and times ── */
const MINUS = '−';
export const odds = p => { p = Math.round(+p); return Number.isFinite(p) && Math.abs(p) >= 100 ? (p > 0 ? '+' + p : MINUS + Math.abs(p)) : ''; };
export const unitsWon = p => { p = +p; return !Number.isFinite(p) || Math.abs(p) < 100 ? 0 : p > 0 ? p / 100 : 100 / Math.abs(p); };
const signed = (u, d = 2) => (u >= 0 ? '+' : MINUS) + Math.abs(u).toFixed(d);
export const clock = ms => { try { return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }); } catch (e) { return ''; } };
/* the desk's day rolls over at 5 AM Central, the same as the daily video */
export const deskDay = now => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date((now || Date.now()) - 5 * 36e5));
const dayTxt = (d, o) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });

/* ── one pick, sealed or open (the seal is the kit's own, on top of the public page's) ── */
export function isSealed(x, F, now) {
  if (!x || x.hidden || !String(x.pick || '').trim()) return true;
  const graded = x.hit === true || x.hit === false || !!x.push; if (graded) return false;
  if (F && F.beta === true) return false;   /* the open beta: the public page shows every pick to everyone */
  const s = Date.parse(x.start || ''), win = (Number.isFinite(+(F && F.unlockMin)) ? +F.unlockMin : 30) * 60e3;
  /* Dec 25 · a Best 3 pick can open earlier, the moment its video posts: the page then says when (unlockAt) and shows it */
  const u = typeof x.unlockAt === 'number' ? x.unlockAt : Date.parse(x.unlockAt || ''); if (Number.isFinite(u) && Number.isFinite(s) && u < s - win && now >= u) return false;
  return !Number.isFinite(s) || now < s - win;
}
function label(x) {
  const p = String(x.pick || '').trim(); let m;
  if ((m = p.match(/^(Over|Under)\s+([\d.]+)$/i))) return `${/over/i.test(m[1]) ? 'Over' : 'Under'} ${m[2]}`;
  if ((m = p.match(/^(\S+)\s+ML$/i))) return `${team(x.sp, m[1])} ML`;
  if ((m = p.match(/^(\S+)\s+([+-])(\d+(?:\.\d+)?)$/))) return `${team(x.sp, m[1])} ${m[2] === '+' ? '+' : MINUS}${m[3]}`;
  return p.replace(/-(?=\d)/g, MINUS);
}
const matchup = x => { const [a, h] = String(x.game || '').split('@'); return a && h ? `${team(x.sp, a)} at ${team(x.sp, h)}` : ''; };
export function pickOf(x, i, F, now) {
  const roster = (F && F.characters) || [], sp = x.sp || '', lg = LG[sp] || String(sp).toUpperCase();
  const start = Date.parse(x.start || ''), win = (Number.isFinite(+(F && F.unlockMin)) ? +F.unlockMin : 30) * 60e3;
  if (isSealed(x, F, now)) { const u = typeof x.unlockAt === 'number' ? x.unlockAt : Date.parse(x.unlockAt || ''), opens = Number.isFinite(u) ? u : Number.isFinite(start) ? start - win : null;
    return { i, sealed: true, sp, lg, opens, opensTxt: opens ? clock(opens) : '', timeTxt: Number.isFinite(start) ? clock(start) : '' }; }
  const calls = (x.calls || []).filter(c => c && c.who), w = calls.filter(c => c.with), a = calls.filter(c => !c.with);
  const byV = v => roster.find(r => r.v === v), cast = w.slice().sort((p, q) => (q.p || 0) - (p.p || 0)).map(c => byV(c.v) || { v: c.v, name: c.who, color: '#8A8272' });
  const res = x.push ? 'P' : x.hit === true ? 'W' : x.hit === false ? 'L' : null, priced = Number.isFinite(+x.price) && Math.abs(+x.price) >= 100;
  return { i, sealed: false, sp, lg, label: label(x), price: priced ? +x.price : null, oddsTxt: priced ? odds(x.price) : '', game: matchup(x) || String(x.game || ''),
    timeTxt: Number.isFinite(start) ? clock(start) : '', p: Number.isFinite(+x.p) ? +x.p : null, spot: !!(x.seat && x.seat.lab), w: w.length, a: a.length, cast, res,
    units: res === 'W' ? unitsWon(x.price) : res === 'L' ? -1 : res === 'P' ? 0 : null };
}

/* ── the day: today's card (sealed or open), or the last graded card (the receipts) ── */
export function dayOf(F, now) {
  now = now || Date.now(); if (!F) return null; const today = deskDay(now), T = F.today;
  let card = T && T.d === today && (T.picks || []).length ? { d: T.d, picks: T.picks, last: false } : null;
  if (!card) { const H = T && (T.picks || []).length ? T : (F.history || []).find(h => (h.picks || []).length); if (H) card = { d: H.d, picks: H.picks, last: true }; }
  if (!card) return null;
  const picks = card.picks.slice(0, 3).map((x, i) => pickOf(x, i, F, now)), open = picks.filter(p => !p.sealed), graded = open.filter(p => p.res);
  const state = !open.length ? 'sealed' : graded.length === picks.length ? 'graded' : open.length === picks.length ? 'open' : 'mixed';
  const tally = { w: graded.filter(p => p.res === 'W').length, l: graded.filter(p => p.res === 'L').length, p: graded.filter(p => p.res === 'P').length, u: graded.reduce((s, p) => s + (p.units || 0), 0) };
  const firstOpen = picks.filter(p => p.sealed && p.opens && p.opens > now).sort((a, b) => a.opens - b.opens)[0] || null;
  const R = F.record || {}, roster = F.characters || [], cd = F.cotd;
  const cotd = cd && cd.name && (cd.d === card.d || cd.d === today) ? { name: cd.name, v: cd.v, c: roster.find(r => r.v === cd.v) || { v: cd.v, name: cd.name, color: C.gold }, week: cd.week || null } : null;
  return { d: card.d, last: card.last, today, beta: F.beta === true, unlockMin: Number.isFinite(+F.unlockMin) ? +F.unlockMin : 30, picks, state, tally, firstOpen,
    record: Number.isFinite(+R.w) && Number.isFinite(+R.l) ? { w: +R.w, l: +R.l, pu: +R.pu || 0, first: R.first || '' } : null, cotd,
    wd: dayTxt(card.d, { weekday: 'long' }), dateTxt: dayTxt(card.d, { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', ' ·').toUpperCase(),
    cast: roster.filter(r => r && r.v) };
}

/* the words on top of each picture: headline (three stacked lines), kicker, and the rail under it */
export function headline(D) {
  if (D.state === 'sealed') return { lines: [D.last ? 'THE CARD' : 'TODAY’S CARD', 'IS SEALED.', D.firstOpen ? `OPENS ${D.firstOpen.opensTxt.replace(/\s/g, ' ')}.` : 'OPENS SOON.'],
    kicker: `${D.last ? D.wd.toUpperCase() + '’S' : 'TODAY’S'} BEST ${D.picks.length} · FREE ${D.unlockMin}+ MIN BEFORE EACH GAME`, tone: [C.ink, C.gold, C.green] };
  if (D.state === 'graded') { const t = D.tally, up = t.u >= 0;
    return { lines: [D.wd.toUpperCase(), `WENT ${t.w}–${t.l}${t.p ? '–' + t.p : ''}.`, `${signed(t.u)} UNITS.`], kicker: `THE RECEIPTS · ${D.dateTxt}`, tone: [C.ink, C.gold, up ? C.green : C.loss] }; }
  const n = D.picks.filter(p => !p.sealed && !p.res).length;
  return { lines: ['WATCH IT.', 'TAIL IT.', 'BACK IT.'], kicker: `TODAY’S BEST ${D.picks.length} · ${n ? n + ' OPEN NOW' : 'IN PLAY'}`, tone: [C.ink, C.gold, C.green] };
}

/* ── the words for each outlet (the picture never says more than these, and these never say a sealed pick) ── */
export function captions(D, url) {
  url = url || APP_URL; if (!D) return null; const H = headline(D);
  const mk = r => (r === 'W' ? '✅' : r === 'L' ? '❌' : r === 'P' ? '➖' : '▫️');
  const line = p => p.sealed ? `🔒 ${p.lg} · sealed${p.opensTxt ? ', opens ' + p.opensTxt + ' CT' : ''}`
    : `${mk(p.res)} ${p.label}${p.oddsTxt ? ' (' + p.oddsTxt + ')' : ''}${p.game ? ' · ' + p.game : ''}${!p.res && p.timeTxt ? ', ' + p.timeTxt + ' CT' : ''}${p.res === 'W' ? ' · ' + signed(p.units) + 'u' : ''}`;
  const top = D.state === 'sealed' ? `🎴 ${D.last ? 'The' : 'Today’s'} Best ${D.picks.length} is posted. Each pick opens at least ${D.unlockMin} minutes before its game, free on TheDesk.`
    : D.state === 'graded' ? `🧾 ${D.wd}’s card went ${D.tally.w}–${D.tally.l}${D.tally.p ? '–' + D.tally.p : ''}, ${signed(D.tally.u)} units. Every pick was posted before the games and graded at the final.`
      : `🎴 Today’s Best ${D.picks.length}. Watch it, tail it, back it.`;
  const rec = D.record ? `📊 On the record: ${D.record.w}–${D.record.l}${D.record.pu ? '–' + D.record.pu : ''}` : '';
  const cotd = D.cotd ? `🏆 Character of the Day: ${D.cotd.name}${D.cotd.week ? ` (${D.cotd.week.w}–${D.cotd.week.l} this week)` : ''}, free with an account` : '';
  const legal = '21+ · For entertainment · 1-800-MY-RESET';
  const body = [top, '', ...D.picks.map(line), '', rec, cotd].filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i < a.length - 1));
  const tg = [...body, '', `📲 ${url}`, legal].join('\n').replace(/\n{3,}/g, '\n\n');
  const fb = tg;
  const story = [H.lines.join(' ').replace(/\u00a0/g, ' '), `📲 ${url.replace(/^https?:\/\//, '').replace(/\/$/, '')}`, legal].join('\n');
  return { tg, fb, story };
}

/* ── the drawing kit (plain Canvas 2D, so the browser and the sample renderer draw the same thing) ── */
const font = (ctx, fam, px, wt) => { ctx.font = `${wt || 400} ${px}px "${fam}"`; };
const rr = (ctx, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
const tracked = (ctx, s, sp) => { let w = 0; for (const ch of s) w += ctx.measureText(ch).width + sp; return Math.max(0, w - sp); };
/* letter-spaced text drawn a character at a time (mono kickers): align 'left' | 'right' | 'center' */
function spaced(ctx, s, x, y, sp, align) { s = String(s); const w = tracked(ctx, s, sp); let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x; ctx.textAlign = 'left';
  for (const ch of s) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + sp; } return w; }
/* fit one line by shrinking the font: returns the size used */
function fitPx(ctx, s, fam, px, wt, maxW, minPx) { let p = px; font(ctx, fam, p, wt); while (p > minPx && ctx.measureText(s).width > maxW) { p -= 2; font(ctx, fam, p, wt); } return p; }
const clip = (ctx, s, maxW) => { s = String(s); if (ctx.measureText(s).width <= maxW) return s; while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s.trimEnd() + '…'; };
const glow = (ctx, x, y, r, rgb, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.28})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const foilGrad = (ctx, x0, x1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, C.gold2); g.addColorStop(0.55, C.gold); g.addColorStop(0.8, C.goldHi); g.addColorStop(1, C.gold); return g; };

/* the page that stays put: ground, grid, glows, foil bar, header and rule */
function page(ctx, W, H, D, s, A) {
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const vg = ctx.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(18,58,38,0)'); vg.addColorStop(1, 'rgba(18,58,38,0.22)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.035)'; const step = Math.round(72 * s);
  for (let x = Math.round(36 * s); x < W; x += step) ctx.fillRect(x, 0, 1, H);
  for (let y = Math.round(36 * s); y < H; y += step) ctx.fillRect(0, y, W, 1);
  glow(ctx, W * 0.92, H * 0.04, 760 * s, '242,201,76', 0.22); glow(ctx, W * 0.04, H * 0.97, 900 * s, '61,220,132', 0.17);
  ctx.fillStyle = foilGrad(ctx, 0, W); ctx.fillRect(0, 0, W, Math.round(14 * s));
  /* header */
  const hx = 72, hy = Math.round(60 * s), bs = Math.round(92 * s);
  if (A && A.badge) { ctx.save(); ctx.shadowColor = 'rgba(242,201,76,0.35)'; ctx.shadowBlur = 24 * s; ctx.drawImage(A.badge, hx, hy, bs, bs); ctx.restore(); }
  else { ctx.fillStyle = foilGrad(ctx, hx, hx + bs); ctx.beginPath(); ctx.arc(hx + bs / 2, hy + bs / 2, bs / 2, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = C.ink; ctx.textBaseline = 'alphabetic'; font(ctx, F_DISPLAY, Math.round(44 * s)); ctx.textAlign = 'left'; ctx.fillText('THEDESK', hx + bs + 22, hy + bs * 0.52);
  ctx.fillStyle = C.mute; font(ctx, F_MONO, Math.round(19 * s), 500); spaced(ctx, 'PICKS / ANALYSIS / EDGE', hx + bs + 24, hy + bs * 0.86, 5 * s);
  ctx.fillStyle = C.gold; font(ctx, F_MONO, Math.round(24 * s), 600); spaced(ctx, D.dateTxt, W - 72, hy + bs * 0.52, 5 * s, 'right');
  if (D.record) { ctx.fillStyle = C.mute; font(ctx, F_MONO, Math.round(19 * s), 500); spaced(ctx, `ON THE RECORD ${D.record.w}–${D.record.l}`, W - 72, hy + bs * 0.86, 4 * s, 'right'); }
  ctx.fillStyle = C.rule; ctx.fillRect(72, hy + bs + Math.round(28 * s), W - 144, 2);
  return hy + bs + Math.round(28 * s);
}
/* the stacked three-color headline; returns the baseline of its last line */
function bigLines(ctx, H, x, y, px, lh, maxW, inline) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (inline) { /* one line, the three parts in their colors (the square) */
    const parts = H.lines; let p = px; const all = () => parts.join(' ');
    p = fitPx(ctx, all(), F_DISPLAY, px, 400, maxW, 40); let cx = x;
    parts.forEach((t, i) => { ctx.fillStyle = H.tone[i]; ctx.fillText(t, cx, y); cx += ctx.measureText(t + ' ').width; }); return y; }
  let by = y; const p = Math.min(...H.lines.map(t => fitPx(ctx, t, F_DISPLAY, px, 400, maxW, 56))); font(ctx, F_DISPLAY, p);
  H.lines.forEach((t, i) => { by = y + i * p * lh; ctx.fillStyle = H.tone[i]; ctx.fillText(t, x, by); }); return by;
}
function kicker(ctx, s, x, y, px, sp) { ctx.fillStyle = C.gold; font(ctx, F_MONO, px, 600); ctx.textBaseline = 'alphabetic'; return spaced(ctx, s, x, y, sp); }
/* a chip, drawn from its rasterised insignia (or a plain coin in the character's color) */
function chipAt(ctx, A, c, x, y, d) {
  const img = A && A.chips && c && A.chips.get(c.v);
  if (img) { ctx.drawImage(img, x, y, d, d); return; }
  const col = /^#[0-9a-f]{6}$/i.test(String(c && c.color)) ? c.color : C.gold;
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = Math.max(1.5, d * 0.05); ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d * 0.36, 0, Math.PI * 2); ctx.stroke();
}
/* the confidence ring with its notch at the desk's bar. v162 · Dec 27: a pick from one of the four spots shows how often that spot has hit,
   so it's drawn in gold with no notch and says SPOT */
function ring(ctx, cx, cy, r, p, lw, faded, spot) {
  ctx.save(); ctx.globalAlpha = faded ? 0.35 : 1; ctx.lineCap = 'round';
  ctx.strokeStyle = C.rule; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  if (p != null) { const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * Math.max(0.02, Math.min(1, p)); const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    if (spot || p >= BAR) { g.addColorStop(0, C.goldHi); g.addColorStop(0.5, C.gold); g.addColorStop(1, C.gold2); } else { g.addColorStop(0, '#B8A46A'); g.addColorStop(1, '#7E6D3E'); }
    ctx.strokeStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke(); }
  if (!spot) { const an = -Math.PI / 2 + Math.PI * 2 * BAR; ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(2, lw * 0.22); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * (r - lw * 0.9), cy + Math.sin(an) * (r - lw * 0.9)); ctx.lineTo(cx + Math.cos(an) * (r + lw * 0.9), cy + Math.sin(an) * (r + lw * 0.9)); ctx.stroke(); }
  if (!faded) { ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; font(ctx, F_DISPLAY, Math.round(r * 0.56));
  ctx.fillText(p != null ? Math.round(p * 100) + '%' : '—', cx, cy + r * 0.16); ctx.fillStyle = C.mute; font(ctx, F_MONO, Math.max(11, Math.round(r * 0.2)), 600); ctx.fillText(spot ? 'SPOT' : 'CONF', cx, cy + r * 0.48); }
  ctx.restore();
}
/* the outlined stamp (results, and the address) */
function stamp(ctx, text, cx, cy, px, col, rot, fill) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate((rot || 0) * Math.PI / 180); font(ctx, F_DISPLAY, px); const w = ctx.measureText(text).width + px * 0.9, h = px * 1.45;
  if (fill) { ctx.fillStyle = fill; rr(ctx, -w / 2, -h / 2, w, h, px * 0.22); ctx.fill(); }
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(3, px * 0.09); rr(ctx, -w / 2, -h / 2, w, h, px * 0.22); ctx.stroke();
  ctx.lineWidth = Math.max(1, px * 0.03); ctx.globalAlpha = 0.55; rr(ctx, -w / 2 + px * 0.16, -h / 2 + px * 0.16, w - px * 0.32, h - px * 0.32, px * 0.12); ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, px * 0.04); ctx.restore(); ctx.textBaseline = 'alphabetic';
}
/* the gold seal over a sealed pick: foil, milled rim, a padlock struck in */
function seal(ctx, cx, cy, r) {
  ctx.save(); const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); g.addColorStop(0, '#FFF6CF'); g.addColorStop(0.35, C.gold); g.addColorStop(0.75, '#B8862A'); g.addColorStop(1, '#7A5718');
  ctx.shadowColor = 'rgba(242,201,76,0.45)'; ctx.shadowBlur = r * 0.6; ctx.fillStyle = g; ctx.beginPath();
  const teeth = 28; for (let k = 0; k <= teeth * 2; k++) { const a = (k / (teeth * 2)) * Math.PI * 2, rad = k % 2 ? r * 0.94 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(80,55,10,0.55)'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2); ctx.stroke();
  /* the padlock */
  const lw = r * 0.62, lh = r * 0.46, lx = cx - lw / 2, ly = cy - lh * 0.18; ctx.fillStyle = '#3A2A08'; rr(ctx, lx, ly, lw, lh, r * 0.08); ctx.fill();
  ctx.strokeStyle = '#3A2A08'; ctx.lineWidth = r * 0.11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, ly, lw * 0.3, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(cx, ly + lh * 0.45, r * 0.07, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function pill(ctx, s, x, y, px, col) { font(ctx, F_MONO, px, 600); const w = tracked(ctx, s, px * 0.18) + px * 1.3, h = px * 1.75;
  ctx.fillStyle = 'rgba(242,201,76,0.10)'; rr(ctx, x, y - h * 0.7, w, h, h / 2); ctx.fill(); ctx.strokeStyle = 'rgba(242,201,76,0.45)'; ctx.lineWidth = 1.5; rr(ctx, x, y - h * 0.7, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = col || C.gold; spaced(ctx, s, x + px * 0.65, y, px * 0.18); return w; }

/* one slip: x, y, w, h and a scale k for the type (1 = the story) */
function slip(ctx, A, p, x, y, w, h, k) {
  const acc = p.sealed ? C.gold2 : p.res === 'W' ? C.green : p.res === 'L' ? C.loss : p.res === 'P' ? C.push : C.gold, pad = Math.round(36 * k);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 30 * k; ctx.shadowOffsetY = 10 * k;
  const bg = ctx.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, p.sealed ? '#13171E' : C.card2); bg.addColorStop(1, C.card); ctx.fillStyle = bg; rr(ctx, x, y, w, h, 24 * k); ctx.fill(); ctx.restore();
  ctx.save(); rr(ctx, x, y, w, h, 24 * k); ctx.clip();
  if (!p.sealed && !p.res) { const sh = ctx.createLinearGradient(x, y, x + w * 0.6, y + h); sh.addColorStop(0, 'rgba(242,201,76,0.12)'); sh.addColorStop(1, 'rgba(242,201,76,0)'); ctx.fillStyle = sh; ctx.fillRect(x, y, w, h); }
  if (p.res === 'W') { const sh = ctx.createLinearGradient(x + w, y, x + w * 0.45, y + h); sh.addColorStop(0, 'rgba(61,220,132,0.10)'); sh.addColorStop(1, 'rgba(61,220,132,0)'); ctx.fillStyle = sh; ctx.fillRect(x, y, w, h); }
  ctx.fillStyle = acc; ctx.fillRect(x, y, Math.round(9 * k), h); ctx.restore();
  ctx.strokeStyle = p.sealed ? 'rgba(242,201,76,0.45)' : C.rule; ctx.lineWidth = 2; if (p.sealed && ctx.setLineDash) ctx.setLineDash([10 * k, 8 * k]); rr(ctx, x + 1, y + 1, w - 2, h - 2, 24 * k); ctx.stroke(); if (ctx.setLineDash) ctx.setLineDash([]);
  const lx = x + pad + Math.round(8 * k), rx = x + w - pad, ringR = Math.round(Math.min(64 * k, h * 0.3)), rcx = rx - ringR, rcy = y + h / 2;
  const textW = rcx - ringR - lx - 30 * k;
  /* row one: the number, the league, then the game and its time (a sealed pick shows its league and time only) */
  const r1 = y + Math.round(50 * k); ctx.fillStyle = C.gold; font(ctx, F_MONO, Math.round(26 * k), 600); const nw = spaced(ctx, String(p.i + 1).padStart(2, '0'), lx, r1, 3 * k);
  const pw = pill(ctx, p.lg, lx + nw + 16 * k, r1, Math.round(19 * k)), mx = lx + nw + 16 * k + pw + 16 * k;
  ctx.fillStyle = C.mute; font(ctx, F_MONO, Math.round(20 * k), 500);
  const meta = p.sealed ? (p.timeTxt ? `STARTS ${p.timeTxt} CT` : '') : (p.game ? p.game.toUpperCase() : '') + (!p.res && p.timeTxt ? ` · ${p.timeTxt} CT` : '');
  if (meta) spaced(ctx, clip(ctx, meta, rx - (p.sealed ? 0 : ringR * 2 + 20 * k) - mx), mx, r1, 1.5 * k);
  const r2 = y + Math.round(h * 0.62);
  if (p.sealed) {
    seal(ctx, rcx, rcy, ringR * 1.05);
    ctx.fillStyle = C.soft; font(ctx, F_DISPLAY, Math.round(64 * k)); ctx.textAlign = 'left'; ctx.fillText('SEALED', lx, r2);
    const sw = ctx.measureText('SEALED ').width; /* the redaction bars where the pick would be */
    ctx.fillStyle = 'rgba(242,201,76,0.10)'; rr(ctx, lx + sw + 6 * k, r2 - 44 * k, Math.max(0, textW - sw - 6 * k) * 0.62, 40 * k, 8 * k); ctx.fill();
    ctx.fillStyle = 'rgba(242,201,76,0.06)'; rr(ctx, lx + sw + 6 * k + Math.max(0, textW - sw - 6 * k) * 0.66, r2 - 44 * k, Math.max(0, textW - sw - 6 * k) * 0.3, 40 * k, 8 * k); ctx.fill();
    ctx.fillStyle = C.gold; font(ctx, F_MONO, Math.round(23 * k), 600); spaced(ctx, p.opensTxt ? `OPENS ${p.opensTxt} CT` : 'OPENS BEFORE THE GAME', lx, y + h - Math.round(30 * k), 3 * k);
    return;
  }
  /* row two: the pick, then its price in gold */
  const px = fitPx(ctx, p.label + (p.oddsTxt ? '  ' + p.oddsTxt : ''), F_DISPLAY, Math.round(66 * k), 400, textW, Math.round(32 * k));
  ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.fillText(p.label, lx, r2);
  if (p.oddsTxt) { const lw2 = ctx.measureText(p.label + ' ').width; ctx.fillStyle = C.gold; font(ctx, F_DISPLAY, Math.round(px * 0.7)); ctx.fillText(p.oddsTxt, lx + lw2 + 6 * k, r2); }
  /* row three: the cast with it */
  const cd = Math.round(36 * k), cy2 = y + h - Math.round(24 * k) - cd, step = cd - 9 * k, show = p.cast.slice(0, 7);
  show.forEach((c, j) => chipAt(ctx, A, c, lx + j * step, cy2, cd));
  ctx.fillStyle = C.soft; font(ctx, F_MONO, Math.round(18 * k), 600);
  spaced(ctx, `${p.w} WITH · ${p.a} AGAINST`, lx + (show.length ? (show.length - 1) * step + cd + 16 * k : 0), cy2 + cd * 0.66, 2.5 * k);
  ring(ctx, rcx, rcy, ringR, p.p, Math.round(12 * k), !!p.res, p.spot);
  if (p.res) { const t = p.res === 'W' ? `WIN ${signed(p.units)}U` : p.res === 'L' ? 'LOSS' : 'PUSH', col = p.res === 'W' ? C.green : p.res === 'L' ? C.loss : C.push;
    let sp = Math.round(40 * k); while (sp > 16 && measureStamp(ctx, t, sp) > ringR * 3.3) sp -= 2;
    stamp(ctx, t, rcx - ringR * 0.45, rcy, sp, col, -8, 'rgba(10,13,18,0.86)'); }
}
/* the felt panel: the Character of the Day (name and week only) */
function cotdPanel(ctx, A, D, x, y, w, h, k) {
  const c = D.cotd; ctx.save(); const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, C.felt); g.addColorStop(1, C.felt2); ctx.fillStyle = g; rr(ctx, x, y, w, h, 26 * k); ctx.fill();
  rr(ctx, x, y, w, h, 26 * k); ctx.clip(); glow(ctx, x + w * 0.85, y, h * 1.6, '242,201,76', 0.16); ctx.restore();
  ctx.strokeStyle = 'rgba(242,201,76,0.40)'; ctx.lineWidth = 2; rr(ctx, x + 1, y + 1, w - 2, h - 2, 26 * k); ctx.stroke();
  const d = Math.round(h * 0.7), cx = x + Math.round(28 * k); chipAt(ctx, A, c.c, cx, y + (h - d) / 2, d);
  const tx = cx + d + Math.round(26 * k); ctx.fillStyle = C.gold; font(ctx, F_MONO, Math.round(20 * k), 600); spaced(ctx, 'CHARACTER OF THE DAY', tx, y + h * 0.34, 4 * k);
  ctx.fillStyle = C.ink; fitPx(ctx, c.name.toUpperCase(), F_DISPLAY, Math.round(52 * k), 400, w - (tx - x) - 30 * k, 28); ctx.textAlign = 'left'; ctx.fillText(c.name.toUpperCase(), tx, y + h * 0.66);
  ctx.fillStyle = C.soft; font(ctx, F_MONO, Math.round(18 * k), 500);
  spaced(ctx, `${c.week ? c.week.w + '–' + c.week.l + ' THIS WEEK · ' : ''}FREE WITH AN ACCOUNT`, tx, y + h * 0.86, 2.5 * k);
}
/* the foot: the address stamp and the 21+ line (stacked and centred, or one row on the square) */
function foot(ctx, W, y, k, row) {
  const px = Math.round(30 * k);
  if (row) { stamp(ctx, SITE, 72 + measureStamp(ctx, SITE, px) / 2, y, px, C.gold, -2);
    ctx.fillStyle = C.mute; font(ctx, F_MONO, Math.round(17 * k), 500); spaced(ctx, LEGAL, W - 72, y + Math.round(7 * k), 1.6 * k, 'right'); return; }
  stamp(ctx, SITE, W / 2, y, px, C.gold, -2);
  ctx.fillStyle = C.mute; font(ctx, F_MONO, Math.round(19 * k), 500); spaced(ctx, LEGAL, W / 2, y + Math.round(62 * k), 3 * k, 'center');
}
const measureStamp = (ctx, s, px) => { font(ctx, F_DISPLAY, px); return ctx.measureText(s).width + px * 0.9; };

/* ── the three pictures ── */
export function draw(ctx, kind, D, A) {
  const [W, H] = SIZES[kind]; if (!D) return false; const HL = headline(D); ctx.save(); ctx.textBaseline = 'alphabetic';
  if (kind === 'story') {
    let y = page(ctx, W, H, D, 1, A);
    kicker(ctx, HL.kicker, 72, y + 80, 25, 6);
    y = bigLines(ctx, HL, 66, y + 232, 140, 0.93, W - 140);
    /* the stat strip */
    const sy = y + 42, sw = (W - 144 - 32) / 3, stats = statsOf(D);
    stats.forEach((st, j) => { const sx = 72 + j * (sw + 16); ctx.fillStyle = 'rgba(16,21,29,0.92)'; rr(ctx, sx, sy, sw, 118, 20); ctx.fill(); ctx.strokeStyle = C.rule; ctx.lineWidth = 2; rr(ctx, sx + 1, sy + 1, sw - 2, 116, 20); ctx.stroke();
      ctx.fillStyle = st.col || C.gold; fitPx(ctx, st.v, F_DISPLAY, 52, 400, sw - 44, 28); ctx.textAlign = 'left'; ctx.fillText(st.v, sx + 22, sy + 64);
      ctx.fillStyle = C.mute; font(ctx, F_MONO, 16, 500); spaced(ctx, clip(ctx, st.k, sw - 40), sx + 22, sy + 96, 2.2); });
    const top = sy + 118 + 30, gap = 18, sh = 214; D.picks.forEach((p, j) => slip(ctx, A, p, 72, top + j * (sh + gap), W - 144, sh, 1));
    const after = top + D.picks.length * (sh + gap);
    if (D.cotd) cotdPanel(ctx, A, D, 72, after, W - 144, 138, 0.96);
    foot(ctx, W, H - 118, 1);
  } else if (kind === 'feed') {
    let y = page(ctx, W, H, D, 0.86, A);
    kicker(ctx, HL.kicker, 72, y + 70, 22, 5);
    y = bigLines(ctx, HL, 68, y + 168, 96, 0.92, W - 140);
    const top = y + 36, gap = 14, sh = 166; D.picks.forEach((p, j) => slip(ctx, A, p, 72, top + j * (sh + gap), W - 144, sh, 0.8));
    const after = top + D.picks.length * (sh + gap), room = H - 104 - 38 - after;
    if (D.cotd && room >= 72) cotdPanel(ctx, A, D, 72, after + 2, W - 144, Math.min(110, room - 4), 0.7);
    foot(ctx, W, H - 104, 0.86);
  } else {
    let y = page(ctx, W, H, D, 0.8, A);
    kicker(ctx, HL.kicker, 72, y + 62, 20, 4.5);
    y = bigLines(ctx, HL, 68, y + 150, 80, 0.92, W - 140);
    const top = y + 32, gap = 14, sh = 148; D.picks.forEach((p, j) => slip(ctx, A, p, 72, top + j * (sh + gap), W - 144, sh, 0.68));
    foot(ctx, W, H - 46, 0.74, true);
  }
  ctx.restore(); return true;
}
function statsOf(D) {
  const S = [];
  if (D.state === 'graded') S.push({ v: `${D.tally.w}–${D.tally.l}`, k: 'THE CARD' }, { v: signed(D.tally.u), k: 'UNITS', col: D.tally.u >= 0 ? C.green : C.loss });
  else { const open = D.picks.filter(p => !p.sealed && !p.res).length, shut = D.picks.filter(p => p.sealed).length, g = D.picks.filter(p => p.res);
    S.push(g.length ? { v: `${g.filter(p => p.res === 'W').length}\u2013${g.filter(p => p.res === 'L').length}`, k: 'GRADED SO FAR' } : { v: String(D.picks.length), k: 'PICKS TODAY' },
      open ? { v: String(open), k: 'OPEN NOW', col: C.green } : { v: String(shut), k: `SEALED TILL ${D.unlockMin} MIN OUT` }); }
  if (D.record) { const n = D.record.w + D.record.l; S.push({ v: `${D.record.w}–${D.record.l}`, k: n ? `ON THE RECORD · ${Math.round(D.record.w / n * 100)}%` : 'ON THE RECORD' }); }
  else S.push({ v: `${D.unlockMin} MIN`, k: 'FREE BEFORE EACH GAME' });
  return S.slice(0, 3);
}

/* ── the chips as standalone pictures (the app keeps the insignia's gradients in the page once; a picture carries its own) ── */
const CHIP_DEFS = `<defs><radialGradient id="insShade" cx="34%" cy="26%" r="82%"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".46"/></radialGradient>
  <radialGradient id="insWell" cx="50%" cy="62%" r="64%"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <linearGradient id="insFoil" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".34" stop-color="#F4D46E"/><stop offset=".62" stop-color="#C08F2E"/><stop offset=".82" stop-color="#F6DC86"/><stop offset="1" stop-color="#E2B54A"/></linearGradient>
  <linearGradient id="insRing" gradientUnits="userSpaceOnUse" x1="10" y1="8" x2="54" y2="58"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".4" stop-color="#E9C25A"/><stop offset=".7" stop-color="#9C7023"/><stop offset="1" stop-color="#F2D067"/></linearGradient></defs>`;
/* a doubled attribute is fine in the page's forgiving parser but not in a picture's strict one: the first one stays, as in the app */
const dedupe = svg => svg.replace(/<([a-zA-Z]+)((?:\s+[a-zA-Z:-]+="[^"]*")*)\s*(\/?)>/g, (m, tag, attrs, sl) => { const seen = new Set(), keep = [];
  for (const [, k, v] of attrs.matchAll(/\s+([a-zA-Z:-]+)="([^"]*)"/g)) if (!seen.has(k)) { seen.add(k); keep.push(` ${k}="${v}"`); } return `<${tag}${keep.join('')}${sl ? '/' : ''}>`; });
export const chipPicture = c => dedupe(chipSvg(c, 256)).replace(/^<svg([^>]*)>/, (m, a) => `<svg xmlns="http://www.w3.org/2000/svg"${a.replace(/\s(class|aria-hidden|focusable)="[^"]*"/g, '')}>${CHIP_DEFS}`);

/* ═══ the page (kit.html) ═════════════════════════════════════════════════════════════════════════════════════════════ */
export const FONTS = [[F_DISPLAY, 'fonts/archivo-black.woff2', '400'], [F_MONO, 'fonts/plex-mono-500.woff2', '500'], [F_MONO, 'fonts/plex-mono-600.woff2', '600']];
const K = { F: null, D: null, A: null, files: {}, timer: 0, sig: '' };
const $ = s => document.querySelector(s);
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
async function assets(D) {
  if (!K.A) { await Promise.all(FONTS.map(([fam, f, wt]) => { try { const ff = new FontFace(fam, `url(${new URL(f, import.meta.url)})`, { weight: wt }); document.fonts.add(ff); return ff.load().catch(() => null); } catch (e) { return null; } }));
    K.A = { badge: await loadImg(new URL('../brand/badge-320.png', import.meta.url).href), chips: new Map() }; }
  const need = [...new Set([...D.picks.flatMap(p => (p.cast || []).slice(0, 7)), D.cotd && D.cotd.c].filter(c => c && c.v && !K.A.chips.has(c.v)))];
  await Promise.all(need.map(async c => { const img = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(chipPicture(c))); K.A.chips.set(c.v, img); }));
  return K.A;
}
async function feed() {
  for (const u of FEEDS) { try { const r = await fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Math.floor(Date.now() / 6e4), { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j && (j.today || j.history)) return j; } } catch (e) { } }
  return null;
}
const blobOf = cv => new Promise(res => cv.toBlob(b => res(b), 'image/png'));
async function render() {
  const now = Date.now(), D = dayOf(K.F, now); K.D = D; const st = $('#kitState');
  if (!D) { st.textContent = 'The public page has no card yet. Try again once the card is posted.'; return; }
  const A = await assets(D);
  for (const kind of KINDS) { const cv = $(`#kit-${kind}`), [W, H] = SIZES[kind]; cv.width = W; cv.height = H; const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, W, H); draw(ctx, kind, D, A);
    const b = await blobOf(cv); K.files[kind] = b ? new File([b], `thedesk-${D.d}-${kind}.png`, { type: 'image/png' }) : null; }
  const sealed = D.picks.filter(p => p.sealed).length, cap = captions(D);
  st.textContent = D.state === 'graded' ? `${D.wd}'s receipts: ${D.tally.w}–${D.tally.l}, ${signed(D.tally.u)} units.`
    : sealed ? `${sealed} of ${D.picks.length} picks sealed${D.firstOpen ? ' until ' + D.firstOpen.opensTxt + ' CT' : ''}. The pictures keep them hidden and open on their own at unlock.` : 'Every pick on the card is open on the public page.';
  $('#kitWords').value = cap.tg; K.sig = sigOf(D, now);
}
const sigOf = (D, now) => D ? D.d + '|' + D.picks.map(p => (p.sealed ? 's' : 'o') + (p.res || '')).join('') + '|' + (K.F && K.F.generated) : '';
async function share(kinds) {
  const files = kinds.map(k => K.files[k]).filter(Boolean); if (!files.length) return toast('Nothing to share yet');
  const text = kinds.length === 1 && kinds[0] === 'story' ? captions(K.D).story : captions(K.D).tg;
  try { if (navigator.canShare && navigator.canShare({ files })) { await navigator.share({ files, text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  files.forEach(save1); toast(files.length > 1 ? 'Saved all three pictures' : 'Saved the picture');
}
function save1(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
async function copyWords() { const t = $('#kitWords').value; try { await navigator.clipboard.writeText(t); toast('Words copied'); } catch (e) { $('#kitWords').select(); document.execCommand && document.execCommand('copy'); toast('Words copied'); } }
function toast(m) { const t = $('#kitToast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800); }
export async function open() {
  if (typeof document === 'undefined') return;
  document.addEventListener('click', e => { const b = e.target.closest('[data-kit]'); if (!b) return; const a = b.dataset.kit;
    if (a === 'all') share(KINDS); else if (a === 'words') copyWords(); else if (a === 'refresh') { $('#kitState').textContent = 'Reading the public page…'; feed().then(F => { if (F) K.F = F; return render(); }); }
    else if (a.startsWith('one:')) share([a.slice(4)]); else if (a.startsWith('save:')) { const f = K.files[a.slice(5)]; if (f) { save1(f); toast('Saved'); } } });
  if (PAUSED) { $('#kitState').textContent = 'Live picks are paused, so there’s no card to share.'; for (const s of ['.acts', '.grid', '.words', '.note']) { const n = $(s); if (n) n.hidden = true, n.style.display = 'none'; } return; }   /* Dec 31 · pause.js */
  $('#kitState').textContent = 'Reading the public page…'; K.F = await feed();
  if (!K.F) { $('#kitState').textContent = 'The public page can’t be reached right now. Tap Refresh in a moment.'; return; }
  await render();
  /* a seal opens on its own: look again every minute, and reread the page every five */
  K.timer = setInterval(async () => { const now = Date.now(); if (new Date(now).getMinutes() % 5 === 0) { const F = await feed(); if (F) K.F = F; }
    if (sigOf(dayOf(K.F, now), now) !== K.sig) render(); }, 60e3);
}
