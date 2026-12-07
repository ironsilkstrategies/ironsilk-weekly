/* ═══ THE SOUNDTRACK · STRAIGHT FROM CHRIS'S DRIVE (Dec 7) ══════════════════════════════════════════════════════════
   Dec 7, Chris: "the worker handling that to check for new mp3s in that folder". So the robots read his Google Drive folder
   "Production" themselves: drop an MP3 there and the next video picks it up, with nothing to upload anywhere else. The tracks
   never touch a repo (this one is public), so the public-or-private question about where to keep them goes away.

   How it reaches the folder: a Google service account (a robot Google account with no inbox and no other access), shared on
   that one folder as a Viewer. Its JSON key is the repository secret GDRIVE_SA_JSON. The worker signs a one-hour token with
   it (RS256, node:crypto, no packages), lists the folder, and downloads only the track it is about to play, once per run.
     GDRIVE_SA_JSON   (secret)   the service account's JSON key, pasted whole; masked and never printed
     GDRIVE_FOLDER    (variable) the folder's id (default: Chris's Production folder)
     GDRIVE_MAX_MB    (variable) skip files bigger than this (default 40: a stem pack or a WAV master shouldn't stall a post)
   Read-only scope (drive.readonly). Anything that goes wrong (no key, a refused token, a dead folder) hands back no tracks,
   and the video falls back to the soundtrack branch, then to the machine sounds alone. Never throws. */
import { createSign } from 'node:crypto';
import { mkdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const log = (...a) => console.log('[drive]', ...a);
export const DEFAULT_FOLDER = '1IPyINWjA3F8p6xxPf4pQzSTyEvRhKYrx';   /* Drive › Production (Chris, Dec 6: "MP3s in Production") */
export const AUDIO = /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i;
const SCOPE = 'https://www.googleapis.com/auth/drive.readonly', TOKEN_URL = 'https://oauth2.googleapis.com/token', API = 'https://www.googleapis.com/drive/v3';
const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/* the key: the JSON Google hands out, pasted whole (a base64 copy of it works too) */
export function saOf(raw) { let s = String(raw || '').trim(); if (!s) return null;
  if (!s.startsWith('{')) { try { s = Buffer.from(s, 'base64').toString('utf8').trim(); } catch (e) { return null; } }
  try { const j = JSON.parse(s); const key = String(j.private_key || '').replace(/\\n/g, '\n');
    return j.client_email && /BEGIN [A-Z ]*PRIVATE KEY/.test(key) ? { email: String(j.client_email), key, uri: j.token_uri || TOKEN_URL } : null; } catch (e) { return null; } }
/* GitHub masks one line at a time: every line of the key, and its id */
export function maskLines(raw) { const out = []; const sa = saOf(raw); if (!sa) return out;
  for (const l of sa.key.split('\n')) if (l.trim().length > 8 && !/-----/.test(l)) out.push(l.trim());
  try { const j = JSON.parse(String(raw).trim().startsWith('{') ? raw : Buffer.from(String(raw), 'base64').toString('utf8')); if (j.private_key_id) out.push(String(j.private_key_id)); } catch (e) {}
  return out; }
export function jwt(sa, now = Date.now()) { const iat = Math.floor(now / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), body = b64u(JSON.stringify({ iss: sa.email, scope: SCOPE, aud: sa.uri || TOKEN_URL, iat, exp: iat + 3600 }));
  const sig = createSign('RSA-SHA256').update(head + '.' + body).sign(sa.key); return head + '.' + body + '.' + b64u(sig); }

async function token(sa, F, now) { try { const r = await F(sa.uri || TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt(sa, now) }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) { log('Google refused the key:', r.status, String(j.error_description || j.error || '').slice(0, 80)); return null; } return j.access_token; }
  catch (e) { log('couldn\'t reach Google:', String(e && e.message || e).slice(0, 80)); return null; } }

