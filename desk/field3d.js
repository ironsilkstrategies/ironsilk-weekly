/* TheDesk · the football field in 3D (public app v115) — drawn by gamecast.js for NFL and college games.
   Dec 6, 3:45 PM, Chris (with a picture of another app's live field): "Can we make the football gamecast in this style?!" — and a minute
   later: "make it 1000 times better if you can … deep think it". So: a field seen from the stands, drawn to scale in true perspective
   (the far sideline smaller and higher than the near one), end zones in team colors, goalposts, the ball on its spot, the blue line of
   scrimmage and the yellow line to gain, and every play animated along the path ESPN's own words give it: a pass arcs through the air to
   the side and depth the play-by-play names ("short left", "deep right"), a run goes through the gap it names ("left tackle", "up the
   middle"), a sack drives back, an incompletion ends in an X, a pick or a fumble flips to the other team's color, a kick flies end over end.
   ESPN gives each play's start and end spot and its text, not where the players stood, so the side and depth come from the words and
   the names on the pins are the ones in the play's text (no player photos). Pure functions: no DOM, no network, so it tests in plain Node. */

/* ── the camera ── a point on the field is (u, v, z): u yards from the AWAY goal line (−10 … 110 with the end zones; the away team
   defends the left end zone and drives right), v yards from the far sideline (0 … 53.3), z yards up */
export const W = 400, H = 214;
const SN = 3.0, R = 0.76, YN = 186, YF = 104, CX = 200, MID = 26.65, FW = 53.3;
const YH = (YF - R * YN) / (1 - R);
const VY = 62; // the sky above the far sideline is cropped; arcs and pins may still rise into it (overflow is visible)
const depth = v => 1 + (1 / R - 1) * (1 - v / FW);
export function P(u, v, z = 0) { const d = depth(v), s = SN / d; return [CX + (u - 50) * s, YH + (YN - YH) / d - z * s * 0.92]; }
const sc = v => SN / depth(v);
const r1 = n => Math.round(n * 10) / 10;
const pt = (u, v, z) => { const [x, y] = P(u, v, z); return `${r1(x)} ${r1(y)}`; };
const quad = (u0, u1, v0, v1) => `M${pt(u0, v0)}L${pt(u1, v0)}L${pt(u1, v1)}L${pt(u0, v1)}Z`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* text lying flat on the turf: its x axis runs along field direction A, its y axis along B (both in yards), at (u, v) */
function flat(u, v, A, B) { const [ox, oy] = P(u, v), [ux, uy] = P(u + 1, v), [vx, vy] = P(u, v + 1), ex = [ux - ox, uy - oy], ey = [vx - ox, vy - oy];
  const m = (a, b) => [a * ex[0] + b * ey[0], a * ex[1] + b * ey[1]], x = m(A[0], A[1]), y = m(B[0], B[1]);
  return `matrix(${[x[0], x[1], y[0], y[1], ox, oy].map(n => Math.round(n * 1000) / 1000).join(' ')})`; }

/* ── reading ESPN ── */
const ABN = s => String(s || '').toUpperCase().replace(/[^A-Z0-9&]/g, '');
/* "CHI 35" → 35 yards from CHI's goal line; "50" or "at 50" → midfield. a, h: the away and home teams ({ ab }) */
export function spotText(t, a, h) {
  const s = String(t || '').trim(); if (!s) return null; if (/^(?:at\s+)?(?:the\s+)?50$/i.test(s) || /\b(?:at|to)\s+50\b/i.test(s) && !/[A-Z]{2,}\s+50\b/.test(s)) return 50;
  const m = s.match(/([A-Za-z&.]{2,6})\s+(\d{1,2})\s*$/) || s.match(/(?:at|to)\s+([A-Za-z&.]{2,6})\s+(\d{1,2})\b/); if (!m) return null;
  const k = ABN(m[1]), n = +m[2]; if (n > 50) return null;
  return k === ABN(a.ab) ? n : k === ABN(h.ab) ? 100 - n : null;
}
/* one end of a play (ESPN's play.start / play.end) → u. The offense's own words first ("CHI 35"), then yards to its end zone, then the
   raw yard line (counted from the home goal line, as this app always has read it) */
