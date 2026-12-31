/* v98 · Nov 30, Chris: "Build Studio Mode" (item 4 of the Next Level Kit). A reel studio framed 9:16: a teleprompter that scrolls a
   script written from the day's card (the pick said out loud, who's with it, the lead take, the confidence), speed and text-size
   controls, a felt-and-foil lower third that follows the pick at the cue line, and a recorder that burns the lower third into a
   1080x1920 take. Public text only: sealed stays sealed, every line goes through the Copy Guard. Real browser (fake camera),
   the repo's files, no network. SHOTS=<dir> also saves phone screenshots. */
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const AT = Date.parse('2026-11-29T20:00:00Z'), H = 36e5;
const C = [
  { v: 'Sim', name: 'The Simulator', chip: '★ SIM', color: '#FFD75E' }, { v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524' },
  { v: 'Coach', name: 'The Coach', chip: 'COACH', color: '#5FD3E8' }, { v: 'Power', name: 'The Commissioner', chip: '⚡ POWER', color: '#818cf8' },
  { v: 'Scout', name: 'The Scout', chip: '🔭 SCOUT', color: '#fb7185' }, { v: 'Banker', name: 'The Banker', chip: '🏦 BANKER', color: '#d4af37' },
  { v: 'Dog', name: 'The Underdog Spotter', chip: '🐕 DOG', color: '#2dd4bf' },
  { v: 'H_L2e1', name: 'The Grinder', chip: '⚙️ GRINDER', color: '#c0b2ab', kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8' } }];
const call = (c, w, pick, p, note) => ({ who: c.name, v: c.v, with: w, pick, p, official: false, note });
const N1 = 'road favorite · avg PHX 113.6-114.9 UTAH 107.8-115.6 · rec PHX 9-9 UTAH 3-17';
const p1 = { sp: 'nba', game: 'PHX@UTAH', pick: 'PHX ML', price: -200, p: 0.702, tuned: true, tier: 'STRONG', start: new Date(AT + 2 * H).toISOString(),
  why: { read: { who: 'The Grinder', take: 'Let the record show: the evidence points to Phoenix.',
    text: 'Let the record show: the evidence points to Phoenix. Devin Booker averages 25 points a game. They put up 113.6 a night against a the other side defense. Break-even at -200 is 67%. My number: 72%.\n\nUtah has lost 17 of 20.' } },
  calls: [C[7], C[0], C[1], C[2], C[3], C[4], C[5]].map((c, i) => call(c, true, 'PHX ML', 0.67 - i * 0.01, N1)) };
const p2 = { sp: 'nba', game: 'BOS@SA', pick: 'SA ML', price: -190, p: 0.66, tuned: true, tier: 'STRONG', hit: true, push: false, start: new Date(AT - 3 * H).toISOString(),
  why: { read: { who: 'The Simulator', take: 'I don’t guess. I replay.', text: 'I don’t guess. I replay. San Antonio wins this 64 times in 100.' } },
  calls: [...[C[0], C[1], C[3], C[4], C[7]].map(c => call(c, true, 'SA ML', 0.62, 'rec BOS 12-7 SA 16-4')), ...[C[2], C[6]].map(c => call(c, false, 'BOS ML', 0.55, 'rec BOS 12-7 SA 16-4'))] };
const p3 = { sp: 'nhl', game: 'VAN@BOS', pick: 'BOS -1.5', price: -120, p: 0.74, hidden: true, start: new Date(AT + 5 * H).toISOString(), unlockAt: AT + 4.5 * H };
const prop = { sp: 'nba', pick: 'Devin Booker 25+ Points', label: 'Devin Booker over 24.5 points', p: 0.74, price: -150, team: 'Suns', thr: 24.5 };
const FEED = { v: 4, beta: true, brand: 'TheDesk', generated: AT - 30 * 60e3, record: { w: 60, l: 44, pu: 0, u: 1.74, first: '2026-10-06' }, history: [], updates: [], cashed: [], unlockMin: 30,
  today: { d: '2026-11-29', lockedAt: AT - 5 * H, unlockMin: 30, props: [prop], picks: [p1, p2, p3] }, characters: C.map(c => ({ ...c, picks: [], lanes: [], par: {}, record: { w: 1, l: 1, u: 0 } })), founder: { tix: [] } };
async function open(b, dev, feed, q) {
  const ctx = await b.newContext({ ...dev, serviceWorkers: 'block', permissions: ['camera', 'microphone'] }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e.message))); p.on('console', x => { if (x.type() === 'error' && !/Failed to load resource|net::ERR/.test(x.text())) errs.push('console: ' + x.text().slice(0, 160)); });
  await p.clock.install({ time: new Date(AT) });
  await p.addInitScript(own => { try { localStorage.setItem('tdp.intro', '1'); if (own) localStorage.setItem('tdp.acct', JSON.stringify({ token: 'o1', name: 'Tru', owner: true })); } catch (e) { } }, !!(q && /studio=1/.test(q)));  /* v100: Studio is the owner's only */
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (/picks\.json$/.test(u.pathname)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(feed) });
    if (/slate\.json$|ghost\.json$/.test(u.pathname)) return r.fulfill({ status: 404, body: '' });
    if (u.hostname === 'site.api.espn.com') return r.fulfill({ contentType: 'application/json', body: '{"events":[]}' });
    if (u.hostname === 'thedesk-chat.ironsilkstrategies.workers.dev') return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    if (u.hostname !== 'desk.test') return r.abort();
    let f = path.join(W, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
  await p.goto('https://desk.test/desk/' + (q || '') + '#today', { waitUntil: 'load' });
  return { p, errs, ctx };
}
const tick = (p, ms) => p.clock.runFor(ms);
(async () => {
  const b = await pw.chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const SH = process.env.SHOTS; const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png') }); } };
  try {
    /* the spoken helpers */
    const { p: p0, errs: e0 } = await open(b, pw.devices['iPhone 14'], FEED);
    await p0.waitForSelector('#v-today .slip', { timeout: 10000 });
    T('without ?studio=1 nothing opens, and a visitor who isn’t the owner sees no Studio button on Today', !(await p0.$('#studio')) && !(await p0.$('[data-act="studio"]')));
    const U = await p0.evaluate(async () => { const m = await import('./studio.js?v=4');
      return { odds: [-190, -110, -105, -200, 145, 1200, 100, 250].map(m.sayOdds), pick: ['Spurs ML', 'Bruins −1.5', 'Under 217.5', 'Chiefs +3.5', 'Devin Booker 25+ Points'].map(m.sayPick),
        units: [0.53, 1.47, 1, 0.5].map(m.sayUnits), words: [7, 21, 70, 55].map(m.words), spoken: m.spoken('Projected: Vancouver 2.5–Boston 4.6 (out, out) — easy.'),
        mime: m.pickMime(t => /webm/.test(t)), mime2: m.pickMime(t => /mp4/.test(t)) }; });
    T('prices read the way a bettor says them (−190 minus one-ninety, −105 minus one-oh-five, +145 plus one forty-five, +100 even money)',
      U.odds.join('|') === 'minus one-ninety|minus one-ten|minus one-oh-five|minus two hundred|plus one forty-five|plus twelve hundred|even money|plus two-fifty', U.odds);
    T('picks read aloud: ML is moneyline, a run line and a total are spoken numbers', U.pick.join('|') === 'Spurs moneyline|Bruins minus one and a half|Under two seventeen and a half|Chiefs plus three and a half|Devin Booker twenty-five plus Points', U.pick);
    T('units and confidence are words, not figures, and a parenthetical or dash never reaches the prompter', U.units.join('|') === 'zero point five three units|one point four seven units|one unit|half a unit' && U.words.join('|') === 'seven|twenty-one|seventy|fifty-five' && U.spoken === 'Projected: Vancouver 2.5, Boston 4.6, easy.', JSON.stringify(U));
    T('the recorder picks MP4 where the browser makes it, else WebM', /mp4/.test(U.mime2) && /webm/.test(U.mime), U.mime + ' ' + U.mime2);
    T('no page errors on Today', !e0.length, e0.join(' | '));
    await p0.context().close();

    /* ?studio=1: the studio opens straight away, the install guide stays shut */
    const { p, errs, ctx } = await open(b, pw.devices['iPhone 14'], FEED, '?studio=1');
    await p.waitForSelector('#studio .st-sec', { timeout: 10000 }); await tick(p, 400);
    const G = await p.evaluate(() => { const st = document.querySelector('.st-stage').getBoundingClientRect(), roll = document.querySelector('.st-roll');
      return { ratio: st.height / st.width, w: st.width, vw: innerWidth, guide: !!document.querySelector('.guide.on, #guide.on, .gsheet.on'), text: roll.innerText, secs: [...roll.querySelectorAll('.st-sec')].map(s => s.dataset.i),
        gold: [...roll.querySelectorAll('.st-l.st-gold')].map(x => x.textContent), cues: [...roll.querySelectorAll('.st-l.st-cue')].length, lw: document.querySelector('.st-lw').innerText, all: document.getElementById('studio').innerText,
        dots: [...document.querySelectorAll('.st-dots button')].map(x => x.textContent), size: parseFloat(getComputedStyle(roll).fontSize), body: document.body.style.overflow }; });
    T('?studio=1 opens Studio Mode over the app, framed 9:16, filling a phone’s width, and the install guide doesn’t pop over it', Math.abs(G.ratio - 16 / 9) < 0.02 && G.w <= G.vw + 1 && G.w > G.vw * 0.9 && !G.guide && G.body === 'hidden', JSON.stringify({ r: G.ratio, w: G.w, vw: G.vw, g: G.guide }));
    T('the script has an open, a section for each of the Best 3 and a close, with cues to pause and look up', G.secs.join(',') === '-1,0,1,2,-2' && G.cues >= 6, G.secs + ' cues ' + G.cues);
    T('pick one reads aloud from the card: the matchup in team names, the pick and price spoken, seven with it, The Grinder’s take, seventy percent and right on the bar',
      /Number one\. NBA, Suns at Jazz\./.test(G.text) && G.gold.includes('Suns moneyline, minus two hundred.') && /Seven characters with it, zero against\./.test(G.text) && /The Grinder’s take: “Let the record show: the evidence points to Phoenix\.”/.test(G.text) && G.gold.includes('Seventy percent confidence.') && /Right on the desk’s seventy percent bar\./.test(G.text), G.text.slice(0, 900));
    T('the read is cut for camera: the stat line stays; the price math, the first-person number and the read’s seam (“a the other side”) reaches the camera repaired',
      /Devin Booker averages 25 points a game\./.test(G.text) && /against a Jazz defense\./.test(G.text) && !/Break-even|My number|the other side|67%|72%/.test(G.text), G.text);
    T('the graded pick says how it finished (five with it, two against; cashed, plus zero point five three units), and it never calls the bar out under 70%',
      /Number two\. NBA, Celtics at Spurs\./.test(G.text) && /Five characters with it, two against\./.test(G.text) && G.gold.includes('Final: it cashed, plus zero point five three units.') && (G.text.match(/seventy percent bar/g) || []).length === 1, G.text);
    T('the sealed pick stays sealed: no team, no price, no confidence, just when it opens', /Number three\. NHL, sealed until /.test(G.text) && !/Bruins|Canucks|BOS|VAN|minus one-twenty|seventy-four/.test(G.all), G.text);
    T('the close: the beta line and the 21+ line; the copy never says lock or guaranteed', /The whole card is free on TheDesk during the beta\. Link’s in the bio\./.test(G.text) && /twenty-one and over\. Bet responsibly, 1-800-MY-RESET\./.test(G.text) && !/\block|guarantee|risk-free/i.test(G.all), G.all);
    T('the lower third opens on TheDesk with the 21+ line; pick dots for each of the three', /TheDesk/i.test(G.lw) && /21\+ · FOR ENTERTAINMENT · 1-800-MY-RESET/.test(G.lw) && G.dots.join(',') === 'No.1,No.2,No.3', G.lw + ' ' + G.dots);
    await shot(p, 'studio-open');

    /* jump to pick one: the lower third follows the pick at the cue line */
    await p.click('.st-dots button[data-i="0"]'); await tick(p, 200);
    const L1 = await p.evaluate(() => ({ lw: document.querySelector('.st-lw').innerText, chip: !!document.querySelector('.st-lw svg.ins-chip'), on: (document.querySelector('.st-sec.on') || {}).dataset?.i, cur: document.querySelector('.st-dots button[aria-current="true"]')?.textContent, gold: getComputedStyle(document.querySelector('.st-cf b')).color }));
    T('jump to No.1: the lower third shows The Grinder’s insignia, Suns ML −200, Suns at Jazz, 7 with · 0 against, 70% in gold', /THE GRINDER/i.test(L1.lw) && L1.chip && /SUNS ML/i.test(L1.lw) && /−200/.test(L1.lw) && /Suns at Jazz · 7 with · 0 against/.test(L1.lw) && /70%/.test(L1.lw) && L1.gold === 'rgb(242, 208, 103)' && L1.on === '0' && L1.cur === 'No.1', JSON.stringify(L1));
    await shot(p, 'studio-pick1');
    await p.keyboard.press('ArrowRight'); await tick(p, 200);
    const L2 = await p.evaluate(() => ({ lw: document.querySelector('.st-lw').innerText, stamp: document.querySelector('.st-stamp')?.textContent }));
    T('→ goes to No.2: the graded pick wears its WIN stamp', /THE SIMULATOR/i.test(L2.lw) && /WIN \+0\.53U/.test(L2.stamp || ''), JSON.stringify(L2));
    await p.keyboard.press('ArrowRight'); await tick(p, 200);
    const L3 = await p.evaluate(() => document.querySelector('.st-lw').innerText);
    T('→ again: the sealed pick’s lower third says when it opens, nothing else', /SEALED UNTIL IT OPENS/i.test(L3) && /OPENS/i.test(L3) && !/BOS|Bruins|74%/.test(L3), L3);

    /* the teleprompter moves, pauses, speeds up, grows */
    await p.click('.st-x', { trial: true }).catch(() => { });
    await p.click('[data-st="top"]'); const y0 = await p.evaluate(() => document.querySelector('.st-roll').style.transform);
    await p.click('[data-st="play"]'); await tick(p, 3000);
    const y1 = await p.evaluate(() => ({ t: document.querySelector('.st-roll').style.transform, playing: document.getElementById('studio').classList.contains('playing'), lab: document.querySelector('[data-st="play"]').getAttribute('aria-label') }));
    const num = t => parseFloat(String(t).match(/translateY\((-?[\d.]+)px/)?.[1]);
    T('▶ scrolls the script up at the set speed and the button turns to pause', num(y1.t) < num(y0) - 60 && y1.playing && /Pause/.test(y1.lab), y0 + ' → ' + JSON.stringify(y1));
    await p.keyboard.press(' '); await tick(p, 1500); const y2 = await p.evaluate(() => document.querySelector('.st-roll').style.transform); await tick(p, 1500);
    const y3 = await p.evaluate(() => document.querySelector('.st-roll').style.transform);
    T('Space pauses it where it is', y2 === y3, y2 + ' / ' + y3);
    const s0 = await p.evaluate(() => [document.querySelector('.st-spd').textContent, parseFloat(getComputedStyle(document.querySelector('.st-roll')).fontSize)]);
    await p.click('[data-st="faster"]'); await p.click('[data-st="faster"]'); await p.click('[data-st="bigger"]');
    const s1 = await p.evaluate(() => [document.querySelector('.st-spd').textContent, parseFloat(getComputedStyle(document.querySelector('.st-roll')).fontSize), JSON.parse(localStorage.getItem('tdp.studio'))]);
    T('+ speeds it up and A+ grows the text; both readouts update and the settings are kept for next time', s0[0] === 'SPEED 42' && s1[0] === 'SPEED 54' && s1[1] === s0[1] + 2 && s1[2].speed === 54 && s1[2].size === s0[1] + 2, JSON.stringify([s0, s1]));
    await p.click('[data-st="mirror"]'); const mir = await p.evaluate(() => document.querySelector('.st-roll').style.transform);
    await p.click('[data-st="mirror"]');
    T('⇋ mirrors the script for a teleprompter glass, and back', /scaleX\(-1\)/.test(mir), mir);
    await shot(p, 'studio-rolling');

    /* camera, then a take */
    await p.click('[data-st="bg"]'); await tick(p, 100); const g1 = await p.evaluate(() => [document.querySelector('.st-bg').classList.contains('green'), document.querySelector('[data-st="bg"]').textContent]);
    await p.click('[data-st="bg"]'); await p.waitForFunction(() => { const v = document.querySelector('.st-cam'); return v && v.videoWidth > 0; }, null, { timeout: 8000 }).catch(() => { });
    const cam = await p.evaluate(() => ({ on: document.getElementById('studio').classList.contains('cam'), vw: document.querySelector('.st-cam').videoWidth, mir: getComputedStyle(document.querySelector('.st-cam')).transform, lab: document.querySelector('[data-st="bg"]').textContent }));
    T('the background steps felt → green screen → the front camera, mirrored on screen like a selfie', g1[0] && /Green/.test(g1[1]) && cam.on && cam.vw > 0 && /matrix\(-1/.test(cam.mir) && /Camera/.test(cam.lab), JSON.stringify([g1, cam]));
    await shot(p, 'studio-camera');
    await p.click('[data-st="dots"]').catch(() => { });
    await p.click('[data-st="rec"]'); await tick(p, 2600); await p.waitForTimeout(300);
    const r1 = await p.evaluate(() => ({ rec: document.getElementById('studio').classList.contains('recording'), clk: document.querySelector('.st-clock').textContent, playing: document.getElementById('studio').classList.contains('playing'), bg: document.querySelector('[data-st="bg"]').disabled }));
    await p.clock.resume(); await p.waitForTimeout(2600);
    await p.click('[data-st="rec"]'); await p.waitForSelector('.st-sheet.on', { timeout: 8000 }).catch(() => { });
    const r2 = await p.evaluate(() => { const s = document.querySelector('.st-sheet'); return { on: s.classList.contains('on'), text: s.innerText, size: +s.dataset.size, type: s.dataset.type, dl: s.querySelector('a[download]')?.getAttribute('download'), rec: document.getElementById('studio').classList.contains('recording') }; });
    T('● counts 3-2-1, then records: REC clock on, the prompter rolls, the background locks', r1.rec && /REC 00:0\d/.test(r1.clk) && r1.playing && r1.bg, JSON.stringify(r1));
    T('■ stops the take: a real video file (camera, sound, lower third) to share, download or retake', r2.on && !r2.rec && r2.size > 20000 && /video\//.test(r2.type) && /^thedesk-2026-11-29-\d{6}\.(webm|mp4)$/.test(r2.dl || '') && /Your take is ready/i.test(r2.text) && /1080×1920/.test(r2.text) && /Retake/.test(r2.text), JSON.stringify({ ...r2, text: r2.text.slice(0, 200) }));
    await shot(p, 'studio-take');
    const vid = await p.evaluate(async () => { const v = document.querySelector('.st-sheet video'); await new Promise(r => { if (v.readyState >= 1) r(); else { v.onloadedmetadata = r; setTimeout(r, 4000); } }); return [v.videoWidth, v.videoHeight]; });
    T('the take is 1080×1920', vid[0] === 1080 && vid[1] === 1920, vid);
    await p.click('[data-st="retake"]'); T('Retake puts the script back at the top', !(await p.evaluate(() => document.querySelector('.st-sheet').classList.contains('on'))));

    /* the lower third paints for the video the way it sits on screen */
    const px = await p.evaluate(async () => { const m = await import('./studio.js?v=4'); const c = document.createElement('canvas'); c.width = 1080; c.height = 400; const g = c.getContext('2d');
      m.paintLower(g, { x: 40, y: 40, w: 1000, h: 320 }, 2.6, { i: 0, lg: 'NBA', leadName: 'The Grinder', lead: { name: 'The Grinder', color: '#c0b2ab' }, label: 'Phoenix ML', oddsTxt: '−200', matchup: 'Suns at Jazz', w: 7, a: 0, p: 0.702 });
      const at = (x, y) => [...g.getImageData(x, y, 1, 1).data]; return { corner: at(5, 5), body: at(540, 250), gold: (() => { let n = 0; const d = g.getImageData(780, 60, 250, 120).data; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 170 && d[i + 2] < 140) n++; return n; })() }; });
    const chip = await p.evaluate(async () => { const m = await import('./studio.js?v=4'); const im = m.chipFor({ leadName: 'The Grinder', lead: { name: 'The Grinder', color: '#c0b2ab', chip: '⚙️ GRINDER', kid: { a: 'The Simulator', b: 'The Commissioner', ca: '#FFD75E', cb: '#818cf8' } } });
      await new Promise(r => { if (im.complete) r(); else { im.onload = im.onerror = r; setTimeout(r, 3000); } }); return [im.naturalWidth, im.naturalHeight]; });
    T('the character’s insignia goes into the video as a picture (its foil gradients travel with it)', chip[0] > 0 && chip[1] > 0, chip);
    T('the burned-in lower third: felt panel, transparent outside it, the confidence in foil gold', px.corner[3] < 10 && px.body[3] > 200 && px.body[1] > px.body[0] && px.gold > 200, JSON.stringify(px));

    /* Esc closes and drops ?studio from the address */
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const cl = await p.evaluate(() => ({ el: !!document.getElementById('studio'), q: location.search, ov: document.body.style.overflow, today: !!document.querySelector('#v-today .slip') }));
    T('Esc closes Studio, stops the camera and leaves the app on Today without ?studio=1', !cl.el && cl.q === '' && cl.ov === '' && cl.today, JSON.stringify(cl));
    T('no page errors in Studio', !errs.length, errs.join(' | '));
    await ctx.close();

    /* the owner's door on Today */
    const src = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
    T('the owner gets a 🎬 Studio button on Today; Studio loads only when opened (lazy import), and the shell caches it under a new version',
      /HM\.ownBar\(isOwner\(\)/.test(src) && /data-act="studio"/.test(fs.readFileSync(path.join(W, 'desk/home.js'), 'utf8')) && /import\('\.\/studio\.js\?v=\d+'\)/.test(src) && !/from '\.\/studio\.js/.test(src) && /'studio\.js\?v=\d+'/.test(sw) && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 101 && +((idx.match(/app\.js\?v=(\d+)/) || [])[1]) >= 98);
    T('the app stays under its 460 KB budget', Buffer.byteLength(src) < 460000, Buffer.byteLength(src));
    /* the machine's Command Deck */
    const dk = fs.readFileSync(path.join(W, 'desk-deck.js'), 'utf8'), mdk = fs.readFileSync(path.join(W, 'min/desk-deck.js'), 'utf8'), sh = fs.readFileSync(path.join(W, 'shared.js'), 'utf8');
    T('the Command Deck has a 🎬 Studio button that opens desk/?studio=1 (and the built copy has it too), under a new build', /onclick="deckStudio\(\)"[^>]*>🎬 Studio</.test(dk) && /desk\/\?studio=1/.test(dk) && /deckStudio/.test(mdk) && (v => v[0] === 3 && v[1] === 5 && v[2] >= 45)((sh.match(/DESK_VER='(\d+)\.(\d+)\.(\d+)'/) || []).slice(1).map(Number)));
  } catch (e) { T('harness', false, e.stack); }
  finally { await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); }
})();
