/* ══ HOME FLOORS (Dec 25) · each NBA team's own court, for the 3D court in the pick videos and, if it passes one, the gamecast ══
   Chris, Dec 24: "with basketball use the actual court the home team has… and for nba cup games use the custom floors they use".
   A real home floor carries the home team only: its colors in both keys and on every apron, its city and nickname on the baselines.
   This table holds what sets a floor apart beyond the colors. Built from the clubs' colors and general knowledge of their floors, not
   checked against photos of this season's courts: the wood tones and the two signature floors (Boston's parquet, Milwaukee's cream
   wood) are the parts to correct if a floor differs. NBA Cup nights use a painted floor in the team's color, after the league's 2025
   Cup courts (fully painted, the team's color on the playing surface, a second color in the paint); the Cup's own marks are not drawn.
   floorOf(nickname, { color, alt, city, cup }) → { wood, paint, apron, center, words: [left baseline, right baseline], ink, parquet, painted } */
const WOOD = { natural: ['#c98f55', '#ddaa6d', '#e9bd83'], light: ['#dcb383', '#ead0a6', '#f3dfbd'], dark: ['#9c6a3c', '#b5824f', '#c79762'] };
const SIG = { Celtics: { parquet: true }, Bucks: { wood: 'light' }, Heat: { wood: 'light' }, Spurs: { wood: 'dark' }, Pistons: { wood: 'natural' } };
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(String(h).replace('#', '').padEnd(6, '0').substr(i - 1, 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export function floorOf(nickname, o = {}) { const s = SIG[nickname] || {}, color = o.color || '#1D428A', alt = o.alt || '#FFFFFF', up = x => String(x || '').toUpperCase();
  const words = [up(o.city || nickname), up(nickname)];
  if (o.cup) return { painted: true, wood: [mix(color, '#000000', 0.35), color, mix(color, '#FFFFFF', 0.12)], paint: alt, apron: mix(color, '#000000', 0.45), center: alt, words, ink: o.ink || '#FFFFFF', parquet: false };
  return { painted: false, wood: WOOD[s.wood || 'natural'], paint: color, apron: color, center: mix(color, '#FFFFFF', 0.15), words, ink: o.ink || '#FFFFFF', parquet: !!s.parquet }; }
export const FLOOR_SIG = Object.keys(SIG);
