# TheDesk — Next Build: "The Felt Is Alive"

Hand-off brief for a fresh Claude session. Written Nov 27, 2026 (machine v3.5.39, public app v87).
Creative direction: **Noah** (Creative Director, IronSilk) and the team he picked, below.
Read this whole file first, then work the phases in order. Commit and push after every finished piece.

Chris, Nov 27: "I want to take this site into a visual supernatural type of artistic genius in the UI and graphics… maybe a
sound when you click a game… notifications to a device so they get updates on their phones and CPUs… maybe even a widget…
next level futuristic… the best shit visually on the market… customize the widget and filter so when on the screen it's
exactly what the subscriber wants… do the last audit after the other new tasks."

---

## 0 · Ground rules (read before touching anything)

**Repos and where things live**

| What | Where |
| --- | --- |
| Machine + public app source + chat server | `ironsilkstrategies/ironsilk-weekly` (public, GitHub Pages at ironsilkweekly.com). Clone to `/home/claude/work`: most tests use that absolute path. |
| Public app (the subscriber app) | `desk/` — `index.html`, `app.js` (one ES module, ~441 KB; budget 460 KB in `pubapp1112_test.js`), `app.css`, `sw.js`, `manifest.webmanifest` (already has `shortcuts`), `gamecast.js`, `wire.js`, `voice.js`, `chal-lib.js` |
| Site mirror | `ironsilkstrategies/ironsilk-weekly-site`: after every app change copy the changed `desk/*` files there (new files too) and commit. Never delete the site's `desk/games/`. |
| Chat/accounts server | `chat/worker.mjs` (Cloudflare Worker `thedesk-chat`, Durable Objects `Room`, `Accounts`, `Inbox`, SQLite migrations v1–v3 in `chat/wrangler.toml`). Pushing `chat/**` to main auto-deploys via `.github/workflows/chat-deploy.yml`. URL: `https://thedesk-chat.ironsilkstrategies.workers.dev` |
| Public feed | Machine writes `public/picks.json` to the site repo: `desk-core.js` `deskPublishPage` (~L1792), `shared.js` `publishPicks` (~L4329), and the GitHub Actions autopilot `autopilot/worker.mjs` `sitePut` (~L909). The app reads `../public/picks.json`, falling back to raw GitHub. It is ~1.5–2.6 MB. |
| Feed builder | `desk-core.js` `publicFeedCore` (beta blocks: vip, characters, bloodlines, board, founder, props). After the beta the roster still goes out with today's calls sealed (`pubCharSealed`). |

**Versions (bump with every shipped change)**
- Machine: build stamp `20261201s`, `DESK_VER='3.5.50'`. Bump:
  `sed -i "s/OLDSTAMP/NEWSTAMP/g" *.html shared.js; sed -i "s/BUILD vOLD</BUILD vNEW</g" *.html; sed -i "s/DESK_VER='OLD'/DESK_VER='NEW'/" shared.js; bash build.sh`
  (`build.sh` minifies every page script into `min/` with terser; pages load `min/*.js`.)
- App: `desk/index.html` → `app.js?v=87`, `app.css?v=64`; `desk/sw.js` → `thedesk-shell-v90` and the `SHELL` list. Every new file the app loads goes in `SHELL` with a `?v=`.

**Tests** — Node 20+, `npm i jsdom fake-indexeddb playwright terser` (Chromium for Playwright). Each `*_test.js` / `*_test.mjs` runs alone with `node <file>` and prints `N pass / M fail` or `N/N passed`. Run them all (8 at a time) before every push:
`ls *_test.js *_test.mjs | xargs -P 8 -I{} sh -c 'timeout 420 node {} > /tmp/t_{}.log 2>&1 || echo FAIL {}'`.
Known flaky alone-reruns: `perf_test.js`, `sync1123_test.js`, `slow_test.js`, `home1123_test.js`, `sgp_match_test.js`.
Every feature below ships with its own test file (`<name>1128app_test.js` style) and screenshots you have looked at.

**Commits**: identity `Christopher Fleming <ironsilkstrategies@gmail.com>` (`git -c user.name=... -c user.email=...`), end messages with the attribution lines your session's system gives. Push to main after each change, then mirror `desk/` to the site repo. Decline any hook asking to rewrite authors.

**Never**
- Print, paste or commit tokens/keys. Cloudflare, Facebook, site and sync tokens live only in GitHub secrets / worker secrets. Don't ask Chris to paste any key in chat.
- Put the owner admin code in the public app or any public file.
- Write to the private data repo `thedesk-data` (read-only copy at most) or commit decoded copies of it.
- Expose a paid pick before its 30-minute unlock when the beta is off (`beta:false`). Widgets, notifications and share cards follow the same seal.
- Use player photos or team logos in any graphic (team colors are fine).
- Use "lock", "guaranteed", "risk-free", sportsbook links or bonus codes. Keep "21+ · 1-800-MY-RESET" on every page and share image.
- Flip the beta switch, turn on `FREE3` / Messenger auto-replies, or open the D$ store (lawyer first; Oklahoma SB 1589). D$ is play money, never cashed out.
- Mention Hobart or Oklahoma in TheDesk promo copy; keep TheDesk off IronSilk Weekly's civic channels.

**Run order** (Chris: the audit goes last)
1. Phase 1 — Foundations (fx runtime, tokens, settings)
2. Phase 2 — Sound & haptics
3. Phase 3 — Notifications (do the server early: Chris needs real-device time to test)
4. Phase 4 — The visual layer
5. Phase 5 — Customizable widgets
6. Phase 6 — Final triple-check audit
7. Ship, verify live, short report to Chris

---

## 1 · Noah's creative brief

**Concept: THE FELT IS ALIVE.** TheDesk already looks like a card room: green felt, gold foil, cream paper slips, sealed
cards. Tonight the room wakes up. The felt breathes when games are live. The foil sees you: it catches real light as you
tilt your phone. Seals crack and bleed light when a pick opens. A cash lands like a brass stamp and throws gold. Card room
meets mission control: old-world materials, future-world behavior. Same bold, pop-out energy as our SROs, moving.

**Pillars**
1. **Physical first.** Everything has weight, snap and sound: card stock, wax, brass, felt, glass. Springs, not linear tweens.
2. **Light is the magic.** Foil reacts to tilt and touch; seals leak light; wins glow. Color stays felt/foil/cream/ink; the
   iridescent "aurora" lives only inside foil and light, never in UI chrome.
3. **Live means alive.** A live game changes the room: breathing edges, split-flap scores, a pulse you can feel.
4. **Earned spectacle.** One hero moment per screen. Big effects only for big events: an unlock, a cash, a birth. Never noise.
5. **Every effect has a quiet twin.** Calm mode and `prefers-reduced-motion` get crossfades; sound is never required to
   understand anything.
6. **Built to last.** Tokens, not magic numbers. Every effect behind a flag with a kill switch. Graceful when a device can't.

**Noah's team**

| Who | Owns |
| --- | --- |
| **Noah** (Creative Director) | Concept, art direction, final visual sign-off on every screenshot set |
| **Evan Cross** (Data & Future Signals) | Motion for data: split-flap scores, live gauges, the Bloodlines constellation, stat reveals |
| **Malik Grant** (Social Dynamics) | The feel and the ethics of reward moments: celebrate without pressure, notification timing and caps, no dark patterns |
| **Jordan Vale** (Growth & Distribution) | Notifications, widgets, share cards, install flow, the stream overlay |
| **Miles Rowan** (Features & Culture) | Voice: microcopy, sound-cue names, notification copy, character cameo lines |
| **Diamanté Crossfield** (Youth Formation) | The Gen Z bar: haptics, shareability, "would I screenshot this?" |
| **Ashley Wu** (Editor-in-Chief) | Final copy and claims check (no lock/guaranteed language; 21+ line present) |

**Noah's review checklist (every moment, every phase)**: captured as a frame strip (0 / 25 / 50 / 100%) at phone size in
both Full and Calm mode; reads at a glance; one hero; nothing clipped or overlapping; 60 fps on a mid-tier phone trace;
sound beat lands on the motion beat; looks deliberate, not templated; would a rival app copy it?

---

## Phase 1 · Foundations

Lead: Noah · With: Evan Cross

- **Lazy fx runtime.** New ES modules loaded after first paint with dynamic `import()`, so `app.js` stays under its
  460 KB budget: `desk/fx/core.js` (flags, device tier, settings, scheduler), `desk/fx/motion.js` (spring solver on top of
  the Web Animations API, stagger, FLIP helper), `desk/fx/particles.js` (one pooled canvas 2D layer), `desk/fx/foil.js`
  (WebGL thin-film foil with context-loss handling; CSS conic-gradient + `mix-blend-mode` fallback), `desk/fx/sound.js`,
  `desk/fx/haptics.js`. Add each to the SW `SHELL`. Budget for all fx together: ≤ 60 KB gzipped.
- **Tokens** in one place (`desk/fx/tokens.js` + CSS custom properties in `app.css`): colors (existing felt/foil/cream/ink +
  foil spectrum stops), motion (durations, spring stiffness/damping presets `snap`, `settle`, `float`), sound cue names,
  haptic patterns, z-layers. No magic numbers in components.
- **Device tier**: `high` (WebGL2, ≥ 6 cores or `deviceMemory` ≥ 4, not save-data), `mid`, `low` → decides foil shader vs CSS,
  particle counts, tilt.
- **Settings** (Account page + a header quick toggle): Motion `Full | Calm`, Sound `On | Off` + volume, Haptics `On | Off`,
  Tilt `On | Off` (asks iOS `DeviceOrientationEvent.requestPermission()` only on tap). Stored in `localStorage` (`tdp.fx`),
  synced to the account when signed in. Kill switch: `?fx=0` and `tdp.fx.off=1`.
