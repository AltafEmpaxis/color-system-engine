/**
 * Exact color conversions. Every constant is copied from docs/research-notes.md
 * (CSS Color 4 Candidate Recommendation sample code / Ottosson matrices,
 * recalculated XYZ matrices, Bradford D65<->D50). No invented constants.
 */
import type {
  DisplayP3,
  Gamut,
  Lab,
  Lch,
  LinearDisplayP3,
  LinearRgb,
  Oklab,
  Oklch,
  Rgb,
  Xyz,
} from './types.js';

type Mat3 = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];

function apply(m: Mat3, x: number, y: number, z: number): [number, number, number] {
  return [
    m[0][0] * x + m[0][1] * y + m[0][2] * z,
    m[1][0] * x + m[1][1] * y + m[1][2] * z,
    m[2][0] * x + m[2][1] * y + m[2][2] * z,
  ];
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Normalize a hue angle to [0, 360). */
export function normalizeHue(h: number): number {
  const r = h % 360;
  return r < 0 ? r + 360 : r;
}

function alphaOf(c: { alpha?: number }): number | undefined {
  return c.alpha === undefined ? undefined : clamp01(c.alpha);
}

function withAlpha<T extends object>(obj: T, alpha: number | undefined): T {
  return alpha === undefined ? obj : { ...obj, alpha };
}

/* ------------------------------------------------------------------ */
/* sRGB transfer function (research-notes 1.1), sign-preserving so     */
/* out-of-gamut negative channels survive instead of clamping early.   */
/* ------------------------------------------------------------------ */

/** Gamma-encoded channel -> linear-light channel. Sign-preserving. */
export function gammaToLinearChannel(c: number): number {
  const abs = Math.abs(c);
  return abs <= 0.04045
    ? c / 12.92
    : Math.sign(c) * Math.pow((abs + 0.055) / 1.055, 2.4);
}

/** Linear-light channel -> gamma-encoded channel. Sign-preserving. */
export function linearToGammaChannel(c: number): number {
  const abs = Math.abs(c);
  return abs <= 0.0031308
    ? 12.92 * c
    : Math.sign(c) * (1.055 * Math.pow(abs, 1 / 2.4) - 0.055);
}

/** Channel-wise gamma decode/encode; number in -> number out, color in -> color out. */
export function gammaToLinear(c: number): number;
export function gammaToLinear(c: Rgb): LinearRgb;
export function gammaToLinear(c: number | Rgb): number | LinearRgb {
  if (typeof c === 'number') return gammaToLinearChannel(c);
  return withAlpha(
    { r: gammaToLinearChannel(c.r), g: gammaToLinearChannel(c.g), b: gammaToLinearChannel(c.b) },
    alphaOf(c),
  );
}

export function linearToGamma(c: number): number;
export function linearToGamma(c: LinearRgb): Rgb;
export function linearToGamma(c: number | LinearRgb): number | Rgb {
  if (typeof c === 'number') return linearToGammaChannel(c);
  return withAlpha(
    { r: linearToGammaChannel(c.r), g: linearToGammaChannel(c.g), b: linearToGammaChannel(c.b) },
    alphaOf(c),
  );
}

export function rgbToLinearSrgb(c: Rgb): LinearRgb {
  return gammaToLinear(c);
}

export function linearSrgbToRgb(c: LinearRgb): Rgb {
  return linearToGamma(c);
}

/* ------------------------------------------------------------------ */
/* OKLab / OKLCH <-> linear sRGB (research-notes 1.2, Ottosson).       */
/* ------------------------------------------------------------------ */

const M1: Mat3 = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
];
const M2: Mat3 = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];
const M2_INV: Mat3 = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];
const M1_INV: Mat3 = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

export function linearSrgbToOklab(c: LinearRgb): Oklab {
  const [l, m, s] = apply(M1, c.r, c.g, c.b);
  const [labL, labA, labB] = apply(M2, Math.cbrt(l), Math.cbrt(m), Math.cbrt(s));
  return withAlpha({ l: labL, a: labA, b: labB }, alphaOf(c));
}

