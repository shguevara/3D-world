import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so the build runs from any folder of a static host.
  base: './',
  server: { port: 5173, strictPort: true },
  build: { target: 'es2023', chunkSizeWarningLimit: 900 },
});
