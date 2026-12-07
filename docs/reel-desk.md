# The Reel Desk (Dec 7)

Chris, Dec 6: "about 20-30 videos a day even some overnight", "recaps, duels, picks, long shots, top player props … even if
they come minutes before or after a game has started", paid picks public only after the final, a "Today" recap before 10 AM,
and quiet hours from 2 AM to 6 AM.

The Megaphone keeps its 9 AM–11 PM posts every 30 minutes. `autopilot/reels.mjs` fills the rest of the clock, every post a
card video with Chris's music (photo if the video can't go). The worker runs it right after the Megaphone.

| Post | When | What it shows |
| --- | --- | --- |
| ☀️ Today | once, 7:30–10 AM | yesterday's free card and full members' card records, today's slate by sport, two games to watch |
| 📅 Slate | overnight / early morning | one sport's games (tomorrow's after 11 PM, today's in the morning), Power Rank, time, line |
| 🏆 Power ranks | once a day, overnight or morning | one league's TheDesk Power Rankings top 6 |
| 🔥 Hot hands | once a night | the cast's best runs, graded parlays only |
| 🌙 Nightcap | once per card | the whole members' card graded (from 11 PM if most of it is graded) |
| 📣 Members' results | as picks grade | paid picks (Top 10, Banker, longshots, duels, props, every ticket) once each is graded |
| 🔒 Locked | at a members' pick's start | "N members' picks just locked" and the sports: never the pick, team or game |

## The paid line

A members' pick appears in public only once it's graded. Before that the most any post says is how many members' picks
just locked, and in which sports. The free card keeps its own rule (each pick 30 minutes before its game).

## The clock

- Quiet hours: nothing from 2 AM to 6 AM Central (`REELS_QUIET`, default `2-6`).
- Overnight (11 PM–2 AM) and early morning (6–9 AM): a post every 40 minutes (`REELS_EVERY`), counting the Megaphone's.
- Game-time posts (locked, members' results, nightcap): 15 minutes since the last post, any hour outside quiet hours.
- At most 16 Reel Desk posts a day (`REELS_MAX`). `REELS=off` stops it all.
- The relay stays awake overnight and early morning for these (it already does during the lounge's hours).

## Instagram

On Dec 6 Instagram refused every post with "Application request limit reached" (Meta's cap on how many calls the app makes,
not the 100-posts-a-day cap). Now a Reel waits 12 s before its first status check and checks at most 10 times (was 18), and
when Meta says the limit is reached Instagram rests 3 hours (`IG_HOLD_HOURS`) while every other outlet carries on. Instagram
also gets the Today and Nightcap videos by default (`IG_KINDS` still overrides).

Tests: `reels1207_test.mjs`.