export function oklabToLinearSrgb(c: Oklab): LinearRgb {
  const [l, m, s] = apply(M2_INV, c.l, c.a, c.b);
  const [r, g, b] = apply(M1_INV, l * l * l, m * m * m, s * s * s);
  return withAlpha({ r, g, b }, alphaOf(c));
}

/**
 * Powerless-hue thresholds: below these chromas the hue angle is matrix
 * noise, not data (measured: deutan-simulated white has c 1.7e-7 and a
 * nonsense 336deg hue; exact greys land at c ~2-4e-8). CSS Color 4 treats
 * such hues as powerless/missing. The threshold is deliberately far below
 * any visible tint (neutral ramps use c 0.005-0.025 and keep their hue);
 * nulling at c < 0.02 would erase real tint direction and break round-trips
 * by up to a full JND. LCH chroma is on a ~375x larger scale than OKLCH.
 */
export const OKLCH_POWERLESS_C = 4e-6;
export const LCH_POWERLESS_C = 0.0015;

export function oklabToOklch(c: Oklab): Oklch {
  const chroma = Math.hypot(c.a, c.b);
  const h = chroma < OKLCH_POWERLESS_C
    ? null
    : normalizeHue((Math.atan2(c.b, c.a) * 180) / Math.PI);
  return withAlpha({ l: c.l, c: chroma, h }, alphaOf(c));
}

export function oklchToOklab(c: Oklch): Oklab {
  const chroma = Math.max(0, c.c);
  // Missing hue converts as 0deg (CSS missing-component rule). Core only
  // produces null hue at ~zero chroma, where the angle cannot matter;
  // interpolation is the one place null must NOT become 0 (interpolateOklch).
  const rad = (normalizeHue(c.h ?? 0) * Math.PI) / 180;
  return withAlpha(
    { l: c.l, a: chroma * Math.cos(rad), b: chroma * Math.sin(rad) },
    alphaOf(c),
  );
}

export function oklchToLinearSrgb(c: Oklch): LinearRgb {
  return oklabToLinearSrgb(oklchToOklab(c));
}

export function linearSrgbToOklch(c: LinearRgb): Oklch {
  return oklabToOklch(linearSrgbToOklab(c));
}

/** Gamma sRGB -> OKLCH (no gamut mapping; input is already sRGB). */
export function rgbToOklch(c: Rgb): Oklch {
  return linearSrgbToOklch(rgbToLinearSrgb(c));
}

export function rgbToOklab(c: Rgb): Oklab {
  return linearSrgbToOklab(rgbToLinearSrgb(c));
}

/**
 * OKLCH -> gamma sRGB WITHOUT gamut mapping or clamping.
 * Channels may fall outside 0..1 for out-of-gamut colors.
 * For the rendered value use oklchToRgb / oklchToHex (gamut.ts).
 */
export function oklchToRgbRaw(c: Oklch): Rgb {
  return linearSrgbToRgb(oklchToLinearSrgb(c));
}

export function oklabToRgbRaw(c: Oklab): Rgb {
  return linearSrgbToRgb(oklabToLinearSrgb(c));
}

/* ------------------------------------------------------------------ */
/* Hex <-> gamma sRGB. Hex output is uppercase (#RRGGBB / #RRGGBBAA).  */
/* ------------------------------------------------------------------ */

const HEX_RE = /^#([0-9a-fA-F]{3,8})$/;

