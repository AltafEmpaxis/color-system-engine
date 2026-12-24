import { oklchToHex } from '../core/index.js';
import type {
  Adapter, CategoricalReport, ColorSystem, FamilyName, ModeKey,
} from './types.js';
import { FAMILIES, MODES } from './types.js';
import {
  categorical, categoricalReport, COMPONENT_TOKENS, hex, jsonFile, luminance,
  oklchCss, oklchValueCss, onHex, rgba, round, SEMANTIC_TOKENS, semanticHex,
  semanticRef, step, SYSTEM_VERSION, textFile,
} from './shared.js';

const MODE_SELECTOR: Record<ModeKey, string> = {
  light: ':root',
  dark: ':root[data-theme="dark"]',
  'light-high-contrast': ':root[data-theme="light-high-contrast"]',
  'dark-high-contrast': ':root[data-theme="dark-high-contrast"]',
};
const COLOR_SCHEME: Record<ModeKey, string> = {
  light: 'light', dark: 'dark',
  'light-high-contrast': 'light', 'dark-high-contrast': 'dark',
};

/** Primitive vars for a mode: hex fallback line first, OKLCH after (cascade). */
function primitiveVars(s: ColorSystem, mode: ModeKey, prefix: string): string[] {
  const lines: string[] = [];
  for (const f of FAMILIES) {
    for (let n = 1; n <= 12; n++) {
      const c = step(s, mode, f, n);
      lines.push(`  ${prefix}${f}-${n}: ${c.hex.toLowerCase()};`);
      lines.push(`  ${prefix}${f}-${n}: ${oklchCss(c)};`);
    }
    lines.push(`  ${prefix}${f}-on-solid: ${onHex(s, mode, f)};`);
    // Bare family var = solid step, in EVERY mode block so a dark remap
    // never leaves the light solid behind (Tailwind included).
    lines.push(`  ${prefix}${f}: ${oklchCss(step(s, mode, f, 9))};`);
  }
  return lines;
}

/**
 * Semantic + component vars from the canonical table (shared.ts).
 * style 'ref': var() aliases onto primitives — declared once, mode remap
 *   of primitives carries them (CSS adapter).
 * style 'value': resolved OKLCH/hex per mode (Tailwind @theme, where the
 *   token must exist in @theme to generate utilities).
 */
function semanticVars(
  s: ColorSystem, mode: ModeKey, prefix: string, style: 'ref' | 'value',
): string[] {
  const lines: string[] = [];
  for (const t of SEMANTIC_TOKENS) {
    // Bare family names (success/warning/...) already exist as primitive
    // solid vars; the semantic meaning is the same step, so no duplicate.
    if ((FAMILIES as string[]).includes(t.name)) continue;
    if (style === 'ref') {
      lines.push(`  ${prefix}${t.name}: var(${prefix}${semanticRef(t)});`);
    } else if (t.step === 'on-solid') {
      lines.push(`  ${prefix}${t.name}: ${onHex(s, mode, t.family)};`);
    } else {
      lines.push(`  ${prefix}${t.name}: ${oklchCss(step(s, mode, t.family, t.step))};`);
    }
  }
  for (const t of COMPONENT_TOKENS) {
    if (style === 'ref') {
      lines.push(`  ${prefix}${t.name}: var(${prefix}${t.alias});`);
    } else {
      const target = SEMANTIC_TOKENS.find((x) => x.name === t.alias);
      lines.push(`  ${prefix}${t.name}: ${target ? semanticHex(s, mode, target) : '#000000'};`);
    }
  }
  return lines;
}

function chartVars(report: CategoricalReport, prefix: string): string[] {
  const lines = report.colors.map(
    (c) => `  ${prefix}chart-${c.index}: ${oklchValueCss(c.oklch)}; /* ${c.hex} */`);
  if (!report.passes) {
    lines.unshift(`  /* WARNING chart ${report.mode} passes=false: ${report.warnings.join(' ')} */`);
  }
  return lines;
}

function modeBlock(
  s: ColorSystem, mode: ModeKey, selector: string,
  opts: { semantic: 'ref' | 'value' | 'none'; chart: boolean },
): string[] {
  return [
    `${selector} {`,
    `  color-scheme: ${COLOR_SCHEME[mode]};`,
    ...primitiveVars(s, mode, '--color-'),
    ...(opts.semantic === 'none' ? [] : semanticVars(s, mode, '--color-', opts.semantic)),
    ...(opts.chart ? chartVars(categorical(s, mode), '--color-') : []),
    '}',
  ];
}

