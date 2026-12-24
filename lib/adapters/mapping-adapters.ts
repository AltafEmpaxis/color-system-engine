import type { Adapter, ColorSystem, FamilyName, ModeKey } from './types.js';
import { FAMILIES, MODES } from './types.js';
import {
  categorical, hex, hexToRgb01, jsonFile, onHex, round, SEMANTIC_TOKENS,
  semanticHex, textFile,
} from './shared.js';

const MAPPING = 'Naming/mapping onto another system\'s vocabulary from our solved OKLCH roles — not that system\'s native generation.';

// ---------- Material 3 role names ----------
function materialScheme(s: ColorSystem, m: ModeKey): Record<string, string> {
  const other: ModeKey = m.startsWith('dark') ? 'light' : 'dark';
  const fam = (f: FamilyName) => ({
    solid: hex(s, m, f, 9), on: onHex(s, m, f),
    container: hex(s, m, f, 3), onContainer: hex(s, m, f, 12),
    fixed: hex(s, 'light', f, 4), fixedDim: hex(s, 'light', f, 5),
    onFixed: hex(s, 'light', f, 12), onFixedVariant: hex(s, 'light', f, 11),
  });
  const p = fam('primary'), sec = fam('secondary'), t = fam('accent'), e = fam('danger');
  const n = (x: number) => hex(s, m, 'neutral', x);
  return {
    primary: p.solid, onPrimary: p.on, primaryContainer: p.container, onPrimaryContainer: p.onContainer,
    secondary: sec.solid, onSecondary: sec.on, secondaryContainer: sec.container, onSecondaryContainer: sec.onContainer,
    tertiary: t.solid, onTertiary: t.on, tertiaryContainer: t.container, onTertiaryContainer: t.onContainer,
    error: e.solid, onError: e.on, errorContainer: e.container, onErrorContainer: e.onContainer,
    primaryFixed: p.fixed, primaryFixedDim: p.fixedDim, onPrimaryFixed: p.onFixed, onPrimaryFixedVariant: p.onFixedVariant,
    secondaryFixed: sec.fixed, secondaryFixedDim: sec.fixedDim, onSecondaryFixed: sec.onFixed, onSecondaryFixedVariant: sec.onFixedVariant,
    tertiaryFixed: t.fixed, tertiaryFixedDim: t.fixedDim, onTertiaryFixed: t.onFixed, onTertiaryFixedVariant: t.onFixedVariant,
    // Canonical surface = neutral-2; bright/dim flank it per mode direction.
    surfaceDim: m.startsWith('dark') ? n(1) : n(3), surface: n(2),
    surfaceBright: m.startsWith('dark') ? n(3) : n(1),
    surfaceContainerLowest: n(1), surfaceContainerLow: n(2), surfaceContainer: n(3),
    surfaceContainerHigh: n(4), surfaceContainerHighest: n(5),
    onSurface: n(12), onSurfaceVariant: n(11), surfaceVariant: n(4),
    outline: n(8), outlineVariant: n(6),
    inverseSurface: hex(s, other, 'neutral', 2), inverseOnSurface: hex(s, other, 'neutral', 12),
    inversePrimary: hex(s, other, 'primary', 9),
    scrim: '#000000', shadow: '#000000', surfaceTint: p.solid,
    background: n(1), onBackground: n(12),
  };
}
export const materialAdapter: Adapter = {
  id: 'material', label: 'Material 3 role mapping',
  honesty: `${MAPPING} Material 3 role names filled from OKLCH roles; this is not HCT / Material You dynamic-color generation.`,
  export: (s) => [jsonFile('material-theme.json', {
    _honesty: materialAdapter.honesty,
    schemes: Object.fromEntries(MODES.map((m) => [m, materialScheme(s, m)])),
  })],
};

