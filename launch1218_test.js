/* app v132 · Dec 18, the launch must-fixes ("Start the must-fixes"). Before money changes hands: a Terms page (picks are information and
   entertainment, not a sportsbook, no guarantee, 21+, the law where you are, accounts, Whop plans, cancelling and refunds) linked from
   the footer, the sign-up form, the plans and the How it works sheet; the privacy page brought up to date (no invite codes, the Whop key
   check, alerts, the Telegram seat, messages to the desk, and that TheDesk doesn't use the newspaper's Firebase); one record said
   plainly (what the headline counts, where the Proof Vault starts) on Today, the plans and Every result; the old $10/wk Whop store sent
   to the current monthly checkout on the old picks page; the FAQ no longer says picks show in a private Telegram; and every phone
   confirms 21+ once before the card. Fails on app v131, passes on v132. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = '/home/claude/work';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 600))); };
const rd = f => fs.readFileSync(path.join(W, f), 'utf8');
const app = rd('desk/app.js'), door = rd('desk/door.js'), idx = rd('desk/index.html'), sw = rd('desk/sw.js'), css = rd('desk/app.css');
const terms = rd('switches/terms.full.txt'), priv = rd('switches/privacy.full.txt'), proof = rd('desk/proof.html'), picks = rd('picks.html');
const text = h => new JSDOM(h).window.document.body.textContent.replace(/\s+/g, ' ');

/* 1 · the Terms page */
const tt = text(terms);
T('Terms: not a sportsbook, takes no bets, D$ is play money', /It is not a sportsbook/.test(tt) && /doesn't take bets/.test(tt) && /Desk Dollars \(D\$\) are play money/.test(tt), tt.slice(0, 300));
T('Terms: no guarantee, past results promise nothing, not advice', /Nobody can promise results/.test(tt) && /don't promise what happens next/.test(tt) && /Nothing on TheDesk is financial, legal or professional advice/.test(tt));
T('Terms: 21 and over, and the law where you are is the user\'s to follow', /must be 21 or older/.test(tt) && /responsible for knowing and following the law where you are/.test(tt) && /1-800-MY-RESET/.test(tt));
T('Terms: accounts (one membership, one account; delete any time)', /One membership unlocks one account/.test(tt) && /delete your account at any time/.test(tt));
T('Terms: the five Whop plans, billed through Whop, unlocked with the license key', ['Monthly', 'Yearly', 'League pass', '2-day pass', 'Single pick'].every(p => tt.includes(p)) && /billed through Whop/.test(tt) && /license key/.test(tt));
T('Terms: cancelling keeps access to the period paid for; passes final once unlocked; billing mistakes refunded', /Cancelling stops the next renewal/.test(tt) && /final once they unlock/.test(tt) && /Billing mistakes/.test(tt));
T('Terms: links back to the card and to Privacy, and no sportsbook links', /href="\.\/"/.test(terms) && /href="privacy\.html"/.test(terms) && !/(draftkings|fanduel|betmgm|caesars|sportsbetting\.ag|bovada)/i.test(terms));
T('Terms: dated, with the draft-for-review note kept out of the page text', /Last updated December 31, 2026/.test(tt) && /<!-- Draft written Dec 18, 2026 for a lawyer/.test(terms) && !/lawyer/.test(tt));

/* 2 · the privacy page */
const pt = text(priv);
T('Privacy: dated Dec 18, no invite codes to join the chat', /Last updated December 18, 2026/.test(pt) && !/invite code/i.test(pt), (pt.match(/.{60}invite code.{60}/i) || [''])[0]);
T('Privacy: the Whop key check keeps only the membership facts and the key\'s last four, never name or email', /last four characters of the key/.test(pt) && /never take your name, email, phone number or Whop username/.test(pt));
T('Privacy: device alerts, the Telegram VIP seat and messages to the desk are each explained', /Device alerts/.test(pt) && /push address/.test(pt) && /VIP lounge on Telegram/.test(pt) && /Messages to the desk/.test(pt) && /for 8 days/.test(pt));
T('Privacy: says TheDesk doesn\'t use the newspaper\'s Firebase database', /Google Firebase/.test(pt) && /TheDesk doesn't use that database/.test(pt));
T('Privacy: links the Terms', /href="terms\.html"/.test(priv));

/* 3 · links into the Terms from the app */
T('the footer links Terms beside Privacy', /<a href="terms\.html">Terms<\/a> · <a href="privacy\.html">Privacy<\/a><\/p>/.test(app.slice(app.indexOf('function footHtml'), app.indexOf('function footHtml') + 800)));
T('the sign-up form links Terms', /scrambled copy of it\. <a href="terms\.html">Terms<\/a>/.test(app));
T('the plans\' checkout note points to the Terms for cancelling and refunds', /Cancelling and refunds: <a href="terms\.html">Terms<\/a>/.test(app));
T('How it works links the Terms; the old picks page links Terms and Privacy', /1-800-MY-RESET · <a href="terms\.html">Terms<\/a>/.test(door) && /desk\/terms\.html/.test(picks) && /desk\/privacy\.html/.test(picks));
T('the FAQ and the VIP strip no longer say the picks show in a private Telegram', !/in a private Telegram/.test(app) && !/In the private Telegram/.test(app) && /Right here in the app, the minute the card locks/.test(app));

/* 4 · one record, said plainly */
const md = (app.match(/const monthDay = .*\n/) || [''])[0], noon = (app.match(/const noon = .*\n/) || [''])[0], esc = (app.match(/const esc = .*\n/) || [''])[0], rw = (app.match(/const recWhy = .*\n/) || [''])[0];
let recWhy = null; try { recWhy = new Function(noon + esc + md + rw + '; return recWhy;')(); } catch (e) { T('recWhy loads', false, e.stack); }
const why = recWhy ? recWhy({ w: 83, l: 58, u: 2.98, first: '2026-10-06' }) : '';
T('the record says what it counts: every Best 3 pick since Oct 6, fill days included, vault from Oct 11', /Counts every Best 3 pick graded since Oct 6, fill days included/.test(why) && /Proof Vault<\/a> seals each card from Oct 11 on/.test(why), why);
T('no first date, no note (an empty feed shows nothing)', recWhy && recWhy({}) === '' && recWhy(null) === '');
T('the note rides on Today, on the plans and on Every result', /data-go="receipts">Every result<\/button>\$\{recWhy\(R\)\}/.test(app) && /See every result<\/button> \$\{recWhy\(R\)\}/.test(app) && /<p class="note">\$\{recWhy\(Q\)\}<\/p>\$\{chart\}/.test(app));
T('the Proof Vault says why its count starts later than the app\'s', /The record on TheDesk's card starts on Oct 6, five days earlier/.test(proof));
T('the note has its style', /\.recwhy\{/.test(css));

/* 5 · the old $10/wk store */
const mapLine = (picks.match(/if\(F\.subscribe&&\/[^\n]*\n/) || [''])[0];
const mapOf = u => { const F = { subscribe: u }; new Function('F', mapLine)(F); return F.subscribe; };
T('the old store link goes to the monthly checkout on the old picks page', mapLine && mapOf('https://whop.com/ironsilkweekly/thedesk-vip') === 'https://whop.com/thedesk-app/thedesk-vip-monthly/', mapLine);
T('any other checkout link is left alone', mapLine && mapOf('https://whop.com/thedesk-app/thedesk-vip-yearly/') === 'https://whop.com/thedesk-app/thedesk-vip-yearly/' && mapOf('https://whop.com/thedesk') === 'https://whop.com/thedesk');
T('the app\'s Join VIP button already prefers the new store over the feed\'s link', /const joinUrl = F => okUrl\(CFG\.whop\.month\) \|\| okUrl\(\(F \|\| \{\}\)\.subscribe\)/.test(app) && /whop\.com\/thedesk-app\/thedesk-vip-monthly/.test(app));

/* the app with its switches off has a Terms and a Privacy of its own (switches/): play money only, nothing for sale, and a way in for an old order */
{ const S1 = rd('switches/terms.slim.txt'), P1 = rd('switches/privacy.slim.txt'), t1 = S1.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); T('the slim Terms: play money, no wagers, no guarantee, 21 and over, no plan and no price', /doesn't take wagers/.test(t1) && /can't be cashed out/.test(t1) && /never sold here/.test(t1) && /don't promise what happens next/.test(t1) && /21 or older/.test(t1) && /1-800-MY-RESET/.test(t1) && !/\$\d|The plans|League pass|sportsbook|paused/i.test(t1));
  T('…an order on Whop still has its cancel, refund and key', /If you have an order on Whop/.test(t1) && /always refunded/.test(t1) && /href="\.\/\?key=1#me"/.test(S1)); T('…and the slim Privacy still says what an account, a key and an alert keep', /Your account and your picks/.test(P1) && /license key/.test(P1) && /push address/.test(P1) && !/paused/i.test(P1)); }

/* 6 · 21 and over, once per phone */
function boot(opt = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://ironsilkweekly.com/desk/' }), w = dom.window;
  if (opt.webdriver) Object.defineProperty(w.navigator, 'webdriver', { get: () => true });
  const mem = opt.mem || {}, store = { get: k => mem[k], set: (k, v) => { mem[k] = v; } };
  const src = `const SOFT = 'soft', PAUSED = ${!!opt.slim}; ` + door.replace(/^import .*$/gm, '').replace(/^export /gm, '').replace(/\bexport const /g, 'const ');
  const api = new Function('document', 'navigator', src + '; return { doorApi, doorAct };')(w.document, w.navigator);
  api.doorApi({ S: { feed: {} }, store, standalone: () => false, openGuide() {}, go() {}, today() {} });
  return { w, d: w.document, mem, api };
}
let b = boot();
T('a first visit opens the 21+ sheet over the card and holds the page still', !!b.d.querySelector('#ageRoot .agesheet') && b.d.documentElement.classList.contains('howon') && /21 and over/.test(b.d.querySelector('#ageRoot').textContent));
T('the sheet says TheDesk takes no bets and gives the help line, Terms and Privacy', /doesn’t take bets/.test(b.d.body.textContent) && /1-800-MY-RESET/.test(b.d.body.textContent) && !!b.d.querySelector('#ageRoot a[href="terms.html"]') && !!b.d.querySelector('#ageRoot a[href="privacy.html"]'));
const yes = b.d.querySelector('[data-act="ageyes"]'); b.api.doorAct('ageyes', yes, { target: yes });
T('"I’m 21 or older" closes it, frees the page and is kept on the phone', !b.d.querySelector('#ageRoot') && !b.d.documentElement.classList.contains('howon') && b.mem.age21 === 1);
b = boot({ mem: { age21: 1 } });
T('the next visit goes straight to the card', !b.d.querySelector('#ageRoot'));
b = boot(); const no = b.d.querySelector('[data-act="ageno"]'); b.api.doorAct('ageno', no, { target: no });
T('"I’m under 21" keeps the sheet up, says TheDesk isn’t for them yet, and offers the help line', !!b.d.querySelector('#ageRoot') && /isn’t/.test(b.d.querySelector('#ageRoot').textContent) && /for you yet/.test(b.d.querySelector('#ageRoot').textContent) && /1-800-MY-RESET/.test(b.d.querySelector('#ageRoot').textContent) && !b.mem.age21);
b = boot({ webdriver: true });
T('automated test browsers skip the sheet (the app harnesses click through the card)', !b.d.querySelector('#ageRoot'));

/* 7 · the build (versions read as numbers: at least this release, and the shell keeps the ones the page loads) */
const ver = (s, re) => +((s.match(re) || [])[1] || 0);
T('app v132+ and shell v136+; the shell keeps terms.html and the door.js the app loads; app.js under its 460 KB budget',
  ver(idx, /app\.js\?v=(\d+)/) >= 132 && ver(idx, /app\.css\?v=(\d+)/) >= 85 && ver(sw, /thedesk-shell-v(\d+)/) >= 136 && ver(sw, /'app\.js\?v=(\d+)'/) === ver(idx, /app\.js\?v=(\d+)/) && ver(sw, /'app\.css\?v=(\d+)'/) === ver(idx, /app\.css\?v=(\d+)/) && /'terms\.html'/.test(sw) && ver(app, /from '\.\/door\.js\?v=(\d+)'/) >= 2 && ver(sw, /'door\.js\?v=(\d+)'/) === ver(app, /from '\.\/door\.js\?v=(\d+)'/) && Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
