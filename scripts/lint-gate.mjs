import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const bad = [];
function walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) { if (e !== 'node_modules' && e !== 'dist') walk(p); }
    else if (/\.(ts|tsx)$/.test(e) && !e.endsWith('.test.ts')) {
      const s = readFileSync(p, 'utf8');
      if (/TODO|FIXME|placeholder|coming soon/i.test(s)) bad.push(p + ': placeholder marker');
      if (p.includes('packages/core') && /apca/i.test(s)) bad.push(p + ': APCA in core');
      if (/healthScore/i.test(s)) bad.push(p + ': numeric health score');
    }
  }
}
walk('packages'); walk('apps');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('lint-gate: clean');
