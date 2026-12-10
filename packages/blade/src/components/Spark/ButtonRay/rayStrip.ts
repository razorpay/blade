/**
 * The Ray hover's strip: the bottom strip of flow 9's landing card (Razorsensation 3 "card light" pmvpan246 / "card dark"
 * pmvpb3zz3) at the opened button's size, drawn on a 2D canvas, pixel for pixel as the RazorSense engine drew it from those comps.
 * The engine (37.8 KB gzipped then), its stage and a comp (2.3 KB) were downloaded for this strip alone (the bundle review); this is
 * the part of the engine the strip uses, step for step, on the CPU: about 7 KB, a frame in 0.4 to 0.9 ms on a laptop (its set-up made
 * once for the strip's size and shared by the strips of that size; each frame's sweep and mask rastered and blurred only over the
 * texels its pixels read, and a blurred texel whose taps all read one value summed once for that value: the same frames, bit for bit).
 *
 * What the engine does for it, and so what this does (freshEngine.ts's names in brackets):
 * - two shapes, in a grid of texels each, sized as the engine sizes them for the view (Ot, Ut, Bt/It/_t): the lit rectangle (s9,
 *   convex: each texel the coverage of its nearest edge, no MSAA) and the sweep (s11, keyframed along x: 4x MSAA, non-zero);
 * - each blurred (a Gaussian, its taps merged in pairs for linear sampling, as Qe), into half floats;
 * - the rectangle seen through the blurred sweep (its matte), into the composite's grid (FS_COMP, B-spline for a coarser layer);
 * - per pixel (FS_MAIN): the bands (a sawtooth across the card at 14.95°, box-filtered over a pixel) push where the composite is
 *   read (5.5 across, 64.4 down), its value is a colour from the comp's colour line (1024 entries, smoothed), the pixel's alpha is
 *   the sweep blurred again (56, the colour mask), and a ±1/255 dither.
 * Against the engine's own frames (every 1/60 s of the play and its hold, at every Button size, light and dark, at 1x, 1.5x and 2x
 * screens): no channel of any pixel more than 1/255 apart (the GPU's float rounding), the mean a few hundredths of a level.
 */

type StripMode = 'light' | 'dark';

// ---- the comps' numbers (comp px; a shape's x and y from the comp's middle) ----
const COMP_W = 3024;
const COMP_H = 1964;
/** the card, and the strip cut from its bottom: as wide as the button at `CARD_SCALE` (the comp is made at 2x), `CARD_AT` along */
const CARD = { x: -510.67, y: 477.5, w: 530.66, h: 480 };
const CARD_SCALE = 0.768;
const CARD_AT = 0.5;

type Shape = {
  x: number;
  y: number;
  sx: number;
  sy: number;
  /** its blur across and down (comp px) */
  bh: number;
  bv: number;
  /** its outline: each point's x, y, its in-handle's and its out-handle's offsets */
  pts: readonly (readonly number[])[];
};
/** s9: the lit rectangle, seen through the blurred sweep */
const RECT: Shape = {
  x: -485.77,
  y: 695.52,
  sx: 1.1762,
  sy: 1.252,
  bh: 400,
  bv: 400,
  pts: [
    [-447.25, -212.8, 0, 0, 0, 0],
    [447.25, -212.8, 0, 0, 0, 0],
    [447.25, 212.8, 0, 0, 0, 0],
    [-447.25, 212.8, 0, 0, 0, 0],
  ],
};
/** s11: the sweep, moved along x (SWEEP_TO, SWEEP_EASE, SWEEP_END); also the colour mask, blurred MASK_BLUR */
const SWEEP: Shape = {
  x: -1133.1,
  y: 771,
  sx: 1.3956,
  sy: 0.8865,
  bh: 400,
  bv: 457,
  pts: [
    [-253.93, -35.86, 0, 0, 0, 0],
    [-260.54, -27.05, 0, 0, 0, 0],
    [
      74.38,
      -129.79,
      -154.18314739180283,
      -39.02138067644282,
      154.18314739180283,
      39.02138067644282,
    ],
    [321.28, -3.42, 0, 0, 0, 0],
    [92.64, 117.08, 0, 0, 0, 0],
    [-69.21, 118.26, 0, 0, 0, 0],
    [-145.43, 50.15, 0, 0, 0, 0],
    [-151.66, 27.93, 0, 0, 0, 0],
  ],
};
const SWEEP_TO = -3.2;
const SWEEP_EASE = [0, 0.532, 0.296, 1.022];
/** when the sweep arrives (s): the strip holds from then on */
const SWEEP_END: Record<StripMode, number> = { light: 2.4168, dark: 2.4199 };
const MASK_BLUR = 56;
/** the bands: one ramp from 0 to 1 a period (38.65, scaled 1.25), at this angle; how far they push the composite's read */
const BAND = 38.65 * 1.25;
const BAND_ANGLE = (14.95 * Math.PI) / 180;
const PUSH_H = 5.5;
const PUSH_V = 64.4;
/** the colour line's stops (by position), and how much it's smoothed (of its length) */
const STOPS: Record<StripMode, readonly (readonly [number, string])[]> = {
  light: [
    [0, '#ffffff'],
    [0.0771, '#ededed'],
    [0.1633, '#ffffff'],
    [0.232, '#e0eaff'],
  ],
  dark: [
    [0, '#131315'],
    [0.194, '#1a183e'],
    [0.2349, '#1d398b'],
    [0.3053, '#9198fd'],
    [1, '#131315'],
  ],
};
const SMOOTH = 0.013;
/** the engine's own timeline, played once: it drew (re-dithered) frames till here */
const TIMELINE_END = 6;

// ---- the engine's arithmetic ----
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
/** a grid's texel steps: down (Bt), up to 128 (It), up (_t), in quarter octaves */
const stepDown = (e: number): number =>
  e > 1 ? Math.max(1, 2 ** (Math.floor(4 * Math.log2(e) + 1e-9) / 4)) : e;
const pad128 = (e: number): number => (e > 0 ? 128 * Math.ceil(e / 128) : e);
const stepUp = (e: number): number => (e > 0 ? 2 ** (Math.ceil(4 * Math.log2(e) - 1e-9) / 4) : e);
/** the texels of a grid's axis the view needs (Ut) */
const cropAxis = (
  from: number,
  to: number,
  origin: number,
  k: number,
  size: number,
  margin: number,
): [number, number] => {
  let a = Math.max(0, Math.floor((from - margin - origin) * k));
  let b = Math.min(size, Math.ceil((to + margin - origin) * k));
  if (b - a < 8) {
    b = Math.min(size, Math.max(b, a + 8));
    a = Math.max(0, b - 8);
  }
  return [a, b - a];
};

