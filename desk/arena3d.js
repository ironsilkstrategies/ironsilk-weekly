/* TheDesk · the basketball court and the hockey rink in 3D (public app v137) — drawn by gamecast.js for NBA, college basketball and NHL.
   Dec 24, Chris: the 3D football gamecast "is a hell of a feature" … "find a way to create 3d versions that give that same vibe for
   basketball and hockey". So: the same camera as the football field (field3d.js), seen from the stands in true perspective, the far
   sideline smaller and higher than the near one. The court is a maple floor with each team's paint at the end it attacks, real NBA or
   college lines, glass backboards and orange rims ten feet up; the newest shot flies from where it was taken to the rim in a real arc,
   drops through the net or rattles out, and the shooter's name rides on a pin. The rink is white ice inside the boards, blue and red
   lines, faceoff circles, creases and nets; the newest shot skims to the net and is saved, rings the post, goes wide or lights the
   lamp. ESPN gives where each shot was taken and its words, not where the ball or puck went after, so the finish (wide left, off the
   post, over the bar) is read from those words. Pure functions: no DOM, no network, so it tests in plain Node. */

const r1 = n => Math.round(n * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const W = 400;

/* ── the camera ── the same one as the football field: a point on the floor is (u, v, z) in feet, u along the length, v from the far
   sideline (0) to the near one (FW), z up. Things on the far side are smaller and higher on the screen. */
export function camera({ L, FW, SN, R, YN, YF }) {
  const YH = (YF - R * YN) / (1 - R), CX = W / 2, UC = L / 2;
  const depth = v => 1 + (1 / R - 1) * (1 - v / FW);
  const P = (u, v, z = 0) => { const d = depth(v), s = SN / d; return [CX + (u - UC) * s, YH + (YN - YH) / d - z * s * 0.92]; };
  const sc = v => SN / depth(v);
  const pt = (u, v, z = 0) => { const [x, y] = P(u, v, z); return `${r1(x)} ${r1(y)}`; };
  const line = (Lp, close) => Lp.map((q, i) => `${i ? 'L' : 'M'}${pt(q[0], q[1], q[2] || 0)}`).join('') + (close ? 'Z' : '');
  const quad = (u0, u1, v0, v1, z = 0) => `M${pt(u0, v0, z)}L${pt(u1, v0, z)}L${pt(u1, v1, z)}L${pt(u0, v1, z)}Z`;
  /* points around a circle (or an arc) lying on the floor, degrees: 0 points along +u, 90 along +v */
  const arc = (cu, cv, r, a0 = 0, a1 = 360, n = 36, z = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cu + r * Math.cos(a), cv + r * Math.sin(a), z]); } return o; };
  /* text lying flat on the floor: its x axis runs along floor direction A, its y axis along B */
  const flat = (u, v, A, B) => { const [ox, oy] = P(u, v), [ux, uy] = P(u + 1, v), [vx, vy] = P(u, v + 1), ex = [ux - ox, uy - oy], ey = [vx - ox, vy - oy];
    const m = (a, b) => [a * ex[0] + b * ey[0], a * ex[1] + b * ey[1]], x = m(A[0], A[1]), y = m(B[0], B[1]);
    return `matrix(${[x[0], x[1], y[0], y[1], ox, oy].map(n => Math.round(n * 1000) / 1000).join(' ')})`; };
  /* text standing up on a wall that runs along u at v (the boards), reading left to right */
  const wall = (u, v, z) => { const [ox, oy] = P(u, v, z), [ux, uy] = P(u + 1, v, z), [zx, zy] = P(u, v, z + 1);
    return `matrix(${[ux - ox, uy - oy, ox - zx, oy - zy, ox, oy].map(n => Math.round(n * 1000) / 1000).join(' ')})`; };
  return { P, sc, pt, line, quad, arc, flat, wall, depth };
}
/* the viewBox that holds a set of floor points (with some room around them) */
function boxOf(C, pts, pad = 8) { const xy = pts.map(q => C.P(q[0], q[1], q[2] || 0)), xs = xy.map(p => p[0]), ys = xy.map(p => p[1]);
  const x0 = Math.max(0, Math.min(...xs) - pad), x1 = Math.min(W, Math.max(...xs) + pad), y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  return `${r1(x0)} ${r1(y0)} ${r1(x1 - x0)} ${r1(y1 - y0)}`; }
/* the path of something flying from a to b with a hump of height `lift` (feet) */
function hop(a, b, n, lift) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 4 * lift * t * (1 - t)]); } return o; }
const lenOf = (C, L) => L.reduce((t, q, i) => (i ? t + Math.hypot(...C.P(q[0], q[1], q[2]).map((x, k) => x - C.P(L[i - 1][0], L[i - 1][1], L[i - 1][2])[k])) : 0), 0);
/* v145 · a pin in a white, cream or yellow team color gets dark words */
const pale = h => /^#[0-9a-f]{6}$/i.test(h || '') && [1, 3, 5].reduce((t, i, k) => t + parseInt(h.slice(i, i + 2), 16) * [.299, .587, .114][k], 0) > 165;
function pin(C, u, v, name, sub, color, cls, lift = 0) { const [gx, gy] = C.P(u, v), label = sub ? `${name} · ${sub}` : name, w = Math.max(30, label.length * 5.4 + 14), top = Math.max(4, gy - 36 - lift);
  const bx = Math.max(2, Math.min(W - w - 2, gx - w / 2));
  return `<g class="a3-pin ${cls || ''}"><path d="M${r1(gx)} ${r1(gy)}V${r1(top + 13)}" stroke="${color}"/><circle cx="${r1(gx)}" cy="${r1(gy)}" r="1.6" fill="${color}"/><rect x="${r1(bx)}" y="${r1(top)}" width="${r1(w)}" height="13" rx="6.5" fill="${color}"/><text x="${r1(bx + w / 2)}" y="${r1(top + 9.4)}" text-anchor="middle" class="a3-pint${pale(color) ? ' dk' : ''}">${esc(label)}</text></g>`; }
/* v146 · a team's logo painted on a surface, w units square at (u, v): a thin white line round it so it reads on any paint (LOGOF), and
   when the picture doesn't load, the words that were there before (alt) show instead */
