/**
 * Multi-seed brand colors: up to three brand seeds with fixed jobs —
 * primary (main action), secondary (support), accent/tertiary
 * (highlight, kept under 10% of the surface). Semantic families
 * (success/warning/danger/info) are never brand roles; they keep
 * their reserved meaning zones and a brand seed that lands in one is
 * reported, never silently accepted.
 *
 * What is law vs heuristic, stated plainly:
 * - WCAG 2.2 contrast ratios are normative (4.5:1 normal text,
 *   3:1 large text / essential non-text). Measured here on the
 *   rendered, gamut-mapped hex, never rounded up.
 * - Harmony angles (analogous ±30°, complementary 180°, triadic
 *   120°/240°), the 60-30-10 proportion guardrail (UI surfaces
 *   usually land nearer 80-15-5), "max 3 brand seeds" and the
 *   hue-clash thresholds below are design heuristics with a long
 *   track record, not laws of perception. They warn; they do not
 *   block. The pair graph in the validator remains the gate.
 * - deltaEOK ~0.02 is about one just-noticeable difference
 *   (CSS Color 4); the clash floor reuses the solver's collision
 *   constants (deltaH <= 15° and deltaEOK <= 0.14).
 */
import {
  contrastRatio, deltaEOK, maxChroma, normalizeHue, oklchToHex, parseColor,
} from '../core/index.js';
import type { Oklch } from '../core/index.js';

export type BrandRole = 'primary' | 'secondary' | 'accent';
export type BrandHarmonyKind = 'analogous' | 'complementary' | 'triadic';
export type SemanticFamily = 'success' | 'warning' | 'danger' | 'info';

/** Reserved semantic hue zones (OKLCH degrees). One home: here. */
export const SEMANTIC_ANCHORS: Record<SemanticFamily, number> = {
  danger: 27, warning: 80, success: 150, info: 217,
};

/** Recommended maximum. A 4th seed has no family to own, so the
 *  studio stops at 3 with a warning; analyzeBrandSeeds warns too. */
export const MAX_RECOMMENDED_BRAND_SEEDS = 3;

export const BRAND_ROLE_INFO: Record<
  BrandRole, { label: string; job: string; maxShareUi: number }
> = {
  primary: {
    label: 'Primary',
    job: 'Main action — the one button/link color users learn first.',
    maxShareUi: 15,
  },
  secondary: {
    label: 'Secondary',
    job: 'Support — secondary actions, selected states, quiet emphasis.',
    maxShareUi: 10,
  },
  accent: {
    label: 'Accent / tertiary',
    job: 'Highlight only — badges, moments, one focal point. Keep under 10% of the surface (about 5% in UI).',
    maxShareUi: 5,
  },
};

/**
 * Hue offsets from the primary seed when suggesting a new seed.
 * Analogous neighbours sit ±30° away; complementary is the opposite
 * hue (180°) with the accent as an analogous neighbour so the third
 * color supports instead of starting a second fight; triadic splits
 * the wheel into thirds (120° / 240°).
 */
export const BRAND_HARMONY_OFFSETS: Record<
  BrandHarmonyKind, Record<'secondary' | 'accent', number>
> = {
  analogous: { secondary: 30, accent: -30 },
  complementary: { secondary: 180, accent: 30 },
  triadic: { secondary: 120, accent: 240 },
};

/** Chroma below this is achromatic (~1 JND); hue is powerless. */
const ACHROMATIC_CHROMA = 0.02;
/** Same constants as solver collision detection, on purpose. */
const CLASH_DELTA_H = 15;
const CLASH_DELTA_E = 0.14;
const CLOSE_DELTA_H = 25;

export interface BrandSeedInput {
  role: BrandRole;
  /** Hex or oklch() string, same grammar as SystemConfig.seed. */
  color: string;
}

export interface BrandSeedFix {
  action:
    | 'reduce-chroma' | 'shift-hue' | 'darken' | 'lighten'
    | 'shrink-role' | 'remove-seed' | 'neutral-between'
    | 'use-dark-label';
  description: string;
  /** Role the fix applies to, when it targets one seed. */
  role?: BrandRole;
  /** Suggested replacement color (rendered hex), when computable. */
  color?: string;
}