/* the folder: its audio files (newest first is not the order: the rotation sorts by name) */
export async function listFolder(folder, tok, F) { const files = []; let page = '';
  for (let i = 0; i < 5; i++) { const q = new URLSearchParams({ q: `'${String(folder).replace(/'/g, '')}' in parents and trashed = false`, pageSize: '200', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true',
      fields: 'nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,md5Checksum)', ...(page ? { pageToken: page } : {}) });
    const r = await F(`${API}/files?${q}`, { headers: { Authorization: 'Bearer ' + tok } }); const j = await r.json().catch(() => ({}));
    if (!r.ok) { log('couldn\'t list the folder:', r.status, String(j.error && j.error.message || '').slice(0, 80)); return null; }
    files.push(...(j.files || [])); if (!j.nextPageToken) break; page = j.nextPageToken; }
  return files; }

/* one file, downloaded once (a copy of the same size already there is kept) */
export async function download(file, dir, tok, F) { const dest = path.join(dir, String(file.name).replace(/[\\/]/g, '_'));
  try { if (existsSync(dest) && (!file.size || statSync(dest).size === +file.size)) return dest; } catch (e) {}
  const r = await F(`${API}/files/${encodeURIComponent(file.id)}?alt=media&supportsAllDrives=true`, { headers: { Authorization: 'Bearer ' + tok } });
  if (!r.ok) { log('couldn\'t download', file.name, '·', r.status); return null; }
  const b = Buffer.from(await r.arrayBuffer()); if (b.length < 1024 || (file.size && b.length !== +file.size)) { log(file.name, 'came down short'); return null; }
  mkdirSync(dir, { recursive: true }); writeFileSync(dest, b); return dest; }

/* the store: the tracks in the folder, each with fetch() to bring it down when it's the one playing. Memoised per run. */
let MEMO = null, MASKED = false;
export function reset() { MEMO = null; }
export async function tracks(opt = {}) { const env = opt.env || process.env;
  const sa = saOf(opt.key ?? env.GDRIVE_SA_JSON); if (!sa) return [];
  if (env.GITHUB_ACTIONS === 'true' && !MASKED) { MASKED = true; for (const l of maskLines(opt.key ?? env.GDRIVE_SA_JSON)) console.log('::add-mask::' + l); }
  if (MEMO && !opt.fresh) return MEMO;
  const F = opt.fetch || fetch, folder = String(opt.folder || env.GDRIVE_FOLDER || DEFAULT_FOLDER).trim(), dir = opt.dir || path.join(env.RUNNER_TEMP || os.tmpdir(), 'thedesk-drive-tracks');
  const maxMb = Number.isFinite(+env.GDRIVE_MAX_MB) && +env.GDRIVE_MAX_MB > 0 ? +env.GDRIVE_MAX_MB : 40;
  try { const tok = await token(sa, F, opt.now); if (!tok) return (MEMO = []); if (env.GITHUB_ACTIONS === 'true') console.log('::add-mask::' + tok);
    const files = await listFolder(folder, tok, F); if (!files) return (MEMO = []);
    let notes = null; const man = files.find(f => String(f.name).toLowerCase() === 'tracks.json');
    if (man) { try { const r = await F(`${API}/files/${encodeURIComponent(man.id)}?alt=media&supportsAllDrives=true`, { headers: { Authorization: 'Bearer ' + tok } }); notes = r.ok ? await r.json() : null; } catch (e) { notes = null; } }
    const out = files.filter(f => AUDIO.test(f.name) && !String(f.name).startsWith('.') && +f.size > 1024 && +f.size <= maxMb * 1e6)
      .map(f => { let file = null; return { id: f.id, name: f.name, size: +f.size, added: Date.parse(f.createdTime || '') || 0, source: 'drive',
        get file() { return file; }, fetch: async () => (file = file || await download(f, dir, tok, F)) }; });
    const skipped = files.filter(f => AUDIO.test(f.name) && +f.size > maxMb * 1e6).map(f => f.name);
    log(`${out.length} track(s) in the folder${skipped.length ? ` · skipped (over ${maxMb} MB): ${skipped.join(', ')}` : ''}`);
    MEMO = out; MEMO.notes = notes; return out; }
  catch (e) { log('skipped:', String(e && e.message || e).slice(0, 120)); return (MEMO = []); } }
