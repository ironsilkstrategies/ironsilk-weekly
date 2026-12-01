/* 🔐 THE PROOF VAULT (Dec 1, kit item #8): one public page that shows every card was locked before its games.
   The phone already publishes each day's card to the site as public/picks-YYYY-MM-DD.json with a SHA-256 fingerprint of the
   locked picks plus a secret key (shared.js pickCommit). GitHub stamps every write with its own clock, and the key is published
   once every game has started, so anyone can recompute the fingerprint. This file turns those archives into public/proof.json:
   for each day, the first GitHub commit that already held the day's final fingerprint, the first game's start, and the picks
   (only once every one of them is open on the free page: 30 minutes before its game, the same rule as the public card).
   Nothing here is new data: it is the archives, GitHub's commit times and the public page's own grades, side by side.
   desk/proof.html draws it and re-checks every fingerprint in the visitor's own browser. */
import { createHash } from 'node:crypto';

export const PV_PATH = 'public/proof.json';
export const PV_OPEN_MIN = 30;                 /* a pick opens on the free page 30 minutes before its game */
export const PV_PER_RUN = 4;                   /* at most this many days are (re)built in one worker pass */
export const PV_MAX_BLOBS = 30;                /* commits read per day while looking for the first one with the final fingerprint */

/* the fingerprint's text, byte for byte the phone's pickCommitText (JSON.stringify of [sport, game, pick, price] + '|' + key) */
export const proofText = (picks, salt) => JSON.stringify((picks || []).map(x => [x.sp, x.game, x.pick, x.price])) + '|' + salt;
export const proofHash = (picks, salt) => createHash('sha256').update(proofText(picks, salt), 'utf8').digest('hex');
export const archDay = name => { const m = /^picks-(\d{4}-\d{2}-\d{2})\.json$/.exec(String(name || '')); return m ? m[1] : null; };
const ms = s => { const t = Date.parse(s || ''); return Number.isFinite(t) ? t : null; };
const finalHashOf = A => (((A || {}).today || {}).commit || {}).hash || null;

/* one day's entry from the day's newest archive and the commit that first held its final fingerprint (P: { sha, at, repo }) */
export function proofEntry(d, A, P, now) {
  const T = (A && A.today) || {}; const pk = Array.isArray(T.picks) ? T.picks : []; const C = T.commit || {};
  const starts = pk.map(p => ms(p.start)).filter(t => t != null); const first = starts.length ? Math.min(...starts) : null;
  const past = Date.parse(d + 'T12:00:00Z') + 36 * 3600e3 <= now;   /* a pick with no start on file opens once its day is well over */
  const open = pk.length > 0 && pk.every(p => !p.hidden && p.game && p.pick && (ms(p.start) != null ? ms(p.start) - PV_OPEN_MIN * 60e3 <= now : past));
  const st = !pk.length ? 'pass' : !P || !P.at ? 'pending' : first != null && P.at < first ? 'sealed' : 'late';
  const e = { d, lockedAt: T.lockedAt || null, first, n: pk.length, sp: pk.map(p => p.sp || ''), hash: C.hash || null,
    salt: open && C.salt ? C.salt : null, st, at: P && P.at || null, sha: P && P.sha || null, repo: P && P.repo || null,
    picks: open ? pk.map(p => ({ sp: p.sp, game: p.game, gl: p.gl || p.game, pick: p.pick, price: p.price, start: p.start || '', tier: p.tier || '',
      hit: p.hit == null ? null : !!p.hit, push: !!p.push })) : [] };
  if (P && P.changes) e.changes = P.changes;
  return e; }

/* the public page's own grades (its history and today's card) onto the vault's picks — never a grade the page doesn't show */
export function proofGrade(days, feed) {
  const src = {}; const add = (d, picks) => { for (const p of picks || []) if (p && !p.hidden && p.game && p.pick) (src[d] = src[d] || {})[p.game + '|' + p.pick] = p; };
  for (const h of (feed && feed.history) || []) if (h && h.d) add(h.d, h.picks); if (feed && feed.today && feed.today.d) add(feed.today.d, feed.today.picks);
  const hist = {}; for (const h of (feed && feed.history) || []) if (h && h.d) hist[h.d] = h;
  return (days || []).map(e => { const S = src[e.d];
    /* the archive kept a day sealed (it was last written before the games), but the public page's history shows that card: its picks, marked as the page's */
    if (e.n && (!e.picks || !e.picks.length) && hist[e.d] && (hist[e.d].picks || []).length === e.n && e.first != null && e.first <= (feed.generated || 0))
      return { ...e, src: 'page', picks: hist[e.d].picks.map(p => ({ sp: p.sp, game: p.game, gl: p.gl || p.game, pick: p.pick, price: p.price, start: p.start || '', tier: p.tier || '',
        hit: p.push || p.hit == null ? null : !!p.hit, push: !!p.push })) };
    if (!S || !e.picks || !e.picks.length) return e;
    return { ...e, picks: e.picks.map(p => { const g = S[p.game + '|' + p.pick]; if (!g) return p; if (g.hit == null && !g.push) return p;
      return { ...p, hit: g.push ? null : !!g.hit, push: !!g.push }; }) }; }); }

