import {defineConfig} from 'vite'

export default defineConfig({
  server: {strictPort: true},
  build: {chunkSizeWarningLimit:720}
})
