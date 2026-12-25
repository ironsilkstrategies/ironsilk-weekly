/* ══ THE NARRATORS (Dec 25): Chris's TheDesk Mascot Universe Character Catalog ══
   94 original characters (a species twist on each club, team colors, streetwear, no logos or official mascots), cut from his catalog
   sheets into brand/narrators/<ID>.jpg (IDs from the registry, e.g. NBA_OKLAHOMA_CITY_THUNDER) with /home/user/scripts/cutcat.py,
   each with its own free Kokoro voice. A team without a portrait falls back to the drawn city mascot (mascots.mjs), so nothing breaks. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DIR = (env = process.env) => env.NARRATOR_DIR || path.join(HERE, '..', 'brand', 'narrators');
/* the registry: all 94 NFL/NBA/NHL clubs from Chris's master roster (brand/narrators/registry.json), each with its official name and
   nickname kept apart from TheDesk's own alias, voice and portrait path */
let REG = null;
export function registry(env = process.env) { if (REG) return REG; try { REG = JSON.parse(readFileSync(path.join(DIR(env), 'registry.json'), 'utf8')); } catch (e) { REG = { teams: [] }; } return REG; }
const RING = { 'NFL_GREEN_BAY_PACKERS': '#F2C94C', 'NFL_CHICAGO_BEARS': '#E8772E', 'NBA_MINNESOTA_TIMBERWOLVES': '#7AC143', 'NBA_OKLAHOMA_CITY_THUNDER': '#EF7B3B' };
/* the narrator for a team (by league and nickname, e.g. nba + "Thunder"): its portrait and voice when the portrait exists, else
   null (the caller uses the drawn mascot) */
export function narratorOf(sp, nickname, env = process.env) { const lg = String(sp || '').toUpperCase(), nk = String(nickname || '').toLowerCase();
  const t = registry(env).teams.find(x => x.league === lg && x.nickname.toLowerCase() === nk); if (!t || !t.alias) return null;
  const file = path.join(DIR(env), `${t.id}.jpg`); if (!existsSync(file)) return null;
  return { key: t.id, name: t.alias, voice: t.voice || 'am_michael', ring: RING[t.id] || '#F2C94C', franchise: t.franchise, photo: file, mouth: Array.isArray(t.mouth) ? t.mouth : null, pitch: +t.pitch || 0.85 }; }
/* a club's own colors from the registry (Dec 25): { color, alt } by league and nickname, or null (colleges use the feed's) */
export function dressOf(sp, nickname, env = process.env) { const lg = String(sp || '').toUpperCase(), nk = String(nickname || '').toLowerCase();
  const t = registry(env).teams.find(x => x.league === lg && x.nickname.toLowerCase() === nk); return t && Array.isArray(t.colors) ? { color: t.colors[0], alt: t.colors[1], word: t.nickname } : null; }
