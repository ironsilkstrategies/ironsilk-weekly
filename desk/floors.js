/* ══ HOME FLOORS AND CUP FLOORS (Dec 25) · each NBA team's own court, for the 3D court in the pick videos and, if it passes one, the gamecast ══
   Chris, Dec 24: "with basketball use the actual court the home team has… and for nba cup games use the custom floors they use".
   HOME: this season's (2026-27) main floors. Checked against photos: Hawks, Celtics, Nets, Hornets, Bulls, Cavaliers (Basketball Jersey
   Archive's 2026-27 courts page). Checked against a written description: Timberwolves, Rockets, Nuggets, Raptors (Basketball Jersey Archive,
   "Four NBA Teams Reveal New Core Courts for 2026-27", Oct 20, 2026). The other twenty are built from the club's colors and general
   knowledge of its floor and are the ones to correct (mark: chk false).
   CUP: this season's Emirates NBA Cup floors, all thirty read from the league's own court pictures (nba.com, "NBA unveils all 30 team
   courts for Emirates NBA Cup 2026", Oct 13, 2026): the playing surface and border colors sampled from each picture, the wordmark on
   both baselines as printed. The Cup's own marks (the trophy, its name) are not drawn; gold accents stand where the trophy and flames are.
   floorOf(nickname, { color, alt, city, cup, ink }) → { wood, paint, apron, center, words: [left, right], ink, parquet, herring, painted, gold, chk } */
const WOOD = { natural: ['#c98f55', '#ddaa6d', '#e9bd83'], light: ['#dcb383', '#ead0a6', '#f3dfbd'], dark: ['#9c6a3c', '#b5824f', '#c79762'], gray: ['#7d7a74', '#8f8b84', '#a19c94'] };
/* nickname: [wood, paint, apron, left words, right words, ink, extra] */
const HOME = {
  Hawks: ['light', '#C8102E', '#141414', 'HAWKS', 'HAWKS', '#FDB927', { chk: 1 }],
  Celtics: ['natural', '#007A33', '#007A33', 'BOSTON CELTICS', 'BOSTON CELTICS', '#FFFFFF', { chk: 1, parquet: 1 }],
  Nets: ['gray', '#5F5C57', '#141414', 'BROOKLYN NETS', 'BROOKLYN NETS', '#FFFFFF', { chk: 1 }],
  Hornets: ['natural', '#00788C', '#00788C', 'HORNETS', 'HORNETS', '#FFFFFF', { chk: 1, herring: 1 }],
  Bulls: ['light', '#CE1141', '#141414', 'CHICAGO BULLS', 'CHICAGO BULLS', '#FFFFFF', { chk: 1 }],
  Cavaliers: ['light', '#860038', '#860038', 'CLEVELAND', 'CAVALIERS', '#FDBB30', { chk: 1 }],
  Timberwolves: ['natural', '#8C9196', '#0C2340', 'TIMBERWOLVES', 'TIMBERWOLVES', '#78BE20', { chk: 1 }],
  Rockets: ['natural', '#CE1141', '#CE1141', 'HOUSTON', 'ROCKETS', '#FFFFFF', { chk: 1 }],
  Nuggets: ['natural', '#0E2240', '#c98f55', 'DENVER', 'NUGGETS', '#0E2240', { chk: 1, darkArcs: 1 }],
  Raptors: ['natural', '#CE1141', '#CE1141', 'TORONTO', 'RAPTORS', '#FFFFFF', { chk: 1, darkArcs: 1 }],
  Mavericks: ['natural', '#00538C', '#002B5E', 'DALLAS', 'MAVERICKS', '#FFFFFF'],
  Pistons: ['natural', '#1D42BA', '#C8102E', 'DETROIT', 'PISTONS', '#FFFFFF'], Warriors: ['natural', '#1D428A', '#1D428A', 'GOLDEN STATE', 'WARRIORS', '#FFC72C'],
  Pacers: ['natural', '#002D62', '#002D62', 'INDIANA', 'PACERS', '#FDBB30'], Clippers: ['natural', '#1D428A', '#0C2340', 'LOS ANGELES', 'CLIPPERS', '#FFFFFF'],
  Lakers: ['natural', '#552583', '#552583', 'LOS ANGELES', 'LAKERS', '#FDB927'], Grizzlies: ['natural', '#12173F', '#12173F', 'MEMPHIS', 'GRIZZLIES', '#5D76A9'],
  Heat: ['light', '#98002E', '#141414', 'MIAMI', 'HEAT', '#FFFFFF'], Bucks: ['light', '#00471B', '#00471B', 'MILWAUKEE', 'BUCKS', '#EEE1C6'],
  Pelicans: ['natural', '#0C2340', '#0C2340', 'NEW ORLEANS', 'PELICANS', '#B4975A'], Knicks: ['natural', '#006BB6', '#006BB6', 'NEW YORK', 'KNICKS', '#F58426'],
  Thunder: ['natural', '#007AC1', '#002D62', 'OKLAHOMA CITY', 'THUNDER', '#FFFFFF'], Magic: ['natural', '#0077C0', '#141414', 'ORLANDO', 'MAGIC', '#FFFFFF'],
  '76ers': ['natural', '#006BB6', '#006BB6', 'PHILADELPHIA', '76ERS', '#FFFFFF'], Suns: ['natural', '#1D1160', '#141414', 'PHOENIX', 'SUNS', '#E56020'],
  'Trail Blazers': ['natural', '#C8102E', '#141414', 'PORTLAND', 'TRAIL BLAZERS', '#FFFFFF'], Kings: ['natural', '#5A2D81', '#141414', 'SACRAMENTO', 'KINGS', '#FFFFFF'],
  Spurs: ['dark', '#3A3F44', '#141414', 'SAN ANTONIO', 'SPURS', '#C4CED4'], Jazz: ['natural', '#3E2680', '#141414', 'UTAH', 'JAZZ', '#FFFFFF'],
  Wizards: ['natural', '#002B5C', '#C8102E', 'WASHINGTON', 'WIZARDS', '#FFFFFF']
};
/* nickname: [playing surface, border, wordmark on both baselines] — sampled from the league's 2026 Cup court pictures */
const CUP = { Hawks: ['#D23443', '#FCCD05', 'HAWKS'], Celtics: ['#17745A', '#707070', 'BOSTON'], Nets: ['#AAAFB2', '#363B35', 'BROOKLYN'], Hornets: ['#198698', '#9CA0A3', 'CHARLOTTE'],
  Bulls: ['#D23644', '#6E7271', 'CHICAGO'], Cavaliers: ['#7E384D', '#BD995F', 'CLEVELAND'], Mavericks: ['#1861BC', '#1C252C', 'DALLAS'], Nuggets: ['#963846', '#FCCD05', 'DENVER'],
  Pistons: ['#325593', '#CF202D', 'PISTONS'], Warriors: ['#ABAFB2', '#1F4488', 'GOLDEN STATE'], Rockets: ['#D23642', '#363B35', 'HOUSTON'], Pacers: ['#203854', '#DBD547', 'INDIANA'],
  Clippers: ['#0C2541', '#4889CB', 'LOS ANGELES'], Lakers: ['#FED12D', '#231F20', 'LOS ANGELES'], Grizzlies: ['#7B7E7E', '#09243F', 'MEMPHIS'], Heat: ['#FDBE6A', '#231F20', 'HEAT'],
  Bucks: ['#40624A', '#DCCAA2', 'MILWAUKEE'], Timberwolves: ['#ABAFB2', '#1F4488', 'MINNESOTA'], Pelicans: ['#203852', '#CFB083', 'CRESCENT CITY'], Knicks: ['#335695', '#F2682A', 'NEW YORK'],
  Thunder: ['#1D334C', '#0170B7', 'OKLAHOMA CITY'], Magic: ['#ABAFB2', '#024FB7', 'ORLANDO'], '76ers': ['#335795', '#09243F', 'PHILADELPHIA'], Suns: ['#D37043', '#221648', 'PHOENIX'],
  'Trail Blazers': ['#7B7F7E', '#231F20', 'TRAIL BLAZERS'], Kings: ['#7B7D77', '#362269', 'SACRAMENTO'], Spurs: ['#494E48', '#231F20', 'SAN ANTONIO'], Raptors: ['#A6A9AC', '#CF2031', 'TORONTO'],
  Jazz: ['#362369', '#7CA1D5', 'UTAH JAZZ'], Wizards: ['#D23542', '#9CA0A3', 'WASHINGTON'] };