const LOGOF = (id, r) => `<filter id="${id}" x="-15%" y="-15%" width="130%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="${r}" result="d"/><feFlood flood-color="#fff" flood-opacity=".94"/><feComposite in2="d" operator="in" result="k"/><feMerge><feMergeNode in="k"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const decal = (url, w, m, id, alt = '') => `<g class="gc3-lg">${alt ? `<g style="display:none">${alt}</g>` : ''}<image href="${esc(url)}" x="${-w / 2}" y="${-w / 2}" width="${w}" height="${w}" transform="${m}" filter="url(#${id})"${alt ? ' onerror="this.previousSibling.style.display=\'\';this.remove()"' : ' onerror="this.remove()"'}/></g>`;
/* v145 · on a floor in the home team's paint, the near edge says which way each team shoots */
const edgeTag = (x, y, t, s, at) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${at}" class="gc3-tag">${at === 'start' ? `<tspan fill="${t.color}">■ </tspan>` : ''}${esc(s)}${at === 'end' ? `<tspan fill="${t.color}"> ■</tspan>` : ''}</text>`;
const banner = (o, dur, y = 66) => (o.ban ? `<g class="a3-ban" style="--dur:${dur}s"><rect x="70" y="${y}" width="260" height="25" rx="8" fill="${o.ban.color}"/><text x="200" y="${y + 18}" text-anchor="middle"${pale(o.ban.color) ? ' class="dk"' : ''}>${esc(o.ban.text)}</text></g>` : '');
const DEFS = id => `<defs><radialGradient id="${id}lit" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
  + `<filter id="${id}glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

/* ════════════════ basketball ════════════════
   ESPN puts a shot at x 0–50 across the floor and y feet out from the rim's end; the away team attacks the left rim, home the right
   (the same placing the flat court has used since Nov 26). */
export const BB = camera({ L: 94, FW: 50, SN: 3.62, R: 0.7, YN: 214, YF: 112 });
const RIM_L = 5.25, RIM_R = 94 - 5.25;
export const bbUV = s => (s.s === 'a' ? [RIM_L + s.y, s.x] : [RIM_R - s.y, 50 - s.x]);
export const rimOf = s => (s.s === 'a' ? [RIM_L, 25] : [RIM_R, 25]);
/* the 3-point line for one end, as floor points (NBA: 22 ft in the corners, 23.75 ft arc; college: 21.65 / 22.15) */
function three(ncaa, right) { const R0 = ncaa ? 22.146 : 23.75, cn = ncaa ? 21.65 : 22, th = Math.asin(cn / R0) * 180 / Math.PI, cu = RIM_L + R0 * Math.cos(th * Math.PI / 180);
  const L0 = [[0, 25 - cn], [cu, 25 - cn], ...BB.arc(RIM_L, 25, R0, -th, th, 40).slice(1, -1), [cu, 25 + cn], [0, 25 + cn]];
  return right ? L0.map(([u, v]) => [94 - u, 50 - v]) : L0; }
function hoop(right) { const C = BB, m = u => (right ? 94 - u : u), rim = m(RIM_L), out = [];
  /* the stanchion behind the baseline and its arm out over the floor */
  out.push(`<ellipse cx="${r1(C.P(m(-3.2), 25)[0])}" cy="${r1(C.P(m(-3.2), 25)[1])}" rx="7" ry="2.2" class="a3-hsh"/>`);
  out.push(`<path d="M${C.pt(m(-3.2), 25, 0)}L${C.pt(m(-3.2), 25, 11.6)}L${C.pt(m(3.6), 25, 11.6)}" class="a3-stan"/>`);
  out.push(`<path d="M${C.pt(m(-3.6), 23.6, 0)}L${C.pt(m(-3.6), 26.4, 0)}L${C.pt(m(-2.8), 26.4, 3)}L${C.pt(m(-2.8), 23.6, 3)}Z" class="a3-pad"/>`);
  /* the glass and its target square */
  out.push(`<path d="M${C.pt(m(4), 21, 8.6)}L${C.pt(m(4), 29, 8.6)}L${C.pt(m(4), 29, 13.2)}L${C.pt(m(4), 21, 13.2)}Z" class="a3-glass"/>`);
  out.push(`<path d="M${C.pt(m(4), 23.6, 10)}L${C.pt(m(4), 26.4, 10)}L${C.pt(m(4), 26.4, 11.9)}L${C.pt(m(4), 23.6, 11.9)}Z" class="a3-sq"/>`);
  /* the net: strands from the rim down to a narrower ring */
  const top = C.arc(rim, 25, 1.3, 0, 360, 16, 10), bot = C.arc(rim, 25, 0.75, 0, 360, 16, 7.9);
  let net = ''; for (let i = 0; i < 16; i += 2) net += `M${C.pt(...top[i])}L${C.pt(...bot[(i + 2) % 16])}M${C.pt(...top[i])}L${C.pt(...bot[(i + 14) % 16])}`;
  out.push(`<g class="a3-netg" data-end="${right ? 'r' : 'l'}"><path d="${net}" class="a3-net"/><path d="${C.line(bot, true)}" class="a3-net"/></g>`);
  out.push(`<path d="${C.line(top, true)}" class="a3-rim"/>`);
  return out.join(''); }
