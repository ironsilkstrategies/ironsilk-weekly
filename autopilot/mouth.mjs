/* ══ TALKING MOUTHS (Dec 25, Chris: "can we make the mouths move with the words") ══
   Each narrator portrait gets a jaw that drops with its own voice. The registry gives the mouth for a portrait as
   mouth: [cx, cy, w] in the 864×1080 portrait's pixels (the middle of the closed mouth line and its width). Once per video the
   portrait is drawn small (400 wide) and the patch around the mouth is warped into N openings: the lower jaw slides down on a soft
   falloff, the upper lip lifts a hair, and the gap between them is filled with a dark mouth and a hint of tongue. Only the patch is
   kept per opening, laid over the still portrait, so a frame costs one small extra image. Pure JS (node's zlib), no new packages. */
import zlib from 'node:zlib';

const SW = 400, PW = 864, PH = 1080;
/* the portrait's pixels at 400 wide, through resvg (already loaded for the frames) */
function pixels(R, jpeg) { const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}"><image width="${PW}" height="${PH}" href="data:image/jpeg;base64,${jpeg.toString('base64')}" xlink:href="data:image/jpeg;base64,${jpeg.toString('base64')}"/></svg>`;
  const r = new R.Resvg(svg, { fitTo: { mode: 'width', value: SW } }).render(); return { w: r.width, h: r.height, px: Buffer.from(r.pixels) }; }
/* a tiny PNG writer (RGBA, no filter) */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { if (zlib.crc32) return zlib.crc32(b) >>> 0; let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]), c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, c]); }
export function png(w, h, rgba) { const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]); }
const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
/* the openings: [null, patch1 … patchN-1]; a patch is { x, y, w, h, src } in the 400-wide portrait's pixels */
export function mouthPoses(R, jpeg, mouth, n = 6) { if (!mouth || mouth.length < 3) return null;
  const { w: W, h: H, px } = pixels(R, jpeg), s = W / PW, cx = mouth[0] * s, y0 = mouth[1] * s, a = Math.max(6, mouth[2] * s / 2);
  const bx = Math.max(0, Math.floor(cx - 1.7 * a)), by = Math.max(0, Math.floor(y0 - 1.0 * a)), bw = Math.min(W, Math.ceil(cx + 1.7 * a)) - bx, bh = Math.min(H, Math.ceil(y0 + 2.6 * a)) - by;
  const at = (x, y, c) => { x = Math.max(0, Math.min(W - 1.001, x)); y = Math.max(0, Math.min(H - 1.001, y)); const x0 = Math.floor(x), y0_ = Math.floor(y), fx = x - x0, fy = y - y0_;
    const i = (y0_ * W + x0) * 4 + c; return (px[i] * (1 - fx) + px[i + 4] * fx) * (1 - fy) + (px[i + W * 4] * (1 - fx) + px[i + W * 4 + 4] * fx) * fy; };
  const out = [null];
  for (let k = 1; k < n; k++) { const d = (k / (n - 1)) * 0.62 * Math.min(a, 32), o = Buffer.alloc(bw * bh * 4);
    for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) { const x = bx + xx, y = by + yy, dx = (x - cx) / (1.5 * a); let sy = y;
      if (y >= y0) { const dy = (y - y0) / (2.4 * a), r = Math.sqrt(dx * dx + dy * dy); sy = y - d * sm((1 - r) / 0.55); }
      else { const dy = (y0 - y) / (0.9 * a), r = Math.sqrt(dx * dx + dy * dy); sy = y + 0.2 * d * sm((1 - r) / 0.6); }
      const j = (yy * bw + xx) * 4; let rr = at(x, sy, 0), gg = at(x, sy, 1), bb = at(x, sy, 2);
      /* the open mouth between the lips */
      const ux = (x - cx) / (0.82 * a);
      if (Math.abs(ux) < 1) { const p = Math.sqrt(1 - ux * ux), top = y0 - 0.2 * d * p, bot = y0 + d * p * 0.96;
        if (y > top - 1 && y < bot + 1) { const e = Math.min(1, y - top + 1, bot + 1 - y) * Math.min(1, (1 - Math.abs(ux)) * 6), v = (y - top) / Math.max(1, bot - top);
          const tg = v > 0.62 ? (v - 0.62) / 0.38 : 0, mr = 22 + 70 * tg, mg = 8 + 22 * tg, mb = 12 + 28 * tg;
          rr = rr * (1 - e) + mr * e; gg = gg * (1 - e) + mg * e; bb = bb * (1 - e) + mb * e; } }
      /* fade the patch's own edges into the still portrait */
      const ex = Math.min(xx, bw - 1 - xx) / 6, ey = Math.min(yy, bh - 1 - yy) / 6;
      o[j] = rr; o[j + 1] = gg; o[j + 2] = bb; o[j + 3] = Math.round(255 * Math.min(1, ex, ey)); }
    out.push({ x: bx, y: by, w: bw, h: bh, src: 'data:image/png;base64,' + png(bw, bh, o).toString('base64') }); }
  return out; }
export const SCALE_W = SW;