/**
 * Forced-colors (Windows High Contrast): semantic roles resolve to system
 * colors so the OS palette wins. Meaning families collapse to CanvasText on
 * purpose — success/danger must be carried by icon + label, never hue alone.
 * Chart series cycle only 4 system colors: 7+ series cannot stay distinct
 * here, so a direct label per series is required (no fake identity).
 */
const FORCED_COLORS: Record<string, string> = {
  background: 'Canvas', surface: 'Canvas', 'surface-subtle': 'Canvas',
  'surface-hover': 'Canvas', 'surface-active': 'Highlight',
  'surface-strong': 'Canvas', text: 'CanvasText', 'text-muted': 'GrayText',
  'text-disabled': 'GrayText', 'text-inverse': 'HighlightText',
  'border-subtle': 'CanvasText', border: 'ButtonBorder',
  'border-strong': 'CanvasText', brand: 'ButtonFace',
  'brand-hover': 'ButtonFace', 'brand-active': 'Highlight',
  'on-brand': 'ButtonText', 'brand-subtle': 'Canvas',
  'brand-text': 'LinkText', 'brand-border': 'Highlight',
  link: 'LinkText', focus: 'Highlight',
};
function forcedColorsBlock(s: ColorSystem): string {
  const lines = ['@media (forced-colors: active) {', '  :root {'];
  for (const t of SEMANTIC_TOKENS) {
    if ((FAMILIES as string[]).includes(t.name)) continue;
    const value = FORCED_COLORS[t.name]
      ?? (t.name.endsWith('-subtle') ? 'Canvas'
        : t.name.startsWith('on-') ? 'ButtonText' : 'CanvasText');
    lines.push(`    --color-${t.name}: ${value};`);
  }
  const chartSystem = ['CanvasText', 'Highlight', 'GrayText', 'LinkText'];
  const count = categorical(s, 'light').count;
  lines.push('    /* Chart: only 4 system colors cycle — direct label per series required. */');
  for (let i = 1; i <= count; i++) {
    lines.push(`    --color-chart-${i}: ${chartSystem[(i - 1) % chartSystem.length]};`);
  }
  lines.push('  }', '}');
  return lines.join('\n');
}

export const cssAdapter: Adapter = {
  id: 'css', label: 'CSS custom properties',
  honesty: 'Native format: OKLCH custom properties per mode (hex fallback first; light on :root, other modes via data-theme, dark also as prefers-color-scheme default), canonical semantic + component aliases as var() references onto primitives, categorical chart series with passes=false warnings inline, and a forced-colors system-color mapping.',
  export: (s) => [textFile('tokens.css', [
    `/* Color System Engine v${SYSTEM_VERSION} — CSS custom properties (OKLCH). */`,
    // Light carries primitives + semantic/component refs + chart; other
    // modes remap primitives + chart only, refs follow automatically.
    ...modeBlock(s, 'light', ':root', { semantic: 'ref', chart: true }),
    ...MODES.slice(1).flatMap((m) =>
      modeBlock(s, m, MODE_SELECTOR[m], { semantic: 'none', chart: true })),
    '@media (prefers-color-scheme: dark) {',
    ...modeBlock(s, 'dark', ':root:not([data-theme])', { semantic: 'none', chart: true })
      .map((l) => `  ${l}`),
    '}',
    forcedColorsBlock(s),
  ].join('\n'), 'text/css')],
};

export const tailwindAdapter: Adapter = {
  id: 'tailwind', label: 'Tailwind CSS v4 @theme',
  honesty: 'Native format: Tailwind v4 @theme --color-* tokens (light, primitives + canonical semantic/component + chart); @custom-variant dark binds the dark: variant to the same data-theme switch that remaps the variables for dark/high-contrast.',
  export: (s) => [textFile('tailwind-theme.css', [
    `/* Color System Engine v${SYSTEM_VERSION} — Tailwind CSS v4 theme. Import after tailwindcss. */`,
    '@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));',
    '@theme {',
    ...primitiveVars(s, 'light', '--color-'),
    ...semanticVars(s, 'light', '--color-', 'value'),
    ...chartVars(categorical(s, 'light'), '--color-'),
    '}',
    ...MODES.slice(1).flatMap((m) => [
      `${MODE_SELECTOR[m]} {`,
      `  color-scheme: ${COLOR_SCHEME[m]};`,
      ...primitiveVars(s, m, '--color-'),
      ...semanticVars(s, m, '--color-', 'value'),
      ...chartVars(categorical(s, m), '--color-'),
      '}',
    ]),
  ].join('\n'), 'text/css')],
};

