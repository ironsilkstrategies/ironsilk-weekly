/* Dec 7 · the daily video redrawn in the public app's look (autopilot/look.mjs + motion.mjs), per Chris's ask to take its
   inspiration from the public app with Noah and cite the SRO reports: the app's own colors and type, the guardrails on every
   frame, the slips and stamps on the real board, the same timings (so the music and machine cues still land), nothing blurred
   (blur is what makes a frame slow to draw), and the music credit restyled to match. Real renderer, no network. */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
let pass = 0, fail = 0; const T = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  — ' + String(x ?? '').slice(0, 400))); };
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const Gr = await import(ROOT + '/autopilot/growth.mjs'), M = await import(ROOT + '/autopilot/motion.mjs'), K = await import(ROOT + '/autopilot/look.mjs'), S = await import(ROOT + '/autopilot/soundtrack.mjs');

/* the app's tokens, read from its stylesheet, are the video's */
const css = readFileSync(ROOT + '/desk/app.css', 'utf8'), tok = k => (css.match(new RegExp(`--${k}:(#[0-9A-Fa-f]{6})`)) || [])[1];
const pairs = [['felt', 'felt'], ['lamp', 'lamp'], ['shade', 'shade'], ['slip', 'slip'], ['ink', 'ink'], ['brass', 'brass'], ['foil', 'foil'], ['foil-hi', 'foilHi'], ['win', 'win'], ['loss', 'loss'], ['push', 'push'], ['cream', 'cream']];
const off = pairs.filter(([c, j]) => !tok(c) || tok(c).toUpperCase() !== K.L[j].toUpperCase());
T('the video\'s colors are the public app\'s own: felt, lamp, slip, ink, brass, foil, win/loss/push, cream', off.length === 0, JSON.stringify(off));
const fonts = K.fonts(), fam = n => fonts.filter(f => f.name === n).map(f => f.weight).sort().join();
T('…and its type: Big Shoulders Display and Libre Franklin, from the app\'s own font files, licence alongside', fam(K.DISPLAY) === '700,800,900' && fam(K.TEXT) === '400,500,600,800' && existsSync(ROOT + '/autopilot/fonts/LICENSE.txt'), fam(K.DISPLAY) + ' / ' + fam(K.TEXT));

/* the real board, both kinds */
const NOW = Date.parse('2026-11-19T16:40:00Z');
const call = (v, s, pick, rk) => ({ v, s, pick, price: -110, p: 0.55, r: { lab: 'NFL spread', rk, of: 8 } });
const F = { beta: true, characters: [{ v: 'Judge', name: 'The Judge', chip: 'JUDGE', color: '#f5a524' }, { v: 'H_1', name: 'The Grinder', chip: 'GRINDER', color: '#c0b2ab' }],
  board: { d: '2026-11-19', cast: { Judge: { name: 'The Judge', color: '#f5a524' }, H_1: { name: 'The Grinder' }, Dog: { name: 'The Underdog Spotter', chip: '🐕 DOG', color: '#2dd4bf' } },
    games: [{ sp: 'nfl', game: 'BUF@MIA', start: '2026-11-19T22:00:00Z', st: 'pre', picks: [], calls: { spread: [call('Judge', 'away', 'BUF -3.5', 2), call('H_1', 'away', 'BUF -3.5', 4), call('Dog', 'home', 'MIA +3.5', 1)] } }] } };
