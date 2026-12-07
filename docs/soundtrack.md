# The daily video's soundtrack

The Daily video job (`.github/workflows/daily-video.yml`, about 10:40 AM Central) scores each video with one of Chris's own
tracks. The code is `autopilot/soundtrack.mjs`; the tests are `soundtrack1207_test.mjs`.

## Where the tracks live

On their own branch, `soundtrack`, never on `main` (main is the public site, and every page deploy would carry them).
The workflow checks that branch out into `./soundtrack` before it draws the video. If the branch is missing or empty, the
video goes out silent, exactly as before.

To keep the tracks out of this public repo, put them in a private repo instead and set the repository variable
`SOUNDTRACK_REPO` (and `SOUNDTRACK_REF` if the branch isn't called `soundtrack`). A private repo also needs a read token
added to the checkout step.

## Adding a track

Drop the file on the `soundtrack` branch (GitHub: switch to the branch, Add file, Upload files). Any `.mp3 .m4a .aac .wav
.flac .ogg .opus` works. It joins the rotation the next day. Or put it in the Production folder in Drive and ask Claude
to add it.

`tracks.json` beside the files is optional:

```json
{ "by": "Chris Fleming / D-Link",
  "tracks": { "The Formula.mp3": { "title": "The Formula", "start": 99, "gain": 0 },
              "Old One.mp3": { "off": true } } }
```

- `title`: the name in the DM and the on-screen credit (default: the file name)
- `start`: the second to start from (default: the job finds the track's hook itself)
- `gain`: dB up or down after the loudness match (-12 to +6)
- `off`: true benches a track without deleting it

## Switches (repository variables, all optional)

| Variable | What it does |
| --- | --- |
| `VIDEO_TRACK` | part of a file name to pin one track, `random`, or `off` for a silent video |
| `VIDEO_MUSIC_CREDIT` | `on` puts `MUSIC · <TRACK> · CHRIS FLEMING / D-LINK` on screen for a few seconds (off by default) |
| `VIDEO_MUSIC_LUFS` | how loud the music sits, default `-16` |

## How a video is scored

1. One track a day, in turn by file name.
2. The loudest stretch the length of the video, with no dead second inside it, starting on the nearest hit. Close calls
   rotate by day, so a track opens on a different part each time it comes round.
3. Matched to -16 LUFS (true peak -1.5 dB), 0.6 s fade in, 1.8 s fade out, cut to the video's exact length (a short track loops).
4. The video picture is copied untouched (redrawn only when the credit is on).
5. Anything that goes wrong hands back the silent video, so the post still goes out.
