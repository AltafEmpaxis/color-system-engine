import { describe, expect, it } from 'vitest';
import {
  MAX_RECOMMENDED_BRAND_SEEDS, analyzeBrandSeeds, brandSeedConfigPatch,
  buildSystem, hueDistance, suggestBrandSeed,
} from 'color-system-engine/solver';
import { contrastRatio, parseColor } from 'color-system-engine/core';

const hueOf = (color: string): number => {
  const parsed = parseColor(color);
  if (!parsed || parsed.h === null) throw new Error(`no hue: ${color}`);
  return parsed.h;
};

describe('multi-seed brand colors', () => {
  it('single seed keeps the old flow: no issues for the default blue', () => {
    const analysis = analyzeBrandSeeds([{ role: 'primary', color: '#2563eb' }]);
    expect(analysis.ok).toBe(true);
    expect(analysis.issues).toEqual([]);
    expect(analysis.seeds).toHaveLength(1);
    expect(analysis.seeds[0]?.bestLabel).toBe('white');
    expect(analysis.neutral.hue).toBeCloseTo(hueOf('#2563eb'), 1);
    expect(analysis.neutral.chroma).toBeLessThanOrEqual(0.02);
  });

  it('hueDistance wraps the wheel', () => {
    expect(hueDistance(350, 10)).toBe(20);
    expect(hueDistance(10, 350)).toBe(20);
    expect(hueDistance(0, 180)).toBe(180);
    expect(hueDistance(262, 232)).toBe(30);
  });

  it('suggests analogous ±30°, complementary 180°, triadic 120°/240°', () => {
    const primary = '#2563eb';
    const h = hueOf(primary);
    expect(hueDistance(hueOf(suggestBrandSeed(primary, 'secondary')), h))
      .toBeCloseTo(30, 0);
    expect(hueDistance(hueOf(suggestBrandSeed(primary, 'accent')), h))
      .toBeCloseTo(30, 0);
    expect(hueDistance(
      hueOf(suggestBrandSeed(primary, 'secondary', 'complementary')), h))
      .toBeCloseTo(180, 0);
    expect(hueDistance(
      hueOf(suggestBrandSeed(primary, 'secondary', 'triadic')), h))
      .toBeCloseTo(120, 0);
    expect(hueDistance(
      hueOf(suggestBrandSeed(primary, 'accent', 'triadic')), h))
      .toBeCloseTo(240 > 180 ? 120 : 240, 0);
  });

  it('achromatic primary suggests a grey, never an invented hue', () => {
    const suggestion = suggestBrandSeed('#808080', 'secondary');
    const parsed = parseColor(suggestion);
    expect(parsed?.c ?? 1).toBeLessThan(0.02);
  });

  it('warns beyond 3 seeds and errors on duplicate/missing roles', () => {
    const four = analyzeBrandSeeds([
      { role: 'primary', color: '#2563eb' },
      { role: 'secondary', color: '#7c3aed' },
      { role: 'accent', color: '#0e7c7b' },
      { role: 'accent', color: '#e84393' },
    ]);
    expect(four.issues.some((i) => i.kind === 'count'
      && i.measured.count === 4
      && i.measured.recommendedMax === MAX_RECOMMENDED_BRAND_SEEDS)).toBe(true);
    expect(four.issues.some((i) => i.kind === 'duplicate-role'
      && i.severity === 'error')).toBe(true);
    expect(four.ok).toBe(false);

    const noPrimary = analyzeBrandSeeds([
      { role: 'secondary', color: '#7c3aed' },
    ]);
    expect(noPrimary.issues.some((i) => i.kind === 'missing-primary')).toBe(true);
    expect(noPrimary.ok).toBe(false);
  });

  it('near-duplicate hues clash with measured numbers and computed fixes', () => {
    const analysis = analyzeBrandSeeds([
      { role: 'primary', color: '#2563eb' },
      { role: 'secondary', color: '#2f6bf0' },
    ]);
    const clash = analysis.issues.find((i) => i.kind === 'hue-clash');
    expect(clash?.severity).toBe('error');
    expect(clash?.measured.deltaH).toBeLessThanOrEqual(15);
    expect(clash?.measured.deltaE).toBeLessThanOrEqual(0.14);
    const shift = clash?.suggestions.find((s) => s.action === 'shift-hue');
    expect(shift?.color).toBeDefined();
    expect(hueDistance(hueOf(shift?.color ?? ''), hueOf('#2563eb')))
      .toBeGreaterThan(15);
    const reduce = clash?.suggestions.find((s) => s.action === 'reduce-chroma');
    expect(parseColor(reduce?.color ?? '')?.c ?? 1)
      .toBeLessThan(parseColor('#2f6bf0')?.c ?? 0);
    expect(analysis.pairs[0]?.relation).toBe('near-duplicate');
  });

  it('brand seed in a semantic zone is reported; anchor never moves', () => {
    // A saturated red accent sits in the danger zone (anchor 27°).
    const analysis = analyzeBrandSeeds([
      { role: 'primary', color: '#2563eb' },
      { role: 'accent', color: '#dc2626' },
    ]);
    const clash = analysis.issues.find((i) => i.kind === 'semantic-clash');
    expect(clash).toBeDefined();
    expect(clash?.measured.anchor).toBe(27);
    expect(clash?.measured.deltaH).toBeLessThanOrEqual(15);
    const shift = clash?.suggestions.find((s) => s.action === 'shift-hue');
    expect(hueDistance(hueOf(shift?.color ?? ''), 27)).toBeGreaterThan(15);
    expect(analysis.semanticNote).toContain('never brand roles');
  });

  it('contrast conflict carries ratios and a darkened fix that passes', () => {
    // Mid yellow primary: white label fails, near-black passes.
    const analysis = analyzeBrandSeeds([{ role: 'primary', color: '#eab308' }]);
    const issue = analysis.issues.find((i) => i.kind === 'contrast');
    expect(issue).toBeDefined();
    expect(issue?.measured.whiteLabelContrast).toBeLessThan(4.5);
    expect(issue?.measured.blackLabelContrast).toBeGreaterThan(4.5);
    const darken = issue?.suggestions.find((s) => s.action === 'darken');
    expect(darken?.color).toBeDefined();
    expect(contrastRatio('#ffffff', darken?.color ?? '')).toBeGreaterThanOrEqual(4.5);
    expect(analysis.seeds[0]?.bestLabel).toBe('black');
  });

  it('seed failing both surfaces gets darken and lighten corrections', () => {
    // Saturated mid-lightness green can fail 4.5:1 on white and black.
    const analysis = analyzeBrandSeeds([{ role: 'primary', color: '#22c55e' }]);
    const seed = analysis.seeds[0];
    expect(seed).toBeDefined();
    if ((seed?.contrastOnLight ?? 0) < 4.5
      && (seed?.contrastOnDark ?? 0) < 4.5) {
      const issue = analysis.issues.find((i) => i.kind === 'contrast');
      const darken = issue?.suggestions.find((s) => s.action === 'darken');
      const lighten = issue?.suggestions.find((s) => s.action === 'lighten');
      expect(contrastRatio('#ffffff', darken?.color ?? ''))
        .toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(lighten?.color ?? '', '#111111'))
        .toBeGreaterThanOrEqual(4.5);
    } else {
      // Measured reality for this seed: at least one surface passes,
      // so no both-surfaces issue may be invented.
      expect(Math.max(seed?.contrastOnLight ?? 0, seed?.contrastOnDark ?? 0))
        .toBeGreaterThanOrEqual(4.5);
    }
  });

  it('equal-lightness complementary solids warn about vibration', () => {
    const analysis = analyzeBrandSeeds([
      { role: 'primary', color: 'oklch(0.55 0.18 260)' },
      { role: 'secondary', color: 'oklch(0.55 0.18 80)' },
    ]);
    const issue = analysis.issues.find((i) => i.kind === 'vibration');
    expect(issue).toBeDefined();
    expect(issue?.measured.deltaH).toBeCloseTo(180, 0);
    expect(issue?.measured.deltaL).toBeLessThan(0.08);
    expect(issue?.suggestions.some((s) => s.action === 'neutral-between'))
      .toBe(true);
  });

  it('proportion guardrails sum to 100 and keep accent under 10%', () => {
    const combos = [
      [{ role: 'primary', color: '#2563eb' }],
      [
        { role: 'primary', color: '#2563eb' },
        { role: 'secondary', color: '#7c3aed' },
      ],
      [
        { role: 'primary', color: '#2563eb' },
        { role: 'accent', color: '#e84393' },
      ],
      [
        { role: 'primary', color: '#2563eb' },
        { role: 'secondary', color: '#7c3aed' },
        { role: 'accent', color: '#0e7c7b' },
      ],
    ] as const;
    for (const combo of combos) {
      const { classic, ui } = analyzeBrandSeeds([...combo]).proportion;
      expect(classic.reduce((sum, s) => sum + s.percent, 0)).toBe(100);
      expect(ui.reduce((sum, s) => sum + s.percent, 0)).toBe(100);
      expect(classic.map((s) => s.percent)).toEqual([60, 30, 10]);
      expect(ui[0]?.percent).toBe(80);
      for (const segment of [...classic, ...ui]) {
        if (segment.role === 'accent') {
          expect(segment.percent).toBeLessThanOrEqual(10);
        }
      }
      const uiAccent = ui.find((s) => s.role === 'accent');
      if (uiAccent) expect(uiAccent.percent).toBeLessThanOrEqual(5);
    }
  });

  it('config patch maps roles onto seed + familySeeds + brand neutral', () => {
    expect(brandSeedConfigPatch([{ role: 'primary', color: '#2563eb' }]))
      .toEqual({
        seed: '#2563eb', familySeeds: {}, neutralTemperature: 'brand',
      });
    expect(brandSeedConfigPatch([
      { role: 'primary', color: '#2563eb' },
      { role: 'secondary', color: '#7c3aed' },
      { role: 'accent', color: '#0e7c7b' },
    ])).toEqual({
      seed: '#2563eb',
      familySeeds: { secondary: '#7c3aed', accent: '#0e7c7b' },
      neutralTemperature: 'brand',
    });
    expect(() => brandSeedConfigPatch([
      { role: 'secondary', color: '#7c3aed' },
    ])).toThrow(/primary/);
    expect(() => brandSeedConfigPatch([
      { role: 'primary', color: '#2563eb' },
      { role: 'primary', color: '#7c3aed' },
    ])).toThrow(/Duplicate/);
    expect(() => brandSeedConfigPatch([
      { role: 'primary', color: '#2563eb' },
      { role: 'secondary', color: '#7c3aed' },
      { role: 'accent', color: '#0e7c7b' },
      { role: 'accent', color: '#e84393' },
    ])).toThrow(/At most 3/);
  });

  it('patched config builds a system whose brand hues follow the seeds', () => {
    const patch = brandSeedConfigPatch([
      { role: 'primary', color: '#2563eb' },
      { role: 'secondary', color: '#7c3aed' },
      { role: 'accent', color: '#0e7c7b' },
    ]);
    const system = buildSystem({ ...patch, harmony: 'analogous' });
    const solidHue = (family: 'primary' | 'secondary' | 'accent'): number =>
      system.modes.light[family][8]?.oklch.h ?? -1;
    expect(hueDistance(solidHue('secondary'), hueOf('#7c3aed'))).toBeLessThan(2);
    expect(hueDistance(solidHue('accent'), hueOf('#0e7c7b'))).toBeLessThan(2);
    // Neutral is tinted toward the primary hue, at low chroma.
    const neutral = system.modes.light.neutral[8]?.oklch;
    expect(neutral?.c ?? 1).toBeLessThan(0.04);
    expect(hueDistance(neutral?.h ?? -1, hueOf('#2563eb'))).toBeLessThan(2);
    // Semantic families stay in their reserved zones.
    const dangerHue = system.modes.light.danger[8]?.oklch.h ?? -1;
    expect(hueDistance(dangerHue, 27)).toBeLessThanOrEqual(6);
  });

  it('invalid and translucent seeds throw instead of being coerced', () => {
    expect(() => analyzeBrandSeeds([{ role: 'primary', color: 'banana' }]))
      .toThrow(/Invalid brand seed/);
    expect(() => analyzeBrandSeeds([
      { role: 'primary', color: 'oklch(0.55 0.15 260 / 0.5)' },
    ])).toThrow(/alpha/);
  });

  it('achromatic extra seed warns; achromatic primary does not clash', () => {
    const analysis = analyzeBrandSeeds([
      { role: 'primary', color: '#808080' },
      { role: 'accent', color: '#909090' },
    ]);
    expect(analysis.issues.some((i) => i.kind === 'achromatic'
      && i.roles.includes('accent'))).toBe(true);
    expect(analysis.issues.some((i) => i.kind === 'hue-clash')).toBe(false);
    expect(analysis.pairs[0]?.deltaH).toBeNull();
    expect(analysis.neutral.hue).toBeNull();
  });
});
