# TheDesk public app: longer notes moved out of app.js

The longer history comments moved here word for word so app.js stays under its 460,000-byte budget. Each one left a short pointer at its place in app.js.

## v64 · Race a ghost (Nov 23)

```
/* ── v64 · Nov 23, 11:26 PM, Chris: "if you can activate the ghost runs where you can run the challenge side by side with the top character
   in the particular lane the challenge focuses on". 👻 Race a ghost: the character with the most units in the run's lane (its rule and
   sport) runs the same challenge from the same start on the same route, a ticket a day from its own most confident calls in the lane
   (the desk publishes those tickets as ghost.json). Side by side on the run card, and a ghost on the road map. ── */
```

## v88 · The calm pass (Nov 27)

```
/* ── v88 · THE CALM PASS ── Chris, Nov 27: "really try to modernize it… pop up filters pages etc… ways to compartmentalize things so the
   screens aren't always so busy… but make sure we don't lose any of the tech and options we've built". Each room keeps one quick row on
   the page; the rest of its filters rise in a sheet (the very same buttons and handlers as before) from a Filters button that counts
   what's on, and every filter that's on rides under it as a pill you tap off. Explainers open from a one-line card, long reads and
   ten-leg tickets fold, and the eight tabs became a dock of four you choose plus Rooms, which holds everything else and a Jump search. */
```

## v84 · Quick Pick locked legs and 🎛 Filters (Nov 27)

```
/* ── v84 · Nov 27, Chris: lock legs on the quick pick and keep filtering, "make it extremely versatile". A locked leg is kept as the leg
   itself (QP.held), so any filter or leg count leaves it on; only free seats refill. 🎛 Filters: the Slate's and more (day, leagues, time,
   strength, bet types, side, odds, how sure, character count, one character, 👑, 💰, ⭐, Forecast, mixing, skipping games you're on, and
   what free seats go by); each chip counts what it leaves, and a build saves as a chip. ── */
```

## The quick pick ticket and v83 shuffle (Nov 27)

```
/* the ticket: held legs stay put, the best of the rest fill it (🔀 shuffle draws new ones for every seat that isn't locked), or — aiming
   for a payout — legs go on best-first until the ticket pays about what was asked.
   v83 · Chris, Nov 27: "The shuffle option disappears when I'm locking picks". Shuffle only ever turned the last seat, and its button
   counted the locked legs twice, so locking two on an 8-leg ticket hid it. Now every unlocked seat can change, the button stays while
   there's anything to swap in, and the legs on screen lead the order (QP.base), so locking or unlocking one, or adding a leg, never moves
   the others. */
```

## v81 · Quick Pick (Nov 26)

```
/* ── v81 · Nov 26, 7:30 PM, Chris: "maybe even a quick pick ticket builder… with all the options in the machine plus whatever you think is
   missing or should be removed!" — and "dumbed down so that a novice could jump right on". ⚡ Quick Pick builds a ticket for a challenge run,
   your wallet, a league or a draft room. Three big buttons up top (Safest · The room agrees · Bigger payout) build one in a tap; "More ways"
   holds the rest; "Fine-tune" holds the
   builder knobs. No chaos presets; nothing a D$ ticket can't bet (props, run lines, F5). ── */
```

## v130 · The restart catcher and light mode (Dec 13)

```
/* ── v130 · Dec 13, 7:23 PM, Chris: "I was on my friends phone on his account and it kept restarting … same problem we used to have on
   the machine". The app has no code that reloads itself, so a page that comes back on its own is the phone closing it and opening it
   again (an iPhone does this when a page runs out of memory). guard.js runs first: every open page notes it's alive every 2 s, a page
   that stopped without leaving is a restart (kept on the phone with its screen), and two inside 5 minutes turn on light mode for 30
   minutes (no blur, foil, particles or animations). The footer shows the phone's restarts. member.js no longer copies a full-access
   members' card twice on every refresh to see if it changed: the server's copy time says so. ── */
```

## v72 · Every character's parlays for the day (Nov 25)

```
/* v72 · Nov 25, 2:20 PM, Chris: "Can we make it where it shows every characters parlays for the day so I can gather the info without going
   back to the machine… I need to make sure I can at least see their parlays for the day". Today's tickets already ride the feed (vip.parlays:
   each character's game or strong-suit ticket and its prop parlay, frozen when the desk locks its card); each character's parlay lane
   shows its own — every leg with its price, graded live (v74: the Cast page no longer lists them all). */
```

