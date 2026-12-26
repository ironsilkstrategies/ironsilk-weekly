/* v3.5.54 · Dec 5, Chris: "I'm on my founder profile but games are locked for me … I need a permanent fix". The founder's view must not
   wait on the GitHub relay: the machine hands the members' card straight to the server (/acct/card/own), signed in as the owner or with
   the GitHub key that publishes the site. Fake storage, GitHub mocked, no network. */
import { Accounts } from './chat/worker.mjs';
import { ownerNote, CARD } from './desk/member.js';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
function storage() { const m = new Map(); const sorted = () => [...m.keys()].sort();
  return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); },
    list: async ({ prefix = '' } = {}) => new Map(sorted().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) }; }
let clock = Date.parse('2026-12-05T15:05:00Z');
const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1' };
const ctx = { storage: storage() }; const A = new Accounts(ctx, env, { now: () => clock });
let ip = 1; const call = async (path, body) => { const r = await A.fetch(new Request('https://x.test' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '9.9.8.' + (ip++ % 250) }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
/* GitHub: one key can write the site's repo, another can only read it */
const WRITER = 'ghp_' + 'w'.repeat(36), READER = 'ghp_' + 'r'.repeat(36); let ghCalls = 0; const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => { u = String(u); if (u.startsWith('https://api.github.com/repos/')) { ghCalls++; const a = String((o.headers || {}).authorization || '');
    if (a === 'Bearer ' + WRITER) return new Response(JSON.stringify({ permissions: { push: true } }), { status: 200 });
    if (a === 'Bearer ' + READER) return new Response(JSON.stringify({ permissions: { push: false, pull: true } }), { status: 200 });
    return new Response('{}', { status: 401 }); } return realFetch(u, o); };
const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
const mem = (await call('/acct/signup', { name: 'Hoops Fan', pass: 'longenough1', age21: true })).j.token;
T('the owner signs in', !!own && !!mem);
/* no members' card published at all: the owner is told so, not shown a paywall */
let r = await call('/acct/card', { token: own });
T('no card on the server: the owner gets {none} (not a 403 paywall)', r.status === 200 && r.j.none === true && r.j.access && r.j.access.all, JSON.stringify(r.j));
const card = d => ({ today: { d, picks: [{ sp: 'nba', pick: 'Knicks -4', start: d + 'T23:00:00Z' }, { sp: 'nhl', pick: 'Wild ML', start: d + 'T01:00:00Z' }] }, board: { rows: [1, 2] }, founder: { note: 'f' } });
r = await call('/acct/card/own', { token: mem, card: card('2026-12-05') });
T('a member can\'t hand over the card', r.status === 403);
r = await call('/acct/card/own', { gh: 'not a token', card: card('2026-12-05') });
T('a junk key is refused without asking GitHub', r.status === 403 && ghCalls === 0);
r = await call('/acct/card/own', { gh: READER, card: card('2026-12-05') });
T('a GitHub key that can\'t write the site is refused', r.status === 403 && ghCalls === 1);
r = await call('/acct/card/own', { gh: 'ghp_' + 'x'.repeat(36), card: card('2026-12-05') });
T('a key GitHub rejects is refused', r.status === 403);
r = await call('/acct/card/own', { token: own, card: card('2026-12-05'), sig: 'abc' });
T('the owner\'s own session hands the card straight to the server', r.status === 200 && r.j.d === '2026-12-05', JSON.stringify(r.j));
T('…stored as from the machine, with its signature', ctx.storage.m.get('card:meta').by === 'machine' && ctx.storage.m.get('card:meta').sig === 'abc');
r = await call('/acct/card', { token: own });
T('the owner now reads every pick, the board and the founder block', r.status === 200 && r.j.card.today.picks.length === 2 && !r.j.card.today.picks.some(x => x.hidden) && r.j.card.board && r.j.card.founder && r.j.last === '2026-12-05', JSON.stringify(r.j).slice(0, 300));
clock += 864e5;
r = await call('/acct/card/own', { gh: WRITER, card: card('2026-12-06') });
T('the GitHub key that publishes the site works too', r.status === 200 && r.j.d === '2026-12-06');
const n = ghCalls; await call('/acct/card/own', { gh: WRITER, card: card('2026-12-06') });
T('…and GitHub is asked once an hour, not on every hand-off', ghCalls === n);
r = await call('/acct/card/put', { card: card('2026-12-05') });
T('the old route still needs its signature', r.status === 403);
r = await call('/acct/card/own', { token: own, card: card('2026-12-05') });
T('a late hand-off of an older day never replaces a newer card', r.status === 200 && r.j.kept === true && ctx.storage.m.get('card:meta').d === '2026-12-06');
r = await call('/acct/card/own', { token: own, card: { today: { d: 'Dec 6' } } });
T('a malformed card is refused', r.status === 400);
r = await call('/acct/card', { token: mem });
T('a free account still can\'t read the members\' card', r.status === 403);
/* the app: an owner with sealed picks is told why, never left at the free page's locks */
const F = { today: { d: '2026-12-06', picks: [{ hidden: true, sp: 'nba' }, { hidden: true, sp: 'nhl' }] } };
CARD.c = null; CARD.why = 'none'; CARD.last = '2026-12-05';
let h = ownerNote(F, { owner: true });
T('owner + sealed picks + no card: a clear reason, the last card day and the fix', /Owner view: picks still sealed/.test(h) && /hasn’t reached the server yet/.test(h) && /Dec 5/.test(h) && /tap Publish/.test(h), h);
CARD.why = 'err'; h = ownerNote(F, { owner: true });
T('…the server not answering is said plainly', /didn’t answer/.test(h));
CARD.why = ''; CARD.c = { today: { d: '2026-12-05' } }; h = ownerNote(F, { owner: true });
T('…another day\'s card on the server is said plainly', /holds the card for Sat, Dec 5/.test(h), h);
T('members and visitors never see the owner note', ownerNote(F, { member: true }) === '' && ownerNote(F, null) === '');
T('no note once the picks are open', ownerNote({ today: { d: '2026-12-06', picks: [{ sp: 'nba', pick: 'x' }] } }, { owner: true }) === '');
/* the shell: the owner never sees Join or Get it now, and the service worker carries the new files */
import { readFileSync, statSync } from 'node:fs';
const css = readFileSync('desk/app.css', 'utf8'), sw = readFileSync('desk/sw.js', 'utf8'), app = readFileSync('desk/app.js', 'utf8');
T('the owner never sees the Join pill or "Get it now"', /\.is-owner \.joinpill,\.is-owner \.getnow\{display:none\}/.test(css));
T('Today shows the owner note above the title', /\$\{ownerNote\(F, AC\.me\)\}<h1 class="title">/.test(app));
T('the service worker ships the new app and member files (network first)', +((sw.match(/member\.js\?v=(\d+)/) || [])[1] || 0) >= 2 && +((sw.match(/app\.js\?v=(\d+)/) || [])[1] || 0) >= 110 && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1] || 0) >= 114);
T('app.js stays under its 460,000 byte budget', statSync('desk/app.js').size < 460000, statSync('desk/app.js').size);
/* the machine hands the card straight over when it publishes */
const core = readFileSync('desk-core.js', 'utf8');
T('the machine posts the card to /acct/card/own at publish and re-checks it', /\/acct\/card\/own/.test(core) && /deskCardPut\(true\)/.test(core) && /deskCardPut\(\);return;/.test(core));
T('an earlier hand-off only counts if it came after the lock', /\(\+L\.ts\|\|0\)>=\(\+\(best5State\(\)\|\|\{\}\)\.lockedAt\|\|0\)/.test(core));
console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