/* the totals the page leads with: counts only, from the entries themselves */
export function proofTotals(days) {
  const T = { cards: 0, sealed: 0, late: 0, pass: 0, pending: 0, w: 0, l: 0, p: 0, open: 0, leads: [] };
  for (const e of days || []) { if (e.st === 'pass') { T.pass++; continue; } T.cards++; T[e.st] = (T[e.st] || 0) + 1;
    if (e.st === 'sealed' && e.first && e.at) T.leads.push(e.first - e.at);
    for (const p of e.picks || []) { if (p.push) T.p++; else if (p.hit === true) T.w++; else if (p.hit === false) T.l++; else T.open++; } }
  const L = T.leads.sort((a, b) => a - b); T.median = L.length ? L[Math.floor(L.length / 2)] : null; delete T.leads; return T; }

export function proofDoc(days, repo, now) { const D = [...(days || [])].filter(e => e && e.d).sort((a, b) => a.d < b.d ? 1 : -1);
  return { v: 1, generated: now, repo, open: PV_OPEN_MIN, totals: proofTotals(D), days: D }; }
const same = (a, b) => JSON.stringify({ ...a, generated: 0 }) === JSON.stringify({ ...b, generated: 0 });

/* a day needs (re)building when the archive changed since its entry was made, or its picks haven't opened yet */
export function proofNeeds(old, list, now) { const E = {}; for (const e of (old && old.days) || []) E[e.d] = e;
  return list.filter(x => { const e = E[x.d]; if (!e) return true; if (e.bsha !== x.sha) return true;
    if (e.st === 'pending') return true; if (e.n && !e.picks.length && e.first != null && e.first - PV_OPEN_MIN * 60e3 <= now) return true; return false; })
    .sort((a, b) => a.d < b.d ? 1 : -1); }

/* the worker's pass: read the vault, rebuild the days that need it (newest first, a few a pass), add the page's grades, write if changed.
   deps: { fetch, tok, repo, now, feed, commit(files, message) } — commit is the worker's siteCommit (one commit through the Git Data API) */
export async function runProof(deps) { const F = deps.fetch || fetch, repo = deps.repo, now = deps.now || Date.now(), tok = deps.tok; if (!tok || !repo) return { ok: false, reason: 'no site token' };
  const H = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'User-Agent': 'thedesk-autopilot' };
  const raw = async (path, ref) => { const r = await F(`https://api.github.com/repos/${repo}/contents/${path}?ref=${ref || 'main'}`, { headers: { ...H, Accept: 'application/vnd.github.raw' } }); if (!r.ok) return null; try { return JSON.parse(await r.text()); } catch (e) { return null; } };
  const dir = await F(`https://api.github.com/repos/${repo}/contents/public?ref=main`, { headers: H }); if (!dir.ok) return { ok: false, status: dir.status };
  const L = (await dir.json().catch(() => [])) || []; const list = (Array.isArray(L) ? L : []).map(x => ({ d: archDay(x && x.name), sha: x && x.sha })).filter(x => x.d);
  const old = (await raw(PV_PATH)) || { days: [] }; const E = {}; for (const e of old.days || []) E[e.d] = e;
  const todo = proofNeeds(old, list, now).slice(0, deps.perRun || PV_PER_RUN); let built = 0;
  for (const x of todo) { const A = await raw(`public/picks-${x.d}.json`); if (!A) continue; const H1 = finalHashOf(A), prev = E[x.d];
    let P = prev && prev.hash && prev.hash === H1 && prev.at ? { sha: prev.sha, at: prev.at, repo: prev.repo, changes: prev.changes } : null;
    if (!P && H1) { const c = await F(`https://api.github.com/repos/${repo}/commits?path=public/picks-${x.d}.json&sha=main&per_page=100`, { headers: H });
      const C = c.ok ? ((await c.json().catch(() => [])) || []).slice().reverse() : [];   /* oldest first */
      for (let i = 0; i < C.length && i < (deps.maxBlobs || PV_MAX_BLOBS); i++) { const B = await raw(`public/picks-${x.d}.json`, C[i].sha);
        if (finalHashOf(B) === H1) { const at = ms(C[i].commit && C[i].commit.committer && C[i].commit.committer.date); P = { sha: C[i].sha, at, repo: 'site', changes: i || undefined }; break; } } }
    E[x.d] = { ...proofEntry(x.d, A, P, now), bsha: x.sha }; if (prev && prev.repo === 'legacy' && prev.hash === H1) Object.assign(E[x.d], { at: prev.at, sha: prev.sha, repo: 'legacy', st: prev.st });   /* the first two days' proof lives in the old app repo */
    built++; }
  const doc = proofDoc(proofGrade(Object.values(E), deps.feed), repo, now);
  if (old && old.v && same(old, doc)) return { ok: true, built, same: true };
  const w = await deps.commit({ [PV_PATH]: JSON.stringify(doc) }, 'Proof Vault · ' + (todo.map(x => x.d).join(', ') || 'grades'));
  return { ok: !!(w && w.ok), built, status: w && w.status, days: doc.days.length }; }
