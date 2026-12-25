/* ═══ THE NARRATORS · an original mascot for every team the desk has called (Dec 24) ═════════════════════════════════════
   Dec 24, Chris: "take in every team that we've ever dealt with on the apps mascot to be generated into a custom (yet not exactly the
   same so we don't hit copyright infringements) that speak whatever the video is conveying inside of the video… for starters let's
   use the best 3 picks and have our curated mascot versions of said team to narrate the read of the game".
   The line held here: no team's logo, no team's mascot animal, no team's nickname, no team's color scheme. Each narrator is built
   from the CITY instead (a state bird, a mountain animal, a lake creature…), wears the desk's own colors with one city color, and
   is named for the city ("Mpls Loon", never the team). Teams the curated list doesn't cover get a narrator from the generic shelf,
   chosen by the city's name, so every team the desk has ever called has a voice from day one.
   svg(m, { mouth, blink, look }) draws one pose: mouth 0 (shut) to 1 (wide open), blink 0..1, look −1..1 (eyes left/right).
   Pure functions, no DOM, no network: the video draws them with resvg like the court. */

const r1 = n => Math.round(n * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OUT = '#0B0F14';

/* the curated narrators: sport|abbr → the city's own character. voice is a Kokoro voice (free, runs on the worker), pitch a nudge */
export const CURATED = {
  'nba|MIN': { name: 'Mpls Loon', city: 'Minneapolis', kind: 'loon', c: { main: '#18324A', alt: '#E8F1F8', eye: '#D7263D', pop: '#3FA34D' }, voice: 'am_michael', pitch: 0.97 },
  'nba|DEN': { name: 'Summit Bighorn', city: 'Denver', kind: 'bighorn', c: { main: '#9B7A55', alt: '#EFE2CC', eye: '#2B1B0E', pop: '#5BA4D6', horn: '#C9B48F' }, voice: 'am_fenrir', pitch: 0.93 },
  'nfl|CHI': { name: 'Lakefront Owl', city: 'Chicago', kind: 'owl', c: { main: '#6B4A2E', alt: '#E9D6B8', eye: '#F2A11F', pop: '#4FA3D9' }, voice: 'am_onyx', pitch: 1.0 },
  'nba|OKC': { name: 'Prairie Twister', city: 'Oklahoma City', kind: 'bison', c: { main: '#5A3A22', alt: '#D9B98C', eye: '#1A120A', pop: '#E2603A', horn: '#EDE3D1' }, voice: 'am_eric', pitch: 0.95 },
  'nba|GS': { name: 'Fog City Seal', city: 'San Francisco', kind: 'seal', c: { main: '#7D8C99', alt: '#DCE4EA', eye: '#12181F', pop: '#E05A3A' }, voice: 'am_puck', pitch: 1.03 },
  'nfl|GB': { name: 'Northwoods Badger', city: 'Green Bay', kind: 'badger', c: { main: '#4B4F55', alt: '#F1EDE4', eye: '#0E1114', pop: '#C8423B' }, voice: 'am_adam', pitch: 0.96 },
};
const SHELF = ['owl', 'bighorn', 'loon', 'bison', 'seal', 'badger'];
const POPS = ['#E2603A', '#3FA34D', '#5BA4D6', '#C8423B', '#F2A11F', '#8E6BD8'];
const BASES = [['#3A4651', '#E4E9EE'], ['#6B4A2E', '#E9D6B8'], ['#4B4F55', '#F1EDE4'], ['#18324A', '#E8F1F8'], ['#5A3A22', '#D9B98C']];
const VOICES = ['am_michael', 'am_fenrir', 'am_onyx', 'am_eric', 'am_puck', 'am_adam', 'am_liam', 'am_echo'];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
/* the narrator for a team: curated first, else the generic shelf by city (never by nickname) */
export function mascotOf(sp, abbr, city) {
  const k = `${String(sp || '').toLowerCase()}|${String(abbr || '').toUpperCase()}`; if (CURATED[k]) return { key: k, ...CURATED[k] };
  const c0 = String(city || abbr || 'Desk'), h = hash(c0 + '|' + sp), [main, alt] = BASES[h % BASES.length];
  const kind = SHELF[(h >>> 4) % SHELF.length], word = { owl: 'Owl', bighorn: 'Bighorn', loon: 'Loon', bison: 'Bison', seal: 'Seal', badger: 'Badger' }[kind];
  return { key: k, name: `${c0.split(/\s+/)[0]} ${word}`, city: c0, kind, c: { main, alt, eye: '#14100C', pop: POPS[(h >>> 8) % POPS.length], horn: '#D9C8A6' }, voice: VOICES[(h >>> 12) % VOICES.length], pitch: 0.94 + ((h >>> 16) % 9) / 100, generic: true }; }

/* ── the shared pieces ── */
const eye = (cx, cy, r, m, o) => { const sh = Math.max(0.08, 1 - o.blink), lx = (o.look || 0) * r * 0.28;
  return `<g transform="translate(${cx} ${cy}) scale(1 ${r1(sh * 100) / 100})"><circle r="${r}" fill="#FBFAF6" stroke="${OUT}" stroke-width="5"/>`
    + `<circle cx="${r1(lx)}" cy="2" r="${r1(r * 0.55)}" fill="${m.c.eye}"/><circle cx="${r1(lx)}" cy="2" r="${r1(r * 0.27)}" fill="${OUT}"/>`
    + `<circle cx="${r1(lx - r * 0.2)}" cy="${r1(-r * 0.25)}" r="${r1(r * 0.17)}" fill="#fff"/></g>`; };
const brow = (x, y, w, tilt, col) => `<path d="M${x - w / 2} ${y + tilt}Q${x} ${y - 10} ${x + w / 2} ${y - tilt}" stroke="${col}" stroke-width="11" stroke-linecap="round" fill="none"/>`;
/* the desk's jersey and chain: every narrator works for TheDesk */
const torso = m => `<path d="M58 400C66 320 120 292 200 292C280 292 334 320 342 400Z" fill="#0F1620" stroke="${OUT}" stroke-width="6"/>`
  + `<path d="M150 296L200 340L250 296" fill="none" stroke="#F2C94C" stroke-width="10" stroke-linejoin="round"/>`
  + `<path d="M118 312C140 352 260 352 282 312" fill="none" stroke="#C4932A" stroke-width="6" stroke-dasharray="2 9" stroke-linecap="round"/>`
  + `<circle cx="200" cy="356" r="21" fill="#F2C94C" stroke="${OUT}" stroke-width="5"/><text x="200" y="365" text-anchor="middle" font-family="Archivo" font-weight="900" font-size="24" fill="${OUT}">D</text>`
  + `<path d="M84 392C92 350 116 330 140 322" stroke="${m.c.pop}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M316 392C308 350 284 330 260 322" stroke="${m.c.pop}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
const shine = `<radialGradient id="mshine" cx=".35" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>`;

/* ── the species, each with a mouth that opens ── */
function loon(m, o) { const op = o.mouth, c = m.c;
  return `<path d="M200 52C282 52 318 120 314 196C311 256 272 300 200 302C128 300 89 256 86 196C82 120 118 52 200 52Z" fill="${c.main}" stroke="${OUT}" stroke-width="7"/>`
    + `<path d="M118 250C150 276 250 276 282 250L278 286C246 300 154 300 122 286Z" fill="${c.alt}" stroke="${OUT}" stroke-width="5"/>`
    + [0, 1, 2, 3, 4].map(i => `<rect x="${136 + i * 27}" y="262" width="12" height="18" rx="3" fill="${c.main}"/>`).join('')
    + `<path d="M120 120C150 96 180 104 200 98" stroke="${c.pop}" stroke-width="9" stroke-linecap="round" fill="none" opacity=".75"/>`
    + eye(152, 162, 30, m, o) + eye(248, 162, 30, m, o) + brow(152, 120, 54, 6, OUT) + brow(248, 120, 54, -6, OUT)
    /* the dagger bill, seen head-on: the lower half drops with the voice */
    + (op > 0.08 ? `<path d="M178 ${r1(204 + op * 4)}L222 ${r1(204 + op * 4)}L200 ${r1(250 + op * 40)}Z" fill="#7A1E1C" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>` : '')
    + `<path d="M182 ${r1(206 + op * 18)}L218 ${r1(206 + op * 18)}L200 ${r1(258 + op * 34)}Z" fill="#2C3138" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`
    + `<path d="M170 196L230 196L200 252Z" fill="#1C1F24" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><path d="M186 202L200 208" stroke="#59606B" stroke-width="4" stroke-linecap="round"/>`; }
function bighorn(m, o) { const op = o.mouth, c = m.c;
  const horn = s => `<path d="M${200 + s * 58} 92C${200 + s * 150} 40 ${200 + s * 196} 120 ${200 + s * 176} 196C${200 + s * 160} 250 ${200 + s * 104} 246 ${200 + s * 104} 204C${200 + s * 104} 172 ${200 + s * 140} 168 ${200 + s * 146} 190" fill="none" stroke="${OUT}" stroke-width="40" stroke-linecap="round"/>`
    + `<path d="M${200 + s * 58} 92C${200 + s * 150} 40 ${200 + s * 196} 120 ${200 + s * 176} 196C${200 + s * 160} 250 ${200 + s * 104} 246 ${200 + s * 104} 204C${200 + s * 104} 172 ${200 + s * 140} 168 ${200 + s * 146} 190" fill="none" stroke="${c.horn}" stroke-width="28" stroke-linecap="round"/>`
    + [0.2, 0.4, 0.6, 0.8].map(t => `<circle cx="${r1(200 + s * (90 + 80 * t))}" cy="${r1(70 + 110 * t)}" r="3" fill="${OUT}" opacity=".35"/>`).join('');
  return horn(-1) + horn(1)
    + `<path d="M200 66C262 66 290 120 288 182C286 234 260 286 200 292C140 286 114 234 112 182C110 120 138 66 200 66Z" fill="${c.main}" stroke="${OUT}" stroke-width="7"/>`
    + `<path d="M150 214C150 186 250 186 250 214L246 ${r1(262 + op * 18)}C236 ${r1(290 + op * 14)} 164 ${r1(290 + op * 14)} 154 ${r1(262 + op * 18)}Z" fill="${c.alt}" stroke="${OUT}" stroke-width="6"/>`
    + `<ellipse cx="200" cy="222" rx="24" ry="13" fill="#3A2A1C"/>`
    + `<path d="M168 ${r1(252 + op * 6)}Q200 ${r1(262 + op * 48)} 232 ${r1(252 + op * 6)}" fill="${op > 0.12 ? '#5B1D1A' : 'none'}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>`
    + eye(162, 150, 24, m, o) + eye(238, 150, 24, m, o) + brow(162, 118, 44, 8, OUT) + brow(238, 118, 44, -8, OUT)
    + `<path d="M118 120L84 104L112 150Z" fill="${c.main}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><path d="M282 120L316 104L288 150Z" fill="${c.main}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`; }
