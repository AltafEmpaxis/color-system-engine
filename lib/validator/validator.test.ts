import { describe, expect, it } from 'vitest';
import { buildSystem } from '../solver/index.js';
import type { ColorSystem } from '../solver/index.js';
import { defaultContracts, validateSystem } from './index.js';

const clone = (system: ColorSystem): ColorSystem =>
  JSON.parse(JSON.stringify(system)) as ColorSystem;

describe('defaultContracts (declared pair graph)', () => {
  it('generates role-job contracts, not a cross-product', () => {
    const contracts = defaultContracts();
    // Per mode group (normal AA / high-contrast AAA-grade):
    // 8 families x (3 + 5 + 2 + 2 + 2 advisory) - 1 (neutral 11-on-3 is
    // the named placeholder contract) + neutral-on-step3 (16 - 1
    // duplicate) + 3 focus + 1 disabled legibility = 130; two groups
    // = 260 contracts covering 520 pairs (260 x 2 modes).
    expect(contracts).toHaveLength(260);
    const byId = new Map(contracts.map((c) => [c.id, c]));
    expect(byId.get('primary.11-on-primary.1')?.minContrast).toBe(4.5);
    expect(byId.get('primary.12-on-primary.5')?.minContrast).toBe(4.5);
    expect(byId.get('primary.8-on-primary.2')).toMatchObject({
      minContrast: 3.0, kind: 'non-text',
    });
    expect(byId.get('on-primary.9')?.foreground).toBe('on.primary.9');
    expect(byId.get('on-primary.10')?.minContrast).toBe(4.5);
    expect(byId.get('neutral.11-on-danger.3')?.minContrast).toBe(4.5);
    // Own-step-3, focus and placeholder guarantees (report section 7).
    expect(byId.get('primary.11-on-primary.3')).toMatchObject({
      minContrast: 4.5, kind: 'text',
    });
    expect(byId.get('danger.11-on-danger.3.hc')?.minContrast).toBe(7);
    expect(byId.get('focus-on-neutral.1')).toMatchObject({
      foreground: 'primary.8', minContrast: 3.0, kind: 'non-text', state: 'focus',
    });
    expect(byId.get('focus-on-neutral.2.hc')?.minContrast).toBe(4.5);
    expect(byId.get('focus-on-primary.3')?.foreground).toBe('primary.8');
    expect(byId.get('placeholder-on-neutral.1')).toMatchObject({
      foreground: 'neutral.11', background: 'neutral.1',
      minContrast: 4.5, kind: 'text', state: 'placeholder',
    });
    expect(byId.get('placeholder-on-neutral.3.hc')?.minContrast).toBe(7);
    // Decorative borders are advisory, never gates.
    expect(byId.get('primary.6-on-primary.1')).toMatchObject({
      kind: 'advisory', state: 'decorative-border',
    });
    expect(byId.get('primary.7-on-primary.1')?.kind).toBe('advisory');
    expect(byId.get('neutral.12-on-success.3')?.minContrast).toBe(4.5);
    // High-contrast modes: AAA-grade thresholds, large-text on-solid.
    expect(byId.get('primary.11-on-primary.1.hc')?.minContrast).toBe(7);
    expect(byId.get('primary.8-on-primary.2.hc')).toMatchObject({
      minContrast: 4.5, kind: 'non-text',
    });
    expect(byId.get('on-primary.9.hc')).toMatchObject({
      minContrast: 4.5, kind: 'large-text',
    });
    for (const contract of contracts) {
      expect(contract.modes).toHaveLength(2);
    }
  });

  it('disabled is a legibility contract, never a failure kind', () => {
    const disabled = defaultContracts().find((c) => c.state === 'disabled');
    expect(disabled).toMatchObject({
      foreground: 'neutral.8',
      background: 'neutral.3',
      minContrast: 3.0,
      kind: 'legibility',
    });
  });
});

