/* v139 · Dec 24, Chris: merch "available for purchase directly thru the app" + free merch drawings for subscribers. desk/merch.js on its own,
   in jsdom: the Shop's five products and its closed-shop state, the Monthly Drop's free-account path, entered state, winners, the owner panel,
   and the rooms list carrying both rooms. */
import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url'; import { JSDOM } from 'jsdom';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 500)}`);
try {
  const dom = new JSDOM('<!doctype html><html><head></head><body><section id="v-shop"></section></body></html>', { url: 'https://ironsilkweekly.com/desk/' });
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, Intl, confirm: () => true });
  const now = Date.now(); let GWD = { none: true }, pass = null, me = null, tab = 'shop'; const calls = [];
  globalThis.fetch = async () => ({ json: async () => GWD });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const api = { esc, acctPass: () => pass, tab: () => tab, toast: () => { }, acctApi: async (p, b) => { calls.push([p, b]); return GWD; } };
  const M = await import(path.join(W, 'desk/merch.js'));
  const tick = () => new Promise(r => setTimeout(r, 10));
  const el = id => document.getElementById(id);
  M.view(api, 'shop'); await tick();
  const sh = el('v-shop').innerHTML;
  T('the Shop shows the five products with their pictures and prices', (sh.match(/class="mx-card/g) || []).length === 5 && /img\/merch\/hoodie-best3\.jpg/.test(sh) && /\$58/.test(sh) && /\$12/.test(sh));
  T('…every picture is in the repo', M.SHOP.items.every(it => fs.existsSync(path.join(W, 'desk/img/merch/' + it.k + '.jpg'))));
  T('…until the owner sets the shop address, every button reads "Opens soon" and nothing links out', (sh.match(/Opens soon/g) || []).length === 5 && !/href="https?:/.test(sh));
  T('…the drawing strip says it’s free, one entry each, and opens the Drop side; the room has a Shop | Monthly Drop switch', /data-act="mxsub" data-k="drop"/.test(sh) && /🎁 Monthly Drop/.test(sh) && /one entry each/i.test(sh));
  T('…and the fine print says checkout and tax are on the partner’s page, never tied to picks or D$', /sales tax/.test(sh) && /never touches your picks/.test(sh));
  M.SHOP.url = 'https://shop.example.com'; M.view(api, 'shop'); await tick();
  T('with the shop address set, each product opens its own page in a new tab', (el('v-shop').innerHTML.match(/href="https:\/\/shop\.example\.com\/products\/[a-z0-9-]+" target="_blank" rel="noopener"/g) || []).length === 5);
  M.SHOP.url = '';
  GWD = { id: 'g1', title: 'The Monthly Drop · January', prizes: [{ item: 'The Best 3 hoodie', arv: 58, n: 1 }, { item: 'LOCKED. tee', arv: 32, n: 2 }], arv: 122, opens: now - 1e3, closes: now + 3 * 864e5, status: 'open', open: true, n: 41, winners: [] };
  tab = 'shop'; M.view(api, 'drop'); await tick(); let d = el('v-shop').innerHTML;
  T('the Drop, signed out: no purchase necessary, prizes with retail values, the clock, and a free sign-up as the way in', /No purchase necessary/.test(d) && /Retail value \$58/.test(d) && /2 × LOCKED\. tee/.test(d) && /Closes in/.test(d) && />41</.test(d) && /Enter free with a free account/.test(d) && /data-go="me"/.test(d), d.slice(0, 400));
  T('…the email entry and official rules are linked, 21+ and void where prohibited', /drop-rules\.html/.test(d) && /Enter free by email/.test(d) && /21\+/.test(d) && /void where prohibited/.test(d));
  pass = { token: 'tok-aaaaaaaaaaaaaaaaaaaa', name: 'Free Fan' }; GWD = { ...GWD, mine: false, won: [], auto: false, hist: [] };
  M.view(api, 'drop'); await new Promise(r => setTimeout(r, 40)); d = el('v-shop').innerHTML;
  T('signed in, not entered: the confirm box (21+, US, rules) and one Enter button', /id="gwOk"/.test(d) && /data-act="gwenter"/.test(d) && /Keep me in every month/.test(d));
  el('v-shop').querySelector('[data-act="gwenter"]').click(); await tick();
  T('…Enter does nothing until the box is ticked', !calls.some(c => c[0] === '/acct/gw/enter'));
  el('gwOk').checked = true; GWD = { ...GWD, mine: true, n: 42 }; el('v-shop').querySelector('[data-act="gwenter"]').click(); await new Promise(r => setTimeout(r, 40));
  T('…ticked, it sends one entry (ok: true) and the page shows "You’re in"', calls.some(c => c[0] === '/acct/gw/enter' && c[1].ok === true) && /You’re in/.test(el('v-shop').innerHTML));
  GWD = { ...GWD, status: 'drawn', open: false, drawnAt: now, winners: [{ name: 'Free F.', prize: 'The Best 3 hoodie' }], won: ['The Best 3 hoodie'] };
  M.view(api, 'drop'); await new Promise(r => setTimeout(r, 40)); d = el('v-shop').innerHTML;
  T('drawn: the winner sees it and where the claim message is; winners listed by first name + initial', /You won The Best 3 hoodie/.test(d) && /Free F\./.test(d) && !/data-act="gwenter"/.test(d));
  pass = { token: 'tok-bbbbbbbbbbbbbbbbbbbb', name: 'TheOwner', owner: true }; GWD = { none: true }; M.view(api, 'drop'); await new Promise(r => setTimeout(r, 40)); d = el('v-shop').innerHTML;
  T('the owner gets the panel to open a drawing (prize lines, close time), and no Enter button', /data-act="gwopen"/.test(d) && /id="gwPrizes"/.test(d) && !/data-act="gwenter"/.test(d));
  const rooms = fs.readFileSync(path.join(W, 'desk/rooms.js'), 'utf8'), app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
  T('the Rooms sheet lists Shop & Monthly Drop; the app routes #shop to merch.js; the page has the view; the shell caches the module and its css', /\['shop', 'Shop & Monthly Drop'/.test(rooms) && /'u', 'shop'\]/.test(app) && /shop: \(\) => import\('\.\/merch\.js\?v=1'\)/.test(app) && /id="v-shop"/.test(idx) && /'merch\.js\?v=1', 'merch\.css\?v=1'/.test(sw));
  const rules = fs.readFileSync(path.join(W, 'desk/drop-rules.html'), 'utf8');
  T('the official rules page is marked a draft and kept out of search until it’s approved', /Draft for legal review/.test(rules) && /noindex/.test(rules) && /NO PURCHASE OR PAYMENT OF ANY KIND IS NECESSARY/.test(rules));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 900)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