## v54–v57 · Bloodlines (Nov 22)

```
/* v54–v57 · Bloodlines (Chris, Nov 22). An heir born of two characters wears a crest split in its parents' colors, says whose child it
   is and when it was born, and keeps its rookie badge until it graduates; family life and its lessons in public words. An evolved
   parent wears its Legacy, the heir that made it evolve its Gen. The North Star (80%+ official picks hitting 9 in 10; feed:
   bloodlines.north.std) and the family news sit under the roster. Every number is coerced, every word escaped. */
```

## v53 · The forecast emoji on the slate (Nov 21)

```
/* v53 · Nov 21, Chris: "can the forecast emoji be on game picks on the slate so I know if I should stay away or it's working?" The desk's
   Forecast rides on the board (board.fc): how each kind of bet (sport · bet type · side) has paid at the real prices over the last
   7 days, each pick counted once. A pick reads its lane the way the machine files it: totals by side, spreads by the sign of the
   line, moneylines by the price (−500 or shorter is its own heavy lane). */
```

## v132 · The launch must-fixes (Dec 18)

```
/* ── v132 · Dec 18, Chris: "Start the must-fixes" (the launch check's eight gaps). terms.html: picks are information and entertainment,
   not a sportsbook, no guarantee, 21+, the law where you are, accounts, the Whop plans, cancelling and refunds (a draft for a lawyer).
   privacy.html brought up to date: no invite codes, the Whop key check, alerts, the Telegram seat, messages to the desk, and that TheDesk
   doesn't use the newspaper's Firebase. Terms links from the footer, sign-up, the plans and How it works. One record, said plainly:
   recWhy() under the record on Today, the plans and Every result (every Best 3 pick since the first date, fills in; the vault from
   Oct 11), and the Proof Vault says why its count starts later. The FAQ no longer sends members to a private Telegram. door.js v2: every
   phone confirms 21+ once before the card (age21 in the door's store; automated browsers skip it). picks.html sends the old $10/wk
   store to the monthly checkout. Three comments moved here to keep app.js under budget. Test launch1218_test.js. ── */
```

## v133 · The shadow trackers on Every result (Dec 22)

```
/* ── v133 · machine v3.5.95 · Dec 22, Chris: "I don't see the power tier tally on the public app… do what you need to do to incorporate
   what needs to go on the public app". Every result gets "Tracking, not picks" (shadow.js, loaded only there): the Market check, the
   Power tier tally and the Context check, each a forward record with its sample so far and the count it's judged at, tagged Tracking.
   Everyone sees the records and results already graded; members also see tonight's Power tier games (ranks only, from the members'
   board; a League Pass sees its own leagues). A prop the Context check tagged shows the tag on Today's Best 3 props and on the prop
   board, sealed with the prop. Machine side: desk-shpub.js. Test shpub1222_test.mjs. ── */
```

## v144 · Every score opens its Gamecast (Dec 24)

```
/* ── v144 · Dec 24, 7:54 PM, Chris: "make it where we can access the gamecast anywhere we can see a score on the public app….
   (Basketball)". gcgo.js decides it once: scoreBit (LongShot legs, VIP lists, props, Cast picks, D$ tickets, runs), the Best 3 card's
   score, the Sweat Board's lanes and hedge check, the Live box and the Live feed's scoring lines all open the game's Gamecast. The whole
   leg takes the tap; a button, link or fold on the row keeps its own. No ESPN id: plain text. Tracked tickets now show each leg's score,
   and a settled prop leg shows its game's score. Off a ticket, the ticket's other games lead the strip and its picks ride on the field.
   Back says where it goes and lands on the same spot. The Gamecast's room (viewGc, gcPk, gcOthers, gcBack) moved out of app.js into
   gcgo.js, which put app.js back under its budget. Test gcgo1224app_test.js. ── */
```

## v145 · The gamecast plays in the home team's building (Dec 25)