export function spotOf(e, side, a, h) {
  if (!e) return null;
  const x = spotText(e.possessionText, a, h) ?? spotText(String(e.downDistanceText || '').replace(/^.*\bat\s+/i, ''), a, h);
  if (x != null) return x;
  const yz = num(e.yardsToEndzone); if (yz != null && yz >= 0 && yz <= 100 && side) return side === 'a' ? 100 - yz : yz;
  const yl = num(e.yardLine); return yl == null ? null : Math.max(0, Math.min(100, 100 - yl));
}
const num = v => (v == null || v === '' || !isFinite(+v) ? null : +v);
const NAME = "[A-Z][A-Za-z]?\\.\\s?[A-Z][A-Za-z'\\-]+(?:\\s(?:Jr\\.|II|III|IV|Sr\\.))?";
const short = n => String(n || '').replace(/\s+(?:Jr\.|II|III|IV|Sr\.)$/, '').replace(/^.*?\.\s?/, '').toUpperCase();
/* what kind of play it was, and the side, depth and names its text gives */
export function readPlay(type, text) {
  const ty = String(type || ''), raw = String(text || ''), tx = raw.replace(/^(?:\s*\([^)]*\))+\s*/, ''), lo = tx.toLowerCase();
  const sideW = w => (w === 'left' ? -1 : w === 'right' ? 1 : 0);
  let kind = 'other';
  if (/timeout|end (?:of )?(?:period|quarter|half|game)|two-minute|official/i.test(ty) || /^timeout/i.test(tx)) kind = 'skip';
  else if (/kickoff/i.test(ty) || /\bkicks \d+ yards?\b/i.test(tx)) kind = 'kick';
  else if (/punt/i.test(ty) || /\bpunts \d+ yards?\b/i.test(tx)) kind = 'punt';
  else if (/field goal|extra point|PAT/i.test(ty) || /field goal|extra point/i.test(lo)) kind = /no good|missed|blocked|failed/i.test(ty + ' ' + tx) ? 'fgx' : 'fg';
  else if (/interception/i.test(ty) || /intercepted/i.test(lo)) kind = 'int';
  else if (/sack/i.test(ty) || /\bsacked\b/.test(lo)) kind = 'sack';
  else if (/incompletion|incomplete/i.test(ty) || /pass incomplete/.test(lo)) kind = 'inc';
  else if (/pass|reception/i.test(ty) || /\bpass\b/.test(lo)) kind = 'pass';
  else if (/penalty/i.test(ty) && !/\b(?:pass|left|right|middle|kneels|scrambles)\b/.test(lo.split('penalty')[0])) kind = 'pen';
  else if (/rush|run|scramble|kneel|touchdown/i.test(ty) || /\b(?:left|right) (?:end|tackle|guard)\b|up the middle|\bscrambles\b|\bkneels\b/.test(lo)) kind = 'run';
  const fumble = /fumble/i.test(ty + ' ' + tx) && /recovered by/i.test(tx) && !/recovered by \S+-\S+ at/i.test(tx) ? /fumble recovery \(opponent\)|lost/i.test(ty + ' ' + tx) : /fumble recovery \(opponent\)/i.test(ty);
  let lat = 0, deep = null;
  const pm = lo.match(/pass (?:incomplete )?(short|deep) (left|middle|right)/); if (pm) { deep = pm[1] === 'deep'; lat = sideW(pm[2]); }
  const rm = lo.match(/\b(left|right) (end|tackle|guard)\b/); if (rm) lat = sideW(rm[1]) * (rm[2] === 'end' ? 1 : rm[2] === 'tackle' ? 0.55 : 0.25);
  if (/up the middle/.test(lo)) lat = 0;
  const wm = lo.match(/\bwide (left|right)\b/); if (wm) lat = sideW(wm[1]);
  const first = (tx.match(new RegExp('^' + NAME)) || [])[0] || '';
  const to = (tx.match(new RegExp('\\b(?:pass|incomplete)(?:[^.]*?)\\bto (' + NAME + ')')) || [])[1] || '';
  const by = (tx.match(new RegExp('intercepted by (' + NAME + ')', 'i')) || [])[1] || '';
  const air = +((tx.match(/\b(?:kicks|punts) (\d+) yards?/i) || [])[1] || (tx.match(/(\d+) yard field goal/i) || [])[1] || 0) || null;
  const atSpot = (tx.match(/intercepted by [^,]*?\bat ([A-Z&.]{2,6} \d{1,2}|50)\b/i) || [])[1] || '';
  return { kind, lat, deep, fumble, touchback: /touchback/i.test(tx), score: /touchdown/i.test(ty + ' ' + tx), safety: /safety/i.test(ty + ' ' + tx),
    a: short(first), b: short(kind === 'int' ? by : to), air, atSpot };
}