- **Tests**: modules load lazily (not in the first-paint network list), budgets enforced, Calm and reduced-motion disable
  tilt/particles/parallax, kill switch works, no errors with WebGL unavailable.

## Phase 2 · Sound & haptics — "next level futuristic"

Lead: Noah · With: Miles Rowan (names), Diamanté Crossfield (feel), Malik Grant (restraint)

- **Engine**: Web Audio, synthesized at runtime (no audio files): FM + additive voices, filtered noise for texture, a
  generated short convolution "room" so everything sounds like one space (felt room, brass, glass). Master bus with a soft
  limiter (peaks ≤ −3 dBFS), ducking, max 6 voices, stereo pan by the element's x position on screen.
- **iOS**: create/resume the `AudioContext` inside the first tap; set `navigator.audioSession.type = 'ambient'` where
  supported so the silent switch is respected. Nothing ever plays before a user gesture.
- **Cue sheet** (Miles names them; each ≤ 900 ms, signature motif: a rising perfect fifth in glass):
  - `tap` — opening a game / card: a soft felt knock + tiny glass tick (the one Chris asked for)
  - `select` — chips, filters, toggles: short brass click
  - `deal` — the Best 3 land: three staggered card swishes, panned left → center → right
  - `seal` — a pick unlocks: wax crack + rising shimmer that resolves on the fifth
  - `stamp` — a pick grades: low brass thud
  - `cash` — a win: two-note glass chime + coin shimmer; `cash-big` for parlays/LongShots: a rising arpeggio
  - `miss` — a loss: one muted tick. Never punitive, never sad-trombone.
  - `live` — a tracked game goes live: a single low pulse
  - `birth` — an heir is born: a soft choir-like pad swell
- **Haptics**: `navigator.vibrate` patterns where supported (Android): tap 8 ms, select 5 ms, seal [10,30,14], cash
  [12,40,18,40,26]. iOS Safari has no vibrate API: optional, feature-detected trick (a hidden `<input type="checkbox" switch>`
  toggled by a label click gives a system tick on iOS 18+). Off if it misbehaves; never required.
- **Defaults**: sound on, quiet (−18 dB), mute in the header that remembers; haptics on; all off in Calm unless chosen.
- **Tests**: render every cue in an `OfflineAudioContext` (not silent, length and peak within spec), no `AudioContext`
  before a gesture, mute persists across reloads, cues fire on the right actions (spy), pan follows element position.

## Phase 3 · Notifications — "even better if that's possible"

Lead: Jordan Vale · With: Malik Grant (timing/ethics), Miles Rowan (copy), Ashley Wu (claims)

**Data: a tiny pulse feed.** Wherever `public/picks.json` is written (3 places above), also write `public/pulse.json`
(schema `v:1`, ≤ 8 KB): `{v, ts, d, beta, lockedAt, picks:[{n, sp, game?, label?, start, unlockAt, hidden, hit, push}],
props:[…same], rec:{w,l,u}, founder:{hits}, heirs:{born:[{key,name,d}]}}`. `label`/`game` only when the pick is open (beta
on, unlocked, or graded). Add a machine test that a sealed pick never carries `label`/`game`/`price`.

**Server (chat worker).** New Durable Object `Push` (migration `v4`, `new_sqlite_classes = ["Push"]`) and a cron trigger
(`[triggers] crons = ["*/2 * * * *"]`, `scheduled()` handler):
- **VAPID keys generated and kept by the worker** (ECDSA P-256 via WebCrypto on first use, private JWK in the DO). No new
  secrets for Chris to add. `GET /push/key` returns the public key.
- `POST /push/sub` (subscription + topics + filters + timezone + quiet hours + optional account name), `POST /push/unsub`,
  `POST /push/test` (sends one to that subscription only), owner-only `POST /push/broadcast` (owner code checked
  server-side, copy runs through the banned-words check).
- **Web Push in pure WebCrypto**: RFC 8291 `aes128gcm` payload encryption (ECDH + HKDF + AES-GCM) and RFC 8292 VAPID JWT
  (ES256). Prune subscriptions on 404/410. TTL by event (results 6 h, unlocks 30 min). `Urgency` header high for unlocks.
- **Cron diff**: fetch `pulse.json` (raw GitHub with a `?t=` cache-buster, ETag aware), diff against the stored copy,
  emit events, fan out per subscription filters, store the new copy.
- **Events and copy** (Miles writes, Ashley checks):
  - card locked — beta: "Today's Best 3 are in"; after the beta: "Today's Best 3 are locked. No. 1 opens at 1:10 PM."
  - pick opens (after the beta) — "No. 2 is open: NHL, 7:00 PM"
  - pick graded — "✓ Under 40 cashed, +0.91u" / "✗ Rangers ML missed"
  - card final — "Friday's card: 2–1, +0.8u"
  - LongShot cashed — "🎯 A founder LongShot just cashed at +4000"
  - heir born — "A new character joined the desk: The Closer"
  - signed-in only (the worker already knows these): D$ bet settled, challenge checkpoint hit, **"It's your pick" in a
    draft**, league rank changed, a reply in the chat
- **Even better**: one notification per pick updated in place (same `tag`, `renotify` only on result) — live score at
  start/half/final for picks you track; action buttons ("Open card", "Track it"); collapse by tag; quiet hours (default
  11 PM–8 AM local) with one morning digest of what happened overnight; a daily cap (default 8); per-topic, per-sport,
  per-character and per-tier filters that match the widget config (Phase 5: one "My Desk" config drives both).
- **App badge**: `navigator.setAppBadge(n)` in the app and the SW (n = open picks matching My Desk, or unread), cleared on view.
- **Client**: an Alerts sheet (Account + a bell in the header): master switch, topics, sports, characters, tiers, quiet
  hours, "Send me a test". iOS Safari not installed → a 3-step animated "Share → Add to Home Screen → open TheDesk" card;
  only then ask permission, and only from a tap. A soft prompt after the 2nd visit, never on the first. SW: `push`
  (show with icon, monochrome badge, tag, data.url, actions), `notificationclick` (focus or open the deep link),
  `pushsubscriptionchange` (re-subscribe).
- **Tests**: RFC 8291 Appendix A test vector round-trip; VAPID JWT verifies with the public key; diff engine (lock, unlock,
  grade, final, founder, heir; no duplicates; sealed picks never reveal text after the beta); quiet hours + digest; daily
  cap; prune on 410; client flows with mocked `Notification`/`PushManager` (granted, denied, default, iOS not installed).
  Real delivery can't be tested from a sandbox: ship the test button and ask Chris to try it on his iPhone (installed) and
  his computer.

## Phase 4 · The visual layer — "the best visuals on the market"

Lead: Noah · With: Evan Cross (data motion), Diamanté Crossfield (Gen Z bar), Malik Grant (reward ethics)

Signature moments, in priority order. Each: hero spec, Calm twin, sound + haptic beat, frame strip for Noah.

1. **The Deal** (Today, on load): the Best 3 fly from a deck at the top with spring physics, land with a felt thud, then a
   foil sweep crosses all three. Calm: fade up. Beat: `deal`.
2. **Living Foil**: sealed cards, the VIP pass and the "Get it now" button get a thin-film holographic foil (WebGL fragment
   shader: iridescence by view angle + noise grain) driven by device tilt (permission on tap) or pointer position; specular
   highlight follows the light. Fallback: CSS conic-gradient sheen. Low tier: static foil.
3. **The Seal Break** (at unlock, or the first time you see an opened pick): the wax seal cracks along SVG paths, light bleeds
   through the cracks, the card flips in 3D to reveal the pick. ≤ 900 ms. Beat: `seal`.
4. **The Stamp** (graded): WIN stamp slams with overshoot and ink splatter; a cash throws a gold particle burst (pooled canvas,
   ≤ 60 particles, 900 ms); MISS gets a grey ink stamp, no burst. Beat: `stamp` → `cash` / `miss`.
5. **Live Pulse**: live slips breathe (edge glow on the felt), scores roll on split-flap digits, a momentum bar under the
   matchup; the Wire ticker gets the same flaps. Evan owns the data motion.
6. **Holo character cards** (Cast): each character as a holographic trading card: parallax layers (crest, generative sigil
   seeded by the character key, name plate), rarity foil by generation (Gen 2+ prismatic), flip to the back for its record and
   best lanes. Heirs get a "newborn" shimmer for 7 days. **Bloodlines as a constellation**: parents and heirs as stars, lines
   that light up on births.
7. **Transitions**: View Transitions API between tabs (shared title/icon morph); fallback crossfade.
8. **Ambient room**: a slow light sweep across the felt; dust motes in Full mode only; time-of-day lighting (morning gold →
   night neon accents on foil only).
9. **Share cards, SRO-grade**: canvas-rendered images of a graded card, a character's week, a LongShot cash, built to Noah's
   SRO standard (bold display type, foil, felt, big numbers), no player photos or logos, 21+ line on every image, Web Share
   with file where supported.
10. **Loading and empty states**: a deck-shuffle loader instead of the grey shimmer; empty states get a character cameo line
    (Miles writes).

**Craft rules**: transforms and opacity only; one hero per screen; springs from the tokens; no layout thrash; pause all loops
when the tab is hidden; 60 fps target on an iPhone 12-class device (verify with Playwright traces + CPU throttling); WebGL
only on `high` tier and never more than one GL context.

**Tests**: per moment — triggers on the right state change, Calm/reduced-motion twin used, no errors without WebGL, loops
stop when hidden, a frame strip saved for review; existing suites still pass; app.js stays under budget.

## Phase 5 · Customizable widgets — "exactly what the subscriber wants on the screen"

Lead: Jordan Vale · With: Noah (look), Evan Cross (data), Diamanté Crossfield

