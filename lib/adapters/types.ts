// Structural types mirroring docs/architecture.md contracts. The solver's
// ColorSystem is structurally assignable to this shape, so adapters do not
// depend on solver internals beyond the published contract.
/** OKLCH; h is null when powerless (achromatic, CSS `none`). */
export interface Oklch { l: number; c: number; h: number | null; alpha?: number }
export type FamilyName = 'primary' | 'secondary' | 'accent' | 'neutral'
  | 'success' | 'warning' | 'danger' | 'info';
export type ModeKey = 'light' | 'dark' | 'light-high-contrast' | 'dark-high-contrast';
export interface StepColor {
  step: number; role: string; oklch: Oklch; hex: string;
  inSrgb: boolean; inDisplayP3: boolean; onHex?: string;
}
export interface ChartColor { index: number; oklch: Oklch; hex: string }
/**
 * Categorical palette as the solver stores it in meta (separation only).
 * Adapters enrich it into CategoricalReport before exporting — see
 * shared.ts `categoricalReport`. Studio should surface `passes`.
 */
export interface CategoricalPalette {
  colors: ChartColor[];
  mode: 'light' | 'dark';
  separation: {
    minDeltaE: number; minCvdDeltaE: number;
    byCvd: Record<'protan' | 'deutan' | 'tritan', number>;
    threshold: number; passes: boolean;
  };
}
/**
 * Exact categorical API shape surfaced by adapters (dataviz.json,
 * color-system.json meta.categorical, CLI check/build, categoricalReport()).
 * `passes` is overall: separation.passes && background.passes.
 * severity: 'pass' >= threshold, 'warn' 0.04..threshold, 'fail' < 0.04
 * (two-tier floor, report §8). warnings is empty only when passes.
 */
export interface CategoricalReport {
  colors: ChartColor[];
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
export interface ColorSystem {
  config: { seed: string };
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
export const FAMILIES: FamilyName[] = [
  'primary', 'secondary', 'accent', 'neutral', 'success', 'warning', 'danger', 'info',
];
export const MODES: ModeKey[] = ['light', 'dark', 'light-high-contrast', 'dark-high-contrast'];