export function hexToRgb(hex: string): Rgb {
  const m = HEX_RE.exec(hex.trim());
  const digits = m?.[1];
  if (digits === undefined || ![3, 4, 6, 8].includes(digits.length)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const short = digits.length <= 4;
  const chan = (i: number): number =>
    short
      ? parseInt(digits[i]! + digits[i]!, 16) / 255
      : parseInt(digits.slice(i * 2, i * 2 + 2), 16) / 255;
  const rgb: Rgb = { r: chan(0), g: chan(1), b: chan(2) };
  if (digits.length === 4 || digits.length === 8) rgb.alpha = chan(3);
  return rgb;
}

function byte(v: number): string {
  if (!Number.isFinite(v)) throw new Error(`Cannot format non-finite channel ${v} as hex`);
  return Math.round(clamp01(v) * 255)
    .toString(16)
    .toUpperCase()
    .padStart(2, '0');
}

/** Gamma sRGB -> hex. Channels are clamped; alpha < 1 appends an alpha byte. */
export function rgbToHex(c: Rgb): string {
  const base = `#${byte(c.r)}${byte(c.g)}${byte(c.b)}`;
  return c.alpha !== undefined && c.alpha < 1 ? base + byte(c.alpha) : base;
}

export function hexToOklch(hex: string): Oklch {
  return rgbToOklch(hexToRgb(hex));
}

export function hexToOklab(hex: string): Oklab {
  return rgbToOklab(hexToRgb(hex));
}

/* ------------------------------------------------------------------ */
/* CIE XYZ D65 <-> linear sRGB / linear Display-P3 (notes 1.3, 1.4).   */
/* ------------------------------------------------------------------ */

const LIN_SRGB_TO_XYZ: Mat3 = [
  [0.41239079926595934, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151027, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559182, 0.11919477979462598, 0.9505321522496607],
];
const XYZ_TO_LIN_SRGB: Mat3 = [
  [3.2409699419045213, -1.5373831775700935, -0.4986107602930033],
  [-0.9692436362808798, 1.8759675015077206, 0.04155505740717561],
  [0.0556300796969936, -0.20397695888897657, 1.0569715142428786],
];
const LIN_P3_TO_XYZ: Mat3 = [
  [0.48657094864821626, 0.26566769316909294, 0.1982172852343625],
  [0.22897456406974884, 0.6917385218365062, 0.079286914093745],
  [0, 0.04511338185890257, 1.0439443689009757],
];
const XYZ_TO_LIN_P3: Mat3 = [
  [2.4934969119414245, -0.9313836179191236, -0.40271078445071684],
  [-0.8294889695615749, 1.7626640603183468, 0.02362468584194359],
  [0.03584583024378433, -0.0761723892680417, 0.9568845240076873],
];

export function linearSrgbToXyz(c: LinearRgb): Xyz {
  const [x, y, z] = apply(LIN_SRGB_TO_XYZ, c.r, c.g, c.b);
  return withAlpha({ x, y, z }, alphaOf(c));
}

export function xyzToLinearSrgb(c: Xyz): LinearRgb {
  const [r, g, b] = apply(XYZ_TO_LIN_SRGB, c.x, c.y, c.z);
  return withAlpha({ r, g, b }, alphaOf(c));
}

export function linearDisplayP3ToXyz(c: LinearDisplayP3): Xyz {
  const [x, y, z] = apply(LIN_P3_TO_XYZ, c.r, c.g, c.b);
  return withAlpha({ x, y, z }, alphaOf(c));
}

export function xyzToLinearDisplayP3(c: Xyz): LinearDisplayP3 {
  const [r, g, b] = apply(XYZ_TO_LIN_P3, c.x, c.y, c.z);
  return withAlpha({ r, g, b }, alphaOf(c));
}

export function oklchToXyz(c: Oklch): Xyz {
  return linearSrgbToXyz(oklchToLinearSrgb(c));
}

export function xyzToOklch(c: Xyz): Oklch {
  return linearSrgbToOklch(xyzToLinearSrgb(c));
}

export function oklabToXyz(c: Oklab): Xyz {
  return linearSrgbToXyz(oklabToLinearSrgb(c));
}

export function xyzToOklab(c: Xyz): Oklab {
  return linearSrgbToOklab(xyzToLinearSrgb(c));
}

/* ------------------------------------------------------------------ */
/* Bradford adaptation D65 <-> D50 + CIE Lab/LCH D50 (notes 1.5, 1.6). */
/* Spec matrices used verbatim for CSS compatibility; their round-trip */
/* is inexact at ~1e-4 (spec issue 9607) — tests use tolerances.       */
/* ------------------------------------------------------------------ */

const BRADFORD_D65_TO_D50: Mat3 = [
  [1.0479298208405488, 0.022946793341019088, -0.05019222954313557],
  [0.029627815688159344, 0.990434484573249, -0.01707382502938514],
  [-0.009243058152591178, 0.015055144896577895, 0.7518742899580008],
];
const BRADFORD_D50_TO_D65: Mat3 = [
  [0.9554734527042182, -0.023098536874261423, 0.0632593086610217],
  [-0.028369706963208136, 1.0099954580058226, 0.021041398966943008],
  [0.012314001688319899, -0.020507696433477912, 1.3303659366080753],
];

/** XYZ D65 -> XYZ D50 (Bradford). */
export function xyzD65ToD50(c: Xyz): Xyz {
  const [x, y, z] = apply(BRADFORD_D65_TO_D50, c.x, c.y, c.z);
  return withAlpha({ x, y, z }, alphaOf(c));
}

/** XYZ D50 -> XYZ D65 (Bradford). */
export function xyzD50ToD65(c: Xyz): Xyz {
  const [x, y, z] = apply(BRADFORD_D50_TO_D65, c.x, c.y, c.z);
  return withAlpha({ x, y, z }, alphaOf(c));
}

// D50 white from chromaticity x=0.3457, y=0.3585 (notes 1.6).
const D50 = { x: 0.3457 / 0.3585, y: 1, z: (1 - 0.3457 - 0.3585) / 0.3585 };
const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;

function labF(t: number): number {
  return t > EPSILON ? Math.cbrt(t) : (KAPPA * t + 16) / 116;
}

/** XYZ D50 -> CIE Lab (D50). */
export function xyzD50ToLab(c: Xyz): Lab {
  const fx = labF(c.x / D50.x);
  const fy = labF(c.y / D50.y);
  const fz = labF(c.z / D50.z);
  return withAlpha(
    { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) },
    alphaOf(c),
  );
}

