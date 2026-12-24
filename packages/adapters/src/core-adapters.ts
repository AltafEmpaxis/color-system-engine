import type { Adapter, ColorSystem, FamilyName, ModeKey } from './types.js';
import { FAMILIES, MODES } from './types.js';
import { hex, jsonFile, luminance, oklchCss, onHex, round, semantic, step, textFile } from './shared.js';

const MODE_SELECTOR: Record<ModeKey, string> = {
  light: ':root',
  dark: ':root[data-theme="dark"]',
  'light-high-contrast': ':root[data-theme="light-high-contrast"]',
  'dark-high-contrast': ':root[data-theme="dark-high-contrast"]',
};

function cssVars(s: ColorSystem, mode: ModeKey, prefix: string): string[] {
  const lines: string[] = [];
  for (const f of FAMILIES) {
    for (let n = 1; n <= 12; n++) {
      lines.push(`  ${prefix}${f}-${n}: ${oklchCss(step(s, mode, f, n))};`);
    }
    lines.push(`  ${prefix}${f}-on-solid: ${onHex(s, mode, f)};`);
  }
  for (const [name, value] of Object.entries(semantic(s, mode))) {
    const kebab = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    lines.push(`  ${prefix}${kebab}: ${value};`);
  }
  return lines;
}

export const cssAdapter: Adapter = {
  id: 'css', label: 'CSS custom properties',
  honesty: 'Native format: OKLCH custom properties per mode (light on :root, other modes via data-theme selectors).',
  export: (s) => [textFile('tokens.css', [
    '/* Color System Engine — CSS custom properties (OKLCH). */',
    ...MODES.flatMap((m) => [`${MODE_SELECTOR[m]} {`, ...cssVars(s, m, '--color-'), '}']),
  ].join('\n'), 'text/css')],
};

export const tailwindAdapter: Adapter = {
  id: 'tailwind', label: 'Tailwind CSS v4 @theme',
  honesty: 'Native format: Tailwind v4 @theme --color-* tokens (light); dark/high-contrast remap the same variables under data-theme selectors.',
  export: (s) => [textFile('tailwind-theme.css', [
    '/* Color System Engine — Tailwind CSS v4 theme. Import after tailwindcss. */',
    '@theme {',
    ...cssVars(s, 'light', '--color-'),
    ...FAMILIES.map((f) => `  --color-${f}: ${oklchCss(step(s, 'light', f, 9))};`),
    '}',
    ...MODES.slice(1).flatMap((m) => [`${MODE_SELECTOR[m]} {`, ...cssVars(s, m, '--color-'), '}']),
  ].join('\n'), 'text/css')],
};

const MUI_INTENTIONS: Record<string, FamilyName> = {
  primary: 'primary', secondary: 'secondary', error: 'danger',
  warning: 'warning', info: 'info', success: 'success',
};

function muiPalette(s: ColorSystem, mode: 'light' | 'dark') {
  const palette: Record<string, unknown> = { mode };
  for (const [intention, family] of Object.entries(MUI_INTENTIONS)) {
    const around = [hex(s, mode, family, 8), hex(s, mode, family, 10)]
      .sort((a, b) => luminance(b) - luminance(a));
    palette[intention] = {
      main: hex(s, mode, family, 9), light: around[0], dark: around[1],
      contrastText: onHex(s, mode, family),
    };
  }
  // MUI grey is an absolute scale, so it always comes from the light neutral ramp.
  const greySteps: Record<string, number> = {
    '50': 1, '100': 2, '200': 3, '300': 4, '400': 6, '500': 8, '600': 9,
    '700': 10, '800': 11, '900': 12, A100: 3, A200: 5, A400: 8, A700: 10,
  };
  palette.grey = Object.fromEntries(
    Object.entries(greySteps).map(([k, n]) => [k, hex(s, 'light', 'neutral', n)]));
  palette.text = {
    primary: hex(s, mode, 'neutral', 12), secondary: hex(s, mode, 'neutral', 11),
    disabled: hex(s, mode, 'neutral', 8),
  };
  palette.background = { default: hex(s, mode, 'neutral', 1), paper: hex(s, mode, 'neutral', 2) };
  palette.divider = hex(s, mode, 'neutral', 6);
  palette.action = {
    active: hex(s, mode, 'neutral', 11), hover: hex(s, mode, 'neutral', 3),
    selected: hex(s, mode, 'neutral', 4), disabled: hex(s, mode, 'neutral', 8),
    disabledBackground: hex(s, mode, 'neutral', 3), focus: hex(s, mode, 'primary', 8),
  };
  palette.common = { black: '#000000', white: '#ffffff' };
  palette.contrastThreshold = 4.5;
  palette.tonalOffset = 0.2;
  return palette;
}

