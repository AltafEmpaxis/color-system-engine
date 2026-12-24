import {
  categoricalPalette, deltaEOK, oklchToHex, simulateCvd,
} from '../core/index.js';
import type {
  CategoricalPalette, CategoricalReport, ChartColor, ColorSystem,
  FamilyName, ModeKey, Oklch, StepColor,
} from './types.js';
import { FAMILIES } from './types.js';

/** Export format version (package.json version; bump together). */
export const SYSTEM_VERSION = '0.1.0';
/** Default categorical series count (report §8: n<=7 passes, n=8 is edge). */
export const CATEGORICAL_DEFAULT_COUNT = 7;
/** Chart marks must reach 3:1 on their background (WCAG 1.4.11). */
export const CHART_BACKGROUND_MIN_CONTRAST = 3;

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
/** WCAG 2.2 relative luminance, for on-color / contrast picks. */
export function luminance(value: string): number {
  const lin = hexToRgb01(value).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (lin[0] ?? 0) + 0.7152 * (lin[1] ?? 0) + 0.0722 * (lin[2] ?? 0);
}
/** WCAG 2.2 contrast ratio between two hex colors. */
export function contrastHex(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}
/** `rgba(r, g, b, a)` from a hex base — MUI-style alpha tokens. */
export function rgba(value: string, alpha: number): string {
  const [r, g, b] = hexToRgb01(value).map((c) => Math.round(c * 255));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
export function onHex(s: ColorSystem, m: ModeKey, f: FamilyName, n = 9): string {
  const declared = step(s, m, f, n).onHex;
  if (declared) return declared.toLowerCase();
  const bg = luminance(hex(s, m, f, n));
  const ratio = (l: number) => (Math.max(l, bg) + 0.05) / (Math.min(l, bg) + 0.05);
  return ratio(1) >= ratio(0) ? '#ffffff' : '#000000';
}
/** Hue for CSS: powerless hue is `none`, never 0/NaN. */
export const hueCss = (c: Oklch): string =>
  c.h === null || !Number.isFinite(c.h) ? 'none' : c.h.toFixed(2);
export const oklchCss = (s: StepColor): string => oklchValueCss(s.oklch);
export const oklchValueCss = (c: Oklch): string => {
  const base = `oklch(${c.l.toFixed(4)} ${c.c.toFixed(4)} ${hueCss(c)}`;
  return c.alpha !== undefined && c.alpha < 1
    ? `${base} / ${c.alpha.toFixed(4)})`
    : `${base})`;
};
export const round = (n: number, dp = 4): number => Math.round(n * 10 ** dp) / 10 ** dp;
export const jsonFile = (filename: string, value: unknown): { filename: string; content: string; mime: string } =>
  ({ filename, content: `${JSON.stringify(value, null, 2)}\n`, mime: 'application/json' });
export const textFile = (filename: string, content: string, mime = 'text/plain') =>
  ({ filename, content: content.endsWith('\n') ? content : `${content}\n`, mime });

// ---------------------------------------------------------------------------
// Canonical semantic token list — ONE meaning in every adapter (report §9).
// background = neutral-1 (app bg), surface = neutral-2 (card/subtle bg).
// Every adapter derives its semantic names from this table; no adapter
// invents its own target. Chart series tokens (chart-1..N) are dynamic and
// come from categoricalReport(); chart-brand/neutral/status are static here.
// ---------------------------------------------------------------------------
export interface SemanticToken {
  name: string;
  family: FamilyName;
  /** Primitive step, or 'on-solid' for the family's on-solid label color. */
  step: number | 'on-solid';
}
const sem = (name: string, family: FamilyName, step: number | 'on-solid'): SemanticToken =>
  ({ name, family, step });

export const SEMANTIC_TOKENS: SemanticToken[] = [
  sem('background', 'neutral', 1),
  sem('surface', 'neutral', 2),
  // surface-subtle is the step-2 "subtle background" job under a contextual
  // name; same step as surface by design (report §9 canonical list).
  sem('surface-subtle', 'neutral', 2),
  sem('surface-hover', 'neutral', 3),
  sem('surface-active', 'neutral', 4),
  sem('surface-strong', 'neutral', 5),
  sem('border-subtle', 'neutral', 6),
  sem('border', 'neutral', 7),
  sem('border-strong', 'neutral', 8),
  sem('text', 'neutral', 12),
  sem('text-muted', 'neutral', 11),
  sem('text-disabled', 'neutral', 8),
  sem('text-inverse', 'neutral', 1),
  sem('brand', 'primary', 9),
  sem('brand-hover', 'primary', 10),
  // Step 10 is the solid-hover/active job; there is no deeper solid step.
  sem('brand-active', 'primary', 10),
  sem('on-brand', 'primary', 'on-solid'),
  sem('brand-subtle', 'primary', 3),
  sem('brand-text', 'primary', 11),
  sem('brand-border', 'primary', 8),
  sem('link', 'primary', 11),
  sem('focus', 'primary', 8),
  ...(['success', 'warning', 'danger', 'info'] as FamilyName[]).flatMap((f) => [
    sem(f, f, 9),
    sem(`${f}-hover`, f, 10),
    sem(`on-${f}`, f, 'on-solid'),
    sem(`${f}-subtle`, f, 3),
    sem(`${f}-text`, f, 11),
    sem(`${f}-border`, f, 8),
  ]),
  sem('chart-brand', 'primary', 9),
  sem('chart-neutral', 'neutral', 9),
  sem('chart-success', 'success', 9),
  sem('chart-warning', 'warning', 9),
  sem('chart-danger', 'danger', 9),
  sem('chart-info', 'info', 9),
];

/** Component layer (report §9): aliases onto semantic tokens only. */
export interface ComponentToken { name: string; alias: string }
const comp = (name: string, alias: string): ComponentToken => ({ name, alias });
export const COMPONENT_TOKENS: ComponentToken[] = [
  comp('button-primary-background', 'brand'),
  comp('button-primary-background-hover', 'brand-hover'),
  comp('button-primary-background-active', 'brand-active'),
  comp('button-primary-text', 'on-brand'),
  comp('button-primary-border', 'brand-border'),
  comp('button-secondary-background', 'surface'),
  comp('button-secondary-background-hover', 'surface-hover'),
  comp('button-secondary-text', 'text'),
  comp('button-secondary-border', 'border'),
  comp('input-background', 'background'),
  comp('input-border', 'border'),
  comp('input-border-focus', 'focus'),
  comp('input-text', 'text'),
  comp('input-placeholder', 'text-muted'),
  comp('card-background', 'surface'),
  comp('card-border', 'border-subtle'),
  comp('badge-background', 'brand-subtle'),
  comp('badge-text', 'brand-text'),
  ...(['success', 'warning', 'danger', 'info'] as const).flatMap((f) => [
    comp(`alert-${f}-background`, `${f}-subtle`),
    comp(`alert-${f}-text`, `${f}-text`),
    comp(`alert-${f}-border`, `${f}-border`),
  ]),
];

/** Primitive reference a semantic token aliases, e.g. neutral-2. */
export const semanticRef = (t: SemanticToken): string =>
  t.step === 'on-solid' ? `${t.family}-on-solid` : `${t.family}-${t.step}`;
/** Resolved hex of a semantic token in a mode. */
export function semanticHex(s: ColorSystem, m: ModeKey, t: SemanticToken): string {
  return t.step === 'on-solid' ? onHex(s, m, t.family) : hex(s, m, t.family, t.step);
}
/** All canonical semantic tokens resolved to hex for a mode (kebab names). */
export function semantic(s: ColorSystem, m: ModeKey): Record<string, string> {
  return Object.fromEntries(SEMANTIC_TOKENS.map((t) => [t.name, semanticHex(s, m, t)]));
}

// ---------------------------------------------------------------------------
// Categorical chart palette — honesty layer (report §8/§14.5).
// Default 7 series. Every exported mark is filtered to >=3:1 against the
// mode background (lightness shifted minimally, hue/chroma kept, separation
// recomputed). passes=false is surfaced in every export, never silent.
// ---------------------------------------------------------------------------
const CVD_TYPES = ['protan', 'deutan', 'tritan'] as const;
// Core Oklch hue may be number (today) or number|null (powerless-hue fix);
// normalize at this boundary so adapters work with either.
type CoreOklch = { l: number; c: number; h: number; alpha?: number };
const coreOklch = (c: Oklch): CoreOklch => ({ l: c.l, c: c.c, h: c.h ?? 0, alpha: c.alpha });

function measureSeparation(colors: ChartColor[], threshold: number) {
  let minDeltaE = Infinity;
  const byCvd = { protan: Infinity, deutan: Infinity, tritan: Infinity };
  const simulated = colors.map((c) =>
    CVD_TYPES.map((t) => simulateCvd(coreOklch(c.oklch) as never, t) as unknown as CoreOklch));
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      minDeltaE = Math.min(minDeltaE,
        deltaEOK(coreOklch(colors[i]!.oklch) as never, coreOklch(colors[j]!.oklch) as never));
      CVD_TYPES.forEach((t, k) => {
        byCvd[t] = Math.min(byCvd[t],
          deltaEOK(simulated[i]![k] as never, simulated[j]![k] as never));
      });
    }
  }
  const minCvdDeltaE = Math.min(byCvd.protan, byCvd.deutan, byCvd.tritan);
  const worst = Math.min(minDeltaE, minCvdDeltaE);
  return {
    minDeltaE: round(minDeltaE), minCvdDeltaE: round(minCvdDeltaE),
    byCvd: {
      protan: round(byCvd.protan), deutan: round(byCvd.deutan), tritan: round(byCvd.tritan),
    },
    threshold,
    passes: worst >= threshold,
    severity: (worst >= threshold ? 'pass' : worst >= 0.04 ? 'warn' : 'fail') as
      'pass' | 'warn' | 'fail',
  };
}