/** CIE Lab (D50) -> XYZ D50. */
export function labToXyzD50(c: Lab): Xyz {
  const fy = (c.l + 16) / 116;
  const fx = fy + c.a / 500;
  const fz = fy - c.b / 200;
  const xr = fx ** 3 > EPSILON ? fx ** 3 : (116 * fx - 16) / KAPPA;
  const yr = c.l > KAPPA * EPSILON ? fy ** 3 : c.l / KAPPA;
  const zr = fz ** 3 > EPSILON ? fz ** 3 : (116 * fz - 16) / KAPPA;
  return withAlpha({ x: xr * D50.x, y: yr * D50.y, z: zr * D50.z }, alphaOf(c));
}

/** XYZ D65 -> CIE Lab (D50, via Bradford). Canonical xyz<->lab route. */
export function xyzToLab(c: Xyz): Lab {
  return xyzD50ToLab(xyzD65ToD50(c));
}

/** CIE Lab (D50) -> XYZ D65 (via Bradford). */
export function labToXyz(c: Lab): Xyz {
  return xyzD50ToD65(labToXyzD50(c));
}

export function labToLch(c: Lab): Lch {
  const chroma = Math.hypot(c.a, c.b);
  const h = chroma < LCH_POWERLESS_C
    ? null
    : normalizeHue((Math.atan2(c.b, c.a) * 180) / Math.PI);
  return withAlpha({ l: c.l, c: chroma, h }, alphaOf(c));
}

export function lchToLab(c: Lch): Lab {
  const rad = (normalizeHue(c.h ?? 0) * Math.PI) / 180;
  const chroma = Math.max(0, c.c);
  return withAlpha(
    { l: c.l, a: chroma * Math.cos(rad), b: chroma * Math.sin(rad) },
    alphaOf(c),
  );
}

export function xyzToLch(c: Xyz): Lch {
  return labToLch(xyzToLab(c));
}

export function lchToXyz(c: Lch): Xyz {
  return labToXyz(lchToLab(c));
}

export function oklchToLab(c: Oklch): Lab {
  return xyzToLab(oklchToXyz(c));
}

export function labToOklch(c: Lab): Oklch {
  return xyzToOklch(labToXyz(c));
}

