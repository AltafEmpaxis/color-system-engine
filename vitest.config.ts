import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const pkg = (n: string) => fileURLToPath(new URL(`./packages/${n}/src/index.ts`, import.meta.url));
export default defineConfig({
  resolve: { alias: { '@cse/core': pkg('core'), '@cse/solver': pkg('solver'),
    '@cse/validator': pkg('validator'), '@cse/adapters': pkg('adapters'), '@cse/cli': pkg('cli') } },
  test: { include: ['packages/*/src/**/*.test.ts', 'tests/**/*.test.ts'], testTimeout: 120000 },
});