/** Shift lightness until the mark reaches 3:1 on bg; hue/chroma untouched. */
function filterBackground(colors: ChartColor[], mode: 'light' | 'dark', bg: string): ChartColor[] {
  return colors.map((color) => {
    if (contrastHex(color.hex, bg) >= CHART_BACKGROUND_MIN_CONTRAST) return color;
    const dir = mode === 'light' ? -1 : 1;
    let { l } = color.oklch;
    let hexValue = color.hex;
    for (let i = 0; i < 60 && contrastHex(hexValue, bg) < CHART_BACKGROUND_MIN_CONTRAST; i++) {
      l = Math.min(0.95, Math.max(0.25, l + dir * 0.01));
      hexValue = oklchToHex(coreOklch({ ...color.oklch, l }) as never).toLowerCase();
      if (l <= 0.25 || l >= 0.95) break;
    }
    return { ...color, oklch: { ...color.oklch, l: round(l) }, hex: hexValue };
  });
}

function enrich(
  s: ColorSystem, mode: 'light' | 'dark', palette: CategoricalPalette,
  source: 'solver' | 'generated',
): CategoricalReport {
  const bg = hex(s, mode, 'neutral', 1);
  const colors = filterBackground(
    palette.colors.map((c) => ({ ...c, hex: c.hex.toLowerCase() })), mode, bg);
  const separation = measureSeparation(colors, palette.separation.threshold ?? 0.07);
  const contrasts = colors.map((c) => contrastHex(c.hex, bg));
  const failingIndexes = colors
    .filter((_, i) => (contrasts[i] ?? 0) < CHART_BACKGROUND_MIN_CONTRAST)
    .map((c) => c.index);
  const background = {
    hex: bg,
    minContrast: round(Math.min(...contrasts), 2),
    threshold: CHART_BACKGROUND_MIN_CONTRAST as 3,
    passes: failingIndexes.length === 0,
    failingIndexes,
  };
  const warnings: string[] = [];
  if (!separation.passes) {
    warnings.push(
      `chart separation passes=false (${mode}): min CVD deltaEOK ${separation.minCvdDeltaE} `
      + `< threshold ${separation.threshold} for ${colors.length} series — `
      + 'use direct labels, fewer series (7 max recommended), or accept confusable series.');
  }
  if (!background.passes) {
    warnings.push(
      `chart background passes=false (${mode}): series ${failingIndexes.join(', ')} below `
      + `${CHART_BACKGROUND_MIN_CONTRAST}:1 on background ${bg}.`);
  }
  return {
    colors, mode, count: colors.length, source, separation, background,
    passes: separation.passes && background.passes, warnings,
  };
}

/**
 * Chart palette report for one mode: the solver's series when present,
 * otherwise generated (default 7) from the primary solid hue so hand-built
 * systems still export honest chart colors. Background-filtered either way.
 */
export function categorical(s: ColorSystem, m: ModeKey): CategoricalReport {
  const mode = m.startsWith('dark') ? 'dark' : 'light';
  const fromMeta = s.meta?.categorical?.[mode];
  if (fromMeta && fromMeta.colors.length > 0) return enrich(s, mode, fromMeta, 'solver');
  const primary = step(s, m, 'primary', 9).oklch;
  const generated = categoricalPalette({
    count: CATEGORICAL_DEFAULT_COUNT,
    mode,
    seedHue: primary.h === null || primary.c < 0.02 ? undefined : primary.h,
  }) as unknown as CategoricalPalette;
  return enrich(s, mode, generated, 'generated');
}

/** Both modes' categorical reports — the API Studio/CLI surface. */
export function categoricalReport(
  s: ColorSystem,
): { light: CategoricalReport; dark: CategoricalReport } {
  return { light: categorical(s, 'light'), dark: categorical(s, 'dark') };
}

export { FAMILIES };
