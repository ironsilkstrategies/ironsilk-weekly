/* v3.1 · Nov 30, Chris: "Build the Copy Guard". Sunday's live card read "PHX outscore people by -1.3 a game, the other side get
   outscored by 7.8" and "SA put up 116.3 a night against a the other side defense allowing 102.1". Root cause: the "every character
   on it" list hands the voices calls with no game and no league, so a read can't name the other team ("the other side") or expand an
   abbreviation, and the margin line printed a negative margin as is. The guard (desk/voice.js guard()) is the last step before any read
   shows: it rewrites what it safely can, holds what still reads wrong, flags a number that cuts against the pick. Every league. */
import fs from 'fs';
const { say, guard, copyGuard, tidy, guardLog } = await import('./desk/voice.js');
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 1200))); };
const app = fs.readFileSync('./desk/app.js', 'utf8'), sw = fs.readFileSync('./desk/sw.js', 'utf8'), card = fs.readFileSync('./desk/card.js', 'utf8');
/* the app's own team names (desk/app.js NICK + ALIAS), so the test names teams exactly the way the phone does */
const NAMES = {}, ALIAS = Function('return ' + app.match(/const ALIAS = (\{[\s\S]*?\n\});/)[1])();
for (const [sp, list] of Object.entries(Function('return ' + app.match(/const NICK = (\{[\s\S]*?\n\});/)[1])())) NAMES[sp] = Object.fromEntries(list.split(',').map(x => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]));
const teamName = (sp, a) => (NAMES[sp] || {})[((ALIAS[sp] || {})[String(a || '').toUpperCase()]) || String(a || '').toUpperCase()] || String(a || '');
const nameFor = sp => a => teamName(sp, a), day = '2026-11-29';
/* what the old "every character" list passed: no league, no game, so names came back as the abbreviation */
const oldName = a => teamName(undefined, a);

/* ── 1 · Sunday's real published lines, straight through the guard ── */
const SUNS = { sp: 'nba', game: 'PHX@UTAH', pick: 'PHX ML' }, SPURS = { sp: 'nba', game: 'BOS@SA', pick: 'SA ML' };
const l1 = copyGuard('PHX outscore people by -1.3 a game, the other side get outscored by 7.8.', SUNS, nameFor('nba'));
T('Sunday line 1 is rewritten: "Suns get outscored by 1.3 a game, Jazz get outscored by 7.8."', l1.ok && l1.text === 'Suns get outscored by 1.3 a game, Jazz get outscored by 7.8.', JSON.stringify(l1));
T('…and flagged: it leans on a number below even for the side we picked', l1.flags.includes('our side gets outscored'), JSON.stringify(l1.flags));
const l2 = copyGuard('SA put up 116.3 a night against a the other side defense allowing 102.1.', SPURS, nameFor('nba'));
T('Sunday line 2 is rewritten: "Spurs put up 116.3 a night against a Celtics defense allowing 102.1."', l2.ok && l2.text === 'Spurs put up 116.3 a night against a Celtics defense allowing 102.1.', JSON.stringify(l2));
const l3 = copyGuard('9-9 against 3-17: one of these teams wins a lot more. PHX outscore people by -1.3 a game, the other side get outscored by 7.8.', SUNS, nameFor('nba'));
T('Sunday line 3 (record + margin) is rewritten and flagged, not hidden: both numbers still favor the Suns', l3.ok && !/-1\.3|the other side|PHX/.test(l3.text) && l3.flags.length, JSON.stringify(l3));
/* the same lines when the guard has no name to put in: held, never published as is */
const noName = copyGuard('PHX outscore people by -1.3 a game, the other side get outscored by 7.8.', { sp: 'nba', pick: 'PHX ML' }, nameFor('nba'));
T('with no name for the other team, a stand-in is held, not published', !noName.ok && noName.held.some(h => /stand-in/.test(h)), JSON.stringify(noName));
T('…and tidy() hands back nothing for it, so the page shows nothing rather than the seam', tidy('SA put up 116.3 a night against a the other side defense allowing 102.1.', { sp: 'nba', pick: 'SA ML' }, nameFor('nba')) === '');
/* a stat that argues for the other side is held */
const wrongWay = copyGuard('3-17 against 9-9: one of these teams wins a lot more.', { sp: 'nba', game: 'UTAH@PHX', pick: 'UTAH ML' }, nameFor('nba'));
T('"3-17 against 9-9: one of these teams wins a lot more" on the 3-17 side is held (it argues for the other team)', !wrongWay.ok && wrongWay.held.includes('the records argue for the other side'), JSON.stringify(wrongWay));
const wrongMargin = copyGuard('Jazz get outscored by 7.8 a game, Suns by 1.3.', { sp: 'nba', game: 'UTAH@PHX', pick: 'UTAH ML' }, nameFor('nba'));
T('a margin line where the other team has the better margin is held', !wrongMargin.ok && wrongMargin.held.includes('the margins argue for the other side'), JSON.stringify(wrongMargin));

