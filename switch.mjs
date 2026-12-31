/* TheDesk · the switches. One command turns a feature of the public app on or off everywhere it lives, so the page, the widget, the phone's
   offline copy, the chat server and the robots always agree:
       node switch.mjs on picks        one feature on            node switch.mjs off all      every feature off
       node switch.mjs on all          the six that make up the full app (not "early", which is its own press)
       node switch.mjs status          what's on right now
   .github/workflows/switches.yml presses it from GitHub, for the owner only, with the answer typed twice.
   picks   the day's card, props, calls before a game, alerts, the widget's card, the robots' posts    plans     the paid plans and their rooms
   founder the founder's tickets        lines   sportsbook numbers        logos   team logos and court pictures        copies   other sites' picks
   early   a character's full prediction before its game, for everyone                                    What each one covers: desk/gates.js.
   Not reached from here: the desk's own machine (shared.js and its pages), which has switches of its own. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const KEYS = ['picks', 'plans', 'founder', 'lines', 'logos', 'copies', 'early'], ALL = KEYS.slice(0, 6);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const HEAD = { full: { t: 'TheDesk — today\'s Best 3, locked before the games', d: 'Up to three picks locked every morning, opened at least 30 minutes before each game and graded at the final. No filler. Every result stays on the record.', s: 'Locked every morning. Opened at least 30 minutes before each game. Graded at the final, win or lose.', i: 'og.jpg', m: 'Three picks locked every morning, opened at least 30 minutes before each game and graded at the final.' },
  slim: { t: 'TheDesk: finals, records and the characters', d: 'Scores, finals, and a cast of software characters who each call every game their own way. Free, with play money only. 21+.', s: 'Last night’s finals, what every character predicted, live scores and free games.', i: 'og-finals.jpg', m: 'Finals, live scores, the characters and every past result on the record.' } };
const head = h => `<!--head-->
<title>${h.t}</title>
<meta name="description" content="${h.d}">
<link rel="canonical" href="https://ironsilkweekly.com/desk/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="TheDesk">
<meta property="og:title" content="${h.t}">
<meta property="og:description" content="${h.s}">
<meta property="og:url" content="https://ironsilkweekly.com/desk/">
<meta property="og:image" content="https://ironsilkweekly.com/desk/img/${h.i}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<!--/head-->`;
/* every place a switch lives. `set` changes exactly one thing and fails loudly if it isn't there */
export function apply(root, S, today = new Date()) { const f = p => path.join(root, p), rd = p => fs.readFileSync(f(p), 'utf8'), done = [];
  const put = (p, L) => { const was = rd(p); let s = was; for (const [rx, to] of L) { const n = (s.match(new RegExp(rx.source, rx.flags.includes('g') ? rx.flags : rx.flags + 'g')) || []).length; if (n !== 1) throw new Error(`${p}: expected one ${rx} and found ${n}`); s = s.replace(rx, () => to); } if (s !== was) { fs.writeFileSync(f(p), s); done.push(p); } };
  const obj = '{' + KEYS.map(k => `${k}:${S[k] ? 1 : 0}`).join(',') + '}', H = S.picks ? HEAD.full : HEAD.slim, inline = [/window\.__DESK_SW__\|\|\{[^}]*\}\/\*switches\*\//, `window.__DESK_SW__||${obj}/*switches*/`];
  put('desk/index.html', [inline, [/<!--head-->[\s\S]*?<!--\/head-->/, head(H)]]);
  put('desk/widget.html', [inline]);
  put('desk/sources.html', [inline]);
  put('desk/proof.html', [inline, [/desk\/img\/og(?:-finals)?\.jpg/, `desk/img/${H.i}`]]);
  put('desk/manifest.webmanifest', [[/^(  "description": ").*(",)$/m, `  "description": "${H.m}",`]]);
  put('chat/wrangler.toml', [[/^PAUSED = ".*"$/m, `PAUSED = "${S.picks ? '' : '1'}"`], [/^LINES_OFF = ".*"$/m, `LINES_OFF = "${S.lines ? '' : '1'}"`], [/^EARLY = ".*"$/m, `EARLY = "${S.early ? '1' : ''}"`]]);
  put('autopilot/pause.mjs', [[/^export const PAUSED = (?:true|false) &&/m, `export const PAUSED = ${!S.picks} &&`], [/^export const LINES_OFF = (?:true|false) &&/m, `export const LINES_OFF = ${!S.lines} &&`]]);
  /* the two pages of small print come in a full and a slim copy; the date on Terms is the day it changed */
  for (const p of ['terms', 'privacy']) { const src = rd(`switches/${p}.${S.plans ? 'full' : 'slim'}.txt`), day = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }), same = x => x.replace(/Last updated [A-Z][a-z]+ \d+, \d{4}/, ''); if (same(src) !== same(rd(`desk/${p}.html`))) { fs.writeFileSync(f(`desk/${p}.html`), src.replace(/Last updated [A-Z][a-z]+ \d+, \d{4}/, 'Last updated ' + day)); done.push(`desk/${p}.html`); } }
  put('desk/sw.js', [[/const SW = \{[^}]*\}; \/\*switches\*\//, `const SW = ${obj}; /*switches*/`]]);
  /* phones keep an offline copy: a new number makes them fetch the changed pages */
  if (done.length) { const s = rd('desk/sw.js'), m = s.match(/thedesk-shell-v(\d+)/); fs.writeFileSync(f('desk/sw.js'), s.replace(m[0], `thedesk-shell-v${+m[1] + 1}`)); if (!done.includes('desk/sw.js')) done.push('desk/sw.js'); }
  fs.writeFileSync(f('switches.json'), JSON.stringify(Object.fromEntries(KEYS.map(k => [k, !!S[k]])), null, 2) + '\n');
  return done; }
export const read = root => { try { const j = JSON.parse(fs.readFileSync(path.join(root, 'switches.json'), 'utf8')); return Object.fromEntries(KEYS.map(k => [k, j[k] === true])); } catch (e) { return Object.fromEntries(KEYS.map(k => [k, false])); } };
export function press(root, word, what, today) { const S = read(root), L = what === 'all' ? (word === 'on' ? ALL : KEYS) : [what]; if (!['on', 'off'].includes(word) || !L.every(k => KEYS.includes(k))) throw new Error('say on or off, then ' + KEYS.join(', ') + ' or all'); for (const k of L) S[k] = word === 'on'; return { S, done: apply(root, S, today) }; }
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const [word, what] = process.argv.slice(2), root = process.env.SWITCH_ROOT || HERE;
  if (word !== 'status') { try { const r = press(root, word, what); console.log(r.done.length ? 'Changed: ' + r.done.join(', ') : 'Already that way: nothing changed.'); } catch (e) { console.error(e.message); process.exit(1); } }
  const S = read(root); for (const k of KEYS) console.log(`${S[k] ? '● on ' : '○ off'}  ${k}`); }