```
/* ── v145 · Dec 24, 7:57 PM, Chris: "Like with basketball use the actual court the home team has … and for nba cup games use the custom
   floors they use". house.js decides whose building a game is in (ESPN's gameNote "NBA Cup - …", neutralSite); floors.js (shared with the
   pick videos) holds the looks. NBA home floors and Cup floors, college courts in school colors, both football end zones the home team's
   (a bowl: each its own), the home team at center ice and on the boards. The near edge says which way each team shoots or whose end it
   is. On these floors every shot is cased in dark and white, so red on red reads. Pale pins get dark words, white teams' shots show on
   white ice, and the team tags on the boards are back to size (the app's .tm was blowing them up). No team logo on any surface (since
   the Dec 24 courts update the feed's logo had been landing at midcourt). Videos unchanged. Test floors1225app_test.mjs. ── */
```

## v146 · Team logos on the floors (Dec 25)

```
/* ── v146 · Dec 24, 10:18 PM, Chris: "I still don't see the logos on the floor". The home team's logo (the feed's own, the one by the
   scores) is painted at center court, center ice and midfield, and at both ends of both end zones; a bowl gives each school its own end
   zone, a neutral site has none at the middle. A thin white line round each keeps it readable on any paint; shots draw over it; if a
   picture doesn't load, the team's name shows there instead. arena3d.js and field3d.js are shared with the pick videos, so with
   READS_LOGOS on they draw the same way. Test floors1225app_test.mjs. ── */
```

## v147 · The Dec 24 audit (Dec 24)

```
/* ── v147 · Dec 24 audit ("genuinely appealing to the eyes… understandable for subscribers to use all the features without being lost").
   The sheet: at night every game on today's sheet had started, so the default window ("Not over yet") left it empty and it said "No games
   match these filters" right beside "Showing everything". It now says "Every game today has started" and offers See every game and the
   next day's sheet; a real filter still gets the old line and its reset.
   whenLabel: with no live score in hand (the scoreboard not loaded yet, or out of reach), a game that kicked off at 6:00 still read
   "Tonight 6:00 PM" at 11. Past its start by 10 minutes it says "Started 6:00 PM". ── */
```

## v65 · Every time-sorted row says its sport (Nov 24)

```
/* v65 · Nov 24, Chris ("Something is off", next to Kent State–Wyoming and EMU–Kennesaw State hoops lines): the 6 PM KENT @ EMU row was
   tonight's MAC football game, but a row sorted by time never said which sport it was, and both schools also played basketball that
   night. In the time view every row carries its sport under the clock. */
```

## v64 · Every colored pick on its row (Nov 23)

```
/* v64 · Nov 23, Chris: "I also think the pick bars should be visible before a game expands". Every colored pick shows on its game's row
   (the filters still narrow them); the row used to show only unanimous, supreme and strong until the game was opened. */
```

## v67 · The box keeps the keyboard (Nov 24)

```
/* v67 · Nov 24, 7:34 PM, Chris: "Trying to put a price on the box". Every score refresh repainted the whole tab (every 30 s during
   games, and again as each league's scores landed), the slip's stake box with it: the box being typed in was swapped for a fresh one
   mid-number, the keyboard dropped and the number went back. A repaint the page makes on its own now waits while a box on the page has
   the keyboard and runs the moment the box lets go. (Taps and tab changes still repaint at once.) */
```

## v66 · 🎯 Top 10% (Nov 24)

```
/* v66 · Nov 24, Chris: "Can we add a filter that's 'confidence' where it shows the highest confidence picks… the top 10%". 🎯 Top 10%:
   the most confident tenth of the characters' calls on the sheet as it's filtered (day, league, start time, bet type, character, #1s,
   Forecast), cut at the % the tenth reaches; calls tied at that % come with it. */
```

## v64 · Ghost runs beside a challenge (Nov 23)

```
/* ── v64 · Nov 23, 11:26 PM, Chris: "if you can activate the ghost runs where you can run the challenge side by side with the top character
   in the particular lane the challenge focuses on". 👻 Race a ghost: the character with the most units in the run's lane (its rule and
   sport) runs the same challenge from the same start on the same route, a ticket a day from its own most confident calls in the lane
   (the desk publishes those tickets as ghost.json). Side by side on the run card, and a ghost on the road map. ── */
```

## v62 · The reasoning and the exact score in the pick box (Nov 23)

```
/* v62 · Nov 23, Chris: "the characters reasoning is quoted inside their pick box along with their predicted final exact score" —
       its exact final, then its own reasons in its own voice (only the reasons the desk gave it; no reason, no quote).
       v68 · Nov 24, "a way more vast vocabulary": the game's own numbers ride on the board once a game (fx) and every character can
       draw on them in its own words, with its own book on these teams in its note. */
```

