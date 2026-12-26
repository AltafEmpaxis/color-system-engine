// Structural types mirroring docs/architecture.md contracts. The solver's
// ColorSystem is structurally assignable to this shape, so adapters do not
// depend on solver internals beyond the published contract. Canonical
// family/mode/step types live in core and are re-exported here.
import type {
  CategoricalColor, CategoricalPalette, FamilyName, ModeKey, Oklch, StepColor,
} from '../core/index.js';
export type {
  CategoricalPalette, FamilyName, ModeKey, Oklch, StepColor,
} from '../core/index.js';
export type { CategoricalColor as ChartColor } from '../core/index.js';
export { FAMILIES, MODES } from '../core/index.js';
/**
 * Exact categorical API shape surfaced by adapters (dataviz.json,
 * color-system.json meta.categorical, CLI check/build, categoricalReport()).
 * `passes` is overall: separation.passes && background.passes.
 * severity: 'pass' >= threshold, 'warn' 0.04..threshold, 'fail' < 0.04
 * (two-tier floor, report §8). warnings is empty only when passes.
 */
export interface CategoricalReport {
  colors: CategoricalColor[];
  mode: 'light' | 'dark';
  count: number;
  source: 'solver' | 'generated';
  separation: CategoricalPalette['separation'] & {
    severity: 'pass' | 'warn' | 'fail';
  };
  background: {
    hex: string;
    /** Lowest mark-vs-background WCAG contrast in the series. */
    minContrast: number;
    threshold: 3;
    passes: boolean;
    failingIndexes: number[];
  };
  passes: boolean;
  warnings: string[];
}
/** Seed-only config adapters read; not the solver ResolvedConfig. */
export interface AdapterSystemConfig { seed: string }

export interface ColorSystem {
  config: AdapterSystemConfig;
  modes: Record<ModeKey, Record<FamilyName, StepColor[]>>;
  meta: {
    categorical?: { light: CategoricalPalette; dark: CategoricalPalette };
    [key: string]: unknown;
  };
}
export interface ExportFile { filename: string; content: string; mime: string }
export interface Adapter {
  id: string; label: string; honesty: string;
  export(system: ColorSystem): ExportFile[];
}