const DATAVIZ_NOT_PROVIDED = {
  sequential: 'not provided: report §8 gives rules (monotonic lightness, 5/7/9 classes) but no exact lightness/chroma ladder, so no palette is invented here.',
  diverging: 'not provided: report §8 gives rules (meaningful midpoint, blue-orange arms, odd classes) but no exact arm values, so no palette is invented here.',
};

export const datavizAdapter: Adapter = {
  id: 'dataviz', label: 'Data-viz categorical palette',
  honesty: 'Native format: categorical chart series (default 7) for light and dark backgrounds, every mark filtered to >=3:1 on its background, with measured separation (authored + CVD-simulated), background contrast, and passes/warnings reported in JSON and as CSS comments. passes=false is never hidden. Sequential/diverging palettes are not provided (see notProvided).',
  export: (s) => {
    const report = categoricalReport(s);
    const block = (selector: string, palette: CategoricalReport): string[] => [
      `${selector} {`,
      ...chartVars(palette, '--color-'),
      '}',
    ];
    const jsonSide = (palette: CategoricalReport) => ({
      count: palette.count,
      source: palette.source,
      colors: palette.colors.map((c) => ({
        index: c.index, hex: c.hex,
        oklch: {
          l: round(c.oklch.l), c: round(c.oklch.c),
          h: c.oklch.h === null ? null : round(c.oklch.h, 2),
        },
      })),
      separation: palette.separation,
      background: palette.background,
      passes: palette.passes,
      warnings: palette.warnings,
    });
    return [
      textFile('dataviz.css', [
        `/* Color System Engine v${SYSTEM_VERSION} — categorical chart palette (OKLCH). */`,
        ...block(':root', report.light),
        ...block(':root[data-theme="dark"]', report.dark),
      ].join('\n'), 'text/css'),
      jsonFile('dataviz.json', {
        _honesty: datavizAdapter.honesty,
        version: SYSTEM_VERSION,
        light: jsonSide(report.light),
        dark: jsonSide(report.dark),
        notProvided: DATAVIZ_NOT_PROVIDED,
      }),
    ];
  },
};

// ---------------------------------------------------------------------------
// MUI — official alpha action/text/divider values (MUI createPalette
// defaults), tonal light/dark from main, own grey ladder, paper elevation.
// contrastText keeps the max-ratio pick: a light solid gets dark text when
// white would fail AA (report §9); contrastThreshold 4.5 (MUI default is 3).
// ---------------------------------------------------------------------------
const MUI_INTENTIONS: Record<string, FamilyName> = {
  primary: 'primary', secondary: 'secondary', error: 'danger',
  warning: 'warning', info: 'info', success: 'success',
};
const MUI_ALPHA = {
  light: {
    text: { primary: 0.87, secondary: 0.6, disabled: 0.38 }, divider: 0.12,
    action: {
      active: 0.54, hover: 0.04, selected: 0.08, disabled: 0.26,
      disabledBackground: 0.12, focus: 0.12,
    },
    opacity: { hover: 0.04, selected: 0.08, disabled: 0.38, focus: 0.12, activated: 0.12 },
  },
  dark: {
    text: { primary: 1, secondary: 0.7, disabled: 0.5 }, divider: 0.12,
    action: {
      active: 1, hover: 0.08, selected: 0.16, disabled: 0.3,
      disabledBackground: 0.12, focus: 0.12,
    },
    opacity: { hover: 0.08, selected: 0.16, disabled: 0.38, focus: 0.12, activated: 0.24 },
  },
} as const;