/* ── the path a play takes: points (u, v, z) and where each part changes hands ── */
const clampU = u => Math.max(-9.5, Math.min(109.5, u));
const latV = (lat, side) => MID + lat * 18 * (side === 'h' ? -1 : 1);
function bez(a, b, n, lift) { const o = []; for (let i = 1; i <= n; i++) { const t = i / n; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t + 4 * lift * t * (1 - t)]); } return o; }
/* a smooth ground run through a few waypoints (Catmull-Rom) */
function spline(W0, n) { const o = [W0[0]]; for (let i = 0; i < W0.length - 1; i++) { const p0 = W0[Math.max(0, i - 1)], p1 = W0[i], p2 = W0[i + 1], p3 = W0[Math.min(W0.length - 1, i + 2)];
    for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); o.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), 0]); } } return o; }
/* p: { u0, u1, s (offense 'a'|'h'), ns (who has it after), yds, r (readPlay) }; a, h for the interception's spot. Returns segments:
   [{ pts, kind: 'ground'|'air', who: 'a'|'h' }], plus the pins and the end mark */
export function playPath(p, a, h) {
  const r = p.r, s = p.s || 'a', dir = s === 'a' ? 1 : -1, o = s === 'a' ? 'h' : 'a', u0 = p.u0, u1 = p.u1 ?? p.u0, v0 = MID, vt = latV(r.lat, s);
  const seg = [], pins = []; let mark = 'dot', at = null;
  const yds = (u1 - u0) * dir;
  if (r.kind === 'run' || r.kind === 'other') {
    const lane = latV(r.lat, s), ve = MID + (lane - MID) * 0.8;
    const W0 = [[u0, v0, 0], [u0 - dir * 2.2, v0 + (lane - v0) * 0.1, 0], [u0 + dir * 0.8, lane, 0], [u1, ve, 0]];
    seg.push({ pts: spline(W0, 8), kind: 'ground', who: s }); at = [u1, ve];
    if (r.a) pins.push({ u: u1, v: ve, z: 0, name: r.a, who: r.fumble ? o : s });
  } else if (r.kind === 'sack') {
    const W0 = [[u0, v0, 0], [u0 - dir * 3.5, v0 + 2.5, 0], [u1, v0 + 4, 0]]; seg.push({ pts: spline(W0, 8), kind: 'ground', who: s }); at = [u1, v0 + 4]; mark = 'hit';
    if (r.a) pins.push({ u: u1, v: v0 + 4, z: 0, name: r.a, who: s });
  } else if (r.kind === 'pass' || r.kind === 'inc' || r.kind === 'int') {
    const qb = [u0 - dir * 5.5, v0, 0];
    seg.push({ pts: [[u0, v0, 0], ...bez([u0, v0, 0], qb, 4, 0)], kind: 'ground', who: s, faint: true });
    let air = r.kind === 'pass' ? (r.deep ? (yds >= 15 ? Math.max(15, yds - 6) : yds) : Math.max(-3, Math.min(yds, 7))) : r.deep ? 19 : r.deep === false ? 7 : 10;
    let cu = clampU(u0 + dir * air);
    if (r.kind === 'int') { const sx = spotText(r.atSpot, a, h); if (sx != null) cu = sx; }
    const tgt = [cu, vt, 0.9], lift = 1.4 + Math.abs(cu - qb[0]) * 0.11;
    seg.push({ pts: [[...qb.slice(0, 2), 1.8], ...bez([qb[0], qb[1], 1.8], tgt, 16, lift)], kind: 'air', who: s });
    if (r.kind === 'inc') { seg.push({ pts: bez(tgt, [cu + dir * 1.6, vt + 0.8, 0], 4, 0.5), kind: 'air', who: s }); mark = 'x'; at = [cu, vt]; }
    else { const w = r.kind === 'int' ? o : s; seg.push({ pts: [[cu, vt, 0], ...spline([[cu, vt, 0], [(cu + u1) / 2, vt + (MID - vt) * 0.25, 0], [u1, vt + (MID - vt) * 0.4, 0]], 6).slice(1)], kind: 'ground', who: w }); at = [u1, vt + (MID - vt) * 0.4]; if (r.kind === 'int') mark = 'flip'; }
    if (r.a) pins.push({ u: qb[0], v: qb[1], z: 0, name: r.a, who: s });
    if (r.kind === 'int' ? r.b : r.b) pins.push({ u: cu, v: vt, z: 0, name: r.b, who: r.kind === 'int' ? o : s });
  } else if (r.kind === 'kick' || r.kind === 'punt') {
    const k0 = r.kind === 'punt' ? u0 - dir * 13 : u0, land = clampU(k0 + dir * (r.air || (r.kind === 'punt' ? 44 : 62))), vl = MID + (r.kind === 'punt' ? 4 : -3);
    seg.push({ pts: [[k0, MID, 0.4], ...bez([k0, MID, 0.4], [land, vl, 0.6], 22, 7 + (r.air || 50) * 0.08)], kind: 'air', who: s });
    if (!r.touchback && Math.abs(u1 - land) > 0.5) seg.push({ pts: spline([[land, vl, 0], [(land + u1) / 2, MID + 7, 0], [u1, MID + 4, 0]], 7), kind: 'ground', who: o });
    at = r.touchback ? [land, vl] : [u1, MID + 4];
  } else if (r.kind === 'fg' || r.kind === 'fgx') {
    const k0 = u0 - dir * 7, gl = s === 'a' ? 110 : -10, miss = r.kind === 'fgx', side = miss ? (r.lat || 1) * 5.5 * (s === 'h' ? -1 : 1) : 0;
    seg.push({ pts: [[k0, MID, 0.3], ...bez([k0, MID, 0.3], [gl, MID + side, 6.2], 20, 3 + Math.abs(gl - k0) * 0.05)], kind: 'air', who: s }); at = [gl, MID + side, 6.2]; mark = miss ? 'x' : 'good';
  } else if (r.kind === 'pen') { at = [u0, MID - 6]; mark = 'flag'; }
  return { seg, pins, mark, at };
}
/* the path, drawn: one screen polyline for the ball (with height) and one for its shadow on the grass */
const dOf = L => L.map((q, i) => `${i ? 'L' : 'M'}${pt(q[0], q[1], q[2] || 0)}`).join('');
const groundOf = L => L.map((q, i) => `${i ? 'L' : 'M'}${pt(q[0], q[1], 0)}`).join('');

