/**
 * Gamut checks and CSS Color 4 gamut mapping (research-notes 1.8).
 *
 * Mapping holds OKLCH lightness/hue and binary-searches chroma down, but
 * accepts a clipped color when it is within one just-noticeable difference
 * (deltaEOK < 0.02) of the current color. The result is therefore NOT pure
 * chroma reduction: L/H can shift slightly, which avoids excessive chroma
 * loss. That is the spec algorithm, stated plainly.
 */
import {
  clamp01,
  displayP3ToOklch,
  formatOklch,
  normalizeHue,
  oklchLinearChannelCubics,
  oklchToDisplayP3,
  oklchToOklab,
  oklchToRgbRaw,
  rgbToHex,
  rgbToOklch,
} from './convert.js';
import type { LinearChannelCubic } from './convert.js';
import type { DisplayP3, Gamut, Oklch, Rgb } from './types.js';

const JND = 0.02;
const EPSILON = 0.0001;
// Tolerance so exact primaries/white survive matrix round-trips
// (measured round-trip error ~4e-7 in gamma channels; 1e-6 is far
// below one 8-bit step, so badges stay truthful).
const GAMUT_EPS = 1e-6;

function channelsInGamut(r: number, g: number, b: number): boolean {
  return (
    r >= -GAMUT_EPS && r <= 1 + GAMUT_EPS &&
    g >= -GAMUT_EPS && g <= 1 + GAMUT_EPS &&
    b >= -GAMUT_EPS && b <= 1 + GAMUT_EPS
  );
}

function isOklch(c: Oklch | Rgb | DisplayP3): c is Oklch {
  return 'l' in c;
}

/** True when the color fits sRGB. Accepts OKLCH or gamma sRGB channels. */
export function inSrgb(color: Oklch | Rgb): boolean {
  const rgb = isOklch(color) ? oklchToRgbRaw(color) : color;
  return channelsInGamut(rgb.r, rgb.g, rgb.b);
}

/** True when the color fits Display-P3. Accepts OKLCH or Display-P3 channels. */
export function inDisplayP3(color: Oklch | DisplayP3): boolean {
  const p3 = isOklch(color) ? oklchToDisplayP3(color) : color;
  return channelsInGamut(p3.r, p3.g, p3.b);
}

function deltaEOk(a: Oklch, b: Oklch): number {
  const la = oklchToOklab(a);
  const lb = oklchToOklab(b);
  return Math.hypot(la.l - lb.l, la.a - lb.a, la.b - lb.b);
}

interface Destination<T extends { r: number; g: number; b: number; alpha?: number }> {
  convert: (c: Oklch) => T;
  toOklch: (c: T) => Oklch;
}

function gamutMap<T extends { r: number; g: number; b: number; alpha?: number }>(
  origin: Oklch,
  dest: Destination<T>,
): T {
  if (![origin.l, origin.c, origin.h ?? 0, origin.alpha ?? 1].every(Number.isFinite)) {
    throw new Error(`Cannot gamut-map non-finite OKLCH color ${JSON.stringify(origin)}`);
  }
  const alpha = origin.alpha === undefined ? undefined : clamp01(origin.alpha);
  const keep = <U extends { alpha?: number }>(obj: U): U =>
    alpha === undefined ? obj : { ...obj, alpha };

  // L at/above white or at/below black collapses to white/black (notes 1.8).
  if (origin.l >= 1) return keep({ r: 1, g: 1, b: 1 } as T);
  if (origin.l <= 0) return keep({ r: 0, g: 0, b: 0 } as T);

  const start: Oklch = {
    l: origin.l,
    c: Math.max(0, origin.c),
    h: normalizeHue(origin.h ?? 0),
    ...(alpha === undefined ? {} : { alpha }),
  };
  const raw = dest.convert(start);
  if (channelsInGamut(raw.r, raw.g, raw.b)) {
    return keep({ r: clamp01(raw.r), g: clamp01(raw.g), b: clamp01(raw.b) } as T);
  }

  const clip = (c: Oklch): T => {
    const d = dest.convert(c);
    return keep({ r: clamp01(d.r), g: clamp01(d.g), b: clamp01(d.b) } as T);
  };

  let current: Oklch = { ...start };
  let clipped = clip(current);
  let e = deltaEOk(dest.toOklch(clipped), current);
  if (e < JND) return clipped;

  let min = 0;
  let max = start.c;
  let minInGamut = true;
  while (max - min > EPSILON) {
    const chroma = (min + max) / 2;
    current = { ...start, c: chroma };
    if (minInGamut && channelsInGamut(...channelsOf(dest.convert(current)))) {
      min = chroma;
      continue;
    }
    clipped = clip(current);
    e = deltaEOk(dest.toOklch(clipped), current);
    if (e < JND) {
      if (JND - e < EPSILON) return clipped;
      minInGamut = false;
      min = chroma;
    } else {
      max = chroma;
    }
  }
  return clipped;
}