/* eslint-disable no-bitwise -- the engine's half floats and its dither hash are bit operations on 32-bit words, done as the GPU does them */
// half floats (the engine's RGBA16F textures): round to nearest even at 10 bits
const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);
const toHalf = (v: number): number => {
  if (v === 0) return 0;
  f32[0] = v;
  const x = u32[0];
  const e = (x >>> 23) & 0xff;
  if (e < 103) return 0;
  const shift = e >= 113 ? 13 : 13 + (113 - e);
  const half = 1 << (shift - 1);
  const rem = x & ((1 << shift) - 1);
  let m = x - rem;
  if (rem > half || (rem === half && (m >>> shift) & 1)) m += 1 << shift;
  u32[0] = m >>> 0;
  return f32[0];
};
/* eslint-enable no-bitwise */

/** a layer's grid (Ot): texels per comp px, its size, and where it starts (comp px), cropped to what the view sees (`view`) */
type Grid = {
  kx: number;
  ky: number;
  w: number;
  h: number;
  x0: number;
  y0: number;
  sx: number;
  sy: number;
};
const gridFor = (bh: number, bv: number, n: number, pad: number, view: number[]): Grid => {
  const s = 0.5 * bh;
  const l = 0.5 * bv;
  const kx = n / stepDown(s * n > 5 ? (s * n) / 5 : 1);
  const ky = n / stepDown(l * n > 5 ? (l * n) / 5 : 1);
  const px = pad128(Math.ceil(3 * s + pad + 4));
  const py = pad128(Math.ceil(3 * l + pad + 4));
  const fw = Math.max(8, Math.ceil((COMP_W + 2 * px) * kx));
  const fh = Math.max(8, Math.ceil((COMP_H + 2 * py) * ky));
  const [ix, w] = cropAxis(view[0], view[2], -px, kx, fw, 3 * s + 8 / kx + 4);
  const [iy, h] = cropAxis(view[1], view[3], -py, ky, fh, 3 * l + 8 / ky + 4);
  return { kx, ky, w, h, x0: -px + ix / kx, y0: -py + iy / ky, sx: s * kx, sy: l * ky };
};

/** a shape's outline in its grid's texels (flattened as the engine does: 0.1 texel) */
const outline = (shape: Shape, x: number, g: Grid): number[] => {
  // (comp px to texels: x' = kx * (ox + sx * px) - x0 * kx, likewise y)
  const ox = COMP_W / 2 + x;
  const oy = COMP_H / 2 + shape.y;
  const mx = (px: number): number => g.kx * (ox + shape.sx * px) - g.x0 * g.kx;
  const my = (py: number): number => g.ky * (oy + shape.sy * py) - g.y0 * g.ky;
  const out: number[] = [];
  const add = (px: number, py: number): void => {
    const k = out.length;
    if (k >= 2 && Math.abs(px - out[k - 2]) < 1e-4 && Math.abs(py - out[k - 1]) < 1e-4) return;
    out.push(px, py);
  };
  const { pts } = shape;
  add(mx(pts[0][0]), my(pts[0][1]));
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    const ax = mx(p[0]);
    const ay = my(p[1]);
    const bx = mx(p[0] + p[4]);
    const by = my(p[1] + p[5]);
    const cx = mx(q[0] + q[2]);
    const cy = my(q[1] + q[3]);
    const dx = mx(q[0]);
    const dy = my(q[1]);
    const bend = Math.max(
      Math.hypot(ax - 2 * bx + cx, ay - 2 * by + cy),
      Math.hypot(bx - 2 * cx + dx, by - 2 * cy + dy),
    );
    const steps = Math.max(1, Math.min(256, Math.ceil(Math.sqrt((0.75 * bend) / 0.1))));
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      const v = 1 - u;
      const w0 = v * v * v;
      const w1 = 3 * v * v * u;
      const w2 = 3 * v * u * u;
      const w3 = u * u * u;
      add(w0 * ax + w1 * bx + w2 * cx + w3 * dx, w0 * ay + w1 * by + w2 * cy + w3 * dy);
    }
  }
  const m = out.length;
  if (m >= 4 && Math.abs(out[m - 2] - out[0]) < 1e-4 && Math.abs(out[m - 1] - out[1]) < 1e-4) {
    out.length = m - 2;
  }
  return out;
};
/** a vertex as the GPU rasterises it: a 32-bit float, snapped to 1/256 of a texel */
const snap = (v: number): number => Math.round(Math.fround(v) * 256) / 256;

/** the sweep's coverage: 4x MSAA at the standard sample spots, non-zero winding, resolved to 8 bits (rows `from` to `to`) */
const SAMPLES = [0.375, 0.125, 0.875, 0.375, 0.125, 0.625, 0.625, 0.875];
const LEVELS = [0, 64 / 255, 128 / 255, 191 / 255, 1];
/**
 * a sample row's crossings of the outline `p` at `y`, sorted along x into `xs` (their directions into `dirs`): how many. Only
 * its edges `edges[from..to)` are tried: those that may cross the row, in order.
 */
const crossingsAt = (
  p: number[],
  edges: Int32Array,
  [from, to]: number[],
  y: number,
  xs: Float64Array,
  dirs: Int8Array,
): number => {
  const n = p.length / 2;
  let crossings = 0;
  for (let l = from; l < to; l++) {
    const e = edges[l];
    const ax = p[2 * e];
    const ay = p[2 * e + 1];
    const bx = p[(2 * e + 2) % (2 * n)];
    const by = p[(2 * e + 3) % (2 * n)];
    const dir = ay <= y && by > y ? 1 : by <= y && ay > y ? -1 : 0;
    if (dir) {
      const xc = ax + ((y - ay) * (bx - ax)) / (by - ay);
      // (sorted as they're added: a few)
      let at = crossings;
      while (at > 0 && xs[at - 1] > xc) {
        xs[at] = xs[at - 1];
        dirs[at] = dirs[at - 1];
        at--;
      }
      xs[at] = xc;
      dirs[at] = dir;
      crossings++;
    }
  }
  return crossings;
};
const rasterMsaa = (
  pts: number[],
  g: Grid,
  out: Float32Array,
  [x0, x1, y0, y1]: number[],
): void => {
  const p = pts.map(snap);
  const n = p.length / 2;
  // each row's edges that may cross it (a row's margin either side), listed in order: the crossings come out as from all of them
  const rows = Math.max(0, y1 - y0);
  const starts = new Int32Array(rows + 1);
  const spans = new Int32Array(2 * n);
  for (let e = 0; e < n; e++) {
    const ay = p[2 * e + 1];
    const by = p[(2 * e + 3) % (2 * n)];
    spans[2 * e] = Math.max(y0, Math.floor(Math.min(ay, by)) - 1);
    spans[2 * e + 1] = Math.min(y1 - 1, Math.floor(Math.max(ay, by)) + 1);
    for (let j = spans[2 * e]; j <= spans[2 * e + 1]; j++) starts[j - y0 + 1]++;
  }
  for (let r = 0; r < rows; r++) starts[r + 1] += starts[r];
  const edges = new Int32Array(starts[rows]);
  const next = starts.slice(0, rows);
  for (let e = 0; e < n; e++) {
    for (let j = spans[2 * e]; j <= spans[2 * e + 1]; j++) edges[next[j - y0]++] = e;
  }
  const count = new Uint8Array(g.w);
  const xs = new Float64Array(n);
  const dirs = new Int8Array(n);
  for (let j = y0; j < y1; j++) {
    count.fill(0, x0, x1);
    const row = [starts[j - y0], starts[j - y0 + 1]];
    for (let k = 0; k < 4; k++) {
      const sx = SAMPLES[2 * k];
      const crossings = crossingsAt(p, edges, row, j + SAMPLES[2 * k + 1], xs, dirs);
      // a sample counts a crossing to its right (x < crossing): past each crossing, the winding drops by its direction
      let wind = 0;
      for (let c = 0; c + 1 < crossings; c++) {
        wind -= dirs[c];
        const i0 = wind ? Math.max(x0, Math.ceil(xs[c] - sx)) : 0;
        const i1 = wind ? Math.min(x1, Math.ceil(xs[c + 1] - sx)) : 0;
        for (let i = i0; i < i1; i++) count[i]++;
      }
    }
    for (let i = x0; i < x1; i++) out[j * g.w + i] = LEVELS[count[i]];
  }
};