function tonalHex(s: ColorSystem, mode: 'light' | 'dark', family: FamilyName, dl: number): string {
  const main = step(s, mode, family, 9).oklch;
  const mainLum = luminance(hex(s, mode, family, 9));
  // Tonal shift of main (report §9: light L+0.08..0.12, dark L-0.08..0.12),
  // widened only until luminance ordering vs the rendered main hex holds.
  for (let mag = Math.abs(dl); mag <= 0.55; mag += 0.02) {
    const l = Math.min(0.95, Math.max(0.12, main.l + Math.sign(dl) * mag));
    const value = oklchToHex({ l, c: main.c * 0.92, h: main.h ?? 0 } as never).toLowerCase();
    if (dl > 0 ? luminance(value) > mainLum : luminance(value) < mainLum) return value;
    if (l <= 0.12 || l >= 0.95) return value;
  }
  return hex(s, mode, family, 9);
}

function muiPalette(s: ColorSystem, mode: 'light' | 'dark') {
  const palette: Record<string, unknown> = { mode };
  for (const [intention, family] of Object.entries(MUI_INTENTIONS)) {
    palette[intention] = {
      main: hex(s, mode, family, 9),
      light: tonalHex(s, mode, family, 0.1),
      dark: tonalHex(s, mode, family, -0.1),
      contrastText: onHex(s, mode, family),
    };
  }
  // MUI grey is an absolute scale: own monotonic lightness ladder in the
  // neutral hue (light ramp), accent greys tinted toward primary.
  const neutral = step(s, 'light', 'neutral', 9).oklch;
  const primary = step(s, 'light', 'primary', 9).oklch;
  const greyL: Record<string, number> = {
    '50': 0.985, '100': 0.965, '200': 0.93, '300': 0.87, '400': 0.78,
    '500': 0.68, '600': 0.58, '700': 0.48, '800': 0.38, '900': 0.27,
  };
  const grey: Record<string, string> = {};
  for (const [k, l] of Object.entries(greyL)) {
    grey[k] = oklchToHex({ l, c: Math.min(neutral.c, 0.02), h: neutral.h ?? 0 } as never)
      .toLowerCase();
  }
  const accentL: Record<string, number> = { A100: 0.95, A200: 0.9, A400: 0.68, A700: 0.47 };
  for (const [k, l] of Object.entries(accentL)) {
    grey[k] = oklchToHex({
      l, c: Math.min(0.07, primary.c * 0.4), h: primary.h ?? 0,
    } as never).toLowerCase();
  }
  palette.grey = grey;
  const alpha = MUI_ALPHA[mode];
  const base = hex(s, mode, 'neutral', 12);
  palette.text = {
    primary: rgba(base, alpha.text.primary),
    secondary: rgba(base, alpha.text.secondary),
    disabled: rgba(base, alpha.text.disabled),
  };
  // Paper is the elevated surface: never darker than default in light
  // (white), one step lighter than default in dark (surface = neutral-2).
  palette.background = mode === 'light'
    ? { default: hex(s, mode, 'neutral', 1), paper: '#ffffff' }
    : { default: hex(s, mode, 'neutral', 1), paper: hex(s, mode, 'neutral', 2) };
  palette.divider = rgba(base, alpha.divider);
  palette.action = {
    active: rgba(base, alpha.action.active),
    hover: rgba(base, alpha.action.hover),
    hoverOpacity: alpha.opacity.hover,
    selected: rgba(base, alpha.action.selected),
    selectedOpacity: alpha.opacity.selected,
    disabled: rgba(base, alpha.action.disabled),
    disabledBackground: rgba(base, alpha.action.disabledBackground),
    disabledOpacity: alpha.opacity.disabled,
    focus: rgba(base, alpha.action.focus),
    focusOpacity: alpha.opacity.focus,
    activatedOpacity: alpha.opacity.activated,
  };
  palette.common = { black: '#000000', white: '#ffffff' };
  palette.contrastThreshold = 4.5;
  // No tonalOffset: light/dark are explicit tonal shifts of main.
  return palette;
}

export const muiAdapter: Adapter = {
  id: 'mui', label: 'MUI colors.json (hex)',
  honesty: 'Native MUI palette shape (light + dark): hex intentions with tonal light/dark, own grey ladder, official MUI alpha values for text/divider/action with opacity fields, paper elevation (white in light, surface step in dark), contrastThreshold 4.5 (MUI default 3) and max-ratio contrastText (dark text on light solids where white fails AA). Wide-gamut colors are gamut-mapped sRGB hex.',
  export: (s) => [jsonFile('colors.json', {
    version: SYSTEM_VERSION,
    light: { palette: muiPalette(s, 'light') },
    dark: { palette: muiPalette(s, 'dark') },
  })],
};

