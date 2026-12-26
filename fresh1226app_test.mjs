/* The public app shows a new version the first time it's opened again, even inside the 10 minutes the site lets a phone reuse a saved page
   (Dec 26, 3:10 PM: a fix was live, he closed and opened the app, and still got the page from before it). Also: redirects work, and offline still opens.
   Run: NODE_PATH=/opt/npm-tools/node_modules node fresh1226app_test.mjs */
import http from 'http'; import fs from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright'); const repo = import.meta.dirname; let ok = 0, bad = 0;
const T = (n, c, x) => { c ? ok++ : bad++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x))); };
const run = async sw => { let ver = 'one', up = true;
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (!up) { q.socket.destroy(); return; }
    if (u === '/desk/sw.js') { s.setHeader('content-type', 'text/javascript'); return s.end(sw); }
    if (u === '/desk/old') { s.statusCode = 301; s.setHeader('location', '/desk/'); return s.end(); }
    if (u === '/desk/' || u === '/desk/index.html') { const tag = '"' + ver + '"'; s.setHeader('cache-control', 'max-age=600'); s.setHeader('etag', tag); if (q.headers['if-none-match'] === tag) { s.statusCode = 304; return s.end(); } s.setHeader('content-type', 'text/html'); return s.end('<title>' + ver + '</title><p>x'); }
    s.setHeader('content-type', 'text/plain'); s.end('ok'); });
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/desk/';
  const b = await chromium.launch(), c = await b.newContext(); let p = await c.newPage(); await p.goto(base);
  await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r)); });
  await p.goto(base + '#today'); await p.close(); p = await c.newPage(); await p.goto(base); const a = await p.title(); await p.close(); ver = 'two'; p = await c.newPage(); await p.goto(base + '#today'); const t = await p.title(); 
  await p.goto(base + 'old'); const rd = [p.url().replace(base, './'), await p.title()]; await p.close(); up = false; p = await c.newPage(); let off = ''; try { await p.goto(base); off = await p.title(); } catch (e) { off = 'ERR ' + e.message.slice(0, 80); }
  T('it opened on the first version', a === 'one', a); T('a new version shows the first time the app is opened again', t === 'two', t);
  T('an address that moved still lands', rd[0] === './' && rd[1] === 'two', rd); T('with no signal the last page still opens', off === 'two', off); await b.close(); srv.close(); };
await run(fs.readFileSync(repo + '/desk/sw.js', 'utf8'));
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