export const muiAdapter: Adapter = {
  id: 'mui', label: 'MUI colors.json (hex)',
  honesty: 'Native MUI palette shape with hex values only (light + dark); wide-gamut colors are the gamut-mapped sRGB hex.',
  export: (s) => [jsonFile('colors.json', {
    light: { palette: muiPalette(s, 'light') },
    dark: { palette: muiPalette(s, 'dark') },
  })],
};

function dtcgPrimitives(s: ColorSystem, mode: ModeKey) {
  const color: Record<string, unknown> = { $type: 'color' };
  for (const f of FAMILIES) {
    const group: Record<string, unknown> = {};
    for (let n = 1; n <= 12; n++) {
      const c = step(s, mode, f, n);
      group[String(n)] = {
        $value: {
          colorSpace: 'oklch',
          components: [round(c.oklch.l), round(c.oklch.c), round(c.oklch.h, 2)],
          alpha: c.oklch.alpha ?? 1, hex: c.hex.toLowerCase(),
        },
      };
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
  return { color };
}

const DTCG_SEMANTIC: Record<string, string> = {
  background: '{color.neutral.1}', surface: '{color.neutral.2}',
  'surface-hover': '{color.neutral.3}', border: '{color.neutral.7}',
  'border-strong': '{color.neutral.8}', text: '{color.neutral.12}',
  'text-muted': '{color.neutral.11}', 'text-disabled': '{color.neutral.8}',
  brand: '{color.primary.9}', 'brand-hover': '{color.primary.10}',
  'on-brand': '{color.primary.on-solid}', 'brand-subtle': '{color.primary.3}',
  success: '{color.success.9}', warning: '{color.warning.9}',
  danger: '{color.danger.9}', info: '{color.info.9}',
};

export const dtcgAdapter: Adapter = {
  id: 'dtcg', label: 'DTCG 2025.10 tokens + resolver',
  honesty: 'Native DTCG 2025.10: structured OKLCH color objects with hex fallback, semantic alias references, and a resolver file for the four modes. Resolver tool support is still uneven, so per-mode primitive files are also emitted flat.',
  export: (s) => [
    ...MODES.map((m) => jsonFile(`tokens/primitives.${m}.tokens.json`, dtcgPrimitives(s, m))),
    jsonFile('tokens/semantic.tokens.json', {
      color: {
        $type: 'color',
        semantic: Object.fromEntries(
          Object.entries(DTCG_SEMANTIC).map(([k, v]) => [k, { $value: v }])),
      },
    }),
    jsonFile('tokens.resolver.json', {
      $schema: 'https://www.designtokens.org/schemas/2025.10/resolver.json',
      name: 'color-system-engine',
      version: '2025.10',
      sets: { core: { sources: [{ $ref: 'tokens/semantic.tokens.json' }] } },
      modifiers: {
        theme: {
          contexts: Object.fromEntries(MODES.map((m) => [m, [{ $ref: `tokens/primitives.${m}.tokens.json` }]])),
          default: 'light',
        },
      },
      resolutionOrder: [{ $ref: '#/sets/core' }, { $ref: '#/modifiers/theme' }],
    }),
  ],
};

export const jsonAdapter: Adapter = {
  id: 'json', label: 'Plain system JSON',
  honesty: 'Native format: the solved ColorSystem exactly as built (config, modes, meta).',
  export: (s) => [jsonFile('color-system.json', s)],
};
