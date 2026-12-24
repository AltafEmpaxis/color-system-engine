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
  normalizeHue,
  oklchToDisplayP3,
  oklchToOklab,
  oklchToRgbRaw,
  rgbToHex,
  rgbToOklch,
} from './convert.js';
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
  if (![origin.l, origin.c, origin.h, origin.alpha ?? 1].every(Number.isFinite)) {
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
    h: normalizeHue(origin.h),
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
 * Maximum in-gamut chroma at a given lightness/hue, by binary search on the
 * true gamut boundary (pure chroma limit, no JND clip acceptance).
 * This is what makes ramps hue-aware: yellow's cusp is light, blue's is dark.
 */
export function maxChroma(l: number, h: number, gamut: Gamut = 'srgb'): number {
  if (!Number.isFinite(l) || !Number.isFinite(h)) {
    throw new Error(`maxChroma needs finite lightness/hue, got l=${l} h=${h}`);
  }
  if (gamut !== 'srgb' && gamut !== 'display-p3') {
    throw new Error(`Unknown gamut ${JSON.stringify(gamut)}; expected "srgb" or "display-p3"`);
  }
  if (l <= 0 || l >= 1) return 0;
  const inside = (c: number): boolean =>
    gamut === 'display-p3' ? inDisplayP3({ l, c, h }) : inSrgb({ l, c, h });
  let min = 0;
  let max = 0.5; // above every real sRGB/P3 chroma; search narrows from here
  for (let i = 0; i < 40; i++) {
    const mid = (min + max) / 2;
    if (inside(mid)) min = mid;
    else max = mid;
  }
  return min;
}
