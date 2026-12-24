// Premium round: root-fix regression tests (fail-first).
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as core from 'color-system-engine/core';
import * as solver from 'color-system-engine/solver';
import { buildSystem, decodeConfig, encodeConfig } from 'color-system-engine/solver';
import { defaultContracts, validateSystem } from 'color-system-engine/validator';
import { adapters, diffSystems } from 'color-system-engine/adapters';

const root = fileURLToPath(new URL('../', import.meta.url));
const tsx = join(root, 'node_modules', '.bin', 'tsx');
const cliMain = join(root, 'lib', 'cli', 'main.ts');
function cli(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    execFile(tsx, ['--tsconfig', join(root, 'tsconfig.json'), cliMain, ...args],
      { cwd: root, timeout: 60000 }, (error, stdout, stderr) => {
        resolve({ code: error ? Number((error as { code?: number }).code ?? 1) : 0, stdout, stderr });
      });
  });
}
const adapterFile = (id: string, system: unknown, name: string): string => {
  const a = adapters.find((x) => x.id === id);
  if (!a) throw new Error(`missing adapter ${id}`);
  const f = a.export(system as never).find((x) => x.filename === name);
  if (!f) throw new Error(`${id} missing ${name}`);
  return f.content;
};

describe('1 config validation', () => {
  it('rejects NaN energy, bogus harmony/gamut/temperature, unknown keys', () => {
    expect(() => buildSystem({ seed: '#2563eb', energy: Number.NaN })).toThrow(/energy/i);
    expect(() => buildSystem({ seed: '#2563eb', energy: Infinity })).toThrow(/energy/i);
    expect(() => buildSystem({ seed: '#2563eb', harmony: 'bogus' as never })).toThrow(/harmony/i);
    expect(() => buildSystem({ seed: '#2563eb', gamut: 'cmyk' as never })).toThrow(/gamut/i);
    expect(() => buildSystem({ seed: '#2563eb', neutralTemperature: 'lukewarm' as never }))
      .toThrow(/neutralTemperature/i);
    expect(() => buildSystem({ seed: '#2563eb', bogusKey: 1 } as never)).toThrow(/bogusKey/);
    expect(() => buildSystem({ seed: '#2563eb', locks: { seed: 'yes' } as never })).toThrow(/locks/i);
    expect(() => buildSystem({ seed: '#2563eb', familySeeds: { bogus: '#fff' } as never }))
      .toThrow(/familySeeds/i);
    expect(() => buildSystem(null as never)).toThrow(/config/i);
    expect(typeof (solver as Record<string, unknown>).validateSystemConfig).toBe('function');
  });
  it('never emits NaN hex', () => {
    expect(() => core.oklchToHex({ l: Number.NaN, c: 0.1, h: 20 })).toThrow(/finite/i);
    expect(() => core.rgbToHex({ r: Number.NaN, g: 0, b: 0 })).toThrow(/finite/i);
    expect(() => core.formatOklch({ l: 0.5, c: Number.NaN, h: 0 })).toThrow(/finite/i);
  });
});