export interface BrandSeedIssue {
  id: string;
  kind:
    | 'count' | 'duplicate-role' | 'missing-primary' | 'hue-clash'
    | 'close-hues' | 'semantic-clash' | 'contrast' | 'vibration'
    | 'achromatic';
  severity: 'warning' | 'error';
  roles: BrandRole[];
  message: string;
  /** The numbers behind the verdict — never a bare opinion. */
  measured: Record<string, number>;
  suggestions: BrandSeedFix[];
}

export interface ResolvedBrandSeed {
  role: BrandRole;
  input: string;
  hex: string;
  oklch: Oklch;
  /** Null when achromatic (powerless hue), never invented as 0. */
  hue: number | null;
  chroma: number;
  lightness: number;
  achromatic: boolean;
  /** Seed as text/mark on a light surface (default #ffffff). */
  contrastOnLight: number;
  /** Seed as text/mark on a dark surface (default #111111). */
  contrastOnDark: number;
  /** White label text on the seed solid. */
  whiteLabelContrast: number;
  /** Near-black label text on the seed solid. */
  blackLabelContrast: number;
  bestLabel: 'white' | 'black';
}

export interface BrandSeedPair {
  a: BrandRole;
  b: BrandRole;
  /** Absolute hue distance in degrees; null if either is achromatic. */
  deltaH: number | null;
  deltaE: number;
  /** WCAG ratio between the two solids (adjacent-use check). */
  contrast: number;
  deltaL: number;
  relation:
    | 'near-duplicate' | 'analogous' | 'complementary' | 'triadic'
    | 'unrelated' | 'achromatic';
  status: 'ok' | 'warning' | 'error';
}

export interface ProportionSegment {
  key: 'neutral' | 'support' | 'highlight' | 'primary' | 'secondary' | 'accent';
  label: string;
  percent: number;
  role: BrandRole | 'neutral';
  /** Ramp step the studio paints this segment with. */
  step: number;
}

export interface BrandSeedAnalysis {
  seeds: ResolvedBrandSeed[];
  pairs: BrandSeedPair[];
  issues: BrandSeedIssue[];
  /** True when no error-severity issue exists (warnings may remain). */
  ok: boolean;
  proportion: {
    /** 60 dominant neutral / 30 support / 10 highlight. */
    classic: ProportionSegment[];
    /** UI reality: 80 neutral / 15 brand / 5 accent highlight. */
    ui: ProportionSegment[];
  };
  neutral: {
    /** Primary hue the grey is tinted toward; null if achromatic. */
    hue: number | null;
    /** Low chroma: a tinted grey, not a fourth brand color. */
    chroma: number;
    lightHex: string;
    darkHex: string;
    description: string;
  };
  semanticNote: string;
}

const clamp = (v: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, v));
const round2 = (v: number): number => Math.round(v * 100) / 100;
const round4 = (v: number): number => Math.round(v * 10000) / 10000;

/** Smallest angular distance: min(|a-b|, 360-|a-b|), in [0, 180]. */
export function hueDistance(a: number, b: number): number {
  const d = Math.abs(normalizeHue(a) - normalizeHue(b)) % 360;
  return d > 180 ? 360 - d : d;
}

function parseSeedOrThrow(input: string, role: BrandRole): Oklch {
  const parsed = parseColor(input);
  if (!parsed) {
    throw new Error(
      `Invalid brand seed color for ${role}: ${JSON.stringify(input)}`);
  }
  if (parsed.alpha !== undefined && parsed.alpha < 1) {
    throw new Error(
      `Invalid brand seed color for ${role} ${JSON.stringify(input)}: ` +
      `alpha ${parsed.alpha} is not supported; composite it over its ` +
      'background first.');
  }
  return {
    l: parsed.l,
    c: Math.max(0, parsed.c),
    h: parsed.h === null ? null : normalizeHue(parsed.h),
  };
}

/**
 * Suggest a secondary/accent seed from the primary: same lightness
 * and chroma budget, hue rotated by the harmony offset. Returns the
 * rendered (gamut-mapped) hex. An achromatic primary has no hue to
 * rotate, so the suggestion is a deeper tinted grey instead of an
 * invented red.
 */