/* ── 2 · each check on its own ── */
const G = (s, p = SUNS, sp = 'nba') => copyGuard(s, p, nameFor(sp));
T('"a the" → "the" (when there is no stand-in)', G('A the line move helps.').text === 'The line move helps.', G('A the line move helps.').text);
T('a doubled word is said once', G('The Suns are are rolling.').text === 'The Suns are rolling.', G('The Suns are are rolling.').text);
T('"Suns\'s" reads "Suns\'"', G("PHX's last five went over.").text === "Suns' last five went over.", G("PHX's last five went over.").text);
T('a double negative ("get outscored by -2") flips back', G('Suns get outscored by -2 a game, Jazz by 1.').text.startsWith('Suns outscore people by 2'), G('Suns get outscored by -2 a game, Jazz by 1.').text);
T('"a" before a vowel-led name becomes "an"', copyGuard('They face a Eagles defense.', { sp: 'nfl', game: 'PHI@DAL', pick: 'DAL ML' }, nameFor('nfl')).text === 'They face an Eagles defense.');
T('…but "a One" and "a Utah" stay', G('A one-game sample, a Utah crowd.').text === 'A one-game sample, a Utah crowd.', G('A one-game sample, a Utah crowd.').text);
T('ordinary uses of "the other side" are left alone ("on the other side", "the other side\'s goalie")', G('The crowd is on the other side. I am backing the other side of this. The other side\'s goalie is cold.').ok);
T('a template leak ("undefined", "{O}", "NaN") is held', ['Suns undefined', 'I like {O} here.', 'Suns by NaN'].every(s => !G(s).ok));
T('a negative count left anywhere ("by -3") is held', !G('Utah lose by -3 a night.').ok);
T('an abbreviation with no name known is kept and flagged (college)', (() => { const g = copyGuard('PFW score 78.2 a night.', { sp: 'ncaab', game: 'PFW@SEMO', pick: 'PFW ML' }, nameFor('ncaab')); return g.ok && g.text === 'PFW score 78.2 a night.' && g.flags.some(f => /PFW/.test(f)); })());
T('MLB teams get their names too (the app\'s list has none)', (() => { const g = copyGuard('NYY score 5.1 runs a game.', { sp: 'mlb', game: 'BOS@NYY', pick: 'NYY ML' }, nameFor('mlb')); return g.text === 'Yankees score 5.1 runs a game.'; })());
T('a clean read passes untouched', (() => { const s = 'Suns outscore people by 4.2 a game, Jazz get outscored by 7.8.', g = G(s); return g.ok && g.text === s && !g.fixed.length && !g.flags.length; })());

