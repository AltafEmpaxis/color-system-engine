/**
 * color-system-engine — main entry: the solver (seed(s) + constraints ->
 * solved color system) and its types. Subpath exports carry the rest of
 * the public API: color-system-engine/core (exact color math),
 * /validator (declared-pair gates), /adapters (exporters + diff).
 * Zero runtime dependencies.
 */
export * from './solver/index.js';