/**
 * one triangle of the rectangle's fan (rasterConvex, below): the texels whose middles it holds take its edge's coverage,
 * clamp(distance inside + 0.5). `edge` is the edge's normal and a point on it: nx, ny, x, y.
 */
const coverTriangle = (tri: number[][], edge: number[], g: Grid, out: Float32Array): void => {
  const area =
    (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) -
    (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]);
  if (!area) return;
  const s = Math.sign(area);
  const [nx, ny, ex, ey] = edge;
  const x0 = Math.max(0, Math.floor(Math.min(tri[0][0], tri[1][0], tri[2][0])));
  const x1 = Math.min(g.w - 1, Math.ceil(Math.max(tri[0][0], tri[1][0], tri[2][0])));
  const y0 = Math.max(0, Math.floor(Math.min(tri[0][1], tri[1][1], tri[2][1])));
  const y1 = Math.min(g.h - 1, Math.ceil(Math.max(tri[0][1], tri[1][1], tri[2][1])));
  // inside an edge, or on it where the top-left rule gives it the texel (the framebuffer's y up)
  const isInside = (k: number, px: number, py: number): boolean => {
    const [ax, ay] = tri[k];
    const [bx, by] = tri[(k + 1) % 3];
    const side = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) * s;
    if (side) return side > 0;
    const dy = (by - ay) * s;
    return dy < 0 || (dy === 0 && (bx - ax) * s > 0);
  };
  for (let j = y0; j <= y1; j++) {
    for (let i = x0; i <= x1; i++) {
      const px = i + 0.5;
      const py = j + 0.5;
      if (isInside(0, px, py) && isInside(1, px, py) && isInside(2, px, py)) {
        const d = Math.fround(Math.fround(px - ex) * nx + Math.fround(py - ey) * ny) + 0.5;
        out[j * g.w + i] = Math.round(clamp(d, 0, 1) * 255) / 255;
      }
    }
  }
};

/**
 * the rectangle's coverage (convex: the engine draws it with no MSAA): a fan of triangles from its points' middle to its points
 * pushed out a texel, each giving the texels whose middles it holds its own edge's coverage, clamp(distance inside + 0.5)
 */
const rasterConvex = (p: number[], g: Grid, out: Float32Array): void => {
  const n = p.length / 2;
  // (its turning's sign: the first turn that isn't straight on; every turn is the same way)
  let sgn = 0;
  for (let e = 0; e < n && !sgn; e++) {
    const a = 2 * e;
    const b = 2 * ((e + 1) % n);
    const c = 2 * ((e + 2) % n);
    const [ux, uy, vx, vy] = [p[b] - p[a], p[b + 1] - p[a + 1], p[c] - p[b], p[c + 1] - p[b + 1]];
    const turn = ux * vy - uy * vx;
    if (Math.abs(turn) > 1e-9 * (Math.hypot(ux, uy) * Math.hypot(vx, vy) + 1e-12))
      sgn = Math.sign(turn);
  }
  const f = p.map(Math.fround);
  const normal = (a: number, b: number): number[] => {
    const dx = f[2 * b] - f[2 * a];
    const dy = f[2 * b + 1] - f[2 * a + 1];
    const len = Math.hypot(dx, dy) || 1;
    return [(-dy / len) * sgn, (dx / len) * sgn];
  };
  let cx = 0;
  let cy = 0;
  for (let e = 0; e < n; e++) {
    cx += f[2 * e];
    cy += f[2 * e + 1];
  }
  const mid = [snap(cx / n), snap(cy / n)];
  const outer: number[][] = [];
  for (let e = 0; e < n; e++) {
    const a = normal((e + n - 1) % n, e);
    const b = normal(e, (e + 1) % n);
    let ox = -(a[0] + b[0]);
    let oy = -(a[1] + b[1]);
    const l = ox * ox + oy * oy;
    if (l > 1e-12) {
      const k = Math.min(4, 2 / l);
      ox *= k;
      oy *= k;
    } else [ox, oy] = [-a[0], -a[1]];
    outer.push([snap(f[2 * e] + ox), snap(f[2 * e + 1] + oy)]);
  }
  for (let e = 0; e < n; e++) {
    const [nx, ny] = normal(e, (e + 1) % n).map(Math.fround);
    coverTriangle([mid, outer[e], outer[(e + 1) % n]], [nx, ny, f[2 * e], f[2 * e + 1]], g, out);
  }
};

/** a Gaussian's taps as the engine makes them: pairs merged for linear sampling, 24 at most (offsets, and their weights) */
type Taps = { at: Float64Array; wt: Float64Array };
const tapsFor = (sigma: number): Taps => {
  const n = Math.max(1, Math.min(46, Math.ceil(3 * sigma)));
  const w: number[] = [];
  let sum = 0;
  for (let t = 0; t <= n; t++) {
    w[t] = Math.exp((-t * t) / (2 * sigma * sigma));
    sum += t ? 2 * w[t] : w[t];
  }
  const at = [0];
  const wt = [w[0] / sum];
  for (let e = 1; e <= n && at.length < 24; e += 2) {
    const a = w[e] / sum;
    const b = e + 1 <= n ? w[e + 1] / sum : 0;
    at.push(a + b > 0 ? (e * a + (e + 1) * b) / (a + b) : e);
    wt.push(a + b);
  }
  return { at: Float64Array.from(at), wt: Float64Array.from(wt) };
};

/** a linear read along a line of texels (`base` its first, `stride` apart, `size` of them) at `at`: nothing past its ends */
const lineRead = (
  src: Float32Array,
  base: number,
  stride: number,
  size: number,
  at: number,
): number => {
  if (at < 0 || at > size) return 0;
  const f = at - 0.5;
  const i = Math.floor(f);
  const a = src[base + (i < 0 ? 0 : i) * stride];
  const b = src[base + (i + 1 > size - 1 ? size - 1 : i + 1) * stride];
  return a + (b - a) * (f - i);
};

