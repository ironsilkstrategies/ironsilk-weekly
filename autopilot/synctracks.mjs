/* Dec 7 · Chris: "Use the private repo." New tracks dropped in the Drive "Production" folder are copied to the private
   soundtrack repo (ironsilkstrategies/ironsilk-soundtrack, branch main; vars.SOUNDTRACK_REPO / SOUNDTRACK_REF move it), so the private repo stays the one
   full store of his music. The posts themselves read the folder straight from Drive (drive.mjs), so a new track plays the
   same day whether or not this has run.

   It never writes to the public repo: it stops if the target is this repo, or unless GitHub itself says it is private. It only adds files the private repo doesn't have yet (by name); it never deletes or overwrites one.
   Keys: GDRIVE_SA_JSON (the read-only Drive key) and SOUNDTRACK_SYNC_TOKEN (a token for that one private repo, Contents: read
   and write; the daily video's SOUNDTRACK_TOKEN stays read-only). Missing either: it says so and stops, never failing the run. */
import * as Dr from './drive.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const log = (...a) => console.log('[tracks]', ...a);
const GH = 'https://api.github.com';
const enc = p => p.split('/').map(encodeURIComponent).join('/');

export const DEFAULT_REPO = 'ironsilkstrategies/ironsilk-soundtrack', DEFAULT_REF = 'main';
export async function sync(opt = {}) { const env = opt.env || process.env, F = opt.fetch || fetch;
  const repo = String(env.SOUNDTRACK_REPO || DEFAULT_REPO).trim(), ref = String(env.SOUNDTRACK_REF || DEFAULT_REF).trim(), tok = String(env.SOUNDTRACK_SYNC_TOKEN || '').trim();
  const out = { added: [], had: [], skipped: [], why: null };
  const stop = why => { out.why = why; log(why); return out; };
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return stop('SOUNDTRACK_REPO should look like owner/name: nothing copied');
  if (env.GITHUB_REPOSITORY && repo.toLowerCase() === String(env.GITHUB_REPOSITORY).toLowerCase()) return stop('SOUNDTRACK_REPO is this public repo: nothing copied');
  if (!tok) return stop('no write token for the private repo (SOUNDTRACK_SYNC_TOKEN): nothing copied');
  if (env.GITHUB_ACTIONS === 'true') console.log('::add-mask::' + tok);
  const H = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'thedesk-autopilot' };
  const gh = async (p, o = {}) => { const r = await F(GH + p, { ...o, headers: { ...H, ...(o.headers || {}) } }); let j = null; try { j = await r.json(); } catch (e) {} return { ok: r.ok, status: r.status, j }; };
  const info = await gh(`/repos/${repo}`);
  if (!info.ok) return stop(`can't reach the private repo (${info.status}): nothing copied`);
  if (!info.j || info.j.private !== true) return stop('that repo is public, so nothing was copied (the tracks stay out of public repos)');
  const tracks = await Dr.tracks({ env, fetch: F });
  if (!tracks.length) return stop('no tracks in the Production folder (or no Drive key): nothing copied');
  const dir = String(env.SOUNDTRACK_DIR || '').replace(/^\/+|\/+$/g, '');
  const list = await gh(`/repos/${repo}/contents/${enc(dir)}?ref=${encodeURIComponent(ref)}`.replace('/contents/?', '/contents?'));
  if (list.status === 404) return stop(`no "${ref}" branch in the private repo yet: make it once (it can start empty), nothing copied`);
  if (!list.ok || !Array.isArray(list.j)) return stop(`can't list the private repo (${list.status}): nothing copied`);
  const have = new Set(list.j.filter(x => x.type === 'file').map(x => x.name.toLowerCase()));
  for (const t of tracks) {
    if (have.has(t.name.toLowerCase())) { out.had.push(t.name); continue; }
    const f = await t.fetch(); if (!f) { out.skipped.push(t.name); log('couldn\'t download', t.name); continue; }
    const p = (dir ? dir + '/' : '') + t.name;
    const put = await gh(`/repos/${repo}/contents/${enc(p)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `Add "${t.name}" from the Production folder`, content: readFileSync(f).toString('base64'), branch: ref }) });
    if (put.ok) { out.added.push(t.name); log('copied to the private repo:', t.name); }
    else { out.skipped.push(t.name); log(`the private repo refused ${t.name} (${put.status})`); } }
  log(`done: ${out.added.length} new, ${out.had.length} already there${out.skipped.length ? ', ' + out.skipped.length + ' skipped' : ''}`);
  return out; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) sync().catch(e => log('stopped:', String(e && e.message || e).slice(0, 160)));