const D = Gr.videoSpec(F, NOW, '2026-11-19', {});
const hist = [{ d: '2026-11-18', picks: [{ sp: 'nfl', game: 'BUF@MIA', pick: 'BUF -3.5', hit: true }, { sp: 'nhl', game: 'NSH@MIN', pick: 'Under 5.5', hit: false }, { sp: 'nba', game: 'NY@TOR', pick: 'TOR +3.5', hit: true }] }];
const R = Gr.videoSpec({ beta: false, history: hist }, NOW, '2026-11-19', {});
const words = tree => { const seen = []; (function walk(n) { if (!n) return; if (typeof n === 'string') return seen.push(n); const c = n.props && n.props.children; (Array.isArray(c) ? c : [c]).forEach(walk); })(tree); return seen.join(' | '); };
const styles = tree => { const out = []; (function walk(n) { if (!n || typeof n !== 'object') return; if (n.props && n.props.style) out.push(n.props.style); const c = n.props && n.props.children; (Array.isArray(c) ? c : [c]).forEach(walk); })(tree); return out; };
const mid = (spec, P) => P.parts.map(p => [p.f.k, M.frameAt(p.start + Math.min(2.2, (p.end - p.start) * 0.6), spec, P)]);
await M.still(D, 0.5);   /* loads the fonts, felt and chips once, as renderVideo does */
const PD = M.plan(D), PR = M.plan(R), all = [...mid(D, PD), ...mid(R, PR)];

T('every part of both videos carries the guardrails: 21+, for entertainment, the helpline (SRO No. 3, p.09)', all.every(([, t]) => words(t).includes(K.LEGAL)) && /1-800-MY-RESET/.test(K.LEGAL) && /21\+/.test(K.LEGAL), all.filter(([, t]) => !words(t).includes(K.LEGAL)).map(([k]) => k));
T('…no promises anywhere on screen: no "guaranteed", "lock", "sure thing"', all.every(([, t]) => !/guarantee|\block\b|sure thing|can't lose/i.test(words(t).replace(K.LEGAL, ''))));
T('nothing is blurred (box shadows and filters are what make a frame slow to draw)', all.every(([, t]) => styles(t).every(s => !s.boxShadow && !s.filter)), all.map(([k, t]) => k + ':' + styles(t).filter(s => s.boxShadow || s.filter).length).join());
T('the timings are the old ones, so the music\'s cue sheet still lands where it did (debate about 20 s, 5 parts)', PD.parts.length === 5 && Math.abs(PD.total - (M.INTRO + 3.4 + 3.9 + 3.9 + 3.7 + 4.4)) < 0.01 && M.INTRO === 1.4, PD.total);
const dw = words(M.frameAt(PD.parts[1].start + 2.2, D, PD)), rw = words(M.frameAt(PR.parts[1].start + 2.2, R, PR));
T('a side\'s slip: the voice\'s pick on a real slip, the game and its time, the voice\'s rank', /BUFFALO BILLS BY 4\+/.test(dw) && /Bills at Dolphins/.test(dw) && /SLIP/.test(dw), dw);
T('receipts: each graded slip stamped WIN or LOSS', /WIN/.test(rw) && /LOSS/.test(rw), rw);
const hk = words(M.frameAt(PD.parts[0].start + 2.2, D, PD)), ct = words(M.frameAt(PD.parts.at(-1).end - 0.4, D, PD));
T('the cover turns its sealed slip face up and stamps it SPLIT; the close seals tonight\'s game and stamps NO DELETED SLIPS', /SPLIT/.test(hk) && /NO DELETED SLIPS/.test(ct) && /Open TheDesk/.test(ct), hk + ' // ' + ct);
const px = await M.still(R, PR.parts[1].start + 2); T('a receipts frame renders: 1080×1920 PNG', px && px.slice(1, 4).toString() === 'PNG' && px.readUInt32BE(16) === 1080 && px.readUInt32BE(20) === 1920);

/* the music credit, in the same look */
const cj = JSON.stringify(S.creditTree({ title: 'The Formula', by: S.DEFAULT_BY })), top = +cj.match(/"top":(\d+)/)[1];
T('the music credit wears the app\'s type and brass, sits under the footer and above the cast parade', /"fontFamily":"Franklin"/.test(cj) && /"fontFamily":"Shoulders"/.test(cj) && /C4932A|196,147,42/.test(cj) && top >= 1430 && top <= 1440 && /PRODUCED BY RICKEYTRU/.test(cj), top);
console.log(`${pass} pass / ${fail} fail`); process.exit(fail ? 1 : 0);