function floor(d) {
  const C = BB, ncaa = d.sp === 'ncaab', kw = ncaa ? 12 : 16, out = [];
  out.push(`<path d="${C.quad(-7.5, 101.5, -4.6, 54.6)}" class="a3-apron"/>`);
  const [l0x, l0y] = C.P(-7.5, 54.6), [r0x, r0y] = C.P(101.5, 54.6);
  out.push(`<path d="M${r1(l0x)} ${r1(l0y)}L${r1(r0x)} ${r1(r0y)}L${r1(r0x - 2)} ${r1(r0y + 8)}L${r1(l0x + 2)} ${r1(l0y + 8)}Z" class="a3-edge"/>`);
  if (d.tags) out.push(edgeTag(l0x + 7, l0y + 6.4, d.a, `◂ ${d.a.ab} SHOOTS`, 'start'), edgeTag(r0x - 7, r0y + 6.4, d.h, `${d.h.ab} SHOOTS ▸`, 'end'));
  /* each team's color on the apron behind the rim it attacks, its letters lying on it */
  /* Dec 25 (videos): a team may bring its nickname (word), a text color that reads on its color (ink) and its logo (logo, a data URI);
     without them the apron keeps the letters, as the app has always drawn it */
  /* a word on the apron sits on its near half (v 27–54), clear of the hoop's stand at the middle of the baseline */
  const endT = (t, u0, u1, left) => { const w = t.word || t.ab, L = String(w || '').length || 3, fs = t.word ? Math.min(3.4, 24 / (L * 0.78)) : Math.min(5.4, 30 / (L * 0.7)), vc = t.word ? 40.5 : 25;
    return `<path d="${C.quad(u0, u1, -4.6, 54.6)}" fill="${t.color}" class="a3-end"${t.word ? ' style="opacity:.94"' : ''}/><text class="a3-endt" font-size="${r1(fs)}" transform="${C.flat((u0 + u1) / 2, vc, left ? [0, -1] : [0, 1], left ? [1, 0] : [-1, 0])}" text-anchor="middle" dy=".36em"${t.ink ? ` style="fill:${t.ink}"` : ''}>${esc(w)}</text>`; };
  const FL = d.floor; /* Dec 25 · a home floor (desk/floors.js): both aprons, both keys and the wood are the home team's */
  if (FL) out.push(endT({ color: FL.apron, word: FL.words[0], ink: FL.ink }, -7.5, -0.6, true), endT({ color: FL.apron, word: FL.words[1], ink: FL.ink }, 94.6, 101.5, false));
  else out.push(endT(d.a, -7.5, -0.6, true), endT(d.h, 94.6, 101.5, false));
  /* the scorer's table across the far sideline, the desk's name on its front */
  out.push(`<path d="${C.quad(33, 61, -4.2, -1.4, 2.6)}" class="a3-tbt"/><path d="M${C.pt(33, -1.4, 0)}L${C.pt(61, -1.4, 0)}L${C.pt(61, -1.4, 2.6)}L${C.pt(33, -1.4, 2.6)}Z" class="a3-tbf"/><text class="a3-ad" font-size="1.7" transform="${C.wall(47, -1.4, 0.75)}" text-anchor="middle">THEDESK</text>`);
  if (FL) out.push(`<linearGradient id="a3floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${FL.wood[0]}"/><stop offset=".55" stop-color="${FL.wood[1]}"/><stop offset="1" stop-color="${FL.wood[2]}"/></linearGradient><path d="${C.quad(0, 94, 0, 50)}" fill="url(#a3floor)"/>`);
  else out.push(`<path d="${C.quad(0, 94, 0, 50)}" class="a3-wood"/>`);
  if (FL && (FL.parquet || FL.herring)) { const su = FL.parquet ? 2.35 : 1.6, sv = FL.parquet ? 2.5 : 1.7, al = FL.parquet ? 0.12 : 0.07;
    for (let u = 0; u < 94; u += su) for (let v = 0; v < 50; v += sv) if ((Math.round(u / su) + Math.round(v / sv)) % 2) out.push(`<path d="${C.quad(u, Math.min(94, u + su), v, Math.min(50, v + sv))}" class="a3-plank" style="fill:rgba(90,45,12,${al})"/>`); }
  else if (!(FL && FL.painted)) for (let v = 0; v < 50; v += 2.5) if ((v / 2.5) % 2) out.push(`<path d="${C.quad(0, 94, v, v + 2.5)}" class="a3-plank"/>`);
  /* inside the arcs a shade darker, the keys in the attacking team's color */
  const dk = FL && FL.darkArcs ? ' style="fill:rgba(90,45,12,.2)"' : '';
  out.push(`<path d="${C.line(three(ncaa, false), true)}" class="a3-in"${dk}/><path d="${C.line(three(ncaa, true), true)}" class="a3-in"${dk}/>`);
  out.push(`<path d="${C.quad(0, 19, 25 - kw / 2, 25 + kw / 2)}" fill="${FL ? FL.paint : d.a.color}" class="a3-key"/><path d="${C.quad(75, 94, 25 - kw / 2, 25 + kw / 2)}" fill="${FL ? FL.paint : d.h.color}" class="a3-key"/>`);
  out.push(FL ? `<path d="${C.line(C.arc(47, 25, 6, 0, 360, 40), true)}" fill="${FL.center}" opacity=".7"/>` : `<path d="${C.line(C.arc(47, 25, 6, 0, 360, 40), true)}" class="a3-cc"/>`);
  let ln = `${C.quad(0, 94, 0, 50)}M${C.pt(47, 0)}L${C.pt(47, 50)}${C.line(C.arc(47, 25, 6, 0, 360, 40), true)}${C.line(C.arc(47, 25, 2, 0, 360, 24), true)}`;
  for (const right of [false, true]) { const m = u => (right ? 94 - u : u), ft = m(19);
    ln += C.line(three(ncaa, right)) + C.quad(Math.min(m(0), m(19)), Math.max(m(0), m(19)), 25 - kw / 2, 25 + kw / 2)
      + C.line(C.arc(ft, 25, 6, right ? 90 : -90, right ? 270 : 90, 24)) + C.line(C.arc(m(RIM_L), 25, 4, right ? 90 : -90, right ? 270 : 90, 18));
    for (const f of [7, 8, 11, 14]) { ln += `M${C.pt(m(f), 25 - kw / 2)}L${C.pt(m(f), 25 - kw / 2 - 0.7)}M${C.pt(m(f), 25 + kw / 2)}L${C.pt(m(f), 25 + kw / 2 + 0.7)}`; } }
  out.push(`<path d="${ln}" class="a3-ln"/>`);
  /* v146 · with the home logo at center court the circle is bare wood, the way the real floors are; a painted Cup floor keeps its own color */
  if (FL) out.push(`<path d="${C.line(C.arc(47, 25, 5.8, 0, 360, 40), true)}" fill="${d.h.logo && !FL.painted ? FL.wood[1] : FL.center}"${FL.ring ? ` stroke="${FL.ring}" stroke-width=".9"` : ''}/>`);
  if (FL && FL.gold) out.push(`<path d="${C.line(C.arc(47, 25, 6, 0, 360, 40), true)}" fill="none" stroke="${FL.gold}" stroke-width="1.4"/><path d="${C.quad(0, 19, 25 - kw / 2, 25 + kw / 2)}${C.quad(75, 94, 25 - kw / 2, 25 + kw / 2)}" fill="none" stroke="${FL.gold}" stroke-width="1.6"/>`);
  const cw = FL ? `<text class="a3-endt" font-size="${r1(Math.min(2.6, 10.8 / (FL.words[1].length * 0.66)))}" style="letter-spacing:.04em;fill:${FL.cink || FL.ink || '#fff'}" transform="${C.flat(47, 25, [1, 0], [0, 1])}" text-anchor="middle" dy=".36em">${esc(FL.words[1])}</text>`
    : `<text class="a3-logo" font-size="2.6" transform="${C.flat(47, 25, [1, 0], [0, 1])}" text-anchor="middle" dy=".36em">THEDESK</text>`;
  out.push(d.h.logo ? decal(d.h.logo, FL && !FL.painted ? 14 : 10.4, C.flat(47, 25, [1, 0], [0, 1]), 'a3lg', cw) : cw);
  out.push(`<path d="${C.quad(-7.5, 101.5, -4.6, 54.6)}" fill="url(#a3lit)" pointer-events="none"/>`);
  return out.join(''); }

