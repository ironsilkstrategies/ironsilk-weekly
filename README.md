# ironsilk-weekly
Live Test
 

## TheDesk: the switches

Every feature of the public app that can be turned off has a switch: the day's picks, the plans, the founder's tickets, the lines, the logos, the
other sites' picks, and a character's prediction before its game. `switches.json` says what's on. To change one: **Actions → TheDesk switches →
Run workflow** (owner only; a test run changes nothing), or `node switch.mjs on picks` here. `desk/gates.js` lists what each one covers.
The app as it was at each step is kept on branches of its own: `saved/full-2026-12-30`, `saved/slim-2026-12-31` and `saved/v166-2026-12-31`.