/* ── 3 · Sunday's calls, rebuilt the way the phone writes them, before and after ── */
const sunsNote = 'avg PHX 112.0-113.3 UTAH 110.0-117.8 · rec PHX 9-9 UTAH 3-17', spursNote = 'avg BOS 110.0-102.1 SA 116.3-104.0 · rec BOS 12-7 SA 16-4';
const VOICES = ['Sim', 'Judge', 'Coach', 'Most common', 'Pred', 'Covers', 'Trends', 'Consensus', 'Power', 'Dog', 'Scout', 'Banker', 'Brain'];
const sweep = (p, nm) => VOICES.flatMap(v => [0, 1, 2, 3, 4, 5, 6].map(i => say(v, p, i, day, nm)));
/* the old list: no game, no league (exactly what desk/app.js callsHtml passed before) */
const oldSuns = sweep({ pick: 'PHX ML', price: -200, note: sunsNote, game: '' }, oldName), oldSpurs = sweep({ pick: 'SA ML', price: -190, note: spursNote, game: '' }, oldName);
const SEAM = /by -\d|\ba the\b|the other side (get|defense|by|score|are)/i;   /* with no league the names can't be known, so abbreviations stay (the app now always passes the league) */
T('the old call shape (no game, no league) no longer publishes a seam, in 182 reads across all 13 characters', [...oldSuns, ...oldSpurs].every(s => !SEAM.test(s)), [...oldSuns, ...oldSpurs].filter(s => SEAM.test(s)).slice(0, 4).join('\n'));
/* the new list: the app passes the pick's own league and game */
const newSuns = sweep({ sp: 'nba', game: 'PHX@UTAH', pick: 'PHX ML', price: -200, note: sunsNote }, nameFor('nba')), newSpurs = sweep({ sp: 'nba', game: 'BOS@SA', pick: 'SA ML', price: -190, note: spursNote }, nameFor('nba'));
T('with the game passed in, the margin line reads "Suns get outscored by 1.3 a game, Jazz by 7.8"', newSuns.some(s => /Suns get outscored by 1\.3 a game, Jazz by 7\.8/.test(s)), newSuns.join('\n'));
T('…and the Spurs read names Boston\'s defense: "against a Celtics defense allowing 102.1"', newSpurs.some(s => /against a Celtics defense allowing 102\.1/.test(s)), newSpurs.join('\n'));
T('…the team names come through as names, never abbreviations', [...newSuns, ...newSpurs].every(s => !/\b(PHX|UTAH|BOS|SA)\b/.test(s)));
const flagged = guardLog.filter(e => e.flags.includes('our side gets outscored'));
T('the Suns reads that lean on the margin are flagged in the log (TheDeskCopyGuard.log on the phone)', flagged.length > 0 && flagged.every(e => e.pick === 'PHX ML'), JSON.stringify(guardLog.slice(-3)));

/* ── 4 · every league, every character, every kind of bet: nothing broken reaches the page ── */
const LG = { nfl: ['PHI@DAL', 'DAL', 'PHI', 27.1, 19.4, 21.0, 24.3], ncaaf: ['UGA@BAMA', 'UGA', 'BAMA', 34.2, 15.1, 30.1, 18.8], nba: ['PHX@UTAH', 'PHX', 'UTAH', 112.0, 113.3, 110.0, 117.8], ncaab: ['PFW@SEMO', 'PFW', 'SEMO', 78.2, 71.5, 69.1, 74.3],
  nhl: ['BOS@VAN', 'BOS', 'VAN', 3.1, 2.6, 2.7, 3.2], mlb: ['BOS@NYY', 'NYY', 'BOS', 5.1, 3.9, 4.4, 4.8] };
const HEIR = { arch: 'Prodigy Grinder', a: 'The Scorekeeper', b: 'The Scout' };
const all = [];
for (const [sp, [game, me, op, a1, a2, h1, h2]] of Object.entries(LG)) { const [A, H] = game.split('@');
  const gf = `avg ${A} ${a1}-${a2} ${H} ${h1}-${h2} · rec ${A} 9-9 ${H} 3-17 · last5 ${A} 2-3 ${H} 1-4`;
  const picks = [{ pick: `${me} ML`, price: -150 }, { pick: `${op} +3.5`, price: -110 }, { pick: `${A} -1.5`, price: 120 }, { pick: `Over ${Math.round(a1 + h1)}.5`, price: -110 }, { pick: `Under ${Math.round(a1 + h1) + 3}.5`, price: -110 }];
  for (const P0 of picks) for (const withGame of [true, false]) for (const v of [...VOICES, 'H_x1']) for (const i of [0, 1, 2, 3]) {
    const p = { ...P0, note: i % 2 ? 'road favorite · opponent on back-to-back · the other side get 3 more days' : '', gf, ...(withGame ? { sp, game } : {}) };
    all.push({ sp, withGame, s: say(v, p, i, day, withGame ? nameFor(sp) : oldName, v === 'H_x1' ? HEIR : undefined) }); } }
