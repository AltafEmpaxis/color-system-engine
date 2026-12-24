import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
// Tests import the engine by its public package name; the alias points at
// lib/ source (the built dist/ is exercised by the CLI integration tests).
const lib = (n: string) => fileURLToPath(new URL(`./lib/${n}/index.ts`, import.meta.url));
export default defineConfig({
  resolve: { alias: { 'color-system-engine/core': lib('core'),
    'color-system-engine/solver': lib('solver'),
    'color-system-engine/validator': lib('validator'),
    'color-system-engine/adapters': lib('adapters') } },
  test: { include: ['lib/**/*.test.ts', 'tests/**/*.test.ts'], testTimeout: 120000 },
});
