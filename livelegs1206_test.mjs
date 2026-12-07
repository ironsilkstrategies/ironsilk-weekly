/* Dec 6, 2:26 PM, Chris: "Make sure we have live updates on the newest features with score and gamecast options" — and 2:27 PM, on
   Draft Night's round-by-round list: "Even these features as well". The Surgical Slip, Draft Night (every claim, every round), Top 5s,
   co-signs, Duels and the Signature Game SGP read their games live with the app's own reader: score + clock while it plays, a 📺
   Gamecast button once it starts, ✓/✗ when decided, the final after. Sealed rows stay sealed and open nothing. */
import fs from 'fs'; import path from 'path';
const W = '/home/claude/work'; let pass = 0, fail = 0; const bad = [];
const T = (n, ok, d) => { if (ok) { pass++; console.log('PASS ' + n); } else { fail++; bad.push(n); console.log('FAIL ' + n + (d ? ' :: ' + d : '')); } };
const app = fs.readFileSync(path.join(W, 'desk/app.js'), 'utf8'), sw = fs.readFileSync(path.join(W, 'desk/sw.js'), 'utf8'), idx = fs.readFileSync(path.join(W, 'desk/index.html'), 'utf8');
globalThis.document = globalThis.document || { createElement: () => ({}), head: { appendChild() { } } };
const m = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(W, 'desk/sig.js'), 'utf8')));
/* the app's live reader, stubbed per game: GB@NO live, UL@TULN final (TULN won), WSH@TEN live (the SGP game), BTLR@UNC not started */
const G = { 'GB@NO': { state: 'in', id: '401', a: 17, h: 3 }, 'UL@TULN': { state: 'post', id: '402', a: 60, h: 71 }, 'WSH@TEN': { state: 'in', id: '403', a: 7, h: 7 }, 'BTLR@UNC': { state: 'pre', id: '404' } };
const legState = l => { const lv = G[l.game] || null; const st = l.hit === true ? 'w' : l.hit === false ? 'l' : lv && lv.state === 'post' ? (/TULN/.test(l.pick) ? 'w' : 'l') : lv && lv.state === 'in' ? 'live' : 'o'; return { st, lv, l }; };
const liveLine = l => { const X = legState(l); if (X.st === 'o') return ''; return X.st === 'live' ? `<small class="lv">● LIVE ${X.lv.a}–${X.lv.h}</small>` : `<small class="lvg ${X.st}">${X.st === 'w' ? '✓ Hit' : '✗ Missed'} · Final ${X.lv ? X.lv.a + '–' + X.lv.h : ''}</small>`; };
const withGame = p => (p.game || !p.team ? p : { ...p, game: p.team === 'GB' ? 'GB@NO' : '' });
const H0 = { esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), odds: x => (x > 0 ? '+' : '') + x, clock: () => '7:00 PM', LEAGUE: { nfl: 'NFL', ncaab: 'CBB', nhl: 'NHL', nba: 'NBA' }, withGame, legState, liveLine };
const F = { surgical: { ok: true, n: 4, price: 1200, oneIn: 14, ev: 0.1, stake: 0.5, legs: [
  { name: 'Scout', color: '#c00', sp: 'nfl', game: 'GB@NO', gl: '#14 GB@#30 NO', pick: 'GB -6', price: -110, p: 0.6 },
  { name: 'Grinder', sp: 'ncaab', game: 'UL@TULN', pick: 'TULN ML', price: -150, p: 0.62 },
  { name: 'Closer', sp: 'ncaab', game: 'BTLR@UNC', pick: 'Under 156.5', price: -110, p: 0.55 },
  { name: 'Ghost', sp: 'nhl', hidden: true, unlockAt: Date.now() + 3600e3 }] },
  draft: { claims: 3, co: 0, duels: 0, order: [{ name: 'Scout' }], picks: [
    { r: 1, name: 'Scout', sp: 'nfl', game: 'GB@NO', pick: 'GB ML', price: -280, p: 0.7 },
    { r: 2, name: 'Grinder', sp: 'ncaab', game: 'UL@TULN', pick: 'UL +9', price: -110, p: 0.5 },
    { r: 3, name: 'Ghost', sp: 'nhl', hidden: true, unlockAt: Date.now() + 3600e3 }] } };
