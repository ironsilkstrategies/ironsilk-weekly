/* ═══ THE PAUSE (Dec 31, 1:25 AM, Chris: "Those plus live picks") ══════════════════════════════════════════════════════
   While PAUSED is true the robots post nothing: no picks, no lines, no polls, no reads, no reels, no daily video, no recaps.
   They keep doing the quiet work: grading what was already picked, keeping every result, the Proof Vault, the backups, the
   health page and the lounge's house rules. The app and the machine carry the same switch (desk/pause.js) and a test keeps the
   two in step. Nothing is deleted. To switch it all back on: PAUSED = false here and in desk/pause.js.
   Anything whose moment passes during the pause is marked quiet, so switching back on never sends a pile of old posts. */
export const PAUSED = true && process.env.DESK_PAUSE !== 'off';   /* DESK_PAUSE=off is for the test that runs the whole robot; no workflow sets it */
export const PAUSE_TEXT = '⏸ <b>Live picks are paused.</b>\nFinals, past results and the characters are still in the app.';
/* what the bot still answers in TheDesk's own chats: the rules and the help list, nothing about a pick or a line */
export const PAUSE_OK = new Set(['rules', 'start', 'help']);
/* the public page during the pause: a pick shows once it's graded or its game is long over (a character's own calls carry no grade on
   the page, so the clock decides: five hours after the start, or the card's day is behind us). Everything else is left off, not sealed */
const DAY = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t - 5 * 36e5));
export function pastPick(x, d, now) { if (!x || x.hidden) return false; if (x.hit != null || x.push === true || x.result != null) return true;
  const t = Date.parse(x.start || ''); return isFinite(t) ? now - t > 5 * 36e5 : !!d && d < DAY(now); }
export function heldView(V, now = Date.now()) { if (!V || !V.today) return V; const T = V.today, d = T.d, ok = x => pastPick(x, d, now), keep = L => (L || []).filter(ok), F = { ...V, paused: true };
  F.today = { ...T, picks: keep(T.picks), props: keep(T.props), allStarted: true };
  if (F.parlay && !(F.parlay.legs || []).every(ok)) F.parlay = null;
  if (F.surgical && F.surgical.legs) { const L = keep(F.surgical.legs); if (L.length) F.surgical = { ...F.surgical, legs: L }; else delete F.surgical; }
  if (F.draft && F.draft.picks) { const L = keep(F.draft.picks); if (L.length) F.draft = { ...F.draft, picks: L, claims: L.length }; else delete F.draft; }
  for (const k of ['vip', 'board', 'props', 'bloodlines', 'founder', 'subscribe', 'plans', 'price']) delete F[k];
  if (Array.isArray(F.characters)) F.characters = F.characters.map(c => ({ ...c, picks: keep(c.picks), ...(c.top5 ? { top5: keep(c.top5) } : {}), ...(c.top5p ? { top5p: keep(c.top5p) } : {}), ...(c.cosign ? { cosign: keep(c.cosign) } : {}), ...(c.sgp && !ok(c.sgp) ? { sgp: null } : {}) }));
  return F; }
