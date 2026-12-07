/* Dec 7 · Chris: "No then just put the music in the public repo" … "I don't feel like setting up keys and tokens right now."
   New tracks dropped in the Drive "Production" folder are copied to this repo's own `soundtrack` branch (music only, kept off
   main), where the daily video and the post videos read them, with the run's built-in token (GITHUB_TOKEN): no token to make.
   vars.SOUNDTRACK_REPO / SOUNDTRACK_REF move it.

   It only adds files the branch doesn't have yet (by name); it never deletes or overwrites one, and it never writes to main or
   the repo's default branch. Reading the folder still takes the read-only Drive key (GDRIVE_SA_JSON); without it this says so
   and stops, never failing the run. Until then, an MP3 added to the soundtrack branch by hand joins the rotation the same way. */
import * as Dr from './drive.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const log = (...a) => console.log('[tracks]', ...a);
const GH = 'https://api.github.com';
const enc = p => p.split('/').map(encodeURIComponent).join('/');

export const DEFAULT_REF = 'soundtrack';
export async function sync(opt = {}) { const env = opt.env || process.env, F = opt.fetch || fetch;
  const repo = String(env.SOUNDTRACK_REPO || env.GITHUB_REPOSITORY || '').trim(), ref = String(env.SOUNDTRACK_REF || DEFAULT_REF).trim(), tok = String(env.GITHUB_TOKEN || '').trim();
  const out = { added: [], had: [], skipped: [], why: null };
  const stop = why => { out.why = why; log(why); return out; };
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return stop('no repo to copy to (SOUNDTRACK_REPO or GITHUB_REPOSITORY): nothing copied');
  if (!ref || /^(main|master)$/i.test(ref)) return stop(`won't write tracks to "${ref || '(blank)'}": nothing copied (they go on the soundtrack branch)`);
  if (!tok) return stop('no GITHUB_TOKEN: nothing copied');
  if (env.GITHUB_ACTIONS === 'true') console.log('::add-mask::' + tok);
  const H = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'thedesk-autopilot' };
  const gh = async (p, o = {}) => { const r = await F(GH + p, { ...o, headers: { ...H, ...(o.headers || {}) } }); let j = null; try { j = await r.json(); } catch (e) {} return { ok: r.ok, status: r.status, j }; };
  const info = await gh(`/repos/${repo}`);
  if (!info.ok) return stop(`can't reach ${repo} (${info.status}): nothing copied`);
  if (info.j && info.j.default_branch && info.j.default_branch.toLowerCase() === ref.toLowerCase()) return stop(`"${ref}" is the default branch: nothing copied`);
  const tracks = await Dr.tracks({ env, fetch: F });
  if (!tracks.length) return stop('no tracks in the Production folder (or no Drive key): nothing copied');
  const dir = String(env.SOUNDTRACK_DIR || '').replace(/^\/+|\/+$/g, '');
  const list = await gh(`/repos/${repo}/contents/${enc(dir)}?ref=${encodeURIComponent(ref)}`.replace('/contents/?', '/contents?'));
  if (list.status === 404) return stop(`no "${ref}" branch yet: nothing copied`);
  if (!list.ok || !Array.isArray(list.j)) return stop(`can't list the ${ref} branch (${list.status}): nothing copied`);
  const have = new Set(list.j.filter(x => x.type === 'file').map(x => x.name.toLowerCase()));
  for (const t of tracks) {
    if (have.has(t.name.toLowerCase())) { out.had.push(t.name); continue; }
    const f = await t.fetch(); if (!f) { out.skipped.push(t.name); log('couldn\'t download', t.name); continue; }
    const p = (dir ? dir + '/' : '') + t.name;
    const put = await gh(`/repos/${repo}/contents/${enc(p)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: `Add "${t.name}" from the Production folder`, content: readFileSync(f).toString('base64'), branch: ref }) });
    if (put.ok) { out.added.push(t.name); log(`copied to the ${ref} branch:`, t.name); }
    else { out.skipped.push(t.name); log(`GitHub refused ${t.name} (${put.status})`); } }
  log(`done: ${out.added.length} new, ${out.had.length} already there${out.skipped.length ? ', ' + out.skipped.length + ' skipped' : ''}`);
  return out; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) sync().catch(e => log('stopped:', String(e && e.message || e).slice(0, 160)));
