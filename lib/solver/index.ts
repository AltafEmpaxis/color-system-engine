/**
 * color-system-engine/solver — seed(s) + constraints -> solved color system.
 *
 * Hue-aware ramps: each family's chroma bell is normalized to that hue's
 * gamut cusp (core findCusp, authoring-gamut aware), so yellow peaks
 * light and blue peaks dark instead of one fixed curve copied across
 * hues. Ladder/bell/band numbers are the research report's heuristic
 * proposal (docs/color-research-final-report.md sections 6/14.3),
 * validated by property tests, not laws of perception.
 *
 * Lightness is strictly monotonic inside steps 1-8, 9-10 and 11-12.
 * The 8->9 and 10->11 role boundaries may cross, by Founder decision:
 * semantic solids sit on a CVD lightness ladder (warning lightest,
 * then success, danger, info; confusable pairs separated by
 * delta-L >= 0.08) so they stay distinguishable when hue collapses
 * under color-vision deficiency, and that ladder wins over the old
 * bright-hue solid bound and over ladder purity — a light warning
 * solid at L 0.70 is a real amber with a dark label, not the brown
 * L 0.62 compromise. Text steps are solved into a target contrast
 * BAND on step 1 (not minimum-only), so dark "low-contrast" text is
 * actually low-contrast and the 11/12 hierarchy survives.
 *
 * Contrast repair by construction: step 8 (strong border / focus),
 * steps 11/12 and on-solid are adjusted in L only (hue held) until
 * the declared contracts (validator module) pass on the rendered,
 * gamut-mapped color, for any seed. Pins are exact and never moved;
 * a pin that breaks a contract, band or ladder is the validator's to
 * report, not the solver's to override.
 */
import {
  categoricalPalette,
  contrastRatio,
  deltaEOK,
  findCusp,
  gamutMapSrgb,
  hashSeed,
  hexToOklch,
  inDisplayP3,
  inSrgb,
  maxChroma,
  mulberry32,
  normalizeHue,
  oklchToHex,
  parseColor,
  relativeLuminance,
} from '../core/index.js';
import type { CategoricalPalette, Gamut, Oklch } from '../core/index.js';
export type { CategoricalPalette } from '../core/index.js';

export type FamilyName =
  | 'primary' | 'secondary' | 'accent' | 'neutral'
  | 'success' | 'warning' | 'danger' | 'info';

export type Harmony =
  | 'analogous' | 'complementary' | 'split' | 'triadic' | 'tetradic' | 'mono';

export type ModeKey =
  | 'light' | 'dark' | 'light-high-contrast' | 'dark-high-contrast';

export type NeutralTemperature = 'cool' | 'warm' | 'brand';

export interface SystemLocks {
  seed?: boolean;
  harmony?: boolean;
  neutralTemperature?: boolean;
  energy?: boolean;
}

export interface SystemConfig {
  /** Primary seed: hex or oklch() string. */
  seed: string;
  /** Locked extra brand/semantic seeds, by family. Hue is preserved. */
  familySeeds?: Partial<Record<FamilyName, string>>;
  harmony?: Harmony;
  neutralTemperature?: NeutralTemperature;
  /** Chroma budget multiplier, clamped to 0.4..1.5. */
  energy?: number;
  /** Authoring target for chroma caps and gamut badges. */
  gamut?: Gamut;
  /** "family-step" -> exact color, applied in every mode, never overridden. */
  pins?: Record<string, string>;
  locks?: SystemLocks;
}

/** Config echo with every default resolved. */
export interface ResolvedConfig {
  seed: string;
  familySeeds: Partial<Record<FamilyName, string>>;
  harmony: Harmony;
  neutralTemperature: NeutralTemperature;
  energy: number;
  gamut: Gamut;
  pins: Record<string, string>;
  locks: SystemLocks;
}

export interface StepColor {
  step: number;
  role: string;
  oklch: Oklch;
  hex: string;
  inSrgb: boolean;
  inDisplayP3: boolean;
  /** Rendered on-solid text color; present on steps 9 and 10 only. */
  onHex?: string;
}

export interface Collision {
  brand: FamilyName;
  semantic: FamilyName;
  /** Absolute OKLCH hue distance in degrees. */
  deltaH: number;
  /** deltaEOK between the two light-mode solid steps. */
  deltaE: number;
  fix: { description: string; patch: Partial<SystemConfig> };
}

export interface ColorSystem {
  config: ResolvedConfig;
  modes: Record<ModeKey, Record<FamilyName, StepColor[]>>;
  meta: {
    /**
     * Per-family gamut cusp in the authoring gamut: lightness/chroma of
     * maximum chroma, sampled at the nearest degree of the family hue
     * (slider-drag cache; h is the exact family hue).
     */
    cusp: Record<FamilyName, { l: number; c: number; h: number }>;
    collisions: Collision[];
    seedOklch: Oklch;
    /** Data-viz categorical series (7) per background, CVD-checked. */
    categorical: { light: CategoricalPalette; dark: CategoricalPalette };
  };
}

export const FAMILIES: readonly FamilyName[] = [
  'primary', 'secondary', 'accent', 'neutral',
  'success', 'warning', 'danger', 'info',
];

export const MODES: readonly ModeKey[] = [
  'light', 'dark', 'light-high-contrast', 'dark-high-contrast',
];

/**
 * Radix-style step jobs: 1-2 bg, 3-5 component, 6-8 border, 9-10 solid,
 * 11-12 text. Step 6/7 borders are decorative only (advisory floor in
 * the validator); step 8 is the interactive border AND the focus
 * indicator, gated at 3:1 (4.5 high-contrast) — use step 8 wherever a
 * boundary or focus ring must be identified.
 */
export const STEP_ROLES: readonly string[] = [
  'app-background', 'subtle-background', 'component-background',
  'component-hover', 'component-active', 'subtle-border',
  'decorative-border', 'strong-border-focus', 'solid', 'solid-hover',
  'low-contrast-text', 'high-contrast-text',
];

/**
 * Text target bands: step 11/12 contrast ratio on their own step 1,
 * per mode (report section 6/14.3, heuristic). The solver aims at the
 * band, not just the WCAG minimum; the validator warns outside it.
 * Bands are disjoint so step 12 always reads stronger than step 11.
 */
export const TEXT_TARGET_BANDS: Record<
  ModeKey, { step11: readonly [number, number]; step12: readonly [number, number] }
> = {
  light: { step11: [5.0, 6.5], step12: [10.5, 13] },
  dark: { step11: [6.0, 8.5], step12: [12, 15] },
  'light-high-contrast': { step11: [7.5, 9.5], step12: [14, 17] },
  'dark-high-contrast': { step11: [8.5, 11], step12: [15, 18] },
};

export type SemanticFamily = 'success' | 'warning' | 'danger' | 'info';

/**
 * Semantic solid lightness ladder (report section 8): warning lightest,
 * then success, danger, info, in every mode, so meaning survives hue
 * collapse under CVD. Every pair that confuses under simulation
 * (warning-danger, success-info, success-danger, success-warning) is
 * separated by delta-L >= 0.08; danger-info are close in L but far in
 * hue under every simulation. Heuristic numbers, property-tested
 * against the 0.07 simulated-deltaEOK floor. A familySeeds entry for a
 * semantic family sets its hue/chroma budget; solid L stays on this
 * ladder. Pins still override exactly.
 */
export const SEMANTIC_SOLID_LIGHTNESS: Record<
  ModeKey, Record<SemanticFamily, number>
> = {
  // Warning-success gap is 0.14, wider than the other confusable
  // pairs: protan simulation compresses their lightness difference
  // by ~0.07 (simulated success lightens, warning darkens), measured
  // deltaEOK 0.038 at delta-L 0.08 vs the 0.07 floor.
  light: { warning: 0.72, success: 0.58, danger: 0.48, info: 0.46 },
  'light-high-contrast': { warning: 0.68, success: 0.54, danger: 0.44, info: 0.42 },
  dark: { warning: 0.66, success: 0.52, danger: 0.42, info: 0.40 },
  'dark-high-contrast': { warning: 0.72, success: 0.58, danger: 0.48, info: 0.46 },
};

/** Reserved semantic hue zones (OKLCH degrees). */
export const SEMANTIC_ANCHORS: Record<'success' | 'warning' | 'danger' | 'info', number> = {
  danger: 27, warning: 80, success: 150, info: 217,
};

