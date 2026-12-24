/* ══ THE NARRATORS (Dec 24 redo): lifelike superfans built from each team's fan culture, not its mascot ══
   Chris, Dec 24: "Those mascots look so horrible… I want them to be 1000000x more realistic, authentic, and cool in looks and style
   like if it was the packers it should've been a cheese head… use the teams nicknames". Each narrator is an original character
   (no logos, team names, real people or official mascots), a photo portrait kept in brand/narrators/<sport>-<TEAM>.jpg, with its
   own free Kokoro voice. A team without a portrait yet falls back to the drawn city mascot (mascots.mjs), so nothing breaks.
   Trademark note: "Cheesehead" and the foam wedge hat are Foamation's marks; the Green Bay narrator uses neither until the
   IronSilk legal team and Harvey clear it. */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DIR = (env = process.env) => env.NARRATOR_DIR || path.join(HERE, '..', 'brand', 'narrators');
export const CAST = {
  'nfl|GB': { name: 'The Dairyland Diehard', from: 'Wisconsin dairy country', voice: 'am_eric', ring: '#F2C94C' },
  'nfl|CHI': { name: 'The Lakefront Grinder', from: 'Chicago lakefront', voice: 'am_michael', ring: '#E8772E' },
  'nba|MIN': { name: 'Wolf Pack Alpha', from: 'the Wolf Pack', voice: 'af_sarah', ring: '#7AC143' },
  'nba|OKC': { name: 'The Loud City Storm Chaser', from: 'Loud City', voice: 'am_liam', ring: '#EF7B3B' }
};
/* the narrator for a team: its portrait and voice when it has one, else null (the caller uses the drawn mascot) */
export function narratorOf(sp, abbr, env = process.env) { const key = `${String(sp || '').toLowerCase()}|${String(abbr || '').toUpperCase()}`, c = CAST[key]; if (!c) return null;
  const file = path.join(DIR(env), `${key.replace('|', '-')}.jpg`); if (!existsSync(file)) return null;
  return { key, ...c, photo: file }; }
