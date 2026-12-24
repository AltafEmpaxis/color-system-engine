/**
 * Canonical color types. OKLCH is the only authoring model (architecture.md);
 * every other type is an encoding or an interchange space.
 * All channels are plain numbers; alpha, when present, is 0..1 (default 1).
 *
 * Hue is `number | null`: null is the CSS powerless/missing hue of an
 * achromatic color (serialized as `none`), never 0. 0 is a real hue (red);
 * storing it for grey makes interpolation pull toward red. Producers in
 * core emit null when chroma is below the powerless threshold; consumers
 * that need an angle must say what fallback they mean (`h ?? fallback`),
 * and interpolation inherits the other color's hue (interpolateOklch).
 */

/** OKLCH: l 0..1, c >= 0, h degrees 0..360, or null when powerless. */
export interface Oklch {
  l: number;
  c: number;
  h: number | null;
  alpha?: number;
}

/** OKLab: l 0..1, a/b roughly -0.4..0.4. */
export interface Oklab {
  l: number;
  a: number;
  b: number;
  alpha?: number;
}

/** Gamma-encoded sRGB channels, nominally 0..1 (may exceed when unclamped). */
export interface Rgb {
  r: number;
  g: number;
  b: number;
  alpha?: number;
}

/** Linear-light sRGB channels, nominally 0..1 (may exceed when out of gamut). */
export interface LinearRgb {
  r: number;
  g: number;
  b: number;
  alpha?: number;
}

/** CIE XYZ, D65 white, Y of white = 1. */
export interface Xyz {
  x: number;
  y: number;
  z: number;
  alpha?: number;
}

/** CIE Lab, D50 white (CSS Color 4). l 0..100. */
export interface Lab {
  l: number;
  a: number;
  b: number;
  alpha?: number;
}

/** CIE LCH, D50 white (CSS Color 4). l 0..100, h degrees 0..360 or null (powerless). */
export interface Lch {
  l: number;
  c: number;
  h: number | null;
  alpha?: number;
}

/** Gamma-encoded Display-P3 channels (sRGB transfer curve), nominally 0..1. */
export interface DisplayP3 {
  r: number;
  g: number;
  b: number;
  alpha?: number;
}

/** Linear-light Display-P3 channels, nominally 0..1. */
export interface LinearDisplayP3 {
  r: number;
  g: number;
  b: number;
  alpha?: number;
}

export type Gamut = 'srgb' | 'display-p3';
