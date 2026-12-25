/* TheDesk · whose building it is (public app v145) — read by gamecast.js, drawn by arena3d.js and field3d.js.
   Dec 24, 7:57 PM, Chris: "Like with basketball use the actual court the home team has … and for nba cup games use the custom floors they
   use". The floors themselves live in floors.js (the pick videos' own floors); this file only decides which one a game is played on:
   · NBA: the home team's floor, or its Cup floor when ESPN calls the game an NBA Cup game (header.gameNote, "NBA Cup - Group Play")
   · college basketball: a floor in the home school's colors (its real court isn't on file)
   · football: both end zones in the home team's color, its city at one end and its name at the other
   · hockey: center ice and the cap on the boards in the home team's color
   · a neutral site belongs to neither team: the desk's plain court or ice, and each team's own end zone (a bowl paints both)
   The home team's logo at the middle, each end zone's own at both of its ends (v146). Pure: no DOM, no network. */
import { floorOf } from './floors.js?v=1';
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/* words on a color: the team's second color when it reads, else white or near black */
export const inkOn = (bg, alt) => (alt && contrast(bg, alt) >= 3 ? alt : contrast(bg, '#ffffff') >= contrast(bg, '#101820') ? '#ffffff' : '#101820');
const shade = (h, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
/* a color that reads on white ice */
export const onIce = (c, alt) => (contrast(c, '#ffffff') >= 3 ? c : alt && contrast(alt, '#ffffff') >= 3 ? alt : shade(c, 0.5));
/* a shot mark on the ice: near-white team colors (Red Wings white against Canadiens red) go to half tone so they show */
export const markOnIce = c => (contrast(c, '#ffffff') >= 1.5 ? c : shade(c, 0.5));
const up = s => String(s || '').toUpperCase();
/* a long name on two lines, split where the halves are closest in length ("MAPLE / LEAFS") */
const twoLines = s => { const w = s.split(/\s+/); if (w.length < 2) return [s]; let best = 1, gap = 99; for (let i = 1; i < w.length; i++) { const g = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (g < gap) { gap = g; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; };
/* sp, ESPN's summary, the two teams (gamecast.js's shape) → { neutral, cup, where, floor?, ends?, ice? } */
export function houseOf(sp, j, a, h) {
  const H = (j && j.header) || {}, C = (H.competitions || [])[0] || {}, V = ((j && j.gameInfo) || {}).venue || {}, notes = [H.gameNote, ...(C.notes || []).map(n => n && (n.headline || n.text))].filter(Boolean).join(' ');
  const neutral = !!C.neutralSite, cup = sp === 'nba' && /nba cup|in-season tournament/i.test(notes), out = { neutral, cup, where: [V.fullName, neutral ? 'neutral site' : ''].filter(Boolean).join(' · ') };
  const c = h.raw || h.color, c2 = h.raw2, city = up(h.city || h.nick || h.ab), nick = up(h.nick || h.name || h.ab);
  if (sp === 'nba' || sp === 'ncaab') { if (!neutral && h.nick) out.floor = floorOf(h.nick, { color: c, alt: c2, city: h.city || h.nick, cup, ink: inkOn(c, c2) }); }
  else if (sp === 'nfl' || sp === 'ncaaf') { const own = t => ({ ab: t.ab, logo: t.logo || '', color: t.raw || t.color, word: up(t.city || t.nick || t.ab), ink: inkOn(t.raw || t.color, t.raw2) }), e = own(h);
    out.ends = neutral ? { a: own(a), h: e } : { a: { ...e, word: city }, h: { ...e, word: nick } }; }
  else if (sp === 'nhl' && !neutral) out.ice = { color: onIce(c, c2), lines: twoLines(nick) };
  return out;
}
