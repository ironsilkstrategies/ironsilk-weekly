# TheDesk — fixes for Claude duet, one at a time

Written Nov 27, 2026 (night), after app v88 shipped: the calm pass (dock + Rooms, filter sheets), Noah's effects layer, device alerts,
My Desk widgets. The triple-check audit ran after the build, and its quick fixes are already in. Everything below is what's left, in the
order to do it. Each item stands on its own: what, why, where, how to know it's done.

## Ground rules (read once)

- Repos: `ironsilkstrategies/ironsilk-weekly` (work: machine pages, `desk/` app source, `chat/` worker, `autopilot/`) and
  `ironsilkstrategies/ironsilk-weekly-site` (the live site). After any `desk/` change, copy the changed files into the site repo's
  `desk/` and push both. Never delete the site's `desk/games/`.
- Commit as `Christopher Fleming <ironsilkstrategies@gmail.com>`. End messages with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Push to `main` after every change.
- Versions: bump `app.js?v=` / `app.css?v=` in `desk/index.html`, the matching entries plus `V` in `desk/sw.js`
  (`thedesk-shell-vNN`), and the `?v=` of any module you touch (`rooms.js`, `fx.js`, `widget.js`). The app now is v101, css v74, sw v104 (voice.js v4, fx.js v3, rooms.js v3, widget.js v1, insignia.js v1, card.js v1, studio.js v4, cotd.js v1, cotd-pick.js v1, bank.js v1).
- Budget: `desk/app.js` must stay under 460,000 bytes (`pubapp1112_test.js`). New UI goes in a lazy module (`rooms.js`, `fx.js`) when it can.
- Tests: add a test for every fix. Run the whole suite with `sh run-suite.sh`: it flags a test that exits non-zero **or** prints a
  line starting with FAIL, because many older tests always exit 0 (pubapp1112 hid three broken checks that way on Nov 30). Known
  flaky under load (rerun alone): perf_test, slow_test, home1123, missions3, sync1123, sgp_match_test.
- The worker deploys itself when `chat/**` changes (`.github/workflows/chat-deploy.yml`). Check it with the Cloudflare connector
  (`workers_list` modified time) and the public routes: `GET /push/key`, `GET /pulse`.
- Never print or commit secrets (CHAT_ADMIN_CODE, Cloudflare and Meta tokens, SITE_TOKEN, AUTOPILOT_KEY, the Telegram token). The pulse
  is signed with an HMAC of CHAT_ADMIN_CODE; never send the code itself. Actions logs are public.
- The public site must never show a sealed pick before its unlock (30 minutes before its game). The pulse and the widgets read only
  what the public page shows.
- Words: no "guaranteed", "lock of the day", "risk-free"; keep 21+ and 1-800-MY-RESET where they are. D$ is play money, never cash.
  Don't flip the beta switch by hand (the beta ends by itself at the start of the Dec 1 card, 5 AM Central), turn on FREE3 or Messenger replies, or open the D$ store.