const BRAND_FAMILIES: readonly FamilyName[] = ['primary', 'secondary', 'accent'];
const SEMANTIC_FAMILIES: readonly FamilyName[] = ['success', 'warning', 'danger', 'info'];

/** Hue offsets for secondary/accent relative to the seed hue. */
const HARMONY_OFFSETS: Record<Harmony, readonly [number, number]> = {
  analogous: [32, -32],
  complementary: [180, 32],
  split: [150, 210],
  triadic: [120, 240],
  tetradic: [90, 180],
  mono: [0, 0],
};

const NEUTRAL_HUES: Record<'cool' | 'warm', number> = { cool: 248, warm: 70 };

const clamp = (v: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, v));

/** Signed smallest angular distance from `from` to `to`, in (-180, 180]. */
function angleDiff(from: number, to: number): number {
  const d = normalizeHue(to - from);
  return d > 180 ? d - 360 : d;
}

function parseOrThrow(input: string, what: string, keepAlpha = false): Oklch {
  const parsed = parseColor(input);
  if (!parsed) throw new Error(`Invalid ${what} color: ${JSON.stringify(input)}`);
  // Powerless hue stays null (achromatic); never invent 0 = red.
  const out: Oklch = {
    l: parsed.l,
    c: Math.max(0, parsed.c),
    h: parsed.h === null ? null : normalizeHue(parsed.h),
  };
  if (parsed.alpha !== undefined && parsed.alpha < 1) {
    if (!keepAlpha) {
      throw new Error(
        `Invalid ${what} color ${JSON.stringify(input)}: alpha ${parsed.alpha} is not ` +
        'supported here; composite it over its background first (pins keep alpha).',
      );
    }
    out.alpha = parsed.alpha;
  }
  return out;
}

/** Chroma below this is achromatic for family purposes (~1 JND). */
export const ACHROMATIC_CHROMA = 0.02;

