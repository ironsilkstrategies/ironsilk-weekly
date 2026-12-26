/* v157 / v3.5.122 · Dec 26, Chris: menus whose ✕ sat blurred under the top of the phone, so he had to turn it sideways to close them.
   THE RULE, read from the source of both apps, so a new menu can't bring it back:
   1 · every page loads desk/edge.js, which knows how far down the phone's strip and its blur reach;
   2 · everything pinned to the screen either measures from it (--edge-top, --edge-pad, --edge-bot, --topsafe, --sheet-max) or is on the short list
       below of things that have nothing to tap up there. A new one fails here until it does one or the other;
   3 · every ✕ or Close wears one of the five close classes, which are 44 px, solid, and stay put while the menu scrolls.
   edge1226app_test.mjs opens them all in a real browser at iPhone size. */
import fs from 'node:fs'; import path from 'node:path';
const W = process.env.REPO || path.dirname(new URL(import.meta.url).pathname), rd = f => fs.readFileSync(path.join(W, f), 'utf8'); let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x || '').slice(0, 900))); };
const NOT = new Set(['index.html', 'picks.html', 'sportshub.html']);   /* the newspaper's own pages, not TheDesk */
const all = [...fs.readdirSync(W).filter(f => /\.(js|css|html)$/.test(f) && !/_test/.test(f) && !NOT.has(f)), ...fs.readdirSync(path.join(W, 'desk')).filter(f => /\.(js|css|html)$/.test(f)).map(f => 'desk/' + f)];
const src = Object.fromEntries(all.map(f => [f, rd(f)])), line = (s, i) => s.slice(0, i).split('\n').length;

/* 1 */
const pages = all.filter(f => /\.html$/.test(f) && /viewport-fit=cover/.test(src[f]));
T('found both apps\' pages', pages.length >= 14 && ['nfl', 'cfb', 'nba', 'ncaab', 'nhl', 'mlb', 'TheDesk', 'kit', 'desk/index', 'desk/proof', 'desk/sources', 'desk/widget', 'desk/terms', 'desk/privacy', 'desk/drop-rules'].every(p => pages.includes(p + '.html')), pages.join());
const without = pages.filter(f => !/<script src="(desk\/)?edge\.js\?v=\d+"><\/script>/.test(src[f].split('</head>')[0])); T('every page loads edge.js in its head, before anything is drawn', !without.length, without.join());
T('the public app keeps edge.js for when there\'s no signal', /'edge\.js\?v=\d+'/.test(src['desk/sw.js']));
const vs = new Set(pages.map(f => (src[f].match(/edge\.js\?v=(\d+)/) || [])[1])); T('every page asks for the same edge.js', vs.size === 1 && src['desk/sw.js'].includes(`'edge.js?v=${[...vs][0]}'`), [...vs].join());

/* 2 */
const OK = /--edge-(top|pad|bot)|--topsafe|--sheet-max/;
/* pinned, and nothing to tap at the top: [file, words in the rule or just before it, why] */
const FINE = [
  ['desk-core.js', "id='chainOv'", 'a message in the middle of the screen'], ['desk-core.js', '.desk-modal{', 'only the shade; its .desk-sheet is measured below'], ['desk-core.js', '#fbpFab{', 'a round button at the bottom'], ['desk-core.js', 'slotBack', 'a button at the bottom'],
  ['desk-core.js', "id='vipImgView'", 'its top row carries --edge-pad'], ['desk-core.js', "id='fbpView'", 'its top row carries --edge-pad'],
  ['desk-dock.js', '#mDock{', 'the dock'], ['desk-dock.js', '#mdScrim{', 'only the shade'], ['desk-eval.js', "a.style.cssText", 'copies text, never seen'], ['desk-gen.js', '#genView{', 'its .gh header carries --edge-pad'],
  ['desk-deck.js', '#deckLayer{', 'the room; its words and ✕ carry --edge-pad (checked below)'], ['desk-sweat.js', '#sweatLayer{', 'same'], ['desk-obs.js', '#obsLayer{', 'same'], ['desk-socials.js', '#socLayer{', 'same'],
  ['kit.html', '#kitToast{', 'a note at the bottom'], ['*', '.slip{', 'the ticket bar at the bottom'], ['*', '.slip-scrim{', 'only the shade'], ['*', '.slip-sheet{', 'its height is set in shared.js, measured below'],
  ['shared.js', "id='buildBar'", 'a bar at the bottom'], ['shared.js', 'ta.style.cssText', 'copies text, never seen'], ['shared.js', "id='legPop'", 'at the bottom; the dock sets --edge-bot on it'], ['shared.js', "id='dToastBox'", 'notes at the bottom'], ['shared.js', "id='deskToast'", 'a note at the bottom'],
  ['shared.js', "id='tkSheet'", 'only the shade; the sheet inside is measured below'], ['shared.js', "id='gcSheet'", 'only the shade; the sheet inside is measured below'], ['shared.js', "id='radioSheet'", 'only the shade; the sheet inside is measured below'], ['shared.js', "id='bnMore'", 'only the shade; six tiles at the bottom'], ['shared.js', "id='radioBar'", 'a bar at the bottom'], ['shared.js', 'body.bnav nav{', 'the old bottom bar'], ['shared.js', "the header", 'a comment'],
  ['desk/app.css', '.felt{', 'the background'], ['desk/app.css', '.tabs{', 'the dock'], ['desk/app.css', '.scrim{', 'only the shade; the sheets inside are measured below'], ['desk/app.css', '.sheet-bg{', 'only the shade'], ['desk/app.css', '.csheet{', 'its height is measured below'], ['desk/app.css', '.adpanel{', 'its height is measured below'], ['desk/app.css', '.ipill{', 'a pill at the bottom'], ['desk/app.css', '.statusband{', 'the strip itself'],
  ['desk/app.js', "'toast'", 'a note at the bottom'], ['desk/fx.js', '.fx-cv{', 'a picture you can\'t tap'], ['desk/proof.html', 'body::before', 'the background'], ['desk/proof.html', '.toast{', 'a note at the bottom'], ['desk/studio.js', '#studio{', 'its top row carries --st-t, which measures from --edge-top'], ['desk/edge.js', '#edgeCap{', 'the plain strip itself'] ];