export function oklchToLch(c: Oklch): Lch {
  return xyzToLch(oklchToXyz(c));
}

export function lchToOklch(c: Lch): Oklch {
  return xyzToOklch(lchToXyz(c));
}

/* ------------------------------------------------------------------ */
/* Display-P3 (D65 white, sRGB transfer curve; notes 1.1, 1.4).        */
/* Route goes via XYZ-D65. Raw conversions do not clamp.               */
/* ------------------------------------------------------------------ */

export function displayP3ToLinear(c: DisplayP3): LinearDisplayP3 {
  return withAlpha(
    { r: gammaToLinearChannel(c.r), g: gammaToLinearChannel(c.g), b: gammaToLinearChannel(c.b) },
    alphaOf(c),
  );
}

export function linearToDisplayP3(c: LinearDisplayP3): DisplayP3 {
  return withAlpha(
    { r: linearToGammaChannel(c.r), g: linearToGammaChannel(c.g), b: linearToGammaChannel(c.b) },
    alphaOf(c),
  );
}

/** OKLCH -> Display-P3, unclamped (channels may exceed 0..1). */
export function oklchToDisplayP3(c: Oklch): DisplayP3 {
  return linearToDisplayP3(xyzToLinearDisplayP3(oklchToXyz(c)));
}

export function displayP3ToOklch(c: DisplayP3): Oklch {
  return xyzToOklch(linearDisplayP3ToXyz(displayP3ToLinear(c)));
}

export function oklchToLinearDisplayP3(c: Oklch): LinearDisplayP3 {
  return xyzToLinearDisplayP3(oklchToXyz(c));
}

export function rgbToDisplayP3(c: Rgb): DisplayP3 {
  return oklchToDisplayP3(rgbToOklch(c));
}

/** Display-P3 -> gamma sRGB, unclamped. */
export function displayP3ToRgbRaw(c: DisplayP3): Rgb {
  return linearSrgbToRgb(xyzToLinearSrgb(linearDisplayP3ToXyz(displayP3ToLinear(c))));
}

/** Cubic polynomial in chroma: [a, b, d, e] means a c^3 + b c^2 + d c + e. */
export type LinearChannelCubic = readonly [number, number, number, number];

function matMul(a: Mat3, b: Mat3): Mat3 {
  const row = (i: number): [number, number, number] => [0, 1, 2].map(
    (j) => a[i]![0] * b[0][j]! + a[i]![1] * b[1][j]! + a[i]![2] * b[2][j]!,
  ) as [number, number, number];
  return [row(0), row(1), row(2)];
}

// LMS cubes -> linear Display-P3, composed once: XYZ_TO_LIN_P3 after
// LIN_SRGB_TO_XYZ after M1_INV (the oklchToLinearDisplayP3 route).
const LMS_CUBES_TO_LIN_P3: Mat3 = matMul(XYZ_TO_LIN_P3, matMul(LIN_SRGB_TO_XYZ, M1_INV));

/**
 * Exact linear-light channel cubics in chroma at fixed lightness/hue
 * (internal helper for gamut.ts maxChroma). At fixed l/h, OKLab a/b are
 * linear in c, so each LMS cube-root term is l + c*u_j and each linear
 * channel is sum_j M[i][j] (l + c u_j)^3 — a cubic in c, expanded here
 * analytically from the same matrices the conversions use.
 */
