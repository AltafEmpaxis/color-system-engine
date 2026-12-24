import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const bad = [];
// Boundary guard (single-package structure): lib/ is the publishable
// zero-dependency engine. It must not import React, the studio (src/), or
// any bare package; node: builtins are allowed only in lib/cli/. The studio
// reaches the engine only through the public package name, never by
// relative paths into lib/ internals.
function checkImports(p, s) {
  for (const m of s.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    if (p.startsWith('lib/')) {
      if (spec.startsWith('node:')) {
        if (!p.startsWith('lib/cli/')) bad.push(`${p}: node: import outside lib/cli (${spec})`);
      } else if (!spec.startsWith('.')) {
        bad.push(`${p}: bare import in zero-dependency lib (${spec})`);
      } else if (/(^|\/)\.\.\/(\.\.\/)?src(\/|$)/.test(spec) || spec.includes('/src/')) {
        bad.push(`${p}: lib imports studio src (${spec})`);
      }
    }
    if (p.startsWith('src/') && spec.startsWith('.') && spec.includes('lib/')) {
      bad.push(`${p}: studio imports lib internals by path (${spec}); use color-system-engine/<subpath>`);
    }
  }
}
function walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) { if (e !== 'node_modules' && e !== 'dist') walk(p); }
    else if (/\.(ts|tsx)$/.test(e) && !e.endsWith('.test.ts')) {
      const s = readFileSync(p, 'utf8');
      // Placeholder/TODO markers only — not the legitimate
      // placeholder-text feature (placeholder token/contracts,
      // input-placeholder, state 'placeholder'). Catches TODO/FIXME/
      // XXX/HACK words, "coming soon", lorem ipsum, filler phrases
      // like "placeholder content", a bare placeholder comment
      // marker, and JSX filler text >Placeholder<.
      if (/\b(?:TODO|FIXME|XXX|HACK)\b|\bcoming soon\b|lorem ipsum|placeholder\s+(?:content|data|image|copy|component|page|screen|ui|value)\b|(?:\/\/|\/\*|\*)\s*placeholder\b(?!\s+(?:text|token|on|contract)\b|-)|>\s*placeholder\s*</i.test(s)) bad.push(p + ': placeholder marker');
      if (p.startsWith('lib/core/') && /apca/i.test(s)) bad.push(p + ': APCA in core');
      if (/healthScore/i.test(s)) bad.push(p + ': numeric health score');
      checkImports(p, s);
    }
  }
}
walk('lib'); walk('src');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (pkg.workspaces) bad.push('package.json: workspaces must not return (single package)');
if (Object.keys(pkg.dependencies ?? {}).length) bad.push('package.json: runtime dependencies must stay empty (zero-dependency lib)');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('lint-gate: clean');
