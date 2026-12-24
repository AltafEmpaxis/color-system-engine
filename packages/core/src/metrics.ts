/**
 * Color difference and WCAG 2.2 contrast (research-notes 1.7, 2).
 * WCAG 2.2 is the core legal gate; ratios are never rounded up
 * (4.499:1 fails a 4.5:1 requirement).
 */
import {
  clamp01,
  gammaToLinearChannel,
  hexToRgb,
  oklchToOklab,
} from './convert.js';
import { oklchToRgb } from './gamut.js';
import type { Oklab, Oklch, Rgb } from './types.js';

function toOklab(c: Oklch | Oklab): Oklab {
  return 'c' in c ? oklchToOklab(c) : c;
}

/** deltaEOK: Euclidean distance in OKLab (CSS Color 4). JND is about 0.02. */
export function deltaEOK(a: Oklch | Oklab, b: Oklch | Oklab): number {
  const la = toOklab(a);
  const lb = toOklab(b);
  return Math.hypot(la.l - lb.l, la.a - lb.a, la.b - lb.b);
}

/**
 * Resolve any accepted color input to rendered gamma sRGB:
 * hex string as-is, Rgb clamped, Oklch CSS Color 4 gamut-mapped.
 */
export function toRenderedRgb(color: Oklch | Rgb | string): Rgb {
  if (typeof color === 'string') return hexToRgb(color);
  if ('l' in color) return oklchToRgb(color);
  return {
    r: clamp01(color.r),
    g: clamp01(color.g),
    b: clamp01(color.b),
    ...(color.alpha === undefined ? {} : { alpha: clamp01(color.alpha) }),
  };
}

/**
 * WCAG 2.2 relative luminance of the rendered sRGB color:
 * linearize each channel, then L = 0.2126R + 0.7152G + 0.0722B.
 * (WCAG text historically writes the linearization threshold as 0.03928;
 * the sRGB value 0.04045 is used here, per research-notes 2.)
 */
export function relativeLuminance(color: Oklch | Rgb | string): number {
  // A translucent color has no luminance of its own: composite it over
  // white (the assumed page) first, never silently treat it as opaque.
  const rendered = toRenderedRgb(color);
  const { r, g, b } = (rendered.alpha ?? 1) < 1
    ? compositeOver(rendered, '#FFFFFF')
    : rendered;
  return (
    0.2126 * gammaToLinearChannel(r) +
    0.7152 * gammaToLinearChannel(g) +
    0.0722 * gammaToLinearChannel(b)
  );
}

/**
 * WCAG 2.2 contrast ratio, 1..21, exact (no rounding).
 * Alpha is composited, never dropped: the first color is the foreground
 * and is composited over the second (background); a translucent
 * background is itself composited over white (the assumed page).
 * For opaque colors the ratio is order-independent, as before.
 */
export function contrastRatio(
  a: Oklch | Rgb | string,
  b: Oklch | Rgb | string,
): number {
  const bgRendered = toRenderedRgb(b);
  const bg = (bgRendered.alpha ?? 1) < 1
    ? compositeOver(bgRendered, '#FFFFFF')
    : bgRendered;
  const fgRendered = toRenderedRgb(a);
  const fg = (fgRendered.alpha ?? 1) < 1
    ? compositeOver(fgRendered, bg)
    : fgRendered;
  const la = relativeLuminance(fg);
  const lb = relativeLuminance(bg);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Black or white, whichever measures the higher WCAG ratio on this background. */
export function bestOnColor(background: Oklch | Rgb | string): '#000000' | '#FFFFFF' {
  return contrastRatio('#000000', background) >= contrastRatio('#FFFFFF', background)
    ? '#000000'
    : '#FFFFFF';
}

/**
 * Source-over alpha compositing in gamma sRGB (the rendered space),
 * returned as gamma sRGB. A translucent background yields a translucent
 * result with the composited alpha.
 */
export function compositeOver(
  foreground: Oklch | Rgb | string,
  background: Oklch | Rgb | string,
): Rgb {
  const fg = toRenderedRgb(foreground);
  const bg = toRenderedRgb(background);
  const fa = fg.alpha ?? 1;
  const ba = bg.alpha ?? 1;
  const outA = fa + ba * (1 - fa);
  if (outA === 0) return { r: 0, g: 0, b: 0, alpha: 0 };
  const mix = (f: number, b: number): number =>
    (f * fa + b * ba * (1 - fa)) / outA;
  const out: Rgb = { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b) };
  if (outA < 1) out.alpha = outA;
  return out;
}
