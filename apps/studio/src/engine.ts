// Studio <-> engine boundary.
//
// The studio is built against the contract in docs/architecture.md. Engine
// packages are developed in parallel, so imports go through this one adapter
// layer: the contract types below are the architecture spec verbatim, and the
// runtime modules are bound to them here. If a package export name or shape
// drifts from the contract, this is the only file that changes, and the
// `engineReady` checks below surface it honestly in the UI instead of
// crashing or faking a system (D-32: real state only, never a fake signal).
import * as corePkg from '@cse/core';
import * as solverPkg from '@cse/solver';
import * as validatorPkg from '@cse/validator';
import * as adaptersPkg from '@cse/adapters';

/* ---- Contract types (docs/architecture.md) ------------------------------ */

export interface Oklch {
  l: number; // 0..1
  c: number; // >= 0
  h: number; // 0..360
  alpha?: number; // 0..1
}

export type FamilyName =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export type Harmony =
  | 'analogous'
  | 'complementary'
  | 'split'
  | 'triadic'
  | 'tetradic'
  | 'mono';

export type ModeKey =
  | 'light'
  | 'dark'
  | 'light-high-contrast'
  | 'dark-high-contrast';

export type NeutralTemperature = 'cool' | 'warm' | 'brand';
export type GamutTarget = 'srgb' | 'display-p3';
export type CvdType = 'protan' | 'deutan' | 'tritan';

export interface SystemLocks {
  seed?: boolean;
  harmony?: boolean;
  neutralTemperature?: boolean;
  energy?: boolean;
}

export interface SystemConfig {
  seed: string; // hex or oklch() string, primary seed
  familySeeds?: Partial<Record<FamilyName, string>>;
  harmony?: Harmony;
  neutralTemperature?: NeutralTemperature;
  energy?: number; // chroma budget multiplier 0.4..1.5
  gamut?: GamutTarget;
  pins?: Record<string, string>; // "family-step" -> exact color, never overridden
  locks?: SystemLocks;
}

export interface StepColor {
  step: number;
  role: string;
  oklch: Oklch;
  hex: string;
  inSrgb: boolean;
  inDisplayP3: boolean;
  onHex?: string;
}

export interface Collision {
  [key: string]: unknown;
}

export interface ColorSystem {
  config: SystemConfig;
  modes: Record<ModeKey, Record<FamilyName, StepColor[]>>;
  meta: {
    cusp: Record<FamilyName, { l: number; c: number; h: number }>;
    collisions: Collision[];
    seedOklch: Oklch;
  };
}

export interface Diagnostic {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  metric?: number;
  threshold?: number;
  fix?: { description: string; patch: Partial<SystemConfig> };
}

/** PairResult shape is validator-owned; studio reads it defensively. */
export interface PairResult {
  id?: string;
  contractId?: string;
  foreground?: string;
  background?: string;
  mode?: string;
  kind?: string;
  state?: string;
  metric?: number;
  ratio?: number;
  contrast?: number;
  threshold?: number;
  minContrast?: number;
  status?: 'pass' | 'warn' | 'fail';
  pass?: boolean;
  severity?: 'error' | 'warning' | 'info';
  [key: string]: unknown;
}

export interface ValidationResult {
  gates: { pass: number; warn: number; fail: number };
  pairs: PairResult[];
  diagnostics: Diagnostic[];
}

export interface ExportFile {
  filename: string;
  content: string;
  mime: string;
}

export interface Adapter {
  id: string;
  label: string;
  honesty: string;
  export(system: ColorSystem): ExportFile[];
}

/* ---- Runtime binding ----------------------------------------------------- */

interface CoreModule {
  parseColor(input: string): Oklch;
  formatOklch(color: Oklch): string;
  formatHex?(color: Oklch): string;
  simulateCvd(color: Oklch, type: CvdType): unknown;
}

