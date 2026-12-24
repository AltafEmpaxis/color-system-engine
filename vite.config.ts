import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
// Studio imports the engine by its public package name (same API an npm
// consumer gets); in dev/build the alias points at lib/ source so there is
// no wait for a lib build. Internal lib files are not importable from src/.
const lib = (n: string) => fileURLToPath(new URL(`./lib/${n}/index.ts`, import.meta.url));
// Split vendor/engine code into cacheable chunks; also keeps each deployed
// file small enough for inline-file deployment routes.
const chunkFor = (id: string): string | undefined => {
  if (id.includes('node_modules/react-dom')) return 'vendor-react-dom';
  if (id.includes('node_modules/scheduler')) return 'vendor-scheduler';
  if (id.includes('node_modules/react')) return 'vendor-react';
  for (const n of ['core', 'solver', 'validator', 'adapters']) {
    if (id.includes(`/lib/${n}/`)) return `engine-${n}`;
  }
  return undefined;
};
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { 'color-system-engine/core': lib('core'),
    'color-system-engine/solver': lib('solver'),
    'color-system-engine/validator': lib('validator'),
    'color-system-engine/adapters': lib('adapters') } },
  build: { outDir: 'dist-studio',
    rollupOptions: { output: { manualChunks: chunkFor } } },
});