// ---------------------------------------------------------------------------
// DTCG 2025.10 (Final Community Group Report, not a W3C Standard):
// primitives per mode (families + chart series), one semantic file with the
// canonical aliases + component layer, resolver over the four modes.
// ---------------------------------------------------------------------------
function dtcgColor(c: { l: number; c: number; h: number | null; alpha?: number }, hexValue: string) {
  return {
    $value: {
      colorSpace: 'oklch',
      components: [round(c.l), round(c.c), c.h === null ? 'none' : round(c.h, 2)],
      alpha: c.alpha ?? 1,
      hex: hexValue.toLowerCase(),
    },
  };
}

function dtcgPrimitives(s: ColorSystem, mode: ModeKey) {
  const color: Record<string, unknown> = { $type: 'color' };
  for (const f of FAMILIES) {
    const group: Record<string, unknown> = {};
    for (let n = 1; n <= 12; n++) {
      const c = step(s, mode, f, n);
      group[String(n)] = dtcgColor(c.oklch, c.hex);
    }
    const on = onHex(s, mode, f);
    group['on-solid'] = {
      $value: {
        colorSpace: 'srgb',
        components: [1, 3, 5].map((i) => round(parseInt(on.slice(i, i + 2), 16) / 255)),
        alpha: 1, hex: on,
      },
    };
    color[f] = group;
  }
  const chart: Record<string, unknown> = {};
  for (const c of categorical(s, mode).colors) {
    chart[String(c.index)] = dtcgColor(c.oklch, c.hex);
  }
  color.chart = chart;
  return {
    $extensions: { 'color-system-engine': { version: SYSTEM_VERSION } },
    color,
  };
}

export const dtcgAdapter: Adapter = {
  id: 'dtcg', label: 'DTCG 2025.10 tokens + resolver',
  honesty: 'Native DTCG 2025.10 (Final Community Group Report, not a W3C Standard): structured OKLCH color objects with hex fallback (powerless hue as "none"), canonical semantic aliases + component layer + chart tokens, and a resolver file for the four modes. Resolver tool support is still uneven, so per-mode primitive files are also emitted flat.',
  export: (s) => {
    const chartCount = Math.max(categorical(s, 'light').count, categorical(s, 'dark').count);
    const semanticTokens: Record<string, unknown> = {};
    for (const t of SEMANTIC_TOKENS) {
      semanticTokens[t.name] = {
        $value: t.step === 'on-solid'
          ? `{color.${t.family}.on-solid}` : `{color.${t.family}.${t.step}}`,
      };
    }
    for (let i = 1; i <= chartCount; i++) {
      semanticTokens[`chart-${i}`] = { $value: `{color.chart.${i}}` };
    }
    return [
      ...MODES.map((m) => jsonFile(`tokens/primitives.${m}.tokens.json`, dtcgPrimitives(s, m))),
      jsonFile('tokens/semantic.tokens.json', {
        $extensions: { 'color-system-engine': { version: SYSTEM_VERSION } },
        color: {
          $type: 'color',
          semantic: semanticTokens,
          component: Object.fromEntries(COMPONENT_TOKENS.map((t) => [
            t.name, { $value: `{color.semantic.${t.alias}}` },
          ])),
        },
      }),
      jsonFile('tokens.resolver.json', {
        $schema: 'https://www.designtokens.org/schemas/2025.10/resolver.json',
        name: 'color-system-engine',
        version: '2025.10',
        description: `System version ${SYSTEM_VERSION}; the version field above is the resolver schema version.`,
        sets: { core: { sources: [{ $ref: 'tokens/semantic.tokens.json' }] } },
        modifiers: {
          theme: {
            contexts: Object.fromEntries(MODES.map((m) => [m, [{ $ref: `tokens/primitives.${m}.tokens.json` }]])),
            default: 'light',
          },
        },
        resolutionOrder: [{ $ref: '#/sets/core' }, { $ref: '#/modifiers/theme' }],
      }),
    ];
  },
};

export const jsonAdapter: Adapter = {
  id: 'json', label: 'Plain system JSON',
  honesty: 'Native format: the solved ColorSystem (config, modes, meta) with export version and the categorical report (passes/background/warnings) enriched into meta.categorical.',
  export: (s) => [jsonFile('color-system.json', {
    version: SYSTEM_VERSION,
    ...s,
    meta: { ...s.meta, categorical: categoricalReport(s) },
  })],
};