/* ── the field ── */
const pale = h => /^#[0-9a-f]{6}$/i.test(h || '') && [1, 3, 5].reduce((t, i, k) => t + parseInt(h.slice(i, i + 2), 16) * [.299, .587, .114][k], 0) > 165;   /* a pin in a pale team color gets dark words */
/* v146 · a team's logo painted on a surface, w units square at (u, v): a thin white line round it so it reads on any paint (LOGOF), and
   when the picture doesn't load, the words that were there before (alt) show instead */
const LOGOF = (id, r) => `<filter id="${id}" x="-15%" y="-15%" width="130%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="d"/><feFlood flood-color="#fff" flood-opacity=".94"/><feComposite in2="d" operator="in" result="k"/><feMerge><feMergeNode in="k"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const decal = (url, w, m, id, alt = '') => `<g class="gc3-lg">${alt ? `<g style="display:none">${alt}</g>` : ''}<image href="${esc(url)}" x="${-w / 2}" y="${-w / 2}" width="${w}" height="${w}" transform="${m}" filter="url(#${id})"${alt ? ' onerror="this.previousSibling.style.display=\'\';this.remove()"' : ' onerror="this.remove()"'}/></g>`;
const edgeTag = (x, y, t, s, at) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${at}" class="gc3-tag">${at === 'start' ? `<tspan fill="${t.color}">■ </tspan>` : ''}${esc(s)}${at === 'end' ? `<tspan fill="${t.color}"> ■</tspan>` : ''}</text>`;
function turf(a, h, d = {}) {
  const out = [];
  out.push(`<path d="${quad(-14, 114, -3.2, FW + 3.2)}" class="f3-apron"/>`);
  /* the slab's near face: the field reads as a thing you could pick up */
  const [l0x, l0y] = P(-14, FW + 3.2), [r0x, r0y] = P(114, FW + 3.2);
  out.push(`<path d="M${r1(l0x)} ${r1(l0y)}L${r1(r0x)} ${r1(r0y)}L${r1(r0x - 2)} ${r1(r0y + 9)}L${r1(l0x + 2)} ${r1(l0y + 9)}Z" class="f3-edge"/>`);
  /* v145 · the gamecast's fields wear the home team's paint at both ends, so each end's near edge says whose goal line it is */
  if (d.tags) out.push(edgeTag(l0x + 8, l0y + 6.6, a, `${a.ab} END`, 'start'), edgeTag(r0x - 8, r0y + 6.6, h, `${h.ab} END`, 'end'));
  for (let u = 0; u < 100; u += 5) out.push(`<path d="${quad(u, u + 5, 0, FW)}" class="${(u / 5) % 2 ? 'f3-g2' : 'f3-g1'}"/>`);
  /* Dec 25 (videos): a team may bring its nickname (word), a text color that reads on its color (ink) and its logo (logo, a data URI),
     which then flanks the word at both ends of its end zone; without them the end zone keeps the letters, as the app has always drawn it */
  const ez = (u0, t, left) => { const w = t.word || t.ab, L = String(w || '').length || 3, fs = Math.min(7.2, (t.word ? (t.logo ? 26 : 44) : 40) / (L * 0.7)), A = left ? [0, -1] : [0, 1], B = left ? [1, 0] : [-1, 0];
    const lg = t.logo ? [6, FW - 6].map(v => decal(t.logo, 7.2, flat(u0 + 5, v, A, B), 'f3lg')).join('') : '';
    return `<path d="${quad(u0, u0 + 10, 0, FW)}" fill="${t.color}" class="f3-ez"/><path d="${quad(u0, u0 + 10, 0, FW)}" class="f3-ezsh"/>`
      + `<text class="f3-ezt" font-size="${r1(fs)}" transform="${flat(u0 + 5, MID, A, B)}" text-anchor="middle" dy=".36em"${t.ink ? ` style="fill:${t.ink}"` : ''}>${esc(w)}</text>${lg}`; };
  const E = d.ends || { a, h }; out.push(ez(-10, E.a, true), ez(100, E.h, false));
  out.push(`<path d="${quad(-10, 110, 0, FW)}" class="f3-bound"/>`);
  let ln = ''; for (let u = 0; u <= 100; u += 5) ln += `M${pt(u, 0)}L${pt(u, FW)}`;
  out.push(`<path d="${ln}" class="f3-yl"/><path d="M${pt(0, 0)}L${pt(0, FW)}M${pt(100, 0)}L${pt(100, FW)}" class="f3-gl"/>`);
  let hs = ''; for (let u = 1; u < 100; u++) { if (u % 5 === 0) continue; for (const v of [0.4, 23.0, 29.7, FW - 1]) hs += `M${pt(u, v)}L${pt(u, v + 0.6)}`; }
  out.push(`<path d="${hs}" class="f3-hash"/>`);
  for (let u = 10; u <= 90; u += 10) { const n = u <= 50 ? u : 100 - u, ar = u < 50 ? '◂' : u > 50 ? '▸' : '';
    out.push(`<text class="f3-num" font-size="2.5" transform="${flat(u, FW - 9.6, [1, 0], [0, 1])}" text-anchor="middle">${u < 50 ? `<tspan class="f3-ar">${ar}</tspan>` : ''}${String(n).split('').join(' ')}${u > 50 ? `<tspan class="f3-ar">${ar}</tspan>` : ''}</text>`);
    out.push(`<text class="f3-num far" font-size="2.5" transform="${flat(u, 9.6, [-1, 0], [0, -1])}" text-anchor="middle">${String(n).split('').join(' ')}</text>`); }
  const mw = `<text class="f3-mid" font-size="3.4" transform="${flat(50, MID, [1, 0], [0, 1])}" text-anchor="middle" dy=".36em">THEDESK</text>`;
  out.push(h.logo ? decal(h.logo, 14, flat(50, MID, [1, 0], [0, 1]), 'f3lg', mw) : mw);
  return out.join('');
}
function posts(uLine, far) {
  const b = uLine + (uLine < 50 ? -0.9 : 0.9), [gx, gy] = P(b, MID), [cx0, cy0] = P(b, MID, 3.33), [lx, ly] = P(b, MID - 3.08, 3.33), [rx, ry] = P(b, MID + 3.08, 3.33);
  const up = 11.7 * sc(MID);
  return `<g class="f3-post${far ? ' far' : ''}"><path d="M${r1(gx)} ${r1(gy)}L${r1(cx0)} ${r1(cy0)}"/><path d="M${r1(lx)} ${r1(ly)}L${r1(rx)} ${r1(ry)}M${r1(lx)} ${r1(ly)}l0 ${r1(-up)}M${r1(rx)} ${r1(ry)}l0 ${r1(-up)}"/></g>`;
}