/* how a shot flies: from the shooter's hands to the rim, then through the net, out off the rim, or swatted away */
export function shotPath(s) {
  const [u, v] = bbUV(s), [ru, rv] = rimOf(s), dist = Math.hypot(u - ru, v - rv), dir = s.s === 'a' ? 1 : -1;
  if (s.blk) return { pts: hop([u, v, 6.8], [u - dir * 1.6, v + (v < 25 ? -4 : 4), 0], 10, 2.4), end: 'blk' };
  const up = hop([u, v, 6.8], [ru, rv, 10.15], 22, 1.6 + Math.min(dist, 30) * 0.16);
  if (s.made) return { pts: [...up, [ru, rv, 9.2], [ru, rv, 8.1], [ru + dir * 0.3, rv, 6.5]], end: 'in' };
  const side = (s.x || 25) < 25 ? -1 : 1, out1 = [ru + dir * 1.1, rv + side * 1.2, 11.4];
  return { pts: [...up, ...hop([ru, rv, 10.15], out1, 5, 0.7).slice(1), ...hop(out1, [ru + dir * 4.5, rv + side * 6.5, 0], 9, 2.2).slice(1)], end: 'out' };
}
/* d: the game (gamecast.js), o: { shots: the shots to mark (oldest first), show: the shot to fly, anim, ages: { key: 0 newest … },
   ban: { text, color }, zoom: 'auto' | 'a' | 'h', label } */
export function court(d, o = {}) {
  /* v145 · HI: on a home or Cup floor a shot can sit on paint of its own color, so every mark gets a dark case and a white line round it */
  const C = BB, T = { a: d.a, h: d.h }, out = [], S = o.shots || [], sh = o.show, HI = !!d.floor;
  let dur = 0, fly = '', after = '';
  if (sh && sh.s) {
    const sp = shotPath(sh), col = T[sh.s].color, L = sp.pts;
    dur = Math.round(Math.max(1.05, Math.min(1.7, lenOf(C, L) / 110)) * 100) / 100;
    const D = C.line(L), G = L.map((q, i) => `${i ? 'L' : 'M'}${C.pt(q[0], q[1], 0)}`).join('');
    fly += `<path d="${G}" class="a3-shadow"/>${HI ? `<path d="${D}" pathLength="100" class="a3-trail${o.anim ? ' go' : ''} cs" style="--dur:${dur}s"/>` : ''}<path d="${D}" pathLength="100" class="a3-trail${o.anim ? ' go' : ''}" stroke="${col}" style="--dur:${dur}s"/>`;
    if (o.anim) fly += `<ellipse rx="2.8" ry="1.1" class="a3-bsh" style="--dur:${dur}s"><animateMotion dur="${dur}s" fill="freeze" path="${G}"/></ellipse>`
      + `<g class="a3-ball" style="--dur:${dur}s"><circle r="2.25" class="a3-bb"/><path d="M-2.2 0h4.4M0 -2.2v4.4M-1.6 -1.6a2.6 2.6 0 0 1 0 3.2M1.6 -1.6a2.6 2.6 0 0 0 0 3.2" class="a3-seam"/><animateMotion dur="${dur}s" fill="freeze" path="${D}"/></g>`;
    const [ru, rv] = rimOf(sh), [rx, ry] = C.P(ru, rv, 10);
    if (sp.end === 'in') after += `<circle cx="${r1(rx)}" cy="${r1(ry)}" r="3" class="a3-swish${o.anim ? ' late' : ''}" stroke="${col}" style="--dur:${dur}s"/>`
      + `<text x="${r1(rx)}" y="${r1(ry - 9)}" text-anchor="middle" class="a3-plus${o.anim ? ' late' : ''}" style="--dur:${dur}s">+${sh.pts || (sh.three ? 3 : 2)}</text>`;
    else if (sp.end === 'out') { const e = L[L.length - 1], [ex, ey] = C.P(e[0], e[1]); after += `<path d="M${r1(ex - 3)} ${r1(ey - 3)}l6 6m0-6l-6 6" class="a3-xm${o.anim ? ' late' : ''}" style="--dur:${dur}s"/>`; }
    else { const e = L[L.length - 1], [ex, ey] = C.P(e[0], e[1]); after += `<text x="${r1(ex)}" y="${r1(ey - 5)}" text-anchor="middle" class="a3-blk${o.anim ? ' late' : ''}" style="--dur:${dur}s">BLOCKED</text>`; }
  }
  const vb = o.zoom === 'a' ? boxOf(C, [[-7.5, -4.6], [49, -4.6], [-7.5, 54.6], [49, 54.6], [5, 25, 22]]) : o.zoom === 'h' ? boxOf(C, [[45, -4.6], [101.5, -4.6], [45, 54.6], [101.5, 54.6], [89, 25, 22]]) : `0 66 ${W} 170`;
  out.push(`<svg class="gc-svg a3 a3-court" viewBox="${vb}" role="img" aria-label="${esc(o.label || 'The court')}">${DEFS('a3')}${d.h.logo ? LOGOF('a3lg', .22) : ''}<linearGradient id="a3wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c98f55"/><stop offset=".55" stop-color="#ddaa6d"/><stop offset="1" stop-color="#e9bb80"/></linearGradient></defs>`);
  out.push(floor(d));
  /* the shots on the floor: made a solid disc, missed an X; in Last 4 the older ones fade */
  for (const s of S) { if (!s.s) continue; const [u, v] = bbUV(s), c = T[s.s].color, age = o.ages ? o.ages[s.k] : null, op = age == null ? 1 : (HI ? [1, .88, .74, .6] : [1, .8, .6, .42])[age] ?? (HI ? .6 : .42);
    const ring = C.line(C.arc(u, v, s.three ? 1.35 : 1.1, 0, 360, 18), true);
    const oa = age == null ? '' : ` opacity="${op}" data-age="${age}"`;
    const xd = `M${C.pt(u - 1, v - 1)}L${C.pt(u + 1, v + 1)}M${C.pt(u - 1, v + 1)}L${C.pt(u + 1, v - 1)}`;
    if (HI) out.push(`<g class="a3-cs"${age == null ? '' : ` style="opacity:${op}"`}><path d="${s.made ? ring : xd}" class="${s.made ? 'o' : 'x'}"/>${s.made ? '' : `<path d="${xd}" class="w"/>`}</g>`);
    out.push(s.made ? `<path d="${ring}" fill="${c}" class="a3-made"${oa}><title>${esc(s.text)}</title></path>`
      : `<g class="a3-miss" stroke="${c}"${oa}><path d="M${C.pt(u - 1, v - 1)}L${C.pt(u + 1, v + 1)}M${C.pt(u - 1, v + 1)}L${C.pt(u + 1, v - 1)}" class="a3-xo"/><path d="M${C.pt(u - 1, v - 1)}L${C.pt(u + 1, v + 1)}M${C.pt(u - 1, v + 1)}L${C.pt(u + 1, v - 1)}"/><title>${esc(s.text)}</title></g>`); }
  if (HI && sh && sh.s) { const [u, v] = bbUV(sh); out.push(`<path d="${C.line(C.arc(u, v, 2.4, 0, 360, 24), true)}" class="a3-ringc"/>`); }
  if (sh && sh.s) { const [u, v] = bbUV(sh); out.push(`<path d="${C.line(C.arc(u, v, 2.4, 0, 360, 24), true)}" class="a3-ring${o.anim ? '' : ' still'}" stroke="${T[sh.s].color}"/>`); }
  out.push(hoop(false), hoop(true));
  out.push(fly, after);
  out.push(banner(o, dur, 68));
  if (sh && sh.s && sh.name) { const [u, v] = bbUV(sh); out.push(pin(C, u, v, sh.name, sh.dist ? `${sh.dist} FT${sh.three ? ' 3' : ''}` : sh.how ? sh.how.toUpperCase() : sh.three ? '3PT' : '', T[sh.s].color, o.anim ? 'pop' : '')); }
  out.push('</svg>');
  return { svg: out.join(''), dur };
}

