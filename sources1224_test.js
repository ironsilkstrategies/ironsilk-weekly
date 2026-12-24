/* v3.5.101b · Dec 24, Chris: "I'd like to be able to proof check the platforms we are so called pulling from". desk/sources.html, the Source
   Wire, drawn in jsdom from a real robot run on saved responses (wire1224_test.js's fixtures): every source, its state, its games,
   its record, the page it reads. No network. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'); const { JSDOM } = require('jsdom');
const W = __dirname; let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 600))); };
const src = fs.readFileSync(path.join(W, 'feedsoracle1108_test.js'), 'utf8'); const head = src.slice(src.indexOf('const NOW='), src.indexOf('const dir='));
const { fx1, NOW } = new Function(head + ';return{fx1,NOW};')();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'srcw-'));
const run = (fx, now) => { fs.writeFileSync(dir + '.fx.json', JSON.stringify(fx)); execFileSync('node', [path.join(W, 'feeds/build.mjs'), dir], { env: { ...process.env, FEEDS_FIXTURES: dir + '.fx.json', FEEDS_ORACLE: '1', FEEDS_NOW: String(now) } });
  return JSON.parse(fs.readFileSync(path.join(dir, 'oracle.json'), 'utf8')); };
const KX = Object.keys(fx1).find(u => u.includes('kalshi.com') && u.includes('KXNFLGAME'));
run(fx1, NOW); const O = run({ ...fx1, [KX]: { markets: [] } }, NOW + 36e5);   /* Kalshi answers nothing on the second run: its games are held */
const html = fs.readFileSync(path.join(W, 'desk/sources.html'), 'utf8');
const mod = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
async function draw(data, clockAt) {
  const dom = new JSDOM(html.replace(/<script type="module">[\s\S]*?<\/script>/, ''), { url: 'https://ironsilkweekly.com/desk/sources.html', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window; const RD = Date; w.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(clockAt); } static now() { return clockAt; } };
  w.fetch = async () => data ? { ok: true, json: async () => JSON.parse(JSON.stringify(data)) } : { ok: false }; w.setInterval = () => 0;
  await w.eval('(async()=>{' + mod + '})()'); return w.document; }
(async () => {
  const d = await draw(O, NOW + 36e5 + 5 * 60e3);
  const cards = [...d.querySelectorAll('article.src')];
  T('the page draws a card for every source on the wire, the Prediction Tracker too', cards.length === Object.keys(O.wire.src).length && cards.length === 10, cards.length);
  const card = lab => cards.find(a => a.querySelector('.nm b').textContent.toLowerCase() === lab.toLowerCase());
  const kx = card('Kalshi'), es = card('ESPN FPI/BPI');
  T('Kalshi, empty this hour with its games kept from the last read, shows as Held, with the held count', kx && kx.classList.contains('held') && /Held/.test(kx.querySelector('.st').textContent) && /2 games kept the last read from 1 hour ago/.test(kx.querySelector('.say').textContent), kx && kx.textContent);
  T('ESPN, which answered, shows as Live with its last good pull and its games this hour', es && es.classList.contains('live') && /Last good pull 5 min ago\. 2 games this hour/.test(es.querySelector('.say').textContent), es && es.querySelector('.say').textContent);
  T('live sources come first', cards[0].classList.contains('live') && cards.findIndex(a => a.classList.contains('held')) > cards.findIndex(a => a.classList.contains('live')));
  T('the scoreboard says how many are live, the games on the wire and the last robot run', /9\s*\/ 10/.test(d.querySelector('#board').textContent) && /2Games on the wire/.test(d.querySelector('#board').textContent) && /5 min ago/.test(d.querySelector('#board').textContent), d.querySelector('#board').textContent);
  const os1 = card('OddsShark computer'); const a = os1 && os1.querySelector('.links a');
  T('each source links the page it reads, opening in a new tab', a && a.href === 'https://www.oddsshark.com/nfl/computer-picks' && a.target === '_blank' && /noopener/.test(a.rel), a && a.outerHTML);
  T('the last pulls draw as a strip, one bar a pull, an empty pull in red', kx.querySelectorAll('.strip i').length === 2 && kx.querySelectorAll('.strip i.z').length === 1);
  const det = kx.querySelector('details');
  T('tapping a source lists every game it read with its numbers and the book\'s line, to check against the page', det && /See the 2 games it read/.test(det.querySelector('summary').textContent) && /NO 7\d% to win/.test(det.textContent) && /Book: NO -3/.test(det.textContent), det && det.textContent);
  const pt = card('The Prediction Tracker (50+ rating systems)');
  T('the Prediction Tracker reads as one line a game: how many systems and their average', pt && /\d+ systems, average/.test(pt.textContent), pt && pt.textContent.slice(0, 300));
  /* a league chip narrows the page */
  d.querySelector('[data-sp="nfl"]').click(); T('a league chip narrows the page and stays pressed', d.querySelector('[data-sp="nfl"]').getAttribute('aria-pressed') === 'true');
  /* nothing from the file is trusted as markup, and only the platforms' own pages are linked */
  const bad = JSON.parse(JSON.stringify(O)); bad.wire.src.os.lab = '<img src=x onerror=alert(1)>'; bad.wire.src.os.page = { nfl: 'javascript:alert(1)', ncaaf: 'https://evil.example.com/x' };
  const d2 = await draw(bad, NOW + 36e5 + 5 * 60e3); const c2 = [...d2.querySelectorAll('article.src')].find(x => x.textContent.includes('<img'));
  T('a name from the file shows as text, never as markup', c2 && !d2.querySelector('article.src img'), c2 && c2.innerHTML.slice(0, 200));
  T('a link that isn\'t a platform\'s own https page is left out', c2 && !c2.querySelector('.links a'), c2 && c2.querySelector('.links') && c2.querySelector('.links').innerHTML);
  /* the live file today, written before the robot had the wire: the page still shows every source from what it has */
  const live = JSON.parse(fs.readFileSync(path.join(W, 'fixtures', 'oracle-1224.json'), 'utf8')); const d4 = await draw(live, Date.parse(live.ts) + 3 * 60e3);
  const c4 = [...d4.querySelectorAll('article.src')], cv = c4.find(a => /Covers contest/.test(a.textContent)), ds = c4.find(a => /DRatings/.test(a.textContent));
  T('the live file from before the wire (10:29 AM, Dec 24): every source in it shows (the Prediction Tracker missed that run, so it has none)', c4.length === 9 && !c4.some(a => /Prediction Tracker/.test(a.textContent)), c4.length);
  T('…Covers, quiet since Dec 15, shows as resting', cv && cv.classList.contains('rest') && /No data since Dec 15/.test(cv.textContent), cv && cv.querySelector('.say').textContent);
  T('…DRatings, empty in that run with data a minute before, shows the miss and its last good pull', ds && ds.classList.contains('miss') && /came back empty\. Last good pull \d+ min ago/.test(ds.textContent), ds && ds.querySelector('.say').textContent);
  T('…and every one still links its pages', c4.filter(a => a.querySelector('.links a')).length === 9);
  const d3 = await draw(null, NOW); T('when the file can\'t be read, the page says so in plain words', /couldn.t be read just now/.test(d3.querySelector('#list').textContent));
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL crashed', e); process.exit(1); });
