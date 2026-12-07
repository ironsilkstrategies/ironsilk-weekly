/* ═══ THE DAILY VIDEO · THE MACHINE'S SOUNDS (Dec 7) ═══════════════════════════════════════════════════════════════
   Dec 7, Chris: "can we add futuristic sound fx for how the video is transitioning moving parts like a machine or robot".
   So every move the video makes gets a sound, laid on motion.mjs's own cue sheet (cues()), synthesised here from nothing:
   no sample packs, no licences, no downloads, the same every run (a seeded noise source).
     boot     the sting powering up: an FM whine climbing out of a sub hum
     ratchet  the ring of milled teeth lighting: a run of tight metal clicks, rising
     lock     the badge or a chip seating: a low thud, a short metal ring, a puff of air
     blip     a letter, a chip or a result landing: a short digital chirp, panned by pitch
     type     a kicker typing on: tiny dry relay ticks
     servo    a headline line rising: a geared motor spinning up and settling
     slide    a card gliding in: a pneumatic rush ending in a small catch
     stamp    a stamp slamming: a sub hit, a clang, a hydraulic hiss
     spin     a chip spinning down: a turbine whine winding up
     count    a number counting: relay ticks that slow as the count eases in, the last one brighter
     chime    a count or the close resolving: a clean two-tone confirm
     charge   the split bar filling: a rising charge
     sweep    the gold beam wiping between parts: a resonant laser sweep, falling as the beam falls, crossing the stereo field
     hiss     a part lifting away: a short pneumatic release
   render(cues, seconds) hands back a 48 kHz stereo WAV the length of the video, peaking at -6 dBFS, for soundtrack.mjs
   to lay under the music (the music ducks a touch on each hit). */
export const SR = 48000;
const TAU = Math.PI * 2;

/* a seeded noise source, so a video sounds the same every time it's drawn */
function rng(seed = 1207) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; }; }

/* a state-variable filter (Chamberlin): bandpass / lowpass / highpass, its cutoff free to move every sample */
function svf() { let lo = 0, bp = 0; return (x, fc, q = 1.2) => { const f = 2 * Math.sin(Math.PI * Math.min(fc, SR / 6) / SR), d = 1 / Math.max(0.5, q);
  const hi = x - lo - d * bp; bp += f * hi; lo += f * bp; return { lo, bp, hi }; }; }

const expGlide = (a, b, x) => a * Math.pow(b / a, Math.max(0, Math.min(1, x)));
const decay = (t, tau) => Math.exp(-t / tau);
const att = (t, a) => (a <= 0 ? 1 : Math.min(1, t / a));

/* the bus every sound writes into */
function bus(seconds) { const n = Math.max(1, Math.ceil(seconds * SR)); return { L: new Float32Array(n), R: new Float32Array(n), n }; }
function put(B, t0, len, gain, pan, fn) { const s0 = Math.round(t0 * SR), m = Math.ceil(len * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < m; i++) { const k = s0 + i; if (k < 0) continue; if (k >= B.n) break; const v = fn(i / SR, i); if (typeof v === 'number') { B.L[k] += v * gl; B.R[k] += v * gr; } else { B.L[k] += v[0] * gl; B.R[k] += v[1] * gr; } } }