describe('validateSystem on solver-built systems', () => {
  it('default contracts pass for yellow, blue, red and other seeds', () => {
    const seeds = [
      '#FFD400', // yellow: bright cusp, dark on-solid
      '#2563EB', // blue: dark cusp
      '#DC2626', // red
      '#7C3AED', // violet
      '#0EA5E9', // sky
      '#F97316', // orange
      '#808080', // achromatic
      '#111827', // near-black seed
      'oklch(0.75 0.12 160)',
    ];
    for (const seed of seeds) {
      const result = validateSystem(buildSystem({ seed }));
      const failed = result.pairs.filter((p) => p.status === 'fail');
      expect(failed, `seed ${seed}`).toEqual([]);
      expect(result.gates.fail, `seed ${seed}`).toBe(0);
      expect(result.pairs.length).toBe(260 * 2);
      expect(result.gates.pass).toBeGreaterThan(0);
    }
  });

  it('contracts pass across harmonies, temperatures, energy and gamut', () => {
    const configs = [
      { seed: '#FFD400', harmony: 'triadic' as const, energy: 1.5 },
      { seed: '#2563EB', harmony: 'mono' as const, energy: 0.4 },
      { seed: '#DC2626', neutralTemperature: 'warm' as const },
      { seed: '#0F766E', neutralTemperature: 'brand' as const, gamut: 'display-p3' as const, energy: 1.5 },
      { seed: '#B45309', harmony: 'tetradic' as const },
    ];
    for (const config of configs) {
      const result = validateSystem(buildSystem(config));
      expect(result.pairs.filter((p) => p.status === 'fail')).toEqual([]);
      expect(result.gates.fail).toBe(0);
    }
  });

  it('contracts pass for seeds swept around the whole hue circle', () => {
    for (let hue = 0; hue < 360; hue += 15) {
      for (const energy of [0.4, 1, 1.5]) {
        const result = validateSystem(buildSystem({
          seed: `oklch(0.6 0.18 ${hue})`,
          energy,
        }));
        const failed = result.pairs.filter((p) => p.status === 'fail');
        expect(failed, `hue ${hue} energy ${energy}`).toEqual([]);
        expect(result.gates.fail, `hue ${hue} energy ${energy}`).toBe(0);
      }
    }
  });

  it('has gates and diagnostics but no numeric health score', () => {
    const result = validateSystem(buildSystem({ seed: '#2563EB' }));
    expect(result).not.toHaveProperty('score');
    expect(result.gates).toEqual({
      pass: expect.any(Number),
      warn: expect.any(Number),
      fail: 0,
    });
    for (const diagnostic of result.diagnostics) {
      expect(diagnostic).not.toHaveProperty('score');
      expect(diagnostic.title.length).toBeGreaterThan(0);
      expect(diagnostic.detail.length).toBeGreaterThan(0);
    }
  });

  it('advisory decorative borders warn below floor, never fail', () => {
    const system = buildSystem({
      seed: '#2563EB',
      pins: { 'primary-6': '#FEFEFE', 'primary-7': '#FEFEFE' },
    });
    const result = validateSystem(system);
    const advisory = result.pairs.filter(
      (p) => p.kind === 'advisory' && p.foreground.startsWith('primary.'));
    expect(advisory.length).toBeGreaterThan(0);
    for (const pair of advisory) expect(pair.status).not.toBe('fail');
    expect(advisory.some((p) => p.status === 'warn')).toBe(true);
  });

  it('text outside its target band warns, solver-built text does not', () => {
    const clean = validateSystem(buildSystem({ seed: '#2563EB' }));
    expect(clean.diagnostics.filter((d) => d.id.startsWith('band.'))).toEqual([]);
    // Pin dark-mode-style overshoot into every mode: near-black text.
    const pinned = validateSystem(buildSystem({
      seed: '#2563EB',
      pins: { 'primary-11': '#0A0A0A' },
    }));
    const band = pinned.diagnostics.find(
      (d) => d.id === 'band.primary.11.light');
    expect(band?.severity).toBe('warning');
    expect(band?.metric).toBeGreaterThan(band?.threshold ?? 0);
  });

  it('disabled pair never fails, whatever the seed', () => {
    for (const seed of ['#FFD400', '#2563EB', '#DC2626', '#808080']) {
      const result = validateSystem(buildSystem({ seed }));
      const disabled = result.pairs.filter((p) => p.state === 'disabled');
      expect(disabled).toHaveLength(4);
      for (const pair of disabled) expect(pair.status).not.toBe('fail');
    }
  });
});

