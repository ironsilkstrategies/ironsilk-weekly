/* Dec 1 · the Social Kit (item 11 of the Next Level Kit; Chris: "Yeah start all 6", and the same morning that the social visuals
   "need to get stylings comparable to that SRO visual"). desk/kit.js makes the day's 9:16 story, 4:5 feed post and Telegram square
   from the public card, in the Status Report's look. What has to hold:
     · sealed stays sealed: a pick the page hides, or (after the beta) any pick more than the unlock window before its start, is
       drawn and written as a seal with its opening time only, never its side, price, teams or the cast behind it
     · every picture carries 21+ · 1-800-MY-RESET and the address; no "lock", "guaranteed", "risk-free", no Hobart or Oklahoma
     · the ring is notched at the desk's bar (card.js BAR), the day rolls over at 5 AM Central, pro teams get their nicknames
     · the page (kit.html) is noindex, loads desk/kit.js and posts nothing; the Command Deck has the 📸 Social Kit button
   No browser, no network: the drawing runs against a recording Canvas 2D stand-in. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url));
const kit = await import(path.join(W, 'desk/kit.js'));
const { BAR: CARD_BAR } = await import(path.join(W, 'desk/card.js'));
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 900))); };

/* a Canvas 2D stand-in that keeps every word drawn, in order */
function rec() {
  const said = []; let px = 20; const grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get(o, k) {
    if (k in o) return o[k];
    if (k === 'fillText' || k === 'strokeText') return s => said.push(String(s));
    if (k === 'measureText') return s => ({ width: String(s).length * px * 0.6 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
    if (k === 'said') return said;
    return () => {}; },
  set(o, k, v) { if (k === 'font') { const m = String(v).match(/(\d+)px/); if (m) px = +m[1]; } o[k] = v; return true; } });
  return ctx;
}
const drawn = (kind, D) => { const c = rec(); kit.draw(c, kind, D, null); return c.said.join(''); };

/* a post-beta day: three picks with their words present on the page, starting 3, 6 and 9 hours from now */
const NOW = Date.parse('2026-12-01T16:00:00Z'); /* 10 AM Central */
const today = kit.deskDay(NOW);
const roster = [{ v: 'grinder', name: 'The Grinder', color: '#C98A2E' }, { v: 'oracle', name: 'The Oracle', color: '#6A5ACD' }];
const pk = (sp, game, pick, price, p, h, extra) => ({ sp, game, gl: '', pick, price, p, start: new Date(NOW + h * 36e5).toISOString(), tier: 'official',
  calls: [{ who: 'The Grinder', v: 'grinder', with: true, p: 0.7 }, { who: 'The Oracle', v: 'oracle', with: false, p: 0.4 }], why: { read: 'secret read' }, ...extra });
const feed = (picks, beta = false) => ({ beta, unlockMin: 30, today: { d: today, picks }, record: { w: 64, l: 48, pu: 2 }, characters: roster,
  cotd: { d: today, v: 'grinder', name: 'The Grinder', week: { w: 6, l: 1 } }, history: [] });
const SEALED = [pk('nfl', 'CAR@TB', 'TB ML', -190, 0.69, 3), pk('ncaab', 'WSU@MUR', 'WSU +10.5', -105, 0.61, 6), pk('nhl', 'CHI@WPG', 'CHI +1.5', -110, 0.66, 9)];
const SECRET = /Buccaneers|Panthers|TB ML|WSU|MUR|Blackhawks|Jets|CHI|WPG|−190|−105|−110|-190|-105|-110|69%|61%|66%|Grinder WITH|WITH ·|AGAINST|secret read/;