function owl(m, o) { const op = o.mouth, c = m.c;
  return `<path d="M104 70L140 112L120 140Z" fill="${c.main}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/><path d="M296 70L260 112L280 140Z" fill="${c.main}" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>`
    + `<path d="M200 76C286 76 320 140 316 200C312 262 270 300 200 302C130 300 88 262 84 200C80 140 114 76 200 76Z" fill="${c.main}" stroke="${OUT}" stroke-width="7"/>`
    + `<path d="M200 118C160 96 104 120 112 178C118 222 168 230 200 206C232 230 282 222 288 178C296 120 240 96 200 118Z" fill="${c.alt}" stroke="${OUT}" stroke-width="5"/>`
    + [0, 1, 2].map(i => `<path d="M${150 + i * 50} ${262 - (i === 1 ? 6 : 0)}q14 12 28 0" stroke="${OUT}" stroke-width="4" fill="none" opacity=".45"/>`).join('')
    + eye(156, 166, 34, m, o) + eye(244, 166, 34, m, o) + brow(156, 118, 60, 10, OUT) + brow(244, 118, 60, -10, OUT)
    + `<path d="M182 206L218 206L200 ${r1(236 - op * 4)}Z" fill="#F2B43A" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>`
    + (op > 0.1 ? `<path d="M186 ${r1(214)}L214 214L200 ${r1(224 + op * 26)}Z" fill="#5B1D1A" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>` : '')
    + `<path d="M188 ${r1(216 + op * 22)}L212 ${r1(216 + op * 22)}L200 ${r1(232 + op * 26)}Z" fill="#E09A28" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>`; }