function channelsOf(c: { r: number; g: number; b: number }): [number, number, number] {
  return [c.r, c.g, c.b];
}

const SRGB_DEST: Destination<Rgb> = { convert: oklchToRgbRaw, toOklch: rgbToOklch };
const P3_DEST: Destination<DisplayP3> = {
  convert: oklchToDisplayP3,
  toOklch: displayP3ToOklch,
};

/** CSS Color 4 gamut-mapped sRGB value (gamma channels, clamped 0..1). */
export function oklchToRgb(color: Oklch): Rgb {
  return gamutMap(color, SRGB_DEST);
}

/** CSS Color 4 gamut-mapped Display-P3 value (gamma channels, clamped 0..1). */
export function gamutMappedDisplayP3(color: Oklch): DisplayP3 {
  return gamutMap(color, P3_DEST);
}

/**
 * Gamut-map to sRGB, returned in the canonical OKLCH model
 * (the OKLCH of the mapped/clipped sRGB color).
 */
export function gamutMapSrgb(color: Oklch): Oklch {
  const mapped = oklchToRgb(color);
  const out = rgbToOklch(mapped);
  return mapped.alpha === undefined ? out : { ...out, alpha: mapped.alpha };
}

/** Gamut-map to Display-P3, returned in the canonical OKLCH model. */
export function gamutMapDisplayP3(color: Oklch): Oklch {
  const mapped = gamutMappedDisplayP3(color);
  const out = displayP3ToOklch(mapped);
  return mapped.alpha === undefined ? out : { ...out, alpha: mapped.alpha };
}

/** Rendered hex: CSS Color 4 gamut-mapped sRGB, uppercase. Alpha < 1 adds a byte. */
export function oklchToHex(color: Oklch): string {
  return rgbToHex(oklchToRgb(color));
}

/** Format an OKLCH (gamut-mapped) or gamma sRGB color as hex. */
export function formatHex(color: Oklch | Rgb): string {
  return isOklch(color) ? oklchToHex(color) : rgbToHex(color);
}

/**
 * Maximum in-gamut chroma at a given lightness/hue: the OUTERMOST chroma
 * on the ray that is still in gamut (pure chroma limit, no JND clip
 * acceptance). This is what makes ramps hue-aware: yellow's cusp is
 * light, blue's is dark.
 *
 * Why not binary search: the chroma ray is NOT monotonic. Near blue it
 * leaves sRGB and re-enters (pure blue, c 0.313214, is in gamut at
 * l 0.452014 / h 264.052, but c 0.28 on the same ray is out), so binary
 * search stops at the first exit and under-reports by ~15% (0.265592).
 *
 * Exact method instead: at fixed l/h each linear-light channel is a cubic
 * polynomial in chroma (OKLab a/b are linear in c, the LMS step cubes
 * them, every later step is a matrix). So the gamut boundary on the ray
 * is exactly the set of roots of channel(c) = 0 and channel(c) = 1.
 * We expand the three cubics analytically from the conversion matrices
 * (convert.ts oklchLinearChannelCubics), find every boundary crossing
 * (derivative roots split each
 * cubic into monotonic segments, bisection finds the crossing on each),
 * then take the right end of the last in-gamut interval between
 * crossings. No monotonicity assumption, no scan resolution to tune.
 */
