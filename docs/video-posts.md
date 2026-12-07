# Every post as a video, and new tracks on their own

Dec 7, Chris: "check for new mp3s in that folder and instead of photos I want everything he post to be in video form."

## What changed

Every post the autopilot used to send as a picture now goes out as a short video of the same card (about 6 to 8 seconds,
1080×1350): the headline lands first, then the big number, then each row, then the whole card holds so it can be read.
Each move gets a machine sound, and the day's track plays under it from the top so the drop lands. The credit line is always
"Music: <Title> (Instrumental) · Produced by RickeyTru".

The posts this covers: unlocks, results, the public recap, character spotlights, cashed parlays, the lounge invite, the
Megaphone's question, streak watch and line movers, receipts, the reactions goal and its drop, the debate and its settle
post, Receipts Sunday, family news, the Free 3 poster (it prints in and holds) and the welcome post. Polls and plain text
posts stay as they are. The daily video was already a video.

Where each one goes:

- Telegram: the video, the words as its caption, the credit under them.
- Facebook page: a page video, the words and the credit as its description.
- Instagram: a Reel (shared to the feed) from Facebook's public copy of the video.
- Threads: the video, the credit at the end of the words.
- X: still the words alone (it bills per post).

The photo is always the fallback. If ffmpeg is missing, a video fails to draw, the run is getting long, or an outlet refuses
the video, that post goes out as the photo, exactly as before.

Code: `autopilot/clip.mjs` (the card video), `autopilot/social.mjs` (posting it), `autopilot/drive.mjs` (the Drive folder),
`autopilot/synctracks.mjs` (the copy to the private repo). Tests: `video1207_test.mjs`.

## New tracks, picked up on their own

The posts read the Drive "Production" folder straight from Drive each run. A new MP3 dropped there plays the same day: the
newest track added today or yesterday gets its premiere first, then it joins the rotation. Only the track that plays is
downloaded, once a run. Files over 40 MB (a WAV master, a stem pack) are skipped. `tracks.json` in the folder works the same
way as on the soundtrack branch (title, start, gain, off).

Every 6 hours, "Copy new tracks to the private repo" (`.github/workflows/sync-tracks.yml`) copies any new track from the
folder to the private `ironsilkstrategies/ironsilk-soundtrack` repo (branch `main`, where the daily video reads them), so
that repo keeps the full set. It only adds files, never deletes or overwrites one,
and it stops unless GitHub says the repo is private, so the tracks never land in this public repo.

## Chris's setup (once)

Until this is done, videos still post, with the machine sounds (and, for the daily video, the tracks already in the
private repo).

1. Google Cloud console: create a project (free), and turn on the Google Drive API for it.
2. In that project, create a service account (no roles needed), then add a key to it, type JSON. A file downloads.
3. In Drive, share the Production folder with the service account's email (the `client_email` in that file), as Viewer.
4. In this repo's GitHub settings, Secrets and variables, Actions: add a secret `GDRIVE_SA_JSON` and paste the whole file.
5. For the copy to the private repo: a secret `SOUNDTRACK_SYNC_TOKEN`, a fine-grained token for `ironsilk-soundtrack` alone
   with Contents: Read and write (same steps as `SOUNDTRACK_TOKEN` in `docs/soundtrack.md`, but read and write). The daily
   video's `SOUNDTRACK_TOKEN` stays read-only. `SOUNDTRACK_REPO` and `SOUNDTRACK_REF` move both.

The key only reads Drive. It's masked in every log.

## Switches (repository variables, all optional)

- `POST_VIDEO`: `off` (or `photos`) goes back to photo posts.
- `VIDEO_BUDGET_S`: seconds a run may spend drawing videos before the rest go as photos (default 300).
- `GDRIVE_FOLDER`: another folder's id (default: Production).
- `GDRIVE_MAX_MB`: skip files bigger than this (default 40).
- `VIDEO_TRACK`, `VIDEO_SFX`: the same switches as the daily video (pin a track or `off`; machine sounds `off`).