function bison(m, o) { const op = o.mouth, c = m.c;
  return `<path d="M96 132C60 120 52 84 70 70C74 100 96 108 124 112Z" fill="${c.horn}" stroke="${OUT}" stroke-width="6"/><path d="M304 132C340 120 348 84 330 70C326 100 304 108 276 112Z" fill="${c.horn}" stroke="${OUT}" stroke-width="6"/>`
    + `<path d="M200 60C290 60 322 120 318 186C314 248 270 300 200 302C130 300 86 248 82 186C78 120 110 60 200 60Z" fill="${c.main}" stroke="${OUT}" stroke-width="7"/>`
    + `<path d="M120 96C150 54 250 54 280 96C256 84 236 96 226 108C214 90 186 90 174 108C164 96 144 84 120 96Z" fill="#3A2414" stroke="${OUT}" stroke-width="5"/>`
    + `<path d="M144 206C144 176 256 176 256 206L250 ${r1(262 + op * 16)}C238 ${r1(288 + op * 14)} 162 ${r1(288 + op * 14)} 150 ${r1(262 + op * 16)}Z" fill="${c.alt}" stroke="${OUT}" stroke-width="6"/>`
    + `<ellipse cx="176" cy="218" rx="10" ry="8" fill="#2A1A10"/><ellipse cx="224" cy="218" rx="10" ry="8" fill="#2A1A10"/>`
    + `<path d="M168 ${r1(250 + op * 6)}Q200 ${r1(258 + op * 48)} 232 ${r1(250 + op * 6)}" fill="${op > 0.12 ? '#5B1D1A' : 'none'}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>`
    + eye(160, 150, 24, m, o) + eye(240, 150, 24, m, o) + brow(160, 120, 46, 8, OUT) + brow(240, 120, 46, -8, OUT)
    + `<path d="M150 296C170 320 230 320 250 296" stroke="#3A2414" stroke-width="16" fill="none" stroke-linecap="round"/>`; }
