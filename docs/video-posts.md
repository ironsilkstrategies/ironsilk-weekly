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
`autopilot/synctracks.mjs` (the copy to the soundtrack branch). Tests: `video1207_test.mjs`.

## Where the music comes from

Chris: "just put the music in the public repo" … "I don't feel like setting up keys and tokens right now." His tracks live on
this repo's own `soundtrack` branch (music only, kept off main). The daily video and every post video check that branch out
with the run's built-in token, so there is nothing to set up. Add an MP3 to that branch and it joins the rotation; the newest
track added today or yesterday gets its premiere first. `tracks.json` there sets title, start, gain or off.

## New tracks from the Production folder (off until a Drive key exists)

With a read-only Drive key, the posts also read the Drive "Production" folder each run (a new MP3 plays the same day, only the
track that plays is downloaded, files over 40 MB are skipped), and every 6 hours "Copy new tracks to the soundtrack branch"
(`.github/workflows/sync-tracks.yml`) adds any new track from the folder to the `soundtrack` branch with the built-in token. It
only adds files, never deletes or overwrites one, and never writes to main. Without the key both quietly do nothing.

To turn it on later (once):

1. Google Cloud console: create a project (free), and turn on the Google Drive API for it.
2. In that project, create a service account (no roles needed), then add a key to it, type JSON. A file downloads.
3. In Drive, share the Production folder with the service account's email (the `client_email` in that file), as Viewer.
4. In this repo's GitHub settings, Secrets and variables, Actions: add a secret `GDRIVE_SA_JSON` and paste the whole file.

The key only reads Drive. It's masked in every log. `SOUNDTRACK_REPO` and `SOUNDTRACK_REF` (variables) move the music store.

## Switches (repository variables, all optional)

- `POST_VIDEO`: `off` (or `photos`) goes back to photo posts.
- `VIDEO_BUDGET_S`: seconds a run may spend drawing videos before the rest go as photos (default 300).
- `GDRIVE_FOLDER`: another folder's id (default: Production).
- `GDRIVE_MAX_MB`: skip files bigger than this (default 40).
- `VIDEO_TRACK`, `VIDEO_SFX`: the same switches as the daily video (pin a track or `off`; machine sounds `off`).