export function oklchLinearChannelCubics(
  l: number,
  h: number,
  gamut: Gamut,
): [LinearChannelCubic, LinearChannelCubic, LinearChannelCubic] {
  const rad = (normalizeHue(h) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const u = M2_INV.map((row) => row[1] * cos + row[2] * sin);
  const m = gamut === 'display-p3' ? LMS_CUBES_TO_LIN_P3 : M1_INV;
  const channel = (i: number): LinearChannelCubic => {
    let a = 0;
    let b = 0;
    let d = 0;
    let e = 0;
    for (let j = 0; j < 3; j++) {
      const w = m[i]![j]!;
      const uj = u[j]!;
      a += w * uj ** 3;
      b += 3 * l * w * uj ** 2;
      d += 3 * l * l * w * uj;
      e += w * l ** 3;
    }
    return [a, b, d, e] as const;
  };
  return [channel(0), channel(1), channel(2)];
}

/* ------------------------------------------------------------------ */
/* Parsing / formatting.                                               */
/* ------------------------------------------------------------------ */

const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/;
const PERCENT_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%$/;

/** Strict CSS <number> token; null when the token is not exactly a number. */
function parseNumberToken(token: string): number | null {
  return NUMBER_RE.test(token) ? Number(token) : null;
}

/** Strict CSS <percentage> token, returned as a fraction (50% -> 0.5). */
function parsePercentToken(token: string): number | null {
  return PERCENT_RE.test(token) ? Number(token.slice(0, -1)) / 100 : null;
}

/**
 * Component token: number, percentage (scaled by `percentScale`, the CSS
 * reference value for 100%), or `none` (missing component -> 0).
 * Returns null for anything else — junk is never partially parsed.
 */
function parseComponent(token: string, percentScale: number): number | null {
  if (token === 'none') return 0;
  const pct = parsePercentToken(token);
  if (pct !== null) return pct * percentScale;
  return parseNumberToken(token);
}

function parseAlpha(token: string | undefined): number | undefined | null {
  if (token === undefined || token === 'none') return undefined;
  const v = parseComponent(token, 1);
  return v === null ? null : clamp01(v);
}

/** Hue token: degrees, or null for `none` (missing/powerless hue). */
function parseHue(token: string): number | null | undefined {
  if (token === 'none') return null;
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|rad|grad|turn)?$/.exec(token);
  if (!match) return undefined;
  const v = Number(match[1]);
  switch (match[2]) {
    case 'rad': return normalizeHue((v * 180) / Math.PI);
    case 'grad': return normalizeHue(v * 0.9);
    case 'turn': return normalizeHue(v * 360);
    default: return normalizeHue(v);
  }
}

interface FunctionParts {
  components: string[];
  alpha: number | undefined;
}

/**
 * Split a functional color body into components + alpha, strictly:
 * modern space syntax with optional `/ alpha`, or legacy comma syntax
 * (alpha as 4th comma component when `legacyAlpha`). Mixing separators,
 * empty components, or a second slash are invalid.
 */
function splitFunction(body: string, legacyAlpha: boolean): FunctionParts | null {
  const slashParts = body.split('/');
  if (slashParts.length > 2) return null;
  const main = (slashParts[0] ?? '').trim();
  const alphaToken = slashParts.length === 2 ? (slashParts[1] ?? '').trim() : undefined;
  if (alphaToken !== undefined && (alphaToken === '' || /\s/.test(alphaToken))) return null;
  if (main === '') return null;

  let components: string[];
  let alpha: number | undefined | null = parseAlpha(alphaToken);
  if (main.includes(',')) {
    if (alphaToken !== undefined) return null; // legacy commas never take / alpha
    components = main.split(',').map((p) => p.trim());
    if (components.some((p) => p === '' || /\s/.test(p))) return null;
    if (legacyAlpha && components.length === 4) {
      alpha = parseAlpha(components.pop());
    }
  } else {
    components = main.split(/\s+/);
  }
  if (alpha === null) return null;
  return { components, alpha };
}

/** HSL (sRGB) -> gamma sRGB. h degrees, s/l fractions (clamped 0..1). */
function hslToRgb(h: number, s: number, l: number): Rgb {
  const sat = clamp01(s);
  const light = clamp01(l);
  const chroma = (1 - Math.abs(2 * light - 1)) * sat;
  const x = chroma * (1 - Math.abs(((normalizeHue(h) / 60) % 2) - 1));
  const m = light - chroma / 2;
  const seg = Math.floor(normalizeHue(h) / 60) % 6;
  const rgb = [
    [chroma, x, 0], [x, chroma, 0], [0, chroma, x],
    [0, x, chroma], [x, 0, chroma], [chroma, 0, x],
  ][seg] ?? [0, 0, 0];
  return { r: (rgb[0] ?? 0) + m, g: (rgb[1] ?? 0) + m, b: (rgb[2] ?? 0) + m };
}