export function suggestBrandSeed(
  primaryColor: string,
  role: 'secondary' | 'accent',
  kind: BrandHarmonyKind = 'analogous',
): string {
  const primary = parseSeedOrThrow(primaryColor, 'primary');
  if (primary.h === null || primary.c < ACHROMATIC_CHROMA) {
    return oklchToHex({
      l: clamp(primary.l + (role === 'accent' ? -0.18 : -0.1), 0.08, 0.95),
      c: primary.c,
      h: primary.h,
    });
  }
  return hexAtExactHue({
    l: primary.l,
    c: primary.c,
    h: normalizeHue(primary.h + BRAND_HARMONY_OFFSETS[kind][role]),
  });
}


/**
 * Rendered hex at an exact hue: chroma is capped to the sRGB gamut
 * boundary at that lightness/hue first, because gamut-mapping an
 * out-of-gamut color can drift the rendered hue several degrees
 * (measured 5.5° for a saturated blue rotated -30°) and a harmony
 * suggestion that misses its angle is a false claim.
 */
function hexAtExactHue(color: Oklch): string {
  if (color.h === null) return oklchToHex(color);
  const cap = maxChroma(color.l, color.h, 'srgb') * 0.98;
  return oklchToHex({ ...color, c: Math.min(color.c, cap) });
}

/** Darken (hue held) until white text / light-surface text passes. */
function darkenForContrast(seed: Oklch, target = 4.5): string {
  let lo = 0.02;
  let hi = seed.l;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const hex = oklchToHex({ ...seed, l: mid });
    if (contrastRatio('#ffffff', hex) >= target) lo = mid;
    else hi = mid;
  }
  return oklchToHex({ ...seed, l: lo });
}

/** Lighten (hue held) until the seed reads on a dark surface. */
function lightenForContrast(seed: Oklch, target = 4.5): string {
  let lo = seed.l;
  let hi = 0.99;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const hex = oklchToHex({ ...seed, l: mid });
    if (contrastRatio(hex, '#111111') >= target) hi = mid;
    else lo = mid;
  }
  return oklchToHex({ ...seed, l: hi });
}

function relationFor(
  deltaH: number | null, deltaE: number,
): BrandSeedPair['relation'] {
  if (deltaH === null) return 'achromatic';
  if (deltaH <= CLASH_DELTA_H && deltaE <= CLASH_DELTA_E) return 'near-duplicate';
  if (deltaH <= 45) return 'analogous';
  if (Math.abs(deltaH - 120) <= 20) return 'triadic';
  if (deltaH >= 160) return 'complementary';
  return 'unrelated';
}

function proportionFor(
  roles: ReadonlySet<BrandRole>,
): BrandSeedAnalysis['proportion'] {
  const supportRole: BrandRole = roles.has('secondary') ? 'secondary' : 'primary';
  const highlightRole: BrandRole = roles.has('accent') ? 'accent' : 'primary';
  const classic: ProportionSegment[] = [
    { key: 'neutral', label: 'Neutral surface (dominant)', percent: 60, role: 'neutral', step: 2 },
    { key: 'support', label: `${BRAND_ROLE_INFO[supportRole].label} support`, percent: 30, role: supportRole, step: 3 },
    { key: 'highlight', label: `${BRAND_ROLE_INFO[highlightRole].label} highlight`, percent: 10, role: highlightRole, step: 9 },
  ];
  const ui: ProportionSegment[] = [
    { key: 'neutral', label: 'Neutral surface', percent: 80, role: 'neutral', step: 2 },
  ];
  if (roles.has('secondary') && roles.has('accent')) {
    ui.push(
      { key: 'primary', label: 'Primary', percent: 10, role: 'primary', step: 9 },
      { key: 'secondary', label: 'Secondary', percent: 5, role: 'secondary', step: 9 },
      { key: 'accent', label: 'Accent highlight', percent: 5, role: 'accent', step: 9 },
    );
  } else if (roles.has('secondary')) {
    ui.push(
      { key: 'primary', label: 'Primary', percent: 10, role: 'primary', step: 9 },
      { key: 'secondary', label: 'Secondary', percent: 5, role: 'secondary', step: 9 },
      { key: 'highlight', label: 'Primary highlight', percent: 5, role: 'primary', step: 10 },
    );
  } else if (roles.has('accent')) {
    ui.push(
      { key: 'primary', label: 'Primary', percent: 15, role: 'primary', step: 9 },
      { key: 'accent', label: 'Accent highlight', percent: 5, role: 'accent', step: 9 },
    );
  } else {
    ui.push(
      { key: 'primary', label: 'Primary', percent: 15, role: 'primary', step: 9 },
      { key: 'highlight', label: 'Primary highlight', percent: 5, role: 'primary', step: 10 },
    );
  }
  return { classic, ui };
}