/* ── the voices ── */
const V = {
  boot(B, c, N) { const d = c.d || 0.75, f1 = svf(); let ph = 0, pm = 0, ps = 0;
    put(B, c.t, d + 0.25, 0.55, 0, t => { const x = t / d, f = expGlide(55, 620, x), idx = 3 * (1 - x) + 0.6;
      pm += TAU * f * 2.01 / SR; ph += TAU * f / SR + idx * Math.sin(pm) * TAU * f / SR * 0.15; ps += TAU * 46 / SR;
      const whine = Math.sin(ph) * (0.6 + 0.4 * Math.sin(TAU * (6 + 20 * x) * t)), sub = Math.sin(ps) * 0.8 * decay(t, 0.5), hiss = f1(N(), 2000 + 6000 * x, 3).bp * 0.25;
      const env = x < 1 ? Math.pow(x, 1.6) : decay(t - d, 0.05); return Math.tanh(1.8 * (whine * env + hiss * env + sub * att(t, 0.02) * (x < 1 ? 1 : decay(t - d, 0.08)))); }); },
  ratchet(B, c, N) { const n = c.n || 24, d = c.d || 0.5; for (let i = 0; i < n; i++) { const f = 2200 + i * (1600 / n), t0 = c.t + (i / n) * d, flt = svf(), pan = -0.5 + i / n;
    put(B, t0, 0.03, 0.22, pan, t => (flt(N(), 4200, 2).bp * decay(t, 0.0025) * 1.4 + Math.sin(TAU * f * t) * decay(t, 0.008))); } },
  lock(B, c, N) { const p = c.p ?? 0.4, base = 700 + p * 700, hp = svf(), hp2 = svf(); let ph = 0;
    put(B, c.t, 0.4, 0.8 * (c.g ?? 1), (p - 0.5) * 0.3, t => { ph += TAU * expGlide(120, 48, t / 0.09) / SR;
      const thud = Math.sin(ph) * decay(t, 0.07), click = hp(N(), 5000, 0.8).hi * decay(t, 0.003) * 0.9;
      const ring = (Math.sin(TAU * base * t) + 0.6 * Math.sin(TAU * base * 2.76 * t) + 0.35 * Math.sin(TAU * base * 5.4 * t)) * 0.28 * decay(t, 0.05);
      const puff = t > 0.03 ? hp2(N(), 3500, 0.7).hi * 0.18 * decay(t - 0.03, 0.06) * att(t - 0.03, 0.01) : 0; return Math.tanh(1.5 * (thud + click + ring + puff)); }); },
  blip(B, c) { const p = c.p ?? 0.5, f0 = 1300 + p * 1700; let ph = 0;
    put(B, c.t, 0.08, 0.2, (p - 0.5) * 0.8, t => { ph += TAU * f0 * (1 - 0.14 * Math.min(1, t / 0.045)) / SR; return Math.tanh(2.5 * Math.sin(ph)) * att(t, 0.002) * decay(t, 0.022); }); },
  type(B, c, N) { const n = Math.max(1, c.n || 12), d = c.d || 0.5; for (let i = 0; i < n; i++) { const flt = svf(), a = 0.55 + 0.45 * Math.abs(N()), fc = 3500 + 2500 * Math.abs(N()), t0 = c.t + (i / n) * d;
    put(B, t0, 0.012, 0.14 * a, N() * 0.25, t => flt(N(), fc, 1.5).bp * decay(t, 0.0018) * 2 + Math.sin(TAU * 1900 * t) * decay(t, 0.003) * 0.3); } },
  servo(B, c, N) { const d = c.d || 0.4, p = c.p ?? 0.4, base = 130 + p * 240, flt = svf(); let ph = 0, gp = 0;
    put(B, c.t, d + 0.1, 0.32, (p - 0.5) * 0.6, t => { const x = Math.min(1, t / d), f = base * (1 + 0.9 * Math.sin(Math.PI * Math.min(1, x * 1.15)));
      ph += TAU * f / SR; gp += TAU * f * 0.25 / SR; let s = 0; for (let k = 1; k <= 7; k++) s += Math.sin(ph * k) / k;
      const gear = 0.7 + 0.3 * Math.sign(Math.sin(gp)), buzz = flt(N(), f * 3.2, 4).bp * 0.6, env = att(t, 0.03) * (t < d ? 1 : decay(t - d, 0.03));
      return Math.tanh(1.4 * (s * 0.55 * gear + buzz)) * env; }); },
  slide(B, c, N) { const d = c.d || 0.45, flt = svf();
    put(B, c.t, d, 0.3, -0.3 + (c.p ?? 0.5) * 0.6, t => { const x = t / d; return flt(N(), expGlide(700, 3800, x), 2.5).bp * Math.sin(Math.PI * Math.min(1, x)) * (0.6 + 0.4 * x); });
    V.lock(B, { t: c.t + d - 0.02, p: 0.85, g: 0.3 }, N); },
  stamp(B, c, N) { const sm = c.small ? 0.5 : 1, p = c.p ?? 0.45, lp = svf(), hp = svf(); let ph = 0;
    put(B, c.t, c.small ? 0.35 : 0.6, 0.95 * sm, (p - 0.5) * 0.3, t => { ph += TAU * expGlide(78, 36, t / 0.16) / SR;
      const sub = Math.sin(ph) * decay(t, c.small ? 0.08 : 0.15) * 1.1, body = lp(N(), 500, 0.8).lo * decay(t, 0.025) * 1.4;
      const b = 260 + p * 140, clang = (Math.sin(TAU * b * t) + 0.7 * Math.sin(TAU * b * 1.58 * t) + 0.5 * Math.sin(TAU * b * 2.33 * t) + 0.3 * Math.sin(TAU * b * 3.07 * t)) * 0.3 * decay(t, c.small ? 0.06 : 0.14);
      const hiss = t > 0.03 ? hp(N(), 2600, 0.7).hi * 0.22 * decay(t - 0.03, c.small ? 0.05 : 0.12) * att(t - 0.03, 0.015) : 0; return Math.tanh(1.6 * (sub + body + clang + hiss)); }); },
  spin(B, c) { const d = c.d || 0.6; let a = 0, b = 0;
    put(B, c.t, d + 0.05, 0.22, 0, t => { const x = Math.min(1, t / d), f = expGlide(260, 1500, x); a += TAU * f / SR; b += TAU * f * 1.012 / SR;
      const trem = 0.55 + 0.45 * Math.sin(TAU * (8 + 34 * x) * t), sl = Math.sin(a) + 0.5 * Math.sin(2 * a) + 0.25 * Math.sin(3 * a), sr = Math.sin(b) + 0.5 * Math.sin(2 * b) + 0.25 * Math.sin(3 * b);
      const env = Math.pow(x, 1.3) * (t < d ? 1 : decay(t - d, 0.015)); return [Math.tanh(sl * trem * env * 1.2), Math.tanh(sr * trem * env * 1.2)]; }); },
  count(B, c, N) { const n = Math.max(2, c.n || 8), d = c.d || 1; for (let k = 1; k <= n; k++) { const x = 1 - Math.pow(1 - k / n, 1 / 3), last = k === n, f = last ? 3100 : 2100 + k * 40, flt = svf(); let ph = 0;
    put(B, c.t + x * d, last ? 0.09 : 0.035, last ? 0.24 : 0.15, last ? 0 : (k % 2 ? -0.25 : 0.25), t => { ph += TAU * f / SR; return Math.tanh(3 * Math.sin(ph)) * decay(t, last ? 0.03 : 0.008) + flt(N(), 5000, 2).bp * decay(t, 0.002); }); } },
  chime(B, c) { const p = c.p ?? 0.6, f = 660 * (1 + p * 0.5), d = c.d || 0.8;
    put(B, c.t, d, 0.2, 0, t => { const e = att(t, 0.004) * decay(t, d / 3.5), fm = Math.sin(TAU * f * 3.5 * t) * 0.6 * decay(t, 0.04);
      return [(Math.sin(TAU * f * t + fm) + 0.6 * Math.sin(TAU * f * 1.5 * t)) * e * 0.6, (Math.sin(TAU * f * 1.003 * t + fm) + 0.6 * Math.sin(TAU * f * 1.5 * 1.004 * t)) * e * 0.6]; }); },
  charge(B, c, N) { const d = c.d || 0.9, flt = svf(); let ph = 0;
    put(B, c.t, d + 0.05, 0.22, 0, t => { const x = Math.min(1, t / d), f = expGlide(180, 1300, x); ph += TAU * f / SR; let s = 0; for (let k = 1; k <= 6; k++) s += Math.sin(ph * k) / k;
      return flt(s, 600 + 5000 * x, 2).lo * Math.pow(x, 1.2) * (t < d ? 1 : decay(t - d, 0.02)); }); },
  sweep(B, c, N) { const d = c.d || 0.46, flt = svf(); let ph = 0;
    put(B, c.t, d + 0.1, 0.36, 0, t => { const x = Math.min(1, t / d), io = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const fc = expGlide(6500, 650, io); ph += TAU * expGlide(2600, 420, io) / SR; const env = Math.sin(Math.PI * x);
      const v = (flt(N(), fc, 9).bp * 0.9 + Math.sin(ph) * 0.35) * env, pan = -0.8 + 1.6 * io;
      return [v * Math.cos((pan + 1) * Math.PI / 4) * 1.41, v * Math.sin((pan + 1) * Math.PI / 4) * 1.41]; }); },
  hiss(B, c, N) { const d = c.d || 0.3, hp = svf(); let ph = 0;
    put(B, c.t, d + 0.05, 0.16, 0, t => { ph += TAU * expGlide(95, 55, t / d) / SR; return hp(N(), 2400, 0.7).hi * att(t, 0.01) * decay(t, d / 3) + Math.sin(ph) * 0.4 * decay(t, 0.06); }); },
};
export const KINDS = Object.keys(V);