let el = { innerHTML: '' }; m.paint({ ...H0, el, c: null, F }); const h = el.innerHTML;
const gc = id => `data-go="gc=`;
T('Slip: the live leg shows its live score', /GB -6[\s\S]*?● LIVE 17–3/.test(h));
T('Slip: the live leg has a live 📺 Gamecast button to its game', /class="g-gc sg-gc live" data-go="gc=nfl:401">📺 Gamecast · live/.test(h));
T('Slip: the finished leg shows ✓ and the final', /TULN ML[\s\S]*?✓ Hit · Final 60–71/.test(h) && /data-go="gc=ncaab:402">📺 Gamecast · every play/.test(h));
T('Slip: a game that hasn’t started shows no score and no Gamecast', !/gc=ncaab:404/.test(h));
T('Slip: a sealed leg stays sealed and opens nothing', /Sealed leg/.test(h) && (h.match(/gc=nhl/g) || []).length === 0);
T('Slip: the live leg is marked live (●) and its row lit', /class="leg is-live"><div class="li"><span class="mk o sg-on">●/.test(h));
T('Slip: the summary counts where the ticket stands right now', /✓ 1<\/b> hit/.test(h) && /● 1<\/b> live/.test(h));
T('Draft Night: every claim in every round gets the score and Gamecast too', /GB ML[\s\S]*?● LIVE 17–3[\s\S]*?gc=nfl:401/.test(h) && /UL \+9[\s\S]*?✗ Missed · Final 60–71[\s\S]*?gc=ncaab:402/.test(h));
T('Draft Night: the round-by-round list starts shut', /<details class="sg-rounds">/.test(h));
/* the list stays open through the live repaints once it's been opened */
{ let fn = null; const d = { open: true, addEventListener: (e, f) => { if (e === 'toggle') fn = f; } }; const el2 = { innerHTML: '', querySelector: s => (s === 'details.sg-rounds' ? d : null) };
  m.paint({ ...H0, el: el2, c: null, F }); fn && fn(); const el3 = { innerHTML: '', querySelector: () => null }; m.paint({ ...H0, el: el3, c: null, F });
  T('Draft Night: once opened, the round-by-round list stays open when the live scores repaint', /<details class="sg-rounds" open>/.test(el3.innerHTML));
  d.open = false; fn(); m.paint({ ...H0, el: el3, c: null, F }); T('…and stays shut once it’s closed again', /<details class="sg-rounds">/.test(el3.innerHTML)); }
/* a character's page */
const c = { v: 'X', top5: [{ sp: 'nfl', game: 'GB@NO', pick: 'GB ML', price: -280, p: 0.7 }], top5p: [{ sp: 'nfl', team: 'GB', kind: 'prop', pick: 'Jordan Love 250+ pass yds', p: 0.6 }],
  cosign: [{ sp: 'ncaab', game: 'UL@TULN', pick: 'TULN ML', owner: 'Grinder', p: 0.6 }], picks: [{ sp: 'ncaab', game: 'UL@TULN', pick: 'UL +9', duel: ['Grinder'], p: 0.5 }],
  sgp: { sp: 'nfl', game: 'WSH@TEN', gl: 'WSH@TEN', n: 2, oneIn: 5, fair: 400, book: 450, edge: 0.05, legs: [{ kind: 'prop', pick: 'Tony Pollard 10+ rush att', p: 0.7 }, { kind: 'prop', pick: 'Under 40.5', p: 0.6 }] } };
el = { innerHTML: '' }; m.paint({ ...H0, el, c, F: {} }); const k = el.innerHTML;
T('Top 5 picks: live score and Gamecast', /Top 5 picks today[\s\S]*?● LIVE 17–3[\s\S]*?gc=nfl:401/.test(k));
T('Top 5 props: a prop finds its game by team and gets the Gamecast', /Top 5 props today[\s\S]*?Jordan Love[\s\S]*?gc=nfl:401/.test(k));
T('Co-signs and Duels: final, ✓/✗ and Gamecast', /backs Grinder[\s\S]*?✓ Hit[\s\S]*?gc=ncaab:402/.test(k) && /Duel with Grinder[\s\S]*?✗ Missed[\s\S]*?gc=ncaab:402/.test(k));
T('Signature Game SGP: its legs read the SGP’s own game (live) with a Gamecast each', (k.match(/gc=nfl:403/g) || []).length === 2 && /Signature Game SGP[\s\S]*?● 2<\/b> live/.test(k));
/* a sealed SGP stays one sealed ticket, no game, no button */
el = { innerHTML: '' }; m.paint({ ...H0, el, c: { v: 'X', sgp: { hidden: true, sp: 'nfl', n: 6, unlockAt: 1 } }, F: {} });
T('a sealed SGP stays sealed, no score, no Gamecast', /Sealed ticket/.test(el.innerHTML) && !/data-go/.test(el.innerHTML));
/* an app without the live reader (an old copy) still paints the rows plainly */
el = { innerHTML: '' }; m.paint({ ...H0, withGame: undefined, legState: undefined, liveLine: undefined, el, c: null, F });
T('without the live reader the rows still paint, just without live lines', /GB -6/.test(el.innerHTML) && !/data-go/.test(el.innerHTML));
/* wiring */
T('app.js hands the Cast tab its live reader (withGame, legState, liveLine)', /import\('\.\/sig\.js\?v=([3-9]|\d\d+)'\)\.then\(m => m\.paint\(\{.*withGame, legState, liveLine \}\)\)/.test(app));
T('the Cast tab repaints on live score updates', /S\.tab === 'cast'\) render\(\)/.test(app));
T('the Gamecast route takes the button (gc=<sport>:<id>)', /tab\.startsWith\('gc='\)/.test(app));
{ const av = +(idx.match(/app\.js\?v=(\d+)/) || [])[1]; const sv = +(app.match(/sig\.js\?v=(\d+)/) || [])[1]; T('versions agree: index app v117+, shell lists the same app and the same sig.js (v3+)', av >= 117 && sw.includes(`'app.js?v=${av}'`) && sv >= 3 && sw.includes(`'sig.js?v=${sv}'`) && +(sw.match(/thedesk-shell-v(\d+)/) || [])[1] >= 121); }
console.log(`\n${pass} passed, ${fail} failed${fail ? ': ' + bad.join('; ') : ''}`); process.exit(fail ? 1 : 0);
