/* v3.5.106 · Dec 24, Chris: subscribers entered into free merch raffles ("no cost to apply"), and "there's free subscribers who just signed
   up for the app". The Monthly Drop (chat/gw-lib.mjs + the chat worker): one entry per person, the same for a free account and a paid one;
   email entries keyed in by the owner; winners drawn at random without replacement; the whole drawing kept under $500; nothing tied to D$. */
import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
try {
  const L = await import(path.join(W, 'chat/gw-lib.mjs'));
  const now = Date.parse('2026-12-24T18:00:00Z'), close = '2027-01-31T23:00:00-06:00';
  const P = [{ item: 'The Best 3 hoodie', arv: 55 }, { item: 'LOCKED. tee', arv: 30, n: 2 }, { item: 'No Line. No Pick. mug', arv: 22 }];
  let G = L.gwClean({ prizes: P, closes: close }, now);
  T('a drawing opens with its prizes and their total retail value ($137)', G.status === 'open' && G.arv === 137 && G.prizes.length === 3, JSON.stringify(G));
  T('…but not over $500 in prizes, not without a prize, not closing in the past, not longer than 45 days',
    !!L.gwClean({ prizes: [{ item: 'x', arv: 300, n: 2 }], closes: close }, now).error && !!L.gwClean({ prizes: [], closes: close }, now).error
    && !!L.gwClean({ prizes: P, closes: '2026-12-01' }, now).error && !!L.gwClean({ prizes: P, closes: '2027-03-30' }, now).error);
  T('one entry per person: a second tap is "already in", never a second entry', L.gwEnter(G, 'fan', 'app', now, 'Free Fan').ok && L.gwEnter(G, 'fan', 'app', now + 1).already && Object.keys(G.entries).length === 1);
  L.gwEnter(G, 'pal', 'app', now, 'Paid Pal'); L.gwEnter(G, 'e:mail@x.com', 'email', now, 'Mailed In');
  T('drawing waits for the close', !!L.gwDraw(G, () => 0, now).error);
  const after = Date.parse(close) + 1; T('no entries once it closes', !!L.gwEnter(G, 'late', 'app', after).error);
  const seq = [2, 0, 0]; let i = 0; const r = L.gwDraw(G, n => Math.min(seq[i++], n - 1), after);
  T('four prize slots, three entrants: three winners, one prize each, nobody twice', r.ok && r.winners.length === 3 && new Set(r.winners.map(w => w.key)).size === 3 && r.winners[0].prize === 'The Best 3 hoodie', JSON.stringify(r));
  const pub = L.gwPublic(G, after, 'fan');
  T('the public view lists winners as first name + last initial and no entrant list', pub.winners.some(w => w.name === 'Free F.') && !('entries' in pub) && pub.mine === true, JSON.stringify(pub));
  const c = {}; for (let k = 0; k < 6000; k++) { const v = L.cryptoRnd(3); c[v] = (c[v] || 0) + 1; }
  T('the RNG is even across entrants (6,000 draws over 3)', [0, 1, 2].every(v => c[v] > 1800 && c[v] < 2200), JSON.stringify(c));

  /* the chat worker */
  const { Accounts } = await import(path.join(W, 'chat/worker.mjs'));
  const m = new Map(), storage = { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '' } = {}) => new Map([...m.keys()].sort().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) };
  let clock = now; const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1' };
  const A = new Accounts({ storage }, env, { now: () => clock });
  const call = async (p, body, method = 'POST') => { const r = await A.fetch(new Request('https://x.test' + p, method === 'GET' ? { method, headers: { origin: 'https://ironsilkweekly.com' } } : { method, headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '203.0.113.' + Math.floor(Math.random() * 250) }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  const own = (await call('/acct/signup', { name: 'TheOwnerX', pass: 'longenough1', age21: true })).j.token; const ou = m.get('u:theownerx'); ou.owner = true; m.set('u:theownerx', ou);
  for (const [k, v] of m) if (k.startsWith('s:') && v.key === 'theownerx') { v.owner = true; m.set(k, v); }
  const fan = (await call('/acct/signup', { name: 'Free Fan', pass: 'longenough1', age21: true })).j.token, pay = (await call('/acct/signup', { name: 'Paid Pal', pass: 'longenough1', age21: true })).j.token, auto = (await call('/acct/signup', { name: 'Auto Andy', pass: 'longenough1', age21: true })).j.token;
  T('nothing open yet: the public read says so', (await call('/acct/gw', null, 'GET')).j.none === true);
  T('…entering before a drawing opens can still save "keep me in"', (await call('/acct/gw/enter', { token: auto, ok: true, auto: true })).j.auto === true && m.get('u:auto andy').gwAuto === true);
  T('only the owner opens a drawing', (await call('/acct/gw/admin', { token: fan, op: 'open', prizes: P, closes: close })).status === 403);
  let r2 = await call('/acct/gw/admin', { token: own, op: 'open', prizes: P, closes: close });
  T('the owner opens one; "keep me in" members are entered at once', r2.status === 200 && r2.j.gw.n === 1 && !!m.get('gw').entries['auto andy'], JSON.stringify(r2.j));
  T('entering needs the 21+, US-resident and rules confirmation', (await call('/acct/gw/enter', { token: fan })).status === 400);
  T('a free account enters; the same tap twice stays one entry', (await call('/acct/gw/enter', { token: fan, ok: true })).j.mine === true && (await call('/acct/gw/enter', { token: fan, ok: true })).j.n === 2);
  T('a paid member enters the same way, one entry, no more', (await call('/acct/gw/enter', { token: pay, ok: true })).j.n === 3);
  T('the owner can’t enter their own drawing', (await call('/acct/gw/enter', { token: own, ok: true })).status === 400);
  T('the owner keys in a free email entry; the same address twice is one entry', (await call('/acct/gw/admin', { token: own, op: 'add', email: 'Mail@Example.com', name: 'Mailed In' })).j.n === 4 && (await call('/acct/gw/admin', { token: own, op: 'add', email: 'mail@example.com' })).j.already === true);
  T('drawing before the close is refused', (await call('/acct/gw/admin', { token: own, op: 'draw' })).status === 409);
  clock = Date.parse(close) + 60e3; r2 = await call('/acct/gw/admin', { token: own, op: 'draw' });
  T('after the close: four winners from four entrants, one prize each', r2.status === 200 && r2.j.winners.length === 4 && r2.j.pool === 4, JSON.stringify(r2.j));
  const ibs = [...m.keys()].filter(k => k.startsWith('ib:') && (m.get(k).msgs || []).some(x => x.gw));
  T('each app winner gets a desk message in their inbox (the email entrant is reached by email)', ibs.length === 3, ibs.join());
  const pubR = (await call('/acct/gw', null, 'GET')).j;
  T('the public read shows the winners by first name and last initial', pubR.status === 'drawn' && pubR.winners.length === 4 && pubR.winners.every(w => !/@/.test(w.name)), JSON.stringify(pubR));
  T('a member’s own read says whether they won', Array.isArray((await call('/acct/gw', { token: fan })).j.won));
  T('nothing touched a D$ wallet', ['free fan', 'paid pal', 'auto andy'].every(k => (m.get('u:' + k).dd || {}).bal === 1000), JSON.stringify(m.get('u:free fan').dd));
} catch (e) { T('no crash', false, String(e && e.stack || e).slice(0, 900)); }
console.log(out.join('\n')); const f = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - f} pass / ${f} fail`); process.exit(f ? 1 : 0);