/**
 * Analyze 1-3 (more warns) brand seeds: hue relations, semantic-zone
 * clashes, contrast conflicts, proportion guardrail and the tinted
 * neutral — every verdict with its measured numbers and, where one
 * exists, a computed correction. Invalid colors throw, like the
 * solver config validator; design problems warn, never throw.
 */
export function analyzeBrandSeeds(
  inputs: readonly BrandSeedInput[],
  options: { lightSurface?: string; darkSurface?: string } = {},
): BrandSeedAnalysis {
  const lightSurface = options.lightSurface ?? '#ffffff';
  const darkSurface = options.darkSurface ?? '#111111';
  const issues: BrandSeedIssue[] = [];

  const seeds: ResolvedBrandSeed[] = inputs.map((input) => {
    const oklch = parseSeedOrThrow(input.color, input.role);
    const hex = oklchToHex(oklch);
    const achromatic = oklch.c < ACHROMATIC_CHROMA || oklch.h === null;
    const whiteLabelContrast = contrastRatio('#ffffff', hex);
    const blackLabelContrast = contrastRatio('#111111', hex);
    return {
      role: input.role,
      input: input.color,
      hex,
      oklch,
      hue: achromatic ? null : oklch.h,
      chroma: oklch.c,
      lightness: oklch.l,
      achromatic,
      contrastOnLight: contrastRatio(hex, lightSurface),
      contrastOnDark: contrastRatio(hex, darkSurface),
      whiteLabelContrast,
      blackLabelContrast,
      bestLabel: whiteLabelContrast >= blackLabelContrast ? 'white' : 'black',
    };
  });

  if (inputs.length > MAX_RECOMMENDED_BRAND_SEEDS) {
    issues.push({
      id: 'brand.count',
      kind: 'count',
      severity: 'warning',
      roles: seeds.map((s) => s.role),
      message:
        `${inputs.length} brand seeds: more than the recommended maximum ` +
        `of ${MAX_RECOMMENDED_BRAND_SEEDS}. Each extra hue competes for the ` +
        'same 10% highlight budget and multiplies clash pairs; demote the ' +
        'weakest to a tint of primary or a data-viz color.',
      measured: { count: inputs.length, recommendedMax: MAX_RECOMMENDED_BRAND_SEEDS },
      suggestions: [{
        action: 'remove-seed',
        description: 'Remove the weakest seed; keep primary, one support, one highlight.',
      }],
    });
  }
  const seen = new Set<BrandRole>();
  for (const seed of seeds) {
    if (seen.has(seed.role)) {
      issues.push({
        id: `brand.duplicate.${seed.role}`,
        kind: 'duplicate-role',
        severity: 'error',
        roles: [seed.role],
        message:
          `Two seeds claim the ${seed.role} role. One role, one seed — ` +
          'swap roles instead of duplicating, or remove one.',
        measured: { count: seeds.filter((s) => s.role === seed.role).length },
        suggestions: [{
          action: 'remove-seed', role: seed.role,
          description: `Remove one ${seed.role} seed.`,
        }],
      });
    }
    seen.add(seed.role);
  }
  if (!seen.has('primary')) {
    issues.push({
      id: 'brand.missing-primary',
      kind: 'missing-primary',
      severity: 'error',
      roles: [...seen],
      message:
        'No primary seed: the main-action color must exist before ' +
        'support/highlight roles mean anything.',
      measured: { count: inputs.length },
      suggestions: [],
    });
  }

  // Pairwise hue / separation / adjacency checks.
  const pairs: BrandSeedPair[] = [];
  for (let i = 0; i < seeds.length; i++) {
    for (let j = i + 1; j < seeds.length; j++) {
      const a = seeds[i] as ResolvedBrandSeed;
      const b = seeds[j] as ResolvedBrandSeed;
      const deltaH = a.hue === null || b.hue === null
        ? null : hueDistance(a.hue, b.hue);
      const deltaE = deltaEOK(a.oklch, b.oklch);
      const contrast = contrastRatio(a.hex, b.hex);
      const deltaL = Math.abs(a.lightness - b.lightness);
      const relation = relationFor(deltaH, deltaE);
      let status: BrandSeedPair['status'] = 'ok';
      if (relation === 'near-duplicate') status = 'error';
      else if (deltaH !== null && deltaH <= CLOSE_DELTA_H
        && a.chroma >= 0.08 && b.chroma >= 0.08) status = 'warning';
      pairs.push({
        a: a.role, b: b.role, deltaH, deltaE, contrast, deltaL,
        relation, status,
      });

      if (relation === 'near-duplicate' && deltaH !== null) {
        const weaker = b.role === 'primary' ? a : b;
        const stronger = weaker === a ? b : a;
        const shiftedHue = normalizeHue(
          (stronger.hue ?? 0) + (weaker.role === 'accent' ? -30 : 30));
        issues.push({
          id: `brand.hue-clash.${a.role}.${b.role}`,
          kind: 'hue-clash',
          severity: 'error',
          roles: [a.role, b.role],
          message:
            `${a.role} and ${b.role} clash: hues only ${round2(deltaH)}° apart ` +
            `and deltaEOK ${round4(deltaE)} (clash floor: <= ${CLASH_DELTA_H}° ` +
            `and <= ${CLASH_DELTA_E}). They read as one color with a printing ` +
            'error, not as two roles.',
          measured: {
            deltaH: round2(deltaH), deltaE: round4(deltaE),
            contrast: round2(contrast),
          },
          suggestions: [
            {
              action: 'shift-hue', role: weaker.role,
              color: hexAtExactHue({ ...weaker.oklch, h: shiftedHue }),
              description:
                `Shift ${weaker.role} to hue ${Math.round(shiftedHue)}° ` +
                '(analogous ±30° from the other seed).',
            },
            {
              action: 'reduce-chroma', role: weaker.role,
              color: oklchToHex({ ...weaker.oklch, c: weaker.chroma * 0.6 }),
              description:
                `Or reduce ${weaker.role} chroma 40% ` +
                `(${round4(weaker.chroma)} -> ${round4(weaker.chroma * 0.6)}) ` +
                'so it reads as a tint, not a rival.',
            },
            {
              action: 'neutral-between',
              description:
                'Or keep both hues and always separate them with neutral ' +
                'surface — never place the solids adjacent.',
            },
          ],
        });
      } else if (status === 'warning' && deltaH !== null) {
        issues.push({
          id: `brand.close-hues.${a.role}.${b.role}`,
          kind: 'close-hues',
          severity: 'warning',
          roles: [a.role, b.role],
          message:
            `${a.role} and ${b.role} hues are ${round2(deltaH)}° apart ` +
            `(deltaEOK ${round4(deltaE)}): close enough to look accidental ` +
            'at small sizes. Analogous harmony wants about 30° of separation.',
          measured: { deltaH: round2(deltaH), deltaE: round4(deltaE) },
          suggestions: [{
            action: 'shrink-role', role: b.role,
            description:
              `Shrink ${b.role}'s share (accent under 10%, about 5% in UI) ` +
              'or widen the hue gap toward 30°.',
          }],
        });
      }

      // Complementary/triadic solids at equal lightness vibrate and
      // neither wins as foreground: separate lightness, not just hue.
      if (deltaH !== null && deltaH >= 90 && deltaL < 0.08
        && a.chroma >= 0.1 && b.chroma >= 0.1) {
        const target = b.role === 'primary' ? a : b;
        issues.push({
          id: `brand.vibration.${a.role}.${b.role}`,
          kind: 'vibration',
          severity: 'warning',
          roles: [a.role, b.role],
          message:
            `${a.role} and ${b.role} are ${round2(deltaH)}° apart at nearly ` +
            `equal lightness (deltaL ${round4(deltaL)} < 0.08) with high ` +
            'chroma: adjacent solids will vibrate and neither reads as ' +
            `foreground (solid-to-solid contrast ${round2(contrast)}:1).`,
          measured: {
            deltaH: round2(deltaH), deltaL: round4(deltaL),
            contrast: round2(contrast),
          },
          suggestions: [
            {
              action: 'darken', role: target.role,
              color: oklchToHex({
                ...target.oklch,
                l: clamp(target.lightness - 0.1, 0.08, 0.95),
              }),
              description:
                `Separate lightness: darken ${target.role} by 0.10 L ` +
                '(hue held) so one color clearly leads.',
            },
            {
              action: 'neutral-between',
              description:
                'Keep a neutral surface between the two solids wherever ' +
                'they would touch.',
            },
          ],
        });
      }
    }
  }

  // Per-seed semantic-zone and contrast checks.
  for (const seed of seeds) {
    if (seed.achromatic) {
      if (seed.role !== 'primary') {
        issues.push({
          id: `brand.achromatic.${seed.role}`,
          kind: 'achromatic',
          severity: 'warning',
          roles: [seed.role],
          message:
            `${seed.role} seed is achromatic (chroma ${round4(seed.chroma)} ` +
            `< ${ACHROMATIC_CHROMA}): its hue is powerless, so the role ` +
            'reads as another neutral, not as support/highlight.',
          measured: { chroma: round4(seed.chroma) },
          suggestions: [{
            action: 'shift-hue', role: seed.role,
            description:
              'Give it a real hue (Add More suggests one from primary) ' +
              'or remove it and let harmony derive the role.',
          }],
        });
      }
      continue;
    }
    const hue = seed.hue as number;
    for (const [family, anchor] of Object.entries(SEMANTIC_ANCHORS)) {
      const deltaH = hueDistance(hue, anchor);
      if (deltaH <= CLASH_DELTA_H && seed.chroma >= 0.06) {
        const sign = normalizeHue(hue - anchor) <= 180 ? 1 : -1;
        const shiftedHue = normalizeHue(anchor + sign * 24);
        issues.push({
          id: `brand.semantic-clash.${seed.role}.${family}`,
          kind: 'semantic-clash',
          severity: deltaH <= 8 ? 'error' : 'warning',
          roles: [seed.role],
          message:
            `${seed.role} hue ${round2(hue)}° sits ${round2(deltaH)}° from ` +
            `the reserved ${family} zone (${anchor}°). Semantic colors ` +
            'stay separate from brand: users will read this brand color ' +
            `as "${family}" wherever it appears.`,
          measured: {
            hue: round2(hue), anchor, deltaH: round2(deltaH),
            chroma: round4(seed.chroma),
          },
          suggestions: [
            {
              action: 'shift-hue', role: seed.role,
              color: hexAtExactHue({ ...seed.oklch, h: shiftedHue }),
              description:
                `Shift ${seed.role} to hue ${Math.round(shiftedHue)}° ` +
                `(24° clear of the ${family} anchor; the anchor never moves).`,
            },
            {
              action: 'reduce-chroma', role: seed.role,
              color: oklchToHex({ ...seed.oklch, c: seed.chroma * 0.6 }),
              description:
                `Or reduce chroma 40% so it stops shouting "${family}", ` +
                `and never use ${seed.role} where ${family} meaning is possible.`,
            },
            {
              action: 'shrink-role', role: seed.role,
              description:
                `Shrink ${seed.role}'s surface share and always pair ` +
                `${family} states with icon + label, never color alone.`,
            },
          ],
        });
      }
    }

    const bestSurface = Math.max(seed.contrastOnLight, seed.contrastOnDark);
    if (bestSurface < 4.5) {
      issues.push({
        id: `brand.contrast.${seed.role}`,
        kind: 'contrast',
        severity: 'warning',
        roles: [seed.role],
        message:
          `${seed.role} seed fails 4.5:1 as text/mark on both surfaces: ` +
          `${round2(seed.contrastOnLight)}:1 on light, ` +
          `${round2(seed.contrastOnDark)}:1 on dark. The solved ramp ` +
          'repairs text steps by lightness, but the seed solid itself ' +
          'cannot carry text on either surface.',
        measured: {
          contrastOnLight: round2(seed.contrastOnLight),
          contrastOnDark: round2(seed.contrastOnDark),
          threshold: 4.5,
        },
        suggestions: [
          {
            action: 'darken', role: seed.role,
            color: darkenForContrast(seed.oklch),
            description:
              `Darken ${seed.role} (hue held) until it reaches 4.5:1 ` +
              'on a light surface / with a white label.',
          },
          {
            action: 'lighten', role: seed.role,
            color: lightenForContrast(seed.oklch),
            description:
              `Or lighten ${seed.role} (hue held) until it reaches ` +
              '4.5:1 on a dark surface.',
          },
        ],
      });
    } else if (seed.role === 'primary' && seed.whiteLabelContrast < 4.5) {
      issues.push({
        id: 'brand.contrast.primary-label',
        kind: 'contrast',
        severity: 'warning',
        roles: ['primary'],
        message:
          `Primary solid with a white label measures ` +
          `${round2(seed.whiteLabelContrast)}:1 (< 4.5:1); a near-black ` +
          `label measures ${round2(seed.blackLabelContrast)}:1. The main ` +
          'action button must pick one and stay consistent.',
        measured: {
          whiteLabelContrast: round2(seed.whiteLabelContrast),
          blackLabelContrast: round2(seed.blackLabelContrast),
          threshold: 4.5,
        },
        suggestions: [
          {
            action: 'use-dark-label', role: 'primary',
            description:
              'Use the near-black label on primary solids (the solver ' +
              'already emits it as on-primary); do not force white text.',
          },
          {
            action: 'darken', role: 'primary',
            color: darkenForContrast(seed.oklch),
            description:
              'Or darken the primary seed (hue held) until a white ' +
              'label reaches 4.5:1.',
          },
        ],
      });
    }
  }

  const primary = seeds.find((s) => s.role === 'primary');
  const neutralHue = primary && !primary.achromatic ? primary.hue : null;
  const neutralChroma = 0.02;
  return {
    seeds,
    pairs,
    issues,
    ok: !issues.some((issue) => issue.severity === 'error'),
    proportion: proportionFor(seen),
    neutral: {
      hue: neutralHue,
      chroma: neutralChroma,
      lightHex: oklchToHex({ l: 0.99, c: 0.01, h: neutralHue }),
      darkHex: oklchToHex({ l: 0.135, c: 0.014, h: neutralHue }),
      description: neutralHue === null
        ? 'Achromatic primary: neutrals stay untinted greys; no hue is invented.'
        : `Neutral is a low-chroma tinted grey from the primary hue ` +
          `${round2(neutralHue)}° (chroma about ${neutralChroma}), so ` +
          'surfaces feel related to the brand without spending the ' +
          'highlight budget. In the studio: Neutral temperature = Brand-tinted.',
    },
    semanticNote:
      'Error (danger), warning, info and success are semantic families ' +
      'with reserved hue zones — they are never brand roles and never ' +
      'derived from brand seeds. A brand seed inside a semantic zone ' +
      'is reported above with a correction.',
  };
}