/** a blur pass's sum where all `n` taps read one value c (as the taps are added, in their order), in half floats */
const flatSum = (c: number, wt: ArrayLike<number>, n: number): number => {
  let v = c * wt[0];
  for (let k = 1; k < n; k++) v += (c + c) * wt[k];
  return toHalf(v);
};

/**
 * one pass of a blur, along x or y, into half floats: each tap a linear read of `src`, nothing past its edge. Only the texels
 * in `box` (x0, x1, y0, y1) are written.
 */
const blurPass = (
  src: Float32Array,
  out: Float32Array,
  g: Grid,
  taps: Taps,
  alongX: boolean,
  [x0, x1, y0, y1]: number[],
  runs: Int32Array,
): void => {
  const size = alongX ? g.w : g.h;
  const stride = alongX ? 1 : g.w;
  const { at: offsets, wt } = taps;
  // (a texel p's taps read texels p - ceil(far) to p + floor(far) + 1: `reach` either side holds them all)
  const far = offsets[offsets.length - 1];
  const reach = Math.ceil(far) + 1;
  // where each texel's run of equal values along the pass began, over the texels the box's taps read
  const lo = Math.max(0, (alongX ? x0 : y0) - reach);
  const hi = Math.min(size - 1, (alongX ? x1 : y1) - 1 + reach);
  for (let j = alongX ? y0 : lo; j < (alongX ? y1 : hi + 1); j++) {
    for (let i = alongX ? lo : x0; i < (alongX ? hi + 1 : x1); i++) {
      const k = j * g.w + i;
      const p = alongX ? i : j;
      runs[k] = p > lo && src[k] === src[k - stride] ? runs[k - stride] : p;
    }
  }
  // a texel whose taps all read one value c: the same sum, in the same order, worked out once for c
  let sumFor = NaN;
  let sum = 0;
  for (let j = y0; j < y1; j++) {
    for (let i = x0; i < x1; i++) {
      const base = alongX ? j * g.w : i;
      const p = alongX ? i : j;
      const at = p + 0.5;
      const last = base + Math.min(size - 1, p + reach) * stride;
      const c = src[last];
      // (one value all through, and no read past the edge, which reads 0, unless that value is 0)
      if (runs[last] <= Math.max(0, p - reach) && (c === 0 || (at >= far && at + far <= size))) {
        if (c !== sumFor) {
          sumFor = c;
          sum = flatSum(c, wt, offsets.length);
        }
        out[j * g.w + i] = sum;
      } else {
        let v = lineRead(src, base, stride, size, at) * wt[0];
        for (let k = 1; k < offsets.length; k++) {
          const d = offsets[k];
          v +=
            (lineRead(src, base, stride, size, at + d) +
              lineRead(src, base, stride, size, at - d)) *
            wt[k];
        }
        out[j * g.w + i] = toHalf(v);
      }
    }
  }
};

/** bilinear read of a grid at texel coordinates (texel i's middle at i + 0.5), clamped to its edge */
const bilinear = (src: Float32Array, w: number, h: number, x: number, y: number): number => {
  const fx = x - 0.5;
  const fy = y - 0.5;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const ax = fx - i;
  const i0 = i < 0 ? 0 : i > w - 1 ? w - 1 : i;
  const i1 = i + 1 < 0 ? 0 : i + 1 > w - 1 ? w - 1 : i + 1;
  const r0 = (j < 0 ? 0 : j > h - 1 ? h - 1 : j) * w;
  const r1 = (j + 1 < 0 ? 0 : j + 1 > h - 1 ? h - 1 : j + 1) * w;
  const a = src[r0 + i0] + (src[r0 + i1] - src[r0 + i0]) * ax;
  const b = src[r1 + i0] + (src[r1 + i1] - src[r1 + i0]) * ax;
  return a + (b - a) * (fy - j);
};
/** a linear read of a grid's four texels: rows `r0`, `r1` (their first texels), columns `i0`, `i1`, `ax` and `ay` between them */
const quad = (
  src: Float32Array,
  r0: number,
  r1: number,
  i0: number,
  i1: number,
  ax: number,
  ay: number,
): number => {
  const a = src[r0 + i0] + (src[r0 + i1] - src[r0 + i0]) * ax;
  const b = src[r1 + i0] + (src[r1 + i1] - src[r1 + i0]) * ax;
  return a + (b - a) * ay;
};
/**
 * where a linear read at texel coordinate `at` falls along an axis of `size` texels (as bilinear reads it): its two texels, clamped
 * to the edge, and how far between, into `ints` (the texels times `stride`) and `fracs` at `k`
 */
const linearTap = (
  at: number,
  size: number,
  stride: number,
  ints: Int32Array,
  k: number,
  fracs: Float32Array,
  f: number,
): void => {
  const p = at - 0.5;
  const i = Math.floor(p);
  ints[k] = (i < 0 ? 0 : i > size - 1 ? size - 1 : i) * stride;
  ints[k + 1] = (i + 1 < 0 ? 0 : i + 1 > size - 1 ? size - 1 : i + 1) * stride;
  fracs[f] = p - i;
};

/** a B-spline read of a grid at uv (the engine's bsp: four linear reads, each weighted by a pair of the cubic's weights) */
const smooth = (src: Float32Array, w: number, h: number, u: number, v: number): number => {
  const stx = u * w - 0.5;
  const sty = v * h - 0.5;
  const ix = Math.floor(stx);
  const iy = Math.floor(sty);
  const fx = stx - ix;
  const fy = sty - iy;
  const fx2 = fx * fx;
  const fy2 = fy * fy;
  const fx3 = fx2 * fx;
  const fy3 = fy2 * fy;
  // (the cubic's four weights each way: (1 - 3f + 3f² - f³)/6, (4 - 6f² + 3f³)/6, (1 + 3f + 3f² - 3f³)/6, f³/6)
  const x0 = (1 - 3 * fx + 3 * fx2 - fx3) / 6;
  const x1 = (4 - 6 * fx2 + 3 * fx3) / 6;
  const x2 = (1 + 3 * fx + 3 * fx2 - 3 * fx3) / 6;
  const x3 = fx3 / 6;
  const y0 = (1 - 3 * fy + 3 * fy2 - fy3) / 6;
  const y1 = (4 - 6 * fy2 + 3 * fy3) / 6;
  const y2 = (1 + 3 * fy + 3 * fy2 - 3 * fy3) / 6;
  const y3 = fy3 / 6;
  const gx0 = x0 + x1;
  const gx1 = x2 + x3;
  const gy0 = y0 + y1;
  const gy1 = y2 + y3;
  const tx0 = ix - 0.5 + x1 / gx0;
  const tx1 = ix + 1.5 + x3 / gx1;
  const ty0 = iy - 0.5 + y1 / gy0;
  const ty1 = iy + 1.5 + y3 / gy1;
  return (
    gy0 * (gx0 * bilinear(src, w, h, tx0, ty0) + gx1 * bilinear(src, w, h, tx1, ty0)) +
    gy1 * (gx0 * bilinear(src, w, h, tx0, ty1) + gx1 * bilinear(src, w, h, tx1, ty1))
  );
};
/** a layer's value at comp px (cx, cy): nothing outside its grid */
const layerAt = (src: Float32Array, g: Grid, cx: number, cy: number, isCubic: boolean): number => {
  const u = ((cx - g.x0) * g.kx) / g.w;
  const v = ((cy - g.y0) * g.ky) / g.h;
  if (u < 0 || v < 0 || u > 1 || v > 1) return 0;
  return isCubic ? smooth(src, g.w, g.h, u, v) : bilinear(src, g.w, g.h, u * g.w, v * g.h);
};