describe('validator catches broken input', () => {
  it('a deliberately broken pin fails its pair, pin itself stays exact', () => {
    // Pin low-contrast text to near-white: exact in every mode, unreadable
    // on light backgrounds. Solver must not move it; validator must fail it.
    const system = buildSystem({
      seed: '#2563EB',
      pins: { 'primary-11': '#FEFEFE' },
    });
    const result = validateSystem(system);
    const pair = result.pairs.find(
      (p) => p.contractId === 'primary.11-on-primary.1' && p.mode === 'light',
    );
    expect(pair?.status).toBe('fail');
    expect(pair?.metric).toBeLessThan(4.5);
    expect(result.gates.fail).toBeGreaterThan(0);
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'pair.primary.11-on-primary.1.light',
    );
    expect(diagnostic?.severity).toBe('error');
    expect(diagnostic?.metric).toBeLessThan(diagnostic?.threshold ?? 0);
    // Fix must not override the pin.
    expect(diagnostic?.fix?.patch).toEqual({});
    expect(diagnostic?.fix?.description).toMatch(/pinned/);
    // Pin invariance itself passes: the pin is present exactly.
    expect(result.diagnostics.filter((d) => d.id.startsWith('pin.moved'))).toEqual([]);
  });

  it('disabled below threshold only warns', () => {
    const system = buildSystem({
      seed: '#2563EB',
      pins: { 'neutral-8': '#E5E7EB' },
    });
    const disabledOnly = defaultContracts().filter((c) => c.state === 'disabled');
    const result = validateSystem(system, { contracts: disabledOnly });
    const light = result.pairs.find((p) => p.mode === 'light');
    expect(light?.metric).toBeLessThan(3.0);
    expect(light?.status).toBe('warn');
    expect(result.gates.fail).toBe(0);
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'pair.neutral.disabled-on-neutral.3.light',
    );
    expect(diagnostic?.severity).toBe('warning');
    expect(diagnostic?.detail).toMatch(/legibility warning, never a failure/);
  });

  it('collision is diagnosed when the seed sits near the success hue', () => {
    const result = validateSystem(buildSystem({ seed: '#22C55E' }));
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'collision.primary-success',
    );
    expect(diagnostic?.severity).toBe('warning');
    expect(diagnostic?.metric).toBeLessThanOrEqual(diagnostic?.threshold ?? 0);
    expect(diagnostic?.fix?.patch.seed).toBeDefined();
    // Collision is a warning, not a gate failure.
    expect(result.gates.fail).toBe(0);
    expect(result.gates.warn).toBeGreaterThan(0);
  });

  it('collision fix respects locked seed and energy', () => {
    const result = validateSystem(buildSystem({
      seed: '#22C55E',
      locks: { seed: true, energy: true },
    }));
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'collision.primary-success',
    );
    expect(diagnostic?.fix?.patch).toEqual({});
  });

  it('CVD semantic confusion warns (never errors) below threshold', () => {
    const system = buildSystem({ seed: '#2563EB' });
    const forced = validateSystem(system, { cvdThreshold: 0.5 });
    const cvd = forced.diagnostics.filter((d) => d.id.startsWith('cvd.'));
    expect(cvd.length).toBeGreaterThan(0);
    for (const diagnostic of cvd) {
      expect(diagnostic.severity).toBe('warning');
      expect(diagnostic.metric).toBeLessThan(0.5);
      expect(diagnostic.detail).toMatch(/color alone/);
    }
    expect(forced.gates.fail).toBe(0);
  });

  it('gamut badge dishonesty is an error', () => {
    const system = clone(buildSystem({ seed: '#2563EB' }));
    const step = system.modes.light.primary[8];
    if (step) step.inSrgb = !step.inSrgb;
    const result = validateSystem(system);
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'gamut.badge.light.primary.9',
    );
    expect(diagnostic?.severity).toBe('error');
    expect(result.gates.fail).toBeGreaterThan(0);
  });

  it('a moved pin is an error', () => {
    const system = clone(buildSystem({
      seed: '#2563EB',
      pins: { 'primary-9': '#123456' },
    }));
    const step = system.modes.dark.primary[8];
    if (step) {
      step.hex = '#654321';
      step.oklch = { l: 0.4, c: 0.05, h: 60 };
    }
    const result = validateSystem(system);
    expect(
      result.diagnostics.some((d) => d.id === 'pin.moved.dark.primary-9'),
    ).toBe(true);
  });

  it('a locked family seed hue that drifted is an error', () => {
    const system = clone(buildSystem({
      seed: '#2563EB',
      familySeeds: { secondary: '#F59E0B' },
    }));
    const solid = system.modes.light.secondary[8];
    if (solid) solid.oklch = { ...solid.oklch, h: ((solid.oklch.h ?? 0) + 60) % 360 };
    const result = validateSystem(system);
    expect(
      result.diagnostics.some((d) => d.id === 'lock.hue.secondary'),
    ).toBe(true);
  });

  it('unverified pair fix is withdrawn, never suggested', () => {
    const system = clone(buildSystem({ seed: '#2563EB' }));
    const text = system.modes.light.primary[10];
    if (text) {
      text.hex = '#DBEAFE';
      text.oklch = { l: 0.92, c: 0.03, h: text.oklch.h };
    }
    const result = validateSystem(system);
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'pair.primary.11-on-primary.1.light',
    );
    expect(diagnostic?.severity).toBe('error');
    // A pin applies in every mode: pinning light-mode text would break
    // dark modes, so rebuild verification withdraws the patch honestly.
    expect(diagnostic?.fix?.patch).toEqual({});
    expect(diagnostic?.fix?.description).toMatch(/No automatic fix verified/);
  });

  it('verified pair fix is suggested with rebuild evidence', () => {
    // A stricter-than-default custom contract the solver did not
    // build for: primary 11 on neutral 1 at 7:1 in light mode.
    const contracts = [{
      id: 'custom.primary-11-aaa',
      foreground: 'primary.11',
      background: 'neutral.1',
      minContrast: 7,
      kind: 'text' as const,
      modes: ['light' as const],
    }];
    const system = buildSystem({ seed: '#2563EB' });
    const result = validateSystem(system, { contracts });
    const diagnostic = result.diagnostics.find(
      (d) => d.id === 'pair.custom.primary-11-aaa.light',
    );
    expect(diagnostic?.severity).toBe('error');
    expect(diagnostic?.fix?.patch.pins?.['primary-11']).toMatch(/^#[0-9A-F]{6}$/);
    expect(diagnostic?.fix?.description).toMatch(/Verified by rebuild/);
    const rebuilt = buildSystem({
      ...system.config,
      pins: { ...system.config.pins, ...(diagnostic?.fix?.patch.pins ?? {}) },
    });
    expect(validateSystem(rebuilt, { contracts }).gates.fail)
      .toBeLessThan(result.gates.fail);
  });
});
