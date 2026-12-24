import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const pkg = (n: string) => fileURLToPath(new URL(`../../packages/${n}/src/index.ts`, import.meta.url));
// Split vendor/engine code into cacheable chunks; also keeps each deployed
// file small enough for inline-file deployment routes.
const chunkFor = (id: string): string | undefined => {
  if (id.includes('node_modules/react-dom')) return 'vendor-react-dom';
  if (id.includes('node_modules/scheduler')) return 'vendor-scheduler';
  if (id.includes('node_modules/react')) return 'vendor-react';
  for (const n of ['core', 'solver', 'validator', 'adapters']) {
    if (id.includes(`/packages/${n}/`)) return `engine-${n}`;
  }
  return undefined;
};
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@cse/core': pkg('core'), '@cse/solver': pkg('solver'),
    '@cse/validator': pkg('validator'), '@cse/adapters': pkg('adapters') } },
  build: { rollupOptions: { output: { manualChunks: chunkFor } } },
});