/** the sweep's x at t (the keyframe's ease: a cubic Bézier, solved for x by halving) */
const sweepAt = (t: number, end: number): number => {
  if (t <= 0) return SWEEP.x;
  if (t >= end) return SWEEP_TO;
  const s = t / end;
  const [x1, y1, x2, y2] = SWEEP_EASE;
  const bezier = (p1: number, p2: number, q: number): number =>
    ((1 - 3 * p2 + 3 * p1) * q + (3 * p2 - 6 * p1)) * q * q + 3 * p1 * q;
  let lo = 0;
  let hi = 1;
  let q = s;
  for (let k = 0; k < 32; k++) {
    const x = bezier(x1, x2, q);
    if (Math.abs(x - s) < 1e-6) break;
    if (x < s) lo = q;
    else hi = q;
    q = (lo + hi) / 2;
  }
  return SWEEP.x + (SWEEP_TO - SWEEP.x) * bezier(y1, y2, q);
};

/** the colour line (1024 entries, linear in sRGB between the stops, smoothed), in half floats */
const colourLine = (mode: StripMode): Float32Array => {
  const stops = STOPS[mode].map(([p, c]) => ({
    p,
    c: [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255),
  }));
  const last = stops.length - 1;
  const line = Array.from({ length: 1024 }, (_, k) => {
    const x = k / 1023;
    if (x <= stops[0].p) return stops[0].c;
    if (x >= stops[last].p) return stops[last].c;
    let i = 0;
    for (let t = 0; t < last; t++) if (stops[t].p <= x) i = t;
    const u = clamp((x - stops[i].p) / (stops[i + 1].p - stops[i].p), 0, 1);
    return stops[i].c.map((v, n) => v + (stops[i + 1].c[n] - v) * u);
  });
  const f = 1023 * SMOOTH;
  const reach = Math.ceil(3 * f);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, k) =>
    Math.exp(-0.5 * ((k - reach) / f) ** 2),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  const lut = new Float32Array(3 * 1024);
  for (let i = 0; i < 1024; i++) {
    for (let n = 0; n < 3; n++) {
      let v = 0;
      for (let k = -reach; k <= reach; k++) {
        v += line[clamp(i + k, 0, 1023)][n] * (weights[k + reach] / total);
      }
      lut[3 * i + n] = toHalf(clamp(v, 0, 1));
    }
  }
  return lut;
};

/**
 * the engine's dither noise (a 0..1 hash of a pixel and a seed), in two halves: each axis's start (`k`: 7919 for x, 104729 for
 * y), the same for a whole column or row, then a pixel's two starts mixed
 */
/* eslint-disable no-bitwise -- (as toHalf) */
const noiseStart = (p: number, seed: number, k: number): number =>
  (Math.imul((p + Math.imul(seed, k)) >>> 0, 1664525) + 1013904223) >>> 0;
const noiseMix = (x0: number, y0: number): number => {
  let x = x0;
  let y = y0;
  for (let k = 0; k < 2; k++) {
    x = (x + Math.imul(y, 1664525)) >>> 0;
    y = (y + Math.imul(x, 1664525)) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    y = (y ^ (y >>> 16)) >>> 0;
  }
  return ((x ^ y) & 0xffffff) / 16777216;
};
/* eslint-enable no-bitwise */

type StripFrames = {
  /** the canvas's size (device px) */
  width: number;
  height: number;
  /** when the strip stops moving (s): it holds from then on */
  end: number;
  /** the frame at t (s), its dither seeded `seed` (0 once it holds), premultiplied RGBA into `out` (top row first) */
  draw: (t: number, seed: number, out: Uint8ClampedArray) => void;
};

/**
 * The strip's frames for a `cssW` x `cssH` box drawn at `dpr`, cut from the card at `region` (comp px: x, y, w, h; stripRegion):
 * what the engine drew in the same box with `fit: 'cover'` and that region.
 */