/* ════════════════ hockey ════════════════
   ESPN puts a shot at x −100…100 ft along the rink and y −42.5…42.5 across; gamecast.js turns every period so the home team shoots at
   the right-hand net. On the rink u = x + 100, v = 42.5 − y (so ESPN's +y is the far boards, as the flat rink drew it). */
export const NH = camera({ L: 200, FW: 85, SN: 1.8, R: 0.72, YN: 208, YF: 116 });
export const nhUV = s => [s.x + 100, 42.5 - s.y];
const GL = 11, GR = 189, CR = 28;
/* the rink's outline (rounded corners), from the far left corner round, inset by `in` feet */
function rinkLine(ins = 0, z = 0) { const r = CR - ins, o = [], add = L => L.forEach(q => o.push([q[0], q[1], z]));
  add(NH.arc(CR, CR, r, 180, 270, 12)); add(NH.arc(200 - CR, CR, r, 270, 360, 12)); add(NH.arc(200 - CR, 85 - CR, r, 0, 90, 12)); add(NH.arc(CR, 85 - CR, r, 90, 180, 12)); return o; }
/* where the rink's edge crosses a line at u (for the goal lines) */
const edgeAt = u => { const du = u < CR ? CR - u : u > 200 - CR ? u - (200 - CR) : 0; return du ? CR - Math.sqrt(Math.max(0, CR * CR - du * du)) : 0; };
function net(right) { const C = NH, g = right ? GR : GL, b = right ? GR + 4.6 : GL - 4.6, v0 = 38.5, v1 = 46.5, ZT = 5.2;
  const frame = `M${C.pt(g, v0, 0)}L${C.pt(g, v0, ZT)}L${C.pt(g, v1, ZT)}L${C.pt(g, v1, 0)}`;
  const back = `M${C.pt(g, v0, ZT)}L${C.pt(b, v0 + 1, ZT * 0.75)}L${C.pt(b, v1 - 1, ZT * 0.75)}L${C.pt(g, v1, ZT)}M${C.pt(b, v0 + 1, ZT * 0.75)}L${C.pt(b, v0 + 0.4, 0)}M${C.pt(b, v1 - 1, ZT * 0.75)}L${C.pt(b, v1 - 0.4, 0)}`;
  const mesh = `M${C.pt(g, v0, 0)}L${C.pt(g, v0, ZT)}L${C.pt(b, v0 + 1, ZT * 0.75)}L${C.pt(b, v1 - 1, ZT * 0.75)}L${C.pt(g, v1, ZT)}L${C.pt(g, v1, 0)}L${C.pt(b, v1 - 0.4, 0)}L${C.pt(b, v0 + 0.4, 0)}Z`;
  const [lx, ly] = C.P(right ? b + 5 : b - 5, 42.5, 9);
  return `<g class="a3-netn" data-end="${right ? 'r' : 'l'}"><path d="${mesh}" class="a3-mesh"/><path d="${back}" class="a3-nback"/><path d="${frame}" class="a3-post"/><circle cx="${r1(lx)}" cy="${r1(ly)}" r="2.1" class="a3-lamp"/></g>`; }
