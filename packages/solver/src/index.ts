/**
 * @cse/solver — seed(s) + constraints -> solved color system.
 *
 * Hue-aware ramps: each family's chroma bell is normalized to that hue's
 * sRGB gamut cusp (found by scanning maxChroma over lightness), so yellow
 * peaks light and blue peaks dark instead of one fixed curve copied across
 * hues (BLUEPRINT gap 1). Lightness ladders are strictly monotonic per mode
 * (light descending, dark ascending); the solid step is therefore capped
 * below the strong-border step in light mode and bright hues (yellow,
 * warning, success) get a dark on-solid color rather than breaking the
 * ladder. Dark is re-authored per hue (solid L moved toward the cusp,
 * chroma scaled by the cusp ratio, tinted near-black surfaces, text below
 * pure white); high-contrast modes push text/border targets apart.
 *
 * Contrast repair by construction: steps 8/11/12 and on-solid are adjusted
 * in L only (hue held) until the declared contracts (validator package)
 * pass on the rendered, gamut-mapped color, for any seed. Pins are exact
 * and never moved; a pin that breaks a contract is the validator's to
 * report, not the solver's to override.
 */
import {
  categoricalPalette,
  contrastRatio,
  deltaEOK,
  gamutMapSrgb,
  hashSeed,
  inDisplayP3,
  inSrgb,
  maxChroma,
  mulberry32,
  normalizeHue,
  oklchToHex,
  parseColor,
} from '@cse/core';
import type { CategoricalPalette, Gamut, Oklch } from '@cse/core';
export type { CategoricalPalette } from '@cse/core';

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
    /** Per-hue sRGB gamut cusp: lightness/chroma of maximum chroma. */
    cusp: Record<FamilyName, { l: number; c: number; h: number }>;
    collisions: Collision[];
    seedOklch: Oklch;
    /** Data-viz categorical series (8) per background, CVD-checked. */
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

/** Radix-style step jobs: 1-2 bg, 3-5 component, 6-8 border, 9-10 solid, 11-12 text. */
export const STEP_ROLES: readonly string[] = [
  'app-background', 'subtle-background', 'component-background',
  'component-hover', 'component-active', 'subtle-border', 'border',
  'strong-border', 'solid', 'solid-hover', 'low-contrast-text',
  'high-contrast-text',
];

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
  const out: Oklch = { l: parsed.l, c: Math.max(0, parsed.c), h: normalizeHue(parsed.h) };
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

const cuspCache = new Map<number, { l: number; c: number; h: number }>();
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

/** Scan lightness for the maximum in-sRGB chroma at this hue. */
function findCusp(hue: number): { l: number; c: number; h: number } {
  const h = normalizeHue(hue);
  const cacheKey = Math.round(h);
  const hit = cuspCache.get(cacheKey);
  if (hit) return { ...hit, h };
  let bestL = 0.5;
  let bestC = -1;
  for (let l = 0.02; l <= 0.981; l += 0.01) {
    const c = cappedMaxChroma(l, h, 'srgb');
    if (c > bestC) { bestC = c; bestL = l; }
  }
  for (let l = bestL - 0.01; l <= bestL + 0.0101; l += 0.002) {
    if (l <= 0 || l >= 1) continue;
    const c = cappedMaxChroma(l, h, 'srgb');
    if (c > bestC) { bestC = c; bestL = l; }
  }
  const cusp = { l: bestL, c: bestC, h };
  cuspCache.set(cacheKey, cusp);
  return cusp;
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
  /** Seed was achromatic: this family is a tinted neutral, never a hue. */
  achromatic?: boolean;
  /** Neutral-chroma multiplier distinguishing achromatic brand families. */
  neutralScale?: number;
  /** Seed lightness anchoring the solid step (primary / familySeeds). */
  anchorL?: number;
}

