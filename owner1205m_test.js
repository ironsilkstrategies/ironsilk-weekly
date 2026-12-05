/* v3.5.54 · Dec 5, the machine side of the founder fix: once the card locks, publishing hands the members' card straight to the server
   (/acct/card/own) with the owner's sign-in from this phone, else the GitHub key that publishes the site; it records what happened. */
const { JSDOM } = require('jsdom'); const fs = require('fs'); const path = require('path'); const W = __dirname;
const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 400)}`);
const NOW = '2026-12-05T15:05:00Z';
let html = fs.readFileSync(path.join(W, 'nba.html'), 'utf8');
html = html.replace(/<script src="([^"?]+)\?v=[^"]+"><\/script>/g, (m, f) => `<script>${fs.readFileSync(path.join(W, f), 'utf8')}</script>`);
const posts = []; let status = 200;
const w = new JSDOM(html, { runScripts: 'dangerously', url: 'https://ironsilkweekly.com/nba.html', pretendToBeVisual: true, beforeParse(x) {
  const RD = x.Date; const T0 = RD.now(); class FD extends RD { constructor(...a) { super(...(a.length ? a : [RD.parse(NOW) + (RD.now() - T0)])); } static now() { return RD.parse(NOW) + (RD.now() - T0); } } x.Date = FD;
  x.__NO_GRADELOOP__ = true; x.__NO_REOPEN__ = true; x.__NO_BACKFILL__ = true;
  x.fetch = (u, o) => { if (String(u).includes('/acct/card/own')) { const b = JSON.parse(o.body); posts.push(b); const ok = b.token ? status === 200 : true; return Promise.resolve({ ok, status: ok ? 200 : 403, json: () => Promise.resolve({ ok }) }); }
    return Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, json: () => Promise.resolve({}), text: () => Promise.resolve('') }); };
  x.scrollTo = () => { }; x.alert = () => { }; x.confirm = () => true; x.localStorage.setItem('d4.setupDone', '1'); } }).window;
const E = c => w.eval(c);
setTimeout(async () => { try {
  T('deskCardPut is on the machine', E(`typeof deskCardPut`) === 'function');
  E(`window.__S={locked:false,d:today(),lockedAt:Date.now()};best5State=()=>window.__S;publicFeedCore=()=>({today:{d:today(),picks:[{sp:'nba',pick:'Knicks -4'}]},board:{rows:[1]},founder:{n:1},vip:{x:1},secret:'never'});`);
  let r = await E(`deskCardPut(true)`);
  T('before the lock nothing is sent (no picks exist yet for anyone)', r === null && posts.length === 0);
  E(`window.__S.locked=true;localStorage.setItem('tdp.acct',JSON.stringify({token:'OWNTOKEN',name:'TheDesk',owner:true}));set(LS.ghtoken,'ghp_${'w'.repeat(36)}');`);
  r = await E(`deskCardPut(true)`);
  const p = posts[0] || {};
  T('locked: the card goes to /acct/card/own with the owner\'s sign-in first', r && r.ok && r.by === 'owner' && p.token === 'OWNTOKEN' && !p.gh, JSON.stringify(r));
  T('…carrying the members\' form (picks, board, founder, VIP), nothing else', p.card && p.card.today && p.card.board && p.card.founder && p.card.vip && !p.card.secret && p.sig);
  T('…and it\'s recorded on the phone', JSON.parse(E(`JSON.stringify(get('d4.cardput'))`)).ok === true);
  const n = posts.length; r = await E(`deskCardPut()`);
  T('the 2-minute re-check doesn\'t resend inside 2 minutes', r === null && posts.length === n);
  status = 403; posts.length = 0; r = await E(`deskCardPut(true)`);
  T('if the owner sign-in is refused, the GitHub key that publishes the site is tried next', r && r.ok && r.by === 'github' && posts.length === 2 && posts[1].gh, JSON.stringify(r));
  E(`localStorage.removeItem('tdp.acct');set(LS.ghtoken,'');set(SYNC.token,'');`); posts.length = 0; r = await E(`deskCardPut(true)`);
  T('with neither on the phone it says so instead of failing quietly', r && r.ok === false && /no owner sign-in or GitHub key/.test(r.why) && posts.length === 0, JSON.stringify(r));
  E(`window.__sync=0;tgwOn=()=>true;deskWorkerSync=()=>{window.__sync++;};set('d4.tgwtry',0);set('d4.tgwlast',{d:today(),ts:Date.now()-3600e3});window.__S.lockedAt=Date.now()-60e3;deskCardDue(today());`);
  T('deskCardDue: a hand-off from before the lock doesn\'t count, so the locked card is handed off', E(`window.__sync`) === 1);
  E(`set('d4.tgwtry',0);set('d4.tgwlast',{d:today(),ts:Date.now()});deskCardDue(today());`);
  T('…one after the lock does', E(`window.__sync`) === 1);
} catch (e) { T('no crash', false, e.stack); }
  console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0); }, 2500);
