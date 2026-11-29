/* TheDesk · the insignia (v93, Nov 29, Chris on the Cast page: "I think those should be 4k dope designs that Noah curates").
   Noah's call: every voice is a chip on the table. Each character's tag is a die-struck clay chip in its own color: six edge
   inserts, a foil ring with milled teeth, a deep inlay, and its own mark struck in foil (the Judge's gavel, the Coach's play,
   the Oracle's ball…). All vector, so it's sharp at any size. An heir's chip is split in its two parents' colors, like its crest.
   insignia(c, big) returns the tag's markup: the chip (decorative) and the call sign as real text. */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const hex = c => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c) : /^#[0-9a-f]{3}$/i.test(String(c || '')) ? '#' + String(c).slice(1).replace(/./g, x => x + x) : '#F2D067');
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(hex(a)), B = p(hex(b));
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
/* a gear, drawn once: teeth and a hole (even-odd) */
const gear = (() => { const n = 8, ro = 10.6, ri = 8.1, h = 3.3, P = []; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2 - Math.PI / 2, r = i % 4 < 2 ? ro : ri;
  P.push((i ? 'L' : 'M') + (12 + r * Math.cos(a)).toFixed(2) + ' ' + (12 + r * Math.sin(a)).toFixed(2)); }
  return `<path fill-rule="evenodd" stroke="none" d="${P.join(' ')}Z M${12 + h} 12 A${h} ${h} 0 1 0 ${12 - h} 12 A${h} ${h} 0 1 0 ${12 + h} 12Z"/>`; })();
/* the marks, on a 24-unit grid. Shapes with stroke="none" take the foil fill; fill="none" ones take the foil stroke. k: cut-outs
   drawn in the inlay's own color after the foil. */
