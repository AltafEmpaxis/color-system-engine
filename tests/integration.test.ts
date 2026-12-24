/**
 * Integration tests (QA, Quinn): export round-trips, the gate-fail proof
 * (broken pin fails, restoring it passes — before/after), and CLI exit
 * codes against the built dist (node packages/cli/dist/main.js).
 *
 * CLI tests require `npm run build:packages` first; they fail with that
 * instruction rather than skipping silently.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { adapters, diffSystems } from '@cse/adapters';
import type { Adapter, ColorSystem as AdapterColorSystem, ExportFile } from '@cse/adapters';
import { buildSystem, FAMILIES, MODES } from '@cse/solver';
import type { SystemConfig } from '@cse/solver';
import { validateSystem } from '@cse/validator';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI_DIST = join(ROOT, 'packages', 'cli', 'dist', 'main.js');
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

  it('MUI: colors.json shape, hex only, light + dark palettes', () => {
    const [file] = adapter('mui').export(exportable);
    if (!file) throw new Error('mui adapter exported no files');
    expect(file.filename).toBe('colors.json');
    const parsed = asJson(file.content);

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
      for (const key of ['primary', 'secondary', 'disabled']) {
        expect(child(palette, 'text')[key]).toMatch(HEX);
      }
      for (const key of ['default', 'paper']) {
        expect(child(palette, 'background')[key]).toMatch(HEX);
      }
      expect(palette['divider']).toMatch(HEX);
      expect(child(palette, 'common')['black']).toMatch(HEX);
      expect(child(palette, 'common')['white']).toMatch(HEX);
      expect(palette['contrastThreshold']).toBe(4.5);
      // No nativeColor / wide-gamut leakage: hex colors.json only.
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
});

describe('CLI dist exit codes', () => {
  function runCli(args: string[]): { status: number | null; stdout: string; stderr: string } {
    if (!existsSync(CLI_DIST)) {
      throw new Error(
        `CLI dist missing at ${CLI_DIST}; run "npm run build:packages" before tests`,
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