// ---------- Fluent 2 alias names ----------
function fluentVars(s: ColorSystem, m: ModeKey): Record<string, string> {
  const n = (x: number) => hex(s, m, 'neutral', x);
  const p = (x: number) => hex(s, m, 'primary', x);
  return {
    colorNeutralForeground1: n(12), colorNeutralForeground2: n(11),
    colorNeutralForeground3: n(10), colorNeutralForeground4: n(9),
    colorNeutralForegroundDisabled: n(8), colorNeutralForegroundOnBrand: onHex(s, m, 'primary'),
    colorNeutralBackground1: n(1), colorNeutralBackground1Hover: n(2), colorNeutralBackground1Pressed: n(3),
    colorNeutralBackground2: n(2), colorNeutralBackground3: n(3), colorNeutralBackground4: n(4),
    colorNeutralBackground5: n(5), colorNeutralBackground6: n(6),
    colorNeutralStroke1: n(7), colorNeutralStroke2: n(6),
    colorBrandBackground: p(9), colorBrandBackgroundHover: p(10),
    colorBrandBackgroundPressed: p(10), colorBrandBackgroundSelected: p(9),
    colorBrandBackground2: p(3), colorBrandForeground1: p(11), colorBrandForeground2: p(12),
    colorBrandForegroundLink: p(11), colorBrandStroke1: p(8),
    colorCompoundBrandForeground1: p(11), colorSubtleBackground: n(2),
    colorStatusSuccessForeground1: hex(s, m, 'success', 11),
    colorStatusWarningForeground1: hex(s, m, 'warning', 11),
    colorStatusDangerForeground1: hex(s, m, 'danger', 11),
    colorStatusInformationForeground1: hex(s, m, 'info', 11),
  };
}
const cssBlock = (selector: string, vars: Record<string, string>, prefix: string) =>
  [`${selector} {`, ...Object.entries(vars).map(([k, v]) => `  ${prefix}${k}: ${v};`), '}'].join('\n');
export const fluentAdapter: Adapter = {
  id: 'fluent', label: 'Fluent 2 alias mapping',
  honesty: `${MAPPING} Fluent 2 alias token names filled from our roles.`,
  export: (s) => [textFile('fluent-tokens.css', [
    `/* ${fluentAdapter.honesty} */`,
    cssBlock(':root', fluentVars(s, 'light'), '--'),
    cssBlock(':root[data-theme="dark"]', fluentVars(s, 'dark'), '--'),
    cssBlock(':root[data-theme="light-high-contrast"]', fluentVars(s, 'light-high-contrast'), '--'),
    cssBlock(':root[data-theme="dark-high-contrast"]', fluentVars(s, 'dark-high-contrast'), '--'),
  ].join('\n'), 'text/css')],
};

// ---------- Primer functional names ----------
function primerVars(s: ColorSystem, m: ModeKey): Record<string, string> {
  const n = (x: number) => hex(s, m, 'neutral', x);
  return {
    'fgColor-default': n(12), 'fgColor-muted': n(11),
    'fgColor-onEmphasis': n(1), 'fgColor-onInverse': n(1),
    'fgColor-accent': hex(s, m, 'primary', 11), 'fgColor-success': hex(s, m, 'success', 11),
    'fgColor-attention': hex(s, m, 'warning', 11), 'fgColor-danger': hex(s, m, 'danger', 11),
    'fgColor-open': hex(s, m, 'success', 11), 'fgColor-closed': hex(s, m, 'danger', 11),
    'fgColor-done': hex(s, m, 'accent', 11),
    'bgColor-default': n(1), 'bgColor-muted': n(2), 'bgColor-inset': n(3),
    'bgColor-emphasis': n(12), 'bgColor-accent-muted': hex(s, m, 'primary', 3),
    'bgColor-accent-emphasis': hex(s, m, 'primary', 9),
    'bgColor-success-muted': hex(s, m, 'success', 3), 'bgColor-danger-muted': hex(s, m, 'danger', 3),
    'borderColor-default': n(7), 'borderColor-muted': n(6),
    'borderColor-accent-muted': hex(s, m, 'primary', 6),
    'borderColor-accent-emphasis': hex(s, m, 'primary', 8),
    'button-primary-bgColor-rest': hex(s, m, 'primary', 9),
    'button-primary-bgColor-hover': hex(s, m, 'primary', 10),
    'button-primary-fgColor-rest': onHex(s, m, 'primary'),
  };
}
export const primerAdapter: Adapter = {
  id: 'primer', label: 'Primer functional mapping',
  honesty: `${MAPPING} Primer fgColor/bgColor/borderColor functional names filled from our roles.`,
  export: (s) => [textFile('primer-tokens.css', [
    `/* ${primerAdapter.honesty} */`,
    ...MODES.map((m) => cssBlock(
      m === 'light' ? ':root' : `:root[data-theme="${m}"]`, primerVars(s, m), '--')),
  ].join('\n'), 'text/css')],
};

