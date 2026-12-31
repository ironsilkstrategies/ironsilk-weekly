/* TheDesk · the floor the public app draws (Dec 31, clean.js LOGOS_OFF). The machine's gamecast keeps house.js as it is; the app's own copy
   (gamecast-app.js) reads this one: the same building, end zones and ice, with no team logo and no floor taken from a team's or the
   league's court. A basketball floor is plain wood with the home team's color and its city and name in the desk's own lettering. */
import { houseOf as real, inkOn } from './house.js?v=2';
import { floorOf } from './floors.js?v=1';
export { markOnIce } from './house.js?v=2';
const up = s => String(s || '').toUpperCase();
export function houseOf(sp, j, a, h) { const o = real(sp, j, { ...a, logo: '' }, { ...h, logo: '' }), c = h.raw || h.color;
  if (o.floor) o.floor = { ...floorOf('', { color: c, ink: inkOn(c, h.raw2) }), words: [up(h.city || h.nick), up(h.nick)] };
  return { ...o, cup: false }; }