function ice(d) {
  const C = NH, out = [];
  out.push(`<path d="${C.quad(-8, 208, -6, 91)}" class="a3-arena"/>`);
  const [l0x, l0y] = C.P(-8, 91), [r0x, r0y] = C.P(208, 91);
  out.push(`<path d="M${r1(l0x)} ${r1(l0y)}L${r1(r0x)} ${r1(r0y)}L${r1(r0x - 2)} ${r1(r0y + 8)}L${r1(l0x + 2)} ${r1(l0y + 8)}Z" class="a3-edge"/>`);
  if (d.tags) out.push(edgeTag(l0x + 7, l0y + 6.4, d.a, `◂ ${d.a.ab} SHOOTS`, 'start'), edgeTag(r0x - 7, r0y + 6.4, d.h, `${d.h.ab} SHOOTS ▸`, 'end'));
  const O0 = rinkLine(0, 0), far0 = O0.filter(q => q[1] <= 42.5 + 0.01), farT = far0.map(q => [q[0], q[1], 3.5]);
  /* the far boards: a white wall with a yellow kick plate and the desk's name along it */
  out.push(`<path d="${C.line([...far0, ...farT.slice().reverse()], true)}" class="a3-boards"/>`);
  out.push(`<path d="${C.line([...far0, ...far0.map(q => [q[0], q[1], 0.75]).reverse()], true)}" class="a3-kick"/>`);
  const IC = d.ice; /* v145 · the home rink (desk/house.js): the cap on the boards and center ice in the home team's color */
  out.push(`<path d="${C.line(farT)}" class="a3-rail"${IC ? ` style="stroke:${IC.color}"` : ''}/>`);
  for (const u of [62, 100, 138]) out.push(`<text class="a3-ad" font-size="2.6" transform="${C.wall(u, 0, 1.25)}" text-anchor="middle">THEDESK</text>`);
  out.push(`<text class="a3-ad a3-tm" font-size="2" transform="${C.wall(31, 0, 1.25)}" text-anchor="middle" style="fill:${d.a.color}">${esc(d.a.ab)}</text><text class="a3-ad a3-tm" font-size="2" transform="${C.wall(169, 0, 1.25)}" text-anchor="middle" style="fill:${d.h.color}">${esc(d.h.ab)}</text>`);
  out.push(`<path d="${C.line(O0, true)}" class="a3-ice"/>`);
  /* each end of the ice faintly in the color of the team that attacks it */
  const zone = (u0, u1, t) => { const P0 = O0.filter(q => q[0] >= u0 && q[0] <= u1); return `<path d="${C.line([[u0, edgeAt(u0)], ...P0.filter(q => q[1] < 42.5).sort((x, y) => x[0] - y[0]).map(q => [q[0], q[1]]), [u1, edgeAt(u1)], [u1, 85 - edgeAt(u1)], ...P0.filter(q => q[1] >= 42.5).sort((x, y) => y[0] - x[0]).map(q => [q[0], q[1]]), [u0, 85 - edgeAt(u0)]], true)}" fill="${t.color}" class="a3-zone"/>`; };
  out.push(zone(0, 74.5, d.a), zone(125.5, 200, d.h));
  out.push(`<path d="${C.quad(99.5, 100.5, edgeAt(100), 85 - edgeAt(100))}" class="a3-red"/><path d="${C.quad(74.5, 75.5, 0, 85)}" class="a3-blue"/><path d="${C.quad(124.5, 125.5, 0, 85)}" class="a3-blue"/>`);
  out.push(`<path d="M${C.pt(GL, edgeAt(GL))}L${C.pt(GL, 85 - edgeAt(GL))}M${C.pt(GR, edgeAt(GR))}L${C.pt(GR, 85 - edgeAt(GR))}" class="a3-gline"/>`);
  /* the creases in front of each net */
  out.push(`<path d="${C.line([[GL, 35], ...C.arc(GL, 42.5, 7.5, -90, 90, 18).map(q => [q[0], q[1]]), [GL, 50]], true)}" class="a3-crease"/><path d="${C.line([[GR, 50], ...C.arc(GR, 42.5, 7.5, 90, 270, 18).map(q => [q[0], q[1]]), [GR, 35]], true)}" class="a3-crease"/>`);
  let red = '', blue = `${C.line(C.arc(100, 42.5, 15, 0, 360, 40), true)}`, dots = '';
  for (const u of [31, 169]) for (const v of [20.5, 64.5]) { red += C.line(C.arc(u, v, 15, 0, 360, 40), true); for (const s of [-1, 1]) red += `M${C.pt(u - 2, v + s * 15)}L${C.pt(u - 2, v + s * 17)}M${C.pt(u + 2, v + s * 15)}L${C.pt(u + 2, v + s * 17)}`;
    dots += `<path d="${C.line(C.arc(u, v, 1, 0, 360, 12), true)}" class="a3-dot"/>`; }
  for (const u of [80, 120]) for (const v of [20.5, 64.5]) dots += `<path d="${C.line(C.arc(u, v, 1, 0, 360, 12), true)}" class="a3-dot"/>`;
  out.push(`<path d="${red}" class="a3-rl"/><path d="${blue}" class="a3-bl"/>${dots}`);
  let ci = '';
  if (IC) { const W2 = IC.lines, fs = Math.min(6.4, ...W2.map(w => 25 / (w.length * 0.62)));
    ci = (`<path d="${C.line(C.arc(100, 42.5, 14.2, 0, 360, 40), true)}" fill="none" stroke="${IC.color}" stroke-width="1.5" stroke-opacity=".85"/>`
      + W2.map((w, i) => `<text class="a3-logo ice" style="fill:${IC.color};letter-spacing:.04em" font-size="${r1(fs)}" transform="${C.flat(100, 42.5 + (i - (W2.length - 1) / 2) * fs * 1.15, [1, 0], [0, 1])}" text-anchor="middle" dy=".36em">${esc(w)}</text>`).join('')); }
  else ci = `<text class="a3-logo ice" font-size="6" transform="${C.flat(100, 42.5, [1, 0], [0, 1])}" text-anchor="middle" dy=".36em">THEDESK</text>`;
  out.push(d.h.logo ? decal(d.h.logo, 24, C.flat(100, 42.5, [1, 0], [0, 1]), 'a3lg', ci) : ci);
  out.push(`<path d="${C.line(O0, true)}" fill="url(#a3nlit)" pointer-events="none"/>`);
  out.push(`<path d="${C.line(O0, true)}" class="a3-edgeline"/>`);
  return out.join(''); }