const stripFrames = (
  mode: StripMode,
  region: readonly number[],
  cssW: number,
  cssH: number,
  dpr: number,
): StripFrames => {
  const width = Math.max(1, Math.round(cssW * dpr));
  const height = Math.max(1, Math.round(cssH * dpr));
  // the view (CSS px a comp px, the card's spot), and on the canvas (one scale for both axes, as the engine's)
  const z = Math.max(cssW / region[2], cssH / region[3]);
  const ox = cssW / 2 - (region[0] + region[2] / 2) * z;
  const oy = cssH / 2 - (region[1] + region[3] / 2) * z;
  const s = width / Math.max(1, cssW);
  const zoom = z * s;
  const n = stepUp(zoom);
  const reach = Math.max(PUSH_H, PUSH_V, Math.hypot(PUSH_H, PUSH_V)) + 8 / Math.max(n, 1e-4) + 32;
  const view = [-ox / z - reach, -oy / z - reach, (cssW - ox) / z + reach, (cssH - oy) / z + reach];
  const pad = Math.max(PUSH_H, PUSH_V);
  const gRect = gridFor(RECT.bh, RECT.bv, n, pad, view);
  const gSweep = gridFor(SWEEP.bh, SWEEP.bv, n, pad, view);
  const gMask = gridFor(MASK_BLUR, MASK_BLUR, n, 0, view);
  // the composite's grid: the finest of its layers', over all of theirs, cropped to the view
  const kx = Math.max(gRect.kx, gSweep.kx);
  const ky = Math.max(gRect.ky, gSweep.ky);
  const full = (g: Grid, pd: number, bx: number, by: number): number[] => {
    const px = pad128(Math.ceil(1.5 * bx + pd + 4));
    const py = pad128(Math.ceil(1.5 * by + pd + 4));
    const fw = Math.max(8, Math.ceil((COMP_W + 2 * px) * g.kx));
    const fh = Math.max(8, Math.ceil((COMP_H + 2 * py) * g.ky));
    return [-px, -py, -px + fw / g.kx, -py + fh / g.ky];
  };
  const boxes = [full(gRect, pad, RECT.bh, RECT.bv), full(gSweep, pad, SWEEP.bh, SWEEP.bv)];
  const ax0 = Math.min(0, ...boxes.map((b) => b[0]));
  const ay0 = Math.min(0, ...boxes.map((b) => b[1]));
  const ax1 = Math.max(COMP_W, ...boxes.map((b) => b[2]));
  const ay1 = Math.max(COMP_H, ...boxes.map((b) => b[3]));
  const [cx0, accW] = cropAxis(
    view[0],
    view[2],
    ax0,
    kx,
    Math.max(8, Math.ceil((ax1 - ax0) * kx)),
    3 / kx + 2,
  );
  const [cy0, accH] = cropAxis(
    view[1],
    view[3],
    ay0,
    ky,
    Math.max(8, Math.ceil((ay1 - ay0) * ky)),
    3 / ky + 2,
  );
  const acc: Grid = {
    kx,
    ky,
    w: accW,
    h: accH,
    x0: ax0 + cx0 / kx,
    y0: ay0 + cy0 / ky,
    sx: 0,
    sy: 0,
  };
  const isRectCubic = gRect.kx < 0.99 * kx || gRect.ky < 0.99 * ky;
  const isSweepCubic = gSweep.kx < 0.99 * kx || gSweep.ky < 0.99 * ky;
  const isAccCubic = n > 1.01 * kx || n > 1.01 * ky;

  /**
   * a layer's raster and its blur (texels `box`: x0, x1, y0, y1), each grid with its own buffers; `reads(box)`: the raster's
   * texels that blur reads
   */
  const layer = (
    g: Grid,
  ): {
    raster: Float32Array;
    blur: (box: number[]) => Float32Array;
    reads: (box: number[]) => number[];
  } => {
    const raster = new Float32Array(g.w * g.h);
    const across = new Float32Array(g.w * g.h);
    const out = new Float32Array(g.w * g.h);
    const runs = new Int32Array(g.w * g.h);
    const tapsX = tapsFor(g.sx);
    const tapsY = tapsFor(g.sy);
    // (the rows the y pass reads past its own: its farthest tap's, and the texel past it; and the columns the x pass reads)
    const rows = Math.ceil(tapsY.at[tapsY.at.length - 1]) + 2;
    const columns = Math.ceil(tapsX.at[tapsX.at.length - 1]) + 1;
    const reads = ([x0, x1, y0, y1]: number[]): number[] => [
      Math.max(0, x0 - columns),
      Math.min(g.w, x1 + columns),
      Math.max(0, y0 - rows),
      Math.min(g.h, y1 + rows),
    ];
    const blur = (box: number[]): Float32Array => {
      const [x0, x1, y0, y1] = box;
      blurPass(
        raster,
        across,
        g,
        tapsX,
        true,
        [x0, x1, Math.max(0, y0 - rows), Math.min(g.h, y1 + rows)],
        runs,
      );
      blurPass(across, out, g, tapsY, false, box, runs);
      return out;
    };
    return { raster, blur, reads };
  };
  const whole = (g: Grid): number[] => [0, g.w, 0, g.h];
  // the rectangle doesn't move: rastered and blurred once
  const rectLayer = layer(gRect);
  rasterConvex(outline(RECT, RECT.x, gRect), gRect, rectLayer.raster);
  const rect = rectLayer.blur(whole(gRect));

  // per pixel, what doesn't move: where the bands send its read of the composite, and its spot on the colour mask
  const per = BAND;
  const half = Math.max(0, 0.5 / Math.max(zoom, 1e-4));
  const across = [Math.cos(BAND_ANGLE), Math.sin(BAND_ANGLE)];
  const ramp = (u: number): number => {
    const k = Math.floor(u / per);
    const f = u - k * per;
    return (k * per) / 2 + (f * f) / (2 * per);
  };
  const count = width * height;
  const readX = new Float32Array(count);
  const readY = new Float32Array(count);
  const maskX = new Float32Array(count);
  const maskY = new Float32Array(count);
  let m0 = Infinity;
  let m1 = -Infinity;
  let n0 = Infinity;
  let n1 = -Infinity;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const k = row * width + col;
      const cx = (col + 0.5 - ox * s) / zoom;
      const cy = (row + 0.5 - oy * s) / zoom;
      const u = (cx - COMP_W / 2) * across[0] + (cy - COMP_H / 2) * across[1];
      const uu = u - Math.floor(u / per) * per;
      const band = (ramp(uu + half) - ramp(uu - half)) / (2 * half) - 0.5;
      // (texel coordinates in the composite's grid, and the mask's: -1 outside it)
      const su = ((cx + band * 2 * PUSH_H - acc.x0) * acc.kx) / acc.w;
      const sv = ((cy + band * 2 * PUSH_V - acc.y0) * acc.ky) / acc.h;
      const isIn = su >= 0 && sv >= 0 && su <= 1 && sv <= 1;
      readX[k] = isIn ? su : -1;
      readY[k] = sv;
      const mx = (cx - gMask.x0) * gMask.kx;
      const my = (cy - gMask.y0) * gMask.ky;
      const isOnMask = mx >= 0 && my >= 0 && mx <= gMask.w && my <= gMask.h;
      maskX[k] = isOnMask ? mx : -1;
      maskY[k] = my;
      if (isOnMask) {
        m0 = Math.min(m0, mx);
        m1 = Math.max(m1, mx);
        n0 = Math.min(n0, my);
        n1 = Math.max(n1, my);
      }
    }
  }
  // each pixel's reads, worked out once: the composite's four linear reads (a B-spline's; one, weighted 1, where it isn't cubic) and
  // the mask's one. Ints: the composite's columns (two reads' two), its rows (times its width), the mask's rows and columns; -1
  // first: nothing read. Fractions: the composite's x and y (two each), the B-spline's pair weights, the mask's x and y
  const taps = new Int32Array(12 * count);
  const fracs = new Float32Array(10 * count);
  for (let k = 0; k < count; k++) {
    const t = 12 * k;
    const f = 10 * k;
    const su = readX[k];
    if (su < 0) taps[t] = -1;
    else if (isAccCubic) {
      // (as smooth(): the cubic's weights each way, paired, and where each pair's linear read falls)
      const stx = su * acc.w - 0.5;
      const sty = readY[k] * acc.h - 0.5;
      const ix = Math.floor(stx);
      const iy = Math.floor(sty);
      const fx = stx - ix;
      const fy = sty - iy;
      const fx2 = fx * fx;
      const fy2 = fy * fy;
      const fx3 = fx2 * fx;
      const fy3 = fy2 * fy;
      const x0 = (1 - 3 * fx + 3 * fx2 - fx3) / 6;
      const x1 = (4 - 6 * fx2 + 3 * fx3) / 6;
      const x2 = (1 + 3 * fx + 3 * fx2 - 3 * fx3) / 6;
      const x3 = fx3 / 6;
      const y0 = (1 - 3 * fy + 3 * fy2 - fy3) / 6;
      const y1 = (4 - 6 * fy2 + 3 * fy3) / 6;
      const y2 = (1 + 3 * fy + 3 * fy2 - 3 * fy3) / 6;
      const y3 = fy3 / 6;
      linearTap(ix - 0.5 + x1 / (x0 + x1), acc.w, 1, taps, t, fracs, f);
      linearTap(ix + 1.5 + x3 / (x2 + x3), acc.w, 1, taps, t + 2, fracs, f + 1);
      linearTap(iy - 0.5 + y1 / (y0 + y1), acc.h, acc.w, taps, t + 4, fracs, f + 2);
      linearTap(iy + 1.5 + y3 / (y2 + y3), acc.h, acc.w, taps, t + 6, fracs, f + 3);
      fracs[f + 4] = x0 + x1;
      fracs[f + 5] = x2 + x3;
      fracs[f + 6] = y0 + y1;
      fracs[f + 7] = y2 + y3;
    } else {
      linearTap(su * acc.w, acc.w, 1, taps, t, fracs, f);
      linearTap(su * acc.w, acc.w, 1, taps, t + 2, fracs, f + 1);
      linearTap(readY[k] * acc.h, acc.h, acc.w, taps, t + 4, fracs, f + 2);
      linearTap(readY[k] * acc.h, acc.h, acc.w, taps, t + 6, fracs, f + 3);
      fracs[f + 4] = 1;
      fracs[f + 5] = 0;
      fracs[f + 6] = 1;
      fracs[f + 7] = 0;
    }
    if (maskX[k] < 0) taps[t + 8] = -1;
    else {
      linearTap(maskX[k], gMask.w, 1, taps, t + 8, fracs, f + 8);
      linearTap(maskY[k], gMask.h, gMask.w, taps, t + 10, fracs, f + 9);
    }
  }
  // the mask's texels the pixels read (their linear reads' neighbours too)
  const maskBox =
    m1 >= m0
      ? [
          Math.max(0, Math.floor(m0 - 0.5)),
          Math.min(gMask.w, Math.floor(m1 - 0.5) + 2),
          Math.max(0, Math.floor(n0 - 0.5)),
          Math.min(gMask.h, Math.floor(n1 - 0.5) + 2),
        ]
      : [0, 0, 0, 0];
  const lut = colourLine(mode);
  const end = SWEEP_END[mode];
  const sweepLayer = layer(gSweep);
  // the sweep's texels the composite reads (a B-spline read's four each way: from the one before its texel to two past)
  const readSpan = (from: number, to: number, size: number): number[] => [
    Math.max(0, Math.floor(from - 0.5) - 1),
    Math.min(size, Math.floor(to - 0.5) + 3),
  ];
  const sweepBox = [
    ...readSpan(
      (acc.x0 + 0.5 / acc.kx - gSweep.x0) * gSweep.kx,
      (acc.x0 + (acc.w - 0.5) / acc.kx - gSweep.x0) * gSweep.kx,
      gSweep.w,
    ),
    ...readSpan(
      (acc.y0 + 0.5 / acc.ky - gSweep.y0) * gSweep.ky,
      (acc.y0 + (acc.h - 0.5) / acc.ky - gSweep.y0) * gSweep.ky,
      gSweep.h,
    ),
  ];
  const maskLayer = layer(gMask);
  const composite = new Float32Array(acc.w * acc.h);
  // the frame the layers were last made for (they move with the sweep only)
  let madeX = NaN;
  let mask = maskLayer.raster;

  const make = (x: number): void => {
    madeX = x;
    // (only the texels the composite reads, and the raster's their blur reads)
    rasterMsaa(outline(SWEEP, x, gSweep), gSweep, sweepLayer.raster, sweepLayer.reads(sweepBox));
    const sweep = sweepLayer.blur(sweepBox);
    for (let j = 0; j < acc.h; j++) {
      for (let i = 0; i < acc.w; i++) {
        const cx = acc.x0 + (i + 0.5) / acc.kx;
        const cy = acc.y0 + (j + 0.5) / acc.ky;
        const o = layerAt(rect, gRect, cx, cy, isRectCubic);
        composite[j * acc.w + i] = toHalf(
          o * clamp(layerAt(sweep, gSweep, cx, cy, isSweepCubic), 0, 1),
        );
      }
    }
    if (maskBox[1] > maskBox[0]) {
      // (rastered over the texels the blur reads)
      rasterMsaa(outline(SWEEP, x, gMask), gMask, maskLayer.raster, maskLayer.reads(maskBox));
      mask = maskLayer.blur(maskBox);
    }
  };

  // (the dither's starts, each column's and each row's, for both its hashes)
  const columnStarts = [new Uint32Array(width), new Uint32Array(width)];
  const rowStarts = [new Uint32Array(height), new Uint32Array(height)];
  const draw = (t: number, seed: number, out: Uint8ClampedArray): void => {
    const x = sweepAt(t, end);
    if (x !== madeX) make(x);
    for (let col = 0; col < width; col++) {
      columnStarts[0][col] = noiseStart(col, seed, 7919);
      columnStarts[1][col] = noiseStart(col + 101, seed + 7, 7919);
    }
    for (let row = 0; row < height; row++) {
      // (counted from the bottom, as the framebuffer's rows)
      const fy = height - 1 - row;
      rowStarts[0][row] = noiseStart(fy, seed, 104729);
      rowStarts[1][row] = noiseStart(fy + 101, seed + 7, 104729);
    }
    const [colA, colB] = columnStarts;
    const [rowA, rowB] = rowStarts;
    for (let row = 0; row < height; row++) {
      for (let col = 0; col < width; col++) {
        const k = row * width + col;
        const t = 12 * k;
        const fk = 10 * k;
        const m = taps[t + 8];
        const oa =
          m < 0
            ? 0
            : clamp(
                quad(
                  mask,
                  taps[t + 10],
                  taps[t + 11],
                  m,
                  taps[t + 9],
                  fracs[fk + 8],
                  fracs[fk + 9],
                ),
                0,
                1,
              );
        if (oa <= 0) {
          out[4 * k] = 0;
          out[4 * k + 1] = 0;
          out[4 * k + 2] = 0;
          out[4 * k + 3] = 0;
        } else {
          let I = 0;
          const iA = taps[t];
          if (iA >= 0) {
            // (smooth()'s sum: four linear reads, each pair weighted)
            const iB = taps[t + 2];
            const rA = taps[t + 4];
            const rB = taps[t + 6];
            const gx0 = fracs[fk + 4];
            const gx1 = fracs[fk + 5];
            I =
              fracs[fk + 6] *
                (gx0 * quad(composite, rA, taps[t + 5], iA, taps[t + 1], fracs[fk], fracs[fk + 2]) +
                  gx1 *
                    quad(
                      composite,
                      rA,
                      taps[t + 5],
                      iB,
                      taps[t + 3],
                      fracs[fk + 1],
                      fracs[fk + 2],
                    )) +
              fracs[fk + 7] *
                (gx0 * quad(composite, rB, taps[t + 7], iA, taps[t + 1], fracs[fk], fracs[fk + 3]) +
                  gx1 *
                    quad(
                      composite,
                      rB,
                      taps[t + 7],
                      iB,
                      taps[t + 3],
                      fracs[fk + 1],
                      fracs[fk + 3],
                    ));
          }
          const ph = clamp(I, 0, 1) * 1023;
          const i0 = Math.floor(ph);
          const i1 = Math.min(1023, i0 + 1);
          const f = ph - i0;
          const d = (noiseMix(colA[col], rowA[row]) + noiseMix(colB[col], rowB[row]) - 1) / 255;
          const a = Math.round(oa * 255);
          for (let c = 0; c < 3; c++) {
            const v = lut[3 * i0 + c] + (lut[3 * i1 + c] - lut[3 * i0 + c]) * f + d;
            out[4 * k + c] = Math.round(clamp(v, 0, 1) * oa * 255);
          }
          out[4 * k + 3] = a;
        }
      }
    }
  };
  return { width, height, end, draw };
};

