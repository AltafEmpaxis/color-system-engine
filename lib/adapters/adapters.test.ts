import { describe, expect, it } from 'vitest';
import { adapters, diffSystems, FAMILIES, MODES, type ColorSystem } from './index.js';

// Hand-built fixture: does not depend on solver internals, only the contract shape.
function hslHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const seg = Math.floor(h / 60) % 6;
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][seg] ?? [0, 0, 0];
  return `#${rgb.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}
const HUES: Record<string, number> = {
  primary: 255, secondary: 200, accent: 320, neutral: 260,
  success: 145, warning: 75, danger: 25, info: 230,
};
export function fixture(seed = '#4f46e5'): ColorSystem {
  const modes = {} as ColorSystem['modes'];
  for (const mode of MODES) {
    const dark = mode.startsWith('dark');
    const hc = mode.endsWith('high-contrast');
    modes[mode] = {} as ColorSystem['modes'][typeof mode];
    for (const family of FAMILIES) {
      modes[mode][family] = Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const lightL = 0.98 - (n - 1) * 0.065 - (hc && n > 10 ? 0.05 : 0);
        const l = dark ? 1 - lightL + 0.08 : lightL;
        const sat = family === 'neutral' ? 0.08 : 0.75;
        return {
          step: n, role: `step-${n}`,
          oklch: { l: Math.min(0.99, Math.max(0.05, l)), c: family === 'neutral' ? 0.01 : 0.12, h: HUES[family] ?? 0 },
          hex: hslHex(HUES[family] ?? 0, sat, Math.min(0.97, Math.max(0.06, l))),
          inSrgb: !(mode === 'light' && family === 'accent' && n === 9),
          inDisplayP3: true,
          ...(n === 9 || n === 10 ? { onHex: '#ffffff' } : {}),
        };
      });
    }
  }
  return { config: { seed }, modes, meta: {} };
}
const system = fixture();
const byId = (id: string) => {
  const a = adapters.find((x) => x.id === id);
  if (!a) throw new Error(`missing adapter ${id}`);
  return a;
};
const file = (id: string, name: string) => {
  const f = byId(id).export(system).find((x) => x.filename === name);
  if (!f) throw new Error(`${id} missing ${name}`);
  return f;
};

describe('adapter registry', () => {
  it('registers every adapter in contract order with honesty labels', () => {
    expect(adapters.map((a) => a.id)).toEqual([
      'css', 'tailwind', 'mui', 'dtcg', 'json', 'dataviz', 'material',
      'fluent', 'primer', 'atlassian', 'apple', 'compose', 'figma',
    ]);
    for (const a of adapters) {
      expect(a.label.length).toBeGreaterThan(0);
      expect(a.honesty.length).toBeGreaterThan(20);
      const files = a.export(system);
      expect(files.length).toBeGreaterThan(0);
      for (const f of files) expect(f.content.length).toBeGreaterThan(0);
    }
  });
  it('mapping adapters say so; material disclaims HCT', () => {
    for (const id of ['material', 'fluent', 'primer', 'atlassian']) {
      expect(byId(id).honesty).toMatch(/mapping/i);
    }
    expect(byId('material').honesty).toMatch(/not HCT/);
    expect(byId('figma').honesty).toMatch(/official Figma import path is DTCG/);
  });
});

describe('css + tailwind', () => {
  it('css has light :root vars plus dark and high-contrast selectors', () => {
    const css = file('css', 'tokens.css').content;
    expect(css).toContain(':root {');
    expect(css).toContain('--color-primary-9: oklch(');
    expect(css).toContain(':root[data-theme="dark"]');
    expect(css).toContain(':root[data-theme="light-high-contrast"]');
    expect(css).toContain(':root[data-theme="dark-high-contrast"]');
    expect(css).toContain('--color-neutral-12:');
    expect(css).toContain('--color-on-brand:');
  });
  it('tailwind v4 @theme declares --color-* tokens', () => {
    const css = file('tailwind', 'tailwind-theme.css').content;
    expect(css).toContain('@theme {');
    expect(css).toContain('--color-primary-500'.slice(0, 15)); // --color-primary
    expect(css).toContain('--color-primary-9:');
    expect(css).toContain('--color-danger-9:');
  });
});

describe('mui', () => {
  it('emits hex colors.json light+dark with the full palette shape, no nativeColor', () => {
    const raw = file('mui', 'colors.json').content;
    expect(raw).not.toContain('nativeColor');
    const parsed = JSON.parse(raw);
    for (const mode of ['light', 'dark']) {
      const p = parsed[mode].palette;
      expect(p.mode).toBe(mode);
      for (const intention of ['primary', 'secondary', 'error', 'warning', 'info', 'success']) {
        for (const k of ['main', 'light', 'dark', 'contrastText']) {
          expect(p[intention][k], `${mode}.${intention}.${k}`).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
      for (const k of ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', 'A100', 'A200', 'A400', 'A700']) {
        expect(p.grey[k], `${mode}.grey.${k}`).toMatch(/^#[0-9a-f]{6}$/);
      }
      expect(Object.keys(p.text).sort()).toEqual(['disabled', 'primary', 'secondary']);
      expect(Object.keys(p.background).sort()).toEqual(['default', 'paper']);
      expect(p.divider).toMatch(/^rgba\(/);
      for (const k of ['active', 'hover', 'selected', 'disabled', 'disabledBackground', 'focus']) {
        expect(p.action[k], `${mode}.action.${k}`).toMatch(/^rgba\(/);
      }
    }
    expect(parsed.light.palette.error.main).toBe(system.modes.light.danger[8]?.hex);
  });
});

describe('dtcg', () => {
  it('structured oklch objects, alias references, resolver 2025.10', () => {
    const prim = JSON.parse(file('dtcg', 'tokens/primitives.light.tokens.json').content);
    const token = prim.color.primary['9'];
    expect(prim.color.$type).toBe('color');
    expect(token.$value.colorSpace).toBe('oklch');
    expect(token.$value.components).toHaveLength(3);
    expect(token.$value.alpha).toBe(1);
    expect(token.$value.hex).toMatch(/^#[0-9a-f]{6}$/);
    const semantic = JSON.parse(file('dtcg', 'tokens/semantic.tokens.json').content);
    expect(semantic.color.semantic.brand.$value).toBe('{color.primary.9}');
    expect(semantic.color.semantic['on-brand'].$value).toBe('{color.primary.on-solid}');
    const resolver = JSON.parse(file('dtcg', 'tokens.resolver.json').content);
    expect(resolver.version).toBe('2025.10');
    expect(resolver.sets.core.sources).toHaveLength(1);
    expect(Object.keys(resolver.modifiers.theme.contexts).sort())
      .toEqual(['dark', 'dark-high-contrast', 'light', 'light-high-contrast']);
    expect(resolver.modifiers.theme.default).toBe('light');
    expect(resolver.resolutionOrder).toEqual([{ $ref: '#/sets/core' }, { $ref: '#/modifiers/theme' }]);
    for (const m of MODES) {
      expect(() => JSON.parse(file('dtcg', `tokens/primitives.${m}.tokens.json`).content)).not.toThrow();
    }
  });
});

describe('json, material, fluent, primer, atlassian', () => {
  it('json round-trips the system', () => {
    expect(JSON.parse(file('json', 'color-system.json').content).config.seed).toBe('#4f46e5');
  });
  it('material has paired roles per scheme', () => {
    const parsed = JSON.parse(file('material', 'material-theme.json').content);
    for (const m of MODES) {
      for (const k of ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
        'error', 'onError', 'surface', 'onSurface', 'outline', 'inverseSurface', 'scrim']) {
        expect(parsed.schemes[m][k], `${m}.${k}`).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });
  it('fluent / primer / atlassian use their vocabularies', () => {
    expect(file('fluent', 'fluent-tokens.css').content).toContain('--colorBrandBackground:');
    expect(file('fluent', 'fluent-tokens.css').content).toContain('--colorNeutralForeground1:');
    const primer = file('primer', 'primer-tokens.css').content;
    expect(primer).toContain('--fgColor-default:');
    expect(primer).toContain('--bgColor-accent-emphasis:');
    expect(primer).toContain('--borderColor-default:');
    const atl = JSON.parse(file('atlassian', 'atlassian-tokens.json').content);
    expect(atl.modes.light['color.background.brand.bold']).toMatch(/^#[0-9a-f]{6}$/);
    expect(atl.modes.dark['color.text']).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('apple, compose, figma', () => {
  it('apple colorsets carry light/dark/high-contrast appearances, srgb components', () => {
    const parsed = JSON.parse(file('apple', 'BrandPrimary.colorset/Contents.json').content);
    expect(parsed.info).toEqual({ author: 'xcode', version: 1 });
    expect(parsed.colors).toHaveLength(4);
    expect(parsed.colors[0].appearances).toBeUndefined();
    expect(parsed.colors[1].appearances).toEqual([{ appearance: 'luminosity', value: 'dark' }]);
    expect(parsed.colors[2].appearances).toEqual([{ appearance: 'contrast', value: 'high' }]);
    expect(parsed.colors[3].appearances).toHaveLength(2);
    expect(parsed.colors[0].color['color-space']).toBe('srgb');
    expect(parsed.colors[0].color.components.alpha).toBe('1.000');
  });
  it('compose emits Kotlin Color(0xFF...) for every mode object', () => {
    const kt = file('compose', 'ColorSystem.kt').content;
    expect(kt).toContain('val Primary9 = Color(0xFF');
    expect(kt).toContain('object Dark {');
    expect(kt).toContain('object LightHighContrast {');
  });
  it('figma variables JSON reports sRGB loss', () => {
    const parsed = JSON.parse(file('figma', 'figma-variables.json').content);
    expect(parsed.collections[0].modes).toEqual([...MODES]);
    expect(parsed.collections[0].variables.length).toBeGreaterThan(FAMILIES.length * 12);
    const v = parsed.collections[0].variables.find((x: { name: string }) => x.name === 'primary/9');
    expect(v.valuesByMode.light.hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(parsed.lossReport.outOfSrgb).toContain('light.accent.9');
  });
});

describe('diffSystems', () => {
  it('identical systems: zero changes', () => {
    const d = diffSystems(system, fixture());
    expect(d.changed).toHaveLength(0);
    expect(d.summary).toMatch(/0 of \d+ tokens changed/);
  });
  it('detects a changed token with before/after and deltaEOK', () => {
    const b = fixture('#ff0000');
    const target = b.modes.dark.primary[8];
    if (target) { target.hex = '#123456'; target.oklch = { l: 0.3, c: 0.05, h: 250 }; }
    const d = diffSystems(system, b);
    // primitive + semantic aliases that resolve through it (brand, chart-brand)
    expect(d.changed.map((c) => c.token)).toContain('dark.primary.9');
    expect(d.changed.map((c) => c.token)).toContain('dark.semantic.brand');
    expect(d.changed[0]?.after).toBe('#123456');
    expect(d.changed[0]?.deltaEOK).toBeGreaterThan(0);
    expect(d.summary).toMatch(/\d+ of \d+ tokens changed/);
    expect(d.summary).toContain('Seed changed');
  });
});

// ---- Guard tests: categorical honesty + canonical tokens (report §8/§9/§14.5-14.6) ----
import * as adaptersModule from './index.js';

const CANONICAL_SEMANTIC = [
  'background', 'surface', 'surface-subtle', 'surface-hover', 'surface-active',
  'surface-strong', 'border-subtle', 'border', 'border-strong', 'text',
  'text-muted', 'text-disabled', 'text-inverse', 'brand', 'brand-hover',
  'brand-active', 'on-brand', 'brand-subtle', 'brand-text', 'brand-border',
  'link', 'focus',
  ...['success', 'warning', 'danger', 'info'].flatMap((f) => [
    f, `${f}-hover`, `on-${f}`, `${f}-subtle`, `${f}-text`, `${f}-border`,
  ]),
  'chart-brand', 'chart-neutral', 'chart-success', 'chart-warning',
  'chart-danger', 'chart-info',
];

describe('guard: categorical honesty', () => {
  it('default generated palette is 7 series, every mark >=3:1 on background', () => {
    const dv = JSON.parse(file('dataviz', 'dataviz.json').content);
    for (const mode of ['light', 'dark']) {
      expect(dv[mode].colors, mode).toHaveLength(7);
      expect(dv[mode].count).toBe(7);
      expect(dv[mode].background.threshold).toBe(3);
      expect(dv[mode].background.minContrast).toBeGreaterThanOrEqual(3);
      expect(dv[mode].background.passes).toBe(true);
      expect(typeof dv[mode].passes).toBe('boolean');
      expect(dv[mode].passes).toBe(
        dv[mode].separation.passes && dv[mode].background.passes);
      expect(Array.isArray(dv[mode].warnings)).toBe(true);
    }
    expect(file('css', 'tokens.css').content).toContain('--color-chart-7:');
    expect(file('css', 'tokens.css').content).not.toContain('--color-chart-8:');
  });

  it('a failing 8-series palette is never silently exported (passes=false surfaced)', () => {
    const failing = fixture('#2563eb');
    const colors = Array.from({ length: 8 }, (_, i) => ({
      index: i + 1,
      oklch: { l: 0.58, c: 0.15, h: 262 + i * 4 },
      hex: '#4174dd',
    }));
    const sep = {
      minDeltaE: 0.05, minCvdDeltaE: 0.0603,
      byCvd: { protan: 0.08, deutan: 0.0603, tritan: 0.09 },
      threshold: 0.07, passes: false,
    };
    failing.meta = {
      categorical: {
        light: { colors, mode: 'light', separation: sep },
        dark: { colors, mode: 'dark', separation: sep },
      },
    };
    const dvFile = byId('dataviz').export(failing).find((f) => f.filename === 'dataviz.json');
    const dv = JSON.parse(dvFile?.content ?? '{}');
    expect(dv.light.passes).toBe(false);
    expect(dv.light.separation.passes).toBe(false);
    expect(dv.light.warnings.join(' ')).toMatch(/passes=false|separation/i);
    const dvCss = byId('dataviz').export(failing).find((f) => f.filename === 'dataviz.css');
    expect(dvCss?.content).toMatch(/WARNING.*passes=false/i);
    const css = byId('css').export(failing)[0]?.content ?? '';
    expect(css).toMatch(/WARNING.*chart.*passes=false/i);
    const json = JSON.parse(byId('json').export(failing)[0]?.content ?? '{}');
    expect(json.meta.categorical.light.passes).toBe(false);
    expect(json.version).toBeTruthy();
  });

  it('categoricalReport API exposes the exact shape for Studio', () => {
    const report = (adaptersModule as Record<string, unknown>).categoricalReport as
      ((s: ColorSystem) => Record<string, Record<string, unknown>>) | undefined;
    expect(typeof report).toBe('function');
    const r = report?.(system) ?? {};
    for (const mode of ['light', 'dark']) {
      expect(r[mode]?.count).toBe(7);
      expect(typeof r[mode]?.passes).toBe('boolean');
      expect((r[mode]?.separation as Record<string, unknown>)?.threshold).toBe(0.07);
      expect((r[mode]?.background as Record<string, unknown>)?.threshold).toBe(3);
    }
  });

  it('sequential/diverging absence is explicit, not implied', () => {
    const dv = JSON.parse(file('dataviz', 'dataviz.json').content);
    expect(JSON.stringify(dv.notProvided ?? {})).toMatch(/sequential/);
    expect(JSON.stringify(dv.notProvided ?? {})).toMatch(/diverging/);
  });
});

describe('guard: canonical semantic tokens, one meaning everywhere', () => {
  it('CSS + Tailwind carry every canonical semantic token; surface = neutral-2', () => {
    const css = file('css', 'tokens.css').content;
    const tw = file('tailwind', 'tailwind-theme.css').content;
    for (const name of CANONICAL_SEMANTIC) {
      expect(css, `css ${name}`).toContain(`--color-${name}:`);
      expect(tw, `tailwind ${name}`).toContain(`--color-${name}:`);
    }
    // surface one meaning: neutral step 2 (background is step 1)
    expect(css).toMatch(/--color-surface:\s*var\(--color-neutral-2\)/);
    expect(css).toMatch(/--color-background:\s*var\(--color-neutral-1\)/);
    const n2 = system.modes.light.neutral[1]?.hex;
    const n1 = system.modes.light.neutral[0]?.hex;
    expect(n2).not.toBe(n1);
    const material = JSON.parse(file('material', 'material-theme.json').content);
    expect(material.schemes.light.surface).toBe(n2);
    expect(material.schemes.light.background).toBe(n1);
    const appleSurface = JSON.parse(file('apple', 'Surface.colorset/Contents.json').content);
    const appleBg = JSON.parse(file('apple', 'Background.colorset/Contents.json').content);
    expect(appleSurface.colors[0].color.components).not.toEqual(
      appleBg.colors[0].color.components);
  });

  it('DTCG semantic aliases cover the canonical list + chart + component layer', () => {
    const sem = JSON.parse(file('dtcg', 'tokens/semantic.tokens.json').content);
    for (const name of CANONICAL_SEMANTIC) {
      expect(sem.color.semantic[name]?.$value, `dtcg ${name}`).toMatch(/^\{color\./);
    }
    expect(sem.color.semantic.surface.$value).toBe('{color.neutral.2}');
    expect(sem.color.semantic.background.$value).toBe('{color.neutral.1}');
    for (let i = 1; i <= 7; i++) {
      expect(sem.color.semantic[`chart-${i}`]?.$value).toBe(`{color.chart.${i}}`);
    }
    const component = sem.color.component ?? {};
    expect(Object.keys(component).length).toBeGreaterThanOrEqual(24);
    expect(component['button-primary-background']?.$value).toMatch(/^\{color\.semantic\./);
    const prim = JSON.parse(file('dtcg', 'tokens/primitives.light.tokens.json').content);
    expect(prim.color.chart['1'].$value.colorSpace).toBe('oklch');
    const css = file('css', 'tokens.css').content;
    expect(css).toContain('--color-button-primary-background:');
    expect(css).toContain('--color-input-border-focus:');
    expect(css).toContain('--color-card-background:');
  });

  it('tailwind declares @custom-variant dark bound to data-theme', () => {
    const tw = file('tailwind', 'tailwind-theme.css').content;
    expect(tw).toContain('@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));');
  });

  it('css has color-scheme, hex fallback before oklch, forced-colors chart honesty', () => {
    const css = file('css', 'tokens.css').content;
    expect(css).toContain('color-scheme: light;');
    expect(css).toContain('color-scheme: dark;');
    const hexLine = css.indexOf('--color-primary-9: #');
    const oklchLine = css.indexOf('--color-primary-9: oklch(');
    expect(hexLine).toBeGreaterThan(-1);
    expect(oklchLine).toBeGreaterThan(hexLine);
    expect(css).toMatch(/forced-colors[\s\S]*direct label/i);
  });

  it('mui uses official alpha text/divider/action + opacity fields, tonal light/dark, paper elevation', () => {
    const parsed = JSON.parse(file('mui', 'colors.json').content);
    const light = parsed.light.palette;
    const dark = parsed.dark.palette;
    expect(light.text.primary).toMatch(/^rgba\(\d+, \d+, \d+, 0\.87\)$/);
    expect(light.text.secondary).toMatch(/, 0\.6\)$/);
    expect(light.text.disabled).toMatch(/, 0\.38\)$/);
    expect(light.divider).toMatch(/, 0\.12\)$/);
    expect(light.action.active).toMatch(/, 0\.54\)$/);
    expect(light.action.hover).toMatch(/, 0\.04\)$/);
    expect(light.action.selected).toMatch(/, 0\.08\)$/);
    expect(light.action.disabled).toMatch(/, 0\.26\)$/);
    expect(light.action.disabledBackground).toMatch(/, 0\.12\)$/);
    expect(light.action.focus).toMatch(/, 0\.12\)$/);
    expect(light.action.hoverOpacity).toBe(0.04);
    expect(light.action.selectedOpacity).toBe(0.08);
    expect(light.action.disabledOpacity).toBe(0.38);
    expect(light.action.focusOpacity).toBe(0.12);
    expect(light.action.activatedOpacity).toBe(0.12);
    // MUI dark official: text 1/0.7/0.5, action active 1, hover .08, selected .16, disabled .3
    expect(dark.text.secondary).toMatch(/, 0\.7\)$/);
    expect(dark.text.disabled).toMatch(/, 0\.5\)$/);
    expect(dark.action.hover).toMatch(/, 0\.08\)$/);
    expect(dark.action.selected).toMatch(/, 0\.16\)$/);
    expect(dark.action.disabled).toMatch(/, 0\.3\)$/);
    expect(dark.action.activatedOpacity).toBe(0.24);
    // tonal: light lighter than main, dark darker, both modes
    const lum = (hexv: string) => [0.2126, 0.7152, 0.0722]
      .reduce((a, w, i) => {
        const c = parseInt(hexv.slice(1 + i * 2, 3 + i * 2), 16) / 255;
        return a + w * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      }, 0);
    for (const p of [light, dark]) {
      for (const k of ['primary', 'error', 'warning', 'success', 'info']) {
        expect(lum(p[k].light), `${k}.light`).toBeGreaterThan(lum(p[k].main));
        expect(lum(p[k].dark), `${k}.dark`).toBeLessThan(lum(p[k].main));
      }
    }
    // paper never darker than default in light; lighter in dark
    expect(lum(light.background.paper)).toBeGreaterThanOrEqual(lum(light.background.default));
    expect(lum(dark.background.paper)).toBeGreaterThan(lum(dark.background.default));
    // grey monotonic light->dark, accent tinted (not neutral duplicate)
    const greys = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900']
      .map((k) => lum(light.grey[k]));
    for (let i = 1; i < greys.length; i++) expect(greys[i]).toBeLessThan(greys[i - 1] ?? 0);
    expect(light.grey.A100).not.toBe(light.grey['100']);
  });

  it('mapping adapters align: primer pairs, atlassian chart, compose/figma semantic', () => {
    const primer = file('primer', 'primer-tokens.css').content;
    expect(primer).toContain('--fgColor-onEmphasis:');
    const atl = JSON.parse(file('atlassian', 'atlassian-tokens.json').content);
    expect(atl.modes.light['color.chart.categorical.1']).toMatch(/^#[0-9a-f]{6}$/);
    expect(atl.modes.light['color.chart.brand']).toMatch(/^#[0-9a-f]{6}$/);
    expect(atl.modes.light['color.chart.neutral']).toMatch(/^#[0-9a-f]{6}$/);
    expect(atl.modes.light['color.chart.success']).toMatch(/^#[0-9a-f]{6}$/);
    const kt = file('compose', 'ColorSystem.kt').content;
    expect(kt).toContain('val Surface = Color(0xFF');
    expect(kt).toContain('val Chart1 = Color(0xFF');
    const figma = JSON.parse(file('figma', 'figma-variables.json').content);
    const names = figma.collections[0].variables.map((v: { name: string }) => v.name);
    expect(names).toContain('semantic/surface');
    expect(names).toContain('chart/1');
  });

  it('every export file is parse-valid (JSON.parse / CSS sanity)', () => {
    for (const a of adapters) {
      for (const f of a.export(system)) {
        if (f.filename.endsWith('.json')) {
          expect(() => JSON.parse(f.content), `${a.id}/${f.filename}`).not.toThrow();
        }
        if (f.filename.endsWith('.css')) {
          const open = (f.content.match(/\{/g) ?? []).length;
          const close = (f.content.match(/\}/g) ?? []).length;
          expect(open, `${a.id}/${f.filename} braces`).toBe(close);
          expect(f.content).not.toMatch(/undefined|NaN|\[object/);
        }
      }
    }
  });

  it('powerless hue (h: null) exports as CSS none / DTCG "none", never NaN', () => {
    const achromatic = fixture('#808080');
    const step9 = achromatic.modes.light.neutral[8] as unknown as Record<string, unknown>;
    step9.oklch = { l: 0.6, c: 0, h: null };
    const css = byId('css').export(achromatic)[0]?.content ?? '';
    expect(css).toContain('oklch(0.6000 0.0000 none)');
    expect(css).not.toContain('NaN');
    const prim = JSON.parse(byId('dtcg').export(achromatic)
      .find((f) => f.filename === 'tokens/primitives.light.tokens.json')?.content ?? '{}');
    expect(prim.color.neutral['9'].$value.components[2]).toBe('none');
  });
});
