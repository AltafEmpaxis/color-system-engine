import type { ColorSystem } from './types.js';
import { FAMILIES, MODES } from './types.js';

export interface TokenChange {
  token: string; mode: string; family: string; step: number;
  before: string; after: string; deltaEOK: number;
}

/** Euclidean distance in OKLab (CSS Color 4 deltaEOK), from OKLCH coordinates. */
function deltaEOK(a: { l: number; c: number; h: number }, b: { l: number; c: number; h: number }): number {
  const lab = (x: typeof a) => [x.l, x.c * Math.cos(x.h * Math.PI / 180), x.c * Math.sin(x.h * Math.PI / 180)];
  const [l1, a1, b1] = lab(a); const [l2, a2, b2] = lab(b);
  return Math.hypot((l1 ?? 0) - (l2 ?? 0), (a1 ?? 0) - (a2 ?? 0), (b1 ?? 0) - (b2 ?? 0));
}

export function diffSystems(a: ColorSystem, b: ColorSystem):
  { changed: TokenChange[]; summary: string } {
  const changed: TokenChange[] = [];
  let total = 0;
  const perMode: Record<string, number> = {};
  for (const mode of MODES) {
    for (const family of FAMILIES) {
      for (let n = 1; n <= 12; n++) {
        total++;
        const before = a.modes[mode]?.[family]?.find((s) => s.step === n);
        const after = b.modes[mode]?.[family]?.find((s) => s.step === n);
        if (!before || !after) continue;
        if (before.hex.toLowerCase() !== after.hex.toLowerCase()) {
          changed.push({
            token: `${mode}.${family}.${n}`, mode, family, step: n,
            before: before.hex.toLowerCase(), after: after.hex.toLowerCase(),
            deltaEOK: Math.round(deltaEOK(before.oklch, after.oklch) * 10000) / 10000,
          });
          perMode[mode] = (perMode[mode] ?? 0) + 1;
        }
      }
    }
  }
  const seedNote = a.config.seed !== b.config.seed
    ? ` Seed changed ${a.config.seed} -> ${b.config.seed}.` : '';
  const modeNote = changed.length
    ? ` By mode: ${Object.entries(perMode).map(([m, c]) => `${m} ${c}`).join(', ')}.` : '';
  return {
    changed,
    summary: `${changed.length} of ${total} tokens changed, ${total - changed.length} unchanged.${modeNote}${seedNote}`,
  };
}