/**
 * Parse a CSS color string to OKLCH, strictly. Supports hex (#rgb, #rgba,
 * #rrggbb, #rrggbbaa), oklch(), oklab(), rgb()/rgba(), hsl()/hsla(),
 * lab(), lch() (CIE, D50) and color(display-p3 …) / color(srgb …), in
 * space or legacy comma syntax where CSS allows it, with percentages,
 * hue units, `none` components and alpha. Clamping follows CSS per
 * function: oklch/lab/lch lightness and rgb()/hsl() channels clamp to
 * their reference ranges and negative chroma clamps to 0, but color()
 * channels are NOT clamped — out-of-range values are wide-gamut data and
 * are preserved in the returned OKLCH. A `none` hue (or zero chroma)
 * yields h: null, never 0. Returns null for anything invalid — partial
 * numbers, mixed separators and trailing junk included.
 */
export function parseColor(input: string): Oklch | null {
  if (typeof input !== 'string') return null;
  const s = input.trim().toLowerCase();
  if (s.startsWith('#')) {
    try {
      return hexToOklch(s);
    } catch {
      return null;
    }
  }
  const fn = /^([a-z][a-z-]*)\((.*)\)$/.exec(s);
  if (!fn) return null;
  const name = fn[1]!;
  const body = (fn[2] ?? '').trim();
  if (body.includes('(') || body.includes(')')) return null;

  if (name === 'color') {
    // color(<predefined-space> r g b [/ alpha]) — space syntax only.
    const parts = splitFunction(body, false);
    if (!parts || parts.components.length !== 4) return null;
    const space = parts.components[0];
    if (space !== 'display-p3' && space !== 'srgb') return null;
    const channels = parts.components.slice(1).map((t) => parseComponent(t, 1));
    if (channels.some((v) => v === null)) return null;
    // No clamp: color() out-of-range channels are preserved (CSS Color 4);
    // gamut mapping, not parsing, decides what a display can show.
    const [r, g, b] = channels as [number, number, number];
    const color = space === 'display-p3'
      ? displayP3ToOklch({ r: r!, g: g!, b: b! })
      : rgbToOklch({ r: r!, g: g!, b: b! });
    return withAlpha(color, parts.alpha);
  }

  const legacy = name === 'rgb' || name === 'rgba' || name === 'hsl' || name === 'hsla';
  const parts = splitFunction(body, legacy);
  if (!parts || parts.components.length !== 3) return null;
  const [t0, t1, t2] = parts.components as [string, string, string];
  const { alpha } = parts;

  switch (name) {
    case 'oklch': {
      const l = parseComponent(t0, 1);
      const c = parseComponent(t1, 0.4); // CSS: 100% chroma maps to 0.4
      const h = parseHue(t2);
      if (l === null || c === null || h === undefined) return null;
      const chroma = Math.max(0, c);
      // Zero chroma makes any hue powerless (CSS Color 4): store null.
      return withAlpha(
        { l: clamp01(l), c: chroma, h: chroma < OKLCH_POWERLESS_C ? null : h }, alpha);
    }
    case 'oklab': {
      const l = parseComponent(t0, 1);
      const a = parseComponent(t1, 0.4);
      const b = parseComponent(t2, 0.4);
      if (l === null || a === null || b === null) return null;
      return withAlpha(oklabToOklch({ l: clamp01(l), a, b }), alpha);
    }
    case 'rgb':
    case 'rgba': {
      const chan = (tok: string): number | null => {
        const v = parseComponent(tok, 255);
        return v === null ? null : clamp01(v / 255);
      };
      const r = chan(t0); const g = chan(t1); const b = chan(t2);
      if (r === null || g === null || b === null) return null;
      return withAlpha(rgbToOklch({ r, g, b }), alpha);
    }
    case 'hsl':
    case 'hsla': {
      const h = parseHue(t0);
      // CSS requires percentages for saturation/lightness.
      const sat = t1 === 'none' ? 0 : parsePercentToken(t1);
      const light = t2 === 'none' ? 0 : parsePercentToken(t2);
      if (h === undefined || sat === null || light === null) return null;
      // Missing hue converts as 0deg; saturation 0 still yields h: null
      // via rgbToOklch because the result is achromatic.
      return withAlpha(rgbToOklch(hslToRgb(h ?? 0, sat, light)), alpha);
    }
    case 'lab': {
      const l = parseComponent(t0, 100);
      const a = parseComponent(t1, 125); // CSS: 100% maps to 125
      const b = parseComponent(t2, 125);
      if (l === null || a === null || b === null) return null;
      return withAlpha(
        labToOklch({ l: Math.min(100, Math.max(0, l)), a, b }), alpha);
    }
    case 'lch': {
      const l = parseComponent(t0, 100);
      const c = parseComponent(t1, 150); // CSS: 100% maps to 150
      const h = parseHue(t2);
      if (l === null || c === null || h === undefined) return null;
      return withAlpha(
        lchToOklch({ l: Math.min(100, Math.max(0, l)), c: Math.max(0, c), h }), alpha);
    }
    default:
      return null;
  }
}

