/**
 * Structure guard (single-package layout): lib/ is the publishable
 * zero-dependency engine, src/ is the studio website. These tests fail if
 * the boundary leaks: React or node-only imports inside lib (node: allowed
 * only in lib/cli), lib importing the studio, the studio importing lib
 * internals by relative path, or runtime dependencies / workspaces
 * creeping back into package.json.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../', import.meta.url));

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(root, dir))) {
    const p = join(dir, e);
    if (statSync(join(root, p)).isDirectory()) out.push(...sourceFiles(p));
    else if (/\.(ts|tsx)$/.test(e) && !e.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

function importsOf(p: string): string[] {
  const s = readFileSync(join(root, p), 'utf8');
  return [...s.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)].map((m) => m[1] ?? '');
}

describe('single-package structure boundary', () => {
  it('lib imports no react, no bare packages, no studio; node: only in lib/cli', () => {
    const violations: string[] = [];
    for (const p of sourceFiles('lib')) {
      for (const spec of importsOf(p)) {
        if (spec.startsWith('node:')) {
          if (!p.startsWith('lib/cli/')) violations.push(`${p}: ${spec}`);
        } else if (!spec.startsWith('.')) {
          violations.push(`${p}: bare import ${spec}`);
        } else if (spec.includes('/src/') || /(^|\/)\.\.\/\.\.\/src(\/|$)/.test(spec)) {
          violations.push(`${p}: imports studio ${spec}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('studio reaches the engine only via the public package name', () => {
    const violations: string[] = [];
    for (const p of sourceFiles('src')) {
      for (const spec of importsOf(p)) {
        if (spec.startsWith('.') && spec.includes('lib/')) violations.push(`${p}: ${spec}`);
        if (spec.startsWith('color-system-engine')
          && !/^color-system-engine\/(core|solver|validator|adapters)$/.test(spec)) {
          violations.push(`${p}: non-public subpath ${spec}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('package.json stays one zero-dependency package shipping dist + docs only', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(pkg.workspaces).toBeUndefined();
    expect(pkg.dependencies).toEqual({});
    expect(pkg.files).toEqual(['dist', 'README.md', 'CHANGELOG.md', 'LICENSE']);
    // Publish gate: stays private until founder-approved publish.
    expect(pkg.private).toBe(true);
    expect(pkg.publishConfig).toEqual(
      { access: 'public', registry: 'https://registry.npmjs.org/' });
    expect(pkg.scripts.prepublishOnly).toContain('npm test');
    expect(pkg.repository.url)
      .toBe('git+https://github.com/AltafEmpaxis/color-system-engine.git');
    expect(pkg.engines.node).toBe('>=20');
    expect(pkg.sideEffects).toBe(false);
    expect(pkg.bin).toEqual({ cse: 'dist/cli/main.js' });
    expect(Object.keys(pkg.exports).sort()).toEqual(
      ['.', './adapters', './core', './package.json', './solver', './validator']);
  });
});