describe('2 achromatic seed + seed anchoring', () => {
  it('grey seed gives neutral primary/secondary/accent, not red', () => {
    const system = buildSystem({ seed: '#808080' });
    for (const family of ['primary', 'secondary', 'accent'] as const) {
      const solid = system.modes.light[family][8];
      expect(solid?.oklch.c, family).toBeLessThan(0.03);
      expect(solid?.hex).not.toMatch(/^#[c-f][0-9a-f]{2}[0-3][0-9a-f][0-3][0-9a-f]$/i);
    }
    // Semantic meanings stay coloured.
    expect(system.modes.light.success[8]?.oklch.c).toBeGreaterThan(0.08);
    expect(validateSystem(system).gates.fail).toBe(0);
  });
  it('seed lightness and chroma measurably anchor the solid', () => {
    const darkSeed = buildSystem({ seed: 'oklch(0.38 0.16 260)' });
    const lightSeed = buildSystem({ seed: 'oklch(0.78 0.16 260)' });
    const dl = (lightSeed.modes.light.primary[8]?.oklch.l ?? 0)
      - (darkSeed.modes.light.primary[8]?.oklch.l ?? 0);
    expect(dl).toBeGreaterThan(0.03);
    const muted = buildSystem({ seed: 'oklch(0.6 0.04 260)' });
    const vivid = buildSystem({ seed: 'oklch(0.6 0.24 260)' });
    expect((vivid.modes.light.primary[8]?.oklch.c ?? 0)
      - (muted.modes.light.primary[8]?.oklch.c ?? 0)).toBeGreaterThan(0.03);
  });
});

describe('3 alpha', () => {
  it('contrast composites alpha foreground over background', () => {
    // 50% black over white is mid grey, not black (21:1).
    const ratio = core.contrastRatio('#00000080', '#FFFFFF');
    expect(ratio).toBeGreaterThan(3.5);
    expect(ratio).toBeLessThan(4.5);
    expect(core.contrastRatio('#00000000', '#FFFFFF')).toBeCloseTo(1, 6);
    expect(core.contrastRatio({ l: 0, c: 0, h: 0, alpha: 0.5 }, '#FFFFFF'))
      .toBeCloseTo(ratio, 1);
  });
  it('pin alpha is preserved in oklch and hex; seed alpha is an explicit error', () => {
    const system = buildSystem({ seed: '#2563eb', pins: { 'primary-9': '#12345680' } });
    expect(system.modes.light.primary[8]?.oklch.alpha).toBeCloseTo(128 / 255, 6);
    expect(system.modes.light.primary[8]?.hex).toBe('#12345680');
    expect(() => buildSystem({ seed: '#2563eb80' })).toThrow(/alpha/i);
  });
});

describe('4 parseColor strict + new syntaxes + clamping', () => {
  it('parses hsl, lab, lch, color(display-p3)', () => {
    expect(core.parseColor('hsl(0 100% 50%)')).toEqual(core.hexToOklch('#FF0000'));
    expect(core.parseColor('hsl(120, 100%, 25%)')?.h).toBeGreaterThan(130);
    const lab = core.parseColor('lab(53.24% 80.09 67.20)');
    expect(lab).not.toBeNull();
    expect(core.deltaEOK(lab as never, core.hexToOklch('#FF0000'))).toBeLessThan(0.02);
    const lch = core.parseColor('lch(53.24% 104.55 39.999)');
    expect(core.deltaEOK(lch as never, core.hexToOklch('#FF0000'))).toBeLessThan(0.02);
    const p3 = core.parseColor('color(display-p3 1 0 0)');
    expect(p3).not.toBeNull();
    expect(core.inDisplayP3(p3 as never)).toBe(true);
    expect(core.inSrgb(p3 as never)).toBe(false);
    expect(core.parseColor('color(display-p3 1 0 0 / 50%)')?.alpha).toBe(0.5);
  });
  it('rejects junk strictly', () => {
    for (const junk of [
      'oklch(0.5abc 0.1 20)', 'oklch(0.5 0.1 20 30)', 'rgb(255, 0)', 'rgb(255 0 0, 0.5)',
      'rgb(255,,0,0)', 'hsl(120 50 50)', 'lab(50% 10)', 'color(display-p3 1 0)',
      'color(bogus 1 0 0)', 'oklch(0.5 0.1 20 / )', 'rgb(1 2 3 / 0.5 / 0.5)',
      '#12345', 'red', 'oklch()', 'hsl(120degx 50% 50%)', 'rgb(255 0 0) trailing',
    ]) {
      expect(core.parseColor(junk), junk).toBeNull();
    }
  });
  it('clamps per CSS', () => {
    expect(core.parseColor('oklch(150% 0.1 20)')?.l).toBe(1);
    expect(core.parseColor('oklch(-20% -0.1 20)')).toMatchObject({ l: 0, c: 0 });
    expect(core.parseColor('rgb(300 -10 0)')).toEqual(core.hexToOklch('#FF0000'));
    expect(core.parseColor('hsl(0 150% 50%)')).toEqual(core.hexToOklch('#FF0000'));
    expect(core.parseColor('oklch(0.5 0.1 20 / 200%)')?.alpha).toBe(1);
    expect(core.parseColor('lab(150% 0 0)')?.l).toBeCloseTo(1, 6);
  });
});

describe('5 validator HC thresholds + large-text', () => {
  it('HC text is 7, HC non-text/large is 4.5, large-text kind is used', () => {
    const contracts = defaultContracts();
    const hcText = contracts.filter((c) => c.kind === 'text'
      && c.modes.includes('light-high-contrast'));
    expect(hcText.length).toBeGreaterThan(0);
    for (const c of hcText) expect(c.minContrast).toBe(7);
    const hcNonText = contracts.filter((c) => c.kind === 'non-text'
      && c.modes.includes('dark-high-contrast'));
    for (const c of hcNonText) expect(c.minContrast).toBe(4.5);
    const large = contracts.filter((c) => c.kind === 'large-text');
    expect(large.length).toBeGreaterThan(0);
    const normalText = contracts.filter((c) => c.kind === 'text' && c.modes.includes('light'));
    for (const c of normalText) expect(c.minContrast).toBe(4.5);
    // Solver-built systems still pass every pair in every mode.
    for (const seed of ['#FFD400', '#2563EB', '#808080', '#DC2626']) {
      expect(validateSystem(buildSystem({ seed })).gates.fail, seed).toBe(0);
    }
  });
});

describe('6 fix patches verified by rebuild', () => {
  it('collision fix, when offered, actually clears the collision without new fails', () => {
    const system = buildSystem({ seed: '#22C55E' });
    const result = validateSystem(system);
    const diag = result.diagnostics.find((d) => d.id === 'collision.primary-success');
    expect(diag).toBeDefined();
    const patch = diag?.fix?.patch ?? {};
    if (Object.keys(patch).length > 0) {
      const rebuilt = buildSystem({ ...system.config, ...patch });
      expect(rebuilt.meta.collisions.filter(
        (c) => c.brand === 'primary' && c.semantic === 'success')).toEqual([]);
      expect(validateSystem(rebuilt).gates.fail).toBeLessThanOrEqual(result.gates.fail);
    } else {
      expect(diag?.fix?.description).toMatch(/no automatic|manual/i);
    }
  });
  it('a pair fix never increases fails when applied', () => {
    // Pinned white backgrounds in every mode break dark text; any offered
    // fix must verify, otherwise it must be an honest no-fix.
    const system = buildSystem({
      seed: '#2563EB',
      pins: { 'primary-1': '#FFFFFF', 'primary-2': '#FFFFFF' },
    });
    const result = validateSystem(system);
    expect(result.gates.fail).toBeGreaterThan(0);
    for (const diag of result.diagnostics.filter((d) => d.id.startsWith('pair.'))) {
      const patch = diag.fix?.patch ?? {};
      if (Object.keys(patch).length === 0) continue;
      const rebuilt = buildSystem({
        ...system.config, ...patch,
        pins: { ...system.config.pins, ...(patch.pins ?? {}) },
      });
      expect(validateSystem(rebuilt).gates.fail, diag.id)
        .toBeLessThan(result.gates.fail);
    }
  });
});

describe('7 tailwind bare vars + CLI gates', () => {
  it('tailwind dark block remaps bare family vars; css has semantic aliases + forced-colors', () => {
    const system = buildSystem({ seed: '#2563eb' });
    const tw = adapterFile('tailwind', system, 'tailwind-theme.css');
    const darkBlock = tw.split(':root[data-theme="dark"]')[1] ?? '';
    expect(darkBlock).toContain('--color-primary:');
    expect(darkBlock).toContain('--color-success:');
    const css = adapterFile('css', system, 'tokens.css');
    for (const alias of ['--color-success:', '--color-warning:', '--color-danger:',
      '--color-info:', '--color-success-text:', '--color-on-success:']) {
      expect(css, alias).toContain(alias);
    }
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('Canvas');
    expect(css).toContain('CanvasText');
  });
  it('cli: empty adapter errors, duplicates dedupe, fail writes nothing without --force', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cse-premium-'));
    expect((await cli(['build', '--seed', '#2563eb', '--out', dir, '--adapter', ''])).code).toBe(2);
    const dup = await cli(['build', '--seed', '#2563eb', '--out', dir, '--adapter', 'css,css']);
    expect(dup.code).toBe(0);
    expect(dup.stdout.match(/wrote .*tokens\.css/g)).toHaveLength(1);

    const failDir = await mkdtemp(join(tmpdir(), 'cse-premium-fail-'));
    const cfg = join(failDir, 'cfg.json');
    await writeFile(cfg, JSON.stringify({ seed: '#2563eb', pins: { 'primary-11': '#FEFEFE' } }));
    const outDir = join(failDir, 'out');
    const failed = await cli(['build', '--config', cfg, '--out', outDir, '--adapter', 'css']);
    expect(failed.code).toBe(1);
    expect(await readdir(failDir)).not.toContain('out');
    const forced = await cli(['build', '--config', cfg, '--out', outDir, '--adapter', 'css', '--force']);
    expect(forced.code).toBe(1);
    expect(await readFile(join(outDir, 'tokens.css'), 'utf8')).toContain('--color-primary-9:');
  });
  it('cli: unknown config keys exit 2; --fail-on-warn exits 1 on warnings', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cse-premium-warn-'));
    const bad = join(dir, 'bad.json');
    await writeFile(bad, JSON.stringify({ seed: '#2563eb', bogusKey: true }));
    expect((await cli(['check', '--config', bad])).code).toBe(2);
    // Green seed collides with success meaning -> warning, no fail.
    const plain = await cli(['check', '--seed', '#22C55E']);
    expect(plain.code).toBe(0);
    expect(plain.stdout).toMatch(/warn/);
    const strict = await cli(['check', '--seed', '#22C55E', '--fail-on-warn']);
    expect(strict.code).toBe(1);
  });
});

