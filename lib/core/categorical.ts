/**
 * Data-viz categorical palette generator.
 *
 * Categories must stay distinguishable for everyone, so selection is a
 * greedy maximin over a deterministic candidate pool: each next color
 * maximizes the smallest deltaEOK to the already-chosen colors, measured
 * both as authored and under protan/deutan/tritan simulation (Machado et
 * al. 2009 severity 1.0, see cvd.ts; tritan is approximate). The first
 * color anchors on the seed hue so a brand color leads the series.
 * Separation is reported, never assumed: `passes` is false when the
 * requested count cannot reach the threshold in this gamut/lightness band.
 */
import { normalizeHue, parseColor } from './convert.js';
import { simulateCvd } from './cvd.js';
import type { CvdType } from './cvd.js';
import { maxChroma, oklchToHex } from './gamut.js';
import { deltaEOK } from './metrics.js';
import type { Oklch } from './types.js';

export interface CategoricalOptions {
  /** Number of categories, integer 2..12. Default 7 (n<=7 passes CVD separation; 8 is the edge). */
  count?: number;
  /** Seed color (any parseColor syntax); its hue leads the series. */
  seed?: string;
  /** Seed hue in degrees; overrides `seed` hue when both are given. */
  seedHue?: number;
  /** Background the chart sits on: light surfaces need darker marks. */
  mode?: 'light' | 'dark';
  /** Minimum acceptable pairwise deltaEOK (default 0.07, ~3.5 JND). */
  minSeparation?: number;
}

export interface CategoricalColor {
  index: number;
  oklch: Oklch;
  hex: string;
}

export interface CategoricalPalette {
  colors: CategoricalColor[];
  mode: 'light' | 'dark';
  separation: {
    /** Smallest pairwise deltaEOK as authored. */
    minDeltaE: number;
    /** Smallest pairwise deltaEOK under any CVD simulation. */
    minCvdDeltaE: number;
    /** Per-deficiency smallest pairwise deltaEOK. */
    byCvd: Record<'protan' | 'deutan' | 'tritan', number>;
    threshold: number;
    /** True only when both authored and CVD separation reach threshold. */
    passes: boolean;
  };
}

const CVD_TYPES: readonly CvdType[] = ['protan', 'deutan', 'tritan'];
const GOLDEN_ANGLE = 137.508;

interface Candidate {
  oklch: Oklch;
  simulated: Oklch[];
}

function candidatePool(seedHue: number, mode: 'light' | 'dark'): Candidate[] {
  // Lightness bands keep marks readable on the target background while
  // giving the maximin search a lightness axis to separate on (the axis
  // that survives every CVD type).
  const lightness = mode === 'light' ? [0.48, 0.58, 0.68] : [0.62, 0.72, 0.82];
  const pool: Candidate[] = [];
  for (let i = 0; i < 36; i++) {
    const h = normalizeHue(seedHue + i * GOLDEN_ANGLE);
    for (const l of lightness) {
      const c = Math.min(0.17, maxChroma(l, h) * 0.88);
      if (c < 0.04) continue;
      const oklch: Oklch = { l, c, h };
      pool.push({ oklch, simulated: CVD_TYPES.map((t) => simulateCvd(oklch, t)) });
    }
  }
  return pool;
}

function minSeparationTo(candidate: Candidate, chosen: Candidate[]): number {
  let min = Infinity;
  for (const other of chosen) {
    min = Math.min(min, deltaEOK(candidate.oklch, other.oklch));
    for (let i = 0; i < CVD_TYPES.length; i++) {
      min = Math.min(
        min, deltaEOK(candidate.simulated[i]!, other.simulated[i]!));
    }
  }
  return min;
}

export function categoricalPalette(
  options: CategoricalOptions = {},
): CategoricalPalette {
  const count = options.count ?? 7;
  if (!Number.isInteger(count) || count < 2 || count > 12) {
    throw new Error(`categoricalPalette count must be an integer 2..12, got ${count}`);
  }
  const mode = options.mode ?? 'light';
  if (mode !== 'light' && mode !== 'dark') {
    throw new Error(`categoricalPalette mode must be "light" or "dark", got ${JSON.stringify(mode)}`);
  }
  const threshold = options.minSeparation ?? 0.07;
  if (!Number.isFinite(threshold) || threshold <= 0) {
    throw new Error(`categoricalPalette minSeparation must be a positive number, got ${threshold}`);
  }
  let seedHue = options.seedHue;
  if (seedHue === undefined && options.seed !== undefined) {
    const parsed = parseColor(options.seed);
    if (!parsed) {
      throw new Error(`categoricalPalette seed is not a parseable color: ${JSON.stringify(options.seed)}`);
    }
    // Achromatic seed has no hue to lead with; start from a calm blue.
    seedHue = parsed.c < 0.02 || parsed.h === null ? 255 : parsed.h;
  }
  if (seedHue !== undefined && !Number.isFinite(seedHue)) {
    throw new Error(`categoricalPalette seedHue must be finite, got ${seedHue}`);
  }
  seedHue = normalizeHue(seedHue ?? 255);

  const pool = candidatePool(seedHue, mode);
  // First pick: the candidate closest to the seed hue at mid lightness.
  const midL = mode === 'light' ? 0.58 : 0.72;
  const first = pool.reduce((best, candidate) => {
    const score = (c: Candidate): number =>
      // Candidates are chromatic by construction (c >= 0.04), hue is set.
      Math.abs((((c.oklch.h ?? seedHue) - seedHue + 540) % 360) - 180) + Math.abs(c.oklch.l - midL) * 180;
    return score(candidate) < score(best) ? candidate : best;
  }, pool[0]!);
  const chosen: Candidate[] = [first];
  const remaining = pool.filter((c) => c !== first);
  while (chosen.length < count && remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = -1;
    for (let i = 0; i < remaining.length; i++) {
      const score = minSeparationTo(remaining[i]!, chosen);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    chosen.push(remaining.splice(bestIndex, 1)[0]!);
  }

  let minDeltaE = Infinity;
  const byCvd: Record<'protan' | 'deutan' | 'tritan', number> = {
    protan: Infinity, deutan: Infinity, tritan: Infinity,
  };
  for (let i = 0; i < chosen.length; i++) {
    for (let j = i + 1; j < chosen.length; j++) {
      minDeltaE = Math.min(minDeltaE, deltaEOK(chosen[i]!.oklch, chosen[j]!.oklch));
      CVD_TYPES.forEach((type, k) => {
        const key = type as 'protan' | 'deutan' | 'tritan';
        byCvd[key] = Math.min(
          byCvd[key], deltaEOK(chosen[i]!.simulated[k]!, chosen[j]!.simulated[k]!));
      });
    }
  }
  const minCvdDeltaE = Math.min(byCvd.protan, byCvd.deutan, byCvd.tritan);
  return {
    colors: chosen.map((candidate, index) => ({
      index: index + 1,
      oklch: candidate.oklch,
      hex: oklchToHex(candidate.oklch),
    })),
    mode,
    separation: {
      minDeltaE,
      minCvdDeltaE,
      byCvd,
      threshold,
      passes: minDeltaE >= threshold && minCvdDeltaE >= threshold,
    },
  };
}
