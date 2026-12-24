/**
 * Canonical color types. OKLCH is the only authoring model (architecture.md);
 * every other type is an encoding or an interchange space.
 * All channels are plain numbers; alpha, when present, is 0..1 (default 1).
 */

/** OKLCH: l 0..1, c >= 0, h degrees 0..360 (0 when achromatic). */
export interface Oklch {
  l: number;
  c: number;
  h: number;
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

/** CIE LCH, D50 white (CSS Color 4). l 0..100, h degrees 0..360. */
export interface Lch {
  l: number;
  c: number;
  h: number;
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