describe('8 decodeConfig validation + diffSystems depth', () => {
  it('decodeConfig rejects structurally invalid configs', () => {
    const encodeRaw = (config: unknown): string => {
      const json = JSON.stringify({ v: 1, config });
      return `cse1.${Buffer.from(json, 'utf8').toString('base64url')}`;
    };
    expect(() => decodeConfig(encodeRaw({ seed: '#2563eb', harmony: 'bogus' })))
      .toThrow(/Invalid reproduce code/);
    expect(() => decodeConfig(encodeRaw({ seed: 42 }))).toThrow(/Invalid reproduce code/);
    expect(() => decodeConfig(encodeRaw({ seed: '#2563eb', energy: 'high' })))
      .toThrow(/Invalid reproduce code/);
    expect(() => decodeConfig(encodeRaw({ seed: '#2563eb', extra: 1 })))
      .toThrow(/Invalid reproduce code/);
    expect(decodeConfig(encodeConfig({ seed: '#2563eb', harmony: 'triadic' })))
      .toEqual({ seed: '#2563eb', harmony: 'triadic' });
  });
  it('diff sees onHex-only, oklch-only, added and removed tokens', () => {
    const a = buildSystem({ seed: '#2563eb' });
    const b = JSON.parse(JSON.stringify(a)) as typeof a;
    const solid = b.modes.light.primary[8];
    if (solid) solid.onHex = '#123456';
    const step3 = b.modes.dark.accent[2];
    if (step3) step3.oklch = { ...step3.oklch, c: step3.oklch.c + 0.05 };
    b.modes.light.success = b.modes.light.success.slice(0, 11);
    const diff = diffSystems(a as never, b as never);
    const tokens = diff.changed.map((c) => c.token);
    expect(tokens.some((t) => t.includes('primary.9') && t.includes('on'))).toBe(true);
    expect(tokens).toContain('dark.accent.3');
    const removed = diff.changed.find((c) => c.token === 'light.success.12');
    expect(removed?.change).toBe('removed');
    const reverse = diffSystems(b as never, a as never);
    expect(reverse.changed.find((c) => c.token === 'light.success.12')?.change).toBe('added');
  });
});