/**
 * Each size's set-up (stripFrames: most of a hover's start), shared by the strips of that size (the buttons of a table are one
 * size) and kept KEEP_MS past the last of them: the next button's hover starts without making it again
 */
const KEEP_MS = 3000;
const kept = new Map<string, { frames: StripFrames; users: number; timer: number }>();
const takeFrames = (key: string, make: () => StripFrames): StripFrames => {
  const entry = kept.get(key) ?? { frames: make(), users: 0, timer: 0 };
  kept.set(key, entry);
  window.clearTimeout(entry.timer);
  entry.timer = 0;
  entry.users++;
  return entry.frames;
};
const leaveFrames = (key: string): void => {
  const entry = kept.get(key);
  if (!entry) return;
  entry.users = Math.max(0, entry.users - 1);
  if (!entry.users) entry.timer = window.setTimeout(() => kept.delete(key), KEEP_MS);
};

/**
 * The strip on a canvas in `host`, played on the engine's clock: `restart()` draws its first frame at 0 s on the next frame, then
 * each frame moves it on by the time since the last (at most 0.1 s: a hidden tab or a stall doesn't skip ahead), till the sweep
 * has arrived; then its last frame stays. `region` is read again whenever `host` resizes (it's laid out from the strip's width).
 */
class RayStrip {
  private readonly host: HTMLElement;
  private readonly mode: StripMode;
  private readonly region: readonly number[];
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly sized: ResizeObserver;
  private frames: StripFrames | null = null;
  private image: ImageData | null = null;
  private t = 0;
  private isPlaying = false;
  private last = -1;
  private rafId = 0;
  private seed = 0;
  private boxKey = '';
  private keptKey = '';
  // (a frame drawn: before its first play, nothing's shown, so nothing's drawn till it starts)
  private hasDrawn = false;

