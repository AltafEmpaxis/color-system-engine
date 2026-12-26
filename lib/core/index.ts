/**
 * color-system-engine/core — zero-dependency exact color math.
 * Canonical model: OKLCH. Hex is an encoding; rendered hex is the
 * CSS Color 4 gamut-mapped sRGB value. WCAG 2.2 is the contrast gate.
 */
export type {
  DisplayP3,
  FamilyName,
  Gamut,
  Lab,
  Lch,
  LinearDisplayP3,
  LinearRgb,
  ModeKey,
  Oklab,
  Oklch,
  Rgb,
  StepColor,
  Xyz,
} from './types.js';
export { FAMILIES, MODES } from './types.js';

export {
  LCH_POWERLESS_C,
  OKLCH_POWERLESS_C,
  clamp01,
  displayP3ToLinear,
  displayP3ToOklch,
  displayP3ToRgbRaw,
  formatOklch,
  gammaToLinear,
  gammaToLinearChannel,
  hexToOklab,
  hexToOklch,
  hexToRgb,
  interpolateOklch,
  labToLch,
  labToOklch,
  labToXyz,
  labToXyzD50,
  lchToLab,
  lchToOklch,
  lchToXyz,
  linearDisplayP3ToXyz,
  linearSrgbToOklab,
  linearSrgbToOklch,
  linearSrgbToRgb,
  linearSrgbToXyz,
  linearToDisplayP3,
  linearToGamma,
  linearToGammaChannel,
  normalizeHue,
  oklabToLinearSrgb,
  oklabToOklch,
  oklabToRgbRaw,
  oklabToXyz,
  oklchToDisplayP3,
  oklchToLab,
  oklchToLch,
  oklchToLinearDisplayP3,
  oklchToLinearSrgb,
  oklchToOklab,
  oklchToRgbRaw,
  oklchToXyz,
  parseColor,
  rgbToDisplayP3,
  rgbToHex,
  rgbToLinearSrgb,
  rgbToOklab,
  rgbToOklch,
  xyzD50ToD65,
  xyzD50ToLab,
  xyzD65ToD50,
  xyzToLab,
  xyzToLch,
  xyzToLinearDisplayP3,
  xyzToLinearSrgb,
  xyzToOklab,
  xyzToOklch,
} from './convert.js';

export {
  findCusp,
  formatCssColorWithFallback,
  formatHex,
  gamutMapDisplayP3,
  gamutMapSrgb,
  gamutMappedDisplayP3,
  inDisplayP3,
  inSrgb,
  maxChroma,
  oklchToHex,
  oklchToRgb,
} from './gamut.js';

export {
  bestOnColor,
  compositeOver,
  contrastRatio,
  deltaEOK,
  relativeLuminance,
  toRenderedRgb,
} from './metrics.js';

export { simulateCvd } from './cvd.js';
export type { CvdType } from './cvd.js';

export { hashSeed, mulberry32 } from './random.js';

export { categoricalPalette } from './categorical.js';
export type {
  CategoricalColor,
  CategoricalOptions,
  CategoricalPalette,
} from './categorical.js';