/* ── the whole scene ── d: the game (gamecast.js's shape), o: { show: the play to draw, ghosts: earlier plays of its drive, sit, drive,
   anim: run the animation, ban: a big-moment banner { text, color } } */
export function scene(d, o = {}) {
  const T = { a: d.a, h: d.h }, out = [];
  out.push(`<svg class="gc-svg f3" viewBox="0 ${VY} ${W} ${H - VY}" role="img" aria-label="${esc(o.label || 'The field')}"><defs><linearGradient id="f3sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(0,0,0,.28)"/></linearGradient>`
    + `<radialGradient id="f3lit" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<filter id="f3glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>${d.h.logo || (d.ends && (d.ends.a.logo || d.ends.h.logo)) || d.a.logo ? LOGOF('f3lg', .16) : ''}</defs>`);
  out.push(`<rect y="${VY}" width="${W}" height="${H - VY}" fill="url(#f3sky)"/>`);
  out.push(turf(d.a, d.h, d));
  out.push(`<path d="${quad(-14, 114, -3.2, FW + 3.2)}" fill="url(#f3lit)" pointer-events="none"/>`);
  const sit = o.sit, dv = o.drive;
  if (sit && sit.rz) { const g0 = sit.s === 'a' ? 80 : 0; out.push(`<path d="${quad(g0, g0 + 20, 0, FW)}" class="f3-rz"/>`); }
  if (dv && dv.u0 != null && dv.u1 != null && dv.s && Math.abs(dv.u1 - dv.u0) > 0.5) out.push(`<path d="${quad(Math.min(dv.u0, dv.u1), Math.max(dv.u0, dv.u1), 19, 34.3)}" fill="${T[dv.s].color}" class="f3-drv"/>`);
  if (sit && sit.u != null) { const ltg = sit.dist != null && !sit.goal ? sit.u + (sit.s === 'a' ? sit.dist : -sit.dist) : null;
    out.push(`<path d="${quad(sit.u - 0.32, sit.u + 0.32, 0, FW)}" class="f3-los"/>`);
    if (ltg != null && ltg > 0 && ltg < 100) out.push(`<path d="${quad(ltg - 0.32, ltg + 0.32, 0, FW)}" class="f3-ltg"/>`); }
  /* the drive so far: earlier plays as faint lines on the grass */
  for (const [i, g] of (o.ghosts || []).entries()) { if (g.u0 == null || g.u1 == null) continue; const v = latV(g.r.lat * 0.7, g.s) + ((i % 3) - 1) * 1.2;
    out.push(`<path d="M${pt(g.u0, v)}L${pt(g.u1, v)}" class="f3-ghost" stroke="${T[g.s] ? T[g.s].color : '#ccc'}" opacity="${r1(0.22 + 0.5 * (i + 1) / (o.ghosts.length + 1))}"/><circle cx="${P(g.u1, v)[0].toFixed(1)}" cy="${P(g.u1, v)[1].toFixed(1)}" r="1.1" class="f3-gdot"/>`); }
  out.push(posts(-10, false).replace('f3-post', 'f3-post near-l'), posts(110, false).replace('f3-post', 'f3-post near-r'));
  /* the play */
  const sh = o.show; let ballAt = sit && sit.u != null ? [sit.u, MID, 0] : null, dur = 0;
  if (sh && sh.u0 != null) {
    const pp = playPath(sh, d.a, d.h), all = pp.seg.flatMap(s => s.pts);
    const col = w => (T[w] ? T[w].color : '#ddd');
    if (all.length > 1) {
      const len = all.reduce((t, q, i) => (i ? t + Math.hypot(...P(q[0], q[1], q[2]).map((x, k) => x - P(all[i - 1][0], all[i - 1][1], all[i - 1][2])[k])) : 0), 0);
      dur = Math.round(Math.max(1.1, Math.min(2.6, len / 150)) * 100) / 100;
      for (const s of pp.seg) out.push(`<path d="${groundOf(s.pts)}" class="f3-shadow${s.kind === 'air' ? ' air' : ''}"/>`);
      if (d.ends) for (const s of pp.seg) out.push(`<path d="${dOf(s.pts)}" pathLength="100" class="f3-trail ${s.kind}${s.faint ? ' faint' : ''}${o.anim ? ' go' : ''} cs" style="--dur:${dur}s"/>`);
      for (const s of pp.seg) out.push(`<path d="${dOf(s.pts)}" pathLength="100" class="f3-trail ${s.kind}${s.faint ? ' faint' : ''}${o.anim ? ' go' : ''}" stroke="${col(s.who)}" style="--dur:${dur}s"/>`);
      const at = pp.at;
      if (at) { const [mx, my] = P(at[0], at[1], at[2] || 0);
        out.push(pp.mark === 'x' ? `<path d="M${r1(mx - 4)} ${r1(my - 4)}l8 8m0-8l-8 8" class="f3-x${o.anim ? ' late' : ''}" style="--dur:${dur}s"/>`
          : pp.mark === 'flag' ? `<g class="f3-flag"><path d="M${r1(mx)} ${r1(my)}v-14"/><path d="M${r1(mx)} ${r1(my - 14)}l9 3.2-9 3.2z"/></g>`
          : pp.mark === 'good' ? `<circle cx="${r1(mx)}" cy="${r1(my)}" r="4.5" class="f3-good${o.anim ? ' late' : ''}" style="--dur:${dur}s"/>`
          : pp.mark === 'flip' ? `<circle cx="${r1(mx)}" cy="${r1(my)}" r="3.4" class="f3-flip" fill="${col(sh.ns || (sh.s === 'a' ? 'h' : 'a'))}"/>` : '');
        if (pp.mark !== 'x' && pp.mark !== 'good' && pp.mark !== 'flag') ballAt = [at[0], at[1], 0]; }
      if (o.anim) { const D = dOf(all), Gd = groundOf(all);
        out.push(`<ellipse rx="3.6" ry="2.2" class="f3-bshadow${pp.mark === 'x' ? ' drop' : ''}" style="--dur:${dur}s"><animateMotion dur="${dur}s" fill="freeze" path="${Gd}"/></ellipse>`
          + `<g class="f3-ball live${pp.mark === 'x' ? ' drop' : ''}" style="--dur:${dur}s"><ellipse rx="3.3" ry="2" class="f3-pig"/><path d="M-1.5 0h3" class="f3-lace"/><animateMotion dur="${dur}s" fill="freeze" rotate="auto" path="${D}"/></g>`); ballAt = null; }
      /* the names on the pins: the passer and the catch, the runner, the man who picked it off */
      let lastX = -999, lift = 0;
      for (const pn of pp.pins.slice(0, 2)) { const [gx, gy] = P(pn.u, pn.v), w = Math.max(30, pn.name.length * 5.6 + 12), top = Math.max(10, gy - 34 - (Math.abs(gx - lastX) < w + 6 ? (lift += 16) : (lift = 0)));
        lastX = gx; const bx = Math.max(2, Math.min(W - w - 2, gx - w / 2));
        out.push(`<g class="f3-pin${o.anim ? ' pop' : ''}" style="--dur:${dur}s"><path d="M${r1(gx)} ${r1(gy)}V${r1(top + 13)}" stroke="${col(pn.who)}"/><circle cx="${r1(gx)}" cy="${r1(gy)}" r="1.6" fill="${col(pn.who)}"/><rect x="${r1(bx)}" y="${r1(top)}" width="${r1(w)}" height="13" rx="6.5" fill="${col(pn.who)}"/><text x="${r1(bx + w / 2)}" y="${r1(top + 9.4)}" text-anchor="middle" class="f3-pint${pale(col(pn.who)) ? ' dk' : ''}">${esc(pn.name)}</text></g>`); }
    }
  }
  if (ballAt) { const [bx, by] = P(ballAt[0], ballAt[1]); out.push(`<ellipse cx="${r1(bx)}" cy="${r1(by + 1.2)}" rx="3.8" ry="1.6" class="f3-bshadow"/><g class="f3-ball" transform="translate(${r1(bx)} ${r1(by - 1)})"><ellipse rx="3.3" ry="2" class="f3-pig"/><path d="M-1.5 0h3" class="f3-lace"/></g>`); }
  if (o.ban) out.push(`<g class="f3-ban" style="--dur:${dur}s"><rect x="40" y="64" width="320" height="34" rx="9" fill="${o.ban.color}"/><text x="200" y="88" text-anchor="middle"${pale(o.ban.color) ? ' class="dk"' : ''}>${esc(o.ban.text)}</text></g>`);
  out.push('</svg>');
  return out.join('');
}