- **Two sessions at once.** Both Claude sessions push to the same `main`. Before every push: `git fetch`, merge or rebase on
  `origin/main`, run the full suite on the merged result, and push fast-forward only (never force). If `origin/main` moved while the
  suite ran, fetch and run it again. Bump versions past whatever `main` has when you merge (two sessions can't both ship v96).
- Before starting a change, add a line under **In flight** (files and versions you'll touch) and take it out when it's merged. Check it
  first, so two sessions never rewrite the same function at the same time.
- A decision Chris makes in one session goes under **Decisions** with its date, so the other session doesn't undo or contradict it.

## In flight

- Dec 28 · Duet: `fix/one-accord-1228` (machine 3.5.135 / 20261229a), live on Chris's yes (Dec 28, 5:20 PM CT, all of it: the Banker and the
  Perfect SGPs on the cast's own numbers too): every part that learns reads the new numbers or keeps to
  the old one beside them. Touches desk-own, -heir, -womb, -core (isOfficial, confBackfill, confStamp), -seat (seatHolds), -earn, -coach, -film, -mem,
  -retreat, -mcal, -sgp, -bank, -hrd, -mkc. Starts with the Dec 29 card (ACCORD_FROM, desk-own.js). `fix/evalback-view-1228` (staged as 3.5.134) must renumber past 3.5.135 before it ships.

- Heads-up for Duet: `snap1130_test.js` fails 38/48 in claude-bd's container, on clean main too. Its jsdom (24.1.3) has no
  `Blob.prototype.text` / `arrayBuffer`, so the mocked clipboard read and the share-inbox reads throw ("kept the clipboard closed",
  "couldn't be read"). A small polyfill in the test (or reading Blobs with FileReader) would make it pass everywhere.

- Dec 6 · claude-bd: `buildchk1207_test.js` hard-coded the "next build" as `20261207b`, so it only passed while the stamp was
  `20261207a` (any bump turned "newer" into "the same" and four checks failed). It now bumps whatever shared.js carries (b → c,
  z → za). The header's static `BUILD v…` tag on the six pages has to match DESK_VER too (that test reads it).
- Heads-up: on clean main (7e847e2) these also fail in claude-bd's container, before the Observatory: pubapp1112 (3, a `page.fill`
  timeout), whop1130app (app.js at 459,891 bytes against its budget), lounge1201app (6), frontdoor1201app (2), relayloop1016 (1),
  video1119 / free3_1120 / social1108 (the card renders), dock1201 (crashes in deckPasteShots, like snap1130's Blob gap), and
  store1115 / store1127 / perf1023 (fake-indexeddb and lz-string aren't installed here).

- Heads-up (Dec 27, claude cloud session): the live app is served from this repo (`ironsilkweekly.com/build.json` and `/desk/door.js` answer
  from it), and the `desk/` copy in `ironsilk-weekly-site` has been at app v126 since Dec 11, without half of today's files. 3.5.132 / v162
  wasn't copied there: the changed files alone would leave a broken mix. A full copy (never touching `desk/games/`) is fine any time.
- `labels1223_test.js` fails 1 on the synced data of Dec 27, on main before 3.5.132 too: the Best tab's recap prints "Over 214.5 #12
  DET@#20 CHI" with no space before the league.

## Decisions

- Nov 29 · The open beta closes at the start of the Dec 1 card (5 AM Central), by date, on the phone and in the autopilot.
- Nov 29 · The Character of the Day's picks are free with an account; Back a Character (a D$1,000 play-money book per character) is
  for members, marked by the owner in Admin until checkout is connected.
- Nov 30 · The official floor is 70/65: every market starts at 70%; a sport with no 70% call that day drops to 65% and stops there
  (v3.5.43). Nothing goes official under 65%. Superseded from Dec 1 by Chris's 62 (below).
- Nov 30 · Yes to: holding the Coach's and the Underdog Spotter's gut numbers to the honest standard; scoring the Character of the
  Day's bankroll side on each character's real D$ book; connecting Whop checkout so buying VIP unlocks the account by itself.

- Nov 30 (3:46 PM) · Chris: **62**. From the Dec 1 card the gut-call cap is on, and the official bar is 62% on the honest number
  (the confidence after the cap) for every market, with no step-down; a call under 70% still has to be priced −150 or longer and
  worth its price. This replaces 70/65 from Dec 1; Nov 30 and earlier keep the floors they were graded under. (Week-one replay:
  70/65 + the cap left 31 official picks; the shipped 62 rule gives 71, 41–23, +5.17u, claimed 65.8%, hit 64.1%.) Machine 3.5.48.
- Dec 6 (10:52 PM) · Chris: **"Yes!"** to the Observatory. Landed as machine 3.5.63 (build `20261207b`): `desk-obs.js` on the six sport
  pages, 🔭 on the Command Deck and in the header, Engines in the dock's Rooms, the Engine Room's last card, `?obs=1` / `#obs`. Seven
  lights: the genome, the Shadow League, the Retreat, the Confidence Protocol, the 62% bar (with every door onto the official card),
  the gut cap, and Results coming in (the finals every record waits on). Read-only: its one write is `d4.obslog` (60 days, for the
  pulses). The phone's `#snapQuick` row stays Deck, Sweat, Paste (sweat1201 holds it, and it already wraps at 375px).
- Dec 6 · Open questions for Chris, found by the Observatory's first read. **Nothing changed; please don't change these without his word:**
  1. Dec 3 never got its finals (766 of 789 calls, 24 official picks). `mgRefresh` only asks the scores feed for days an open ticket,
     the Telegram card or a live game needs, and a board only writes the finals it sees while open. Proposed: also ask for any day in
     the last ~10 with ungraded calls in `d4.voices`.
  2. `wbOffOk` (desk-womb.js) still calls `confPays(x)` with no number, so a born heir's price check reads its raw `confOf`, not the
     capped number that made it official (BUILD-NEXT's 3.5.48 entry says otherwise; it was never wired). 57 of the heirs' 97 official
     picks since Dec 1 are favorites shorter than −150 under 70%. Those went 26–12 (+0.5u); the heirs' other 40 went 10–16 (−8.2u).
  3. The board shows `pubConf` (Coach-scaled) for heirs, so 13 of those 97 official picks read under 62% in public. `wbSaidPub`
     already returns an heir's own number.
- Dec 7 (12:54 AM) · Chris: "It should've been able to research the data history and records and scores etc to create their best
  versions of themselves in a very in depth generative critical think way". Then **"Build it"** (the Film Room) and **"Test it quietly
  first"** (the line check). Landed as machine 3.5.64 (build `20261207c`): `desk-film.js` after `desk-retreat.js` on the six pages. Each
  character studies its own film (lanes, price and confidence bands, the Sim against the market, every lock-time situation tag alone
  and in pairs, its score calls against the finals, the closing line), keeps only ideas that hold on calls it never saw (BH at 10% or a
  p < 0.01 lead, 30+ calls, 5%+ either way), and stacks the survivors into a best version that runs the Retreat's 14-day trial rules
  (adopt +3u over 12+ skipped, drop −3u, revert −5u, 28-day rest, Sniper/Steady locked, the Brain notes only). State `d4.film`. It
  wraps `isOfficial` (adopted fixes only, calls dated after adoption), `retreatHtml` and `retreatPub` (a `film` block in the feed; the
  app's character page doesn't draw it yet). The Observatory gets 🎞 the Film Room and 📉 the Line Check (official picks split by where
  the line closed from the Dec 7 card; nothing on the card changes). First run on the Dec 7 sync: 13 characters, 15,794 calls, 636
  ideas, 3 best versions on trial (the Simulator and the Judge sit out NCAAB overs; the Scorekeeper sits out NCAAB totals under 50%),
  first verdicts Dec 21.

- Dec 7 (10:03 AM) · Chris: graded over/unders "leave off the teams… on the calendar… on the worker videos as well". A total's leg label
  was just "Over 7 (+108)". Fixed three ways (machine 3.5.65, app v124 / shell v128): the worker heals every stored card's over/under
  legs once per run (`withTeams` / `teamsOnCards` in autopilot/worker.mjs, idempotent), the machine words new cards' totals with the
  matchup (desk-core.js pub legs, shared.js Telegram legs), and the app's calendar row shows the matchup under every pick. app.js sits
  at 459,990 bytes against its 460,000 budget: the next app change needs room. Test: teams1207_test.mjs.

- Dec 7 (11:47 AM) · Chris: "grade December 3rd". Open question 1 above is answered: `mgHoleDays()` (shared.js) adds any day in the last 10
  with a hole in `d4.voices` (10+ calls, 5%+ ungraded) and the next day to `mgRefresh`'s list, at most once per 30 minutes (machine
  3.5.66). Checked on the Dec 7 sync with ESPN's Dec 3 finals: all 789 calls grade; the 24 official picks go 13–11, −3.62u. The phone
  grades itself on its next open. Test: mghole1207_test.js.

- Dec 7 (5:57 PM) · Chris: the worker's videos "all used the same instrumental today instead of going one by one thru them". By design it
  was one track a day. Now `pickTrack(…, seq)` (soundtrack.mjs) gives each video the next track in the turn; the worker counts the day's
  videos in its saved state (`state.music = {d, n}`, kept by `mergeState`), clip.mjs passes it through, the daily video takes `'daily'`
  (half the shelf away). A new track still premieres on the day's first video. Test: music1207_test.mjs.

- Dec 7 (9:16 PM) · Chris: "make the filter on create a ticket look for nothing but sniper calls". Quick Pick (app v125 / shell v129) has
  a new first chip, 🎯 Sniper calls only, on by default (QPF0.sn): a side qualifies only if a call on it sits in that character's Sniper
  lane (feed `characters[].sig`, matched on the call's `r.k`); for a character source, that character's own call. A feed with no sig
  lanes skips it. app.js 459,369 bytes: three long history comments (v68, v76, v81) were cut to one line each to make room. Test:
  qpsniper1207app_test.js.

- Dec 7 (9:16 PM) · Chris on the Memory (his 9:07 PM ask: "treat them as individuals who lose and win and remember… how stupid they look
  when they have a bad read… high school stigma… deal with the consequences if it doesn't learn"): **"Do a deeper dive but its already a
  great idea just capitalize in the best ways you can figure out how that make sense that can breed success"**. Landed as machine 3.5.67
  (build `20261207f`): `desk-mem.js` after `desk-film.js` on the six pages; state `d4.mem` (v2, about 34 KB, syncs); 190 s after load,
  then every 45 minutes, in idle slices (about 2 s on the full ledger).
  - The deep dive (Dec 7 sync, 18,794 graded calls with finals), against each character's own read (the number before the standard):
    its record on the team a side backs carries (worst fifth hit 53% on a 54% read, −13.1% a call; best fifth 69% on 56%, +10.2%). In
    the read at 0.45 × r/(n+30): +2.2 bp of Brier on Nov 10–23 and again on Nov 24–Dec 7 (z 1.9, 2.6). Its lane record doesn't (−3.1 bp:
    the Coach's clipboard and the weather already set lanes); totals by team flip week to week (in the shadows, scored, never used);
    streaks turn around; how a call went says nothing about the lane's next day; Sniper badges don't carry (−4.2% a call after earning,
    the cast −4.8%); benching overclaiming lanes doesn't pay right now (−5.8% against −5.3%).
  - A first cut scored against the published number looked +7.5 bp: that was memory undoing the standard's margin. So memory sits
    between the read and the standard: it wraps the womb's `WB_CC0` on DOMContentLoaded (after `wbLegHook`; desk-coach.js loads after
    it), so `coachConf` = standard(read + memory). Beliefs are walked to today (`until`) and each call reads its own day's row, so a
    posted number never moves. Live only after its trial: 14+ days, 3,000+ graded calls, ahead beyond luck (z ≥ 2), scored as if live
    with each day's per-sport gate (30 days, 150+ calls, ahead; the NFL is off now). Replayed, a trial from Nov 23 takes over on Dec 7;
    from today, about Dec 21 if it holds. Live over Nov 24–Dec 7 it would have changed 1 official pick: it's about every character's
    number reading true by team, not the card.
  - The standing (on notice 4+, benched 6+ points over 40+ calls, back) is public; it takes calls off the card only while benched
    lanes run 5+ points worse than the rest over 14 days (30+ calls), never a Sniper lane (now −4.8% against −4.8%: no bite). The
    hallway: habits that stand out from the cast, owns / can't read (teams, overs/unders in a team's games, lanes: record and read), the
    worst read (the number the card showed), bad nights, an heir coming for its seat, its own words. Wraps `isOfficial` (the bench),
    `wbOffOk` (an heir's read + memory, still under the standard; its price check unchanged), `retreatHtml` / `retreatPub` (a `mem` block:
    the app's character page doesn't draw it yet). The Observatory gets 🧠 the Memory and reads only what the Memory already built (it
    never builds beliefs itself: obsMeasure stays write-free). Tests: mem1207_test.js (67); obs1207_test.js counts 10 lights, 11 cards.

- Dec 8 (4:16 PM) · Chris: **"Do a forensic and surgical audit with the focus being how you can create a generative system that can
  take our complete history and data and see an ideology that has worked over 2+ months that our app hasn't grasped due to lack of
  inquiring…. This is where we take things to the stratosphere!!"** Landed as machine 3.5.68 (build `20261208a`): `desk-lab.js` after
  `desk-mem.js` on the six pages; state `d4.lab` (~10 KB), `d4.labarc` (one entry per day, ~75 K compressed chars for the first 40
  days; kept 120 days), `d4.labdict` (voice and tag indexes). 230 s after load, then every 90 minutes; asks on Mondays (or when a
  week has passed); about 1.4 s on the full board in the harness, in idle slices.
  - The audit (Dec 8 sync): every game the market priced since Oct 29 (15,137 bets, 13,830 graded from the finals book plus the
    sport archives), every bet the cast backed since Oct 15 (`d4.mcalrows`). Betting every side at the close: −4.5% on spreads and
    totals in every lane (the cut), moneylines worse (college hoops road dogs −19.5%). The cast adds nothing to the market's no-vig
    chance on held-out weeks (+0.2 bp Brier with its edge, −0.4 with edge, agreement and opposition; 5,292 bets). A naive search
    (top 10 of 7,522 patterns each week, bet the next week) went −9.7% a bet; shrunk first, −13.6%. Luck's best over 7,522 questions:
    t 3.16 median, 3.99 at the 95th; the best real answer 3.47 (the Scout's college football totals, 80–39, which then went 33–26).
  - The Lab: archives every priced game (open, close, final, the cast on each side, the Simulator's picks, the Judge's projection,
    the cast's tags); generates questions per lane × five families (structure, moves, cast, models, situations), alone and crossed
    with a side or role, deduped by the bets they pick (2,645 on Dec 8); sets each family's bar from 200 simulated exactly-right
    markets (Gumbel 95th percentile; 1,000 seasons in Python agreed within ±0.1); names candidates on Mondays (top 3 per family that
    were up in 60%+ of 4+ weeks, plus anything over its bar); keeps each one's forward record on games after it was named (frozen
    rule, close prices); proven at 50+ forward bets, +2%, z ≥ 1.65; busted at 50+ and −5% or z ≤ −1.65; retired at 60 days. The
    process's own record (all forward bets, each once) is kept beside it: replayed since Nov 9 it went 631–597, −5.8%.
  - Nothing touches the card: no wraps on `isOfficial` / `coachConf`; today's plays of trial and proven ideologies are a shadow list
    in the Observatory (from `d4.closes[today]`, else the line watcher `d4.clv[today]`). A proven ideology becomes a door only on
    Chris's word. Observatory: 🔬 the Lab, a wide lamp above the foundation (11 lights, 12 cards). Tests: lab1208_test.js (38);
    obs1207_test.js counts 10 lamps, 11 lights, 12 cards.
  - Found on the way, not touched: the itemized history of Chris's imported tickets is purged after a few days and only the
    lifetime counters stay (`d4.lifetimelog` "mine": 2,575–1,603, +1,065.7u on 4,274 legs); the 154 legs still itemized (Dec 5–7)
    went 90–63 at a median −145, −4.6% as straight bets, so the counter can't be checked against anything.
  - Dec 11 · machine 3.5.69 (build `20261211a`): 3.5.68 saved `lastRun` only on days the questions ran, so a quiet day's state lost it
    and the next tick asked again (the phone, Friday Dec 11: 2,724 questions, 4 more on trial, 19 in all). `labStep` carries it now
    (falling back to `runs`), and `labDue(L0,d,force)` is the one schedule. The Friday candidates stay on trial: same frozen rules,
    forward only from Dec 11. Forward so far (Dec 8–10): the process 21–25, −5.57u; NHL road favorites 4–3, −0.48u.
  - Dec 11, 6:31 PM, Chris on the audit's three calls: **"1. Auto but let me know if a change.. 2. Yes 3. Yes"**, and "yes replay".
    Landed as machine 3.5.70 (build `20261211b`, public app v126):
    1 · Auto: a proven ideology's bets go on the card through the Lab's own voice (3 a day at most, strongest forward record first,
        opposite sides cancel, steady through the day) and come off the day its record slips; judged by its status on the call's date
        (`c.hist`, `labStOn`). Every door change is a toast, a "Lab door" heal-log line and an engine-journal entry, told once.
    2 · Yes (your legs): CORRECTION to the Dec 8 note above. The itemized legs were never lost: `d4.settled` keeps every settled
        ticket's legs for good (2,160 of Chris's legs since Nov 3; it only changes on a manual override or a confirmed delete). The
        lifetime counter is a separate rollup of purged tickets. So nothing new had to be kept; the Lab now asks about them: family
        `yours` ("you played it", "on 2+ tickets"). His game-line legs at the close since Nov 3: 1,226 bets, 661–564, −6.9%; as played
        at his own prices 928–662, −6.5% a leg as straight bets; college hoops spreads 92–64 (+12.9%), named for trial in a
        preview run on the Dec 11 store (the phone's first run with this family is Monday, Dec 14).
    3 · Yes (a voice): "The Lab" (`CHARS.Lab`), a meta voice that is shown (`SHOWN_META` in shared.js, `shownV`), never votes, never
        courts, never feeds the Banker; calls only the door's picks; no final scores or halves; its number is its record (price's chance
        + half the proven edge; `coachConf` wrapped outermost on DOMContentLoaded, so no Coach scaling, memory or womb standard).
        `pickConfIdx` (desk-core.js) now counts shown meta voices, so a Lab pick can reach Best 3.
    The replay of the 62% floor (Dec 1–10, distinct picks, no heavy moneylines): the cast's number 101 picks, 53–48, −16.9u (said 66%,
    market 60%, hit 52.5%; 90 of them from born heirs, 45–45, −19.4u); the market's no-vig number 179 picks, 126–53, −2.9u (said 69%,
    hit 70.4%, median −240, ~18 a day); market + the −150 rule 75 picks, −0.8u. The floor stays as is until Chris picks.
  - Dec 11, 9:22 PM, Chris: "What do you think is best" → recommended the market's no-vig number at 62%, no −150 rule (stops the bleed
    to about the cut, makes the card's claims true, fixes the heirs by itself; the edge comes through the Lab's door). **9:24 PM: "Go!"**
    Machine 3.5.71 (build `20261211c`): from Dec 12 the bar and the heirs' door admit on the market's no-vig chance ≥ 62% (`confMktOf`,
    stamped as `x.mq` by voicesLog0), no −150 rule, no EV check; the card shows that chance (`pubConf`; `pubConfRaw` keeps the old one
    for everything else and the ghosts). Heavy lane, Sim 80%, Brain, gut voices, Dog, Lab and counter-punches unchanged; Dec 1–11 as
    posted. The Observatory's bar lamp judges the picks since Dec 12. If ~18 picks a day is too many, a daily cap is the follow-up.
  - Dec 24, 10:53 PM, Chris: the forensic audit ("the shadow shit to become operational going forward… make it happen without second
    guessing"). Machine 3.5.112 (build `20261224m`, public app v147): the tracker runner (desk-obs.js `deskRunTrackers`: a pass 30 s into
    a visit and whenever the app comes forward, one tracker at a time, own guards and timers untouched; on Dec 24 eight of twelve had
    missed the day because their first look waited 3–4 minutes); Retreat trials end past day 14 when behind or level (to day 28 when
    ahead but short; three had been stuck since Dec 6); the Power tier files each game under its own day (the NFL's week-long board lost
    them); the Start-time tally takes a call's start from the live board. App: the sheet's empty state, "Started" times, the three
    numbers explained, five contrast fixes. Details and the open Best 3 question in BUILD-NEXT.md (3.5.112).
  - **Dec 27, 3:35 AM, Chris: "I want you to run it not as a test I want it live and yes turn off filler". 3:37 AM: "And while you at it
    adjust any characters ideology and confidence accordingly to the new system".** Machine 3.5.132 (build `20261227e`, public app v162),
    `desk-seat.js`. Please don't undo any of this without his word:
    - **The Best 3 comes only from four spots**, from Dec 27: the Coach's windy NFL under (12+ mph, outdoors), the Underdog Spotter's NFL
      road dog in a division game (+0.5 to +6.5, not a team that opened as the favorite), the Commissioner's rested NHL favorite against a
      team that played the day before (−200 or lighter, 1–2 days off), the Simulator's NBA/college total well off the opening number (two
      forecasts, 14+ hours out). −200 to +400. **No filler, no near-miss, no Sniper seat, no 🌐 spread:** one pick or none is a normal day.
      Each spot benches itself 8+ units down after 40 graded. One switch in the Engine Room goes back to the old Best 3.
    - **Each spot's owner makes the call itself** (`x.seat`), official at the rate the spot has hit (not at 62%), always one of its three.
    - **The characters' own numbers are held to what that kind of bet has really hit** (`seatHold`: point spreads and close-game moneylines
      keep 10% of their distance from a coin flip, totals 25%, clear favorites and puck lines all of it; refit daily). The born heirs are on
      their own number too (they were still on the market's). A blocked lane no longer caps a number or empties the Top 10.
    - **Off the official card** (`x.sb`): the Simulator 8+ points above the market on that side, a number that has moved against it since the
      open, the other side of a live spot.
    - **One number per call** (`ownNow`): the number it is judged on is the one every screen, the three-a-day ranking, the tickets and the
      public page show.
    - The public page says what spot a pick is in and that spot's record, **never the rule** (its limits live in `SEATS.rule`, on the machine).
    - Open: baseball has no spot, so from the end of hockey and basketball to the NFL the card would be empty until one is found; the second
      hoops forecast's starting ratings (`SEAT_SEED`) are for 2026-27 and stop on Aug 1, 2027 (`SEAT_SEED_END`).
    Details and the replays in BUILD-NEXT.md (3.5.132).

---

## 1 · Prove device alerts on real phones (with Chris)

**Why.** Everything is tested in code (the RFC 8291 vector, the Push object, the service worker handlers), but a headless browser
can't be granted notification permission, so no real device has shown one yet.
**Do.** Have Chris turn alerts on from the bell on: an iPhone (TheDesk added to the Home Screen, opened from there), an Android phone
(Chrome), and a computer (Chrome or Edge). Each "Send me a test" should arrive. Then watch the next real events (a pick opening, a
result). If Apple returns 403, check the VAPID `sub` claim (a site URL now) and the JWT `aud`.
**Done when.** All three devices show the test and a real event. Notes go in this file under item 1.

## 2 · Owner stats and a broadcast for alerts

**Why.** `GET /push/stats?k=` needs the HMAC key, which only the worker and the autopilot can make. Chris needs to see members,
sends and failures from the Admin room, and to send a rare announcement (for example, the beta ending).
**Do.** In `chat/worker.mjs` `Accounts.admin`, add `act: 'pushstats'` and `act: 'pushsend' {title, body, url}`. Each is owner-only
(the session is already checked). Call the Push object directly (`env.PUSH.get(env.PUSH.idFromName('push')).fetch(...)`) with
`x-push-key: await pushKeyOf(env.ADMIN_CODE)`. Add `POST /push/broadcast` to `chat/push-do.mjs` behind `owner()`: one queued job,
kind `news`, a `news` switch in PREF0 (default on), counted against the daily cap. Show the stats on Admin → System in `desk/app.js`
(`adSystem`), with a send box that previews first and refuses the banned words.
**Done when.** Admin shows members, sent today, failures and the last pulse time, and a broadcast reaches a test subscription in
`pushdo1127_test.mjs`.

## 3 · A morning digest for quiet hours

**Why.** Alerts that land in quiet hours are dropped now. Members should wake up to what happened.
**Do.** In `chat/push-do.mjs` `alarm()`, when `wants()` fails only because of quiet hours, append the event's words to `s.pend`
(keep 6). Keep a `digest:<HH>` job per quiet-hours end hour, re-armed daily. At quiet end, send one bundled notification titled
"While you slept" (for example, "While you slept: ✅✅❌, the card finished 2–1, +0.8u"). Clear `pend`.
**Done when.** In the test, a member with quiet 23–8 gets nothing at 3 AM and one digest at 8 AM in their own zone.

## 4 · The calm pass for the rooms not done yet

**Why.** Chris: "compartmentalize things so the screens aren't always so busy… don't lose any of the tech and options." The Slate,
Props, Challenges, explainers and LongShots are done. Still long: Receipts (about 6 screens), Characters (about 9), Leagues, the
Account room, and Today's live rail.
**Do.**
- Receipts: a month picker in a sheet, days folded to one line each (W–L, units) with their picks inside.
- Characters: a compact two-up grid on phones (name, title, record, today's count), sorted by a sheet: hot, steady, cold, or A–Z.
- Account: group into sections that fold (wallet, record and privacy, inbox, sign-out and delete).
- Leagues: put "Have a code?" in a sheet.
Use `fsSheet` / `fsBar` / `infoOpen` from `app.js` (the "v88 · THE CALM PASS" block) so they behave like the others.
**Done when.** Each room is at most about 60% of its old height at phone size. Every control is still reachable; extend
`calm1127app_test.js` to count them.

## 5 · SRO-grade share cards (Noah)

**Why.** Wins and receipts should travel. Noah's SROs are bold, pop-out graphics, and right now sharing is a link.
**Do.** In `desk/fx.js`, add `shareCard(kind, data)`. It draws on a canvas at 1080×1350: felt, a foil border, the slip in paper with
its stamp, the record line, "TheDesk" and the site, 21+ small print. Use only shapes and type: no player photos, no team logos.
Hand it to `navigator.share({ files: [png] })`, and fall back to download. Add a share button to graded slips on Today, to a day on
Receipts, and to a cashed LongShot.
**Done when.** A test renders the card (Playwright) and checks its size, the text it carries, and that a sealed pick can never be
shared.

## 6 · Accessibility left from the audit

**Why.** axe found these, and they were older than v88.
**Do.** Fix heading order: `.castcard h3` under the page `h1` needs an `h2` section heading; slip `.pick` is an `h3` with no `h2`
above it; the Join `.pass h3`. Name the Live room's `.wl-g` buttons (for example, "NBA: Nuggets 98, Jazz 102, final").
Re-check the Receipts calendar's faint win days with axe. Leave the iPhone viewport's `maximum-scale=1` alone: iOS ignores it for
pinch zoom, and it stops input-focus zoom.
**Done when.** `scratchpad`-style axe run (axe-core 4.10) is clean on Today, Slate, Props, Characters, Receipts, Live, Join and every sheet.

## 7 · Make the public feed lighter

**Why.** `public/picks.json` is 1.58 MB. Every visit downloads it, and so did the autopilot until the pulse.
**Do.** Measure which blocks weigh the most (board, characters, history). Move the heavy, rarely used ones to their own files (for
example, `public/board.json`) that the app fetches only when a room needs them, in all three writers: `desk-core.js` publishPicks,
`shared.js` (around line 4329) and `autopilot/worker.mjs` publishPublic. Keep the beta and post-beta gating identical, and add a parity test.
**Done when.** `picks.json` is under 400 KB and every room still renders (run the app tests).

## 8 · Noah's last visual pieces

- **Ambient light sweep.** The felt's lamp drifts very slowly (a 40-second loop) in `fx.js` CSS. Turn it off in Calm and under
  reduced motion.
- **Deck-shuffle loader.** Replace `.shimmer` while the card loads with three slips shuffling.
- **Scroll-driven header.** The header condenses as you scroll (`animation-timeline: scroll()` inside `@supports`), like iOS 26.
**Done when.** It looks right in screenshots at phone and desktop size, and nothing moves in Calm.

## 9 · Alerts tied to a member's account

**Why.** D$ bets, challenge checkpoints and league results belong to one member, not everyone.
**Do.** When signed in, `/push/sub` also sends the account token. The Push object asks Accounts to verify it, then stores `s.acct`.
Accounts calls the Push object when one of that member's bets grades, a checkpoint is hit, or a league ends (kinds `bet`,
`checkpoint`, `league`, with switches in the bell's Alerts tab).
**Done when.** A test grades a D$ bet and only that member's subscription gets "Your D$ ticket won: +D$60".

## 10 · Windows and iPhone widgets on real devices

**Do.** Windows 11: install from Edge, add the widget (Win + W), and check that it shows today's card and updates after a push. If
the Widgets Board needs `periodicsync`, register it from the page when installed (`registration.periodicSync.register('widgets', …)`).
iPhone: run the Scriptable script from the bell → My Desk → iPhone on a real phone. Check Small, Medium and Lock Screen, and that a
sealed pick shows "opens 7:10 PM" and never the pick.
**Done when.** Screenshots from both devices are in this file under item 10.

## 10b · Page turns, carefully

The v88 page turn (a same-document view transition) was removed in v91: on Chris's iPhone the header and the dock lost their fills
while it ran and the room came in late behind its sound. Tabs now switch at once (a room that's been open shows its last look and
redraws a frame later). If page turns come back, test on a real iPhone first and keep the header and dock out of the snapshot.
First visits to Slate and Props still take 0.3–0.5 s at phone speed: profile `viewSlate` and `viewProps` and cut the work.

## 11 · Check the Cloudflare plan

**Why.** The Push object sends eight per wake-up to fit the free plan (10 ms CPU, 50 subrequests).
**Do.** Ask Chris which plan the account is on. If it's Workers Paid, raise `BATCH` in `chat/push-do.mjs` to 25.
**Done when.** The constant matches the plan, with a comment saying which.

## 12 · Steady the flaky tests

perf_test, sync1123, slow_test, home1123 and sgp_match_test fail now and then under load. pubapp1112 (the live-leg and "scores keep
updating" checks) and relayloop1016 also fail just after midnight Central (seen at 12:05 AM Nov 28 on the old build too): they read the real
clock for "today". Pin their clocks. Find each one's timing assumption
(fixed sleeps, wall-clock budgets) and wait for a condition instead.
**Done when.** Ten full runs in a row are green.