const MAX_CHROMA_SEARCH = 0.5; // above every real sRGB/P3 chroma
// Linear-light equivalents of the gamma GAMUT_EPS band used by inSrgb /
// inDisplayP3, so maxChroma agrees with those checks at the boundary:
// near 0 gamma = 12.92 * linear; near 1 d(gamma)/d(linear) = 1.055/2.4.
const LINEAR_EPS_LO = -GAMUT_EPS / 12.92;
const LINEAR_EPS_HI = 1 + GAMUT_EPS / (1.055 / 2.4);

type Cubic = LinearChannelCubic;

function cubicAt(poly: Cubic, c: number): number {
  return ((poly[0] * c + poly[1]) * c + poly[2]) * c + poly[3];
}

/** Every c in (0, MAX_CHROMA_SEARCH) where this channel crosses `bound`. */
function boundaryCrossings(poly: Cubic, bound: number, out: number[]): void {
  // Derivative roots split the cubic into monotonic segments; a crossing
  // on a segment is then a plain sign change, found by bisection.
  const [a, b, d] = poly;
  const cuts = [0, MAX_CHROMA_SEARCH];
  const qa = 3 * a;
  const qb = 2 * b;
  if (Math.abs(qa) < 1e-15) {
    if (Math.abs(qb) > 1e-15) cuts.push(-d / qb);
  } else {
    const disc = qb * qb - 4 * qa * d;
    if (disc > 0) {
      const root = Math.sqrt(disc);
      cuts.push((-qb - root) / (2 * qa), (-qb + root) / (2 * qa));
    }
  }
  const points = [...new Set(cuts.filter((c) => c >= 0 && c <= MAX_CHROMA_SEARCH))]
    .sort((x, y) => x - y);
  for (let i = 0; i + 1 < points.length; i++) {
    let lo = points[i]!;
    let hi = points[i + 1]!;
    let gLo = cubicAt(poly, lo) - bound;
    const gHi = cubicAt(poly, hi) - bound;
    if (gLo === 0 && lo > 0) out.push(lo);
    if (gLo * gHi >= 0) continue; // no sign change on this segment
    for (let iter = 0; iter < 60; iter++) {
      const mid = (lo + hi) / 2;
      const gMid = cubicAt(poly, mid) - bound;
      if (gLo * gMid <= 0) hi = mid;
      else { lo = mid; gLo = gMid; }
    }
    out.push((lo + hi) / 2);
  }
}

export function maxChroma(l: number, h: number, gamut: Gamut = 'srgb'): number {
  if (!Number.isFinite(l) || !Number.isFinite(h)) {
    throw new Error(`maxChroma needs finite lightness/hue, got l=${l} h=${h}`);
  }
  if (gamut !== 'srgb' && gamut !== 'display-p3') {
    throw new Error(`Unknown gamut ${JSON.stringify(gamut)}; expected "srgb" or "display-p3"`);
  }
  if (l <= 0 || l >= 1) return 0;
  const hue = normalizeHue(h);
  const crossings: number[] = [];
  for (const poly of oklchLinearChannelCubics(l, hue, gamut)) {
    boundaryCrossings(poly, LINEAR_EPS_LO, crossings);
    boundaryCrossings(poly, LINEAR_EPS_HI, crossings);
  }
  const points = [0, ...crossings.sort((x, y) => x - y), MAX_CHROMA_SEARCH];
  const inside = (c: number): boolean =>
    gamut === 'display-p3' ? inDisplayP3({ l, c, h: hue }) : inSrgb({ l, c, h: hue });
  // In/out status is constant between crossings; the maximum is the
  // right end of the LAST in-gamut interval (the blue re-entry island
  // is exactly such a later interval).
  let bestLo = 0;
  let bestHi = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const lo = points[i]!;
    const hi = points[i + 1]!;
    if (hi - lo < 1e-12) continue;
    if (inside((lo + hi) / 2)) { bestLo = lo; bestHi = hi; }
  }
  // Return a hair inside the boundary: the exact crossing sits on the
  // GAMUT_EPS edge, where floating error alone can flip inSrgb to false.
  return bestHi === 0 ? 0 : bestHi - Math.min(1e-12, (bestHi - bestLo) / 4);
}

