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
      expect(p.divider).toMatch(/^#[0-9a-f]{6}$/);
      for (const k of ['active', 'hover', 'selected', 'disabled', 'disabledBackground', 'focus']) {
        expect(p.action[k], `${mode}.action.${k}`).toMatch(/^#[0-9a-f]{6}$/);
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
    expect(parsed.collections[0].variables).toHaveLength(FAMILIES.length * 12);
    const v = parsed.collections[0].variables.find((x: { name: string }) => x.name === 'primary/9');
    expect(v.valuesByMode.light.hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(parsed.lossReport.outOfSrgb).toContain('light.accent.9');
  });
});

describe('diffSystems', () => {
  it('identical systems: zero changes', () => {
    const d = diffSystems(system, fixture());
    expect(d.changed).toHaveLength(0);
    expect(d.summary).toContain('0 of 384 tokens changed');
  });
  it('detects a changed token with before/after and deltaEOK', () => {
    const b = fixture('#ff0000');
    const target = b.modes.dark.primary[8];
    if (target) { target.hex = '#123456'; target.oklch = { l: 0.3, c: 0.05, h: 250 }; }
    const d = diffSystems(system, b);
    expect(d.changed).toHaveLength(1);
    expect(d.changed[0]?.token).toBe('dark.primary.9');
    expect(d.changed[0]?.after).toBe('#123456');
    expect(d.changed[0]?.deltaEOK).toBeGreaterThan(0);
    expect(d.summary).toContain('1 of 384 tokens changed');
    expect(d.summary).toContain('Seed changed');
  });
});