const HARMONY_VALUES: readonly Harmony[] = [
  'analogous', 'complementary', 'split', 'triadic', 'tetradic', 'mono',
];
const NEUTRAL_VALUES: readonly NeutralTemperature[] = ['cool', 'warm', 'brand'];
const GAMUT_VALUES: readonly Gamut[] = ['srgb', 'display-p3'];
const CONFIG_KEYS: ReadonlySet<string> = new Set([
  'seed', 'familySeeds', 'harmony', 'neutralTemperature', 'energy',
  'gamut', 'pins', 'locks',
]);
const LOCK_KEYS: ReadonlySet<string> = new Set([
  'seed', 'harmony', 'neutralTemperature', 'energy',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validate an untrusted config (CLI JSON, reproduce code, JS callers
 * bypassing TypeScript). Unknown keys, wrong types, non-finite numbers
 * and bogus enum values are clear errors — never silently coerced into
 * NaN channels or a fallback harmony. Returns the config unchanged.
 */
export function validateSystemConfig(config: unknown): SystemConfig {
  if (!isRecord(config)) {
    throw new Error(`Invalid config: expected an object, got ${config === null ? 'null' : typeof config}`);
  }
  for (const key of Object.keys(config)) {
    if (!CONFIG_KEYS.has(key)) {
      throw new Error(
        `Invalid config: unknown key ${JSON.stringify(key)}; ` +
        `valid keys are ${[...CONFIG_KEYS].join(', ')}`,
      );
    }
  }
  if (typeof config.seed !== 'string' || config.seed.trim() === '') {
    throw new Error('Invalid config: seed must be a non-empty color string');
  }
  parseOrThrow(config.seed, 'seed');
  if (config.harmony !== undefined
    && !HARMONY_VALUES.includes(config.harmony as Harmony)) {
    throw new Error(
      `Invalid config: harmony must be one of ${HARMONY_VALUES.join(', ')}, ` +
      `got ${JSON.stringify(config.harmony)}`,
    );
  }
  if (config.neutralTemperature !== undefined
    && !NEUTRAL_VALUES.includes(config.neutralTemperature as NeutralTemperature)) {
    throw new Error(
      `Invalid config: neutralTemperature must be one of ${NEUTRAL_VALUES.join(', ')}, ` +
      `got ${JSON.stringify(config.neutralTemperature)}`,
    );
  }
  if (config.gamut !== undefined && !GAMUT_VALUES.includes(config.gamut as Gamut)) {
    throw new Error(
      `Invalid config: gamut must be one of ${GAMUT_VALUES.join(', ')}, ` +
      `got ${JSON.stringify(config.gamut)}`,
    );
  }
  if (config.energy !== undefined
    && (typeof config.energy !== 'number' || !Number.isFinite(config.energy))) {
    throw new Error(
      `Invalid config: energy must be a finite number, got ${JSON.stringify(config.energy)}`,
    );
  }
  if (config.familySeeds !== undefined) {
    if (!isRecord(config.familySeeds)) {
      throw new Error('Invalid config: familySeeds must be an object keyed by family');
    }
    for (const [family, value] of Object.entries(config.familySeeds)) {
      if (!FAMILIES.includes(family as FamilyName)) {
        throw new Error(
          `Invalid config: familySeeds has unknown family ${JSON.stringify(family)}; ` +
          `valid families are ${FAMILIES.join(', ')}`,
        );
      }
      if (typeof value !== 'string') {
        throw new Error(`Invalid config: familySeeds.${family} must be a color string`);
      }
      parseOrThrow(value, `familySeeds.${family}`);
    }
  }
  if (config.pins !== undefined) {
    if (!isRecord(config.pins)) {
      throw new Error('Invalid config: pins must be an object keyed by "family-step"');
    }
    for (const [key, value] of Object.entries(config.pins)) {
      const match = /^([a-z]+)-(\d{1,2})$/.exec(key);
      const family = match?.[1] as FamilyName | undefined;
      const step = match ? Number(match[2]) : NaN;
      if (!family || !FAMILIES.includes(family) || step < 1 || step > 12) {
        throw new Error(
          `Invalid pin key ${JSON.stringify(key)}; expected "family-step" with step 1..12`,
        );
      }
      if (typeof value !== 'string') {
        throw new Error(`Invalid config: pins[${JSON.stringify(key)}] must be a color string`);
      }
      parseOrThrow(value, `pin ${key}`, true);
    }
  }
  if (config.locks !== undefined) {
    if (!isRecord(config.locks)) {
      throw new Error('Invalid config: locks must be an object of booleans');
    }
    for (const [key, value] of Object.entries(config.locks)) {
      if (!LOCK_KEYS.has(key)) {
        throw new Error(`Invalid config: locks has unknown key ${JSON.stringify(key)}`);
      }
      if (typeof value !== 'boolean') {
        throw new Error(`Invalid config: locks.${key} must be a boolean`);
      }
    }
  }
  return config as unknown as SystemConfig;
}

// ---------------------------------------------------------------------------
// Gamut cusp + chroma caps (cached; hues repeat across property-test seeds)
// ---------------------------------------------------------------------------

const maxChromaCache = new Map<string, number>();

function cappedMaxChroma(l: number, h: number, gamut: Gamut): number {
  const key = `${l.toFixed(3)}|${h.toFixed(1)}|${gamut}`;
  let v = maxChromaCache.get(key);
  if (v === undefined) {
    v = maxChroma(l, h, gamut);
    if (maxChromaCache.size > 20000) maxChromaCache.clear();
    maxChromaCache.set(key, v);
  }
  return v;
}

/**
 * Family cusp from core findCusp (correct on non-monotonic blue rays,
 * authoring-gamut aware), sampled at the nearest degree so a hue
 * slider drag reuses core's exact-hue cache within each degree
 * instead of rescanning per frame. Deterministic: the sampled hue is
 * the rounded hue, never whichever exact hue was asked first. Bell
 * normalization is heuristic, so a <=0.5 degree cusp sample is inside
 * its tolerance; direct core findCusp callers still get exact hues.
 */
function cuspFor(
  hue: number, gamut: Gamut,
): { l: number; c: number; h: number } {
  const h = normalizeHue(hue);
  const cusp = findCusp(Math.round(h) % 360, gamut);
  return { l: cusp.l, c: cusp.c, h };
}

// ---------------------------------------------------------------------------
// Ramp construction
// ---------------------------------------------------------------------------

interface FamilySpec {
  name: FamilyName;
  hue: number;
  /** Chroma budget as a fraction of the cusp chroma (before energy). */
  budget: number;
  cusp: { l: number; c: number; h: number };
  neutral: boolean;
  /** Semantic family: solid L on the CVD ladder, chroma floor applies. */
  semantic: boolean;
  /** Seed was achromatic: this family is a tinted neutral, never a hue. */
  achromatic?: boolean;
  /** Neutral-chroma multiplier distinguishing achromatic brand families. */
  neutralScale?: number;
  /** Seed lightness anchoring the solid step (primary / familySeeds). */
  anchorL?: number;
}

/**
 * Chroma bell v2 (report section 6/14.3, heuristic) as a fraction of
 * cusp chroma per step. Step 9 is the purest step; hover (10) is
 * separated by lightness, not extra chroma. The bell shape is shared,
 * but its scale is the per-hue cusp and every step is additionally
 * capped by the true gamut boundary at that step's lightness — so the
 * realized curve differs per hue (yellow's chroma lives at high L,
 * blue's at low L) rather than being one fixed curve.
 */
const BELL_LIGHT: readonly number[] = [
  0.04, 0.06, 0.10, 0.14, 0.18, 0.25, 0.37, 0.55, 0.97, 0.94, 0.42, 0.30,
];
const BELL_DARK: readonly number[] = [
  0.08, 0.10, 0.14, 0.18, 0.22, 0.29, 0.39, 0.54, 0.94, 0.91, 0.36, 0.26,
];
/** Neutral chroma shape (absolute chroma = base * shape). */
const NEUTRAL_SHAPE: readonly number[] = [
  0.5, 0.6, 0.8, 0.9, 1, 1, 1, 1, 1.25, 1.25, 0.9, 0.7,
];

interface ModePlan {
  dark: boolean;
  highContrast: boolean;
  /**
   * Base lightness for steps 1..8 (report section 6/14.3 ladders,
   * heuristic; edges spread so adjacent steps differ by >= ~0.02
   * deltaEOK on rendered hex with quantization margin — light-HC
   * steps 1-3 are spread past the report table because a 0.022
   * authored gap at near-white rendered as low as 0.0198). Steps 9/10 derive
   * from cusp/ladder rules, steps 11/12
   * are band-solved; their ladder entries are only search seeds.
   */
  ladder: readonly number[];
  bell: readonly number[];
  textTarget: number;
  borderTarget: number;
}

const MODE_PLANS: Record<ModeKey, ModePlan> = {
  light: {
    dark: false, highContrast: false,
    ladder: [0.99, 0.965, 0.938, 0.91, 0.88, 0.838, 0.778, 0.685, 0, 0, 0.5, 0.315],
    bell: BELL_LIGHT, textTarget: 4.5, borderTarget: 3.0,
  },
  'light-high-contrast': {
    dark: false, highContrast: true,
    ladder: [0.997, 0.972, 0.949, 0.922, 0.89, 0.83, 0.735, 0.60, 0, 0, 0.43, 0.23],
    bell: BELL_LIGHT, textTarget: 7.0, borderTarget: 4.5,
  },
  dark: {
    dark: true, highContrast: false,
    ladder: [0.135, 0.16, 0.19, 0.22, 0.252, 0.298, 0.372, 0.468, 0, 0, 0.69, 0.905],
    bell: BELL_DARK, textTarget: 4.5, borderTarget: 3.0,
  },
  'dark-high-contrast': {
    dark: true, highContrast: true,
    ladder: [0.09, 0.12, 0.15, 0.182, 0.215, 0.272, 0.365, 0.50, 0, 0, 0.79, 0.955],
    bell: BELL_DARK, textTarget: 7.0, borderTarget: 4.5,
  },
};

interface BuildContext {
  energy: number;
  gamut: Gamut;
  neutralBaseChroma: number;
  pins: Map<string, Oklch>;
  /**
   * Per-build colorAt memo: repair/band candidates, background
   * lookups and the final ramp map re-ask for the same
   * family/step/lightness repeatedly. Scoped to one buildSystem
   * call, so energy/gamut/ceilings in the key stay consistent.
   */
  colorCache: Map<string, Oklch>;
}

/**
 * Per-step chroma ceilings as fractions of the solid (step 9) chroma,
 * for EVERY step — step 9 is the purest step by construction, not by
 * bell-shape luck. The bell/shape ratios alone do not guarantee it:
 * when the gamut cap crushes the solid (info solid ~0.08 at its CVD
 * lightness, yellow solid far from its cusp) an absolute text cap of
 * 0.09 or a decorative border near the cusp lightness could exceed
 * the solid. Fractions sit just above the intended bell ratios
 * (chromatic) / neutral shape ratios, so ceilings only bind when
 * gamut distortion breaks the intended proportions; text chroma is
 * min(absolute cap, fraction of solid). Step 8's 0.70 also keeps
 * 8->9 chroma separation >= 0.30 * solid chroma when their
 * lightnesses coincide. Pins are exact and exempt.
 */
type ChromaCeilings = Record<number, number>;

const CHROMA_CEILING_FRACTIONS: readonly number[] = [
  0.09, 0.12, 0.17, 0.22, 0.27, 0.36, 0.50, 0.70, 1, 0.98, 0.52, 0.42,
];
const NEUTRAL_CEILING_FRACTIONS: readonly number[] = [
  0.42, 0.50, 0.66, 0.74, 0.82, 0.82, 0.82, 0.82, 1, 0.98, 0.74, 0.58,
];

/** (Re)derive every step's ceiling from the current solid chroma. */
function refreshCeilings(
  ceilings: ChromaCeilings, spec: FamilySpec, solidChroma: number,
): void {
  const fractions = spec.neutral || spec.achromatic
    ? NEUTRAL_CEILING_FRACTIONS
    : CHROMA_CEILING_FRACTIONS;
  fractions.forEach((fraction, i) => {
    ceilings[i] = solidChroma * fraction;
  });
}

function chromaAt(
  spec: FamilySpec, plan: ModePlan, stepIndex: number, l: number,
  ctx: BuildContext, ceilings?: ChromaCeilings,
): number {
  let c: number;
  if (spec.neutral || spec.achromatic) {
    const shape = NEUTRAL_SHAPE[stepIndex] ?? 1;
    c = ctx.neutralBaseChroma * (spec.neutralScale ?? 1) * shape;
  } else {
    // Semantic meaning must not go muted at low energy: semantic
    // families see an energy floor of 0.6 (effective budget >= ~0.55
    // at the default 0.92 budget), heuristic per report section 6.
    const energy = spec.semantic ? Math.max(ctx.energy, 0.6) : ctx.energy;
    c = spec.cusp.c * (plan.bell[stepIndex] ?? 0.5) * spec.budget * energy;
    // Dark surfaces are tinted, not saturated: cap absolute chroma on steps 1-3.
    if (plan.dark && stepIndex < 3) c = Math.min(c, 0.04);
    // Text stays quiet: absolute chroma cap on steps 11/12 so saturated
    // hues do not shout past their contrast ratio (heuristic). The
    // solid-relative ceiling below additionally caps text at a
    // fraction of the solid chroma, whichever is smaller.
    if (stepIndex >= 10) c = Math.min(c, plan.dark ? 0.08 : 0.09);
  }
  const ceiling = ceilings?.[stepIndex];
  if (ceiling !== undefined) c = Math.min(c, ceiling);
  if (c <= 0) return 0;
  // Gamut cap is maxChroma(l, hue) * 0.98. When c / 0.98 is itself in
  // gamut, the true maximum chroma is at least c / 0.98, so the cap
  // cannot bind and the maxChroma search is skipped — one gamut check
  // instead. Exact because core maxChroma returns the outermost
  // in-gamut chroma on non-monotonic rays (blue). The 0.98 factor
  // also absorbs the cache-key rounding in cappedMaxChroma, so it
  // must not be removed as an "optimization".
  // Semantic families are always sRGB-capped, even in Display-P3
  // authoring: meaning colors must render identically in the sRGB
  // fallback, and the CVD lightness-ladder proof is measured on
  // rendered sRGB hex (P3 chroma compressed back to sRGB broke it).
  const gamut: Gamut = spec.semantic ? 'srgb' : ctx.gamut;
  const probe: Oklch = { l, c: c / 0.98, h: spec.hue };
  const uncapped = gamut === 'display-p3' ? inDisplayP3(probe) : inSrgb(probe);
  if (uncapped) return c;
  return Math.min(c, cappedMaxChroma(l, spec.hue, gamut) * 0.98);
}

function colorAt(
  spec: FamilySpec, plan: ModePlan, stepIndex: number, l: number,
  ctx: BuildContext, ceilings?: ChromaCeilings,
): Oklch {
  const key = `${spec.name}|${plan.dark ? 'd' : 'l'}|${stepIndex}|${l.toFixed(6)}|${ceilings?.[stepIndex] ?? ''}`;
  let hit = ctx.colorCache.get(key);
  if (!hit) {
    hit = { l, c: chromaAt(spec, plan, stepIndex, l, ctx, ceilings), h: spec.hue };
    ctx.colorCache.set(key, hit);
  }
  return hit;
}

/**
 * Contrast measured on the rendered hex exactly as shipped (gamut-mapped
 * and 8-bit quantized), matching the validator. Measuring the unquantized
 * OKLCH let a repaired border land at 4.498:1 against a 4.5 threshold.
 *
 * Hot path: repair scans evaluate thousands of candidates, and the old
 * code recomputed both hexes (gamut mapping included) for every
 * candidate x background pair. Luminance of a rendered hex is therefore
 * cached, backgrounds are measured once per repair, and each candidate
 * is rendered once. For opaque colors the ratio arithmetic is identical
 * to core contrastRatio (same relativeLuminance on the same hex);
 * translucent colors keep the exact compositing path.
 */
const luminanceCache = new Map<string, number>();
const renderedLuminanceCache = new Map<string, number>();

function hexLuminance(hex: string): number {
  let v = luminanceCache.get(hex);
  if (v === undefined) {
    v = relativeLuminance(hex);
    if (luminanceCache.size > 20000) luminanceCache.clear();
    luminanceCache.set(hex, v);
  }
  return v;
}

/** Rendered-hex luminance, or null when alpha compositing is required. */
function renderedLuminance(color: Oklch): number | null {
  if (color.alpha !== undefined && color.alpha < 1) return null;
  // Backgrounds are re-measured by every repair/band measurer; cache
  // by channel values so the gamut mapping to hex happens once.
  const key = `${color.l.toFixed(6)}|${color.c.toFixed(6)}|${color.h ?? 'none'}`;
  let v = renderedLuminanceCache.get(key);
  if (v === undefined) {
    v = hexLuminance(oklchToHex(color));
    if (renderedLuminanceCache.size > 20000) renderedLuminanceCache.clear();
    renderedLuminanceCache.set(key, v);
  }
  return v;
}

function ratioFromLuminances(a: number, b: number): number {
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function renderedContrast(fg: Oklch, bg: Oklch): number {
  const fgLum = renderedLuminance(fg);
  const bgLum = renderedLuminance(bg);
  if (fgLum !== null && bgLum !== null) return ratioFromLuminances(fgLum, bgLum);
  return contrastRatio(oklchToHex(fg), oklchToHex(bg));
}

/**
 * Rendered-hex contrast measurer for one step against fixed
 * backgrounds: backgrounds measured once, each candidate rendered
 * once, ratios from cached luminances (exact compositing fallback
 * for translucent pins).
 */
function ratioMeasurer(
  spec: FamilySpec, plan: ModePlan, stepIndex: number,
  backgrounds: readonly Oklch[], ctx: BuildContext,
  ceilings?: ChromaCeilings,
): { minRatio: (l: number) => number; ratioOn: (l: number, bgIndex: number) => number } {
  const bgLuminances = backgrounds.map((bg) => renderedLuminance(bg));
  const memo = new Map<number, number[]>();
  const ratios = (l: number): number[] => {
    const cached = memo.get(l);
    if (cached) return cached;
    const fg = colorAt(spec, plan, stepIndex, l, ctx, ceilings);
    const fgLum = renderedLuminance(fg);
    const out = backgrounds.map((bg, i) => {
      const bgLum = bgLuminances[i] ?? null;
      return fgLum !== null && bgLum !== null
        ? ratioFromLuminances(fgLum, bgLum)
        : renderedContrast(fg, bg);
    });
    memo.set(l, out);
    return out;
  };
  return {
    minRatio: (l) => Math.min(...ratios(l)),
    ratioOn: (l, bgIndex) => ratios(l)[bgIndex] ?? 1,
  };
}

/**
 * Adjust L only (hue held, chroma follows the bell) by the smallest amount
 * that reaches `target` contrast against every background. Searches both
 * directions so a pinned background of the "wrong" polarity still repairs.
 * Bounded by [lo, hi] to preserve ladder monotonicity where possible.
 */
function repairLightness(
  spec: FamilySpec, plan: ModePlan, stepIndex: number, baseL: number,
  backgrounds: readonly Oklch[], target: number, lo: number, hi: number,
  ctx: BuildContext, ceilings?: ChromaCeilings,
): number {
  const goal = target + 0.04; // margin absorbs hex quantization
  const { minRatio } = ratioMeasurer(
    spec, plan, stepIndex, backgrounds, ctx, ceilings);
  const passes = (l: number): boolean => minRatio(l) >= goal;
  const start = clamp(baseL, lo, hi);
  if (passes(start)) return start;
  // Preferred direction (light: darker, dark: lighter) by bisection:
  // contrast is monotonic in L for a held hue up to hex quantization,
  // and the returned side is measured passing, so the guarantee does
  // not depend on monotonicity — only smallest-change optimality
  // does, approximately. ~10 evaluations instead of a 0.002 scan.
  const preferredBound = plan.dark ? hi : lo;
  if (passes(preferredBound)) {
    let pass = preferredBound;
    let fail = start;
    for (let i = 0; i < 40 && Math.abs(pass - fail) > 0.0004; i++) {
      const mid = (pass + fail) / 2;
      if (passes(mid)) pass = mid;
      else fail = mid;
    }
    return pass;
  }
  // Preferred bound cannot pass (pinned background of the wrong
  // polarity): scan both directions, preferred first at each distance.
  for (let d = 0.002; d <= 1; d += 0.002) {
    const down = start - d;
    const up = start + d;
    const preferred = plan.dark ? up : down;
    const other = plan.dark ? down : up;
    if (preferred >= lo && preferred <= hi && passes(preferred)) return preferred;
    if (other >= lo && other <= hi && passes(other)) return other;
    if (down < lo && up > hi) break;
  }
  // No L in bounds passes (e.g. contradictory pins): return the bound that
  // measures best; the validator reports the failure honestly.
  return minRatio(lo) >= minRatio(hi) ? lo : hi;
}

/**
 * Solve a text step into its target contrast BAND on step 1
 * (backgrounds[0]) while passing `target` + margin on every
 * background. Minimum-only solving is what killed dark hierarchy
 * (step 11 at 10.6-11:1); here overshoot is softened back into the
 * band and undershoot strengthened, by bisection on L (contrast is
 * monotonic in L for a held hue up to hex quantization steps).
 *
 * Priority when constraints conflict (pinned backgrounds, monotonic
 * bounds): passing the WCAG target on every background first, band
 * second, monotonic bound last — the caller retries with relaxed
 * bounds when the band is unreachable inside them, and the validator
 * warns when a pin makes the band impossible. Returns the chosen L
 * and the measured ratio on step 1.
 */
function solveTextBand(
  spec: FamilySpec, plan: ModePlan, stepIndex: number,
  backgrounds: readonly Oklch[], target: number,
  band: readonly [number, number], lo: number, hi: number,
  ctx: BuildContext, ceilings: ChromaCeilings,
): { l: number; ratioOnStep1: number } {
  const goal = target + 0.04; // margin absorbs hex quantization
  // Measure with the solid-relative ceilings applied, so the band is
  // solved on the chroma that actually ships.
  const { minRatio, ratioOn } = ratioMeasurer(
    spec, plan, stepIndex, backgrounds, ctx, ceilings);
  const bandTarget = Math.sqrt(band[0] * band[1]);
  // Strong direction is normally darker-in-light / lighter-in-dark,
  // but a pinned step 1 of the wrong polarity flips it: measure both
  // bounds and let the stronger one define the direction.
  let strongBound = plan.dark ? hi : lo;
  let weakBound = plan.dark ? lo : hi;
  if (ratioOn(weakBound, 0) > ratioOn(strongBound, 0)) {
    [strongBound, weakBound] = [weakBound, strongBound];
  }

  // Bisect L for ratioOnStep1 == bandTarget, tracking the bracket by
  // strength, not numeric order.
  let strong = strongBound;
  let weak = weakBound;
  const ratioAtStrong = ratioOn(strong, 0);
  const ratioAtWeak = ratioOn(weak, 0);
  let l: number;
  if (bandTarget >= ratioAtStrong) {
    l = strong;
  } else if (bandTarget <= ratioAtWeak) {
    l = weak;
  } else {
    for (let i = 0; i < 40 && Math.abs(strong - weak) > 0.0004; i++) {
      const mid = (strong + weak) / 2;
      if (ratioOn(mid, 0) >= bandTarget) strong = mid;
      else weak = mid;
    }
    l = (strong + weak) / 2;
  }

  if (minRatio(l) < goal) {
    // A harder background (own step 3, component surfaces) needs a
    // stronger text than the band center: strengthen to the smallest
    // L change that passes everywhere, even if that exits the band
    // top. If even the strong bound fails (contradictory pins), take
    // it and let the validator report the failure honestly.
    if (minRatio(strongBound) < goal) {
      l = strongBound;
    } else {
      let pass = strongBound;
      let fail = l;
      for (let i = 0; i < 40 && Math.abs(pass - fail) > 0.0004; i++) {
        const mid = (pass + fail) / 2;
        if (minRatio(mid) >= goal) pass = mid;
        else fail = mid;
      }
      l = pass;
    }
  }
  return { l, ratioOnStep1: ratioOn(l, 0) };
}

/**
 * On-solid text color: a tinted near-white or near-black in the family hue,
 * whichever measures better, with L pushed toward the extreme until the
 * 4.5 contract passes. Pure extremes guarantee >= ~4.58 against any solid,
 * so this always succeeds without moving the solid itself.
 */
function onSolidColor(solid: Oklch): Oklch {
  const light: Oklch = { l: 0.99, c: Math.min(0.01, solid.c * 0.05), h: solid.h };
  const dark: Oklch = { l: 0.14, c: Math.min(0.02, solid.c * 0.08), h: solid.h };
  let chosen = renderedContrast(light, solid) >= renderedContrast(dark, solid)
    ? light : dark;
  const dir = chosen === light ? 1 : -1;
  for (let i = 0; i < 60 && renderedContrast(chosen, solid) < 4.54; i++) {
    chosen = { l: clamp(chosen.l + dir * 0.01, 0, 1), c: chosen.c * 0.7, h: chosen.h };
  }
  return chosen;
}

interface RampBackgrounds {
  /** Other families' step 3 surfaces neutral text must pass on. */
  crossStep3: readonly Oklch[];
  /** Neutral step 1/2 surfaces the primary focus ring must pass on. */
  focusSurfaces: readonly Oklch[];
}

/**
 * Adjacent-step separation target on rendered hex: one JND (0.02)
 * plus hex-quantization margin. Authored gaps of exactly 0.02 (the
 * old 8->9 pull margin, the 10->11 text bound) rendered as low as
 * 0.0187 when chroma separation was small, so separation is verified
 * on the shipped hex and repaired by the smallest lightness nudge
 * that reaches this target.
 */
const ADJACENT_TARGET = 0.022;

interface RampContracts {
  borderMin: number;
  text11Min: number;
  text12Min: number;
  band11Excursion: number;
  band12Excursion: number;
  hierarchy: number;
  purestMargin: number;
  segmentGaps: number[];
}

/**
 * Verify adjacent rendered-hex separation for the whole ramp and
 * nudge lightness where quantization ate the authored margin.
 * Candidate moves prefer the step whose move cannot break a contract
 * (step 1 outward for 1->2, hover for 10->11 so the text band is
 * untouched, solid for brand 8->9; semantic solids never move — the
 * CVD ladder is exact — so their border moves instead). A candidate
 * is accepted only if it reaches the target without worsening the
 * border/text gates, text bands, hierarchy, purest margin, segment
 * monotonicity or the neighbouring pairs; pins never move. If no
 * candidate qualifies the ramp ships as solved and the validator
 * reports honestly.
 */
function repairAdjacentSteps(
  spec: FamilySpec, plan: ModePlan, mode: ModeKey, ls: number[],
  ceilings: ChromaCeilings,
  pin: (step: number) => Oklch | undefined,
  backgrounds: RampBackgrounds, ctx: BuildContext,
): void {
  const at = (i: number): Oklch =>
    pin(i + 1) ?? colorAt(spec, plan, i, ls[i] ?? 0.5, ctx, ceilings);
  const renderedCache = new Map<string, Oklch>();
  const rendered = (i: number): Oklch => {
    const key = `${i}|${ls[i] ?? 0.5}|${ceilings[i] ?? ''}`;
    let hit = renderedCache.get(key);
    if (!hit) {
      hit = hexToOklch(oklchToHex(at(i)));
      renderedCache.set(key, hit);
    }
    return hit;
  };
  const pairDelta = (k: number): number =>
    deltaEOK(rendered(k), rendered(k + 1));
  const minRatio = (fg: Oklch, bgs: readonly Oklch[]): number =>
    Math.min(...bgs.map((bg) => renderedContrast(fg, bg)));
  const excursion = (ratio: number, band: readonly [number, number]): number =>
    ratio < band[0] ? band[0] - ratio : ratio > band[1] ? ratio - band[1] : 0;
  const contracts = (): RampContracts => {
    const borderBgs = [at(0), at(1)];
    if (spec.neutral || spec.achromatic || spec.name === 'primary') {
      borderBgs.push(at(2));
    }
    if (spec.name === 'primary') borderBgs.push(...backgrounds.focusSurfaces);
    const ratio11 = renderedContrast(at(10), at(0));
    const ratio12 = renderedContrast(at(11), at(0));
    const solidC = at(8).c;
    let maxOther = 0;
    for (let i = 0; i < 12; i++) {
      if (i !== 8) maxOther = Math.max(maxOther, at(i).c);
    }
    const segmentGaps: number[] = [];
    for (const [from, to] of [[0, 7], [8, 9], [10, 11]] as const) {
      for (let i = from; i < to; i++) {
        segmentGaps.push(((ls[i + 1] ?? 0) - (ls[i] ?? 0)) * (plan.dark ? 1 : -1));
      }
    }
    return {
      borderMin: minRatio(at(7), borderBgs),
      text11Min: minRatio(at(10), [at(0), at(1), at(2), ...backgrounds.crossStep3]),
      text12Min: minRatio(
        at(11), [at(0), at(1), at(2), at(3), at(4), ...backgrounds.crossStep3]),
      band11Excursion: excursion(ratio11, TEXT_TARGET_BANDS[mode].step11),
      band12Excursion: excursion(ratio12, TEXT_TARGET_BANDS[mode].step12),
      hierarchy: ratio12 - ratio11,
      purestMargin: solidC - maxOther,
      segmentGaps,
    };
  };
  // A nudge must not break a contract that held, nor worsen one that
  // a pin already broke.
  const acceptable = (pre: RampContracts, post: RampContracts): boolean =>
    post.borderMin >= Math.min(plan.borderTarget, pre.borderMin) - 1e-9
    && post.text11Min >= Math.min(plan.textTarget, pre.text11Min) - 1e-9
    && post.text12Min >= Math.min(plan.textTarget, pre.text12Min) - 1e-9
    && post.band11Excursion <= Math.max(0.04, pre.band11Excursion) + 1e-9
    && post.band12Excursion <= Math.max(0.04, pre.band12Excursion) + 1e-9
    && post.hierarchy >= Math.min(0, pre.hierarchy) - 1e-9
    && post.purestMargin >= Math.min(0, pre.purestMargin) - 1e-9
    && post.segmentGaps.every(
      (gap, i) => gap >= Math.min(0.012, pre.segmentGaps[i] ?? 0) - 1e-9);

  for (let round = 0; round < 3; round++) {
    let anyBelow = false;
    for (let k = 0; k < 11; k++) {
      if (pairDelta(k) >= ADJACENT_TARGET) continue;
      anyBelow = true;
      const pre = contracts();
      const prePairs = [k - 1, k + 1]
        .filter((n) => n >= 0 && n < 11)
        .map((n) => [n, pairDelta(n)] as const);
      const order = k === 0 ? [0, 1]
        : k === 7 ? (spec.semantic || pin(9) ? [7, 8] : [8, 7])
        : k === 9 ? [9, 10]
        : [k + 1, k];
      let fixed = false;
      for (const moved of order) {
        if (fixed || pin(moved + 1)) continue;
        if (moved === 8 && spec.semantic) continue;
        const other = moved === k ? k + 1 : k;
        let dir = Math.sign((ls[moved] ?? 0) - (ls[other] ?? 0));
        if (dir === 0) {
          dir = (plan.dark ? 1 : -1) * (moved === k + 1 ? 1 : -1);
        }
        for (const delta of [0.002, 0.0035, 0.005, 0.007, 0.009, 0.012, 0.016]) {
          const savedLs = [...ls];
          const savedCeilings = { ...ceilings };
          ls[moved] = (ls[moved] ?? 0) + dir * delta;
          if (moved === 8) {
            // Hover follows the solid; ceilings follow its new chroma.
            ls[9] = (ls[9] ?? 0) + dir * delta;
            refreshCeilings(
              ceilings, spec, chromaAt(spec, plan, 8, ls[8] ?? 0.5, ctx));
          }
          const inBounds = ls.every((l) => l >= 0.015 && l <= 0.999);
          if (inBounds && pairDelta(k) >= ADJACENT_TARGET
            && prePairs.every(
              ([n, before]) => pairDelta(n) >= Math.min(ADJACENT_TARGET, before) - 1e-9)
            && acceptable(pre, contracts())) {
            fixed = true;
            break;
          }
          savedLs.forEach((l, i) => { ls[i] = l; });
          Object.assign(ceilings, savedCeilings);
        }
      }
    }
    if (!anyBelow) break;
  }
}

function buildRamp(
  spec: FamilySpec, mode: ModeKey, ctx: BuildContext,
  backgrounds: RampBackgrounds,
): StepColor[] {
  const plan = MODE_PLANS[mode];
  const pin = (step: number): Oklch | undefined => ctx.pins.get(`${spec.name}-${step}`);
  const ls: number[] = [...plan.ladder];

  // Solid lightness: semantic families sit on the CVD ladder (exact L
  // per mode, anchor ignored); neutral/achromatic solids are fixed so
  // adjacent steps stay a JND apart from band-solved text; brand
  // solids move toward the hue's cusp. Dark brand solids are capped
  // (0.64 / 0.70 HC) so hover stays below band-solved step 11.
  const cuspSolid = spec.semantic
    ? SEMANTIC_SOLID_LIGHTNESS[mode][spec.name as SemanticFamily]
    : spec.neutral || spec.achromatic
      ? plan.dark
        ? (plan.highContrast ? 0.68 : 0.60)
        : (plan.highContrast ? 0.48 : 0.58)
      : plan.dark
        ? clamp(spec.cusp.l, plan.highContrast ? 0.62 : 0.55, plan.highContrast ? 0.70 : 0.64)
        : clamp(spec.cusp.l, plan.highContrast ? 0.46 : 0.52, plan.highContrast ? 0.5 : 0.62);
  // Seed lightness anchors a brand solid: a dark seed gets a deeper
  // solid, a light seed a brighter one, pulled 45% of the way within
  // mode bounds. Semantic/neutral solids are ladder-owned, not anchored.
  const anchored = !spec.semantic && !spec.neutral && !spec.achromatic
    && spec.anchorL !== undefined;
  const solidBase = anchored
    ? clamp(
        cuspSolid + (clamp(
          spec.anchorL as number,
          plan.dark ? 0.5 : 0.44,
          plan.dark ? 0.76 : (plan.highContrast ? 0.6 : 0.68),
        ) - cuspSolid) * 0.45,
        plan.dark ? 0.5 : 0.44,
        plan.dark ? (plan.highContrast ? 0.70 : 0.64) : 0.68,
      )
    : cuspSolid;
  ls[8] = solidBase;
  ls[9] = solidBase + (plan.dark ? 0.032 : -0.032);
  const ceilings: ChromaCeilings = {};
  refreshCeilings(
    ceilings, spec, pin(9)?.c ?? chromaAt(spec, plan, 8, ls[8], ctx));

  const at = (stepIndex: number): Oklch =>
    pin(stepIndex + 1)
    ?? colorAt(spec, plan, stepIndex, ls[stepIndex] ?? 0.5, ctx, ceilings);

  // Step 8 (strong border / focus): 3:1 non-text on steps 1-2 (4.5
  // in HC). Primary step 8 is the focus indicator, so it must also
  // pass on neutral steps 1-2 and its own step 3 (focus ring on a
  // tinted component surface). Neutral step 8 also carries disabled
  // text on step 3, held to the same target (validator: warning only
  // for the disabled pair itself).
  if (!pin(8)) {
    // Bounds are wide: green/yellow borders must darken past the
    // initial solid lightness to reach 3:1.
    const lo = plan.dark ? (ls[6] ?? 0.3) + 0.02 : 0.44;
    const hi = plan.dark ? 0.82 : 0.92;
    // Border repair and the solid pull iterate together: pulling the
    // solid changes its chroma, so ceilings are re-derived from the
    // pulled solid and the border is re-measured against its new
    // ceiling — purest-step and border gate both hold on the colors
    // that ship, not on pre-pull ones. Border L only moves in the
    // repair direction, so this converges in a few rounds.
    for (let round = 0; round < 8; round++) {
      const bgs = [at(0), at(1)];
      if (spec.neutral || spec.achromatic) bgs.push(at(2));
      if (spec.name === 'primary') bgs.push(at(2), ...backgrounds.focusSurfaces);
      ls[7] = repairLightness(
        spec, plan, 7, ls[7] ?? 0.7, bgs, plan.borderTarget, lo, hi, ctx, ceilings);
      // Brand/neutral: if the border moved past the solid, pull the
      // solid with it so 8->9 monotonicity survives, with a 0.027
      // lightness margin (0.02 authored rendered below one JND after
      // hex quantization when chroma separation was small). Semantic
      // solids are never pulled — the CVD ladder wins and 8->9 may
      // cross (Founder decision, see header).
      if (pin(9) || spec.semantic) break;
      const before: number = ls[8] ?? solidBase;
      if (!plan.dark && before > (ls[7] ?? 0) - 0.027) {
        ls[8] = Math.max(0.44, (ls[7] ?? 0) - 0.027);
      }
      if (plan.dark && before < (ls[7] ?? 0) + 0.027) {
        ls[8] = Math.min(plan.highContrast ? 0.70 : 0.64, (ls[7] ?? 0) + 0.027);
      }
      if (ls[8] === before) break;
      ls[9] = (ls[8] ?? 0) + (plan.dark ? 0.032 : -0.032);
      refreshCeilings(
        ceilings, spec, chromaAt(spec, plan, 8, ls[8] ?? solidBase, ctx));
    }
  }

  // Step 11 (low-contrast text): band-solved on step 1, passing the
  // text target on steps 1-3 (own tint surface included); neutral 11
  // also on every family's step 3 and is the placeholder token.
  if (!pin(11)) {
    const bgs = [at(0), at(1), at(2), ...backgrounds.crossStep3];
    const band = TEXT_TARGET_BANDS[mode].step11;
    const lo = plan.dark ? (ls[9] ?? 0.6) + 0.02 : 0.05;
    const hi = plan.dark ? 0.985 : (ls[9] ?? 0.55) - 0.02;
    let solved = solveTextBand(
      spec, plan, 10, bgs, plan.textTarget, band, lo, hi, ctx, ceilings);
    if (solved.ratioOnStep1 < band[0] - 0.05
      || solved.ratioOnStep1 > band[1] + 0.05) {
      // Monotonic bound kept text out of its band (bright solid):
      // band wins over the 10->11 boundary, retry with relaxed bounds.
      const relaxed = solveTextBand(
        spec, plan, 10, bgs, plan.textTarget, band,
        plan.dark ? 0.45 : 0.05, plan.dark ? 0.985 : 0.80, ctx, ceilings);
      const distance = (r: number): number =>
        r < band[0] ? band[0] - r : r > band[1] ? r - band[1] : 0;
      if (distance(relaxed.ratioOnStep1) < distance(solved.ratioOnStep1)) {
        solved = relaxed;
      }
    }
    ls[10] = solved.l;
  }

  // Step 12 (high-contrast text): band-solved on step 1, passing the
  // text target on steps 1-5; neutral 12 also on every family's
  // step 3. Bounds keep 11->12 strictly monotonic.
  if (!pin(12)) {
    const bgs = [at(0), at(1), at(2), at(3), at(4), ...backgrounds.crossStep3];
    const lo = plan.dark ? (ls[10] ?? 0.8) + 0.03 : 0.03;
    const hi = plan.dark ? 0.99 : (ls[10] ?? 0.5) - 0.03;
    ls[11] = solveTextBand(
      spec, plan, 11, bgs, plan.textTarget,
      TEXT_TARGET_BANDS[mode].step12, lo, hi, ctx, ceilings).l;
  }

  repairAdjacentSteps(spec, plan, mode, ls, ceilings, pin, backgrounds, ctx);

  return ls.map((l, i) => {
    const step = i + 1;
    const oklch = pin(step) ?? colorAt(spec, plan, i, l, ctx, ceilings);
    const out: StepColor = {
      step,
      role: STEP_ROLES[i] ?? `step-${step}`,
      oklch,
      hex: oklchToHex(oklch),
      inSrgb: inSrgb(oklch),
      inDisplayP3: inDisplayP3(oklch),
    };
    if (step === 9 || step === 10) out.onHex = oklchToHex(onSolidColor(oklch));
    return out;
  });
}

// ---------------------------------------------------------------------------
// Family resolution
// ---------------------------------------------------------------------------

function resolveConfig(config: SystemConfig): ResolvedConfig {
  return {
    seed: config.seed,
    familySeeds: { ...(config.familySeeds ?? {}) },
    harmony: config.harmony ?? 'analogous',
    neutralTemperature: config.neutralTemperature ?? 'cool',
    energy: clamp(config.energy ?? 1, 0.4, 1.5),
    gamut: config.gamut ?? 'srgb',
    pins: { ...(config.pins ?? {}) },
    locks: { ...(config.locks ?? {}) },
  };
}

function saturationRatio(seed: Oklch, cuspC: number): number {
  if (cuspC <= 0) return 0.18;
  return clamp(seed.c / cuspC, 0.18, 1);
}

function familySpecs(
  resolved: ResolvedConfig, seedOklch: Oklch,
): Record<FamilyName, FamilySpec> {
  const seedAchromatic = seedOklch.c < ACHROMATIC_CHROMA;
  // An achromatic seed has a powerless (null) hue. Brand families
  // become tinted neutrals around the neutral temperature instead of
  // inventing a red brand; semantic anchors keep their meanings.
  // seedHue falls back to the neutral hue and is only used on
  // chromatic paths.
  const neutralHue = resolved.neutralTemperature === 'warm'
    ? NEUTRAL_HUES.warm
    : NEUTRAL_HUES.cool;
  const seedHue = seedOklch.h ?? neutralHue;
  const [secondaryOffset, accentOffset] = HARMONY_OFFSETS[resolved.harmony];
  const seedRatio = saturationRatio(
    seedOklch, cuspFor(seedHue, resolved.gamut).c);
  const achromaticHue: Partial<Record<FamilyName, number>> = {
    primary: neutralHue,
    secondary: resolved.neutralTemperature === 'warm' ? NEUTRAL_HUES.cool : NEUTRAL_HUES.warm,
    accent: neutralHue,
  };
  const achromaticScale: Partial<Record<FamilyName, number>> = {
    primary: 1.5, secondary: 1.0, accent: 0.7,
  };

  const hueFor = (name: FamilyName): Partial<FamilySpec> & { hue: number; budget: number } => {
    const locked = resolved.familySeeds[name];
    if (locked !== undefined) {
      const parsed = parseOrThrow(locked, `familySeeds.${name}`);
      if (parsed.c < ACHROMATIC_CHROMA && name !== 'neutral') {
        return {
          hue: achromaticHue[name] ?? neutralHue, budget: 0,
          achromatic: true, neutralScale: achromaticScale[name] ?? 1,
          anchorL: parsed.l,
        };
      }
      return {
        hue: parsed.h ?? neutralHue,
        budget: saturationRatio(
          parsed,
          cuspFor(
            parsed.h ?? neutralHue,
            SEMANTIC_FAMILIES.includes(name) ? 'srgb' : resolved.gamut,
          ).c),
        anchorL: parsed.l,
      };
    }
    switch (name) {
      case 'primary':
        return seedAchromatic
          ? {
              hue: neutralHue, budget: 0, achromatic: true,
              neutralScale: achromaticScale.primary, anchorL: seedOklch.l,
            }
          : { hue: seedHue, budget: seedRatio, anchorL: seedOklch.l };
      case 'secondary':
        return seedAchromatic
          ? {
              hue: achromaticHue.secondary ?? neutralHue, budget: 0,
              achromatic: true, neutralScale: achromaticScale.secondary,
            }
          : {
              hue: normalizeHue(seedHue + secondaryOffset),
              budget: seedRatio * (resolved.harmony === 'mono' ? 0.55 : 0.85),
            };
      case 'accent':
        return seedAchromatic
          ? {
              hue: neutralHue, budget: 0, achromatic: true,
              neutralScale: achromaticScale.accent,
            }
          : {
              hue: normalizeHue(seedHue + accentOffset),
              budget: seedRatio * (resolved.harmony === 'mono' ? 1.1 : 1.0),
            };
      case 'neutral':
        return {
          hue: resolved.neutralTemperature === 'brand' && !seedAchromatic
            ? seedHue
            : neutralHue,
          budget: 0,
        };
      default: {
        // Semantic anchors are reserved; a nearby chromatic seed may nudge
        // them by at most 5 degrees toward itself (proximity-weighted, so
        // a distant seed leaves the meaning zone untouched). An
        // achromatic seed has no hue and never nudges.
        const anchor = SEMANTIC_ANCHORS[name];
        if (seedAchromatic) return { hue: anchor, budget: 0.92 };
        const diff = angleDiff(anchor, seedHue);
        const shift =
          clamp(diff * 0.08, -5, 5) * Math.max(0, 1 - Math.abs(diff) / 90);
        return { hue: normalizeHue(anchor + shift), budget: 0.92 };
      }
    }
  };

  const specs = {} as Record<FamilyName, FamilySpec>;
  for (const name of FAMILIES) {
    const partial = hueFor(name);
    specs[name] = {
      name,
      hue: partial.hue,
      budget: partial.budget,
      // Semantic cusp is sRGB even in P3 authoring (see chromaAt).
      cusp: cuspFor(
        partial.hue,
        SEMANTIC_FAMILIES.includes(name) ? 'srgb' : resolved.gamut),
      neutral: name === 'neutral',
      semantic: SEMANTIC_FAMILIES.includes(name),
      ...(partial.achromatic ? { achromatic: true } : {}),
      ...(partial.neutralScale !== undefined
        ? { neutralScale: partial.neutralScale } : {}),
      ...(partial.anchorL !== undefined ? { anchorL: partial.anchorL } : {}),
    };
  }
  return specs;
}

// ---------------------------------------------------------------------------
// Collisions: brand families vs reserved semantic meanings
// ---------------------------------------------------------------------------

const COLLISION_DELTA_H = 15;
const COLLISION_DELTA_E = 0.14;

function detectCollisions(
  resolved: ResolvedConfig,
  specs: Record<FamilyName, FamilySpec>,
  light: Record<FamilyName, StepColor[]>,
  seedOklch: Oklch,
): Collision[] {
  const collisions: Collision[] = [];
  for (const brand of BRAND_FAMILIES) {
    for (const semantic of SEMANTIC_FAMILIES) {
      const deltaH = Math.abs(angleDiff(specs[semantic].hue, specs[brand].hue));
      const brandSolid = light[brand][8]?.oklch;
      const semanticSolid = light[semantic][8]?.oklch;
      if (!brandSolid || !semanticSolid) continue;
      const deltaE = deltaEOK(gamutMapSrgb(brandSolid), gamutMapSrgb(semanticSolid));
      if (deltaH > COLLISION_DELTA_H || deltaE > COLLISION_DELTA_E) continue;

      // Smallest-change fix: shift the brand hue away from the semantic
      // anchor (never move the anchor, never override locks/pins).
      const sign = angleDiff(specs[semantic].hue, specs[brand].hue) >= 0 ? 1 : -1;
      const shiftedHue = normalizeHue(specs[semantic].hue + sign * 24);
      const brandLocked = resolved.familySeeds[brand] !== undefined;
      let fix: Collision['fix'];
      if (brand === 'primary' && !resolved.locks.seed && !brandLocked) {
        fix = {
          description: `Shift the seed hue to ${Math.round(shiftedHue)}° so primary clears the ${semantic} meaning zone.`,
          patch: { seed: oklchToHex({ l: seedOklch.l, c: seedOklch.c, h: shiftedHue }) },
        };
      } else if (brand !== 'primary' && !brandLocked) {
        fix = {
          description: `Pin ${brand} to hue ${Math.round(shiftedHue)}° via familySeeds so it clears the ${semantic} meaning zone.`,
          patch: {
            familySeeds: {
              ...resolved.familySeeds,
              [brand]: oklchToHex({ l: brandSolid.l, c: brandSolid.c, h: shiftedHue }),
            },
          },
        };
      } else if (!resolved.locks.energy) {
        fix = {
          description: `${brand} hue is locked near ${semantic}; reduce energy so chroma separates them, and never rely on color alone for ${semantic}.`,
          patch: { energy: Math.max(0.4, resolved.energy * 0.7) },
        };
      } else {
        fix = {
          description: `${brand} hue and energy are locked near ${semantic}; separate them manually or always pair ${semantic} with an icon/label.`,
          patch: {},
        };
      }
      collisions.push({ brand, semantic, deltaH, deltaE, fix });
    }
  }
  return collisions;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

const categoricalCache = new Map<string, { light: CategoricalPalette; dark: CategoricalPalette }>();

function categoricalFor(seedHue: number | undefined): {
  light: CategoricalPalette; dark: CategoricalPalette;
} {
  // Cache key is the rounded hue, so the palette is also computed at the
  // rounded hue: otherwise the result depended on which exact hue in
  // the degree bucket happened to be asked first (call-order dependent).
  const rounded = seedHue === undefined ? undefined : Math.round(seedHue) % 360;
  const key = rounded === undefined ? 'achromatic' : String(rounded);
  let hit = categoricalCache.get(key);
  if (!hit) {
    hit = {
      light: categoricalPalette({ count: 7, mode: 'light', seedHue: rounded }),
      dark: categoricalPalette({ count: 7, mode: 'dark', seedHue: rounded }),
    };
    if (categoricalCache.size > 720) categoricalCache.clear();
    categoricalCache.set(key, hit);
  }
  return hit;
}

export function buildSystem(config: SystemConfig): ColorSystem {
  validateSystemConfig(config);
  const resolved = resolveConfig(config);
  const seedOklch = parseOrThrow(resolved.seed, 'seed');

  const pins = new Map<string, Oklch>();
  for (const [key, value] of Object.entries(resolved.pins)) {
    const match = /^([a-z]+)-(\d{1,2})$/.exec(key);
    const family = match?.[1] as FamilyName | undefined;
    const step = match ? Number(match[2]) : NaN;
    if (!family || !FAMILIES.includes(family) || step < 1 || step > 12) {
      throw new Error(
        `Invalid pin key ${JSON.stringify(key)}; expected "family-step" with step 1..12`,
      );
    }
    pins.set(key, parseOrThrow(value, `pin ${key}`, true));
  }

  const specs = familySpecs(resolved, seedOklch);
  const ctx: BuildContext = {
    energy: resolved.energy,
    gamut: resolved.gamut,
    neutralBaseChroma:
      (resolved.neutralTemperature === 'brand' ? 0.02 : 0.014) *
      Math.min(resolved.energy, 1.2),
    pins,
    colorCache: new Map(),
  };

  const modes = {} as Record<ModeKey, Record<FamilyName, StepColor[]>>;
  for (const mode of MODES) {
    const families = {} as Record<FamilyName, StepColor[]>;
    const plan = MODE_PLANS[mode];
    // Neutral surfaces are ladder/pin colors (steps 1-2 never repair),
    // so the primary focus ring can be solved against them before the
    // neutral ramp itself is built.
    const neutralSurface = (stepIndex: number): Oklch =>
      pins.get(`neutral-${stepIndex + 1}`)
      ?? colorAt(specs.neutral, plan, stepIndex, plan.ladder[stepIndex] ?? 0.5, ctx);
    const focusSurfaces = [neutralSurface(0), neutralSurface(1)];
    // Chromatic families first: neutral text must also pass on their step 3.
    for (const name of FAMILIES) {
      if (name === 'neutral') continue;
      families[name] = buildRamp(specs[name], mode, ctx, {
        crossStep3: [],
        focusSurfaces: name === 'primary' ? focusSurfaces : [],
      });
    }
    const crossStep3 = FAMILIES.filter((n) => n !== 'neutral')
      .map((n) => families[n][2]?.oklch)
      .filter((c): c is Oklch => c !== undefined);
    families.neutral = buildRamp(specs.neutral, mode, ctx, {
      crossStep3,
      focusSurfaces: [],
    });
    modes[mode] = families;
  }

  const cusp = {} as Record<FamilyName, { l: number; c: number; h: number }>;
  for (const name of FAMILIES) cusp[name] = specs[name].cusp;

  return {
    config: resolved,
    modes,
    meta: {
      cusp,
      collisions: detectCollisions(resolved, specs, modes.light, seedOklch),
      seedOklch,
      categorical: categoricalFor(
        seedOklch.c < ACHROMATIC_CHROMA ? undefined : specs.primary.hue),
    },
  };
}

// ---------------------------------------------------------------------------
// Reproduce code: base64url, versioned JSON
// ---------------------------------------------------------------------------

const CODE_PREFIX = 'cse1.';

function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(text: string): string {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Encode a config as a reproduce code: `cse1.` + base64url(versioned JSON). */
export function encodeConfig(config: SystemConfig): string {
  validateSystemConfig(config);
  return CODE_PREFIX + base64UrlEncode(JSON.stringify({ v: 1, config }));
}

export function decodeConfig(code: string): SystemConfig {
  const body = code.startsWith(CODE_PREFIX) ? code.slice(CODE_PREFIX.length) : code;
  let parsed: unknown;
  try {
    parsed = JSON.parse(base64UrlDecode(body));
  } catch {
    throw new Error('Invalid reproduce code: not base64url JSON');
  }
  const record = parsed as { v?: unknown; config?: unknown };
  if (record.v !== 1 || typeof record.config !== 'object' || record.config === null) {
    throw new Error('Invalid reproduce code: unsupported version or missing config');
  }
  try {
    return validateSystemConfig(record.config);
  } catch (error) {
    throw new Error(
      `Invalid reproduce code: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

// ---------------------------------------------------------------------------
// Deterministic randomize
// ---------------------------------------------------------------------------

const HARMONY_CHOICES: readonly Harmony[] = [
  'analogous', 'complementary', 'split', 'triadic', 'tetradic', 'mono',
];
const NEUTRAL_CHOICES: readonly NeutralTemperature[] = ['cool', 'warm', 'brand'];

/**
 * Deterministic random config from a code string (mulberry32 seeded by
 * hashSeed(code)): the same code always reproduces the same config.
 * Locked fields are copied from `current`; pins, familySeeds and gamut
 * are preserved. The returned `code` is the reproduce code for the
 * resulting config (decodeConfig / randomConfig both reproduce it).
 * With no code, a fresh one is generated and returned via the config code.
 */
export function randomConfig(
  code: string = '',
  locks: SystemLocks = {},
  current?: SystemConfig,
): { config: SystemConfig; code: string } {
  const mergedLocks: SystemLocks = { ...(current?.locks ?? {}), ...locks };

  const applyLocks = (config: SystemConfig): SystemConfig => {
    const out: SystemConfig = { ...config, locks: mergedLocks };
    if (current) {
      if (mergedLocks.seed) out.seed = current.seed;
      if (mergedLocks.harmony && current.harmony) out.harmony = current.harmony;
      if (mergedLocks.neutralTemperature && current.neutralTemperature) {
        out.neutralTemperature = current.neutralTemperature;
      }
      if (mergedLocks.energy && current.energy !== undefined) out.energy = current.energy;
      if (current.familySeeds) out.familySeeds = { ...current.familySeeds };
      if (current.pins) out.pins = { ...current.pins };
      if (current.gamut) out.gamut = current.gamut;
    }
    return out;
  };

  // A reproduce code reproduces its config exactly (locks still applied).
  if (code.startsWith(CODE_PREFIX)) {
    const config = applyLocks(decodeConfig(code));
    return { config, code: encodeConfig(config) };
  }

  const seedString = code ||
    Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  const rand = mulberry32(hashSeed(seedString));
  const seed: Oklch = { l: 0.5 + rand() * 0.18, c: 0.1 + rand() * 0.12, h: rand() * 360 };
  const generated: SystemConfig = {
    seed: oklchToHex(seed),
    harmony: HARMONY_CHOICES[Math.floor(rand() * HARMONY_CHOICES.length)] ?? 'analogous',
    neutralTemperature:
      NEUTRAL_CHOICES[Math.floor(rand() * NEUTRAL_CHOICES.length)] ?? 'cool',
    energy: Math.round((0.7 + rand() * 0.6) * 100) / 100,
  };
  const config = applyLocks(generated);
  return { config, code: encodeConfig(config) };
}