/* ── render(): the cue sheet in, a WAV out ── */
export function render(cues, seconds, opt = {}) { const B = bus(seconds), N = rng(opt.seed || 1207);
  for (const c of cues || []) { const f = V[c && c.kind]; if (f && Number.isFinite(c.t)) f(B, c, N); }
  /* a small metal room: two short feedback echoes, so the parts sound like they live in the same machine */
  const room = (X, dl, fb, mix) => { const n = Math.round(dl * SR), buf = new Float32Array(n); let w = 0; for (let i = 0; i < X.length; i++) { const y = buf[w]; buf[w] = X[i] + y * fb; X[i] += y * mix; w = (w + 1) % n; } };
  room(B.L, 0.031, 0.32, 0.16); room(B.R, 0.043, 0.32, 0.16); room(B.L, 0.067, 0.2, 0.08); room(B.R, 0.053, 0.2, 0.08);
  let pk = 0; for (let i = 0; i < B.n; i++) pk = Math.max(pk, Math.abs(B.L[i]), Math.abs(B.R[i]));
  const g = pk > 0 ? (opt.peak || 0.5) / pk : 0, fadeN = Math.min(B.n, Math.round(0.05 * SR));
  const out = Buffer.alloc(44 + B.n * 4); out.write('RIFF', 0); out.writeUInt32LE(36 + B.n * 4, 4); out.write('WAVE', 8); out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22);
  out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(B.n * 4, 40);
  for (let i = 0; i < B.n; i++) { const tail = i > B.n - fadeN ? (B.n - i) / fadeN : 1, l = Math.max(-1, Math.min(1, B.L[i] * g * tail)), r = Math.max(-1, Math.min(1, B.R[i] * g * tail));
    out.writeInt16LE(Math.round(l * 32767), 44 + i * 4); out.writeInt16LE(Math.round(r * 32767), 46 + i * 4); }
  return { wav: out, peak: +(pk * g).toFixed(4), raw: pk, events: (cues || []).filter(c => V[c && c.kind]).length }; }