interface SolverModule {
  buildSystem(config: SystemConfig): ColorSystem;
  randomConfig(
    code: string,
    locks: SystemLocks,
    current: SystemConfig,
  ): { config: SystemConfig; code: string };
  encodeConfig(config: SystemConfig): string;
  decodeConfig(code: string): SystemConfig;
}

interface ValidatorModule {
  validateSystem(system: ColorSystem): ValidationResult;
}

interface AdaptersModule {
  adapters: Adapter[];
}

export const core = corePkg as unknown as CoreModule;
export const solver = solverPkg as unknown as SolverModule;
export const validator = validatorPkg as unknown as ValidatorModule;
const adaptersModule = adaptersPkg as unknown as AdaptersModule;

export const adapters: Adapter[] = Array.isArray(adaptersModule.adapters)
  ? adaptersModule.adapters
  : [];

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

export const FAMILIES: FamilyName[] = [
  'primary',
  'secondary',
  'accent',
  'neutral',
  'success',
  'warning',
  'danger',
  'info',
];

export const MODES: { key: ModeKey; label: string }[] = [
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
  { key: 'light-high-contrast', label: 'Light + high contrast' },
  { key: 'dark-high-contrast', label: 'Dark + high contrast' },
];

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
  const h = Number.isFinite(color.h) ? color.h : 0;
  return `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h.toFixed(2)})`;
}

export function formatOklchSafe(color: Oklch): string {
  try {
    if (typeof core.formatOklch === 'function') {
      const text = core.formatOklch(color);
      if (typeof text === 'string' && text.length > 0) return text;
    }
  } catch {
    /* fall through to local formatting of the same numbers */
  }
  return oklchCss(color);
}

export function parseSeed(seed: string): Oklch | null {
  try {
    if (typeof core.parseColor !== 'function') return null;
    const parsed = core.parseColor(seed);
    if (
      parsed &&
      Number.isFinite(parsed.l) &&
      Number.isFinite(parsed.c) &&
      Number.isFinite(parsed.h)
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

/**
 * Normalize a simulateCvd result (Oklch object, hex/oklch string, or rgb
 * object) into a CSS color. Returns null when the shape is unrecognized so
 * the UI can say so instead of painting a wrong swatch.
 */
export function cvdCssColor(
  color: Oklch,
  type: CvdType,
): string | null {
  try {
    if (typeof core.simulateCvd !== 'function') return null;
    const result: unknown = core.simulateCvd(color, type);
    if (typeof result === 'string') return result;
    if (result && typeof result === 'object') {
      const obj = result as Record<string, unknown>;
      if (
        typeof obj.l === 'number' &&
        typeof obj.c === 'number' &&
        typeof obj.h === 'number'
      ) {
        return oklchCss({ l: obj.l, c: obj.c, h: obj.h });
      }
      if (typeof obj.hex === 'string') return obj.hex;
      if (
        typeof obj.r === 'number' &&
        typeof obj.g === 'number' &&
        typeof obj.b === 'number'
      ) {
        const channel = (v: number) =>
          Math.round(Math.min(1, Math.max(0, v)) * 255);
        return `rgb(${channel(obj.r)} ${channel(obj.g)} ${channel(obj.b)})`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function pairMetric(pair: PairResult): number | undefined {
  return pair.metric ?? pair.ratio ?? pair.contrast;
}

export function pairThreshold(pair: PairResult): number | undefined {
  return pair.threshold ?? pair.minContrast;
}

export function pairStatus(pair: PairResult): 'pass' | 'warn' | 'fail' {
  if (pair.status === 'pass' || pair.status === 'warn' || pair.status === 'fail') {
    return pair.status;
  }
  if (typeof pair.pass === 'boolean') return pair.pass ? 'pass' : 'fail';
  const metric = pairMetric(pair);
  const threshold = pairThreshold(pair);
  if (metric !== undefined && threshold !== undefined) {
    // D-21: no rounding up — 4.499 fails a 4.5 threshold.
    if (metric >= threshold) return 'pass';
    return pair.kind === 'legibility' || pair.severity === 'warning'
      ? 'warn'
      : 'fail';
  }
  return 'warn';
}