/* ── 1 · the seal rules ── */
T('a hidden pick is sealed', kit.isSealed({ hidden: true, sp: 'nfl', start: new Date(NOW - 36e5).toISOString() }, { beta: false, unlockMin: 30 }, NOW));
T('after the beta, a pick more than 30 minutes before its start is sealed even with its words on the page', kit.isSealed(SEALED[0], { beta: false, unlockMin: 30 }, NOW));
T('one that opened early with its video shows from that moment, not before (Dec 25)', !kit.isSealed({ ...SEALED[0], unlockAt: NOW - 60e3 }, { beta: false, unlockMin: 30 }, NOW) && kit.isSealed({ ...SEALED[0], unlockAt: NOW + 60e3 }, { beta: false, unlockMin: 30 }, NOW));
T('…and opens inside the window (20 minutes out)', !kit.isSealed(pk('nfl', 'CAR@TB', 'TB ML', -190, 0.7, 1 / 3), { beta: false, unlockMin: 30 }, NOW));
T('…exactly at the 30-minute mark it is open', !kit.isSealed(pk('nfl', 'CAR@TB', 'TB ML', -190, 0.7, 0.5), { beta: false, unlockMin: 30 }, NOW));
T('a graded pick always shows', !kit.isSealed({ ...SEALED[0], hit: true }, { beta: false, unlockMin: 30 }, NOW));
T('during the open beta the public page shows every pick, so the kit does too', !kit.isSealed(SEALED[0], { beta: true, unlockMin: 30 }, NOW));
T('a pick with no start time and no words stays sealed', kit.isSealed({ sp: 'nfl' }, { beta: false }, NOW) && kit.isSealed({ sp: 'nfl', pick: 'TB ML' }, { beta: false }, NOW));
T('a longer unlock window from the page is honored (60 minutes)', !kit.isSealed(pk('nfl', 'CAR@TB', 'TB ML', -190, 0.7, 0.9), { beta: false, unlockMin: 60 }, NOW));

/* ── 2 · a sealed day: nothing of a pick reaches a picture or the words ── */
const DS = kit.dayOf(feed(SEALED), NOW);
T('the sealed day reads as sealed, all three picks', DS.state === 'sealed' && DS.picks.every(p => p.sealed), JSON.stringify(DS.picks));
T('each sealed pick carries its opening time (start − 30 min) and nothing else of the pick', DS.picks.every(p => !('label' in p) && !('cast' in p) && !('price' in p) && p.opensTxt) && DS.picks[0].opens === NOW + 2.5 * 36e5, JSON.stringify(DS.picks[0]));
for (const kind of kit.KINDS) { const t = drawn(kind, DS);
  T(`${kind}: no side, price, team, confidence or cast of a sealed pick is drawn`, !SECRET.test(t), (t.match(SECRET) || [])[0]);
  T(`${kind}: says SEALED and when it opens`, /SEALED/.test(t) && /OPENS 12:30 PM CT/.test(t), t.slice(0, 400)); }
const capS = kit.captions(DS);
T('the words for a sealed day hold no pick either (Telegram, Facebook, story)', !SECRET.test(capS.tg) && !SECRET.test(capS.fb) && !SECRET.test(capS.story), capS.tg);
T('…and say when each opens', /opens 12:30 PM CT/.test(capS.tg) && /opens 6:30 PM CT/.test(capS.tg), capS.tg);
T('the headline names the first opening: "OPENS 12:30 PM."', kit.headline(DS).lines[2].replace(/ /g, ' ') === 'OPENS 12:30 PM.', kit.headline(DS).lines);
/* the page's own seal: a hidden pick with no words */
const DH = kit.dayOf(feed([{ hidden: true, sp: 'nba', start: new Date(NOW + 2 * 36e5).toISOString(), unlockAt: NOW + 1.5 * 36e5 }]), NOW);
T('a pick the page hides is drawn as a seal with the page\'s own unlock time', DH.picks[0].sealed && DH.picks[0].opens === NOW + 1.5 * 36e5 && /OPENS 11:30 AM CT/.test(drawn('story', DH)));