const mix = (a, b, t) => { const p = h => [0, 2, 4].map(i => parseInt(String(h).replace('#', '').padEnd(6, '0').substr(i, 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = [0, 2, 4].map(i => parseInt(String(h).replace('#', '').padEnd(6, '0').substr(i, 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const readOn = bg => lum(bg) > 0.4 ? '#141414' : '#FFFFFF';
export function floorOf(nickname, o = {}) { const up = x => String(x || '').toUpperCase(), color = o.color || '#1D428A';
  if (o.cup) { const c = CUP[nickname]; const surf = c ? c[0] : color, edge = c ? c[1] : mix(color, '#000000', 0.45), w = c ? c[2] : up(o.city || nickname);
    return { painted: true, wood: [mix(surf, '#000000', 0.22), surf, mix(surf, '#FFFFFF', 0.1)], paint: mix(surf, '#000000', 0.18), apron: edge, center: mix(surf, '#000000', 0.12), words: [w, w], ink: readOn(edge), cink: readOn(mix(surf, '#000000', 0.12)), gold: '#D4A93A', chk: !!c }; }
  const h = HOME[nickname]; if (!h) return { painted: false, wood: WOOD.natural, paint: color, apron: color, center: mix(color, '#FFFFFF', 0.15), words: [up(o.city || nickname), up(nickname)], ink: o.ink || '#FFFFFF', cink: readOn(mix(color, '#FFFFFF', 0.15)), chk: false };
  const x = h[6] || {}; return { painted: false, wood: WOOD[h[0]] || WOOD.natural, paint: h[1], apron: h[2], center: h[1], words: [h[3], h[4]], ink: h[5], cink: readOn(h[1]), ring: h[5], parquet: !!x.parquet, herring: !!x.herring, darkArcs: !!x.darkArcs, chk: !!x.chk }; }
export const FLOOR_CHECKED = { home: Object.keys(HOME).filter(k => HOME[k] && (HOME[k][6] || {}).chk), cup: Object.keys(CUP) };