const used = new Set(), bad = []; let seen = 0;
const scan = (f, s) => { for (const m of s.matchAll(/position:\s*(fixed)/g)) { let a = m.index, b = a; while (a > 0 && !/[{"'`]/.test(s[a - 1])) a--; while (b < s.length && !/[}"`]/.test(s[b]) && !(s[b] === "'" && /[;>+]/.test(s[b + 1] || ''))) b++; seen++;
  const rule = s.slice(a, b), near = s.slice(Math.max(0, a - 110), a), end = near.slice(-60); if (/=== ?'$|!== ?'$/.test(end)) continue; const k = FINE.findIndex(([ff, w]) => (ff === '*' ? /^(nfl|cfb|nba|ncaab|nhl|mlb)\.html$/.test(f) : ff === f) && near.includes(w)); if (k >= 0) used.add(k); if (OK.test(rule) || k >= 0) continue; bad.push(`${f}:${line(s, a)} …${end.replace(/\s+/g, ' ')}${rule.replace(/\s+/g, ' ').slice(0, 90)}`); } };
for (const f of all) scan(f, src[f]);
T('everything pinned to the screen measures from the phone\'s top edge, or has nothing to tap up there', seen > 60 && !bad.length, bad.join('\n   '));
const stale = FINE.filter((_, i) => !used.has(i)).map(x => x[0] + ' ' + x[1]); T('the short list holds nothing that\'s gone', !stale.length, stale.join(' | '));
{ const b0 = bad.length; scan('new-menu.js', "v.style.cssText='position:fixed;inset:0;z-index:9000;padding-top:env(safe-area-inset-top)'"); T('a new menu made the old way is caught', bad.length === b0 + 1); }
/* the sheets inside the shades */
const css = src['desk/app.css'], sh = src['shared.js'], has = (s, re) => re.test(s);
T('the public app\'s sheets stop under it, whatever is in them', has(css, /:root\{--topsafe:max\([^;]*var\(--edge-top/) && has(css, /--sheet-max:calc\(100dvh - var\(--topsafe\) - \d+px\)/) && has(css, /\.csheet,\.adpanel,\.guide,\.intro\.howsheet\{max-height:var\(--sheet-max\)\}/));
const late = [...css.slice(css.indexOf('.csheet,.adpanel,.guide,.intro.howsheet{max-height')).matchAll(/[^{}]*\{[^{}]*(?:max-)?height:\s*[^;}]*(?:vh)[^;}]*/g)].filter(m => /csheet|adpanel|guide|howsheet|qps|fsheet/.test(m[0]) && !/--sheet-max/.test(m[0]) && !/height:92vh;height:min\(92vh,var\(--sheet-max\)\)/.test(m[0]) && !/min-height/.test(m[0])).map(m => m[0].trim().slice(0, 120)); T('nothing after that line lets a sheet grow taller again', !late.length, late.join(' | '));
for (const [n, f, re] of [['ticket sheet', 'shared.js', /id='tkSheet'[^]{0,900}?max-height:[^;"']*--edge-top/], ['gamecast', 'shared.js', /id='gcSheet'[^]{0,2500}?height:[^;"']*--edge-top/], ['radio sheet', 'shared.js', /id='radioSheet'[^]{0,2500}?max-height:[^;"']*--edge-top/], ['review sheet', 'shared.js', /\.slip-sheet\{max-height:min\([^}]*--edge-top/], ['slate update and Share hub', 'desk-core.js', /\.desk-sheet\{[^}]*max-height:[^;}]*--edge-top/], ['Rooms', 'desk-dock.js', /max-height:[^;}]*--edge-top/]]) T(`the machine's ${n} stops under it`, has(src[f], re));

for (const f of ['desk-deck.js', 'desk-sweat.js', 'desk-obs.js', 'desk-socials.js']) T(`${f}: the room starts under it and its ✕ stays put`, /padding:var\(--edge-pad/.test(src[f]) && /<div class="edge-bar"><button type="button" class="edge-x/.test(src[f]));

/* 2b · a phone can hold a page older than the scripts it loads: those bring edge.js along, and the share screen draws its ✕ right without it */
const ver = (src['desk/edge.js'] && [...vs][0]) || '?';
for (const f of ['shared.js', 'desk-socials.js']) T(`${f} brings edge.js in when the page didn't`, src[f].includes(`desk/edge.js?v=${ver}'`) && /window\.TDEdge\|\|/.test(src[f]));
T('the share screen\'s ✕ doesn\'t depend on it', /#socLayer \.edge-bar\{position:sticky;top:var\(--edge-pad,max\(14px,calc\(env\(safe-area-inset-top,0px\) \+ min\(/.test(src['desk-socials.js']) && /#socLayer button\.edge-x\{[^}]*width:44px;height:44px/.test(src['desk-socials.js']));
T('without edge.js a room still starts under the blur', !/--edge-pad,max\(14px,env\(/.test(all.map(f => src[f]).join('\n')));
T('the public app asks for the newest page every time it\'s opened', /r\.mode === 'navigate' \? fetch\(r\.url, \{ cache: 'no-cache'/.test(src['desk/sw.js']) && /respondWith\(fresh\(r\)/.test(src['desk/sw.js']));

/* 2c · the plain strip: nothing is left in the blur to smear */
T('the "history didn\'t load" warning starts below it, and the strip never covers it', /storeWarn[\s\S]{0,120}z-index:1001;[^']*padding:calc\(var\(--edge-top/.test(src['shared.js']));
T('every room and page has a plain strip up there', ['.statusband{height:var(--edge-top)}', '.edge-bar:not(.s)::before', "d.id = 'edgeCap'"].every(k => src['desk/edge.js'].includes(k)));
for (const f of ['cfb.html', 'mlb.html', 'nba.html', 'ncaab.html', 'nfl.html', 'nhl.html']) T(`${f}: the header's first row starts below the blur`, /header\{position:sticky[^}]*padding:calc\(var\(--edge-top,env\(safe-area-inset-top\)\) \+ 10px\) 14px 0/.test(src[f] || fs.readFileSync(f, 'utf8')));

/* 3 */
const CL = /\b(edge-x|cs-x|fs-x|how-x|st-x)\b/, loose = [];
const FINEX = [/slip-leg-rm/, /Delete this ticket/, /removeLegFromTicket/, /radioStop\(\)/, /data-act="ddclear"/, /class="qp-x"/, /class="qp-bx"/, /class="howx"/, /class="hl-x"/, /class="ip-x"/, /class="vl-x"/, /class="sw-x"/, /<i aria-hidden="true">✕/,   /* take one thing off a list, or hide one line of a page: not a menu's way out */
  /getElementById\('(shHub|tksSheet)'\)\.remove\(\)">Close/];   /* a second Close at the bottom of a sheet that has its ✕ */
for (const f of all) for (const m of src[f].matchAll(/<(button|a|span|div|b|i)\b((?:[^>'"`]|"[^"]*"|'[^']*')*)>\s*(✕|×|✖|&times;|✕ ?Close|Close)\s*<\/|<(button|a)\b[^>]*aria-label="?(?:Close|Dismiss)[^>]*>/gi)) if (!CL.test(m[0]) && !FINEX.some(r => r.test(m[0]))) loose.push(`${f}:${line(src[f], m.index)} ${m[0].replace(/\s+/g, ' ').slice(0, 140)}`);
T('every ✕ and Close wears a close class', !loose.length, loose.join('\n   '));
const size = (s, c) => { const r = [...s.matchAll(new RegExp('(?:^|[}\\s,/\'])(?:button)?\\.' + c + '\\{([^}]*)\\}', 'g'))].map(m => m[1]).filter(x => /width:/.test(x)).pop() || ''; return [+(r.match(/(?:^|;)\s*width:(\d+)px/) || [])[1], +(r.match(/(?:^|;)\s*height:(\d+)px/) || [])[1]]; };
for (const [c, f] of [['edge-x', 'desk/edge.js'], ['cs-x', 'desk/app.css'], ['fs-x', 'desk/app.css'], ['how-x', 'desk/app.css'], ['st-x', 'desk/studio.js']]) { const [w, h] = size(src[f], c); T(`.${c} is at least 44 px`, w >= 44 && h >= 44, [w, h].join()); }
T('edge.js counts the blur, not only the strip', /html\.ios-app\{--edge-top:calc\(env\(safe-area-inset-top,0px\) \+ min\(env\(safe-area-inset-top,0px\),44px\)\)\}/.test(src['desk/edge.js']));
T('and only when the app was opened from the Home Screen', /navigator\.standalone === true && !sub/.test(src['desk/edge.js']));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