/* the near boards: glass you can see through, drawn last so the near ice reads as behind them */
function nearBoards(d = {}) { const C = NH, n0 = rinkLine(0, 0).filter(q => q[1] >= 42.5 - 0.01).sort((x, y) => x[0] - y[0]), nT = n0.map(q => [q[0], q[1], 3.5]);
  return `<path d="${C.line([...n0, ...nT.slice().reverse()], true)}" class="a3-glassb"/><path d="${C.line(nT)}" class="a3-rail near"${d.ice ? ` style="stroke:${d.ice.color};opacity:.8"` : ''}/>`; }
/* how a shot travels: straight along the ice (a slap shot lifts), then the save, the post, wide, over the bar, blocked, or the back of the net */
export function puckPath(s) {
  const [u, v] = nhUV(s), right = s.s === 'h', g = right ? GR : GL, dir = right ? 1 : -1, t = String(s.text || '');
  const lift = /slap/i.test(t) ? 1.6 : /wrist|snap/i.test(t) ? 1.0 : 0.4, side = v < 42.5 ? -1 : 1;
  const P0 = [u, v, 0.15];
  if (s.kind === 'block') { const b = [u + (g - u) * 0.18, v + (42.5 - v) * 0.18, 0.3]; return { pts: hop(P0, b, 6, 0.2), end: 'blk' }; }
  if (s.kind === 'goal') { const tgt = [g + dir * 1.8, 42.5 + side * 1.4, lift * 0.9]; return { pts: hop(P0, tgt, 14, lift * 0.25), end: 'goal' }; }
  if (s.kind === 'shot') { const hit = [g - dir * 2.2, 42.5 + side * 0.6, lift * 0.8], off = [g - dir * 9, 42.5 + side * 10, 0]; return { pts: [...hop(P0, hit, 12, lift * 0.2), ...hop(hit, off, 6, 1.4).slice(1)], end: 'save' }; }
  /* missed: read where from the words */
  const wl = /wide left/i.test(t), wr = /wide right/i.test(t), over = /above crossbar|over the net|high/i.test(t), post = /post|crossbar/i.test(t) && !/above/i.test(t), short = /\bshort\b/i.test(t);
  /* "left" and "right" are the shooter's: facing the right-hand net, left is the far side */
  const wv = wl ? (right ? -1 : 1) : wr ? (right ? 1 : -1) : side;
  if (short) return { pts: hop(P0, [u + (g - u) * 0.55, v + (42.5 - v) * 0.55, 0], 10, 0.2), end: 'miss' };
  if (post) { const ph = [g, 42.5 + wv * 3, /crossbar/i.test(t) ? 4 : 1.4], bk = [g - dir * 8, 42.5 + wv * 8, 0]; return { pts: [...hop(P0, ph, 12, lift * 0.2), ...hop(ph, bk, 6, 1).slice(1)], end: 'post' }; }
  const by = [g, 42.5 + wv * (over ? 1 : 5), over ? 5.2 : lift * 0.7], beyond = [g + dir * (Math.abs(200 - g) > 20 ? 8 : 7), 42.5 + wv * (over ? 2 : 9), 0];
  return { pts: [...hop(P0, by, 12, lift * 0.25), ...hop(by, beyond, 5, 0.3).slice(1)], end: 'miss' };
}
export function rink(d, o = {}) {
  const C = NH, T = { a: d.a, h: d.h }, out = [], S = o.shots || [], sh = o.show;
  let dur = 0, fly = '', after = '';
  if (sh && sh.s) {
    const pp = puckPath(sh), col = T[sh.s].color, L = pp.pts;
    dur = Math.round(Math.max(0.8, Math.min(1.5, lenOf(C, L) / 160)) * 100) / 100;
    const D = C.line(L), G = L.map((q, i) => `${i ? 'L' : 'M'}${C.pt(q[0], q[1], 0)}`).join('');
    fly += `<path d="${G}" class="a3-shadow ice"/><path d="${D}" pathLength="100" class="a3-trail puck${o.anim ? ' go' : ''}" stroke="${col}" style="--dur:${dur}s"/>`;
    if (o.anim) fly += `<g class="a3-puck" style="--dur:${dur}s"><ellipse rx="2.2" ry="1" class="a3-pk"/><ellipse rx="2.2" ry="1" cy="-.7" class="a3-pkt"/><animateMotion dur="${dur}s" fill="freeze" path="${D}"/></g>`;
    const e = L[L.length - 1], [ex, ey] = C.P(e[0], e[1], e[2] || 0);
    if (pp.end === 'save') { const hp = L[12] || e, [hx, hy] = C.P(hp[0], hp[1], hp[2] || 0); after += `<g class="a3-save${o.anim ? ' late' : ''}" style="--dur:${dur * 0.62}s"><circle cx="${r1(hx)}" cy="${r1(hy)}" r="4" class="a3-spark"/><text x="${r1(hx)}" y="${r1(hy - 7)}" text-anchor="middle">SAVE</text></g>`; }
    else if (pp.end === 'post') { const hp = L[12] || e, [hx, hy] = C.P(hp[0], hp[1], hp[2] || 0); after += `<g class="a3-save post${o.anim ? ' late' : ''}" style="--dur:${dur * 0.62}s"><circle cx="${r1(hx)}" cy="${r1(hy)}" r="4" class="a3-spark"/><text x="${r1(hx)}" y="${r1(hy - 7)}" text-anchor="middle">${/crossbar/i.test(sh.text) ? 'CROSSBAR' : 'POST'}</text></g>`; }
    else if (pp.end === 'blk') after += `<path d="M${r1(ex - 3)} ${r1(ey - 3)}l6 6m0-6l-6 6" class="a3-xm${o.anim ? ' late' : ''}" style="--dur:${dur}s"/>`;
    else if (pp.end === 'miss') after += `<circle cx="${r1(ex)}" cy="${r1(ey)}" r="2" class="a3-wide${o.anim ? ' late' : ''}" style="--dur:${dur}s"/>`;
  }
  const vb = o.zoom === 'a' ? boxOf(C, [[-8, -6], [104, -6], [-8, 91], [104, 91]]) : o.zoom === 'h' ? boxOf(C, [[96, -6], [208, -6], [96, 91], [208, 91]]) : `0 68 ${W} 160`;
  out.push(`<svg class="gc-svg a3 a3-rink" viewBox="${vb}" role="img" aria-label="${esc(o.label || 'The rink')}">${DEFS('a3n')}${d.h.logo ? LOGOF('a3lg', .3) : ''}<linearGradient id="a3ice" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#cfdde6"/><stop offset=".5" stop-color="#e9f1f5"/><stop offset="1" stop-color="#f6fafc"/></linearGradient></defs>`);
  out.push(ice(d));
  for (const s of S) { if (!s.s) continue; const [u, v] = nhUV(s), c = T[s.s].color, age = o.ages ? o.ages[s.k] : null, op = age == null ? 1 : [1, .82, .64, .5, .4][age] ?? .4;
    const oa = age == null ? '' : ` opacity="${op}" data-age="${age}"`;
    const disc = r => C.line(C.arc(u, v, r, 0, 360, 18), true);
    out.push(s.kind === 'goal' ? `<g class="a3-goal"${oa}><path d="${disc(4.4)}" class="a3-gl"/><path d="${disc(2.7)}" fill="${c}" class="a3-made"/><title>${esc(s.text)}</title></g>`
      : s.kind === 'shot' ? `<path d="${disc(1.7)}" fill="${c}" class="a3-made"${oa}><title>${esc(s.text)}</title></path>`
      : s.kind === 'miss' ? `<path d="${disc(1.7)}" stroke="${c}" class="a3-ring0"${oa}><title>${esc(s.text)}</title></path>`
      : `<g class="a3-miss" stroke="${c}"${oa}><path d="M${C.pt(u - 1.6, v - 1.6)}L${C.pt(u + 1.6, v + 1.6)}M${C.pt(u - 1.6, v + 1.6)}L${C.pt(u + 1.6, v - 1.6)}" class="a3-xo"/><path d="M${C.pt(u - 1.6, v - 1.6)}L${C.pt(u + 1.6, v + 1.6)}M${C.pt(u - 1.6, v + 1.6)}L${C.pt(u + 1.6, v - 1.6)}"/><title>${esc(s.text)}</title></g>`); }
  if (sh && sh.s) { const [u, v] = nhUV(sh); out.push(`<path d="${C.line(C.arc(u, v, 4.2, 0, 360, 24), true)}" class="a3-ring${o.anim ? '' : ' still'}" stroke="${T[sh.s].color}"/>`); }
  /* the far net sits behind the puck, the lamp lights on a goal */
  const lit = sh && sh.kind === 'goal' ? (sh.s === 'h' ? 'r' : 'l') : '';
  out.push(net(false).replace('class="a3-netn"', `class="a3-netn${lit === 'l' ? ` lit${o.anim ? ' late' : ''}` : ''}" style="--dur:${dur}s"`), net(true).replace('class="a3-netn"', `class="a3-netn${lit === 'r' ? ` lit${o.anim ? ' late' : ''}` : ''}" style="--dur:${dur}s"`));
  out.push(fly, after);
  out.push(nearBoards(d));
  out.push(banner(o, dur, 74));
  if (sh && sh.s && sh.name) { const [u, v] = nhUV(sh); out.push(pin(C, u, v, sh.name, sh.kind === 'goal' ? 'GOAL' : sh.how || '', T[sh.s].color, o.anim ? 'pop' : '')); }
  out.push('</svg>');
  return { svg: out.join(''), dur };
}

