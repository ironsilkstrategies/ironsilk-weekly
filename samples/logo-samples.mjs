/* Dec 25 · logo samples, run on the Actions runner (the feed's logo host is reachable there): real team logos on the floors, for Chris
   to see before READS_LOGOS goes on for the live robot. Writes samples/out/*.mp4 and samples/out/stages/*.png. Not part of the robot. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { SPEC } from './spec.mjs';
const req = createRequire(new URL('../autopilot/', import.meta.url)); const R = req('@resvg/resvg-js');
const Rc = await import('../autopilot/readcast.mjs');
const OUT = new URL('./out/', import.meta.url).pathname; mkdirSync(OUT + 'stages', { recursive: true });
const J = async u => (await fetch(u)).json();
const lg = async (sp, lg_) => { const j = await J(`https://site.api.espn.com/apis/site/v2/sports/${sp}/${lg_}/teams`), m = {};
  for (const x of j.sports[0].leagues[0].teams) { const t = x.team; m[t.abbreviation] = { ab: t.abbreviation, name: t.name, short: t.location, city: t.location, color: '#' + t.color, alt: '#' + (t.alternateColor || 'ffffff'), logo: (t.logos || [])[0]?.href || '' }; } return m; };
const NBA = await lg('basketball', 'nba'), NFL = await lg('football', 'nfl'), NHL = await lg('hockey', 'nhl');
const fix = { GS: 'GSW', NY: 'NYK', SA: 'SAS', NO: 'NOP', UTAH: 'UTA', WSH: 'WAS' };
const look = (M, a) => M[a] || M[fix[a]] || null;
const withLogo = (r, M) => { const A = look(M, r.away.ab), H = look(M, r.home.ab);
  return { ...r, away: { ...r.away, ...(A ? { logo: A.logo, color: A.color, alt: A.alt } : {}) }, home: { ...r.home, ...(H ? { logo: H.logo, color: H.color, alt: H.alt } : {}) } }; };
const base = SPEC.reads[0], ABS = Object.keys(NBA);
for (const a of ABS) { const H = NBA[a], v = ABS.find(x => x !== a), A = NBA[v];
  for (const cup of [false, true]) { const r = { ...base, game: `${v}@${a}`, cup, away: { ab: v, name: A.name, short: A.short, city: A.city, color: A.color, alt: A.alt, logo: A.logo }, home: { ab: a, name: H.name, short: H.short, city: H.city, color: H.color, alt: H.alt, logo: H.logo } };
    const st = await Rc.stageOf(r, R); writeFileSync(`${OUT}stages/${cup ? 'cup' : 'home'}_${H.name.replace(/\s+/g, '_')}.png`, Buffer.from(st.src.split(',')[1], 'base64')); } }
const nhl = { ...base, sp: 'nhl', game: 'CHI@MIN', away: { ab: 'CHI', name: 'Blackhawks', short: 'Chicago', city: 'Chicago' }, home: { ab: 'MIN', name: 'Wild', short: 'Minnesota', city: 'Saint Paul' }, venue: 'Grand Casino Arena', city: 'Saint Paul', pick: 'Under 5.5', price: -115,
  how: 'Both teams are missing scorers, and the Sim takes a goal off the total', why: ['The Sim\'s final is Wild 3, Blackhawks 2', 'Five of the last six meetings went under'] };
for (const [sp, M, r] of [['nfl', NFL, SPEC.reads[2]], ['nhl', NHL, nhl]]) { const st = await Rc.stageOf(withLogo(r, M), R); writeFileSync(`${OUT}stages/${sp}_${r.home.name}.png`, Buffer.from(st.src.split(',')[1], 'base64')); }
console.log('stages done'); if (process.env.STAGES_ONLY) process.exit(0);
const vids = [['Thunder at Timberwolves (home floor, logos)', withLogo(SPEC.reads[0], NBA)], ['Thunder at Timberwolves (NBA Cup floor, logos)', { ...withLogo(SPEC.reads[0], NBA), cup: true }],
  ['Packers at Bears (end zones, logos)', withLogo(SPEC.reads[2], NFL)], ['Blackhawks at Wild (rink, logos)', withLogo(nhl, NHL)]];
for (const [name, r] of vids) { try { const out = await Rc.render({ ...SPEC, reads: [r], hook: ['PICK', 'BY', 'PICK.'], sub: 'Who, what, when, where and why.' }, { sample: true, workers: 4 });
  if (out) { writeFileSync(`${OUT}Read sample v7 - ${name}.mp4`, out.mp4); console.log('made', name, out.len); } else console.log('no video', name); } catch (e) { console.log('failed', name, e.message); } }