function seal(m, o) { const op = o.mouth, c = m.c;
  return `<path d="M200 64C280 64 318 126 316 194C314 258 268 302 200 302C132 302 86 258 84 194C82 126 120 64 200 64Z" fill="${c.main}" stroke="${OUT}" stroke-width="7"/>`
    + `<ellipse cx="200" cy="232" rx="66" ry="${r1(44 + op * 12)}" fill="${c.alt}" stroke="${OUT}" stroke-width="5"/>`
    + `<path d="M182 206Q200 194 218 206Q200 226 182 206Z" fill="#12181F"/>`
    + [-1, 1].map(s => [0, 1, 2].map(i => `<path d="M${200 + s * 40} ${222 + i * 10}L${200 + s * 100} ${214 + i * 12}" stroke="${OUT}" stroke-width="3" opacity=".55"/>`).join('')).join('')
    + `<path d="M176 ${r1(244 + op * 4)}Q200 ${r1(250 + op * 46)} 224 ${r1(244 + op * 4)}" fill="${op > 0.1 ? '#5B1D1A' : 'none'}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>`
    + eye(158, 152, 30, m, o) + eye(242, 152, 30, m, o) + brow(158, 112, 50, 6, OUT) + brow(242, 112, 50, -6, OUT)
    + `<path d="M120 92C140 70 170 68 190 74" stroke="${c.pop}" stroke-width="9" stroke-linecap="round" fill="none" opacity=".7"/>`; }
function badger(m, o) { const op = o.mouth, c = m.c;
  return `<circle cx="112" cy="104" r="30" fill="${c.main}" stroke="${OUT}" stroke-width="6"/><circle cx="288" cy="104" r="30" fill="${c.main}" stroke="${OUT}" stroke-width="6"/>`
    + `<path d="M200 70C282 70 316 130 314 192C312 254 268 300 200 302C132 300 88 254 86 192C84 130 118 70 200 70Z" fill="${c.main}" stroke="${OUT}" stroke-width="7"/>`
    + `<path d="M186 72C186 140 182 190 164 236C184 258 216 258 236 236C218 190 214 140 214 72Z" fill="${c.alt}" stroke="${OUT}" stroke-width="5"/>`
    + `<path d="M124 150C140 120 160 120 172 150" fill="none" stroke="${c.alt}" stroke-width="14" stroke-linecap="round"/><path d="M228 150C240 120 260 120 276 150" fill="none" stroke="${c.alt}" stroke-width="14" stroke-linecap="round"/>`
    + `<ellipse cx="200" cy="232" rx="20" ry="12" fill="#14171B"/>`
    + `<path d="M170 ${r1(258 + op * 4)}Q200 ${r1(264 + op * 46)} 230 ${r1(258 + op * 4)}" fill="${op > 0.1 ? '#5B1D1A' : 'none'}" stroke="${OUT}" stroke-width="6" stroke-linecap="round"/>`
    + eye(140, 176, 22, m, o) + eye(260, 176, 22, m, o) + brow(140, 146, 40, 6, OUT) + brow(260, 146, 40, -6, OUT); }
const KIND = { loon, bighorn, owl, bison, seal, badger };

/* one pose. Head bobs a touch with the voice (bob −1..1) */
export function svg(m, o = {}) { const p = { mouth: Math.max(0, Math.min(1, +o.mouth || 0)), blink: +o.blink || 0, look: +o.look || 0 }, f = KIND[m.kind] || owl;
  const tilt = (o.bob || 0) * 3, lift = -(o.bob || 0) * 4 - p.mouth * 3;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><defs>${shine}</defs>${torso(m)}`
    + `<g transform="translate(0 ${r1(lift)}) rotate(${r1(tilt)} 200 300)">${f(m, p)}<path d="M200 60C290 60 322 120 318 186C314 248 270 300 200 302C130 300 86 248 82 186C78 120 110 60 200 60Z" fill="url(#mshine)" pointer-events="none"/></g></svg>`; }
/* the nameplate words: "MPLS LOON · MINNEAPOLIS" */
export const plate = m => `${esc(m.name).toUpperCase()} · ${esc(m.city).toUpperCase()}`;
