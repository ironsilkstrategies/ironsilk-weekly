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