/* ── the desk's picks on this game, live: is it covering right now? ── d: the game, pick: "CHI ML" | "CHI -3.5" | "Over 44.5" */
export function pickNow(pick, d) {
  const p = String(pick || '').trim(), A = d.a.score, Hs = d.h.score, live = d.state === 'in', fin = d.state === 'post'; let m;
  if (d.state === 'pre') return { tone: 'wait', text: d.preText || 'Starts at kickoff' };
  const side = ab => (ABN(ab) === ABN(d.a.ab) ? 'a' : ABN(ab) === ABN(d.h.ab) ? 'h' : '');
  const word = (n, good) => (fin ? (good ? 'Won' : n === 0 ? 'Push' : 'Lost') : good ? 'Covering' : n === 0 ? 'Right on the number' : 'Short');
  if ((m = p.match(/^(Over|Under)\s+([\d.]+)$/i))) {
    const over = /over/i.test(m[1]), ln = +m[2], tot = A + Hs, el = d.elapsed || 0, len = d.len || 60, pace = live && el >= 6 ? Math.round(tot * len / el) : null;
    if (fin) { const good = over ? tot > ln : tot < ln; return { tone: good ? 'win' : tot === ln ? 'push' : 'loss', text: `${good ? 'Won' : tot === ln ? 'Push' : 'Lost'} · ${tot} total` }; }
    const pc = pace != null ? ` · on pace for ${pace}` : '';
    if (over) return tot > ln ? { tone: 'win', text: `Over already · ${tot} total` } : { tone: pace != null && pace > ln ? 'risk' : 'loss', text: `Needs ${Math.floor(ln - tot) + 1} more${pc}` };
    return tot < ln ? { tone: pace == null || pace < ln ? 'win' : 'risk', text: `${Math.ceil(ln - tot) - 1} ${d.sp === 'nhl' ? (Math.ceil(ln - tot) - 1 === 1 ? 'goal' : 'goals') : 'points'} of room${pc}` } : { tone: 'loss', text: `Over the number at ${tot}` };
  }
  if ((m = p.match(/^(\S+)\s+ML$/i))) { const s = side(m[1]); if (!s) return null; const mar = s === 'a' ? A - Hs : Hs - A;
    return { tone: fin ? (mar > 0 ? 'win' : 'loss') : mar > 0 ? 'win' : mar === 0 ? 'risk' : 'loss', text: fin ? (mar > 0 ? `Won by ${mar}` : mar < 0 ? `Lost by ${-mar}` : 'Tie') : mar > 0 ? `Up ${mar}` : mar < 0 ? `Down ${-mar}` : 'Tied' }; }
  if ((m = p.match(/^(\S+)\s+([+\-−])(\d+(?:\.\d+)?)$/))) { const s = side(m[1]); if (!s) return null; const ln = (m[2] === '+' ? 1 : -1) * +m[3], mar = (s === 'a' ? A - Hs : Hs - A) + ln;
    return { tone: fin ? (mar > 0 ? 'win' : mar === 0 ? 'push' : 'loss') : mar > 0 ? (mar <= 3 ? 'risk' : 'win') : mar === 0 ? 'risk' : 'loss', text: mar === 0 ? word(0, false) : `${word(mar, mar > 0)} by ${Math.abs(r1(mar))}` }; }
  return null;
}
