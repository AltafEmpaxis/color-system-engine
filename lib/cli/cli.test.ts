import { execFile } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const tsx = join(root, 'node_modules', '.bin', 'tsx');
const main = join(root, 'lib', 'cli', 'main.ts');

function cli(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    execFile(tsx, ['--tsconfig', join(root, 'tsconfig.json'), main, ...args],
      { cwd: root, timeout: 60000 }, (error, stdout, stderr) => {
        resolve({ code: error ? Number((error as { code?: number }).code ?? 1) : 0, stdout, stderr });
      });
  });
}

describe('cse cli', () => {
  it('check on a good seed exits 0 with a gate report (no numeric score)', async () => {
    const r = await cli(['check', '--seed', '#2563eb']);
    expect(r.stderr).toBe('');
    expect(r.code).toBe(0);
    expect(r.stdout).toMatch(/Gates: \d+ pass, \d+ warn, \d+ fail/);
    expect(r.stdout).not.toMatch(/score/i);
  });

  it('check --json emits parseable gates', async () => {
    const r = await cli(['check', '--seed', '#2563eb', '--json']);
    expect(r.code).toBe(0);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.gates.fail).toBe(0);
    expect(typeof parsed.gates.pass).toBe('number');
  });

  it('bad config exits 2', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cse-cli-'));
    const bad = join(dir, 'bad.json');
    await writeFile(bad, '{ not json', 'utf8');
    expect((await cli(['check', '--config', bad])).code).toBe(2);
    expect((await cli(['check', '--config', join(dir, 'missing.json')])).code).toBe(2);
    expect((await cli(['check'])).code).toBe(2);
    expect((await cli(['bogus'])).code).toBe(2);
    expect((await cli(['build', '--seed', '#2563eb', '--out', dir, '--adapter', 'nope'])).code).toBe(2);
  });

  it('build writes adapter files to the out dir', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'cse-cli-build-'));
    const r = await cli(['build', '--seed', '#2563eb', '--out', dir, '--adapter', 'css,mui,dtcg']);
    expect(r.code).toBe(0);
    expect(await readFile(join(dir, 'tokens.css'), 'utf8')).toContain('--color-primary-9:');
    const mui = JSON.parse(await readFile(join(dir, 'colors.json'), 'utf8'));
    expect(mui.light.palette.primary.main).toMatch(/^#[0-9a-f]{6}$/i);
    const resolver = JSON.parse(await readFile(join(dir, 'tokens.resolver.json'), 'utf8'));
    expect(resolver.version).toBe('2025.10');
  });
});

describe('guard: cli categorical honesty', () => {
  it('check surfaces chart passes + background contrast; --json carries categorical', async () => {
    const r = await cli(['check', '--seed', '#2563eb']);
    expect(r.stdout).toMatch(/Chart \(light\): \d+ series/);
    expect(r.stdout).toMatch(/passes=(true|false)/);
    expect(r.stdout).toMatch(/background min [\d.]+:1/);
    const j = await cli(['check', '--seed', '#2563eb', '--json']);
    const parsed = JSON.parse(j.stdout);
    expect(typeof parsed.categorical.light.passes).toBe('boolean');
    expect(parsed.categorical.light.background.threshold).toBe(3);
    expect(parsed.categorical.dark.count).toBeGreaterThanOrEqual(2);
  });
});
