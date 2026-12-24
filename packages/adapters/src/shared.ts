import { categoricalPalette } from '@cse/core';
import type {
  CategoricalPalette, ColorSystem, FamilyName, ModeKey, StepColor,
} from './types.js';
import { FAMILIES } from './types.js';

export function step(system: ColorSystem, mode: ModeKey, family: FamilyName, n: number): StepColor {
  const found = system.modes[mode]?.[family]?.find((s) => s.step === n);
  if (!found) throw new Error(`ColorSystem missing ${mode}.${family}.${n}`);
  return found;
}
export const hex = (s: ColorSystem, m: ModeKey, f: FamilyName, n: number): string =>
  step(s, m, f, n).hex.toLowerCase();

export function hexToRgb01(value: string): [number, number, number] {
  const h = value.replace('#', '');
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(h)) {
    throw new Error(`Expected #rrggbb or #rrggbbaa hex, got "${value}"`);
  }
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  if (h.length === 8) {
    // Alpha hex (e.g. an alpha pin): composite over white for the
    // luminance/component consumers of this helper; the hex value itself
    // is passed through untouched wherever the token is emitted.
    const alpha = parseInt(h.slice(6, 8), 16) / 255;
    return rgb.map((c) => c * alpha + (1 - alpha)) as [number, number, number];
  }
  return rgb as [number, number, number];
}

/** Alpha byte of an 8-digit hex, 1 for opaque hex. */
export function hexAlpha(value: string): number {
  const h = value.replace('#', '');
  return h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
}
/** WCAG 2.2 relative luminance (research-notes §2), for on-color / light-dark picks only. */
export function luminance(value: string): number {
  const lin = hexToRgb01(value).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (lin[0] ?? 0) + 0.7152 * (lin[1] ?? 0) + 0.0722 * (lin[2] ?? 0);
}
export function onHex(s: ColorSystem, m: ModeKey, f: FamilyName, n = 9): string {
  const declared = step(s, m, f, n).onHex;
  if (declared) return declared.toLowerCase();
  const bg = luminance(hex(s, m, f, n));
  const ratio = (l: number) => (Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05);
  return ratio(1) >= ratio(0) ? '#ffffff' : '#000000';
}
export const oklchCss = (s: StepColor): string => {
  const base = `oklch(${s.oklch.l.toFixed(4)} ${s.oklch.c.toFixed(4)} ${s.oklch.h.toFixed(2)}`;
  return s.oklch.alpha !== undefined && s.oklch.alpha < 1
    ? `${base} / ${s.oklch.alpha.toFixed(4)})`
    : `${base})`;
};

export const oklchValueCss = (c: { l: number; c: number; h: number }): string =>
  `oklch(${c.l.toFixed(4)} ${c.c.toFixed(4)} ${c.h.toFixed(2)})`;

/**
 * Categorical chart palette for a mode: the solver's CVD-checked series
 * when present, otherwise generated from the primary solid hue so
 * hand-built systems still export honest chart colors.
 */
export function categorical(s: ColorSystem, m: ModeKey): CategoricalPalette {
  const mode = m.startsWith('dark') ? 'dark' : 'light';
  const fromMeta = s.meta?.categorical?.[mode];
  if (fromMeta && fromMeta.colors.length > 0) return fromMeta;
  const primary = step(s, m, 'primary', 9).oklch;
  return categoricalPalette({
    count: 8,
    mode,
    seedHue: primary.c < 0.02 ? undefined : primary.h,
  }) as CategoricalPalette;
}
export const round = (n: number, dp = 4): number => Math.round(n * 10 ** dp) / 10 ** dp;
export const jsonFile = (filename: string, value: unknown): { filename: string; content: string; mime: string } =>
  ({ filename, content: `${JSON.stringify(value, null, 2)}\n`, mime: 'application/json' });
export const textFile = (filename: string, content: string, mime = 'text/plain') =>
  ({ filename, content: content.endsWith('\n') ? content : `${content}\n`, mime });

/** Semantic role picks shared by the mapping adapters (12-step jobs, blueprint §2). */
export function semantic(s: ColorSystem, m: ModeKey): Record<string, string> {
  const n = (x: number) => hex(s, m, 'neutral', x);
  const p = (x: number) => hex(s, m, 'primary', x);
  return {
    background: n(1), surface: n(1), surfaceSubtle: n(2), surfaceHover: n(3),
    surfaceActive: n(4), surfaceStrong: n(5), borderSubtle: n(6), border: n(7),
    borderStrong: n(8), textMuted: n(11), text: n(12), textDisabled: n(8),
    brand: p(9), brandHover: p(10), onBrand: onHex(s, m, 'primary'),
    brandSubtle: p(3), brandText: p(11), brandBorder: p(8),
  };
}
export { FAMILIES };