// ---------- Atlassian grammar ----------
function atlassianTokens(s: ColorSystem, m: ModeKey): Record<string, string> {
  const n = (x: number) => hex(s, m, 'neutral', x);
  const f = (fam: FamilyName, x: number) => hex(s, m, fam, x);
  return {
    'color.text': n(12), 'color.text.subtle': n(11), 'color.text.disabled': n(8),
    'color.text.inverse': n(1), 'color.text.brand': f('primary', 11),
    'color.text.success': f('success', 11), 'color.text.warning': f('warning', 11),
    'color.text.danger': f('danger', 11), 'color.text.information': f('info', 11),
    'color.background.neutral': n(3), 'color.background.neutral.hovered': n(4),
    'color.background.neutral.pressed': n(5),
    'color.background.brand.bold': f('primary', 9),
    'color.background.brand.bold.hovered': f('primary', 10),
    'color.background.brand.subtlest': f('primary', 2),
    'color.background.brand.subtle': f('primary', 3),
    'color.background.success.bold': f('success', 9),
    'color.background.warning.bold': f('warning', 9),
    'color.background.danger.bold': f('danger', 9),
    'color.background.danger.bold.hovered': f('danger', 10),
    'color.background.information.bold': f('info', 9),
    'color.background.discovery.bold': f('accent', 9),
    'color.background.input': n(1), 'color.background.selected': f('primary', 3),
    'color.border': n(6), 'color.border.focused': f('primary', 8),
    'color.border.brand': f('primary', 8), 'color.border.danger': f('danger', 8),
    'color.icon': n(11), 'color.icon.brand': f('primary', 11),
    'color.link': f('primary', 11),
    'color.chart.brand': f('primary', 9),
    'color.chart.neutral': n(9),
    'color.chart.success': f('success', 9),
    'color.chart.warning': f('warning', 9),
    'color.chart.danger': f('danger', 9),
    'color.chart.information': f('info', 9),
    ...Object.fromEntries(categorical(s, m).colors.map((c) => [
      `color.chart.categorical.${c.index}`, c.hex,
    ])),
  };
}
export const atlassianAdapter: Adapter = {
  id: 'atlassian', label: 'Atlassian token grammar mapping',
  honesty: `${MAPPING} Atlassian color.property.role.emphasis.state names filled by meaning from our roles.`,
  export: (s) => [jsonFile('atlassian-tokens.json', {
    _honesty: atlassianAdapter.honesty,
    modes: Object.fromEntries(MODES.map((m) => [m, atlassianTokens(s, m)])),
  })],
};

// ---------- Apple color sets ----------
// Canonical semantic meaning (shared.ts): Background neutral-1, Surface neutral-2.
const APPLE_SETS: Record<string, [FamilyName, number]> = {
  BrandPrimary: ['primary', 9], BrandSecondary: ['secondary', 9], Accent: ['accent', 9],
  Background: ['neutral', 1], Surface: ['neutral', 2], SurfaceSubtle: ['neutral', 2],
  Border: ['neutral', 7], Link: ['primary', 11], Focus: ['primary', 8],
  TextPrimary: ['neutral', 12], TextSecondary: ['neutral', 11],
  Success: ['success', 9], Warning: ['warning', 9], Danger: ['danger', 9], Info: ['info', 9],
};
function appleEntry(value: string, appearances?: { appearance: string; value: string }[]) {
  const [r, g, b] = hexToRgb01(value);
  const comp = (x: number) => x.toFixed(3);
  return {
    idiom: 'universal',
    ...(appearances ? { appearances } : {}),
    color: {
      'color-space': 'srgb',
      components: { red: comp(r), green: comp(g), blue: comp(b), alpha: '1.000' },
    },
  };
}
export const appleAdapter: Adapter = {
  id: 'apple', label: 'Apple color sets (.colorset)',
  honesty: `${MAPPING} Semantic .colorset Contents.json with light/dark/increased-contrast appearances in sRGB; wide-gamut values are gamut-mapped hex, and Apple system colors are never hardcoded.`,
  export: (s) => [
    ...Object.entries(APPLE_SETS).map(([name, [family, n]]) => jsonFile(
      `${name}.colorset/Contents.json`, {
        colors: [
          appleEntry(hex(s, 'light', family, n)),
          appleEntry(hex(s, 'dark', family, n), [{ appearance: 'luminosity', value: 'dark' }]),
          appleEntry(hex(s, 'light-high-contrast', family, n), [{ appearance: 'contrast', value: 'high' }]),
          appleEntry(hex(s, 'dark-high-contrast', family, n),
            [{ appearance: 'luminosity', value: 'dark' }, { appearance: 'contrast', value: 'high' }]),
        ],
        info: { author: 'xcode', version: 1 },
      })),
    textFile('README-apple.md', `# Apple color sets\n\n${appleAdapter.honesty}\n`),
  ],
};