- **One config, "My Desk"**: sports, characters (reuse the existing ⭐ favorites by sport and bet type), tiers (Unanimous /
  Supreme / Strong), markets (ML / spread / total / props), what to show (Best 3 · my tracked tickets · one character's card ·
  next unlock countdown · record · LongShots · live scores), theme (Felt / Ink / Paper / Foil), size (S / M / L). Stored
  locally, synced to the account. The same config filters the widget, the Alerts (Phase 3) and the app badge.
- **Widget builder** (Account → "Make your widget"): live preview as you choose; outputs below.
- **Glance mode**: `desk/widget.html?cfg=…` — a full-screen, auto-refreshing widget view. "Add to Home Screen" from it gives a
  phone home-screen tile that opens straight to the subscriber's exact view.
- **Embeddable web widget**: an `<iframe>` snippet (and a tiny script loader) for any website, sandboxed
  (`sandbox="allow-scripts allow-popups"`), reads `pulse.json` only, honors seals after the beta.
- **Stream overlay**: the same widget with a transparent background and big type for OBS/streams (Chris's video reels):
  rotating Best 3, live scores, results stamps.
- **Windows 11 desktop widget**: manifest `widgets` member (Adaptive Card template + data URL) and SW `widgetinstall` /
  `widgetresume` / `widgetclick` handlers; feature-detected, harmless where unsupported.
- **Already there**: manifest `shortcuts` (Today's card, The sheet, Every result) — add My tickets, LongShots and Alerts.
- **Honest limits**: iPhone and Android do not allow web apps to place true home-screen widgets. The lock-screen notifications,
  the app badge and Glance mode are the web answer. **True native widgets come with the App Store / Google Play build**: a
  Capacitor wrapper of `desk/` plus a WidgetKit (iOS) and Glance (Android) widget reading `pulse.json` with the same My Desk
  config. Plan it as a separate project; don't start it here.
- **Tests**: config round-trip (URL ↔ object, validated), filters produce the right picks, sealed picks never leak into any
  widget output, iframe sandbox attributes present, overlay transparency, Windows widget template validates.

## Phase 6 · Final triple-check audit (last, after everything above)

Lead: Ashley Wu (sign-off) · With: everyone

1. **Sweep**: every tab (today, slate, props, longshots, challenges, leagues, cast, one character, chat, receipts, tix, me,
   live, join, gamecast, privacy + the new Alerts sheet, widget builder, Glance mode) × phone / small phone / desktop ×
   signed out / signed in: page errors, console errors, horizontal overflow, clipped text, dead buttons.
2. **Accessibility**: `axe-core` on every view: zero serious/critical; text contrast AA; keyboard order, visible focus,
   Escape closes sheets; every icon button labeled; motion respects `prefers-reduced-motion`.
3. **Links & routes**: every hash route resolves; external links https with `rel="noopener"`.
4. **PWA**: manifest valid (192/512/maskable icons, shortcuts), installable, SW update flow (new version picked up), offline
   Today shows the last card.
5. **Performance**: app.js budget, fx lazy, LCP < 2.5 s and INP < 200 ms on throttled mobile, no long tasks during the Deal,
   no timer/listener leaks over a 10-minute live session.
6. **Sound & motion**: nothing plays before a gesture; mute persists; Calm mode is calm.
7. **Notifications**: every permission state; iOS-not-installed path; unsubscribe; payload ≤ 4 KB; quiet hours.
8. **Widgets**: sandbox, seals, config validation.
9. **Post-beta re-check** with a `beta:false` feed (sealed picks, T-30 unlock, members gates, Get it now) — see
   `postbeta1127app_test.js`.
10. Fix everything found, then write `docs/AUDIT-<date>.md` (what was checked, what was fixed, what's left).

## Ship checklist

- [ ] All suites green; new test files added; screenshots reviewed (Noah's checklist)
- [ ] Versions bumped (machine stamp + DESK_VER; app `?v=`, SW shell version + SHELL list)
- [ ] Committed and pushed to `ironsilk-weekly`; `desk/` mirrored to `ironsilk-weekly-site`
- [ ] Worker deployed (watch the "Chat server" Action), `GET /push/key` answers
- [ ] Live check: ironsilkweekly.com/desk/ serves the new `app.js?v=`; machine pages show the new BUILD
- [ ] Message Chris: what shipped, how to test notifications on his phone and computer, what's left

## Context the next session should know

- The public app is in **open beta** (`beta:true`): everything is free and visible. Post-beta behavior is built and tested
  (v87) but the switch stays off until Chris decides (cutoff date, LongShots public or not, Quick Pick/drafts without the
  board).
- From **Nov 28** the Best 3 rank by "proven lanes" (`d4.b3lane`, v3.5.38; moved up from Dec 1 in v3.5.40 at Chris's call). Cards locked before that are untouched.
- The womb/storage incident of Nov 26 is fixed (v3.5.37): storage merges all the way down; pages without saved history leave
  the womb, calibration rows and power history alone.
- The December launch brief (audit, backtest, beta-exit plan, positioning) is a Claude Doc Chris has.

---

## v88 · What got built (Nov 27, night)

**Noah's field report (Firecrawl research, Nov 27).** Kept: felt, paper slips, brass and foil, the big display type. Adopted from 2026's platform and design shifts:
Interop 2026 (view transitions, dialogs/popovers, anchor positioning, scroll-driven animations, scroll snap all cross-browser), Apple's Liquid Glass
(glass for the control layer only: header, dock, sheets; never the content), Material 3 Expressive (springs, done here with CSS `linear()`),
Declarative Web Push (Safari 18.4+: the notification shows even when iOS has put the service worker away), Document Picture-in-Picture (an
always-on-top mini desk on Chrome/Edge desktop), the Windows 11 Widgets Board (Adaptive Cards from the manifest), and Scriptable for real iPhone
Home/Lock Screen widgets without an App Store app. Passed on: WebGPU/3D (battery, no gain), AI portraits for characters (new heirs are born
daily; generated constellations scale and show bloodlines), streak-pressure nags and near-miss theatrics (deceptive patterns in betting UX).

**The calm pass (Chris: "pop up filters pages… compartmentalize… don't lose any of the tech and options").**
- Dock: four rooms the member chooses + Rooms (every room, live badges, Jump search across rooms, today's teams and the characters). `rooms.js`, loaded on first tap.
- Filter sheets on the Slate, Props and Challenges: the very same controls and handlers, inside a sheet that rises from a Filters button with a count; every filter that's on rides under it as a pill you tap off; the Slate's note rides under the pills.
- Explainers (howTo) are a one-line card; the tips open in an ⓘ sheet. Long reads clamp to three lines; LongShot tickets past four legs fold to a strip of dots.
- Page turns: same-document view transitions, direction-aware (off under Reduce Motion, Calm, and in automated browsers unless `?vt=1`).
- Test: `calm1127app_test.js` (27) counts every filter in the sheets so nothing can go missing.

**Noah's layer (`desk/fx.js`, lazy; `?fx=0` never loads it).** Synthesized sound (ambient audio session: under music, silenced by the
silent switch), haptics (Android vibrate; iPhone's switch tick on real taps), foil + tilt (pointer on desktop, the phone's motion once allowed),
seal-break and stamp bursts (gold for a win, an honest stamp and a low note for a loss), live pulse, score bump, a constellation per character
(an heir's stars from both parents), and the bell's sheet: Alerts · Sound & feel · My Desk.

**Device alerts.** `chat/push-lib.mjs` (RFC 8291/8292 by hand; passes the RFC's own vector byte for byte), `chat/push-do.mjs` (the PushBox DO,
migration v4: subscribe, test, pulse in, events out, quiet hours in the member's zone, ten a day, eight per wake-up for the free plan's limits,
GET /pulse for widgets). The autopilot posts the pulse (`autopilot/pulse.mjs`, signed with an HMAC of CHAT_ADMIN_CODE) whenever the public
card changes; the service worker shows it, taps open its room, re-subscribes on its own, and keeps the Windows widget fresh.
Tests: `push1127_test.mjs` (20), `pushdo1127_test.mjs` (20).

**My Desk widgets.** `desk/widget.html` + `widget.js`: the preview, the pop-out mini desk (Document PiP), embed code, a see-through OBS
overlay, the iPhone Scriptable script (generated from My Desk), and the Windows 11 widget (`widget/today.json`).

### App v92 / css v70 / sw v95 (Nov 28): the ledger moves live

Chris, 2:14 PM, with two screenshots (the calendar already +0.65 for today, the ledger under it still 59–44, +1.09u): "attachment one should
reflect live updates like attachment 2… the bar is moving live… in the north direction when cmu won". `liveRec(F)` in `desk/app.js` is the
record with today's finals in it: the desk's grades are already in `record`, the page's own grades (from the final score, `liveGrade`) are added,
nothing is counted twice. The Receipts ledger (record, hit rate, units), its chart (today's card is the last point, with a live ring while
picks are still to play), Today's "On the record" line and Join's proof all read it. The scores loop repaints the ledger and the calendar in
place (`rcLive`, from `repaintLive`). Test: `rc1128app_test.js` (13).

### Machine 3.5.41 (Nov 29): kicker props, and football SGP headers read home-first

Ticket 1019992791 (22 legs, 4 NFL SGPs) saved only 16: the reader didn't know kicker props, and the import note counted the same 6 lines
twice ("6 player-prop lines not recognized — 6 lines unrecognized"). `FB_GEN` in `shared.js` now reads "Field goals (made)", "Field goal
attempts", "Kicking points", "PATs / Extra points made" and "Longest field goal" from ESPN's kicking row (labels FG "3/3", XP "1/1", PTS
"10", checked against a real Week 12 box). `fbpBox(id, sp, need)` takes the category a prop reads, so a kicker (or interception) leg never
reads the football engine's own box, which keeps passing/rushing/receiving only. The note counts an unread line once. Football SGP headers
list HOME v AWAY in both dialects (checked: Dolphins v Chiefs at Miami 9/27, Rams v Bills in LA 10/12, Iowa v Purdue at Kinnick 11/14, and
all four games on this ticket); a known slate still has the last word. Three old fixtures that assumed away-first were corrected to the real
games. Test: `kick1129_test.js` (16).

### App v93 / css v71 / sw v96 (Nov 29): Noah's insignia

Chris, on the Cast page's SIM / JUDGE / COACH pills: "those should be 4k dope designs that Noah curates". `desk/insignia.js` (v1, in the
shell, imported by app.js): every character's tag is a die-struck clay chip in its color (six edge inserts, a foil ring with milled teeth,
a deep inlay) with its own mark in foil: orbits (Simulator), gavel (Judge), the play (Coach), tally (Scorekeeper), crystal ball (Oracle),
compass (Covers), hourglass (Historian), crowd (Crowd), bolt (Commissioner), dog (Underdog Spotter), spyglass (Scout), gear (Grinder), lock
(Closer), columns (Banker), knight (Brain). Marks are matched on name, call sign and id, so a new heir still finds one; anyone undrawn gets a
monogram. An heir's chip is split in its parents' colors, like its crest. Cards wear it at 44 px, profiles at 76 px; the call sign stays real
text in foil. Test: `insignia1129app_test.js` (12).

### Machine 3.5.42 + app v94 / css v72 / sw v97 (Nov 29): live character records, the beta closes Dec 1, the Character of the Day

**Live records.** Chris, on the Grinder's profile: "Why isn't these records being updated live?" `liveCRec(c)` and `liveCPar(c, F)` in
`desk/app.js` add today's finals (graded on the phone from the final score, `liveGrade`) to a character's game record and its parlay
record, never counting a pick the desk already graded. The Cast cards, the lane leaderboard and the profile read them; the scores loop
repaints them. Test: `livecast1129app_test.js` (9).

**The beta closes on Dec 1.** Chris: "the app needs to close off beta on December 1st". The phone (`desk-core.js`: `PUB_BETA_END =
'2026-12-01'`) and the autopilot (`autopilot/worker.mjs`: `BETA_END`, `betaOn(F, now)`, desk day = Central time minus 5 hours) both stop
treating the page as open beta from the start of the Dec 1 card day (5 AM Central), even if the switch is still on. After that the public
page drops the beta-only pieces (the board, VIP, founder, props, bloodlines), and every character's picks are sealed like the Best 3
(`charSealed`, which mirrors the phone's `pubCharSealed`: a game pick opens 30 minutes before its start, a prop once graded). This also
closes a leak: before, a character's picks rode the public page unsealed after the beta. Test: `betaend1129_test.mjs` (11).

**The Character of the Day.** Chris: "create the character of the day to tail for the public page… its picks are free for subscribers who
sign up… pick a character that is hot and the top choice for the day by what kind of week it's having… valuing his confidence heavy as well
as his bankroll… but it should be the official picks". The rule (`desk/cotd-pick.js`, copied byte for byte to `autopilot/cotd-pick.mjs`;
the phone keeps the same rule in `desk-core.js`): a character with an official game pick today and a winning week (3+ graded official
picks this week, units above zero) scores 20 × (its confidence on today's picks − 0.5) + its week's units; the best score is the
Character of the Day, frozen once the card locks (`d4.cotd`). Every character now carries its `week` on the page. The card on Today
(`desk/cotd.js`): its insignia, its week, its confidence, its picks as locked rows "Free with an account"; signed in, the picks open (from
the page in the beta, otherwise from the chat worker's `/acct/cotd`, which the autopilot fills with a signed hand-over) and it can be
tracked as a ticket or copied. The Cast marks it. Tests: `cotd1129_test.mjs` (20), `cotd1129app_test.js` (14).

**Official picks have thinned since Nov 23.** Counts per day: about 16–65 from Nov 13–22, about 6–8 most days since (33 on Nov 24, 34 on
Nov 28), mostly from the heirs. The cause is the Nov 23 standard in `desk-womb.js` (`LEG_BASE_FROM = '2026-11-23'`): `wbLegCap` caps each
call's confidence at what its record backs, while `isOfficial` still asks for 70%+ (75% ML, 80% Sim, Dog 78% ML). Options are with Chris;
nothing is changed yet.

### App v95 / css v73 / sw v98 (Nov 29): Back a Character

Chris: "create a feature for paid subscriptions that let you give a character D$1000 and you get to watch his bankroll and how he spends it
per day so you can tail characters that way as well". Every character runs one standard book (`chat/bank-lib.mjs`, pure functions):
D$1,000 from its first day, staked on its official game picks only, a quarter of the Kelly stake on its own confidence (1% to 5% of the
day's open a bet, 15% a day in all; a big slate scales every stake down alike, so each official pick still gets one), set when the bet is first seen and never moved, graded at the final; a late grade carries every later
day forward. Bets are kept for the latest 14 days, day summaries for two years (about 50 KB a book). The autopilot hands each day's picks
over (`pulse.mjs` `bankOf`/`bankSend`, signed like the pulse; yesterday's book is re-sent for late grades). The chat worker:
`/acct/bank/put` (signed), `/acct/bank` (anyone signed in watches every book; today's picks are sealed to non-members until their games
start), `/acct/bank/back` (members only: D$1,000 from the wallet, joins today if none of that book's bets has started, else tomorrow; five
at once), `/acct/bank/pull` (pays the value back, not while a bet of today's is on the table). A member is `u.vip > now`: the owner marks
one from Admin ("★ Member for 31 days") until checkout is connected. The room (`desk/bank.js`, lazy; Rooms → Back a Character; a profile's
"Back it with D$1,000"): every book as a rail with its bankroll, return and its line in its color, today's bets as a ticket, your backing
with its value and Pull out. Play money: D$ never cash out. Tests: `bank1129_test.mjs` (36), `bank1129app_test.js` (17).

### App v97 / css v74 / sw v100 (Nov 30): Pick Card 2.0

Chris: "Build Pick Card 2.0" (item 3 of the Next Level Kit). `desk/card.js` (v1, in the shell, imported once by app.js) now draws the public
pick card: the pick is the biggest thing on it (sized to its length with container units, so "Trail Blazers +13.5" still fits a 320 px
phone); a confidence ring beside it, gold at or over the desk's 70% bar and slate under it, with a notch at 70; a consensus rail of the
characters' insignia chips, lit when with the pick and greyed when against, plus a with/against meter; one lead read on the card, and the
whole case and every character's say behind one "All N reads" tap; the grade stamp lands on the card by the ring; "Track it" uses the
existing tracker. Methods stay hidden: the card shows who agrees, never how. Every line of the read still goes through the Copy Guard.
The history-tuned note now shows only under the bar (it was printing on a 70.2% pick). Locked picks keep their plate and countdown.
Cards are about a third shorter (iPhone 14, Nov 29 feed: ~700 px to ~460-520 px). Test: `pickcard1130app_test.js` (27).

### App v98 / sw v101 + machine 3.5.45 (Nov 30): Studio Mode

Chris: "Build Studio Mode" (item 4 of the Next Level Kit). `desk/studio.js` (v1, in the shell, loaded by app.js only when opened) is a
reel studio framed 9:16: a teleprompter that scrolls a script written from the day's card (the pick said aloud, "Spurs moneyline, minus
one-ninety", how many characters are with it, the lead take and up to two lines of the read, the worry, the confidence and the 70% bar,
the grade once it's in, the beta line and the 21+ line), with cues; speed and text size controls (saved), tap or Space to pause, drag to
scrub, arrows to jump pick to pick, mirror for a teleprompter glass, safe-zone guides. A felt-and-foil lower third follows the pick at
the cue line. Record: felt, green screen or the front camera, lower third burned in at 1080x1920 (MediaRecorder, mp4 where the browser
makes it, else WebM), then Share/Download/Retake; the prompter and buttons never go in the video. Uses only the public feed: sealed picks
read as sealed, every line passes the Copy Guard (tidy) first. No "lock" in the copy ("posted before the games"). Opened by `?studio=1`
(the Command Deck's new 🎬 Studio button opens `desk/?studio=1`) or the owner's 🎬 Studio button on Today; the install guide stays shut
under ?studio=1. Test: `studio1130app_test.js`.

### App v99 / sw v102 (Nov 30): the Studio button shows for the owner

Chris: "I don't see it" (the 🎬 Studio button on Today). Today drew before `/acct/me` answered and nothing redrew it after, so the
owner's button only showed if something else repainted Today. Now `isOwner()` reads the account when it has answered and the saved
sign-in (`tdp.acct`, which now remembers `owner` once the account confirms it) before then, and `acctLoad` redraws Today when the
button's state is wrong. Test: `studiodoor1130app_test.js` (an account that answers late; fails on v98).

`studio.js` v2 (same day, Chris: the camera "says set them to allow and try again"): Camera tries the camera with the microphone, then the camera
alone (the take is silent and Studio says so), and the message names what the phone refused (blocked: reload after allowing it; no
camera; in use by another app). Tested in `studiodoor1130app_test.js`.

### App v100 / sw v103 / studio.js v3 (Nov 30): Studio is the owner's only; takes carry the voice

Chris: "I want the studio feature solely used by me the dev/founder/admin not the subscribers". `studioOpen()` does nothing unless
`isOwner()`; `?studio=1` waits for the account when there's a saved sign-in, opens for the owner and quietly drops the param for anyone
else (signed out: dropped at once). The Today button was already owner-only. Studio only reads the public feed, so the gate is about who
sees the tool, not about hiding data.

Chris: the take "saved and played back with no audio". `studio.js` v3: every take asks for the microphone on its own (felt and green
had no mic at all before), the recorder gets one fresh `MediaStream` of the canvas picture plus the mic, a MIC ON / MIC OFF pill shows
while recording (follows the track's mute/end), a refused mic says so and the sheet says the take has no sound, and the sheet's
playback is no longer `muted`. Tested in `studiodoor1130app_test.js` (real recording, decoded audio > 0).


### App v101 / sw v104 / studio.js v4 (Nov 30): the microphone opens on iPhone
- Chris's iPhone (home-screen app): "The microphone didn't open (InvalidStateError)". Cause: fx.js sets
  `navigator.audioSession.type = 'ambient'` on the first tap (so effects mix under music and obey the silent switch), and Safari
  rejects any getUserMedia that asks for audio while the session is ambient/playback/transient. The camera alone still opens.
- studio.js `sessionRec()` sets the session to `'auto'` before every camera or mic request and at record start; `sessionBack()` puts the
  effects' value back when Studio closes. If the mic still refuses beside a live silent camera, camera and mic are asked for together
  once and the new camera is swapped in. `micWhy('InvalidStateError')` now says to stop a call or screen recording.
- Don't set the audio session to ambient/playback anywhere Studio can be open. Test: studiodoor1130app_test.js (ios, split).

### Machine 3.5.46 + app v102 / sw v105 / cotd.js v2 / cotd-pick.js v2 (Nov 30): the Character of the Day on the books
- Chris said yes to "scoring the Character of the Day's bankroll side on each character's real D$ book". Each character's `week` in the
  feed gains `br`: its D$ book's return over the last 7 days, staked exactly like chat/bank-lib.mjs (quarter Kelly on its own confidence,
  1–5% a pick, 15% a day, fresh picks scaled alike, surest first). desk-core.js `pubBookWeek` mirrors bank-lib; the test proves they agree.
- The pick (desk/cotd-pick.js, byte for byte autopilot/cotd-pick.mjs, and the phone's `cotdScore`): 20 × (confidence − 0.5) + 0.5 × br
  when `br` is there, the old units otherwise; a book that's down this week can't be the Character of the Day. The card says "its D$ book
  +4.2%" instead of units. Chris needs to reload the machine to 3.5.46 for `br` to reach the feed.
- The gut-call cap (desk-womb.js `wbLegCap`, the Coach's, Historian's, Oracle's, Scorekeeper's and Underdog Spotter's gut numbers held
  to what their records back, never below their own read) ships parked: `WB_GUT_FROM = '2099-12-31'`. Tests: cotdbook1130_test.mjs,
  gutcap1130_test.mjs (`window.__GUT_FROM__` turns it on in a test).
- Tests that pinned a narrow shell/app/machine version range now check "at least" that version, so the next bump by either session
  doesn't break them (copyguard1130, pickcard1130app, studio1130app, swpush1127).

### Machine 3.5.47 (Nov 30): Snap Intake

Chris: "Build Snap Intake" (item 5 of the Next Level Kit). The screenshot hop, cut to one action; every path lands in the Command Deck's
drop zone (`desk-deck.js` `deckFile`), so it uses the same reader (`intakeFile`/`intakeText`) and files every sport on the spot.
New `desk-snap.js` on the 6 sport pages:
- **📋 Paste** in every sport page's header, after ☀ Deck: opens the deck and reads the clipboard in the same tap (iOS opens the
  clipboard only inside a tap). Copy the shots in Photos (Share → Copy), open TheDesk, tap 📋 Paste.
- **iPhone share inbox.** iOS can't make a home-screen web app a share target, so a Shortcut ("Send to TheDesk", on the share sheet)
  PUTs each shot through the Contents API to `snaps/yyyyMMdd-HHmmss-N.jpg` on a `snaps` branch of the private sync repo. Sync only ever
  moves `main`, so the branch is never replaced. When a sport page opens or comes back to the front (at most every 30 s, device-local
  lock `thedesk.snaplock` so two pages never double-file), it lists the inbox, files the shots in the deck and DELETEs each one it
  filed. Over 36 hours old: cleared, not filed. A shot that fails stays; after 3 tries (`thedesk.snaptries`) it waits for Check now.
  `syncRepoSafe` runs first (private repo, never the app/site repo). Off until he taps Turn on in the deck's 📥 row; `d4.snapinbox`
  syncs so every device checks the same inbox. The setup sheet lists the six Shortcut steps, Copy address, and Copy key (writes the
  sync token to his clipboard, never shows it). The Shortcut holds that key, so it must never be shared.
- **Android share target.** `brand/thedesk.webmanifest` `share_target` posts to `/snap/in`; new root `snap-sw.js` (scope `/snap/`
  only) keeps the files in IndexedDB `thedesk-snap` (not Cache Storage, which hardReload clears) and redirects to
  `TheDesk.html?snap=1`, which now carries `&deck=1&snap=1` to the sport page; `snapShared` files them.
`deckFile` now returns a per-job `out` (name, ok, err) and takes a `label` per job. Test: `snap1130_test.js` (48).
### App v103 / css v75 / sw v106 / bank.js v2 / vip.js v1 + chat worker (Nov 30): Whop checkout unlocks the account; the owner's numbers
- Chris ("Yes to all"): "Buying on Whop should unlock VIP and Back a Character in the app automatically, until renewal, with the purchase
  checked against Whop on our side." chat/whop-lib.mjs asks Whop's API (`GET https://api.whop.com/api/v1/memberships/{id}`, Bearer
  `WHOP_API_KEY`, scope `member:basic:read`; `{id}` is the buyer's license key or a `mem_` ID) and keeps only the membership ID, status,
  product, dates, cancel flag and the key's last four (never phone, email, name or Whop user).
- `POST /acct/vip/claim {token, key}`: one membership unlocks one account (`whop:<mem id>` → account; another account gets 409); 8 misses
  an hour per account (404 unknown key, 403 other product) and it waits; 402 for canceled/expired; 502 when Whop doesn't answer; 503 when
  `WHOP_API_KEY` isn't set. Access runs to Whop's `current_period_end` (or `expires_at`) plus a day; `completed` (one-time) for ten years;
  `past_due` a day at a time. `u.vip` stays the one date everything reads: max(`u.vipHand`, the desk's hand grant; Whop's date).
- `/acct/me` looks at Whop again inside the last three days of a period, at most hourly, and stops after canceled/expired. It returns
  `vip`, `whop {st, until, end, cancel, k4}` and `checkout` (whether the key is set). Admin: `vip` sets the hand grant (ending it leaves a
  paid Whop period), `user` shows `whop` and `vipHand`, `whopfree` frees a wrong claim, `stats` adds paid, free, whop, conv (free to paid
  %), backed, backers, cotd1 (Character of the Day readers today, from `cv:<UTC day>`), alerts/alertsSent (the Push object's stats) and
  per day `pd` (new paid) and `cv` (readers).
- The app: desk/vip.js (lazy). The account room shows a "Bought VIP on Whop?" box for a free account when checkout is connected, or how
  VIP runs for a member. Join (after the beta) has "Bought it already? Unlock it with your key"; Back a Character's members-only note has
  "I bought it on Whop". Admin → Overview gets "The business" (free to paid, readers, phones with alerts on, books backed, 14 days).
- To switch it on (Chris): add a "Software license key" experience to the TheDesk VIP product on Whop so buyers get a key; create a Whop
  API key with `member:basic:read`; add it as the GitHub secret `WHOP_API_KEY` (and the product's `prod_…` as `WHOP_PRODUCT_ID`); run the
  "Chat server" workflow once. Tests: whop1130_test.mjs (42, Whop mocked), whop1130app_test.js (21, real browser).

### Machine 3.5.48 + card.js v2 (Nov 30): Chris's 62
- Chris, Nov 30, 3:46 PM: "62". From the Dec 1 card the gut-call cap is on (`WB_GUT_FROM = '2026-12-01'`) and the official bar is 62% on
  the honest number (the confidence after the honest standard and the cap) for every market and sport, with no step-down
  (`CONF_62_FROM`, `conf62From()`; tests set `window.__F62_FROM__`). Under 70% a call still has to be priced −150 or longer and worth its
  price; from Dec 1 `confPays(x, c)` judges that on the caller's honest number (isOfficial, the Simulator's lane, an heir's wbOffOk).
  Nov 30 and earlier keep 70/65 and the floors before it, so records don't move.
- Settings: the dial starts at 0.62 and stamps each market's day (`F[m+'_d']`); a floor saved before Dec 1 no longer holds the bar up.
  The Command Deck's floor label reads 62. The 🌐 spread pick's note says "below the official bar". The public card's ring (desk/card.js
  v2) marks the 62% bar ("✓ Over 62%").
- Week one replayed as shipped (wk1/week1_62.cjs on the synced ledger): 71 official picks, 41–23, +5.17u, claimed 65.8%, hit 64.1%
  (under 70/65 + the cap: 31). Tests: floor62_1201_test.js (17), gutcap1130_test.mjs (on from Dec 1), floor7065_1130 still green.

### Machine 3.5.49 (Nov 30): ☀ Deck and 📋 Paste on the phone
Chris's screenshot of the CBB page showed neither button. On a phone `skinSetup` (shared.js) turns the header's tabs into the bottom
bar and keeps only `BN_PRIMARY` (games, today, banker, mine, tickets); any other button gets `bn-hide`, and the More sheet lists only
`tab(...)` buttons, so ☀ Deck (since 3.6's Command Deck) and 📋 Paste were hidden on every phone. `desk-snap.js` now puts a row under
Refresh everything (`#snapQuick`: ☀ Command Deck, 📋 Paste shots), shown only under `body.bnav`; wide screens keep the header buttons.
Test: `snap1130_test.js` (54).

### Machine 3.5.50 (Dec 1): 📡 Sweat Board
Chris: "Yeah start all 6" (item 9 of the Next Level Kit). One full-screen view of every open ticket while the games run. New file
`desk-sweat.js`, loaded on all six sport pages after `desk-forge.js`. Open it from 📡 Sweat in the header (after ☀ Deck and 📋 Paste),
from the phone row under Refresh everything (`#snapQuick`, between ☀ Command Deck and 📋 Paste shots), from the Command Deck's button
row, or with `?sweat=1` / `#sweat`. It reads what the machine already has: `LS.locked`, `mgRefresh` (ESPN, every 30 s while open),
`gradeLeg`, `liveLegProb`, `liveTicketChance`, `ticketMoney` and `hedgeInfo`. Nothing new is stored.
- Each open ticket (yours, still alive, a leg dated today or yesterday or live) gets a card: one lane per leg (WON / LOST / PUSH / LIVE with
  score, clock and live % to hit / PREGAME with start time), stake → pays, and a cash-chance dial that sweeps between repaints and shows
  its move from the pre-game number.
- Hedge check banners sit above the cards for any ticket with one leg left. Last leg live: red, loud, three tiles from `hedgeInfo`
  (lock profit, protect the stake, ride it with its expected value), and the phone buzzes once. Last leg not started: a compact row
  (tap for the bet sizes). Protect is dropped when covering the stake would lose money even if it hits. No stake → it asks for one.
  It informs only: no bet buttons or links, and every banner says TheDesk places nothing.
- Order: live hedge window, waiting hedge window, live tickets by chance, then by next start. Settled in the last day (including
  tickets the grader already archived) show under the open ones, stamped CASHED or BUSTED. Tracked system tickets are one tap away;
  open tickets 3–14 days old with no grade are counted, not shown.
- Screen wake lock while open; timers, wake lock and `?sweat=1` cleared on close.
Test: `sweat1201_test.js` (58).

### Machine 3.5.63 (Dec 6): the Observatory
Chris, Dec 6: "how will I know something doing its job if I can't see it and it's behind the scenes … like the genome, I'm supposed to
study it from somewhere instead of asking you if it's doing its job … same with what constitutes a retreat". Then: "Yes!". New file
`desk-obs.js`, loaded on all six sport pages after `desk-dock.js`. Open it from 🔭 Observatory on the Command Deck (after 📡 Sweat) or in
the header, from the dock's Rooms (Engines; pin it with Edit dock), from the Engine Room's last card, or with `?obs=1` / `#obs`.
- Seven lights, each 🟢 helping / 🟡 working, not helping yet / 🔴 needs a look / ⚪ too early, with the reason in words: 🧬 the genome
  (bloodlines, versions tried, the race to the crown with each bloodline's best heir against the three bars and its Generation Book
  verdict, the day it takes the chair if only days are missing), 🌙 the Shadow League (last replay, versions, best finds), 🧘 the
  Retreat (twin meter, trial day of 14 and the decision day, units saved against the +3u/−3u lines, its own words folded), 🎚 the
  Confidence Protocol (recipe split, Brier against the shared one), 📏 the 62% bar (the floor's picks: founders on the honest number,
  heirs on their own chance; claimed against hit, the 62–70 band, and every door onto the official card with its own record), ✂ the gut
  cap (official without the cap, not with it), and 📋 Results coming in, the foundation (ten days of calls against their finals).
- Every card: what it is in two lines, its numbers, Today (real picks it touched), the rules it plays by (folded), and a 14-day pulse
  from `d4.obslog`, its only write (60 days; once a day in idle time, or when opened). The bar and the cap measure every call since
  Dec 1 in idle slices of 250; the uncapped read flips `__GUT_FROM__` for one synchronous slice and puts it back.
- First read on the phone's synced data: Dec 3 never got its finals (766 of 789 calls); the born heirs carry 97 of the 110 official picks
  since Dec 1, claiming 66% and hitting 56% on the 64 graded (36–28, −7.7u); the cap's 25 graded held-back calls went 11–14 (−4.5u);
  the Banker's moneyline heir takes the chair Dec 10 if it holds.
- Correction to 3.5.48 above: `wbOffOk` still calls `confPays(x)` without the heir's number, so an heir's price check reads its raw
  `confOf`. Flagged to Chris with the numbers (DUET-FIXES, Dec 6); unchanged.
- `buildchk1207_test.js` now bumps the current stamp instead of assuming `20261207a`. Test: `obs1207_test.js` (73).

### Machine 3.5.64 (Dec 7): the Film Room and the line check
Chris, Dec 7, 12:54 AM: "It should've been able to research the data history and records and scores etc to create their best versions
of themselves in a very in depth generative critical think way…". Then: "Build it" and, for the line check, "Test it quietly first".
New file `desk-film.js`, after `desk-retreat.js` on the six sport pages; state `d4.film`; runs once a day the Desk is open (170 s after
load, then every 45 minutes, after the Retreat's pass), in idle slices (about a second on the full ledger).
- The study, per character: every lane (sport, bet type, favorite/dog, over/under, home/road), moneyline price bands, confidence bands,
  how far the Sim sat from the market, and every situation tagged at lock time (rest, back-to-backs, 3-in-4s, goalies, quarterbacks,
  talent, mismatches, head-to-head, key numbers, altitude, weather), alone and in pairs; its score calls against the finals (how far off
  its totals and home ratings run, and the picks that only clear the line because of that bias); the closing line; its calibration.
- Critical, not credulous: each idea is found on its own older 70% of calls and must hold on the newest 30%; proven = past a
  Benjamini–Hochberg bar at 10% across everything it tried; strong lead = p < 0.01 and 10%+ either way; 30+ calls; a leak has to keep
  losing 3+ points on the new calls. Ideas that flip are written down as noise. The team film studies the cast's unique picks; a cast-wide
  leak only becomes a character's fix if its own calls lost on both sides too.
- Its best version: fixes stacked strongest first, each kept only if it adds 10+ losing calls no stronger fix already sits out; never a
  Sniper or Steady lane, never more than half its calls, never 3+ points more twinning. Then the Retreat's own lines for the trial.
- Where it shows: the Observatory (🎞 the Film Room: every character's numbers, its best version and the evidence, its film session in
  its own words; 📉 the Line Check), each character's page in the Bloodlines (DNA tab), and a `film` block in the public feed.
- First run on the Dec 7 sync: 15,794 calls, 636 ideas tested, 4 held, 4 caught as noise; the Simulator and the Judge sit out NCAAB
  overs (their totals run 2+ points high), the Scorekeeper sits out NCAAB totals under 50%; first verdicts Dec 21. Tests:
  `film1207_test.js` (48), `obs1207_test.js` (74).

### Machine 3.5.67 (Dec 7): the Memory
Chris, Dec 7, 9:07 PM: "treat them as individuals who lose and win and remember!!! And how they lose and how stupid they look when they
have a bad read… think of how high school stigma happens… deal with the consequences if it doesn't learn from its mistakes". 9:16 PM:
"Do a deeper dive but its already a great idea just capitalize in the best ways you can figure out how that make sense that can breed
success". New file `desk-mem.js`, after `desk-film.js` on the six sport pages; state `d4.mem`.
- Memory: every graded call with its final and how the read looked (called it, won, won ugly, bad beat, lost, bad read, embarrassing),
  measured in that sport's own spread of finals.
- Its number: its own read + 0.45 × its record on the team a side backs (shrunk until 30 calls, never ±8+), then the standard. Lanes stay
  out (already set by the Coach and the weather); totals by team ride in the shadows. On trial from its first run; it takes over after
  14 days and 3,000 graded calls only if it's ahead beyond luck, sport by sport while each sport is ahead.
- The standing: on notice / benched / back, by how much higher it reads a lane than the lane hits. Public always; off the card only
  while benching pays (benched lanes 5+ points worse than the rest over 14 days), never a Sniper lane.
- The hallway: habits against the cast, what it owns and can't read, its worst read and bad nights, an heir coming for its seat, in its
  own words. Shows in the Observatory (🧠), on each character's page, and as a `mem` block in the public feed.
- First run on the Dec 7 sync: 15 characters, 18,770 graded calls; 29 lanes benched (the Coach 10), 12 on notice, no bite (benched
  lanes −4.8% a call, the rest −4.8%); the NHL, the NBA, college hoops and college football on, the NFL off. Replayed live over Nov 24–
  Dec 7 it changes 1 official pick. Test: `mem1207_test.js` (67).

### Machine 3.5.68 (Dec 8): the Lab
Chris, Dec 8, 4:16 PM: "a generative system that can take our complete history and data and see an ideology that has worked over 2+
months that our app hasn't grasped due to lack of inquiring…. This is where we take things to the stratosphere!!" New file
`desk-lab.js`, after `desk-mem.js` on the six sport pages; state `d4.lab`, `d4.labarc`, `d4.labdict`.
- The archive: every game the market priced, one compact row a day (open and close on all six sides, the final, the cast on each
  side, the Simulator's picks, the Judge's projection, the cast's situation tags). Kept 120 days, where the market's own store kept 40.
- The questions: generated per lane (sport × bet), five families (market structure, line moves, the cast, the models, situations),
  alone and crossed with a side or a role. 2,645 on the first run, over 13,830 graded bets since Oct 29.
- Luck's bar per family, from 200 simulated markets that are exactly right. Candidates every Monday; each one's record on games
  after it was named decides it: proven, busted or retired. The process's own forward record sits beside them.
- Shadow only: today's plays of ideologies on trial show in the Observatory (🔬, a wide lamp), never on the card.
- First run on the Dec 8 sync: nothing over its family's bar; 15 ideologies on trial, led by NHL road favorites on the moneyline
  (65–25, up 6 of 7 weeks) and the Scout's college football totals (80–39). Test: `lab1208_test.js` (38).

### Machine 3.5.69 (Dec 11): the Lab keeps its schedule
- On the phone the Lab ran Dec 8, 10 and 11 (14,510 bets on file since Oct 30, 42 days archived, every final in). But 3.5.68 kept the
  day the questions were last asked only on days they ran, so Thursday's state lost it and the phone asked again on Friday Dec 11:
  4 more ideologies on trial (19). `labStep` now carries `lastRun` (falling back to the last entry in `runs`), and `labDue` holds the
  schedule: Mondays, a week without, or when told. The Friday names stay: same rules, forward from the day they were named.
- First forward days (Dec 8–10): the process 21–25, −5.57u (46 bets); NHL road favorites 4–3, −0.48u (checked by hand against the
  archive). Test: `lab1208_test.js` (43).

### Machine 3.5.70 (Dec 11): the Lab's door, its voice, your picks
Chris, Dec 11, 6:31 PM, on the three calls in the audit: "1. Auto but let me know if a change.. 2. Yes 3. Yes" (and "yes replay").
- The voice: `CHARS.Lab` ("The Lab", 🔬 LAB), registered by desk-lab.js the way heirs are (last in `CHAR_ORDER`, so no one's place moves; in
  `META_VOICES` so it never votes, never courts, never feeds the Banker), and in the new `SHOWN_META` (shared.js) so `shownV` shows it
  and its calls ride the board, the public board and its record. Public bio "The Proof"; its own phrasing in desk/voice.js (app v126).
- Its calls: `characterCalls` is wrapped; on today's games only, the door's picks become Lab calls at the board's own line and price,
  carrying `labx` (the ideology, its forward record) and `why`. No final score (scoreCallsFor skips it), so no halves; no props.
- The door: `labDoorFill` takes today's bets of proven ideologies (a dated status history, `c.hist`, and `labStOn(c,d)`), strongest
  forward z first, LAB_DOOR_MAX = 3 a day, opposite sides of one market cancel, a pick once through stays for the day. `isOfficial` is
  wrapped: a Lab call is official when its ideology was proven on the call's date (priced, in season, not heavy, not knob-off, not
  quarantined). Its number (`confStamp` wrapped; `coachConf` wrapped last, on DOMContentLoaded): the price's chance plus half the
  proven edge, no Coach scaling, no memory, no womb standard. `pickConfIdx` counts shown meta voices, so Best 3 can see it.
- Told: status changes are events (`L.events`); a door change (proven, or proof lost) is a toast, a "Lab door" heal-log line and a
  journal entry, once (`d4.labseen`). Today's list and the door are read again every hour (`labRefresh`), not once a day.
- Your picks: `labMineIdx` parses every game-line leg in `d4.settled` (src mine, kept for good since Nov 3) and open tickets; atoms
  "you played it", "on 2+ tickets", family `yours` with its own luck bar. On the Dec 11 store: 1,226 bets, 22 questions, bar t 2.35,
  best college hoops spreads you played as the dog 74–48 (+15.7%, t 1.86); three named on trial in that preview run (the phone's
  first run with this family is Monday, Dec 14).
- The replay (Chris: "yes replay"): Dec 1–10, distinct picks, no heavy moneylines: the cast's number at 62% 101 picks, 53–48, −16.9u
  (said 66%, market 60%, hit 52.5%; heirs 90 of them, 45–45, −19.4u); the market's no-vig number at 62% 179 picks, 126–53, −2.9u
  (said 69%, hit 70.4%); with the −150 rule 75 picks, −0.8u. The floor is unchanged pending Chris's call.
- Tests: `lab1211_test.js` (33); lab1208 (43, the card test now checks the door); mem1207's layer test accepts the Lab's outer wrap.

### Machine 3.5.71 (Dec 11): the 62% floor reads the market's number
Chris, Dec 11, 9:22 PM: "What do you think is best" → the market's no-vig number at 62%, without the −150 rule → 9:24 PM: "Go!"
- From Dec 12 (`CONF_MKT_FROM`, desk-core.js) a founder's call through the bar, and a born heir's (`wbOffOk`), is official when the
  market's no-vig chance for its side (`confMktOf`) is ≥ the floor (62%): no −150 rule, no EV check (no honest number pays the vig; an
  edge comes through the Lab's door). `!kof`, priced, in season still apply; the heavy lane (−500 or shorter, `confMktOn` excludes it)
  and every own door (Sim 80%, Brain, gut voices, Dog, Lab, counter-punch) keep their rules. Dec 1–11 is judged as posted.
- The chance: `x.mq`, stamped on every call by `voicesLog0` from `marketFair` (sharp fair, else the book's two sides de-vigged) and kept
  current until the start; else the day's closes; else the line watcher (`d4.clv`); none → not official.
- The card's number: `pubConf` shows the market's chance for a pick the floor put on (guarded `isOfficial`, `confFloorPath`); everything
  else keeps `pubConfRaw` (the old pubConf). The ghosts rank by `pubConfRaw`, so they're unchanged. Best 3 still reads raw `cf` via
  `pickConfIdx` (its pool is now the market floor's picks).
- The Observatory: `obsPath` names bar vs counter-punch by the market's number, `obsClaim` is the market's number for bar and heir picks,
  the bar lamp judges the picks since Dec 12 (`M.mkt`, `M.mktb62`), the card says so, and the journal marks the day.
- Replay that decided it (Dec 1–10, distinct picks, no heavy moneylines): cast's number 101 picks, 53–48, −16.9u (said 66%, market 60%,
  hit 52.5%); market's number 179 picks, 126–53, −2.9u (said 69%, hit 70.4%; median −240, ~18 a day). Test: `floor1211_test.js` (20).


### Machine 3.5.112 / app v147 (Dec 24): the forensic audit, the tracker runner
Chris, Dec 24, 10:53 PM: "another forensic audit of the complete machine… I want everything from missing stats and key points and the
shadow shit to become operational going forward and working surgically correctly on both the machine and the public app… anything that
you feel can improve some feature or functionality make it happen without second guessing".
- The finding that mattered most: the shadow trackers waited 150–240 s after load for their first look and a phone visit rarely lasts
  that long. On Dec 24 the Retreat (150 s), Film Room (170 s), Checkpoints (170 s) and Sniper tally (190 s) ran; Memory, the History read
  (never once), the Market check, the Power tier, the Context check (so Dec 24's prop rows were never captured), Strategy research, the
  Lab and the Observatory's daily log all missed the day.
- The tracker runner (desk-obs.js `deskRunTrackers`, `RUN_LIST`): a pass 30 s into a visit and again when the app comes back to the front
  (at most every 10 min); one tracker at a time, light ones first (Sniper tally, Market check, Power tier, History read, Context check,
  Strategy, Checkpoints, Retreat, Film Room, Memory, Lab, Observatory log); waits for the grading sweep (`SWEEP_BUSY`) and never runs
  during the master evaluation or on bg=1 pages; stops handing out turns when the app goes to the background. Each tick keeps its own
  guards (nothing is forced) and its own timer stays as the backstop. `d4.runner` keeps the pass (`ran`, `last`, `days` for the pulse);
  the heal log names who looked. Wires only in a real browser (never jsdom unless `__RUNNER_TEST__`, never with `__NO_BACKFILL__` or
  `__NO_RUNNER__`). The Observatory has a 🏃 The trackers card (each tracker's last look, a pulse, the rules, a by-hand button).
  Replayed on the Dec 24 store at Dec 25 10 AM: all 12 took their look in one pass.
- The Retreat: a trial that neither cleared +3u nor fell through −3u ran forever ("day 18 of 14": the Commissioner since Dec 6 at −1.7u,
  the Oracle at +2.9u, the Underdog Spotter on 8 skipped calls) and blocked every other trial. Past day 14 a trial that's behind or level
  ends with the old self kept (`keep` chapter, on the tried list); one ahead but short gets until day 28 (`RT_TRIAL_MAX`). Same for the
  confidence recipe (`cpkeep`). Day counters read "day N of 28" once extended. On the Dec 24 store the Commissioner's trial closes and it
  starts the next one.
- The Power tier: the NFL board lists the whole week, so `ptrSnap` filed every game under the day it was seen ("2026-12-23|nfl|JAX@DAL")
  and the grader (final on that day or the next) never found it; it dropped out after 4 days. Games are filed under their own day
  (`o.day` = `tdDay`), an ungraded NFL copy under an earlier day moves over, and a final dated a day early still grades.
- The Start-time tally: calls carry no start, so the Clock read it only from the matchup's final (403 graded calls had none: college
  hoops finals never stored, rematches overwriting a final). `gtCtx` now carries `startOf: gtBoardStart` (the live board) and `gtClock`
  caches the slot for calls still waiting on their game.
- Context check note (not changed): it grades only rows that reach the prop ledger, which keeps 150 calls a sport a day, so most rows past
  those never grade (Dec 23: 710 rows, 127 graded after the replay). The record is a fair sample of the ledger's props, not all of them.
- Public app v147 (css v91, card.js v9, shell v150): the sheet's empty state says "Every game today has started" with See every game and
  the next day's sheet (it said "No games match these filters" beside "Showing everything"); a game past its start by 10 min reads
  "Started 6:00 PM" when no live score is in hand; the three numbers carry titles and one plain line explaining History; five contrast
  fixes (the three numbers on the cream card, the receipt's fine print and Proof Vault link, the League Pass sport buttons, a line button
  on paper, the Womb's EXPECTING tag).
- For Chris to decide (not changed): since Dec 12 the official floor picks went 73–16, +10.8u (distinct picks, 82% vs the market's 72%),
  but the Best 3 card caps prices at −200 (`b3lo`), so those picks (median −265) almost never reach it; the card's fills went about +0.4u
  over the same days.
- Tests: `runner1224_test.js` (47); obs1207 counts 13 cards. ptier1222's optional replay of the synced history fails with or without
  this change (the history grew since Dec 22).

### Machine 3.5.132 / app v162 (Dec 27): the four spots, no filler, characters held to their record

Chris, 3:35 AM: "I want you to run it not as a test I want it live and yes turn off filler". 3:37 AM: "adjust any characters ideology and
confidence accordingly to the new system".

- **Why.** 1,000 Best 3 recipes on Oct 30 to Dec 26 all landed inside luck. Four spots held up over years this app never saw, at real
  prices: windy NFL unders 500–384 since 2006 (closing totals, +7.9% a play), NFL division road dogs 436–339 (closing spreads, +7.3%),
  rested NHL favorites 830–493 (closing prices 2011–22, +5.3%), NBA/college totals two forecasts have off the opener 967–699 (opening
  number 2007–22, +10.8%; 53.8% by the close).
- **`desk-seat.js`** (after desk-own.js on the six pages). Pure part: `SEATS`, `seatSpots` (the rules), `seatRatings`/`seatForecast` (the
  second hoops forecast), `seatPick`, `seatFitHold`/`seatHeld`, `seatStep` (the record), `seatBenched`. On the phone: `seatOn(d)`,
  `seatRead`, `seatCalls` (the owner's call, from characterCalls), `seatMark`/`seatGate` (off the official card), `seatHold`, `seatSnap`
  (each board's spots, saved on today's card: `T.by[sp].seats/seatNear/seatTrial/seatg`; a page that hasn't loaded a game keeps the last
  read), `seatPool` (best3Pool), `seatNearList`, `seatPub` (the feed), `seatLogHtml` (Engine Room), `seatTick` (runner). Stores: `d4.seats`
  (every spot the board shows, graded; the locked card is the truth), `d4.seatoff` (switches by day), `d4.feedcache.seatres` (hoops finals
  the phone never loaded). Test hooks `__SEAT_FROM__`, `__SEAT_OFF__`.
- **Replay through this code, Oct 30 to Dec 26 (58 days).** Card run the night before at opening numbers: 60–46, +6.4u, no pick on 14 days.
  Run in the morning at the desk's own numbers (no hoops): 17–11, +2.2u, no pick on 41 days. The published Best 3 over the same days:
  64–49, −1.8u. Small samples; the long records are the reason, not these.
- **Hoops only count early.** 93% of the move toward our side was gone by the time the desk logged its morning number (53–39 at the opener,
  47–45 at the desk's number). The spot needs 14+ hours to the tip and the number within a point of the open. Once such a pick is on the
  card, a re-run keeps it at the number it was taken at (`d4.b3keep.early`), and the public card says the number may have moved.
- **The characters.** Nov 26 to Dec 26, calls at 62%+ on their own number: spreads hit 38% (183), close-game moneylines 42% (306), totals 54%
  (370), clear favorites 77% (2,399, said 73%). Hence the hold. Three a day each: 523–246, +4.9u as they were (said 72%, hit 68%);
  470–172, +14.0u held and gated (said 71%, hit 73%); each bet once 237–147, −18.7u against 161–66, +1.1u. About even by the closing line.
  Ideologies: the Commissioner's hockey number feels tired legs (0.27 goals, 13,460 games), the Spotter's home-dog bonus is gone (home dogs
  cover less than road dogs in every sport), the Coach's NFL wind starts at 12 mph. Panels, bios and the Observatory's doors say so.
- **Public app v162** (css v96, card.js v13, door.js v4, studio.js v8, shell v165): the ring on a spot pick reads "Hit rate · In this spot"
  with no 62% notch, the reason and the spot's record sit under the pick, share images say SPOT, and the Proof Vault's fine print has the
  date of the change.
- Tests: `seat1227_test.js` (96). `runner1224_test.js` counts 15 trackers.

### Machine 3.5.138 / app v164 (Dec 29): a basketball total with no opening line

Chris, Dec 29, 2:41 PM: "I don't know why I have to have the opening line for these picks to be eligible but I want to modify it in some way
that it's not taken off just because we don't have the opening lines".

- **What it was.** The hoops spot read the opening total off the hourly feed only. No opener there, no spot, and no word about the game
  anywhere. The hole is the evening before: at 2:19 PM Dec 29 the feed had no opener for any of the 57 games on Dec 30.
- **What a total can be measured against instead** (both forecasts 15+ points of chance off it, graded at that number, -110, 52.4% breaks
  even): the opener 988–725, 57.7%, 2007–22 (this rebuild's count; the card quotes the original 967–699); the number on the board now
  1,004–932, 51.9% at the close, 53–66 this season at the desk's number: out. The first number any of his books showed: 74 of them 14+
  hours out this season had done 38% of the open-to-close move, so the old games were aged by 38%: 750–646, 53.7%, +36u, about one standard
  error over the price. An estimate, inside luck, and the page says "estimate" everywhere it says a number.
- **The spot's stand-in, `SEATS.first`** (kin `open`): same 15+, same 14+ hours, same one-point rule, against the first number out. p 0.54,
  ev 1.5 (ranks last), its own record and bench, its own switch; it sits when the opener's spot is off or benched. An opener, once on file,
  decides. `seatFirst` finds ESPN's own opener on the phone (`op` on its total rows) or the earliest number seen (`l0`/`t0`, kept by
  `bbFirst` when a newer number replaces a row, and `d4.clv`'s first look).
- **The audit** gets one line a sport on games with no opener (`seatNo` on today's card, `evalNoOpener`): how many went by the first number,
  how many have no forecast (a team under 3 games), how many have no number up anywhere.
- **The 14-hour cutoff is as it was.** Openers on file but taken late, number still within a point: 404–360 (52.9%, break-even) on the old
  games, 34–35 this season at the desk's number.
- **On his data.** Dec 29, 2:40 PM: same card, same near misses, old code and new. Dec 28, 9:05 PM with no openers on file: old code
  nothing, new code Under 153.5 PAC@USU. Dec 22 to 28: no pick added.
- Public app v164 (card.js v15, kit.js v5, studio.js v9, shell v167): the ring reads "Estimate" when the feed's spot carries `est`. Numbers
  follow the gamecast fix that went live the same afternoon (v163 / shell v166).
- Test: `firstnum1229_test.js` (37).

### Machine 3.5.139 / app v165 (Dec 29): a character's record is what it posted

Chris, Dec 29, 9:35 PM: "Fix the character pages" (old losses could drop off: the Oracle showed 6–1 there and 11–8 in the status report).

- **What it was.** Every screen re-judged every past call by today's rule on each draw (`isOfficial` on the whole ledger), the ledger is trimmed
  (back to Nov 25; college hoops to Dec 19) and has a 60-day window, and the saved three-a-day seats were rewritten by the same re-judging. So a
  rule change moved the past: on Dec 9 the Grinder went from 55–26 to 28–23 within a minute.
- **The rule now.** A pick counts if it was on its character's list (its own or a co-sign, sealed or open) at the last page update before its
  game started, at the price shown then, graded from the final score. Nothing is added, dropped or moved after that.
- **`desk-post.js`** keeps the log (`d4.offlog`): each time the page goes out it stamps the lists, and a game's start closes its row. Two devices
  merge row by row. `postRec(v)`, `postOf(v)`, `postPool(sp)`, `postWas(x)`. **`desk-postseed.js`** is the rebuilt past: 1,121 picks, Nov 13 to
  Dec 28, read off every saved copy of the page and graded from the finals. Nov 19 has no saved copy; Nov 18's last one is 9:43 AM; before Nov 13
  the characters' picks were not on the page.
- **Who reads it.** The public page (record, recent results, the week shown on Character of the Day), the Records hub, the Ideology cards and
  "Why it loses", the Telegram record and leaderboard, the North Star, the nursery and evolution counters, the ⭐ on last 5 and after a game.
- **Who doesn't, on purpose.** What chooses still uses the old measure, so no pick, number or ticket moves: ticket legs (`deskLaneRec`), strength
  plays, the Banker's weights, the League and its captains, Draft Night's order, Character of the Day, births and evolutions, challenge odds, and
  the video lead (it reads `form`, the old measure, now sent beside `record`).
- **A started pick stays on the page.** From `POST_GUARD_FROM` on, a pick whose game has started can't leave today's list or be swapped, and one
  first shown after its start is not listed. **Set that date to the day after this goes live, and rebuild the seed up to that day.**
- **Public app v165** (`desk/record.js`, loaded by `sig.js` v5; shell v168): "Every official pick" on each character's page: the record and units,
  the running line (touch it for a day), a filter per league, and every pick by day. It reads `public/records.json` (written by the phone after a
  publish, started games only) and, until there is one, `desk/records-seed.json`. Tonight's finals count on top and in the list together.
- **The numbers.** All 15: 704–416–1, −75.8u since Nov 13; 279–76–1, +23.4u since Dec 13. The old screens read 428–165, +28.8u.
- **Two records and the best lanes up top** (Chris, Dec 30, 9:43 AM: "I want it to display the record but the official picks and the parlay
  records and I want it to show record with unit count … and I want it to display what their best lanes are with the most gains in units"). A
  character's page (app.js, css v97) opens on Official picks and Parlays, each with its units, then **Best lanes** (`desk/record.js`): its
  official picks by league and bet, most units first, only the ones that are ahead; a tap filters the list below, "Show all" has the losing ones.
  The family story, bio and origin moved under them. The old "Best at" (every call, official or not) only shows if the records can't load.
  Each card in the cast has both records with units and its best lane.
- **Parlays had the same leak.** `pubParRec` reads the saved tickets, which are trimmed to 60 days. Every settled ticket since Nov 13 is now in
  the seed (`par`: 447 counted) or `d4.offpar`, written once. `postPar(v)`, `postParSum(v)`, `postLanes(v)`; the ticket rooms (`cparRecord`,
  `cpxRecord`) and the Records tile count the same tickets. All 15: 171–276, −62.1u. 50 prop tickets from Nov 13 to 25 are left out: the page had
  written their unders as overs (32–18, +2.7u). Tickets from Dec 1 on were for members, so those come from the locked saved copy.
- Tests: `posted1230_test.js`, `record1230app_test.mjs`.