const S = 'fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const MARK = {
  sim: { g: `<ellipse ${S} stroke-width="1.6" cx="12" cy="12" rx="10.4" ry="4.4" transform="rotate(-28 12 12)"/><ellipse ${S} stroke-width="1.6" cx="12" cy="12" rx="10.4" ry="4.4" transform="rotate(28 12 12)"/><path stroke="none" d="M12 6.6L13.3 10.3L17.1 10.4L14.1 12.8L15.2 16.5L12 14.3L8.8 16.5L9.9 12.8L6.9 10.4L10.7 10.3Z"/><circle stroke="none" cx="21" cy="7.2" r="1.5"/>` },
  gavel: { g: `<g transform="rotate(-45 10.5 9)" stroke="none"><rect x="4.6" y="6" width="11.8" height="6" rx="1.4"/><rect x="3" y="5.2" width="2.4" height="7.6" rx=".9"/><rect x="15.6" y="5.2" width="2.4" height="7.6" rx=".9"/></g><path ${S} stroke-width="2.6" d="M11.6 10.1L19.2 17.7"/><rect stroke="none" x="2.6" y="18.4" width="10.4" height="3" rx="1.2"/>` },
  play: { g: `<path ${S} stroke-width="2.4" d="M3.2 3.4L9.4 9.6M9.4 3.4L3.2 9.6"/><circle ${S} stroke-width="2.4" cx="17.3" cy="17.1" r="3.9"/><path ${S} stroke-width="2" d="M6.3 13.2C6.5 17.8 9.5 20.2 12.6 19.4"/><path ${S} stroke-width="2" d="M10.4 17L12.8 19.3L10.6 21.6"/>` },
  tally: { g: `<path ${S} d="M5.6 4.6V19.4M9.4 4.6V19.4M13.2 4.6V19.4M17 4.6V19.4"/><path ${S} stroke-width="2.4" d="M2.8 16.6L21.2 7.4"/>` },
  orb: { g: `<circle ${S} stroke-width="2" cx="12" cy="10.2" r="7.4"/><path ${S} stroke-width="1.3" d="M7.6 8.4C8.2 6.6 9.6 5.4 11.4 5"/><path stroke="none" d="M14.4 9.4l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/><path stroke="none" d="M6.4 21.4H17.6L15.6 17.6H8.4Z"/>` },
  out: { g: `<circle ${S} stroke-width="1.6" cx="12" cy="12" r="9.4"/><path ${S} stroke-width="1.4" d="M12 2.6V4.7M21.4 12H19.3M12 21.4V19.3M2.6 12H4.7"/><g transform="rotate(38 12 12)"><path stroke="none" d="M12 4.4L14.7 12H9.3Z"/><path ${S} stroke-width="1.3" d="M9.3 12H14.7L12 19.6Z"/></g>`, k: `<circle cx="12" cy="12" r="1.25"/>` },
  glass: { g: `<rect stroke="none" x="4.8" y="2.6" width="14.4" height="2.4" rx="1"/><rect stroke="none" x="4.8" y="19" width="14.4" height="2.4" rx="1"/><path ${S} stroke-width="1.7" d="M7 5C7 9.6 10.8 10.6 10.8 12C10.8 13.4 7 14.4 7 19M17 5C17 9.6 13.2 10.6 13.2 12C13.2 13.4 17 14.4 17 19"/><path stroke="none" d="M8.8 7.6H15.2C14.5 9.3 12.6 10.2 12 11C11.4 10.2 9.5 9.3 8.8 7.6Z"/><path stroke="none" d="M8.3 19C8.9 16.7 11.2 15.7 12 14.7C12.8 15.7 15.1 16.7 15.7 19Z"/>` },
  crowd: { g: `<circle stroke="none" cx="6.2" cy="8.2" r="2.6"/><path stroke="none" d="M1.4 18C1.4 14.1 3.6 12 6.2 12S11 14.1 11 18Z"/><circle stroke="none" cx="17.8" cy="8.2" r="2.6"/><path stroke="none" d="M13 18C13 14.1 15.2 12 17.8 12S22.6 14.1 22.6 18Z"/>`,
    k: `<circle cx="12" cy="9.6" r="4.4"/><path d="M4.4 22.4C4.4 16.6 7.6 12.4 12 12.4S19.6 16.6 19.6 22.4Z"/>`, f: `<circle stroke="none" cx="12" cy="9.6" r="3.2"/><path stroke="none" d="M5.8 21.2C5.8 16.4 8.6 13.8 12 13.8S18.2 16.4 18.2 21.2Z"/>` },
  bolt: { g: `<path stroke="none" d="M13.8 2.2L5.2 13.4H11.2L9.6 21.8L18.8 9.8H12.6Z"/>` },
  dog: { g: `<path stroke="none" d="M7.4 6.4C7.4 4.9 8.7 3.7 10.4 3.8L13.6 4.1C14.7 4.2 15.5 4.9 16 5.9L17.1 8.3L20.6 9.5C21.6 9.8 22.1 10.9 21.7 11.9L21.2 13.1C20.9 13.8 20.2 14.2 19.4 14.1L16.5 13.8C16 16 14.7 17.5 12.9 18.2V21H7.2V17.6C6 16.4 5.4 14.6 5.6 12.6Z"/><path stroke="none" d="M8 5.6C5.8 5.9 4.1 8.1 4.3 11.2C4.4 12.9 5.3 14.2 6.6 14.4C7.8 12.2 8.9 9.6 9.3 6.8Z"/>`,
    k: `<circle cx="14.4" cy="8.4" r="1"/><circle cx="21" cy="11.4" r=".95"/><path d="M8.4 6.4C7.8 9.4 7 11.8 6.2 13.4" fill="none" stroke-width=".9" stroke-linecap="round"/>` },
  spy: { g: `<g transform="rotate(-30 12 11)" stroke="none"><rect x="1.4" y="8.2" width="6.4" height="5.6" rx="1.1"/><rect x="7.4" y="8.9" width="7.2" height="4.2" rx=".8"/><rect x="14.2" y="9.5" width="8" height="3" rx=".7"/></g><path ${S} stroke-width="1.7" d="M11.4 13.4L7.6 21.4M12.6 13.4L16.4 21.4M12 13.4V20.6"/>`,
    k: `<path d="M3.1 10.4L4.6 13" fill="none" stroke-width="1" stroke-linecap="round" transform="rotate(-30 12 11)"/>` },
  gear: { g: gear },
  lock: { g: `<path ${S} stroke-width="2.6" d="M7.8 11V8.3C7.8 5.7 9.7 3.6 12 3.6S16.2 5.7 16.2 8.3V11"/><rect stroke="none" x="4.8" y="10.4" width="14.4" height="10.8" rx="2.2"/>`, k: `<circle cx="12" cy="14.6" r="1.7"/><rect x="11.2" y="15.2" width="1.6" height="3.6" rx=".6"/>` },
  bank: { g: `<path stroke="none" d="M2.4 8.4L12 2.8L21.6 8.4Z"/><rect stroke="none" x="3.4" y="9.2" width="17.2" height="1.8" rx=".4"/><g stroke="none"><rect x="4.9" y="11.8" width="2.4" height="6.6" rx=".3"/><rect x="9" y="11.8" width="2.4" height="6.6" rx=".3"/><rect x="12.6" y="11.8" width="2.4" height="6.6" rx=".3"/><rect x="16.7" y="11.8" width="2.4" height="6.6" rx=".3"/></g><rect stroke="none" x="3" y="19.1" width="18" height="1.8" rx=".4"/><rect stroke="none" x="1.8" y="21.4" width="20.4" height="1.4" rx=".4"/>`,
    k: `<circle cx="12" cy="6.6" r="1.1"/>` },
  knight: { g: `<path stroke="none" d="M6.6 21.4H18V19.4L16.9 18.6C17.4 15.8 18 12.9 17.8 10.1C17.5 6.6 15.1 4 11.9 3.6L10.8 2.2L9.9 4.2C8.6 4.9 7.6 6.1 7 7.4L4.8 11.5C4.4 12.3 4.8 13.2 5.6 13.4L6.6 13.7C7.3 13.9 8.1 13.6 8.5 13L9.6 11.6C10.6 11.9 11.4 12.5 11.9 13.2C10.5 14.6 8.5 16.4 7.7 18.6L6.6 19.4Z"/>`, k: `<circle cx="10.7" cy="7.4" r=".9"/><path d="M13.2 6.2C15 7.4 15.8 9.6 15.6 12.4" fill="none" stroke-width=".9" stroke-linecap="round"/>` },
};
/* who wears what: matched on the name, the call sign and the id, so a reborn id or a new heir still finds its mark */
const WHO = [[/simulat|\bsim\b/i, 'sim'], [/judge|gavel/i, 'gavel'], [/coach/i, 'play'], [/scorekeep|most common|\bscore\b/i, 'tally'], [/oracle|\bpred\b/i, 'orb'],
  [/covers|outsider/i, 'out'], [/histor|trends/i, 'glass'], [/crowd|consensus/i, 'crowd'], [/commission|\bpower\b/i, 'bolt'], [/underdog|\bdog\b/i, 'dog'],
  [/scout|talent/i, 'spy'], [/grinder|steady/i, 'gear'], [/closer/i, 'lock'], [/banker|money/i, 'bank'], [/brain|strateg/i, 'knight']];