  public constructor(
    host: HTMLElement,
    mode: StripMode,
    region: readonly number[],
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
  ) {
    this.host = host;
    this.mode = mode;
    this.region = region;
    this.canvas = canvas;
    this.ctx = ctx;
    host.appendChild(canvas);
    // (as the engine's: its box's size read once it's laid out; its frame drawn then if it's shown one)
    this.sized = new ResizeObserver(() => this.fit());
    this.sized.observe(host);
    // (a canvas the browser cleared to save memory, given back: its frame again)
    canvas.addEventListener('contextrestored', this.redraw);
  }

  /** the strip's frame at 0 s, its clock running from the next frame */
  public restart(): void {
    this.t = 0;
    this.isPlaying = true;
    if (!this.rafId) {
      this.last = -1;
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  /** its clock stopped where it is (its frame stays) */
  public pause(): void {
    this.isPlaying = false;
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  public destroy(): void {
    this.pause();
    this.sized.disconnect();
    this.canvas.removeEventListener('contextrestored', this.redraw);
    this.canvas.remove();
    leaveFrames(this.keptKey);
    this.keptKey = '';
    this.frames = null;
    // (its memory back at once, not when it's collected)
    this.canvas.width = 0;
    this.canvas.height = 0;
  }

  private fit(): void {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const key = `${w} ${h} ${dpr} ${this.region.join(' ')}`;
    if (!w || !h || key === this.boxKey) return;
    this.boxKey = key;
    const keptKey = `${this.mode} ${key}`;
    const { mode, region } = this;
    this.frames = takeFrames(keptKey, () => stripFrames(mode, region, w, h, dpr));
    leaveFrames(this.keptKey);
    this.keptKey = keptKey;
    this.canvas.width = this.frames.width;
    this.canvas.height = this.frames.height;
    this.image = this.ctx.createImageData(this.frames.width, this.frames.height);
    // (at once: a resized canvas is cleared, and the next frame would show it blank)
    this.redraw();
  }

  /** its frame again, if it's shown one (or is playing) */
  private redraw = (): void => {
    if (this.hasDrawn || this.isPlaying) this.paint(this.isPlaying ? this.seed : 0);
  };

  private tick = (now: number): void => {
    this.rafId = 0;
    if (!this.isPlaying) return;
    const dt = this.last < 0 ? 0 : Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.t += dt;
    const end = this.frames?.end ?? TIMELINE_END;
    if (this.t >= end) {
      this.t = end;
      this.isPlaying = false;
      this.paint(0);
      return;
    }
    this.seed = (this.seed + 1) % 997;
    this.paint(this.seed);
    this.rafId = requestAnimationFrame(this.tick);
  };

  /** the frame at its time, onto the canvas (the canvas takes straight alpha: each pixel undone from premultiplied) */
  private paint(seed: number): void {
    const { frames, image } = this;
    if (!frames || !image) return;
    const px = image.data;
    frames.draw(this.t, seed, px);
    for (let k = 0; k < px.length; k += 4) {
      const a = px[k + 3];
      if (a && a < 255) {
        px[k] = Math.round((px[k] * 255) / a);
        px[k + 1] = Math.round((px[k + 1] * 255) / a);
        px[k + 2] = Math.round((px[k + 2] * 255) / a);
      }
    }
    this.ctx.putImageData(image, 0, 0);
    this.hasDrawn = true;
  }
}

/** the strip on a canvas in `host`, or null where there's no 2D canvas (Blade's own hover then) */
const makeRayStrip = (
  host: HTMLElement,
  mode: StripMode,
  region: readonly number[],
): RayStrip | null => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  Object.assign(canvas.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: '100%',
    height: '100%',
    display: 'block',
  });
  return new RayStrip(host, mode, region, ctx, canvas);
};

/** the strip's spot of the card for a w x h strip (comp px: x, y, w, h): its bottom, as wide as the button, CARD_AT along */
const stripRegion = (w: number, h: number): number[] => {
  const bw = (2 * w) / CARD_SCALE;
  const bh = (2 * h) / CARD_SCALE;
  const left = COMP_W / 2 + CARD.x - CARD.w / 2;
  const bottom = COMP_H / 2 + CARD.y + CARD.h / 2;
  return [left + (CARD.w - bw) * CARD_AT, bottom - bh, bw, bh];
};

export { makeRayStrip, stripFrames, stripRegion };
export type { RayStrip, StripMode };
