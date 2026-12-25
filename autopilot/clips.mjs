/* ═══ THE CLIP SHELF · where the narrated videos wait, and where the machine's share panel finds them (Dec 24) ═════════════════
   One branch of this repo, `clips`, holds the newest narrated videos and two small files:
     reads/index.json   { v, at, items: [{ key, d, path, made, len, sp, game, pick, title, narrator, size }] }, newest first
     reads/status.json  { [key]: { at, tg, fb, ig, th, fbStory, igStory } }: where each video went (the posting robot writes it)
   The branch is rebuilt as a single commit each time a video is added (the newest KEEP videos only), so old videos never pile up
   in the repo's history. raw.githubusercontent.com serves it to anyone with CORS open, which is how the machine's panel plays and
   shares a video without a server of its own. Everything on the shelf is already public (it is what goes to Facebook). */
import { createHash } from 'node:crypto';
const env = process.env;
export const BRANCH = () => env.CLIPS_BRANCH || 'clips';
export const KEEP = 24;   /* Dec 25: 16 → 24, the big-game breakdowns wait here too */
const log = (...a) => console.log('[clips]', ...a);
export const fileKey = (d, k) => `${d}-${createHash('sha1').update(String(k)).digest('hex').slice(0, 12)}`;
const api = (repo, p) => `https://api.github.com/repos/${repo}/${p}`;
const H = tok => ({ Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json', 'User-Agent': 'thedesk-clips', 'X-GitHub-Api-Version': '2022-11-28' });
async function gh(F, tok, method, url, body) { const r = await F(url, { method, headers: { ...H(tok), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) { } return { status: r.status, ok: r.ok, j }; }

/* a JSON file on the shelf, read fresh through the API (the raw CDN can lag five minutes); null when missing */
export async function readJSON(repo, tok, path, F = fetch) { if (!repo || !tok) return null;
  const r = await F(api(repo, `contents/${path}?ref=${BRANCH()}`), { headers: { ...H(tok), Accept: 'application/vnd.github.raw' } }); if (!r.ok) return null;
  try { return JSON.parse(await r.text()); } catch (e) { return null; } }
export async function readBytes(repo, tok, path, F = fetch) { const r = await F(api(repo, `contents/${path}?ref=${BRANCH()}`), { headers: { ...H(tok), Accept: 'application/vnd.github.raw' } });
  return r.ok ? Buffer.from(await r.arrayBuffer()) : null; }
export const rawUrl = (repo, path) => `https://raw.githubusercontent.com/${repo}/${BRANCH()}/${path}`;

/* the posting robot's note of where one video went: one small commit on top of the shelf (retried once on a collision) */
export async function noteStatus(repo, tok, key, rec, F = fetch) { if (!repo || !tok || !key) return false; const path = 'reads/status.json';
  for (let i = 0; i < 2; i++) { const cur = await gh(F, tok, 'GET', api(repo, `contents/${path}?ref=${BRANCH()}`)); if (cur.status === 404 && i === 0 && !(await gh(F, tok, 'GET', api(repo, `git/ref/heads/${BRANCH()}`))).ok) return false;
    let S = {}; try { S = cur.ok ? JSON.parse(Buffer.from(cur.j.content, 'base64').toString('utf8')) : {}; } catch (e) { S = {}; }
    S[key] = { ...(S[key] || {}), ...rec, at: Date.now() };
    const r = await gh(F, tok, 'PUT', api(repo, `contents/${path}`), { message: `reads: where ${key} went`, branch: BRANCH(), content: Buffer.from(JSON.stringify(S, null, 1)).toString('base64'), ...(cur.ok ? { sha: cur.j.sha } : {}) });
    if (r.ok) return true; if (r.status !== 409 && r.status !== 422) { log('status note refused', r.status); return false; } }
  return false; }

/* a new video onto the shelf: the newest KEEP stay, rebuilt as one commit with no parent, the branch moved to it.
   Dec 25: two robots can add at once (a read and a family video, or a status note). The branch is looked at again right before it's
   moved; if it changed since it was read, the shelf is read again and rebuilt, so neither one's video is lost. */
export async function addClip(repo, tok, entry, mp4, F = fetch, short = null) { let blob = null; for (let i = 0; i < 5; i++) { const r = await addOnce(repo, tok, entry, mp4, F, blob, short); if (r && r.moved) { blob = r.blob; log('the shelf changed while this was being added; adding it again'); if (F === fetch) await new Promise(z => setTimeout(z, 1500 + Math.random() * 2500)); continue; } return r; } log('the shelf kept changing:', entry.path, 'not added'); return null; }
async function addOnce(repo, tok, entry, mp4, F, blob, short) { const ref = await gh(F, tok, 'GET', api(repo, `git/ref/heads/${BRANCH()}`)), had = ref.ok;
  const index = (await readJSON(repo, tok, 'reads/index.json', F)) || { v: 1, items: [] }, status = (await readJSON(repo, tok, 'reads/status.json', F)) || {};
  let tree0 = []; if (had) { const c = await gh(F, tok, 'GET', api(repo, `git/commits/${ref.j.object.sha}`)); const t = c.ok ? await gh(F, tok, 'GET', api(repo, `git/trees/${c.j.tree.sha}?recursive=1`)) : null; tree0 = (t && t.ok && t.j.tree) || []; }
  const blobOf = p => (tree0.find(x => x.path === p && x.type === 'blob') || {}).sha || null;
  const b = blob || await gh(F, tok, 'POST', api(repo, 'git/blobs'), { content: mp4.toString('base64'), encoding: 'base64' }); if (!b.ok) { log('the video blob was refused', b.status); return null; }
  /* entry.short: the cut Instagram gets when it won't take the full one; without its file the entry goes on the shelf without it */
  if (entry.short && short && !b.short) { const s = await gh(F, tok, 'POST', api(repo, 'git/blobs'), { content: short.toString('base64'), encoding: 'base64' }); if (s.ok) b.short = s.j.sha; else log('the short cut was refused', s.status); } if (entry.short && !b.short) { delete entry.short; delete entry.shortLen; }
  const items = [entry, ...(index.items || []).filter(x => x.key !== entry.key)].filter(x => x.path === entry.path || blobOf(x.path)).slice(0, KEEP);
  const keep = new Set(items.map(x => x.key)); for (const k of Object.keys(status)) if (!keep.has(k)) delete status[k];
  const tree = [...items.map(x => ({ path: x.path, mode: '100644', type: 'blob', sha: x.path === entry.path ? b.j.sha : blobOf(x.path) })),
    ...items.filter(x => x.short && (x.path === entry.path ? b.short : blobOf(x.short))).map(x => ({ path: x.short, mode: '100644', type: 'blob', sha: x.path === entry.path ? b.short : blobOf(x.short) })),
    { path: 'reads/index.json', mode: '100644', type: 'blob', content: JSON.stringify({ v: 1, at: Date.now(), items }, null, 1) },
    { path: 'reads/status.json', mode: '100644', type: 'blob', content: JSON.stringify(status, null, 1) },
    { path: 'README.md', mode: '100644', type: 'blob', content: '# TheDesk narrated videos\n\nThe newest narrated pick videos the robot made (autopilot/readcast.mjs). Rebuilt on every new video; nothing here is kept long.\n' }];
  const t = await gh(F, tok, 'POST', api(repo, 'git/trees'), { tree }); if (!t.ok) { log('tree refused', t.status); return null; }
  const c = await gh(F, tok, 'POST', api(repo, 'git/commits'), { message: `reads: ${entry.title}`, tree: t.j.sha, parents: [] }); if (!c.ok) { log('commit refused', c.status); return null; }
  const now = await gh(F, tok, 'GET', api(repo, `git/ref/heads/${BRANCH()}`)); if (now.ok !== had || (had && now.j.object.sha !== ref.j.object.sha)) return { moved: true, blob: b };
  const u = had ? await gh(F, tok, 'PATCH', api(repo, `git/refs/heads/${BRANCH()}`), { sha: c.j.sha, force: true }) : await gh(F, tok, 'POST', api(repo, 'git/refs'), { ref: `refs/heads/${BRANCH()}`, sha: c.j.sha });
  if (!u.ok) { log('branch move refused', u.status); return null; } log('on the shelf:', entry.path, `(${items.length} kept)`); return items; }
