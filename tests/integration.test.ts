/**
 * Integration tests (QA, Quinn): export round-trips, the gate-fail proof
 * (broken pin fails, restoring it passes — before/after), and CLI exit
 * codes against the built dist (node dist/cli/main.js).
 *
 * CLI tests require `npm run build:lib` first; they fail with that
 * instruction rather than skipping silently.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  adapters, categoricalReport, CATEGORICAL_DEFAULT_COUNT, diffSystems,
} from 'color-system-engine/adapters';
import { contrastRatio } from 'color-system-engine/core';
import type { Adapter, ColorSystem as AdapterColorSystem, ExportFile } from 'color-system-engine/adapters';
import { buildSystem, FAMILIES, MODES } from 'color-system-engine/solver';
import type { SystemConfig } from 'color-system-engine/solver';
import { validateSystem } from 'color-system-engine/validator';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI_DIST = join(ROOT, 'dist', 'cli', 'main.js');
const HEX = /^#[0-9a-fA-F]{6}$/;

const system = buildSystem({ seed: '#3366FF' });
// Solver ColorSystem is structurally assignable to adapters ColorSystem
// (verified: no cast needed; regression guard for the former index-signature defect).
const exportable: AdapterColorSystem = system;

function adapter(id: string): Adapter {
  const found = adapters.find((a) => a.id === id);
  if (!found) throw new Error(`adapter "${id}" missing; have ${adapters.map((a) => a.id).join(', ')}`);
  return found;
}

function fileByName(files: ExportFile[], filename: string): ExportFile {
  const found = files.find((f) => f.filename === filename);
  if (!found) {
    throw new Error(`export file "${filename}" missing; have ${files.map((f) => f.filename).join(', ')}`);
  }
  return found;
}

type Json = Record<string, unknown>;
const asJson = (content: string): Json => JSON.parse(content) as Json;
const child = (obj: Json, key: string): Json => obj[key] as Json;

describe('export round-trips', () => {
  it('DTCG: JSON parses, structured color objects, aliases resolve to primitives', () => {
    const files = adapter('dtcg').export(exportable);
    const filenames = new Set(files.map((f) => f.filename));

    // Per-mode primitive files: every family, steps 1..12 + on-solid,
    // structured {colorSpace, components[3], alpha, hex} matching the system.
    const primitivesByMode = new Map<string, Json>();
    for (const mode of MODES) {
      const parsed = asJson(fileByName(files, `tokens/primitives.${mode}.tokens.json`).content);
      primitivesByMode.set(mode, parsed);
      const color = child(parsed, 'color');
      expect(color['$type']).toBe('color');
      for (const family of FAMILIES) {
        const group = child(color, family);
        for (let step = 1; step <= 12; step++) {
          const token = child(group, String(step));
          const value = child(token, '$value');
          expect(value['colorSpace'], `${mode}/${family}-${step}`).toBe('oklch');
          const components = value['components'] as number[];
          expect(components).toHaveLength(3);
          const authored = system.modes[mode][family][step - 1];
          expect(components[0]).toBeCloseTo(authored?.oklch.l ?? NaN, 3);
          expect(String(value['hex']).toLowerCase()).toBe(authored?.hex.toLowerCase());
        }
        const onSolid = child(child(group, 'on-solid'), '$value');
        expect(onSolid['hex']).toMatch(HEX);
      }
    }

    // Semantic aliases are curly-brace references (not duplicated values)
    // and every one resolves, in every mode, to a structured primitive.
    const semantic = asJson(fileByName(files, 'tokens/semantic.tokens.json').content);
    const semanticGroup = child(child(semantic, 'color'), 'semantic');
    const aliasEntries = Object.entries(semanticGroup);
    expect(aliasEntries.length).toBeGreaterThan(0);
    for (const [name, token] of aliasEntries) {
      const ref = (token as Json)['$value'];
      expect(typeof ref, `semantic.${name} must be an alias string`).toBe('string');
      const match = /^\{color\.([a-z]+)\.([a-z0-9-]+)\}$/.exec(String(ref));
      expect(match, `semantic.${name} alias shape: ${String(ref)}`).not.toBeNull();
      if (!match) continue;
      for (const mode of MODES) {
        const primitives = primitivesByMode.get(mode);
        if (!primitives) throw new Error(`no primitives for ${mode}`);
        const target = child(child(child(primitives, 'color'), match[1] ?? ''), match[2] ?? '');
        const value = child(target, '$value');
        expect(value['colorSpace'], `${mode} alias ${String(ref)}`).toBeDefined();
        expect(value['hex']).toMatch(HEX);
      }
    }

    // Resolver: version, one context per mode, sources are emitted files.
    const resolver = asJson(fileByName(files, 'tokens.resolver.json').content);
    expect(resolver['version']).toBe('2025.10');
    const theme = child(child(resolver, 'modifiers'), 'theme');
    const contexts = child(theme, 'contexts');
    expect(Object.keys(contexts).sort()).toEqual([...MODES].sort());
    const core = child(child(resolver, 'sets'), 'core');
    const sources = [
      ...(core['sources'] as Json[]),
      ...Object.values(contexts).flatMap((c) => c as Json[]),
    ];
    for (const source of sources) {
      expect(filenames.has(String(source['$ref'])), `resolver source ${String(source['$ref'])}`).toBe(true);
    }
  });

  it('MUI: colors.json shape, official rgba alpha text/divider/action, hex intentions', () => {
    // MUI createPalette defaults are alpha tokens, not hex: text/divider/
    // action are rgba() over the neutral-12 base with official MUI alpha
    // values (light text .87/.6/.38, dark 1/.7/.5, divider .12, ...).
    // Intentions/grey/background/common stay hex. This replaces the old
    // hex-only assertion, which the alpha change invalidated by design.
    const [file] = adapter('mui').export(exportable);
    if (!file) throw new Error('mui adapter exported no files');
    expect(file.filename).toBe('colors.json');
    const parsed = asJson(file.content);
    const RGBA = /^rgba\((\d+), (\d+), (\d+), ([0-9.]+)\)$/;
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

    for (const mode of ['light', 'dark'] as const) {
      const palette = child(child(parsed, mode), 'palette');
      expect(palette['mode']).toBe(mode);
      for (const intention of ['primary', 'secondary', 'error', 'warning', 'info', 'success']) {
        const group = child(palette, intention);
        for (const key of ['main', 'light', 'dark', 'contrastText']) {
          expect(group[key], `${mode}.${intention}.${key}`).toMatch(HEX);
        }
      }
      const grey = child(palette, 'grey');
      for (const key of ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', 'A100', 'A200', 'A400', 'A700']) {
        expect(grey[key], `${mode}.grey.${key}`).toMatch(HEX);
      }
      // Alpha tokens: exact official alpha, rgb base = neutral-12.
      const baseHex = system.modes[mode].neutral[11]?.hex ?? '';
      const baseRgb = [1, 3, 5].map((i) => parseInt(baseHex.slice(i, i + 2), 16));
      const expectAlpha = (value: unknown, alpha: number, label: string): void => {
        const match = RGBA.exec(String(value));
        expect(match, `${label} must be rgba(), got ${String(value)}`).not.toBeNull();
        expect([Number(match?.[1]), Number(match?.[2]), Number(match?.[3])], label)
          .toEqual(baseRgb);
        expect(Number(match?.[4]), label).toBe(alpha);
        expect(String(value), label).not.toMatch(HEX);
      };
      const alpha = MUI_ALPHA[mode];
      for (const key of ['primary', 'secondary', 'disabled'] as const) {
        expectAlpha(child(palette, 'text')[key], alpha.text[key], `${mode}.text.${key}`);
      }
      expectAlpha(palette['divider'], alpha.divider, `${mode}.divider`);
      const action = child(palette, 'action');
      for (const key of ['active', 'hover', 'selected', 'disabled', 'disabledBackground', 'focus'] as const) {
        expectAlpha(action[key], alpha.action[key], `${mode}.action.${key}`);
      }
      expect(action['hoverOpacity']).toBe(alpha.opacity.hover);
      expect(action['selectedOpacity']).toBe(alpha.opacity.selected);
      expect(action['disabledOpacity']).toBe(alpha.opacity.disabled);
      expect(action['focusOpacity']).toBe(alpha.opacity.focus);
      expect(action['activatedOpacity']).toBe(alpha.opacity.activated);
      // Background: default = neutral-1; paper elevated (white in light,
      // surface = neutral-2 in dark).
      const background = child(palette, 'background');
      expect(String(background['default']).toLowerCase())
        .toBe(system.modes[mode].neutral[0]?.hex.toLowerCase());
      expect(String(background['paper']).toLowerCase()).toBe(
        mode === 'light' ? '#ffffff' : system.modes.dark.neutral[1]?.hex.toLowerCase(),
      );
      expect(child(palette, 'common')['black']).toMatch(HEX);
      expect(child(palette, 'common')['white']).toMatch(HEX);
      expect(palette['contrastThreshold']).toBe(4.5);
      // No nativeColor / wide-gamut leakage in colors.json.
      expect(file.content).not.toContain('nativeColor');
      expect(file.content).not.toContain('oklch(');
    }
    // primary.main is the solved light solid step, not an invented value.
    const lightPrimary = child(child(child(parsed, 'light'), 'palette'), 'primary');
    expect(String(lightPrimary['main']).toLowerCase()).toBe(
      system.modes.light.primary[8]?.hex.toLowerCase(),
    );
  });

  it('CSS: all families, all steps, all four mode selectors', () => {
    const [file] = adapter('css').export(exportable);
    if (!file) throw new Error('css adapter exported no files');
    for (const family of FAMILIES) {
      for (let step = 1; step <= 12; step++) {
        expect(file.content, `--color-${family}-${step}`).toContain(`--color-${family}-${step}:`);
      }
      expect(file.content).toContain(`--color-${family}-on-solid:`);
    }
    expect(file.content).toContain(':root {');
    expect(file.content).toContain('[data-theme="dark"]');
    expect(file.content).toContain('[data-theme="light-high-contrast"]');
    expect(file.content).toContain('[data-theme="dark-high-contrast"]');
  });

  it('Tailwind: @custom-variant dark binds dark: to the data-theme switch', () => {
    const [file] = adapter('tailwind').export(exportable);
    if (!file) throw new Error('tailwind adapter exported no files');
    expect(file.content).toContain(
      '@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));',
    );
    expect(file.content).toContain('@theme {');
    expect(file.content).toContain(':root[data-theme="dark"]');
  });

  it('surface = neutral-2 consistently across adapters (background = neutral-1)', () => {
    const n1 = (mode: (typeof MODES)[number]): string =>
      system.modes[mode].neutral[0]?.hex.toLowerCase() ?? '';
    const n2 = (mode: (typeof MODES)[number]): string =>
      system.modes[mode].neutral[1]?.hex.toLowerCase() ?? '';
    expect(n2('light')).not.toBe(n1('light'));

    // CSS: semantic aliases reference the neutral primitives.
    const css = fileByName(adapter('css').export(exportable), 'tokens.css').content;
    expect(css).toMatch(/--color-surface:\s*var\(--color-neutral-2\)/);
    expect(css).toMatch(/--color-background:\s*var\(--color-neutral-1\)/);

    // Tailwind: semantic values are the neutral-2 color per mode block
    // (authored OKLCH of neutral step 2, not step 1).
    const tw = fileByName(adapter('tailwind').export(exportable), 'tailwind-theme.css').content;
    const surfaceValues = [...tw.matchAll(/--color-surface:\s*oklch\(([0-9.]+) /g)]
      .map((m) => Number(m[1]));
    expect(surfaceValues).toEqual(
      MODES.map((mode) => Number((system.modes[mode].neutral[1]?.oklch.l ?? NaN).toFixed(4))),
    );

    // DTCG: semantic alias points at the neutral.2 primitive.
    const semantic = asJson(
      fileByName(adapter('dtcg').export(exportable), 'tokens/semantic.tokens.json').content,
    );
    const semanticGroup = child(child(semantic, 'color'), 'semantic');
    expect(child(semanticGroup, 'surface')['$value']).toBe('{color.neutral.2}');
    expect(child(semanticGroup, 'background')['$value']).toBe('{color.neutral.1}');

    // Material: surface/background hex per scheme.
    const material = asJson(
      fileByName(adapter('material').export(exportable), 'material-theme.json').content,
    );
    for (const mode of MODES) {
      const scheme = child(child(material, 'schemes'), mode);
      expect(String(scheme['surface']).toLowerCase(), `material ${mode} surface`).toBe(n2(mode));
      expect(String(scheme['background']).toLowerCase(), `material ${mode} background`)
        .toBe(n1(mode));
    }

    // Figma variables: semantic/surface hex per mode.
    const figma = asJson(
      fileByName(adapter('figma').export(exportable), 'figma-variables.json').content,
    );
    const collections = figma['collections'] as Json[];
    const variables = (collections[0]?.['variables'] ?? []) as Json[];
    const surfaceVar = variables.find((v) => v['name'] === 'semantic/surface');
    expect(surfaceVar, 'figma semantic/surface variable').toBeDefined();
    for (const mode of MODES) {
      const value = child(child(surfaceVar ?? {}, 'valuesByMode'), mode);
      expect(String(value['hex']).toLowerCase(), `figma ${mode} surface`).toBe(n2(mode));
    }

    // Compose: val Surface = neutral-2 (light object first, dark second).
    const kt = fileByName(adapter('compose').export(exportable), 'ColorSystem.kt').content;
    const composeSurfaces = [...kt.matchAll(/val Surface = Color\(0xFF([0-9A-F]{6})\)/g)]
      .map((m) => `#${(m[1] ?? '').toLowerCase()}`);
    expect(composeSurfaces).toEqual(MODES.map((mode) => n2(mode)));

    // Apple: Surface colorset components = neutral-2 sRGB (3 decimals),
    // distinct from Background = neutral-1.
    const appleSurface = asJson(fileByName(
      adapter('apple').export(exportable), 'Surface.colorset/Contents.json',
    ).content);
    const appleColors = appleSurface['colors'] as Json[];
    const components = child(child(appleColors[0] ?? {}, 'color'), 'components');
    const expected = [1, 3, 5].map(
      (i) => (parseInt(n2('light').slice(i, i + 2), 16) / 255).toFixed(3),
    );
    expect([components['red'], components['green'], components['blue']]).toEqual(expected);
  });

  it('categorical: default 7 series, passes surfaced, every mark >= 3:1 on background', () => {
    expect(CATEGORICAL_DEFAULT_COUNT).toBe(7);
    const report = categoricalReport(exportable);
    for (const mode of ['light', 'dark'] as const) {
      const side = report[mode];
      expect(side.count, `${mode} categorical count`).toBe(7);
      expect(side.colors).toHaveLength(7);
      // passes is surfaced as data, consistent with its parts, and a
      // failing palette carries a warning (never silently exported).
      expect(typeof side.passes).toBe('boolean');
      expect(side.passes).toBe(side.separation.passes && side.background.passes);
      if (!side.passes) expect(side.warnings.length).toBeGreaterThan(0);
      // Background gate: threshold 3 and every mark independently >= 3:1
      // on the mode background (neutral-1), measured on rendered hex.
      expect(side.background.threshold).toBe(3);
      expect(side.background.hex.toLowerCase())
        .toBe(system.modes[mode].neutral[0]?.hex.toLowerCase());
      expect(side.background.passes).toBe(true);
      for (const color of side.colors) {
        expect(
          contrastRatio(color.hex, side.background.hex),
          `${mode} chart-${color.index} ${color.hex} on ${side.background.hex}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
    // The same report is surfaced in dataviz.json, color-system.json
    // meta and the CSS chart variables (7 series, no chart-8).
    const dataviz = asJson(
      fileByName(adapter('dataviz').export(exportable), 'dataviz.json').content,
    );
    for (const mode of ['light', 'dark'] as const) {
      const side = child(dataviz, mode);
      expect(side['count'], `dataviz ${mode} count`).toBe(7);
      expect(side['passes']).toBe(report[mode].passes);
      expect(child(side, 'background')['passes']).toBe(true);
    }
    const plain = asJson(
      fileByName(adapter('json').export(exportable), 'color-system.json').content,
    );
    const metaCategorical = child(child(plain, 'meta'), 'categorical');
    expect(child(metaCategorical, 'light')['count']).toBe(7);
    expect(child(metaCategorical, 'dark')['passes']).toBe(report.dark.passes);
    const css = fileByName(adapter('css').export(exportable), 'tokens.css').content;
    expect(css).toContain('--color-chart-7:');
    expect(css).not.toContain('--color-chart-8:');
  });

  it('diffSystems: identical systems diff to zero; a new seed diffs', () => {
    const identical = diffSystems(exportable, exportable);
    expect(identical.changed).toEqual([]);
    expect(identical.summary).toContain('0 of');

    const other = buildSystem({ seed: '#FF6633' });
    const diff = diffSystems(exportable, other);
    expect(diff.changed.length).toBeGreaterThan(0);
    for (const change of diff.changed.slice(0, 5)) {
      expect(change.before).toMatch(HEX);
      expect(change.after).toMatch(HEX);
      expect(change.deltaEOK).toBeGreaterThan(0);
    }
  });

  it('every adapter exports at least one non-empty file and labels its honesty', () => {
    expect(adapters.length).toBeGreaterThan(0);
    for (const a of adapters) {
      expect(a.honesty.length, `${a.id} honesty label`).toBeGreaterThan(20);
      const files = a.export(exportable);
      expect(files.length, `${a.id} files`).toBeGreaterThan(0);
      for (const f of files) {
        expect(f.filename.length).toBeGreaterThan(0);
        expect(f.content.length, `${a.id}/${f.filename}`).toBeGreaterThan(0);
        // Every exported JSON file is parse-valid as shipped; no export
        // leaks NaN/undefined/object stringification.
        if (f.filename.endsWith('.json')) {
          expect(() => JSON.parse(f.content), `${a.id}/${f.filename}`).not.toThrow();
        }
        expect(f.content, `${a.id}/${f.filename}`).not.toMatch(/NaN|undefined|\[object/);
      }
    }
  });
});

describe('gate-fail proof (before / broken / after)', () => {
  it('a broken pin produces gates.fail > 0; removing it returns fail to 0', () => {
    const good: SystemConfig = { seed: '#3366FF' };
    const before = validateSystem(buildSystem(good));
    expect(before.gates.fail).toBe(0);
    expect(before.pairs.some((p) => p.status === 'fail')).toBe(false);

    // Deliberately broken: near-white low-contrast text pinned in every
    // mode. The solver must keep the pin exact; the validator must fail it.
    const brokenConfig: SystemConfig = { ...good, pins: { 'primary-11': '#FEFEFE' } };
    const brokenSystem = buildSystem(brokenConfig);
    for (const mode of MODES) {
      expect(brokenSystem.modes[mode].primary[10]?.hex.toUpperCase()).toBe('#FEFEFE');
    }
    const broken = validateSystem(brokenSystem);
    expect(broken.gates.fail).toBeGreaterThan(0);
    const failingPairs = broken.pairs.filter((p) => p.status === 'fail');
    expect(failingPairs.length).toBeGreaterThan(0);
    expect(failingPairs.every((p) => p.foreground === 'primary.11')).toBe(true);
    expect(
      broken.diagnostics.some((d) => d.severity === 'error'),
      'broken pin must surface error diagnostics, not only pair rows',
    ).toBe(true);

    // Restoring the config (pin removed) returns the gates to clean.
    const after = validateSystem(buildSystem(good));
    expect(after.gates.fail).toBe(0);
    expect(after.gates.pass).toBe(before.gates.pass);
  });

  it('broken focus and placeholder pins fail their named gates; restoring passes', () => {
    const good: SystemConfig = { seed: '#3366FF' };
    expect(validateSystem(buildSystem(good)).gates.fail).toBe(0);

    // Focus ring pinned near-white: focus-on-* pairs must fail (the ring
    // is gated non-text, not advisory), in light modes at minimum.
    const brokenFocus = validateSystem(
      buildSystem({ ...good, pins: { 'primary-8': '#FEFEFE' } }),
    );
    expect(brokenFocus.gates.fail).toBeGreaterThan(0);
    const focusFails = brokenFocus.pairs.filter(
      (p) => p.state === 'focus' && p.status === 'fail',
    );
    expect(focusFails.length).toBeGreaterThan(0);
    expect(focusFails.every((p) => p.foreground === 'primary.8')).toBe(true);

    // Placeholder text pinned near-white: placeholder-on-* pairs must
    // fail the full text gate.
    const brokenPlaceholder = validateSystem(
      buildSystem({ ...good, pins: { 'neutral-11': '#FEFEFE' } }),
    );
    expect(brokenPlaceholder.gates.fail).toBeGreaterThan(0);
    const placeholderFails = brokenPlaceholder.pairs.filter(
      (p) => p.state === 'placeholder' && p.status === 'fail',
    );
    expect(placeholderFails.length).toBeGreaterThan(0);
    expect(placeholderFails.every((p) => p.kind === 'text')).toBe(true);

    // Advisory decorative borders pinned invisible: warn only, no fail.
    const brokenAdvisory = validateSystem(
      buildSystem({ ...good, pins: { 'primary-6': '#FEFEFE', 'primary-7': '#FEFEFE' } }),
    );
    expect(brokenAdvisory.pairs.some(
      (p) => p.kind === 'advisory' && p.status === 'warn',
    )).toBe(true);
    expect(brokenAdvisory.gates.fail).toBe(0);

    // Restoring (pins removed) returns every gate to clean.
    const restored = validateSystem(buildSystem(good));
    expect(restored.gates.fail).toBe(0);
    expect(restored.pairs.filter(
      (p) => (p.state === 'focus' || p.state === 'placeholder') && p.status !== 'pass',
    )).toEqual([]);
  });
});

describe('CLI dist exit codes', () => {
  function runCli(args: string[]): { status: number | null; stdout: string; stderr: string } {
    if (!existsSync(CLI_DIST)) {
      throw new Error(
        `CLI dist missing at ${CLI_DIST}; run "npm run build:lib" before tests`,
      );
    }
    const result = spawnSync(process.execPath, [CLI_DIST, ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 60_000,
    });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  }

  it('check with a good seed exits 0 and prints gates', () => {
    const { status, stdout } = runCli(['check', '--seed', '#3366FF']);
    expect(status).toBe(0);
    expect(stdout).toContain('0 fail');
  });

  it('runs through a bin symlink like npm installs (cse)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cse-bin-'));
    try {
      const link = join(dir, 'cse');
      symlinkSync(CLI_DIST, link);
      const result = spawnSync(process.execPath, [link, 'check', '--seed', '#3366FF'], {
        cwd: ROOT, encoding: 'utf8', timeout: 60_000,
      });
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('0 fail');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('check with a bad seed exits 2 (usage/IO error)', () => {
    const { status, stderr } = runCli(['check', '--seed', 'not-a-color']);
    expect(status).toBe(2);
    expect(stderr.length).toBeGreaterThan(0);
  });

  it('check with a missing config file exits 2', () => {
    const { status } = runCli(['check', '--config', join(ROOT, 'no-such-config.json')]);
    expect(status).toBe(2);
  });

  it('check with a gate-failing config (broken pin) exits 1', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cse-cli-'));
    try {
      const configPath = join(dir, 'broken.json');
      writeFileSync(
        configPath,
        JSON.stringify({ seed: '#3366FF', pins: { 'primary-11': '#FEFEFE' } }),
      );
      const { status, stdout } = runCli(['check', '--config', configPath]);
      expect(status).toBe(1);
      expect(stdout).toContain('FAIL');
      expect(stdout).toContain('primary.11');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('build writes adapter files and exits 0; unknown adapter exits 2', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cse-cli-'));
    try {
      const out = join(dir, 'out');
      const built = runCli([
        'build', '--seed', '#3366FF', '--out', out, '--adapter', 'css,dtcg,mui',
      ]);
      expect(built.status).toBe(0);
      expect(existsSync(join(out, 'tokens.css'))).toBe(true);
      expect(existsSync(join(out, 'colors.json'))).toBe(true);
      expect(existsSync(join(out, 'tokens', 'primitives.light.tokens.json'))).toBe(true);
      expect(existsSync(join(out, 'tokens', 'semantic.tokens.json'))).toBe(true);
      expect(existsSync(join(out, 'tokens.resolver.json'))).toBe(true);
      // Written files are real exports, parseable as shipped.
      expect(() => JSON.parse(readFileSync(join(out, 'colors.json'), 'utf8'))).not.toThrow();
      expect(readFileSync(join(out, 'tokens.css'), 'utf8')).toContain('--color-primary-1:');

      const unknown = runCli([
        'build', '--seed', '#3366FF', '--out', join(dir, 'out2'), '--adapter', 'nope',
      ]);
      expect(unknown.status).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
