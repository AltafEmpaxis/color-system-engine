// Structural types mirroring docs/architecture.md contracts. The solver's
// ColorSystem is structurally assignable to this shape, so adapters do not
// depend on solver internals beyond the published contract.
export interface Oklch { l: number; c: number; h: number; alpha?: number }
export type FamilyName = 'primary' | 'secondary' | 'accent' | 'neutral'
  | 'success' | 'warning' | 'danger' | 'info';
export type ModeKey = 'light' | 'dark' | 'light-high-contrast' | 'dark-high-contrast';
export interface StepColor {
  step: number; role: string; oklch: Oklch; hex: string;
  inSrgb: boolean; inDisplayP3: boolean; onHex?: string;
}
export interface ColorSystem {
  config: { seed: string };
  modes: Record<ModeKey, Record<FamilyName, StepColor[]>>;
  meta: object;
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