/**
 * Map brand seeds onto the solver config: primary becomes `seed`,
 * secondary/accent become locked `familySeeds` (hue preserved by the
 * solver), neutral becomes brand-tinted. Throws when the list cannot
 * be represented (no primary, duplicate role, more than 3) instead
 * of silently dropping a seed. Single-seed input returns exactly the
 * old flow: seed + brand-tinted neutral, no familySeeds.
 */
export function brandSeedConfigPatch(
  inputs: readonly BrandSeedInput[],
): {
  seed: string;
  familySeeds: Partial<Record<'secondary' | 'accent', string>>;
  neutralTemperature: 'brand';
} {
  if (inputs.length > MAX_RECOMMENDED_BRAND_SEEDS) {
    throw new Error(
      `At most ${MAX_RECOMMENDED_BRAND_SEEDS} brand seeds fit the ` +
      'primary/secondary/accent families; remove the extras first.');
  }
  const byRole = new Map<BrandRole, string>();
  for (const input of inputs) {
    parseSeedOrThrow(input.color, input.role);
    if (byRole.has(input.role)) {
      throw new Error(`Duplicate brand seed role: ${input.role}`);
    }
    byRole.set(input.role, input.color);
  }
  const seed = byRole.get('primary');
  if (seed === undefined) {
    throw new Error('Brand seeds need a primary seed.');
  }
  const familySeeds: Partial<Record<'secondary' | 'accent', string>> = {};
  const secondary = byRole.get('secondary');
  const accent = byRole.get('accent');
  if (secondary !== undefined) familySeeds.secondary = secondary;
  if (accent !== undefined) familySeeds.accent = accent;
  return { seed, familySeeds, neutralTemperature: 'brand' };
}