/**
 * Chroma bell as a fraction of cusp chroma per step. The bell shape is
 * shared, but its scale is the per-hue cusp and every step is additionally
 * capped by the true gamut boundary at that step's lightness — so the
 * realized curve differs per hue (yellow's chroma lives at high L, blue's
 * at low L) rather than being one fixed curve.
 */
const BELL_LIGHT: readonly number[] = [
  0.05, 0.07, 0.11, 0.15, 0.19, 0.26, 0.34, 0.48, 0.95, 1.0, 0.5, 0.36,
];
const BELL_DARK: readonly number[] = [
  0.1, 0.12, 0.16, 0.2, 0.24, 0.3, 0.38, 0.5, 0.92, 0.98, 0.42, 0.3,
];
/** Neutral chroma shape (absolute chroma = base * shape). */
const NEUTRAL_SHAPE: readonly number[] = [
  0.5, 0.6, 0.8, 0.9, 1, 1, 1, 1, 1.25, 1.25, 0.9, 0.7,
];

interface ModePlan {
  dark: boolean;
  highContrast: boolean;
  /** Base lightness for steps 1..8, 11, 12 (solid/hover derived per hue). */
  ladder: readonly number[];
  bell: readonly number[];
  textTarget: number;
  borderTarget: number;
}

const MODE_PLANS: Record<ModeKey, ModePlan> = {
  light: {
    dark: false, highContrast: false,
    ladder: [0.99, 0.972, 0.948, 0.922, 0.895, 0.858, 0.805, 0.72, 0, 0, 0.5, 0.33],
    bell: BELL_LIGHT, textTarget: 4.5, borderTarget: 3.0,
  },
  'light-high-contrast': {
    dark: false, highContrast: true,
    ladder: [0.995, 0.982, 0.962, 0.94, 0.915, 0.85, 0.74, 0.6, 0, 0, 0.42, 0.24],
    bell: BELL_LIGHT, textTarget: 7.0, borderTarget: 4.5,
  },
  dark: {
    dark: true, highContrast: false,
    ladder: [0.128, 0.148, 0.178, 0.205, 0.232, 0.275, 0.35, 0.46, 0, 0, 0.805, 0.925],
    bell: BELL_DARK, textTarget: 4.5, borderTarget: 3.0,
  },
  'dark-high-contrast': {
    dark: true, highContrast: true,
    ladder: [0.085, 0.105, 0.14, 0.17, 0.2, 0.26, 0.36, 0.5, 0, 0, 0.87, 0.965],
    bell: BELL_DARK, textTarget: 7.0, borderTarget: 4.5,
  },
};

interface BuildContext {
  energy: number;
  gamut: Gamut;
  neutralBaseChroma: number;
  pins: Map<string, Oklch>;
}

function chromaAt(
  spec: FamilySpec, plan: ModePlan, stepIndex: number, l: number, ctx: BuildContext,
): number {
  const cap = cappedMaxChroma(l, spec.hue, ctx.gamut) * 0.98;
  if (spec.neutral || spec.achromatic) {
    const shape = NEUTRAL_SHAPE[stepIndex] ?? 1;
    return Math.min(ctx.neutralBaseChroma * (spec.neutralScale ?? 1) * shape, cap);
  }
  let c = spec.cusp.c * (plan.bell[stepIndex] ?? 0.5) * spec.budget * ctx.energy;
  // Dark surfaces are tinted, not saturated: cap absolute chroma on steps 1-3.
  if (plan.dark && stepIndex < 3) c = Math.min(c, 0.04);
  return Math.min(c, cap);
}

function colorAt(
  spec: FamilySpec, plan: ModePlan, stepIndex: number, l: number, ctx: BuildContext,
): Oklch {
  return { l, c: chromaAt(spec, plan, stepIndex, l, ctx), h: spec.hue };
}

/**
 * Contrast measured on the rendered hex exactly as shipped (gamut-mapped
 * and 8-bit quantized), matching the validator. Measuring the unquantized
 * OKLCH let a repaired border land at 4.498:1 against a 4.5 threshold.
 */
