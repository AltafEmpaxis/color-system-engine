import type { Adapter } from './types.js';
import {
  cssAdapter, datavizAdapter, dtcgAdapter, jsonAdapter, muiAdapter, tailwindAdapter,
} from './core-adapters.js';
import {
  appleAdapter, atlassianAdapter, composeAdapter, figmaAdapter, fluentAdapter,
  materialAdapter, primerAdapter,
} from './mapping-adapters.js';

export const adapters: Adapter[] = [
  cssAdapter, tailwindAdapter, muiAdapter, dtcgAdapter, jsonAdapter, datavizAdapter,
  materialAdapter, fluentAdapter, primerAdapter, atlassianAdapter,
  appleAdapter, composeAdapter, figmaAdapter,
];
export {
  cssAdapter, tailwindAdapter, muiAdapter, dtcgAdapter, jsonAdapter, datavizAdapter,
  materialAdapter, fluentAdapter, primerAdapter, atlassianAdapter,
  appleAdapter, composeAdapter, figmaAdapter,
};
export { diffSystems, type TokenChange } from './diff.js';
export type {
  Adapter, AdapterSystemConfig, CategoricalPalette, CategoricalReport, ChartColor, ColorSystem,
  ExportFile, FamilyName, ModeKey, Oklch, StepColor,
} from './types.js';
export {
  categorical, categoricalReport, CATEGORICAL_DEFAULT_COUNT,
  CHART_BACKGROUND_MIN_CONTRAST, COMPONENT_TOKENS, SEMANTIC_TOKENS,
  SYSTEM_VERSION, type ComponentToken, type SemanticToken,
} from './shared.js';
export { FAMILIES, MODES } from './types.js';
