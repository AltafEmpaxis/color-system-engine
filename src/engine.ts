// Studio <-> engine boundary. Types come from the engine packages
// themselves (canonical, one home); this file re-exports them for the
// studio and keeps only studio helpers. No casts: if a shape drifts,
// typecheck fails here instead of the UI guessing.
import * as corePkg from 'color-system-engine/core';
import * as solverPkg from 'color-system-engine/solver';
import * as validatorPkg from 'color-system-engine/validator';
import * as adaptersPkg from 'color-system-engine/adapters';
import type {
  CvdType, FamilyName, Gamut, ModeKey, Oklch, StepColor,
} from 'color-system-engine/core';
import type {
  BrandHarmonyKind, BrandRole, BrandSeedAnalysis, BrandSeedFix,
  BrandSeedInput, BrandSeedIssue, Collision, ColorSystem, Harmony,
  NeutralTemperature, ProportionSegment, SystemConfig, SystemLocks,
} from 'color-system-engine/solver';
import type {
  Diagnostic, PairResult, ValidationResult,
} from 'color-system-engine/validator';
import type {
  Adapter, CategoricalReport, ExportFile,
} from 'color-system-engine/adapters';

export type {
  Adapter, BrandHarmonyKind, BrandRole, BrandSeedAnalysis, BrandSeedFix,
  BrandSeedInput, BrandSeedIssue, CategoricalReport, Collision,
  ColorSystem, CvdType, Diagnostic, ExportFile, FamilyName, Harmony,
  ModeKey, NeutralTemperature, Oklch, PairResult, ProportionSegment,
  StepColor, SystemConfig, SystemLocks, ValidationResult,
};
/** Studio name kept for existing imports; canonical name is Gamut. */
export type GamutTarget = Gamut;

export const core = corePkg;
export const solver = solverPkg;
export const validator = validatorPkg;
export const adapters: Adapter[] = adaptersPkg.adapters;

export function categoricalReport(
  system: ColorSystem,
): { light: CategoricalReport; dark: CategoricalReport } | null {
  try {
    const report = adaptersPkg.categoricalReport(system);
    if (!report?.light || !report?.dark) return null;
    return report;
  } catch {
    return null;
  }
}

/** Which contract functions actually exist right now (honest UI state). */
export const engineStatus = {
  core:
    typeof core.parseColor === 'function' &&
    typeof core.formatOklch === 'function' &&
    typeof core.simulateCvd === 'function',
  solver:
    typeof solver.buildSystem === 'function' &&
    typeof solver.randomConfig === 'function' &&
    typeof solver.encodeConfig === 'function' &&
    typeof solver.decodeConfig === 'function',
  validator: typeof validator.validateSystem === 'function',
  adapters: adapters.length > 0,
};

export const engineReady =
  engineStatus.core && engineStatus.solver && engineStatus.validator;

/* ---- Safe helpers -------------------------------------------------------- */

export const FAMILIES: readonly FamilyName[] = corePkg.FAMILIES;

const MODE_LABELS: Record<ModeKey, string> = {
  light: 'Light',
  dark: 'Dark',
  'light-high-contrast': 'Light + high contrast',
  'dark-high-contrast': 'Dark + high contrast',
};

export const MODES: { key: ModeKey; label: string }[] =
  corePkg.MODES.map((key) => ({ key, label: MODE_LABELS[key] }));

export function stepAt(
  system: ColorSystem,
  mode: ModeKey,
  family: FamilyName,
  step: number,
): StepColor | undefined {
  const steps = system.modes?.[mode]?.[family];
  if (!steps) return undefined;
  return steps.find((s) => s.step === step) ?? steps[step - 1];
}

export function oklchCss(color: Oklch): string {
  const l = Number.isFinite(color.l) ? color.l : 0;
  const c = Number.isFinite(color.c) ? color.c : 0;
  const h = color.h !== null && Number.isFinite(color.h)
    ? color.h.toFixed(2) : 'none';
  return `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h})`;
}

export function formatOklchSafe(color: Oklch): string {
  try {
    const text = core.formatOklch(color);
    if (typeof text === 'string' && text.length > 0) return text;
  } catch {
    /* fall through to local formatting of the same numbers */
  }
  return oklchCss(color);
}

export function parseSeed(seed: string): Oklch | null {
  try {
    const parsed = core.parseColor(seed);
    if (
      parsed &&
      Number.isFinite(parsed.l) &&
      Number.isFinite(parsed.c) &&
      (parsed.h === null || Number.isFinite(parsed.h))
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/** Gamut badge text: truthful about what a screen can show (D-22). */
export function gamutLabel(step: StepColor): string {
  if (step.inSrgb) return 'sRGB';
  if (step.inDisplayP3) return 'Display P3 only';
  return 'Outside Display P3';
}

export function cvdCssColor(
  color: Oklch,
  type: CvdType,
): string | null {
  try {
    const result = core.simulateCvd(color, type);
    return oklchCss(result);
  } catch {
    return null;
  }
}

export function pairMetric(pair: PairResult): number {
  return pair.metric;
}

export function pairThreshold(pair: PairResult): number {
  return pair.threshold;
}

export function pairStatus(pair: PairResult): 'pass' | 'warn' | 'fail' {
  return pair.status;
}