export const markOf = c => { const s = [c && c.name, c && c.chip, c && c.v, c && c.title].filter(Boolean).join(' '); for (const [re, k] of WHO) if (re.test(s)) return k; return null; };
export const callOf = c => String((c && c.chip) || (c && c.name) || '').replace(/^the\s+/i, '').replace(/[^A-Za-z0-9&' ]+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
let DEFS = false;
function defs() { if (DEFS || typeof document === 'undefined' || !document.body) return; DEFS = true;
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="insShade" cx="34%" cy="26%" r="82%"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".46"/></radialGradient>
    <radialGradient id="insWell" cx="50%" cy="62%" r="64%"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <linearGradient id="insFoil" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".34" stop-color="#F4D46E"/><stop offset=".62" stop-color="#C08F2E"/><stop offset=".82" stop-color="#F6DC86"/><stop offset="1" stop-color="#E2B54A"/></linearGradient>
    <linearGradient id="insRing" gradientUnits="userSpaceOnUse" x1="10" y1="8" x2="54" y2="58"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".4" stop-color="#E9C25A"/><stop offset=".7" stop-color="#9C7023"/><stop offset="1" stop-color="#F2D067"/></linearGradient></defs></svg>`); }
/* the chip: 64 units across */
export function chipSvg(c, px) { defs();
  const col = hex(c && c.color), k = markOf(c), M = k && MARK[k], inlay = mix(col, '#06190F', 0.8), kid = c && c.kid;
  const body = kid && kid.ca && kid.cb ? `<path d="M32 1A31 31 0 0 0 32 63Z" fill="${hex(kid.ca)}"/><path d="M32 1A31 31 0 0 1 32 63Z" fill="${hex(kid.cb)}"/>` : `<circle cx="32" cy="32" r="31" fill="${col}"/>`;
  const spots = [0, 60, 120, 180, 240, 300].map(a => `<rect x="28.6" y="1.2" width="6.8" height="6.4" rx="1.6" transform="rotate(${a} 32 32)"/>`).join('');
  const mark = M ? `<g transform="translate(18.56 18.56) scale(1.12)"><g fill="#000" stroke="#000" opacity=".5" transform="translate(.45 .7)">${M.g}${M.f || ''}</g><g fill="url(#insFoil)" stroke="url(#insFoil)">${M.g}</g>${M.k ? `<g fill="${inlay}" stroke="${inlay}" stroke-width="0">${M.k}</g>` : ''}${M.f ? `<g fill="url(#insFoil)" stroke="url(#insFoil)">${M.f}</g>` : ''}</g>`
    : `<text x="32" y="40.6" text-anchor="middle" font-family="'Big Shoulders','Arial Narrow',Impact,sans-serif" font-weight="900" font-size="25" fill="url(#insRing)">${esc((callOf(c)[0] || '?'))}</text>`;
  return `<svg class="ins-chip" viewBox="0 0 64 64" width="${px}" height="${px}" aria-hidden="true" focusable="false">${body}<g fill="#F3EEDF">${spots}</g>
    <circle cx="32" cy="32" r="31" fill="url(#insShade)"/><circle cx="32" cy="32" r="30.4" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>
    <circle cx="32" cy="32" r="23.6" fill="none" stroke="url(#insRing)" stroke-width="1.6"/><circle cx="32" cy="32" r="22.1" fill="none" stroke="url(#insRing)" stroke-width="1.1" stroke-dasharray=".8 1.5" opacity=".85"/>
    <circle cx="32" cy="32" r="20.7" fill="${inlay}"/><circle cx="32" cy="32" r="20.7" fill="url(#insWell)"/>${mark}
    <path d="M12.4 21.6C16 13 24.6 7.6 34.4 7.8" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.2" stroke-linecap="round"/></svg>`; }
export function insignia(c, big) { const call = callOf(c);
  return `<span class="ins${big ? ' big' : ''}">${chipSvg(c, big ? 76 : 44)}${call ? `<b class="ins-call">${esc(call)}</b>` : ''}</span>`; }