/* ── 3 · a mixed day and a graded day ── */
const MIX = [{ ...SEALED[0], start: new Date(NOW - 3 * 36e5).toISOString(), hit: false }, { ...SEALED[1], start: new Date(NOW + 20 * 6e4).toISOString() }, SEALED[2]];
const DM = kit.dayOf(feed(MIX), NOW), tm = drawn('story', DM);
T('mixed: one graded, one open, one sealed', DM.state === 'mixed' && DM.picks.map(p => p.sealed ? 'S' : p.res || 'o').join('') === 'LoS', DM.picks.map(p => p.sealed ? 'S' : p.res || 'o').join(''));
T('…the open pick shows its side, nickname-free college short name and price', /WSU \+10\.5/.test(tm) && /−105/.test(tm) && /61%/.test(tm), tm.slice(0, 600));
T('…the graded pick shows its result stamp', /LOSS/.test(tm) && /Buccaneers ML/.test(tm));
T('…the sealed one still shows nothing of itself', !/Blackhawks|CHI \+1\.5|−110|66%/.test(tm) && !/Blackhawks|CHI/.test(kit.captions(DM).tg), kit.captions(DM).tg);
const GR = [{ ...SEALED[0], hit: false }, { ...SEALED[1], hit: true }, { ...SEALED[2], hit: true }];
const DG = kit.dayOf(feed(GR), NOW), tg = drawn('feed', DG);
T('graded day: "WENT 2–1." and the units (+0.86 from −190 L, −105 W, −110 W)', DG.state === 'graded' && kit.headline(DG).lines[1] === 'WENT 2–1.' && kit.headline(DG).lines[2] === '+0.86 UNITS.', kit.headline(DG).lines);
T('…stamps WIN +0.95U and WIN +0.91U', /WIN \+0\.95U/.test(tg) && /WIN \+0\.91U/.test(tg), tg.slice(0, 700));
/* yesterday's card the morning after: the receipts */
const yday = kit.deskDay(NOW - 864e5), DY = kit.dayOf({ ...feed(GR), today: { d: yday, picks: GR } }, NOW);
T('before today\'s card is posted, the kit shows the last card as receipts', DY.last && DY.d === yday && DY.state === 'graded' && /THE RECEIPTS/.test(kit.headline(DY).kicker));
T('no card at all: no picture', kit.dayOf({ beta: true, today: { d: today, picks: [] }, history: [] }, NOW) === null && kit.draw(rec(), 'story', null) === false);

/* ── 4 · the words on every picture ── */
for (const [n, D] of [['sealed', DS], ['mixed', DM], ['graded', DG]]) for (const kind of kit.KINDS) { const t = drawn(kind, D);
  T(`${n} ${kind}: carries 21+ · FOR ENTERTAINMENT · 1-800-MY-RESET and the address`, t.includes(kit.LEGAL) && t.includes('IRONSILKWEEKLY.COM/DESK'), t.slice(-300)); }
const BANNED = /\block(s|ed)?\b|guarantee|risk[- ]free|sure thing|can't lose|bonus code|hobart|oklahoma/i;
const allText = [DS, DM, DG, DY].flatMap(D => [...kit.KINDS.map(k => drawn(k, D)), ...Object.values(kit.captions(D))]).join('\n');
T('no "lock", "guaranteed", "risk-free", bonus codes, Hobart or Oklahoma anywhere in the pictures or the words', !BANNED.test(allText), (allText.match(BANNED) || [])[0]);
T('the words carry 21+ and the helpline', [DS, DM, DG].every(D => Object.values(kit.captions(D)).every(c => /21\+/.test(c) && /1-800-MY-RESET/.test(c))));
T('the Character of the Day shows its name and week, free with an account', /THE GRINDER/.test(drawn('story', DS)) && /6–1 THIS WEEK/.test(drawn('story', DS)) && /The Grinder \(6–1 this week\), free with an account/.test(capS.tg));

