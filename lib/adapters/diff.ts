import { deltaEOK, parseColor } from '../core/index.js';
import type { ColorSystem, FamilyName, ModeKey, Oklch, StepColor } from './types.js';
import { FAMILIES, MODES } from './types.js';
import { categoricalReport, SEMANTIC_TOKENS, semanticHex } from './shared.js';

export interface TokenChange {
  token: string;
  mode: ModeKey;
  /** Primitive family/step; absent for semantic/chart layer entries. */
  family?: FamilyName;
  step?: number;
  layer?: 'primitive' | 'semantic' | 'chart';
  change: 'changed' | 'added' | 'removed';
  /** Rendered hex before/after; null on the missing side of add/remove. */
  before: string | null;
  after: string | null;
  /** deltaEOK between authored OKLCH values; null for add/remove. */
  deltaEOK: number | null;
  /** Authored OKLCH before/after when it changed beyond hex quantization. */
  oklchBefore?: Oklch;
  oklchAfter?: Oklch;
}

/** Below this, authored drift is hex-quantization noise, not a change. */
const OKLCH_EPSILON = 0.0005;

const coreHue = (c: Oklch) => ({ ...c, h: c.h ?? 0 });
function oklchChanged(a: Oklch, b: Oklch): boolean {
  return deltaEOK(coreHue(a) as never, coreHue(b) as never) > OKLCH_EPSILON
    || Math.abs((a.alpha ?? 1) - (b.alpha ?? 1)) > 0.01;
}

function hexDeltaE(before: string, after: string): number | null {
  const a = parseColor(before);
  const b = parseColor(after);
  if (!a || !b) return null;
  return Math.round(deltaEOK(coreHue(a) as never, coreHue(b) as never) * 10000) / 10000;
}

/**
 * Token-level diff between two systems. Sees rendered hex changes,
 * authored OKLCH changes that hex hides (wide-gamut or alpha drift),
 * on-solid label changes (`<mode>.<family>.<step>.on-solid`), and
 * tokens added or removed outright. The summary denominator is the
 * union of tokens present in either system.
 */
export function diffSystems(a: ColorSystem, b: ColorSystem):
  { changed: TokenChange[]; summary: string } {
  const changed: TokenChange[] = [];
  let total = 0;
  const perMode: Record<string, number> = {};
  const record = (change: TokenChange): void => {
    changed.push(change);
    perMode[change.mode] = (perMode[change.mode] ?? 0) + 1;
  };

  for (const mode of MODES) {
    for (const family of FAMILIES) {
      const beforeSteps = new Map<number, StepColor>(
        (a.modes[mode]?.[family] ?? []).map((s) => [s.step, s]));
      const afterSteps = new Map<number, StepColor>(
        (b.modes[mode]?.[family] ?? []).map((s) => [s.step, s]));
      const steps = [...new Set([...beforeSteps.keys(), ...afterSteps.keys()])]
        .sort((x, y) => x - y);
      for (const n of steps) {
        total++;
        const token = `${mode}.${family}.${n}`;
        const base = { token, mode, family, step: n };
        const before = beforeSteps.get(n);
        const after = afterSteps.get(n);
        if (!before && after) {
          record({
            ...base, change: 'added', before: null,
            after: after.hex.toLowerCase(), deltaEOK: null,
            oklchAfter: after.oklch,
          });
          continue;
        }
        if (before && !after) {
          record({
            ...base, change: 'removed', before: before.hex.toLowerCase(),
            after: null, deltaEOK: null, oklchBefore: before.oklch,
          });
          continue;
        }
        if (!before || !after) continue;
        const hexChanged = before.hex.toLowerCase() !== after.hex.toLowerCase();
        const authoredChanged = oklchChanged(before.oklch, after.oklch);
        if (hexChanged || authoredChanged) {
          record({
            ...base, change: 'changed',
            before: before.hex.toLowerCase(), after: after.hex.toLowerCase(),
            deltaEOK: Math.round(deltaEOK(coreHue(before.oklch) as never, coreHue(after.oklch) as never) * 10000) / 10000,
            ...(authoredChanged
              ? { oklchBefore: before.oklch, oklchAfter: after.oklch }
              : {}),
          });
        }
        const onBefore = before.onHex?.toLowerCase() ?? null;
        const onAfter = after.onHex?.toLowerCase() ?? null;
        if (onBefore !== onAfter) {
          record({
            ...base, token: `${token}.on-solid`,
            change: onBefore === null ? 'added' : onAfter === null ? 'removed' : 'changed',
            before: onBefore, after: onAfter,
            deltaEOK: onBefore && onAfter ? hexDeltaE(onBefore, onAfter) : null,
          });
        }
      }
    }
  }

  // Semantic layer: alias targets are canonical constants, so a semantic
  // change is a resolved-value change (changelog-visible meaning change).
  for (const mode of MODES) {
    for (const token of SEMANTIC_TOKENS) {
      total++;
      const before = semanticHex(a, mode, token);
      const after = semanticHex(b, mode, token);
      if (before !== after) {
        record({
          token: `${mode}.semantic.${token.name}`, mode, layer: 'semantic',
          change: 'changed', before, after, deltaEOK: hexDeltaE(before, after),
        });
      }
    }
  }
  // Chart layer + passes flips (light/dark palettes).
  const chartBefore = categoricalReport(a);
  const chartAfter = categoricalReport(b);
  const chartNotes: string[] = [];
  for (const mode of ['light', 'dark'] as const) {
    const beforeColors = new Map(chartBefore[mode].colors.map((c) => [c.index, c.hex]));
    const afterColors = new Map(chartAfter[mode].colors.map((c) => [c.index, c.hex]));
    for (const index of [...new Set([...beforeColors.keys(), ...afterColors.keys()])]) {
      total++;
      const before = beforeColors.get(index) ?? null;
      const after = afterColors.get(index) ?? null;
      if (before !== after) {
        record({
          token: `${mode}.chart.${index}`, mode, layer: 'chart',
          change: before === null ? 'added' : after === null ? 'removed' : 'changed',
          before, after,
          deltaEOK: before && after ? hexDeltaE(before, after) : null,
        });
      }
    }
    if (chartBefore[mode].passes !== chartAfter[mode].passes) {
      chartNotes.push(
        `Chart ${mode} passes ${chartBefore[mode].passes} -> ${chartAfter[mode].passes}.`);
    }
  }

  const added = changed.filter((c) => c.change === 'added').length;
  const removed = changed.filter((c) => c.change === 'removed').length;
  const seedNote = a.config.seed !== b.config.seed
    ? ` Seed changed ${a.config.seed} -> ${b.config.seed}.` : '';
  const modeNote = changed.length
    ? ` By mode: ${Object.entries(perMode).map(([m, c]) => `${m} ${c}`).join(', ')}.` : '';
  const addRemoveNote = added || removed
    ? ` (${added} added, ${removed} removed)` : '';
  return {
    changed,
    summary:
      `${changed.length} of ${total} tokens changed${addRemoveNote}, ` +
      `${Math.max(0, total - changed.length)} unchanged.${modeNote}${seedNote}`
      + (chartNotes.length ? ` ${chartNotes.join(' ')}` : ''),
  };
}
