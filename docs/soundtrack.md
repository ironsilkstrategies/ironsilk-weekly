# The daily video's soundtrack

The Daily video job (`.github/workflows/daily-video.yml`, about 10:40 AM Central) scores each video with one of Chris's own
tracks and a machine sound on every move. The code is `autopilot/soundtrack.mjs` (the music and the mix) and
`autopilot/soundfx.mjs` (the machine sounds, timed from `motion.mjs`'s cue sheet); the tests are `soundtrack1207_test.mjs`.

## Where the tracks live

In a private repo of their own, `ironsilkstrategies/ironsilk-soundtrack` (branch `main`), never in this public repo, so the
full masters can't be downloaded. The workflow checks it out into `./soundtrack` before it draws the video, using
`SOUNDTRACK_TOKEN`: a fine-grained token with read-only Contents access to that one repo, used by the checkout step alone
(the script never sees it). If the token is missing or the repo can't be read, the video still gets the machine sounds,
with no music.

`SOUNDTRACK_REPO` and `SOUNDTRACK_REF` (repository variables) can point it somewhere else.

### Adding the token (once)

1. GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token.
2. Repository access: Only select repositories → `ironsilk-soundtrack`. Permissions: Contents → Read-only. Pick an expiry.
3. In `ironsilk-weekly`: Settings → Secrets and variables → Actions → New repository secret, name `SOUNDTRACK_TOKEN`, paste it.

## Adding a track

Drop the file in `ironsilk-soundtrack` on GitHub (Add file, Upload files, commit to `main`). Any `.mp3 .m4a .aac .wav
.flac .ogg .opus` works. It joins the rotation the next day. Or put it in the Production folder in Drive and ask Claude
to add it.

`tracks.json` beside the files is optional:

```json
{ "by": "RickeyTru",
  "tracks": { "The Formula.mp3": { "title": "The Formula", "start": 0, "gain": 0 },
              "Vocal Cut.mp3": { "instrumental": false },
              "Old One.mp3": { "off": true } } }
```

- `title`: the name in the DM and the on-screen credit (default: the file name), shown as "The Formula (Instrumental)"
- `instrumental`: false leaves "(Instrumental)" off that title
- `by`: who produced it (default `RickeyTru`)
- `start`: the second to start from (default: the top, with the drop found)
- `gain`: dB up or down after the level match (-12 to +6)
- `off`: true benches a track without deleting it

## Switches (repository variables, all optional)

| Variable | What it does |
| --- | --- |
| `VIDEO_TRACK` | part of a file name to pin one track, `random`, or `off` for no music |
| `VIDEO_MUSIC_CREDIT` | `on` puts `MUSIC · THE FORMULA (INSTRUMENTAL)` over `PRODUCED BY RICKEYTRU` on screen for a few seconds (off by default) |
| `VIDEO_MUSIC_START` | blank: from the top so the drop plays; `hook`: the loudest stretch; a number: that second |
| `VIDEO_MUSIC_LUFS` | how loud the music sits, default `-14` (where TikTok, Reels and Shorts play) |
| `VIDEO_SFX` | `off` drops the machine sounds |
| `VIDEO_SFX_DB` | the machine sounds up or down, -12 to +6 dB |

## How a video is scored

1. One track a day, in turn by file name.
2. From the top of the track, so the build and the drop play. Leading silence is skipped. The first drop is found (the first
   second that jumps 8 dB over the 4 s before it); if it would land in the closing fade, just enough intro is cut that it hits
   with 2.5 s of video left.
3. One fixed gain per track, from the loudness of the whole track, so the build stays quiet and the drop still hits; a
   limiter keeps the peaks under -1 dB. A click-free start, a 1.8 s fade out, cut to the video's exact length (a short track loops).
4. The machine: a synthesised hit for every move (the boot on the opening sting, ratchets and servos as parts lock in, slides,
   stamps, counters ticking, a wipe between parts), timed from the motion's own cue sheet. The music ducks a few dB under each hit.
5. The video picture is copied untouched (redrawn only when the credit is on).
6. Anything that goes wrong falls back a step: music and machine, then music alone, then machine alone, then the silent
   video, so the post still goes out.