## v149 · Finals (Dec 25)

```
/* ── v149 · Dec 25, 3:45 AM, Chris: "I want to be able to review the days games after they finish… on the public app they just disappear
   after they are over… find a smart and easy way to make that idea work on the public app". The Slate's filter opens on "Not over yet",
   so a game left the page the moment it ended, and the sheet dropped a day once it passed. The Slate now has two sides under its title:
   🕒 Live & next (the sheet as it was; a free account's sheet drops a finished game too, since it has a home now) and 🏁 Finals
   (review.js, its own file and review.css, loaded on the first tap; #finals and Rooms open it straight). Finals: the last 14 days,
   opening on today once a game is final and on last night before that. Up top the Best 3, the official picks and (members) every
   character's calls for the day, then the day in a few lines (best and roughest character, biggest upset, closest score call, closest
   miss, dogs and overs), then every final by league: the score, what cashed at the closing line, the picks with ✓/✗ and by how much.
   Open one for the score by period, leaders, who had it and who didn't, the closest final-score calls and the 1st-half calls. Tap a
   character to see only its day. Each final opens its Gamecast. Scores and closing lines come from finals.json (feeds/finals.mjs, the
   hourly feeds job). The members' server keeps each day's board for 30 days as the next card lands (/acct/day, card-lib.mjs), read by
   the same plan rules as the live card. A past day's score only goes in S.liveD under its own date, never S.live, so an old final can't
   stand in for tonight's game. Tests finals1225app_test.mjs, finals1225_server_test.mjs. ── */
```

## v150 · The 3D button (Dec 25)

```
/* ── v150 · Dec 25, Chris: "How do I get to the 3d predicted scores gamecast feature… I can't find it on the machine or the public app",
   then "Add the 3D button". Every game card in both apps has a 3D button under its teams. Before the start it opens the 3D room on
   the characters' calls: basketball on their predicted box scores, every sport on Everyone's final (each character standing where it calls
   the margin, the book's line as a gold wall). Once a game starts it opens the live gamecast, and the button turns red. No calls yet, a pass
   that doesn't cover the league, or a visitor: the room says so in plain words. desk/gcgo.js decides, desk/pre3d.js draws the predictions,
   desk-3d.js is the machine's button. Test g3btn1225app_test.js. ── */
```

## v151 · A started game stays on the Slate (Dec 25)

```
/* ── v151 · Dec 25, Chris: "Fix the visitor gap". The hourly sheet listed only games still to come, so a visitor lost each game within the
   hour of its start (a member's board put it back). feeds/onnow.mjs keeps a started game on its day with its last line, marks it fin:1
   when its final is in, and carries one still going past midnight Central in `late`. desk/late.js puts last night's game on today's sheet
   until it ends, for members too. A game's score is looked up by its own start, so a late game never lends its score to tonight's
   rematch. Then it's in Finals: never in both, never in neither. Test started1225app_test.mjs. ── */
```

## v152 · The owner's Share button (Dec 25)

```
/* ── v152 · Dec 25, Chris: "where are my options to share them to other platforms… I need it readily available all the time". When the
   signed-in account is the owner's, the dock gets a Share button beside Rooms (wide screens: after Admin) that opens the machine's own
   share screen, min/desk-socials.js: every video the robots make, where it already went, one tap for TikTok, YouTube, X and Snapchat.
   desk/ownshare.js, brought in by member.js only once the server says owner; members and visitors get neither the button nor the files.
   Its ?v is the first 8 of min/desk-socials.js's sha1. Test ownshare1225app_test.mjs. ── */
```

## v162 · The spot on the pick card (Dec 27)

```
/* ── v162 · Dec 27, Chris: "I want it live and yes turn off filler". The Best 3 comes only from four spots with years of results behind
   them, so a pick's number is how often its spot has hit, not one character's confidence. The ring says "Hit rate · In this spot" and
   leaves the 62% notch off; under the pick a brass-edged note names the spot, today's fact and the spot's record (feed `seat`, never the
   rule). A day can be one pick or none: "None of the desk's four spots came up today. No filler." A sealed pick still shows only its league
   and time. Share images say SPOT, Studio reads the spot's line instead of "percent confidence", the Proof Vault's fine print has the date.
   Test seat1227_test.js. ── */
```

## Inside Telegram (Nov 15)