/* ════════════════ the game's flow, both sports ════════════════
   pts: [{ t: minutes in, m: home lead (or, for hockey, the shot-attempt edge) }], len: game length in minutes, marks: goals or
   lead changes [{ t, s: 'a'|'h' }], breaks: period lines. A stepped line above the middle is the home team ahead, below the away team. */
export function flow(d, { pts, len, marks = [], breaks = [], unit = 'pts', label = 'Game flow' }) {
  if (!pts || pts.length < 2) return '';
  const w = 360, h = 74, mid = h / 2, top = Math.max(6, ...pts.map(p => Math.abs(p.m))), X = t => r1(20 + (w - 20) * Math.min(1, t / len)), Y = m => r1(mid - (m / top) * (mid - 6));
  let D = `M${X(0)} ${Y(0)}`; for (const p of pts) D += `H${X(p.t)}V${Y(p.m)}`; const last = pts[pts.length - 1]; D += `H${X(last.t)}`;
  const area = `${D}V${mid}H${X(0)}Z`;
  const bl = breaks.map(t => `<path d="M${X(t)} 2V${h - 2}" class="a3f-br"/>`).join('');
  const mk = marks.map(m => `<circle cx="${X(m.t)}" cy="${m.s === 'h' ? 6 : h - 6}" r="3" fill="${(m.s === 'h' ? d.h : d.a).color}" class="a3f-mk"><title>${esc(m.text || '')}</title></circle>`).join('');
  const big = (k, f) => { const L = pts.map(p => p.m * (k === 'h' ? 1 : -1)); const b = Math.max(0, ...L); return b; };
  return `<div class="a3-flow"><div class="a3f-hd"><b>${esc(label)}</b><span style="--tc:${d.h.color}">${esc(d.h.ab)} ${unit === 'pts' ? `biggest lead ${big('h')}` : 'ahead'} ▲</span><span style="--tc:${d.a.color}">▼ ${esc(d.a.ab)} ${unit === 'pts' ? `biggest lead ${big('a')}` : 'ahead'}</span></div>
    <svg viewBox="0 0 ${w} ${h}" class="a3f-svg" role="img" aria-label="${esc(label)}"><defs><clipPath id="a3fu"><rect x="0" y="0" width="${w}" height="${mid}"/></clipPath><clipPath id="a3fd"><rect x="0" y="${mid}" width="${w}" height="${mid}"/></clipPath></defs>
      <path d="${area}" fill="${d.h.color}" clip-path="url(#a3fu)" class="a3f-a"/><path d="${area}" fill="${d.a.color}" clip-path="url(#a3fd)" class="a3f-a"/>
      <path d="M20 ${mid}H${w}" class="a3f-mid"/>${bl}<path d="${D}" class="a3f-ln"/>${mk}<circle cx="${X(last.t)}" cy="${Y(last.m)}" r="3.2" class="a3f-now"/></svg></div>`;
}
