/* ═══ THE CLOCK · the robots start each other on time (Dec 25) ═════════════════════════════════════════════════════════════════
   GitHub's own schedule fires when it likes: on Christmas it started the video robot twice in a day it was asked to 60 times, and the
   posting robot stood still for 7 hours overnight and 4 after a run hung at 9:32 AM. A run that one of our own runs starts (a workflow
   dispatch, which the job's token may do) begins within seconds, every time. So:
     · the posting robot already starts its own next run (relayNext); now a run that dies before it does is followed by one anyway
       (`node autopilot/clock.mjs handoff`, a last step that runs only when the robot's step failed or ran out of time)
     · when it rests for the night it leaves a wake-up call (robot-wake.yml, one quiet job that sleeps until morning and starts it)
     · every one of its runs starts the video robot if 14 minutes have gone by without one, 7 AM to 11:30 PM Central
   GitHub's schedule stays on as the backup. Nothing posts twice when both fire: each robot runs one at a time (its concurrency group; a
   second start waits, and a third replaces the second), what was posted is on the card's own `sent` list, and a video already on the shelf
   isn't made again. Free: this repo is public. CLOCK=off stops all of it. */
const env = process.env, log = (...a) => console.log('[clock]', ...a);
export const WAKE = 6 * 60 + 2, EVERY = 14 * 60e3;   /* 6:02 AM Central: the Reel Desk's quiet hours end at 6 */
export const ctMin = now => { const [h, m] = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).format(new Date(now)).split(':').map(Number); return h * 60 + m; };
export const clockOn = (e = env) => !/^(off|no|false|0)$/i.test(String(e.CLOCK || '').trim());
/* start the video robot now? runs: its newest runs from GitHub, newest first */
export function readsDue(runs, now) { const m = ctMin(now); if (m < 7 * 60 || m > 23 * 60 + 30) return false; const R = runs || []; if (R.some(r => r.status && r.status !== 'completed')) return false;
  const last = Math.max(0, ...R.map(r => Date.parse(r.created_at || r.run_started_at || '') || 0)); return now - last >= EVERY; }
/* minutes until the wake-up call, or 0 when it's already morning */
export function wakeIn(now) { const m = ctMin(now); return m < WAKE ? WAKE - m : 0; }
/* follow a failed run with another? not when the last hour already has 20 (a robot that can't start would spin) */
export const mayFollow = (runs, now) => (runs || []).filter(r => now - (Date.parse(r.created_at || '') || 0) < 36e5).length < 20 && !(runs || []).some(r => /^(queued|pending|waiting|requested)$/.test(r.status || ''));
const api = (repo, p) => `https://api.github.com/repos/${repo}/actions/workflows/${p}`, H = tok => ({ Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json', 'User-Agent': 'thedesk-clock', 'X-GitHub-Api-Version': '2022-11-28' });
export async function runsOf(repo, tok, wf, F = fetch) { try { const r = await F(api(repo, `${wf}/runs?per_page=30`), { headers: H(tok) }); return r.ok ? (await r.json()).workflow_runs || [] : null; } catch (e) { return null; } }
/* one start, tried three times: a hiccup at GitHub must not break the chain */
export async function start(repo, tok, wf, inputs, F = fetch, wait = 4000) { for (let i = 0; i < 3; i++) { try { const r = await F(api(repo, `${wf}/dispatches`), { method: 'POST', headers: { ...H(tok), 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: env.GITHUB_REF_NAME || 'main', ...(inputs ? { inputs } : {}) }) }); if (r.status === 204 || r.status === 200) return true; log(wf, 'start refused', r.status); if (r.status === 401 || r.status === 403 || r.status === 404 || r.status === 422) return false; } catch (e) { log(wf, 'start:', e.message || e); } if (i < 2) await new Promise(r => setTimeout(r, wait)); } return false; }
export async function tickReads(repo, tok, now = Date.now(), F = fetch) { if (!clockOn() || !repo || !tok || /^(off|no|false|0)$/i.test(String(env.READS || '').trim())) return false; const R = await runsOf(repo, tok, 'reads-video.yml', F); if (!R || !readsDue(R, now)) return false; const ok = await start(repo, tok, 'reads-video.yml', null, F); log('video robot', ok ? 'started' : 'not started'); return ok; }
export async function leaveWake(repo, tok, now = Date.now(), F = fetch) { const m = wakeIn(now); if (!clockOn() || !m || !repo || !tok) return false; const ok = await start(repo, tok, 'robot-wake.yml', { minutes: String(m) }, F); log('wake-up call for 6:02 AM Central', ok ? 'left' : 'not left'); return ok; }
if (import.meta.url === 'file://' + process.argv[1] && process.argv[2] === 'handoff') { const repo = env.GITHUB_REPOSITORY, tok = env.GITHUB_TOKEN, R = clockOn() ? await runsOf(repo, tok, 'tg-autopilot.yml') : null;
  if (R && mayFollow(R, Date.now())) log('the robot\'s run broke off; the next one', await start(repo, tok, 'tg-autopilot.yml') ? 'is started' : 'could not be started'); else log('no hand-off: one is waiting, the hour is full, or the clock is off'); }
