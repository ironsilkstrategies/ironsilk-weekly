/* v3.5.47 · Nov 30, Chris ("Yes to all"): "Connect checkout to accounts. Right now VIP is a Whop link, and you mark members by hand.
   Buying on Whop should unlock VIP and Back a Character in the app automatically, until renewal, with the purchase checked against Whop
   on our side." chat/whop-lib.mjs reads Whop's membership; the worker's /acct/vip/claim binds one membership to one account; /acct/me
   looks again near the end of each period; the owner's numbers count who pays. Whop is mocked: no network. */
import path from 'path'; import { fileURLToPath } from 'url';
const W = path.dirname(fileURLToPath(import.meta.url)); const out = []; const T = (n, ok, d) => out.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${ok || d == null ? '' : '  — ' + String(d).slice(0, 600)}`);
try {
  const L = await import(path.join(W, 'chat/whop-lib.mjs'));
  const { whopRead, whopFetch, keyOk, vipOf, whopDue, WHOP_GRACE, WHOP_FOREVER } = L;
  const now = Date.parse('2026-11-30T20:00:00Z'), end = '2026-12-30T20:00:00.000Z', P = 'prod_TheDeskVIP1';
  const mem = (o = {}) => ({ id: 'mem_AbC123xyz', status: 'active', product_id: P, current_period_end: end, expires_at: null, cancel_at_period_end: false, license_key: 'WHOP-AAAA-BBBB-CCCC', phone_number: '+15550001111', user_id: 'user_x1', ...o });
  /* 1 · reading Whop's membership */
  let M = whopRead(mem(), now, P);
  T('an active membership unlocks until its period ends, plus a day of grace for a renewal that posts late', M.ok && M.st === 'active' && M.until === Date.parse(end) + WHOP_GRACE && M.end === Date.parse(end) && M.cancel === false, JSON.stringify(M));
  T('…and keeps nothing personal: no phone, no Whop user, no full key', !('phone_number' in M) && !JSON.stringify(M).includes('5550001111') && !JSON.stringify(M).includes('user_x1') && !JSON.stringify(M).includes('WHOP-'), JSON.stringify(M));
  T('trialing unlocks; past_due (Whop\'s grace after a failed payment) unlocks a day at a time; a one-time purchase with no end lasts', whopRead(mem({ status: 'trialing' }), now, P).ok
    && (x => x.ok && x.until === now + WHOP_GRACE)(whopRead(mem({ status: 'past_due', current_period_end: '2026-11-29T00:00:00Z' }), now, P))
    && (x => x.ok && x.until === now + WHOP_FOREVER)(whopRead(mem({ status: 'completed', current_period_end: null }), now, P)));
  T('canceled, expired, unresolved and scheduled don\'t unlock', ['canceled', 'expired', 'unresolved', 'scheduled'].every(s => (x => !x.ok && x.why === 'status' && x.until === 0)(whopRead(mem({ status: s }), now, P))));
  /* v3.5.50 · Dec 1 ("Build it"): TheDesk's own plans are built in, so with no setting a product outside them is refused, not taken */
  T('a membership in another Whop product doesn\'t unlock (WHOP_PRODUCT_ID), a list of products is fine, and with no setting an outside product is refused', (x => !x.ok && x.why === 'product')(whopRead(mem({ product_id: 'prod_Other' }), now, P))
    && whopRead(mem(), now, 'prod_A, ' + P).ok && (x => !x.ok && x.why === 'product')(whopRead(mem({ product_id: 'prod_Other' }), now, '')));
  T('set to cancel at the period end: still on until then, marked as ending', (x => x.ok && x.cancel === true)(whopRead(mem({ cancel_at_period_end: true }), now, P)));
  T('a period that ended long ago doesn\'t unlock', (x => !x.ok && x.why === 'ended')(whopRead(mem({ current_period_end: '2026-10-01T00:00:00Z' }), now, P)));
  T('junk is refused', !whopRead(null, now, P).ok && !whopRead({ id: 'x' }, now, P).ok && whopRead({ id: 'x' }, now, P).why === 'bad');
  T('keys: a Whop license key or a mem_ ID, letters, numbers, - and _ only', keyOk('WHOP-AAAA-BBBB-CCCC') && keyOk(' mem_AbC123xyz ') && !keyOk('../../x') && !keyOk('a b c d e f') && !keyOk('short') && !keyOk(42) && !keyOk('x'.repeat(81)));
  /* 2 · asking Whop */
  const seen = []; const fx = st => async (u, init) => { seen.push({ u, auth: init.headers.authorization }); return st === 200 ? { ok: true, status: 200, json: async () => mem() } : { ok: false, status: st, json: async () => ({ error: { message: 'nope' } }) }; };
  let r = await whopFetch('WHOP-AAAA-BBBB-CCCC', { WHOP_API_KEY: 'sk_live_secret' }, fx(200));
  T('Whop is asked at /api/v1/memberships/{key} with the API key as a Bearer token', r.ok && seen[0].u === 'https://api.whop.com/api/v1/memberships/WHOP-AAAA-BBBB-CCCC' && seen[0].auth === 'Bearer sk_live_secret' && r.m.id === 'mem_AbC123xyz');
  r = await whopFetch('a/b?c', { WHOP_API_KEY: 'k' }, fx(404));
  T('…the key is escaped into the path; a miss comes back as its status, without Whop\'s words or the API key', !r.ok && r.status === 404 && seen[1].u.endsWith('/a%2Fb%3Fc') && !JSON.stringify(r).includes('nope') && !JSON.stringify(r).includes('"k"'));
  T('no API key: nothing is asked; Whop down: status 0', (await whopFetch('WHOP-1234-5678', {}, fx(200))).status === 503 && seen.length === 2 && (await whopFetch('WHOP-1234-5678', { WHOP_API_KEY: 'k' }, async () => { throw new Error('down'); })).status === 0);
  T('the VIP date is the larger of the desk\'s own grant and a live Whop membership', vipOf({ vipHand: 5, whop: { st: 'active', until: 9 } }) === 9 && vipOf({ vipHand: 12, whop: { st: 'active', until: 9 } }) === 12 && vipOf({ vipHand: 5, whop: { st: 'canceled', until: 9 } }) === 5 && vipOf({}) === 0);
  T('look again only near the end of a live period, once an hour', whopDue({ whop: { id: 'mem_1', st: 'active', until: now + 864e5, chk: now - 2 * 36e5 } }, now) && !whopDue({ whop: { id: 'mem_1', st: 'active', until: now + 864e5, chk: now - 60e3 } }, now)
    && !whopDue({ whop: { id: 'mem_1', st: 'active', until: now + 20 * 864e5, chk: 0 } }, now) && !whopDue({ whop: { id: 'mem_1', st: 'canceled', until: 0, chk: 0 } }, now) && !whopDue({}, now));

  /* 3 · the chat worker */
  const { Accounts } = await import(path.join(W, 'chat/worker.mjs'));
  const m = new Map(), storage = { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async k => { for (const x of [].concat(k)) m.delete(x); }, list: async ({ prefix = '' } = {}) => new Map([...m.keys()].sort().filter(k => k.startsWith(prefix)).map(k => [k, structuredClone(m.get(k))])) };
  let clock = now, whop = mem(), whopSt = 200, calls = 0;
  const wfetch = async (u, init) => { if (!String(u).startsWith('https://api.whop.com/')) throw new Error('unexpected fetch ' + u); calls++; const id = decodeURIComponent(String(u).split('/').pop());
    if (whopSt !== 200 || (id !== whop.id && id !== whop.license_key)) return { ok: false, status: whopSt === 200 ? 404 : whopSt, json: async () => ({}) }; return { ok: true, status: 200, json: async () => structuredClone(whop) }; };
  const env = { ALLOW_ORIGINS: 'https://ironsilkweekly.com', ADMIN_CODE: 'OWNER-CODE-THAT-IS-LONG-ENOUGH-1', WHOP_API_KEY: 'sk_test_whop', WHOP_PRODUCT_ID: P };
  const A = new Accounts({ storage }, env, { now: () => clock, fetch: wfetch });
  const call = async (p, body, h = {}) => { const r = await A.fetch(new Request('https://x.test' + p, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com', 'cf-connecting-ip': '203.0.113.' + Math.floor(Math.random() * 250), ...h }, body: JSON.stringify(body) })); return { status: r.status, j: await r.json() }; };
  const a1 = (await call('/acct/signup', { name: 'Buyer One', pass: 'longenough1', age21: true })).j.token, a2 = (await call('/acct/signup', { name: 'Friend Two', pass: 'longenough1', age21: true })).j.token;
  const own = (await call('/acct/login', { name: 'TheDesk', pass: env.ADMIN_CODE })).j.token;
  let me = (await call('/acct/me', { token: a1 })).j;
  T('before claiming: not a member, and the app is told checkout is connected', me.member === false && me.checkout === true && me.whop === null && calls === 0, JSON.stringify({ member: me.member, checkout: me.checkout, whop: me.whop }));
  T('claiming needs an account', (await call('/acct/vip/claim', { key: 'WHOP-AAAA-BBBB-CCCC' })).status === 401);
  T('a key that isn\'t one is refused without asking Whop', (await call('/acct/vip/claim', { token: a1, key: 'not a key!' })).status === 400 && calls === 0);
  r = await call('/acct/vip/claim', { token: a1, key: 'WHOP-ZZZZ-ZZZZ-ZZZZ' });
  T('a key Whop doesn\'t know: 404, in plain words', r.status === 404 && /Whop/.test(r.j.error) && calls === 1, JSON.stringify(r));
  r = await call('/acct/vip/claim', { token: a1, key: ' WHOP-AAAA-BBBB-CCCC ' });
  me = (await call('/acct/me', { token: a1 })).j;
  T('the right key unlocks the account at once, until the period ends plus a day', r.status === 200 && r.j.ok && r.j.until === Date.parse(end) + WHOP_GRACE && me.member === true && me.vip === Date.parse(end) + WHOP_GRACE, JSON.stringify(r.j));
  const u1 = m.get('u:buyer one');
  T('…the account keeps the membership ID, status, product, dates and the key\'s last four, nothing personal', u1.whop.id === 'mem_AbC123xyz' && u1.whop.st === 'active' && u1.whop.prod === P && u1.whop.k4 === 'CCCC' && !JSON.stringify(u1).includes('5550001111') && !JSON.stringify(u1).includes('WHOP-AAAA') && !JSON.stringify(u1).includes('user_x1') && m.get('whop:mem_AbC123xyz') === 'buyer one', JSON.stringify(u1.whop));
  T('…the app sees its status for the account room', me.whop && me.whop.st === 'active' && me.whop.k4 === 'CCCC' && me.whop.cancel === false && !('id' in me.whop), JSON.stringify(me.whop));
  r = await call('/acct/vip/claim', { token: a2, key: 'WHOP-AAAA-BBBB-CCCC' });
  T('one membership unlocks one account: a friend with the same key gets a 409', r.status === 409 && (await call('/acct/me', { token: a2 })).j.member === false, JSON.stringify(r));
  T('…the buyer can claim it again (it just refreshes)', (await call('/acct/vip/claim', { token: a1, key: 'mem_AbC123xyz' })).status === 200);
  /* backing a character works for a Whop member */
  const sk = (await import('node:crypto')).createHmac('sha256', env.ADMIN_CODE).update('thedesk-push-v1').digest('hex');
  await call('/acct/bank/put', { d: '2026-11-30', chars: [{ v: 'Judge', name: 'The Judge', picks: [{ sp: 'nba', game: 'A@B', pick: 'A ML', price: -110, p: 0.66, start: '2026-12-01T01:00Z' }] }] }, { 'x-push-key': sk });
  r = await call('/acct/bank/back', { token: a1, v: 'Judge' });
  T('a Whop member can Back a Character', r.status === 200 && r.j.ok, JSON.stringify(r));
  /* the wrong product, too many tries */
  whop = mem({ id: 'mem_Other99', license_key: 'WHOP-OTHR-OTHR-OTHR', product_id: 'prod_Other' });
  r = await call('/acct/vip/claim', { token: a2, key: 'WHOP-OTHR-OTHR-OTHR' });
  T('a key for another Whop product: 403, and it stays a free account', r.status === 403 && /product/i.test(r.j.error) && (await call('/acct/me', { token: a2 })).j.member === false, JSON.stringify(r));
  for (let i = 0; i < 8; i++) await call('/acct/vip/claim', { token: a2, key: 'WHOP-GUES-S000-000' + i });
  r = await call('/acct/vip/claim', { token: a2, key: 'WHOP-AAAA-BBBB-CCCC' });
  T('guessing stops after 8 misses in an hour (429), and an hour later it can try again', r.status === 429 && (clock += 36e5 + 1000, (await call('/acct/vip/claim', { token: a2, key: 'WHOP-NOPE-NOPE-NOPE' })).status === 404), JSON.stringify(r));
  whop = mem({ status: 'canceled', id: 'mem_Gone001', license_key: 'WHOP-GONE-GONE-GONE' });
  r = await call('/acct/vip/claim', { token: a2, key: 'WHOP-GONE-GONE-GONE' });
  T('a canceled membership doesn\'t unlock, and says so', r.status === 402 && /canceled/.test(r.j.error) && !m.get('whop:mem_Gone001'), JSON.stringify(r));
  whopSt = 500; r = await call('/acct/vip/claim', { token: a2, key: 'WHOP-AAAA-BBBB-CCCC' }); whopSt = 200;
  T('Whop down: 502, try again, nothing changes', r.status === 502 && (await call('/acct/me', { token: a2 })).j.member === false);
  /* 4 · near the end of the period /acct/me looks again: renewed → extended; canceled → off; once an hour at most */
  whop = mem();
  clock = Date.parse(end) - 864e5; let c0 = calls;
  me = (await call('/acct/me', { token: a1 })).j;
  T('a day before the period ends, opening the app looks at Whop again (still active: no change)', calls === c0 + 1 && me.member === true);
  me = (await call('/acct/me', { token: a1 })).j;
  T('…but not again within the hour', calls === c0 + 1);
  whop = mem({ current_period_end: '2027-01-30T20:00:00.000Z' }); clock += 36e5 + 1000;
  me = (await call('/acct/me', { token: a1 })).j;
  T('renewed on Whop: the next look carries VIP to the new period end', me.member === true && me.vip === Date.parse('2027-01-30T20:00:00.000Z') + WHOP_GRACE && calls === c0 + 2, JSON.stringify({ vip: me.vip }));
  whop = mem({ status: 'canceled', current_period_end: '2027-01-30T20:00:00.000Z' }); clock = Date.parse('2027-01-29T20:00:00Z');
  me = (await call('/acct/me', { token: a1 })).j;
  T('canceled on Whop: the next look turns VIP off, and it stops asking', me.member === false && m.get('u:buyer one').whop.st === 'canceled' && (c0 = calls, clock += 5 * 36e5, (await call('/acct/me', { token: a1 })).j, calls === c0), JSON.stringify(m.get('u:buyer one').whop));
  whop = mem({ id: 'mem_Late001', license_key: 'WHOP-LATE-LATE-LATE', current_period_end: '2027-03-01T00:00:00Z' });
  /* 5 · the owner: a hand grant and a Whop membership add up; ending by hand doesn't end what was paid on Whop */
  clock = Date.parse('2027-01-29T22:00:00Z');
  T('Friend Two buys their own: unlocked', (await call('/acct/vip/claim', { token: a2, key: 'WHOP-LATE-LATE-LATE' })).status === 200);
  r = await call('/acct/admin', { token: own, act: 'vip', name: 'Friend Two', days: 0 });
  T('ending a membership by hand leaves what Whop says was paid for', r.status === 200 && r.j.vip === Date.parse('2027-03-01T00:00:00Z') + WHOP_GRACE && (await call('/acct/me', { token: a2 })).j.member === true, JSON.stringify(r.j));
  r = await call('/acct/admin', { token: own, act: 'vip', name: 'Friend Two', days: 60 });
  T('a hand grant longer than the Whop period wins', r.j.vip === clock + 60 * 864e5);
  r = await call('/acct/admin', { token: own, act: 'user', name: 'Friend Two' });
  T('the admin view shows the Whop membership (status, dates, last four) and the hand grant', r.j.user.whop && r.j.user.whop.st === 'active' && r.j.user.whop.k4 === 'LATE' && r.j.user.whop.id === 'mem_Late001' && r.j.user.vipHand === clock + 60 * 864e5, JSON.stringify(r.j.user.whop));
  r = await call('/acct/admin', { token: own, act: 'whopfree', name: 'Friend Two' });
  T('the owner can free a membership from an account (a wrong claim): the binding goes, the hand grant stays', r.status === 200 && !m.get('whop:mem_Late001') && !m.get('u:friend two').whop && (await call('/acct/me', { token: a2 })).j.member === true);
  /* 6 · the owner's numbers */
  clock = Date.parse('2027-01-29T22:30:00Z');
  await call('/acct/cotd', { token: a1 }); await call('/acct/cotd', { token: a1 }); await call('/acct/cotd', { token: a2 });
  const st = (await call('/acct/admin', { token: own, act: 'stats' })).j;
  T('the owner\'s numbers: paid members (no owner), how many through Whop, free-to-paid, books backed, Character of the Day readers today', st.k.paid === 1 && st.k.whop === 0 && st.k.conv === 50 && st.k.backed === 1 && st.k.backers === 1 && st.k.cotd1 === 2 && st.k.checkout === true, JSON.stringify({ paid: st.k.paid, whop: st.k.whop, conv: st.k.conv, backed: st.k.backed, backers: st.k.backers, cotd1: st.k.cotd1 }));
  T('…the last 14 days carry the readers and the new paid members by day', Array.isArray(st.days) && st.days.length === 14 && st.days[13].cv === 2 && st.days.every(x => 'pd' in x && 'cv' in x), JSON.stringify(st.days[13]));
  T('…alert subscribers are blank without the alerts object, never a guess', st.k.alerts === null);
  /* 7 · not connected */
  const A2 = new Accounts({ storage }, { ...env, WHOP_API_KEY: '' }, { now: () => clock, fetch: wfetch });
  const r2 = await A2.fetch(new Request('https://x.test/acct/vip/claim', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://ironsilkweekly.com' }, body: JSON.stringify({ token: a2, key: 'WHOP-AAAA-BBBB-CCCC' }) }));
  const me2 = await (await A2.fetch(new Request('https://x.test/acct/me', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: a2 }) }))).json();
  T('without the Whop key the claim says checkout isn\'t connected (503) and the app hides the claim box', r2.status === 503 && me2.checkout === false);
  /* 8 · the deploy hands the key over as a secret, never in a file */
  const fs = await import('fs'), yml = fs.readFileSync(path.join(W, '.github/workflows/chat-deploy.yml'), 'utf8'), toml = fs.readFileSync(path.join(W, 'chat/wrangler.toml'), 'utf8');
  T('the chat deploy sets WHOP_API_KEY (and WHOP_PRODUCT_ID) from GitHub secrets with wrangler secret put, only when set', /WHOP_API_KEY:\s*\$\{\{\s*secrets\.WHOP_API_KEY\s*\}\}/.test(yml) && /secret put WHOP_API_KEY/.test(yml) && /secret put WHOP_PRODUCT_ID/.test(yml) && /if \[ -n "\$WHOP_API_KEY" \]/.test(yml) && !/sk_|apik_/.test(toml + yml));
} catch (e) { T('ran without crashing', false, e && e.stack || e); }
console.log(out.join('\n')); const fail = out.filter(x => x.startsWith('FAIL')).length; console.log(`\n${out.length - fail} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