function renderedContrast(fg: Oklch, bg: Oklch): number {
  return contrastRatio(oklchToHex(fg), oklchToHex(bg));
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
  ctx: BuildContext,
): number {
  const goal = target + 0.04; // margin absorbs hex quantization
  const passes = (l: number): boolean => {
    const fg = colorAt(spec, plan, stepIndex, l, ctx);
    return backgrounds.every((bg) => renderedContrast(fg, bg) >= goal);
  };
  const start = clamp(baseL, lo, hi);
  if (passes(start)) return start;
  for (let d = 0.002; d <= 1; d += 0.002) {
    const down = start - d;
    const up = start + d;
    const downOk = down >= lo && passes(down);
    const upOk = up <= hi && passes(up);
    if (downOk && upOk) return plan.dark ? up : down;
    if (downOk) return down;
    if (upOk) return up;
    if (down < lo && up > hi) break;
  }
  // No L in bounds passes (e.g. contradictory pins): return the bound that
  // measures best; the validator reports the failure honestly.
  const score = (l: number): number =>
    Math.min(...backgrounds.map((bg) =>
      renderedContrast(colorAt(spec, plan, stepIndex, l, ctx), bg)));
  return score(lo) >= score(hi) ? lo : hi;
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

function buildRamp(
  spec: FamilySpec, mode: ModeKey, ctx: BuildContext,
  crossTextBackgrounds: readonly Oklch[],
): StepColor[] {
  const plan = MODE_PLANS[mode];
  const pin = (step: number): Oklch | undefined => ctx.pins.get(`${spec.name}-${step}`);
  const ls: number[] = [...plan.ladder];

  // Solid lightness moves toward the hue's cusp, bounded so the ladder
  // stays strictly monotonic and on-solid contrast remains reachable.
  const cuspSolid = spec.neutral || spec.achromatic
    ? plan.dark
      ? (plan.highContrast ? 0.68 : 0.64)
      : (plan.highContrast ? 0.48 : 0.55)
    : plan.dark
      ? clamp(spec.cusp.l, plan.highContrast ? 0.62 : 0.55, 0.72)
      : clamp(spec.cusp.l, plan.highContrast ? 0.46 : 0.52, plan.highContrast ? 0.5 : 0.62);
  // Seed lightness anchors the solid: a dark seed gets a deeper solid, a
  // light seed a brighter one, pulled 45% of the way within mode bounds
  // that keep the ladder and on-solid contrast reachable.
  const solidBase = spec.anchorL === undefined
    ? cuspSolid
    : cuspSolid + (clamp(
        spec.anchorL,
        plan.dark ? 0.5 : 0.44,
        plan.dark ? 0.76 : (plan.highContrast ? 0.6 : 0.68),
      ) - cuspSolid) * 0.45;
  ls[8] = solidBase;
  ls[9] = solidBase + (plan.dark ? 0.032 : -0.032);

  const at = (stepIndex: number): Oklch =>
    pin(stepIndex + 1) ?? colorAt(spec, plan, stepIndex, ls[stepIndex] ?? 0.5, ctx);

  // Step 8 (strong border): 3:1 non-text on steps 1-2 (4.5 in HC).
  // Neutral step 8 also carries disabled text on step 3, so the solver
  // holds it to a legibility target there too (validator: warning only).
  if (!pin(8)) {
    const bgs = [at(0), at(1)];
    if (spec.neutral || spec.achromatic) bgs.push(at(2));
    // Bounds are wide: green/yellow borders must darken past the initial
    // solid lightness to reach 3:1, and the solid is pulled after them
    // below to restore monotonicity.
    const lo = plan.dark ? (ls[6] ?? 0.3) + 0.02 : 0.48;
    const hi = plan.dark ? 0.82 : 0.92;
    ls[7] = repairLightness(spec, plan, 7, ls[7] ?? 0.7, bgs, plan.borderTarget, lo, hi, ctx);
    // If the border had to move past the solid, pull the solid with it so
    // monotonicity survives (solid chroma re-derives from the bell/cap).
    if (!pin(9)) {
      if (!plan.dark && (ls[8] ?? 0) > (ls[7] ?? 0) - 0.02) {
        ls[8] = Math.max(0.44, (ls[7] ?? 0) - 0.02);
        ls[9] = (ls[8] ?? 0) - 0.032;
      }
      if (plan.dark && (ls[8] ?? 0) < (ls[7] ?? 0) + 0.02) {
        ls[8] = Math.min(0.76, (ls[7] ?? 0) + 0.02);
        ls[9] = (ls[8] ?? 0) + 0.032;
      }
    }
  }

  // Step 11 (low-contrast text): 4.5 on steps 1-2; neutral 11 also on
  // every family's step 3 (soft tint surface), passed in by the caller.
  if (!pin(11)) {
    const bgs = [at(0), at(1), ...crossTextBackgrounds];
    const lo = plan.dark ? (ls[9] ?? 0.6) + 0.02 : 0.05;
    const hi = plan.dark ? 0.985 : (ls[9] ?? 0.55) - 0.02;
    ls[10] = repairLightness(spec, plan, 10, ls[10] ?? 0.5, bgs, plan.textTarget, lo, hi, ctx);
  }

  // Step 12 (high-contrast text): 4.5 on steps 1-5; neutral 12 also on
  // every family's step 3.
  if (!pin(12)) {
    const bgs = [at(0), at(1), at(2), at(3), at(4), ...crossTextBackgrounds];
    const lo = plan.dark ? (ls[10] ?? 0.8) + 0.03 : 0.03;
    const hi = plan.dark ? 0.99 : (ls[10] ?? 0.5) - 0.03;
    ls[11] = repairLightness(spec, plan, 11, ls[11] ?? 0.33, bgs, plan.textTarget, lo, hi, ctx);
  }

  return ls.map((l, i) => {
    const step = i + 1;
    const oklch = pin(step) ?? colorAt(spec, plan, i, l, ctx);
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
  const seedHue = seedOklch.h;
  const seedAchromatic = seedOklch.c < ACHROMATIC_CHROMA;
  const [secondaryOffset, accentOffset] = HARMONY_OFFSETS[resolved.harmony];
  const seedRatio = saturationRatio(seedOklch, findCusp(seedHue).c);
  // An achromatic seed has no hue (parse reports 0 = red). Brand families
  // become tinted neutrals around the neutral temperature instead of
  // inventing a red brand; semantic anchors keep their meanings.
  const neutralHue = resolved.neutralTemperature === 'warm'
    ? NEUTRAL_HUES.warm
    : NEUTRAL_HUES.cool;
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
        hue: parsed.h,
        budget: saturationRatio(parsed, findCusp(parsed.h).c),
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
      cusp: findCusp(partial.hue),
      neutral: name === 'neutral',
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
  const key = seedHue === undefined ? 'achromatic' : String(Math.round(seedHue));
  let hit = categoricalCache.get(key);
  if (!hit) {
    hit = {
      light: categoricalPalette({ count: 8, mode: 'light', seedHue }),
      dark: categoricalPalette({ count: 8, mode: 'dark', seedHue }),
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
  };

  const modes = {} as Record<ModeKey, Record<FamilyName, StepColor[]>>;
  for (const mode of MODES) {
    const families = {} as Record<FamilyName, StepColor[]>;
    // Chromatic families first: neutral text must also pass on their step 3.
    for (const name of FAMILIES) {
      if (name === 'neutral') continue;
      families[name] = buildRamp(specs[name], mode, ctx, []);
    }
    const crossBackgrounds = FAMILIES.filter((n) => n !== 'neutral')
      .map((n) => families[n][2]?.oklch)
      .filter((c): c is Oklch => c !== undefined);
    families.neutral = buildRamp(specs.neutral, mode, ctx, crossBackgrounds);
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