const cuspCache = new Map<string, Oklch>();

/**
 * Gamut cusp at a hue: the (l, c) of maximum chroma in the given gamut
 * (sRGB by default; pass 'display-p3' for the P3 cusp — P3 ramps must
 * not be shaped by the sRGB cusp). Coarse lightness scan, 0.001 refine,
 * then golden-section polish. Cached by exact
 * hue+gamut (no rounding: a neighbouring hue's cusp is not this hue's).
 */
export function findCusp(hue: number, gamut: Gamut = 'srgb'): Oklch {
  if (!Number.isFinite(hue)) {
    throw new Error(`findCusp needs a finite hue, got ${hue}`);
  }
  if (gamut !== 'srgb' && gamut !== 'display-p3') {
    throw new Error(`Unknown gamut ${JSON.stringify(gamut)}; expected "srgb" or "display-p3"`);
  }
  const h = normalizeHue(hue);
  const key = `${h}|${gamut}`;
  const hit = cuspCache.get(key);
  if (hit) return { ...hit };
  let bestL = 0.5;
  let bestC = -1;
  for (let l = 0.02; l <= 0.981; l += 0.01) {
    const c = maxChroma(l, h, gamut);
    if (c > bestC) { bestC = c; bestL = l; }
  }
  // Refine at 0.001 first: near a gamut corner (blue) maxChroma(l) has
  // narrow ridges and jumps, so a bare golden-section search on the
  // coarse bracket can step over the peak. Then golden-section polish
  // the refined bracket (works at the cusp kink, where two boundary
  // curves cross).
  for (let l = bestL - 0.01; l <= bestL + 0.0101; l += 0.001) {
    if (l <= 0 || l >= 1) continue;
    const c = maxChroma(l, h, gamut);
    if (c > bestC) { bestC = c; bestL = l; }
  }
  let lo = Math.max(0.001, bestL - 0.001);
  let hi = Math.min(0.999, bestL + 0.001);
  const invPhi = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - invPhi * (hi - lo);
  let x2 = lo + invPhi * (hi - lo);
  let f1 = maxChroma(x1, h, gamut);
  let f2 = maxChroma(x2, h, gamut);
  for (let i = 0; i < 50; i++) {
    if (f1 < f2) {
      lo = x1; x1 = x2; f1 = f2;
      x2 = lo + invPhi * (hi - lo); f2 = maxChroma(x2, h, gamut);
    } else {
      hi = x2; x2 = x1; f2 = f1;
      x1 = hi - invPhi * (hi - lo); f1 = maxChroma(x1, h, gamut);
    }
  }
  const refinedL = (lo + hi) / 2;
  const refinedC = maxChroma(refinedL, h, gamut);
  const cusp: Oklch = refinedC >= bestC
    ? { l: refinedL, c: refinedC, h }
    : { l: bestL, c: bestC, h };
  if (cuspCache.size > 4096) cuspCache.clear();
  cuspCache.set(key, cusp);
  return { ...cusp };
}

/**
 * CSS value pair for one custom property, fallback FIRST (report 14.2):
 * [gamut-mapped sRGB hex, oklch()]. Emit both declarations in this order
 * so older browsers use the hex and modern ones override with OKLCH;
 * hex alone would silently lose wide-gamut color, oklch alone would be
 * invalid (unset) in a browser without OKLCH support.
 */
export function formatCssColorWithFallback(
  color: Oklch,
  digits = 4,
): readonly [string, string] {
  return [oklchToHex(color), formatOklch(color, digits)] as const;
}
