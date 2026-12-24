import { describe, expect, it } from 'vitest';
import {
  contrastRatio, deltaEOK, parseColor, simulateCvd,
} from '../core/index.js';
import {
  FAMILIES,
  MODES,
  SEMANTIC_SOLID_LIGHTNESS,
  TEXT_TARGET_BANDS,
  buildSystem,
  decodeConfig,
  encodeConfig,
  randomConfig,
} from './index.js';
import type { FamilyName } from './index.js';

const hueDiff = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

describe('buildSystem shape', () => {
  it('builds 8 families x 12 role steps x 4 modes', () => {
    const system = buildSystem({ seed: '#2563EB' });
    expect(Object.keys(system.modes).sort()).toEqual([...MODES].sort());
    for (const mode of MODES) {
      expect(Object.keys(system.modes[mode]).sort()).toEqual([...FAMILIES].sort());
      for (const family of FAMILIES) {
        const ramp = system.modes[mode][family];
        expect(ramp).toHaveLength(12);
        ramp.forEach((stepColor, i) => {
          expect(stepColor.step).toBe(i + 1);
          expect(stepColor.role.length).toBeGreaterThan(0);
          expect(stepColor.hex).toMatch(/^#[0-9A-F]{6}$/);
          if (stepColor.step === 9 || stepColor.step === 10) {
            expect(stepColor.onHex).toMatch(/^#[0-9A-F]{6}$/);
          } else {
            expect(stepColor.onHex).toBeUndefined();
          }
        });
      }
    }
    expect(system.config.harmony).toBe('analogous');
    expect(system.config.energy).toBe(1);
    expect(system.meta.seedOklch.h ?? 0).toBeGreaterThan(250);
  });

  it('accepts an oklch() seed string', () => {
    const system = buildSystem({ seed: 'oklch(0.6 0.15 250)' });
    expect(system.meta.seedOklch.h ?? 0).toBeCloseTo(250, 0);
  });

  it('rejects invalid seed and invalid pin keys', () => {
    expect(() => buildSystem({ seed: 'not-a-color' })).toThrow(/Invalid seed/);
    expect(() => buildSystem({ seed: '#2563EB', pins: { 'primary-13': '#FF0000' } }))
      .toThrow(/Invalid pin key/);
    expect(() => buildSystem({ seed: '#2563EB', pins: { 'bogus-1': '#FF0000' } }))
      .toThrow(/Invalid pin key/);
  });
});

describe('hue-aware ramp', () => {
  it('lightness is strictly monotonic inside 1-8, 9-10 and 11-12', () => {
    // 8->9 and 10->11 are role boundaries that may cross: the CVD
    // semantic ladder and text bands win there (Founder decision).
    for (const seed of ['#FFD400', '#2563EB', '#DC2626', '#808080']) {
      const system = buildSystem({ seed });
      for (const mode of MODES) {
        const dark = mode.startsWith('dark');
        for (const family of FAMILIES) {
          const ls = system.modes[mode][family].map((s) => s.oklch.l);
          for (let i = 1; i < ls.length; i++) {
            if (i === 8 || i === 10) continue; // 8->9, 10->11 boundaries
            if (dark) expect(ls[i] as number).toBeGreaterThan(ls[i - 1] as number);
            else expect(ls[i] as number).toBeLessThan(ls[i - 1] as number);
          }
        }
      }
    }
  });

  it('adjacent steps differ by at least one JND and step 9 is purest', () => {
    for (let hue = 0; hue < 360; hue += 30) {
      for (const energy of [0.4, 1, 1.5]) {
        const system = buildSystem({ seed: `oklch(0.6 0.18 ${hue})`, energy });
        for (const mode of MODES) {
          for (const family of FAMILIES) {
            const ramp = system.modes[mode][family];
            for (let i = 1; i < 12; i++) {
              const d = deltaEOK(
                parseColor(ramp[i]?.hex ?? '')!,
                parseColor(ramp[i - 1]?.hex ?? '')!,
              );
              expect(d, `${mode}/${family} ${i}->${i + 1} hue ${hue} e ${energy}`)
                .toBeGreaterThanOrEqual(0.02);
            }
            expect(ramp[8]?.oklch.c ?? 0)
              .toBeGreaterThanOrEqual((ramp[9]?.oklch.c ?? 0) - 1e-9);
          }
        }
      }
    }
  });

  it('text steps solve into their target bands, hierarchy intact', () => {
    for (let hue = 0; hue < 360; hue += 20) {
      for (const energy of [0.4, 1, 1.5]) {
        const system = buildSystem({ seed: `oklch(0.6 0.18 ${hue})`, energy });
        for (const mode of MODES) {
          for (const family of FAMILIES) {
            const ramp = system.modes[mode][family];
            const r11 = contrastRatio(ramp[10]?.hex ?? '', ramp[0]?.hex ?? '');
            const r12 = contrastRatio(ramp[11]?.hex ?? '', ramp[0]?.hex ?? '');
            const band = TEXT_TARGET_BANDS[mode];
            expect(r11, `${mode}/${family}11 hue ${hue}`).toBeGreaterThanOrEqual(band.step11[0] - 0.05);
            expect(r11, `${mode}/${family}11 hue ${hue}`).toBeLessThanOrEqual(band.step11[1] + 0.05);
            expect(r12, `${mode}/${family}12 hue ${hue}`).toBeGreaterThanOrEqual(band.step12[0] - 0.05);
            expect(r12, `${mode}/${family}12 hue ${hue}`).toBeLessThanOrEqual(band.step12[1] + 0.05);
            expect(r12).toBeGreaterThan(r11);
          }
        }
      }
    }
    // The old dark failure mode, named: step 11 was 10.6-11:1.
    const dark = buildSystem({ seed: '#2563EB' }).modes.dark.primary;
    expect(contrastRatio(dark[10]?.hex ?? '', dark[0]?.hex ?? '')).toBeLessThan(8.5);
  });

  it('semantic solids sit on the CVD lightness ladder and separate under simulation', () => {
    const semantics = ['success', 'warning', 'danger', 'info'] as const;
    for (const config of [
      { seed: '#2563EB' },
      { seed: '#FFD400', energy: 0.4 },
      { seed: '#DC2626', energy: 1.5 },
      { seed: '#808080' },
      { seed: '#2563EB', gamut: 'display-p3' as const, energy: 1.5 },
    ]) {
      const system = buildSystem(config);
      for (const mode of MODES) {
        for (const family of semantics) {
          expect(system.modes[mode][family][8]?.oklch.l)
            .toBeCloseTo(SEMANTIC_SOLID_LIGHTNESS[mode][family], 6);
        }
        for (let i = 0; i < semantics.length; i++) {
          for (let j = i + 1; j < semantics.length; j++) {
            for (const type of ['protan', 'deutan', 'tritan'] as const) {
              const d = deltaEOK(
                simulateCvd(system.modes[mode][semantics[i]!][8]?.hex ?? '', type),
                simulateCvd(system.modes[mode][semantics[j]!][8]?.hex ?? '', type),
              );
              expect(d, `${mode} ${semantics[i]}-${semantics[j]} ${type}`)
                .toBeGreaterThanOrEqual(0.07);
            }
          }
        }
      }
    }
  });

  it('yellow cusp is lighter than blue cusp (per-hue gamut scan)', () => {
    const yellow = buildSystem({ seed: '#FFD400' });
    const blue = buildSystem({ seed: '#2563EB' });
    expect(yellow.meta.cusp.primary.l).toBeGreaterThan(0.8);
    expect(blue.meta.cusp.primary.l).toBeLessThan(0.6);
    expect(yellow.meta.cusp.primary.l).toBeGreaterThan(blue.meta.cusp.primary.l + 0.25);
  });

  it('chroma bell peaks near the solid steps, tapered at extremes', () => {
    const system = buildSystem({ seed: '#2563EB' });
    const ramp = system.modes.light.primary;
    const solidC = Math.max(ramp[8]?.oklch.c ?? 0, ramp[9]?.oklch.c ?? 0);
    expect(solidC).toBeGreaterThan(ramp[2]?.oklch.c ?? 0);
    expect(solidC).toBeGreaterThan(ramp[11]?.oklch.c ?? 0);
    expect(solidC).toBeGreaterThan(0.15);
  });

  it('dark is re-authored, not inverted light', () => {
    const system = buildSystem({ seed: '#2563EB' });
    const light = system.modes.light.primary;
    const dark = system.modes.dark.primary;
    // Tinted near-black surface, text below pure white.
    expect(dark[0]?.oklch.l).toBeLessThan(0.2);
    expect(dark[0]?.oklch.c).toBeGreaterThan(0);
    expect(dark[11]?.oklch.l).toBeLessThan(1);
    expect(dark[11]?.oklch.l).toBeGreaterThan(0.85);
    // Solid L is remapped toward the cusp, not 1 - lightSolidL.
    const inverted = 1 - (light[8]?.oklch.l ?? 0);
    expect(Math.abs((dark[8]?.oklch.l ?? 0) - inverted)).toBeGreaterThan(0.03);
    expect(dark[8]?.hex).not.toBe(light[8]?.hex);
  });

  it('high-contrast modes push text and border further apart', () => {
    const system = buildSystem({ seed: '#2563EB' });
    const lightText = system.modes.light.primary[11]?.oklch.l ?? 0;
    const hcText = system.modes['light-high-contrast'].primary[11]?.oklch.l ?? 0;
    expect(hcText).toBeLessThan(lightText);
    const darkText = system.modes.dark.primary[11]?.oklch.l ?? 0;
    const darkHcText = system.modes['dark-high-contrast'].primary[11]?.oklch.l ?? 0;
    expect(darkHcText).toBeGreaterThan(darkText);
    const lightBorder = system.modes.light.primary[7]?.oklch.l ?? 0;
    const hcBorder = system.modes['light-high-contrast'].primary[7]?.oklch.l ?? 0;
    expect(hcBorder).toBeLessThan(lightBorder);
  });

  it('semantic anchors stay in their reserved hue zones', () => {
    const system = buildSystem({ seed: '#7C3AED' });
    const anchors: Record<string, number> = {
      danger: 27, warning: 80, success: 150, info: 217,
    };
    for (const [family, anchor] of Object.entries(anchors)) {
      const hue = system.modes.light[family as FamilyName][8]?.oklch.h ?? 0;
      expect(hueDiff(hue, anchor)).toBeLessThanOrEqual(5.01);
    }
  });

  it('harmony relations and neutral temperature are honored', () => {
    const triadic = buildSystem({ seed: '#DC2626', harmony: 'triadic' });
    const primaryHue = triadic.modes.light.primary[8]?.oklch.h ?? 0;
    const secondaryHue = triadic.modes.light.secondary[8]?.oklch.h ?? 0;
    expect(hueDiff(secondaryHue, primaryHue)).toBeCloseTo(120, 0);

    const warm = buildSystem({ seed: '#2563EB', neutralTemperature: 'warm' });
    expect(hueDiff(warm.modes.light.neutral[8]?.oklch.h ?? 0, 70)).toBeLessThan(1);
    const cool = buildSystem({ seed: '#2563EB', neutralTemperature: 'cool' });
    expect(hueDiff(cool.modes.light.neutral[8]?.oklch.h ?? 0, 248)).toBeLessThan(1);
    const brand = buildSystem({ seed: '#2563EB', neutralTemperature: 'brand' });
    expect(hueDiff(
      brand.modes.light.neutral[8]?.oklch.h ?? 0,
      brand.meta.seedOklch.h ?? 0,
    )).toBeLessThan(1);
    // Neutral stays near-achromatic whatever the temperature.
    expect(brand.modes.light.neutral[8]?.oklch.c ?? 1).toBeLessThan(0.04);
  });

  it('energy scales the chroma budget', () => {
    const low = buildSystem({ seed: '#2563EB', energy: 0.4 });
    const high = buildSystem({ seed: '#2563EB', energy: 1.5 });
    expect(high.modes.light.primary[2]?.oklch.c ?? 0)
      .toBeGreaterThan(low.modes.light.primary[2]?.oklch.c ?? 0);
    expect(buildSystem({ seed: '#2563EB', energy: 99 }).config.energy).toBe(1.5);
  });

  it('locked familySeeds preserve their hue', () => {
    const system = buildSystem({
      seed: '#2563EB',
      familySeeds: { secondary: '#F59E0B', accent: 'oklch(0.65 0.18 330)' },
    });
    const secondarySeed = parseColor('#F59E0B');
    expect(hueDiff(
      system.modes.light.secondary[8]?.oklch.h ?? 0,
      secondarySeed?.h ?? 0,
    )).toBeLessThan(1);
    expect(hueDiff(system.modes.light.accent[8]?.oklch.h ?? 0, 330)).toBeLessThan(1);
  });
});

describe('pins', () => {
  it('pins are exact in every mode and never overridden', () => {
    const system = buildSystem({
      seed: '#2563EB',
      pins: { 'primary-9': '#123456', 'danger-3': 'oklch(0.9 0.05 27)' },
    });
    for (const mode of MODES) {
      const solid = system.modes[mode].primary[8];
      expect(solid?.hex).toBe('#123456');
      const expected = parseColor('#123456');
      expect(solid?.oklch.l).toBeCloseTo(expected?.l ?? 0, 6);
      expect(solid?.oklch.c).toBeCloseTo(expected?.c ?? 0, 6);
      expect(system.modes[mode].danger[2]?.oklch).toEqual({ l: 0.9, c: 0.05, h: 27 });
    }
  });
});

describe('collisions', () => {
  it('detects a brand seed near the success hue, with fix info', () => {
    const system = buildSystem({ seed: '#22C55E' });
    const collision = system.meta.collisions.find(
      (c) => c.brand === 'primary' && c.semantic === 'success',
    );
    expect(collision).toBeDefined();
    expect(collision?.deltaH).toBeLessThanOrEqual(15);
    expect(collision?.deltaE).toBeLessThanOrEqual(0.14);
    expect(collision?.fix.patch.seed).toBeDefined();
    expect(collision?.fix.description.length).toBeGreaterThan(0);
  });

  it('fix patch respects a locked seed', () => {
    const system = buildSystem({ seed: '#22C55E', locks: { seed: true } });
    const collision = system.meta.collisions.find(
      (c) => c.brand === 'primary' && c.semantic === 'success',
    );
    expect(collision?.fix.patch.seed).toBeUndefined();
  });

  it('a blue brand seed does not collide with info by default', () => {
    const system = buildSystem({ seed: '#2563EB' });
    expect(system.meta.collisions.filter((c) => c.brand === 'primary')).toEqual([]);
  });
});

describe('randomConfig and reproduce code', () => {
  it('is deterministic for the same code', () => {
    const a = randomConfig('altaf-1');
    const b = randomConfig('altaf-1');
    expect(a.config).toEqual(b.config);
    expect(a.code).toBe(b.code);
    const c = randomConfig('altaf-2');
    expect(c.config.seed).not.toBe(a.config.seed);
  });

  it('returned code reproduces the config via decode and randomConfig', () => {
    const { config, code } = randomConfig('reproduce-me');
    expect(code.startsWith('cse1.')).toBe(true);
    expect(decodeConfig(code)).toEqual(config);
    expect(randomConfig(code).config).toEqual(config);
  });

  it('encode/decode round-trips a full config', () => {
    const config = {
      seed: '#2563EB',
      harmony: 'triadic' as const,
      neutralTemperature: 'warm' as const,
      energy: 1.2,
      pins: { 'primary-9': '#123456' },
      locks: { seed: true },
    };
    expect(decodeConfig(encodeConfig(config))).toEqual(config);
    expect(() => decodeConfig('cse1.not-valid!!!')).toThrow(/Invalid reproduce code/);
    expect(() => decodeConfig('hello')).toThrow(/Invalid reproduce code/);
  });

  it('locks are unchanged by randomize; pins and familySeeds preserved', () => {
    const current = {
      seed: '#DC2626',
      harmony: 'triadic' as const,
      neutralTemperature: 'warm' as const,
      energy: 0.8,
      familySeeds: { secondary: '#F59E0B' },
      pins: { 'primary-9': '#123456' },
    };
    const { config } = randomConfig(
      'another-code',
      { seed: true, harmony: true, neutralTemperature: true, energy: true },
      current,
    );
    expect(config.seed).toBe('#DC2626');
    expect(config.harmony).toBe('triadic');
    expect(config.neutralTemperature).toBe('warm');
    expect(config.energy).toBe(0.8);
    expect(config.familySeeds).toEqual({ secondary: '#F59E0B' });
    expect(config.pins).toEqual({ 'primary-9': '#123456' });
  });

  it('unlocked fields actually randomize across codes', () => {
    const seeds = new Set(
      ['a', 'b', 'c', 'd', 'e'].map((code) => randomConfig(code).config.seed),
    );
    expect(seeds.size).toBeGreaterThan(3);
  });
});

describe('gamut target', () => {
  it('display-p3 authoring keeps badges truthful and hex rendered', () => {
    const system = buildSystem({ seed: '#2563EB', gamut: 'display-p3', energy: 1.5 });
    for (const mode of MODES) {
      for (const family of FAMILIES) {
        for (const stepColor of system.modes[mode][family]) {
          expect(stepColor.hex).toMatch(/^#[0-9A-F]{6}$/);
          if (stepColor.inSrgb) expect(stepColor.inDisplayP3).toBe(true);
        }
      }
    }
  });
});
