import { defineConfig } from 'vite'

const host = process.env.PREVIEW_HOST
const listener = {
  host: '0.0.0.0',
  port: 3000,
  strictPort: true,
  allowedHosts: host ? [host] : [],
}

export default defineConfig({
  base: './',
  server: listener,
  preview: listener,
  build: { assetsInlineLimit: 1000000, chunkSizeWarningLimit: 1100 },
})