/* ── 5 · the details ── */
T('the ring is notched at the desk\'s bar (the same BAR as card.js)', kit.BAR === CARD_BAR && /import \{ BAR \} from '\.\/card\.js/.test(fs.readFileSync(path.join(W, 'desk/kit.js'), 'utf8')));
T('the day rolls over at 5 AM Central', kit.deskDay(Date.parse('2026-12-01T10:30:00Z')) === '2026-11-30' && kit.deskDay(Date.parse('2026-12-01T11:30:00Z')) === '2026-12-01');
T('pro teams get their nicknames, the app\'s aliases included', kit.team('nfl', 'TB') === 'Buccaneers' && kit.team('nba', 'GSW') === 'Warriors' && kit.team('nhl', 'UTAH') === 'Mammoth' && kit.team('ncaab', 'WSU') === 'WSU');
T('prices use the true minus sign', kit.odds(-190) === '−190' && kit.odds(145) === '+145' && kit.odds(50) === '');
T('the three sizes: story 1080×1920, feed 1080×1350, square 1080×1080', JSON.stringify(kit.SIZES) === JSON.stringify({ story: [1080, 1920], feed: [1080, 1350], square: [1080, 1080] }));
const chip = kit.chipPicture({ v: 'grinder', name: 'The Grinder', color: '#C98A2E' });
T('a chip is a standalone picture: its own namespace and gradients, no doubled attributes', /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(chip) && /id="insFoil"/.test(chip)
  && [...chip.matchAll(/<[a-zA-Z]+((?:\s+[a-zA-Z:-]+="[^"]*")*)/g)].every(m => { const ks = [...m[1].matchAll(/\s([a-zA-Z:-]+)=/g)].map(x => x[1]); return ks.length === new Set(ks).size; }), chip.slice(0, 300));

/* ── 6 · the page and the Deck button ── */
const html = fs.readFileSync(path.join(W, 'kit.html'), 'utf8'), src = fs.readFileSync(path.join(W, 'desk/kit.js'), 'utf8');
T('kit.html is noindex and loads desk/kit.js as a module', /<meta name="robots" content="noindex,nofollow">/.test(html) && /<script type="module">import \{ open \} from '\.\/desk\/kit\.js\?v=\d+'; open\(\);<\/script>/.test(html));
T('the kit posts nothing: no network write, no posting API, sharing goes through the phone\'s share sheet', !/method:\s*['"](POST|PUT|PATCH)|sendPhoto|graph\.facebook|api\.telegram|XMLHttpRequest|sendBeacon/i.test(src + html) && /navigator\.share/.test(src));
T('the kit reads only the public page', /public\/picks\.json/.test(src) && !/localStorage|d4\.|owner|ADMIN/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')));
T('it looks again every minute, so a seal opens on time', /setInterval\([\s\S]{0,400}60e3\)/.test(src));
for (const f of ['desk-deck.js', 'min/desk-deck.js']) { const s = fs.readFileSync(path.join(W, f), 'utf8');
  T(`${f}: the Command Deck has the 📸 Social Kit button and it opens kit.html`, /onclick="deckKit\(\)"[^>]*>📸 Social Kit<\/button>/.test(s) && /function deckKit\(\)\{try\{window\.open\(['"]kit\.html['"]/.test(s)); }
for (const f of ['archivo-black.woff2', 'plex-mono-500.woff2', 'plex-mono-600.woff2']) { const b = fs.readFileSync(path.join(W, 'desk/fonts', f));
  T(`desk/fonts/${f} is a real woff2`, b.slice(0, 4).toString() === 'wOF2' && b.length > 8000, b.length); }
T('the font licence names Archivo Black and IBM Plex Mono', /Archivo Black/.test(fs.readFileSync(path.join(W, 'desk/fonts/LICENSE.txt'), 'utf8')) && /IBM Plex Mono/.test(fs.readFileSync(path.join(W, 'desk/fonts/LICENSE.txt'), 'utf8')));
T('no player photos or team logos: the only pictures are the badge and the cast\'s chips', !/\.(jpe?g|webp)|logo/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '')));

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
