/* v3.5.61 · Dec 6, Chris: "even if you sign up without a paid subscription you can use the regular chat" (no invite code).
   The server side (free accounts join, the owner's account joins as TheDesk, the VIP lounge stays Yearly-only) is in plans1201_test.mjs;
   this checks the app's door to the regular chat. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 400)}`);
try {
  const M = await import(path.join(W, 'desk/member.js')); const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const out0 = M.chatForm(null, null, esc), free = M.chatForm({ name: 'Free Fan', access: { paid: false } }, { name: 'Free Fan' }, esc);
  const early = M.chatForm(null, { name: 'Early Fan' }, esc), own = M.chatForm({ name: 'TheDesk', owner: true, access: { paid: true } }, { owner: true }, esc);
  T('signed out: told to sign in (a free account works), no form and no invite code box', /data-go="me"/.test(out0) && /free account/i.test(out0) && !/data-form/.test(out0) && !/name="code"[^>]*placeholder/.test(out0) && !/DESK-/.test(out0), out0);
  T('a free account gets the join form, its name filled in, no invite code box', /data-form="chat-join"/.test(free) && /value="Free Fan"/.test(free) && /type="hidden" name="code" value=""/.test(free) && !/placeholder="DESK-/.test(free), free);
  T('signed in before the account has loaded: still the join form', /data-form="chat-join"/.test(early) && /value="Early Fan"/.test(early), early);
  T('the owner posts as TheDesk', /name="name" value="TheDesk"/.test(own) && /Post as TheDesk/.test(own), own);
  const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
  T('the chat page uses it, and no longer asks for an invite code', /chatForm\(AC\.me, acctPass\(\), esc\)/.test(app) && !/placeholder="DESK-XXXXX"/.test(app) && !/posting takes an invite code/.test(app) && /Anyone signed in posts, free accounts too/.test(app));
  const mv = (app.match(/member\.js\?v=(\d+)/) || [])[1], av = (idx.match(/app\.js\?v=(\d+)/) || [])[1];
  T('the app and the offline shell load the same new files', +mv >= 4 && sw.includes(`'member.js?v=${mv}'`) && sw.includes(`'app.js?v=${av}'`) && +av >= 116, [mv, av]);
  T('app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
  const wk = fs.readFileSync(path.join(W, 'chat/worker.mjs'), 'utf8');
  T('the VIP lounge still asks the accounts for a Yearly plan', /\/acct\/year/.test(wk) && /the lounge is for Yearly members/.test(wk));
} catch (e) { T('no crash', false, e && e.stack || e); }
const f = out.filter(x => x.startsWith('FAIL')).length; console.log(out.join('\n')); console.log(`${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
