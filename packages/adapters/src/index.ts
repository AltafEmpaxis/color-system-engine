import type { Adapter } from './types.js';
import {
  cssAdapter, dtcgAdapter, jsonAdapter, muiAdapter, tailwindAdapter,
} from './core-adapters.js';
import {
  appleAdapter, atlassianAdapter, composeAdapter, figmaAdapter, fluentAdapter,
  materialAdapter, primerAdapter,
} from './mapping-adapters.js';

export const adapters: Adapter[] = [
  cssAdapter, tailwindAdapter, muiAdapter, dtcgAdapter, jsonAdapter,
  materialAdapter, fluentAdapter, primerAdapter, atlassianAdapter,
  appleAdapter, composeAdapter, figmaAdapter,
];
export {
  cssAdapter, tailwindAdapter, muiAdapter, dtcgAdapter, jsonAdapter,
  materialAdapter, fluentAdapter, primerAdapter, atlassianAdapter,
  appleAdapter, composeAdapter, figmaAdapter,
};
export { diffSystems, type TokenChange } from './diff.js';
export type {
  Adapter, ColorSystem, ExportFile, FamilyName, ModeKey, Oklch, StepColor,
} from './types.js';
export { FAMILIES, MODES } from './types.js';