describe('10 data-viz categorical palette', () => {
  it('core generator separates categories incl. CVD simulation', () => {
    const gen = (core as Record<string, unknown>).categoricalPalette as
      ((opts: Record<string, unknown>) => {
        colors: { hex: string; oklch: { l: number; c: number; h: number } }[];
        separation: { minDeltaE: number; minCvdDeltaE: number; threshold: number; passes: boolean };
      }) | undefined;
    expect(typeof gen).toBe('function');
    const palette = gen?.({ count: 8, seed: '#2563eb', mode: 'light' });
    expect(palette?.colors).toHaveLength(8);
    expect(new Set(palette?.colors.map((c) => c.hex)).size).toBe(8);
    expect(palette?.separation.minDeltaE).toBeGreaterThan(0.07);
    expect(palette?.separation.minCvdDeltaE).toBeGreaterThan(0.04);
    expect(() => gen?.({ count: 99 })).toThrow(/count/i);
    const dark = gen?.({ count: 6, seed: '#2563eb', mode: 'dark' });
    expect(dark?.colors.every((c) => c.oklch.l > 0.55)).toBe(true);
  });
  it('solver meta + adapter export carry chart colors', () => {
    const system = buildSystem({ seed: '#2563eb' }) as unknown as {
      meta: { categorical?: { light: { colors: { hex: string }[] }; dark: { colors: { hex: string }[] } } };
    };
    // Default series count is 7 (report section 8: n<=7 passes, n=8 is
    // the edge) — solver meta and exports must agree on the default.
    expect(system.meta.categorical?.light.colors.length).toBe(7);
    expect(system.meta.categorical?.dark.colors.length).toBe(7);
    const css = adapterFile('css', system, 'tokens.css');
    expect(css).toContain('--color-chart-1:');
    expect(css).toContain('--color-chart-7:');
    expect(css).not.toContain('--color-chart-8:');
    const dv = adapters.find((x) => x.id === 'dataviz');
    expect(dv).toBeDefined();
    const files = dv?.export(system as never) ?? [];
    expect(files.some((f) => f.filename.endsWith('.css'))).toBe(true);
    expect(files.some((f) => f.filename.endsWith('.json'))).toBe(true);
  });
});