const BAD = [/by -\d/, /\b(a|an|the) (a|an|the)\b/i, /\ba (the other side|this side)\b/i, /\b(the other side|this side) (get|gets|defense|by|score|scores|are|allow|allows)\b/i, /\b([a-z]+) \1\b/i, /undefined|NaN|\{[TOXG]\}|\$\{/];
const broken = all.filter(r => BAD.some(re => re.test(r.s)));
T(`${all.length} reads across ${Object.keys(LG).length} leagues (NFL, CFB, NBA, CBB, NHL, MLB), all 13 characters and an heir, sides and totals, with and without the game: none broken`, broken.length === 0, broken.slice(0, 5).map(r => r.sp + ': ' + r.s).join('\n'));
T('…every league gets real reads, not just the fallback line', Object.keys(LG).every(sp => all.some(r => r.sp === sp && /\d/.test(r.s))));
const known = all.filter(r => r.withGame && ['nfl', 'nba', 'nhl', 'mlb'].includes(r.sp) && /\b(PHI|DAL|PHX|UTAH|BOS|VAN|NYY)\b/.test(r.s));
T('…and with the game passed in, in the leagues the app can name (NFL, NBA, NHL, MLB), no bare abbreviation is left', known.length === 0, known.slice(0, 4).map(r => r.sp + ': ' + r.s).join('\n'));
/* a read that can't be fixed goes out as the plain line, never as the broken one */
const heldRead = say('Judge', { pick: 'PHX ML', price: -200, note: 'the other side get 3 more days of rest' }, 0, day, oldName);
T('a read the guard can\'t fix goes out as a plain line about the pick', !/the other side get/.test(heldRead) && /PHX|Suns/.test(heldRead), heldRead);
T('…and the log keeps the held read so it can be looked at', guardLog.some(e => e.held.length && /the other side get/.test(e.before)));

/* ── 5 · no method leaves the machine: the guard only removes or swaps in words it was given ── */
const METHOD = /10[, ]?000|simulat|monte carlo|model|calibrat|algorithm|regression|poisson|engine|sample|z-score|sigma|walk-forward/i;
const guarded = [l1, l2, l3, G('Suns are are rolling.'), G('A the line move helps.')];
T('nothing the guard writes names a method', guarded.every(g => !METHOD.test(g.text)));
T('…the guard adds no new number to a read (numbers out ⊆ numbers in)', [['PHX outscore people by -1.3 a game, the other side get outscored by 7.8.', l1], ['SA put up 116.3 a night against a the other side defense allowing 102.1.', l2]].every(([a, g]) => (g.text.match(/\d+(\.\d+)?/g) || []).every(n => a.includes(n))));

/* ── 6 · the app wiring ── */
T('the "every character on it" list hands each call its pick\'s league and game (legs in app.js, the Pick Card in card.js)', /function callsHtml\(calls, x = \{\}\)/.test(app) && /\{ sp: x\.sp, \.\.\.c, game: c\.game \|\| x\.game \|\| '' \}/.test(app) && /voice: \(c, i, x\) => voiceOf\(vOfName\(c\.who\), \{ sp: x\.sp, \.\.\.c, game: c\.game \|\| x\.game \|\| '' \}, i\)/.test(app) && /A\.voice\(c, i, x\)/.test(card));
T('…an against call names its pick in words ("On Jazz ML."), not "On UTAH ML."', /On \$\{esc\(c\.pick \? bigOf\(x\.sp, x\.game, c\.pick\) : 'the other side'\)\}/.test(app));
T('the desk\'s own read (Best 3 paragraphs, take and bullets) goes through the guard too (Pick Card 2.0 in card.js)', /td: \(t, x\) => tidy\(t, x,/.test(app) && /td = t => A\.td\(t, x\)/.test(card) && /map\(t => td\(t\.trim\(\)\)\)/.test(card) && /map\(td\)\.filter\(Boolean\)/.test(card) && /R\.take \? td\(/.test(card));
/* v126 (Dec 11) bumped the voice to v=5 for the Lab's lines: the app and the shell must name the same one, 4 or later */
T('the new voice ships: voice.js?v=4 or later in the app and the shell cache (the same one), under a new shell version', (() => { const a = (app.match(/voice\.js\?v=(\d+)/) || [])[1], w = (sw.match(/voice\.js\?v=(\d+)/) || [])[1]; return +a >= 4 && a === w; })() && +((sw.match(/thedesk-shell-v(\d+)/) || [])[1]) >= 104);
T('desk/app.js stays under its 460,000-byte budget', Buffer.byteLength(app) < 460000, Buffer.byteLength(app));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