```
/* ── Inside Telegram (Chris, Nov 15: "facilitate it into a TG app that I'll run in the lounge"). The same public app, opened as a
   Telegram Mini App from the lounge's pinned button: full screen in our colors, Telegram's own back button, no "save to home screen"
   (it already lives in Telegram), swipe-down doesn't close it (pull to refresh keeps working), links open the Telegram way, and
   t.me/<bot>/desk?startapp=props opens straight on that tab. */
```

## v73 · Parlay history on a character (Nov 25)

```
/* v73 · Nov 25, 2:57 PM, Chris: "I want them in the actual character menu when you click the character… so I can see the record it carries
   with parlays and its parlay history". Every ticket from the last 60 days (feed: par.hist, newest first): the day, the kind, how many legs
   hit, its price, its chance to cash and what it paid; tap one for its legs — each pick, its price, ✓ / ✗. A chip row narrows it by kind. */
```

## v81 · Draft leagues (Nov 26)

```
/* ── v81 · DRAFT LEAGUES (Chris, Nov 26: a mirror of the machine's draft, "dumbed down so that a novice could jump right on"). You and
   1–3 others draft the desk's characters (snake order), then play from the room's bankroll. Head-to-head: one ticket a day from your
   characters' calls, up to 2 from each. Team draft: your characters' 2 best calls play themselves daily. Most D$ at the end takes the pot. ── */
```

## Following a ticket live (Nov 15)

```
/* ── following a ticket live (v3.0.34, Chris, Nov 15: "make the public site do these features for the picks, parlays and longshots so
   people can follow easily"): every multi-leg ticket gets a summary — its chance, "1 in N", legs live, legs to go, the next start, and a
   📡 live cash chance against the pre-game number; every leg shows its live score and clock and its live chance (was X% pre-game). */
```

## Props (Nov 14)

```
/* ── Props (v3.0.20, Chris, Nov 14: "better than them… way more modern"). The Desk Score (0–100 from his last 10, last 5, the room's
   confidence and how many characters are on it), the run strip (last 10 games as stubs against the line), lenses (smart presets), the
   room (every character's read), whispers (a ticker) and the slip (stack props, see the combined chance and fair odds, copy it). */
```

## v94 · Records counted live (Nov 29)

```
/* v94 · Nov 29, Chris (the Grinder's profile read 5–0 under "Today 1–1"): "Why isn't these records being updated live?" A character's
   record counts today's finals as they land (the desk's grades are in it already; the page's own are added), and its parlay record a
   ticket of today's the page has seen decided, unless the desk's record already has that day's ticket (par.last). */
```

## v166 · Finals, records and the characters; a switch for every feature (Dec 31)

The public app, its chat server, the robots' switches and the app's own two public files. Every file the machine loads is as it was.

- `gates.js` holds seven switches the page hands it: picks, plans, founder, lines, logos, copies, early. `switches.json` says what's on. `switch.mjs` writes one answer into the page, the widget, the archive pages, the offline copy, the chat server and the robots, and Actions → TheDesk switches presses it (owner only, a test run first, typed twice).
- With picks off the app is arranged around what it has: `home.js` draws Today and the Characters room, rooms with nothing in them aren't listed anywhere, and an old link opens the nearest room.
- `plain.js` and `words.js`: everyday words on every room, one list, left column to right column. A saved pick on Receipts keeps its own words and price: that's the record.
- `calls.js`, `story.js`, `pre3d-app.js` and `chat/past-lib.mjs`: a finished game opens every character's predicted final, its story and its player box, as they stood when the game started. `early` is the only thing that opens one before.
- `pay.js` (the same file as `chat/pay-lib.mjs`) says what a Desk Dollars pick pays: from both teams' wins and losses and who's at home. No number from a sportsbook, a betting market or another site's model goes in or comes out. Desk Dollars can't be bought.
- Challenges that need a spread or a total aren't offered while lines are off. A run that already has one of those rules takes any winner, so nobody's run is stuck.
- `gamecast-app.js` and `gcgo-app.js` are the app's own copies, written by `node gamecast-app.mjs`. After a change to `gamecast.js` or `gcgo.js`, run it again (clean1231_test.mjs fails until you do).
- The Covers character is off the app while copies is off: its calls repeat another site's predicted scores. Nothing is deleted, and its record stays where it is.
- Every room carries one line: "Our characters are fictional and run on software."