// ---------- Android Compose ----------
const pascal = (f: string) => f[0]?.toUpperCase() + f.slice(1);
function composeObject(s: ColorSystem, m: ModeKey, name: string): string {
  const lines = [`  object ${name} {`];
  for (const f of FAMILIES) {
    for (let n = 1; n <= 12; n++) {
      lines.push(`    val ${pascal(f)}${n} = Color(0xFF${hex(s, m, f, n).slice(1).toUpperCase()})`);
    }
    lines.push(`    val On${pascal(f)} = Color(0xFF${onHex(s, m, f).slice(1).toUpperCase()})`);
  }
  // Canonical semantic + chart layer (same meaning as every adapter).
  for (const t of SEMANTIC_TOKENS) {
    if ((FAMILIES as string[]).includes(t.name)) continue;
    const name = t.name.split('-').map(pascal).join('');
    lines.push(`    val ${name} = Color(0xFF${semanticHex(s, m, t).slice(1).toUpperCase()})`);
  }
  for (const c of categorical(s, m).colors) {
    lines.push(`    val Chart${c.index} = Color(0xFF${c.hex.slice(1).toUpperCase()})`);
  }
  lines.push('  }');
  return lines.join('\n');
}
export const composeAdapter: Adapter = {
  id: 'compose', label: 'Android Compose Color',
  honesty: 'Native Compose Color(0xFFRRGGBB) values in sRGB; wide-gamut colors are the gamut-mapped sRGB hex (lossy for Display-P3).',
  export: (s) => [textFile('ColorSystem.kt', [
    `// ${composeAdapter.honesty}`,
    'package cse.colors',
    '',
    'import androidx.compose.ui.graphics.Color',
    '',
    'object CseColors {',
    composeObject(s, 'light', 'Light'),
    composeObject(s, 'dark', 'Dark'),
    composeObject(s, 'light-high-contrast', 'LightHighContrast'),
    composeObject(s, 'dark-high-contrast', 'DarkHighContrast'),
    '}',
  ].join('\n'))],
};

// ---------- Figma variables-shaped JSON ----------
export const figmaAdapter: Adapter = {
  id: 'figma', label: 'Figma variables-shaped JSON',
  honesty: 'Variables-shaped JSON only: the official Figma import path is DTCG JSON (use the dtcg adapter for import). Values here are sRGB; colors outside sRGB are gamut-mapped and listed in lossReport.',
  export: (s) => {
    const outOfSrgb: string[] = [];
    const variables = FAMILIES.flatMap((f) => Array.from({ length: 12 }, (_, i) => {
      const n = i + 1;
      const valuesByMode: Record<string, unknown> = {};
      for (const m of MODES) {
        const c = s.modes[m][f].find((x) => x.step === n);
        if (!c) throw new Error(`ColorSystem missing ${m}.${f}.${n}`);
        if (!c.inSrgb) outOfSrgb.push(`${m}.${f}.${n}`);
        const [r, g, b] = hexToRgb01(c.hex);
        valuesByMode[m] = { r: round(r), g: round(g), b: round(b), a: 1, hex: c.hex.toLowerCase() };
      }
      return { name: `${f}/${n}`, type: 'COLOR', valuesByMode };
    }));
    const extra = (name: string, value: (m: ModeKey) => string) => ({
      name, type: 'COLOR',
      valuesByMode: Object.fromEntries(MODES.map((m) => {
        const hexValue = value(m);
        const [r, g, b] = hexToRgb01(hexValue);
        return [m, { r: round(r), g: round(g), b: round(b), a: 1, hex: hexValue }];
      })),
    });
    for (const t of SEMANTIC_TOKENS) {
      if ((FAMILIES as string[]).includes(t.name)) continue;
      variables.push(extra(`semantic/${t.name}`, (m) => semanticHex(s, m, t)));
    }
    const chartCount = categorical(s, 'light').count;
    for (let i = 1; i <= chartCount; i++) {
      variables.push(extra(`chart/${i}`,
        (m) => categorical(s, m).colors[i - 1]?.hex ?? '#000000'));
    }
    return [jsonFile('figma-variables.json', {
      _honesty: figmaAdapter.honesty,
      collections: [{ name: 'Color', modes: [...MODES], variables }],
      lossReport: {
        colorSpace: 'srgb',
        outOfSrgb,
        note: outOfSrgb.length
          ? `${outOfSrgb.length} token(s) were outside sRGB and are gamut-mapped hex here.`
          : 'All tokens were inside sRGB; no gamut loss.',
      },
    })];
  },
};