function trimNum(v: number, digits: number): string {
  const s = v.toFixed(digits);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

/** Format as CSS oklch(). Powerless hue (null, or chroma ~0) prints `none`. */
export function formatOklch(c: Oklch, digits = 4): string {
  if (![c.l, c.c, c.h ?? 0, c.alpha ?? 1].every(Number.isFinite)) {
    throw new Error(`Cannot format non-finite OKLCH color ${JSON.stringify(c)}`);
  }
  const hue = c.h === null || c.c < OKLCH_POWERLESS_C
    ? 'none'
    : trimNum(normalizeHue(c.h), digits);
  const base = `oklch(${trimNum(c.l, digits)} ${trimNum(Math.max(0, c.c), digits)} ${hue})`;
  return c.alpha !== undefined && c.alpha < 1
    ? base.replace(/\)$/, ` / ${trimNum(clamp01(c.alpha), digits)})`)
    : base;
}

/**
 * Interpolate two OKLCH colors (CSS Color 4 interpolation rules):
 * shorter-arc hue, premultiplied alpha, and powerless-hue inheritance —
 * an achromatic endpoint (h: null or chroma ~0) takes the other color's
 * hue instead of dragging the path toward red (0deg). Both achromatic
 * stays h: null. t is clamped to 0..1.
 */
export function interpolateOklch(a: Oklch, b: Oklch, t: number): Oklch {
  if (!Number.isFinite(t)) throw new Error(`interpolateOklch needs finite t, got ${t}`);
  const u = clamp01(t);
  if (u === 0) return { ...a };
  if (u === 1) return { ...b };
  const alphaA = a.alpha ?? 1;
  const alphaB = b.alpha ?? 1;
  const alpha = alphaA + (alphaB - alphaA) * u;
  // Premultiply lightness/chroma by alpha (CSS interpolation), then undo.
  const mixPremultiplied = (x: number, y: number): number => {
    const v = x * alphaA + (y * alphaB - x * alphaA) * u;
    return alpha === 0 ? 0 : v / alpha;
  };
  const hueA = a.h === null || a.c < OKLCH_POWERLESS_C ? null : normalizeHue(a.h);
  const hueB = b.h === null || b.c < OKLCH_POWERLESS_C ? null : normalizeHue(b.h);
  let h: number | null;
  if (hueA === null && hueB === null) h = null;
  else if (hueA === null) h = hueB;
  else if (hueB === null) h = hueA;
  else {
    // Shorter arc: rotate the difference into [-180, 180).
    const delta = ((hueB - hueA + 540) % 360) - 180;
    h = normalizeHue(hueA + delta * u);
  }
  const out: Oklch = {
    l: mixPremultiplied(a.l, b.l),
    c: Math.max(0, mixPremultiplied(Math.max(0, a.c), Math.max(0, b.c))),
    h,
  };
  if (a.alpha !== undefined || b.alpha !== undefined) out.alpha = alpha;
  return out;
}
