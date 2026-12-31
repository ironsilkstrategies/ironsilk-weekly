/* Writes the public app's own copies of two files the machine or its share kit also loads, so theirs stay exactly as they are:
     desk/gamecast-app.js  from desk/gamecast.js: no team logos, floors from house-app.js
     desk/gcgo-app.js      from desk/gcgo.js: opens that gamecast, and hands it no line and no projected score
   Which way each one goes is decided in desk/clean.js (LOGOS_OFF, LINES_OFF). After a change to either original run: node gamecast-app.mjs
   (clean1231_test.mjs fails while a copy is behind). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), 'desk');
const one = (f, s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${f}: "${a.slice(0, 60)}" found ${n} times, not once`); return s.replace(a, () => b); };
const NOTE = f => `/* made by gamecast-app.mjs from ${f}, which the machine or its share kit loads. Change that one, then run the script again. */\n`;
export const COPIES = {
  'gamecast-app.js': ['gamecast.js', [["from './house.js?v=2'", "from './house-app.js?v=1'"], ["logo: /^https:\\/\\/[a-z0-9.-]*espncdn\\.com\\//i.test(lg) ? lg : ''", "logo: ''"],
    ["from './pre3d.js?v=2'", "from './pre3d-app.js?v=1'"], ["side: '', who: '', went: ''", "side: ctx.side || '', who: ctx.who || '', went: ''"]]],
  'gcgo-app.js': ['gcgo.js', [["import { snipersOf, withLanes } from './marks.js?v=1';", "import { snipersOf, withLanes } from './marks.js?v=1';\nimport { LINES_OFF, LOGOS_OFF } from './clean.js?v=1';\nimport { PLAIN, PAUSED } from './gates.js?v=1';\nimport * as CALLS from './calls.js?v=1';"],
    ["await import('./gamecast.js?v=9')", "await (LOGOS_OFF ? import('./gamecast-app.js?v=1') : import('./gamecast.js?v=9'))"],
    ["const ln = (sg && sg.ln) || A.lnFromBoard(b), read = sg && sg.read", "const ln = LINES_OFF ? null : (sg && sg.ln) || A.lnFromBoard(b), read = !LINES_OFF && sg && sg.read"],
    /* a finished game's predictions, for everyone (calls.js) */
    ["  if (L && L.state !== 'pre' && !on) return '';\n", "  if (L && L.state !== 'pre' && !on) return '';\n  if (PLAIN && !on && !n) return '';\n"],
    ["n = g.b && g.b.sc ? Object.keys(g.b.sc).length : 0, tag", "cb = CALLS.boardOn(ymdOf(g.t)), cg = cb && cb.games.find(x => x.sp === g.sp && same2(g.sp, x.game, `${g.a.ab}@${g.h.ab}`)), n = g.b && g.b.sc ? Object.keys(g.b.sc).length : cg ? Object.keys(cg.sc).length : 0, tag"],
    ["HOOPS[g.sp] && n && g.b.pb ?", "HOOPS[g.sp] && n && (cg ? cg.box : g.b.pb) ?"],
    ["const onBoard = g => { const B = A.boardOf(), gm = gcGame(g), r = rowOf(g), d = g.d || (r && ymdOf(r[1].t)) || (r && r[1].ymd) || ''; if", "const again = () => { if (GCM && GCM.refresh) GCM.refresh(); };\nconst onBoard = g => { const gm = gcGame(g), r = rowOf(g), d = g.d || (r && ymdOf(r[1].t)) || (r && r[1].ymd) || '', B = CALLS.boardOn(d, again) || A.boardOf(); if"],
    ["  if (F.paused && !F.mineOnly) return { h: 'Live picks are paused', p: 'The characters’ calls on tonight’s games are off for now. The Live side, with the 3D gamecast, is free for everyone.' };   /* Dec 31 · pause.js */\n",
      "  if (PAUSED) return st === 'post' ? { h: 'No character called a final on this game', p: 'The other side has the whole game, play by play.' } : { h: 'The predictions open at the final', p: `Once this game is over, ${what} is here for everyone, with its story of the game.` };\n"],
    ["const cast = v => A.castOf(v), props", "const cast = v => (B && B.past ? CALLS.who(v) : A.castOf(v)), props"],
    ["let base = b && b.pb; if", "if (b && B.past) CALLS.box(d, b, again); let base = b && b.pb; if"],
    ["sc: pair(x).map(Number), calls:", "sc: pair(x).map(Number), ...(B.past ? { say: CALLS.tale(b, v, B.cast) } : {}), calls:"],
    ["msg ? msg.h : '', S.feed", "msg ? msg.h : '', B && B.at, S.feed"],
    ["from: NAME[S.gcFrom] || '', back:", "from: NAME[S.gcFrom] || '', side: S.gcSide || '', back:"],
    ["const v = el.closest('[id^=\"v-\"]'); A.S.gcTk", "const v = el.closest('[id^=\"v-\"]'); A.S.gcSide = el.dataset.side || ''; A.S.gcTk"]]] };
export const make = name => { const [from, subs] = COPIES[name]; return NOTE(from) + subs.reduce((s, [a, b]) => one(from, s, a, b), fs.readFileSync(path.join(D, from), 'utf8')); };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) for (const n of Object.keys(COPIES)) { fs.writeFileSync(path.join(D, n), make(n)); console.log(`desk/${n} written`); }
